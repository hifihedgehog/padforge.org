/* How late a computer is when a program asks to be woken at an exact time. Numbers only, no page, so that Node can check
   them. All times are in microseconds. */

import { PACKED, NAP, KERNEL } from "./runs.js";
export { KERNEL };

export const STEP = 1000, N = 10000;

/* ---- the recorded runs ---- */

export const RUNS = [
    { id: "idle", busy: false, rt: false },
    { id: "idle-rt", busy: false, rt: true },
    { id: "busy", busy: true, rt: false },
    { id: "busy-rt", busy: true, rt: true },
];
export const runOf = (busy, rt) => RUNS.find(r => r.busy === busy && r.rt === rt);

/* Seven bits of a value stand in each byte, the low ones first. The top bit says that more follow. */
export function unpack(text) {
    const b = atob(text), out = [];
    for (let i = 0, v = 0, s = 0; i < b.length; i++) { const q = b.charCodeAt(i); v |= (q & 127) << s; if (q > 127) s += 7; else { out.push(v); v = s = 0; } }
    return out;
}
const read = {};
export const late = id => read[id] ||= unpack(PACKED[id]);

/* The classes of hist.py: each is twice as wide as the one before. */
export const EDGES = Array.from({ length: 12 }, (_, k) => 8 * 2 ** k);
const us = v => v.toLocaleString("en-US");
export const LABELS = ["under 8", ...EDGES.slice(0, -1).map(v => `${us(v)} to ${us(2 * v)}`), `over ${us(EDGES.at(-1))}`];
export const place = v => EDGES.filter(e => v >= e).length;
export function classes(list) { const c = LABELS.map(() => 0); for (const v of list) c[place(v)]++; return c; }

/* The lateness that this share of the wake-ups stays below, as hist.py works it out. */
export function share(list, percent) { const s = [...list].sort((a, b) => a - b); return s[Math.min(s.length - 1, Math.floor(s.length * percent / 100))]; }
export const over = (list, limit) => list.filter(v => v > limit).length;
export const summary = list => ({ n: list.length, middle: share(list, 50), most: share(list, 99.9), worst: Math.max(...list), over: over(list, 1000) });

/* The waits behind the late wake-ups. All that fell due during one wait came right after one another when it was over. */
const came = (list, i) => i * STEP + list[i], together = (list, i) => came(list, i + 1) - came(list, i) < 100;
export function waits(list, limit) {
    const out = []; list.forEach((v, i) => { if (v <= limit) return; if (out.length && out.at(-1).to === i - 1 && together(list, i - 1)) out.at(-1).to = i; else out.push({ from: i, to: i }); });
    return out;
}

/* The stretch in which the program was behind its plan when the worst wake-up came: from the last one on time before it to the
   first one on time after it, and at least six on each side. away: how long the program did not run, each time that it lost
   the processor. behind: how many in a row were late by more than a step. */
export function pile(list, pad = 6) {
    const at = list.indexOf(Math.max(...list)); let from = at, to = at;
    while (from > 0 && list[from] > STEP) from--; while (to < list.length - 1 && list[to] > STEP) to++;
    const behind = Math.max(0, to - from - 1); from = Math.max(0, Math.min(from, at - pad)); to = Math.min(list.length - 1, Math.max(to, at + pad));
    const rows = Array.from({ length: to - from + 1 }, (_, k) => ({ i: from + k, late: list[from + k], due: k * STEP, ran: k * STEP + list[from + k], worst: from + k === at }));
    return { rows, behind, away: rows.slice(1).map((q, k) => q.ran - rows[k].ran).filter(v => v > 1.3 * STEP) };
}

/* ---- the loop and its one line ---- */

/* What each line makes of it. took: seconds for all 10,000. each: how late the middle one is. behind: how far every hundredth
   wake-up is behind the plan, in milliseconds. first: when the first ones came. */
