/* One controller as a picture whose parts move: a knob that turns, sticks that lean, crosses that tip, buttons that go in, and a ring
   of light around the part that a finger works. The pictures are the project's own, cut into a ground and its parts (see parts.js). */

import { CUT } from "./parts.js";
import { thing } from "./model.js";

const SVG = "http://www.w3.org/2000/svg", DIR = "/education/labs/museum/", pct = v => (v * 100).toFixed(3) + "%";
const FOOT = [449, 505], LEAN = 10, TRAVEL = 20;                            // where the tall stick stands in its box, how many degrees it leans, and how far a small stick goes, in numbers of the ground picture
const GAP = 4.5;                                                            // pixels between a part and the ring around it
/* The same outline, d numbers further out. */
function around(path, d) {
    const p = path.slice(1, -1).split("L").map(q => q.split(" ").map(Number)), n = p.length; let area = 0; for (let i = 0; i < n; i++) { const [a, b] = p[i], [c, e] = p[(i + 1) % n]; area += a * e - c * b; }
    const side = Math.sign(area) * d, unit = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], l = Math.hypot(x, y) || 1; return [y / l, -x / l]; };
    return "M" + p.map((q, i) => { const a = unit(p[(i + n - 1) % n], q), b = unit(q, p[(i + 1) % n]), x = a[0] + b[0], y = a[1] + b[1], s = side * 2 / Math.max(1.2, x * x + y * y); return `${(q[0] + x * s).toFixed(1)} ${(q[1] + y * s).toFixed(1)}`; }).join("L") + "Z";
}
const make = (css, root) => { const e = document.createElement("div"); e.className = css; root.append(e); return e; };

export class Thing {
    constructor(root, id, alt = "") {
        const c = this.c = CUT[id]; this.id = id; this.bits = {}; this.rings = {}; this.angle = 0; this.lit = "";
        this.root = make("museum-thing", root); this.root.style.setProperty("--wide", (c.w / c.h).toFixed(4));
        const img = document.createElement("img"); img.width = c.w; img.height = c.h; img.alt = alt; img.draggable = false; img.decoding = "async"; img.src = `${DIR}${id}.webp`; this.root.append(img);
        const s = this.svg = document.createElementNS(SVG, "svg"); s.setAttribute("viewBox", `0 0 ${c.w} ${c.h}`); s.setAttribute("aria-hidden", "true"); this.root.append(s);
        for (const k of ["stick", "ls", "rs"]) if (c.at[k]) this.#bit(k).classList.add("on");
    }

