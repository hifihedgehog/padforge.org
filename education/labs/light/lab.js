/* The light lab: a color of light is three numbers. Four things to do with it: mix light on a wall, lay paper in it, match a
   color by its numbers, and plan a light that says something. */

import { Controls } from "../lib/input.js";
import { Pad } from "../lib/pad.js";
import { Glow } from "../lib/glow.js";
import { Wire, canWire } from "../lib/wire.js";
import { Readings } from "../lib/readings.js";
import { sharpCanvas } from "../lib/look.js";
import { $, el, setup, keep, choice, chips, slider, toggle, button, tasks as stepList, top, say, fmt } from "../lib/ui.js";
import { LIGHTS, FULL, PAPERS, RAYS, SHORTEST, LONG, STEPS, percent, fromPercent, hex, code, fromCode, bright, luminance, isFull, nameOf, seen, apart, distance, share, targets, write, readSteps, long, colorAt } from "./model.js";

const controls = new Controls(); top(controls);
const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif', TAU = 2 * Math.PI;
const css = c => `rgb(${c.join()})`, only = (i, v) => [0, 1, 2].map(k => k === i ? v : 0), big = t => t[0].toUpperCase() + t.slice(1), list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1);
const ink = c => luminance(c) > 0.18 ? "#0a0e15" : "#ffffff";                       // what can be read on a color
let light = fromCode(setup.rgb) || [FULL, 0, 0], picked = 0, leave = [];              // leave: what the running activity wants undone when another one starts
const hear = (what, fn) => leave.push(controls.on(what, fn));

/* ---- the light bar: the one on the screen, and a real one ---- */

/* Both pictures of the controller come from one camera, so the glowing one takes the place of the plain one and the buttons
   still work. It is drawn at most a fifth of the time, so that a slow computer keeps up with the slider. */
const bar = new class {
    constructor() {
        this.root = el("div"); this.pad = new Pad(this.root, controls, { look: "ps", sticks: [], buttons: ["up", "down", "left", "right", "lb", "rb", "lt", "rt", "a"], label: "Controller with a light bar" }); this.pad.svg.append(this.pad.keys.lb, this.pad.keys.rb); // the trigger's outline reaches over its bumper
        this.glow = new Glow(this.root); this.root.insertBefore(this.glow.canvas, this.pad.svg); this.glow.ready.then(() => this.root.classList.add("lit"));
        this.now = [0, 0, 0]; this.free = 0; this.due = 0; this.busy = false; this.wire = null;
    }
    set(c) {
        if (c.join() === this.now.join()) return; this.now = [...c]; this.send();
        this.due ||= setTimeout(() => { this.due = 0; const t = performance.now(); this.glow.set(...this.now); this.glow.canvas.setAttribute("aria-label", `The light bar is ${nameOf(this.now)}`); this.free = performance.now() + 4 * (performance.now() - t); }, Math.max(0, this.free - performance.now()));
    }
    get real() { return !!this.wire?.real; }
    async send() { if (this.busy || !this.real) return; this.busy = true; let sent = ""; while (this.real && sent !== this.now.join()) { sent = this.now.join(); await this.wire.light(...this.now); await new Promise(ok => setTimeout(ok, 25)); } this.busy = false; }
    /* Inside a click. The browser shows its own list, and the student picks. Says what came of it. */
    async connect() {
        if (this.real) { this.wire.stop(); return "The light bar is let go."; }
        this.wire ||= new Wire(controls, { practice: false });
        try { if (!await this.wire.connect()) return "No controller was picked."; } catch { return "The browser could not open this controller."; }
        if (!await this.wire.light(...this.now)) { const n = this.wire.name; this.wire.stop(); return `${n} has no light bar that a page can set.`; }
        return `${this.wire.name}: its light bar shows this color now.`;
    }
}();

/* The whole screen in one color, a lamp for real paper in a dark room. */
function fill(c) {
    const d = el("div", "fill", document.body), done = () => { d.remove(); removeEventListener("fullscreenchange", left); if (document.fullscreenElement) document.exitFullscreen(); back?.focus(); }, back = document.activeElement, left = () => { if (!document.fullscreenElement) done(); };
    d.style.background = css(c); d.tabIndex = 0; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", `The screen is a ${nameOf(c)} lamp. Escape ends it.`); el("p", "", d, "Hold paper in front of the screen. Tap or press Esc to end.");
    d.addEventListener("click", done); d.addEventListener("keydown", e => { if (["Escape", "Enter", " "].includes(e.key)) { e.preventDefault(); done(); } }); d.focus();
    d.requestFullscreen?.().then(() => addEventListener("fullscreenchange", left)).catch(() => {});
}

/* ---- the parts every activity has ---- */

/* One act can finish more than one step. */
const tasks = (root, steps) => { const one = stepList(root, steps); return () => { for (const _ of steps) one(); }; };

function build(kind) {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage), over = el("div", "", stage), room = el("div", "room " + kind, stage); over.hidden = true;
    choice(el("div", "", hand), "What to do", [["mix", "Mix"], ["paper", "Paper"], ["match", "Match"], ["show", "Signal"]], doing, go).root.querySelector("legend").className = "vh";
    if (kind !== "signal") hand.append(bar.root);
    return { word, over, room, panel: el("div", "panel", hand), row: el("div", "row tight", hand), steps: el("div", "", notes), table: el("div", "", notes), tell(text, tone = "") { word.className = "word " + tone; word.textContent = text; say(text); } };
}

