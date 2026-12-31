/* The two dots lab: a remote with a camera, a bar that only shines, and what a program can work out from two points of light.
   Six things to do: see which way the dots go, measure photos of two paper dots, stand near and far, twist the remote, aim, and
   find out what one light too few or one too many does. */

import { Controls } from "../lib/input.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { sharpCanvas, colors } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, chips, slider, button, pairField, tasks, top, say, fmt, readNumber } from "../lib/ui.js";
import { K, HOME, LIMITS, PHOTO, see, gap, twist, across, up, middle, flip, believe, aimAt, farAway, twisted, rings, twoDots, ends } from "./model.js";
import { roomAbove, onRoomAbove, roomSide, onRoomSide, fromBehind, eye, screen, onScreen, photo, loupe, practicePhoto, ownPhoto, frame } from "./draw.js";

const controls = new Controls();
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), clamp = (v, [a, b]) => Math.max(a, Math.min(b, v)), num = v => fmt(v, 0).replace(/\B(?=(\d{3})+$)/g, ",");
const snap = (k, v) => { const [lo, hi, step] = LIMITS[k]; return clamp(+(Math.round(v / step) * step).toFixed(3), [lo, hi]); };
const ACTS = [["way", "Which way"], ["photo", "Photos"], ["far", "How far"], ["twist", "Twist"], ["aim", "Aim"], ["odd", "Odd lights"]];
let act = {}, doing = ACTS.some(a => a[0] === setup.do) ? setup.do : "way";

/* What a student has done stays when another activity is opened. */
const kept = {
    way: { pose: { ...HOME }, did: new Set() },
    far: { pose: { ...HOME }, rows: [], did: new Set(), solved: 0, turn: 0 },
    twist: { pose: { ...HOME, d: 1.75 }, did: new Set(), solved: 0, turn: 0, far: new Set() },
    aim: { pose: { ...HOME }, did: new Set(), hits: 0, turn: 0 },
    odd: { pose: { ...HOME }, on: new Set(["left", "right"]), did: new Set() },
    photo: { rows: { practice: [], own: [] }, pick: 1, marks: new Map(), did: new Set(), own: null, name: 0 },
};
for (const k of ["yaw", "pitch", "roll", "x", "y", "d"]) if (Number.isFinite(+setup[k]) && setup[k]) for (const a of ["way", "far", "twist", "odd"]) if (doing === a) kept[a].pose[k] = snap(k, +setup[k]);

/* ---- the parts that several activities share ---- */

function build() {
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage); word.setAttribute("aria-live", "polite"); let said = "";
    const room = el("div", "dots-scene dots-" + doing, stage), scene = doing === "aim" || doing === "photo" ? el("div", "dots-fit", room) : room; choice(el("div", "dots-tabs", hand), "What to do", ACTS, doing, go).root.querySelector("legend").className = "vh";
    return { scene, stats: el("div", "stats", hand), panel: el("div", "panel", hand), steps: el("div", "", notes), more: el("div", "", notes),
        tell(text, kind = "") { if (said === kind + text) return; said = kind + text; word.className = "word " + kind; word.textContent = text; } };
}

/* One drawing with its name over it. use(kind, x, y, w, h) hears a finger or a mouse on it. */
function view(root, css, name, draw, use) {
    const f = el("figure", "dots-view " + css, root), cap = el("figcaption", "", f, name), box = el("div", "dots-pic", f); box.setAttribute("role", "img"); box.setAttribute("aria-label", name); let size = [0, 0];
    const ask = sharpCanvas(box, (g, w, h) => { size = [w, h]; draw(g, w, h, colors()); });
    if (use) {
        let id = null; box.classList.add("live"); const tell = (e, kind) => { const r = box.getBoundingClientRect(); use(kind, e.clientX - r.left, e.clientY - r.top, ...size); };
        box.addEventListener("pointerdown", e => { if (e.button) return; id = e.pointerId; box.setPointerCapture(id); e.preventDefault(); tell(e, "down"); });
        box.addEventListener("pointermove", e => { if (e.pointerId === id) tell(e, "move"); else if (id === null && e.pointerType === "mouse") tell(e, "over"); });
        for (const k of ["pointerup", "pointercancel"]) box.addEventListener(k, e => { if (e.pointerId === id) { id = null; tell(e, k === "pointerup" ? "up" : "stop"); } });
        box.addEventListener("pointerleave", e => { if (id === null) tell(e, "leave"); });
    }
    return { box, ask, name(t) { box.setAttribute("aria-label", t); }, caption(t) { cap.textContent = t; }, root: f };
}

const NAMES = { yaw: ["Aim left, right", "°"], pitch: ["Aim down, up", "°"], roll: ["Twist", "°"], x: ["Move left, right", "m"], y: ["Move down, up", "m"], d: ["Distance", "m"] };
/* A slider for each way to move. Gives back a function that lets them follow a drag, a key or a controller. */
function sliders(root, pose, keys, moved, limits = {}) {
    const all = keys.map(k => { const [min, max, step] = limits[k] || LIMITS[k]; return [k, slider(root, NAMES[k][0], { min, max, step, value: pose[k], unit: NAMES[k][1], slim: true }, v => { pose[k] = v; moved(k); })]; });
    return () => { for (const [k, s] of all) if (Math.abs(s.value - pose[k]) > 1e-9) s.set(pose[k]); };
}
/* A finger in one of the two rooms: it takes the remote, or it shows the remote where to point. */
function roomHand(pose, read, moves, turns, moved, limits = {}) {
    let grip = "", hot = false, off = [0, 0]; const keepIn = (k, v) => clamp(snap(k, v), limits[k] || LIMITS[k]);
    return { get hot() { return hot; }, use(kind, x, y, w, h) {
        const p = read(x, y, w, h, pose); if (kind === "over") { const n = p.near; if (n !== hot) { hot = n; moved(null); } return; } if (kind === "leave") { if (hot) { hot = false; moved(null); } return; }
        if (kind === "down") { grip = p.near || !turns.length ? "move" : "turn"; off = moves.map(k => p[k] - pose[k]); hot = grip === "move"; if (!p.near && grip === "move") off = moves.map(() => 0); }
        if (kind === "up" || kind === "stop") { hot = false; grip = ""; return moved(null); }
        if (grip === "move") moves.forEach((k, i) => { pose[k] = keepIn(k, p[k] - off[i]); }); else for (const k of turns) pose[k] = keepIn(k, p[k]);
        moved("drag");
    } };
}
/* The dots of a pose, as the drawing of the camera's picture wants them. */
const dots = (pose, names = ["left", "right"]) => { const p = see(pose, names); return names.map((name, i) => ({ name, at: p[i] })); };
const pairOf = points => points[0].at && points[1].at ? (points[0].at[0] <= points[1].at[0] ? [points[0].at, points[1].at] : [points[1].at, points[0].at]) : null;
const seenOf = points => points.filter(p => p.at).map(p => p.name);
const said = points => { const l = points.filter(p => p.at).map(p => `(${p.at[0]}, ${p.at[1]})`); return l.length ? `The camera sees ${l.length === 1 ? "one dot" : l.length + " dots"} at ${l.join(" and ")}.` : "The camera sees no dot."; };

