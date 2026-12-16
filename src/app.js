import { icon, mark } from './icons.js';
import { saves, filterSaves, ranked, formatCount, wrapIndex } from './data.js';
import { catalog, steamMetadata, assetUrl } from './catalog.js';

const nav = [['Discover','compass'],['Games','games'],['Saves','saves'],['Requests','request'],['Library','library'],['My Uploads','upload'],['Settings','settings'],['Help','help']];
const state = { view: 'Discover', index: 0, query: '', platform: 'All', bookmarks: [], requests: [], uploads: [], reduced: false };
try {
  const saved = JSON.parse(localStorage.getItem('savestate-demo') || '{}');
  if (Array.isArray(saved.bookmarks)) state.bookmarks = saved.bookmarks.filter(id => saves.some(s => s.id === id));
  state.reduced = saved.reduced === true;
} catch {}
const persist = () => { try { localStorage.setItem('savestate-demo', JSON.stringify({ bookmarks: state.bookmarks, reduced: state.reduced })); } catch {} };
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
    <nav>${nav.map(([name, i], n) => `${n === 6 ? '<div class="nav-divider"></div>' : ''}<button type="button" class="nav-item ${state.view === name ? 'active' : ''}" data-view="${name}" ${state.view === name ? 'aria-current="page"' : ''}>${icon(i)}<span>${name}</span></button>`).join('')}</nav>
    <button class="primary side-new" data-action="new">${icon('plus')} New ${icon('chevron',15)}</button>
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
    <div class="card-grid">${['cyber-phantom','silksong','gow','re4-start','bg3-act2'].map(id => card(saves.find(s => s.id === id))).join('')}</div></section>`;
}
function collection() {
  const games = state.view === 'Games';
  const source = state.view === 'Library' ? saves.filter(s => state.bookmarks.includes(s.id)) : saves;
  let list = filterSaves(source, state.query, state.platform);
  if (games) list = list.filter((s,i,a) => a.findIndex(x => x.game === s.game) === i);
  return `<section><div class="section-heading"><h1>${esc(state.view)}</h1></div>
    <div class="filter-row"><label for="platform-filter">${icon('filter',16)} Platform</label><select id="platform-filter">${['All','PC','PS5','Xbox'].map(p => `<option ${p === state.platform ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
    <div class="card-grid">${list.map(s => card(s, games)).join('')}</div>${list.length ? '' : '<p class="empty">No matching saves. Try a different search or platform.</p>'}</section>`;
}
function credits() {
  const contributors = {
    'Elden Ring': { cover: 'SteamGridDB · ABH20', logo: 'Steam' },
    'Cyberpunk 2077': { cover: 'SteamGridDB · Lukar' },
    'Silksong': { cover: 'SteamGridDB · Luckspeare', logo: 'SteamGridDB · eragonjkee' },
    'God of War Ragnarök': { cover: 'Steam · publisher gameplay screenshot' },
    'Resident Evil 4': { cover: 'SteamGridDB · CluckenDip' },
    'Baldur’s Gate 3': { cover: 'Steam', logo: 'SteamGridDB · CluckenDip' }
  };
  const link = (url, label) => url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>` : '';
  return `<section class="credits-section" aria-labelledby="credits-title">
    <h2 id="credits-title">Artwork &amp; credits</h2>
    <p>SaveState is an independent, free, noncommercial community resource for discovering and sharing game saves. Game titles, artwork, logos, screenshots and trademarks belong to their respective rights holders. SaveState is not affiliated with or endorsed by the game publishers, Steam, Valve or SteamGridDB.</p>
    <p>Thank you to the game creators and the SteamGridDB community contributors whose artwork helps players recognize their games.</p>
    <div class="credits-grid">${Object.entries(catalog).map(([game, entry]) => {
      const credit = contributors[game] || {}, metadata = steamMetadata[entry.slug];
      return `<article class="credit-item"><h3>${esc(game)}</h3>
        ${metadata?.publishers?.length ? `<p class="muted">Publisher: ${esc(metadata.publishers.join(', '))}</p>` : ''}
        <p>Cover: ${link(entry.gridPage, credit.cover || 'Source')}</p>
        ${entry.logoPage ? `<p>Logo: ${link(entry.logoPage, credit.logo || 'Source')}</p>` : ''}
        ${metadata?.screenshotSource ? `<p>Screenshot: ${link(metadata.screenshotSource, 'Steam source')}</p>` : ''}
        ${metadata?.storeUrl ? `<p>Game information: ${link(metadata.storeUrl, 'Steam store')}</p>` : ''}
      </article>`;
    }).join('')}</div>
    <p class="muted">Source attribution does not imply that artwork is in the public domain or that a license has been granted. For artwork concerns, please contact the maintainer privately via ${link('https://github.com/soggybiscuits', 'GitHub profile contact options')} if available, or use ${link('https://github.com/soggybiscuits/savestate/issues/new', 'repository issues')} for non-sensitive credit corrections. Do not post private contact details or legal documents in public issues.</p>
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
  return `<section><div class="section-heading"><h1>Help</h1></div><div class="empty"><h2>About this prototype</h2><p>Browse demo saves, filter by platform, and bookmark saves to your library. Downloads and uploads are previews until a backend is approved.</p></div>${credits()}</section>`;
}
function render() {
  app.innerHTML = `<header class="topbar">
    <button class="brand" data-view="Discover" aria-label="SaveState home"><span class="brand-mark">${mark}</span><span>Save<span class="brand-state">State</span></span></button>
    <button class="mobile-menu icon-button" data-action="menu" aria-label="Toggle navigation" aria-expanded="false">${icon('menu')}</button>
    <form class="search" id="search-form" role="search">${icon('search',18)}<input id="search" type="search" placeholder="Search games, saves, or platforms…" aria-label="Search games, saves, or platforms" value="${esc(state.query)}"><kbd>/</kbd></form>
    <div class="header-actions">${ib('bell','Notifications','notifications')}${ib('upload','Upload a save','upload')}${ib('user','Account','account')}</div>
    </header><div class="layout">${sidebar()}<main id="main">${state.view === 'Discover' ? discover() : ['Games','Saves','Library'].includes(state.view) ? collection() : otherView()}</main>${rail()}</div>
    <dialog id="dialog" aria-labelledby="dialog-title"></dialog><div class="toast" role="status" aria-live="polite"></div>`;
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
    <label>Platform<select name="platform"><option>PC</option><option>PS5</option><option>Xbox</option></select></label>
    ${kind === 'upload' ? '<label>Save file (preview only)<input name="file" type="file" required></label>' : ''}
    <label>Save description<textarea name="description" required maxlength="300"></textarea></label>
    <button class="primary" type="submit">Save draft</button></form>`);
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.view) { navigate(b.dataset.view); return; }
  if (b.dataset.game) {
    const game = saves.find(s => s.id === b.dataset.game)?.game;
    const entry = catalog[game], metadata = entry && steamMetadata[entry.slug];
    if (game) dialog(game, `${metadata ? `<img class="detail-shot" src="${assetUrl(entry.slug + '-screenshot.jpg')}" alt="Steam screenshot of ${esc(game)}"><p class="muted">${esc(metadata.description)}</p><p class="source-links"><a href="${esc(metadata.storeUrl)}" target="_blank" rel="noopener noreferrer">Steam store</a></p>` : ''}
      <p class="muted">Demo saves for this game</p><div class="dialog-options">${saves.filter(s => s.game === game).map(s => `<button class="secondary" data-detail="${s.id}">${esc(s.title)}</button>`).join('')}</div>`);
    return;
  }
  if (b.dataset.detail) { details(b.dataset.detail); return; }
  if (b.dataset.slide !== undefined) { slide(Number(b.dataset.slide)); document.querySelector(`[data-slide="${state.index}"]`)?.focus(); return; }
  const action = b.dataset.action;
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
  if (action === 'account') dialog('Account', '<p class="muted">Guest session. Accounts will be available after backend approval.</p>');
  if (action === 'menu') { const open = document.querySelector('.sidebar').classList.toggle('open'); b.setAttribute('aria-expanded', String(open)); }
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
    e.preventDefault(); document.querySelector('#search').focus();
  }
});
render(); schedule();
