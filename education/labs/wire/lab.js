/* The wire lab: the bytes a controller sends, and what they mean. Five things to do: watch which box answers, name what was
   found, read two bytes as one number, see which guard notices a mistake, and let somebody else read a report with the table. */

import { Controls, blank } from "../lib/input.js";
import { stream } from "../lib/practice.js";
import { Pad } from "../lib/pad.js";
import { Wire, canWire } from "../lib/wire.js";
import { Readings } from "../lib/readings.js";
import { Chart } from "../lib/chart.js";
import { calm } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, tasks, top, say, fmt, readNumber } from "../lib/ui.js";
import { hex, bin, word, count, KINDS, NAMES, WITH, format, checkRow, places, bitsOf, linkText, howText, valueText, packRows, unpackRows, captures, reading, readingText, same, pairs, toPair, fromPair, pairSlip, MESSAGE, sum8, crc32, missing, Watcher } from "./model.js";

/* A real stick never rests in the middle, and it trembles. Games leave out what lies near the middle, and so does the practice
   report. Without that, one press lights five boxes. 0.24 is the dead zone that XInput gives for the left stick. */
const even = v => Math.sign(v) * Math.max(0, Math.min(1, (Math.abs(v) - 0.24) / 0.7)), light = v => v < 0.06 ? 0 : v;
const steady = s => String(s.source).startsWith("real") ? { ...s, lx: even(s.lx), ly: even(s.ly), rx: even(s.rx), ry: even(s.ry), lt: light(s.lt), rt: light(s.rt), b: { ...s.b, lt: light(s.b.lt), rt: light(s.b.rt) } } : s;
const controls = new Controls(), hands = { get state() { return steady(controls.state); } }, wire = new Wire(hands, { code: word(setup.code) });
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), look = ["ps", "ds4"].includes(setup.pad) ? setup.pad : "xbox";
let base = ["dec", "bin"].includes(setup.base) ? setup.base : "hex", quiet = setup.quiet !== "0", leave = [];
const hear = (what, fn) => leave.push(controls.on(what, fn)), listen = (what, fn) => leave.push(wire.on(what, fn));
const show = v => base === "dec" ? String(v) : base === "bin" ? bin(v) : hex(v), hush = () => { wire.r = quiet ? () => 0 : stream("wire"); };
hush();

/* The parts every activity has: a line of words, the board, the controller, numbers, steps. */
const wide = new ResizeObserver(list => { for (const e of list) e.target.style.setProperty("--u", e.contentRect.width / 100 + "px"); });
function build({ pad = true, sticks = ["l", "r"], buttons = null, to = controls } = {}) {
    for (const f of leave) f(); leave = []; wire.lean = [0, 1, 0]; hush(); document.body.classList.remove("wire-sheet");
    for (const r of [stage, hand, notes]) { r.replaceChildren(); r.classList.remove("wire-small", "wire-talks"); }
    const line = el("div", "word", stage), text = el("span", "", line), side = el("div", "wire-side", line), board = el("div", "wire-board", stage); text.setAttribute("aria-live", "polite");
    choice(el("div", "wire-tabs", hand), "What to do", [["watch", "Watch"], ["name", "Name"], ["number", "Number"], ["check", "Check"], ["manual", "Manual"]], doing, go).root.querySelector("legend").className = "vh";
    wide.disconnect(); wide.observe(board);
    const p = pad ? new Pad(el("div", "", hand), to, { sticks, buttons, look }) : null, stats = el("div", "stats", hand), panel = el("div", "panel", hand);
    return { board, side, pad: p, stats, panel, steps: el("div", "", notes), table: el("div", "", notes), tell(t, kind = "") { line.className = "word " + kind; if (text.textContent !== t) text.textContent = t; } };
}
function wordForm(root, name, value, text, fn) {
    const f = el("form", "word-form", root), l = el("label", "", f, name), q = el("input", "field", f); l.htmlFor = q.id = "w" + Math.random().toString(36).slice(2, 8);
    Object.assign(q, { value, maxLength: 16, autocomplete: "off", spellcheck: false }); el("button", "", f, text).type = "submit"; f.addEventListener("submit", e => { e.preventDefault(); fn(q.value); });
}
/* A code word gives a report of its own. The rows of a table belong to one report, so they wait until their word is opened again. */
const waiting = new Map();
function codeForm(root, what) { wordForm(root, "Code word", setup.code || "", "Open", v => { if (word(v) === word(setup.code) && !wire.real) return; if (wire.real) wire.stop(); const was = word(setup.code), now = word(v); if (setup.rows) waiting.set(was, setup.rows); keep({ code: now || null, rows: waiting.get(now) || null }); wire.useCode(now); go(what); }); const others = [...waiting].filter(([w, r]) => w !== word(setup.code) && r); if (others.length && !setup.rows) el("p", "quiet", root, `Your table for ${others.map(([w]) => w ? `the word ${w}` : "the student sheet").join(" and ")} is kept. Open ${others.length === 1 && !others[0][0] ? "an empty field" : "that word"} again, and it is back.`); }
function baseChoice(root, fn) { choice(root, "Show the bytes in", [["hex", "Hex"], ["dec", "Decimal"], ["bin", "Binary"]], base, v => { base = v; keep({ base: v === "hex" ? null : v }); fn(); }).root.querySelector("legend").className = "vh"; }

/* ---- the report as boxes, and the picked byte as eight bits ---- */

