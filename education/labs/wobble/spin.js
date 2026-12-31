/* The motor, seen from the end of its shaft: the half disc of metal, the force on the case as an arrow that turns with it, and
   beside it the height of that arrow, drawn against time. The newest moment stands at the left, where the arrow ends.

     const spin = new Spin(element);
     spin.set({ g: 10, mm: 5, f: 20, can: 12.2 });     // grams, millimeters, turns in a second, radius of the housing
     spin.hold(true);                                  // stands still. Then a new setting fills the whole strip at once
     spin.onScrub = turns => ...;                      // a person dragged across the picture: so many turns a second more

   One second takes a minute (SLOW in model.js). Arrow and strip have one scale, so the arrow's tip and the pen are equally high.
   A new setting is reached within a few thousandths of a second, so the trace has no corners. */

import { colors, sharpCanvas, calm } from "../lib/look.js";
import { omega, push, reach, SLOW } from "./model.js";

const FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif', STEPS = [5, 10, 20, 40];

export class Spin {
    #run = 0; #last = 0; #rows = []; #t = 0; #angle = 0.9; #ask; #f = 0; #mr = 0;                 // #f and #mr: what turns right now, on its way to the setting

    constructor(root) {
        Object.assign(this, { root, now: null, held: calm(), top: STEPS[0], long: 0.2 });
        root.setAttribute("role", "img"); this.#ask = sharpCanvas(root, (g, w, h) => this.#draw(g, w, h));
        const step = at => { this.#run = requestAnimationFrame(step); const d = Math.min(0.06, (at - (this.#last || at)) / 1000); this.#last = at; if (!this.held && this.now && d > 0) { this.#move(d / SLOW); this.#ask(); } };
        this.#run = requestAnimationFrame(step);
        let from = null; root.addEventListener("pointerdown", e => { from = [e.clientX, 0]; root.setPointerCapture(e.pointerId); });
        root.addEventListener("pointermove", e => { if (!from) return; const n = Math.trunc((e.clientX - from[0]) / 7); if (n !== from[1]) { this.onScrub?.(n - from[1]); from[1] = n; } });
        for (const k of ["pointerup", "pointercancel"]) root.addEventListener(k, () => { from = null; });
    }

    end() { cancelAnimationFrame(this.#run); }
    get push() { const p = this.now; return p ? push(p.g, p.mm, p.f) : 0; }
    get angle() { return this.#angle; }

    set(now) {
        const fresh = !this.now || now.id !== this.now.id; this.now = { ...now }; const f = this.push;
        this.top = STEPS.find(s => f <= s * 1.0001) || STEPS.at(-1);
        this.root.setAttribute("aria-label", `A motor from its end. Its weight turns ${Math.round(now.f)} times a second and pushes with ${f.toFixed(2)} newtons. The waves beside it show the force on the case, up and down.`);
        if (fresh || this.held) this.#fill(); this.#ask();
    }
    hold(on) { this.held = on; this.#ask(); }
    get #live() { return push(this.#mr * 1000, 1, this.#f); }

    #fill() { this.#f = this.now.f; this.#mr = this.now.g * this.now.mm / 1000; const w = omega(this.now.f), f = this.push, n = Math.max(200, Math.ceil(w * this.long / 0.12)); this.#rows = Array.from({ length: n + 1 }, (_, i) => { const back = this.long * (1 - i / n); return [this.#t - back, f * Math.sin(this.#angle - w * back)]; }); }
    #move(d) {
        const n = Math.max(1, Math.ceil(omega(Math.max(this.#f, this.now.f)) * d / 0.12)), q = d / n, near = 1 - Math.exp(-q / 0.004);
        for (let i = 0; i < n; i++) { this.#t += q; this.#f += (this.now.f - this.#f) * near; this.#mr += (this.now.g * this.now.mm / 1000 - this.#mr) * near; this.#angle = (this.#angle + omega(this.#f) * q) % (2 * Math.PI); this.#rows.push([this.#t, this.#live * Math.sin(this.#angle)]); }
        let i = 0; while (this.#rows[i][0] < this.#t - this.long) i++; if (i > 200) this.#rows.splice(0, i);
    }

    #draw(g, w, h) {
        if (!this.now) return; const c = colors(), { g: grams, mm, can = 12.2 } = this.now, small = w < 520, size = small ? 12 : w > 900 ? 16 : 14, wide = Math.min(w * 0.49, (h - size * 5) * 1.02), R = wide / 2 - (small ? 5 : 12), cx = wide / 2 + 2, cy = h / 2 + size * 0.3, k = R / 13.4, kn = R / this.top, a = this.#angle, F = this.#live;
        const x0 = wide + (small ? 12 : 26), x1 = w - (small ? 10 : 20), tip = [cx + F * kn * Math.cos(a), cy - F * kn * Math.sin(a)], X = t => x0 + (this.#t - t) / this.long * (x1 - x0), text = (s, x, y, o = {}) => { g.font = `${o.bold ? 600 : 500} ${o.size || size}px ${FONT}`; g.textAlign = o.align || "left"; g.textBaseline = o.base || "middle"; g.fillStyle = o.color || c.text2; g.fillText(s, x, y); };

        // The strip: what goes up and down with time.
        g.lineWidth = 1; g.strokeStyle = c.line; g.beginPath(); for (const v of [-1, -0.5, 0.5, 1]) { g.moveTo(x0, cy - v * R); g.lineTo(x1, cy - v * R); } for (let i = 0; i <= 4; i++) { const x = x0 + (x1 - x0) * i / 4; g.moveTo(x, cy - R); g.lineTo(x, cy + R); } g.stroke();
        g.strokeStyle = c.axis; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x0, cy); g.lineTo(x1, cy); g.moveTo(x0, cy - R); g.lineTo(x0, cy + R); g.stroke();
        const over = cy - R - size * 1.4; text(small ? "Force, up and down" : "Force on the case, up and down", x0, over, { bold: true, color: c.text }); if (!small) text("The motor, from its end", cx - R, over, { bold: true, color: c.text });
        text(`${this.top} N`, x1 - 4, cy - R + size * 0.9, { align: "right" }); text(`\u2212${this.top} N`, x1 - 4, cy + R - size * 0.8, { align: "right" });
        g.save(); g.beginPath(); g.rect(x0, cy - R - 6, x1 - x0, 2 * R + 12); g.clip(); g.strokeStyle = c.ember; g.lineWidth = small ? 2.25 : 3; g.lineJoin = "round"; g.beginPath(); let on = false; for (let i = this.#rows.length - 1; i >= 0; i--) { const x = X(this.#rows[i][0]); if (x > x1 + 20) break; g[on ? "lineTo" : "moveTo"](x, cy - this.#rows[i][1] * kn); on = true; } g.stroke(); g.restore();
        const under = cy + R + size * 1.2; text("now", x0, under); text(small ? `${this.long} s` : `${this.long} s ago`, x1, under, { align: "right" }); if (!small) text(`${this.long / 2} s ago`, (x0 + x1) / 2, under, { align: "center" });

        // The housing, the circle on which the weight's center of mass runs, and the half disc.
        const steel = g.createLinearGradient(cx - can * k, cy - can * k, cx + can * k, cy + can * k); steel.addColorStop(0, c.line2); steel.addColorStop(1, c.line);
        g.fillStyle = steel; g.beginPath(); g.arc(cx, cy, can * k, 0, 7); g.fill(); g.strokeStyle = c.line2; g.lineWidth = 2; g.stroke(); g.globalAlpha = 0.5; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, can * k * 0.93, 0, 7); g.stroke(); g.globalAlpha = 1;
        const half = reach(mm) * k, dark = 0.25 + 0.75 * Math.min(1, Math.sqrt(grams / (this.now.full || 10)));
        g.save(); g.translate(cx, cy); g.rotate(-a); g.beginPath(); g.arc(0, 0, half, -Math.PI / 2, Math.PI / 2); g.closePath(); const metal = g.createLinearGradient(0, -half, 0, half); metal.addColorStop(0, c.text2); metal.addColorStop(0.45, c.text3); metal.addColorStop(0.6, c.text3); metal.addColorStop(1, c.text2); g.globalAlpha = dark; g.fillStyle = metal; g.fill(); g.globalAlpha = 1; g.strokeStyle = c.text2; g.lineWidth = 2; g.stroke(); g.restore();
        g.strokeStyle = c.cold; g.lineWidth = 1.75; g.setLineDash([5, 6]); g.beginPath(); g.arc(cx, cy, mm * k, 0, 7); g.stroke(); g.setLineDash([]);

        // The push, the thread to the pen, the pen.
        g.strokeStyle = c.ember; g.globalAlpha = 0.55; g.lineWidth = 1.5; g.setLineDash([3, 6]); g.beginPath(); g.moveTo(...tip); g.lineTo(x0, tip[1]); g.stroke(); g.setLineDash([]); g.globalAlpha = 1;
        const L = Math.hypot(tip[0] - cx, tip[1] - cy), head = Math.min(small ? 12 : 17, L * 0.7), ux = Math.cos(a), uy = -Math.sin(a); g.fillStyle = g.strokeStyle = c.ember; g.lineWidth = small ? 4 : 5.5; g.lineCap = "butt"; g.beginPath(); g.moveTo(cx, cy); g.lineTo(tip[0] - ux * head * 0.8, tip[1] - uy * head * 0.8); g.stroke();
        g.beginPath(); g.moveTo(...tip); g.lineTo(tip[0] - ux * head - uy * head * 0.55, tip[1] - uy * head + ux * head * 0.55); g.lineTo(tip[0] - ux * head + uy * head * 0.55, tip[1] - uy * head - ux * head * 0.55); g.closePath(); g.fill();
        g.fillStyle = c.cold; g.beginPath(); g.arc(cx + mm * k * ux, cy + mm * k * uy, small ? 4 : 6, 0, 7); g.fill(); g.strokeStyle = c.field; g.lineWidth = 2; g.stroke();
        g.fillStyle = c.text; g.beginPath(); g.arc(cx, cy, 1.1 * k, 0, 7); g.fill(); g.fillStyle = c.ember; g.beginPath(); g.arc(x0, tip[1], small ? 5 : 7, 0, 7); g.fill();

        // What the two marks mean.
        const lx = cx - R; g.fillStyle = c.cold; g.beginPath(); g.arc(lx + 7, under, small ? 4 : 6, 0, 7); g.fill(); text("center of mass", lx + 20, under); if (small) return;
        const mx = lx + 20 + g.measureText("center of mass").width + 26; g.strokeStyle = g.fillStyle = c.ember; g.lineWidth = 4; g.beginPath(); g.moveTo(mx, under); g.lineTo(mx + 14, under); g.stroke(); g.beginPath(); g.moveTo(mx + 24, under); g.lineTo(mx + 12, under - 6); g.lineTo(mx + 12, under + 6); g.closePath(); g.fill(); text("force on the case", mx + 32, under);
    }
}
