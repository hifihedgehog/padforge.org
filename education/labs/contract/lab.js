/* The contract lab: a pad sends three bytes, and a contract says what they mean. Three things to do with it: find out what a
   player did from a report, write the contract, and break it to see which faults a PC notices. */

import { Controls, blank } from "../lib/input.js";
import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, tasks, top, say } from "../lib/ui.js";
import * as M from "./model.js";
import { Device, Strip, Clauses, line } from "./art.js";

const controls = new Controls(); top(controls);
const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), KEYS = ["a", "b", "x", "y", "lb", "rb", "back", "start"], num = M.minus;
let leave = [];

/* The parts every activity has: the words, the pad in the hand, the pad that the PC believes in, the report and the contract. */
function build(what, { pad, lanes, names }) {
    for (const f of leave) f(); leave = []; Object.assign(controls.screen, blank());
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage); word.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["read", "Read"], ["write", "Write"], ["break", "Break"]], what, go).root.querySelector("legend").className = "vh";
    const body = el("div", "body", stage), pads = el("div", "pads", body), side = (c, n) => { const s = el("section", "side " + c, pads); el("h2", "", s, n); return s; }, a = side("mine", names[0]), b = side("theirs", names[1]);
    const me = { x: 0, y: 0, down: Array(pad.n).fill(false) }, play = (x, y) => controls.play({ lx: x / pad.limit, ly: 0 - y / pad.limit });
    const own = new Device(a, { live: true, limit: pad.limit, onStick: play, onButton: i => controls.play({ buttons: { [KEYS[i]]: me.down[i] ? 0 : 1 } }) }), ownLine = el("p", "reads", a), pc = new Device(b), pcLine = el("p", "reads", b);
    const strip = new Strip(el("div", "", body), lanes), deal = new Clauses(body, { told: i => ui.told?.(i), typed: (...q) => ui.typed?.(...q) });
    const ui = {
        me, play, pc, strip, deal, body, steps: el("div", "", notes), table: el("div", "", notes), report: [0, 0, 0],
        tell(text, kind = "", more) { word.className = "word " + kind; word.replaceChildren(); const t = el("div", "", word); el("p", "", t, text); if (more) el("p", "quiet", t, more); return word; },
        /* What the PC shows: a picture with words in it, or a pad and what it believes. */
        off(words, below = "") { pc.set({ off: "no", words }); line(pcLine, below); },
        believe(p, report) { const b = M.believes(p, report), n = b.down.length; pc.set({ n, down: b.down, ax: b.x ? b.x.at : 0, ay: b.y ? b.y.at : 0, stick: b.stick }); line(pcLine, b.deaf ? "no report counts" : { down: b.down, x: b.x?.v, y: b.y?.v }); return b; },
    };
    /* A click on a clause says it in words. The first byte is taken apart: what it is about, how long it holds, how many bytes follow. */
    ui.explain = c => { const p = c.bytes[0], b = p.toString(2).padStart(8, "0"), n = c.bytes.length - 1; ui.tell(c.open ? `${M.hex(p)} says ${c.kind === 2 ? "which button is the last" : { 1: "the smallest number", 2: "the largest number", 7: "how many bits each number has", 9: "how many numbers there are" }[c.tag]}.` : `${M.show(c.bytes)} says ${c.words}.`, "", `${M.hex(p)} is ${b.slice(0, 4)} ${b.slice(4, 6)} ${b.slice(6)}: ${["it does something now", "it holds until it is changed", "it counts for the next input only", ""][c.kind]}, and ${["no byte follows", "one byte follows", "two bytes follow", "four bytes follow"][p & 3]}.`); };
    const draw = s => { me.x = Math.round(s.lx * pad.limit) || 0; me.y = 0 - Math.round(s.ly * pad.limit) || 0; me.down = me.down.map((_, i) => s.b[KEYS[i]] > .5); own.set({ n: pad.n, down: me.down, ax: me.x / pad.limit, ay: me.y / pad.limit }); own.tell(me.x, me.y); line(ownLine, me); ui.report = M.pack(pad, me); ui.moved?.(); };
    leave.push(controls.on("state", draw)); ui.start = () => draw(controls.poll());
    return ui;
}

