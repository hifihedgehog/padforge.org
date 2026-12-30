/* The numbers of the reaction lab, without a page: the rules, what is said about a group of tries, how two groups are compared, the
   machine's part of a time, and the example data that the printed key knows. */

import { summary } from "../lib/chart.js";

export const EARLY = 100;                                       // milliseconds. A press before that is a guess and doesn't count
export const LATE = 2000;                                       // nobody pressed: the signal ends
export const FAR = 1.5;                                         // boxes. A try farther than that from the box is an outlier

/* What a signal is called. key: how the address says it. */
export const SIGNALS = { flash: "Flash", tone: "Tone", buzz: "Buzz", two: "Two lamps" };

/* How long until the signal comes, from 1.2 to 3.5 seconds, so that nobody can guess it. r: a number from 0 to 1. */
export const wait = r => 1200 + 2300 * r;

/* The machine's part, in milliseconds, for the example data. A screen that draws 60 pictures a second needs 16.7 for one. A tone in
   Chrome on Windows 10 came 73 after the picture, the middle of five programs that were measured (44 to 99). A large rumble motor needs
   58 before a hand feels it. */
export const PICTURE = 17, TONE_AFTER = 73, MOTOR = 58;
export const MACHINE = { flash: PICTURE, two: PICTURE, tone: PICTURE + TONE_AFTER, buzz: MOTOR };

/* What counts: a time in whole milliseconds, or the reason why it doesn't. */
export function judge(ms, right = true) {
    if (ms === null || ms < EARLY) return "too early";
    return right ? null : "wrong side";
}

/* A group of tries, described. The quartiles are the middles of the faster and the slower half, as schools teach it. drop: leave the
   outliers out and describe what is left. */
export function describe(times, drop = false) {
    const s = summary(times), box = s.q3 - s.q1, low = s.q1 - FAR * box, high = s.q3 + FAR * box;
    const far = times.length < 5 ? [] : times.filter(t => t < low || t > high).sort((a, b) => a - b), near = times.filter(t => !far.includes(t));
    if (drop && far.length) return { ...describe(near), far: [], left: far };
    return { ...s, box, low, high, far, left: [], from: Math.min(...near), to: Math.max(...near) };
}

/* Two groups. The gap between the medians is measured in boxes, the longer one of the two. Under half a box the tries don't show a
   difference, over one box the groups differ, and between that nobody can tell without more tries. Times are whole milliseconds, so no
   box counts as shorter than one. */
export function compare(a, b) {
    const gap = Math.abs(a.median - b.median), box = Math.max(a.box, b.box, 1), boxes = gap / box;
    return { gap, box, boxes, says: boxes < 0.5 ? "same" : boxes <= 1 ? "more" : "differ", first: a.median === b.median ? null : a.median < b.median ? 0 : 1 };
}

/* The signals from the fastest to the slowest. rows: [{ signal, time }]. */
export const order = rows => [...rows].sort((p, q) => p.time - q.time).map(r => r.signal);

/* How far a line of milliseconds has to reach, and where one for a few groups begins. */
export const reach = times => Math.max(600, Math.ceil((Math.max(0, ...times) + 40) / 100) * 100);
export function around(times) {
    const lo = Math.min(...times), hi = Math.max(...times), step = hi - lo > 700 ? 200 : hi - lo > 320 ? 100 : 50;
    return { min: Math.max(0, Math.floor((lo - 8) / step) * step), max: Math.ceil((hi + 8) / step) * step, step };
}

/* Made-up tries of one person, in the order in which they were played. 68 is a false start and 402 an outlier. */
export const EXAMPLE = [
    { name: "Right hand", signal: "flash", all: [251, 231, 402, 240, 68, 268, 225, 247, 212, 259, 238] },
    { name: "Left hand", signal: "flash", all: [261, 244, 289, 228, 255, 272, 236, 250, 280, 219] },
    { name: "Buzz", signal: "buzz", all: [286, 254, 271, 312, 247, 266, 297, 236, 278, 261] },
    { name: "Tone", signal: "tone", all: [294, 321, 268, 283, 338, 276, 302, 255, 310, 289] },
];
export const exampleGroups = () => EXAMPLE.map(g => ({ name: g.name, signal: g.signal, all: g.all.map(ms => ({ ms, note: judge(ms) })) }));
export const times = g => g.all.filter(t => !t.note).map(t => t.ms);
