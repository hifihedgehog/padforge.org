/* The foil lab: a switch is a gap in a circuit. Three things to do with it: lay things across the gap and read the pin,
   run and change the program that turns a 0 into a press, and find the broken link in the chain from the foil to the game. */

import { screenIs } from "../lib/look.js";
import { Controls } from "../lib/input.js";
import { Pad } from "../lib/pad.js";
import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, stat, choice, chips, button, tasks, top, say, fmt } from "../lib/ui.js";
import { tone } from "../lib/sound.js";
import * as M from "./model.js";
import { svg, shape, defs } from "./art.js";

const controls = new Controls();
top(controls); defs();

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), small = screenIs("(max-width: 779px)"), FOIL = ["a", "b", "x", "y"], big = s => s[0].toUpperCase() + s.slice(1);
let leave = [], hold = setup.hold === "1", sound = setup.sound === "1";
const steps = (root, list) => { const one = tasks(root, list); return () => { for (const _ of list) one(); }; };
const hear = (what, fn) => leave.push(controls.on(what, fn));

/* The parts every activity has. */
function build(what) {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage); word.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["circuit", "Circuit"], ["program", "Program"], ["fault", "Find the fault"]], what, go).root.querySelector("legend").className = "vh";
    return { body: el("div", "body", stage), steps: el("div", "", notes), table: el("div", "", notes),
        tell(text, kind = "", more) { word.className = "word " + kind; word.replaceChildren(); el("span", "", word, text); if (more) more(el("div", "guess", word)); } };
}

/* The foil. The four face buttons of a controller, a key, a finger or the mouse close it. fn(closed) hears every change. */
function foil(fn) {
    let is = false, stuck = false;
    const look = () => { const p = hold ? stuck : FOIL.some(k => controls.state.b[k] > 0.5); if (p !== is) fn(is = p); };
    hear("press", k => { if (!FOIL.includes(k)) return; stuck = !stuck; look(); });
    hear("release", k => { if (FOIL.includes(k)) look(); });
    return { reset() { stuck = false; look(); } };
}
function pressable(node, name) {
    let id = null; const put = on => { if (controls.screen.b.a !== on) controls.play({ buttons: { a: on } }); };
    if (node instanceof SVGElement) { node.setAttribute("tabindex", "0"); node.setAttribute("role", "button"); } if (name) node.setAttribute("aria-label", name); node.classList.add("press");
    node.addEventListener("pointerdown", e => { e.preventDefault(); node.focus({ preventScroll: true }); id = e.pointerId; node.setPointerCapture(id); put(1); });
    const up = e => { if (e.pointerId === id) { id = null; put(0); } }; node.addEventListener("pointerup", up); node.addEventListener("pointercancel", up);
    node.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); if (!e.repeat) put(1); } }); node.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") put(0); }); node.addEventListener("blur", () => put(0));
    node.addEventListener("contextmenu", e => e.preventDefault());
}
const settings = (root, list, more) => chips(root, "Settings", list, new Set([hold && "h", sound && "s", ...more.on].filter(Boolean)), (k, v) => {
    if (k === "h") { hold = v; keep({ hold: v }); more.held(); } else if (k === "s") { sound = v; keep({ sound: v }); if (v) more.note(); } else more.set(k, v);
});

/* ---- Circuit: things to lay across the gap ---- */

const WIDE = { w: 680, h: 322, pi: [10, 10, 232, 302], name: "Inside the Raspberry Pi", rail: 190, box: [24, 118, 132], digit: 58, card: [286, 18, 384, 280], left: 312, right: 504, foil: 140, mid: 478, from: 332, to: 604, thing: 1, pin11: [264, 142], pin9: [264, 266], ohms: true };
const SLIM = { w: 372, h: 322, pi: [4, 10, 126, 302], name: "Inside the Pi", rail: 108, box: [12, 118, 76], digit: 48, card: [146, 18, 222, 280], left: 156, right: 280, foil: 78, mid: 257, from: 172, to: 342, thing: .82, pin11: [176, 104], pin9: [340, 104], ohms: false };

