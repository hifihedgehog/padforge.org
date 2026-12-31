/* The sockets lab: every button of a controller has a socket on the back of a white box. Sockets shows what that means. Players
   plans a layout for three players and finds what stands in the way. Years asks of seven controllers who can work them. */

import { Controls } from "../lib/input.js";
import { Pad } from "../lib/pad.js";
import { by, picture } from "../lib/museum.js";
import { calm } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, toggle, chips, button, tasks, top, say, fmt } from "../lib/ui.js";
import { SOCKETS, socket, label, spoken, PARTS, FREE, fits, sends, level, PLAYERS, CHANGES, shelf, layout, most, pack, unpack, WAYS, CARDS, card, judge } from "./model.js";
import { DRAW, PICTURES, sign } from "./parts.js";

const controls = new Controls(); top(controls);
const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), here = new URL("./", import.meta.url).href, low = t => /^(D-pad|Xbox|X[12])/.test(t) ? t : t[0].toLowerCase() + t.slice(1);
let leave = [];                                                 // what the running activity wants undone when another one starts
const hear = (what, fn) => leave.push(controls.on(what, fn));

/* What a link carries: the plugs, the player, the controller, the change, the card. */
const S = {
    free: unpack(setup.plugs, FREE), who: PLAYERS[setup.who] ? setup.who : "racer", box: setup.box === "1", change: CHANGES[setup.change] ? setup.change : "none",
    plugs: { racer: unpack(setup.racer, PLAYERS.racer.parts), soccer: unpack(setup.soccer, shelf("soccer", "half")), explorer: {} }, card: card(setup.card) ? setup.card : "stick", show: setup.show === "1",
};
const tried = new Set(), whole = new Set(), known = new Set(), opened = new Set();

function build(doing) {
    for (const f of leave) f(); leave = []; controls.play({ lx: 0, ly: 0, rx: 0, ry: 0, buttons: Object.fromEntries(Object.keys(controls.screen.b).map(k => [k, 0])) });
    for (const r of [stage, hand, notes]) { r.replaceChildren(); r.scrollTop = 0; }
    const word = el("div", "word sockets-word", stage), text = el("div", "", word), more = el("div", "", word); text.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["sockets", "Sockets"], ["players", "Players"], ["years", "Years"]], doing, go).root.querySelector("legend").className = "vh"; let told = "";
    return { stats: doing !== "sockets" ? null : el("div", "stats", hand), panel: el("div", "panel sockets-panel", hand), steps: el("div", "", notes), table: el("div", "", notes),
        tell(big, small = "", act = null) { const now = [big, small, act?.[0]].join("|"); if (now === told) return; told = now; text.replaceChildren(); el("p", "", text, big); if (small) el("p", "quiet", text, small); more.replaceChildren(); if (act) button(more, act[0], act[1], "small"); } };
}

/* Something that is down as long as a finger, the mouse or a key holds it. fn gets how far, from 0 to 1. far: pull down to push further. */
function hold(b, fn, far = false) {
    let id = null, y = 0, key = false, v = 0; const set = n => { v = clamp(n, 0, 1); fn(v); if (far) { b.setAttribute("aria-valuenow", Math.round(v * 100)); b.setAttribute("aria-valuetext", Math.round(v * 100) + " percent"); } };
    b.addEventListener("pointerdown", e => { if (e.button) return; e.preventDefault(); b.focus({ preventScroll: true }); b.setPointerCapture(e.pointerId); id = e.pointerId; y = e.clientY; set(far ? 0.3 : 1); });
    if (far) b.addEventListener("pointermove", e => { if (e.pointerId === id) set(0.3 + (e.clientY - y) / 60); });
    const up = e => { if (e.pointerId === id) { id = null; set(0); } }; b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up);
    b.addEventListener("keydown", e => { if (far && /^Arrow|^Home$/.test(e.key)) { e.preventDefault(); set(e.key === "Home" ? 0 : Math.round((v + (e.key === "ArrowDown" || e.key === "ArrowRight" ? 0.1 : -0.1)) * 10) / 10); } else if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); key = true; set(1); } });
    b.addEventListener("keyup", e => { if (key && (e.key === " " || e.key === "Enter")) { key = false; set(0); } }); b.addEventListener("blur", () => { if (key || v) { key = false; set(0); } });
}
/* A stick: pulled with the mouse or a finger, pushed with the arrow keys. It springs back. */
function lean(b, fn) {
    let from = null; const down = new Set(), WAY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }, put = (x, y) => { const d = Math.max(1, Math.hypot(x, y)); fn([x / d, y / d]); }, keys = () => { let x = 0, y = 0; for (const k of down) { x += WAY[k][0]; y += WAY[k][1]; } put(x, y); };
    b.addEventListener("pointerdown", e => { if (e.button) return; e.preventDefault(); b.focus({ preventScroll: true }); b.setPointerCapture(e.pointerId); from = { id: e.pointerId, x: e.clientX, y: e.clientY }; b.classList.add("held"); });
    b.addEventListener("pointermove", e => { if (from?.id === e.pointerId) put((e.clientX - from.x) / 38, (from.y - e.clientY) / 38); });
    const up = e => { if (from?.id === e.pointerId) { from = null; b.classList.remove("held"); put(0, 0); } }; b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up);
    b.addEventListener("keydown", e => { if (WAY[e.key]) { e.preventDefault(); if (!e.repeat) { down.add(e.key); keys(); } } }); b.addEventListener("keyup", e => { if (down.delete(e.key)) keys(); }); b.addEventListener("blur", () => { if (down.size) { down.clear(); keys(); } });
}

