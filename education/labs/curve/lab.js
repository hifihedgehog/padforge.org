/* The curve lab: between the thumb and the game stands a function, and its shape is what a player calls feel. Four things to do
   with it: shape the curve and fly with it, find a hidden curve from its points, test a design with ten rings, and read the curve
   that PadForge applies, from two controllers at once. */

import { Controls } from "../lib/input.js";
import { practiceSet, stream } from "../lib/practice.js";
import { Pad } from "../lib/pad.js";
import { Plane } from "../lib/plane.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, stat, choice, chips, toggle, slider, button, pairField, tasks, top, say, fmt } from "../lib/ui.js";
import * as M from "./model.js";
import { Field } from "./field.js";

const controls = new Controls({ practice: practiceSet() });
top(controls);
const lab = globalThis.lab = { controls, M, field: null };       // so that a test, or a curious student, can play it from the console

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), TABS = [["shape", "Shape"], ["mystery", "Mystery"], ["feel", "Ring test"], ["pair", "Pair"]];
const clip = (v, a, b) => Math.max(a, Math.min(b, v)), num = (k, v, a, b) => { const q = parseFloat(setup[k]); return Number.isFinite(q) ? clip(q, a, b) : v; }, tidy = v => String(+v.toFixed(3)), r3 = v => Math.round(v * 1000) / 1000, LETTER = i => String.fromCharCode(65 + i % 26);
const far = s => Math.min(1, Math.hypot(s.lx, s.ly)), push = x => controls.play({ lx: clip(x, -1, 1), ly: 0 });
let leave = [];                                                 // what the running activity wants undone when another one starts
const hear = (what, fn) => leave.push(controls.on(what, fn));

/* The parts every activity has: a line of words, the game, the graph, the controller, numbers, steps. game: "small" beside a large
   graph, "big" with a small one, or none. */
function build({ game = "", label = "", plane = {}, chart = null, buttons = ["a"] } = {}) {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage); word.setAttribute("aria-live", "polite");
    const duo = el("div", "duo " + (game || "alone"), stage), field = game ? new Field(el("div", "", duo), controls, { square: game === "big", label }) : null, side = game === "big" ? el("div", "side", duo) : duo;
    const p = chart ? null : new Plane(el("div", "", side), { x: [0, 1], y: [0, 1], step: 0.2, minor: 0.1, trail: 26, label: "Graph of what the game gets against the push", ...plane }), log = chart ? new Chart(el("div", "", side), chart) : null;
    choice(el("div", "", hand), "What to do", TABS, doing, go).root.querySelector("legend").className = "vh";
    const box = el("div", "", hand), pad = new Pad(box, controls, { sticks: ["l"], buttons, spring: true, look: setup.pad || "xbox" });
    Object.defineProperty(box, "clientWidth", { get: () => 900 });       // the stick takes a full push from 56 pixels of the mouse and not from 15, so it can be steered finely
    lab.field = field; const stats = el("div", "stats", hand), panel = el("div", "panel tidy", hand);
    const put = (kind, ...parts) => { word.className = "word " + kind; word.replaceChildren(...parts); };
    return { p, log, side, field, pad, stats, panel, steps: el("div", "", notes), table: el("div", "", notes),
        tell(text, kind = "") { word.setAttribute("aria-live", "polite"); const s = el("span"); s.append(...text.split(/(\S+(?: [=≤] \S+)+)/).map((t, i) => i % 2 ? el("span", "nb", null, t) : t)); put(kind, s); },
        math(rule, text = "", kind = "") { word.setAttribute("aria-live", "off"); put("math", rule, el("span", "aside " + kind, null, text)); } };
}

/* A push by the arrow keys on the graph: 0.05, with Shift 0.01. The graph's own keys would also want to go up and down. */
function arrows(p, min = 0) {
    p.root.addEventListener("keydown", e => {
        const q = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key], x = controls.screen.lx; if (!q && e.key !== "Home" && e.key !== "End") return;
        e.preventDefault(); e.stopImmediatePropagation(); push(q ? clip(r3(x + q * (e.shiftKey ? 0.01 : 0.05)), min, 1) : e.key === "End" ? 1 : 0);
    }, true);
}

/* ---- the curve on the graph ---- */

/* Where a curve jumps, the lower end is a dot and the upper end an open circle. d: the edge of the dead zone. */
function trace(f, d = 0, look = {}) {
    const jump = f(d + 1e-9), gap = jump > 0.004, pts = Array.from({ length: 161 }, (_, i) => { const x = d + (gap ? 0.013 : 0) + (1 - d - (gap ? 0.013 : 0)) * (i / 160) ** 2; return [x, f(Math.max(x, d + 1e-9))]; }), o = { color: "cold", wide: 3.5, ...look };
    if (!gap) return [{ kind: "polygon", open: true, points: [[0, 0], ...pts], ...o }];
    return [{ kind: "polygon", open: true, points: [[0, 0], [d, 0]], ...o }, { kind: "polygon", open: true, points: pts, ...o }, { kind: "dots", points: [[d, 0]], r: 6, color: o.color }, { kind: "circle", at: [d, jump], r: 0.013, color: o.color, wide: 2.5 }];
}
const mirror = l => l.flatMap(s => [s, { ...s, points: s.points?.map(q => [-q[0], -q[1]]), at: s.at?.map(v => -v), from: s.from?.map(v => -v), to: s.to?.map(v => -v) }]);
const zone = d => d ? [{ kind: "polygon", points: [[0, 0], [d, 0], [d, 1], [0, 1]], color: "line", wide: 0, fill: 0.17 }] : [];
const names = p => p.root.clientHeight < 400 ? [] : [{ kind: "label", at: [p.x[1], 0], text: "how far the thumb pushes", color: "text2", align: "right", dx: -10, dy: p.x[0] < 0 ? 40 : -15 }, { kind: "label", at: [0, p.y[1]], text: "what the game gets", color: "text2", align: "left", dx: 27, dy: -5 }];