/* The drawing. set({ id, down, reads, volts, weak }) shows a state. */
function board(root) {
    let g, now = {};
    const draw = () => {
        g = small.matches ? SLIM : WIDE; root.replaceChildren(); const s = svg("svg", { viewBox: `0 0 ${g.w} ${g.h}`, role: "group", "aria-label": "The circuit" }, root), r = g.rail, t = (x, y, text, cls = "", anchor = "middle", size = 13.5) => svg("text", { x, y, "text-anchor": anchor, "font-size": size, class: cls }, s, text), rect = ([x, y, w, h], cls, rx) => svg("rect", { x, y, width: w, height: h, rx, class: cls }, s);
        const zig = `V74l8 4-16 8 16 8-16 8 16 8-16 8 8 4`, all = `M${r} 58${zig}V150H${g.from}H${g.left + g.foil - 34}L${g.mid - 40} 180H${g.mid + 40}L${g.right + 34} 200H${g.to}V274H${r}V284`;
        rect(g.pi, "pi", 18); rect(g.card, "", 14).setAttribute("style", "fill:var(--board);stroke:var(--board-edge);stroke-width:1.5");
        t(g.pi[0] + 16, 35, g.name, "strong", "start", 14);
        for (const x of [g.left, g.right]) svg("rect", { x, y: 112, width: g.foil, height: 132, rx: 3, fill: "url(#c-foil)", stroke: "var(--foil-edge)", "stroke-width": 1.5 }, s);
        svg("path", { d: `M${r - 13} 58H${r + 13}M${r} 58${zig}V150M${r} 150H${g.from}M${g.to} 214V274H${r}V284M${r - 17} 285H${r + 17}M${r - 10} 292H${r + 10}M${r - 4} 299H${r + 4}M${g.box[0] + g.box[2]} 150H${r}`, class: "wire" }, s);
        svg("path", { d: all, class: "loop" }, s); svg("path", { d: all, class: "flow" }, s);
        for (const [x, y] of [[r, 150], [g.from, 150], [g.to, 214]]) svg("circle", { cx: x, cy: y, r: 5, fill: "var(--wire)" }, s);
        t(r - 20, 63, "3.3 volts", "", "end"); if (g.ohms) t(r - 20, 102, "47,000 ohms", "", "end"); t(r - 24, 293, "ground", "", "end"); t(...g.pin11, "pin 11", g.ohms ? "" : "on-board"); t(...g.pin9, "pin 9", g.ohms ? "" : "on-board");
        rect([...g.box, 92], "box", 13); t(g.box[0] + g.box[2] / 2, 139, g.ohms ? "The pin reads" : "It reads"); const digit = t(g.box[0] + g.box[2] / 2, 196, "1", "digit", "middle", g.digit), volt = t(g.box[0] + g.box[2] / 2, 234, "", "volt", "middle", 15);
        const p = svg("g", {}, s); svg("rect", { x: g.mid - 78 * g.thing, y: 30, width: 156 * g.thing, height: 220, rx: 14, class: "zone" }, p);
        const hint = svg("g", { class: "hint" }, p); svg("path", { d: `M${g.mid} 122v34m-9-9l9 10 9-10`, fill: "none", stroke: "var(--board-text)", "stroke-width": 3, "stroke-linecap": "round", "stroke-linejoin": "round" }, hint); svg("text", { x: g.mid, y: 262, "text-anchor": "middle", "font-size": 13.5, class: "on-board" }, hint, "hold to press");
        const thing = svg("g", { class: "thing" }, p), inner = svg("g", { transform: `scale(${g.thing})` }, thing);
        pressable(p, "Press it down"); Object.assign(now, { s, digit, volt, thing, inner, p, shown: "" });
    };
    draw(); const again = () => { const last = now.last; draw(); api.set(last); }; small.addEventListener("change", again); leave.push(() => small.removeEventListener("change", again));
    const api = { set(v) {
        now.last = v; if (now.shown !== v.id) { now.shown = v.id; now.inner.innerHTML = shape(v.id); now.p.setAttribute("aria-label", `Press ${M.thing(v.id).the.toLowerCase()} down`); }
        now.thing.style.transform = `translate(${g.mid}px, ${v.down ? 180 : 72}px)`; now.digit.textContent = v.reads; now.volt.textContent = fmt(v.volts) + (g.ohms ? " volts" : " V"); now.p.setAttribute("aria-pressed", v.down);
        now.s.classList.toggle("down", v.down); now.s.classList.toggle("closed", v.down && v.reads === 0); now.s.classList.toggle("weak", v.down && v.weak); now.s.classList.toggle("zero", v.reads === 0);
    } };
    return api;
}

