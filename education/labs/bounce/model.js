/* What happens when two pieces of metal meet: they spring apart and meet again a few times before they rest.
   Numbers only, no page, so that Node can check them. All times are in milliseconds.

   The four switches are made up. Their numbers lie where real switches lie: an engineer who pressed eighteen kinds of
   switches 300 times each found 1.6 milliseconds on average and 6.2 at most for sixteen of them, and longer ones for two. */

import { stream, bell } from "../lib/practice.js";

/* mid: half of the presses bounce shorter than this. wide: how unequal they are. more: changes for each millisecond.
   span: the time that the chart of one press shows. */
export const SWITCHES = [
    { id: "A", mid: 0.7, wide: 0.45, more: 2.2, cap: 3.8, span: 4 },
    { id: "B", mid: 1.5, wide: 0.5, more: 1.5, cap: 7.6, span: 8 },
    { id: "C", mid: 3.1, wide: 0.55, more: 1, cap: 15.5, span: 16 },
    { id: "D", mid: 5.2, wide: 0.7, more: 0.8, cap: 31, span: 32 },
];
export const kind = id => SWITCHES.find(s => s.id === id) || SWITCHES[1];
export const WORD = "lantern";

/* One contact that comes to rest: the times of its changes from the first touch on. The first closes it, the second opens
   it, and so on. The last one closes it, so there is an odd number of them. [0] is a clean contact. */
export function bounce(r, sw, scale = 1) {
    let long; do long = sw.mid * scale * Math.exp(sw.wide * bell(r)); while (long > sw.cap);
    const n = Math.max(0, Math.min(9, Math.round(long * sw.more + 0.9 * r())));
    if (!n || long < 0.05) return [0];
    // Each flight is shorter than the one before, and between the flights the contact rests longer and longer.
    const parts = []; for (let i = 0; i < n; i++) parts.push((0.2 + 0.12 * i) * (0.5 + r()), 0.72 ** i * (0.7 + 0.7 * r()));
    const sum = parts.reduce((a, b) => a + b, 0), out = [0]; let t = 0;
    for (const p of parts) out.push(t += p / sum * long);
    return out;
}

/* Presses of a switch, always the same ones for the same word. times: every change from the first touch on, the first one
   closes, the last one opens. hold: from the first touch to the first change of letting go. start: when it begins in the
   whole recording. The eighth and the ninth are a quick double tap. */
export function presses(id, word = WORD, n = 20, from = 0) {
    const sw = kind(id), r = stream(`bounce ${id} ${word}`), out = []; let at = 0;
    for (let i = 0; i < from + n; i++) {
        const quick = i % 20 === 7 || i % 20 === 8, down = bounce(r, sw), up = bounce(r, sw, 0.5), hold = Math.max(quick ? 36 + 4 * r() : 70 + 110 * r(), down.at(-1) + 4), times = [...down, ...up.map(t => hold + t)];
        if (i >= from) out.push({ down, up, hold, times, long: down.at(-1), start: at });
        at += times.at(-1) + (i % 20 === 7 ? 42 + 5 * r() : 200 + 180 * r());
    }
    return out;
}
/* All changes of a recording, one after the other. */
export const changes = list => list.flatMap(p => p.times.map(t => p.start + t));

/* How often the pin goes to 0. The even places in the list close the switch. */
export const zeros = times => Math.ceil(times.length / 2);

/* steady.py: it collects changes until the pin has been quiet for the wait. Then it looks. A pin that reads 0 now and did
   not the last time is a press. Gives the moments at which it counts. */
export const waitThenCount = (times, wait) => bursts(times, wait).filter(b => b.counts).map(b => b.look);
/* What it goes through: from the first change of a burst over the last one to the moment at which it looks. */
export function bursts(times, wait) {
    const out = []; let was = false, from = null;
    times.forEach((t, i) => { from ??= t; if (i < times.length - 1 && times[i + 1] - t < wait) return; const pressed = i % 2 === 0; out.push({ from, last: t, look: t + wait, pressed, counts: pressed && !was }); was = pressed; from = null; });
    return out;
}

/* The other way: a change counts at once, and then the program looks away for the length of the wait. After that it takes
   the pin as it is. Gives the moments at which it counts, and the times at which it looks away. */
