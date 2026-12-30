/* The reaction lab: a signal comes, and a student presses. Test makes ten tries in a group with a name, Compare shows up to four groups as
   box plots over their tries, and Machine takes the machine's part out of each time. */

import { Controls } from "../lib/input.js";
import { Pad } from "../lib/pad.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { Wire, canWire } from "../lib/wire.js";
import { tone, soundDelay } from "../lib/sound.js";
import { $, el, setup, keep, stat, choice, chips, toggle, button, tasks, top, say, fmt } from "../lib/ui.js";
import { EARLY, LATE, SIGNALS, MACHINE, TONE_AFTER, MOTOR, wait, judge, describe, compare, order, reach, around, exampleGroups, times } from "./model.js";

const controls = new Controls(); top(controls);
const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), ART = new URL("../lib/art/", import.meta.url).href;
const WANT = Math.max(3, Math.min(50, Math.round(+setup.tries) || 10)), TEN = WANT === 10 ? "Ten" : String(WANT), ten = TEN.toLowerCase();
const HANDS = ["Right hand", "Left hand", "First ten", "Last ten"], clean = s => s.trim().replace(/\s+/g, " ").slice(0, 18);
const NAMES = setup.groups ? [...new Set(setup.groups.split(",").map(clean).filter(Boolean))].slice(0, 6) : HANDS;
const WARM = "Warm-up", FIRST = NAMES !== HANDS && NAMES[0] || WARM, counts = g => g.name !== WARM;          // tries made before a hand is picked are a warm-up, and Compare leaves them out
const added = [], mine = [], made = exampleGroups(), done = new Set();                   // names of one's own, the student's groups { name, signal, all: [{ ms, note }] }, the example's, and what was opened
let leave = [], wire = null, name = clean(setup.group || "") || FIRST, whose = setup.data === "example" ? "example" : "mine";
const hear = (what, fn) => leave.push(controls.on(what, fn)), listen = (what, fn) => { addEventListener(what, fn, true); leave.push(() => removeEventListener(what, fn, true)); };
const lift = () => { if (stage.getBoundingClientRect().top < 0) scrollTo({ top: 0 }); };      // on a phone the settings stand under the lamp, and the next thing to do is Start
const short = v => Number.isInteger(v) ? String(v) : fmt(v, 1), full = g => times(g).length >= WANT, title = g => `${g.name}, ${SIGNALS[g.signal].toLowerCase()}`;

/* The parts every activity has: a line of words, the choice of the activity, numbers, settings, steps. */
function build(pad) {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage); word.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["test", "Test"], ["compare", "Compare"], ["machine", "Machine"]], doing, go).root.querySelector("legend").className = "vh";
    const p = pad && new Pad(el("div", "", hand), controls, { sticks: [], look: setup.pad || "xbox", ...pad });
    return { pad: p, stats: el("div", "stats", hand), panel: el("div", "panel", hand), steps: el("div", "", notes), table: el("div", "", notes),
        tell(text, kind = "", more) { word.className = "word " + kind; word.replaceChildren(); el("span", "", word, text); if (more) more(word); } };
}

/* ---- Test: a signal at a moment nobody can guess, and the time until a press ---- */

const ASK = { flash: "Wait for the light. Then press as fast as you can.", tone: "Listen for the tone. Then press as fast as you can.", buzz: "Hold the controller. Press as soon as it buzzes.", two: "Two lamps. Press the side that lights up." };
const LEFT = ["lb", "lt", "left"], RIGHT = ["rb", "rt", "right"];

