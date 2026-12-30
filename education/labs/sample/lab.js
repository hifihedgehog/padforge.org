/* The sampling lab: a smooth push becomes a list of numbers. Six things to do with it: look more or less often, tap between
   two looks, keep a number with few bits, count the bytes and copy them, fool the looks with a quick wiggle, and measure how
   often this page really hears from its controller.

   Blue is always what happened. Orange is always what the computer has of it. */

import { Controls } from "../lib/input.js";
import { practiceSet } from "../lib/practice.js";
import { Pad } from "../lib/pad.js";
import { Chart, bins, summary } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { colors, calm, sharpCanvas } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, chips, slider, toggle, button, tasks, top, say, fmt, readNumber } from "../lib/ui.js";
import * as M from "./model.js";

const controls = new Controls({ practice: practiceSet() });
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), ACTIVITIES = [["rate", "Rate"], ["miss", "Taps"], ["steps", "Steps"], ["data", "Data"], ["alias", "Wiggle"], ["live", "Live"]];
let leave = [];                                                 // what the running activity wants undone when another one starts
const hear = (what, fn) => leave.push(controls.on(what, fn));

/* ---- settings: every activity has its own, and the address holds those of the running one that are not the usual ---- */

const FIRST = { rate: { push: "B", fs: 5 }, miss: { way: "own", fs: 5, tap: 40, sort: false, rule: false }, steps: { push: "A", bits: 3, rule: false }, data: { view: "room", bits: 8, n: 2, fs: 250, rule: false }, alias: { hz: 9, fs: 10, real: false }, live: { read: "4" } };
const SPAN = { fs: [1, 250], tap: [10, 200], bits: [1, 16], n: [1, 64], hz: [1, 60] }, ONE = { push: ["mine", "A", "B"], way: ["own", "run"], view: ["room", "copy"], read: ["4", "16"] };
const S = structuredClone(FIRST); let doing = FIRST[setup.do] ? setup.do : "rate";
for (const [k, d] of Object.entries(FIRST[doing])) if (k in setup) {
    const v = setup[k], [lo, hi] = k === "fs" && doing === "data" ? [1, 1000] : SPAN[k] || [];
    if (typeof d === "boolean") S[doing][k] = v === "1"; else if (typeof d === "number") { if (Number.isFinite(+v)) S[doing][k] = Math.max(lo, Math.min(hi, Math.round(+v))); } else if (ONE[k].includes(v)) S[doing][k] = v;
}
function store() { const v = { do: doing === "rate" ? null : doing }; for (const a of Object.values(FIRST)) for (const k in a) v[k] = null; for (const k in S[doing]) if (S[doing][k] !== FIRST[doing][k]) v[k] = S[doing][k]; keep(v); }

/* ---- the parts every activity has ---- */

const pad = new Pad(el("div"), controls, { sticks: ["l"], buttons: ["a", "left", "right", "up", "down"], look: setup.pad || "xbox" });
function build() {
    for (const f of leave) f(); leave = []; for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage), pick = choice(el("div", "", hand), "What to do", ACTIVITIES, doing, go).root; pick.classList.add("six"); pick.querySelector("legend").className = "vh"; hand.append(pad.root); pad.point(null);
    return { word, stats: el("div", "stats", hand), panel: el("div", "panel tight", hand), steps: el("div", "", notes), side: el("div", "", notes), tell(text, kind = "") { word.className = "word " + kind; if (word.textContent !== text) { word.textContent = text; say(text); } } };
}
const quietChoice = (root, name, options, value, fn) => { const c = choice(root, name, options, value, fn); c.root.querySelector("legend").className = "vh"; return c; };

/* A slider for looks a second. Low rates get most of the room, because that is where something changes. */
const RATES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 22, 25, 30, 35, 40, 45, 50, 60, 70, 80, 100, 125, 150, 200, 250];
function rateSlider(root, value, fn, buttons = []) {
    const b = el("div", "slider", root), id = "r" + Math.random().toString(36).slice(2, 8), l = el("label", "", b, "Looks a second"), f = el("span", "slider-field", b), t = el("input", "", f), r = el("input", "", b); let now = value;
    l.htmlFor = r.id = id; r.type = "range"; Object.assign(r, { min: 0, max: RATES.length - 1, step: 1 }); t.type = "text"; t.inputMode = "numeric"; t.autocomplete = "off"; t.setAttribute("aria-label", "Looks a second, typed");
    const near = v => RATES.reduce((m, q, i) => Math.abs(Math.log(q / v)) < Math.abs(Math.log(RATES[m] / v)) ? i : m, 0);
    const show = v => { now = v; r.value = near(v); t.value = String(v); r.style.setProperty("--at", near(v) / (RATES.length - 1)); r.setAttribute("aria-valuetext", `${v} looks a second`); for (const q of quick) q.setAttribute("aria-pressed", q.value === String(v)); }, set = v => { show(v); fn(v); }, quick = [];
    r.addEventListener("input", () => set(RATES[+r.value])); t.addEventListener("change", () => { const v = Math.round(readNumber(t.value)); if (v >= 1 && v <= 250) set(v); else show(now); });
    if (buttons.length) { const row = el("div", "row quick", root); for (const v of buttons) { const q = button(row, String(v), () => set(v), "small"); q.value = v; q.setAttribute("aria-label", `${v} looks a second`); quick.push(q); } }
    show(value); return { root: b, set, step(d) { set(RATES[Math.max(0, Math.min(RATES.length - 1, near(now) + d))]); } };
}
/* Left and right on the D-pad move the main slider. */
const arrows = s => hear("press", k => { if (k === "left") s.step(-1); if (k === "right") s.step(1); });
const stepper = (s, by = 1) => ({ step(d) { const i = s.root.querySelector("input[type=range]"); s.set(s.value + d * by); i.dispatchEvent(new Event("input")); } });

