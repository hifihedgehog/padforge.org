/* The years lab: a scatter plot whose dots are controllers. Three things to do with it: count what a hand can press on three
   of them, lay a line through the dots by its two ends, and see the best line, which turns when a controller comes or goes or
   when the counting changes. */

import { Controls } from "../lib/input.js";
import { by, picture } from "../lib/museum.js";
import { Chart } from "../lib/chart.js";
import { calm } from "../lib/look.js";
import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, tasks, top, say, fmt } from "../lib/ui.js";
import { NAME, TABLES, FIRST, LAST, PLUS, TEST, COUNT, parts, things, dots, best, miss, laid, pressPart } from "./model.js";

const controls = new Controls(); top();
const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let leave = [];                                                 // what the running activity wants undone when another one starts
const hear = (what, fn) => leave.push(controls.on(what, fn));

/* What the three activities share: the table, the rule, the student's own line. A link carries all of it. */
const own = (setup.own || "").split("|").map(t => t.split("_")).filter(t => t.length === 3 && +t[1] > 1900 && +t[2] > 0).slice(0, 5).map(([name, x, y], i) => ({ id: "own" + i, name: name.slice(0, 18), x: +x, y: +y }));
const S = {
    table: setup.table === "b" ? "b" : "a", rule: { cross: setup.cross === "4" ? 4 : 1, press: setup.press !== "0" }, out: new Set((setup.out || "").split(",").filter(id => TABLES.a.includes(id))),
    plus: setup.plus === "1", own, mine: (setup.line || "").split("_").map(Number).filter(Number.isFinite), year: clamp(+setup.year || LAST, 1940, 2060), test: setup.test === "1",
};
let moved = S.mine.length === 2; if (!moved) S.mine = [13, 13];
const here = () => [...dots([...TABLES[S.table].filter(id => !S.out.has(id)), ...(S.plus ? [PLUS] : [])], S.rule), ...S.own];
const store = () => keep({ table: S.table === "b" ? "b" : null, cross: S.rule.cross === 4 ? 4 : null, press: S.rule.press ? null : "0", out: [...S.out].join(","), plus: S.plus, line: moved ? S.mine.map(v => +v.toFixed(1)).join("_") : null, year: S.year === LAST ? null : S.year, test: S.test, own: S.own.map(o => `${o.name}_${o.x}_${o.y}`).join("|") });
const name = d => NAME[d.id] || d.name, count = n => `${fmt(n, 0)} ${n === 1 ? "thing" : "things"}`, side = v => `${fmt(Math.abs(v), 1)} ${v < 0 ? "below" : "above"}`;

function build(doing) {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) { r.replaceChildren(); r.scrollTop = 0; }
    const word = el("div", "word years-word", stage), text = el("div", "", word), more = el("div", "", word); text.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["count", "Count"], ["eye", "By eye"], ["best", "Best line"]], doing, go).root.querySelector("legend").className = "vh";
    const stats = el("div", "stats", hand), panel = el("div", "panel years-panel", hand);
    return { stats, panel, steps: el("div", "", notes), table: el("div", "", notes),
        tell(big, small = "", act = null) { text.replaceChildren(); el("p", "", text, big); if (small) el("p", "quiet", text, small); more.replaceChildren(); if (act) button(more, act[0], act[1], "small"); } };
}

/* The two choices about counting. They mean the same in every activity. */
function ruleSwitches(root, then) {
    toggle(root, "A cross counts as 4", S.rule.cross === 4, on => { S.rule.cross = on ? 4 : 1; store(); then(); });
    toggle(root, "The press of a stick counts", S.rule.press, on => { S.rule.press = on; store(); then(); });
}

/* ---- the plot: a chart with a controller on every dot and, by eye, two ends to take hold of ---- */

class Field {
    constructor(root, { pick, grab } = {}) {
        const f = this.root = el("div", "years-field" + (grab ? " years-grab" : ""), root); this.dots = new Map(); this.list = []; this.picked = null; this.pick = pick;
        this.chart = new Chart(el("div", "", f), { x: { min: 1970, max: 2031, step: 10, digits: 0, name: "Year of the first sale" }, y: { min: 0, max: 25, step: 5, digits: 0, name: "Things to press or move" }, label: "A scatter plot. Each dot is a controller." });
        this.over = el("div", "years-over", f); new ResizeObserver(() => this.place()).observe(f);
        if (grab) this.#ends(grab);
    }

