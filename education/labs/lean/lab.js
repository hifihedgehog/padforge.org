/* The lean lab: one stick and three ways to measure how far it leans, all at the same time. Lean it and watch three signals, put
   the three ways through three trials, and turn pairs, volts and a bent line back into degrees. */

import { Controls } from "../lib/input.js";
import { stream } from "../lib/practice.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { by, picture } from "../lib/museum.js";
import { calm, sharpCanvas } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, pairField, tasks, top, say, fmt } from "../lib/ui.js";
import * as M from "./model.js";
import { BOX, drawInside, drawPlot, drawWheel } from "./inside.js";
import { drawTrack } from "./strip.js";

const controls = new Controls(); top(controls);
const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), deg = v => fmt(v, 0) + "\u00b0";
const WAYS = [["light", "Light", [["n64", "Nintendo 64"]]], ["contact", "Contact", [["dualshock", "DualShock"]]], ["magnet", "Magnet", [["dreamcast", "Dreamcast"], ["steam2026", "Steam Controller"]]]], NAME = Object.fromEntries(WAYS.map(w => w.slice(0, 2)));
let leave = [];                                                 // what the running activity wants undone when another one starts
const hear = (what, fn) => leave.push(controls.on(what, fn)), play = lean => controls.play({ lx: lean / M.RIM });

function build(label) {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren(); stage.setAttribute("aria-label", label);
    const word = el("div", "word", stage); word.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["look", "Lean"], ["trials", "Three trials"], ["read", "Read it"]], doing, go).root.querySelector("legend").className = "vh";
    return { word, tell(text, kind = "", more = "") { word.className = "word " + kind; word.replaceChildren(); el("span", "", word, text); if (more) el("span", "quiet", word, more); } };
}

/* Runs fn(0 to 1) for some milliseconds. With reduced motion it is over at once. */
function run(ms, fn, end) {
    if (calm()) { fn(1); end(); return; }
    let id, from; const s = now => { from ??= now; const u = Math.min(1, (now - from) / ms); fn(u); if (u < 1) id = requestAnimationFrame(s); else end(); }; id = requestAnimationFrame(s); leave.push(() => cancelAnimationFrame(id));
}

/* ---- the stage with three insides and what each of them says ---- */

class Bench {
    constructor(root) {
        this.lean = 0; this.on = true; this.years = 0; this.table = true; this.busy = this.hint = false; this.seen = [0, 0]; this.counter = new M.Counter(0); this.strip = [["11", 0]]; this.at = 0; this.moved = () => {};
        const box = el("div", "lean-ways", root);
        this.ways = WAYS.map(([kind, name, ids]) => {
            const s = el("section", "lean-way", box); s.setAttribute("aria-label", name);
            const head = el("div", "lean-head", s); head.append(picture(ids[0][0], { alt: "", css: "lean-pic", sizes: "110px" })); const t = el("div", "", head); el("h2", "", t, name); for (const [id, short] of ids) el("p", "", t, `${short}, ${by(id).year}`);
            const inside = el("div", "lean-inside", s), sig = el("div", "lean-signal", s), plot = el("div", "lean-plot", s), says = el("p", "lean-says", s); el("span", "", says, "says"); const v = el("b", "", says), not = el("span", "lean-not", says);
            const w = { kind, sig, v, not, draw: [sharpCanvas(inside, (g, a, b) => drawInside(g, a, b, kind, this)), sharpCanvas(plot, (g, a, b) => drawPlot(g, a, b, kind, { lean: this.lean, on: this.on, seen: this.seen, table: this.table, y: x => this.signal(kind, x) }))] };
            this.#drag(inside); return w;
        });
        this.show();
    }

    signal(kind, lean = this.lean) { return kind === "light" ? M.step(lean) + this.counter.count - this.at : kind === "contact" ? M.volts(lean, this.years) : M.signal(lean); }
    says(kind) { return kind === "light" ? this.counter.says : kind === "contact" ? Math.round(M.fromVolts(M.volts(this.lean, this.years))) + 0 : Math.round((this.table ? M.fromTable : M.straight)(M.signal(this.lean))) + 0; }
    get all() { return Object.fromEntries(WAYS.map(([k]) => [k, this.says(k)])); }

