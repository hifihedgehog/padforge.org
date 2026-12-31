/* The numbers of the years lab: which controllers stand in which table, how they are counted, and the line through them.
   Years and counts come from the museum. The rule: each separate part that a hand can work is 1. A cross is 1, a stick is 1,
   and the press of a stick is 1 more. */

import { PADS, by } from "../lib/museum.js";
import { fit } from "../lib/chart.js";

/* Names that fit beside a dot. */
export const NAME = {
    cx40: "Atari joystick", paddle: "Atari paddle", intellivision: "Intellivision", vectrex: "Vectrex", atari5200: "Atari 5200", nes: "NES", genesis: "Genesis", snes: "Super NES",
    playstation: "PlayStation", n64: "Nintendo 64", dualshock: "DualShock", dreamcast: "Dreamcast", duke: "First Xbox", xbox360: "Xbox 360", wii: "Wii Remote", ds4: "DualShock 4",
    steam2015: "Steam Controller", dualsense: "DualSense", access: "Access", nano: "Xbox Nano",
};

const SPARE = ["atari5200", "ds3", "nano"], OFF = ["intellivision", "wii", "access"];
export const TABLES = { a: PADS.filter(p => p.count && !SPARE.includes(p.id)).map(p => p.id) };
TABLES.b = TABLES.a.filter(id => !OFF.includes(id));
export const FIRST = 1977, LAST = 2026, PLUS = "atari5200", TEST = "nano";

/* What was counted, in words. "As DualShock 4, and a mute button" gets the words of the other controller. */
export const parts = id => by(id).count.what.replace(/^as (DualShock 4|DualShock|Xbox 360)/, (_, n) => parts({ "DualShock 4": "ds4", DualShock: "dualshock", "Xbox 360": "xbox360" }[n]));
const crossed = id => /^cross\b/.test(parts(id)), presses = id => +(parts(id).match(/(\d) presses/)?.[1] || /its press/.test(parts(id)));

/* rule: { cross: 1 or 4, press: true or false } */
export const things = (id, { cross = 1, press = true } = {}) => by(id).count.inputs + (crossed(id) ? cross - 1 : 0) - (press ? 0 : presses(id));
export const dots = (ids, rule) => ids.map(id => ({ id, x: by(id).year, y: things(id, rule) }));

/* The line of least squares. start is its height in 1977, slope the rise in one year, off the mean distance of the dots. */
export function best(list) {
    const { slope, start, r2 } = fit(list.map(d => [d.x - FIRST, d.y])), at = x => start + slope * (x - FIRST);
    return { slope, start, r: Math.sign(slope) * Math.sqrt(r2), at, off: miss(list, at) };
}
export const miss = (list, at) => list.reduce((s, d) => s + Math.abs(d.y - at(d.x)), 0) / list.length;
/* A line laid by its two ends, in 1977 and in 2026. */
export const laid = (left, right) => x => left + (right - left) * (x - FIRST) / (LAST - FIRST);

/* Three controllers to count on their pictures. Places are parts of the picture's width and height. key: the same part on a real
   controller. hide: what a picture from the front doesn't show. */
const four = (a, b, x, y, r) => [["A", "a", a[0], a[1]], ["B", "b", b[0], b[1]], ["X", "x", x[0], x[1]], ["Y", "y", y[0], y[1]]].map(([n, key, px, py]) => ({ n, key, x: px, y: py, w: r * 2 }));
const CROSS = ["up", "down", "left", "right"];
export const COUNT = {
    nes: { parts: [{ n: "Cross", key: CROSS, x: .176, y: .594, w: .185 }, { n: "Select", key: "back", x: .397, y: .704, w: .088, h: .1 }, { n: "Start", key: "start", x: .526, y: .704, w: .088, h: .1 }, { n: "B", key: "b", x: .701, y: .702, w: .092 }, { n: "A", key: "a", x: .83, y: .702, w: .092 }], hide: [] },
    snes: { parts: [{ n: "Cross", key: CROSS, x: .2125, y: .51, w: .178 }, { n: "Select", key: "back", x: .408, y: .582, w: .078, h: .16 }, { n: "Start", key: "start", x: .517, y: .582, w: .078, h: .16 }, ...four([.883, .51], [.7885, .68], [.7885, .339], [.693, .507], .041), { n: "L", key: "lb", x: .245, y: .03, w: .17, h: .09 }, { n: "R", key: "rb", x: .781, y: .03, w: .21, h: .09 }], hide: [] },
    xbox360: {
        parts: [{ n: "Cross", key: CROSS, x: .349, y: .481, w: .17 }, { n: "Left stick", key: "lstick", x: .208, y: .24, w: .138 }, { n: "Right stick", key: "rstick", x: .646, y: .481, w: .146 }, ...four([.795, .356], [.872, .243], [.716, .243], [.794, .129], .037), { n: "Back", key: "back", x: .392, y: .243, w: .062, h: .066 }, { n: "Start", key: "start", x: .608, y: .243, w: .062, h: .066 }, { n: "Guide", key: "guide", x: .5, y: .254, w: .116 }],
        hide: [{ n: "Left shoulder button", key: "lb" }, { n: "Right shoulder button", key: "rb" }, { n: "Left trigger", key: "lt" }, { n: "Right trigger", key: "rt" }, { n: "Press the left stick", key: "ls" }, { n: "Press the right stick", key: "rs" }],
    },
};
export const pressPart = p => /^Press/.test(p.n);