function test() {
    const signal = SIGNALS[setup.signal] ? setup.signal : "flash", two = signal === "two", ui = build({ buttons: two ? ["lb", "rb"] : ["a"] });
    const s1 = stat(ui.stats, "Last try", { digits: 0, unit: "ms", tone: "live" }), s2 = stat(ui.stats, "Tries", { digits: 0 }), s3 = stat(ui.stats, two ? "Don't count" : "Too early", { digits: 0 });
    let phase = "idle", began = 0, side = 0, timer = 0, left = 0, missed = 0, last = null, hush = null, shake = null, seen = 0;
    const group = () => mine.find(g => g.name === name && g.signal === signal), list = () => { const g = group(); return g ? times(g) : []; };

    // The stage: the lamp with the button on its glass, the tries on a line, and in order when a set is complete.
    const area = el("div", "reaction", stage), row = el("div", "reaction-lamps" + (two ? " two" : ""), area);
    const lamps = (two ? [0, 1] : [0]).map(i => { const box = el("div", "reaction-lamp", row); for (const c of ["off", "on"]) { const m = el("img", c, box); m.src = `${ART}lamp-${c}.webp`; m.alt = ""; m.draggable = false; m.decode?.().catch(() => {}); } const g = el("div", "reaction-glass", box); return { box, g, b: el("b", "", g), s: el("small", "", g) }; });
    const start = button(lamps[0].g, "Start", () => begin(), "ember"); if (two) row.append(start), Object.assign(start.style, { position: "absolute", minHeight: "52px", minWidth: "128px", fontSize: "19px" });
    const chart = new Chart(el("div", "", area), { x: { min: 0, max: 600, step: 100, name: "Time after the signal", unit: "ms" }, y: { min: 0, max: 4, step: 1, hide: true }, label: "The tries on a line of milliseconds" }), sorted = el("ol", "reaction-order", area);

    const whole = () => list().length > 0 && list().length % WANT === 0;      // a complete set. Only the button starts another one, so that a late press adds nothing
    const lit = () => { for (const l of lamps) l.box.classList.remove("lit"); hush?.(); hush = null; };
    const glass = (big = "", small = "", i = 0) => lamps.forEach((l, k) => { const on = k === i && big !== ""; l.g.classList.toggle("dark", on); l.b.textContent = on ? big : ""; l.b.className = typeof big === "number" ? "" : "small"; l.s.textContent = on ? small : ""; });
    const rest = (text, kind, more) => { clearTimeout(timer); lit(); glass(); phase = "idle"; start.hidden = false; ui.tell(text, kind, more); };

    async function begin() {
        if (phase !== "idle") return;
        phase = "shown"; if (signal === "tone") soundDelay();                // opens the sound inside the click, so that the first tone is not late
        if (signal === "buzz" && !await ready()) return rest("Nothing here can buzz. Press a button on a controller first, or choose another signal.", "bad", canWire() ? w => button(w, "Use a PlayStation controller", byWire, "small") : null);
        left = WANT - list().length % WANT; missed = 0; start.hidden = true;
        ui.tell(ASK[signal], "", w => button(w, "Stop", () => rest("Stopped. Your tries are still here."), "small")); arm();
    }
    /* Which motor there is: the controller's, one that the browser reaches only by WebHID, or the phone's own. */
    async function ready() {
        if (wire?.real && await wire.shake(0, 0)) shake = () => { wire.shake(1, 1); setTimeout(() => wire.shake(0, 0), 250); };
        else if (await controls.rumble({ ms: 5 })) shake = () => controls.rumble({ strong: 1, weak: 1, ms: 250 });
        else if (matchMedia("(pointer: coarse)").matches && navigator.vibrate?.(1)) shake = () => navigator.vibrate(250);
        else return false;
        return true;
    }
    async function byWire() { wire ||= new Wire(controls, { practice: false }); try { if (await wire.connect()) begin(); } catch { /* the browser's list was closed */ } }
    function arm() { phase = "wait"; glass(...(signal === "tone" ? ["Listen"] : signal === "buzz" ? ["Feel"] : [])); timer = setTimeout(fire, wait(Math.random())); }
    function fire() {
        side = two && Math.random() < 0.5 ? 1 : 0;
        if (signal === "tone") { hush = tone(880, 400, { gain: 0.25 }); on(); } else if (signal === "buzz") { shake(); on(); }
        else requestAnimationFrame(() => { if (phase === "wait") { lamps[side].box.classList.add("lit"); on(); } });
    }
    function on() { began = performance.now(); phase = "on"; timer = setTimeout(late, LATE); }
    function late() { lit(); phase = "shown"; if (++missed > 1) return rest(signal === "tone" ? "No press. Can you hear the tone? Turn the sound on, or choose Flash." : "No press. Start again when you are ready."); glass("No press"); timer = setTimeout(arm, 1200); }

    /* A press. at: the moment it happened, which: the side, for two lamps. */
    function hit(at, which = 0) {
        if (phase === "idle") return whole() ? undefined : begin();
        if (phase !== "wait" && phase !== "on") return;
        const ms = phase === "on" ? Math.round(at - began) : null, note = judge(ms !== null && ms < 0 ? null : ms, !two || which === side);
        clearTimeout(timer); lit(); phase = "shown"; missed = 0; seen = note ? 0 : ms;
        if (!group()) mine.push({ name, signal, all: [] }); group().all.push({ ms: ms === null || ms < 0 ? null : ms, note }); last = note ? null : ms;
        glass(note ? (note === "too early" ? "Too early" : "The other lamp") : ms, note ? "doesn\u2019t count" : "ms", two ? side : 0);
        ui.pad.set({ b: { [two ? (which ? "rb" : "lb") : "a"]: 1 } }); setTimeout(() => ui.pad.set({ b: { a: 0, lb: 0, rb: 0 } }), 130);
        say(note || `${ms} milliseconds`, true); draw(); check();
        if (!note && !--left) timer = setTimeout(end, 1000); else timer = setTimeout(arm, note ? 1200 : 900);
    }
    function end() { const d = describe(list()), n = d.n === 10 ? "ten" : d.n; rest(name === WARM ? `Warm-up: your median, the middle of ${n}, is ${short(d.median)} ms. Now pick a ${NAMES === HANDS ? "hand" : "group"}.` : `${name}: the median, the middle of your ${n} tries, is ${short(d.median)} ms.`, "good"); draw(); if (document.activeElement === document.body) start.focus({ preventScroll: true }); }

    // Where a press comes from. A key and a pointer know the moment themselves, a controller is read every four milliseconds.
    const moment = e => Math.abs(performance.now() - e.timeStamp) < 1000 ? e.timeStamp : performance.now(); let stamp = 0;
    listen("pointerdown", e => { stamp = moment(e); });
    listen("keydown", e => {
        stamp = moment(e); if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("select, textarea, input[type=text]")) return;
        if (phase === "idle") { if (e.key === " " && !whole() && (e.target === document.body || e.target === area)) { e.preventDefault(); begin(); } return; }
        if (e.key === "Escape") return rest("Stopped. Your tries are still here.");
        const which = e.key === "ArrowLeft" ? 0 : e.key === "ArrowRight" ? 1 : null;
        if (two ? which === null : !(which !== null || e.key === " " || e.key === "Enter" || /^[a-z0-9]$/i.test(e.key))) return;
        e.preventDefault(); e.stopPropagation(); hit(stamp, which ?? 0);
    });
    row.addEventListener("pointerdown", e => { if (e.target.closest("button")) return; e.preventDefault(); const b = row.getBoundingClientRect(); hit(stamp, +(e.clientX > b.left + b.width / 2)); });
    hear("press", k => { const which = LEFT.includes(k) ? 0 : RIGHT.includes(k) ? 1 : null; if (k === "guide" || two && phase !== "idle" && which === null) return; hit(controls.source.kind === "screen" ? stamp : performance.now(), which ?? 0); });
    leave.push(controls.every(4, () => {}), () => { clearTimeout(timer); lit(); phase = "gone"; });
    listen("blur", e => { if (e.target === window && phase !== "idle") rest("Stopped, because this page was left. Your tries are still here."); });

    // The settings: which signal, and whose tries these are.
    choice(ui.panel, "Signal", Object.entries(SIGNALS), signal, v => { keep({ signal: v === "flash" ? null : v }); go("test"); lift(); }).root.querySelector("legend").className = "vh";
    const own = el("form", "reaction-own", ui.panel); el("span", "", own, "Group").setAttribute("aria-hidden", "true"); const field = el("input", "field", own); field.type = "text"; field.maxLength = 18; field.placeholder = "A name of your own"; field.setAttribute("aria-label", "A group with a name of your own"); el("button", "", own, "Add").type = "submit";
    own.addEventListener("submit", e => { e.preventDefault(); const n = clean(field.value); if (n) { name = n; added.push(n); go("test"); lift(); } });
    const names = [...new Set([...NAMES, ...added, ...mine.map(g => g.name), name])].filter(n => n !== WARM), who = choice(el("div", "reaction-who", ui.panel), "Group", names.map(n => [n, n]), name, pick); who.root.querySelector("legend").className = "vh";
    function pick(n) { name = n; last = null; seen = 0; rest(ASK[signal]); lift(); table.head.textContent = title({ name, signal }); draw(); }

    const table = new Readings(ui.table, { title: title({ name, signal }), file: "reaction-tries", removable: false, empty: "Every try stands here, the ones that don't count too.", columns: [{ key: "n", name: "try", digits: 0 }, { key: "ms", name: "ms", digits: 0 }, { key: "note", name: "" }] });
    table.lines = sep => { const t = new Readings(el("div"), { columns: [{ key: "g", name: "group" }, { key: "s", name: "signal" }, { key: "n", name: "try", digits: 0 }, { key: "ms", name: "ms", digits: 0 }, { key: "note", name: "note" }] }); t.rows = mine.flatMap(g => g.all.map((q, i) => ({ g: g.name, s: g.signal, n: i + 1, ...q }))); return t.lines(sep); };
    table.clear = () => { const i = mine.indexOf(group()); if (i >= 0) mine.splice(i, 1); last = null; seen = 0; if (phase !== "gone") rest(ASK[signal]); draw(); say("This group is empty.", true); };

    const hands = NAMES === HANDS, check = tasks(ui.steps, [
        { text: "Press Start. When the signal comes, press.", hint: two ? "Press the bumper, the arrow key or the lamp on the side that lights up." : "Press A, the space bar or the lamp. It doesn't matter which, but always the same.", done: () => mine.some(g => times(g).length) },
        { text: hands ? `Pick Right hand and make ${ten} tries.` : `Make ${ten} tries: ${NAMES[0]}.`, hint: hands ? "Until you pick a hand, it is a warm-up." : "Too early doesn't count, and you get another try.", done: () => mine.filter(counts).some(full) },
        { text: hands ? `Pick Left hand and make ${ten} more.` : `Pick the next group and make ${ten} more.`, hint: "Same signal, same button. Only one thing may change.", done: () => { const l = mine.filter(g => counts(g) && full(g)); return l.some((g, i) => l.some((h, k) => k > i && h.signal === g.signal)); } },
        { text: "Guess first: do the two groups really differ? Then open Compare.", done: () => done.has("compare") },
    ], { keep: true });

    function draw() {
        const t = list(), g = group(), c = phase === "idle" && t.length > 2, max = reach(t), wide = 13 * max / (chart.frame?.w || 600), at = [];
        for (const v of t) { let k = 0; while (at.some(q => q[1] === k && Math.abs(q[0] - v) < wide)) k++; at.push([v, k]); }
        const high = Math.max(4, ...at.map(q => q[1] + 1)), dots = at.map(q => [q[0], q[1] + 0.5]), n = Math.min(seen, 400);
        chart.axis({ max, step: max > 1200 ? 200 : 100 }, { max: high });
        chart.layers = [{ kind: "band", from: 0, to: EARLY, color: "line", alpha: 0.2 }, { kind: "label", at: [EARLY / 2, high * 0.12], text: "too early", color: "text2", align: "center", dx: 0, dy: 0 },
            ...(seen && signal === "tone" ? [{ kind: "fn", f: v => v < n ? high * (0.62 + 0.22 * Math.sin(v / 5)) : NaN, color: "cold", wide: 1.5, alpha: 0.7 }] : seen && !two ? [{ kind: "band", from: 0, to: seen, color: signal === "buzz" ? "cold" : "ember", alpha: 0.1 }] : []),
            ...(c ? [{ kind: "vline", x: describe(t).median, color: "cold", wide: 3 }] : []), { kind: "dots", points: dots, r: 5.5, color: "ember", alpha: 0.85 }, ...(last !== null && dots.length ? [{ kind: "dots", points: [dots.at(-1)], r: 8, color: "ember" }] : [])];
        chart.label = t.length ? `${t.length} tries on a line of milliseconds: ${t.join(", ")}.` : "An empty line of milliseconds, 0 to 600. Below 100 a press is too early.";
        sorted.replaceChildren(); if (c && t.length <= 20) { el("p", "", sorted, "In order"); [...t].sort((a, b) => a - b).forEach((v, i) => el("li", i === t.length / 2 ? "mid" : i === (t.length - 1) / 2 ? "one" : "", sorted, String(v))); }
        start.textContent = whole() ? `${TEN} more` : "Start"; s1.set(last); s2.set(`${t.length % WANT || (t.length ? WANT : 0)} of ${WANT}`); s3.set(g ? g.all.filter(q => q.note).length : 0);
        const rows = (g?.all || []).map((q, i) => ({ n: i + 1, ms: q.ms, note: q.note || "" })); table.set(rows); table.scroll.scrollTop = table.scroll.scrollHeight;
        for (const l of who.root.querySelectorAll("label")) { const h = mine.find(q => q.name === l.querySelector("input").value && q.signal === signal), sp = l.querySelector("span"); sp.querySelector("small")?.remove(); if (h && times(h).length) el("small", "", sp, String(times(h).length)); }
    }
    ui.tell(ASK[signal]); if (!two) ui.pad.point("a"); draw(); check();
}

