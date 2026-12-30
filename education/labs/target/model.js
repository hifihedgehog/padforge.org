/* The numbers of the target lab, without a page: the law, the rings, the orders, what a ring of taps says, and two sets of data that
   are not the student's own. Distances and widths are in units. One unit is the width of the small target. */

import { stream } from "../lib/practice.js";
import { fit, summary } from "../lib/chart.js";

/* How hard a target is, in bits: how often the way must be halved until only the target is left. */
export const bits = (d, w) => Math.log2(d / w + 1);

/* What the lesson measures. The same six distances and widths are among Fitts's sixteen, there in inches. */
export const LESSON = { d: [4, 8, 16], w: [1, 2], n: 9 };

/* Mean times in milliseconds for a light stylus, Fitts 1954. d and w in inches. */
export const FITTS = [[2, 0.25, 392], [2, 0.5, 281], [2, 1, 212], [2, 2, 180], [4, 0.25, 484], [4, 0.5, 372], [4, 1, 260], [4, 2, 203],
    [8, 0.25, 580], [8, 0.5, 469], [8, 1, 357], [8, 2, 279], [16, 0.25, 731], [16, 0.5, 595], [16, 1, 481], [16, 2, 388]].map(([d, w, ms]) => ({ d, w, ms }));

/* Made up, so that a class can practice with a stick's numbers. d and w in pixels, the bits as they are printed. */
export const MADE_UP = [[165, 60, 1.91, 1190], [165, 35, 2.51, 1500], [330, 60, 2.7, 1560], [330, 35, 3.38, 1980], [165, 14, 3.68, 2050], [330, 14, 4.62, 2580]].map(([d, w, id, ms]) => ({ d, w, id, ms }));

/* What can point. top: units a second with the stick at its rim. power: how the speed grows on the way there. */
export const REST = 0.1, DEVICES = {
    stick: { name: "Stick", kind: "stick", top: 24, power: 2 }, mouse: { name: "Mouse", kind: "mouse" }, trackpad: { name: "Trackpad", kind: "mouse" },
    finger: { name: "Finger", kind: "touch" }, keys: { name: "Keys", kind: "keys", top: 24, power: 2 },
    fast: { name: "Fast stick", kind: "stick", top: 48, power: 2 }, straight: { name: "Straight stick", kind: "stick", top: 24, power: 1 },
};

/* The speed of the pointer for a push, in units a second. A stick sets a speed. A mouse sets a place. */
export function drive(x, y, { top, power }) {
    const p = Math.hypot(x, y); if (p <= REST) return [0, 0];
    const v = top * ((Math.min(1, p) - REST) / (1 - REST)) ** power; return [x / p * v, y / p * v];
}

/* Where the targets stand: n places on a circle, always tapped across it, so that every way is exactly d long. The first place starts the
   clock and is the last one too, so the list has n + 1 places. n is odd. */
export function ring(n, d) {
    const r = d / 2 / Math.sin(Math.PI * (n - 1) / 2 / n), hop = (n + 1) / 2;
    return Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI / 2 - 2 * Math.PI * (i * hop % n) / n; return [r * Math.cos(a), r * Math.sin(a)]; });
}

/* Every distance with every width, the easy ones first. */
export const rings = ({ d, w }) => d.flatMap(a => w.map(b => ({ d: a, w: b, id: bits(a, b) }))).sort((p, q) => p.d - q.d || q.w - p.w).map((q, i) => ({ ...q, name: String.fromCharCode(65 + i) }));

/* The same word, the same order. */
export function shuffled(list, word) {
    const r = stream(word), a = [...list];
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
}

/* The order of n things for person 1, 2, 3 and so on. Over n people (twice as many when n is odd) each thing stands in each place equally
   often and comes right after each other thing equally often. */
export function square(n, who) {
    const i = (who - 1) % (n % 2 ? 2 * n : n), o = Array.from({ length: n }, (_, k) => ((k % 2 ? (k + 1) / 2 : k && n - k / 2) + i) % n);
    return i >= n ? o.reverse() : o;
}

/* One person's test: the devices in turn, each with its rings in an order of its own. Without a number the word alone decides. */
export function draw(plan, devices, word, who = 0) {
    const by = who ? square(devices.length, who).map(i => devices[i]) : shuffled(devices, "devices " + word);
    return by.map(device => ({ device, rings: shuffled(rings(plan), ["rings", word, who || "", device].join(" ")) }));
}

/* A tap against the way it came: how far past the middle of the target, how far beside it, and whether it is inside. */
export function judge(from, to, at, w) {
    const l = Math.hypot(to[0] - from[0], to[1] - from[1]), u = [(to[0] - from[0]) / l, (to[1] - from[1]) / l], x = at[0] - to[0], y = at[1] - to[1];
    return { along: x * u[0] + y * u[1], across: u[0] * y - u[1] * x, hit: Math.hypot(x, y) <= w / 2, early: l / 2 > (at[0] - from[0]) * u[0] + (at[1] - from[1]) * u[1] };
}

/* What a ring of taps says. The spread is the standard deviation along the way. 96 of 100 hits lie in 4.133 spreads, and that is the
   width the person really used. */
export function tally({ d, w }, taps) {
    const s = summary(taps.map(t => t.ms)), sd = summary(taps.map(t => t.along)).sd, we = 4.133 * sd;
    return { d, w, id: bits(d, w), n: taps.length, ms: s.mean, median: s.median, misses: taps.filter(t => !t.hit).length, spread: sd, we, tp: we > 0 ? Math.log2(d / we + 1) / s.mean * 1000 : null };
}

/* What stands along the bottom of the chart. */
export const ALONG = { d: q => q.d, r: q => q.d / q.w, id: q => q.id ?? bits(q.d, q.w) };

/* The line through the means, with what it leaves over at each point. */
export function line(rows, along = "id") {
    const p = rows.map(q => [ALONG[along](q), q.ms]), f = fit(p); return { ...f, points: p, rest: p.map(([x, y]) => [x, y - f.start - f.slope * x]) };
}

/* Numbers a person typed: "4 8 16" or "4, 8, 16". */
export const list = (t, lo, hi, most) => [...new Set(String(t).split(/[\s,;]+/).map(Number).filter(v => v >= lo && v <= hi))].sort((a, b) => a - b).slice(0, most);
