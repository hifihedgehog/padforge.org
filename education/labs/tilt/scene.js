/* What stands on the stage of the tilt lab: the lean on its books, the fall, the swing, and the controller turned any way.
   Each function draws one picture on a canvas of w by h. Lengths of things are in millimeters, k is pixels for one of them.

   Ember is what the sensor feels: the push that holds it up. Cold blue are its parts. Gray is what is only there: gravity,
   the board, the books. */

import PLACE from "../lib/art/place.js";
import PAD from "../lib/pads/place.js";
import { fmt } from "../lib/say.js";

const { sin, cos, PI, min, max, abs, hypot, round } = Math, RAD = PI / 180, FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
const lib = new URL("../lib/", import.meta.url).href;
let redraw = () => { };
export const onPicture = fn => { redraw = fn; };
const picture = name => { const i = new Image(); i.src = lib + name; i.addEventListener("load", () => redraw()); return i; };
let side = null, front = null;
export const isLight = () => document.documentElement.dataset.look === "light";

/* The controller from its side, as it rests: on the end of its grips and on its triggers. The two points are pixels of the
   picture, and the line between them lies on the board. Its middle, where the sensor sits, is 27 mm over the board. */
const A = [131, 471], B = [755, 367], art = PLACE.side, MM = 1 / (art.mm * art.w), REST = Math.atan2(A[1] - B[1], B[0] - A[0]), mid = [art.middle[0] * art.w, art.middle[1] * art.h];
export const OVER = { controller: ((mid[0] - A[0]) * -sin(REST) + (A[1] - mid[1]) * cos(REST)) * MM, phone: 4 };
export const ONE = 56;                                          // the arrow for 1 g, in mm of the picture

/* ---- parts ---- */

export function arrow(g, x0, y0, x1, y1, color, wide, { dash = null, case: c = null } = {}) {
    const d = hypot(x1 - x0, y1 - y0); if (d < 1) return;
    const ux = (x1 - x0) / d, uy = (y1 - y0) / d, head = min(wide * 3.1, d * 0.75), half = head * 0.52, bx = x1 - ux * head * 0.86, by = y1 - uy * head * 0.86;
    const shape = (grow, col) => { g.strokeStyle = g.fillStyle = col; g.lineWidth = wide + grow; g.lineCap = "round"; g.lineJoin = "round"; g.setLineDash(grow ? [] : dash || []); g.beginPath(); g.moveTo(x0, y0); g.lineTo(bx, by); g.stroke(); g.setLineDash([]); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 - ux * head - uy * half, y1 - uy * head + ux * half); g.lineTo(x1 - ux * head + uy * half, y1 - uy * head - ux * half); g.closePath(); if (grow) { g.lineWidth = grow; g.stroke(); } g.fill(); };
    if (c) shape(4, c); shape(0, color);
}

function line(g, p, q, color, wide, { dash = null, case: c = null } = {}) {
    g.lineCap = "round"; const go = () => { g.beginPath(); g.moveTo(...p); g.lineTo(...q); g.stroke(); };
    if (c) { g.strokeStyle = c; g.lineWidth = wide + 4; go(); } g.setLineDash(dash || []); g.strokeStyle = color; g.lineWidth = wide; go(); g.setLineDash([]);
}

/* A label beside something: at is a point, dir the way out, gap how far. The box of the letters never touches the point's line. */
function word(g, text, at, dir, gap, color, ground, size, weight = 600) {
    g.font = `${weight} ${size}px ${FONT}`; const w = g.measureText(text).width, r = gap + abs(dir[0]) * w / 2 + abs(dir[1]) * size * 0.42, x = at[0] + dir[0] * r, y = at[1] + dir[1] * r;
    g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 5; g.strokeStyle = ground; g.strokeText(text, x, y + 1); g.fillStyle = color; g.fillText(text, x, y + 1);
    return [x - w / 2, y - size / 2, x + w / 2, y + size / 2];
}

function corner(g, p, u, v, r, color) { g.strokeStyle = color; g.lineWidth = 1.75; g.beginPath(); g.moveTo(p[0] + u[0] * r, p[1] + u[1] * r); g.lineTo(p[0] + (u[0] + v[0]) * r, p[1] + (u[1] + v[1]) * r); g.lineTo(p[0] + v[0] * r, p[1] + v[1] * r); g.stroke(); }