    /* The stick goes to a lean. The counter follows step by step, unless the caller says when it looks. */
    to(lean, looks = true) {
        this.lean = lean; if (this.on) { this.seen = [Math.min(this.seen[0], lean), Math.max(this.seen[1], lean)]; if (looks) for (const n = M.step(lean); this.at !== n;) this.look(this.at + Math.sign(n - this.at)); }
        this.show();
    }
    look(n) { const j = this.counter.look(n); this.at = n; if (j || this.busy) this.strip.push([M.pair(n), j]); if (this.strip.length > 40) this.strip.shift(); return j; }
    power(on) { this.on = on; this.seen = [this.lean, this.lean]; this.at = M.step(this.lean); this.counter = new M.Counter(this.at); this.strip = on ? [[M.pair(this.at), 0]] : []; this.show(); }

    show() {
        for (const w of this.ways) {
            for (const d of w.draw) d();
            w.v.textContent = this.on ? deg(this.says(w.kind)) : "off"; const bad = this.on && !this.busy && Math.abs(this.says(w.kind) - this.lean) > 1.01; w.v.classList.toggle("lean-wrong", bad); w.not.textContent = bad ? `not ${deg(this.lean)}` : "";
            if (w.kind !== "light") { w.sig.textContent = !this.on ? "\u2013" : w.kind === "contact" ? `${fmt(this.signal("contact"), 1)} V` : `signal ${fmt(this.signal("magnet"), 0)}`; continue; }
            const last = this.strip.slice(-7); w.sig.replaceChildren(); w.sig.setAttribute("role", "img"); w.sig.setAttribute("aria-label", last.length ? "Pairs: " + last.map(p => p[0]).join(", ") : "No light");
            last.forEach(([p, j], i) => el("span", "lean-pair" + (i === last.length - 1 ? " now" : "") + (j === 2 ? " jump" : ""), w.sig, p)); if (!last.length) w.sig.textContent = "\u2013";
        }
    }

    /* Above the pivot the stick goes with the finger, below it the lower end does. */
    #drag(r) {
        let from = null;
        r.addEventListener("pointerdown", e => { if (this.busy) return; const b = r.getBoundingClientRect(), k = Math.min(b.width / BOX.w, b.height / BOX.h), up = (e.clientY - b.top - (b.height - BOX.h * k) / 2) / k < BOX.y + 12; e.preventDefault(); r.setPointerCapture(e.pointerId); from = { id: e.pointerId, x: e.clientX, lean: this.lean, per: (up ? 1 : -1) / (Math.max(1.3, k * 1.5)) }; });
        r.addEventListener("pointermove", e => { if (from && e.pointerId === from.id && !this.busy) play(Math.max(-M.RIM, Math.min(M.RIM, Math.round(from.lean + (e.clientX - from.x) * from.per)))); });
        const up = e => { if (from?.id === e.pointerId) from = null; }; r.addEventListener("pointerup", up); r.addEventListener("pointercancel", up);
    }
}

/* The controller in charge leans the stick, a whole degree at a time. */
function follow(bench, then) {
    hear("state", s => { const v = Math.max(-1, Math.min(1, s.lx)) * M.RIM; if (bench.busy || Math.abs(v - bench.lean) < 0.6) return; bench.to(Math.round(v)); then(); });
    const key = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d || bench.busy || document.activeElement !== document.body) return; e.preventDefault(); play(Math.max(-M.RIM, Math.min(M.RIM, bench.lean + d))); };
    addEventListener("keydown", key); leave.push(() => removeEventListener("keydown", key)); if (Math.abs(controls.state.lx) > 0.02) play(0);
}
const talk = b => say(`The stick leans ${b.lean} degrees. ${WAYS.map(([k, n]) => `${n} says ${b.says(k)}`).join(", ")}.`.replaceAll("-", "minus "));

/* ---- Lean: three signals at once ---- */

