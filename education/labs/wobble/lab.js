/* The wobble lab: a weight that sits beside the middle of a shaft pushes its case around. Turn: speed, weight and radius, with
   the force as an arrow and as waves. Record: turns in a second, counted in a recording or heard from a real controller. Graph:
   the same forces over ω and over ω². Motors: what the two motors of a DualShock can do, and what a shaker can. */

import { Controls } from "../lib/input.js";
import { Wire, canWire } from "../lib/wire.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { tone } from "../lib/sound.js";
import { by, picture } from "../lib/museum.js";
import { $, el, setup, keep, stat, choice, slider, button, tasks, top, say, fmt, readNumber } from "../lib/ui.js";
import { PARTS, WISHES, LENGTH, omega, push, meets, recording, judge, worst } from "./model.js";
import { Spin } from "./spin.js";

const controls = new Controls(), wire = new Wire(controls, { practice: false }), stage = $("#stage"), hand = $("#hand"), notes = $("#notes");
top(controls);

/* What stays while the page is open: the setting of each part, the saved forces, the answers and the wishes that were met. */
const now = Object.fromEntries(Object.values(PARTS).map(p => [p.id, { ...p }])), saved = [], found = [], met = Object.fromEntries(WISHES.map(w => [w.id, new Map()]));
let part = PARTS[setup.part] ? setup.part : "large", doing, leave = [], view = null;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), room = (p, k) => k === "f" ? [p.from, p.to] : k === "g" ? (p.weights ? [p.weights.min, p.weights.max] : [p.g, p.g]) : p.most ? [0, p.most] : [0.5, 5.5];
for (const k of ["f", "g", "mm"]) if (Number.isFinite(parseFloat(setup[k]))) now[part][k] = clamp(parseFloat(setup[k]), ...room(PARTS[part], k));      // an address asks for no more than the sliders give

const hear = (what, fn) => leave.push(controls.on(what, fn)), one = p => p === "shaker" ? "shakes" : "turns", small = s => s[0].toLowerCase() + s.slice(1);
const remember = () => { const s = now[part], p = PARTS[part]; keep({ part: part === "large" ? null : part, f: s.f === p.f ? null : s.f, g: s.g === p.g ? null : s.g, mm: s.mm === p.mm ? null : s.mm }); };

/* ---- the parts that every activity has ---- */

function build() {
    for (const f of leave) f(); leave = []; view = null;
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage), steps = el("div"), more = el("div");
    choice(el("div", "", hand), "What to do", [["turn", "Turn"], ["record", "Record"], ["graph", "Graph"], ["motors", "Motors"]], doing, v => go(v)).root.querySelector("legend").className = "vh";
    notes.append(steps, more);
    return { steps, more, tell(text, kind = "") { word.className = "word " + kind; if (word.textContent !== text) { word.textContent = text; say(text); } } };
}

const DISC = '<svg viewBox="-13 -13 26 26" aria-hidden="true"><path transform="rotate(-38)" d="M0-10A10 10 0 0 1 0 10Z" fill="currentColor"/><circle r="2.4" fill="currentColor"/></svg>', COIL = '<svg viewBox="-13 -13 26 26" aria-hidden="true"><path d="M0-9V9M-4-5.5 0-9.5 4-5.5M-4 5.5 0 9.5 4 5.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/* The real controller with what shakes in it, and the part to look at. */
function inside(parts) {
    const p = PARTS[part], who = by(p.pad), box = el("div", "wobble-pad", hand), f = el("figure", "", box), pick = k => { part = k; remember(); go(doing, "part"); };
    f.append(picture(p.pad, { view: "front", css: "wobble-photo", sizes: "300px", alt: `${who.name}, from the front` }));
    if (p.pad === "dualshock") for (const k of ["large", "small"]) { const b = el("button", `wobble-grip ${k}`, f); b.type = "button"; b.innerHTML = DISC; b.setAttribute("aria-pressed", k === part); b.setAttribute("aria-label", `${PARTS[k].name}, in the ${k === "large" ? "left" : "right"} grip`); b.addEventListener("click", () => pick(k)); }
    else for (const k of ["left", "right"]) el("span", `wobble-coil ${k}`, f).innerHTML = COIL;
    const c = el("figcaption", "", box); el("b", "", c, `${who.name}, ${who.year}.`); c.append(p.pad === "dualshock" ? " Two motors in the grips." : " Two shakers in the grips.");
    choice(el("div", "wobble-part", hand), "Which part", parts.map(k => [k, PARTS[k].name]), part, pick).root.querySelector("legend").className = "vh";
    hear("press", k => { const to = { lb: "large", rb: "small", y: "shaker" }[k]; if (to && to !== part && parts.includes(to)) pick(to); });
}

