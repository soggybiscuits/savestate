import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { randomUUID, randomBytes } from 'node:crypto';

test('local account, bookmarks, requests and upload gate', async ({ page }) => {
  const email = randomUUID() + '@example.invalid';
  const password = randomBytes(24).toString('hex');
  const status = JSON.parse(execFileSync(process.execPath, ['node_modules/supabase/dist/supabase.js','status','-o','json'], {
    encoding: 'utf8', stdio: ['ignore','pipe','ignore'], env: { ...process.env, DO_NOT_TRACK: '1' }
  }));
  expect(status.API_URL).toBe('http://127.0.0.1:55321');
  let userId;
  try {
    await page.goto('/');
    await expect(page.locator('.save-card')).toHaveCount(10);
    await page.getByRole('button', { name: 'Account', exact: true }).click();
    await page.getByLabel('Email').fill(email);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Create account' }).click();
    await expect(page.locator('.side-foot')).toContainText(email);
    await page.getByRole('button', { name: 'View Details' }).click();
    await page.getByRole('button', { name: 'Bookmark', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Remove bookmark' })).toBeVisible();
    await page.getByRole('button', { name: 'Close dialog' }).click();
    await page.getByRole('button', { name: 'Library', exact: true }).click();
    await expect(page.locator('.save-card')).toHaveCount(1);
    await page.getByRole('button', { name: 'Requests', exact: true }).click();
    await page.getByRole('button', { name: 'New request' }).click();
    await page.getByLabel('Game title').fill('Local test request');
    await page.getByLabel('Save description').fill('Test description');
    await page.getByRole('button', { name: 'Submit request' }).click();
    await expect(page.getByText('Local test request', { exact: false }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Upload a save', exact: true }).click();
    await expect(page.getByText('Uploads are disabled', { exact: false })).toBeVisible();
    await page.getByRole('button', { name: 'Close dialog' }).click();
    await page.getByRole('button', { name: 'Account', exact: true }).click();
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page.locator('.side-foot')).toContainText('Guest');
    await page.getByRole('button', { name: 'Library', exact: true }).click();
    await expect(page.locator('.save-card')).toHaveCount(0);
  } finally {
    const headers = { apikey: status.SERVICE_ROLE_KEY, Authorization: 'Bearer ' + status.SERVICE_ROLE_KEY, 'Content-Type': 'application/json' };
    const response = await fetch(status.API_URL + '/auth/v1/admin/users?per_page=1000', { headers });
    const data = await response.json();
    userId = data.users?.find(user => user.email === email)?.id;
    if (userId) {
      for (const path of ['/rest/v1/requests?requester_id=eq.'+userId, '/rest/v1/bookmarks?user_id=eq.'+userId, '/auth/v1/admin/users/'+userId]) {
        const result = await fetch(status.API_URL + path, { method: 'DELETE', headers });
        expect(result.ok).toBeTruthy();
      }
    }
  }
});
