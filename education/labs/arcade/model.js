/* The arcade's three games, without any page. Two players share a wall of 9 x 5 lamps for 60 seconds and win together.
   A step takes what the ten switches say right now, so a controller, a key, a finger and a program play in the same way.

     const s = start("lamps", "K7P 1");
     step(s, 0.016, [{ left: true }, { a: true }]);      // seconds, then player 1's and player 2's closed switches
     s.lit; s.left; s.news                                // lamps so far, seconds left, what just happened */

import { stream } from "../lib/practice.js";

export const W = 9, H = 5, SECONDS = 60, WALL = 4;
export const GAMES = [["lamps", "Lamplighters"], ["one", "One Light"], ["pass", "Pass It On"]];
export const RULES = {
    lamps: ["Go to a lamp with your sign and press A.", "When all six are lit, one lamp shows both signs. You both go there and both press A."],
    one: ["The two of you move one light. One of you moves it left and right, the other up and down.", "Press A on a lamp. When the screen says \u201cTrade\u201d, you trade."],
    pass: ["One of you goes to the spark and presses A to take it.", "Meet at the wall, in the same row. Press A to hand it over. The other one takes it to the lamp and presses A."],
};
/* What shows that a pair has understood its game: the lamp that needed both, the second lamp, the second delivery. */
export const KNOWN = { lamps: 7, one: 2, pass: 2 };
export const SWITCHES = ["up", "down", "left", "right", "a"];
const WAYS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, WAIT = 0.26, AGAIN = 0.11, BOTH = 0.9;

export function start(game, word = "practice") {
    const s = { game, any: stream(`${game} ${word}`), left: SECONDS, lit: 0, vain: [0, 0], half: 0, giver: 0, held: null, wants: [], glow: [], news: [], old: [{}, {}], hold: [{}, {}], armed: [-9, -9], t: 0, over: false };
    s.men = game === "one" ? [{ x: 4, y: 2 }] : game === "pass" ? [{ x: 1, y: 2 }, { x: 7, y: 2 }] : [{ x: 2, y: 2 }, { x: 6, y: 2 }];
    fresh(s); return s;
}
/* In One Light both players have the same marker. */
export const man = (s, p) => s.men[s.game === "one" ? 0 : p];
const at = (a, b) => a.x === b.x && a.y === b.y, far = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/* A free place, at least two steps from everything that is there. */
function place(s, from = 0, to = W - 1) {
    for (let n = 0; ; n++) {
        const q = { x: from + Math.floor(s.any() * (to - from + 1)), y: Math.floor(s.any() * H) };
        if (n > 60 || ![...s.wants, ...s.men].some(r => far(q, r) < 2)) return q;
    }
}
const want = (s, who, from, to) => s.wants.push({ ...place(s, from, to), who });
function fresh(s) {
    if (s.game === "lamps") { if (s.wants.length) return; if (s.lit % 7 === 6) want(s, 2, 2, W - 3); else for (let i = 0; i < 6; i++) want(s, i % 2); }
    else if (s.game === "one") while (s.wants.length < 3) want(s, 2);
    else if (!s.wants.length) { const g = s.giver, side = p => p ? [WALL + 1, W - 1] : [0, WALL - 1]; want(s, g, ...side(g)); s.wants[0].spark = true; want(s, 1 - g, ...side(1 - g)); s.held = null; }
}
function light(s, w) { s.wants.splice(s.wants.indexOf(w), 1); s.lit++; s.glow.push({ x: w.x, y: w.y, t: s.t }); s.news.push({ what: "lamp", x: w.x, y: w.y, who: w.who }); fresh(s); }

/* Who moves the light in which way: player 1 left and right in the first half, player 2 in the second. */
export const across = s => s.half ? 1 : 0;
function move(s, p, way) {
    const m = man(s, p), [dx, dy] = WAYS[way], x = m.x + dx, y = m.y + dy;
    if (s.game === "one" && (dx !== 0) !== (across(s) === p)) return false;
    if (x < 0 || y < 0 || x >= W || y >= H || s.game === "pass" && x === WALL) return false;
    m.x = x; m.y = y; return true;
}
/* The row in which the two stand at the wall, face to face. */
export const meet = s => s.men[0].x === WALL - 1 && s.men[1]?.x === WALL + 1 && s.men[0].y === s.men[1].y;
function press(s, p) {
    const m = man(s, p), here = s.wants.find(w => at(w, m));
    if (s.game === "pass") {
        if (here?.spark && p === s.giver && s.held === null) { s.held = p; s.wants.splice(s.wants.indexOf(here), 1); s.news.push({ what: "take", p }); return true; }
        if (s.held === s.giver && p === s.giver && meet(s)) { s.held = 1 - p; s.news.push({ what: "hand", p }); return true; }
        if (s.held === p && p !== s.giver && here) { s.giver = p; light(s, here); return true; }
        return false;
    }
    if (!here || here.who !== 2 && here.who !== p) return false;
    if (s.game === "one" || here.who === p) { light(s, here); return true; }
    s.armed[p] = s.t; here.half = p; if (s.t - s.armed[1 - p] < BOTH && at(man(s, 1 - p), m)) light(s, here); return true;
}