    /* A drag on the plot takes the nearer end of the line along, so that the line runs through the pointer. */
    #ends(grab) {
        const at = e => { const b = this.over.getBoundingClientRect(); return [this.x(e.clientX - b.left), this.y(e.clientY - b.top)]; }, middle = (FIRST + LAST) / 2; let held = null;
        this.ends = [FIRST, LAST].map((year, i) => {
            const b = el("button", "years-end" + (i ? " right" : ""), this.over); b.type = "button"; b.setAttribute("role", "slider"); b.setAttribute("aria-label", `${i ? "Right" : "Left"} end of your line, year ${year}`); b.setAttribute("aria-valuemin", 0); b.setAttribute("aria-valuemax", 25); b.setAttribute("aria-orientation", "vertical"); el("span", "", b);
            b.addEventListener("keydown", e => { const d = { ArrowUp: 0.5, ArrowRight: 0.5, ArrowDown: -0.5, ArrowLeft: -0.5, PageUp: 2, PageDown: -2 }[e.key]; if (!d) return; e.preventDefault(); grab(i, S.mine[i] + (e.shiftKey ? d / 5 : d), true); });
            return b;
        });
        this.root.addEventListener("pointerdown", e => {
            if (e.button || e.target.closest(".years-dot")) return; e.preventDefault(); const k = this.ends.indexOf(e.target.closest(".years-end")), [x, y] = at(e); held = { end: k >= 0 ? k : +(x > middle), id: e.pointerId, direct: k >= 0, off: k >= 0 ? S.mine[k] - y : 0 }; this.root.setPointerCapture(e.pointerId); this.ends[held.end].focus({ preventScroll: true }); if (k < 0) move(e);
        });
        const move = e => { let [x, y] = at(e); y += held.off; if (!held.direct) { x = held.end ? Math.max(x, middle) : Math.min(x, middle); const [p, q] = held.end ? [LAST, FIRST] : [FIRST, LAST], other = S.mine[1 - held.end]; y = other + (y - other) * (p - q) / (x - q); } grab(held.end, y); };
        this.root.addEventListener("pointermove", e => { if (held?.id === e.pointerId) move(e); });
        for (const n of ["pointerup", "pointercancel"]) this.root.addEventListener(n, e => { if (held?.id === e.pointerId) { held = null; grab(null); } });
    }

    x(px) { const f = this.chart.frame, a = this.chart.x; return a.min + (px - f.l) / f.w * (a.max - a.min); }
    y(py) { const f = this.chart.frame, a = this.chart.y; return a.max - (py - f.t) / f.h * (a.max - a.min); }

    /* list: dots with how they stand: "out" was taken away, "test" is only compared. */
    show(list, layers, axis) {
        if (axis) this.chart.axis(axis.x, axis.y); this.chart.layers = layers; this.list = list;
        for (const [id, b] of this.dots) if (!list.some(d => d.id === id)) { b.remove(); this.dots.delete(id); }
        for (const d of list) {
            let b = this.dots.get(d.id);
            if (!b) {
                const pic = by(d.id)?.pic; b = el("button", "years-dot" + (pic ? "" : " plain"), this.over); b.type = "button"; b.dataset.id = d.id; if (pic) b.append(picture(d.id, { view: "front", alt: "", sizes: "80px" })); el("span", "years-name", b, name(d));
                b.addEventListener("click", () => this.pick(d.id)); b.addEventListener("keydown", e => { if (e.key === "Delete" || e.key === "Backspace") { e.preventDefault(); this.pick(d.id, true); } }); this.dots.set(d.id, b);
            }
            b.classList.toggle("out", d.how === "out"); b.classList.toggle("test", d.how === "test"); b.classList.toggle("picked", d.id === this.picked); b.setAttribute("aria-label", `${name(d)}, ${d.x}, ${count(d.y)}${d.how === "out" ? ", taken out" : ""}`);
        }
        this.due ||= requestAnimationFrame(() => { this.due = 0; this.place(); });
    }

    place() {
        const f = this.chart.frame; if (!f) return; const { x: ax, y: ay } = this.chart, X = v => f.l + (v - ax.min) / (ax.max - ax.min) * f.w, Y = v => f.t + (ay.max - v) / (ay.max - ay.min) * f.h, size = clamp(Math.min(f.w / 13, f.h / 10.5, 4.2 * f.w / (ax.max - ax.min)), 26, 66);
        this.over.style.setProperty("--dot", size.toFixed(1) + "px");
        for (const d of this.list) {
            const same = this.list.filter(q => q.x === d.x && q.y === d.y), b = this.dots.get(d.id);       // two at one place stand side by side
            b.at = [X(d.x) + (same.indexOf(d) - (same.length - 1) / 2) * size * 0.72, Y(d.y)]; b.style.left = b.at[0] + "px"; b.style.top = b.at[1] + "px";
        }
        this.ends?.forEach((b, i) => { b.style.left = X(i ? LAST : FIRST) + "px"; b.style.top = Y(S.mine[i]) + "px"; b.firstChild.textContent = fmt(S.mine[i], 1); b.setAttribute("aria-valuenow", S.mine[i].toFixed(1)); });
        this.#names(f, size);
    }

    /* Each name goes where it covers the least: under its dot, over it, to the right or to the left. */
    #names(f, size) {
        const all = this.list.map(d => this.dots.get(d.id)), box = ([x, y], w, h) => [x - w / 2, y - h / 2, x + w / 2, y + h / 2], over = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), full = all.map(b => [b, box(b.at, size, size)]); for (const e of this.ends || []) full.push([null, box([parseFloat(e.style.left), parseFloat(e.style.top)], 40, 40)]);
        for (const b of all) {
            const [x, y] = b.at, n = b.lastChild, w = n.offsetWidth, h = n.offsetHeight, up = (size + h) / 2 + 1, out = (size + w) / 2 + 1; let side = y + up * 1.8 > f.t + f.h ? "up" : "down";
            if (b.classList.contains("plain") && !b.classList.contains("picked")) {
                const at = { down: [x, y + up], up: [x, y - up], right: [x + out, y], left: [x - out, y] }, cost = k => { const q = box(at[k], w, h); return full.reduce((s, [o, r]) => s + (o === b ? 0 : over(q, r)), 0) + 2 * (w * h - over(q, [f.l, f.t, f.l + f.w, f.t + f.h])); };
                side = Object.keys(at).reduce((a, k) => cost(k) < cost(a) - 4 ? k : a); full.push([null, box(at[side], w, h)]);
            }
            b.dataset.side = side;
        }
    }
}

