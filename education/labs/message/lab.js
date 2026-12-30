/* The message lab: two buttons can send any word. Four things to do with them: send letters with three codes, race the
   same word through all of them, let presses flip on the way, and invent a code. The numbers are in model.js. */

import { Controls } from "../lib/input.js";
import { Pad } from "../lib/pad.js";
import { Readings } from "../lib/readings.js";
import { calm } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, toggle, button, tasks, top, say, fmt } from "../lib/ui.js";
import { ABC, CODES, read, possible, over, cost, inEnglish, share, letter, sendMany, check, pack, unpack, own } from "./model.js";

const controls = new Controls(), stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), art = n => new URL(`../lib/art/${n}.webp`, import.meta.url).href;
top(controls);
let leave = [], act = {}, sent = [], races = [], flights = [];      // sent, races and flights outlive a change of the activity
const seen = new Set(), STEPS = {};
const spaced = p => [...p].join(" "), many = (n, one, more = one + "s") => `${n} ${n === 1 ? one : more}`, later = (fn, ms) => { const id = setTimeout(fn, ms); leave.push(() => clearTimeout(id)); return id; };

/* ---- the two big buttons ---- */

const play = el("div", "play"), pad = new Pad(el("div", "", play), controls, { sticks: [], buttons: ["a", "b", "x"], look: setup.pad || "xbox" }), keys = {};
{
    const row = el("div", "keys", play);
    for (const k of ["a", "b"]) {
        const b = keys[k] = el("button", "key " + k, row); b.type = "button"; b.setAttribute("aria-label", "Button " + k.toUpperCase());
        for (const down of ["", "-down"]) { const i = el("img", "key" + (down || "-up"), b); i.src = art(`key-${k}${down}`); i.alt = ""; i.width = 560; i.height = 517; i.draggable = false; }
        const go = on => { if (!!controls.screen.b[k] !== on) controls.play({ buttons: { [k]: on ? 1 : 0 } }); };
        b.addEventListener("pointerdown", e => { if (e.button) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* a finger that is gone already */ } go(true); });
        for (const n of ["pointerup", "pointercancel", "lostpointercapture", "blur"]) b.addEventListener(n, () => go(false));
        b.addEventListener("contextmenu", e => e.preventDefault());
        b.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); e.stopPropagation(); if (!e.repeat) go(true); } }); b.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); go(false); } });
    }
}
/* A press is shown for a moment even when a finger was quicker than the eye. */
// A slow computer draws few pictures a second. The controller is read more often than that, so a short press still counts.
controls.every(8, () => {});
controls.on("press", k => { if (keys[k]) { clearTimeout(keys[k].up); keys[k].classList.add("down"); keys[k].classList.remove("here"); act.press?.(k.toUpperCase()); } else if (k === "x") act.next?.(); });
controls.on("release", k => { if (keys[k]) keys[k].up = setTimeout(() => keys[k].classList.remove("down"), 90); });

/* The letters A and B work everywhere on the page, the space bar and Enter where they have no other job. */
const free = t => t === document.body || t.matches?.("input[type=radio]");
addEventListener("keydown", e => {
    const k = e.key.toLowerCase(); if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.("input[type=text], textarea, select")) return;
    if (k === "a" || k === "b") { if (!e.repeat) controls.play({ buttons: { [k]: 1 } }); } else if ((k === " " || k === "enter") && free(e.target)) act.next?.(); else return;
    e.preventDefault();
});
addEventListener("keyup", e => { const k = e.key.toLowerCase(); if ((k === "a" || k === "b") && controls.screen.b[k]) controls.play({ buttons: { [k]: 0 } }); });

/* ---- what every activity has ---- */

const myRows = () => { const r = unpack(setup.my); return r.length ? r : ["YES", "NO", "HELP", "WAIT"].map(n => [n, ""]); };
const mine = () => own(unpack(setup.my)), codeNow = () => (setup.by === "my" ? mine() : CODES[setup.by]) || CODES.count, gap = () => { const g = setup.gap === undefined ? 2 : +setup.gap; return g > 0 ? Math.min(6, Math.max(0.5, g)) * 1000 : 0; };

function build({ playing = true } = {}) {
    for (const f of leave) f(); leave = []; act = {}; for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("div", "word", stage), body = el("div", "code", stage);
    choice(hand, "What to do", [["send", "Send"], ["race", "Race"], ["noise", "Noise"], ["invent", "Invent"]], doing, go).root.classList.add("doing");
    if (playing) hand.append(play);
    return { word, body, steps: el("div", "", notes), table: el("div", "", notes),
        tell(text, kind = "", more) { word.className = "word " + kind; word.replaceChildren(); el("span", "", word, text); more?.(word); say(text); } };
}
function codes(root) { const m = mine(); choice(root, "The code", [...Object.values(CODES), ...(m ? [m] : [])].map(c => [c.id, c.name]), codeNow().id, v => { keep({ by: v === "count" ? null : v }); go(doing, ".codes"); }).root.classList.add("codes"); }

/* The steps stay ticked when an activity starts again with another code or word. */
function tryThis(ui, id, list) {
    const s = STEPS[id] ||= (root => ({ root, check: tasks(root, list) }))(el("div", "")); ui.steps.replaceWith(s.root);
    return state => { for (let i = 0; i < list.length; i++) s.check(state); };
}