function books(g, x, y, height, width, k) {
    const cover = isLight() ? ["#6f7f97", "#8d9ab0", "#5c6c84"] : ["#46556b", "#5b6b83", "#374458"], page = isLight() ? "#fbfaf6" : "#b9c1cc", rule = isLight() ? "rgba(70,84,106,.28)" : "rgba(20,28,40,.32)";
    let at = 0, n = 0;
    while (at < height - 0.25) {                                // books of 20 mm, and the last one as thick as it has to be
        const t = min(20, height - at), y1 = y - (at + t) * k, H = t * k, c = min(2.4 * k, H * 0.24), x1 = x + [0, 1.6, 0.6][n % 3] * (at + t >= height - 0.25 ? 0 : k);
        g.fillStyle = page; g.fillRect(x1 + 1.2 * k, y1 + c, width, H - 2 * c);
        g.strokeStyle = rule; g.lineWidth = 1; for (let j = y1 + c + 3.5; j < y1 + H - c - 1; j += 3.5) { g.beginPath(); g.moveTo(x1 + 1.2 * k, round(j) + 0.5); g.lineTo(x1 + width, round(j) + 0.5); g.stroke(); }
        g.fillStyle = cover[n % 3]; g.fillRect(x1, y1, width, c); g.fillRect(x1, y1 + H - c, width, c); at += t; n++;
    }
}

function phone(g, x, y, lean, long, k) {                        // x, y: the middle of its lower side on the board
    g.save(); g.translate(x, y); g.rotate(-lean * RAD); const L = long * k, H = 8 * k;
    g.fillStyle = isLight() ? "#3d4a5e" : "#c3ccd8"; g.beginPath(); g.roundRect(-L / 2, -H, L, H, H * 0.42); g.fill();
    g.fillStyle = isLight() ? "#10151d" : "#0b0f16"; g.beginPath(); g.roundRect(-L / 2 + 3 * k, -H, L - 6 * k, H * 0.3, 1); g.fill();
    g.restore();
}

/* ---- the lean ---- */

/* The size of the picture, for a board of L mm: where the board's foot stands, and pixels for a millimeter. */
export function fit(w, h, L) { const k = min(w / (48 + L + 42), h / (188 * max(1, L / 160))); return { k, x: 48 * k + max(0, (w - (90 + L) * k) / 2), y: h - 36 * k - max(0, (h - 188 * max(1, L / 160) * k) * 0.42) }; }

