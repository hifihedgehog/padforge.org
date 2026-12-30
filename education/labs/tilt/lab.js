/* The tilt lab: at rest a motion sensor feels 1 g, and which way it leans is in how that 1 g splits. Four things to do: lean a
   controller on books and find its angle in two ways, share the 1 g among three axes, let it fall, and let it swing. */

import { Controls } from "../lib/input.js";
import { Wire, canWire } from "../lib/wire.js";
import { Motion, canPhone } from "../lib/motion.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { colors, sharpCanvas, calm } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, chips, slider, button, tasks, top, say, fmt } from "../lib/ui.js";
import { sense, total, level, fromBooks, fromSensor, about, times, upIn, turnFrom, OFF, fall as drop, swing as practiceSwing, SWING, hills, mainTurn, period, gravity } from "./model.js";
import { drawLean, drawTurned, drawFall, drawSwing, onPicture } from "./scene.js";

const controls = new Controls();
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let leave = [];                                                 // what the running activity wants undone when another one starts
const hear = (from, what, fn) => leave.push(from.on(what, fn));
const follow = (s, v) => { if (Math.abs(s.value - v) > 1e-9) s.set(v); };   // a slider that already says so is left alone, because somebody may be typing in it

/* ---- where the numbers come from: the controller on the screen, a phone, or a real controller ---- */

const wire = new Wire(controls, { practice: false });
const sensor = {
    kind: "screen", name: "", level: null, off: 0, recent: [], fresh: false, motion: null, heard: new Set(),
    on(what, fn) { this.heard.add([what, fn]); const own = [...this.heard].at(-1); return () => this.heard.delete(own); },
    tell(what, ...a) { for (const [w, fn] of [...this.heard]) if (w === what) fn(...a); },
    get real() { return this.kind !== "screen"; },
    /* the last third of a second, as { along, across, side }. z points toward the player, so along is minus z. */
    get now() { const r = this.recent; if (!r.length) return null; const m = k => r.reduce((s, q) => s + q.a[k], 0) / r.length; return { along: -m(2), across: m(1), side: m(0) }; },
    start() {
        if (this.motion) return; this.motion = new Motion(wire);
        this.motion.on("motion", m => {
            if (!this.real || m.source === "screen") return;
            const t = m.time / 1000, turn = this.level || (p => p), q = { t, a: turn([m.ax, m.ay, m.az]), g: turn([m.gx, m.gy, m.gz]) };
            this.recent.push(q); while (this.recent[0].t < t - 0.35) this.recent.shift(); this.fresh = true; this.tell("reading", q);
        });
        wire.on("source", () => { if (!wire.real && this.kind === "controller") { this.screen(); this.tell("lost"); } });
    },
    async use(kind) {
        this.start(); let ok = false, why = "";
        if (kind === "phone") { ok = await this.motion.usePhone(); why = "This device sends no motion to the page. Look in the browser's settings for motion sensors, or use the controller on the screen."; }
        else try {
            if (!(wire.real || await wire.connect())) return;   // the person closed the list
            await new Promise(r => setTimeout(r, 900));
            ok = !!wire.motion() && this.motion.useWire(); if (!ok) { wire.stop(); why = "This controller sends no motion. A DualSense, DualShock 4 or Switch Pro controller does."; }
        } catch { why = "The browser was not allowed to read this controller. A school can switch that off."; }
        if (ok) { this.kind = kind; this.name = kind === "phone" ? "This device" : wire.name; this.level = null; this.recent = []; }
        this.tell("source", why);
    },
    screen() { this.kind = "screen"; this.level = null; this.recent = []; if (wire.real) wire.stop(); this.motion?.useScreen(); this.tell("source", ""); },
    async flat() {
        const r = await this.motion.flat(1000); this.recent = []; if (!r) return false;
        this.level = level(r.rest); this.off = Math.acos(clamp(r.rest[1] / Math.hypot(...r.rest), -1, 1)) * 180 / Math.PI; this.tell("source", ""); return true;
    },
    /* A second of rest, for a number to write down. A tap shakes a phone, so it waits a moment first. */
    async still() {
        const list = [], off = this.on("reading", q => list.push(q.a)); await new Promise(r => setTimeout(r, 350)); list.length = 0; await new Promise(r => setTimeout(r, 1000)); off();
        if (list.length < 5) return null; const m = k => list.reduce((s, a) => s + a[k], 0) / list.length, shake = Math.max(...[0, 1, 2].map(k => Math.sqrt(list.reduce((s, a) => s + (a[k] - m(k)) ** 2, 0) / list.length)));
        return { along: -m(2), across: m(1), side: m(0), shake };
    },
};

