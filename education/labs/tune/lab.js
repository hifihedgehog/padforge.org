/* The tune lab: 13 steel bars with the numbers of their notes, and a controller's eight buttons to put on them. Four things to do:
   find the eight bars of a scale by ear, write a tune in numbers, play a tune from its numbers, and see what goes through a cable.
   Every sound follows a press. A press comes from the page, from a controller, or from PadForge on a Raspberry Pi. */

import { Controls } from "../lib/input.js";
import { Readings } from "../lib/readings.js";
import { calm, colors, sharpCanvas } from "../lib/look.js";
import { tone } from "../lib/sound.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, tasks, top } from "../lib/ui.js";
import * as M from "./model.js";

const controls = new Controls(); top(controls);
const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), PARTS = [["scale", "Scale"], ["write", "Write"], ["play", "Play"], ["cable", "Cable"]], SHORT = 140, TAP = 450, LAST = 6000, ROW = [0, 1, 2, 3, 4, 5, 6, 7];
const one = v => v.toLocaleString("en-US", { minimumFractionDigits: 1, maximumFractionDigits: 1 }), whole = (w, fall, lo, hi) => { const v = Math.round(+w); return w !== undefined && v >= lo && v <= hi ? v : fall; }, many = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

/* ---- what stays when a student goes from one part to the next ---- */

let first = whole(setup.bar, 60, 48, 72), hertz = setup.hz === "1", beats = whole(setup.speed, 120, 60, 180), show = setup.show !== "0", leave = [], act = {}, stopRun = null, taps = 0;
const sets = new Map(), built = new Set(), heard = new Set(), tries = [], messages = [], held = new Map(), lit = new Map();

/* The notes of the eight buttons, from low to high. Each first bar has eight of its own, and they begin with eight in a row. */
const eight = () => sets.get(first) || ROW.map(i => first + i), code = () => { const o = eight().map(n => n - first).join("."); return o === ROW.join(".") ? null : o || "none"; };
{
    const o = (setup.eight || "").split(".").filter(Boolean).map(Number);
    if (setup.eight === "none") sets.set(first, []); else if (o.length && o.length <= 8 && o.every(i => Number.isInteger(i) && i >= 0 && i < M.PLACES)) sets.set(first, [...new Set(o)].sort((a, b) => a - b).map(i => first + i));
}
/* From the lowest to the highest note of a tune. A tune over more than 13 bars can't be played here. */
const span = list => { const n = M.voices(list).map(q => q.n); return [Math.min(...n), Math.max(...n)]; }, playable = list => M.voices(list).length > 1 && span(list)[1] - span(list)[0] < M.PLACES;
const given = M.readTune(setup.tune).list; let mine = setup.do === "write" ? given : [], theirs = setup.do === "play" && playable(given) ? given : M.MYSTERY;

/* ---- sound, light and the numbers in the cable ---- */

const sound = () => setup.sound !== "0", loud = () => whole(setup.vol, 5, 1, 10) / 10 * 0.3, play = (n, ms, v = 127) => sound() ? tone(M.hz(n), ms, { gain: loud() * (0.3 + 0.7 * v / 127), shape: "triangle" }) : null;
const light = (n, by) => { lit.set(n, Math.max(0, (lit.get(n) || 0) + by)); act.light?.(n, lit.get(n) > 0); };
const log = ([a, n, v], port) => { const t = performance.now(), q = { a, n, v, t, gap: messages.length ? (t - messages.at(-1).t) / 1000 : 0, port }; messages.push(q); if (messages.length > 60) messages.shift(); act.message?.(q); };

/* A note starts. who: what holds it, a key or a button for example. message: the numbers that came through a real cable. */
function down(n, who, message = null, port = "") {
    stopRun?.(true); if (held.has(who)) up(who); const m = message || M.message(n, true);
    held.set(who, { n, stop: play(n, 8000, m[2]), since: performance.now() }); light(n, 1); log(m, port); act.down?.(n);
}
/* It ends. A short press still sounds and shines long enough to be noticed. */
function up(who, message = null, port = "") {
    const h = held.get(who); if (!h) return; held.delete(who); const ms = performance.now() - h.since, end = () => { h.stop?.(); light(h.n, -1); };
    if (ms < SHORT) setTimeout(end, SHORT - ms); else end(); log(message || M.message(h.n, false), port); act.up?.(h.n, ms);
}
const tap = n => { const who = "tap" + ++taps; down(n, who); setTimeout(() => up(who), TAP); }, hush = () => { for (const who of [...held.keys()]) up(who); };
/* One of the controller's eight buttons, counted from 0. */
const press = (k, who) => { const n = eight()[k]; if (n === undefined) act.tell?.(`Button ${M.PADS[k][1]} is on no bar.`); else down(n, who); };