/* v: L, lean (of the picture), height (words for the books, null for none), read { along, across, total }, body, gravity, parts, angles, books (angle, words) */
export function drawLean(g, w, h, c, v) {
    const { k, x, y } = fit(w, h, v.L), t = v.lean * RAD, u = [cos(t), -sin(t)], n = [-sin(t), -cos(t)], at = (a, b) => [x + (a * u[0] + b * n[0]) * k, y + (a * u[1] + b * n[1]) * k], size = max(13, min(20, w / 36)), light = isLight(), field = c.field, thick = 3;
    const E = at(v.L, 0), tall = v.L * sin(t), S = at(v.L / 2, thick + OVER[v.body]), one = ONE * k;
    /* the table */
    const grd = g.createLinearGradient(0, y, 0, y + 30 * k); grd.addColorStop(0, light ? "#dfe3ea" : "#1a2331"); grd.addColorStop(1, field); g.fillStyle = grd; g.fillRect(0, y, w, 30 * k); g.fillStyle = c.axis; g.fillRect(0, round(y) - 1, w, 2);
    if (tall > 0.3) books(g, E[0], y - 1, tall, w - E[0] + 20, k);
    /* the board, with the points where it rests at both ends of its lower side */
    g.lineCap = "butt"; g.strokeStyle = light ? "#5d6c83" : "#93a1b5"; g.lineWidth = thick * k; g.beginPath(); g.moveTo(...at(-1.5, thick / 2)); g.lineTo(...at(v.L + 7, thick / 2)); g.stroke();
    /* the controller, or a phone */
    if (v.body === "phone") phone(g, ...at(v.L / 2, thick), v.lean, min(150, v.L * 0.94), k);
    else {
        side ||= picture("art/side.webp");
        if (side.complete && side.naturalWidth) { g.save(); g.translate(...S); g.rotate(REST - t); const s = MM * k; g.drawImage(side, -mid[0] * s, -mid[1] * s, art.w * s, art.h * s); g.restore(); }
    }
    const seen = light ? "rgba(255,255,255,.82)" : "rgba(9,13,20,.72)", gray = light ? "#44536b" : "#b4bfce", down = [S[0], S[1] + one], big = v.read ? v.read.total * one : 0, tilt = v.read ? Math.atan2(v.read.along, v.read.across) : t, thin = [6, 6];
    /* the books' triangle */
    if (v.angles && v.lean > 1.5) {
        const r = 19 * k; g.strokeStyle = c.text; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, r, -t, 0); g.stroke();
        word(g, v.books, [x + r * 0.62, y], [0, 1], 9, c.text, field, size, 700);                    // under the table, where nothing else ever stands
        if (v.length && tall > 24) { const q = at(v.L * 0.62, 0), s = [-n[0], -n[1]]; g.save(); g.translate(q[0] + s[0] * size * 0.95, q[1] + s[1] * size * 0.95); g.rotate(-t); word(g, v.length, [0, 0], [0, 0], 0, c.text, field, size); g.restore(); }
    }
    if (v.height && tall > 6) {
        const X = E[0] - 6 * k; g.strokeStyle = c.text; g.lineWidth = 1.75; g.beginPath(); g.moveTo(X, y - 3); g.lineTo(X, E[1] + 3); g.moveTo(X - 5, y - 3); g.lineTo(X + 5, y - 3); g.moveTo(X - 5, E[1] + 3); g.lineTo(X + 5, E[1] + 3); g.stroke();
        if (tall * k > size + 8) word(g, v.height, [X, y - tall * k * (0.28 + 0.22 * max(0, min(1, (v.L * cos(t) * k / size - 13) / 2.7)))], [-1, 0], 8, c.text, field, size);          // a steep or a short board leaves room only near the table
    }
    /* gravity with its two parts */
    if (v.gravity) {
        if (v.parts && v.lean > 2) { const q = [S[0] - n[0] * one * cos(t), S[1] - n[1] * one * cos(t)]; line(g, S, q, gray, 2, { dash: thin, case: seen }); line(g, q, down, gray, 2, { dash: thin, case: seen }); }
        arrow(g, ...S, ...down, gray, 3.5, { case: seen });
        const s = max(0, min(1, (v.lean - 46) / 12)) * PI / 2, over = y - down[1] - 9 - size * 0.42, low = over > -size * 0.7 && over < size * 0.9;    // never across the line of the table
        word(g, "gravity 1 g", low ? [max(down[0], v.angles ? x + 12 * k + size * 4.2 : 0), y] : down, low ? [0, 1] : [sin(s), cos(s)], 9, gray, field, size);
    }
    /* what the sensor feels */
    if (v.read) {
        const tip = [S[0], S[1] - big], q = [S[0] + n[0] * v.read.across * one, S[1] + n[1] * v.read.across * one], end = [q[0] + u[0] * v.read.along * one, q[1] + u[1] * v.read.along * one];
        const T = v.parts ? end : tip;                          // the parts are the sensor's own numbers, so its small error shows
        if (v.parts && abs(tilt) > 0.03) {
            g.globalAlpha = 0.16; g.fillStyle = c.cold; g.beginPath(); g.moveTo(...S); g.lineTo(...q); g.lineTo(...T); g.fill(); g.globalAlpha = 1;
            line(g, S, q, c.cold, 4, { case: seen }); line(g, q, T, c.cold, 4, { case: seen });
            if (v.read.along * one > 16) corner(g, q, [-n[0], -n[1]], u, min(12, v.read.along * one * 0.5), c.cold);
        }
        if (v.angles && v.lean > 4) { const a0 = -PI / 2 - t, a1 = -PI / 2; g.strokeStyle = c.ember; g.lineWidth = 2.5; g.beginPath(); g.arc(...S, one * 0.5, a0, a1); g.stroke(); }
        g.save(); if (!light) { g.shadowColor = c.ember; g.shadowBlur = 16; } arrow(g, ...S, ...T, c.ember, 6, { case: light ? seen : null }); g.restore();
        g.fillStyle = c.ember; g.beginPath(); g.arc(...S, 7, 0, 7); g.fill(); g.fillStyle = light ? "#fff" : "#160a03"; g.beginPath(); g.arc(...S, 2.5, 0, 7); g.fill();
        if (v.parts && abs(tilt) > 0.03) {
            word(g, `across ${fmt(v.read.across)} g`, [S[0] + (q[0] - S[0]) * 0.8, S[1] + (q[1] - S[1]) * 0.8], [-u[0], -u[1]], 10, c.coldText, field, size);
            if (v.lean > 4 || v.read.along > 0.08) word(g, `along ${fmt(v.read.along)} g`, [(q[0] + T[0]) / 2, (q[1] + T[1]) / 2], n, 9, c.coldText, field, size);
        }
        const where = v.lean < 55 ? [[0, 8 - 12 * max(0, (v.lean - 36) / 19)], [1, 0], 13] : [[0, -4], [-1, 0], 13];
        word(g, `push ${fmt(v.read.total)} g`, [T[0] + where[0][0], T[1] + where[0][1]], where[1], where[2], c.emberText, field, size, 700);
    }
    return { grip: at(v.L + 7, thick / 2), k };
}
/* ---- the controller turned any way: its picture on a body with a thickness, seen from the front and from above ---- */

