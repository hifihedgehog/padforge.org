/* The museum lab, for children who can't read yet. Touch: one controller fills the stage, every part moves, and a voice says its name.
   Line up: four controllers hang on a string from the oldest to the newest. Find: which ones have a button, a stick, a cross, a knob? */

import { Controls } from "../lib/input.js";
import { calm } from "../lib/look.js";
import { canRead, readAloud } from "../lib/say.js";
import { $, el, setup, keep, choice, toggle, tasks, top, reader } from "../lib/ui.js";
import { PARTS, KINDS, THINGS, ORDER, thing, year, called, kinds, has, who, right, said, found, mixed, nearest, arm } from "./model.js";
import { Thing, close } from "./view.js";
import { hand as drawn } from "./hands.js";

const controls = new Controls(); top(controls);
const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), one = (v, list, or) => list.includes(v) ? v : or, clip = (v, a, b) => Math.max(a, Math.min(b, v));

/* ---- the line of words, and the voice ---- */

const word = el("div", "word", stage), line = el("span", "", word), loud = el("button", "small museum-voice", word), room = el("div", "museum-room", stage);
let voice = setup.voice !== "0", now = "";
line.setAttribute("aria-live", "polite"); loud.type = "button";
const horn = on => `<svg viewBox="0 0 40 36" fill="none" stroke="currentColor" stroke-width="3.6" stroke-linecap="round" aria-hidden="true"><path d="M4 13h7l9-8v26l-9-8H4z" fill="currentColor" stroke-linejoin="round"/>${on ? '<path d="M27 12q5 6 0 12M33 7q9 11 0 22"/>' : '<path d="M27 13l9 10M36 13l-9 10"/>'}</svg>`;
const sound = () => { loud.hidden = !canRead(); loud.setAttribute("aria-pressed", voice); loud.innerHTML = horn(voice) + (voice ? "Voice on" : "Voice off"); loud.setAttribute("aria-label", "Voice"); };
loud.addEventListener("click", () => { voice = !voice; keep({ voice: voice ? null : "0" }); sound(); if (voice) readAloud(now); else speechSynthesis.cancel(); });
if ("speechSynthesis" in window) speechSynthesis.addEventListener("voiceschanged", sound);
sound();
const speak = (text = now) => { if (voice && canRead()) readAloud(text); };
/* aloud: a child just did something, so the voice says the line too. */
const tell = (text, { tone = "", aloud = true } = {}) => { now = text; if (line.textContent !== text) line.textContent = text; word.className = "word " + tone; if (aloud) speak(text); };

/* ---- what all three activities share ---- */

const got = Object.fromEntries(KINDS.map(k => [k, new Set()])), seen = new Set();                                  // what was found and touched stays when a child goes to another activity and back
let mix = 1, home = mixed(mix), order = [null, null, null, null], done = false, last = one(setup.on, ORDER, "tennis");
let years = !!setup.years, leave = [], walk = () => [], digit = () => {}, back = () => {}, named = () => {};          // walk: what the arrow keys and a D-pad go through
const hear = (what, fn) => leave.push(controls.on(what, fn)), real = () => controls.source.kind === "real" || controls.source.kind === "code";