/* The panel that says whose numbers these are and lets a person take their own. needFlat: it has to lie flat first. */
function sensorPanel(root, needFlat = true) {
    const box = el("div", "panel sensor", root), p = el("p", "", box), row = el("div", "row tight", box); let busy = "";
    const show = why => {
        p.replaceChildren(); row.replaceChildren();
        if (busy) { p.textContent = busy; return; }
        if (sensor.real) {
            el("b", "", p, sensor.name); p.append(needFlat && !sensor.level ? " is ready." : sensor.level && sensor.off > 1.5 ? ` is measuring. Its sensor sat ${fmt(sensor.off, 1)}° off the table, and the lab takes that away.` : " is measuring.");
            if (needFlat) button(row, sensor.level ? "Lay it flat again" : "It lies flat", async () => { busy = "Reading for one second. Hold still."; show(); const ok = await sensor.flat(); busy = ""; show(ok ? "" : "No readings came."); }, sensor.level ? "" : "ember");
            button(row, "Back to the screen", () => sensor.screen());
        } else {
            p.textContent = why || (canPhone() || canWire() ? "These numbers come from the controller on the screen. Take your own:" : "These numbers come from the controller on the screen.");
            if (canPhone()) button(row, "Use this device", () => sensor.use("phone"));
            if (canWire()) button(row, "Use a real controller", () => sensor.use("controller"));
        }
    };
    hear(sensor, "source", show); hear(sensor, "lost", () => show("The controller was unplugged.")); show(); return box;
}

/* The parts every activity has: a line of words, the choice of activities, numbers, a panel, steps, a table. */
function build() {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage); word.setAttribute("aria-live", "polite"); let said = "";
    choice(el("div", "", hand), "What to do", [["lean", "Lean"], ["axes", "Axes"], ["fall", "Fall"], ["swing", "Swing"]], doing, go).root.querySelector("legend").className = "vh";
    return { stats: el("div", "stats", hand), two: el("div", "stats two", hand), panel: el("div", "panel", hand), steps: el("div", "", notes), table: el("div", "", notes),
        tell(text, kind = "") { if (said === kind + text) return; said = kind + text; word.className = "word " + kind; word.textContent = text; } };
}

/* A canvas that follows the look, with a hand on it. drag(dx, dy) in pixels since the last call. */
function canvas(root, draw, drag, name = "scene") {
    const box = el("div", name, root), ask = sharpCanvas(box, (g, w, h) => draw(g, w, h, colors())); onPicture(ask);
    if (drag) {
        let id = null, at = [0, 0]; box.classList.add("live");
        box.addEventListener("pointerdown", e => { if (e.button) return; id = e.pointerId; at = [e.clientX, e.clientY]; box.setPointerCapture(id); e.preventDefault(); drag(0, 0, "down"); });
        box.addEventListener("pointermove", e => { if (e.pointerId !== id) return; drag(e.clientX - at[0], e.clientY - at[1], "move"); at = [e.clientX, e.clientY]; });
        for (const k of ["pointerup", "pointercancel"]) box.addEventListener(k, e => { if (e.pointerId === id) { id = null; drag(0, 0, "up"); } });
    }
    return { box, ask };
}

/* ---- Lean: books under one end of a board, and two ways to the angle ---- */

