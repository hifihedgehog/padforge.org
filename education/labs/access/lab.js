/* The access lab. A card says what a player can do and wants to do. A layout gives six actions of a small game a control
   and help, a course of a minute tests it, and the numbers of up to four layouts stand side by side.

   Everything is in the address: the card, the course, the layouts, the runs, the criteria. Nothing is kept anywhere else. */

import { Controls } from "../lib/input.js";
import { practiceSet } from "../lib/practice.js";
import { Pad, buttonName } from "../lib/pad.js";
import PLACE from "../lib/pads/place.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, choice, toggle, slider, button, tasks, top, say, fmt } from "../lib/ui.js";
import { ACTIONS, TITLES, NEEDS, EXAMPLE, EMPTY, USUAL, TAPS, HOP, course, read, write, pairOf, asks, fits, Hands, Run, result, total, means, packRuns, unpackRuns, score, most } from "./model.js";
import { calm } from "../lib/look.js";
import { View, picture, SIGNS } from "./view.js";
import { drawQr } from "./qr.js";

const SLOTS = ["A", "B", "C", "D"], DOING = ["layout", "test", "compare"], shape = setup.pad || "xbox", now = () => performance.now() / 1000, stage = $("#stage"), hand = $("#hand"), notes = $("#notes");
const controls = new Controls({ practice: practiceSet() }); top(controls);

/* ---- what the team has made ---- */
if (setup.example) { const q = EXAMPLE; Object.assign(setup, { need: q.need, code: "maple", slot: setup.slot || "C", rows: q.rows.map(([n, w, p]) => [n, w, p.join("") + "-"].join("*")).join("_") }); for (const s in q.layouts) { setup[s] = q.layouts[s]; setup["r" + s] = q.runs[s]; } setup.layout = q.layouts[setup.slot]; delete setup.example; setup.shown = "1"; }
const line = (t, n) => String(t || "").replace(/[*_]/g, " ").slice(0, n), blankRow = () => ({ name: "", weight: 1, points: {} });
const team = {
    need: Math.max(1, Math.min(5, Math.round(+setup.need) || 1)), code: line(setup.code || "maple", 24), slot: SLOTS.includes(setup.slot) ? setup.slot : "A", layouts: {}, runs: {},
    rows: String(setup.rows || "").split("_").filter(Boolean).slice(0, 4).map(r => { const [n, w, p = ""] = r.split("*"); return { name: line(n, 40), weight: Math.max(1, Math.min(3, +w || 1)), points: Object.fromEntries(SLOTS.map((s, i) => [s, /[0-3]/.test(p[i] || "") ? +p[i] : undefined])) }; }),
};
for (const s of SLOTS) { team.layouts[s] = read(s === team.slot ? setup.layout : setup[s]); team.runs[s] = unpackRuns(setup["r" + s]); }
while (team.rows.length < 4) team.rows.push(blankRow());
let doing = DOING.includes(setup.do) ? setup.do : "layout"; const mine = () => team.layouts[team.slot], empty = s => write(team.layouts[s]) === EMPTY, need = () => NEEDS[team.need - 1];

function view(extra = {}) {
    const v = { do: doing, need: team.need, code: team.code, slot: team.slot, layout: empty(team.slot) ? null : write(mine()) };
    for (const s of SLOTS) v[s] = s === team.slot || empty(s) ? null : write(team.layouts[s]); return { ...v, ...extra };
}
function save() {
    const rows = team.rows.some(r => r.name) ? team.rows.map(r => [r.name, r.weight, SLOTS.map(s => r.points[s] ?? "-").join("")].join("*")).join("_") : null;
    keep({ ...view({ rows, shown: setup.shown, example: null }), ...Object.fromEntries(SLOTS.map(s => ["r" + s, packRuns(team.runs[s])])) });
}

/* ---- the names of controls ---- */
const KEY = { Space: "Space", Enter: "Enter", ArrowLeft: "\u2190", ArrowRight: "\u2192", ArrowUp: "\u2191", ArrowDown: "\u2193", Comma: ",", Period: ".", Slash: "/", Semicolon: ";", Quote: "'", BracketLeft: "[", BracketRight: "]", Minus: "-", Equal: "=", Backslash: "\\", Backquote: "`" };
const WAY = { up: "up", down: "down", left: "left", right: "right", in: "click" }, one = id => id === "s1" ? "Left switch" : id === "s2" ? "Right switch" : id === "auto" ? "By itself" : id[0] === "k" ? (KEY[id.slice(1)] || id.slice(1).replace(/^(Key|Digit)/, "").replace(/([a-z])([A-Z0-9])/g, "$1 $2")) + " key" : /^[lr]s/.test(id) ? (id[0] === "l" ? "Left stick" : "Right stick") + (id[3] ? " " + WAY[id.slice(3)] : "") : buttonName(id, shape);
const nameOf = id => { const p = pairOf(id); return !p ? one(id) : id === "left*right" ? "D-pad" : id === "kArrowLeft*kArrowRight" ? "\u2190 and \u2192 keys" : one(p[0]) + ", " + one(p[1]); };
const inText = id => { const n = nameOf(id); return /^(Left|Right) /.test(n) ? "the " + n.replace(/(^|, )(L|R)/g, (_, a, b) => a + b.toLowerCase()) : / keys?$/.test(n) || n === "D-pad" ? "the " + n : n; };

/* ---- what is pressed right now: buttons, sticks, keys and the two big switches in one stream. The activity hears it. ---- */
const held = new Set(), sticks = { ls: [0, 0], rs: [0, 0] }; let ear = null, leave = [];
const down = id => { if (held.has(id)) return; held.add(id); ear?.press?.(id, now()); glow(id, true); }, up = id => { if (held.delete(id)) { ear?.release?.(id, now()); glow(id, false); } }, glow = (id, on) => document.querySelectorAll(`[data-key="${id}"]`).forEach(b => b.classList.toggle("on", on));
const padId = k => k === "ls" || k === "rs" ? k + "-in" : k, still = () => !held.size && Object.values(sticks).every(([x, y]) => Math.hypot(x, y) < 0.3);
controls.on("press", k => down(padId(k))); controls.on("release", k => up(padId(k)));
controls.every(8, s => { const t = now(); sticks.ls = [s.lx, s.ly]; sticks.rs = [s.rx, s.ry]; ear?.sticks?.(t); ear?.step?.(t); });

