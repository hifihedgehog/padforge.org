/* The contract lab: a pad with a stick and a few buttons, drawn twice. In ember it is the one in the player's hand, in cold blue
   the one that the PC believes in. Between them runs the report, bit by bit in the order in which the cable carries it, and the
   contract stands below in clauses. */

import { el } from "../lib/ui.js";
import { hex, show, minus } from "./model.js";

const NS = "http://www.w3.org/2000/svg", W = 320, H = 176, BODY = "M70 12H250C294 12 316 56 314 106C313 146 300 168 278 168C252 168 246 136 216 136H104C74 136 68 168 42 168C20 168 7 146 6 106C4 56 26 12 70 12Z", GATE = { x: 100, y: 74, half: 44, move: 27, knob: 20 };
const svg = (n, a, p, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; if (p) p.append(e); return e; }, pct = (v, all) => `${v / all * 100}%`;

/* Where n buttons sit: x, y and the radius. */
export function spots(n) {
    if (n <= 3) return [[[230, 74, 18]], [[206, 90, 18], [252, 58, 18]], [[190, 96, 16], [226, 74, 16], [262, 52, 16]]][n - 1] || [];
    const c = Math.ceil(n / 2), r = 14; return Array.from({ length: n }, (_, i) => [228 + (i % c - (c - 1) / 2) * 33, i < c ? 56 : 93, r]);
}

/* A picture of the pad. set({ n, down, ax, ay, stick, off, words }): off is "" or "no", which draws an outline and the words in it. */
export class Device {
    #key = ""; #knob; #lamps = [];
    constructor(root, { live = false, onStick, onButton, limit = 127 } = {}) {
        const room = el("div", "room", root); this.root = el("div", "device" + (live ? " live" : ""), room); this.svg = svg("svg", { viewBox: `0 0 ${W} ${H}`, "aria-hidden": "true" }, this.root); Object.assign(this, { live, onStick, onButton, limit, buttons: [], at: [0, 0] });
        if (live) this.#gate();
    }
    set({ n = 2, down = [], ax = 0, ay = 0, stick = true, off = "", words = "" }) {
        const some = Math.min(n, 8), key = [some, stick, off, words].join();
        if (key !== this.#key) {
            this.#key = key; const s = this.svg; s.replaceChildren(); this.#lamps = []; this.#knob = null; svg("path", { d: BODY, class: "body" + (off ? " off" : "") }, s);
            if (off) { const l = words.split("|"); l.forEach((t, i) => svg("text", { x: W / 2, y: 80 + (i - (l.length - 1) / 2) * 23, "text-anchor": "middle", class: "note" }, s, t)); }
            else {
                if (stick) { svg("rect", { x: GATE.x - GATE.half, y: GATE.y - GATE.half, width: 2 * GATE.half, height: 2 * GATE.half, rx: 20, class: "gate-in" }, s); svg("path", { d: `M${GATE.x - GATE.half + 7} ${GATE.y}H${GATE.x + GATE.half - 7}M${GATE.x} ${GATE.y - GATE.half + 7}V${GATE.y + GATE.half - 7}`, class: "cross" }, s); this.#knob = svg("circle", { r: GATE.knob, class: "knob" }, s); }
                spots(some).forEach(([x, y, r], i) => { const g = svg("g", { class: "lamp" }, s); svg("circle", { cx: x, cy: y, r }, g); svg("text", { x, y: y + r * .36, "text-anchor": "middle", "font-size": r }, g, i + 1); this.#lamps.push(g); });
            }
            if (this.live) this.#spots(some);
        }
        if (this.#knob) { this.#knob.setAttribute("cx", GATE.x + ax * GATE.move); this.#knob.setAttribute("cy", GATE.y + ay * GATE.move); }
        this.#lamps.forEach((g, i) => g.classList.toggle("on", !!down[i])); this.buttons.forEach((b, i) => b.setAttribute("aria-pressed", !!down[i]));
    }
    /* The stick takes the mouse, a finger and the arrow keys, and it stays where it is left. */
    #gate() {
        const g = this.gate = el("div", "gate", this.root), l = this.limit; Object.assign(g.style, { left: pct(GATE.x - GATE.half, W), top: pct(GATE.y - GATE.half, H), width: pct(2 * GATE.half, W), height: pct(2 * GATE.half, H) });
        g.tabIndex = 0; g.setAttribute("role", "slider"); g.setAttribute("aria-label", "Stick. Arrow keys move it, with Shift one step at a time. Home centers it."); g.setAttribute("aria-valuemin", -l); g.setAttribute("aria-valuemax", l); this.tell(0, 0);
        const c = v => Math.max(-l, Math.min(l, Math.round(v))) || 0; let id = null;
        const to = e => { const b = this.root.getBoundingClientRect(), k = b.width / W; this.onStick(c(((e.clientX - b.left) / k - GATE.x) / GATE.move * l), c(((e.clientY - b.top) / k - GATE.y) / GATE.move * l)); };
        g.addEventListener("pointerdown", e => { e.preventDefault(); g.focus({ preventScroll: true }); id = e.pointerId; try { g.setPointerCapture(id); } catch { /* a program pressed it */ } to(e); }); g.addEventListener("pointermove", e => { if (e.pointerId === id) to(e); });
        const up = e => { if (e.pointerId === id) id = null; }; g.addEventListener("pointerup", up); g.addEventListener("pointercancel", up); g.addEventListener("dblclick", () => this.onStick(0, 0));
        g.addEventListener("keydown", e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], q = e.shiftKey ? 1 : 8; if (e.key === "Home") this.onStick(0, 0); else if (d) this.onStick(c(this.at[0] + d[0] * q), c(this.at[1] + d[1] * q)); else return; e.preventDefault(); });
    }
    tell(x, y) { this.at = [x, y]; if (this.gate) { this.gate.setAttribute("aria-valuenow", x); this.gate.setAttribute("aria-valuetext", `X ${x < 0 ? "minus " + -x : x}, Y ${y < 0 ? "minus " + -y : y}`); } }
    #spots(n) {
        for (const b of this.buttons) b.remove();
        this.buttons = spots(n).map(([x, y, r], i) => { const b = el("button", "spot", this.root), q = r + 5; b.type = "button"; b.setAttribute("aria-label", `Button ${i + 1}`); Object.assign(b.style, { left: pct(x - q, W), top: pct(y - q, H), width: pct(2 * q, W), height: pct(2 * q, H) }); b.addEventListener("click", () => this.onButton(i)); return b; });
    }
}