function build(css) {
    for (const f of leave) f(); leave = []; for (const r of [room, hand, notes]) r.replaceChildren(); room.className = "museum-room " + css; walk = () => []; digit = back = named = () => {};
    choice(el("div", "", hand), "What to do", [["touch", "Touch"], ["line", "Line up"], ["find", "Find"]], doing, go).root.querySelector("legend").className = "vh";
    const steps = el("div", "", notes), p = el("div", "panel museum-teacher", notes); el("h2", "", p, "For the teacher");
    const list = el("ol", ""); for (const id of ORDER) { const li = el("li", "", list); el("b", "", li, String(year(id))); el("span", "", li, called(id)); }
    toggle(p, "Show names and years", years, on => { years = on; keep({ years: on }); show(); named(); });
    const show = () => { if (years && doing !== "touch") p.append(list); else list.remove(); }; show();              // in Touch they stand under the picture
    return { steps };
}
/* The steps, with a button that reads the one that comes next. */
function steps(root, list) {
    const check = tasks(root, list), head = root.querySelector("h2"), row = el("div", "museum-steps-head"); head.replaceWith(row); row.append(head); reader(row, () => root.querySelector("li.now p")?.textContent || "All done.");
    return check;
}
const later = (ms, fn) => { const id = setTimeout(fn, ms), off = () => clearTimeout(id); leave.push(off); return off; };
/* Moves something for some time: fn gets 0 to 1. Where nothing may move by itself, only the end is shown. */
function tween(ms, fn, end = () => {}) {
    if (calm()) { fn(1); end(); return () => {}; }
    let t0 = 0, id = 0; const step = t => { t0 ||= t; const p = Math.min(1, (t - t0) / ms); fn(p); if (p < 1) id = requestAnimationFrame(step); else end(); }, off = () => cancelAnimationFrame(id);
    id = requestAnimationFrame(step); leave.push(off); return off;
}
const ease = p => p * p * (3 - 2 * p);

/* ---- Touch ---- */

const all = id => kinds(id).every(k => seen.has(id + k)), START = { tennis: "A metal box. Touch a part.", cx40: "A joystick. Touch a part.", nes: "A flat pad. Touch a part.", dualsense: "The newest one. Touch a part." };
const REACH = 30;                                                           // a finger may miss a part by so many pixels