/* The paper tape. A group is one letter: { c, p } and, on the way through noise, which presses flipped. */
function tapeOn(root, before, { hide = false, long = false, name = "The tape" } = {}) {
    const box = el("div", "tape" + (hide ? " big" : ""), null), run = el("div", "tape-run", box); root.insertBefore(box, before); run.setAttribute("role", "img"); run.tabIndex = 0;
    let small = false; const group = g => {
        const d = el("div", "group" + (g.by3 ? " small by3" : small && g.code === "count" ? " small" : "") + (g.bad ? " bad" : "") + (g.open ? " open" : ""), run); el("b", "", d, hide ? "?" : g.c ?? "?"); const s = el("span", "", d); for (const k of g.p) el("i", k.toLowerCase(), s, k);
        if (g.open && g.wait) { const w = el("span", "ring", d); w.style.setProperty("--gap", g.wait + "ms"); w.innerHTML = '<svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="14"/><circle cx="18" cy="18" r="14"/></svg>'; }
    };
    return { run, set(list, empty = "Your presses come here.") {
        run.replaceChildren(); let last = ""; small = long || list.some(g => g.code === "count" && g.p.length > 8); const mix = new Set(list.map(g => g.code)).size > 1;
        for (const g of list) { if (mix && g.code !== last) el("small", "", run, g.name); last = g.code; group(g); }
        if (!list.length) el("p", "", run, empty); run.scrollLeft = run.scrollTop = 1e6; run.setAttribute("aria-label", list.length ? `${name}: ${list.map(g => `${hide ? "" : g.c ?? "no letter"} ${spaced(g.p)}`).join(", ")}` : `${name} is empty`);
    } };
}

/* ---- the pictures of the codes. show(p) follows the presses, done(c, p, ok) shows what was sent, want(c) marks a letter ---- */

const place = (p, k) => (k = 2 ** (5 - p.length), parseInt([...p].map(q => q === "A" ? 0 : 1).join("") || "0", 2) * k);
const PICTURE = {
    count(root, tap) {
        const g = el("div", "boxes", root), b = ABC.map((c, i) => { const d = el("div", "box", g); el("b", "", d, c); el("span", "", d, String(i + 1)); d.addEventListener("pointerdown", () => tap(c)); return d; });
        return { show(p) { b.forEach((d, i) => { d.classList.toggle("on", i === p.length - 1); d.classList.toggle("was", i < p.length - 1); d.classList.remove("gone"); }); }, done(c, p, ok) { b.forEach((d, i) => { d.classList.remove("on", "was"); d.classList.toggle("gone", ok && ABC[i] === c); }); }, want(c) { b.forEach((d, i) => d.classList.toggle("want", ABC[i] === c)); } };
    },
    five(root, tap) {
        const box = el("div", "halves", root), foot = el("div", "left", root), side = ["a", "b"].map(k => { const h = el("div", "half " + k, box); el("div", "half-key", h, k.toUpperCase()); return el("div", "half-in", h); }), left = [32, 16, 8, 4, 2, 1].map(n => el("span", "", foot, String(n))); let wanted, wait;
        const fill = p => {
            const n = 2 ** (5 - p.length), at = place(p); box.className = "halves"; left.forEach((s, i) => s.classList.toggle("on", i === p.length));
            side.forEach((h, j) => { h.replaceChildren(); h.dataset.n = n / 2; for (let i = 0; i < n / 2; i++) { const c = ABC[at + j * n / 2 + i], d = el("b", c ? (c === wanted ? "want" : "") : "none", h, c || "\u00b7"); if (c) d.addEventListener("pointerdown", () => tap(c)); } });
        };
        fill("");
        /* The other half goes dark first, then the kept one opens up. */
        return { show(p) { clearTimeout(wait); if (!p || calm()) return fill(p); fill(p.slice(0, -1)); box.classList.add("keep-" + p.at(-1).toLowerCase()); wait = later(() => fill(p), 200); },
            done(c, p, ok) { clearTimeout(wait); fill(p.slice(0, -1)); box.classList.add("keep-" + p.at(-1).toLowerCase(), ok ? "found" : "other"); left.forEach((s, i) => s.classList.toggle("on", i === 5)); wait = later(() => fill(""), 1100); }, want(c) { wanted = c; for (const d of box.querySelectorAll("b")) d.classList.toggle("want", d.textContent === c); } };
    },
    morse(root, tap) {
        const box = el("div", "tree", root), S = "http://www.w3.org/2000/svg", all = new Map(), ways = new Map([...CODES.morse.map].map(([c, p]) => [p, c])); let now = "", kind = "on", wanted = "", svg;
        const paint = () => { for (const [p, g] of all) { const on = p && now.startsWith(p); for (const e of g) { e.classList.toggle("on", !!on); e.classList.toggle("at", p === now && !!p); e.classList.toggle("gone", p === now && kind === "gone"); e.classList.toggle("want", !!p && ways.get(p) === wanted); } } };
        function draw() {
            const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return; svg?.remove(); svg = document.createElementNS(S, "svg"); svg.setAttribute("viewBox", `0 0 ${w} ${h}`); svg.setAttribute("aria-hidden", "true"); box.append(svg); all.clear();
            const tight = w < 520, r4 = Math.min(26, w / 16 * (tight ? 0.78 : 0.44)), size = [0, 1.5, 1.32, 1.15, 1].map(k => Math.min(r4 * k, tight ? 21 : 40)), low = h - r4 - (tight ? 26 : 10), y = d => 16 + (low - 16) * [0, 0.25, 0.51, 0.76, 1][d], q = (n, a, t) => { const e = document.createElementNS(S, n); for (const k in a) e.setAttribute(k, a[k]); if (t) e.textContent = t; return e; };
            const at = p => { const d = p.length, i = d ? parseInt(p.replaceAll("A", "0").replaceAll("B", "1"), 2) : 0; return [8 + (i + 0.5) / 2 ** d * (w - 16), y(d) + (d === 4 && tight ? (i % 2 ? 22 : -14) : 0)]; };
            const lines = q("g", {}), dots = q("g", {}); svg.append(lines, dots); dots.append(q("circle", { class: "root", cx: w / 2, cy: 16, r: 9 }));
            const grow = p => { if (p.length === 4) return; for (const k of "AB") { const n = p + k, [x1, y1] = at(p), [x2, y2] = at(n), c = ways.get(n), g = q("g", { class: "node" + (c ? "" : " none") }), l = q("line", { x1, y1, x2, y2, class: k.toLowerCase() }); lines.append(l); g.append(q("circle", { cx: x2, cy: y2, r: c ? size[n.length] : 5 })); if (c) { g.append(q("text", { x: x2, y: y2, "font-size": size[n.length] * 1.12 }, c)); g.addEventListener("pointerdown", () => tap(c)); } dots.append(g); all.set(n, [l, g]); grow(n); } };
            grow(""); for (const [k, s] of [["A", -1], ["B", 1]]) { const [x, y0] = at(k), g = q("g", { class: "side " + k.toLowerCase() }), cx = w / 2 + (x - w / 2) * 0.55, cy = 16 + (y0 - 16) * 0.3 - 4; g.append(q("circle", { cx: cx + s * 4, cy, r: 14 }), q("text", { x: cx + s * 4, y: cy, "font-size": 17 }, k)); svg.append(g); } paint();
        }
        const o = new ResizeObserver(draw); o.observe(box); leave.push(() => o.disconnect()); draw();
        return { show(p) { now = p; kind = "on"; paint(); }, done(c, p, ok) { now = p; kind = ok ? "gone" : "on"; paint(); }, want(c) { wanted = c; paint(); } };
    },
    my(root, tap, code) {
        const g = el("div", "list" + (code.words ? " words" : ""), root), rows = [...code.map].map(([c, p]) => { const d = el("div", "entry", g); el("b", "", d, c); const s = el("span", "", d), i = [...p].map(k => el("i", k.toLowerCase(), s, k)); d.addEventListener("pointerdown", () => tap(c)); return { c, p, d, i }; });
        return { show(q) { for (const r of rows) { const yes = r.p.startsWith(q); r.d.classList.toggle("off", !yes); r.d.classList.toggle("on", !!q && r.p === q); r.d.classList.remove("gone"); r.i.forEach((e, n) => e.classList.toggle("hit", yes && n < q.length)); } }, done(c, p, ok) { this.show(""); for (const r of rows) r.d.classList.toggle("gone", ok && r.c === c); }, want(c) { for (const r of rows) r.d.classList.toggle("want", r.c === c); } };
    },
};