/* The report: three bytes in hex, and under them their 24 bits, the lowest bit of each byte first. lanes: [[name, tone]]. */
export class Strip {
    constructor(root, lanes) {
        this.root = el("div", "strip", root); this.lanes = lanes.map(([name, tone]) => {
            const l = el("div", "lane " + tone, this.root); l.setAttribute("role", "img"); const h = [0, 1, 2].map(i => { const b = el("div", "byte", l); if (!i && name) el("span", "", b, name); return el("b", "", b); });
            return { l, name, h, bits: Array.from({ length: 24 }, () => el("i", "", l)) };
        }); this.cut = el("div", "cuts", this.root); this.more = el("p", "more", this.root);
    }
    set(i, report, other) {
        const q = this.lanes[i], s = report ? show(report) : ""; q.h.forEach((b, k) => { b.textContent = report ? hex(report[k]) : "\u2013"; }); q.l.setAttribute("aria-label", `${q.name || "The report"}: ${s || "nothing"}`);
        q.bits.forEach((c, k) => { const v = report ? report[k >> 3] >> (k & 7) & 1 : null, o = other ? other[k >> 3] >> (k & 7) & 1 : v; c.textContent = v === null ? "" : v; c.className = (v ? "one" : "") + (v !== null && o !== v ? " off" : ""); });
    }
    /* How the contract cuts the report. A field that runs over the third byte is cut at its end, and the rest is told. */
    cuts(fields, bits) {
        this.cut.replaceChildren(); let last = 0; const late = [];
        for (const f of fields) { if (!f.bits) continue; if (f.at >= 24) { late.push(f.name); continue; } const e = Math.min(24, f.at + f.bits), c = el("div", "cut" + (f.empty ? " empty" : "") + (f.at + f.bits > 24 ? " long" : ""), this.cut); c.style.gridColumn = `${f.at + 1} / ${e + 1}`; el("span", "", c, f.name.replace(/^button /, "").replace("no use", "?")); last = e; }
        this.more.textContent = bits > 24 ? `The contract promises ${bits - 24} more ${bits === 25 ? "bit" : "bits"}${late.length && late.length < 4 ? `, for ${late.join(" and ")}` : ""}.` : ""; this.more.hidden = bits <= 24;
        if (!last) el("div", "cut none", this.cut).style.gridColumn = "1 / 25";
    }
}