function lean() {
    const on = new Set((setup.show ?? "gp").split("")), ui = build(), most = () => Math.min(140, Math.floor(0.875 * L)), long = v => clamp(v, sensor.real ? 80 : 160, 400);        // on the screen the board has to carry the controller
    let L = long(+setup.board || 160), H = clamp(+setup.books || 0, 0, most()), px = 2, moved = 0, busy = false, touched = H > 0;
    const sa = stat(ui.stats, "Along", { unit: "g", tone: "cold" }), sc = stat(ui.stats, "Across", { unit: "g", tone: "cold" }), st = stat(ui.stats, "Total", { unit: "g", tone: "live" });
    const wb = stat(ui.two, "From the books"), ws = stat(ui.two, "From the sensor", { tone: "live" }), deg = v => `${fmt(v, 1)}°`;

    const books = slider(ui.panel, "Books", { min: 0, max: 140, step: 1, value: H, unit: "mm", slim: true }, v => put(v, true)), board = slider(ui.panel, "Board", { min: 80, max: 400, step: 1, value: L, unit: "mm", slim: true }, v => { L = long(v); keep({ board: L === 160 ? null : L }); put(H); });
    const row = el("div", "row tight", ui.panel), saver = button(row, "Save", () => save(), "ember"); saver.setAttribute("aria-label", "Save this reading"); const lay = button(row, "Lay flat", () => put(0, true));
    chips(ui.panel, "Show", [["g", "Gravity"], ["p", "Parts"], ["a", "Angles"]], on, (k, v) => { v ? on.add(k) : on.delete(k); keep({ show: [...on].join("") || "0" }); touched = true; update(); });
    sensorPanel(hand);
    const table = new Readings(ui.table, { title: "Saved readings", file: "tilt", max: 60, empty: "Press Save, and the reading stays here.", columns: [{ key: "h", name: "books", csv: "books_mm", digits: 0 }, { key: "along", name: "along", csv: "along_g", digits: 3 }, { key: "across", name: "across", csv: "across_g", digits: 3 }, { key: "b", name: "books °", csv: "angle_from_books", digits: 1 }, { key: "s", name: "sensor °", csv: "angle_from_sensor", digits: 1 }] });

    const byBooks = () => fromBooks(H, L), ready = () => !sensor.real || sensor.level, read = () => sensor.real ? (sensor.level ? sensor.now : null) : sense(byBooks());
    const at = h => table.rows.some(r => Math.abs(r.h - h) < 0.5), check = tasks(ui.steps, [
        { text: "Read the three numbers while the board lies flat, and press Save.", hint: "Along is along the board. Across is straight out of it.", done: () => table.rows.some(r => r.h < 1 && r.b < 2) },
        { text: "Lift the board. Which of the three numbers stays the same?", hint: "Drag the ring, or push the slider.", done: () => moved > 30 },
        { text: "Save a reading with 30, 60 and 80 millimeters of books.", hint: "Type the height in the field. With your own books, save three heights that you measured.", done: () => sensor.real ? table.rows.filter(r => r.h > 5).length > 2 : at(30) && at(60) && at(80) },
        { text: "Work out the angles. Then turn on Angles and compare.", done: () => on.has("a") && table.rows.some(r => r.h > 5) },
        { text: "How high must the stack be so that both parts are the same? Work it out before you try it.", done: () => { const r = read(); return r && Math.abs(r.along - r.across) < 0.045; } },
    ]);

    /* The ring at the end of the board. It is a slider for the keyboard and for a screen reader. */
    const scene = canvas(stage, (g, w, h, c) => {
        const r = read(), a = sensor.real ? (r ? clamp(fromSensor(r.along, r.across), -3, 88) : 0) : byBooks(), own = sensor.real;
        const d = drawLean(g, w, h, c, { L, lean: a, body: sensor.kind === "phone" ? "phone" : "controller", read: r && { ...r, total: total(r) }, gravity: on.has("g"), parts: on.has("p"), angles: on.has("a"), books: `${fmt(own ? a : byBooks(), 1)}°`, height: own ? null : `${fmt(H, 0)} mm`, length: own ? null : `${fmt(L, 0)} mm` });
        px = d.k; grip.style.transform = `translate(${d.grip[0]}px, ${d.grip[1]}px)`;
    }, (dx, dy, what) => { if (sensor.real) return; if (what === "down") from = H; else if (what === "move") { from -= dy / px; put(from, true); } });
    let from = H; const grip = el("button", "grip" + (touched ? "" : " new"), scene.box); grip.type = "button"; grip.setAttribute("role", "slider"); grip.setAttribute("aria-label", "Height of the books"); grip.setAttribute("aria-valuemin", 0);
    grip.addEventListener("keydown", e => { const s = { ArrowUp: 5, ArrowRight: 5, ArrowDown: -5, ArrowLeft: -5, PageUp: 20, PageDown: -20 }[e.key]; if (s) put(H + (e.shiftKey ? Math.sign(s) : s), true); else if (e.key === "Home") put(0, true); else if (e.key === "End") put(most(), true); else return; e.preventDefault(); });
    const keys = e => { if (e.key.toLowerCase() === "s" && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest("input:not([type=range],[type=radio],[type=checkbox]), textarea, select")) save(); }; addEventListener("keydown", keys); leave.push(() => removeEventListener("keydown", keys));

    function put(h, own) { const old = byBooks(); H = clamp(Math.round(h), 0, most()); if (own) { moved += Math.abs(byBooks() - old); touched = true; grip.classList.remove("new"); } keep({ books: H || null }); update(); }
    async function save() {
        if (busy || !ready()) return; let r = read();
        if (sensor.real) { busy = true; saver.disabled = true; ui.tell("Hold still. Reading for one second."); r = await sensor.still(); busy = false; saver.disabled = false; if (!r) return; if (r.shake > 0.05) { ui.tell("It was moving. Let it rest on the books and save again.", "bad"); return; } }
        const b = byBooks(), s = fromSensor(r.along, r.across); table.add({ h: H, along: r.along, across: r.across, b, s }); update();
    }
    function line() {
        if (busy) return; const it = sensor.kind === "phone" ? ["screen up", "its top edge"] : ["buttons up", "the edge with the triggers"], r = read();
        if (sensor.real && !sensor.level) ui.tell(`Lay it on a flat table, ${it[0]}. Then press It lies flat.`);
        else if (sensor.real && r && Math.abs(r.side) > 0.2 && Math.abs(r.side) > Math.abs(r.along)) ui.tell(`It leans to the side. Put ${it[1]} on the books.`, "bad");
        else if (sensor.real && r && r.along < -0.09) ui.tell(`Turn it around, so that ${it[1]} is up.`, "bad");
        else if (on.has("a")) ui.tell("Two ways to one angle. How far apart are they?");
        else if (sensor.real) ui.tell(`Put ${it[1]} on a stack of books. Type the height of the stack.`);
        else ui.tell(touched ? "Which of the three numbers stays the same?" : "Lift the board by its ring. Where does the 1 g go?");
    }
    function update() {
        const r = read(), a = on.has("a"); follow(books, H); follow(board, L); sa.set(r?.along); sc.set(r?.across); st.set(r ? total(r) : null); wb.set(a ? deg(byBooks()) : null); ws.set(a && r ? deg(fromSensor(r.along, r.across)) : null);
        grip.hidden = lay.hidden = sensor.real; scene.box.classList.toggle("live", !sensor.real); grip.setAttribute("aria-valuemax", most()); grip.setAttribute("aria-valuenow", H); grip.setAttribute("aria-valuetext", `${H} millimeters, ${fmt(byBooks(), 0)} degrees`); saver.disabled = busy || !ready(); table.root.classList.toggle("no-angles", !a);
        line(); check(); scene.ask();
    }
    table.onChange = () => check(); hear(sensor, "source", () => { L = long(L); put(H); });
    let last = 0; hear(controls, "frame", (s, now) => {
        const dt = Math.min(0.1, (now - last) / 1000); last = now;
        if (sensor.real) { if (sensor.fresh) { sensor.fresh = false; const r = sensor.level && sensor.now; if (r) { moved = Math.max(moved, Math.abs(fromSensor(r.along, r.across)) + 12); update(); } } }
        else if (Math.abs(s.ly) > 0.2) { from = clamp(from + s.ly * 70 * dt, 0, most()); if (Math.round(from) !== H) put(from, true); } else from = Math.abs(from - H) > 1 ? H : from;
    });
    hear(controls, "press", k => { if (k === "up" || k === "down") put(H + (k === "up" ? 5 : -5), true); else if (k === "a") save(); else if (k === "b") put(0, true); });
    update();
}

