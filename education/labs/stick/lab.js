/* The stick lab: a thumbstick is a point in the plane. Four things to do with it: explore the four quadrants, find and
   read points, hunt for treasure with ordered pairs, and grow two number patterns into a row of points. */

import { Controls } from "../lib/input.js";
import { practiceSet, rimAt, stream } from "../lib/practice.js";
import { Pad } from "../lib/pad.js";
import { Plane } from "../lib/plane.js";
import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, stat, choice, chips, slider, button, pairField, tasks, top, say, fmt } from "../lib/ui.js";
import { treasureMap } from "./treasure.js";

const controls = new Controls({ practice: practiceSet() });
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), LETTER = i => String.fromCharCode(65 + i % 26), quadrant = (x, y) => !x || !y ? 0 : x > 0 ? (y > 0 ? 1 : 4) : (y > 0 ? 2 : 3);
let leave = [];                                                 // what the running activity wants undone when another one starts
const hear = (what, fn) => leave.push(controls.on(what, fn));

/* The parts every activity has: a line of words, the plane, the controller, numbers, steps. */
function build(plane, { buttons, sticks = ["l"] }) {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage); word.setAttribute("aria-live", "polite"); word.hidden = true;
    const p = new Plane(el("div", "", stage), plane);
    choice(el("div", "", hand), "What to do", [["explore", "Explore"], ["points", "Points"], ["treasure", "Treasure"], ["pattern", "Pattern"]], doing, go).root.querySelector("legend").className = "vh";
    const pad = new Pad(el("div", "", hand), controls, { sticks, buttons, look: setup.pad || "xbox" });
    const stats = el("div", "stats", hand), panel = el("div", "panel", hand);
    return { word, p, pad, stats, panel, steps: el("div", "", notes), table: el("div", "", notes),
        tell(text, kind = "", more) { word.hidden = !text; word.className = "word " + kind; word.replaceChildren(); if (text) { el("span", "", word, text); if (more) more(word); } } };
}

/* The rim, measured in 72 directions. A direction's point is the middle of its farthest readings, those within 2% of the
   farthest one: a push that was a little weak doesn't count, and the noise of single readings evens out. */
class Rim {
    constructor() { this.bins = Array.from({ length: 72 }, () => []); this.at = Array(72).fill(null); this.pts = []; }

    add(x, y, d) {
        const i = Math.floor(((Math.atan2(y, x) / (2 * Math.PI) + 1) % 1) * 72) % 72, b = this.bins[i]; b.push([d, x, y]);
        if (b.length > 400) b.sort((p, q) => q[0] - p[0]).length = 200;
        const far = b.reduce((m, q) => Math.max(m, q[0]), 0), top = b.filter(q => q[0] > far * 0.98), mean = k => top.reduce((s, q) => s + q[k], 0) / top.length;
        this.at[i] = [mean(1), mean(2)]; this.pts = this.at.filter(Boolean);
    }

    /* Between two neighbors the rim is an arc, so the angle stands where a polygon would have its sine. */
    sum() {
        const r = this.pts.map(p => Math.hypot(...p)); let area = 0;
        this.pts.forEach((p, i) => { const q = this.pts[(i + 1) % 72], a = Math.atan2(p[0] * q[1] - p[1] * q[0], p[0] * q[0] + p[1] * q[1]); area += r[i] * r[(i + 1) % 72] * a / 2; });
        return { near: Math.min(...r), far: Math.max(...r), area };
    }
}

/* ---- Explore: four quadrants, the distance from the center, the rim ---- */