class Report {
    constructor(root, n, { short = false, onPick = null, onBit = null, onSpan = null } = {}) {
        Object.assign(this, { n, at: null, pinned: false, onPick, bytes: null, cells: null, slow: 0, was: {} });
        this.grid = el("div", `wire-grid${n > 20 ? " many" : ""}${short ? " short" : ""}`, root); this.grid.setAttribute("role", "group"); this.grid.setAttribute("aria-label", `The report, ${n} bytes`);
        this.box = Array.from({ length: n }, (_, i) => {
            const b = el("button", "wire-box", this.grid), t = el("span", "wire-n", b); el("span", "vh", t, "Byte "); t.append(String(i)); b.type = "button"; b.tabIndex = i ? -1 : 0;
            b.addEventListener("click", () => { this.pinned = !(this.pinned && this.at === i); this.pick(i); });
            b.addEventListener("keydown", e => { const w = getComputedStyle(this.grid).gridTemplateColumns.split(" ").length, d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -w, ArrowDown: w }[e.key]; if (!d) return; e.preventDefault(); const j = Math.max(0, Math.min(n - 1, i + d)); this.pinned = true; this.pick(j); this.box[j].b.focus(); });
            return { b, t: el("b", "", b, "0"), name: el("i", "", b), v: null, c: "" };
        });
        const p = this.panel = el("div", "wire-pick", root), w = el("div", "wire-which", p, "Byte"); this.which = el("strong", "", w); this.bits = el("div", "wire-bits", p); this.bits.setAttribute("role", "group");
        this.bit = Array.from({ length: 8 }, (_, i) => { const k = 7 - i, b = el(onBit ? "button" : "div", "wire-bit", this.bits); if (onBit) { b.type = "button"; b.addEventListener("click", e => { if (!e.detail) onBit(k, e.shiftKey); }); } el("span", "", b, "bit " + k); return { b, t: el("b", "", b, "0"), low: el("span", "", b, String(2 ** k)), c: "" }; });
        if (onBit) {
            const under = e => 7 - this.bit.findIndex(q => { const r = q.b.getBoundingClientRect(); return e.clientX >= r.left - 3 && e.clientX <= r.right + 3; }); let from = null, went = false; this.bits.classList.add("picks");
            this.bits.addEventListener("pointerdown", e => { const k = under(e); if (k > 7 || e.button) return; from = k; went = false; this.bits.setPointerCapture(e.pointerId); onBit(k, e.shiftKey); });
            this.bits.addEventListener("pointermove", e => { if (from === null) return; const k = under(e); if (k < 8 && (went || k !== from)) { went = true; onSpan(from, k); } }); for (const w of ["pointerup", "pointercancel"]) this.bits.addEventListener(w, () => { from = null; });
        }
        const is = el("div", "wire-is", p); this.hex = el("b", "", is); el("span", "", is, "hex"); this.dec = el("b", "", is); el("span", "", is, "decimal"); this.#frame();
        this.mine = null;
    }
    #frame() { const no = this.at === null; this.which.textContent = no ? "\u2013" : this.at; if (no) { this.hex.textContent = this.dec.textContent = "\u2013"; this.bits.setAttribute("aria-label", "No byte picked yet"); } }
    pick(i, quietly = false) { if (i !== this.at) { if (this.at !== null) this.box[this.at].b.tabIndex = -1; else this.box[0].b.tabIndex = -1; this.at = i; this.box[i].b.tabIndex = 0; this.#frame(); this.key = ""; } if (this.bytes) this.set(this.bytes, this.cells); if (!quietly) this.onPick?.(i); }
    /* cells: what a Watcher says about each byte. Only what changed is touched. */
    set(bytes, cells = null) {
        this.bytes = bytes; this.cells = cells; const now = performance.now(), wait = calm() && now - this.slow < 1000; if (!wait) this.slow = now;
        if (this.base !== base) { this.base = base; this.grid.classList.toggle("bin", base === "bin" && this.n <= 20); for (const b of this.box) b.v = null; }
        this.box.forEach((b, i) => {
            const c = cells?.[i], v = c && quiet && !c.runs && !c.lit ? c.home : bytes[i], k = `wire-box${c?.lit ? " lit" : ""}${c?.runs ? " runs" : ""}${c && !quiet && !c.runs && !c.lit && now - c.shook < 700 ? " shakes" : ""}${i === this.at ? " at" : ""}${b.name.textContent ? " known" : ""}`;
            if (b.v !== v && !(c?.runs && wait && b.v !== null)) { b.v = v; b.t.firstChild.data = this.n > 20 && base === "bin" ? hex(v) : show(v).replace(" ", "\n"); }
            if (b.c !== k) b.b.className = b.c = k;
        });
        if (this.at === null) return;
        const c = cells?.[this.at], v = this.box[this.at].v, was = this.was[this.at] || 0, key = `${v} ${c && !c.runs ? c.home : v} ${this.mine} ${was}`; if (key === this.key) return; this.key = key;
        const turned = c && !c.runs ? c.home ^ v : 0; this.bit.forEach((b, i) => { const p = 128 >> i, one = !!(v & p), k = `wire-bit${one ? " one" : ""}${turned & p ? " new" : was & p ? " was" : ""}${this.mine && 7 - i >= this.mine[0] && 7 - i <= this.mine[1] ? " mine" : ""}`; if (b.c !== k) { b.b.className = b.c = k; b.t.firstChild.data = one ? "1" : "0"; } });
        this.hex.textContent = hex(v); this.dec.textContent = v; this.bits.setAttribute("aria-label", `Byte ${this.at}, bits 7 to 0: ${bin(v)}`);
    }
    names(list) { this.box.forEach((b, i) => { b.name.textContent = list[i] || ""; }); }
}

/* The reports as they come, with what answers in them. Both Watch and Name look at them this way. */
function follow(ui, rep, { news = () => { }, fresh = () => { } } = {}) {
    // Reports a second. A slow page gets several at once, and those that come with the first one belong to the time before it.
    const rate = () => { const t = me.times, i = t.findIndex((v, k) => k && v - t[k - 1] > 0.5), time = t.at(-1) - t[i - 1]; return i > 0 && t.length > 9 && time > 900 && performance.now() - t.at(-1) < 900 ? Math.round((t.length - i) * 1000 / time) : 0; };
    let w = null, moved = 0, held = false, bytes = null, dirty = false, was = ""; const me = { rep: null, w: () => w, stop: false, times: [], rate };
    const learn = n => { w = new Watcher(n, performance.now(), wire.real ? 700 : quiet ? 0 : 500); }, start = n => { me.rep = rep(n); learn(n); fresh(n); }, still = s => Object.values(s.b).every(v => v < 0.02) && !(controls.source.kind === "real" && (s.lx || s.ly || s.rx || s.ry));
    hear("state", () => { const s = hands.state, is = JSON.stringify([s.lx, s.ly, s.rx, s.ry, s.b]); if (is === was) return; was = is; moved = performance.now(); held = !still(s); });
    listen("report", r => {
        if (!w || r.bytes.length !== me.rep.n) { if (w && wire.real && r.bytes.length < me.rep.n) return; start(r.bytes.length); }
        const now = performance.now(); me.times.push(now); while (me.times[0] < now - 2000) me.times.shift(); if (me.stop) { me.onStill?.(r); return; }
        const told = w.feed(r.bytes, now, { held: held || now - moved < 250 }); bytes = r.bytes; dirty = true; me.each?.(r, now); for (const q of told) me.rep.was[q.byte] = q.from ^ q.to; if (told.length) news(told);
    });
    hear("frame", () => { if (dirty && w && !me.stop) { dirty = false; me.rep.set(bytes, w.cells); me.drawn?.(); } });
    listen("source", () => { w = null; }); me.again = () => { if (me.rep) learn(me.rep.n); }; me.last = () => bytes;
    return me;
}

/* ---- Watch: press one thing, see which box answers ---- */

function realButton(root, what) {
    const b = button(root, wire.real ? "Back to the practice report" : "Use a real controller", async () => {
        if (wire.real) { wire.stop(); go(what); return; }
        try { if (await wire.connect()) { keep({ rows: null }); go(what); } } catch { b.textContent = "The browser could not open it"; }
    }, "wide");
    b.disabled = !canWire(); el("p", "quiet", root, canWire() ? "Read only controllers that are your own." : "Chrome and Edge on a computer can read a real one.");
}

function watch() {
    const ui = build(), hist = [], seen = new Set(), pushed = new Set(), turns = new Set(); let still = null, queue = [], prev = null, chart, ran = false, up = false;
    baseChoice(ui.side, () => { me.rep?.bytes && me.rep.set(me.rep.bytes, me.rep.cells); axis(); });
    const rate = stat(ui.stats, "Reports a second", { digits: 0 }), got = stat(ui.stats, "Boxes that answered", { digits: 0 });
    const table = new Readings(ui.table, { title: "What answered", file: "what-answered", max: 300, removable: false, empty: "Each box that answers leaves a line here.", columns: [{ key: "byte", name: "byte", digits: 0 }, { key: "from", name: "from" }, { key: "to", name: "to" }] });
    const me = follow(ui, n => { ui.board.replaceChildren(); const r = new Report(ui.board, n, { onPick: i => { if (me.w()?.cells[i].runs) ran = true; line(); check(); } }); chart = new Chart(el("div", "", ui.board), { x: { min: -5, max: 0, step: 1, digits: 0, name: "Seconds" }, y: { min: 0, max: 255, step: 64 }, label: "The picked byte over the last five seconds" }); axis(); hist.length = 0; return r; }, {
        news(list) {
            if (!me.rep.pinned) me.rep.pick(list.at(-1).byte, true); for (const q of list) { seen.add(q.byte); const l = table.rows.at(-1), row = { byte: q.byte, from: show(q.from), to: show(q.to) }; if (!l || l.byte !== row.byte || l.to !== row.to) table.add(row, true); }
            ui.tell(list.map(q => `Byte ${q.byte}: ${show(q.from)} \u2192 ${show(q.to)}`).join(".  ") + "."); got.set(`${seen.size} of ${me.rep.n}`); check();
        }, fresh(n) { seen.clear(); got.set(`0 of ${n}`); ui.tell(wire.real ? `${wire.name}: ${n} bytes in each report. Press something.` : "Press A and hold it. Which box answers?"); },
    });
    me.each = (r, now) => { hist.push([now / 1000, r.bytes]); while (hist[0][0] < now / 1000 - 5.2) hist.shift(); };
    const axis = () => { if (chart) { chart.axis({}, { labels: [0, 64, 128, 192, 255].map(v => [v, base === "dec" ? String(v) : hex(v)]) }); } };
    const line = () => { const i = me.rep?.at; if (!chart || i === null || i === undefined || !hist.length) return; const t = hist.at(-1)[0]; chart.layers = [{ kind: "step", points: hist.map(([s, b]) => [s - t, b[i]]), color: me.w()?.cells[i].runs ? "line" : "ember", wide: 2.5 }]; };
    me.drawn = () => { const i = me.rep.at; if (i !== null && !(calm() && me.w()?.cells[i].runs)) line(); };
    let shown = 0, rates = [];          // the middle one of five, because a page that was busy gets its reports late and all together
    hear("frame", (s, now) => { if (now - shown < 500) return; shown = now; const r = me.rate(); rates = r ? [...rates.slice(-4), r] : []; rate.set(r ? [...rates].sort((a, b) => a - b)[rates.length - 1 >> 1] : 0); });

    const row = el("div", "row tight", ui.panel), hold = button(row, "Hold", () => { me.stop = !me.stop; hold.setAttribute("aria-pressed", me.stop); next.disabled = !me.stop; queue = []; prev = me.last(); if (prev && me.stop) me.rep.set(prev, me.w().cells); if (!me.stop) ui.tell("The reports run again."); else ui.tell("The reports stand still. Next report goes on by one."); }), next = button(row, "Next report", () => step()); hold.setAttribute("aria-pressed", "false"); next.disabled = true;
    toggle(row, "Quiet", quiet, v => { quiet = v; keep({ quiet: v ? null : "0" }); hush(); me.again(); });
    me.onStill = r => { if (queue.length < 400) queue.push(r.bytes); };
    const step = () => { const b = queue.shift(); if (!b) return; const old = prev; prev = b; me.rep.set(b, [...b].map((v, i) => ({ home: old[i], lit: v !== old[i], runs: false }))); const n = [...b].filter((v, i) => v !== old[i]).length; up = true; if (me.rep.at === null) me.rep.pick([...b].findIndex((v, i) => v !== old[i]), true); ui.tell(`One report later: ${n} ${n === 1 ? "box is" : "boxes are"} new.`); check(); };
    if (!wire.real) { slider(ui.panel, "Lean it", { min: -90, max: 90, step: 1, value: 0, digits: 0, unit: "\u00b0", slim: true }, v => { const a = v * Math.PI / 180; wire.lean = [Math.sin(a), Math.cos(a), 0]; }).root.style.setProperty("--name", "3.6em"); codeForm(ui.panel, "watch"); }
    realButton(ui.panel, "watch");

    const check = tasks(ui.steps, wire.real ? [
        { text: "Press one button and hold it. Which box answers?", done: () => seen.size > 0 },
        { text: "Go around the D-pad. Is it one number or four bits?" },
        { text: "Push the left stick up. Does its number go up or down?" },
        { text: "Click a box that never stands still. What is its line like?", done: () => ran },
    ] : [
        { text: "Press A and hold it. Which box answers, and which bit turns to 1?", hint: "On the screen: hold the mouse button down. By keys: Tab to A, then hold Space.", done: () => pushed.has("a") },
        { text: "Press B, X and Y. Is it the same box?", done: () => ["b", "x", "y"].every(k => pushed.has(k)) },
        { text: "Go around the D-pad. Which numbers come?", hint: "Between two arms it sends a number of its own.", done: () => turns.size > 3 },
        { text: "Push the left stick all the way up. Does its number go up or down?", done: () => controls.state.ly > 0.9 },
        { text: "Let go. Five boxes never stand still. Click one and look at its line.", hint: "Hold stops the reports. Next report goes on by one.", done: () => ran || up },
    ]);
    hear("press", k => { pushed.add(k); if (["up", "down", "left", "right"].includes(k)) turns.add(k); check(); if (ui.pad.ring.style.display !== "none") ui.pad.point(); }); hear("state", () => check());
    if (!wire.real) ui.pad.point("a");
}

/* ---- Name: byte, bits, name, how it is read, allowed values, what it belongs with ---- */

const tableRow = r => ({ ...r, tByte: places(r.byte, r.bits), tBits: bitsOf(r.bit, r.bits), tName: r.name, tRead: KINDS[r.kind] + (r.note ? ". " + r.note : ""), tValues: r.kind === "check" ? "any" : r.lo === null ? "" : `${count(r.lo)} to ${count(r.hi)}`, tWith: r.with === "nothing" ? "" : r.with });
const COLUMNS = [["tByte", "byte"], ["tBits", "bits"], ["tName", "name"], ["tRead", "how it is read"], ["tValues", "allowed values"], ["tWith", "belongs with"]].map(([key, name]) => ({ key, name }));
const SHORT = { "left stick x": "left x", "left stick y": "left y", "right stick x": "right x", "right stick y": "right y", "left trigger": "LT", "right trigger": "RT", "left bumper": "LB", "right bumper": "RB", "left stick, pressed": "LS", "right stick, pressed": "RS", "left trigger, pulled": "LT on", "right trigger, pulled": "RT on", "acceleration x": "acc. x", "acceleration y": "acc. y", "acceleration z": "acc. z", "report counter": "counter", checksum: "check" };
const labels = rows => { const o = []; for (const r of rows) for (let i = 0; i < Math.ceil(r.bits / 8); i++) o[r.byte + i] = (o[r.byte + i] ? o[r.byte + i] + " " : "") + (SHORT[r.name] || r.name); return o; };

function name() {
    const ui = build(), form = format(word(setup.code)); hand.classList.add("wire-small"); stage.classList.add("wire-talks"); ui.stats.remove(); let sel = [0, 7], holder;
    baseChoice(ui.side, () => me.rep?.bytes && me.rep.set(me.rep.bytes, me.rep.cells));
    const start = unpackRows(setup.rows).map(tableRow), me = follow(ui, n => {
        ui.board.replaceChildren(); const r = new Report(ui.board, n, { short: true, onPick: () => { whole(); }, onBit: (k, more) => { sel = (more || kd.value === "number" && sel[0] === sel[1]) && sel[0] !== k ? [Math.min(sel[0], k), Math.max(sel[1], k)] : [k, k]; place(); }, onSpan: (a, b) => { sel = [Math.min(a, b), Math.max(a, b)]; place(); } }); holder = el("div", "wire-table", ui.board);
        const t = table = new Readings(holder, { title: "Your table", file: "format-" + (word(setup.code) || "sheet"), max: 80, empty: "Click the box that answers, then the bits that belong to it. Say what they are, and the row stands here.", columns: COLUMNS }); t.onChange = rows => { r.names(labels(rows)); keep({ rows: rows.length ? packRows(rows) : null }); t.head.textContent = `Your table${rows.length ? `, ${rows.length} ${rows.length === 1 ? "row" : "rows"}` : ""}`; done(); }; t.set(start.length ? start : []); return r;
    }, { news(list) { const q = list.at(-1); if (!me.rep.pinned && q.byte !== me.rep.at) { me.rep.pick(q.byte, true); whole(); } ui.tell(`Byte ${q.byte}: ${show(q.from)} \u2192 ${show(q.to)}. Which of its bits turned?`); } }); let table = null;

    const f = el("form", "wire-form", ui.panel), field = (t, n) => { const l = el("label", "", f); el("span", "", l, t); return n(l); }, picker = (l, list) => { const s = el("select", "", l); for (const [v, t] of list) { const o = el("option", "", s, t); o.value = v; } return s; };
    const at = el("div", "", f); el("span", "", at, "Place"); const pl = el("div", "wire-place", at), where = el("b", "", pl, "Click a box"), all = button(pl, "Whole byte", () => whole(), "small"); all.hidden = true;
    const nm = field("Name", l => picker(l, [["", "Choose"], ...NAMES.map(n => [n, n])])), kd = field("How it is read", l => picker(l, [["", "Choose"], ...Object.entries(KINDS)]));
    const rg = el("div", "", f); el("span", "", rg, "Allowed values"); const rr = el("div", "wire-range", rg), lo = el("input", "", rr); el("span", "", rr, "to"); const hi = el("input", "", rr); for (const [q, t] of [[lo, "Smallest value"], [hi, "Largest value"]]) { q.inputMode = "text"; q.autocomplete = "off"; q.setAttribute("aria-label", t); }
    const wt = field("Belongs with", l => picker(l, WITH.map(n => [n, n]))), nt = field("For readers", l => { const q = el("input", "", l); q.maxLength = 60; q.autocomplete = "off"; q.placeholder = "What must they know?"; return q; }); el("button", "ember", f, wire.real ? "Write it down" : "Check this row").type = "submit";
    const span = () => kd.value === "low" || kd.value === "high" ? 16 : kd.value === "check" ? 32 : sel[1] - sel[0] + 1;
    function place() { const i = me.rep.at, n = span(); me.rep.mine = n < 9 ? sel : [0, 7]; me.rep.key = ""; if (me.rep.bytes) me.rep.set(me.rep.bytes, me.rep.cells); where.textContent = i === null ? "Click a box" : n > 8 ? `Bytes ${places(i, n)}` : n === 8 ? `Byte ${i}, all bits` : `Byte ${i}, ${n === 1 ? "bit" : "bits"} ${bitsOf(sel[0], n)}`; all.hidden = i === null || n >= 8; }
    const whole = () => { sel = [0, 7]; place(); };
    kd.addEventListener("change", () => { if (kd.value === "bit") { lo.value = "0"; hi.value = "1"; } else if (kd.value !== "number" || hi.value === "1") lo.value = hi.value = ""; place(); });
    const value = s => /^[0-9a-f]{2}$/i.test(s.trim()) && /[a-f]/i.test(s) ? parseInt(s, 16) : readNumber(s.replace(/[, ](?=\d{3})/g, ""));
    f.addEventListener("submit", e => {
        e.preventDefault(); const i = me.rep.at; if (i === null) return ui.tell("Click the box first. Press the button again and see which one answers.", "bad"); if (!nm.value || !kd.value) return ui.tell("Say what it is and how it is read.", "bad"); const n = span(), a = value(lo.value), b = value(hi.value);
        const row = { byte: i, bit: n > 8 ? 0 : sel[0], bits: n, name: nm.value, kind: kd.value, lo: Number.isFinite(a) ? a : null, hi: Number.isFinite(b) ? b : null, with: wt.value, note: nt.value.trim() }, q = wire.real ? { all: true, say: `Written down: ${row.name}. Press it again and see whether these bits answer.` } : checkRow(form, row);
        ui.tell(q.say, q.all ? "good" : "bad"); tried = true; if (q.all) { table.set([...table.rows.filter(r => r.name !== row.name), tableRow(row)].sort((p, r) => p.byte - r.byte || p.bit - r.bit)); nm.value = ""; nt.value = ""; wt.value = "nothing"; me.rep.pinned = false; whole(); nm.focus({ preventScroll: true }); } done();
    });
    let tried = false; const has = n => table?.rows.some(r => r.name === n); ui.table.className = "panel"; el("h2", "", ui.table, "One row for each thing"); el("p", "quiet", ui.table, "A button is one bit. The D-pad is one number in several bits: drag over its bits, or hold Shift and click the last one. A row with the same name takes the place of the old one. Copy link keeps your table."); 
    const check = tasks(ui.steps, [
        { text: "Hold A and look at the eight bits. Click the bit that turns to 1.", done: () => sel[0] === sel[1] || tried },
        { text: "Say what it is and how it is read. Then press Check this row.", done: () => tried },
        { text: "Do B, X, Y and the D-pad.", done: () => ["B", "X", "Y", "D-pad"].every(has) },
        { text: "Do both numbers of the left stick. They belong together.", done: () => has("left stick x") && has("left stick y") },
        { text: "Read your table as a stranger. Could you tell which way the stick was pushed?", hint: "For readers has room for what the numbers don't say." },
    ]), done = () => check(); hear("frame", () => { if (sel[0] === sel[1]) check(); });
    ui.tell(wire.real ? "Which byte and which bits belong to one button?" : "Which byte is A, and which of its bits?"); if (!wire.real) codeForm(ui.table, "name");
}

/* ---- Number: two bytes, low byte first, with a sign ---- */

function how(root, [a, b], big = false) {
    const [lo, hi] = big ? [b, a] : [a, b], u = lo + 256 * hi, v = fromPair([lo, hi]), d = el("dl", "wire-how", root), line = (t, ...x) => { el("dt", "", d, t); el("dd", "", d).append(...x); }, s = bin(hi) + " " + bin(lo), m = el("span", "m"); el("span", "top", m, s[0]); m.append(s.slice(1));
    line(big ? "High byte first" : "Turn the pair around", Object.assign(el("span", "m"), { textContent: `${hex(hi)} ${hex(lo)}` })); line("As 16 bits", m); line("Add up", `${hi} \u00d7 256 + ${lo} = ${count(u)}`);
    line("The sign", u > 32767 ? `The top bit is 1: ${count(u)} \u2212 65,536 = ${count(v)}` : `The top bit is 0, so it stays ${count(v)}`); return d;
}
const twoBoxes = (root, names) => { const p = el("div", "wire-pair", root); return names.map(n => { const d = el("div", "", p), b = el("b", "", d); el("span", "", d, n); return { d, b }; }); };

function number() {
    const five = setup.part === "five", ui = build({ sticks: [], buttons: [] }); hand.classList.add("wire-small"); const big = !wire.real && wire.model.big, root = el("div", "wire-two", ui.board);
    choice(ui.panel, "The task", [["lean", "Lean it"], ["five", "Five to solve"]], five ? "five" : "lean", v => { keep({ part: v === "five" ? v : null }); go("number"); }).root.querySelector("legend").className = "vh";
    if (five) solve(ui, root); else lean(ui, root, big);
}

function lean(ui, root, big) {
    const f = wire.real ? wire.find("accel_x") || wire.find("sample1_accel_x") : wire.find("acceleration x"); if (!f) { el("p", "wire-wait", root, "This controller sends no motion, or the lab doesn't know where. Go back to the practice report in Watch."); return; }
    const top = el("div", "wire-sum", root), two = twoBoxes(top, [`byte ${f.offset}`, `byte ${f.offset + 1}`]); el("em", "", top, "="); const num = el("div", "wire-num", top), near = el("div", "wire-near", root), cells = Array.from({ length: 7 }, (_, i) => { const d = el("div", i === 3 ? "now" : "", near), b = el("b", "", d); return { b, n: el("span", "", d) }; }), box = el("div", "", root);
    let n = 0, old = null, low = 0, open = !!setup.steps, moved = new Set(), went = false; const g = stat(ui.stats, "It leans", { digits: 0, unit: "\u00b0" }), a = stat(ui.stats, "Acceleration", { digits: 2, unit: "g" }); box.style.width = "100%";
    const set = v => { n = Math.max(-8192, Math.min(8192, Math.round(v))); wire.lean = [n / 8192, Math.sqrt(1 - (n / 8192) ** 2), 0]; sl?.set(n); }, sl = wire.real ? null : slider(ui.panel, "The number", { min: -8192, max: 8192, step: 1, value: 0, digits: 0 }, v => set(v)); sl?.root.querySelector("[type=range]").addEventListener("input", () => { went = true; check(); });
    if (sl) { const r = el("div", "row tight", ui.panel); button(r, "One less", () => { moved.add("less"); set(n - 1); }, "ember"); button(r, "One more", () => { moved.add("more"); set(n + 1); }); button(r, "0", () => set(0)).setAttribute("aria-label", "Back to 0"); }
    const st = button(ui.panel, "Show the steps", () => { open = !open; keep({ steps: open }); st.setAttribute("aria-pressed", open); old = null; }, "wide"); st.setAttribute("aria-pressed", open); wire.r = () => 0; let next = null, drawn = 0;
    listen("report", r => { const b = [r.bytes[f.offset], r.bytes[f.offset + 1]]; if (b[1] !== undefined && (!old || b[0] !== old[0] || b[1] !== old[1])) next = b; }); hear("frame", (s, now) => { if (next && (!wire.real || now - drawn > (calm() ? 900 : 150))) { drawn = now; const b = next; next = null; draw(b); } });
    function draw(b) {
        two.forEach((q, i) => { q.b.textContent = hex(b[i]); q.d.classList.toggle("hot", !!old && old[i] !== b[i]); }); old = b; const v = big ? fromPair([b[1], b[0]]) : fromPair(b); low = Math.min(low, v); num.textContent = count(v);
        cells.forEach((c, i) => { const w = v + i - 3, hid = w < 0 && w < low; const p = toPair(w); c.b.textContent = hid ? "? ?" : (big ? [p[1], p[0]] : p).map(x => hex(x)).join(" "); c.n.textContent = hid ? "?" : count(w); });
        const d = Math.asin(Math.max(-1, Math.min(1, v / 8192))) * 180 / Math.PI; g.set(Math.round(d) || 0); a.set(v / 8192); ui.pad.root.style.transform = `rotate(${-d}deg) scale(${1 - 0.26 * Math.abs(Math.sin(d * Math.PI / 180))})`; box.replaceChildren(); if (open) how(box, b, big);
        ui.tell(low < 0 ? (v < 0 ? "The top bit is 1, so the number is below 0." : "0 is 00 00. One less is FF FF.") : v === 0 ? "This is 0. Press One less. Which two bytes come?" : "Go down to 0, and then one more step."); check();
    }
    ui.table.className = "panel"; el("h2", "", ui.table, "Two boxes, one number"); el("p", "quiet", ui.table, "One byte ends at 255. A sensor needs more, so two bytes make one number. Orange boxes changed with the last step."); el("p", "quiet", ui.table, "This one is the sensor for motion. It says how far the controller leans to its side, and 8,192 is all the way.");
    const check = tasks(ui.steps, [
        { text: "Press One less until you are below 0. What comes after 00 00?", done: () => low < 0 },
        { text: "Go to 255, then one more. What does each box do?", hint: "You can type 255 into the field.", done: () => fromPair(old || [0, 0]) === 256 || big && old?.[0] === 1 && !old[1] },
        { text: "Pull the slider slowly. Which box runs, and which one creeps?", done: () => went },
        { text: "What is one in the second box worth? Show the steps tells you if you are right.", done: () => open },
    ]);
    draw([0, 0]); two.forEach(q => q.d.classList.remove("hot"));
}

function solve(ui, root) {
    const list = pairs(word(setup.code)); let i = 0, right = 0, first = true, tries = 0, clean = 0; const st = stat(ui.stats, "Solved", { digits: 0 }), cl = stat(ui.stats, "At the first try", { digits: 0 });
    el("p", "quiet", ui.panel, "Each pair stands low byte first, the order of USB controllers. Work on paper. A calculator helps."); codeForm(ui.panel, "number"); button(ui.panel, "Start again", () => go("number"));
    const table = new Readings(ui.table, { title: "Solved", file: "two-bytes", removable: false, empty: "Each solved pair stands here.", columns: [{ key: "b", name: "bytes" }, { key: "u", name: "no sign" }, { key: "v", name: "with a sign" }] });
    const check = tasks(ui.steps, [
        { text: "Turn the pair around. The second byte counts the 256s.", done: () => right > 0 },
        { text: "Is the top bit 1? Then take 65,536 away.", done: () => right > 2 },
        { text: "Go the other way: from the number to its two bytes.", hint: "Below 0, add 65,536 first. Then divide by 256.", done: () => right > 3 },
        { text: "Solve all five.", done: () => right > 4 },
    ]);
    const ask = () => {
        const q = list[i], p = toPair(q.v); root.replaceChildren(); first = true; ui.pad.root.style.transform = ""; ui.tell(q.kind === "read" ? `${i + 1} of 5. Which number is this? It has a sign.` : `${i + 1} of 5. Which two bytes are ${count(q.v)}? Low byte first, in hex.`); st.set(`${right} of 5`); cl.set(clean);
        const f = el("form", "wire-two", root); f.style.width = "100%"; const line = el("div", "wire-sum", f); let done = false;
        const finish = () => { done = true; right++; if (first) clean++; st.set(`${right} of 5`); cl.set(clean); table.add({ b: p.map(x => hex(x)).join(" "), u: count(p[0] + 256 * p[1]), v: count(q.v) }, true); how(f, p); ans.replaceChildren(); if (i < 4) button(ans, "Next", () => { i++; ask(); }, "ember").focus({ preventScroll: true }); ui.tell(i < 4 ? `Right. ${p.map(x => hex(x)).join(" ")} is ${count(q.v)}.` : "All five are solved.", "good"); check(); }, no = t => { first = false; tries++; ui.tell(t, "bad"); };
        const ans = el("div", "wire-answer", f);
        if (q.kind === "read") { twoBoxes(line, ["first byte", "second byte"]).forEach((b, k) => { b.b.textContent = hex(p[k]); }); const t = el("input", "field", ans); t.setAttribute("aria-label", "The number"); t.autocomplete = "off"; t.inputMode = "text"; el("button", "ember", ans, "Check").type = "submit"; f.addEventListener("submit", e => { e.preventDefault(); if (done) return; const v = readNumber(t.value.replace(/[, ](?=\d{3})/g, "")); if (v === q.v) finish(); else no(Number.isFinite(v) ? pairSlip(p, v) : "Type a number."); }); t.focus({ preventScroll: true }); }
        else {
            const w = el("div", "wire-pair", line), t = ["first byte", "second byte"].map(n => { const d = el("label", "", w), x = el("input", "", d); x.maxLength = 2; x.autocomplete = "off"; x.spellcheck = false; el("span", "", d, n); return x; }); el("button", "ember", ans, "Check").type = "submit"; t[0].addEventListener("input", () => { if (t[0].value.length === 2) t[1].focus(); });
            f.addEventListener("submit", e => { e.preventDefault(); if (done) return; const v = t.map(x => /^[0-9a-f]{1,2}$/i.test(x.value.trim()) ? parseInt(x.value, 16) : NaN); t.forEach((x, k) => x.toggleAttribute("aria-invalid", v[k] !== p[k])); if (v[0] === p[0] && v[1] === p[1]) finish(); else no(v.some(Number.isNaN) ? "A byte has two hex digits, 0 to 9 and A to F." : v[0] === p[1] && v[1] === p[0] ? "Those are the right bytes in the wrong order. The small end goes first." : `Your bytes are ${count(fromPair(v))}. ${q.v < 0 ? "Below 0, add 65,536 first." : `How many times does 256 fit into ${count(q.v)}?`}`); }); t[0].focus({ preventScroll: true });
        }
    };
    ask();
}

/* ---- Check: who notices a mistake? ---- */

const WRONG = [["flip", "A bit flips"], ["swap", "Two bytes swap"], ["lose", "A report is lost"]];
function guards() {
    const kind = WRONG.some(q => q[0] === setup.what) ? setup.what : "flip", ui = build({ pad: false }), root = el("div", "wire-rows", ui.board), got = [...MESSAGE], tried = new Set(); ui.stats.remove();
    const c = choice(ui.panel, "What goes wrong on the way?", WRONG, kind, v => { keep({ what: v === "flip" ? null : v }); go("check"); }).root; c.querySelector(".choice-row").style.flexDirection = "column"; let held = null, cheat = false;
    const row = el("div", "row tight", ui.panel); button(row, "Send it again", () => { lost.clear(); got.splice(0, 4, ...MESSAGE); held = null; draw(); }); const noteIt = button(row, "Write it down", () => { const q = verdict(); table.add({ what: q.what, counter: q.v[0], sum: q.v[1], crc: q.v[2] }); done.add(kind); check(); }, "ember");
    el("p", "quiet", ui.panel, "The sender counts its reports, and it puts a sum or a CRC-32 of the bytes at the end. The receiver works them out again from what arrived and compares.");
    const table = new Readings(ui.table, { title: "Who notices?", file: "who-notices", empty: "Write it down puts a line here.", columns: [{ key: "what", name: "went wrong" }, { key: "counter", name: "counter" }, { key: "sum", name: "sum" }, { key: "crc", name: "CRC" }] }); ui.table.classList.add("wire-left"); for (const r of kept) table.add(r, true); table.onChange = r => { kept = [...r]; };
    const lost = new Set(), FROM = 0xFC, done = new Set(kept.map(r => r.k)), msg = (p, cls = "") => el("div", "wire-msg " + cls, p), box = (p, v, cls = "") => el("b", cls, p, v), line = (t, cls) => { const l = el("div", "wire-line", root); el("span", "", l, t); return msg(l, cls); };
    function verdict() {
        if (kind === "lose") { const n = lost.size; return { what: n === 1 ? "a report lost" : `${n} reports lost`, v: [n ? "yes" : "no", "no", "no"], bad: n > 0 }; }
        const bad = got.some((v, i) => v !== MESSAGE[i]), flips = got.reduce((s, v, i) => s + bin(v ^ MESSAGE[i]).replace(/[^1]/g, "").length, 0); return { what: kind === "swap" ? "two bytes swapped" : flips === 1 ? "one bit flipped" : `${flips} bits flipped`, v: ["no", sum8(got) !== sum8(MESSAGE) ? "yes" : "no", crc32(got) !== crc32(MESSAGE) ? "yes" : "no"], bad };
    }
    function draw() {
        const back = document.activeElement?.dataset?.k; root.replaceChildren(); const q = verdict();
        if (kind === "lose") {
            const a = line("Sent", "eight"); for (let i = 0; i < 8; i++) { const v = (FROM + i) % 256, gone = lost.has(i), b = el("button", "wire-v" + (gone ? " gone" : ""), a, hex(v)); b.type = "button"; b.dataset.k = "l" + i; b.disabled = i === 0 || i === 7; b.setAttribute("aria-label", `Report ${hex(v)}, ${gone ? "lost" : "arrives"}`); b.addEventListener("click", () => { gone ? lost.delete(i) : lost.add(i); draw(); }); }
            const r = line("Arrived", "eight"), left = Array.from({ length: 8 }, (_, i) => i).filter(i => !lost.has(i)); left.forEach((i, k) => box(r, hex((FROM + i) % 256), k && i - left[k - 1] > 1 ? "bad" : ""));
        } else {
            const a = line("Sent"); MESSAGE.forEach(v => box(el("div", "", a), hex(v))); const r = line("Arrived");
            got.forEach((v, i) => {
                const d = el("div", "", r), bad = v !== MESSAGE[i];
                if (kind === "swap") { const b = el("button", "wire-v" + (bad ? " bad" : ""), d, hex(v)); b.type = "button"; b.dataset.k = "b" + i; b.setAttribute("aria-pressed", held === i); b.setAttribute("aria-label", `Byte ${i}, ${hex(v)}`); b.addEventListener("click", () => { if (held === null) held = i; else { if (held !== i) { [got[held], got[i]] = [got[i], got[held]]; } held = null; } draw(); }); }
                else { box(d, hex(v), bad ? "bad" : ""); const e = el("div", "wire-eight", d); for (let k = 7; k >= 0; k--) { const on = v >> k & 1, b = el("button", (v ^ MESSAGE[i]) >> k & 1 ? "bad" : "", e, String(on)); b.type = "button"; b.dataset.k = `${i}.${k}`; b.setAttribute("aria-label", `Byte ${i}, bit ${k}, ${on}`); b.addEventListener("click", () => { got[i] ^= 1 << k; draw(); }); } }
            });
        }
        const g = el("div", "wire-guards", root), card = (t, lines, sees) => { const c = el("div", "wire-guard" + (q.bad ? sees ? " sees" : " blind" : ""), g); el("h3", "", c, t); for (const l of lines) el("div", "m", c, l); el("strong", "", c, !q.bad ? "All is well" : sees ? "notices it" : "notices nothing"); };
        const left = Array.from({ length: 8 }, (_, i) => i).filter(i => !lost.has(i)), gap = left.map((i, k) => k ? [left[k - 1], i] : null).filter(p => p && p[1] - p[0] > 1).map(([x, y]) => `${hex((FROM + x) % 256)} to ${hex((FROM + y) % 256)}: ${missing((FROM + x) % 256, (FROM + y) % 256)} missing`);
        card("Counter", kind === "lose" ? (gap.length ? gap : ["1 more each time"]) : ["the next number"], q.v[0] === "yes"); const total = got.reduce((s, v) => s + v, 0);
        card("Sum", kind === "lose" ? ["fits every report"] : [`sent ${hex(sum8(MESSAGE))}, now ${hex(sum8(got))}`], q.v[1] === "yes"); card("CRC-32", kind === "lose" ? ["fits every report"] : [`sent ${hex(crc32(MESSAGE), 8)}`, `now  ${hex(crc32(got), 8)}`], q.v[2] === "yes");
        ui.tell(kind === "lose" ? (q.bad ? "Click another report to lose it too, or the same one to bring it back." : "The number is the counter of each report. Click one to lose it.") : kind === "swap" ? (held !== null ? "Now click the byte it changes places with." : q.bad ? `Two bytes changed places. The sum is ${got.join(" + ")} = ${total}, as before.` : "Click two of the bytes that arrived. They change places.") : q.bad ? `${got.join(" + ")} = ${total}. Take away 256 as often as it goes: ${total % 256}, in hex ${hex(total % 256)}.` : "Click a bit of the message that arrived. It flips.");
        noteIt.disabled = !q.bad; tried.add(q.bad ? kind : ""); if (kind === "flip" && q.bad && q.v[1] === "no") cheat = true; if (back) root.querySelector(`[data-k="${back}"]`)?.focus({ preventScroll: true }); check();
    }
    let check = () => { }; const has = t => table.rows.some(r => r.what.includes(t)), test = tasks(ui.steps, [
        { text: "Flip one bit. Which guard notices? Write it down.", done: () => has("bit") },
        { text: "Swap two bytes. Which one notices now?", done: () => has("swapped") },
        { text: "Lose a report. Which one notices?", hint: "The counter runs from FC over FF to 03.", done: () => has("lost") },
        { text: "Flip two bits so that the sum notices nothing.", hint: "One bit has to add what the other one takes away.", done: () => cheat || has("bits flipped") && table.rows.some(r => /bits flipped/.test(r.what) && r.sum === "no") },
    ], { keep: true }); check = () => test(); draw();
}
let kept = [];

/* ---- Manual: the table as a page, and the test for its readers ---- */

function pageTable(root, rows) { const t = el("table", "", root), h = el("tr", "", el("thead", "", t)), b = el("tbody", "", t); for (const c of COLUMNS) el("th", "", h, c.name[0].toUpperCase() + c.name.slice(1)).scope = "col"; for (const r of rows) { const q = el("tr", "", b); for (const c of COLUMNS) el("td", "", q, String(r[c.key])); } return t; }
const title = () => word(setup.code) ? `The report of the code word ${word(setup.code)}` : wire.real ? `The report of ${wire.name}` : "The report of the student sheet";

function manual() { if (setup.key) theKey(); else if (setup.part === "test") readers(); else paper(); }
function parts(ui) { choice(ui.panel, "The task", [["table", "Your table"], ["test", "Readers' test"]], setup.part === "test" ? "test" : "table", v => { keep({ part: v === "test" ? v : null }); go("manual"); }).root.querySelector("legend").className = "vh"; }

function paper() {
    const ui = build({ pad: false }), rows = unpackRows(setup.rows).map(tableRow), page = el("div", "wire-page", ui.board); document.body.classList.add("wire-sheet"); ui.stats.remove(); parts(ui); page.tabIndex = 0; page.setAttribute("role", "region"); page.setAttribute("aria-label", "Your table");
    el("h2", "", page, title()); el("p", "wire-only-print", page, "Written by __________________________   Version ______   Date ______________"); el("p", "quiet", page, "20 bytes in each report. The first one is byte 0, and bit 0 is the bit worth 1.");
    if (rows.length) pageTable(page, rows); else el("p", "wire-wait", page, "No rows yet. Write them under Name, and they stand here as a page to print. The table on your student sheet does the same job.");
    ui.tell(rows.length ? `${rows.length} ${rows.length === 1 ? "row" : "rows"}. Would a stranger understand them?` : "Your table stands here when you have named something."); if (rows.length) button(ui.panel, "Print this table", () => print(), "ember wide");
    codeForm(ui.panel, "manual"); el("p", "quiet", ui.panel, "To send it, open Readers' test and press Copy link. The other team finds your table under each report."); ui.table.className = "panel"; el("h2", "", ui.table, "What readers need"); el("p", "quiet", ui.table, "Readers see 20 bytes and your table, and nothing else. They don't know what a byte reads at rest, which end of a stick is up, or where the D-pad starts to count, unless you say so.");
    tasks(ui.steps, [{ text: "Read each row aloud. Leave out what you know only from the lab." }, { text: "Give the table to another team. Take theirs." }, { text: "Open Readers' test with their code word." }, { text: "Where the readers fail, change the table. Then let them try again." }]);
}

/* The controller on the screen as an answer sheet: a click puts a button down, another click lets it go. */
function answerPad(changed) {
    const hears = new Set(), fresh = {}, me = { screen: blank(), state: blank(), on(w, f) { if (w === "state") hears.add(f); return () => hears.delete(f); }, tell() { me.state = { ...me.screen, b: { ...me.screen.b } }; for (const f of hears) f(me.state); changed(me.state); },
        play({ buttons = {}, ...axes }) { Object.assign(me.screen, axes); for (const k in buttons) { if (buttons[k]) { fresh[k] = true; me.set(k, 1); } else if (fresh[k]) fresh[k] = false; else me.set(k, 0); } me.tell(); },
        set(k, v) { me.screen.b[k] = v; if (k === "lt" || k === "rt") me.screen[k] = v; const no = { up: "down", down: "up", left: "right", right: "left" }[k]; if (v && no) { me.screen.b[no] = 0; fresh[no] = false; } },
        flip(k) { me.set(k, me.screen.b[k] ? 0 : 1); me.tell(); }, clear() { const b = blank(); Object.assign(me.screen, b, { b: b.b }); for (const k in fresh) delete fresh[k]; me.tell(); } };
    return me;
}

function readers() {
    let i = 0; const round = Math.max(1, Math.round(+setup.round) || 1), list = captures(word(setup.code), round), said = [], pad = answerPad(s => { const q = reading(s); saysB.data = readingText(q) === "nothing" ? "nothing yet" : readingText(q); });
    const ui = build({ to: pad }); ui.stats.remove(); const says = el("p", "wire-says", ui.panel, "You say: "), saysB = document.createTextNode("nothing yet"); says.append(saysB); el("small", "", says, "A click puts a button down. Another click lets it go.");
    const row = el("div", "row tight", ui.panel), go1 = button(row, "That's it", () => { said.push(reading(pad.state)); pad.clear(); i++; i < 5 ? ask() : end(); }, "ember"); button(row, "Clear", () => pad.clear()); parts(ui); codeForm(ui.panel, "manual"); hear("press", k => { if (controls.source.kind === "real" && k in pad.screen.b) pad.flip(k); }); hear("state", s => { if (controls.source.kind === "real") { let m = false; for (const a of ["l", "r"]) if (Math.hypot(s[a + "x"], s[a + "y"]) > 0.7) { pad.screen[a + "x"] = s[a + "x"]; pad.screen[a + "y"] = s[a + "y"]; m = true; } if (m) pad.tell(); } });
    const rows = unpackRows(setup.rows).map(tableRow), table = new Readings(ui.table, { title: "Read so far", file: "readers-test", removable: false, empty: "Your readings stand here. Right or wrong comes after the fifth.", columns: [{ key: "n", name: "report", digits: 0 }, { key: "say", name: "what you read" }] }); ui.table.classList.add("wire-left"); let rep, over = false;
    const check = tasks(ui.steps, [{ text: "Take the table of another team. Open their link, or type their code word and press Open.", hint: "No code word on their sheet? Leave the field empty. The writers may watch, but they say nothing.", done: () => i > 0 }, { text: "Compare each byte with the table. Set the controller to what the report says.", done: () => i > 0 }, { text: "Read all five.", done: () => over }, { text: "Show the writers which row let you down. They change it." }]);
    function ask() {
        ui.board.replaceChildren(); rep = new Report(ui.board, 20, { short: rows.length > 0 }); rep.set(list[i].bytes); ui.tell(`Report ${i + 1} of 5. What was the player doing?`); go1.disabled = false;
        if (rows.length) { const p = el("div", "wire-page", ui.board); p.tabIndex = 0; p.setAttribute("role", "region"); p.setAttribute("aria-label", "The table of the other team"); pageTable(p, rows); } else el("p", "wire-wait", ui.board, "Use the table on paper. Click a box to see its eight bits. Nothing here is live: it is one report, caught and kept."); check();
        if (i) table.add({ n: i, say: readingText(said[i - 1]) }, true);
    }
    function end() {
        over = true; go1.disabled = true; table.add({ n: 5, say: readingText(said[4]) }, true); const ok = list.map((q, k) => same(q.truth, said[k])), n = ok.filter(Boolean).length; ui.board.replaceChildren(); const p = el("div", "wire-page", ui.board), t = el("table", "", p), h = el("tr", "", el("thead", "", t)), b = el("tbody", "", t); for (const c of ["Report", "The player did", "You read", ""]) el("th", "", h, c).scope = "col";
        list.forEach((q, k) => { const r = el("tr", "", b); for (const x of [k + 1, q.text, readingText(said[k])]) el("td", "", r, String(x)); el("td", ok[k] ? "yes" : "no", r, ok[k] ? "right" : "look at the table"); });
        ui.tell(n === 5 ? "All five are right. The table told you everything." : `${n} of 5. Which row of the table let you down? The writers change it.`, n === 5 ? "good" : "bad"); const f = el("div", "row", p); f.style.marginTop = "14px"; button(f, "Five more reports", () => { keep({ round: round + 1 }); go("manual"); }, "ember"); button(f, "The same five again", () => go("manual")); check();
    }
    ask();
}

/* For teachers, behind key=1 in the address: the finished format, and the five reports of the test with what they say. */
function theKey() {
    const ui = build({ pad: false }), form = format(word(setup.code)), page = el("div", "wire-page", ui.board); document.body.classList.add("wire-sheet"); ui.stats.remove(); page.tabIndex = 0; page.setAttribute("role", "region"); page.setAttribute("aria-label", "The key"); ui.tell("For teachers: the key"); button(ui.panel, "Print the key", () => print(), "ember wide"); codeForm(ui.panel, "manual"); button(ui.panel, "Close the key", () => { keep({ key: null }); go("manual"); });
    el("h2", "", page, title()); el("p", "quiet", page, "For teachers. The first byte is byte 0. Bit 0 is the bit worth 1."); pageTable(page, form.rows.map(r => ({ tByte: places(r.byte, r.bits), tBits: bitsOf(r.bit, r.bits), tName: r.name, tRead: howText(r), tValues: valueText(r), tWith: r.with.length ? linkText(r) : "" }))); el("h2", "", page, "The five reports of the readers' test");
    const t = el("table", "", page), h = el("tr", "", el("thead", "", t)), b = el("tbody", "", t); for (const c of ["Report", "Bytes", "The player did"]) el("th", "", h, c).scope = "col"; captures(word(setup.code), Math.max(1, Math.round(+setup.round) || 1)).forEach((q, k) => { const r = el("tr", "", b); el("td", "", r, String(k + 1)); el("td", "m", r, [...q.bytes].map(v => hex(v)).join(" ")); el("td", "", r, q.text); });
    ui.steps.className = "panel"; el("h2", "", ui.steps, "One word, one report"); el("p", "quiet", ui.steps, "Everybody who types this code word gets this report. Another word gives another one, and its key stands here."); ui.table.remove();
}

const DO = { watch, name, number, check: guards, manual };
let doing = DO[setup.do] ? setup.do : "watch";
function go(what) { if (what !== doing) keep({ part: null, what: null, steps: null }); doing = what; keep({ do: what === "watch" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[doing]();
globalThis.lab = { controls, wire };                            // so that a test, or a curious student, can play it from the console