/* Three rows: a light, its slider, its number, and the same number written in percent and in sixteens. */
function lamps(root, get, put, pick) {
    const box = el("div", "lamps", root), rows = LIGHTS.map((n, i) => {
        const r = el("div", "lamp-row " + n.toLowerCase(), box), s = slider(r, n, { min: 0, max: FULL, step: 1, value: get()[i], digits: 0, slim: true }, v => { pick(i); put(i, v); }), w = el("p", "as", r); w.hidden = true; r.addEventListener("focusin", () => pick(i));
        return { r, s, w, p: el("span", "", w), h: el("span", "", w) };
    });
    return {
        set(c) { rows.forEach((q, i) => { if (q.s.value !== c[i]) q.s.set(c[i]); q.p.textContent = `${fmt(percent(c[i]), 0)} percent`; q.h.replaceChildren("hex ", Object.assign(document.createElement("b"), { textContent: hex(c[i]) })); }); },
        pick(i) { rows.forEach((q, k) => q.r.classList.toggle("pick", k === i)); },
        write(p, h) { for (const q of rows) { q.w.hidden = !p && !h; q.p.hidden = !p; q.h.hidden = !h; } },
    };
}

/* The same by controller: D-pad up and down picks a light, left and right change it by 1 (held: faster and faster), the
   triggers change it the faster the farther they are pulled. */
function byHand(get, put, pick, { lb = () => put(picked, 0), rb = () => put(picked, FULL), a = () => {} } = {}) {
    let since = 0, rest = 0, last = 0;
    hear("press", k => { if (k === "up" || k === "down") pick((picked + (k === "down" ? 1 : 2)) % 3); else if (k === "left" || k === "right") { since = performance.now(); put(picked, get()[picked] + (k === "right" ? 1 : -1)); } else if (k === "lb") lb(); else if (k === "rb") rb(); else if (k === "a") a(); });
    hear("frame", (s, now) => {
        const dt = Math.min(50, now - last) / 1000, d = (s.b.right > 0.5) - (s.b.left > 0.5), held = now - since - 350; last = now;
        const v = (d && held > 0 ? d * Math.min(160, 20 + held * 0.08) : 0) + (s.rt ** 2 - s.lt ** 2) * 200; if (!v) { rest = 0; return; }
        rest += v * dt; const n = Math.trunc(rest); if (n) { rest -= n; put(picked, get()[picked] + n); }
    });
}
const whole = v => Math.max(0, Math.min(FULL, Math.round(v)));
let kept = 0, wait = {}; const later = o => { Object.assign(wait, o); clearTimeout(kept); kept = setTimeout(soon, 300); }, soon = () => { clearTimeout(kept); keep(wait); wait = {}; };        // the address, but not on every step of a slider

/* A real light bar, where the browser can reach one. */
function realBar(ui) {
    if (!canWire()) return; const b = button(ui.row, "", async () => { ui.tell(await bar.connect()); word(); }), word = () => { b.textContent = bar.real ? "Let the light bar go" : "Use a real light bar"; }; word();
}

/* ---- Mix: three lights on a wall ---- */

function wallPlan(w, h) { const low = w < 560 ? 54 : 0, r = Math.min((w - 28) / 3.08, (h - 26 - low) / 2.94), d = 0.62 * r, x = w / 2, y = (h - low - 2.93 * r) / 2 + r + d; return { r, d, x, y, low, at: [[x, y - d], [x - d * 0.866, y + d / 2], [x + d * 0.866, y + d / 2]] }; }

/* Each light only touches its own number of a point on the screen, so adding the three pictures gives exactly the color that
   the three numbers name. */
function wall(g, w, h, c, names) {
    const { r, d, x, y, at } = wallPlan(w, h), disc = (q, k = 1) => { g.beginPath(); g.arc(q[0], q[1], r * k, 0, TAU); };
    g.globalCompositeOperation = "lighter";                                           // what the wall scatters into the room
    at.forEach((q, i) => { if (!c[i]) return; const s = g.createRadialGradient(q[0], q[1], r * 0.9, q[0], q[1], r * 1.8); s.addColorStop(0, `rgba(${only(i, c[i])},.2)`); s.addColorStop(1, `rgba(${only(i, c[i])},0)`); g.fillStyle = s; g.fillRect(0, 0, w, h); });
    g.globalCompositeOperation = "source-over"; g.fillStyle = "#000"; for (const q of at) { disc(q, 0.975); g.fill(); }
    g.globalCompositeOperation = "lighter";
    at.forEach((q, i) => { if (!c[i]) return; const s = g.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); s.addColorStop(0, css(only(i, c[i]))); s.addColorStop(0.97, css(only(i, c[i]))); s.addColorStop(1, `rgba(${only(i, c[i])},0)`); g.fillStyle = s; disc(q); g.fill(); });
    g.globalCompositeOperation = "source-over";
    at.forEach((q, i) => { if (c[i] > 60) return; g.setLineDash([7, 8]); g.lineWidth = 1.8; g.strokeStyle = "#8693a6"; g.beginPath(); g.arc(q[0], q[1], r - 2, 0, TAU); g.stroke(); g.setLineDash([]); });
    if (!names) return;
    const spots = [...at.map((q, i) => [x + (q[0] - x) * 1.72, y + (q[1] - y) * 1.72, only(i, c[i])]), ...at.map((q, i) => [x - (q[0] - x) * 1.14, y - (q[1] - y) * 1.14, c.map((v, k) => k === i ? 0 : v)]), [x, y, c]];
    g.textAlign = "center"; g.textBaseline = "middle";
    for (const [tx, ty, q] of spots) {
        const words = nameOf(q).replace("-", "- ").split(" "), lines = words.reduce((o, t) => (o.length && (o.at(-1).endsWith("-") || (o.at(-1) + t).length < 9) ? o[o.length - 1] += (o.at(-1).endsWith("-") ? "" : " ") + t : o.push(t), o), []), z = Math.max(11, Math.min(21, r * 0.1)); g.font = `650 ${z}px ${FONT}`; g.fillStyle = q.some(v => v) ? ink(q) : "#a9b4c4";
        lines.forEach((t, i) => g.fillText(t, tx, ty + (i - (lines.length - 1) / 2) * z * 1.18));
    }
}

