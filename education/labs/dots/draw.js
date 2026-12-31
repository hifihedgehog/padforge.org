/* The drawings of the two dots lab. Each fills a canvas of its own: g is the canvas, w and h its size, c the colors of the
   look, s what there is to show. The camera's picture and the TV stay dark in both looks, because that is what they are. */

import { colors } from "../lib/look.js";
import { fmt } from "../lib/say.js";
import { DEPTH, HALF, WIDE, HIGH, BAR, LIGHTS, PHOTO, sees, middle, gap, across, up, twist } from "./model.js";

const RAD = Math.PI / 180, STEEP = HIGH / 2 / DEPTH, FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
const NIGHT = "#04070c", INK = "#eef2f7", SOFT = "#a9b4c4", FAINT = "#1c2738", EDGE = "#46566f", GLOW = "#ff6b2c", ICE = "#7cc7ea", SHELL = "#f5f7fa";
const sign = v => fmt(v, 0);

const path = (g, p) => { g.beginPath(); p.forEach(([x, y], i) => g[i ? "lineTo" : "moveTo"](x, y)); };
const line = (g, ...p) => { path(g, p); g.stroke(); };
const box = (g, x, y, w, h, r, fill) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.fillStyle = fill; g.fill(); };
const ball = (g, x, y, r, fill) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = fill; g.fill(); };
const pen = (g, color, wide = 1.5, dash = []) => { g.strokeStyle = color; g.lineWidth = wide; g.setLineDash(dash); };
const write = (g, t, x, y, color, size = 13, align = "center", weight = 600) => { g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = "middle"; g.fillStyle = color; g.fillText(t, x, y); };
const glow = (g, x, y, r, k = 1) => { const q = g.createRadialGradient(x, y, 0, x, y, r * 4); q.addColorStop(0, `rgba(255, 107, 44, ${0.62 * k})`); q.addColorStop(1, "rgba(255, 107, 44, 0)"); g.fillStyle = q; g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8); ball(g, x, y, r, GLOW); ball(g, x, y, r * 0.45, "#ffe2d2"); };
const arrow = (g, [x0, y0], [x1, y1], size = 9) => { const a = Math.atan2(y1 - y0, x1 - x0), b = q => [x1 - size * Math.cos(a + q), y1 - size * Math.sin(a + q)]; line(g, [x0, y0], [x1 - size * 0.7 * Math.cos(a), y1 - size * 0.7 * Math.sin(a)]); g.setLineDash([]); path(g, [[x1, y1], b(0.45), b(-0.45)]); g.fillStyle = g.strokeStyle; g.fill(); };

/* The remote with its front end at 0, 0 and its body running down the page. side: seen from the side. */
function remote(g, c, L, side) {
    const W = L * (side ? 0.21 : 0.25); g.save(); g.shadowColor = "rgba(0, 0, 0, .35)"; g.shadowBlur = 7; g.shadowOffsetY = 2; box(g, -W / 2, 0, W, L, W * 0.24, SHELL); g.restore();
    pen(g, c.axis, 1); g.beginPath(); g.roundRect(-W / 2, 0, W, L, W * 0.24); g.stroke(); box(g, -W * 0.36, -0.5, W * 0.72, Math.max(2.5, L * 0.07), 1, "#131a26");
    if (side) { box(g, W * 0.3, L * 0.2, W * 0.34, L * 0.17, W * 0.12, "#c9d0da"); return; }
    g.fillStyle = "#8693a6"; const t = W * 0.13; g.fillRect(-W * 0.3, L * 0.2 - t / 2, W * 0.6, t); g.fillRect(-t / 2, L * 0.2 - W * 0.3, t, W * 0.6); ball(g, 0, L * 0.37, W * 0.2, "#c9d0da"); for (const x of [-0.27, 0, 0.27]) ball(g, x * W, L * 0.54, W * 0.08, "#8693a6"); for (const y of [0.78, 0.88]) ball(g, 0, y * L, W * 0.12, "#c9d0da");
}

