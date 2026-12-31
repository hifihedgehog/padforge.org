/* The charge lab: how a PC of 1981 read a stick that it could not measure. A capacitor fills through the stick's resistor up
   to a mark, and a loop counts while it does. Four things to do: find the line between resistance and time, let two computers
   count the same time, teach a game what the counts of a stick mean, and find a place with eight questions. */

import { Controls } from "../lib/input.js";
import { by, picture } from "../lib/museum.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { colors, sharpCanvas, calm } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, tasks, top } from "../lib/ui.js";
import { MARK, HALF, TOP, time, filled, count, lean, unlean, oneLine, twoLines, hunt } from "./model.js";

const controls = new Controls();
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), SVG = "http://www.w3.org/2000/svg", MICRO = "\u00b5s", KILO = "k\u03a9", SLOW = 10;
const draw = (n, a, p, t) => { const e = document.createElementNS(SVG, n); for (const k in a) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; p?.append(e); return e; };
const num = (v, d = 0) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }), near = (a, b, d = 0.051) => Math.abs(a - b) < d, kilo = k => `${num(k, 1)}\u00a0${KILO}`, micro = (v, d = 1) => `${num(v, d)}\u00a0${MICRO}`;
let leave = [], act = {}, parts = 0;
const hear = (what, fn) => leave.push(controls.on(what, fn));

/* ---- the stick, cut open: its lower end slides along a resistor ---- */