/* Plays a row of notes, ms for each place. each(i) shows which one sounds, and -1 comes at the end. */
function run(list, ms, b, each, end) {
    const same = stopRun?.button === b; stopRun?.(true); if (same) return;
    hush(); const name = b.textContent, t0 = performance.now() + 120, starts = []; let all = 0, i = -1, quiet = null, done = false; for (const q of list) { starts.push(all); all += q.len; } b.textContent = "Stop";
    const quit = controls.every(8, () => {
        const p = (performance.now() - t0) / ms; if (p >= all) return stop(false); let k = i; while (k + 1 < list.length && p >= starts[k + 1]) k += 1;
        if (k !== i) { i = k; quiet?.(); quiet = play(list[i].n, list[i].len * ms - 40); each(i); }
    }), gone = () => { if (document.hidden) stop(true); }; document.addEventListener("visibilitychange", gone);
    function stop(broken) { if (done) return; done = true; quit(); document.removeEventListener("visibilitychange", gone); stopRun = null; b.textContent = name; if (broken) quiet?.(); each(-1); end?.(broken); }
    stop.button = b; stopRun = stop;
}
/* The bar that a run shows. */
let glows = null; const glow = n => { if (glows !== null) light(glows, -1); glows = n; if (n !== null) light(n, 1); };

/* ---- the 13 bars. change(n): the round place on a bar takes a button or gives it away ---- */

function instrument(root, change = null) {
    const box = el("div", change ? "tune-bars" : "tune-bars low", root), row = el("div", "tune-row", box), arcs = el("div", "tune-steps", box); box.setAttribute("role", "group"); box.setAttribute("aria-label", "13 steel bars"); arcs.setAttribute("role", "img");
    let cells = [], at = 0, line = 0; const spot = () => line ? cells[at].round : cells[at].bar, go = (i, l) => { spot().tabIndex = -1; at = Math.max(0, Math.min(M.PLACES - 1, i)); line = change ? l : 0; spot().tabIndex = 0; };
    // Tab reaches one bar. The arrow keys go on from there: along the bars, and down to the round places.
    box.addEventListener("keydown", e => {
        if (e.ctrlKey || e.metaKey || e.altKey) return; if ((e.key === " " || e.key === "Enter") && e.repeat) return e.preventDefault();
        const to = { ArrowLeft: [at - 1, line], ArrowRight: [at + 1, line], ArrowUp: [at, 0], ArrowDown: [at, 1], Home: [0, line], End: [M.PLACES - 1, line] }[e.key]; if (!to) return; e.preventDefault(); go(...to); spot().focus({ preventScroll: true });
    });
    box.addEventListener("focusin", e => { const i = cells.findIndex(q => q.bar === e.target || q.round === e.target); if (i >= 0) go(i, +(cells[i].round === e.target)); });
    function draw() {
        const l = eight(), own = !ports.length || !!change; box.classList.toggle("hertz", hertz); box.classList.toggle("bare", !own);
        for (const q of cells) {
            const i = l.indexOf(q.n), name = own && M.PADS[i]?.[1] || "", f = one(M.hz(q.n)); q.c.classList.toggle("has", i >= 0 && own); q.round.textContent = name; q.h.textContent = hertz ? f : "";
            q.bar.setAttribute("aria-label", `${q.n}${name ? `, button ${name}` : ""}${hertz ? `, ${f} hertz` : ""}`); if (change) { q.round.setAttribute("aria-label", `Button ${name ? name + " " : ""}on bar ${q.n}`); q.round.setAttribute("aria-pressed", i >= 0); }
        }
        const s = M.steps(l); arcs.setAttribute("aria-label", s.length ? "The steps between your bars: " + s.join(", ") : "No steps yet"); arcs.hidden = !own;
        arcs.replaceChildren(...s.map((d, k) => { const a = el("div", "tune-step"); a.style.setProperty("--a", 2 * (l[k] - first) + 2); a.style.setProperty("--b", 2 * (l[k + 1] - first) + 2); el("span", "", a, "+" + d); return a; }));
    }
    function build() {
        row.replaceChildren(); cells = M.bars(first).map(n => {
            const c = el("div", "tune-cell", row), bar = el("button", "tune-bar", c), round = el(change ? "button" : "span", "tune-round", c); let by = ""; c.style.setProperty("--long", M.long(n, first).toFixed(4)); bar.type = "button"; bar.tabIndex = -1; el("b", "", bar, String(n)); const h = el("small", "", bar);
            // A mouse holds the note as long as its button is down. A finger may be on its way to scroll the page, so it plays as it leaves.
            bar.addEventListener("pointerdown", e => { by = e.pointerType; if (by !== "mouse" || e.button) return; bar.setPointerCapture(e.pointerId); down(n, "mouse"); setTimeout(() => { if (document.activeElement !== bar) bar.focus({ preventScroll: true }); }); });
            for (const t of ["pointerup", "pointercancel"]) bar.addEventListener(t, () => up("mouse")); bar.addEventListener("click", e => { if (by !== "mouse" || !e.detail) tap(n); by = ""; });
            if (change) { round.type = "button"; round.tabIndex = -1; round.addEventListener("click", () => change(n)); } else round.setAttribute("aria-hidden", "true");
            return { n, c, bar, round, h };
        });
        spot().tabIndex = 0; draw();
    }
    build(); act.light = (n, on) => cells.find(q => q.n === n)?.c.classList.toggle("on", on); act.draw = draw; act.build = build;
    return { draw, build, next(n) { for (const q of cells) q.c.classList.toggle("next", q.n === n); } };
}

