/* The volts lab: a thumbstick's place becomes a voltage, the voltage a count, and the count a position in a game. Four things to do
   with it: move the contact along its track, answer the chip's ten questions, write the program's two lines, and test a stick. */

import { Controls } from "../lib/input.js";
import { Chart, Strip } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, stat, choice, chips, slider, button, tasks, top, say, fmt, readNumber } from "../lib/ui.js";
import { calm, colors, screenIs, sharpCanvas } from "../lib/look.js";
import * as M from "./model.js";
import { gauge, thumb, player } from "./art.js";

const controls = new Controls(); top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), small = screenIs("(max-width: 779px)"), group = v => v.toLocaleString("en-US"), whole = (v, d) => /^-?\d{1,4}$/.test(v ?? "") && Math.abs(v) <= 1023 ? +v : d;
let leave = [], stay = setup.stay === "1", word = (setup.word || M.WORD).slice(0, 20), s = M.stick(word), back = 0, rule = { away: whole(setup.away, 0), right: whole(setup.right, 0) || 1023, left: whole(setup.left, 0) || 1023 };
const hear = (what, fn) => leave.push(controls.on(what, fn));

/* The parts every activity has. live: a screen reader hears each new line at once. Otherwise it hears the last one, once the stick
   has come to rest. */
function build(what, live = false) {
    for (const f of leave) f(); leave = []; cancelAnimationFrame(back);
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const line = el("div", "word", stage); let old = ""; if (live) line.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["volts", "Volts"], ["bits", "Questions"], ["line", "Line"], ["test", "Test"]], what, go).root.querySelector("legend").className = "vh";
    return { body: el("div", "body", stage), steps: el("div", "", notes), table: el("div", "", notes), tell(text, kind = "") { line.className = "word " + kind; if (text === old) return; line.textContent = old = text; if (!live) say(text); } };
}

/* ---- the stick ---- */

/* Where the contact stands, in whole ohms: a hand that works it out again gets the same volts. */
const where = () => Math.round(M.place(s, controls.state.lx) * M.OHMS) / M.OHMS;
function put(v) { cancelAnimationFrame(back); controls.play({ lx: v }); }

/* Somebody lets go, and the stick springs back. */
function drop() {
    if (stay) return; const from = controls.state.lx, t0 = performance.now(); if (calm()) { put(0); return; }
    const step = () => { const k = Math.min(1, (performance.now() - t0) / 130); controls.play({ lx: k < 1 ? from * (1 - k) ** 2 : 0 }); if (k < 1) back = requestAnimationFrame(step); }; cancelAnimationFrame(back); step();
}

/* The stick as a slider, with a button that lets go of it. Gives the row of buttons. */
function leaner(root) {
    const sl = slider(root, "Lean, left to right", { min: -100, max: 100, step: 1, value: controls.state.lx * 100, digits: 0, unit: "%" }, v => put(v / 100)), row = el("div", "row tight", root); button(row, "Let go", () => put(0)); hear("state", q => sl.set(q.lx * 100)); return row;
}

/* A word makes a stick up, and three counts are a stick that somebody measured. */
function words(root, fn) {
    const usual = "Your own stick: its three counts, such as 118 497 931, for left end, rest and right end.", f = el("form", "panel teams", root), l = el("label", "", f, "Stick"), t = el("input", "field", f), b = el("button", "", f, "Use it"), n = el("p", "quiet", f, usual); l.htmlFor = t.id = "word"; n.id = "word-is"; Object.assign(t, { type: "text", value: word, maxLength: 20, spellcheck: false, autocomplete: "off" }); b.type = "submit"; t.setAttribute("aria-describedby", n.id);
    f.addEventListener("submit", e => {
        e.preventDefault(); const v = t.value.trim() || M.WORD, wrong = M.own(v) === false; n.textContent = wrong ? "Those counts have to grow: left end, rest, right end, all below 1,024." : usual; if (wrong) { say(n.textContent, true); return; }
        word = v; s = M.stick(word); t.value = word; keep({ word: word === M.WORD ? null : word }); put(0); fn();
    });
}

/* ---- Volts: the contact on its track ---- */