/* The front of the box. Its two pads are the buttons A and B. */
function face(root, css = "") {
    const f = el("div", "sockets-face " + css, root); f.append(picture("xac", { view: "front", alt: "The front of the white box: two round black pads as wide as a hand, a cross and four small buttons.", sizes: "600px" }));
    const pads = [["a", 0.3966], ["b", 0.7908]].map(([k, x]) => { const b = el("button", "", f); b.type = "button"; b.style.left = x * 100 + "%"; b.setAttribute("aria-label", "Pad " + k.toUpperCase()); hold(b, v => controls.play({ buttons: { [k]: v } })); return [k, b]; });
    hear("state", s => { for (const [k, b] of pads) b.classList.toggle("on", s.b[k] > 0.5); }); return f;
}

/* ---- the back of the box, the parts on the table and the cables between them ---- */

const TALL = 215 / 2306, HOLE = 0.546, GAP = 0.0431, NS = "http://www.w3.org/2000/svg";      // the picture's height for a width of 1, how far down a hole is, and from hole to hole

class Bench {
    /* parts: what stands on the table. plugs: { part: socket }, changed here. on: what the lab wants to hear. plain: fills the place of the box with something else. */
    constructor(root, parts, { plugs, on, plain = null }) {
        Object.assign(this, { plugs, on, worked: {}, hand: null, at: "a", ends: new Map(), holes: new Map(), spots: {}, cut: 0, plain });
        this.root = el("div", "sockets-bench" + (plain ? " bareback" : ""), root); this.row = el("div", "sockets-row", this.root);
        if (plain) { this.row.classList.add("plain"); plain(this.row); } else { this.row.setAttribute("role", "group"); this.row.setAttribute("aria-label", "The back of the box with its 19 sockets. Arrow keys go from one to the next."); this.row.addEventListener("keydown", e => this.walk(e)); }
        this.svg = document.createElementNS(NS, "svg"); this.svg.setAttribute("class", "sockets-wires"); this.svg.setAttribute("aria-hidden", "true"); this.root.append(this.svg);
        this.table = el("div", "sockets-table", this.root); this.root.addEventListener("keydown", e => { if (e.key === "Escape" && this.hand) { e.preventDefault(); this.drop(this.hand, true); } });
        this.fill(parts); this.watch = new ResizeObserver(() => this.fold()); this.watch.observe(this.root); this.watch.observe(this.table); this.fold(); leave.push(() => this.watch.disconnect());
    }

    fill(parts) {
        for (const e of this.ends.values()) { e.b.remove(); e.wire.remove(); } this.ends.clear(); this.table.replaceChildren(); this.on.table?.(this.table); const groups = new Map();
        for (const p of parts) { const k = PARTS[p].of || p; groups.set(k, [...groups.get(k) || [], p]); }
        for (const [k, list] of groups) {
            const d = DRAW[k](), item = el("div", "sockets-item", this.table), one = list.length === 1, art = el(one ? "button" : "div", "sockets-art", item); art.append(d.svg); const row = el("div", "sockets-names" + (one ? "" : " sockets-both"), item);
            for (const p of list) {
                const { kind, name, tone } = PARTS[p], e = { d, item, art, out: d.out[p], x: 0, y: 0, fresh: true, tone: `var(--tone-${tone})` }, b = one ? art : el("button", "small", row, name), run = v => this.work(p, v); this.ends.set(p, e); e.work = b; b.type = "button"; if (one) el("b", "", row, name); e.said = el("span", "", row); e.said.style.setProperty("--tone", e.tone); if (!one) b.append(e.said);
                b.classList.add("sockets-work"); if (one) b.setAttribute("aria-label", kind === "stick" ? `${name}. Arrow keys push it.` : name); if (kind === "far") { b.setAttribute("role", "slider"); b.setAttribute("aria-valuemin", 0); b.setAttribute("aria-valuemax", 100); b.setAttribute("aria-valuenow", 0); }
                if (kind === "stick") lean(b, run); else hold(b, run, kind === "far");
                e.wire = document.createElementNS(NS, "path"); this.svg.append(e.wire); e.b = el("button", "sockets-plug", this.root); e.b.type = "button"; for (const q of [e.b, e.wire]) q.style.setProperty("--tone", e.tone); if (k === "tube") d.svg.style.setProperty(p === "puff" ? "--one" : "--two", e.tone); this.grip(p, e);
            }
        }
        this.root.classList.toggle("bare", !parts.length); this.refresh();
    }

