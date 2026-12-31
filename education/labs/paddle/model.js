/* One number, two jobs. A control makes a number from 0 to 100. In the game of 1958 the number is the angle of a hit, in the
   game of 1972 it is the place of a paddle. Both games stand here without a page, so Node plays them too, and a game comes
   out the same on a slow PC and on a fast one: time goes in steps of 1/120 of a second.

   A court is 100 long, and all lengths are in these units. The sizes, the speeds and the balls are ours. */

import { stream, bell } from "../lib/practice.js";

export const STEP = 1 / 120, TRIES = 20, LEAD = 1.2;                 // LEAD: seconds before the first ball, to get ready
export const NAMES = { knob: "Knob", buttons: "Two buttons", stick: "Stick" };
export const KINDS = Object.keys(NAMES), GAMES = ["1958", "1972"];
export const WHOLE = { buttons: 3, stick: 2 };                       // seconds from 0 to 100, the stick when it leans all the way
export const clip = v => Math.max(0, Math.min(100, v));

/* ── 1972: seen from above, the number is the place of the paddle ── */

export const FIELD = { x: 6, y: 50, paddle: 90, half: 9, ball: 2, air: 1.5, rest: .3 };  // air: seconds from the machine to the paddle
export const REACH = FIELD.half + FIELD.ball;                        // a ball this far from the middle of the paddle is still met
export const meets = (n, place) => Math.abs(n - place) <= REACH;
/* How far the paddle gets while one ball flies. A knob has no speed. */
export const range = (control, whole = WHOLE[control]) => control === "knob" ? 100 : Math.min(100, 100 * FIELD.air / whole);

/* ── 1958: seen from the side, the number is the angle of the hit ── */

export const COURT = { x: 4, y: 8, net: 50, high: 12, ball: 1.4, fall: 80, hit: 70, up: .8, on: .92, rest: .3, wait: .5 };
export const angle = n => n - 25;                                    // degrees: 0 is 25 down, 25 is level, 100 is 75 up
const RAD = Math.PI / 180, at = (p, t) => [p.x + p.vx * t, p.y + p.vy * t - COURT.fall * t * t / 2];

/* The way of a served ball: to the place where it lands, then bounce by bounce to the end of the court. */
export function serve({ land, air }) {
    const { x, y, ball, fall, up, on } = COURT, way = [];
    let p = { from: 0, x, y, vx: (land - x) / air, vy: fall * air / 2 - (y - ball) / air }, lasts = air;
    for (;;) {
        const out = (100 - p.x) / p.vx;
        if (out <= lasts) { way.push({ ...p, lasts: out }); break; }
        way.push({ ...p, lasts });
        p = { from: p.from + lasts, x: p.x + p.vx * lasts, y: ball, vx: p.vx * on, vy: (fall * lasts - p.vy) * up }; lasts = 2 * p.vy / fall;
    }
    const last = way.at(-1);
    return { way, net: (COURT.net - x) / way[0].vx, bounce: air, out: last.from + last.lasts };
}
export function where(s, t) { t = Math.max(0, Math.min(t, s.out)); const p = s.way.findLast(q => q.from <= t); return at(p, t - p.from); }

/* What becomes of a hit: "in" the court on the other side, into the "net", too "long", or down on its "own" side. */
export function answer(x, y, n) {
    const a = angle(n) * RAD, p = { x, y, vx: -COURT.hit * Math.cos(a), vy: COURT.hit * Math.sin(a) };
    const net = (COURT.net - x) / p.vx, land = (p.vy + Math.sqrt(p.vy ** 2 + 2 * COURT.fall * Math.max(0, y - COURT.ball))) / COURT.fall;
    if (land < net) return { ...p, end: "own", lasts: land };
    if (at(p, net)[1] < COURT.high + COURT.ball) return { ...p, end: "net", lasts: net };
    return { ...p, end: x + p.vx * land < 0 ? "long" : "in", lasts: land };
}
export const along = (a, t) => at(a, Math.min(t, a.lasts));
/* All numbers that bring a hit from this place into the other court. */
export const good = (x, y) => Array.from({ length: 101 }, (_, n) => n).filter(n => answer(x, y, n).end === "in");

/* ── The balls ── */

/* A machine sends the balls: 20 for a test, always the same ones in the same order, and 20 others for practice. */
function balls(word) {
    const a = stream(word + " 1972"), b = stream(word + " 1958"), serves = [];
    while (serves.length < TRIES) { const s = serve({ land: 60 + 28 * b(), air: 1.25 + .5 * b() }); if (where(s, s.net)[1] > COURT.high + 4) serves.push(s); }
    return { places: Array.from({ length: TRIES }, () => Math.round(6 + 88 * a())), serves };
}
export const TEST = balls("paddle"), WARM = balls("practice");

/* ── A run of balls ── */

/* `hand` is what the player does: `knob` is a number or null, `way` is 1 or -1 while a button is held, `lean` goes from -1 to 1,
   and `hit` is true for one step. Every step moves the number first and then the ball. */