/* The right trigger is the gas: let go, and the speed is back where it was. The D-pad goes one step. */
function gas(s, p, put) {
    let base = null; hear("state", c => { if (c.rt > 0.04) { base ??= s.f; put({ f: Math.round(p.from + c.rt * (p.to - p.from)) }); } else if (base !== null) { const f = base; base = null; put({ f }); } });
    hear("press", k => { if (k === "left" || k === "right") put({ f: s.f + (k === "left" ? -1 : 1) }); });
}

/* ---- Turn: faster, heavier, farther out ---- */

function turn() {
    if (part === "shaker") part = "large";
    const p = PARTS[part], s = now[part], ui = build(), start = s.f; let moved = false;
    view = new Spin(el("div", "wobble-spin", stage)); leave.push(() => view.end()); inside(["large", "small"]);
    const stats = el("div", "stats", hand), sf = stat(stats, "Turns a second", { digits: 0, tone: "live" }), sn = stat(stats, "Force", { unit: "N", tone: "live" }), set = el("div", "panel wobble-set", hand);
    const q = {
        f: slider(set, "Turns a second", { min: p.from, max: p.to, step: 1, value: s.f, digits: 0, slim: true }, v => put({ f: v })),
        g: slider(set, "Mass", { ...p.weights, value: s.g, unit: "g", slim: true }, v => put({ g: v })),
        mm: slider(set, "Radius", { min: 0.5, max: 5.5, step: 0.25, value: s.mm, digits: 2, unit: "mm", slim: true }, v => put({ mm: v })),
    };
    const row = el("div", "row tight", hand); button(row, "Save", () => save(), "ember").setAttribute("aria-label", "Save this force");
    button(row, "Hear it", () => { hush?.(); hush = tone(s.f, 1500, { gain: 0.06 + 0.2 * Math.min(1, view.push / 5), shape: "sawtooth" }); }); let hush = null; leave.push(() => hush?.());
    const still = button(row, "", () => { view.hold(!view.held); still.textContent = view.held ? "Go" : "Freeze"; }); still.textContent = view.held ? "Go" : "Freeze";
    button(row, "Reset", () => put({ g: p.g, mm: p.mm }));
    const table = new Readings(ui.more, { title: "Saved forces", file: "wobble-forces", max: 40, empty: "Press Save, and the force stays here.", columns: [{ key: "f", name: "turns/s", digits: 0 }, { key: "g", name: "g" }, { key: "mm", name: "mm" }, { key: "n", name: "N", csv: "force N" }] });
    if (saved.length) table.set(saved); table.onChange = rows => { saved.splice(0, saved.length, ...rows); check(); };
    const save = () => { const r = { f: s.f, g: s.g, mm: s.mm, n: view.push }; if (saved.some(o => o.f === r.f && o.g === r.g && o.mm === r.mm)) ui.tell("This one is in the table already."); else table.add(r); };
    const plain = () => part === "large" && s.g === p.g && s.mm === p.mm, check = tasks(ui.steps, [
        { text: "Make the weight turn faster. What do the waves do?", hint: "Move the slider, or drag across the picture. On a controller, pull the right trigger.", done: () => moved },
        { text: "Save the force at 10, 20, 30 and 40 turns a second.", hint: "Large motor, 10 g at 5 mm.", done: () => [10, 20, 30, 40].every(f => saved.some(r => r.f === f && r.g === 10 && r.mm === 5)) },
        { text: "Stay at 40 turns a second, but push only as hard as at 20. What did you change?", done: () => part === "large" && s.f === 40 && Math.abs(view.push - push(10, 5, 20)) < 0.06 },
        { text: "Press Reset. Guess the force at 50 turns a second, then set it.", done: () => plain() && s.f === 50 },
    ], { keep: true });
    function put(o) {
        Object.assign(s, o); s.f = clamp(s.f, p.from, p.to); if (s.f >= start + 10) moved = true;
        view.set(s.g === 0 ? s : { ...s, full: p.g }); q.f.set(s.f); q.g.set(s.g); q.mm.set(s.mm); sf.set(s.f); sn.set(view.push);
        ui.tell(`The weight turns ${s.f} times a second. One second takes a minute here.`); remember(); check();
    }
    view.onScrub = d => put({ f: s.f + d }); gas(s, p, put); hear("press", k => { if (k === "a") save(); }); put({});
}

