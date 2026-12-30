/* The numbers of the tilt lab, without a page: what the sensor on the screen reads, a fall, a swing and its peaks. Node reads
   this file too, so a printed key and the lab can't disagree.

   A motion sensor feels the push that holds it up, not gravity. At rest that push is as large as gravity and points up:
   1 g. Its three parts, in g:

     along    along the board, toward the raised end (the edge with the triggers, or the top edge of a phone)
     across   straight out of the board
     side     to the right of the person who holds it */

import { stream, bell } from "../lib/practice.js";

export const G = 9.80665;                                       // 1 g in meters per second squared
const { sin, cos, asin, atan2, hypot, sqrt, PI, abs, min, max } = Math, RAD = PI / 180;

/* ---- the lean ---- */

/* What the sensor on the screen gets wrong, always the same. A real one has such an error too: 0.04 g is typical for the chip
   in a Switch controller before somebody calibrates it. */
export const OFF = { along: 0.0312, across: 0, side: 0.02 };

export const fromBooks = (height, length) => asin(min(1, max(-1, height / length))) / RAD;            // the board is the long side
export const fromSensor = (along, across) => atan2(along, across) / RAD;                             // both legs of the triangle
export const heightFor = (lean, length) => length * sin(lean * RAD);
export const sense = lean => ({ along: sin(lean * RAD) + OFF.along, across: cos(lean * RAD) + OFF.across, side: OFF.side });
export const total = a => hypot(a.along, a.across, a.side || 0);

/* "Flat" is what the table says. A phone lies on its camera and a controller on its grips and triggers, so the chip inside
   sits a few degrees off. This is the turn that brings the reading at rest onto (0, 1, 0). It keeps every length. */
export function level([x, y, z]) {
    const n = hypot(x, y, z) || 1, b = y / n, w = [-z / n, 0, x / n], by = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    if (b < -0.99999) return p => [p[0], -p[1], -p[2]];         // it lies on its face
    return p => { const u = by(w, p), v = by(w, u), k = 1 / (1 + b); return [p[0] + u[0] + v[0] * k, p[1] + u[1] + v[1] * k, p[2] + u[2] + v[2] * k]; };
}

/* ---- any direction: a turn as three rows. Columns are the controller's x, y and z in the room, where y is up. ---- */