const TIME = { min: -0.04, max: M.SPAN + 0.04, step: 0.5, name: "Time", unit: "s" }, STICK = () => ({ min: -1, max: 1, step: 0.5, name: "Stick, down and up" }), ms = fs => fmt(1000 / fs, 1000 % fs ? 1 : 0), fine = v => fmt(v, Math.max(2, 1 - Math.floor(Math.log10(v))));
const curve = f => f.points ? [[0, f(0)], ...f.points.filter(p => p[0] > 0 && p[0] < M.SPAN), [M.SPAN, f(M.SPAN)]] : Array.from({ length: 501 }, (_, i) => [i * M.SPAN / 500, f(i * M.SPAN / 500)]);
let mine = null;                                                // the student's own push, for as long as the page is open
const PUSH = w => w === "A" ? M.pushA : w === "B" ? M.pushB : mine;

/* ---- Rate: how often is often enough? ---- */

function rate() {
    const s = S.rate, ui = build(), chart = new Chart(el("div", "", stage), { x: TIME, y: STICK() }), moved = new Set(), at10 = new Set(); let armed = !mine, run = null, before = [], rest = null, stop = null, found = false;
    const sn = stat(ui.stats, "Numbers", { digits: 0 }), st = stat(ui.stats, "Between looks", { unit: "ms" }), sg = stat(ui.stats, "Largest gap", { tone: "live" });
    const pick = quietChoice(ui.panel, "Which push", [["mine", "My push"], ["A", "Push A"], ["B", "Push B"]], s.push, v => { s.push = v; store(); if (v === "mine" && !mine) arm(); else { arm(false); draw(); words(); } check(); });
    const fs = rateSlider(ui.panel, s.fs, v => { s.fs = v; moved.add(v); store(); draw(); if (!run) words(); check(); }, [5, 10, 20, 50]); arrows(fs);
    button(ui.panel, "Record my push", () => arm(), "ember wide");
    ui.side.className = "panel list"; const head = el("div", "readings-head", ui.side); el("h2", "", head, "What the computer gets"); const copy = button(head, "Copy", async () => { try { await navigator.clipboard.writeText(["seconds\tstick", ...M.looks(PUSH(s.push) || M.pushA, s.fs).map(p => `${+p[0].toFixed(3)}\t${p[1].toFixed(2)}`)].join("\n")); copy.textContent = "Copied"; } catch { copy.textContent = "Not allowed here"; } setTimeout(() => { copy.textContent = "Copy"; }, 1600); }, "small"); copy.setAttribute("aria-label", "Copy the list");
    const box = el("div", "bytes numbers", ui.side), more = el("p", "quiet", ui.side), cells = Array.from({ length: 40 }, () => el("span", "", box));

    const check = tasks(ui.steps, [
        { text: "Move the slider. What happens to the dots?", done: () => moved.size > 2 },
        { text: "Push the stick up and down. It draws two seconds of your own push.", hint: "Drag the stick, or drag up and down in the picture. With a real controller, just push.", done: () => !!mine },
        { text: "Set 10 looks a second. Choose push A, then push B. Compare the two lists.", done: () => at10.size === 2 },
        { text: "Stay on push B and look more often. At which rate does its list change?", hint: "Go up one by one. The line over the picture tells you.", done: () => found },
        { text: "Which push needs more looks, a slow one or a quick one? Say why." },
    ]);

    function draw() {
        const live = run && run.length > 1, f = live ? M.drawn(run) : run ? null : PUSH(s.push), end = live ? Math.min(M.SPAN, run.at(-1)[0]) : M.SPAN, r = s.fs > 80 ? 2 : s.fs > 30 ? 3.5 : 6;
        if (!f || end <= 0) { chart.layers = []; for (const q of [sn, st, sg]) q.set(null); list([]); return; }
        const L = M.looks(f, s.fs, end), g = M.gap(f, s.fs, end), line = live ? [...f.points, [end, f(end)]] : curve(f);
        chart.layers = [
            { kind: "line", points: line, color: "cold", wide: 3.5 }, { kind: "step", points: [...L, [end, L.at(-1)[1]]], color: "ember", wide: 2.5, alpha: 0.75 }, { kind: "dots", points: L, color: "ember", r },
            ...(live ? [{ kind: "dots", points: [line.at(-1)], color: "cold", r: 8 }] : g.gap > 0.03 ? [{ kind: "line", points: [[g.t, g.stair], [g.t, g.push]], color: "text", wide: 2.5, dash: [1, 6] }, { kind: "label", at: [g.t, g.stair + (g.push - g.stair) * 0.55], text: fmt(g.gap), color: "text", dx: g.t > 1.7 ? -14 : 16, dy: 8 }] : []),
        ];
        sn.set(L.length); st.set(ms(s.fs)); sg.set(live ? null : g.gap); list(L); if (!live) { if (s.fs === 10 && s.push !== "mine") at10.add(s.push); if (s.push === "B" && s.fs >= 12 && s.fs < 14) found = true; }
        chart.label = `${{ mine: "Your push", A: "Push A", B: "Push B" }[s.push]} over two seconds with ${s.fs} looks a second. The stairs are at most ${fmt(g.gap)} away from it.`;
    }
    function list(L) {
        const a = s.push === "B" && !run ? M.looks(M.pushA, s.fs) : null; cells.forEach((q, i) => { q.hidden = i >= L.length; if (i < L.length) { q.textContent = fmt(L[i][1]); q.className = a && Math.abs(a[i][1] - L[i][1]) >= 0.005 ? "hot" : ""; } });
        more.textContent = L.length > 40 ? `and ${L.length - 40} more` : L.length ? "" : "No numbers yet."; more.hidden = !more.textContent;
    }
    function words() {
        if (!PUSH(s.push)) return; const n = s.push === "B" ? M.different(M.looks(M.pushA, s.fs), M.looks(M.pushB, s.fs)) : 0, g = fmt(M.gap(PUSH(s.push), s.fs).gap);
        ui.tell(s.push === "B" ? (n ? `${n === 1 ? "One number is" : `${n} numbers are`} different from the list of push A.` : "The list of push B is the same as the list of push A.") : `At ${s.fs} look${s.fs === 1 ? "" : "s"} a second the stairs are at most ${g} away from ${s.push === "A" ? "push A" : "your push"}.`);
    }

    /* Recording: it waits until the stick moves, and keeps the moment before. */
    function arm(on = true) { armed = on; run = null; before = []; rest = null; stop?.(); stop = on ? controls.every(4, read) : null; if (on) { s.push = "mine"; pick.set("mine"); store(); chart.layers = []; for (const q of [sn, st, sg]) q.set(null); list([]); pad.point("ls"); ui.tell("Ready. The two seconds start when the stick moves up or down."); } }
    function read({ time, lx, ly }) {
        const t = time / 1000; if (run) { run.push([t - run.t0, ly]); if (t - run.t0 >= M.SPAN) { mine = M.drawn(run); run = null; armed = false; stop?.(); stop = null; draw(); ui.tell("That was your push. The dots are all the computer gets. Move the slider."); check(); } return; }
        if (!armed) return; before.push([t, ly]); while (before[0][0] < t - 0.12) before.shift(); rest = rest === null ? ly : rest + (ly - rest) * 0.01;
        if (Math.abs(ly - rest) > 0.12) { const t0 = before[0][0]; run = before.map(p => [p[0] - t0, p[1]]); run.t0 = t0; s.push = "mine"; pick.set("mine"); store(); pad.point(null); ui.tell("Drawing your push. Two seconds."); }
        else if (Math.abs(lx) > 0.6) ui.tell("This line shows how far the stick is up or down. Push it that way.");
    }
    /* A stick that is let go jumps back within about a tenth of a second. */
    const back = () => { const v = controls.screen.ly, h = controls.screen.lx, t0 = performance.now(), id = setInterval(() => { const u = Math.min(1, (performance.now() - t0) / 90), k = (1 + Math.cos(Math.PI * u)) / 2; controls.play({ lx: h * k, ly: v * k }); if (u === 1) clearInterval(id); }, 4); leave.push(() => clearInterval(id)); };
    let finger = null; const put = e => { const b = chart.root.getBoundingClientRect(), f = chart.frame; controls.play({ lx: 0, ly: Math.max(-1, Math.min(1, 1 - 2 * (e.clientY - b.top - f.t) / f.h)) }); };
    chart.root.classList.add("draws"); chart.root.addEventListener("pointerdown", e => { e.preventDefault(); chart.root.setPointerCapture(e.pointerId); finger = e.pointerId; if (!armed && !run) arm(); put(e); }); chart.root.addEventListener("pointermove", e => { if (e.pointerId === finger) put(e); });
    for (const k of ["pointerup", "pointercancel"]) { chart.root.addEventListener(k, e => { if (e.pointerId === finger) { finger = null; back(); } }); pad.caps.l.box.addEventListener(k, back); leave.push(() => pad.caps.l.box.removeEventListener(k, back)); }

    hear("press", k => { if (k === "a") arm(); }); let due = 0; hear("frame", () => { if (run) due ||= requestAnimationFrame(() => { due = 0; if (run) draw(); }); }); leave.push(() => stop?.());
    if (s.push === "mine" && !mine) arm(); else { if (armed) { stop = controls.every(4, read); pad.point("ls"); } draw(); ui.tell("Blue is a push. The orange dots are all the computer gets of it."); }
}