/* A key belongs to the game or to a layout only when the part that has the focus doesn't need it. After a click the focus is
   only a leftover, so Space still hops when the mouse was on the stick. Whoever walks with Tab keeps the keys of each part. */
let byTab = false; addEventListener("pointerdown", () => { byTab = false; }, true); addEventListener("keydown", e => { if (e.key === "Tab") byTab = true; }, true);
const OWN = /^(Tab|Escape|Shift\w*|Control\w*|Alt\w*|Meta\w*|CapsLock|F\d+|ContextMenu|PrintScreen|Delete|Backspace)$/, MOVE = /^(Space|Enter|NumpadEnter|Arrow\w+|Home|End|Page\w+)$/;
function takes(e) {
    if (e.ctrlKey || e.metaKey || e.altKey || OWN.test(e.code) || !e.code || !ear) return false; const t = e.target;
    if (t.closest?.("textarea, select, dialog, input[type=text]") || t.matches?.("input:not([type])")) return false;
    const theirs = t !== document.body && !t.closest?.("[data-game]") && MOVE.test(e.code) && (byTab || t.type === "range") && !ear.over?.(t, e.code); return !theirs && !!ear.wants?.("k" + e.code);
}
addEventListener("keydown", e => { if (e.code === "Escape" && ear?.stop && !$("dialog[open]")) return ear.stop(); if (takes(e)) { e.preventDefault(); if (!e.repeat) down("k" + e.code); } });
addEventListener("keyup", e => { if (held.has("k" + e.code)) { e.preventDefault(); up("k" + e.code); } });
addEventListener("blur", () => [...held].forEach(id => (id[0] === "k" || /^s\d$/.test(id)) && up(id)));

/* ---- parts that several activities have ---- */
const PARTS = "button, input, select, a[href], [tabindex]", known = e => e.tagName + (e.getAttribute("aria-label") || e.closest("fieldset")?.firstChild.textContent + e.value || "") + (e.closest("label")?.textContent || e.textContent);
function again(root, fn) { const a = document.activeElement, was = root.contains(a) ? known(a) : null, i = was === null ? 0 : [...root.querySelectorAll(PARTS)].indexOf(a); fn(); if (was === null || !byTab || root.contains(document.activeElement)) return; const all = [...root.querySelectorAll(PARTS)]; (all.find(e => known(e) === was) || (a.type === "radio" && all.find(e => e.type === "radio" && e.checked)) || all[Math.min(i, all.length - 1)])?.focus({ preventScroll: true }); }
function build(pad = true) {
    for (const f of leave) f(); leave = []; ear = null; for (const r of [stage, hand, notes]) r.replaceChildren(); [...held].forEach(id => /^s\d$/.test(id) && held.delete(id));
    choice(el("div", "", hand), "What to do", [["layout", "Layout"], ["test", "Test"], ["compare", "Compare"]], doing, go).root.querySelector("legend").className = "vh"; if (!pad) return {};
    const root = el("div", "", hand), p = new Pad(root, controls, { look: shape, spring: true }); leave.push(() => p.remove()); return { pad: p, root };
}
const slots = (root, fn) => { const c = choice(el("div", "access-letters access-slots", root), "Layout", SLOTS.map(s => [s, s]), team.slot, s => { team.slot = s; save(); fn(); }); return c; };

function switches(root) {
    const box = el("div", "access-keys", root);
    ["s1", "s2"].forEach((id, i) => {
        const b = el("button", "access-key", box), f = ["left", "right"][i]; b.type = "button"; b.dataset.key = id; b.setAttribute("aria-label", nameOf(id)); for (const n of [f, f + "-down"]) { const m = el("img", "", b); m.src = n + ".webp"; m.alt = ""; m.draggable = false; }
        b.addEventListener("pointerdown", e => { e.preventDefault(); b.setPointerCapture(e.pointerId); down(id); }); for (const n of ["pointerup", "pointercancel", "blur"]) b.addEventListener(n, () => up(id));
        b.addEventListener("keydown", e => { if (/^(Space|Enter)$/.test(e.code)) { e.preventDefault(); if (!e.repeat) down(id); } }); b.addEventListener("keyup", e => { if (/^(Space|Enter)$/.test(e.code)) up(id); }); b.addEventListener("contextmenu", e => e.preventDefault());
    });
    return box;
}

/* The small signs that show on the controller which control does what. */
const BESIDE = { a: [0, 57], b: [57, 0], x: [-50, 28], y: [0, -57], up: [0, -60], down: [0, 60], left: [-60, 0], right: [60, 0], back: [0, -42], start: [-14, -46], lb: [0, 50], rb: [0, 50], lt: [-62, 0], rt: [62, 0] };
function signs(root, keys, l) {
    for (const q of [root, keys]) q?.querySelectorAll(".access-sign").forEach(s => s.remove()); const n = {}, at = PLACE[shape];
    for (const k of ACTIONS) for (const id of pairOf(l[k].id) || [l[k].id]) {
        if (!id || id === "auto" || id[0] === "k") continue; const big = /^s\d$/.test(id), i = n[id] = (n[id] ?? -1) + 1, s = document.createElement("span"); s.className = "access-sign"; s.dataset.does = k; s.dataset.by = id; s.setAttribute("aria-hidden", "true"); s.innerHTML = `<svg viewBox="0 0 16 16"><path d="${SIGNS[k]}"/></svg>`;
        if (big) { s.style.left = `${86 - i * 21}%`; s.style.top = "12%"; keys?.querySelector(`[data-key="${id}"]`)?.append(s); continue; }
        let x, y; if (/^[lr]s/.test(id)) { const c = at.caps[id[0].toUpperCase()].box, d = { "": [-0.72, 0.72], in: [0, 0], up: [0, -1.05], down: [0, 1.05], left: [-1.05, 0], right: [1.05, 0] }[id.slice(3)]; x = (c[0] + c[2] / 2) * 1000 + d[0] * 78; y = (c[1] + c[3] / 2) * 750 + d[1] * 78; } else { const c = at.parts[id]?.c; if (!c) continue; const d = BESIDE[id] || [0, 0]; x = c[0] + d[0]; y = c[1] + d[1]; }
        s.style.left = (x + i * 62) / 10 + "%"; s.style.top = y / 7.5 + "%"; root.append(s);
    }
}
const idsOf = q => pairOf(q.id) || (q.id ? [q.id] : []), isDown = q => idsOf(q).some(id => held.has(id) || (sticks[id] && Math.hypot(...sticks[id]) > 0.12));
const hot = root => root.querySelectorAll(".access-sign").forEach(s => s.classList.toggle("hot", isDown({ id: s.dataset.by })));