function explore() {
    const on = new Set((setup.show ?? "np").split("")), ui = build({ step: 0.5, minor: 0.1, label: "Coordinate plane from minus 1 to 1" }, { buttons: ["a"] }), { p, pad } = ui;
    const sx = stat(ui.stats, "x"), sy = stat(ui.stats, "y"), sd = stat(ui.stats, "Distance", { tone: "live" });
    const table = new Readings(ui.table, { title: "Saved points", names: "letters", file: "stick-points", max: 60, empty: "Press A or Save, and the point stays here.", columns: [{ key: "x", name: "x" }, { key: "y", name: "y" }, { key: "d", name: "distance" }] });
    let trace = null, traced = new Set(), seen = new Set(), first = true;

    const row = el("div", "row tight", ui.panel);
    button(row, "Save", () => save(), "ember").setAttribute("aria-label", "Save this point"); const rim = button(row, "Trace the rim", () => { trace = trace ? null : new Rim(); rim.setAttribute("aria-pressed", !!trace); ui.tell(trace ? "Push the stick to its edge and go all the way around." : ""); draw(); }); rim.setAttribute("aria-pressed", "false");
    button(row, "Let go", () => pad.rest());
    const pair = pairField(ui.panel, ["x", "y"], (x, y) => put(x, y)); pair.root.classList.add("even"); pair.root.style.margin = "9px 0";
    chips(ui.panel, "Show on the plane", [["t", "Triangle"], ["c", "Circle"], ["s", "Square"], ["q", "Quadrants"], ["n", "Numbers"], ["p", "Points"]], on, (k, v) => { v ? on.add(k) : on.delete(k); keep({ show: [...on].join("") || "0" }); draw(); });

    const put = (x, y) => controls.play({ lx: Math.max(-1, Math.min(1, x)), ly: Math.max(-1, Math.min(1, y)) });
    const save = () => { const { lx: x, ly: y } = controls.state; table.add({ x, y, d: Math.hypot(x, y) }); };
    const check = tasks(ui.steps, [
        { text: "Push the left stick into all four quadrants.", hint: "Drag the stick, or the point on the plane. With a real controller, just push.", done: () => seen.size === 4 },
        { text: "Push it all the way right and save the point. Then all the way up.", hint: "A on the controller saves too.", done: () => table.rows.some(r => r.x > 0.95 && Math.abs(r.y) < 0.2) && table.rows.some(r => r.y > 0.95 && Math.abs(r.x) < 0.2) },
        { text: "Push it to the rim between right and up. Is the point (1, 1)?", done: () => table.rows.some(r => r.x > 0.45 && r.y > 0.45) },
        { text: "Turn on the triangle. Which side is the distance?", done: () => on.has("t") && Math.hypot(controls.state.lx, controls.state.ly) > 0.5 },
        { text: "Trace the rim. What shape is it?", hint: "Trace practice controller B too. Pick it in the menu at the top.", done: () => traced.size > 0 },
    ]);

    function draw() {
        const { lx: x, ly: y } = controls.state, n = on.has("n"), t = on.has("t"), d = Math.hypot(x, y), s = [];
        p.quadrants = on.has("q");
        if (on.has("s")) s.push({ kind: "square", half: 1, color: "line", dash: true, wide: 2 });
        if (on.has("c")) s.push({ kind: "circle", r: 1, color: "cold", wide: 2.5 });
        if (trace && trace.pts.length > 1) s.push({ kind: "polygon", points: trace.pts, open: trace.pts.length < 72, color: "ember", wide: 3, fill: trace.pts.length === 72 });
        if (t && d > 0.02) s.push({ kind: "triangle", to: [x, y], names: n ? [fmt(Math.abs(x)), fmt(Math.abs(y)), fmt(d)] : [] });
        p.shapes = s; p.marks = !on.has("p") ? [] : table.rows.map((r, i) => ({ x: r.x, y: r.y, name: LETTER(i) })); p.point = [x, y];
        sx.set(n ? x : null); sy.set(n ? y : null); sd.set(n && t ? d : null); pair.set(x, y); table.root.classList.toggle("no-last", !t);
    }

    function follow(x, y) {
        const d = Math.hypot(x, y), q = quadrant(x, y); if (q && d > 0.3) seen.add(q);
        if (trace && d > 0.4) {
            trace.add(x, y, d); const got = trace.pts.length;
            if (got === 72) {
                const { near, far, area } = trace.sum(); traced.add(controls.source.id);
                ui.tell(`Rim: from ${fmt(near)} to ${fmt(far)} away. It fills ${fmt(area / 4 * 100, 1)}% of the square.`, "good");
            } else ui.tell(`Go around once. ${got} of 72 directions so far.`);
        }
        if (first && d > 0.3) { first = false; pad.point("a"); }
        p.follow(x, y); draw(); check();
    }

    // A drag on the plane is a push of the stick, so it ends at the rim. A typed pair may lie anywhere.
    p.onMove = (x, y) => { const k = rimAt(Math.atan2(y, x), controls.source.rim), m = k * Math.max(1, Math.hypot(x, y) / k); put(x / m, y / m); }; table.onChange = () => { draw(); check(); };
    hear("state", s => follow(s.lx, s.ly)); hear("press", k => { if (k === "a") save(); }); hear("source", () => { if (trace) trace = new Rim(); p.clear(); draw(); });
    pad.point("ls"); draw();
}