/* ---- Record: how many turns in a second? ---- */

const MOTOR = { large: "large motor", small: "small motor" }, answers = root => new Readings(root, { title: "Found", file: "wobble-turns", max: 30, removable: false, empty: "No answer yet.", columns: [{ key: "from", name: "recording" }, { key: "motor", name: "motor" }, { key: "f", name: "turns/s", digits: 0 }] });
function record() {
    const ui = build(), real = setup.kind === "real";
    choice(el("div", "", hand), "What shakes", [["word", "Recording"], ["real", "Real controller"]], real ? "real" : "word", v => { keep({ kind: v === "real" ? "real" : null }); go("record", "kind"); }).root.classList.add("wobble-kind");
    hand.querySelector(".wobble-kind legend").className = "vh"; (real ? feel : tape)(ui);
}
function answer(root, name, fn, act = "Check") {
    const f = el("form", "wobble-line", root), id = "w" + Math.random().toString(36).slice(2, 8), l = el("label", "", f, name), t = el("input", "wobble-number", f); l.htmlFor = t.id = id; t.inputMode = "decimal"; t.autocomplete = "off"; el("button", "ember", f, act).type = "submit";
    f.addEventListener("submit", e => { e.preventDefault(); const v = readNumber(t.value); t.toggleAttribute("aria-invalid", !Number.isFinite(v)); if (Number.isFinite(v)) fn(v); }); return t;
}

