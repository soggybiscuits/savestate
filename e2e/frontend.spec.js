import { test, expect } from '@playwright/test';

for (const [name, width, height] of [['desktop',1440,900],['wide',1920,1080],['1440p',2560,1440],['mobile',390,844]]) {
  test(`layout at ${name}`, async ({ page }, info) => {
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Elden Ring' })).toBeVisible();
    await expect(page.locator('.save-card')).toHaveCount(10);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const broken = await page.locator('img').evaluateAll(imgs => imgs.filter(i => !i.complete || !i.naturalWidth).length);
    expect(broken).toBe(0);
    if (width > 820) {
      const boxes = await Promise.all(['.sidebar','.rail','.recent .save-card:last-child','.rail-panel:first-child','.rail-panel:last-child'].map(s => page.locator(s).first().boundingBox()));
      const [left, rail, card, top, activity] = boxes;
      const bottom = box => box.y + box.height;
      expect(Math.abs(rail.width - left.width)).toBeLessThanOrEqual(1);
      expect(Math.abs(bottom(left) - bottom(rail))).toBeLessThanOrEqual(1);
      expect(Math.abs(bottom(left) - bottom(card))).toBeLessThanOrEqual(1);
      expect(Math.abs(bottom(left) - bottom(activity))).toBeLessThanOrEqual(1);
      expect(Math.abs(top.height - activity.height)).toBeLessThanOrEqual(1);
      if (width >= 1440) {
        const cards = await page.locator('.recent .save-card').evaluateAll(els => els.map(el => { const r = el.getBoundingClientRect(); return { y:r.y, height:r.height }; }));
        expect(Math.abs(cards[0].y - cards[4].y)).toBeLessThanOrEqual(1);
        expect(cards[5].y).toBeGreaterThan(cards[0].y);
        expect(Math.abs(cards[5].y - cards[9].y)).toBeLessThanOrEqual(1);
        expect(Math.abs(cards[0].height - cards[9].height)).toBeLessThanOrEqual(1);
        if (width === 2560) expect(left.width).toBeGreaterThanOrEqual(299);
      }
      await expect(page.locator('.recent .card-body').first()).toHaveCSS('position','absolute');
      for (const panel of await page.locator('.rail-panel').all()) {
        const fits = await panel.evaluate(el => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1);
        expect(fits).toBe(true);
      }
      await expect(page.locator('.cover-art .art-image').first()).toHaveCSS('object-fit','cover');
      await expect(page.locator('.nav-item').first()).toHaveCSS('font-size',width >= 1800 ? /^(1[5-9](\.\d+)?|20)px$/ : '13px');
      await expect(page.locator('.nav-item svg').first()).toHaveCSS('width',width >= 1800 ? '24px' : '16px');
      await expect(page.locator('.section-heading h2').first()).toHaveCSS('font-size',width >= 1800 ? /^(2[2-8](\.\d+)?)px$/ : '19px');
      for (const selector of ['.sidebar','.hero','.search','.save-card','.rail-panel']) {
        await expect(page.locator(selector).first()).toHaveCSS('border-top-left-radius','12px');
      }
    }
    await page.screenshot({ path: info.outputPath(`${name}.png`), fullPage: true });
  });
}
test('carousel, details, bookmarks and library', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Next top save' }).click();
  await expect(page.locator('.hero').getByRole('heading', { name: 'Silksong' })).toBeVisible();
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
  await expect(page.locator('.save-card')).toHaveCount(1);
  await page.locator('#platform-filter').selectOption('PS4');
  await expect(page.locator('.save-card')).toHaveCount(1);
  await page.locator('#platform-filter').selectOption('Xbox');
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


test('public artwork credits identify sources without changing the homepage', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.locator('.credits-section')).toHaveCount(0);
  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Artwork & credits' })).toBeVisible();
  await expect(page.locator('.credit-item')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'repository issues' })).toHaveAttribute('href', 'https://github.com/soggybiscuits/savestate/issues/new');
  await expect(page.locator('.credits-section')).toContainText('not affiliated');
  await page.getByRole('button', { name: 'Discover', exact: true }).click();
  await expect(page.locator('.brand')).toContainText('SAVESTATE');
  await expect(page.locator('.brand-logo')).toBeVisible();
  await expect(page.locator('.brand-logo')).toHaveAttribute('src', /savestate-logo\.svg$/);
  expect(await page.locator('.brand-logo').evaluate(el => el.complete && el.naturalWidth > 0)).toBe(true);
  await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', './src/assets/savestate-icon.svg');
  await expect(page.locator('[data-view="My Uploads"] + .side-new')).toBeVisible();
  await page.getByRole('button', { name: 'View Details' }).click();
  await page.getByText('Artwork & source credits', { exact: true }).click();
  await expect(page.getByRole('link', { name: 'SteamGridDB · ABH20' })).toHaveAttribute('href', 'https://www.steamgriddb.com/grid/244054');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440);
});