    /* The back in one piece, or cut in two on a narrow screen. */
    fold() {
        const w = this.root.clientWidth; if (!w) return; const cut = w < 560 ? 2 : 1; this.root.classList.toggle("cut", cut === 2);
        if (!this.plain && cut !== this.cut) {
            this.cut = cut; this.row.replaceChildren(); this.holes.clear();
            for (let i = 0; i < cut; i++) {
                const h = el("div", "sockets-half", this.row), back = el("div", "sockets-back", h), img = el("img", "", back); img.src = here + "back.webp"; img.alt = ""; img.draggable = false; Object.assign(img.style, { width: cut * 100 + "%", left: -i * 100 + "%" });
                for (const s of SOCKETS) { const x = s.x * cut - i; if (x < 0 || x >= 1) continue; const b = el("button", "sockets-hole", h); b.type = "button"; Object.assign(b.style, { left: x * 100 + "%", width: GAP * cut * 100 + "%" }); el("span", "", b, s.name); el("i", "", b); b.addEventListener("click", () => this.pick(s.id)); b.addEventListener("focus", () => { this.at = s.id; this.stops(); }); this.holes.set(s.id, b); }
            }
            this.stops(); this.refresh();
        }
        for (const h of this.row.querySelectorAll(".sockets-half")) h.style.setProperty("--h", w * cut * TALL + "px"); this.place(true);
    }
    stops() { for (const [id, b] of this.holes) b.tabIndex = id === this.at ? 0 : -1; }
    walk(e) {
        const n = SOCKETS.findIndex(s => s.id === this.at), to = { ArrowRight: n + 1, ArrowLeft: n - 1, Home: 0, End: SOCKETS.length - 1 }[e.key]; if (to === undefined) return; e.preventDefault();
        this.at = SOCKETS[clamp(to, 0, SOCKETS.length - 1)].id; this.stops(); this.holes.get(this.at).focus(); if (!this.hand) this.on.look(this.at);
    }

    /* Where everything stands. Plugs glide to their places, and a cable hangs between each plug and its part. */
    place(now = false) {
        const r = this.root.getBoundingClientRect(); this.svg.setAttribute("viewBox", `0 0 ${r.width} ${r.height}`);
        for (const [id, b] of this.holes) { const q = b.lastChild.getBoundingClientRect(); this.spots[id] = [q.left + q.width / 2 - r.left, q.top + q.height / 2 - r.top]; }
        for (const [part, e] of this.ends) { const q = e.art.getBoundingClientRect(), t = e.item.getBoundingClientRect(); e.from = [q.left - r.left + e.out[0] * q.width, q.top - r.top + e.out[1] * q.height]; e.to = e.drag || this.spots[this.plugs[part]] || [e.from[0], t.top - r.top + 14]; if (now || e.fresh || calm()) { [e.x, e.y] = e.to; e.fresh = false; } }
        this.draw(); this.go();
    }
    go() { this.due ||= requestAnimationFrame(() => { this.due = 0; let on = false; for (const e of this.ends.values()) { const dx = e.to[0] - e.x, dy = e.to[1] - e.y; if (Math.abs(dx) + Math.abs(dy) < 0.6) { [e.x, e.y] = e.to; continue; } const k = e.drag ? 1 : 0.28; e.x += dx * k; e.y += dy * k; on = true; } this.draw(); if (on) this.go(); }); }
    draw() { for (const e of this.ends.values()) { const [a, b] = e.from, y = e.y + 32, c = Math.max(26, Math.abs(b - y) * 0.55); e.b.style.transform = `translate(${e.x}px, ${e.y}px)`; e.wire.setAttribute("d", `M${a} ${b}C${a} ${b - c} ${e.x} ${y + c} ${e.x} ${y}`); } }

    /* A plug: a click takes it, a click on a socket puts it in. Or it is dragged there. */
    grip(part, e) {
        const b = e.b; let from = null, moved = false, skip = false;
        b.addEventListener("pointerdown", q => { if (q.button) return; q.preventDefault(); b.focus({ preventScroll: true }); b.setPointerCapture(q.pointerId); from = { id: q.pointerId, x: q.clientX, y: q.clientY }; moved = false; });
        b.addEventListener("pointermove", q => { if (from?.id !== q.pointerId || !moved && Math.hypot(q.clientX - from.x, q.clientY - from.y) < 6) return; if (!moved) { moved = true; this.take(part); } const r = this.root.getBoundingClientRect(); e.drag = [q.clientX - r.left, q.clientY - r.top - 12]; this.near(e.drag); this.place(); });
        const up = q => { if (from?.id !== q.pointerId) return; from = null; if (!moved) return; e.drag = null; skip = true; setTimeout(() => { skip = false; }, 0); const id = this.close; this.near(null); if (id && q.type === "pointerup") this.put(part, id, true); else this.drop(part); };
        b.addEventListener("pointerup", up); b.addEventListener("pointercancel", up); b.addEventListener("click", q => { if (skip) return; if (this.hand === part) this.drop(part, q.detail === 0); else this.take(part, q.detail === 0); });
    }
    near(at) { this.close = null; let d = 34; if (at) for (const [id, [x, y]] of Object.entries(this.spots)) { const q = Math.hypot(x - at[0], (y - at[1]) * 0.6); if (q < d) { d = q; this.close = id; } } for (const [id, b] of this.holes) b.classList.toggle("near", id === this.close); }
    take(part, keys = false) { const was = this.plugs[part]; this.hand = part; if (was) { this.plugs[part] = null; this.on.plug(part, null); } this.refresh(); this.on.hand(part); if (keys) this.holes.get(was && fits(part, was) ? was : fits(part, this.at) ? this.at : "x1")?.focus(); }
    put(part, id, dragged = false) {
        if (!fits(part, id)) { this.on.no(part, id); if (dragged) { this.hand = null; this.refresh(); } return; }
        for (const [q, s] of Object.entries(this.plugs)) if (s === id && q !== part) this.plugs[q] = null; const keys = document.activeElement?.classList.contains("sockets-hole"); this.plugs[part] = id; this.hand = null; this.refresh(); this.on.plug(part, id); if (keys) this.ends.get(part).work.focus();
    }
    drop(part, keys = false) { this.hand = null; if (this.plugs[part]) { this.plugs[part] = null; this.on.plug(part, null); } this.refresh(); this.on.hand(null); if (keys) this.ends.get(part).b.focus(); }
    pick(id) { if (this.hand) this.put(this.hand, id); else this.on.look(id); }

