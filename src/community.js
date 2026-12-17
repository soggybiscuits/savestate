// Public project links only. Leave unset until the owner supplies verified destinations.
// Never store payment credentials, API secrets, or private Discord invite data here.
export const communityLinks = Object.freeze({
  kofi: '',
  discord: '',
  x: ''
});

const allowedHosts = {
  kofi: ['ko-fi.com', 'www.ko-fi.com'],
  discord: ['discord.gg', 'discord.com'],
  x: ['x.com', 'www.x.com', 'twitter.com', 'www.twitter.com']
};

export function communityUrl(service) {
  try {
    const url = new URL(communityLinks[service]);
    if (url.protocol !== 'https:' || url.username || url.password || url.port || !allowedHosts[service]?.includes(url.hostname) || url.pathname === '/') return null;
    if (service === 'discord' && url.hostname === 'discord.com' && !url.pathname.startsWith('/invite/')) return null;
    return url.href;
  } catch { return null; }
}
