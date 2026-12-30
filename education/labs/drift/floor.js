/* A small floor with a block on it. What comes from the stick pushes the block, and the block leans the way it is pushed.
   So an offset makes it slide away by itself, and noise makes it shiver.

     const floor = new Floor(element, { label: "A block on a small floor" });
     floor.marks = [[0.4, 0.3], [-0.5, 0.4]];     // places to stand on, one after the other
     floor.push(x, y, seconds);                   // a reading after the dead zone, and the time since the last one
     floor.home();                                // back to the middle, first mark again
     floor.onFall = () => ...;                    // it slid over the edge
     floor.onMark = n => ...;                     // it stood on mark n for half a second
     floor.onSteer = (x, y) => ...;               // a person pulls on the floor as on a stick, or holds the arrow keys

   Places go from -1 to 1, to the right and away from the viewer. */

import { colors, look, calm, sharpCanvas } from "../lib/look.js";

export const SPEED = 3;                                           // how far a full push moves the block in a second. The floor is 2 wide
const FAR = 0.17, TILT = 0.56, LIFT = 0.9, HALF = 0.145, RING = 0.17, REACH = 0.12, STAY = 0.5;
const FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';

/* The edge of the floor: a square with round corners. */
const EDGE = [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([x, y], i) => Array.from({ length: 7 }, (_, k) => { const a = (i + k / 6) * Math.PI / 2; return [x * 0.86 + 0.14 * Math.cos(a), y * 0.86 + 0.14 * Math.sin(a)]; }));

export class Floor {
    #ask; #way = []; #lean = [0, 0]; #slow = [0, 0]; #still = false; #seen = "";

    constructor(root, { label = "A block on a small floor", room = null } = {}) {
        Object.assign(this, { root, room, marks: [], at: [0, 0], next: 0, held: 0, fall: null, drop: null, pull: null, onFall: null, onMark: null });
        root.classList.add("floor"); root.setAttribute("role", "img"); root.setAttribute("aria-label", label);
        this.#ask = sharpCanvas(root, (g, w, h) => this.#draw(g, w, h));
    }

