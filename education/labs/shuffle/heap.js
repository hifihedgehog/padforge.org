/* What many deals gave: one column for each count. A few deals are dots, many are bars. Drawn as SVG with the colors of the style sheet, so that
   it follows the dark look, the light look and the printer.

     const heap = new Heap(element, { t: table, name: "How many of the 17 are badly lopsided" });
     heap.show(deals, { line: 0, side: "few" });         // the columns at the line or beyond it are orange
     heap.onLine = k => ...;                             // a person moves the line, by hand or with the arrow keys */

import { fmt } from "../lib/ui.js";
import { exact, out, span } from "./model.js";

const NS = "http://www.w3.org/2000/svg", DOT = 4.4, nice = (v, most) => [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000].find(s => v / s <= most) || 10000;
const comma = v => String(v).replace(/\B(?=(\d{3})+$)/g, ","), n1 = v => Math.round(v * 10) / 10;

export class Heap {
    #size = [0, 0];

    constructor(root, { t, name, mark = "the table", yname = "Deals", range = null } = {}) {
        Object.assign(this, { root, t, name, mark, yname, range, line: t.hit, side: "few", heap: Array(t.n + 1).fill(0), count: 0, ideal: false, fresh: null, onLine: null, words: "" });
        root.classList.add("shuffle-heap"); this.svg = document.createElementNS(NS, "svg"); this.svg.setAttribute("aria-hidden", "true"); root.append(this.svg); root.setAttribute("role", "img");
        this.eye = new ResizeObserver(() => { const b = root.getBoundingClientRect(); this.#size = [b.width, b.height]; this.draw(); }); this.eye.observe(root);
        this.p = exact(t);
    }
    remove() { this.eye.disconnect(); }

    show(deals, o = {}) { Object.assign(this, { fresh: null, ...o }); if (deals) { this.heap = deals.heap; this.count = deals.count; } this.draw(); }

    /* The line can be taken with a mouse, a finger, or the arrow keys. It stands beside the last count that belongs to it. */
    live(label) {
        const r = this.root; let id = null; r.classList.add("live"); r.tabIndex = 0; r.setAttribute("role", "slider"); r.setAttribute("aria-label", label); r.setAttribute("aria-orientation", "horizontal");
        const at = e => { const b = r.getBoundingClientRect(), { l, cw, lo, hi } = this.frame, half = this.side === "few" ? -0.5 : 0.5; this.move(Math.max(lo, Math.min(hi, Math.round((e.clientX - b.left - l) / cw + lo - 0.5 + half * 0.999)))); };
        r.addEventListener("pointerdown", e => { e.preventDefault(); r.focus({ preventScroll: true }); id = e.pointerId; r.setPointerCapture(id); at(e); });
        r.addEventListener("pointermove", e => { if (e.pointerId === id) at(e); }); for (const w of ["pointerup", "pointercancel"]) r.addEventListener(w, () => { id = null; });
        r.addEventListener("keydown", e => { const [lo, hi] = this.ends, k = { ArrowLeft: this.line - 1, ArrowDown: this.line - 1, ArrowRight: this.line + 1, ArrowUp: this.line + 1, Home: lo, End: hi }[e.key]; if (k === undefined || e.ctrlKey || e.altKey) return; e.preventDefault(); this.move(Math.max(lo, Math.min(hi, k))); });
    }
    move(k) { if (k === this.line) return; this.line = k; this.draw(); this.onLine?.(k); }

    get ends() { return this.range || span(this.t, this.heap); }

    draw() {
        const [w, h] = this.#size; if (!w || !h) return;
        const { t, heap, count, side, line } = this, [lo, hi] = this.ends, big = w > 560, f = big ? 14 : 12.5, most = Math.max(1, ...heap), top = big ? 30 : 26, foot = f * 3.2 + 6, H = h - top - foot, n = hi - lo + 1;
        const cw0 = (w - 22) / n, d = Math.min(17, cw0 * 0.8, H / Math.max(most, 6)), dots = d >= DOT, ys = nice(most * 1.1, H > 220 ? 6 : 4), high = Math.ceil(most * 1.1 / ys) * ys;
        const l = dots ? 11 : 16 + comma(high).length * f * 0.56, r = 11, cw = (w - l - r) / n, base = top + H, X = k => l + (k - lo + 0.5) * cw, Y = v => base - v / high * H, tail = k => out(t, k, line, side), o = []; this.frame = { l, cw, lo, hi, dots };
        const text = (x, y, s, c = "", a = "middle") => o.push(`<text x="${n1(x)}" y="${n1(y)}" text-anchor="${a}" class="${c}" style="font-size:${f}px">${s}</text>`), rule = (x1, y1, x2, y2, c) => o.push(`<path class="${c}" d="M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}"/>`);

        // The part at the line or beyond it, on one side or on both.
        const parts = []; for (let k = lo; k <= hi; k++) if (tail(k)) { const q = parts.at(-1); if (q && q[1] === k - 1) q[1] = k; else parts.push([k, k]); }
        for (const [a, b] of parts) o.push(`<rect class="tail" x="${n1(X(a) - cw / 2)}" y="${top - 4}" width="${n1((b - a + 1) * cw)}" height="${n1(H + 4)}"/>`);
        if (!dots) { for (let v = ys; v <= high; v += ys) { rule(l, Math.round(Y(v)) + 0.5, w - r, Math.round(Y(v)) + 0.5, "grid"); text(l - 7, Y(v) + f * 0.35, comma(v), "soft", "end"); } text(l - 7, base + f * 0.35, "0", "soft", "end"); text(8, top - 10, this.yname, "name", "start"); }

        if (dots) for (let k = lo; k <= hi; k++) for (let i = 0; i < heap[k]; i++) { const y = base - 3 - d * (i + 0.5), last = this.fresh === k && i === heap[k] - 1; o.push(`<circle class="${tail(k) ? "in" : "col"}${last ? " fresh" : ""}" cx="${n1(X(k))}" cy="${n1(y)}" r="${n1(d * 0.44)}"${last ? ` style="--from:${n1(top - y - 8)}px"` : ""}/>`); }
        else { const say = cw - 3 > comma(most).length * f * 0.58; for (let k = lo; k <= hi; k++) { if (!heap[k]) continue; o.push(`<rect class="${tail(k) ? "in" : "col"}" x="${n1(X(k) - cw * 0.41)}" y="${n1(Y(heap[k]))}" width="${n1(cw * 0.82)}" height="${n1(Math.max(1.5, base - Y(heap[k])))}"/>`); const up = this.ideal && Y(heap[k]) - Y(count * this.p[k]), y = Y(heap[k]) - (up > 0 && up < f * 1.6 ? up : 0) - 6; if (say) text(X(k), y, comma(heap[k]), tail(k) ? "hot" : "soft"); } }
        if (this.ideal && count) { const y = k => dots ? base - 3 - d * count * this.p[k] : Y(count * this.p[k]); for (let k = lo; k <= hi; k++) if (y(k) > top - 6) o.push(`<path class="ideal" d="M${n1(X(k) - cw * 0.41)} ${n1(y(k))}H${n1(X(k) + cw * 0.41)}"/>`); }

        rule(l - 3, Math.round(base) + 0.5, w - r + 3, Math.round(base) + 0.5, "axis");
        const every = Math.max(1, Math.ceil((String(hi).length * f * 0.56 + 6) / cw)); for (let k = lo; k <= hi; k++) if (k === t.hit || (k - lo) % every === 0 && !(every > 1 && Math.abs(k - t.hit) < every)) text(X(k), base + f + 5, k, k === t.hit ? "own" : "soft");
        const own = X(t.hit), left = own < w / 2, half = this.mark.length * f * 0.27; o.push(`<path class="point" d="M${n1(own)} ${n1(base + f + 9)}l4.5 7h-9z"/>`); text(Math.max(4 + half, Math.min(w - 4 - half, own)), base + 2 * f + 17, this.mark, "hot"); text(left ? w - r : l, base + 2 * f + 17, this.name, "name", left ? "end" : "start");

        // The line stands between the counts that belong to it and the rest.
        const edges = side === "both" ? parts.flatMap(([a, b]) => a === lo ? [b + 0.5] : [a - 0.5]) : [side === "few" ? line + 0.5 : line - 0.5];
        for (const e of edges) { const x = X(e); rule(x, top - 4, x, base, "cut"); if (this.onLine) o.push(`<g class="grab" transform="translate(${n1(x)} ${n1(top + H * 0.42)})"><rect x="-13" y="-17" width="26" height="34" rx="13"/><path d="M-4 -5l-4.5 5l4.5 5M4 -5l4.5 5l-4.5 5"/></g>`); }
        if (this.words) { const e = edges[0], right = side === "many" ? X(e) < w - this.words.length * f * 0.56 - 14 : X(e) < w - this.words.length * f * 0.56 - 14; text(X(e) + (right ? 7 : -7), top - 10, this.words, "hot", right ? "start" : "end"); }
        this.svg.setAttribute("viewBox", `0 0 ${n1(w)} ${n1(h)}`); this.svg.innerHTML = o.join("");
    }

    /* What a person who can't see the drawing hears. */
    tell(text) { this.root.setAttribute(this.onLine ? "aria-valuetext" : "aria-label", text); if (this.onLine) { const [lo, hi] = this.ends; this.root.setAttribute("aria-valuemin", lo); this.root.setAttribute("aria-valuemax", hi); this.root.setAttribute("aria-valuenow", this.line); } }
    get told() { return `${comma(this.count)} deals. ` + this.heap.map((v, k) => v ? `${k}: ${comma(v)}` : "").filter(Boolean).join(", ") + "."; }
}
export { comma, fmt };
