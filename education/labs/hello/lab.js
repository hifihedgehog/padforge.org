/* The introduction lab: a USB device says who it is with 18 bytes, and the computer takes its word. Three things to do with it:
   read what a device says, write an introduction of your own, and run a door that false keyboards knock on. */

import { Controls } from "../lib/input.js";
import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, tasks, top } from "../lib/ui.js";
import * as M from "./model.js";
import { icon } from "./art.js";

const controls = new Controls();
top(null);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), many = (n, one) => `${n} ${one}${n === 1 ? "" : "s"}`, a = name => `${/^[AEIOUX]/.test(name) ? "an" : "a"} ${name}`;
let leave = [];
const steps = (root, list) => { const one = tasks(root, list); return () => { for (const _ of list) one(); }; };

/* The parts every activity has. */
function build(what) {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage); word.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["read", "Read"], ["write", "Write"], ["door", "The door"]], what, go).root.querySelector("legend").className = "vh";
    return { body: el("div", "body", stage), steps: el("div", "", notes), table: el("div", "", notes), tell(text, kind = "") { word.className = "word " + kind; word.textContent = text; } };
}
/* A line with a name and something to fill in. */
function line(root, name, node) { const l = el("label", "field-row", root); el("span", "", l, name); l.append(node); return node; }
function list(options, value, fn) { const s = el("select", "field"); for (const [v, t] of options) el("option", "", s, t).value = v; s.value = value; s.addEventListener("change", () => fn(s.value)); return s; }

/* ---- Read: what a device says ---- */

/* The controller in somebody's hands. A browser passes on its maker and its product, four of the 18 bytes. */
function yours() {
    for (const s of controls.sources) {
        const m = s.kind === "real" && (/vendor: *([0-9a-f]{4}).*product: *([0-9a-f]{4})/i.exec(s.raw || "") || /^([0-9a-f]{1,4})-([0-9a-f]{1,4})-/i.exec(s.raw || ""));
        if (m) return { id: "yours", name: "Your controller", bytes: [...Array(8).fill(null), ...M.split(parseInt(m[1], 16)), ...M.split(parseInt(m[2], 16)), ...Array(6).fill(null)], maker: "", product: "" };
    }
    return null;
}