function words(c) {
    const on = LIGHTS.filter((_, i) => c[i]).map(n => n.toLowerCase());
    if (!on.length) return "All three lights are off. The wall is black.";
    if (isFull(c)) return on.length === 1 ? `Only ${on[0]} light is on.` : on.length === 2 ? `${big(on[0])} light and ${on[1]} light make ${nameOf(c)}.` : "Red, green and blue light together make white.";
    return `Red ${c[0]}, green ${c[1]}, blue ${c[2]}. This is ${nameOf(c)}.`;
}

function mix() {
    const ui = build("wall"), on = new Set(["names", "percent", "hex"].filter(k => setup[k] === "1")), got = new Set(); let first = !setup.rgb;
    const lampAt = LIGHTS.map((n, i) => { const b = button(ui.room, "", () => { pick(i); put(i, light[i] ? 0 : FULL); }, "lamp"); el("i", "", b); el("span", "", b, n); el("b", "", b); return b; });
    const paint = sharpCanvas(ui.room, (g, w, h) => {
        wall(g, w, h, light, on.has("names")); const { r, at, low } = wallPlan(w, h), [a, b, c] = lampAt, place = (q, o) => Object.assign(q.style, { left: "", right: "", top: "", bottom: "", ...o });
        place(a, { right: `${Math.round(Math.min(w - a.offsetWidth - 6, w / 2 + r * (low ? 0.72 : 0.86)))}px`, top: "12px" }); place(b, { left: "12px", bottom: "12px" }); place(c, { right: "12px", bottom: "12px" });
    });
    const put = (i, v) => { light = light.map((q, k) => k === i ? whole(v) : q); first = false; show(); later({ rgb: code(light) }); }, pick = i => { picked = i; rows.pick(i); lampAt.forEach((b, k) => b.classList.toggle("pick", k === i && controls.source.kind === "real")); };
    const rows = lamps(ui.panel, () => light, put, pick);
    chips(ui.panel, "Write on the screen", [["names", "Names"], ["percent", "Percent"], ["hex", "Hex"]], on, (k, v) => { v ? on.add(k) : on.delete(k); keep({ [k]: v }); rows.write(on.has("percent"), on.has("hex")); show(); });
    button(ui.row, "Save", () => save(), "ember").setAttribute("aria-label", "Save this color"); button(ui.row, "All off", () => { light = [0, 0, 0]; first = false; show(); later({ rgb: code(light) }); }); button(ui.row, "Fill the screen", () => fill(light)); realBar(ui);
    const table = new Readings(ui.table, { title: "Saved colors", file: "light-colors", max: 60, empty: "Press Save, and the color stays here.", columns: [{ key: "n", name: "color" }, { key: "r", name: "red", digits: 0 }, { key: "g", name: "green", digits: 0 }, { key: "b", name: "blue", digits: 0 }] });
    const save = () => table.add({ n: nameOf(light), r: light[0], g: light[1], b: light[2] });
    const check = tasks(ui.steps, [
        { text: "Red light is on. Say what you will see when green comes on too. Then turn it on.", hint: "Press a lamp on the wall, move a slider, or use the D-pad and the triggers.", done: () => got.has("yellow") },
        { text: "Try the other two pairs. Save each color.", done: () => got.has("magenta") && got.has("cyan") },
        { text: "Turn on all three.", done: () => got.has("white") },
        { text: "Make orange. Which light do you turn down?", done: () => got.has("orange") },
        { text: "Make gray. What is the same about its three numbers?", done: () => got.has("gray") },
    ]);
    function show() {
        got.add(nameOf(light)); bar.set(light); rows.set(light); paint();
        lampAt.forEach((b, i) => { b.setAttribute("aria-pressed", light[i] > 0); b.firstChild.style.background = light[i] ? css(only(i, light[i])) : "none"; b.lastChild.textContent = light[i]; b.setAttribute("aria-label", `${LIGHTS[i]} light, ${light[i]}`); });
        ui.tell(first ? "Only red light is on. What happens when you add green?" : words(light)); check();
    }
    ui.room.addEventListener("pointerdown", e => {                                    // a press on the wall is a press on the nearest lamp whose circle it hits
        if (e.target.closest("button")) return; const b = ui.room.getBoundingClientRect(), { r, at } = wallPlan(b.width, b.height), far = at.map(q => Math.hypot(e.clientX - b.left - q[0], e.clientY - b.top - q[1])), i = far.indexOf(Math.min(...far)); if (far[i] < r) lampAt[i].click();
    });
    byHand(() => light, put, pick, { a: save }); hear("source", () => pick(picked)); rows.write(on.has("percent"), on.has("hex")); pick(picked); show();
}