/* What the line on top says while a letter is on its way. */
const START = { count: "Press A a few times. Then wait.", five: "Is your letter on the A side or on the B side?", morse: "Find your letter in the tree. A goes left, B goes right.", my: "Choose from the list and press the code." };
function where(code, p) {
    const c = read(code, p), left = possible(code, p);
    if (code.id === "five") return `${32 >> p.length} places left. Which side now?`;
    if (code.id === "count") return c ? `${many(p.length, "press", "presses")}: ${c}. Wait, and it is sent.` : "That is past Z. Wait, then try again.";
    if (code.id === "morse") return c ? `You are at ${c}. Wait, and it is sent.` : "No letter stands here. Wait, then try again.";
    return !left.length ? "No code starts like this." : c ? `${c}. Wait, and it is sent.` : `Still possible: ${left.slice(0, 5).join(", ")}${left.length > 5 ? " and more" : ""}.`;
}

/* Sends one letter after the other with the presses of A and B. onLetter(c, p) hears of each one. */
function sender(ui, { groups, hide = false, right = c => c, onPress, onLetter }) {
    const code = codeNow(), tape = tapeOn(stage, ui.body, { hide, long: !!onPress }); let p = "", timer;
    const tap = c => { if (!p) ui.tell(code.id === "count" ? `${c} takes ${many(code.map.get(c).length, "press", "presses")} of A.` : `${c} is ${spaced(code.map.get(c))}.`); if (!s.fixed) pic.want(c); };
    const pic = hide ? null : PICTURE[code.id](ui.body, tap, code), s = { code, tape, pic, fixed: false };
    const paint = () => tape.set([...groups, ...(p ? [{ c: code.id === "five" ? null : read(code, p), p, code: code.id, name: code.name, open: true, wait: code.pause ? gap() : 0 }] : [])]);
    const end = () => { clearTimeout(timer); const q = p, c = read(code, q); p = ""; const g = { c, p: q, code: code.id, name: code.name }; groups.push(g); pic?.done(c, q, !!right(c)); onLetter(c, g); paint(); };
    act.press = k => {
        if (code.id === "count" && k === "B") return ui.tell("Count needs only A. One press is A, two are B.");
        if (p.length >= 40) return; p += k; clearTimeout(timer); onPress?.(k); if (over(code, p)) return end();
        pic?.show(p); ui.tell(hide ? "What does the tape say? Write it down." : where(code, p)); paint(); if (code.pause && gap()) timer = later(end, gap());
    };
    act.next = () => { if (p && code.pause) end(); };
    act.drop = () => { const had = p; p = ""; clearTimeout(timer); if (had) pic?.show(""); paint(); return had; }; paint();
    return s;
}
const NOTE = c => c.id === "five" ? "Five presses, and the letter is sent. No pause." : c.pause ? "" : "This code needs no pause.";