/* ---- whose tries: the student's own or the example's ---- */

function whoseTries(ui, again) {
    choice(ui.panel, "Whose tries", [["mine", "Yours"], ["example", "Example data"]], whose, v => { whose = v; keep({ data: v === "example" ? v : null }); again(); });
}
const groups = () => (whose === "example" ? made : mine.filter(counts)).filter(g => times(g).length > 1);

/* ---- Compare: box plots over the tries, and the gap between two medians in boxes ---- */

const SAYS = {
    same: c => `The gap is ${short(c.gap)} ms, ${fmt(c.boxes, 2)} of the longer box. These tries don't show a difference.`,
    more: c => `The gap is ${short(c.gap)} ms, ${fmt(c.boxes, 2)} of the longer box. Nobody can tell yet. Make ${ten} more tries in each group.`,
    differ: c => `The gap is ${short(c.gap)} ms, ${fmt(c.boxes, 1)} times the longer box. These groups differ.`,
};

function compareGroups() {
    done.add("compare"); if (whose === "mine" && !groups().length) return nothing("compare", compareGroups);
    const ui = build(), all = groups(), first = all.findIndex((g, i) => all.some((h, k) => k > i && h.signal === g.signal)), on = new Set(first < 0 ? all.slice(0, 2) : [all[first], all.find((h, k) => k > first && h.signal === all[first].signal)]);
    const s1 = stat(ui.stats, "Gap", { digits: 1, unit: "ms", tone: "live" }), s2 = stat(ui.stats, "Longer box", { digits: 1, unit: "ms", tone: "cold" }), s3 = stat(ui.stats, "Gap \u00f7 box", { digits: 2 });
    const chart = new Chart(el("div", "", stage), { x: { min: 0, max: 600, step: 100, name: "Reaction time", unit: "ms" }, y: { min: 0.45, max: 2.65, step: 1, labels: [] }, label: "Box plots" }); let drop = false;
    whoseTries(ui, compareGroups);
    const box = el("div", "reaction-groups", ui.panel); chips(box, "Groups", all.map((g, i) => [i, all.filter(h => h.name === g.name).length > 1 ? title(g) : g.name]), new Set(all.map((g, i) => i).filter(i => on.has(all[i]))), (i, v) => { if (v && on.size > 3) return compareGroups(); on[v ? "add" : "delete"](all[i]); draw(); });
    const t = toggle(el("div", "", ui.panel), "Leave out outliers", false, v => { drop = v; if (v) done.add("drop"); draw(); check(); }); t.root.style.marginTop = "10px"; const note = el("p", "reaction-note", ui.panel); note.setAttribute("aria-live", "polite");
    const check = tasks(ui.steps, [
        { text: "Find each median, the thick line. Half of the tries are on each side." },
        { text: "Is the gap between the medians longer than a box?", hint: "The box holds the middle half of the tries." },
        { text: "Leave out the outliers. What moves more, the mean or the median?", hint: "The example data has one.", done: () => done.has("drop") },
        { text: "Example data: which hand wins by best try? By mean? By median?", done: () => whose === "example" && done.has("drop") },
    ], { keep: true });

    const ROWS = [["Fastest", "min"], ["Lower quartile", "q1"], ["Median", "median"], ["Upper quartile", "q3"], ["Slowest", "max"], ["Box", "box"], ["Mean", "mean"], ["Tries", "n"]];
    function draw() {
        const shown = all.filter(g => on.has(g)), n = shown.length, d = shown.map(g => describe(times(g), drop)), plain = shown.map(g => describe(times(g))), every = shown.flatMap((g, i) => times(g).filter(v => !d[i].left.includes(v)));
        ui.table.replaceChildren(); ui.table.className = "reaction-table";
        const table = new Readings(ui.table, { title: whose === "example" ? "In numbers (made up)" : "In numbers", file: "reaction-groups", removable: false, empty: "Pick a group.", names: i => ROWS[i][0], columns: shown.map((g, i) => ({ key: "g" + i, name: g.name })) });
        while (table.bar.children.length > 1) table.bar.lastChild.remove();      // these numbers are worked out, so there is nothing to clear, and the tries are saved in Test
        if (n) table.set(ROWS.map(([, k]) => Object.fromEntries(d.map((q, i) => ["g" + i, k === "mean" ? fmt(q.mean, 1) : short(q[k])]))));
        const c = n === 2 ? compare(...d) : null, L = [], y = i => n - i;
        if (n) {
            const x = around(every); chart.axis(x, { min: 0.45, max: n + 0.65, labels: shown.map((g, i) => [y(i) - 0.1, g.name]) }); const w = 12 * (x.max - x.min) / (chart.frame?.w || 600);
            if (c?.gap) L.push({ kind: "band", from: Math.min(d[0].median, d[1].median), to: Math.max(d[0].median, d[1].median), color: "ember", alpha: 0.22 });
            shown.forEach((g, i) => {
                const q = d[i], at = []; for (const v of [...times(g)].sort((a, b) => a - b).filter(v => !q.left.includes(v))) { let k = 0; while (at.some(p => p[1] === k && Math.abs(p[0] - v) < w)) k++; at.push([v, k]); }
                L.push({ kind: "box", at: y(i) - 0.1, size: 0.16, low: q.from, q1: q.q1, median: q.median, q3: q.q3, high: q.to, points: q.far, color: "cold" }, { kind: "dots", points: at.map(p => [p[0], y(i) + 0.17 + 0.075 * p[1]]), r: 5, color: "ember", alpha: 0.9 },
                    { kind: "label", at: [(q.q1 + q.q3) / 2, y(i) - 0.26], text: `box ${short(q.box)}`, color: "cold", align: "center", dx: 0, dy: 19 });
            });
            if (c) L.push({ kind: "label", at: [(d[0].median + d[1].median) / 2, n + 0.65], text: `gap ${short(c.gap)}`, align: "center", dx: 0, dy: 20 });
        }
        chart.layers = L; chart.label = shown.map((g, i) => `${g.name}: fastest ${short(d[i].min)}, lower quartile ${short(d[i].q1)}, median ${short(d[i].median)}, upper quartile ${short(d[i].q3)}, slowest ${short(d[i].max)}.`).join(" ");
        s1.set(c ? c.gap : null); s2.set(c ? c.box : null); s3.set(c ? c.boxes : null);
        const other = c && shown[0].signal !== shown[1].signal;
        ui.tell(!c ? "Pick two groups to compare them." : other ? `The gap is ${short(c.gap)} ms. But these are two signals, and the machine is not equally fast with both. Open Machine.` : SAYS[c.says](c));
        const far = shown.map((g, i) => [g, plain[i], describe(times(g), true)]).filter(q => q[1].far.length); note.replaceChildren();
        if (!far.length) note.textContent = n ? "No outlier here. A try is one when it is more than 1.5 boxes away from the box." : ""; else if (!drop) note.append(...far.flatMap(([g, p]) => [el("b", "", null, g.name), `: ${p.far.join(", ")} ${p.far.length > 1 ? "are outliers" : "is an outlier"}. `]));
        else note.append(...far.flatMap(([g, p, q]) => [el("b", "", null, g.name), `: the mean moves from ${fmt(p.mean, 1)} to ${fmt(q.mean, 1)}, the median from ${fmt(p.median, 1)} to ${fmt(q.median, 1)}. `]));
    }
    draw(); requestAnimationFrame(draw); check();
}

