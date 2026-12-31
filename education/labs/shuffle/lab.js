/* The shuffle lab: take the kind of sensor off 93 controllers, shuffle them, deal out 17, count. Once by hand, then thousands of times, then
   the same table nineteen days later, and a table of one's own. */

import { Controls } from "../lib/input.js";
import { calm } from "../lib/look.js";
import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, stat, choice, toggle, button, tasks, top, say, fmt } from "../lib/ui.js";
import { Heap, comma } from "./heap.js";
import { Tokens } from "./tokens.js";
import * as m from "./model.js";

const controls = new Controls(); top(null);                     // a real controller is heard, and there is none on the screen to pick

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), TABS = [["deal", "Deal"], ["many", "Many"], ["grow", "Grow"], ["own", "Your own"]];
let leave = [], act = null;                                     // what the running activity wants undone, and what the A button does in it
controls.on("press", k => { if (k === "a") act?.(); });

/* ---- the code word, and the deals that it gives ---- */

const any = () => String(1000 + Math.floor(Math.random() * 9000));
let word = m.tidy(setup.seed) || any(); keep({ seed: word });
const pools = new Map();                                        // the heaps stay when a person looks at another activity and comes back
function pool(where, t) { const id = [where, m.write(t), word].join("|"); if (!pools.has(id)) pools.set(id, Object.assign(new m.Deals(t, word), { log: [] })); return pools.get(id); }

/* ---- words ---- */

const Up = s => s[0].toUpperCase() + s.slice(1), many = (n, one, more = one + "s") => `${comma(n)} ${n === 1 ? one : more}`, num = k => k ? String(k) : "none";
/* A share in percent: one digit after the point, two from 2,000 deals on, none where it comes out even. */
const percent = (v, n) => { const p = 100 * v / n; return fmt(p, n >= 2000 ? 2 : n <= 100 && Number.isInteger(+p.toFixed(9)) ? 0 : 1); };
const upTo = k => k ? `${k} or fewer` : "none", MARK = "badly lopsided";

/* ---- the parts that every activity has ---- */

function build() {
    for (const f of leave) f(); leave = []; act = null;
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const line = el("div", "word", stage); line.setAttribute("aria-live", "polite"); choice(el("div", "", hand), "What to do", TABS, doing, go).root.querySelector("legend").className = "vh";
    const paper = el("p", "shuffle-paper"); notes.prepend(paper); const print = () => { paper.textContent = `Code word: ${word}. ${doing === "own" ? "" : "Numbers from Gamepadla (gamepadla.com), read December 30, 2026."}`; }; print();      // stands only on paper
    return { line, stats: el("div", "stats", hand), panel: el("div", "panel shuffle-panel", hand), steps: el("div", "", notes), table: el("div", "", notes), tell(text, kind = "") { line.className = "word " + kind; if (line.textContent !== text) line.replaceChildren(el("span", "", null, text)); } };
}
const name = (s, text) => { const n = s.root.querySelector(".stat-name"); if (n.textContent !== text) n.textContent = text; };

/* The field for the word. A word that is used starts its deals anew, the old one too. */
let mine = false;
function wordField(root) {
    const f = el("form", "pair shuffle-word", root), l = el("label", "", f); el("span", "", l, "Code word"); const q = el("input", "", l); q.value = word; q.maxLength = 24; q.autocomplete = "off"; q.spellcheck = false; el("button", "", f, "Use it").type = "submit";
    f.addEventListener("submit", e => { e.preventDefault(); word = m.tidy(q.value) || any(); mine = true; keep({ seed: word }); for (const id of [...pools.keys()]) if (id.endsWith("|" + word)) pools.delete(id); go(doing); (stage.querySelector("button.ember") || hand.querySelector("button.ember"))?.focus({ preventScroll: true }); });
    el("p", "quiet", root, "The same word gives the same deals, in the same order.");
    const real = el("p", "quiet", root), hear = () => { const s = controls.sources.find(q => q.kind === "real"); real.hidden = !s; real.textContent = "The A button of your controller deals, too."; }; hear(); leave.push(controls.on("source", hear));
}

