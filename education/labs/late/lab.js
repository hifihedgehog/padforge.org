/* The late lab: a program asks to be woken every millisecond, and it comes late every time. Four things to do with it: find the
   line of a loop that loses time, look at four recorded runs, see what a wake-up waits for, and look at a class's own runs. */

import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, stat, choice, slider, button, tasks, top, say, fmt } from "../lib/ui.js";
import { calm, colors, sharpCanvas } from "../lib/look.js";
import * as M from "./model.js";

top(null);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), us = v => Math.round(v).toLocaleString("en-US"), FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif';
let leave = [];

/* The parts every activity has. */
function build(what) {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const line = el("div", "word", stage); line.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["loop", "Loop"], ["runs", "Runs"], ["why", "Why"], ["yours", "Your runs"]], what, go).root.querySelector("legend").className = "vh";
    return { body: el("div", "body", stage), steps: el("div", "", notes), table: el("div", "", notes), tell(text, kind = "") { line.className = "word " + kind; const p = el("span"); for (const t of text.split(/([\d.,]+ (?:\u00b5s|ms|seconds|times|waits|wake-ups))/)) if (/^[\d.,]+ \S+$/.test(t)) el("span", "nb", p, t); else p.append(t); line.replaceChildren(p); } };
}

/* A painter's hands: text, a line, a box, all in the page's own colors. */
function pen(g, size) {
    const c = colors(); g.textBaseline = "middle"; g.lineJoin = "round";
    return {
        c, text(t, x, y, col = c.text2, al = "left", b = 500, s = size) { g.font = `${b} ${s}px ${FONT}`; g.textAlign = al; g.fillStyle = col; g.fillText(t, x, y); },
        wide(t, b = 500, s = size) { g.font = `${b} ${s}px ${FONT}`; return g.measureText(t).width; },
        line(x0, y0, x1, y1, col = c.line, w = 1, dash = []) { g.beginPath(); g.setLineDash(dash); g.moveTo(x0, y0); g.lineTo(x1, y1); g.lineWidth = w; g.strokeStyle = col; g.stroke(); g.setLineDash([]); },
        box(x, y, w, h, col, alpha = 1, r = 0) { g.globalAlpha = alpha; g.fillStyle = col; if (r) { g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); } else g.fillRect(x, y, w, h); g.globalAlpha = 1; },
        dot(x, y, r, col, ring = c.field) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = col; g.fill(); if (ring) { g.lineWidth = 2; g.strokeStyle = ring; g.stroke(); } },
    };
}
const ink = () => getComputedStyle(document.documentElement).getPropertyValue("--ember-ink").trim();

/* ---- Loop: one line of it loses time ---- */