/* ---- Taps: does the computer see a short press? ---- */

const rounds = new Map();                                       // how often a setting was run, so that its first hundred taps are always the same
const board = (label, draw) => { const r = el("div", "chart", stage); r.setAttribute("role", "img"); r.setAttribute("aria-label", label); return Object.assign(sharpCanvas(r, (g, w, h) => { g.textBaseline = "middle"; g.lineCap = "round"; draw(g, w, h, colors()); }), { root: r }); };
const type = (g, text, x, y, color, size = 14, align = "left", weight = 600) => { g.font = `${weight} ${size}px "Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif`; g.textAlign = align; g.fillStyle = color; g.fillText(text, x, y); };
const rule = (g, x0, y0, x1, y1, color, wide = 1.5, dash = []) => { g.strokeStyle = color; g.lineWidth = wide; g.setLineDash(dash); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); };
const bar = (g, x, y, w, h, color, alpha = 1) => { g.globalAlpha = alpha; g.fillStyle = color; g.beginPath(); g.roundRect(x, y, Math.max(1.5, w), h, Math.min(6, h / 2, w / 2)); g.fill(); g.globalAlpha = 1; };

function miss() {
    const s = S.miss, ui = build(), own = s.way === "own"; let ask;
    quietChoice(ui.panel, "Whose taps", [["own", "Your taps"], ["run", "100 taps"]], s.way, v => { s.way = v; store(); miss(); });
    const T = () => 1000 / s.fs, fs = rateSlider(ui.panel, s.fs, v => { s.fs = v; store(); changed(); }); arrows(fs); let changed;
    const table = new Readings(ui.side, { title: "Runs of 100 taps", file: "taps", max: 60, empty: "Each run of 100 taps gets a row here.", columns: [{ key: "fs", name: "looks a second", digits: 0 }, { key: "tap", name: "tap, ms", digits: 0 }, { key: "n", name: "seen", digits: 0 }] }); table.set(miss.rows || []);
    const ran = (...f) => f.every(v => table.rows.some(r => r.fs === v && r.tap === 40)), mineTaps = miss.own ||= [];
    const check = tasks(ui.steps, [
        { text: "Tap A five times, as short as you can. How many did the computer see?", hint: "A tap on the picture counts too.", done: () => mineTaps.length > 4 },
        { text: "Choose 100 taps, set 10 looks a second, and guess. Then make them.", done: () => ran(10) },
        { text: "Do the same with 5, 20 and 25.", done: () => ran(5, 20, 25) },
        { text: "Press Sort. Which taps are seen?", done: () => s.sort },
        { text: "How many will it see at 15 looks a second? Work it out, then test it.", done: () => ran(15) },
    ]); check();

    if (own) {
        const sa = stat(ui.stats, "Your taps", { digits: 0 }), ss = stat(ui.stats, "Seen", { digits: 0, tone: "live" }), sl = stat(ui.stats, "Typical tap", { digits: 0, unit: "ms" }), taps = []; let down = null, key = null;
        const look = t => Math.ceil(t / T()) * T(), numbers = () => { sa.set(mineTaps.length); ss.set(mineTaps.filter(t => t.seen).length); sl.set(mineTaps.length ? summary(mineTaps.map(t => t.b - t.a)).median : null); };
        el("p", "quiet", ui.panel, "Press A on the controller, or tap the picture."); button(ui.panel, "Start again", () => { mineTaps.length = taps.length = 0; numbers(); start(); ask(); });
        const start = () => ui.tell(`The computer looks once every ${ms(s.fs)} ms. Tap as short as you can.`);
        ask = board("Your taps over the last two seconds, and what the computer knows of them", (g, w, h, c) => {
            const p = 20, now = calm() ? (taps.at(-1)?.b ?? 0) + 500 : performance.now(), W = Math.max(1800, 5 * T()), X = t => w - p - (now - t) / W * (w - 2 * p), hh = Math.min(92, h * 0.17), y1 = h * 0.33, y2 = h * 0.8;
            const all = down === null ? taps : [...taps, { a: down, b: now, open: true }];
            type(g, "Your button", p, y1 - hh / 2 - 44, c.coldText, 16); type(g, "What the computer knows", p, y2 - hh - 30, c.emberText, 16);
            for (let t = look(now - W); t <= now; t += T()) { rule(g, X(t), y1 - hh / 2 - 22, X(t), y1 + hh / 2, c.line2, 1.5); rule(g, X(t), y2 - hh - 10, X(t), y2, c.line2, 1.5); }
            rule(g, p, y1 + hh / 2, w - p, y1 + hh / 2, c.axis, 1.5);
            for (const t of all) if (t.b > now - W) { const x = X(Math.max(t.a, now - W)), x1 = X(t.b); bar(g, x, y1 - hh / 2, x1 - x, hh, c.cold); if (!t.open) { const mid = Math.max(p + 34, Math.min(w - p - 34, (x + x1) / 2)); type(g, t.seen ? "seen" : "missed", mid, y1 + hh / 2 + 18, t.seen ? c.emberText : c.text2, 15, "center"); type(g, `${Math.round(t.b - t.a)} ms`, mid, y1 + hh / 2 + 38, c.text2, 13, "center", 500); } }
            // At every look the computer takes over whether the button is down, and keeps that until the next look.
            g.strokeStyle = c.ember; g.lineWidth = 4; g.lineJoin = "round"; g.beginPath(); let up = 0, first = true;
            for (let t = look(now - W) - T(); t <= now; t += T()) { const on = all.some(q => t >= q.a && t < q.b) ? 1 : 0, x = Math.max(p, X(t)); if (first) g.moveTo(x, y2 - on * hh); else { g.lineTo(x, y2 - up * hh); g.lineTo(x, y2 - on * hh); } up = on; first = false; } g.lineTo(w - p, y2 - up * hh); g.stroke();
            for (let t = look(now - W); t <= now; t += T()) if (all.some(q => t >= q.a && t < q.b)) { g.fillStyle = c.ember; g.beginPath(); g.arc(X(t), y1, 8, 0, 7); g.fill(); g.strokeStyle = c.field; g.lineWidth = 2.5; g.stroke(); }
        });
        const end = now => { const t = { a: down, b: Math.max(now, down + 1) }; down = key = null; t.seen = look(t.a) < t.b; taps.push(t); mineTaps.push(t); if (taps.length > 40) taps.shift(); numbers(); ui.tell(t.seen ? `A tap of ${Math.round(t.b - t.a)} ms. A look fell into it, so the computer saw it.` : `A tap of ${Math.round(t.b - t.a)} ms. No look fell into it. For the computer it never happened.`, t.seen ? "" : "bad"); check(); ask(); };
        hear("press", (k, now) => { if (!["up", "down", "left", "right"].includes(k) && down === null) { down = now; key = k; } }); hear("release", (k, now) => { if (k === key) end(now); });
        const r = ask.root, press = v => controls.play({ buttons: { a: v } }); r.classList.add("taps"); r.tabIndex = 0; r.setAttribute("role", "button"); r.addEventListener("pointerdown", e => { e.preventDefault(); r.setPointerCapture(e.pointerId); press(1); }); for (const k of ["pointerup", "pointercancel"]) r.addEventListener(k, () => press(0));
        r.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter")) { e.preventDefault(); if (!e.repeat) press(1); } }); r.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") press(0); });
        leave.push(controls.every(4, () => {})); if (!calm()) hear("frame", () => ask()); changed = () => { start(); ask(); }; pad.point("a"); numbers(); start(); return;
    }

    const sn = stat(ui.stats, "Seen", { digits: 0, tone: "live" }), sm = stat(ui.stats, "Missed", { digits: 0 }), sr = stat(ui.stats, "By the rule", { unit: "%" }); let list = [], shown = 0, began = 0;
    slider(ui.panel, "One tap", { min: 10, max: 200, step: 5, value: s.tap, digits: 0, unit: "ms", slim: true }, v => { s.tap = v; store(); changed(); });
    const row = el("div", "row tight even", ui.panel), on = new Set([s.sort && "sort", s.rule && "rule"].filter(Boolean)); button(row, "Make 100 taps", () => run(), "ember");
    chips(row, "What to show", [["sort", "Sort"], ["rule", "Rule"]], on, (k, v) => { s[k] = v; store(); numbers(); ask(); check(); if (k === "rule" && v) ui.tell(s.tap < T() ? `A tap is seen when it starts in the last ${s.tap} ms before a look.` : "A tap that is as long as the time between two looks is always seen."); });
    const numbers = () => { const p = list.slice(0, shown), n = p.filter(u => M.seen(u, s.tap, T())).length; sn.set(p.length ? n : null); sm.set(p.length ? p.length - n : null); const r = M.share(s.tap, s.fs) * 100; sr.set(s.rule ? fmt(r, Math.abs(r - Math.round(r)) < 0.05 ? 0 : 1) : null); };
    ask = board("A hundred taps between two looks", (g, w, h, c) => {
        const l = 26, r = 26, t = 48, b = 46, R = T() + Math.max(s.tap * 1.12, T() * 0.12), X = v => l + v / R * (w - l - r), H = h - t - b, line = H / 100, a = list.slice(0, shown), step = [1, 2, 5, 10, 20, 50, 100, 200, 500].find(q => R / q <= 9) || 500;
        if (s.rule && s.tap < T()) { g.globalAlpha = 0.16; g.fillStyle = c.ember; g.fillRect(X(T() - s.tap), t, X(T()) - X(T() - s.tap), H); g.globalAlpha = 1; }
        for (let v = 0; v <= R; v += step) type(g, String(v), X(v), h - b + 18, c.text2, 13, "center", 500); type(g, "Milliseconds since the last look", w - r, h - 11, c.text2, 13, "right", 500);
        for (let k = 0, m = Math.floor(R / T()); k <= m; k++) { rule(g, X(k * T()), t - 6, X(k * T()), t + H + 4, c.text, k < 2 ? 2.5 : 1.25); if (k < 2) type(g, k ? "next look" : "a look", Math.max(l, X(k * T()) - (k ? 0 : l - 6)), t - 24, c.text, 15, k ? "center" : "left"); }
        if (!a.length) { const y = t + H / 2 - 24, x = X(Math.max(0, T() - s.tap) * 0.4); bar(g, x, y, X(s.tap) - l, 48, c.cold, 0.9); type(g, `one tap, ${s.tap} ms`, x, y + 68, c.coldText, 15); return; }
        (s.sort ? [...a].sort((p, q) => p - q) : a).forEach((u, i) => { const y = M.seen(u, s.tap, T()); bar(g, X(u * T()), t + i * line + line * 0.14, X(s.tap) - l, line * 0.72, y ? c.ember : c.cold, y ? 1 : 0.55); });
        if (s.rule && s.tap < T()) { const y = t + 16, x = X(T() - s.tap / 2), q = `${s.tap} of ${ms(s.fs)} ms`; g.font = `600 15px "Segoe UI", system-ui, sans-serif`; const wide = g.measureText(q).width + 16; bar(g, x - wide / 2, y - 13, wide, 26, c.field, 0.92); type(g, q, x, y, c.text, 15, "center"); }
    });
    const invite = () => ui.tell(`One look every ${ms(s.fs)} ms, a tap of ${s.tap} ms. How many of 100 taps will it see?`), finish = () => { const n = list.filter(u => M.seen(u, s.tap, T())).length; table.add({ fs: s.fs, tap: s.tap, n }, true); miss.rows = [...table.rows]; ui.tell(`The computer saw ${n} of 100 taps.`); check(); };
    function run() { const k = `${s.fs} ${s.tap}`, n = (rounds.get(k) || 0) + 1; rounds.set(k, n); list = M.taps(setup.code || "tap", n); began = performance.now(); shown = calm() ? 100 : 0; numbers(); ask(); if (calm()) finish(); }
    hear("frame", (_, now) => { if (shown >= list.length) return; shown = Math.min(100, Math.floor((now - began) / 22)); numbers(); ask(); if (shown === 100) finish(); });
    hear("press", k => { if (k === "a") run(); }); changed = () => { list = []; shown = 0; numbers(); invite(); ask(); }; pad.point("a"); numbers(); invite();
}