/* ---- Points: find a point by its numbers, or read the numbers of a point ---- */

const TRIPLES = [[0.6, 0.8], [0.8, 0.6], [0.28, 0.96], [0.96, 0.28], [0.5, 0.5], [0.3, 0.4], [0.4, 0.3], [0.2, 0.7], [0.7, 0.1], [0.9, 0.2], [0.1, 0.5], [0.5, 0.2]];

function points() {
    const ui = build({ step: 0.5, minor: 0.1, label: "Coordinate plane from minus 1 to 1" }, { buttons: [] }), { p } = ui; let kind = setup.kind || "find", round = 0, r, list, at, since, misses, start, over;
    const done = stat(ui.stats, "Points", { digits: 0 }), time = stat(ui.stats, "Time", { digits: 1, unit: "s" }), miss = stat(ui.stats, kind === "find" ? "Mean miss" : "Wrong tries", { digits: kind === "find" ? 3 : 0 });
    choice(ui.panel, "The task", [["find", "Find a point"], ["read", "Read a point"]], kind, v => { keep({ kind: v }); go("points"); });
    const help = el("p", "quiet", ui.panel, kind === "find" ? "The numbers of the stick are hidden here. Read the grid. One small square is 0.1." : "One small square is 0.1. Type the point's two numbers."); help.style.margin = "10px 0"; button(ui.panel, "New round", () => begin());
    const answer = kind === "read" ? pairField(ui.panel, ["x", "y"], (x, y) => { const g = list[at]; if (over) return; if (Math.abs(x - g[0]) < 0.026 && Math.abs(y - g[1]) < 0.026) hit(); else { misses.push(1); miss.set(misses.length); ui.tell(Math.abs(x - g[1]) < 0.026 && Math.abs(y - g[0]) < 0.026 ? "Those are the right numbers in the other order. x comes first." : Math.abs(Math.abs(x) - Math.abs(g[0])) < 0.026 && Math.abs(Math.abs(y) - Math.abs(g[1])) < 0.026 ? "The numbers are right. Look at their signs again." : `(${fmt(x)}, ${fmt(y)}) is another place. Start at the center and go along x.`, "bad"); } }) : null;
    if (answer) { answer.root.style.marginTop = "12px"; answer.root.querySelector("button").textContent = "Check"; for (const q of answer.root.querySelectorAll("input")) q.value = ""; }
    const check = tasks(ui.steps, kind === "find" ? [{ text: "Move the stick to the point in the line above. Hold it there.", done: () => at > 0 }, { text: "Find all six.", done: () => over }, { text: "Play a new round. Try to come closer to each point.", done: () => round > 1 && over }] : [{ text: "Read the glowing point and type its two numbers.", done: () => at > 0 }, { text: "Read all six.", done: () => over }, { text: "Play a new round without a wrong try.", done: () => round > 1 && over && !misses.length }]);
    ui.table.className = "panel"; el("h2", "", ui.table, "Six points"); const line = el("ol", "", ui.table); Object.assign(line.style, { margin: "8px 0 0 20px" });

    function begin() {
        round++; r = stream(`points ${setup.code || Math.random()} ${round}`); list = []; const signs = [[1, 1], [-1, 1], [-1, -1], [1, -1], [-1, 1], [1, -1]], pool = [...TRIPLES];
        for (const s of signs.sort(() => r() - 0.5)) { const t = pool.splice(Math.floor(r() * pool.length), 1)[0]; list.push([s[0] * t[0], s[1] * t[1]]); }
        at = 0; misses = []; over = false; start = null; since = 0; line.replaceChildren(); done.set("0 of 6"); time.set(null); miss.set(null); p.marks = []; p.clear(); ask();
    }
    function ask() {
        const g = list[at];
        if (kind === "find") { ui.tell(`Go to (${fmt(g[0], g[0] * 10 % 1 ? 2 : 1)}, ${fmt(g[1], g[1] * 10 % 1 ? 2 : 1)}).`); p.point = [controls.state.lx, controls.state.ly]; }
        else { ui.tell("Which point glows?"); p.point = g; }
    }
    function hit() {
        const g = list[at], d = kind === "find" ? Math.hypot(controls.state.lx - g[0], controls.state.ly - g[1]) : 0; if (kind === "find") misses.push(d);
        p.marks = [...p.marks, { x: g[0], y: g[1], name: LETTER(at), color: "good" }]; el("li", "", line, `(${fmt(g[0])}, ${fmt(g[1])})` + (kind === "find" ? `, off by ${fmt(d, 3)}` : "")); at++; done.set(`${at} of 6`);
        if (kind === "find") miss.set(misses.reduce((a, b) => a + b, 0) / misses.length);
        if (at === 6) { over = true; time.set((performance.now() - start) / 1000); ui.tell(`All six in ${fmt((performance.now() - start) / 1000, 1)} seconds.`, "good"); if (kind === "read") p.point = null; } else { ask(); if (answer) for (const q of answer.root.querySelectorAll("input")) q.value = ""; }
        check();
    }
    hear("frame", (s, now) => {
        if (over || at === undefined) return; start ??= Math.hypot(s.lx, s.ly) > 0.05 || kind === "read" ? now : null; if (start) time.set((now - start) / 1000);
        if (kind !== "find") return;
        p.follow(s.lx, s.ly); const g = list[at];
        if (Math.hypot(s.lx - g[0], s.ly - g[1]) < 0.055) { since ||= now; if (now - since > 450) { since = 0; hit(); } } else since = 0;
    });
    if (kind === "find") p.onMove = (x, y) => controls.play({ lx: x, ly: y });
    begin();
}

