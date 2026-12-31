/* The six ways lab: a solid thing in space, three slides along its own strips, three turns around them, and a robot's hand
   that hears late.

   x to the right, y up, z toward the viewer. The nose of the plane, the top edge of the book and the fingers of the hand point
   to minus z. One unit is 10 cm. Every motion goes along or around the thing's own strips, as a pilot feels it. */

import { stream } from "../lib/practice.js";

const RAD = Math.PI / 180, { sin, cos, sqrt, acos, hypot, abs, max, min } = Math;

/* The six ways. sign: which way "more" goes along or around the axis. A turn is counted with the right hand: thumb along the axis. */
export const WAYS = [
    { id: "side", kind: "slide", axis: 0, sign: 1, less: "left", more: "right", name: "left and right" },
    { id: "rise", kind: "slide", axis: 1, sign: 1, less: "down", more: "up", name: "up and down" },
    { id: "ahead", kind: "slide", axis: 2, sign: -1, less: "back", more: "forward", name: "forward and back" },
    { id: "pitch", kind: "turn", axis: 0, sign: 1, less: "down", more: "up", name: "pitch" },
    { id: "yaw", kind: "turn", axis: 1, sign: -1, less: "left", more: "right", name: "yaw" },
    { id: "roll", kind: "turn", axis: 2, sign: -1, less: "left", more: "right", name: "roll" },
];
export const WAY = Object.fromEntries(WAYS.map(w => [w.id, w]));
/* "Pitch up", "Slide left": the words for one way and one direction. */
export const called = (id, d) => { const w = WAY[id], t = d < 0 ? w.less : w.more; return w.kind === "slide" ? "Slide " + t : w.name[0].toUpperCase() + w.name.slice(1) + " " + t; };

/* ---- turns as 3 x 3 tables, written row after row ---- */

export const FLAT = [1, 0, 0, 0, 1, 0, 0, 0, 1];
export const mul = (a, b) => [0, 1, 2].flatMap(r => [0, 1, 2].map(c => a[3 * r] * b[c] + a[3 * r + 1] * b[3 + c] + a[3 * r + 2] * b[6 + c]));
export const on = (m, [x, y, z]) => [m[0] * x + m[1] * y + m[2] * z, m[3] * x + m[4] * y + m[5] * z, m[6] * x + m[7] * y + m[8] * z];
export const back = m => [m[0], m[3], m[6], m[1], m[4], m[7], m[2], m[5], m[8]];
/* A turn around the line u (length 1), in degrees. */
export function around([x, y, z], deg) {
    const c = cos(deg * RAD), s = sin(deg * RAD), k = 1 - c;
    return [c + x * x * k, x * y * k - z * s, x * z * k + y * s, y * x * k + z * s, c + y * y * k, y * z * k - x * s, z * x * k - y * s, z * y * k + x * s, c + z * z * k];
}
const UNIT = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
/* After thousands of small turns the three columns are made square to each other again. */
export function square(m) {
    const n = v => { const l = hypot(...v); return v.map(q => q / l); }, x = n([m[0], m[3], m[6]]), t = [m[1], m[4], m[7]], d = x[0] * t[0] + x[1] * t[1] + x[2] * t[2], y = n(t.map((q, i) => q - d * x[i]));
    return [x[0], y[0], x[1] * y[2] - x[2] * y[1], x[1], y[1], x[2] * y[0] - x[0] * y[2], x[2], y[2], x[0] * y[1] - x[1] * y[0]];
}
/* The one turn that leads from a to b, as three numbers: its line times its angle in degrees, seen from a. */
export function between(a, b) {
    const m = mul(back(a), b), w = [m[7] - m[5], m[2] - m[6], m[3] - m[1]], s = hypot(...w) / 2, c = (m[0] + m[4] + m[8] - 1) / 2, t = Math.atan2(s, c);
    if (c > 0 || s > 1e-4) return w.map(v => s < 1e-12 ? 0 : v / (2 * s) * t / RAD);
    const u = [0, 4, 8].map(i => sqrt(max(0, (m[i] + 1) / 2)));                          // half a turn: the signs come from the other places
    if (u[0] > 0.1) { u[1] *= Math.sign(m[1]) || 1; u[2] *= Math.sign(m[2]) || 1; } else if (u[1] > 0.1) u[2] *= Math.sign(m[5]) || 1;
    return u.map(v => v * t / RAD);
}
export const angle = (a, b) => hypot(...between(a, b));