/* ---- Axes: the same 1 g, shared by three ---- */

function axes() {
    const ui = build(); ui.two.remove(); let P = clamp(+setup.pitch || 0, -180, 180), R = clamp(+setup.roll || 0, -180, 180), gone = 0;
    ui.stats.classList.add("four"); const s3 = ["x", "y", "z"].map(n => stat(ui.stats, n, { tone: "cold" })), st = stat(ui.stats, "Total", { tone: "live" });
    const up = slider(ui.panel, "Far edge up", { min: -180, max: 180, step: 1, value: P, unit: "°", slim: true }, v => put(v, R)), over = slider(ui.panel, "Right side down", { min: -180, max: 180, step: 1, value: R, unit: "°", slim: true }, v => put(P, v)); for (const q of [up, over]) q.root.style.setProperty("--name", "7em");
    const row = el("div", "row tight many", ui.panel); for (const [t, a, b] of [["Flat", 0, 0], ["Side", 0, 90], ["Upright", 90, 0], ["Face down", 180, 0]]) button(row, t, () => put(a, b)); sensorPanel(hand);
    const help = el("p", "quiet", ui.table, "x points to the right, y out of the front, z toward the person who holds it. The bar of an axis is as long as the part of the push that points its way."); ui.table.className = "panel"; help.style.margin = "0";
    const read = () => { if (sensor.real) { const n = sensor.level && sensor.now; return n ? { x: n.side, y: n.across, z: -n.along } : null; } const [x, y, z] = upIn(times(about("z", -R), about("x", P))); return { x: x + OFF.side, y: y + OFF.across, z: z - OFF.along }; };
    const near = (v, w, e = 0.05) => Math.abs(Math.abs(v) - w) < e, check = tasks(ui.steps, [
        { text: "Turn the controller any way you like. What does the total do?", hint: "Drag it. The arrow keys turn it too.", done: () => gone > 150 },
        { text: "Turn it so that the whole 1 g is on x.", done: () => { const a = read(); return a && near(a.x, 1) && near(a.y, 0, 0.09) && near(a.z, 0, 0.09); } },
        { text: "Share the 1 g between two axes, half and half. What does each of them read?", hint: "It is more than 0.50.", done: () => { const a = read(), v = a && Object.values(a).map(Math.abs).sort((p, q) => p - q); return a && v[0] < 0.09 && near(v[1], 0.707) && near(v[2], 0.707); } },
        { text: "Share it equally among all three. Work out the number before you try it.", done: () => { const a = read(); return a && Object.values(a).every(v => near(v, 0.577, 0.045)); } },
    ]);
    const split = el("div", "split", stage), scene = canvas(split, (g, w, h, c) => { const a = read() || { x: 0, y: 0, z: 0 }; drawTurned(g, w, h, c, { turn: sensor.real ? turnFrom([a.x, a.y, a.z]) : times(about("z", -R), about("x", P)), read: a, total: Math.hypot(a.x, a.y, a.z), body: sensor.kind }); }, (dx, dy, what) => { if (what === "move" && !sensor.real) put(P - dy * 0.6, R + dx * 0.6); });
    scene.box.classList.add("turns"); scene.box.tabIndex = 0; scene.box.setAttribute("role", "application"); scene.box.setAttribute("aria-label", "The controller. Up and down arrows tip it, left and right arrows roll it, Home lays it flat.");
    scene.box.addEventListener("keydown", e => { const d = { ArrowUp: [5, 0], ArrowDown: [-5, 0], ArrowLeft: [0, -5], ArrowRight: [0, 5] }[e.key], f = e.shiftKey ? 0.2 : 1; if (d) put(P + d[0] * f, R + d[1] * f); else if (e.key === "Home") put(0, 0); else return; e.preventDefault(); });
    const chart = new Chart(el("div", "", split), { x: { min: 0, max: 4, step: 1, labels: [[0.5, "x"], [1.5, "y"], [2.5, "z"], [3.5, "total"]], quiet: true }, y: { min: -1.2, max: 1.2, step: 0.5, digits: 1, name: "The sensor reads", unit: "g" }, label: "Three bars for x, y and z, and one for the total" });

    function put(a, b) { const wrap = v => v > 180 ? v - 360 : v < -180 ? v + 360 : v; a = Math.round(wrap(a) * 2) / 2; b = Math.round(wrap(b) * 2) / 2; gone += Math.min(60, Math.abs(a - P) + Math.abs(b - R)); P = a; R = b; keep({ pitch: P || null, roll: R || null }); up.set(P); over.set(R); update(); }
    function update() {
        ui.panel.hidden = sensor.real; const a = read(), v = a ? [a.x, a.y, a.z] : [], sum = a ? Math.hypot(...v) : null; s3.forEach((s, i) => s.set(v[i])); st.set(sum); scene.ask();
        chart.layers = !a ? [] : [{ kind: "hline", y: 1, color: "line", dash: true, wide: 1.5 }, { kind: "bars", points: v.map((q, i) => [i + 0.2, i + 0.8, q]), color: "cold" }, { kind: "bars", points: [[3.2, 3.8, sum]], color: "ember" }, ...v.map((q, i) => ({ kind: "label", at: [i + 0.5, Math.max(q, 0)], text: fmt(q), align: "center", dx: 0, color: "cold" })), { kind: "label", at: [3.5, sum], text: fmt(sum), align: "center", dx: 0 }];
        ui.tell(sensor.real && !sensor.level ? "Lay it on a flat table, front up. Then press It lies flat." : "Turn it any way you like. Which bar stays the same?"); check();
    }
    hear(sensor, "source", update); hear(controls, "frame", (s, now) => { if (sensor.real) { if (sensor.fresh && sensor.level) { sensor.fresh = false; gone += 2; update(); } } else if (Math.hypot(s.lx, s.ly) > 0.2) put(P + s.ly * 1.5, R + s.lx * 1.5); });
    up.set(P); over.set(R); update();
}