/* ---- Steps: how finely does it look? ---- */

function steps() {
    const s = S.steps, ui = build(); if (s.push === "mine" && !mine) s.push = "A";
    const chart = new Chart(el("div", "", stage), { x: { ...TIME, max: 2.34, labels: [0, 0.5, 1, 1.5, 2].map(v => [v, fmt(v, 1)]) }, y: STICK(), grid: false }), codes = new Set(); let was = s.bits, more = false, still = null;
    const sv = stat(ui.stats, "Stick", { digits: 3 }), sk = stat(ui.stats, "Kept as", { digits: 3, tone: "live" }), so = stat(ui.stats, "Off by", { digits: 3 });
    quietChoice(ui.panel, "Which push", [["A", "Push A"], ["B", "Push B"], ...(mine ? [["mine", "My push"]] : [])], s.push, v => { s.push = v; store(); draw(); });
    const bits = slider(ui.panel, "Bits in a number", { min: 1, max: 16, step: 1, value: s.bits, digits: 0 }, v => { s.bits = v; if (v > was) more = true; store(); draw(); check(); }); arrows(stepper(bits));
    const info = el("p", "", ui.panel); info.className = "info"; const row = el("div", "row tight even", ui.panel); button(row, "Save", () => save(), "ember"); chips(row, "What to show", [["rule", "Rule"]], new Set(s.rule ? ["rule"] : []), (k, v) => { s.rule = v; store(); draw(); });
    const table = new Readings(ui.side, { title: "Saved readings", file: "steps", max: 60, empty: "Press A or Save, and the reading stays here.", columns: [{ key: "bits", name: "bits", digits: 0 }, { key: "v", name: "stick", digits: 3 }, { key: "k", name: "kept as", digits: 3 }, { key: "d", name: "off by", digits: 3 }] });
    const check = tasks(ui.steps, [
        { text: "Push the stick slowly up. The blue point glides. What does the orange one do?", hint: "Drag the stick. It stays where you leave it.", done: () => codes.size > 2 },
        { text: "Stop somewhere and press A. How far off is the number that is kept?", done: () => table.rows.length > 0 },
        { text: "Find a place where it is as far off as it can be.", done: () => table.rows.some(r => r.d > M.stepOf(r.bits) * 0.44) },
        { text: "Add one bit. What happens to the steps?", done: () => more },
        { text: "How many bits would you give a stick? Say why." },
    ]);
    const save = () => { const v = controls.state.ly, k = M.keepAs(v, s.bits).value; table.add({ bits: s.bits, v, k, d: Math.abs(v - k) }); check(); };
    function draw() {
        const v = controls.state.ly, q = M.keepAs(v, s.bits), n = M.values(s.bits), f = PUSH(s.push), of = s.push + s.bits;
        if (still?.of !== of) { const L = curve(f), kept = []; for (const [t, y] of f.points ? L : Array.from({ length: 1001 }, (_, i) => [i / 500, f(i / 500)])) { const k = M.keepAs(y, s.bits).value; if (!kept.length || kept.at(-1)[1] !== k) kept.push([t, k]); } kept.push([M.SPAN, kept.at(-1)[1]]);
            still = { of, layers: [...(n <= 32 ? Array.from({ length: n }, (_, i) => ({ kind: "hline", y: i / (n - 1) * 2 - 1, color: "line", wide: 1, alpha: 0.42 })) : []), { kind: "vline", x: M.SPAN + 0.04, color: "line", wide: 1, alpha: 0.5 }, { kind: "line", points: L, color: "cold", wide: 3.5 }, { kind: "step", points: kept, color: "ember", wide: 3 }] }; }
        chart.layers = [...still.layers,
            { kind: "line", points: [[2.12, v], [2.26, q.value]], color: "text", wide: 2, dash: [1, 6] }, { kind: "dots", points: [[2.12, v]], color: "cold", r: 9 }, { kind: "dots", points: [[2.26, q.value]], color: "ember", r: 9 }];
        sv.set(v); sk.set(q.value); so.set(Math.abs(v - q.value)); codes.add(q.code); info.textContent = `${s.bits} bit${s.bits > 1 ? "s make" : " makes"} ${n.toLocaleString("en-US")} values.${s.rule ? ` One step is ${fine(M.stepOf(s.bits))}, so a number is at most ${fine(M.stepOf(s.bits) / 2)} off.` : ""}`;
        ui.tell(`The stick is at ${fmt(v, 3)}. The computer keeps ${q.code.toString(2).padStart(s.bits, "0")}, which stands for ${fmt(q.value, 3)}.`); chart.label = `A push over two seconds, kept with ${s.bits} bits: ${n} values. The stick is at ${fmt(v, 3)} and is kept as ${fmt(q.value, 3)}.`;
    }
    hear("state", () => { draw(); check(); }); hear("press", k => { if (k === "a") save(); }); pad.point("ls"); draw();
}

