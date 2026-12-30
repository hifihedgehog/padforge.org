/* The switch lab: eight switches make one number. Six things to do with them: play and count, make a number, send a word
   in letters, read a D-pad as one number, ask a byte about one button, and see a stick on three rulers. */

import { Controls } from "../lib/input.js";
import { Pad, buttonName } from "../lib/pad.js";
import { Readings } from "../lib/readings.js";
import { tone } from "../lib/sound.js";
import { colors, sharpCanvas } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, chips, slider, button, tasks, top, say, fmt } from "../lib/ui.js";
import { PLACES, KEYS, parts, sum, digits, halves, hex, letter, makeList, hint, POSITIONS, DIRS, hat, four, maskList, through, allDown, rung } from "./model.js";

const controls = new Controls();
top(controls);

const ART = new URL("../lib/art/", import.meta.url).href, stage = $("#stage"), hand = $("#hand"), notes = $("#notes");
const SHORT = { xbox: ["LT", "LB", "\u2190", "\u2192", "X", "B", "RB", "RT"], ps: ["L2", "L1", "\u2190", "\u2192", "\u25a1", "\u25cb", "R1", "R2"] };
const look = ["ps", "ds4"].includes(setup.pad) ? setup.pad : "xbox", short = SHORT[look === "xbox" ? "xbox" : "ps"], NAME = KEYS.map((k, i) => /^[A-Z]/.test(short[i]) ? short[i] : buttonName(k, look));
let leave = [];                                                 // what the running activity wants undone when another one starts
const hear = (what, fn) => leave.push(controls.on(what, fn));
let next = null, clear = null;                                  // what A and the plus key do, what Y and the zero key do

/* The parts every activity has: a line of words, the board, the controller, numbers, steps. */
function build({ buttons = [...KEYS, "a", "y"], sticks = [], kind = "" } = {}) {
    for (const f of leave) f(); leave = []; next = clear = null;
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage), text = el("span", "", word), tools = el("div", "row tight", word); text.setAttribute("aria-live", "polite");
    const board = el("div", "board-in " + kind, el("div", "board", stage));
    choice(el("div", "tabs", hand), "What to do", [["play", "Play"], ["make", "Make"], ["letters", "Letters"], ["dpad", "D-pad"], ["mask", "Mask"], ["depth", "Stick"]], doing, go).root.querySelector("legend").className = "vh";
    const pad = new Pad(el("div", "", hand), controls, { sticks, buttons, look });
    const stats = el("div", "stats", hand), panel = el("div", "panel", hand);
    return { board, pad, stats, panel, steps: el("div", "", notes), table: el("div", "", notes),
        /* A sentence, and the buttons that answer it. Who came with the keyboard stays on the buttons. */
        tell(t, kind = "", more) { const had = tools.contains(document.activeElement) && document.activeElement.textContent; word.className = "word " + kind; text.replaceChildren(...[t].flat()); tools.replaceChildren(); more?.(tools); if (had) ([...tools.children].find(b => b.textContent === had) || tools.firstChild)?.focus({ preventScroll: true }); } };
}

/* A finger on a switch is a finger on the button with that name. So one way leads into the lab, whoever presses. */
const press = (k, on) => { if (controls.screen.b[k] !== on) controls.play({ buttons: { [k]: on } }); };