function read() {
    const ui = build("read"), done = new Map(), rows = new Map(); let own = yours(), pick = null, beside = M.device(setup.beside) || null;
    const find = id => id === "yours" ? own : M.device(id) || null, WORK = ["maker", "product"]; let d = find(setup.dev);
    const asks = el("div", "asks box", ui.body); el("b", "", asks, "The PC asks:"); el("code", "", asks, M.row(M.QUESTION)); el("span", "", asks, "Who are you? Send me up to 18 bytes.");

    const board = el("fieldset", "hello", ui.body), cells = [], under = []; el("legend", "vh", board, "The answer, 18 bytes");
    for (const f of M.FIELDS) {
        const l = el("label", "place", board), i = el("input", "", l), box = el("span", "cells", l); l.style.setProperty("--size", f.size); l.dataset.at = f.at; l.dataset.size = f.size; i.type = "radio"; i.name = "place"; i.value = f.id;
        for (let p = f.at; p < f.at + f.size; p++) { const c = el("span", "", box); cells[p] = el("b", "", c); cells[p].style.setProperty("--i", p); under[p] = el("i", "", c); }
        el("span", "name", l, f.name); i.addEventListener("change", () => { pick = f.id; mean(); check(); });
    }
    const means = el("div", "means box", ui.body);

    const stats = el("div", "stats", hand), sm = stat(stats, "Maker", { tone: "cold" }), sp = stat(stats, "Product", { tone: "cold" }), sr = stat(stats, "Read", { digits: 0 });
    const plug = el("div", "panel", hand), shelf = el("fieldset", "shelf", plug), marks = {}; el("legend", "vh", shelf, "Plug in a device");
    function item(q) { const l = el("label", "", shelf), i = el("input", "", l); i.type = "radio"; i.name = "device"; i.value = q.id; i.checked = d === q; i.addEventListener("change", () => plugIn(q.id)); l.append(q.name); marks[q.id] = el("span", "tick", l); marks[q.id].hidden = true; }
    for (const q of M.DEVICES) item(q); if (own) item(own);
    const pair = el("div", "panel", hand), second = line(pair, "Beside it", list([["", "nothing"], ...M.DEVICES.map(q => [q.id, q.name])], beside ? beside.id : "", v => { beside = M.device(v) || null; keep({ beside: v || null }); draw(); check(); }));
    leave.push(controls.on("source", () => { const had = own; own = yours(); if (own && !had && !marks.yours) item(own); }));

    const table = new Readings(ui.table, { title: "What they said", file: "what-they-said", removable: false, empty: "Each device you read gets a line here.", columns: [{ key: "d", name: "device" }, { key: "m", name: "maker" }, { key: "p", name: "product" }, { key: "c", name: "class" }] });
    const all = q => WORK.every(k => done.has(q + "/" + k)), byHand = q => WORK.every(k => done.get(q + "/" + k) === "hand");
    const check = steps(ui.steps, [
        { text: "Plug in a controller. How many bytes come back?", done: () => d !== null },
        { text: "Which two bytes are the maker? Write them as one number.", hint: "Low byte first: the first byte that comes is the small end of the number.", done: () => [...done].some(([k, v]) => k.endsWith("/maker") && v === "hand") },
        { text: "Write the product number of the same device.", done: () => [...marksRead()].some(byHand) },
        { text: "Read two more devices without help.", done: () => [...marksRead()].filter(byHand).length > 2 },
        { text: "Put the DualSense beside the DualSense Edge. Which bytes differ? Why only those?", done: () => d && beside && ["dualsense", "edge"].every(k => k === d.id || k === beside.id) },
    ]);
    function* marksRead() { for (const q of [...M.DEVICES.map(x => x.id), "yours"]) if (all(q)) yield q; }

    function plugIn(id) { d = find(id); keep({ dev: id === "yours" ? null : id }); draw(true); ui.tell(d.id === "yours" ? "The browser passes on four of the 18 bytes of your controller." : pick ? `The ${d.name} answers.` : "18 bytes came back. Which two are the maker?"); check(); }
    function draw(land) {
        const other = d && beside && beside !== d ? beside : null, far = other ? M.differ(d.bytes, other.bytes).filter(p => d.bytes[p] !== null) : [];
        cells.forEach((c, p) => { const v = d ? d.bytes[p] : null; c.textContent = v === null ? "\u00b7\u00b7" : M.hex(v); c.className = (v === null ? "none" : "") + (far.includes(p) ? " diff" : ""); if (land && v !== null) { void c.offsetWidth; c.classList.add("land"); } });
        under.forEach((c, p) => { c.hidden = !other; if (other) { c.textContent = M.hex(other.bytes[p]); c.className = far.includes(p) ? "diff" : ""; } });
        if (other) ui.tell(`${many(far.length, "byte")} of the 18 differ${far.length === 1 ? "s" : ""} between the two.`);
        mean();
    }
    function mean() {
        const v = d && pick ? M.value(d.bytes, pick) : null, f = pick && M.field(pick), here = d && pick && d.bytes[f.at] !== null; means.replaceChildren(); means.classList.toggle("idle", !here);
        const known = k => d && done.has(d.id + "/" + k) ? M.hex(M.value(d.bytes, k), 4) : null; sm.set(known("maker")); sp.set(known("product")); sr.set([...marksRead()].length); for (const k in marks) marks[k].hidden = !all(k);
        if (!here) return void el("p", "", means, !d ? "Nothing is plugged in yet. Pick a device." : pick ? "The browser keeps this byte to itself. It passes on the maker and the product." : "Click a byte to see what it says.");
        const low = d.bytes[f.at], high = d.bytes[f.at + 1], num = el("div", "num", means), right = el("div", "", means); el("h3", "", right, f.name[0].toUpperCase() + f.name.slice(1));
        if (WORK.includes(pick) && !done.has(d.id + "/" + pick)) {
            num.textContent = `${M.hex(low)} ${M.hex(high)}`; el("p", "", right, "Two bytes are one number, and the low byte comes first. Which number is it?");
            const form = el("form", "", right), t = el("input", "field", form); t.maxLength = 6; t.autocomplete = "off"; t.spellcheck = false; t.setAttribute("aria-label", `The ${f.name} as one number, four digits`); el("button", "ember", form, "Check").type = "submit"; button(form, "Show me", () => solve("shown"));
            form.addEventListener("submit", e => { e.preventDefault(); const n = M.number(t.value); if (n === v) return solve("hand"); t.setAttribute("aria-invalid", "true"); ui.tell(n === null ? "Write four digits from 0 to 9 and A to F." : n === M.join(high, low) ? `${M.hex(n, 4)} is the order on the cable. The low byte came first, so the high byte goes in front.` : `Not ${M.hex(n, 4)}. Put ${M.hex(high)} in front and ${M.hex(low)} behind it.`, "bad"); });
            return;
        }
        num.textContent = M.hex(v, f.size * 2); el("p", "", right, M.meaning(d.bytes, pick)); if (WORK.includes(pick)) el("p", "sum", right, `${low} + 256 \u00d7 ${high} = ${v.toLocaleString("en-US")}`);
        if (pick === "class") note();
    }
    function solve(how) { done.set(d.id + "/" + pick, how); ui.tell(how === "hand" ? `Right. ${M.meaning(d.bytes, pick)}` : M.meaning(d.bytes, pick), how === "hand" ? "good" : ""); note(); mean(); board.querySelector("input:checked")?.focus({ preventScroll: true }); check(); }
    function note() {
        const r = rows.get(d.id) || { d: d.name, m: "", p: "", c: "" }; if (done.has(d.id + "/maker")) r.m = M.hex(M.value(d.bytes, "maker"), 4); if (done.has(d.id + "/product")) r.p = M.hex(M.value(d.bytes, "product"), 4); if (pick === "class") r.c = M.hex(d.bytes[4]);
        rows.set(d.id, r); table.set([...rows.values()]);
    }
    ui.tell("How does a PC know what you plugged in? It asks."); draw(); check();
}

