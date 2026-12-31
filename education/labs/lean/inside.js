/* The three insides, cut open and seen from the side. The stick turns about a pivot under the shell of the pad, and what hangs
   below the pivot does the measuring. When the top leans to the right, the lower end goes to the left.

     drawInside(g, w, h, "light", { lean: 8, on: true, years: 0 });     // "light", "contact" or "magnet"
     drawWheel(g, w, h, lean);                                          // the wheel alone, large, for reading pairs
     drawPlot(g, w, h, "magnet", { lean, on, seen, y, table });         // the signal over the lean */

import { colors, look } from "../lib/look.js";
import { fmt } from "../lib/say.js";
import { RIM, STEP, SLITS, GEAR, VOLTS, MAGNET, felt, pair, step } from "./model.js";

const FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif', D = Math.PI / 180;
export const BOX = { w: 220, h: 240, x: 110, y: 78 };                       // the drawing's own units, and its pivot
const METAL = { dark: ["#b3bfd0", "#66748a", "#37445a", "#1c2433", "#55637a"], light: ["#f1f3f7", "#b2bcca", "#7f8b9e", "#465266", "#2c3748"] };
const metal = () => METAL[look() === "light" ? "light" : "dark"];

function fit(g, w, h, bw, bh) { const k = Math.min(w / bw, h / bh); g.translate((w - bw * k) / 2, (h - bh * k) / 2); g.scale(k, k); return k; }
function rounded(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
function across(g, x0, x1, ...c) { const q = g.createLinearGradient(x0, 0, x1, 0); c.forEach((v, i) => q.addColorStop(i / (c.length - 1), v)); return q; }

/* Teeth on a circle around 0, 0 from one angle to another, measured from straight down toward the right. */
function teeth(g, r, pitch, first, count, high) {
    for (let i = 0; i < count; i++) {
        const a = (first + i * pitch) * D, q = pitch * D; for (const [da, rr] of [[-0.3, r - high], [-0.17, r + high], [0.17, r + high], [0.3, r - high]]) g.lineTo(Math.sin(a + da * q) * rr, Math.cos(a + da * q) * rr);
    }
}

/* The wheel with its slits around 0, 0. The light stands behind it, two small windows A and B in front of it. A slit is as wide as
   the bar beside it, and the windows are one slit and a quarter apart. So one of them changes at each step, never both. */
const WHEEL = { r: 72, in: 46, out: 65, eye: 55.5, a: -18.75, b: 18.75 }, SLIT = 360 / SLITS;
function wheel(g, lean, on) {
    const c = colors(), m = metal(), W = WHEEL, turn = GEAR * lean;
    if (on) { const q = g.createRadialGradient(0, W.eye, 4, 0, W.eye, 46); q.addColorStop(0, c.ember); q.addColorStop(0.55, c.ember); q.addColorStop(1, "transparent"); g.save(); g.beginPath(); g.arc(0, 0, W.r - 1, 0, 7); g.clip(); g.fillStyle = q; g.beginPath(); g.arc(0, W.eye, 46, 0, 7); g.fill(); g.restore(); }
    g.save(); g.rotate(-turn * D);
    const q = g.createRadialGradient(-20, -26, 6, 0, 0, W.r); q.addColorStop(0, m[0]); q.addColorStop(0.5, m[1]); q.addColorStop(1, m[2]); g.fillStyle = q;
    g.beginPath(); g.arc(0, 0, W.r, 0, 2 * Math.PI);
    for (let i = 0; i < SLITS; i++) { const a = 90 - (i * SLIT + SLIT / 4), b = a - SLIT / 2; g.moveTo(Math.cos(a * D) * W.out, Math.sin(a * D) * W.out); g.arc(0, 0, W.out, a * D, b * D, true); g.arc(0, 0, W.in, b * D, a * D); g.closePath(); }
    g.fill("evenodd"); g.lineWidth = 1; g.strokeStyle = m[3]; g.stroke();
    g.beginPath(); g.arc(0, 0, W.in - 9, 0, 7); g.globalAlpha = 0.45; g.stroke(); g.globalAlpha = 1; g.restore();
}
function eyes(g, lean, on) {
    const c = colors(), W = WHEEL, bits = pair(step(lean));
    [W.a, W.b].forEach((a, i) => {
        const x = Math.sin(a * D) * W.eye, y = Math.cos(a * D) * W.eye, lit = on && bits[i] === "1";
        if (lit) { const q = g.createRadialGradient(x, y, 2, x, y, 15); q.addColorStop(0, "#fff3e8"); q.addColorStop(0.3, c.ember); q.addColorStop(1, "transparent"); g.fillStyle = q; g.beginPath(); g.arc(x, y, 15, 0, 7); g.fill(); }
        g.lineWidth = 3.4; g.strokeStyle = c.field; g.beginPath(); g.arc(x, y, 6.2, 0, 7); g.stroke(); g.lineWidth = 1.8; g.strokeStyle = c.text; g.stroke();
        g.lineWidth = 1.4; g.strokeStyle = c.axis; g.beginPath(); g.moveTo(x, y + 7.4); g.lineTo(x, W.r + 5); g.stroke();
        g.textAlign = "center"; g.textBaseline = "middle"; g.font = `600 11px ${FONT}`; g.fillStyle = c.text2; g.fillText("AB"[i], x + (i ? 15 : -15), W.r + 17);
        g.font = `700 21px ${FONT}`; g.fillStyle = !on ? c.text3 : lit ? c.emberText : c.text; g.fillText(on ? bits[i] : "\u2013", x, W.r + 18);
    });
}

/* The parts that all three have: the cap, the shaft, the shell of the pad and the pivot. below(): what hangs under the pivot. */
function stick(g, { lean, hint }, below) {
    const c = colors(), m = metal();
    if (hint) for (const d of [-1, 1]) { g.strokeStyle = c.ember; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.moveTo(BOX.x + d * 46, 15); g.lineTo(BOX.x + d * 52, 21); g.lineTo(BOX.x + d * 46, 27); g.stroke(); }
    g.save(); g.translate(BOX.x, BOX.y); g.rotate(lean * D); below?.();
    g.fillStyle = across(g, -6, 6, m[2], m[0], m[1], m[3]); g.fillRect(-5.5, -50, 11, 50);
    g.fillStyle = across(g, -34, 34, m[3], m[4], m[3]); g.beginPath(); g.moveTo(-10, -44); g.lineTo(-30, -50); g.quadraticCurveTo(-36, -52, -35, -58); g.quadraticCurveTo(-34, -64, -27, -64); g.quadraticCurveTo(0, -57, 27, -64); g.quadraticCurveTo(34, -64, 35, -58); g.quadraticCurveTo(36, -52, 30, -50); g.lineTo(10, -44); g.closePath(); g.fill(); g.lineWidth = 1.2; g.strokeStyle = m[1]; g.stroke();
    g.restore();
    g.fillStyle = look() === "light" ? "#ccd2dc" : "#273244"; for (const [x, w] of [[2, 70], [148, 70]]) { rounded(g, x, 48, w, 10, 5); g.fill(); }
    const q = g.createRadialGradient(BOX.x - 3, BOX.y - 3, 1, BOX.x, BOX.y, 9); q.addColorStop(0, m[0]); q.addColorStop(1, m[2]); g.fillStyle = q; g.beginPath(); g.arc(BOX.x, BOX.y, 8, 0, 7); g.fill(); g.strokeStyle = m[3]; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = c.field; g.beginPath(); g.arc(BOX.x, BOX.y, 2.4, 0, 7); g.fill();
}

const ARC = 44, PINION = ARC / GEAR;                                        // the toothed arc on the stick turns a small gear on the wheel
function light(g, s) {
    const m = metal(), pitch = 36, down = BOX.y + ARC + PINION;
    g.save(); g.translate(BOX.x, down); wheel(g, s.lean, s.on);
    g.save(); g.rotate(-GEAR * s.lean * D); g.fillStyle = m[0]; g.beginPath(); teeth(g, PINION, pitch, 18, 10, 2.3); g.closePath(); g.fill(); g.strokeStyle = m[3]; g.lineWidth = 1; g.stroke(); g.fillStyle = m[2]; g.beginPath(); g.arc(0, 0, 4, 0, 7); g.fill(); g.restore();
    eyes(g, s.lean, s.on); g.restore();
    stick(g, s, () => { const n = 9, p = pitch / GEAR; g.fillStyle = across(g, -34, 34, m[1], m[0], m[1]); g.beginPath(); g.moveTo(-5, 0); teeth(g, ARC, p, -p * (n - 1) / 2, n, 2.3); g.lineTo(5, 0); g.closePath(); g.fill(); g.strokeStyle = m[3]; g.lineWidth = 1; g.stroke(); });
}

const TRACK = { in: 122, thick: 13 };
function contact(g, s) {
    const c = colors(), m = metal(), T = TRACK, thin = T.thick * s.years / 30, at = -s.lean, out = T.in + T.thick;
    const inner = a => T.in + (a < 0 ? thin : 0);                               // the half under a thumb that mostly pushes right is rubbed from above
    const band = (a, b, color) => { if (b - a < 0.05) return; for (const [p, q] of a < 0 && b > 0 ? [[a, 0], [0, b]] : [[a, b]]) { g.fillStyle = color; g.beginPath(); g.arc(0, 0, out, (90 - p) * D, (90 - q) * D, true); g.arc(0, 0, inner((p + q) / 2), (90 - q) * D, (90 - p) * D); g.closePath(); g.fill(); } };
    g.save(); g.translate(BOX.x, BOX.y);
    band(-RIM, at, look() === "light" ? "#99a4b4" : "#47556c"); band(at, RIM, s.on ? c.cold : look() === "light" ? "#99a4b4" : "#47556c");
    for (const a of [-RIM - 2.6, RIM + 2.6]) { g.save(); g.rotate(-a * D); g.fillStyle = m[0]; rounded(g, -5, T.in - 3, 10, T.thick + 6, 3); g.fill(); g.strokeStyle = m[3]; g.lineWidth = 1; g.stroke(); g.restore(); }
    g.font = `600 13px ${FONT}`; g.textBaseline = "middle"; g.fillStyle = s.on ? c.text : c.text3; g.textAlign = "right"; g.fillText(`${VOLTS} V`, -61, T.in - 1); g.textAlign = "left"; g.fillText("0 V", 61, T.in - 1);
    g.font = `600 12px ${FONT}`; g.textAlign = "center"; const label = (a, b, t, col) => { if (b - a > 9) { const q = (a + b) / 2 * D; g.fillStyle = col; g.fillText(t, Math.sin(q) * (out + 12), Math.cos(q) * (out + 12)); } }; label(-RIM, at, "R2", c.text2); label(at, RIM, "R1", s.on ? c.coldText : c.text2);
    g.restore();
    stick(g, s, () => {
        const tip = inner(at - 0.01);
        g.fillStyle = across(g, -7, 7, m[2], m[0], m[1], m[3]); g.beginPath(); g.moveTo(-7, 0); g.lineTo(7, 0); g.lineTo(4.5, 96); g.lineTo(-4.5, 96); g.closePath(); g.fill();
        g.strokeStyle = m[0]; g.lineWidth = 3; g.lineCap = "round"; g.beginPath(); g.moveTo(0, 95); g.quadraticCurveTo(7, 108, 0, tip - 5); g.stroke();
        g.fillStyle = s.on ? c.ember : c.text3; g.beginPath(); g.arc(0, tip - 3.5, 5, 0, 7); g.fill();
    });
}

const MM = 8;                                                               // the magnet's drawing is true to the sizes of the model
function magnet(g, s) {
    const c = colors(), m = metal(), a = MAGNET.arm * MM, low = BOX.y + a + MAGNET.gap * MM, side = MAGNET.side * MM, f = felt(s.lean), top = Math.max(...felt(RIM));
    g.save(); g.beginPath(); g.rect(0, 61, BOX.w, low - 61); g.clip(); g.translate(BOX.x, BOX.y); g.rotate(s.lean * D); g.translate(0, a); g.strokeStyle = c.cold; g.lineWidth = 1.3;
    for (const [r0, al] of [[34, 0.75], [52, 0.6], [76, 0.48], [108, 0.36], [150, 0.26]]) for (const d of [-1, 1]) { g.globalAlpha = al; g.beginPath(); for (let t = 4; t <= 176; t += 4) { const r = r0 * Math.sin(t * D) ** 2; g.lineTo(d * r * Math.sin(t * D), r * Math.cos(t * D)); } g.stroke(); }
    g.restore();
    g.fillStyle = look() === "light" ? "#b9c2cf" : "#2b384c"; rounded(g, 34, low + 5, 152, 7, 3); g.fill();
    [-side, side].forEach((x, i) => {
        g.fillStyle = m[3]; rounded(g, BOX.x + x - 11, low - 4, 22, 10, 2.5); g.fill(); g.strokeStyle = m[1]; g.lineWidth = 1; g.stroke();
        const q = s.on ? 25 * f[i] / top : 0; g.fillStyle = look() === "light" ? "#d6dae4" : "#212c3d"; rounded(g, BOX.x + x - 26, low + 17, 52, 9, 4.5); g.fill();
        if (q > 0) { g.fillStyle = c.cold; rounded(g, BOX.x + x - 26, low + 17, Math.max(9, 2 * q), 9, 4.5); g.fill(); }
    });
    stick(g, s, () => {
        g.fillStyle = across(g, -6, 6, m[2], m[0], m[1], m[3]); g.fillRect(-5, 0, 10, a - 14);
        g.lineWidth = 1.2; g.strokeStyle = m[3]; g.fillStyle = m[1]; rounded(g, -13, a - 17, 26, 17, [4, 4, 0, 0]); g.fill(); g.stroke(); g.fillStyle = s.on ? c.ember : c.text3; rounded(g, -13, a, 26, 17, [0, 0, 4, 4]); g.fill(); g.stroke();
        g.font = `700 12px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = look() === "light" ? "#1a2433" : "#eef2f7"; g.fillText("S", 0, a - 8); g.fillStyle = "#160a03"; g.fillText("N", 0, a + 9);
    });
}

export function drawInside(g, w, h, kind, s) { g.save(); fit(g, w, h, BOX.w, BOX.h); g.lineJoin = "round"; ({ light, contact, magnet })[kind](g, { years: 0, on: true, ...s }); g.restore(); }

export function drawWheel(g, w, h, lean) { g.save(); fit(g, w, h, 170, 182); g.translate(85, 76); wheel(g, lean, true); const m = metal(); g.fillStyle = m[2]; g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); eyes(g, lean, true); g.restore(); }

/* ---- the signal over the lean. Only the part where the stick has been is drawn, so the student draws it ---- */

export const RANGE = { light: { y: [-RIM / STEP, RIM / STEP], unit: "steps" }, contact: { y: [0, VOLTS], unit: "volts" }, magnet: { y: [-100, 100], unit: "signal" } };
export function drawPlot(g, w, h, kind, s) {
    const c = colors(), R = RANGE[kind], l = 34, r = 12, t = 20, b = 22, W = w - l - r, H = h - t - b, [y0, y1] = R.y, X = v => l + (v + RIM) / (2 * RIM) * W, Y = v => t + (y1 - v) / (y1 - y0) * H, size = w > 260 ? 13 : 11.5;
    g.font = `500 ${size}px ${FONT}`; g.fillStyle = c.text2; g.strokeStyle = c.line; g.lineWidth = 1;
    g.textAlign = "right"; g.textBaseline = "middle"; for (const v of [y0, (y0 + y1) / 2, y1]) { g.beginPath(); g.moveTo(l, Math.round(Y(v)) + 0.5); g.lineTo(l + W, Math.round(Y(v)) + 0.5); g.stroke(); g.fillText(fmt(v, 0), l - 7, Y(v)); }
    g.textBaseline = "top"; for (const [v, a] of [[-RIM, "left"], [0, "center"], [RIM, "right"]]) { g.beginPath(); g.moveTo(Math.round(X(v)) + 0.5, t); g.lineTo(Math.round(X(v)) + 0.5, t + H); g.stroke(); g.textAlign = a; g.fillText(fmt(v, 0) + "\u00b0", X(v), t + H + 6); }
    g.textAlign = "left"; g.textBaseline = "alphabetic"; g.font = `600 ${size}px ${FONT}`; g.fillStyle = c.text; g.fillText(R.unit, l, 13);
    g.save(); g.beginPath(); g.rect(l - 3, t - 1.5, W + 6, H + 3); g.clip(); g.lineJoin = g.lineCap = "round";
    if (kind === "magnet" && !s.table && s.on) { g.strokeStyle = c.axis; g.setLineDash([5, 5]); g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(-RIM), Y(-100)); g.lineTo(X(RIM), Y(100)); g.stroke(); g.setLineDash([]); }
    if (s.on && s.seen) {
        const [from, to] = s.seen; g.strokeStyle = c.cold; g.lineWidth = 2.6; g.beginPath(); let old;
        for (let v = from; v <= to + 1e-9; v += 0.25) { const q = s.y(v); if (old !== undefined && kind === "light" && q !== old) g.lineTo(X(v), Y(old)); g.lineTo(X(v), Y(q)); old = q; }
        g.stroke(); g.restore(); g.save();
        const x = X(s.lean), y = Y(Math.max(y0, Math.min(y1, s.y(s.lean)))); g.fillStyle = c.ember; g.globalAlpha = 0.22; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill();
    }
    g.restore();
}
