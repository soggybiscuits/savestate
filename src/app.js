import { icon } from './icons.js';
import { saves as demoSaves, filterSaves, ranked, formatCount, wrapIndex } from './data.js';
import { catalog, steamMetadata, assetUrl } from './catalog.js';
import runtimeConfig from './runtime-config.js';

let saves = demoSaves, backend = null, session = null, liveEvents = [], liveRequests = [], topSaves;

const nav = [['Discover','compass'],['Games','games'],['Saves','saves'],['Requests','request'],['Library','library'],['My Uploads','upload'],['Settings','settings'],['Help','help']];
const state = { view: 'Discover', index: 0, query: '', platform: 'All', bookmarks: [], requests: [], uploads: [], reduced: false };
try {
  const saved = JSON.parse(localStorage.getItem('savestate-demo') || '{}');
  if (Array.isArray(saved.bookmarks)) state.bookmarks = saved.bookmarks.filter(id => saves.some(s => s.id === id));
  state.reduced = saved.reduced === true;
} catch {}
const persist = () => { try { localStorage.setItem('savestate-demo', JSON.stringify({ bookmarks: state.bookmarks, reduced: state.reduced })); } catch {} };
const catalogEntry = game => Object.hasOwn(catalog, game) ? catalog[game] : null;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const app = document.querySelector('#app');
const demoEvents = [
  ['New save uploaded','Cyberpunk 2077 — Max Level','4h ago','upload','cyber-phantom'],
  ['Save updated','Elden Ring — v1.16','5h ago','clock','elden-ng'],
  ['Request fulfilled','Baldur’s Gate 3 — 100%','6h ago','request','bg3-act2'],
  ['New save uploaded','Resident Evil 4 — All Unlocks','8h ago','upload','re4-start']
];
function activityList() {
  const events = backend ? liveEvents : demoEvents;
  if (!events.length) return '<p class="muted">No activity yet.</p>';
  return `<ul class="activity-list">${events.map(([event,game,age,i,id]) => `<li><button ${id ? `data-detail="${esc(id)}"` : 'data-action="requests-view"'}><span class="activity-icon">${icon(i,16)}</span><span><strong>${esc(event)}</strong><small>${esc(game)}</small><time>${esc(age)}</time></span></button></li>`).join('')}</ul>`;
}
let timer, lastFocus, toastTimer;
const ib = (name, label, action) => `<button class="icon-button" type="button" aria-label="${label}" data-action="${action}">${icon(name)}</button>`;
const art = (s, hero = false) => {
  const entry = catalogEntry(s.game);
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
    <button class="side-foot" data-action="account">${icon('user',24)} <span>${esc(session?.user?.email || 'Guest')} <small>${backend ? (session ? 'Local account' : 'Local session') : 'Demo session'}</small></span></button></aside>`;
}
function rail() {
  return `<aside class="rail" aria-label="Save activity">
    <section class="rail-panel"><div class="rail-heading">${icon('saves',16)}<h2>Top Saves</h2></div><p class="rail-note">This week · ${backend ? 'Local' : 'Demo'}</p>
      <ol class="rank-list">${ranked(saves).slice(0,4).map(s => `<li><button data-detail="${esc(s.id)}" aria-label="${esc(s.game)} — ${esc(s.title)}" title="${esc(s.game)} — ${esc(s.title)}">${catalogEntry(s.game) ? `<img src="${assetUrl(catalogEntry(s.game).cover)}" alt="">` : '<img src="./src/placeholder.svg" alt="">'}<span><strong>${esc(s.game)}</strong><span class="rank-save-title" title="${esc(s.title)}">${esc(s.title)}</span><small>${backend ? formatCount(s.downloads) : (s.downloads/1000).toFixed(1)+'K'} downloads</small><i style="--progress:${s.downloads / Math.max(1,...saves.map(x => x.downloads)) * 100}%"></i></span></button></li>`).join('') || '<li class="muted">No saves yet.</li>'}</ol></section>
    <section class="rail-panel"><div class="rail-heading">${icon('clock',16)}<h2>Activity Feed</h2></div><p class="rail-note">Recent · ${backend ? 'Local' : 'Demo'} <button class="rail-more" data-action="activity">View all →</button></p>
      ${activityList()}
    </section></aside>`;
}
function hero() {
  const s = topSaves[state.index];
  if (!s) return '<section class="hero-section"><div class="empty"><h1>Top Saves This Week</h1><p>No approved saves are available yet.</p></div></section>';
  return `<section class="hero-section" aria-label="Top Saves This Week">
    <div class="hero ${s.tone}">${art(s,true)}<div class="hero-content">
      <span class="eyebrow"><span class="eyebrow-line"></span> Top Saves This Week</span>
      <h1 class="hero-logo">${catalogEntry(s.game)?.logo ? `<img src="${assetUrl(catalogEntry(s.game).logo)}" alt="${esc(s.game)}">` : esc(s.game)}</h1><p class="hero-title">${esc(s.title)}</p>
      <div class="hero-meta"><span>${esc(s.platform)}</span><span>${esc(s.category)}</span></div>
      <div class="hero-count">${icon('download',18)} ${formatCount(s.downloads)} Downloads <small>· ${backend ? 'Local' : 'Demo'}</small></div>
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
  const source = state.view === 'Library' ? saves.filter(s => state.bookmarks.includes(s.id)) : saves;
  let list = filterSaves(source, state.query, state.platform);
  if (games) list = list.filter((s,i,a) => a.findIndex(x => x.game === s.game) === i);
  return `<section><div class="section-heading"><h1>${esc(state.view)}</h1></div>
    <div class="filter-row"><label for="platform-filter">${icon('filter',16)} Platform</label><select id="platform-filter">${['All','PS4','PS5','PC','Xbox'].map(p => `<option ${p === state.platform ? 'selected' : ''}>${p}</option>`).join('')}</select></div>
    <div class="card-grid">${list.map(s => card(s, games)).join('')}</div>${list.length ? '' : '<p class="empty">No matching saves. Try a different search or platform.</p>'}</section>`;
}
function creditLink(url, label) {
  return url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>` : '';
}
function gameCredits(game) {
  const entry = catalogEntry(game), metadata = entry && steamMetadata[entry.slug];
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
    const request = state.view === 'Requests', items = request ? (backend ? liveRequests : state.requests) : state.uploads;
    if (backend && !request) return '<section><div class="section-heading"><h1>My Uploads</h1></div><p class="empty">Uploads are disabled until security review is complete.</p></section>';
    return `<section><div class="section-heading"><h1>${state.view}</h1></div><p class="empty">Demo workspace. Entries stay in this session.</p>
      <button class="primary" data-action="${request ? 'request' : 'upload'}">${icon('plus',16)} ${request ? 'New request' : 'New upload'}</button>
      ${items.map(x => backend && request ? `<p class="empty">${esc(x.title)} · ${esc(x.status)}</p>` : `<p class="empty">${esc(x)} · Draft</p>`).join('')}</section>`.replace('Demo workspace. Entries stay in this session.', backend ? 'Local requests' : 'Demo workspace. Entries stay in this session.');
  }
  if (state.view === 'Settings') return `<section><div class="section-heading"><h1>Settings</h1></div><label class="setting"><input type="checkbox" id="motion" ${state.reduced ? 'checked' : ''}> Reduce motion</label></section>`;
  return `<section><div class="section-heading"><h1>Help</h1></div><div class="empty"><h2>About this prototype</h2><p>Browse demo PS4 and PS5 saves, filter by platform, and bookmark saves to your library. Downloads and uploads are previews until a backend is approved.</p></div>${credits()}</section>`;
}
function render() {
  topSaves = ranked(saves).slice(0,3);
  state.index = topSaves.length ? wrapIndex(state.index, topSaves.length) : 0;
  app.innerHTML = `<header class="topbar">
    <button class="brand" data-view="Discover" aria-label="SaveState home"><img class="brand-logo" src="${assetUrl('savestate-logo.svg')}" alt=""><span class="brand-label">SAVESTATE</span></button>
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
  d.onclose = () => {
    if (backend && state.view === 'Library') document.querySelector('main').innerHTML = collection();
    if (lastFocus?.isConnected) lastFocus.focus();
  };
  if (!wasOpen) d.showModal();
  else d.querySelector('[data-action="close"]').focus();
}
function details(id) {
  const s = saves.find(x => x.id === id); if (!s) return;
  const bookmarked = state.bookmarks.includes(id);
  const entry = catalogEntry(s.game), metadata = entry && steamMetadata[entry.slug];
  dialog(s.game, `<p class="detail-title">${esc(s.title)}</p><div class="detail-meta"><span class="platform">${esc(s.platform)}</span> <span>${esc(s.category)} · v${esc(s.version)}</span></div>
    <p class="muted">${backend ? 'Published' : 'Uploaded by'} ${backend ? esc(s.age) : esc(s.author)+' · '+esc(s.age)}</p><p class="muted">${formatCount(s.downloads)} ${backend ? 'downloads this week' : 'demo downloads'}</p>
    ${metadata ? `<img class="detail-shot" src="${assetUrl(entry.slug + '-screenshot.jpg')}" alt="Steam screenshot of ${esc(s.game)}"><p class="muted">${esc(metadata.description)}</p><p class="source-links"><a href="${esc(metadata.storeUrl)}" target="_blank" rel="noopener noreferrer">Steam store</a> · <a href="${esc(entry.gridPage)}" target="_blank" rel="noopener noreferrer">Cover source</a></p>` : ''}
    ${gameCredits(s.game)}
    <p>${backend ? esc(s.instructions || 'No installation instructions available.') : 'Installation instructions and files will be available after backend approval.'}</p>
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
  if (state.view === 'Discover' && topSaves.length > 1 && !state.reduced && !matchMedia('(prefers-reduced-motion: reduce)').matches)
    timer = setInterval(() => {
      if (!document.hidden && !document.querySelector('dialog[open]') && !document.querySelector('.hero-section:hover') && !document.querySelector('.hero-section:focus-within') && !document.querySelector('.search:focus-within')) {
        state.index = wrapIndex(state.index + 1, topSaves.length);
        const section = document.querySelector('.hero-section');
        if (section) { const tmp = document.createElement('div'); tmp.innerHTML = hero(); section.replaceWith(tmp.firstElementChild); }
      }
    }, 9000);
}
function draft(kind) {
  if (backend && kind === 'upload') {
    dialog('Upload a save', '<p class="muted">Uploads are disabled until security review is complete.</p>'); return;
  }
  if (backend && kind === 'request' && !session) { account(); return; }
  dialog(kind === 'upload' ? 'New upload' : 'New request', `<p class="muted">Prototype only. This creates a local draft for this session.</p>
    <form id="draft-form" data-kind="${kind}"><label>Game title<input name="game" required maxlength="100" placeholder="Enter game title"></label>
    <label>Platform<select name="platform"><option>PS4</option><option>PS5</option><option>PC</option><option>Xbox</option></select></label>
    ${kind === 'upload' ? '<label>Save file (preview only)<input name="file" type="file" required></label>' : ''}
    <label>Save description<textarea name="description" required maxlength="300"></textarea></label>
    <button class="primary" type="submit">${backend ? 'Submit request' : 'Save draft'}</button></form>`.replace('Prototype only. This creates a local draft for this session.', backend ? 'Submit a request to the local workspace.' : 'Prototype only. This creates a local draft for this session.'));
}
function account() {
  if (!backend) { dialog('Account', '<p class="muted">Guest session. Accounts will be available after backend approval.</p>'); return; }
  if (session) {
    dialog('Account', `<p class="muted">Signed in as ${esc(session.user.email || 'Local user')}</p><button class="secondary" data-action="sign-out">Sign out</button>`);
    return;
  }
  dialog('Account', `<p class="muted">Use your local SaveState account.</p>
    <form id="account-form"><label>Email<input name="email" type="email" autocomplete="email" required></label>
    <label>Password<input name="password" type="password" autocomplete="current-password" minlength="12" required></label>
    <div class="dialog-actions"><button class="primary" name="mode" value="signin">Sign in</button>
    <button class="secondary" name="mode" value="signup">Create account</button></div></form>`);
}
function ageOf(value) {
  const ms = Date.now() - new Date(value).getTime();
  if (!Number.isFinite(ms)) return 'Recently';
  const days = Math.max(0, Math.floor(ms / 86400000));
  return days ? days + (days === 1 ? ' day ago' : ' days ago') : 'Today';
}
let refreshVersion = 0;
async function refreshBackend(propagate = false) {
  const version = ++refreshVersion;
  try {
    const data = await backend.load(Boolean(session));
    if (version !== refreshVersion) return;
    const counts = new Map(data.counts.map(row => [row.save_id, Number(row.downloads)]));
    saves = data.saves.filter(row => row.release?.game).map(row => ({
      id: row.id, game: row.release.game.title, title: row.title, category: row.category,
      platform: row.release.platform_id.toUpperCase(), version: row.release.version,
      instructions: row.instructions, downloads: counts.get(row.id) || 0,
      age: ageOf(row.published_at || row.created_at), author: 'Community', tone: 'steel'
    }));
    state.bookmarks = data.bookmarks.map(row => row.save_id);
    liveRequests = data.requests;
    liveEvents = data.activity.map(row => [
      ({ save_published: 'New save published', save_updated: 'Save updated', request_fulfilled: 'Request fulfilled' })[row.kind] || 'Activity',
      saves.find(s => s.id === row.save_id)?.game || 'Save request', ageOf(row.created_at), 'clock',
      saves.some(s => s.id === row.save_id) ? row.save_id : null
    ]);
    // Preserve open forms during background session refreshes.
    if (!document.querySelector('dialog[open]')) { render(); schedule(); }
  } catch (error) {
    if (propagate) throw error;
    if (version === refreshVersion) notify('Could not load the local workspace. Check the local services.');
  }
}
async function perform(action, success) {
  try { await action(); await refreshBackend(true); success?.(); }
  catch (error) {
    const d = document.querySelector('dialog[open]');
    if (d) {
      let alert = d.querySelector('[role="alert"]');
      if (!alert) { alert = document.createElement('p'); alert.setAttribute('role', 'alert'); d.append(alert); }
      alert.textContent = error.message || 'The local request failed.';
    } else notify(error.message || 'The local request failed.');
  }
}
document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.view) { navigate(b.dataset.view); return; }
  if (b.dataset.game) {
    const game = saves.find(s => s.id === b.dataset.game)?.game;
    const entry = catalogEntry(game), metadata = entry && steamMetadata[entry.slug];
    if (game) dialog(game, `${metadata ? `<img class="detail-shot" src="${assetUrl(entry.slug + '-screenshot.jpg')}" alt="Steam screenshot of ${esc(game)}"><p class="muted">${esc(metadata.description)}</p><p class="source-links"><a href="${esc(metadata.storeUrl)}" target="_blank" rel="noopener noreferrer">Steam store</a></p>` : ''}
      ${gameCredits(game)}<p class="muted">Demo saves for this game</p><div class="dialog-options">${saves.filter(s => s.game === game).map(s => `<button class="secondary" data-detail="${s.id}">${esc(s.title)}</button>`).join('')}</div>`);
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
  if (action === 'bookmark' && backend) {
    if (!session) { account(); return; }
    const id = b.dataset.id, add = !state.bookmarks.includes(id);
    b.disabled = true;
    perform(() => backend.bookmark(id, session.user.id, add), () => {
      details(id); notify(add ? 'Saved to your library' : 'Removed from your library');
    }).finally(() => { b.disabled = false; });
    return;
  }
  if (action === 'bookmark') {
    const id = b.dataset.id;
    state.bookmarks = state.bookmarks.includes(id) ? state.bookmarks.filter(x => x !== id) : [...state.bookmarks,id];
    persist(); details(id); notify(state.bookmarks.includes(id) ? 'Saved to your library' : 'Removed from your library');
  }
  if (action === 'notifications') dialog('Notifications', '<p class="muted">No notifications in this demo.</p>');
  if (action === 'activity') dialog('Activity Feed', `<p class="muted">Demo activity</p>${activityList()}`);
  if (action === 'account') account();
  if (action === 'sign-out' && backend) perform(async () => { await backend.signOut(); session = null; state.bookmarks = []; }, () => {
    session = null; state.bookmarks = []; document.querySelector('#dialog').close(); render(); schedule(); notify('Signed out');
  });
  if (action === 'requests-view') navigate('Requests');
  if (action === 'menu') { const open = document.querySelector('.sidebar').classList.toggle('open'); b.setAttribute('aria-expanded', String(open)); }
});
document.addEventListener('submit', e => {
  if (e.target.id === 'account-form' && backend) {
    e.preventDefault();
    const f = new FormData(e.target), mode = e.submitter?.value || 'signin';
    const submit = e.target.querySelectorAll('button'); submit.forEach(b => b.disabled = true);
    perform(async () => {
      const result = await (mode === 'signup' ? backend.signUp(f.get('email'), f.get('password')) : backend.signIn(f.get('email'), f.get('password')));
      session = result.session;
    }, () => { document.querySelector('#dialog').close(); render(); schedule(); notify(session ? 'Signed in' : 'Check your email to confirm your account'); })
      .finally(() => submit.forEach(b => b.disabled = false));
    return;
  }
  if (e.target.id === 'search-form') {
    e.preventDefault(); state.query = document.querySelector('#search').value; navigate('Saves', true); document.querySelector('#search').focus();
  }
  if (e.target.id === 'draft-form') {
    e.preventDefault(); const f = new FormData(e.target);
    if (backend) {
      if (e.target.dataset.kind !== 'request' || !session) return;
      const title = (String(f.get('game')).trim() + ' · ' + f.get('platform')).slice(0,160);
      const submit = e.target.querySelector('button[type="submit"]'); submit.disabled = true;
      perform(() => backend.request(title, String(f.get('description')).trim()), () => {
        document.querySelector('#dialog').close(); render(); schedule(); notify('Request submitted');
      }).finally(() => { submit.disabled = false; });
      return;
    }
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
if (runtimeConfig) {
  try {
    const { createBackend } = await import('./backend.bundle.js');
    backend = createBackend(runtimeConfig);
    saves = []; state.bookmarks = []; render(); schedule();
    session = await backend.session();
    backend.onSession(next => {
      session = next; state.bookmarks = []; refreshBackend();
    });
    await refreshBackend();
  } catch {
    saves = []; state.bookmarks = []; render(); schedule();
    notify('Local workspace unavailable. Check the local configuration.');
  }
}