/* Eight switches in one row. All parts of a switch change in one go, so a throw is seen in the same picture. */
class Row {
    constructor(root, { worths = PLACES, names = short, called = i => `${worths[i]}, ${NAME[i]}`, down = i => press(KEYS[i], 1), up = i => press(KEYS[i], 0), play = true, label = "Eight switches" } = {}) {
        this.root = el("div", "switches", root); this.root.setAttribute("role", play ? "group" : "img"); this.label = label; this.root.setAttribute("aria-label", label);
        this.sw = worths.map((w, i) => {
            const b = el(play ? "button" : "div", "sw", this.root); if (worths.length && w !== null) el("span", "sw-worth", b, String(w));
            const pic = el("span", "sw-pic", b); for (const s of ["off", "on"]) { const m = el("img", s, pic); Object.assign(m, { decoding: "sync", alt: "", draggable: false, src: `${ART}switch-${s}.webp` }); }
            const bit = el("span", "sw-bit", b, "0"); if (names) el("span", "sw-name", b, names[i]);
            if (play) {
                b.type = "button"; b.setAttribute("role", "switch"); b.setAttribute("aria-checked", "false"); b.setAttribute("aria-label", called(i)); let id = null;
                const end = e => { if (e.pointerId === id) { id = null; up(i); } };
                b.addEventListener("pointerdown", e => { if (e.button) return; id = e.pointerId; try { b.setPointerCapture(id); } catch { /* a program pressed it */ } down(i); });
                b.addEventListener("pointerup", end); b.addEventListener("pointercancel", end);
                b.addEventListener("click", e => { if (!e.detail) { down(i); up(i); } });           // a key, or a screen reader
                b.addEventListener("keydown", e => { if (e.repeat && (e.key === "Enter" || e.key === " ")) e.preventDefault(); });
            }
            return { b, bit, on: false };
        });
    }
    set(v) {
        this.sw.forEach((s, i) => { const on = !!(v & PLACES[i]); if (s.on === on) return; s.on = on; s.b.classList.toggle("up", on); s.bit.textContent = on ? "1" : "0"; if (s.b.type) s.b.setAttribute("aria-checked", on); });
        if (!this.sw[0].b.type) this.root.setAttribute("aria-label", `${this.label}: ${halves(v)}`);
    }
}

const knock = up => { if (setup.sound) tone(up ? 330 : 235, 50, { gain: 0.2, shape: "triangle" }); };

/* A byte that the controller's eight buttons throw. changed(now, before) runs in the same moment. */
function byte(row, changed) {
    const me = { value: 0, set(v) { const old = me.value; if (v === old) return; me.value = v; row.set(v); knock(v > old); changed(v, old); } };
    hear("press", (k) => { const i = KEYS.indexOf(k); if (i < 0 || setup.hold) return; const on = !(me.value & PLACES[i]); me.set(me.value ^ PLACES[i]); say(`${PLACES[i]} ${on ? "on" : "off"}. ${me.value}.`); });
    hear("state", s => { if (setup.hold) me.set(KEYS.reduce((n, k, i) => n + (s.b[k] > 0.5 ? PLACES[i] : 0), 0)); });
    return me;
}
let slow; const later = v => { clearTimeout(slow); slow = setTimeout(() => keep({ n: v || null }), 500); }, start = () => { const n = Math.round(+setup.n); return n > 0 && n < 256 ? n : 0; };

/* What a person can switch on and off in the panel: the worth over the switches, a switch that holds only while its button is down, the click. */
function settings(ui, { row, hold = true } = {}) {
    const list = [...(row ? [["worth", "Show the worth"]] : []), ["sound", "Click sound"], ...(hold ? [["hold", "On only while I press"]] : [])], on = new Set(list.map(l => l[0]).filter(k => k === "worth" ? setup.worth !== "0" : setup[k]));
    const show = () => row?.root.classList.toggle("plain-worth", setup.worth === "0"); show();
    chips(ui.panel, "Settings", list, on, (k, v) => { keep({ [k]: k === "worth" ? (v ? null : 0) : v }); if (k === "worth") show(); if (k === "sound") knock(true); if (k === "hold") clear?.(); });
}

/* A word to type, with a button. */
function wordForm(root, name, value, text, max, fn) {
    const f = el("form", "word-form", root), l = el("label", "", f, name), q = el("input", "field", f); l.htmlFor = q.id = "w" + Math.random().toString(36).slice(2, 8); Object.assign(q, { value, maxLength: max, autocomplete: "off", spellcheck: false }); el("button", "", f, text).type = "submit";
    f.addEventListener("submit", e => { e.preventDefault(); fn(q.value.trim()); }); return q;
}

/* The sum and the number under the row, and under them the buttons that a hand needs while the eyes are on the switches. */
function total(board) {
    const low = el("div", "low", board), left = el("div", "low-left", low), s = el("div", "sum", left), big = el("div", "big", left), tools = el("div", "row tight tools", left);
    return { low, big, tools, set(v) { const t = parts(v); s.textContent = t.length > 1 ? sum(v) + " =" : ""; big.textContent = v; } };
}

