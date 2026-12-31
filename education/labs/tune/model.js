/* The numbers of the tune lab, without a page, so that Node can test them. A note is a whole number from 0 to 127. One more is
   a half step up, and 12 more swing twice as many times a second. */

/* From each note of the scale to the next one. */
export const STEPS = [2, 2, 1, 2, 2, 2, 1], PLACES = 13;
/* The eight buttons, in the order in which PadForge gives them their first notes. */
export const PADS = [["a", "A"], ["b", "B"], ["x", "X"], ["y", "Y"], ["lb", "LB"], ["rb", "RB"], ["back", "Back"], ["start", "Start"]];

export const hz = n => 440 * 2 ** ((n - 69) / 12);
export const steps = list => list.slice(1).map((n, i) => n - list[i]);
export const scale = (from = 60) => STEPS.reduce((l, s) => [...l, l.at(-1) + s], [from]);
export const isScale = list => list.length === 8 && steps(list).join() === STEPS.join();
/* How many of these notes belong to the scale that starts at the first bar. */
export const inScale = (list, from) => list.filter(n => scale(from).includes(n)).length;
export const bars = from => Array.from({ length: PLACES }, (_, i) => from + i);
/* How long a steel bar is, as a part of the first one. A bar half as long swings four times as fast, so an octave takes 0.71 of it. */
export const long = (n, from) => 2 ** ((from - n) / 24);

/* ---- a tune is a row of numbers. "-" holds the note before it for one place more ---- */

export const LOW = 36, HIGH = 96, MOST = 32, HOLD = "-";
export const MYSTERY = [64, 64, 65, 67, 67, 65, 64, 62, 60, 60, 62, 64, 64, 62, 62, HOLD];

/* What somebody types. wrong is the first word that is no note. */
export function readTune(text) {
    const list = []; let wrong = null;
    for (const t of String(text || "").split(/[\s,;.]+/).filter(Boolean)) {
        if (/^[-\u2013\u2014\u2212]+$/.test(t)) { if (list.length) list.push(...Array(t.length).fill(HOLD)); continue; }
        const n = t.match(/^\d+(?:-\d+)*$/) ? t.split("-").map(Number) : [];
        if (!n.length || n.some(q => q < LOW || q > HIGH)) { wrong ??= t; continue; }
        list.push(...n);
    }
    return { list: list.slice(0, MOST), wrong, more: Math.max(0, list.length - MOST) };
}
export const writeTune = list => list.join(" ");
/* The notes of a tune with their place and their length. */
export function voices(list) {
    const out = [];
    list.forEach((t, i) => { if (t === HOLD) { if (out.length) out.at(-1).len += 1; } else out.push({ n: t, at: i, len: 1 }); });
    return out;
}

/* Somebody plays a tune from its numbers. hit(n) says what this note was: "right", "other", "end" for the last right one, "over". */
export function follow(list) {
    const want = voices(list); let at = 0, other = 0;
    return {
        want, get at() { return at; }, get other() { return other; }, get next() { return want[at]?.n; }, get done() { return at >= want.length; },
        hit(n) { if (at >= want.length) return "over"; if (n !== want[at].n) { other += 1; return "other"; } at += 1; return at === want.length ? "end" : "right"; },
    };
}

/* ---- what goes through the cable: three numbers for each press and three when the button comes up ---- */

export const message = (n, down) => down ? [144, n, 127] : [128, n, 0];
/* A start with the strength 0 is an end too. Everything that is no note gives null. */
export function meaning([a, n, v]) {
    const kind = a & 0xf0; if (kind !== 0x90 && kind !== 0x80) return null;
    return { n, v, on: kind === 0x90 && v > 0 };
}
