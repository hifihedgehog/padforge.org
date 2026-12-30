/* The picture of the buzz lab: a bowl with clear wrap, a controller that leans on it, and the sprinkles. Bowl and controller are one
   rendered picture. Everything that moves is drawn over it in the picture's own perspective.

     const bowl = new Bowl(element, wrap, sprinkles);
     bowl.slow = true;                 // goes close to the wrap and shows it going up and down, not the blur that an eye sees
     bowl.speaker = { hz: 250, loud: true, on: true };        // a speaker over the controller, its sound on the way to the wrap
     bowl.ask = true;                  // a question mark: the wrap keeps still and gives nothing away
     bowl.peek = true;                 // with ask: the wiggle of bowl.secret ("low" or "high") shows all the same
     bowl.span = 0.2;                  // seconds of the wiggle that is drawn under the bowl
     bowl.draw();                      // when something changed. As long as bowl.sliding, the view is on its way to the wrap or back
     bowl.find(x, y)                   // { what: "wrap" } or { what: "low" | "high" }, the left or right half of the controller

   Up and down is drawn twice as large as it is, the wrap and the sprinkles alike. */

import PLACE from "../lib/art/place.js";
import { colors, sharpCanvas, onLook, look, calm } from "../lib/look.js";
import { bend, RADIUS, BUZZ } from "./model.js";

const A = PLACE.bowl, W = A.w, H = A.h, CX = A.wrap.c[0] * W, CY = A.wrap.c[1] * H, RX = A.wrap.rx * W, RY = A.wrap.ry * H;
const FLAT = RY / RX, TALL = Math.sqrt(1 - FLAT * FLAT), TWICE = 2, TAU = 2 * Math.PI;         // how flat the round wrap looks from here, and how tall a thing that stands on it
const PAD = [[728, 322], [731, 298], [772, 278], [822, 271], [830, 284], [862, 271], [960, 237], [1078, 212], [1088, 196], [1112, 188], [1186, 187], [1196, 201], [1212, 206], [1246, 262], [1280, 320], [1296, 400], [1294, 480], [1282, 566], [1274, 578], [1232, 584], [1206, 536], [1178, 492], [1150, 470], [1096, 486], [1000, 512], [905, 534], [868, 560], [846, 610], [818, 680], [792, 712], [772, 721], [742, 714], [718, 690], [705, 640], [703, 560], [708, 460], [718, 380]];
const TONES = ["#ff6b2c", "#ff8a4f", "#ffb288", "#ffe3d1", "#e2551a"], RINGS = 11, WAY = 520;    // milliseconds from the whole picture to the wrap
const PARTS = { low: 1, high: 0.46, tap: 0.9, note: 0.75 };                                      // how large each shaking is drawn in the wiggle

const sheet = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const inside = (x, y, p) => { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; };
const between = (a, b, z) => a + (b - a) * z;

export class Bowl {
    #img = new Image(); #views = null; #size = ""; #trace = []; #slow = false; #left = { at: -1e9, from: 0 };