/* From each dot straight up or down to the line. */
const gaps = (list, at, color = "cold") => list.map(d => ({ kind: "line", points: [[d.x, d.y], [d.x, at(d.x)]], color, wide: 1.75, alpha: 0.75 }));
const across = (at, from = 1970, to = 2031) => [[from, at(from)], [to, at(to)]];

function rows(root, take) {
    const t = new Readings(root, { title: "", file: "controllers", removable: !!take, tools: ["copy", "save"], empty: "No controller is left.", columns: [{ key: "name", name: "Controller", csv: "controller" }, { key: "x", name: "Year", csv: "year", digits: 0 }, { key: "y", name: "Things", csv: "things", digits: 0 }] });
    root.classList.add("years-rows"); let busy = false, last = [];
    t.onChange = now => { if (busy) return; const gone = last.find(r => !now.includes(r)); if (gone) take?.(gone.id); };
    return list => { busy = true; last = list.map(d => ({ id: d.id, name: name(d), x: d.x, y: d.y })); t.set(last); busy = false; t.head.textContent = `Table ${S.table.toUpperCase()}: ${list.length} controllers`; };
}

/* ---- Count: the parts of three controllers, on their pictures ---- */

const marked = Object.fromEntries(Object.keys(COUNT).map(k => [k, new Set()]));

