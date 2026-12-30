/* The two drawings of the turn lab: a controller on a ring of degrees, and a graph of a rate whose area counts.

     const dial = new Dial(element, { controls, label: "Controller, seen from above", ghost: true });
     dial.set(43.2, { base: 0, ghost: null });          // degrees. Turned to the left counts as plus, as in math
     dial.onTurn = (angle, fresh) => ...;               // makes it playable: mouse, fingers, arrow keys. fresh: a new grip or a key

     const graph = new Graph(element, { label, x: { max: 3, step: 0.5, unit: "s" }, y: { min: 0, max: 100, step: 20 } });
     graph.set({ slices, edges: true, curve: f or points, missed: f, dots: [[t, w]], tops: true, now: 1.2 });

   A slice goes from l to r and is a high at its left end and b at its right end. Area over the line is ember, area under it
   is cold and hatched. missed fills what lies between a function and the slices. */

import { colors, sharpCanvas } from "../lib/look.js";
import { el, fmt } from "../lib/ui.js";
import { Pad } from "../lib/pad.js";

const SVG = "http://www.w3.org/2000/svg", FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
const node = (n, a, p) => { const e = document.createElementNS(SVG, n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
const at = (deg, r) => [-Math.sin(deg * Math.PI / 180) * r, -Math.cos(deg * Math.PI / 180) * r].map(v => +v.toFixed(2)), IN = 84, OUT = 97;

/* The band of the ring from 0 to an angle. */
function band(deg) {
    const a = Math.max(-359.9, Math.min(359.9, deg)), big = Math.abs(a) > 180 ? 1 : 0, way = a > 0 ? 0 : 1;
    return Math.abs(a) < 0.05 ? "" : `M${at(0, OUT)}A${OUT} ${OUT} 0 ${big} ${way} ${at(a, OUT)}L${at(a, IN)}A${IN} ${IN} 0 ${big} ${1 - way} ${at(0, IN)}Z`;
}

export class Dial {
    constructor(root, { controls = null, look = "ps", label = "Controller, seen from above", ghost = false } = {}) {
        this.root = root; this.angle = 0; root.classList.add("turn-dial");
        const s = node("svg", { viewBox: "-122 -122 244 244", "aria-hidden": "true" }, root); this.ring = node("g", {}, s);
        for (let d = 0; d < 360; d += 10) { const [x1, y1] = at(d, OUT), [x2, y2] = at(d, d % 90 ? (d % 30 ? 91 : 88) : IN); node("line", { x1, y1, x2, y2, class: d % 90 ? "turn-tick" : "turn-tick far" }, this.ring); }
        node("circle", { r: OUT, class: "turn-ring" }, this.ring); this.band = node("path", { class: "turn-band" }, this.ring);
        for (const [d, x, y, side] of [[0, 1, -106, "middle"], [90, -102, 4.5, "end"], [180, 1, 115, "middle"], [-90, 102, 4.5, "start"]]) node("text", { x, y, class: "turn-deg", "text-anchor": side }, this.ring).textContent = fmt(d, 0) + "\u00b0";
        this.hand = node("path", { d: "M-7 -80L0 -92L7 -80Z", class: "turn-point" }, s);
        const body = c => { const b = el("div", "turn-body " + c, root), p = new Pad(el("div", "", b), controls, { look, play: false }); p.root.setAttribute("role", "img"); p.root.setAttribute("aria-label", label); return { b, p }; };
        this.body = body(""); this.ghost = ghost ? body("ghost") : null; if (this.ghost) this.ghost.p.root.setAttribute("aria-hidden", "true");
        this.set(0);
    }

    /* angle: where the controller points. base: where it stood at 0. ghost: where the sum thinks it points. */
    set(angle, { base = 0, ghost = null } = {}) {
        this.angle = angle; const g = this.ghost ? ghost ?? angle : angle;
        this.ring.setAttribute("transform", `rotate(${(-base).toFixed(2)})`); this.band.setAttribute("d", band(g - base)); this.hand.setAttribute("transform", `rotate(${(-g).toFixed(2)})`);
        this.body.b.style.transform = `rotate(${(-angle).toFixed(2)}deg)`; if (this.ghost) this.ghost.b.style.transform = `rotate(${(-g).toFixed(2)}deg)`;
        if (this.root.hasAttribute("aria-valuenow")) { const v = Math.round(angle - base); if (+this.root.getAttribute("aria-valuenow") !== v) { this.root.setAttribute("aria-valuenow", v); this.root.setAttribute("aria-valuetext", `${v < 0 ? "minus " : ""}${Math.abs(v)} degrees`); } }
    }

    set onTurn(fn) {
        const r = this.root, where = e => { const b = r.getBoundingClientRect(); return Math.atan2(b.left + b.width / 2 - e.clientX, b.top + b.height / 2 - e.clientY) * 180 / Math.PI; }; let id = null, last, to, want = 0;
        r.classList.add("live"); r.tabIndex = 0; for (const [k, v] of [["role", "slider"], ["aria-label", "Turn the controller. Arrow left turns it to the left."], ["aria-valuemin", -360], ["aria-valuemax", 360], ["aria-valuenow", 0]]) r.setAttribute(k, v);
        r.addEventListener("pointerdown", e => { e.preventDefault(); r.classList.add("mouse"); r.focus({ preventScroll: true }); id = e.pointerId; r.setPointerCapture(id); last = where(e); to = this.angle; r.classList.add("held"); fn(to, true); });
        r.addEventListener("pointermove", e => { if (e.pointerId !== id) return; const a = where(e); to += ((a - last + 540) % 360) - 180; last = a; fn(to, false); });
        r.addEventListener("blur", () => r.classList.remove("mouse")); const up = e => { if (e.pointerId === id) { id = null; r.classList.remove("held"); } }; r.addEventListener("pointerup", up); r.addEventListener("pointercancel", up);
        r.addEventListener("keydown", e => { const d = { ArrowLeft: 1, ArrowUp: 1, ArrowRight: -1, ArrowDown: -1 }[e.key]; r.classList.remove("mouse"); if (!d) return; e.preventDefault(); const late = performance.now() - (this.pressed || -1e9) > 1500; this.pressed = performance.now(); want = (late ? this.angle : want) + d * (e.shiftKey ? 5 : 15); fn(want, true); });
    }

    remove() { this.body.p.remove(); this.ghost?.p.remove(); }
}

export class Graph {
    #ask;
    constructor(root, { x, y, label }) { Object.assign(this, { root, x, y }); root.classList.add("chart", "turn-graph"); root.setAttribute("role", "img"); root.setAttribute("aria-label", label); this.#ask = sharpCanvas(root, (g, w, h) => this.#draw(g, w, h)); }
    set(v) { Object.assign(this, v); this.#ask(); }
    set label(t) { this.root.setAttribute("aria-label", t); }

    #draw(g, w, h) {
        const c = colors(), { x, y } = this, size = w > 1000 ? 18 : w > 560 ? 14 : 12.5, min = y.min || 0, digits = a => a.digits ?? Math.max(0, -Math.floor(Math.log10(a.step) + 1e-9)); g.font = `500 ${size}px ${FONT}`;
        const ticks = (lo, a) => { const o = []; for (let i = Math.ceil(lo / a.step - 1e-6); i * a.step <= a.max + 1e-9; i++) o.push(i * a.step); return o; }, ty = ticks(min, y), tx = ticks(0, x);
        const l = Math.ceil(Math.max(...ty.map(v => g.measureText(fmt(v, digits(y))).width))) + 15, t = size * 2.1, W = w - l - 18, H = h - t - size * 3.2 - 5, X = v => l + v / x.max * W, Y = v => t + (y.max - v) / (y.max - min) * H, line = (a, b, d, e) => { g.beginPath(); g.moveTo(a, b); g.lineTo(d, e); g.stroke(); }, crisp = v => Math.round(v) + 0.5;
        g.strokeStyle = c.line; g.lineWidth = 1; g.fillStyle = c.text2; g.textBaseline = "middle"; g.textAlign = "right"; for (const v of ty) { line(l, crisp(Y(v)), l + W, crisp(Y(v))); g.fillText(fmt(v, digits(y)), l - 8, Y(v)); }
        g.textAlign = "center"; g.textBaseline = "top"; let last = -1e9; for (const v of tx) { line(crisp(X(v)), t, crisp(X(v)), t + H); const s = fmt(v, digits(x)), q = g.measureText(s).width / 2; if (X(v) - q > last + 6) { g.fillText(s, X(v), t + H + 7); last = X(v) + q; } }
        g.fillStyle = c.text; g.font = `600 ${size}px ${FONT}`; g.textAlign = "right"; g.fillText(x.name || "Time (seconds)", l + W, t + H + 7 + size * 1.45); g.textAlign = "left"; g.textBaseline = "alphabetic"; g.fillText(y.name || "Rate (degrees per second)", 3, size + 1);

        g.save(); g.beginPath(); g.rect(l, t - 3, W + 3, H + 6); g.clip(); g.lineJoin = "round"; const zero = Y(Math.max(min, 0)), S = this.slices || [], many = S.length && W / S.length < 5;
        const shape = q => { g.moveTo(X(q.l), zero); g.lineTo(X(q.l), Y(q.a)); g.lineTo(X(q.r), Y(q.b)); g.lineTo(X(q.r), zero); g.closePath(); };
        const paint = (list, color, alpha) => { if (!list.length) return; g.beginPath(); for (const q of list) shape(q); g.fillStyle = color; g.globalAlpha = alpha; g.fill(); g.globalAlpha = 1; };
        const under = S.filter(q => q.a + q.b < 0); paint(S.filter(q => q.a + q.b >= 0), c.ember, 0.3); paint(under, c.cold, 0.3);
        if (under.length) { g.save(); g.beginPath(); for (const q of under) shape(q); g.clip(); g.strokeStyle = c.cold; g.globalAlpha = 0.65; g.lineWidth = 1.5; for (let v = l - H; v < l + W; v += 9) line(v, t + H, v + H, t); g.restore(); }
        if (this.missed && S.length) {
            g.fillStyle = c.cold; g.globalAlpha = 0.3; for (const q of S) { const n = Math.max(2, Math.ceil((X(q.r) - X(q.l)) / 3)); g.beginPath(); g.moveTo(X(q.l), Y(q.a)); g.lineTo(X(q.r), Y(q.b)); for (let i = n; i >= 0; i--) { const v = q.l + (q.r - q.l) * i / n; g.lineTo(X(v), Y(this.missed(v))); } g.closePath(); g.fill("evenodd"); } g.globalAlpha = 1;
        }
        if (this.edges && !many) { g.strokeStyle = c.ember; g.lineWidth = 1.75; g.beginPath(); for (const q of S) shape(q); g.stroke(); }
        g.strokeStyle = c.axis; g.lineWidth = 1.5; line(l, crisp(zero), l + W, crisp(zero)); g.restore(); g.strokeStyle = c.axis; g.lineWidth = 1.5; line(crisp(l), t, crisp(l), t + H);

        g.save(); g.beginPath(); g.rect(l, t - 3, W + 5, H + 6); g.clip(); g.lineCap = g.lineJoin = "round"; g.lineWidth = this.wide || 3; g.strokeStyle = this.curveColor === "cold" ? c.cold : c.ember;
        for (const [k, color] of [["old", c.text3], ["curve", g.strokeStyle]]) {
            const f = this[k]; if (!f) continue; g.beginPath(); g.strokeStyle = color; if (k === "old") { g.lineWidth = 2.5; g.setLineDash([7, 7]); }
            if (typeof f === "function") for (let i = 0; i <= W; i += 2) g[i ? "lineTo" : "moveTo"](X(i / W * x.max), Y(f(i / W * x.max)));
            else { const n = Math.max(1, Math.floor(f.length / W)); for (let i = 0; i < f.length; i += n) { let v = f[i]; if (n > 1) for (let j = i; j < Math.min(f.length, i + n); j++) if (((i / n) % 2 ? f[j][1] > v[1] : f[j][1] < v[1])) v = f[j]; g[i ? "lineTo" : "moveTo"](X(f[i][0]), Y(v[1])); } }
            g.stroke(); g.setLineDash([]); g.lineWidth = this.wide || 3;
        }
        g.restore();
        if (this.dots && !many) for (const [a, b] of this.dots) { g.beginPath(); g.arc(X(a), Y(b), W / this.dots.length > 24 ? 5.5 : 3.5, 0, 7); g.fillStyle = c.text; g.fill(); }
        if (this.now !== undefined && this.now !== null) { g.strokeStyle = c.text; g.lineWidth = 1.5; g.globalAlpha = 0.6; line(X(this.now), t, X(this.now), t + H); g.globalAlpha = 1; }
        if (this.tops) { g.font = `600 ${size}px ${FONT}`; g.textBaseline = "bottom"; g.lineWidth = 4; g.strokeStyle = c.field; for (const [a, b, s] of this.tops) { const q = g.measureText(s).width / 2, px = Math.max(l + q + 4, Math.min(l + W - q, X(a))); g.textAlign = "center"; g.strokeText(s, px, Y(b) - 9); g.fillStyle = c.text; g.fillText(s, px, Y(b) - 9); } }
    }
}
