import { test, expect } from '@playwright/test';

test('admin can create a POS product with presets and POS can use money presets with change due calculation', async ({ page }) => {
  const uniqueKey = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.goto('/register');

  await page.fill('input[name="tenantName"]', `Playwright POS Shop ${uniqueKey}`);
  await page.fill('input[name="tenantSlug"]', `playwright-pos-shop-${uniqueKey}`);
  await page.selectOption('select[name=\"currency\"]', 'PKR');
  await page.fill('input[name="name"]', 'Playwright Admin');
  await page.fill('input[name="email"]', `admin+${uniqueKey}@example.com`);
  await page.fill('input[name="password"]', 'Password123!');
  await Promise.all([
    page.waitForNavigation({ url: /\/admin/ }),
    page.click('button:has-text("Create Business")'),
  ]);

  await expect(page.locator('text=Admin Dashboard')).toBeVisible();

  const posEmail = `posuser+${uniqueKey}@example.com`;
  const productName = `POS Preset Item ${uniqueKey}`;

  await page.click('text=Products');
  await page.fill('input[placeholder="Name"]', productName);
  await page.fill('input[placeholder="Barcode"]', `POS-${uniqueKey}`);
  await page.selectOption('select', 'LITERS');
  await page.fill('input[placeholder="Price"]', '5.00');
  await page.fill('input[placeholder="Starting Stock"]', '100');
  await page.fill('input[placeholder="Minimum Stock"]', '5');
  await page.fill('input[placeholder="e.g. 0.25, 0.5, 0.75, 1"]', '0.25, 0.5, 0.75, 1');
  await page.fill('input[placeholder="e.g. 50, 100, 150, 200, 300"]', '50, 100, 150, 200, 300');
  await page.click('button:has-text("Add Product")');

  await expect(page.locator(`text=${productName}`)).toBeVisible();
  await expect(page.locator('input[value="0.25, 0.5, 0.75, 1"]')).toBeVisible();
  await expect(page.locator('input[value="50, 100, 150, 200, 300"]')).toBeVisible();

  await page.click('text=Users');
  await page.fill('input[placeholder="Name"]', 'Playwright POS');
  await page.fill('input[placeholder="Email"]', posEmail);
  await page.fill('input[placeholder="Password"]', 'Password123!');
  await page.selectOption('select', 'pos_user');
  await Promise.all([
    page.waitForResponse((r) => r.url().includes('/users') && r.request().method() === 'POST' && (r.status() === 200 || r.status() === 201)),
    page.click('button:has-text("Create User")'),
  ]);
  await expect(page.locator('tbody').getByText(posEmail)).toBeVisible();

  await page.click('button:has-text("Logout")');
  await expect(page.locator('text=Shop Manager Login')).toBeVisible();

  await page.fill('input[type="email"]', posEmail);
  await page.fill('input[type="password"]', 'Password123!');
  await Promise.all([
    page.waitForURL('**/pos'),
    page.click('button:has-text("Sign In")'),
  ]);

  await expect(page.locator('text=Order Summary')).toBeVisible();
  await page.fill('input[placeholder="Enter amount received"]', '200');
  await page.click('button:has-text("Start Shift")');

  await expect(page.locator('text=Order Summary')).toBeVisible();
  await page.click('button:has-text("PKR 150.00")');
  await expect(page.locator(`text=${productName}`).first()).toBeVisible();
  await expect(page.locator('text=Qty:')).toBeVisible();
  await expect(page.locator('text=Change Due')).toBeVisible();
  await expect(page.locator('button:has-text("PKR 150.00")')).toBeVisible();
  await expect(page.locator('text=Pay')).toBeVisible();
});

