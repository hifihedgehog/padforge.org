/* The six ways lab: three slides, three turns, and a control for each job. Four things to do: move a plane or a book one way at a
   time, make two motions in both orders, reach a ghost with a control that has two, three or six ways, and steer a robot's hand
   that hears late. */

import { Controls } from "../lib/input.js";
import { Readings } from "../lib/readings.js";
import { Wire, canWire } from "../lib/wire.js";
import { Motion, canPhone } from "../lib/motion.js";
import { sharpCanvas, colors, calm } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, chips, slider, button, tasks, top, say, fmt } from "../lib/ui.js";
import { WAYS, WAY, called, start, go, put, apart, corner, left, orders, step, PAIRS, swaps, facing, CONTROLS, SWITCH, reached, needs, ghosts, FAST, targetAt, Hand, around, mul, square } from "./model.js";
import { THINGS, camera, solid, ghost, floor, shadow, plumb, handles, names, touch, pull, middle, word } from "./draw.js";
import { newPuck, capOn, onPuck } from "./puck.js";

const controls = new Controls();
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d = 0) => fmt(v, d);
const ACTS = [["ways", "Six ways"], ["order", "Order"], ["reach", "Reach"], ["late", "Delay"]], ALL = WAYS.map(w => w.id), ON = "ways";
let act = {}, doing = ACTS.some(a => a[0] === setup.do) ? setup.do : ON, leave = [];

/* What a student has done stays when another activity is opened. */
const kept = {
    ways: { q: start(), did: new Set(), used: new Set(), apart: new Set(), right: 0, round: 0 },
    order: { m: { id: "pitch", d: 1 }, n: { id: "yaw", d: -1 }, turn: 90, t: 0, tried: new Map(), did: new Set() },
    reach: { q: start(), at: 0, first: null, pair: 0, switches: 0, done: 0, smart: 0, over: false, did: new Set() },
    late: { rows: [], at: 0, did: new Set() },
};

/* ---- the parts that several activities share ---- */

function build() {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const line = el("div", "word", stage); line.setAttribute("aria-live", "polite"); let said = "";
    const scene = el("div", "fly-scene fly-" + doing, stage), low = el("div", "fly-low", stage); choice(el("div", "fly-tabs", hand), "What to do", ACTS, doing, run).root.querySelector("legend").className = "vh";
    return { scene, low, stats: el("div", "stats", hand), panel: el("div", "panel", hand), under: el("div", "", hand), steps: el("div", "", notes), more: el("div", "", notes),
        tell(text, kind = "") { if (said === kind + text) return; said = kind + text; line.className = "word " + kind; line.textContent = text; } };
}

/* One drawing with its name. use(kind, x, y, w, h, touch) hears a finger or a mouse on it. */
function view(root, css, name, draw, use, caption = false) {
    const f = el("figure", "fly-view " + css, root), cap = el("figcaption", caption ? "" : "vh", f, name), box = el("div", "fly-pic", f); box.setAttribute("role", "img"); box.setAttribute("aria-label", name); let size = [0, 0];
    const ask = sharpCanvas(box, (g, w, h) => { size = [w, h]; draw(g, w, h, colors()); });
    if (use) {
        let id = null; box.classList.add("live"); const tell = (e, kind) => { const r = box.getBoundingClientRect(); return use(kind, e.clientX - r.left, e.clientY - r.top, ...size, e.pointerType !== "mouse"); };
        box.addEventListener("pointerdown", e => { if (e.button) return; id = e.pointerId; if (tell(e, "down") === false) { id = null; return; } box.setPointerCapture(id); e.preventDefault(); });
        box.addEventListener("pointermove", e => { if (e.pointerId === id) tell(e, "move"); else if (id === null && e.pointerType === "mouse") tell(e, "over"); });
        for (const k of ["pointerup", "pointercancel"]) box.addEventListener(k, e => { if (e.pointerId === id) { id = null; tell(e, "up"); } });
        box.addEventListener("pointerleave", e => { if (id === null) tell(e, "leave"); });
    }
    return { box, ask, root: f, get size() { return size; }, name(t) { box.setAttribute("aria-label", t); }, caption(t) { cap.textContent = t; } };
}

/* The puck in the bar under the drawing. held(): what is pushed now. With use it is a control, and it is seen more from above. */
function puckView(root, name, held, use) { const draw = newPuck(!!use), v = view(root, "puck", name, (g, w, h, c) => { act.puck = draw(g, w, h, c, held(), v.ask); }, use); onPuck(v.ask); return v; }

/* Who pushes: the buttons on the page, the keys, a real controller, or the puck on the screen. Each way gets a number from -1 to 1. */
const held = new Map(), pulse = new Map(), down = new Map(), screen = {}; let hard = {};
function pushes(dt) {
    const u = {}, may = act.may ? act.may() : [];
    for (const id of may) { const p = pulse.get(id), v = (held.get(id) || 0) || (p ? p.d : 0); u[id] = clamp(v || (down.get(id) || 0) + (screen[id] || 0) + (hard[id] || 0), -1, 1); if (!u[id]) delete u[id]; }
    for (const [id, p] of pulse) if ((p.left -= dt) <= 0) pulse.delete(id); return u;
}
const letGo = () => { held.clear(); down.clear(); pulse.clear(); for (const k in screen) delete screen[k]; hard = {}; };
addEventListener("blur", letGo);

