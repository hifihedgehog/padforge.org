/* The controllers of a table as small thumbsticks: the first group in a tray, the other one in rows over it. An orange ring is the mark. A deal
   mixes them all in one heap and lays them out again.

     const t = new Tokens(element, table);
     t.names(["The other 76:", "18 badly lopsided"], ["Dealt, 17:", "3 badly lopsided"]);
     t.real();                                 // as the table has them
     t.deal(order, () => ...);                 // order: which thing lies where, the first n in the tray. The function is called when they lie
     t.finish();                               // the running deal lies at once */

import { calm, colors, look, onLook, sharpCanvas } from "../lib/look.js";

const FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
const GATHER = 0.4, MIX = 0.16, OUT = 0.44;                     // shares of the time: to the heap, around in it, out to the places
const ease = t => t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, land = t => { const q = t - 1; return 1 + q * q * (2.1 * q + 1.1); };      // comes a little too far and settles

/* One thumbstick from above, r wide from its middle to its edge, drawn once and then only copied. */
function sprite(r, ringed, k, dark) {
    const c = document.createElement("canvas"), g = c.getContext("2d"), R = r * 1.62; c.width = c.height = Math.ceil(2 * R * k); g.scale(k, k); g.translate(R, R);
    const disc = (q, fill) => { g.beginPath(); g.arc(0, 0, q, 0, 7); g.fillStyle = fill; g.fill(); }, down = (q, a, b) => { const s = g.createLinearGradient(0, -q, 0, q); s.addColorStop(0, a); s.addColorStop(1, b); return s; };
    const shade = g.createRadialGradient(0, r * 0.22, r * 0.7, 0, r * 0.22, r * 1.28); shade.addColorStop(0, `rgba(0,0,0,${dark ? 0.6 : 0.34})`); shade.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = shade; g.fillRect(-R, -R, 2 * R, 2 * R);
    if (ringed) { g.beginPath(); g.arc(0, 0, r * 1.27, 0, 7); g.strokeStyle = dark ? "rgba(255,107,44,.3)" : "rgba(207,74,16,.22)"; g.lineWidth = r * 0.5; g.stroke(); g.beginPath(); g.arc(0, 0, r * 1.27, 0, 7); g.strokeStyle = dark ? "#ff6b2c" : "#d9500f"; g.lineWidth = r * 0.25; g.stroke(); }
    disc(r, dark ? down(r, "#76859b", "#2a3445") : down(r, "#5d6776", "#20262f"));
    if (r > 7) { g.strokeStyle = "rgba(8,11,17,.55)"; g.lineWidth = r * 0.055; const n = r > 13 ? 36 : 24; for (let i = 0; i < n; i++) { const a = i / n * 2 * Math.PI; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.86, Math.sin(a) * r * 0.86); g.lineTo(Math.cos(a) * r * 0.985, Math.sin(a) * r * 0.985); g.stroke(); } }
    disc(r * 0.82, dark ? down(r * 0.82, "#526078", "#38445a") : down(r * 0.82, "#454e5c", "#323a46"));
    disc(r * 0.65, dark ? down(r * 0.65, "#1a2230", "#3d4960") : down(r * 0.65, "#171c24", "#3c4553"));
    const s = g.createRadialGradient(0, r * 0.3, 0, 0, r * 0.3, r * 0.5); s.addColorStop(0, "rgba(255,255,255,.13)"); s.addColorStop(1, "rgba(255,255,255,0)"); g.beginPath(); g.arc(0, 0, r * 0.65, 0, 7); g.fillStyle = s; g.fill();
    return c;
}

/* How large they can be: columns and rows for both groups, so that a thing gets the most room. A little smaller is better when the last
   rows come out full. */
export function layout(w, h, rest, tray) {
    let best = null;
    for (let s = 58; s >= 5; s -= 0.25) {
        const most = Math.floor(w / s), a = Math.ceil(rest / most), b = Math.ceil(tray / most); if (most < 1 || (a + b) * s > h || best && s < best.most * 0.88) continue;
        const cols = [Math.ceil(rest / a), Math.ceil(tray / b)], holes = (a * cols[0] - rest) / cols[0] + (b * cols[1] - tray) / cols[1]; if (!best || holes < best.holes - 1e-9) best = { s, holes, rows: [a, b], cols, most: best ? best.most : s };
    }
    return best || { s: 5, rows: [1, 1], cols: [rest, tray] };
}

