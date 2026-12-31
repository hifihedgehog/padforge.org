/* What the museum lab knows: four controllers from the oldest to the newest, the parts that a hand works, what the hand does with
   each part, and who has which part. Nothing is drawn here, so a check of the lesson can ask it too. */

import { by } from "../lib/museum.js";
import { stream } from "../lib/practice.js";
import { CUT } from "./parts.js";

/* A part, what a voice calls it, what the hand does, and the picture of that hand. */
export const PARTS = {
    knob: { name: "a knob", go: "Turn it.", hand: "turn" },
    button: { name: "a button", go: "Press it.", hand: "press" },
    stick: { name: "a stick", go: "Lean it.", hand: "lean" },
    cross: { name: "a cross", go: "Push it.", hand: "push" },
    touch: { name: "a touch pad", go: "Slide on it.", hand: "slide" },
};
export const KINDS = ["button", "stick", "cross", "knob"];                 // what "Find" asks for

/* call: the name for children. parts: the key of the picture, the kind, the place in words for a screen reader, and which controls of a
   real controller move it. */
export const THINGS = [
    { id: "tennis", call: "a metal box", parts: [["knob", "knob", "on top, at the back"], ["button", "button", "on top, in front"]] },
    { id: "cx40", call: "a joystick", parts: [["button", "button", "in the corner"], ["stick", "stick", "in the middle"]] },
    { id: "nes", call: "a flat pad", parts: [["cross", "cross", "on the left"], ["select", "button", "in the middle"], ["start", "button", "in the middle"], ["b", "button", "on the right"], ["a", "button", "on the right"]] },
    { id: "dualsense", call: "the newest one", parts: [
        ["lb", "button", "on the left edge", ["lb", "lt"]], ["back", "button", "on the left, small", ["back"]], ["cross", "cross", "on the left", ["up", "down", "left", "right"]], ["ls", "stick", "on the left", ["ls"], ["lx", "ly"]],
        ["touch", "touch", "in the middle"], ["guide", "button", "in the middle", ["guide"]], ["mute", "button", "in the middle, small"], ["rs", "stick", "on the right", ["rs"], ["rx", "ry"]],
        ["start", "button", "on the right, small", ["start"]], ["y", "button", "on the right, at the top", ["y"]], ["x", "button", "on the right, at the side", ["x"]], ["b", "button", "on the right, at the edge", ["b"]], ["a", "button", "on the right, at the bottom", ["a"]],
        ["rb", "button", "on the right edge", ["rb", "rt"]]] },
];
export const ORDER = THINGS.map(t => t.id);                                // from the oldest to the newest
export const thing = id => THINGS.find(t => t.id === id);
export const year = id => by(id).year;
export const called = id => by(id).name;

export const kinds = id => [...new Set(thing(id).parts.map(p => p[1]))];
export const has = (id, kind) => kinds(id).includes(kind);
export const who = kind => ORDER.filter(id => has(id, kind));

/* How many of four things on the string hang in their place, and which. */
export const right = order => order.map((id, i) => id !== null && id === ORDER[i]);
export const said = n => ["None is right yet. Move them.", "One is right. Move the others.", "Two are right. Move the others.", "", "The oldest is on the left. The newest is on the right."][n];
export const found = (kind, n) => `${["None has", "Only one has", "Two have", "Three have", "All four have"][n]} ${PARTS[kind].name}.`;

/* Four things in a mixed row, the same for every class. In the first ones nothing lies where it belongs. */
export function mixed(n) {
    const u = stream("museum " + n), list = [...ORDER];
    do for (let i = 3; i > 0; i--) { const j = Math.floor(u() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } while (right(list).some(Boolean));
    return list;
}

/* ---- where a finger is ---- */

const POINTS = {};
const outline = (id, key) => POINTS[id + key] ||= CUT[id].path[key].slice(1, -1).split("L").map(p => p.split(" ").map(Number));
function inside(p, x, y) { let on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) on = !on; return on; }
const away = (p, x, y) => { let d = 1e9; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [ax, ay] = p[j], bx = p[i][0] - ax, by = p[i][1] - ay, t = Math.max(0, Math.min(1, ((x - ax) * bx + (y - ay) * by) / (bx * bx + by * by || 1))); d = Math.min(d, Math.hypot(x - ax - t * bx, y - ay - t * by)); } return d; };

/* The part under a finger, or the nearest one that is at most far away. x, y and far in the numbers of the ground picture. */
export function nearest(id, x, y, far) {
    let best = null, least = far;
    for (const [key] of thing(id).parts) { const p = outline(id, key); if (inside(p, x, y)) return key; const d = away(p, x, y); if (d < least) { least = d; best = key; } }
    return best;
}

/* The arm of a cross that is touched. */
export function arm(id, x, y) {
    const [bx, by, w, h] = CUT[id].box.cross, dx = (x - bx - w / 2) / w, dy = (y - by - h / 2) / h;
    return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "left" : "right") : dy < 0 ? "up" : "down";
}