/* What watch.py prints: the pin, ten times a second. */
function watch(root, read, onGroup) {
    const box = el("div", "term", root), head = el("div", "term-head", box), title = el("b", "", head, "$ python3 watch.py"), said = el("span", "quiet", head), b = button(head, "Start", () => on ? stop() : run(), "small"), rows = [el("div", "term-line", box), el("div", "term-line", box)]; title.id = "watch"; b.setAttribute("aria-describedby", "watch");
    let on = null, count = 0, zeros = 0;
    const width = () => Math.max(12, Math.floor((box.clientWidth - 30) / (box.ownerDocument.defaultView.innerWidth >= 1700 ? 21 : 16.8)));
    function print() {
        const v = read(); if (count >= width()) { rows[0].replaceChildren(...rows[1].childNodes); count = 0; }
        el(v ? "span" : "b", "", rows[1], `${v} `); count++;
        if (v === 0) zeros++; else if (zeros) { said.textContent = `last group: ${zeros} zero${zeros > 1 ? "s" : ""}`; onGroup(zeros); zeros = 0; }
    }
    function run() { for (const r of rows) r.replaceChildren(); count = zeros = 0; said.textContent = "ten times a second"; b.textContent = "Stop"; on = controls.every(100, print); }
    function stop() { on(); on = null; b.textContent = "Start"; }
    leave.push(() => on && on()); return { get on() { return !!on; } };
}