test('pos product sold in liters supports both quantity and money preset sales', async ({ page }) => {
  const uniqueKey = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.goto('/register');

  await page.fill('input[name="tenantName"]', `Playwright POS Combo ${uniqueKey}`);
  await page.fill('input[name="tenantSlug"]', `playwright-pos-combo-${uniqueKey}`);
  await page.selectOption('select[name=\"currency\"]', 'PKR');
  await page.fill('input[name="name"]', 'Combo Admin');
  await page.fill('input[name="email"]', `admin+${uniqueKey}@example.com`);
  await page.fill('input[name="password"]', 'Password123!');
  await Promise.all([
    page.waitForNavigation({ url: /\/admin/ }),
    page.click('button:has-text("Create Business")'),
  ]);

  const productName = `Combo Product ${uniqueKey}`;
  const posEmail = `poscombo+${uniqueKey}@example.com`;

  await page.click('text=Products');
  await page.fill('input[placeholder="Name"]', productName);
  await page.fill('input[placeholder="Barcode"]', `CP-${uniqueKey}`);
  await page.selectOption('select', 'LITERS');
  await page.fill('input[placeholder="Price"]', '7.00');
  await page.fill('input[placeholder="Starting Stock"]', '80');
  await page.fill('input[placeholder="Minimum Stock"]', '5');
  await page.fill('input[placeholder="e.g. 0.25, 0.5, 0.75, 1"]', '0.25, 0.5, 1');
  await page.fill('input[placeholder="e.g. 50, 100, 150, 200, 300"]', '50, 100');
  await page.click('button:has-text("Add Product")');

  await page.click('text=Users');
  await page.fill('input[placeholder="Name"]', 'Combo POS');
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

  await expect(page.locator('text=Order Summary')).toBeVisible();
  await page.fill('input[placeholder="Enter amount received"]', '150');
  await page.click('button:has-text("Start Shift")');

  await expect(page.locator('button:has-text("250ml")')).toBeVisible();
  await expect(page.locator('button:has-text("PKR 100")')).toBeVisible();

  await page.click('button:has-text("250ml")');
  await page.click('button:has-text("PKR 100")');

  await expect(page.locator('text=Qty:')).toBeVisible();
  await expect(page.locator('text=Pay')).toBeVisible();
  await expect(page.locator('button:has-text("Clear Cart")')).toBeVisible();
});

test('pos cashier can search, quick sell, verify disabled payment without shift, and use clear cart', async ({ page }) => {
  const uniqueKey = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.goto('/register');

  await page.fill('input[name="tenantName"]', `Playwright POS Search ${uniqueKey}`);
  await page.fill('input[name="tenantSlug"]', `playwright-pos-search-${uniqueKey}`);
  await page.selectOption('select[name=\"currency\"]', 'PKR');
  await page.fill('input[name="name"]', 'Search Admin');
  await page.fill('input[name="email"]', `admin+${uniqueKey}@example.com`);
  await page.fill('input[name="password"]', 'Password123!');
  await Promise.all([
    page.waitForNavigation({ url: /\/admin/ }),
    page.click('button:has-text("Create Business")'),
  ]);

  const productName = `QuickSell Item ${uniqueKey}`;
  const posEmail = `possearch+${uniqueKey}@example.com`;

  await page.click('text=Products');
  await page.fill('input[placeholder="Name"]', productName);
  await page.fill('input[placeholder="Barcode"]', `QS-${uniqueKey}`);
  await page.selectOption('select', 'LITERS');
  await page.fill('input[placeholder="Price"]', '4.00');
  await page.fill('input[placeholder="Starting Stock"]', '30');
  await page.fill('input[placeholder="Minimum Stock"]', '1');
  await page.fill('input[placeholder="e.g. 0.25, 0.5, 0.75, 1"]', '0.25, 0.5, 1');
  await page.fill('input[placeholder="e.g. 50, 100, 150, 200, 300"]', '50, 100');
  await page.click('button:has-text("Add Product")');

  await page.click('text=Users');
  await page.fill('input[placeholder="Name"]', 'Search POS');
  await page.fill('input[placeholder="Email"]', posEmail);
  await page.fill('input[placeholder="Password"]', 'Password123!');
  await page.selectOption('select', 'pos_user');
  await page.click('button:has-text("Create User")');
  await expect(page.locator('tbody').getByText(posEmail)).toBeVisible();

  await page.click('button:has-text("Logout")');
  await page.waitForURL('**/login');
  await page.fill('input[type="email"]', posEmail);
  await page.fill('input[type="password"]', 'Password123!');
  await page.click('button:has-text("Sign In")');
  await expect(page).toHaveURL(/\/pos/);

  await page.fill('input[placeholder="Search items"]', productName.slice(0, 6));
  await expect(page.locator(`text=${productName}`)).toBeVisible();
  await page.click('button:has-text("250ml")');

  const payButton = page.locator('button:has-text("Pay")');
  await expect(payButton).toBeDisabled();

  await page.fill('input[placeholder="Enter amount received"]', '20');
  await page.click('button:has-text("Start Shift")');

  await expect(payButton).toBeEnabled();
  await page.click('button:has-text("Clear Cart")');
  await expect(page.locator('text=No cart items yet. Add products to begin.')).toBeVisible();
});

