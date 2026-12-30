/* The drawings: the stick with its track and the chip, the small stick beside the player, and the player. */

import { calm, colors, sharpCanvas } from "../lib/look.js";
import * as M from "./model.js";

const NS = "http://www.w3.org/2000/svg";
const svg = (n, a, p, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; if (p) p.append(e); return e; };
const ohms = v => `${Math.round(v).toLocaleString("en-US")} \u03a9`;

/* A pointer that moves the stick: go(x, y) in the drawing's own units while it is down, drop() when it lets go. */
function drag(root, node, go, drop) {
    let id = null; const at = e => { const m = root.getScreenCTM().inverse(), p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m); go(p.x, p.y); };
    node.addEventListener("pointerdown", e => { e.preventDefault(); id = e.pointerId; node.setPointerCapture(id); at(e); }); node.addEventListener("pointermove", e => { if (e.pointerId === id) at(e); });
    const up = e => { if (e.pointerId === id) { id = null; drop(); } }; node.addEventListener("pointerup", up); node.addEventListener("pointercancel", up); node.addEventListener("contextmenu", e => e.preventDefault());
}

/* The track is an arc of 104 degrees, and the stick is its needle. go(share) hears a hand that moves it. */
export function gauge(root, slim, go, drop) {
    root.replaceChildren(); const G = slim ? { w: 372, h: 316, x: 186, y: 222, r: 126, wide: 18, cap: 168, box: [92, 256, 188, 50], out: 24 } : { w: 680, h: 456, x: 340, y: 352, r: 212, wide: 26, cap: 288, box: [226, 394, 228, 56], out: 34 };
    const SPAN = 104 * Math.PI / 180, turn = s => (s - 0.5) * SPAN, P = (s, r) => [G.x + r * Math.sin(turn(s)), G.y - r * Math.cos(turn(s))], n = v => v.toFixed(1), arc = (a, b, r = G.r) => `M${P(a, r).map(n)}A${r} ${r} 0 0 1 ${P(b, r).map(n)}`;
    const s = svg("svg", { viewBox: `0 0 ${G.w} ${G.h}`, role: "img", "aria-label": "The stick over its track" }, root), text = (x, y, t, c = "", size = slim ? 14 : 17, anchor = "middle") => svg("text", { x, y, "text-anchor": anchor, "font-size": size, class: c, "dominant-baseline": "middle" }, s, t);
    const [lx, ly] = P(0, G.r), [rx, ry] = P(1, G.r), low = G.y + (slim ? 8 : 18), [bx, by, bw, bh] = G.box, aside = slim ? 18 : 0;       // on a phone the two labels stand beside the box and not under it
    // The wires: the left end leads to ground, the right end to 3.3 volts, and the contact through the stick's foot to the chip.
    svg("path", { d: `M${n(lx)} ${n(ly)}V${low}M${n(rx)} ${n(ry)}V${low}`, class: "wire" }, s); svg("path", { d: `M${G.x} ${G.y}V${by}`, class: "wire hot" }, s);
    svg("path", { d: `M${n(lx - 17)} ${low}h34M${n(lx - 11)} ${low + 6}h22M${n(lx - 5)} ${low + 12}h10`, class: "wire" }, s); text(lx - aside, low + (slim ? 30 : 34), "0 V", "strong"); svg("circle", { cx: rx, cy: low, r: slim ? 5 : 6, class: "post" }, s); text(rx + aside, low + (slim ? 30 : 34), "3.3 V", "strong");
    svg("path", { d: arc(0, 1), class: "track", "stroke-width": G.wide }, s); const blue = svg("path", { class: "part", "stroke-width": G.wide }, s), never = [0, 1].map(() => svg("path", { class: "never", "stroke-width": G.wide }, s));
    const left = text(0, 0, "", "cold"), right = text(0, 0, "", "soft");
    svg("rect", { x: bx, y: by, width: bw, height: bh, rx: 13, class: "chip" }, s); text(bx + 16, by + bh / 2 + 1, "The chip counts", "", slim ? 14.5 : 17, "start"); const number = text(bx + bw - 16, by + bh / 2 + 1, "", "digit", slim ? 25 : 30, "end");
    // The stick with its cap. All of it can be taken hold of.
    const arm = svg("g", { class: "arm" }, s); svg("path", { d: `M${G.x} ${G.y}V${G.y - G.cap}`, class: "grab", "stroke-width": slim ? 74 : 112 }, arm); svg("path", { d: `M${G.x} ${G.y}V${G.y - G.cap}`, class: "rod", "stroke-width": slim ? 7 : 10 }, arm);
    const w = slim ? 74 : 112, h = slim ? 20 : 28, top = G.y - G.cap - h / 2; svg("rect", { x: G.x - w / 2, y: top, width: w, height: h, rx: h / 2, class: "cap" }, arm); svg("rect", { x: G.x - w / 2 + 12, y: top + 5, width: w - 24, height: 4, rx: 2, class: "shine" }, arm); svg("circle", { cx: G.x, cy: G.y - G.r, r: slim ? 10 : 14, class: "contact" }, arm); svg("circle", { cx: G.x, cy: G.y, r: slim ? 9 : 13, class: "foot" }, arm);
    const tag = text(0, 0, "", "tag", slim ? 19 : 25);
    drag(s, arm, (x, y) => go(Math.atan2(x - G.x, Math.max(1, G.y - y)) / SPAN + 0.5), drop);
    const side = (node, at, share) => { const [x, y] = P(at, G.r + G.out); node.setAttribute("x", n(x)); node.setAttribute("y", n(y)); node.setAttribute("text-anchor", at < 0.4 ? "end" : at > 0.6 ? "start" : "middle"); node.textContent = ohms(M.OHMS * share); };
    return { set(share, seen) {
        blue.setAttribute("d", arc(0, share)); arm.setAttribute("transform", `rotate(${(turn(share) * 180 / Math.PI).toFixed(3)} ${G.x} ${G.y})`); side(left, share / 2, share); side(right, (1 + share) / 2, 1 - share);
        const [x, y] = P(share, G.r - (slim ? 38 : 58)), over = share > 0.5; tag.setAttribute("x", n(x + (over ? -1 : 1) * (slim ? 13 : 20))); tag.setAttribute("y", n(y)); tag.setAttribute("text-anchor", over ? "end" : "start"); tag.textContent = `${M.two(share)} V`; number.textContent = M.count(share).toLocaleString("en-US");
        never[0].setAttribute("d", seen[0] ? arc(0, seen[0]) : ""); never[1].setAttribute("d", seen[1] ? arc(seen[1], 1) : "");
        s.setAttribute("aria-label", `The part of the track to the left of the contact has ${Math.round(M.OHMS * share)} of 10,000 ohms. The voltage is ${M.two(share)} volts, and the chip counts ${M.count(share)}.`);
    } };
}