function lamp(g, c, x, y, on, side) { pen(g, c.text3, 2); line(g, [x, y - 9], [x, y - 2]); if (on) glow(g, x, y + 2, 4.5); else { ball(g, x, y + 2, 4.5, c.field); pen(g, c.text3, 1.5); g.beginPath(); g.arc(x, y + 2, 4.5, 0, 7); g.stroke(); } if (!side) write(g, "Lamp", x, y - 22, c.text2, 12.5); }

/* A room that somebody has to work out. */
function curtain(g, w, h, c, words) { g.save(); g.beginPath(); g.roundRect(0, 0, w, h, 14); g.clip(); g.fillStyle = c.line; g.fillRect(0, 0, w, h); pen(g, c.line2, 9); g.globalAlpha = 0.45; for (let x = -h; x < w; x += 26) line(g, [x, h], [x + h, 0]); g.restore(); write(g, "?", w / 2, h / 2 - 12, c.text, Math.min(110, h * 0.42), "center", 700); if (h > 150) write(g, words, w / 2, h / 2 + Math.min(70, h * 0.27), c.text2, 14); }

/* ---- the room ---- */

const above = (w, h) => { const k = Math.min((h - 66) / 5.15, w / 3.3); return { k, X: m => w / 2 + m * k, Z: z => 34 + z * k }; };
export function roomAbove(g, w, h, c, s) {
    if (s.hidden) return curtain(g, w, h, c, "The room is hidden.");
    const p = s.pose, { k, X, Z } = above(w, h), px = X(p.x), pz = Z(p.d), hit = a => X(p.x + p.d * Math.tan((p.yaw + a) * RAD)), T = Z(0);
    for (let m = 1; m <= 5; m++) { pen(g, c.line, 1); line(g, [36, Math.round(Z(m)) + 0.5], [w, Math.round(Z(m)) + 0.5]); write(g, m + " m", 2, Z(m), c.text3, 12.5, "left"); }
    path(g, [[px, pz], [hit(-HALF), T], [hit(HALF), T]]); g.globalAlpha = 0.16; g.fillStyle = c.cold; g.fill(); g.globalAlpha = 0.7; pen(g, c.cold, 1.25); line(g, [hit(-HALF), T], [px, pz], [hit(HALF), T]); g.globalAlpha = 1;
    box(g, X(-0.44), T - 17, 0.88 * k, 9, 3, "#3a475c"); box(g, X(-0.13), T - 8, 0.26 * k, 7, 2.5, "#131a26"); pen(g, c.cold, 4); line(g, [hit(-HALF), T], [hit(HALF), T]);
    if (s.wall) write(g, `The camera sees ${fmt(sees(p.d), 2)} m of the wall.`, w / 2, 8, c.coldText, 13);
    if (s.aim) { pen(g, c.text3, 1.5, [5, 5]); line(g, [px, pz], [hit(0), T]); g.setLineDash([]); }
    for (const n of s.lights) { const [x, , z] = LIGHTS[n]; if (n !== "lamp" && s.seen.includes(n)) { pen(g, c.ember, 1.5); line(g, [X(x), Z(z)], [px, pz]); } }
    for (const n of ["left", "right"]) { const x = X(LIGHTS[n][0]); if (s.lights.includes(n)) glow(g, x, T - 2, 4); else { ball(g, x, T - 2, 4, "#131a26"); pen(g, c.text3, 1.5); g.beginPath(); g.arc(x, T - 2, 4, 0, 7); g.stroke(); } }
    if (s.lamp) { if (s.lights.includes("lamp") && s.seen.includes("lamp")) { pen(g, c.ember, 1.5, [3, 4]); line(g, [X(LIGHTS.lamp[0]), T], [px, pz]); g.setLineDash([]); } lamp(g, c, X(LIGHTS.lamp[0]), T - 1, s.lights.includes("lamp")); }
    if (s.far) { const x = Math.min(w - 26, X(Math.max(p.x + 0.5, sees(p.d) / 2 + 0.16))); pen(g, c.cold, 2); line(g, [x, T + 5], [x, pz]); line(g, [x - 6, T + 5], [x + 6, T + 5]); line(g, [x - 6, pz], [x + 6, pz]); const t = fmt(p.d, 2) + " m", y = (T + pz) / 2; g.font = `600 14px ${FONT}`; const q = g.measureText(t).width; box(g, x - q / 2 - 5, y - 11, q + 10, 22, 6, c.field); write(g, t, x, y, c.coldText, 14); }
    g.save(); g.translate(px, pz); g.rotate(p.yaw * RAD); if (s.hot) { g.beginPath(); g.roundRect(-15, -7, 30, 60, 13); g.globalAlpha = 0.9; pen(g, c.cold, 2.5); g.stroke(); g.globalAlpha = 1; } remote(g, c, 46); g.restore();
}
/* What a finger on this drawing means: take the remote, or show it where to point. */
export function onRoomAbove(x, y, w, h, pose) { const { k, X, Z } = above(w, h); return { near: Math.hypot(x - X(pose.x), y - Z(pose.d) - 22) < 36, x: (x - w / 2) / k, d: (y - 34) / k, yaw: Math.atan2(x - X(pose.x), Math.max(4, Z(pose.d) - y)) / RAD }; }

