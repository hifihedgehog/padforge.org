/* A bowl with clear wrap over it, and the sprinkles on the wrap. No page in here, so Node can check it.

   Lengths are millimeters, times are seconds, up is positive. The bowl is 200 mm wide. Its wrap moves like a drum skin in the
   simplest way: the middle goes up and down the most, and the rim stands still.

   A sprinkle lies on the wrap as long as the wrap holds it up. When the wrap falls away faster than gravity pulls, the sprinkle
   stays behind in the air, with the speed that the wrap had at that moment. Then it flies, lands and bounces like a small ball. */

import { stream, bell } from "../lib/practice.js";

export const G = 9810;                       // gravity, mm/s²
export const RADIUS = 100;                   // of the bowl, mm
const TAU = 2 * Math.PI;

/* How far the wrap has to swing, from its middle to its top, before it throws anything. */
export const swingNeeded = hz => G / (TAU * hz) ** 2;
/* The hardest pull of a wrap that swings like this, in g. Above 1 it throws. */
export const pull = (hz, swing) => swing * (TAU * hz) ** 2 / G;

/* The two buzzes of a controller: turns of the weight in a second, and the swing of the wrap's middle in this lab. */
export const BUZZ = { low: { hz: 40, swing: 2 }, high: { hz: 120, swing: 0.42 } };

/* Three notes from a speaker. A loud one moves the middle of the wrap at 380 mm a second. A soft one pulls with 0.7 g at most,
   so the wrap trembles and throws nothing. */
export const NOTE = { low: { hz: 150 }, middle: { hz: 250 }, high: { hz: 400 } };
export const noteSwing = (hz, loud) => loud ? 380 / (TAU * hz) : 0.7 * swingNeeded(hz);

/* A finger taps the wrap: it rings like a small drum and is quiet again soon. */
export const TAP = { hz: 85, swing: 1.5, fade: 0.09 };

/* How much of the middle's swing arrives at a distance r from it, 0 to 1: the first pattern of a round drum skin. */
export function bend(r) { const q = (2.404826 * r) ** 2 / 4; let t = 1, s = 1; for (let k = 1; k < 8; k++) { t *= -q / (k * k); s += t; } return s; }

/* The wrap. Several things can shake it at once, and their swings add up. */
export class Wrap {
    constructor() { this.parts = new Map(); this.time = 0; this.at = this.speed = this.push = this.at0 = this.speed0 = 0; }

    /* level 1 switches it on, 0 lets it fade out. A motor needs a moment for both. */
    set(name, level, { hz, swing, rise = 0.05, fade = 0.07 } = {}) {
        const p = this.parts.get(name);
        if (p) { p.want = level; if (hz) { p.hz = hz; p.swing = swing; } }
        else if (level) this.parts.set(name, { hz, swing, rise, fade, want: level, level: 0, phase: 0 });
    }
    tap() { this.parts.set("tap", { ...TAP, want: 0, level: 1, phase: Math.PI }); }
    still() { for (const p of this.parts.values()) p.want = 0; }

    get fastest() { let m = 0; for (const p of this.parts.values()) m = Math.max(m, p.hz); return m; }
    /* The largest swing of the middle right now. */
    get swing() { let s = 0; for (const p of this.parts.values()) s += p.level * p.swing; return s; }

    step(dt) {
        this.time += dt; this.at0 = this.at; this.speed0 = this.speed; this.at = this.speed = this.push = 0;
        for (const [name, p] of this.parts) {
            p.level += (p.want - p.level) * (1 - Math.exp(-dt / (p.want > p.level ? p.rise : p.fade)));
            if (!p.want && p.level < 0.002) { this.parts.delete(name); continue; }
            p.phase = (p.phase + TAU * p.hz * dt) % TAU;
            const w = TAU * p.hz, s = p.level * p.swing, sin = Math.sin(p.phase);
            this.at += s * sin; this.speed += s * w * Math.cos(p.phase); this.push -= s * w * w * sin;
        }
    }
}