/* A box in the middle that asks or shows something and goes away. */
function box(title, fill) {
    const d = el("dialog", "access-code", document.body); el("h2", "", d, title); d.setAttribute("aria-label", title); fill(d, () => d.close()); d.addEventListener("close", () => d.remove()); d.showModal(); return d;
}
function showCode() {
    const url = location.origin + location.pathname + "#" + new URLSearchParams(Object.fromEntries(Object.entries(view({ do: "test" })).filter(([, v]) => v !== null && v !== undefined)));
    box(`Layout ${team.slot} for your tester`, (d, close) => {
        const c = el("canvas", "", d); c.setAttribute("role", "img"); c.setAttribute("aria-label", "QR code with the link below"); drawQr(c, url); el("p", "", d, "Scan it, or open the link. It holds the layouts and the course, and no name.");
        const p = el("p", "quiet", d), a = el("a", "", p, url); a.href = url; const row = el("div", "row", d);
        const b = button(row, "Copy link", async () => { try { await navigator.clipboard.writeText(url); b.textContent = "Copied"; } catch { b.textContent = "Copy it from above"; } }, "ember"); button(row, "Close", close);
    });
}

/* Runs belong to a layout as it was. Whoever changes it afterward decides what becomes of them. */
function edit(fn) {
    const n = team.runs[team.slot].length; if (!n) return fn(); if ($("dialog[open]")) return; const to = SLOTS.find(empty), keepIt = write(mine());
    box(`Layout ${team.slot} has ${n} ${n === 1 ? "run" : "runs"}`, (d, close) => {
        el("p", "", d, "The runs belong to the layout as it is now."); const row = el("div", "row", d);
        if (to) button(row, `Change a copy in ${to}`, () => { close(); team.layouts[to] = read(keepIt); team.slot = to; fn(); }, "ember");
        button(row, `Change ${team.slot}, drop its runs`, () => { close(); team.runs[team.slot] = []; fn(); }, to ? "" : "ember"); button(row, "Leave it", () => { close(); go(doing); });
    });
}

