/* The numbers of the wobble lab, without a page: how hard a turning weight pushes, what a recording of it looks like, which
   wishes a motor can meet, and how a line through zero fits. */

import { stream, bell } from "../lib/practice.js";

export const omega = f => 2 * Math.PI * f;                                              // turns in a second to radians in a second
export const push = (g, mm, f) => g / 1000 * (mm / 1000) * omega(f) ** 2;               // newtons, from grams, millimeters and turns in a second
export const swing = (g, n, f) => n / (g / 1000 * omega(f) ** 2) * 1000;                // the same rule asked the other way: how far a weight swings for that push, in millimeters
export const weight = (n, mm, f) => n / (mm / 1000 * omega(f) ** 2) * 1000;             // and how heavy it has to be, in grams

export const SLOW = 60;                                                                 // one second takes a minute here

/* Three parts that shake. 40 turns a second is what a motor maker's data sheet gives for a motor of the size used in
   controllers (24 mm, 2,400 turns a minute). 10 g and 5 mm are round numbers of ours. With them the push is 3.2 N, and the
   shake on the same data sheet, 0.64 g from peak to peak on a sled of 1 kg, takes 3.1 N. The small motor and the shaker are
   examples of ours. can: half the width of the housing. from, to: the turns that can be set. most: the widest swing. */
export const PARTS = {
    large: { id: "large", name: "Large motor", pad: "dualshock", g: 10, mm: 5, f: 30, from: 5, to: 50, can: 12.2, weights: { min: 0.5, max: 20, step: 0.5, digits: 1 } },
    small: { id: "small", name: "Small motor", pad: "dualshock", g: 1, mm: 3, f: 60, from: 20, to: 170, can: 8, weights: { min: 0.05, max: 3, step: 0.05, digits: 2 } },
    shaker: { id: "shaker", name: "Shaker", pad: "dualsense", g: 1, mm: 1.5, f: 60, from: 20, to: 170, most: 3 },
};

/* A half disc balances 4R/3π from its straight side, so the one drawn for a radius r reaches out to 2.36 r. */
export const reach = mm => mm * 3 * Math.PI / 4;

/* What a game wants the hand to feel: shakes in a second and newtons. The first three can be met by one of the two motors. */
export const WISHES = [
    { id: "truck", name: "Truck", f: 40, n: 3, feel: "strong and slow" },
    { id: "rain", name: "Rain", f: 80, n: 0.75, feel: "weak, and twice as fast" },
    { id: "drill", name: "Drill", f: 160, n: 3, feel: "strong and fast" },
    { id: "fly", name: "Fly", f: 160, n: 0.75, feel: "weak and fast" },
];
export const meets = (wish, f, n) => Math.abs(f - wish.f) <= 2.5 && Math.abs(n - wish.n) <= 0.2;

/* A recording of a controller that shakes on a table, half a second long, made from a word: the same word, the same recording.
   The turns are whole numbers for half a second (or a tenth, for the small motor), so a count comes out even. */
export const TURNS = { large: [32, 34, 36, 38, 42, 44, 46, 48], small: [130, 140, 150, 170, 180, 190] };
export const RATE = 4000, LENGTH = 0.5;
export function recording(word = "table", part = "large") {
    const r = stream(`wobble ${part} ${String(word).trim().toLowerCase()}`), f = TURNS[part][Math.floor(r() * TURNS[part].length)], start = 0.15 + r() * 0.7, slow = r() * 2 * Math.PI, sharp = 1.3;
    const lo = Math.exp(-sharp), hi = Math.exp(sharp), points = [];
    for (let i = 0; i <= RATE * LENGTH; i++) {
        const t = i / RATE, a = 2 * Math.PI * (f * t - start), knock = 2 * (Math.exp(sharp * Math.cos(a)) - lo) / (hi - lo) - 1;
        points.push([t, knock * (0.88 + 0.1 * Math.sin(slow + 2 * Math.PI * 3.1 * t)) + bell(r) * 0.035]);
    }
    return { word, part, f, start, points, peaks: Array.from({ length: Math.ceil(f * LENGTH) + 1 }, (_, i) => (i + start) / f).filter(t => t <= LENGTH) };
}

/* What a typed answer tells about the way it was found. from and to are the two lines, in seconds. */
export function judge(answer, f, from, to) {
    const time = Math.abs(to - from), n = f * time, near = (a, b, e) => Math.abs(a - b) <= e;
    if (near(answer, f, f * 0.03)) return "right";
    if (near(answer, n, 1.2)) return "count";                                           // the count itself, not divided by the time
    if (n > 2 && near(answer * time, n + 1, 0.4)) return "peaks";                       // counted the peaks, one more than there are gaps
    if (near(answer, f * 60, f * 3)) return "minute";
    if (near(answer, 2 * f, f * 0.07) || near(answer, f / 2, f * 0.04)) return "twice";
    return "no";
}

/* How far the worst point is from a line through zero, F = slope · ω^power. */
export const worst = (points, slope, power) => Math.max(...points.map(([f, n]) => Math.abs(n - slope * omega(f) ** power)));

/* How far a case that nothing holds goes to each side, in millimeters. The point where everything balances stays where it is,
   so it is the same at every speed. all: the weight of the controller with its motor, in grams. */
export const sway = (g, mm, all) => g * mm / all;
