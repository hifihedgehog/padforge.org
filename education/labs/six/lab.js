/* The six lab: Left and Right agree on a number in public, a listener tries every number, somebody sits in between, and six
   digits show it. */

import { $, el, setup, keep, fmt, stat, choice, slider, toggle, button, tasks, top, say, readNumber } from "../lib/ui.js";
import { Readings } from "../lib/readings.js";
import { Chart } from "../lib/chart.js";
import { calm, colors, sharpCanvas } from "../lib/look.js";
import * as M from "./model.js";

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), whole = n => n.toLocaleString("en-US"); let leave = [];
top(null);

/* The parts every activity has. */
function build(what) {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const line = el("div", "word", stage); line.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["agree", "Agree"], ["listen", "Listen"], ["between", "Between"], ["digits", "Digits"]], what, go).root.querySelector("legend").className = "vh";
    return { body: el("div", "body", stage), steps: el("div", "", notes), table: el("div", "", notes), tell(text, kind = "") { line.className = "word " + kind; line.replaceChildren(tens(el("span"), text)); } };
}
/* On a phone the picture stands above the buttons. Whoever starts something there gets to see it. */
const narrow = () => innerWidth < 780, watch = () => { if (narrow()) stage.scrollIntoView({ block: "start", behavior: calm() ? "auto" : "smooth" }); };
const inside = (v, or) => { const n = Math.round(+v); return n >= M.FROM && n <= M.TO ? n : or; };
/* Words with a power of ten in them, such as 10^61 years: the small number stands above the line. */
const tens = (root, text) => { root.replaceChildren(...String(text).split(/(10\^\d+)/).map(t => { if (!t.startsWith("10^")) return document.createTextNode(t); const q = el("span", "nb", null, "10"); el("sup", "", q, t.slice(3)); return q; })); return root; };
/* A power with its small number above the line. */
const raised = (root, base, up) => { root.replaceChildren(String(base)); el("sup", "", root, String(up)); return root; };
/* A table with a side in each column. rows: [[key, name]]. Gives the cells by row and column. */
function sides(root, cls, columns, rows) {
    const t = el("table", "sides " + cls, root), h = el("tr", "", el("thead", "", t)), b = el("tbody", "", t), cells = {}; el("td", "", h);
    for (const [k, name] of columns) el("th", k, h, name).scope = "col";
    for (const [r, name] of rows) { const tr = el("tr", r, b); el("th", "", tr, name).scope = "row"; cells[r] = Object.fromEntries(columns.map(([k]) => [k, el("td", k, tr)])); }
    return cells;
}
/* A row of the table: 22 places with the power above and the number below. lit: the powers that are marked. */
function strip(root, base) {
    const d = el("div", "strip", root), name = el("p", "", d), box = el("div", "cells", d); box.setAttribute("role", "img");
    const spans = M.row(base).map((v, i) => { const s = el("span", "", box); el("i", "", s, String(i + 1)); const b = el("b", "", s, String(v)); return { s, b }; });
    return { root: d, set(base, text, lit = []) { name.textContent = text; d.classList.toggle("off", !base); M.row(base || 1).forEach((v, i) => { spans[i].b.textContent = base ? String(v) : "?"; spans[i].s.className = lit.includes(i + 1) ? "on" : ""; }); box.setAttribute("aria-label", base ? `Row ${base}: ${M.row(base).join(", ")}` : "Empty"); } };
}

/* ---- Agree: two secrets, two numbers aloud, one result ---- */