/* Adds deals to one or two heaps over a moment, so that they grow while one looks. */
function pour(decks, show, done) {
    let from = 0, goal = 0, since = 0, run = 0; const all = () => { for (const d of decks) d.deal(goal - d.count); }, step = now => {
        const q = calm() ? 1 : Math.min(1, Math.max(0, now - since) / 900), to = Math.round(from + (goal - from) * (1 - (1 - q) ** 2)); for (const d of decks) d.deal(to - d.count); show(); if (q < 1) run = requestAnimationFrame(step); else { run = 0; done(); }
    };
    leave.push(() => { if (run) { cancelAnimationFrame(run); all(); } });
    return { get busy() { return !!run; }, add(n) { const now = decks[0].count; goal = Math.min(m.MOST, (run ? goal : now) + n); from = now; since = performance.now(); if (goal > now && !run) step(since); }, stop() { cancelAnimationFrame(run); run = 0; } };
}
/* The three buttons that add deals. */
function adders(root, add, kinds = [10, 100, 1000]) { const row = el("div", "row tight", root); return kinds.map(n => { const b = button(row, "+" + comma(n), () => add(n), n === 1000 ? "ember" : ""); b.setAttribute("aria-label", `${comma(n)} more deals`); return b; }); }

/* ---- Deal: one by one ---- */

const LEGEND = `A good stick gives the same reading for the same push to the left and to the right. On a badly lopsided one, opposite readings differ by more than 15 percent.`;

function deal() {
    const ui = build(), t = m.DEC11, d = pool("deal", t), box = el("div", "", stage), row = el("div", "row shuffle-row", stage), under = el("div", "shuffle-under", stage), tokens = new Tokens(box, t), heap = new Heap(under, { t, name: "Badly lopsided among the 17", mark: "the real table", range: [0, 12] }); leave.push(() => tokens.remove(), () => heap.remove());
    const go1 = button(row, "Deal", next, "ember shuffle-deal"), back = button(row, "The real table", () => { real(); go1.focus({ preventScroll: true }); }, "small"), key = el("p", "quiet shuffle-key", row); for (const [c, s] of [["", "one controller"], ["ring", MARK]]) { el("i", c, key); el("span", "", key, s); }
    const s1 = stat(ui.stats, "Deals", { digits: 0 }), s2 = stat(ui.stats, "This deal", { digits: 0, tone: "live" }), s3 = stat(ui.stats, "With none", { digits: 0 });
    wordField(ui.panel); const what = el("div", "panel", hand); el("h2", "", what, "Badly lopsided?"); el("p", "quiet", what, LEGEND);
    const check = tasks(ui.steps, [
        { text: "Find the 17 with the old kind of sensor. How many have an orange ring?", done: () => d.count > 0 },
        { text: "Press Deal. Now nobody knows the sensors, and 17 land in the tray by luck. How many rings do they bring?", done: () => d.count > 0 },
        { text: "Type a code word of your own and press Use it. Then deal ten times.", done: () => mine && d.count >= 10 },
        { text: "Where do most of your dots lie?" },
        { text: "Guess: in how many of 1,000 deals will there be none? Write it down, then open Many.", hint: "The real table has none." },
    ], { keep: true });
    ui.table.classList.add("shuffle-long"); const table = new Readings(ui.table, { title: "Your deals", columns: [{ key: "deal", name: "deal", digits: 0 }, { key: "k", name: MARK, csv: "badly lopsided of 17", digits: 0 }], file: `shuffle-deals-${word}`, removable: false, max: m.MOST, tools: ["copy", "save"], empty: "Each deal gets a line here." });

    function real() { tokens.finish(); tokens.real(); tokens.names([`With a magnet, ${t.rest}:`, `${t.restHit} ${MARK}`], [`The old kind of sensor, ${t.n}:`, `none ${MARK}`]); ui.tell(`The real table: none of the 17 with the old sensor is ${MARK}.`); }
    function counts(fresh = null) { s1.set(d.count); s2.set(d.last); s3.set(d.heap[0]); heap.show(d, { fresh }); heap.tell(`Dot plot. ${d.count ? heap.told : "No deals yet."}`); }
    function next() {
        tokens.finish(); if (d.count >= m.MOST) return; const k = d.next(), n = d.count; d.log.push({ deal: n, k });
        tokens.names([`All ${t.all}, shuffled`], [`Dealt, ${t.n}:`]);
        tokens.deal(d.order, () => {
            tokens.names([`The other ${t.rest}:`, `${t.marked - k} ${MARK}`], [`Dealt, ${t.n}:`, `${num(k)} ${MARK}`]);
            ui.tell(k ? `Deal ${comma(n)}: ${k} of the 17 ${k === 1 ? "is" : "are"} ${MARK}. The real table has none.` : `Deal ${comma(n)}: none of the 17. This time luck did what the table shows.`); counts(k); table.add(d.log.at(-1), true); check();
        }, n > 3 ? 750 : 1100);
    }
    act = next; if (d.count) { table.rows = []; table.set(d.log); tokens.set(d.order); const k = d.last; tokens.names([`The other ${t.rest}:`, `${t.marked - k} ${MARK}`], [`Dealt, ${t.n}:`, `${num(k)} ${MARK}`]); ui.tell(`${many(d.count, "deal")} so far. The real table has none.`); } else real();
    counts(); check(); now = { busy: () => tokens.busy, deck: d };
}

