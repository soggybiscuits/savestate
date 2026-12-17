const paths = {
  heart: '<path d="M20.8 5.8a5.4 5.4 0 0 0-7.6 0L12 7l-1.2-1.2a5.4 5.4 0 0 0-7.6 7.6L12 22l8.8-8.6a5.4 5.4 0 0 0 0-7.6Z"/>',
  discord: '<path fill="currentColor" stroke="none" d="M19.73 4.87a18.5 18.5 0 0 0-4.64-1.45c-.2.36-.43.84-.59 1.23a17.2 17.2 0 0 0-5 0c-.16-.39-.4-.87-.6-1.23a18.7 18.7 0 0 0-4.64 1.45C1.32 9.22.52 13.46.92 17.64a18.8 18.8 0 0 0 5.7 2.89c.46-.62.87-1.28 1.22-1.98-.67-.25-1.31-.56-1.92-.91l.47-.36c3.7 1.71 7.72 1.71 11.38 0l.48.36c-.61.36-1.25.66-1.93.92.35.69.76 1.36 1.22 1.98a18.7 18.7 0 0 0 5.7-2.89c.47-4.84-.8-9.05-3.51-12.78ZM8.38 15.1c-1.12 0-2.04-1.03-2.04-2.29s.9-2.29 2.04-2.29 2.07 1.03 2.04 2.29c0 1.26-.9 2.29-2.04 2.29Zm7.24 0c-1.13 0-2.04-1.03-2.04-2.29s.9-2.29 2.04-2.29 2.06 1.03 2.04 2.29c0 1.26-.9 2.29-2.04 2.29Z"/>',
  'x-social': '<path fill="currentColor" stroke="none" d="M17.3 2h3.4l-7.4 8.5L22 22h-6.8l-5.3-7-6.1 7H.4l7.9-9L0 2h7l4.8 6.4L17.3 2ZM16.1 20h1.9L6 3.9H4L16.1 20Z"/>',
  save: '<path d="M4 3h13l4 4v14H3V3h1Z"/><path d="M7 3v6h10V3M7 21v-8h10v8"/>',
  compass: '<circle cx="12" cy="12" r="9"/><path d="m16 8-2.5 5.5L8 16l2.5-5.5Z"/>',
  games: '<path d="M8 7h8c3 0 4 2 5 6l1 4c.5 3-2 4-4 2l-3-3H9l-3 3c-2 2-4.5 1-4-2l1-4c1-4 2-6 5-6Z"/><path d="M7 10v5m-2.5-2.5h5M16 11h.01m3 3h.01"/>',
  saves: '<rect x="4" y="4" width="14" height="14" rx="2"/><path d="M8 21h11a2 2 0 0 0 2-2V8M8 8h6M8 12h6"/>',
  request: '<path d="M4 5h16v12H9l-5 4Z"/><path d="M8 9h8m-8 4h5"/>',
  library: '<path d="M4 4v16m4-16v16m4-16v16m3-15 5 14"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5"/>',
  download: '<path d="M12 3v13m-5-5 5 5 5-5M4 17v4h16v-4"/>',
  settings: '<path d="m9 3-1 3-3 1 1 3-2 2 2 2-1 3 3 1 1 3h5l1-3 3-1-1-3 2-2-2-2 1-3-3-1-1-3Z"/><circle cx="11.5" cy="12" r="3"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9 9a3 3 0 1 1 5 2c-2 1-2 2-2 3m0 3h.01"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/>',
  bell: '<path d="M5 17h14l-2-3V9a5 5 0 0 0-10 0v5Zm5 3h4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  left: '<path d="m15 6-6 6 6 6"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bookmark: '<path d="M6 3h12v18l-6-4-6 4Z"/>',
  menu: '<path d="M3 6h18M3 12h18M3 18h18"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  filter: '<path d="M3 5h18l-7 8v6l-4 2v-8Z"/>'
};
export function icon(name, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
}
export const mark = `<svg width="31" height="31" viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M4 2h20l6 6v22H2V2Zm5 2v8h14V4Zm0 14v10h14V18Z"/><path fill="currentColor" d="M18 5h3v5h-3z"/></svg>`;