/* A pair of buttons for each way. A way that the control doesn't have is switched off. */
function levers(root, list) {
    const box = el("div", "fly-levers", root), all = new Map();
    for (const id of list) {
        const w = WAY[id], row = el("div", "fly-lever", box), slide = w.kind === "slide"; el("span", "", row, slide ? "Slide" : called(id, 1).split(" ")[0]); row.dataset.way = id;
        for (const d of [-1, 1]) {
            const b = el("button", "", row), t = d < 0 ? w.less : w.more; b.type = "button"; b.textContent = t[0].toUpperCase() + t.slice(1); b.setAttribute("aria-label", called(id, d)); let own = false;
            b.addEventListener("pointerdown", e => { if (e.button) return; own = true; held.set(id, d); pulse.set(id, { d, left: 0.07 }); try { b.setPointerCapture(e.pointerId); } catch { } });
            for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(k, () => { if (own) held.delete(id); own = false; });
            b.addEventListener("click", e => { if (!e.detail) pulse.set(id, { d, left: 0.11 }); }); b.addEventListener("contextmenu", e => e.preventDefault());
        }
        all.set(id, row);
    }
    return { root: box, may(ways) { for (const [id, row] of all) { const yes = ways.includes(id); row.classList.toggle("off", !yes); for (const b of row.querySelectorAll("button")) b.disabled = !yes; } }, show(u) { for (const [id, row] of all) row.querySelectorAll("button").forEach((b, i) => b.classList.toggle("on", !!u[id] && (u[id] > 0) === (i > 0))); } };
}
/* The handles in a drawing: a finger takes an arrow or a ring, and the thing follows. */
function grips(eye, now, may, moved) {
    let hold = null, over = null, last = [0, 0];
    return { get hot() { return (hold || over)?.id ?? null; }, get busy() { return !!hold; }, use(kind, x, y, w, h, finger) {
        const cam = eye(w, h), q = now();
        if (kind === "over" || kind === "leave") { const n = kind === "over" ? touch(cam, q, x, y, may()) : null; if (n?.id !== over?.id) { over = n; moved(null); } return; }
        if (kind === "down") { hold = touch(cam, q, x, y, may(), finger ? 30 : 16); last = [x, y]; over = null; if (!hold) return false; moved(null); return; }
        if (kind === "up") { hold = over = null; return moved(null); }
        if (hold) { const by = pull(cam, q, hold, x - last[0], y - last[1]); last = [x, y]; if (by) moved(hold.id, by); }
    } };
}
const ROOM = 0.7;
/* A thing stays where it can be seen. */
const inside = (q, r = ROOM) => ({ p: q.p.map((v, i) => clamp(v, -r * [1, 0.8, 1][i], r * [1, 0.8, 1][i])), R: q.R });
const moveAll = (q, u, dt, slide, turn) => { for (const id in u) q = go(q, id, u[id] * (WAY[id].kind === "slide" ? slide : turn) * dt); return q; };
const loudest = u => Object.keys(u).sort((a, b) => Math.abs(u[b]) - Math.abs(u[a]))[0] ?? null;

/* ---- the motion sensor of a phone or of a real controller: how fast it turns around its own three lines ---- */

const wire = new Wire(controls, { practice: false });
const sensor = {
    kind: "", name: "", motion: null, tell: () => { }, turn: () => { },
    begin() { if (this.motion) return; this.motion = new Motion(wire); this.motion.on("motion", m => { if (this.kind && m.source !== "screen") this.turn([m.gx, m.gy, m.gz], m.dt); }); wire.on("source", () => { if (!wire.real && this.kind === "controller") { this.off(); this.tell("The controller was unplugged."); } }); },
    async use(kind) {
        this.begin(); let ok = false, why = "";
        if (kind === "phone") { ok = await this.motion.usePhone(); why = "This device sends no motion to the page."; }
        else try { if (!(wire.real || await wire.connect())) return; await new Promise(r => setTimeout(r, 900)); ok = !!wire.motion() && this.motion.useWire(); if (!ok) { wire.stop(); why = "This controller sends no motion. A DualSense, DualShock 4 or Switch Pro controller does."; } } catch { why = "The browser was not allowed to read this controller."; }
        if (ok) { this.kind = kind; this.name = kind === "phone" ? "This device" : wire.name; this.tell("wait"); await this.motion.flat(900); }
        this.tell(ok ? "" : why);
    },
    off() { this.kind = ""; if (wire.real) wire.stop(); this.motion?.useScreen(); },
};
function sensorPanel(root, back) {
    if (!canPhone() && !canWire()) return; const box = el("div", "panel fly-sensor", root), p = el("p", "", box), row = el("div", "row tight", box);
    const show = why => { row.replaceChildren(); if (why === "wait") { p.textContent = "Lay it flat and still for one second."; return; }
        if (sensor.kind) { p.textContent = `${sensor.name} turns the thing now. It gives three turns and no slide.`; button(row, "Straighten", back); button(row, "Stop", () => { sensor.off(); show(""); }); return; }
        p.textContent = why || "A motion sensor can turn the thing, too:"; if (canPhone()) button(row, "Use this device", () => sensor.use("phone")); if (canWire()) button(row, "Use a real controller", () => sensor.use("controller")); };
    sensor.tell = show; show(""); leave.push(() => { sensor.tell = () => { }; sensor.turn = () => { }; });
}

/* ---- Six ways: one motion at a time, with its names ---- */

const LINES = { plane: ["the line from wing to wing", "the line straight up through it", "the line from tail to nose"], book: ["the strip across the cover", "the strip over the edge", "the strip from bottom to top"] };
const NAME = { side: "Slide left or right", rise: "Slide up or down", ahead: "Slide forward or back", pitch: "Pitch", yaw: "Yaw", roll: "Roll" };