const EDGE = [[133,121],[133,138],[121,142],[82,227],[60,290],[40,369],[31,446],[32,528],[46,602],[66,641],[96,668],[107,671],[141,655],[155,652],[242,512],[270,494],[299,488],[337,498],[370,493],[465,497],[628,493],[662,498],[693,488],[716,490],[739,499],[761,517],[844,652],[858,655],[892,671],[899,670],[917,658],[939,632],[955,597],[968,528],[969,460],[962,384],[948,318],[917,227],[880,145],[866,138],[865,121],[855,108],[806,83],[776,78],[754,83],[730,94],[728,123],[672,112],[552,104],[398,107],[321,113],[272,123],[269,94],[240,82],[215,78],[193,83],[148,105]];
const UNIT = 165.7 / 938, CX = 500, CY = 374, SLAB = [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b], q) => [0, 1, 2, 3, 4].map(i => { const t = (q * 90 + 180 + i * 22.5) * RAD; return [CX + (a * 27 + 9 * cos(t)) / (165.7 / 938), CY + (b * 66 + 9 * sin(t)) / (165.7 / 938)]; })), /* a phone, 72 mm by 150 mm */ SEEN = { az: 28 * RAD, up: 24 * RAD };
/* a point of the room, x right, y up, z toward the viewer, on the screen: right, up, nearer */
const eye = ([x, y, z]) => { const { az, up } = SEEN, a = x * cos(az) + z * sin(az), b = z * cos(az) - x * sin(az); return [a, y * cos(up) - b * sin(up), b * cos(up) + y * sin(up)]; };

