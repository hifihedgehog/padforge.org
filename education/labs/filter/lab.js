/* The filter lab: an average of old readings trembles less than the stick, and it comes late. Five things to do with that:
   watch both at once, work an average out by hand, measure noise and delay, choose a setting under a limit, and filter
   numbers from somewhere else. The numbers are in model.js. */

import { Controls } from "../lib/input.js";
import { practiceSet, bell } from "../lib/practice.js";
import { Pad } from "../lib/pad.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { calm } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, tasks, top, say, fmt, readNumber, paste } from "../lib/ui.js";
import * as M from "./model.js";

const controls = new Controls({ practice: practiceSet() });
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), between = (v, lo, hi, or) => Number.isFinite(v) && v ? Math.max(lo, Math.min(hi, v)) : or;
let leave = [], f = { kind: "ma", n: 4, a: 0.2 };                // the filter that is set
const hear = (what, fn) => leave.push(controls.on(what, fn)), short = q => q.kind === "ma" ? `N = ${q.n}` : `\u03b1 = ${fmt(q.a)}`, long = q => q.kind === "ma" ? (q.n === 1 ? "Only the newest reading" : `Average of the last ${q.n} readings`) : `Exponential filter, \u03b1 = ${fmt(q.a)}`;

/* What every activity has: a line of words, what the two lines are, the charts, and in the middle what to do and the numbers. */
function build(charts, { pad = null } = {}) {
    for (const g of leave) g(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    hand.dataset.do = doing;
    const word = el("div", "word", stage); word.setAttribute("aria-live", "polite");
    const key = el("div", "filter-key", stage), raw = el("span", "raw", key), out = el("span", "out", key); key.hidden = true;
    const c = charts.map(q => new Chart(el("div", "", stage), q));
    choice(el("div", "filter-do", hand), "What to do", [["smooth", "Live"], ["hand", "By hand"], ["measure", "Measure"], ["choose", "Choose"], ["yours", "Yours"]], doing, go).root.querySelector("legend").className = "vh";
    const p = pad && new Pad(el("div", "filter-pad", hand), controls, { look: setup.pad || "xbox", sticks: ["l"], ...pad }), stats = el("div", "stats", hand), panel = el("div", "panel filter-panel", hand);
    return { word, c, pad: p, stats, panel, steps: el("div", "", notes), table: el("div", "", notes),
        tell(text, kind = "", more) { if (word.dataset.is === text + kind) return; word.dataset.is = text + kind; word.className = "word " + kind; word.replaceChildren(); el("span", "", word, text); more?.(word); },
        key(a, b) { key.hidden = false; raw.textContent = a; out.textContent = b; } };
}

/* The two filters and the one number that each has. The D-pad moves it by one step, and so do the arrow keys on the slider. */
function knobs(root, start, changed) {
    f = { kind: setup.kind === "ema" ? "ema" : "ma", n: Math.round(between(+setup.n, 1, 100, start.n)), a: between(+setup.a, 0.02, 1, start.a) };
    const box = el("div", "filter-knobs", root); let s;
    const put = v => { if (f.kind === "ma") f.n = v; else f.a = v; keep({ kind: f.kind === "ema" && "ema", n: f.kind === "ma" ? f.n : null, a: f.kind === "ema" ? f.a : null }); changed(); };
    const step = d => { const v = f.kind === "ma" ? Math.max(1, Math.min(100, f.n + d)) : Math.max(0.02, Math.min(1, Math.round((f.a + d / 100) * 100) / 100)); s.set(v); put(v); };
    const make = () => {
        s?.root.remove(); s = f.kind === "ma" ? slider(box, "N, how many readings", { min: 1, max: 100, step: 1, value: f.n, log: true }, put) : slider(box, "\u03b1, the share of the way", { min: 0.02, max: 1, step: 0.01, value: f.a }, put);
    };
    const c = choice(box, "Filter", [["ma", "Average of N"], ["ema", "Exponential"]], f.kind, v => { f.kind = v; make(); put(v === "ma" ? f.n : f.a); }); c.root.querySelector("legend").className = "vh"; make();
    hear("press", k => { if (k === "left" || k === "right") step(k === "right" ? 1 : -1); });
    return { set(v) { s.set(v); put(v); } };                       // the number of the filter that is set
}

const push = (now, t0) => { const t = (now - t0) / 1000, v = t < 0.08 ? t / 0.08 : t < 0.9 ? 1 : t < 0.98 ? (0.98 - t) / 0.08 : 0; controls.play({ ly: v * 0.9 }); return t < 0.98; };      // a quick push up and back, for whoever can't do one

/* ---- Live: five seconds of the stick, before and after the filter ---- */

function smooth() {
    const ui = build([{ x: { min: -5, max: 0, step: 1, digits: 0, name: "Seconds" }, y: { min: -1.1, max: 1.1, step: 0.5, name: "Stick, down and up" }, label: "The stick over the last five seconds, before and after the filter" }], { pad: { buttons: ["a", "left", "right"], spring: true } }), chart = ui.c[0];
    const left = stat(ui.stats, "Noise left"), by = stat(ui.stats, "Push late by", { digits: 0, unit: "ms", tone: "live" }), rate = stat(ui.stats, "Reading rate", { digits: 0, unit: "/s" });
    let add = setup.add === undefined ? 0.04 : Math.max(0, Math.min(0.1, +setup.add || 0)), T = [], C = [], X = [], held = false, auto = 0, hz = 250, last = null, first = 0, back = false, twice = false, one = false, pushes = 0, id;
    knobs(ui.panel, { n: 50, a: 0.04 }, () => { name(); if (held && f.kind === "ma" && f.n === 1) one = true; look(); draw(); check(); });
    slider(ui.panel, "Noise added", { min: 0, max: 0.1, step: 0.01, value: add, slim: true }, v => { add = v; keep({ add: v === 0.04 ? null : String(v) }); name(); });
    const row = el("div", "row tight", ui.panel), hold = button(row, "Hold the picture", () => still(!held)); hold.setAttribute("aria-pressed", "false"); button(row, "Push it for me", () => { still(false); auto = performance.now(); });
    const name = () => ui.key(add ? "The stick, with noise added" : "The stick", long(f)), still = on => { held = on; hold.setAttribute("aria-pressed", on); if (on) { look(); draw(); } };
    const check = tasks(ui.steps, [
        { text: "Push the stick up, fast, and hold it there.", hint: "Drag it on the screen, use the arrow keys, or press Push it for me.", done: () => pushes > 0 },
        { text: "Let go. Which line is calmer, and which one is late?", done: () => back },
        { text: "Make N twice as large and push again. What changed?", done: () => twice },
        { text: "Press A to hold the picture. Then move N down to 1. What is left of the filter?", done: () => one },
        { text: "Say in one sentence what a calm line costs." },
    ]);

    /* What the last seconds tell: how much noise is left while the stick stands still, and how late the last push came. */
    function look() {
        const n = C.length; if (n < 100) return; let sum = 0, count = 0; for (let i = 1; i < n; i++) { const d = T[i] - T[i - 1]; if (d < 0.05) { sum += d; count++; } } hz = count / sum; rate.set(hz);      // a moment in which the computer was busy with something else doesn't count
        const from = M.stillSince(C) + M.settle(f) + 5; if (n - from > hz * 0.7) { const y = M.filter(X, f), sx = M.spread(X, from); left.set(sx > 0.0005 ? M.spread(y, from) / sx : null); }
        const p = M.lastPush(C, f, hz); if (!p) return; const at = T[p.go], ms = p.late * (T[p.to - 1] - T[p.go]) / (p.to - 1 - p.go) * 1000; by.set(ms); globalThis.lab.push = p.late;      // with the time that a reading took during this push
        ui.tell(ms < 1 ? "That push came through at once." : `That push came ${fmt(ms, 0)} ms late.`);
        if (last === null || at > last + 0.12) { last = at; pushes++; first ||= f.n; if (Math.abs(C[n - 1]) < 0.2) back = true; if (f.kind === "ma" && f.n >= 1.8 * first) twice = true; check(); if (calm()) draw(); }
    }
    function draw() {
        const n = T.length, now = T[n - 1]; if (!n) return; const y = M.filter(X, f), a = [], b = []; let i = T.findIndex(t => t >= now - 5);
        for (; i < n; i++) { a.push([T[i] - now, X[i]]); b.push([T[i] - now, y[i]]); }
        chart.layers = [{ kind: "line", points: a, color: "line", wide: 1.25 }, { kind: "line", points: b, color: "ember", wide: 3.5 }];
    }
    leave.push(controls.every(4, s => {
        const now = performance.now(); if (auto && !push(now, auto)) auto = 0; if (held) return; s = controls.state;
        T.push(now / 1000); C.push(s.ly); X.push(s.ly + (add ? add * bell(Math.random) : 0));
        if (T[0] < now / 1000 - 8.5) { const k = T.findIndex(t => t > now / 1000 - 8); for (const q of [T, C, X]) q.splice(0, k); }
    }));
    const tick = setInterval(() => { if (!held) look(); }, 150), loop = () => { id = requestAnimationFrame(loop); if (!held && !calm()) draw(); }; loop();
    leave.push(() => { clearInterval(tick); cancelAnimationFrame(id); });
    hear("press", k => { if (k === "a") still(!held); }); hear("source", () => { T = []; C = []; X = []; });
    ui.pad.point("ls"); name(); ui.tell("Push the stick, fast. The orange line follows.");
}

/* ---- By hand: eight readings, worked out on paper and checked here ---- */

function byHand() {
    const ma = setup.kind !== "ema", x = ma ? M.EIGHT : M.JUMP, want = ma ? M.average(x, 4) : M.follow(x, 0.2, 0), at = ma ? [3, 4, 5, 6, 7] : [4, 5, 6];
    const ui = build([{ x: { min: 0.5, max: 8.5, step: 1, digits: 0, name: "Reading", quiet: true, labels: x.map((_, i) => [i + 1, String(i + 1)]) }, y: { min: -4, max: 14, step: 2, digits: 0 }, label: `Eight readings: ${x.map(v => fmt(v, 0)).join(", ")}` }]), chart = ui.c[0]; let k = 0;
    const found = stat(ui.stats, "Worked out", { digits: 0 }), newest = stat(ui.stats, "Newest", { digits: 0 }), was = stat(ui.stats, ma ? "Last average" : "Last output", { digits: 2, tone: "live" });
    choice(ui.panel, "Filter", [["ma", "Average of 4"], ["ema", "Exponential"]], ma ? "ma" : "ema", v => { keep({ kind: v === "ema" && "ema", n: null, a: null }); go("hand"); }).root.querySelector("legend").className = "vh";
    const rule = el("p", "quiet", ui.panel, ma ? "Add the last four readings and divide by 4. Then the window moves on by one." : "New output = old output + 0.2 \u00d7 (reading \u2212 old output). The output starts at 0.");
    const form = el("form", "pair filter-answer", ui.panel), l = el("label", "", form), ask = el("span", "", l), q = el("input", "", l); q.type = "text"; q.inputMode = "decimal"; q.autocomplete = "off"; el("button", "ember", form, "Check").type = "submit"; const again = button(ui.panel, "Start again", () => go("hand"));
    const done = () => k >= at.length, no = (v, d) => fmt(v, Number.isInteger(v) ? 0 : d ?? (Number.isInteger(v * 10) ? 1 : 2));
    const check = tasks(ui.steps, ma ? [
        { text: "Work out the first average on paper. Then type it.", done: () => k > 0 },
        { text: "Do the other four. Each time one reading leaves and one comes in.", done },
        { text: "The readings jump at reading 5. When does the average get there?", hint: "Count the readings in between.", done },
        { text: "Look at readings 1 to 4 and at their average. Where did the tremble go?" },
    ] : [
        { text: "The output is 0. Move a fifth of the way toward 10.", done: () => k > 0 },
        { text: "Do it two more times. The way that is left gets shorter.", done },
        { text: "Look at the line that goes on. Will it ever reach 10?" },
        { text: "Which old numbers did you need each time?" },
    ]);
    function show() {
        const i = at[Math.min(k, at.length - 1)], goes = done() && !ma ? M.follow([...x, 10, 10, 10, 10], 0.2, 0) : null, got = at.slice(0, k).map(j => [j + 1, want[j]]), lead = ma ? [] : [[1, 0], [2, 0], [3, 0], [4, 0]];
        chart.layers = [
            ...(done() ? [] : [{ kind: "band", from: (ma ? i - 3 : i) + 0.55, to: i + 1.45, color: "cold", alpha: 0.16 }]),
            { kind: "stems", points: x.map((v, j) => [j + 1, v]), color: "line", r: 6, wide: 2 }, ...x.map((v, j) => ({ kind: "label", at: [j + 1, v], text: fmt(v, 0), color: "text2", ...(ma && j === 7 ? { align: "right", dx: -12, dy: 9 } : { align: "center", dx: 0, dy: v < 0 ? 28 : -10 }) })),
            { kind: "line", points: goes ? goes.map((v, j) => [j + 1, v]) : [...lead, ...got], color: "ember", wide: 3 }, { kind: "dots", points: got, color: "ember", r: 7 },
            ...got.map(([p, v]) => ({ kind: "label", at: [p, v], text: no(v), color: "ember", align: "left", dx: 11, dy: v > 9 ? 24 : 9 })),
        ];
        found.set(`${k} of ${at.length}`); newest.set(done() ? null : x[i]); was.set(k ? no(want[at[k - 1]]) : ma ? null : "0"); ask.textContent = ma ? "Average" : "Output"; again.hidden = !k; form.hidden = done();
        ui.tell(done() ? (ma ? "The jump comes at reading 5. The average is there at reading 8." : "8, then 6.4, then 5.12 are left of the way. It comes closer forever.") : ma ? `Readings ${i - 2} to ${i + 1}: ${x.slice(i - 3, i + 1).map(v => fmt(v, 0)).join(", ")}. What is their average?` : `The output is ${no(k ? want[i - 1] : 0)}, the reading is 10. What is the next output?`, done() ? "good" : "");
    }
    form.addEventListener("submit", e => {
        e.preventDefault(); const v = readNumber(q.value), i = at[k]; if (!Number.isFinite(v)) return;
        if (Math.abs(v - want[i]) < 0.006) { k++; q.value = ""; show(); check(); if (!done()) q.focus(); return; }
        const sum = ma ? x.slice(i - 3, i + 1).reduce((a, b) => a + b, 0) : 0, old = k ? want[i - 1] : 0;
        ui.tell(ma ? (Math.abs(v - sum) < 0.006 ? `${fmt(v, 0)} is the sum. Now divide it by 4.` : `${x.slice(i - 3, i + 1).map(w => fmt(w, 0)).join(", ")}. Add them with their signs, then divide by 4.`) : Math.abs(v - 0.2 * (10 - old)) < 0.006 ? `${no(v)} is the step. Add it to the old output.` : `The way left is 10 \u2212 ${no(old)}. Go a fifth of it.`, "bad"); q.select();
    });
    show(); if (doing !== "hand" || document.activeElement !== document.body) q.focus({ preventScroll: true });
}

/* ---- Measure: one recording, any filter. Noise at rest, delay in a push ---- */

function measure() {
    const ui = build([{ x: { min: 0, max: 1, step: 0.2, name: "", quiet: true }, y: { min: -0.08, max: 0.08, step: 0.04, name: "At rest, one second" }, label: "" }, { x: { min: -0.1, max: 0.9, step: 0.1, name: "Seconds" }, y: { min: -0.1, max: 0.9, step: 0.2, name: "The push" }, label: "" }], { pad: { buttons: ["a", "left", "right"], spring: true } });
    const left = stat(ui.stats, "Noise left"), rl = stat(ui.stats, "Readings late", { digits: 1 }), ms = stat(ui.stats, "Late by", { digits: 1, unit: "ms", tone: "live" });
    let rec = M.recording(setup.code || ""), own = null, noisy = true, now, rows = [], table, formula = setup.formula === "1", run = null;
    const known = new WeakMap(), apart = r => { if (!known.has(r)) known.set(r, M.apart(r)); return known.get(r); };
    knobs(ui.panel, { n: 4, a: 0.5 }, () => show()); const row = el("div", "row tight", ui.panel); button(row, "Save", () => save(), "ember").setAttribute("aria-label", "Save this setting");
    const word = el("form", "pair even", ui.panel), wl = el("label", "", word); el("span", "", wl, "Code word"); const wq = el("input", "filter-word", wl); wq.value = setup.code || ""; wq.maxLength = 20; wq.autocomplete = "off"; el("button", "", word, "Load").type = "submit";
    word.addEventListener("submit", e => { e.preventDefault(); if (run) return; keep({ code: wq.value.trim() || null }); own = null; rec = M.recording(setup.code || ""); show(); say(`${setup.code ? `The recording ${setup.code}` : "The first recording"} is loaded.`, true); });
    const mine = button(row, "Record my own", () => record()), prac = button(row, "Practice", () => { own = null; rec = M.recording(setup.code || ""); show(); }); toggle(ui.panel, "Compare with the formulas", formula, v => { formula = v; keep({ formula: v }); list(); show(); check(); });
    const has = q => rows.some(r => r.f.kind === "ma" && r.f.n === q), check = tasks(ui.steps, [
        { text: "N is 4. Save this setting.", hint: "A on the controller saves too.", done: () => has(4) },
        { text: "Save N = 9, 16 and 25.", done: () => has(9) && has(16) && has(25) },
        { text: "How do you get the noise from N? And the delay?", hint: "Find both rules on paper. Then compare with the formulas.", done: () => formula },
        { text: "Go to Exponential. Which \u03b1 leaves as much noise as N = 9?", done: () => f.kind === "ema" && Math.abs(M.noiseLeft(f) - 1 / 3) < 0.012 },
        { text: "How late is it with that \u03b1? Compare with N = 9." },
    ]);
    function list() {
        const c = formula ? [{ key: "n", name: "noise", csv: "noise left" }, { key: "nf", name: "formula", csv: "noise by formula" }, { key: "l", name: "late", digits: 1, csv: "readings late" }, { key: "lf", name: "formula", digits: 1, csv: "readings late by formula" }] : [{ key: "n", name: "noise left" }, { key: "l", name: "readings late", digits: 1 }];
        ui.table.replaceChildren(); table = new Readings(ui.table, { title: "Settings", file: "filter", empty: "Press Save, and the setting stays here.", max: 40, removable: !formula, columns: [{ key: "name", name: "", csv: "setting" }, ...c] }); table.set(rows); table.onChange = r => { rows = [...r]; };
    }
    const save = () => { if (run || !now || !Number.isFinite(now.noise)) return; table.add({ f: { ...f }, name: short(f) + (own ? ", own" : ""), n: now.noise, nf: M.noiseLeft(f), l: now.late, lf: M.late(f) }); check(); };

    function show() {
        if (run) return; const { rate, push: go } = rec; now = M.measure(rec, f); const { y, low, high, before, after } = now, still = before < 0.0004, [a, b] = ui.c, span = Math.round(rate), size = [0.02, 0.04, 0.08, 0.2, 0.4].find(v => v > 3.6 * before) || 0.8;
        const part = (s, from, to, m, off) => { const o = []; for (let i = Math.max(0, Math.round(from)); i < Math.min(to, s.length); i++) o.push([(i - from) / rate + off, s[i] - m]); return o; }, lo = Math.min(low, high), hi = Math.max(low, high), pad = (hi - lo) / 8;
        a.axis({}, { min: -size, max: size, step: size / 2, digits: size < 0.1 ? 2 : 1 }); b.axis({ min: -0.1, max: 0.9, step: 0.1, digits: 1, name: "Seconds" }, { min: Math.floor((lo - pad) * 10) / 10, max: Math.ceil((hi + pad) * 10) / 10, step: 0.2 });
        a.layers = [{ kind: "band", y0: -before, y1: before, color: "line", alpha: 0.2 }, { kind: "band", y0: -after, y1: after, color: "ember", alpha: 0.28 }, { kind: "line", points: part(rec.x, go - span, go, low, 0), color: "line", wide: 1.25 }, { kind: "line", points: part(y, go - span, go, low, 0), color: "ember", wide: 3.5 }];
        const m = now.middle.map(v => (v - go) / rate);
        b.layers = [{ kind: "band", from: m[0], to: m[1], color: "cold", alpha: 0.42 }, { kind: "line", points: part(rec.x, go - 0.1 * rate, go + 0.9 * rate, 0, -0.1), color: "line", wide: 1.25 }, { kind: "line", points: part(y, go - 0.1 * rate, go + 0.9 * rate, 0, -0.1), color: "ember", wide: 3.5 }, { kind: "vline", x: m[0], color: "cold", wide: 1.5, dash: [4, 4] }, { kind: "vline", x: m[1], color: "cold", wide: 1.5 },
            ...(now.late > 0.2 ? [{ kind: "label", at: [m[1], lo], text: `${fmt(now.late, 1)} readings`, color: "cold", align: "left", dx: 8, dy: -8 }] : [])];
        left.set(still ? null : now.noise); rl.set(Math.max(0, now.late)); ms.set(Math.max(0, now.late) / rate * 1000); ui.key(own && !noisy ? "Your stick" : own ? "Your stick, with noise added" : `The readings, ${rate} a second`, long(f)); mine.textContent = own ? "Record again" : "Record my own"; prac.hidden = !own;
        a.label = `At rest. The spread is ${fmt(before, 3)} before the filter and ${fmt(after, 3)} after it.`; b.label = `The push. The filtered line is ${fmt(now.late, 1)} readings late.`;
        const n = go - rec.from, of = n >= 1000 ? `${Math.floor(n / 1000)},${String(n % 1000).padStart(3, "0")}` : n;
        ui.tell(own ? (still ? "At rest every reading is the same here, so there is no noise to measure." : `Your recording: ${fmt(rate, 0)} readings a second, ${of} of them at rest.`) : formula ? `On these ${of} readings, noise and formula differ by at most ${apart(rec).noise} percent up to N = 25, the delays by at most ${fmt(apart(rec).late, 1)} readings.` : `Practice recording${setup.code ? ` \u201c${setup.code}\u201d` : ""}, made up: ${of} readings at rest, then a push.`, "",
            own ? w => toggle(w, "Noise added", noisy, v => { noisy = v; rec = { ...rec, x: noisy ? own.noise : own.clean }; show(); }) : null);
    }

    /* Six seconds: four at rest, then a push that is held. */
    function record() {
        if (run) { run = null; show(); return; }
        const t0 = performance.now(), T = [], C = [], [a, b] = ui.c; run = { T, C, t0 }; a.layers = []; mine.textContent = "Stop"; prac.hidden = true;
        b.axis({ min: 0, max: 6, step: 1, digits: 0, name: "Seconds" }, { min: -1.1, max: 1.1, step: 0.5 });
    }
    function finish() {
        const { T, C } = run, rate = (C.length - 1) / (T.at(-1) - T[0]) * 1000, noise = C.map(v => v + M.NOISE * bell(Math.random)), r = M.cut(C, noise, rate); run = null;
        if (r.problem) { rec = own ? rec : M.recording(setup.code || ""); show(); return ui.tell({ still: "The stick stayed where it was. Record again and push it after four seconds.", early: "The push came before the four seconds were over. Record again and let go first.", moving: "The stick still moved at the end. Record again and hold it after the push.", small: "The stick came back too soon, or the push was small. Record again, push it far and hold it." }[r.problem], "bad"); }
        own = { clean: C, noise }; noisy = true; rec = r; show(); say("The recording is done.", true);
    }
    leave.push(controls.every(4, s => { if (!run) return; run.T.push(performance.now()); run.C.push(s.ly); }));
    const tick = setInterval(() => {
        if (!run) return; const t = (performance.now() - run.t0) / 1000; if (t >= 6) return finish();
        ui.tell(t < 4 ? `Let go of the stick. ${4 - Math.floor(t)}` : "Now push it up and hold it.", t < 4 ? "" : "bad"); ui.c[1].layers = [{ kind: "band", from: 4, to: 6, color: "ember", alpha: 0.16 }, { kind: "label", at: [4, 1.1], text: "push and hold", color: "ember", dy: 22 }, { kind: "line", points: run.C.map((v, i) => [(run.T[i] - run.t0) / 1000, v]), color: "line", wide: 2 }];
    }, 60);
    leave.push(() => clearInterval(tick)); hear("press", k => { if (k === "a") save(); });
    list(); show(); ui.pad.point("a"); globalThis.lab.measure = () => ({ ...now, y: null, f });
}

/* ---- Choose: how much noise for how much delay ---- */

const JOBS = { menu: "Menu cursor", steer: "Steering", aim: "Aiming" };
function choose() {
    const ui = build([{ x: { min: 0, max: 60, step: 10, digits: 0, name: "Late by", unit: "ms" }, y: { min: 0, max: 1, step: 0.2, name: "Noise left" }, label: "" }]), chart = ui.c[0];
    let limit = between(+setup.limit, 5, 200, 20), hz = [60, 125, 250].includes(+setup.fs) ? +setup.fs : 250, job = "menu"; const seen = new Set();
    const left = stat(ui.stats, "Noise left"), rl = stat(ui.stats, "Readings late", { digits: 1 }), ms = stat(ui.stats, "Late by", { digits: 1, unit: "ms", tone: "live" });
    const knob = knobs(ui.panel, { n: 4, a: 0.5 }, () => { ask(); show(); });
    slider(ui.panel, "Limit", { min: 5, max: 200, step: 1, value: limit, unit: "ms", slim: true, log: true }, v => { limit = v; keep({ limit: v === 20 ? null : v }); ask(); show(); });
    choice(ui.panel, "Readings a second", [["60", "60"], ["125", "125"], ["250", "250"]], hz, v => { hz = +v; keep({ fs: hz === 250 ? null : hz }); ask(); show(); });
    const row = el("div", "row tight", ui.panel); button(row, "Check", () => test(), "ember").setAttribute("aria-label", "Check this setting against the limit"); el("span", "quiet", row, "Is it the best under the limit?");
    choice(ui.panel, "What is it for?", Object.entries(JOBS), job, v => { job = v; }); button(el("div", "row tight", ui.panel), "Save for this job", () => { table.set([...table.rows.filter(r => r.job !== job), { job, name: JOBS[job], set: short(f), l: M.late(f) / hz * 1000, n: M.noiseLeft(f) }]); say("Saved.", true); check(); });
    const table = new Readings(ui.table, { title: "Your choices", file: "filter-choices", removable: false, empty: "One setting for each job.", columns: [{ key: "name", name: "", csv: "job" }, { key: "set", name: "setting" }, { key: "l", name: "ms late", digits: 1 }, { key: "n", name: "noise left" }] });
    const check = tasks(ui.steps, [
        { text: "No more than 20 ms late. Find the average with the least noise.", hint: "Work N out on paper first. Then set it and press Check.", done: () => seen.has("ma 250 20") },
        { text: "Now the exponential filter. Does it do better?", done: () => seen.has("ema 250 20") },
        { text: "Go down to 125 readings a second. What does the same limit cost now?", done: () => seen.has("ma 125 20") || seen.has("ema 125 20") },
        { text: "Save a setting for each of the three jobs.", done: () => table.rows.length === 3 },
        { text: "For each job, say which number made you choose." },
    ]);
    const ask = () => ui.tell(`No more than ${fmt(limit, 0)} ms late. Which setting has the least noise?`);
    function test() {
        const l = M.late(f) / hz * 1000, top = M.best(f.kind, limit * hz / 1000), next = f.kind === "ma" ? { ...f, n: f.n + 1 } : { ...f, a: Math.round((f.a - 0.01) * 100) / 100 }, said = `${short(f)} is ${fmt(l, 1)} ms late and leaves ${fmt(M.noiseLeft(f))} of the noise.`;
        if (l > limit + 1e-9) return ui.tell(`${said} That is ${fmt(l - limit, 1)} ms over the limit.`, "bad");
        if (f.kind === "ma" ? f.n < Math.min(100, top.n) : f.a > top.a + 1e-9) return ui.tell(`${said} There are ${fmt(limit - l, 1)} ms to spare.`, "bad");
        seen.add(`${f.kind} ${hz} ${limit}`); ui.tell(`${said} ${short(next)} would be too late.`, "good"); check();
    }
    function show() {
        const l = M.late(f) / hz * 1000, n = M.noiseLeft(f), end = [60, 120, 240, 480, 960, 1920].find(v => v >= Math.max(1.8 * limit, 1.08 * l)), dots = []; for (let i = 1; i <= 100; i++) { const d = (i - 1) / 2 / hz * 1000; if (d <= end) dots.push([d, 1 / Math.sqrt(i)]); }
        chart.axis({ max: end, step: end / 6 });
        chart.layers = [{ kind: "band", from: limit, to: end, color: "line", alpha: 0.2 }, { kind: "fn", f: d => 1 / Math.sqrt(2 * d * hz / 1000 + 1), color: "cold", wide: 2.5 }, { kind: "dots", points: dots, color: "text", r: 3.5 }, { kind: "vline", x: limit, color: "text2", wide: 2, dash: true, name: `limit ${fmt(limit, 0)} ms` }, { kind: "line", points: [[0, n], [l, n], [l, 0]], color: "ember", wide: 1.5, dash: [4, 5] }, { kind: "dots", points: [[l, n]], color: "ember", r: 9 }, { kind: "label", at: [l, n], text: short(f), color: "ember", align: "left", dx: 14, dy: -8 }];
        chart.label = `Noise left against delay. ${short(f)} is ${fmt(l, 1)} milliseconds late and leaves ${fmt(n)} of the noise. The limit is ${fmt(limit, 0)} milliseconds.`; left.set(n); rl.set(M.late(f)); ms.set(l);
    }
    chart.onMove = x => { /* a drag along the chart sets the filter that is this late */ const d = x * hz / 1000, v = f.kind === "ma" ? Math.max(1, Math.min(100, Math.round(2 * d + 1))) : Math.max(0.02, Math.min(1, Math.round(100 / (d + 1)) / 100)); if (v !== (f.kind === "ma" ? f.n : f.a)) knob.set(v); };
    ask(); show(); ui.key("Each dot is one N of the moving average", "Your setting"); stage.querySelector(".filter-key").classList.add("dots");
    el("span", "line", stage.querySelector(".filter-key"), "The exponential filter");
}

/* ---- Yours: numbers from somewhere else ---- */

function yours() {
    const ui = build([{ x: { min: 1, max: 100, step: 20, digits: 0, name: "Reading" }, y: { min: -1, max: 1, step: 0.5 }, label: "Your readings, before and after the filter" }]), chart = ui.c[0]; let x = [], from = 1, to = 1, a, b;
    const sx = stat(ui.stats, "Spread before", { digits: 3 }), sy = stat(ui.stats, "Spread after", { digits: 3, tone: "live" }), left = stat(ui.stats, "Share left");
    knobs(ui.panel, { n: 9, a: 0.2 }, () => show()); const ends = el("div", "filter-ends", ui.panel);
    const row = el("div", "row tight", ui.panel); button(row, "A wave", () => load(M.wave(), "Made up: a wave that repeats every 25 readings. Try N = 25.")); button(row, "Eight numbers", () => load(M.EIGHT, "The eight readings from By hand. Try N = 4.")); const file = button(row, "Save as CSV", () => save());
    const box = el("div", "panel", ui.table); paste(box, { title: "Paste your readings", hint: "One on a line. If a line has several numbers, the last one counts.", rows: 5, max: 5000 }, r => load(r.map(q => q.at(-1)), `${r.length} readings from you.`));
    const check = tasks(ui.steps, [
        { text: "Paste readings from another course, or load one of the two examples.", done: () => x.length > 0 },
        { text: "Mark a stretch where nothing should happen. How much noise is left there?", hint: "The two sliders move its ends.", done: () => from > 1 || (x.length > 1 && to < x.length) },
        { text: "Compare with the formula. Are your errors independent?" },
    ]);
    function load(list, text) {
        if (list.length < 2) return ui.tell("That is one number. A filter needs more.", "bad"); x = list; from = 1; to = x.length; ends.replaceChildren(); const n = x.length;
        a = slider(ends, "Stretch from", { min: 1, max: n, step: 1, value: 1, digits: 0, slim: true }, v => { from = Math.min(v, to - 1); if (from !== v) a.set(from); show(); check(); }); b = slider(ends, "to", { min: 1, max: n, step: 1, value: n, digits: 0, slim: true }, v => { to = Math.max(v, from + 1); if (to !== v) b.set(to); show(); check(); }); ui.tell(text); show(); check();
    }
    function show() {
        file.hidden = !x.length; if (!x.length) return; const y = M.filter(x, f), n = x.length, nice = v => { const p = 10 ** Math.floor(Math.log10(v)); return [1, 2, 5, 10].map(q => q * p).find(q => q >= v * 0.999); }, lo = Math.min(...x), hi = Math.max(...x), s = nice((hi - lo || 1) / 4);
        chart.axis({ min: 1, max: n, step: Math.max(1, nice(n / 6)) }, { min: Math.floor(lo / s) * s, max: Math.ceil(hi / s) * s || 1, step: s }); chart.layers = [...(from > 1 || to < n ? [{ kind: "band", from, to, color: "cold", alpha: 0.2 }] : []), { kind: "line", points: x.map((v, i) => [i + 1, v]), color: "line", wide: n > 400 ? 1.25 : 2 }, ...(n <= 60 ? [{ kind: "dots", points: x.map((v, i) => [i + 1, v]), color: "line", r: 4 }] : []), { kind: "line", points: y.map((v, i) => [i + 1, v]), color: "ember", wide: 3.5 }];
        const p = M.spread(x, from - 1, to), q = M.spread(y, from - 1, to); sx.set(p); sy.set(q); left.set(p > 1e-12 ? q / p : null); ui.key("Your readings", long(f));
    }
    function save() { const y = M.filter(x, f), u = URL.createObjectURL(new Blob(["\ufeffreading,before,after\n" + x.map((v, i) => `${i + 1},${v},${+y[i].toFixed(6)}`).join("\n")], { type: "text/csv" })), l = document.createElement("a"); l.href = u; l.download = "filtered.csv"; l.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); }
    ui.tell("The same two filters, with your numbers."); show();
}

const DO = { smooth, hand: byHand, measure, choose, yours };
let doing = Object.hasOwn(DO, setup.do ?? "") ? setup.do : "smooth";
globalThis.lab = { controls, model: M };                         // so that a test, or a curious student, can play it from the console
function go(what) { if (what !== doing) keep({ kind: null, n: null, a: null }); doing = what; keep({ do: what === "smooth" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[doing]();
