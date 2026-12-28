const icons = {
  province: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15m6-12v15',
  wards: 'M3 21v-2a6 6 0 0112 0v2 M13 7a4 4 0 11-8 0 4 4 0 018 0 M16 4a4 4 0 010 7m1 3q4 1 4 7',
  roads: 'M7 3L2 21M17 3l5 18M12 3v4m0 4v3m0 4v3',
  pois: 'M20 10q0 5-8 12Q4 15 4 10a8 8 0 1116 0 M15 10a3 3 0 11-6 0 3 3 0 016 0',
  companies: 'M2 21h20M4 21V3h11v18m0-12h5v12M8 7h3m-3 4h3m-3 4h3',
  layers: 'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',
  stats: 'M3 3v18h18M8 16V9m5 7V4m5 12v-5',
  filter: 'M2 8h5m4 0h11M2 16h11m4 0h5M11 8a2 2 0 11-4 0 2 2 0 014 0m6 8a2 2 0 11-4 0 2 2 0 014 0',
  search: 'M17 10a7 7 0 11-14 0 7 7 0 0114 0m-2 5 6 6',
  reset: 'M3 4v6h6M3 10a9 9 0 112 8',
  help: 'M22 12a10 10 0 11-20 0 10 10 0 0120 0M9 9a3 3 0 116 0c0 2-3 2-3 5m0 3h.01',
  compass: 'M12 22a10 10 0 110-20 10 10 0 010 20zm3.5-13.5-2 5-5 2 2-5 5-2z',
  docs: 'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8zm0 0v6h6M8 13h8M8 17h6',
  target: 'M12 22a10 10 0 110-20 10 10 0 010 20zm0-6a4 4 0 110-8 4 4 0 010 8zm0-4h.01',
  compare: 'M9 3H5a2 2 0 00-2 2v14a2 2 0 002 2h4M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M12 3v18',
  close: 'M18 6L6 18M6 6l12 12',
  sparkle: 'M12 3l1.9 5.8a2 2 0 001.3 1.3L21 12l-5.8 1.9a2 2 0 00-1.3 1.3L12 21l-1.9-5.8a2 2 0 00-1.3-1.3L3 12l5.8-1.9a2 2 0 001.3-1.3z',
  expand: 'M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  chat: 'M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z',
  strategy: 'M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z',
  arrowRight: 'M5 12h14m-6-6 6 6-6 6',
  home: 'M3 10.5 12 3l9 7.5V20a1 1 0 01-1 1h-5.5v-6h-5v6H4a1 1 0 01-1-1z',
  building: 'M3 21h18M5 21V5a1 1 0 011-1h8a1 1 0 011 1v16m0-10h4a1 1 0 011 1v9M8 8h3m-3 4h3m-3 4h3',
  landmark: 'M3 21h18M4 18h16M6 18v-7m4 7v-7m4 7v-7m4 7v-7M3 11l9-6 9 6z',
  globe: 'M12 22a10 10 0 110-20 10 10 0 010 20zM2 12h20M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z',
  bookOpen: 'M2 5h7a3 3 0 013 3v12a2 2 0 00-2-2H2zm20 0h-7a3 3 0 00-3 3v12a2 2 0 012-2h8z',
}

export default function Icon({ name }) {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name] || icons.layers} /></svg>
}