test('pos product without liter presets shows a default add button', async ({ page }) => {
  const uniqueKey = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.goto('/register');

  await page.fill('input[name="tenantName"]', `Playwright POS Default Add ${uniqueKey}`);
  await page.fill('input[name="tenantSlug"]', `playwright-pos-default-add-${uniqueKey}`);
  await page.selectOption('select[name=\"currency\"]', 'PKR');
  await page.fill('input[name="name"]', 'Default Add Admin');
  await page.fill('input[name="email"]', `admin+${uniqueKey}@example.com`);
  await page.fill('input[name="password"]', 'Password123!');
  await Promise.all([
    page.waitForNavigation({ url: /\/admin/ }),
    page.click('button:has-text("Create Business")'),
  ]);

  const productName = `Default Add Product ${uniqueKey}`;
  const posEmail = `posdefault+${uniqueKey}@example.com`;

  await page.click('text=Products');
  await page.fill('input[placeholder="Name"]', productName);
  await page.fill('input[placeholder="Barcode"]', `DA-${uniqueKey}`);
  await page.selectOption('select', 'GRAMS');
  await page.fill('input[placeholder="Price"]', '3.00');
  await page.fill('input[placeholder="Starting Stock"]', '40');
  await page.fill('input[placeholder="Minimum Stock"]', '1');
  await page.click('button:has-text("Add Product")');

  await page.click('text=Users');
  await page.fill('input[placeholder="Name"]', 'Default POS');
  await page.fill('input[placeholder="Email"]', posEmail);
  await page.fill('input[placeholder="Password"]', 'Password123!');
  await page.selectOption('select', 'pos_user');
  await page.click('button:has-text("Create User")');
  await expect(page.locator('tbody').getByText(posEmail)).toBeVisible();

  await page.click('button:has-text("Logout")');
  await page.fill('input[type="email"]', posEmail);
  await page.fill('input[type="password"]', 'Password123!');
  await Promise.all([
    page.waitForURL('**/pos'),
    page.click('button:has-text("Sign In")'),
  ]);

  const productCard = page.locator('div.group', { hasText: productName });
  await expect(productCard.locator('button:has-text("Add")')).toBeVisible();

  await page.fill('input[placeholder="Enter amount received"]', '20');
  await page.click('button:has-text("Start Shift")');
  await productCard.locator('button:has-text("Add")').click();

  await expect(page.locator('text=Qty:')).toBeVisible();
});