/* ---- Write: an introduction of your own ---- */

const PROOF = [["bytes", "Bytes 8 and 9, the maker", "You wrote those two bytes yourself."], ["text", "The text with the maker's name", "You typed that text yourself."], ["serial", "The serial number", "The device writes its serial number, too."], ["none", "None of them", "Right. Each byte is what the device says about itself, and any device can say it."]];

function write() {
    const ui = build("write"), given = setup.b && M.read(setup.b), START = { own: { name: "A device of nobody", bytes: M.OWN, maker: "Test Lab", product: "Test Pad" }, ...Object.fromEntries(M.DEVICES.map(d => [d.id, d])) };
    let from = START[setup.start] ? setup.start : "own", b = given && given.length === 18 ? given : [...START[from].bytes], texts = { maker: setup.mt ?? START[from].maker, product: setup.pt ?? START[from].product }, named = false, broke = false, answer = null;
    const board = el("div", "hello", ui.body), inputs = []; board.setAttribute("role", "group"); board.setAttribute("aria-label", "Your 18 bytes");
    for (const f of M.FIELDS) {
        const l = el("div", "place", board), box = el("span", "cells", l); l.style.setProperty("--size", f.size); l.dataset.at = f.at; l.dataset.size = f.size;
        for (let p = f.at; p < f.at + f.size; p++) {
            const i = inputs[p] = el("input", "", box); i.maxLength = 2; i.autocomplete = "off"; i.spellcheck = false; i.setAttribute("autocapitalize", "characters"); i.setAttribute("aria-label", `Byte ${p}, ${f.name}${f.size === 2 ? p === f.at ? ", low byte" : ", high byte" : ""}`);
            i.addEventListener("focus", () => i.select()); i.addEventListener("mouseup", e => { e.preventDefault(); i.select(); });      // Safari drops the selection when the button comes up
            i.addEventListener("input", () => { const v = /^[0-9a-f]{2}$/i.test(i.value); i.toggleAttribute("aria-invalid", !v); if (v) { b[p] = parseInt(i.value, 16); save(); } });
            i.addEventListener("blur", () => { i.value = M.hex(b[p]); i.removeAttribute("aria-invalid"); });
            i.addEventListener("paste", e => { const t = M.read(e.clipboardData.getData("text")); if (t && t.length > 1) { e.preventDefault(); t.slice(0, 18 - p).forEach((v, q) => { b[p + q] = v; }); put(); save(); } });
        }
        el("span", "name", l, f.name);
    }
    const book = el("div", "book box", ui.body), stats = el("div", "stats", hand), sm = stat(stats, "Maker", { tone: "cold" }), sp = stat(stats, "Product", { tone: "cold" }), sc = stat(stats, "Changed", { digits: 0, tone: "live" });
    const set = el("div", "panel", hand); line(set, "Start from", list(Object.entries(START).map(([k, v]) => [k, v.name]), from, v => { from = v; b = [...START[v].bytes]; texts = { maker: START[v].maker, product: START[v].product }; keep({ start: v === "own" ? null : v }); put(); save(); }));
    const t1 = line(set, "Maker's text", el("input", "field")), t2 = line(set, "Product's text", el("input", "field")); for (const [t, k] of [[t1, "maker"], [t2, "product"]]) { t.maxLength = 40; t.autocomplete = "off"; t.spellcheck = false; t.addEventListener("input", () => { texts[k] = t.value; if (k === "product" && t.value.trim()) named = true; save(); }); }
    const q = el("fieldset", "answer", el("div", "panel", hand)); el("legend", "", q, "Which of these proves who made it?"); for (const [k, t, back] of PROOF) { const l = el("label", "", q), i = el("input", "", l); i.type = "radio"; i.name = "proof"; i.addEventListener("change", () => { answer = k; ui.tell(back, k === "none" ? "good" : "bad"); check(); }); l.append(t); }
    const table = new Readings(ui.table, { title: "What the PC believed", file: "what-the-pc-believed", removable: true, empty: "Save an introduction to keep it.", columns: [{ key: "b", name: "bytes 8 to 11" }, { key: "n", name: "name" }] });
    const row = el("div", "row tight", set); row.style.marginTop = "8px"; button(row, "Save this one", () => { table.add({ b: M.row(b.slice(8, 12)), n: M.notebook(b, texts).ok ? texts.product || "no name" : "refused" }); });
    const vid = () => M.value(b, "maker"), pid = () => M.value(b, "product");
    const check = steps(ui.steps, [
        { text: "This device is made up. Change four bytes, and the PC takes it for a DualSense.", hint: "Its numbers are 054C and 0CE6.", done: () => vid() === 0x054C && pid() === 0x0CE6 && from !== "dualsense" },
        { text: "Give it the maker number BEEF, which belongs to nobody, and a product number of your own.", done: () => vid() === 0xBEEF && ![0, 0xF000, 0xF100].includes(pid()) },
        { text: "Now a name. Does the PC check whether it is true?", hint: "Type it as the product's text.", done: () => named },
        { text: "Write 02 in the second byte. What does the PC do?", done: () => broke },
        { text: "Put the 01 back. What in here proves who made the device?", done: () => b[1] === 1 && answer === "none" },
    ]);
    function put() { inputs.forEach((i, p) => { i.value = M.hex(b[p]); i.removeAttribute("aria-invalid"); }); t1.value = texts.maker; t2.value = texts.product; }
    function save() {
        const s = START[from], same = M.differ(b, s.bytes), n = M.notebook(b, texts); inputs.forEach((i, p) => i.classList.toggle("changed", same.includes(p)));
        keep({ b: same.length ? M.row(b).replaceAll(" ", "") : null, mt: texts.maker === s.maker ? null : texts.maker || " ", pt: texts.product === s.product ? null : texts.product || " " });
        sm.set(M.hex(vid(), 4)); sp.set(M.hex(pid(), 4)); sc.set(same.length); book.replaceChildren(); el("h3", "", book, "What the PC writes down"); if (!n.ok) broke = true;
        if (n.ok) {
            const dl = el("dl", "", book), say = (k, v, code) => { el("dt", "", dl, k); const x = el("dd", "", dl); if (code) el("code", "", x, v); else x.textContent = v; return x; }, own = b[14] && texts.maker.trim(), name = b[15] && n.name.trim();
            say("Maker", n.maker ? `${n.maker}, ${M.hex(n.vid, 4)}` : `${M.hex(n.vid, 4)}, a number that is on no list`); say("Product", M.hex(n.pid, 4) + (n.like ? `, ${a(M.device(n.like).name)}` : "")); say("Kind", n.kind); say("Its name", name ? `${name}${own ? `, by ${own}` : ""}` : "none"); say("In Windows", n.id, true); if (n.note) say("The first byte", n.note);
            ui.tell(n.like ? `The PC takes this for ${a(M.device(n.like).name)}.` : n.maker === "pid.codes" ? "The PC takes it. The maker number 1209 is for tests." : n.maker ? `The PC takes it for something from ${n.maker}.` : `The PC takes it, though it knows no maker ${M.hex(n.vid, 4)}.`);
        } else {
            const no = el("div", "no", book); el("b", "", no, "The PC gives up"); el("div", "", no, n.why); el("div", "quiet", no, "Windows lists such a device as Unknown USB Device (Invalid Device Descriptor)."); ui.tell("This introduction is broken. The device never gets to say its name.", "bad");
        }
        check();
    }
    put(); save();
}