/* The live point, with the push as a bar on one axis and what the game gets as a bar on the other. In the dead zone it is off. */
function live(p, x, y) {
    const on = y !== 0, l = p.trail.at(-1); if (l && Math.abs(l[0] - x) > 0.09) p.clear(); if (on) p.follow(x, y); else { p.clear(); p.point = null; }
    p.root.setAttribute("aria-valuenow", r3(x)); p.root.setAttribute("aria-valuetext", `push ${fmt(x)}, game ${on ? fmt(y, 3) : "0, light off"}`);
    return [{ kind: "segment", from: [0, 0], to: [x, 0], color: "text", wide: 7, alpha: 0.75 }, ...(on ? [{ kind: "segment", from: [x, 0], to: [x, y], color: "text", wide: 1.5, alpha: 0.55 }, { kind: "segment", from: [0, y], to: [x, y], color: "ember", wide: 1.5, alpha: 0.8 }, { kind: "segment", from: [0, 0], to: [0, y], color: "ember", wide: 7 }] : [])];
}
const off = x => ({ x, y: 0, r: 9, color: "line" });

/* The rule as a textbook writes it. Only numbers go in, so nobody can put a tag there. */
function ruleOf({ d, n, low = 0, top = 1, how = "stretch" }, both = false) {
    const x = "<i>x</i>", t = tidy, inside = !d || how === "cut" ? x : how === "shift" ? `${x} − ${t(d)}` : `(${x} − ${t(d)})/${t(1 - d)}`, plain = inside === x, power = n === 1 ? inside : (plain ? x : `(${inside})`) + `<sup>${t(n)}</sup>`, k = t(top - low);
    const all = (low ? t(low) + " + " : "") + (k === "1" ? power : `${k} · ` + (n === 1 && !plain ? `(${inside})` : power)), e = el("span", "rule"), head = `<i class="f">f</i>(${x}) =`;
    e.innerHTML = !d && !low ? `<span>${head} ${all}</span><span>for 0 ≤ ${x} ≤ 1</span>` : `<span>${head}</span><span class="brace" aria-hidden="true">{</span><span class="parts"><span>0</span><span>if ${d ? `0 ≤ ${x} ≤ ${t(d)}` : `${x} = 0`}</span><span>${all}</span><span>if ${t(d)} &lt; ${x} ≤ 1</span></span>`;
    if (both) el("span", "", e).innerHTML = `<i class="f">f</i>(−${x}) = −<i class="f">f</i>(${x})`;
    return e;
}

/* The fields to type a push, with a button that keeps the point. */
function typed(panel, save, go = push) { const f = pairField(panel, ["x"], go, 3); f.root.classList.add("fill"); f.root.querySelector("input").setAttribute("aria-label", "Push x"); el("span", "grow", f.root); button(f.root, "Save", save, "ember").setAttribute("aria-label", "Save this point"); return f; }

/* ---- Shape: a curve to change and to fly with ---- */

