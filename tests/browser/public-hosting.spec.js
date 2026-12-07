import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { build } from "../../scripts/build.mjs";
test.beforeAll(async () => {
  await build();
});
async function mount(context) {
  await context.route("**/Software_development/**", async (route) => {
    const url = new URL(route.request().url());
    const name =
      url.pathname.slice("/Software_development/".length) || "index.html";
    if (
      !/^(index\.html|src\/[a-zA-Z0-9_./-]+\.(js|css))$/.test(name) ||
      name.includes("..")
    )
      return route.fulfill({ status: 404, body: "not found" });
    try {
      const body = await readFile(path.join("dist", name));
      await route.fulfill({
        body,
        contentType: name.endsWith(".html")
          ? "text/html"
          : name.endsWith(".css")
            ? "text/css"
            : "application/javascript",
      });
    } catch {
      await route.fulfill({ status: 404, body: "not found" });
    }
  });
}
test("published subpath loads and two independent users cannot see each other profiles or keys", async ({
  browser,
}) => {
  const a = await browser.newContext(),
    b = await browser.newContext();
  try {
    await mount(a);
    await mount(b);
    const pa = await a.newPage(),
      pb = await b.newPage();
    const errors = [];
    pa.on("pageerror", (e) => errors.push(e.message));
    pb.on("pageerror", (e) => errors.push(e.message));
    await pa.goto("http://127.0.0.1:4173/Software_development/");
    await pb.goto("http://127.0.0.1:4173/Software_development/");
    await pa.getByRole("button", { name: "创建我的档案" }).click();
    await pa.locator("[name=name]").fill("用户甲的私有档案");
    await pa.getByRole("button", { name: "保存", exact: true }).click();
    await expect(pa.locator("#profile-select option:checked")).toHaveText(
      "用户甲的私有档案",
    );
    await expect(
      pb.getByRole("button", { name: "创建我的档案" }),
    ).toBeVisible();
    await pa.evaluate(() =>
      localStorage.setItem(
        "gentle:llm",
        JSON.stringify({ key: "test-not-a-real-key" }),
      ),
    );
    expect(await pb.evaluate(() => localStorage.getItem("gentle:llm"))).toBe(
      null,
    );
    await pb.getByRole("button", { name: "创建我的档案" }).click();
    await pb.locator("[name=name]").fill("用户乙的私有档案");
    await pb.getByRole("button", { name: "保存", exact: true }).click();
    await pa.reload();
    await pb.reload();
    await expect(pa.locator("#profile-select")).not.toContainText("用户乙");
    await expect(pb.locator("#profile-select")).not.toContainText("用户甲");
    expect(
      await pa.evaluate(
        () => isSecureContext && !!crypto.subtle && !!crypto.randomUUID,
      ),
    ).toBe(true);
    expect(errors).toEqual([]);
  } finally {
    await a.close();
    await b.close();
  }
});