function pauseChoice(root) { const c = choice(root, "How long is a pause?", [["1", "1 s"], ["2", "2 s"], ["3", "3 s"], ["0", "Button only"]], setup.gap ?? "2", v => keep({ gap: v === "2" ? null : v })); c.root.classList.add("even"); return c; }

/* ---- Send: no task, any letter ---- */

function send() {
    const ui = build(), code = codeNow(), hide = setup.hide === "1", noun = code.words ? "word" : "letter"; if (setup.by === "my") sent = sent.filter(g => g.code !== "my" || code.map.has(g.c));
    codes(hand); const row = el("div", "row tight", hand), next = button(row, "Next " + noun, () => act.next(), "ember"); next.hidden = !code.pause; if (!code.pause) button(row, `Clear this ${noun}`, () => ui.tell(act.drop() ? `Its presses are gone. Send the ${noun} again.` : `No ${noun} is begun.`)); button(row, "Start over", () => { sent.length = 0; go("send"); });
    const panel = el("div", "panel", hand); toggle(panel, "Hide the letters", hide, v => { keep({ hide: v }); go("send", ".toggle"); }); if (code.pause) pauseChoice(panel); else el("p", "quiet", panel, NOTE(code));
    const ask = () => ui.tell(hide ? "What does the tape say? Write it down." : START[code.id]);
    const s = sender(ui, { groups: sent, hide, onLetter(c) { seen.add(code.id); s.pic?.want(""); steps(); ui.tell(hide ? "What does the tape say? Write it down." : c ? `${c} is on the tape. Send the next one.` : `Those presses are no ${noun}. Try again.`, c ? "" : "bad"); } });
    if (hide) { const h = el("div", "cover", ui.body); el("p", "", h, "The letters are hidden."); el("p", "", h, "Read the tape and write down what it says. Then show the letters."); }
    if (hide && sent.length > 2) seen.add("hidden");
    const steps = tryThis(ui, "send", [
        { text: "Press A a few times. Then wait. What comes out?", hint: "The big button, the A on your keyboard, or a controller.", done: () => sent.length > 0 },
        { text: "Send the first letter of your name with Count.", done: () => sent.filter(g => g.code === "count" && g.c).length > 1 },
        { text: "Pick Five. Send the same letter.", done: () => seen.has("five") },
        { text: "Pick Morse. Send it once more.", done: () => seen.has("morse") },
        { text: "Send your partner a short word. Then hide the letters. Can your partner read the tape?", done: () => seen.has("hidden") },
    ]); ui.table.className = "panel how"; el("h2", "", ui.table, "Ways to press"); const l = el("ul", "", ui.table); for (const [k, t] of [["A", "and"], ["B", "on the keyboard"]]) { const i = l.lastChild || el("li", "", l); el("kbd", "", i, k); i.append(" " + t + " "); }
    const i = el("li", "", l); el("kbd", "", i, "Space"); i.append(" for the next " + noun); el("li", "", l, "A, B and X on a controller"); keys.a.classList.toggle("here", !sent.length && code.id === "count"); steps(); ask();
}

/* ---- Race: one word, every code ---- */

/* The letters or words of a message, as far as the code has them. */
function message(code, usual) {
    if (code.words) { const w = (setup.word || "").toUpperCase().split(/[^A-Z]+/).filter(n => code.map.has(n)); return w.length ? w.slice(0, 8) : [...code.map.keys()].slice(0, 4).reverse(); }
    const w = [...(setup.word || usual).toUpperCase()].filter(c => code.map.has(c)).slice(0, 12); return w.length ? w : [...code.map.keys()].slice(0, 4);
}
const joined = (code, m) => m.join(code.words ? " " : "");
function wordField(root, code, items, offer) {
    const f = el("form", "words", root), now = joined(code, items); if (!code.words) for (const w of offer) { const b = button(f, w, () => { keep({ word: w }); go(doing); }); b.setAttribute("aria-pressed", w === now); }
    const l = el("label", "", f), q = el("input", "", l); q.type = "text"; q.maxLength = code.words ? 40 : 12; q.autocomplete = "off"; q.spellcheck = false; q.setAttribute("aria-label", code.words ? "Your message" : "Your own word"); q.placeholder = code.words ? "" : "Your word"; if (code.words || !offer.includes(now)) q.value = now; el("button", "", f, "Go").type = "submit";
    f.addEventListener("submit", e => { e.preventDefault(); const w = q.value.toUpperCase().replace(/[^A-Z ]/g, "").trim(); if (w) { keep({ word: w }); go(doing); } });
}