/* ---- Data: how much room does it take, and what does a copy keep? ---- */

function data() {
    const s = S.data, ui = build();
    quietChoice(ui.panel, "What to look at", [["room", "How much"], ["copy", "Copies"]], s.view, v => { s.view = v; store(); data(); });
    const check = tasks(ui.steps, [
        { text: "This is one second of one stick, and each small square is one number. How many are there?", hint: "A stick sends two numbers at every look." },
        { text: "How many bytes is an hour of it? Work it out, then press Show the hour.", done: () => s.rule },
        { text: "Choose DualSense by USB. How many times as much is it?", done: () => s.n === 64 },
        { text: "Go to Copies and make ten. What changed in the list, and what in the traced line?", done: () => data.copies > 9 },
        { text: "Push B had a quick drop. Can a copy of the list bring it back? Say why." },
    ]); check();
    if (s.view === "copy") {
        const chart = new Chart(el("div", "", stage), { x: TIME, y: STICK() }), first = M.looks(M.pushB, 10), sc = stat(ui.stats, "Copies", { digits: 0 }), sl = stat(ui.stats, "Changed in list", { digits: 0, tone: "live" }), so = stat(ui.stats, "Line off by"); let n = 0, list = first; ui.side.remove();
        const row = el("div", "row tight", ui.panel); row.style.marginTop = "12px"; button(row, "Copy the copy", () => copy(), "ember"); button(row, "Start again", () => { n = 0; list = first; draw(); }); const q = el("p", "quiet", ui.panel, "The orange dots are the list of push B at 10 looks a second. The gray line was traced by hand, and then the tracing was traced. That part is made up."); q.style.marginTop = "10px";
        const copy = () => { if (n >= 20) return; n++; list = JSON.parse(JSON.stringify(list)); data.copies = Math.max(data.copies || 0, n); draw(); check(); };
        const draw = () => { const e = M.traced(n), off = Array.from({ length: 401 }, (_, i) => e(i / 200)).reduce((m, v) => Math.max(m, Math.abs(v)), 0), changed = list.filter((p, i) => p[1] !== first[i][1]).length; chart.layers = [{ kind: "line", points: curve(M.pushB), color: "cold", wide: 2.5, alpha: 0.6 }, { kind: "line", points: curve(t => M.pushB(t) + e(t)), color: "line", wide: 3 }, { kind: "dots", points: list, color: "ember", r: 6.5 }]; sc.set(n); sl.set(changed); so.set(off); ui.tell(n ? `Copy ${n}. In the list ${changed ? changed : "no"} number changed. The traced line is up to ${fmt(off)} off.` : "A push, twice: as a list of numbers and as a line on paper. Copy both."); chart.label = `Push B, its list after ${n} copies with ${changed} changed numbers, and a line traced ${n} times that is up to ${fmt(off)} off.`; };
        hear("press", k => { if (k === "a") copy(); }); pad.point("a"); draw(); return;
    }
    ui.stats.remove();
    const ask = board("One second of numbers", (g, w, h, c) => {
        const cell = Math.ceil(Math.sqrt(s.n)), high = Math.ceil(s.n / cell), W = w - 36, H = h - 30; let best = { k: 0 }; for (let C = 1; C <= s.fs; C++) { const R = Math.ceil(s.fs / C), k = Math.min(W / (C * (cell + 0.9)), H / (R * (high + 0.9))); if (k > best.k) best = { k, C, R }; }
        const { k, C, R } = best, x0 = (w - C * (cell + 0.9) * k) / 2, y0 = (h - R * (high + 0.9) * k) / 2, q = Math.min(26, k * 0.82); g.fillStyle = c.ember; for (let i = 0; i < s.fs; i++) for (let j = 0; j < s.n; j++) g.fillRect(x0 + ((i % C) * (cell + 0.9) + 0.45 + j % cell) * k, y0 + (Math.floor(i / C) * (high + 0.9) + 0.45 + Math.floor(j / cell)) * k, q, q);
    });
    const sums = el("div", "sums", stage), cells = ["Bits a second", "One second", "One minute", "One hour"].map(t => { const b = el("div", "", sums); el("span", "", b, t); return el("strong", "", b); });
    const what = quietChoice(ui.panel, "What is sent", [["stick", "One stick"], ["ds", "DualSense by USB"], ["own", "Your own"]], "stick", v => { if (v === "own") return; const p = v === "ds" ? [8, 64, 250] : [8, 2, 250]; sl.forEach((q, i) => q.set(p[i])); [s.bits, s.n, s.fs] = p; store(); draw(); check(); }); what.root.style.margin = "2px 0";
    const sl = [["Bits", "bits", 16], ["Numbers", "n", 64], ["Looks", "fs", 1000]].map(([t, k, max]) => slider(ui.panel, t, { min: 1, max, step: 1, value: s[k], digits: 0, slim: true }, v => { s[k] = v; store(); draw(); check(); })); const row = el("div", "row tight even", ui.panel); chips(row, "What to show", [["rule", "Show the hour"]], new Set(s.rule ? ["rule"] : []), (k, v) => { s.rule = v; store(); draw(); check(); });
    const table = new Readings(ui.side, { title: "Saved", file: "data", max: 40, empty: "Press Save to keep a row.", columns: [{ key: "bits", name: "bits", digits: 0 }, { key: "n", name: "numbers", digits: 0 }, { key: "fs", name: "looks", digits: 0 }, { key: "h", name: "an hour" }] }); button(row, "Save", () => save()); const save = () => table.add({ bits: s.bits, n: s.n, fs: s.fs, h: M.size(M.amount(s.bits, s.n, s.fs).hour) });
    function draw() { const a = M.amount(s.bits, s.n, s.fs), t = v => (Math.round(v * 10) / 10).toLocaleString("en-US"); what.set(s.bits === 8 && s.fs === 250 && s.n === 2 ? "stick" : s.bits === 8 && s.fs === 250 && s.n === 64 ? "ds" : "own"); cells[0].textContent = t(a.bits); [a.second, a.minute, a.hour].forEach((v, i) => { cells[i + 1].textContent = i && !s.rule ? "?" : M.size(v); }); ui.tell(`${s.n} number${s.n > 1 ? "s" : ""} of ${s.bits} bit${s.bits > 1 ? "s" : ""}, ${s.fs} times a second. Each small square is one number.`); ask.root.setAttribute("aria-label", `One second: ${t(s.n * s.fs)} numbers, ${t(a.second)} bytes.`); ask(); }
    hear("press", k => { if (k === "a") save(); }); draw();
}

