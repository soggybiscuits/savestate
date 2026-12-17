// Static, reviewed assets. No API keys or live provider requests are shipped.
export const catalog = {
  'Elden Ring': { slug: 'elden-ring', cover: 'elden-ring.png', coverCredit: 'SteamGridDB · ABH20', logoCredit: 'Steam', logo: 'elden-logo.png', gridPage: 'https://www.steamgriddb.com/grid/244054', logoPage: 'https://store.steampowered.com/app/1245620/' },
  'Cyberpunk 2077': { slug: 'cyberpunk', cover: 'cyberpunk.png', coverCredit: 'SteamGridDB · Lukar', gridPage: 'https://www.steamgriddb.com/grid/368234' },
  'Silksong': { slug: 'silksong', cover: 'silksong.jpg', coverCredit: 'SteamGridDB · Luckspeare', logoCredit: 'SteamGridDB · eragonjkee', logo: 'silksong-logo.png', gridPage: 'https://www.steamgriddb.com/grid/642979', logoPage: 'https://www.steamgriddb.com/logo/3931' },
  'God of War Ragnarök': { slug: 'god-of-war', cover: 'god-of-war-screenshot.jpg', coverCredit: 'Steam · publisher gameplay screenshot', gridPage: 'https://store.steampowered.com/app/2322010/' },
  'Resident Evil 4': { slug: 'resident-evil', cover: 'resident-evil.jpg', coverCredit: 'SteamGridDB · CluckenDip', gridPage: 'https://www.steamgriddb.com/grid/422596' },
  'Baldur’s Gate 3': { slug: 'baldurs-gate', cover: 'baldurs-gate.jpg', coverCredit: 'Steam', logoCredit: 'SteamGridDB · CluckenDip', logo: 'baldurs-gate-logo.png', gridPage: 'https://store.steampowered.com/app/1086940/', logoPage: 'https://www.steamgriddb.com/logo/45256' }
};
const response = await fetch(new URL('./steam-metadata.json', import.meta.url));
export const steamMetadata = response.ok ? await response.json() : {};
export const assetUrl = file => new URL(`./assets/${file}`, import.meta.url).href;