/* ---- Layout: a card, six actions, a control and help for each ---- */
function layout() {
    const { root } = build(), keys = switches(hand), panel = el("div", "panel access-help-panel", hand), steps = el("div", "", notes), list = el("div", "panel access-asks", notes);
    const card = el("div", "access-card", stage), word = el("div", "word", stage), text = el("span", "", word), grid = el("div", "access-tiles", stage); text.setAttribute("aria-live", "polite");
    let l = mine(), live = new Hands(l), picked = ACTIONS.find(k => !l[k].id && k !== "both") || "lantern", listening = !l[picked].id, armed = false, first = null, seen = false, told = "", on = true, hopAt = -9, open = 0, tapAt = -9, paused = false; slots(word, () => go("layout"));

    // The card.
    const head = el("h2", "", card, ""); choice(el("div", "access-letters", card), "Player", NEEDS.map((_, i) => [i + 1, i + 1]), team.need, v => { team.need = +v; save(); player(); fill(); }); const says = el("p", "access-says", card), facts = el("p", "access-facts", card), small = el("p", "quiet", card, "Written for class after a published story. It quotes nobody."); small.style.gridColumn = "1 / -1";
    const player = () => { const n = need(); head.textContent = `Player ${team.need}`; says.textContent = n.says; facts.replaceChildren(); el("b", "", facts, "Has "); facts.append(n.has + ". "); el("b", "", facts, "Wants "); facts.append(n.wants + ". " + n.note); };

    // The tiles.
    const tiles = Object.fromEntries(ACTIONS.map(k => { const b = el("button", "access-tile", grid), pic = picture(k, b); b.type = "button"; el("span", "access-name", b, TITLES[k]); const chip = el("span", "access-chip", b), help = el("span", "access-help", b); b.addEventListener("click", () => pick(k, !l[k].id)); return [k, { b, pic, chip, help }]; }));
    const helpOf = k => { const q = l[k], h = []; if (k === "steer") { if (/^[lr]s$/.test(q.id || "") && q.speed !== 100) h.push(q.speed + "%"); } else { if (q.on) h.push({ lantern: "Stays on", tap: "Repeats", pause: "Long press" }[k]); if (k === "both" && q.id) h.push("One press"); if (q.ignore && q.id) h.push(q.ignore + " ms"); } return h.join(", "); };

    function pick(k, listen) { picked = k; listening = !!listen; armed = false; first = null; fill(); if (tiles[k].b !== document.activeElement && document.activeElement?.classList.contains("access-tile")) tiles[k].b.focus(); }
    function changed(id, slid) { save(); live = new Hands(l = mine()); if (id && !sticks[id]) live.press(id, now()); if (slid) { faces(); demands(); } else fill(); check(); }

    // A press while a tile listens is the answer. Steer takes a stick, a pair, or two presses.
    function assign(id) {
        const k = picked, q = { ...l[k] }; let to = id;
        if (k === "steer") {
            if (/^(up|down|left|right)$/.test(id)) to = "left*right"; else if (/^kArrow/.test(id)) to = "kArrowLeft*kArrowRight"; else if (!sticks[id]) { if (first === id) { told = "One control can't steer both ways. Press another one."; armed = false; return fill(); } if (!first) { first = id; armed = false; return fill(); } to = first + "*" + id; }
        }
        const copy = team.slot; edit(() => { const m = mine(); m[k] = { ...q, id: to }; if (team.slot !== copy) return go("layout"); const next = ACTIONS.find(j => !m[j].id && j !== "both"); say(`${TITLES[k]}: ${nameOf(to)}.`); if (next) { pick(next, true); } else { listening = false; first = null; } changed(id); });
    }
    const press = (id, t) => { if (listening) { if (armed) { told = ""; assign(id); } } else live.press(id, t); }, set = (k, v, slid) => { const s = team.slot; edit(() => { Object.assign(mine()[k], v); if (team.slot !== s) return go("layout"); changed(null, slid); }); };
    ear = {
        press, release: id => live.release(id), stop: () => { if (listening) { listening = false; first = null; fill(); } },
        wants: id => listening || ACTIONS.some(k => idsOf(l[k]).includes(id)), over: (t, code) => t.classList?.contains("access-tile") && (listening ? t === tiles[picked].b : code !== "Enter"),
        sticks(t) {
            if (listening && !armed && still()) armed = true; if (listening && armed) for (const s of ["ls", "rs"]) { const [x, y] = sticks[s]; if (Math.hypot(x, y) > 0.6) { told = ""; return assign(picked === "steer" ? s : s + "-" + (Math.abs(x) > Math.abs(y) ? x > 0 ? "right" : "left" : y > 0 ? "up" : "down")); } }
            for (const s of ["ls", "rs"]) live.stick(s, ...sticks[s], t);
        },
    };

    // The words above the tiles.
    const ASK = { jump: "Press the control that should hop.", lantern: "Press the control that should lift the lantern.", tap: "Press the control that should tap.", both: "Press one control for hop and lantern together.", pause: "Press the control that should pause." };
    function words(act) {
        if (told) return told; if (listening) return picked === "steer" ? first ? `${nameOf(first)} steers left. Now press the one for right.` : "What steers? Push a stick, or press the one for left." : ASK[picked];
        const w = l.lantern; if (act.lantern && w.id) return w.on && !isDown(w) ? "Lantern up, and the thumb is free." : w.on ? "Lantern up. Let go and see." : `Lantern up, as long as ${inText(w.id)} stays down.`;
        const m = asks(l).missing.length; return m ? "Pick a tile to give it a control." : "Every action has a control. Press one, watch its tile.";
    }

    // Help for the picked action.
    const fill = () => { faces(); again(panel, helps); demands(); };
    function faces() {
        for (const k of ACTIONS) { const { b, chip, help } = tiles[k], q = l[k], wait = listening && picked === k; if (picked === k) b.setAttribute("aria-current", "true"); else b.removeAttribute("aria-current"); chip.className = "access-chip" + (wait ? " wait" : q.id ? "" : k === "both" && (l.jump.id && l.lantern.id) ? "" : " none"); chip.textContent = wait ? "Press a control" : q.id ? nameOf(q.id) : k === "both" ? "Jump and Lantern" : "No control"; help.textContent = helpOf(k); }
        signs(root, keys, l);
    }
    function helps() {
        panel.replaceChildren(); const k = picked, q = l[k], row = () => el("div", "row tight", panel); el("h2", "", panel, TITLES[k]);
        const change = r => button(r, q.id ? "Change the control" : "Give it a control", () => pick(k, true), listening ? "" : q.id ? "" : "ember"), none = r => q.id && button(r, "No control", () => { set(k, { id: null }); });
        if (k === "steer") {
            if (q.id && q.id !== "auto") { if (!pairOf(q.id)) { slider(panel, "Speed", { min: 40, max: 250, step: 10, value: q.speed, unit: "%", slim: true }, v => set("steer", { speed: v }, true)); slider(panel, "Dead zone", { min: 0, max: 50, step: 5, value: q.zone, unit: "%", slim: true }, v => set("steer", { zone: v }, true)); } else slider(panel, "Speed", { min: 40, max: 250, step: 10, value: q.speed, unit: "%", slim: true }, v => set("steer", { speed: v }, true)); }
            if (!q.id) el("p", "quiet", panel, "A stick gives speed and dead zone to set. A pair of buttons, keys or switches steers too."); toggle(panel, "Steers by itself", q.id === "auto", v => { listening = false; set("steer", { id: v ? "auto" : null }); }); if (q.id !== "auto") { const r = row(); change(r); none(r); }
        } else {
            if (k === "both") el("p", "quiet", panel, q.id ? "One press hops and keeps the lantern up for 2.5 seconds." : "Two controls at once do this: Lantern and Jump. One control can do both.");
            if (k === "lantern") toggle(panel, "Stays on until pressed again", q.on, v => set(k, { on: v })); if (k === "tap") toggle(panel, "Repeats while held", q.on, v => set(k, { on: v })); if (k === "pause") toggle(panel, "Only after a long press", q.on, v => set(k, { on: v }));
            if (k !== "both" && k !== "pause") slider(panel, "Ignore a second press within", { min: 0, max: 1000, step: 50, value: q.ignore, unit: "ms", slim: true }, v => set(k, { ignore: v }, true)); const r = row(); change(r); none(r);
        }
    }

    // What the layout asks of the player, against the card.
    function demands() {
        again(list, () => {
        const a = asks(l), n = need(), li = (t, s) => { const i = el("li", s, ul, t); if (s === "no") i.setAttribute("aria-label", t + " The card says no."); }; list.replaceChildren(); el("h2", "", list, "What this layout asks for"); if (empty(team.slot)) el("p", "quiet", list, "Nothing yet. Every control you give shows here."); const ul = el("ul", "", list), many = (v, w, z) => `${v} ${v === 1 ? w : z}`;
        if (!empty(team.slot)) {
        if (a.missing.length) li("No control yet: " + a.missing.map(k => TITLES[k]).join(", "), "so");
        li(many(a.sticks, "stick", "sticks") + (a.sticks > n.sticks ? `. The player has ${n.sticks}.` : ""), a.sticks > n.sticks ? "no" : ""); li(many(a.press, "thing to press", "things to press") + (a.press > n.press ? `. The player has ${n.press}.` : ""), a.press > n.press ? "no" : "");
        const row = (k, yes, no) => li(a[k] ? yes : no, a[k] ? n.no.includes(k) ? "no" : "so" : ""); if (l.lantern.id || l.both.id) { row("hold", "The lantern held for 8 and for 11 seconds", "No long hold"); row("two", "Two controls at the same time", "One control at a time"); } if (l.tap.id) row("fast", `${TAPS} quick presses at the door`, "No quick presses");
        const jobs = {}; for (const k of ACTIONS) for (const id of idsOf(l[k])) (jobs[id] ||= []).push(TITLES[k]); for (const [id, w] of Object.entries(jobs)) if (w.length > 1) li(`${nameOf(id)} does ${["", "", "two", "three", "four", "five", "six"][w.length]} jobs: ${w.join(", ")}`, "so"); }
        const r = el("div", "row tight", list), full = SLOTS.filter(s => s !== team.slot && !empty(s)); if (empty(team.slot)) { for (const s of full.slice(0, 2)) button(r, "Copy of " + s, () => { team.layouts[team.slot] = read(write(team.layouts[s])); listening = false; save(); go("layout"); }); button(r, "Usual layout", () => { team.layouts[team.slot] = read(USUAL); save(); go("layout"); }); }
        else { if (!a.missing.length) button(r, "QR code for testers", showCode); button(r, "Empty", () => { const s = team.slot; edit(() => { if (team.slot === s) team.layouts[s] = read(EMPTY); save(); go("layout"); }); }); }
        });
    }

    const check0 = tasks(steps, [
        { text: "Give Steer a control.", hint: "Push the stick, on the screen or on your controller.", done: () => !!l.steer.id },
        { text: "Give the other actions theirs.", hint: "Any button, key or big switch.", done: () => !asks(l).missing.length },
        { text: "Pick Lantern and switch on Stays on until pressed again. Press its control and let go.", hint: "What is the thumb free for now?", done: () => seen },
        { text: "Change the layout until it asks only for what the player can do.", done: () => fits(l, need()) },
    ], { keep: true }), check = () => check0(); player(); fill(); check();

    const tick = () => {
        if (!on) return; requestAnimationFrame(tick); const t = now(), a = live.take(t); if (a.jumps) hopAt = t; if (a.taps) { open = Math.min(TAPS, open + a.taps); tapAt = t; } else if (t - tapAt > 1.6) open = 0; if (a.pauses) paused = !paused;
        const hop = Math.min(1, (t - hopAt) / HOP), h = hop < 1 ? hop : 0, act = { axis: Math.max(-1, Math.min(1, l.steer.id === "auto" ? calm() ? 0 : Math.sin(t * 1.4) * 0.7 : a.steer)), hop: h, lit: a.lantern, open, pause: paused };
        for (const k of ACTIONS) { tiles[k].pic(act); const q = l[k]; tiles[k].chip.classList.toggle("down", !listening && (k === "both" && !q.id ? isDown(l.jump) && a.lantern : isDown(q))); } hot(root); hot(keys);
        const s = words(a); if (s !== text.textContent) text.textContent = s; if (l.lantern.on && a.lantern && !isDown(l.lantern) && !seen) { seen = true; check(); }
    };
    leave.push(() => { on = false; }); requestAnimationFrame(tick);
}