const beside = (w, h) => { const k = Math.min((w - 60) / 5.05, (h - 14) / 1.95), L = 28, low = h - 8 - (h - 14 - 1.95 * k) * 0.4; return { k, low, X: z => L + z * k, Y: y => low - (y + 1) * k }; };
export function roomSide(g, w, h, c, s) {
    const p = s.pose, { k, X, Y } = beside(w, h), px = X(p.d), py = Y(p.y), hit = a => Y(p.y + p.d * Math.tan(p.pitch * RAD + a)), T = X(0), v = Math.atan(STEEP);
    pen(g, c.axis, 1.5); line(g, [2, Y(-1)], [w - 2, Y(-1)]); for (let m = 1; m <= 5; m++) { line(g, [X(m), Y(-1)], [X(m), Y(-1) - 6]); if (k > 40) write(g, m + " m", X(m), Y(-1) - 14, c.text3, 12); }
    path(g, [[px, py], [T, hit(-v)], [T, hit(v)]]); g.globalAlpha = 0.16; g.fillStyle = c.cold; g.fill(); g.globalAlpha = 0.7; pen(g, c.cold, 1.25); line(g, [T, hit(-v)], [px, py], [T, hit(v)]); g.globalAlpha = 1;
    box(g, T - 20, Y(-0.76), 18, Y(-1) - Y(-0.76), 2, c.line2); box(g, T - 14, Y(-0.05), 8, Y(-0.76) - Y(-0.05), 2, "#3a475c"); box(g, T - 14, Y(0) - 3.5, 13, 7, 2, "#131a26"); pen(g, c.cold, 4); line(g, [T, hit(-v)], [T, hit(v)]);
    if (s.aim) { pen(g, c.text3, 1.5, [5, 5]); line(g, [px, py], [T, hit(0)]); g.setLineDash([]); }
    if (s.seen.includes("left") || s.seen.includes("right")) { pen(g, c.ember, 1.5); line(g, [T, Y(0)], [px, py]); } glow(g, T - 1, Y(0), 4);
    g.save(); g.translate(px, py); g.rotate(-90 * RAD + p.pitch * RAD); if (s.hot) { g.beginPath(); g.roundRect(-14, -7, 28, 60, 13); pen(g, c.cold, 2.5); g.stroke(); } g.scale(-1, 1); remote(g, c, Math.min(46, w * 0.13), true); g.restore();
}
export function onRoomSide(x, y, w, h, pose) { const { k, low, X, Y } = beside(w, h); return { near: Math.hypot(x - X(pose.d) - 22, y - Y(pose.y)) < 36, d: (x - X(0)) / k, y: (low - y) / k - 1, pitch: Math.atan2(Y(pose.y) - y, Math.max(4, X(pose.d) - x)) / RAD }; }