function looping() {
    const ui = build("loop"), ran = []; let line = M.LINES.find(l => l.id === setup.line) || M.LINES[0], now = null, at = 1, frame = 0; leave.push(() => cancelAnimationFrame(frame));
    const code = el("pre", "code", ui.body), first = el("div", "first", ui.body), ask = sharpCanvas(first, strip); first.setAttribute("role", "img"); code.tabIndex = 0; code.setAttribute("aria-label", "The loop");
    const chart = new Chart(el("div", "", ui.body), { x: { min: 0, max: 10450, name: "Wake-ups", labels: [0, 2000, 4000, 6000, 8000, 10000].map(v => [v, us(v)]) }, y: { min: 0, max: 14, labels: [[0, "0"], [5, "5"], [10, "10"]], name: "Seconds since the start" }, label: "" });

    const pick = choice(el("div", "panel lines", hand), "The line in question", M.LINES.map(l => [l.id, l.code]), line.id, v => { line = M.LINES.find(l => l.id === v); now = null; keep({ line: v === "nap" ? null : v }); show(); }), row = el("div", "row", pick.root.parentNode);
    button(row, "Run it", run, "ember");
    const stats = el("div", "stats", hand), st = stat(stats, "10,000 took", { digits: 3, unit: "s", tone: "live" }), se = stat(stats, "Late each time", { digits: 0, unit: "\u00b5s", tone: "cold" });
    el("p", "panel quiet key", hand, "\u00b5s is a microsecond, a millionth of a second. A STEP is 1,000 of them. Late each time is the middle one of all 10,000.");
    const check = tasks(ui.steps, [
        { text: "Run the loop as it is. How long do 10,000 wake-ups take?", hint: "Then multiply what it is late each time by 10,000.", done: () => ran.includes("nap") },
        { text: "Choose the line with which they take 10 seconds, and run it.", done: () => ran.includes("plan") },
        { text: "What will the third line do? Say it, then run it.", done: () => ran.includes("same") },
        { text: "The good loop is still late each time. Why does that no longer add up?" },
    ], { keep: true });
    const table = new Readings(ui.table, { title: "Your runs", file: "loop", removable: false, empty: "Each run gets a line here.", columns: [{ key: "l", name: "line" }, { key: "t", name: "took", csv: "took in s", digits: 3 }, { key: "e", name: "late", csv: "late each time in microseconds" }] });

    function show() {
        code.replaceChildren(); const put = t => code.append(t); put("due = start;\nfor (i = 0; i < 10000; i++) {\n    "); el("mark", "", code, line.code); put("\n    sleep_until(due);\n    late[i] = now() - due;\n}");
        st.set(now ? now.took : null); se.set(now?.each ?? null); chart.layers = lines(); ask(); ui.tell(now ? told() : "The loop asks to be woken every millisecond, 10,000 times. How long will that take?", now && line.id === "plan" ? "good" : "");
        first.setAttribute("aria-label", now ? `The first 12 milliseconds: wake-ups after ${now.first.slice(0, 3).map(v => fmt(v / 1000, 2)).join(", ")} milliseconds and so on.` : "The first 12 milliseconds, with a line for each wake-up that the plan has."); chart.label = now ? `After 10,000 wake-ups ${fmt(now.took, 3)} seconds have passed. The plan has 10.` : "The plan: 10,000 wake-ups in 10 seconds";
    }
    const told = () => line.id === "nap" ? `10,000 wake-ups took ${fmt(now.took, 3)} seconds. It lost ${fmt(now.took - 10, 1)} seconds.` : line.id === "plan" ? `10,000 wake-ups took ${fmt(now.took, 3)} seconds, as the plan has it.` : `It slept once. After that it never had to wait, and all of it took ${fmt(now.took, 3)} seconds.`;
    const lines = () => [{ kind: "line", points: [[0, 0], [10000, 10]], color: "cold", wide: 2, dash: true }, { kind: "label", at: [5000, 5], text: "the plan", color: "cold", align: "left", dx: 12, dy: 28 }, ...(now ? [{ kind: "line", points: [[0, 0], ...now.behind.map((b, k) => [(k + 1) * 100, (b + (k + 1) * 100) / 1000]).slice(0, Math.round(at * 100))], color: "ember", wide: 3.5 }] : []), ...(now && at >= 1 ? [{ kind: "label", at: [10000, now.took], text: `${fmt(now.took, 3)} s`, color: "ember", align: "right", dy: line.id === "same" ? -8 : -9 }] : [])];

    /* The real run takes ten seconds. The picture of it takes one and a half. */
    function run() {
        cancelAnimationFrame(frame); now = M.loop(line.id); const t0 = performance.now(), done = () => { at = 1; if (!ran.includes(line.id)) { ran.push(line.id); table.add({ l: line.code.slice(6, -1), t: now.took, e: now.each === null ? "none" : `${now.each} \u00b5s` }, true); } show(); say(told()); check(); };
        if (calm()) { done(); return; }
        const tick = () => { at = Math.min(1, (performance.now() - t0) / 1500); if (at >= 1) { done(); return; } chart.layers = lines(); ask(); frame = requestAnimationFrame(tick); }; ui.tell("It runs."); tick();
    }

    /* The first 12 milliseconds: where a wake-up was planned and where it came. */
    function strip(g, w, h) {
        const wide = w > 560, size = w > 900 ? 18 : wide ? 14 : 12, p = pen(g, size), c = p.c, L = 16, R = 16, END = 12000, X = t => L + t / END * (w - L - R), y = h * .56, r = wide ? 7 : 5; const slept = now && line.id === "same" && at >= 1; p.text(slept ? `The first 12 milliseconds: one every ${Math.round(M.ROUND)} microseconds` : wide ? "The first 12 milliseconds, with a line where the plan has a wake-up" : "The first 12 milliseconds", L, size * .9, slept ? c.emberText : c.text, "left", 600);
        for (let k = 0; k <= 12; k++) { p.line(X(k * 1000), y - h * .2, X(k * 1000), y + h * .2, k ? c.cold : c.axis, k ? 2 : 1.5); if (k) p.text(String(k), X(k * 1000), y + h * .2 + size * .8, c.text2, "center"); }
        p.line(X(0), y, X(END), y, c.axis, 1.5);
        if (!now) return; const upTo = at * END * 1.02, list = now.first.filter(t => t <= Math.min(END, upTo));
        if (line.id === "same") { if (list.length) p.box(X(list[0]) - r, y - r, X(list.at(-1)) - X(list[0]) + 2 * r, 2 * r, c.ember, 1, r); return; }
        for (const t of list) p.dot(X(t), y, r, c.ember);
    }
    globalThis.lab.loop = { get line() { return line.id; }, get took() { return at >= 1 ? now?.took ?? null : null; }, get ran() { return [...ran]; }, set(v) { pick.set(v); } }; show();
}