function track() {
    const ui = build("volts"), did = new Set(); let seen = [0, 0], right = 0, turn = 0, list = M.exercises(word), solved = false, art = null;
    const room = el("div", "scene", ui.body), draw = () => { art = gauge(room, small.matches, share => put(M.lean(s, share)), drop); show(); };
    const stats = el("div", "stats", hand), sv = stat(stats, "Voltage", { unit: "V", tone: "live" }), sc = stat(stats, "The chip counts", { digits: 0, tone: "cold" }), box = el("div", "panel", hand);
    button(leaner(box), "Save this reading", () => { table.add({ l: Math.round(controls.state.lx * 100), c: M.count(where()), v: +M.two(where()) }); check(); }, "ember");
    chips(box, "Settings", [["stay", "It stays where I put it"]], new Set(stay ? ["stay"] : []), (_, v) => { stay = v; keep({ stay: v }); if (!v) drop(); });
    const quiz = el("form", "panel quiz", hand), ask = el("label", "", quiz), typed = el("input", "field", quiz), unit = el("span", "quiet", quiz, "V"), go = el("button", "", quiz, "Check"), told = el("p", "quiet", quiz); ask.htmlFor = typed.id = "work"; Object.assign(typed, { type: "text", inputMode: "decimal", autocomplete: "off" }); go.type = "submit"; told.setAttribute("aria-live", "polite"); unit.setAttribute("aria-hidden", "true");
    words(hand, () => { seen = [0, 0]; list = M.exercises(word); turn = 0; exercise(); show(); });
    const check = tasks(ui.steps, [
        { text: "Push the stick to one side and let go. What does the chip count at rest? Is that half of 1,023?", done: () => did.has("rest") },
        { text: "Push it to both ends. Which counts never come?", done: () => seen[0] && seen[1] },
        { text: "Find 2.50 volts and save the reading.", hint: "A hundredth more or less is fine.", done: () => table.rows.some(r => Math.abs(r.v - 2.5) < 0.0151) },
        { text: "Work out three voltages before the stick shows them.", done: () => right > 2 },
        { text: "What would change with a track of 5,000 ohms? What would not?" },
    ], { keep: true });
    const table = new Readings(ui.table, { title: "Your readings", file: "volts", empty: "Save a reading, and it gets a line here.", columns: [{ key: "l", name: "lean", digits: 0, csv: "lean in percent" }, { key: "c", name: "count", digits: 0 }, { key: "v", name: "volts" }] });

    function exercise() { solved = false; ask.textContent = `The part to the left has ${group(list[turn % list.length])} ohms. What is the voltage?`; typed.value = ""; typed.readOnly = false; go.textContent = "Check"; told.textContent = `${right} right so far`; }
    quiz.addEventListener("submit", e => {
        e.preventDefault(); if (solved) { turn++; exercise(); typed.focus(); return; } const ohm = list[turn % list.length], v = 3.3 * ohm / M.OHMS, mine = readNumber(typed.value);
        if (!Number.isFinite(mine)) { told.textContent = "Type a number of volts, such as 1.24."; return; }
        if (Math.abs(mine - v) > 0.0201) { told.textContent = "Not yet. That part gets the same share of the 3.3 volts as it has of the 10,000 ohms."; return; }
        solved = true; right++; typed.readOnly = true; go.textContent = "Next one"; told.textContent = `Right: 3.3 \u00d7 ${group(ohm)} \u00f7 10,000 = ${+v.toFixed(3)} volts. The stick shows it.`; put(M.lean(s, ohm / M.OHMS)); check();
    });
    function show() {
        const p = where(), l = controls.state.lx, o = group(Math.round(M.OHMS * p)); if (l <= -0.995) seen[0] = p; if (l >= 0.995) seen[1] = p; if (Math.abs(l) > 0.2) did.add("moved"); if (did.has("moved") && l === 0) did.add("rest");
        art.set(p, seen); sv.set(+M.two(p)); sc.set(M.count(p)); ui.tell(`The part to the left has ${o} of 10,000 ohms. 3.3 \u00d7 ${o} \u00f7 10,000 = ${M.two(p)} volts.`); check();
    }
    small.addEventListener("change", draw); leave.push(() => small.removeEventListener("change", draw)); hear("state", show); exercise(); draw();
    globalThis.lab.volts = { get share() { return where(); }, get ohm() { return list[turn % list.length]; }, get right() { return right; } };
}

/* ---- Questions: how the chip finds its count ---- */

