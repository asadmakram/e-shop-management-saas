import { test, expect } from '@playwright/test';

test('admin can register a tenant, create a user, and navigate products and users', async ({ page }) => {
  const uniqueKey = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.goto('/register');

  await page.fill('input[name="tenantName"]', `Playwright Shop ${uniqueKey}`);
  await page.fill('input[name="tenantSlug"]', `playwright-shop-${uniqueKey}`);
  await page.selectOption('select[name=\"currency\"]', 'PKR');
  await page.fill('input[name="name"]', 'Playwright Admin');
  await page.fill('input[name="email"]', `admin+${uniqueKey}@example.com`);
  await page.fill('input[name="password"]', 'Password123!');
  await Promise.all([
    page.waitForNavigation({ url: /\/admin/ }),
    page.click('button:has-text("Create Business")'),
  ]);

  await expect(page.locator('text=Admin Dashboard')).toBeVisible();

  await page.click('text=Products');
  await expect(page.locator('text=Product Catalog')).toBeVisible();

  await page.fill('input[placeholder="Name"]', 'Demo Item');
  await page.fill('input[placeholder="Barcode"]', `PRD-${uniqueKey}`);
  await page.fill('input[placeholder="Icon URL"]', '');
  await page.fill('input[placeholder="Price"]', '9.99');
  await page.fill('input[placeholder="Starting Stock"]', '20');
  await page.fill('input[placeholder="Minimum Stock"]', '2');
  await page.fill('input[placeholder="e.g. 0.25, 0.5, 0.75, 1"]', '0.25, 0.5, 0.75, 1');
  await page.fill('input[placeholder="e.g. 50, 100, 150, 200, 300"]', '50, 100, 150, 200, 300');
  await page.click('button:has-text("Add Product")');

  await expect(page.locator('text=Demo Item')).toBeVisible();
  const demoCard = page.locator('div.rounded-3xl.border.border-slate-200.p-4', { hasText: 'Demo Item' }).first();
  await expect(demoCard.locator('input[placeholder="0.25, 0.5, 0.75, 1"]')).toHaveValue('0.25, 0.5, 0.75, 1');
  await expect(demoCard.locator('input[placeholder="50, 100, 150, 200, 300"]')).toHaveValue('50, 100, 150, 200, 300');

  await page.click('text=Users');
  await expect(page.locator('text=Manage Business Users')).toBeVisible();

  const userEmail = `pos+${uniqueKey}@example.com`;
  await page.fill('input[placeholder="Name"]', 'Playwright POS');
  await page.fill('input[placeholder="Email"]', userEmail);
  await page.fill('input[placeholder="Password"]', 'Password123!');
  await page.selectOption('select', 'pos_user');
  await Promise.all([
    page.waitForResponse((r) => r.url().includes('/users') && r.request().method() === 'POST' && (r.status() === 200 || r.status() === 201)),
    page.click('button:has-text("Create User")'),
  ]);

  await expect(page.locator('tbody').getByText(userEmail)).toBeVisible();
});