/* What an activity shows before there is a try. */
function nothing(what, again) {
    const ui = build(); ui.tell("No tries of yours yet."); const b = el("div", "reaction-bars", stage), r = el("div", "row", b); r.style.justifyContent = "center";
    button(r, `Make ${ten} tries`, () => go("test"), "ember"); button(r, "Look at the example data", () => { whose = "example"; keep({ data: "example" }); again(); }); ui.stats.remove(); whoseTries(ui, again);
    tasks(ui.steps, [{ text: `Go to Test and make ${ten} tries with each ${NAMES === HANDS ? "hand" : "group"}.` }, { text: "Or look at the example data, which is made up." }]);
}

/* ---- Machine: what the screen, the speaker and the motor add ---- */

const SHOW = ["flash", "buzz", "tone"];
let frame = null, reading = null;                                          // measured once: a picture of this screen, and the time between two readings

function machine() {
    const real = whose === "mine", all = [...groups(), ...(real ? mine.filter(g => !counts(g) && times(g).length > 1) : [])]; if (!all.length) return nothing("machine", machine);     // one signal against another needs no hand, so a warm-up will do
    const ui = build(), rows = SHOW.map(signal => { const g = all.find(q => q.signal === signal); return { signal, g, whole: g ? describe(times(g)).median : null }; }); let guess = null, away = false;
    const part = s => real ? Math.round(s === "flash" ? frame : s === "buzz" ? MOTOR : sound()) : MACHINE[s], sound = () => { const v = soundDelay(); return v > 1 ? v : (frame || 1000 / 60) + TONE_AFTER; };
    const nums = SHOW.map(s => stat(ui.stats, `${SIGNALS[s]} adds`, { digits: 0, unit: "ms", tone: "cold" }));
    const legend = el("div", "reaction-legend", el("div", "reaction-bars", stage)), bars = legend.parentElement; el("span", "machine", legend, "the machine"); el("span", "", legend, "you");
    const lines = rows.map(r => { const b = el("div", "reaction-bar" + (r.g ? "" : " none"), bars); el("h3", "", b, SIGNALS[r.signal]); const t = el("div", "track", b); if (!r.g) { t.textContent = `No tries with this signal yet`; return { r }; } const m = el("div", "part machine", t), y = el("div", "part you", t), k = el("div", "rank", b), sum = el("p", "sum", b); return { r, m, y, k, sum }; });

    whoseTries(ui, machine);
    const pick = el("div", "", ui.panel); pick.style.marginTop = "12px"; choice(pick, "Guess: which one is first without the machine?", SHOW.map(s => [s, SIGNALS[s]]), guess, v => { guess = v; act.disabled = false; draw(); check(); });
    const act = button(el("div", "row", ui.panel), "Take the machine away", () => { away = !away; act.setAttribute("aria-pressed", away); act.textContent = away ? "Put the machine back" : "Take the machine away"; if (away) done.add("away"); draw(); check(); }, "ember"); act.parentElement.style.marginTop = "12px"; act.disabled = true;
    el("p", "reaction-note", ui.panel, real ? "Flash: one picture of this screen, measured here. Tone: what this browser says about its sound. Buzz: a large motor, from its data sheet." : "Made-up tries. The machine's part is the one from the table in the lesson.");
    const check = tasks(ui.steps, [
        { text: "Which signal has the shortest bar? That one came out first." },
        { text: "Guess: which one is first without the machine's part?", done: () => guess !== null },
        { text: "Take the machine away. What happened to the order?", done: () => away },
        { text: "You compared two hands with one signal. Why does the machine not spoil that?" },
    ]);
    const about = ui.table; about.className = "panel"; el("h2", "", about, "How sure is the machine's part?"); el("p", "quiet", about, "Not very. In a study, a tone in Chrome on Windows 10 came 44 to 99 ms after the picture, depending on the program."); const more = el("p", "quiet", about); more.style.marginTop = "6px";

    function draw() {
        const have = rows.filter(r => r.g), time = r => away ? r.whole - part(r.signal) : r.whole, rank = order(have.map(r => ({ signal: r.signal, time: time(r) }))), most = Math.max(...have.map(r => r.whole)) * 1.02;
        SHOW.forEach((s, i) => nums[i].set(part(s)));
        for (const { r, m, y, k, sum } of lines) {
            if (!m) continue; const p = part(r.signal) || 0, you = r.whole - p, at = rank.indexOf(r.signal);
            m.style.width = away ? "0" : p / most * 100 + "%"; y.style.width = you / most * 100 + "%"; m.textContent = !away && p / most * (m.parentElement.clientWidth || 600) > 32 ? fmt(p, 0) : ""; y.textContent = fmt(you, 1);
            k.textContent = ["1st", "2nd", "3rd"][at]; k.classList.toggle("first", !at); sum.textContent = away ? `${fmt(r.whole, 1)} \u2212 ${fmt(p, 0)} = ${fmt(you, 1)} ms` : `${fmt(p, 0)} + ${fmt(you, 1)} = ${fmt(r.whole, 1)} ms, measured`;
        }
        bars.classList.toggle("reaction-away", away);
        const said = rank.map(s => SIGNALS[s].toLowerCase()).join(", then "); const right = away && guess === rank[0];
        ui.tell(have.length < 2 ? "Make tries with another signal too, or look at the example data." : away ? `Without the machine: ${said}. ${right ? "Your guess was right." : `You guessed ${SIGNALS[guess].toLowerCase()}.`}` : `Measured: ${said}.`, right && have.length > 1 ? "good" : "");
        more.textContent = reading ? `A controller's buttons are read every ${fmt(reading, 1)} ms here. That is the same for every signal, so it doesn't change the order.` : "";
    }
    // One picture of this screen, and how often a controller is read.
    if (frame === null) { const t = []; const step = now => { t.push(now); if (t.length < 40) requestAnimationFrame(step); else { frame = (t.at(-1) - t[4]) / (t.length - 5); again(); } }; requestAnimationFrame(step); }
    { const t = []; leave.push(controls.every(4, () => { if (t.length > 120) return; t.push(performance.now()); if (t.length === 121) { reading = (t[120] - t[20]) / 100; again(); } })); }
    let here = true; leave.push(() => { here = false; }); const again = () => { if (here) draw(); };
    if (real) { const id = setTimeout(again, 700); leave.push(() => clearTimeout(id)); }          // a browser knows the delay of its sound only after it has run for a moment
    draw(); check();
}

const DO = { test, compare: compareGroups, machine };
let doing = DO[setup.do] ? setup.do : "test";
function go(what) { doing = what; keep({ do: what === "test" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[doing]();
globalThis.lab = { controls, mine, made };                                // so that a test, or a curious student, can play it from the console