function touch() {
    const ui = build("museum-touch"), big = el("div", "museum-big", room), name = el("div", "museum-name", room); let fit, t, id, held = null, stop = () => {}, turnTo = 1, way = 0;
    const copy = el("div", "panel museum-copy", hand), picks = el("div", "museum-picks", hand); let shown = "";
    const show = (kind, move, words = "Copy it with your hand.") => { const go = move && !calm(); if (shown !== id + kind + words || go) { shown = id + kind + words; const s = drawn(kind === "stick" && id === "dualsense" ? "tilt" : PARTS[kind].hand); if (go) s.classList.add("go"); copy.replaceChildren(s, el("p", "", null, words)); } };
    const pick = Object.fromEntries(THINGS.map(q => { const b = el("button", "", picks); b.type = "button"; b.setAttribute("aria-label", q.call); new Thing(el("span", "museum-fit", b), q.id); el("span", "museum-ok", b); b.addEventListener("click", () => load(q.id)); return [q.id, b]; }));
    const check = steps(ui.steps, [
        { text: "Turn the knob on the metal box.", done: () => seen.has("tennisknob") },
        { text: "Go to the joystick. Lean its stick.", done: () => seen.has("cx40stick") },
        { text: "Go to the flat pad. Push its cross.", done: () => seen.has("nescross") },
        { text: "Go to the newest one. Find a stick, a cross and a button.", done: () => ["stick", "cross", "button"].every(k => seen.has("dualsense" + k)) },
        { text: "Which part is on all four? Tell a friend." },
    ]);

    function load(next, aloud = true) {
        if (next === id) { if (aloud) tell(START[id]); return; }
        stop(); held = null; id = last = next; keep({ on: id === "tennis" ? null : id }); big.replaceChildren(); fit = el("div", "museum-fit", big); t = new Thing(fit, id); if (t.c.knob) t.turn(0); turnTo = 1; way = 0;
        for (const [key, kind, place] of thing(id).parts) {
            const b = el("button", "museum-part", t.root), [x, y, w, h] = t.c.box[key]; b.type = "button"; b.dataset.key = key; b.setAttribute("aria-label", `${PARTS[kind].name.replace(/^a /, "")}, ${place}`);
            Object.assign(b.style, { left: x / t.c.w * 100 + "%", top: y / t.c.h * 100 + "%", width: w / t.c.w * 100 + "%", height: h / t.c.h * 100 + "%" }); b.addEventListener("click", () => { meet(key); play(key); });
        }
        for (const k in pick) pick[k].setAttribute("aria-pressed", k === id); named(); marks(); show("button", false, "Touch a part."); tell(START[id], { aloud });
    }
    const says = kind => { const p = PARTS[kind]; return `${p.name[0].toUpperCase()}${p.name.slice(1)}. ${p.go}`; };
    const marks = () => { for (const k in pick) { pick[k].classList.toggle("ok", all(k)); pick[k].setAttribute("aria-label", thing(k).call + (all(k) ? ", all parts found" : "")); } };
    const kindOf = key => thing(id).parts.find(p => p[0] === key)[1];
    /* A part was touched: light around it, its name, and the hand that does it. */
    function meet(key, aloud = true) { const kind = kindOf(key); t.light([key]); show(kind, true); seen.add(id + kind); marks(); tell(says(kind), { aloud }); check(); }

    /* A short touch: the part moves once and comes to rest. A knob stays where it is left, so it goes there and back by turns. */
    function play(key, dir) {
        stop(); const kind = kindOf(key);
        if (kind === "button") { t.press(key, true); stop = later(300, () => t.press(key, false)); }
        else if (kind === "cross") { const d = dir || ["up", "right", "down", "left"][way++ % 4]; t.tip([d]); stop = later(380, () => t.tip([])); }
        else if (kind === "stick") { const s = way++ % 2 ? -1 : 1; if (calm()) { t.lean(key, s, 0); stop = later(500, () => t.lean(key, 0, 0)); } else stop = tween(900, p => t.lean(key, s * Math.sin(Math.PI * ease(p)), 0)); }
        else if (kind === "knob") { const a = t.angle, b = turnTo > 0 ? 80 : 0; turnTo = -turnTo; stop = tween(750, p => t.turn(a + (b - a) * ease(p))); }
        else { stop = tween(1300, p => t.spot([.5 - .34 * Math.cos(2 * Math.PI * p), .5]), () => { stop = later(calm() ? 500 : 120, () => t.spot(null)); }); }
    }
    /* A finger or a mouse holds a part and moves it. */
    const at = e => { const r = t.root.getBoundingClientRect(), k = t.c.w / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k, k]; };
    const lean = e => t.lean(held.key, held.lx = clip((e.clientX - held.x) / 60, -1, 1), held.ly = clip((held.y - e.clientY) / 60, -1, 1));
    big.addEventListener("pointerdown", e => {
        if (held || e.button > 0) return; const [x, y, k] = at(e), key = nearest(id, x, y, REACH * k); if (!key) return; e.preventDefault(); big.setPointerCapture(e.pointerId); stop();
        const kind = kindOf(key); held = { id: e.pointerId, key, kind, x: e.clientX, y: e.clientY, t: performance.now(), moved: false, angle: t.angle, dir: kind === "cross" ? arm(id, x, y) : null, quiet: e.pointerType !== "mouse" };
        meet(key, !held.quiet);                                            // on a touch screen a page may speak only after the finger is up again
        if (kind === "button") t.press(key, true); else if (kind === "cross") t.tip([held.dir]); else if (kind === "touch") slideTo(x, y);
    });
    const slideTo = (x, y) => { const [bx, by, w, h] = t.c.box.touch; t.spot([clip((x - bx) / w, .06, .94), clip((y - by) / h, .1, .9)]); };
    big.addEventListener("pointermove", e => {
        if (!held || e.pointerId !== held.id) { const [x, y, k] = at(e); big.style.cursor = nearest(id, x, y, REACH * k) ? "pointer" : "default"; return; }
        if (Math.hypot(e.clientX - held.x, e.clientY - held.y) > 6) held.moved = true; if (!held.moved) return; const [x, y] = at(e);
        if (held.kind === "stick") lean(e); else if (held.kind === "knob") t.turn(held.angle + (e.clientX - held.x) * .9); else if (held.kind === "cross") { const d = arm(id, x, y); if (d !== held.dir) t.tip([held.dir = d]); } else if (held.kind === "touch") slideTo(x, y);
    });
    const up = e => {
        if (!held || e.pointerId !== held.id) return; const h = held; held = null; if (h.quiet) speak();
        if (!h.moved && performance.now() - h.t < 320) return play(h.key, h.dir);
        if (h.kind === "button") t.press(h.key, false); else if (h.kind === "cross") t.tip([]); else if (h.kind === "touch") t.spot(null);
        else if (h.kind === "stick") stop = tween(180, p => t.lean(h.key, (h.lx || 0) * (1 - ease(p)), (h.ly || 0) * (1 - ease(p))));     // a stick comes back by itself, a knob doesn't
    };
    big.addEventListener("pointerup", up); big.addEventListener("pointercancel", up);

    /* A real controller moves the same part of the newest one. */
    let down = [];
    hear("state", s => {
        if (!real()) return; const on = [];
        for (const [key, , , b = [], axes] of thing("dualsense").parts) if (b.some(k => s.b[k] > .3) || axes && Math.hypot(s[axes[0]], s[axes[1]]) > .35) on.push(key);
        if (!on.length && !down.length) return; if (id !== "dualsense") load("dualsense", false); stop();
        for (const [key, kind, , b = [], axes] of thing("dualsense").parts) { if (kind === "button") t.press(key, on.includes(key)); else if (kind === "cross") t.tip(b.filter(k => s.b[k] > .5)); else if (axes) t.lean(key, s[axes[0]], s[axes[1]]); }
        const fresh = on.find(k => !down.includes(k)); down = on; if (fresh) meet(fresh); else if (on.length) t.light(on);
    });

    named = () => { name.hidden = !years; name.textContent = `${year(id)}  ${called(id)}`; room.classList.toggle("museum-named", years); };
    walk = () => [...big.querySelectorAll(".museum-part")]; digit = n => load(ORDER[n]);
    load(last, false); check();
    const part = thing(id).parts.find(p => p[0] === setup.part || p[1] === setup.part); if (part && !seen.size) { t.light([part[0]]); show(part[1], false); tell(says(part[1]), { aloud: false }); }
    lab.show = () => ({ id, thing: t, held, angle: t.angle, lit: t.lit });
}