function wordForm(value, fn) {
    const f = el("form", "panel teams", hand), l = el("label", "", f, "Word"), q = el("input", "field", f), b = el("button", "", f, "Start over"); l.htmlFor = q.id = "word"; Object.assign(q, { type: "text", value, maxLength: 16, spellcheck: false, autocomplete: "off" }); b.type = "submit"; q.setAttribute("autocapitalize", "none");
    f.addEventListener("submit", e => { e.preventDefault(); fn(q.value.trim()); }); return q;
}

/* ---- Read: what did the player do? ---- */

function reading() {
    const pad = M.CLASS, p = M.pc(M.contract(pad)), ui = build("read", { pad, lanes: [["came", "cold"], ["yours", "ember"]], names: ["Your pad", "What the player did"] });
    let word = setup.word || "wren", list = [], n = 0, tries = 0, clean = 0, solved = false, open = setup.show !== "0"; const log = [], did = new Set();
    const stats = el("div", "stats", hand), st = stat(stats, "Report"), sb = stat(stats, "Bits apart", { digits: 0, tone: "live" }), sc = stat(stats, "First try", { digits: 0 });
    const box = el("div", "panel axes", hand), sx = slider(box, "X", { min: -127, max: 127, step: 1, value: 0, digits: 0, slim: true }, v => ui.play(v, ui.me.y)), sy = slider(box, "Y", { min: -127, max: 127, step: 1, value: 0, digits: 0, slim: true }, v => ui.play(ui.me.x, v));
    toggle(box, "Show what my pad sends", open, v => { open = v; keep({ show: v ? null : 0 }); ui.moved(); });
    const check = button(el("div", "row tight", hand), "Check", judge, "ember"); wordForm(word, w => { word = w || "wren"; keep({ word: word === "wren" ? null : word }); fresh(); });

    const done = tasks(ui.steps, [
        { text: "Press button 2. Which of the 24 bits changes?", done: () => did.has("2") },
        { text: "Push the stick all the way to the left. How does the pad write \u2212127?", done: () => did.has("left") },
        { text: "Set your pad until both rows agree. Then press Check.", done: () => log.length > 0 },
        { text: "Hide your own row, and read the next report without it.", done: () => did.has("hidden") },
        { text: "Is 81 the number 129 or \u2212127? What decides that?" },
    ]), table = new Readings(ui.table, { title: "Your reports", file: "reports", removable: false, empty: "Each report you read gets a line here.", columns: [{ key: "r", name: "report" }, { key: "b", name: "down" }, { key: "x", name: "X", digits: 0 }, { key: "y", name: "Y", digits: 0 }, { key: "t", name: "tries", digits: 0 }] });

    const came = () => M.pack(pad, list[n]);
    function fresh() { list = M.reports(word); n = 0; clean = 0; log.length = 0; table.set([]); round(); }
    function round() { tries = 0; solved = false; check.disabled = false; st.set(`${n + 1} of 6`); sc.set(clean); Object.assign(controls.screen, blank()); ui.start(); ui.strip.set(0, came()); ui.off("What did|the player do?"); ui.tell(`The cable brought ${M.show(came())}. Set your pad the way the player held theirs.`); }
    ui.moved = () => { const a = came(), b = ui.report; ui.strip.set(1, open || solved ? b : null, a); sb.set(open || solved ? a.reduce((v, q, i) => v + (q ^ b[i]).toString(2).replaceAll("0", "").length, 0) : null); sx.set(ui.me.x); sy.set(ui.me.y); if (ui.me.down[1] && !ui.me.down[0]) did.add("2"); if (ui.me.x === -127) did.add("left"); done(); };
    function judge() {
        if (solved) return; tries++; const t = list[n], down = t.down.every((q, i) => q === ui.me.down[i]), wrong = ["x", "y"].filter(k => t[k] !== ui.me[k]), at = { x: 1, y: 2 };
        if (down && !wrong.length) {
            solved = true; check.disabled = true; if (tries === 1) clean++; if (!open) did.add("hidden"); sc.set(clean); log.push(n); table.add({ r: M.show(came()), b: t.down.flatMap((q, i) => q ? [i + 1] : []).join(" ") || "\u2013", x: t.x, y: t.y, t: tries }); ui.believe(p, came()); ui.moved();
            const way = [t.x && (t.x < 0 ? "left" : "right"), t.y && (t.y < 0 ? "up" : "down")].filter(Boolean).join(" and "), w = ui.tell(`Right. The stick was pushed ${way}.`, "good", n === 5 ? `All six are read, ${clean} of them at the first try.` : ""); button(w, n === 5 ? "Six again" : "Next report", () => { if (n === 5) fresh(); else { n++; round(); } }, "ember").focus({ preventScroll: true }); return;
        }
        const k = wrong[0], v = k && came()[at[k]]; ui.tell(!down ? "The buttons are different. They are the lowest two bits of the first byte." : `The buttons are right. ${k.toUpperCase()} is not.`, "bad", down ? (v > 127 ? `${M.hex(v)} is ${v}. That is over 127, so take 256 away.` : `${M.hex(v)} is ${M.hex(v)[0] === "0" ? "" : `${parseInt(M.hex(v)[0], 16)} times 16 and `}${v % 16}.`) : "");
    }
    ui.strip.cuts(p.fields, p.bits); ui.deal.set(p.list); ui.told = i => ui.explain(p.list[i]); fresh();
}

