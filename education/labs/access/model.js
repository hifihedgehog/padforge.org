/* The numbers of the access lab, without any page: the course, the players' cards, a layout as text, the hands that turn
   controls into actions, the run that counts time and errors, and a program that plays for the example.

     const way = course("maple");                       // the same word gives the same course, always 60 seconds long
     const hands = new Hands(read("ls.100.10_a_b_x_0_start"));
     hands.press("a", now); hands.release("a", now); hands.stick("ls", x, y, now);
     const run = new Run(way);
     run.step(0.008, hands.take(now));                  // run.parts: time, errors, presses and longest hold of each part */

import { stream } from "../lib/practice.js";

export const ACTIONS = ["steer", "jump", "lantern", "tap", "both", "pause"];
export const TITLES = { steer: "Steer", jump: "Jump", lantern: "Lantern", tap: "Tap fast", both: "Both at once", pause: "Pause" };

/* ---- the players. Written for class after stories that the charity SpecialEffect has published. Nobody is quoted. ---- */
export const NEEDS = [
    { says: "I press well. Holding a button down is hard.", has: "one large stick and two switches", wants: "to play along, not only watch", note: "One arm moves the stick. The other hand presses.", sticks: 1, press: 2, no: ["hold"] },
    { says: "I steer with my chin and press with my head.", has: "one stick and two switches", wants: "to steer myself and race my brothers", note: "My head presses one switch at a time.", sticks: 1, press: 2, no: ["two"] },
    { says: "I drive my wheelchair with a stick. I want one like it for games.", has: "one stick and one button close to it", wants: "controls that feel right in the first minute", note: "One hand does it all.", sticks: 1, press: 1, no: ["two"] },
    { says: "I play with my hands and my feet.", has: "two sticks, and two switches for the feet", wants: "to do several things at once without getting sore", note: "Long holds and quick presses make me sore.", sticks: 2, press: 2, no: ["hold", "fast"] },
    { says: "My hands are busy with my wheelchair and my mouse. I tap with my chin and nose.", has: "one stick at the chin and four small switches", wants: "to play the games I loved before", note: "I tap one switch at a time, short or long.", sticks: 1, press: 4, no: ["hold", "two"] },
];

/* ---- the course ---- */
export const LENGTH = { steer: 16, jump: 12, lantern: 10, tap: 4, both: 13, pause: 5 };
export const GAP = 0.4, HOP = 0.7, HALF = 1, SIDE = 3.2, TAPS = 12, PULSE = 2.5, LONG = 0.8, BEAT = 0.125, SINK = 0.8;

export function course(word = "maple") {
    const r = stream("course " + String(word).trim().toLowerCase()), parts = []; let at = 0;
    for (const id of ACTIONS) { parts.push({ id, from: at, to: at + LENGTH[id] }); at += LENGTH[id]; }
    const [, jump, dark, door, both, stop] = parts.map(p => p.from), p1 = 6.4 + r() * 1.2, p2 = 3.2 + r() * 0.5, a1 = r() * 6.283, a2 = r() * 6.283, turn = r() < 0.5 ? -1 : 1;
    const ease = s => { const k = Math.max(0, Math.min(1, s)); return k * k * (3 - 2 * k); }, middle = s => s <= 0 || s >= 16 ? 0 : turn * ease((s - 0.8) / 1.8) * ease((15.4 - s) / 1.8) * (1.7 * Math.sin(6.283 * s / p1 + a1) + 0.55 * Math.sin(6.283 * s / p2 + a2));
    const gaps = []; for (let i = 0; i < 5; i++) gaps.push(jump + 1.7 + i * 2.1 + (r() - 0.5) * 0.7); for (let i = 0; i < 4; i++) gaps.push(both + 3 + i * 2.4 + (r() - 0.5) * 0.8);
    const bell = stop + 1 + r();
    return { word, parts, middle, gaps, darks: [[dark + 1, dark + 9], [both + 1, both + 12]], door: door + 2, bell, stop: bell + 2, end: at };
}
const inside = (list, s) => list.some(([a, b]) => s >= a && s < b);

/* ---- a layout and its text: steer _ jump _ lantern _ tap _ both _ pause. A field is a control and its help after dots:
   speed and dead zone in percent for a stick, t stays on, r repeats, l long press, i500 ignores a second press within 500 ms ---- */
