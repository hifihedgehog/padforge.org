/* The names lab: one small game and four controllers. The game listens to numbers, and the same button has another number on
   another controller. Five things to do: play and see it fail, repair it with a table, let the volunteers' list do that work,
   count the tables, and look at the numbers of a controller of your own. */

import { Controls } from "../lib/input.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, tasks, top, say } from "../lib/ui.js";
import { calm, colors, sharpCanvas } from "../lib/look.js";
import { LINES, FOUR, TITLE, MORE, PLACES, placeOf, WEB, TEN, read, number, wordFor, does, tables } from "./model.js";
import { ART, padView, thumb } from "./pads.js";
import { Game } from "./game.js";

const controls = new Controls(); top(controls);
const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), FIVE = ["a", "b", "x", "y", "start"], ROUND = FIVE.slice(0, 4), DO = [["play", "Play"], ["repair", "Repair"], ["list", "List"], ["count", "Count"], ["yours", "Yours"]];
const line = Object.fromEntries(FOUR.map(k => [k, read(LINES[k])])); line.other = read(MORE[0]);
const first = () => ({ jump: 0, pause: 7 });

/* pad: the controller in hand, one of the four, "other" (another line) or "mine" (a real one, with its raw numbers). wish: the place that
   should jump. seen: what a place of a controller sent. did: what already worked with the numbers that are set now. */
const S = { doing: "play", pad: FOUR.includes(setup.with) ? setup.with : "xbox360", rule: first(), table: Object.fromEntries([...FOUR, "mine"].map(k => [k, first()])), base: null, wish: "a", word: { jump: "a", pause: "start" }, seen: {}, did: {}, last: null, tested: null, busy: false };
let leave = [], ui = null, game = null, view = null, check = () => { };
const hear = (what, fn) => leave.push(controls.on(what, fn)), wait = ms => new Promise(r => setTimeout(r, ms));

/* ---- a real controller, with the numbers just as the browser gives them ---- */

const real = () => { try { const all = [...navigator.getGamepads()].filter(p => p && p.connected); return all.find(p => "real:" + p.index === controls.source.id) || all[0] || null; } catch { return null; } };
const mine = p => ({ name: p.id, standard: p.mapping === "standard", count: p.buttons.length });
let held = new Set();
function raw() {
    const p = real(); if (!p || S.pad !== "mine") return;
    p.buttons.forEach((b, i) => {
        if (b.pressed && !held.has(i)) { held.add(i); const key = p.mapping === "standard" ? Object.keys(WEB).find(k => WEB[k] === i) : null; act(placeOf(key) || null, { kind: "button", n: i, text: String(i) }); if (key) view?.show(key, 1); }
        else if (!b.pressed && held.has(i)) { held.delete(i); const key = Object.keys(WEB).find(k => WEB[k] === i); view?.show(key, 0); ui.quiet?.(i); }
    });
    ui.axes?.(p.axes);
}
controls.every(8, raw);                                         // a short press must not fall between two pictures of the screen

const L = () => S.pad === "mine" ? { sends: Object.fromEntries(real()?.mapping === "standard" ? Object.entries(WEB).map(([k, n]) => [k, { kind: "button", n, text: String(n) }]) : []) } : line[S.pad];
const art = () => S.pad === "other" ? (/Switch 2 Pro/.test(line.other.name) ? "switch" : "plain") : S.pad in ART ? S.pad : "plain", title = k => TITLE[k] || (k === "mine" ? "Yours" : line.other.name);
const ruleNow = () => S.doing === "repair" ? S.table[S.pad] || first() : S.doing === "list" ? { jump: number(L(), S.word.jump), pause: number(L(), S.word.pause) } : S.rule;

/* ---- the parts that Play, Repair, List and Yours share ---- */