for (const [name,width,height] of [['desktop',1440,900],['wide',1920,1080],['1440p',2560,1440],['mobile',390,844]]) {
  test(`centered V2 layout at ${name}`, async ({page}, info) => {
    await page.setViewportSize({width,height});
    await page.goto('/');
    const toggle = page.getByRole('switch',{name:'Version 2 layout'});
    await expect(toggle).toHaveAttribute('aria-checked','false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked','true');
    await expect(page.locator('body')).toHaveClass(/version-2/);
    await expect(page.locator('.sidebar')).toHaveCount(0);
    await expect(page.getByRole('heading',{name:'Trending This Week'})).toBeVisible();
    await expect(page.locator('.v2-trending-card')).toHaveCount(10);
    await expect(page.locator('.recent .save-card')).toHaveCount(10);
    await expect(page.locator('.brand-logo')).toHaveAttribute('src',/savestate-logo\.svg$/);
    const geometry = await page.locator('.layout').boundingBox();
    expect(geometry.width).toBeLessThanOrEqual(1328.1);
    expect(Math.abs(geometry.x - (width-geometry.width)/2)).toBeLessThanOrEqual(1);
    if(width===2560) expect(geometry.width/width).toBeCloseTo(.519,2);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const broken = await page.locator('img').evaluateAll(imgs=>imgs.filter(i=>!i.complete || !i.naturalWidth).length);
    expect(broken).toBe(0);
    await page.screenshot({path:info.outputPath(`v2-${name}.png`),fullPage:true});
    await page.reload();
    await expect(toggle).toHaveAttribute('aria-checked','true');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-checked','false');
    await expect(page.locator('.sidebar')).toHaveCount(1);
  });
}
test('V2 navigation, shared state, search and save details',async({page})=>{
  await page.goto('/');
  const toggle=page.getByRole('switch',{name:'Version 2 layout'});
  await page.getByRole('button',{name:'View Details'}).click();
  await page.getByRole('button',{name:'Bookmark',exact:true}).click();
  await page.getByRole('button',{name:'Close dialog'}).click();
  await toggle.click();
  await page.getByRole('button',{name:'Library',exact:true}).click();
  await expect(page.locator('.save-card')).toHaveCount(1);
  await page.getByRole('button',{name:'Toggle search'}).click();
  await page.getByRole('searchbox').fill('Elden');
  await page.getByRole('searchbox').press('Enter');
  await expect(page.locator('.save-card')).toHaveCount(2);
  await page.locator('#platform-filter').selectOption('PS5');
  await expect(page.locator('.save-card')).toHaveCount(1);
  await toggle.click();
  await expect(page.locator('.save-card')).toHaveCount(1);
  await toggle.click();
  await page.getByRole('button',{name:'Discover',exact:true}).click();
  await page.locator('.v2-trending-card').first().click();
  await expect(page.getByRole('dialog',{name:'Elden Ring'})).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Request a Save',exact:true}).click();
  await expect(page.getByRole('dialog',{name:'New request'})).toBeVisible();
});
test('V2 mobile navigation and upload controls',async({page})=>{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('switch',{name:'Version 2 layout'}).click();
  await page.getByRole('button',{name:'Toggle navigation'}).click();
  await page.getByRole('button',{name:'My Uploads',exact:true}).click();
  await expect(page.getByRole('heading',{name:'My Uploads'})).toBeVisible();
  await page.getByRole('button',{name:'Upload a Save',exact:true}).click();
  await expect(page.getByRole('dialog',{name:'New upload'})).toBeVisible();
});
