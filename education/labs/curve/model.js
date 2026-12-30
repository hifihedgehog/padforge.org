/* The numbers of the curve lab, without a page: the curve between thumb and game, the mystery curves, the ship and its rings,
   a formula that a student types, and the way PadForge draws a curve through points.

   x is how far the thumb pushes, 0 to 1. y is what the game gets, 0 to 1. */

import { stream, bell } from "../lib/practice.js";

const clip = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

/* ---- the curve ---- */

/* d: the dead zone. n: the power. low, top: the output right after the dead zone and at the rim.
   how: "stretch" starts at 0 and still reaches the top, "shift" only moves the curve, "cut" only leaves the start out. */
export function curve({ d = 0, n = 1, low = 0, top = 1, how = "stretch" } = {}) {
    return x => { if (!(x > d)) return 0; const u = how === "cut" ? x : how === "shift" ? x - d : (x - d) / (1 - d); return low + (top - low) * Math.min(1, u) ** n; };
}

/* The same rule for a push to the other side: the sign goes through, the size takes the curve. */
export const both = f => x => x < 0 ? 0 - f(-x) : f(x);

/* The average rate of change from a to b. */
export const rate = (f, a, b) => (f(b) - f(a)) / (b - a);

/* The push after shift and stretch. 0 at the edge of the dead zone, 1 at the rim. */
export const rest = (x, d) => (x - d) / (1 - d);

/* The power that one point gives, once the dead zone is known. */
export const powerOf = (x, y, d = 0) => Math.log(y) / Math.log(rest(x, d));

/* The power from many points: the slope of ln y against ln((x - d)/(1 - d)). Every curve goes through (1, 1), so the line goes
   through (0, 0). Points in the dead zone and at the rim say nothing about the power. */
export function logs(points, d) { return points.filter(p => p.x > d && p.y > 0 && p.x < 1).map(p => [Math.log(rest(p.x, d)), Math.log(p.y)]); }
export function slope(pairs) { const xx = pairs.reduce((s, p) => s + p[0] * p[0], 0); return xx ? pairs.reduce((s, p) => s + p[0] * p[1], 0) / xx : NaN; }

/* How far points are from a curve, up or down: on average, and the farthest one. */
export function miss(points, f) {
    const off = points.map(p => Math.abs(p.y - f(p.x))), far = Math.max(0, ...off);
    return { mean: off.reduce((s, v) => s + v, 0) / (off.length || 1), far, at: points[off.indexOf(far)]?.x };
}

/* ---- mystery curves ---- */

/* A curve that a team hides gets four letters without a vowel, so it can't be a word. The first letter checks the others. */
const ABC = "bcdfghjkmnpqrstvwxz", Q = ABC.length, SPAN = Q ** 3, D0 = 5, DN = 26, N0 = 10, NN = 31, TIMES = 3571, PLUS = 1234;
const letters = c => { const a = [Math.floor(c / Q / Q), Math.floor(c / Q) % Q, c % Q]; return [(a[0] * 7 + a[1] * 3 + a[2] + 5) % Q, ...a].map(i => ABC[i]).join(""); };
export function hide(d, n) {
    const i = clip(Math.round(d * 100) - D0, 0, DN - 1) * NN + clip(Math.round(n * 10) - N0, 0, NN - 1);
    return letters((i * TIMES + PLUS) % SPAN);
}
const HIDDEN = new Map(Array.from({ length: DN * NN }, (_, i) => [letters((i * TIMES + PLUS) % SPAN), { d: (Math.floor(i / NN) + D0) / 100, n: (i % NN + N0) / 10 }]));

/* The curve behind a word: always the same one. A reading trembles by about 0.002 of thumb, and the same push gives the same
   reading, so a printed key can know it. In the dead zone the game gets exactly 0. */
export function mystery(word) {
    const w = String(word).trim().toLowerCase(), r = stream("curve " + w), k = HIDDEN.get(w) || { d: Math.round(5 + 20 * r()) / 100, n: Math.round(15 + 15 * r()) / 10 }, f = curve(k);
    return { word: w, own: HIDDEN.has(w), ...k, f, read: x => x > k.d ? f(clip(x + 0.002 * bell(stream(`${w} ${Math.round(x * 1000)}`)), k.d + 1e-6, 1)) : 0 };
}

/* ---- the ship ---- */

