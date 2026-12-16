import { test, expect } from '@playwright/test';

for (const [name, width, height] of [['desktop',1440,900],['wide',1920,1080],['mobile',390,844]]) {
  test(`layout at ${name}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Elden Ring' })).toBeVisible();
    await expect(page.locator('.save-card')).toHaveCount(5);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const broken = await page.locator('img').evaluateAll(imgs => imgs.filter(i => !i.complete || !i.naturalWidth).length);
    expect(broken).toBe(0);
    if (width > 820) {
      const boxes = await Promise.all(['.sidebar','.rail'].map(s => page.locator(s).boundingBox()));
      expect(Math.abs((boxes[0].y + boxes[0].height) - (boxes[1].y + boxes[1].height))).toBeLessThan(2);
    }
    await page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true });
  });
}
test('carousel, details, bookmarks and library', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Next top save' }).click();
  await expect(page.locator('.hero h1')).toHaveText('Silksong');
  await page.getByRole('button', { name: 'Previous top save' }).click();
  await page.getByRole('button', { name: 'View Details' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('button', { name: 'Bookmark', exact: true }).click();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await expect(page.locator('.save-card')).toHaveCount(1);
  await page.reload();
  await page.getByRole('button', { name: 'Library', exact: true }).click();
  await expect(page.locator('.save-card')).toHaveCount(1);
});
test('search, filtering and empty state', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('searchbox').fill('Elden');
  await page.getByRole('searchbox').press('Enter');
  await expect(page.locator('.save-card')).toHaveCount(2);
  await page.locator('#platform-filter').selectOption('PS5');
  await expect(page.getByText('No matching saves.')).toBeVisible();
});
test('drafts, demo downloads and mobile navigation', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Download Save' }).click();
  await expect(page.getByText('Demo preview. No save file')).toBeVisible();
  await page.getByRole('button', { name: 'Close dialog' }).click();
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByRole('button', { name: 'Request a save' }).click();
  await page.getByLabel('Game title').fill('Test game');
  await page.getByLabel('Save description').fill('Test request');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await page.getByRole('button', { name: 'Toggle navigation' }).click();
  await page.getByRole('button', { name: 'Requests', exact: true }).click();
  await expect(page.getByText('Test game', { exact: false })).toBeVisible();
});
test('game details, upload preview, activity and preferences', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Games', exact: true }).click();
  await page.locator('.save-card').first().click();
  await expect(page.getByText('Demo saves for this game')).toBeVisible();
  await page.getByRole('button', { name: 'Before the Final Boss' }).click();
  await expect(page.getByRole('dialog', { name: 'Elden Ring' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Upload a save' }).click();
  await page.getByLabel('Game title').fill('Demo game');
  await page.getByLabel('Save description').fill('Demo save');
  await page.getByLabel('Save file (preview only)').setInputFiles({ name: 'save.dat', mimeType: 'application/octet-stream', buffer: Buffer.from('demo') });
  await page.getByRole('button', { name: 'Save draft' }).click();
  await page.getByRole('button', { name: 'My Uploads' }).click();
  await expect(page.getByText('Demo game', { exact: false })).toBeVisible();
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.getByLabel('Reduce motion').check();
  await page.getByRole('button', { name: 'Help' }).click();
  await expect(page.getByText('About this prototype')).toBeVisible();
  await page.getByRole('button', { name: 'View all →' }).click();
  await expect(page.getByRole('dialog', { name: 'Activity Feed' })).toBeVisible();
});