/* ---- Wiggle: looks that are too slow see a wiggle that is not there ---- */

function alias() {
    const s = S.alias, ui = build(), chart = new Chart(el("div", "", stage), { x: { min: -0.02, max: 1.02, step: 0.2, name: "Time", unit: "s" }, y: { min: -1.15, max: 1.15, step: 1, digits: 0 } });
    const sh = stat(ui.stats, "Real, a second", { digits: 0 }), sl = stat(ui.stats, "Looks like, a second", { digits: 0, tone: "live" }); let still = false, honest = false;
    const hz = slider(ui.panel, "Wiggles a second", { min: 1, max: 60, step: 1, value: s.hz, digits: 0 }, v => { s.hz = v; store(); draw(); check(); }), fs = rateSlider(ui.panel, s.fs, v => { s.fs = v; store(); draw(); check(); }); hear("press", k => { if (k === "left" || k === "right") stepper(hz).step(k === "left" ? -1 : 1); if (k === "up" || k === "down") fs.step(k === "up" ? 1 : -1); if (k === "a") save(); });
    const row = el("div", "row tight even", ui.panel); row.style.marginTop = "6px"; button(row, "Save", () => save(), "ember"); chips(row, "What to show", [["real", "Show the real wiggle"]], new Set(s.real ? ["real"] : []), (k, v) => { s.real = v; store(); draw(); check(); });
    const table = new Readings(ui.side, { title: "Wiggles", file: "wiggles", max: 60, empty: "Press A or Save to keep a try.", columns: [{ key: "hz", name: "real", digits: 0 }, { key: "fs", name: "looks", digits: 0 }, { key: "a", name: "looks like", digits: 0 }] }), save = () => table.add({ hz: s.hz, fs: s.fs, a: M.alias(s.hz, s.fs) });
    const check = tasks(ui.steps, [
        { text: "The dots come from something that wiggles. Count the waves. How many are there in a second?" },
        { text: "Press Show the real wiggle. What did the looks miss?", done: () => s.real },
        { text: "Look more often until the dots tell the truth. How many looks does it take?", done: () => honest },
        { text: "Make a wiggle that seems to stand still.", done: () => still },
        { text: "A film is a row of pictures. Why can a wheel in it seem to turn backward?" },
    ]);
    function draw() {
        const a = M.alias(s.hz, s.fs), wave = f => Array.from({ length: 1201 }, (_, i) => [i / 1200, Math.cos(2 * Math.PI * f * i / 1200)]), dots = Array.from({ length: s.fs + 1 }, (_, k) => [k / s.fs, Math.cos(2 * Math.PI * s.hz * k / s.fs)]), says = a === 0 ? "to stand still" : a === 1 ? "to go once a second" : `to go ${a} times a second`;
        chart.layers = [...(s.real ? [{ kind: "line", points: wave(s.hz), color: "cold", wide: s.hz > 25 ? 2 : 3 }] : []), { kind: "line", points: wave(a), color: "ember", wide: 3, alpha: 0.7, dash: s.real ? [9, 8] : null }, { kind: "dots", points: dots, color: "ember", r: s.fs > 80 ? 3 : s.fs > 30 ? 4.5 : 7 }];
        sh.set(s.real ? s.hz : null); sl.set(s.real ? a : null); if (s.real && s.hz > 2) { if (a === s.hz && s.fs > 2 * s.hz) honest = true; if (a === 0) still = true; }
        ui.tell(!s.real ? "This is all the computer has. How many waves a second would you say?" : a === s.hz ? `${s.hz} a second, looked at ${s.fs} times a second. The dots tell the truth.` : `${s.hz} a second, looked at ${s.fs} times a second, seems ${says}.`); chart.label = s.real ? `A wiggle of ${s.hz} a second, looked at ${s.fs} times a second, seems ${says}.` : `Dots from ${s.fs} looks in one second. They lie on a wave that goes ${a} times a second.`;
    }
    draw();
}