function agree() {
    const ui = build("agree"), did = new Set(); let a = inside(setup.a, 7), b = inside(setup.b, 13), sent = false, got = false;
    const c = sides(ui.body, "talk", [["left", "Left"], ["air", "Everybody hears"], ["right", "Right"]], [["secret", "Secret"], ["says", "Says"], ["works", "Works out"]]);
    const strips = el("div", "strips", ui.body), five = strip(strips, 5), l = strip(strips, 5), r = strip(strips, 5);

    const box = el("div", "panel two", hand), sa = slider(box, "Left\u2019s secret", { min: M.FROM, max: M.TO, step: 1, value: a, digits: 0 }, v => { a = v; anew(); }), sb = slider(box, "Right\u2019s secret", { min: M.FROM, max: M.TO, step: 1, value: b, digits: 0 }, v => { b = v; anew(); });
    const row = el("div", "row", box), go = button(row, "Send", () => { sent = true; if (a === 11 || b === 11) did.add("11"); did.add("sent"); show(); check(); watch(); if (!narrow()) guess.focus({ preventScroll: true }); }, "ember"); button(row, "New secrets", () => { const n = () => 2 + Math.floor(Math.random() * 20); do { a = n(); b = n(); } while (a === b); sa.set(a); sb.set(b); anew(); });
    const form = el("form", "panel ask", hand), label = el("label", "", form, "Both will get"), guess = el("input", "field", form), test = el("button", "", form, "Check"), note = el("p", "quiet", form); label.htmlFor = guess.id = "both"; Object.assign(guess, { type: "text", inputMode: "numeric", autocomplete: "off", maxLength: 2 }); test.type = "submit"; note.setAttribute("role", "status");
    form.addEventListener("submit", e => {
        e.preventDefault(); const v = readNumber(guess.value), q = M.deal(a, b); if (!sent) { note.textContent = "Press Send first."; return; } if (!Number.isFinite(v)) { note.textContent = "Type a number from 1 to 22."; return; }
        if (v !== q.left) { note.textContent = `Not ${v}. Left looks in row ${q.B}, place ${a}. Right looks in row ${q.A}, place ${b}.`; return; }
        note.textContent = `Right. Both get ${v}.`; got = true; did.add("right"); if (a !== 7 || b !== 13) did.add("own"); if (!table.rows.some(t => t.a === a && t.b === b)) table.add({ a, A: q.A, b, B: q.B, s: q.left }, true); show(); check();
    });
    const check = tasks(ui.steps, [
        { text: "Press Send. Which two numbers has everybody heard?", done: () => did.has("sent") },
        { text: "What will both get? Find it in the rows, then check it.", hint: "Each side takes the row of the number it heard, and the place of its own secret.", done: () => did.has("right") },
        { text: "Choose two other secrets and get it right again.", done: () => did.has("own") },
        { text: "Give one side the secret 11. How many results can there be?", hint: "Look at the row of the number it says.", done: () => did.has("11") },
        { text: "Why do both sides always get the same?" },
    ], { keep: true });
    const table = new Readings(ui.table, { title: "Agreed", file: "agreed", removable: false, empty: "Each number that you find gets a line here.", columns: [{ key: "a", name: "Left", csv: "Left's secret", digits: 0 }, { key: "A", name: "says", csv: "Left says", digits: 0 }, { key: "b", name: "Right", csv: "Right's secret", digits: 0 }, { key: "B", name: "says", csv: "Right says", digits: 0 }, { key: "s", name: "both get", digits: 0 }] });

    function anew() { sent = got = false; guess.value = ""; note.textContent = ""; show(); }
    function show() {
        keep({ a: a === 7 ? null : a, b: b === 13 ? null : b }); const q = M.deal(a, b), none = (d, t) => { d.replaceChildren(el("span", "quiet", null, t)); }; go.disabled = sent;
        c.secret.left.textContent = a; c.secret.right.textContent = b; none(c.secret.air, "nothing");
        if (sent) { c.says.left.replaceChildren(String(q.A), arrow(1)); c.says.right.replaceChildren(arrow(-1), String(q.B)); c.says.air.textContent = `${q.A} and ${q.B}`; } else { none(c.says.left, "?"); none(c.says.right, "?"); none(c.says.air, "nothing yet"); }
        for (const [k, base, up] of [["left", q.B, a], ["right", q.A, b]]) { const d = c.works[k]; if (!sent) none(d, "?"); else { raised(el("span", "sum"), base, up); d.replaceChildren(raised(el("span", "sum"), base, up), el("b", got ? "got" : "", null, got ? String(q.left) : "?")); } } none(c.works.air, sent ? "nothing more" : "");
        five.set(5, sent ? `The powers of 5. Left says number ${a} of them, Right says number ${b}.` : "The powers of 5, each as what is left after dividing by 23", sent ? [a, b] : []);
        l.set(sent ? q.B : 0, sent ? `Left heard ${q.B}: its powers` : "Left waits for a number", got ? [a] : []); r.set(sent ? q.A : 0, sent ? `Right heard ${q.A}: its powers` : "Right waits for a number", got ? [b] : []);
        const e = a === 11 || b === 11; ui.tell(!sent ? "Two secrets that nobody else knows. What may Left and Right say aloud?" : got ? `Both get ${q.left}. Nobody has said it aloud.` : e ? "Everybody heard 22. Its powers are only 22 and 1, so two guesses are enough." : `Everybody heard ${q.A} and ${q.B}. Which number will both get now?`, got ? "good" : e && sent ? "bad" : "");
    }
    show();
}
const arrow = way => { const s = el("i", way > 0 ? "to" : "to back"); s.setAttribute("aria-hidden", "true"); return s; };