/* ---- Paper: what does a sheet send back? ---- */

const names = i => LIGHTS[i].toLowerCase();
function why(ray, sheet) {
    const on = [0, 1, 2].filter(i => ray[i]), back = on.filter(i => sheet[i]).map(names), stay = on.filter(i => !sheet[i]).map(names);
    return !stay.length ? `The sheet sends all of it back.` : !back.length ? `The sheet takes in the ${list(stay)} light. Nothing comes back.` : `The sheet sends back ${list(back)} and takes in ${list(stay)}.`;
}

/* The light comes from the left, meets the sheet and goes to the eye. Each of the three keeps its own way, so one sees which
   of them stays in the paper. */
function scene(g, w, h, ray, sheet, open) {
    const s0 = Math.min(w / 678, h / 440), out = seen(ray, sheet), y = h * 0.7, lampX = i => w * (0.11 + 0.105 * i), hitX = i => w * (0.29 + 0.19 * i), eye = [w * 0.86, h * 0.2], top0 = h * 0.17;
    const z = Math.max(13, 17 * s0), W = 30 * s0, edge = [[w * 0.2, h * 0.58], [w * 0.8, h * 0.58], [w * 0.93, h * 0.93], [w * 0.07, h * 0.93]], sheetPath = () => { edge.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); };
    const type = (t, x, y0, z, c = "#eef2f7", b = 600) => { g.font = `${b} ${z}px ${FONT}`; g.fillStyle = c; g.fillText(t, x, y0); }; g.textAlign = "center"; g.textBaseline = "middle";
    g.beginPath(); sheetPath(); g.fillStyle = open ? css(out) : "#0d131d"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#8693a6"; if (!open) g.setLineDash([8, 7]); g.stroke(); g.setLineDash([]);
    const beam = (a, b, wa, wb, c, on) => {
        const n = Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2, ox = Math.cos(n) / 2, oy = Math.sin(n) / 2;
        g.beginPath(); g.moveTo(a[0] - ox * wa, a[1] - oy * wa); g.lineTo(b[0] - ox * wb, b[1] - oy * wb); g.lineTo(b[0] + ox * wb, b[1] + oy * wb); g.lineTo(a[0] + ox * wa, a[1] + oy * wa); g.closePath(); g.fillStyle = css(c); g.fill();
        if (on) { g.lineWidth = 1.5; g.strokeStyle = ink(out); g.stroke(); }
    }, beams = on => { for (const i of [0, 1, 2]) if (ray[i]) { if (out[i]) beam([hitX(i), y], eye, W * 1.15, W * 0.3, only(i, out[i]), on); beam([lampX(i), top0], [hitX(i), y], W, W * 1.15, only(i, ray[i]), on); } };
    if (open) {                                                                       // in the air the beams add up, on the sheet each one keeps an edge
        g.save(); g.beginPath(); g.rect(0, 0, w, h); sheetPath(); g.clip("evenodd"); g.globalCompositeOperation = "lighter"; g.globalAlpha = 0.86; beams(false); g.restore();
        g.save(); g.beginPath(); sheetPath(); g.clip(); beams(true); g.restore();
        for (const i of [0, 1, 2]) if (ray[i]) { g.beginPath(); g.ellipse(hitX(i), y, W * 1.05, W * 0.42, 0, 0, TAU); g.fillStyle = out[i] ? css(only(i, out[i])) : "#05070c"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#eef2f7"; g.stroke(); }
        const sum = i => w < 560 ? `\u00d7 ${sheet[i]}` : `${ray[i]} \u00d7 ${sheet[i]} = ${out[i]}`; for (const i of [0, 1, 2]) { type(names(i), hitX(i), y + W * 0.42 + z * 0.85, z * 0.95, ink(out)); type(sum(i), hitX(i), y + W * 0.42 + z * 2.05, z * 1.02, ink(out), 700); }
        if (w >= 560) type("light \u00d7 what the sheet sends back = what your eye gets", w / 2, h * 0.89, z * 0.84, ink(out), 500);
    } else type("?", w / 2, h * 0.76, 90 * s0, "#8693a6");
    for (const i of [0, 1, 2]) { g.beginPath(); g.arc(lampX(i), top0, W / 2, 0, TAU); g.fillStyle = open && ray[i] ? css(only(i, ray[i])) : "#18202e"; g.fill(); g.lineWidth = 2; g.strokeStyle = "#eef2f7"; g.stroke(); type(LIGHTS[i], lampX(i), top0 - W / 2 - z * 2.05, z * 0.95, "#a9b4c4"); type(open ? ray[i] : "\u2013", lampX(i), top0 - W / 2 - z * 0.85, z * 1.05); }
    const [ex, ey] = eye, q = W; g.lineWidth = 2.5; g.strokeStyle = "#eef2f7"; g.fillStyle = "#05070c"; g.beginPath(); g.moveTo(ex - q, ey); g.quadraticCurveTo(ex, ey - q * 0.95, ex + q, ey); g.quadraticCurveTo(ex, ey + q * 0.95, ex - q, ey); g.closePath(); g.fill(); g.stroke(); g.beginPath(); g.arc(ex, ey, q * 0.36, 0, TAU); g.fillStyle = "#eef2f7"; g.fill();
    if (open) { type("Your eye gets", ex - 8 * s0, ey - q * 0.5 - z * 2.1, z * 0.95, "#a9b4c4"); type(out.join(", "), ex - 8 * s0, ey - q * 0.5 - z * 0.9, z * 1.05); }
}