function waysAct() {
    const S = kept.ways, { did } = S, ui = build(), thing = () => setup.thing === "book" ? "book" : "plane", big = () => setup.big ? 1.3 : 1, quiz = () => !!setup.name; let u = {}, now = null, play = null, wrong = "";
    const eye = (w, h) => camera(w, h, { k: Math.min(w / 4.4, h / 3.95), at: [0, 0.02, 0] }), may = () => quiz() ? [] : ALL;
    const moved = (id, by) => { if (id) { S.q = inside(go(S.q, id, by)); now = { id, d: Math.sign(by) }; note(id); } render(); }, g1 = grips(eye, () => S.q, may, moved);
    const v = view(ui.scene, "main", "The thing on the stage", (g, w, h, c) => {
        const cam = eye(w, h), q = play ? play.q : S.q, hot = play ? (play.done ? play.id : null) : loudest(u) || g1.hot, y = -1.45, o = { ways: play ? (play.done ? [play.id] : []) : ALL, hot }, small = clamp(h / 34, 13, 17);
        floor(g, cam, y, c); shadow(g, cam, thing(), q, y, { big: big() }); plumb(g, cam, q.p, y, c.text3); if (play) ghost(g, cam, thing(), start(), c.text2, { alpha: 0.06, line: 0.55 });
        handles(g, cam, q, c, { ...o, part: "far" }); solid(g, cam, thing(), q, c, { hot: hot ? WAY[hot].axis : -1, big: big() }); handles(g, cam, q, c, o);
        if (setup.measure && !play) { const [a, b, e] = THINGS[thing()].corners.map(p => cam.see(put(q, p, big()))); g.strokeStyle = c.cold; g.lineWidth = 2; g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(a[0], a[1]); g.lineTo(e[0], e[1]); g.stroke(); for (const [p, t] of [[a, "A"], [b, "B"], [e, "C"]]) { g.fillStyle = c.cold; g.beginPath(); g.arc(p[0], p[1], 5, 0, 7); g.fill(); word(g, t, p[0], p[1] - 16, c.coldText, c.field, small + 1); } }
        names(g, cam, q, c, { ways: o.ways, hot, size: small });
    }, g1.use);
    const pk = puckView(ui.low, "The puck: its cap moves the same way", () => play ? {} : u), says = el("p", "fly-says", ui.low);
    const sg = stat(ui.stats, "In geometry"), sp = stat(ui.stats, "Pilots say", { tone: "live" }); ui.stats.classList.add("fly-words");
    const first = el("div", "fly-first", ui.panel), bodies = choice(first, "On the stage", [["plane", "Plane"], ["book", "Book"]], thing(), x => { keep({ thing: x === "book" ? x : null }); render(); }); bodies.root.querySelector("legend").className = "vh"; const home = button(first, "Start again", () => { S.q = start(); now = null; render(); });
    const lv = levers(ui.panel, ALL), pick = el("div", "fly-pick", ui.panel), answers = new Map(ALL.map(id => [id, button(pick, NAME[id], () => answer(id))])), row = el("div", "row tight", ui.panel), again = button(row, "Show it again", () => { const { done, miss } = play; begin(play.id, play.d); Object.assign(play, { done, miss }); render(); }), next = button(row, "Next one", () => ask(), "ember");
    chips(ui.panel, "Settings", [["measure", "Measure"], ["big", "Blow it up"], ["name", "Name it"]], new Set(["measure", "big", "name"].filter(k => setup[k])), (k, x) => { keep({ [k]: x }); if (k === "name") { x ? ask() : play = null; } if (k === "big" && x) did.add("big"); render(); });
    sensorPanel(ui.more, () => { S.q = start(); render(); }); sensor.turn = (w, dt) => { const a = Math.hypot(...w); if (a > 0.4 && dt) { S.q = { p: S.q.p, R: square(mul(S.q.R, around(w.map(t => t / a), a * dt))) }; render(); } };
    /* a motion to name: it starts from rest, and the ghost shows where */
    const order = [["roll", -1], ["yaw", 1], ["ahead", 1], ["pitch", -1], ["side", -1], ["rise", 1], ["yaw", -1], ["pitch", 1], ["roll", 1], ["side", 1], ["ahead", -1], ["rise", -1]], full = (id, d, part = 1) => go(start(), id, d * part * (WAY[id].kind === "slide" ? 0.7 : 55)), begin = (id, d) => { const still = calm(); play = { id, d, t: still ? 1 : 0, q: still ? full(id, d) : start(), done: false, miss: false }; wrong = ""; render(); }, ask = () => begin(...order[S.round++ % order.length]);
    const answer = id => { if (!play || play.done) return; if (id === play.id) { play.done = true; if (!play.miss) S.right++; wrong = ""; if (S.right > 4) did.add("named"); say(`Yes. ${called(play.id, play.d)}.`); next.focus(); } else { play.miss = true; S.right = 0; wrong = id; } render(); };
    const note = id => { S.used.add(id); if (setup.measure && !setup.big) S.apart.add(id); };
    const check = tasks(ui.steps, [
        { text: "Slide the plane in three ways. Then turn it in three ways.", hint: "Hold a button, or drag an arrow or a ring.", done: () => S.used.size === 6 },
        { text: "Which turn lifts the nose? Which one dips a wing? Say it, then look at the names.", done: () => S.used.size === 6 && did.has("turns") },
        { text: "Turn on Measure and move in every way. Do the numbers change?", done: () => S.apart.size > 3 },
        { text: "Blow it up. Is that one of the six?", done: () => did.has("big") },
        { text: "Turn on Name it, and name five motions in a row.", done: () => did.has("named") },
    ], { keep: true });
    function render() {
        const hot = play ? null : loudest(u) || (g1.busy ? g1.hot : null) || now?.id, w = hot && WAY[hot]; if (w?.kind === "turn" && ["pitch", "roll"].every(k => S.used.has(k))) did.add("turns");
        const q1 = quiz(); lv.root.hidden = home.hidden = q1; pick.hidden = row.hidden = !q1; next.hidden = !q1 || !play?.done; pk.root.hidden = q1; for (const [id, b] of answers) { b.disabled = !!play?.done && id !== play.id; b.classList.toggle("ember", !!play?.done && id === play.id); b.classList.toggle("no", wrong === id); }
        if (q1) { sg.root.firstChild.textContent = "Right in a row"; sg.set(String(S.right)); sp.set(play?.done ? WAY[play.id].kind === "slide" ? "translation" : "rotation" : "?"); sp.root.firstChild.textContent = "In geometry"; }
        else { sg.root.firstChild.textContent = "In geometry"; sp.root.firstChild.textContent = "Pilots say"; sg.set(w ? w.kind === "slide" ? "translation" : "rotation" : null); sp.set(w ? w.kind === "turn" ? w.name : now ? (now.d < 0 ? w.less : w.more) : null : null); }
        if (q1) ui.tell(play?.done ? `Yes, ${called(play.id, play.d).toLowerCase()}: ${WAY[play.id].kind === "slide" ? "a slide along" : "a turn around"} ${LINES[thing()][WAY[play.id].axis]}.` : wrong ? `Not ${NAME[wrong].toLowerCase()}. ${WAY[play.id].kind === "turn" ? "Which line kept its place?" : "Did it turn at all?"}` : "Which of the six was that?", play?.done ? "good" : wrong ? "bad" : "");
        else ui.tell(big() > 1 ? "Blown up. The angles stay, and every distance grows. That is none of the six." : w && now ? `${called(hot, now.d)}: ${w.kind === "slide" ? "a slide along" : "a turn around"} ${LINES[thing()][w.axis]}.` : "Hold a button, or drag an arrow or a ring.");
        const [a, b, e] = THINGS[thing()].corners.map(p => put(S.q, p, big())); says.replaceChildren(); if (q1) says.textContent = "Five in a row, and you know the names."; else if (setup.measure) { for (const [t, n] of [["A to B", num(apart(a, b) * 10, 1) + " cm"], ["A to C", num(apart(a, e) * 10, 1) + " cm"], ["Angle at A", num(corner(a, b, e)) + "\u00b0"]]) { const s = el("span", "fly-num", says); el("span", "", s, t); el("b", "", s, n); } } else says.textContent = "The puck of 1993 hears all six: push its cap, lift it, tilt it or turn it.";
        v.name(`${thing() === "book" ? "A book" : "A plane"} with three arrows and three rings. ${w && !q1 ? "Last motion: " + called(hot, now?.d || 1) : ""}`); v.ask(); pk.ask(); check();
    }
    act = { may, where: (id, w, h) => middle(eye(w, h), S.q, id), back: () => { S.q = start(); render(); }, main: () => { if (quiz() && play?.done) ask(); }, get q() { return S.q; }, get play() { return play; }, answer, frame(dt, w) {
        const had = Object.keys(u).length; u = w; lv.show(u); if (play && play.t < 1) { play.t = Math.min(1, play.t + dt / 1.1); play.q = full(play.id, play.d, play.t * play.t * (3 - 2 * play.t)); v.ask(); }
        if (loudest(u)) { S.q = inside(moveAll(S.q, u, dt, 0.8, 70)); const id = loudest(u); now = { id, d: Math.sign(u[id]) }; for (const k in u) note(k); render(); } else if (had) render();
    } };
    if (quiz()) ask(); else render();
}