export const USUAL = "ls.100.10_a_b_x_0_start", EMPTY = "0_0_0_0_0_0";
export function read(text) {
    const f = String(text || EMPTY).split("_"), l = {};
    ACTIONS.forEach((k, i) => {
        const [id, ...o] = (f[i] || "0").split("."), c = !/^[A-Za-z0-9*-]{1,40}$/.test(id) || id === "0" ? null : id;
        if (k === "steer") l.steer = { id: c, speed: Math.max(40, Math.min(250, +o[0] || 100)), zone: Math.max(0, Math.min(50, o[1] === undefined ? 10 : +o[1] || 0)) };
        else l[k] = { id: c, on: k === "lantern" && o.includes("t") || k === "tap" && o.includes("r") || k === "pause" && o.includes("l"), ignore: Math.max(0, Math.min(1000, +(o.find(q => /^i\d+$/.test(q)) || "i0").slice(1))) };
    });
    return l;
}
export const write = l => ACTIONS.map(k => { const q = l[k]; if (!q.id) return "0"; if (k === "steer") return q.id === "auto" ? "auto" : `${q.id}.${q.speed}.${q.zone}`; return q.id + (q.on ? "." + { lantern: "t", tap: "r", pause: "l" }[k] : "") + (q.ignore ? ".i" + q.ignore : ""); }).join("_");
export const pairOf = id => id && id.includes("*") ? id.split("*") : null;
export const usedBy = (l, id) => ACTIONS.filter(k => l[k].id === id || (pairOf(l[k].id) || []).includes(id));

/* What a layout asks of the person who plays it. A direction of a stick belongs to its stick. */
export function asks(l) {
    const all = ACTIONS.flatMap(k => pairOf(l[k].id) || (l[k].id && l[k].id !== "auto" ? [l[k].id] : [])), stick = id => /^[lr]s(-|$)/.test(id), one = l.lantern.id && l.lantern.id === l.jump.id;
    return { sticks: new Set(all.filter(stick).map(i => i.slice(0, 2))).size, press: new Set(all.filter(i => !stick(i))).size, hold: !!l.lantern.id && !l.lantern.on, two: !!l.lantern.id && !l.lantern.on && !l.both.id && !one, fast: !!l.tap.id && !l.tap.on,
        missing: ACTIONS.filter(k => !l[k].id && k !== "both" && !((k === "jump" || k === "lantern") && l.both.id)) };
}
export const fits = (l, n) => { const a = asks(l); return !a.missing.length && a.sticks <= n.sticks && a.press <= n.press && !n.no.some(k => a[k]); };

/* ---- hands: what a person presses, turned into what the game gets ---- */
export class Hands {
    constructor(layout) { this.l = layout; this.down = new Map(); this.axis = 0; this.lit = false; this.pulse = -1; this.last = {}; this.mine = {}; this.beat = 0; this.fresh = { jumps: 0, taps: 0, pauses: 0, presses: 0 }; this.pushed = false; this.dirs = {}; }

    press(id, t) {
        if (this.down.has(id)) return; this.down.set(id, t); const l = this.l, f = this.fresh, by = usedBy(l, id); if (by.length) f.presses++;
        for (const k of by) {
            const q = l[k]; if (k === "steer") continue; if (q.ignore && t - (this.last[k] ?? -9) < q.ignore / 1000) continue;
            this.last[k] = t; this.mine[k] = t;
            if (k === "jump") f.jumps++; else if (k === "lantern") { if (q.on) this.lit = !this.lit; } else if (k === "tap") { f.taps++; this.beat = t + BEAT; } else if (k === "both") { f.jumps++; this.pulse = t + PULSE; } else if (!q.on) f.pauses++;
        }
    }
    release(id) { this.down.delete(id); for (const k of usedBy(this.l, id)) delete this.mine[k]; }

    /* A stick steers by its first number, and each of its four directions can also press something. */
    stick(s, x, y, t) {
        const st = this.l.steer;
        if (st.id === s) { const z = st.zone / 100, d = Math.abs(x); this.axis = d <= z ? 0 : Math.sign(x) * (d - z) / (1 - z); const p = Math.abs(this.axis) > (this.pushed ? 0.08 : 0.2); if (p && !this.pushed) this.fresh.presses++; this.pushed = p; }
        for (const [d, v] of [["up", y], ["down", -y], ["left", -x], ["right", x]]) { const id = `${s}-${d}`, on = v > (this.dirs[id] ? 0.4 : 0.6); if (on !== !!this.dirs[id]) { this.dirs[id] = on; on ? this.press(id, t) : this.release(id); } }
    }