/* ---- Many: thousands of deals, and a line that parts them ---- */

let lineAt = Number.isInteger(+setup.line) && +setup.line >= 0 && +setup.line <= 17 ? +setup.line : 0, ideal = !!setup.exact;
/* The table of a heap: each count, how many deals had it, and the share of all. */
function countTable(root, title, columns, file) { return new Readings(root, { title, columns, file, removable: false, tools: ["copy", "save"], empty: "The counts stand here after the first deals." }); }

function many_() {
    const ui = build(), t = m.DEC11, d = pool("many", t), box = el("div", "shuffle-big", stage), heap = new Heap(box, { t, name: "Badly lopsided among the 17", mark: "the real table", range: [0, 12] }); leave.push(() => heap.remove());
    const s1 = stat(ui.stats, "Deals", { digits: 0 }), s2 = stat(ui.stats, "With none", { digits: 0, tone: "live" }), s3 = stat(ui.stats, "Share", { unit: "%", tone: "live" }), p = pour([d], show, done);
    el("h2", "", ui.panel, "Deal more"); const add = adders(ui.panel, p.add), row = el("div", "row tight", ui.panel); button(row, "Start over", () => { p.stop(); d.clear(); show(); done(); }, "small"); button(row, "Line to the table\u2019s 0", () => heap.move(0), "small");
    toggle(ui.panel, "Show the long run", ideal, v => { ideal = v; keep({ exact: v }); show(); done(); }); const mean = el("p", "quiet", ui.panel); wordField(el("div", "panel shuffle-panel", hand));
    const check = tasks(ui.steps, [
        { text: "Press +10, then +100. What shape do the dots make?", done: () => d.count >= 110 },
        { text: "Type a code word of your own and press Use it. The count starts over. Press +1,000 once.", done: () => mine && d.count >= 1000 },
        { text: "How many of the 1,000 deals have none? Write down the number and the share." },
        { text: "Press +1,000 again. Does the share stay the same?", done: () => d.count >= 2000 },
        { text: "Move the line to 3. Why is none a rare deal, and 3 or fewer not?", hint: "Pull the line, or press the arrow keys on it.", done: () => heap.line === 3 && d.count > 0 },
    ], { keep: true });
    const long = m.exact(t), columns = () => [{ key: "k", name: MARK, csv: "badly lopsided of 17", digits: 0 }, { key: "n", name: "deals", digits: 0 }, { key: "p", name: "percent", digits: d.count >= 2000 ? 2 : 1 }, ...(ideal ? [{ key: "e", name: "long run", csv: "long run percent", digits: 2 }] : [])]; let table;
    heap.live("The line. The deals to the left of it are counted."); heap.line = lineAt; heap.onLine = k => { lineAt = k; keep({ line: k || null }); show(); done(); };

    function show() {
        const n = d.count, v = d.beyond(heap.line); s1.set(comma(n)); name(s2, heap.line ? `With ${heap.line} or fewer` : "With none"); s2.set(comma(v)); s3.set(n ? percent(v, n) : null);
        for (const b of add) b.disabled = n >= m.MOST; heap.show(d, { ideal, words: n ? `${upTo(heap.line)}: ${comma(v)}` : upTo(heap.line) });
    }
    function done() {
        const n = d.count, L = heap.line, v = d.beyond(L);
        ui.tell(n && !v ? `${comma(n)} deals so far, and not one with ${upTo(L)}.` : n ? `In ${comma(v)} of ${comma(n)} deals, ${L ? `${L} or fewer of the 17 were` : "none of the 17 was"} ${MARK}: ${percent(v, n)} percent.` : `How often will luck bring ${L ? `${L} or fewer` : "none, as in the real table"}?`);
        ui.table.replaceChildren(); ui.table.className = ""; table = countTable(ui.table, n ? `${comma(n)} deals` : "Deals", columns(), `shuffle-${word}-${n}`); const [lo, hi] = heap.ends; if (n) table.set(d.heap.map((q, k) => ({ k, n: q, p: 100 * q / n, e: 100 * long[k] })).filter(q => q.k >= lo && q.k <= hi && (q.n || ideal || q.k <= 9)));
        mean.textContent = n ? `On average, a deal brings ${fmt(d.mean)}.` : ""; mean.hidden = !n;
        heap.tell(n ? `${upTo(L)}: ${comma(v)} of ${comma(n)} deals, ${percent(v, n)} percent` : upTo(L)); say(ui.line.textContent); check();
    }
    act = () => p.add(1000); show(); done(); now = { busy: () => p.busy, deck: d, heap };
}