function tape(ui) {
    if (part === "shaker") part = "large";
    const word = (setup.code || "wood").slice(0, 16), rec = recording(word, part); let long = setup.zoom === "1" ? 0.1 : LENGTH, at = [long * 0.1, long * 0.3], grab = null;
    const chart = new Chart(el("div", "", stage), { x: { min: 0, max: long, step: long / 5, name: "Time", unit: "s" }, y: { min: -1.2, max: 1.2, step: 1, hide: true }, label: `A recording of a controller that shakes on a table, made by the lab from the word ${word}. ${rec.peaks.length} peaks in half a second.` });
    choice(el("div", "wobble-part", hand), "Which motor", [["large", "Large motor"], ["small", "Small motor"]], part, v => { part = v; remember(); go("record", "part"); }).root.querySelector("legend").className = "vh";
    const sd = stat(el("div", "stats", hand), "Time between the lines", { digits: 3, unit: "s", tone: "live" }), set = el("div", "panel wobble-set", hand);
    const lines = [0, 1].map(i => slider(set, `Line ${i + 1}`, { min: 0, max: long, step: long / 500, value: at[i], digits: 3, unit: "s", slim: true }, v => { at[i] = v; draw(); }));
    answer(el("div", "panel", hand), "Turns a second", v => {
        const how = judge(v, rec.f, ...at), who = `the ${MOTOR[part]}`;
        if (how === "right") { if (!found.some(r => r.from === word && r.motor === part)) { found.push({ from: word, motor: part, f: rec.f }); table.add(found.at(-1), true); } ui.tell(`Yes. In this recording ${who} turns ${rec.f} times a second.`, "good"); }
        else ui.tell({ count: "That is close to the count itself. Divide it by the time between the lines.", peaks: "Count the gaps and not the peaks. Ten peaks have nine gaps between them.", minute: "That is how often it turns in a minute.", twice: "That is about twice or half of it. From one peak to the next is one turn." }[how] || "Not yet. Put both lines on peaks, count the gaps between them, and divide by the time.", "bad");
        check();
    });
    const tools = el("div", "panel", hand), f = el("form", "wobble-line", tools), l = el("label", "", f, "Word"), t = el("input", "", f); l.htmlFor = t.id = "wobble-word"; t.value = word; t.maxLength = 16; t.autocomplete = "off"; el("button", "", f, "Open").type = "submit";
    f.addEventListener("submit", e => { e.preventDefault(); keep({ code: t.value.trim() && t.value.trim() !== "wood" ? t.value.trim() : null }); go("record"); }); el("p", "quiet", tools, "The same word gives the same recording.").style.marginTop = "8px";
    const row = el("div", "row tight", hand), zoom = button(row, "", () => { keep({ zoom: long === 0.1 ? null : "1" }); go("record", "zoom"); }); zoom.className = "wobble-zoom"; zoom.textContent = long === 0.1 ? "Show 0.5 s" : "Show 0.1 s"; let hush = null; button(row, "Hear it", () => { hush?.(); hush = tone(rec.f, 1500, { gain: 0.2, shape: "sawtooth" }); }); leave.push(() => hush?.());
    const table = answers(ui.more); if (found.length) table.set(found);
    const near = x => rec.peaks.some(q => Math.abs(q - x) < 0.13 / rec.f), check = tasks(ui.steps, [
        { text: "Put the two lines on two peaks that are far apart.", hint: "Drag them, or use the sliders.", done: () => near(at[0]) && near(at[1]) && Math.abs(at[1] - at[0]) * rec.f > 7.5 },
        { text: "Count the shakes between them. Divide by the time, type the answer and press Check.", hint: "Count the gaps and not the peaks.", done: () => found.some(r => r.motor === "large") },
        { text: "Open the small motor's recording. How can you count that one?", hint: "Look at a shorter piece of time.", done: () => found.some(r => r.motor === "small") },
    ], { keep: true });
    chart.root.addEventListener("pointerdown", () => { grab = null; }, true);
    chart.onMove = x => { grab ??= Math.abs(x - at[0]) <= Math.abs(x - at[1]) ? 0 : 1; at[grab] = x; lines[grab].set(x); draw(); };
    const points = long < LENGTH ? rec.points.filter(q => q[0] <= long) : rec.points.filter((_, i) => !(i % 2));
    function draw() {
        chart.layers = [{ kind: "band", from: Math.min(...at), to: Math.max(...at), color: "cold", alpha: 0.1 }, { kind: "line", points, color: "ember", wide: 2.5 }, ...at.map((x, i) => ({ kind: "vline", x, color: "cold", wide: 2.5, name: String(i + 1) }))];
        sd.set(Math.abs(at[1] - at[0])); check();
    }
    ui.tell("A controller shakes on a table. How often does its motor turn in a second?"); draw();
}