function counting() {
    const ui = build("count"), ids = Object.keys(COUNT); let id = COUNT[setup.which] ? setup.which : "nes", spots = [], hint = false;
    const n = stat(ui.stats, "Parts marked", { digits: 0 }), all = stat(ui.stats, "Things to press", { digits: 0, tone: "live" });
    const which = choice(ui.panel, "Which controller", ids.map(k => [k, NAME[k]]), id, v => { id = v; keep({ which: v === "nes" ? null : v }); open(); });
    ruleSwitches(ui.panel, () => draw()); const help = button(ui.panel, "What is missing?", () => { hint = true; draw(); });
    const big = el("div", "years-big", stage), hidden = el("div", "years-hidden", stage);
    ui.table.classList.add("years-rows"); const table = new Readings(ui.table, { title: "Three controllers", removable: false, tools: [], columns: [{ key: "name", name: "Controller" }, { key: "year", name: "Year", digits: 0 }, { key: "n", name: "Things", digits: 0 }] });
    const list = k => [...COUNT[k].parts, ...COUNT[k].hide], done = k => marked[k].size === list(k).length, worth = p => p.n === "Cross" ? S.rule.cross : pressPart(p) && !S.rule.press ? 0 : 1, sum = k => list(k).reduce((s, p) => s + (marked[k].has(p.n) ? worth(p) : 0), 0);
    const check = tasks(ui.steps, [
        { text: "Mark every part of the NES pad that a hand can work.", hint: "Tap it on the picture. A real controller marks its own parts when you press them.", done: () => done("nes") },
        { text: "Now the Super NES. Look at its upper edge too.", done: () => done("snes") },
        { text: "Now the Xbox 360. A picture hides six of its parts.", hint: "They stand under the picture.", done: () => done("xbox360") },
        { text: "Is a cross one thing or four? Change the rule and look at the table.", done: () => ids.every(done) && S.rule.cross === 4 },
    ], { keep: true });

    const mark = (p, on = !marked[id].has(p.n)) => { marked[id][on ? "add" : "delete"](p.n); hint &&= !done(id); draw(); };
    function open() {
        const h = COUNT[id], p = by(id); big.replaceChildren(); hidden.replaceChildren(); hint = false; const box = el("div", "years-pad", big); box.style.setProperty("--wide", 960 / p.pic.front); box.append(picture(id, { view: "front", alt: `${NAME[id]} controller from the front`, sizes: "720px" }));
        spots = h.parts.map(q => { const b = el("button", "years-spot" + (q.h ? " flat" : ""), box); Object.assign(b.style, { left: q.x * 100 + "%", top: q.y * 100 + "%", width: q.w * 100 + "%" }); if (q.h) b.style.height = q.h * 100 + "%"; return [q, b]; });
        if (h.hide.length) { el("p", "quiet", hidden, "What the picture hides:"); for (const q of h.hide) spots.push([q, el("button", "years-chip", hidden, q.n)]); }
        for (const [q, b] of spots) { b.type = "button"; if (q.x !== undefined) { b.setAttribute("aria-label", q.n); b.title = q.n; } b.addEventListener("click", () => mark(q)); }
        draw();
    }
    function draw() {
        const order = [...marked[id]], left = spots.length - order.length;
        for (const [q, b] of spots) { const on = marked[id].has(q.n); b.setAttribute("aria-pressed", on); b.classList.toggle("missing", hint && !on); if (q.x !== undefined) { b.replaceChildren(); if (on) el("span", "", b, order.indexOf(q.n) + 1); } }
        n.set(order.length); all.set(sum(id)); help.disabled = !left;
        if (!order.length) ui.tell(`Tap every part of the ${NAME[id]} pad that a hand can work.`, `It was first sold in ${by(id).year}.`.replace("first sold in 1985", "sold in New York from 1985 on"));
        else if (left && hint) ui.tell(`${left} ${left === 1 ? "part is" : "parts are"} still missing.`, "Each one has a dashed ring.");
        else if (left) ui.tell(`${order.length} so far. Is that all?`, order.at(-1) === "Cross" && S.rule.cross === 1 ? "One cross is one part. It tips four ways, and by our rule it counts as 1." : order.at(-1));
        else ui.tell(`That is every part: ${count(sum(id))} to press.`, S.rule.cross === 4 ? "Here the cross counts as 4." : S.rule.press || id !== "xbox360" ? "By our rule." : "Here the press of a stick doesn't count.");
        table.set(ids.map(k => ({ name: NAME[k], year: by(k).year, n: done(k) ? things(k, S.rule) : "?" }))); check();
    }
    hear("press", k => { const q = spots.find(([p]) => [].concat(p.key).includes(k)); if (q) mark(q[0], true); });
    hear("state", s => { for (const [k, x, y] of [["lstick", s.lx, s.ly], ["rstick", s.rx, s.ry]]) if (Math.hypot(x, y) > 0.7) { const q = spots.find(([p]) => p.key === k); if (q && !marked[id].has(q[0].n)) mark(q[0], true); } });
    open();
}

/* ---- By eye: the student's own line ---- */

