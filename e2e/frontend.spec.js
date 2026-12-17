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
    const toggle = page.getByRole('button',{name:'Version 2 layout'});
    await expect(toggle).toHaveAttribute('aria-pressed','false');
    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed','true');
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
    await expect(toggle).toHaveAttribute('aria-pressed','true');
    await page.getByRole('button',{name:'Version 1 layout'}).click();
    await expect(toggle).toHaveAttribute('aria-pressed','false');
    await expect(page.locator('.sidebar')).toHaveCount(1);
  });
}
test('V2 navigation, shared state, search and save details',async({page})=>{
  await page.goto('/');
  const toggle=page.getByRole('button',{name:'Version 2 layout'});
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
  await page.getByRole('button',{name:'Version 1 layout'}).click();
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
  await page.getByRole('button',{name:'Version 2 layout'}).click();
  await page.getByRole('button',{name:'Toggle navigation'}).click();
  await page.getByRole('button',{name:'My Uploads',exact:true}).click();
  await expect(page.getByRole('heading',{name:'My Uploads'})).toBeVisible();
  await page.getByRole('button',{name:'Upload a Save',exact:true}).click();
  await expect(page.getByRole('dialog',{name:'New upload'})).toBeVisible();
});

for (const [name,width,height] of [['desktop',1440,900],['1440p',2560,1440],['mobile',390,844]]) {
  test(`V3 marked reference at ${name}`, async ({page},info)=>{
    await page.setViewportSize({width,height});
    await page.goto('/');
    await page.getByRole('button',{name:'Version 3 layout'}).click();
    await expect(page.locator('body')).toHaveClass(/version-3/);
    await expect(page.locator('.v3-banner-inner')).toContainText('SaveState beta preview');
    await expect(page.locator('.v3-banner-inner').getByRole('button',{name:'Learn More'})).toBeVisible();
    await expect(page.locator('.v2-kicker')).toHaveCount(0);
    await expect(page.locator('.v3-intro').getByRole('button',{name:'Join the Discord'})).toBeVisible();
    await expect(page.locator('.v3-intro').getByRole('button',{name:'Request a Save'})).toBeVisible();
    await expect(page.getByRole('heading',{name:'Trending Saves This Week'})).toBeVisible();
    await expect(page.locator('.v3-heading-link').getByRole('button',{name:'View all trending saves'})).toBeVisible();
    await expect(page.locator('.v2-trending .text-button')).toHaveCount(0);
    await expect(page.locator('.v2-activity')).toHaveCount(0);
    await expect(page.locator('.v3-footer')).toHaveCSS('background-color','rgb(34, 36, 40)');
    const footer = await page.locator('.v3-footer').evaluate(el => {
      const style = getComputedStyle(el);
      return { clip: style.clipPath, geometry: style.backgroundImage, width: el.getBoundingClientRect().width, contentTop: el.querySelector('.v3-footer-inner').getBoundingClientRect().top-el.getBoundingClientRect().top, padding: parseFloat(style.paddingTop), before: getComputedStyle(el,'::before').content, after: getComputedStyle(el,'::after').content };
    });
    expect(footer.clip).toMatch(/^polygon\(0px [\d.]+px, 100% 0px, 100% 100%, 0px 100%\)$/);
    expect(footer.geometry).toContain('image/svg+xml');
    expect(footer.width).toBeCloseTo(width,0);
    // CSS layout is quantized to fractional pixels; allow less than 1px of rounding.
    expect(footer.contentTop).toBeGreaterThanOrEqual(footer.padding - 1);
    expect(footer.before).toBe('none');
    expect(footer.after).toBe('none');
    await expect(page.locator('body')).toHaveCSS('background-color','rgb(10, 13, 17)');
    await expect(page.locator('.v3-footer .v3-footer-brand')).toBeAttached();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const layout=await page.locator('.layout').boundingBox();
    expect(layout.width).toBeLessThanOrEqual(1328.1);
    expect(Math.abs(layout.x-(width-layout.width)/2)).toBeLessThanOrEqual(1);
    if(width===2560) {
      const track=await page.locator('.v2-trending-track').boundingBox();
      const fifth=await page.locator('.v2-trending-card').nth(4).boundingBox();
      expect(Math.abs(fifth.x+fifth.width-(track.x+track.width))).toBeLessThanOrEqual(2);
    }
    await page.screenshot({path:info.outputPath(`v3-${name}.png`),fullPage:true});
    await page.reload();
    await expect(page.getByRole('button',{name:'Version 3 layout'})).toHaveAttribute('aria-pressed','true');
    await page.getByRole('button',{name:'View all trending saves'}).click();
    await expect(page.getByRole('heading',{name:'Trending Saves This Week'})).toBeVisible();
    await expect(page.locator('.save-card')).toHaveCount(10);
    await page.getByRole('button',{name:'Version 2 layout'}).click();
    await expect(page.locator('body')).not.toHaveClass(/version-3/);
    await page.getByRole('button',{name:'Version 1 layout'}).click();
    await expect(page.locator('.sidebar')).toBeAttached();
  });
}
test('V3 preview Discord, navigation and account menu',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'Version 3 layout'}).click();
  await page.locator('.v3-intro').getByRole('button',{name:'Join the Discord'}).click();
  await expect(page.getByRole('dialog',{name:'Join the Discord'})).toContainText('invite has not been configured');
  await page.keyboard.press('Escape');
  await page.locator('.v3-intro').getByRole('button',{name:'Request a Save'}).click();
  await expect(page.getByRole('dialog',{name:'New request'})).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('button',{name:'Account',exact:true}).click();
  await page.getByRole('dialog').getByRole('button',{name:'My Uploads'}).click();
  await expect(page.getByRole('heading',{name:'My Uploads'})).toBeVisible();
});