    get hold() { let far = 0; for (const [id, t] of this.down) if (usedBy(this.l, id).some(k => k !== "steer")) far = Math.max(far, this.now - t); return far; }

    take(t) {
        this.now = t; const l = this.l, f = this.fresh, p = pairOf(l.steer.id), out = { ...f, auto: l.steer.id === "auto" }; this.fresh = { jumps: 0, taps: 0, pauses: 0, presses: 0 };
        out.steer = (p ? (this.down.has(p[1]) ? 1 : 0) - (this.down.has(p[0]) ? 1 : 0) : this.axis) * l.steer.speed / 100;
        if (l.tap.on && this.mine.tap !== undefined) while (this.beat <= t) { out.taps++; this.beat += BEAT; }
        if (l.pause.on && this.mine.pause !== undefined && t - this.mine.pause >= LONG) { out.pauses++; delete this.mine.pause; }
        out.lantern = (l.lantern.on ? this.lit : this.mine.lantern !== undefined) || t < this.pulse; out.hold = this.hold; return out;
    }
}

/* ---- the run. Nobody runs out of time: the light waits at a gap, in the dark, at the door and at the bell. ---- */
export class Run {
    constructor(way) { Object.assign(this, { way, s: 0, x: 0, t: 0, air: null, sink: 0, open: 0, lit: false, off: false, back: 0, paused: false, rested: false, rung: false, done: false, wait: null, hopped: -9 }); this.parts = ACTIONS.map(id => ({ id, time: 0, errors: 0, presses: 0, hold: 0 })); }

    get i() { const n = this.way.parts.findIndex(p => this.s < p.to); return n < 0 ? 5 : n; }
    get errors() { return this.parts.reduce((a, p) => a + p.errors, 0); }
    get up() { return this.air === null ? 0 : Math.sin(Math.PI * Math.min(1, this.air / HOP)); }

    /* act: steer -1 to 1 and more, lantern on or off, jumps, taps, pauses and presses since the last step, hold in seconds, auto. Gives back what happened. */
    step(dt, act) {
        if (this.done) return null; const w = this.way, here = this.parts[this.i]; let news = null;
        if (this.paused) { if (act.pauses) { this.paused = false; news = "on"; } return news; }
        this.t += dt; here.time += dt; here.presses += act.presses; here.hold = Math.max(here.hold, act.hold); const shone = this.lit; this.lit = act.lantern;
        if (act.pauses) { this.paused = true; if (this.rung && !this.rested) { this.rested = true; news = "rest"; } else { this.parts[5].errors++; news = "pause"; } return news; }
        const mid = w.middle(this.s), steering = here.id === "steer" && this.s > 0.8 && this.s < 15.4;
        if (act.auto || !steering) this.x += (mid - this.x) * Math.min(1, dt * (act.auto ? 14 : 5)); else this.x = Math.max(mid - 2.3, Math.min(mid + 2.3, this.x + act.steer * SIDE * dt));
        const out = steering && Math.abs(this.x - mid) > HALF; if (out && !this.off && this.s > this.back) { here.errors++; news = "off"; } if (!out && this.off) this.back = this.s + 0.3; this.off = out;
        if (this.sink > 0) { this.sink -= dt; this.wait = "gap"; return news; }
        const dark = inside(w.darks, this.s), was = this.wait; if (this.air === null && act.jumps) { this.air = 0; this.far = !dark || act.lantern || shone; news = "hop"; } this.wait = null;      // without light a hop goes up and not on
        if (this.air !== null) {
            this.air += dt; if (this.far) { let to = this.s + dt; if (this.open < TAPS && this.s < w.door) to = Math.min(to, w.door - 0.051); if (!this.rested && this.s <= w.stop) to = Math.min(to, w.stop - 0.001); this.s = Math.max(this.s, to); }
            if (act.taps && this.s > w.door - 0.5 && this.s < w.door && this.open < TAPS) this.open = Math.min(TAPS, this.open + act.taps); if (!this.rung && this.s >= w.bell) { this.rung = true; news = "ring"; }
            if (this.air < HOP) return news; this.air = null;
            const g = w.gaps.find(q => this.s > q && this.s < q + GAP); if (g !== undefined) { here.errors++; this.sink = SINK; this.s = g - 0.02; this.wait = "gap"; return "fall"; }
            return "land";
        }
        if (dark && !act.lantern) { this.wait = "dark"; if (this.shone) { this.shone = false; here.errors++; return "drop"; } return news || (was !== "dark" ? "dark" : null); }
        this.shone = dark && act.lantern;
        if (act.taps && this.s > w.door - 0.5 && this.s < w.door && this.open < TAPS) { this.open = Math.min(TAPS, this.open + act.taps); news = "tap"; }
        let to = this.s + dt * (out ? 0.35 : 1); const stop = (at, why) => { if (this.s < at && to >= at) { to = Math.min(to, at - 0.001); this.wait = why; if (was !== why) news ||= why; } };
        for (const g of w.gaps) stop(g - 0.01, "gap"); if (this.open < TAPS) stop(w.door - 0.05, "door"); if (!this.rested) stop(w.stop, "bell"); if (!this.rung && to >= w.bell) { this.rung = true; news = "ring"; }
        this.s = to; if (this.s >= w.end) { this.done = true; news = "goal"; } return news;
    }
}

