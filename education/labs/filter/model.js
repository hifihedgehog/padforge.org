/* The numbers of the filter lab, without a page. A filter is { kind: "ma", n: 9 }, the average of the last nine readings, or
   { kind: "ema", a: 0.2 }, which moves a fifth of the way toward each new reading.

     filter(x, f)            the filtered readings, one for each reading
     noiseLeft(f), late(f)   the formulas: the share of independent noise that is left, and the delay in readings
     measure(rec, f)         the same two numbers, measured on a recording that rests first and is pushed then
     recording(code)         the practice recording. The same word gives the same one, no word gives the one of the answer key

   The delay is the distance between the middles of a push. The middle is where a sudden step would have the same area
   under it. An average of old readings moves the middle by the mean age of these readings, whatever shape the push has.
   The moment a line passes half of the height does not do for that: after a sudden step the exponential filter with
   a = 0.2 is there after 2.6 readings, and its mean delay is 4. */

import { stream, bell } from "../lib/practice.js";

export function average(x, n) {
    let sum = 0;                                                // of the readings in the window. Before n have come in, of all there are
    return x.map((v, i) => { sum += v; if (i >= n) sum -= x[i - n]; return sum / Math.min(i + 1, n); });
}

export function follow(x, a, y = x[0]) { return x.map(v => { y = y + a * (v - y); return y; }); }

export const filter = (x, f) => f.kind === "ma" ? average(x, f.n) : follow(x, f.a);
export const noiseLeft = f => f.kind === "ma" ? 1 / Math.sqrt(f.n) : Math.sqrt(f.a / (2 - f.a));
export const late = f => f.kind === "ma" ? (f.n - 1) / 2 : (1 - f.a) / f.a;
export const memory = f => f.kind === "ma" ? f.n : 1;

/* How many readings go by before the start no longer shows in the filtered line, up to a thousandth. */
export const settle = f => f.kind === "ma" ? f.n : f.a >= 1 ? 1 : Math.ceil(Math.log(0.001) / Math.log(1 - f.a));

export const mean = (x, from = 0, to = x.length) => { let s = 0; for (let i = from; i < to; i++) s += x[i]; return s / (to - from); };
export const spread = (x, from = 0, to = x.length) => { const m = mean(x, from, to); let s = 0; for (let i = from; i < to; i++) s += (x[i] - m) ** 2; return Math.sqrt(s / (to - from - 1)); };

/* The practice recording: 250 readings a second. The stick rests for 21 seconds, is pushed for 0.4 seconds with a steady speed,
   and is held. The first second at rest is for the filter to settle, so 5,000 readings are left to measure the noise. */
export const RATE = 250, HEIGHT = 0.8, NOISE = 0.02;
const REST = 5250, PUSH = 100, HOLD = 500;
export function recording(code = "") {
    const r = stream("filter " + code), clean = Array.from({ length: REST + PUSH + HOLD }, (_, i) => HEIGHT * Math.max(0, Math.min(1, (i - REST + 1) / PUSH)));
    return { x: clean.map(v => v + NOISE * bell(r)), rate: RATE, from: 250, push: REST, end: clean.length, last: 200 };
}

/* from to push: at rest, after the filter has settled. push to end: the push. The last readings are held still. */
export function measure(rec, f, y = filter(rec.x, f)) {
    const { x, from, push, end, last } = rec, low = mean(x, from, push), high = mean(x, end - last, end), before = spread(x, from, push), after = spread(y, from, push);
    let a = 0, b = 0; for (let i = push; i < end; i++) { a += (x[i] - low) / (high - low); b += (y[i] - low) / (high - low); }
    return { y, low, high, before, after, noise: after / before, late: a - b, middle: [end - a, end - b] };
}

/** How far a recording is from the two rules for averages of 2 to `most`, rounded up: the noise in percent, the delay in readings. */
export function apart(rec, most = 25) {
    let noise = 0, delay = 0;
    for (let n = 2; n <= most; n++) {
        const f = { kind: "ma", n }, m = measure(rec, f);
        noise = Math.max(noise, Math.abs(m.noise / noiseLeft(f) - 1)); delay = Math.max(delay, Math.abs(m.late - late(f)));
    }
    return { noise: Math.ceil(100 * noise), late: Math.ceil(10 * delay) / 10 };
}

