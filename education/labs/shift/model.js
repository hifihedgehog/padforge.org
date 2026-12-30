/* How eight buttons travel through one wire: the numbers of the shift lab, without a page, so that Node can test them. */

/* The order in which each pad answers. The keys are those of lib/input.js. null is a place that has no button. */
export const NES = ["a", "b", "back", "start", "up", "down", "left", "right"];
export const SNES = ["b", "y", "back", "start", "up", "down", "left", "right", "a", "x", "lb", "rb", null, null, null, null];
export const NAME = { a: "A", b: "B", x: "X", y: "Y", lb: "L", rb: "R", back: "Select", start: "Start", up: "Up", down: "Down", left: "Left", right: "Right" };

/* The chip in the pad is a row of boxes. hold() copies all buttons in one moment. step() hands out the first box, the
   others move up by one place, and a 1 comes in at the end. */
export class Chip {
    constructor(order) { this.order = order; this.boxes = order.map(() => 1); }
    hold(down) { this.boxes = this.order.map(k => k && down.has(k) ? 1 : 0); }
    step() { const out = this.boxes.shift(); this.boxes.push(1); return out; }
}

/* One whole reading. extra: the places at which a pulse comes that the program did not make. 0 is before the first bit. */
export function read(order, down, extra = []) {
    const c = new Chip(order), bits = []; c.hold(down);
    for (let i = 0; i < order.length; i++) { for (const e of extra) if (e === i) c.step(); bits.push(c.step()); }
    return bits;
}

/* The first bit is worth the most, because the program doubles what it has before it adds the next one. */
export const number = bits => bits.reduce((n, b) => 2 * n + b, 0);
export const pressed = (bits, order) => order.filter((k, i) => k && bits[i]).map(k => NAME[k]);
export const list = words => words.length < 2 ? words[0] || "no button" : words.slice(0, -1).join(", ") + " and " + words.at(-1);

/* Reads until two readings in a row are the same. next() gives one reading. The last one is the one a game believes. */
export function untilTwoAgree(next, most = 8) {
    const all = [next()];
    do all.push(next()); while (all.at(-1).join() !== all.at(-2).join() && all.length < most);
    return all;
}

/* The usual routine of a program on the NES, in steps of its processor: 15 to begin, 14 for each bit and 1 less at the last
   one, 6 to go back. done: how many bits it has. */
export const CPU = 1789773, PICTURES = 60.0988;
export const steps = (bits, done = bits) => 15 + 14 * done + (done === bits ? 6 - 1 : 0);
export const micros = n => n / CPU * 1e6;
export const share = n => micros(n) * PICTURES / 1e4;             // percent of the time between two pictures

/* The Super NES makes its pulses alone, always at the same speed: 12 µs of latch, 6 µs of rest, 16 pulses of 12 µs. */
export const SNES_MICROS = 12 + 6 + 16 * 12;

/* In the drum's game every beat hits one reading. These are the places it hits, one after the other. */
export const HITS = [2, 0, 5, 3, 7, 1, 6, 4];