    work(part, v) {
        const e = this.ends.get(part), on = Array.isArray(v) ? Math.hypot(...v) > 0.05 : v > 0.02; this.worked[part] = v; e.d.show(v, part); e.item.classList.toggle("on", on); e.b.classList.toggle("on", on);
        const s = sends(this.plugs, this.worked), b = {}; for (const k of new Set([...Object.keys(this.sent || {}), ...Object.keys(s.buttons)])) b[k] = s.buttons[k] || 0; this.sent = s.buttons; controls.play({ lx: s.lx, ly: s.ly, rx: s.rx, ry: s.ry, buttons: b }); this.on.work(part, v, on);
    }

    refresh() {
        const used = Object.fromEntries(Object.entries(this.plugs).filter(([p, s]) => s && this.ends.has(p)).map(([p, s]) => [s, p])); this.root.classList.toggle("taking", !!this.hand);
        for (const [id, b] of this.holes) { const p = used[id], no = !!this.hand && !fits(this.hand, id); b.classList.toggle("full", !!p); b.classList.toggle("no", no); b.style.setProperty("--tone", p ? this.ends.get(p).tone : ""); b.setAttribute("aria-label", `${socket(id).long}. ${p ? `In it: ${low(PARTS[p].name)}.` : "Empty."}${no ? " The plug in your hand doesn\u2019t go here." : ""}`); }
        for (const [p, e] of this.ends) { const s = this.plugs[p], held = this.hand === p; e.b.classList.toggle("in", !!s); e.b.classList.toggle("held", held); e.item.classList.toggle("off", !s); e.said.textContent = s ? socket(s).name : ""; e.b.setAttribute("aria-label", `Plug of the ${low(PARTS[p].name)}, ${s ? "in the socket " + socket(s).long : held ? "in your hand" : "in no socket"}`); e.b.setAttribute("aria-pressed", held); }
        this.place();
    }
    /* Lights the sockets that are in use. */
    glow(s) { const mine = {}; for (const [p, id] of Object.entries(this.plugs)) if (id && this.ends.has(p)) { const v = this.worked[p]; mine[id] = Array.isArray(v) ? Math.hypot(...v) : v || 0; } for (const [id, b] of this.holes) { const v = Math.max(level(id, s), id[0] === "x" && id.length > 1 ? mine[id] || 0 : 0); b.classList.toggle("on", v > 0.05); b.style.setProperty("--v", v); } }
}

/* ---- Sockets: what a socket is ---- */