/* ---- Runs: 10,000 wake-ups, four times ---- */

/* The limit goes up to here, and the picture a little further. */
const TOP = 100000;
const SAID = { idle: "An idle computer, an ordinary program", "idle-rt": "An idle computer, real-time priority", busy: "A busy computer, an ordinary program", "busy-rt": "A busy computer, real-time priority" };

function running() {
    const ui = build("runs"), seen = new Set(), did = new Set(); let run = M.runOf(setup.busy === "1", setup.rt === "1"), limit = Math.max(10, Math.min(TOP, +setup.limit || 1000)), view = setup.view === "worst" ? "worst" : "all", list, sums, frame = null;
    const box = el("div", "cloud", ui.body), ask = sharpCanvas(box, (g, w, h) => view === "all" ? cloud(g, w, h) : worst(g, w, h)); box.setAttribute("role", "img");
    const both = el("div", "panel pair-of", hand); choice(both, "The computer", [["0", "Idle"], ["1", "Busy"]], run.busy ? "1" : "0", v => { run = M.runOf(v === "1", run.rt); keep({ busy: run.busy }); load(); }); choice(both, "The program", [["0", "Ordinary"], ["1", "Real-time"]], run.rt ? "1" : "0", v => { run = M.runOf(run.busy, v === "1"); keep({ rt: run.rt }); load(); });
    const stats = el("div", "stats four", hand), sm = stat(stats, "The middle one", { digits: 0, unit: "\u00b5s", tone: "cold" }), sw = stat(stats, "The worst one", { digits: 0, unit: "\u00b5s" }), s9 = stat(stats, "99.9% are within", { digits: 0, unit: "\u00b5s" }), so = stat(stats, "Over the limit", { digits: 0, tone: "live" });
    const panel = el("div", "panel", hand), sl = slider(panel, "The limit", { min: 10, max: TOP, step: 10, value: limit, digits: 0, unit: "\u00b5s", log: true }, v => { limit = v; keep({ limit: v === 1000 ? null : v }); show(); });
    const look = button(el("div", "row", hand), "", () => { view = view === "all" ? "worst" : "all"; keep({ view: view === "worst" ? view : null }); show(); });
    const check = tasks(ui.steps, [
        { text: "Look at all four runs. Which one has the best middle?", done: () => seen.size === 4 },
        { text: "Set the limit to 800 \u00b5s. Which runs never pass it?", hint: "That is about what PadForge has left of a millisecond after its own work.", done: () => did.has("800") },
        { text: "Look at the worst wake-up of the busy, ordinary run.", done: () => did.has("worst") },
        { text: "Did your program wait once for a long time, or often for a short one?" },
        { text: "What did real-time priority change, the middle, the tail or both?" },
    ], { keep: true });
    const table = new Readings(ui.table, { title: "In numbers", file: "late", removable: false, tools: ["copy", "save"], columns: [{ key: "k", name: "\u00b5s", csv: "microseconds" }, ...M.RUNS.map(r => ({ key: r.id, name: r.id }))] });

    function load() { list = M.late(run.id); sums = M.summary(list); seen.add(run.id); show(); }
    function show() {
        const n = M.over(list, limit), d = M.waits(list, limit).length, { rows, behind, away } = M.pile(list); sm.set(us(sums.middle)); s9.set(us(sums.most)); sw.set(us(sums.worst)); so.set(us(n)); look.textContent = view === "all" ? "Look at the worst one" : "Back to all 10,000";
        ui.tell(view === "worst" ? away.length > 1 && behind ? `The program lost the processor ${us(away.length)} times in a row, for about ${fmt(away.reduce((a, b) => a + b) / away.length / 1000, 1)} ms each. ${us(behind)} wake-ups came late.` : behind ? `The program lost the processor once, for ${fmt(away[0] / 1000, 1)} ms. ${us(behind)} wake-ups came late.` : `The worst one came ${us(sums.worst)} \u00b5s late. The next one was on time again.` : `${SAID[run.id]}: ${n ? `${us(n)} of 10,000 wake-ups ${n === 1 ? "is" : "are"} over ${us(limit)} \u00b5s${d > 1 && d < n ? `, from ${us(d)} waits` : n > 1 && d === 1 ? ", from one wait" : ""}.` : `none of the 10,000 wake-ups is over ${us(limit)} \u00b5s.`}`);
        box.setAttribute("aria-label", view === "worst" ? `How many wake-ups the plan and the program have done, over ${fmt(rows.at(-1).ran / 1000, 0)} milliseconds. The worst one comes ${us(sums.worst)} microseconds after it was due.` : `10,000 wake-ups. The middle one is ${us(sums.middle)} microseconds late, the worst one ${us(sums.worst)}. ${us(n)} are over ${us(limit)}.`);
        const all = M.RUNS.map(r => [r.id, M.summary(M.late(r.id)), M.over(M.late(r.id), limit)]), line = (k, f) => ({ k, ...Object.fromEntries(all.map(([id, s, o]) => [id, us(f(s, o))])) }); table.set([line("middle", s => s.middle), line("99.9%", s => s.most), line("worst", s => s.worst), line("over", (s, o) => o)]);
        for (const q of table.root.querySelectorAll("tr")) [...q.children].forEach((e, i) => e.classList.toggle("at", i > 0 && M.RUNS[i - 1].id === run.id));
        if (Math.abs(limit - 800) <= 30) did.add("800"); if (view === "worst" && run.id === "busy") did.add("worst"); check(); ask();
    }

    /* All of them, in the order in which they came, and beside them how many fall into each class. Up is later, and each line up
       doubles the lateness. */
    function cloud(g, w, h) {
        const wide = w > 560, size = w > 900 ? 18 : wide ? 14 : 11.5, p = pen(g, size), c = p.c, L = p.wide("100,000") + 18, head = size * 2.3, foot = size * 2.4, gap = wide ? 26 : 12, right = (w - L) * (wide ? .36 : .42), W = w - L - right - gap, H = h - head - foot, UP = 15, Y = v => head + H - Math.log2(Math.max(4.3, Math.min(130000, v)) / 4) / UP * H, X = i => L + i / M.N * W, B = L + W + gap, room = right - p.wide("9,999", 600) - 18; frame = { head, H, UP };
        [...M.EDGES, 32768, 65536].forEach((e, k) => { p.line(L, Y(e), L + W, Y(e)); if (k < M.EDGES.length) p.line(B, Y(e), B + room, Y(e)); p.text(us(e), L - 9, Y(e), c.text2, "right"); });
        p.text(wide ? "Late by (\u00b5s)" : "\u00b5s late", 6, size * .95, c.text, "left", 600); p.text(wide ? "Every dot is a wake-up" : "Each dot is one", L + W, size * .95, c.text, "right", 600); p.text("How many", B, size * .95, c.text, "left", 600);
        const s = wide ? 2.2 : 1.8; g.fillStyle = c.cold; g.globalAlpha = .6; list.forEach((v, i) => { if (v <= limit) g.fillRect(X(i) - s / 2, Y(v) - s / 2, s, s); }); g.globalAlpha = 1; g.fillStyle = c.ember; const big = s * 1.6; list.forEach((v, i) => { if (v > limit) g.fillRect(X(i) - big / 2, Y(v) - big / 2, big, big); });
        const counts = M.classes(list), high = Math.max(...counts), step = H / UP; counts.forEach((n, k) => { if (!n) return; const lo = k ? M.EDGES[k - 1] : 0, hi = M.EDGES[k] ?? Infinity, o = lo > limit ? n : hi <= limit ? 0 : list.filter(v => v > limit && v >= lo && v < hi).length, tall = (k === M.EDGES.length ? UP - k : 1) * step, y = head + H - k * step - tall + 2, x = Math.max(2, n / high * room), xo = o ? Math.max(o === n ? x : 2, o / high * room) : 0; p.box(B, y, x, tall - 4, c.cold, .85); if (o) p.box(B + x - xo, y, xo, tall - 4, c.ember); p.text(us(n), B + x + 7, y + tall / 2 - 2, o === n ? c.emberText : c.text, "left", 600); });
        p.line(L, head + H, L + W, head + H, c.axis, 1.5); p.line(L, head, L, head + H, c.axis, 1.5); p.line(B, head, B, head + H, c.axis, 1.5);
        for (let t = 0; t <= 10; t += wide ? 2 : 5) p.text(`${t} s`, X(t * 1000), head + H + size * .95, c.text2, t ? t === 10 ? "right" : "center" : "left");
        const y = Y(limit), t = us(limit); p.line(L, y, L + W, y, c.ember, 2, [7, 6]); p.line(B, y, B + room, y, c.ember, 2, [7, 6]); p.box(2, y - size * .85, L - 7, size * 1.7, c.ember, 1, 6); p.text(t, L - 11, y + .5, ink(), "right", 700);
    }

    /* The stretch around the worst one: how many wake-ups the plan has done by then, and how many the program. The way from
       one line to the other, from left to right, is how late a wake-up came. */
    function worst(g, w, h) {
        const wide = w > 560, { rows } = M.pile(list), n = rows.length, size = w > 900 ? 18 : wide ? 14 : 12, p = pen(g, size), c = p.c, L = p.wide("120") + 18, head = size * 2.5, foot = size * 3.4, end = rows.at(-1).ran, W = w - L - 14, H = h - head - foot, X = t => L + t / end * W, Y = k => head + H - k / n * H;
        const step = [1, 2, 5, 10, 20, 50].find(v => n / v <= (wide ? 13 : 7)) || 100, bad = rows.find(q => q.worst), k = rows.indexOf(bad);
        for (let v = 0; v <= Math.max(n, end / 1000); v += step) { if (v <= n) { p.line(L, Y(v), L + W, Y(v)); p.text(String(v), L - 9, Y(v), c.text2, "right"); } if (v * 1000 <= end) { p.line(X(v * 1000), head, X(v * 1000), head + H); p.text(String(v), X(v * 1000), head + H + size * .95, c.text2, "center"); } }
        p.line(L, head + H, L + W, head + H, c.axis, 1.5); p.line(L, head, L, head + H, c.axis, 1.5); p.text("Wake-ups done", 6, size, c.text, "left", 600); p.text("milliseconds", L + W / 2, head + H + size * 2.4, c.text2, "center");
        g.beginPath(); rows.forEach((q, i) => g[i ? "lineTo" : "moveTo"](X(q.due), Y(i + 1))); g.lineWidth = wide ? 2.5 : 2; g.strokeStyle = c.cold; g.stroke();
        g.beginPath(); g.moveTo(X(0), Y(0)); rows.forEach((q, i) => { g.lineTo(X(q.ran), Y(i)); g.lineTo(X(q.ran), Y(i + 1)); }); g.lineWidth = wide ? 3 : 2.5; g.strokeStyle = c.ember; g.stroke();
        const y = Y(k + 1), a = X(bad.due), b = X(bad.ran); p.line(a, y, b, y, c.text, 2.5); for (const x of [a, b]) p.line(x, y - 6, x, y + 6, c.text, 2.5); const how = `${us(bad.late)} \u00b5s late`, room = b + 16 + p.wide(how, 700, size * 1.1) < w; p.text(how, room ? b + 10 : (a + b) / 2, room ? y + size * .9 : y - size, c.text, room ? "left" : "center", 700, size * 1.1);
        const m = Math.round(n * .84), t = rows.findIndex(q => q.ran > end * .45); p.text("the plan", X(rows[m].due) - 12, Y(m + 1) - size * .4, c.coldText, "right", 700, size * 1.1); p.text("the program", X(rows[t].ran) + 14, Y(t) + size * .6, c.emberText, "left", 700, size * 1.1);
    }

    // The limit follows the mouse. A finger scrolls the page, and it has the slider.
    let id = null; const put = e => { const b = box.getBoundingClientRect(), v = 4 * 2 ** ((frame.head + frame.H - (e.clientY - b.top)) / frame.H * frame.UP), r = v < 1000 ? 10 : v < 10000 ? 50 : 100; limit = Math.max(10, Math.min(TOP, Math.round(v / r) * r)); sl.set(limit); keep({ limit: limit === 1000 ? null : limit }); show(); };
    box.addEventListener("pointerdown", e => { if (e.pointerType === "touch" || view !== "all") return; e.preventDefault(); id = e.pointerId; box.setPointerCapture(id); put(e); }); box.addEventListener("pointermove", e => { if (e.pointerId === id) put(e); }); for (const k of ["pointerup", "pointercancel"]) box.addEventListener(k, () => { id = null; });
    globalThis.lab.runs = { get run() { return run.id; }, get limit() { return limit; }, get over() { return M.over(list, limit); }, get view() { return view; } }; load();
}

