import { test, expect, chromium } from "@playwright/test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
test("stage 2: persistent browser process restart preserves profile and selection", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "gentle-browser-"));
  let context;
  try {
    context = await chromium.launchPersistentContext(directory, {
      channel: "msedge",
      headless: true,
    });
    let page = await context.newPage();
    await page.goto("http://127.0.0.1:4173");
    await page.getByRole("button", { name: "创建我的档案" }).click();
    await page.locator("[name=name]").fill("进程重开验证");
    await page.getByRole("button", { name: "保存", exact: true }).click();
    await expect(page.locator("#profile-select option:checked")).toHaveText(
      "进程重开验证",
    );
    await context.close();
    context = await chromium.launchPersistentContext(directory, {
      channel: "msedge",
      headless: true,
    });
    page = await context.newPage();
    await page.goto("http://127.0.0.1:4173");
    await expect(page.locator("#profile-select option:checked")).toHaveText(
      "进程重开验证",
    );
  } finally {
    await context?.close();
    await rm(directory, { recursive: true, force: true });
  }
});
test("stages 2–3: transaction rollback, worker imports 30000 rows and invalid rows rejected", async ({
  page,
}) => {
  await page.goto("/");
  const result = await page.evaluate(async () => {
    const m = await import("/src/platform/database.js"),
      i = await import("/src/platform/importer.js");
    const db = await m.openDatabase();
    const p = {
      id: "test",
      profileId: "test",
      timestamp: 1,
      name: "导入测试",
      age: 28,
      height: 170,
      tags: [],
    };
    await m.put(db, "profiles", p);
    let aborted = false;
    try {
      await m.transaction(db, ["profiles"], "readwrite", (tx) => {
        tx.objectStore("profiles").clear();
        throw Error("injected failure");
      });
    } catch {
      aborted = true;
    }
    const rows = Array.from({ length: 30000 }, (_, n) => ({
      type: "heartRate",
      value: 60 + (n % 20),
      timestamp: n + 1,
    }));
    rows.push({ type: "heartRate", value: 999, timestamp: 30001 });
    let ticks = 0;
    const timer = setInterval(() => ticks++, 1);
    const result = await i.importFile(
      new File([JSON.stringify(rows)], "data.json"),
      "test",
    );
    clearInterval(timer);
    return {
      aborted,
      profiles: (await m.all(db, "profiles")).length,
      rows: result.valid.length,
      errors: result.errors.length,
      ticks,
    };
  });
  expect(result.aborted).toBe(true);
  expect(result.profiles).toBe(1);
  expect(result.rows).toBe(30000);
  expect(result.errors).toBe(1);
  expect(result.ticks).toBeGreaterThan(0);
});
test("stages 7–8: actual outbound privacy, cancelled slow request cannot write another profile", async ({
  page,
}) => {
  await page.goto("/");
  await page.evaluate(async () => {
    const m = await import("/src/platform/database.js"),
      db = await m.openDatabase();
    for (const id of ["a", "b"])
      await m.put(db, "profiles", {
        id,
        profileId: id,
        timestamp: 1,
        name: id,
        age: 28,
        height: 170,
        weight: 60,
        bodyFat: 22,
        tags: [],
      });
    localStorage.setItem("gentle:selected", JSON.stringify("a"));
    localStorage.setItem("gentle:privacy", JSON.stringify({ age: true }));
    localStorage.setItem(
      "gentle:llm",
      JSON.stringify({
        url: "https://model.test/v1/chat/completions",
        model: "test",
        key: "test-only-not-real",
        timeout: 1500,
      }),
    );
  });
  await page.reload();
  let payload;
  await page.route("https://model.test/**", async (route) => {
    payload = route.request().postDataJSON();
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route
      .fulfill({ json: { choices: [{ message: { content: "旧档案回应" } }] } })
      .catch(() => {});
  });
  await page.getByRole("button", { name: "聊一聊", exact: true }).click();
  await page.locator("#chat-text").fill("你好");
  await page.getByRole("button", { name: "发送", exact: true }).click();
  await expect.poll(() => payload).toBeTruthy();
  expect(payload.messages[0].content).toContain('"age":28');
  expect(payload.messages[0].content).not.toContain("bodyFat");
  await page.locator("#profile-select").selectOption("b");
  await expect(page.locator("#profile-select")).toHaveValue("b");
  await page.waitForTimeout(1100);
  await expect(page.locator("#messages")).not.toContainText("旧档案回应");
  const rows = await page.evaluate(async () => {
    const m = await import("/src/platform/database.js");
    return m.all(await m.openDatabase(), "conversations");
  });
  expect(rows.filter((r) => r.profileId === "b")).toEqual([]);
});
