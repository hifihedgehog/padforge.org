/* Small line drawings of the eight things at the door, each 64 wide and 44 high. */

const KEYS = (x, y, w, h, c, r) => { let s = ""; for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) s += `<rect x="${x + i * w}" y="${y + j * h}" width="${w - 2.4}" height="${h - 2.4}" rx="1.2"/>`; return `<g fill="currentColor" stroke="none">${s}</g>`; };
const STICK = '<path d="M8 13h30a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V17a4 4 0 0 1 4-4zM42 16h14v12H42M49 20v0M49 24v0"/>';
const ICONS = {
    keys: `<rect x="3" y="8" width="58" height="28" rx="5"/>${KEYS(8.5, 13, 5.4, 5.4, 9, 2)}<path d="M20 29h24"/>`,
    mouse: '<path d="M32 5c9 0 13 6 13 14v7c0 8-5 13-13 13s-13-5-13-13v-7c0-8 4-14 13-14zM32 5v13M19 19h26"/>',
    stick: `${STICK}<path d="M12 19h16M12 25h10"/>`,
    pad: '<path d="M19 11h26c7 0 10 5 12 13 1.600 7 .5 13-4 13-4 0-6-7-11-7H22c-5 0-7 7-11 7-4.500 0-5.600-6-4-13 2-8 5-13 12-13zM16 20h8M20 16v8M43 17v0M49 21v0M43 25v0"/>',
    braille: `<rect x="3" y="8" width="58" height="28" rx="5"/><g fill="currentColor" stroke="none">${[12, 25, 38, 51].map((x, i) => [[0, 0], [5, 0], [0, 6], [5, 6], [0, 12], [5, 12]].filter((_, q) => [[0, 3], [0, 2, 5], [0, 1, 4], [0, 1, 3, 4]][i].includes(q)).map(([a, b]) => `<circle cx="${x - 2.5 + a}" cy="${16 + b}" r="2"/>`).join("")).join("")}</g>`,
    head: '<path d="M12 27v-4a20 20 0 0 1 40 0v4M12 25h5a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-2a6 6 0 0 1-6-6v-5a3 3 0 0 1 3-3zM52 25h-5a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h2a6 6 0 0 0 6-6v-5a3 3 0 0 0-3-3z"/>',
    typer: `${STICK}${KEYS(9.5, 17, 5.6, 5.6, 5, 2)}`,
};
ICONS.copy = `<g opacity=".55"><path d="M14 8h30a4 4 0 0 1 4 4M50 11h10v12h-4"/></g>${ICONS.typer}`;
export const icon = id => `<svg viewBox="0 0 64 44" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round">${ICONS[id]}</svg>`;
