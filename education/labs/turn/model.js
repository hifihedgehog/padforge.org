/* The numbers of the turn lab, without a page, so that Node can check them against the lesson.

   A turning sensor gives a rate, in degrees per second. A rate times a piece of time is an angle, and the angles add up. */

import { stream, bell } from "../lib/practice.js";

/* ---- a rate that is known exactly: one second, 60 degrees ---- */

export const rate = t => 90 * t * (2 - t);
export const turned = t => 90 * t ** 2 - 30 * t ** 3;
export const EXACT = turned(1);
export const RULES = [["left", "Left"], ["right", "Right"], ["mid", "Midpoint"], ["trap", "Trapezoid"]];

/* One second in n intervals. A slice goes from l to r, a and b are its height at the left and at the right, at: where the rate is read. */
export function slices(n, rule, f = rate) {
    return Array.from({ length: n }, (_, i) => {
        const l = i / n, r = (i + 1) / n, at = { left: [l], right: [r], mid: [(l + r) / 2], trap: [l, r] }[rule];
        return { l, r, a: f(at[0]), b: f(at.at(-1)), at };
    });
}
export const total = list => list.reduce((s, q) => s + (q.a + q.b) / 2 * (q.r - q.l), 0);

/* ---- a turn of exactly 90 degrees, as a hand makes it: a quick start and a soft end ---- */

export const READS = 60, SHOW = 3;                              // readings in a second, like a phone. Seconds of the picture
const START = 1 / 3, LONG = 2, share = t => Math.max(0, Math.min(1, (t - START) / LONG));
export const swing = t => { const u = share(t); return 900 * u * (1 - u) ** 3; };
export const swung = t => { const u = share(t); return 1800 * (u ** 2 / 2 - u ** 3 + 0.75 * u ** 4 - 0.2 * u ** 5); };
export const readings = (f, seconds) => Array.from({ length: seconds * READS + 1 }, (_, i) => [i / READS, f(i / READS)]);

/* The slices under a row of readings. All readings together draw the curve, so their slices end at the curve. Of every 5th or 20th
   reading each one counts until the next one comes. */
export function taken(list, every = 1) {
    const some = list.filter((_, i) => i % every === 0), end = list.at(-1)?.[0] ?? 0;
    return some.map(([t, w], i) => ({ l: t, r: some[i + 1]?.[0] ?? end, a: w, b: every === 1 ? some[i + 1]?.[1] ?? w : w, at: [t] })).filter(q => q.r > q.l);
}

/* ---- a sensor that lies still. Made-up numbers: at rest it reads 0.5 degrees per second. Its last digit trembles by 0.04, as much
   as the chip in a Switch controller does at this speed ---- */

export const REST = 0.5, TREMBLE = 0.04;
export function still(seconds, word) { const r = stream("turn " + word); return Array.from({ length: seconds * READS + 1 }, (_, i) => [i / READS, REST + bell(r) * TREMBLE]); }
export const mean = list => list.reduce((s, q) => s + q[1], 0) / list.length;
