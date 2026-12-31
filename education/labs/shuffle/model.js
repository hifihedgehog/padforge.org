/* The numbers of the shuffle lab, without a page: the tables, the deals that a code word gives, and the exact shares to check them by. */

import { stream } from "../lib/practice.js";

/* Two groups. hit of the n in the first one have the mark, restHit of the rest in the second one. mean: how many of the marked ones a deal
   of n brings in the long run. */
export const table = (hit, n, restHit, rest) => ({ hit, n, restHit, rest, all: n + rest, marked: hit + restHit, mean: n * (hit + restHit) / (n + rest) });

/* Real numbers from Gamepadla, John Punch's tests of controllers. The first group has the old kind of sensor, the second one a magnet. The mark
   is a badly lopsided stick. DEC11 stood in the post of December 11, 2026, DEC30 in the ranking on December 30, 2026. */
export const DEC11 = table(0, 17, 21, 76), DEC30 = table(1, 18, 21, 76);
/* What did not happen: the 18th controller without the mark. */
export const FINE = table(0, 18, 21, 76);

export const MOST = 10000, LARGEST = 200;                       // deals in one heap, and things in a table

/* "0-17-21-76" from an address. Nothing when it is no table that can be shuffled. */
export function read(text) {
    const v = String(text ?? "").split(/[-,\s]+/).filter(Boolean); if (v.length !== 4 || !v.every(q => /^\d+$/.test(q))) return null;
    const t = table(...v.map(Number)); return fault(t) ? null : t;
}
export const write = t => [t.hit, t.n, t.restHit, t.rest].join("-");
/* What is wrong with a table, in words. An empty text when it can be dealt. */
export function fault(t) {
    const v = [t.hit, t.n, t.restHit, t.rest];
    if (!v.every(q => Number.isInteger(q) && q >= 0)) return "Whole numbers, please.";
    if (!t.n || !t.rest) return "Both groups need at least one.";
    if (t.hit > t.n || t.restHit > t.rest) return "More with the mark than there are in the group.";
    if (t.all > LARGEST) return `That is ${t.all} in all. The lab has room for ${LARGEST}.`;
    if (!t.marked || t.marked === t.all) return "Some need the mark, and some need to be without it.";
    return "";
}

/* The deals of a word: the same word, the same deals in the same order. Thing 0 to marked - 1 carries the mark. All are shuffled by Fisher
   and Yates, and the first n of the new order lie in the tray. Nothing is put back while a deal runs, and everything before the next one. */
export class Deals {
    constructor(t, word) { Object.assign(this, { t, word: String(word) }); this.order = new Uint8Array(t.all); this.clear(); }
    clear() { this.r = stream(this.word); this.count = 0; this.heap = Array(this.t.n + 1).fill(0); this.last = null; }

    /* One deal. Gives the number of marked ones in the tray. The order stays in this.order until the next deal. */
    next() {
        const a = this.order, { all, n, marked } = this.t, r = this.r; let k = 0;
        for (let i = 0; i < all; i++) a[i] = i;
        for (let i = all - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)), q = a[i]; a[i] = a[j]; a[j] = q; }
        for (let i = 0; i < n; i++) if (a[i] < marked) k++;
        this.heap[k]++; this.count++; return this.last = k;
    }
    deal(times) { for (let i = Math.min(times, MOST - this.count); i > 0; i--) this.next(); return this; }

    get mean() { return this.count ? this.heap.reduce((s, v, k) => s + v * k, 0) / this.count : NaN; }
    /* How many deals lie at least as far out as the line. */
    beyond(line, side = "few") { return this.heap.reduce((s, v, k) => s + (out(this.t, k, line, side) ? v : 0), 0); }
}

/* Is a deal with k marked ones as far out as the line? Few: as few or fewer. Many: as many or more. Both: as far from the mean, on either side. */
export const out = (t, k, line, side = "few") => side === "few" ? k <= line : side === "many" ? k >= line : Math.abs(k - t.mean) >= Math.abs(line - t.mean) - 1e-9;

/* The exact share of each count in the long run, from the number of ways to choose. */
const LOG = [0]; for (let i = 1; i <= LARGEST; i++) LOG[i] = LOG[i - 1] + Math.log(i);
const ways = (n, k) => k < 0 || k > n ? -Infinity : LOG[n] - LOG[k] - LOG[n - k];
export const exact = t => Array.from({ length: t.n + 1 }, (_, k) => Math.exp(ways(t.marked, k) + ways(t.all - t.marked, t.n - k) - ways(t.all, t.n)));
export const longRun = (t, line, side = "few") => exact(t).reduce((s, p, k) => s + (out(t, k, line, side) ? p : 0), 0);

/* The counts that the picture has to show: all that are worth a look in the long run, the table's own, and what a heap already has. */
export function span(t, ...heaps) {
    const p = exact(t), see = p.map((v, k) => v > 2e-5 || k === t.hit || heaps.some(h => h[k] > 0)), lo = see.indexOf(true), hi = see.lastIndexOf(true);
    return [lo <= 3 ? 0 : lo, Math.min(t.n, Math.max(hi, lo + 5))];
}

/* A code word as it is kept: small letters, one space. */
export const tidy = w => String(w ?? "").trim().toLowerCase().replace(/\s+/g, " ").slice(0, 24);