/* A tune as a picture: a row for each half step, and one place after the other. look(i): how note i is shown. */
function roll(root, empty) {
    const box = el("div", "tune-roll", root); box.setAttribute("role", "img");
    return (list, look = () => "") => {
        const v = M.voices(list), n = v.map(q => q.n), lo = Math.min(first, ...n), rows = Math.max(first + M.PLACES - 1, ...n) - lo + 1, places = Math.max(8, list.length); box.style.setProperty("--rows", rows);
        box.replaceChildren(...v.map((q, i) => { const c = el("span", look(i), null, String(q.n)); c.style.cssText = `--at:${q.at / places};--len:${q.len / places};--up:${(q.n - lo) / rows}`; return c; })); if (!v.length) el("p", "", box, empty);
        box.setAttribute("aria-label", v.length ? `The tune in numbers: ${M.writeTune(list)}` : empty);
    };
}

/* ---- the parts that every activity has ---- */

function build(what) {
    stopRun?.(true); hush(); for (const f of leave) f(); leave = []; act = {}; for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage), line = el("span", "", word); word.setAttribute("aria-live", "polite");
    choice(el("div", "tune-tabs", hand), "What to do", PARTS, what, go).root.querySelector("legend").className = "vh";
    const s = { body: el("div", "body", stage), steps: el("div", "", notes), table: el("div", "", notes), check() {}, tell(text, kind = "") { word.className = "word " + kind; if (line.textContent !== text) line.textContent = text; } }; act.tell = s.tell; return s;
}
/* Below the settings: PadForge as the player, and how loud it is. */
function below() {
    const p = el("div", "panel tune-pi", hand); el("h2", "", p, "PadForge on a Pi"); const b = button(p, "Listen to it", open, "small"), t = el("p", "quiet", p); b.setAttribute("aria-label", "Listen to it: PadForge on a Pi");
    act.ports = () => { t.textContent = said; b.hidden = !!midi || !navigator.requestMIDIAccess; act.draw?.(); act.heard?.(); }; act.ports();
    const l = el("div", "panel tune-sound", hand); toggle(l, "Sound", sound(), v => { keep({ sound: v ? null : 0 }); if (v) play(first, 400); else hush(); }); slider(l, "Volume", { min: 1, max: 10, step: 1, value: whole(setup.vol, 5, 1, 10), digits: 0, slim: true }, v => { keep({ vol: v === 5 ? null : v }); play(first, 400); });
}
const line = (root, name, rows, fn) => { const p = el("div", "panel tune-own", root), l = el("label", "", p, name), t = el("textarea", "", p); l.htmlFor = t.id = "tune-text"; t.rows = rows; t.spellcheck = false; t.autocapitalize = "off"; t.placeholder = "60 62 64 -"; fn(t); return { p, t }; };
/* Whoever comes here without a scale on the buttons gets it with one click. */
function quick(s, root) { const b = button(root, "Put the scale on my buttons", () => { sets.set(first, M.scale(first)); keep({ eight: code() }); act.draw(); look(); s.tell(`Your eight buttons play ${eight().join(", ")} now.`); }, "small"), look = () => { b.hidden = M.isScale(eight()) || ports.length > 0; }; act.heard = look; look(); }