/* dt in seconds. keys: for each player the switches that are closed. */
export function step(s, dt, keys) {
    s.news = []; if (s.over) return s;
    s.t += dt; s.left = Math.max(0, SECONDS - s.t);
    if (s.game === "one" && !s.half && s.t >= SECONDS / 2) { s.half = 1; s.news.push({ what: "trade" }); }
    for (const p of [0, 1]) {
        const now = keys[p] || {}, old = s.old[p], hold = s.hold[p];
        for (const w in WAYS) {
            if (!now[w]) { hold[w] = null; continue; }
            if (!old[w]) { hold[w] = WAIT; if (!move(s, p, w)) { s.vain[p]++; s.news.push({ what: "vain", p, w }); } else s.news.push({ what: "move", p }); }
            else if (hold[w] !== null && (hold[w] -= dt) <= 0) { hold[w] += AGAIN; move(s, p, w); }
        }
        if (now.a && !old.a && !press(s, p)) { s.vain[p]++; s.news.push({ what: "vain", p, w: "a" }); }
        s.old[p] = Object.fromEntries(SWITCHES.map(k => [k, !!now[k]]));
    }
    s.glow = s.glow.filter(g => s.t - g.t < 0.7);
    if (s.t >= SECONDS) { s.over = true; s.news.push({ what: "end" }); }
    return s;
}

/* The computer as a partner: the next switch that player p would close, or null. It reads the wall as a person does. */
export function helper(s, p) {
    const m = man(s, p), go = (q, only = "") => q.x !== m.x && only !== "y" ? (q.x > m.x ? "right" : "left") : q.y !== m.y && only !== "x" ? (q.y > m.y ? "down" : "up") : null;
    const near = list => list.reduce((a, b) => !a || far(b, m) < far(a, m) ? b : a, null);
    if (s.game === "lamps") { const w = near(s.wants.filter(q => q.who === p)) || s.wants.find(q => q.who === 2); return w ? go(w) || "a" : null; }
    if (s.game === "one") {
        const x = across(s) === p, k = x ? "y" : "x", w = s.wants.reduce((a, b) => !a || Math.abs(b[k] - m[k]) * 9 + far(b, m) < Math.abs(a[k] - m[k]) * 9 + far(a, m) ? b : a, null);
        return go(w, x ? "x" : "y") || (at(w, m) ? "a" : null);
    }
    const mine = s.wants.find(w => w.who === p), other = s.men[1 - p], edge = p ? WALL + 1 : WALL - 1;
    if (p === s.giver) return s.held === p ? go({ x: edge, y: m.y }) || (meet(s) ? "a" : null) : mine ? go(mine) || "a" : null;
    if (s.held === p) return go(mine) || "a";
    return go({ x: edge, y: s.held === null ? s.wants.find(w => w.spark)?.y ?? other.y : other.y });
}

/* Counts what the switches of a panel do. put("1 Up", true, 1234.5) says that a switch is closed at that time in milliseconds.
   gap is the shortest time from one press to the next, held the shortest time that the switch was closed. */
export class Tally {
    constructor() { this.of = {}; this.all = 0; }
    at(name) { return this.of[name] ||= { n: 0, on: false, t: null, gap: null, held: null }; }
    put(name, on, t) {
        const q = this.at(name); if (on === q.on) return false; q.on = on;
        if (on) { q.n++; this.all++; if (q.t !== null) q.gap = Math.min(q.gap ?? Infinity, t - q.t); q.t = t; } else if (q.t !== null) q.held = Math.min(q.held ?? Infinity, t - q.t);
        return true;
    }
    /* A switch that is closed right now stays closed, so it counts again only after it was open. */
    zero() { this.all = 0; for (const q of Object.values(this.of)) Object.assign(q, { n: 0, t: null, gap: null, held: null }); }
}
