/* The two dots lab without a page: a camera, two lights, and what a program can work out from two points.

   Lengths are in meters. x runs to the right and y up as the player sees it, z from the TV toward the player, and the middle
   of the bar is 0, 0, 0. The picture is counted in points, 0 to 1,023 to the right and 0 to 767 up.

   The camera's numbers were measured on one remote by the people of a wiki (wiibrew.org/wiki/Wiimote), so all of this is
   "about": 1,024 points across for about 33 degrees, and 20 cm between the middles of the two groups of lights. */

import { stream } from "../lib/practice.js";

const RAD = Math.PI / 180;
export const WIDE = 1024, HIGH = 768, BAR = 0.2, HALF = 16.5;
export const DEPTH = WIDE / 2 / Math.tan(HALF * RAD);               // 1,728 points: as far behind the lens lies the picture
export const K = DEPTH * BAR;                                       // 345.7: distance in meters times points between the dots
const CENTER = [511.75, 383.75];                                    // no hand is exact. From here the rounded gap is right at every half meter

export const LIGHTS = { left: [-BAR / 2, 0, 0], right: [BAR / 2, 0, 0], lamp: [-0.5, 0.18, 0] };
export const HOME = { x: 0, y: 0, d: 2, yaw: 0, pitch: 0, roll: 0 };
export const LIMITS = { x: [-1.2, 1.2, 0.05], y: [-0.8, 0.8, 0.05], d: [0.3, 5, 0.05], yaw: [-16, 16, 0.5], pitch: [-12, 12, 0.5], roll: [-90, 90, 1] };

/* Where a place in the room lands in the picture. pose: where the remote is and how it is turned, in degrees: yaw to the
   right, pitch up, roll to the right as the player sees it. */
export function project(pose, [qx, qy, qz]) {
    const a = pose.yaw * RAD, b = pose.pitch * RAD, c = pose.roll * RAD, sa = Math.sin(a), ca = Math.cos(a), sb = Math.sin(b), cb = Math.cos(b), sc = Math.sin(c), cc = Math.cos(c);
    const v = [qx - pose.x, qy - pose.y, qz - pose.d], dot = w => v[0] * w[0] + v[1] * w[1] + v[2] * w[2];
    const ahead = dot([sa * cb, sb, -ca * cb]), right = dot([ca, 0, sa]), up = dot([-sa * sb, cb, ca * sb]);
    if (ahead <= 0.01) return null;                                 // behind the camera
    return [CENTER[0] + DEPTH * (right * cc - up * sc) / ahead, CENTER[1] + DEPTH * (up * cc + right * sc) / ahead];
}

/* The points that the camera reports, whole numbers, or null for a light that is outside of the picture. */
export function see(pose, names = ["left", "right"]) {
    return names.map(n => { const p = project(pose, LIGHTS[n]); if (!p) return null; const q = p.map(v => Math.round(v)); return q[0] < 0 || q[0] >= WIDE || q[1] < 0 || q[1] >= HIGH ? null : q; });
}

export const across = (a, b) => b[0] - a[0], up = (a, b) => b[1] - a[1];
export const gap = (a, b) => Math.hypot(across(a, b), up(a, b));
export const twist = (a, b) => Math.atan2(up(a, b), across(a, b)) / RAD;
export const middle = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
export const distance = points => K / points;
export const flip = ([x, y]) => [WIDE - 1 - x, HIGH - 1 - y];       // the picture runs the other way, so the program turns it around
export const sees = d => 2 * d * Math.tan(HALF * RAD);              // meters of wall across the whole picture

/* What the lab's little program makes of the points it gets. Its rule is ours and stands on the screen: it takes the two
   points that are farthest left and trusts that they are the two ends of the bar. */
export function believe(points) {
    const seen = points.filter(Boolean).sort((p, q) => p[0] - q[0]);
    if (!seen.length) return { n: 0, pair: [], aim: null, distance: null, twist: null };
    if (seen.length === 1) return { n: 1, pair: seen, aim: flip(seen[0]), distance: null, twist: null };
    const [a, b] = seen; return { n: seen.length, pair: [a, b], middle: middle(a, b), aim: flip(middle(a, b)), gap: gap(a, b), distance: distance(gap(a, b)), twist: twist(a, b) };
}

/* The turn of the hand that puts the pointer on a place of the screen, from the middle of the room. */
export const aimAt = ([sx, sy], roll = 0) => { const [mx, my] = flip([sx, sy]), c = roll * RAD, h = -(mx - CENTER[0]) / DEPTH, v = -(my - CENTER[1]) / DEPTH, r = h * Math.cos(c) + v * Math.sin(c), u = v * Math.cos(c) - h * Math.sin(c); return { yaw: Math.atan(r) / RAD, pitch: Math.atan(u * Math.cos(Math.atan(r))) / RAD }; };

/* ---- questions, always the same for the same word ---- */

const pick = (r, list) => list.splice(Math.floor(r() * list.length), 1)[0];
/* Five distances in quarter meters, with the room hidden. */
export function farAway(code) { const r = stream("far " + code), l = Array.from({ length: 16 }, (_, i) => 1 + i / 4); return Array.from({ length: 5 }, () => pick(r, l)); }
/* Five twists of 10 to 60 degrees with a distance, so that the gap is another one each time. */
export function twisted(code) { const r = stream("twist " + code), l = [12, 18, 24, 30, 35, 40, 45, 52, 58]; return Array.from({ length: 5 }, (_, i) => ({ roll: pick(r, l) * (r() < 0.5 ? -1 : 1), d: 1.25 + Math.floor(r() * 7) / 4, yaw: Math.round(r() * 10) - 5, pitch: Math.round(r() * 6) - 3 })); }
/* Five rings on the screen. No two in a row are close together. */
export function rings(code) { const r = stream("rings " + code), o = []; while (o.length < 5) { const p = [Math.round(170 + r() * 680), Math.round(130 + r() * 510)]; if (!o.length || Math.hypot(p[0] - o.at(-1)[0], p[1] - o.at(-1)[1]) > 260) o.push(p); } return o; }
/* Two dots to work with on paper. Their middle has whole numbers. */
export function twoDots(code) { const r = stream("dots " + code); return Array.from({ length: 4 }, () => { const w = 2 * Math.round(40 + r() * 60), h = 2 * Math.round(r() * 20 - 10), x = Math.round(150 + r() * 500), y = Math.round(150 + r() * 440); return [[x, y], [x + w, y + h]]; }); }

/* ---- photos ---- */

/* Practice photos of one wall with two paper dots, 20 cm apart. Made up: a phone with 4,000 points across, held by hand at 1,
   2, 3, 4 and 5 meters. points: from the middle of one dot to the middle of the other. at: their middle. angle: how crooked. */
export const PHOTO = { wide: 4000, high: 3000, list: [
    { d: 1, points: 578, at: [2080, 1590], angle: 0.9 }, { d: 2, points: 291, at: [1930.5, 1450], angle: -1.4 }, { d: 3, points: 192, at: [2110, 1610], angle: 0.6 },
    { d: 4, points: 145, at: [1880.5, 1520], angle: 1.7 }, { d: 5, points: 116, at: [2060, 1480], angle: -0.8 }] };
/* The two dots of a practice photo, in its points, counted from the left and from the bottom. */
export function ends(p) { const c = Math.cos(p.angle * RAD) * p.points / 2, s = Math.sin(p.angle * RAD) * p.points / 2; return [[p.at[0] - c, p.at[1] - s], [p.at[0] + c, p.at[1] + s]]; }