test('pos shows recent products after a quick sell action', async ({ page }) => {
  const uniqueKey = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.goto('/register');

  await page.fill('input[name="tenantName"]', `Playwright POS Recent ${uniqueKey}`);
  await page.fill('input[name="tenantSlug"]', `playwright-pos-recent-${uniqueKey}`);
  await page.selectOption('select[name=\"currency\"]', 'PKR');
  await page.fill('input[name="name"]', 'Recent Admin');
  await page.fill('input[name="email"]', `admin+${uniqueKey}@example.com`);
  await page.fill('input[name="password"]', 'Password123!');
  await Promise.all([
    page.waitForNavigation({ url: /\/admin/ }),
    page.click('button:has-text("Create Business")'),
  ]);

  const productName = `Recent Item ${uniqueKey}`;
  const posEmail = `posrecent+${uniqueKey}@example.com`;

  await page.click('text=Products');
  await page.fill('input[placeholder="Name"]', productName);
  await page.fill('input[placeholder="Barcode"]', `REC-${uniqueKey}`);
  await page.selectOption('select', 'GRAMS');
  await page.fill('input[placeholder="Price"]', '12.00');
  await page.fill('input[placeholder="Starting Stock"]', '25');
  await page.fill('input[placeholder="Minimum Stock"]', '1');
  await page.click('button:has-text("Add Product")');

  await page.click('text=Users');
  await page.fill('input[placeholder="Name"]', 'Recent POS');
  await page.fill('input[placeholder="Email"]', posEmail);
  await page.fill('input[placeholder="Password"]', 'Password123!');
  await page.selectOption('select', 'pos_user');
  await page.click('button:has-text("Create User")');
  await expect(page.locator('tbody').getByText(posEmail)).toBeVisible();

  await page.click('button:has-text("Logout")');
  await page.fill('input[type="email"]', posEmail);
  await page.fill('input[type="password"]', 'Password123!');
  await Promise.all([
    page.waitForURL('**/pos'),
    page.click('button:has-text("Sign In")'),
  ]);

  await page.fill('input[placeholder="Enter amount received"]', '50');
  await page.click('button:has-text("Start Shift")');

  const productCard = page.locator('div.group', { hasText: productName }).first();
  await productCard.locator('button:has-text("Add")').click();

  await expect(page.locator('text=Recent Products')).toBeVisible();
  await expect(page.locator(`button:has-text("${productName}")`)).toBeVisible();
});

test('pos cashier can hold and restore an order', async ({ page }) => {
  const uniqueKey = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.goto('/register');

  await page.fill('input[name="tenantName"]', `Playwright POS Hold ${uniqueKey}`);
  await page.fill('input[name="tenantSlug"]', `playwright-pos-hold-${uniqueKey}`);
  await page.selectOption('select[name=\"currency\"]', 'PKR');
  await page.fill('input[name="name"]', 'Hold Admin');
  await page.fill('input[name="email"]', `admin+${uniqueKey}@example.com`);
  await page.fill('input[name="password"]', 'Password123!');
  await Promise.all([
    page.waitForNavigation({ url: /\/admin/ }),
    page.click('button:has-text("Create Business")'),
  ]);

  const productName = `Hold Item ${uniqueKey}`;
  const posEmail = `poshold+${uniqueKey}@example.com`;

  await page.click('text=Products');
  await page.fill('input[placeholder="Name"]', productName);
  await page.fill('input[placeholder="Barcode"]', `HLD-${uniqueKey}`);
  await page.selectOption('select', 'GRAMS');
  await page.fill('input[placeholder="Price"]', '10.00');
  await page.fill('input[placeholder="Starting Stock"]', '15');
  await page.fill('input[placeholder="Minimum Stock"]', '1');
  await page.click('button:has-text("Add Product")');

  await page.click('text=Users');
  await page.fill('input[placeholder="Name"]', 'Hold POS');
  await page.fill('input[placeholder="Email"]', posEmail);
  await page.fill('input[placeholder="Password"]', 'Password123!');
  await page.selectOption('select', 'pos_user');
  await page.click('button:has-text("Create User")');
  await expect(page.locator('tbody').getByText(posEmail)).toBeVisible();

  await page.click('button:has-text("Logout")');
  await page.fill('input[type="email"]', posEmail);
  await page.fill('input[type="password"]', 'Password123!');
  await Promise.all([
    page.waitForURL('**/pos'),
    page.click('button:has-text("Sign In")'),
  ]);

  await page.fill('input[placeholder="Enter amount received"]', '50');
  await page.click('button:has-text("Start Shift")');

  const productCard = page.locator('div.group', { hasText: productName }).first();
  await productCard.locator('button:has-text("Add")').click();

  await page.click('button:has-text("Hold Order")');
  await expect(page.locator('text=Held Orders')).toBeVisible();
  await expect(page.locator('button:has-text("Restore")')).toBeVisible();
  await expect(page.locator('text=No cart items yet. Add products to begin.')).toBeVisible();

  await page.click('button:has-text("Restore")');
  await expect(page.locator('text=Qty:')).toBeVisible();
});

