/* How the six ways lab draws things in space. A thing is a list of flat faces. A tree sorts them once, so that from every side
   each face covers what lies behind it. Around the thing stand three straight arrows and three rings: the handles for a finger. */

import { WAYS, WAY, on, back, put } from "./model.js";

const { sin, cos, PI, min, max, abs, hypot, round, atan2 } = Math, RAD = PI / 180, FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const l = hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
const isLight = () => document.documentElement.dataset.look === "light", clamp = (v, a, b) => max(a, min(b, v));

/* ---- faces, solids, and the tree that sorts them ---- */

/* A flat face with its corners in order. out: a way out of the solid, so that the face knows its front. */
function face(v, color, out) {
    let n = [0, 0, 0]; for (let i = 0; i < v.length; i++) { const a = v[i], b = v[(i + 1) % v.length]; n = [n[0] + (a[1] - b[1]) * (a[2] + b[2]), n[1] + (a[2] - b[2]) * (a[0] + b[0]), n[2] + (a[0] - b[0]) * (a[1] + b[1])]; }
    n = unit(n); if (dot(n, out) < 0) { v = [...v].reverse(); n = n.map(q => -q); } return { v, n, d: dot(n, v[0]), color };
}
/* Eight corners: four at one end and four at the other, each going around the same way. */
function brick(a, b, color) {
    const m = [0, 1, 2].map(i => [...a, ...b].reduce((s, p) => s + p[i], 0) / 8), of = k => typeof color === "string" ? color : color[k] ?? color.rest, c = v => [0, 1, 2].map(i => v.reduce((s, p) => s + p[i], 0) / v.length);
    return [["one", a], ["two", b], ...[0, 1, 2, 3].map(i => ["side" + i, [a[i], a[(i + 1) % 4], b[(i + 1) % 4], b[i]]])].map(([k, v]) => face(v, of(k), minus(c(v), m)));
}
/* one: left, two: right, side0: bottom, side1: near, side2: top, side3: far */
const box = (x0, x1, y0, y1, z0, z1, color) => { const s = x => [[x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0]]; return brick(s(x0), s(x1), color); };
/* Round things: rings of n corners along the line from the nose to the tail. rings: [place on the line, radius, how far off the line (up)] */
function lathe(rings, n, color, turn = 0) {
    const at = ([t, r, o = 0], i) => { const a = (i + turn) / n * 2 * PI; return [r * cos(a), r * sin(a) + o, t]; }, list = [], pick = (j, i) => typeof color === "function" ? color(j, i) : color;
    for (let j = 1; j < rings.length; j++) for (let i = 0; i < n; i++) { const a = (i + turn + 0.5) / n * 2 * PI, slope = (rings[j - 1][1] - rings[j][1]) / (rings[j][0] - rings[j - 1][0]), out = [cos(a), sin(a), slope]; list.push(face([at(rings[j - 1], i), at(rings[j - 1], i + 1), at(rings[j], i + 1), at(rings[j], i)], pick(j, i), out)); }
    for (const [j, s] of [[0, -1], [rings.length - 1, 1]]) if (rings[j][1] > 0.001) list.push(face(Array.from({ length: n }, (_, i) => at(rings[j], i)), pick(j ? rings.length : 0, -1), [0, 0, s]));
    return list;
}

