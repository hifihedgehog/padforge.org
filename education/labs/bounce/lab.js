/* The bounce lab: one press of a button is many touches of its contacts. Three things to do with it: press a switch and
   watch it in slow motion, choose the time that a program waits, and look at a class's own numbers as a histogram. */

import { Controls } from "../lib/input.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, stat, choice, chips, slider, button, tasks, top, say, fmt } from "../lib/ui.js";
import { calm, colors, screenIs, sharpCanvas } from "../lib/look.js";
import { tone } from "../lib/sound.js";
import * as M from "./model.js";
import { scene, height, OPEN } from "./art.js";

const controls = new Controls(); top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), small = screenIs("(max-width: 779px)"), FACE = ["a", "b", "x", "y"], ms = (v, d = 2) => `${fmt(v, d)} ms`, COUNT = ["never", "once", "twice", "three times", "four times", "five times", "six times", "seven times", "eight times", "nine times", "ten times"], times = n => COUNT[n] || `${n} times`;
let leave = [], hold = setup.hold === "1", sound = setup.sound === "1", sw = M.kind(setup.switch), word = (setup.word || M.WORD).slice(0, 20), wait = Math.max(0.1, Math.min(100, +setup.wait || 1));
const hear = (what, fn) => leave.push(controls.on(what, fn));

/* The parts every activity has. */
function build(what) {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const line = el("div", "word", stage); line.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["press", "Press"], ["wait", "Choose a wait"], ["data", "Your numbers"]], what, go).root.querySelector("legend").className = "vh";
    return { body: el("div", "body", stage), steps: el("div", "", notes), table: el("div", "", notes), tell(text, kind = "") { line.className = "word " + kind; line.textContent = text; } };
}

/* Which switch, and the word that makes its presses. */
const which = (root, more, value, fn) => { const c = choice(root, "Which switch", [...M.SWITCHES.map(s => [s.id, more.length ? s.id : `Switch ${s.id}`]), ...more], value, v => { if (M.SWITCHES.some(s => s.id === v)) { sw = M.kind(v); keep({ switch: v === "B" ? null : v }); } fn(v); }); c.root.querySelector("legend").className = "vh"; return c; };
function words(root, fn) {
    const f = el("form", "panel teams", root), l = el("label", "", f, "Word"), t = el("input", "field", f), b = el("button", "", f, "Use it"), id = "word"; l.htmlFor = t.id = id; Object.assign(t, { type: "text", value: word, maxLength: 20, spellcheck: false, autocomplete: "off" }); b.type = "submit"; t.setAttribute("aria-describedby", "word-is"); el("p", "quiet", f, "Made-up presses. The same word always gives the same ones.").id = "word-is";
    f.addEventListener("submit", e => { e.preventDefault(); word = t.value.trim() || M.WORD; t.value = word; keep({ word: word === M.WORD ? null : word }); fn(); });
}

/* The switch is closed by the four face buttons of a controller, by a key, a finger or the mouse. fn(closed) hears it. */
function finger(fn) {
    let is = false, stuck = false; const look = () => { const p = hold ? stuck : FACE.some(k => controls.state.b[k] > 0.5); if (p !== is) fn(is = p); };
    hear("press", k => { if (!FACE.includes(k)) return; stuck = !stuck; look(); }); hear("release", k => { if (FACE.includes(k)) look(); });
    return { reset() { stuck = false; look(); } };
}
function pressable(node, name) {
    let id = null; const put = on => { if (controls.screen.b.a !== on) controls.play({ buttons: { a: on } }); }, key = e => e.key === " " || e.key === "Enter";
    node.setAttribute("tabindex", "0"); node.setAttribute("role", "button"); node.setAttribute("aria-label", name);
    node.addEventListener("pointerdown", e => { e.preventDefault(); node.focus({ preventScroll: true }); id = e.pointerId; node.setPointerCapture(id); put(1); });
    const up = e => { if (e.pointerId === id) { id = null; put(0); } }; node.addEventListener("pointerup", up); node.addEventListener("pointercancel", up);
    node.addEventListener("keydown", e => { if (key(e)) { e.preventDefault(); if (!e.repeat) put(1); } }); node.addEventListener("keyup", e => { if (key(e)) put(0); }); node.addEventListener("blur", () => put(0)); node.addEventListener("contextmenu", e => e.preventDefault());
}