/* The motors of a real controller, and only after a press on Run. */
const motor = () => { try { return controls.source.kind === "real" && !!navigator.getGamepads()[controls.source.index]?.vibrationActuator?.playEffect; } catch { return false; } };
const way = () => wire.real ? "wire" : motor() ? "motor" : controls.source.kind === "real" && canWire() && /dualsense|dualshock|wireless controller/i.test(controls.source.name) ? "ask" : "none";
function feel(ui) {
    let hz = +setup.hz || 60, strength = 100, end = 0, on = false, hush = null; const ran = new Set();
    const chart = new Chart(el("div", "", stage), { x: { min: 0, max: 0.2, step: 0.05, name: "Time", unit: "s" }, y: { min: -1.3, max: 1.3, step: 1, hide: true }, label: "The wave of the tone" }), box = el("div", "panel", hand), note = el("p", "quiet wobble-note", box), ask = el("div", "row", box);
    const power = slider(box, "Strength", { min: 30, max: 100, step: 5, value: 100, unit: "%", digits: 0 }, v => { strength = v; }), run = el("div", "row tight", box), keys = [["left", "Run left motor"], ["right", "Run right motor"]].map(([k, t]) => button(run, t, () => start(k), "ember")); button(run, "Stop", () => stop());
    const ear = el("div", "panel", hand); slider(ear, "Tone", { min: 20, max: 250, step: 1, value: hz, digits: 0, log: true }, v => { hz = v; keep({ hz: v === 60 ? null : v }); wave(); if (hush) play(); }); const listen = el("div", "row tight", ear); button(listen, "Play the tone", () => play()); button(listen, "Quiet", () => { hush?.(); hush = null; });
    answer(el("div", "panel", hand), "Turns a second", v => { if (v < 5 || v > 400) { ui.tell("A motor in a controller turns about 20 to 250 times a second.", "bad"); return; } const who = ran.has("right") && last === "right" ? "small" : "large"; found.push({ from: "my controller", motor: who, f: v }); table.add(found.at(-1)); ui.tell(`Kept: ${fmt(v, 0)} turns a second.`, "good"); check(); }, "Keep"); let last = "left";
    const table = answers(ui.more); if (found.length) table.set(found);
    const check = tasks(ui.steps, [
        { text: "Lay the controller flat on a table and run the left motor.", hint: "It holds the large weight.", done: () => ran.has("left") },
        { text: "Find its turns a second and press Keep.", hint: "Use a sound app on a phone, or move the tone until it hums like the motor.", done: () => found.some(r => r.from === "my controller") },
        { text: "Run it again at 50 percent. What changes besides the force?", hint: "Listen.", done: () => ran.has("soft") },
    ], { keep: true });
    async function start(which) { stop(); const v = strength / 100, strong = which === "left" ? v : 0, weak = which === "right" ? v : 0, ok = wire.real ? await wire.shake(strong, weak) : (controls.rumble({ strong, weak, ms: 3000 }), motor()); if (!ok) { state(); return; } on = true; last = which; ran.add(strength > 60 ? which : which === "left" ? "soft" : "soft right"); end = setTimeout(stop, 3000); ui.tell(`The ${which} motor runs at ${strength} percent for three seconds.`); check(); }
    function stop() { clearTimeout(end); if (!on) return; on = false; if (wire.real) wire.shake(0, 0); else controls.rumble({ ms: 1 }); }
    function play() { hush?.(); hush = tone(hz, 2500, { gain: 0.2, shape: "sawtooth" }); }
    function wave() { const o = []; for (let i = 0; i <= 0.2 * hz + 1; i++) o.push([i / hz, 0], [(i + 0.5) / hz, 1], [(i + 0.5) / hz, -1]); chart.layers = [{ kind: "line", points: o, color: "ember" }]; }
    function state() {
        const w = way(), ok = w === "wire" || w === "motor"; for (const b of keys) b.disabled = !ok; power.root.hidden = !ok; ask.replaceChildren(); ask.hidden = w !== "ask";
        note.textContent = ok ? "Motors run for three seconds, and only after you press Run." : w === "ask" ? "The browser asks once before a page may shake this controller." : "No controller here that this page can shake. Connect one and press a button on it, in Chrome or Edge on a computer. An iPad and Firefox can't run the motors.";
        if (w === "ask") button(ask, "Use this controller", async () => { try { await wire.connect(); } catch { /* the list was closed */ } state(); }, "ember");
    }
    hear("source", state); leave.push(wire.on("source", state), stop, () => hush?.()); state(); wave(); check(); ui.tell("Run a motor and listen. How often does it turn in a second?");
}