function race() {
    const ui = build(), code = codeNow(), items = message(code, "HELLO"), word = joined(code, items), least = cost(code, items), groups = []; let at = 0, presses = 0, mistakes = 0, start = null, all = "";
    const sp = stat(ui.stats = el("div", "stats"), "Presses", { digits: 0, tone: "live" }), sm = stat(ui.stats, "Mistakes", { digits: 0 }), st = stat(ui.stats, "Seconds", { digits: 0 }); hand.append(ui.stats); codes(hand);
    const row = el("div", "row tight", hand), next = button(row, code.words ? "Next word" : "Next letter", () => act.next(), "ember"); next.hidden = !code.pause; button(row, "Start over", () => go("race")); const panel = el("div", "panel", hand); wordField(panel, code, items, ["HELLO", "CAT"]);
    const tiles = w => { const t = el("span", "tiles" + (code.words ? " words" : ""), w); t.style.setProperty("--n", items.length); items.forEach((c, i) => el("b", i < at ? "ok" : i === at ? "now" : "", t, c)); };
    const table = new Readings(ui.table, { title: "Your races", file: "race", removable: false, empty: "Each word you send adds a row.", columns: [{ key: "word", name: "word" }, { key: "code", name: "code" }, { key: "presses", name: "presses", digits: 0 }, { key: "mistakes", name: "mistakes", digits: 0 }, { key: "seconds", name: "sec.", csv: "seconds", digits: 0 }] }); table.set(races); table.onChange = r => { races = r; };
    const goal = () => code.id === "count" ? `${items[at]}: press A ${many(code.map.get(items[at]).length, "time")}.` : code.id === "five" ? `${items[at]}: A side or B side?` : `Send ${items[at]}.`;
    const s = sender(ui, { groups, right: c => c === items[at], onPress(k) { start ??= performance.now(); all += k; sp.set(++presses); }, onLetter(c, g) {
        if (c === items[at]) at++; else { g.bad = true; sm.set(++mistakes); }
        if (at === items.length) return finish(); s.pic.want(items[at]); if (g.bad) ui.tell(c ? `That was ${c}. You need ${items[at]}. Send it again.` : `That was no ${code.words ? "word" : "letter"}. You need ${items[at]}.`, "bad", tiles); else ui.tell(goal(), "", tiles);
    } });
    const old = ui.tell; ui.tell = (t, k, more) => old(t, k, more || tiles); s.fixed = true;
    function finish() {
        const sec = Math.max(1, Math.round((performance.now() - start) / 1000)); act = {}; sm.set(mistakes); st.set(sec); start = null; table.add({ word, code: code.name, presses, mistakes, seconds: sec, all }); steps();
        old(`${word} took ${presses} presses with ${code.name}.` + (mistakes ? ` Without a mistake it takes ${least}.` : ""), "good"); later(result, calm() ? 0 : 700);
    }
    /* The tapes of all codes on one scale, so that their lengths can be compared. */
    function result() {
        ui.body.replaceChildren(); const list = [...Object.values(CODES), ...(mine() ? [mine()] : [])], got = list.map(c => [c, races.findLast(r => r.word === word && r.code === c.name)]).filter(([c, r]) => r || CODES[c.id]), max = Math.max(...got.map(([, r]) => r?.presses || 0)), box = el("div", "strips", ui.body);
        for (const [c, r] of got) { const l = el("div", "strip" + (r ? "" : " none") + (c.id === code.id ? " on" : ""), box); el("span", "", l, c.name); const t = el("div", "strip-in", l), p = el("div", "paper", t); if (r) { p.style.setProperty("--w", r.presses / max); for (const k of r.all) el("i", k.toLowerCase(), p); } el("b", "", t, r ? String(r.presses) : "?"); }
        const open = got.find(([, r]) => !r)?.[0], b = el("div", "row", ui.body); if (open) button(b, `Now with ${open.name}`, () => { keep({ by: open.id === "count" ? null : open.id }); go("race", ".codes"); }, "ember"); button(b, `${code.name} again`, () => go("race"));
        if (!open && !code.words && word !== "CAT") button(b, "Now CAT", () => { keep({ word: "CAT", by: null }); go("race", ".codes"); }, "ember"); b.querySelector("button").focus({ preventScroll: true });
    }
    hear("frame", (_, now) => { if (start) st.set(Math.floor((now - start) / 1000)); });
    const did = c => races.some(r => r.word === "HELLO" && r.code === c), steps = tryThis(ui, "race", [{ text: "Send HELLO with Count.", hint: "The clock starts with your first press.", done: () => did("Count") }, { text: "Send HELLO with Five.", done: () => did("Five") }, { text: "Send HELLO with Morse.", done: () => did("Morse") }, { text: "Which code took the fewest presses? Where did you make mistakes?" }, { text: "Guess how many presses CAT takes with each code. Then try it.", done: () => new Set(races.filter(r => r.word === "CAT").map(r => r.code)).size > 2 }]);
    sp.set(0); sm.set(0); st.set(0); s.pic.want(items[0]); steps(); ui.tell(goal());
}
const hear = (what, fn) => leave.push(controls.on(what, fn));

/* ---- Noise: a press flips on its way ---- */