/* ---- Listen: try every number, and see what more digits cost ---- */

function listen() {
    const ui = build("listen"), done = {}; let d = Math.min(77, Math.max(2, Math.round(+setup.n) || 2)), run = null, frame = 0, still = 0, rate = pace(); const did = new Set(); leave.push(() => { cancelAnimationFrame(frame); clearTimeout(still); });
    const known = el("div", "known", ui.body), sum = el("p", "", known), now = el("p", "tries", known);
    const LOG = v => Math.log10(v), chart = new Chart(el("div", "", ui.body), { x: { min: 0, max: 81, name: "Digits of the numbers", labels: [2, 10, 20, 30, 40, 50, 60, 77].map(v => [v, String(v)]) }, y: { min: -9, max: 74, labels: [[0, "a second"], [LOG(M.LIFE), "a life"], [LOG(M.UNIVERSE), "the universe"], ...[27.6, 37.6, 47.6, 57.6, 67.6].map(v => [v, ""])], name: "To try them all takes as long as" }, label: "" });

    const box = el("div", "panel two", hand), sd = slider(box, "Digits", { min: 2, max: 77, step: 1, value: d, digits: 0 }, v => { d = v; look(); }), row = el("div", "row tight sizes", box);
    for (const [n, t] of [[2, "2"], [4, "4"], [6, "6"], [8, "8"], [77, "77, PadForge\u2019s"]]) button(row, t, () => { sd.set(n); d = n; look(); }, "small"); const go = button(el("div", "row", box), "", () => { if (run) stop(); else { start(); watch(); } }, "ember");
    const stats = el("div", "stats two", hand), st = stat(stats, "Tries", { digits: 0, tone: "live" }), sw = stat(stats, "That took"), sa = stat(stats, "To try them all", { tone: "cold" }); el("p", "panel quiet key", hand, "The times are those of this computer and this page. A program made for it is faster, a slow computer slower.");
    const every = t => { sa.set(t); tens(sa.root.querySelector(".stat-value span"), t); };
    const check = tasks(ui.steps, [
        { text: "Find the secret behind 17 by trying. How many tries does it take?", done: () => did.has(2) },
        { text: "Do the same with 4, 6 and 8 digits. What do two more digits cost?", hint: "Compare the times to try them all.", done: () => [4, 6, 8].every(n => did.has(n)) },
        { text: "How few digits last longer than a life at this speed?", done: () => did.has("life") },
        { text: "Go to 77 digits and let this page try PadForge\u2019s numbers.", done: () => did.has(77) },
        { text: "A thousand computers help the listener. How many more digits make up for that?" },
    ], { keep: true });
    const table = new Readings(ui.table, { title: "Tried", file: "tries", removable: false, empty: "Each search gets a line here.", columns: [{ key: "n", name: "digits", digits: 0 }, { key: "t", name: "tries" }, { key: "s", name: "took" }, { key: "a", name: "all" }] });

    /* How many tries a second this page makes: whole searches until 15 milliseconds are over. */
    function pace(n = 6) { let tries = 0; const t0 = performance.now(); do { const q = M.search(M.begin(n), 1e6); tries += q.tries; } while (performance.now() - t0 < 15); return tries / (performance.now() - t0) * 1000; }
    const all = n => done[n] ? done[n].all : n === 77 && done.curve ? M.SPREAD / done.curve : 10 ** n / rate;
    function look() {
        stop(true); keep({ n: d === 2 ? null : d }); const s = M.SIZES[d]; go.disabled = !s && d !== 77; go.textContent = s || d === 77 ? "Try every number" : "Too many to try here"; st.set(null); sw.set(null); every(M.span(all(d))); now.textContent = ""; known.classList.toggle("far", d === 77);
        if (s) { raised(el("span"), 5, "?"); sum.replaceChildren(raised(el("b"), 5, "?"), ` divided by ${whole(s.p)} leaves `, el("b", "", null, whole(s.said))); }
        else if (d === 77) { sum.replaceChildren("On PadForge\u2019s curve the point 9, added to itself ? times, gives ", el("b", "", null, String(M.SAID))); }
        else sum.replaceChildren(raised(el("b"), 5, "?"), ` with numbers of ${d} digits`);
        ui.tell(s ? `Everybody knows the 5, the ${whole(s.p)} and the ${whole(s.said)}. Which power is it?` : d === 77 ? "PadForge\u2019s numbers have up to 77 digits. A listener may start with the first one." : `At this speed, all numbers with ${d} digits take ${M.span(all(d))}.`); draw();
        clearTimeout(still); still = setTimeout(() => { if (all(d) > M.LIFE && all(d - 1) <= M.LIFE) { did.add("life"); check(); } }, 700);
    }
    function draw() {
        const y = LOG(all(d)); chart.label = `Each digit more takes ten times as long. ${d} digits: ${M.span(all(d)).replace("^", " to the power of ")}.`;
        chart.layers = [...[0, LOG(M.LIFE), LOG(M.UNIVERSE)].map(v => ({ kind: "hline", y: v, color: "line", wide: 1.25, dash: [3, 5] })), { kind: "line", points: [[1, 1 - LOG(rate)], [81, 81 - LOG(rate)]], color: "cold", wide: 2.5 }, { kind: "dots", points: Object.keys(done).filter(k => k !== "curve").map(k => [+k, LOG(done[k].all)]), color: "cold", r: 4.5 }, { kind: "dots", points: [[d, y]], color: "ember", r: 7 }, ...(d < 27 ? [{ kind: "label", at: [d, y], text: M.span(all(d)), color: "text", align: "right", dx: d < 12 ? undefined : -12, dy: -8 }] : [])].map(q => q.kind === "label" && d < 12 ? { ...q, align: "left", dx: 14, dy: 2 } : q);
    }
    function stop(quiet) { cancelAnimationFrame(frame); if (run && !quiet) ended(run.at, run.ms); run = null; if (M.SIZES[d] || d === 77) go.textContent = "Try every number"; }
    function start() {
        const curve = d === 77; run = { at: curve ? M.beginCurve(M.SAID) : M.begin(d), ms: 0, shown: 0 }; go.textContent = "Stop"; ui.tell(curve ? "It tries one secret number after the other. Stop it when you have seen enough." : "It tries one power after the other.");
        if (d < 4 && !calm()) { slow(); return; } step();
    }
    /* With few numbers each try stays long enough to be read. */
    function slow() { let n = 0, t = 0; const tick = q => { if (q - t > (d === 2 ? 260 : 20)) { t = q; n += 1; run.at = M.search(run.at, 1); tried(); if (run.at.found) { finish(); return; } } frame = requestAnimationFrame(tick); }; frame = requestAnimationFrame(tick); }
    function step() {
        const curve = d === 77, t0 = performance.now(); do run.at = curve ? M.searchCurve(run.at, 200) : M.search(run.at, 4e5); while (!run.at.found && performance.now() - t0 < 13); run.ms += performance.now() - t0;
        if (performance.now() - run.shown > 100 || run.at.found) { run.shown = performance.now(); tried(); if (curve) { done.curve = run.at.tries / run.ms * 1000; if (run.ms > 700) { did.add(77); check(); } sw.set(M.span(run.ms / 1000)); every(M.span(all(77))); draw(); } }
        if (run.at.found) { finish(); return; } frame = requestAnimationFrame(step);
    }
    function tried() { const q = run.at; st.set(whole(q.tries)); if (d === 77) tens(now, `${whole(q.tries)} tries, and about 10^${Math.round(Math.log10(M.SPREAD))} to go`); else { now.replaceChildren(`${whole(q.tries)} tries: `, raised(el("b"), 5, whole(q.tries)), " leaves ", el("b", q.found ? "hit" : "", null, whole(q.v))); } }
    function finish() { const r = d > 7 ? run.at.tries / run.ms * 1000 : pace(d); if (d > 5) rate = r; ended(run.at, run.at.tries / r * 1000, r); run = null; go.textContent = "Try every number"; }
    function ended(at, ms, r) {
        if (d === 77) { tried(); done.curve = at.tries / ms * 1000; ui.tell(`${whole(at.tries)} tries in ${M.span(ms / 1000)}. To try them all takes ${M.span(all(77))}.`); }
        else if (!at.found) { ui.tell(`Stopped after ${whole(at.tries)} tries.`); return; }
        else { done[d] = { all: (at.p - 1) / r }; did.add(d); ui.tell(`Found: the secret is ${whole(at.tries)}. That took ${M.span(ms / 1000)}.`, "good"); }
        sw.set(M.span(ms / 1000)); every(M.span(all(d))); table.add({ n: d, t: at.tries < 1e6 ? whole(at.tries) : M.many(at.tries), s: M.span(ms / 1000), a: M.span(all(d)) }, true); const last = ui.table.querySelector("tbody tr:last-child td:last-child"); tens(last, last.textContent); draw(); check();
    }
    look();
}