/* ---- Graph: the same points over ω and over ω² ---- */

function graph() {
    const ui = build(), two = el("div", "wobble-two", stage), groups = Object.values(Object.groupBy ? Object.groupBy(saved, r => (r.g * r.mm).toFixed(4)) : saved.reduce((o, r) => ((o[(r.g * r.mm).toFixed(4)] ||= []).push(r), o), {})).sort((a, b) => b.length - a.length);
    const own = groups[0]?.length > 2 ? groups[0] : null, rows = own || [10, 20, 30, 40].map(f => ({ f, g: 10, mm: 5, n: push(10, 5, f) })), pts = rows.map(r => [r.f, r.n]), high = Math.max(...pts.map(p => p[1])), fast = Math.max(...pts.map(p => p[0])), tall = [1, 2, 5, 10, 20, 40].find(v => high <= v) || 100;
    const chart = (name, x) => { const b = el("div", "", two); el("h3", "", b, name); return new Chart(el("div", "", b), { x, y: { min: 0, max: tall, step: tall / 5, name: "Force", unit: "N" }, label: name }); }, w = fast > 60 ? 1200 : 300;
    const left = chart("Force against ω", { min: 0, max: w, step: w / 3, name: "ω", unit: "rad/s" }), k2 = fast > 60 ? 1200 : 80, right = chart("Force against ω²", { min: 0, max: k2, step: k2 / 4, name: "ω²", unit: "thousand rad²/s²" });
    const a0 = high / omega(fast), b0 = high / omega(fast) ** 2; let a = +(a0 * 0.45).toPrecision(2), b = +(b0 * 0.45).toPrecision(2), touched = 0; const box = el("div", "panel wobble-slope", hand), places = v => Math.max(0, 1 - Math.floor(Math.log10(v)));
    slider(box, "Left line, slope", { min: 0, max: 2 * +a0.toPrecision(1), step: +(a0 / 100).toPrecision(1), value: a, digits: places(a0) + 1, unit: "N·s" }, v => { a = v; touched |= 1; draw(); });
    slider(box, "Right line, slope", { min: 0, max: 2 * +b0.toPrecision(1), step: +(b0 / 50).toPrecision(1), value: b, digits: places(b0), unit: "kg·m" }, v => { b = v; touched |= 2; draw(); });
    const stats = el("div", "stats", hand), sa = stat(stats, "Worst miss, left", { unit: "N" }), sb = stat(stats, "Worst miss, right", { unit: "N", tone: "live" });
    let best = 9e9; for (let i = 0; i <= 400; i++) best = Math.min(best, worst(pts, a0 * i / 200, 1));
    const info = el("div", "panel", hand); el("p", "", info, own ? `Your saved forces with ${fmt(own[0].g, own[0].g % 1 ? 2 : 0)} g at ${fmt(own[0].mm, own[0].mm % 1 ? 2 : 0)} mm.` : "Four forces of the large motor, 10 g at 5 mm. Save three or more of your own in Turn, and they stand here."); const row = rows[0], mr = row.g / 1000 * row.mm / 1000;
    const check = tasks(ui.steps, [
        { text: "Lean the left line until its worst miss is as small as it gets.", hint: "A line through zero. Can it go through every point?", done: () => touched & 1 && worst(pts, a, 1) < best * 1.06 },
        { text: "Lean the right line until it goes through every point.", done: () => touched & 2 && worst(pts, b, 2) < high * 0.012 },
        { text: "Work out mass times radius in kilograms and meters. Compare it with the slope on the right.", hint: `${fmt(row.g, row.g % 1 ? 2 : 0)} g and ${fmt(row.mm, row.mm % 1 ? 2 : 0)} mm.` },
    ], { keep: true });
    function draw() {
        const lay = (x, y, end) => [{ kind: "line", points: [[0, 0], end], color: "cold", wide: 3 }, ...pts.map(p => ({ kind: "line", points: [[x(p[0]), p[1]], [x(p[0]), y(p[0])]], color: "text2", wide: 2, dash: [3, 4] })), { kind: "dots", points: pts.map(p => [x(p[0]), p[1]]), color: "ember", r: 6 }], q = f => omega(f) ** 2 / 1000;
        left.layers = lay(omega, f => a * omega(f), [w, a * w]); right.layers = lay(q, f => b * q(f) * 1000, [k2, b * k2 * 1000]); const ma = worst(pts, a, 1), mb = worst(pts, b, 2); sa.set(ma); sb.set(mb);
        ui.tell(mb < high * 0.012 ? `Over ω² one line goes through every point. Its slope is ${fmt(b, places(b0))} kg·m.` : touched & 1 && ma < best * 1.06 ? `Over ω no line gets closer. The worst point is ${fmt(ma)} N away.` : "Lean each line through zero until it fits as well as it can.", mb < high * 0.012 ? "good" : ""); check();
    }
    lab.graph = { best, mr, set(x, y) { a = x; b = y; touched = 3; draw(); } }; draw();
}