/* The field is 100 high. At the rim the ship flies TOP of it in a second. HOLD: how long it stays in a ring until the ring counts. */
export const TOP = 100, HOLD = 0.5, LIMIT = 10;

export class Ship {
    constructor(w = 100, h = 100) { this.size(w, h); this.put(w / 2, h / 2); }
    size(w, h) { this.w = w; this.h = h; if (this.x !== undefined) this.put(this.x, this.y); }
    put(x, y) { this.x = clip(x, 0, this.w); this.y = clip(y, 0, this.h); this.v = 0; this.way = [1, 0]; }
    /* lx, ly: where the stick stands. The direction stays, only how far it is pushed goes through the curve. A stick at exactly 0 has
       no direction, so a curve that gives more than 0 there moves the ship on the way it went last, and at first to the right. */
    step(dt, lx, ly, f) {
        const far = Math.hypot(lx, ly), v = this.v = f(Math.min(1, far)); if (far > 0) this.way = [lx / far, ly / far];
        if (v) { this.x = clip(this.x + this.way[0] * v * TOP * dt, 0, this.w); this.y = clip(this.y + this.way[1] * v * TOP * dt, 0, this.h); }
        return v;
    }
}

/* One ring to reach. The clock starts with the thumb and stops when the ship comes in to stay. past: how far it flew beyond the
   far edge of the ring, seen along the straight way from the start. */
export class Ring {
    constructor(from, { x, y, r, kind }) { Object.assign(this, { x, y, r, kind, from: [...from], start: null, since: null, in: 0, past: 0, done: false, time: null }); this.d = Math.hypot(x - from[0], y - from[1]); }
    look(t, px, py, moving) {
        if (this.done) return true;
        if (this.start === null) { if (!moving) return false; this.start = t; }
        if (this.d) this.past = Math.max(this.past, ((px - this.from[0]) * (this.x - this.from[0]) + (py - this.from[1]) * (this.y - this.from[1])) / this.d - this.d - this.r);
        if (Math.hypot(px - this.x, py - this.y) <= this.r) this.since ??= t; else this.since = null;
        this.in = this.since === null ? 0 : Math.min(1, (t - this.since) / HOLD);
        if (this.in >= 1) { this.done = true; this.held = true; this.time = Math.max(0, this.since - this.start); }
        else if (t - this.start > LIMIT) { this.done = true; this.held = false; this.time = LIMIT; }
        return this.done;
    }
}

/* Ten rings in a square of 100: five near and small, five far and large, in an order that belongs to the word. Every word has
   the same ten distances, so two runs can be compared. from: where the way to the ring begins. */
export const NEAR = { r: 3, far: [13, 15, 17, 19, 21] }, FAR = { r: 8, far: [48, 51, 54, 57, 60] };
export function course(word = "sky") {
    const r = stream("rings " + word), mix = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    for (;;) {
        const kinds = mix(["near", "near", "near", "near", "near", "far", "far", "far", "far", "far"]), ways = { near: mix([...NEAR.far]), far: mix([...FAR.far]) }, out = []; let from = [20 + 60 * r(), 20 + 60 * r()];
        for (const kind of kinds) {
            const d = ways[kind].pop(); let at = null;
            for (let i = 0; i < 60 && !at; i++) { const a = 2 * Math.PI * r(), x = from[0] + d * Math.cos(a), y = from[1] + d * Math.sin(a); if (Math.min(x, y) >= 12 && Math.max(x, y) <= 88) at = [x, y]; }
            if (!at) break; out.push({ kind, x: at[0], y: at[1], r: kind === "near" ? NEAR.r : FAR.r, d, from }); from = at;
        }
        if (out.length === 10) return out;
    }
}

/* ---- a formula that somebody types ---- */

/* Numbers, x, + - * / ^, parentheses, |x|, sqrt abs min max sin cos exp ln log, e and pi. 2x and 3(x - 1) need no sign.
   In pieces: "0 if x <= 0.15, else ((x - 0.15)/0.85)^2" or, as in a textbook, "0, x <= 0.15, ((x - 0.15)/0.85)^2, x > 0.15".
   Gives a function, or stops with a sentence for the student. */