/* ---- the remote from behind, on a protractor ---- */

export function fromBehind(g, w, h, c, s) {
    if (s.hidden) return curtain(g, w, h, c, "The remote is hidden.");
    const R = Math.min(w / 2 - 30, h / 2 - 24), x = w / 2, y = h / 2, at = (a, r) => [x + r * Math.sin(a * RAD), y - r * Math.cos(a * RAD)];
    for (let a = -180; a < 180; a += 10) { pen(g, a % 30 ? c.line2 : c.axis, a % 30 ? 1.25 : 1.75); line(g, at(a, R), at(a, R - (a % 30 ? 7 : 12))); if (a % 30 === 0 && Math.abs(a) <= 90) write(g, Math.abs(a) + "\u00b0", ...at(a, R + 15), c.text2, 13); }
    pen(g, c.text3, 1.5, [5, 5]); line(g, [x, y], at(0, R - 14)); g.setLineDash([]);
    if (Math.abs(s.roll) > 0.5) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, R * 0.86, -Math.PI / 2, -Math.PI / 2 + s.roll * RAD, s.roll < 0); g.closePath(); g.globalAlpha = 0.16; g.fillStyle = c.ember; g.fill(); g.globalAlpha = 1; }
    g.save(); g.translate(x, y); g.rotate(s.roll * RAD); const W = R * 0.98, H = W * 0.86; g.shadowColor = "rgba(0, 0, 0, .35)"; g.shadowBlur = 14; g.shadowOffsetY = 4; box(g, -W / 2, -H / 2, W, H, W * 0.2, SHELL); g.shadowColor = "transparent"; pen(g, c.axis, 1.25); g.beginPath(); g.roundRect(-W / 2, -H / 2, W, H, W * 0.2); g.stroke();
    box(g, -W * 0.13, -H / 2 - W * 0.05, W * 0.26, W * 0.06, 3, "#c9d0da"); pen(g, "#c9d0da", 1.5); line(g, [-W / 2 + 1, H * 0.06], [W / 2 - 1, H * 0.06]); box(g, -W * 0.09, H * 0.25, W * 0.18, W * 0.07, W * 0.035, "#8693a6"); pen(g, c.ember, 3.5); line(g, [0, -H * 0.62], [0, -R + 13]); g.fillStyle = c.ember; path(g, [[0, -R + 2], [-8, -R + 18], [8, -R + 18]]); g.fill(); g.restore();
    write(g, `${Math.abs(Math.round(s.roll))}\u00b0`, x, y - R * 0.12, "#131a26", Math.max(20, R * 0.24), "center", 700);
}

/* ---- the picture in the camera ---- */