function circuit() {
    const ui = build("circuit"), guess = new Map(), tested = new Map(), groups = []; let it = M.thing(setup.thing), closed = false, reads = 1, ask = setup.guess !== "0", foils = 0;
    const draw = board(el("div", "board", ui.body)); watch(ui.body, () => reads, n => { groups.push(n); check(); });
    const stats = el("div", "stats", hand), sv = stat(stats, "At the pin", { unit: "V", tone: "cold" }), sm = stat(stats, "Current", { digits: 0, unit: "\u00b5A", tone: "cold" }), sc = stat(stats, "Circuit");
    const shelf = el("fieldset", "shelf", el("div", "panel", hand)), marks = {}; el("legend", "vh", shelf, "Across the gap");
    for (const t of M.THINGS) { const l = el("label", "", shelf), i = el("input", "", l); i.type = "radio"; i.name = "thing"; i.checked = t === it; i.addEventListener("change", () => pick(t)); const s = svg("svg", { viewBox: "-66 -35 132 70", "aria-hidden": "true" }, l); s.innerHTML = shape(t.id); el("span", "", l, t.name); marks[t.id] = el("span", "tick", l); marks[t.id].hidden = true; }
    const press = foil(p => { closed = p; lay(); }), set = el("div", "panel", hand);
    settings(set, [["g", "Guess first"], ["s", "Sound"], ["h", "One tap holds it"]], { on: ask ? ["g"] : [], held: () => press.reset(), note: () => note(), set: (k, v) => { ask = v; keep({ guess: v ? null : "0" }); word(); lay(); } });
    const table = new Readings(ui.table, { title: "Across the gap", file: "across-the-gap", removable: false, empty: "Each thing you test gets a line here.", columns: [{ key: "t", name: "thing" }, { key: "g", name: "guess", digits: 0 }, { key: "r", name: "reads", digits: 0 }, { key: "c", name: "closed?" }] });
    const check = steps(ui.steps, [
        { text: "Press the foil down and let go. What does the pin read?", hint: "Hold it with the mouse, a finger, the space bar, or A on a controller.", done: () => foils > 0 },
        { text: "Test five other things. Guess first.", done: () => [...tested.keys()].filter(k => k !== "foil").length > 4 },
        { text: "What do the things that read 0 have in common?", hint: "Find two more that keep current back.", done: () => ["paper", "eraser", "band", "ruler", "coated"].filter(k => tested.has(k)).length > 2 && ["coin", "clip", "lead", "key"].filter(k => tested.has(k)).length > 1 },
        { text: "Start watch.py. Make a press that prints five zeros. How long do you hold?", done: () => groups.includes(5) },
        { text: "Try a dry finger and a wet one. Why do they differ?", hint: "Look at the volts.", done: () => tested.has("dry") && tested.has("wet") },
    ]);
    const blind = () => ask && it.id !== "foil" && !guess.has(it.id), note = () => tone(reads ? 660 : 220, 180, { gain: 0.14 });

    function word() {
        if (tested.has(it.id)) { const g = guess.get(it.id); ui.tell(`${reads0(it)}. ${it.why}${g === undefined ? "" : g === reads0(it) ? " You guessed it." : ` You guessed ${g}.`}`, g === reads0(it) ? "good" : ""); }
        else if (blind()) ui.tell(`${it.the} across the gap: will the pin read 1 or 0?`, "", r => { for (const v of [1, 0]) button(r, String(v), () => { guess.set(it.id, v); word(); draw0().focus({ preventScroll: true }); lay(); }).setAttribute("aria-label", `My guess is ${v}`); });
        else ui.tell(guess.has(it.id) ? `Your guess is ${guess.get(it.id)}. Now press it down.` : it.id === "foil" ? "Press the foil down. What does the pin read?" : `Press ${it.the.toLowerCase()} down.`);
    }
    const reads0 = t => M.level(M.volts(t.ohms)), draw0 = () => stage.querySelector(".press");
    function pick(t) { it = t; keep({ thing: t.id === "foil" ? null : t.id }); word(); lay(); }
    function lay() {
        const down = closed && !blind(), v = down ? M.volts(it.ohms) : M.VOLTS, r = M.level(v, reads), weak = down && r === 1 && it.ohms < 1e6; const was = reads; reads = r;
        draw.set({ id: it.id, down, reads, volts: v, weak }); sv.set(v); sm.set(down ? M.micro(it.ohms) : 0); sc.set(!down || it.ohms > 1e6 ? "open" : weak ? "a little" : "closed");
        if (r !== was && sound) note(); if (it.id === "foil" && !down && was === 0) foils++;
        if (down && !tested.has(it.id)) { tested.set(it.id, { t: it.name, g: guess.get(it.id), r, c: weak ? "a little" : r ? "no" : "yes" }); marks[it.id].hidden = false; table.set([...tested.values()]); word(); }
        check();
    }
    word(); lay();
}

/* ---- Program: the eleven lines ---- */

const flap = '<svg viewBox="0 0 300 118" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><path d="M44 98H256" stroke="var(--board-edge)" stroke-width="8" stroke-linecap="round"/><path d="M64 90h74M162 90h74" stroke="var(--foil-a)" stroke-width="6" stroke-linecap="round"/><g class="lid"><path d="M44 98C22 92 24 58 50 56L258 34" fill="none" stroke="var(--board-edge)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M112 58l80-8.5" stroke="var(--foil-a)" stroke-width="6" stroke-linecap="round"/></g><text x="150" y="22" text-anchor="middle">Hold the foil</text></svg>';
function foilButton(root) {
    const b = el("button", "flap", root); b.type = "button"; b.innerHTML = flap; pressable(b, "Hold the foil"); const lid = b.querySelector(".lid"), open = lid.innerHTML;
    return { set(down) { b.setAttribute("aria-pressed", down); b.classList.toggle("on", down); lid.innerHTML = down ? '<path d="M44 98C22 94 26 76 50 76H258" fill="none" stroke="var(--board-edge)" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M104 83.5h92" stroke="var(--ember)" stroke-width="6" stroke-linecap="round"/>' : open; } };
}
const read = text => { const m = /^(17|27|22|23)-([pr])([ABXY])-([pr])([ABXY])-(0\.01|0\.1|1)$/.exec(text || ""), w = { p: "press", r: "release" }; return m ? { gpio: +m[1], down: [w[m[2]], m[3]], up: [w[m[4]], m[5]], wait: +m[6] } : M.start(); };
const write = p => `${p.gpio}-${p.down[0][0]}${p.down[1]}-${p.up[0][0]}${p.up[1]}-${p.wait}`;