/* ---- Order: two motions, one after the other, and the other way around ---- */

function orderAct() {
    const S = kept.order, { did, tried } = S, ui = build(), WAIT = 0.25, TIME = 1.05; let running = false, res;
    const eye = (w, h) => camera(w, h, { az: 24, el: 30, k: Math.min(w / 3.7, h / 3.35), at: [0, 0.1, 0] });
    /* the two motions of one book at the time t (0 to 2): the poses, and which motion goes on */
    const at = (list, t) => { let q = start(), hot = null; list.forEach((m, i) => { const s = clamp(t - i, 0, 1), e = s * s * (3 - 2 * s); if (s > 0) q = go(q, m.id, step(m, S.turn) * e); if (t > i && t < i + 1) hot = m; }); return { q, hot }; };
    const books = [0, 1].map(k => view(ui.scene, "half", "", (g, w, h, c) => {
        const cam = eye(w, h), list = k ? [S.n, S.m] : [S.m, S.n], t = S.t, { q, hot } = at(list, t), y = -1.35, next = hot || (t < 1 ? list[0] : t < 2 ? list[1] : null), o = next ? { ways: [next.id], hot: next.id, way: next.d } : { ways: [] };
        floor(g, cam, y, c, { reach: 2 }); shadow(g, cam, "book", q, y); plumb(g, cam, q.p, y, c.text3); if (t >= 2) ghost(g, cam, "book", start(), c.text3, { alpha: 0.05, line: 0.45 });
        handles(g, cam, q, c, { ...o, part: "far" }); solid(g, cam, "book", q, c, { hot: next ? WAY[next.id].axis : -1 }); handles(g, cam, q, c, o);
    }, null, true)), ends = [0, 1].map(k => el("p", "fly-end", books[k].root));
    const sa = stat(ui.stats, "Turned apart", { digits: 0, unit: "\u00b0", tone: "live" }), sb = stat(ui.stats, "Places apart", { digits: 1, unit: "cm", tone: "cold" }); ui.low.remove();
    const pickOf = (name, key) => { const l = el("label", "fly-select", ui.panel), s = (el("span", "", l, name), el("select", "", l)); for (const id of ["pitch", "yaw", "roll", "side", "rise", "ahead"]) for (const d of [1, -1]) { const o = el("option", "", s, called(id, d)); o.value = id + "." + d; } s.value = S[key].id + "." + S[key].d; s.addEventListener("change", () => { const [id, d] = s.value.split("."); S[key] = { id, d: +d }; set(); }); return s; };
    const s1 = pickOf("One", "m"), s2 = pickOf("Two", "n"), ts = slider(ui.panel, "Turn by", { min: 10, max: 90, step: 5, value: S.turn, unit: "\u00b0", slim: true }, v => { S.turn = v; set(); }), row = el("div", "row", ui.panel), pl = button(row, "Play", () => start1(), "ember"); button(row, "Back to the start", () => { set(); });
    const chart = el("div", "panel fly-chart", ui.under), head = el("div", "fly-chart-head", chart); el("h2", "", head, "May they trade places?"); const count = el("span", "quiet", head), tb = el("table", "", chart); { const r = el("tr", "", el("thead", "", tb)); el("td", "", r); for (let i = 1; i < 6; i++) { const t = el("th", "", r, String(i + 1)); t.scope = "col"; t.setAttribute("aria-label", WAYS[i].name); } } const body = el("tbody", "", tb), cells = new Map();
    WAYS.slice(0, 5).forEach((a, i) => { const r = el("tr", "", body); el("th", "", r, `${i + 1} ${a.name}`).scope = "row"; for (let j = 1; j < 6; j++) { const c = el("td", "", r), b = WAYS[j]; if (j <= i) continue; const x = button(c, "", () => { S.m = { id: a.id, d: 1 }; S.n = { id: b.id, d: 1 }; set(); start1(); }); cells.set(a.id + "+" + b.id, x); } }); el("p", "quiet", chart, "6 is roll. Full dot: same end. Ring: two ends.");
    const key = () => PAIRS.map(p => p.join("+")).find(k => k === S.m.id + "+" + S.n.id || k === S.n.id + "+" + S.m.id), set = () => { S.t = 0; running = false; s1.value = S.m.id + "." + S.m.d; s2.value = S.n.id + "." + S.n.d; keep({ one: s1.value === "pitch.1" ? null : s1.value, two: s2.value === "yaw.-1" ? null : s2.value, turn: S.turn === 90 ? null : S.turn }); render(); };
    const start1 = () => { S.t = 0; running = true; act.rest = 0; if (calm()) { S.t = 2; done(); } else render(); }, isTurn = m => WAY[m.id].kind === "turn", done = () => { running = false; const k = key(), r = res = orders(S.m, S.n, S.turn); if (k) tried.set(k, swaps(...k.split("+"))); const a = isTurn(S.m), b = isTurn(S.n); if (a && b && !r.same) did.add(S.turn > 60 ? "turns" : S.turn <= 20 ? "small" : "mid"); if (!a && !b && k) did.add("slides"); if (a !== b && r.same) did.add("mixed"); say(r.same ? "The same end." : "Two different ends."); render(); };
    const check = tasks(ui.steps, [
        { text: "Pitch up and yaw left, in both orders. Where will the two top edges point? Say it, then play it.", done: () => did.has("turns") },
        { text: "Now take two slides. Does the order matter?", done: () => did.has("slides") },
        { text: "Find a slide and a turn that may trade places.", hint: "Think of a screw.", done: () => did.has("mixed") },
        { text: "Go back to two turns, and turn by 10\u00b0 only. How far apart are the ends now?", done: () => did.has("small") },
        { text: "Fill the chart. How many of the 15 pairs may trade places?", hint: "A press on a field plays that pair.", done: () => tried.size === 15 },
    ], { keep: true });
    function render() {
        res = orders(S.m, S.n, S.turn); const over = S.t >= 2, low = m => called(m.id, m.d).toLowerCase(), cap = (a, b) => `${called(a.id, a.d)}, then ${low(b)}`; books[0].caption(cap(S.m, S.n)); books[1].caption(cap(S.n, S.m)); ts.root.classList.toggle("off", !isTurn(S.m) && !isTurn(S.n)); pl.textContent = over ? "Play again" : "Play";
        sa.set(over ? res.deg : null); sb.set(over ? res.cm : null); [res.one, res.two].forEach((q, k) => { const f = facing(q.R); ends[k].textContent = over && f.edge !== "between two" && f.cover !== "between two" ? `Top edge: ${f.edge}. Cover: ${f.cover}.` : "\u00a0"; books[k].name(`A book. ${cap(...(k ? [S.n, S.m] : [S.m, S.n]))}. ${over ? ends[k].textContent : ""}`); });
        ui.tell(!over ? running ? "Watch where the two top edges go." : "Say first: do both books end the same way?" : res.same ? "The same end. These two may trade places." : `Two different ends${res.deg > 0.5 ? `, ${num(res.deg, res.deg < 10 ? 1 : 0)}\u00b0 apart` : `, ${num(res.cm, 1)} cm apart`}.`, over ? res.same ? "good" : "bad" : "");
        for (const [k, b] of cells) { const [a, c] = k.split("+"), v = tried.get(k); b.className = v === undefined ? "" : v ? "same" : "other"; b.setAttribute("aria-label", `${WAY[a].name} with ${WAY[c].name}: ${v === undefined ? "not tried" : v ? "the same end" : "two different ends"}`); b.classList.toggle("now", k === key()); } count.textContent = `${tried.size} of 15`; for (const b of books) b.ask(); check();
    }
    act = { back: set, main: start1, S, get running() { return running; }, frame(dt) { if (!running) return; const was = Math.floor(S.t); act.rest = (act.rest || 0) - dt; if (act.rest > 0) return; S.t = Math.min(2, S.t + dt / TIME); if (Math.floor(S.t) > was) { S.t = Math.floor(S.t); act.rest = WAIT; } if (S.t >= 2) done(); else for (const b of books) b.ask(); } };
    const read = (v, k) => { const [id, d] = String(v || "").split("."); if (WAY[id] && Math.abs(+d) === 1) S[k] = { id, d: +d }; }; read(setup.one, "m"); read(setup.two, "n"); if (+setup.turn) S.turn = clamp(Math.round(+setup.turn / 5) * 5, 10, 90); s1.value = S.m.id + "." + S.m.d; s2.value = S.n.id + "." + S.n.d; ts.set(S.turn);
    if (S.t < 2) S.t = 0; render();
}