export function eye(g, w, h, c, s) {
    const q = w / WIDE, X = x => (x + 0.5) * q, Y = y => h - (y + 0.5) * q, P = p => [X(p[0]), Y(p[1])], pts = s.points.filter(p => p.at), big = Math.max(1, w / 420);
    g.save(); g.beginPath(); g.roundRect(0, 0, w, h, 12); g.clip(); g.fillStyle = NIGHT; g.fillRect(0, 0, w, h); pen(g, FAINT, 1); for (const v of [0.25, 0.5, 0.75]) { line(g, [w * v, 0], [w * v, h]); line(g, [0, h * v], [w, h * v]); }
    write(g, "0", 7, h - 11, SOFT, 12.5, "left"); write(g, "1,023", w - 7, h - 11, SOFT, 12.5, "right"); write(g, "767", 7, 12, SOFT, 12.5, "left");
    if (s.from) { const now = s.pair && middle(...s.pair), a = P(s.from), b = now && P(now); for (const e of s.ghost) { pen(g, SOFT, 1.5, [3, 3]); g.beginPath(); g.arc(...P(e), 6, 0, 7); g.stroke(); } g.setLineDash([]); if (b && Math.hypot(a[0] - b[0], a[1] - b[1]) > 26) { pen(g, ICE, 2.5); arrow(g, a, b, 12); } }
    const [a, b] = s.pair || [], both = !!b;
    if (both && s.protractor) {
        const [x, y] = P(a), R = Math.min(w, h) * 0.4, L = Math.hypot(w, h), t = Math.atan2(up(a, b), across(a, b)); pen(g, "rgba(124, 199, 234, .4)", 1.25); g.beginPath(); g.arc(x, y, R, -Math.PI / 2, Math.PI / 2); g.stroke(); line(g, [x, y - R], [x, y + R]); line(g, [x, y], [x + R, y]);
        for (let d = -90; d <= 90; d += 5) { const e = r => [x + r * Math.cos(d * RAD), y - r * Math.sin(d * RAD)]; pen(g, ICE, d % 10 ? 1 : 1.5); line(g, e(R), e(R - (d % 30 ? d % 10 ? 5 : 8 : 13))); if (d % 30 === 0) write(g, Math.abs(d) + "\u00b0", ...e(R + 15), ICE, 12.5); }
        pen(g, GLOW, 1.5, [6, 5]); line(g, [x, y], [x + Math.min(L, R + 2) * Math.cos(t), y - Math.min(L, R + 2) * Math.sin(t)]); g.setLineDash([]);
    }
    if (both && s.triangle) {
        const A = P(a), B = P(b), C = [B[0], A[1]], v = up(a, b), r = Math.min(34, Math.abs(C[0] - A[0]) * 0.5); pen(g, ICE, 2, [6, 4]); line(g, A, C, B); g.setLineDash([]); pen(g, GLOW, 2); line(g, A, B);
        if (Math.abs(v) > 6 && r > 8) { pen(g, ICE, 2); g.beginPath(); g.arc(...A, r, 0, -Math.atan2(v, across(a, b)), v > 0); g.stroke(); }
        write(g, sign(across(a, b)), (A[0] + C[0]) / 2, A[1] + (v < 0 ? -14 : 15), ICE, 15 * big); if (Math.abs(v) > 0.5) write(g, sign(Math.abs(v)), C[0] + 9, (A[1] + B[1]) / 2, ICE, 15 * big, "left");
    }
    if (both && s.gap) {
        const A = P(a), B = P(b), d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, n = [(A[1] - B[1]) / d, (B[0] - A[0]) / d], f = r => [[A[0] + n[0] * r, A[1] + n[1] * r], [B[0] + n[0] * r, B[1] + n[1] * r]], [e, z] = f(24); pen(g, ICE, 2); line(g, e, z); for (const [i, j] of [[f(18)[0], f(30)[0]], [f(18)[1], f(30)[1]]]) line(g, i, j);
        const m = f(24 + 18 * big), t = [(m[0][0] + m[1][0]) / 2, (m[0][1] + m[1][1]) / 2]; write(g, sign(gap(a, b)), Math.max(18, Math.min(w - 18, t[0])), Math.max(12, Math.min(h - 12, t[1])), ICE, 17 * big, "center", 700);
    }
    for (const p of pts) glow(g, ...P(p.at), Math.max(4, Math.min(9, 4 + 3 / (s.d || 2))) * big);
    if (both && s.middle) { const [x, y] = P(middle(a, b)); pen(g, ICE, 2.25); line(g, [x - 9, y], [x + 9, y]); line(g, [x, y - 9], [x, y + 9]); }
    if (s.coords) {
        const half = 38 * big, size = 13 * big, lo = half + 3, hi = w - half - 3, put = (p, x, dy) => write(g, `(${p[0]}, ${p[1]})`, Math.max(lo, Math.min(hi, x)), Math.max(10, P(p)[1] - 20 * big - dy), INK, size), m = pts.length === 2 ? (P(pts[0].at)[0] + P(pts[1].at)[0]) / 2 : 0;
        if (pts.length === 2) { const [u, v] = pts[0].at[0] <= pts[1].at[0] ? [pts[0].at, pts[1].at] : [pts[1].at, pts[0].at], xu = Math.max(lo, Math.min(hi, Math.min(P(u)[0], m - half - 1))), xv = Math.max(lo, Math.min(hi, Math.max(P(v)[0], m + half + 1))); put(u, xu, 0); put(v, xv, xv - xu < 2 * half && Math.abs(P(u)[1] - P(v)[1]) < size + 4 ? size + 5 : 0); }
        else { const all = pts.map(p => p.at).sort((i, j) => i[0] - j[0]), xs = all.map(p => P(p)[0]); for (let i = 1; i < all.length; i++) { const lack = 2 * half + 2 - (xs[i] - xs[i - 1]); if (lack > 0 && Math.abs(P(all[i])[1] - P(all[i - 1])[1]) < size + 4) { xs[i - 1] -= lack / 2; xs[i] += lack / 2; } } all.forEach((p, i) => put(p, xs[i], 0)); }
    }
    if (!pts.length) write(g, "No light in the picture", w / 2, h / 2 - 18, SOFT, 15); g.restore(); pen(g, EDGE, 1.5); g.beginPath(); g.roundRect(0.75, 0.75, w - 1.5, h - 1.5, 11.5); g.stroke();
}

