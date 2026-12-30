/* The numbers of the light lab, without a page, so that Node can check them.

   A color of light is three numbers from 0 to 255: how much red, how much green, how much blue. */

import { stream } from "../lib/practice.js";

export const LIGHTS = ["Red", "Green", "Blue"], FULL = 255, LONGEST = Math.sqrt(3) * FULL;
const clip = v => Math.max(0, Math.min(FULL, Math.round(v)));

/* The same number in percent and in sixteens. A half is rounded up: 50 percent is 127.5 and becomes 128. */
export const percent = v => v / FULL * 100;
export const fromPercent = p => clip(p * FULL / 100);
export const hex = v => v.toString(16).toUpperCase().padStart(2, "0");
export const code = c => c.map(hex).join("");
export function fromCode(s) { const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(String(s ?? "").trim()); return m ? m.slice(1).map(h => parseInt(h, 16)) : null; }

/* How bright a number looks, 0 to 1, and how much light a screen really sends out for it (the sRGB standard). */
export const toLight = v => { const x = v / FULL; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
export const luminance = c => 0.2126 * toLight(c[0]) + 0.7152 * toLight(c[1]) + 0.0722 * toLight(c[2]);
export const bright = c => { const y = luminance(c); return (y > 216 / 24389 ? 1.16 * Math.cbrt(y) - 0.16 : y * 24389 / 2700); };

/* ---- names, so that nobody has to tell a color by eye ---- */

const EIGHT = ["black", "blue", "green", "cyan", "red", "magenta", "yellow", "white"];
const HUES = [[12, "red"], [22, "red-orange"], [42, "orange"], [53, "yellow-orange"], [67, "yellow"], [95, "yellow-green"], [145, "green"], [172, "blue-green"], [192, "cyan"], [216, "sky blue"], [250, "blue"], [289, "purple"], [318, "magenta"], [345, "pink-red"], [361, "red"]];

/* Is every light all the way on or off? Then the color has one of eight names. */
export const isFull = c => c.every(v => v === 0 || v === FULL);

/* The others get the name of their hue, with "dark" or "light" by how much light there is and how even it is. */
export function nameOf(c) {
    if (isFull(c)) return EIGHT[(c[0] ? 4 : 0) + (c[1] ? 2 : 0) + (c[2] ? 1 : 0)];
    const [r, g, b] = c, hi = Math.max(r, g, b), d = hi - Math.min(r, g, b), even = 1 - d / hi;
    if (hi < 26) return "nearly black";
    if (even > 0.9) return hi < 100 ? "dark gray" : hi < 170 ? "gray" : hi < 240 ? "light gray" : "nearly white";
    const h = 60 * (hi === r ? ((g - b) / d + 6) % 6 : hi === g ? (b - r) / d + 2 : (r - g) / d + 4), hue = HUES.find(q => h < q[0])[1];
    if (h >= 12 && h < 53 && hi < 225) return hi < 90 ? "dark brown" : hi < 170 ? "brown" : even > 0.38 ? "light brown" : "dark orange";
    if (hi < 170) return (even > 0.5 ? "gray-" : "dark ") + (even > 0.5 && hue === "sky blue" ? "blue" : hue);
    if (even < 0.38) return hue;
    return hue === "red" || hue === "pink-red" ? (even > 0.7 ? "light pink" : "pink") : "light " + (hue === "sky blue" ? "blue" : hue);
}

/* ---- paper: each light times what the sheet sends back ---- */

export const PAPERS = { white: [1, 1, 1], red: [1, 0, 0], green: [0, 1, 0], blue: [0, 0, 1], yellow: [1, 1, 0], black: [0, 0, 0] };
export const RAYS = { red: [255, 0, 0], green: [0, 255, 0], blue: [0, 0, 255], yellow: [255, 255, 0], white: [255, 255, 255] };
export const seen = (light, sheet) => light.map((v, i) => clip(v * sheet[i]));

/* ---- how far one color is from another ---- */

export const apart = (a, b) => a.map((v, i) => Math.abs(v - b[i]));
export const distance = (a, b) => Math.hypot(...apart(a, b));
export const share = d => d / LONGEST * 100;

/* Five colors from a code word, from easy to hard. In percent, so that a student who goes by the numbers has them to work out. */
const POOL = [[[100, 50, 0], [0, 60, 100], [100, 0, 60], [60, 100, 0], [50, 0, 100], [0, 100, 60]], [[100, 80, 40], [40, 80, 100], [100, 40, 80], [80, 100, 40], [80, 40, 100], [40, 100, 80], [100, 60, 60], [60, 60, 100]], [[60, 40, 20], [20, 60, 40], [40, 20, 60], [80, 60, 20], [20, 40, 80], [80, 20, 40], [40, 60, 60], [60, 80, 40]]];
export function targets(word) { const r = stream("light " + String(word).trim().toLowerCase()), draw = (list, n) => { const a = [...list], o = []; while (o.length < n) o.push(a.splice(Math.floor(r() * a.length), 1)[0]); return o; }; return [...draw(POOL[0], 1), ...draw(POOL[1], 2), ...draw(POOL[2], 2)]; }

/* ---- a signal: colors one after another ----
   A step holds its color for its time and jumps to the next one, or fades into it all the while. In the address a step is
   its hex code, its tenths of a second and j or f: FF8000.10j-000000.4j */

export const SHORTEST = 0.4, LONG = 3, STEPS = 8;
export const write = steps => steps.map(s => `${code(s.c)}.${Math.round(s.t * 10)}${s.fade ? "f" : "j"}`).join("-");
export function readSteps(text) {
    const o = String(text || "").split("-").map(p => { const m = /^([0-9a-f]{6})\.(\d{1,2})([jf])$/i.exec(p); return m && { c: fromCode(m[1]), t: Math.max(SHORTEST, Math.min(LONG, m[2] / 10)), fade: m[3].toLowerCase() === "f" }; }).filter(Boolean);
    return o.length ? o.slice(0, STEPS) : null;
}
export const long = steps => steps.reduce((s, q) => s + q.t, 0);
export function colorAt(steps, t) {
    t = ((t % long(steps)) + long(steps)) % long(steps);
    for (let i = 0; i < steps.length; i++) {
        const s = steps[i]; if (t < s.t || i === steps.length - 1) { const n = steps[(i + 1) % steps.length].c, k = s.fade ? Math.min(1, t / s.t) : 0; return { at: i, c: s.c.map((v, j) => clip(v + (n[j] - v) * k)) }; }
        t -= s.t;
    }
}