/* ---- Play: throw switches, and count with one button ---- */

function play() {
    const ui = build(), row = new Row(ui.board), out = total(ui.board), list = el("div", "count", out.low), up = stat(ui.stats, "Switches up", { digits: 0 }), most = stat(ui.stats, "Largest so far", { digits: 0 });
    let run = [], thrown = new Set(), best = 0, fifteen = false, more = false; list.setAttribute("aria-hidden", "true");
    button(out.tools, "Add 1", () => next(), "ember"); button(out.tools, "All off", () => clear()); settings(ui, { row }); el("p", "quiet", ui.panel, "On a controller, A adds 1 and Y turns all switches off.");
    const check = tasks(ui.steps, [
        { text: "Throw one switch. Turn it off and throw another one.", hint: "Click it, press the button under it, or use the keys 1 to 8.", done: () => thrown.size > 1 },
        { text: "Make the largest number you can.", done: () => best === 255 },
        { text: "Press All off. Then press Add 1 until you reach 15.", done: () => fifteen },
        { text: "Look at one column at a time, from top to bottom. How often does each switch change?" },
        { text: "Which switches come after 15? Say it, then press Add 1.", done: () => more },
    ]);
    const me = byte(row, (v, old) => {
        out.set(v); up.set(parts(v).length); best = Math.max(best, v); most.set(best); later(v);
        for (const p of parts(v ^ old)) if (v & p) thrown.add(p);
        const n = parts(v).length; ui.tell(n === 8 ? "All eight are on. There is no larger number." : n > 1 ? `${n} switches are on. Together they are worth ${v}.` : n ? `One switch is on. It is worth ${v}.` : "All switches are off. That is a number too.");
    });
    next = () => {
        if (run.at(-1) !== me.value) run = [me.value];
        const was = me.value, v = (was + 1) % 256; run.push(v); if (run.length > 16) run.shift(); me.set(v);
        if (v === 15 && run[0] === 0) fifteen = true; if (was === 15 && fifteen) more = true;
        ui.board.classList.add("counting"); list.replaceChildren(...run.map(n => { const r = el("div", "cr"); el("b", "", r, String(n)); for (const d of digits(n).slice(4)) el("i", d === "1" ? "up" : "", r, d); return r; }));
        ui.tell(v === 0 ? "There is no ninth switch. After 255 it starts again at 0." : v === 16 ? "The four right switches are off again, and the next one goes on." : `${was} + 1 = ${v}`); say(`${v}: ${[...digits(v).replace(/^0+(?=.{4})/, "")].join(" ")}`); check();
    };
    clear = () => { run = []; ui.board.classList.remove("counting"); me.set(0); check(); };
    out.set(0); up.set(0); most.set(0); ui.tell("Throw any switch."); hear("press", () => check()); hear("release", () => check());
    if (start()) me.set(start());
}

/* ---- Make: eight numbers, and what the last two of them say ---- */