export class Run {
    constructor(game, control, { whole = WHOLE[control], set = TEST, tries = TRIES, n = 50, lead = 0 } = {}) {
        Object.assign(this, { game: String(game), control, whole, set, tries, n, ball: 0, results: [], over: false });
        this.hand = { knob: null, way: 0, lean: 0, hit: false }; this.#serve(); this.t = -lead;
    }

    /* n0 is the number at the moment when a ball starts. */
    #serve() { this.t = 0; this.met = null; this.n0 = this.n; this.s = this.set.serves[this.ball % TRIES]; this.place = this.set.places[this.ball % TRIES]; }

    /* The ball is on this side of the net and may be hit. */
    get open() { return this.game === "1958" && !this.met && this.t > this.s.net && this.t < this.s.out; }
    get hits() { return this.results.filter(Boolean).length; }

    move(dt) {
        const h = this.hand;
        if (this.control === "knob") { if (h.knob !== null) this.n = clip(h.knob); } else this.n = clip(this.n + (this.control === "buttons" ? h.way : h.lean) * 100 / this.whole * dt);
    }

    step(dt = STEP) {
        if (this.over) return;
        this.move(dt); this.t += dt; this.#look(); this.hand.hit = false;
        if (this.met && this.t >= this.met.until) this.next();
    }

    #look() {
        if (this.met) return;
        if (this.game === "1972") { if (this.t >= FIELD.air - 1e-9) this.#end(meets(this.n, this.place) ? "in" : "past", FIELD.air, FIELD.rest); }
        else if (this.hand.hit && this.open) { const a = answer(...where(this.s, this.t), this.n); this.#end(a.end, this.t, a.lasts + COURT.rest, a); }
        else if (this.t >= this.s.out) this.#end("wait", this.s.out, COURT.wait);
    }

    #end(end, from, more, way = null) { this.met = { end, good: end === "in", from, until: from + more, way, n: this.n }; this.results.push(this.met.good); }

    /* One ball at a time: no time goes by, and the ball is judged at once. t is the moment of the hit in the game of 1958. */
    judge(t = FIELD.air) { this.t = t; this.hand.hit = true; this.#look(); this.hand.hit = false; return this.met; }
    next() { this.ball++; if (this.results.length >= this.tries) this.over = true; else this.#serve(); }

    /* The place of the ball now. */
    get at() {
        if (this.game === "1972") {
            const k = Math.max(0, this.t) / FIELD.air, back = this.met?.good ? 2 - k : k;
            return [FIELD.x + (FIELD.paddle - FIELD.x) * back, FIELD.y + (this.place - FIELD.y) * back];
        }
        return this.met?.way ? along(this.met.way, this.t - this.met.from) : where(this.s, this.t);
    }
}

/* ── The practice player ── */

/* A small program that plays. It needs a third of a second to see where a ball goes, and its hand is not quite steady. It is the
   same hand with every control, and it plays the same way every time. The hand is an ordinary one: 300 others get about the
   same hits. */
const HAND = "hand 268";
export class Player {
    constructor(run, word = HAND) { this.run = run; this.r = stream(`${word} ${run.game} ${run.control}`); this.ball = -1; }

    #plan() {
        const { run, r } = this, see = .35 + .05 * bell(r), eye = bell(r), hand = bell(r), late = bell(r), early = bell(r);
        this.ball = run.ball; this.from = run.n; this.see = see; this.at = Infinity;
        if (run.game === "1972") this.aim = clip(run.place + 4 * eye + 4.5 * hand);
        else {
            const s = run.s; this.at = s.bounce + (s.out - s.bounce) * (.05 + .8 * r()) + .07 * early;
            const g = good(...where(s, this.at)); this.aim = clip((g.length ? g[g.length >> 1] : 70) + 12 * eye + 12 * hand);
        }
        const far = Math.abs(this.aim - this.from), lean = far > 20 ? 1 : .5;
        this.lean = lean; this.hold = far * run.whole / 100 / lean + (run.control === "stick" ? .1 : .06) * late;     // it lets go a little early or late
    }

    step() {
        const { run } = this;
        if (run.over) return;
        if (run.ball !== this.ball) this.#plan();
        const h = run.hand, t = run.t - this.see, on = t > 0 && !run.met;
        if (run.control === "knob") { const k = Math.max(0, Math.min(1, t / .35)); h.knob = this.from + (this.aim - this.from) * (1 - Math.cos(Math.PI * k)) / 2; }
        else { const way = on && t < this.hold && Math.abs(this.aim - this.from) > 1.5 ? Math.sign(this.aim - this.from) : 0; h.way = way; h.lean = way * this.lean; }
        h.hit = run.t >= this.at && !run.met;
    }
}

/* A whole test of the practice player at once: for each ball, true when it was a hit. */
export function practice(game, control, whole) {
    const run = new Run(game, control, { whole }), p = new Player(run);
    while (!run.over) { p.step(); run.step(); }
    return run.results;
}