/* ---- a thing at a place, turned some way ---- */

export const start = () => ({ p: [0, 0, 0], R: FLAT });
export const same = q => ({ p: [...q.p], R: [...q.R] });

/* One motion. by: units of 10 cm for a slide, degrees for a turn, and minus goes the other way. */
export function go(q, id, by) {
    const w = WAY[id];
    if (w.kind === "turn") return { p: q.p, R: mul(q.R, around(UNIT[w.axis], w.sign * by)) };
    const a = on(q.R, UNIT[w.axis]); return { p: q.p.map((v, i) => v + a[i] * w.sign * by), R: q.R };
}
/* Where a point of the thing is now. big: 1, or more for a thing that was blown up. */
export const put = (q, v, big = 1) => on(q.R, v).map((t, i) => t * big + q.p[i]);
export const apart = (a, b) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
/* The angle at a between the lines to b and to c, in degrees. */
export const corner = (a, b, c) => { const u = b.map((v, i) => v - a[i]), v = c.map((t, i) => t - a[i]); return acos(max(-1, min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (hypot(...u) * hypot(...v))))) / RAD; };

/* What is still missing from a to b, for each of the six ways: centimeters and degrees, seen from a. */
export function left(a, b) {
    const d = on(back(a.R), b.p.map((v, i) => v - a.p[i])), t = between(a.R, b.R);
    return Object.fromEntries(WAYS.map(w => [w.id, w.sign * (w.kind === "slide" ? d[w.axis] * 10 : t[w.axis])]));
}

/* ---- two motions in both orders ---- */

export const SLIDE = 0.9;                                                                // a slide in the order activity, 9 cm
export const step = (m, turn) => WAY[m.id].kind === "slide" ? m.d * SLIDE : m.d * turn;
/* m and n are { id, d } with d 1 or -1. Gives the two ends, and how far apart they are. */
export function orders(m, n, turn = 90) {
    const q = start(), one = go(go(q, m.id, step(m, turn)), n.id, step(n, turn)), two = go(go(q, n.id, step(n, turn)), m.id, step(m, turn));
    const cm = apart(one.p, two.p) * 10, deg = angle(one.R, two.R); return { one, two, cm, deg, same: cm < 0.001 && deg < 0.001 };
}
/* The fifteen pairs of two different ways. */
export const PAIRS = WAYS.flatMap((a, i) => WAYS.slice(i + 1).map(b => [a.id, b.id]));
export const swaps = (a, b) => orders({ id: a, d: 1 }, { id: b, d: 1 }).same;
/* Which way the top edge points and where the cover faces, for the book that began flat with its cover up. */
const LOOK = [["right", "left"], ["up", "down"], ["toward you", "away from you"]];
export function facing(R) {
    const say = v => { const i = [0, 1, 2].reduce((m, k) => abs(v[k]) > abs(v[m]) ? k : m, 0); return abs(v[i]) > 0.999 ? LOOK[i][v[i] > 0 ? 0 : 1] : "between two"; };
    return { edge: say(on(R, [0, 0, -1])), cover: say(on(R, [0, 1, 0])) };
}

/* ---- a ghost to reach, and controls with two, three or six ways ---- */

export const CONTROLS = [
    { id: "stick", name: "Stick", ways: ["side", "ahead"] },
    { id: "twist", name: "Twisting stick", ways: ["side", "ahead", "yaw"] },
    { id: "puck", name: "Puck", ways: WAYS.map(w => w.id) },
];
export const SWITCH = [["side", "ahead"], ["rise", "yaw"], ["pitch", "roll"]];           // what one stick steers in turn, with a button that switches
export const NEAR = { cm: 1.2, deg: 7 };
export const reached = (a, b, { cm, deg } = NEAR) => apart(a.p, b.p) * 10 <= cm && angle(a.R, b.R) <= deg;
/* Which ways a ghost asks for: 2, 3 or 6. */
export const needs = g => { const d = left(start(), g), off = k => abs(d[k]) > 0.01; return off("rise") || off("pitch") || off("roll") ? "puck" : off("yaw") ? "twist" : "stick"; };

