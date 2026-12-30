/* The codes of the message lab, without a page: what each letter costs, what a row of presses means, what a flipped press
   does, and whether a code of a team's own can be mixed up.

   A code is { id, name, map, pause, long }. map has the presses of each letter or word as A's and B's. pause: a letter ends
   with a pause, because one letter can be the beginning of another. long: every letter has this many presses. */

import { stream } from "../lib/practice.js";

export const ABC = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

/* ITU-R M.1677-1, a dot as A and a dash as B. */
const MORSE = "AB BAAA BABA BAA A AABA BBA AAAA AA ABBB BAB ABAA BB BA BBB ABBA BBAB ABA AAA B AAB AAAB ABB BAAB BABB BBAA".split(" ");

export const CODES = {
    count: { id: "count", name: "Count", pause: true, map: new Map(ABC.map((c, i) => [c, "A".repeat(i + 1)])) },
    five: { id: "five", name: "Five", pause: false, long: 5, map: new Map(ABC.map((c, i) => [c, i.toString(2).padStart(5, "0").replaceAll("0", "A").replaceAll("1", "B")])) },
    morse: { id: "morse", name: "Morse", pause: true, map: new Map(ABC.map((c, i) => [c, MORSE[i]])) },
};

/* The letter that a row of presses means, or null. In Count a B is no count, so it changes nothing but the sum. */
export function read(code, presses) {
    if (code.id === "count") return ABC[[...presses].filter(k => k === "A").length - 1] ?? null;
    for (const [c, p] of code.map) if (p === presses) return c;
    return null;
}

/* The letters that are still possible after these presses. */
export const possible = (code, presses) => [...code.map].filter(([, p]) => p.startsWith(presses)).map(([c]) => c);

/* Is the letter over with this press, without a pause? */
export function over(code, presses) {
    if (code.long) return presses.length >= code.long;
    if (code.pause) return false;
    const left = possible(code, presses); return !left.length || (left.length === 1 && code.map.get(left[0]) === presses);
}

export const cost = (code, items) => [...items].reduce((n, c) => n + (code.map.get(c)?.length ?? 0), 0);

/* How often each letter stands in English texts, in percent: Norvig, 3.56 trillion letters, norvig.com/mayzner.html. */
const OFTEN = { E: 12.49, T: 9.28, A: 8.04, O: 7.64, I: 7.57, N: 7.23, S: 6.51, R: 6.28, H: 5.05, L: 4.07, D: 3.82, C: 3.34, U: 2.73, M: 2.51, F: 2.40, P: 2.14, G: 1.87, W: 1.68, Y: 1.66, B: 1.48, V: 1.05, K: 0.54, X: 0.23, J: 0.16, Q: 0.12, Z: 0.09 };
const ALL = Object.values(OFTEN).reduce((a, b) => a + b, 0);
/* The mean over English letters of anything a letter has. null when the code lacks a letter. */
export const inEnglish = (code, of = p => p.length) => ABC.every(c => code.map.get(c)) ? ABC.reduce((s, c) => s + OFTEN[c] / ALL * of(code.map.get(c)), 0) : null;

/* ---- noise ---- */

/* The chance that a press arrives as the other one. Said three times, two of three have to flip. */
export const flipped = (p, thrice) => thrice ? 3 * p * p * (1 - p) + p ** 3 : p;
/* The share of letters that arrive right: no press of the letter may flip. */
export const share = (code, items, p, thrice = false) => { const q = 1 - flipped(p, thrice), l = [...items]; return l.reduce((s, c) => s + q ** code.map.get(c).length, 0) / l.length; };

export const most = three => [...three].filter(k => k === "A").length > 1 ? "A" : "B";
const other = k => k === "A" ? "B" : "A";

/* One letter on its way. sent and came are the signs on the wire, three for each press when thrice is set. */
export function letter(code, c, flips, thrice = false) {
    const p = code.map.get(c), sent = thrice ? [...p].map(k => k + k + k).join("") : p, came = [...sent].map((k, i) => flips.has(i) ? other(k) : k).join("");
    const heard = thrice ? came.match(/.../g).map(most).join("") : came;
    return { c, sent, came, heard, got: read(code, heard) };
}

/* A word sent many times. The same words give the same accidents, so a printed key can be right. */
export function sendMany(code, items, one, { times = 20, thrice = false, seed = "" } = {}) {
    const r = stream(`noise ${seed} ${code.id === "my" ? [...code.map].join() : code.id} ${[...items].join("")} ${one} ${thrice ? 3 : 1}`), runs = [];
    for (let n = 0; n < times; n++) runs.push([...items].map(c => { const long = code.map.get(c).length * (thrice ? 3 : 1), f = new Set(); for (let i = 0; i < long; i++) if (r() < 1 / one) f.add(i); return letter(code, c, f, thrice); }));
    const all = runs.flat(); return { runs, right: all.filter(l => l.got === l.c).length, of: all.length };
}

/* ---- a code of one's own ---- */

/* Which two are alike, and which one is the beginning of another. rows: [[name, presses]] */
export function check(rows) {
    const full = rows.filter(([n, p]) => n && p), alike = [], begins = [];
    full.forEach(([n, p], i) => full.forEach(([m, q], j) => { if (i < j && p === q) alike.push([n, m, p]); if (p !== q && q.startsWith(p)) begins.push([n, m, p, q]); }));
    return { alike, begins, filled: full.length, empty: rows.filter(([n, p]) => n && !p).map(([n]) => n), presses: full.reduce((s, [, p]) => s + p.length, 0), longest: Math.max(0, ...full.map(([, p]) => p.length)) };
}

/* The code as it stands in the address: YES.AA-NO.AB-WAIT. (a word without presses keeps its place). */
export const pack = rows => rows.filter(([n]) => n).map(([n, p]) => `${n.replaceAll(" ", "_")}.${p}`).join("-");
export const unpack = text => String(text || "").toUpperCase().split("-").map(t => t.split(".")).filter(t => /^[A-Z_]{1,10}$/.test(t[0])).slice(0, 26).map(([n, p = ""]) => [n.replaceAll("_", " ").trim(), p.replace(/[^AB]/g, "").slice(0, 12)]).filter(([n]) => n);

/* A code to send with. null when there is nothing to send, or when two are alike. */
export function own(rows) {
    const c = check(rows); if (c.filled < 2 || c.alike.length) return null;
    return { id: "my", name: "Ours", pause: c.begins.length > 0, map: new Map(rows.filter(([n, p]) => n && p)), words: rows.some(([n]) => n.length > 1) };
}
