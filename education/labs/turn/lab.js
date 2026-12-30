/* The turn lab: a sensor says how fast, and a sum says how far. Three things to do: turn a controller and watch the area under its
   rate, add up a rate that is known exactly, and let the sensor lie still until its small error has become a large angle. */

import { Controls } from "../lib/input.js";
import { Readings } from "../lib/readings.js";
import { calm } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, pairField, tasks, top, say, fmt } from "../lib/ui.js";
import { Dial, Graph } from "./draw.js";
import { Sensor, canPhone, canWire } from "./sensor.js";
import { rate, EXACT, RULES, slices, total, READS, SHOW, swing, swung, taken, still, mean } from "./model.js";

const controls = new Controls(), sensor = new Sensor(controls); top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), FIVE = 5, MINUTE = 60, REST = 5, short = (v, d = 3) => fmt(v, d).replace(/\.?0+$/, "");
let leave = [], view = () => ({}), rest = null, less = false;    // rest: what the sensor read when it lay still. less: whether that is taken away
const hear = (what, fn) => leave.push(controls.on(what, fn));

/* The parts every activity has: a line of words, numbers, settings, steps, a table. */
function build() {
    for (const f of leave) f(); leave = []; sensor.onChange = null;
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage); word.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["record", "Turn it"], ["known", "Add it up"], ["drift", "Lie still"]], doing, go).root.querySelector("legend").className = "vh";
    return { stats: el("div", "stats", hand), panel: el("div", "panel", hand), steps: el("div", "", notes), table: el("div", "", notes), tell(text, kind = "") { if (word.textContent !== text) word.textContent = text; word.className = "word " + kind; } };
}

/* A number, the controller on its ring, a number. */
function ring(left, right, options) {
    const row = el("div", "turn-top", stage), num = ([name, unit, tone, sign = ""]) => { const b = el("div", "turn-num " + tone, row), n = el("span", "", b, name), v = el("b", "", b, "\u2013"); el("small", "", b, unit); const put = (e, t) => { if (e.textContent !== t) e.textContent = t; }; return Object.assign(x => put(v, x === null ? "\u2013" : fmt(x, 1) + sign), { title: t => put(n, t) }); };
    const a = num(left), dial = new Dial(el("div", "", row), { controls, look: setup.pad || "ps", ...options }), b = num(right); leave.push(() => dial.remove());
    return [a, dial, b];
}
const graphs = only => el("div", "turn-graphs" + (only ? " only" : ""), stage);

/* A phone or a PlayStation controller in place of the one on the screen. */
function real(after) {
    const p = el("div", "panel turn-more", hand); p.style.marginTop = "0"; el("h2", "", p, "A real sensor"); const text = el("p", "quiet", p), row = el("div", "row tight", p); row.style.marginTop = "8px";
    const show = note => {
        row.replaceChildren(); const one = canPhone() || canWire();
        text.textContent = sensor.real ? `${sensor.name} is the sensor now. Lay it flat, front up.` : note || (one ? "Turn it on the table, front up." : "A phone can be the sensor too, or a PlayStation controller in Chrome or Edge on a computer.");
        const use = (t, how) => button(row, t, async e => { e.currentTarget.disabled = true; const note = await sensor[how](); if (note) { show(note); say(note, true); } });
        if (sensor.real) button(row, "Stop using it", () => sensor.stop()); else { if (canPhone()) use("Use this phone", "phone"); if (canWire()) use("Use a PlayStation controller", "controller"); }
        after?.();
    };
    sensor.onChange = () => { rest = null; less = false; show(); }; show(); return p;
}

/* ---- Turn it: the angle on the ring and the area under the rate ---- */

