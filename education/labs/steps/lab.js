/* The steps lab. Three things to do: step to a beat for two minutes, count a pulse for 15 seconds, and look at what the heart did
   in a graph. Steps come from a mat, foil buttons, keys, a finger or one switch, and the lab works just as well when nobody
   touches it and a whole room steps along. */

import { Controls } from "../lib/input.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { tone, soundDelay } from "../lib/sound.js";
import { $, el, setup, keep, stat, choice, chips, toggle, slider, button, tasks, top, readNumber } from "../lib/ui.js";
import { SPEEDS, PATTERNS, LETTERS, CLASS, STUDENT, read, turned, steps, perMinute, judge, average, level, pulses, middle, pace, heartbeats } from "./model.js";

const controls = new Controls();
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), FIND = 10, CLOCK = 15, REST = 120;
const draw = (n, a, p) => { const e = document.createElementNS("http://www.w3.org/2000/svg", n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
const TURN = { U: 0, R: 90, D: 180, L: 270 }, WORD = { U: "up", R: "right", D: "down", L: "left" }, ARROW = "M50 11 89 52H66V88H34V52H11z";
const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`, after = s => s ? `${s} steps a minute` : "rest", feels = { light: "light work", moderate: "moderate work", vigorous: "vigorous work" };
/* What a student counted: { speed, clock, count, hard }. One row for each speed and clock, and it stays while the page is open. */
const table = [], ours = [], tried = new Set();
const row = (speed, secs = CLOCK) => { let r = table.find(q => q.speed === speed && q.clock === secs); if (!r) { table.push(r = { speed, clock: secs, count: null, hard: null }); table.sort((a, b) => a.speed - b.speed || a.clock - b.clock); } return r; };
const own = () => [0, ...SPEEDS].map(s => table.find(r => r.speed === s && r.clock === CLOCK && r.count)).filter(Boolean);

/* ---- the mat with its four arrows, and above it the next eight steps ---- */

class Mat {
    /* press(letter, time): somebody stepped on an arrow. turn(i): somebody pressed one of the eight steps. */
    constructor(root, { press, turn }) {
        const all = this.all = el("div", "steps-in steps-play", el("div", "steps-scene", root)), side = (css, name) => { const d = el("div", "steps-side " + css, all), b = el("b", "", d); return [b, el("span", "", d, name)]; };
        const strip = el("div", "steps-strip", all); strip.setAttribute("role", "group"); strip.setAttribute("aria-label", "Eight steps, played again and again");
        this.boxes = Array.from({ length: 8 }, (_, i) => { const b = el("button", "steps-box", strip); b.type = "button"; draw("path", { d: ARROW }, draw("svg", { viewBox: "0 0 100 100", "aria-hidden": "true" }, b)); b.addEventListener("click", () => turn(i)); return b; });
        [this.time] = side("steps-left", "to go"); [this.count, this.of] = side("steps-right", "");
        const s = draw("svg", { class: "steps-mat", viewBox: "0 0 340 340", role: "group", "aria-label": "A mat with four arrows" }, el("div", "steps-floor", all));
        draw("rect", { class: "steps-edge", x: 1, y: 1, width: 338, height: 338, rx: 26 }, s); this.tiles = {};
        for (const [k, c, r] of [["", 0, 0], ["U", 1, 0], ["", 2, 0], ["L", 0, 1], ["", 1, 1], ["R", 2, 1], ["", 0, 2], ["D", 1, 2], ["", 2, 2]]) {
            const x = 12 + c * 107, y = 12 + r * 107; if (!k) { draw("rect", { class: "steps-plain", x, y, width: 102, height: 102, rx: 14 }, s); continue; }
            const g = this.tiles[k] = draw("g", { class: "steps-tile", role: "button", tabindex: 0, "aria-label": `Arrow ${WORD[k]}` }, s); draw("rect", { x, y, width: 102, height: 102, rx: 14 }, g);
            draw("path", { d: ARROW, transform: `translate(${x + 51} ${y + 51}) rotate(${TURN[k]}) scale(.86) translate(-50 -50)` }, g); g.at = [x + 36, y + 14];
            g.addEventListener("pointerdown", e => { if (!e.button) { e.preventDefault(); press(k, e.timeStamp); } }); g.addEventListener("keydown", e => { if (e.key === "Enter" && !e.repeat) { e.preventDefault(); e.stopPropagation(); press(k, e.timeStamp); } });
        }
        const sole = x => { const g = draw("g", { class: "steps-sole" }, s); draw("path", { d: "M15 0c10 0 15 9 14.5 26-.5 13-4.5 18-3.5 30C27 68 22.500 74 15 74S3 68 4 56c1-12-3-17-3.500-30C0 9 5 0 15 0z" }, g); draw("path", { class: "steps-heel", d: "M4 53h22" }, g); g.home = [x, 133]; return g; };
        this.soles = [sole(136), sole(174)]; this.last = 1; this.big = el("div", "steps-big", all); this.big.hidden = true; this.big.setAttribute("aria-hidden", "true"); this.stand();
    }

    pattern(p) { this.p = p; this.boxes.forEach((b, i) => { b.firstChild.style.transform = `rotate(${TURN[p[i]]}deg)`; b.setAttribute("aria-label", `Step ${i + 1}: ${WORD[p[i]]}. Press to turn it.`); }); }
    move(foot, to) { this.soles[foot].style.transform = `translate(${to[0]}px, ${to[1]}px)`; }
    stand() { this.soles.forEach((s, i) => this.move(i, s.home)); }
    /* A foot goes to an arrow, and the other one comes back to the middle. Left and right have a foot of their own. */
    step(k, real) { const f = k === "L" ? 0 : k === "R" ? 1 : 1 - this.last; this.move(1 - f, this.soles[1 - f].home); this.move(f, this.tiles[k].at); this.last = f; this.all.classList.toggle("real", real); }
    /* The arrow of beat i lights, and the next one has an edge. */
    light(i) {
        const on = i >= 0, k = on ? this.p[i % 8] : "", next = i >= -1 ? this.p[(i + 1) % 8] : ""; for (const q in this.tiles) { this.tiles[q].classList.toggle("on", q === k); this.tiles[q].classList.toggle("next", q === next && q !== k); }
        this.boxes.forEach((b, j) => b.classList.toggle("on", on && j === i % 8));
    }
    touch(k) { const t = this.tiles[k]; t.classList.add("down"); setTimeout(() => t.classList.remove("down"), 160); }
}

/* ---- one minute as four rows of 15 seconds: the clock for the pulse ---- */

/* A hand with two fingers of the other hand on its wrist. Both are only shapes, without a skin. */
function wrist(root) {
    const s = draw("svg", { class: "steps-wrist", viewBox: "0 0 350 214", role: "img", "aria-label": "Two fingers lie on the inside of a wrist, on the side of the thumb" }, root), line = (d, w, css) => draw("path", { d, "stroke-width": w, class: css }, s);
    draw("path", { class: "steps-palm", d: "M-6 92C60 92 110 100 158 102c14-2 24-16 44-18 22-2 44 0 62 8l4 90c-18 12-60 14-84 4-12-5-20-10-30-10C104 176 58 184-6 184z" }, s);
    line("M196 100C214 84 232 66 252 46", 29, "steps-finger"); line("M262 104h68", 22, "steps-finger"); line("M264 127h76", 22, "steps-finger"); line("M264 150h66", 22, "steps-finger"); line("M260 172h48", 20, "steps-finger");
    line("M160 104c-4 22-4 48 0 70M210 104c20 8 30 26 30 52", 2.5, "steps-crease"); line("M112-20C114 30 120 70 129 104", 29, "steps-other"); line("M148-20C149 30 153 72 158 108", 29, "steps-other");
    draw("rect", { class: "steps-nail", x: 119, y: 84, width: 17, height: 21, rx: 8, transform: "rotate(-13 127 94)" }, s); draw("rect", { class: "steps-nail", x: 148, y: 88, width: 17, height: 21, rx: 8, transform: "rotate(-7 156 98)" }, s);
    draw("circle", { class: "steps-spot", cx: 144, cy: 104, r: 39 }, s);
}
function heart(root) { const s = draw("svg", { class: "steps-heart", viewBox: "0 0 200 180", role: "img", "aria-label": "The heart of the practice student" }, root); draw("path", { d: "M100 168C54 132 18 100 18 62c0-26 19-44 42-44 17 0 31 9 40 25 9-16 23-25 40-25 23 0 42 18 42 44 0 38-36 70-82 106z" }, s); return s; }

const SCALE = [["sitting", 0, 0], ["I can sing", 1, 4], ["I can talk, not sing", 5, 6], ["only a few words", 7, 8], ["all I can", 9, 10]];
class Minute {
    /* typed(count): somebody wrote a number. felt(n): somebody chose a number from 0 to 10. */
    constructor(root, { typed, felt }) {
        const all = this.all = el("div", "steps-in steps-minute", el("div", "steps-scene", root)), head = el("div", "steps-top", all); this.view = el("div", "steps-view", head); const c = el("div", "steps-clock", head); this.num = el("b", "", c); this.cap = el("span", "", c);
        const f = this.feel = el("fieldset", "steps-feel", head); el("legend", "", f, "How hard did it feel?"); this.hard = Array.from({ length: 11 }, (_, i) => { const l = el("label", "steps-" + (i < 1 ? "sit" : level(i)), f), r = el("input", "", l); r.type = "radio"; r.name = "hard"; r.value = i; el("b", "", l, String(i)); r.addEventListener("change", () => felt(i)); return r; });
        for (const [name, a, b] of SCALE) { const w = el("span", "steps-" + (a < 1 ? "sit" : level(a)), f, name); w.style.gridColumn = `${a + 1} / ${b + 2}`; }
        const rows = el("div", "steps-rows", all); this.rows = [0, 1, 2, 3].map(i => { el("span", "steps-name", rows, `${i * 15} to ${i * 15 + 15} s`); const band = el("div", "steps-band", rows), fill = el("i", "steps-fill", band), marks = el("div", "", band); return { band, fill, marks, sum: el("b", "", rows) }; });
        const s = el("form", "steps-sum", all), l = el("label", "", s, "I counted"), i = this.input = el("input", "", l); i.type = "text"; i.inputMode = "numeric"; i.autocomplete = "off"; i.maxLength = 3; i.setAttribute("aria-label", "Beats that I counted"); this.out = el("span", "", s); this.out.setAttribute("aria-live", "polite");
        const read = () => { const n = readNumber(i.value); typed(Number.isInteger(n) && n > 0 ? n : null); }; i.addEventListener("input", read); s.addEventListener("submit", e => { e.preventDefault(); read(); i.blur(); });
    }
    mode(feel, waits = false) { this.feel.hidden = !feel; this.view.hidden = feel; this.all.classList.toggle("feels", feel); this.all.classList.toggle("waits", waits); }
    person(practice) { this.view.replaceChildren(); this.pump = practice ? heart(this.view) : (wrist(this.view), null); }
    clear(secs) { this.secs = secs; this.rows.forEach(({ band, marks, fill, sum }) => { marks.replaceChildren(); fill.style.transform = "scaleX(0)"; sum.textContent = ""; band.querySelectorAll(".steps-cut").forEach(e => e.remove()); }); if (secs < 15) for (let t = secs; t < 60; t += secs) if (t % 15) el("i", "steps-cut", this.rows[Math.floor(t / 15)].band).style.left = `${t % 15 / .15}%`; this.input.value = ""; this.out.textContent = ""; }
    time(t) { this.rows.forEach((r, i) => { r.fill.style.transform = `scaleX(${Math.max(0, Math.min(1, t / 15 - i))})`; }); }
    tick(t, css = "") { el("i", "steps-tick " + css, this.rows[Math.min(3, Math.floor(t / 15))].marks).style.left = `${t % 15 / .15}%`; }
    /* The beats that were counted, then the same beats again until the minute is full. */
    whole(times, n) {
        for (const r of this.rows) r.marks.replaceChildren(); const parts = 60 / this.secs;
        for (let p = 0; p < parts; p++) for (const t of times) this.tick(t + p * this.secs, p ? "again" : "");
        this.rows.forEach((r, i) => { const all = times.length * parts / 4; r.sum.textContent = this.secs === 15 ? String(n) : this.secs === 60 ? String(times.filter(t => Math.floor(t / 15) === i).length) : Number.isInteger(all) ? String(all) : ""; r.sum.classList.toggle("again", i > 0 && this.secs < 60); });
        this.out.replaceChildren(); el("span", "", this.out, `\u00d7 ${parts} =`); el("b", "", this.out, String(perMinute(n, this.secs))); el("span", "", this.out, "beats a minute");
    }
    beat() { const h = this.pump; if (!h) return; h.classList.add("on"); clearTimeout(this.off); this.off = setTimeout(() => h.classList.remove("on"), 130); }
}

/* ---- the three things to do ---- */

let leave = [], act = {}, stopRun = null;
function go(kind) {
    stopRun?.(); stopRun = null; for (const f of leave) f(); leave = []; keep({ do: kind === "step" ? null : kind }); for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("span", "", el("div", "word", stage)); word.setAttribute("aria-live", "polite"); const tell = t => { if (word.textContent !== t) word.textContent = t; }; act = { kind };
    const S = globalThis.lab = { controls, kind, table, ours, tried, phase: "ready", beats: [], presses: [], get mine() { return own(); }, main: () => act.main?.() }; let check = () => {};
    const sound = () => setup.sound !== "0", loud = () => (setup.vol ? Math.min(10, Math.max(1, +setup.vol || 5)) : 5) / 10 * 0.3, note = (hz, ms, part = 1) => { if (sound()) tone(hz, ms, { gain: loud() * part, shape: "triangle" }); };
    S.drum = one => { note(one ? 220 : 165, 80); note(one ? 990 : 740, 26, .45); }; S.thump = () => note(150, 90, .9);
    choice(el("div", "steps-tabs", hand), "What to do", [["step", "Step"], ["pulse", "Pulse"], ["graph", "Graph"]], kind, k => { if (k !== kind) go(k); }).root.querySelector("legend").className = "vh";
    const list = el("div", "", notes), box = el("div", "", notes);
    const T = kind === "graph" ? null : new Readings(box, { title: "Your table", file: "my-pulse", removable: false, empty: "Your counts come here. They stay in this page.", columns: [{ key: "a", name: "steps", digits: 0 }, { key: "b", name: "counted" }, { key: "c", name: "a minute", digits: 0 }, { key: "d", name: "0 to 10", digits: 0 }] });
    const show = () => { T?.set(table.map(r => ({ a: r.speed || "rest", b: r.count ? `${r.count} in ${r.clock} s` : "", c: r.count ? perMinute(r.count, r.clock) : "", d: r.hard ?? "" }))); check(S); };
    const volume = () => { const p = el("div", "panel steps-sound", hand); toggle(p, "Sound", sound(), v => { keep({ sound: v ? null : 0 }); if (v) S.drum(true); }); slider(p, "Volume", { min: 1, max: 10, step: 1, value: loud() / 0.03, digits: 0, slim: true }, v => { keep({ vol: v === 5 ? null : v }); S.drum(true); }); };
    ({ step: stepping, pulse: counting, graph: looking })[kind]();
    if (T) { T.onChange = r => { if (!r.length && table.length) { table.length = 0; check(S); } }; show(); }

    /* One look at the clock every four thousandths of a second. each(now) does what is due, paint(now) draws. */
    function run(each, paint) {
        const off = controls.every(4, () => each(performance.now())); let frame = 0, on = true; const p = () => { if (!on) return; paint(performance.now()); frame = requestAnimationFrame(p); }; p();
        return () => { on = false; off(); cancelAnimationFrame(frame); };
    }

    /* ---- stepping ---- */
    function stepping() {
        let speed = SPEEDS.includes(+setup.speed) ? +setup.speed : 90, secs = +setup.secs >= 2 && +setup.secs <= 180 ? +setup.secs : 120, mine = read(setup.pat), halt = null, foot, main = [], stops = [], beatNow = -9, quiet = 0;
        const pattern = () => mine || PATTERNS[speed], practice = () => setup.heart === "practice", mat = new Mat(stage, { press, turn: i => { if (S.phase !== "ready") return; const p = [...pattern()]; p[i] = turned(p[i]); mine = p.join(""); keep({ pat: mine }); mat.pattern(mine); opt.set("own", true); tried.add("own"); tell("These are your own eight steps now. Press Start to try them."); } });
        const pulse = new Minute(stage, { typed: n => typed(n), felt: n => { const r = row(speed); r.hard = n; tell(`${n} is ${n ? feels[level(n)] : "sitting"}. ${n < 5 ? "You could sing." : n < 7 ? "You can talk and not sing." : "You can say only a few words."}`); show(); } }); pulse.all.parentNode.hidden = true;
        const C = choice(hand, "Steps a minute", SPEEDS.map(s => [s, String(s)]), speed, v => pick(+v)), L = choice(hand, "How long?", [[120, "2 minutes"], [60, "1 minute"], [30, "30 s"]], secs, v => { secs = +v; keep({ secs: secs === 120 ? null : secs }); ready(); });
        const go_ = el("div", "steps-go", hand); main.push(button(go_, "Start", () => act.main(), "ember")); stops.push(button(go_, "Stop", () => stop("Stopped."))); button(go_, "Large", () => large(true)).title = "The mat fills the window, for a whole room";
        const s = el("div", "stats", hand), made = stat(s, "Your steps", { digits: 0 }), off = stat(s, "Off the beat", { digits: 0, unit: "thousandths", tone: "cold" });
        const opt = chips(hand, "Settings", [["heart", "Practice student\u2019s pulse"], ["own", "My own steps"]], new Set([...(practice() ? ["heart"] : []), ...(mine ? ["own"] : [])]), (k, v) => { if (k === "heart") { keep({ heart: v ? "practice" : null }); return tell(v ? "After the steps you count the pulse of the practice student." : "After the steps you count your own pulse."); } mine = v ? mine || PATTERNS[speed] : null; keep({ pat: mine }); mat.pattern(pattern()); tell(v ? "Press the small arrows at the top to turn them." : "These are our eight steps."); });
        volume(); const next = el("div", "steps-next", hand); button(next, "Next student", () => { const r = own(); if (!r.length) return tell("The table is empty already."); for (const q of r) ours.push({ speed: q.speed, beats: perMinute(q.count), hard: q.hard }); table.length = 0; tell("The points went to the class graph without a name. The table is empty for the next student."); ready(true); show(); }); el("p", "quiet", next, "Puts your points into the class graph, without a name.");
        foot = el("div", "steps-foot", stage); main.push(button(foot, "Start", () => act.main(), "ember")); stops.push(button(foot, "Stop", () => stop("Stopped."))); const C2 = choice(foot, "Steps a minute", SPEEDS.map(s => [s, String(s)]), speed, v => pick(+v)); button(foot, "Smaller", () => large(false));
        const large = v => { keep({ big: v }); document.documentElement.classList.toggle("steps-large", v); }; large(!!setup.big); leave.push(() => document.documentElement.classList.remove("steps-large"));
        const label = (t, no = false) => { for (const b of main) { b.textContent = t; b.disabled = no; } }, pick = v => { speed = v; keep({ speed: v === 90 ? null : v }); C.set(v); C2.set(v); mine = opt && setup.pat ? mine : null; ready(); };
        const view = m => { mat.all.parentNode.hidden = m; pulse.all.parentNode.hidden = !m; };

        function ready(still) {
            halt?.(); halt = null; S.phase = "ready"; view(false); label("Start"); for (const b of stops) b.disabled = true; mat.pattern(pattern()); mat.light(-9); mat.stand(); mat.big.hidden = true; mat.all.classList.remove("real"); mat.time.textContent = clock(secs); mat.count.textContent = String(steps(speed, secs)); mat.of.textContent = "steps in all"; made.set(null); off.set(null);
            if (!still) tell(`${speed} steps a minute. Press Start and step on the arrow that lights.`);
        }
        function stop(t) { if (S.phase === "ready") return; ready(true); quiet = performance.now() + 500; tell(t); }
        S.stop = stop;

        /* Four beats to count in, then one arrow for each beat. */
        function start() {
            if (performance.now() < quiet) return; const gap = 60000 / speed, n = Math.round(steps(speed, secs)), t0 = performance.now() + 500 + 4 * gap, end = t0 + n * gap, delay = () => sound() ? Math.min(250, soundDelay()) : 0; let k = -4, shown = -9, second = -1, lastPress = -1e9;
            S.beats = Array.from({ length: n }, (_, i) => t0 + i * gap); S.presses = []; S.off = []; S.phase = "in"; halt?.(); view(false); label("To the pulse", true); for (const b of stops) b.disabled = false; mat.light(-1); mat.of.textContent = `of ${n} steps`; mat.count.textContent = "0"; tell("Count along: 1, 2, 3, 4."); document.activeElement?.blur?.();
            const each = now => { while (k < n && now >= t0 + k * gap - delay()) { S.drum(((k % 4) + 4) % 4 === 0); k++; } if (now >= end) find(); };
            const paint = now => {
                const i = Math.floor((now - t0) / gap); if (i !== shown && i >= -4 && i < n) {
                    shown = i; mat.big.hidden = i >= 0; if (i < 0) mat.big.textContent = String(i + 5); else { if (S.phase === "in") { S.phase = "go"; label("To the pulse"); tell(`${speed} steps a minute. One step on each beat.`); } mat.light(i); mat.count.textContent = String(i + 1); if (now - lastPress > 2500) mat.step(pattern()[i % 8], false); }
                }
                const left = Math.max(0, Math.ceil((end - Math.max(t0, now)) / 1000)); if (left !== second) { second = left; mat.time.textContent = clock(left); }
            };
            S.take = (key, t) => { if (t < t0 - gap / 2) return; lastPress = t; S.presses.push(t); mat.step(key || pattern()[Math.max(0, shown) % 8], true); const j = judge(S.beats, S.presses, gap); S.off = j.off; made.set(S.presses.length); off.set(average(j.off)); };
            const end_ = run(each, paint); halt = end_;
        }
        /* The steps are over. Ten seconds to find the pulse, fifteen to count, and the rest of two minutes to write and to walk slowly. */
        function find() {
            halt?.(); const over = performance.now(), r = row(speed); r.made = S.presses.length; r.off = average(S.off); tried.add("stepped" + speed); S.phase = "find"; S.over = over; view(true); pulse.person(practice()); pulse.mode(false, true); pulse.clear(CLOCK); pulse.cap.textContent = "until you count"; pulse.input.disabled = true;
            label("Count now"); tell(practice() ? "Stand still. You count the beats of the practice student\u2019s heart." : "Stand still. Put two fingers on your wrist, below the thumb."); let second = -1; if (!table.some(q => q.count || q.hard !== null)) show();
            const t1 = () => over + FIND * 1000; halt = run(now => { if (now >= t1()) count(); }, now => { const s = Math.ceil((t1() - now) / 1000); if (s !== second && s >= 0) { second = s; pulse.num.textContent = String(s); } });
        }
        function count() { halt?.(); S.phase = "count"; label("Counting", true); tell("Count every beat."); halt = clockwork(pulse, CLOCK, practice() ? heartbeats(speed, CLOCK) : [], () => rest()); }
        function rest() {
            halt?.(); S.phase = "rest"; const last = speed === 150, to = last ? null : SPEEDS[SPEEDS.indexOf(speed) + 1]; pulse.mode(true); pulse.input.disabled = false; pulse.hard.forEach(i => { i.checked = false; }); pulse.cap.textContent = "to rest"; tell("How many beats did you count? Write it down and take it times 4."); label(last ? "Open the graph" : `Next: ${to}`); let second = -1, rung = false; if (!matchMedia("(pointer: coarse)").matches && !setup.big) pulse.input.focus();
            const end = S.over + REST * 1000; halt = run(now => { if (!rung && now >= end) { rung = true; note(523, 260); tell(last ? "Three speeds are done. Which one was moderate for you?" : `Ready for ${to} steps a minute? Press the orange button.`); } }, now => { const s = Math.max(0, Math.ceil((end - now) / 1000)); if (s !== second) { second = s; pulse.num.textContent = clock(s); } }); act.next = () => last ? go("graph") : pick(to); show();
        }
        function typed(n) { const r = row(speed); r.count = n; if (n) { pulse.whole(practice() && n === STUDENT.count[speed] ? heartbeats(speed, CLOCK) : even(n, CLOCK), n); tell(practice() && n !== STUDENT.count[speed] ? `The heart beat ${STUDENT.count[speed]} times. One beat more or less is 4 a minute.` : `${n} times 4 is ${perMinute(n)} beats a minute.`); tried.add("counted"); } else pulse.out.textContent = ""; show(); }

        /* A step, or a try before the round begins. key null: a button without an arrow, which counts for whatever arrow is lit. */
        function press(key, t) { if (S.phase === "in" || S.phase === "go") { S.take(key, t); if (key) mat.touch(key); return; } if (S.phase !== "ready" || !key) return; mat.touch(key); mat.step(key, true); S.drum(false); tried.add("touch"); }
        act.main = () => ({ ready: start, go: find, find: count, rest: () => act.next() })[S.phase]?.(); act.press = press; act.any = t => S.phase === "ready" ? start() : (S.phase === "in" || S.phase === "go") && press(null, t); act.back = () => { if (S.phase !== "ready") stop("Stopped."); else large(false); }; act.speed = i => S.phase === "ready" && pick(SPEEDS[i]);
        const gone = () => { if (document.hidden && !["ready", "rest"].includes(S.phase)) stop("Stopped, because this page was out of sight."); }; document.addEventListener("visibilitychange", gone); leave.push(() => document.removeEventListener("visibilitychange", gone)); stopRun = () => halt?.();
        check = tasks(list, [
            { text: "Press Start. Step on the arrow that lights, clap, or press a button.", hint: "Any button counts. Without a mat just step along.", done: s => [...tried].some(q => q.startsWith("stepped")) },
            { text: "Stand still, find your pulse and count for 15 seconds. Type your number.", done: s => s.table.some(r => r.count) },
            { text: "How hard was it? Choose a number from 0 to 10.", done: s => s.table.some(r => r.hard !== null) },
            { text: "Rest. Then do the same with 120 and with 150.", done: s => SPEEDS.every(v => s.table.some(r => r.speed === v && r.count)) },
            { text: "Which speed is a 5 or a 6 for you? Is it the same for somebody else?" },
        ], { keep: true });
        ready();
    }

    /* Beats of a pulse that nobody drew: as many as were counted, evenly. */
    function even(n, secs) { return Array.from({ length: Math.min(n, 250) }, (_, i) => (i + .5) * secs / n); }
    /* The clock itself: a tone, the seconds, the beats of the practice heart if there is one, and a tone at the end. */
    function clockwork(M, secs, beats, done) {
        const t0 = performance.now() + 60; let k = 0, second = -1, over = false; M.clear(secs); M.cap.textContent = "seconds left"; note(660, 220); M.all.classList.add("live");
        const end = run(now => { const t = (now - t0) / 1000; while (k < beats.length && t >= beats[k]) { M.tick(beats[k]); M.beat(); S.thump(); k++; } if (t >= secs && !over) { over = true; end(); M.all.classList.remove("live"); M.time(secs); M.num.textContent = "0"; note(660, 160); note(990, 420, .8); done(); } }, now => { const t = Math.max(0, Math.min(secs, (now - t0) / 1000)), s = Math.ceil(secs - t); M.time(t); if (s !== second) { second = s; M.num.textContent = String(s); } });
        return () => { over = true; end(); M.all.classList.remove("live"); };
    }

    /* ---- counting ---- */
    function counting() {
        let who = setup.who === "me" ? "me" : "practice", speed = SPEEDS.includes(+setup.after) ? +setup.after : 0, secs = [6, 60].includes(+setup.clock) ? +setup.clock : CLOCK, halt = null;
        const M = new Minute(stage, { typed, felt: () => {} }), beats = () => who === "practice" ? heartbeats(speed, secs) : []; M.mode(false);
        choice(hand, "Whose pulse?", [["practice", "Practice student"], ["me", "Mine"]], who, v => { who = v; keep({ who: v === "me" ? "me" : null }); ready(); }); choice(hand, "After how many steps a minute?", [[0, "rest"], ...SPEEDS.map(s => [s, String(s)])], speed, v => { speed = +v; keep({ after: speed || null }); ready(); }); choice(hand, "Count for", [[6, "6 s"], [15, "15 s"], [60, "60 s"]], secs, v => { secs = +v; keep({ clock: secs === CLOCK ? null : secs }); ready(); });
        const g = el("div", "steps-go", hand), main = button(g, "Start", () => act.main(), "ember"), st = el("div", "stats", hand), got = stat(st, "You counted", { digits: 0 }), min = stat(st, "Beats a minute", { digits: 0, tone: "cold" }); volume();
        const times = () => 60 / secs;
        function ready() {
            halt?.(); halt = null; S.phase = "ready"; M.person(who === "practice"); M.clear(secs); M.num.textContent = String(secs); M.cap.textContent = "seconds"; M.input.disabled = false; main.textContent = "Start"; got.set(null); min.set(null);
            tell(who === "practice" ? `The practice student ${speed ? `after two minutes at ${speed}` : "at rest"}. Press Start and count the beats for ${secs} seconds.` : "Put two fingers on your wrist, below the thumb. When you feel the beat, press Start.");
        }
        function done() { halt = null; S.phase = "asked"; main.textContent = "Again"; tell("How many beats did you count? Type the number."); if (!matchMedia("(pointer: coarse)").matches) M.input.focus(); }
        function typed(n) {
            if (S.phase === "count") return; got.set(n); min.set(n && perMinute(n, secs)); if (!n) { M.out.textContent = ""; return; } const b = beats(), r = row(speed, secs); r.count = n; tried.add(`${who} ${speed} ${secs}`); M.whole(b.length === n ? b : even(n, secs), n);
            const t = times(), d = n - b.length; tell(`${n} ${t === 1 ? "beats in a whole minute." : `times ${t} is ${perMinute(n, secs)} beats a minute.`}${who === "practice" && S.phase === "asked" ? d ? ` The heart beat ${b.length} times. Each beat that you miss is ${t} a minute.` : " That is every beat." : ""}`); show();
        }
        act.main = () => { if (S.phase === "count") { ready(); return tell("Stopped."); } M.clear(secs); S.phase = "count"; M.input.disabled = true; main.textContent = "Stop"; got.set(null); min.set(null); tell("Count every beat."); const b = beats(); halt = clockwork(M, secs, b, () => { M.input.disabled = false; done(); }); };
        act.any = () => S.phase !== "count" && act.main(); act.back = () => S.phase === "count" && act.main(); const gone = () => { if (document.hidden && S.phase === "count") act.main(); }; document.addEventListener("visibilitychange", gone); leave.push(() => document.removeEventListener("visibilitychange", gone)); stopRun = () => halt?.();
        check = tasks(list, [
            { text: "Press Start and count the beats of the practice student. Type your number.", done: s => s.table.some(r => r.count) },
            { text: "The clock ran for 15 seconds. Why does the lab take your number times 4?", hint: "Look at the four rows." },
            { text: "Choose 150 and count again. How much faster is the heart now?", done: s => s.table.some(r => r.speed === 150 && r.count) },
            { text: "Choose Mine. Find your own pulse and count it at rest.", done: s => tried.has("me 0 15") },
            { text: "After 150, count for 60 s. Why is it less than 38 times 4?", hint: "Look at the four rows again.", done: s => s.table.some(r => r.speed === 150 && r.clock === 60 && r.count) },
        ], { keep: true });
        ready();
    }

    /* ---- the graph ---- */
    function looking() {
        const PILE = innerWidth < 780 ? 6 : 4.4; let see = setup.see === "hard" ? "hard" : "heart", who = setup.who === "ours" ? "ours" : "class", on = new Set(["mid", "pace", "sum"].filter(k => setup[k])), one = CLASS.some(s => s.id === +setup.one) ? +setup.one : 0;
        const chart = new Chart(el("div", "steps-chart", stage), { x: { min: -10, max: 163, step: 30, name: "Steps a minute" }, y: { min: 0, max: 200, step: 20, name: "Heartbeats a minute" }, label: "" });
        const V = choice(hand, "What do you want to see?", [["heart", "The pulse"], ["hard", "How hard it felt"]], see, v => { see = v; keep({ see: v === "hard" ? v : null }); tried.add(v); paint(); }), W = choice(hand, "Whose points?", [["class", "Practice class"], ["ours", "Our class"]], who, v => { who = v; keep({ who: v === "ours" ? v : null }); paint(); });
        const turn = (k, v) => { on[v ? "add" : "delete"](k); keep({ [k]: v }); if (v) tried.add(k); paint(k); }, K = chips(hand, "Lines", [["mid", "The middle"], ["pace", "Pace of the feet"]], on, turn), N = chips(hand, "Numbers", [["sum", "Count the moderate ones"]], on, turn);
        const st = el("div", "stats", hand), stats = SPEEDS.map(s => stat(st, `At ${s}`, { digits: 0, tone: "cold" })), F = slider(el("div", "panel steps-one", hand), "One student", { min: 0, max: 15, step: 1, value: one, digits: 0, slim: true }, v => { one = v; keep({ one: v || null }); if (v) tried.add("one"); paint("one"); });
        const add = el("form", "panel steps-add", hand); el("h2", "", add, "A point for our class"); const line = el("div", "steps-line", add), field = (name, node) => { const l = el("label", "", line, name); l.append(node); return node; }, sel = field("steps", document.createElement("select")); for (const s of [0, ...SPEEDS]) { const o = el("option", "", sel, s ? String(s) : "rest"); o.value = s; } sel.value = 90; sel.className = "field"; const num = () => { const i = document.createElement("input"); i.type = "text"; i.inputMode = "numeric"; i.autocomplete = "off"; i.className = "field"; i.maxLength = 3; return i; }, bt = field("beats a minute", num()), hd = field("0 to 10", num()), put = el("button", "ember", line, "Add"); put.type = "submit";
        add.addEventListener("submit", e => { e.preventDefault(); const b = readNumber(bt.value), h = hd.value.trim() ? readNumber(hd.value) : null, ok = b >= 30 && b <= 230, okh = h === null || h >= 0 && h <= 10; bt.toggleAttribute("aria-invalid", !ok); hd.toggleAttribute("aria-invalid", !okh); if (!ok || !okh) return tell(ok ? "How hard it felt is a number from 0 to 10." : "A pulse for this graph lies between 30 and 230 beats a minute."); ours.push({ speed: +sel.value, beats: b, hard: h }); bt.value = hd.value = ""; bt.focus(); who = "ours"; W.set(who); keep({ who }); show_(); paint(); });
        const R = new Readings(box, { title: "The points of our class", file: "our-class", max: 200, tools: ["copy", "save", "clear"], empty: "No points yet. Add them here, or press \u201cNext student\u201d under Step.", columns: [{ key: "a", name: "steps", digits: 0 }, { key: "beats", name: "beats a minute", digits: 0 }, { key: "hard", name: "0 to 10", digits: 0 }] }); let quiet = false;
        const about = el("div", "panel steps-about", notes); el("h2", "", about, "The practice class"); el("p", "", about, "15 students stepped at 90, 120 and 150 steps a minute, two minutes each. After each round they counted their pulse and said how hard it was."); el("p", "quiet", about, "We made these numbers up. They are the same every time.");
        const show_ = () => { quiet = true; R.set(ours.map(q => ({ a: q.speed || "rest", ...q }))); quiet = false; }; R.onChange = r => { if (!quiet) { ours.splice(0, ours.length, ...r.map(({ speed, beats, hard }) => ({ speed, beats, hard }))); paint(); } };
        const values = (s, k) => who === "class" ? k === "hard" ? CLASS.map(q => q.hard[s]).filter(v => v !== undefined) : CLASS.map(q => perMinute(q.count[s])) : ours.filter(q => q.speed === s && q[k === "hard" ? "hard" : "beats"] !== null).map(q => q[k === "hard" ? "hard" : "beats"]);
        /* Equal numbers stand side by side. */
        const pile = (s, l) => { const n = new Map(), all = new Map(); for (const v of l) all.set(v, (all.get(v) || 0) + 1); return l.map(v => { const i = n.get(v) || 0; n.set(v, i + 1); return [s + (i - (all.get(v) - 1) / 2) * PILE, v]; }); };
        S.dots = (s, k = see) => pile(s, values(s, k)); S.values = values; S.chart = chart;
        function paint(why) {
            const hard = see === "hard", at = hard ? SPEEDS : [0, ...SPEEDS], L = [], mids = at.map(s => [s, middle(values(s, see))]).filter(p => p[1] !== null), big = innerWidth > 1700; K.root.hidden = hard; N.root.hidden = !hard; add.hidden = who !== "ours"; F.root.parentNode.hidden = who !== "class"; box.hidden = who !== "ours"; about.hidden = !box.hidden;
            chart.axis({ min: hard ? 72 : -10, max: hard ? 168 : 163, labels: at.map(s => [s, s ? String(s) : "rest"]) }, { min: 0, max: hard ? 10.6 : 200, step: hard ? 1 : 20, name: hard ? "How hard it felt" : "Heartbeats a minute" });
            if (hard) L.push({ kind: "band", y0: 4.5, y1: 6.5, color: "cold", alpha: .2 }, { kind: "label", at: [73, 5.5], text: "moderate", color: "cold", align: "left", dy: 8 }, { kind: "label", at: [73, 8], text: "vigorous", color: "text2", align: "left", dy: 8 }, { kind: "label", at: [73, 2.5], text: "light", color: "text2", align: "left", dy: 8 });
            const pace_ = on.has("pace") && !hard && mids.some(p => p[0] === 90); L.push({ kind: "dots", points: at.flatMap(s => pile(s, values(s, see))), color: "text2", r: (big ? 7.5 : 5.5) + (hard ? 1.5 : 0), alpha: one && who === "class" ? .45 : .85 });
            if (on.has("mid") && !hard) { L.push({ kind: "line", points: mids, color: "cold", wide: 2.5 }); for (const [s, m] of mids) L.push({ kind: "line", points: [[s - 8, m], [s + 8, m]], color: "cold", wide: 5 }, { kind: "label", at: [s, m], text: String(+m.toFixed(1)), color: "cold", align: s === 150 ? "right" : "left", dx: (s === 150 ? -1 : 1) * (big ? 42 : 34), dy: s ? 5 : 20 }); }
            if (pace_) { const m = mids.find(p => p[0] === 90)[1]; L.push({ kind: "line", points: [[0, 0], [150, pace(150, m)]], color: "ember", dash: true, wide: 2.5 }, { kind: "label", at: [150, pace(150, m)], text: `the pace of the feet: ${+pace(150, m).toFixed(0)}`, color: "ember", align: "right", dx: 6, dy: -10 }); }
            if (one && who === "class") { const p = at.map(s => pile(s, values(s, see))[one - 1]); L.push({ kind: "line", points: p, color: "text", wide: 2.5 }, { kind: "dots", points: p, color: "text", r: big ? 9 : 7 }); }
            const mine_ = own().map(r => [r.speed, hard ? r.hard : perMinute(r.count)]).filter(p => p[1] !== null && (!hard || p[0])); if (mine_.length) L.push({ kind: "line", points: mine_, color: "ember", wide: 3 }, { kind: "dots", points: mine_, color: "ember", r: big ? 9 : 7 }, { kind: "label", at: mine_.at(-1), text: "your table", color: "ember", align: "right", dx: -12, dy: 18 });
            chart.layers = L; const n = s => values(s, see).length, mod = s => values(s, "hard").filter(v => level(v) === "moderate").length; SPEEDS.forEach((s, i) => stats[i].set(!on.has(hard ? "sum" : "mid") || !n(s) ? null : hard ? `${mod(s)} of ${n(s)}` : middle(values(s, "heart")))); st.classList.toggle("steps-mod", hard);
            const m = s => +(middle(values(s, "heart")) ?? 0).toFixed(1), name = who === "class" ? "the practice class" : "our class", empty = !SPEEDS.some(n);
            tell(empty ? "Our class has no points yet." : one && who === "class" ? hard ? `Student ${one}: ${SPEEDS.map(s => CLASS[one - 1].hard[s]).join(", ")}. Moderate at ${SPEEDS.find(s => level(CLASS[one - 1].hard[s]) === "moderate")} steps a minute.` : `Student ${one}: ${[0, ...SPEEDS].map(s => perMinute(CLASS[one - 1].count[s])).join(", ")} beats a minute.` : hard ? on.has("sum") && !empty ? `Moderate at 120: ${mod(120)} of ${n(120)}. Count the dots on the blue band.` : "Each dot is one student. 5 and 6 are moderate." : why === "pace" && pace_ ? `The feet do two thirds more steps at 150 than at 90. The middle heart beats ${m(150)} times and not ${+pace(150, m(90)).toFixed(0)}.` : on.has("mid") && n(90) && n(150) ? `The middle of ${name}: ${m(90)} beats at 90 steps, ${m(150)} at 150.` : `Each dot is one heart. The upper dots beat faster.`);
            chart.label = empty ? "An empty graph" : hard ? SPEEDS.map(s => `at ${s} steps: ${values(s, "hard").sort((a, b) => a - b).join(", ")}`).join(". ") : at.map(s => `${s ? `at ${s} steps` : "at rest"}: ${values(s, "heart").sort((a, b) => a - b).join(", ")}`).join(". "); check(S);
        }
        /* A press on a dot picks its student. */
        chart.root.addEventListener("click", e => { if (who !== "class") return; const b = chart.root.getBoundingClientRect(), f = chart.frame, X = v => b.left + f.l + (v - chart.x.min) / (chart.x.max - chart.x.min) * f.w, Y = v => b.top + f.t + (chart.y.max - v) / (chart.y.max - chart.y.min) * f.h; let best = 26, hit = 0; for (const s of see === "hard" ? SPEEDS : [0, ...SPEEDS]) pile(s, values(s, see)).forEach((p, i) => { const d = Math.hypot(X(p[0]) - e.clientX, Y(p[1]) - e.clientY); if (d < best) { best = d; hit = i + 1; } }); one = hit === one ? 0 : hit; F.set(one); keep({ one: one || null }); if (one) tried.add("one"); paint("one"); }); chart.root.classList.add("steps-pick");
        act.any = () => {}; act.main = () => {};
        check = tasks(list, [
            { text: "Press \u201cThe middle\u201d. How fast does the middle heart beat at 90 steps, and at 150?", done: s => tried.has("mid") },
            { text: "From 90 to 150 the feet do two thirds more. Does the heart too? Guess, then press \u201cPace of the feet\u201d.", done: s => tried.has("pace") },
            { text: "Look at 120 only. How far apart are the slowest and the fastest heart?" },
            { text: "Press \u201cHow hard it felt\u201d. For how many of the 15 is 120 moderate?", done: s => tried.has("hard") },
            { text: "Follow two students. Why can\u2019t one speed be right for both?", hint: "Press a dot, or move \u201cOne student\u201d.", done: s => tried.has("one") },
        ], { keep: true });
        show_(); paint();
    }
}

/* Arrows of a mat are the D-pad or the four buttons at the same places. Every other button is a step without an arrow. */
const MAT = { left: "L", x: "L", down: "D", a: "D", up: "U", y: "U", right: "R", b: "R" };
controls.on("press", (k, now) => { if (act.kind !== "step") { if (k === "start") act.any?.(now); return; } if (MAT[k]) act.press(MAT[k], now); else if (k === "start" || lab.phase !== "ready") act.any(now); });
addEventListener("keydown", e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const text = e.target.closest?.("input[type=text], textarea, select"), k = e.key, busy = ["in", "go"].includes(lab.phase) && act.kind === "step", still = e.target.closest?.("input, button, a, [role=button]");
    if (k === "Escape") return act.back?.(); if (text) return; const way = { ArrowLeft: "L", ArrowDown: "D", ArrowUp: "U", ArrowRight: "R" }[k];
    if (way && act.kind === "step" && (busy || !still)) act.press(way, e.timeStamp); else if (k === " " && (busy || !still)) act.any(e.timeStamp); else if (k === "Enter" && !still) act.main(); else if ("123".includes(k) && act.speed && !busy) act.speed(+k - 1); else return; e.preventDefault();
});
go(["pulse", "graph"].includes(setup.do) ? setup.do : "step");