function shape() {
    const on = new Set((setup.show ?? "x").split("")), q = { d: num("d", 0, 0, 0.4), n: num("n", 1, 0.5, 5), low: num("low", 0, 0, 0.5), top: num("top", 1, 0.5, 1), how: setup.cut ? "cut" : ["shift", "cut"].includes(setup.how) ? setup.how : "stretch" };
    if (setup.both) on.add("b"); if (setup.low || setup.top) on.add("l");
    const ui = build({ game: "small", label: "The game. Hold an arrow key and the light flies, faster the longer you hold it.", buttons: ["a", "lb", "rb"] }), { p, field, panel } = ui, rand = stream("strip"), flown = [], rates = new Set();
    let a = num("a", 0.2, 0, 0.99), b = num("b", 0.3, 0.01, 1), f, still = [], news = "", kind = "", hits = 0, grab = null, calmSince = 0, stopped = false, now = [0, 0], held = null, said = false;
    const sx = stat(ui.stats, "Push x", { digits: 3 }), sy = stat(ui.stats, "Game y", { digits: 3, tone: "live" }), sr = stat(ui.stats, "Rate a to b", { digits: 3, tone: "cold" });

    const sd = slider(panel, "Dead zone d", { min: 0, max: 0.4, step: 0.01, value: q.d, slim: true }, d => set({ d })), sn = slider(panel, "Power n", { min: 0.5, max: 5, step: 0.1, value: q.n, slim: true }, n => set({ n }));
    const how = choice(panel, "After the dead zone", [["stretch", "Shift and stretch"], ["shift", "Shift"], ["cut", "Cut"]], q.how, v => set({ how: v })).root; how.querySelector("legend").className = "vh";
    chips(panel, "Show", [["x", "y = x"], ["p", "y = xⁿ"], ["f", "Rule"], ["r", "Rate"], ["l", "Limits"], ["b", "Both sides"]], on, (k, v) => { v ? on.add(k) : on.delete(k); if (k === "r" && v && held !== null) push(0); keep({ show: [...on].filter(c => c !== "b").join("") || "0", both: on.has("b") }); set({}); });
    const lo = slider(panel, "Smallest", { min: 0, max: 0.5, step: 0.05, value: q.low, slim: true }, low => set({ low })).root, hi = slider(panel, "Largest", { min: 0.5, max: 1, step: 0.05, value: q.top, slim: true }, t => set({ top: t })).root;
    const px = typed(panel, () => save(), x => hold(x, true)), ab = pairField(panel, ["a", "b"], (u, v) => move(u, v)); ab.root.classList.add("even"); ab.set(a, b);
    const table = new Readings(ui.table, { title: "Saved points", names: "letters", file: "curve-points", max: 80, empty: "Press A or Save, and the point stays here.", columns: [{ key: "x", name: "x", digits: 3 }, { key: "y", name: "y", digits: 3 }, { key: "d", name: "d" }, { key: "n", name: "n", digits: 1 }] });

    /* A push that is typed or left on the graph stays where it is. A typed one is answered in words. */
    const hold = (x, say) => { push(x); held = controls.screen.lx; if (say || said || news) { said = say; news = kind = ""; line(); } };
    const letGo = () => { if (held === null || controls.screen.lx === held && !controls.screen.ly && controls.source.kind !== "real") return; held = null; if (said) { said = false; line(); } ring(); };

    const save = () => table.add({ x: now[0], y: now[1], d: q.d, n: q.n });
    const move = (u, v) => { [u, v] = [u, v].map(w => clip(Math.round(w * 100) / 100, 0, 1)); if (u > v) [u, v] = [v, u]; if (u === v) u > 0.5 ? u -= 0.01 : v += 0.01; a = +u.toFixed(2); b = +v.toFixed(2); keep({ a, b }); set({}); };
    const check = tasks(ui.steps, [
        { text: "Fly the light into the small ring. Hold it there until it closes.", hint: "Drag the stick, or press on the field and pull. A real controller works too.", done: () => flown.some(r => r.held) },
        { text: "Set the power to 3 and fly again. What got easier, what got harder?", done: () => flown.some(r => r.held && r.n >= 2.5) },
        { text: "Set the power to 2 and push exactly halfway. What does the game get?", hint: "Type 0.5 beside x and press Go there.", done: () => q.n === 2 && Math.abs(far(controls.state) - 0.5) < 0.011 },
        { text: "Set the power to 1 and pick practice controller D at the top. The light drifts by itself. Stop it with the dead zone.", done: () => stopped },
        { text: "Guess: how many times steeper is the curve near the rim than near the center? Then turn on Rate.", hint: "Set a and b to 0.2 and 0.3, then to 0.9 and 1.", done: () => rates.size === 2 },
    ]);

    function set(part) {
        Object.assign(q, part); f = M.curve(q); keep({ d: q.d || null, n: q.n === 1 ? null : q.n, low: q.low || null, top: q.top === 1 ? null : q.top, how: q.how === "stretch" ? null : q.how, cut: null });
        const two = on.has("b"); how.hidden = !q.d; lo.hidden = hi.hidden = !on.has("l"); sr.root.hidden = ab.root.hidden = !on.has("r"); px.root.hidden = on.has("r");
        if (p.x[0] !== (two ? -1 : 0)) Object.assign(p, { x: [two ? -1 : 0, 1], y: [two ? -1 : 0, 1], step: two ? 0.5 : 0.2 });
        still = [...zone(q.d), ...(on.has("x") ? [{ kind: "segment", from: [0, 0], to: [1, 1], color: "line", dash: true, wide: 2 }] : []), ...(on.has("p") && (q.n !== 1 || !on.has("x")) ? trace(M.curve({ n: q.n }), 0, { color: "text2", dash: [2, 7], wide: 3 }) : []), ...trace(f, q.d)];
        if (two) still = mirror(still);
        if (on.has("r")) { if (a <= 0.4 && b <= 0.5 && b - a > 0.04) rates.add("near"); if (b > 0.95 && a > 0.7) rates.add("rim"); }
        p.clear(); line(); draw(); check();
    }
    const answer = () => { const y = r3(M.both(f)(held)); return `A push of ${tidy(held)} gives ${y ? fmt(y, 3) : "0"}.`.replaceAll("-", "\u2212"); };
    const line = () => { const t = said ? answer() : news; on.has("f") ? ui.math(ruleOf(q, on.has("b")), t, kind) : ui.tell(t || "Push the stick. The curve sets how fast the light flies.", kind); };

    /* The line through a and b, the step to the right and the step up, and their quotient in the free room above the curve. */
    function secant() {
        const m = M.rate(f, a, b), A = [a, f(a)], B = [b, f(b)], u = Math.max(-0.02, a - 0.12), v = Math.min(1.03, b + 0.12), high = (A[1] + B[1]) / 2 > 0.45, mid = (a + b) / 2, slim = p.root.clientWidth < 300, size = slim ? 13 : 17;
        return [{ kind: "segment", from: [u, A[1] + m * (u - a)], to: [v, A[1] + m * (v - a)], color: "text", dash: true, wide: 2 }, { kind: "polygon", open: true, points: [A, [b, A[1]], B], color: "text", wide: 3 },
            { kind: "label", at: high ? [a, (A[1] + B[1]) / 2] : [Math.max(slim ? 0.36 : 0.24, mid), Math.max(B[1], A[1], 0.05)], text: `${fmt(B[1] - A[1], 3)} / ${fmt(b - a)} = ${fmt(m, 3)}`, color: "cold", size, align: high ? "right" : "center", dx: high ? -26 : 0, dy: high ? 0 : -46 },
            ...[["a", A], ["b", B]].map(([text, at]) => ({ kind: "label", at, text, color: "text", size, dx: high ? 14 : 0, dy: high ? 9 : -19 }))];
    }
    function draw() {
        const s = controls.state, w = Math.abs(s.lx) >= Math.abs(s.ly) ? s.lx : s.ly, x = far(s) * (on.has("b") && w < 0 ? -1 : 1), y = M.both(f)(x), r = on.has("r");
        now = [r3(x), r3(y)]; const bars = live(p, x, y); p.shapes = [...still, ...(r ? secant() : bars), ...names(p)];
        p.marks = [...table.rows.map((t, i) => ({ x: t.x, y: t.y, name: LETTER(i), r: 5, color: "text2" })), ...(r ? [{ x: a, y: f(a), color: "text", r: 7 }, { x: b, y: f(b), color: "text", r: 7 }] : []), ...(y ? [] : [off(x)])];
        sx.set(x); sy.set(y || "0"); sr.set(r ? M.rate(f, a, b) : null); px.set(x);
    }

    /* Small ring, large ring, small ring: the first is near, the second at the other end. */
    function ring() { const small = hits % 2 === 0, r = small ? M.NEAR.r : M.FAR.r; field.aim(Object.assign(new M.Ring([field.ship.x, field.ship.y], { ...field.next(r, small ? 14 + 5 * rand() : 45 + 20 * rand(), rand), kind: small ? "near" : "far" }))); }
    function caught() {
        const r = field.ring; flown.push({ n: q.n, held: r.held }); if (r.held) hits++;
        news = r.held ? `${r.kind === "near" ? "Small" : "Large"} ring in ${fmt(r.time, 1)} s${r.past >= 1 ? `, ${Math.round(r.past)} too far` : ""}.` : "Ten seconds are over. Here is another ring."; kind = r.held ? "good" : ""; ring(); line(); check();
    }

    field.onSize = () => { const s = field.ship; if (!field.ring) { s.put(s.w / 2, s.h / 2); ring(); } else if (field.ring.x > s.w - field.ring.r - 2) ring(); draw(); };
    p.root.addEventListener("pointerdown", e => { const x = p.x[0] + (e.clientX - p.root.getBoundingClientRect().left - p.frame.l) / p.frame.k, u = Math.abs(x - a), v = Math.abs(x - b); grab = on.has("r") && Math.min(u, v) < 0.06 ? (u < v ? "a" : "b") : null; }, true);
    p.onMove = x => { if (grab === "a") move(Math.min(x, b - 0.01), b); else if (grab === "b") move(a, Math.max(x, a + 0.01)); else hold(on.has("b") ? x : Math.max(0, x), false); if (grab) ab.set(a, b); };
    arrows(p, 0); table.onChange = () => { draw(); check(); };
    hear("state", () => { draw(); check(); });
    hear("frame", (s, t) => {
        letGo(); field.idle = held !== null || controls.source.kind === "practice" && field.ring?.start === null && !controls.screen.lx && !controls.screen.ly;      // nobody flies, so the ring waits
        if (field.fly(t, s, f)) caught();
        if (!stopped) { if (controls.source.id !== "practice:D" || controls.screen.lx || controls.screen.ly || field.ship.v) calmSince = t; else if (t - calmSince > 1500) { stopped = true; check(); } }
    });
    hear("press", k => { if (k === "a") save(); else if (k === "lb" || k === "rb") { sn.set(k === "rb" ? Math.min(5, Math.floor(q.n + 1.001)) : Math.max(0.5, Math.ceil(q.n - 1.001))); set({ n: sn.value }); } });
    hear("source", () => { Object.assign(controls.screen, { lx: 0, ly: 0 }); calmSince = performance.now(); if (field.ring) ring(); });
    ui.pad.point("ls"); const quiet = controls.on("state", () => { ui.pad.point(); quiet(); }); set({});
}