for(const [name,width,height] of [['desktop',1440,900],['1440p',2560,1440],['mobile',390,844]]) {
  test(`V4 curved footer at ${name}`,async({page},info)=>{
    await page.setViewportSize({width,height});
    await page.goto('/');
    await page.getByRole('button',{name:'Version 4 layout'}).click();
    await expect(page.locator('body')).toHaveClass(/version-4/);
    await expect(page.locator('body')).toHaveCSS('background-image',/background-graphite-v4\.svg/);
    const backgroundAsset = await page.request.get(new URL('src/assets/background-graphite-v4.svg',page.url()).href);
    expect(backgroundAsset.ok()).toBe(true);
    await expect(page.locator('body')).toHaveCSS('background-image',/background-graphite-continuation-v4\.svg/);
    await expect(page.locator('body')).toHaveCSS('background-position',/^50% 100%,/);
    const continuationAsset = await page.request.get(new URL('src/assets/background-graphite-continuation-v4.svg',page.url()).href);
    expect(continuationAsset.ok()).toBe(true);
    await expect(page.locator('.brand-logo').first()).toHaveAttribute('src',/savestate-wordmark-v4\.svg$/);
    await expect(page.locator('.v4-footer-bottom .brand-logo')).toHaveAttribute('src',/savestate-ribbon\.svg$/);
    await expect(page.locator('.v4-footer-bottom .brand-logo')).toHaveCSS('width','48px');
    await expect(page.locator('.brand-logo').first()).toBeVisible();
    expect(await page.locator('.brand-logo').first().evaluate(el=>el.complete && el.naturalWidth>0)).toBe(true);
    await expect(page.locator('.v3-footer')).toHaveCount(0);
    await expect(page.locator('.v4-footer-cta')).toBeVisible();
    await expect(page.locator('.v4-footer-surface')).toHaveCSS('mask-image',/C300 55 500 72 720 72/);
    const footer=await page.locator('.v4-footer').evaluate(el=>{
      const surface=el.querySelector('.v4-footer-surface'), rect=surface.getBoundingClientRect(), card=el.querySelector('.v4-footer-cta').getBoundingClientRect(), style=getComputedStyle(surface), curveHeight=parseFloat(style.maskSize.split(',')[0].trim().split(' ')[1]);
      return {width:el.getBoundingClientRect().width,curveTop:rect.top,curveBottom:rect.top+curveHeight,cardTop:card.top,cardBottom:card.bottom,background:style.backgroundColor,maskRepeat:style.maskRepeat};
    });
    expect(footer.width).toBeCloseTo(width,0);
    expect(footer.cardTop).toBeGreaterThan(footer.curveTop);
    expect(footer.cardTop).toBeLessThan(footer.curveBottom);
    expect(footer.cardBottom).toBeGreaterThan(footer.curveBottom);
    expect(footer.background).toBe('rgba(58, 63, 71, 0.68)');
    expect(footer.maskRepeat).toBe('no-repeat, no-repeat');
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({path:info.outputPath(`v4-${name}.png`),fullPage:true});
    await expect(page.locator('.v4-footer-cta')).toContainText('Help keep SaveState free.');
    for (const [label,title,message] of [['Support SaveState','Support SaveState','No payments are being accepted'],['Discord','Join the Discord','invite has not been configured'],['X','SaveState on X','profile has not been configured']]) {
      await page.locator('.v4-footer-cta').getByRole('button',{name:label,exact:true}).click();
      await expect(page.getByRole('dialog',{name:title})).toContainText(message);
      await page.keyboard.press('Escape');
    }
    await page.keyboard.press('Escape');
    await page.reload();
    await expect(page.getByRole('button',{name:'Version 4 layout'})).toHaveAttribute('aria-pressed','true');
    await page.getByRole('button',{name:'Version 3 layout'}).click();
    await expect(page.locator('.v3-footer')).toBeAttached();
    await expect(page.locator('.brand-logo').first()).toHaveAttribute('src',/savestate-logo\.svg$/);
    await expect(page.locator('.v4-footer')).toHaveCount(0);
  });
}