function paper() {
    let sheet = PAPERS[setup.paper] ? setup.paper : "red", ray = RAYS[setup.light] ? setup.light : "red", open = false; const free = setup.guess === "0", papers = Object.keys(PAPERS), rays = Object.keys(RAYS), ui = build("bench-paper");
    const f = el("fieldset", "sheets", ui.panel), id = "p" + Math.random().toString(36).slice(2, 8); el("legend", "", f, "Paper"); const tiles = papers.map(n => { const l = el("label", "", f), i = el("input", "", l); i.type = "radio"; i.name = id; i.checked = n === sheet; l.style.setProperty("--sheet", css(PAPERS[n].map(v => v * FULL))); el("span", "", l, big(n)); i.addEventListener("change", () => { sheet = n; fresh(); }); return i; });
    const lamp = choice(ui.panel, "Light", rays.map(n => [n, big(n)]), ray, v => { ray = v; fresh(); });
    button(ui.row, "Fill the screen", () => fill(RAYS[ray])); realBar(ui);
    const asks = new Map(["black", "red", "green", "blue", "yellow", "magenta", "cyan", "white"].map(n => { const b = button(ui.over, "", () => look(n)); b.style.setProperty("--dot", css(fromCode({ black: "000000", red: "FF0000", green: "00FF00", blue: "0000FF", yellow: "FFFF00", magenta: "FF00FF", cyan: "00FFFF", white: "FFFFFF" }[n]))); el("i", "", b); b.append(big(n)); return [n, b]; }));
    ui.over.className = "guess"; ui.over.hidden = free; ui.over.setAttribute("role", "group"); ui.over.setAttribute("aria-label", "Your guess");
    const paint = sharpCanvas(ui.room, (g, w, h) => scene(g, w, h, RAYS[ray], PAPERS[sheet], open)); ui.room.setAttribute("role", "img");
    const table = new Readings(ui.table, { title: "What you saw", file: "paper-in-light", max: 60, removable: false, empty: "Pick a guess over the picture. Then the light goes on.", columns: [{ key: "l", name: "light" }, { key: "p", name: "paper" }, { key: "g", name: "guess" }, { key: "s", name: "you see" }] }); ui.table.classList.add("tight-table");
    const has = (p, l) => table.rows.some(r => r.p === p && r.l === l), all = p => ["red", "green", "blue"].every(l => has(p, l));
    const check = tasks(ui.steps, [
        { text: "Red paper lies in red light. What will you see? Pick your guess over the picture.", done: () => has("red", "red") },
        { text: "Turn the light to green. Guess before you look.", hint: "Follow the green beam. Where does it end?", done: () => has("red", "green") },
        { text: "Take yellow paper. Try it in red, in green and in blue light.", done: () => all("yellow") },
        { text: "Fill the rest of your table on the sheet.", done: () => all("red") && all("yellow") },
        { text: "In red light, two sheets look just like the white one. Which two, and why?", done: () => has("white", "red") && has("red", "red") && has("yellow", "red") },
    ]);
    function fresh() {
        open = false; keep({ paper: sheet, light: ray }); tiles.forEach((t, i) => { t.checked = papers[i] === sheet; }); lamp.set(ray); bar.set([0, 0, 0]);
        for (const b of asks.values()) { b.disabled = false; b.classList.remove("hit"); b.setAttribute("aria-pressed", "false"); }
        ui.tell(`${big(sheet)} paper, ${ray} light. What will you see?`); ui.room.setAttribute("aria-label", `A sheet of ${sheet} paper in the dark. The ${ray} light is still off.`); paint(); if (free) look("");
    }
    function look(guess) {
        if (open) return; open = true; const c = seen(RAYS[ray], PAPERS[sheet]), n = nameOf(c); bar.set(RAYS[ray]);
        for (const [k, b] of asks) { b.disabled = true; b.classList.toggle("hit", k === n); b.setAttribute("aria-pressed", k === guess); }
        ui.tell(`${big(sheet)} paper in ${ray} light looks ${n}. ${why(RAYS[ray], PAPERS[sheet])}`, guess === n ? "good" : ""); ui.room.setAttribute("aria-label", `A sheet of ${sheet} paper in ${ray} light. Light ${RAYS[ray].join(", ")}. The sheet sends back ${c.join(", ")}.`);
        if (!has(sheet, ray)) table.add({ l: ray, p: sheet, g: guess || "none", s: n }, true); paint(); check();
    }
    const turn = (a, v, d) => a[(a.indexOf(v) + d + a.length) % a.length];
    hear("press", k => { if (k === "left" || k === "right") { ray = turn(rays, ray, k === "right" ? 1 : -1); fresh(); } else if (k === "up" || k === "down") { sheet = turn(papers, sheet, k === "down" ? 1 : -1); fresh(); } else if (k === "a") look(""); });
    fresh();
}

