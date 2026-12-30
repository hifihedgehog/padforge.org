/* The volts lab's sums as plain functions: where a thumbstick's contact stands on its track, what the converter counts, the ten
   questions behind that count, and the lines that turn it into a position. */

import { stream } from "../lib/practice.js";

export const SUPPLY = 3.3, STEPS = 1024, OHMS = 10000, WORD = "lantern";

/* Three counts in a text, such as "118 497 931": the left end, the rest and the right end of a stick that somebody measured.
   They have to grow. Gives null for a word, and false for three counts that cannot be right. */
export function own(text) {
    if (!/^\D*\d+\D+\d+\D+\d+\D*$/.test(text) || /[a-z]/i.test(text)) return null;
    const [left, rest, right] = text.match(/\d+/g).map(Number);
    return left < rest && rest < right && right < STEPS && { left, rest, right };
}

/* A made-up stick, always the same one for the same word. Its contact never reaches the ends of the track, and its rest is
   not quite the middle. */
export function stick(word) {
    const mine = own(word); if (mine) return mine;
    const r = stream("volts " + word.toLowerCase()), n = (a, b) => a + Math.floor(r() * (b - a + 1));
    return { left: n(62, 178), rest: n(470, 552), right: n(852, 968) };
}

/* The contact's place as a share of the track, from 0 at the end with 0 volts to 1 at the end with 3.3. The lean goes from -1 to
   1, and both turn into each other. A count stands for the middle of its step here. */
const middle = c => (c + 0.5) / STEPS;
export const place = (s, lean) => middle(s.rest) + lean * (lean > 0 ? middle(s.right) - middle(s.rest) : middle(s.rest) - middle(s.left));
export const lean = (s, share) => { const d = share - middle(s.rest); return Math.max(-1, Math.min(1, d / (d > 0 ? middle(s.right) - middle(s.rest) : middle(s.rest) - middle(s.left)))); };

export const volts = share => SUPPLY * share;
/* Two digits of the voltage at a place in whole ohms. An exact half goes up, as a hand rounds it. */
export const two = share => (Math.floor((33 * Math.round(share * OHMS) + 500) / 1000) / 100).toFixed(2);
export const count = share => Math.max(0, Math.min(STEPS - 1, Math.floor(share * STEPS)));
export const stands = c => c * SUPPLY / STEPS;

/* The converter's ten questions. Each one halves what is still possible, from lo up to hi in counts. at: where the voltage lies
   between the two, from 0 to 1. */
export function questions(share) {
    const list = [], c = count(share); let lo = 0, hi = STEPS;
    for (let worth = STEPS / 2; worth >= 1; worth /= 2) { const trial = lo + worth, bit = c >= trial ? 1 : 0; list.push({ lo, hi, trial, worth, bit, at: (share * STEPS - lo) / (hi - lo) }); if (bit) lo = trial; else hi = trial; }
    return list;
}

/* What the program does with a count. rule: the number that is taken away, and what the rest is divided by on each side. */
export const START = { away: 0, right: 1023, left: 1023 };
export const position = (c, { away, right, left }) => (c - away) / (c >= away ? right : left);
export const clip = v => Math.max(-1, Math.min(1, v));

/* What a player gets at rest and at both ends, and whether that is right: 0, 1 and -1. */
export function reach(s, rule) {
    const rest = position(s.rest, rule), right = position(s.right, rule), left = position(s.left, rule), one = v => v >= 0.995 && v <= 1.02;
    return { rest, right, left, still: Math.abs(rest) < 0.005, full: one(right), back: one(-left) };
}

/* Voltages to work out before the stick shows them: ohms to the left of the contact, all in reach of every made-up stick. */
export function exercises(word) {
    const r = stream("ohms " + word.toLowerCase()), list = Array.from({ length: 13 }, (_, i) => 2000 + i * 500);
    for (let i = list.length - 1; i; i--) { const k = Math.floor(r() * (i + 1)); [list[i], list[k]] = [list[k], list[i]]; }
    return list;
}

/* Three digits as Python prints them: an exact half goes to the even digit. */
export const three = v => { const k = v * 1000, d = Math.floor(k); return ((k - d === 0.5 ? d + d % 2 : Math.round(k)) / 1000).toFixed(3); };
