/* The treasure maps of the stick lab. A map has a name, and the same name always gives the same five places and clues,
   so a teacher's key and every screen agree. */

import { stream } from "../lib/practice.js";

export function treasureMap(name = "sunrise") {
    const r = stream("treasure " + String(name).trim().toLowerCase()), pick = (a, b) => a + Math.floor(r() * (b - a + 1)), used = new Set(["0 0"]);
    const free = (x, y) => x >= 0 && y >= 0 && x <= 10 && y <= 10 && !used.has(`${x} ${y}`), take = (x, y, clue, hint) => { used.add(`${x} ${y}`); return { x, y, clue, hint }; };
    const list = [];
    let x, y;
    x = pick(2, 5); do y = pick(2, 7); while (y === x);
    list.push(take(x, y, `Start at (0, 0). Go ${x} right and ${y} up. Dig there.`, "Right first, then up. Count the steps, not the lines."));
    do { x = pick(5, 9); y = pick(1, 4); } while (!free(x, y) || !free(y, x));
    list.push(take(x, y, `The next treasure is at (${x}, ${y}).`, "The first number says how far right, the second how far up."));
    list.push(take(y, x, `Now dig at (${y}, ${x}). Is that the same place?`, `First ${y} to the right. Then ${x} up.`));
    let k; do { x = pick(1, 6); k = pick(2, 4); y = x + k; } while (!free(x, y));
    list.push(take(x, y, `x is ${x}. y is ${k} more than x.`, `What is ${x} + ${k}? That number is y.`));
    do { x = pick(1, 5); y = 2 * x; } while (!free(x, y));
    list.push(take(x, y, `y is 2 times x. Together they make ${3 * x}.`, "Try a small x, and see what x and y make together."));
    return list;
}