const did = new Set();                                          // what somebody has done, for the steps
function socketsTab() {
    const ui = build("sockets"), at = stat(ui.stats, "Socket"), gets = stat(ui.stats, "The game gets"), above = el("div", "sockets-top", stage), left = el("figure", "", above), right = el("figure", "", above); face(left); el("figcaption", "", left, "A white box from 2018. Below it, its back.");
    const pad = new Pad(el("div", "", right), controls, { look: "xbox", spring: true, label: "An ordinary controller" }); el("figcaption", "", right, "An ordinary controller"); leave.push(() => pad.remove());
    const START = ["Each button of a controller from 2018 has a socket on this box.", "Take a plug from the table, and choose a socket."], back = part => ["Put it back", () => bench.drop(part)];
    const lists = new Map(), steps = tasks(ui.steps, [
        { text: "Plug the large button into any socket. Then press it.", hint: "The other controller lights up too.", done: () => did.has("big") },
        { text: "Let the large button open the menu.", hint: "The socket has the button\u2019s name.", done: () => did.has("menu") },
        { text: "Plug in the stick. Which sockets take it?", done: () => did.has("stick") },
        { text: "Put the pedal into RT and push it slowly. Then try it in A.", done: () => did.has("far") && did.has("flat") },
        { text: "Count the sockets. Then count the buttons and sticks of the ordinary controller.", hint: "Its round button counts, and a stick can be pressed too. Leave out the small Share button: it came in 2020." },
    ], { keep: true });
    const bench = new Bench(stage, FREE, { plugs: S.free, on: {
        plug(part, id) { keep({ plugs: pack(S.free) }); show(); if (id) { const n = PARTS[part].name; ui.tell(`${n} in ${label(id)}.`, PARTS[part].kind === "stick" ? "Move it and watch the other controller." : PARTS[part].kind === "far" ? "Push it slowly, and watch the number." : "Press it and watch the other controller."); } },
        hand(part) { if (part) ui.tell(`The plug of the ${low(PARTS[part].name)} is in your hand.`, "Choose a socket.", back(part)); else ui.tell(...START); show(); },
        no(part, id) { ui.tell(`${label(id)} doesn\u2019t take a stick.`, "It hears one thing, and a stick moves in all directions. Try X1 or X2.", bench.hand ? back(part) : null); did.add("no"); },
        look(id) { const s = socket(id), used = Object.entries(S.free).find(([, q]) => q === id); pad.point(id === "x1" ? "ls" : id === "x2" ? "rs" : id); at.set(s.name); gets.set(null); ui.tell(`This socket is ${id === "x1" ? "X1, an extra one" : id === "x2" ? "X2, an extra one" : "the " + (s.name === s.long ? s.name + " button" : low(s.long))}.`, id === "x1" || id === "x2" ? `It takes a stick, which then is the ${id === "x1" ? "left" : "right"} stick.` : s.fine ? "It also hears how far a part is pushed." : `It hears on and off.${used ? "" : " Any switch with this plug fits."}`); },
        work(part, v, on) {
            const id = S.free[part], n = PARTS[part].name; if (!id) { if (on) ui.tell("Nothing happens. Its plug is in no socket.", "Take the plug and choose a socket."); return; } if (!on) { gets.set(PARTS[part].kind === "stick" ? "0" : 0); return; }
            const s = socket(id), far = PARTS[part].kind === "far"; at.set(s.name); pad.point(null);
            if (PARTS[part].kind === "stick") { did.add("stick"); gets.set(`${fmt(v[0], 1)}, ${fmt(v[1], 1)}`); ui.tell(`The game gets the ${id === "x1" ? "left" : "right"} stick.`, "Two numbers: how far to the side, and how far up."); }
            else if (far && s.fine && id !== "x1" && id !== "x2") { if (v > 0.1 && v < 0.9) did.add("far"); gets.set(v); ui.tell(`The game gets ${spoken(id)}, and how far.`, "A trigger measures, so half gas is half gas."); }
            else { const go = v > 0.5; gets.set(go ? 1 : 0); if (far && id === "a" && go) did.add("flat"); if (part === "big") { did.add("big"); if (id === "start") did.add("menu"); } ui.tell(go ? `The game gets ${spoken(id)}.` : "Nothing yet.", go ? far ? "On is on. Pushing further changes nothing." : "It can\u2019t tell which button somebody pressed." : "This socket hears on and off. Push further."); }
            steps();
        },
    } });
    el("h2", "", ui.panel, "Where the plugs are"); const list = el("div", "sockets-list", ui.panel);
    for (const p of FREE) { const l = el("label", "", list), s = el("select", "field", l); el("span", "", l, PARTS[p].name); l.prepend(l.lastChild); s.append(new Option("no socket", "")); for (const q of SOCKETS) if (fits(p, q.id)) s.append(new Option(q.name === q.long ? q.name : `${q.name}, ${low(q.long.replace(/^X[12], /, ""))}`, q.id)); s.addEventListener("change", () => { if (s.value) bench.put(p, s.value); else { S.free[p] = null; bench.refresh(); bench.on.plug(p, null); ui.tell(...START); } }); lists.set(p, s); }
    function show() { for (const [p, s] of lists) s.value = S.free[p] || ""; }
    hear("state", s => bench.glow(s)); hear("press", k => { if (controls.source.kind !== "real") return; const s = socket(k); if (!s) return; at.set(s.name); gets.set(1); ui.tell(`You pressed ${/^[lr]s$/.test(k) ? `the ${k === "ls" ? "left" : "right"} stick in` : spoken(k)}. That is this socket.`, "A part in it does the same."); });
    show(); bench.glow(controls.state); ui.tell(...START); globalThis.lab.bench = bench;
}

/* ---- Players: three players, a game for each, and what stands in the way ---- */

const BY = { pad: r => `pad ${r.at.toUpperCase()}`, hands: () => "hands", friend: () => "the friend", game: () => "the game", voice: () => "a voice" };
const worker = r => !r.by ? "" : BY[r.by] ? BY[r.by](r) : low(PARTS[r.by].name).replace("foot button", "button");