/* ---- PadForge, or any music keyboard. The browser asks before it opens MIDI devices, and the lab asks for nothing until somebody clicks ---- */

let midi = null, ports = [], said = navigator.requestMIDIAccess ? "Its buttons can play here, through the USB cable." : "This browser can\u2019t open MIDI devices. Chrome and Edge can.";
async function open() {
    try {
        midi = await navigator.requestMIDIAccess(); const hook = () => {
            const all = [...midi.inputs.values()], own = all.filter(i => /padforge/i.test(i.name || "")), use = own.length ? own : all.filter(i => !/^midi through/i.test(i.name || "")); for (const who of [...held.keys()]) if (who.startsWith("midi")) up(who);
            for (const i of all) i.onmidimessage = use.includes(i) ? e => hear([...e.data], i.name || "a MIDI device") : null; ports = use.map(i => i.name || "a MIDI device"); said = ports.length ? `Listening to ${ports.join(", ")}.` : "Waiting for a MIDI device. Is the USB cable plugged in?"; act.ports?.();
        };
        let was = ""; const changed = () => { const now = [...midi.inputs.values()].map(i => i.id + i.state).join(); if (now !== was) { was = now; hook(); } }; midi.onstatechange = changed; changed();
    } catch { said = "The browser did not open MIDI devices. The sign to the left of the address changes that."; act.ports?.(); }
}
function hear(m, port) { const q = M.meaning(m); if (q?.on) down(q.n, "midi" + q.n, m, port); else if (q) up("midi" + q.n, m, port); }

/* ---- the four things to do ---- */