export const LINES = [
    { id: "nap", code: "due = now() + STEP;" },
    { id: "plan", code: "due = due + STEP;" },
    { id: "same", code: "due = start + STEP;" },
];
export function loop(id) {
    if (id === "nap") return { took: NAP.took, each: NAP.middle, behind: NAP.every100, first: NAP.first.map((v, i) => (i + 1) * STEP + v) };
    if (id === "plan") { const l = late("idle"); return { took: (N * STEP + l.at(-1)) / 1e6, each: share(l, 50), behind: Array.from({ length: N / 100 }, (_, k) => l[k * 100 + 99] / 1000), first: l.slice(0, 16).map((v, i) => (i + 1) * STEP + v) }; }
    // Only the first wake-up waits. The time that the others ask for is over, so they come at once.
    const wait = STEP + late("idle")[0]; return { took: (wait + (N - 1) * ROUND) / 1e6, each: null, behind: Array.from({ length: N / 100 }, (_, k) => (wait + (k * 100 + 99) * ROUND - (k * 100 + 100) * STEP) / 1000), first: Array.from({ length: 600 }, (_, i) => wait + i * ROUND) };
}
/* What one round of the loop takes when nothing is left to wait for: 10,000 of them took 0.212 seconds. */
export const ROUND = 21.1;

/* ---- one processor, 40 milliseconds of it, made up ---- */

/* What a wake-up costs besides waiting. The slack is the kernel's own number for an ordinary program. What is left of the
   middle of a recorded run is the change to the program. It takes longer when another one has to leave the processor first. */
export const SLACK = 50;
const CHANGE = {};
export const change = ({ busy, rt }) => CHANGE[runOf(!!busy, !!rt).id] ??= share(late(runOf(!!busy, !!rt).id), 50) - (rt ? 0 : SLACK);

export const LONG = 40000, TURN = 4000;
export const WHO = ["A", "B", "C", "D", "A", "B", "C", "D", "A", "B"];
/* From here to there the program that runs is owed time itself, so an ordinary one waits until the end. */
export const HELD = [{ from: 8000, to: 9700, end: 12000 }, { from: 20000, to: 21900, end: 28000 }];

/* One wake-up: what it waits for. */
export function wake(due, { busy, rt }) {
    const h = busy && !rt ? HELD.find(q => due >= q.from && due < q.to) : null, slack = rt ? 0 : SLACK, turn = h ? h.end - due : 0, start = change({ busy, rt });
    // A program that waits for its turn has its slack behind it when the turn comes.
    const late = h ? turn + start : slack + start;
    return { due, slack: h ? 0 : slack, turn, start, late, ran: due + late };
}
/* A wake-up every millisecond. One that comes due while the program still waits runs when the program does. */
export function every(state, offset = 500) {
    const out = []; let free = 0;
    for (let due = offset; due < LONG; due += STEP) { const w = wake(due, state); if (due < free) { w.turn = free - due; w.slack = 0; w.late = w.turn + w.start; w.ran = due + w.late; } else if (w.turn) free = due + w.turn; out.push(w); }
    return out;
}

/* ---- numbers of a class ---- */

/* The lines "For the lab:" that hist.py prints: a name, how many wake-ups, thirteen classes, middle, 99.9 percent, worst and
   how many over 1,000. */
export function lines(text) {
    const out = [];
    for (const line of String(text).split(/\r?\n/)) {
        const m = /for the lab:\s*(\S+)((?:\s+\d+){18})/i.exec(line); if (!m) continue;
        const v = m[2].trim().split(/\s+/).map(Number), counts = v.slice(1, 14); if (counts.reduce((a, b) => a + b, 0) !== v[0] || !v[0]) continue;
        out.push({ name: m[1].slice(0, 14), n: v[0], counts, middle: v[14], most: v[15], worst: v[16], over: v[17] });
    }
    return out.slice(0, 4);
}
export const ours = () => RUNS.map(r => { const l = late(r.id); return { name: r.id, counts: classes(l), ...summary(l) }; });
export const link = list => list.map(r => [r.name, r.n, ...r.counts, r.middle, r.most, r.worst, r.over].join("~")).join("_");
export const unlink = text => lines(String(text || "").split("_").map(s => "For the lab: " + s.replaceAll("~", " ")).join("\n"));