function eye() {
    const ui = build("eye"), a = stat(ui.stats, "Line in 1977", { digits: 1 }), b = stat(ui.stats, "Line in 2026", { digits: 1 }), off = stat(ui.stats, "Off on average", { digits: 1, tone: "live" }), touched = new Set(); let far = false;
    const set = (i, v, once) => { if (i === null) return store(); S.mine[i] = clamp(Math.round(v * 10) / 10, 0, 25); moved = true; touched.add(i); f.picked = null; if (once) store(); draw(); };
    const f = new Field(stage, { pick, grab: set });
    choice(ui.panel, "Your table", [["a", "Table A"], ["b", "Table B"]], S.table, v => { S.table = v; f.picked = null; store(); draw(); });
    const bars = [FIRST, LAST].map((y, i) => slider(ui.panel, `End in ${y}`, { min: 0, max: 25, step: 0.1, value: S.mine[i], slim: true }, v => set(i, v, true)));
    const pad = el("p", "quiet", ui.panel, "On your controller, the left stick lifts the left end and the right stick the right end."), list = rows(ui.table), bestOff = () => best(here()).off;
    const check = tasks(ui.steps, [
        { text: "Move both ends of the line. What do the thin lines show?", hint: "Drag an end, or use the sliders.", done: () => touched.size === 2 },
        { text: "Tap the controller that is farthest from your line.", done: () => far },
        { text: "Lay the line so that it runs through the middle of the dots.", hint: "The number Off on average gets smaller.", done: () => moved && miss(here(), laid(...S.mine)) < bestOff() * 1.2 },
        { text: "Write down what your line says for 1977 and for 2026." },
    ]);
    function pick(id) {
        f.picked = f.picked === id ? null : id; const d = here().find(q => q.id === id), at = laid(...S.mine), gap = q => Math.abs(q.y - at(q.x));
        if (touched.size === 2 && here().every(q => gap(q) <= gap(d) + 1e-9)) far = true; draw();
    }
    function draw() {
        const now = here(), at = laid(...S.mine), m = miss(now, at), d = now.find(q => q.id === f.picked);
        f.show(now, [...gaps(now, at), { kind: "line", points: across(at), color: "ember", wide: 4 }]);
        a.set(S.mine[0]); b.set(S.mine[1]); off.set(m); bars.forEach((q, i) => q.set(S.mine[i])); list(now);
        if (d) ui.tell(`${name(d)}, ${d.x}: ${count(d.y)}. That is ${side(d.y - at(d.x))} your line.`, by(d.id) ? "Counted: " + parts(d.id) + "." : "");
        else if (moved) ui.tell(`Your line misses a controller by ${fmt(m, 1)} on average.`, "Each thin line is one miss.");
        else ui.tell("Move the ends of the line until it runs through the middle of the dots.", "Each dot is a controller.");
        check();
    }
    // With a real controller in hand, each stick lifts its end.
    let then = 0; hear("frame", (s, now) => { const dt = Math.min(50, now - then) / 1000; then = now; if (controls.source.kind !== "real") return; for (const [i, v] of [[0, s.ly], [1, s.ry]]) if (Math.abs(v) > 0.2) { S.mine[i] = clamp(S.mine[i] + v * dt * 9, 0, 25); moved = true; touched.add(i); f.picked = null; draw(); } });
    const seen = () => { pad.hidden = !controls.sources.some(q => q.kind === "real"); }; hear("source", seen); seen(); draw();
}

/* ---- Best line: least squares, and what turns it ---- */