/* A question with a number for an answer. */
function ask(root, label, unit, check, next) {
    const f = el("form", "dots-ask", root), l = el("label", "", f, label), i = el("input", "field", f); i.type = "text"; i.inputMode = "decimal"; i.autocomplete = "off"; i.id = l.htmlFor = "ask"; if (unit) el("span", "", f, unit); const b = el("button", "ember", f, "Check"); b.type = "submit"; let done = false;
    f.addEventListener("submit", e => { e.preventDefault(); if (done) return next(); const v = readNumber(i.value); i.toggleAttribute("aria-invalid", !Number.isFinite(v)); if (Number.isFinite(v)) check(v); });
    return { root: f, input: i, extra: b, solved(last) { done = true; b.textContent = last ? "Start again" : "Next"; b.focus(); }, fresh() { done = false; i.value = ""; b.textContent = "Check"; } };
}

/* ---- Which way: six ways to move, four numbers ---- */

function way() {
    const { pose, did } = kept.way, ui = build(), home = dots(HOME).map(p => p.at); let sync = () => {};
    const sa = stat(ui.stats, "Left dot"), sb = stat(ui.stats, "Right dot"); ui.stats.classList.add("dots-pairs"); let points = dots(pose);
    const moved = () => { points = dots(pose); sync(); render(); }, a = roomHand(pose, onRoomAbove, ["x", "d"], ["yaw"], moved), b = roomHand(pose, onRoomSide, ["d", "y"], ["pitch"], moved), lights = ["left", "right"];
    const v1 = view(ui.scene, "above", "The room from above", (g, w, h, c) => roomAbove(g, w, h, c, { pose, lights, seen: seenOf(points), aim: true, hot: a.hot }), a.use);
    const v2 = view(ui.scene, "eye", "What the camera in the remote sees", (g, w, h, c) => eye(g, w, h, c, { points, pair: pairOf(points), coords: true, from: middle(...home), ghost: home, d: pose.d }));
    const v3 = view(ui.scene, "side", "The room from the side", (g, w, h, c) => roomSide(g, w, h, c, { pose, lights, seen: seenOf(points), aim: true, hot: b.hot }), b.use);
    sync = sliders(ui.panel, pose, ["yaw", "pitch", "roll", "x", "y", "d"], moved);
    button(el("div", "row", hand), "Back to the start", () => { Object.assign(pose, HOME); moved(); });
    const check = tasks(ui.steps, [
        { text: "Aim the remote left, then up. Which way do the dots go each time? Say it first.", hint: "Drag in a room to aim, or use a slider.", done: () => did.has("left") && did.has("up") },
        { text: "Twist the remote to the right, like a key. Which dot rises?", done: () => did.has("twist") },
        { text: "Step back to 4 meters. What happens to the gap between the dots?", done: () => did.has("back") },
        { text: "The two dots sit low and on the left. Where does the remote point? Say it, then try it.", done: () => did.has("corner") },
        { text: "Push the dots to the right without aiming left. Can the camera tell the two moves apart?", done: () => did.has("step") },
    ], { keep: true });
    function render() {
        const p = pairOf(points), m = p && middle(...p), n = seenOf(points).length, still = k => Math.abs(pose[k] - HOME[k]) < 0.01, note = (k, yes) => { if (yes) did.add(k); };
        note("left", pose.yaw <= -5); note("up", pose.pitch >= 4); note("twist", pose.roll >= 20 && !!p); note("back", pose.d >= 3.9 && did.has("twist")); note("corner", m && m[0] < 380 && m[1] < 300 && did.has("back")); note("step", m && m[0] > 600 && pose.yaw > -0.6 && did.has("corner"));
        for (const [s, q] of [[sa, points[0].at], [sb, points[1].at]]) s.set(q ? `${q[0]}, ${q[1]}` : "none");
        ui.tell(n === 2 ? (["yaw", "pitch", "roll", "x", "y", "d"].every(still) ? "Move the remote. Which way do the two dots go?" : "The camera sees both lights.") : n ? "One light has left the picture." : "The camera sees no light now.");
        for (const q of [v1, v2, v3]) q.ask(); v2.name("What the camera sees. " + said(points)); check();
    }
    moved(); act = { pose, moved, keys: ["yaw", "pitch", "roll", "x", "y", "d"], back: () => { Object.assign(pose, HOME); moved(); } };
}

/* ---- How far: distance times points stays the same ---- */