/* ---- results: one row for each run. All numbers in a table have one decimal at most. ---- */
export const round = v => Math.round(v * 10) / 10;
export const result = run => ({ parts: run.parts.map(p => ({ time: round(p.time), errors: p.errors, presses: p.presses, hold: round(p.hold) })) });
export const total = r => ({ time: round(r.parts.reduce((a, p) => a + p.time, 0)), errors: r.parts.reduce((a, p) => a + p.errors, 0), presses: r.parts.reduce((a, p) => a + p.presses, 0), hold: Math.max(...r.parts.map(p => p.hold)) });
const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
/* The mean of several runs, for each part and in all. The longest hold is the longest one of any run. */
export function means(runs) {
    if (!runs.length) return null; const all = runs.map(total), m = (list, k) => k === "hold" ? Math.max(...list.map(q => q[k])) : mean(list.map(q => q[k]));
    const row = list => ({ time: m(list, "time"), errors: m(list, "errors"), presses: m(list, "presses"), hold: m(list, "hold") });
    return { all: row(all), parts: ACTIONS.map((_, i) => row(runs.map(r => r.parts[i]))) };
}
/* Runs as text for the address: six numbers in base 36 for each part, joined by dots. */
export const packRuns = runs => runs.map(r => r.parts.map(p => [Math.round(p.time * 10), p.errors, p.presses, Math.round(p.hold * 10)].map(v => v.toString(36)).join("-")).join(".")).join("_");
export const unpackRuns = text => String(text || "").split("_").filter(Boolean).map(r => ({ parts: r.split(".").map(p => { const [t, e, n, h] = p.split("-").map(v => parseInt(v, 36) || 0); return { time: t / 10, errors: e, presses: n, hold: h / 10 }; }) })).filter(r => r.parts.length === 6).slice(0, 9);

/* Weight times points, added up. rows: [{ weight, points: { A: 3 } }]. A layout without points in every row has no sum yet. */
export const score = (rows, name) => rows.length && rows.every(r => Number.isFinite(r.points[name])) ? rows.reduce((a, r) => a + r.weight * r.points[name], 0) : null;
export const most = rows => rows.reduce((a, r) => a + r.weight * 3, 0);

/* ---- a program that plays, with a delay between eye and hand and a hand that is never quite exact. It made the example
   runs below and proves that a layout gets to the goal. ---- */
