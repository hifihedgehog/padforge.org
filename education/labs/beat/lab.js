/* The beat lab: one bar of music is a strip of paper, and the strip is 1 whole. Notes are parts of it. Three things to do:
   fill the bar until the parts make exactly 1, play it and read how early or late each press was, and change the beat to see
   that the parts stay and the seconds change. All rhythms are the students' own or ours. */

import { Controls } from "../lib/input.js";
import { picture } from "../lib/museum.js";
import { Readings } from "../lib/readings.js";
import { tone, soundDelay } from "../lib/sound.js";
import { calm } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, chips, toggle, slider, button, tasks, top, fmt } from "../lib/ui.js";
import { FULL, LANES, NOTES, letter, write, read, total, starts, lowest, said, sum, rhythm, parts, seconds, judge, average, PRACTICE } from "./model.js";

const controls = new Controls();
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), BEATS = [40, 60, 80, 100, 120], WORDS = { 1: "", 2: "half", 4: "quarter", 8: "eighth" };
const READY = { h: "1h4h", q: "1q2q3q4q", e: "1e2e3e4e5e4e3e2e", mix: "1h2q3e4e" };
const draw = (n, a, p) => { const e = document.createElementNS("http://www.w3.org/2000/svg", n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
const a_ = n => (n === 1 ? "an " : "a ") + NOTES[letter(n)].name;

/* A fraction the way it is written by hand, one number over the other. For the ear it is "3 eighths". */
function part([a, b], css = "") {
    const f = el("span", "beat-part " + css); f.setAttribute("role", "img"); f.setAttribute("aria-label", b === 1 ? String(a) : `${a} ${b === 2 && a > 1 ? "halves" : WORDS[b] + (a > 1 ? "s" : "")}`);
    el("b", "", f, String(a)); if (b > 1) el("i", "", f, String(b)); return f;
}
/* The sign of a note: a head, open for the two long ones, a stem for all but the whole note, a flag for the eighth. */
function sign(n) {
    const s = draw("svg", { class: "beat-sign", viewBox: "0 0 22 36", "aria-hidden": "true" }), open = n > 2, x = n === 8 ? 11 : 8;
    draw("ellipse", { cx: x, cy: 29.5, rx: n === 8 ? 7.6 : 6.4, ry: n === 8 ? 4.9 : 4.7, transform: `rotate(${n === 8 ? 0 : -22} ${x} 29.5)`, fill: open ? "none" : "currentColor", stroke: "currentColor", "stroke-width": open ? 2.6 : 1 }, s);
    if (n < 8) draw("path", { d: "M14.2 27.4V3", stroke: "currentColor", "stroke-width": 2.2, fill: "none" }, s); if (n === 1) draw("path", { d: "M14.2 3c.8 6.2 7 7.4 5.4 15.4-.8-4.6-3-6.2-5.4-6.9z", fill: "currentColor" }, s);
    return s;
}

/* ---- the stage: five strings, the count, the strip of paper ---- */

class Scene {
    /* press(lane, time): somebody pressed a color. take(i): somebody pressed a note. */
    constructor(root, { press, take = null }) {
        const all = this.all = el("div", "beat-in", el("div", "beat-scene", root)); this.take = take; el("div", "beat-wood", all);
        this.heads = LANES.map((l, i) => { const b = el("button", `beat-head beat-c${i}`, all); b.type = "button"; b.style.gridRow = i + 1; el("b", "", b, String(i + 1)); el("small", "", b, l.letter); b.setAttribute("aria-label", `${l.name}, key ${i + 1}, button ${l.letter}`); b.addEventListener("click", e => { if (e.detail === 0) press(i, performance.now()); }); return b; });
        const field = this.field = el("div", "beat-field", all); field.setAttribute("role", "group");
        this.lanes = LANES.map((l, i) => { const d = el("div", `beat-lane beat-c${i}`, field); el("i", "beat-ghost", d); return d; });
        /* While a round runs, a press counts at the touch. Else it counts as a click, so that a finger can still move the page. */
        const both = (e, i) => { e.addEventListener("pointerdown", ev => { if (this.live && !ev.button) { ev.preventDefault(); press(i, ev.timeStamp); } }); e.addEventListener("click", ev => { if (!this.live && ev.detail) press(i, ev.timeStamp); }); }; this.heads.forEach(both); this.lanes.forEach(both);
        this.lines = el("div", "beat-lines", field); this.big = el("div", "beat-big", field); this.big.hidden = true; this.big.setAttribute("aria-hidden", "true");
        const row = (n, name, css) => { el("span", "beat-side", all, name).style.gridRow = n; const d = el("div", css, all); d.style.gridRow = n; return d; };
        this.count = row(6, "Count", "beat-count"); this.count.setAttribute("aria-hidden", "true"); this.paper = row(7, "1 bar", "beat-paper"); this.ruler = row(8, "", "beat-ruler"); this.ruler.setAttribute("aria-hidden", "true");
        this.over = el("div", "beat-over", all); this.now = el("i", "beat-now", this.over); this.now.hidden = true; this.live = false;
        this.low = el("div", "beat-low", all);
    }

    bar(list, next = 0) {
        this.list = list; const n = total(list), cells = this.cells = Math.max(FULL, n), at = starts(list); this.all.style.setProperty("--cells", cells); this.all.classList.toggle("over", n > FULL); this.all.classList.toggle("tight", cells > 11); this.field.setAttribute("aria-label", list.length ? "The bar: " + list.map(q => `${a_(q.n)} on ${LANES[q.lane].name}`).join(", ") : "The bar is empty");
        for (const e of this.field.querySelectorAll(".beat-block")) e.remove(); this.paper.replaceChildren(); this.lines.replaceChildren(); this.count.replaceChildren(); this.ruler.replaceChildren();
        const place = (e, from, n) => { e.style.setProperty("--from", from); if (n) e.style.setProperty("--n", n); return e; };
        for (let i = 0; i <= cells; i++) { place(el("i", i === 0 || i === FULL ? "wall" : i % 2 ? "" : "beat", this.lines), i); if (i < FULL) place(el("span", i % 2 ? "" : "beat", this.count, i % 2 ? "&" : String(i / 2 + 1)), i); if (i) place(el("span", i === FULL ? "end" : "", this.ruler, `${i}/8`), i); }
        if (n > FULL) place(el("i", "beat-out", this.lines), FULL, n - FULL);
        this.blocks = list.map((q, i) => { const b = place(el(this.take ? "button" : "span", `beat-block beat-c${q.lane}`, this.field), at[i], q.n); b.style.setProperty("--lane", q.lane); b.append(sign(q.n), part(lowest(q.n))); if (this.take) { b.type = "button"; b.setAttribute("aria-label", `Take out the ${NOTES[letter(q.n)].name} on ${LANES[q.lane].name}`); b.addEventListener("click", () => this.take(i)); } return b; });
        list.forEach((q, i) => { const p = place(el("span", `beat-piece beat-c${q.lane}`, this.paper), at[i], q.n); p.append(part(lowest(q.n))); });
        for (const g of this.lanes) place(g.firstChild, n, next); this.all.classList.toggle("ghosts", next > 0 && n + next <= FULL);
    }

    /* pos: where the light is, in eighths. Before 0 the count runs in. null: nothing runs. */
    at(pos) {
        const on = pos !== null, beat = on ? Math.floor(pos / 2) : -9, in_ = on && pos < 0 && pos >= -FULL, to = calm() ? Math.floor(Math.max(0, pos)) : pos;
        this.now.hidden = !on || pos < 0 || pos > this.cells; if (!this.now.hidden) this.now.style.transform = `translateX(${to / this.cells * this.width}px)`;
        if (beat !== this.beat) { this.beat = beat; const k = in_ ? beat + 4 : beat; [...this.count.children].forEach((e, i) => e.classList.toggle("on", on && pos >= -FULL && i === 2 * k)); this.big.hidden = !in_; if (in_) this.big.textContent = String(k + 1); }
        const s = starts(this.list), i = on && pos >= 0 ? s.findIndex((q, j) => pos >= q && pos < q + this.list[j].n) : -1; if (i !== this.lit) { this.blocks[this.lit]?.classList.remove("on"); this.blocks[i]?.classList.add("on"); this.lit = i; }
    }
    run(on, live) { this.live = on && live; this.all.classList.toggle("live", this.live); this.width = this.over.clientWidth; this.lit = -1; this.beat = null; for (const b of this.blocks) b.classList.remove("on"); }
    touch(lane) { for (const h of lane === null ? this.heads : [this.heads[lane]]) { h.classList.add("down"); setTimeout(() => h.classList.remove("down"), 140); } }
}

/* ---- the three things to do ---- */

let leave = [], act = {}, doing = ["fill", "play", "tempo"].includes(setup.do) ? setup.do : "fill", mine = read(setup.bar), stopRun = null;
const isFull = l => total(l) === FULL, found = new Map(), rounds = [], saved = [];

function go(kind) {
    stopRun?.(true); for (const f of leave) f(); leave = []; doing = kind; keep({ do: kind === "fill" ? null : kind });
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("span", "", el("div", "word", stage)); word.setAttribute("aria-live", "polite"); const tell = (...t) => word.replaceChildren(...t);
    let len = 2, use = READY[setup.use] ? setup.use : "mine", bpm = +setup.bpm; if (!BEATS.includes(bpm)) bpm = kind === "tempo" ? 60 : 80;
    if (kind !== "fill" && (use === "mine" && !isFull(mine))) use = kind === "tempo" ? "mix" : "q";
    const list = () => kind === "fill" || use === "mine" ? mine : read(READY[use]);
    const S = globalThis.lab = { controls, get kind() { return kind; }, get bar() { return write(list()); }, get full() { return isFull(list()); }, get bpm() { return bpm; }, get running() { return !!stopRun; }, found, rounds, saved, last: null, tried: new Set(), start: who => start(who) };
    const scene = new Scene(stage, { press: (i, t) => press(i, t), take: kind === "fill" ? i => out(i) : null }); let check = () => {}, low = {};

    /* the middle column */
    choice(el("div", "beat-tabs", hand), "What to do", [["fill", "Fill"], ["play", "Play"], ["tempo", "Tempo"]], kind, k => { if (k !== kind) go(k); }).root.querySelector("legend").className = "vh";
    const sound = () => setup.sound !== "0", loud = () => (setup.vol ? Math.min(10, Math.max(1, +setup.vol || 5)) : 5) / 10 * 0.3;
    const knock = lane => { if (sound()) tone(LANES[lane ?? 1].hz, 120, { gain: loud(), shape: "triangle" }); }, click = one => { if (sound()) tone(one ? 1320 : 990, 36, { gain: loud() * 0.5, shape: "triangle" }); };

    if (kind === "fill") {
        const c = choice(el("div", "beat-len", hand), "How long is the next note?", [8, 4, 2, 1].map(n => [n, ""]), len, v => pick(+v)); act.len = v => { c.set(v); pick(v); };
        c.root.querySelectorAll("label").forEach((l, i) => { const n = [8, 4, 2, 1][i]; l.lastChild.append(sign(n), part(lowest(n))); l.firstChild.setAttribute("aria-label", NOTES[letter(n)].name); });
        const pick = v => { len = v; scene.bar(mine, len); tell(`${a_(v)[0].toUpperCase() + a_(v).slice(1)} is ${said(lowest(v))} of the bar. Press a color.`); };
        const r = el("div", "beat-go", hand); low.listen = button(r, "Listen", () => stopRun ? stopRun(true) : start("listen"), "ember"); button(r, "Take back", () => out(mine.length - 1)); button(r, "Clear", () => { mine = []; changed(); tell("The bar is empty. Choose a length, then press a color."); }); share(r);
        const s = el("div", "stats", hand); low.filled = stat(s, "Filled"); low.left = stat(s, "Left", { tone: "cold" }); low.ways = stat(s, "Ways found", { digits: 0 });
        chips(hand, "Settings", [["eighths", "Check in eighths"]], new Set(setup.eighths ? ["eighths"] : []), (k, v) => { keep({ eighths: v }); S.tried.add("eighths"); lower(); check(S); });
        low.sum = el("div", "beat-sum", scene.low);
    } else {
        low.which = el("div", "", hand); which();
        choice(hand, "Beats a minute", BEATS.map(b => [b, String(b)]), bpm, v => { stopRun?.(true); S.last = null; bpm = +v; keep({ bpm }); S.tried.add("bpm" + bpm); lower(); if (kind === "tempo") tell(`${bpm} beats a minute. A quarter note takes ${fmt(seconds(2, bpm), 2)} seconds.`); check(S); });
        const r = el("div", "beat-go", hand);
        if (kind === "play") {
            low.start = button(r, "Start", () => stopRun ? stopRun(true) : start("you"), "ember"); low.listen = button(r, "Listen", () => stopRun ? stopRun(true) : start("listen")); button(r, "Practice player", () => start("practice")).title = "Its numbers are made up"; share(r);
            const s = el("div", "stats", hand); low.hit = stat(s, "Notes you hit"); low.avg = stat(s, "Off by, on average", { digits: 0, unit: "thousandths", tone: "cold" });
            chips(hand, "Settings", [["colors", "The colors count"]], new Set(setup.colors ? ["colors"] : []), (k, v) => { keep({ colors: v }); tell(v ? "Now each note wants its own color. Space still plays every note." : "Now any color plays the next note."); });
        } else {
            low.listen = button(r, "Listen", () => stopRun ? stopRun(true) : start("listen"), "ember"); button(r, "Write it down", () => { if (saved.some(q => q.b === bpm)) return tell(`${bpm} beats a minute is in the table already.`); saved.push({ b: bpm, one: seconds(2, bpm), all: seconds(8, bpm) }); saved.sort((a, b) => a.b - b.b); low.table.set(saved); check(S); });
            const s = el("div", "stats", hand); low.one = stat(s, "A quarter note", { digits: 2, unit: "s", tone: "cold" }); low.all = stat(s, "The whole bar", { digits: 1, unit: "s", tone: "cold" });
        }
    }
    const loudness = el("div", "panel beat-sound", hand); toggle(loudness, "Sound", sound(), v => { keep({ sound: v ? null : 0 }); if (v) knock(2); }); slider(loudness, "Volume", { min: 1, max: 10, step: 1, value: loud() / 0.03, digits: 0, slim: true }, v => { keep({ vol: v === 5 ? null : v }); knock(2); });
    if (kind === "fill") { const g = el("figure", "beat-guitar", hand); g.append(picture("guitar", { view: "front", alt: "A plastic guitar with five colored buttons on its neck", sizes: "320px" })); el("figcaption", "quiet", g, "The colors are those of a plastic guitar of 2005."); }

    /* the notes */
    const list_ = el("div", "", notes), box = el("div", "", notes);
    low.table = kind === "fill" ? new Readings(box, { title: "Ways you found", file: "bars", names: i => i + 1, removable: false, tools: ["copy"], empty: "Every way that makes exactly 1 comes here.", columns: [{ key: "way", name: "the notes in their order" }] })
        : kind === "play" ? new Readings(box, { title: "Your rounds", file: "rounds", names: i => i + 1, removable: false, tools: ["copy", "clear"], empty: "Each round comes here.", columns: [{ key: "who", name: "who" }, { key: "b", name: "beats", digits: 0 }, { key: "hit", name: "hit" }, { key: "off", name: "off by (s)", digits: 3 }] })
        : new Readings(box, { title: "Seconds", file: "tempo", removable: false, tools: ["copy", "clear"], empty: "Press \u201cWrite it down\u201d for each beat you try.", columns: [{ key: "b", name: "beats a minute", digits: 0 }, { key: "one", name: "a quarter note", digits: 2 }, { key: "all", name: "the bar", digits: 1 }] });
    low.table.set(kind === "fill" ? [...found.values()] : kind === "play" ? rounds : saved); low.table.onChange = r => { if (r.length) return; if (kind === "play") rounds.length = 0; else saved.length = 0; };

    function share(root) { button(root, "Send this bar", async e => { const b = e.currentTarget; keep({ bar: write(list()) || null }); try { await navigator.clipboard.writeText(location.href); b.textContent = "Copied"; tell("The link to your bar is copied. Paste it into a message to a friend."); } catch { b.textContent = "Copy the address"; } setTimeout(() => { b.textContent = "Send this bar"; }, 1800); S.tried.add("sent"); check(S); }); }
    /* Which bar is played: the student's own one or one of ours. */
    function which() {
        const o = [["h", "Halves"], ["q", "Quarters"], ["e", "Eighths"]]; if (kind === "tempo") o.splice(0, 3, ["mix", "Ours"]); if (isFull(mine)) o.unshift(["mine", "Your bar"]);
        low.which.replaceChildren(); if (o.length > 1) choice(low.which, "Which bar?", o, use, v => { stopRun?.(true); use = v; keep({ use: v === "mine" ? null : v }); S.last = null; show(); tell(`${sum(list())} = 1`); });
    }

    /* ---- filling ---- */
    function press(lane, t) {
        if (stopRun) return hit(lane, t); scene.touch(lane); knock(lane);
        if (kind !== "fill") return S.tried.add("touch") && tell(kind === "play" ? `${lane === null ? "Any note" : LANES[lane].name[0].toUpperCase() + LANES[lane].name.slice(1)}. Press Start, wait for 1, 2, 3, 4, then play.` : "Press Listen and watch both strips.");
        const n = total(mine); if (n >= FULL) return tell(n > FULL ? "The bar is too long already. Take a note back." : "The bar is full. Take a note back first, or press Clear.");
        mine = [...mine, { lane, n: len }]; changed();
    }
    function out(i) { if (i < 0) return tell("The bar is empty."); stopRun?.(true); mine = mine.filter((_, k) => k !== i); changed(); }
    let whole = isFull(mine) ? parts(mine) : "";
    function changed() {
        const n = total(mine), key = rhythm(mine); keep({ bar: write(mine) || null }); scene.bar(mine, len);
        if (n > FULL) { S.tried.add("over"); tell(`${said([n - FULL, 8])} too much. A bar holds 1 and no more. Take a note back.`); }
        else if (n < FULL) tell(n ? `${said([FULL - n, 8])} is left.` : "The bar is empty. Choose a length, then press a color.");
        else {
            const p = parts(mine), same = [...found.keys()].some(k => [...k].sort().join() === [...key].sort().join()), had = found.has(key), count = k => p.split(k).length - whole.split(k).length;
            if (whole && count("q") === -1 && count("e") === 2 && count("h") === 0) S.tried.add("swap"); whole = p;
            if (!had) { found.set(key, { way: sum(mine) }); low.table.set([...found.values()]); }
            tell(`The parts make exactly 1. The bar is full. ${had ? "You had this way before." : same ? "The same parts in a new order: the sum stays, the rhythm is new." : ""}`);
        }
        lower(); check(S);
    }

    /* What stands under the strip of paper: the sum, the presses, or the seconds. */
    function lower() {
        const l = list(), n = total(l), box = low.sum;
        if (kind === "fill") {
            low.filled.set(`${n}/8`); low.left.set(n > FULL ? "none" : `${FULL - n}/8`); low.ways.set(found.size); low.listen.disabled = !n || n > FULL; box.replaceChildren();
            const line = (css, make) => { const r = el("div", css, box); l.forEach((q, i) => { if (i) el("span", "", r, "+"); r.append(make(q)); }); if (l.length) { el("span", "", r, "="); r.append(part([n, 8], "sum")); if (n === FULL) { el("span", "", r, "="); el("span", "one", r, "1"); } } };
            line("", q => part(lowest(q.n))); if (!l.length) el("p", "quiet", box, "The sum of your notes comes here."); else if (setup.eighths) { line("small", q => part([q.n, 8])); }
        } else if (kind === "tempo") {
            low.one.set(seconds(2, bpm)); low.all.set(seconds(8, bpm)); const s = scene.low; s.replaceChildren(); s.className = "beat-low beat-secs"; low.strips = [];
            for (const [b, name] of [[60, "at 60"], [bpm, "at " + bpm]]) { el("span", "beat-side", s, name); const r = el("div", "beat-time", s), p = el("div", "beat-long" + (low.strips.length ? " yours" : ""), r); p.style.setProperty("--s", seconds(8, b)); starts(l).forEach((q, i) => { const e = el("i", `beat-c${l[i].lane}`, p); e.style.setProperty("--n", l[i].n); }); el("b", "", r, `${+seconds(8, b).toFixed(1)} s`).style.setProperty("--s", seconds(8, b)); low.strips.push(p); }
            el("span", "beat-side", s, "seconds"); const x = el("div", "beat-axis", s); for (let i = 0; i <= 6; i++) el("span", "", x, String(i)).style.setProperty("--s", i); low.light = el("i", "beat-light", x); low.light.hidden = true;
        } else marks();
    }
    function show() { scene.bar(list(), kind === "fill" ? len : 0); lower(); low.hit?.set(null); low.avg?.set(null); }

    /* ---- the row of presses: a line where each note starts, and a mark where the press came ---- */
    function marks(r = S.last) {
        const s = scene.low, l = list(), ms = seconds(1, bpm) * 1000; s.replaceChildren(); s.className = "beat-low beat-marks"; el("span", "beat-side", s, r?.who === "practice" ? "Player" : "You"); const f = el("div", "beat-hits", s);
        starts(l).forEach((q, i) => {
            const at = el("i", "due", f); at.style.setProperty("--from", q); const v = r?.off[i]; if (v === null || v === undefined) { if (r?.done) { const t = el("span", "none", f, "no press"); t.style.setProperty("--from", q); } return; }
            const m = el("i", "hit", f); m.style.setProperty("--from", q + v / ms); const t = el("span", "", f); t.style.setProperty("--from", q); el("b", "", t, String(Math.abs(v))); t.append(v > 0 ? "late" : v < 0 ? "early" : "exactly");
        });
        for (const v of r?.extra || []) el("i", "hit more", f).style.setProperty("--from", v / ms); el("p", "quiet", s, `Early or late, in thousandths of a second.${r?.rate ? ` The lab looked ${r.rate} times a second.` : ""}`);
    }

    /* ---- one round: a count of four beats, then the bar ---- */
    function start(who) {
        const l = list(); stopRun?.(true); if (!isFull(l) && who !== "listen" || total(l) > FULL || !l.length) return tell("Fill the bar first.");
        const ms = seconds(1, bpm) * 1000, count = who === "listen" ? 0 : FULL, t0 = performance.now() + 400 + count * ms, at = starts(l).map(q => t0 + q * ms), presses = [], due = []; let looks = 0, since = performance.now(), delay = sound() ? Math.min(250, soundDelay()) : 0, frame = 0, done = false;
        for (let b = -count / 2; b < 4; b++) due.push({ t: t0 + b * 2 * ms, go: () => click(b % 4 === 0), early: true });
        if (who === "listen") l.forEach((q, i) => due.push({ t: at[i], go: () => knock(q.lane), early: true }));
        if (who === "practice") l.forEach((q, i) => due.push({ t: at[i] + PRACTICE[i], go: t => add(q.lane, t) }));
        due.sort((a, b) => a.t - b.t); S.times = at; S.last = who === "listen" ? S.last : { off: l.map(() => null), extra: [], who }; if (who !== "listen") { low.hit.set(null); low.avg.set(null); marks(); }
        scene.run(true, who === "you"); word.setAttribute("aria-live", "off"); for (const [b, t] of [[low.listen, "Listen"], [low.start, "Start"]]) if (b) { b.textContent = (b === low.listen) === (who === "listen") ? "Stop" : t; b.disabled = b.textContent !== "Stop"; }
        tell(who === "listen" ? isFull(l) ? "The light goes through the bar." : "This bar has a gap at its end." : who === "practice" ? "The practice player. Its numbers are made up." : "Count along: 1, 2, 3, 4."); document.activeElement?.blur?.();
        function add(lane, t) { presses.push({ at: t - t0, lane }); S.last = { ...judge(l, bpm, presses, !!setup.colors && who === "you"), who }; marks(); if (who === "practice") { scene.touch(lane); knock(lane); } }
        const tick = () => { const now = performance.now(); looks++; if (sound() && !delay) delay = Math.min(250, soundDelay()); for (let i = 0; i < due.length; i++) if (!due[i].done && now >= due[i].t - (due[i].early ? delay : 0)) { due[i].done = true; due[i].go(due[i].t); } if (now > t0 + FULL * ms + (who === "you" ? Math.min(500, l.at(-1).n * ms / 2) : 60)) end(false); };
        const paint = () => { if (done) return; const pos = (performance.now() - t0) / ms; scene.at(pos > FULL ? null : pos); if (kind === "tempo") { const s = Math.max(0, pos) * ms / 1000; low.light.hidden = pos < 0 || pos > FULL; low.light.style.setProperty("--s", calm() ? Math.floor(s) : s); } if (pos >= 0 && who === "you" && !low.said) { low.said = true; tell("Press one button for each note."); } frame = requestAnimationFrame(paint); };
        const off = controls.every(4, tick), gone = () => { if (document.hidden) end(true); }; document.addEventListener("visibilitychange", gone); frame = requestAnimationFrame(paint); low.said = false;
        hit = (lane, t) => { scene.touch(lane); knock(lane); if (who === "you" && t > t0 - 2 * ms) add(lane, t); };
        function end(stopped) {
            if (done) return; done = true; off(); cancelAnimationFrame(frame); document.removeEventListener("visibilitychange", gone); stopRun = null; quietUntil = performance.now() + 700; scene.at(null); scene.run(false); if (low.light) low.light.hidden = true; word.setAttribute("aria-live", "polite");
            for (const [b, t] of [[low.listen, "Listen"], [low.start, "Start"]]) if (b) { b.textContent = t; b.disabled = false; }
            if (stopped) { if (who !== "listen") S.last = null; lower(); return tell("Stopped."); }
            if (who === "listen") { S.tried.add("heard" + bpm); tell(kind === "tempo" ? `The bar took ${+seconds(8, bpm).toFixed(1)} seconds. A quarter note was still 1/4 of it.` : isFull(l) ? `${sum(l)} = 1` : `The bar is not full. ${said([FULL - total(l), 8])} is still empty.`); return check(S); }
            S.rate = looks / (performance.now() - since) * 1000; S.last.done = true; S.last.rate = Math.round(S.rate); const { off: o, extra } = S.last, h = o.filter(v => v !== null).length, a = average(o); marks(); low.hit.set(`${h} of ${o.length}`); low.avg.set(a); S.last.avg = a;
            rounds.push({ who: who === "you" ? "you" : "practice", b: bpm, hit: `${h} of ${o.length}`, off: a === null ? null : a / 1000 }); low.table.set(rounds); S.tried.add(who);
            tell(a === null ? "No press came. Try Halves, or 40 beats a minute." : `${who === "you" ? `You: ${h} of ${o.length} notes` : "Practice player"}, on average ${a} thousandths of a second off.${extra.length ? ` ${extra.length} ${extra.length === 1 ? "press" : "presses"} too many.` : ""}`); check(S);
        }
        stopRun = end;
    }
    let hit = () => {}, quietUntil = 0;
    leave.push(controls.on("press", (k, now) => {
        const i = LANES.findIndex(l => l.button === k); if (i >= 0) return press(i, now);
        if (k === "up" || k === "down") { if (kind === "fill") { const o = [1, 2, 4, 8], n = o[o.indexOf(len) + (k === "up" ? 1 : -1)]; if (n) act.len(n); } else act.any(now); }
        else if (k === "start") act.start(); else if (k === "back" && kind === "fill") out(mine.length - 1);
    }));
    act = { ...act, press, start: () => stopRun ? stopRun(true) : performance.now() > quietUntil && start(kind === "play" ? "you" : "listen"), back: () => kind === "fill" && out(mine.length - 1), kind, any: t => { if (stopRun) hit(null, t); else act.start(); } };

    const q = s => parts(read(s.bar));
    check = tasks(list_, {
        fill: [
            { text: "Choose 1/4. Press green until the bar is full. How many quarter notes fit?", done: s => s.full && q(s) === "qqqq" },
            { text: "Press Clear. Fill the bar with three different lengths.", done: s => s.full && new Set(q(s)).size === 3 },
            { text: "Take out one quarter note. Put two eighth notes in. Is the bar still full?", hint: "Press a note to take it out.", done: s => s.tried.has("swap") },
            { text: "Make the bar too long. What does the lab say?", done: s => s.tried.has("over") },
            { text: "Find five ways. Do you think there are more?", done: s => s.found.size > 4 },
        ],
        play: [
            { text: "Press Listen. Count 1, 2, 3, 4 with the light.", done: s => [...s.tried].some(k => k.startsWith("heard")) },
            { text: "Press Start. After 1, 2, 3, 4 press a button for each note.", hint: "Keys 1 to 5, Space, a controller or a finger.", done: s => s.tried.has("you") && s.last?.avg !== null && s.last?.avg !== undefined },
            { text: "Which press was the closest? Read its number under the bar.", },
            { text: "Play the same bar again. Which round has the smaller average?", done: s => s.rounds.filter(r => r.who === "you").length > 1 },
            { text: "Send your bar to a friend, and play the bar you get.", done: s => s.tried.has("sent") },
        ],
        tempo: [
            { text: "The beat is 60 a minute. How long is one quarter note? Press Listen.", done: s => s.tried.has("heard60") },
            { text: "Set it to 120. What is new? What is the same?", hint: "Look at the paper, then at the seconds.", done: s => s.bpm === 120 },
            { text: "Write down 60 and 120. Which number is half of which?", done: s => [60, 120].every(b => s.saved.some(r => r.b === b)) },
            { text: "One of the beats makes the bar last 6 seconds. Guess first, then test.", done: s => s.bpm === 40 },
            { text: "Is a quarter note at 120 still 1/4 of the bar? How can you tell?" },
        ],
    }[kind], { keep: true });
    show(); if (kind === "fill" && isFull(mine)) { found.set(rhythm(mine), { way: sum(mine) }); low.table.set([...found.values()]); lower(); }
    tell(kind === "fill" ? mine.length ? isFull(mine) ? "The parts make exactly 1. The bar is full." : `${said([FULL - total(mine), 8])} is left.` : "Choose a length. Then press a color." : kind === "play" ? "Press Start, wait for 1, 2, 3, 4, then press once for each note." : `${bpm} beats a minute. The upper strip is the bar. The lower ones show seconds.`);
    check(S);
}

/* Keys. While a round runs, Space plays the next note. Space and Enter stay with a button that has the focus, and Space with a box to check. */
addEventListener("keydown", e => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input[type=text], textarea, select")) return; const i = "12345".indexOf(e.key), k = e.key.toLowerCase(), free = !e.target.closest?.("button, a"), box = e.target.closest?.("input[type=checkbox]");
    if (i >= 0) act.press(i, e.timeStamp); else if (k === " " && (free && !box || lab.running) && act.kind === "play") act.any(e.timeStamp); else if (k === "enter" && free) act.start(); else if (k === "backspace") act.back(); else if ("whqe".includes(k) && act.kind === "fill") act.len(NOTES[k].n); else return; e.preventDefault();
});
go(doing);
