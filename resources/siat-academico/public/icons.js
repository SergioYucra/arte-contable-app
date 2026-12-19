'use strict';
const symbols={
 move:"M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M19 9l3 3-3 3M9 19l3 3 3-3",circle:"M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0Z",copy:"M8 8h13v13H8zM16 8V3H3v13h5",right:"M4 12h16M13 5l7 7-7 7",
 cap:'M2 9l10-5 10 5-10 5z M6 11v5q6 5 12 0v-5m4-2v7',
 guide:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
 bell:'M18 9a6 6 0 0 0-12 0c0 7-3 6-3 9h18c0-3-3-2-3-9 M10 21q2 2 4 0M12 3V2',
 down:'M6 9l6 6 6-6', up:'M6 15l6-6 6 6', cross:'M6 6l12 12M18 6 6 18', menu:'M3 6h18M3 12h18M3 18h18',
 edit:'M15 5l4 4M4 20l5-1L21 7q1-1 0-2l-2-2q-1-1-2 0L5 15Z',
 sun:'M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 moon:'M21 14a9.5 9.5 0 0 1-11-11A9.5 9.5 0 1 0 21 14Z',
 star:'M12 2l3.2 6.4 7.1 1-5.1 5 1.2 7L12 18l-6.4 3.4 1.2-7-5.1-5 7.1-1Z',
 search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM16 16l5.5 5.5',
 building:'M2 21h20M5 21V3h10v18m0-12h5v12M8 7h.5m3 0h.5M8 11h.5m3 0h.5M8 15h.5m3 0h.5M9 21v-3h2v3',
 calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M3 10h18M8 3v4m8-4v4M8 14h.2m4 0h.2M8 17h.2',
 cart:'M2 4h3l3 12h11l2-9H6 M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0m9 0a1 1 0 1 1-2 0 1 1 0 1 1 2 0M11 11h5m-2.5-2.5v5',
 bill:'M5 21V3l2.5 1.5L10 3l2 1.5L14.5 3 17 4.5 19 3v18l-2.5-1.5L14 21l-2-1.5L9.5 21 7 19.5Z M9 9h6m-6 4h4',
 screen:'M4 4h16q1 0 1 1v12H3V5q0-1 1-1M1 20h22M10 8l-2.5 2.5L10 13m4-5 2.5 2.5L14 13',
 file:'M6 2h8l5 5v13q0 2-2 2H6q-2 0-2-2V4q0-2 2-2M13 2v6h6M8 14l2.5 2.5 5-5',
 lock:'M6 10h12q1.5 0 1.5 2v7q0 2-1.5 2H6q-1.5 0-1.5-2v-7q0-2 1.5-2M8 10V7a4 4 0 1 1 8 0v3M12 14v3',
 home:'M2 11l10-8 10 8M5 9v12h5v-7h4v7h5V9',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z',
 settings:'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0M17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0M11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
 inbox:'M3 5h18v14H3zM3 6l9 7 9-7',
 archive:'M3 7h18v14H3zM2 3h20v4H2Zm7 9h6', done:'M4 12l5 5L20 6',
 check:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M7.5 12l3 3 6-6',
 user:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0', 
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2m0 3v.1',
 info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 16v-5M12 7v.2',
 eye:'M2 12q10-16 20 0-10 16-20 0ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
 reset:'M3 4v6h6M4 9a8.5 8.5 0 1 1 .6 8',
 add:'M4 12h16M12 4v16', download:'M4 16v5h16v-5m-8-1V3m-5 7 5 5 5-5',
 print:'M6 17H3V8h18v9h-3M6 8V3h12v5M6 14h12v7H6ZM17 11h1', trash:'M3 6h18M8 6V3h8v3M6 6l1 15h10l1-15M10 10v7m4-7v7',
 exit:'M11 3H4v18h7m-2-9h12m-4-4 4 4-4 4', list:'M8 5h13M8 12h13M8 19h13M3 5h.2m0 7h.2m0 7h.2',
 box:'M3 7l9-5 9 5v10l-9 5-9-5zM3 7l9 5 9-5m-9 5v10M7.5 4.5l9 5',
 money:'M2 5h20v14H2zM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 12h.25M19 12h.25',
 clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 more:'M12 5v.4M12 12v.4M12 19v.4'
};
function ic(id,size=19,cls=''){return `<svg class="ic ${cls}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${id==='star'?'currentColor':'none'}" stroke="currentColor" stroke-width="${id==='more'?4:1.85}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${symbols[id]}"/></svg>`}
const draw=[
/* RNC */ ['M7 11h34q3 0 3 3v23q0 3-3 3H7q-3 0-3-3V14q0-3 3-3Z M28 21h10m-10 6h10m-10 6h6','M20 8h8v6h-8zM21 22a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0ZM9 34a7.5 5.5 0 0 1 15 0Z'],
['M9 9h-3v33h26v-4M12 5h18l8 8v23H12zM30 5v9h8M18 13h6m-6 6h14m-14 6h6','M45 34a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM35 33v6m0-11v.3'],
['M5 20V16l8-6m22 0 8 6v4M11 21V6h26v15M17 12h14m-14 6h11','M4 17l20 13 20-13v21q0 3-3 3H7q-3 0-3-3ZM4 39l14-12m25 12L30 27'],
['M8 9h32q3 0 3 3v20q0 3-3 3H8q-3 0-3-3V12q0-3 3-3ZM5 16h38m-38 5h38M11 28h7','M45 33a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM39 28h-6q-5 2 1 5h2q6 3 0 5h-5m4-12v14'],
['M8 4h22l7 7v31H8ZM30 4v8h7M14 12h9m-9 6h16m-16 7h7m-7 6h4','M45 33a11 11 0 1 1-22 0 11 11 0 1 1 22 0Zm-15 4 8-9m-8 1v.5m8 7v.5'],
['M6 34V10q0-2 2-2h32q2 0 2 2v24M3 34h42l-3 5H6ZM13 15h13m-13 6h9m-9 6h5','M25 20l16 6-6 2 6 7-4 3-6-7-2 6Z'],
['M10 42V5l5 3 5-3 5 3 5-3 5 3 4-3v37l-5-3-5 3-5-3-5 3-5-3Z M16 14h16M16 20h6m-6 6h6m-6 6h6','M36 21h-7q-5 3 0 6h4q6 3 0 6h-7m5-15v18'],
['M17 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM43 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0ZM3 36v-4q0-9 11-8m20 0q11-1 11 8v4','M31 19a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM11 40v-3q0-9 13-9t13 9v3Z'],
['M8 43V5h21l9 9v29ZM29 5v10h9M15 14h8m-8 7h17m-17 6h8m-8 6h5','M45 34a10 10 0 1 1-20 0 10 10 0 1 1 20 0Zm-15 0 4 4 6-8'],
['M4 15V9h16l4 5h19v22H4ZM12 27V5h17l7 7v13M18 12h7m-7 5h12','M4 41V21h16l4 4h20l-4 16Z'],
['M4 18 24 5l20 13ZM7 39V20h34v19M3 39h42v5H3Z M12 23v13m7-13v13m7-13v13m7-13v13','M45 33a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM35 32v6m0-10v.3']
];
function art(n){const [a,b]=draw[n];return `<svg viewBox="0 0 48 48" width="45" height="45" fill="var(--paper)" stroke="var(--ink2)" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="art"><path d="${a}"/><path d="${b}" fill="var(--art)" stroke="var(--ink2)" /></svg>`}