const DO = {
    scale(s) {
        const put = l => { sets.set(first, l); keep({ eight: code() }); fresh(); }, bars = instrument(s.body, n => {
            stopRun?.(true); const l = eight(), had = l.includes(n); if (!had && l.length === 8) return s.tell("All eight buttons are on bars. Take one off another bar first.");
            put(had ? l.filter(q => q !== n) : [...l, n].sort((a, b) => a - b)); s.tell(`${had ? `Bar ${n} has no button now` : `Bar ${n} has a button now`}. ${eight().length === 8 ? "All eight are in use." : `${eight().length} of 8 are in use.`}`);
        });
        const r = el("div", "tune-go", hand), own = button(r, "Play my eight", () => {
            const l = eight(); if (!l.length) return s.tell("Put a button on a bar first."); s.tell("Your buttons, from low to high.");
            run(l.map(n => ({ n, len: 1 })), 500, own, i => glow(i < 0 ? null : l[i]), broken => {
                if (broken) return; heard.add("mine"); if (M.isScale(l)) { built.add(first); s.tell("That is the scale. Its steps are 2, 2, 1, 2, 2, 2, 1.", "good"); } else s.tell(l.length < 8 ? `${many(l.length, "button")} on bars. The scale has eight notes.` : `${M.inScale(l, first)} of your 8 notes are in the scale. Listen to both again.`); s.check(S);
            });
        }, "ember"), theirsToo = button(r, "Listen to a scale", () => {
            const l = M.scale(first); s.tell(hertz ? `The scale in hertz: ${l.map(n => one(M.hz(n))).join(", ")}.` : `This is a scale. It starts at bar ${first} and has eight notes.`); run(l.map(n => ({ n, len: 1 })), 500, theirsToo, () => {}, broken => { if (!broken) heard.add("scale"); s.check(S); });
        });
        slider(hand, "First bar", { min: 48, max: 72, step: 1, value: first, digits: 0 }, v => { stopRun?.(true); hush(); first = v; keep({ bar: v === 60 ? null : v, eight: code() }); bars.build(); fresh(); s.tell(`The bars go from ${v} to ${v + 12} now. ${M.isScale(eight()) ? "Your scale from before is still here." : `Your buttons play ${eight().join(", ") || "nothing yet"}.`}`); });
        const b = el("div", "tune-pair", hand); toggle(b, "Show hertz", hertz, v => { hertz = v; keep({ hz: v }); fresh(); }); button(b, "Eight in a row", () => { put(ROW.map(i => first + i)); s.tell(`Your eight buttons play ${first} to ${first + 7} again.`); }, "small");
        const q = el("div", "stats", hand), used = stat(q, "Buttons on bars"), wide = stat(q, "First to last", { digits: 0, unit: "half steps" }); below();
        s.check = tasks(s.steps, [
            { text: "Play your eight buttons. Do you know this tune?", done: () => heard.has("mine") },
            { text: "Listen to a scale. Then make your eight sound like it.", hint: "The round place on a bar takes a button away or gives it one.", done: () => built.size > 0 },
            { text: "Write down the steps between your bars. Set First bar to 55 and build the scale again.", done: () => built.has(55) },
            { text: "Show hertz. Divide the last number by the first one.", done: () => hertz },
            { text: "Where in the scale are the two small steps?" },
        ], { keep: true });
        function fresh() {
            const l = eight(); bars.draw(); used.set(`${l.length} of 8`); wide.set(l.length ? l.at(-1) - l[0] : null); s.table.replaceChildren(); s.table.className = "";
            new Readings(s.table, { title: "Your eight buttons", tools: ["copy"], removable: false, file: "buttons", empty: "No button is on a bar.", names: i => M.PADS[i][1], columns: [{ key: "n", name: "note", digits: 0 }, { key: "d", name: "step up", digits: 0 }, ...(hertz ? [{ key: "f", name: "hertz", digits: 1 }] : [])] }).set(l.map((n, i) => ({ n, d: i ? n - l[i - 1] : "\u2013", f: M.hz(n) }))); s.check(S);
        }
        act.down = n => { const i = eight().indexOf(n); s.tell(`Note ${n}${i >= 0 && !ports.length ? `, button ${M.PADS[i][1]}` : ""}.${hertz ? ` It vibrates ${one(M.hz(n))} times a second.` : ""}`); };
        fresh(); s.tell(M.isScale(eight()) ? "Your eight buttons play a scale." : eight().length ? `Your buttons play ${eight().join(", ")}.` : "No button is on a bar.");
    },

    write(s) {
        const draw = roll(s.body, "Play some notes. Their numbers appear here."); instrument(s.body); let now = -1;
        const r = el("div", "tune-go four", hand), again = button(r, "Play it", () => {
            const l = mine, v = M.voices(l); if (!v.length) return s.tell("There is no note yet. Press a bar or a button."); s.tell(`Your tune has ${many(v.length, "note")}.`); run(v, 60000 / beats, again, i => { now = i; glow(i < 0 ? null : v[i].n); picture(); }, broken => { if (!broken) heard.add(l.join()); s.check(S); });
        }, "ember"); button(r, "Start over", () => { set([]); s.tell("An empty sheet. Play some notes."); });
        button(r, "Longer", () => { if (!mine.length) return s.tell("Play a note first. Then this button makes it longer."); if (full()) return; set([...mine, M.HOLD]); s.tell(`Your last note is ${many(M.voices(mine).at(-1).len, "place")} long.`); });
        button(r, "Take one back", () => { const q = mine.at(-1); if (!mine.length) return; set(mine.slice(0, -1)); s.tell(q === M.HOLD ? "The last note is one place shorter." : `${q} is gone.`); });
        const { p, t } = line(hand, "Your tune in numbers", 2, f => { f.addEventListener("input", () => { stopRun?.(true); set(M.readTune(f.value).list, false); }); f.addEventListener("change", () => { const q = M.readTune(f.value); set(q.list); if (q.wrong !== null) s.tell(`\u201c${q.wrong.slice(0, 12)}\u201d is no note here. Use numbers from ${M.LOW} to ${M.HIGH}.`); else if (q.more) s.tell(`A tune has ${M.MOST} places here. The rest is left out.`); }); });
        const under = el("div", "tune-pair", p); el("p", "quiet", under, "A dash (-) holds a note longer."); slider(hand, "Speed", { min: 60, max: 180, step: 10, value: beats, digits: 0, unit: "a minute", slim: true }, v => { stopRun?.(true); beats = v; keep({ speed: v === 120 ? null : v }); });
        button(under, "Copy a link", async () => {
            const v = M.voices(mine); if (v.length < 2) return s.tell("Write at least two notes first."); if (!playable(mine)) return s.tell("Another team has 13 bars. Your tune goes over more than that."); const a = `${location.origin}${location.pathname}#do=play&tune=${mine.join(".")}`;
            try { await navigator.clipboard.writeText(a); s.tell("Copied. The link opens your tune on another computer."); } catch { t.value = a; t.select(); s.tell("Copy the link from the field of your tune."); } heard.add("link"); s.check(S);
        }, "small").title = "A link that opens your tune for another team"; quick(s, el("div", "tune-go", hand)); below();
        const table = new Readings(s.table, { title: "Your tune", tools: ["copy"], removable: false, file: "tune", empty: "No notes yet.", columns: [{ key: "k", name: "place", digits: 0 }, { key: "n", name: "note", digits: 0 }, { key: "b", name: "button" }] });
        const count = () => M.voices(mine).length, picture = () => draw(mine, i => i === now ? "now" : ""), full = () => { if (mine.length < M.MOST) return false; s.tell(`All ${M.MOST} places are full. Take one back first.`); return true; };
        s.check = tasks(s.steps, [
            { text: "Play five notes. The lab writes their numbers down.", done: () => count() >= 5 },
            { text: "Play it back. Then change one number in the field and listen again.", done: () => [...heard].filter(q => /^\d/.test(q)).length > 1 },
            { text: "Make a note longer. Put a dash (-) behind its number.", done: () => mine.includes(M.HOLD) },
            { text: "Write a tune with 8 to 16 notes. Play it back.", done: () => count() >= 8 && count() <= 16 && heard.has(mine.join()) },
            { text: "Give the numbers to another team, on paper or as a link.", hint: "Tell them nothing but the numbers.", done: () => heard.has("link") },
        ], { keep: true });
        function set(l, type = true) { mine = l; if (type) t.value = M.writeTune(l); keep({ tune: l.length ? l.join(".") : null }); picture(); table.set(M.voices(l).map(q => ({ k: q.at + 1, n: q.n, b: M.PADS[eight().indexOf(q.n)]?.[1] || "none" }))); s.check(S); }
        act.down = n => { if (n < M.LOW || n > M.HIGH) return s.tell(`Note ${n} lies outside of ${M.LOW} to ${M.HIGH}.`); if (full()) return; set([...mine, n]); s.tell(`Written down: ${n}.`); };
        set(mine); s.tell(mine.length ? `Your tune has ${many(count(), "note")}.` : "Play some notes. The lab writes their numbers down.");
    },

    play(s) {
        // The bars have to hold the whole tune. When they don't, they start at its lowest note.
        const fit = () => { const [lo, hi] = span(theirs); if (lo >= first && hi < first + M.PLACES) return; first = Math.max(48, Math.min(72, lo)); keep({ bar: first === 60 ? null : first, eight: code() }); act.build?.(); };
        fit(); const draw = roll(s.body, "No tune yet."), bars = instrument(s.body); let game, t0 = 0;
        const r = el("div", "tune-go", hand); button(r, "Start over", () => { again(); s.tell(`From the start. The first note is ${game.next}.`); }, "ember"); quick(s, r); toggle(hand, "Show the next bar", show, v => { show = v; keep({ show: v ? null : 0 }); picture(); });
        const q = el("div", "stats", hand), right = stat(q, "Right"), other = stat(q, "Other notes", { digits: 0 });
        const use = (l, text) => { theirs = l; keep({ tune: l.join() === M.MYSTERY.join() ? null : l.join(".") }); fit(); t.value = M.writeTune(l); again(); s.tell(text); s.check(S); }, { p, t } = line(hand, "The tune to play", 2, () => {}), g = el("div", "row tight", p);
        button(g, "Use it", () => {
            const { list, wrong } = M.readTune(t.value); if (wrong !== null) return s.tell(`\u201c${wrong.slice(0, 12)}\u201d is no note here. Use numbers from ${M.LOW} to ${M.HIGH}.`); if (M.voices(list).length < 2) return s.tell("Type at least two numbers, with a space between them."); if (!playable(list)) return s.tell("This tune needs more than 13 bars."); use(list, `A tune with ${M.voices(list).length} notes. It starts with ${list[0]}.`);
        }); button(g, "Mystery tune", () => use(M.MYSTERY, "The mystery tune. It starts with 64.")); below();
        const table = new Readings(s.table, { title: "Your tries", tools: ["copy", "clear"], removable: false, file: "tries", empty: "Play the tune to its end.", names: i => i + 1, columns: [{ key: "notes", name: "notes", digits: 0 }, { key: "other", name: "other notes", digits: 0 }, { key: "s", name: "seconds", digits: 1 }] }); table.set(tries); table.onChange = l => { if (!l.length) tries.length = 0; };
        const picture = () => { draw(theirs, i => i < game.at ? "done" : i === game.at ? "now" : ""); bars.next(show && !game.done ? game.next : null); right.set(`${game.at} of ${game.want.length}`); other.set(game.other); }, again = () => { game = M.follow(theirs); t0 = 0; S.game = game; picture(); };
        s.check = tasks(s.steps, [
            { text: "Play the mystery tune from its numbers. What is it?", done: () => tries.length > 0 },
            { text: "Play it once more, with fewer other notes.", done: () => tries.length > 1 && (tries.at(-1).other === 0 || tries.at(-1).other < tries.at(-2).other) },
            { text: "Turn off \u201cShow the next bar\u201d. Can you still play it?", done: () => tries.some(q => q.blind) },
            { text: "Type another team\u2019s numbers and play their tune.", done: () => tries.some(q => q.key !== M.MYSTERY.join()) },
            { text: "What do the numbers leave out? Ask the team that wrote them." },
        ], { keep: true });
        act.down = n => {
            if (game.done) { if (n !== game.want[0].n) return; again(); } t0 ||= performance.now(); const want = game.next, what = game.hit(n);
            if (what === "end") { const sec = (performance.now() - t0) / 1000; tries.push({ notes: game.want.length, other: game.other, s: sec, blind: !show, key: theirs.join() }); table.set(tries); s.tell(`All ${game.want.length} notes, ${game.other ? `with ${many(game.other, "other note")} on the way` : "and no other note between them"}. ${one(sec)} seconds.`, "good"); s.check(S); }
            else s.tell(what === "right" ? `Right. Next: ${game.next}` : `You played ${n}. The tune wants ${want}.`, what === "right" ? "" : "bad"); picture();
        };
        t.value = M.writeTune(theirs); again(); s.tell(`Play this tune from its numbers. It starts with ${game.next}.`);
    },

    cable(s) {
        const three = el("div", "tune-three", s.body), boxes = ["start or end", "which note", "how hard"].map(t => { const b = el("div", "", three); return [el("b", "", b, "\u2013"), el("span", "", b, t)]; }), from = el("p", "tune-from quiet", s.body, "Nothing has gone through the cable yet."), wire = el("div", "tune-wire", s.body);
        const still = calm(); instrument(s.body); let last = null, longest = 0; const ask = sharpCanvas(wire, (g, w, h) => {
            const c = colors(), now = still ? messages.at(-1)?.t ?? 0 : performance.now(), x = t => w - 14 - (now - t) / LAST * (w - 28), y = h - 34, l = messages.filter(m => now - m.t < LAST); g.font = "600 14px " + getComputedStyle(wire).fontFamily; g.lineCap = "round";
            g.strokeStyle = c.line2; g.lineWidth = 5; g.beginPath(); g.moveTo(14, y); g.lineTo(w - 14, y); g.stroke();
            // Above the cable: how long each note sounds. In the cable: one dot for each three numbers.
            const open = new Map(), notes = []; for (const m of messages) { const q = M.meaning([m.a, m.n, m.v]); if (q.on) open.set(m.n, m.t); else if (open.has(m.n)) { notes.push([m.n, open.get(m.n), m.t]); open.delete(m.n); } } for (const [n, t] of open) notes.push([n, t, now]);
            for (const [n, a, b] of notes) { if (now - b > LAST) continue; const x1 = Math.max(14, x(a)), x2 = Math.max(x1 + 3, x(b)); g.fillStyle = open.has(n) && b === now ? c.ember : c.cold; g.globalAlpha = open.has(n) && b === now ? 1 : 0.55; g.beginPath(); g.roundRect(x1, y - 46, x2 - x1, 26, 7); g.fill(); g.globalAlpha = 1; if (x2 - x1 > 26) { g.fillStyle = open.has(n) && b === now ? "#160a03" : c.text; g.textAlign = "left"; g.textBaseline = "middle"; g.fillText(n, x1 + 7, y - 32); } }
            g.textAlign = "center"; g.textBaseline = "top"; let free = -99; for (const m of l) { const p = x(m.t); g.fillStyle = c.text; g.beginPath(); g.arc(p, y, 6, 0, 7); g.fill(); if (p - free > 34 && p > 24 && p < w - 20) { g.fillStyle = c.text2; g.fillText(m.a, p, y + 11); free = p; } }
        });
        leave.push(controls.on("frame", () => { if (!still && (held.size || messages.length && performance.now() - messages.at(-1).t < LAST + 200)) ask(); }));
        const q = el("div", "stats", hand), count = stat(q, "Messages", { digits: 0 }), time = stat(q, "Last note", { digits: 2, unit: "seconds" }); below(); let seen = messages.length, base = 0;
        const table = new Readings(s.table, { title: "What went through", tools: ["copy", "clear"], removable: false, file: "messages", empty: "Press a bar or a button.", columns: [{ key: "a", name: "first", digits: 0 }, { key: "n", name: "note", digits: 0 }, { key: "v", name: "how hard", digits: 0 }, { key: "gap", name: "seconds later", digits: 2 }] }); table.set(messages); table.onChange = l => { if (!l.length && messages.length) { messages.length = 0; base = 0; count.set(0); ask(); } };
        s.check = tasks(s.steps, [
            { text: "Press a bar. Which three numbers go through the cable?", done: () => messages.length > 0 },
            { text: "Press another bar. Which of the three numbers changes?", done: () => new Set(messages.map(m => m.n)).size > 1 },
            { text: "Hold a note for two seconds. What goes through while it sounds?", hint: "Use the mouse, a key from 1 to 8, or a controller.", done: () => longest >= 2000 },
            { text: "How does the computer know how long a note lasts?" },
        ], { keep: true });
        act.message = m => { const on = M.meaning([m.a, m.n, m.v]).on; [m.a, m.n, m.v].forEach((v, i) => { boxes[i][0].textContent = v; }); boxes[0][1].textContent = on ? "a note starts" : "a note ends"; three.classList.toggle("on", on); from.textContent = m.port ? `These numbers came through the cable from ${m.port}.` : "This page made them, the way PadForge sends them."; last = m; table.add({ ...m }, true); if (table.rows.length > 60) table.set(messages); count.set(++base); ask(); s.check(S); };
        act.down = n => s.tell(`Note ${n} starts: 144, ${n}, ${last.v}.`); act.up = (n, ms) => { longest = Math.max(longest, ms); time.set(ms / 1000); s.tell(`Note ${n} ends: ${last.a}, ${n}, ${last.v}. It lasted ${(ms / 1000).toFixed(2)} seconds.`); s.check(S); };
        base = seen; count.set(base); s.tell("Press a bar, or hold it. Watch the three numbers."); s.check(S);
    },
};