/* ---- the TV from the front, with a ring to hit ---- */

export function screen(g, w, h, c, s) {
    const big = Math.max(1, w / 460), m = Math.max(8, w * 0.025), W = w - 2 * m, H = W * 0.75, y0 = h - H - m, q = W / WIDE, X = x => m + (x + 0.5) * q, Y = y => y0 + H - (y + 0.5) * q; box(g, 0, y0 - m, w, H + 2 * m, 12, "#2b384c"); const f = g.createLinearGradient(0, y0, 0, y0 + H); f.addColorStop(0, "#143049"); f.addColorStop(1, "#1f4f6e"); box(g, m, y0, W, H, 5, f);
    box(g, w / 2 - w * 0.16, y0 - m - 9 * big, w * 0.32, 9 * big, 3 * big, "#3a475c"); for (const d of [-0.115, 0.115]) glow(g, w / 2 + d * w, y0 - m - 4.5 * big, 3.5 * big);
    g.save(); g.beginPath(); g.rect(m, y0, W, H); g.clip(); if (s.ring) { const [x, y] = [X(s.ring[0]), Y(s.ring[1])]; for (const [r, k] of [[70, 0.35], [46, 0.6], [22, 1]]) { pen(g, INK, 3 * big); g.globalAlpha = k; g.beginPath(); g.arc(x, y, r * q, 0, 7); g.stroke(); } g.globalAlpha = 1; }
    if (s.hand) { const [x, y] = [X(s.hand[0]), Y(s.hand[1])]; pen(g, SOFT, 1.75 * big, [4 * big, 4 * big]); g.beginPath(); g.arc(x, y, 12 * big, 0, 7); g.stroke(); g.setLineDash([]); write(g, "hand", Math.max(m + 18 * big, Math.min(m + W - 18 * big, x)), y + (y > y0 + H - 34 * big ? -22 : 23) * big, SOFT, 12.5 * big); }
    if (s.at) { const [x, y] = [X(s.at[0]), Y(s.at[1])]; glow(g, x, y, 7 * big); pen(g, "#ffe2d2", 2 * big); g.beginPath(); g.arc(x, y, 13 * big, 0, 7); g.stroke(); } g.restore();
}
/* The place on the screen under a finger, in the picture's own 1,024 by 768. */
export const onScreen = (x, y, w, h) => { const m = Math.max(8, w * 0.025), W = w - 2 * m, H = W * 0.75; return [Math.max(0, Math.min(WIDE - 1, (x - m) / W * WIDE)), Math.max(0, Math.min(HIGH - 1, HIGH - (y - (h - H - m)) / H * HIGH))]; };