function program() {
    const ui = build("program"); let p = read(setup.p), speed = setup.speed || "full", closed = false, run, next = 0, since = performance.now(), pending = false, seen = new Set(), n = { foil: 0, down: 0, missed: 0 }, after = [], message = "";
    const list = el("ol", "code", ui.body); list.setAttribute("aria-label", "button.py, twelve lines"); const rows = [];
    const OPTIONS = { gpio: [17, 27, 22, 23], down0: ["press", "release"], up0: ["press", "release"], down1: [..."ABXY"], up1: [..."ABXY"], wait: [0.01, 0.1, 1] }, SAY = { gpio: "Line 5, the GPIO number", down0: "Line 9, press or release", down1: "Line 9, which button", up0: "Line 11, press or release", up1: "Line 11, which button", wait: "Line 12, seconds to wait" };
    M.lines(p).forEach((l, i) => { const li = rows[i + 1] = el("li", "", list); for (const q of l) { if (typeof q === "string") el("span", "", li, q); else if (q[0] === "#") el("span", "c", li, "# " + q[1]).dataset.c = i; else { const s = el("select", "", li); s.setAttribute("aria-label", SAY[q[0]]); for (const o of OPTIONS[q[0]]) el("option", "", s, String(o)); s.value = String(q[1]); s.addEventListener("change", () => edit(q[0], s.value)); } } });
    const under = el("div", "under", ui.body), button0 = foilButton(under), sees = el("div", "sees", under), digit = el("b", "", sees, "1"), sentence = el("span", "", sees);
    const pad = new Pad(el("div", "", hand), null, { look: setup.pad || "xbox", label: "The controller that the program plays" }), stats = el("div", "stats", hand), sf = stat(stats, "Foil closed", { digits: 0 }), sd = stat(stats, "Pad pressed", { digits: 0, tone: "live" }), sl = stat(stats, "Looks a second", { digits: 0 }), panel = el("div", "panel", hand);
    const how = choice(panel, "How fast it runs", [["full", "Full speed"], ["slow", "Slow"], ["step", "By hand"]], speed, v => { speed = v; keep({ speed: v === "full" ? null : v }); one.hidden = v !== "step"; next = performance.now(); if (v !== "full") light(run.line); draw(); }); how.root.style.marginBottom = "9px";
    const row = el("div", "row tight", panel), one = button(row, "Next line", () => step(), "ember"); one.hidden = speed !== "step"; button(row, "Class program", () => { p = M.start(); for (const [k, v] of [["gpio", 17], ["down0", "press"], ["down1", "A"], ["up0", "release"], ["up1", "A"], ["wait", 0.01]]) list.querySelector(`[aria-label="${SAY[k]}"]`).value = String(v); saved(); }); const sets = el("div", "", panel); sets.style.marginTop = "9px";
    const table = new Readings(ui.table, { title: "What the program did", file: "what-the-program-did", removable: false, max: 400, empty: "Hold the foil and let go.", columns: [{ key: "t", name: "seconds", digits: 1 }, { key: "l", name: "line", digits: 0 }, { key: "w", name: "button" }] });
    const both = () => after.includes("down") && after.includes("up"), is = (a, b, c, d) => p.down[0] === a && p.down[1] === b && p.up[0] === c && p.up[1] === d;
    const check = steps(ui.steps, [
        { text: "Hold the foil, then let go. When does line 9 run, and when line 11?", hint: "Slow shows one line after the other.", done: () => seen.has(9) && seen.has(11) && both() },
        { text: "Write B in line 9 and leave line 11. Guess what happens when you press and let go. Then try it.", done: () => is("press", "B", "release", "A") && p.gpio === 17 && both() },
        { text: "Change one more line, so that B comes up again.", done: () => is("press", "B", "release", "B") && p.gpio === 17 && both() },
        { text: "Write 27 in line 5. The wire stays on pin 11. What does the program see?", done: () => p.gpio === 27 && both() },
        { text: "Put 17 back and let line 12 wait 1 second. Can you press so fast that the program misses it?", done: () => p.gpio === 17 && p.wait === 1 && n.missed > 0 },
    ]);
    const press = foil(c => { closed = c; message = ""; if (c) { n.foil++; pending = true; } else if (pending) { pending = false; n.missed++; message = "You let go between two looks. The program never saw that press."; } after.push(c ? "down" : "up"); if (after.length > 60) after.splice(0, 30); draw(); check(); });
    settings(sets, [["h", "One tap holds it"]], { on: [], held: () => press.reset() });
    const pin = gpio => gpio === 17 && closed ? 0 : 1;

    function saved() { keep({ p: write(p) === write(M.start()) ? null : write(p) }); rows.forEach((li, i) => { const c = li.querySelector(".c"); if (c) c.textContent = "# " + M.lines(p)[i - 1].at(-1)[1]; }); fresh("Saved. The program starts again, and everything is up."); }
    function edit(k, v) { if (k === "gpio" || k === "wait") p[k] = +v; else p[k.slice(0, -1)][+k.at(-1)] = v; p = { ...p }; saved(); }
    function fresh(text) { run = new M.Runner(p, pin); next = performance.now(); pending = false; after = closed ? ["down"] : []; n.missed = 0; message = text || ""; if (speed !== "full") light(5); draw(); }
    function light(line) { rows.forEach((li, i) => li.classList.toggle("now", i === line)); }
    function changed(d) { if (!d.button) return; if (d.is) n.down++; table.add({ t: (performance.now() - since) / 1000, l: d.line, w: `${d.button} goes ${d.is ? "down" : "up"}` }, true); }
    function step() { const d = run.step(); if (d.line === 8 && run.saw) pending = false; if (d.line === 9 || d.line === 11) seen.add(d.line); light(d.line); changed(d); draw(); check(); }
    function draw() {
        const down = [...run.down].sort(), v = pin(17), names = down.length > 1 ? `${down.slice(0, -1).join(", ")} and ${down.at(-1)} are` : down.length ? `${down[0]} is` : "Nothing is";
        button0.set(closed); digit.textContent = v; digit.classList.toggle("zero", v === 0); sentence.replaceChildren(`Pin 11 reads ${v}. `, el("br"), "The program sees ", el("code", "", null, run.saw === null ? "nothing yet" : run.saw ? "True" : "False"), " in line 8.");
        pad.set({ b: Object.fromEntries(["a", "b", "x", "y"].map(k => [k, run.down.has(k.toUpperCase()) ? 1 : 0])) }); sf.set(n.foil); sd.set(n.down); sl.set(speed === "full" ? Math.round(1 / p.wait) : null);
        ui.tell(message || `The foil is ${closed ? "closed" : "open"}. ${names} ${down.length && !closed ? "still " : ""}down.`);
    }
    leave.push(controls.every(4, () => {
        const now = performance.now(); if (now - next > 1500) next = now;
        if (speed === "slow") { if (now >= next) { step(); next = now + 450; } return; }
        if (speed === "step") return;
        while (now >= next) {
            const was = run.saw, size = run.down.size, d = run.round(); if (run.saw) pending = false; seen.add(run.saw ? 9 : 11); changed(d); next += p.wait * 1000;
            if (was !== run.saw || size !== run.down.size || d.button) { draw(); check(); }
        }
        rows.forEach((li, i) => li.classList.toggle("now", run.saw === null ? false : i === (run.saw ? 9 : 11)));
    }));
    fresh();
}

