/* The target lab: tap what glows, straight across a circle. Near and far, large and small, with a stick, a mouse or a finger. Then one
   line through the times, the same chart for Fitts's numbers of 1954, and a plan for a study of one's own. */

import { Controls } from "../lib/input.js";
import { Pad } from "../lib/pad.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { colors, sharpCanvas } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, chips, slider, button, tasks, top, say, fmt, commas } from "../lib/ui.js";
import { Field, disc, mark } from "./field.js";
import * as m from "./model.js";

const controls = new Controls();
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), TABS = [["measure", "Measure"], ["results", "Results"], ["example", "Example"], ["plan", "Plan"]];
let leave = [];                                                 // what the running activity wants undone when another one starts
const hear = (what, fn) => leave.push(controls.on(what, fn)), listen = (what, fn, o) => { addEventListener(what, fn, o); leave.push(() => removeEventListener(what, fn, o)); };
const name = k => m.DEVICES[k].name, ms = v => `${commas(Math.round(v))} ms`, low = t => /^[A-Z][A-Z]/.test(t) ? t : t[0].toLowerCase() + t.slice(1), Up = t => t[0].toUpperCase() + t.slice(1);

/* The parts every activity has: a line of words with room for a button, the drawing, numbers, settings, steps, a table. */
function build(pad) {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage), box = el("div", "", stage); word.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", TABS, doing, go).root.querySelector("legend").className = "vh";
    const ui = { box, pad: pad && new Pad(el("div", "", hand), controls, { sticks: ["l", "r"], buttons: ["a", "lb", "rb"], look: setup.pad || "xbox", spring: true }), stats: el("div", "stats", hand), panel: el("div", "panel target-lines", hand), steps: el("div", "", notes), table: el("div", "", notes) };
    if (ui.pad) leave.push(() => ui.pad.remove());
    ui.tell = (text, kind = "", b, fn) => { word.className = "word " + kind; word.replaceChildren(el("span", "", null, text)); if (b) button(word, b, fn, b === "Stop" ? "" : "ember"); };
    return ui;
}

/* ---- what is measured: distances, widths, taps, devices, and the order that a word draws ---- */

const plan = () => { const n = Math.round(+setup.n || 9), d = m.list(setup.d ?? "", 1, 40, 5), w = m.list(setup.w ?? "", 0.25, 8, 4); return { d: d.length ? d : m.LESSON.d, w: w.length ? w : m.LESSON.w, n: Math.max(3, Math.min(25, n % 2 ? n : n + 1)) }; };
let hand2 = matchMedia("(pointer: coarse)").matches ? "finger" : "mouse";      // the second device, until somebody picks another one
const devices = () => { const l = (setup.by || "").split(",").filter(k => m.DEVICES[k]); return l.length ? [...new Set(l)].slice(0, 3) : ["stick", hand2]; };
const span = p => { const far = Math.max(...p.d), n = p.n; return far / Math.sin(Math.PI * (n - 1) / 2 / n) + Math.max(...p.w) + 0.8; };
const runs = [], test = { id: "", turns: [], at: 0 }, some = "any word " + Math.random();
let tried = false;                                              // the six taps of the first minute are over
function deal() { const id = JSON.stringify([plan(), devices(), setup.code || "", setup.who || ""]); if (id !== test.id) Object.assign(test, { id, at: 0, turns: m.draw(plan(), devices(), setup.code || some, +setup.who || 0) }); return test.turns; }

/* ---- Measure ---- */

const TRY = [{ d: 8, w: 2 }, { d: 16, w: 1 }];                  // six taps: three on near and large targets, three on far and small ones
const LIGHT = 0.04;                                             // a person who aims well misses about four in a hundred