function record() {
    const ui = build(), [angle, dial, area] = ring(["Angle on the ring", "how far it turned", "", "\u00b0"], ["Area under the curve", "degrees per second \u00d7 seconds", "live"]);
    const graph = new Graph(el("div", "", graphs()), { x: { max: SHOW, step: 0.5 }, y: { min: 0, max: 100, step: 20 }, label: "The turning rate over time" });
    const used = stat(ui.stats, "Readings used", { digits: 0 }), wide = stat(ui.stats, "Each lasts", { digits: 3, unit: "s" }), off = stat(ui.stats, "Off by", { digits: 1, unit: "\u00b0" });
    let every = [1, 5, 20].includes(+setup.every) ? +setup.every : 1, goal = Math.max(-360, Math.min(360, +setup.deg || 90)), take = null, typed = null, back = false; const seen = new Set();

    const row = el("div", "row tight", ui.panel); button(row, "Turn it for me", () => { seen.add("asked"); begin("show"); }, "ember");
    const deg = slider(ui.panel, "Turn it by", { min: -180, max: 180, step: 5, value: goal, digits: 0, unit: "\u00b0", slim: true }, v => { goal = v; keep({ deg: v === 90 ? null : v }); }); deg.root.style.marginTop = "6px"; deg.root.style.setProperty("--name", "4.6em");
    const which = choice(el("div", "", ui.panel), "Use", [[1, "Every reading"], [5, "Every 5th"], [20, "Every 20th"]], every, v => { every = +v; keep({ every: every === 1 ? null : every }); if (take) { draw(); if (!take.on) note(); } }); which.root.style.marginTop = "8px";
    const live = real(() => { if (take?.by === "sensor") { take = null; clear(); } }), box = el("div", "", live);
    const start = button(box, "Record 5 seconds", () => begin("sensor"), "ember"), true_ = pairField(box, ["It turned"], v => { typed = v; if (take && !take.on) { draw(); note(); } }); true_.root.querySelector("button").textContent = "Compare"; true_.root.querySelector("input").value = ""; start.style.margin = true_.root.style.margin = "10px 0 0";
    const table = new Readings(ui.table, { title: "Turns", file: "turns", empty: "Every turn leaves a line here.", columns: [{ key: "a", name: "turned", digits: 1 }, { key: "e", name: "readings" }, { key: "s", name: "area", digits: 1 }, { key: "d", name: "off by", digits: 1 }] });
    const check = tasks(ui.steps, [
        { text: "Press Turn it for me. Watch the two numbers.", done: () => seen.has("asked") && seen.has("show") },
        { text: "Turn it yourself. Drag the controller around on its ring.", hint: "The left stick of a real controller turns it too. How far you push is how fast it turns.", done: () => seen.has("hand") },
        { text: "Turn it to the left and back again. What does the area say?", done: () => back },
        { text: "Use every 20th reading. What changes?", done: () => every === 20 && take && !take.on },
        { text: "Why is the area the angle? Look at the units on the two axes." },
    ]);

    const titled = () => area.title(every > 1 ? "Area of the rectangles" : "Area under the curve");
    function clear() { titled(); graph.set({ slices: [], curve: null, dots: null, now: null }); angle(null); area(null); used.set(null); wide.set(null); off.set(null); dial.set(0); ui.tell("Turn the controller. What do the two numbers do?"); }
    function begin(by) {
        const base = by === "show" || by === "sensor" ? 0 : dial.angle, body = { a: base, w: 0, to: base, t: 0 };
        take = { by, base, body, on: true, list: [], long: by === "show" ? SHOW : FIVE, born: performance.now(), k: goal / 90, truth: by === "sensor" ? null : 0, notes: new Set() }; typed = null;
        graph.x.max = take.long; graph.x.step = by === "show" ? 0.5 : 1; ui.tell(by === "show" ? "The controller turns. Watch the two numbers." : by === "sensor" ? "Five seconds. Turn it now." : "Five seconds. Turn it, and watch the area."); draw(0);
    }

    /* The controller on the screen follows the hand on a soft spring, so its rate has no jumps. A stick sets the rate itself. */
    function follow(t) {
        const b = take.body, d = 1 / READS / 4; let i = Math.round(b.t / d);
        for (; i * d <= t; i++) { if (i % 4 === 0) take.list.push([i / 4 / READS, b.w]); b.w += (take.by === "stick" ? (-180 * controls.state.lx - b.w) * 14 : (b.to - b.a) * 150 - b.w * 24.5) * d; b.a += b.w * d; }
        b.t = i * d; take.truth = b.a - take.base; take.far = Math.max(take.far || 0, Math.abs(take.truth)); dial.set(b.a, { base: take.base });
    }

    function draw(t = null) {
        const list = take.list, S = taken(list, every), sum = total(S), high = list.reduce((m, q) => Math.max(m, Math.abs(q[1])), 0), low = list.reduce((m, q) => Math.min(m, q[1]), 0) < -Math.max(3, high * 0.04), top = [100, 200, 400, 800, 1600, 3200].find(v => v >= high) || 6400;
        Object.assign(graph.y, { max: top, min: low ? -top : 0, step: top * (low ? 0.5 : top === 100 || top === 200 ? 0.2 : 0.25) });
        graph.set({ slices: S, edges: every > 1, curve: list, wide: every > 1 ? 2 : 3, dots: every > 1 ? S.map(q => [q.l, q.a]) : null, now: t });
        const truth = take.by === "sensor" ? typed : take.truth; if (take.by === "sensor") dial.set(sum);
        angle(truth); area(sum); titled(); used.set(S.length || null); wide.set(S.length ? S[0].r - S[0].l : null); off.set(take.on || truth === null ? null : sum - truth);
    }

    function finish() {
        take.on = false; if (take.by === "show") take.truth = swung(SHOW) * take.k; if (Math.max(take.far || 0, Math.abs(take.truth)) > 20 || take.by === "sensor") seen.add(take.by === "show" ? "show" : "hand"); if (take.by !== "show" && take.far > 30 && Math.abs(take.truth) < 12) back = true;
        draw(); note(); if (take.by === "sensor") say(`${sensor.speed} readings a second.`);
    }

    /* A line of words and a line in the table for this turn and these readings. */
    function note() {
        const a = take.by === "sensor" ? typed : take.truth, s = total(taken(take.list, every)), some = every === 1 ? "" : `Every ${every}th reading: `;
        ui.tell(a === null ? `${some || "The "}${some ? "the " : ""}area says ${fmt(s, 1)} degrees. How far did it really turn?` : some ? `${some}the area is ${fmt(s, 1)}. The controller turned ${fmt(a, 1)} degrees.` : `The controller turned ${fmt(a, 1)} degrees. The area is ${fmt(s, 1)}${fmt(a, 1) === fmt(s, 1) ? " too" : ""}.`);
        const key = `${every} ${a}`; if (!take.notes.has(key)) { take.notes.add(key); table.add({ a: a ?? "?", e: every === 1 ? "all" : `every ${every}th`, s, d: a === null ? "" : s - a }, true); } check();
    }

    hear("frame", (s, now) => {
        if (!take?.on) return; const t = Math.max(0, Math.min(take.long, (now - take.born) / 1000));
        if (take.by === "show") { for (let i = take.list.length; i <= t * READS + 1e-6; i++) take.list.push([i / READS, swing(i / READS) * take.k]); take.truth = swung(take.list.at(-1)[0]) * take.k; dial.set(take.truth); } else if (take.by !== "sensor") follow(t);
        if (t >= take.long) finish(); else draw(t);
    });
    leave.push(sensor.on((time, w) => { if (take?.on && take.by === "sensor") { take.first ??= time; const t = (time - take.first) / 1000; if (t <= FIVE) take.list.push([t, w - (less ? rest : 0)]); } }));
    dial.onTurn = (to, fresh) => { const mine = () => take?.on && take.by === "hand"; if (fresh && !mine()) begin("hand"); if (mine()) take.body.to = to; };          // a hand that holds on after five seconds starts nothing new
    hear("state", s => { if (controls.source.kind === "real" && Math.abs(s.lx) > 0.25 && !take?.on) begin("stick"); });
    hear("press", k => { if (k === "a") begin(sensor.real ? "sensor" : "show"); });
    const watch = () => { box.hidden = !sensor.real; }; watch(); const told = sensor.onChange; sensor.onChange = () => { told(); watch(); };

    view = () => ({ on: !!take?.on, by: take?.by, turned: take?.truth, area: take ? total(taken(take.list, every)) : null, count: take?.list.length });
    clear();
    if (calm()) { begin("show"); for (let i = 0; i <= SHOW * READS; i++) take.list.push([i / READS, swing(i / READS) * take.k]); dial.set(goal); finish(); }
    else { const id = setTimeout(() => { if (!take) begin("show"); }, 700); leave.push(() => clearTimeout(id)); }
}

