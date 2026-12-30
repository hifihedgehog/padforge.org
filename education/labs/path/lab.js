/* The path lab: from a name to a page. Three things to do with it: follow an address step by step, find the step that broke
   with as few tests as possible, and work out how long a code holds out against somebody who guesses. */

import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, tasks, top, say, fmt } from "../lib/ui.js";
import { calm } from "../lib/look.js";
import * as M from "./model.js";
import { street } from "./art.js";

top(null);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), whole = n => n.toLocaleString("en-US"), many = (n, one) => `${whole(n)} ${n === 1 ? one : one === "try" ? "tries" : one + "s"}`;
let leave = [];

/* The parts every activity has. */
function build(what) {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage); word.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["follow", "Follow"], ["find", "Find the break"], ["guess", "Guess the code"]], what, go).root.querySelector("legend").className = "vh";
    return { body: el("div", "body", stage), steps: el("div", "", notes), table: el("div", "", notes),
        tell(text, kind = "", more) { word.className = "word " + kind; word.replaceChildren(); el("span", "", word, text); if (more) more(word); } };
}

/* ---- Follow: one address, step by step ---- */

const EXAMPLES = ["hello1.local", "hello1.local:8088", "10.42.0.47", "10.42.0.47:9000", "hello2.local:8088", "printer.local", "hello9.local", "https://hello1.local"];