/* A push out of a live recording: { clean, x } in even steps. Finds rest, push and hold in what the stick did by itself. */
export function cut(clean, x, rate, warm = rate) {
    const at = mean(clean, 0, Math.min(clean.length, Math.round(rate))), go = clean.findIndex((v, i) => i > rate && Math.abs(v - at) > 0.1);
    if (go < 0) return { problem: "still" };
    const push = Math.max(1, go - Math.round(rate * 0.05)), last = Math.round(rate * 0.4), end = clean.length, hold = clean.slice(end - last);
    if (push - warm < rate * 0.8) return { problem: "early" };
    if (Math.max(...calmed(clean).slice(end - last)) - Math.min(...calmed(clean).slice(end - last)) > 0.1) return { problem: "moving" };
    if (Math.abs(mean(hold) - at) < 0.3) return { problem: "small" };
    return { x, rate, from: Math.round(warm), push, end, last };
}

/* The stick without its own tremble, to see where it stands still, and since when it does. */
const calmed = clean => average(clean, 12);
export function stillSince(clean) { const s = calmed(clean); let i = s.length - 1, lo = s[i], hi = lo; while (i > 0 && hi - lo < 0.06) { i--; lo = Math.min(lo, s[i]); hi = Math.max(hi, s[i]); } return i; }

/* The last push in a live line, once it is over: from one height to another, or out and back. It is lifted out, with a rest
   before it and after it, and sent through the filter alone, so nothing else in the line counts. The filter moves the middle of
   both kinds by the same number of readings, and a stop on the way changes nothing. null: it still moves, the filter is still on
   its way, nothing was pushed, or it went to both sides and has no one middle. */
export function lastPush(clean, f, rate) {
    const n = clean.length, s = calmed(clean), far = settle(f), edge = 12, quiet = Math.max(Math.round(rate * 0.15), 3 * edge); let stop = n - 1;
    while (stop >= 0 && Math.abs(s[stop] - s[n - 1]) < 0.04) stop--;
    if (stop < quiet || n - 1 - stop < Math.max(quiet, far)) return null;
    // Back to the last moment at which the stick had stood still for a while. Too little happened since then? To the one before.
    const now = mean(clean, stop + edge); let lo = s[stop], hi = lo, end = stop;
    for (let i = stop; i >= 0; i--) {
        lo = Math.min(lo, s[i]); hi = Math.max(hi, s[i]); if (hi - lo > 0.04) { end = i; lo = hi = s[i]; }
        if (end - i !== quiet) continue;
        const go = end - edge, at = mean(clean, i, go), rise = now - at, held = Math.abs(rise) >= 0.3, u = clean.slice(go, stop + edge);
        let top = 0; u.forEach((v, k) => { if (Math.abs(v - at) > Math.abs(u[top] - at)) top = k; });
        if (!held && (Math.abs(rise) >= 0.1 || Math.abs(u[top] - at) < 0.3)) continue;
        // A real stick comes back to a place a little beside the old one. At the top of the push this difference is taken out.
        const p = [...Array(far).fill(0), ...u.map((v, k) => v - (held || k <= top ? at : now)), ...Array(2 * far).fill(held ? rise : 0)], q = filter(p, f);
        let a = 0, b = 0, ta = 0, tb = 0, way = 0; p.forEach((v, k) => { a += v; b += q[k]; ta += k * v; tb += k * q[k]; way += Math.abs(v) > 0.08 ? Math.abs(v) : 0; });
        if (held || Math.abs(a) > 0.6 * way) return { go, stop, to: Math.min(n, stop + far + quiet), late: held ? (a - b) / rise : tb / b - ta / a };
    }
    return null;
}

/* The setting with the least noise that is no more than `limit` readings late. */
export const best = (kind, limit) => kind === "ma" ? { kind, n: Math.max(1, Math.floor(2 * limit + 1 + 1e-9)) } : { kind, a: Math.min(1, Math.ceil(100 / (limit + 1) - 1e-9) / 100) };

/* By hand: a stick at rest, then a jump to 10. The noise comes round every four readings. */
export const EIGHT = [1, -2, 2, -1, 11, 8, 12, 9], JUMP = [0, 0, 0, 0, 10, 10, 10, 10];
/* A wave with a period of 25 readings, for the average that makes it vanish. */
export const wave = (period = 25, count = 250) => Array.from({ length: count }, (_, i) => 0.5 * Math.sin(2 * Math.PI * i / period));