function far() {
    const S = kept.far, { pose, did } = S, ui = build(), near = { d: [0.5, 5, 0.05] }, quiz = farAway(setup.code || "dots"), times = () => !!setup.times, hidden = () => !!setup.hide; let points, sync = () => {}, wrong = false, right = false;
    const now = () => hidden() ? { ...HOME, d: quiz[S.turn % 5] } : pose, moved = () => { points = dots(now()); sync(); render(); };
    const h1 = roomHand(pose, onRoomAbove, ["d"], [], moved, near);
    const v1 = view(ui.scene, "above", "The room from above", (g, w, h, c) => roomAbove(g, w, h, c, { pose: now(), lights: ["left", "right"], seen: seenOf(points), wall: true, far: true, hot: h1.hot, hidden: hidden() && !right }), (...a) => { if (!hidden()) h1.use(...a); });
    const v2 = view(ui.scene, "eye", "What the camera in the remote sees", (g, w, h, c) => eye(g, w, h, c, { points, pair: pairOf(points), gap: !hidden() || right, coords: true, d: now().d }));
    const v3 = view(ui.scene, "graph", "Points between the dots", () => {}); v3.box.replaceChildren(); v3.box.classList.add("dots-chart");
    const chart = new Chart(v3.box, { x: { min: 0, max: 5.2, step: 1, name: "Distance", unit: "m" }, y: { min: 0, max: 700, step: 200 }, label: "Points between the dots against distance" });
    const sd = stat(ui.stats, "Distance", { unit: "m" }), sp = stat(ui.stats, "Points", { digits: 0, tone: "live" }), sk = stat(ui.stats, "Product", { digits: 0, tone: "cold" });
    const move = el("div", "", ui.panel); sync = sliders(move, pose, ["d"], moved, near); const row = el("div", "row tight dots-steps", move); for (const m of [1, 2, 3, 4, 5]) button(row, m + " m", () => { pose.d = m; moved(); }).classList.add("dots-meter");
    const go1 = el("div", "row", move); button(go1, "Write it down", () => save(), "ember");
    const q = ask(ui.panel, "Your distance", "m", v => { const d = now().d, off = Math.abs(v - d); if (off <= 0.1 + 1e-9) { right = true; wrong = false; S.solved++; did.add("solved" + S.turn); q.solved(S.turn % 5 === 4); } else wrong = true; S.said = v; render(); }, () => { S.turn++; right = wrong = false; q.fresh(); moved(); q.input.focus(); });
    chips(ui.panel, "Settings", [["times", "Multiply the two"], ["curve", "Curve"], ["hide", "Hide the room"]], new Set(["times", "curve", "hide"].filter(k => setup[k])), (k, v) => { keep({ [k]: v }); if (k === "times" && v) did.add("times"); if (k === "hide") { right = wrong = false; q.fresh(); } moved(); });
    const table = new Readings(ui.more, { title: "What you wrote down", file: "two-dots", max: 40, empty: "Press Write it down, and the numbers stay here.", columns: [{ key: "d", name: "meters", digits: 2 }, { key: "p", name: "points", digits: 0 }, { key: "k", name: "product", digits: 0 }] });
    table.set(S.rows); table.onChange = r => { S.rows = r; moved(); };
    const has = d => S.rows.some(r => Math.abs(r.d - d) < 0.001), save = () => { if (hidden() || !pairOf(points)) return; const d = +pose.d.toFixed(2), p = Math.round(gap(...pairOf(points))); if (times()) did.add("times"); const old = S.rows.filter(r => Math.abs(r.d - d) > 0.001); table.set([...old, { d, p, k: d * p }].sort((a, b) => a.d - b.d)); say(`Written down: ${fmt(d, 2)} meters, ${p} points.`); };
    const check = tasks(ui.steps, [
        { text: "Write down the points at 1, 2 and 4 meters. What does twice the distance do to them?", done: () => has(1) && has(2) && has(4) },
        { text: "Say how many points there will be at 3 meters. Then try it.", done: () => has(3) || did.has("3") },
        { text: "Turn on Multiply the two. Then walk back and forth.", done: () => did.has("times") && did.has("walk") },
        { text: "Hide the room. Work out three distances from the two dots alone.", hint: "Subtract the first numbers of the two dots. Then divide.", done: () => S.solved > 2 },
    ], { keep: true });
    function render() {
        const p = pairOf(points), g = p ? Math.round(gap(...p)) : null, h = hidden(), d = now().d; if (has(1) && has(2) && has(4) && Math.abs(pose.d - 3) < 0.001) did.add("3"); if (times() && !h) { S.low = Math.min(S.low ?? d, d); S.high = Math.max(S.high ?? d, d); if (S.high - S.low > 1.5) did.add("walk"); } else S.low = S.high = undefined;
        sk.root.hidden = !times(); sd.set(h && !right ? "?" : d); sp.set(h && !right ? "?" : g); sk.set(h && !right ? "?" : g * d); table.root.classList.toggle("no-last", !times()); move.hidden = h; q.root.hidden = !h;
        chart.axis({}, { max: Math.max(400, ...S.rows.map(r => r.p), h ? 0 : g || 0) > 400 ? 700 : 400, step: Math.max(400, ...S.rows.map(r => r.p), h ? 0 : g || 0) > 400 ? 200 : 100 });
        chart.layers = [...(setup.curve ? [{ kind: "fn", f: x => x > 0.35 ? K / x : NaN, color: "cold", dash: true }] : []), { kind: "dots", points: S.rows.map(r => [r.d, r.p]), color: "cold", r: 5.5 }, ...(g && (!h || right) ? [{ kind: "dots", points: [[d, g]], color: "ember", r: 7 }] : [])];
        if (!h) ui.tell("How many points lie between the two dots? Step back and see."); else ui.tell(right ? `It is ${fmt(d, 2)} m. You said ${fmt(S.said, 2)} m.` : wrong ? `Not ${fmt(S.said, 2)} m. How many points lie between the dots? Then 346 divided by them.` : `Room ${S.turn % 5 + 1} of 5. How far from the bar is the remote?`, right ? "good" : wrong ? "bad" : "");
        for (const v of [v1, v2]) v.ask(); v2.name("What the camera sees. " + said(points)); check();
    }
    moved(); act = { pose, moved, keys: ["d"], limits: near, main: () => hidden() ? q.root.requestSubmit() : save(), back: () => { pose.d = 2; moved(); } };
}

/* ---- Twist: the angle of the line between the dots ---- */