/* ---- Reach: a ghost, and controls with two, three or six ways ---- */

function reachAct() {
    const S = kept.reach, { did } = S, ui = build(), list = ghosts(setup.code || "fly"), aim = () => list[S.at % list.length], tool = () => CONTROLS.find(t => t.id === setup.with) || CONTROLS[0], sw = () => tool().id === "stick" && !!setup.switch, may = () => S.over ? [] : sw() ? SWITCH[S.pair] : tool().ways; let u = {};
    const eye = (w, h) => camera(w, h, { az: 22, el: 33, k: Math.min(w / 4.5, h / 3.3), at: [0, -0.12, 0] }), moved = (id, by) => { if (id && !S.over) { S.first ??= tool().id; S.q = inside(go(S.q, id, by), 1.15); arrived(); } render(); }, g1 = grips(eye, () => S.q, may, moved);
    const v = view(ui.scene, "main", "The robot's hand and the ghost", (g, w, h, c) => {
        const cam = eye(w, h), q = S.q, a = aim(), y = -1.05, hot = loudest(u) || g1.hot, o = { ways: may(), hot }, body = S.over ? "shut" : "hand"; floor(g, cam, y, c);
        shadow(g, cam, "hand", a, y, { alpha: 0.2, color: c.cold }); plumb(g, cam, a.p, y, c.cold); shadow(g, cam, body, q, y); plumb(g, cam, q.p, y, c.text3); const glass = () => { if (!S.over) ghost(g, cam, "hand", a, c.cold, { alpha: 0.16, line: 0.9 }); }, far = cam.see(a.p)[2] > cam.see(q.p)[2];
        if (far) glass(); handles(g, cam, q, c, { ...o, part: "far" }); solid(g, cam, body, q, c); if (!far) glass(); handles(g, cam, q, c, o); names(g, cam, q, c, { ways: o.ways, hot, size: clamp(h / 34, 13, 17) });
    }, g1.use);
    const pk = puckView(ui.low, "The puck", () => u), bars = el("div", "fly-bars", ui.low), bar = new Map(ALL.map(id => { const r = el("div", "fly-bar", bars), n = el("span", "", r), t = el("i", "", r), f = el("b", "", t), x = el("em", "", r); return [id, { r, n, f, x }]; })); bars.setAttribute("role", "group"); bars.setAttribute("aria-label", "What is left to the ghost");
    const sn = stat(ui.stats, "Ways", { digits: 0, tone: "live" }), sd = stat(ui.stats, "Reached", { digits: 0 }), ss = stat(ui.stats, "Right at once", { digits: 0 });
    choice(ui.panel, "Control", CONTROLS.map(t => [t.id, t.name]), tool().id, x => { keep({ with: x === "stick" ? null : x }); render(); });
    const lv = levers(ui.panel, ALL), row = el("div", "row tight", ui.panel), next = button(row, "Next ghost", () => follow(), "ember"), change = button(row, "Switch", () => turnOver()), home = button(row, "Back to the start", () => { S.q = start(); S.over = false; render(); }), ch = chips(ui.panel, "Settings", [["switch", "Stick with a switch"]], new Set(setup.switch ? ["switch"] : []), (k, x) => { keep({ switch: x }); S.pair = 0; S.switches = 0; render(); });
    const turnOver = () => { if (!sw() || S.over) return; S.pair = (S.pair + 1) % 3; S.switches++; render(); }, follow = () => { if (!S.over) return; S.at++; Object.assign(S, { q: start(), first: null, pair: 0, switches: 0, over: false }); render(); v.box.focus?.(); };
    const arrived = () => { if (S.over || !reached(S.q, aim())) return; const n = needs(aim()); S.over = true; S.done++; S.smart = S.first === n && tool().id === n ? S.smart + 1 : 0; did.add("g" + S.at); if (S.at > 2) S.row = S.first === n && tool().id === n ? (S.row || 0) + 1 : 0; if (S.row > 2) did.add("smart"); if (sw() && n !== "stick" && S.switches) did.add("switch"); say("Reached."); };
    const check = tasks(ui.steps, [
        { text: "Bring the hand to the ghost with the stick. It has two ways.", hint: "Hold a button, or drag an arrow.", done: () => did.has("g0") },
        { text: "Try the next ghost with the stick. What is left over? Take the control that can do it.", done: () => did.has("g1") },
        { text: "Reach the third ghost. Which control does it ask for?", hint: "The six bars say what is left.", done: () => did.has("g2") },
        { text: "Say the smallest control that is enough before you move. Be right three times in a row.", done: () => did.has("smart") },
        { text: "Reach a ghost that needs more with the stick and its switch. What does that cost?", done: () => did.has("switch") },
    ], { keep: true });
    function render() {
        const d = left(S.q, aim()), n = needs(aim()), m = may(); for (const [id, b] of bar) { const w = WAY[id], x = d[id], slide = w.kind === "slide", none = Math.abs(x) < (slide ? 0.3 : 2) || S.over; b.r.classList.toggle("none", none); b.n.textContent = slide ? "Slide" : called(id, 1).split(" ")[0]; b.f.style.setProperty("--v", none ? 0 : clamp(x / (slide ? 11 : 80), -1, 1)); b.x.textContent = none ? "0" : `${num(Math.abs(x))}${slide ? " cm" : "°"} ${x < 0 ? w.less : w.more}`; }
        const stuck = !S.over && S.first && !sw() && tool().ways.every(id => Math.abs(d[id]) <= (WAY[id].kind === "slide" ? 1.2 : 7)), rest = ALL.filter(id => Math.abs(d[id]) > (WAY[id].kind === "slide" ? 1.2 : 7)).map(id => NAME[id].toLowerCase().replace("slide ", "").replace(" or ", " and "));
        lv.may(m); next.hidden = !S.over; change.hidden = !sw() || S.over; home.hidden = S.over; ch.root.hidden = tool().id !== "stick"; pk.root.hidden = false; sn.set(tool().ways.length); sd.set(S.done); ss.set(S.smart); const word1 = { stick: "two", twist: "three", puck: "six" };
        ui.tell(S.over ? sw() && S.switches ? `Reached with one stick and ${S.switches} ${S.switches === 1 ? "switch" : "switches"}.` : tool().id === n ? `Reached. This ghost asks for ${word1[n]} ways.` : `Reached, and ${word1[n]} ways would have been enough.` : stuck ? `The ${tool().name.toLowerCase()} can do no more. Left over: ${rest.join(", ")}.` : S.at < 3 ? "Bring the hand to the blue ghost." : "Which is the smallest control that is enough?", S.over ? "good" : stuck ? "bad" : "");
        v.name(`A robot's hand and a blue ghost of it. Left: ${ALL.filter(id => !bar.get(id).r.classList.contains("none")).map(id => NAME[id].split(" ")[0] + " " + bar.get(id).x.textContent).join(", ") || "nothing"}.`); v.ask(); pk.ask(); check();
    }
    act = { may, back: () => home.click(), main: follow, other: turnOver, S, aim, frame(dt, w) { const had = Object.keys(u).length; u = w; lv.show(u); if (loudest(u) && !S.over) { S.first ??= tool().id; S.q = inside(moveAll(S.q, u, dt, 0.7, 50), 1.15); arrived(); render(); } else if (had) render(); } };
    if (+setup.ghost > 0 && !S.asked) S.at = Math.round(+setup.ghost) - 1; S.asked = true; render();
}