/* A small stick from its side. go(lean) hears a hand. */
export function thumb(root, go, drop) {
    const s = svg("svg", { viewBox: "0 0 120 104", class: "thumb", "aria-hidden": "true" }, root), arm = svg("g", { class: "arm" }, s); svg("path", { d: "M60 84V26", class: "grab", "stroke-width": 78 }, arm); svg("path", { d: "M60 84V26", class: "rod", "stroke-width": 8 }, arm); svg("rect", { x: 26, y: 12, width: 68, height: 19, rx: 9.5, class: "cap" }, arm); svg("rect", { x: 36, y: 16, width: 48, height: 3, rx: 1.5, class: "shine" }, arm); svg("path", { d: "M20 98a40 34 0 0 1 80 0z", class: "base" }, s);
    drag(s, s, x => go(Math.max(-1, Math.min(1, (x - 60) / 34))), drop); return { set(lean) { arm.setAttribute("transform", `rotate(${(lean * 27).toFixed(2)} 60 84)`); } };
}

/* The player: a light that runs as fast as the position says, out at one side and in at the other. In calm pages it stands and
   an arrow shows its speed. */
export function player(root) {
    const node = document.createElement("div"); node.className = "lane"; node.setAttribute("role", "img"); root.append(node); let v = 0, x = 0.5, last = performance.now(), run = 0;
    const ask = sharpCanvas(node, (g, w, h) => {
        const c = colors(), y = Math.round(h * 0.6), r = 13, X = (((x % 1) + 1) % 1) * (w + 2 * r) - r; g.lineWidth = 2; g.strokeStyle = c.axis; g.beginPath(); g.moveTo(0, y + r + 6.5); g.lineTo(w, y + r + 6.5); g.stroke(); g.lineWidth = 1.5; g.strokeStyle = c.line2; for (let i = 0.5; i < 12; i++) { const q = i / 12 * w; g.beginPath(); g.moveTo(q, y + r + 8); g.lineTo(q, y + r + 14); g.stroke(); }
        const long = Math.abs(v) * Math.min(150, w * 0.3), way = Math.sign(v); if (long > 1) { const t = g.createLinearGradient(X, 0, X - way * long, 0); t.addColorStop(0, c.ember); t.addColorStop(1, "transparent"); g.globalAlpha = 0.5; g.strokeStyle = t; g.lineWidth = 2 * r - 6; g.lineCap = "round"; g.beginPath(); g.moveTo(X, y); g.lineTo(X - way * long, y); g.stroke(); g.globalAlpha = 1; }
        g.fillStyle = c.ember; g.beginPath(); g.arc(X, y, r, 0, 7); g.fill();
        if (calm() && long > 1) { const e = X + way * (r + 12 + long * 0.6); g.strokeStyle = g.fillStyle = c.text; g.lineWidth = 3; g.beginPath(); g.moveTo(X + way * (r + 6), y); g.lineTo(e, y); g.stroke(); g.beginPath(); g.moveTo(e + way * 9, y); g.lineTo(e - way * 2, y - 7); g.lineTo(e - way * 2, y + 7); g.fill(); }
    });
    const tick = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (!calm() && v) { x = (x + v * dt * 0.42) % 1; ask(); } run = requestAnimationFrame(tick); }; run = requestAnimationFrame(tick);
    return { set(p) { if (p === v) return; v = p; node.setAttribute("aria-label", v ? `The player runs to the ${v > 0 ? "right" : "left"} at ${Math.abs(v).toFixed(2)} of full speed.` : "The player stands still."); ask(); }, stop() { cancelAnimationFrame(run); } };
}