    /* A piece of the second picture in its place on the ground. */
    #bit(k) {
        if (this.bits[k]) return this.bits[k];
        const c = this.c, [x, y, w, h, ax, ay] = c.at[k], [W, H] = c.size, e = make("museum-bit", this.root); this.svg.before(e);
        Object.assign(e.style, { left: pct(x / c.w), top: pct(y / c.h), width: pct(w / c.w), height: pct(h / c.h), backgroundImage: `url(${DIR}${this.id}-parts.webp)`, backgroundSize: `${pct(W / w)} ${pct(H / h)}`, backgroundPosition: `${pct(ax / (W - w || 1))} ${pct(ay / (H - h || 1))}` });
        if (k === "stick") e.style.transformOrigin = `${pct((FOOT[0] - x) / w)} ${pct((FOOT[1] - y) / h)}`;
        return this.bits[k] = e;
    }

    press(k, on) { if (!this.c.at[k]) return; if (on || this.bits[k]) { const e = this.#bit(k); if (e.classList.contains("on") !== on) { e.getBoundingClientRect(); e.classList.toggle("on", on); } } }

    /* arms: which arms of the cross are down. */
    tip(arms) { for (const a of ["up", "down", "left", "right"]) this.press(a, arms.includes(a)); }

    /* x to the right and y up, from -1 to 1. */
    lean(k, x, y) {
        const d = Math.hypot(x, y), m = d > 1 ? 1 / d : 1, e = this.#bit(k), c = this.c; x *= m; y *= m;
        const css = k === "stick" ? [`rotate(${(x * LEAN).toFixed(2)}deg) scaleY(${(1 - y * .07).toFixed(3)})`] : [`translate(${pct(x * TRAVEL / c.at[k][2])}, ${pct(-y * TRAVEL / c.at[k][3])})`, `translate(${(x * TRAVEL).toFixed(1)}px, ${(-y * TRAVEL).toFixed(1)}px)`];
        e.style.transform = css[0]; const r = this.#ring(k); r.style.transformOrigin = k === "stick" ? `${FOOT[0]}px ${FOOT[1]}px` : "0 0"; r.style.transform = css.at(-1);
    }

    /* Degrees that the dot on the knob has gone to the right. */
    turn(deg) {
        const n = this.c.knob, i = Math.max(0, Math.min(n.n - 1, Math.round((deg - n.from) / n.step))); this.angle = Math.max(n.from, Math.min(n.from + (n.n - 1) * n.step, deg));
        if (!this.knob) {
            const [x, y, w, h] = n.at, c = this.c, e = this.knob = make("museum-bit on", this.root); this.svg.before(e);
            Object.assign(e.style, { left: pct(x / c.w), top: pct(y / c.h), width: pct(w / c.w), height: pct(h / c.h), backgroundImage: `url(${DIR}tennis-knob.webp)`, backgroundSize: `${n.cols * 100}% ${n.rows * 100}%` });
        }
        this.knob.style.backgroundPosition = `${pct(i % n.cols / (n.cols - 1))} ${pct(Math.floor(i / n.cols) / (n.rows - 1))}`;
    }

    /* The spot of a finger on the touch pad, 0 to 1 across and down, or nothing. */
    spot(at) {
        if (!at) { this.dot?.classList.remove("on"); return; }
        const [x, y, w, h] = this.c.box.touch, c = this.c; if (!this.dot) { this.dot = make("museum-spot", this.root); }
        this.dot.style.left = pct((x + w * at[0]) / c.w); this.dot.style.top = pct((y + h * at[1]) / c.h); this.dot.classList.add("on");
    }

    /* The line around a part. It keeps GAP pixels away, so a small button stays to be seen inside its ring. */
    #ring(k) {
        const g = this.rings[k] || document.createElementNS(SVG, "g"), d = Math.round(GAP * this.c.w / (this.root.clientWidth || this.c.w / 2)) || 1;
        if (!this.rings[k]) { g.setAttribute("class", "museum-ring"); for (const css of ["under", "over"]) { const p = document.createElementNS(SVG, "path"); p.setAttribute("class", css); g.append(p); } this.svg.append(g); this.rings[k] = g; }
        if (+g.dataset.gap !== d) { g.dataset.gap = d; for (const p of g.children) p.setAttribute("d", around(this.c.path[k], d)); }
        return g;
    }

    /* A ring around some parts, and around no other one. */
    light(keys) { const now = keys.join(); for (const k of keys) this.#ring(k); if (now === this.lit) return; this.lit = now; for (const k in this.rings) this.rings[k].classList.toggle("on", keys.includes(k)); }
    lightKind(kind) { this.light(thing(this.id).parts.filter(p => p[1] === kind).map(p => p[0])); }
}

/* One part of a controller, cut out as a small picture. Its numbers: a field on the ground picture. */
const CLOSE = { knob: ["tennis", 250, -8, 218, 218], button: ["nes", 836, 318, 156, 156], stick: ["cx40", 215, -10, 520, 520], cross: ["nes", 88, 190, 284, 284], touch: ["dualsense", 330, -30, 640, 400] };
export function close(root, kind) {
    const [id, x, y, w, h] = CLOSE[kind], b = make("museum-close", root), t = new Thing(b, id); b.style.aspectRatio = `${w} / ${h}`;
    Object.assign(t.root.style, { position: "absolute", width: pct(t.c.w / w), left: pct(-x / w), top: pct(-y / h) }); return b;
}
