import { expect, test } from "@playwright/test";

test("marketing home loads and reaches sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/ACE Education/i);
  await page.getByRole("link", { name: /sign in/i }).first().click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText("Sign in to your account and continue")).toBeVisible();
});

test("unknown public route renders the not-found page", async ({ page }) => {
  await page.goto("/this-route-does-not-exist");
  await expect(page.getByText(/page not found/i)).toBeVisible();
});