/* ---- Match: how far is one color from another? ---- */

/* The three differences are the edges of a box. The distance is its longest diagonal, and the theorem finds it in two steps:
   across the floor, then up. */
function box(g, w, h, [a, b, c], d) {
    const cs = Math.cos(0.6) * 0.62, sn = Math.sin(0.6) * 0.62, z = Math.max(14, Math.min(21, w / 24)), side = z * 5.1, k = Math.min((w - side - 16) / Math.max(1, a + b * cs), (h - 74) / Math.max(1, c + b * sn)), W = (a + b * cs) * k, H = (c + b * sn) * k, x = 16 + (w - side - 16 - W) / 2, y = (h + H) / 2 - 4, P = (r, s, u) => [x + (r + s * cs) * k, y - (u + s * sn) * k];
    const line = (p, q, col, wide, dash) => { g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.strokeStyle = col; g.lineWidth = wide; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); }, O = P(0, 0, 0), A = P(a, 0, 0), B = P(a, b, 0), C = P(a, b, c); g.lineCap = "round";
    for (const [p, q] of [[P(0, 0, c), P(a, 0, c)], [P(0, b, c), C], [P(0, 0, c), P(0, b, c)], [P(a, 0, c), C], [O, P(0, 0, c)], [A, P(a, 0, c)], [P(0, b, 0), P(0, b, c)], [O, P(0, b, 0)], [P(0, b, 0), B]]) line(p, q, "#3d4b61", 1.5);
    line(O, B, "#7cc7ea", 2, [6, 7]); line(O, A, "#7cc7ea", 4); line(A, B, "#7cc7ea", 4); line(B, C, "#7cc7ea", 4); line(O, C, "#ff6b2c", 5);
    g.font = `650 ${z}px ${FONT}`; g.textBaseline = "middle"; const type = (t, p, col, al = "center") => { g.textAlign = al; g.lineWidth = 6; g.strokeStyle = "#0a0e15"; g.lineJoin = "round"; g.strokeText(t, ...p); g.fillStyle = col; g.fillText(t, ...p); }, mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if (a * k > 24) type(`red ${a}`, [mid(O, A)[0], O[1] + 17], "#eef2f7"); if (b * k > 24) type(`green ${b}`, [mid(A, B)[0] + 10, mid(A, B)[1] + 13], "#eef2f7", "left"); if (c * k > 24) type(`blue ${c}`, [B[0] + 11, mid(B, C)[1]], "#eef2f7", "left");
    if (d) type(d, [mid(O, C)[0] - 12, mid(O, C)[1] - 15], "#ff8a57", "right");
}