function make() {
    const list = makeList(setup.code), ui = build(), row = new Row(ui.board), out = total(ui.board), wrote = el("div", "wrote", ui.board); wrote.hidden = true;
    const made = stat(ui.stats, "Made"), up = stat(ui.stats, "Switches up", { digits: 0 }); let at = 0, ok = false, seen = false;
    button(out.tools, "Hint", () => { if (!ok) ask(hint(me.value, list[at])); }); button(out.tools, "All off", () => clear());
    wordForm(ui.panel, "Code word", setup.code || "", "Open", 16, v => { keep({ code: v || null }); go("make"); }); settings(ui, { row });
    const table = new Readings(ui.table, { title: "Made", file: "numbers", removable: false, empty: "Each number you make goes here with its switches.", columns: [{ key: "n", name: "number", digits: 0 }, { key: "b", name: "switches" }] });
    const check = tasks(ui.steps, [
        { text: "Make the number in the line above.", hint: "Start with the largest worth that fits. Hint helps.", done: () => at > 0 || ok },
        { text: "Make all eight. Write the last three on your sheet.", hint: "A on the controller goes to the next number.", done: () => seen },
        { text: "Your last two numbers are letters. Which letter is the next number?" },
        { text: "Turn off Show the worth and make a few of them again." },
        { text: "Open a code word together with a partner. You both get the same numbers." },
    ]);
    const goal = v => el("b", "goal", null, String(v)), ask = more => { ui.tell(["Make ", goal(list[at]), more ? ". " + more : "."]); };
    function hit() {
        ok = true; const v = list[at]; table.add({ n: v, b: halves(v) }, true); made.set(`${at + 1} of 8`); out.big.classList.add("good");
        if (at < 7) return ui.tell(parts(v).length > 1 ? `Yes, ${sum(v)} = ${v}.` : `Yes, ${v} needs one switch.`, "good", r => button(r, "Next", () => next(), "ember"));
        const last = list.slice(6); seen = true; at = 8; out.low.hidden = true; wrote.hidden = false; wrote.replaceChildren(...last.map(n => { const d = el("div"); el("span", "", d, halves(n)); el("span", "", d, String(n)); el("strong", "", d, letter(n)); return d; }));
        ui.tell(`You wrote ${last.map(letter).join("")}. For a computer, ${last[0]} is ${letter(last[0])} and ${last[1]} is ${letter(last[1])}.`, "good", r => button(r, "Start again", () => go("make")));
    }
    const me = byte(row, v => { out.set(v); up.set(parts(v).length); if (!ok) { if (v === list[at]) hit(); } else { out.big.classList.toggle("good", v === list[at]); if (at > 7) { wrote.hidden = true; out.low.hidden = false; } } check(); });
    next = () => { if (!ok || at > 6) return; at++; ok = false; out.big.classList.remove("good"); ask(); if (me.value === list[at]) hit(); check(); };
    clear = () => me.set(0);
    out.set(0); up.set(0); made.set("0 of 8"); ask();
}

/* ---- Letters: the same switches, read as a letter ---- */

function letters() {
    const word = (setup.word || "HELLO").replace(/[^A-Za-z]/g, "").slice(0, 10) || "HELLO", ui = build(), row = new Row(ui.board), half = el("div", "brackets", ui.board), hs = [0, 1].map(() => el("div", "", half));
    const three = el("div", "three", ui.board), cell = (name, c) => { const d = el("div", "", three); const s = el("strong", c, d); el("span", "", d, name); return s; }, num = cell("Number", ""), hx = cell("Hex", "cold"), ltr = cell("Letter", "live");
    const abc = el("div", "abc", ui.board), cells = Array.from({ length: 26 }, () => { const d = el("div", "", abc); return { d, t: d.appendChild(document.createTextNode("")), n: el("small", "", d) }; }); abc.setAttribute("aria-hidden", "true");
    const sent = stat(ui.stats, "Sent"), up = stat(ui.stats, "Switches up", { digits: 0 }); let at = 0, was = 0, small = false, j = false;
    wordForm(ui.panel, "Word", word, "Send it", 10, v => { keep({ word: v || null, n: null }); go("letters"); }); button(el("div", "row tight", ui.panel), "All off", () => clear()); settings(ui);
    const check = tasks(ui.steps, [
        { text: "Send the word in the line above, one letter after the other.", hint: "The chart has the number of each letter.", done: () => at === word.length },
        { text: "Make A. Then throw one more switch and get a small a.", done: () => small },
        { text: "Look at the hex digits of 73. What are they for 74?", hint: "One hex digit for each half. After 9 come A, B, C, D, E and F.", done: () => j },
        { text: "Send a word of your own. Cover the letters. Can your partner read the switches?" },
    ]);
    const line = kind => ui.tell([at < word.length ? "Send" : "Sent", (() => { const s = el("span", "send"); [...word].forEach((c, i) => el("b", i < at ? "ok" : i === at ? "now" : "", s, c)); return s; })()], kind);
    function draw(v) {
        const low = (letter(v) || word[at] || (v & 32 ? "a" : "A")) >= "a", h = [v >> 4, v & 15]; num.textContent = v; hx.textContent = hex(v); ltr.textContent = letter(v) || "\u2013"; up.set(parts(v).length);
        hs.forEach((d, i) => { d.replaceChildren(); d.append(h[i] > 9 ? `${h[i]}, in hex ` : "In hex "); el("b", "", d, hex(h[i])[1]); });
        cells.forEach((c, i) => { const n = (low ? 97 : 65) + i, t = String.fromCharCode(n); c.t.data = t; c.n.textContent = n; c.d.className = n === v ? "now" : t === word[at] ? "want" : ""; });
    }
    const me = byte(row, v => {
        if (at < word.length && letter(v) === word[at]) { at++; sent.set(`${at} of ${word.length}`); line(at === word.length ? "good" : ""); say(at < word.length ? `${letter(v)} is sent. Next: ${word[at]}` : `${word} is sent.`, true); }
        if (v === 97 && was === 65) small = true; if (v === 74) j = true; if (letter(v)) was = v; draw(v); later(v); check();
    });
    clear = () => me.set(0); sent.set(`0 of ${word.length}`); line(); draw(0); if (start()) me.set(start());
}