class Stick {
    constructor(root, wire) {
        this.box = el("div", "charge-stick", root); const s = draw("svg", { viewBox: "0 0 240 204", "aria-hidden": "true" }, this.box);
        draw("rect", { class: "charge-box", x: 24, y: 74, width: 190, height: 126, rx: 14 }, s); draw("rect", { x: 74, y: 71, width: 92, height: 7, rx: 3.5, fill: "#0d131d" }, s);
        draw("path", { class: "charge-ends", d: "M161 154l17 14h36" }, s); draw("circle", { cx: 214, cy: 168, r: 5, fill: "var(--ember-text)" }, s); draw("text", { class: "charge-white", x: 199, y: 159, "text-anchor": "middle", "font-size": 13.5 }, s, "5 V");
        draw("path", { class: "charge-metal", d: `M126 92H${wire ? 214 : 200}` }, s); if (wire) draw("path", { class: "charge-metal out", d: "M214 92H254" }, s);
        draw("path", { class: "charge-track", d: this.#arc(57, 123) }, s); this.used = draw("path", { class: "charge-used" }, s);
        const g = this.lever = draw("g", {}, s); draw("path", { d: "M117.4 92L118.6 160h2.8L122.6 92z", fill: "#c9d3df" }, g); draw("circle", { cx: 120, cy: 166, r: 6.5, fill: "#ff6b2c", stroke: "#1d2736", "stroke-width": 2 }, g);
        draw("path", { d: "M114.5 92L116.5 30h7L125.5 92z", fill: "#aebac9" }, g); draw("path", { d: "M120 92L120 30h3.5L125.5 92z", fill: "#8693a6" }, g); draw("rect", { x: 109, y: 8, width: 22, height: 34, rx: 10, fill: "#2b384c", stroke: "#55637a", "stroke-width": 1.5 }, g); draw("rect", { x: 114, y: 13, width: 5, height: 22, rx: 2.5, fill: "#55637a" }, g);
        draw("circle", { cx: 120, cy: 92, r: 9, fill: "#c9d3df", stroke: "#1d2736", "stroke-width": 2.5 }, s); draw("circle", { cx: 120, cy: 92, r: 3, fill: "#1d2736" }, s);
        this.text = draw("text", { class: "charge-white", x: 120, y: 193, "text-anchor": "middle", "font-size": 15 }, s);
        for (const d of [-1, 1]) draw("path", { d: `M${120 + d * 56} 14l${d * 8} 9l${-d * 8} 9`, fill: "none", stroke: "var(--ember)", "stroke-width": 3.5, "stroke-linecap": "round", "stroke-linejoin": "round" }, s);
        this.#grab();
    }
    #at(a) { const q = a * Math.PI / 180; return `${(120 + 74 * Math.cos(q)).toFixed(2)} ${(92 + 74 * Math.sin(q)).toFixed(2)}`; }
    #arc(a, b) { return `M${this.#at(a)}A74 74 0 0 1 ${this.#at(b)}`; }
    #grab() {
        const b = el("button", "charge-grab", this.box); b.type = "button"; b.setAttribute("aria-label", "Stick. Arrow keys lean it, Home lets go."); let from = null; this.grab = b;
        b.addEventListener("pointerdown", e => { e.preventDefault(); b.focus({ preventScroll: true }); b.setPointerCapture(e.pointerId); from = { id: e.pointerId, x: e.clientX, at: unlean(this.k), w: this.box.clientWidth * 0.17 }; b.classList.add("held"); });
        b.addEventListener("pointermove", e => { if (from?.id === e.pointerId) push(Math.max(-1, Math.min(1, from.at + (e.clientX - from.x) / from.w)) * 50 + 50); });
        for (const n of ["pointerup", "pointercancel"]) b.addEventListener(n, e => { if (from?.id === e.pointerId) { from = null; b.classList.remove("held"); } });
        b.addEventListener("keydown", e => { const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (d) push(this.k + d * (e.shiftKey ? 0.1 : 1)); else if (e.key === "Home") push(rest); else return; e.preventDefault(); e.stopPropagation(); });
    }
    set(k) { this.k = k; const a = 57 + 0.66 * k; this.used.setAttribute("d", this.#arc(57, Math.max(57.01, a))); this.lever.setAttribute("transform", `rotate(${a - 90} 120 92)`); this.text.textContent = kilo(k); }
}
let rest = 50;                                                      // kilohms where the spring lets the stick stand
const push = k => controls.play({ lx: unlean(Math.max(0, Math.min(100, Math.round(k * 10) / 10)), rest) }), now = () => lean(controls.state.lx, rest);

/* ---- the card: a small resistor of its own, the capacitor and the timer ---- */

class Card {
    constructor(root) {
        const s = draw("svg", { viewBox: "0 0 320 204", role: "img", "aria-label": "The card. The current goes through a fixed resistor of 2.2 kilohms into a capacitor. A timer says 1 while the capacitor fills, and 0 when it is at the mark." }, el("div", "charge-card", root));
        draw("path", { class: "charge-metal out", d: "M0 92H20M92 92H206M128 92V122M128 160V181M113 181h30M118.5 187.5h19M123.5 194h9" }, s); draw("circle", { cx: 128, cy: 92, r: 4.5, fill: "var(--axis)" }, s);
        this.zig = draw("g", {}, s); draw("path", { class: "charge-metal out", d: "M20 92l6 -9 12 18 12 -18 12 18 12 -18 12 18 6 -9" }, this.zig); draw("text", { x: 56, y: 66, "text-anchor": "middle" }, this.zig, `2.2 ${KILO}, fixed`);
        this.plain = draw("path", { class: "charge-metal out", d: "M20 92H92" }, s);
        this.glow = draw("rect", { x: 88, y: 128, width: 80, height: 26, fill: "var(--ember)" }, s); for (const y of [122, 154]) draw("rect", { class: "charge-plate", x: 86, y, width: 84, height: 6, rx: 2 }, s);
        this.dots = Array.from({ length: 12 }, (_, i) => [draw("circle", { class: "charge-plus", cx: 91.7 + i * 6.6, cy: 115, r: 2.7 }, s), draw("circle", { class: "charge-minus", cx: 91.7 + i * 6.6, cy: 167, r: 2.3 }, s)]);
        draw("text", { x: 78, y: 146, "text-anchor": "end" }, s, "capacitor");
        const t = this.timer = draw("g", {}, s); draw("rect", { class: "charge-box", x: 206, y: 50, width: 106, height: 84, rx: 12 }, t); draw("text", { x: 259, y: 72, "text-anchor": "middle", style: "fill:#cfd7e3" }, t, "timer"); this.bit = draw("text", { class: "bit", x: 259, y: 117, "text-anchor": "middle" }, t, "0");
        draw("text", { class: "soft", x: 259, y: 155, "text-anchor": "middle" }, s, "1 while it fills"); draw("text", { class: "soft", x: 259, y: 174, "text-anchor": "middle" }, s, "0 at the mark");
    }
    /* share: how full, as a part of the mark. */
    set(share, runs, fixed) { this.dots.forEach((d, i) => d.forEach(e => { e.style.display = i < Math.round(share * 12) ? "" : "none"; })); this.glow.style.opacity = 0.55 * share; this.bit.textContent = +runs; this.timer.classList.toggle("on", runs); this.zig.classList.toggle("charge-off", !fixed); this.plain.style.display = fixed ? "none" : ""; }
}

/* ---- the time chart: the curve up to the mark, and under it one ruler for each loop ---- */

function timeline(root, get) {
    root.classList.add("chart", "charge-time"); root.setAttribute("role", "img");
    const again = sharpCanvas(root, (g, w, h) => {
        const c = colors(), v = get(), n = v.loops.length, z = Math.max(12, Math.min(18, w / 48)), font = (k, b = 600) => { g.font = `${b} ${z * k}px "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif`; };
        const L = z * (n ? 5.4 : 3.7), R = z * 1.5, T = z * 2, B = z * 3.1, gap = z * .9, rh = n ? Math.min(z * 4.4, (h - T - B) * .27) : 0, H = h - T - B - n * (rh + gap), X = t => L + t / 1200 * (w - L - R), Y = q => T + H * (1 - q / .7), end = h - B;
        const line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }, say = (t, x, y, a = "left", col = c.text2) => { g.textAlign = a; g.fillStyle = col; g.fillText(t, x, y); }, curve = (us, upto) => { g.beginPath(); for (let i = 0; i <= 60; i++) { const t = upto * i / 60; g[i ? "lineTo" : "moveTo"](X(t), Y(filled(t, us))); } g.stroke(); };
        g.textBaseline = "middle"; g.lineCap = "round"; g.lineJoin = "round"; g.lineWidth = 1; font(.95, 500);
        for (let t = 0; t <= 1200; t += 200) { g.strokeStyle = c.line; line(X(t), T, X(t), T + H); if (n) line(X(t), end, X(t), end + 5); say(num(t, 0), X(t), end + z * 1.05, "center"); }
        g.strokeStyle = c.axis; g.lineWidth = 1.5; line(L, T + H, X(1200), T + H); if (n) line(L, end, X(1200), end); font(1); say(`Time (${MICRO})`, X(1200), end + z * 2.4, "right", c.text);
        say("mark", L - z * .6, Y(MARK), "right", c.text); say("empty", L - z * .6, Y(0), "right"); g.setLineDash([7, 6]); g.strokeStyle = c.text2; line(L, Y(MARK), X(1200), Y(MARK)); g.setLineDash([]);
        let last = -1e9; font(.95);
        for (const p of [...v.past].sort((a, b) => a.us - b.us)) { g.strokeStyle = c.text3; g.globalAlpha = .6; g.lineWidth = 1.6; if (p.us) curve(p.us, p.us); g.globalAlpha = 1; g.fillStyle = c.cold; g.beginPath(); g.arc(X(p.us), Y(MARK), z * .28, 0, 7); g.fill(); if (X(p.us) - last > z * 2.6) { say(num(p.k, p.k % 1 ? 1 : 0) + (p.us > 1050 || w > 640 ? "\u00a0" + KILO : ""), X(p.us), Y(MARK) - z * .95, "center", c.text); last = X(p.us); } }
        const q = v.now; if (!q) { if (!v.past.length) say("The capacitor is empty.", X(600), Y(.35), "center"); return; } const t = Math.min(q.t, q.us), done = q.t >= q.us, x = X(t), y = Y(filled(t, q.us));
        if (done && !(n && !v.drop)) { g.strokeStyle = c.ember; g.lineWidth = 2; g.setLineDash([3, 6]); line(X(q.us), Y(MARK), X(q.us), end); g.setLineDash([]); }
        v.loops.forEach((l, i) => {
            const y0 = T + H + gap + i * (rh + gap), m = count(q.us, l.us), step = l.us * (X(1) - X(0)), dense = step < 2.6, by_ = [10, 20, 25, 50, 100, 200, 500].find(s => s * l.us >= (w < 520 ? 190 : 100)); font(1.35, 700); const s = num(m, 0), tw = g.measureText(s).width + z * .9, px = X(q.us) + tw + 8 < X(1200) ? X(q.us) + 5 : X(q.us) - tw - 5; font(.95); say(l.name, L - z * .6, y0 + rh * .32, "right", c.text); font(.9, 500); say(micro(l.us, 0), L - z * .6, y0 + rh * .74, "right");
            g.fillStyle = c.line; g.beginPath(); g.roundRect(X(0), y0, X(1200) - X(0), rh, 6); g.fill(); g.fillStyle = c.cold; g.globalAlpha = dense ? .34 : .2; g.beginPath(); g.roundRect(X(0), y0, X(m * l.us) - X(0), rh, 6); g.fill(); g.globalAlpha = 1;
            for (let k = 1; k * l.us <= 1200; k++) { if (dense && k % 10) continue; const ten = k % 10 === 0, five = k % 5 === 0, tall = dense ? (k % 100 ? k % 50 ? .2 : .3 : .4) : ten ? .4 : five ? .3 : .2; g.strokeStyle = k <= m ? c.cold : c.text3; g.lineWidth = ten || dense ? 1.6 : 1.2; line(X(k * l.us), y0 + 1, X(k * l.us), y0 + rh * tall); if (k % by_ === 0 && k * l.us < 1170 && (X(k * l.us) < Math.min(px, X(q.us)) - z * 1.7 || X(k * l.us) > Math.max(px + tw, X(q.us)) + z * 1.7)) { font(.88, 500); say(num(k, 0), X(k * l.us), y0 + rh * .7, "center"); } }
            g.strokeStyle = c.ember; g.lineWidth = 3; line(X(q.us), y0 - 2, X(q.us), y0 + rh + 2);
            font(1.35, 700); g.fillStyle = c.cold; g.beginPath(); g.roundRect(px, y0 + rh * .5 - z * .86, tw, z * 1.72, z * .45); g.fill(); say(s, px + tw / 2, y0 + rh * .5 + 1, "center", c.ground);
        });
        g.strokeStyle = c.ember; g.lineWidth = 10; g.globalAlpha = .16; if (t) curve(q.us, t); g.globalAlpha = 1; g.lineWidth = 3.5; if (t) curve(q.us, t);
        g.fillStyle = c.ember; g.globalAlpha = .22; g.beginPath(); g.arc(x, y, z * .8, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(x, y, z * .42, 0, 7); g.fill();
        if (!n) { font(1.15, 700); const s = micro(t, done ? 1 : 0), tw = g.measureText(s).width / 2 + z * .5, cx = Math.max(L + tw, Math.min(X(1200) - tw + R * .6, x)), cy = done ? end - z * 1.2 : Math.min(y + z * 1.9, end - z); if (done) { g.fillStyle = c.field; g.beginPath(); g.roundRect(cx - tw, cy - z * .85, tw * 2, z * 1.7, z * .45); g.fill(); } say(s, cx, cy, "center", c.emberText); }
    });
    return { draw() { const v = get(); root.setAttribute("aria-label", v.label); again(); } };
}

/* ---- a monitor with a small plane. The plane goes to the place that the game was told. ---- */

class Monitor {
    constructor(root, name, about) {
        const b = this.box = el("div", "charge-tv", root), id = "charge-sky" + parts++; this.name = el("h3", "", b, name); this.about = el("p", "", b, about);
        const s = draw("svg", { viewBox: "0 0 200 126", role: "img", "aria-label": "A small plane over a scale from 0 to 255" }, el("div", "screen", b)), d = draw("linearGradient", { id, x1: 0, y1: 0, x2: 0, y2: 1 }, draw("defs", {}, s)); draw("stop", { offset: 0, "stop-color": "#142a40" }, d); draw("stop", { offset: 1, "stop-color": "#2f6484" }, d);
        draw("rect", { width: 200, height: 126, fill: `url(#${id})` }, s); draw("path", { d: "M0 80l28-15 24 14 34-24 38 25 26-13 50 19v40H0z", fill: "#1d4660" }, s); draw("path", { d: "M0 88h200v38H0z", fill: "#12293b" }, s);
        draw("path", { d: `M26 99H174M26 93v12M${this.#x(HALF)} 91v14M174 93v12`, fill: "none", stroke: "#a9b4c4", "stroke-width": 1.8, "stroke-linecap": "round" }, s);
        for (const [v, t] of [[0, "0"], [HALF, String(HALF)], [TOP, String(TOP)]]) draw("text", { x: this.#x(v), y: 120, "text-anchor": "middle" }, s, t);
        const p = this.plane = draw("g", { class: "charge-plane" }, s); draw("path", { d: "M0 34v24", stroke: "#ff8a57", "stroke-width": 1.6, "stroke-dasharray": "3 3" }, p); draw("path", { d: "M-5 57l5 7 5-7z", fill: "#ff6b2c" }, p);
        this.body = draw("g", {}, p); draw("path", { d: "M-25 3L-5-2H5L25 3v3L5 5H-5L-25 6z", fill: "#eef2f7" }, this.body); draw("path", { d: "M-9-10h18v2.5h-18zM-1.5-21h3v20h-3z", fill: "#a9b4c4" }, this.body); draw("ellipse", { rx: 6.5, ry: 8, cy: 1, fill: "#dfe6ee" }, this.body); draw("circle", { r: 3.2, cy: 2, fill: "#ff6b2c" }, this.body);
        this.sees = el("p", "charge-sees", b); this.where = el("p", "", b);
    }
    #x(v) { return +(26 + 148 * v / TOP).toFixed(2); }
    set(place, sees, where) { this.plane.style.transform = `translate(${this.#x(place)}px, 34px)`; this.body.setAttribute("transform", `rotate(${((place - HALF) / 127 * 15).toFixed(1)})`); this.sees.replaceChildren(...sees); this.where.textContent = where; }
}
const where = p => p <= 0 ? "as far left as it goes" : p >= TOP ? "as far right as it goes" : p < HALF - 2 ? "left of the middle" : p > HALF + 2 ? "right of the middle" : "in the middle";

/* ---- what every part has ---- */

const NAMES = [["time", "Time"], ["loops", "Loops"], ["calibrate", "Calibrate"], ["guess", "Guess"]];
let doing = NAMES.some(n => n[0] === setup.do) ? setup.do : "time", later = 0;

function go(kind, first = false) {
    for (const f of leave) f(); leave = []; clearTimeout(later); act = {}; doing = kind; rest = kind === "calibrate" ? 60 : 50;
    if (!first) keep(Object.fromEntries(["k", "loop", "fast", "place", "who", "show", "line"].map(k => [k, null]))); keep({ do: kind === "time" ? null : kind });
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("span", "", el("div", "word", stage)); word.setAttribute("aria-live", "polite");
    const all = el("div", "charge-in", el("div", "charge-scene", stage));
    choice(el("div", "charge-tabs", hand), "What to do", NAMES, kind, k => go(k)).root.querySelector("legend").className = "vh";
    if (first && setup.k !== undefined && Number.isFinite(+setup.k)) push(+setup.k); else if (!first && controls.source.kind === "screen") push(rest);
    ({ time: timePart, loops: loopsPart, calibrate: calibratePart, guess: guessPart })[kind]({ all, tell: t => { if (word.textContent !== t) word.textContent = t; } });
}

/* The stick's own control: its resistance, and a few places to go to at once. */
function resistance(root, places) {
    const p = el("div", "panel", root), s = slider(p, "Resistance", { min: 0, max: 100, step: 0.1, value: now(), digits: 1, unit: KILO }, push), q = el("div", "charge-quick" + (places.length === 3 ? " three" : ""), p);
    for (const [t, k, l] of places) { const b = button(q, t, () => push(k())); if (l) b.setAttribute("aria-label", l); }
    return { panel: p, set(k) { if (s.value !== k) s.set(k); } };
}
const FIVE = [0, 25, 50, 75, 100].map(k => [String(k), () => k, `${k} kilohms`]);
const remember = k => { clearTimeout(later); later = setTimeout(() => { if (controls.source.kind === "screen") keep({ k: near(k, rest) ? null : k }); }, 350); };

/* ---- Time: how long the capacitor takes ---- */

function timePart({ all, tell }) {
    const top_ = el("div", "charge-top", all), stick = new Stick(top_, true), card = new Card(top_), photo = el("div", "charge-photo-box", top_), pic = picture("pcstick", { alt: by("pcstick").name, sizes: "(max-width: 779px) 110px, 190px" }); photo.append(pic); if (pic.tagName !== "IMG") pic.textContent = by("pcstick").name; else el("span", "", photo, by("pcstick").name);
    let past = [], cur = null, fixed = true, shown = !!setup.line, frame = 0; const S = { get k() { return now(); }, get past() { return past; }, get cur() { return cur; }, get runs() { return !!cur && cur.t < cur.us; }, get line() { return shown; }, get fixed() { return fixed; } };
    const chart = timeline(el("div", "", all), () => ({ loops: [], past, now: cur, label: cur ? `The capacitor reaches the mark after ${num(cur.us, 1)} microseconds at ${num(cur.k, 1)} kilohms. Earlier readings: ${past.map(p => `${p.k} kilohms, ${num(p.us, 1)}`).join(". ") || "none"}.` : "No reading yet." }));

    const main = button(hand, "Read", () => read(), "ember charge-go"), res = resistance(hand, FIVE), stats = el("div", "stats", hand), one = stat(stats, "Stick", { digits: 1, unit: KILO }), two = stat(stats, "Time", { digits: 1, unit: MICRO, tone: "live" });
    const panel = el("div", "panel", hand); toggle(panel, "Show the line", shown, v => { shown = v; keep({ line: v }); graph(); check(S); }); toggle(panel, "The card's own resistor", true, v => { fixed = v; past = []; cur = null; tell(v ? "The resistor of 2.2 k\u03a9 is back." : "Now only the stick's resistor is in the way. Read again."); show(); });
    el("p", "quiet", panel, "The slow motion runs 1,000 times slower than the card."); button(el("div", "row", panel), "Clear the readings", () => { past = []; cur = null; show(); }, "small");
    const steps = el("div", "", notes), box = el("div", "panel charge-graph", notes); el("h2", "", box, "Time against resistance"); const g = new Chart(el("div", "", box), { x: { min: 0, max: 100, step: 25, name: "Resistance", unit: KILO }, y: { min: 0, max: 1200, labels: [[0, "0"], [400, "400"], [800, "800"], [1200, "1,200"]], name: "Time", unit: MICRO }, label: "Time against resistance" });

    const graph = () => { g.layers = [...(shown ? [{ kind: "fn", f: k => time(k, fixed), color: "cold", wide: 2 }] : []), { kind: "dots", points: past.map(p => [p.k, p.us]), r: 5, color: "ember" }]; g.label = `Time against resistance. ${past.map(p => `${p.k} kilohms, ${num(p.us, 1)} microseconds`).join(". ") || "No readings yet"}.${shown ? ` The line starts at ${fixed ? "24.2" : "0"} microseconds and rises by 11 for each kilohm.` : ""}`; };
    const show = () => { const k = now(), run = S.runs; stick.set(k); res.set(k); one.set(k); two.set(cur ? num(Math.min(cur.t, cur.us), 1) : null); card.set(cur ? run ? filled(cur.t, cur.us) / MARK : 1 : 0, run, fixed); main.disabled = run; chart.draw(); graph(); };
    function finish() {
        cur.t = cur.us; past = [...past.filter(p => !near(p.k, cur.k)), { k: cur.k, us: cur.us }].sort((a, b) => a.k - b.k).slice(-14);
        tell(cur.us ? `At ${kilo(cur.k)} the capacitor takes ${micro(cur.us)} to reach the mark.` : "No resistor at all, and the mark is reached at once."); show(); check(S);
    }
    function read() {
        if (S.runs) return; const k = now(), us = time(k, fixed), t0 = performance.now(); cur = { k, us, t: 0 }; tell("The timer runs. The capacitor fills through the stick.");
        if (calm() || !us) return finish(); const on = () => { cur.t = performance.now() - t0; if (cur.t >= cur.us) return finish(); show(); frame = requestAnimationFrame(on); }; on();
    }
    leave.push(() => cancelAnimationFrame(frame)); hear("press", k => { if (k === "a" && controls.source.kind !== "screen") read(); });
    let old = null; hear("state", () => { const k = now(); if (k === old) return; old = k; remember(k); show(); }); act = { main: read, read };
    const has = (s, k) => s.past.some(p => near(p.k, k));
    const check = tasks(steps, [
        { text: "Lean the stick all the way left and press Read. Is the time 0?", hint: "Drag the stick, or press 0.", done: s => has(s, 0) },
        { text: `Read at 25, 50, 75 and 100 ${KILO}. How much time does each step add?`, done: s => [0, 25, 50, 75, 100].every(k => has(s, k)) },
        { text: "Say the rule for any resistance. Then turn on Show the line.", done: s => s.line },
        { text: `A reading took 684.2 ${MICRO}. Where did the stick stand?`, done: s => has(s, 60) },
        { text: "Switch the card's own resistor off. Where does the line start now?", done: s => !s.fixed && s.past.length > 1 },
    ]);
    globalThis.lab = { controls, state: S }; tell("A stick, its resistor, and a card that can only say when. Press Read."); show();
}

/* ---- Loops: two computers count the same time ---- */

const KNOWN = [2, 57, 112];                                         // what a loop of 10 microseconds counts at 0, 50 and 100 kilohms
function loopsPart({ all, tell }) {
    const top_ = el("div", "charge-top", all), stick = new Stick(top_, false), side = el("div", "charge-side", top_); let quick = Math.max(1, Math.min(10, Math.round(+setup.loop) || 2));
    const tv = [new Monitor(side, "Slow computer", ""), new Monitor(side, "Fast computer", "")], S = { get k() { return now(); }, get us() { return time(now()); }, get loop() { return quick; }, get slow() { return count(time(now()), SLOW); }, get fast() { return count(time(now()), quick); }, get places() { return [S.slow, S.fast].map(n => twoLines(n, ...KNOWN)); }, moved: false, get rows() { return table.rows; } };
    const line = el("div", "rulers", all), chart = timeline(line, () => ({ loops: [{ name: "slow", us: SLOW }, { name: "fast", us: quick }], past: [], now: { k: S.k, us: S.us, t: 1e9 }, drop: true, label: `The timer runs for ${num(S.us, 1)} microseconds. The slow loop goes around ${S.slow} times, the fast one ${S.fast} times.` }));

    const res = resistance(hand, FIVE), stats = el("div", "stats", hand), a = stat(stats, "Slow counts", { digits: 0, tone: "cold" }), b = stat(stats, "Fast counts", { digits: 0, tone: "cold" });
    const p = el("div", "panel", hand); slider(p, "One loop of the fast computer", { min: 1, max: 10, step: 1, value: quick, unit: MICRO }, v => { quick = v; keep({ loop: v === 2 ? null : v }); show(); }); button(el("div", "row", p), "Save the counts", () => save(), "small ember");
    const q = el("div", "panel", hand); el("h2", "", q, "What the game knows"); el("p", "quiet", q, `It was written on the slow computer: ${KNOWN[0]} is left, ${KNOWN[1]} is the middle, ${KNOWN[2]} is right. A larger count is as far right as it goes.`);
    const steps = el("div", "", notes), table = new Readings(el("div", "", notes), { title: "Saved counts", file: "counts", max: 60, empty: "Press Save the counts, and they stay here.", columns: [{ key: "k", name: KILO, digits: 1 }, { key: "s", name: "slow", digits: 0 }, { key: "f", name: "fast", digits: 0 }] });
    const save = () => { table.add({ k: S.k, s: S.slow, f: S.fast }); check(S); };

    const show = () => {
        const k = S.k, [s, f] = S.places; stick.set(k); res.set(k); a.set(S.slow); b.set(S.fast); chart.draw(); tv[0].about.textContent = `a loop of ${micro(SLOW, 0)}`; tv[1].about.textContent = `a loop of ${micro(quick, 0)}`;
        const say = n => ["counts ", el("b", "", null, num(n, 0))]; tv[0].set(s, say(S.slow), where(s)); tv[1].set(f, say(S.fast), where(f));
        tell(quick === SLOW ? "Two equal computers count the same." : S.slow === S.fast ? "Both computers count the same here." : `Same stick, same ${micro(S.us)}, two counts: ${S.slow} and ${S.fast}.`); check(S);
    };
    hear("press", k => { if (k === "a" && controls.source.kind !== "screen") save(); });
    let old = null; hear("state", () => { const k = now(); if (k === old) return; old = k; S.moved = true; remember(k); show(); }); act = { save };
    const check = tasks(steps, [
        { text: "Let go of the stick, so that it stands in the middle. Which counts do you see?", hint: "Press 50. Then press Save the counts.", done: s => s.rows.some(r => near(r.k, 50) && r.f === 287) },
        { text: `Save the counts at 0 and at 100 ${KILO} too.`, done: s => [0, 100].every(k => s.rows.some(r => near(r.k, k))) },
        { text: "Lean the stick slowly from left to right. What does the plane on the fast computer do?", done: s => s.rows.length > 2 && s.k > 10 && s.k < 40 },
        { text: `Where must the stick stand so that the fast computer counts ${KNOWN[1]}?`, hint: "Work it out from the time first.", done: s => s.loop === 2 && s.fast === KNOWN[1] },
        { text: `Now the fast loop takes 5 ${MICRO}. Say its count for the middle, then test it.`, done: s => s.loop === 5 && near(s.k, 50) },
    ]);
    globalThis.lab = { controls, state: S }; show();
}

/* ---- Calibrate: three counts teach the game where the stick is ---- */

function calibratePart({ all, tell }) {
    let fast = !!setup.fast, lines = setup.line === "two" ? 2 : 1; const top_ = el("div", "charge-top", all), stick = new Stick(top_, false), side = el("div", "charge-side", top_), tv = new Monitor(side, "", ""), three = el("div", "charge-three", side), KEYS = ["least", "middle", "most"], kept = { least: null, middle: null, most: null };
    const fits = () => kept.least !== null && kept.most !== null && kept.most > kept.least, bent = () => lines === 2 && kept.middle !== null && kept.middle > kept.least && kept.middle < kept.most;
    const S = { get k() { return now(); }, get n() { return count(time(now()), fast ? 2 : SLOW); }, kept, get lines() { return lines; }, get fast() { return fast; }, get bent() { return fits() && bent(); }, get place() { return !fits() ? null : Math.floor((bent() ? twoLines(S.n, kept.least, kept.middle, kept.most) : oneLine(S.n, kept.least, kept.most)) + .5); }, changed: 0 };
    const cells = KEYS.map(k => { const c = el("div", "charge-one", three); el("span", "", c, k); const b = el("b", "", c); return [b, button(c, "Save", () => save(k)).setAttribute("aria-label", `Save this count as ${k}`), k]; });
    const g = new Chart(el("div", "", all), { x: { min: 0, max: 120, step: 20, name: "Count" }, y: { min: 0, max: TOP, labels: [[0, "0"], [HALF, String(HALF)], [TOP, String(TOP)]], name: "Place" }, label: "Place against count" });

    const res = resistance(hand, [["Left corner", () => 0], ["Let go", () => rest], ["Right corner", () => 100]]), stats = el("div", "stats", hand), a = stat(stats, "Count", { digits: 0, tone: "live" }), b = stat(stats, "Place", { digits: 0, tone: "cold" });
    choice(el("div", "", hand), "From count to place", [[1, "One line"], [2, "Two lines"]], lines, v => { lines = v; keep({ line: v === 2 ? "two" : null }); show(); });
    choice(el("div", "", hand), "Computer", [["", `Slow, ${micro(SLOW, 0)}`], ["1", `Fast, ${micro(2, 0)}`]], fast ? "1" : "", v => { fast = !!v; S.changed++; keep({ fast: v || null }); show(); });
    button(el("div", "row", hand), "Forget the three counts", () => { for (const k of KEYS) kept[k] = null; show(); }, "small");
    const steps = el("div", "", notes), box = el("div", "panel", notes); el("h2", "", box, "What the program works out"); const rule = el("div", "charge-rule", box);

    function save(k) { kept[k] = S.n; show(); }
    /* What a game asks for next: a corner where the stick is in a corner, the middle everywhere else. */
    const best = () => S.k < 20 ? "least" : S.k > 80 ? "most" : "middle";
    const graph = () => {
        const x = fast ? 600 : 120, full = q => [[0, 0], ...q, [x, TOP]], l = [], n = S.n, p = S.place; if (g.x.max !== x) g.axis({ max: x, step: x / 6 });
        if (fits()) { l.push({ kind: "line", points: full([[kept.least, 0], ...(bent() ? [[kept.middle, HALF]] : []), [kept.most, TOP]]), color: "cold", wide: 3 }); if (bent()) l.push({ kind: "line", points: [[kept.least, 0], [kept.most, TOP]], color: "line", wide: 1.5, dash: true }); }
        if (p !== null) l.push({ kind: "line", points: [[n, 0], [n, p]], color: "ember", wide: 2, dash: [3, 6] }, { kind: "line", points: [[0, p], [n, p]], color: "ember", wide: 2, dash: [3, 6] }); else l.push({ kind: "vline", x: n, color: "ember", wide: 2, dash: [3, 6] });
        l.push({ kind: "dots", points: [[kept.least, 0], ...(bent() ? [[kept.middle, HALF]] : []), [kept.most, TOP]].filter(q => q[0] !== null), color: "cold", r: 6 }); if (p !== null) l.push({ kind: "dots", points: [[n, p]], color: "ember", r: 7 }, { kind: "label", at: [n, p], text: `${n} \u2192 ${p}`, color: "ember", align: n > x * .75 ? "right" : "left", dx: n > x * .75 ? -12 : n < x * .2 ? 8 : 12, dy: n < x * .2 ? -22 : 20 }); g.layers = l;
        g.label = p === null ? `The count is ${n}. The game does not know yet what it means.` : `The count ${n} becomes the place ${p}. ${bent() ? "Two lines meet at the middle." : "One line joins the least and the most."}`;
    };
    const formula = () => {
        const { least: lo, middle: mid, most: hi } = kept, n = S.n, at = v => v === null ? "?" : num(v, 0), line = (parts, css) => { const d = el("div", "", rule), s = el("span", css, d); for (const p of parts) s.append(typeof p === "string" ? p : el("b", "", null, at(p[0]))); }; rule.replaceChildren();
        if (lines === 1) { line(["place = 255 \u00d7 (count \u2212 ", [lo], ")"], ""); line(["            \u00f7 (", [hi], " \u2212 ", [lo], ")"], ""); return; }
        const low = mid !== null && n < mid; line(["if count < ", [mid], ":"], ""); line(["  place = 128 \u00d7 (count \u2212 ", [lo], ")"], low ? "now" : "idle"); line(["              \u00f7 (", [mid], " \u2212 ", [lo], ")"], low ? "now" : "idle"); line(["else:"], ""); line(["  place = 128 + 127 \u00d7 (count \u2212 ", [mid], ")"], low ? "idle" : "now"); line(["              \u00f7 (", [hi], " \u2212 ", [mid], ")"], low ? "idle" : "now");
    };
    const show = () => {
        const k = S.k, p = S.place; stick.set(k); res.set(k); a.set(S.n); b.set(p); cells.forEach(([c, , key]) => { c.textContent = kept[key] === null ? "\u2013" : num(kept[key], 0); }); three.querySelectorAll("button").forEach((q, i) => q.classList.toggle("ember", KEYS[i] === best() && kept[KEYS[i]] === null));
        tv.name.textContent = fast ? "Fast computer" : "Slow computer"; tv.about.textContent = `a loop of ${micro(fast ? 2 : SLOW, 0)}`; tv.set(p ?? HALF, p === null ? ["place ", el("b", "", null, "?")] : ["place ", el("b", "", null, num(p, 0))], p === null ? "not taught yet" : where(p));
        tell(p === null ? kept.least === null && kept.most === null ? "The game sees counts and doesn't know what they mean. Teach it." : "One corner is saved. Now the other one." : lines === 2 && !bent() ? "Two lines need the middle too. Let go of the stick and save it." : near(k, rest) ? p === HALF ? "Nobody touches the stick, and the plane flies straight." : p === TOP ? `Nobody touches the stick, and the plane is as far right as it goes.` : `Nobody touches the stick, and the plane is at ${p}. The middle is 128.` : `The count ${S.n} becomes the place ${p}.`); graph(); formula(); check(S);
    };
    hear("press", k => { if (k === "a" && controls.source.kind !== "screen") save(best()); });
    let old = null; hear("state", () => { const k = now(); if (k === old) return; old = k; remember(k); show(); }); act = { save: () => save(best()) };
    const rested = s => near(s.k, rest, 2);
    const check = tasks(steps, [
        { text: "Lean the stick into both corners. Save the least and the most count.", done: s => s.place !== null && (s.fast ? s.kept.most > 550 : s.kept.most > 108) },
        { text: "Let go. The middle should be 128. Where is the plane?", hint: `This stick is old. Its spring rests at ${rest} ${KILO}, not at 50.`, done: s => rested(s) && s.place !== null && s.place !== HALF },
        { text: "Save the middle too, and choose Two lines.", done: s => s.bent && rested(s) && s.place === HALF },
        { text: "Take the same three counts to the fast computer. What does the plane do? Mend it.", done: s => s.fast && s.changed > 0 && s.bent && s.place === HALF && s.kept.most > 550 },
        { text: "Why does a game ask for three counts and not for two?" },
    ]);
    globalThis.lab = { controls, state: S }; show();
}

/* ---- Guess: higher or lower, eight times ---- */

function guessPart({ all, tell }) {
    const fresh = () => { let p; do p = Math.floor(Math.random() * 256); while (p === HALF); return p; }, wide = v => v / 256 * 100;
    let console_ = setup.who === "console", place = setup.place === undefined ? fresh() : Math.max(0, Math.min(TOP, Math.round(+setup.place) || 0)), open = !!setup.show, asked = [];
    const S = { get place() { return place; }, get asked() { return asked; }, get low() { return asked.at(-1)?.low ?? 0; }, get high() { return asked.at(-1)?.high ?? TOP; }, get left() { return S.high - S.low + 1; }, get found() { return S.left === 1; }, get console() { return console_; }, get open() { return open; }, own: 0, theirs: 0 };
    const box = el("div", "charge-hunt", all), scale = el("div", "charge-row", box); el("span", "", scale, ""); const rule = el("div", "charge-scale", scale); el("i", "", rule); const marks = [0, 64, 128, 192, 256].map(v => { const e = el("span", "", rule, String(Math.min(v, TOP))); e.style.left = wide(v) + "%"; return [e, v]; }); el("span", "", scale, "");
    const head = el("div", "charge-row head", box); el("span", "", head, "Is it at \u2026"); el("span", "", head, "What is left"); el("span", "", head, "Answer"); const rows = Array.from({ length: 8 }, () => { const r = el("div", "charge-row free", box); return { r, ask: el("span", "", r), bar: el("div", "charge-bar", r), ans: el("div", "charge-answer", r) }; }), sum = el("div", "charge-sum", box);

    choice(el("div", "", hand), "Who asks?", [["", "You"], ["console", "The console"]], console_ ? "console" : "", v => { console_ = !!v; keep({ who: v || null }); clear(); });
    const p = el("div", "panel", hand), own = el("div", "", p), s = slider(own, "Is it at \u2026 or higher?", { min: 1, max: TOP, step: 1, value: HALF }, v => { if (!S.found) tell(`Ask: is it at ${v} or higher?`); }), line = el("div", "charge-quick three", p); line.style.gridTemplateColumns = "1fr 1fr"; const ask = button(line, "Ask", () => next(), "ember"), eight = button(line, "All eight", () => { if (S.found) clear(); while (!S.found) next(true); done(); });
    const stats = el("div", "stats", hand), a = stat(stats, "Questions", { digits: 0 }), b = stat(stats, "Places left", { digits: 0, tone: "cold" });
    const q = el("div", "panel", hand); button(el("div", "row", q), "New place", () => { place = controls.source.kind === "real" ? Math.floor((Math.max(-1, Math.min(1, controls.state.lx)) + 1) / 2 * TOP + .5) : fresh(); open = false; seen.set(false); keep({ place: null, show: null }); clear(); }, "small"); const seen = toggle(q, "Show the place", open, v => { open = v; keep({ show: v, place: v ? place : null }); show(); });
    const pick = slider(q, "The stick's place", { min: 0, max: TOP, step: 1, value: place }, v => { place = v; keep({ place: v }); clear(); }); el("p", "quiet", q, "With a real controller, New place takes the place of its left stick.");
    const steps = el("div", "", notes), panel = el("div", "panel charge-graph", notes); el("h2", "", panel, "How often a program goes around"); const g = new Chart(el("div", "", panel), { x: { min: 0, max: TOP, labels: [[0, "0"], [HALF, "128"], [TOP, "255"]], name: "Place of the stick" }, y: { min: 0, max: 120, step: 40, name: "Loops" }, label: "Loops against place. The PC of 1981 goes around 2 to 112 times, the farther right the more. The console of 1982 asks eight questions at every place." });
    g.layers = [{ kind: "fn", f: v => count(time(v / TOP * 100), SLOW), color: "ember" }, { kind: "hline", y: 8, color: "cold", wide: 3 }, { kind: "label", at: [118, 66], text: "PC, 1981", color: "ember", align: "right" }, { kind: "label", at: [TOP, 10], text: "console, 1982", color: "cold", align: "right" }];

    function clear() { asked = []; show(); tell(console_ ? "The console asks. Press Ask, and look at what is left." : "The stick stands somewhere from 0 to 255. Ask until you know where."); }
    function next(quiet) {
        if (S.found) return tell("The place is found. Press New place for another one."); const at = console_ ? hunt(place)[asked.length].ask : s.value, yes = place >= at, low = S.low, high = S.high;
        asked.push({ ask: at, yes, low: yes ? Math.max(low, at) : low, high: yes ? high : Math.min(high, at - 1), from: low, to: high }); if (console_) S.theirs++; else S.own++;
        if (!quiet) { if (S.found) done(); else { show(); tell(`${yes ? "Yes" : "No"}, it is ${yes ? "at" : "below"} ${at}${yes ? " or higher" : ""}. ${S.left} places are left.`); } }
    }
    function done() { show(); tell(`Found. The stick is at ${place}, after ${asked.length === 1 ? "one question" : `${asked.length} questions`}.`); }
    const show = () => {
        const at = asked.slice(-8); rows.forEach((o, i) => {
            const v = at[i]; o.r.classList.toggle("free", !v); o.bar.replaceChildren(); o.ans.replaceChildren(); o.ask.textContent = v ? `${v.ask} or higher?` : "";
            if (!v) return; const put = (css, lo, hi) => Object.assign(el("i", css, o.bar).style, { left: wide(lo) + "%", width: wide(hi - lo + 1) + "%" }); put("was", v.from, v.to); put("left", v.low, v.high); Object.assign(el("i", "ask", o.bar).style, { left: wide(v.ask) + "%" });
            if (console_) el("b", v.yes ? "one" : "", o.ans, String(+v.yes)); el("span", "", o.ans, v.yes ? "yes" : "no");
        });
        for (const e of box.querySelectorAll(".charge-true, .charge-flag")) e.remove(); for (const [e, v] of marks) e.style.visibility = (open || S.found) && Math.abs(v - place) / 256 * rule.clientWidth < 14 ? "hidden" : ""; if (open || S.found) { el("span", "charge-flag", rule, String(place)).style.left = wide(place + .5) + "%"; for (const r of rows) el("i", "charge-true", r.bar).style.left = wide(place + .5) + "%"; }
        sum.replaceChildren(); if (console_ && S.found) { const bits = asked.map(v => +v.yes), w = bits.map((v, i) => v ? 2 ** (7 - i) : 0).filter(Boolean); sum.append(`${bits.join(" ")} = ${w.length > 1 ? w.join(" + ") + " = " : ""}`); el("b", "", sum, String(place)); } else if (S.found) { sum.append("The stick is at "); el("b", "", sum, String(place)); } else sum.append(asked.length ? `Somewhere from ${S.low} to ${S.high}` : "");
        a.set(asked.length); b.set(S.left); own.hidden = console_; eight.hidden = !console_; ask.disabled = S.found; line.style.gridTemplateColumns = console_ ? "1fr 1fr" : "1fr"; pick.root.hidden = !open; if (pick.value !== place) pick.set(place); check(S);
    };
    hear("press", k => { if (controls.source.kind === "screen") return; if (k === "a") next(); }); act = { read: () => next() };
    const check = tasks(steps, [
        { text: "Find the hidden place. How many questions do you need?", done: s => !s.console && s.found && s.own > 1 },
        { text: "Press New place and beat your own number.", hint: "Which first question leaves the least, whatever the answer is?", done: s => !s.console && s.found && s.own > s.asked.length },
        { text: "Let the console ask. How many places are left after each question?", done: s => s.console && s.found },
        { text: "Turn on Show the place and set it to 181. Read the eight answers as a binary number.", done: s => s.console && s.found && s.place === 181 },
        { text: "How many questions would 1,024 places need?" },
    ]);
    globalThis.lab = { controls, state: S }; clear();
}

/* Keys for people who don't use a mouse. */
addEventListener("keydown", e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input[type=text], textarea, select")) return; const k = e.key.toLowerCase(), d = { arrowleft: -1, arrowright: 1 }[k];
    if (k === "r" && act.read) act.read(); else if (k === "s" && act.save) act.save(); else if (d && doing !== "guess" && !e.target.closest?.("input, button")) push(now() + d * (e.shiftKey ? 0.1 : 1)); else if (k === "home" && doing !== "guess" && !e.target.closest?.("input")) push(rest); else return; e.preventDefault();
});
go(doing, true);