function match() {
    const word = setup.code || "sunrise", goals = targets(word).map(p => ({ p, c: p.map(fromPercent) })), view = ["numbers", "both"].includes(setup.show) ? setup.show : "patch", ui = build("pairs"); let at = 0, mine = [0, 0, 0], step = 0, results = []; // step: 0 setting, 1 checked, 2 the distance is on the screen
    const halves = el("div", "halves", ui.room), A = el("div", "half", halves), B = el("div", "half", halves); el("h2", "", A, "Target"); el("h2", "", B, "Yours"); const given = el("dl", "", A), between = el("div", "between", ui.room), sums = el("dl", "", between), draw = el("div", "box", between), paint = sharpCanvas(draw, (g, w, h) => { if (step) box(g, w, h, apart(goals[at].c, mine), step === 2 ? fmt(distance(goals[at].c, mine), 1) : ""); });
    const put = (i, v) => { mine = mine.map((q, k) => k === i ? whole(v) : q); step = 0; show(); }, pick = i => { picked = i; rows.pick(i); }, rows = lamps(ui.panel, () => mine, put, pick);
    choice(ui.panel, "Show the target as", [["patch", "Color"], ["numbers", "Percents"], ["both", "Both"]], view, v => { keep({ show: v === "patch" ? null : v }); go("match"); });
    const f = el("form", "pair", ui.panel), l = el("label", "", f), q = (el("span", "", l, "Code word").style.fontStyle = "normal", el("input", "", l)); q.value = word; q.maxLength = 16; Object.assign(q.style, { width: "7em", textAlign: "left" }); el("button", "", f, "Open").type = "submit"; f.addEventListener("submit", e => { e.preventDefault(); keep({ code: q.value.trim() === "sunrise" ? null : q.value.trim() }); go("match"); });
    const main = button(ui.row, "Check", () => press(), "ember"), again = button(ui.row, "Start over", () => { at = 0; results = []; table.clear(); next(); }); realBar(ui);
    const table = new Readings(ui.table, { title: "Your matches", file: "light-matches", removable: false, empty: "Match a color and check it.", columns: [{ key: "w", name: "target" }, { key: "m", name: "yours" }, { key: "d", name: "distance", digits: 1 }] }); ui.table.classList.add("tight-table");
    const check = tasks(ui.steps, [
        { text: view === "patch" ? "Set your three lights until your half looks like the target." : "Turn the three percents into numbers from 0 to 255 and set them.", hint: view === "numbers" ? "100 percent is 255." : "Hide the seam between the two halves.", done: () => step > 0 || results.length > 0 },
        { text: "Copy the three differences. Square them, add them, and take the square root.", done: () => step === 2 || results.length > 0 },
        { text: "Press Show the distance. Is it the same as yours?", done: () => results.length > 0 },
        { text: "Match all five. Which color was the hardest?", done: () => results.length > 4 },
        { text: "Open the same code word with the target in percents. Are you closer now?", done: () => view !== "patch" && results.length > 0 },
    ]);
    function press() {
        if (step === 0) step = 1;
        else if (step === 1) { step = 2; const d = distance(goals[at].c, mine); results.push(d); table.add({ w: goals[at].c.join(", "), m: mine.join(", "), d }, true); }
        else { at++; if (at < goals.length) return next(); at = 0; results = []; return next(); }
        show(); check();
    }
    function next() { mine = [0, 0, 0]; step = 0; show(); }
    function show() {
        const g = goals[at], [a, b, c] = apart(g.c, mine), d = distance(g.c, mine), plain = view !== "numbers" || step === 2; ui.room.classList.toggle("checked", step > 0); between.hidden = !step;
        A.style.background = plain ? css(g.c) : "#0a0e15"; B.style.background = css(mine); given.hidden = view === "patch"; given.replaceChildren(...LIGHTS.flatMap((n, i) => [el("dt", "", null, n), el("dd", "", null, `${g.p[i]} percent`)])); rows.set(mine); bar.set(mine);
        if (step) sums.replaceChildren(...LIGHTS.flatMap((n, i) => [el("dt", "", null, `${n} is off by`), el("dd", "", null, [a, b, c][i])]), Object.assign(el("dd", "sum"), { innerHTML: step === 2 ? `${a}\u00b2 + ${b}\u00b2 + ${c}\u00b2 = ${a * a + b * b + c * c}<br>The distance is <strong>${fmt(d, 1)}</strong><br>${fmt(share(d), 1)} percent of the longest one` : "How long is the way straight across the box?" }));
        ui.tell(step === 2 ? `Color ${at + 1} of 5: you are ${fmt(d, 1)} away.${d < 0.5 ? " That is the same color." : ""}` : step ? "Three differences. How far is that in all?" : `Color ${at + 1} of 5. ${view === "numbers" ? "Set the three numbers." : "Make your half the same."}`, step === 2 && share(d) < 10 ? "good" : "");
        main.textContent = step === 0 ? "Check" : step === 1 ? "Show the distance" : at < 4 ? "Next color" : "Play again"; paint(); A.setAttribute("aria-label", `The target is ${nameOf(g.c)}`);
    }
    byHand(() => mine, put, pick, { a: press }); pick(picked); next();
}

/* ---- Signal: a light that says something ---- */