/* ---- the first quadrant: one press, one step ---- */

function walker(ui, dig) {
    const w = { x: 0, y: 0, way: [[0, 0]], steps: 0, held: null };
    w.step = (dx, dy) => { const x = Math.max(0, Math.min(10, w.x + dx)), y = Math.max(0, Math.min(10, w.y + dy)); if (x === w.x && y === w.y) return; w.x = x; w.y = y; w.steps++; w.way.push([x, y]); ui.p.point = [x, y]; w.moved(); };
    w.home = () => { w.x = w.y = w.steps = 0; w.way = [[0, 0]]; ui.p.point = [0, 0]; w.moved(); };
    hear("press", k => { const d = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] }[k]; if (d) w.step(...d); else if (k === "a") dig(); else if (k === "b") w.home(); });
    hear("state", s => { const far = Math.max(Math.abs(s.lx), Math.abs(s.ly)), d = far > 0.7 ? (Math.abs(s.lx) > Math.abs(s.ly) ? [Math.sign(s.lx), 0] : [0, Math.sign(s.ly)]) : far < 0.4 ? null : w.held; if (d && !w.held) w.step(...d); w.held = d; });
    ui.p.root.classList.add("live"); ui.p.root.tabIndex = 0; ui.p.root.setAttribute("role", "application"); ui.p.root.setAttribute("aria-label", "Grid from 0 to 10. Arrow keys go one step, Enter digs, Home or Backspace goes back to the start.");
    const key = e => { const d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (d) w.step(...d); else if (e.key === "Enter" || e.key === " ") dig(); else if (e.key === "Home" || e.key === "Backspace") w.home(); else return; e.preventDefault(); };
    ui.p.root.addEventListener("keydown", key);
    // The first arrow key walks too, before anybody has clicked the map.
    const early = e => { if (e.target === document.body && e.key !== " " && !e.ctrlKey && !e.altKey && !e.metaKey) key(e); }; document.addEventListener("keydown", early); leave.push(() => document.removeEventListener("keydown", early));
    ui.p.root.addEventListener("pointerdown", e => { const b = ui.p.root.getBoundingClientRect(), f = ui.p.frame, x = Math.round((e.clientX - b.left - f.l) / f.k), y = Math.round(10 - (e.clientY - b.top - f.t) / f.k); e.preventDefault(); ui.p.root.focus({ preventScroll: true }); w.step(Math.abs(x - w.x) >= Math.abs(y - w.y) ? Math.sign(x - w.x) : 0, Math.abs(x - w.x) < Math.abs(y - w.y) ? Math.sign(y - w.y) : 0); });
    return w;
}
const BOARD = { x: [0, 10], y: [0, 10], step: 1, minor: 1, digits: 0, label: "Grid from 0 to 10", trail: 0 }, KEYS = ["up", "down", "left", "right", "a", "b"];

