import { test, expect } from '@playwright/test';

test('dashboard shows metrics and navigation after tenant registration', async ({ page }) => {
  const uniqueKey = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.goto('/register');

  await page.fill('input[name="tenantName"]', `Dashboard Shop ${uniqueKey}`);
  await page.fill('input[name="tenantSlug"]', `dashboard-shop-${uniqueKey}`);
  await page.selectOption('select[name=\"currency\"]', 'PKR');
  await page.fill('input[name="name"]', 'Dashboard Admin');
  await page.fill('input[name="email"]', `dashboard+${uniqueKey}@example.com`);
  await page.fill('input[name="password"]', 'Password123!');
  await Promise.all([
    page.waitForNavigation({ url: /\/admin/ }),
    page.click('button:has-text("Create Business")'),
  ]);

  await expect(page.locator('text=Admin Dashboard')).toBeVisible();
  await expect(page.locator('text=Business Users')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Products' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Shifts' })).toBeVisible();
  await expect(page.locator('text=Open shifts')).toBeVisible();

  await page.getByRole('link', { name: 'Products' }).click();
  await expect(page.locator('text=Product Catalog')).toBeVisible();

  await page.click('text=Users');
  await expect(page.locator('text=Manage Business Users')).toBeVisible();
});
