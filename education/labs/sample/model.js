/* The numbers of the sampling lab, without a page, so that Node can check them.

   A push is a function: seconds in, stick out, from 0 to SPAN seconds. A look is one reading of it. */

import { stream } from "../lib/practice.js";

export const SPAN = 2;

/* Two practice pushes. A goes up to 0.80, stays there and comes back. B is the same push with one quick drop in it, to -0.40
   and back again within 80 ms, from 1.01 s to 1.09 s. Looks at every tenth of a second never meet the drop, so the two
   pushes give the same list of numbers. Both are made up. */
const soft = u => u <= 0 ? 0 : u >= 1 ? 1 : (1 - Math.cos(Math.PI * u)) / 2;
export const DROP = { from: 1.01, to: 1.09, deep: 1.2 };
export const pushA = t => 0.8 * (soft((t - 0.2) / 0.7) - soft((t - 1.2) / 0.7));
export const pushB = t => { const u = (t - DROP.from) / (DROP.to - DROP.from); return pushA(t) - (u > 0 && u < 1 ? DROP.deep * Math.sin(Math.PI * u) ** 2 : 0); };

/* A push from readings [[seconds, value]]: straight lines between them. A stick that stood still for a while and then moved
   gets a corner, because a line from the last change to the next one would show a slow move that never was. */
export function drawn(points) {
    const p = [];
    for (const [t, v] of points) { const q = p.at(-1); if (q && q[1] === v) continue; if (q && t - q[0] > 0.03) p.push([t - 0.008, q[1]]); p.push([t, v]); }
    const f = t => {
        if (!p.length) return 0; if (t <= p[0][0]) return p[0][1]; if (t >= p.at(-1)[0]) return p.at(-1)[1];
        let a = 0, b = p.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (p[m][0] <= t) a = m; else b = m; }
        const [t0, v0] = p[a], [t1, v1] = p[b]; return v0 + (v1 - v0) * (t - t0) / (t1 - t0);
    };
    f.points = p; return f;
}

/* The list a computer gets: [[seconds, value]], the first look at 0. Two seconds at 10 looks a second are 20 numbers. */
export const looks = (push, fs, until = SPAN) => Array.from({ length: Math.ceil(until * fs - 1e-9) }, (_, k) => [k / fs, push(k / fs)]);

/* How far the push gets away from the stairs, which hold each number until the next look. */
export function gap(push, fs, until = SPAN) {
    let best = { gap: 0, t: 0, stair: push(0), push: push(0) }; const m = Math.max(8, Math.ceil(2000 / fs));
    for (const [t0, held] of looks(push, fs, until)) for (let i = 1; i <= m; i++) { const t = t0 + i / fs / m; if (t > until + 1e-9) break; const v = push(t), d = Math.abs(v - held); if (d > best.gap) best = { gap: d, t, stair: held, push: v }; }
    return best;
}

/* How many numbers of two lists differ, as they are written: with two decimals. */
export const different = (a, b) => a.filter((p, i) => Math.abs(p[1] - b[i][1]) >= 0.005).length;

/* A hundred taps. Each one starts anywhere between two looks: 0 is right after a look, 1 right before the next one. */
export const taps = (word = "tap", round = 1, n = 100) => { const r = stream(`${word} ${round}`); return Array.from({ length: n }, r); };
/* A tap is seen when the next look comes before it ends. */
export const seen = (start, tap, between) => start === 0 || start * between + tap > between;
export const share = (tap, fs) => Math.min(1, tap * fs / 1000);

/* A number with few bits. The values stand at equal distances from -1 to 1, both ends included, as a browser gives a stick. */
export const values = bits => 2 ** bits;
export const stepOf = bits => 2 / (2 ** bits - 1);
export const keepAs = (v, bits) => { const n = 2 ** bits - 1, code = Math.round((Math.max(-1, Math.min(1, v)) + 1) / 2 * n); return { code, value: code / n * 2 - 1 }; };

/* What a wiggle of hz looks like at fs looks a second. */
export const alias = (hz, fs) => Math.abs(hz - fs * Math.round(hz / fs));

export const amount = (bits, numbers, fs) => { const b = bits * numbers * fs; return { bits: b, second: b / 8, minute: b / 8 * 60, hour: b / 8 * 3600 }; };

/* Bytes as people write them. A kilobyte is 1,000 bytes here, as on the box of a memory card. */
export function size(bytes) {
    const [v, u] = bytes < 1e4 ? [bytes, "bytes"] : bytes < 1e6 ? [bytes / 1e3, "kB"] : bytes < 1e9 ? [bytes / 1e6, "MB"] : [bytes / 1e9, "GB"];
    return `${u === "bytes" ? (Math.round(v * 10) / 10).toLocaleString("en-US") : String(+v.toPrecision(3))} ${u}`;
}

/* A line that somebody traced by hand, and then traced the tracing. Each time it comes out a little off. Made up. */
export function traced(n) {
    const w = []; for (let i = 1; i <= n; i++) { const r = stream(`traced ${i}`); for (let j = 1; j <= 4; j++) w.push([2 * Math.PI * j * 0.7, r() * 2 * Math.PI, 0.028 * (0.4 + r()) / Math.sqrt(j)]); }
    return t => w.reduce((s, [k, p, a]) => s + a * Math.cos(k * t + p), 0);
}
