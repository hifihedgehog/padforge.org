/* The note lab: 25 keys with their numbers, their frequencies and their waves. Five things to do: press keys and write down their
   hertz, find the factor from one key to the next, write the rule for all keys, go back from a frequency to a number, and move a
   whole tune by adding the same number to every note. Every sound follows a press. The tune is ours or the student's own. */

import { Controls } from "../lib/input.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { picture } from "../lib/museum.js";
import { tone } from "../lib/sound.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, tasks, top } from "../lib/ui.js";
import { LOW, HIGH, HOME, KEYS, isBlack, hz, beside, chain, rule, fitting, TUNE, readTune, times, sent } from "./model.js";

const controls = new Controls();
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), STEP = 380, PARTS = [["keys", "Keys"], ["factor", "Factor"], ["rule", "Rule"], ["back", "Back"], ["tune", "Tune"]];
const big = (v, d = 2) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }).replace("-", "\u2212"), plus = v => (v >= 0.005 ? "+" : "") + big(Math.abs(v) < 0.005 ? 0 : v), off = v => Math.abs(v) < 0.005 ? "exactly right" : `${big(Math.abs(v))} too ${v > 0 ? "high" : "low"}`;
const ticks = (min, max, step) => Array.from({ length: Math.round((max - min) / step) + 1 }, (_, i) => [min + i * step, big(min + i * step, 0)]);      // the numbers on an axis of hertz, with a comma after the thousands
const num = (word, fall, lo, hi) => { const v = parseFloat(word); return Number.isFinite(v) && v >= lo && v <= hi ? v : fall; }, near = (n, aim) => Math.abs(hz(n) - aim) < aim * 0.0005;

/* The table of each part, and what there is to try in it. */
const col = (key, name, digits) => ({ key, name, digits }), TABLES = {
    keys: { title: "Keys", tools: ["copy", "clear"], empty: "Press a key, then \u201cWrite it down\u201d.", columns: [col("n", "key", 0), col("f", "hertz", 2)] },
    factor: { title: "Factors you tried", tools: ["copy", "clear"], empty: "Choose a factor, then \u201cWrite it down\u201d.", columns: [col("x", "factor", 4), col("e", "after 12 keys", 2), col("d", "off by", 2)] },
    rule: { title: "The keys and your rule", tools: ["copy"], columns: [col("n", "key", 0), col("f", "hertz", 2), col("g", "your rule", 2)] },
    back: { title: "Numbers you found", tools: ["copy", "clear"], empty: "Move your number to the line, then \u201cWrite it down\u201d.", columns: [col("aim", "hertz", 0), col("n", "number", 2), col("d", "off by", 2)] },
    tune: { title: "The tune", tools: ["copy"], columns: [col("n", "key", 0), col("f", "hertz", 2), col("m", "new", 0), col("g", "hertz", 2), col("x", "times", 4)] },
}, STEPS = {
    keys: [
        { text: "Press key 69. How many hertz does it have? Write it down.", done: s => s.saved.some(q => q.n === 69) },
        { text: "Write down 57 and 81 too. What do 12 keys do to the hertz?", done: s => [57, 81].every(n => s.saved.some(q => q.n === n)) },
        { text: "Key 75 lies in the middle of 69 and 81. Guess its hertz, then press it.", done: s => s.path.includes(75) },
        { text: "Press 57, then 69. How many waves does each one have in the picture?", hint: "The blue wave is the key before.", done: s => s.path.at(-1) === 69 && s.path.at(-2) === 57 },
        { text: "Go from 69 to 70, then from 80 to 81. Which step has more hertz?", done: s => [[69, 70], [80, 81]].every(([a, b]) => s.path.some((n, i) => n === b && s.path[i - 1] === a)) },
    ],
    factor: [
        { text: "Try 1.05. Where do 12 steps end?", done: s => s.x === 1.05 },
        { text: "Try 1.06. Is it too much or too little?", done: s => s.x === 1.06 },
        { text: "Find the factor with four decimals that comes closest to 880.", done: s => s.x === 1.0595 },
        { text: "Press 69 and 70, and divide the larger number by the smaller one.", hint: "The small blue dots are the real keys.", done: s => s.seen.has(69) && s.seen.has(70) },
        { text: "Multiply your factor by itself 12 times. Which number should come out?" },
    ],
    rule: [
        { text: "This rule fits one key only. Which of its three numbers is wrong?", done: s => s.law.p !== 10 },
        { text: "Make all 25 keys fit.", done: s => s.fit === 25 },
        { text: "Now start at key 57. What has to change with it?", done: s => s.law.h === 57 && s.fit === 25 },
        { text: "Start with 442 at key 69. Let key 69 play both. What happens to the sound?", hint: "The line over the picture says it too.", done: s => s.tried.has("both 69 442") },
    ],
    back: [
        { text: "Which number gives 1,000 hertz? Move the point to the line.", done: s => s.aim === 1000 && near(s.at, 1000) },
        { text: "Write it down. Which two keys lie beside it?", done: s => s.found.some(q => q.aim === 1000 && near(q.n, 1000)) },
        { text: "Find 660 hertz. Which key nearly has it?", done: s => s.aim === 660 && near(s.at, 660) },
        { text: "Which number gives 1,760 hertz? Say it first, then test it.", hint: "880 times 2 is 1,760.", done: s => s.aim === 1760 && s.at === 93 },
    ],
    tune: [
        { text: "Listen to the tune. Then add 5 and listen again.", done: s => s.tried.has("heard 0") && s.tried.has("heard 5") },
        { text: "Which picture keeps its shape, the one in numbers or the one in hertz?" },
        { text: "Divide each new frequency by the old one. What do you see?" },
        { text: "Add 12. What happens to every frequency?", done: s => s.add === 12 },
        { text: "Write a tune of your own and move it.", done: s => s.tune.join() !== TUNE.join() && s.add !== 0 },
    ],
};