function twistAct() {
    const S = kept.twist, { pose, did } = S, ui = build(), near = { d: [1, 5, 0.05] }, quiz = twisted(setup.code || "dots"), hidden = () => !!setup.hide; let points, sync = () => {}, right = false, wrong = false;
    const now = () => hidden() ? { ...HOME, ...quiz[S.turn % 5] } : pose, moved = () => { points = dots(now()); sync(); render(); };
    const v1 = view(ui.scene, "behind", "The remote from behind", (g, w, h, c) => fromBehind(g, w, h, c, { roll: now().roll, hidden: hidden() && !right }), (kind, x, y, w, h) => { if (hidden() || !["down", "move"].includes(kind)) return; pose.roll = clamp(Math.round(Math.atan2(x - w / 2, h / 2 - y) * 180 / Math.PI), LIMITS.roll); moved(); });
    const v2 = view(ui.scene, "eye", "What the camera in the remote sees", (g, w, h, c) => eye(g, w, h, c, { points, pair: pairOf(points), coords: !setup.triangle, triangle: !!setup.triangle, protractor: !!setup.arc, d: now().d })), sum = el("p", "dots-sum", ui.scene);
    const sa = stat(ui.stats, "Across", { digits: 0, tone: "cold" }), su = stat(ui.stats, "Up", { digits: 0, tone: "cold" }), st = stat(ui.stats, "Up ÷ across", { digits: 2 });
    const move = el("div", "", ui.panel); sync = sliders(move, pose, ["roll", "d"], moved, near);
    const q = ask(ui.panel, "Your angle", "°", v => { const r = now().roll; if (Math.abs(Math.abs(v) - Math.abs(r)) <= 2 && side === (r > 0 ? "right" : "left")) { right = true; wrong = false; S.solved++; q.solved(S.turn % 5 === 4); } else wrong = Math.abs(Math.abs(v) - Math.abs(r)) <= 2 ? "side" : "angle"; S.said = v; render(); }, () => { S.turn++; right = wrong = false; q.fresh(); moved(); q.input.focus(); });
    let side = "right"; const way = choice(el("div", "dots-side", q.root), "Twisted to the", [["left", "Left"], ["right", "Right"]], side, v => { side = v; });
    chips(ui.panel, "Settings", [["arc", "Protractor"], ["triangle", "Triangle"], ["hide", "Hide the remote"]], new Set(["arc", "triangle", "hide"].filter(k => setup[k])), (k, v) => { keep({ [k]: v }); if (k === "hide") { right = wrong = false; q.fresh(); } moved(); });
    const check = tasks(ui.steps, [
        { text: "Twist the remote 30 degrees to the right. Which dot is higher now?", hint: "Drag the remote around, or use the slider.", done: () => did.has("30") },
        { text: "Put the protractor on the dots. Compare its angle with the remote's.", done: () => did.has("arc") },
        { text: "Turn on the triangle. How does up divided by across change when you twist more?", done: () => did.has("triangle") },
        { text: "Walk to another distance. Does the angle change with it?", done: () => did.has("walk") },
        { text: "Hide the remote. Work out two twists from the dots alone.", hint: "Subtract to get across and up. Then use the protractor or tan⁻¹.", done: () => S.solved > 1 },
    ], { keep: true });
    function render() {
        const p = pairOf(points), a = p && across(...p), u = p && up(...p), h = hidden(), tilted = !h && Math.abs(pose.roll) >= 10, show = !h || !!setup.triangle;
        if (!h && Math.abs(pose.roll - 30) < 2.5) did.add("30"); if (tilted && setup.arc) did.add("arc"); if (setup.triangle && !h) { S.turns = Math.max(S.turns || 0, Math.abs(pose.roll)); if (S.turns >= 40) did.add("triangle"); } if (tilted) { S.far.add(Math.round(pose.d)); if (S.far.size > 1) did.add("walk"); }
        sa.set(p && show ? a : null); su.set(p && show ? u : null); st.set(p && show && a ? u / a : null); move.hidden = h; q.root.hidden = !h; const t = p ? twist(...p) : 0;
        sum.replaceChildren(); if (p && setup.triangle && a) { el("span", "", sum, `${num(Math.abs(u))} ÷ ${num(a)} = ${fmt(Math.abs(u) / a, 2)}`); if (!h || right) el("b", "", sum, `tan⁻¹(${fmt(Math.abs(u) / a, 2)}) = ${fmt(Math.abs(t), 0)}°`); }
        if (!h) ui.tell(Math.abs(pose.roll) < 1 ? "Twist the remote. What do the two dots do?" : `The remote is twisted ${Math.abs(pose.roll)}° to the ${pose.roll > 0 ? "right" : "left"}.`); else { const r = now().roll; ui.tell(right ? `Yes, ${Math.abs(r)}° to the ${r > 0 ? "right" : "left"}.` : wrong === "side" ? "The angle fits. Which way is it twisted?" : wrong ? `Not ${fmt(S.said, 0)}°. Lay the protractor on the dots, or divide up by across.` : `Remote ${S.turn % 5 + 1} of 5. How far is it twisted?`, right ? "good" : wrong ? "bad" : ""); }
        for (const v of [v1, v2]) v.ask(); v2.name("What the camera sees. " + said(points)); check();
    }
    moved(); act = { pose, moved, keys: ["roll", "d"], limits: near, main: () => hidden() && q.root.requestSubmit(), back: () => { Object.assign(pose, HOME, { d: 1.75 }); moved(); } };
}

/* ---- Aim: the middle of the two dots, turned around ---- */