/* ---- Grow: the table of December 11 beside the one of December 30 ---- */

let grown = !!setup.grown, fine = setup.eighteen === "fine";
function grow() {
    const ui = build(), box = el("div", "shuffle-two", stage), old = m.DEC11, later = fine ? m.FINE : m.DEC30, d = [pool("grow", old), pool("grow", later)];
    if (!d[0].count) d[0].deal(1000); if (grown) d[1].deal(d[0].count - d[1].count);      // both sides always have the same number of deals
    const s1 = stat(ui.stats, "December 11", { unit: "%" }), s2 = stat(ui.stats, fine ? "What if" : "December 30", { unit: "%", tone: "live" }), names = ["December 11, 2026", fine ? "What if the 18th were fine?" : "December 30, 2026"];
    const sides = [old, later].map((t, i) => {
        const card = el("section", "shuffle-side", box); el("h2", "", card, names[i]);
        if (i && !grown) { const q = el("div", "shuffle-wait", card); el("p", "", q, "Nineteen days later, one more controller with the old kind of sensor stood in the table. It is badly lopsided."); el("p", "quiet", q, "Guess first: what will that do to the share?"); button(q, "Add the 18th controller", () => { grown = true; keep({ grown: 1 }); grow(); hand.querySelector("button.ember")?.focus({ preventScroll: true }); }, "ember"); return null; }
        const q = el("table", "table shuffle-table", card), h = el("tr", "", el("thead", "", q)), b = el("tbody", "", q); for (const s of ["", MARK, "tested"]) el("th", "", h, s).scope = "col";
        for (const [s, v, n, c] of [["old kind", t.hit, t.n, "hot"], ["magnet", t.restHit, t.rest], ["all", t.marked, t.all]]) { const r = el("tr", c || "", b); el("th", "", r, s).scope = "row"; el("td", "", r, String(v)); el("td", "", r, String(n)); }
        const heap = new Heap(el("div", "", card), { t, name: `Among the ${t.n}`, mark: "table", range: [0, 12] }); leave.push(() => heap.remove()); return heap;
    });
    const p = pour(grown ? d : [d[0]], show, done);
    el("h2", "", ui.panel, "Deal more, for both"); const [add] = adders(ui.panel, p.add, [1000]); add.disabled = !grown;
    choice(ui.panel, "The 18th controller is", [["bad", "Badly lopsided"], ["fine", "What if: fine"]], fine ? "fine" : "bad", v => { fine = v === "fine"; grown = true; keep({ eighteen: fine ? "fine" : null, grown: 1 }); grow(); hand.querySelectorAll(".choice")[1]?.querySelector("input:checked")?.focus({ preventScroll: true }); });
    el("p", "quiet", ui.panel, fine ? "This did not happen. It shows how much one controller moves the share." : "This is what the table showed on December 30."); wordField(el("div", "panel shuffle-panel", hand));
    const check = tasks(ui.steps, [
        { text: "Guess first: with an 18th controller that is badly lopsided, does the share go up or down?", done: () => grown },
        { text: "Press Add the 18th controller. Compare the two shares.", done: () => grown },
        { text: "Press +1,000 until each side has 5,000 deals. How much do the shares still move?", done: () => grown && d[1].count >= 5000 },
        { text: "What if the 18th had been fine? Try it.", done: () => fine },
        { text: "Write one sentence about the old sensor that was true on December 11 and is true on December 30." },
    ], { keep: true });
    function show() { d.forEach((q, i) => { const v = q.beyond(q.t.hit); sides[i]?.show(q, { words: q.count ? `${upTo(q.t.hit)}: ${comma(v)} of ${comma(q.count)}` : "" }); [s1, s2][i].set(i && !grown || !q.count ? null : percent(v, q.count)); }); add.disabled = !grown || d[0].count >= m.MOST; }
    function done() {
        const say1 = q => `${percent(q.beyond(q.t.hit), q.count)} percent`; ui.tell(grown ? fine ? `None of 17: ${say1(d[0])}. None of 18: ${say1(d[1])}.` : `None of 17: ${say1(d[0])}. One or none of 18: ${say1(d[1])}.` : `None of 17 came in ${comma(d[0].beyond(0))} of ${comma(d[0].count)} deals.`);
        d.forEach((q, i) => sides[i]?.tell(`Bar chart, ${names[i]}. ${sides[i].told} ${Up(upTo(q.t.hit))}: ${say1(q)}.`));
        ui.table.replaceChildren(); ui.table.className = ""; const table = countTable(ui.table, `${comma(d[0].count)} deals${grown ? " each" : ""}`, [{ key: "k", name: MARK, digits: 0 }, { key: "a", name: "of 17", csv: "December 11 deals of 17", digits: 0 }, ...(grown ? [{ key: "b", name: "of 18", csv: `${fine ? "what if" : "December 30"} deals of 18`, digits: 0 }] : [])], `shuffle-grow-${word}-${d[0].count}`);
        table.set(Array.from({ length: 13 }, (_, k) => ({ k, a: d[0].heap[k], b: d[1].heap[k] })).filter(q => q.a || q.b)); check();
    }
    act = () => { if (grown) p.add(1000); }; show(); done(); now = { busy: () => p.busy, deck: d[0], decks: d };
}

