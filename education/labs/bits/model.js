/* The numbers of the bits lab, without a page, so that a test and a teacher's key can work them out again.

   Eight switches stand in a row. The one on the right is worth 1, and each of the others is worth twice as much as its
   neighbor on the right. The same code word always gives the same questions. */

import { stream } from "../lib/practice.js";

export const PLACES = [128, 64, 32, 16, 8, 4, 2, 1];
export const KEYS = ["lt", "lb", "left", "right", "x", "b", "rb", "rt"];             // the controller's buttons from left to right

export const parts = (v, places = PLACES) => places.filter(p => v & p);
export const sum = v => parts(v).join(" + ") || "0";
export const digits = (v, n = 8) => v.toString(2).padStart(n, "0");
export const halves = v => `${digits(v).slice(0, 4)} ${digits(v).slice(4)}`;
export const hex = v => v.toString(16).toUpperCase().padStart(2, "0");
export const letter = v => (v >= 65 && v <= 90) || (v >= 97 && v <= 122) ? String.fromCharCode(v) : "";
/* How many bits give at least n patterns. */
export const enough = n => { let b = 0; while (2 ** b < n) b++; return b; };

const from = (what, code) => { const r = stream(`${what} ${String(code).trim().toLowerCase()}`); return { r, pick: l => l[Math.floor(r() * l.length)] }; };
const withOn = (n, lo = 1, hi = 255) => { const o = []; for (let v = lo; v <= hi; v++) if (parts(v).length === n) o.push(v); return o; };

/* ---- Make: eight numbers, easy ones first. The last two are the letters of a word, and nobody is told before. ---- */

const WORDS = ["OK", "GO", "UP", "ON", "WE", "IT", "SO", "TO", "MY", "IN", "AT", "BY", "DO", "IF", "AM", "US", "AN", "NO", "OH", "BE"];
export function makeList(code = "") {
    if (!String(code).trim()) return [4, 5, 12, 20, 50, 200, 72, 73];
    const { pick } = from("make", code), list = [], add = l => { let v; do v = pick(l); while (list.includes(v) || letter(v)); list.push(v); };
    add([2, 4, 8, 16]); add(withOn(2, 3, 15)); add(withOn(2, 5, 24)); add(withOn(2, 17, 60)); add(withOn(3, 33, 96)); add(withOn(3, 129, 224));
    return [...list, ...[...pick(WORDS)].map(c => c.charCodeAt(0))];
}

/* What to look at next on the way from v to goal: a switch that must not be up, else the largest worth that still fits. */
export function hint(v, goal) {
    const over = PLACES.find(p => v & p && !(goal & p)), next = PLACES.find(p => goal & p && !(v & p));
    if (over) return `There is no ${over} in ${goal}. Turn that switch off.`;
    if (!next) return "";
    return v ? `You have ${v}, so ${goal - v} ${goal - v === 1 ? "is" : "are"} missing. The largest worth that fits is ${next}.` : `The largest worth that fits into ${goal} is ${next}.`;
}

/* ---- D-pad: one number for nine positions, as the controllers of the PlayStation 4 and 5 send it ---- */

export const POSITIONS = ["up", "up and right", "right", "down and right", "down", "down and left", "left", "up and left", "not pressed"];
export const DIRS = [["up"], ["up", "right"], ["right"], ["down", "right"], ["down"], ["down", "left"], ["left"], ["up", "left"], []];
/* null when up and down, or left and right, are pressed at once. One number has no place for that. */
export function hat(b) {
    const y = (b.up ? 1 : 0) - (b.down ? 1 : 0), x = (b.right ? 1 : 0) - (b.left ? 1 : 0);
    if (b.up && b.down || b.left && b.right) return null;
    return DIRS.findIndex(d => ((d.includes("up") ? 1 : 0) - (d.includes("down") ? 1 : 0)) === y && ((d.includes("right") ? 1 : 0) - (d.includes("left") ? 1 : 0)) === x);
}
/* The other kind of controller sends a switch for each direction: up 8, right 4, down 2, left 1. */
export const four = b => (b.up ? 8 : 0) + (b.right ? 4 : 0) + (b.down ? 2 : 0) + (b.left ? 1 : 0);

/* ---- Mask: is this button down? ask: the places of the buttons the program wants to know about ---- */

export function maskList(code = "") {
    const q = (byte, ...ask) => ({ byte, ask, mask: ask.reduce((s, i) => s + PLACES[i], 0) });
    if (!String(code).trim()) return [q(42, 4), q(105, 5), q(70, 1), q(138, 7), q(84, 3), q(91, 0), q(73, 1, 6)];
    const { r, pick } = from("mask", code), list = [], shuffle = l => l.map(v => ({ v, k: r() })).sort((a, b) => a.k - b.k).map(o => o.v);
    const can = [3, 4].flatMap(n => withOn(n)).filter(v => (v & 48) !== 48);                     // nobody presses a D-pad left and right at once
    const byte = (yes, no) => pick(can.filter(v => yes.every(i => v & PLACES[i]) && no.every(i => !(v & PLACES[i])) && !list.some(k => k.byte === v)));
    const pairs = PLACES.flatMap((_, a) => PLACES.map((_, b) => [a, b])).filter(([a, b]) => a < b && !(a === 2 && b === 3)), [a, b] = pick(pairs);
    const down = shuffle([true, true, true, false, false, false]);
    shuffle([0, 1, 2, 3, 4, 5, 6, 7].filter(i => i !== a && i !== b)).forEach((i, k) => list.push(q(down[k] ? byte([i], []) : byte([], [i]), i)));
    list.push(r() < 0.5 ? q(byte([a, b], []), a, b) : r() < 0.5 ? q(byte([a], [b]), a, b) : q(byte([b], [a]), a, b));
    return list;
}
export const through = q => q.byte & q.mask;
export const allDown = q => through(q) === q.mask;

/* ---- Stick: a place from 0 to 1 on a ruler with 2, 4 or 8 bits ---- */

export function rung(v, bits) { const last = 2 ** bits - 1, code = Math.round(v * last); return { code, back: code / last, off: Math.abs(code / last - v) }; }
