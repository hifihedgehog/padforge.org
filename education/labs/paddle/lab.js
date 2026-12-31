/* The paddle lab: one number, two jobs. In the game of 1958 the number is the angle of a hit, in the game of 1972 it is the
   place of a paddle. A knob, two buttons or a stick makes the number. A machine sends the same 20 balls in every test, and the
   lab counts the hits. A practice player tests too, for a class without devices. */

import { Controls } from "../lib/input.js";
import { calm, colors, onLook } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, tasks, top, say } from "../lib/ui.js";
import { STEP, TRIES, LEAD, NAMES, KINDS, GAMES, WHOLE, FIELD, COURT, TEST, WARM, Run, Player, practice, answer, angle, where, along, range, clip } from "./model.js";

const controls = new Controls();
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), SVG = "http://www.w3.org/2000/svg", one = (v, list, or) => list.includes(v) ? v : or;
const svg = (view, css, root, inner) => { const s = document.createElementNS(SVG, "svg"); s.setAttribute("viewBox", view); s.setAttribute("class", css); s.innerHTML = inner; root.append(s); return s; };

/* ---- what the address says, and what the page remembers while it is open ---- */

let game = one(setup.do, GAMES, "1958"), kind = one(setup.with, KINDS, "knob"), time = one(setup.time, ["normal", "slow", "one"], calm() ? "one" : "normal"), who = setup.who === "practice" ? "practice" : "you", arrow = setup.arrow !== "0";
const whole = { ...WHOLE }, book = { you: {}, practice: {} }, count = { 1958: 0, 1972: 0, far: false };       // book: the hits of every finished test
if (kind !== "knob" && +setup.whole >= .4 && +setup.whole <= 4) whole[kind] = +setup.whole;
let run, player = null, mode = "idle", moment = 60, tries = [], tried = null, rush = 1;     // mode: idle, warm (practice balls) or test. tries: the ways of one ball that is hit more than once, tried: the last number and moment. rush: a play lets the clock run faster
const running = () => mode !== "idle" && time !== "one", single = () => mode !== "idle" && time === "one", fresh = () => begin(time === "one" && who === "you" ? "test" : "idle");     // one ball at a time waits at once
const hitAt = () => run.s.net + (run.s.out - run.s.net) * moment / 100;                  // the moment of a hit when one ball waits
const deg = n => { const a = Math.round(angle(n)); return a ? `${Math.abs(a)}° ${a > 0 ? "up" : "down"}` : "level"; };

/* ---- the stage ---- */

const word = el("div", "word", stage), said = el("span", "", word), tally = el("span", "paddle-tally", word), box = el("div", "paddle-field", stage), sheet = el("div", "paddle-sheet", stage);
const tell = (text, tone = "") => { if (said.textContent !== text) said.textContent = text; word.className = "word " + tone; };
const canvas = el("canvas", "", box), g = canvas.getContext("2d"); canvas.setAttribute("aria-hidden", "true");
let w = 0, h = 0;
// The library's canvas draws one picture after it is asked. A ball that somebody wants to hit can't wait for that.
const paint = () => { if (!w || !h || !run) return; const k = devicePixelRatio || 1; g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h); (game === "1972" ? above : side)(colors()); };
new ResizeObserver(() => { const b = box.getBoundingClientRect(), k = devicePixelRatio || 1; w = b.width; h = b.height; canvas.width = Math.round(w * k); canvas.height = Math.round(h * k); paint(); }).observe(box);
onLook(paint);