/* ---- Why: 40 milliseconds of one processor ---- */

function why() {
    const ui = build("why"), did = new Set(); let state = { busy: setup.others !== "none", rt: setup.rt === "1" }, all = setup.every === "1", due = Math.max(0, Math.min(39.9, +setup.due || 3)) * 1000, now, marks;
    const box = el("div", "one", ui.body), ask = sharpCanvas(box, paint); box.setAttribute("role", "img");
    const panel = el("div", "panel pair-of", hand); choice(panel, "Other programs", [["1", "Four busy ones"], ["0", "None"]], state.busy ? "1" : "0", v => { state.busy = v === "1"; keep({ others: state.busy ? null : "none" }); show(); }); choice(panel, "Your program", [["0", "Ordinary"], ["1", "Real-time"]], state.rt ? "1" : "0", v => { state.rt = v === "1"; keep({ rt: state.rt }); show(); });
    const card = el("div", "parts", hand), part = (name, kind) => { const r = el("div", "parts-row " + kind, card); el("span", "", r, name); const v = el("b", "", r); return { root: r, set(x) { v.textContent = `${us(x)} \u00b5s`; r.classList.toggle("none", !x); } }; }, ps = part("The timer may take its time", "slack"), pt = part("Another program has its turn", "turn"), pw = part("The change to your program", "start"), sum = part("Late by", "sum");
    const time = el("div", "panel", hand), sl = slider(time, "The time to wake up", { min: 0, max: 39.9, step: 0.1, value: due / 1000, digits: 1, unit: "ms" }, v => { due = v * 1000; keep({ due: v === 3 ? null : v }); show(); }), how = choice(time, "How often", [["0", "Once"], ["1", "Every millisecond"]], all ? "1" : "0", v => { all = v === "1"; keep({ every: all }); show(); }); how.root.querySelector("legend").className = "vh"; how.root.style.marginTop = "8px";
    const check = tasks(ui.steps, [
        { text: "Move the time to wake up. Where does your program wait longest?", hint: "Drag in the picture, or use the slider.", done: () => did.has("long") },
        { text: "Wake it every millisecond. How many wake-ups does the longest wait spoil?", done: () => did.has("every") },
        { text: "Give your program real-time priority. What is left of the wait?", done: () => did.has("rt") },
        { text: "Take the other programs away. Why is it a little earlier now?", done: () => did.has("alone") },
        { text: "Which part can no priority take away?" },
    ], { keep: true });
    el("p", "panel quiet key", ui.table, "Forty made-up milliseconds. A turn is 4 ms long here. In some turns the running program is still owed time and keeps the processor, in the others yours goes first.");

    function show() {
        now = M.wake(due, state); marks = M.every(state); const n = marks.filter(q => q.late > 1000).length; ps.set(now.slack); pt.set(now.turn); pw.set(now.start); sum.set(now.late); card.classList.toggle("off", all); time.classList.toggle("all", all);
        ui.tell(all ? n ? `40 wake-ups. Two waits make ${n} of them more than 1,000 \u00b5s late.` : `40 wake-ups, and none of them is late by more than ${us(Math.max(...marks.map(q => q.late)))} \u00b5s.` : now.turn ? `Due at ${fmt(due / 1000, 1)} ms. Program ${M.WHO[Math.floor(due / M.TURN)]} keeps the processor, and yours waits ${fmt(now.turn / 1000, 1)} ms for its turn.` : state.rt ? `Due at ${fmt(due / 1000, 1)} ms. It runs ${us(now.late)} \u00b5s later${state.busy ? ", whoever has the processor" : ", since nobody has to leave"}.` : `Due at ${fmt(due / 1000, 1)} ms. It runs ${us(now.late)} \u00b5s later.`);
        box.setAttribute("aria-label", all ? `40 wake-ups, one every millisecond. ${n} are late by more than a millisecond.` : `A wake-up that is due at ${fmt(due / 1000, 1)} milliseconds comes ${us(now.late)} microseconds late.`);
        if (state.busy && !state.rt && now.late > 7000 && !all) did.add("long"); if (all && state.busy && !state.rt) did.add("every"); if (did.has("every") && state.rt && state.busy) did.add("rt"); if (did.has("rt") && !state.busy) did.add("alone"); check(); ask();
    }

    /* Who has the processor, when the program was due and when it ran, and under it how late it is for every due time. */
    let left = 0, across = 1; function paint(g, w, h) {
        const wide = w > 560, size = w > 900 ? 18 : wide ? 14 : 12, p = pen(g, size), c = p.c, L = p.wide("8") + 24, R = 14, W = w - L - R, X = t => L + t / M.LONG * W, bar = Math.min(46, h * .1), y1 = size * 2.2, y2 = y1 + bar + size * 2.5, foot = size * 2.7; left = L; across = W;
        p.text("Who has the processor", L, size * .9, c.text, "left", 600); if (state.busy) M.WHO.forEach((n, k) => { const x = X(k * M.TURN); p.box(x + 1, y1, W / 10 - 2, bar, "ABCD".indexOf(n) % 2 ? c.text3 : c.cold, .3, 5); p.text(n, x + W / 20, y1 + bar / 2 + .5, c.text, "center", 600, size * 1.1); }); else { p.box(X(0) + 1, y1, W - 2, bar, c.text3, .1, 5); p.text("nobody, it sleeps", X(M.LONG * .78), y1 + bar / 2, c.text2, "center"); }
        p.text("Your program", L, y2 - size * .85, c.text, "left", 600); const low = y2 + bar, mid = y2 + bar / 2; p.line(X(0), mid, X(M.LONG), mid, c.line2, 1.5);
        const shown = all ? marks : [now]; for (const q of shown) { const a = X(q.due), b = X(q.ran); if (b - a > 3) p.box(a, mid - bar * (all ? .12 : .2), b - a, bar * (all ? .24 : .4), c.cold, all ? .16 : .4); }
        for (const q of shown) { const a = X(q.due); p.line(a, y2 + 3, a, low - 3, c.cold, all ? 1.5 : 2.5); } for (const q of shown) { const b = X(q.ran); p.box(b - (all ? 1.5 : 2), y1 - 3, all ? 3 : 4, bar + 6, c.ember, 1, 1.5); p.dot(b, mid, all ? 3.5 : 6, c.ember); }
        if (!all) { const a = X(now.due), t = `due`, u = `runs`, near = X(now.ran) - a < p.wide(t) + p.wide(u) + 6, end = a < L + W * .85; if (near) p.text(`due, runs ${us(now.late)} \u00b5s later`, a + (end ? 0 : 6), low + size * .9, c.emberText, end ? "left" : "right", 600); else { p.text(t, a, low + size * .9, c.coldText, "center", 600); p.text(u, X(now.ran), low + size * .9, c.emberText, "center", 600); } }
        // How late, for every time at which it could be due.
        const top0 = low + size * 4.2, base = h - foot, H = base - top0, TOP = 9000, Y = v => base - v / TOP * H; p.text(all ? "How late each one came, in milliseconds" : wide ? "How late it comes, for every time at which it could be due (ms)" : "How late, for every due time (ms)", 6, top0 - size * 1.5, c.text, "left", 600); for (let v = 0; v <= 8000; v += 2000) { p.line(L, Y(v), L + W, Y(v)); p.text(String(v / 1000), L - 9, Y(v), c.text2, "right"); }
        for (let t = 0; t <= M.LONG; t += 5000) p.text(String(t / 1000), X(t), base + size * .95, c.text2, "center"); p.line(L, base, L + W, base, c.axis, 1.5); p.line(L, top0 - 4, L, base, c.axis, 1.5); p.text("milliseconds", L + W, base + size * 2.15, c.text2, "right");
        if (all) for (const q of marks) { const o = q.late > 1000; if (o) p.line(X(q.due), base, X(q.due), Y(q.late), c.ember, 2); p.dot(X(q.due), Y(q.late), wide ? 4 : 3, o ? c.ember : c.cold, null); }
        else { g.beginPath(); for (let t = 0; t <= M.LONG; t += 25) { const y = Y(M.wake(t, state).late); t ? g.lineTo(X(t), y) : g.moveTo(X(t), y); } g.lineWidth = 2.5; g.strokeStyle = c.cold; g.stroke(); p.line(X(due), base, X(due), Y(now.late), c.ember, 2); p.dot(X(due), Y(now.late), wide ? 7 : 6, c.ember); }
    }

    let id = null; const put = e => { const b = box.getBoundingClientRect(), v = Math.round(Math.max(0, Math.min(39.9, (e.clientX - b.left - left) / across * 40)) * 10) / 10; due = v * 1000; if (all) { all = false; how.set("0"); keep({ every: null }); } sl.set(v); keep({ due: v === 3 ? null : v }); show(); };
    box.addEventListener("pointerdown", e => { e.preventDefault(); id = e.pointerId; box.setPointerCapture(id); put(e); }); box.addEventListener("pointermove", e => { if (e.pointerId === id) put(e); }); for (const k of ["pointerup", "pointercancel"]) box.addEventListener(k, () => { id = null; });
    globalThis.lab.why = { get late() { return now.late; }, get parts() { return [now.slack, now.turn, now.start]; }, get over() { return marks.filter(q => q.late > 1000).length; }, get due() { return due; }, get all() { return all; } }; show();
}