/* ---- Between: every number and every message goes through you ---- */

function between() {
    const ui = build("between"), did = new Set(); let m = inside(setup.m, 6), own = { left: setup.left === "own", right: setup.right === "own" }, text = "PRESS B", told = false; const a = 7, b = 13, says = "PRESS A";
    const c = sides(ui.body, "deal", [["left", "Left"], ["you", "You"], ["right", "Right"]], [["secret", "Secret"], ["one", "Left\u2019s number"], ["two", "Right\u2019s number"], ["shares", "Shared"], ["note", "Message"], ["aloud", "They compare"]]);

    const box = el("div", "panel two", hand); slider(box, "Your secret", { min: M.FROM, max: M.TO, step: 1, value: m, digits: 0 }, v => { m = v; anew(); });
    const pick = {}; for (const [k, name] of [["right", "Right gets"], ["left", "Left gets"]]) { pick[k] = el("div", "", box); }
    const form = el("form", "panel ask", hand), label = el("label", "", form, "You write to Right"), field = el("input", "field wide", form); label.htmlFor = field.id = "read"; Object.assign(field, { type: "text", value: text, maxLength: 12, spellcheck: false, autocomplete: "off" }); const hint = el("p", "quiet", form); field.setAttribute("aria-describedby", hint.id = "read-is"); form.addEventListener("submit", e => e.preventDefault());
    field.addEventListener("input", () => { text = field.value.toUpperCase().replace(/[^A-Z0-9 ]/g, ""); if (own.right && text.trim() && text !== "PRESS A") did.add("text"); show(); check(); });
    const go = button(el("div", "row", hand), "Let them compare", () => { told = true; const q = M.between(a, b, m, own.left, own.right), n = q.toLeft !== b2(q) || q.toRight !== q.A; if (!own.left && !own.right) did.add("passed"); if (own.left && own.right) did.add("caught"); table.add({ r: q.toRight, l: q.toLeft, y: q.mineLeft === null ? "no" : "yes", n: n ? "yes" : "no" }, true); show(); check(); watch(); }, "ember");
    const check = tasks(ui.steps, [
        { text: "Pass both numbers on and let them compare. What have you learned?", done: () => did.has("passed") },
        { text: "Send both sides your own number. What do you share with each?", done: () => did.has("own") },
        { text: "Change what Right reads. Would Right notice?", done: () => did.has("text") },
        { text: "Let them compare again. What gives you away?", done: () => did.has("caught") },
        { text: "Why do they never compare the shared number itself?" },
    ], { keep: true });
    const table = new Readings(ui.table, { title: "Compared", file: "between", removable: false, empty: "Each time they compare, a line comes here.", columns: [{ key: "r", name: "Right got", digits: 0 }, { key: "l", name: "Left got", digits: 0 }, { key: "y", name: "you read it" }, { key: "n", name: "noticed" }] });
    const b2 = q => q.B;

    function choices() { const M1 = M.power(M.G, m); for (const [k, name, theirs] of [["right", "Right gets", "Left\u2019s 17"], ["left", "Left gets", "Right\u2019s 21"]]) { pick[k].replaceChildren(); choice(pick[k], name, [["pass", theirs], ["own", `your ${M1}`]], own[k] ? "own" : "pass", v => { own[k] = v === "own"; anew(true); }); } }
    function anew(kept) { told = false; if (own.left && own.right) did.add("own"); if (!kept) choices(); show(); check(); }
    function show() {
        keep({ m: m === 6 ? null : m, left: own.left ? "own" : null, right: own.right ? "own" : null }); const q = M.between(a, b, m, own.left, own.right), t = M.carry(q, says, text.trim() || " "), quiet = s => el("span", "quiet", null, s), num = (v, k = "") => el("b", k, null, String(v)), lines = (d, ...l) => { d.replaceChildren(...l.map(x => { const p = el("div"); p.append(...[x].flat()); return p; })); };
        c.secret.left.replaceChildren(num(a)); c.secret.you.replaceChildren(num(m)); c.secret.right.replaceChildren(num(b));
        lines(c.one.left, [quiet("says "), num(q.A)]); lines(c.one.you, own.right ? [quiet("keeps 17, sends "), num(q.M, "mine")] : [quiet("passes on "), num(q.A)]); lines(c.one.right, [quiet("hears "), num(q.toRight, own.right ? "mine" : "")]);
        lines(c.two.right, [quiet("says "), num(q.B)]); lines(c.two.you, own.left ? [quiet("keeps 21, sends "), num(q.M, "mine")] : [quiet("passes on "), num(q.B)]); lines(c.two.left, [quiet("hears "), num(q.toLeft, own.left ? "mine" : "")]);
        c.shares.left.replaceChildren(num(q.left)); c.shares.right.replaceChildren(num(q.right)); const mine = [q.mineLeft === null ? null : [num(q.mineLeft), quiet(" with Left")], q.mineRight === null ? null : [num(q.mineRight), quiet(" with Right")]].filter(Boolean); if (mine.length) lines(c.shares.you, ...mine); else c.shares.you.replaceChildren(quiet("none"));
        const code = s => el("code", "", null, s); lines(c.note.left, [quiet("writes "), num(says)], [quiet("sends "), code(t.sent)]); lines(c.note.you, t.read === null ? [quiet("can\u2019t read it")] : [quiet("reads "), num(t.read)], [quiet("sends "), code(t.on)]); lines(c.note.right, [quiet("gets "), code(t.on)], [quiet("reads "), num(t.got, t.got !== says ? "mine" : "")]);
        const row = c.aloud.left.parentNode; row.classList.toggle("off", !told); const bad = { left: q.toLeft !== q.B, right: q.toRight !== q.A };
        for (const [k, s, h] of [["left", q.A, q.toLeft], ["right", q.B, q.toRight]]) lines(c.aloud[k], told ? [quiet("\u201cI said "), num(s), quiet(".")] : [quiet("not yet")], ...(told ? [[quiet("I heard "), num(h, bad[k] ? "mine" : ""), quiet(".\u201d")]] : [])); c.aloud.you.replaceChildren(...(told ? [quiet(bad.left || bad.right ? "is noticed" : "stays unseen")] : []));
        hint.textContent = own.right ? "Letters move on by the number you share with Right." : "You share no number with Right, so you can\u2019t write to Right."; field.disabled = !own.right;
        ui.tell(told ? bad.left || bad.right ? `${bad.left ? `Left heard ${q.toLeft}, and Right never said it.` : `Right heard ${q.toRight}, and Left never said it.`} They notice you.` : "All numbers fit. Nobody notices you, but you have learned nothing." : own.left && own.right ? "You share a number with each side, and each side takes you for the other." : own.left ? "You can read Left, but you can\u2019t write to Right. Right reads nonsense." : own.right ? "You can write to Right, but you can\u2019t read what Left sends." : "Everything goes through you. Pass it on, or send your own number in its place.", told && !(bad.left || bad.right) ? "good" : told ? "bad" : "");
    }
    choices(); if (own.left && own.right) did.add("own"); show(); check();
}