function treasure() {
    const name = setup.map || "sunrise", ui = build(BOARD, { buttons: KEYS, sticks: [] }), { p } = ui, list = treasureMap(name); let at = 0, holes = [], wait = false;
    const sx = stat(ui.stats, "Right, x", { digits: 0 }), sy = stat(ui.stats, "Up, y", { digits: 0 }), ss = stat(ui.stats, "Steps", { digits: 0 });
    const w = walker(ui, () => dig());
    const f = el("form", "pair", ui.panel), l = el("label", "", f); el("span", "", l, "Map").style.fontStyle = "normal"; const q = el("input", "", l); q.value = name; q.maxLength = 16; Object.assign(q.style, { width: "8em", textAlign: "left" }); el("button", "", f, "Open").type = "submit"; f.addEventListener("submit", e => { e.preventDefault(); keep({ map: q.value.trim() || "sunrise" }); go("treasure"); document.querySelector(".plane").focus({ preventScroll: true }); });
    const t = el("p", "quiet", ui.panel, "The D-pad goes one step. A digs. B goes back to (0, 0). Teams with the same map name get the same treasures."); t.style.margin = "10px 0 0";
    const table = new Readings(ui.table, { title: "Found", file: "treasure-" + name, removable: false, empty: "No treasure yet.", columns: [{ key: "n", name: "", csv: "treasure", digits: 0 }, { key: "x", name: "x", digits: 0 }, { key: "y", name: "y", digits: 0 }, { key: "s", name: "steps", digits: 0 }] });
    const check = tasks(ui.steps, [
        { text: "Read the clue over the map. Walk there and dig.", done: () => at > 0 },
        { text: "Say each move out loud: how many right, how many up.", done: () => at > 1 },
        { text: "Compare the second and the third treasure. What changed?", done: () => at > 2 },
        { text: "Find all five.", done: () => at > 4 },
        { text: "Write a clue of your own. Can your partner find the spot?" },
    ]);
    const clue = () => ui.tell(at < 5 ? list[at].clue : "All five found. Type a new map name and open it.", at < 5 ? "" : "good");
    w.moved = () => { sx.set(w.x); sy.set(w.y); ss.set(w.steps); draw(); };
    function draw() {
        p.shapes = [{ kind: "polygon", points: w.way, open: true, color: "ember", wide: 5, alpha: 0.5 }];
        p.marks = [...holes.map(h => ({ ...h, r: 5, color: "line" })), ...list.slice(0, at).map((g, i) => ({ x: g.x, y: g.y, r: 9, color: "good", name: String(i + 1) }))];
    }
    function dig() {
        if (at > 4 || wait) return; const g = list[at];
        if (w.x === g.x && w.y === g.y) {
            at++; table.add({ n: at, x: g.x, y: g.y, s: w.steps }, true); ui.tell(`You found it at (${g.x}, ${g.y}): ${g.x} right and ${g.y} up.`, "good"); wait = true; holes = []; draw(); check();
            const id = setTimeout(() => { wait = false; clue(); }, 2600); leave.push(() => clearTimeout(id)); return;
        }
        holes.push({ x: w.x, y: w.y }); draw();
        ui.tell(w.x === g.y && w.y === g.x ? `This is (${w.x}, ${w.y}). The first number goes right, the second goes up. ${g.clue}` : `Nothing here. You are ${w.x} right and ${w.y} up. ${g.clue} ${holes.length > 1 ? g.hint : ""}`, "bad");
    }
    ui.pad.point("a"); w.home(); clue();
}