/* ---- Press: one press in slow motion ---- */

function pressing() {
    const ui = build("press"), done = new Map(), holds = []; let n = 0, sum = 0, shown = 0, now = null, since = 0, queue = [], play = null, frame = 0, short = null; leave.push(() => cancelAnimationFrame(frame));
    const room = el("div", "scene", ui.body), pair = el("div", "traces", ui.body), charts = {};
    for (const [k, name] of [["down", "You press"], ["up", "You let go"]]) charts[k] = new Chart(el("div", k, pair), { x: { min: -0.5, max: 8, step: 2, name: "milliseconds" }, y: { min: -0.42, max: 1.3, step: 1, labels: [[1, "1"], [0, "0"]], name }, label: `What the pin reads when ${name.toLowerCase()}` });
    let art; const draw = () => { art = scene(room, small.matches, pressable); rest(); }, rest = () => art.set({ cap: now ? 1 : 0, up: now ? 0 : OPEN, n: shown }); small.addEventListener("change", draw); leave.push(() => small.removeEventListener("change", draw));

    which(el("div", "", hand), [], sw.id, fresh);
    const stats = el("div", "stats four", hand), sy = stat(stats, "You pressed", { digits: 0 }), sc = stat(stats, "The program counted", { digits: 0, tone: "live" }), sb = stat(stats, "Last bounce", { unit: "ms", tone: "cold" }), sh = stat(stats, "Shortest press", { digits: 0, unit: "ms" });
    const press = finger(is => is ? down() : up()), box = el("div", "panel", hand), again = button(box, "Play it again", () => last && start([{ what: "down", ...last }, ...(last.held ? [{ what: "up", ...last }] : [])]), "small"); again.disabled = true; let last = null;
    chips(box, "Settings", [["s", "Sound"], ["h", "One tap holds it"]], new Set([hold && "h", sound && "s"].filter(Boolean)), (k, v) => { if (k === "h") { hold = v; keep({ hold: v }); press.reset(); } else { sound = v; keep({ sound: v }); if (v) tone(1100, 60, { gain: .1 }); } });
    words(hand, fresh);
    const check = tasks(ui.steps, [
        { text: "Press the button once. How many presses does the program count?", hint: "Click it, or press the space bar or A on a controller.", done: () => holds.length > 0 },
        { text: "What will ten presses count? Say a number, then press.", done: () => holds.length > 9 },
        { text: "Press each of the four switches three times. Which one bounces longest?", done: () => M.SWITCHES.every(s => done.get(s.id) > 2) },
        { text: "Tap ten times as quickly as you can. How short is your shortest press?", done: () => holds.slice(-10).length === 10 && holds.slice(-10).every(h => h < 250) },
        { text: "How many of the longest bounces fit into your shortest press?" },
    ], { keep: true });
    const table = new Readings(ui.table, { title: "Your presses", file: "presses", removable: false, empty: "Each press gets a line here.", columns: [{ key: "s", name: "switch" }, { key: "z", name: "counted", digits: 0 }, { key: "b", name: "bounce", csv: "bounce in ms" }, { key: "h", name: "held", digits: 0, csv: "held in ms" }] });

    function fresh() { cancelAnimationFrame(frame); n = sum = shown = 0; now = null; queue = []; play = last = null; again.disabled = true; sy.set(0); sc.set(0); sb.set(null); for (const k in charts) { charts[k].axis({ min: -sw.span / 14, max: sw.span, step: sw.span / 4 }); trace(k, null); } rest(); ui.tell("Press the button once. How many presses will the program count?"); }
    const touches = q => M.zeros(q.down), lets = q => q.up.length >> 1;
    function down() { since = performance.now(); now = M.presses(sw.id, word, 1, n)[0]; n++; const z = touches(now); last = { q: now, from: sum, held: false }; sum += z; sy.set(n); sc.set(sum); sb.set(now.long); again.disabled = false; ui.tell(z === 1 ? "You pressed once, and the program counted once. This contact closed cleanly." : `You pressed once. The pin went to 0 ${times(z)} within ${ms(now.long)}.`); trace("up", null); start([{ what: "down", ...last }]); }
    function up() {
        if (!now) return; const h = performance.now() - since, q = now, z = lets(q); now = null; sum += z; holds.push(h); short = Math.min(short ?? 1e9, h); done.set(sw.id, (done.get(sw.id) || 0) + 1); last.held = true; sc.set(sum); sh.set(short); table.add({ s: sw.id, z: touches(q) + z, b: q.long, h }, true);
        ui.tell(`One press, and the program counted ${touches(q) + z}.${z ? ` ${z === 1 ? "One" : z} of them came when you let go.` : ""}`); queue.push({ what: "up", ...last }); if (!play) step(); check();
    }

    /* The slow motion. The whole chart takes four seconds, so a millisecond takes 4000 / span. */
    function start(list) { cancelAnimationFrame(frame); frame = 0; queue = list; play = null; shown = list[0].from; step(); }
    function step() {
        play = queue.shift() || null; if (!play) { shown = sum; rest(); return; }
        play.end = play.q[play.what].at(-1) + sw.span / 16; play.t0 = performance.now(); play.at = -sw.span / 16; play.heard = 0; if (calm()) { finish(); return; } tick();
    }
    const finish = () => { const { q, what, from } = play; trace(what, q, Infinity, from); shown = from + touches(q) + (what === "up" ? lets(q) : 0); art.set({ cap: what === "down" ? 1 : 0, up: what === "down" ? 0 : OPEN, n: shown }); step(); };
    function tick() {
        const { q, what, from } = play, t = play.at + (performance.now() - play.t0) * sw.span / 4000, list = q[what]; if (t >= play.end) { finish(); return; }
        const so = list.filter(v => v <= t).length, hits = what === "down" ? (so + 1) >> 1 : so >> 1; if (hits > play.heard) { play.heard = hits; if (sound) tone(1100, 45, { gain: .1 }); }
        shown = from + (what === "down" ? hits : touches(q) + hits); art.set({ cap: what === "down" ? Math.min(1, Math.max(0, 1 + (t + 0.1) / (sw.span / 16))) : 1 - Math.min(1, Math.max(0, t / (sw.span / 20))), up: height(list, t, what === "down", sw.span / 16), n: shown }); trace(what, q, t, from);
        frame = requestAnimationFrame(tick);
    }
    /* The trace up to a time, with a number under every touch. */
    function trace(what, q, to = Infinity, from = 0) {
        const c = charts[what], x = c.x; if (!q) { c.layers = what === "down" ? [{ kind: "line", points: [[x.min, 1], [x.max, 1]], color: "text2", wide: 2, alpha: .5 }] : []; return; }
        const list = q[what], first = what === "down" ? 1 : 0, end = Math.min(to, x.max), points = [[x.min, first], ...list.map((t, i) => [t, (i % 2 === 0) === (what === "down") ? 0 : 1]).filter(p => p[0] <= end)]; points.push([end, points.at(-1)[1]]);
        const touch = list.filter((t, i) => (i % 2 === 0) === (what === "down")), base = what === "down" ? 0 : touches(q), px = (c.frame?.w || 300) / (x.max - x.min), marks = []; touch.forEach((t, i) => { if (t > end) return; if (marks.length && (t - marks.at(-1)[0]) * px < 15) { if (i < touch.length - 1) return; marks.pop(); } marks.push([t, String(base + i + 1)]); });
        c.layers = [...(to === Infinity && list.at(-1) > 0 ? [{ kind: "band", from: 0, to: list.at(-1), color: "cold", alpha: .16 }, { kind: "label", at: [list.at(-1), 1.06], text: ms(list.at(-1)), color: "cold", align: list.at(-1) > x.max * .6 ? "right" : "left", dx: 6, dy: -8 }] : []), { kind: "step", points, color: "ember", wide: 3 }, ...marks.map(m => ({ kind: "label", at: [m[0], 0], text: m[1], color: "text", align: "center", dx: 3, dy: 23 })), ...(to < x.max ? [{ kind: "vline", x: end, color: "text2", wide: 1.5 }] : [])];
    }
    globalThis.lab.press = { get n() { return n; }, get sum() { return sum; }, get shown() { return shown; }, get busy() { return !!play; } };
    draw(); fresh();
}