function playersTab() {
    const ui = build("players"), acts = el("ul", "sockets-acts", stage), field = el("div", "sockets-field", stage); acts.setAttribute("aria-label", "What the game asks for"); let bench = null, pad = null, cards = [], rows = [];
    choice(ui.panel, "Player", Object.entries(PLAYERS).map(([k, p]) => [k, k === "soccer" ? "Soccer" : p.name]), S.who, v => { S.who = v; S.change = "none"; fresh(); });
    const about = el("p", "sockets-about", ui.panel);
    const which = choice(ui.panel, "Controller", [["0", "Ordinary"], ["1", "Box with sockets"]], S.box ? "1" : "0", v => { S.box = v === "1"; fresh(); });
    const change = choice(ui.panel, "What changes?", Object.entries(CHANGES), S.change, v => { S.change = v; const more = shelf(S.who, v); if (PLAYERS[S.who].more && !more.includes(PLAYERS[S.who].more)) S.plugs[S.who][PLAYERS[S.who].more] = null; if (bench && more.length !== bench.ends.size) bench.fill(more); draw(); }); change.root.classList.add("sockets-changes");
    const steps = tasks(ui.steps, [
        { text: "The racer has an ordinary controller. How much of the game is in reach?", done: () => tried.has("racer.plain") },
        { text: "Take the box with sockets. Plug in all four parts.", done: () => tried.has("racer.full") },
        { text: "One thing stays out of reach. Choose which one, and say why.", hint: "There is more than one good answer." },
        { text: "Try each change. Which ones let the racer all the way in?", done: () => whole.has("racer") && ["more", "half", "friend", "self", "aloud"].every(c => tried.has("racer." + c)) },
        { text: "Now the soccer player and the explorer. What stands in their way?", done: () => whole.has("soccer") && whole.has("explorer") },
    ], { keep: true });
    ui.table.className = "readings sockets-layout"; el("h2", "", ui.table, "The layout as a list"); const table = el("table", "", el("div", "readings-scroll", ui.table)), head = el("tr", "", el("thead", "", table)); for (const t of ["In the game", "Socket", "Worked with"]) el("th", "", head, t).scope = "col"; const body = el("tbody", "", table);

    function fresh() {
        const p = PLAYERS[S.who], have = shelf(S.who, S.change); bench?.watch.disconnect(); pad?.remove(); pad = null; field.replaceChildren(); change.set(S.change); which.set(S.box ? "1" : "0");
        about.replaceChildren(); el("b", "", about, `Wants to ${p.wants}.`); about.append(" Works: " + low(p.works));
        const own = root => { const box = el("div", "sockets-own", root); pad = new Pad(box, controls, { look: "xbox", spring: true, label: "An ordinary controller" }); };
        bench = new Bench(field, have, { plugs: S.plugs[S.who], plain: S.box ? null : own, on: {
            table(t) { if (S.box && p.pads) { const i = el("div", "sockets-item wide", t); face(i); el("div", "sockets-names", i).append(el("b", "", null, "Pads A and B, on the front")); } if (S.box && p.hands) own(t); },
            plug() { draw(); }, hand(part) { draw(part); }, look(id) { const a = p.acts.find(q => q.at === id); ui.tell(a ? `${label(id)}: ${low(a.name)}.` : `The game has no use for ${label(id)}.`, a ? "" : "Of 19 sockets it asks for " + p.acts.length + "."); },
            no(part, id) { ui.tell(id ? `${label(id)} doesn\u2019t take a stick.` : "There is no socket on this controller.", id ? "A stick goes into X1 or X2." : "The plug has nowhere to go."); }, work(part, v, on) { if (on && !S.plugs[S.who][part]) ui.tell("Nothing happens. Its plug is in no socket.", S.box ? "Take the plug and choose a socket." : "This controller has none."); },
        } });
        if (!S.box) bench.pick = () => {}; if (!S.box) for (const [part, e] of bench.ends) e.b.addEventListener("click", () => { bench.hand = null; bench.refresh(); bench.on.no(part); });
        for (const [id, b] of bench.holes) b.classList.toggle("asked", p.acts.some(a => a.at === id)); globalThis.lab.bench = bench;

        acts.replaceChildren(); acts.style.setProperty("--n", p.acts.length); cards = p.acts.map(a => { const li = el("li", "sockets-act", acts); el("b", "", li, a.name); el("span", "", li, a.at === "x1" ? "left stick" : a.at === "x2" ? "right stick" : /^[abxy]$/.test(a.at) ? label(a.at) + " button" : spoken(a.at).replace(/^the /, "")); const by = el("em", "", li); li.addEventListener("pointerenter", () => pad?.point(a.at === "x1" ? "ls" : a.at === "x2" ? "rs" : a.at)); li.addEventListener("pointerleave", () => pad?.point(null)); return { a, li, by }; });
        body.replaceChildren(); rows = p.acts.map(a => {
            const tr = el("tr", "", body); el("th", "", tr, a.name).scope = "row"; el("td", "", tr, S.box ? socket(a.at).name : ""); const td = el("td", "", tr), can = S.box ? shelf(S.who, "half").filter(q => a.at === "x1" || a.at === "x2" ? PARTS[q].kind === "stick" : PARTS[q].kind !== "stick") : []; let s = null, t = null;
            if (can.length) { s = el("select", "field", td); s.setAttribute("aria-label", `${a.name} is worked with`); s.append(new Option("nobody", "")); for (const q of can) s.append(new Option(low(PARTS[q].name), q)); s.addEventListener("change", () => { const old = Object.keys(S.plugs[S.who]).find(q => S.plugs[S.who][q] === a.at); if (old) S.plugs[S.who][old] = null; if (s.value) bench.put(s.value, a.at); else { bench.refresh(); draw(); } }); } else t = el("span", "", td);
            return { a, s, t };
        });
        draw();
    }

    /* What the layout reaches, in the words of the word line. */
    function draw(held = null) {
        const p = PLAYERS[S.who], now = layout(S.who, { box: S.box, plugs: S.plugs[S.who], change: S.change }), have = shelf(S.who, S.change), out = now.rows.filter(r => !r.by), free = have.filter(q => !S.plugs[S.who][q]), used = have.length - free.length, best = most(S.who, { box: S.box, change: S.change });
        keep({ who: S.who === "racer" ? null : S.who, box: S.box, change: S.change === "none" ? null : S.change, racer: pack(S.plugs.racer), soccer: pack(S.plugs.soccer) });
        if (!S.box) tried.add(S.who + ".plain"); if (S.box && now.own === most(S.who, { box: true }) && !free.length) tried.add(S.who + ".full"); if (S.change !== "none" && (S.box || p.hands)) tried.add(`${S.who}.${S.change}`); if (now.all) whole.add(S.who);
        now.rows.forEach((r, i) => { const c = cards[i], w = worker(r); c.li.classList.toggle("in", !!r.by); c.li.classList.toggle("other", ["friend", "game", "voice"].includes(r.by)); c.by.textContent = w || (r.seen ? "only a picture" : "out of reach"); const q = rows[i]; if (q.s) { q.s.value = PARTS[r.by] ? r.by : ""; q.s.options[0].text = w && !PARTS[r.by] ? w : "nobody"; for (const o of q.s.options) if (o.value) o.hidden = o.disabled = !have.includes(o.value); } else q.t.textContent = w || "nobody"; });
        const names = out.map(r => low(r.name)), last = names.join(", ").replace(/, ([^,]*)$/, " and $1"), miss = `${last[0]?.toUpperCase()}${last.slice(1)} ${names.length > 1 ? "stay" : "stays"} out of reach.`, sum = `${now.n} of ${now.of}.`; let big, small = "", act = null;
        if (held) { big = `The plug of the ${low(PARTS[held].name)} is in your hand.`; small = "Choose a socket."; act = ["Put it back", () => bench.drop(held)]; }
        else if (!S.box && !p.hands) { big = `${sum} The ordinary controller asks for two hands and both thumbs.`; small = S.change === "none" ? "The parts on the table find no socket on it." : S.change === "friend" ? "The friend could do all of it, and this player would only watch." : S.change === "self" ? `The game does one thing. ${miss}` : "It still has no socket for the parts on the table."; }
        else if (S.change === "friend" && now.all) { big = `${sum} Everything is done, as long as the friend is there.`; small = p.hands ? "The friend reads the map out loud." : `The friend does this: ${low(now.rows.filter(r => r.by === "friend").map(r => r.name).join(", "))}.`; }
        else if (p.hands) { big = now.all ? `${sum} The game reads the map out loud.` : `${sum} The map is only a picture, and this player goes by ear.`; small = { none: S.box ? "The sockets change nothing. The hands reached every button before." : "The hands reach every button of the game.", more: "Ten more sockets, and the map is as silent as before.", half: "This player needs no parts.", self: "The game jumps by itself now. The map is as silent as before.", aloud: "A player who sees can listen too, and keep both eyes on the path." }[S.change] || ""; }
        else if (now.all) { big = `${sum} The whole game is in reach.`; small = S.change === "half" ? "It was the price." : S.change === "self" ? "Nobody has to ask anybody, every time they want to play." : ""; }
        else if (free.length && now.n < best) { big = used ? `${sum} ${free.length === 1 ? "One plug is" : free.length + " plugs are"} still free.` : `${sum} Now there are sockets. Take a plug.`; small = S.change === "self" ? `The game takes care of this: ${low(now.rows.find(r => r.by === "game").name)}.` : S.change === "half" && !S.plugs[S.who][p.more] ? "One more button stands on the table." : "The marked sockets are the ones that this game asks for."; }
        else { const empty = (S.change === "more" ? 29 : 19) - used; big = `${sum} ${miss}`; small = { none: S.who === "racer" ? "Four things that this player can work, and five that the game asks for." : "There is money for three parts, and all three are in use.", more: `${empty} sockets are empty now. ${S.who === "racer" ? "The player has nothing left to work them with." : "There is no part left for them."}`, half: "This player has a part for everything that the player can work.", self: "", aloud: "This player can see a map. It changes nothing here.", friend: "" }[S.change]; }
        ui.tell(big, small, act); steps();
    }
    const light = s => { bench?.glow(s); for (const { a, li } of cards) li.classList.toggle("on", level(a.at, s) > 0.05); }; hear("state", light);
    leave.push(() => { bench?.watch.disconnect(); pad?.remove(); }); fresh();
}