/* ---- The door: four ways to let devices in ---- */

const SAYS = { open: "Everything gets in, and nobody looks.", list: "Only a number on the school's list gets in.", ask: "The PC asks somebody about each number that is new to it.", code: "Each keyboard types a code from the screen before it works." };

function doorway() {
    const ui = build("door"), R = Object.keys(SAYS); let rule = R.includes(setup.rule) ? setup.rule : "open", numbers = new Set(setup.list ? setup.list.split(" ").map(n => "1209:" + n) : M.KNOWN), yes = setup.yes === undefined ? 2 : Math.max(0, Math.min(10, +setup.yes || 0)), aloud = setup.aloud === "1", calm0 = false, helped = false, heard = false;
    const set = () => ({ list: numbers, yes, aloud }), cards = new Map(), ways = el("div", "ways", ui.body), ul = el("ul", "arrive", ui.body);
    choice(ways, "Who gets in?", M.RULES, rule, v => { rule = v; keep({ rule: v === "open" ? null : v }); knobs(); draw(); }).root.querySelector("legend").className = "vh";
    for (const a of M.ARRIVALS) {
        const li = el("li", a.false ? "false" : "", ul), pic = el("div", "", li); pic.innerHTML = icon(a.id); el("h3", "", li, a.name); const s = el("div", "says", li, `says: ${a.says}`); el("br", "", s); el("code", "", s, a.number);
        const dots = el("div", "dots", li); dots.setAttribute("role", "img"); const ten = Array.from({ length: M.PCS }, () => el("i", "", dots)), why = el("div", "why", li); cards.set(a, { dots, ten, why });
    }
    const stats = el("div", "stats", hand), sl = stat(stats, "False ones in", { digits: 0, tone: "live", unit: `of ${M.LIARS}` }), ss = stat(stats, "Sent away", { digits: 0, unit: `of ${M.HONEST}` }), sq = stat(stats, "Questions", { digits: 0 });
    const knob = el("div", "panel", hand), row = el("div", "row tight", hand); button(row, "Write it down", () => save(), "ember");
    const table = new Readings(ui.table, { title: "Which way would you pick?", file: "which-way", removable: false, empty: "Write down each way, then compare them.", columns: [{ key: "r", name: "way" }, { key: "l", name: "false", csv: "false keyboards in", digits: 0 }, { key: "s", name: "away", csv: "honest devices sent away", digits: 0 }, { key: "q", name: "asks", csv: "questions", digits: 0 }] });
    const wrote = r => table.rows.some(q => q.rule === r);
    const check = steps(ui.steps, [
        { text: "What does an open door let in? Write it down.", hint: "Ten PCs, eight things at each. A dot is one PC.", done: () => wrote("open") },
        { text: "Now a list. Which false keyboard still gets in, and why?", hint: "Compare the numbers, then write it down.", done: () => wrote("list") },
        { text: "The braille keyboard did nothing wrong. Put it on the list.", done: () => helped },
        { text: "Ask people, and let all ten read. Who still gets in?", hint: "Set the slider to 0.", done: () => calm0 },
        { text: "Let keyboards type a code. Whom does that shut out, and what helps?", done: () => heard },
    ]);
    function knobs() {
        knob.replaceChildren(); el("div", "head", knob, { open: "No rule", list: "The list", ask: "The people", code: "The code" }[rule]);
        if (rule === "open") el("p", "quiet", knob, "A PC that asks nobody works like this.");
        if (rule === "list") el("p", "quiet", knob, "It holds what the school bought. Click \u201cNot on the list\u201d under a device to add its number.");
        if (rule === "ask") { slider(knob, "Of ten people, so many say yes without reading", { min: 0, max: 10, step: 1, value: yes }, v => { yes = v; keep({ yes: v === 2 ? null : v }); draw(); }); el("p", "quiet", knob, "The PC knows the numbers of what the school bought, so it does not ask about them."); }
        if (rule === "code") { toggle(knob, "The PC reads the code aloud", aloud, v => { aloud = v; keep({ aloud: v }); draw(); }); el("p", "quiet", knob, "A stick types blindly. It cannot see what is on the screen."); }
    }
    function draw() {
        for (const [a, c] of cards) {
            const all = c.ten.map((_, i) => M.door(a, rule, set(), i + 1)), n = all.filter(x => x.in).length; c.ten.forEach((i, k) => i.classList.toggle("in", all[k].in)); c.dots.setAttribute("aria-label", `Gets in at ${n} of ${M.PCS} PCs`);
            if (rule === "list") { let b = c.why.querySelector("button"); if (!b) { c.why.replaceChildren(); b = button(c.why, "", () => { numbers.has(a.number) ? numbers.delete(a.number) : numbers.add(a.number); keep({ list: [...numbers].map(x => x.slice(5)).join(" ") }); draw(); }); } b.textContent = numbers.has(a.number) ? "On the list" : "Not on the list"; b.setAttribute("aria-label", `${a.name}: ${b.textContent.toLowerCase()}`); }
            else c.why.textContent = a.false && all.some(x => x.asked) && rule === "ask" ? yes ? `${yes} of 10 said yes without reading.` : "All ten said: that is a stick." : all[0].why;
        }
        const s = M.school(rule, set()); sl.set(s.liars); ss.set(s.sent); sq.set(s.asked); ui.tell(`${SAYS[rule]} ${s.liars ? `${s.liars} false keyboards get in` : "No false keyboard gets in"}${s.sent ? `, and ${s.sent} honest devices do not` : ""}.`);
        if (rule === "list" && numbers.has("1209:0006")) helped = true; if (rule === "ask" && yes === 0) calm0 = true; if (rule === "code" && aloud) heard = true; check();
    }
    function save() { const s = M.school(rule, set()); table.add({ rule, r: { open: "Open", list: `List of ${numbers.size}`, ask: `Ask, ${yes} of 10`, code: aloud ? "Code, aloud" : "Code" }[rule], l: s.liars, s: s.sent, q: s.asked }); check(); }
    knobs(); draw();
}

const DO = { read, write, door: doorway };
let doing = DO[setup.do] ? setup.do : "read";
function go(what) { doing = what; keep({ do: what === "read" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[doing]();
globalThis.lab = { controls };                                  // so that a test, or a curious student, can look at it from the console