function asking() {
    const ui = build("bits", true); let hold = 0, q = [], n = 0, timer = 0, sum = false, runs = 0, first = null, other = false; leave.push(() => clearTimeout(timer)); const three = v => M.three(v), five = b => b.slice(0, 5) + " " + b.slice(5);
    const box = el("div", "asks", ui.body), head = el("div", "ask head", box); for (const t of ["The question", "What is still possible", "Answer", "Worth"]) el("span", "", head, t); head.setAttribute("aria-hidden", "true");
    const list = el("ol", "", box), rows = Array.from({ length: 10 }, (_, i) => { const r = el("li", "ask", list), a = { r, q: el("span", "q", r) }; el("i", "", r); a.a = el("span", "a", r); el("span", "vh", r, "A 1 is worth"); a.w = el("span", "w", r, String(512 >> i)); return a; }), funnel = el("div", "funnel", list), paint = sharpCanvas(funnel, draw); funnel.setAttribute("aria-hidden", "true");

    const stats = el("div", "stats", hand), sg = stat(stats, "The stick gives", { digits: 3, unit: "V" }), sh = stat(stats, "The chip holds", { digits: 3, unit: "V", tone: "live" });
    const panel = el("div", "panel answers", hand), pair = el("div", "row", panel), no = button(pair, "No: 0", () => reply(0)), yes = button(pair, "Yes: 1", () => reply(1)), acts = el("div", "row tight", panel), chip = button(acts, "Let the chip answer", () => { clearTimeout(timer); alone(); }), again = button(acts, "New sample", sample);
    let keys = false; for (const r of [pair, acts]) r.addEventListener("keydown", e => { if ((e.key === "0" || e.key === "1") && !e.ctrlKey && !e.altKey && !e.metaKey) { e.preventDefault(); keys = true; reply(+e.key); keys = false; } });
    const form = el("form", "quiz", panel), label = el("label", "", form, "Add up what every 1 is worth"), typed = el("input", "field", form), ok = el("button", "", form, "Check"); label.htmlFor = typed.id = "sum"; Object.assign(typed, { type: "text", inputMode: "numeric", autocomplete: "off" }); ok.type = "submit";
    leaner(el("div", "panel", hand)); words(hand, sample);
    const check = tasks(ui.steps, [
        { text: "Answer the first question yourself. Which counts does it rule out?", done: () => n > 0 },
        { text: "Answer all ten, or let the chip do the rest.", done: () => n === 10 },
        { text: "Add up what every 1 is worth. What does the chip count?", done: () => runs > 0 },
        { text: "Move the stick a little and take a new sample. Which answers change?", done: () => other },
        { text: "How many questions would a chip with 4,096 steps ask?" },
    ], { keep: true });
    const table = new Readings(ui.table, { title: "Your samples", file: "questions", empty: "Each sample gets a line here once it is added up.", columns: [{ key: "b", name: "ten answers" }, { key: "c", name: "count", digits: 0 }] });

    /* The chip takes one sample and holds it while it asks: the middle of a step, so that three digits always tell more from less. */
    function sample() { clearTimeout(timer); hold = (M.count(where()) + 0.5) / M.STEPS; q = M.questions(hold); n = 0; sum = false; typed.value = ""; sh.set(M.volts(hold)); ui.tell(`The chip holds ${three(M.volts(hold))} volts. Is that ${three(M.stands(q[0].trial))} volts or more?`); show(); }
    function reply(bit) {
        if (n > 9) return; clearTimeout(timer); const v = three(M.volts(hold)), { trial, bit: is } = q[n], t = three(M.stands(trial)), than = is ? "at least" : "less than";
        if (bit !== is) { ui.tell(`Look again: ${v} is ${than} ${t}.`, "bad"); return; }
        n++; if (n < 10) ui.tell(`${v} is ${than} ${t}, so the answer is ${is}. Next: is it ${three(M.stands(q[n].trial))} volts or more?`); else ended(); show(); check();
    }
    function alone() { if (n > 9) return; reply(q[n].bit); if (n > 9) return; if (calm()) alone(); else timer = setTimeout(alone, 420); }
    const bits = () => q.map(x => x.bit).join(""), adding = () => q.filter(x => x.bit).map(x => x.worth).join(" + ") || "0";
    function ended() { if (runs) { added(); return; } ui.tell(`Ten answers: ${five(bits())}. Add up what every 1 is worth.`); if (keys) setTimeout(() => typed.focus()); }
    function added() { const c = M.count(hold); sum = true; runs++; if (first === null) first = c; else if (c !== first) other = true; table.add({ b: five(bits()), c }, true); ui.tell(`${adding()} = ${c}. The chip counts ${c}.`, "good"); show(); check(); }
    form.addEventListener("submit", e => { e.preventDefault(); if (n < 10 || sum) return; if (readNumber(typed.value) === M.count(hold)) added(); else ui.tell("Not yet. Add only the numbers that stand beside a 1.", "bad"); });
    function show() {
        sg.set(M.volts(where())); no.disabled = yes.disabled = chip.disabled = n > 9; form.hidden = runs > 0 && !sum; typed.disabled = ok.disabled = n < 10 || sum;
        rows.forEach((r, i) => { const told = i < n; r.q.textContent = i <= n ? `${three(M.stands(q[i].trial))} V or more?` : "?"; r.a.textContent = told ? q[i].bit : ""; r.r.className = "ask" + (i === n ? " now" : told ? q[i].bit ? " one" : " zero" : " later"); }); paint();
    }
    function draw(g, w, h) {
        const c = colors(), H = h / 10, b = H * 0.42, size = Math.max(12, H * 0.32), line = (x, a, d) => { g.beginPath(); g.moveTo(x, a); g.lineTo(x, d); g.stroke(); }; g.font = `600 ${size}px "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif`; g.textBaseline = "middle";
        for (let k = 0; k <= Math.min(n, 9) && q.length; k++) {
            const { bit, at } = q[k], y = H * (k + 0.5), told = k < n, x = Math.max(b * 0.36, Math.min(w - b * 0.36, at * w));
            // The half that is left over is the whole of the next question.
            if (told && k < 9) { const a = bit ? w / 2 : 0; g.globalAlpha = 0.16; g.fillStyle = c.cold; g.beginPath(); g.moveTo(a, y + b / 2); g.lineTo(a + w / 2, y + b / 2); g.lineTo(w, y + H - b / 2); g.lineTo(0, y + H - b / 2); g.fill(); g.globalAlpha = 1; }
            for (const half of [0, 1]) { const on = told && bit === half, x0 = half * w / 2; g.globalAlpha = on ? 0.6 : told ? 0.4 : 1; g.fillStyle = on ? c.cold : c.line2; g.fillRect(x0 + half, y - b / 2, w / 2 - 1, b); g.globalAlpha = 1; g.textAlign = half ? "right" : "left"; g.fillStyle = !told || on ? c.text : c.text3; g.fillText(String(half), half ? w - 7 : 7, y + 1); }
            g.lineWidth = 2; g.strokeStyle = c.text; line(w / 2, y - b / 2 - 3, y + b / 2 + 3); const now = k === n || k === 9; g.beginPath(); g.arc(x, y, b * (now ? 0.42 : 0.26), 0, 7); g.fillStyle = now ? c.ember : c.text; g.fill(); g.lineWidth = 2; g.strokeStyle = c.field; g.stroke();
        }
    }
    hear("state", () => sg.set(M.volts(where()))); sample();
    globalThis.lab.bits = { get list() { return q; }, get n() { return n; }, get count() { return M.count(hold); } };
}