function build(withPad = true) {
    for (const f of leave) f(); leave = []; for (const r of [stage, hand, notes]) r.replaceChildren(); game = view = null; S.did = {}; S.last = S.tested = null; S.busy = false; held = new Set();
    const word = el("div", "word", stage); word.setAttribute("aria-live", "polite");
    const u = ui = { word, top: el("div", "names-top", stage), tell(t, kind = "") { word.className = "word " + kind; word.textContent = t; } };
    if (withPad) { u.band = el("div", "names-band", stage); u.pad = el("div", "", stage); }
    choice(el("div", "", hand), "What to do", DO, S.doing, go).root.querySelector("legend").className = "vh";
    u.steps = el("div", "", notes);
    if (withPad) { hear("press", onPress); hear("release", k => { const p = PLACES.find(q => q.pad === k); if (p) view.show(p.key, 0); }); hear("source", () => { ui.refill?.(); }); }
    return u;
}

/* The way of a press, drawn as one line: the place, the number, the word of the list, what the game waits for. */
function band(p = null, s = null, what = null) {
    const b = ui.band; b.replaceChildren(); const way = () => el("i", "names-way", b), sign = p && ART[art()].print[p.key], list = S.doing === "list", r = ruleNow();
    const from = el("div", "names-from", b); el("b", "", from, p ? p.short : s ? "Some button" : "Press a button"); if (sign && sign !== p.short) el("span", "quiet", from, `marked ${sign}`);
    way(); el("div", "names-number" + (s ? " live" : ""), b, s ? s.text : "?"); way();
    if (list) { const w = s && (s.kind === "button" ? wordFor(L(), s.n) : p?.key); el("div", "names-letter", b, w || "?"); way(); }
    for (const [k, t] of [["jump", "jumps"], ["pause", "pauses"]]) { const q = el("div", "names-slot" + (what === k ? " hit" : ""), b); el("b", "", q, list ? S.word[k] : r[k] === null || Number.isNaN(r[k]) ? "?" : String(r[k])); el("span", "", q, t); }
}

/* Takes a controller in hand. */
function take(k) {
    S.pad = k; held = new Set(); game?.reset(); keep({ with: FOUR.includes(k) && k !== "xbox360" ? k : null });
    const has = key => key in L().sends; view = padView(ui.pad, art(), has, k === "mine" ? null : (p, down) => controls.play({ buttons: { [p.pad]: down } }));
    ui.pad.hidden = k === "mine" && !Object.keys(L().sends).length;                       // a pad with no known place has nothing to show
    band(); ui.took?.(); check(S);
}

function onPress(k) {
    const s = controls.source, p = PLACES.find(q => q.pad === k); if (S.pad === "mine" || !p) return;
    if (s.kind === "real" && !s.standard) { ui.tell("Your browser doesn't know your controller, so this page can't tell which place you pressed. Choose Yours to see its numbers."); return; }
    const q = L().sends[p.key]; if (!q) { ui.tell(`This controller has no ${p.short.toLowerCase()} in its line.`); return; }
    view.show(p.key, 1); act(p, q);
}

/* A number has arrived. */
function act(p, s) {
    const n = s.kind === "button" ? s.n : null, r = ruleNow(), what = game ? does(r, n) : null, came = what ? game[what]() : null; game?.wake();
    if (p && n !== null) S.seen[S.pad + " " + p.key] = n;
    const d = S.did[S.pad] ||= {}; if (came === "jumps" && p?.key === (S.doing === "list" ? S.word.jump : S.wish)) d.jump = true; if (what === "pause" && p?.key === "start") d.pause = true; if (came === "jumps" && p) d.by = p.key; if (p) (d.pressed ||= new Set()).add(p.key);
    S.last = { pad: S.pad, key: p?.key || null, n, text: s.text, came };
    if (game) {
        const who = p ? `The ${p.name}` : "This button", w = S.doing === "list" && n !== null ? wordFor(L(), n) : null, so = came === "jumps" ? "The figure jumps." : came === "paused" ? "But the game is paused." : came === "pauses" ? "The game pauses. The same button goes on." : came === "goes on" ? "The game goes on." : null;
        ui.tell(s.kind === "axis" ? `${who} moved axis ${s.n}. The game listens to buttons, so nothing happens.` : s.kind === "hat" ? `${who} changed hat ${s.n}. The game listens to buttons, so nothing happens.`
            : w ? `${who} sent ${n}. The line says ${w}:b${n}, so it is ${w}. ${so || "The game doesn't wait for that."}` : `${who} sent ${n}. ${so || (Number.isFinite(r.jump) && Number.isFinite(r.pause) ? `The game waits for ${r.jump} and ${r.pause}, so nothing happens.` : "Nothing happens.")}`);
    }
    band(p, s, what); ui.pressed?.(p, s); ui.marks?.(); check(S);
}
const works = k => !!(S.did[k]?.jump && S.did[k]?.pause);

