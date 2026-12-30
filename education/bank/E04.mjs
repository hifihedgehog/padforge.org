// The questions of E04, How Far Is Full Tilt?
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { plane, round, text as number } from "./lib.mjs";

// Every number of this lesson has two decimals, whole ones too.
const text = (v, d = 2) => number(v, d);
const pair = (x, y) => `(${text(x, 2)}, ${text(y, 2)})`;
const quadrant = (x, y) => x > 0 ? (y > 0 ? 0 : 3) : y > 0 ? 1 : 2;
const NAMES = ["I", "II", "III", "IV"];
const cents = (r, lo, hi) => r.int(Math.round(lo * 100), Math.round(hi * 100)) / 100;
const signs = r => [r.pick([-1, 1]), r.pick([-1, 1])];
const abs = Math.abs;
// Points with two decimals whose distance from the center has two decimals too.
const EXACT = (() => { const o = []; for (let a = 8; a < 100; a++) for (let b = 8; b < 100; b++) { const h = Math.sqrt(a * a + b * b); if (Number.isInteger(h) && h <= 100) o.push([a / 100, b / 100, h / 100]); } return o; })();

export default {
  lesson: "E04",
  title: "How Far Is Full Tilt?",
  grades: [6, 8],
  decimals: 2,
  goals: [
    "Read a stick's position as an ordered pair in all four quadrants.",
    "Find a point's distance from the center with the Pythagorean theorem.",
    "Decide from measured points whether a rim is a circle.",
    "Compare the area of a circle with the area of the square around it.",
  ],
  questions: [
    {
      id: "quadrant", goal: 1, std: ["6.NS.C.6b", "NY-6.NS.6"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [sx, sy] = signs(r), x = sx * cents(r, .15, .9), y = sy * cents(r, .15, .9), q = quadrant(x, y);
        const slips = {
          [quadrant(-x, y)]: "The sign of the first number was lost.",
          [quadrant(x, -y)]: "The sign of the second number was lost.",
          [quadrant(-x, -y)]: x * y < 0 ? "The two numbers were read in the wrong order." : "Both signs were turned around.",
        };
        return {
          ask: `A stick reads ${pair(x, y)}. In which quadrant is this point?`,
          choices: NAMES, right: q, keepOrder: true, slips,
          why: `x is ${x > 0 ? "positive, so the point is right" : "negative, so the point is left"} of the center. y is ${y > 0 ? "positive, so it is above" : "negative, so it is below"} the center.`,
          // The quadrants follow one another with the angle.
          again: NAMES[Math.floor(((Math.atan2(y, x) + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 2))],
        };
      },
    },
    {
      id: "read-point", goal: 1, std: ["6.NS.C.6c", "6.MG.3"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [sx, sy] = signs(r), [a, b] = r.sample([1, 2, 3, 4], 2), x = sx * a / 5, y = sy * b / 5;
        return {
          ask: "The plane shows where a stick is. What does the stick read?",
          figure: plane({ points: [[x, y, "P"]], size: 330, alt: `A coordinate plane from \u22121 to 1 with a grid line every 0.2. Point P is ${a} grid line${a > 1 ? "s" : ""} to the ${x > 0 ? "right of" : "left of"} the center and ${b} grid line${b > 1 ? "s" : ""} ${y > 0 ? "above" : "below"} it.` }),
          ...r.options(pair(x, y), [
            [pair(y, x), "The two numbers were written in the wrong order."],
            [pair(-x, y), "The sign of x was lost."],
            [pair(x, -y), "The sign of y was lost."],
            [pair(sx * a / 10, sy * b / 10), "Each grid line was counted as 0.1. It is 0.2."],
          ]),
          why: `P is ${text(abs(x))} to the ${x > 0 ? "right" : "left"}, so x is ${text(x)}. It is ${text(abs(y))} ${y > 0 ? "up" : "down"}, so y is ${text(y)}.`,
          again: `(${[[sx, a], [sy, b]].map(([s, k]) => { let v = 0; for (let i = 0; i < k; i++) v += .2; return (s < 0 ? "\u2212" : "") + v.toFixed(2); }).join(", ")})`,
        };
      },
    },
    {
      id: "direction", goal: 1, std: ["6.NS.C.6b", "NY-6.NS.6"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [sx, sy] = signs(r), a = cents(r, .2, .7), b = cents(r, .2, .7), right = pair(sx * a, sy * b);
        const side = sx > 0 ? "right" : "left", up = sy > 0 ? "up" : "down";
        return {
          ask: `On a stick, right and up are positive. Somebody pushes the stick ${side} and ${up}. Which reading fits?`,
          ...r.options(right, [
            [pair(-sx * a, sy * b), `This point is on the ${sx > 0 ? "left" : "right"}. The first number tells left from right.`],
            [pair(sx * a, -sy * b), `This point is ${sy > 0 ? "below" : "above"} the center. The second number tells up from down.`],
            [pair(-sx * a, -sy * b), "Both signs were turned around."],
          ]),
          why: `${side === "right" ? "Right" : "Left"} makes the first number ${sx > 0 ? "positive" : "negative"}, and ${up} makes the second number ${sy > 0 ? "positive" : "negative"}.`,
          again: `(${side === "left" ? "\u2212" : ""}${a.toFixed(2)}, ${up === "down" ? "\u2212" : ""}${b.toFixed(2)})`,
        };
      },
    },
    {
      id: "plot", goal: 1, std: ["6.NS.C.6c", "6.NS.C.8", "§111.26(b)(11)"], level: 2, points: 2, minutes: 2,
      make(r) {
        // Two points in different quadrants, so that both signs matter.
        const [q1, q2] = r.sample([[1, 1], [-1, 1], [-1, -1], [1, -1]].slice(1), 2), spot = ([sx, sy]) => { const [a, b] = r.sample([1, 2, 3, 4], 2); return [sx * a / 5, sy * b / 5]; };
        const A = spot(q1), B = spot(q2), say = (n, [x, y]) => `${n} is ${text(abs(x))} to the ${x > 0 ? "right" : "left"} and ${text(abs(y))} ${y > 0 ? "up" : "down"}.`;
        return {
          ask: `Mark and label two positions of a stick on the plane, A at ${pair(...A)} and B at ${pair(...B)}.`,
          draw: plane({ size: 400, alt: "An empty coordinate plane from \u22121 to 1 with a grid line every 0.2." }),
          drawn: plane({ size: 400, points: [[...A, "A"], [...B, "B"]] }),
          set: { points: [{ name: "A", at: A }, { name: "B", at: B }], snap: .2 },
          why: `${say("A", A)} ${say("B", B)}`,
          score: [[1, "A is in its place. A swapped pair earns nothing."], [1, "B is in its place."]],
          again: { A: A.map(v => Math.sign(v) * [0, .2, .4, .6, .8][Math.round(abs(v) * 5)]), B: B.map(v => Math.sign(v) * [0, .2, .4, .6, .8][Math.round(abs(v) * 5)]) },
        };
      },
    },
    {
      id: "which-equation", goal: 2, std: ["8.G.B.7", "8.G.B.8", "8.MG.4"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [a, b, h] = r.pick(EXACT.filter(e => abs(e[0] - e[1]) > .05)), [sx, sy] = signs(r), A = text(a), B = text(b), [lo, hi] = [A, B].sort();
        // Each line with the distance it would give.
        const lines = [
          [`$d^2 = ${A}^2 + ${B}^2$`, Math.sqrt(a ** 2 + b ** 2), null],
          [`$d = ${A} + ${B}$`, a + b, "The two legs were added. That is the way along the grid, and the straight line is shorter."],
          [`$d = ${A}^2 + ${B}^2$`, a ** 2 + b ** 2, "The square root is missing. The sum of the squares is $d^2$."],
          [`$d^2 = ${hi}^2 - ${lo}^2$`, Math.sqrt(abs(a ** 2 - b ** 2)), "Subtracting finds a leg. The distance is the longest side."],
        ];
        return {
          ask: `A stick reads ${pair(sx * a, sy * b)}. Which line finds its distance $d$ from the center?`,
          choices: lines.map(l => l[0]), right: 0, slips: lines.map(l => l[2]),
          why: `The legs of the right triangle are ${A} and ${B}. The distance is its longest side, so $d^2$ is the sum of their squares.`,
          again: lines.find(l => abs(l[1] - h) < 1e-9)[0],
        };
      },
    },
    {
      id: "distance", goal: 2, std: ["8.G.B.7", "8.G.B.8", "§111.28(b)(7)(D)"], level: 2, points: 2, minutes: 2, family: "distance",
      make(r) {
        const [a, b, h] = r.pick(EXACT), [sx, sy] = signs(r);
        return {
          ask: `A stick reads ${pair(sx * a, sy * b)}. How far is this point from the center?`,
          number: round(Math.sqrt(a * a + b * b), 4),
          slips: [
            [a + b, "The legs were added. Square them first, add, and take the square root."],
            [round(a * a + b * b, 4), "The square root is missing."],
            [round(abs(a - b), 2), "The legs were subtracted."],
            [Math.max(a, b), "This is one leg of the triangle. The distance is the longest side."],
          ],
          why: `The legs are ${text(a)} and ${text(b)}. The signs don't matter once the numbers are squared.`,
          work: [`$d^2 = ${text(a)}^2 + ${text(b)}^2$`, `$d^2 = ${text(a * a, 4)} + ${text(b * b, 4)} = ${text(a * a + b * b, 4)}$`, `$d = \\sqrt{${text(a * a + b * b, 4)}} = ${text(h)}$`],
          again: h,
        };
      },
    },
    {
      id: "distance-figure", goal: 2, std: ["8.G.B.7", "NY-8.G.7", "8.MG.4"], level: 2, points: 2, minutes: 2, family: "distance",
      make(r) {
        const [sx, sy] = signs(r), a = r.int(4, 9) / 10, b = r.pick([3, 4, 5, 6, 7, 8, 9].filter(k => k / 10 !== a && Math.hypot(a, k / 10) <= 1.05)) / 10, x = sx * a, y = sy * b, d = Math.sqrt(a * a + b * b);
        return {
          ask: `The triangle goes from the center to the point ${pair(x, y)} of a stick. How long is its longest side? Round to two decimal places.`,
          figure: plane({ size: 330, step: .2, triangle: { points: [[0, 0], [x, 0], [x, y]], sides: [text(a), text(b), "?"] },
            alt: `A right triangle on a coordinate plane from \u22121 to 1. One leg runs ${text(a)} along the x-axis, the other ${text(b)} ${sy > 0 ? "up" : "down"}. The longest side goes back to the center and has a question mark.` }),
          number: d, round: 2, within: .0051,
          slips: [
            [a + b, "The legs were added. Square them first, add, and take the square root."],
            [round(a * a + b * b, 4), "The square root is missing."],
            [Math.sqrt(abs(a * a - b * b)), "The squares were subtracted. That finds a leg."],
          ],
          why: "The two legs meet at a right angle, so the Pythagorean theorem gives the longest side.",
          work: [`$d^2 = ${text(a)}^2 + ${text(b)}^2 = ${text(a * a + b * b)}$`, `$d = \\sqrt{${text(a * a + b * b)}} ${abs(d - round(d, 2)) < 1e-9 ? "=" : "\\approx"} ${text(d)}$`],
          // The leg over the cosine of the angle gives the same side.
          again: a / Math.cos(Math.atan(b / a)),
        };
      },
    },
    {
      id: "rim-table", goal: 3, std: ["8.G.B.8", "6.NS.C.8", "2-DA-08"], level: 2, points: 3, minutes: 3,
      make(r) {
        const p = r.sample(EXACT.filter(e => e[2] >= .8), 3).map(([a, b]) => { const [sx, sy] = signs(r); return [sx * a, sy * b]; });
        const far = p.map(([x, y]) => Math.hypot(x, y));
        return {
          ask: "A student pushes a stick to its rim in three directions. Find the distance of each point from the center.",
          table: [["Point", "x", "y", "Distance from the center"], ...p.map(([x, y], i) => ["ABC"[i], text(x), text(y), null])],
          blanks: far.map(d => ({ answer: d, round: 2 })),
          why: "Square both numbers, add them and take the square root.",
          work: p.map(([x, y], i) => `${"ABC"[i]}: $\\sqrt{${text(abs(x))}^2 + ${text(abs(y))}^2} = \\sqrt{${text(x * x + y * y, 4)}} = ${text(far[i])}$`),
          again: p.map(([x, y]) => EXACT.find(e => abs(e[0] - abs(x)) < 1e-9 && abs(e[1] - abs(y)) < 1e-9)[2]),
        };
      },
    },
    {
      id: "on-the-circle", goal: 3, std: ["8.G.B.8", "§111.30(c)(11)(G)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const R = r.pick([.5, .65, .75, .85, 1]), on = EXACT.filter(e => abs(e[2] - R) < 1e-9), many = r.pick([2, 3]);
        const right = r.sample(on, Math.min(many, on.length)).map(([a, b]) => { const [sx, sy] = signs(r); return [sx * a, sy * b]; });
        const share = r.int(3, 7) / 10, a = round(R * share, 2), [sx, sy] = signs(r), [tx, ty] = signs(r);
        const wrong = r.shuffle([
          [[sx * a, sy * round(R - a, 2)], `The two numbers add up to ${text(R)}, but the distance is shorter.`],
          [[tx * R, ty * round(R * r.pick([.4, .6, .8]), 2)], `One number is ${text(R)}, and the other one takes the point farther out.`],
          [[-sx * R, -sy * R], `Both numbers are ${text(R)}. This is the corner of the square around the circle.`],
        ]).slice(0, 5 - right.length);
        const all = [...right.map(p => [p, null]), ...wrong];
        return {
          ask: `A circle around the center has the radius ${text(R)}. Which points lie on it? Choose all.`,
          choices: all.map(p => pair(...p[0])), rights: right.map((_, i) => i), slips: all.map(p => p[1]),
          why: `A point is on the circle when its distance from the center is ${text(R)}.`,
          work: all.map(([[x, y]]) => `${pair(x, y)}: $\\sqrt{${text(x * x + y * y, 4)}} ${abs(Math.hypot(x, y) - round(Math.hypot(x, y), 2)) < 1e-9 ? "=" : "\\approx"} ${text(Math.hypot(x, y))}$`),
          // Whole hundredths leave no room for rounding.
          again: all.filter(([[x, y]]) => Math.round(x * 100) ** 2 + Math.round(y * 100) ** 2 === Math.round(R * 100) ** 2).map(p => pair(...p[0])),
        };
      },
    },
    {
      id: "which-shape", goal: 3, std: ["8.G.B.8", "MP4"], level: 3, points: 2, minutes: 2, family: "shape",
      make(r) {
        const kind = r.int(0, 2), R = r.int(90, 100) / 100, [sx, sy] = signs(r);
        // How far each number gets on the diagonal, as a part of the way straight out.
        const c = kind === 0 ? round(R * Math.SQRT1_2, 2) : kind === 1 ? round(R * r.int(80, 90) / 100, 2) : R, d = Math.hypot(c, c);
        const axis = r.chance() ? [sx * R, 0] : [0, sy * R], names = ["A circle", "A square with cut corners", "A full square"];
        const said = [
          "On a circle, the diagonal point is as far from the center as the point straight out.",
          "Here the diagonal point is farther out than on a circle, but it does not reach the corner.",
          "On a full square, both numbers would reach their largest value on the diagonal.",
        ];
        return {
          ask: "A stick was pushed to its rim twice, once straight out and once along the diagonal. Which shape fits both readings?",
          given: [["Direction", "x", "y"], ["Straight out", ...axis.map(v => text(v, 2))], ["Diagonal", text(sx * c), text(sy * c)]],
          choices: names, right: kind, keepOrder: true, slips: said.map((s, i) => i === kind ? null : i === 1 ? (kind === 0 ? "Both points are equally far from the center. That is a circle." : "The diagonal point stands in the corner itself. Nothing is cut off.") : s),
          why: `Straight out the distance is ${text(R)}. On the diagonal it is about ${text(d)}.`,
          work: [`$\\sqrt{${text(c)}^2 + ${text(c)}^2} \\approx ${text(d)}$`, kind === 0 ? `Both distances are ${text(R)}, up to rounding, so a circle fits.` : `${text(d)} is more than ${text(R)}, so the rim is no circle.`, ...(kind === 1 ? [`The corner of the square would be at ${pair(sx * R, sy * R)}. The stick stops before it.`] : kind === 2 ? [`${pair(sx * R, sy * R)} is the corner of the square.`] : [])],
          again: names[c === R ? 2 : abs(2 * c * c - R * R) < .02 ? 0 : 1],
        };
      },
    },
    {
      id: "decide", goal: 3, std: ["8.G.B.8", "MP4", "1.5.b"], level: 3, points: 3, minutes: 3, family: "shape",
      make(r) {
        const round1 = r.chance(), R = r.int(95, 100) / 100, dirs = ["Right", "Up and right", "Up", "Down and left"];
        const far = dirs.map((_, i) => round1 ? round(R + r.pick([-1, 0, 1]) / 100, 2) : i % 2 ? round(R * r.int(118, 128) / 100, 2) : R), lo = Math.min(...far), hi = Math.max(...far);
        if (round1 && lo === hi) far[r.int(0, 3)] = round(R + .01, 2);
        const [a, z] = [Math.min(...far), Math.max(...far)];
        return {
          ask: `A student measured how far a stick's rim is from the center in four directions. The lab's readings can be off by 0.01. Is the rim a circle? Use the numbers to explain.`,
          given: [["Direction", ...dirs], ["Distance", ...far.map(v => text(v))]],
          words: round1 ? `Yes, a circle fits. The distances go from ${text(a)} to ${text(z)}, and a difference that small comes from the readings. On a circle every point is equally far from the center.`
            : `No. The distance is ${text(far[0])} to the right but ${text(far[1])} up and right. On a circle every point is equally far from the center, and these differ by much more than 0.01.`,
          score: [[1, round1 ? "Says that a circle fits." : "Says that the rim is no circle."], [1, "Names at least two of the distances."], [1, "Says that all points of a circle are equally far from the center."]],
          why: round1 ? "The four distances agree, up to the error of the readings." : "The diagonal distances are clearly longer.",
          again: [[z - a <= .0201 ? 1 : 0, round1 ? 1 : 0], [Math.max(...far) - Math.min(...far) > .1 ? 1 : 0, round1 ? 0 : 1]],
        };
      },
    },
    {
      id: "circle-in-square", goal: 4, std: ["7.G.B.4", "NY-7.G.4", "6.MG.1"], level: 1, points: 1, minutes: 1,
      make(r) {
        const S = r.int(3, 24) * 20 + r.pick([0, 10]), c = Math.PI / 4 * S;
        return {
          ask: `A circle fits exactly inside a square, so that it touches all four sides. The square has an area of ${S} square centimeters. About how large is the circle's area?`,
          ...r.options(Math.round(c), [
            [Math.round(S / 2), "Half is too little. The circle covers more than three quarters of the square."],
            [S - Math.round(c), "This is what the four corners cover."],
            [Math.round(S / 4), "The radius was squared, but $\\pi$ is missing."],
            [Math.round(S * .95), "This is too much. The four corners together cover about 21 percent."],
            [Math.round(S * Math.PI), "The area of the square was multiplied by $\\pi$. The circle can't be larger than the square around it."],
          ], { d: 0, unit: " cm²" }),
          why: "The circle covers $\\frac{\\pi}{4}$ of the square, about 78.5 percent.",
          work: [`$\\frac{\\pi}{4} \\times ${S} \\approx ${Math.round(c)}$`],
          // From the side of the square: half of it is the radius.
          again: `${Math.round(Math.PI * (Math.sqrt(S) / 2) ** 2)} cm²`,
        };
      },
    },
    {
      id: "corners", goal: 4, std: ["7.G.B.4", "§111.27(b)(9)(B)"], level: 2, points: 2, minutes: 2, family: "area",
      make(r) {
        const R = r.int(20, 95) / 10, sq = (2 * R) ** 2, ci = 3.14 * R * R, left = sq - ci;
        return {
          ask: `A stick's rim is drawn as a circle with a radius of ${text(R, 1)} cm. A square fits exactly around it. How much of the square lies outside the circle? Use 3.14 for $\\pi$ and round to one decimal place.`,
          number: left, round: 1, unit: "cm²",
          // Somebody may use the calculator's own value of pi.
          within: .051 + (Math.PI - 3.14) * R * R,
          slips: [
            [ci, "This is the area of the circle. The question asks for the corners."],
            [sq, "This is the area of the whole square. Take the circle away."],
            [abs(R * R - ci), "The side of the square is twice the radius."],
            [abs(sq - 6.28 * R), "The formula for the way around the circle was used. The area is $\\pi r^2$."],
          ],
          why: "The side of the square is twice the radius. The corners are the square without the circle.",
          work: [`Square: $(2 \\times ${text(R, 1)})^2 = ${text(sq)}$`, `Circle: $3.14 \\times ${text(R, 1)}^2 = ${text(ci)}$`, `Outside: $${text(sq)} - ${text(ci)} \\approx ${text(left, 1)}$`],
          again: .86 * R * R,
        };
      },
    },
    {
      id: "larger-square", goal: 4, std: ["7.G.B.4", "NY-7.G.4"], level: 3, points: 2, minutes: 2,
      make(r) {
        const a = r.int(2, 12), k = r.pick([2, 3, 4]), b = a * k, times = { 2: "twice", 3: "three times", 4: "four times" }[k];
        const part = s => 100 * Math.PI * (s / 2) ** 2 / s ** 2;
        return {
          ask: `A square is ${a} cm wide, and the largest possible circle is drawn in it. A second square is ${b} cm wide, also with its largest circle. Which part of the second square does its circle cover?`,
          ...r.options("The same part, about 78.5 percent", [
            [`A part ${times} as large`, `The square and the circle both grow. Each area gets ${k * k} times as large, so the part stays.`],
            [`A part ${k * k} times as large`, `The circle's area gets ${k * k} times as large, and so does the square's.`],
            [`A smaller part, about ${text(78.5 / k, 1)} percent`, "The corners grow by the same factor as the circle, so the part stays."],
          ]),
          why: `The radius is half the side in both squares. The part is always $\\frac{\\pi r^2}{(2r)^2} = \\frac{\\pi}{4}$.`,
          work: [`First: $\\frac{\\pi \\times ${text(a / 2, a % 2)}^2}{${a}^2} \\approx 0.785$`, `Second: $\\frac{\\pi \\times ${text(b / 2, b % 2)}^2}{${b}^2} \\approx 0.785$`],
          few: "Three factors and eleven sizes give 33 questions.",
          again: abs(part(a) - part(b)) < 1e-9 && abs(part(b) - 78.5) < .05 ? "The same part, about 78.5 percent" : "another part",
        };
      },
    },
  ],
};