/* ---- D-pad: one number for nine positions, or a switch for each direction ---- */

function dpad() {
    const D = ["up", "right", "down", "left"], ui = build({ buttons: [...D, "y"], kind: "words" }), ways = el("div", "ways", ui.board); el("div", "", ways, "One number"); el("div", "", ways, "Four switches");
    const put = b => controls.play({ buttons: Object.fromEntries(D.map(k => [k, b.includes(k) ? 1 : 0])) }), on = () => D.filter(k => controls.state.b[k] > 0.5);
    let num = 8, found = new Set(), moved = false, both = false, free = null;
    const row = new Row(ui.board, { worths: [8, 4, 2, 1, ...D], names: null, called: i => i < 4 ? `One number, ${2 ** (3 - i)}` : `Four switches, ${D[i - 4]}`, up: () => {}, down: i => {
        if (i > 3) { const k = D[i - 4], n = on(); return put(n.includes(k) ? n.filter(q => q !== k) : [...n, k]); }
        const n = (num ?? 0) ^ 2 ** (3 - i); free = n > 8 ? n : null; put(n > 8 ? [] : DIRS[n]); if (free !== null || !D.some(k => controls.state.b[k] > 0.5)) read();
    } });
    const around = el("div", "around", ui.board), says = el("div", "says", around), dial = el("div", "dial", around), big = el("div", "big", says), where = el("p", "", says); dial.setAttribute("role", "group"); dial.setAttribute("aria-label", "The D-pad, nine positions");
    const spots = []; for (const i of [7, 0, 1, 6, 8, 2, 5, 4, 3]) {
        const b = spots[i] = button(dial, "", () => { free = null; put(DIRS[i]); if (i === 8) read(); }, "spot"); b.setAttribute("aria-label", i === 8 ? "Let go" : "Press " + POSITIONS[i]);
        b.innerHTML = i === 8 ? '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/></svg>' : `<svg viewBox="0 0 24 24" aria-hidden="true"><path transform="rotate(${45 * i} 12 12)" d="M12 21V4M5.5 10.5 12 4l6.5 6.5"/></svg>`;
    }
    const got = stat(ui.stats, "Found"), used = stat(ui.stats, "Patterns of 4 bits", { digits: 0 }); used.set(16);
    button(el("div", "row tight tools", says), "Up and down at once", () => { free = null; put(["up", "down"]); }); el("p", "quiet", ui.panel, "The controllers of the PlayStation 4 and 5 send one number. From an Xbox controller, a game on Windows gets four switches. The browser turns both into four buttons.");
    settings(ui, { hold: false });
    const table = new Readings(ui.table, { title: "Positions", file: "d-pad", removable: false, empty: "Each position you press goes here.", columns: [{ key: "p", name: "position" }, { key: "n", name: "number", digits: 0 }, { key: "b", name: "4 bits" }] });
    const check = tasks(ui.steps, [
        { text: "Press up. Which number comes out?", hint: "Press the D-pad, or an arrow in the ring.", done: () => found.has(0) },
        { text: "Go around clockwise. What does the number do?", done: () => found.size > 7 && !(found.size === 8 && found.has(8)) },
        { text: "Let go. Which number is it now?", done: () => found.has(8) },
        { text: "Count the positions. Why are three bits not enough?" },
        { text: "Press Up and down at once. What can four switches say that one number can't?", done: () => both },
    ]);
    function read() {
        const b = on(), n = free ?? hat(Object.fromEntries(b.map(k => [k, 1]))), old = num; num = n; if (b.length) moved = true;
        row.set((n ?? 0) * 16 + four(Object.fromEntries(b.map(k => [k, 1])))); big.textContent = n ?? "?"; where.textContent = n === null ? "no number for this" : n > 8 ? "a free number" : POSITIONS[n]; if (n !== old) { knock(n !== 8); say(n === null ? "One number has no place for this" : `${n}: ${n > 8 ? "a free number" : POSITIONS[n]}`); }
        if (n === null) both = true; if (n !== null && n < 9 && moved && !found.has(n)) { found.add(n); table.add({ p: POSITIONS[n], n, b: digits(n, 4) }, true); const s = spots[n]; s.textContent = n; s.classList.add("found"); }
        spots.forEach((s, i) => s.setAttribute("aria-pressed", i === n)); got.set(`${found.size} of 9`);
        ui.tell(n === null ? "Four switches can say up and down at once. One number can't." : n > 8 ? `${n} is free. Four bits have 16 patterns, and the D-pad needs 9.` : found.size === 9 ? "Nine positions, nine numbers. Why are three bits not enough?" : !moved ? "Press the D-pad. Which number comes out?" : n === 8 ? "Nobody is pressing. That needs a number too." : `Pressed: ${POSITIONS[n]}. The number is ${n}.`, found.size === 9 && n !== null && n < 9 ? "good" : ""); check();
    }
    let key = ""; hear("state", () => { const k = on().join(); if (k !== key) { key = k; if (k) free = null; read(); } }); clear = () => { free = null; put([]); read(); }; read();
}