/* ---- Choose a wait: two programs, twenty presses ---- */

const NAMES = ["Every change", "Wait, then count", "Count, then look away"];

function waiting() {
    const ui = build("wait"); let at = Math.max(0, Math.min(19, (+setup.press || 1) - 1)), more = setup.more === "1", list, all, T, need, moved = false; const did = new Set();
    const lanes = el("div", "lanes", ui.body), ask = sharpCanvas(lanes, paint), box = el("div", "strip", ui.body); lanes.setAttribute("role", "img");
    const pick = i => { at = i; keep({ press: i ? i + 1 : null }); show(); };

    which(el("div", "", hand), [], sw.id, load);
    const card = el("div", "card", hand), cells = {}; for (const [k, t] of [["head", ["", "Wait, then count", "Count, then look away"]], ["n", ["Counted"]], ["late", ["Late by"]]]) { const r = el("div", "card-row " + k, card); el(k === "head" ? "span" : "b", "card-name", r, t[0]); cells[k] = [1, 2].map(i => el("span", "", r, t[i] || "")); }
    const panel = el("div", "panel", hand), sl = slider(panel, "The program waits", { min: 0.1, max: 100, step: 0.1, value: wait, digits: 1, unit: "ms", log: true }, v => { wait = v; moved = true; keep({ wait: v === 1 ? null : v }); show(); });
    const set = choice(panel, "Presses", [["", "1 to 20"], ["1", "21 to 40"]], more ? "1" : "", v => { more = v === "1"; keep({ more }); load(); }); set.root.style.marginTop = "10px"; set.root.querySelector("legend").className = "vh";
    words(hand, load);
    const check = tasks(ui.steps, [
        { text: "Wait only 0.1 ms. How many presses does each program count?", done: () => moved && did.has("least") },
        { text: "Find the shortest wait with which both programs count 20.", done: () => did.has("short") },
        { text: "Will that wait do for presses 21 to 40? Say it, then look.", done: () => did.has("short") && more },
        { text: "Presses 8 and 9 are a quick double tap. How long a wait loses one?", hint: "Go back to presses 1 to 20.", done: () => did.has("lost") },
        { text: "Which program is always late? Which one needs the longer wait? Why?" },
    ], { keep: true });
    el("p", "panel quiet key", ui.table, "Each dot is a press that a program counts. The blue stretch is the time in which it waits for quiet, the gray one the time in which it looks away.");

    function load() { list = M.presses(sw.id, word, 20, more ? 20 : 0); all = M.changes(list); need = M.shortest(list); at = Math.min(at, 19); table(); show(); }
    /* The twenty presses: a table on a wide page, the same with the names over their rows on a phone. */
    let rows = []; function table() {
        box.replaceChildren(); const t = el("table", "", box), head = el("tr", "", el("thead", "", t)), body = el("tbody", "", t), slim = small.matches; if (!slim) el("th", "name", head, "Press").scope = "col"; const picks = list.map((p, i) => { const h = el("th", "", head), b = button(h, String(i + 1 + (more ? 20 : 0)), () => pick(i), "bare"); h.scope = "col"; b.setAttribute("aria-label", `Look at press ${i + 1 + (more ? 20 : 0)}`); return b; }); el("th", "all", head, "all").scope = "col";
        rows = NAMES.map(n => { if (slim) { const l = el("tr", "over", body), h = el("th", "name", l, n); h.colSpan = 21; h.scope = "colgroup"; } const r = el("tr", "", body); if (!slim) el("th", "name", r, n).scope = "row"; return { cells: list.map(() => el("td", "", r)), sum: el("td", "all", r) }; }); rows.picks = picks;
    }
    const over = () => { table(); show(); }; small.addEventListener("change", over); leave.push(() => small.removeEventListener("change", over));
    function show() {
        T = M.trial(list, wait); T.counts.forEach((c, k) => { c.forEach((q, i) => { const d = rows[k].cells[i]; d.textContent = q.length; d.className = (q.length === 1 ? "" : q.length ? "many" : "none") + (i === at ? " at" : ""); }); rows[k].sum.textContent = T.sums[k]; rows[k].sum.className = "all" + (T.sums[k] === 20 ? " good" : ""); }); rows.picks.forEach((b, i) => b.setAttribute("aria-pressed", i === at));
        for (const i of [0, 1]) { cells.n[i].textContent = `${T.sums[i + 1]} of 20`; cells.n[i].className = T.sums[i + 1] === 20 ? "good" : "bad"; cells.late[i].textContent = T.late[i + 1] === null ? "\u2013" : ms(Math.max(0, T.late[i + 1]), 1); }
        const [, a, b] = T.sums, ok = a === 20 && b === 20, bits = [a, b].map((v, i) => v === 20 ? "" : `“${NAMES[i + 1]}” ${i && a !== 20 ? "" : "finds "}${v}${i && a !== 20 ? "" : " presses"}`).filter(Boolean); ui.tell(ok ? `With ${ms(wait, 1)} both programs count twenty presses.` : `${bits.join(" and ")}. There were 20.`, ok ? "good" : "");
        lanes.setAttribute("aria-label", `Press ${at + 1 + (more ? 20 : 0)}: the pin goes to 0 ${times(T.counts[0][at].length)}. Wait, then count: ${times(T.counts[1][at].length)}. Count, then look away: ${times(T.counts[2][at].length)}.`);
        if (wait <= 0.1) did.add("least"); if (!more && ok && need !== null && wait <= need * 1.2 + 0.1) did.add("short"); if (!more && (a < 20 || b < 20)) did.add("lost"); check(); ask();
    }

    /* One press on four lines: the pin, and what each program makes of it. */
    function paint(g, w, h) {
        if (!T) return; const c = colors(), wide = w > 560, size = w > 900 ? 18 : wide ? 15 : 13, F = (b, s = size) => { g.font = `${b} ${s}px "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif`; }, L = wide ? size * 9.6 : 26, R = wide ? size * 3 : 26, head = wide ? 8 : 2, foot = size * (wide ? 2.2 : 3.2), lane = (h - head - foot) / 4, p = list[at], s0 = p.start, long = Math.max(p.long, 1), end = [5, 10, 20, 50, 120, 250].find(v => v >= 1.18 * (long + wait)) || 250, from = -end * .035, X = t => L + (t - from) / (end - from) * (w - L - R), mid = k => head + lane * k + lane * (wide ? .5 : .64), rel = t => t - s0;
        g.lineJoin = "round"; g.textBaseline = "middle"; const text = (t, x, y, col, al = "left", b = 500, s) => { F(b, s); g.textAlign = al; g.fillStyle = col; g.fillText(t, x, y); }, dot = (x, y, r = size * .42) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = c.ember; g.fill(); g.lineWidth = 2; g.strokeStyle = c.field; g.stroke(); }, bar = (a, b, y, col, alpha, hh = lane * .3) => { const x0 = X(Math.max(a, from)), x1 = X(Math.min(b, end)); if (x1 <= x0) return 0; g.globalAlpha = alpha; g.fillStyle = col; g.fillRect(x0, y - hh / 2, x1 - x0, hh); g.globalAlpha = 1; return x1 - x0; };
        const names = ["The pin", ...NAMES]; for (let k = 0; k < 4; k++) {
            if (wide) { const q = names[k].split(", "); q.forEach((t, i) => text(t + (i < q.length - 1 ? "," : ""), 16, mid(k) + (i - (q.length - 1) / 2) * size * 1.25, c.text, "left", 600)); } else text(names[k], 10, head + lane * k + size * .9, c.text, "left", 600);
            if (k) { g.lineWidth = 1.5; g.strokeStyle = c.line2; g.beginPath(); g.moveTo(X(from), mid(k)); g.lineTo(X(end), mid(k)); g.stroke(); }
        }
        // The pin.
        const hi = mid(0) - lane * .22, lo = mid(0) + lane * .22, inside = all.map((t, i) => [rel(t), i % 2 === 0]).filter(q => q[0] <= end && q[0] > from), before = all.filter(t => rel(t) <= from).length % 2 === 1; text("1", L - 12, hi, c.text2, "center", 600, size * .9); text("0", L - 12, lo, c.text2, "center", 600, size * .9);
        g.beginPath(); let y = before ? lo : hi; g.moveTo(X(from), y); for (const [t, on] of inside) { g.lineTo(X(t), y); y = on ? lo : hi; g.lineTo(X(t), y); } g.lineTo(X(end), y); g.lineWidth = 2.5; g.strokeStyle = c.text; g.stroke();
        // Every change counts.
        const seen = a => a.map(rel).filter(t => t > from && t <= end); for (const t of seen(all.filter((_, i) => i % 2 === 0))) dot(X(t), mid(1));
        // Wait for quiet, then look.
        for (const b of T.bursts) { if (rel(b.look) < from || rel(b.from) > end) continue; bar(rel(b.from), rel(b.last), mid(2), c.cold, .22); const q = bar(rel(b.last), rel(b.look), mid(2), c.cold, .5), t = `${fmt(wait, 1)} ms of quiet`; F(600, size * .92); if (q > g.measureText(t).width + 16) text(t, X(rel(b.last)) + q / 2, mid(2), c.text, "center", 600, size * .92); }
        for (const b of T.bursts) if (b.counts && rel(b.look) > from && rel(b.look) <= end) dot(X(rel(b.look)), mid(2));
        // Count at once, then look away.
        for (const [a, b] of T.away) { if (rel(b) < from || rel(a) > end) continue; const q = bar(rel(a), rel(b) - 2 * (end - from) / (w - L - R), mid(3), c.text3, .3), t = "looks away"; F(600, size * .92); if (q > g.measureText(t).width + 30) text(t, X(Math.max(rel(a), from)) + q / 2, mid(3), c.text, "center", 600, size * .92); }
        const away = M.countThenLookAway(all, wait).counts; for (const t of seen(away)) dot(X(t), mid(3));
        T.counts.forEach((q, k) => text(String(q[at].length), w - R / 2, mid(k + 1), q[at].length === 1 ? c.text : c.emberText, "center", 700, size * 1.35));
        // The time.
        const y0 = head + 4 * lane + 4, step = { 5: 1, 10: 2, 20: 5, 50: 10, 120: 20, 250: 50 }[end]; g.lineWidth = 1.5; g.strokeStyle = c.axis; g.beginPath(); g.moveTo(X(from), y0); g.lineTo(X(end), y0); g.stroke(); for (let t = 0; t <= end; t += step) { g.beginPath(); g.moveTo(X(t), y0); g.lineTo(X(t), y0 + 5); g.stroke(); text(String(t), X(t), y0 + size * .95 + 3, c.text2, "center"); } if (wide) text("Milliseconds", 16, y0 + size * .95 + 3, c.text2, "left", 500); else text("milliseconds after the first touch", X(end), y0 + size * 2.4 + 2, c.text2, "right", 500);
    }
    globalThis.lab.wait = { get sums() { return T.sums; }, get need() { return need; } }; load();
}