function measure() {
    const p = plan(), ui = build(true), { tell } = ui, field = new Field(ui.box, tap), held = new Set(); let run = null, t = null, since = 0, last = 0, wrong = 0, odd = false;
    (globalThis.lab ||= {}).field = field; leave.push(() => { lab.field = null; });
    field.scale(Math.max(span(p), tried || setup.who ? 0 : 18.8)); field.word = "Tap"; ui.pad.point("a");
    field.root.setAttribute("aria-label", "The field with the targets. With a mouse or a finger, tap the glowing target. With a stick, push the pointer onto it and press A. With keys, hold the arrows and press Space.");
    const sr = stat(ui.stats, "Ring"), st = stat(ui.stats, "Last time", { digits: 0, unit: "ms", tone: "live" }), sm = stat(ui.stats, "Missed", { digits: 0 });

    // The settings: which devices, and the word that draws the order.
    const on = new Set(devices()), all = [...new Set(["stick", "mouse", "trackpad", "finger", "keys", ...on])];
    const pick = chips(ui.panel, "Devices to compare", all.map(k => [k, name(k)]), on, (k, yes) => { yes ? on.add(k) : on.delete(k); if (!on.size || on.size > 3) { yes ? on.delete(k) : on.add(k); pick.set(k, !yes); return; } keep({ by: all.filter(q => on.has(q)).join() }); ready(); });
    const form = el("form", "pair", ui.panel), l = el("label", "", form); el("span", "", l, "Code word"); const q = el("input", "", l); q.value = setup.code || ""; q.maxLength = 20; q.autocomplete = "off"; el("button", "", form, "Draw").type = "submit";
    form.addEventListener("submit", e => { e.preventDefault(); keep({ code: q.value.trim() }); if (test.at >= test.turns.length) test.id = ""; ready(); say(turn.textContent, true); check(); });
    const turn = el("p", "quiet", ui.panel), how = el("p", "quiet", ui.panel);

    const check = tasks(ui.steps, [
        { text: "Tap what glows, six times.", hint: "Or push the left stick to move the pointer, and press A.", done: () => tried },
        { text: "Type a code word of your own and press Draw. It draws the order.", done: () => !!setup.code || runs.length > 0 },
        { text: `Press Start. ${m.rings(p).length > 1 ? `Do all ${m.rings(p).length} rings` : "Do the ring"} as fast as you can hit.`, hint: `About ${most()} misses in ${m.rings(p).length * p.n} taps are right. Between two rings you can rest.`, done: () => runs.length > 0 },
        { text: "Do the same with the second device.", done: () => new Set(runs.map(r => r.device)).size > 1 },
        { text: "Twice as far or half as wide: which took longer?", hint: "Decide before you open Results." },
    ], { keep: true });
    function most() { return Math.max(1, Math.round(m.rings(p).length * p.n * LIGHT)); }

    /* The mean times so far, one column for each device, in the order of the student sheet. */
    function sheet() {
        ui.table.replaceChildren(); ui.table.className = ""; const a = m.rings(p), r = runs.filter(q => q.id === JSON.stringify(p)).slice(-3);
        const table = new Readings(ui.table, { title: "Mean times", names: i => a[i].name, file: "target-times", removable: false, empty: "Six rings, six times. They stand here when a device is done.", columns: [{ key: "d", name: "distance", digits: 0 }, { key: "w", name: "width", digits: 0 }, ...r.map((q, i) => ({ key: "t" + i, name: low(q.name), csv: q.name + " (ms)", digits: 0 }))] });
        ui.table.classList.add("target-tight"); if (r.length) table.set(a.map((q, i) => ({ d: q.d, w: q.w, ...Object.fromEntries(r.map((z, k) => ["t" + k, z.rows[i].ms])) })));
        table.bar.lastChild.hidden = true;
    }

    /* Between two devices: what comes next, and a button for it. */
    function ready(note = "", kind = "") {
        run = null; const list = deal(), next = list[test.at], who = +setup.who, by = list.map(q => low(name(q.device)));
        turn.textContent = Up((who ? `Person ${who}: ` : "") + (by.length > 1 ? `first the ${by.join(", then the ")}.` : `the ${by[0]}.`)) + " The rings come in a random order." + (next || who ? "" : " For the next person, type another word and press Draw.");
        const stick = list.map(q => m.DEVICES[q.device]).find(q => q.top); how.hidden = !stick; if (stick) how.textContent = `The stick sets a speed: at most ${stick.top} units a second, growing with ${stick.power === 2 ? "the square of the push" : "the push"}. A target ${p.w.includes(1) ? "" : `${p.w[0]} units `}${p.w.includes(1) ? "one unit wide" : "wide"} has ${Math.round(field.px * (p.w.includes(1) ? 1 : p.w[0]))} pixels here.`;
        if (next) { const r = next.rings[0]; field.show(m.ring(p.n, r.d), r.w); field.word = ""; if (m.DEVICES[next.device].top) field.move(0, 0); else field.hide(); } else field.light(-1);
        sr.set(null);
        if (next) tell(note || `Now measure it. First the ${low(name(next.device))}.`, kind, "Start", begin);
        else if (who) tell(`${note} Person ${who} is done.`.trim(), kind || "good", "Next person", () => { keep({ who: who + 1 }); go("measure"); });
        else tell(note || "Every device had its turn.", kind || "good", "Results", () => go("results"));
    }

    function begin() { t = null; tried = true; const next = deal()[test.at]; if (!next) return; run = { ...next, k: 0, i: 0, taps: [] }; st.set(null); sm.set(0); field.root.focus({ preventScroll: true }); if (innerWidth < 780) stage.scrollIntoView({ block: "start" }); lay(); }
    function lay() {
        const r = run.rings[run.k], dev = m.DEVICES[run.device]; run.places = m.ring(p.n, r.d); run.i = 0; field.show(run.places, r.w); if (!dev.top) field.hide(); else field.move(0, 0); field.light(0, true);
        sr.set(`${run.k + 1} of ${run.rings.length}`); plain();
    }
    const stop = ["Stop", () => ready("Stopped. Nothing of this run was kept.")];
    function plain() { odd = false; tell(`${name(run.device)}, ring ${run.k + 1} of ${run.rings.length}. The first tap starts the clock.`, "", ...stop); }
    function odds(text) { odd = true; tell(text, "bad", ...stop); }

    /* The six taps before the test. The first of each ring only starts the clock. */
    function trial(at, now) {
        const r = TRY[t.k], to = t.places[t.i];
        if (!t.i) { if (Math.hypot(at[0] - to[0], at[1] - to[1]) > r.w / 2) return; }
        else { const j = m.judge(t.places[t.i - 1], to, at, r.w); if (j.early) return; t.ms[t.k].push(now - since); st.set(now - since); field.mark(at, j.hit); }
        since = now; t.i++;
        if (t.i < 3) return field.light(t.i);
        if (!t.k) { t.k = 1; t.i = 0; t.places = m.ring(9, 16); field.show(t.places, 1); field.light(0, true); return; }
        const [near, far] = t.ms.map(q => (q[0] + q[1]) / 2); tried = true; t = null; field.scale(span(p)); ready(`Near and large: ${ms(near)}. Far and small: ${ms(far)}. Now measure it properly.`, "good"); check();
    }

    function tap(at, now, kind) {
        if (t) { if (kind === "touch" && !setup.by && hand2 !== "finger") { hand2 = "finger"; for (const k of ["mouse", "finger"]) { const yes = k === "finger"; yes ? on.add(k) : on.delete(k); pick.set(k, yes); } } return trial(at, now); }
        if (!run) return;
        const dev = m.DEVICES[run.device], r = run.rings[run.k], to = run.places[run.i];
        if (kind !== dev.kind) { if (!wrong++ || wrong % 4 === 0) odds(dev.kind === "stick" ? "This run is for the stick. Push the pointer onto the target and press A." : dev.kind === "keys" ? "This run is for the keys. Hold the arrows, and press Space on the target." : `This run is for the ${low(dev.name)}.`); return; }
        if (!run.i) { if (Math.hypot(at[0] - to[0], at[1] - to[1]) > r.w / 2) return; since = now; run.i = 1; field.light(1); return; }
        const j = m.judge(run.places[run.i - 1], to, at, r.w);
        if (j.early) return odds("That tap came less than half way across. It doesn't count, and the clock goes on.");
        if (odd) plain();
        run.taps.push({ order: run.k + 1, ...r, tap: run.i, ms: now - since, along: j.along, across: j.across, hit: j.hit }); st.set(now - since); sm.set(run.taps.filter(q => !q.hit).length); since = now; field.mark(at, j.hit);
        if (run.i < p.n) return field.light(++run.i);
        run.k++; if (run.k < run.rings.length) return lay(); finish();
    }

    function finish() {
        const { device, taps } = run, turns = test.turns, same = runs.filter(q => q.device === device).length, missed = taps.filter(q => !q.hit).length, real = controls.source.kind === "real", dev = m.DEVICES[device];
        runs.push({ id: JSON.stringify(p), turns, device, name: dev.name + (setup.who ? `, ${setup.who}` : same ? ` ${same + 1}` : ""), how: dev.kind === "stick" ? controls.source.label || controls.source.name : "", real, who: setup.who || "", code: setup.code || "", px: field.px, taps, rows: m.rings(p).map(q => ({ ...m.tally(q, taps.filter(z => z.name === q.name)), name: q.name })) });
        test.at++; sheet(); const next = test.turns[test.at], much = missed > most() * 2.5;
        ready(`${dev.name}: ${missed} of ${taps.length} missed.${much ? ` Aim for about ${most()}, a little slower.` : ""}${next ? ` Next the ${low(name(next.device))}.` : setup.who ? "" : " All done."}`, "good"); check();
    }

    // The pointer of a stick or of the arrow keys. It is read more often than the screen draws, because a press between two pictures would come late.
    leave.push(controls.every(4, () => {}));
    hear("frame", (s, now) => {
        const dt = Math.min(0.05, (now - last) / 1000); if (dt <= 0) return; last = now;
        const dev = run ? m.DEVICES[run.device] : m.DEVICES[deal()[test.at]?.device] || m.DEVICES.stick; if (run && !dev.top) return;
        let x = 0, y = 0;
        if (held.size) { const a = [...held], u = a.reduce((q, k) => [q[0] + ({ ArrowLeft: -1, ArrowRight: 1 }[k] || 0), q[1] + ({ ArrowDown: -1, ArrowUp: 1 }[k] || 0)], [0, 0]), d = Math.hypot(...u) || 1, push = Math.min(1, 0.35 + (now - held.since) / 800); x = u[0] / d * push; y = u[1] / d * push; }
        else if (dev.kind !== "keys") { const right = Math.hypot(s.rx, s.ry) > Math.hypot(s.lx, s.ly); x = right ? s.rx : s.lx; y = right ? s.ry : s.ly; }
        const [vx, vy] = m.drive(x, y, dev.top ? dev : m.DEVICES.stick); if (vx || vy) field.move(vx * dt, vy * dt);
    });
    const press = () => { if (run || t) { if (field.pointer) tap(field.at, performance.now(), run && m.DEVICES[run.device].kind === "keys" ? "keys" : "stick"); } else if (m.DEVICES[deal()[test.at]?.device]?.top) begin(); };
    hear("press", k => { if (["a", "lb", "rb", "lt", "rt"].includes(k) && !(run && m.DEVICES[run.device].kind === "keys")) press(); });
    listen("keydown", e => {
        if (!e.target.matches?.(".target-field, .pad-stick")) return;
        if (e.key.startsWith("Arrow") && !e.ctrlKey && !e.altKey) { if (!held.size) held.since = performance.now(); held.add(e.key); e.preventDefault(); e.stopPropagation(); }
        else if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); press(); }
    }, true);
    listen("keyup", e => { held.delete(e.key); }, true); listen("blur", () => held.clear());

    sheet(); wrong = 0;
    if (tried || setup.who) ready(); else { t = { k: 0, i: 0, places: m.ring(9, 8), ms: [[], []] }; field.show(t.places, 2); field.light(0, true); turn.textContent = "Two devices, and a word that draws which one goes first."; how.hidden = true; tell("Tap what glows."); }
    check();
}