const disc = (x, y, r, fill, ring, wide = 2) => { g.beginPath(); g.arc(x, y, r, 0, 7); if (fill) { g.fillStyle = fill; g.fill(); } if (ring) { g.strokeStyle = ring; g.lineWidth = wide; g.stroke(); } };
const path = (points, color, wide, dash = []) => { g.beginPath(); points.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.strokeStyle = color; g.lineWidth = wide; g.lineCap = g.lineJoin = "round"; g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
const label = (text, x, y, color, size = 14, align = "center", weight = 600) => { g.font = `${weight} ${size}px "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif`; g.fillStyle = color; g.textAlign = align; g.textBaseline = "middle"; g.fillText(text, x, y); };
const plate = (x, y, wide, high, r, fill, ring) => { g.beginPath(); g.roundRect(x, y, wide, high, r); if (fill) { g.fillStyle = fill; g.fill(); } if (ring) { g.strokeStyle = ring; g.lineWidth = 1.5; g.stroke(); } };
const mine = c => who === "practice" ? c.cold : c.ember;                                 // the practice player's things are blue
function pointer(x, y, dx, dy, color) { path([[x, y], [x + dx * .8, y + dy * .8]], color, 5); const a = Math.atan2(dy, dx), s = 15, tip = [x + dx, y + dy]; g.beginPath(); g.moveTo(...tip); for (const t of [2.6, -2.6]) g.lineTo(tip[0] + s * Math.cos(a + t), tip[1] + s * Math.sin(a + t)); g.closePath(); g.fillStyle = color; g.fill(); }

/* 1958, seen from the side. */
function side(c) {
    const k = Math.min((w - 24) / 102, (h - 34) / 48), x0 = (w - 100 * k) / 2, ground = Math.min(h - 32, h / 2 + 24 * k), X = v => x0 + v * k, Y = v => ground - v * k, r = Math.max(6, COURT.ball * k), far = Math.max(13, Math.min(20, w / 45));
    const live = run.open || single() && !(run.met && !changed()), P = p => [X(p[0]), Y(p[1])];
    plate(X(0), ground, 50 * k, 5, 2, c.line2); plate(X(50), ground, 50 * k, 5, 2, live ? mine(c) : c.line2);
    label("The other side", X(25), ground + 20, c.text3, far); label("Your side", X(75), ground + 20, live ? c.text : c.text3, far);
    // The net, and the machine that sends the balls.
    for (let i = 1; i < 5; i++) path([[X(50) - 3, Y(COURT.high * i / 5)], [X(50) + 3, Y(COURT.high * i / 5)]], c.axis, 1);
    path([[X(50), ground], [X(50), Y(COURT.high)]], c.axis, 2); path([[X(50) - 6, Y(COURT.high)], [X(50) + 6, Y(COURT.high)]], c.text2, 3);
    g.save(); g.translate(X(COURT.x), Y(COURT.y)); g.rotate(-1.05); plate(-7 * k, -1.5 * k, 7.6 * k, 3 * k, .4 * k, c.line, c.axis); plate(-.6 * k, -1.9 * k, 1.4 * k, 3.8 * k, .4 * k, c.axis); g.restore(); plate(X(COURT.x) - 4 * k, Y(3.4), 7 * k, 3.4 * k, [1.6 * k, 1.6 * k, 0, 0], c.line, c.axis);
    const end = m => { const [x, y] = m.way ? along(m.way, 99) : where(run.s, run.s.out), names = { in: "in", net: "net", long: "too far", own: "your side", wait: "no hit" }; return [clip(x), y, names[m.end]]; };
    if (mode === "idle") { const p = [X(82), Y(14)]; aim(p); disc(...p, r, c.text); return; }
    const t = single() && !run.met ? hitAt() : run.t, m = run.met;
    if (single()) {                                                                       // the whole way over your side, and every hit of this ball
        path(Array.from({ length: 41 }, (_, i) => P(where(run.s, run.s.net + (run.s.out - run.s.net) * i / 40))), c.axis, 2, [1, 7]);
        tries.forEach((a, i) => { const last = i === tries.length - 1 && !changed(); path(Array.from({ length: 31 }, (_, j) => P(along(a, a.lasts * j / 30))), last ? a.end === "in" ? c.good : c.emberText : c.text3, last ? 3 : 1.5); const [x, y] = along(a, 99); disc(X(clip(x)), Y(y), last ? r : 4, last ? a.end === "in" ? c.good : c.emberText : c.text3); if (last) label(end({ way: a, end: a.end })[2], X(clip(x)) + (x < 12 ? 15 : 0), Y(y) - (x < 12 ? 9 : 21), a.end === "in" ? c.good : c.emberText, far, x < 12 ? "left" : "center"); });
        const p = P(where(run.s, hitAt())); if (!run.met || changed()) aim(p); disc(...p, r, run.met && !changed() ? c.text3 : c.text); if (!run.met || changed()) disc(...p, r + 5, null, mine(c)); return;
    }
    if (!calm()) for (let i = 9; i; i--) { const b = t - i * .035; if (b > 0) { const q = m?.way && b >= m.from ? along(m.way, b - m.from) : where(run.s, Math.min(b, m?.way ? m.from : b)); g.globalAlpha = .34 * (1 - i / 10); disc(...P(q), r * (1 - i * .06), c.text); g.globalAlpha = 1; } }
    const p = P(run.at); if (run.open) { aim(p); disc(...p, r + 5, null, mine(c)); }
    disc(...p, r, c.text);
    if (m && t - m.from >= (m.way?.lasts ?? 0)) { const [x, y, name] = end(m), ok = m.good ? c.good : c.emberText; disc(X(x), Y(y), r + 6, null, ok, 3); label(name, X(x) + (x < 12 ? 20 : x > 94 ? -18 : 0), Y(y) - (x < 12 || x > 94 ? 9 : 25), ok, far, x < 12 ? "left" : x > 94 ? "right" : "center"); }
    function aim(q) { if (!arrow) return; const a = angle(run.n) * Math.PI / 180, l = Math.max(48, 12 * k); pointer(q[0] - r * 1.6 * Math.cos(a), q[1] - r * 1.6 * Math.sin(a), -l * Math.cos(a), -l * Math.sin(a), mine(c)); }
}

/* 1972, seen from above. */
function above(c) {
    const e = 10, k = (h - 2 * e) / (100 + 2 * FIELD.half + 6), m0 = Math.max(26, 11 * k), far = Math.max(13, Math.min(20, w / 45)), x0 = e + 10 + m0, x1 = w - e - 45 - 2.6 * far, X = v => x0 + (v - FIELD.x) / (FIELD.paddle - FIELD.x) * (x1 - x0), Y = v => h / 2 - (v - 50) * k, r = Math.max(6, FIELD.ball * k), px = x1 + r + 5, right = w - e;
    plate(e, e, w - 2 * e, h - 2 * e, 16, null, c.line2);
    for (const v of [0, 50, 100]) { path([[right - 11, Y(v)], [right - 3, Y(v)]], c.axis, 1.5); label(String(v), right - 15, Y(v), c.text3, far * .92, "right"); }
    plate(e + 8, Y(50) - .62 * m0, m0, 1.24 * m0, 7, c.line, c.axis); disc(x0, Y(50), r + 4, c.ground, c.axis, 1.5);
    const from = [x0, Y(50)], to = [x1, Y(run.place)], m = run.met, on = mode !== "idle";
    if (single()) {                                                                       // where this ball goes, and how far the paddle gets meanwhile
        path([from, to], c.axis, 2, [1, 7]); disc(...to, r, null, c.axis, 2);
        if (kind !== "knob") { const l = range(kind, run.whole), a = Y(clip(run.n0 + l)), b = Y(clip(run.n0 - l)), q = px + 17; path([[q, a], [q, b]], c.cold, 4); path([[q - 6, a], [q + 6, a]], c.cold, 4); path([[q - 6, b], [q + 6, b]], c.cold, 4); }
    }
    plate(px - 5, Y(run.n + FIELD.half), 10, 2 * FIELD.half * k, 5, mine(c));
    if (!on) return;
    const [bx, by] = single() && !m ? [FIELD.x, FIELD.y] : single() ? [FIELD.paddle, run.place] : run.at, ball = [X(bx), Y(by)];
    if (m && !m.good) { const s = Math.sign(run.place - m.n), a = [px, Y(m.n + s * FIELD.half)]; path([a, [px, Y(run.place)]], c.emberText, 2.5, [2, 6]); label(String(Math.round(Math.abs(run.place - m.n))), px - 14, (Y(m.n) + Y(run.place)) / 2, c.emberText, far + 3, "right", 700); }
    if (!calm() && !single()) for (let i = 7; i; i--) { const q = Math.max(0, run.t - i * .03) / FIELD.air, back = m?.good && q > 1 ? 2 - q : q; g.globalAlpha = .3 * (1 - i / 8); disc(X(FIELD.x + (FIELD.paddle - FIELD.x) * back), Y(50 + (run.place - 50) * back), r * (1 - i * .07), c.text); g.globalAlpha = 1; }
    if (ball[0] < right - r) disc(...ball, r, c.text);
    if (m?.good) disc(x1, Y(run.place), r + 8, null, c.good, 3);
}

/* ---- the hand ---- */

const games = choice(hand, "Game", [["1958", "1958: angle"], ["1972", "1972: place"]], game, v => { game = v; keep({ do: v }); fresh(); });
games.root.classList.add("paddle-games");
const kinds = choice(hand, "Control", KINDS.map(k => [k, NAMES[k]]), kind, v => { kind = v; keep({ with: v === "knob" ? null : v, whole: v === "knob" || whole[v] === WHOLE[v] ? null : whole[v] }); letGo(); fresh(); });
const row = el("div", "paddle-row", hand), test = button(row, "", () => mode === "idle" || single() ? begin("test") : begin("idle"), "ember"), warm = button(row, "Practice", () => begin("warm"));
const panel = el("div", "panel paddle-box", hand), control = el("div", "paddle-control", panel), beside = el("div", "paddle-side", panel);
const number = stat(beside, "Number", { digits: 0, tone: "live" }), job = stat(beside, "", { digits: 0 }), go = button(beside, "Hit", () => { }, "paddle-hit");
const times = choice(hand, "Time", [["normal", "Normal"], ["slow", "Slow"], ["one", "One at a time"]], time, v => { time = v; keep({ time: v === "normal" ? null : v }); fresh(); });
const extra = el("div", "paddle-extra", hand), when = slider(extra, "Moment of the hit", { min: 0, max: 100, step: 1, value: moment, digits: 0, slim: true }, v => { moment = v; limit(); show(); paint(); });
const speed = slider(extra, "From 0 to 100", { min: .4, max: 4, step: .1, value: whole.buttons, digits: 1, unit: "s", slim: true }, v => { whole[kind] = v; keep({ whole: v === WHOLE[kind] ? null : v }); fresh(); });
const none = el("p", "quiet", extra, "A knob has no speed. It is where your hand puts it."), arrows = toggle(extra, "Show the arrow", arrow, v => { arrow = v; keep({ arrow: v ? null : "0" }); show(); paint(); });

/* The knob turns from 0 at the lower left to 100 at the lower right, 270 degrees. */
const DIR = n => n * 2.7 - 135, ticks = Array.from({ length: 11 }, (_, i) => `<path class="${i % 5 ? "" : "long"}" d="M0-${i % 5 ? 75 : 71}V-81" transform="rotate(${DIR(i * 10)})"/>`).join("");
const numbers = [0, 50, 100].map(n => { const a = DIR(n) * Math.PI / 180; return `<text x="${(93 * Math.sin(a)).toFixed(1)}" y="${(-92 * Math.cos(a) + (n === 50 ? 5 : 8)).toFixed(1)}">${n}</text>`; }).join("");
const knob = svg("-104 -104 208 190", "paddle-knob", control, `${ticks}${numbers}<g class="cap"><circle r="63"/><circle class="grip" r="59"/><circle class="top" r="50"/><path class="mark" d="M0-30V-55"/></g>`), cap = $(".cap", knob);
Object.entries({ role: "slider", tabindex: 0, "aria-label": "Knob", "aria-valuemin": 0, "aria-valuemax": 100 }).forEach(([k, v]) => knob.setAttribute(k, v));
const pair = el("div", "paddle-pair", control), ups = [["up", "Up", "M0 9 11-7 22 9"], ["down", "Down", "M0-7 11 9 22-7"]].map(([k, name, d]) => { const b = button(pair, "", e => { if (!e.detail) nudge(k === "up" ? 5 : -5); }, "paddle-press"); b.innerHTML = `<svg viewBox="-3 -11 28 24" aria-hidden="true"><path d="${d}"/></svg><span>${name}</span>`; b.dataset.way = k; return b; });
const stick = svg("-104 -104 208 208", "paddle-stick", control, `<circle class="well" r="72"/><path class="slot" d="M0-46V46"/><path class="tip" d="M-10-84 0-95 10-84M-10 84 0 95 10 84"/><g class="top"><circle r="38"/><circle class="dish" r="25"/></g>`), ball = $(".top", stick); stick.setAttribute("aria-hidden", "true");

/* What a hand does here goes the same way as a real controller: a turn of the knob is the direction of a stick at its rim. */
const play = s => { if (!player) controls.play(s); }, letGo = () => { if (controls.source.kind === "screen") controls.play({ lx: 0, ly: 0, buttons: { up: 0, down: 0 } }); };     // a real controller stays in charge
const turnTo = n => { const a = DIR(clip(n)) * Math.PI / 180; play({ lx: 0, ly: 0 }); play({ lx: Math.sin(a), ly: Math.cos(a) }); play({ lx: 0, ly: 0 }); };
const nudge = by => { if (player) return; if (kind === "knob") return turnTo(Math.round(run.n) + by); run.n = clip(run.n + by); limit(); show(); paint(); };
function drag(root, move, end) {
    const at = e => { const b = root.getBoundingClientRect(); move(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height * (root === knob ? 104 / 190 : .5), b.width / 208); };
    root.addEventListener("pointerdown", e => { if (e.button) return; e.preventDefault(); root.setPointerCapture(e.pointerId); root.classList.add("held"); at(e); }); root.addEventListener("pointermove", e => { if (root.hasPointerCapture(e.pointerId)) at(e); });
    for (const t of ["pointerup", "pointercancel"]) root.addEventListener(t, () => { root.classList.remove("held"); end(); });
}
drag(knob, (x, y) => { const l = Math.hypot(x, y); if (l > 6) play({ lx: x / l, ly: -y / l }); }, () => play({ lx: 0, ly: 0 }));
drag(stick, (x, y, k) => play({ ly: Math.max(-1, Math.min(1, -y / k / 46)) }), () => play({ ly: 0 }));
for (const b of ups) {
    b.addEventListener("pointerdown", e => { if (e.button) return; e.preventDefault(); b.setPointerCapture(e.pointerId); play({ buttons: { [b.dataset.way]: 1 } }); });
    for (const t of ["pointerup", "pointercancel"]) b.addEventListener(t, () => play({ buttons: { [b.dataset.way]: 0 } })); b.addEventListener("contextmenu", e => e.preventDefault());
}
go.addEventListener("pointerdown", e => { if (e.button) return; e.preventDefault(); controls.touch(); press(); }); go.addEventListener("click", e => { if (!e.detail) press(); });

/* A real controller: the stick's direction or a trigger turns the knob, the D-pad is the two buttons, the stick is the stick. */
let grip = null, pull = 0;
function feel(s) {
    if (player) return;
    const y = Math.abs(s.ly) >= Math.abs(s.ry) ? s.ly : s.ry, me = run.hand;
    if (kind === "buttons") me.way = (s.b.up > .5) - (s.b.down > .5); else if (kind === "stick") me.lean = Math.abs(y) < .15 ? 0 : (Math.abs(y) - .15) / .85 * Math.sign(y);
    else {
        const t = Math.max(s.lt, s.rt), far = Math.hypot(s.lx, s.ly) >= Math.hypot(s.rx, s.ry) ? [s.lx, s.ly] : [s.rx, s.ry];
        if (Math.abs(t - pull) > .004) { pull = t; me.knob = clip(100 * t); }
        if (Math.hypot(...far) < .7) grip = null;
        else {
            const d = Math.atan2(...far) * 180 / Math.PI, end = grip !== null && Math.abs(grip) > 100 && Math.abs(d) > 100 && grip > 0 !== d > 0;    // the knob has an end at the bottom, a turn doesn't go through it
            if (!end) { grip = d; me.knob = clip(+((d + 135) / 2.7).toFixed(6)); }
        }
    }
    if (!running()) { run.move(0); limit(); show(); }
    wake();
}
controls.on("state", feel);
controls.on("press", k => { if (controls.source.kind === "screen") return; if ("abxy".includes(k) || k === "rb" || k === "lb") press(); else if (k === "start") test.click(); });

/* Keys. The knob has ten places on the number keys, because a knob goes to a place at once. */
const HELD = { ArrowUp: "up", ArrowDown: "down" }, down = new Set();
addEventListener("keydown", e => {
    const t = e.target, typing = t.matches?.("input, select, textarea"); if (e.ctrlKey || e.metaKey || e.altKey || typing) return;
    if (/^[0-9]$/.test(e.key) && kind === "knob") { e.preventDefault(); controls.touch(); turnTo(e.key === "0" ? 100 : +e.key * 10); }
    else if (HELD[e.key]) {
        e.preventDefault(); controls.touch(); const up = e.key === "ArrowUp" ? 1 : -1;
        if (kind === "knob") turnTo(run.n + up * (e.shiftKey ? 10 : 2)); else if (!e.repeat) { down.add(e.key); if (kind === "buttons") play({ buttons: { [HELD[e.key]]: 1 } }); else play({ ly: e.shiftKey ? up / 2 : up }); }
    } else if (e.key === " " && (mode !== "idle" || !t.closest?.("button, a, [tabindex]"))) { e.preventDefault(); if (!e.repeat) { controls.touch(); press(); } }
    else if (e.key === "Escape" && mode !== "idle") begin("idle");
}, true);
addEventListener("keyup", e => {
    if (e.key === " " && mode !== "idle" && !e.target.matches?.("input, select, textarea")) e.preventDefault();       // Space hits the ball and never presses a button that has the focus
    if (!down.delete(e.key)) return; if (kind === "buttons") play({ buttons: { [HELD[e.key]]: 0 } }); else play({ ly: 0 });
}, true);
addEventListener("blur", () => { down.clear(); if (!player) letGo(); });
// A choice that was made with a mouse or a finger gives the arrow keys back to the game.
addEventListener("click", e => { if (e.detail && e.target.matches("input[type=radio], input[type=checkbox]")) e.target.blur(); }); addEventListener("pointerup", e => { if (e.target.matches?.("input[type=range]")) e.target.blur(); });

/* ---- the game ---- */

const JOB = { 1958: { knob: "Turn the knob. The arrow shows where a hit goes.", buttons: "Hold Up or Down. The arrow shows where a hit goes.", stick: "Lean the stick up or down. The arrow shows where a hit goes." }, 1972: { knob: "Turn the knob. The paddle goes where the knob says.", buttons: "Hold Up or Down. The paddle moves while you press.", stick: "Lean the stick. The paddle moves while it leans." } };
const ENDS = { in: "Over the net and in the court. A hit.", net: "Into the net.", long: "Too far. It flew over the end of the court.", own: "It came down on your own side.", wait: "Nobody hit it. The ball stops and waits." };
const sum = l => l.filter(Boolean).length, lower = k => k === "knob" ? "the knob" : k === "buttons" ? "two buttons" : "the stick";

function begin(m) {
    mode = m; tries = []; tried = null; grip = null; carry = 0; 
    const n = m === "idle" && run ? run.n : 50; run = new Run(game, kind, { whole: whole[kind], set: m === "warm" ? WARM : TEST, tries: m === "warm" ? Infinity : TRIES, n, lead: m === "idle" || time === "one" ? 0 : LEAD });
    player = who === "practice" && m === "test" ? new Player(run) : null; if (player) letGo();
    if (player && calm()) { while (!run.over) { player.step(); run.step(); } finish(); return; }         // nothing moves by itself
    layout(); call(); show(); paint(); feel(controls.state); wake();                           // a button that is held already counts
}

/* What the line on top says while a ball is on its way. */
function call() {
    if (mode === "idle") { tell(who === "practice" ? "The practice player is a small program. Press Watch." : game === "1958" && !arrow ? JOB[game][kind].split(". ")[0] + "." : JOB[game][kind]); return; }
    if (single()) { const far = Math.round(range(kind, run.whole)); tell(game === "1958" ? `Ball ${run.ball + 1}. Pick the moment and the angle. Then press Hit.` : `Ball ${run.ball + 1} goes to ${run.place}. ` + (kind === "knob" ? "Turn the knob there and press Go." : `The paddle is at ${Math.round(run.n0)}. It can move ${far} before the ball arrives.`)); say(said.textContent); return; }
    tell(run.t < 0 ? "Get ready." : game === "1972" ? "Meet the ball with the paddle." : run.open ? "Now you can hit." : "Wait for the ball.");
}

function judged() {
    const m = run.met, off = Math.round(Math.abs(run.place - m.n));
    if (who === "you") { count[game] += m.good; if (single() && game === "1972" && kind === "buttons" && !m.good) count.far = true; }
    tell(game === "1958" ? ENDS[m.end] : m.good ? "The paddle met the ball. A hit." : `Missed. The paddle was ${off} too ${run.place > m.n ? "low" : "high"}.`, m.good ? "good" : "bad");
    if (single()) say(said.textContent); check(now()); score();
}

function finish() {
    const hits = run.hits, was = kind; book[who][game + kind] = { results: [...run.results], whole: whole[kind] };
    const left = KINDS.filter(k => !book[who][game + k]), next = left[0]; mode = "idle"; player = null; run = new Run(game, kind, { whole: whole[kind], n: run.n });
    layout(); show(); table(); paint(); check(now());
    tell(`${NAMES[was]}: ${hits} of ${TRIES}. ` + (next ? `Now the same balls with ${lower(next)}.` : `All three controls are tested in the game of ${game}.`)); say(said.textContent, true);
}

/* The one round button: a hit, or the next step when one ball waits. */
const changed = () => game === "1958" && run.met && (Math.abs(run.n - run.met.n) > .5 || Math.abs(hitAt() - run.met.from) > .004) && (!tried || Math.abs(run.n - tried[0]) > .5 || moment !== tried[1]);
function press() {
    if (player) return;
    if (mode === "idle") { if (time === "one") begin("test"); else if (game === "1958") begin("warm"); return; }
    if (!single()) { if (run.open) run.hand.hit = true; else if (game === "1958" && !run.met) tell("Wait until the ball is over the net."); return; }
    if (!run.met) { const m = run.judge(game === "1958" ? hitAt() : undefined); if (m.way) tries.push(m.way); tried = [run.n, moment]; judged(); }
    else if (changed()) { const a = answer(...where(run.s, hitAt()), run.n); tries.push(a); tried = [run.n, moment]; tell(ENDS[a.end].replace(" A hit.", "") + " The first try counts.", a.end === "in" ? "good" : "bad"); say(said.textContent); }
    else { tries = []; tried = null; run.next(); if (run.over) { finish(); return; } call(); }
    layout(); show(); paint();
}

/* While one ball waits, the paddle gets only as far as it would in the time of the flight. */
function limit() {
    if (!single()) return;
    if (run.met && game === "1972") { run.n = run.met.n; return; }
    if (kind !== "knob") { const l = game === "1972" ? range(kind, run.whole) : 100 * hitAt() / run.whole; run.n = Math.max(run.n0 - l, Math.min(run.n0 + l, run.n)); }
}

let last = 0, carry = 0, alive = 0, state = "";
const wake = () => { if (!alive) { last = performance.now(); alive = requestAnimationFrame(tick); } };
function tick(t) {
    alive = 0; const dt = Math.max(0, Math.min(.25, (t - last) / 1000)) * (time === "slow" ? .6 : 1); last = t;
    if (running()) {
        carry += dt * rush;
        while (carry >= STEP && mode !== "idle") {
            carry -= STEP; player?.step(); const met = run.met, ball = run.ball, open = run.open, early = run.t < 0; run.step();
            if (run.met && !met) judged(); else if (run.ball !== ball) { if (run.over) finish(); else { call(); score(); } } else if ((run.open !== open || early && run.t >= 0) && !run.met) call();
        }
    } else { run.move(dt); limit(); }
    show(); paint(); if (running() || run.hand.way || run.hand.lean) alive = requestAnimationFrame(tick);
}

/* ---- what the page shows ---- */

function show() {
    const n = Math.round(run.n), me = run.hand; number.set(n); job.set(game === "1958" ? deg(run.n) : n);
    cap.setAttribute("transform", `rotate(${DIR(run.n).toFixed(1)})`); knob.setAttribute("aria-valuenow", n); knob.setAttribute("aria-valuetext", game === "1958" ? `${n}, the hit goes ${deg(run.n)}` : `${n}, the paddle is at ${n}`);
    ball.setAttribute("transform", `translate(0 ${(-46 * me.lean).toFixed(1)})`); for (const b of ups) b.classList.toggle("on", me.way === (b.dataset.way === "up" ? 1 : -1));
    const s = single() ? run.met ? changed() ? "Hit again" : "Next ball" : game === "1958" ? "Hit" : "Go" : "Hit"; if (go.textContent !== s) go.textContent = s; go.classList.toggle("on", !!run.open || single());
}

/* A row of 20 balls for each control. All tests get the same balls, so ball 2 of one row is ball 2 of the next. */
const lines = {}; el("span", "", sheet, "Ball"); for (let i = 1; i <= TRIES; i++) el("i", "", sheet, String(i)); el("b", "", sheet, "Hits");
for (const k of KINDS) { const name = el("span", "", sheet, NAMES[k]), dots = Array.from({ length: TRIES }, () => el("i", "", sheet)), hits = el("b", "", sheet); lines[k] = { name, dots, hits }; }
sheet.setAttribute("aria-hidden", "true");                                                 // the table in the notes says the same in words
function score() {
    const n = TRIES, at = mode === "idle" ? -1 : run.results.length - (run.met ? 1 : 0), hits = run.hits, say = hits === 1 ? "1 hit" : `${hits} hits`;
    for (const k of KINDS) {
        const live = k === kind && mode === "test", l = live ? run.results : book[who][game + k]?.results ?? [], q = lines[k];
        q.dots.forEach((d, i) => { d.className = i < l.length ? l[i] ? "hit" : "miss" : ""; d.classList.toggle("now", live && i === at && !run.met); });
        q.hits.textContent = l.length ? String(sum(l)) : ""; for (const e of [q.name, q.hits]) e.classList.toggle("on", k === kind);
    }
    tally.classList.toggle("warm", mode === "warm"); tally.textContent = mode === "warm" ? `Practice: ${say}` : mode === "test" ? `Ball ${Math.min(n, at + 1)} of ${n}, ${say}` : "";
}

/* Which parts are there: they change with the game, the control and the time, never while a ball flies. */
function layout() {
    const busy = running(); panel.dataset.kind = kind; panel.classList.toggle("cold", who === "practice"); for (const [q, k] of [[knob, "knob"], [pair, "buttons"], [stick, "stick"]]) q.toggleAttribute("hidden", kind !== k);
    $(".stat-name", job.root).textContent = game === "1958" ? "Angle" : "Paddle at"; job.root.hidden = game === "1958" && !arrow; go.hidden = game === "1972" && time !== "one" || who === "practice";
    test.textContent = busy ? "Stop" : single() ? "Start again" : who === "practice" ? "Watch: 20 balls" : "Test: 20 balls"; test.classList.toggle("ember", !busy && !single()); warm.hidden = busy || time === "one" || who === "practice";
    when.root.hidden = !(game === "1958" && time === "one" && who === "you"); speed.root.hidden = kind === "knob" || !when.root.hidden; if (kind !== "knob" && speed.value !== whole[kind]) speed.set(whole[kind]); none.hidden = kind !== "knob" || !when.root.hidden; arrows.root.hidden = game !== "1958";
    for (const i of times.root.querySelectorAll("input")) i.disabled = who === "practice" && i.value === "one"; score();
}

/* ---- the notes ---- */

const list = el("section", "", notes), results = el("section", "panel paddle-results", notes);
const all = g => KINDS.every(k => book.you[g + k]), now = () => count;
const check = tasks(list, [
    { text: "1958: press Practice. Hit three balls.", hint: "Turn the knob. Press Hit, or Space, when the ball is on your side.", done: s => s[1958] >= 3 },
    { text: "1972: press Practice. Hit three balls.", hint: "Here the knob moves the paddle.", done: s => s[1972] >= 3 },
    { text: "1972: test all three controls.", hint: "The machine sends the same 20 balls every time.", done: () => all("1972") },
    { text: "1958: test all three controls.", hint: "Again the same 20 balls every time.", done: () => all("1958") },
    { text: "1972: why do two buttons miss ball 2? Press One at a time and look.", hint: "The blue bar shows how far the paddle can move.", done: s => s.far },
]);
const head = el("div", "paddle-head", results); el("h2", "", head, "Hits out of 20"); const clear = button(head, "Clear", () => { book[who] = {}; table(); score(); }, "small");
const whose = choice(results, "Whose hits?", [["you", "Yours"], ["practice", "Practice player"]], who, v => { who = v; keep({ who: v === "practice" ? v : null }); if (v === "practice" && time === "one" && !calm()) { time = "normal"; times.set(time); keep({ time: null }); } table(); fresh(); });
const grid = el("table", "paddle-table", results), under = el("div", "row", results); button(under, "Show all its hits", () => { for (const q of GAMES) for (const k of KINDS) book.practice[q + k] = { results: practice(q, k), whole: WHOLE[k] }; table(); score(); say("The table is full."); }, "small"); el("span", "quiet", under, "Made-up hits");
function table() {
    grid.textContent = ""; const top = el("tr", "", el("thead", "", grid)), body = el("tbody", "", grid); el("th", "", top, "Control"); for (const q of GAMES) el("th", "", top, q).scope = "col";
    for (const k of KINDS) {
        const line = el("tr", "", body); el("th", "", line, NAMES[k]).scope = "row";
        for (const q of GAMES) { const t = book[who][q + k], d = el("td", "", line, t ? String(sum(t.results)) : "\u2013"); if (!t) d.setAttribute("aria-label", "not tested yet"); else if (k !== "knob" && t.whole !== WHOLE[k]) el("small", "", d, `in ${t.whole.toFixed(1)} s`); }
    }
    results.classList.toggle("cold", who === "practice"); under.hidden = who !== "practice"; clear.hidden = !Object.keys(book[who]).length;
}

table(); fresh();
globalThis.lab = { controls, book, count, get run() { return run; }, get mode() { return mode; }, get player() { return player; }, turnTo, begin, paint, set rush(v) { rush = v; } };
