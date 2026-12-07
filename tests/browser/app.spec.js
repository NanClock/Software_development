import { test, expect } from "@playwright/test";
async function profile(page, name = "测试学生") {
  await page.getByRole("button", { name: "创建我的档案" }).click();
  await page.locator("[name=name]").fill(name);
  await page.locator("[name=age]").fill("17");
  await page.locator("[name=weight]").fill("60");
  await page.locator("[name=tags][value=student]").check();
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.locator("#profile-select")).not.toHaveValue("");
}
test("stages 1–6: layout, profiles, demo, watch, plans, reload and backup atomicity", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  page.on("console", (msg) => {
    if (["error", "warning"].includes(msg.type())) errors.push(msg.text());
  });
  await page.goto("/");
  await profile(page);
  await page.locator("#demo-select").selectOption("student");
  await expect(page.getByText("当下身心状态", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "大字号模式" }).click();
  await expect(page.locator("body")).toHaveClass("large");
  await page.getByRole("button", { name: "随手记", exact: true }).click();
  await page
    .locator(".watch")
    .getByRole("button", { name: "2", exact: true })
    .click();
  await page.reload();
  await expect(page.locator("#profile-select option:checked")).toHaveText(
    "测试学生",
  );
  await expect(page.locator("body")).toHaveClass("large");
  await page.getByRole("button", { name: "App建议", exact: true }).click();
  await expect(
    page.getByText("今晚给睡眠多留一点时间", { exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "采纳", exact: true }).first().click();
  await expect(page.getByText("已记录：采纳")).toBeVisible();
  await page.getByRole("button", { name: "数据与档案", exact: true }).click();
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "下载全库备份" }).click();
  expect((await download).suggestedFilename()).toBe("gentle-day-backup.json");
  const result = await page.evaluate(async () => {
    const m = await import("/src/platform/database.js");
    const db = await m.openDatabase();
    const original = await m.backup(db);
    await m.restore(db, original);
    const restored = await m.backup(db);
    const corrupt = structuredClone(original);
    corrupt.data.profiles = [];
    let rejected = false;
    try {
      await m.restore(db, corrupt);
    } catch {
      rejected = true;
    }
    return {
      same: restored.checksum === original.checksum,
      rejected,
      profiles: (await m.all(db, "profiles")).length,
    };
  });
  expect(result).toEqual({ same: true, rejected: true, profiles: 1 });
  await page.setViewportSize({ width: 600, height: 900 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy();
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
  expect(errors).toEqual([]);
});
test("stage 7: guided model setup and network reply, manual validation, no cross-profile leak", async ({
  page,
}) => {
  await page.goto("/");
  await profile(page, "甲");
  await page.getByRole("button", { name: "聊一聊", exact: true }).click();
  await page.locator("#chat-text").fill("今天有点累");
  await page.getByRole("button", { name: "发送", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("连接 DeepSeek");
  await page.locator("[name=key]").fill("test-only-not-real");
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await page.route("https://api.deepseek.com/**", (route) =>
    route.fulfill({
      json: {
        choices: [
          {
            message: {
              content: "你提到今天有点累，可以告诉我昨晚睡了多久吗？",
            },
          },
        ],
      },
    }),
  );
  await page.locator("#chat-text").fill("今天有点累");
  await page.getByRole("button", { name: "发送", exact: true }).click();
  await expect(
    page.getByText("你提到今天有点累，可以告诉我昨晚睡了多久吗？"),
  ).toBeVisible();
  await page.getByRole("button", { name: "＋ 新建" }).click();
  await page.locator("[name=name]").fill("乙");
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.locator("#messages")).not.toContainText("今天有点累");
  await page.getByRole("button", { name: "今日全景", exact: true }).click();
  await page.getByRole("button", { name: "＋ 补录数据" }).click();
  await page.locator("[name=value]").fill("999");
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.locator("#form-error")).toContainText("不合理");
});
