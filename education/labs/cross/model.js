/* The numbers of the cross lab, without a page: four contacts, the patterns they can make, and a stiff key that lies on
   four soft domes, with a support under its middle or without one.

   Lengths are shares of an arm: the middle of the cross is 0, the end of an arm is 1. A gap of 1 is what a contact has to
   travel until it closes. A dome pushes back with a force of 1 when it is pressed by one gap. */

export const SIDES = ["up", "down", "left", "right"];           // the order of the four digits: the last four bits that the pad of 1985 sends
export const WAY = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };
export const REACH = 0.8, THUMB = 11, WIDE = 0.45;             // where the contacts are, how hard a thumb pushes, and how much a wide thumb pulls its push to the middle
export const ARM = 2 * REACH / (THUMB * WIDE);                  // 0.32, half the width of an arm. Farther out than this, a push on the cross closes the contact of that side

/* ---- patterns ---- */

export const code = on => SIDES.map(k => on[k] ? "1" : "0").join("");
export const ALL = Array.from({ length: 16 }, (_, i) => i.toString(2).padStart(4, "0"));
export const sides = c => SIDES.filter((_, i) => c[i] === "1");
export const against = c => c[0] + c[1] === "11" || c[2] + c[3] === "11";                                        // up with down, or left with right
export const NINE = ALL.filter(c => !against(c)), SEVEN = ALL.filter(against);

/* The chart: up and down are the rows, left and right are the columns. */
export const PAIR = ["00", "10", "01", "11"];
export const box = (row, col) => PAIR[row] + PAIR[col];

/* A pattern in words. */
export function words(c) {
    const s = sides(c);
    return s.length === 0 ? "nothing" : s.length === 4 ? "all four" : s.length === 1 ? s[0] : `${s.slice(0, -1).join(", ")} and ${s.at(-1)}`;
}

/* Atari's manual of 1982 writes right, left, down, up, and a 0 where a contact is closed. */
export const ATARI = ["right", "left", "down", "up"];
export const asAtari = c => ATARI.map(k => c[SIDES.indexOf(k)] === "1" ? "0" : "1").join("");

/* ---- the key ---- */

/* A thumb can only push where the key is: inside the square that joins the ends of the arms. */
export function onKey(x, y) { const far = Math.abs(x) + Math.abs(y), k = far > 1 ? 1 / far : 1; return [x * k, y * k]; }

/* Where the key goes under some thumbs, [[x, y], …]. Gives sink (its middle), tiltX and tiltY (down on the right, down at the
   top), the travel of every contact and which ones are closed.

   The key is stiff, so a point of it sinks by sink + tiltX * x + tiltY * y. The four domes push back like springs, a closed
   contact and the support don't give way. That makes three equations with three unknowns, solved again until no contact
   changes. */
export function press(thumbs, support = true) {
    const HARD = 1e6, at = SIDES.map(k => [WAY[k][0] * REACH, WAY[k][1] * REACH]);
    let push = 0, px = 0, py = 0;
    for (const [x, y] of thumbs) { const q = onKey(x, y); push += THUMB; px += THUMB * WIDE * q[0]; py += THUMB * WIDE * q[1]; }
    let v = [0, 0, 0], was = "";
    for (let n = 0; n < 40; n++) {
        const travel = at.map(([x, y]) => v[0] + v[1] * x + v[2] * y), stop = travel.map(t => t > 1), held = support && v[0] > 0, now = stop.join() + held;
        if (n && now === was) break;
        was = now;
        const m = [[0, 0, 0, push], [0, 0, 0, px], [0, 0, 0, py]], add = (x, y, k, rest) => { const u = [1, x, y]; for (let i = 0; i < 3; i++) { for (let j = 0; j < 3; j++) m[i][j] += k * u[i] * u[j]; m[i][3] += k * rest * u[i]; } };
        at.forEach(([x, y], i) => { add(x, y, 1, 0); if (stop[i]) add(x, y, HARD, 1); });
        if (held) add(0, 0, HARD, 0);
        v = solve(m);
    }
    const travel = Object.fromEntries(SIDES.map((k, i) => [k, Math.min(1, v[0] + v[1] * at[i][0] + v[2] * at[i][1])])), closed = Object.fromEntries(SIDES.map(k => [k, travel[k] > 1 - 1e-4 ? 1 : 0]));
    return { sink: v[0], tiltX: v[1], tiltY: v[2], travel, closed, code: code(closed) };
}

/* Three equations, by elimination. */
function solve(m) {
    for (let c = 0; c < 3; c++) {
        let p = c; for (let r = c + 1; r < 3; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
        [m[c], m[p]] = [m[p], m[c]];
        for (let r = 0; r < 3; r++) if (r !== c) { const k = m[r][c] / m[c][c]; for (let j = c; j < 4; j++) m[r][j] -= k * m[c][j]; }
    }
    return m.map((r, i) => r[3] / r[i]);
}