function aim() {
    const S = kept.aim, { pose, did } = S, ui = build(), list = rings(setup.code || "dots"), quiz = twoDots(setup.code || "dots"), turned = () => !setup.raw, numbers = () => !!setup.num; let points, at = null, sync = () => {}, said_ = "", kind = "", which = 0;
    const show = (p, k = 0) => `(${fmt(p[0], p[0] % 1 ? 1 : 0)}, ${fmt(p[1], p[1] % 1 ? 1 : 0)})`, ring = () => list[S.turn % 5];
    const moved = k => { points = dots(pose); const p = pairOf(points); if (p) at = turned() ? flip(middle(...p)) : middle(...p); if (k) { said_ = ""; kind = ""; } sync(); render(); };
    const reach = (x, y) => { const y1 = clamp(y, [0, 767]), x1 = clamp(x, [0, 1023]), a = aimAt([x1, y1]); pose.yaw = clamp(a.yaw, LIMITS.yaw); pose.pitch = clamp(a.pitch, LIMITS.pitch); };
    const tv = view(ui.scene, "tv", "The TV, with a pointer and a ring", (g, w, h, c) => screen(g, w, h, c, { ring: ring(), at, hand: turned() ? null : [1023 - middle0(pose)[0], 767 - middle0(pose)[1]] }), (k, x, y, w, h) => { if (k === "leave" || k === "stop") return; if (k === "up") return shoot(); reach(...onScreen(x, y, w, h)); moved("aim"); });
    const middle0 = q => { const p = pairOf(dots(q)); return p ? middle(...p) : [511.5, 383.5]; };
    const cam = view(ui.scene, "eye", "What the camera sees", (g, w, h, c) => eye(g, w, h, c, { points, pair: pairOf(points), middle: true, d: pose.d })), sum = el("div", "dots-sum dots-how", ui.scene);
    const sh = stat(ui.stats, "Rings", { digits: 0, tone: "live" }), sm = stat(ui.stats, "Middle", {}), sp = stat(ui.stats, "Pointer", { tone: "cold" }); ui.stats.classList.add("dots-pairs");
    const go1 = el("div", "row", ui.panel); button(go1, "Press", () => shoot(), "ember"); button(go1, "Start again", () => { S.hits = S.turn = 0; moved("again"); }); sync = sliders(el("div", "", ui.panel), pose, ["yaw", "pitch"], () => moved("aim"));
    chips(ui.panel, "Settings", [["turn", "The program turns it around"], ["num", "Show the numbers"]], new Set([...(setup.raw ? [] : ["turn"]), ...(setup.num ? ["num"] : [])]), (k, v) => { keep(k === "turn" ? { raw: !v } : { num: v }); if (k === "num" && v) did.add("num"); moved("set"); });
    const work = el("div", "panel dots-work", ui.more); el("h2", "", work, "Work one out"); const say2 = el("p", "", work), pf = pairField(work, ["x", "y"], (x, y) => { const [a, b] = quiz[which], t = flip(middle(a, b)), ok = Math.abs(x - t[0]) <= 1 && Math.abs(y - t[1]) <= 1; note.textContent = ok ? `Yes. The middle is ${show(middle(a, b))}, and turned around it is ${show(t)}.` : "Not yet. First the middle of the two dots, then 1,023 minus x and 767 minus y."; note.className = ok ? "dots-yes" : "dots-no"; if (ok) { did.add("work"); which = (which + 1) % quiz.length; setTimeout(pose_, 60); } check(); }, 0), note = el("p", "quiet", work); note.setAttribute("aria-live", "polite"); pf.root.querySelector("button").textContent = "Check";
    const pose_ = () => { say2.textContent = `Dots at ${show(quiz[which][0])} and ${show(quiz[which][1])}. Where is the pointer?`; }; pose_();
    const shoot = () => { const r = ring(); if (!at || !r) return; const off = Math.hypot(at[0] - r[0], at[1] - r[1]); if (off <= 46) { S.hits++; S.turn++; if (turned()) S.right = (S.right || 0) + 1; else did.add("raw"); said_ = off <= 22 ? "In the middle ring." : "In the ring."; kind = "good"; } else { said_ = "Outside of the ring."; kind = ""; } moved(); };
    const check = tasks(ui.steps, [
        { text: "Bring the pointer into the ring and press. Do that five times.", hint: "Move over the TV and click, or use a stick and button A.", done: () => (S.right || 0) > 4 },
        { text: "Turn off The program turns it around. Hit one ring that way.", done: () => did.has("raw") },
        { text: "Turn it on again and show the numbers. How does the program get from the dots to the pointer?", done: () => did.has("num") && turned() && did.has("raw") },
        { text: "Work one out for two dots that you don't see.", done: () => did.has("work") },
    ], { keep: true });
    function render() {
        const p = pairOf(points), m = p && middle(...p); sh.set(S.hits); const n = numbers(); sm.root.hidden = sp.root.hidden = !n; sm.set(m ? show(m).slice(1, -1) : "none"); sp.set(at ? show(at).slice(1, -1) : "none"); sum.replaceChildren(); sum.hidden = !n; ui.scene.classList.toggle("alone", !n);
        if (n && p) { const [a, b] = p, step = (tag, ...parts) => { const r = el(tag, "", sum); for (const t of parts) r.append(el("span", "nb", null, t), el("wbr")); }; step("span", `Dots ${show(a)}`, ` and ${show(b)}`); step("span", `Middle ${show(m)}`); step("b", ...turned() ? [`(1,023 − ${show(m).slice(1).split(",")[0]},`, ` 767 − ${fmt(m[1], m[1] % 1 ? 1 : 0)})`, ` = ${show(flip(m))}`] : ["The pointer goes", ` to ${show(m)}`]); }
        ui.tell(said_ || (p ? turned() ? "Bring the pointer into the ring and press." : "Now the pointer goes where the middle of the dots goes." : "One light has left the picture, so the pointer stands still."), kind); tv.ask(); cam.ask(); cam.name("What the camera sees. " + said(points)); check();
    }
    moved(); act = { pose, moved: () => moved("aim"), keys: ["yaw", "pitch"], main: shoot, back: () => { pose.yaw = pose.pitch = 0; moved("aim"); } };
}

/* ---- Odd lights: one too few, one too many, and a remote upside down ---- */