const CALLS = { sqrt: Math.sqrt, abs: Math.abs, min: Math.min, max: Math.max, sin: Math.sin, cos: Math.cos, exp: Math.exp, ln: Math.log, log: Math.log10 };
export class Slip extends Error {}
const NAMES = [...Object.keys(CALLS), "pi", "x", "e"].sort((a, b) => b.length - a.length);
/* Letters without a space between them, such as pix or xe, are taken apart when every piece has a meaning. */
function apart(w) { const t = w.toLowerCase(); if (!t || NAMES.includes(t)) return t ? [t] : []; for (const n of NAMES) if (t.startsWith(n)) { const rest = apart(t.slice(n.length)); if (rest) return [n, ...rest]; } return null; }
function parse(text) {
    const s = (text.match(/\d+\.?\d*|\.\d+|[a-z]+|[-+*/^()|,]|\S/gi) || []).flatMap(t => /^[a-z]/i.test(t) ? apart(t) || [t] : [t]); let i = 0;
    const bad = t => { throw new Slip(t); }, take = c => s[i] === c && ++i, need = c => take(c) || bad(`A ${c === ")" ? "closing parenthesis" : c} is missing.`);
    const sum = () => { let a = product(); for (;;) { if (take("+")) { const p = a, q = product(); a = x => p(x) + q(x); } else if (take("-")) { const p = a, q = product(); a = x => p(x) - q(x); } else return a; } };
    let bars = 0;
    const starts = () => i < s.length && (/^[\d.a-z(]/i.test(s[i]) || s[i] === "|" && !bars);
    const product = () => { let a = sign(); for (;;) { if (take("*")) { const p = a, q = sign(); a = x => p(x) * q(x); } else if (take("/")) { const p = a, q = sign(); a = x => p(x) / q(x); } else if (starts()) { const p = a, q = power(); a = x => p(x) * q(x); } else return a; } };
    const sign = () => { if (take("-")) { const a = sign(); return x => 0 - a(x); } take("+"); return power(); };
    const power = () => { const a = atom(); if (!take("^")) return a; const b = sign(); return x => a(x) ** b(x); };
    const atom = () => {
        const t = s[i]; if (t === undefined) bad("The formula stops too early."); i++;
        if (/^[\d.]/.test(t)) { const v = +t; return () => v; }
        if (t === "(") { const keep = bars; bars = 0; const a = sum(); need(")"); bars = keep; return a; }
        if (t === "|") { bars++; const a = sum(); need("|"); bars--; return x => Math.abs(a(x)); }
        const w = t.toLowerCase(); if (w === "x") return x => x; if (w === "pi") return () => Math.PI; if (w === "e") return () => Math.E;
        if (Object.hasOwn(CALLS, w)) { need("("); const keep = bars; bars = 0; const a = [sum()]; while (take(",")) a.push(sum()); need(")"); bars = keep; return x => CALLS[w](...a.map(f => f(x))); }
        return bad(/^[a-z]/i.test(t) ? `"${t}" has no meaning here. Use x.` : `"${t}" can't stand there.`);
    };
    const f = sum(); if (i < s.length) bad(s[i] === ")" ? "There is one closing parenthesis too many." : `"${s[i]}" can't stand there.`); return f;
}
function test(text) {
    const p = text.split(/(<=|>=|<|>)/); if (p.length !== 3 && p.length !== 5) throw new Slip(`Write a condition such as x <= 0.15, not "${text.trim()}".`);
    const say = { "<": (a, b) => a < b, "<=": (a, b) => a <= b, ">": (a, b) => a > b, ">=": (a, b) => a >= b }, f = [0, 2, 4].filter(k => k < p.length).map(k => parse(p[k]));
    return x => f.slice(1).every((g, k) => say[p[2 * k + 1]](f[k](x), g(x)));
}
export function formula(text) {
    let s = String(text).trim().replace(/^\s*(?:f\s*\(\s*x\s*\)|y)\s*=/i, "").replace(/[\u2212\u2013]/g, "-").replace(/[\u00d7\u00b7]/g, "*").replace(/\u00f7/g, "/").replace(/\u2264/g, "<=").replace(/\u2265/g, ">=").replace(/\u00b2/g, "^2").replace(/\u00b3/g, "^3").replace(/\u221a\s*([\d.]+|x)/g, "sqrt($1)").replace(/\u221a/g, "sqrt").replace(/\u03c0/g, "pi");
    if (!s) throw new Slip("Type a formula with x."); if (s.length > 160) throw new Slip("That is too long. 160 letters fit.");
    s = s.replace(/\b(if|for|when|else|otherwise)\b/gi, m => /^(else|otherwise)$/i.test(m) ? "," : ",").replace(/[;\n]/g, ",");
    const parts = []; let deep = 0, now = ""; for (const c of s) { if (c === "(") deep++; else if (c === ")") deep--; if (c === "," && deep <= 0) { parts.push(now); now = ""; } else now += c; } parts.push(now);
    const list = []; for (const p of parts.filter(q => q.trim())) { if (/[<>]/.test(p)) { const l = list.at(-1); if (!l || l.when) throw new Slip("Write the formula first, then the condition for it."); l.when = test(p); } else { if (list.length && !list.at(-1).when) throw new Slip("Each part but the last one needs a condition, such as x <= 0.15."); list.push({ f: parse(p), when: null }); } }
    if (!list.length) throw new Slip("Type a formula with x.");
    return x => { const p = list.find(q => !q.when || q.when(x)); return p ? p.f(x) : NaN; };
}
/* What a formula does between 0 and 1, and what a player will notice. f is safe to fly with: it stays between 0 and 1. */
export function check(raw) {
    const xs = Array.from({ length: 201 }, (_, i) => i / 200), ys = xs.map(raw), hole = ys.findIndex(v => !Number.isFinite(v)), good = ys.filter(Number.isFinite), hi = Math.max(...good), lo = Math.min(...good), notes = [];
    if (hole >= 0) notes.push({ kind: "hole", x: xs[hole] }); if (Math.abs(ys[0]) > 0.0005) notes.push({ kind: "rest", y: ys[0] }); if (hi > 1.0005) notes.push({ kind: "high", y: hi }); if (lo < -0.0005) notes.push({ kind: "low", y: lo }); if (Number.isFinite(ys[200]) && ys[200] < 0.9995) notes.push({ kind: "rim", y: ys[200] });
    if (ys.some((v, i) => i && Number.isFinite(v) && v < ys[i - 1] - 0.0005)) notes.push({ kind: "falls" });
    return { notes, f: x => { const v = raw(x); return Number.isFinite(v) ? clip(v) : 0; } };
}

/* ---- PadForge ---- */

/* PadForge draws its Sensitivity curve through control points, always rising, with a table of 256 steps between them. The same way here,
   from PadForge's own source, for the example without PadForge. The points are the ones of its presets. */
export const PRESETS = { Linear: [[0, 0], [1, 1]], Smooth: [[0, 0], [0.5, 0.2], [1, 1]], Aggressive: [[0, 0], [0.5, 0.8], [1, 1]], Instant: [[0, 0], [0.1, 0.9], [1, 1]], "S-Curve": [[0, 0], [0.3, 0.1], [0.7, 0.9], [1, 1]], Delay: [[0, 0], [0.8, 0.2], [1, 1]] };
export function spline(p) {
    const k = p.length, s = p.slice(1).map((q, i) => (q[1] - p[i][1]) / (q[0] - p[i][0])), m = p.map((_, i) => i === 0 ? s[0] : i === k - 1 ? s[k - 2] : s[i - 1] * s[i] <= 0 ? 0 : (s[i - 1] + s[i]) / 2);
    s.forEach((v, i) => { if (Math.abs(v) < 1e-12) { m[i] = m[i + 1] = 0; return; } const a = m[i] / v, b = m[i + 1] / v, q = a * a + b * b; if (q > 9) { const t = 3 / Math.sqrt(q); m[i] = t * a * v; m[i + 1] = t * b * v; } });
    const lut = Array.from({ length: 256 }, (_, i) => { const x = i / 255; let j = 0; p.slice(0, -1).forEach((q, a) => { if (x >= q[0]) j = a; }); const w = p[j + 1][0] - p[j][0], t = (x - p[j][0]) / w, t2 = t * t, t3 = t2 * t; return clip((2 * t3 - 3 * t2 + 1) * p[j][1] + (t3 - 2 * t2 + t) * w * m[j] + (3 * t2 - 2 * t3) * p[j + 1][1] + (t3 - t2) * w * m[j + 1]); });
    return x => { const q = clip(x) * 255, i = Math.floor(q); return i >= 255 ? lut[255] : lut[i] + (q - i) * (lut[i + 1] - lut[i]); };
}
/* PadForge's stick, pushed along one direction: dead zone with its stretch, then the curve. */
export const padforge = (d, preset) => { const f = spline(PRESETS[preset]); return x => x > d ? f(rest(x, d)) : 0; };
