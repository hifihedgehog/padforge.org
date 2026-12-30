/* The numbers of the drift lab, without a page, so that Node can work them out too.

   A practice controller at rest gives the same readings to every class. Its first resting place is its home. After a push
   it comes to rest somewhere else, and that place is always the same as well. So the answer key knows what is measured. */

import { practiceSet, stream, bell } from "../lib/practice.js";

export const COUNT = 200, GAP = 10, GROUP = 10;                 // readings in a cloud, milliseconds between two, readings in one average
const SERIES = 131188697;                                             // which of the endless streams. Picked so that the sheet's ten readings come out even

const model = id => practiceSet().find(m => m.id === id);

/* Where a practice controller stands after it was let go for the place-th time. */
export function restAt(id, place = 1, series = SERIES) {
    const m = model(id), r = stream(`${series} ${id} rests ${place}`);
    return m.off.map(v => place > 1 ? v + bell(r) * m.settle : v);
}

/* 200 readings at that place. turn: the first time they are taken there, the second and so on. */
export function readings(id, place = 1, turn = 1, series = SERIES) {
    const m = model(id); m.off = restAt(id, place, series); m.r = stream(`${series} ${id} reads ${place} ${turn}`);
    return Array.from({ length: COUNT }, () => m.one(0, 0));
}

const mean = (a, f = v => v) => a.reduce((s, v) => s + f(v), 0) / a.length;
export const far = p => Math.hypot(p[0], p[1]);

/* A cloud in five numbers. The center is the mean of all readings, the offset its distance from (0, 0). The spread is the
   mean distance of the readings from the center, or with "sd" the standard deviation of both directions put together. */
export function measure(points, how = "mad") {
    const x = mean(points, p => p[0]), y = mean(points, p => p[1]), n = points.length;
    const spread = how === "sd" ? Math.sqrt(points.reduce((s, p) => s + (p[0] - x) ** 2 + (p[1] - y) ** 2, 0) / (2 * (n - 1))) : mean(points, p => Math.hypot(p[0] - x, p[1] - y));
    return { n, x, y, offset: Math.hypot(x, y), spread, far: Math.max(...points.map(far)) };
}

/* The same for one number of each reading, as on a dot plot. */
export function along(values, how = "mad") {
    const m = mean(values), n = values.length;
    return { n, mean: m, spread: how === "sd" ? Math.sqrt(values.reduce((s, v) => s + (v - m) ** 2, 0) / (n - 1)) : mean(values, v => Math.abs(v - m)), low: Math.min(...values), high: Math.max(...values) };
}

/* A dot plot: each value goes to the nearest column and stands on the dots that are there. [[column, 1, 2, 3, ...]] in the order of the values. */
export function stack(values, width) {
    const high = new Map();
    return values.map(v => { const k = Math.round(v / width), n = (high.get(k) || 0) + 1; high.set(k, n); return [k * width, n]; });
}

/* Readings that a dead zone lets through. */
export const out = (points, zone) => points.filter(p => far(p) > zone).length;

/* The smallest dead zone in hundredths that lets none of them through. */
export const enough = points => Math.ceil(Math.max(...points.map(far)) * 100 - 1e-9) / 100;

/* The three repairs. Each one says where every single reading goes, so that a picture can move it there. */
export const average = (points, group = GROUP) => points.map((_, i) => { const a = Math.floor(i / group) * group, g = points.slice(a, a + group); return [mean(g, p => p[0]), mean(g, p => p[1])]; });
export const shift = (points, [x, y]) => points.map(p => [p[0] - x, p[1] - y]);
export const cut = (points, zone) => points.map(p => far(p) > zone ? p : [0, 0]);

/* fix: { average: true, center: [x, y], zone: 0.07 }. The order is the one a controller would use. */
export function repair(points, { average: a, center, zone = 0 } = {}) {
    let p = a ? average(points) : points;
    if (center) p = shift(p, center);
    return zone ? cut(p, zone) : p;
}

/* What the block on the floor gets from the stick: nothing inside the dead zone, everything outside. */
export const through = (x, y, zone) => Math.hypot(x, y) > zone ? [x, y] : [0, 0];