/* ---- Test: the course ---- */
const warmed = new Set();
function test() {
    const { root } = build(), l = mine(), miss = asks(l).missing, uses = id => ACTIONS.some(k => idsOf(l[k]).includes(id)), keys = uses("s1") || uses("s2") ? switches(hand) : null, side = el("div", "panel", hand), steps = el("div", "", notes), sheet = el("div", "panel access-run", notes);
    const word = el("div", "word", stage), text = el("span", "", word), clock = el("span", "access-clock", word), halt = el("button", "access-stop", word, "Stop"), field = el("div", "", stage), v = new View(field); halt.type = "button"; halt.addEventListener("click", () => ear.stop()); text.setAttribute("aria-live", "polite"); field.dataset.game = "1"; field.tabIndex = 0; field.setAttribute("role", "application"); field.setAttribute("aria-label", "The course. The line above says what comes and which control does it.");
    const way = course(team.code); let run = new Run(way), hands = new Hands(l), mode = "idle", warm = false, last = now(), from = 0, over = null, shown = 0, on = true, ready = false, number = "";
    root.classList.toggle("access-idle", !ACTIONS.some(k => idsOf(l[k]).some(id => !/^(k.*|s\d|auto)$/.test(id)))); signs(root, keys, l); slots(side, () => go("test")).root.querySelector("legend").className = "vh"; const dl = el("dl", "access-controls", side); dl.style.marginTop = "8px";
    const plain = k => { const q = l[k]; return !q.id ? k === "both" ? "Jump and Lantern" : (k === "jump" || k === "lantern") && l.both.id ? nameOf(l.both.id) + ", does both" : "none" : nameOf(q.id) + (k !== "steer" && q.on ? { lantern: ", stays on", tap: ", repeats", pause: ", long press" }[k] : ""); }; for (const k of ACTIONS) { el("dt", "", dl, TITLES[k]); el("dd", "", dl, plain(k)); }

    // What to do now, with the name of the control.
    const c = k => inText(l[k].id || (k === "lantern" || k === "jump" ? l.both.id : null) || "nothing"), lamp = () => !l.lantern.id ? `Press ${c("lantern")}` : l.lantern.on ? `Press ${c("lantern")} once` : `Hold ${c("lantern")}`, stop = () => l.pause.on ? `Hold ${c("pause")} for a second` : `Press ${c("pause")}`;
    function words() {
        const p = way.parts[run.i].id, w = run.wait; if (run.paused) return `Paused. ${stop()} to go on.`; if (run.sink > 0) return "Into the gap. It starts again before it."; if (run.off) return "Off the path, and slow. Steer back.";
        if (w === "gap") return `The light waits. Hop with ${c("jump")}.`; if (w === "dark") return `Too dark to go on. ${lamp()}.`; if (run.rung && !run.rested) return `The sign is lit. ${stop()}.`; if (w === "door" || p === "tap" && run.open && run.open < TAPS) return l.tap.on ? `Hold ${c("tap")} until the door is open.` : `${TAPS - run.open} more presses on ${c("tap")}.`;
        return { steer: l.steer.id === "auto" ? "The light steers by itself." : `Steer with ${c("steer")}. Stay on the path.`, jump: `Hop over each gap with ${c("jump")}.`, lantern: run.lit ? "Keep the lantern up." : `Dark ahead. ${lamp()} for the lantern.`, tap: run.open >= TAPS ? "The door is open." : l.tap.on ? `A door. Hold ${c("tap")}.` : `A door. ${TAPS} quick presses on ${c("tap")}.`, both: run.s > way.darks[1][1] ? "Almost there." : run.lit ? "Lantern up, and hop over the gaps." : `Dark and gaps. ${lamp()}, and hop.`, pause: run.rested ? "The goal is in sight." : "Soon a sign lights up. Then pause." }[p];
    }

    // On a small screen a run shows the course and its controls, and nothing else.
    const alone = v => document.documentElement.classList.toggle("access-on", v);

    // The box over the course: before, between and after the runs.
    const runs = () => team.runs[team.slot], n = () => runs().length, sum = t => `${fmt(t.time, 1)} s, ${t.errors} ${t.errors === 1 ? "error" : "errors"}`;
    function ask(title, lines, buttons) {
        over?.remove(); over = el("div", "access-start", field); el("h2", "", over, title); for (const s of lines) el("p", "", over, s); const r = el("div", "row", over), after = mode !== "idle"; buttons.forEach(([t, fn, kind]) => button(r, t, fn, kind)); mode = "idle"; alone(false); ready = false; const mineNow = over; setTimeout(() => { if (over === mineNow) ready = true; }, 700); table();
        if (after) field.focus({ preventScroll: true });
    }
    const key = team.slot + write(l), begin = (isWarm = !warmed.has(key) && !n()) => { over?.remove(); over = null; warm = isWarm; run = new Run(way); hands = new Hands(l); v.clear(); from = now() + 2.1; mode = "count"; alone(true); over = el("p", "access-count", field); number = ""; field.focus({ preventScroll: true }); stage.style.scrollMarginTop = $(".bar").offsetHeight + 16 + "px"; stage.scrollIntoView({ block: "start" }); table(); }, startWord = () => l.jump.id || l.both.id ? `${inText(l.jump.id || l.both.id).replace(/^t/, "T")} starts too. Escape stops.` : "Escape stops.";
    function intro() {
        if (miss.length) return ask(`Layout ${team.slot} isn't ready`, ["Still without a control: " + miss.map(k => TITLES[k]).join(", ") + "."], [["Build it", () => go("layout"), "ember"], ["Usual layout", () => { team.layouts[team.slot] = read(USUAL); team.runs[team.slot] = []; save(); go("test"); }]].slice(0, empty(team.slot) ? 2 : 1));
        const isWarm = !warmed.has(key) && !n(); ask(`Test layout ${team.slot}`, ["One minute along a path. Nothing chases the light, and it waits for you."], isWarm ? [["Warm up", () => begin(true), "ember"], [`Start run ${n() + 1}`, () => begin(false)]] : [[`Start run ${n() + 1}`, () => begin(false), "ember"], ["Warm up", () => begin(true)]]);
        const f = el("p", "quiet", over), i = el("label", "access-word", over); f.textContent = startWord(); el("span", "", i, "Course word "); const w = el("input", "field", i); w.type = "text"; w.maxLength = 24; w.value = team.code; w.spellcheck = false; w.autocomplete = "off"; w.addEventListener("change", () => { const t = line(w.value.trim() || "maple", 24); if (t === team.code) return; if (SLOTS.some(s => team.runs[s].length)) { w.value = team.code; say("The runs so far belong to this course."); w.title = "The runs so far belong to this course."; w.setCustomValidity("The runs so far belong to this course."); w.reportValidity(); setTimeout(() => w.setCustomValidity(""), 2500); return; } team.code = t; save(); go("test"); });
    }
    function finish() {
        const r = result(run), t = total(r), worst = Math.max(...r.parts.map(p => p.errors)), where = ACTIONS.filter((_, i) => r.parts[i].errors === worst).map(k => TITLES[k]), tail = worst ? `Most errors: ${where.slice(0, 2).join(" and ")}.` : "No errors.";
        if (warm) { warmed.add(key); ask(`Warm-up: ${sum(t)}`, ["This one doesn't count."], [[`Start run ${n() + 1}`, () => begin(false), "ember"], ["Warm up again", () => begin(true)]]); }
        else { runs().push(r); if (n() > 9) runs().shift(); save(); ask(`Run ${n()}: ${sum(t)}`, [tail, n() < 3 ? "" : "Now ask the tester. What was easy? What was hard? What would you change?"].filter(Boolean), n() < 3 ? [[`Start run ${n() + 1}`, () => begin(false), "ember"]] : [["Compare", () => go("compare"), "ember"], ["One more run", () => begin(false)]]); say(`Run ${n()} done: ${sum(t)}. ${tail}`); }
        check();
    }

    function table() {
        const r = result(run), now2 = mode === "idle" && n() && !run.done ? means(runs()) : null, rows = now2 ? now2.parts : r.parts, all = now2 ? now2.all : total(r), f = (x, d) => fmt(x, now2 ? 1 : d); sheet.replaceChildren(); el("h2", "", sheet, now2 ? `Layout ${team.slot}, mean of ${n()} ${n() === 1 ? "run" : "runs"}` : warm ? "Warm-up" : run.done ? `Run ${n()}` : `Run ${n() + 1}`);
        const t = el("table", "table", sheet), h = el("tr", "", el("thead", "", t)), b = el("tbody", "", t); for (const s of ["Part", "Time", "Errors", "Presses", "Hold"]) el("th", "", h, s).scope = "col";
        const put = (name, q, cls) => { const tr = el("tr", cls, b); el("th", "", tr, name).scope = "row"; el("td", "", tr, fmt(q.time, 1)); el("td", "", tr, f(q.errors, 0)); el("td", "", tr, f(q.presses, 0)); el("td", "", tr, fmt(q.hold, 1)); }; rows.forEach((q, i) => put(TITLES[ACTIONS[i]].replace(" at once", ""), q, mode === "on" && i === run.i ? "here" : "")); put("All", all, "sum");
        el("p", "quiet", sheet, "Time and longest hold in seconds. A push of the stick is a press too.");
    }

    const check0 = tasks(steps, [
        { text: "Warm up once. That run doesn't count.", done: () => warmed.has(key) || n() > 0 }, { text: "Play three runs that count, all the same way.", hint: "Two layouts to compare? Take turns: A, B, A, B, A, B.", done: () => n() >= 3 }, { text: "Which part has the most errors? Ask the tester why.", hint: "Write down the tester's own words." },
    ], { keep: true }), check = () => check0();

    ear = {
        press: (id, t) => { hands.press(id, t); if (mode === "idle" && ready && !miss.length && (id === (l.jump.id || l.both.id) || id === "kEnter" && document.activeElement === field)) begin(); }, release: id => hands.release(id), sticks: t => { for (const s of ["ls", "rs"]) hands.stick(s, ...sticks[s], t); },
        wants: id => mode !== "idle" || uses(id) || id === "kEnter" && document.activeElement === field, over: (t, code) => t === field || mode !== "idle" && uses("k" + code), stop: () => { if (mode !== "idle") { run = new Run(way); v.show(run); intro(); } },
        step(t) {
            const act = hands.take(t); let left = Math.min(0.25, t - last); last = t; if (mode === "count" && t >= from) { mode = "on"; over?.remove(); over = null; return; } if (mode !== "on" || document.hidden) return;
            while (left > 1e-6 && !run.done) { const d = Math.min(left, 0.016); run.step(d, act); left -= d; act.jumps = act.taps = act.pauses = act.presses = 0; } v.show(run); if (run.done) finish();
        },
    };
    const tick = () => {
        if (!on) return; requestAnimationFrame(tick); hot(root); if (keys) hot(keys); const t = now(); if (mode === "count") { const s = String(Math.max(1, Math.ceil((from - t) / 0.7))); if (s !== number) over.textContent = number = s; }
        const s = mode === "on" ? words() : mode === "count" ? words() : miss.length ? "Every action needs a control first." : `Layout ${team.slot} on the course ${team.code}`; if (s !== text.textContent) text.textContent = s; const e = run.errors, q = mode === "on" ? `${fmt(run.t, 1)} s, ${e} ${e === 1 ? "error" : "errors"}` : ""; if (q !== clock.textContent) clock.textContent = q; if (mode === "on" && t - shown > 0.5) { shown = t; table(); }
    };
    leave.push(() => { on = false; alone(false); }); requestAnimationFrame(tick); v.show(run); intro(); check(); Object.defineProperty(lab, "run", { get: () => run, configurable: true }); lab.view = v;
}

