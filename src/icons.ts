const artwork: Record<string, string> = {
  honey:
    '<path d="M5 8h14l2 8q1 6-9 6T3 16Z" fill="currentColor" fill-opacity=".2"/><path d="M6 5h12v3H6Zm1 7v4a2 2 0 0 0 4 0v-3a2 2 0 0 1 4 0v1a2 2 0 0 0 4 0v-3M9 2h6"/>',
  cinnamon:
    '<path d="M3 16 15 3a3 3 0 0 1 4 4L8 20a3 3 0 0 1-5-4Zm0 0q4-3 5 4M9 14l8-9M13 18l7-9 2 3-7 9Z" fill="currentColor" fill-opacity=".22"/>',
  cherry:
    '<circle cx="7" cy="16" r="4.3" fill="currentColor" fill-opacity=".28"/><circle cx="17" cy="17" r="4.3" fill="currentColor" fill-opacity=".28"/><path d="M7 12q5-4 5-10 5 5 5 11M12 5Q7 0 3 4q2 5 9 1"/>',
  amulet:
    '<circle cx="12" cy="3.5" r="2" stroke="#ffde8a"/><path d="M12 5Q15 9 18 13A7 7 0 1 1 6 13Q9 9 12 5Z" fill="#1482cd" stroke="#ffcf65"/><path d="m12 6-2 9 2 6.5 4-6.5Z" fill="#8ffbff" stroke="none"/><path d="M6 14l4 1 2 6.5A7 7 0 0 1 6 14Z" fill="#21509a" stroke="none"/><path d="m9 10 .8 2.4 2.5.7-2.5.8L9 16.4l-.8-2.5-2.4-.8 2.4-.7Z" stroke="none" fill="white"/>',
  broom:
    '<path d="m11 13 9.5-10a1.1 1.1 0 0 1 1.5 1.5L12 14m-1-3 3 3-3.5 5Q8 22 2 21q2.5-2.7 2.6-5.3T11 11Z" fill="currentColor" fill-opacity=".22"/><path d="m8 13 4 4m-5-1-2 4m4-3-1 2M5 2v5M2.5 4.5h5"/>',
  forest: '<path d="M12 2 7 9h2l-5 7h3l-3 3h16l-3-3h3l-5-7h2ZM12 19v3"/>',
  boat: '<path d="M3 16h18l-3 5H6Zm8-2H4l7-10Zm3-10v10h6Z"/>',
  shell:
    '<path d="M9 21 3 12C-1 6 6 2 9 4a4 4 0 0 1 6 0c3-2 10 2 6 8l-6 9Zm3-3V4m-2 14L5 7m9 11 5-11"/>',
  meadow:
    '<path d="M1 18Q6 10 12 16Q17 12 23 16M2 21H22M12 16V9M12 13q-4 0-5-3M12 11l5-3"/><path d="M10 4q2-5 4 0q6-1 2 3q2 5-4 2q-6 3-4-2Q4 3 10 4Z" fill="currentColor" fill-opacity=".4"/>',
  express:
    '<rect x="4" y="2" width="16" height="16" rx="4"/><path d="M5 11h14M5 6h14m-7 0v5M8 18l-4 4m12-4 4 4M6 21h12"/><circle cx="8" cy="14.5" r=".7"/><circle cx="16" cy="14.5" r=".7"/>',
  satchel:
    '<path d="M8 6V4q0-2 4-2t4 2v2M3 9v9q0 3 3 3h12q3 0 3-3V9" />' +
    '<path d="M5 6h14q3 0 3 3v2q-10 5-20 0V9q0-3 3-3Z" fill="currentColor" fill-opacity=".22"/>' +
    '<path d="m12 10 3 3-3 4-3-4Z" fill="currentColor"/>',
  academy:
    '<path d="M1 8 12 3 23 8 12 13Z" fill="currentColor" fill-opacity=".26"/><path d="M5 10v6q7 5 14 0v-6M22 9v7m-1 3 1-3 1 3" />',
  sleep:
    '<path d="M17 17A9 9 0 0 1 7 3a9.5 9.5 0 1 0 14 12q-2 2-4 2" fill="currentColor"/><path d="m15 2 1.4 3.6L20 7l-3.6 1.4L15 12l-1.4-3.6L10 7l3.6-1.4Z" fill="currentColor"/>',
  autumn:
    '<path d="M4.6 16.8 2 11l4.3 1.1-.6-7.8 5.2 4.3L15.6 1l.6 8.1L22 7l-4.2 6.4 3.2 1.2-6.2 3.3-.1 2.6-7.8-1.6Z" fill="currentColor" fill-opacity=".26"/><path d="M3 23 14 9m-6 7 6.6-1.2M10.6 13l-2-3"/>',
  spring:
    '<path d="M9 8C5-1 19-1 15 8c8-6 12 6 3.2 6.1 8 6.7-5 12-6.2 3.3C9.3 26-1 19 5.8 14 0 15-1 4 9 8Z" fill="currentColor" fill-opacity=".24"/><circle cx="12" cy="12.3" r="2.8" fill="currentColor"/>',
  summer:
    '<circle cx="12" cy="12" r="5.6" fill="currentColor" fill-opacity=".3"/><path d="M12 1v2.5m0 17V23M1 12h2.5m17 0H23M4.2 4.2 6 6m12 12 1.8 1.8M4.2 19.8 6 18M18 6l1.8-1.8" stroke-width="2"/>',
  camera:
    '<rect x="2" y="6" width="20" height="15" rx="3"/><path d="M7 6l2-3h6l2 3M5 10h1"/><circle cx="12" cy="13" r="4.3"/>',
  aperture:
    '<circle cx="12" cy="12" r="10"/><path d="M9 2.5 16 15M2.2 10H16M5.2 19.3 12 7M15 21.5 8 9M21.8 14H8M18.8 4.7 12 17"/>',
  grid: '<rect x="2" y="2" width="20" height="20" rx="3"/><path d="M8.66 2v20M15.33 2v20M2 8.66h20M2 15.33h20"/>',
  jump: '<path d="M5 10 12 3l7 7M12 3v12M4 19q8 3 16 0" stroke-width="2.1"/><path d="M6 14v1m12-2v2"/>',
  ascend: '<path d="M4 13 12 4l8 9M6 19l6-6 6 6" stroke-width="2.3"/>',
  descend: '<path d="M4 11 12 20l8-9M6 5l6 6 6-6" stroke-width="2.3"/>',
  letter: '<path d="M2 5h20v14H2zM2 5l10 9L22 5M2 19l7-7m6 0 7 7"/>',
  wing: '<path d="M12 19c-2-9-5-8-11-15q0 12 11 15ZM12 19c2-9 5-8 11-15q0 12-11 15ZM3 10l5 4m13-4-5 4M12 8v4m-2-2h4"/>',
  potion:
    '<path d="M8 3h8M10 3v6l-6 8a2.8 2.8 0 0 0 2.5 4h11a2.8 2.8 0 0 0 2.5-4l-6-8V3M7 13c4-2 6 2 10 0"/><circle cx="10.5" cy="17" r=".8"/><path d="M18 5h4m-2-2v4"/>',
  hut: '<path d="M2 12 12 3l10 9M5 10v11h14V10M10 21v-7h4v7M16 6V3h3v6"/>',
  wind: '<path d="M3 9h11a3 3 0 1 0-3-3M1 13h18a3 3 0 1 0-3-3M4 17h8a2 2 0 1 1-2 2"/>',
  journal:
    '<path d="M5 3h15v18H5q-2 0-2-2V5q0-2 2-2Zm2 0v18m6-14 1 3 3 1-3 1-1 3-1-3-3-1 3-1Z"/>',
  conversation:
    '<path d="M20 17H9l-5 4v-4H3V4h18v13Zm-13-7h.5m4 0h.5m4 0h.5" stroke-width="2"/>',
  sound:
    '<path d="M5 16H2V8h4l5-4v16l-5-4Z" fill="currentColor"/><path d="M15 8q4 4 0 8m3-11q7 7 0 14"/>',
  muted:
    '<path d="M5 16H2V8h4l5-4v16l-5-4Z" fill="currentColor"/><path d="m16 9 6 6m0-6-6 6"/>',
  pause:
    '<rect x="6" y="5" width="3.5" height="14" rx=".7" fill="currentColor"/><rect x="14.5" y="5" width="3.5" height="14" rx=".7" fill="currentColor"/>',
  cross: '<path d="m5 5 14 14m0-14L5 19"/>',
  switch: '<path d="M3 9h17l-5-5m6 11H4l5 5" stroke-width="2.4"/>',
  map: '<path d="m2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3zm6-3v15m8-12v15"/><path d="M4.6 14q.7-5 5-4t5 4 5-4" stroke-dasharray="1 2.8"/>',
  mouse:
    '<rect x="6" y="2" width="12" height="20" rx="6"/><path d="M12 5v5" stroke-width="2.3"/>',
  spark:
    '<path d="m12 0 1.65 8.45L20 4l-4.45 6.35L24 12l-8.45 1.65L20 20l-6.35-4.45L12 24l-1.65-8.45L4 20l4.45-6.35L0 12l8.45-1.65L4 4l6.35 4.45Z" fill="currentColor" stroke="none"/><path d="m12 3 1 8 7 1-8 1-1 6v-8Z" fill="#ffffec" stroke="none"/>',
  crest:
    '<g stroke-width="1"><path d="M12 1 14 9 21 12 14 14 12 23 10 14 3 12 10 9Z" fill="currentColor"/><path d="m5 5 14 14M5 19 19 5"/><circle cx="12" cy="12" r="7"/></g>',
  compass:
    '<g stroke-width=".58"><circle cx="12" cy="12" r="8.7"/><circle cx="12" cy="12" r="10.1" stroke-dasharray=".1 1.22"/><path d="m5.3 5.3 8 5.4 5.4 8-8-5.4ZM5.3 18.7l5.4-8 8-5.4-5.4 8Z" fill="#be8448"/><path d="M12 0 14 10 24 12 14 14 12 24 10 14 0 12 10 10Z" fill="#e1a34b"/><path d="M12 1v11l-2-2ZM1 12h11l-2 2Zm11 11V12l2 2Zm11-11H12l2-2Z" fill="#fff3b1" stroke="none"/><circle cx="12" cy="12" r="1.25" fill="#fffbc4"/></g>',
  wand: '<g stroke-width=".6"><path d="M2.3 20.5 15 8.8 3.8 22Q1.5 23 2.3 20.5Z" fill="#fff4bb"/><path d="m4 18.5 1.5 1.4m.1-3L7.1 18m6-11 2.8-1 1.2-5 1.1 5 4.6 1-4.6 1.2-1.1 4.3-1.2-4.3Z" fill="#fffccc"/><path d="M5 14C2 4 12 2 12 3S1 6 5 14m5 5q9 2 11-7" opacity=".8"/><path d="M9 6v4M7 8h4m4 6v4m-2-2h4M5 2v3M3.5 3.5h3M20 17v4m-2-2h4"/></g>',
  yard: '<path d="M3 21V10h5v11m8 0V10h5v11M1 21h22M8 11V6l4-5 4 5v5M2 10l3-6 3 6m8 0 3-6 3 6M10 21v-4a2 2 0 1 1 4 0v4"/><circle cx="12" cy="9" r="2"/>',
  hall: '<path d="M12 20q-4-4-10-2V4q6-2 10 2 4-4 10-2v14q-6-2-10 2Zm0 0V6M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1"/>',
  stars:
    '<circle cx="12" cy="12" r="7"/><ellipse cx="12" cy="12" rx="12" ry="3" transform="rotate(-32 12 12)"/><path d="M5 1v4M3 3h4m12 15v4m-2-2h4"/>',
  bells:
    '<path d="M10 4a2 2 0 0 1 4 0M3 18h18c-6-3-1-14-9-14S9 15 3 18Zm7 2q2 4 4 0M6 15h12"/><path d="M9 10q0-2 2-3"/>',
  done: '<path d="m3 13 6 6L21 5" stroke-width="2.4"/>',
  left: '<path d="M21 12H3m8-8-8 8 8 8"/>',
  right: '<path d="M3 12h18m-8-8 8 8-8 8"/>',
  waves:
    '<path d="M1 7q3.5 3.2 7.3 0t7.4 0q3.7 3.2 7.3 0M1 12q3.5 3.2 7.3 0t7.4 0q3.7 3.2 7.3 0M1 17q3.5 3.2 7.3 0t7.4 0q3.7 3.2 7.3 0"/>',
  snow: '<path d="M12 1v22M2 6l20 12M2 18 22 6M9 3l3 3 3-3M9 21l3-3 3 3M5 5l1 4-4 1m20 4-4 1 1 4M5 19l1-4-4-1m20-4-4-1 1-4"/>',
  heart:
    '<path d="M12 21C9 18 1.6 13 1.6 7.8S8 1 12 6c4-5 10.4-3.4 10.4 1.8S15 18 12 21Z"/>',
  // The eight-pointed star embroidered on the heroes' capes.
  star8:
    '<path d="M12 .5 13.22 9.04 17.09 6.91 14.96 10.78 23.5 12 14.96 13.22 17.09 17.09 13.22 14.96 12 23.5 10.78 14.96 6.91 17.09 9.04 13.22.5 12 9.04 10.78 6.91 6.91 10.78 9.04Z" fill="currentColor" stroke="none"/>',
  hourglass:
    '<path d="M5.5 2h13M5.5 22h13M7 2c0 6.5 10 5.5 10 10S7 15.5 7 22m10 0c0-6.5-10-5.5-10-10S17 8.5 17 2"/><path d="M9 20h6l-3-3.2Z" fill="currentColor" stroke="none"/>',
  keys: '<rect x="1.5" y="5" width="21" height="14" rx="2.6"/><path d="M5.5 9h1m3 0h1m3 0h1m3 0h1m-12 3.5h1m3 0h1m3 0h1m3 0h1M8 16h8" stroke-width="1.9"/>',
  levels:
    '<path d="M5 3v18m7-18v18m7-18v18"/><path d="M2.6 15h4.8m2.2-7h4.8m2.2 9.5h4.8" stroke-width="2.6"/>',
  quality:
    '<path d="M6.5 3.5h11L22 9.5 12 21 2 9.5Z"/><path d="M2 9.5h20M9.5 3.5l-1.8 6L12 21l4.3-11.5-1.8-6"/>',
};
export function icon(name: string) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${artwork[name]}</svg>`;
}