function pattern() {
    const ui = build(BOARD, { buttons: KEYS, sticks: [] }), { p } = ui; let rx = +(setup.px || 1), ry = +(setup.py || 2), b = +(setup.start || 0), list = [], seen = false;
    const w = walker(ui, () => dig()), sx = stat(ui.stats, "x", { digits: 0 }), sy = stat(ui.stats, "y", { digits: 0 }), ss = stat(ui.stats, "Points", { digits: 0 });
    const all = () => { const o = []; for (let i = 0; i * rx <= 10 && b + i * ry <= 10; i++) o.push([i * rx, b + i * ry]); return o; };
    const set = (k, v) => { if (k === "x") rx = v; else if (k === "y") ry = v; else b = v; keep({ px: rx, py: ry, start: b || null }); fresh(); };
    const box = el("div", "", ui.panel); Object.assign(box.style, { display: "grid", gap: "2px" });
    slider(box, "x grows by", { min: 1, max: 3, step: 1, value: rx, digits: 0, slim: true }, v => set("x", v)); slider(box, "y grows by", { min: 1, max: 5, step: 1, value: ry, digits: 0, slim: true }, v => set("y", v)); slider(box, "y starts at", { min: 0, max: 5, step: 1, value: b, digits: 0, slim: true }, v => set("b", v));
    const row = el("div", "row", ui.panel); row.style.marginTop = "10px"; button(row, "Start again", () => fresh()); button(row, "Show the rule", () => { seen = true; draw(); say(rule(), true); check(); });
    const table = new Readings(ui.table, { title: "Two patterns", file: "pattern", removable: false, empty: "Put the first point where both patterns start.", columns: [{ key: "x", name: "x", digits: 0 }, { key: "y", name: "y", digits: 0 }] });
    const rule = () => { const k = ry / rx, m = Number.isInteger(k) ? (k === 1 ? "x" : `${k} times x`) : `${ry}/${rx} of x`; return `y is ${b && k === 1 ? `x plus ${b}` : b ? `${m}, plus ${b}` : k === 1 ? "the same as x" : m}.`; };
    const check = tasks(ui.steps, [
        { text: "Both patterns start in the line above. Walk to that point and press A.", done: () => list.length > 0 },
        { text: "Add to x, then add to y. Mark the next point.", done: () => list.length > 1 },
        { text: "Go on until you leave the grid. What do the points make?", done: () => list.length === all().length },
        { text: "Look at each row of the table. What do you do to x to get y?", hint: "Show the rule tells you if you are right.", done: () => seen },
        { text: "Change one number and guess the new picture before you walk." },
    ]);
    function fresh() { list = []; seen = false; table.rows.length && table.set([]); w.home(); line(); }
    function line(text, kind) { ui.tell(text || `x: 0, ${rx}, ${2 * rx}, …   y: ${b}, ${b + ry}, ${b + 2 * ry}, …`, kind); }
    function draw() { const a = all(); p.shapes = [...(seen ? [{ kind: "segment", from: a[0], to: a.at(-1), color: "cold", dash: true, wide: 2.5 }] : []), { kind: "polygon", points: w.way, open: true, color: "ember", wide: 5, alpha: 0.35 }]; p.marks = list.map(q => ({ x: q[0], y: q[1], r: 8, color: "good" })); if (seen) line(rule(), "good"); }
    w.moved = () => { sx.set(w.x); sy.set(w.y); ss.set(`${list.length}`); draw(); };
    function dig() {
        const a = all(), g = a[list.length]; if (!g) return;
        if (w.x === g[0] && w.y === g[1]) { list.push(g); table.add({ x: g[0], y: g[1] }, true); w.way = [[...g]]; line(list.length === a.length ? "That is the last one on this grid. What do the points make?" : `Yes. Now add ${rx} to x and ${ry} to y.`, "good"); w.moved(); check(); }
        else line(`(${w.x}, ${w.y}) is not next. x is ${g[0]} now. What is y?`, "bad");
    }
    ui.pad.point("a"); fresh();
}

const DO = { explore, points, treasure, pattern };
let doing = DO[setup.do] ? setup.do : "explore";
function go(what) { doing = what; keep({ do: what === "explore" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[doing]();
globalThis.lab = { controls };                                  // so that a test, or a curious student, can play it from the console