function odd() {
    const S = kept.odd, { pose, on, did } = S, ui = build(), all = ["left", "right", "lamp"]; let points, sync = () => {};
    if (setup.lights) { on.clear(); for (const k of setup.lights.split(".")) if (all.includes(k)) on.add(k); }
    const real = () => ({ ...pose, roll: setup.over ? 180 : 0 }), moved = () => { points = dots(real(), all).map(p => on.has(p.name) ? p : { ...p, at: null }); sync(); render(); }, h1 = roomHand(pose, onRoomAbove, ["x", "d"], ["yaw"], moved);
    const v1 = view(ui.scene, "above", "The room from above", (g, w, h, c) => roomAbove(g, w, h, c, { pose, lights: [...on], seen: seenOf(points), aim: true, lamp: true, hot: h1.hot }), h1.use);
    const v2 = view(ui.scene, "eye", "What the camera in the remote sees", (g, w, h, c) => { const b = believe(points.map(p => p.at)); eye(g, w, h, c, { points, pair: b.n > 1 ? b.pair : null, gap: b.n > 1, coords: true, d: pose.d }); });
    const belief = el("div", "dots-belief", ui.scene), t = el("table", "table", belief), head = el("tr", "", el("thead", "", t)); for (const x of ["", "The program says", "True", ""]) el("th", "", head, x).scope = "col"; const body = el("tbody", "", t); const rows = ["Aims at", "Distance", "Twist"].map(x => { const r = el("tr", "", body); el("th", "", r, x).scope = "row"; return [1, 2, 3].map(() => el("td", "", r)); }); el("p", "quiet", belief, "Its rule: take the two dots that are farthest left. They are the bar.");
    chips(ui.panel, "Lights and remote", [["left", "Left light"], ["right", "Right light"], ["lamp", "Lamp"], ["over", "Upside down"]], new Set([...on, ...(setup.over ? ["over"] : [])]), (k, v) => { if (k === "over") keep({ over: v }); else { v ? on.add(k) : on.delete(k); keep({ lights: on.size === 2 && !on.has("lamp") ? null : [...on].join(".") || "none" }); } moved(); });
    sync = sliders(ui.panel, pose, ["yaw", "d"], moved); button(el("div", "row", hand), "Back to the start", () => { Object.assign(pose, HOME); moved(); }); const sn = stat(ui.stats, "Dots in the picture", { digits: 0, tone: "live" });
    const check = tasks(ui.steps, [
        { text: "Turn one light off. Which answers does the program lose?", done: () => did.has("one") },
        { text: "Turn both on, and the lamp too. What does the program believe now?", hint: "A lamp or the sun can shine like this.", done: () => did.has("three") },
        { text: "Turn the lamp off and the remote upside down. Does the program notice?", done: () => did.has("over") },
        { text: "When you go close, both lights leave the picture. At what distance? Work it out, then try it.", hint: "The picture is 1,024 points wide.", done: () => did.has("close") },
    ], { keep: true });
    function render() {
        const p = points.map(q => q.at), b = believe(p), truth = believe(see({ ...HOME, ...pose, roll: 0 })), n = b.n, two = on.has("left") && on.has("right") && !on.has("lamp"), over = !!setup.over; sn.set(n);
        if (n === 1 && !on.has("lamp") && (!on.has("left") || !on.has("right"))) did.add("one"); if (n === 3) did.add("three"); if (over && n === 2 && two) did.add("over"); if (two && !p[0] && !p[1] && pose.d < 0.4 && Math.abs(pose.yaw) < 3 && Math.abs(pose.x) < 0.1) did.add("close");
        const place = q => q ? `${num(q[0])}, ${num(q[1])}` : "can't tell", say3 = (cells, claim, true_, ok) => { cells[0].textContent = claim; cells[1].textContent = true_; cells[2].textContent = claim === "can't tell" ? "no answer" : ok ? "right" : "wrong"; cells[2].className = claim === "can't tell" ? "" : ok ? "dots-yes" : "dots-no"; };
        const real_ = truth.aim ? (over ? flip(middle(...truth.pair)).map((v, i) => v) : truth.aim) : null; say3(rows[0], place(b.aim), place(real_), b.aim && real_ && Math.hypot(b.aim[0] - real_[0], b.aim[1] - real_[1]) < 12); say3(rows[1], b.distance ? fmt(b.distance, 2) + " m" : "can't tell", fmt(pose.d, 2) + " m", b.distance && Math.abs(b.distance - pose.d) < 0.03 * pose.d + 0.02); say3(rows[2], b.twist === null ? "can't tell" : `${num(Math.abs(b.twist))}°${Math.abs(b.twist) > 1 ? b.twist > 0 ? " right" : " left" : ""}`, over ? "180°" : "0°", b.twist !== null && Math.abs(b.twist - (over ? 180 : 0)) < 2);
        ui.tell(n === 0 ? "No light in the picture. The program knows nothing." : n === 1 ? "One dot has no gap and no line." : n === 3 ? "Three dots. Which two are the bar?" : over ? "The remote is upside down. The two dots look as before." : "Two dots, three answers. Change a light."); for (const v of [v1, v2]) v.ask(); v2.name("What the camera sees. " + said(points)); check();
    }
    moved(); act = { pose, moved, keys: ["yaw", "x", "d"], back: () => { Object.assign(pose, HOME); moved(); } };
}

/* ---- Photos: two paper dots 20 cm apart, and the points between them ---- */

/* how wide the text in an element is, in em */
const ems = e => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect().width / parseFloat(getComputedStyle(e).fontSize); };