const SAMPLE = "FF8000.10j-000000.4j-FF8000.4j-000000.12j";
function signal() {
    const ui = build("signal"), born = !!setup.says && !signal.mine; let steps = readSteps(setup.seq) || readSteps(SAMPLE), at = 0, t0 = 0, playing = false, played = false, gray = setup.gray === "1", spot = 0; signal.mine = true;
    const plain = c => { const v = Math.round(255 * bright(c)); return [v, v, v]; }, face = c => gray ? plain(c) : c, big0 = el("div", "big-pad", ui.room); big0.append(bar.root); const strip = el("div", "strip", ui.room);
    /* Each step as wide as its time and as high as it is bright, so that the signal can be read without its colors. */
    const paint = sharpCanvas(strip, (g, w, h) => {
        const k = w / long(steps), H = h - (h > 140 ? 54 : 40), y = c => H - 5 - bright(c) * (H - 14); let x = 0;
        steps.forEach((s, i) => { const n = steps[(i + 1) % steps.length], x2 = x + s.t * k, q = g.createLinearGradient(x, 0, x2, 0), a = face(s.c), b = face(n.c); q.addColorStop(0, css(a)); q.addColorStop(1, css(s.fade ? b : a)); g.beginPath(); g.moveTo(x, H); g.lineTo(x, y(s.c)); g.lineTo(x2 - 1.5, s.fade ? y(n.c) : y(s.c)); g.lineTo(x2 - 1.5, H); g.closePath(); g.fillStyle = q; g.fill(); g.lineWidth = 1.5; g.strokeStyle = "#8693a6"; g.stroke(); x = x2; });
        if (playing) { g.fillStyle = "#ff6b2c"; g.fillRect(spot * k - 1.5, 0, 3, H + 2); }
    });
    const head = el("h2", "", ui.panel); head.style.marginBottom = "6px";
    const change = (o, soft) => { steps = steps.map((s, i) => i === at ? { ...s, ...o } : s); later({ seq: write(steps) }); show(soft); }, put = (i, v) => change({ c: steps[at].c.map((q, k) => k === i ? whole(v) : q) }), pick = i => { picked = i; rows.pick(i); }, rows = lamps(ui.panel, () => steps[at].c, put, pick);
    const time = slider(ui.panel, "Seconds", { min: SHORTEST, max: LONG, step: 0.1, value: steps[at].t, slim: true }, v => change({ t: v })); time.root.style.setProperty("--name", "4.2em");
    const how = choice(ui.panel, "Then it", [["jump", "Jumps to the next"], ["fade", "Fades into it"]], "jump", v => change({ fade: v === "fade" })); how.root.querySelector("legend").className = "vh";
    const play = button(ui.row, "Play", () => run(!playing), "ember"), more = button(ui.row, "Add a step", () => { if (steps.length < STEPS) { steps = [...steps.slice(0, at + 1), { ...steps[at], c: [...steps[at].c] }, ...steps.slice(at + 1)]; go2(at + 1); } }), less = button(ui.row, "Remove", () => { if (steps.length > 1) { steps = steps.filter((_, i) => i !== at); go2(Math.min(at, steps.length - 1)); } }); less.setAttribute("aria-label", "Remove this step"); realBar(ui);
    const p2 = el("div", "panel says", hand), l = el("label", "", p2, "What it says"), said = el("input", "", p2); hand.insertBefore(p2, ui.row); l.htmlFor = said.id = "says"; said.maxLength = 60; said.value = setup.says || ""; said.placeholder = "My battery is low."; said.addEventListener("input", () => { later({ says: said.value.trim() }); check(); });
    if (born) { said.hidden = true; const b = button(p2, "Show what it says", () => { said.hidden = false; b.remove(); said.focus(); }, "small"); }
    toggle(p2, "Without color", gray, v => { gray = v; keep({ gray: v }); show(); });
    ui.table.remove();
    const check = tasks(ui.steps, [
        { text: "Press Play and watch the light. What could it want to say?", done: () => played },
        { text: "Now make your own. Write what it says to the player.", done: () => said.value.trim().length > 3 },
        { text: "Pick a step in the picture. Set its color and its time. Do that for every step.", hint: "A step takes 0.4 seconds or more, so that nothing flashes too fast.", done: () => write(steps) !== SAMPLE && steps.filter((s, i) => write([s]) !== SAMPLE.split("-")[i]).length > 1 },
        { text: "Turn on Without color and play it. Can you still read it?", done: () => gray && playing },
        { text: "Let another pair watch. What do they read?" },
    ]);
    const go2 = i => { at = i; later({ seq: write(steps) }); show(); };
    function run(on) { playing = on; played ||= on; t0 = performance.now(); spot = 0; play.textContent = on ? "Stop" : "Play"; play.setAttribute("aria-pressed", on); show(); check(); }
    let made = "";
    function show() {
        const total = long(steps), sign = steps.map(s => s.t).join() + steps.length; head.textContent = `Step ${at + 1} of ${steps.length}`; rows.set(steps[at].c); if (time.value !== steps[at].t) time.set(steps[at].t); how.set(steps[at].fade ? "fade" : "jump"); more.disabled = steps.length >= STEPS; less.disabled = steps.length < 2;
        if (made !== sign) { for (const b of strip.querySelectorAll("button")) b.remove(); steps.forEach((s, i) => { const b = button(strip, "", () => { at = i; show(); }), w = el("span", "", b); el("i", "", w).style.fontStyle = "normal"; el("small", "", w); }); made = sign; }
        let x = 0; [...strip.querySelectorAll("button")].forEach((b, i) => { const s = steps[i]; Object.assign(b.style, { left: x / total * 100 + "%", width: s.t / total * 100 + "%" }); x += s.t; const [n, m] = b.firstChild.children; n.textContent = gray ? "" : isFull(s.c) && !s.c.some(Boolean) ? "off" : nameOf(s.c); m.textContent = `${fmt(s.t, 1)} s`; b.setAttribute("aria-pressed", i === at); b.setAttribute("aria-label", `Step ${i + 1}: ${nameOf(s.c)}, ${fmt(s.t, 1)} seconds, then it ${s.fade ? "fades" : "jumps"}`); });
        if (!playing) { bar.set(face(steps[at].c)); ui.tell(`Step ${at + 1}: ${isFull(steps[at].c) && !steps[at].c.some(Boolean) ? "off" : nameOf(steps[at].c)} for ${fmt(steps[at].t, 1)} seconds.`); } else ui.tell(`${steps.length} steps in ${fmt(total, 1)} seconds, again and again.`);
        paint(); check();
    }
    hear("frame", (s, now) => { if (!playing) return; spot = ((now - t0) / 1000) % long(steps); bar.set(face(colorAt(steps, spot).c)); paint(); });
    byHand(() => steps[at].c, put, pick, { a: () => run(!playing), lb: () => go2((at + steps.length - 1) % steps.length), rb: () => go2((at + 1) % steps.length) }); pick(picked); show();
}

const DO = { mix, paper, match, show: signal };
let doing = DO[setup.do] ? setup.do : "mix";
function go(what) { doing = what; keep({ do: what === "mix" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[doing]();
globalThis.lab = { controls, bar, get light() { return light; } };                     // so that a test, or a curious student, can play it from the console