/* ---- Your numbers: a histogram ---- */

function data() {
    const ui = build("data"); let mine = (setup.my || "").split("_").filter(Boolean).map(Number).filter(v => v >= 0), extra = (setup.my2 || "").split("_").filter(Boolean).map(Number).filter(v => v >= 0), own = mine.length > 0, second = extra.length > 0, width = 0, sets, view = "bars", rounds = 0, hits = 0, lastTeams = []; const did = new Set();
    const chartBox = el("div", "hists", ui.body), crowd = el("div", "crowd", ui.body), sample = el("div", "sample", ui.body); let charts = [];
    { const p = el("pre", "", sample); p.textContent = "$ python3 bounce.py 5\nPress and let go, 5 times.\npress  1     7 changes     1.32 milliseconds\npress  2     3 changes     0.48 milliseconds\npress  3     5 changes     2.40 milliseconds\npress  4     9 changes     3.05 milliseconds\npress  5     3 changes     0.71 milliseconds\n"; el("mark", "", p, "For the lab: 1.32 0.48 2.40 3.05 0.71"); el("p", "", sample, "An example. The marked line is the one to copy."); }
    const src = which(el("div", "", hand), [["own", "Own"]], own ? "own" : sw.id, v => { own = v === "own"; second = false; did.add("switch"); fresh(); });
    const form = el("form", "panel paste", hand), l = el("label", "", form, "Paste what bounce.py printed"), t = el("textarea", "", form), row = el("div", "row tight", form), say1 = el("span", "quiet", row); l.htmlFor = t.id = "mine"; Object.assign(t, { rows: 3, spellcheck: false, placeholder: "For the lab: 1.63 1.18 0.64" });
    const use = button(row, "Use them", () => take(false), "ember"), add = button(row, "Add as more", () => take(true)); row.append(say1); form.addEventListener("submit", e => { e.preventDefault(); take(false); });
    const wordBox = el("div", "", hand); words(wordBox, () => { second = false; fresh(); });
    const acts = el("div", "row tight acts", hand), next = button(acts, "Twenty more", () => { second = true; view = "bars"; did.add("more"); draw(); }, "ember"), many = button(acts, "100 teams", () => { rounds++; lastTeams = M.teams(sw.id, word, 100, 20, 20, rounds); hits += lastTeams.filter(Boolean).length; view = "teams"; did.add("teams"); draw(); });
    const stats = el("div", "stats", hand), sm = stat(stats, "Middle", { unit: "ms", tone: "cold" }), sl = stat(stats, "Longest", { unit: "ms", tone: "live" }), so = stat(stats, "Over the wait", { digits: 0 }), of = el("small", "", so.root.querySelector(".stat-value"));
    const panel = el("div", "panel", hand), wide = choice(panel, "Width of a bar in milliseconds", [["0.25", "0.25"], ["0.5", "0.5"], ["1", "1"], ["2", "2"], ["5", "5"]], "", v => { width = +v; view = "bars"; keep({ bar: v }); draw(); }); wide.root.style.marginBottom = "10px";
    slider(panel, "The wait", { min: 0.1, max: 100, step: 0.1, value: wait, digits: 1, unit: "ms", log: true }, v => { wait = v; view = "bars"; did.add("wait"); keep({ wait: v === 1 ? null : v }); draw(); });
    const check = tasks(ui.steps, [
        { text: "Pick a switch, or paste the numbers of your own.", done: () => did.has("switch") || did.has("own") },
        { text: "Set the wait to your choice. How many presses bounce longer?", done: () => did.has("wait") },
        { text: "Will twenty more presses have a longer one? Say it, then add them.", done: () => did.has("more") },
        { text: "Let 100 teams do the same. How many find a longer one?", hint: "Pick one of the four switches for this.", done: () => did.has("teams") },
        { text: "Why does it come out at about half?" },
    ], { keep: true });
    const table = new Readings(ui.table, { title: "In numbers", file: "bounce", removable: false, tools: ["copy", "save"], empty: "Paste your numbers first.", columns: [{ key: "s", name: "presses" }, { key: "m", name: "middle" }, { key: "l", name: "longest" }, { key: "o", name: "over", csv: "over the wait", digits: 0 }] });

    function take(more) {
        const q = M.numbers(t.value).filter(v => v >= 0 && v < 10000).slice(0, 1000); if (!q.length) { say1.textContent = "No numbers found."; return; }
        if (more && mine.length) { extra = q; second = true; did.add("more"); } else { mine = q; extra = []; second = false; } did.add("own"); t.value = ""; say1.textContent = `${q.length} presses`; say(say1.textContent, true); const link = q => q.length && q.length <= 200 ? q.join("_") : null; keep({ my: link(mine), my2: link(extra) }); width = 0; fresh(true);
    }
    function fresh(same) { if (!same) width = 0; rounds = hits = 0; view = "bars"; if (own && !same) second = extra.length > 0; form.hidden = !own; wordBox.hidden = own; acts.hidden = own; add.disabled = !mine.length; keep(own ? {} : { my: null, my2: null }); if (!own) { mine = []; extra = []; } draw(); }
    let made = {}; const both40 = () => { const key = sw.id + " " + word; if (made.key !== key) made = { key, all: M.presses(sw.id, word, 40).map(p => p.long) }; return made.all; };
    function draw() {
        const a = own ? mine : both40().slice(0, 20), b = !second ? null : own ? extra : both40().slice(20); sets = b ? [a, b] : [a]; const both = sets.flat(), topAll = M.longest(both);
        chartBox.hidden = view !== "bars" || !a.length; crowd.hidden = view !== "teams"; sample.hidden = !!a.length; next.disabled = second;
        sm.set(M.middle(both)); sl.set(topAll); so.set(both.length ? M.over(both, wait) : null); of.textContent = both.length ? `of ${both.length}` : ""; const names = [`1 to ${a.length}`, b ? `${a.length + 1} to ${a.length + b.length}` : ""]; table.set(a.length ? sets.map((q, i) => ({ s: names[i], m: M.middle(q), l: M.longest(q), o: M.over(q, wait) })) : []);
        if (!a.length) { ui.tell("Run bounce.py, copy its last line and paste it here."); chartBox.hidden = true; check(); return; }
        if (view === "teams") { crowdDraw(); check(); return; }
        const ax = M.axis(Math.max(topAll * 1.04, Math.min(wait * 1.12, topAll * 3), 1)); if (!width) { width = +(setup.bar && !own ? setup.bar : 0) || [0.25, 0.5, 1, 2, 5].find(v => ax.end / v <= 24) || ax.end / 20; } if (ax.end / width > 80) width = [0.25, 0.5, 1, 2, 5].find(v => ax.end / v <= 80) || ax.end / 40; wide.set(String(width));
        const hs = sets.map(q => M.bars(q, width, ax.end)), high = Math.max(...hs.flat().map(q => q[2])), yStep = high <= 6 ? 1 : high <= 12 ? 2 : high <= 30 ? 5 : high <= 60 ? 10 : 50, yTop = Math.ceil((high * (sets.length > 1 ? 1.3 : 1.16)) / yStep) * yStep;
        if (charts.length !== sets.length) { chartBox.replaceChildren(); charts = sets.map((q, i) => new Chart(el("div", "", chartBox), { x: { min: 0, max: ax.end, step: ax.step }, y: { min: 0, max: yTop, step: yStep, digits: 0 }, label: "" })); }
        charts.forEach((c, i) => {
            const q = sets[i], far = M.longest(q), end = i === sets.length - 1; Object.assign(c.x, { max: ax.end, step: ax.step, name: end ? "How long a press bounces" : "", unit: end ? "ms" : "" }); Object.assign(c.y, { max: yTop, step: yStep, name: `Presses ${names[i]}` }); c.label = `Histogram of ${q.length} presses, bars of ${width} milliseconds. The longest is ${fmt(far, 2)} milliseconds.`;
            const close = Math.abs(wait - far) < ax.end * .2, inside = wait <= ax.end; c.layers = [{ kind: "bars", points: hs[i].filter(v => v[2]), color: i ? "ember" : "cold", alpha: .85 }, { kind: "vline", x: far, color: "text", wide: 2, name: `longest ${ms(far)}`, align: far > ax.end * (stage.clientWidth > 560 ? .8 : .6) ? "right" : "left" }, ...(inside ? [{ kind: "vline", x: wait, color: "text2", dash: [5, 5], wide: 2, name: `wait ${ms(wait, 1)}`, dy: (stage.clientWidth > 560 ? 14 : 12) * (close ? 2.5 : 1) + 6 }] : [])];
        });
        const n = M.over(both, wait), A = M.longest(a), B = b && M.longest(b), tail = n ? `${n} of ${both.length} bounce longer than your wait.` : `None of the ${both.length} bounces longer than your wait.`;
        ui.tell(b ? `The longest of the first ${a.length} is ${ms(A)}, of the next ${b.length} ${ms(B)}. ${tail}` : `Half of the ${a.length} presses bounce shorter than ${ms(M.middle(a))}. The longest takes ${ms(A)}.`, !n ? "good" : ""); check();
    }
    function crowdDraw() {
        crowd.replaceChildren(); const n = rounds * 100, head = el("p", "crowd-head", crowd); el("b", "", head, `${hits} of ${n}`); el("span", "", head, " teams found a longer one in their second twenty.");
        const g = el("div", "crowd-grid", crowd); g.setAttribute("role", "img"); g.setAttribute("aria-label", `The last 100 teams: ${lastTeams.filter(Boolean).length} found a longer one.`); for (const v of lastTeams) el("i", v ? "on" : "", g);
        el("p", "crowd-foot", crowd, "One square is one team with switch " + sw.id + ". Orange: the longest bounce of all forty presses came in the second twenty."); many.textContent = "100 more"; ui.tell(`Each team presses twenty times, and then twenty times more.`);
    }
    globalThis.lab.data = { get sets() { return sets; }, get hits() { return [hits, rounds * 100]; } }; if (setup.next === "1") { second = true; } fresh();
}

const DO = { press: pressing, wait: waiting, data };
function go(what) { keep({ do: what === "press" ? null : what }); DO[what](); }
globalThis.lab = { controls, M };
go(DO[setup.do] ? setup.do : "press");
