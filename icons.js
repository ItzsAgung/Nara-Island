// Ikon SVG inline. Yang pakai stroke dibungkus <g>, sisanya fill (currentColor).
const S=(d,w=2)=>`<g fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
const IC={
  bolt:'<path d="M13.5 2 4.5 13.5h6L9.5 22l9-11.5h-6z"/>',
  play:'<path d="M7 4.6v14.8a.6.6 0 0 0 .9.5l12-7.4a.6.6 0 0 0 0-1L7.9 4.1a.6.6 0 0 0-.9.5z"/>',
  pause:'<rect x="5.5" y="4" width="4.5" height="16" rx="1.4"/><rect x="14" y="4" width="4.5" height="16" rx="1.4"/>',
  prev:'<path d="M11.5 6.2v11.6a.6.6 0 0 1-.95.5L2.4 12.5a.6.6 0 0 1 0-1l8.15-5.8a.6.6 0 0 1 .95.5zM21.5 6.2v11.6a.6.6 0 0 1-.95.5L12.4 12.5a.6.6 0 0 1 0-1l8.15-5.8a.6.6 0 0 1 .95.5z"/>',
  next:'<path d="M12.5 6.2v11.6a.6.6 0 0 0 .95.5l8.15-5.8a.6.6 0 0 0 0-1l-8.15-5.8a.6.6 0 0 0-.95.5zM2.5 6.2v11.6a.6.6 0 0 0 .95.5l8.15-5.8a.6.6 0 0 0 0-1L3.45 5.7a.6.6 0 0 0-.95.5z"/>',
  quote:S('<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M14 14a2 2 0 0 0 2-2V8h-2"/><path d="M8 14a2 2 0 0 0 2-2V8H8"/>'),
  note:S('<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>'),
  chevL:S('<path d="m15 18-6-6 6-6"/>',2.6),
  chevR:S('<path d="m9 18 6-6-6-6"/>',2.6),
  chevU:S('<path d="m18 15-6-6-6 6"/>',2.6),
  chevD:S('<path d="m6 9 6 6 6-6"/>',2.6),
  reset:S('<path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/>'),
  plus:S('<path d="M12 5v14M5 12h14"/>',2.4),
  check:S('<path d="M20 6 9 17l-5-5"/>',3),
  x:S('<path d="M18 6 6 18M6 6l12 12"/>',2.4),
  drop:'<path d="M12 22a7 7 0 0 0 7-7c0-2.2-1.1-4-3-5.7S12.6 5.6 12 2c-.6 3.6-2.5 5.6-4.4 7.3S5 12.8 5 15a7 7 0 0 0 7 7z"/>',
  trash:S('<path d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14"/>'),
  timer:S('<circle cx="12" cy="14" r="8"/><path d="M12 14V9M9 2h6"/>'),
  // ikon sidebar settings
  sliders:S('<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>'),
  ring:S('<circle cx="12" cy="12" r="6.5"/>',3.2),
  monitor:S('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>'),
  half:S('<circle cx="12" cy="12" r="9"/>')+'<path d="M12 3a9 9 0 0 1 0 18z"/>',
  grid:'<rect x="3.5" y="3.5" width="7.5" height="7.5" rx="2"/><rect x="13" y="3.5" width="7.5" height="7.5" rx="2"/><rect x="3.5" y="13" width="7.5" height="7.5" rx="2"/><rect x="13" y="13" width="7.5" height="7.5" rx="2"/>',
  todo:S('<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',2.4),
  home:S('<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>'),
  cal:S('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  info:S('<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',2.4),
  // v3: dock, widget, HUD
  gear:S('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/>',1.8),
  globe:S('<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18 14 14 0 0 1 0-18"/>'),
  battery:S('<rect x="2" y="7" width="17" height="10" rx="2.5"/><path d="M22 11v2"/>'),
  hourglass:S('<path d="M6 3h12M6 21h12M7 3c0 5 3 6 5 9-2 3-5 4-5 9M17 3c0 5-3 6-5 9 2 3 5 4 5 9"/>'),
  crescent:S('<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/>'),
  bell:S('<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0"/>')
};
const svg=(n,c='')=>`<svg class="${c}" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${IC[n]||''}</svg>`;