/* ---- Line: from the count to a position ---- */

function lines() {
    const ui = build("line"), did = new Set(); let seen = [0, 0, 0];
    const above = el("div", "play", ui.body), st = thumb(el("div", "hold", above), put, drop), run = player(above); leave.push(run.stop);
    const chart = new Chart(el("div", "", ui.body), { x: { min: 0, max: 1023, step: 256, labels: [[0, "0"], [256, "256"], [512, "512"], [768, "768"], [1023, "1,023"]], name: "Count" }, y: { min: -1.25, max: 1.25, step: 0.5, digits: 1, name: "Position" } });
    const stats = el("div", "stats", hand), sc = stat(stats, "Count", { digits: 0, tone: "cold" }), sp = stat(stats, "Position", { tone: "live" }); leaner(el("div", "panel", hand));
    const box = el("div", "panel program", hand); el("h2", "", box, "The program"); const code = el("div", "code", box), copies = [], field = (k, name) => { const t = el("input", "", code); Object.assign(t, { type: "text", inputMode: "numeric", autocomplete: "off", maxLength: 5, value: rule[k] }); t.setAttribute("aria-label", name); t.addEventListener("input", () => { const v = whole(t.value.trim(), null), bad = v === null || k !== "away" && v === 0; t.toggleAttribute("aria-invalid", bad); note.textContent = !bad ? "" : v === 0 ? "A program can't divide by zero." : "A whole number up to 1,023 goes here."; if (bad) return; rule[k] = v; keep({ [k]: v === M.START[k] ? null : v }); show(); }); return t; }, text = t => code.append(t), copy = () => copies.push(el("b", "", code));
    text("def position(count):\n    if count >= "); field("away", "The number that is taken away"); text(":\n        return (count - "); copy(); text(") / "); field("right", "What the right side is divided by"); text("\n    return (count - "); copy(); text(") / "); field("left", "What the left side is divided by");
    const note = el("p", "quiet", box); note.setAttribute("aria-live", "polite"); words(hand, () => { seen = [0, 0, 0]; show(); });
    const check = tasks(ui.steps, [
        { text: "Nobody touches the stick. What does the player do? Say why, then move the stick.", done: () => did.has("moved") },
        { text: "Find the stick's three counts: at rest, at the left end, at the right end.", done: () => seen.every(Boolean) },
        { text: "Change the program until the player stands still while nobody touches the stick.", hint: "Which number has to be taken away from every count?", done: () => M.reach(s, rule).still },
        { text: "Make it run at full speed to both sides.", hint: "How many counts lie between the rest and each end?", done: () => { const r = M.reach(s, rule); return r.still && r.full && r.back; } },
        { text: "When would one line be enough for a stick?" },
    ], { keep: true });
    ui.table.className = "panel facts"; el("h2", "", ui.table, "The program as lines"); const above2 = el("p", "", ui.table), below = el("p", "", ui.table), sum = el("p", "quiet", ui.table, "The first number is the slope. A last one says where the line meets a count of 0.");

    const p = c => M.position(c, rule), equation = d => { const m = 1 / d, b = -rule.away / d; return `position = ${fmt(m, 5)} \u00d7 count${b ? ` ${b < 0 ? "\u2212" : "+"} ${fmt(Math.abs(b), 3)}` : ""}`; };
    function show() {
        const l = controls.state.lx, c = M.count(where()), v = p(c), at = M.clip(v); if (l) did.add("moved"); if (did.has("moved") && l === 0) seen[1] = s.rest; if (l <= -0.995) seen[0] = s.left; if (l >= 0.995) seen[2] = s.right;
        st.set(l); run.set(at); sc.set(c); sp.set(v); for (const b of copies) b.textContent = rule.away; const a = rule.away;
        const speed = Math.abs(at) < 0.005 ? "the player stands still" : `the player runs to the ${at > 0 ? "right" : "left"} at ${Math.abs(at) >= 0.995 ? "full speed" : `${Math.abs(at).toFixed(2)} of full speed`}`; ui.tell(`The chip counts ${c}. The program makes that ${fmt(v)}, so ${speed}.`);
        const goals = [[s.left, -1], [s.rest, 0], [s.right, 1]].filter((_, i) => seen[i]), dots = goals.length ? [{ kind: "dots", points: goals, r: 9, open: true, color: "text", wide: 2.5 }] : [];
        chart.layers = [...(seen[0] ? [{ kind: "band", from: 0, to: s.left, color: "text2", alpha: 0.12 }] : []), ...(seen[2] ? [{ kind: "band", from: s.right, to: 1023, color: "text2", alpha: 0.12 }] : []), ...(a > 0 ? [{ kind: "line", points: [[0, p(0)], [Math.min(a, 1023), 0]], color: "cold", wide: 3.5 }] : []), { kind: "line", points: [[Math.max(0, a), p(Math.max(0, a))], [1023, p(1023)]], color: "cold", wide: 3.5 }, { kind: "line", points: [[c, 0], [c, v]], color: "ember", wide: 2, dash: [3, 5] }, ...dots, { kind: "dots", points: [[c, Math.max(-1.25, Math.min(1.25, v))]], r: 7, color: "ember" }];
        chart.label = `The program's position over the count. At ${c} it is ${fmt(v)}. ${goals.map(([x, y]) => `The count ${x} should give ${y}.`).join(" ")}`;
        above2.textContent = `From ${a} up: ${equation(rule.right)}`; below.textContent = a > 0 ? `Below ${a}: ${equation(rule.left)}` : ""; below.hidden = a <= 0; check();
    }
    hear("state", show); show();
    globalThis.lab.line = { get rule() { return { ...rule }; }, get reach() { return M.reach(s, rule); }, get stick() { return s; } };
}