/* Presses a place for a moment, as a thumb would. */
async function tap(key) { const pad = placeOf(key).pad; controls.play({ buttons: { [pad]: 1 } }); await wait(90); controls.play({ buttons: { [pad]: 0 } }); }
/* Plays the two places on each of the four controllers and says how many can play. */
async function testAll(b) {
    if (S.busy) return; S.busy = b.disabled = true; let on = true; leave.push(() => { on = false; }); const jump = S.doing === "list" ? S.word.jump : S.wish;
    for (const k of FOUR) { S.did[k] = {}; take(k); ui.marks?.(); await wait(calm() ? 60 : 220); if (!on) return; await tap(jump); await wait(calm() ? 460 : 850); if (!on) return; await tap("start"); await wait(calm() ? 60 : 330); if (!on) return; if (game.paused) await tap("start"); await wait(calm() ? 30 : 150); if (!on) return; }
    const good = FOUR.filter(works); S.tested = { count: good.length, good, rule: { ...S.rule }, jump }; S.busy = b.disabled = false; ui.tell(good.length === 4 ? "All four controllers can play." : `${["None", "One", "Two", "Three"][good.length]} of the four controllers can play${good.length ? ": " + good.map(title).join(" and ") : ""}.`, good.length === 4 ? "good" : ""); say(ui.word.textContent); check(S);
}

/* The four pictures to choose from, and a real controller when there is one. */
function cards(root) {
    const f = el("fieldset", "names-cards", root); el("legend", "vh", f, "Controller"); const marks = {};
    ui.refill = () => {
        for (const q of [...f.querySelectorAll("label")]) q.remove(); const p = real();
        for (const k of [...FOUR, ...(S.pad === "other" ? ["other"] : []), ...(p ? ["mine"] : [])]) {
            const l = el("label", FOUR.includes(k) ? "" : "slim", f), i = el("input", "", l); i.type = "radio"; i.name = "names-pad"; i.value = k; i.checked = k === S.pad; const c = el("span", "names-card", l); if (FOUR.includes(k)) c.append(thumb(k)); const b = el("b", "", c, k === "mine" ? "Yours: " + controls.source.name.replace("Controller on the screen", "press a button") : title(k)); marks[k] = el("i", "names-ok", b); i.addEventListener("change", () => take(k));
        }
        ui.marks?.();
    };
    ui.marks = () => { for (const k in marks) { marks[k].textContent = works(k) ? " \u2713" : ""; } ui.record?.(); }; ui.refill();
    const old = ui.took; ui.took = () => { old?.(); for (const i of f.querySelectorAll("input")) i.checked = i.value === S.pad; };
}

/* What each place sent so far. It stays while the page is open. */
function record(root) {
    root.className = "panel names-record"; el("h2", "", root, "What each place sends"); const t = el("table", "table", root), h = el("tr", "", el("thead", "", t)); el("td", "", h);
    for (const k of FOUR) { const c = el("th", "", h); c.scope = "col"; c.append(thumb(k)); const n = el("span", "", c, { xbox360: "Xbox", ds4: "DS4", switch: "Switch", sidewinder: "Side" }[k]); if (k === "sidewinder") n.append(document.createElement("wbr"), "Winder"); }
    const b = el("tbody", "", t), at = {}; for (const key of FIVE) { const r = el("tr", "", b); el("th", "", r, placeOf(key).short).scope = "row"; for (const k of FOUR) at[k + " " + key] = el("td", "", r); }
    ui.record = () => { for (const q in at) { at[q].textContent = q in S.seen ? S.seen[q] : "\u2013"; at[q].classList.toggle("now", S.last && q === S.last.pad + " " + S.last.key); } }; ui.record();
}
const digits = (root, name, v, fn) => { const i = el("input", "field", root); i.type = "text"; i.inputMode = "numeric"; i.autocomplete = "off"; i.maxLength = 2; i.setAttribute("aria-label", name); i.value = v ?? ""; i.addEventListener("input", () => fn(/^\d+$/.test(i.value.trim()) ? +i.value : NaN)); i.addEventListener("focus", () => i.select()); i.addEventListener("mouseup", e => { e.preventDefault(); i.select(); }); return i; };      // Safari drops the selection when the button comes up
const five = k => FIVE.every(key => k + " " + key in S.seen);