function lookAt() {
    const ui = build("One stick, three ways to measure it"), b = new Bench(stage); let slow = 0, off = false; b.hint = true;
    ui.tell("One stick, three ways to measure how far it leans. Drag it.");
    const p = el("div", "panel", hand), s = slider(p, "The stick leans", { min: -M.RIM, max: M.RIM, step: 1, value: 0, digits: 0, unit: "\u00b0" }, v => play(v)), row = el("div", "row tight", p);
    button(row, "Let go", () => play(0)); row.style.marginTop = "8px";
    const q = el("div", "panel", hand), t = toggle(q, "The magnet\u2019s table", true, v => { b.table = v; off ||= !v && Math.abs(b.lean) >= 5; b.show(); told(); check(); });
    el("p", "quiet", q, "The magnet\u2019s signal is a bent line. With this table the program turns it back into degrees. Without it the program takes the line for straight.").style.marginTop = "4px";
    const o = el("div", "panel", hand); el("h2", "", o, "What is ours"); el("p", "quiet", o, `The wheel has ${M.SLITS} slits and turns ${fmt(M.GEAR, 2)} times as far as the stick, so one step is ${M.STEP}\u00b0. The track has ${M.VOLTS} volts. We chose these numbers. How many slits the real wheel has, our sources don\u2019t say.`).style.marginTop = "4px";
    const told = () => { const all = b.seen[0] <= -M.RIM && b.seen[1] >= M.RIM; if (!b.table && b.says("magnet") !== b.lean) ui.tell(`Without its table the magnet says ${deg(b.says("magnet"))}. The stick leans ${deg(b.lean)}.`, "bad"); else ui.tell(all ? "That is the whole way. Which signal is a straight line?" : "One stick, three ways to measure how far it leans. Drag it."); };
    const check = tasks(el("div", "", notes), [
        { text: "Lean the stick all the way to the right, then all the way to the left.", hint: "Drag any of the three. They are the same stick. A real controller\u2019s left stick works too.", done: () => b.seen[0] <= -M.RIM && b.seen[1] >= M.RIM },
        { text: "Go slowly, one degree at a time. How far must the stick lean before the light\u2019s pair changes?", hint: "The arrow keys on the slider go one degree.", done: () => slow >= 6 },
        { text: "Look at the three lines. One has steps, one is straight, one is bent. Which is which?" },
        { text: `Set the stick to 10${"\u00b0"} and switch the magnet\u2019s table off. What does the magnet say now?`, done: () => off },
    ]);
    const table = new Readings(el("div", "", notes), { title: "Saved", file: "lean", max: 40, empty: "Press Save, and the three signals stay here.", columns: [{ key: "l", name: "lean", digits: 0 }, { key: "n", name: "steps", digits: 0 }, { key: "v", name: "volts", digits: 1 }, { key: "s", name: "signal", digits: 0 }] });
    button(row, "Save", () => table.add({ l: b.lean, n: b.counter.count, v: b.signal("contact"), s: Math.round(b.signal("magnet")) }), "ember"); let last = 0;
    follow(b, () => { b.hint = false; slow = Math.abs(b.lean - last) === 1 ? slow + 1 : slow; last = b.lean; s.set(b.lean); told(); talk(b); check(); });
    hear("press", k => { if (k === "a") row.querySelector(".ember").click(); }); return b;
}

/* ---- Three trials: guess, run, read ---- */

