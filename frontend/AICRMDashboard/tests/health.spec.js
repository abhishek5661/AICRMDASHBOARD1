
import { test, expect } from '@playwright/test';

test('Backend health check', async ({ request }) => {
  const response = await request.get(
    'http://localhost:8000/api/health'
  );

  expect(response.status()).toBe(200);

  const data = await response.json();
  expect(data.success).toBe(true);
  expect(data.status).toBe('ok');
});

test('Frontend connectivity', async ({ request }) => {
  const response = await request.get(
    'http://localhost:5173'
  );

  expect(response.status()).toBe(200);
});

test('Browser loads without JavaScript errors', async ({ page }) => {
  const errors = [];

  page.on('pageerror', error => {
    errors.push(error.message);
  });

  const response = await page.goto('http://localhost:5173');

  expect(response.status()).toBe(200);

  await expect(page.locator('body')).toBeVisible();

  expect(errors).toEqual([]);
});