for (const [name,width,height] of [['desktop',1440,900],['mobile',390,844]]) {
  test(`V4 installation guides navigation at ${name}`,async({page},info)=>{
    await page.setViewportSize({width,height});
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto('/');
    await page.getByRole('button',{name:'Version 4 layout'}).click();
    const guide=page.locator('#installation-guides');
    await expect(guide).toBeAttached();
    expect(await guide.evaluate(el=>el.previousElementSibling.classList.contains('v3-recent'))).toBe(true);
    const nav=page.getByRole('navigation',{name:'Main navigation'});
    if(width===390) await page.getByRole('button',{name:'Toggle navigation'}).click();
    await nav.getByRole('link',{name:'Installation Guides'}).click();
    await expect(guide).toBeFocused();
    await expect(guide.getByRole('heading',{name:'Installation Guides',exact:true})).toBeInViewport();
    await expect(guide.locator('.guide-card')).toHaveCount(3);
    await guide.locator('summary').first().click();
    await expect(guide.locator('details').first()).toHaveAttribute('open','');
    await expect(guide.getByRole('link',{name:'Official PS4 instructions'})).toBeVisible();
    await guide.locator('summary').first().click();
    expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({path:info.outputPath(`v4-guides-${name}.png`),fullPage:true});
    if(width===390) await page.getByRole('button',{name:'Toggle navigation'}).click();
    await nav.getByRole('button',{name:'Games',exact:true}).click();
    await expect(guide).toHaveCount(0);
    if(width===390) await page.getByRole('button',{name:'Toggle navigation'}).click();
    await nav.getByRole('link',{name:'Installation Guides'}).click();
    await expect(guide).toBeFocused();
    await expect(guide.getByRole('heading',{name:'Installation Guides',exact:true})).toBeInViewport();
    await page.getByRole('button',{name:'Version 3 layout'}).click();
    await expect(guide).toHaveCount(0);
  });
}