/* ---- Fall: gravity stays, the push goes ---- */

const HOLD = -0.1, SLOW = 10;                                   // seconds before it is let go, and how much slower than life

function fall() {
    const ui = build(); ui.two.remove(); let height = clamp(+setup.height || 0.5, 0.2, 1), soft = clamp(+setup.soft || 10, 4, 20) / 100, f = drop(height, soft), t = HOLD, run = 0, falls = [], guess = null, looked = false, begin = 0; const end = () => f.end + 0.3;
    const sr = stat(ui.stats, "It reads", { unit: "g", tone: "live" }), sa = stat(ui.stats, "In the air", { unit: "s" }), sh = stat(ui.stats, "Landing", { digits: 1, unit: "g" });
    choice(ui.panel, "While it falls, the sensor will read", [["0", "0"], ["part", "less than 1 g"], ["1", "1 g"], ["more", "more"]], guess, v => { guess = v; check(); });
    const row = el("div", "row tight", ui.panel), let_go = button(row, "Let go", () => go_(), "ember"); button(row, "Hold it again", () => { stop(); t = HOLD; draw(); });
    const box = el("div", "", ui.panel); Object.assign(box.style, { display: "grid", gap: "2px", marginTop: "10px" });
    const sH = slider(box, "Height", { min: 0.2, max: 1, step: 0.05, value: height, digits: 2, unit: "m", slim: true }, v => { height = v; fresh(); }), sC = slider(box, "Cushion", { min: 4, max: 20, step: 1, value: soft * 100, digits: 0, unit: "cm", slim: true }, v => { soft = v / 100; fresh(); }), sT = slider(box, "Moment", { min: 0, max: 1000, step: 1, value: 0, digits: 0, slim: true }, v => { stop(); t = HOLD + v / 1000 * (end() - HOLD); looked = true; draw(); });
    sT.root.querySelector(".slider-field").remove(); for (const q of [sH, sC, sT]) q.root.style.setProperty("--name", "4.6em");
    const note = el("p", "quiet", ui.panel, `A simulation, ${SLOW} times slower than life. Don't drop controllers in class.`); note.style.marginTop = "8px";
    ui.table.className = "panel"; const help = el("p", "quiet", ui.table, "The cushion stops it with the same force all the way down. Real landings are rougher."); help.style.margin = "0";
    const check = tasks(ui.steps, [
        { text: "Guess first: what does the sensor read while it falls?", done: () => guess !== null },
        { text: "Let go. Which of the two arrows disappears?", hint: "Pull the Moment slider back to look again.", done: () => falls.length > 0 },
        { text: "Stop in the middle of the fall. Is gravity still there?", hint: "Drag along the chart, or use the Moment slider.", done: () => looked && t > 0.02 && t < f.air - 0.02 },
        { text: "Let it fall from twice as high. What changes, and what doesn't?", done: () => Math.max(...falls) >= 2 * Math.min(...falls) - 0.01 && falls.length > 1 },
        { text: "Make the cushion half as thick. Say first what the landing will read." , done: () => soft <= 0.051 && falls.length > 2 },
    ]);
    const split = el("div", "split half", stage), scene = canvas(split, (g, w, h, c) => drawFall(g, w, h, c, { fall: f, t }));
    const chart = new Chart(el("div", "", split), { x: { min: -0.2, max: 0.7, step: 0.1, digits: 1, name: "Time", unit: "s" }, y: { min: 0, max: 7, step: 1, digits: 0, name: "The sensor reads", unit: "g" }, label: "What the sensor reads before, during and after the fall" });
    chart.onMove = x => { stop(); t = x; looked = true; draw(); };

    function stop() { cancelAnimationFrame(run); run = 0; let_go.textContent = "Let go"; }
    function fresh() { stop(); f = drop(height, soft); t = HOLD; keep({ height: height === 0.5 ? null : height, soft: Math.round(soft * 100) === 10 ? null : Math.round(soft * 100) }); chart.axis({ max: Math.ceil((end() + 0.02) * 10) / 10 }, { max: Math.ceil(f.hit) + 1, step: f.hit > 12 ? 5 : f.hit > 7 ? 2 : 1 }); draw(); }
    function go_() { stop(); t = calm() ? end() : -0.08; begin = 0; const from = t, step = now => { begin ||= now; t = Math.min(end(), from + (now - begin) / 1000 / SLOW); draw(); if (t < end()) run = requestAnimationFrame(step); else land(); }; ui.tell("It falls."); if (calm()) { draw(); land(); } else run = requestAnimationFrame(step); }
    function land() { run = 0; falls.push(height); let_go.textContent = "Again"; const words = { 0: "You said 0.", part: "You said less than 1 g.", 1: "You said 1 g.", more: "You said more than 1 g." }; ui.tell(`It read 0 for ${fmt(f.air)} seconds. Gravity never stopped, but nothing held it. ${words[guess] || ""}`, "good"); check(); }
    function draw() {
        const e = 0.0005, P = [[-0.2, 1]]; for (const [a, b] of [[0, 1], [e, 0], [f.air, 0], [f.air + e, f.hit], [f.end, f.hit], [f.end + e, 1], [end() + 0.3, 1]]) { if (a > t) break; P.push([a, b]); } const v = f.reads(t); P.push([t, v]);
        chart.layers = [{ kind: "band", from: 0, to: f.air, color: "cold", alpha: t > 0 ? 0.1 : 0 }, { kind: "line", points: [[-0.2, 1], [0, 1], [0, 0], [f.air, 0], [f.air, f.hit], [f.end, f.hit], [f.end, 1], [end() + 0.3, 1]], color: "line", wide: 1.5, dash: true, alpha: falls.length ? 0.8 : 0 }, { kind: "line", points: P, color: "ember", wide: 3.5 }, { kind: "dots", points: [[t, v]], r: 7 }, ...(falls.length && !run ? [{ kind: "label", at: [f.air / 2, 0], text: `0 for ${fmt(f.air)} s`, align: "center", dx: 0, dy: -10, color: "cold" }, { kind: "label", at: [f.end, f.hit], text: `${fmt(f.hit, 1)} g`, color: "text" }] : [])];
        sr.set(v > 2 ? fmt(v, 1) : fmt(v, 0)); sa.set(t >= f.air ? f.air : t > 0 ? t : null); sh.set(t >= f.air ? f.hit : null); sT.set((t - HOLD) / (end() - HOLD) * 1000); scene.ask(); check();
        if (!run && !falls.length) ui.tell("It hangs on a hook. What will the sensor read while it falls?");
    }
    leave.push(stop); fresh();
}