/* ---- Play: one rule for every controller ---- */

function play() {
    const u = build(); game = new Game(u.top); lab.game = game; cards(el("div", "", hand)); record(el("div", "", notes));
    const p = el("div", "panel names-code", hand); el("h2", "", p, "What the game listens to");
    const field = (k, t) => { const r = el("p", "", p); r.append("Button "); const i = digits(r, `Button that ${t}`, S.rule[k], v => { S.rule[k] = v; S.did = {}; S.tested = null; band(); u.marks(); u.tell(says()); }); r.append(` ${t}.`); return i; }; field("jump", "jumps"); field("pause", "pauses");
    const says = () => Number.isFinite(S.rule.jump) && Number.isFinite(S.rule.pause) ? `Button ${S.rule.jump} jumps, button ${S.rule.pause} pauses.` : "Type a number for both.";
    const row = el("div", "row tight", p), t = button(row, "Test all four", () => testAll(t), "ember"); button(row, "0 and 7 again", () => { S.rule = first(); go("play"); });
    check = tasks(u.steps, [
        { text: "Press the bottom button, then Start. Start again goes on.", hint: "Click them, or use your controller.", done: () => works("xbox360") },
        { text: "Take the DualShock 4. Press the same two places.", done: () => S.did.ds4?.pressed?.has("a") && S.did.ds4.pressed.has("start") },
        { text: "Find its button that makes the figure jump.", done: () => S.did.ds4?.by && S.did.ds4.by !== "a" },
        { text: "Press the five places of the table on all four controllers.", done: () => FOUR.every(five) },
        { text: "Which pair of numbers works with the most controllers?", hint: "Type two, then press Test all four.", done: () => S.tested?.count === 2 },
    ], { keep: true });
    take(S.pad === "other" ? "xbox360" : S.pad); u.tell(says()); view.point(S.last ? null : "a"); const off = controls.on("press", () => { view.point(null); off(); }); leave.push(off);
}

/* ---- Repair: a line of numbers for each controller ---- */