/* ---- Compare: the means side by side, and the team's criteria with their weights ---- */
const MEASURES = { time: ["Time", "s", 1], errors: ["Errors", "", 1], presses: ["Presses", "", 1], hold: ["Longest hold", "s", 1] }; let measure = MEASURES[setup.show] ? setup.show : "time";
function compare() {
    build(false); const word = el("div", "word", stage), text = el("span", "", word), pane = el("div", "access-chart", stage), points = el("div", "access-points", stage), all = el("div", "panel access-means", hand), more = el("div", "panel", hand), steps = el("div", "", notes), box2 = el("div", "", notes);
    const chart = new Chart(el("div", "", pane), { x: { min: 0, max: 6, labels: ACTIONS.map((k, i) => [i + 0.5, k === "both" ? "Both" : TITLES[k]]), quiet: true }, y: { min: 0, max: 20, step: 5 }, label: "" });
    choice(el("div", "access-letters", word), "Measure", Object.entries(MEASURES).map(([k, m]) => [k, k === "hold" ? "Hold" : m[0]]), measure, v => { measure = v; keep({ show: v === "time" ? null : v }); draw(); });
    const has = () => SLOTS.filter(s => team.runs[s].length), cols = () => { const c = SLOTS.filter(s => team.runs[s].length || !empty(s)); return c.length ? c : ["A", "B"]; };

    const table = new Readings(box2, { title: "Runs", file: "access-runs", max: 36, empty: "No runs yet. Test a layout first.", names: i => { const r = table.rows[i]; return r.slot + (1 + table.rows.slice(0, i).filter(q => q.slot === r.slot).length); }, columns: [{ key: "time", name: "time", csv: "time in s", digits: 1 }, { key: "errors", name: "errors", digits: 0 }, { key: "presses", name: "presses", digits: 0 }, { key: "hold", name: "hold", csv: "longest hold in s", digits: 1 }] });
    table.set(SLOTS.flatMap(s => team.runs[s].map(run => ({ slot: s, run, ...total(run) })))); table.onChange = rows => { for (const s of SLOTS) team.runs[s] = rows.filter(r => r.slot === s).map(r => r.run); save(); draw(); };

    function draw() {
        const m = MEASURES[measure], s = has(), mean = Object.fromEntries(s.map(q => [q, means(team.runs[q])])), hi = Math.max(0.1, ...s.flatMap(q => mean[q].parts.map(p => p[measure]))), step = [0.5, 1, 2, 5, 10, 20, 50].find(d => hi / d <= 5) || 100, w = 0.82 / Math.max(1, s.length), at = (i, j) => i + 0.09 + j * w;
        chart.axis({}, { max: Math.ceil(hi * 1.14 / step) * step, step, name: m[0] + (measure === "hold" ? "" : ", mean of the runs"), unit: m[1] }); chart.layers = s.flatMap((q, j) => [{ kind: "bars", color: q === team.slot ? "ember" : "cold", points: ACTIONS.map((_, i) => [at(i, j), at(i, j) + w, mean[q].parts[i][measure]]) }, ...ACTIONS.map((_, i) => ({ kind: "label", at: [at(i, j) + w / 2, mean[q].parts[i][measure]], text: q, align: "center", dx: 0, dy: -3, color: "text" }))]);
        chart.label = s.length ? `${m[0]} in each part. ` + s.map(q => `Layout ${q}: ` + ACTIONS.map((k, i) => `${TITLES[k]} ${fmt(mean[q].parts[i][measure], m[2])}`).join(", ")).join(". ") : "No runs yet"; text.textContent = s.length > 1 ? "Which layout is better, part by part?" : s.length ? `Only layout ${s[0]} has runs. Test another one.` : "No runs yet. Test two layouts first.";
        all.replaceChildren(); el("h2", "", all, "All parts together"); const t = el("table", "table", all), h = el("tr", "", el("thead", "", t)), b = el("tbody", "", t), c = cols(); el("th", "", h, "Mean").scope = "col"; for (const q of c) el("th", "", h, q).scope = "col";
        for (const [k, q] of Object.entries(MEASURES)) { const r = el("tr", "", b); el("th", "", r, q[0]).scope = "row"; for (const x of c) el("td", "", r, mean[x] ? fmt(mean[x].all[k], q[2]) : "\u2013"); } const r = el("tr", "", b); el("th", "", r, "Fits the card").scope = "row"; for (const x of c) el("td", "", r, empty(x) ? "\u2013" : fits(team.layouts[x], need()) ? "yes" : "no");
        sums();
    }

    // The table of points. The lab only multiplies and adds.
    let sumRow = null; const t = el("table", "", points), h = el("tr", "", el("thead", "", t)), body = el("tbody", "", t), c = cols(); el("caption", "vh", t, "Criteria with weights and points"); el("th", "", h, "Your criteria for player " + team.need).scope = "col"; el("th", "", h, "Weight").scope = "col"; for (const q of c) el("th", "", h, q).scope = "col";
    const pickOne = (td, list, v, name, fn) => { const s = el("select", "", td); s.setAttribute("aria-label", name); for (const q of list) { const o = el("option", "", s, q); o.value = q; } s.value = v ?? list[0]; s.addEventListener("change", () => { fn(s.value === "\u2013" ? undefined : +s.value); save(); sums(); check(); }); return s; };
    team.rows.forEach((row, i) => { const tr = el("tr", "", body), q = el("input", "field", el("th", "", tr)); q.type = "text"; q.value = row.name; q.maxLength = 40; q.autocomplete = "off"; q.placeholder = ["What counts most?", "What else?", "", ""][i]; q.setAttribute("aria-label", `Criterion ${i + 1}`); q.addEventListener("change", () => { row.name = line(q.value.trim(), 40); save(); sums(); check(); }); pickOne(el("td", "", tr), [1, 2, 3], row.weight, `Weight of criterion ${i + 1}`, v => { row.weight = v; }); for (const s of c) pickOne(el("td", "", tr), ["\u2013", 0, 1, 2, 3], row.points[s], `Points of layout ${s} for criterion ${i + 1}`, v => { row.points[s] = v; }); });
    sumRow = el("tr", "sum", body);
    function sums() { if (!sumRow) return; const rows = team.rows.filter(r => r.name), v = c.map(s => score(rows, s)), hi = Math.max(...v.map(x => x ?? -1)); sumRow.replaceChildren(); el("th", "", sumRow, "Weight \u00d7 points, added up").scope = "row"; el("td", "", sumRow, rows.length ? "of " + most(rows) : ""); v.forEach(x => el("td", x !== null && x === hi && v.filter(q => q !== null).length > 1 ? "best" : "", sumRow, x === null ? "\u2013" : String(x))); }

    if (setup.shown) el("p", "quiet", more, "The runs of the example are made up. A program played them, and the lab counted. Layouts A to C are for player 1."); else { el("p", "quiet", more, "Nothing to compare yet? The example has three layouts for player 1 with made-up runs."); const r = el("div", "row tight", more); r.style.marginTop = "8px"; button(r, "Open the example", () => open(location.pathname + "#do=compare&example=1", "_blank")); }
    const check0 = tasks(steps, [{ text: "Go through the six parts. Which layout is better at each?", hint: "Errors, presses and hold are at the top right of the chart.", done: () => measure !== "time" && has().length > 1 }, { text: "Write your criteria. What counts most for the player weighs 3.", done: () => team.rows.filter(r => r.name).length > 1 }, { text: "Give each layout 0 to 3 points for each criterion, from the numbers.", done: () => { const rows = team.rows.filter(r => r.name); return rows.length > 1 && c.filter(s => score(rows, s) !== null).length > 1; } }, { text: "Build one more layout from the best parts, and test it.", done: () => has().length > 2 }], { keep: true }), check = () => check0(); draw(); check();
}

function go(what) { doing = what; save(); again($("#bench"), ({ layout, test, compare })[what]); }
globalThis.lab = { controls, team, held };
({ layout, test, compare })[doing]();