const E = 1e-5;
function cut(f, n, d) {                                         // the parts of a face in front of and behind a plane
    const one = [], two = [], s = f.v.map(p => dot(n, p) - d);
    f.v.forEach((p, i) => { const j = (i + 1) % f.v.length, q = f.v[j]; if (s[i] >= -E) one.push(p); if (s[i] <= E) two.push(p); if ((s[i] > E && s[j] < -E) || (s[i] < -E && s[j] > E)) { const t = s[i] / (s[i] - s[j]), m = p.map((v, k) => v + (q[k] - v) * t); one.push(m); two.push(m); } });
    return [one, two].map(v => ({ ...f, v }));
}
function tree(list) {
    if (!list.length) return null;
    let best = list[0], least = 1e9;
    for (let i = 0; i < list.length; i += max(1, Math.floor(list.length / 16))) { const f = list[i]; let cuts = 0, lean = 0; for (const q of list) { let hi = 0, lo = 0; for (const p of q.v) { const s = dot(f.n, p) - f.d; hi = max(hi, s); lo = min(lo, s); } if (hi > E && lo < -E) cuts++; else if (hi > E) lean++; else if (lo < -E) lean--; } if (cuts * 6 + abs(lean) < least) { least = cuts * 6 + abs(lean); best = f; } }
    const own = [], front = [], behind = [];
    for (const q of list) { let hi = 0, lo = 0; for (const p of q.v) { const s = dot(best.n, p) - best.d; hi = max(hi, s); lo = min(lo, s); } if (hi <= E && lo >= -E) own.push(q); else if (lo >= -E) front.push(q); else if (hi <= E) behind.push(q); else { const [a, b] = cut(q, best.n, best.d); front.push(a); behind.push(b); } }
    return { n: best.n, d: best.d, own, front: tree(front), behind: tree(behind) };
}
function walk(t, eye, fn) { if (!t) return; const before = dot(t.n, eye) >= t.d; walk(before ? t.behind : t.front, eye, fn); for (const f of t.own) if (dot(f.n, eye) > f.d) fn(f); walk(before ? t.front : t.behind, eye, fn); }
/* faces: as they were made, for shadows. tree: sorted, for the eye. */
const thing = (faces, more = {}) => ({ faces, tree: tree(faces), ...more });

/* ---- the things ---- */

const flip = v => v.map(([x, y, z]) => [-x, y, z]), pair = (a, b, c) => [...brick(a, b, c), ...brick(flip(a), flip(b), c)];
const slab = (x, y, t, z0, z1) => [[x, y - t, z0], [x, y - t, z1], [x, y + t, z1], [x, y + t, z0]], post = (y, t, z0, z1) => [[-t, y, z0], [-t, y, z1], [t, y, z1], [t, y, z0]];
const PLANE = thing([
    ...lathe([[-1.04, 0.015, -0.02], [-0.97, 0.075, -0.015], [-0.78, 0.14, 0], [-0.46, 0.175, 0.01], [0.16, 0.17, 0.015], [0.62, 0.115, 0.045], [1.02, 0.05, 0.085]], 12, (j, i) => j === 3 && i > 0 && i < 5 ? "glass" : "skin", 0.5),
    ...pair(slab(0.13, -0.03, 0.03, -0.32, 0.18), slab(1.1, 0.05, 0.012, -0.02, 0.18), "wing"), ...pair(slab(0.04, 0.085, 0.02, 0.72, 1), slab(0.44, 0.1, 0.01, 0.88, 1.03), "wing"), ...brick(post(0.11, 0.022, 0.68, 1.01), post(0.52, 0.01, 0.89, 1.06), "wing"),
], { size: 1.1, corners: [[0, -0.02, -1.04], [1.1, 0.05, 0.08], [0, 0.085, 1.02]] });

const T = 0.17, book = [...box(-0.735, 0.75, -0.135, 0.135, -1.03, 1.03, "page"), ...box(-0.77, 0.79, 0.135, T, -1.07, 1.07, "cover"), ...box(-0.77, 0.79, -T, -0.135, -1.07, 1.07, "cover"), ...box(-0.77, -0.735, -0.135, 0.135, -1.07, 1.07, "cover")];
const flat = (x0, x1, z0, z1, color, y = T) => face([[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]], color, [0, y, 0]);
const BOOK = thing([...book, flat(-0.4, 0.42, -0.92, -0.62, "label"), flat(-0.4, 0.42, -0.92, -0.62, "label", -T), flat(-0.05, 0.05, -1.07, 1.07, "tape2"), flat(-0.77, 0.79, -0.05, 0.05, "tape0"), flat(-0.05, 0.05, -0.05, 0.05, "tape1"), ...box(-0.05, 0.05, -T, T, 1.07, 1.085, "tape1")],
    { size: 1.1, corners: [[-0.77, T, 1.07], [0.79, T, -1.07], [-0.77, T, -1.07]], words: [["TOP", [0.01, T, -0.77], [1, 0, 0], [0, 0, 1], 0.24], ["BACK", [0.01, -T, -0.77], [-1, 0, 0], [0, 0, 1], 0.24]] });