/* What a test, a teacher's own script or the steps look at. */
const S = globalThis.lab = { controls, built, heard, tries, messages, get kind() { return kind; }, get first() { return first; }, get eight() { return eight(); }, get mine() { return mine; }, get theirs() { return theirs; }, get running() { return !!stopRun; }, get sounding() { return [...held.values()].map(h => h.n); }, get ports() { return ports; }, game: null };
let kind = "scale";
function go(what) { kind = what; const s = build(what); keep({ do: what === "scale" ? null : what, tune: what === "write" && mine.length ? mine.join(".") : what === "play" && theirs.join() !== M.MYSTERY.join() ? theirs.join(".") : null }); DO[what](s); }

leave = []; controls.on("press", k => { const i = M.PADS.findIndex(q => q[0] === k); if (i >= 0) press(i, "pad" + i); }); controls.on("release", k => up("pad" + M.PADS.findIndex(q => q[0] === k)));
/* The keys 1 to 8 are the eight buttons while a bar has the focus. */
stage.addEventListener("keydown", e => { if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return; const i = "12345678".indexOf(e.key); if (i < 0 || e.key.length !== 1) return; e.preventDefault(); press(i, "key" + i); });
addEventListener("keyup", e => { const i = e.key.length === 1 ? "12345678".indexOf(e.key) : -1; if (i >= 0) up("key" + i); }); addEventListener("blur", hush); document.addEventListener("visibilitychange", () => { if (document.hidden) hush(); });
go(DO[setup.do] ? setup.do : "scale");