/* ---- Digits: how many tries until both screens show the same, and what an envelope changes ---- */

function digits() {
    const ui = build("digits"), did = new Set(), dots = [], count = {}; let word = (setup.code || "elephant").slice(0, 16), d = Math.min(6, Math.max(1, Math.round(+setup.d) || 1)), closed = setup.envelope === "1", f = null, frame = 0, busy = false, sealed = null, total = [0, 0], last = null; leave.push(() => cancelAnimationFrame(frame));
    const screens = el("div", "screens", ui.body), face = {}; for (const [k, name] of [["left", "Left\u2019s screen"], ["you", ""], ["right", "Right\u2019s screen"]]) { const b = el("div", k, screens); if (k === "you") { face.count = el("b", "", b); face.name = el("span", "", b); continue; } el("p", "", b, name); face[k] = el("div", "digits", b); }
    const under = el("div", "under", ui.body), chart = new Chart(el("div", "", under), { x: { min: .6, max: 6.5, name: "Digits that count", labels: [1, 2, 3, 4, 5, 6].map(v => [v, String(v)]) }, y: { min: 0, max: 7, labels: [[0, "1"], [2, "100"], [4, "10,000"], [6, "1,000,000"]], name: "Tries until they match" }, label: "" }), field = el("div", "squares", under), paint = sharpCanvas(field, squares); field.setAttribute("role", "img");

    const box = el("div", "panel two", hand); slider(box, "Digits that count", { min: 1, max: 6, step: 1, value: d, digits: 0 }, v => { d = v; anew(); }); const sw = toggle(box, "Envelopes first", closed, v => { closed = v; anew(); }); const go = button(el("div", "row", box), "", () => { if (busy) { stop(); return; } if (closed) thousand(); else fit(); watch(); }, "ember");
    const stats = el("div", "stats two", hand), s1 = stat(stats, "Tries", { digits: 0, tone: "live" }), s2 = stat(stats, "Time");
    const teams = el("form", "panel teams", hand), tl = el("label", "", teams, "Word"), tf = el("input", "field", teams), tb = el("button", "", teams, "Start over"); tl.htmlFor = tf.id = "word"; Object.assign(tf, { type: "text", value: word, maxLength: 16, spellcheck: false, autocomplete: "off" }); tb.type = "submit"; tf.setAttribute("aria-describedby", "word-is"); el("p", "quiet", teams, "The same word gives everybody the same pairings.").id = "word-is";
    teams.addEventListener("submit", e => { e.preventDefault(); word = tf.value.trim() || "elephant"; tf.value = word; keep({ code: word === "elephant" ? null : word }); for (const k of Object.keys(count)) delete count[k]; dots.length = 0; total = [0, 0]; sealed = null; stream = null; table.set([]); anew(); });
    const check = tasks(ui.steps, [
        { text: "One digit counts. Try until it matches. How many tries was it?", done: () => did.has("1") },
        { text: "Let all six digits count. How many tries now, and how long?", done: () => did.has("6") },
        { text: "Envelopes first, and one digit. How many of 1,000 pairings get through?", done: () => did.has("e1") },
        { text: "The same with all six digits.", done: () => did.has("e6") },
        { text: "What does the envelope take away from the one in between?" },
    ], { keep: true });
    const table = new Readings(ui.table, { title: "Your runs", file: "digits", removable: false, empty: "Each run gets a line here.", columns: [{ key: "d", name: "digits", digits: 0 }, { key: "e", name: "envelope" }, { key: "t", name: "result" }] });

    let stream = null, each = 0;
    const nums = () => { const k = count[d] || 0; return new M.Fitting(M.numbersOf(word, `${d} ${k}`), d, word === "elephant" && d === 6 && k === 0 ? M.pictured() : undefined); };
    /* Six digits on a screen. The ones that count are bright, and those that fit glow. */
    function put(root, n, other) { const s = n === null ? "\u2013".repeat(6) : M.six(n), o = other === null || other === undefined ? null : M.six(other); root.replaceChildren(); [...s].forEach((c, i) => el("span", (i < 6 - d ? "dim" : "") + (o && busy !== true && M.same(n, other, d) && i >= 6 - d ? " fit" : ""), root, c)); root.setAttribute("aria-label", n === null ? "nothing yet" : [...s].join(" ")); root.setAttribute("role", "img"); }
    function anew() {
        cancelAnimationFrame(frame); busy = false; keep({ d: d === 1 ? null : d, envelope: closed || null }); last = null; if (!closed) f = nums(); go.textContent = closed ? "1,000 pairings" : "Try until they match"; s1.root.firstChild.textContent = closed ? "Pairings" : "Tries"; s2.root.firstChild.textContent = closed ? "Got through" : "Time"; s1.set(closed && sealed ? total[0] : null); s2.set(closed && sealed ? String(total[1]) : null);
        chart.root.hidden = closed; field.hidden = !closed; if (closed) { sealed = null; total = [0, 0]; s1.set(null); s2.set(null); put(face.left, null); put(face.right, null); face.count.textContent = ""; face.name.textContent = "one guess for each pairing"; } else { put(face.left, null); put(face.right, f.right); face.count.textContent = ""; face.name.textContent = "you choose the answer"; }
        ui.tell(closed ? "Now everybody has to choose before seeing the other\u2019s number. That leaves one guess." : `Right\u2019s screen shows ${M.six(f.right)}. You still owe Left an answer. Find one that shows Left ${d === 6 ? "the same" : d === 1 ? "the same last digit" : `the same last ${d} digits`}.`); draw(); paint();
    }
    const often = n => d === 1 ? "the last digit is" : d === 6 ? "all six digits are" : `the last ${d} digits are`;
    function draw() { chart.label = `On average it takes 10 tries for one digit, and ten times as many for each digit more. ${dots.length} runs of your own.`; chart.layers = [{ kind: "line", points: [[1, 1], [6, 6]], color: "cold", dash: true, wide: 2.5 }, { kind: "label", at: [3.5, 3.5], text: "on average", color: "cold", align: "left", dx: 14, dy: 22 }, { kind: "dots", points: dots.map(([n, t]) => [n, Math.log10(t)]), color: "ember", r: 6 }]; }

    /* The time of one try, measured once with 20,000 of them. */
    function measure() { if (each) return each; const q = new M.Fitting(M.numbersOf("measure"), 6, -1); q.d = 1e9; q.step(4000); const t0 = performance.now(), n = q.tries; q.step(16000); each = Math.max(1e-5, (performance.now() - t0) / (q.tries - n)); return each; }
    function stop() { cancelAnimationFrame(frame); busy = false; go.textContent = closed ? "1,000 pairings" : "Try until they match"; ui.tell(`Stopped after ${whole(f.tries)} tries.`); }
    function fit() {
        if (f.found) f = nums(); const few = d < 3 && !calm(), ms = measure(); busy = true; go.textContent = "Stop"; let shown = 0; put(face.right, f.right); ui.tell(`One number after the other goes into the answer, until ${often()} the same.`);
        const tick = t => {
            if (few && d === 1) { if (t - shown > 130) { shown = t; f.step(1); view(); } } else { const t0 = performance.now(); do f.step(few ? 3 : 2000); while (!few && !f.found && performance.now() - t0 < 13); if (t - shown > 110 || f.found) { shown = t; view(); } }
            if (!f.found) { frame = requestAnimationFrame(tick); return; }
            busy = false; go.textContent = "Another pairing"; count[d] = (count[d] || 0) + 1; dots.push([d, f.tries]); view(); s2.set(M.span(f.tries * ms / 1000)); did.add(String(d)); table.add({ d, e: "no", t: `${whole(f.tries)} tr${f.tries === 1 ? "y" : "ies"}` }, true); draw(); const w = `After ${whole(f.tries)} tr${f.tries === 1 ? "y" : "ies"} ${often()} the same.`; ui.tell(w + (d === 6 ? " Left and Right see nothing wrong." : ""), "bad"); say(w); check();
        };
        const view = () => { put(face.left, f.now, f.right); put(face.right, f.right, f.now); s1.set(whole(f.tries)); face.count.textContent = whole(f.tries); face.name.textContent = f.tries === 1 ? "try" : "tries"; };
        s2.set(null); tick(performance.now() + 1e4);
    }
    /* A thousand pairings by PadForge's rules, each with fresh numbers. */
    function thousand() {
        stream ||= M.numbersOf(word, "sealed"); sealed = Array.from({ length: 1000 }, () => M.sealed(stream)); const hit = sealed.filter(p => M.same(p.left, p.right, d)), p = hit[0] || sealed.at(-1); total = [total[0] + 1000, total[1] + hit.length]; did.add("e" + d);
        put(face.left, p.left, p.right); put(face.right, p.right, p.left); face.count.textContent = ""; face.name.textContent = hit.length ? "one that got through" : "the last pairing"; s1.set(whole(total[0])); s2.set(String(total[1])); table.add({ d, e: "yes", t: `${hit.length} of 1,000` }, true);
        const w = `${hit.length || "None"} of 1,000 got through.`; ui.tell(`${w} On average it is 1 in ${whole(10 ** d)}.`, hit.length ? "bad" : "good"); field.setAttribute("aria-label", `A square for each of 1,000 pairings. ${hit.length} are lit.`); say(w); go.textContent = "1,000 more"; paint(); check();
    }
    function squares(g, w, h) {
        const c = colors(), wide = w > 560, nx = wide ? 50 : 25, ny = 1000 / nx, k = Math.min((w - 8) / nx, (h - 8) / ny), x0 = (w - k * nx) / 2, y0 = (h - k * ny) / 2;
        for (let i = 0; i < 1000; i++) { const hit = sealed && M.same(sealed[i].left, sealed[i].right, d); g.fillStyle = hit ? c.ember : c.line; g.globalAlpha = hit ? 1 : sealed ? .8 : .45; g.beginPath(); g.roundRect(x0 + i % nx * k + 1, y0 + Math.floor(i / nx) * k + 1, k - 2, k - 2, 2); g.fill(); } g.globalAlpha = 1;
    }
    field.setAttribute("aria-label", "A square for each of 1,000 pairings"); anew();
}

const DO = { agree, listen, between, digits };
function go(what) { if (!DO[what]) what = "agree"; keep({ do: what === "agree" ? null : what }); DO[what](); }
go(setup.do);
globalThis.lab = { M };
