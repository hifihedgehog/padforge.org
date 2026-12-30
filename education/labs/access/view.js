/* What the access lab draws: the course with its light, seen from behind, and the small pictures of the six actions.

     const view = new View(element);
     view.show(run, { steer: true });           // draws the run as it stands. Nothing is kept here but the trail
     const pic = picture("jump", svgParent);    // pic({ axis, lit, hop, open, pause }) moves its parts */

import { colors, sharpCanvas, look, calm } from "../lib/look.js";
import { GAP, HALF, TAPS } from "./model.js";

const AHEAD = 6, BEHIND = 0.75, V = 3.3, EYE = 3.1, FONT = '"Segoe UI Variable Display", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
const alpha = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255}, ${n >> 8 & 255}, ${n & 255}, ${a})`; };

export class View {
    constructor(root) { this.trail = []; this.dim = 0; this.warm = 0; this.root = root; root.classList.add("access-game"); this.ask = sharpCanvas(root, (g, w, h) => this.draw(g, w, h)); }

    show(run) { this.run = run; this.ask(); }
    clear() { this.trail = []; this.dim = this.warm = 0; this.ask(); }

    draw(g, w, h) {
        const run = this.run; if (!run) return; const c = colors(), way = run.way, light = look() === "light", now = performance.now(), dt = Math.min(0.05, (now - (this.at || now)) / 1000); this.at = now;
        const s = run.s, base = h * 0.78, sky = h * 0.16, k0 = Math.min(w / 7.4, h / 4.2), cam = run.x * 0.3;
        const k = at => EYE / (EYE + (at - s) * V), X = (x, at) => w / 2 + (x - cam) * k0 * k(at), Y = (at, up = 0) => sky + (base - sky) * k(at) - up * k0 * k(at), fade = at => Math.max(0, Math.min(1, (s + AHEAD - at) / 2.2));
        const lit = run.lit, dark = way.darks.some(([a, b]) => s > a - 0.15 && s < b); this.dim += ((dark ? 1 : 0) - this.dim) * Math.min(1, dt * 7); this.warm += ((lit ? 1 : 0) - this.warm) * Math.min(1, dt * 9);

        // The path: pieces from far to near, with the gaps left out.
        const steps = []; for (let at = s + AHEAD; at > s - BEHIND; at -= at > s + 3 ? 0.16 : 0.08) steps.push(at); const cuts = way.gaps.flatMap(q => [q, q + GAP]).filter(q => q < s + AHEAD && q > s - BEHIND); steps.push(...cuts, s - BEHIND); steps.sort((a, b) => b - a);
        const hole = at => way.gaps.some(q => at > q && at < q + GAP), top = light ? "#ffffff" : "#1b2636", under = light ? "#dfe5ee" : "#121a27", rail = at => at < 0.8 || at > 15.4;
        for (let i = 0; i + 1 < steps.length; i++) {
            const a = steps[i], b = steps[i + 1], mid = (a + b) / 2; if (a - b < 1e-6 || hole(mid)) continue; const ma = way.middle(a), mb = way.middle(b), f = fade(mid); g.globalAlpha = f;
            g.fillStyle = Math.floor(mid / 0.5) % 2 ? top : under; g.beginPath(); g.moveTo(X(ma - HALF, a), Y(a)); g.lineTo(X(ma + HALF, a), Y(a)); g.lineTo(X(mb + HALF, b), Y(b) + 0.6); g.lineTo(X(mb - HALF, b), Y(b) + 0.6); g.fill();
            g.strokeStyle = c.cold; g.lineCap = "round"; for (const q of [-HALF, HALF]) { g.lineWidth = Math.max(1, (rail(mid) ? 0.09 : 0.05) * k0 * k(mid)); g.beginPath(); g.moveTo(X(ma + q, a), Y(a, rail(mid) ? 0.12 : 0)); g.lineTo(X(mb + q, b), Y(b, rail(mid) ? 0.12 : 0)); g.stroke(); }
        }
        // The two edges of a gap, bright, with the thickness of the path under the far one.
        for (const q of way.gaps) for (const [at, far] of [[q + GAP, true], [q, false]]) if (at < s + AHEAD && at > s - BEHIND) { const m = way.middle(at); g.globalAlpha = fade(at); if (far) { g.fillStyle = light ? "#b9c4d4" : "#0b111a"; g.fillRect(X(m - HALF, at), Y(at), X(m + HALF, at) - X(m - HALF, at), 0.22 * k0 * k(at)); } g.strokeStyle = c.text; g.lineWidth = Math.max(1.5, 0.07 * k0 * k(at)); g.beginPath(); g.moveTo(X(m - HALF, at), Y(at)); g.lineTo(X(m + HALF, at), Y(at)); g.stroke(); }
        g.globalAlpha = 1;

        // Things on the way, far ones first: the mouths of the dark, the door, the bell, the goal.
        const arch = (at, fill, line, up = 2.5, wide = 1.5) => { const f = fade(at); if (f <= 0 || at < s - 0.35) return false; const l = X(-wide, at), r = X(wide, at), b = Y(at), t = Y(at, up), q = (r - l) / 2; g.globalAlpha = f * Math.min(1, (at - s + 0.35) / 0.3); g.beginPath(); g.moveTo(l, b); g.lineTo(l, t + q * 0.7); g.bezierCurveTo(l, t - q * 0.1, r, t - q * 0.1, r, t + q * 0.7); g.lineTo(r, b); if (fill) { g.fillStyle = fill; g.fill(); } g.strokeStyle = line; g.lineWidth = Math.max(1.5, 0.1 * k0 * k(at)); g.stroke(); return true; };
        const list = [...way.darks.flatMap(([a, b]) => [[a, "in"], [b, "out"]]), [way.door, "door"], [way.stop, "bell"], [way.end, "goal"]].filter(q => q[0] < s + AHEAD).sort((a, b) => b[0] - a[0]);
        for (const [at, kind] of list) {
            const z = k0 * k(at);
            if (kind === "in" && s < at) arch(at, light ? "#1d2836" : "#04070b", c.axis); if (kind === "out" && s < at) arch(at, null, c.text);
            if (kind === "goal" && arch(at, null, c.good, 2.6, 1.6)) { g.fillStyle = c.good; g.font = `600 ${Math.max(9, 0.5 * z)}px ${FONT}`; g.textAlign = "center"; g.fillText("Goal", X(0, at), Y(at, 1.55)); }
            if (kind === "door" && s < at + 0.2 && run.open < TAPS + 1) {
                const f = fade(at), o = run.open / TAPS, t = Y(at, 2.3), b = Y(at), l = X(-HALF, at), r = X(HALF, at), half = (r - l) / 2; g.globalAlpha = f; g.fillStyle = light ? "#8a97aa" : "#2c3a50"; g.strokeStyle = c.axis; g.lineWidth = Math.max(1.5, 0.05 * z);
                for (const [x, side] of [[l, -1], [r, 1]]) { const v = half * (1 - o); g.beginPath(); g.rect(side < 0 ? x : x - v, t, v, b - t); g.fill(); if (v > 1) g.stroke(); }
                g.strokeStyle = c.text; g.lineWidth = Math.max(2, 0.1 * z); g.beginPath(); g.moveTo(l, b); g.lineTo(l, t); g.lineTo(r, t); g.lineTo(r, b); g.stroke();
                for (let i = 0; i < TAPS; i++) { g.beginPath(); g.arc(l + (r - l) * (i + 0.5) / TAPS, t - 0.24 * z, Math.max(1.5, 0.065 * z), 0, 7); g.fillStyle = i < run.open ? c.ember : c.line2; g.fill(); }
            }
            if (kind === "bell" && s < at + 0.4) {
                const f = fade(at), x = X(HALF + 0.55, at), t = Y(at, 2.1), rung = run.rung && !run.rested, r = 0.42 * z; g.globalAlpha = f; g.strokeStyle = c.axis; g.lineWidth = Math.max(1.5, 0.07 * z); g.beginPath(); g.moveTo(x, Y(at)); g.lineTo(x, t); g.moveTo(X(-HALF, at), Y(at)); g.lineTo(X(HALF, at), Y(at)); g.stroke();
                if (rung && !calm()) { const q = (now / 900) % 1; g.globalAlpha = f * (1 - q) * 0.7; g.strokeStyle = c.ember; g.beginPath(); g.arc(x, t, r * (1 + q), 0, 7); g.stroke(); g.globalAlpha = f; }
                g.fillStyle = rung ? c.ember : light ? "#aab4c3" : "#2c3a50"; g.beginPath(); g.arc(x, t, r, 0, 7); g.fill(); g.fillStyle = rung ? (light ? "#fff" : "#160a03") : c.text; for (const d of [-0.62, 0.22]) g.fillRect(x + d * r * 0.72, t - r * 0.48, r * 0.29, r * 0.96);
            }
        }
        g.globalAlpha = 1;

        // The dark: all but a small ring around the light, or a wide one while the lantern is up.
        const lx = X(run.x, s), up = run.up * 1.35, ly = Y(s, 0.36 + up), sunk = run.sink > 0 ? 1 - run.sink / 0.8 : 0, R = 0.34 * k0;
        if (this.dim > 0.02) { const r = k0 * (1 + 2.9 * this.warm), q = g.createRadialGradient(lx, ly, r * 0.2, lx, ly, r), a = this.dim * (0.95 - 0.12 * this.warm); q.addColorStop(0, "rgba(4, 7, 11, 0)"); q.addColorStop(1, `rgba(4, 7, 11, ${a})`); g.fillStyle = q; g.fillRect(0, 0, w, h); }

        // The light, its shadow, its trail and its lantern.
        const off = run.off, tone = off ? c.text3 : c.ember; this.trail.push([run.x, s, up]); if (this.trail.length > 14) this.trail.shift();
        if (!calm() && !sunk) this.trail.forEach(([x, at, u], i) => { if (s - at < BEHIND) { g.globalAlpha = i / 14 * 0.32; g.fillStyle = tone; g.beginPath(); g.arc(X(x, at), Y(at, 0.36 + u), R * (0.35 + i / 24), 0, 7); g.fill(); } });
        g.globalAlpha = 0.35 * (1 - run.up * 0.6) * (sunk ? 0 : 1); g.fillStyle = "#000"; g.beginPath(); g.ellipse(lx, Y(s) + 2, R * (1.05 - run.up * 0.3), R * 0.3, 0, 0, 7); g.fill(); g.globalAlpha = 1;
        const y = ly + sunk * k0 * 1.1, r = R * (1 - sunk * 0.6), halo = r * (off ? 1.9 : 3.3), q = g.createRadialGradient(lx, y, r * 0.5, lx, y, halo); q.addColorStop(0, alpha(tone, 0.5)); q.addColorStop(1, alpha(tone, 0)); g.fillStyle = q; g.beginPath(); g.arc(lx, y, halo, 0, 7); g.fill();
        const b = g.createRadialGradient(lx - r * 0.3, y - r * 0.35, r * 0.1, lx, y, r); b.addColorStop(0, off ? "#ffffff" : "#ffe9d8"); b.addColorStop(0.45, off ? "#c6cfdb" : "#ff9a63"); b.addColorStop(1, tone); g.fillStyle = b; g.beginPath(); g.arc(lx, y, r, 0, 7); g.fill();
        if (!sunk && (this.warm > 0.02 || this.dim > 0.02)) { const n = this.warm, p = r * 0.62, ty = y - r * (0.9 + 1.25 * n); g.globalAlpha = Math.max(this.dim * 0.75, n); if (n > 0.05) { const f = g.createRadialGradient(lx, ty, p * 0.3, lx, ty, p * 4); f.addColorStop(0, `rgba(255, 214, 150, ${0.75 * n})`); f.addColorStop(1, "rgba(255, 214, 150, 0)"); g.fillStyle = f; g.beginPath(); g.arc(lx, ty, p * 4, 0, 7); g.fill(); } lamp(g, lx, ty, p, n, light && this.dim < 0.5 ? c.text : "#eef2f7"); g.globalAlpha = 1; }

        // How far along: six pieces, one for each part.
        const pad = 18, gap = 5, all = w - 2 * pad - 5 * gap, yb = h - 15; let x = pad; way.parts.forEach(p => { const l = all * (p.to - p.from) / way.end, f = Math.max(0, Math.min(1, (s - p.from) / (p.to - p.from))); g.fillStyle = c.line2; g.fillRect(x, yb, l, 5); if (f) { g.fillStyle = c.ember; g.fillRect(x, yb, l * f, 5); } x += l + gap; });
    }
}

/* A small lantern: a glass with a cap, a foot and a handle. n: 0 is off, 1 is on. */
function lamp(g, x, y, p, n, line) { g.strokeStyle = line; g.lineWidth = Math.max(1.2, p * 0.17); g.fillStyle = n > 0.5 ? "#ffd996" : "rgba(130, 145, 165, .35)"; g.beginPath(); g.rect(x - p * 0.5, y - p * 0.55, p, p * 1.15); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x - p * 0.72, y - p * 0.6); g.lineTo(x + p * 0.72, y - p * 0.6); g.moveTo(x - p * 0.72, y + p * 0.64); g.lineTo(x + p * 0.72, y + p * 0.64); g.stroke(); g.beginPath(); g.arc(x, y - p * 0.68, p * 0.42, Math.PI, 0); g.stroke(); }

/* ---- the pictures on the six tiles, and their small signs for the controller ---- */
const SVG = "http://www.w3.org/2000/svg", DOT = '<circle class="ax-halo" r="17"/><circle class="ax-dot" r="8.5"/>', LAMP = '<g class="ax-lamp"><circle class="ax-shine" r="21"/><path class="ax-glass" d="M-6 -7h12v14h-12z"/><path class="ax-line" d="M-9 -8h18M-9 8h18M-5 -8a5 5 0 0 1 10 0"/></g>';
const PICS = {
    steer: `<path class="ax-path" d="M34 72C34 46 62 48 62 26S50 8 52 0h22c-2 10 14 12 14 28S62 50 62 72z"/><g class="ax-move" transform="translate(60 44)">${DOT}</g>`,
    jump: `<path class="ax-path" d="M4 56h38v8H4zM76 56h40v8H76z"/><g class="ax-move" transform="translate(30 45)">${DOT}</g>`,
    lantern: `<path class="ax-path" d="M4 56h112v8H4z"/><g transform="translate(52 45)">${DOT}</g><g class="ax-lift" transform="translate(76 42)">${LAMP}</g>`,
    tap: '<path class="ax-frame" d="M36 66V16h48v50"/><path class="ax-leaf ax-l" d="M38 18h22v48H38z"/><path class="ax-leaf ax-r" d="M60 18h22v48H60z"/><g class="ax-notches"></g>',
    both: `<path class="ax-path" d="M4 56h38v8H4zM76 56h40v8H76z"/><g class="ax-move" transform="translate(30 45)">${DOT}<g class="ax-lift" transform="translate(0 -20)">${LAMP}</g></g>`,
    pause: '<circle class="ax-round" cx="60" cy="38" r="25"/><path class="ax-bars" d="M50 26h7v24h-7zM63 26h7v24h-7z"/>',
};
export const SIGNS = { steer: "M2 8l4-4v3h4V4l4 4-4 4V9H6v3z", jump: "M8 2l5 5h-3v6H6V7H3z", lantern: "M5 5h6v7H5zM4 13h8v1H4zM4 3h8v1.4H4zM6.4 1.4h3.2v1H6.4z", tap: "M2 3h2.6v10H2zM6.7 3h2.6v10H6.7zM11.4 3H14v10h-2.6z", both: "M5 2l4 4H6.6v7H3.4V6H1zM11 7h4v5h-4zM10.4 5h5.2v1.2h-5.2z", pause: "M4 3h3v10H4zM9 3h3v10H9z" };

export function picture(kind, root) {
    const v = document.createElementNS(SVG, "svg"); v.setAttribute("viewBox", "0 0 120 72"); v.setAttribute("aria-hidden", "true"); v.innerHTML = PICS[kind]; root.append(v); const q = s => v.querySelector(s), move = q(".ax-move"), lift = q(".ax-lift"), l = q(".ax-l"), r = q(".ax-r"), dots = q(".ax-notches"); let old = "";
    if (dots) dots.innerHTML = Array.from({ length: TAPS }, (_, i) => `<circle cx="${38.2 + i * 4}" cy="9" r="1.5"/>`).join("");
    return ({ axis = 0, hop = 0, lit = false, open = 0, pause = false }) => {
        const key = [axis.toFixed(2), hop.toFixed(2), lit, open, pause].join(); if (key === old) return; old = key;
        if (kind === "steer") move.setAttribute("transform", `translate(${60 + axis * 40} 44)`); if (kind === "jump" || kind === "both") move.setAttribute("transform", `translate(${30 + hop * 58} ${45 - Math.sin(Math.PI * hop) * (kind === "both" ? 16 : 30)})`);
        if (kind === "lantern") lift.setAttribute("transform", `translate(76 ${lit ? 22 : 45})`); if (kind === "lantern" || kind === "both") v.classList.toggle("ax-on", lit); if (kind === "pause") v.classList.toggle("ax-on", pause);
        if (dots) { const w = 22 * (1 - open / TAPS); l.setAttribute("d", `M38 18h${w}v48H38z`); r.setAttribute("d", `M${82 - w} 18h${w}v48h${-w}z`); [...dots.children].forEach((d, i) => d.classList.toggle("on", i < open)); }
    };
}