test('admin can update saved product presets and the POS sees updated preset buttons', async ({ page }) => {
  const uniqueKey = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.goto('/register');

  await page.fill('input[name="tenantName"]', `Playwright Preset Shop ${uniqueKey}`);
  await page.fill('input[name="tenantSlug"]', `playwright-preset-shop-${uniqueKey}`);
  await page.selectOption('select[name=\"currency\"]', 'PKR');
  await page.fill('input[name="name"]', 'Preset Admin');
  await page.fill('input[name="email"]', `admin+${uniqueKey}@example.com`);
  await page.fill('input[name="password"]', 'Password123!');
  await Promise.all([
    page.waitForNavigation({ url: /\/admin/ }),
    page.click('button:has-text("Create Business")'),
  ]);

  await page.click('text=Products');
  const productName = `Preset Product ${uniqueKey}`;
  await page.fill('input[placeholder="Name"]', productName);
  await page.fill('input[placeholder="Barcode"]', `PRD-${uniqueKey}`);
  await page.selectOption('select', 'LITERS');
  await page.fill('input[placeholder="Price"]', '6.50');
  await page.fill('input[placeholder="Starting Stock"]', '40');
  await page.fill('input[placeholder="Minimum Stock"]', '5');
  await page.fill('input[placeholder="e.g. 0.25, 0.5, 0.75, 1"]', '0.25, 0.5');
  await page.fill('input[placeholder="e.g. 50, 100, 150, 200, 300"]', '50, 100');
  await page.click('button:has-text("Add Product")');

  const card = page.locator('div.rounded-3xl.border.border-slate-200.p-4', { hasText: productName }).first();
  await expect(card).toBeVisible();
  await card.locator('input[placeholder="0.25, 0.5, 0.75, 1"]').fill('0.5, 1');
  await card.locator('input[placeholder="50, 100, 150, 200, 300"]').fill('100, 200');
  await Promise.all([
    page.waitForResponse((r) => r.url().includes('/products') && r.request().method() === 'PUT' && r.status() === 200),
    card.locator('button:has-text("Save Presets")').click(),
  ]);
  await page.reload();

  const updatedCard = page.locator('div.rounded-3xl.border.border-slate-200.p-4', { hasText: productName }).first();
  await expect(updatedCard.locator('input[placeholder="0.25, 0.5, 0.75, 1"]')).toHaveValue('0.5, 1');
  await expect(updatedCard.locator('input[placeholder="50, 100, 150, 200, 300"]')).toHaveValue('100, 200');

  await page.click('text=Users');
  const posEmail = `pospreset+${uniqueKey}@example.com`;
  await page.fill('input[placeholder="Name"]', 'Preset POS');
  await page.fill('input[placeholder="Email"]', posEmail);
  await page.fill('input[placeholder="Password"]', 'Password123!');
  await page.selectOption('select', 'pos_user');
  await Promise.all([
    page.waitForResponse((r) => r.url().includes('/users') && r.request().method() === 'POST' && (r.status() === 200 || r.status() === 201)),
    page.click('button:has-text("Create User")'),
  ]);
  await expect(page.locator('tbody').getByText(posEmail)).toBeVisible();

  await page.click('button:has-text("Logout")');
  await page.fill('input[type="email"]', posEmail);
  await page.fill('input[type="password"]', 'Password123!');
  await Promise.all([
    page.waitForURL('**/pos'),
    page.click('button:has-text("Sign In")'),
  ]);

  await page.fill('input[placeholder="Enter amount received"]', '500');
  await page.click('button:has-text("Start Shift")');
  await expect(page.locator('button:has-text("PKR 100")')).toBeVisible();
  await expect(page.locator('button:has-text("PKR 200")')).toBeVisible();
});

test('admin can use edit product button and save full product changes including money presets', async ({ page }) => {
  const uniqueKey = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.goto('/register');

  await page.fill('input[name="tenantName"]', `Playwright Edit Product ${uniqueKey}`);
  await page.fill('input[name="tenantSlug"]', `playwright-edit-product-${uniqueKey}`);
  await page.selectOption('select[name=\"currency\"]', 'PKR');
  await page.fill('input[name="name"]', 'Edit Product Admin');
  await page.fill('input[name="email"]', `admin+${uniqueKey}@example.com`);
  await page.fill('input[name="password"]', 'Password123!');
  await Promise.all([
    page.waitForNavigation({ url: /\/admin/ }),
    page.click('button:has-text("Create Business")'),
  ]);

  await page.click('text=Products');
  const productName = `Editable Product ${uniqueKey}`;
  await page.fill('input[placeholder="Name"]', productName);
  await page.fill('input[placeholder="Barcode"]', `EP-${uniqueKey}`);
  await page.selectOption('select', 'LITERS');
  await page.fill('input[placeholder="Price"]', '5.00');
  await page.fill('input[placeholder="Starting Stock"]', '20');
  await page.fill('input[placeholder="Minimum Stock"]', '2');
  await page.fill('input[placeholder="e.g. 0.25, 0.5, 0.75, 1"]', '0.25, 0.5');
  await page.fill('input[placeholder="e.g. 50, 100, 150, 200, 300"]', '50, 100');
  await page.click('button:has-text("Add Product")');

  const productCard = page.locator('div.rounded-3xl.border.border-slate-200.p-4', { hasText: productName }).first();
  await expect(productCard.locator('button:has-text("Edit Product")')).toBeVisible();
  await productCard.locator('button:has-text("Edit Product")').click();

  await expect(page.locator('form').getByRole('heading', { name: 'Edit Product' })).toBeVisible();
  await page.fill('input[name="price"]', '6.25');
  await page.fill('input[name="moneyPresets"]', '75, 150');
  await page.click('button:has-text("Save Product")');

  await expect(page.locator('form').getByRole('heading', { name: 'Create Product' })).toBeVisible();
  await expect(page.locator(`text=Price: $6.25`)).toBeVisible();

  const updatedCard = page.locator('div.rounded-3xl.border.border-slate-200.p-4', { hasText: productName }).first();
  await updatedCard.locator('input[placeholder="50, 100, 150, 200, 300"]').fill('80, 160');
  await Promise.all([
    page.waitForResponse((r) => r.url().includes('/products') && r.request().method() === 'PUT' && r.status() === 200),
    updatedCard.locator('button:has-text("Save Presets")').click(),
  ]);
  await page.reload();
  await expect(page.locator('div.rounded-3xl.border.border-slate-200.p-4', { hasText: productName }).first()
    .locator('input[placeholder="50, 100, 150, 200, 300"]')).toHaveValue('80, 160');
});