/* ---- Add it up: a rate that is known exactly, and four rules ---- */

function known() {
    const ui = build(), graph = new Graph(el("div", "", graphs(true)), { x: { max: 1, step: 0.25, digits: 2 }, y: { min: 0, max: 100, step: 20 }, label: "" });
    const sum = stat(ui.stats, "Sum", { unit: "\u00b0", tone: "live" }), exact = stat(ui.stats, "Real turn", { unit: "\u00b0", tone: "cold" }), off = stat(ui.stats, "Off by", { unit: "\u00b0" }); exact.set(EXACT);
    let n = Math.max(1, Math.min(512, Math.round(+setup.n) || 4)), rule = RULES.some(r => r[0] === setup.rule) ? setup.rule : "left", open = setup.sums === "1", solved = false, found = {};      // found: { 4: { left: -12.19 } }

    choice(ui.panel, "Rule", RULES, rule, v => { rule = v; keep({ rule: v }); draw(); });
    const many = slider(ui.panel, "Intervals", { min: 1, max: 512, step: 1, value: n, digits: 0, log: true }, v => set(v)); many.root.style.marginTop = "10px";
    const row = el("div", "row tight", ui.panel); button(row, "Twice as many", () => { set(Math.min(512, n * 2)); many.set(n); }); button(row, "Half as many", () => { set(Math.max(1, Math.round(n / 2))); many.set(n); });
    const own = el("div", "panel turn-check", hand), mine = pairField(own, ["Your sum"], judge); mine.root.querySelector("button").textContent = "Check"; mine.root.querySelector("input").value = ""; const free = button(mine.root, "Show the sums", () => { open = true; draw(); }); free.setAttribute("aria-pressed", "false");
    const table = new Readings(ui.table, { title: "Off by, in degrees", file: "sums", removable: false, empty: "Check a sum, then every rule you pick leaves its error here.", columns: [{ key: "n", name: "", csv: "intervals", digits: 0 }, ...RULES.map(([key, name]) => ({ key, name: name.toLowerCase() }))] }); table.onChange = rows => { if (!rows.length) found = {}; }; ui.table.classList.add("tight");
    const all = k => RULES.every(([r]) => found[k] && r in found[k]), check = tasks(ui.steps, [
        { text: `${n} ${n === 1 ? "piece lies" : "pieces lie"} under the curve. Add up the areas by hand, then check your sum.`, hint: `The rate times ${short(1 / n, 4)} seconds, once for each piece.${rule === "left" ? " The first one has no height." : ""}`, done: () => solved },
        { text: "Now look at all four rules. Which sums are too small?", done: () => Object.keys(found).some(all) },
        { text: "Take twice as many intervals. What happens to each error?", done: () => Object.keys(found).some(k => all(k) && all(2 * k)) },
        { text: "Predict two errors for 16 intervals, then look.", done: () => Object.keys(found[16] || {}).length > 1 },
        { text: "How many left rectangles until the error is under 0.1?", hint: "Type a number of intervals.", done: () => Object.values(found).some(q => Math.abs(q.left) < 0.1) },
    ]);
    const NAME = Object.fromEntries(RULES), set = v => { n = v; keep({ n }); draw(); };

    /* What a student typed as the sum, and which slip leads there. */
    function judge(v) {
        const S = slices(n, rule), s = total(S), w = short(1 / n, 4), near = (a, b, e) => Math.abs(a - b) <= e, other = RULES.find(([r]) => r !== rule && near(v, total(slices(n, r)), 0.06));
        if (near(v, s, 0.06)) { solved = open = true; draw(); return; }
        ui.tell(near(v, s * n, 0.6) && n > 1 ? `${short(v)} is the sum of the rates. Each one lasts only ${w} seconds.` : other ? `That is the ${NAME[other[0]].toLowerCase()} sum. This is the ${NAME[rule].toLowerCase()} one, and the dots show where it reads the rate.` : near(v, EXACT, 0.3) ? "60 is the real turn. What do the pieces under the curve come to?" : `${short(v)} is not it yet. Take each rate times ${w} seconds, then add.`, "bad");
    }

    function draw() {
        const S = slices(n, rule), s = total(S), d = s - EXACT, w = short(1 / n, 4), what = rule === "trap" ? "trapezoid" : "rectangle", dots = S.flatMap(q => rule === "trap" ? [[q.l, q.a]] : [[q.at[0], q.a]]); if (rule === "trap") dots.push([1, rate(1)]);
        if (open) { (found[n] ||= {})[rule] = d; table.set(Object.keys(found).map(Number).sort((a, b) => a - b).map(k => ({ n: k, ...found[k] }))); }
        sum.set(open ? s : null); off.set(open ? d : null); free.hidden = open;
        graph.set({ slices: S, edges: true, curve: rate, curveColor: "cold", missed: open ? rate : null, dots, tops: n <= 8 ? dots.map(([t, v]) => [t, v, short(v)]) : null });
        graph.label = `The rate 90t(2 - t) over one second with ${n} ${what}s under it${open ? `, together ${fmt(s)} degrees` : ""}.`;
        ui.tell(open ? `${NAME[rule]} sum, ${n} ${n === 1 ? "interval" : "intervals"}: ${fmt(s)} degrees. That is ${Math.abs(d) < 0.005 ? "less than 0.01 off" : `${fmt(Math.abs(d))} too ${d < 0 ? "small" : "large"}`}.` : `${n} ${what}${n === 1 ? "" : "s"}, ${n === 1 ? "" : "each "}${w} ${n === 1 ? "second" : "seconds"} wide. What do ${n === 1 ? "you get" : "they add up to"}?`, solved && n === 4 && rule === "left" ? "good" : ""); check();
    }
    view = () => ({ n, rule, open, sum: total(slices(n, rule)) }); draw();
}

