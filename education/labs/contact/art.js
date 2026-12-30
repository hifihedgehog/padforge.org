/* The things of the foil lab, drawn with a few lines each. Every one lies on its side around the point (0, 0), about 124 wide
   and 64 high, so that it reaches over the gap. */

const NS = "http://www.w3.org/2000/svg";
export const svg = (n, a, p, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; if (p) p.append(e); return e; };

const CLIP = "M-20 6H30a10 10 0 0 0 0-20H-34a16 16 0 0 0 0 32H42a20 20 0 0 0 0-40H-12", FINGER = "M-42-21H62V21H-42a21 21 0 0 1 0-42z", NAIL = "M-40-11h15a11 11 0 0 1 0 22h-15a11 11 0 0 1 0-22z";
const SHAPES = {
    foil: `<rect x="-62" y="-23" width="124" height="46" rx="3" fill="url(#c-foil)" stroke="var(--foil-edge)" stroke-width="1.5"/><path d="M-46-23l12 17-9 29M-14-23l7 21-13 25M18-23l-6 15 15 31M48-23l-10 24 8 22" fill="none" stroke="var(--foil-line)" stroke-width="1.6"/>`,
    coin: `<circle r="32" fill="url(#c-metal)" stroke="var(--foil-edge)" stroke-width="1.5"/><circle r="26" fill="none" stroke="#7d8794" stroke-width="1.8"/><path d="M0-17l4.4 11.3 12.1.7-9.4 7.7 3.1 11.7L0 6.9l-10.2 6.5 3.1-11.7-9.4-7.7 12.1-.7z" fill="#7d8794"/>`,
    clip: `<path d="${CLIP}" fill="none" stroke="#5f6b7a" stroke-width="7" stroke-linecap="round"/><path d="${CLIP}" fill="none" stroke="#cfd6df" stroke-width="4" stroke-linecap="round"/>`,
    coated: `<path d="${CLIP}" fill="none" stroke="#1c5e86" stroke-width="9" stroke-linecap="round"/><path d="${CLIP}" fill="none" stroke="#4aa3d6" stroke-width="6" stroke-linecap="round"/>`,
    lead: `<rect x="-62" y="-5" width="124" height="10" rx="5" fill="var(--lead)"/><path d="M-56-2.5H56" stroke="#aab3bf" stroke-width="1.6" stroke-linecap="round" opacity=".8"/>`,
    key: `<path d="M-36-22a22 22 0 1 0 20.6 29.7H22l6 6 6-6h8l6 6 14-14-7-7h-70.4A22 22 0 0 0-36-22zm-4 13a9 9 0 1 1 0 18 9 9 0 0 1 0-18z" fill="url(#c-brass)" fill-rule="evenodd" stroke="#6f5518" stroke-width="1.5" stroke-linejoin="round"/>`,
    paper: `<path d="M-58-28H44l14 14V28H-58z" fill="#f6f3ec" stroke="#9aa5b5" stroke-width="1.5" stroke-linejoin="round"/><path d="M44-28v14h14" fill="#d9d5ca" stroke="#9aa5b5" stroke-width="1.5" stroke-linejoin="round"/><path d="M-46-12H30M-46 0H46M-46 12H46" stroke="#b7c3d4" stroke-width="2"/>`,
    eraser: `<rect x="-52" y="-22" width="104" height="44" rx="9" fill="#e39a93" stroke="#9c544d" stroke-width="1.5"/><path d="M6-22h37a9 9 0 0 1 9 9v26a9 9 0 0 1-9 9H-6z" fill="#7594bd"/><path d="M-43-14H4" stroke="#f3c2bd" stroke-width="3" stroke-linecap="round"/>`,
    band: `<path d="M-52-4c4-22 34-15 56-17s52 1 50 19-32 22-58 21-51-6-48-23z" fill="none" stroke="#7a4f22" stroke-width="9"/><path d="M-52-4c4-22 34-15 56-17s52 1 50 19-32 22-58 21-51-6-48-23z" fill="none" stroke="#c98b4c" stroke-width="6"/>`,
    ruler: `<rect x="-62" y="-18" width="124" height="36" rx="3" fill="#e2c15a" stroke="#8a6d1c" stroke-width="1.5"/><path d="M-54-18v14M-44-18v8M-34-18v8M-24-18v8M-14-18v14M-4-18v8M6-18v8M16-18v8M26-18v14M36-18v8M46-18v8M56-18v8" stroke="#5c4710" stroke-width="1.8"/>`,
    dry: `<path d="${FINGER}" fill="var(--finger)" stroke="var(--text-2)" stroke-width="2.5" stroke-linejoin="round"/><path d="${NAIL}" fill="none" stroke="var(--text-2)" stroke-width="2"/><path d="M6-10q4 10 0 20M14-11q4 11 0 22" fill="none" stroke="var(--text-2)" stroke-width="2" stroke-linecap="round"/>`,
};
const DROP = (x, y, s) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-10C4-4 7-1 7 4a7 7 0 0 1-14 0c0-5 3-8 7-14z" fill="#4aa3d6" stroke="#1c5e86" stroke-width="1.5"/>`;
SHAPES.wet = SHAPES.dry + DROP(-34, 25, .9) + DROP(-6, 25, 1.15) + DROP(26, -20, .9) + DROP(38, 24, .8);

export const shape = id => SHAPES[id];

/* The colors that run from one tone to another, once for the page. */
export function defs() {
    const s = svg("svg", { width: 0, height: 0, "aria-hidden": "true", style: "position:absolute" }, document.body);
    s.innerHTML = `<defs><linearGradient id="c-foil" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="var(--foil-a)"/><stop offset=".45" stop-color="var(--foil-b)"/><stop offset=".6" stop-color="var(--foil-a)"/><stop offset="1" stop-color="var(--foil-c)"/></linearGradient><linearGradient id="c-metal" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef1f5"/><stop offset=".55" stop-color="#b9c1cc"/><stop offset="1" stop-color="#8f99a6"/></linearGradient><linearGradient id="c-brass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ecce83"/><stop offset="1" stop-color="#a98230"/></linearGradient></defs>`;
}
