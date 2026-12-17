// Illustrative fixtures only. No live counts, files, or publisher artwork.
export const saves = [
  { id: 'elden-ng', game: 'Elden Ring', title: 'Endgame Complete Save', platform: 'PS5', category: 'NG+7 · All Bosses · Level 713', version: '1.16', downloads: 24812, age: '2 hours ago', tone: 'ochre', author: 'AshenVale' },
  { id: 'cyber-phantom', game: 'Cyberpunk 2077', title: 'Max Level', platform: 'PS5', category: 'DLC', version: '2.3', downloads: 8200, age: '4 hours ago', tone: 'teal', author: 'NeonRook' },
  { id: 'bg3-act2', game: "Baldur’s Gate 3", title: '100% Complete', platform: 'PS5', category: 'Story', version: 'Patch 8', downloads: 12600, age: '6 hours ago', tone: 'wine', author: 'MoonScribe' },
  { id: 're4-start', game: 'Resident Evil 4', title: 'All Unlocks', platform: 'PS4', category: 'New Game+', version: '1.0', downloads: 9100, age: '8 hours ago', tone: 'steel', author: 'OrbitNine' },
  { id: 'silksong', game: 'Silksong', title: 'Complete Exploration', platform: 'PS5', category: 'Exploration', version: '1.0', downloads: 18400, age: '12 hours ago', tone: 'violet', author: 'WispKeeper' },
  { id: 'gow', game: 'God of War Ragnarök', title: 'New Game+ Complete', platform: 'PS5', category: 'New Game+', version: '1.0', downloads: 8700, age: 'Yesterday', tone: 'steel', author: 'NorthVale' },
  { id: 'elden-boss', game: 'Elden Ring', title: 'Before the Final Boss', platform: 'PS4', category: 'Story', version: '1.16', downloads: 1290, age: 'Yesterday', tone: 'ochre', author: 'AshenVale' },
  { id: 'bg3-start', game: "Baldur’s Gate 3", title: 'Act 1 — Custom Party', platform: 'PS5', category: 'New Game', version: 'Patch 8', downloads: 1120, age: 'Yesterday', tone: 'wine', author: 'MoonScribe' },
  { id: 'gow-story', game: 'God of War Ragnarök', title: 'Main Story Complete', platform: 'PS4', category: 'Story', version: 'Demo', downloads: 710, age: 'Yesterday', tone: 'steel', author: 'NorthVale' },
  { id: 're4-professional', game: 'Resident Evil 4', title: 'Professional Mode Ready', platform: 'PS5', category: 'New Game+', version: 'Demo', downloads: 620, age: '2 days ago', tone: 'steel', author: 'OrbitNine' }
];
export const formatCount = n => new Intl.NumberFormat('en-US').format(n);
export function filterSaves(items, query = '', platform = 'All') {
  const term = query.trim().toLowerCase();
  return items.filter(s => (platform === 'All' || s.platform === platform) &&
    [s.game, s.title, s.platform, s.category, s.author].some(v => v.toLowerCase().includes(term)));
}
export const ranked = items => [...items].sort((a, b) => b.downloads - a.downloads);
export const wrapIndex = (index, length) => ((index % length) + length) % length;
