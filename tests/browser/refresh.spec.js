import { test, expect } from "@playwright/test";
test("watch input updates pressure, body estimate, targeted suggestions and action feedback", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/");
  await page.getByRole("button", { name: "创建我的档案" }).click();
  await page.locator("[name=name]").fill("日常体验");
  await page.locator("[name=age]").fill("28");
  await page.locator("[name=weight]").fill("100");
  await expect(page.locator("[name=bodyFat]")).toHaveCount(0);
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await page.getByRole("button", { name: "＋ 输入手表数据" }).click();
  await page.locator("[name=heartRate]").fill("110");
  await page.locator("[name=steps]").fill("500");
  await page.locator("[name=sleep]").fill("3");
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.locator(".hero-card")).toContainText("给自己一点放松");
  await expect(page.locator(".body-card")).toContainText("较高");
  await expect(page.locator(".body-card")).toContainText("估算体脂");
  await page.getByRole("button", { name: "App建议", exact: true }).click();
  await expect(page.locator(".suggestion")).toHaveCount(3);
  await expect(page.locator(".suggestion-grid")).not.toContainText("自然观察");
  await page
    .locator(".suggestion")
    .first()
    .getByRole("button", { name: "采纳", exact: true })
    .click();
  await expect(
    page.locator(".suggestion").first().locator(".action-status"),
  ).toHaveText("✓ 采纳");
  await page
    .locator(".suggestion")
    .first()
    .getByRole("button", { name: "完成", exact: true })
    .click();
  await expect(
    page.locator(".suggestion").first().locator(".action-status"),
  ).toHaveText("✓ 完成");
  await page.reload();
  await page.getByRole("button", { name: "App建议", exact: true }).click();
  await expect(
    page.locator(".suggestion").first().locator(".action-status"),
  ).toHaveText("✓ 完成");
  await page.getByRole("button", { name: "今日全景", exact: true }).click();
  await page.getByRole("button", { name: "＋ 输入手表数据" }).click();
  await page.locator("[name=heartRate]").fill("60");
  await page.locator("[name=steps]").fill("7000");
  await page.locator("[name=sleep]").fill("8");
  await page.getByRole("button", { name: "保存", exact: true }).click();
  await expect(page.locator(".hero-card")).toContainText("Perfect Day");
  await page.setViewportSize({ width: 1600, height: 1100 });
  await page.screenshot({
    path: "test-results/refresh-desktop.png",
    fullPage: true,
  });
  await page.getByRole("button", { name: "大字号模式" }).click();
  await page.setViewportSize({ width: 600, height: 900 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: "test-results/refresh-large.png",
    fullPage: true,
  });
  expect(errors).toEqual([]);
});
