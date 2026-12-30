/* The one wire lab: eight buttons travel through one wire. The chip in the pad holds all of them at one moment and hands
   them out one at a time, and the console writes them down. Three things to do: read a pad by hand, find the press that a
   drum made, and read a pad with sixteen places. */

import { Controls } from "../lib/input.js";
import { by, picture } from "../lib/museum.js";
import { Readings } from "../lib/readings.js";
import { tone } from "../lib/sound.js";
import { calm } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, chips, toggle, button, tasks, top } from "../lib/ui.js";
import { NES, SNES, NAME, HITS, Chip, read, number, pressed, list, untilTwoAgree, steps, micros, SNES_MICROS } from "./model.js";

const controls = new Controls();
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), later = {}, KEYS = "1234567890-=";
const ORDINAL = "first second third fourth fifth sixth seventh eighth ninth tenth eleventh twelfth thirteenth fourteenth fifteenth sixteenth".split(" ");
const draw = (n, a, p) => { const e = document.createElementNS("http://www.w3.org/2000/svg", n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };

/* Where the buttons are on the pictures of the pads, in the picture's own 960 by 416: middle, width, height, corner. */
const PADS = {
    nes: { order: NES, keys: { up: [169, 185, 76, 62], left: [107, 246, 62, 76], down: [169, 307, 76, 62], right: [231, 246, 62, 76], back: [381, 293, 92, 46, 23], start: [505, 293, 92, 46, 23], b: [673, 293, 94, 94, 47], a: [797, 293, 94, 94, 47] } },
    snes: { order: SNES, keys: { up: [203, 156, 66, 56], left: [147, 212, 56, 66], down: [203, 268, 66, 56], right: [259, 212, 56, 66], back: [391, 242, 84, 66, 30], start: [495, 242, 84, 66, 30], y: [665, 212, 80, 80, 40], x: [757, 141, 80, 80, 40], b: [757, 283, 80, 80, 40], a: [848, 212, 80, 80, 40], lb: [210, 17, 206, 34, 12], rb: [750, 17, 206, 34, 12] } },
};
const WIRES = [["data", "data"], ["5 V", ""], ["ground", ""], ["latch", "sig"], ["clock", "sig"]];

/* A finger or a mouse can't hold two buttons and press a third thing, so a button on the screen stays down until it is pressed again. */
const flip = k => controls.play({ buttons: { [k]: controls.state.b[k] > 0.5 && controls.source.kind === "screen" ? 0 : 1 } });
const letGo = () => controls.play({ buttons: Object.fromEntries(SNES.filter(Boolean).map(k => [k, 0])) });

/* ---- what stands on the stage ---- */

class Scene {
    constructor(root, id, drum) {
        const { order, keys } = PADS[id], n = order.length, all = this.all = el("div", `shift-in n${n}${drum ? " with-tv" : ""}`, el("div", "shift-scene", root)); Object.assign(this, { order, n });
        this.ruler = el("i", "shift-ruler", all); this.svg = draw("svg", { class: "shift-lines", "aria-hidden": "true" }, all);
        const head = el("div", "shift-top", all), pad = el("div", "shift-pad", head); pad.append(picture(id, { view: "front", alt: `${by(id).name}, first sold in ${by(id).year}, seen from the front`, sizes: "(max-width: 779px) 370px, 680px" }));
        this.keys = new Map(Object.entries(keys).map(([k, [x, y, w, h, r]]) => { const b = button(pad, "", () => flip(k), "shift-key"); Object.assign(b.style, { left: x / 9.6 + "%", top: y / 4.16 + "%", width: w / 9.6 + "%", height: h / 4.16 + "%" }); if (r) b.style.setProperty("--r", "99px"); b.tabIndex = -1; b.setAttribute("aria-hidden", "true"); return [k, b]; }));
        if (drum) this.tv = new Tv(head);
        const side = (root, words, again) => { const s = el("div", "shift-side" + (again ? " again" : ""), root); for (const w of words) el("span", "", s, w); };
        const chip = this.chip = el("div", "shift-chip", all); this.cable = el("div", "shift-cable", all); const con = this.console = el("div", "shift-console", all);
        this.lamps = []; this.boxes = []; this.slots = []; this.worths = [];
        order.forEach((k, i) => {
            if (i % 8 === 0) { side(chip, ["Pad", "Now", "Held"], i); side(con, ["Read", ""], i); }
            const c = el("div", "shift-cell", chip); el("span", "shift-name", c, k ? NAME[k] : "none");
            const l = k ? button(c, "0", () => flip(k), "shift-lamp") : el("span", "shift-lamp none", c, "0"); if (k) { l.setAttribute("role", "switch"); l.setAttribute("aria-checked", "false"); l.setAttribute("aria-label", NAME[k]); }
            const b = el("span", "shift-box", c); el("b", "", b); this.lamps.push(l); this.boxes.push(b);
            const d = el("div", "shift-cell", con), s = el("span", "shift-slot empty", d); el("b", "", s); el("span", "shift-name", d, k ? NAME[k] : "none"); const w = el("span", "shift-worth", d, n === 8 ? String(2 ** (7 - i)) : ""); w.hidden = true; this.slots.push(s); this.worths.push(w);
        });
        this.sees = el("div", "shift-sees", all); this.lost = el("div", "shift-lost", this.cable); this.lost.hidden = true;
        if (drum) this.#drum();
        this.fans = order.map(() => draw("path", { class: "fan" }, this.svg));
        this.wires = WIRES.map(([name, css]) => { const g = draw("g", {}, this.svg); return { line: draw("path", { class: "wire " + css }, g), tip: css && draw("path", { class: "tip " + css }, g), name: Object.assign(draw("text", {}, g), { textContent: name }) }; });
        if (drum) this.link = draw("path", { class: "link" }, this.svg);
        const again = new ResizeObserver(() => this.layout()); again.observe(all); this.stop = () => again.disconnect();
    }

    /* The drum: a sound out of the console's memory, with a picture of its wave. */
    #drum() {
        const box = el("div", "shift-drum", this.cable), s = draw("svg", { viewBox: "0 0 72 62", role: "img", "aria-label": "A drum" }, box), w = draw("svg", { viewBox: "0 0 124 62", role: "img", "aria-label": "The wave of its sound" }, box), wave = Array.from({ length: 61 }, (_, i) => `${2 + i * 2},${(31 - 25 * Math.exp(-i / 15) * Math.sin(i / 2.5)).toFixed(1)}`).join(" ");
        this.skin = draw("g", {}, s); draw("path", { d: "M8 18v26c0 6 12 11 28 11s28-5 28-11V18", fill: "var(--lift)", stroke: "var(--text-3)", "stroke-width": 2 }, this.skin); draw("path", { d: "M10 24l13 28 13-26 13 26 13-28", fill: "none", stroke: "var(--text-3)", "stroke-width": 1.6 }, this.skin);
        draw("ellipse", { cx: 36, cy: 18, rx: 28, ry: 10, fill: "#eef2f7", stroke: "var(--text-3)", "stroke-width": 2 }, this.skin); this.wave = draw("polyline", { points: wave, fill: "none", stroke: "var(--text-3)", "stroke-width": 2.5, "stroke-linejoin": "round" }, w); this.drumBox = s;
    }

    /* Finds every place again when the window changes, and lays the lines between them. */
    layout() {
        const o = this.all.getBoundingClientRect(), u = this.u = this.ruler.getBoundingClientRect().width / 100, at = e => { const r = e.getBoundingClientRect(); return { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2, t: r.top - o.top, b: r.bottom - o.top, l: r.left - o.left }; };
        if (!u) return; const phone = innerWidth < 780;
        this.at = { boxes: this.boxes.map(at), slots: this.slots.map(at), top: at(this.chip).b, end: at(this.console).t };
        this.order.forEach((k, i) => { if (!k) return; const a = at(this.keys.get(k)), b = at(this.lamps[i]), pin = i < 8 || !phone, y = pin ? at(this.chip).t - 5 * u : b.t, m = Math.max(a.y + 30 * u, (a.y + y) / 2 + 14 * u); this.fans[i].setAttribute("d", `M${a.x} ${a.y}C${a.x} ${m} ${b.x} ${Math.min(m, y - 12 * u)} ${b.x} ${y}`); });
        const x0 = this.at.boxes[0].x, y1 = this.at.top + 6 * u, y2 = this.at.end, place = phone ? [0, 62, 112, 180, 236].map(d => x0 + d * u) : [0, 1, 2, 3, 4].map(i => this.at.boxes[i * this.n / 8].x);
        this.wires.forEach((w, i) => { const x = w.x = place[i], up = i > 2, t = 6 * u; w.line.setAttribute("d", `M${x} ${y1 + (up ? t : 0)}V${y2 - (i ? 0 : t)}`); if (w.tip) w.tip.setAttribute("d", up ? `M${x - t} ${y1 + 1.6 * t}L${x} ${y1}L${x + t} ${y1 + 1.6 * t}Z` : `M${x - 1.2 * t} ${y2 - 1.8 * t}L${x} ${y2}L${x + 1.2 * t} ${y2 - 1.8 * t}Z`); w.name.setAttribute("x", x + 9 * u); w.name.setAttribute("y", (y1 + y2) / 2 + 5); w.name.style.fontSize = Math.max(12.5, 14 * u) + "px"; });
        if (this.link) { const d = at(this.drumBox), y = y2 - 12 * u, x = d.l + 14 * u; this.link.setAttribute("d", `M${x} ${d.b - 6 * u}V${y}H${this.wires[4].x}`); this.beatFrom = { x, y }; }
    }

    now(down) { this.order.forEach((k, i) => { if (!k) return; const on = down.has(k), l = this.lamps[i]; l.classList.toggle("on", on); l.textContent = +on; l.setAttribute("aria-checked", on); this.keys.get(k).classList.toggle("on", on); this.fans[i].classList.toggle("on", on); }); }
    hold(bits, came = 0, front = true) { this.boxes.forEach((b, i) => { const v = bits ? bits[i] : null; b.firstChild.textContent = v ?? ""; b.classList.toggle("one", v === 1); b.classList.toggle("front", !!bits && front && i === 0); b.classList.toggle("in", !!bits && i >= this.n - came); }); }
    write(bits) { this.slots.forEach((s, i) => { const v = bits[i]; s.firstChild.textContent = v ?? ""; s.classList.toggle("empty", v === undefined); s.classList.toggle("one", v === 1); }); }
    says(...parts) { this.sees.replaceChildren(...parts); }
    gone(bit, name) { this.lost.hidden = bit === null; if (bit !== null) { this.lost.replaceChildren(el("b", "", null, String(bit)), `${name} lost`); } }

    /* ---- what moves. The numbers are already true, this only shows the way they went. ---- */

    #dot(points, css, ms) { const c = draw("circle", { r: 6 * this.u, class: "pulse " + css }, this.svg); c.animate(points.map(([x, y]) => ({ transform: `translate(${x}px, ${y}px)` })), { duration: ms, easing: "ease-in-out" }).onfinish = () => c.remove(); }
    signal(i) { if (calm() || !this.at) return; const x = this.wires[i].x; this.#dot([[x, this.at.end], [x, this.at.top + 8 * this.u]], "", 230); }
    copied() { if (calm()) return; for (const b of this.boxes) b.firstChild.animate([{ transform: `translateY(${-30 * this.u}px)`, opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 230, easing: "ease-out" }); }
    moved(ms) { if (calm() || !this.at) return; const b = this.at.boxes; this.boxes.forEach((e, i) => { const n = b[i + 1], dx = n ? n.x - b[i].x : 40 * this.u, dy = n ? n.y - b[i].y : 0; e.firstChild.animate([{ transform: `translate(${dx}px, ${dy}px)`, opacity: n ? 1 : 0 }, { transform: "none", opacity: 1 }], { duration: ms * .7, easing: "ease-out" }); }); }
    #token(bit, path, ms, css = "") { const t = el("div", "shift-token " + css, this.all, String(bit)); t.animate(path.map(([x, y, offset, opacity = 1, turn = 0]) => ({ transform: `translate(${x}px, ${y}px) rotate(${turn}deg)`, offset, opacity })), { duration: ms, easing: "linear" }).onfinish = () => t.remove(); }
    sent(bit, k, ms) {
        if (calm() || !this.at) return; const a = this.at.boxes[0], s = this.at.slots[k], y = this.at.end - 4 * this.u; this.moved(ms); this.signal(4);
        this.#token(bit, [[a.x, a.y, 0], [a.x, y, .5], [s.x, s.t - 6 * this.u > y ? s.t - 6 * this.u : y, .82], [s.x, s.y, 1]], ms); this.slots[k].firstChild.animate([{ opacity: 0 }, { opacity: 0, offset: .92 }, { opacity: 1 }], { duration: ms });
    }
    dropped(bit) {
        if (calm() || !this.at) return; const a = this.at.boxes[0], w = this.wires[4], f = this.beatFrom, y = this.at.end; this.moved(420); if (f) this.#dot([[f.x, f.y], [w.x, f.y], [w.x, this.at.top + 8 * this.u]], "drum", 260);
        this.#token(bit, [[a.x, a.y, 0], [a.x, (this.at.top + y) / 2, .45], [a.x - 40 * this.u, y - 30 * this.u, .8, 1, -40], [a.x - 48 * this.u, y - 26 * this.u, 1, 0, -60]], 520, "out");
    }
    beat() { if (calm()) return; this.skin.animate([{ transform: "none" }, { transform: "translateY(4px) scale(1.04, .94)" }, { transform: "none" }], { duration: 180 }); this.wave.animate([{ stroke: "var(--ember)" }, { stroke: "var(--ember)", offset: .4 }, {}], { duration: 420 }); }
}

/* A little game: one press of Right is one stone to the right. It only knows what the program has read. */
class Tv {
    constructor(root) {
        const s = draw("svg", { viewBox: "0 0 312 137", role: "img", "aria-label": "A small robot on eight stepping stones" }, el("div", "shift-tv", root));
        s.innerHTML = '<defs><linearGradient id="shift-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16324a"/><stop offset="1" stop-color="#2f6484"/></linearGradient></defs><rect width="312" height="137" fill="url(#shift-sky)"/><circle cx="262" cy="30" r="13" fill="#dcebf4" opacity=".85"/><path d="M0 84L46 58l40 26 52-38 58 38 42-22 74 34v41H0z" fill="#1d4660"/><rect y="104" width="312" height="33" fill="#12293b"/>';
        for (let i = 0; i < 8; i++) draw("ellipse", { cx: 25 + i * 37.4, cy: 107, rx: 15, ry: 6, fill: "#9fb0c2", stroke: "#5b687c", "stroke-width": 1.5 }, s);
        this.hero = draw("g", { class: "shift-hero" }, s); const body = this.body = draw("g", {}, this.hero);
        body.innerHTML = '<path d="M0 -42v-9" stroke="#eef2f7" stroke-width="2.5"/><circle cy="-53" r="3.5" fill="#ff6b2c"/><rect x="-13" y="-43" width="26" height="24" rx="8" fill="#eef2f7"/><rect x="-9" y="-36" width="18" height="9" rx="4.5" fill="#131a26"/><circle cx="-4" cy="-31.5" r="2" fill="#7cc7ea"/><circle cx="4" cy="-31.5" r="2" fill="#7cc7ea"/><rect x="-10" y="-18" width="20" height="13" rx="5" fill="#a9b4c4"/><path d="M-5 -5v5M5 -5v5" stroke="#eef2f7" stroke-width="4.5" stroke-linecap="round"/>';
        this.stone = 0; this.steps = 0; this.last = new Set(); this.#put();
    }
    #put() { this.hero.style.transform = `translate(${25 + this.stone * 37.4}px, 106px)`; }
    /* What the program believes. A button counts when it was up before. */
    act(names) {
        const s = new Set(names), hit = k => s.has(k) && !this.last.has(k); let went = 0;
        if (hit("Right")) { this.stone = (this.stone + 1) % 8; this.steps++; went = 1; } if (hit("Left")) { this.stone = (this.stone + 7) % 8; went = -1; }
        if (went) this.#put(); if ((went || hit("A") || hit("B")) && !calm()) this.body.animate([{ transform: "none" }, { transform: `translateY(${hit("A") ? -26 : -9}px)` }, { transform: "none" }], { duration: hit("A") ? 320 : 190, easing: "ease-out" });
        this.last = s; return went;
    }
}

/* The three signal wires over time. log: { t: "hold" }, { t: "step", bit }, { t: "drum", bit }. */
function chart(root, n) {
    const box = el("div", "panel shift-chart", root); el("h2", "", box, "The wires over time"); const s = draw("svg", { viewBox: "0 0 280 124", role: "img" }, box), X = 44, Y = { latch: 26, clock: 62, data: 98 }, H = 17;
    return log => {
        s.replaceChildren(); const w = (280 - X) / Math.max(n + 1, log.length), up = (y, a, b) => `H${a}V${y - H}H${b}V${y}`; let latch = `M${X} ${Y.latch}`, clock = `M${X} ${Y.clock}`, data = "", level = 0, x = X;
        for (const [k, y] of Object.entries(Y)) { Object.assign(draw("text", { x: 0, y: y - 3 }, s), { textContent: k }); draw("path", { class: "base", d: `M${X} ${y}H280` }, s); }
        for (const e of log) {
            const v = Y.data - (e.bit ? H : 0);
            if (e.t === "hold") latch += up(Y.latch, x + .2 * w, x + .75 * w);
            else { if (e.t === "step") clock += up(Y.clock, x + .35 * w, x + .75 * w); else { clock += `M${x + w} ${Y.clock}`; draw("path", { class: "drum", d: `M${x} ${Y.clock}` + up(Y.clock, x + .35 * w, x + .75 * w) + `H${x + w}` }, s); } data += (data ? "V" + v : `M${x} ${v}`) + `H${x + w}`; Object.assign(draw("text", { class: "bit" + (e.t === "drum" ? " gone" : ""), x: x + w / 2, y: 118 }, s), { textContent: e.bit }); }
            x += w;
        }
        if (log.length) { draw("path", { d: latch + "H" + x }, s); draw("path", { d: clock + "H" + x }, s); if (data) draw("path", { class: "data", d: data }, s); }
        const bits = log.filter(e => e.t === "step").map(e => e.bit), extra = log.some(e => e.t === "drum"); s.setAttribute("aria-label", log.length ? `Latch: one pulse. Clock: ${bits.length} pulses${extra ? " from the program and one from the drum" : ""}. Data: ${bits.join(" ") || "nothing yet"}.` : "Nothing was sent yet.");
    };
}

/* ---- the three things to do ---- */

let leave = [], act = {}, doing = ["read", "drum", "sixteen"].includes(setup.do) ? setup.do : "read";

function go(kind, first = false) {
    for (const f of leave) f(); leave = []; clearTimeout(later.run); clearTimeout(later.down); clearTimeout(later.clean); if (!first && controls.source.kind === "screen") letGo(); doing = kind;
    keep({ do: kind === "read" ? null : kind, ...(first ? {} : { fast: null, down: null }) });
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const drums = kind === "drum", id = kind === "sixteen" ? "snes" : "nes", { order } = PADS[id], n = order.length, hear = (what, fn) => leave.push(controls.on(what, fn));
    if (first && setup.down) controls.play({ buttons: Object.fromEntries(setup.down.split(".").filter(k => order.includes(k)).map(k => [k, 1])) });
    const word = el("span", "", el("div", "word", stage)); word.setAttribute("aria-live", "polite"); const tell = t => { word.textContent = t; };
    const scene = new Scene(stage, id, drums), chip = new Chip(order); leave.push(scene.stop);
    let fast = setup.fast ? setup.fast === "1" : drums, held = false, out = [], log = [], real = "", late = false, lost = 0, before = new Set(), beats = 0, twice = false, known = false;
    const S = { n, get fast() { return fast; }, get out() { return out; }, get lost() { return lost; }, get beats() { return beats; }, scene, done: () => out.length === n, seen: () => pressed(out, order), down: () => [...down()], late: () => late, tried: new Set() };
    const down = () => new Set(order.filter(k => k && controls.state.b[k] > 0.5)), over = () => out.length === n, busy = () => held && !over();

    /* the middle column */
    choice(el("div", "shift-tabs", hand), "What to do", [["read", "Read"], ["drum", "Drum"], ["sixteen", "Sixteen"]], kind, k => go(k)).root.querySelector("legend").className = "vh";
    const row = el("div", "shift-go", hand), bHold = button(row, "Hold", () => hold(), "big"), bStep = button(row, "Step", () => step(), "big"), bDrum = drums && button(row, "Drum", () => drum(), "big wide"), bRun = button(row, "Run", () => run()); button(row, "Let go", letGo);
    const speed = choice(el("div", "", hand), "Speed", [["hand", "By hand"], ["fast", "60 a second"]], fast ? "fast" : "hand", v => { fast = v === "fast"; keep({ fast: fast === drums ? null : +fast }); reset(); }), stats = el("div", "stats", hand), times = el("div", "stats", hand), panel = el("div", "panel", hand); let one, two;
    const time = [stat(times, "Program steps", { digits: 0 }), stat(times, "Time", { digits: 1, unit: "\u00b5s", tone: "cold" })], shown = () => { times.hidden = about.hidden = !setup.time || drums; for (const w of scene.worths) w.hidden = !setup.num || n > 8; scene.layout(); };
    const options = [...(n === 8 ? [["num", "Show the number"]] : []), ...(drums ? [] : [["time", "Show the time"]]), ["sound", "Sound"]];
    const about = el("p", "quiet", panel, n > 8 ? `The old program would take these steps for sixteen bits. The console of this pad makes the pulses by itself and needs ${SNES_MICROS} \u00b5s.` : "14 steps for each bit, and 20 more to begin and to finish.");
    chips(panel, "Settings", options, new Set(options.map(o => o[0]).filter(k => setup[k])), (k, v) => { keep({ [k]: v }); shown(); sum(); if (k === "sound" && v) thump(); S.tried.add(k); check(S); });

    /* the notes */
    const steps_ = el("div", "", notes), line = chart(notes, n), graph = notes.lastChild; let table = null, repair = null;
    if (drums) { table = new Readings(el("div", "", notes), { title: "What the program read", file: "readings", tools: ["clear"], removable: false, empty: "Each beat adds the reading it hit.", columns: [{ key: "b", name: "reading" }, { key: "s", name: "the game sees" }] }); table.root.classList.add("shift-table"); repair = el("div", "panel shift-repair", hand); const b = button(repair, "What games did", () => { known = true; b.remove(); el("p", "", repair, "Many games read until two readings in a row were the same."); toggle(repair, "Read until two agree", twice = true, v => { twice = v; }); S.tried.add("known"); check(S); }, "small"); }

    const thump = () => tone(86, 170, { gain: 0.3 }), tick = hz => setup.sound && tone(hz, 45, { gain: 0.1, shape: "triangle" });
    const next = () => { bHold.classList.toggle("ember", !fast && !busy()); bStep.classList.toggle("ember", !fast && busy()); if (bDrum) bDrum.classList.toggle("ember", fast); for (const b of [bHold, bStep, bRun]) b.disabled = fast; };
    const sum = () => { const p = pressed(out, order); if (!over()) return scene.says(el("span", "quiet", null, out.length ? `The console has ${out.length} of ${n}.` : "The console has nothing yet.")); const a = el("span", "", null, "The game sees "); el("b", "", a, list(p)); scene.says(a, ...(setup.num && n === 8 ? [el("span", "sum", null, `${out.map((b, i) => b ? 2 ** (7 - i) : 0).filter(Boolean).join(" + ") || 0}${p.length > 1 ? " = " + number(out) : ""}`)] : [])); };
    const count = () => { if (fast && drums) { one.set(beats); two.set(scene.tv.steps); } else if (fast) { one.set(60); two.set(60 * n); } else { one.set(held ? 1 : 0); two.set(lost ? `${out.length} + ${lost}` : out.length); } const k = fast ? n : out.length; time[0].set(held || fast ? steps(n, k) : 0); time[1].set(held || fast ? micros(steps(n, k)) : 0); };

    function hold() {
        if (fast) return; clearTimeout(later.run); chip.hold(down()); held = true; out = []; log = [{ t: "hold" }]; lost = 0; late = false; real = [...down()].join(); S.real = down(); scene.gone(null); scene.hold(chip.boxes); scene.write(out); scene.copied(); scene.signal(3); line(log); tick(330);
        tell(`Held. The chip has a copy of all ${n === 8 ? "eight" : "sixteen"} places. Press Step.`); after();
    }
    function step(ms = 420) {
        if (fast) return; if (!busy()) return tell(held ? "This reading is complete. Press Hold for the next one." : "Press Hold first. The chip has no copy yet.");
        const i = out.length, bit = chip.step(); out = [...out, bit]; log.push({ t: "step", bit }); scene.hold(chip.boxes, i + 1 + lost, !over()); scene.write(out); scene.sent(bit, i, ms); line(log); tick(bit ? 660 : 520);
        if (!over()) tell(`The wire brings ${bit}. The ${ORDINAL[i]} bit is ${order[i] ? "always " + NAME[order[i]] : "a place without a button"}.`); else finish();
        after();
    }
    function finish() {
        const seen = pressed(out, order), was = pressed(order.map(k => k && S.real.has(k) ? 1 : 0), order); scene.tv?.act(seen); scene.tv?.act(seen.filter(k => was.includes(k)));
        tell(lost ? `The game sees ${list(seen)}. ${was.length ? `The copy had ${list(was)}.` : "Nobody pressed anything."}` : late ? `The game sees ${list(seen)}. It hears about your change at the next Hold.` : `All ${n === 8 ? "eight" : "sixteen"} bits are here. The game sees ${list(seen)}.`);
    }
    function run() { if (fast) return; if (!busy()) hold(); const ms = n > 8 ? 250 : 400, on = () => { if (!busy()) return; step(ms); if (busy()) later.run = setTimeout(on, ms); }; if (calm()) while (busy()) step(); else later.run = setTimeout(on, 260); }
    /* 60 readings a second: each one is over before an eye sees it, so the rows simply follow the pad. */
    function quick(extra = []) { const d = down(); S.real = d; out = read(order, d, extra); log = [{ t: "hold" }]; const c = new Chip(order); c.hold(d); order.forEach((_, i) => { if (extra.includes(i)) log.push({ t: "drum", bit: c.step() }); log.push({ t: "step", bit: c.step() }); }); scene.hold(order.map(k => k && d.has(k) ? 1 : 0), 0, false); scene.write(out); line(log); return out; }
    function drum() {
        beats++; scene.beat(); if (setup.sound) thump();
        if (!fast) {
            if (!busy()) tell("No reading is going on, so this beat does no harm."); else { const i = out.length + lost, bit = chip.step(), name = i < n ? NAME[order[i]] : "a 1"; lost++; log.push({ t: "drum", bit }); scene.hold(chip.boxes, i + 1); scene.gone(bit, name); scene.dropped(bit); line(log); tell(`The drum sent a pulse. The bit for ${name} came out, and nobody wrote it down.`); }
            return after();
        }
        let k = 0; const place = HITS[(beats - 1) % HITS.length], all = twice ? untilTwoAgree(() => read(order, down(), k++ ? [] : [place])) : [read(order, down(), [place])];
        for (const [i, r] of all.entries()) table.add({ b: r.join(" "), s: twice && i < all.length - 1 ? "not sure" : list(pressed(r, order)) }, true);
        quick(twice ? [] : [place]); const believed = pressed(out, order), went = scene.tv.act(believed), truth = pressed(order.map(q => q && down().has(q) ? 1 : 0), order); scene.tv.act(truth); S.tried.add(twice ? "calm" : "beat"); if (twice) S.calm = (S.calm || 0) + 1;
        tell(twice ? "The first two readings differ, so the game reads again. The robot stays." : went > 0 ? "The beat hit one reading. The game saw Right, and the robot took a step." : `The beat hit one reading. The game saw ${list(believed)}.`); after();
        clearTimeout(later.clean); later.clean = setTimeout(() => { if (fast && doing === "drum") { quick(); sum(); } }, 900);
    }
    function after() { sum(); count(); next(); check(S); }
    function reset() {
        clearTimeout(later.run); clearTimeout(later.clean); scene.all.classList.toggle("fast", fast); held = false; out = []; log = []; lost = 0; late = false; scene.gone(null); stats.replaceChildren(); beats = 0; if (scene.tv) scene.tv.steps = 0;
        [one, two] = (fast && drums ? ["Drum beats", "Steps to the right"] : fast ? ["Readings a second", "Bits a second"] : ["Hold signals", "Clock pulses"]).map((t, i) => stat(stats, t, { digits: 0, tone: i ? "live" : "" }));
        if (drums) { table.root.hidden = !fast; graph.hidden = fast; }
        if (fast) { quick(); tell(drums ? "Nobody touches the pad. Press Drum and watch the robot." : "The console reads the pad 60 times a second. Press some buttons."); } else { scene.hold(null); scene.write([]); line([]); tell(n > 8 ? "This pad sends sixteen bits. Press L and X, then Hold, then Run." : drums ? "Now you are the program. Press Hold, then Step." : "Press A and Down on the pad. Then press Hold."); }
        after();
    }

    hear("state", () => {
        const d = down(), key = [...d].join(), now = [...d].find(k => !before.has(k)), gone = [...before].find(k => !d.has(k)); if (key === [...before].join()) return; before = d; scene.now(d); tick(now ? 420 : 300);
        if (controls.source.kind === "screen") { clearTimeout(later.down); later.down = setTimeout(() => keep({ down: [...d].join(".") || null }), 400); }
        if (fast) { quick(); scene.tv?.act(pressed(out, order)); if (!drums || d.size) tell(`The game sees ${list(pressed(out, order))}.${drums ? "" : ` ${n === 8 ? "Eight" : "Sixteen"} bits went through one wire.`}`); S.tried.add("fast"); }
        else if (busy()) { late = late || key !== real; tell(now ? `${NAME[now]} is down now, but the copy in the chip stays as it was. Step on.` : `You let ${NAME[gone]} go, but the copy in the chip stays as it was. Step on.`); }
        else tell(now ? `${NAME[now]} is down. Press Hold, and the chip copies all ${n === 8 ? "eight" : "sixteen"} places.` : `${NAME[gone]} is up again.`);
        after();
    });
    hear("press", k => { if (k === "lt") hold(); else if (k === "rt") step(); else if (k === "x" && drums) drum(); });
    act = { hold, step, run, drum: drums ? drum : null, order }; globalThis.lab = { controls, state: S };

    const is = (s, bits) => s.done() && s.out.join("") === bits, had = (s, ...k) => k.every(q => s.real?.has(q)) && s.real.size === k.length;
    const check = tasks(steps_, {
        read: [
            { text: "Press A and Down on the pad. Then press Hold.", hint: "A button stays down until you press it again.", done: s => !s.fast && had(s, "a", "down") },
            { text: "Press Step until the console has all eight bits.", hint: "One step is one clap of your class row.", done: s => !s.fast && s.done() },
            { text: "Press Hold again. Now change a button, and then press Run. Did the console notice?", done: s => !s.fast && s.done() && s.late() },
            { text: "Which bit is Left? Say its place, then test it.", done: s => !s.fast && s.done() && had(s, "left") },
            { text: "Set the speed to 60 a second and press some buttons. How many wires would you guess?", done: s => s.fast && s.tried.has("fast") },
        ],
        drum: [
            { text: "Press Drum five times. Where does the robot go?", done: s => s.fast && s.beats > 4 },
            { text: "Set the speed to By hand. Press Hold, Step, Drum and Run. Where does the last 1 come from?", done: s => !s.fast && s.done() && s.lost === 1 },
            { text: "Press A and Down. Let the drum hit the second bit. What does the game see?", hint: "Hold, one Step, Drum, Run.", done: s => !s.fast && had(s, "a", "down") && s.lost === 1 && is(s, "10001001") },
            { text: "Write down a repair. Then press What games did.", done: s => s.tried.has("known") },
            { text: "Go back to 60 a second and press Drum again.", done: s => s.fast && s.calm > 0 },
        ],
        sixteen: [
            { text: "Press L and X. Then press Hold and Run.", done: s => !s.fast && s.done() && had(s, "lb", "x") },
            { text: "How many Hold signals and how many clock pulses did this reading take?" },
            { text: "Count the wires. Are there more of them than for the old pad?" },
            { text: "Press everything you like and read again. Which four bits are always 0?", done: s => !s.fast && s.done() && s.real.size > 3 },
            { text: "For grades 9 to 12: work out the time first. Then turn on Show the time.", done: s => s.tried.has("time") },
        ],
    }[kind]);
    before = down(); scene.now(before); shown(); reset();
}

/* Keys: the number row is the row of boxes. */
addEventListener("keydown", e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input[type=text], textarea, select")) return; const i = KEYS.indexOf(e.key), k = e.key.toLowerCase();
    if (i >= 0 && act.order[i]) flip(act.order[i]); else if (k === "h") act.hold(); else if (k === "s") act.step(); else if (k === "r") act.run(); else if (k === "d") act.drum?.(); else if (k === "backspace") letGo(); else return; e.preventDefault();
});
go(doing, true);