function noise() {
    const ui = build({ playing: false }), code = codeNow(), items = message(code, "PLANT"), one = [5, 10, 20].includes(+setup.flip) ? +setup.flip : 10, thrice = setup.times === "3", word = joined(code, items), of100 = v => Math.round(v * 100); let result = null, picked = -1, flips = items.map(() => new Set());
    codes(hand); const panel = el("div", "panel", hand); choice(panel, "How often does a press flip?", [["20", "1 in 20"], ["10", "1 in 10"], ["5", "1 in 5"]], one, v => { keep({ flip: v === "10" ? null : v }); go("noise", ".often"); }).root.classList.add("even", "often"); toggle(panel, "Send each press three times", thrice, v => { keep({ times: v ? "3" : null }); go("noise", ".toggle"); });
    const p2 = el("div", "panel", hand); wordField(p2, code, items, ["PLANT", "HELLO"]); const fly = button(hand, "Send it 20 times", () => go20(), "ember wide"), stats = el("div", "stats", hand), sr = stat(stats, "Right", { tone: "live" }), sc = stat(stats, "Chance says", { tone: "cold" });
    const sky = el("div", "sky"), up = el("div", "flight", sky), down = el("div", "flight", sky), grid = el("div", "came" + (code.words ? " words" : "")); ui.body.classList.add("noisy"); ui.body.append(sky, grid); el("span", "", up, "Sent"); el("span", "", down, "Arrived");
    const t1 = tapeOn(up, null, { name: "Sent", long: true }), t2 = el("div", "tape", down), run = el("div", "tape-run", t2); run.setAttribute("role", "group"); run.setAttribute("aria-label", "What arrived. Arrow keys go from press to press, Enter flips one."); const view = c => ({ c, p: thrice ? [...code.map.get(c)].map(k => k + k + k).join("") : code.map.get(c), code: code.id, name: code.name, by3: thrice });
    t1.set(items.map(view)); t1.run.scrollLeft = 0; t1.run.addEventListener("scroll", () => { run.scrollLeft = t1.run.scrollLeft; }); run.addEventListener("scroll", () => { t1.run.scrollLeft = run.scrollLeft; });
    const now = () => items.map((c, i) => letter(code, c, flips[i], thrice));
    function arrived(focus) {
        const keep = run.scrollLeft, l = now(); run.replaceChildren(); l.forEach((q, i) => { const d = el("div", "group" + (code.id === "count" || thrice ? " small" : "") + (thrice ? " by3" : "") + (q.got === q.c ? "" : " bad"), run); el("b", "", d, q.got ?? "?"); const s = el("span", "", d); [...q.came].forEach((k, n) => { const b = el("button", "sign " + k.toLowerCase() + (flips[i].has(n) ? " flip" : ""), s, k); b.type = "button"; b.tabIndex = -1; b.setAttribute("aria-label", `${q.c}, press ${n + 1}: ${k}${flips[i].has(n) ? ", flipped" : ""}`); b.addEventListener("click", () => turn(i, n)); }); });
        const signs = [...run.querySelectorAll(".sign")]; (signs[focus ?? 0] || signs[0]).tabIndex = 0; if (focus !== undefined) signs[focus].focus({ preventScroll: true }); run.scrollLeft = keep;
        run.onkeydown = e => { const n = signs.indexOf(e.target), m = { ArrowRight: n + 1, ArrowLeft: n - 1, Home: 0, End: signs.length - 1 }[e.key]; if (n < 0 || !signs[m]) return; e.preventDefault(); signs[n].tabIndex = -1; signs[m].tabIndex = 0; signs[m].focus(); };
    }
    function turn(i, n) { flips[i].has(n) ? flips[i].delete(n) : flips[i].add(n); seen.add("tried"); choose(-1); const before = flips.slice(0, i).reduce((s, _, j) => s + view(items[j]).p.length, 0); arrived(before + n); const q = now()[i]; ui.tell(!flips[i].size ? `${q.c} arrives as ${q.c}.` : q.got === q.c ? `${q.c} still arrives as ${q.c}. Two of three are enough.` : `${q.c} arrives as ${q.got ?? "no letter"}.`, q.got === q.c ? "good" : "bad"); steps(); }
    function choose(n) { picked = n; [...grid.children].forEach((b, i) => b.setAttribute("aria-pressed", i === n)); if (n < 0) return; flips = result.runs[n].map(l => { const f = new Set(); [...l.sent].forEach((k, i) => { if (l.came[i] !== k) f.add(i); }); return f; }); arrived(); }
    function tellRun(n) { const bad = result.runs[n].filter(l => l.got !== l.c), f = flips.reduce((s, q) => s + q.size, 0); ui.tell(!bad.length ? (f ? `${many(f, "press", "presses")} flipped, and the message is still right.` : "Nothing flipped here.") : `${many(f, "press", "presses")} flipped. ${bad.slice(0, 2).map(l => `${l.c} became ${l.got ?? "no letter"}`).join(", ")}${bad.length > 2 ? " and more" : ""}.`, bad.length ? "bad" : "good"); }
    function go20() {
        const n = flights.filter(f => f.key === `${code.id} ${word} ${one} ${thrice}`).length + 1; result = sendMany(code, items, one, { thrice, seed: `${setup.code || CLASS} ${n}` }); grid.replaceChildren();
        result.runs.forEach((r, i) => { const b = el("button", "got", grid); b.type = "button"; b.style.setProperty("--i", i); r.forEach(l => { el(l.got === l.c ? "span" : "u", "", b, l.got ?? "?"); if (code.words) b.append(" "); }); b.setAttribute("aria-label", `Try ${i + 1}: ${r.map(l => l.got ?? "no letter").join(" ")}, ${r.filter(l => l.got === l.c).length} of ${r.length} right`); b.addEventListener("click", () => { seen.add("looked"); choose(i); tellRun(i); steps(); }); });
        const first = result.runs.findIndex(r => r.some(l => l.got !== l.c)); choose(Math.max(0, first)); const s = share(code, items, 1 / one, thrice), per = result.of === 100 ? result.right : of100(result.right / result.of);
        sr.set(`${result.right} of ${result.of}`); sc.set(`${Math.round(s * result.of)} of ${result.of}`); flights.push({ key: `${code.id} ${word} ${one} ${thrice}`, code: code.name + (thrice ? " x 3" : ""), flip: `1 in ${one}`, right: per, chance: of100(s), id: code.id, thrice }); table.set(flights);
        ui.tell(`${result.right} of ${result.of} ${code.words ? "words" : "letters"} arrived right.`); steps();
    }
    const table = new Readings(ui.table, { title: "Right, of 100", file: "noise", removable: false, empty: "Each try adds a row.", columns: [{ key: "code", name: "code" }, { key: "flip", name: "flips" }, { key: "right", name: "right", digits: 0 }, { key: "chance", name: "chance", digits: 0 }] }); table.set(flights); table.onChange = r => { flights = [...r]; };
    const steps = tryThis(ui, "noise", [{ text: "Tap one press on the lower tape. What does the letter turn into?", done: () => seen.has("tried") }, { text: "Pick Five and press Send it 20 times. How many letters arrive right?", done: () => flights.some(f => f.id === "five") }, { text: "Tap a word that went wrong. Which press flipped?", done: () => seen.has("looked") }, { text: "Pick Morse and send it 20 times. Why do more letters arrive right?", done: () => flights.some(f => f.id === "morse") }, { text: "Send each press three times. What does it cost?", done: () => flights.some(f => f.thrice) }]);
    act.press = k => { if (k === "A") go20(); }; act.next = null; arrived(); steps(); ui.tell(thrice ? "Every press goes out three times. Two of three count." : "Tap a press on the lower tape. It flips.");
    fly.title = "The same word, 20 times. The noise is made up, and the same for everybody."; if (!flights.length) el("p", "quiet hint", grid, "Or press Send it 20 times and let chance flip the presses.");
}
const CLASS = "lantern";                                          // the word behind the first noise, the same in every room