function photos() {
    const S = kept.photo, { did } = S, ui = build(), times = () => !!setup.times, own = () => S.pick === "own", set = () => own() ? "own" : "practice", src = () => own() ? S.own : prints[S.pick - 1]; let turn = 0, warn = "";
    if (setup.photo && !S.asked) S.pick = setup.photo === "own" ? "own" : clamp(+setup.photo || 1, [1, 5]); S.asked = true;
    const key = () => own() ? "own" + S.name : S.pick, marks = () => { if (!S.marks.has(key())) S.marks.set(key(), [null, null]); return S.marks.get(key()); }, points = () => { const [a, b] = marks(); return a && b ? Math.round(Math.hypot(a[0] - b[0], a[1] - b[1])) : null; };
    const span = () => { const p = points(), s = src(); return s ? Math.max(36, Math.min(s.wide / 9, p ? p * 0.42 : s.wide / 20)) : 100; }, put = (i, x, y) => { const s = src(); if (!s) return; marks()[i] = [clamp(Math.round(x), [0, s.wide - 1]), clamp(Math.round(y), [0, s.high - 1])]; turn = i; warn = ""; };
    let grip = null, last = null;
    const big = view(ui.scene, "photo", "The photo", (g, w, h, c) => photo(g, w, h, c, { src: src(), marks: marks() }), (kind, x, y, w, h) => {
        const s = src(); if (!s || kind === "over" || kind === "leave") return; const f = frame(w, h, s), q = [(x - f.x) / f.k, (y - f.y) / f.k], [a, b] = marks(); if (kind === "down") { if (q[0] < 0 || q[1] < 0 || q[0] >= s.wide || q[1] >= s.high) return; const far_ = m => m ? Math.hypot(m[0] - q[0], m[1] - q[1]) : 1e9; grip = !a ? 0 : !b ? (far_(a) * f.k < 5 ? 0 : 1) : far_(a) <= far_(b) ? 0 : 1; }
        if (grip !== null && (kind === "down" || kind === "move")) { put(grip, ...q); render(); } if (kind === "up" || kind === "stop") { grip = null; render(); }
    });
    const small = [0, 1].map(i => {
        const v = view(ui.scene, "loupe l" + "ab"[i], i ? "Dot B, larger" : "Dot A, larger", (g, w, h, c) => loupe(g, w, h, c, { src: src(), mark: marks()[i], span: span() * w / Math.max(w, 1), i }), (kind, x, y, w) => {
            const m = marks()[i], k = w / span(); if (!m) return; if (kind === "down") { last = [x, y, 0, ...m, span()]; turn = i; } if (!last) return;
            if (kind === "move") { last[2] += Math.hypot(x - last[0], y - last[1]) > 3 ? 1 : 0; if (last[2]) { put(i, last[3] - (x - last[0]) / (w / last[5]), last[4] - (y - last[1]) / (w / last[5])); render(); } }
            if (kind === "up") { if (!last[2]) put(i, m[0] + (x - w / 2) / k, m[1] + (y - w / 2) / k); last = null; render(); } if (kind === "stop") last = null; });
        v.box.tabIndex = 0; v.box.setAttribute("role", "application"); v.box.addEventListener("keydown", e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], s = src(); if (!d || !s) return; e.preventDefault(); e.stopPropagation(); const m = marks()[i] || [s.wide / 2, s.high / 2], n = e.shiftKey ? Math.round(s.wide / 160) : 1; put(i, m[0] + d[0] * n, m[1] + d[1] * n); render(); });
        return v;
    });
    const bars = el("div", "dots-bars", ui.scene), pickRow = el("div", "dots-pick", ui.panel), pick = choice(pickRow, "Practice photos, drawn for this lab", [...PHOTO.list.map(p => [p.d, p.d + " m"]), ["own", "Yours"]], S.pick, v => { S.pick = v === "own" ? v : +v; warn = ""; keep({ photo: S.pick === 1 ? null : S.pick }); render(); });
    const file = el("div", "dots-file", ui.panel), fl = el("label", "dots-open", file, "Open a photo"), fi = el("input", "vh", fl); fi.type = "file"; fi.accept = "image/*"; const dl = el("label", "", file, "Taken from"), di = el("input", "field", dl); di.type = "text"; di.inputMode = "decimal"; di.autocomplete = "off"; el("span", "", dl, "m");
    fi.addEventListener("change", async () => {
        const f = fi.files[0]; if (!f) return; const img = new Image(); img.src = URL.createObjectURL(f); fi.value = "";
        try { await img.decode(); } catch { warn = "This browser can't open that picture. Save it as a JPEG and try again."; URL.revokeObjectURL(img.src); return render(); }
        S.name++; S.own = ownPhoto(img); const r = S.rows.own.at(-1); warn = r && r.wide !== S.own.wide ? `This photo is ${num(S.own.wide)} points wide, and the last one was ${num(r.wide)}. Compare only photos of one size.` : ""; turn = 0; di.value = ""; render();
    });
    di.addEventListener("change", () => render()); const row = el("div", "row", ui.panel), saver = button(row, "Write it down", () => save(), "ember"); button(row, "Take the crosses off", () => { S.marks.set(key(), [null, null]); warn = ""; render(); });
    chips(ui.panel, "Settings", [["times", "Multiply the two"]], new Set(setup.times ? ["times"] : []), (k, v) => { keep({ [k]: v }); render(); });
    const sd = stat(ui.stats, "Distance", { unit: "m", digits: 2 }), sp = stat(ui.stats, "Points", { digits: 0, tone: "live" }), sk = stat(ui.stats, "Product", { digits: 0, tone: "cold" });
    const table = new Readings(ui.more, { title: "Photos", file: "two-dots-photos", max: 40, empty: "Press Write it down, and the numbers stay here.", columns: [{ key: "d", name: "meters", digits: 2 }, { key: "p", name: "points", digits: 0 }, { key: "k", name: "product", digits: 0 }] }), dist = () => own() ? readNumber(di.value) : S.pick; let filling = false;
    const fill = () => { filling = true; table.set(S.rows[set()]); filling = false; }; table.onChange = r => { if (filling) return; S.rows[set()] = r; render(); };
    const save = () => { const d = dist(), p = points(); if (p === null) { warn = "Put a cross on each of the two dots first."; return render(); } if (!(d > 0)) { warn = "Type the distance from which you took the photo."; di.focus(); return render(); } S.rows[set()] = [...S.rows[set()].filter(r => Math.abs(r.d - d) > 0.001), { d, p, k: d * p, wide: src().wide }].sort((a, b) => a.d - b.d); say(`Written down: ${fmt(d, 2)} meters, ${p} points.`); fill(); render(); };
    const near = d => { const r = S.rows.practice.find(q => q.d === d); return r && Math.abs(r.p - PHOTO.list[d - 1].points) <= 0.03 * PHOTO.list[d - 1].points + 2; }, check = tasks(ui.steps, [
        { text: "Tap the middle of both dots, 1 meter away. Write it down.", hint: "Tap in the two large pieces until each cross sits in the middle.", done: () => near(1) || S.rows.own.length > 0 },
        { text: "How many points will it be at 2 meters? Say it. Then measure 2, 3 and 4 meters.", done: () => near(2) && near(3) && near(4) || S.rows.own.length > 2 },
        { text: "Turn on Multiply the two. What stays the same?", done: () => times() && S.rows[set()].length > 2 },
        { text: "Work out the points at 5 meters. Then open that photo.", done: () => near(5) || S.rows.own.length > 3 },
        { text: "Which number belongs to your own phone?", hint: "Choose Yours, and open your photos one after the other.", done: () => S.rows.own.length > 1 },
    ], { keep: true });
    function render() {
        const s = src(), [a, b] = marks(), p = points(), d = dist(), n = S.rows[set()]; file.hidden = !own(); sk.root.hidden = !times(); sd.set(d > 0 ? d : null); sp.set(p); sk.set(p && d > 0 ? p * d : null); table.root.classList.toggle("no-last", !times()); table.head.textContent = own() ? "Your photos" : "Practice photos"; saver.disabled = !s;
        ui.tell(warn || (!s ? "Open a photo of your two paper dots. It stays on this device." : !a ? "Tap the middle of one dot." : !b ? "Now tap the middle of the other dot." : `${num(p)} points from A to B.`), warn ? "bad" : "");
        big.caption(own() ? s ? `Your photo, ${num(s.wide)} points wide` : "Your photo" : `Practice photo from ${S.pick} m, ${num(PHOTO.wide)} points wide`); big.box.classList.toggle("empty", !s); big.ask(); for (const v of small) v.ask(); big.name(`A photo of a wall with two paper dots. ${p ? `${p} points from A to B.` : ""}`); small.forEach((v, i) => v.name(`Dot ${"AB"[i]}, larger. ${marks()[i] ? `The cross is at ${marks()[i].join(", ")}.` : "No cross yet."} Arrow keys move the cross by one point, with Shift farther.`));
        bars.replaceChildren(); const most = Math.max(1, ...n.map(r => r.p)); for (const r of n.slice(0, 6)) { const l = el("div", "", bars); el("span", "", l, `${fmt(r.d, Number.isInteger(r.d) ? 0 : 2)} m`); const i = el("i", "", l); i.style.setProperty("--share", r.p / most); const t = fmt(r.d, Number.isInteger(r.d) ? 0 : 2), n = el("b", "", l, num(r.p)); if (times()) el("small", "", n, ` × ${t} = ${num(r.k)}`); } const texts = [...bars.children].map(l => [ems(l.firstChild), ems(l.lastChild)]); bars.style.setProperty("--long", Math.max(0, ...texts.map(t => t[1]))); bars.style.setProperty("--line", Math.max(1, ...texts.map(t => t[0] + t[1]))); check();
    }
    const prints = photos.prints ||= PHOTO.list.map(practicePhoto); fill(); render(); act = { main: save, points, marks, put: (i, x, y) => { put(i, x, y); render(); }, back: () => {} };
}