/* ---- Mystery: a curve that nobody sees, found from its points ---- */

const kept = new Map();                                         // points and guesses of each code word, so that they are still there after a look at another view

function mystery() {
    const pick = v => { keep({ kind: v === "find" ? null : v, d: null, n: null }); go("mystery"); }, two = panel => { const c = choice(panel, "The task", [["find", "Find a curve"], ["hide", "Hide a curve"]], setup.kind === "hide" ? "hide" : "find", pick).root; c.querySelector("legend").className = "vh"; };
    if (setup.kind === "hide") return hide(two);
    const word = setup.code || "maple", m = M.mystery(word), mine = kept.get(word) || kept.set(word, { rows: [], guess: null, tries: 0, d: 0, found: false, dark: 0, lit: 1 }).get(word), log = !!setup.log;
    const ui = build(log ? { chart: { x: { min: -3, max: 0, step: 0.5, digits: 1, name: "ln u" }, y: { min: -7, max: 0, step: 1, digits: 0, name: "ln y" }, label: "Logarithm of y against the logarithm of u, the push after shift and stretch" } } : { game: "small", label: "The game. Hold an arrow key and the light flies." }), { p, field, panel } = ui;
    const sx = stat(ui.stats, "Push x", { digits: 3 }), sy = stat(ui.stats, "Game y", { digits: 3, tone: "live" }), sl = log ? stat(ui.stats, "Slope", { tone: "cold" }) : stat(ui.stats, "Light");
    two(panel);
    const f = el("form", "pair", panel), l = el("label", "plain", f); el("span", "", l, "Code word"); const code = el("input", "wordy", l); code.value = word; code.maxLength = 16; code.autocomplete = "off"; code.spellcheck = false; el("span", "grow", f); el("button", "", f, "Open").type = "submit";
    f.addEventListener("submit", e => { e.preventDefault(); keep({ code: code.value.trim().toLowerCase() || null }); go("mystery"); });
    const px = typed(panel, () => save());
    const ask = log ? null : pairField(panel, ["d", "n"], (d, n) => test(d, n)); if (ask) { ask.root.classList.add("even"); ask.root.querySelector("button").textContent = "Check"; if (mine.guess) ask.set(mine.guess.d, mine.guess.n); }
    if (log) slider(panel, "Dead zone d", { min: 0, max: 0.3, step: 0.01, value: mine.d, slim: true }, d => { mine.d = d; table.set(again(table.rows)); });
    toggle(panel, "Logarithms", log, v => { if (v && mine.guess) mine.d = clip(mine.guess.d, 0, 0.3); keep({ log: v }); go("mystery"); });
    const table = new Readings(ui.table, { title: "Points", names: "letters", file: "curve-" + word, max: 60, empty: "Press A or Save, and the point stays here.", columns: log ? [{ key: "x", name: "x", digits: 3 }, { key: "y", name: "y", digits: 4 }, { key: "lu", name: "ln u" }, { key: "ly", name: "ln y" }] : [{ key: "x", name: "x", digits: 3 }, { key: "y", name: "y", digits: 3 }, { key: "off", name: "off", csv: "y minus your curve", digits: 3 }] });
    const up = () => mine.rows.filter(r => r.y > 0), check = tasks(ui.steps, log ? [
        { text: "Save four points outside the dead zone, the first one close to its edge.", done: () => up().length > 3 && Math.min(...up().map(r => r.x)) < m.d + 0.1 },
        { text: "Move the dead zone d until the points lie on the straight line.", hint: "Every curve goes through (1, 1), so the line goes through (0, 0).", done: () => up().length > 3 && Math.abs(mine.d - m.d) < 0.011 },
        { text: "Read the slope. What does it tell you about the curve?" },
        { text: "Turn Logarithms off and check your d and n.", done: () => mine.found },
    ] : [
        { text: "Push slowly away from the center. Where does the light come on?", hint: "Type a push, press Go there, look at the light. Close in on it.", done: () => mine.dark > m.d - 0.021 && mine.lit < m.d + 0.021 },
        { text: "Save three points outside the dead zone, far apart.", done: () => { const x = up().map(r => r.x); return x.length > 2 && Math.max(...x) - Math.min(...x) > 0.25; } },
        { text: "Work out n from one of them. Type d and n and press Check.", done: () => mine.tries > 0 },
        { text: "Take another point. Does it give the same n?", done: () => mine.found },
        { text: "Predict y at x = 0.65 with your rule. Then push there.", done: () => mine.found && Math.abs(far(controls.state) - 0.65) < 0.006 },
    ]);

    const save = () => { const x = r3(far(controls.state)); table.add(work({ x, y: Math.round(m.read(x) * 1e4) / 1e4 })); };
    const work = r => { const g = mine.guess && M.curve(mine.guess), l = r.y > 0 && r.x > mine.d && r.x < 1; return { x: r.x, y: r.y, off: g ? r3(r.y - g(r.x)) : null, lu: l ? Math.log(M.rest(r.x, mine.d)) : null, ly: r.y > 0 ? Math.log(r.y) : null }; }, again = rows => rows.map(work);
    function test(d, n) {
        if (!(d >= 0 && d <= 0.4 && n >= 0.5 && n <= 5)) return ui.tell("d is from 0 to 0.40 and n from 0.5 to 5.", "bad");
        mine.guess = { d, n }; mine.tries++; mine.found = Math.abs(d - m.d) < 0.0101 && Math.abs(n - m.n) < 0.101; table.set(again(table.rows)); verdict(); check();
    }
    function verdict() {
        const g = mine.guess; if (!g) return ui.tell(m.own ? "Another team hid this curve. Which d and which n?" : `The word ${word} hides a curve. Which d and which n?`);
        if (mine.found) return ui.tell(`That is the curve. It was hidden with d = ${fmt(m.d)} and n = ${fmt(m.n, 1)}.`, "good");
        if (!table.rows.length) return ui.tell("Your curve is drawn. Save a few points, and you see how far they are from it.");
        const r = M.miss(table.rows, M.curve(g)); ui.tell(`Not yet. The points are ${fmt(r.mean, 3)} away from your curve on average, and most at x = ${fmt(r.at)}.`, "bad");
    }
    function lines() {
        const l = M.logs(mine.rows, mine.d), k = M.slope(l), miss = l.reduce((s, q) => s + Math.abs(q[1] - k * q[0]), 0) / l.length; sl.set(l.length > 1 ? k : null);
        ui.log.layers = [...(l.length > 1 ? [{ kind: "fn", f: x => k * x, color: "cold", wide: 3 }] : []), { kind: "dots", points: l, color: "text", r: 6 }, { kind: "dots", points: [[0, 0]], color: "cold", r: 5 }];
        const u = mine.d ? `u = (x − ${tidy(mine.d)})/${tidy(1 - mine.d)}` : "u = x"; ui.tell(l.length < 2 ? "Save points outside the dead zone. Their logarithms show up here." : `ln y against ln u, with ${u}. The points miss the line by ${fmt(miss)} on average.`, l.length > 2 && Math.abs(mine.d - m.d) < 0.011 ? "good" : ""); check();
    }
    function draw() {
        const s = controls.state, x = far(s), y = m.read(x); sx.set(x); sy.set(y || "0"); px.set(x); if (y) mine.lit = Math.min(mine.lit, x); else mine.dark = Math.max(mine.dark, x);
        if (log) return; const g = mine.guess; sl.set(y ? "on" : "off");
        p.shapes = [...(g ? trace(M.curve(g), g.d) : []), ...live(p, x, y), ...names(p)]; p.marks = [...table.rows.map((t, i) => ({ x: t.x, y: t.y, name: LETTER(i), color: "text" })), ...(y ? [] : [off(x)])];
    }
    table.onChange = rows => { mine.rows = rows; if (log) lines(); draw(); check(); };
    hear("state", () => { draw(); check(); }); hear("press", k => { if (k === "a") save(); }); hear("source", () => Object.assign(controls.screen, { lx: 0, ly: 0 }));
    if (!log) { field.onSize = () => { field.ship.put(field.ship.w / 2, 50); draw(); }; p.onMove = x => push(x); arrows(p); hear("frame", (s, now) => field.fly(now, s, m.read)); }
    if (mine.rows.length) table.set(again(mine.rows)); if (log) lines(); else verdict(); draw(); check();
}