const TRIALS = { power: "Power on", years: "Ten years", snap: "Snap back" }, guesses = {}, results = new Map();
function trials() {
    const kind = TRIALS[setup.trial] ? setup.trial : "power", ui = build("Three trials"), b = new Bench(stage); let done = 0, time = +(setup.ms || M.SNAP), slowest = false;
    choice(hand, "Trial", Object.entries(TRIALS), kind, v => { keep({ trial: v === "power" ? null : v }); go("trials"); });
    const p = el("div", "panel", hand); choice(p, "Which one will be wrong?", WAYS.map(w => w.slice(0, 2)), guesses[kind], v => { guesses[kind] = v; ready(); check(); });
    const main = button(p, "", () => act(), "ember lean-main"), hint = el("p", "quiet", p); let s;
    const q = el("div", "panel", hand);
    if (kind === "power") s = slider(q, "The stick leans", { min: -M.RIM, max: M.RIM, step: 1, value: 10, digits: 0, unit: "\u00b0" }, v => { if (!b.busy) play(v); });
    if (kind === "years") s = slider(q, "Years of play", { min: 0, max: 10, step: 1, value: 0, digits: 0 }, v => { if (b.busy) return; b.years = v; done = v === 10 ? 1 : 0; b.show(); told(); ready(); });
    if (kind === "snap") s = slider(q, "Time to the middle", { min: 15, max: 120, step: 5, value: time, digits: 0, unit: "ms" }, v => { time = v; keep({ ms: v === M.SNAP ? null : v }); if (!b.busy && done) act(); });
    el("p", "quiet", q, { power: "Set another lean before you switch on, and see what changes.", years: "The thumb mostly pushes right, so one half of the track gets thinner. In our model only the track ages. In a real pad springs and plastic get old too.", snap: `The counter looks every ${M.LOOK} ms. A stick that snaps back takes ${M.SNAP} ms here. You see it 100 times slower.` }[kind]).style.marginTop = "6px";

    const check = tasks(el("div", "", notes), [
        { text: "Power on: guess first. Then switch on, read all three, and let go.", done: () => results.has("on") && results.has("go") },
        { text: "Ten years: guess, then let the years pass.", hint: "Watch the track under the contact.", done: () => results.has("years") },
        { text: "Snap back: guess, then let it snap.", hint: "A bar between two pairs means that both lights changed at once.", done: () => results.has("snap") || results.has("slow") },
        { text: "Give the stick more time. From how many milliseconds on is the light right?", done: () => slowest },
    ], { keep: true });
    const table = new Readings(el("div", "", notes), { title: "What each one says, in degrees", file: "three-trials", names: i => [...results.values()][i]?.t, removable: false, tools: ["copy"], empty: "Run a trial, and the three answers stand here.", columns: WAYS.map(([key, name]) => ({ key, name, digits: 0 })) });
    const note = (key, t) => { results.set(key, { t, ...b.all }); const order = ["on", "go", "years", "snap", "slow"].filter(k => results.has(k)).map(k => [k, results.get(k)]); results.clear(); for (const [k, v] of order) results.set(k, v); table.set([...results.values()]); check(); say(`${t}. ${WAYS.map(([k, n]) => `${n} says ${b.says(k)}`).join(", ")}.`.replaceAll("-", "minus "), true); };
    table.set([...results.values()]);

    const guessed = () => guesses[kind] ? `Your guess: ${NAME[guesses[kind]].toLowerCase()}.` : "";
    function told() {
        if (kind === "power") ui.tell(!done ? `The power is off, and a thumb holds the stick at ${deg(b.lean)}. Which one will be wrong?` : done === 1 ? `Power on. The light says ${deg(b.says("light"))}, and the stick leans ${deg(b.lean)}.` : `The stick stands in the middle, and the light says ${deg(b.says("light"))}.`, done ? "bad" : "", done ? guessed() : "");
        if (kind === "years") ui.tell(b.years ? `After ${b.years} ${b.years === 1 ? "year" : "years"} the contact says ${deg(b.says("contact"))} in the middle.` : "This stick is new. In ten years, which one will be wrong?", b.years ? "bad" : "", b.years ? guessed() : "");
        if (kind === "snap") ui.tell(!done ? "The stick is held at its rim. It will snap back to the middle. Which one will be wrong?" : b.says("light") ? `The stick is back in the middle, and the light says ${deg(b.says("light"))}.` : "Slow enough. One light changed at a time.", !done ? "" : b.says("light") ? "bad" : "good", done ? guessed() : "");
    }
    function ready() {
        main.textContent = { power: ["Switch on", "Let go", "Start over"], years: ["Let ten years pass", "Start over"], snap: ["Let it snap back", "Again"] }[kind][done]; main.disabled = b.busy || !guesses[kind]; hint.textContent = guesses[kind] ? "" : "Guess first. Then the button works."; hint.hidden = !!guesses[kind];
    }
    function reset() { done = 0; b.years = 0; if (kind === "years") s.set(0); b.busy = true; if (kind === "power") { play(10); b.lean = 10; b.power(false); s.set(10); } else if (kind === "snap") { play(M.RIM); b.lean = M.RIM; b.power(true); b.counter.count = M.step(M.RIM); b.show(); } else { play(0); b.lean = 0; b.power(true); } b.busy = false; told(); ready(); }
    function act() {
        if (b.busy || !guesses[kind]) return;
        if (kind === "power") {
            if (done === 2) return reset();
            if (!done) { b.power(true); done = 1; note("on", `Power on at ${deg(b.lean)}`); told(); ready(); return; }
            const from = b.lean; b.busy = true; ready(); run(700, u => { b.to(from * (1 - u)); s.set(Math.round(b.lean)); }, home);
        }
        if (kind === "years") {
            if (done) return reset(); b.busy = true; ready();
            run(3600, u => { b.years = Math.min(10, u * 10.6); b.lean = u < 0.96 ? 8 - 9 * Math.cos(u * 60) : 0; b.at = M.step(b.lean); b.counter.count = b.at; b.seen = [-M.RIM, M.RIM]; s.set(Math.round(b.years)); ui.tell(`Year ${Math.max(1, Math.round(b.years))}`); b.show(); },
                () => { b.years = 10; b.lean = 0; b.busy = false; done = 1; s.set(10); b.show(); note("years", "Ten years"); told(); ready(); });
        }
        if (kind === "snap") {
            reset(); b.busy = true; ready(); let i = 1; const all = M.snap(time).looks; b.strip = [[all[0].pair, 0]];
            run(time * 100, u => { const ms = u * time; while (i < all.length && all[i].ms <= ms + 1e-6) b.look(M.step(all[i++].lean)); b.to(M.snapAt(ms, time), false); ui.tell(`${fmt(ms, 0)} ms, 100 times slower`); },
                () => { while (i < all.length) b.look(M.step(all[i++].lean)); b.to(0, false); b.busy = false; b.show(); done = 1; play(0); slowest ||= time >= 60 && !b.says("light"); note(time === M.SNAP ? "snap" : "slow", `Back in ${time} ms`); told(); ready(); });
        }
    }
    const home = () => { b.to(0); b.busy = false; b.show(); play(0); s.set(0); done = 2; note("go", "Let go"); told(); ready(); };
    follow(b, () => { if (kind === "power") { s.set(b.lean); if (done === 1 && !b.lean) return home(); } if (kind === "power" || done) told(); });
    hear("press", k => { if (k === "a") act(); }); reset(); return b;
}

