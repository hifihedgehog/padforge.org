/* Three ways to measure how far a stick leans, in numbers and without a page.

   What stands in capitals here is ours, chosen so that a sum can be done by hand: how far the stick leans, the slits, the
   volts, the size of the track, the speeds. How the three ways work is not ours: two lights and the order of their pairs, a
   voltage divider, and a magnet over two sensors. */

export const RIM = 20;                                  // degrees that the stick leans to each side
export const STEP = 2, SLITS = 12;                      // degrees of lean for one step of the counter, slits in the wheel
export const VOLTS = 4, OHMS = 10;                      // volts between the ends of the track, kilohms of the whole track
export const LOOK = 5, SNAP = 30;                       // the counter looks every 5 ms, and a stick that snaps back takes 30 ms
export const GEAR = 360 / SLITS / 4 / STEP;             // turns of the wheel for one turn of the stick

const whole = v => Math.round(v) + 0;                   // no minus zero

/* ---- light: a wheel with slits, two sensors, a counter ---- */

export const PAIRS = ["11", "01", "00", "10"];          // in this order when the stick leans to the right

/* The step in which a lean lies. Exactly between two steps the one nearer to the middle counts. */
export const step = lean => { const n = Math.ceil(Math.abs(lean) / STEP - 0.5 - 1e-9); return n > 0 ? Math.sign(lean) * n : 0; };
export const pair = n => PAIRS[((n % 4) + 4) % 4];

/* It sees nothing but pairs. One bit changed is one step, and the order says which way. Two bits changed at once is a step that
   nobody saw, and the counter can't know which way it went. */
export class Counter {
    constructor(n = 0) { this.start(n); }
    start(n) { this.count = 0; this.missed = 0; this.last = pair(n); }
    look(n) {
        const now = pair(n), d = (PAIRS.indexOf(now) - PAIRS.indexOf(this.last) + 4) % 4; this.last = now;
        if (d === 1) this.count++; else if (d === 3) this.count--; else if (d === 2) this.missed++;
        return d === 3 ? -1 : d;                        // 0, 1, -1, or 2 for a jump
    }
    get says() { return this.count * STEP; }
}

/* ---- contact: a voltage divider ---- */

/* The two parts of the track in kilohms. R1 lies between the 0 V end and the contact. A thumb that mostly pushes right rubs the
   right half thinner. After ten years a third of its thickness is gone, so its resistance is one and a half times as large. */
export function track(lean, years = 0) {
    const k = 1 + 0.05 * years, half = OHMS / 2, one = half / RIM, r1 = lean <= 0 ? half + lean * one : half + lean * one * k;
    return { r1, r2: half + half * k - r1 };
}
export const divide = (r1, r2) => VOLTS * r1 / (r1 + r2);
export const volts = (lean, years = 0) => { const t = track(lean, years); return divide(t.r1, t.r2); };
export const fromVolts = v => (2 * v / VOLTS - 1) * RIM;    // the pad thinks that the track is new

/* ---- magnet: a dipole along the stick, over two sensors ---- */

/* Under the pivot hangs the magnet, 6 mm down. The sensors lie 9 mm under it, 4 mm to the left and to the right. Each one feels
   the up-and-down part of the field. The signal is the difference of the two, and 100 is full lean. */
export const MAGNET = { arm: 6, gap: 9, side: 4 };
export function felt(lean) {
    const { arm, gap, side } = MAGNET, t = lean * Math.PI / 180, s = Math.sin(t), c = Math.cos(t);
    return [-side, side].map(x => { const dx = x + arm * s, dy = arm * c - arm - gap, r = Math.hypot(dx, dy), along = (-s * dx - c * dy) / r; return -(3 * along * dy / r + c) / r ** 3; });
}
const raw = lean => { const [l, r] = felt(lean); return l - r; }, FULL = raw(RIM);
export const signal = lean => 100 * raw(lean) / FULL;

/* Ten points that somebody measured once. Between two of them the program goes straight. */
export const TABLE = Array.from({ length: 10 }, (_, i) => [2 * (i + 1), whole(signal(2 * (i + 1)))]);
export function fromTable(s) {
    const a = Math.min(100, Math.abs(s)), T = [[0, 0], ...TABLE], i = Math.max(1, T.findIndex(p => p[1] >= a)), [l0, s0] = T[i - 1], [l1, s1] = T[i];
    return Math.sign(s) * (l0 + (a - s0) / (s1 - s0) * (l1 - l0)) + 0;
}
export const straight = s => s / 100 * RIM;             // what a program says that takes the line for straight

/* ---- the stick snaps back ---- */

const WAY = [10, 9, 7, 5, 3, 1, 0];                     // steps from the middle after each sixth of the time: slow, fast, slow
export function snapAt(ms, time = SNAP) { const u = Math.max(0, Math.min(6, ms / time * 6)), i = Math.min(5, Math.floor(u)); return (WAY[i] + (WAY[i + 1] - WAY[i]) * (u - i)) * STEP; }

/* What the counter sees on the way. It has counted right up to the rim. */
export function snap(time = SNAP) {
    const c = new Counter(step(RIM)), out = [{ ms: 0, lean: RIM, pair: c.last, jump: 0 }]; c.count = step(RIM);
    for (let ms = LOOK; ; ms += LOOK) { const lean = snapAt(ms, time), jump = c.look(step(lean)); out.push({ ms, lean, pair: c.last, jump }); if (ms >= time) break; }
    return { looks: out, count: c.count, missed: c.missed, says: c.says };
}

/* ---- questions for "Read it" ---- */

/* A walk of eight steps that turns around at least once and doesn't end in the middle. */
export function walk(r, long = 7) {
    for (;;) {
        const turn = 2 + Math.floor(r() * (long - 3)), out = [0]; let d = r() < 0.5 ? 1 : -1;
        for (let i = 1; i <= long; i++) { if (i === turn + 1 || i > turn + 1 && r() < 0.2) d = -d; out.push(out.at(-1) + d); }
        if (out.at(-1)) return out;
    }
}
export function resistors(r, i) {
    if (i % 3 === 2) { const lean = [0, -10, 10][Math.floor(r() * 3)], t = track(lean, 10); return { ...t, worn: true, volts: divide(t.r1, t.r2), lean: whole(fromVolts(divide(t.r1, t.r2))) }; }
    const r1 = (1 + Math.floor(r() * 19)) / 2; return r1 === OHMS / 2 ? resistors(r, i) : { r1, r2: OHMS - r1, worn: false, volts: divide(r1, OHMS - r1), lean: whole(fromVolts(divide(r1, OHMS - r1))) };
}
export function between(r) { const i = 1 + Math.floor(r() * 9), [a, b] = [TABLE[i - 1], TABLE[i]], s = a[1] + 1 + Math.floor(r() * (b[1] - a[1] - 1)); return { s, lean: fromTable(s), low: a, high: b }; }