function repair() {
    const u = build(); game = new Game(u.top); lab.game = game; S.base ||= structuredClone(S.table);
    const p = el("div", "panel names-repair", hand); el("h2", "", p, "The game's table"); const t = el("div", "names-rows", p), marks = {}, rows = {};
    for (const s of ["", "Jump", "Pause"]) el("span", "quiet", t, s);
    const changed = el("p", "names-changed", p), count = () => Object.keys(S.table).reduce((n, k) => n + ["jump", "pause"].filter(q => S.table[k][q] !== S.base[k][q]).length, 0), tellCount = () => { changed.innerHTML = ""; changed.append("Numbers changed for this wish: "); el("b", "", changed, String(S.changed = count())); };
    u.refill = () => {
        for (const q of [...t.children].slice(3)) q.remove();
        for (const k of [...FOUR, ...(real() ? ["mine"] : [])]) {
            const l = el("label", "", t), i = el("input", "", l); i.type = "radio"; i.name = "names-pad"; i.value = k; i.checked = k === S.pad; rows[k] = i; const c = el("span", "names-card row", l); if (FOUR.includes(k)) c.append(thumb(k)); el("b", "", c, title(k)); marks[k] = el("i", "names-ok", c); i.addEventListener("change", () => take(k));
            for (const [q, w] of [["jump", "Jump"], ["pause", "Pause"]]) digits(t, `${w}, ${title(k)}`, S.table[k][q], v => { S.table[k][q] = v; S.did[k] = {}; if (S.pad !== k) take(k); band(); u.marks(); tellCount(); }).dataset.of = k + " " + q;
        }
        u.marks();
    };
    u.marks = () => { for (const k in marks) marks[k].textContent = works(k) ? "\u2713" : ""; u.record?.(); }; u.took = () => { for (const k in rows) rows[k].checked = k === S.pad; };
    choice(p, "The player wants to jump with", [["a", "Bottom"], ["y", "Top"]], S.wish, v => { S.wish = v; S.base = structuredClone(S.table); S.did = {}; band(); u.marks(); tellCount(); u.tell(v === "y" ? "Now the top button should jump. Which numbers change?" : "Now the bottom button should jump. Which numbers change?"); });
    const b = button(el("div", "row tight", p), "Test all four", () => testAll(b), "ember"); record(el("div", "", notes));
    check = tasks(u.steps, [
        { text: "Give each controller numbers of its own, until all four can play.", hint: "Press the bottom button and Start, and type what they send.", done: () => S.wish === "a" && FOUR.every(works) },
        { text: "The player wants to jump with the top button. Choose Top and repair the table again.", done: () => S.wish === "y" && FOUR.every(works) },
        { text: "How many numbers did you change for this one wish? How many would it be with 20 controllers?", hint: "Say it, then check this step off yourself." },
    ], { keep: true });
    u.refill(); tellCount(); take(S.pad === "other" ? "ds4" : S.pad); u.tell("Now each controller has two numbers of its own.");
}

/* ---- List: a line that somebody has written already ---- */