/* ---- Results and Example: the same chart for one's own times and for others' ---- */

const EXAMPLES = [
    { name: "Stylus, 1954", rows: m.FITTS, unit: "inches", say: "Paul Fitts had people tap back and forth between two plates with a stylus. These are his mean times for 16 pairs of plates." },
    { name: "Stick, made up", rows: m.MADE_UP, unit: "pixels", say: "Nobody tapped these. The numbers are made up, for practice, and close to what a stick gives." },
];
const RANGE = { stick: ["sticks", 1.5, 2.4], mouse: ["mice", 3.7, 4.9], trackpad: ["trackpads", 1.0, 2.9] };     // published bits a second, facts 15.4
const TONE = ["ember", "cold", "good", "text2"], AXIS = { d: "Distance", r: "Distance ÷ width", id: "ID" };
const nice = (v, most) => [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000].find(s => v / s <= most) || 10000;

const results = () => analyze(false), example = () => analyze(true);
function analyze(ex) {
    const ui = build(false), { tell } = ui, sets = ex ? EXAMPLES : [...runs.slice(-8), { ...EXAMPLES[0], other: true }];
    if (!ex && !runs.length) {
        ui.stats.remove(); ui.box.className = "target-draw"; tell("No times yet."); const list = el("div", "row", ui.panel); el("p", "quiet", ui.panel, "Measure takes about five minutes with two devices. Example has the numbers of 1954 and leads to the same chart."); button(list, "Measure", () => go("measure"), "ember"); button(list, "Example", () => go("example"));
        tasks(ui.steps, [{ text: "Measure your own times, or open Example." }]); sharpCanvas(ui.box, (g, w, h) => { const c = colors(), k = Math.min(w, h) / 19; for (const [x, y] of m.ring(9, 16).slice(0, -1)) disc(g, w / 2 + x * k, h / 2 - y * k, k, c, false, 0.7); }); return;
    }
    let along = m.ALONG[setup.x] ? setup.x : "d", front = Math.min(sets.length - 1, Math.max(0, ex ? +(setup.set || 1) - 1 : sets.length - 2)), hits = false; const on = new Set((setup.show ?? "l").split("")), seen = new Set([along]); if (ex) on.delete("o");
    ui.box.className = "target-draw target-stack";
    const chart = new Chart(el("div", "", ui.box), { x: { min: 0, max: 18, step: 2 }, y: { min: 0, max: 800, step: 100, name: "Mean time", unit: "ms" } }), under = el("div", "target-under", ui.box), rest = new Chart(under, { x: { min: 0, max: 18, step: 2 }, y: { min: -50, max: 50, step: 25, name: "Residual", unit: "ms" } });
    const cloud = el("div", "target-draw", ui.box), again = sharpCanvas(cloud, (g, w, h) => { if (hits) drawHits(g, w, h, sets[front]); });
    const s1 = stat(ui.stats, "Slope, ms/bit", { digits: 1, tone: "live" }), s2 = stat(ui.stats, "Intercept, ms", { digits: 1 }), s3 = stat(ui.stats, "R²", { digits: 3 });
    const own = sets.filter(q => !q.other), more = el("div", "stats"), s4 = stat(more, "Throughput", { digits: 2, unit: "bits/s" }), s5 = stat(more, "Missed", { digits: 0 }); if (!ex) ui.stats.after(more);

    if (own.length > 1) choice(ui.panel, "The numbers of", own.map((q, i) => [i, q.name]), front, i => { front = +i; if (ex) keep({ set: front ? front + 1 : null }); draw(); check(); });
    choice(ui.panel, "Along the bottom", Object.entries(AXIS), along, k => { along = k; seen.add(k); keep({ x: k === "d" ? null : k }); draw(); check(); });
    chips(ui.panel, "Show in the chart", [["l", "Line"], ["r", "Residuals"], ...(ex ? [["b", "Both"]] : [["t", "Every tap"], ["o", "1954"]])], on, (k, v) => { v ? on.add(k) : on.delete(k); keep({ show: [...on].join("") || "0" }); draw(); check(); });
    if (!ex) { const b = button(el("div", "row tight", ui.panel), "Show the hits", () => { hits = !hits; b.textContent = hits ? "Show the chart" : "Show the hits"; draw(); check(); }); button(b.parentNode, "Save every tap", () => save()); }
    const note = el("p", "quiet", ui.panel);

    const check = tasks(ui.steps, ex ? [
        { text: "Find two dots at nearly the same height. What do their plates share?", hint: "A large dot is a wide plate." },
        { text: "Put Distance ÷ width along the bottom. What do the dots do?", done: () => seen.has("r") },
        { text: "Put ID there. Compare the three values of R².", done: () => seen.has("id") },
        { text: "Turn on Residuals. Where do the points lie above the line?", done: () => on.has("r") },
        { text: "Look at the made-up stick. How much steeper is its line?", done: () => front === 1 },
    ] : [
        { text: "Find two dots at nearly the same height. What do their targets share?", hint: "A large dot is a large target." },
        { text: "Put Distance ÷ width along the bottom. What do the dots do?", done: () => seen.has("r") },
        { text: "Put ID there. Compare the three values of R².", done: () => seen.has("id") },
        { text: "Turn on Residuals. Which target does your line fit worst?", done: () => on.has("r") },
        { text: own.length > 1 ? "Compare the slopes. What does the difference cost at 4 bits?" : "Turn on 1954. Which line is steeper, and by how much?", done: () => own.length > 1 ? false : on.has("o") },
    ], { keep: true });

    /* Of one's own runs the chart has all devices of the same person, or the latest runs if that person had only one device. */
    function shown() {
        if (ex) return sets.filter((q, i) => i === front || (on.has("b") && along !== "d"));
        const me = sets[front], same = own.filter(q => q.turns === me.turns), near = same.length > 1 ? same : [...new Set([me, ...[...own].reverse()])].slice(0, 3); return sets.filter(q => near.includes(q) || (q.other && on.has("o")));
    }
    function draw() {
        const list = shown(), place = q => ex ? sets.indexOf(q) : q.other ? 3 : list.indexOf(q), f = m.line(sets[front].rows, along), X = m.ALONG[along], steps = new Set(sets[front].rows.map(X)).size, far = Math.max(...list.flatMap(q => q.rows.map(X))), tapsOn = on.has("t") && !ex, high = Math.max(...list.flatMap(q => q.rows.map(r => r.ms)), ...(tapsOn ? list.flatMap(q => (q.taps || []).map(t => t.ms)).sort((a, b) => a - b).slice(0, -1) : []));
        const xs = nice(far * 1.06, along === "id" ? 8 : 9), ys = nice(high * 1.08, 7), axis = { min: 0, max: along === "id" ? Math.ceil(far + 0.2) : Math.ceil(far * 1.06 / xs) * xs, step: xs, digits: 0, name: AXIS[along], unit: along === "id" ? "bits" : along === "d" ? (ex ? sets[front].unit : "units") : "" };
        chart.axis(axis, { max: Math.ceil(high * 1.08 / ys) * ys, step: ys, digits: 0 });
        const L = [], ends = [];
        for (const q of list) {
            const i = place(q), color = TONE[q.other ? 3 : i], mine = q === sets[front], g = m.line(q.rows, along), wide = Math.max(...q.rows.map(r => r.w)), at = v => g.start + g.slope * v, a = Math.min(...g.points.map(p => p[0])), z = Math.max(...g.points.map(p => p[0]));
            if (tapsOn) for (const hit of [true, false]) L.push({ kind: "dots", color, r: 2.5, alpha: mine ? 0.55 : 0.25, open: !hit, wide: 1.5, points: (q.taps || []).filter(t => t.hit === hit).map(t => [X(t), t.ms]) });
            if (on.has("l") && a < z) L.push({ kind: "line", color, dash: true, wide: 2, alpha: 0.6, points: [[0, at(0)], [a, at(a)]] }, { kind: "line", color, wide: mine ? 3 : 2, points: [[a, at(a)], [z, at(z)]] });
            for (const w of new Set(q.rows.map(r => r.w))) L.push({ kind: "dots", color, r: 3.5 + 5 * Math.sqrt(w / wide), open: i % 2 === 1, wide: 2.75, points: q.rows.filter(r => r.w === w).map(r => [X(r), r.ms]) });
            const last = q.rows.reduce((s, r) => X(r) > X(s) || (X(r) === X(s) && r.ms > s.ms) ? r : s); if (list.length > 1) ends.push({ kind: "label", color, at: [X(last), Math.max(last.ms, at(X(last)))], text: q.name, align: "right", dx: -10, dy: -10 });
        }
        ends.sort((a, b) => b.at[1] - a.at[1]).forEach((q, i) => { const up = ends[i - 1]; if (up && up.at[1] - q.at[1] < high * 0.09) q.dy = up.dy < 0 ? 24 : up.dy + 18; }); L.push(...ends);
        chart.layers = L; const most = Math.max(...f.rest.map(p => Math.abs(p[1]) || 0)) * 1.15 || 1, big = nice(most, 2), top = Math.ceil(most / big) * big;
        rest.axis({ ...axis }, { min: -top, max: top, step: big, digits: 0 }); rest.layers = [{ kind: "stems", color: TONE[place(sets[front])], r: 5, wide: 2.25, points: steps > 1 ? f.rest : [] }];
        chart.root.hidden = hits; cloud.hidden = !hits; under.hidden = hits || !on.has("r") || steps < 3; again();
        s1.set(along === "id" ? f.slope : null); s2.set(along === "id" ? f.start : null); s3.set(steps > 2 ? f.r2 : null);
        const share = `${fmt(f.r2 * 100, 1)}%`, sign = f.start < 0 ? "−" : "+", who = sets[front], tp = who.taps && who.rows.reduce((s, r) => s + (r.tp || 0), 0) / who.rows.length;
        if (hits) { const k = RANGE[who.device]; tell(`${who.name}: ${fmt(tp, 1)} bits a second.${k ? ` Published tests of ${k[0]}: ${fmt(k[1], 1)} to ${fmt(k[2], 1)}.` : ""}`); }
        else if (steps < 2) tell(`${who.name}: ${ms(who.rows.reduce((s, r) => s + r.ms, 0) / who.rows.length)} on average. A line needs rings with other ways or widths.`);
        else if (steps < 3) tell(`${along === "id" ? `Time = ${fmt(f.slope, 1)} × ID ${sign} ${fmt(Math.abs(f.start), 1)} ms. ` : ""}Two points always lie on one line. A third one tests it.`);
        else tell(along === "id" ? `Time = ${fmt(f.slope, 1)} × ID ${sign} ${fmt(Math.abs(f.start), 1)} ms. The line explains ${share} of the variation.` : `A line over ${low(AXIS[along])} explains ${share} of the variation.`);
        if (!ex) { s4.set(tp); s5.set(`${who.taps.filter(q => !q.hit).length} of ${who.taps.length}`); }
        note.textContent = ex ? who.say : hits ? "The way came from the left. The spread is the standard deviation along the way. A width of 4.133 spreads holds 96 of 100 hits. That is the effective width, and throughput uses it." : along === "id" ? "ID is the base-2 logarithm of distance ÷ width + 1." : who.how ? `${who.name}: ${low(who.how)}.` : "";
        chart.label = `Scatterplot of mean time against ${low(AXIS[along])}, ${who.name}. ${who.rows.length} points, from ${ms(Math.min(...who.rows.map(r => r.ms)))} to ${ms(Math.max(...who.rows.map(r => r.ms)))}. ${steps < 2 ? "" : `The line starts at ${fmt(f.start, 0).replace("−", "minus ")} and rises by ${fmt(f.slope, 1)} for each step.${steps < 3 ? "" : ` R squared ${fmt(f.r2, 3)}.`}`}`;
        rest.label = `Residuals: ${f.rest.map(p => `${fmt(p[0], 2)}: ${fmt(p[1], 0).replace("−", "minus ")}`).join(", ")}.`; sheet(who, f);
    }

    function sheet(who, f) {
        ui.table.replaceChildren(); ui.table.className = ""; const D = who.rows.every(r => Number.isInteger(r.w)) ? 0 : 2;
        const table = new Readings(ui.table, { title: who.name, names: ex ? null : i => who.rows[i].name, file: "target-" + low(who.name).replace(/\W+/g, "-"), removable: false, columns: [{ key: "d", name: "D", csv: "distance", digits: 0 }, { key: "w", name: "W", csv: "width", digits: D }, ...(hits ? [] : [{ key: "id", name: "ID", csv: "ID (bits)" }, { key: "ms", name: "ms", csv: "mean time (ms)", digits: 0 }, { key: "rest", name: "residual", csv: `residual over ${low(AXIS[along])} (ms)`, digits: 0 }]), ...(hits ? [{ key: "spread", name: "spread" }, { key: "we", name: "eff. W", csv: "effective width" }, { key: "tp", name: "bits/s" }, { key: "misses", name: "missed", digits: 0 }] : [])] });
        ui.table.classList.add("target-tight"); table.set(who.rows.map((r, i) => ({ ...r, id: r.id ?? m.bits(r.d, r.w), rest: Number.isFinite(f.rest[i][1]) ? f.rest[i][1] : null }))); table.bar.lastChild.hidden = true;
    }

    /* Each target once, with all its hits turned so that the way comes from the left. */
    function drawHits(g, w, h, who) {
        const c = colors(), D = [...new Set(who.rows.map(r => r.d))], W = [...new Set(who.rows.map(r => r.w))].sort((a, b) => b - a), cw = w / D.length, ch = h / W.length, reach = Math.max(...who.rows.map(r => r.w / 2), ...who.taps.map(q => Math.hypot(q.along, q.across))) * 1.08, k = Math.min(cw / 2 - 12, (ch - 52) / 2) / Math.min(reach, Math.max(...W) * 1.1);
        g.textAlign = "center"; g.textBaseline = "alphabetic";
        for (const r of who.rows) {
            const x = (D.indexOf(r.d) + 0.5) * cw, y = W.indexOf(r.w) * ch + (ch - 40) / 2 + 4; disc(g, x, y, r.w / 2 * k, c); g.strokeStyle = c.text3; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x - r.w / 2 * k - 26, y); g.lineTo(x - r.w / 2 * k - 8, y); g.lineTo(x - r.w / 2 * k - 13, y - 4); g.moveTo(x - r.w / 2 * k - 8, y); g.lineTo(x - r.w / 2 * k - 13, y + 4); g.stroke();
            for (const q of who.taps.filter(z => z.name === r.name)) mark(g, x + q.along * k, y - q.across * k, q.hit, c, 3.5);
            g.fillStyle = c.text; g.font = '600 14px "Segoe UI", system-ui, sans-serif'; g.fillText(`${r.name}: ${r.d} away, ${r.w} wide`, x, y + (ch - 40) / 2 + 14); g.fillStyle = c.text2; g.font = '400 13.5px "Segoe UI", system-ui, sans-serif'; g.fillText(`spread ${fmt(r.spread)}`, x, y + (ch - 40) / 2 + 31);
        }
    }

    function save() {
        const t = new Readings(el("div"), { file: "target-every-tap", max: 1e5, columns: [["who", "person"], ["code", "word"], ["run", "device"], ["how", "controller"], ["order", "ring in order", 0], ["name", "ring"], ["d", "distance"], ["w", "width"], ["id", "ID (bits)", 3], ["tap", "tap", 0], ["ms", "time (ms)", 1], ["hit", "hit", 0], ["along", "along (units)", 3], ["across", "across (units)", 3], ["px", "pixels in a unit", 1]].map(([key, csv, digits]) => ({ key, name: csv, digits })) });
        t.rows = runs.flatMap(r => r.taps.map(q => ({ ...q, hit: +q.hit, who: r.who, code: r.code, run: r.name, how: r.how, px: r.px }))); t.save();
    }
    draw(); check();
}