/* ---- Delay: a robot's hand that hears late ---- */

function lateAct() {
    const S = kept.late, { did } = S, ui = build(), delay = () => [1, 7].includes(+setup.delay) ? +setup.delay : 0, may = () => ["side", "ahead", "yaw"]; let hd, u = {}, grab = false, missed = 0;
    const eye = (w, h) => camera(w, h, { az: 0, el: 90, dist: 11, k: Math.min(w / 5.6, h / 4.1), at: [0, 0, 0] });
    const v = view(ui.scene, "main", "The picture from the robot", (g, w, h, c) => {
        const cam = eye(w, h), t = hd.target, over = hd.ended !== null, y = -0.16, size = clamp(h / 30, 13, 17); floor(g, cam, y, c, { reach: 4, round: false });
        shadow(g, cam, "block", t, y); solid(g, cam, "block", t, c); if (!over) ghost(g, cam, "hand", t, c.text2, { alpha: 0.05, line: 0.75, dash: [6, 5] }); if (setup.forecast && !over) ghost(g, cam, "hand", hd.mine, c.cold, { alpha: 0.12, line: 0.95 });
        const body = over || hd.shut > 0 ? "shut" : "hand"; shadow(g, cam, body, { p: [hd.seen.p[0] + 0.05, 0, hd.seen.p[2] + 0.05], R: hd.seen.R }, y); solid(g, cam, body, hd.seen, c);
        const b = clamp(h / 26, 14, 20); word(g, delay() ? `Picture of ${delay()} s ago` : "Picture without a delay", 14, 8 + b * 0.8, c.text2, c.field, size, "left"); if (setup.forecast) word(g, "Blue: the forecast", w - 14, 8 + b * 0.8, c.coldText, c.field, size, "right");
    });
    let grip1 = null; const pk = puckView(ui.low, "The puck. Pull its cap to slide the hand, turn its rim to turn it", () => u, (kind, x, y, w, h) => {
        const { x: cx, y: cy, rx, ry } = capOn(w, h, true), far = Math.max(30, rx); if (kind === "down") grip1 = Math.hypot((x - cx) / rx, (y - cy) / ry) < 0.95 ? { x, y } : { a: Math.atan2(y - cy, x - cx) };
        if (kind === "up") { grip1 = null; delete screen.side; delete screen.ahead; delete screen.yaw; } if (kind !== "move" || !grip1) return;
        if (grip1.a === undefined) { const f = q => Math.abs(q) < 0.12 ? 0 : clamp(q, -1, 1); screen.side = f((x - grip1.x) / far); screen.ahead = f((grip1.y - y) / far); } else { let d = Math.atan2(y - cy, x - cx) - grip1.a; d = Math.atan2(Math.sin(d), Math.cos(d)); screen.yaw = Math.abs(d) < 0.06 ? 0 : clamp(d / 0.7, -1, 1); }
    });
    const way = view(ui.low, "line", "What is on its way to the robot", (g, w, h, c) => {
        const D = hd.delay, x0 = 14, x1 = w - 14, y = h * 0.5, size = clamp(w / 40, 13, 16), at = age => x0 + (x1 - x0) * clamp(age / D, 0, 1); word(g, "You push", x0, y - 28, c.text2, c.field, size, "left"); word(g, D ? "The picture shows it" : "The picture shows it at once", x1, y - 28, c.text2, c.field, size, "right");
        g.lineCap = "round"; g.strokeStyle = c.line2; g.lineWidth = 14; g.beginPath(); g.moveTo(x0, y); g.lineTo(x1, y); g.stroke(); if (!D) return;
        g.lineCap = "butt"; g.lineWidth = 14; let from = null, to = 0; const flush = () => { if (from !== null) { g.strokeStyle = c.ember; g.beginPath(); g.moveTo(at(from), y); g.lineTo(Math.max(at(to), at(from) + 2), y); g.stroke(); } from = null; };
        for (const q of [...hd.line].reverse()) { const age = hd.now - (q.at - D); if (q.grab) { flush(); g.fillStyle = c.text; g.beginPath(); g.arc(at(age), y, 8, 0, 7); g.fill(); continue; } if (from !== null && age - to > 0.12) flush(); if (from === null) from = Math.max(0, age - q.dt); to = age; } flush();
        const n = Math.ceil(D); for (let i = 1; i < n; i++) { g.fillStyle = c.text3; g.fillRect(at(i) - 0.5, y + 12, 1, 6); } word(g, `${D} s`, (x0 + x1) / 2, y + 28, c.text2, c.field, size);
    });
    const st = stat(ui.stats, "Time", { digits: 1, unit: "s", tone: "live" }), sp = stat(ui.stats, "Pushes", { digits: 0 }), sw = stat(ui.stats, "Waiting", { digits: 1, unit: "s", tone: "cold" });
    choice(ui.panel, "Delay", [[0, "None"], [1, "1 second"], [7, "7 seconds"]], delay(), x => { keep({ delay: +x || null }); fresh(); }); chips(ui.panel, "Settings", [["forecast", "Show the forecast"]], new Set(setup.forecast ? ["forecast"] : []), (k, x) => { keep({ forecast: x }); fresh(); });
    const lv = levers(ui.panel, may()), row = el("div", "row", ui.panel), gb = button(row, "Grab", () => { if (hd.ended === null && hd.began !== null) grab = true; }, "ember"), nx = button(row, "Next block", () => { S.at++; fresh(); }, "ember"); button(row, "Start again", () => fresh());
    const table = new Readings(ui.more, { title: "Your runs", file: "delay", max: 40, empty: "Every grab that holds is written down here.", columns: [{ key: "delay", name: "delay", csv: "delay_s", digits: 0 }, { key: "pushes", name: "pushes", digits: 0 }, { key: "waiting", name: "waiting", csv: "waiting_s", digits: 1 }, { key: "time", name: "time", csv: "time_s", digits: 1 }, { key: "help", name: "forecast" }] }); let filling = true; table.set(S.rows); filling = false; table.onChange = r => { if (!filling) S.rows = r; };
    const ran = (d, f) => S.rows.some(r => r.delay === d && (r.help === "yes") === f), check = tasks(ui.steps, [
        { text: "Bring the hand onto the outline and grab the block. First without a delay.", hint: "Pull the puck, or hold a button.", done: () => ran(0, false) || ran(0, true) },
        { text: "Now with 1 second, then with 7. How do you steer when the picture is late?", done: () => ran(1, false) && ran(7, false) },
        { text: "Turn on the forecast and do the 7 seconds again. What does it save?", hint: "It shows where the hand will be when every push has arrived.", done: () => ran(7, true) },
        { text: "Look at your run with 7 seconds and no forecast. Divide the waiting by 7. What have you counted?" },
    ], { keep: true });
    const fresh = () => { hd = new Hand(delay(), targetAt(S.at)); grab = false; missed = 0; letGo(); render(); };
    function render() {
        const over = hd.ended !== null, D = delay(); st.set(hd.began === null ? null : hd.time); sp.set(hd.pushes); sw.set(hd.began === null ? null : Math.max(0, hd.waiting)); gb.hidden = over; nx.hidden = !over;
        ui.tell(over ? `Got it after ${num(hd.time, 1)} s, with ${hd.pushes} ${hd.pushes === 1 ? "push" : "pushes"}.` : missed > 0 ? "The hand closed beside the block. Move it and grab again." : D ? `The picture shows what you did ${D} ${D === 1 ? "second" : "seconds"} ago.` : "Bring the hand onto the outline, then grab.", over ? "good" : missed > 0 ? "bad" : ""); v.ask(); pk.ask(); way.ask(); check();
    }
    act = { may, back: () => fresh(), main: () => (hd.ended === null ? gb : nx).click(), get hand() { return hd; }, grab() { grab = true; }, frame(dt, w) {
        u = w; lv.show(u); if (hd.ended !== null) return; const was = hd.missed; hd.tick(dt, u, grab); grab = false; missed = Math.max(0, missed - dt); if (hd.missed > was) missed = 4;
        if (hd.ended !== null) { S.rows.push({ delay: hd.delay, pushes: hd.pushes, waiting: Math.max(0, hd.waiting), time: hd.time, help: setup.forecast ? "yes" : "no" }); filling = true; table.set(S.rows); filling = false; S.rows = table.rows; say(`Got it after ${num(hd.time, 1)} seconds.`); render(); }
        else if (hd.began !== null || loudest(u)) render();
    } }; fresh();
}

