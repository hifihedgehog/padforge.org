/* How a PC of 1981 read a stick: the numbers of the charge lab, without a page, so that Node can test them.

   A program writes to the joystick card, and a timer starts for each direction of a stick. A capacitor fills through the
   stick's resistor, and at a mark the timer stops. IBM's sheets give the time in one line: 24.2 microseconds, and 0.011
   more for every ohm of the stick. */

export const START = 24.2, EACH = 0.011, FIXED = 2200, FULL = 100;         // microseconds, microseconds for one ohm, ohms, kilohms
export const TOP = 255, HALF = 128;                                          // the places a game wants: 0 to 255, and 128 at rest

/* Kilohms to microseconds. fixed: the small resistor on the card, which is in the way all the time. */
export const time = (k, fixed = true) => EACH * 1000 * k + (fixed ? START : 0);
export const kilohms = us => (us - START) / EACH / 1000;

/* How often a loop goes around while the timer runs. Only whole passes count. */
export const count = (us, loop) => Math.floor(us / loop + 1e-9);

/* How full the capacitor is after t, when the timer stops at `end`. The usual curve of a capacitor and a resistor reaches
   two thirds at 1.1 x R x C. IBM's sheets give the times and not the height of the mark, so this height is ours. */
export const MARK = 1 - Math.exp(-1.1);
export const filled = (t, end) => end > 0 ? 1 - Math.exp(-1.1 * t / end) : MARK;

/* Where a stick stands, from -1 to 1, as kilohms, and back. rest: where its spring lets it stand. */
export const lean = (x, rest = 50) => Math.round((x < 0 ? rest * (1 + Math.max(-1, x)) : rest + (FULL - rest) * Math.min(1, x)) * 10) / 10;
export const unlean = (k, rest = 50) => k < rest ? k / rest - 1 : (k - rest) / (FULL - rest);

/* From a count to a place. One line through two points, or two lines that meet in the middle. */
const inside = v => Math.max(0, Math.min(TOP, v));
export const oneLine = (n, least, most) => inside(TOP * (n - least) / (most - least));
export const twoLines = (n, least, middle, most) => inside(n < middle ? HALF * (n - least) / (middle - least) : HALF + (TOP - HALF) * (n - middle) / (most - middle));

/* Higher or lower, as the console of 1982 did it: each question cuts what is left in two. yes: the stick is at `ask` or higher. */
export function hunt(place, bits = 8) {
    const out = []; let low = 0, high = 2 ** bits - 1;
    for (let w = 2 ** (bits - 1); w >= 1; w /= 2) { const ask = low + w, yes = place >= ask; if (yes) low = ask; else high = ask - 1; out.push({ ask, yes, low, high }); }
    return out;
}