test('admin can top up inventory and assign a shift for a POS user', async ({ page }) => {
  const uniqueKey = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.goto('/register');

  await page.fill('input[name="tenantName"]', `Playwright Admin Shift ${uniqueKey}`);
  await page.fill('input[name="tenantSlug"]', `playwright-admin-shift-${uniqueKey}`);
  await page.selectOption('select[name=\"currency\"]', 'PKR');
  await page.fill('input[name="name"]', 'Shift Admin');
  await page.fill('input[name="email"]', `admin+${uniqueKey}@example.com`);
  await page.fill('input[name="password"]', 'Password123!');
  await Promise.all([
    page.waitForNavigation({ url: /\/admin/ }),
    page.click('button:has-text("Create Business")'),
  ]);

  await expect(page.locator('text=Admin Dashboard')).toBeVisible();

  const productName = `Shift Product ${uniqueKey}`;
  await page.click('text=Products');
  await page.fill('input[placeholder="Name"]', productName);
  await page.fill('input[placeholder="Barcode"]', `SP-${uniqueKey}`);
  await page.selectOption('select', 'LITERS');
  await page.fill('input[placeholder="Price"]', '4.50');
  await page.fill('input[placeholder="Starting Stock"]', '50');
  await page.fill('input[placeholder="Minimum Stock"]', '2');
  await page.fill('input[placeholder="e.g. 0.25, 0.5, 0.75, 1"]', '0.25, 0.5, 0.75, 1');
  await page.fill('input[placeholder="e.g. 50, 100, 150, 200, 300"]', '50, 100, 150, 200, 300');
  await page.click('button:has-text("Add Product")');

  const card = page.locator(`div:has-text("${productName}")`).first();
  await card.locator('input[placeholder="Qty"]').fill('10');
  await card.locator('input[placeholder="Cost"]').fill('25');
  await card.locator('input[placeholder="Note"]').fill('Restock');
  await card.locator('button:has-text("Top Up")').click();
  await expect(card.locator('text=Stock: 60')).toBeVisible();

  await page.click('text=Users');
  await page.fill('input[placeholder="Name"]', 'Shift POS');
  await page.fill('input[placeholder="Email"]', `shiftpos+${uniqueKey}@example.com`);
  await page.fill('input[placeholder="Password"]', 'Password123!');
  await page.selectOption('select', 'pos_user');
  await page.click('button:has-text("Create User")');
  await expect(page.locator('tbody').getByText(`shiftpos+${uniqueKey}@example.com`)).toBeVisible();

  await page.click('text=Shifts');
  await expect(page.locator('text=Manage POS Shifts')).toBeVisible();
  await expect(page.locator('select option')).toHaveCount(2);
  await page.selectOption('select', { index: 1 });
  await page.fill('textarea', 'Morning shift assignment');
  await page.click('button:has-text("Create Assigned Shift")');

  await expect(page.locator('text=Morning shift assignment')).toBeVisible();
  await expect(page.locator('table').getByText('Shift POS')).toBeVisible();
  await expect(page.locator('table').getByRole('cell', { name: 'assigned' })).toBeVisible();
});