/* ---- photos ---- */

/* One classroom wall in meters, with the middle between the two paper dots at 0, 0. The farther away the phone, the more of it is in the picture. */
function wall(g) {
    const r = (x, y, w, h, f) => { g.fillStyle = f; g.fillRect(x, y, w, h); };
    r(-9, -1.42, 18, 2.7, "#ddd9ce"); r(-9, 1.28, 18, 4, "#f1efe9"); r(-9, -1.42, 18, 0.95, "#a8bcbf"); r(-9, -0.49, 18, 0.03, "#7f9598"); r(-9, -6, 18, 4.58, "#8c8374"); r(-9, -1.42, 18, 0.1, "#5f5a52");
    r(-2.92, -0.4, 1.98, 1.2, "#98a2a8"); r(-2.89, -0.37, 1.92, 1.14, "#f4f7f8"); r(-2.7, -0.4, 1.5, 0.035, "#6f7a80"); g.strokeStyle = "#5c86a6"; g.lineWidth = 0.018; for (const [y, a] of [[0.48, 1.1], [0.3, 1.45], [0.12, 0.8]]) { g.beginPath(); g.moveTo(-2.65, y); for (let x = 0; x < a; x += 0.09) g.lineTo(-2.65 + x, y + 0.02 * Math.sin(x * 40)); g.stroke(); }
    r(1.34, -1.42, 1.04, 2.2, "#75553a"); r(1.4, -1.42, 0.92, 2.14, "#a77c55"); r(1.52, -0.35, 0.68, 0.92, "#97704c"); r(1.52, -1.2, 0.68, 0.7, "#97704c"); r(1.44, -0.36, 0.11, 0.03, "#d7dce0"); r(1.06, -0.16, 0.08, 0.12, "#f7f5ef"); r(1.085, -0.125, 0.03, 0.05, "#c9c5ba");
    g.fillStyle = "#f7f5ef"; g.beginPath(); g.arc(0.55, 0.92, 0.16, 0, 7); g.fill(); g.strokeStyle = "#3b4450"; g.lineWidth = 0.02; g.stroke(); g.lineWidth = 0.014; g.beginPath(); g.moveTo(0.47, 0.97); g.lineTo(0.55, 0.92); g.lineTo(0.61, 1.02); g.stroke();
    for (const x of [-BAR / 2, BAR / 2]) { r(x - 0.028, -0.03, 0.056, 0.06, "#ffffff"); r(x - 0.012, 0.022, 0.024, 0.02, "rgba(231, 214, 160, .85)"); g.fillStyle = "#17191d"; g.beginPath(); g.arc(x, 0, 0.015, 0, 7); g.fill(); g.strokeStyle = "#ffffff"; g.lineWidth = 0.0012; g.beginPath(); g.moveTo(x - 0.004, 0); g.lineTo(x + 0.004, 0); g.moveTo(x, -0.004); g.lineTo(x, 0.004); g.stroke(); }
}
/* A practice photo as a source: draw(g, x, y, k) puts its place x, y, counted from the top left, into the corner of the canvas, k pixels for each of its points. */
export const practicePhoto = p => ({
    wide: PHOTO.wide, high: PHOTO.high, d: p.d,
    draw(g, x, y, k) { const e = PHOTO; g.save(); g.scale(k, k); g.translate(-x, -y); g.save(); g.beginPath(); g.rect(0, 0, e.wide, e.high); g.clip(); g.translate(p.at[0], e.high - p.at[1]); g.rotate(-p.angle * RAD); g.scale(p.points / BAR, -p.points / BAR); wall(g); g.restore(); const f = g.createRadialGradient(e.wide / 2, e.high * 0.42, e.high * 0.35, e.wide / 2, e.high * 0.42, e.wide * 0.68); f.addColorStop(0, "rgba(20, 18, 12, 0)"); f.addColorStop(1, "rgba(20, 18, 12, .34)"); g.fillStyle = f; g.fillRect(0, 0, e.wide, e.high); g.restore(); },
});
export const ownPhoto = img => ({ wide: img.naturalWidth, high: img.naturalHeight, own: true, draw(g, x, y, k) { g.imageSmoothingQuality = "high"; g.drawImage(img, -x * k, -y * k, img.naturalWidth * k, img.naturalHeight * k); } });