/* ---- Line up ---- */

function lineup() {
    const ui = build("museum-lineup"), box = el("div", "museum-line", room);
    box.innerHTML = '<svg class="museum-rope" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M-2 -8.16Q50 208.16 102 -8.16"/></svg>';          // the height at x is 4x(1 - x) of the sag, and the style sheet hangs the pins and the pictures by the same rule
    for (let i = 0; i < 4; i++) for (const css of ["museum-place", "museum-pin"]) el("div", css, box).style.setProperty("--at", i);
    const label = el("div", "museum-way", box); el("span", "", label, "oldest"); el("i", "", label); el("span", "", label, "newest");
    let drag = null;
    const cards = Object.fromEntries(THINGS.map(q => { const b = el("button", "museum-card"); b.type = "button"; b.dataset.id = q.id; new Thing(el("span", "museum-fit", b), q.id); el("span", "museum-year", b, String(year(q.id))); el("span", "museum-ok", b); return [q.id, b]; }));
    const act = el("div", "museum-actions", hand), ask = el("button", "", act, "Is that right?"), again = el("button", "", act, "Mix them again"); ask.type = again.type = "button";
    const tip = el("div", "panel museum-copy", hand);
    const check = steps(ui.steps, [
        { text: "Which one is the oldest? Touch it first.", done: () => order[0] === ORDER[0] },
        { text: "Hang up all four.", done: () => order.every(Boolean) },
        { text: "Press \u201cIs that right?\u201d", done: () => done },
        { text: "Point to a part that is new. Tell a friend what it does." },
    ]);
    named = () => { for (const id of ORDER) cards[id].querySelector(".museum-year").hidden = !years; };

    /* aloud: a child moved a card. The marks of the last answer go away then. */
    function draw() {
        const n = order.filter(Boolean).length;
        for (const id of ORDER) { const b = cards[id], i = order.indexOf(id); b.classList.toggle("hung", i >= 0); b.style.setProperty("--at", i >= 0 ? i : home.indexOf(id)); b.setAttribute("aria-label", `${thing(id).call}, ${i >= 0 ? `hangs at place ${i + 1}` : "not on the string yet"}${b.classList.contains("ok") ? ", right" : ""}`); }
        ask.className = n === 4 ? done ? "ember" : "ember museum-hint" : "";
    }
    const clear = () => { done = false; for (const id of ORDER) cards[id].classList.remove("ok"); };
    const next = (aloud = true) => { const n = order.filter(Boolean).length; tell(n === 4 ? "Is that right? Press the big button." : n ? "Which one comes next? Touch it." : "Which one is the oldest? Touch it.", { aloud }); };
    function answer(aloud) { const ok = right(order), n = ok.filter(Boolean).length; order.forEach((id, i) => cards[id].classList.toggle("ok", ok[i])); done = n === 4; draw(); tell((done ? "Yes. " : "") + said(n), { tone: done ? "good" : "", aloud }); }
    function hang(id, i = order.indexOf(null)) { if (i < 0) return; const from = order.indexOf(id); if (from === i) return draw(); clear(); const other = order[i]; if (from >= 0) order[from] = other; order[i] = id; draw(); next(); check(); }
    function off(id) { const i = order.indexOf(id); if (i < 0) return; clear(); order[i] = null; draw(); next(); }
    const tap = id => order.includes(id) ? off(id) : hang(id);
    ask.addEventListener("click", () => {
        if (order.includes(null)) { tell("Hang up all four first."); return; }
        answer(true); check();
    });
    again.addEventListener("click", () => { mix++; home = mixed(mix); order = [null, null, null, null]; clear(); draw(); next(); });

    for (const id of home) {                                               // the cards lie in the page in the order of the table
        const b = cards[id]; box.append(b);
        b.addEventListener("click", e => { if (drag?.moved) { drag = null; e.preventDefault(); return; } drag = null; tap(id); });
        b.addEventListener("pointerdown", e => { if (e.button > 0) return; const r = box.getBoundingClientRect(), q = b.getBoundingClientRect(); drag = { id, pointer: e.pointerId, x: e.clientX, y: e.clientY, dx: q.left + q.width / 2 - e.clientX, dy: q.top + q.height / 2 - e.clientY, r, moved: false }; b.setPointerCapture(e.pointerId); });
        b.addEventListener("pointermove", e => { if (!drag || e.pointerId !== drag.pointer || drag.id !== id || drag.over) return; if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return; drag.moved = true; b.classList.add("held"); b.style.setProperty("--px", e.clientX + drag.dx - drag.r.left); b.style.setProperty("--py", e.clientY + drag.dy - drag.r.top); });
        const drop = e => { if (!drag || drag.id !== id || !drag.moved || drag.over) return; drag.over = true; b.classList.remove("held"); const x = e.clientX - drag.r.left, y = e.clientY - drag.r.top; if (e.type === "pointerup" && y < drag.r.height * .56) hang(id, clip(Math.floor(x / drag.r.width * 4), 0, 3)); else if (order.includes(id)) off(id); else draw(); setTimeout(() => { if (drag?.over) drag = null; }, 0); };
        b.addEventListener("pointerup", drop); b.addEventListener("pointercancel", drop);
    }
    walk = () => [...ORDER].sort((a, b) => spot(a) - spot(b)).map(id => cards[id]).concat(ask, again); const spot = id => order.includes(id) ? order.indexOf(id) : 4 + home.indexOf(id);
    digit = n => tap(home[n]); back = () => { const last = order.findLast(Boolean); if (last) off(last); };
    named(); tip.append(drawn("hang"), el("p", "", null, "Touch a picture. It goes on the string.")); if (done) answer(false); else { draw(); next(false); } check();
    lab.show = () => ({ order: [...order], home: [...home], done, right: right(order).filter(Boolean).length });
}