/* ---- Mask: one button out of a byte ---- */

function mask() {
    const list = maskList(setup.code), ui = build({ kind: "masked" }), box = el("div", "mask", ui.board), bands = [0, 1].map(() => el("div", "band", box)), names = el("div", "names", box), nm = short.map(t => el("span", "", names, t));
    const wires = () => { const w = el("div", "wires", box); return PLACES.map(() => el("i", "", w)); }, line = t => { const r = el("div", "m-row", box); el("span", "m-label", r, t); return r; };
    const a = new Row(line("The byte"), { worths: PLACES.map(() => null), names: null, play: false, label: "The byte" }), w1 = wires(), b = new Row(line("Your mask"), { worths: PLACES.map(() => null), names: null, called: i => `Mask for ${NAME[i]}`, label: "Your mask" }), w2 = wires();
    const lampRow = el("div", "lamps", line("Gets through")), lamps = PLACES.map(() => el("b", "", el("span", "", lampRow), "0")), left = el("div", "left-over", ui.board);
    const right = stat(ui.stats, "Answered"), worth = stat(ui.stats, "Gets through", { digits: 0, tone: "live" }); let at = 0, solved = false, once = false, answers = 0;
    const tools = el("div", "row tight", ui.panel); button(tools, "Clear the mask", () => clear()); el("p", "quiet", ui.panel, "A lamp glows only where both switches above it are on. The program sees the number that is left."); wordForm(ui.panel, "Code word", setup.code || "", "Open", 16, v => { keep({ code: v || null }); go("mask"); });
    settings(ui, { hold: false });
    const table = new Readings(ui.table, { title: "Answers", file: "mask", removable: false, empty: "Each answer goes here with the number that was left.", columns: [{ key: "q", name: "button" }, { key: "n", name: "left", digits: 0 }, { key: "a", name: "down?" }] });
    const check = tasks(ui.steps, [
        { text: "Set your mask so that only the button in the question gets through.", hint: "Throw the switch under its name in the second row.", done: () => once },
        { text: "What is left? Answer yes or no.", done: () => answers > 0 },
        { text: "Go on until a question leaves 0. What does 0 tell you?", done: () => table.rows.some(r => !r.n) },
        { text: "Answer all seven. The last one asks about two buttons.", done: () => answers === 7 },
        { text: "Say why the mask has to stop the other buttons." },
    ]);
    const q = () => list[at], who = () => q().ask.map(i => NAME[i]), question = () => q().ask.length > 1 ? `Are ${who().join(" and ")} both down?` : `Is ${who()[0]} down?`;
    const ask = (t, kind) => ui.tell(t || question(), kind, r => { button(r, "Yes", () => answer(true)); button(r, "No", () => answer(false)); });
    function draw() {
        const l = q().byte & me.value; PLACES.forEach((p, i) => { w1[i].className = q().byte & p ? "live" : ""; w2[i].className = l & p ? "live" : ""; lamps[i].textContent = l & p ? "1" : "0"; lamps[i].parentElement.className = l & p ? "live" : ""; nm[i].className = q().ask.includes(i) ? "asked" : ""; });
        lampRow.setAttribute("role", "img"); lampRow.setAttribute("aria-label", `Gets through: ${halves(l)}`); left.replaceChildren(String(l)); el("small", "", left, l === 0 ? "  Nothing is left" : "  is left"); worth.set(l); if (me.value === q().mask) once = true; check();
    }
    function answer(yes) {
        if (solved) return; const extra = parts(me.value & ~q().mask).map(p => NAME[PLACES.indexOf(p)]), miss = parts(q().mask & ~me.value).map(p => NAME[PLACES.indexOf(p)]), l = through(q()), true_ = allDown(q());
        if (miss.length) return ask(`Your mask stops ${miss.join(" and ")}. Turn that switch on in the second row. ${question()}`, "bad");
        if (extra.length) return ask(`Your mask also lets ${extra.join(", ")} through. Keep only ${who().join(" and ")}. ${question()}`, "bad");
        const why = q().ask.length > 1 ? (true_ ? `${l} is left, so both are down.` : `${l} is left, so only ${NAME[PLACES.indexOf(l)]} is down.`) : l ? `${l} is left. That is not 0, so ${who()[0]} is down.` : `0 is left, so ${who()[0]} is not down.`;
        if (yes !== true_) return ask(`${why} ${question()}`, "bad");
        solved = true; answers++; table.add({ q: who().join(" and "), n: l, a: true_ ? "yes" : "no" }, true); right.set(`${answers} of 7`); check();
        ui.tell(`${yes ? "Yes." : "No."} ${why}`, "good", r => button(r, at < 6 ? "Next" : "Start again", () => at < 6 ? next() : go("mask"), "ember"));
    }
    function show() { solved = false; bands.forEach((d, k) => { const i = q().ask[k]; d.hidden = i === undefined; if (i !== undefined) { d.style.setProperty("--i", i); d.style.setProperty("--far", i > 3 ? 1 : 0); } }); a.set(q().byte); ask(); draw(); }
    const me = byte(b, draw); next = () => { if (!solved) return answer(true); if (at < 6) { at++; me.set(0); show(); } }; clear = () => { if (solved) me.set(0); else if (me.value) me.set(0); else answer(false); };
    right.set("0 of 7"); show();
}