/* ---- Swing: a controller on two strings, and the strength of gravity ---- */

let kept = null, taken = false;                                 // a recording stays when somebody looks at another activity, and so does whether it was a real one
function swing() {
    const ui = build(); let look = setup.see === "pull" ? "pull" : "turn", long = clamp(+setup.string || 0.8, 0.2, 2), count = clamp(+setup.n || 10, 1, 15), rows = kept, tops = [], play = 0, rec = null, at = null, mine = taken, seen = new Set([count]), typed = false;
    const hung = () => long + SWING.length - SWING.said;             // the practice pendulum: its middle hangs a little lower than the string says
    const st = stat(ui.stats, "10 swings", { unit: "s" }), s1 = stat(ui.stats, "One swing", { digits: 3, unit: "s", tone: "cold" }), sg = stat(ui.two, "g from the string", { unit: "m/s²", tone: "live" }), sn = stat(ui.two, "g on Earth", { unit: "m/s²" }); sn.set(9.81); const name = st.root.querySelector(".stat-name");
    const row0 = el("div", "", ui.panel), sL = slider(row0, "String", { min: 0.2, max: 2, step: 0.001, value: long, digits: 3, unit: "m", slim: true }, v => { long = v; typed = true; keep({ string: long === 0.8 ? null : long }); if (rows && !mine) { cancelAnimationFrame(play); play = 0; rows = kept = practiceSwing({ length: hung() }); } draw(); }), sN = slider(row0, "Swings", { min: 1, max: 15, step: 1, value: count, digits: 0, slim: true }, v => { count = v; seen.add(v); keep({ n: v === 10 ? null : v }); draw(); });
    const pick = choice(ui.panel, "Look at", [["turn", "Turning"], ["pull", "Pull of the strings"]], look, v => { look = v; keep({ see: v === "turn" ? null : v }); draw(); }); pick.root.style.marginTop = "8px";
    const row = el("div", "row tight", ui.panel); let go1, save; sensorPanel(hand, false);
    const table = new Readings(ui.table, { title: "Peaks", names: "numbers", file: "swing-peaks", removable: false, empty: "No swing yet.", columns: [{ key: "t", name: "time (s)", csv: "time_s", digits: 2 }, { key: "d", name: "since the last", csv: "since_last_s", digits: 2 }] });
    const check = tasks(ui.steps, [
        { text: "Let it swing. How long does one swing take, there and back?", hint: "Each peak is a pass through the lowest point in the same direction.", done: () => tops.length > 10 },
        { text: "Count only one swing, then ten. Which answer do you trust more?", hint: "The Swings slider sets how many are counted.", done: () => seen.has(1) && seen.has(10) && seen.size > 1 },
        { text: "Look at the length of the string and at g. How far from 9.81 is it?", done: () => look === "pull" || typed },
        { text: "Look at the pull of the strings. Why does it have twice as many peaks?", done: () => look === "pull" },
    ]);
    const split = el("div", "split slim", stage), scene = canvas(split, (g, w, h, c) => { const q = at ?? (rows?.at(-1)), i = rows && at !== null ? at : null, r = i === null ? null : rows[i]; drawSwing(g, w, h, c, { body: sensor.kind, length: long, angle: r ? r[3] : 0, pull: r ? r[2] : 1 }); });
    const chart = new Chart(el("div", "", split), { x: { min: 0, max: 30, step: 5, digits: 0, name: "Time", unit: "s" }, y: { min: -50, max: 50, step: 25, digits: 0, name: "Turning", unit: "° per second" }, label: "The swing over 30 seconds" });

    function buttons() {
        row.replaceChildren(); go1 = button(row, rec ? "Stop" : sensor.real ? (mine ? "Record again" : "Record 30 seconds") : rows ? "Swing again" : "Practice swing", () => { if (rec) return finish(); if (sensor.real) return record(); mine = taken = false; show(practiceSwing({ length: hung() }), true); }, "ember");
        save = button(row, "Save the recording", () => { const a = document.createElement("a"), c = [["time_s", "turning_deg_per_s", "pull_g"].join(","), ...rows.map(r => [r[0].toFixed(4), r[1].toFixed(2), r[2].toFixed(4)].join(","))].join("\n"); a.href = URL.createObjectURL(new Blob(["\ufeff" + c], { type: "text/csv" })); a.download = "swing.csv"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }); save.hidden = !rows || !!rec;
    }
    /* The angle of a real swing: the turning added up, with a slow pull back to the middle against the drift. */
    const angles = r => { const m = r.reduce((s, q) => s + q[1], 0) / r.length; let a = 0, t = r[0][0]; return r.map(q => { const d = q[0] - t; t = q[0]; a += (q[1] - m) * d - a * d / 4; return [q[0], q[1], q[2], a]; }); };
    function show(r, slowly) {
        cancelAnimationFrame(play); rows = kept = r; at = 0; buttons(); let begin = 0; const last = r.at(-1)[0], step = now => { begin ||= now; const t = (now - begin) / 1000 * 8; while (at < r.length - 1 && r[at][0] < t) at++; draw(t); if (t < last) play = requestAnimationFrame(step); else { play = 0; at = null; draw(); } };
        if (slowly && !calm()) play = requestAnimationFrame(step); else { play = 0; at = null; draw(); }
    }
    function record() {
        const wait = sensor.kind === "phone" ? 6 : 0; let from = null, awake = null;     // a phone is tapped first and let go then. Its screen has to stay on, or it stops telling
        navigator.wakeLock?.request("screen").then(w => { awake = w; if (!rec) w.release(); }, () => { });
        const off = sensor.on("reading", q => { if (!rec) return; from ??= q.t + wait; rec.left = from - q.t; if (rec.left > 0) return; rec.push([q.t, ...q.g, ...q.a]); if (q.t - rec[0][0] >= 30) finish(); });
        rec = []; rec.off = () => { off(); awake?.release(); }; leave.push(rec.off); chart.layers = []; buttons(); ui.tell(wait ? "Pull it back and let it go." : "Let it swing. The lab listens for 30 seconds.");
    }
    function finish() { const r = rec; rec = null; r.off(); if (r.length < 100 || r.at(-1)[0] - r[0][0] < 3) { buttons(); ui.tell("Too short to find a swing. Record again.", "bad"); return; } mine = taken = true; show(angles(mainTurn(r).map(q => [q[0] - r[0][0], q[1], q[2]]).filter(q => q[0] <= 30)), false); }
    let tick = 0; hear(controls, "frame", (s, now) => { if (!rec || now - tick < 120) return; tick = now; if (rec.left > 0) { const n = Math.ceil(rec.left); ui.tell(`Pull it back and let it go. The lab listens in ${n} ${n === 1 ? "second" : "seconds"}.`); return; } if (!rec.length) return; const t = rec.at(-1)[0] - rec[0][0]; ui.tell(`Let it swing. ${Math.floor(t)} of 30 seconds.`); const R = mainTurn(rec.length > 900 ? rec.filter((q, i) => i % Math.ceil(rec.length / 900) === 0) : rec).map(q => [q[0] - rec[0][0], look === "turn" ? q[1] : q[2]]); scale(R); chart.layers = [{ kind: "line", points: R, wide: 2 }]; });

    function scale(P) { let lo = Math.min(...P.map(p => p[1])), hi = Math.max(...P.map(p => p[1])); if (look === "turn") { const m = Math.max(10, Math.abs(lo), Math.abs(hi)), s = m > 160 ? 100 : m > 80 ? 50 : m > 40 ? 25 : 10, top = Math.ceil(m * 1.08 / s) * s; chart.axis({ max: Math.max(5, Math.ceil(P.at(-1)[0] / 5) * 5) || 30 }, { min: -top, max: top, step: s, digits: 0, name: "Turning", unit: "° per second" }); } else { const s = hi - lo > 0.5 ? 0.2 : hi - lo > 0.2 ? 0.1 : hi - lo > 0.1 ? 0.05 : 0.02; chart.axis({ max: Math.max(5, Math.ceil(P.at(-1)[0] / 5) * 5) || 30 }, { min: Math.floor(lo / s) * s, max: Math.ceil(hi * 1.01 / s) * s, step: s, digits: 2, name: "Pull of the strings", unit: "g" }); } }
    function draw(until) {
        name.textContent = count === 1 ? "1 swing" : `${count} swings`; follow(sL, long); follow(sN, count); scene.ask(); if (rec) return;
        if (!rows) { ui.tell("A controller on two strings. How long does one swing take?"); tops = []; for (const s of [st, s1, sg]) s.set(null); chart.layers = []; check(); return; }
        const k = look === "turn" ? 1 : 2, P = rows.map(r => [r[0], r[k]]); scale(P);
        if (until !== undefined) { chart.layers = [{ kind: "line", points: P.filter(p => p[0] <= until), wide: 2 }]; ui.tell("This swing is made with a formula. It runs 8 times faster than life."); return; }
        tops = hills(P); const each = look === "turn" ? 1 : 2, n = Math.min(count, Math.floor((tops.length - 1) / each)), a = tops[0], b = tops[n * each], T = n > 0 ? (b.t - a.t) / n : null;
        st.set(T ? b.t - a.t : null); s1.set(T); sg.set(T ? gravity(long, T) : null); name.textContent = n === 1 ? "1 swing" : `${Math.max(n, 0)} swings`;
        table.set(tops.map((p, i) => ({ t: p.t, d: i ? p.t - tops[i - 1].t : "" }))); const wide = chart.root.getBoundingClientRect().width / 30 * (tops[1]?.t - a?.t || 0) > 19;
        chart.layers = [...(T ? [{ kind: "band", from: a.t, to: b.t, color: "cold", alpha: 0.12 }] : []), { kind: "line", points: P.length > 2500 ? P.filter((p, i) => i % Math.ceil(P.length / 2500) === 0) : P, wide: 2 }, { kind: "dots", points: tops.map(p => [p.t, p.v]), color: "text", r: 4 }, ...tops.map((p, i) => ({ kind: "label", at: [p.t, p.v], text: String(i + 1), color: i === 0 || i === n * each ? "cold" : "text2", align: "center", dx: 0, dy: -7 })).filter((l, i) => wide || i === 0 || i === n * each)];
        ui.tell(!T ? "The lab found no swing in this recording. Let it swing wider." : look === "turn" ? `From peak 1 to peak ${n + 1}: ${n === 1 ? "one swing" : n + " swings"} in ${fmt(b.t - a.t)} seconds.` : `Two peaks in every swing: ${n === 1 ? "one swing" : n + " swings"} end at peak ${2 * n + 1}.`, T ? "good" : "bad"); check();
    }
    hear(sensor, "source", () => { if (rec && !sensor.real) { rec.off(); rec = null; } buttons(); draw(); }); leave.push(() => cancelAnimationFrame(play)); buttons(); draw();
}

const DO = { lean, axes, fall, swing };
let doing = DO[setup.do] ? setup.do : "lean";
function go(what) { doing = what; keep({ do: what === "lean" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[doing]();
globalThis.lab = { controls, sensor, wire };                    // so that a test, or a curious student, can play it from the console