    constructor(root, wrap, sprinkles) {
        Object.assign(this, { root, wrap, sprinkles, speaker: null, ask: false, peek: false, secret: "", span: 0.2, tail: 0, cost: 0 });
        this.draw = sharpCanvas(root, (g, w, h) => this.#paint(g, w, h)); onLook(() => { this.#size = ""; });
        this.#img.onload = () => { this.#size = ""; this.draw(); }; this.#img.src = new URL("../lib/art/bowl.webp", import.meta.url).href;
    }

    get slow() { return this.#slow; }
    set slow(on) { on = !!on; if (on === this.#slow) return; this.#left = { at: calm() ? -1e9 : performance.now(), from: this.zoom }; this.#slow = on; }
    /* 0 is the whole picture, 1 is close to the wrap. */
    get zoom() { const t = Math.min(1, (performance.now() - this.#left.at) / WAY); return t >= 1 ? +this.#slow : between(this.#left.from, +this.#slow, 1 - (1 - t) ** 3); }
    get sliding() { return performance.now() - this.#left.at < WAY + 60; }

    find(px, py) {
        const v = this.#views?.[this.#slow ? 1 : 0]; if (!v) return null; const x = (px - v.x) / v.k, y = (py - v.y) / v.k, a = (x - CX) / RX, b = (y - CY) / RY;
        if (this.#slow && py > this.h - this.strip) return null;
        if (inside(x, y, PAD)) return { what: x < 1010 ? "low" : "high" };
        return a * a + b * b < 1 ? { what: "wrap" } : null;
    }

    /* ---- the two views, and the pictures that are made once for each size ---- */

    #ready(w, h) {
        const q = devicePixelRatio || 1, key = [w, h, q, look()].join(); if (key === this.#size) return; this.#size = key; this.w = w; this.h = h; this.strip = Math.min(120, Math.max(62, h * 0.17));
        const head = Math.min(130, Math.max(34, h * 0.13)), foot = Math.min(120, Math.max(40, h * 0.11)), side = Math.min(34, w * 0.045), k = Math.min((w - 2 * side) / W, (h - head - foot) / H);         // the whole picture: room over it for the jumps, room under it for the wiggle
        const tall = h - this.strip, n = Math.max(k, Math.min((w - 24) / 2 / RX, tall * 0.8 / 2 / RY)), left = Math.min(14 + RX * n, w / 2), low = tall - RY * n - 12;                                      // close: the wrap fills the box, over a strip for the wiggle
        this.#views = [this.#view(k, (w - W * k) / 2, head + (h - head - foot - H * k) / 2), this.#view(n, left - CX * n, low - CY * n)];
    }
    #view(k, x, y) {
        const q = devicePixelRatio || 1, { w, h } = this, v = { k, x, y, cx: x + CX * k, cy: y + CY * k, rx: RX * k, ry: RY * k, up: RX * k / RADIUS * TALL * TWICE, blurs: new Map(), pads: new Map() };
        const s = v.still = sheet(w * q, h * q), g = s.getContext("2d"); g.scale(q, q); g.imageSmoothingQuality = "high";
        const floor = (a, b, r, flat, dim) => { g.save(); g.translate(x + a * k, y + b * k); g.scale(k, k * flat); const f = g.createRadialGradient(0, 0, 0, 0, 0, r); f.addColorStop(0, `rgba(0,0,0,${dim})`); f.addColorStop(0.55, `rgba(0,0,0,${dim * 0.55})`); f.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = f; g.fillRect(-r, -r, 2 * r, 2 * r); g.restore(); }, dark = look() !== "light";
        floor(405, 566, 330, 0.24, dark ? 0.55 : 0.26); floor(760, 712, 150, 0.2, dark ? 0.5 : 0.24); floor(1245, 580, 110, 0.2, dark ? 0.45 : 0.2);
        g.drawImage(this.#img, x, y, W * k, H * k);
        v.discs = Array.from({ length: RINGS }, (_, i) => {                    // the wrap in discs, one on the other, each a little smaller. The middle moves the most
            const r = 0.985 * (1 - i / RINGS), c = sheet(2 * v.rx * q, 2 * v.ry * q), d = c.getContext("2d"); d.scale(q, q); d.drawImage(s, -(v.cx - v.rx), -(v.cy - v.ry), w, h);
            d.globalCompositeOperation = "destination-in"; d.translate(v.rx, v.ry); d.scale(v.rx, v.ry); const f = d.createRadialGradient(0, 0, Math.max(0, r - 0.09), 0, 0, r); f.addColorStop(0, "#000"); f.addColorStop(1, "rgba(0,0,0,0)"); d.fillStyle = f; d.fillRect(-1, -1, 2, 2);
            return { c, b: bend(Math.max(0, r - 0.045)) };
        });
        const d = (v.cut = sheet(w * q, h * q)).getContext("2d"); d.scale(q, q); d.beginPath(); PAD.forEach(([a, b], i) => d[i ? "lineTo" : "moveTo"](x + a * k, y + b * k)); d.closePath(); d.clip(); d.drawImage(s, 0, 0, w, h);
        return v;
    }

    /* The wrap with its middle lifted by so many pixels. */
    #lift(g, v, px) { for (const d of v.discs) g.drawImage(d.c, v.cx - v.rx, v.cy - v.ry - px * d.b, 2 * v.rx, 2 * v.ry); }

    /* What an eye sees of a wrap that goes up and down too fast: all its places at once. */
    #blur(v, px) {
        const key = Math.round(px * 2); let c = v.blurs.get(key); if (c) return c;
        const q = devicePixelRatio || 1, { w, h } = this, t = sheet(w * q, h * q), f = t.getContext("2d"); c = sheet(w * q, h * q); const g = c.getContext("2d"); f.scale(q, q); g.scale(q, q);
        for (let i = 0; i < 6; i++) { f.clearRect(0, 0, w, h); f.drawImage(v.still, 0, 0, w, h); this.#lift(f, v, px * Math.cos(Math.PI * (i + 0.5) / 6)); g.globalAlpha = 1 / (i + 1); g.drawImage(t, 0, 0, w, h); }
        g.globalAlpha = 1; g.globalCompositeOperation = "destination-in"; g.beginPath(); g.ellipse(v.cx, v.cy, v.rx, v.ry, 0, 0, TAU); g.fill();
        v.blurs.set(key, c); return c;
    }
    #shaken(v, px) {
        const key = Math.round(px * 4); let c = v.pads.get(key); if (c) return c;
        const q = devicePixelRatio || 1, { w, h } = this; c = sheet(w * q, h * q); const g = c.getContext("2d"); g.scale(q, q);
        for (let i = 0; i < 8; i++) { g.globalAlpha = 1 / (i + 1); g.drawImage(v.cut, px * Math.cos(TAU * i / 8 * 3), px * Math.sin(TAU * i / 8 * 3), w, h); }
        v.pads.set(key, c); return c;
    }

    /* ---- one picture ---- */

    #level(n) { return this.wrap.parts.get(n)?.level || 0; }

    #paint(g, w, h) {
        if (!this.#img.complete || !this.#img.naturalWidth) return;
        const began = performance.now(); this.#ready(w, h); const z = this.zoom, [far, near] = this.#views, v = z === 1 ? near : far;
        g.save();
        if (z > 0) { g.beginPath(); g.rect(0, 0, w, h - this.strip * z); g.clip(); }
        if (z > 0 && z < 1) { const s = (near.k / far.k) ** z, d = (s * far.k - far.k) / (near.k - far.k || 1); g.translate(between(far.cx, near.cx, d), between(far.cy, near.cy, d)); g.scale(s, s); g.translate(-far.cx, -far.cy); }         // on the way: the whole picture grows
        g.drawImage(v.still, 0, 0, w, h);
        const swing = this.wrap.swing * v.up, lift = this.wrap.at * v.up, low = this.#level("low"), high = this.#level("high"), shown = this.#slow || calm();
        if (shown) { if (Math.abs(lift) > 0.15) this.#lift(g, v, lift); this.#net(g, v, lift); }
        else if (swing > 0.3) { let full = 0; for (const p of this.wrap.parts.values()) full += p.swing * v.up; g.globalAlpha = Math.min(1, swing / full); g.drawImage(this.#blur(v, full), 0, 0, w, h); g.globalAlpha = 1; }
        this.#sprinkle(g, v, shown ? lift : 0);
        if (low + high > 0.02 && !this.speaker) this.#shake(g, v, low, high);
        if (this.speaker) this.#speak(g, v);
        if (this.ask) this.#question(g, v);
        g.restore();
        if (z < 0.5) { g.globalAlpha = 1 - 2 * z; this.#wiggle(g, far.x + 34 * far.k, far.x + 660 * far.k, far.y + 590 * far.k, Math.min(h - 14, far.y + H * far.k + 40)); }
        else { g.globalAlpha = 2 * z - 1; const edge = h - this.strip * z; g.fillStyle = colors().line; g.fillRect(0, edge, w, 1); this.#wiggle(g, 22, w - 30, edge + 6, edge + this.strip - 6, 1.5); }
        g.globalAlpha = 1; this.cost = performance.now() - began;
    }

    /* Two circles and two lines on the wrap, so that its shape shows when it bulges. */
    #net(g, v, lift) {
        const a = Math.min(1, this.wrap.swing * 3); if (a < 0.02) return; const { cx, cy, rx, ry } = v, light = "rgba(255,255,255,";
        g.lineCap = "round"; g.strokeStyle = light + 0.34 * a + ")"; g.lineWidth = 1.5;
        for (const r of [0.33, 0.66]) { g.beginPath(); g.ellipse(cx, cy - lift * bend(r), rx * r, ry * r, 0, 0, TAU); g.stroke(); }
        g.beginPath(); for (let i = -20; i <= 20; i++) { const t = i / 20, y = cy + ry * t - lift * bend(Math.abs(t)); i > -20 ? g.lineTo(cx, y) : g.moveTo(cx, y); } g.stroke();
        g.setLineDash([2, 9]); g.lineWidth = 3; g.strokeStyle = light + 0.6 * a + ")"; g.beginPath(); g.moveTo(cx - rx, cy); g.lineTo(cx + rx, cy); g.stroke(); g.setLineDash([]);
        g.strokeStyle = colors().ember; g.globalAlpha = a; g.lineWidth = Math.max(3, rx * 0.018); g.beginPath(); for (let i = -28; i <= 28; i++) { const u = i / 28, y = cy - lift * bend(Math.abs(u)); i > -28 ? g.lineTo(cx + rx * u, y) : g.moveTo(cx + rx * u, y); } g.stroke(); g.globalAlpha = 1;
    }

    #sprinkle(g, v, lift) {
        const list = this.sprinkles.all, mm = v.rx / RADIUS; list.sort((a, b) => a.y - b.y); g.lineCap = "round";
        const at = s => { const near = 1 + 0.12 * s.y, x = v.cx + v.rx * s.x, y = v.cy + v.ry * s.y, h = 3.5 * mm * s.size * near, c = Math.cos(s.tip); return { x, y, top: y - s.z * v.up, dx: h * c * Math.cos(s.turn), dy: h * (c * Math.sin(s.turn) * FLAT - Math.sin(s.tip) * TALL), h, wide: Math.max(1.8, 2.3 * mm * near) }; };
        const all = list.map(s => [s, at(s)]);
        g.fillStyle = "#0b1422";
        for (const [s, p] of all) { const b = lift * bend(Math.hypot(s.x, s.y)), up = Math.max(0, p.y - b - p.top) / v.up; g.globalAlpha = 0.34 * (1 - 0.72 * Math.min(1, up / 32)); g.beginPath(); g.ellipse(p.x + p.wide * 0.3, p.y - b + p.wide * 0.55, p.h * (0.95 + up * 0.006), p.h * 0.42, 0, 0, TAU); g.fill(); }
        g.globalAlpha = 1;
        for (const [s, p] of all) {
            g.strokeStyle = "rgba(40,14,2,.5)"; g.lineWidth = p.wide + 1.2; g.beginPath(); g.moveTo(p.x - p.dx, p.top - p.dy); g.lineTo(p.x + p.dx, p.top + p.dy); g.stroke();
            g.strokeStyle = TONES[Math.floor(s.tone * TONES.length)]; g.lineWidth = p.wide; g.beginPath(); g.moveTo(p.x - p.dx, p.top - p.dy); g.lineTo(p.x + p.dx, p.top + p.dy); g.stroke();
            g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = p.wide * 0.28; g.beginPath(); g.moveTo(p.x - p.dx * 0.8, p.top - p.dy * 0.8 - p.wide * 0.22); g.lineTo(p.x + p.dx * 0.8, p.top + p.dy * 0.8 - p.wide * 0.22); g.stroke();
        }
    }

    /* The controller trembles, and marks stand beside the side that shakes. */
    #shake(g, v, low, high) {
        const { k } = v, big = 5.4 * k * low + 2.7 * k * high;
        if (this.#slow) { const p = this.wrap.parts.get(low >= high ? "low" : "high"); g.drawImage(v.cut, big * Math.cos(p.phase), big * Math.sin(p.phase), this.w, this.h); }
        else { g.globalAlpha = Math.min(1, Math.max(low, high) * 1.3); g.drawImage(this.#shaken(v, 3.4 * k * (low > 0.4) + 1.7 * k * (high > 0.4) || 1.7 * k), 0, 0, this.w, this.h); g.globalAlpha = 1; }
        g.strokeStyle = colors().ember; g.lineCap = "round";
        const arcs = (x, y, from, to, n, gap, wide, a) => { g.lineWidth = wide; for (let i = 0; i < n; i++) { g.globalAlpha = a * (1 - i / (n + 0.6)); g.beginPath(); g.ellipse(v.x + x * k, v.y + y * k, (44 + i * gap) * k, (88 + i * gap * 1.5) * k, 0, from, to); g.stroke(); } g.globalAlpha = 1; };
        if (low > 0.02) arcs(716, 596, Math.PI * 0.8, Math.PI * 1.2, 3, 30, Math.max(3, 9 * k), low); if (high > 0.02) arcs(1262, 440, -Math.PI * 0.17, Math.PI * 0.17, 4, 15, Math.max(2.2, 6 * k), high);
    }

    /* A speaker on a shelf over the controller. Its waves run to the wrap: closer together for a high note, thicker for a loud one. */
    #speak(g, v) {
        const { k } = v, s = this.speaker, c = colors(), x = v.x + 1076 * k, y = v.y + 18 * k, level = this.#level("note"), light = look() === "light", at = [x, y + 40 * k];
        if (level > 0.02) {
            const to = Math.atan2(v.cy - at[1], v.cx - at[0]), far = Math.hypot(v.cx - at[0], v.cy - at[1]) - 40 * k, from = 96 * k, gap = 15300 / s.hz * k, go = calm() ? 0 : performance.now() / 1000 * 170 * k % gap; g.lineCap = "round"; g.strokeStyle = c.cold; g.lineWidth = (s.loud ? 10 : 4) * k;
            for (let d = from + go; d < far; d += gap) { g.globalAlpha = level * (s.loud ? 0.95 : 0.6) * Math.min(1, (far - d) / (60 * k)) * Math.min(1, (d - from) / (20 * k)); g.beginPath(); g.arc(...at, d, to - 0.34, to + 0.34); g.stroke(); } g.globalAlpha = 1;
        }
        const box = (a, b, w, h, r, fill) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x + a * k, y + b * k, w * k, h * k, r * k); g.fill(); }, shade = (a, b, stops) => { const f = g.createLinearGradient(x + a * k, y + b * k, x - a * k, y - b * k); stops.forEach((q, i) => f.addColorStop(i / (stops.length - 1), q)); return f; };
        const disc = (dy, r, stops) => { const f = g.createRadialGradient(x - r * 0.3 * k, y + (dy - r * 0.35) * k, r * 0.1 * k, x, y + dy * k, r * k); stops.forEach((q, i) => f.addColorStop(i / (stops.length - 1), q)); g.fillStyle = f; g.beginPath(); g.arc(x, y + dy * k, r * k, 0, TAU); g.fill(); };
        box(-128, 112, 256, 11, 5.5, light ? "#b9c2d0" : "#39455a"); box(-78, -112, 156, 224, 20, shade(-78, -112, ["#66738a", "#39455a", "#1c2432"])); box(-73, -107, 146, 214, 16, shade(-73, -107, ["#3a465a", "#262f3f", "#161d29"]));
        disc(-66, 24, ["#0b1018", "#1b2331", "#0a0e15"]); disc(-66, 11, ["#8b98ac", "#39455a"]);
        disc(40, 58, ["#0b1018", "#141b27", "#0a0e15"]); disc(40, 48, ["#4a5669", "#242d3d", "#131a26"]); disc(40, 18, ["#8b98ac", "#2f3a4c"]);
        g.lineWidth = Math.max(2, 6 * k); g.strokeStyle = level > 0.02 ? c.ember : "#4a5669"; g.globalAlpha = level > 0.02 ? 0.35 + 0.65 * level : 1; g.beginPath(); g.arc(...at, 54 * k, 0, TAU); g.stroke(); g.globalAlpha = 1;
    }

    #question(g, v) { g.fillStyle = colors().ember; g.font = `700 ${Math.round(210 * v.k)}px "Segoe UI Variable Display", "Segoe UI", system-ui, sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("?", v.cx, v.cy - 26 * v.k); }

    /* The wiggle: how the middle of the wrap goes up and down as time runs. Under the bowl, or in its own strip when it is slow. */
    get wave() { let a = 0; for (const [n, p] of this.wrap.parts) a += p.level * PARTS[n] * (p.soft || 1) * Math.sin(p.phase); return a; }
    follow() { if (this.#slow) { this.#trace.push([this.wrap.time, this.wave]); while (this.#trace.length && this.#trace[0][0] < this.wrap.time - this.span) this.#trace.shift(); } else this.#trace.length = 0; }

    #wiggle(g, x0, x1, top, base, more = 1) {
        if (this.ask && !this.peek) return;
        const c = colors(), y = (top + base) / 2, wide = Math.max(3, Math.min(6, 9 * this.#views[0].k)) , tall = Math.min(Math.min(60, (base - top) / 2 - 4) * 0.66 * more, (base - top) / 2 - wide), pts = [];
        const parts = !this.ask ? [...this.wrap.parts] : this.secret ? [[this.secret, { level: 1, hz: BUZZ[this.secret].hz }]] : [], quiet = !parts.length && (calm() || !this.#trace.some(q => q[1])), run = this.#slow && !calm() && this.#trace.length > 1;
        if (run) for (const [t, a] of this.#trace) pts.push([x1 - (this.wrap.time - t) / this.span * (x1 - x0), y - a * tall]);
        else { const n = Math.round((x1 - x0) / 1.5); for (let i = 0; i <= n; i++) { const t = i / n * this.span; let a = 0; for (const [m, p] of parts) a += p.level * PARTS[m] * (p.soft || 1) * Math.sin(TAU * p.hz * t) * (m === "tap" ? Math.exp(-t / p.fade) : 1); pts.push([x0 + i / n * (x1 - x0), y - a * tall]); } }
        g.lineCap = g.lineJoin = "round"; g.strokeStyle = quiet ? c.line2 : c.ember; g.lineWidth = wide; g.beginPath(); if (run && pts[0][0] > x0 + 2 && Math.abs(this.#trace[0][1]) < 0.02) pts.unshift([x0, y]); pts.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke();
        if (run && !quiet) { const q = pts.at(-1); g.fillStyle = c.ember; g.beginPath(); g.arc(q[0], q[1], wide * 1.7, 0, TAU); g.fill(); }
    }
}