export class Tokens {
    #ask; #at = []; #run = null; #size = ""; #pic = []; #frame = 0; #late = 0;

    constructor(root, t) {
        Object.assign(this, { root, t, order: [], words: [["", ""], ["", ""]] }); root.classList.add("shuffle-tokens"); root.setAttribute("role", "img");
        this.paper = document.createElement("canvas"); this.paper.className = "shuffle-onpaper"; this.paper.setAttribute("aria-hidden", "true"); this.#ask = sharpCanvas(root, (g, w, h) => this.#draw(g, w, h)); root.append(this.paper); this.off = onLook(() => { this.#pic = []; }); this.real();
    }

    get busy() { return !!this.#run; }
    /* The line over the rows and the line over the tray, each with a part in bold. */
    names(rest, tray) { this.words = [rest, tray].map(([a, b = ""]) => [a, b]); this.root.setAttribute("aria-label", [...this.words].reverse().map(q => q.join(" ").trim()).join(". ") + "."); this.#ask(); }

    /* The table itself: the marked ones stand together at the front of each group, so that they can be counted. */
    real() { const { t } = this, ids = Array.from({ length: t.all }, (_, i) => i), yes = ids.slice(0, t.marked), no = ids.slice(t.marked); this.#put([...yes.slice(0, t.hit), ...no.slice(0, t.n - t.hit), ...yes.slice(t.hit), ...no.slice(t.n - t.hit)]); }
    /* order without a run: they lie there. */
    set(order) { this.#put([...order]); }
    #put(order) { this.#run = null; this.order = order; this.#lie(); this.#ask(); }
    #lie() { this.#at = []; if (this.box) this.order.forEach((id, i) => { this.#at[id] = this.box.out[i]; }); }

    deal(order, done, ms = 1000) {
        this.finish(); const to = [...order];
        if (calm() || !this.box) { this.#put(to); done?.(); return; }
        const { w, h } = this.box, cx = w / 2, cy = h * 0.42, rx = Math.min(w * 0.3, h * 0.75), ry = h * 0.27;
        this.#run = { from: performance.now(), ms, done, old: this.#at.map(q => [...q]), heap: to.map(() => { const a = Math.random() * 2 * Math.PI, d = Math.sqrt(Math.random()); return [cx, cy, a, d * rx, d * ry]; }), slot: [] };
        to.forEach((id, i) => { this.#run.slot[id] = i; }); this.order = to; cancelAnimationFrame(this.#frame); const step = () => { if (!this.#run) return; this.#ask(); this.#frame = requestAnimationFrame(step); }; step();
    }
    finish() { const r = this.#run; if (!r) return; this.#run = null; this.#lie(); this.#ask(); r.done?.(); }
    remove() { this.#run = null; cancelAnimationFrame(this.#frame); clearTimeout(this.#late); this.off(); }

    /* Where everything lies in a box: a line of words, the rows, a line of words, the tray. */
    #places(w, h) {
        const { t } = this, word = 26, pad = 7, side = w < 480 ? 8 : 16, gap = 8, { s, rows, cols } = layout(w - 2 * side - 2 * pad, h - 2 * word - gap - 2 * pad - 4, t.rest, t.n), out = [];
        const block = (n, c, y) => { const x = (w - c * s) / 2; return Array.from({ length: n }, (_, i) => [x + (i % c + 0.5) * s, y + (Math.floor(i / c) + 0.5) * s]); }, used = 2 * word + gap + 2 * pad + (rows[0] + rows[1]) * s, y0 = Math.max(0, (h - used) / 2) + word, y1 = y0 + rows[0] * s + gap + word;
        out.push(...block(t.n, cols[1], y1 + pad), ...block(t.rest, cols[0], y0));
        const wide = cols[1] * s + 2 * pad, left = Math.min((w - cols[0] * s) / 2, (w - wide) / 2) + s * 0.18;
        return { out, s, w, h, tray: [(w - wide) / 2, y1, wide, rows[1] * s + 2 * pad], lines: [[left, y0 - word / 2 - 3], [left, y1 - word / 2 - 3]] };
    }

    /* The tray and the two lines of words. */
    #ground(g, c) {
        const { tray, lines } = this.box; g.beginPath(); g.roundRect(tray[0] + 0.5, tray[1] + 0.5, tray[2] - 1, tray[3] - 1, 15); g.fillStyle = c.tray; g.fill(); g.lineWidth = 1; g.strokeStyle = c.edge; g.stroke();
        g.textBaseline = "middle"; g.textAlign = "left"; this.words.forEach(([a, b], i) => { const [x, y] = lines[i]; g.font = `400 14.5px ${FONT}`; g.fillStyle = c.soft; g.fillText(a, x, y); const wide = g.measureText(a + " ").width; g.font = `600 14.5px ${FONT}`; g.fillStyle = c.ink; g.fillText(b, x + wide, y); });
    }

    /* The same picture for a printer: black words on white, and only the style sheet decides which of the two is seen. A page is laid out anew for
       paper, and a canvas that is drawn then still has the colors of the screen. */
    #print() {
        const { out, s, w, h } = this.box, c = this.paper, g = c.getContext("2d"); c.width = 2 * w; c.height = 2 * h; g.scale(2, 2); this.#ground(g, { tray: "#ffffff", edge: "#8693a6", soft: "#333333", ink: "#000000" });
        const pic = [false, true].map(q => sprite(s * 0.33, q, 2, false)), half = pic[0].width / 4; this.order.forEach((id, i) => g.drawImage(pic[+(id < this.t.marked)], out[i][0] - half, out[i][1] - half, 2 * half, 2 * half));
    }

    #draw(g, w, h) {
        const k = devicePixelRatio || 1, id = `${w} ${h} ${k} ${look()}`; if (id !== this.#size) { this.#size = id; this.box = this.#places(w, h); this.#pic = []; if (!this.#run) this.#lie(); }
        const { out, s } = this.box, r = s * 0.33, { t, order } = this, run = this.#run, dark = look() !== "light", all = colors(); if (!this.#pic.length) this.#pic = [false, true].map(q => sprite(r, q, k, dark));
        this.#ground(g, { tray: dark ? "#121925" : "#f3f4f7", edge: all.line2, soft: all.text2, ink: all.text });
        const now = run ? Math.min(1, (performance.now() - run.from) / run.ms) : 1, half = this.#pic[0].width / k / 2, put = (id, x, y, big = 1) => { const q = half * big; g.drawImage(this.#pic[+(id < t.marked)], x - q, y - q, 2 * q, 2 * q); this.#at[id] = [x, y]; };
        if (!run) { for (let i = order.length - 1; i >= 0; i--) put(order[i], ...out[i]); clearTimeout(this.#late); this.#late = setTimeout(() => this.#print(), 120); return; }
        const spin = 2.2 * ease(Math.min(1, now / (GATHER + MIX)));
        for (let i = order.length - 1; i >= 0; i--) {
            const id = order[i], [cx, cy, a, dx, dy] = run.heap[id], hx = cx + Math.cos(a + spin) * dx, hy = cy + Math.sin(a + spin) * dy, old = run.old[id] || out[i];
            if (now < GATHER) { const e = ease(now / GATHER); put(id, old[0] + (hx - old[0]) * e, old[1] + (hy - old[1]) * e); }
            else if (now < GATHER + MIX) put(id, hx, hy);
            else {                                              // the tray fills from the left, one stick after the other
                const late = i < t.n ? 0.45 * i / t.n : 0.12, e = Math.max(0, Math.min(1, (now - GATHER - MIX) / OUT / 0.55 - late / 0.55)), q = i < t.n ? land(e) : ease(e); put(id, hx + (out[i][0] - hx) * q, hy + (out[i][1] - hy) * q, i < t.n && id < t.marked ? 1 + 0.35 * Math.sin(Math.PI * Math.min(1, Math.max(0, e * 1.6 - 0.6))) : 1);
            }
        }
        if (now >= 1) this.finish();
    }
}