/* The sprinkles. x and y are shares of the bowl's radius, z is the height over the resting wrap in mm. */
export class Sprinkles {
    constructor(count = 60, word = "sprinkles") {
        const r = this.r = stream(word); this.all = [];
        for (let i = 0; i < count; i++) {                                       // spread out: of a few random places, the one farthest from the others
            let best = null, far = -1;
            for (let k = 0; k < 10; k++) {
                const d = 0.78 * Math.sqrt(r()), a = TAU * r(), x = d * Math.cos(a), y = d * Math.sin(a);
                let near = 9; for (const q of this.all) near = Math.min(near, (q.x - x) ** 2 + (q.y - y) ** 2);
                if (near > far) { far = near; best = [x, y]; }
            }
            this.all.push({ x: best[0], y: best[1], z: 0, vx: 0, vy: 0, vz: 0, rest: true, turn: TAU * r(), tip: 0, spin: 0, roll: 0, tone: r(), size: 0.85 + 0.3 * r(), throws: 0, top: 0 });
        }
    }

    get flying() { let n = 0; for (const s of this.all) if (!s.rest) n++; return n; }

    step(dt, wrap) {
        const r = this.r;
        for (const s of this.all) {
            const d = Math.hypot(s.x, s.y), b = bend(d), at = wrap.at * b, speed = wrap.speed * b;
            if (s.rest) {
                if (wrap.push * b < -G) { s.rest = false; s.z = s.top = at; s.vz = speed; s.throws++; s.spin = 14 * bell(r); s.roll = 9 * bell(r); this.thrown?.(s, wrap); } else s.z = at;
                continue;
            }
            const gap = s.z - wrap.at0 * b;
            s.z += (s.vz - G * dt / 2) * dt; s.vz -= G * dt; s.x += s.vx * dt / RADIUS; s.y += s.vy * dt / RADIUS; s.tip += s.roll * dt; s.turn += s.spin * dt; if (s.z > s.top) s.top = s.z;
            if (s.z <= at) {                                                      // it lands. left: the share of this step after the landing
                const left = gap > 0 ? (at - s.z) / (gap + at - s.z) : 1, then = speed + (wrap.speed0 * b - speed) * left, hit = then - s.vz - G * dt * left;
                if (hit < 45) { s.rest = true; s.z = at; s.vx = s.vy = s.vz = 0; s.tip = Math.round(s.tip / Math.PI) * Math.PI; continue; }
                const up = then + hit * (0.12 + 0.24 * r()), rest = left * dt, side = 0.11 * hit, back = d > 0.05 ? 0.035 * hit : 0;       // it bounces a little, and to one side because its shape is uneven. The wrap sags, so it drifts back to the middle
                s.z = Math.max(at, at + (wrap.at0 * b - at) * left + (up - G * rest / 2) * rest); s.vz = up - G * rest; s.top = s.z;
                s.vx = 0.3 * s.vx + side * bell(r) - back * s.x; s.vy = 0.3 * s.vy + side * bell(r) - back * s.y;
                s.spin = 0.4 * s.spin + 10 * bell(r); s.roll = 0.4 * s.roll + 8 * bell(r);
            }
            if (s.x * s.x + s.y * s.y > 0.74) { const q = Math.hypot(s.x, s.y), nx = s.x / q, ny = s.y / q, v = s.vx * nx + s.vy * ny; s.x = nx * 0.86; s.y = ny * 0.86; if (v > 0) { s.vx -= 1.6 * v * nx; s.vy -= 1.6 * v * ny; } }
        }
    }
}

/* Moves both on by a time, in steps short enough for the fastest shaking. */
export function run(wrap, sprinkles, time) {
    const n = Math.max(1, Math.ceil(time * 26 * Math.max(40, wrap.fastest))), dt = time / n;
    for (let i = 0; i < n; i++) { wrap.step(dt); sprinkles.step(dt, wrap); }
    return n;
}

/* Low or high, for the guessing game. The same word gives the same rounds. Both come up at least twice in five. */
export function rounds(word, count = 5) {
    const r = stream("buzz " + String(word).trim().toLowerCase()), list = Array.from({ length: count }, (_, i) => i < 2 ? "low" : i < 4 ? "high" : r() < 0.5 ? "low" : "high");
    for (let i = count - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return list;
}