/* A curve of one's own for another team: its code has four letters and says nothing about it. */
function hide(two) {
    let d = num("d", 0.15, 0.05, 0.3), n = num("n", 2, 1, 4), f, still = [], told = false; const ui = build({ game: "small", label: "The game. Hold an arrow key and the light flies." }), { p, field, panel } = ui;
    const sx = stat(ui.stats, "Push x", { digits: 3 }), sy = stat(ui.stats, "Game y", { digits: 3, tone: "live" }), sc = stat(ui.stats, "Code"); sc.root.querySelector(".stat-value").classList.add("code"); two(panel);
    slider(panel, "Dead zone d", { min: 0.05, max: 0.3, step: 0.01, value: d, slim: true }, v => { d = v; told = true; set(); }); slider(panel, "Power n", { min: 1, max: 4, step: 0.1, value: n, slim: true }, v => { n = v; told = true; set(); });
    const check = tasks(ui.steps, [{ text: "Choose a dead zone and a power. Keep them to yourself.", done: () => told }, { text: "Write the rule down. You need it to judge the other team's answer." }, { text: "Give the code to another team and take theirs. Open it under Find a curve." }]);
    ui.table.className = "panel"; el("h2", "", ui.table, "How the other team sees it"); el("p", "quiet", ui.table, "They type your code. Then they can push and read points, but the curve stays hidden until they find it. The same code always hides the same curve, on every computer.").style.marginTop = "6px";
    const set = () => { f = M.curve({ d, n }); keep({ d, n }); sc.set(M.hide(d, n)); still = [...zone(d), ...trace(f, d)]; ui.math(ruleOf({ d, n }), `Your code: ${M.hide(d, n)}`); p.clear(); draw(); check(); };
    const draw = () => { const x = far(controls.state), y = f(x); sx.set(x); sy.set(y || "0"); p.shapes = [...still, ...live(p, x, y), ...names(p)]; p.marks = y ? [] : [off(x)]; };
    field.onSize = () => { field.ship.put(field.ship.w / 2, 50); draw(); }; p.onMove = x => push(x); arrows(p); hear("state", draw); hear("frame", (s, now) => field.fly(now, s, f)); set();
}