/* ---- Invent: a code of one's own ---- */

function invent() {
    const ui = build(), letters = setup.of === "letters" || unpack(setup.my).length > 8; let rows = myRows(), cur = 0; if (letters && rows.some(([n]) => n.length > 1)) rows = []; if (letters) { const m = new Map(rows); rows = ABC.map(c => [c, m.get(c) || ""]); } else if (!unpack(setup.my).some(([n]) => n.length > 1)) rows = ["YES", "NO", "HELP", "WAIT"].map(n => [n, ""]);
    const row = el("div", "row tight", hand), erase = button(row, "Erase", () => { rows[cur][1] = ""; fields[cur].code.value = ""; change(); }), nextB = button(row, "Next " + (letters ? "letter" : "word"), () => act.next(), "ember"); row.prepend(nextB); erase.setAttribute("aria-label", "Erase this code");
    const stats = el("div", "stats", hand), a = stat(stats, "Codes"), b = stat(stats, letters ? "Average" : "Presses", { digits: letters ? 2 : 0, tone: "live" }), c = stat(stats, "Longest", { digits: 0 });
    const panel = el("div", "panel", hand); choice(panel, "A code for", [["words", "Words"], ["letters", "26 letters"]], letters ? "letters" : "words", v => { keep({ of: v === "letters" ? v : null, my: null, by: setup.by === "my" ? null : setup.by }); go("invent", ".of"); }).root.classList.add("even", "of");
    const box = el("div", "mine" + (letters ? " letters" : ""), ui.body), fields = [];
    function line(i) {
        const d = el("div", "mine-row", box), f = { d }; if (letters) el("b", "", d, rows[i][0]); else { const w = f.name = el("input", "", d); w.type = "text"; w.value = rows[i][0]; w.maxLength = 10; w.autocomplete = "off"; w.spellcheck = false; w.setAttribute("aria-label", `Word ${i + 1}`); w.addEventListener("input", () => { w.value = w.value.toUpperCase().replace(/[^A-Z]/g, ""); rows[i][0] = w.value; change(); }); w.addEventListener("focus", () => pick(i)); }
        const q = f.code = el("input", "ab", d); q.type = "text"; q.value = rows[i][1]; q.maxLength = 12; q.autocomplete = "off"; q.spellcheck = false; q.setAttribute("autocapitalize", "characters"); q.setAttribute("aria-label", `Code of ${letters ? rows[i][0] : "word " + (i + 1)}`); q.addEventListener("input", () => { q.value = q.value.toUpperCase().replace(/[^AB]/g, ""); rows[i][1] = q.value; change(); }); q.addEventListener("focus", () => pick(i)); q.addEventListener("keydown", e => { if (e.key === "Enter") { e.preventDefault(); act.next(true); } }); d.addEventListener("pointerdown", () => pick(i)); fields.push(f);
    }
    rows.forEach((_, i) => line(i)); const add = letters ? null : button(el("div", "mine-add", ui.body), "Add a word", () => { rows.push(["", ""]); line(rows.length - 1); add.hidden = rows.length > 7; pick(rows.length - 1); fields.at(-1).name.focus(); }); if (add) add.hidden = rows.length > 7;
    const pick = i => { cur = i; fields.forEach((f, j) => f.d.classList.toggle("now", i === j)); };
    const link = () => { const u = new URL(location.href), h = new URLSearchParams({ by: "my", my: pack(rows) }); u.hash = h.toString(); return u.href; };
    function change() {
        const q = check(rows), n = rows.filter(([w]) => w).length, bad = new Set(q.alike.flatMap(x => x.slice(0, 2))), pair = q.alike.length ? [] : (q.begins[0] || []).slice(0, 2), full = own(rows); keep({ my: q.filled || !letters ? pack(rows) : null }); fields.forEach((f, i) => { f.d.classList.toggle("bad", bad.has(rows[i][0]) && !!rows[i][1]); f.d.classList.toggle("start", pair.includes(rows[i][0])); });
        a.set(`${q.filled} of ${n}`); b.set(letters ? (full ? inEnglish(full) : null) : q.presses); c.set(q.longest || null); const more = (l, t) => l.length > 1 ? ` ${many(l.length - 1, "more pair")} ${t}.` : "";
        if (q.alike.length) { const [x, y, p] = q.alike[0]; ui.tell(`${x} and ${y} are the same: ${spaced(p)}. Change one.` + more(q.alike, "too"), "bad"); }
        else if (q.begins.length) { const [x, y, p, r] = q.begins[0]; ui.tell(`${x} (${p}) is the beginning of ${y} (${r}). Your code needs pauses.` + more(q.begins, "like that")); }
        else if (!q.filled) ui.tell(letters ? "Give each letter a code of A and B." : "Give each word a code of A and B."); else if (q.filled < n) ui.tell(`${q.filled} of ${n} have a code. No two are alike.`); else ui.tell("No two can be mixed up, and your code needs no pause.", "good");
        use.disabled = copy.disabled = !full; if (letters) ours.textContent = full && inEnglish(full) ? fmt(inEnglish(full), 2) : "\u2013"; steps({ q, n });
    }
    act.press = k => { const r = rows[cur]; if (r[1].length > 11) return; r[1] += k; fields[cur].code.value = r[1]; change(); }; act.next = focus => { pick((cur + 1) % rows.length); fields[cur].d.scrollIntoView({ block: "nearest" }); if (focus === true) fields[cur].code.focus(); };
    const steps = tryThis(ui, letters ? "letters" : "words", letters ? [{ text: "Give short codes to letters you need often.", done: ({ q }) => q.filled > 5 }, { text: "Read the line on top. Is there a pair to repair?", done: ({ q }) => q.filled > 9 && !q.alike.length }, { text: "Give all 26 letters a code.", done: ({ q }) => q.filled === 26 && !q.alike.length }, { text: "Can you beat Five? Can you beat Morse?" }] : [{ text: "Give each word a code. Pick a row, then press A and B.", done: ({ q, n }) => q.filled === n }, { text: "Read the line on top. Is there a pair to repair?", done: ({ q, n }) => q.filled === n && !q.alike.length }, { text: "Use your code. Your partner reads the tape.", done: () => sent.some(g => g.code === "my") }, { text: "Can all your words do with fewer presses?" }, { text: "Who would find your code hard to use?" }]);
    ui.table.className = "panel share"; let ours; if (letters) { el("h2", "", ui.table, "Presses for a letter"); const t = el("table", "table", ui.table); for (const [n, v] of [...Object.values(CODES).map(q => [q.name, fmt(inEnglish(q), 2)]), ["Ours", "\u2013"]]) { const r = el("tr", "", t); el("th", "", r, n).scope = "row"; ours = el("td", "", r, v); } el("p", "quiet", ui.table, "The average in English texts."); }
    else { el("h2", "", ui.table, "Try your code"); el("p", "quiet", ui.table, "Use it in Send and Race, where it is called Ours. A link gives it to another team."); }
    const r2 = el("div", "row tight", ui.table), use = button(r2, "Send with it", () => { keep({ by: "my" }); go("send", ".codes"); }, "ember"), copy = button(r2, "Copy link for a team", async () => { try { await navigator.clipboard.writeText(link()); copy.textContent = "Copied"; } catch { copy.textContent = "Use Copy link above"; } setTimeout(() => { copy.textContent = "Copy link for a team"; }, 1600); });
    pick(Math.max(0, rows.findIndex(([, p]) => !p))); change();
}

const DO = { send, race, noise, invent };
let doing = DO[setup.do] ? setup.do : "send";
function go(what, focus) { doing = what; keep({ do: what === "send" ? null : what }); DO[what](); const c = focus && (hand.querySelector(`${focus} input:checked`) || hand.querySelector(`${focus} input`)); (c || (document.activeElement === document.body && hand.querySelector(".doing input:checked")) || null)?.focus({ preventScroll: true }); }
DO[doing]();
globalThis.lab = { controls };                                  // so that a test, or a curious student, can play it from the console