/* ---- Write: a contract with eight gaps ---- */

function writing() {
    const word = setup.pad || "", pad = M.padOf(word), right = M.contract(pad), data = right.map((b, i) => M.GAPS.includes(i) ? null : b), did = new Set();
    const ui = build("write", { pad, lanes: [["", "ember"]], names: ["Your pad", "What the PC believes"] });
    const stats = el("div", "stats", hand), sg = stat(stats, "Gaps left", { digits: 0, tone: "live" }), sr = stat(stats, "Bits of 24", { digits: 0, tone: "cold" });
    const spec = el("div", "panel spec", hand); el("h2", "", spec, "What the pad sends"); const dl = el("dl", "", spec); for (const [a, b] of [["Byte 1", `${pad.n} buttons, from the lowest bit up. The other bits are empty.`], ["Byte 2", `X, from ${num(-pad.limit)} to ${pad.limit}. Left is below 0.`], ["Byte 3", `Y, from ${num(-pad.limit)} to ${pad.limit}. Up is below 0.`]]) { el("dt", "", dl, a); el("dd", "", dl, b); }
    const row = el("div", "row tight", hand), copy = button(row, "Copy contract.txt", async () => { const t = M.file(data).replaceAll("\u2212", "-"); try { await navigator.clipboard.writeText(t); copy.textContent = "Copied"; } catch { const a = el("textarea", "vh", document.body); a.value = t; a.select(); copy.textContent = document.execCommand("copy") ? "Copied" : "Copying is switched off here"; a.remove(); } setTimeout(() => { copy.textContent = "Copy contract.txt"; }, 1600); }, "ember");
    wordForm(word, w => { keep({ pad: w || null }); writing(); });
    const done = tasks(ui.steps, [
        { text: "Fill gaps until the PC sees the buttons. Then press one.", done: () => did.has("button") },
        { text: "Where does X begin? Fill in how many bits are empty.", done: () => did.has("empty") },
        { text: "Push the stick left and up, and fill the rest until the PC follows.", done: () => did.has("right") },
        { text: "Write one wrong number that the PC takes without a word.", done: () => did.has("silent") },
        { text: "Who could find that fault, and how?" },
    ]), says = el("div", "panel says", notes); el("h2", "", says, "The contract in words"); const lines = el("ol", "", says); lines.tabIndex = 0; let p;
    const full = () => !data.includes(null), settle = () => {
        p = M.pc(data); const left = data.filter(b => b === null).length; sg.set(left); sr.set(Math.min(p.bits, 24)); ui.strip.cuts(p.fields, p.bits); copy.disabled = !full(); lines.replaceChildren(); let deep = 0, open = false;
        for (const [i, c] of p.list.entries()) { open ||= !c.words; if (c.words === "end") deep--; const l = el("li", c.kind ? "" : "main", lines); l.style.setProperty("--deep", deep); el("code", "", l, `${M.hex(c.bytes[0])} ${c.bytes.length > 1 ? M.hex(c.bytes[1]) || "??" : ""}`); el("span", "", l, open ? "" : c.words); if (c.words === "begin") deep++; if (i === ui.deal.on) look(l); } return left;
    };
    ui.moved = () => {
        ui.strip.set(0, ui.report); if (!p) return; const honest = full() && M.honest(p, pad);
        if (p.refused) ui.off("The PC|refuses it", p.says); else if (!p.fields.some(f => !f.empty && f.bits)) ui.off("Nothing to|read yet"); else { const b = ui.believe(p, ui.report); if (p.fields.filter(f => /^button/.test(f.name)).length === pad.n && ui.me.down.some(Boolean) && ui.me.down.every((q, i) => q === b.down[i])) did.add("button"); }
        if (p.fields.some(f => f.empty && f.at === pad.n && f.at + f.bits === 8)) did.add("empty"); if (honest) did.add("right"); if (full() && !p.refused && !honest) did.add("silent"); done();
    };
    const look = l => { for (const q of lines.children) q.classList.toggle("on", q === l); lines.scrollTop = l.offsetTop - lines.offsetTop - lines.clientHeight / 2; };
    ui.told = i => { ui.explain(p.list[i]); look(lines.children[i]); };
    ui.typed = (place, v, i) => {
        data[place] = v; const left = settle(); ui.moved(); if (v === null) return; if (left) { ui.explain(p.list[i]); return; }
        const last = data[M.GAPS[0]];
        if (p.refused) ui.tell(`Windows 11 would say: ${p.says}`, "bad", p.why); else if (M.honest(p, pad)) ui.tell("The PC reads your pad right, whatever the player does.", "good", last !== pad.n ? `29 ${M.hex(last)} names ${last} buttons, though, and your pad has ${pad.n}.` : "45 bytes for three. Copy them for contract.py and usbpad.py."); else {
            // Right numbers between wrong ends: the picture shows it only when the ends are far off, so the words tell it.
            const x = p.fields.find(f => f.name === "X"), ends = x && x.at === 8 && x.bits === 8 && x.max > x.min && data[M.GAPS[7]] === 2 && M.believes(p, [1, 0, 0]).down[0], rest = ends ? M.believes(p, [0, 0, 0]).x.at * 100 : 0;
            if (ends) ui.tell("The PC takes the contract and says nothing. It has the wrong ends.", "bad", `It expects ${num(x.min)} to ${num(x.max)}. ${Math.abs(rest) < .05 ? "A full push is no full push for it." : `A stick at rest looks pushed ${Math.abs(rest) < 9.95 ? Math.abs(rest).toFixed(1) : Math.abs(rest).toFixed(0)} percent to the ${rest < 0 ? "left" : "right"}.`}`);
            else ui.tell("The PC takes the contract and says nothing. It reads something else.", "bad", "Move your pad and compare.");
        }
    };
    settle(); ui.deal.set(M.clauses(data), { gaps: M.GAPS }); ui.start(); ui.tell(`${pad.n} buttons and a stick. Fill the eight gaps for the PC.`, "", "Type two hex digits. Enter goes to the next gap.");
}