/* ---- changing the activity, a real controller, and the keys ---- */

const RUN = { way, photo: photos, far, twist: twistAct, aim, odd };
function go(kind) { if (kind !== doing) keep({ hide: null, raw: null, over: null, lights: null }); doing = kind; keep({ do: kind === "way" ? null : kind }); RUN[kind](); globalThis.lab = { controls, act, kept, K, ends, PHOTO }; }

/* A real controller: the left stick aims, the right one twists, the triggers walk, the cross takes steps to the side. */
const was = { lean: false, turn: false }; let before = 0;
controls.on("frame", (s, now) => {
    const dt = Math.min(0.1, Math.max(0, (now - before) / 1000)); before = now; if (controls.source.kind === "screen" || !act.pose) return; const { pose, keys } = act, has = k => keys.includes(k) && !(setup.hide && (doing === "far" || doing === "twist")); let hit = false; const lim = k => act.limits?.[k] || LIMITS[k];
    const lean = Math.hypot(s.lx, s.ly) > 0.12, turn = Math.abs(s.rx) > 0.15; if ((lean || was.lean) && (has("yaw") || has("pitch"))) { if (has("yaw")) pose.yaw = lean ? s.lx * lim("yaw")[1] : 0; if (has("pitch")) pose.pitch = lean ? s.ly * lim("pitch")[1] : 0; hit = true; } was.lean = lean;
    if ((turn || was.turn) && has("roll")) { pose.roll = turn ? Math.round(s.rx * 90) : 0; hit = true; } was.turn = turn; const walk = s.lt - s.rt; if (Math.abs(walk) > 0.05 && has("d")) { act.at = clamp((act.at !== undefined && Math.abs(act.at - pose.d) < 0.06 ? act.at : pose.d) + walk * 1.6 * dt, lim("d")); pose.d = snap("d", act.at); hit = true; }
    for (const [k, a, b, v] of [["x", "right", "left", 0.7], ["y", "up", "down", 0.6]]) { const q = s.b[a] - s.b[b]; if (q && has(k)) { pose[k] = clamp(pose[k] + q * v * dt, lim(k)); hit = true; } } if (hit) act.moved();
});
controls.on("press", k => { if (k === "a") act.main?.(); else if (k === "back") act.back?.(); });

addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input:not([type=range]):not([type=radio]):not([type=checkbox]), textarea, select")) return; const k = e.key.toLowerCase(), step = { a: ["yaw", -1], d: ["yaw", 1], w: ["pitch", 1], s: ["pitch", -1], q: ["roll", -5], e: ["roll", 5], j: ["x", -0.1], l: ["x", 0.1], i: ["y", 0.1], k: ["y", -0.1], n: ["d", -0.1], f: ["d", 0.1] }[k];
    if (step && act.pose && act.keys.includes(step[0]) && !(setup.hide && (doing === "far" || doing === "twist"))) { act.pose[step[0]] = clamp(snap(step[0], act.pose[step[0]] + step[1]), act.limits?.[step[0]] || LIMITS[step[0]]); act.moved(); }
    else if (k === "0") act.back?.(); else if (k === "enter" && !e.target.closest?.("button, a, input, [role=application]")) act.main?.(); else return; e.preventDefault();
});
go(doing);