function bestLine() {
    const ui = build("best"), ten = stat(ui.stats, "In ten years", { tone: "live" }), then = stat(ui.stats, "For 2026", { digits: 1 }), r = stat(ui.stats, "r", { digits: 2 }), tables = new Set([S.table]), ruled = { was: JSON.stringify(S.rule), now: false }; let shown = null, run = 0, about = "trend";
    const f = new Field(stage, { pick }), change = what => { about = what; f.picked = null; store(); draw(true); };
    const two = el("table", "table years-two", ui.panel), cell = {}; { const h = el("tr", "", el("thead", "", two)); for (const t of ["The line", "Best", "Yours"]) el("th", "", h, t).scope = "col"; const body = el("tbody", "", two); for (const [k, t] of [["a", "in 1977"], ["b", "in 2026"], ["off", "off on average"], ["ten", "in ten years"]]) { const q = el("tr", "", body); el("th", "", q, t).scope = "row"; cell[k] = [el("td", "", q), el("td", "", q)]; } }
    const tab = choice(ui.panel, "Which table", [["a", "Table A"], ["b", "Table B"]], S.table, v => { S.table = v; tables.add(v); change("trend"); }); tab.root.querySelector("legend").className = "vh";
    toggle(ui.panel, "Add the Atari 5200", S.plus, on => { S.plus = on; change("trend"); }); toggle(ui.panel, "The pad of October 2026", S.test, on => { S.test = on; if (on) { S.year = LAST; year.set(LAST); } change(on ? "test" : "trend"); }); ruleSwitches(ui.panel, () => { ruled.now ||= JSON.stringify(S.rule) !== ruled.was; change("trend"); });
    const year = slider(ui.panel, "Year", { min: 1940, max: 2060, step: 1, value: S.year, digits: 0, slim: true }, v => { S.year = v; change("year"); });
    const list = rows(ui.table, id => { drop(id); change("trend"); });
    const fold = el("details", "years-fold", ui.table); el("summary", "", fold, "Add a controller of your own"); const add = el("form", "pair years-add", fold), fields = [["Your own", "name", 7], ["Year", "numeric", 4], ["Things", "numeric", 3]].map(([t, m, n]) => { const l = el("label", "", add), q = el("input", "", l); el("span", "vh", l, t); q.placeholder = t; q.size = n; q.autocomplete = "off"; if (m === "numeric") q.inputMode = m; else { q.maxLength = 18; q.className = "years-text"; } return q; }); el("button", "", add, "Add").type = "submit";
    add.addEventListener("submit", e => { e.preventDefault(); const [t, x, y] = [fields[0].value.trim().replace(/[_|]/g, " ") || "Mine", Math.round(+fields[1].value), Math.round(+fields[2].value)], ok = [x >= 1950 && x <= 2030, y >= 1 && y <= 60]; ok.forEach((v, i) => fields[i + 1].toggleAttribute("aria-invalid", !v)); if (ok.every(Boolean) && S.own.length < 5) { S.own.push({ id: "own" + Date.now(), name: t, x, y }); for (const q of fields) q.value = ""; change("trend"); } });
    const check = tasks(ui.steps, [
        { text: "Press Table B, then Table A. Who comes and goes?", hint: "The line turns with them.", done: () => tables.size === 2 },
        { text: "Switch on the pad of October 2026. How far off is the line?", done: () => S.test },
        { text: "Set the year to 1950. Would you print that?", done: () => S.year <= 1950 },
        { text: "Add the Atari 5200. Which way does the line turn?", done: () => S.plus },
        { text: "Change the counting rule. Does the line turn more or less?", done: () => ruled.now },
    ], { keep: true });

    function drop(id) { if (id === PLUS) { S.plus = false; } else if (/^own/.test(id)) S.own.splice(S.own.findIndex(o => o.id === id), 1); else S.out.add(id); }
    function pick(id, away) {
        if (S.out.has(id)) { S.out.delete(id); return change("trend"); } if (id === TEST) return change("test"); if (away) { drop(id); return change("trend"); }
        f.picked = f.picked === id ? null : id; about = f.picked ? "pick" : "trend"; draw();
    }
    /* The line turns from where it stands to its new place. */
    function turn(to) {
        cancelAnimationFrame(run); const from = shown, t0 = performance.now(); if (!from || calm()) { shown = to; return paint(); }
        const step = now => { const k = clamp((now - t0) / 600, 0, 1), e = 1 - (1 - k) ** 3, start = from.start + (to.start - from.start) * e, slope = from.slope + (to.slope - from.slope) * e; shown = k < 1 ? { start, slope, at: x => start + slope * (x - FIRST) } : to; paint(); if (k < 1) run = requestAnimationFrame(step); }; run = requestAnimationFrame(step);
    }
    function paint() {
        const now = here(), at = shown.at, y = S.year, v = at(y), lo = Math.min(1970, Math.floor((y - 3) / 10) * 10), hi = Math.max(2031, y + 5), test = { ...dots([TEST], S.rule)[0], how: "test" };
        const out = dots(TABLES[S.table].filter(id => S.out.has(id)), S.rule).map(d => ({ ...d, how: "out" })), axis = { x: { min: lo, max: hi }, y: { min: Math.min(0, Math.floor(v / 5) * 5), max: Math.max(25, Math.ceil(v / 5) * 5, ...S.own.map(o => Math.ceil(o.y / 5) * 5)) } };
        f.show([...now, ...out, ...(S.test ? [test] : [])], [...gaps(now, at), ...(moved ? [{ kind: "line", points: across(laid(...S.mine), lo, hi), color: "ember", wide: 2.5, dash: true }] : []), { kind: "line", points: across(at, lo, hi), color: "cold", wide: 4.5 },
            ...(S.test ? gaps([test], at, "ember") : []), ...(y !== LAST || about === "year" ? [{ kind: "vline", x: y, color: "ember", wide: 2, dash: [4, 6] }, { kind: "dots", points: [[y, v]], color: "ember", r: 7 }, { kind: "label", at: [y, v], text: `${y}: ${fmt(v, 1)}`, color: "ember", dy: y < 1990 ? 18 : -14, align: y < 1990 ? "left" : "right", dx: y < 1990 ? 8 : -10 }] : [])], axis);
    }
    function draw(turned) {
        const now = here(); list(now); check(); if (now.length < 3 || new Set(now.map(q => q.x)).size < 2) { ui.tell("A line needs more dots.", "Tap a gray controller to put it back."); shown = shown || best(dots(TABLES.a)); return paint(); }
        const b = best(now), v = b.at(S.year), mine = laid(...S.mine), ownOff = miss(now, mine), plus = n => (n > 0 ? "+" : "") + fmt(n, 1), d = now.find(q => q.id === f.picked), new26 = things(TEST, S.rule);
        ten.set(plus(b.slope * 10)); then.root.querySelector(".stat-name").textContent = `For ${S.year}`; then.set(v); r.set(b.r);
        cell.a[0].textContent = fmt(b.start, 1); cell.b[0].textContent = fmt(b.at(LAST), 1); cell.off[0].textContent = fmt(b.off, 1); cell.ten[0].textContent = plus(b.slope * 10);
        for (const [k, t] of [["a", fmt(S.mine[0], 1)], ["b", fmt(S.mine[1], 1)], ["off", fmt(ownOff, 1)], ["ten", plus((S.mine[1] - S.mine[0]) / 4.9)]]) cell[k][1].textContent = moved ? t : "\u2013";
        const rule = `Things = ${fmt(b.start, 1)} ${b.slope < 0 ? "\u2212" : "+"} ${fmt(Math.abs(b.slope), 3)} \u00d7 years after 1977`;
        if (d) ui.tell(`${name(d)}, ${d.x}: ${count(d.y)}. That is ${side(d.y - b.at(d.x))} the line.`, by(d.id) ? "Counted: " + parts(d.id) + "." : "", ["Take it out", () => pick(d.id, true)]);
        else if (about === "test" && S.test) ui.tell(`The pad of October 2026 has ${new26}. The line says ${fmt(b.at(LAST), 1)}, so it is ${fmt(Math.abs(b.at(LAST) - new26), 1)} too ${b.at(LAST) > new26 ? "high" : "low"}.`, "This pad is not in the table. The line doesn't know it.");
        else if (about === "year") ui.tell(`For ${S.year} the line says ${fmt(v, 1)}.`, v < 0 ? "That would be less than nothing to press." : S.year < FIRST || S.year > 2023 ? "No controller of the table is that " + (S.year < FIRST ? "old." : "new.") : "Look how far the dots near that year are from the line.");
        else if (moved && ownOff < b.off - 0.05) ui.tell(`${now.length} controllers: ${plus(b.slope * 10)} things in ten years.`, "Your line is closer on average. The best line squares each miss first, so far dots pull harder.");
        else ui.tell(`${now.length} controllers: ${plus(b.slope * 10)} things in ten years.`, rule);
        ui.table.querySelector(".years-back")?.remove(); if (S.out.size) { const q = button(ui.table, "Put all back", () => { S.out.clear(); change("trend"); }, "small years-back"); ui.table.insertBefore(q, fold); }
        if (turned) turn(b); else { cancelAnimationFrame(run); shown = b; paint(); }
    }
    hear("press", k => { const d = { left: -1, right: 1 }[k]; if (d) { S.year = clamp(S.year + d, 1940, 2060); year.set(S.year); change("year"); } });
    if (S.year !== LAST) about = "year"; else if (S.test) about = "test"; draw();
}

const DO = { count: counting, eye, best: bestLine };
function go(what) { keep({ do: what === "eye" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[DO[setup.do] ? setup.do : "eye"]();
globalThis.lab = { controls, S, here, best, say };              // so that a test, or a curious student, can look at it from the console
