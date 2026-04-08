import { test, expect } from '@playwright/test';

test('admin can assign a shift to a POS user and POS user can start that shift', async ({ page }) => {
  const uniqueKey = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const posEmail = `shiftuser+${uniqueKey}@example.com`;

  await page.goto('/register');

  await page.fill('input[name="tenantName"]', `Playwright Shift Shop ${uniqueKey}`);
  await page.fill('input[name="tenantSlug"]', `playwright-shift-shop-${uniqueKey}`);
  await page.selectOption('select[name=\"currency\"]', 'PKR');
  await page.fill('input[name="name"]', 'Shift Admin');
  await page.fill('input[name="email"]', `admin+${uniqueKey}@example.com`);
  await page.fill('input[name="password"]', 'Password123!');
  await Promise.all([
    page.waitForNavigation({ url: /\/admin/ }),
    page.click('button:has-text("Create Business")'),
  ]);

  await expect(page.locator('text=Admin Dashboard')).toBeVisible();

  await page.click('text=Users');
  await expect(page.locator('text=Manage Business Users')).toBeVisible();

  await page.fill('input[placeholder="Name"]', 'Shift POS');
  await page.fill('input[placeholder="Email"]', posEmail);
  await page.fill('input[placeholder="Password"]', 'Password123!');
  await page.selectOption('select', 'pos_user');
  await page.click('button:has-text("Create User")');

  await expect(page.locator('tbody').getByText(posEmail)).toBeVisible();

  await page.click('text=Shifts');
  await expect(page.locator('text=Manage POS Shifts')).toBeVisible();
  const userOption = page.locator('select option').filter({ hasText: posEmail }).first();
  const optionValue = await userOption.getAttribute('value');
  await expect(optionValue).not.toBeNull();
  await page.selectOption('select', optionValue!);
  await page.fill('textarea', 'Morning shift assignment');
  await page.click('button:has-text("Create Assigned Shift")');

  await expect(page.locator('text=Morning shift assignment')).toBeVisible();
  await expect(page.locator('table').getByText('Shift POS')).toBeVisible();
  await expect(page.locator('table').getByRole('cell', { name: 'assigned' })).toBeVisible();

  await page.click('button:has-text("Logout")');
  await expect(page.locator('text=Shop Manager Login')).toBeVisible();

  await page.fill('input[type="email"]', posEmail);
  await page.fill('input[type="password"]', 'Password123!');
  await page.click('button:has-text("Sign In")');
  await page.waitForURL('**/pos');

  await expect(page.locator('text=Order Summary')).toBeVisible();
  await page.fill('input[placeholder="Enter amount received"]', '100');
  await page.click('button:has-text("Start Shift")');

  await expect(page.locator('text=No cart items yet. Add products to begin.')).toBeVisible();
  await expect(page.locator('text=Open Shift')).toBeVisible();
});