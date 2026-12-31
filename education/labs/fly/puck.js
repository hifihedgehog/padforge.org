/* The puck with six axes, put together from pictures of an exact model: its base, the shade of its cap, the cap at rest or tilted.
   A real cap goes 1.5 mm and 4 degrees. In a picture this small nobody would see that, so here it goes about five times as far and leans about three and a half times as much. */

import PLACE from "./place.js";
import { calm } from "../lib/look.js";

const { sin, cos, PI, min, max, abs, exp, hypot, atan2 } = Math, clamp = (v, a, b) => max(a, min(b, v));
const sheet = new Image(), waiting = new Set(); let here = false;
sheet.addEventListener("load", () => { here = true; for (const f of waiting) f(); waiting.clear(); }); sheet.src = new URL("puck.webp", import.meta.url).href;

/* Where the picture stands on a canvas of w by h: how large a pixel of it is, and its corner. */
function frame(v, w, h) { const k = min(w / v.w, h / v.h); return { k, x: (w - v.w * k) / 2, y: (h - v.h * k) / 2 }; }
/* The middle and the radii of the cap on that canvas. */
export function capOn(w, h, top = false) { const v = PLACE[top ? "top" : "side"], { k, x, y } = frame(v, w, h), [cx, cy, rx, ry] = v.cap; return { x: x + cx * k, y: y + cy * k, rx: rx * k, ry: ry * k }; }

/* A round cap that turns looks the same all the time, so an arrow on the base goes around it. turn: -1 to 1, plus is to the right. */
function arrow(g, [x, y, ax, ay, bx, by], turn, color) {
    const at = t => [x + ax * cos(t) + bx * sin(t), y + ay * cos(t) + by * sin(t)], d = turn > 0 ? -1 : 1, near = atan2(by, ay), from = near - d * 1.75, to = from + d * (1.2 + 2.3 * abs(turn)), n = 40;
    const line = (t0, t1) => { g.beginPath(); for (let i = 0; i <= n; i++) g.lineTo(...at(t0 + (t1 - t0) * i / n)); g.stroke(); }, p = at(to), q = at(to - d * 0.3), l = hypot(p[0] - q[0], p[1] - q[1]), ux = (p[0] - q[0]) / l, uy = (p[1] - q[1]) / l;
    g.strokeStyle = g.fillStyle = color; g.lineWidth = 9; g.lineCap = "round"; g.lineJoin = "round"; line(from, to - d * 0.2);
    g.lineWidth = 3; g.beginPath(); g.moveTo(p[0] + ux * 6, p[1] + uy * 6); g.lineTo(p[0] - ux * 22 - uy * 16, p[1] - uy * 22 + ux * 16); g.lineTo(p[0] - ux * 22 + uy * 16, p[1] - uy * 22 - ux * 16); g.closePath(); g.fill(); g.stroke();
}

/* From here on only that shows which is above the edge where the cap sinks into the base. x, y: how far the cap has slid. A tilted cap sinks beside its place, and its sides lean. */
function above(g, v, x, y, pitch, roll) {
    const [far, high, more] = v.lean, lean = i => far * (roll * v.side[i] - pitch * v.ahead[i]), ux = lean(0), uy = v.rise[1] + lean(1), big = 1 + (more - 1) * abs(pitch + roll);      // ux, uy: where the cap's axis goes in one step up
    const cx = v.sink[0] + x - high * ux, cy = v.sink[1] + y - high * lean(1), rx = v.sink[2] * big, ry = v.sink[3] * big, t = atan2(ry * ux, -rx * uy);      // t: where a side meets the edge
    g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, t, PI + t); for (const s of [-1, 1]) g.lineTo(cx + s * (rx * cos(t) + 10) + 11 * ux, cy + s * ry * sin(t) + 11 * uy); g.clip();
}

/* One puck on the page. top: seen more from above. The function that comes back draws it, u: the six ways, -1 to 1. The cap glides there as on its
   springs, and jumps there when motion is switched off. again: asks for the next frame. */
export function newPuck(top = false) {
    const v = PLACE[top ? "top" : "side"], now = { side: 0, rise: 0, ahead: 0, pitch: 0, yaw: 0, roll: 0 }; let before = 0;
    return (g, w, h, c, u, again) => {
        const time = performance.now(), step = calm() ? 1 : 1 - exp(-min(34, time - before) / 45); let moves = false; before = time;
        for (const id in now) { const to = clamp(u[id] || 0, -1, 1), d = to - now[id]; if (abs(d) * (1 - step) < 0.02) now[id] = to; else { now[id] += d * step; moves = true; } } if (moves) again();
        const tilt = [now.pitch, now.roll], i = abs(now.roll) > abs(now.pitch) ? 1 : 0, off = p => abs(p[i] - tilt[i]) + abs(p[1 - i]), [pitch, roll, ...cap] = v.poses.reduce((a, b) => off(b) < off(a) ? b : a);     // the picture that is nearest to the stronger tilt
        const [sx, sy] = [0, 1].map(i => now.side * v.side[i] + now.ahead * v.ahead[i]), dx = sx + now.rise * v.rise[0], dy = sy + now.rise * v.rise[1], up = max(now.rise, abs(now.pitch), abs(now.roll)), { k, x, y } = frame(v, w, h);
        const piece = ([px, py, pw, ph, ox = 0, oy = 0], mx = 0, my = 0) => g.drawImage(sheet, px, py, pw, ph, ox + mx, oy + my, pw, ph), disc = ([mx, my, rx, ry], color, size = 1) => { g.fillStyle = color; g.beginPath(); g.ellipse(mx, my, rx * size, ry * size, 0, 0, 2 * PI); g.fill(); };
        g.save(); g.translate(x, y); g.scale(k, k); g.imageSmoothingQuality = "high";
        if (here) { piece(v.base); g.globalCompositeOperation = "source-atop"; for (const [q, much] of [[v.shade, 1 - up], [v.raised, up]]) if (much > 0) { g.globalAlpha = much; piece(q, sx, sy); } g.globalAlpha = 1; g.globalCompositeOperation = "source-over"; } else disc(v.sink, c.line2, 1.5);
        if (now.yaw) arrow(g, v.ring, now.yaw, c.ember); above(g, v, sx, sy, pitch, roll);
        if (here) piece(cap, dx, dy); else disc([v.cap[0] + dx, v.cap[1] + dy, v.cap[2], v.cap[3]], c.text3); g.restore();      // until the file is here, two plain discs do the same
        return { ...now, dx: dx * k, dy: dy * k, pose: [pitch, roll], here };
    };
}
/* Draws a puck once more when its file has come. */
export const onPuck = ask => { if (!here) waiting.add(ask); };