/* ---- Read it: from a signal back to degrees ---- */

let round = 0;
function read() {
    const kind = NAME[setup.signal] ? setup.signal : "light", ui = build("From a signal to degrees"), r = stream(`${kind} ${setup.code || "lean"} ${round}`); let steps = 0, solved = false;
    choice(hand, "Signal", WAYS.map(w => w.slice(0, 2)), kind, v => { keep({ signal: v === "light" ? null : v }); go("read"); });
    const p = el("div", "panel", hand), next = () => { round++; go("read"); }, right = (t, more) => { solved = true; ui.tell(t, "good", more); count[kind]++; check(); say(t, true); again.classList.add("ember"); };
    const list = el("div", "", notes), under = el("div", "panel", notes); let q, again;
    const check = tasks(list, {
        light: [
            { text: "Follow the strip. Press left or right so that the wheel shows the next pair.", hint: "The number under each pair is the count.", done: () => count.light > 0 || steps > 6 },
            { text: "Say where the stick stands, in degrees.", done: () => count.light > 0 },
            { text: "Do another strip without the wheel. Write the count under each pair first.", done: () => count.light > 1 },
        ], contact: [
            { text: "Find the volts at the contact. Then turn them into degrees.", hint: "R1 is the part between 0 V and the contact.", done: () => count.contact > 0 },
            { text: "Do another one.", done: () => count.contact > 1 },
            { text: "The third track is old. What does the pad say, and where does the contact really stand?", hint: "Compare the contact with the middle of the track.", done: () => count.contact > 2 },
        ], magnet: [
            { text: "Find the two points around the signal. How far is it from the lower one to the upper one?", done: () => count.magnet > 0 },
            { text: "What does a program say that takes the line for straight? Divide the signal by 5." },
            { text: "Do another one.", done: () => count.magnet > 1 },
        ] }[kind], { keep: true });

    if (kind === "light") {
        const way = M.walk(r), box = el("div", "lean-big", stage); let shown = 0; const wheel = el("div", "lean-wheel", box), paint = sharpCanvas(wheel, (g, w, h) => drawWheel(g, w, h, shown * M.STEP));
        const strip = el("ol", "lean-strip", box), cells = way.map((n, i) => { const c = el("li", "", strip); el("b", "", c, M.pair(n)); el("span", "", c, i ? "?" : "0"); return c; });
        const mark = () => { cells.forEach((c, i) => { c.className = i < steps ? "ok" : i === steps ? "ok here" : i === steps + 1 ? "next" : ""; if (i <= steps) c.lastChild.textContent = fmt(way[i], 0); }); };
        const move = d => {
            if (solved || steps === way.length - 1) return; const n = way[steps] + d, want = way[steps + 1];
            if (n === want) { steps++; check(); const from = shown; run(160, u => { shown = from + d * u; paint(); }, () => { shown = n; paint(); }); mark(); ui.tell(steps === way.length - 1 ? "The strip ends here. How far does the stick lean?" : "Yes. And the next pair?"); say(`Pair ${M.pair(n)}, count ${n}`.replace("-", "minus "), true); }
            else ui.tell(`One step to the ${d > 0 ? "right" : "left"} would show ${M.pair(n)}. The strip says ${M.pair(want)}.`, "bad");
        };
        const row = el("div", "lean-two", p); button(row, "\u25c0 One step left", () => move(-1)); button(row, "One step right \u25b6", () => move(1)); hear("press", k => { if (k === "left" || k === "right") move(k === "left" ? -1 : 1); });
        const key = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d && !/^(INPUT|SELECT)$/.test(document.activeElement.tagName)) { e.preventDefault(); move(d); } }; addEventListener("keydown", key); leave.push(() => removeEventListener("keydown", key));
        const end = way.at(-1), f = pairField(p, ["lean"], v => { if (solved) return; if (v === end * M.STEP) { steps = way.length - 1; shown = end; paint(); mark(); right(Math.abs(end) === 1 ? `Yes. One step ${end > 0 ? "right" : "left"} is ${deg(v)}.` : end ? `Yes. ${Math.abs(end)} steps ${end > 0 ? "right" : "left"} are ${deg(v)}.` : "Yes. As many steps right as left, so it stands in the middle."); } else ui.tell(v === end ? `That is the number of steps. One step is ${M.STEP}\u00b0.` : v === -end * M.STEP ? "The size is right. Look at the direction again." : Math.abs(v) === (way.length - 1) * M.STEP ? "You counted every change as a step forward. Some of them go back." : "Not yet. A step to the right adds 1, a step to the left takes 1 away.", "bad"); }, 0);
        q = f; mark(); ui.tell("The counter started in the middle. Where is the stick now?");
        el("h2", "", under, "The order of the pairs"); el("p", "quiet", under, "To the right: 11, 01, 00, 10, 11. To the left: 11, 10, 00, 01, 11. One bit changes at each step.");
    }
    if (kind === "contact") {
        const t = M.resistors(r, round), box = el("div", "lean-big", stage); let shown = false; const paint = sharpCanvas(el("div", "lean-track", box), (g, w, h) => drawTrack(g, w, h, t, shown));
        q = pairField(p, ["volts", "lean"], (v, l) => {
            if (solved) return; const okV = Math.abs(v - t.volts) < 0.051, okL = Math.abs(l - t.lean) < 0.6;
            if (okV && okL) { shown = true; paint(); right(`Yes. ${M.VOLTS} V \u00b7 ${fmt(t.r1, 2)} \u00f7 ${fmt(t.r1 + t.r2, 1)} is ${fmt(t.volts, 1)} V, and that is ${deg(t.lean)}.`, t.worn ? "The track is old, so the stick really stands somewhere else." : ""); }
            else ui.tell(Math.abs(v - (M.VOLTS - t.volts)) < 0.051 && t.r1 !== t.r2 ? "Those are the volts over R2. Count from the 0 V end, so R1 goes on top." : !okV ? "Look at the volts again. V is V0 times R1, divided by R1 + R2." : "The volts are right. 2.0 V is the middle, and each degree is 0.1 V.", "bad");
        }, 1);
        ui.tell(t.worn ? "An old track. How many volts reach the contact, and what does the pad say?" : "How many volts reach the contact, and how far does the stick lean?");
        el("h2", "", under, "From volts to degrees"); el("p", "quiet", under, `V = V0 \u00b7 R1 \u00f7 (R1 + R2), with V0 = ${fmt(M.VOLTS, 1)} V. The middle is ${fmt(M.VOLTS / 2, 1)} V, and each degree is ${fmt(M.VOLTS / 2 / M.RIM, 1)} V.`);
    }
    if (kind === "magnet") {
        const m = M.between(r), box = el("div", "lean-big", stage), c = new Chart(el("div", "", box), { x: { min: 0, max: 20, step: 2, name: "Lean", unit: "\u00b0" }, y: { min: 0, max: 100, step: 20, name: "Signal" }, label: `Ten points of the magnet's signal, and a line at ${m.s}` });
        const base = [{ kind: "line", points: [[0, 0], ...M.TABLE], color: "cold", wide: 2 }, { kind: "dots", points: M.TABLE, color: "cold", r: 5 }, { kind: "hline", y: m.s, color: "ember", dash: true, name: `signal ${m.s}`, align: "left", dx: -c.root.clientWidth }]; base[2].at = [0, m.s]; c.layers = base.slice(0, 2).concat({ ...base[2], name: undefined }, { kind: "label", at: [0.3, m.s], text: `signal ${m.s}`, color: "ember", align: "left" });
        q = pairField(p, ["lean"], l => { if (solved) return; if (Math.abs(l - m.lean) < 0.31) { c.layers = [...c.layers, { kind: "vline", x: m.lean, color: "ember", wide: 2 }]; right(`Yes. ${m.s} lies between ${m.low[1]} and ${m.high[1]}, so the stick leans ${fmt(m.lean, 1)}\u00b0.`); } else ui.tell(Math.abs(l - M.straight(m.s)) < 0.31 ? "That is right for a straight line. This one is bent. Look between two points." : l >= m.low[0] && l <= m.high[0] ? "The right two points. How far is it from the lower one to the upper one?" : `Find the two signals in the table with ${m.s} between them.`, "bad"); }, 1);
        ui.tell(`The sensor says ${m.s}. How far does the stick lean?`);
        el("h2", "", under, "The table in the program"); const g = el("div", "lean-table", under); M.TABLE.forEach(([l, s]) => { const x = el("div", "", g); el("span", "", x, deg(l)); el("b", "", x, String(s)); });
    }
    q.root.classList.add("lean-ask"); q.root.querySelector("button").textContent = "Check"; for (const i of q.root.querySelectorAll("input")) { i.value = ""; el("small", "", i.parentNode, i.previousSibling.textContent === "volts" ? "V" : "\u00b0"); }
    again = button(p, "Another one", next); again.style.marginTop = "10px"; return null;
}
const count = { light: 0, contact: 0, magnet: 0 };

const DO = { look: lookAt, trials, read };
let doing = DO[setup.do] ? setup.do : "look";
function go(what) { const was = document.activeElement?.closest?.(".choice")?.querySelector("legend")?.textContent; doing = what; keep({ do: what === "look" ? null : what }); lab.bench = DO[what](); const f = [...hand.querySelectorAll(".choice")].find(c => c.querySelector("legend").textContent === was) || hand.querySelector(".choice"), c = f.querySelector("input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
globalThis.lab = { controls, results, model: M };               // so that a test, or a curious student, can play it from the console
lab.bench = DO[doing]();
