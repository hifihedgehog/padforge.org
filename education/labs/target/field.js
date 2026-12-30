/* The field: a ring of targets, one of them lit, and the pointer of a stick. It draws, and it says where somebody tapped.

     const field = new Field(element, (at, time, kind) => ...);      at: [x, y] in units, up is positive. kind: "mouse" or "touch"
     field.scale(18.8);                                 // so many units must fit
     field.show(places, w);                             // a ring, as ring() in model.js gives it
     field.light(3);                                    // which place glows. true as the second value: the clock starts here
     field.mark([x, y], true);                          // a tap that stays visible: a dot for a hit, a cross for a miss
     field.move(dx, dy);                                // the pointer of a stick or of keys */

import { colors, sharpCanvas } from "../lib/look.js";

const FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';

/* A disc of steel, or the one that glows. */
export function disc(g, x, y, r, c, lit = false, alpha = 1) {
    g.save(); g.globalAlpha = alpha;
    if (lit) { const s = g.createRadialGradient(x, y, r * 0.9, x, y, r + 26); s.addColorStop(0, c.ember); s.addColorStop(1, "transparent"); g.globalAlpha = 0.34; g.fillStyle = s; g.beginPath(); g.arc(x, y, r + 26, 0, 7); g.fill(); g.globalAlpha = alpha; g.fillStyle = c.ember; }
    else { const s = g.createLinearGradient(x - r, y - r, x + r, y + r); s.addColorStop(0, c.line2); s.addColorStop(1, c.line); g.fillStyle = s; }
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.lineWidth = 1.25; g.strokeStyle = lit ? c.emberText : c.text3; g.globalAlpha = (lit ? 1 : 0.55) * alpha; g.stroke();
    if (r > 7) { g.globalAlpha = (lit ? 0.4 : 0.35) * alpha; g.strokeStyle = lit ? c.ground : c.text3; g.beginPath(); g.arc(x, y, r * 0.6, 0, 7); g.stroke(); }
    g.restore();
}

/* Where a tap was: a dot inside the target, a cross beside it. */
export function mark(g, x, y, hit, c, r = 3.5) {
    g.fillStyle = g.strokeStyle = c.cold; g.lineWidth = 2.25; g.lineCap = "round"; g.beginPath();
    if (hit) { g.arc(x, y, r, 0, 7); g.fill(); } else { g.moveTo(x - r, y - r); g.lineTo(x + r, y + r); g.moveTo(x + r, y - r); g.lineTo(x - r, y + r); g.stroke(); }
}

export class Field {
    #ask; #span = 19; #places = []; #w = 1; #lit = -1; #start = false; #marks = []; #way = []; #k = 1; #size = [0, 0];

    constructor(root, onTap) {
        this.root = root; this.at = [0, 0]; this.pointer = false; this.word = "";
        root.classList.add("target-field"); root.tabIndex = 0; root.setAttribute("role", "application");
        this.#ask = sharpCanvas(root, (g, w, h) => this.#draw(g, w, h));
        const unit = e => { const b = root.getBoundingClientRect(); return [(e.clientX - b.left - b.width / 2) / this.#k, (b.top + b.height / 2 - e.clientY) / this.#k]; };
        root.addEventListener("pointerdown", e => { if (e.button) return; const p = unit(e); this.#step(p); onTap(p, e.timeStamp, e.pointerType === "touch" ? "touch" : "mouse"); });
        root.addEventListener("pointermove", e => { if (e.pointerType !== "touch") this.#step(unit(e)); });
    }

    get px() { const b = this.root.getBoundingClientRect(); return Math.min(b.width, b.height) / this.#span; }
    /* The target that glows: its place in units and on the page. For a test that plays the lab. */
    get spot() { if (this.#lit < 0) return null; const b = this.root.getBoundingClientRect(), at = this.#places[this.#lit]; return { at, w: this.#w, start: this.#start, x: b.left + b.width / 2 + at[0] * this.#k, y: b.top + b.height / 2 - at[1] * this.#k, r: this.#w * this.#k / 2 }; }
    scale(span) { this.#span = span; this.#ask(); }
    show(places, w) { this.#places = places.slice(0, -1); this.#w = w; this.#lit = -1; this.#marks = []; this.#way = []; this.#ask(); }
    light(i, start = false) { this.#lit = i < 0 ? -1 : i % Math.max(1, this.#places.length); this.#start = start; this.#way = this.pointer ? [[...this.at]] : []; this.#ask(); }
    mark(at, hit) { this.#marks.push([at, hit]); this.#ask(); }

    /* The way of the pointer since the last tap, as a thin line. A fast start and small corrections at the end are easy to see in it. */
    #step(p) { if (this.pointer || this.#lit < 0 || this.#start) return; this.#way.push(p); if (this.#way.length > 900) this.#way.splice(0, 300); this.#ask(); }

    move(dx, dy) {
        const [w, h] = this.#size, x = w / 2 / this.#k, y = h / 2 / this.#k; if (!this.pointer) { this.pointer = true; this.#way = []; }
        this.at = [Math.max(-x, Math.min(x, this.at[0] + dx)), Math.max(-y, Math.min(y, this.at[1] + dy))];
        if (this.#lit >= 0 && !this.#start) { this.#way.push(this.at); if (this.#way.length > 1500) this.#way.splice(0, 500); }
        this.#ask();
    }
    hide() { this.pointer = false; this.#way = []; this.#ask(); }

    #draw(g, w, h) {
        const c = colors(), k = this.#k = Math.min(w, h) / this.#span, X = x => w / 2 + x * k, Y = y => h / 2 - y * k, r = this.#w * k / 2; this.#size = [w, h];
        const n = this.#places.length, near = n > 1 && 2 * Math.hypot(...this.#places[0]) * Math.sin(Math.PI / n) < this.#w * 1.04;
        if (near) for (const paint of ["stroke", "fill"]) for (const [x, y] of this.#places) { g.beginPath(); g.arc(X(x), Y(y), r, 0, 7); g.lineWidth = 2.5; g.strokeStyle = c.text3; g.fillStyle = c.line; g[paint](); }      // they overlap: one shape
        else for (const [i, [x, y]] of this.#places.entries()) if (i !== this.#lit) disc(g, X(x), Y(y), r, c);
        if (this.#lit >= 0) {
            const [x, y] = this.#places[this.#lit]; disc(g, X(x), Y(y), r, c, true);
            if (this.#start) { g.strokeStyle = c.ember; g.lineWidth = 2.5; g.beginPath(); g.arc(X(x), Y(y), r + 8, 0, 7); g.stroke(); if (this.word && r > 17) { g.fillStyle = c.ground; g.font = `700 ${Math.min(17, r * 0.62)}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(this.word, X(x), Y(y) + 1); } }
        }
        if (this.#way.length > 1) { g.strokeStyle = c.cold; g.globalAlpha = 0.5; g.lineWidth = 1.5; g.lineJoin = "round"; g.beginPath(); this.#way.forEach((p, i) => g[i ? "lineTo" : "moveTo"](X(p[0]), Y(p[1]))); g.stroke(); g.globalAlpha = 1; }
        for (const [[x, y], hit] of this.#marks) mark(g, X(x), Y(y), hit, c);
        if (this.pointer) { const [x, y] = this.at; for (const [s, l] of [[c.ground, 6], [c.text, 2.75]]) { g.strokeStyle = s; g.lineWidth = l; g.beginPath(); g.arc(X(x), Y(y), 9, 0, 7); g.stroke(); g.fillStyle = s; g.beginPath(); g.arc(X(x), Y(y), l / 2 + 1, 0, 7); g.fill(); } }
    }
}