/* ---- Live: how often does this page hear from its controller? ---- */

function live() {
    const s = S.live, ui = build(), chart = new Chart(el("div", "", stage), { x: { min: 0, max: 40, step: 5, name: "Time from one new reading to the next", unit: "ms" }, y: { min: 0, max: 20, step: 5, name: "How many" } }); let gaps = [], last = null, since = null, asks = [], half = false;
    const sp = stat(ui.stats, "Page looks", { digits: 0, unit: "/s" }), sn = stat(ui.stats, "New", { digits: 0, unit: "/s", tone: "live" }), sg = stat(ui.stats, "Typical gap", { digits: 1, unit: "ms" });
    quietChoice(ui.panel, "How this page looks", [["4", "Every 4 ms"], ["16", "Once a picture"]], s.read, v => { s.read = v; store(); live(); }); const q = el("p", "quiet", ui.panel, "A browser asks a controller at most 250 times a second. A page that looks once for each picture gets about 60, if the screen shows 60 pictures a second."); q.style.margin = "10px 0"; const row = el("div", "row tight", ui.panel); button(row, "Save", () => save(), "ember"); button(row, "Start again", () => { gaps = []; since = null; show(); });
    const table = new Readings(ui.side, { title: "Rates", file: "rates", max: 40, empty: "Press Save to compare controllers.", columns: [{ key: "name", name: "controller" }, { key: "p", name: "page", digits: 0 }, { key: "n", name: "new", digits: 0 }] }); table.set(live.rows || []); const rate = () => gaps.length > 20 ? 1000 * gaps.length / gaps.reduce((a, b) => a + b, 0) : null, save = () => { if (rate()) { table.add({ name: controls.state.name.replace("Controller on the screen", "on the screen"), p: asks.length, n: rate() }); live.rows = [...table.rows]; } };
    const check = tasks(ui.steps, [
        { text: "Move the stick in circles for a few seconds.", hint: "The clock stops while the stick stands still.", done: () => gaps.length > 100 },
        { text: "Compare the two rates. Does every look find something new?" },
        { text: "Let the page look once a picture. What changes?", done: () => half },
        { text: "Which is the slowest link here: the controller, the browser or the page?" },
    ]); half = s.read === "16";
    const KEYS = ["lx", "ly", "rx", "ry", "lt", "rt"], look = v => { const now = performance.now(); asks.push(now); const k = KEYS.map(q => v[q]).join() + Object.values(v.b).join(); if (last !== null && k !== last) { if (since !== null && now - since < 100) { gaps.push(now - since); if (gaps.length > 1500) gaps.shift(); } since = now; } last = k; };
    if (s.read === "4") leave.push(controls.every(4, look)); else { let id; const f = () => { id = requestAnimationFrame(f); look(controls.state); }; f(); leave.push(() => cancelAnimationFrame(id)); }
    function show() { const now = performance.now(); while (asks.length && asks[0] < now - 1000) asks.shift(); const b = bins(gaps, 0, 40, 40), m = Math.max(10, ...b.map(p => p[2])), step = [5, 10, 20, 50, 100, 200, 500].find(q => m / q <= 5) || 500; chart.axis({}, { max: Math.ceil(m * 1.05 / step) * step, step }); chart.layers = [{ kind: "bars", points: b, color: "ember" }]; const r = rate(); sp.set(asks.length); sn.set(r); sg.set(gaps.length > 20 ? summary(gaps).median : null); ui.tell(r ? `The page looks ${asks.length} times a second and finds something new ${Math.round(r)} times.` : "Move the stick in circles. How often does something new arrive?"); chart.label = `Times between two new readings, ${gaps.length} of them.`; check(); }
    const id = setInterval(show, 400); leave.push(() => clearInterval(id)); hear("press", k => { if (k === "a") save(); }); hear("source", () => { gaps = []; since = last = null; }); pad.point("ls"); show();
}

const DO = { rate, miss, steps, data, alias, live };
function go(what) { doing = what; store(); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[doing]();
globalThis.lab = { controls, model: M, settings: S, get push() { return mine; } };       // so that a test, or a curious student, can play it from the console