/* ---- Motors: which part can do what a game wishes for? ---- */

function motors() {
    const p = PARTS[part], s = now[part], shaker = part === "shaker", ui = build(), chart = new Chart(el("div", "", el("div", "wobble-plot", stage)), { x: { min: 0, max: 180, step: 40, name: "Shakes a second" }, y: { min: 0, max: 5, step: 1, name: "Force", unit: "N" }, label: "" });
    inside(["large", "small", "shaker"]); const stats = el("div", "stats", hand), sf = stat(stats, shaker ? "Shakes a second" : "Turns a second", { digits: 0, tone: "live" }), sn = stat(stats, "Force", { unit: "N", tone: "live" }), set = el("div", "panel wobble-set", hand);
    const qf = slider(set, shaker ? "Shakes a second" : "Turns a second", { min: p.from, max: p.to, step: 1, value: s.f, digits: 0, slim: true }, v => put({ f: v })), q2 = shaker ? slider(set, "Swing", { min: 0, max: p.most, step: 0.05, value: s.mm, unit: "mm", slim: true }, v => put({ mm: v })) : slider(set, "Mass", { ...p.weights, value: s.g, unit: "g", slim: true }, v => put({ g: v }));
    el("p", "quiet", hand, shaker ? `A weight of ${p.g} g swings up and down, up to ${p.most} mm to each side. These numbers are examples.` : part === "small" ? "The weight sits 3 mm from the shaft. The small motor's numbers are examples." : "The weight sits 5 mm from the shaft.");
    const list = el("div", "wobble-wishes", ui.more); el("h2", "", list, "What the game wishes for"); const t = el("table", "table", list), hd = el("tr", "", el("thead", "", t)); for (const x of ["wish", "force", "shakes/s", "who can?"]) el("th", "", hd, x).scope = "col"; const body = el("tbody", "", t);
    const cells = Object.fromEntries(WISHES.map(w => { const r = el("tr", "", body); el("th", "", r, w.name).scope = "row"; el("td", "", r, `${fmt(w.n, w.n % 1 ? 2 : 0)} N`); el("td", "", r, w.f); return [w.id, el("td", "", r)]; }));
    const got = (id, k) => met[id].has(k), check = tasks(ui.steps, [
        { text: "Reach the Truck and the Drill. Which motor does which?", done: () => got("truck", "large") && got("drill", "small") },
        { text: "Reach the Rain. Then try the Fly, weak and fast. Can a motor do it?", done: () => got("rain", "small") },
        { text: "Change the small motor's mass until it reaches the Fly. Can it still do the Drill?", done: () => got("fly", "small") },
        { text: "Take the shaker. Reach Rain, Drill and Fly with one weight.", done: () => ["rain", "drill", "fly"].every(id => got(id, "shaker")) },
    ], { keep: true });
    const curve = (q, g, mm) => { const o = []; for (let f = 0; f <= q.to; f += 2) o.push([f, push(g, mm, f)]); return o; };
    function put(o) {
        Object.assign(s, o); s.f = clamp(s.f, p.from, p.to); if (shaker) s.mm = clamp(s.mm, 0, p.most); qf.set(s.f); q2.set(shaker ? s.mm : s.g); const n = push(s.g, s.mm, s.f), hit = WISHES.find(w => meets(w, s.f, n)); sf.set(s.f); sn.set(n);
        if (hit) met[hit.id].set(part, shaker || s.g === p.g ? part : `${part} with ${fmt(s.g)} g`);
        for (const w of WISHES) cells[w.id].textContent = [...met[w.id].values()].join(", ") || "\u2013";
        const others = ["large", "small"].filter(k => k !== part && !(shaker && k === "large")), under = shaker ? Array.from({ length: Math.floor(p.to / 5) }, (_, i) => (i + 1) * 5).flatMap(f => [[f, 0], [f, push(p.g, p.most, f)], [f, 0]]) : [];
        chart.layers = [...(shaker ? [{ kind: "line", points: under, color: "cold", wide: 2, alpha: 0.35 }, { kind: "line", points: curve(p, p.g, p.most), color: "cold", wide: 3 }] : [...others.map(k => ({ kind: "line", points: curve(PARTS[k], now[k].g, now[k].mm), color: "line", dash: true, wide: 2.5 })), { kind: "line", points: curve(p, s.g, s.mm), color: "cold", wide: 3.5 }]),
            ...WISHES.map(w => ({ kind: "dots", points: [[w.f, w.n]], r: 13, open: true, wide: 3, color: met[w.id].size ? "good" : "text", name: w.name, ...(w.id === "fly" ? { align: "center", dx: 0, dy: 34 } : w.f > 120 ? { align: "right", dx: -20, dy: 7 } : { dx: 20, dy: 7 }) })), { kind: "dots", points: [[s.f, n]], r: 8, color: "ember" }];
        const who = p.name.toLowerCase(); chart.label = `Force against shakes a second. The ${who} is at ${s.f} a second with ${fmt(n)} newtons.`;
        ui.tell(hit ? `The ${who} can do the ${hit.name}, ${hit.feel}: ${fmt(n)} N at ${s.f} a second.` : `The ${who} at ${s.f} ${one(part)} a second pushes with ${fmt(n)} N.`, hit ? "good" : ""); remember(); check();
    }
    gas(s, p, put); if (shaker) hear("state", c => { if (c.lt > 0.04) put({ mm: Math.round(c.lt * p.most * 20) / 20 }); }); put({});
}

const DO = { turn, record, graph, motors };
globalThis.lab = { controls, wire, now, saved, found, met, get part() { return part; }, get doing() { return doing; }, get view() { return view; } };      // so that a test, or a curious student, can play it from the console
function go(what, at) {
    doing = what; keep({ do: what === "turn" ? null : what }); DO[what]();
    const c = at === "zoom" ? $(".wobble-zoom") : at ? $(`.wobble-${at} input:checked`) : hand.querySelector(".choice input:checked"); if (c && (at || document.activeElement === document.body)) c.focus({ preventScroll: true });
}
doing = DO[setup.do] ? setup.do : "turn"; DO[doing]();