const grip = c => [...box(-0.46, 0.46, -0.15, 0.15, 0.12, 0.5, "metal"), ...lathe([[0.5, 0.26], [0.58, 0.26]], 14, "dark"), ...lathe([[0.58, 0.17], [1.02, 0.17]], 14, "metal"), ...pair(slab(0.28 - c, 0, 0.11, -0.72, 0.12), slab(0.46 - c, 0, 0.11, -0.72, 0.12), "metal"), ...pair(slab(0.235 - c, 0, 0.09, -0.7, -0.3), slab(0.28 - c, 0, 0.09, -0.7, -0.3), "dark"), ...box(-0.14, 0.14, 0.15, 0.25, 0.17, 0.43, "mark")];
const HAND = thing(grip(0), { size: 1, corners: [[-0.46, 0.11, -0.72], [0.46, 0.11, -0.72], [0, 0.17, 1.02]] }), SHUT = thing(grip(0.075), { size: 1 });
const BLOCK = thing([...box(-0.155, 0.155, -0.12, 0.12, -0.68, -0.32, "block")]);
export const THINGS = { plane: PLANE, book: BOOK, hand: HAND, shut: SHUT, block: BLOCK };

/* ---- the eye ---- */

/* az: degrees to the right of straight behind. el: degrees above the floor. k: pixels for a unit at the middle. */
export function camera(w, h, { az = 26, el = 27, dist = 8, k = 100, at = [0, 0, 0], mid = [0.5, 0.5] } = {}) {
    const a = az * RAD, e = el * RAD, d = [sin(a) * cos(e), sin(e), cos(a) * cos(e)], r = [cos(a), 0, -sin(a)], u = [-sin(a) * sin(e), cos(e), -cos(a) * sin(e)], x0 = w * mid[0], y0 = h * mid[1];
    return { w, h, d, r, u, k, eye: at.map((v, i) => v + d[i] * dist), see(p) { const q = minus(p, at), z = max(0.2, dist - dot(q, d)), s = k * dist / z; return [x0 + dot(q, r) * s, y0 - dot(q, u) * s, z]; } };
}

/* ---- paint ---- */

const TONES = {
    dark: { skin: [190, 203, 220], wing: [160, 176, 198], glass: [34, 52, 78], cover: [74, 96, 132], page: [226, 222, 208], label: [214, 222, 234], tape: [240, 226, 178], metal: [178, 190, 206], dark: [82, 94, 112], mark: [104, 178, 226], block: [222, 188, 120] },
    light: { skin: [150, 166, 190], wing: [124, 142, 170], glass: [40, 58, 86], cover: [84, 108, 148], page: [246, 242, 230], label: [236, 240, 246], tape: [252, 236, 178], metal: [150, 162, 180], dark: [78, 90, 110], mark: [44, 128, 184], block: [206, 164, 84] },
};
const LAMP = unit([-0.42, 0.86, 0.5]);
const hex = s => { const m = /^#([0-9a-f]{6})$/i.exec(s); return m ? [0, 2, 4].map(i => parseInt(m[1].slice(i, i + 2), 16)) : [255, 107, 44]; };
const rgb = (c, a = 1) => `rgba(${c.map(v => round(clamp(v, 0, 255))).join(",")},${a})`;
const trace = (g, pts) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };

/* A solid thing. hot: 0, 1 or 2, the strip that is in use now. big: larger than it was. */
export function solid(g, cam, name, q, c, { hot = -1, big = 1 } = {}) {
    const o = THINGS[name], tones = TONES[isLight() ? "light" : "dark"], eye = on(back(q.R), minus(cam.eye, q.p)).map(v => v / big), ember = hex(c.ember); g.lineJoin = "round"; g.lineWidth = 0.9;
    walk(o.tree, eye, f => {
        const n = on(q.R, f.n), key = f.color, tape = key.startsWith("tape") ? +key[4] : -1, base = tape >= 0 && tape === hot ? ember : tones[tape >= 0 || key === "tape" ? "tape" : key], b = 0.56 + 0.4 * max(0, dot(n, LAMP)) + 0.12 * max(0, dot(n, cam.d));
        g.fillStyle = g.strokeStyle = rgb(base.map(v => v * (tape === hot && tape >= 0 ? max(0.86, b) : b))); trace(g, f.v.map(v => cam.see(put(q, v, big)))); g.fill(); g.stroke();
    });
    for (const [t, at, right, down, size] of o.words || []) {
        const n = cross(down, right); if (dot(n, eye) <= dot(n, at)) continue;
        const p = cam.see(put(q, at, big)), x = cam.see(put(q, at.map((v, i) => v + right[i] * 0.01), big)), y = cam.see(put(q, at.map((v, i) => v + down[i] * 0.01), big)), m = g.getTransform();
        g.save(); g.transform((x[0] - p[0]) * size, (x[1] - p[1]) * size, (y[0] - p[0]) * size, (y[1] - p[1]) * size, p[0], p[1]); g.font = `700 100px ${FONT}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1d2a3d"; g.fillText(t, 0, 6); g.restore();
    }
}
/* The same thing as a glass one: where something is to go, or where it began. */
export function ghost(g, cam, name, q, color, { alpha = 0.13, line = 0.8, dash = null, big = 1 } = {}) {
    const o = THINGS[name], eye = on(back(q.R), minus(cam.eye, q.p)).map(v => v / big), seen = o.faces.filter(f => dot(f.n, eye) > f.d);
    g.save(); g.lineJoin = "round"; g.fillStyle = color; g.globalAlpha = alpha; g.beginPath(); for (const f of seen) f.v.map(v => cam.see(put(q, v, big))).forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.fill();
    g.globalAlpha = line; g.strokeStyle = color; g.lineWidth = 1.3; if (dash) g.setLineDash(dash); const n = v => v.map(t => round(t * 1e4)).join(), edges = new Map();
    for (const f of o.faces) f.v.forEach((a, i) => { const b = f.v[(i + 1) % f.v.length], k = [n(a), n(b)].sort().join("|"); (edges.get(k) || edges.set(k, { a, b, f: [] }).get(k)).f.push(f); });
    for (const { a, b, f } of edges.values()) { const s = f.map(x => dot(x.n, eye) > x.d); if (!s.some(Boolean) || (f.length > 1 && s.every(Boolean) && dot(f[0].n, f[1].n) > 0.75)) continue; const p = cam.see(put(q, a, big)), t = cam.see(put(q, b, big)); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(t[0], t[1]); g.stroke(); }
    g.restore();
}

/* The floor: squares of 5 cm that fade out, a shadow straight under a thing, and a line down to it. */
export function floor(g, cam, y, c, { reach = 2.5, step = 0.5, round: r = true } = {}) {
    const n = round(reach / step), line = (a, b, far) => { const p = cam.see(a), q = cam.see(b), t = clamp(1 - far / (reach * 1.02), 0, 1); if (t <= 0.02) return; g.globalAlpha = r ? min(1, t * 1.6) : 1; g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); };
    g.save(); g.strokeStyle = c.line2; g.lineWidth = 1; for (let i = -n; i <= n; i++) for (let j = -n; j < n; j++) { const a = i * step, b = j * step, m = b + step / 2, far = r ? hypot(a, m) : 0; line([a, y, b], [a, y, b + step], far); line([b, y, a], [b + step, y, a], far); } g.restore();
}
export function shadow(g, cam, name, q, y, { alpha, big = 1, color = "#000", dash = null } = {}) {
    const o = THINGS[name]; g.save(); g.globalAlpha = alpha ?? (isLight() ? 0.13 : 0.42); g.fillStyle = color; g.beginPath();
    for (const f of o.faces) { if (on(q.R, f.n)[1] <= 0.001) continue; f.v.map(v => { const p = put(q, v, big); return cam.see([p[0], y, p[2]]); }).forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); } g.fill(); g.restore();
}
export function plumb(g, cam, p, y, color) { const a = cam.see(p), b = cam.see([p[0], y, p[2]]); g.save(); g.strokeStyle = g.fillStyle = color; g.globalAlpha = 0.75; g.lineWidth = 1.2; g.setLineDash([3, 4]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]); g.beginPath(); g.ellipse(b[0], b[1], 4, 2.6, 0, 0, 7); g.fill(); g.restore(); }

/* ---- the handles: a double arrow for each slide, a ring for each turn ---- */

export const RING = 1.27, REACH = [1.42, 1.78];
const AXIS = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], AROUND = [[[0, 1, 0], [0, 0, 1]], [[0, 0, 1], [1, 0, 0]], [[1, 0, 0], [0, 1, 0]]];
const onRing = (a, t, r = RING) => { const [u, v] = AROUND[a], c = cos(t) * r, s = sin(t) * r; return [0, 1, 2].map(i => u[i] * c + v[i] * s); };
/* Where the ring comes closest to the eye. */
const nearest = (cam, q, a) => { const d = on(back(q.R), minus(cam.eye, q.p)), [u, v] = AROUND[a]; return atan2(dot(d, v), dot(d, u)); };
function head(g, x, y, ux, uy, size) { g.beginPath(); g.moveTo(x + ux * size, y + uy * size); g.lineTo(x - ux * size * 0.35 - uy * size * 0.62, y - uy * size * 0.35 + ux * size * 0.62); g.lineTo(x - ux * size * 0.35 + uy * size * 0.62, y - uy * size * 0.35 - ux * size * 0.62); g.closePath(); g.fill(); }

/* ways: which handles there are. hot: the one in use or under the finger. way: 1 or -1, when only one direction goes on now. far: the part behind the thing, near: the part before it. */
export function handles(g, cam, q, c, { ways = WAYS.map(w => w.id), hot = null, way = 0, part = "near" } = {}) {
    g.save(); g.lineCap = "round"; const mid = cam.see(q.p)[2];
    for (const w of [...ways].sort((a, b) => (a === hot) - (b === hot)).map(id => WAY[id])) {
        const is = w.id === hot, color = is ? c.ember : c.text2, a = w.axis, wide = is ? 4 : 2; g.strokeStyle = g.fillStyle = color;
        if (w.kind === "turn") {
            const pts = Array.from({ length: 73 }, (_, i) => cam.see(put(q, onRing(a, i / 36 * PI)))), t0 = nearest(cam, q, a);
            for (let i = 0; i < 72; i++) { const front = (pts[i][2] + pts[i + 1][2]) / 2 <= mid; if (front !== (part === "near")) continue; g.globalAlpha = front ? (is ? 1 : 0.8) : is ? 0.5 : 0.3; g.lineWidth = front ? wide : wide * 0.7; g.beginPath(); g.moveTo(pts[i][0], pts[i][1]); g.lineTo(pts[i + 1][0], pts[i + 1][1]); g.stroke(); }
            if (part === "near") for (const s of [1, -1]) { if (is && way && s !== way * w.sign) continue; const t = t0 + s * 0.8, p = cam.see(put(q, onRing(a, t))), e = cam.see(put(q, onRing(a, t + s * 0.04))), l = hypot(e[0] - p[0], e[1] - p[1]) || 1; g.globalAlpha = is ? 1 : 0.8; head(g, p[0], p[1], (e[0] - p[0]) / l, (e[1] - p[1]) / l, is ? 15 : 9); }
        } else for (const s of [1, -1]) {
            const p = cam.see(put(q, AXIS[a].map(v => v * s * REACH[0]))), e = cam.see(put(q, AXIS[a].map(v => v * s * REACH[1]))), front = e[2] <= mid; if (front !== (part === "near") || (is && way && s !== way * w.sign)) continue;
            const l = hypot(e[0] - p[0], e[1] - p[1]) || 1, ux = (e[0] - p[0]) / l, uy = (e[1] - p[1]) / l, b = is ? 15 : 10; g.globalAlpha = is ? 1 : front ? 0.8 : 0.5; g.lineWidth = wide; if (l > b * 0.6) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(e[0] - ux * b * 0.5, e[1] - uy * b * 0.5); g.stroke(); } head(g, e[0], e[1], ux, uy, b);
        }
    }
    g.restore();
}
/* The names of the turns at their rings, or the one name that is in use. */
export function names(g, cam, q, c, { ways, hot = null, size = 15 }) {
    const taken = [], put1 = (text, x, y, color) => { g.font = `600 ${size}px ${FONT}`; const w = g.measureText(text).width, b = [x - w / 2 - 4, y - size * 0.62, x + w / 2 + 4, y + size * 0.62]; if (b[0] < 4 || b[2] > cam.w - 4 || b[1] < 4 || b[3] > cam.h - 4 || taken.some(t => t[0] < b[2] && t[2] > b[0] && t[1] < b[3] && t[3] > b[1])) return false; taken.push(b); g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 5; g.strokeStyle = c.field; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); return true; };
    const m = cam.see(q.p), list = [...ways].sort((a, b) => (b === hot) - (a === hot));
    for (const id of list) {
        const w = WAY[id], color = id === hot ? c.emberText : c.text2; if (w.kind === "slide" && id !== hot) continue;
        if (w.kind === "turn") {                                    // on the near half of the ring, where the other handles are far
            const t0 = nearest(cam, q, w.axis), others = ways.filter(k => k !== id).flatMap(k => { const o = WAY[k]; return o.kind === "turn" ? Array.from({ length: 24 }, (_, i) => cam.see(put(q, onRing(o.axis, i / 12 * PI)))) : [1, -1].flatMap(d => [0, 0.25, 0.5, 0.75, 1].map(e => cam.see(put(q, AXIS[o.axis].map(v => v * d * (1.3 + e * 0.6)))))); });
            g.font = `600 ${size}px ${FONT}`; const wide = g.measureText(w.name).width, spots = [0, 0.4, -0.4, 0.75, -0.75, 1.05, -1.05, 1.35, -1.35].map(d => { const p = cam.see(put(q, onRing(w.axis, t0 + d))), l = hypot(p[0] - m[0], p[1] - m[1]) || 1, ux = (p[0] - m[0]) / l, uy = (p[1] - m[1]) / l, r = 10 + abs(ux) * wide * 0.5 + abs(uy) * size * 0.6, x = p[0] + ux * r, y = p[1] + uy * r; return { x, y, free: min(60, ...others.map(o => hypot(max(0, abs(o[0] - x) - wide / 2), o[1] - y))) + min(l, 1.2 * cam.k) * 0.5 }; }).sort((a, b) => b.free - a.free);
            for (const p of spots) if (put1(w.name, p.x, p.y, color)) break;
        }
        else for (const [s, t] of [[1, w.more], [-1, w.less]]) { const p = cam.see(put(q, AXIS[w.axis].map(v => v * s * w.sign * (REACH[1] + 0.3)))); put1(t, p[0], p[1], color); }
    }
}

/* The handle under a finger, or null. reach: how far off it may be, in pixels. */
export function touch(cam, q, x, y, ways, reach = 14) {
    let best = null, off = reach; const near = (px, py, id, more, depth) => { const d = hypot(px - x, py - y) + depth; if (d < off) { off = d; best = { id, ...more }; } }, mid = cam.see(q.p)[2];
    for (const id of ways) { const w = WAY[id];
        if (w.kind === "turn") for (let i = 0; i < 120; i++) { const t = i / 60 * PI, p = cam.see(put(q, onRing(w.axis, t))); near(p[0], p[1], id, { t }, p[2] > mid ? reach * 0.4 : 0); }
        else for (const s of [1, -1]) for (let i = 0; i <= 8; i++) { const t = s * (REACH[0] - 0.1 + i / 8 * (REACH[1] - REACH[0] + 0.25)), p = cam.see(put(q, AXIS[w.axis].map(v => v * t))); near(p[0], p[1], id, { t }, -2); } }
    return best;
}
/* Where a handle is best taken: a place in the picture on the near part of its ring, or at its arrow that comes toward the eye. */
export function middle(cam, q, id) {
    const w = WAY[id]; if (w.kind === "slide") return [1, -1].map(s => cam.see(put(q, AXIS[w.axis].map(v => v * s * (REACH[0] + REACH[1]) / 2)))).sort((a, b) => a[2] - b[2])[0];
    const t0 = nearest(cam, q, w.axis); return [0.55, -0.55, 0.3, -0.3, 0.9, -0.9].map(d => cam.see(put(q, onRing(w.axis, t0 + d)))).find(p => touch(cam, q, p[0], p[1], WAYS.map(k => k.id))?.id === id);
}
/* How far a handle goes when the finger moves by dx, dy: units of 10 cm or degrees, plus is "more". */
export function pull(cam, q, hold, dx, dy) {
    const w = WAY[hold.id], turn = w.kind === "turn", at = t => cam.see(put(q, turn ? onRing(w.axis, t) : AXIS[w.axis].map(v => v * t))), e = turn ? 0.02 : 0.05, a = at(hold.t - e), b = at(hold.t + e), v = [(b[0] - a[0]) / (2 * e), (b[1] - a[1]) / (2 * e)], l = max(v[0] ** 2 + v[1] ** 2, (cam.k * (turn ? 0.45 : 0.4)) ** 2), s = (dx * v[0] + dy * v[1]) / l;
    return w.sign * (turn ? s / RAD : s);
}

/* ---- smaller pictures ---- */

export function word(g, text, x, y, color, field, size = 15, align = "center", weight = 600) { g.font = `${weight} ${size}px ${FONT}`; g.textAlign = align; g.textBaseline = "middle"; g.lineJoin = "round"; g.lineWidth = 5; g.strokeStyle = field; g.strokeText(text, x, y); g.fillStyle = color; g.fillText(text, x, y); }
