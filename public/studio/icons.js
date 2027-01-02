const paths = {
  send: 'M12 15V2m-4 4 4-4 4 4M7 10H4v11h16V10h-3',
  up: 'm6 15 6-6 6 6',
  back: 'M9 4 3 10l6 6M3 10h10a7 7 0 0 1 7 7v2',
  forward: 'm15 4 6 6-6 6m6-6h-10a7 7 0 0 0-7 7v2',
  library: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  review: 'M5 4h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-5 4v-4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z M8 9h8 M8 13h5',
  previous: 'm15 5-7 7 7 7',
  next: 'm9 5 7 7-7 7',
  model: 'M12 2 21 7v10l-9 5-9-5V7z M3 7l9 5 9-5M12 12v10',
  clip: 'M3 5h18v14H3z M9.5 9l5 3-5 3z M3 9h3M3 15h3M18 9h3M18 15h3',
  sound: 'M2 10v4M6 6v12M10 3v18M14 8v8M18 5v14M22 10v4',
  voice: 'M9 5a3 3 0 0 1 6 0v7a3 3 0 0 1-6 0zM5 11v1a7 7 0 0 0 14 0v-1M12 19v3M9 22h6',
  link: 'M10 13a5 5 0 0 0 7 .3l3-3a5 5 0 0 0-7-7L11 5M14 11a5 5 0 0 0-7-.3l-3 3a5 5 0 0 0 7 7l2-2',
  search: 'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M16 16l5 5',
  open: 'M6 18 18 6M6 6h12v12',
  reset: 'M3 11a9 9 0 1 1 2 7M3 4v7h7',
  expand: 'M3 9V3h6M15 3h6v6M3 15v6h6M15 21h6v-6',
  shrink: 'M9 3v6H3M21 9h-6V3M3 15h6v6M15 21v-6h6',
  grid: 'M3 3h18v18H3z M9 3v18M15 3v18M3 9h18M3 15h18',
  wire: 'M12 2 22 17 12 22 2 17z M12 2v20M2 17l10-6 10 6',
  play: 'M6 3.5v17L20 12z',
  pause: 'M6 4h3v16H6zM15 4h3v16h-3z',
  loop: 'M3 10V8a2 2 0 0 1 2-2h15l-3-3M20 6l-3 3M21 14v2a2 2 0 0 1-2 2H4l3 3M4 18l3-3',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M5 5l14 14M19 5 5 19',
  speaker: 'M4 9.5v5h4l5 4v-13l-5 4zM16.5 9a4.5 4.5 0 0 1 0 6M19 6.5a8 8 0 0 1 0 11',
  orbit: 'M12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM21 12c0 2.5-4 4.5-9 4.5S3 14.5 3 12s4-4.5 9-4.5M17 5l3 2.5-3 2.5',
  control: 'M12 3v5M12 16v5M3 12h5M16 12h5M12 5a7 7 0 1 1 0 14 7 7 0 0 1 0-14z',
  copy: 'M9 9h11v12H9zM5 15H3V3h11v2',
};
export function icon(name) {
  return (
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="' +
    (['play', 'pause'].includes(name) ? 'currentColor' : 'none') +
    '" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    paths[name] +
    '"/></svg>'
  );
}