test('pos cashier can use quantity preset, clear cart, complete payment, and logout', async ({ page }) => {
  const uniqueKey = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  await page.goto('/register');

  await page.fill('input[name="tenantName"]', `Playwright POS Checkout ${uniqueKey}`);
  await page.fill('input[name="tenantSlug"]', `playwright-pos-checkout-${uniqueKey}`);
  await page.selectOption('select[name=\"currency\"]', 'PKR');
  await page.fill('input[name="name"]', 'Playwright Admin');
  await page.fill('input[name="email"]', `admin+${uniqueKey}@example.com`);
  await page.fill('input[name="password"]', 'Password123!');
  await Promise.all([
    page.waitForNavigation({ url: /\/admin/ }),
    page.click('button:has-text("Create Business")'),
  ]);

  await expect(page.locator('text=Admin Dashboard')).toBeVisible();

  const posEmail = `posuser+${uniqueKey}@example.com`;
  const productName = `Clear Cart Item ${uniqueKey}`;
  await page.click('text=Products');
  await page.fill('input[placeholder="Name"]', productName);
  await page.fill('input[placeholder="Barcode"]', `POS-${uniqueKey}`);
  await page.selectOption('select', 'LITERS');
  await page.fill('input[placeholder="Price"]', '8.00');
  await page.fill('input[placeholder="Starting Stock"]', '50');
  await page.fill('input[placeholder="Minimum Stock"]', '2');
  await page.fill('input[placeholder="e.g. 0.25, 0.5, 0.75, 1"]', '0.25, 0.5, 0.75, 1');
  await page.fill('input[placeholder="e.g. 50, 100, 150, 200, 300"]', '50, 100, 150, 200, 300');
  await page.click('button:has-text("Add Product")');

  await page.click('text=Users');
  await page.fill('input[placeholder="Name"]', 'Playwright POS');
  await page.fill('input[placeholder="Email"]', posEmail);
  await page.fill('input[placeholder="Password"]', 'Password123!');
  await page.selectOption('select', 'pos_user');
  await page.click('button:has-text("Create User")');
  await expect(page.locator('tbody').getByText(posEmail)).toBeVisible();

  await page.click('button:has-text("Logout")');
  await page.fill('input[type="email"]', posEmail);
  await page.fill('input[type="password"]', 'Password123!');
  await Promise.all([
    page.waitForURL('**/pos'),
    page.click('button:has-text("Sign In")'),
  ]);

  await page.fill('input[placeholder="Enter amount received"]', '100');
  await page.click('button:has-text("Start Shift")');
  await expect(page.locator('text=Start Shift')).not.toBeVisible();

  await page.click('button:has-text("250ml")');
  await expect(page.locator('text=Qty:')).toBeVisible();
  await page.click('button:has-text("Clear Cart")');
  await expect(page.locator('text=No cart items yet. Add products to begin.')).toBeVisible();

  await page.click('button:has-text("250ml")');
  await page.fill('input[placeholder="Enter amount received"]', '20');
  await page.click('button:has-text("Pay")');

  await expect(page.locator('text=Order placed successfully.')).toBeVisible();
  await expect(page.locator('text=No cart items yet. Add products to begin.')).toBeVisible();

  await page.click('button:has-text("Logout")');
  await expect(page.locator('text=Shop Manager Login')).toBeVisible();
});