/* ---- Ring test: ten rings with one curve, and again with another ---- */

const runs = [], formulas = [];

function feel() {
    const q = { d: num("d", 0.1, 0, 0.4), n: num("n", 2, 0.5, 5), low: num("low", 0, 0, 0.5), top: num("top", 1, 0.5, 1) }; let which = ["rule", "own"].includes(setup.curve) ? setup.curve : "none", text = setup.f || "", f, name, run = null, calmSince = 0, words = "";
    const ui = build({ game: "big", label: "The field. Hold an arrow key and the light flies, faster the longer you hold it. Enter starts the test.", plane: { step: 0.5 }, buttons: ["a"] }), { p, field, panel } = ui, times = new Chart(el("div", "", ui.side), { x: { min: 0.5, max: 4.5, step: 1, digits: 0, name: "Run", labels: [] }, y: { min: 0, max: 3, step: 1, digits: 0, name: "Seconds for a ring" }, label: "Seconds for each ring in each run" });
    const sr = stat(ui.stats, "Ring"), st = stat(ui.stats, "Time", { digits: 1, unit: "s" }), sp = stat(ui.stats, "Too far", { digits: 0 });
    const c = choice(panel, "The curve", [["none", "y = x"], ["rule", "Rule"], ["own", "Formula"]], which, v => { which = v; keep({ curve: v === "none" ? null : v }); set(); }).root; c.querySelector("legend").className = "vh";
    const set1 = (k, l, min, max, step) => slider(panel, l, { min, max, step, value: q[k], slim: true }, v => { q[k] = v; keep({ d: q.d, n: q.n, low: q.low || null, top: q.top === 1 ? null : q.top }); set(); }).root;
    const rows = [set1("d", "Dead zone d", 0, 0.4, 0.01), set1("n", "Power n", 0.5, 5, 0.1), set1("low", "Smallest", 0, 0.5, 0.05), set1("top", "Largest", 0.5, 1, 0.05)];
    const own = el("form", "pair", panel), ol = el("label", "plain grow", own); el("span", "", ol, "f(x) ="); const of = el("input", "wide", ol); of.value = text; of.placeholder = "0.4x + 0.6x^3"; of.maxLength = 160; of.spellcheck = false; of.autocomplete = "off"; const use = el("button", "", own, "Use it"); use.type = "submit"; el("span", "quiet grow", own, "Two parts: 0 if x <= 0.1, else x^2"); own.addEventListener("submit", e => { e.preventDefault(); text = of.value; keep({ f: text }); set(); });
    // What stands in the field flies only after Use it, and the button says so.
    of.addEventListener("input", () => { const open = of.value.trim() !== text.trim(); use.classList.toggle("ember", open); if (open && !run) ui.tell("Press Use it. Until then the old curve flies on."); });
    // Every formula in use keeps its number, so that a team can go back and forth between two designs.
    const used = el("div", "pair", panel); used.setAttribute("role", "group"); used.setAttribute("aria-label", "Formulas you used");
    const list = () => { used.replaceChildren(); used.hidden = which !== "own" || formulas.length < 2; formulas.slice(-6).forEach(t => { const b = button(used, `${formulas.indexOf(t) + 1}`, () => { of.value = text = t; keep({ f: t }); set(); }); b.title = t; b.setAttribute("aria-label", `Formula ${formulas.indexOf(t) + 1}: ${t}`); b.setAttribute("aria-pressed", String(t === name)); }); };
    const row = el("div", "pair even", panel), go1 = button(row, "Start", () => run ? stop("Stopped. Press Start for a new run.") : start(), "ember"), pl = el("label", "plain", row); el("span", "", pl, "Player"); const who = el("input", "", pl); who.value = setup.player || "1"; who.maxLength = 8; who.addEventListener("change", () => keep({ player: who.value.trim() || null }));
    const table = new Readings(ui.table, { title: "Runs", names: i => i + 1, file: "ring-test", max: 60, empty: "Every run of ten rings gets a line here.", columns: [{ key: "name", name: "curve" }, { key: "near", name: "small s", digits: 2 }, { key: "nearPast", name: "too far", digits: 1 }, { key: "far", name: "large s", digits: 2 }, { key: "farPast", name: "too far", digits: 1 }] }); ui.table.classList.add("dense");
    /* The file has a line for every ring, because a mean alone hides how much the ten differ. */
    table.lines = sep => { const quote = v => { const t = String(v ?? ""); return sep === "," && /[",\n]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t; }; return [["run", "player", "curve", "ring", "kind", "distance", "radius", "seconds", "too far", "held"], ...table.rows.flatMap((r, i) => r.rings.map((g, j) => [i + 1, r.player, r.full, j + 1, g.kind === "near" ? "small" : "large", tidy(g.d), g.r, g.time.toFixed(3), g.past.toFixed(2), g.held ? 1 : 0]))].map(l => l.map(quote).join(sep)).join("\n"); };
    const kinds = () => new Set(table.rows.map(r => r.full)).size, check = tasks(ui.steps, [
        { text: "Fly around with y = x. Then press Start and catch ten rings.", hint: "Let go after each ring. The clock runs from your push until you are in the ring to stay.", done: () => table.rows.length > 0 },
        { text: "Set a curve of your own under Rule or Formula. Catch ten rings again.", done: () => kinds() > 1 },
        { text: "Compare the runs. Which rings got faster, the small or the large ones?" },
        { text: "One run says little. Take turns, and fly three runs with each curve.", done: () => table.rows.length > 5 && kinds() > 1 },
        { text: "Save the table. What would you change in your curve, and why?" },
    ]);

    const SAY = { hole: n => `At x = ${fmt(n.x)} it gives no number, so the game gets 0.`, rest: n => `At x = 0 it gives ${fmt(n.y, 3)}, so the light drifts with nobody pushing.`, high: n => `It goes up to ${fmt(n.y)}. The game gets 1 at most.`, low: () => "It goes below 0. The game gets 0 there.", rim: n => `At the rim it gives ${fmt(n.y)}, so the light never reaches full speed.`, falls: () => "It falls somewhere: a farther push is slower there." };
    function set() {
        if (run) stop("The curve changed. Press Start for a new run.", true);
        rows.forEach(r => { r.hidden = which !== "rule"; }); own.hidden = which !== "own"; words = ""; let d = 0, wrong = "";
        if (which === "none") { f = x => x; name = "y = x"; }
        else if (which === "rule") { f = M.curve(q); d = q.d; name = `d ${tidy(q.d)}, n ${tidy(q.n)}${q.low || q.top < 1 ? `, ${tidy(q.low)} to ${tidy(q.top)}` : ""}`; }
        else { try { const g = M.check(M.formula(text || of.placeholder)); f = g.f; name = text || of.placeholder; words = g.notes.slice(0, 2).map(n => SAY[n.kind](n)).join(" "); } catch (e) { if (!(e instanceof M.Slip)) throw e; wrong = e.message; f = x => x; name = "y = x"; } } go1.disabled = !!wrong; use.classList.remove("ember"); if (which === "own" && !wrong && text) number(name); list();
        still = [...zone(d), { kind: "segment", from: [0, 0], to: [1, 1], color: "line", dash: true, wide: 2 }, ...(which === "none" ? [{ kind: "segment", from: [0, 0], to: [1, 1], color: "cold", wide: 3 }] : which === "rule" ? trace(f, d, { wide: 3 }) : pieces(f))];
        ui.tell(wrong || words || (which !== "own" ? "Fly around first. Then press Start." : text ? `Formula ${number(name)} is set. Fly with it, then press Start.` : "An example flies now. Type your formula and press Use it."), wrong || words ? "bad" : ""); p.clear(); draw();
    }
    let still = [];
    const pieces = f => { const out = [[]]; for (let i = 0; i <= 200; i++) { const at = [i / 200, f(i / 200)], l = out.at(-1).at(-1); if (l && Math.abs(at[1] - l[1]) > 0.1) out.push([]); out.at(-1).push(at); } return out.map(points => ({ kind: "polygon", open: true, points, color: "cold", wide: 3 })); };
    const draw = () => { const x = far(controls.state), y = f(x); p.shapes = [...still, ...live(p, x, y)]; p.marks = y ? [] : [{ ...off(x), r: 7 }]; };

    function number(t) { if (!formulas.includes(t)) formulas.push(t); return formulas.indexOf(t) + 1; }
    function start() { run = { list: M.course(`${setup.code || "sky"} ${table.rows.length + 1}`), at: -1, got: [], since: performance.now(), name: which === "own" ? `formula ${number(name)}` : name, full: name }; const [x, y] = run.list[0].from; field.ship.put(x, y); field.tail = []; field.aim(null); go1.textContent = "Stop"; calmSince = 0; sr.set("0 of 10"); st.set(null); sp.set(null); ui.tell("Let go of the stick. The first ring comes at once."); field.root.focus({ preventScroll: true }); }
    function stop(text, quiet) { run = null; field.aim(null); go1.textContent = "Start"; sr.set(null); if (!quiet) ui.tell(text); }
    function ring() { run.at++; const g = run.list[run.at]; field.aim(new M.Ring([field.ship.x, field.ship.y], g)); sr.set(`${run.at + 1} of 10`); ui.tell(g.kind === "near" ? "A small ring, close by." : "A large ring, far away."); }
    const mean = (l, k) => l.length ? l.reduce((s, r) => s + r[k], 0) / l.length : null;
    function over() {
        const { got, name, full } = run, small = got.filter(r => r.kind === "near"), large = got.filter(r => r.kind === "far"), lost = got.filter(r => !r.held).length; run = null; go1.textContent = "Start"; field.aim(null); sr.set("10 of 10");
        table.add({ name, full, player: who.value.trim() || "1", rings: got, near: mean(small, "time"), nearPast: mean(small, "past"), far: mean(large, "time"), farPast: mean(large, "past") }, true);
        ui.tell(`Small rings: ${fmt(mean(small, "time"))} s on average. Large rings: ${fmt(mean(large, "time"))} s.${lost ? ` ${lost} not held in ten seconds.` : ""}`, "good"); check();
    }
    function chart() {
        const l = table.rows, n = Math.max(4, l.length), hi = Math.max(3, Math.ceil(Math.max(0, ...l.flatMap(r => r.rings.map(g => g.time))))), dots = kind => l.flatMap((r, i) => r.rings.filter(g => g.kind === kind).map(g => [i + 1 + (kind === "near" ? -0.14 : 0.14), g.time])), means = (k, d) => l.map((r, i) => ({ kind: "line", points: [[i + 1 + d - 0.13, r[k]], [i + 1 + d + 0.13, r[k]]], color: k === "near" ? "ember" : "cold", wide: 3.5 }));
        times.axis({ max: n + 0.5, labels: Array.from({ length: n }, (_, i) => [i + 1, String(i + 1)]) }, { max: hi, step: hi > 6 ? 2 : 1 }); times.layers = [{ kind: "dots", points: dots("near"), color: "ember", r: 3.5, alpha: 0.6 }, { kind: "dots", points: dots("far"), color: "cold", r: 3.5, open: true, wide: 1.75, alpha: 0.8 }, ...means("near", -0.14), ...means("far", 0.14)];
    }

    hear("state", draw); hear("press", k => { if (k === "a" && !run) start(); }); field.root.addEventListener("keydown", e => { if (e.key === "Enter" && !run) { e.preventDefault(); start(); } });
    hear("frame", (s, now) => {
        const done = field.fly(now, s, f); if (!run) return; const g = field.ring;
        if (g && !g.done) { if (g.start !== null) { st.set(now / 1000 - g.start); sp.set(Math.max(0, g.past)); } return; }
        if (done) { run.got.push({ kind: g.kind, d: g.d, r: g.r, time: g.time, past: Math.max(0, g.past), held: g.held }); st.set(g.time); sp.set(Math.max(0, g.past)); run.since = now; calmSince = 0; if (run.got.length === 10) return over(); ui.tell("Let go."); }
        if (field.ship.v || far(s) > 0.12) calmSince = 0; else calmSince ||= now;       // the next ring waits for a thumb at rest, but not for a stick that never rests
        if (calmSince && now - calmSince > 250 || now - run.since > 1600) ring();
    });
    table.onChange = l => { runs.splice(0, runs.length, ...l); chart(); check(); }; p.onMove = x => push(x); arrows(p); if (runs.length) table.set([...runs]); else chart(); set(); check();
}

/* ---- Pair: a real controller and PadForge's own, seen at the same time ---- */

function pair() {
    let one = setup.one || "", two = setup.two || "", example = !!setup.example, d = num("d", 0, 0, 0.4), n = num("n", 1, 0.5, 5), before = null, seen = new Map(), late = 0;
    const ui = build({ plane: { x: [-1, 1], y: [-1, 1], step: 0.5, minor: 0.1, label: "Graph of the second controller against the first" } }), { p, panel } = ui, model = M.both(M.padforge(0.15, "Smooth"));
    const sx = stat(ui.stats, "Thumb x", { digits: 3 }), sy = stat(ui.stats, "Game y", { digits: 3, tone: "live" }), sm = stat(ui.stats, "Points", { digits: 0 });
    const pick = (t, k) => { const l = el("label", "pick", panel); el("span", "", l, t); const s = el("select", "", l); s.addEventListener("change", () => { k === "one" ? one = s.value : two = s.value; keep({ one, two }); fresh(); }); return s; }, s1 = pick("Your thumb", "one"), s2 = pick("The game", "two");
    const row = el("div", "row tight", panel); button(row, "Swap", () => { [one, two] = [two, one]; keep({ one, two }); fill(); fresh(); }); button(row, "Clear", () => fresh()); button(row, "Save", () => save(), "ember").setAttribute("aria-label", "Save this point");
    const guess = [slider(panel, "Dead zone d", { min: 0, max: 0.4, step: 0.01, value: d, slim: true }, v => { d = v; keep({ d }); draw(); }), slider(panel, "Power n", { min: 0.5, max: 5, step: 0.1, value: n, slim: true }, v => { n = v; keep({ n }); draw(); })];
    const ex = toggle(panel, "Show an example", example, v => { example = v; keep({ example: v }); fresh(); });
    const table = new Readings(ui.table, { title: "Points", names: "letters", file: "padforge-curve", max: 80, empty: "Press A or Save, and the point stays here.", columns: [{ key: "x", name: "thumb x", csv: "thumb x", digits: 3 }, { key: "y", name: "game y", csv: "game y", digits: 3 }] });
    const check = tasks(ui.steps, [
        { text: "Press a button on your own controller. Then choose the two in the lists.", hint: "PadForge's controller moves together with yours. If the graph lies on its side, press Swap.", done: () => example || (one && two) },
        { text: "Push the stick slowly from side to side until the whole curve is there.", done: () => { const x = [...seen.keys()].map(Number); return Math.min(...x) < -90 && Math.max(...x) > 90; } },
        { text: "In PadForge, open Sticks & Triggers and change Deadzone or Sensitivity. Press Clear and draw the curve again." },
        { text: "Save four points. Set d and n until the blue curve comes close.", done: () => table.rows.length > 3 },
        { text: "Is PadForge's curve a power curve? Say which points tell you." },
    ]);

    const real = () => controls.sources.filter(s => s.kind === "real");
    function fill() { const l = real(); if (!l.some(s => s.id === one)) one = l[0]?.id || ""; if (!l.some(s => s.id === two) || two === one) two = l.find(s => s.id !== one)?.id || ""; for (const [s, v] of [[s1, one], [s2, two]]) { s.replaceChildren(); if (!l.length) el("option", "", s, "No controller yet").value = ""; for (const q of l) el("option", "", s, q.label || q.name).value = q.id; s.value = v; } }
    function line() {
        const k = real().length;
        ui.tell(example ? "An example, worked out by this page: the stick on the screen, and PadForge's preset Smooth with a Deadzone of 15%." : k > 1 ? "Push the first controller slowly. Each point is what the game gets for one push." : `This needs two controllers at once, yours and PadForge's. The browser sees ${k ? "one" : "none"} so far. Press a button.`);
    }
    function fresh() { seen = new Map(); before = null; p.clear(); line(); draw(); check(); }
    const save = () => { if (before) table.add({ x: r3(before[0]), y: r3(before[1]) }); };
    function draw() {
        const f = M.both(M.curve({ d, n })); p.shapes = [{ kind: "segment", from: [-1, -1], to: [1, 1], color: "line", dash: true, wide: 2 }, { kind: "dots", points: [...seen.values()], r: 3.5, color: "text" }, ...(d || n !== 1 ? mirror(trace(f, d, { wide: 2.5 })) : [])];
        p.marks = table.rows.map((t, i) => ({ x: t.x, y: t.y, name: LETTER(i), color: "text" })); sm.set(seen.size); if (before) { p.point = before; sx.set(before[0]); sy.set(before[1]); } else { p.point = null; sx.set(null); sy.set(null); }
    }
    hear("frame", s => {
        const a = example ? { lx: s.lx } : controls.read(one), b = example ? { lx: model(s.lx) } : controls.read(two); if (!a || !b || one === two && !example) return;
        const x = a.lx, y = b.lx; if (before && before[0] === x && before[1] === y) { late = 0; return; }
        /* PadForge's controller moves a few milliseconds after the thumb. A point counts only when the push is slow, so that both belong together. */
        const slow = before && Math.abs(x - before[0]) < 0.012; late = slow ? late + 1 : 0; before = [x, y]; if (late > 2 || example) seen.set(Math.round(x * 100), [x, y]); draw(); check();
    });
    hear("source", () => { fill(); line(); }); hear("press", k => { if (k === "a") save(); }); table.onChange = () => { draw(); check(); };
    p.onMove = x => { if (example) push(x); }; arrows(p, -1); fill(); fresh();
}

const DO = { shape, mystery, feel, pair };
let doing = DO[setup.do] ? setup.do : "shape";
function go(what) {
    if (what !== doing) for (const k of ["d", "n", "low", "top", "how", "cut", "both", "show", "a", "b"]) keep({ [k]: null });
    doing = what; keep({ do: what === "shape" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true });
}
DO[doing]();