/* ---- Yours: the lines that hist.py prints ---- */

function yours() {
    const ui = build("yours"); let mine = M.unlink(setup.my), who = mine.length && setup.show !== "ours" ? "mine" : setup.show === "ours" ? "ours" : "mine"; const did = new Set();
    const sample = el("div", "sample", ui.body), tableBox = el("div", "bars", ui.body);
    { const p = el("pre", "", sample); p.append("$ python3 hist.py idle.txt busy.txt\nmicroseconds           idle       busy\n32 to 64              9,829        847\n64 to 128               159      7,715\n128 to 256                7         40\n...\n"); el("mark", "", p, "For the lab: idle 10000 0 0 2 9829 159 7 ..."); p.append("\n"); el("mark", "", p, "For the lab: busy 10000 0 0 0 847 7715 40 ..."); el("p", "", sample, "An example, cut short. The marked lines are the ones to copy."); }
    const form = el("form", "panel paste", hand), l = el("label", "", form, "Paste the lines that begin with \u201cFor the lab\u201d"), t = el("textarea", "", form), row = el("div", "row tight", form), b = el("button", "ember", row, "Use them"), said = el("span", "quiet", row); b.type = "submit"; l.htmlFor = t.id = "mine"; Object.assign(t, { rows: 6, spellcheck: false, placeholder: "For the lab: idle 10000 0 0 ...\nFor the lab: busy 10000 0 0 ..." });
    form.addEventListener("submit", e => { e.preventDefault(); const q = M.lines(t.value); if (!q.length) { said.textContent = "No such line found."; return; } mine = q; who = "mine"; did.add("mine"); t.value = ""; said.textContent = `${q.length} ${q.length === 1 ? "run" : "runs"}`; say(said.textContent, true); keep({ my: M.link(q), show: null }); pick.set("mine"); show(); });
    const pick = choice(el("div", "panel", hand), "Whose runs", [["mine", "Yours"], ["ours", "Ours"]], who, v => { who = v; keep({ show: v === "ours" ? v : null }); if (v === "ours" && mine.length) did.add("ours"); show(); });
    el("p", "panel quiet key", hand, `Ours come from a Raspberry Pi 400 with PadForge Embedded and Linux ${M.KERNEL}. Every computer gives other numbers.`);
    const check = tasks(ui.steps, [
        { text: "Run late.c four times, then hist.py. Paste its last lines here.", done: () => did.has("mine") },
        { text: "Which of your runs has the best middle, and which one the shortest tail?" },
        { text: "Look at ours. What is the same, although the computer is another one?", done: () => did.has("ours") },
        { text: "Can your computer keep a promise of one millisecond? For which program?" },
    ], { keep: true });
    const table = new Readings(ui.table, { title: "In numbers", file: "late", removable: false, tools: ["copy", "save"], empty: "Paste your lines first.", columns: [{ key: "k", name: "run" }, { key: "m", name: "middle" }, { key: "p", name: "99.9%" }, { key: "w", name: "worst" }, { key: "o", name: "over", csv: "over 1,000" }] });

    function show() {
        const runs = who === "ours" ? M.ours() : mine; if (mine.length) did.add("mine"); sample.hidden = runs.length > 0; tableBox.hidden = !runs.length; tableBox.replaceChildren(); table.set(runs.map(r => ({ k: r.name, m: us(r.middle), p: us(r.most), w: us(r.worst), o: us(r.over) })));
        ui.tell(!runs.length ? "Run late.c and hist.py on your Raspberry Pi, copy the last lines and paste them here." : who === "ours" ? "Our four runs, 10,000 wake-ups each. The bars show how many fall into each class." : `Your ${runs.length === 1 ? "run" : `${runs.length} runs`}. The bars show how many wake-ups fall into each class.`);
        if (runs.length) {
            const q = el("table", "", tableBox), head = el("tr", "", el("thead", "", q)), body = el("tbody", "", q), used = M.LABELS.map((_, k) => runs.some(r => r.counts[k])), from = used.indexOf(true), to = used.lastIndexOf(true); el("th", "", head, "\u00b5s late").scope = "col"; for (const r of runs) el("th", "", head, r.name).scope = "col";
            for (let k = from; k <= to; k++) { const line = el("tr", k > 7 ? "over" : "", body); el("th", "", line, M.LABELS[k]).scope = "row"; for (const r of runs) { const d = el("td", "", line), n = r.counts[k], bar = el("i", "", d); bar.style.width = n ? `max(3px, ${(n / r.n * 100).toFixed(2)}%)` : "0"; el("span", n ? "" : "nil", d, n ? us(n) : "0"); } }
        }
        check();
    }
    globalThis.lab.yours = { get runs() { return mine; }, get who() { return who; } }; show();
}

const DO = { loop: looping, runs: running, why, yours };
function go(what) { keep({ do: what === "loop" ? null : what }); DO[what](); }
globalThis.lab = {};
go(DO[setup.do] ? setup.do : "loop");