/* ---- the keyboard: two halves, side by side on a desk and one above the other on a phone ---- */

class Keyboard {
    constructor(root, press) {
        const box = this.root = el("div", "note-keys", root); box.setAttribute("role", "group"); box.setAttribute("aria-label", `${KEYS.length} keys, from number ${LOW} to number ${HIGH}`); this.keys = new Map(); let mouse = false;
        for (const [from, to, white] of [[LOW, HOME - 1, 7], [HOME, HIGH, 8]]) {
            const half = el("div", "note-half", box); half.style.setProperty("--white", white); let w = 0;
            for (let n = from; n <= to; n++) {
                const b = el("button", isBlack(n) ? "note-key black" : "note-key", half); b.type = "button"; b.style.setProperty("--at", isBlack(n) ? w : w++); el("span", "", b, String(n)); b.setAttribute("aria-label", "Key " + n); this.keys.set(n, b);
                // A mouse plays as it goes down. A finger may be on its way to scroll the page, so it plays as it leaves.
                b.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" || e.button) return; mouse = true; press(n); }); b.addEventListener("click", () => { if (mouse) mouse = false; else press(n); });
            }
        }
    }
    /* The key that sounds. Tab reaches this one key, and the arrow keys go on from there. */
    show(n) { for (const [k, b] of this.keys) { b.classList.toggle("on", k === n); b.tabIndex = k === (this.keys.has(n) ? n : HOME) ? 0 : -1; } if (this.root.contains(document.activeElement)) this.keys.get(n)?.focus({ preventScroll: true }); }
    mark(list) { for (const [k, b] of this.keys) b.classList.toggle("mark", list.includes(k)); }
}

/* ---- what stays when a student goes from one part to the next ---- */

let leave = [], act = {}, stopRun = null, cur = num(setup.key, HOME, 0, 127), hush = [], sends = sent(cur), music = null;
const saved = [], trials = [], found = [], tried = new Set(), path = [];