/* ---- Find ---- */

function find() {
    const ui = build("museum-find"), box = el("div", "museum-four", room); let kind = one(setup.kind, KINDS, "button");
    const cards = Object.fromEntries(THINGS.map(q => { const b = el("button", "museum-card", box), t = new Thing(el("span", "museum-fit", b), q.id); b.type = "button"; el("span", "museum-year", b, String(year(q.id))); el("span", "museum-ok", b); b.addEventListener("click", () => pick(q.id)); return [q.id, { b, t }]; }));
    const chart = el("div", "museum-chart", hand), rows = Object.fromEntries(KINDS.map(k => { const b = el("button", "", chart), name = PARTS[k].name.slice(2); b.type = "button"; close(b, k); el("span", "", b, name); const s = el("span", "museum-boxes", b), dots = ORDER.map(() => el("i", "", s)); b.addEventListener("click", () => ask(k)); return [k, { b, dots, name }]; }));
    const check = steps(ui.steps, [
        ...KINDS.map(k => ({ text: `Find all that have ${PARTS[k].name}.`, done: () => got[k].size === who(k).length })),
        { text: "Which part is on all four? Tell a friend." },
    ]);
    named = () => { for (const id of ORDER) cards[id].b.querySelector(".museum-year").hidden = !years; };
    function draw() {
        for (const id of ORDER) { const on = got[kind].has(id), { b, t } = cards[id]; b.classList.toggle("ok", on); b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", thing(id).call + (on ? `, has ${PARTS[kind].name}` : "")); if (on) t.lightKind(kind); else t.light([]); }
        for (const k of KINDS) { const { b, dots, name } = rows[k], n = got[k].size; dots.forEach((d, i) => d.classList.toggle("on", i < n)); b.setAttribute("aria-pressed", k === kind); b.setAttribute("aria-label", `${name}, ${n} found`); }
    }
    function ask(k, aloud = true) { kind = k; keep({ kind: k === "button" ? null : k }); draw(); tell(got[k].size === who(k).length ? found(k, got[k].size) : `Find all that have ${PARTS[k].name}.`, { aloud, tone: got[k].size === who(k).length ? "good" : "" }); }
    function pick(id) {
        const p = PARTS[kind], name = p.name.slice(2);
        if (!has(id, kind)) { tell(`No ${name} here. Look at another one.`); return; }
        got[kind].add(id); draw(); const n = got[kind].size, full = n === who(kind).length; tell(full ? found(kind, n) : `Yes, ${p.name}. Are there more?`, { tone: full ? "good" : "" }); check();
    }
    walk = () => [...ORDER.map(id => cards[id].b), ...KINDS.map(k => rows[k].b)]; digit = n => pick(ORDER[n]);
    named(); ask(kind, false); check();
    lab.show = () => ({ kind, got: Object.fromEntries(KINDS.map(k => [k, got[k].size])) });
}

/* ---- keys, and a real controller in the two activities with cards ---- */

const move = d => { const w = walk(); if (!w.length) return; const i = w.indexOf(document.activeElement); w[i < 0 ? (d > 0 ? 0 : w.length - 1) : (i + d + w.length) % w.length].focus(); };
addEventListener("keydown", e => {
    if (e.ctrlKey || e.altKey || e.metaKey || /^(select|textarea)$/i.test(e.target.tagName)) return; const radio = e.target.type === "radio";
    if (/^[1-4]$/.test(e.key)) digit(e.key - 1); else if (e.key === "Backspace") { e.preventDefault(); back(); } else if (radio) return;
    else if (e.key === "ArrowRight" || e.key === "ArrowDown") { e.preventDefault(); move(1); } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") { e.preventDefault(); move(-1); }
});
controls.on("press", k => { if (!real() || doing === "touch") return; if (k === "right" || k === "down") move(1); else if (k === "left" || k === "up") move(-1); else if (k === "a") { const w = walk(); if (w.includes(document.activeElement)) document.activeElement.click(); else w[0]?.focus(); } else if (k === "b") back(); });

const DO = { touch, line: lineup, find };
let doing = one(setup.do, Object.keys(DO), "touch");
function go(what) { doing = what; keep({ do: what === "touch" ? null : what }); if ("speechSynthesis" in window) speechSynthesis.cancel(); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
const lab = globalThis.lab = { controls, show: () => ({}) };
DO[doing]();