/* ---- Your own table ---- */

const own = { t: m.read(setup.t) || m.DEC11, a: setup.a || "Old sensor", b: setup.b || "Magnet", mark: setup.mark || MARK, side: ["few", "many", "both"].includes(setup.side) ? setup.side : "" };
function mine_() {
    const ui = build(), { t, a, b, mark } = own, long = m.exact(t), side = own.side || (t.hit <= t.mean ? "few" : "many"), d = pool("own", t), box = el("div", "", stage), row = el("div", "row shuffle-row", stage), under = el("div", "shuffle-under", stage), tokens = new Tokens(box, t), heap = new Heap(under, { t, name: `${Up(mark)} among the ${t.n}` }); leave.push(() => tokens.remove(), () => heap.remove());
    const p = pour([d], show, done); button(row, "Deal", one, "ember shuffle-deal"); for (const n of [100, 1000]) button(row, "+" + comma(n), () => { tokens.finish(); p.add(n); }).setAttribute("aria-label", `${comma(n)} more deals`); button(row, "The table", real, "small"); button(row, "Start over", () => { p.stop(); tokens.finish(); d.clear(); real(); show(); done(); }, "small");
    const s1 = stat(ui.stats, "Deals", { digits: 0 }), s2 = stat(ui.stats, { few: t.hit ? `With ${t.hit} or fewer` : "With none", many: `With ${t.hit} or more`, both: "As far out" }[side], { digits: 0, tone: "live" }), s3 = stat(ui.stats, "Share", { unit: "%", tone: "live" });
    const f = el("form", "shuffle-own", ui.panel), field = (root, value, label, wide) => { const q = el("input", wide ? "field wide" : "field", root); q.value = value; q.setAttribute("aria-label", label); q.autocomplete = "off"; q.spellcheck = false; if (wide) q.maxLength = 22; else { q.inputMode = "numeric"; q.maxLength = 3; } return q; };
    const lines = [[a, t.hit, t.n, "First group"], [b, t.restHit, t.rest, "Second group"]].map(([n, v, all, s]) => { const r = el("div", "", f), q = [field(r, n, `${s}: its name`, true), field(r, v, `${s}: how many have the mark`)]; el("span", "", r, "of"); q.push(field(r, all, `${s}: how many in all`)); return q; });
    const r3 = el("div", "", f); el("span", "", r3, "What counts"); const mk = field(r3, mark, "What counts, in a word or two", true); const use = el("button", "", f, "Use these numbers"); use.type = "submit"; const bad = el("p", "quiet shuffle-bad", f); bad.setAttribute("role", "alert");
    f.addEventListener("submit", e => { e.preventDefault(); const v = lines.map(q => q.slice(1).map(i => /^\s*\d+\s*$/.test(i.value) ? +i.value : NaN)), next = m.table(v[0][0], v[0][1], v[1][0], v[1][1]), why = m.fault(next); bad.textContent = why; if (why) return; Object.assign(own, { t: next, a: lines[0][0].value.trim() || "Group 1", b: lines[1][0].value.trim() || "Group 2", mark: mk.value.trim() || "marked", side: "" }); keep({ t: m.write(next), a: own.a, b: own.b, mark: own.mark, side: null }); mine_(); stage.querySelector("button.ember").focus({ preventScroll: true }); });
    choice(ui.panel, "Count the deals that have", [["few", "As few"], ["many", "As many"], ["both", "Either side"]], side, v => { own.side = v; keep({ side: v }); mine_(); hand.querySelectorAll(".choice")[1]?.querySelector("input:checked")?.focus({ preventScroll: true }); });
    toggle(ui.panel, "Show the long run", ideal, v => { ideal = v; keep({ exact: v }); show(); done(); }); const end = el("p", "quiet", ui.panel, `If you dealt without end: ${fmt(100 * m.longRun(t, t.hit, side), 2)} percent.`);
    wordField(ui.panel);
    const check = tasks(ui.steps, [
        { text: "Type the counts of two groups. The first group is the one that gets dealt.", hint: "Up to 200 in all. Whole numbers.", done: () => !!setup.t },
        { text: "Before you deal: how many would luck give the first group?", hint: `Its share of all the marked ones. The lab says it after the first deal.`, done: () => d.count > 0 },
        { text: "Press Deal, then +1,000.", done: () => d.count >= 1000 },
        { text: "As few, as many, or either side? Decide by the question that you had before you saw the numbers." },
        { text: "Press Copy link at the top. The link opens this table on another computer." },
    ], { keep: true });
    const word1 = { few: upTo(t.hit), many: `${t.hit} or more`, both: "as far out" }[side];
    function real() { tokens.finish(); tokens.real(); tokens.names([`${b}, ${t.rest}:`, `${t.restHit} ${mark}`], [`${a}, ${t.n}:`, `${num(t.hit)} ${mark}`]); }
    function lie() { const k = d.last; tokens.names([`The other ${t.rest}:`, `${t.marked - k} ${mark}`], [`Dealt, ${t.n}:`, `${num(k)} ${mark}`]); }
    function one() { if (p.busy) return; tokens.finish(); if (d.count >= m.MOST) return; const k = d.next(); tokens.names([`All ${t.all}, shuffled`], [`Dealt, ${t.n}:`]); tokens.deal(d.order, () => { lie(); show(k); done(); }, d.count > 3 ? 750 : 1100); }
    function show(fresh = null) { const n = d.count, v = d.beyond(t.hit, side); s1.set(comma(n)); s2.set(comma(v)); s3.set(n ? percent(v, n) : null); heap.show(d, { side, ideal, line: t.hit, fresh: typeof fresh === "number" ? fresh : null, words: n ? `${word1}: ${comma(v)}` : word1 }); }
    function done() {
        const n = d.count, v = d.beyond(t.hit, side), far = fmt(t.mean, 1); if (n && !tokens.busy) { tokens.set(d.order); lie(); }
        ui.tell(n ? side === "both" ? `As far from ${far} as the table, or farther: ${comma(v)} of ${comma(n)} deals, ${percent(v, n)} percent.` : `${Up(word1)} of the ${t.n}: ${comma(v)} of ${comma(n)} deals, ${percent(v, n)} percent.` : `${a}: ${num(t.hit)} of ${t.n}. ${b}: ${num(t.restHit)} of ${t.rest}.`);
        ui.table.replaceChildren(); ui.table.className = ""; const table = countTable(ui.table, n ? `${many(n, "deal")}` : "Deals", [{ key: "k", name: mark, csv: `${mark} of ${t.n}`, digits: 0 }, { key: "n", name: "deals", digits: 0 }, { key: "p", name: "percent", digits: n >= 2000 ? 2 : 1 }, ...(ideal ? [{ key: "e", name: "long run", csv: "long run percent", digits: 2 }] : [])], `shuffle-own-${word}-${n}`); if (n) table.set(d.heap.map((q, k) => ({ k, n: q, p: 100 * q / n, e: 100 * long[k] })).filter(q => q.n || ideal && q.e >= 0.005)); end.hidden = !ideal;
        heap.tell(n ? `${heap.told} ${Up(word1)}: ${percent(v, n)} percent.` : "No deals yet."); check();
    }
    act = one; real(); show(); done(); now = { busy: () => tokens.busy || p.busy, deck: d, heap };
}

let now = null;
const DO = { deal, many: many_, grow, own: mine_ };
let doing = DO[setup.do] ? setup.do : "deal";
function go(what) { doing = what; keep({ do: what === "deal" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[doing]();
Object.defineProperties(globalThis.lab ||= {}, Object.getOwnPropertyDescriptors({ controls, model: m, get word() { return word; }, get busy() { return now.busy(); }, get deck() { return now.deck; }, get decks() { return now.decks; }, get heap() { return now.heap; } }));      // so that a test, or a curious student, can play it from the console