function list() {
    const u = build(); game = new Game(u.top); lab.game = game; if (S.pad === "mine") S.pad = "ds4"; cards(el("div", "", hand));
    const p = el("div", "panel names-code", hand); el("h2", "", p, "What the game listens to");
    const pick = (k, t, keys) => { const r = el("p", "", p), s = el("select", "names-select", r); s.setAttribute("aria-label", `What ${t}`); for (const key of keys) { const o = el("option", "", s, `${key} (${placeOf(key).short.toLowerCase()})`.replace("start (start)", "start").replace("back (back)", "back").replace(/(left|right)shoulder \(.*/, "$1shoulder")); o.value = key; } s.value = S.word[k]; r.append(` ${t}.`); s.addEventListener("change", () => { S.word[k] = s.value; S.did = {}; band(); u.marks(); show(); }); };
    pick("jump", "jumps", ["a", "b", "x", "y", "leftshoulder", "rightshoulder"]); pick("pause", "pauses", ["start", "back"]);
    const row = el("div", "row tight", p), t = button(row, "Test all four", () => testAll(t), "ember");
    const more = el("select", "names-select", el("p", "", p)); more.setAttribute("aria-label", "Another line"); for (const [v, w] of [["", "Load another line"], ...MORE.map((m, i) => [String(i), read(m).name]), ["own", "Paste a line of your own"]]) { const o = el("option", "", more, w); o.value = v; }
    const use = l => { line.other = l; S.did.other = {}; S.pad = "other"; u.refill(); take("other"); u.tell(`${l.name}: its line does the work of the table.`); };
    more.addEventListener("change", () => { box.hidden = more.value !== "own"; if (more.value === "own") area.focus(); else if (more.value) use(read(MORE[+more.value])); });
    const q = el("div", "panel names-line", notes), head = el("h2", "", q), means = el("p", "quiet", q, "a, b, x and y are places: bottom, right, left and top. b0 is button 0."), text = el("p", "names-text", q), box = el("form", "", q); box.hidden = true; const area = el("textarea", "", box); area.rows = 4; area.spellcheck = false; area.setAttribute("aria-label", "One line of the list"); area.placeholder = "030000004c05\u2026,Name,a:b1,b:b2,\u2026"; el("button", "small", box, "Use this line").type = "submit";
    box.addEventListener("submit", e => { e.preventDefault(); const l = read(area.value); if (l) use(l); else u.tell("That is no line of the list. It starts with 32 signs from 0 to f, then come a name and pieces such as a:b0.", "bad"); });
    const show = () => { const l = L(); head.textContent = l.name; text.replaceChildren(); el("span", "names-id", text, l.id + ","); text.append(document.createElement("wbr"), l.name + ","); for (const [k, v] of l.fields) { const s = el("span", "field-of" + (S.last?.pad === S.pad && S.last.key === k ? " hit" : k === S.word.jump || k === S.word.pause ? " want" : ""), text, `${k}:${v}`); s.after(",", document.createElement("wbr")); } };
    const old = u.took; u.took = () => { old?.(); show(); }; u.pressed = show;
    check = tasks(u.steps, [
        { text: "Press the four round buttons. Which letter has each place?", done: () => { const d = S.did[S.pad]?.pressed; return d && ROUND.every(k => d.has(k)); } },
        { text: "Switch Pro: press the button marked B. What does the list call it?", done: () => S.did.switch?.pressed?.has("a") },
        { text: "Let the top button jump. Change one word, then test all four.", done: () => S.tested?.count === 4 && S.tested.jump === "y" },
        { text: "Load another line. Can that controller play too?", done: () => works("other") },
    ], { keep: true });
    take(S.pad); u.tell("The game waits for a and start. The line says which number that is.");
}

/* ---- Count: a table for each pair, or one pad in the middle ---- */

function count() {
    const u = build(false), C = S.count ||= { games: 1, pads: 4, middle: false, added: { apart: false, middle: false }, fresh: false }; let ask = () => { };
    const st = el("div", "stats", hand), sg = stat(st, "Games", { digits: 0 }), sp = stat(st, "Controllers", { digits: 0 }), sn = stat(st, "Tables", { digits: 0, tone: "live" }), p = el("div", "panel", hand);
    const g = slider(p, "Games", { min: 1, max: 40, step: 1, value: C.games }, v => { C.games = v; C.fresh = false; all(); }), k = slider(p, "Controllers", { min: 1, max: 40, step: 1, value: C.pads }, v => { C.pads = v; C.fresh = false; all(); });
    const m = toggle(p, "One imagined pad in the middle", C.middle, v => { C.middle = v; C.fresh = false; all(); }), row = el("div", "row tight names-add", p); button(row, "Add a controller", () => { if (C.pads >= 40) return; C.pads++; C.fresh = true; C.added[C.middle ? "middle" : "apart"] = true; k.set(C.pads); all(); }, "ember"); button(row, "Add a game", () => { if (C.games >= 40) return; C.games++; C.fresh = false; g.set(C.games); all(); });
    const why = el("p", "quiet", p, ""), n = () => tables(C.games, C.pads);
    check = tasks(u.steps, [
        { text: "One game, four controllers. Each line is one table. Now guess: how many tables do 10 games need for 20 controllers?", hint: "Say a number first. Then set both.", done: () => C.games === 10 && C.pads === 20 && !C.middle },
        { text: "Put one imagined pad in the middle. How many tables are left?", done: () => C.games === 10 && C.pads === 20 && C.middle },
        { text: "A new controller comes out. Press Add a controller, with the pad in the middle and without it.", done: () => C.added.apart && C.added.middle },
        { text: "Find a case that takes more tables with the pad in the middle than without it.", done: () => C.middle && n().middle > n().apart },
    ], { keep: true });
    function all() {
        const { apart, middle } = n(), t = C.middle ? middle : apart; sg.set(C.games); sp.set(C.pads); sn.set(t);
        const G = `${C.games} ${C.games === 1 ? "game" : "games"}`, P = `${C.pads} ${C.pads === 1 ? "controller" : "controllers"}`, T = `${t.toLocaleString("en-US")} ${t === 1 ? "table" : "tables"}`;
        u.tell(C.middle ? `${G} plus ${P}: ${T}` : `${G} times ${P}: ${T}`); why.textContent = C.fresh ? (C.middle ? "The new controller needs one table, its own." : `The new controller needs a table in every game: ${C.games}.`) : C.middle ? "Each controller has a table for the pad in the middle. Each game has one too." : "Each line is a table: this game with this controller."; ask(); check(S);
    }
    ask = sharpCanvas(u.top, (c, w, h) => {
        const q = colors(), l = w * 0.16, r = w * 0.84, mid = w / 2, high = h - 86, y = (i, all) => 60 + high * (all === 1 ? 0.5 : i / (all - 1)), lines = C.games * C.pads, big = Math.min(26, high / Math.max(C.games, C.pads) * 0.62), near = 26;
        c.lineWidth = lines > 400 ? 0.8 : lines > 80 ? 1.2 : 2;
        const draw = (x1, y1, x2, y2, hot, a) => { c.globalAlpha = a; c.strokeStyle = hot ? q.ember : q.cold; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); };
        if (C.middle) { for (let i = 0; i < C.games; i++) draw(l + near, y(i, C.games), mid - 58, h / 2, false, 0.8); for (let i = 0; i < C.pads; i++) draw(r - near, y(i, C.pads), mid + 58, h / 2, C.fresh && i === C.pads - 1, 0.8); }
        else { const a = Math.max(0.16, Math.min(0.8, 14 / Math.sqrt(lines) / 2)); for (let j = 0; j < C.pads; j++) { const hot = C.fresh && j === C.pads - 1; for (let i = 0; i < C.games; i++) draw(l + near, y(i, C.games), r - near, y(j, C.pads), hot, hot ? 1 : a); } }
        c.globalAlpha = 1;
        const pad = (x, y0, s, fill) => { c.fillStyle = fill; c.beginPath(); c.roundRect(x - s, y0 - s * 0.5, 2 * s, s * 0.8, s * 0.4); c.fill(); for (const d of [-1, 1]) { c.beginPath(); c.ellipse(x + d * s * 0.72, y0 + s * 0.16, s * 0.3, s * 0.56, -d * 0.35, 0, 7); c.fill(); } };
        for (let i = 0; i < C.games; i++) { c.fillStyle = q.text2; const s = Math.max(3, big / 2); c.beginPath(); c.roundRect(l - s, y(i, C.games) - s, 2 * s, 2 * s, s * 0.35); c.fill(); }
        for (let i = 0; i < C.pads; i++) pad(r, y(i, C.pads), Math.max(4, big * 0.62), C.fresh && i === C.pads - 1 ? q.ember : q.text2);
        if (C.middle) { pad(mid, h / 2, 46, q.ember); c.fillStyle = q.text; c.font = '600 15px "Segoe UI", system-ui, sans-serif'; c.textAlign = "center"; c.fillText("one imagined pad", mid, h / 2 + 62); }
        c.fillStyle = q.text2; c.font = '600 16px "Segoe UI", system-ui, sans-serif'; c.textAlign = "center"; c.fillText("Games", l, 28); c.fillText("Controllers", r, 28); c.textAlign = "left";
    });
    all();
}