/* v: turn (rows), read { x, y, z }, total, body */
export function drawTurned(g, w, h, c, v) {
    const k = min(w, h) / 236, O = [w / 2, h * 0.53], light = isLight(), size = max(13, min(19, w / 24)), room = p => v.turn.map(r => r[0] * p[0] + r[1] * p[1] + r[2] * p[2]), put = p => { const q = eye(room(p)); return [O[0] + q[0] * k, O[1] - q[1] * k, q[2]]; };
    const slab = v.body === "phone", shape = slab ? SLAB : EDGE, ring = (y, grow) => shape.map(([a, b]) => put([(a - CX) * UNIT * grow, y, (b - CY) * UNIT * grow])), layers = slab ? [ring(4, 0.98), ring(0, 1), ring(-4, 0.98)] : [ring(9, 0.985), ring(-3, 1), ring(-25, 0.84)], faces = [];
    const shade = (p, q, r) => { const a = [q[0] - p[0], q[1] - p[1], (q[2] - p[2]) * k], b = [r[0] - p[0], r[1] - p[1], (r[2] - p[2]) * k], m = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], d = hypot(...m) || 1; return min(1, abs(m[0] * 0.25 + m[1] * -0.72 + m[2] * 0.64) / d); };
    for (let L = 0; L < 2; L++) for (let i = 0; i < shape.length; i++) { const j = (i + 1) % shape.length, q = [layers[L][i], layers[L][j], layers[L + 1][j], layers[L + 1][i]]; faces.push({ q, z: (q[0][2] + q[1][2] + q[2][2] + q[3][2]) / 4, s: shade(q[0], q[1], q[2]) }); }
    faces.sort((a, b) => a.z - b.z);
    const tone = s => { const t = light ? 0.52 + 0.4 * s : 0.3 + 0.5 * s; return `rgb(${round(200 * t + 20)},${round(208 * t + 22)},${round(222 * t + 25)})`; }, fill = (q, col) => { g.fillStyle = g.strokeStyle = col; g.lineWidth = 1; g.beginPath(); q.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])); g.closePath(); g.fill(); g.stroke(); };
    const facing = eye(room([0, 1, 0]))[2] > 0, map = (img, x, z, wide, deep, y) => { const o = put([x, y, z]), a = put([x + wide, y, z]), b = put([x, y, z + deep]); g.save(); g.transform((a[0] - o[0]) / img.naturalWidth, (a[1] - o[1]) / img.naturalWidth, (b[0] - o[0]) / img.naturalHeight, (b[1] - o[1]) / img.naturalHeight, o[0], o[1]); g.drawImage(img, 0, 0); g.restore(); };
    front ??= ["body", "capL", "capR"].map(n => picture(`pads/ps-${n}.webp`));
    const axis = (d, name, behind) => { const p = put(d), z = p[2]; if ((z < 0) !== behind) return; const n = v.read[name], live = abs(n) > 0.06; arrow(g, O[0], O[1], p[0], p[1], live ? c.cold : c.axis, live ? 4 : 2.5, { case: light ? "rgba(255,255,255,.8)" : "rgba(9,13,20,.7)" }); const m = hypot(p[0] - O[0], p[1] - O[1]) || 1; word(g, name, p, [(p[0] - O[0]) / m, (p[1] - O[1]) / m], 5, live ? c.coldText : c.text2, c.field, size, 700); };
    const axes = [[[96, 0, 0], "x"], [[0, 62, 0], "y"], [[0, 0, 82], "z"]]; for (const [d, n] of axes) axis(d, n, true);
    const back = () => fill(layers[2], tone(facing ? 0.2 : 0.62)), top = () => { fill(layers[0], tone(0.9)); if (slab) { fill(ring(4, 0.94), light ? "#1c2634" : "#05080d"); const e = [[-8, -64], [8, -64], [8, -62.4], [-8, -62.4]].map(([a, b]) => put([a, 4, b])); fill(e, tone(0.6)); return; } const all = front.every(i => i.complete && i.naturalWidth); if (!all) return; const W = 1000 * UNIT, H = 750 * UNIT, x = -CX * UNIT, z = -CY * UNIT; map(front[0], x, z, W, H, 9); for (const [i, s] of [[1, "L"], [2, "R"]]) { const b = PAD.ps.caps[s].box; map(front[i], x + b[0] * W, z + b[1] * H, b[2] * W, b[3] * H, 20); } };
    if (facing) { back(); for (const f of faces) fill(f.q, tone(f.s)); top(); } else { fill(layers[0], tone(0.3)); for (const f of faces) fill(f.q, tone(f.s)); back(); }
    for (const [d, n] of axes) axis(d, n, false);
    const tip = [O[0], O[1] - eye([0, 72 * v.total, 0])[1] * k]; g.save(); if (!light) { g.shadowColor = c.ember; g.shadowBlur = 16; } arrow(g, ...O, ...tip, c.ember, 6, { case: light ? "rgba(255,255,255,.8)" : null }); g.restore();
    g.fillStyle = c.ember; g.beginPath(); g.arc(...O, 7, 0, 7); g.fill(); word(g, `push ${fmt(v.total)} g`, tip, [0.5, -0.87], 7, c.emberText, c.field, size, 700);
}

/* ---- the fall ---- */

