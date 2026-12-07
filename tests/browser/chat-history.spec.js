import { test, expect } from "@playwright/test";
async function setup(page) {
  await page.goto("/");
  await page.evaluate(async () => {
    const m = await import("/src/platform/database.js"),
      db = await m.openDatabase();
    await m.put(db, "profiles", {
      id: "p",
      profileId: "p",
      name: "历史测试",
      age: 28,
      height: 170,
      weight: 60,
      tags: [],
      timestamp: 1,
    });
    for (const [id, role, text, time] of [
      ["1", "user", "旧上下文秘密", 1],
      ["2", "assistant", "旧回答", 2],
    ])
      await m.put(db, "conversations", {
        id,
        profileId: "p",
        role,
        text,
        timestamp: time,
      });
    localStorage.setItem("gentle:selected", JSON.stringify("p"));
    localStorage.setItem(
      "gentle:llm",
      JSON.stringify({
        url: "https://model.test/chat",
        model: "test",
        key: "fake",
        timeout: 5000,
      }),
    );
    localStorage.setItem("gentle:privacy", JSON.stringify({ history: true }));
  });
  await page.reload();
  await page.getByRole("button", { name: "聊一聊", exact: true }).click();
}
test("clear resets actual outbound context; archived history persists, is readable and can be deleted", async ({
  page,
}) => {
  await setup(page);
  await expect(page.locator("#messages")).toContainText("旧上下文秘密");
  await page.getByRole("button", { name: "清空当前对话", exact: true }).click();
  await expect(page.locator("#messages")).not.toContainText("旧上下文秘密");
  await expect(page.getByRole("status").first()).toContainText("上下文已重置");
  let payload;
  await page.route("https://model.test/**", (route) => {
    payload = route.request().postDataJSON();
    return route.fulfill({
      json: { choices: [{ message: { content: "新对话回答" } }] },
    });
  });
  await page.locator("#chat-text").fill("新的问题");
  await page.getByRole("button", { name: "发送", exact: true }).click();
  await expect(page.locator("#messages")).toContainText("新对话回答");
  expect(JSON.stringify(payload)).not.toContain("旧上下文秘密");
  await page.reload();
  await page.getByRole("button", { name: "聊一聊", exact: true }).click();
  await page.getByRole("button", { name: /历史记录/ }).click();
  await page.getByRole("button", { name: /旧上下文秘密/ }).click();
  await expect(page.locator("#messages")).toContainText("旧回答");
  await expect(page.locator("#chat-form")).toHaveCount(0);
  await page.getByRole("button", { name: "返回当前对话" }).click();
  await expect(page.locator("#messages")).toContainText("新对话回答");
  page.on("dialog", (d) => d.accept());
  await page
    .locator(".history-row")
    .filter({ hasText: "旧上下文秘密" })
    .getByRole("button", { name: "删除", exact: true })
    .click();
  await expect(page.locator(".chat-history")).not.toContainText("旧上下文秘密");
  await page.reload();
  await page.getByRole("button", { name: "聊一聊", exact: true }).click();
  await page.getByRole("button", { name: /历史记录/ }).click();
  await expect(page.locator(".chat-history")).not.toContainText("旧上下文秘密");
});
test("clearing during a delayed model reply prevents old response reappearing", async ({
  page,
}) => {
  await setup(page);
  let started = false;
  await page.route("https://model.test/**", async (route) => {
    started = true;
    await new Promise((r) => setTimeout(r, 700));
    await route
      .fulfill({ json: { choices: [{ message: { content: "延迟旧回答" } }] } })
      .catch(() => {});
  });
  await page.locator("#chat-text").fill("慢请求");
  await page.getByRole("button", { name: "发送", exact: true }).click();
  await expect.poll(() => started).toBe(true);
  await page.getByRole("button", { name: "清空当前对话" }).click();
  await page.waitForTimeout(1000);
  await expect(page.locator("#messages")).not.toContainText("延迟旧回答");
  await expect(page.locator("#messages")).not.toContainText("慢请求");
  expect(
    await page.evaluate(async () => {
      const m = await import("/src/platform/database.js");
      return (await m.all(await m.openDatabase(), "conversations")).some(
        (r) => r.text === "延迟旧回答",
      );
    }),
  ).toBe(false);
});
