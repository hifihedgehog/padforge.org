/* The game beside the curve: a light that flies as fast as the curve says, and a ring to catch. The stick steers it. So does a
   finger or the mouse, and the place where it touches the field is the middle of the push. So do the arrow keys: the longer one
   is held, the farther the thumb goes. */

import { colors, sharpCanvas, calm } from "../lib/look.js";
import { Ship, TOP } from "./model.js";

const WAY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }, PUSH = 56, TAIL = 260, FLASH = 420;

export class Field {
    constructor(root, controls, { square = false, label = "" } = {}) {
        Object.assign(this, { root, controls, square, ship: new Ship(), ring: null, tail: [], keys: new Set(), far: 0, flash: null, grab: null, idle: false, onSize: null });
        root.classList.add("flight"); root.tabIndex = 0; root.setAttribute("role", "application"); root.setAttribute("aria-label", label);
        this.ask = sharpCanvas(root, (g, w, h) => this.#draw(g, w, h));
        const rest = () => controls.play({ lx: 0, ly: 0 }), at = e => { const b = root.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
        root.addEventListener("keydown", e => { if (!WAY[e.key]) return; e.preventDefault(); if (!this.keys.size) { this.far = 0; controls.touch(); } this.keys.add(e.key); });
        root.addEventListener("keyup", e => { if (this.keys.delete(e.key) && !this.keys.size) rest(); });
        root.addEventListener("blur", () => { if (this.keys.size) { this.keys.clear(); rest(); } });
        let id = null;
        root.addEventListener("pointerdown", e => { e.preventDefault(); root.focus({ preventScroll: true }); id = e.pointerId; root.setPointerCapture(id); this.grab = { from: at(e), to: [0, 0] }; this.ask(); });
        root.addEventListener("pointermove", e => {
            if (e.pointerId !== id) return; const q = at(e), dx = (q[0] - this.grab.from[0]) / PUSH, dy = (this.grab.from[1] - q[1]) / PUSH, k = 1 / Math.max(1, Math.hypot(dx, dy));
            this.grab.to = [dx * k, dy * k]; controls.play({ lx: dx * k, ly: dy * k }); this.ask();
        });
        const up = e => { if (e.pointerId === id) { id = this.grab = null; rest(); this.ask(); } };
        root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up);
    }

    /* A new ring, or none. A place that is so far away and inside the walls: next(r, distance, random). */
    aim(ring) { this.ring = ring; this.ask(); }
    next(r, d, rand) {
        const s = this.ship, m = r + 4;
        for (let i = 0; i < 500; i++) { const a = 2 * Math.PI * rand(), x = s.x + d * Math.cos(a), y = s.y + d * Math.sin(a); if (x >= m && x <= s.w - m && y >= m && y <= s.h - m) return { x, y, r }; }
        return { x: s.w / 2, y: s.y > s.h / 2 ? m : s.h - m, r };
    }

    /* One moment. s: the controller's state, f: the curve. Says true when the ring is over. idle: nobody flies, so the ring waits. */
    fly(now, s, f) {
        const t = Math.max(now, this.last ?? now), dt = Math.min(0.05, (t - (this.last ?? t)) / 1000), { ship, ring } = this, v = ship.v, x = ship.x, y = ship.y, inside = ring?.in; let over = false; this.last = t;
        if (this.keys.size) { let dx = 0, dy = 0; for (const k of this.keys) { dx += WAY[k][0]; dy += WAY[k][1]; } const l = Math.hypot(dx, dy) || 1; this.far = Math.min(1, this.far + dt * 0.9); Object.assign(this.controls.screen, { lx: dx / l * this.far, ly: dy / l * this.far }); }
        ship.step(dt, s.lx, s.ly, f); const moved = ship.x !== x || ship.y !== y;
        if (moved) this.tail.push([t, ship.x, ship.y]); while (this.tail.length && t - this.tail[0][0] > TAIL) this.tail.shift();
        if (ring && !ring.done && !this.idle) { over = ring.look(t / 1000, ship.x, ship.y, ship.v > 0 || Math.hypot(s.lx, s.ly) > 0.12); if (over) this.flash = { t, x: ring.x, y: ring.y, r: ring.r, held: ring.held }; }
        if (this.flash && t - this.flash.t > FLASH) this.flash = null;
        if (moved || this.tail.length || this.flash || ship.v !== v || ring?.in !== inside) this.ask();
        return over;
    }

    #draw(g, w, h) {
        const c = colors(), e = 10, room = 18 + 2 * e, k = ((this.square ? Math.min(w, h) : h) - room) / TOP, W = this.square ? TOP : (w - room) / k, l = (w - W * k) / 2, t = (h - TOP * k) / 2, X = v => l + v * k, Y = v => t + (TOP - v) * k, now = this.last ?? 0;
        if (W !== this.ship.w) { this.ship.size(W, TOP); this.onSize?.(); }
        const disc = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); };
        g.fillStyle = c.line2; for (let x = W / 2 % 10; x < W; x += 10) for (let y = 10; y < TOP; y += 10) { disc(X(x), Y(y), 1.4); g.fill(); }
        const wall = q => { g.beginPath(); g.roundRect(l - e + q, t - e + q, W * k + 2 * (e - q), TOP * k + 2 * (e - q), 14 - q); };     // so far away that the light rests against it and not on it
        g.strokeStyle = c.line2; g.lineWidth = 2; wall(0); g.stroke();
        g.lineCap = "round"; const q = this.ring;
        if (q && !q.done) {
            g.strokeStyle = c.text; g.lineWidth = 3; disc(X(q.x), Y(q.y), q.r * k); g.stroke();
            if (q.in) { g.strokeStyle = g.fillStyle = c.good; g.globalAlpha = 0.18; g.fill(); g.globalAlpha = 1; g.lineWidth = 5; g.beginPath(); g.arc(X(q.x), Y(q.y), q.r * k, -Math.PI / 2, -Math.PI / 2 + 2 * Math.PI * q.in); g.stroke(); }
        }
        if (this.flash && !calm()) { const a = Math.min(1, (now - this.flash.t) / FLASH); g.globalAlpha = 1 - a; g.strokeStyle = this.flash.held ? c.good : c.text3; g.lineWidth = 5; disc(X(this.flash.x), Y(this.flash.y), this.flash.r * k * (1 + a * 0.7)); g.stroke(); g.globalAlpha = 1; }

        const s = this.ship, x = X(s.x), y = Y(s.y), lit = s.v > 0, r = Math.max(5, Math.min(9, 1.5 * k));
        g.save(); wall(1); g.clip();
        if (this.tail.length > 1) { g.strokeStyle = c.ember; g.lineWidth = r * 1.3; this.tail.forEach((p, i) => { if (!i) return; const o = this.tail[i - 1]; g.globalAlpha = 0.5 * Math.max(0, 1 - (now - p[0]) / TAIL); g.beginPath(); g.moveTo(X(o[1]), Y(o[2])); g.lineTo(X(p[1]), Y(p[2])); g.stroke(); }); g.globalAlpha = 1; }
        if (lit) { const R = r * (2.6 + 2.4 * s.v), a = g.createRadialGradient(x, y, r * 0.5, x, y, R); a.addColorStop(0, "rgba(255,107,44,.6)"); a.addColorStop(1, "rgba(255,107,44,0)"); g.fillStyle = a; disc(x, y, R); g.fill(); }
        g.restore();
        g.fillStyle = lit ? c.ember : c.field; g.strokeStyle = lit ? c.field : c.axis; g.lineWidth = lit ? 2 : 2.5; disc(x, y, r); g.fill(); g.stroke();

        if (this.grab) { const [a, b] = this.grab.from, [u, v] = this.grab.to; g.strokeStyle = c.axis; g.lineWidth = 2; g.globalAlpha = 0.7; disc(a, b, PUSH); g.stroke(); g.fillStyle = c.axis; g.globalAlpha = 0.35; disc(a + u * PUSH, b - v * PUSH, 17); g.fill(); g.globalAlpha = 1; }
    }
}