function go(kind) {
    stopRun?.(true); for (const f of leave) f(); leave = []; keep({ do: kind === "keys" ? null : kind });
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("span", "", el("div", "word", stage)), tell = t => { if (word.textContent !== t) word.textContent = t; }; word.setAttribute("aria-live", "polite");
    const all = el("div", "note-in", el("div", "note-scene", stage)), pic = el("div", "note-pic", all), keys = new Keyboard(all, n => press(n)), low = {}, seen = new Set(); let check = () => {}, draw = () => {};
    let x = num(setup.x, 1.03, 1.02, 1.08), law = { a: num(setup.a, 440, 100, 1000), h: num(setup.h, 69, 40, 90), p: num(setup.p, 10, 1, 24) }, says = ["rule", "both"].includes(setup.says) ? setup.says : "key", aim = num(setup.hz, 1000, 220, 1760), at = num(setup.n, 75, 57, 93), add = num(setup.add, 0, -12, 12), tune = readTune(setup.tune) || TUNE;
    const S = globalThis.lab = { controls, saved, trials, found, tried, path, seen, kind, get key() { return cur; }, get x() { return x; }, get law() { return law; }, get fit() { return fitting(rule(law)).length; }, get aim() { return aim; }, get at() { return at; }, get add() { return add; }, get tune() { return tune; }, get running() { return !!stopRun; }, get sends() { return sends; } };

    choice(el("div", "note-tabs", hand), "What to do", PARTS, kind, k => { if (k !== kind) go(k); }).root.querySelector("legend").className = "vh";
    const buttons = () => el("div", "note-go", hand), stats = () => el("div", "stats", hand), write = (list, row, same, name) => { if (list.some(same)) return tell(`${name} is in the table already.`); list.push(row); low.table.set(list); check(S); };

    /* ---- sound ---- */
    const sound = () => setup.sound !== "0", loud = () => (setup.vol ? Math.min(10, Math.max(1, +setup.vol || 5)) : 5) / 10 * 0.3;
    const quiet = () => { for (const f of hush) f(); hush = []; }, play = (list, ms = 1100) => { quiet(); if (sound()) hush = list.map(f => tone(f, ms, { gain: loud() / list.length })); };
    /* A row of tones, one every STEP, so a light changes less than three times a second. each: [[hertz, ...], what to show]. */
    function run(each, b, end) {
        stopRun?.(true); quiet(); const t0 = performance.now() + 120, name = b.textContent, others = [...hand.querySelectorAll(".note-go button")].filter(q => q !== b); let i = -1, done = false; b.textContent = "Stop"; for (const q of others) q.disabled = true;
        const tick = () => { const k = Math.floor((performance.now() - t0) / STEP); if (k <= i) return; i = k; if (i >= each.length) return stop(false); play(each[i][0], i === each.length - 1 ? 1100 : STEP - 30); each[i][1]?.(); };
        const quit = controls.every(8, tick), gone = () => { if (document.hidden) stop(true); }; document.addEventListener("visibilitychange", gone);
        function stop(broken) { if (done) return; done = true; quit(); document.removeEventListener("visibilitychange", gone); stopRun = null; b.textContent = name; for (const q of others) q.disabled = false; if (broken) quiet(); end(broken); }
        stopRun = stop;
    }

    /* A key goes down, by mouse, finger, arrow keys, a controller or a music keyboard. message: the numbers that came through a real cable. */
    function press(n, message = null) {
        stopRun?.(true); n = Math.max(0, Math.min(127, n)); path.push(n); cur = n; seen.add(n); sends = message || sent(n); keep({ key: n === HOME ? null : n }); keys.show(n);
        if (kind === "back" && n >= 57 && n <= 93) { at = n; low.at.set(n); keep({ n }); } if (kind === "rule" && says === "both") tried.add(`both ${n} ${law.a}`);
        play(kind !== "rule" || says === "key" ? [hz(n)] : says === "rule" ? [rule(law)(n)] : [hz(n), rule(law)(n)], says === "both" && kind === "rule" ? 3000 : 1100); draw(true); check(S);
    }

    /* ---- the five parts. draw(pressed) brings the picture, the numbers and the line of words up to date ---- */
    if (kind === "keys") {
        const chart = new Chart(el("div", "", pic), { x: { min: 0, max: 10, step: 1, digits: 0, name: "Thousandths of a second" }, y: { min: -1.4, max: 1.15, hide: true } });
        const s = stats(); low.f = stat(s, "Frequency", { unit: "hertz" }); low.t = stat(s, "One wave takes", { unit: "thousandths", tone: "cold" });
        const r = buttons(); button(r, "Write it down", () => { write(saved, { n: cur, f: hz(cur) }, q => q.n === cur, `Key ${cur}`); saved.sort((a, b) => a.n - b.n); low.table.set(saved); }, "ember"); button(r, "Listen again", () => press(cur));
        const c = el("div", "panel note-cable", hand); el("h2", "", c, "What a music keyboard sends"); low.bytes = el("div", "bytes", c); const m = el("div", "note-mean quiet", c); for (const t of ["key down", "its number", "how hard"]) el("span", "", m, t);
        if (navigator.requestMIDIAccess) button(c, music ? "Music keyboard is on" : "Use a music keyboard", e => midi(e.currentTarget), "small");
        const g = el("figure", "note-old", hand); g.append(picture("midikeys", { view: "front", alt: "A music keyboard of 1983", sizes: "320px" })); el("figcaption", "quiet", g, "In 1983 two makers let their keyboards speak in numbers.");
        draw = () => {
            const f = hz(cur), t = 1000 / f, last = path.at(-2) === cur ? undefined : path.at(-2), wave = g => u => Math.sin(2 * Math.PI * g * u / 1000);
            chart.layers = [{ kind: "band", from: 0, to: Math.min(10, t), color: "ember" }, ...(last === undefined ? [] : [{ kind: "fn", f: wave(hz(last)), color: "cold", alpha: 0.6, wide: 2 }]), { kind: "fn", f: wave(f), color: "ember", wide: 3 }, { kind: "label", at: [Math.min(10, t) / 2, -1.2], text: "one wave", align: "center", dx: 0, dy: 7 }];
            chart.label = `The wave of key ${cur}: ${big(f / 100, 1)} waves in 10 thousandths of a second`; low.f.set(big(f)); low.t.set(t); low.bytes.replaceChildren(...sends.map((b, i) => el("span", i === 1 ? "hot" : "", null, String(b)))); keys.mark(saved.map(q => q.n));
            tell(`Key ${cur} has ${big(f)} hertz. The picture shows ${big(f / 100, 1)} of its waves.${last === undefined ? "" : ` The blue wave is key ${last}.`}`);
        };
    } else if (kind === "factor") {
        const chart = new Chart(el("div", "", pic), { x: { min: 68.4, max: 81.6, labels: Array.from({ length: 13 }, (_, i) => [69 + i, String(69 + i)]), name: "Key", quiet: true }, y: { min: 400, max: 1200, labels: ticks(400, 1200, 200), name: "Hertz" } }); let lit = -1;
        slider(hand, "One key up multiplies by", { min: 1.02, max: 1.08, step: 0.0001, value: x, digits: 4 }, v => { stopRun?.(true); x = v; keep({ x: v }); draw(); check(S); });
        const s = stats(); low.end = stat(s, "After 12 keys", { unit: "hertz" }); low.off = stat(s, "Off by", { unit: "hertz", tone: "cold" });
        const r = buttons(); low.listen = button(r, "Listen to the steps", () => {
            if (stopRun) return stopRun(true); const l = chain(x);
            run(l.map((f, i) => [i === 12 ? [f, hz(HIGH)] : [f], () => { lit = i; keys.show(HOME + i); draw(); }]), low.listen, broken => { lit = -1; keys.show(cur); draw(); if (!broken) { tried.add("steps"); tell(`The last tone was your ${big(l[12])} hertz together with the ${big(hz(HIGH))} of key 81.`); check(S); } });
        }, "ember"); button(r, "Write it down", () => write(trials, { x, e: chain(x)[12], d: chain(x)[12] - hz(HIGH) }, q => q.x === x, big(x, 4)));
        draw = pressed => {
            const l = chain(x), d = l[12] - hz(HIGH), dots = l.map((f, i) => [HOME + i, f]), real = [...seen].filter(n => n > HOME && n < HIGH).map(n => [n, hz(n)]);
            chart.layers = [{ kind: "hline", y: 880, color: "cold", dash: true }, { kind: "label", at: [HOME, 880], text: "880, twice as many as 440", color: "cold", dx: -4, dy: -8 }, { kind: "line", points: dots, color: "ember", alpha: 0.4, wide: 2 }, { kind: "dots", points: dots.filter(q => q[1] <= 1200), color: "ember", r: 6 }, ...(lit >= 0 ? [{ kind: "dots", points: [dots[lit]], color: "text", r: 9 }] : []), { kind: "dots", points: [[HOME, 440], [HIGH, 880]], color: "cold", r: 11, open: true }, { kind: "dots", points: real, color: "cold", r: 3.5 }];
            chart.label = `Twelve steps from key 69, each ${big(x, 4)} times the one before. They end at ${big(l[12])} hertz. Key 81 has 880.`; low.end.set(big(l[12])); low.off.set(plus(d)); if (stopRun) return; const k = cur - HOME;
            tell(pressed ? `Key ${cur} has ${big(hz(cur))} hertz.${k > 0 && k <= 12 ? ` Your step ${k} says ${big(l[k])}.` : ""}` : `440, then twelve times \u00d7 ${big(x, 4)}, ends at ${big(l[12])} hertz. That is ${off(d)}.`);
        };
    } else if (kind === "rule") {
        const chart = new Chart(el("div", "", pic), { x: { min: 56, max: 82, labels: [57, 60, 63, 66, 69, 72, 75, 78, 81].map(n => [n, String(n)]), name: "Key" }, y: { min: 0, max: 1000, labels: ticks(0, 1000, 200), name: "Hertz" } });
        low.rule = el("div", "note-rule", hand); low.rule.setAttribute("role", "img"); const p = el("div", "panel note-parts", hand), part = (name, k, o) => slider(p, name, { slim: true, value: law[k], ...o }, v => { law = { ...law, [k]: v }; keep({ [k]: v }); draw(); check(S); });
        part("Start with", "a", { min: 100, max: 1000, step: 0.01, digits: 2 }); part("at key", "h", { min: 40, max: 90, step: 1 }); part("Keys to double", "p", { min: 1, max: 24, step: 1 });
        choice(hand, "A key plays", [["key", "Its tone"], ["rule", "Your rule"], ["both", "Both"]], says, v => { says = v; keep({ says: v === "key" ? null : v }); press(cur); });
        const s = stats(); low.fit = stat(s, "Keys that fit"); low.here = stat(s, "Your rule at 69", { unit: "hertz", tone: "cold" });
        draw = () => {
            const f = rule(law), fit = fitting(f), v = f(cur), d = v - hz(cur), n = Math.abs(d), pts = l => l.map(k => [k, hz(k)]); low.rule.replaceChildren(); low.rule.setAttribute("aria-label", `f of n is ${big(law.a)} times 2 to the power of, n minus ${law.h}, divided by ${law.p}`);
            el("span", "", low.rule, "f(n) = "); el("b", "", low.rule, big(law.a)); el("span", "", low.rule, " \u00b7 2"); const up = el("sup", "", low.rule, "(n \u2212 "); el("b", "", up, String(law.h)); up.append(") / "); el("b", "", up, String(law.p));
            chart.layers = [{ kind: "fn", f, color: "ember", wide: 3 }, { kind: "dots", points: pts(KEYS.filter(k => !fit.includes(k))), color: "cold", open: true, r: 5 }, { kind: "dots", points: pts(fit), color: "cold", r: 6 }, ...(cur >= LOW && cur <= HIGH ? [{ kind: "vline", x: cur, color: "text2", dash: [3, 5], wide: 1.5 }, { kind: "dots", points: [[cur, v]], color: "ember", r: 7 }] : [])];
            chart.label = `Dots: the hertz of the 25 keys. Line: your rule. It fits ${fit.length} of them.`; low.fit.set(`${fit.length} of 25`); low.here.root.querySelector(".stat-name").textContent = `Your rule at ${cur}`; low.here.set(big(v)); low.table.set(KEYS.map(k => ({ n: k, f: hz(k), g: f(k) })));
            tell(fit.length === 25 ? `Your rule fits all 25 keys. At key ${cur} it says ${big(v)} hertz.` : `At key ${cur} your rule says ${big(v)} hertz${n < 0.005 ? ", exactly right." : `. The key has ${big(hz(cur))}, so that is ${off(d)}.`}${says === "both" && n > 0.2 && n < 12 ? ` Together they swell ${big(n, Math.abs(n - Math.round(n)) < 0.05 ? 0 : 1)} times a second.` : ""}`);
        };
    } else if (kind === "back") {
        const chart = new Chart(el("div", "", pic), { x: { min: 56, max: 94, labels: [57, 63, 69, 75, 81, 87, 93].map(n => [n, String(n)]), name: "Number" }, y: { min: 0, max: 2000, labels: ticks(0, 2000, 500), name: "Hertz" } }), set = v => { at = v; keep({ n: v }); draw(); check(S); };
        slider(hand, "Hertz to find", { min: 220, max: 1760, step: 1, value: aim, digits: 0, log: true }, v => { stopRun?.(true); aim = v; keep({ hz: v === 1000 ? null : v }); draw(); check(S); }); low.at = slider(hand, "Your number", { min: 57, max: 93, step: 0.01, value: at, digits: 2 }, v => { stopRun?.(true); set(v); });
        chart.onMove = v => { stopRun?.(true); const n = Math.round(Math.max(57, Math.min(93, v)) * 10) / 10; low.at.set(n); set(n); };
        const s = stats(); low.f = stat(s, "Your number gives", { unit: "hertz" }); low.off = stat(s, "Off by", { unit: "hertz", tone: "cold" });
        const r = buttons(); low.listen = button(r, "Listen", () => { if (stopRun) return stopRun(true); tell(`${big(aim, 0)} hertz, then your number, then both together.`); run([[[aim]], [[aim]], [[hz(at)]], [[hz(at)]], [[aim, hz(at)]]], low.listen, () => draw()); }, "ember"); button(r, "Write it down", () => write(found, { aim, n: at, d: hz(at) - aim }, q => q.aim === aim && q.n === at, `${big(at)} for ${big(aim, 0)} hertz`));
        draw = () => {
            const f = hz(at), d = f - aim, [lo, hi] = beside(aim); chart.layers = [{ kind: "line", points: Array.from({ length: 145 }, (_, i) => [57 + i / 4, hz(57 + i / 4)]), color: "cold", alpha: 0.7, wide: 2 }, { kind: "dots", points: Array.from({ length: 37 }, (_, i) => [57 + i, hz(57 + i)]), color: "cold", r: 4 }, { kind: "hline", y: aim, color: "ember", dash: true }, { kind: "label", at: [56.4, aim], text: `${big(aim, 0)} hertz`, color: "ember" }, { kind: "line", points: [[at, 0], [at, f]], color: "ember", wide: 2 }, { kind: "dots", points: [[at, f]], color: "ember", r: 8 }];
            chart.label = `The hertz of every number from 57 to 93. Your number ${big(at)} gives ${big(f)}. The line is at ${big(aim, 0)}.`; low.f.set(big(f)); low.off.set(plus(d)); keys.show(Number.isInteger(at) ? at : -1); if (stopRun) return;
            tell(!near(at, aim) ? `Number ${big(at)} gives ${big(f)} hertz. For ${big(aim, 0)} hertz that is ${off(d)}.` : lo === hi ? `Found: key ${lo} has ${big(aim, 0)} hertz.` : `Found: ${big(at)}. No key has ${big(aim, 0)} hertz. Key ${lo} is too low, and key ${hi} is too high.`);
        };
    } else {
        const line = name => new Chart(el("div", "", pic), { x: { min: 0, max: 8, labels: [], quiet: true }, y: { min: 48, max: 84, step: 6, digits: 0, name } }), left = line("In numbers"), right = line("In hertz"); let lit = -1, moved = true; pic.classList.add("two");
        slider(hand, "Add to every number", { min: -12, max: 12, step: 1, value: add, digits: 0 }, v => { stopRun?.(true); add = v; keep({ add: v || null }); draw(); check(S); });
        const s = stats(), r = buttons(); low.x = stat(s, "Every frequency times", { tone: "cold" });
        const listen = (d, b) => { if (stopRun) return stopRun(true); moved = d !== 0; run(tune.map((n, i) => [[hz(n + d)], () => { lit = i; keys.show(n + d); draw(); }]), b, broken => { lit = -1; moved = true; keys.show(-1); draw(); if (!broken) { tried.add("heard " + d); check(S); } }); };
        low.listen = button(r, "Listen", () => listen(add, low.listen), "ember"); low.first = button(r, "The first tune", () => listen(0, low.first));
        const f = el("form", "panel note-own", hand), l = el("label", "", f, "The tune in numbers"), t = el("input", "field", f), use = l => { stopRun?.(true); tune = l; t.value = l.join(" "); keep({ tune: l.join() === TUNE.join() ? null : l.join(" ") }); draw(); check(S); }; t.type = "text"; t.inputMode = "numeric"; t.autocomplete = "off"; l.htmlFor = t.id = "own"; t.value = tune.join(" ");
        const two = el("div", "row tight", f); el("button", "", two, "Use it").type = "submit"; button(two, "Our tune", () => use(TUNE)); el("p", "quiet", f, "2 to 12 numbers, from 36 to 96.");
        f.addEventListener("submit", e => { e.preventDefault(); const l = readTune(t.value); if (!l) return tell("Type at least two numbers from 36 to 96, with a space between them."); use(l); tell(`Your tune has ${l.length} notes. Listen, then move it.`); });
        draw = pressed => {
            const m = tune.map(n => n + add), both = [...tune, ...m], lo = Math.floor((Math.min(...both) - 1) / 6) * 6, hi = Math.ceil((Math.max(...both) + 1) / 6) * 6, most = Math.max(...both.map(hz)) * 1.05, step = most > 1200 ? 500 : 200, peak = Math.ceil(most / step) * step, bars = (l, css, on) => l.map((v, i) => ({ kind: "line", points: [[i + 0.16, v], [i + 0.84, v]], color: css, wide: i === on ? 13 : 7 }));
            for (const [c, g] of [[left, n => n], [right, hz]]) { c.axis({ max: tune.length }, c === right ? { min: 0, max: peak, labels: ticks(0, peak, step) } : { min: lo, max: hi, step: hi - lo > 36 ? 12 : 6 }); c.layers = [...bars(tune.map(g), "cold", moved && add ? -1 : lit), ...(add ? bars(m.map(g), "ember", moved ? lit : -1) : [])]; }
            left.label = `The tune in numbers: ${tune.join(", ")}.${add ? ` Moved: ${m.join(", ")}.` : ""}`; right.label = `The same tune in hertz: ${tune.map(n => big(hz(n), 0)).join(", ")}.${add ? ` Moved: ${m.map(n => big(hz(n), 0)).join(", ")}.` : ""}`; low.x.set(big(times(add), 4)); low.first.hidden = !add;
            low.table.set(tune.map((n, i) => ({ n, f: hz(n), m: m[i], g: hz(m[i]), x: hz(m[i]) / hz(n) }))); if (stopRun) return;
            tell(pressed ? `Key ${cur} has ${big(hz(cur))} hertz.` : add ? `Every number is ${Math.abs(add)} ${add > 0 ? "more" : "less"} than before. Every frequency is ${add % 12 ? big(times(add), 4) : times(add)} times what it was.` : "One tune, twice: in numbers and in hertz. Add a number to all of its notes.");
        };
    }
    const loudness = el("div", "panel note-sound", hand); toggle(loudness, "Sound", sound(), v => { keep({ sound: v ? null : 0 }); if (v) play([hz(cur)], 400); else quiet(); }); slider(loudness, "Volume", { min: 1, max: 10, step: 1, value: loud() / 0.03, digits: 0, slim: true }, v => { keep({ vol: v === 5 ? null : v }); play([hz(cur)], 400); });

    /* A real music keyboard. The browser asks before it opens the port, and the lab asks for nothing until somebody presses the button. */
    async function midi(b) {
        try {
            music ||= await navigator.requestMIDIAccess(); const hook = () => { for (const i of music.inputs.values()) i.onmidimessage = e => { const m = [...e.data]; if ((m[0] & 0xf0) === 0x90 && m[2] > 0) act.press(m[1], m); }; };
            hook(); music.onstatechange = hook; b.textContent = "Music keyboard is on"; tell(music.inputs.size ? "Press a key on your music keyboard." : "The browser sees no music keyboard yet. Plug one in with a USB cable.");
        } catch { tell("The browser did not open the port for music keyboards. The keys on the screen do the same."); }
    }

    /* ---- the notes ---- */
    const list = el("div", "", notes); low.table = new Readings(el("div", kind === "tune" ? "note-close" : "", notes), { file: kind, removable: false, ...TABLES[kind] }); const mine = { keys: saved, factor: trials, back: found }[kind], plain = low.table.text; low.table.text = (c, v) => Math.abs(+v?.toFixed(c.digits)) >= 1000 ? big(v, c.digits) : plain(c, v);      // the comma is for reading, and what is copied has none
    if (mine) { low.table.set(mine); low.table.onChange = rows => { if (!rows.length && mine.length) { mine.length = 0; draw(); } }; }
    check = tasks(list, STEPS[kind], { keep: true });

    act = { press, step: d => press(Math.max(LOW, Math.min(HIGH, cur + d))), again: () => press(cur), write: () => [...hand.querySelectorAll(".note-go button")].find(b => b.textContent === "Write it down")?.click(), listen: () => (low.listen || { click: () => press(cur) }).click() };
    leave.push(controls.on("press", k => { const d = { left: -1, right: 1, up: 12, down: -12 }[k]; if (d) act.step(d); else ({ a: act.again, x: act.write, start: act.listen })[k]?.(); }));
    keys.show(kind === "tune" || kind === "back" && !Number.isInteger(at) ? -1 : kind === "back" ? at : cur); draw(); check(S);
}

/* Arrow keys go one key or twelve keys on. Space and Enter play the key again. A field, a slider and a button keep their own keys. */
addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input, textarea, select")) return; const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: 12, ArrowDown: -12 }[e.key];
    if (d) act.step(d); else if ((e.key === " " || e.key === "Enter") && !e.repeat && !e.target.closest?.("button, a")) act.again(); else return; e.preventDefault();
});
go(PARTS.some(([k]) => k === setup.do) ? setup.do : "keys");