/* ---- Test: does a stick do what a game expects ---- */

function testing() {
    const ui = build("test"), strip = new Strip(8); let low, high, rest, at, since; const did = new Set();
    const above = el("div", "play", ui.body), st = thumb(el("div", "hold", above), put, drop), run = player(above); leave.push(run.stop);
    const chart = new Chart(el("div", "", ui.body), { x: { min: -8, max: 0, step: 2, digits: 0, name: "Seconds" }, y: { min: -1.25, max: 1.25, step: 0.5, digits: 1, name: "Position" }, label: "The position over the last eight seconds" });
    const stats = el("div", "stats four", hand), sn = stat(stats, "Now", { tone: "live" }), sr = stat(stats, "At rest"), sl = stat(stats, "Lowest"), sh = stat(stats, "Highest"), box = el("div", "panel", hand); button(leaner(box), "Start again", clear);
    const who = el("p", "panel quiet", hand); words(hand, clear);
    const check = tasks(ui.steps, [
        { text: "Let go for a second. What does the stick say at rest?", done: () => rest !== null },
        { text: "Push it to both ends. What are its lowest and its highest number?", done: () => high - low > 0.5 },
        { text: "Is the stick right? If not, which number of the program is to blame?", hint: "Go back to Line and repair it.", done: () => did.has("right") },
        { text: "Run stick.py on a Raspberry Pi, plug it into this computer, and test that stick.", hint: "Push it to the right end, then slowly to the left end, and let go.", done: () => controls.source.kind === "real" && did.has("right") },
        { text: "Test another team's stick. Say what is wrong without looking at their program." },
    ], { keep: true });
    ui.table.className = "panel facts"; el("h2", "", ui.table, "What a game expects"); el("p", "", ui.table, "At rest 0. All the way to the left \u22121. All the way to the right 1. In between, twice the lean gives twice the speed.");

    const real = () => controls.source.kind === "real", value = () => real() ? controls.state.lx : M.position(M.count(where()), rule);
    function clear() { strip.clear(); const v = M.clip(value()); low = high = at = v; rest = null; since = performance.now(); who.textContent = real() ? `This is the left stick of ${controls.source.label || controls.source.name}, as a game sees it.` : "This is the stick on the screen with the program from Line. To test a real one, push it to the right end, then slowly to the left. A browser hides a stick that was never near 0."; }
    function frame(_, now) {
        const raw = value(), v = M.clip(raw); strip.add(now / 1000, v); low = Math.min(low, v); high = Math.max(high, v); if (Math.abs(v - at) > 0.012) { at = v; since = now; } else if (now - since > 900 && (high - low < 0.1 || v - low > 0.05 && high - v > 0.05)) rest = v;
        st.set(controls.state.lx); run.set(Math.abs(v) < 0.02 ? 0 : v); sn.set(v); sr.set(rest); sl.set(low); sh.set(high); const left = low < -0.2, right = high > 0.2 && high - (rest ?? 0) > 0.1;
        if (rest === null) ui.tell("Let go of the stick for a second."); else if (Math.abs(rest) > 0.02) ui.tell(`At rest the stick says ${fmt(rest)}, so the player runs to the ${rest > 0 ? "right" : "left"} while nobody touches it.`, "bad");
        else if (high - low < 0.1) ui.tell("At rest it says 0. Now push it all the way to both sides."); else if (!right || high < 0.98) ui.tell(`The farthest to the right was ${fmt(high)}. Push it to the end: does it reach 1.00?`); else if (!left || low > -0.98) ui.tell(`The farthest to the left was ${fmt(low)}. Push it to the end: does it reach \u22121.00?`);
        else { const r = M.reach(s, rule), early = !real() && [["right", r.right], ["left", -r.left]].filter(q => q[1] > 1.02).map(q => q[0]); if (early && early.length) ui.tell(`To the ${early.join(" and to the ")} the stick says 1.00 before it is at its end.`, "bad"); else { did.add("right"); ui.tell(`At rest 0, to the left \u2212${Math.abs(low).toFixed(2)}, to the right ${fmt(high)}. This stick is right.`, "good"); } }
        chart.layers = [{ kind: "hline", y: 1, color: "cold", dash: [5, 6], wide: 1.5 }, { kind: "hline", y: -1, color: "cold", dash: [5, 6], wide: 1.5 }, { kind: "line", points: strip.points(), color: "ember", wide: 3 }]; check();
    }
    hear("source", clear); clear(); hear("frame", frame);
    globalThis.lab.test = { get rest() { return rest; }, get low() { return low; }, get high() { return high; } };
}

/* ---- */

const DO = { volts: track, bits: asking, line: lines, test: testing };
function go(what) { keep({ do: what === "volts" ? null : what }); DO[what](); }
globalThis.lab = { controls, put };
go(DO[setup.do] ? setup.do : "volts");