export function countThenLookAway(times, wait) {
    const out = [], away = []; let was = false, until = null, level = false;
    const take = t => { if (level === was) return; was = level; if (was) out.push(t); until = t + wait; away.push([t, until]); };
    const wake = before => { while (until !== null && until <= before) { const u = until; until = null; take(u); } };
    times.forEach((t, i) => { wake(t); level = i % 2 === 0; if (until === null) take(t); });
    wake(Infinity);
    return { counts: out, away };
}

/* The three programs with one wait over a whole recording. Each count belongs to the press that began last. late: how long
   after the first touch a press counts, on average. */
export function trial(list, wait) {
    const all = changes(list), away = countThenLookAway(all, wait), first = waitThenCount(all, wait), at = c => { let k = 0; while (k < list.length - 1 && list[k + 1].start <= c + 1e-9) k++; return k; }, share = counts => { const o = list.map(() => []); for (const c of counts) { const k = at(c); o[k].push(c - list[k].start); } return o; }, sum = a => a.reduce((x, y) => x + y, 0);
    const every = list.map(p => p.times.filter((t, i) => i % 2 === 0)), one = share(first), two = share(away.counts), hit = one.filter(c => c.length), hit2 = two.filter(c => c.length);
    return { counts: [every, one, two], away: away.away, bursts: bursts(all, wait), sums: [every, one, two].map(q => sum(q.map(c => c.length))), late: [0, hit.length ? sum(hit.map(c => c[0])) / hit.length : null, hit2.length ? sum(hit2.map(c => c[0])) / hit2.length : null] };
}

/* The shortest wait in steps of a tenth with which both programs count every press once. */
export function shortest(list) { for (let w = 1; w <= 1000; w++) { const s = trial(list, w / 10).sums; if (s[1] === list.length && s[2] === list.length) return w / 10; } return null; }

/* ---- numbers of a class ---- */

/* The bounce times out of whatever was copied from the terminal: the line "For the lab:", or the lines of the presses, or
   numbers alone. */
export function numbers(text) {
    const all = s => (s.match(/\d+(?:[.,]\d+)?/g) || []).map(v => +v.replace(",", ".")), lines = text.split(/\r?\n/), one = lines.filter(l => /for the lab/i.test(l));
    if (one.length) return one.flatMap(l => all(l.slice(l.search(/for the lab/i) + 11)));
    const rows = lines.map(l => /press\s+\d+\s+\d+\s+changes?\s+(\d+(?:[.,]\d+)?)/i.exec(l)).filter(Boolean);
    return rows.length ? rows.map(m => +m[1].replace(",", ".")) : all(text);
}

export const longest = a => a.length ? Math.max(...a) : null;
export const middle = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), n = s.length; return n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2; };
export const over = (a, wait) => a.filter(v => v > wait).length;

/* Bars for a histogram: from, to, how many. A value on an edge belongs to the bar on its right. */
export function bars(a, width, end) {
    const out = []; for (let i = 0; i * width < end - 1e-9; i++) out.push([+(i * width).toFixed(6), +((i + 1) * width).toFixed(6), 0]);
    for (const v of a) { const i = Math.floor(v / width + 1e-9); if (out[i]) out[i][2]++; else if (out.length && v <= end + 1e-9) out.at(-1)[2]++; }
    return out;
}

/* A round end for the axis, and its step. */
export function axis(top) { const e = [2, 4, 6, 8, 10, 15, 20, 30, 40, 60, 80, 100, 150, 200, 300, 500, 1000].find(v => v >= top) || Math.ceil(top / 1000) * 1000; return { end: e, step: e <= 2 ? 0.5 : e <= 4 ? 1 : e <= 10 ? 2 : e <= 20 ? 5 : e <= 40 ? 10 : e <= 100 ? 20 : e <= 200 ? 50 : e / 5 }; }

/* Teams that press a number of times and then again. Which half has the longest bounce of all? Gives one true or false for
   each team: true when the second half has it. round: other teams, for whoever wants more of them. */
export function teams(id, word = WORD, n = 100, first = 20, second = 20, round = 1) {
    const sw = kind(id), r = stream(`teams ${id} ${word} ${round}`), long = k => { let m = 0; for (let i = 0; i < k; i++) m = Math.max(m, bounce(r, sw).at(-1)); return m; };
    return Array.from({ length: n }, () => { const a = long(first); return long(second) > a; });
}
