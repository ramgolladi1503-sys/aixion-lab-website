import {test,expect} from "@playwright/test";
test.use({reducedMotion:"reduce"});
test("the homepage opens Control Tower and decisions reach the session log",async({page})=>{
  await page.goto("/#control");
  await page.locator("#primary").click();
  await page.locator('dialog[open] a[href="/systems/control-core#demo"]').click();
  await expect(page).toHaveURL(/\/systems\/control-core\/?#demo$/);
  await expect(page.locator("body")).toHaveClass(/three/);
  await expect(page.locator(".steps button")).toHaveText(["Connect","Monitor","Inspect","Decide","Protect","Verify","Routing","Policy","Evidence"]);
  for(const a of ["pair","inspect","plus","review","deny","protect","check","audit"]){
    await page.locator('.glass [data-action="'+a+'"]').click();
  }
  await page.locator('.steps [data-action="8"]').click();
  await page.locator('.copy [data-action="log"]').click();
  await expect(page.locator("#entries")).toContainText("Denied · 4 retries");
  await expect(page.locator("#entries")).toContainText("billing.config blocked");
  await page.keyboard.press("Escape");
  await expect(page.locator(".steps [aria-current]")).toHaveText("Evidence");
});
test("existing deep links open the correct chapters",async({page})=>{
  await page.goto("/systems/control-core#architecture");
  await expect(page.locator(".steps [aria-current]")).toHaveText("Routing");
  await page.goto("/systems/control-core#demo");
  await expect(page.locator(".steps [aria-current]")).toHaveText("Connect");
});