function follow() {
    const ui = build("follow"), seen = new Set(), did = new Set(); let trips = [], i = 0, k = 0, timer = 0, text = "", open = setup.signed === "1", flow = setup.run === "1"; leave.push(() => clearTimeout(timer));
    const bar = el("form", "url", ui.body), label = el("label", "", bar, "Address"), field = el("input", "", bar), start = el("button", "ember", bar, "Go"); label.htmlFor = field.id = "url";
    Object.assign(field, { type: "text", value: setup.url || "hello1.local", spellcheck: false, autocomplete: "off", inputMode: "url", maxLength: 60 }); field.setAttribute("autocapitalize", "off"); start.type = "submit";
    const show = street(el("div", "street", ui.body));

    const stats = el("div", "stats way", hand), sa = stat(stats, "Address", { tone: "cold" }), sp = stat(stats, "Port", { tone: "cold" }), sr = stat(stats, "Answer", { tone: "live" });
    const tries = el("div", "panel", hand), shelf = el("div", "examples", tries); el("h2", "vh", tries, "Addresses to try"); for (const t of EXAMPLES) button(shelf, t, () => { field.value = t; begin(); }, "small");
    const how = el("div", "panel switches", hand); toggle(how, "I have the access code", open, v => { open = v; keep({ signed: v }); rest(); }); toggle(how, "Run without stops", flow, v => { flow = v; keep({ run: v }); if (v && busy()) next(); });

    const check = tasks(ui.steps, [
        { text: "Go to hello1.local, one step at a time. Who answers?", done: () => did.has("name") },
        { text: "Go to 10.42.0.47. Which step is left out?", done: () => did.has("address") },
        { text: "Find a port where nobody waits.", done: () => did.has("refused") },
        { text: "Two machines have a port 8088. How does the PC keep them apart?", done: () => did.has("one") && did.has("two") },
        { text: "What will https://hello1.local answer? Say it before you press Go.", done: () => did.has("https") },
    ]);
    const table = new Readings(ui.table, { title: "Where it ended", file: "where-it-ended", removable: false, empty: "Each address you follow gets a line here.", columns: [{ key: "u", name: "typed" }, { key: "p", name: "port" }, { key: "r", name: "answer" }, { key: "s", name: "s", csv: "seconds" }] });

    const busy = () => trips.length && (i < trips.length - 1 || k < trips[i].steps.length);
    const word = () => { start.textContent = busy() ? "Next step" : "Go"; };
    function rest() { clearTimeout(timer); trips = []; i = k = 0; text = ""; for (const q of [sa, sp, sr]) q.set(null); show({ seen }); ui.tell("Type a name or an address, and follow it one step at a time."); word(); }
    function begin() {
        clearTimeout(timer); text = field.value.trim(); keep({ url: text === "hello1.local" ? null : text }); trips = M.way(text, { open }); i = k = 0; for (const q of [sa, sp, sr]) q.set(null);
        if (trips[0].error) { ui.tell(trips[0].error, "bad"); trips = []; show({ seen }); word(); return; }
        next();
    }
    function next() {
        clearTimeout(timer); if (!busy()) return; if (k === trips[i].steps.length) { i++; k = 0; } k++;
        const t = trips[i], s = t.steps[k - 1], end = !busy(); if (s.at === "name" && s.who) seen.add(s.who);
        show({ step: s, part: k, trip: t, seen: new Set(seen), done: end });
        if (t.address) sa.set(t.address); if (s.at === "port" || s.at === "program") sp.set(String(t.port)); if (s.at === "program" || end) sr.set(M.answer(t));
        ui.tell(s.say, s.ok ? end ? "good" : "" : s.at === "program" ? "" : "bad");
        if (end) {
            const f = trips[0], a = trips.map(M.answer); table.add({ u: f.isAddress || f.scheme === "https" || f.given ? text.replace(/^http:\/\//, "") : f.host, p: trips.map(q => q.steps.some(x => x.at === "port") ? q.port : "\u2013").join(", "), r: a.join(", "), s: fmt(trips.reduce((x, q) => x + q.secs, 0), 1) });
            if (f.host === "hello1.local" && f.scheme === "http") did.add("name"); if (f.isAddress && f.machine) did.add("address"); if (a.at(-1) === "refused") did.add("refused"); const l = trips.at(-1); if (l.port === 8088 && l.machine) did.add(l.machine.name === "hello1" ? "one" : l.machine.name === "hello2" ? "two" : ""); if (f.scheme === "https" && f.host === "hello1.local") did.add("https"); check();
        }
        word(); if (flow && !end) timer = setTimeout(next, 1700);
    }
    bar.addEventListener("submit", e => { e.preventDefault(); if (busy() && field.value.trim() === text) next(); else begin(); }); field.addEventListener("input", () => { if (field.value.trim() !== text) start.textContent = "Go"; else word(); });
    rest(); if (setup.url && flow) begin();
}

/* ---- Find the break: which of five places is it? ---- */

function find() {
    const ui = build("find"); let word = (setup.code || "fern").slice(0, 16), rounds = [], n = 0, tests = [], misses = 0, solved = false, timer = 0, waited = 0; const log = []; leave.push(() => clearInterval(timer));
    const chain = el("ol", "links", ui.body), spots = {};
    for (const p of M.PLACES) { const li = el("li", "", chain), b = button(li, "", () => judge(p.id)); el("b", "", b, p.name); el("span", "", b, { name: "who has it?", machine: "is it on?", guard: "is 8088 let in?", program: "does it run?", code: "do you have it?" }[p.id]); spots[p.id] = b; }
    const term = el("div", "term", ui.body), out = el("div", "lines", term); out.tabIndex = 0; out.setAttribute("role", "log"); out.setAttribute("aria-label", "What the PC prints");

    const stats = el("div", "stats", hand), st = stat(stats, "Round"), sn = stat(stats, "Tests"), sw = stat(stats, "Waited", { digits: 0, unit: "s", tone: "live" });
    const box = el("div", "panel tests", hand); el("h2", "", box, "Run a test"); const run = Object.fromEntries(M.TESTS.map(t => { const b = button(box, "", () => test(t.id)); el("b", "", b, t.name); el("code", "", b, t.command); return [t.id, b]; }));
    const teams = el("form", "panel teams", hand), tl = el("label", "", teams, "Word"), tf = el("input", "field", teams), tb = el("button", "", teams, "Start over"); tl.htmlFor = tf.id = "word"; Object.assign(tf, { type: "text", value: word, maxLength: 16, spellcheck: false, autocomplete: "off" }); tb.type = "submit"; tf.setAttribute("aria-describedby", "word-is"); el("p", "quiet", teams, "The same word hides the same six breaks.").id = "word-is";
    teams.addEventListener("submit", e => { e.preventDefault(); word = tf.value.trim() || "fern"; tf.value = word; keep({ code: word === "fern" ? null : word }); fresh(); });

    const lost = p => p === "name" || p === "machine", total = key => log.reduce((a, q) => a + q[key], 0); let check, table;
    function fresh() {
        rounds = M.breaks(word); n = 0; log.length = 0; const goal = rounds.reduce((a, p) => a + (lost(p) ? 2 : 1), 1);
        ui.steps.replaceChildren(); ui.table.replaceChildren();
        check = tasks(ui.steps, [
            { text: "Run tests until you know the broken step. Then press it.", done: () => log.length > 0 },
            { text: "Name a step after a single test.", done: () => log.some(q => q.tests === 1 && !q.misses) },
            { text: "Which test tells the most? Begin three rounds with it.", done: () => log.length > 2 && new Set(log.slice(-3).map(q => q.first)).size === 1 },
            { text: `Finish six rounds with ${goal} tests or fewer and no wrong step.`, done: () => log.length === 6 && total("tests") <= goal && !total("misses") },
        ]);
        table = new Readings(ui.table, { title: "Your rounds", file: "rounds", removable: false, empty: "Each round gets a line here.", columns: [{ key: "n", name: "round", digits: 0 }, { key: "f", name: "first", csv: "first test" }, { key: "t", name: "tests", digits: 0 }, { key: "s", name: "waited" }, { key: "p", name: "step" }] });
        round();
    }
    function round() {
        clearInterval(timer); timer = 0; tests = []; misses = 0; solved = false; waited = 0; out.replaceChildren(); el("div", "faint", out, "Nothing tested yet."); for (const b of Object.values(spots)) { b.className = ""; b.removeAttribute("aria-label"); }
        st.set(`${n + 1} of 6`); sn.set("0"); sw.set(0); ui.tell("http://hello1.local:8088 doesn’t open. Which step is it?");
    }
    /* A test runs, the seconds count up to the real wait, and the lines appear. The wait itself is shorter here. */
    function test(id) {
        if (timer || solved) return; const r = M.result(id, rounds[n]), at = waited, t0 = performance.now(), real = r.secs < 1 ? 160 : r.secs < 10 ? 700 : 2000;
        if (!tests.length) out.replaceChildren(); tests.push(id); sn.set(String(tests.length)); el("div", "typed", out, "> " + M.TESTS.find(t => t.id === id).command); const dots = el("div", "faint", out, "\u2026"); out.scrollTop = 1e6; box.classList.add("busy");
        timer = setInterval(() => {
            const k = Math.min(1, (performance.now() - t0) / real); sw.set(at + r.secs * k); if (k < 1) return;
            clearInterval(timer); timer = 0; waited = at + r.secs; dots.remove(); for (const l of r.lines) el("div", r.kind === "6" || r.kind === "7" || r.kind === "28" || r.kind === "nohost" || r.kind === "unreachable" ? "bad" : "good", out, l); el("div", "faint", out, r.secs < 1 ? "at once" : `after ${r.secs} seconds`); out.scrollTop = 1e6; box.classList.remove("busy");
        }, 50);
    }
    function judge(id) {
        if (timer || solved) return; if (!tests.length) { ui.tell("Run a test first. A blind pick is right once in five times."); return; }
        const place = rounds[n];
        if (id !== place) { misses++; spots[id].className = "no"; ui.tell(M.against(tests, place, id) || "It fits what you saw, but it is something else. Run one more test.", "bad"); return; }
        solved = true; spots[id].className = "yes"; const few = M.fewest(place), p = M.PLACES.find(q => q.id === id); log.push({ first: tests[0], tests: tests.length, misses, secs: waited });
        table.add({ n: n + 1, f: { pn: "name", pa: "address", c80: "80", c88: "8088" }[tests[0]], t: tests.length, s: `${fmt(waited, 0)} s`, p: p.name.toLowerCase() + (misses ? `, ${misses} wrong` : "") });
        const end = n === 5; ui.tell(end ? `${p.is} All six are done: ${many(total("tests"), "test")} and ${fmt(total("secs"), 0)} seconds of waiting.` : `${p.is} You needed ${many(tests.length, "test")}.${tests.length > few && !end ? ` ${few === 1 ? "One" : "Two"} can be enough.` : ""}`, "good", w => { const b = button(w, end ? "Again" : "Next round", () => { if (end) fresh(); else { n++; round(); } run.c88.focus({ preventScroll: true }); }, "ember"); b.focus({ preventScroll: true }); });
        check();
    }
    fresh();
}

/* ---- Guess the code: how long do all codes last? ---- */

function guess() {
    const ui = build("guess"), did = new Set(), held = new Set(); let d = Math.min(12, Math.max(1, Math.round(+setup.digits) || 3)), rate = Math.min(60000, Math.max(1, Math.round(+setup.rate) || 20)), t0 = performance.now(), shown = -1;
    const wheels = el("div", "wheels", ui.body), tried = el("p", "tried", ui.body), scale = el("div", "ladder", ui.body), low = 0, high = 10.2, put = min => `${Math.max(0, Math.min(1, (Math.log10(Math.max(min, 1e-9)) - low) / (high - low))) * 100}%`; wheels.setAttribute("aria-hidden", "true"); tried.setAttribute("aria-hidden", "true");
    for (const [name, min] of M.MARKS) { const m = el("div", "mark", scale); m.style.setProperty("--at", put(min)); el("span", "", m, name); el("i", "", m); }
    const now = el("div", "mark now", scale), says = el("b", "", now); el("i", "", now);

    const stats = el("div", "stats two", hand), sc = stat(stats, "Codes", { digits: 0, tone: "cold" }), sm = stat(stats, "All of them take", { tone: "live" });
    const box = el("div", "panel limits", hand), sd = slider(box, "Digits", { min: 1, max: 12, step: 1, value: d, digits: 0 }, v => { d = v; draw(); }), sr = slider(box, "Tries a minute", { min: 1, max: 60000, step: 1, value: rate, digits: 0, log: true }, v => { rate = v; draw(); });
    const row = el("div", "row tight", box); button(el("div", "row tight", hand), "Write it down", () => { table.add({ d, r: whole(rate), t: M.span(M.minutes(d, rate)).text }); }, "ember"); button(row, "As PadForge does it", () => { sd.set(8); sr.set(20); d = 8; rate = 20; draw(); }, "small"); button(row, "No limit", () => { sr.set(60000); rate = 60000; draw(); }, "small");

    const check = tasks(ui.steps, [
        { text: "Set four digits and 20 tries a minute. How long do all codes last?", done: () => did.has("4") },
        { text: "Add a digit. How many times longer does it take now?", done: () => did.has("next") },
        { text: "At 20 tries a minute, how few digits last longer than a year?", done: () => did.has("year") },
        { text: "Take the limit away. What is left of eight digits?", done: () => did.has("free") },
        { text: "Which helps more: one digit more, or half as many tries? Say why." },
    ]);
    const table = new Readings(ui.table, { title: "Written down", file: "codes", empty: "Press Write it down to keep a line.", columns: [{ key: "d", name: "digits", digits: 0 }, { key: "r", name: "tries a minute" }, { key: "t", name: "all codes take" }] });

    function draw() {
        keep({ digits: d === 3 ? null : d, rate: rate === 20 ? null : rate }); const min = M.minutes(d, rate), t = M.span(min).text; sc.set(whole(M.codes(d))); sm.set(t);
        ui.tell(`${whole(M.codes(d))} codes at ${many(rate, "try")} a minute last ${t}. On average, half of that is enough.`);
        now.style.setProperty("--at", put(min)); says.textContent = t; now.classList.toggle("high", Math.log10(min) > high - .6); t0 = performance.now(); shown = -1; tick(true);
        if (rate === 20 && d === 4) did.add("4"); if (held.has(`${d - 1} ${rate}`) || held.has(`${d + 1} ${rate}`)) did.add("next"); held.add(`${d} ${rate}`); if (rate === 20 && d === 8) did.add("year"); if (rate >= 60000 && d === 8) did.add("free"); check();
    }
    /* The guesser at work, at the real speed. */
    function tick(force) {
        const n = calm() ? 0 : Math.min(M.codes(d) - 1, Math.floor((performance.now() - t0) / 60000 * rate)); if (n === shown && !force) return; shown = n;
        const s = String(n).padStart(d, "0"); if (wheels.children.length !== d) { wheels.replaceChildren(); for (let i = 0; i < d; i++) el("span", "", wheels); wheels.style.setProperty("--n", d); }
        for (let i = 0; i < d; i++) if (wheels.children[i].textContent !== s[i]) wheels.children[i].textContent = s[i]; tried.textContent = calm() ? "Somebody tries one code after the other." : `One code after the other: ${many(n + 1, "try")} so far.`;
    }
    const clock = setInterval(tick, 340); leave.push(() => clearInterval(clock)); draw();
}

const DO = { follow, find, guess };
function go(what) { if (!DO[what]) what = "follow"; keep({ do: what === "follow" ? null : what }); DO[what](); }
go(setup.do);
globalThis.lab = { M };