/* ---- Lie still: a small error that never stops ---- */

function drift() {
    const ui = build(), [truth, dial, says] = ring(["It really turned", "it lies still", "", "\u00b0"], ["The sum says", "rate \u00d7 time, added up", "live", "\u00b0"], { ghost: true, label: "Controller, lying still" }), box = graphs();
    const now = new Graph(el("div", "", box), { x: { max: MINUTE, step: 10 }, y: { min: -1, max: 1, step: 0.5 }, label: "The rate at rest over a minute" }), line = new Graph(el("div", "", box), { x: { max: MINUTE, step: 10 }, y: { min: 0, max: 40, step: 10, name: "Sum (degrees)" }, label: "The sum over a minute" });
    const time = stat(ui.stats, "Time", { digits: 0, unit: "s" }), quiet = stat(ui.stats, "At rest", { unit: "\u00b0/s" }), sum = stat(ui.stats, "Sum", { digits: 1, unit: "\u00b0", tone: "live" }); let run = null, old = null, fast = setup.fast !== "0", done = new Set();

    const row = el("div", "row tight", ui.panel), go_ = button(row, "Let it lie for a minute", () => begin("lie"), "ember"), meter = button(row, "Measure the rest", () => begin("rest"));
    const minus = toggle(el("div", "", ui.panel), "Take the rest away", less, v => { less = v; }), quick = toggle(el("div", "", ui.panel), "Ten times as fast", fast, v => { fast = v; keep({ fast: v ? null : 0 }); }); minus.root.style.marginTop = "8px";
    const table = new Readings(ui.table, { title: "A minute on the table", file: "rest", empty: "Every minute leaves a line here.", columns: [{ key: "r", name: "taken away" }, { key: "t", name: "seconds", digits: 0 }, { key: "s", name: "sum", digits: 1 }] });
    const check = tasks(ui.steps, [
        { text: "It lies still for a minute. Guess what the sum will say, then press the button.", done: () => done.has("plain") },
        { text: "Press Measure the rest. What does the sensor read when nothing turns?", done: () => rest !== null },
        { text: "Take the rest away and let it lie again. Compare the two lines.", done: () => done.has("less") },
        { text: "How long until the first sum is wrong by a full turn? Work it out." },
    ]);

    function state() { minus.input.disabled = rest === null; minus.root.style.opacity = rest === null ? 0.5 : 1; minus.set(less); quick.root.hidden = sensor.real; quiet.set(rest); go_.textContent = run?.kind === "lie" ? "Stop" : "Let it lie for a minute"; meter.disabled = !!run; }
    function begin(kind) {
        if (run) { if (run.kind === "lie") end(); return; }
        if (kind === "lie" && line.curve?.length > 1) old = line.curve;
        run = { kind, born: performance.now(), list: [], sum: 0, line: [[0, 0]], long: kind === "lie" ? MINUTE : REST, off: kind === "lie" && less ? rest : 0, made: sensor.real ? null : still(kind === "lie" ? MINUTE : REST, kind === "lie" ? setup.code || "table" : "rest " + (setup.code || "table")), speed: !sensor.real && fast ? 10 : 1 };
        ui.tell(kind === "lie" ? "It lies still. Nothing turns." : "It lies still, and the lab takes the mean of five seconds."); state(); draw();
    }
    /* Each reading counts until the next one comes. */
    function add(t, w) { const r = run, q = r.list.at(-1), v = w - r.off; if (q) r.sum += q[1] * (t - q[0]); r.list.push([t, v]); if (t - r.line.at(-1)[0] >= 0.2 || t >= r.long) r.line.push([t, r.sum]); }

    function draw() {
        const r = run || {}, L = r.list || [], n = Math.max(1, Math.ceil(L.length / 240)), S = []; for (let i = 0; i + 1 < L.length; i += n) { const part = L.slice(i, i + n), m = mean(part); S.push({ l: L[i][0], r: L[Math.min(L.length - 1, i + n)][0], a: m, b: m }); }
        const high = L.reduce((m, q) => Math.max(m, Math.abs(q[1])), 0), top = [1, 2, 5, 10, 20, 50, 100].find(v => v >= high) || 500; Object.assign(now.y, { max: top, min: -top, step: top / 2 }); now.set({ slices: S, curve: L, wide: 1.5, now: null });
        if (r.kind === "rest") { time.set(L.at(-1)?.[0] ?? 0); return; }
        const s = r.sum || 0, far = Math.max(Math.abs(s), ...(old || []).map(q => Math.abs(q[1]))), max = [40, 100, 200, 400, 1000, 4000].find(v => v >= far) || 40000, neg = s < -max / 40 || (old || []).some(q => q[1] < -max / 40); Object.assign(line.y, { max, min: neg ? -max : 0, step: max / (neg ? 2 : 4) });
        line.set({ curve: r.line || null, old }); dial.set(0, { ghost: s }); truth(0); says(run ? s : null); sum.set(run ? s : null); time.set(L.at(-1)?.[0] ?? 0);
    }
    function end() {
        const r = run, t = r.list.at(-1)?.[0] || 0;
        if (r.kind === "rest") { rest = r.list.length ? mean(r.list) : null; ui.tell(rest === null ? "No readings came." : `At rest it reads ${fmt(rest)} degrees per second.`); }
        else { if (r.line.at(-1)[0] < t) r.line.push([t, r.sum]); draw(); table.add({ r: r.off, t, s: r.sum }, true); if (t > 0.9 * MINUTE) done.add(r.off ? "less" : "plain"); ui.tell(r.off ? `Without its rest, the sum says ${fmt(r.sum, 1)} degrees after ${fmt(t, 0)} seconds.` : `It never moved, and the sum says ${fmt(r.sum, 1)} degrees.`); }
        run = null; state(); check();
    }

    hear("frame", (s, t) => {
        if (!run) return; const at = Math.max(0, t - run.born) / 1000 * run.speed;
        if (run.made) while (run.list.length < run.made.length && run.made[run.list.length][0] <= at) add(...run.made[run.list.length]);
        draw(); if (run.made ? run.list.length === run.made.length : at >= run.long + 0.3) end();
    });
    leave.push(sensor.on((t, w) => { if (run && !run.made) { run.first ??= t; const q = (t - run.first) / 1000; if (q <= run.long) add(q, w); } }));
    hear("press", k => { if (k === "a" && !run) begin("lie"); });
    real(() => { run = old = null; line.curve = null; state(); draw(); ui.tell("It lies still for a minute. What will the sum say?"); });
    view = () => ({ on: !!run, rest, less, sum: run?.sum ?? table.rows.at(-1)?.s, time: run?.list.at(-1)?.[0] });
}

const DO = { record, known, drift };
let doing = DO[setup.do] ? setup.do : "record";
function go(what) { doing = what; keep({ do: what === "record" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[doing]();
globalThis.lab = { controls, sensor, view: () => view() };      // so that a test, or a curious student, can play it from the console