/* v: fall (from model.js), t: seconds since it was let go */
export function drawFall(g, w, h, c, v) {
    const f = v.fall, light = isLight(), k = (h - 112) / (f.height + f.soft + 0.09), large = 1.5, base = h - 20, size = max(13, min(18, w / 18)), y = m => base - m * k, X = w * 0.5, at = f.at(v.t), read = f.reads(v.t), cushion = max(at, 0) < f.soft ? at : f.soft, thick = 0.05;
    g.fillStyle = c.axis; g.fillRect(0, base, w, 2);
    /* the cushion gives way */
    const W = min(w * 0.52, 0.34 * k), top = y(thick + cushion), dent = f.soft - cushion; g.fillStyle = light ? "#c4ccd9" : "#38465a"; g.beginPath(); g.moveTo(X - W / 2, base); g.lineTo(X - W / 2, y(thick + f.soft - dent * 0.35)); g.quadraticCurveTo(X - W * 0.3, y(thick + f.soft - dent * 0.35), X - W * 0.2, top); g.lineTo(X + W * 0.2, top); g.quadraticCurveTo(X + W * 0.3, y(thick + f.soft - dent * 0.35), X + W / 2, y(thick + f.soft - dent * 0.35)); g.lineTo(X + W / 2, base); g.closePath(); g.fill();
    /* the height, at the left */
    const x0 = max(16, X - W / 2 - 34), h0 = y(thick + f.soft), h1 = y(thick + f.soft + f.height); g.strokeStyle = c.text2; g.lineWidth = 1.75; g.beginPath(); g.moveTo(x0, h0); g.lineTo(x0, h1); g.moveTo(x0 - 5, h0); g.lineTo(x0 + 5, h0); g.moveTo(x0 - 5, h1); g.lineTo(x0 + 5, h1); g.stroke();
    word(g, `${fmt(f.height)} m`, [x0, (h0 + h1) / 2], [1, 0], 8, c.text2, c.field, size);
    /* the controller, drawn half again as large as it is */
    side ||= picture("art/side.webp"); const s = 0.001 * MM * k * large, S = [X, y(thick + at) - 0.001 * OVER.controller * k * large];
    const hook = y(thick + f.soft + f.height) - 0.062 * k * large; g.strokeStyle = c.axis; g.lineWidth = 5; g.lineCap = "round"; g.beginPath(); g.moveTo(X, 0); g.lineTo(X, v.t < 0 ? hook : hook - 16); g.stroke();
    if (side.complete && side.naturalWidth) { g.save(); g.translate(...S); g.rotate(REST); g.drawImage(side, -mid[0] * s, -mid[1] * s, art.w * s, art.h * s); g.restore(); }
    const one = 46, gx = X + min(0.06 * k * large + 34, w / 2 - 46), gray = light ? "#44536b" : "#b4bfce";
    arrow(g, gx, S[1], gx, S[1] + one, gray, 3.5); word(g, "gravity 1 g", [gx, S[1] + one], [0, 1], 6, gray, c.field, size - 1);
    if (read > 0) { const up = min(one * read, S[1] - 24); g.save(); if (!light) { g.shadowColor = c.ember; g.shadowBlur = 14; } arrow(g, gx, S[1], gx, S[1] - up, c.ember, 6); g.restore(); word(g, `push ${fmt(read, read > 2 ? 1 : 0)} g`, [gx, S[1] - up], [0, -1], 7, c.emberText, c.field, size - 1, 700); }
    else word(g, "no push", [gx, S[1]], [0, -1], 10, c.emberText, c.field, size - 1, 700);
    g.fillStyle = read > 0 ? c.ember : c.axis; g.beginPath(); g.arc(gx, S[1], 5, 0, 7); g.fill();
}

/* ---- the swing: two strings, seen from the side as one ---- */

/* v: length in meters, angle in degrees, pull in g, body */
export function drawSwing(g, w, h, c, v) {
    const light = isLight(), k = (h - 104) / max(0.3, v.length), O = [w / 2, 20], t = v.angle * RAD, d = [sin(t), cos(t)], M = [O[0] + d[0] * v.length * k, O[1] + d[1] * v.length * k], big = max(0.001 * MM * k, 58 / art.w), size = max(13, min(17, w / 15)), gray = light ? "#44536b" : "#b4bfce";
    g.fillStyle = c.axis; g.fillRect(O[0] - 34, O[1] - 7, 68, 5); g.strokeStyle = c.line2; g.lineWidth = 1.5; g.setLineDash([5, 7]); g.beginPath(); g.moveTo(...O); g.lineTo(O[0], O[1] + v.length * k + 40); g.stroke(); g.setLineDash([]);
    g.strokeStyle = c.text2; g.lineWidth = 2; for (const e of [-2.5, 2.5]) { g.beginPath(); g.moveTo(O[0] + e, O[1] - 3); g.lineTo(M[0] + e * d[1], M[1] - e * d[0]); g.stroke(); }
    side ||= picture("art/side.webp"); if (v.body === "phone") phone(g, ...M, v.angle, 150, max(0.001 * k, 0.42)); else if (side.complete && side.naturalWidth) { g.save(); g.translate(...M); g.rotate(-t + REST); g.drawImage(side, -mid[0] * big, -mid[1] * big, art.w * big, art.h * big); g.restore(); }
    word(g, `${fmt(v.length)} m`, [O[0], O[1] + v.length * k * 0.34], [t > 0.02 ? -1 : 1, 0], 12, c.text2, c.field, size);
    arrow(g, ...M, M[0], M[1] + 52, gray, 3); if (v.pull) { const up = 52 * v.pull; g.save(); if (!light) { g.shadowColor = c.ember; g.shadowBlur = 12; } arrow(g, ...M, M[0] - d[0] * up, M[1] - d[1] * up, c.ember, 5); g.restore(); }
    g.fillStyle = c.ember; g.beginPath(); g.arc(...M, 5, 0, 7); g.fill();
}
