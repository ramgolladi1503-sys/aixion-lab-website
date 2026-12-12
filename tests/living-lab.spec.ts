import { test, expect } from "@playwright/test";
test.use({ reducedMotion: "reduce" });
test("all six tabletop chapters and local simulations", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));
  await page.goto("/#lab");
  await expect(page.locator("h1")).toContainText("We engineer");
  await page.locator("#primary").click();
  await page.locator('dialog [data-command="sentinel"]').click();
  await page.locator("#scrub").press("Home");
  await expect(page.locator("#notice")).toContainText("fresh");
  await page.locator("#primary").click();
  await expect(page.locator("#notice")).toContainText("overdue");
  await page.locator("#next").click();
  await expect(page.locator("body")).toHaveAttribute("data-scene", "control");
  await page.locator("#primary").click();
  await page.locator("dialog [data-command=approve]").click();
  await expect(page.locator("#notice")).toContainText("approved");
  await page.locator("#tools [data-command=deny]").click();
  await expect(page.locator("#notice")).toContainText("denied");
  await page.locator("#next").click();
  await expect(page.locator("body")).toHaveAttribute("data-scene", "shield");
  await page.locator("#primary").click();
  await page.locator("[data-command=tryWrite]").click();
  await expect(page.locator("#notice")).toContainText("blocked");
  await page.locator("[data-command=write]").click();
  await page.locator("#primary").click();
  await page.locator("[data-command=tryWrite]").click();
  await expect(page.locator("#notice")).toContainText("allowed");
  await page.locator('nav a[href="#research"]').click();
  await page.locator("#lens").press("Home");
  await expect(page.locator("#notice")).toContainText("initial");
  await page.locator("#primary").click();
  await expect(page.locator("dialog[open]")).toContainText(/rejected/i);
  await page.keyboard.press("Escape");
  await page.locator("#contact").click();
  await expect(page.locator("#primary")).toContainText("ram@aixionlab.com");
  await expect(page.locator("body")).not.toHaveClass(/flat/);
  expect(errors).toEqual([]);
});
test("portfolio, resume and case studies keep scene state", async ({
  page,
}) => {
  await page.goto("/#ram");
  const reader = page.locator("#reader");
  await expect(reader).toBeVisible();
  await expect(
    reader.getByRole("heading", { name: "Ram Golladi" }),
  ).toBeVisible();
  const dl = page.waitForEvent("download");
  await reader.locator("a[download]").click();
  expect((await dl).suggestedFilename()).toBe("Ram-Golladi-Resume.pdf");
  await reader.locator('.topics a[href="#services"]').click();
  await expect(
    reader.getByRole("heading", { name: "Custom web and mobile applications" }),
  ).toBeVisible();
  await reader.locator('[data-page=services] a[href="#tradebot"]').click();
  await reader.locator('a[href="#sentinel"]').first().click();
  await page.locator("#scrub").press("End");
  await page.locator("#read").click();
  await expect(reader).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#scrub")).toHaveValue("100");
  await expect(page).toHaveURL(/#sentinel$/);
});
test("Control Tower illustrates both review outcomes", async ({ page }) => {
  await page.goto("/#ram");
  await page.getByRole("button", { name: "Next chapter" }).click();
  await page.locator('[data-v="1"]').click();
  await expect(page.locator(".outcome p")).toContainText("zero to three");
  await page.locator(".outcome button").click();
  await expect(page.locator(".outcome p")).toContainText("remains zero");
});

test("lab directory and case-study instruments", async ({ page }) => {
  await page.goto("/#lab");
  await page.locator("#primary").click();
  await expect(page.locator(".bench button")).toHaveCount(5);
  await page.locator(".bench [data-command=sentinel]").click();
  await page.locator("#read").click();
  const instrument = page.locator("[data-page=tradebot] .instrument").first();
  await expect(instrument).toContainText("Stale update");
  await instrument.locator("input").press("End");
  await expect(instrument).toContainText("Recovered");
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/#sentinel$/);
  await page.goto("/#permissions");
  const policy = page.locator("[data-page=permissions] .instrument").first();
  await policy.getByText("Allow", { exact: true }).click();
  await expect(policy).toContainText("Read and write allowed");
});

test("orange key opens four service destinations", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 800 });
  await page.goto("/#lab");
  await page.locator(".brand .symbol").waitFor();
  await page.mouse.click(235, 570);
  await expect(page.locator(".services .bench button")).toHaveCount(4);
  for (let i = 1; i <= 4; i++) {
    if (i > 1) await page.locator("#read").click();
    await page.locator('[data-command="service-' + i + '"]').click();
    await expect(
      page.locator('[data-page="services"] h3').nth(i - 1),
    ).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(page).toHaveURL(/#lab$/);
  }
});
