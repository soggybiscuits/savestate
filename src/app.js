import { icon } from './icons.js';
import { communityUrl } from './community.js';
import { saves, filterSaves, ranked, formatCount, wrapIndex } from './data.js';
import { catalog, steamMetadata, assetUrl } from './catalog.js';

const nav = [['Discover','compass'],['Games','games'],['Saves','saves'],['Requests','request'],['Library','library'],['My Uploads','upload'],['Settings','settings'],['Help','help']];
const state = { view: 'Discover', index: 0, query: '', platform: 'All', bookmarks: [], requests: [], uploads: [], reduced: false, layoutVersion: '1' };
try {
  const saved = JSON.parse(localStorage.getItem('savestate-demo') || '{}');
  if (Array.isArray(saved.bookmarks)) state.bookmarks = saved.bookmarks.filter(id => saves.some(s => s.id === id));
  state.reduced = saved.reduced === true;
  state.layoutVersion = ['1','2','3','4'].includes(saved.layoutVersion) ? saved.layoutVersion : '1';
} catch {}
const persist = () => { try { localStorage.setItem('savestate-demo', JSON.stringify({ bookmarks: state.bookmarks, reduced: state.reduced, layoutVersion: state.layoutVersion })); } catch {} };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const app = document.querySelector('#app');
const topSaves = ranked(saves).slice(0,3);
const events = [
  ['New save uploaded','Cyberpunk 2077 — Max Level','4h ago','upload','cyber-phantom'],
  ['Save updated','Elden Ring — v1.16','5h ago','clock','elden-ng'],
  ['Request fulfilled','Baldur’s Gate 3 — 100%','6h ago','request','bg3-act2'],
  ['New save uploaded','Resident Evil 4 — All Unlocks','8h ago','upload','re4-start']
];
function activityList() {
  return `<ul class="activity-list">${events.map(([event,game,age,i,id]) => `<li><button data-detail="${id}"><span class="activity-icon">${icon(i,16)}</span><span><strong>${event}</strong><small>${game}</small><time>${age}</time></span></button></li>`).join('')}</ul>`;
}
let timer, lastFocus, toastTimer;
const ib = (name, label, action) => `<button class="icon-button" type="button" aria-label="${label}" data-action="${action}">${icon(name)}</button>`;
const art = (s, hero = false) => {
  const entry = catalog[s.game];
  if (!entry) return `<div class="art ${hero ? 'hero-art' : 'cover-art'}"><img class="art-symbol" src="./src/placeholder.svg" alt=""></div>`;
  return `<div class="art ${hero ? 'hero-art' : 'cover-art'}"><img class="art-image" src="${assetUrl(hero ? entry.slug + '-screenshot.jpg' : entry.cover)}" alt=""></div>`;
};
function card(s, game = false) {
  return `<button class="save-card" ${game ? `data-game="${s.id}"` : `data-detail="${s.id}"`} type="button">
    ${art(s)}<span class="card-body"><span class="card-game">${esc(s.game)}</span><span class="card-title">${esc(s.title)}</span>
    <span class="card-meta"><span class="platform">${esc(s.platform)}</span><span>${icon('clock',12)} ${esc(s.age)}</span></span></span></button>`;
}
function sidebar() {
  return `<aside class="sidebar" aria-label="Main navigation">
    <nav>${nav.map(([name, i], n) => `${n === 6 ? '<div class="nav-divider"></div>' : ''}<button type="button" class="nav-item ${state.view === name ? 'active' : ''}" data-view="${name}" ${state.view === name ? 'aria-current="page"' : ''}>${icon(i)}<span>${name}</span></button>${name === 'My Uploads' ? `<button class="primary side-new" data-action="new">${icon('plus')} New ${icon('chevron',15)}</button>` : ''}`).join('')}</nav>
    <button class="side-foot" data-action="account">${icon('user',24)} <span>Guest <small>Demo session</small></span></button></aside>`;
}
function rail() {
  return `<aside class="rail" aria-label="Save activity">
    <section class="rail-panel"><div class="rail-heading">${icon('saves',16)}<h2>Top Saves</h2></div><p class="rail-note">This week · Demo</p>
      <ol class="rank-list">${ranked(saves).slice(0,4).map(s => `<li><button data-detail="${s.id}" aria-label="${esc(s.game)} — ${esc(s.title)}" title="${esc(s.game)} — ${esc(s.title)}"><img src="${assetUrl(catalog[s.game].cover)}" alt=""><span><strong>${esc(s.game)}</strong><span class="rank-save-title" title="${esc(s.title)}">${esc(s.title)}</span><small>${(s.downloads/1000).toFixed(1)}K downloads</small><i style="--progress:${s.downloads / 24812 * 100}%"></i></span></button></li>`).join('')}</ol></section>
    <section class="rail-panel"><div class="rail-heading">${icon('clock',16)}<h2>Activity Feed</h2></div><p class="rail-note">Recent · Demo <button class="rail-more" data-action="activity">View all →</button></p>
      ${activityList()}
    </section></aside>`;
}
function hero() {
  const s = topSaves[state.index];
  return `<section class="hero-section" aria-label="Top Saves This Week">
    <div class="hero ${s.tone}">${art(s,true)}<div class="hero-content">
      <span class="eyebrow"><span class="eyebrow-line"></span> Top Saves This Week</span>
      <h1 class="hero-logo">${catalog[s.game]?.logo ? `<img src="${assetUrl(catalog[s.game].logo)}" alt="${esc(s.game)}">` : esc(s.game)}</h1><p class="hero-title">${esc(s.title)}</p>
      <div class="hero-meta"><span>${esc(s.platform)}</span><span>${esc(s.category)}</span></div>
      <div class="hero-count">${icon('download',18)} ${formatCount(s.downloads)} Downloads <small>· Demo</small></div>
      <div class="hero-actions"><button class="primary" data-action="download">${icon('download',16)} Download Save</button>
      <button class="secondary" data-detail="${s.id}">${icon('bookmark',16)} View Details</button></div>
    </div><div class="carousel-controls">${ib('left','Previous top save','prev')}${ib('chevron','Next top save','next')}</div>
    <div class="dots">${topSaves.map((_,i) => `<button class="${i === state.index ? 'selected' : ''}" data-slide="${i}" aria-label="Show top save ${i+1}" aria-pressed="${i === state.index}"></button>`).join('')}</div></div>
  </section>`;
}
function discover() {
  return `${hero()}<section class="recent"><div class="section-heading"><h2>Recently Uploaded</h2><button class="text-button" data-view="Saves">View all ${icon('chevron',15)}</button></div>
    <div class="card-grid">${saves.slice(0,10).map(s => card(s)).join('')}</div></section>`;
}
function collection() {
  const games = state.view === 'Games';
  const source = state.view === 'Library' ? saves.filter(s => state.bookmarks.includes(s.id)) : state.view === 'Trending' ? ranked(saves) : saves;
  let list = filterSaves(source, state.query, state.platform);
  if (games) list = list.filter((s,i,a) => a.findIndex(x => x.game === s.game) === i);
  return `<section><div class="section-heading"><h1>${state.view === 'Trending' ? 'Trending Saves This Week' : esc(state.view)}</h1></div>
    <div class="filter-row"><label for="platform-filter">${icon('filter',16)} Platform</label><select id="platform-filter">${['All','PS4','PS5','PC','Xbox'].map(p => `<option ${p === state.platform ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
    <div class="card-grid">${list.map(s => card(s, games)).join('')}</div>${list.length ? '' : '<p class="empty">No matching saves. Try a different search or platform.</p>'}</section>`;
}
function creditLink(url, label) {
  return url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>` : '';
}
function gameCredits(game) {
  const entry = catalog[game], metadata = entry && steamMetadata[entry.slug];
  if (!entry) return '';
  return `<details class="game-credits"><summary>Artwork &amp; source credits</summary>
    ${metadata?.publishers?.length ? `<p>Publisher: ${esc(metadata.publishers.join(', '))}</p>` : ''}
    <p>Cover: ${creditLink(entry.gridPage, entry.coverCredit || 'Cover source')}</p>
    ${entry.logoPage ? `<p>Logo: ${creditLink(entry.logoPage, entry.logoCredit || 'Logo source')}</p>` : ''}
    ${metadata?.screenshotSource ? `<p>Screenshot: ${creditLink(metadata.screenshotSource, 'Steam source')}</p>` : ''}
    ${metadata?.storeUrl ? `<p>Game information: ${creditLink(metadata.storeUrl, 'Steam store')}</p>` : ''}
  </details>`;
}
function credits() {
  return `<section class="credits-section" aria-labelledby="credits-title">
    <h2 id="credits-title">Artwork &amp; credits</h2>
    <p>SaveState is an independent, free, noncommercial community resource focused on PlayStation 4 and PlayStation 5 game saves. Game titles, artwork, logos, screenshots and trademarks belong to their respective rights holders. SaveState is not affiliated with or endorsed by Sony, game publishers, Valve, Steam or SteamGridDB.</p>
    <p>Thanks to the game creators and SteamGridDB community. Individual artwork sources and contributors are credited in each game's or save's details under Artwork &amp; source credits.</p>
    <p class="muted">Attribution does not imply a license or public-domain status. For artwork concerns, contact the maintainer privately via ${creditLink('https://github.com/soggybiscuits', 'GitHub profile contact options')} if available, or use ${creditLink('https://github.com/soggybiscuits/savestate/issues/new', 'repository issues')} for non-sensitive credit corrections. Do not post private contact details or legal documents publicly.</p>
  </section>`;
}
function otherView() {
  if (state.view === 'Requests' || state.view === 'My Uploads') {
    const request = state.view === 'Requests', items = request ? state.requests : state.uploads;
    return `<section><div class="section-heading"><h1>${state.view}</h1></div><p class="empty">Demo workspace. Entries stay in this session.</p>
      <button class="primary" data-action="${request ? 'request' : 'upload'}">${icon('plus',16)} ${request ? 'New request' : 'New upload'}</button>
      ${items.map(x => `<p class="empty">${esc(x)} · Draft</p>`).join('')}</section>`;
  }
  if (state.view === 'Settings') return `<section><div class="section-heading"><h1>Settings</h1></div><label class="setting"><input type="checkbox" id="motion" ${state.reduced ? 'checked' : ''}> Reduce motion</label></section>`;
  return `<section><div class="section-heading"><h1>Help</h1></div><div class="empty"><h2>About this prototype</h2><p>Browse demo PS4 and PS5 saves, filter by platform, and bookmark saves to your library. Downloads and uploads are previews until a backend is approved.</p></div>${credits()}</section>`;
}
function layoutSwitch() {
  return `<div class="layout-switch-wrap"><span class="layout-switch-label" aria-hidden="true">Layout</span><div class="layout-options" role="group" aria-label="Choose layout version">${['1','2','3','4'].map(v => `<button type="button" data-action="layout-version" data-version="${v}" aria-pressed="${state.layoutVersion === v}" aria-label="Version ${v} layout">V${v}</button>`).join('')}</div></div>`;
}
function v2Navigation() {
  return `<nav class="v2-nav" aria-label="Main navigation">${nav.map(([name]) => `<button type="button" class="v2-nav-item ${state.view === name ? 'active' : ''}" data-view="${name}" ${state.view === name ? 'aria-current="page"' : ''}>${name}</button>`).join('')}</nav>`;
}
function v2Trending() {
  return `<section class="v2-trending" aria-labelledby="v2-trending-title"><div class="section-heading"><h2 id="v2-trending-title">Trending This Week</h2><div class="v2-section-actions"><button class="text-button" data-view="Saves">View all ${icon('chevron',15)}</button>${ib('left','Previous trending saves','trending-prev')}${ib('chevron','Next trending saves','trending-next')}</div></div>
    <div class="v2-trending-track" tabindex="0" aria-label="Ranked saves">${ranked(saves).slice(0,10).map((s,i) => `<button type="button" class="v2-trending-card" data-detail="${s.id}" aria-label="Rank ${i+1}: ${esc(s.game)} — ${esc(s.title)}">
      <span class="v2-trending-cover">${art(s)}<span class="v2-rank ${i<3?'top-three':''}">${i+1}</span><span class="platform">${esc(s.platform)}</span></span>
      <span class="v2-game-name">${esc(s.game)}</span><span class="v2-save-name">${esc(s.title)}</span><span class="v2-downloads">${icon('download',12)} ${formatCount(s.downloads)} downloads</span></button>`).join('')}</div></section>`;
}
function v2Discover() {
  return `<div class="v2-intro"><div><p class="v2-kicker">SAVESTATE</p><h2>Game saves for PS4 and PS5.</h2><p class="v2-subtitle">Discover, download and share free community game saves.</p></div><div class="v2-intro-actions"><button class="secondary" data-action="request">${icon('request',16)} Request a Save</button></div></div>
  ${hero()}${v2Trending()}<section class="recent"><div class="section-heading"><h2>Recently Uploaded</h2><button class="text-button" data-view="Saves">View all ${icon('chevron',15)}</button></div><div class="card-grid">${saves.slice(0,10).map(s => card(s)).join('')}</div></section>
  <section class="v2-activity" aria-labelledby="v2-activity-title"><div class="section-heading"><h2 id="v2-activity-title">Community Activity</h2><button class="text-button" data-action="activity">View all →</button></div>${activityList()}</section>`;
}
function v2Shell(content) {
  return `<div class="v2-announcement"><div>Independent community game saves · Prototype</div></div><header class="v2-header"><div class="topbar">
    <button class="brand" data-view="Discover" aria-label="SaveState home"><img class="brand-logo" src="${assetUrl(state.layoutVersion === '4' ? 'savestate-wordmark-v4.svg' : 'savestate-logo.svg')}" alt=""><span class="brand-label">SAVESTATE</span></button>
    ${v2Navigation()}
    <div class="header-actions"><button class="primary v2-upload" data-action="upload" aria-label="Upload a Save">${icon('upload',16)} <span>Upload a Save</span></button><button class="icon-button" type="button" aria-label="Toggle search" aria-controls="search-form" aria-expanded="${state.view === 'Saves'}" data-action="v2-search">${icon('search')}</button>${ib('bell','Notifications','notifications')}${ib('user','Account','account')}<button class="mobile-menu icon-button" data-action="menu" aria-label="Toggle navigation" aria-expanded="false">${icon('menu')}</button></div>
    <form class="search v2-search ${state.view === 'Saves' ? 'open' : ''}" id="search-form" role="search">${icon('search',18)}<input id="search" type="search" placeholder="Search games, saves, or platforms…" aria-label="Search games, saves, or platforms" value="${esc(state.query)}"><kbd>/</kbd></form>
    </div></header><div class="layout"><main id="main">${content}</main></div><footer class="v2-footer"><span>SaveState · Independent community resource</span><button class="text-button" data-view="Help">Help &amp; credits</button></footer>`;
}
function v3Trending() {
  return v2Trending().replace('<h2 id="v2-trending-title">Trending This Week</h2>', `<div class="v3-heading-link"><h2 id="v2-trending-title">Trending Saves This Week</h2><button class="v3-view-arrow" data-view="Trending" aria-label="View all trending saves" title="View all trending saves">${icon('chevron',23)}</button></div>`).replace(`<button class="text-button" data-view="Saves">View all ${icon('chevron',15)}</button>`, '');
}
function installationGuides() {
  return `<section class="installation-guides" id="installation-guides" aria-labelledby="installation-guides-title" tabindex="-1">
    <div class="section-heading"><h2 id="installation-guides-title">Installation Guides</h2><span class="v3-section-note">PS4 &amp; PS5</span></div>
    <p class="guide-intro">Find the right method for your game and console before importing a save.</p>
    <div class="guide-grid">
      <article class="guide-card"><div class="guide-card-top"><span class="guide-icon">${icon('games',24)}</span><span class="guide-tag">PS4</span></div><h3>Installing PS4 saves</h3><p>Import compatible PS4 saved data using a USB drive.</p><details><summary>View instructions ${icon('chevron',16)}</summary><ol><li>Check the game, region, title ID, version and account compatibility. Back up your own save first.</li><li>Connect a USB drive containing the compatible saved data.</li><li>In Settings, open Application Saved Data Management and choose the USB saved data option, then copy to system storage.</li><li>Choose the correct game and save. Confirm any overwrite only after checking your backup.</li></ol><a href="https://www.playstation.com/en-us/support/hardware/ps4-manage-storage-space/" target="_blank" rel="noopener noreferrer">Official PS4 instructions ↗</a></details></article>
      <article class="guide-card"><div class="guide-card-top"><span class="guide-icon">${icon('games',24)}</span><span class="guide-tag">PS4 on PS5</span></div><h3>PS4 saves on PS5</h3><p>Use the PS4 saved data menu for backwards-compatible games.</p><details><summary>View instructions ${icon('chevron',16)}</summary><ol><li>Check that the save is for the PS4 edition of your game and is compatible with your account. Back up existing progress.</li><li>Connect the USB drive containing the compatible PS4 save.</li><li>Open Settings, then Saved Data and Game/App Settings. Choose Saved Data (PS4), and the USB copy option.</li><li>Choose the save and copy it to console storage. PS4-to-PS5 edition conversion depends on the game.</li></ol><a href="https://www.playstation.com/en-us/support/hardware/ps5-manage-storage-space/" target="_blank" rel="noopener noreferrer">Official PS5 storage instructions ↗</a></details></article>
      <article class="guide-card"><div class="guide-card-top"><span class="guide-icon">${icon('save',24)}</span><span class="guide-tag">PS5</span></div><h3>Native PS5 saves</h3><p>Understand PS5 save transfers and their limitations.</p><details><summary>View instructions ${icon('chevron',16)}</summary><ol><li>Native PS5 saves do not support individual USB save imports through standard console settings.</li><li>For your own compatible saves, use PlayStation Plus cloud storage or supported console-to-console transfer.</li><li>Check the game's own cross-save or migration options. Full console restores erase existing console data and are not a routine save import method.</li></ol><a href="https://www.playstation.com/en-us/support/hardware/transfer-games-saved-data-ps4-ps5/" target="_blank" rel="noopener noreferrer">Official transfer instructions ↗</a></details></article>
    </div>
    <div class="guide-notice">${icon('info',20)}<div><strong>Before you import a save</strong><p>Back up your progress. Saves may be account-bound or require game-specific preparation; a matching game title alone is not enough. Never run executable files included in a save archive. SaveState downloads and save-specific installation instructions are not enabled in this preview.</p></div></div>
  </section>`;
}
function v3Discover() {
  return `<section class="v2-intro v3-intro"><div><h2>Game saves for PS4 and PS5.</h2><p class="v2-subtitle">Browse, download, and share community saves, 100% free.</p></div><div class="v2-intro-actions"><button class="secondary" data-action="discord">${icon('request',17)} Join the Discord</button><button class="secondary" data-action="request">${icon('games',17)} Request a Save</button></div></section>
  ${hero()}${v3Trending()}<section class="recent v3-recent"><div class="section-heading"><div class="v3-heading-link"><h2>Recently Uploaded</h2><button class="v3-view-arrow" data-view="Saves" aria-label="View all recently uploaded saves" title="View all recently uploaded saves">${icon('chevron',23)}</button></div><span class="v3-section-note">Latest community saves · Demo</span></div><div class="card-grid">${saves.slice(0,10).map(s => card(s)).join('')}</div></section>${state.layoutVersion === '4' ? installationGuides() : ''}`;
}
function v3Navigation() {
  return `<nav class="v2-nav v3-nav" aria-label="Main navigation">${nav.slice(0,5).map(([name]) => `<button type="button" class="v2-nav-item ${state.view === name || (name === 'Saves' && state.view === 'Trending') ? 'active' : ''}" data-view="${name}" ${state.view === name || (name === 'Saves' && state.view === 'Trending') ? 'aria-current="page"' : ''}>${name}</button>`).join('')}${state.layoutVersion === '4' ? '<a class="v2-nav-item guide-nav-link" href="#installation-guides" data-guide-link>Installation Guides</a>' : ''}</nav>`;
}
function v3Footer() {
  return `<footer class="v3-footer"><div class="v3-footer-inner"><div class="v3-footer-brand"><button class="brand" data-view="Discover" aria-label="SaveState home in footer"><img class="brand-logo" src="${assetUrl(state.layoutVersion === '4' ? 'savestate-wordmark-v4.svg' : 'savestate-logo.svg')}" alt=""><span class="brand-label">SAVESTATE</span></button><p>Pick up where you left off.</p><span>Free, independent community game saves.</span></div><div class="v3-footer-links"><h3>Explore</h3><button data-view="Games">Games</button><button data-view="Saves">Saves</button><button data-view="Requests">Requests</button></div><div class="v3-footer-links"><h3>Community</h3><button data-action="request">Request a save</button><button data-action="discord">Discord</button><button data-view="Help">Help &amp; credits</button></div><div class="v3-footer-links"><h3>Your account</h3><button data-view="Library">Library</button><button data-view="My Uploads">My Uploads</button><button data-view="Settings">Settings</button></div><div class="v3-footer-bottom"><span>SaveState · Independent project</span><span>Not affiliated with Sony or game publishers.</span><span>Prototype · Demo data</span></div></div></footer>`;
}
function supportAction(service, label, glyph, primary = false) {
  const url = communityUrl(service);
  const classes = primary ? 'primary support-action' : 'secondary support-action';
  const content = `${icon(glyph,18)} <span>${label}</span>`;
  return url ? `<a class="${classes}" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${content}</a>` : `<button type="button" class="${classes}" data-action="${service}">${content}</button>`;
}
function v4Footer() {
  return `<footer class="v4-footer"><div class="v4-footer-surface" aria-hidden="true"><svg viewBox="0 0 1440 112" preserveAspectRatio="none" focusable="false"><path fill="currentColor" d="M0 0 Q720 220 1440 0 V112 H0 Z"/></svg></div><div class="v4-footer-inner">
    <section class="v4-footer-cta" aria-label="Support SaveState"><div class="support-copy"><h2>Help keep SaveState free.</h2><p>Your support helps cover hosting, storage, security and continued development.</p><span class="support-note">Always voluntary. No paywalls or exclusive saves.</span></div><div class="v4-footer-actions">${supportAction('kofi','Support SaveState','heart',true)}${supportAction('discord','Discord','discord')}${supportAction('x','X','x-social')}</div></section>
    <nav class="v4-footer-nav" aria-label="Footer navigation"><div><button data-view="Games">Games</button><button data-view="Saves">Saves</button><button data-view="Requests">Requests</button><button data-view="Library">Library</button></div><div><button data-view="My Uploads">My Uploads</button><button data-view="Settings">Settings</button><button data-view="Help">Help &amp; credits</button></div></nav>
    <div class="v4-footer-bottom"><span>SaveState · Independent community project</span><button class="brand" data-view="Discover" aria-label="SaveState home in footer"><img class="brand-logo" src="${assetUrl(state.layoutVersion === '4' ? 'savestate-wordmark-v4.svg' : 'savestate-logo.svg')}" alt=""><span class="brand-label">SAVESTATE</span></button><span>Not affiliated with Sony or game publishers.<br>Prototype · Demo data</span></div>
    </div></footer>`;
}
function v3Shell(content) {
  return v2Shell(content)
    .replace('<div>Independent community game saves · Prototype</div>', `<div class="v3-banner-inner"><span class="v3-banner-icon">${icon('games',16)}</span><span>SaveState beta preview — more games, features, and save tools are on the way.</span><button data-view="Help">Learn More ${icon('chevron',13)}</button></div>`)
    .replace(v2Navigation(), v3Navigation())
    .replace('<footer class="v2-footer"><span>SaveState · Independent community resource</span><button class="text-button" data-view="Help">Help &amp; credits</button></footer>', state.layoutVersion === '4' ? v4Footer() : v3Footer());
}
function render() {
  document.body.classList.toggle('version-2', state.layoutVersion !== '1');
  document.body.classList.toggle('version-3', ['3','4'].includes(state.layoutVersion));
  document.body.classList.toggle('version-4', state.layoutVersion === '4');
  const content = state.view === 'Discover' ? (['3','4'].includes(state.layoutVersion) ? v3Discover() : state.layoutVersion === '2' ? v2Discover() : discover()) : ['Games','Saves','Library','Trending'].includes(state.view) ? collection() : otherView();
  if (state.layoutVersion !== '1') {
    app.innerHTML = (['3','4'].includes(state.layoutVersion) ? v3Shell(content) : v2Shell(content)) + `<dialog id="dialog" aria-labelledby="dialog-title"></dialog><div class="toast" role="status" aria-live="polite"></div>` + layoutSwitch();
    document.body.classList.toggle('reduce-motion', state.reduced);
    return;
  }
  app.innerHTML = `<header class="topbar">
    <button class="brand" data-view="Discover" aria-label="SaveState home"><img class="brand-logo" src="${assetUrl(state.layoutVersion === '4' ? 'savestate-wordmark-v4.svg' : 'savestate-logo.svg')}" alt=""><span class="brand-label">SAVESTATE</span></button>
    <button class="mobile-menu icon-button" data-action="menu" aria-label="Toggle navigation" aria-expanded="false">${icon('menu')}</button>
    <form class="search" id="search-form" role="search">${icon('search',18)}<input id="search" type="search" placeholder="Search games, saves, or platforms…" aria-label="Search games, saves, or platforms" value="${esc(state.query)}"><kbd>/</kbd></form>
    <div class="header-actions">${ib('bell','Notifications','notifications')}${ib('upload','Upload a save','upload')}${ib('user','Account','account')}</div>
    </header><div class="layout">${sidebar()}<main id="main">${content}</main>${rail()}</div>
    <dialog id="dialog" aria-labelledby="dialog-title"></dialog><div class="toast" role="status" aria-live="polite"></div>` + layoutSwitch();
  document.body.classList.toggle('reduce-motion', state.reduced);
}
function notify(message) {
  const el = document.querySelector('.toast');
  el.textContent = message; el.classList.add('visible');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('visible'), 3200);
}
function dialog(title, content) {
  const d = document.querySelector('#dialog');
  const wasOpen = d.open;
  if (!wasOpen) lastFocus = document.activeElement;
  d.innerHTML = `<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2>${ib('close','Close dialog','close')}</div>${content}`;
  d.onclose = () => { if (lastFocus?.isConnected) lastFocus.focus(); };
  if (!wasOpen) d.showModal();
  else d.querySelector('[data-action="close"]').focus();
}
function details(id) {
  const s = saves.find(x => x.id === id); if (!s) return;
  const bookmarked = state.bookmarks.includes(id);
  const entry = catalog[s.game], metadata = entry && steamMetadata[entry.slug];
  dialog(s.game, `<p class="detail-title">${esc(s.title)}</p><div class="detail-meta"><span class="platform">${esc(s.platform)}</span> <span>${esc(s.category)} · v${esc(s.version)}</span></div>
    <p class="muted">Uploaded by ${esc(s.author)} · ${esc(s.age)}</p><p class="muted">${formatCount(s.downloads)} demo downloads</p>
    ${metadata ? `<img class="detail-shot" src="${assetUrl(entry.slug + '-screenshot.jpg')}" alt="Steam screenshot of ${esc(s.game)}"><p class="muted">${esc(metadata.description)}</p><p class="source-links"><a href="${esc(metadata.storeUrl)}" target="_blank" rel="noopener noreferrer">Steam store</a> · <a href="${esc(entry.gridPage)}" target="_blank" rel="noopener noreferrer">Cover source</a></p>` : ''}
    ${gameCredits(s.game)}
    <p>Installation instructions and files will be available after backend approval.</p>
    <div class="dialog-actions"><button class="primary" data-action="download">${icon('download',16)} Download Save</button>
    <button class="secondary" data-action="bookmark" data-id="${id}">${icon('bookmark',16)} ${bookmarked ? 'Remove bookmark' : 'Bookmark'}</button></div>`);
}
function navigate(view, keepQuery = false) {
  state.view = view; state.platform = 'All'; if (!keepQuery) state.query = '';
  render(); schedule();
}
function slide(index, focusAction) {
  state.index = wrapIndex(index, topSaves.length);
  render(); schedule();
  if (focusAction) document.querySelector(`[data-action="${focusAction}"]`)?.focus();
}
function schedule() {
  clearInterval(timer);
  if (state.view === 'Discover' && !state.reduced && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    timer = setInterval(() => {
      if (!document.hidden && !document.querySelector('dialog[open]') && !document.querySelector('.hero-section:hover') && !document.querySelector('.hero-section:focus-within') && !document.querySelector('.search:focus-within')) {
        state.index = wrapIndex(state.index + 1, topSaves.length);
        const section = document.querySelector('.hero-section');
        if (section) { const tmp = document.createElement('div'); tmp.innerHTML = hero(); section.replaceWith(tmp.firstElementChild); }
      }
    }, 9000);
}
function draft(kind) {
  dialog(kind === 'upload' ? 'New upload' : 'New request', `<p class="muted">Prototype only. This creates a local draft for this session.</p>
    <form id="draft-form" data-kind="${kind}"><label>Game title<input name="game" required maxlength="100" placeholder="Enter game title"></label>
    <label>Platform<select name="platform"><option>PS4</option><option>PS5</option><option>PC</option><option>Xbox</option></select></label>
    ${kind === 'upload' ? '<label>Save file (preview only)<input name="file" type="file" required></label>' : ''}
    <label>Save description<textarea name="description" required maxlength="300"></textarea></label>
    <button class="primary" type="submit">Save draft</button></form>`);
}
document.addEventListener('click', e => {
  const guideLink = e.target.closest('[data-guide-link]');
  if (guideLink && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
    e.preventDefault();
    if (state.view !== 'Discover') navigate('Discover');
    const target = document.getElementById('installation-guides');
    if (target) {
      document.querySelector('.v3-nav')?.classList.remove('open');
      document.querySelector('[data-action="menu"]')?.setAttribute('aria-expanded','false');
      target.focus({preventScroll:true});
      target.scrollIntoView({behavior: state.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block:'start'});
    }
    return;
  }
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.view) { navigate(b.dataset.view); return; }
  if (b.dataset.game) {
    const game = saves.find(s => s.id === b.dataset.game)?.game;
    const entry = catalog[game], metadata = entry && steamMetadata[entry.slug];
    if (game) dialog(game, `${metadata ? `<img class="detail-shot" src="${assetUrl(entry.slug + '-screenshot.jpg')}" alt="Steam screenshot of ${esc(game)}"><p class="muted">${esc(metadata.description)}</p><p class="source-links"><a href="${esc(metadata.storeUrl)}" target="_blank" rel="noopener noreferrer">Steam store</a></p>` : ''}
      ${gameCredits(game)}<p class="muted">Demo saves for this game</p><div class="dialog-options">${saves.filter(s => s.game === game).map(s => `<button class="secondary" data-detail="${s.id}">${esc(s.title)}</button>`).join('')}</div>`);
    return;
  }
  if (b.dataset.detail) { details(b.dataset.detail); return; }
  if (b.dataset.slide !== undefined) { slide(Number(b.dataset.slide)); document.querySelector(`[data-slide="${state.index}"]`)?.focus(); return; }
  const action = b.dataset.action;
  if (action === 'layout-version') { if (!['1','2','3','4'].includes(b.dataset.version)) return; state.layoutVersion = b.dataset.version; persist(); render(); schedule(); document.querySelector(`[data-action="layout-version"][data-version="${state.layoutVersion}"]`)?.focus({preventScroll:true}); return; }
  if (['discord','kofi','x'].includes(action)) {
    const url = communityUrl(action);
    if (url) { window.open(url, '_blank', 'noopener,noreferrer'); return; }
    const previews = {
      discord: ['Join the Discord', 'The SaveState Discord invite has not been configured yet. Community access will be available once the server is ready.'],
      kofi: ['Support SaveState', 'Our Ko-fi page is being set up. No payments are being accepted through SaveState yet.'],
      x: ['SaveState on X', 'The official SaveState X profile has not been configured yet.']
    };
    const [title, message] = previews[action];
    dialog(title, `<p class="muted">${esc(message)}</p>`); return;
  }
  if (action === 'v2-search') { const form = document.querySelector('.v2-search'); const open = form.classList.toggle('open'); b.setAttribute('aria-expanded',String(open)); if (open) form.querySelector('input').focus(); return; }
  if (action === 'trending-prev' || action === 'trending-next') { const track = document.querySelector('.v2-trending-track'); track?.scrollBy({left:(action === 'trending-next' ? 1 : -1) * track.clientWidth, behavior: state.reduced || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth'}); return; }
  if (action === 'prev' || action === 'next') slide(state.index + (action === 'next' ? 1 : -1), action);
  if (action === 'close') document.querySelector('#dialog').close();
  if (action === 'new') dialog('Create new', `<div class="dialog-options"><button class="secondary" data-action="upload">${icon('upload')} Upload a save</button><button class="secondary" data-action="request">${icon('request')} Request a save</button></div>`);
  if (action === 'upload' || action === 'request') draft(action);
  if (action === 'download') {
    const message = '<p role="status" class="muted">Demo preview. No save file is available until the backend is implemented.</p>';
    const d = document.querySelector('#dialog');
    if (!d.open) dialog('Download Save', message);
    else if (!d.querySelector('[role="status"]')) d.insertAdjacentHTML('beforeend', message);
  }
  if (action === 'bookmark') {
    const id = b.dataset.id;
    state.bookmarks = state.bookmarks.includes(id) ? state.bookmarks.filter(x => x !== id) : [...state.bookmarks,id];
    persist(); details(id); notify(state.bookmarks.includes(id) ? 'Saved to your library' : 'Removed from your library');
  }
  if (action === 'notifications') dialog('Notifications', '<p class="muted">No notifications in this demo.</p>');
  if (action === 'activity') dialog('Activity Feed', `<p class="muted">Demo activity</p>${activityList()}`);
  if (action === 'account') dialog('Account', '<p class="muted">Guest session. Accounts will be available after backend approval.</p>' + (['3','4'].includes(state.layoutVersion) ? '<div class="dialog-options"><button class="secondary" data-view="My Uploads">My Uploads</button><button class="secondary" data-view="Settings">Settings</button><button class="secondary" data-view="Help">Help</button></div>' : ''));
  if (action === 'menu') { const open = document.querySelector(state.layoutVersion !== '1' ? '.v2-nav' : '.sidebar').classList.toggle('open'); b.setAttribute('aria-expanded', String(open)); }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'search-form') {
    e.preventDefault(); state.query = document.querySelector('#search').value; navigate('Saves', true); document.querySelector('#search').focus();
  }
  if (e.target.id === 'draft-form') {
    e.preventDefault(); const f = new FormData(e.target);
    (e.target.dataset.kind === 'upload' ? state.uploads : state.requests).push(`${f.get('game').trim()} · ${f.get('platform')} · ${f.get('description').trim()}`);
    document.querySelector('#dialog').close(); render(); notify('Demo draft saved for this session');
  }
});
document.addEventListener('input', e => {
  if (e.target.id === 'search') {
    state.query = e.target.value;
    if (state.view === 'Saves') document.querySelector('main').innerHTML = collection();
  }
});
document.addEventListener('change', e => {
  if (e.target.id === 'platform-filter') { state.platform = e.target.value; document.querySelector('main').innerHTML = collection(); document.querySelector('#platform-filter').focus(); }
  if (e.target.id === 'motion') { state.reduced = e.target.checked; persist(); document.body.classList.toggle('reduce-motion', state.reduced); schedule(); }
});
document.addEventListener('keydown', e => {
  if (e.key === '/' && !['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName) && !document.querySelector('dialog[open]')) {
    e.preventDefault(); document.querySelector('.v2-search')?.classList.add('open'); document.querySelector('[data-action="v2-search"]')?.setAttribute('aria-expanded','true'); document.querySelector('#search').focus();
  }
});
render(); schedule();