/* The contract, clause by clause. A gap is a field for two hex digits. told(index) hears a click, typed(place, value) a change. */
export class Clauses {
    constructor(root, { told, typed } = {}) { this.root = el("div", "clauses", root); this.root.setAttribute("role", "group"); this.root.setAttribute("aria-label", "The contract"); Object.assign(this, { told, typed, on: -1 }); }
    set(list, { fresh = new Set(), gaps = [] } = {}) {
        this.root.replaceChildren(); this.on = -1; this.fields = [];
        this.items = list.map((c, i) => {
            const place = c.at + 1, gap = gaps.includes(place), k = el(gap ? "label" : "button", "clause" + (c.kind === 0 ? " main" : "") + (fresh.has(i) ? " fresh" : ""), this.root);
            if (!gap) { k.type = "button"; k.textContent = show(c.bytes); k.addEventListener("click", () => { this.pick(i); this.told(i); }); return k; }
            k.classList.add("gap"); el("span", "", k, hex(c.bytes[0])); const f = el("input", "", k); Object.assign(f, { type: "text", maxLength: 2, spellcheck: false, autocomplete: "off", value: hex(c.bytes[1]), placeholder: "??" }); f.setAttribute("autocapitalize", "characters"); f.setAttribute("aria-label", `The byte behind ${hex(c.bytes[0])}, clause ${i + 1}`); this.fields.push(f);
            f.addEventListener("focus", () => { f.select(); this.pick(i); this.told(i); }); f.addEventListener("mouseup", e => { e.preventDefault(); f.select(); });      // Safari drops the selection when the button comes up
            f.addEventListener("input", () => { const t = f.value.trim(), ok = /^[0-9a-f]{2}$/i.test(t); f.toggleAttribute("aria-invalid", t !== "" && !/^[0-9a-f]{1,2}$/i.test(t)); this.typed(place, ok ? parseInt(t, 16) : null, i); });
            f.addEventListener("keydown", e => { if (e.key !== "Enter") return; e.preventDefault(); if (/^[0-9a-f]$/i.test(f.value.trim())) { f.value = "0" + f.value.trim().toUpperCase(); f.dispatchEvent(new Event("input")); } this.fields[(this.fields.indexOf(f) + 1) % this.fields.length].focus(); });
            f.addEventListener("blur", () => { if (/^[0-9a-f]$/i.test(f.value.trim())) { f.value = "0" + f.value.trim(); f.dispatchEvent(new Event("input")); } f.value = f.value.trim().toUpperCase(); });
            return k;
        });
    }
    pick(i) { this.items.forEach((k, q) => k.classList.toggle("on", q === i)); this.on = i; }
}

/* What a hand does or a PC believes, in one line: X 127, Y −127, button 2. */
export function line(p, state) {
    p.replaceChildren(); if (typeof state === "string") { p.textContent = state; return; }
    const v = (n, q) => { if (p.firstChild) p.append(" "); const s = el("span", "", p, n + " "); el("b", "", s, q); }, down = state.down.flatMap((on, i) => on ? [i + 1] : []); if (state.x !== undefined) v("X", minus(state.x)); if (state.y !== undefined) v("Y", minus(state.y)); if (state.down.length) v("down", down.length ? down.join(" ") : "\u2013");
}