/* ---- changing the activity, a real controller, and the keys ---- */

const RUN = { ways: waysAct, order: orderAct, reach: reachAct, late: lateAct };
function run(kind) { if (kind !== doing) keep({ name: null, big: null, measure: null, forecast: null, switch: null }); doing = kind; keep({ do: kind === ON ? null : kind }); letGo(); act = {}; RUN[kind](); globalThis.lab = { act, kept, controls, setup, sensor, model: { left, orders, needs, FAST }, where: act.where }; }

let before = 0;
controls.on("frame", (s, now) => {
    const dt = Math.min(0.1, Math.max(0, (now - before) / 1000)), dead = v => Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86; before = Math.max(before, now); hard = {};
    if (controls.source.kind !== "screen") { const pair = doing === "reach" && setup.switch && !setup.with ? act.may() : null; if (pair?.length) { hard[pair[0]] = dead(s.lx); hard[pair[1]] = dead(s.ly); } else Object.assign(hard, { side: dead(s.lx), ahead: dead(s.ly), rise: s.rt - s.lt, yaw: dead(s.rx), pitch: -dead(s.ry), roll: s.b.rb - s.b.lb }); }
    act.frame?.(dt, pushes(dt), now);
});
controls.on("press", k => { if (k === "a") act.main?.(); else if (k === "x") act.other?.(); else if (k === "back") act.back?.(); });

const KEYS = { a: ["side", -1], d: ["side", 1], w: ["ahead", 1], s: ["ahead", -1], r: ["rise", 1], f: ["rise", -1], arrowup: ["pitch", 1], arrowdown: ["pitch", -1], arrowleft: ["yaw", -1], arrowright: ["yaw", 1], q: ["roll", -1], e: ["roll", 1] };
addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input:not([type=radio]):not([type=checkbox]), textarea, select")) return; const k = e.key.toLowerCase(), to = KEYS[k]; if (to && k.startsWith("arrow") && e.target.closest?.("input")) return;
    if (to && act.may) { const m = act.may(); if (!m.includes(to[0])) return; if (!e.repeat) { down.set(to[0], to[1]); pulse.set(to[0], { d: to[1], left: 0.07 }); } e.preventDefault(); return; }
    if (e.target.closest?.("button, a, input")) { if (k === "0") act.back?.(); return; } if (k === "0") act.back?.(); else if (k === "x") act.other?.(); else if (k === "enter") act.main?.(); else return; e.preventDefault();
});
addEventListener("keyup", e => { const to = KEYS[e.key.toLowerCase()]; if (to) down.delete(to[0]); });
run(doing);