/* ---- Plan: a study of one's own (project P8) ---- */

function planning() {
    const ui = build(false), { tell } = ui; ui.box.className = "target-draw"; const line = new Chart(el("div", "target-under", stage), { x: { min: 0, max: 7, step: 1, name: "ID of each ring", unit: "bits" }, y: { min: 0, max: 1, step: 1, hide: true }, label: "The difficulty of each ring" }); let opened = false, people = Math.max(1, Math.min(60, +setup.people || 6));
    const s1 = stat(ui.stats, "Rings", { digits: 0 }), s2 = stat(ui.stats, "Taps each", { digits: 0 }), s3 = stat(ui.stats, "Minutes each", { digits: 0 });
    const field = (label, key, value) => { const f = el("form", "pair even", ui.panel), l = el("label", "", f); el("span", "", l, label); const q = el("input", "", l); q.value = value; q.maxLength = 24; q.autocomplete = "off"; const set = () => { keep({ [key]: q.value.trim() }); draw(); }; f.addEventListener("submit", e => { e.preventDefault(); set(); }); q.addEventListener("change", set); return q; };
    field("Distances", "d", plan().d.join(" ")); field("Widths", "w", plan().w.join(" "));
    const box = el("div", "", ui.panel); slider(box, "Taps", { min: 3, max: 25, step: 2, value: plan().n, digits: 0, slim: true }, v => { keep({ n: v === 9 ? null : v }); draw(); }); slider(box, "People", { min: 1, max: 60, step: 1, value: people, digits: 0, slim: true }, v => { people = v; keep({ people: v }); draw(); });
    const on = new Set(devices()), all = Object.keys(m.DEVICES), pick = chips(ui.panel, "Devices to compare", all.map(k => [k, name(k)]), on, (k, yes) => { yes ? on.add(k) : on.delete(k); if (!on.size || on.size > 3) { yes ? on.delete(k) : on.add(k); pick.set(k, !yes); return; } keep({ by: all.filter(q => on.has(q)).join() }); draw(); });
    field("Code word", "code", setup.code || ""); const how = el("p", "quiet", ui.panel); how.hidden = true;
    const check = tasks(ui.steps, [
        { text: "Set your distances and widths. Spread the IDs from about 1.5 to 4 bits or more.", done: () => { const a = m.rings(plan()).map(q => q.id); return !!(setup.d || setup.w) && Math.min(...a) < 2 && Math.max(...a) >= 4; } },
        { text: "Pick what you compare. Two is enough for a first study.", hint: `Fast stick has twice the top speed, ${m.DEVICES.fast.top} units a second. Straight stick grows evenly with the push.`, done: () => !!setup.by },
        { text: "Type a code word. It mixes the rings for every person. The devices take turns at going first.", done: () => !!setup.code },
        { text: "Press Copy link at the top. The link opens this plan on another computer." },
        { text: "Be person 1 yourself and press Open. A trial run finds what is unclear.", done: () => opened },
    ], { keep: true });
    const row = el("form", "pair even", ui.panel), wl = el("label", "", row); el("span", "", wl, "Person"); const wq = el("input", "", wl); wq.value = +setup.who || 1; wq.maxLength = 2; wq.inputMode = "numeric"; wq.autocomplete = "off"; el("button", "ember", row, "Open").type = "submit";
    row.addEventListener("submit", e => { e.preventDefault(); opened = true; check(); keep({ who: Math.max(1, Math.min(60, Math.round(+wq.value) || 1)) }); go("measure"); });
    let p = plan(); const again = sharpCanvas(ui.box, (g, w, h) => {
        const c = colors(), all = m.rings(p), cols = Math.min(all.length, Math.ceil(Math.sqrt(all.length * w / h))), rows = Math.ceil(all.length / cols), cw = w / cols, ch = h / rows, k = Math.min(cw - 10, ch - 34) / span(p); g.textAlign = "center";
        g.font = '600 13.5px "Segoe UI", system-ui, sans-serif'; const words = q => `${q.name}: ${q.d} away, ${q.w} wide`, fits = all.every(q => g.measureText(words(q)).width < cw - 8);
        all.forEach((q, i) => { const x = (i % cols + 0.5) * cw, y = Math.floor(i / cols) * ch + (ch - 24) / 2 + 4; m.ring(p.n, q.d).slice(0, -1).forEach(([a, b], z) => disc(g, x + a * k, y - b * k, q.w * k / 2, c, z === 0)); g.fillStyle = c.text; g.fillText(fits ? words(q) : `${q.name}: ${q.d} / ${q.w}`, x, (Math.floor(i / cols) + 1) * ch - 9); });
    });
    function draw() {
        p = plan(); again(); const all = m.rings(p), by = devices(), TP = { mouse: 4.3, stick: 1.9, trackpad: 1.9 };      // the middle of the published ranges
        const time = by.reduce((s, k) => s + all.reduce((a, q) => a + p.n * q.id / (TP[k] || 1.9) + 4, 0), 0) / 60;
        s1.set(all.length); s2.set(all.length * (p.n + 1) * by.length); s3.set(`about ${Math.ceil(time)}`); line.axis({ max: Math.ceil(Math.max(...all.map(q => q.id)) + 0.3) });
        const near = []; for (const q of [...all].sort((a, b) => a.id - b.id)) { const g = near.at(-1); if (g && q.id - g.id < 0.12) g.names.push(q.name); else near.push({ id: q.id, names: [q.name] }); }
        line.layers = [{ kind: "stems", color: "cold", r: 6, points: all.map(q => [q.id, 0.45]) }, ...near.map(q => ({ kind: "label", color: "cold", at: [q.id, 0.45], text: q.names.join(" "), align: "center", dx: 0, dy: -12 }))];
        tell(`${by.map(name).join(" against ")}. IDs from ${fmt(Math.min(...all.map(q => q.id)))} to ${fmt(Math.max(...all.map(q => q.id)))} bits.`);
        ui.table.replaceChildren(); ui.table.className = ""; const table = new Readings(ui.table, { title: "Order for each person", names: i => i + 1, file: "target-orders", removable: false, columns: by.map((_, i) => ({ key: "o" + i, name: ["first", "second", "third"][i] })) }); ui.table.classList.add("target-tight");
        table.set(Array.from({ length: people }, (_, i) => Object.fromEntries(m.draw(p, by, setup.code || some, i + 1).map((q, k) => ["o" + k, `${name(q.device)} ${q.rings.map(r => r.name).join("")}`])))); table.bar.lastChild.hidden = true; check();
    }
    draw();
}

const DO = { measure, results, example, plan: planning };
let doing = DO[setup.do] ? setup.do : "measure";
function go(what) { doing = what; keep({ do: what === "measure" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body && what !== "measure") c.focus({ preventScroll: true }); }
DO[doing]();
Object.assign(globalThis.lab ||= {}, { controls, runs, model: m });                  // so that a test, or a curious student, can play it from the console