/* ---- Yours: the raw numbers of a controller, beside the web's layout ---- */

function yours() {
    const u = build(); u.top.classList.add("names-raw"); cards(el("div", "", hand)); const seen = () => TEN.filter(k => S.seen[S.pad + " " + k] !== undefined || (L().sends[k] && L().sends[k].kind !== "button" && S.did[S.pad]?.pressed?.has(k)));
    const big = el("div", "names-big", u.top); el("span", "quiet", big, "Button"); const num = el("b", "", big, "\u2013"), at = el("span", "", big, ""), board = el("div", "names-board", u.top), dots = {}, axes = el("div", "names-axes", u.top), info = el("div", "panel names-info", hand);
    const q = el("div", "panel names-web", notes); el("h2", "", q, "The web's layout"); const sum = el("p", "", q, ""), t = el("table", "table", q), h = el("tr", "", el("thead", "", t)); for (const s of ["Place", "Web", "This one"]) el("th", "", h, s).scope = "col"; const b = el("tbody", "", t), cell = {}; for (const k of TEN) { const r = el("tr", "", b); el("th", "", r, placeOf(k).short).scope = "row"; el("td", "", r, String(WEB[k])); cell[k] = el("td", "", r); }
    const fill = () => { let same = 0, all = 0; for (const k of TEN) { const n = S.seen[S.pad + " " + k], s = L().sends[k], other = S.did[S.pad]?.pressed?.has(k) && s && s.kind !== "button"; if (n !== undefined || other) all++; if (n === WEB[k]) same++; cell[k].textContent = other ? s.text : n === undefined ? "\u2013" : n + (n === WEB[k] ? " \u2713" : ""); } sum.textContent = all ? `${same} of ${all} agree with the web's layout.` : "Press the ten places."; S.same = { pad: S.pad, same, all }; };
    const old = u.took; u.took = () => {
        old?.(); const p = real(), m = S.pad === "mine" && p ? mine(p) : null, l = L(), most = m ? m.count : Math.max(...Object.values(l.sends).filter(s => s.kind === "button").map(s => s.n)) + 1; board.replaceChildren(); axes.replaceChildren(); num.textContent = "\u2013"; at.textContent = "";
        for (let i = 0; i < most; i++) { const w = m ? (m.standard ? Object.keys(WEB).find(k => WEB[k] === i) : null) : wordFor(l, i), d = dots[i] = el("div", "names-dot", board); el("b", "", d, String(i)); el("span", "", d, w ? placeOf(w)?.short || (w === "guide" ? "Middle" : "Other") : ""); }
        info.replaceChildren(); el("h2", "", info, m ? "What your browser says" : "Where these numbers come from");
        if (m) { el("p", "names-id", info, m.name); el("p", "", info, m.standard ? "Its layout is \u201cstandard\u201d. The browser knows this controller and puts its buttons into the web's order." : "Its layout is empty. The browser doesn't know this controller, so a web page gets numbers and no places."); }
        else el("p", "", info, `From its line in the volunteers' list, for Windows: ${l.name}. ${p ? "Choose Yours to see your own controller." : "Have a controller? Plug it in and press a button on it."}`);
        fill();
    };
    u.axes = v => { if (axes.children.length !== Math.min(4, v.length)) { axes.replaceChildren(); for (let i = 0; i < Math.min(4, v.length); i++) { const d = el("div", "", axes); el("span", "", d, `Axis ${i}`); el("b", "", d, ""); } } v.slice(0, 4).forEach((x, i) => { const s = (x < -0.005 ? "\u2212" : "") + Math.abs(x).toFixed(2); const e = axes.children[i].lastChild; if (e.textContent !== s) e.textContent = s; }); };
    u.pressed = (p, s) => { num.textContent = s.text; big.classList.toggle("long", s.text.length > 2); at.textContent = p ? p.short : "no name for it"; for (const d in dots) dots[d].classList.toggle("on", s.kind === "button" && +d === s.n); u.tell(p ? `${p.short}: ${s.kind === "button" ? "button " + s.n : s.text}. The web's layout has ${WEB[p.key]}.` : `Button ${s.n}. This controller has no names in this browser.`); fill(); };
    hear("source", () => { if (real() && controls.source.kind === "real" && S.pad !== "mine" && !S.taken) { S.taken = true; u.refill(); take("mine"); } });
    u.band.hidden = true;
    check = tasks(u.steps, [
        { text: "Press the bottom button and Start. Which two numbers come?", done: () => { const d = S.did[S.pad]?.pressed; return d?.has("a") && d.has("start"); } },
        { text: "Press all ten places. How many agree with the web's layout?", done: () => seen().length === 10 },
        { text: "Which of the four controllers counts like the web's layout already?", done: () => S.same?.same === 10 && FOUR.includes(S.same.pad) },
    ], { keep: true });
    if (S.pad === "other") S.pad = "xbox360"; take(real() && controls.source.kind === "real" ? "mine" : S.pad); u.tell("These are the numbers a program gets. Press something.");
}

function go(k) { S.doing = k; keep({ do: k === "play" ? null : k }); ({ play, repair, list, count, yours })[k](); }
globalThis.lab = { controls, S, works };
go(DO.some(d => d[0] === setup.do) ? setup.do : "play");
