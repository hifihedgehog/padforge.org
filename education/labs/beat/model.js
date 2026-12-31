/* The numbers of the beat lab, without a page, so that Node can test them. A bar is a list of notes: { lane, n }.
   lane is one of the five colors, 0 to 4. n is the length in eighths, so a bar is full when its n add up to 8. */

export const FULL = 8;
/* The five colors in the order in which a plastic guitar has them, with the button that sends each one. */
export const LANES = [
    { name: "green", button: "a", letter: "A", hz: 180 }, { name: "red", button: "b", letter: "B", hz: 230 }, { name: "yellow", button: "y", letter: "Y", hz: 290 },
    { name: "blue", button: "x", letter: "X", hz: 370 }, { name: "orange", button: "lb", letter: "LB", hz: 470 },
];
export const NOTES = { w: { n: 8, part: [1, 1], name: "whole note" }, h: { n: 4, part: [1, 2], name: "half note" }, q: { n: 2, part: [1, 4], name: "quarter note" }, e: { n: 1, part: [1, 8], name: "eighth note" } };
export const letter = n => Object.keys(NOTES).find(k => NOTES[k].n === n);

/* A bar as a short word for the address: 1h2q3e4e is a half note on green, a quarter note on red and two eighth notes. */
export const write = notes => notes.map(q => (q.lane + 1) + letter(q.n)).join("");
export function read(word) {
    const out = [];
    for (const [, l, k] of String(word || "").matchAll(/([1-5])([whqe])/g)) { if (total(out) >= FULL) break; out.push({ lane: l - 1, n: NOTES[k].n }); }
    return out;
}

export const total = notes => notes.reduce((s, q) => s + q.n, 0);
export const starts = notes => { let at = 0; return notes.map(q => (at += q.n) - q.n); };
/* 6 eighths are [3, 4]. */
export function lowest(n, of = FULL) { let a = n, b = of; while (b) [a, b] = [b, a % b]; return a ? [n / a, of / a] : [0, 1]; }
export const said = ([a, b]) => b === 1 ? String(a) : `${a}/${b}`;
export const sum = notes => notes.map(q => said(lowest(q.n))).join(" + ");
/* The parts in the order in which they are played, and the parts alone. */
export const rhythm = notes => notes.map(q => letter(q.n)).join("");
export const parts = notes => [...rhythm(notes)].sort((a, b) => "whqe".indexOf(a) - "whqe".indexOf(b)).join("");

/* Every way to fill a bar with these lengths. Without the order there are 10, with the order 56. */
export function ways(lengths = [8, 4, 2, 1], left = FULL, order = false) {
    if (!left) return [[]]; const out = [];
    lengths.forEach((n, i) => { if (n <= left) for (const w of ways(order ? lengths : lengths.slice(i), left - n, order)) out.push([n, ...w]); });
    return out;
}

/* One beat is a quarter note. */
export const seconds = (eighths, bpm) => eighths * 30 / bpm;

/* Which press belongs to which note. Each note listens from halfway after the note before it to halfway before the next one,
   and never farther than half a second. at: thousandths of a second from the start of the bar. lane null: any color.
   Gives for each note how late it was (early is below zero) or null, and the presses that belong to no note. */
export function judge(notes, bpm, presses, colors = false) {
    const ms = seconds(1, bpm) * 1000, from = starts(notes).map(s => s * ms), off = notes.map(() => null), extra = [];
    for (const p of [...presses].sort((a, b) => a.at - b.at)) {
        let best = -1, d = Infinity;
        notes.forEach((q, i) => {
            const before = i ? from[i] - from[i - 1] : 2 * ms, after = (i + 1 < notes.length ? from[i + 1] : FULL * ms) - from[i], away = p.at - from[i];
            if (off[i] !== null || colors && p.lane !== null && p.lane !== q.lane || away < -Math.min(500, before / 2) || away > Math.min(500, after / 2)) return;
            if (Math.abs(away) < d) { d = Math.abs(away); best = i; }
        });
        if (best < 0) extra.push(p.at); else off[best] = Math.round(p.at - from[best]) || 0;
    }
    return { off, extra };
}
/* How far off the presses were on average, early or late, in whole thousandths. */
export const average = off => { const a = off.filter(v => v !== null).map(Math.abs); return a.length ? Math.floor(a.reduce((s, v) => s + v, 0) / a.length + 0.5) : null; };

/* The practice player. We made its numbers up, and they are always the same. */
export const PRACTICE = [38, -12, 45, -25, 21, -9, 33, -17];