const pose = (x, y, z, turns = []) => turns.reduce((q, [id, by]) => go(q, id, by), { p: [x, y, z], R: FLAT });
/* The first three ghosts are always the same: one for each control. After them comes a row that depends on the code. */
export function ghosts(code = "fly", n = 60) {
    const r = stream("ghosts " + code), size = (a, b) => (r() < 0.5 ? -1 : 1) * (a + r() * (b - a)), list = [pose(0.8, 0, -0.6), pose(-0.7, 0, -0.5, [["yaw", -40]]), pose(0.6, 0.5, 0.3, [["yaw", 30], ["pitch", 35], ["roll", -40]])];
    let last = ["puck"];
    while (list.length < n) {
        let k = ["stick", "twist", "puck"][Math.floor(r() * 3)]; if (last.length > 1 && last.at(-1) === last.at(-2) && last.at(-1) === k) k = { stick: "twist", twist: "puck", puck: "stick" }[k]; last.push(k);
        const x = size(0.45, 1), z = size(0.35, 0.8);
        list.push(k === "stick" ? pose(x, 0, z) : k === "twist" ? pose(x, 0, z, [["yaw", size(25, 70)]]) : pose(x, size(0.3, 0.6), z, [["yaw", size(20, 60)], ["pitch", size(20, 50)], ["roll", size(20, 55)]]));
    }
    return list;
}

/* ---- a robot's hand that hears late ---- */

export const FAST = { slide: 0.9, turn: 45 };                                            // units and degrees in a second, at full push
const EDGE = [1.75, 1.15], KEYS = ["side", "ahead", "yaw"];
/* The hand slides over a table and turns on it. u: how hard it is pushed, -1 to 1, for each of the three ways. */
export function push(q, u, dt) {
    let n = q; for (const k of KEYS) if (u[k]) n = go(n, k, u[k] * (WAY[k].kind === "slide" ? FAST.slide : FAST.turn) * dt);
    return { p: [max(-EDGE[0], min(EDGE[0], n.p[0])), 0, max(-EDGE[1], min(EDGE[1], n.p[2]))], R: n.R };
}
const PLACES = [[1, -0.55, 50], [-1.05, -0.45, -60], [0.9, 0.55, -40], [-0.85, 0.6, 55], [1.15, -0.2, 70], [-1.1, 0.25, -35]];
export const targetAt = i => pose(PLACES[i % PLACES.length][0], 0, PLACES[i % PLACES.length][1], [["yaw", PLACES[i % PLACES.length][2]]]);

/* Everything that a person tells the hand goes into a line and comes out `delay` seconds later. So the picture shows what was
   pushed that long ago. `mine` is where the hand will be when the line is empty: the forecast. */
export class Hand {
    constructor(delay, target) { Object.assign(this, { delay, target, seen: start(), mine: start(), line: [], now: 0, began: null, ended: null, pushes: 0, pushing: 0, grabs: 0, quiet: 1, shut: 0, missed: 0 }); }

    get time() { return this.began === null ? 0 : (this.ended ?? this.now) - this.began; }
    get waiting() { return this.time - this.pushing; }

    /* dt seconds go by while the person pushes with u. grab: the person closes the hand now. */
    tick(dt, u = {}, grab = false) {
        if (this.ended !== null) return;
        this.now += dt; this.shut = max(0, this.shut - dt); const hard = KEYS.some(k => u[k]);
        if (hard) { this.began ??= this.now - dt; if (this.quiet > 0.2) this.pushes++; this.quiet = 0; this.pushing += dt; this.mine = push(this.mine, u, dt); this.line.push({ at: this.now + this.delay, u: { ...u }, dt }); } else this.quiet += dt;
        if (grab && this.began !== null) { this.grabs++; this.line.push({ at: this.now + this.delay, grab: true }); }
        while (this.line.length && this.line[0].at <= this.now + 1e-9) {
            const q = this.line.shift(); if (!q.grab) { this.seen = push(this.seen, q.u, q.dt); continue; }
            if (reached(this.seen, this.target)) { this.ended = this.now; this.line = []; return; } this.shut = 0.7; this.missed++;
        }
    }
}