export const frame = (w, h, src) => { const k = Math.min(w / src.wide, h / src.high); return { k, x: (w - src.wide * k) / 2, y: (h - src.high * k) / 2 }; };
const COLORS = ["#ff6b2c", "#1e6e9f"];
export function photo(g, w, h, c, s) {
    if (!s.src) { pen(g, c.line2, 2, [8, 7]); g.beginPath(); g.roundRect(1, 1, w - 2, h - 2, 14); g.stroke(); g.setLineDash([]); return; }
    const f = frame(w, h, s.src), big = Math.max(1, w / 520); g.save(); g.beginPath(); g.roundRect(f.x, f.y, s.src.wide * f.k, s.src.high * f.k, 8); g.clip(); g.translate(f.x, f.y); s.src.draw(g, 0, 0, f.k); g.restore(); const P = m => [f.x + m[0] * f.k, f.y + m[1] * f.k], [a, b] = s.marks;
    if (a && b) { pen(g, "#ffffff", 5 * big); line(g, P(a), P(b)); pen(g, "#ff6b2c", 2.5 * big); line(g, P(a), P(b)); }
    const apart = a && b ? P(b)[0] - P(a)[0] : 99 * big, push = Math.max(0, 24 * big - Math.abs(apart)) / 2 * (Math.sign(apart) || 1);
    s.marks.forEach((m, i) => { if (!m) return; const [x, y] = P(m), u = x + (i ? push : -push); for (const [col, wide] of [["#ffffff", 5], [COLORS[i], 2.5]]) { pen(g, col, wide * big); g.beginPath(); g.arc(x, y, 11 * big, 0, 7); g.stroke(); } const t = y > f.y + 40 * big ? y - 25 * big : y + 25 * big; ball(g, u, t, 11 * big, COLORS[i]); write(g, "AB"[i], u, t + 0.5, "#ffffff", 13 * big, "center", 700); });
}
/* A small piece of the photo around a cross, its points as squares where they are large enough. */
export function loupe(g, w, h, c, s) {
    g.save(); g.beginPath(); g.roundRect(0, 0, w, h, 14); g.clip(); g.fillStyle = c.line; g.fillRect(0, 0, w, h);
    if (s.src && s.mark) {
        const n = Math.ceil(s.span) + 2, t = document.createElement("canvas"); t.width = t.height = n; const q = t.getContext("2d"), x = Math.floor(s.mark[0] - n / 2), y = Math.floor(s.mark[1] - n / 2); s.src.draw(q, x, y, 1);
        const k = w / s.span; g.imageSmoothingEnabled = k < 1.5; g.drawImage(t, w / 2 - (s.mark[0] + 0.5 - x) * k, h / 2 - (s.mark[1] + 0.5 - y) * k, n * k, n * k);
        for (const [col, wide] of [["#ffffff", 4], [COLORS[s.i], 1.75]]) { pen(g, col, wide); line(g, [w / 2, 0], [w / 2, h]); line(g, [0, h / 2], [w, h / 2]); }
    }
    g.restore(); if (!s.mark) write(g, "AB"[s.i], w / 2, h / 2, c.text3, 40, "center", 700); else { ball(g, 17, 17, 11, COLORS[s.i]); write(g, "AB"[s.i], 17, 17.5, "#ffffff", 13, "center", 700); }
}