export function autoplay(layout, word = "maple", seed = "one", { late = 0.22, shake = 0.06, slip = 0 } = {}) {
    const way = course(word), run = new Run(way), hands = new Hands(layout), r = stream("player " + seed), dt = 1 / 125, l = layout, todo = [], st = l.steer; let t = 0, free = 0, look = 0, aim = 0;
    const press = (id, at, long = 0.09) => todo.push([at, id, 1], [at + long, id, 0]), hit = (id, d = 0, long) => { if (id && t >= free) { const at = t + late + d + (r() - 0.5) * 2 * shake; press(id, at, long); free = at + (long || 0.09) + 0.12; } }, held = {};
    const hold = (id, on) => { if (id && !!held[id] !== on) { held[id] = on; todo.push([t + late, id, on ? 1 : 0]); } };
    for (let n = 0; n < 125 * 400 && !run.done; n++) {
        t += dt; const s = run.s, next = way.gaps.find(g => g > s), light = inside(way.darks, s + 0.5) || inside(way.darks, s), lamp = l.lantern;
        if (n % 12 === 0) { look = way.middle(Math.min(s + late, 16)) - run.x + (r() - 0.5) * shake * 4; aim = Math.abs(look) < 0.28 ? 0 : Math.max(-1, Math.min(1, look * 1.6)); }
        const p = pairOf(st.id); if (run.i === 0 || Math.abs(aim) > 0) { const v = run.i === 0 ? aim : 0; if (p) { hold(p[0], v < -0.3); hold(p[1], v > 0.3); } else if (st.id && st.id !== "auto" && n % 12 === 0) todo.push([t + late, st.id, null, v]); }
        const jump = l.both.id && light ? l.both.id : l.jump.id || l.both.id, same = jump === lamp.id && !lamp.on && light && run.lit;       // one control for both: let go and press again
        if (run.wait === "gap" && run.sink <= 0 && run.lit === light || next !== undefined && run.air === null && !run.paused && run.i !== 0 && next - s < 0.2 + late && next - s > 0.1 && (!light || run.lit)) { if (!same) hit(jump); else if (t >= free) { todo.push([t + late, jump, 0], [t + late + 0.12, jump, 1]); free = t + late + 0.9; } }
        if (light && !run.lit && !run.paused) { if (lamp.id && lamp.on) hit(lamp.id, 0.05); else if (lamp.id) hold(lamp.id, true); else if (run.wait === "dark") hit(l.both.id); } else if (!light && lamp.id && !lamp.on) hold(lamp.id, false);
        if (run.open < TAPS && s > way.door - 0.3 && s < way.door) l.tap.on ? hit(l.tap.id, 0, 1.6) : hit(l.tap.id, -late * 0.75); if (run.rung && !run.rested) hit(l.pause.id, 0.1, l.pause.on ? 1 : 0.1); if (run.paused) hit(l.pause.id, 0.6, l.pause.on ? 1 : 0.1);
        if (slip && r() < slip * dt) hit(l.jump.id);
        todo.sort((a, b) => a[0] - b[0]); while (todo.length && todo[0][0] <= t) { const [at, id, on, v] = todo.shift(); if (on === null) hands.stick(id, v, 0, at); else if (/^[lr]s-/.test(id)) { const d = id.slice(3), k = on ? 1 : 0; hands.stick(id.slice(0, 2), d === "left" ? -k : d === "right" ? k : 0, d === "up" ? k : d === "down" ? -k : 0, at); } else on ? hands.press(id, at) : hands.release(id); }
        run.step(dt, hands.take(t));
    }
    return run;
}

/* ---- the example of the lesson: three layouts for player 1, three runs each on the course "maple". The program above played
   them, with the seeds A22, A142, A113, B44, B122, B127, C9, C74 and C128. Nobody did, and the lab says so. ---- */
export const EXAMPLE = {
    need: 1, hand: { late: 0.27, shake: 0.14 }, seeds: { A: ["A22", "A142", "A113"], B: ["B44", "B122", "B127"], C: ["C9", "C74", "C128"] },
    layouts: { A: "ls.100.10_s1_s2_s1_0_start", B: "ls.130.0_s1_s2.t_s1.i600_0_s2.l", C: "ls.100.10_s1_s2.t_s1_0_s2.l" },
    runs: { A: "4g-0-q-0.3s-1-6-1.2s-0-1-2d.1u-0-c-1.42-1-6-3n.1e-0-1-1_4g-0-r-0.3c-0-5-1.2s-0-1-2d.1p-0-c-1.3z-1-6-3k.1e-0-1-1_4g-0-m-0.3c-0-5-1.2s-0-1-2d.1w-0-c-1.3m-0-5-37.1e-0-1-1", B: "4i-2-p-0.47-2-8-1.2s-0-1-1.3d-0-u-1.41-1-5-1.1e-0-1-a_4i-2-m-0.3c-0-5-1.2s-0-1-1.3d-0-u-1.4e-2-6-1.1e-0-1-a_4i-3-m-0.3c-0-5-1.2s-0-1-1.3k-0-x-1.3m-0-4-1.1e-0-1-a", C: "4g-0-m-0.3r-1-6-1.2s-0-1-1.1u-0-c-1.40-1-5-1.1e-0-1-a_4g-0-n-0.3c-0-5-1.2s-0-1-1.1s-0-c-1.41-1-5-1.1e-0-1-a_4g-0-o-0.3c-0-5-1.2s-0-1-1.1u-0-c-1.3m-0-4-1.1e-0-1-a" },
    rows: [["No long hold", 3, [0, 3, 3]], ["Few errors", 2, [3, 1, 3]], ["Quick", 1, [3, 2, 3]], ["Few presses", 1, [2, 1, 2]]],
};