/* ---- Stick: one place on three rulers ---- */

function depth() {
    const ui = build({ buttons: ["y"], sticks: ["l"], kind: "drawn" }), box = el("div", "rulers", ui.board), B = [2, 4, 8], off = B.map((b, i) => stat(ui.stats, `${b} bits, off by`, { digits: 1, unit: "%", tone: i ? "" : "live" }));
    let v = 0.5, far = false, jumps = new Set(), near = false; box.setAttribute("role", "img");
    const s = slider(ui.panel, "Stick, left to right", { min: -1, max: 1, step: 0.01, value: 0 }, x => controls.play({ lx: x })); button(el("div", "row tight", ui.panel), "Let go", () => clear()); el("p", "quiet", ui.panel, "Off by: the distance from the stick to the mark that the bits can name, in percent of the whole way.");
    const table = new Readings(ui.table, { title: "Places", file: "rulers", empty: "Press Save, and the three distances stay here.", columns: [{ key: "x", name: "stick" }, ...B.map(b => ({ key: "b" + b, name: `${b} bits`, digits: 1 }))] });
    button(ui.panel.querySelector(".row"), "Save", () => { table.add({ x: v * 2 - 1, ...Object.fromEntries(B.map(b => ["b" + b, rung(v, b).off * 100])) }); check(); }, "ember");
    const check = tasks(ui.steps, [
        { text: "Push the stick slowly from left to right. How many places does the first ruler know?", hint: "Drag the stick or the slider.", done: () => jumps.size > 3 },
        { text: "Find a place where 2 bits are more than 16 percent off.", done: () => far },
        { text: "Save that place. How far off are 4 bits and 8 bits there?", done: () => table.rows.some(r => r.b2 > 16) },
        { text: "Each new bit doubles the marks. What does it do to the largest distance?" },
    ]);
    const paint = sharpCanvas(box, (g, w, h) => {
        const c = colors(), px = Math.max(15, Math.min(24, w / 36)), L = px * 1.4, R = w - L, X = t => L + t * (R - L), lane = h / 3, font = '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif'; g.lineCap = "round";
        const at = B.map((b, k) => lane * k + lane * 0.66); g.strokeStyle = c.ember; g.lineWidth = 3; g.beginPath(); g.moveTo(X(v), at[0] - lane * 0.2); g.lineTo(X(v), at[2] + lane * 0.2); g.stroke();
        B.forEach((b, k) => {
            const y = at[k], n = 2 ** b, { code, back } = rung(v, b), high = lane * (b === 8 ? 0.08 : 0.13); g.font = `600 ${px}px ${font}`; g.textBaseline = "alphabetic"; g.textAlign = "left"; g.fillStyle = c.text; g.fillText(`${b} bits, ${n} marks`, L, y - lane * 0.3);
            g.textAlign = "right"; g.fillStyle = c.coldText; g.fillText(`${b === 8 ? halves(code) : digits(code, b)} = ${code}`, R, y - lane * 0.3); g.strokeStyle = c.axis; g.lineWidth = b === 8 ? 1 : 2; g.beginPath(); for (let i = 0; i < n; i++) { g.moveTo(X(i / (n - 1)), y - high); g.lineTo(X(i / (n - 1)), y + high); } g.moveTo(L, y); g.lineTo(R, y); g.stroke();
            g.strokeStyle = c.cold; g.lineWidth = 7; g.beginPath(); g.moveTo(X(v), y); g.lineTo(X(back), y); g.stroke(); g.fillStyle = c.cold; g.beginPath(); g.arc(X(back), y, 9, 0, 7); g.fill(); g.fillStyle = c.ember; g.beginPath(); g.arc(X(v), y, 6, 0, 7); g.fill();
        });
    });
    function read(x) { v = (Math.max(-1, Math.min(1, x)) + 1) / 2; s.set(x); B.forEach((b, i) => off[i].set(rung(v, b).off * 100)); jumps.add(rung(v, 2).code); if (rung(v, 2).off > 0.16) far = true; box.setAttribute("aria-label", `The stick stands at ${fmt(x)}. ${B.map(b => `${b} bits: mark ${rung(v, b).code}, off by ${fmt(rung(v, b).off * 100, 1)} percent`).join(". ")}.`); paint(); check(); }
    clear = () => controls.play({ lx: 0, ly: 0 }); hear("state", q => read(q.lx)); ui.tell("One stick, three rulers. Which one comes closest?"); read(controls.state.lx);
}

/* ---- which one runs, and the keys that all of them have ---- */

const DO = { play, make, letters, dpad, mask, depth };
let doing = DO[setup.do] ? setup.do : "play";
function go(what) { if (what !== doing) { clearTimeout(slow); keep({ n: null }); } doing = what; keep({ do: what === "play" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
controls.on("press", k => { if (k === "a") next?.(); else if (k === "y") clear?.(); });
const typing = e => e.ctrlKey || e.metaKey || e.altKey || /^(SELECT|TEXTAREA)$/.test(e.target.tagName) || e.target.tagName === "INPUT" && !/^(checkbox|radio)$/.test(e.target.type), key = e => KEYS["12345678".indexOf(e.key)];
addEventListener("keydown", e => { if (e.repeat || typing(e)) return; if (key(e)) press(key(e), 1); else if (e.key === "+" || e.key === "=") next?.(); else if (e.key === "0") clear?.(); });
addEventListener("keyup", e => { if (key(e)) press(key(e), 0); });
DO[doing]();
globalThis.lab = { controls };                                  // so that a test, or a curious student, can play it from the console