export const still = () => [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
export const times = (a, b) => a.map(r => [0, 1, 2].map(j => r[0] * b[0][j] + r[1] * b[1][j] + r[2] * b[2][j]));
export const about = (axis, deg) => { const c = cos(deg * RAD), s = sin(deg * RAD); return axis === "x" ? [[1, 0, 0], [0, c, -s], [0, s, c]] : axis === "y" ? [[c, 0, s], [0, 1, 0], [-s, 0, c]] : [[c, -s, 0], [s, c, 0], [0, 0, 1]]; };
export const upIn = turn => turn[1].slice();                    // the push, 1 g straight up, as the controller's own x, y and z see it

/* The shortest turn that makes a controller feel this. A sensor of gravity can't tell which way north is, so that stays open. */
export const turnFrom = a => { const n = hypot(...a) || 1, back = level(a.map(v => v / n)), c = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map(back); return [0, 1, 2].map(i => c.map(q => q[i])); };

/* ---- a fall onto a cushion that stops it with the same force all the way ---- */

export function fall(height = 0.5, soft = 0.1) {
    const air = sqrt(2 * height / G), speed = sqrt(2 * G * height), stop = 2 * soft / speed, hit = 1 + height / soft;
    return {
        height, soft, air, speed, stop, hit, end: air + stop,
        reads: t => t < 0 ? 1 : t < air ? 0 : t < air + stop ? hit : 1,
        /* how far over the place where it comes to rest */
        at: t => t <= 0 ? height + soft : t < air ? height + soft - G * t * t / 2 : t < air + stop ? soft - speed * (t - air) + (hit - 1) * G * (t - air) ** 2 / 2 : 0,
    };
}

/* ---- a swing ---- */

export const period = length => 2 * PI * sqrt(length / G);
export const gravity = (length, time) => 4 * PI * PI * length / (time * time);

/* The practice swing. Its string was measured as 0.80 m, the middle of the controller hangs 5 mm lower, and it starts 12 degrees
   wide. Rows of [seconds, turning in degrees per second, pull of the strings in g, angle in degrees]. */
export const SWING = { said: 0.80, length: 0.805, from: 12, drag: 0.0287, bias: 0.5, shake: 0.6, noise: 0.004 };
export function swing({ length = SWING.length, from = SWING.from, drag = SWING.drag, bias = SWING.bias, shake = SWING.shake, noise = SWING.noise, seconds = 30, rate = 60 } = {}, word = "swing") {
    const r = stream(word), n = 20, dt = 1 / rate / n, f = (a, w) => -G / length * sin(a) - drag * w, out = []; let a = from * RAD, w = 0;
    for (let i = 0; i <= seconds * rate; i++) {
        out.push([i / rate, w / RAD + bias + bell(r) * shake, cos(a) + length * w * w / G + bell(r) * noise, a / RAD]);
        for (let j = 0; j < n; j++) {                           // Runge and Kutta, 1200 steps in a second
            const k1 = w, l1 = f(a, w), k2 = w + l1 * dt / 2, l2 = f(a + k1 * dt / 2, w + l1 * dt / 2), k3 = w + l2 * dt / 2, l3 = f(a + k2 * dt / 2, w + l2 * dt / 2), k4 = w + l3 * dt, l4 = f(a + k3 * dt, w + l3 * dt);
            a += (k1 + 2 * k2 + 2 * k3 + k4) * dt / 6; w += (l1 + 2 * l2 + 2 * l3 + l4) * dt / 6;
        }
    }
    return out;
}

/* The mean of the readings around each one, half a window to each side. */
export function smooth(rows, window) {
    const out = []; let i = 0, j = 0, sum = 0;
    for (const [t] of rows) { while (j < rows.length && rows[j][0] <= t + window / 2) sum += rows[j++][1]; while (rows[i][0] < t - window / 2) sum -= rows[i++][1]; out.push([t, sum / (j - i)]); }
    return out;
}

/* The tops of the hills in [[seconds, value], ...]: their times and heights. A hill begins when the line climbs over a third of
   its usual height and ends when it falls as far under the middle. A parabola through the readings near the top gives the time. */
export function hills(rows) {
    if (rows.length < 20) return [];
    const mean = rows.reduce((s, p) => s + p[1], 0) / rows.length, line = smooth(rows, 0.12).map(p => [p[0], p[1] - mean]), sq = [0]; for (const p of line) sq.push(sq.at(-1) + p[1] ** 2);
    const tops = []; let i = 0, j = 0, up = -1, best = 0;
    for (let k = 0; k < line.length; k++) {
        const [t, v] = line[k]; while (j < line.length && line[j][0] <= t + 2.5) j++; while (line[i][0] < t - 2.5) i++;
        const third = sqrt(2 * (sq[j] - sq[i]) / (j - i)) / 3;
        if (up < 0 && v > third) { up = k; best = k; } else if (up >= 0) { if (v > line[best][1]) best = k; if (v < -third) { if (up > 0) tops.push(best); up = -1; } }
    }
    const gaps = tops.slice(1).map((k, q) => line[k][0] - line[tops[q]][0]).sort((a, b) => a - b), near = (gaps[gaps.length >> 1] || 1) / 7;
    return tops.map(k => {
        const t0 = line[k][0], P = rows.filter(p => abs(p[0] - t0) <= near).map(p => [p[0] - t0, p[1]]), S = [0, 1, 2, 3, 4].map(e => P.reduce((s, p) => s + p[0] ** e, 0)), Y = [0, 1, 2].map(e => P.reduce((s, p) => s + p[0] ** e * p[1], 0));
        const det = (a, b, c, d, e, f, g, h, m) => a * (e * m - f * h) - b * (d * m - f * g) + c * (d * h - e * g), D = det(S[0], S[1], S[2], S[1], S[2], S[3], S[2], S[3], S[4]);
        const c0 = det(Y[0], S[1], S[2], Y[1], S[2], S[3], Y[2], S[3], S[4]) / D, c1 = det(S[0], Y[0], S[2], S[1], Y[1], S[3], S[2], Y[2], S[4]) / D, c2 = det(S[0], S[1], Y[0], S[1], S[2], Y[1], S[2], S[3], Y[2]) / D, x = -c1 / (2 * c2);
        return c2 < 0 && abs(x) <= near ? { t: t0 + x, v: c0 + c1 * x / 2 } : { t: t0, v: line[k][1] + mean };
    });
}

/* A real recording: [seconds, gx, gy, gz, ax, ay, az]. It turns about one axis more than about the others, and that one counts. */
export function mainTurn(rows) {
    const spread = [1, 2, 3].map(k => { const m = rows.reduce((s, r) => s + r[k], 0) / rows.length; return rows.reduce((s, r) => s + (r[k] - m) ** 2, 0); }), k = 1 + spread.indexOf(max(...spread));
    return rows.map(r => [r[0], r[k], hypot(r[4], r[5], r[6])]);
}