    redraw() { this.#seen = ""; this.#ask(); }
    home() { Object.assign(this, { at: [0, 0], next: 0, held: 0, fall: null, drop: null }); this.#way = []; this.redraw(); }

    push(x, y, dt) {
        const d = Math.hypot(x, y), k = Math.min(2.2, 0.24 / (d || 1));
        this.#still = calm() && d < 0.3;                          // whoever asked for less motion sees an arrow, and the block moves only when a person pushes it
        for (const i of [0, 1]) this.#slow[i] += ([x, y][i] - this.#slow[i]) * Math.min(1, dt * 2);
        if (this.#still) this.#lean = [0, 0];
        else {
            this.#lean = [x * k, y * k];
            if (this.fall) { const f = this.fall; f.t += dt; if (f.t > 0.8) { this.fall = null; this.at = [0, 0]; this.#way = []; this.drop = 0; } }
            else if (this.drop !== null) { this.drop += dt; if (this.drop > 0.5) this.drop = null; }
            else {
                this.at = [this.at[0] + x * SPEED * dt, this.at[1] + y * SPEED * dt]; const w = this.#way.at(-1);
                if (!w || Math.hypot(w[0] - this.at[0], w[1] - this.at[1]) > 0.025) { this.#way.push([...this.at]); if (this.#way.length > 70) this.#way.shift(); }
                if (Math.max(Math.abs(this.at[0]), Math.abs(this.at[1])) > 1) { this.fall = { t: 0, by: Math.abs(this.at[0]) > Math.abs(this.at[1]) ? [Math.sign(this.at[0]), 0] : [0, Math.sign(this.at[1])] }; this.held = 0; this.onFall?.(); }
                const m = this.marks[this.next];
                if (m) { this.held = Math.hypot(m[0] - this.at[0], m[1] - this.at[1]) < REACH ? this.held + dt : 0; if (this.held > STAY) { this.held = 0; this.next++; this.onMark?.(this.next); } }
            }
        }
        const now = [...this.at, ...this.#lean, ...this.#slow.map(v => this.#still ? v.toFixed(2) : 0), this.fall?.t, this.drop, this.held, this.next, this.pull?.join()].join();
        if (now !== this.#seen) { this.#seen = now; this.#ask(); }
    }

    set onSteer(fn) {
        const r = this.root, R = 84, down = new Set(), clip = (x, y) => { const d = Math.max(1, Math.hypot(x, y)); return [x / d, y / d]; }; let from = null;
        r.tabIndex = 0; r.classList.add("live"); r.setAttribute("role", "application"); r.setAttribute("aria-label", "Floor with a block. Hold an arrow key to push the block, with Shift for a small push. Let go, and nobody pushes.");
        r.addEventListener("pointerdown", e => { e.preventDefault(); r.focus({ preventScroll: true }); r.setPointerCapture(e.pointerId); from = [e.pointerId, e.clientX, e.clientY]; const b = r.getBoundingClientRect(); this.pull = [e.clientX - b.left, e.clientY - b.top, 0, 0]; fn(0, 0); });
        r.addEventListener("pointermove", e => { if (from && e.pointerId === from[0]) { const p = clip((e.clientX - from[1]) / R, (from[2] - e.clientY) / R); this.pull.splice(2, 2, ...p); fn(...p); } });
        const up = e => { if (from && e.pointerId === from[0]) { from = this.pull = null; fn(0, 0); this.redraw(); } }; r.addEventListener("pointerup", up); r.addEventListener("pointercancel", up);
        const KEYS = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }, keys = e => { const v = [...down].reduce((s, k) => [s[0] + KEYS[k][0], s[1] + KEYS[k][1]], [0, 0]), q = e.shiftKey ? 0.12 : 0.4; fn(...clip(v[0], v[1]).map(n => n * q)); };
        r.addEventListener("keydown", e => { if (e.key in KEYS) { down.add(e.key); keys(e); e.preventDefault(); } else if (e.key === "Shift" && down.size) keys(e); });
        r.addEventListener("keyup", e => { if (down.delete(e.key) || e.key === "Shift" && down.size) keys(e); });
        r.addEventListener("blur", () => { if (down.size) { down.clear(); fn(0, 0); } });
    }

    #draw(g, w, h) {
        const c = colors(), dark = look() !== "light", box = this.room ? this.room(w, h) : [0, 0, w, h], S = Math.min(box[2] / 2.46, box[3] / 1.62), cx = box[0] + box[2] / 2, cy = box[1] + box[3] - S * 0.8 - (box[3] - S * 1.62) / 2;
        const at = (u, v, up = 0) => { const s = S / (1 + FAR * v); return [cx + u * s, cy - (TILT * v + LIFT * up) * s]; }, path = p => { g.beginPath(); p.forEach((q, i) => g[i ? "lineTo" : "moveTo"](...q)); };
        g.lineJoin = g.lineCap = "round";

        const slab = () => {
            const top = EDGE.map(p => at(...p)), deep = S * 0.085; g.fillStyle = dark ? "#19212d" : "#aeb5c2";
            for (let i = Math.ceil(deep); i > 0; i -= 2) { path(top.map(q => [q[0], q[1] + i])); g.closePath(); g.fill(); }
            const s = g.createLinearGradient(0, at(0, 1)[1], 0, at(0, -1)[1]); s.addColorStop(0, dark ? "#2b3648" : "#d3d8e1"); s.addColorStop(1, dark ? "#37455b" : "#e6e9ef"); g.fillStyle = s; path(top); g.closePath(); g.fill();
            g.strokeStyle = dark ? "rgba(255,255,255,.07)" : "rgba(26,36,51,.09)"; g.lineWidth = 1; for (const v of [-0.5, 0, 0.5]) { path([at(v, -1), at(v, 1)]); g.stroke(); path([at(-1, v), at(1, v)]); g.stroke(); }
        };
        const ring = (u, v, r, from = 0, to = 1) => path(Array.from({ length: 41 }, (_, i) => { const a = Math.PI / 2 - (from + (to - from) * i / 40) * 2 * Math.PI; return at(u + r * Math.cos(a), v + r * Math.sin(a)); }));
        const u = this.at[0], v = this.at[1], f = this.fall, behind = f && f.by[1] > 0;

        if (behind) this.#block(g, at, S, c, u, v + 0.5 * f.t, -4.5 * f.t * f.t, 1);
        slab();
        this.marks.forEach((m, i) => {
            const done = i < this.next, now = i === this.next, s = S / (1 + FAR * m[1]); ring(...m, RING); g.fillStyle = dark ? "rgba(10,14,21,.42)" : "rgba(255,255,255,.75)"; g.fill();
            g.strokeStyle = done ? c.good : now ? c.text : c.text3; g.lineWidth = now ? 3 : 2; g.stroke();
            if (now && this.held) { ring(...m, RING, 0, Math.min(1, this.held / STAY)); g.strokeStyle = c.ember; g.lineWidth = 6; g.stroke(); }
            const [x, y] = at(...m); g.save(); g.translate(x, y); g.scale(1, 0.72);
            if (done) { path([[-s * 0.06, 0], [-s * 0.015, s * 0.05], [s * 0.075, -s * 0.06]]); g.strokeStyle = c.good; g.lineWidth = Math.max(2.5, s * 0.022); g.stroke(); }
            else { g.fillStyle = now ? c.text : c.text3; g.font = `650 ${Math.max(12, s * 0.15)}px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(i + 1, 0, 1); }
            g.restore();
        });
        if (this.#way.length > 1) { g.strokeStyle = c.ember; g.lineWidth = Math.max(2, S * 0.018); this.#way.forEach((q, i) => { if (i) { g.globalAlpha = 0.5 * i / this.#way.length; path([at(...this.#way[i - 1]), at(...q)]); g.stroke(); } }); g.globalAlpha = 1; }

        if (this.#still && Math.hypot(...this.#slow) > 0.004) {   // where it would be in three seconds
            const k = Math.min(1, 1 / (Math.max(...this.#slow.map(Math.abs)) * SPEED * 3)), a = at(u, v), b = at(u + this.#slow[0] * SPEED * 3 * k, v + this.#slow[1] * SPEED * 3 * k), t = Math.atan2(b[1] - a[1], b[0] - a[0]);
            g.strokeStyle = g.fillStyle = c.ember; g.lineWidth = Math.max(2.5, S * 0.02); g.setLineDash([9, 8]); path([a, b]); g.stroke(); g.setLineDash([]); path([-0.5, 0, 0.5].map(q => q ? [b[0] - S * 0.09 * Math.cos(t + q), b[1] - S * 0.09 * Math.sin(t + q)] : b)); g.closePath(); g.fill();
        }
        if (!f) {
            const t = this.drop, up = t === null || t > 0.32 ? 0 : 1.1 * (1 - (t / 0.32) ** 2), flat = t !== null && t > 0.32 ? 1 - 0.24 * Math.sin(Math.PI * (t - 0.32) / 0.18) : 1, [x, y] = at(u, v), s = S * (0.3 + 0.12 * up) / (1 + FAR * v);
            g.save(); g.translate(x + s * 0.12, y); g.scale(1, 0.55); const q = g.createRadialGradient(0, 0, s * 0.25, 0, 0, s); q.addColorStop(0, `rgba(0,0,0,${(dark ? 0.55 : 0.3) * (1 - up * 0.6)})`); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill(); g.restore();
            this.#block(g, at, S, c, u, v, up, flat);
        } else if (!behind) {
            const p = [u + f.by[0] * 0.75 * f.t, v + f.by[1] * 0.75 * f.t], up = -4.5 * f.t * f.t, [x, y] = at(...p, up + HALF);
            g.save(); g.globalAlpha = Math.max(0, Math.min(1, (0.8 - f.t) / 0.3)); g.translate(x, y); g.rotate(f.by[0] * f.t * 2.2); g.translate(-x, -y); this.#block(g, at, S, c, ...p, up, 1); g.restore();
        }
        if (this.pull) { const [x, y, dx, dy] = this.pull; g.strokeStyle = g.fillStyle = c.text2; g.globalAlpha = 0.7; g.lineWidth = 2; g.beginPath(); g.arc(x, y, 84, 0, 7); g.globalAlpha = 0.25; g.stroke(); g.globalAlpha = 0.7; path([[x, y], [x + dx * 84, y - dy * 84]]); g.stroke(); g.beginPath(); g.arc(x + dx * 84, y - dy * 84, 9, 0, 7); g.fill(); g.globalAlpha = 1; }
    }

    /* Three faces with round edges: the side that shows, the front, the top. */
    #block(g, at, S, c, u, v, up, flat) {
        const [lx, ly] = this.#lean, a = HALF * 0.86, wide = a * (2 - flat), high = HALF * 1.75 * flat, r = S * 0.05, foot = (x, y) => at(u + x * wide, v + y * a, up + 0.02), head = (x, y) => at(u + x * wide + lx, v + y * a + ly, up + high);
        const tone = (to, k) => `rgb(${[1, 3, 5].map(i => Math.round(parseInt(c.ember.slice(i, i + 2), 16) * (1 - k) + to * k))})`;
        const face = (p, color) => { g.beginPath(); p.forEach((q, i) => g[i ? "lineTo" : "moveTo"](...q)); g.closePath(); g.lineWidth = r; g.fillStyle = g.strokeStyle = color; g.stroke(); g.fill(); };
        const side = u > 0 ? -1 : 1; g.lineJoin = "round";
        face([foot(side, -1), foot(side, 1), head(side, 1), head(side, -1)], tone(0, 0.42));
        face([foot(-1, -1), foot(1, -1), head(1, -1), head(-1, -1)], tone(0, 0.13));
        face([head(-1, -1), head(1, -1), head(1, 1), head(-1, 1)], tone(255, 0.3));
    }
}