/* ---- Find the fault: six links, three places to look ---- */

const PLACES = [["pin", "watch.py", "change from 1 to 0", 1], ["page", "PadForge's page", "light up A", 3], ["pc", "The PC", "show the press", 5]];

function fault() {
    const ui = build("fault"); let f = null, word = M.plain(setup.code) || any(), mended = false, closed = false, seen = {}, found = 0, best = null, pressed = false, hid = false, tries = 0; const open = new Map();
    const links = el("ol", "links", ui.body), boxes = [["Foil", "closes"], ["Pin", "reads 0"], ["Program", "presses A"], ["PadForge", "passes it on"], ["Cable", "carries it"], ["Game", "sees A"]].map(([a, b]) => { const li = el("li", "", links); el("b", "", li, a); li.append(b); return li; }), at = { foil: 0, program: 2, padforge: 3, cable: 4, game: 5 };
    const places = el("div", "places", ui.body), play = el("div", "play", ui.body), button0 = foilButton(play), game = el("div", "game", play);
    game.innerHTML = '<span>The game: A lifts the ball</span><svg viewBox="0 0 270 118" preserveAspectRatio="xMidYMax meet" role="img" aria-label="The game"><path d="M20 104H250" stroke="var(--text-3)" stroke-width="4" stroke-linecap="round"/><circle class="ball" cx="135" cy="90" r="12" fill="var(--text-1)"/></svg>'; const ball = game.querySelector(".ball"), scene = game.querySelector("svg");
    const stats = el("div", "stats", hand), sl = stat(stats, "Places looked at", { digits: 0 }), sf = stat(stats, "Found", { digits: 0 }), panel = el("div", "panel", hand), group = el("fieldset", "answer", panel); el("legend", "", group, "Which link is broken?"); let answer = null;
    for (const [k, t] of M.LINKS) { const l = el("label", "", group), i = el("input", "", l); i.type = "radio"; i.name = "link"; i.addEventListener("change", () => { answer = k; }); l.append(big(t)); }
    const row = el("div", "row tight", panel); row.style.marginTop = "8px"; button(row, "Repair it", () => repair(), "ember"); button(row, "New fault", () => begin(any()));
    const teams = el("div", "panel teams", hand), form = el("form", "", teams), lw = el("label", "", form, "Word"), field = el("input", "field", form); field.id = "word"; lw.htmlFor = "word"; field.maxLength = 16; field.autocomplete = "off"; field.spellcheck = false; el("button", "", form, "Open").type = "submit"; form.addEventListener("submit", e => { e.preventDefault(); if (M.plain(field.value)) begin(M.plain(field.value)); });
    const hide = el("div", "hide", teams), lh = el("label", "", hide, "Hide"), what = el("select", "field", hide); what.id = "hide"; lh.htmlFor = "hide"; for (const q of M.FAULTS) el("option", "", what, q.name).value = q.id; button(hide, "Get a word", () => { const all = M.wordsFor(what.value), w = all[Math.floor(Math.random() * all.length)]; hid = true; ui.tell(`The word is ${w}. Give it to the other team, and let them open it.`, "good"); field.value = w; check(); });
    const table = new Readings(ui.table, { title: "Where we looked", file: "where-we-looked", removable: false, empty: "Look at a place, then press the foil and let go.", columns: [{ key: "p", name: "place" }, { key: "d", name: "what it did" }] });
    const check = steps(ui.steps, [
        { text: "Hold the foil and watch the ball. What should happen, and what does?", done: () => pressed },
        { text: "Look at one place. Press and let go while you watch it.", done: () => Object.keys(seen).length > 0 },
        { text: "Which links work for sure now? Name the broken one and repair it.", hint: "Every place you look at splits the chain in two.", done: () => found > 0 },
        { text: "Find one with only two looks. Where do you start?", done: () => best !== null && best <= 2 },
        { text: "Hide a fault and give the other team its word.", done: () => hid },
    ]);
    function any() { const w = M.WORDS.filter(q => M.faultOf(q).id !== f || !f); return w[Math.floor(Math.random() * w.length)]; }

    function begin(w) {
        word = w; f = M.faultOf(w).id; mended = false; seen = {}; open.clear(); tries = 0; answer = null; for (const i of group.querySelectorAll("input")) i.checked = false; keep({ code: w }); field.value = w; for (const b of boxes) b.className = ""; if (table.rows.length) table.set([]);
        places.replaceChildren(); for (const [k, name, duty, i] of PLACES) { const d = el("section", "place", places); d.style.setProperty("--at", `${[(i + .5) / 6 * 300, (i + .5) / 6 * 300 - 100, (i + .5) / 6 * 300 - 200][PLACES.findIndex(q => q[0] === k)]}%`); el("h3", "", d, name); const inner = el("div", "in", d); button(inner, "Look here", () => lookAt(k, inner)).setAttribute("aria-label", `Look at ${name}`); el("div", "quiet", inner, `It has to ${duty}.`); }
        ui.tell("The foil should lift the ball. Something in between is broken."); show();
    }
    function lookAt(k, inner) {
        inner.replaceChildren(); const o = { up: false, down: false };
        if (k === "pin") { const d = el("div", "big", inner, "1"); el("div", "", inner, "This is what the pin reads."); o.set = c => { d.textContent = c.pin; d.classList.toggle("zero", c.pin === 0); }; }
        else if (k === "page") { const d = el("div", "", inner), pad = new Pad(d, null, { label: "The controller on PadForge's page" }), t = el("div", "", inner); o.set = c => { pad.set({ b: { a: c.page === "lit" ? 1 : 0 } }); d.classList.toggle("off", c.page === "off"); t.textContent = c.page === "off" ? "Foil Pad is connected. This controller is off." : `Foil Pad is connected. A is ${c.page === "lit" ? "down" : "up"}.`; }; }
        else { const d = el("div", "dot", inner, "A"), t = el("div", "", inner); o.set = c => { d.hidden = c.pc === "off"; d.classList.toggle("lit", c.pc === "lit"); t.textContent = c.pc === "off" ? "No controller found." : `Xbox controller. A is ${c.pc === "lit" ? "down" : "up"}.`; }; }
        open.set(k, o); show(); inner.parentNode.querySelector("h3").tabIndex = -1; inner.parentNode.querySelector("h3").focus({ preventScroll: true });
    }
    function show() {
        const c = M.chain(mended ? null : f, closed); button0.set(closed); ball.style.transform = c.game ? "translateY(-44px)" : ""; scene.setAttribute("aria-label", `The game. The ball is ${c.game ? "up" : "down"}.`); sl.set(open.size); sf.set(found);
        for (const [k, o] of open) { o.set(c); o[closed ? "down" : "up"] = true; if (!mended && o.up && o.down && !(k in seen)) { seen[k] = M.notes(f, k); const p = PLACES.find(q => q[0] === k); table.add({ p: p[1], d: seen[k] }); } }
        check();
    }
    function repair() {
        if (mended) return ui.tell("It works. Open a new fault.", "good"); if (!answer) return ui.tell("Pick the link that you think is broken."); const q = M.FAULTS.find(x => x.id === f), left = M.possible(seen);
        if (answer === q.link) { mended = true; found++; best = Math.min(best ?? 9, tries ? 9 : open.size || 9); boxes[at[q.link]].className = "mended"; show(); return ui.tell(`Repaired. ${q.was}`, "good"); }
        tries++; ui.tell(!open.size ? "Look at one of the three places first." : !Object.keys(seen).length ? "Press the foil and let go while you watch the place." : left.includes(answer) ? `It could have been, but that link works. ${left.length > 2 ? "Look at one more place." : "What else fits what you saw?"}` : `What you saw rules that out. ${left.length > 1 ? `${left.length} links are still possible.` : "Only one link is left."}`, "bad");
    }
    foil(c => { closed = c; if (c) pressed = true; const g = M.chain(mended ? null : f, c).game; if (!mended && !open.size) ui.tell(c && !g ? "The ball stays down. Where do you look?" : !c && g ? "The ball is up, and nobody presses. Where do you look?" : g ? "The ball is up. Let go." : "Look at one of the three places."); show(); });
    begin(word);
}

const DO = { circuit, program, fault };
let doing = DO[setup.do] ? setup.do : "circuit";
function go(what) { doing = what; keep({ do: what === "circuit" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[doing]();
globalThis.lab = { controls };                                  // so that a test, or a curious student, can play it from the console