/* ---- Break: which faults does a PC notice? ---- */

function breaking() {
    const ui = build("break", { pad: M.CLASS, lanes: [["", "ember"]], names: ["Your pad", "What the PC believes"] }), SAID = { refuses: "Refuse it", wrong: "Misread it", right: "Read it right" }, log = []; let system = setup.pc === "linux" ? "linux" : "windows", now = null, inside = false;
    const name = () => M.SYSTEMS.find(q => q[0] === system)[1], data = () => now ? now.data : M.contract(M.CLASS), p = () => M.pc(data(), system);
    const stats = el("div", "stats", hand), sn = stat(stats, "Plugged in", { digits: 0 }), sg = stat(stats, "You were right", { digits: 0, tone: "live" });
    const pc = el("div", "panel", hand); choice(pc, "The PC runs", M.SYSTEMS, system, v => { system = v; keep({ pc: v === "linux" ? v : null }); if (now) pick(now); else rest(); });
    const box = el("div", "panel", hand); el("h2", "", box, "Change the contract"); const list = el("div", "breaks", box), keys = new Map(M.BREAKS.map(b => [b.id, button(list, b.name, () => pick(b), "small")]));
    const ask = el("div", "panel ask", hand); el("h2", "", ask, "What will the PC do?"); const row = el("div", "guess", ask), guess = Object.entries(SAID).map(([k, t]) => button(row, t, () => plug(k), "small"));
    const was = (id, s) => log.some(q => q.id === id && (!s || q.system === s));
    const done = tasks(ui.steps, [
        { text: "Pick a change, say what the PC will do, and see what it does.", done: () => log.length > 0 },
        { text: "Find a contract that Windows 11 refuses and Linux takes.", done: () => ["gap", "names"].some(q => was(q, "windows") && was(q, "linux")) },
        { text: "Find a fault that no PC notices. Move the stick: what goes wrong?", done: () => ["first", "wide", "range", "swap"].some(q => was(q) && did.has(q)) },
        { text: "One of the eight changes does no harm. Which one?", done: () => was("three") },
        { text: "A contract that is refused, or one that is misread: which costs more, and whom?" },
    ]), did = new Set(), table = new Readings(ui.table, { title: "What the PC did", file: "contracts", removable: false, empty: "Each contract you plug in gets a line here.", columns: [{ key: "c", name: "change" }, { key: "w", name: "PC" }, { key: "s", name: "you", csv: "you said" }, { key: "a", name: "it did" }] });

    function show() { const q = p(); ui.strip.cuts(q.fields, q.bits); ui.deal.set(q.list, { fresh: now ? M.changed(now.data) : new Set() }); for (const [id, b] of keys) b.setAttribute("aria-pressed", now?.id === id); for (const b of guess) b.disabled = !now || inside; }
    function rest() { now = null; inside = true; show(); ui.moved(); ui.tell("This contract is right. Pick a change.", "", "Then say what the PC will do, before you see it."); }
    function pick(b) { now = b; inside = false; keep({ case: null }); show(); ui.moved(); ui.tell(b.what, "", `What will ${name()} do with it?`); }
    function plug(said) {
        if (!now || inside) return; inside = true; const q = p(), a = M.verdict(now.data, system), ok = a === said; log.push({ id: now.id, system, ok }); sn.set(log.length); sg.set(log.filter(l => l.ok).length); const words = { refuses: "refuse", wrong: "misread", right: "right" };
        table.add({ c: now.name, w: name().replace(" 11", ""), s: words[said], a: words[a] }, true); show(); ui.moved();
        ui.tell(a === "refuses" ? `${ok ? "Yes. " : ""}${name()} refuses it. ${system === "windows" ? "It says" : "Its log says"}: ${q.says}` : `${ok ? "Yes. " : ""}${name()} says nothing${a === "right" ? ", and it reads the pad right." : ". Move the stick and press a button."}`, ok ? "good" : "bad", a === "refuses" ? q.why : now.why); done();
    }
    ui.moved = () => { ui.strip.set(0, ui.report); if (!inside) { ui.off("not plugged|in yet"); return; } const q = p(); if (q.refused) { ui.off("no controller", system === "windows" ? "Code 10" : "a line in the log"); return; } ui.believe(q, ui.report); if (now && (ui.me.x || ui.me.y)) did.add(now.id); done(); };
    ui.told = i => ui.explain(p().list[i]); sn.set(0); sg.set(0); ui.start(); rest();
}

const DO = { read: reading, write: writing, break: breaking };
function go(what) { if (!DO[what]) what = "read"; keep({ do: what === "read" ? null : what }); DO[what](); }
go(setup.do);
globalThis.lab = { M, controls };