/* ---- Years: seven controllers and a letter ---- */

function yearsTab() {
    const ui = build("years"), wall = el("div", "sockets-wall", stage), info = el("div", "sockets-info", stage), tiles = new Map(); wall.setAttribute("role", "group"); wall.setAttribute("aria-label", "Seven controllers and a letter"); let said = new Set();
    for (const c of CARDS) {
        const b = el("button", "sockets-card" + (c.letter ? " letter" : ""), wall); b.type = "button"; el("b", "", b, c.year); el("span", "pic", b).append(c.pic && by(c.pic)?.pic ? picture(c.pic, { alt: "", sizes: "200px" }) : PICTURES[c.id]());
        el("span", "name", b, c.title); el("small", "", b, c.by); el("span", "asks", b, c.asks); const marks = el("span", "marks", b); if (!c.letter) for (const k of Object.keys(WAYS)) marks.append(sign(k)); b.addEventListener("click", () => open(c.id)); tiles.set(c.id, { b, marks });
    }
    const title = el("h2", "", ui.panel), ask = el("p", "quiet", ui.panel), picks = chips(ui.panel, "It can be worked with", Object.entries(WAYS), said, (k, on) => { said[on ? "add" : "delete"](k); check.disabled = false; }); picks.root.classList.add("sockets-ways"); picks.root.querySelectorAll("label span").forEach((s, i) => s.prepend(sign(Object.keys(WAYS)[i])));
    const check = button(ui.panel, "Check with the sources", () => test(), "ember"), result = el("ul", "sockets-result", ui.panel); result.setAttribute("aria-live", "polite");
    toggle(ui.panel, "Show all answers", S.show, v => { S.show = v; keep({ show: v }); draw(); });
    const steps = tasks(ui.steps, [
        { text: "Open 1977 and 1982. With what can each one be worked?", done: () => known.has("stick") && known.has("five") },
        { text: "Open 1989. Who had to ask, and what did it cost?", done: () => opened.has("free") },
        { text: "Judge all seven controllers.", done: () => CARDS.every(c => c.letter || known.has(c.id)) },
        { text: "Find a card where the maker is the one who speaks. What would a player add?" },
    ], { keep: true });
    ui.table.className = "readings sockets-prices"; el("h2", "", ui.table, "Prices and sources"); const table = el("table", "", el("div", "readings-scroll", ui.table)), head = el("tr", "", el("thead", "", table)); for (const t of ["Year", "Price then", "Who says so"]) el("th", "", head, t).scope = "col"; const body = el("tbody", "", table); for (const c of CARDS) if (!c.letter) { const tr = el("tr", "", body); el("th", "", tr, c.year).scope = "row"; el("td", "", tr, c.price); el("td", "", tr, c.says); }

    function open(id) { S.card = id; keep({ card: id === "stick" ? null : id }); opened.add(id); said = new Set(); for (const k of Object.keys(WAYS)) picks.set(k, false); result.replaceChildren(); draw(); steps(); }
    function answers(c) { result.replaceChildren(); for (const k of Object.keys(WAYS)) { const v = c.works[k], li = el("li", v === 1 ? "yes" : v ? "both" : "no", result); li.append(sign(k)); const t = el("span", "", li); el("b", "", t, v === 1 ? `${WAYS[k]}: yes. ` : v ? `${WAYS[k]}: one can argue. ` : `${WAYS[k]}: no. `); t.append(c.why[k]); } }
    function test() {
        const c = card(S.card), j = judge(c, said); if (!said.size) { ui.tell("Choose at least one of the four.", "More than one can be right."); return; }
        if (j.not.length) { ui.tell(`${j.fit.length + j.open.length} of 4 fit. Look again at this: ${j.not.map(k => low(WAYS[k])).join(", ")}.`, "Read what the controller asks for."); say(`Look again at ${j.not.map(k => WAYS[k]).join(", ")}`); return; }
        known.add(c.id); draw(); const n = Object.values(c.works).filter(v => v === 1).length; ui.tell(n === 1 ? "That fits. It was made for one way to play." : `That fits. It lets in ${n === 4 ? "all four" : n} ways to play.`, j.open.length ? `These can be argued: ${j.open.map(k => low(WAYS[k])).join(", ")}.` : "The reasons stand beside it."); steps();
    }
    function draw() {
        const c = card(S.card); for (const [id, { b, marks }] of tiles) { const q = card(id), open = S.show || known.has(id); b.setAttribute("aria-pressed", id === S.card); b.classList.toggle("open", open); [...marks.children].forEach((m, i) => { const v = q.works[Object.keys(WAYS)[i]]; m.setAttribute("class", "sockets-sign" + (open ? v === 1 ? " yes" : v ? " both" : " no" : "")); }); b.setAttribute("aria-label", `${q.year}: ${q.title}.${open && !q.letter ? " Works with " + Object.keys(WAYS).filter(k => q.works[k] === 1).map(k => low(WAYS[k])).join(", ") + "." : ""}`); }
        info.replaceChildren(); el("h2", "", info, `${c.year}: ${low(c.title).replace("19 s", "19 s")}`); const dl = el("dl", "", info), row = (a, t) => { if (!t) return; el("dt", "", dl, a); el("dd", "", dl, t); }; row(c.letter ? "What it says" : "It asks for", c.asks); row("Price then", c.price); row("Who made it", c.made); row("Who had to ask", c.asked); row("Who says so", c.says);
        title.textContent = `${c.year}: ${low(c.title)}`; ask.textContent = c.letter ? "This card is no controller. It shows how people found one before the web." : S.show || known.has(c.id) ? "This is what the sources say." : "With what alone can it be worked? Choose all that fit."; picks.root.hidden = check.hidden = c.letter || S.show || known.has(c.id); result.hidden = c.letter; if (S.show || known.has(c.id)) { if (!c.letter) answers(c); } else result.replaceChildren();
        ui.tell(c.letter ? "Who had to ask, and whom did they ask?" : S.show ? "Whom did each controller let in?" : "Who can work it?", c.letter ? "This parent wrote from the other side of the world." : S.show ? "The four signs stand for two hands, one hand, an arm or a foot, and the mouth." : `Read what the controller of ${c.year} asks for. Then choose.`);
    }
    hear("press", k => { const d = { left: -1, right: 1 }[k]; if (d) open(CARDS[(CARDS.findIndex(c => c.id === S.card) + d + CARDS.length) % CARDS.length].id); }); opened.add(S.card); draw(); steps();
}

const TABS = { sockets: socketsTab, players: playersTab, years: yearsTab };
function go(what) { keep({ do: what === "sockets" ? null : what }); globalThis.lab.doing = what; TABS[what](); }
globalThis.lab = { controls, S, tried, whole, known };
go(TABS[setup.do] ? setup.do : "sockets");
