// The questions of E11, Which Way Is Up?
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { graph, round, text, triangle } from "./lib.mjs";

const { sin, cos, tan, asin, acos, atan, atan2, hypot, sqrt, abs, PI } = Math, RAD = PI / 180;
// Readings have three decimals like the lab, angles one.
const g = v => text(v, 3), deg = v => text(v, 1) + "\u00b0", flat = (h, L) => sqrt(L * L - h * h);
// A board in millimeters and a stack of books that lifts its far end by 12 to 45 degrees.
const board = r => { const L = r.int(12, 40) * 10, h = r.int(Math.ceil(L * .21 / 5), Math.floor(L * .7 / 5)) * 5; return [h, L]; };

export default {
  lesson: "E11",
  title: "Which Way Is Up?",
  grades: [9, 12],
  goals: [
    "Say what a motion sensor measures at rest and in free fall, and why.",
    "Find the angle of a slope from its height and length with the inverse sine.",
    "Split 1 g into its parts on a slope, and find the angle with the inverse tangent.",
    "Compare two measurements of one angle and find the error of a sensor.",
  ],
  questions: [
    {
      id: "rest", goal: 1, std: ["Physics 1 2.6.C", "SC.912.P.12.1"], level: 1, points: 1, minutes: 1,
      make(r) {
        const thing = r.pick(["controller", "phone", "tablet", "camera", "watch"]), place = r.pick(["a table", "a shelf", "the floor", "a desk", "a bench", "a windowsill", "a box", "a book"]);
        // How it moves, less how it would move if nothing held it. Up is positive.
        const feels = 0 - -1;
        return {
          ask: `A ${thing} lies still on ${place}. What does the motion sensor in it read?`,
          choices: ["1 g, pointing up", "1 g, pointing down", "0, because nothing moves", "0, because the forces cancel"], right: 0,
          slips: [null, "This is the direction of gravity. The sensor measures the push that holds the thing up.", "Something has to hold the thing up all the time, and the sensor measures that push.", "The two forces do cancel, so nothing moves. The sensor measures only the push."],
          why: `Something has to hold the ${thing} up. That push points up and is as large as its weight, so it is 1 g.`,
          again: `${abs(feels)} g, pointing ${feels > 0 ? "up" : "down"}`,
        };
      },
    },
    {
      id: "cases", goal: 1, std: ["Physics 1 2.6.C", "HS-SYS-HW-30"], level: 2, points: 3, minutes: 2,
      make(r) {
        // What it does, and its acceleration in g. Up is positive.
        const held = r.shuffle([[`It lies still on ${r.pick(["a flat table", "a flat shelf", "the floor"])}.`, 0], [`It lies still on a slope of ${r.int(10, 40)}\u00b0.`, 0], ["It rides up in an elevator at a steady speed.", 0]]);
        const free = r.shuffle([[`It has been falling for ${text(r.int(1, 5) / 10, 1)} seconds.`, -1], ["Somebody threw it up, and it is still rising.", -1]]), n = r.pick([1, 2]);
        const rows = r.shuffle([...held.slice(0, n), ...free.slice(0, 3 - n)]);
        return {
          ask: "What total does the motion sensor of a controller read in each case? Leave out the drag of the air.",
          table: [["What the controller does", "Total in g"], ...rows.map(s => [s[0], null])],
          blanks: rows.map(s => ({ answer: s[1] ? 0 : 1 })),
          why: "The sensor measures the push on the controller. At rest and at a steady speed it is as large as the weight, 1 g. In the air nothing pushes, on the way up and on the way down.",
          again: rows.map(s => s[1] + 1),
        };
      },
    },
    {
      id: "falling", goal: 1, std: ["Physics 1 2.6.C", "PH.1"], level: 3, points: 3, minutes: 3,
      make(r) {
        const step = r.int(4, 12) / 100, t = [1, 2, 3].map(k => round(k * step, 2)), v = t.map(s => round(9.8 * s, 2)), from = r.pick(["a table", "a shelf", "a dresser", "a hand", "a desk"]);
        return {
          ask: `A controller falls from ${from}. The table shows its speed and what its motion sensor reads. Does gravity stop while it falls? Use the table to explain.`,
          given: [["Time in seconds", ...t.map(s => text(s, 2))], ["Speed in meters per second", ...v.map(s => text(s, 2))], ["Sensor in g", "0", "0", "0"]],
          words: `No. The speed grows from ${text(v[0], 2)} to ${text(v[2], 2)} meters per second, and gravity makes it grow. The sensor measures the push on the controller. In the air nothing pushes on it, so the sensor reads 0.`,
          score: [[1, "Says that gravity goes on."], [1, "Takes the growing speed from the table."], [1, "Says that the sensor measures a push, and that nothing pushes in the air."]],
          why: "Gravity pulls all the way down. The sensor can only measure what holds the controller up.",
          again: [[abs((v[2] - v[0]) / (t[2] - t[0]) - 9.8) < .15, true]],
        };
      },
    },
    {
      id: "fall-graph", goal: 1, std: ["Physics 1 2.6.C", "§112.45(c)(2)(C)"], level: 2, points: 2, minutes: 2,
      make(r) {
        // The cushion pushes with `hit` times the weight, so stopping takes 1 part in hit - 1 of the fall, in time and in height. It gives way by 16 centimeters at most.
        const go = r.int(1, 4) / 10, n = r.int(2, 4), air = n / 10, hit = r.int([3, 4, 6][n - 2], 7), down = round(go + air, 1), end = down + air / (hit - 1);
        const reads = t => t < go ? 1 : t < down ? 0 : t < end ? hit : 1, line = (x1, y1, x2, y2) => ({ x1, y1, x2, y2, c: "ember" });
        return {
          ask: "A controller hangs still. Somebody lets it go, and it lands on a cushion. The graph shows what its motion sensor reads. How long is the controller in the air?",
          figure: graph({ x: [0, 1], y: [0, 8], xstep: .1, ystep: 1, xname: "Time in seconds", yname: "Sensor in g", size: [460, 300],
            segments: [line(0, 1, go, 1), line(go, 1, go, 0), line(go, 0, down, 0), line(down, 0, down, hit), line(down, hit, end, hit), line(end, hit, end, 1), line(end, 1, 1, 1)],
            alt: `A graph of what the sensor reads. It is 1 g from 0 to ${text(go, 1)} seconds, 0 until ${text(down, 1)} seconds, then ${hit} g for a short time, and 1 g again.` }),
          number: air, unit: "s",
          slips: [
            [down, "This is the moment when it lands. It was let go later than 0."],
            [round(end - go, 2), "The landing was counted too. In the air the sensor reads 0."],
            [go, "This is the moment when it is let go."],
          ].filter(s => abs(s[0] - air) > .04),
          why: `In the air nothing pushes on the controller, so the sensor reads 0. That lasts from ${text(go, 1)} to ${text(down, 1)} seconds.`,
          // The tenths of a second with a reading of 0, counted.
          again: Array.from({ length: 10 }, (_, i) => reads((i + .5) / 10)).filter(v => v === 0).length / 10,
        };
      },
    },
    {
      id: "which-ratio", goal: 2, std: ["G-SRT.C.8", "G.TR.4", "§111.41(c)(9)(A)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [h, L] = board(r), a = `\\frac{${h}}{${L}}`, base = flat(h, L);
        // Each line with the angle that it gives.
        const lines = [
          [`$\\sin \\theta = ${a}$`, asin(h / L), null],
          [`$\\tan \\theta = ${a}$`, atan(h / L), "The tangent needs the side on the table. The board is the long side of the triangle."],
          [`$\\cos \\theta = ${a}$`, acos(h / L), "The cosine takes the side next to the angle. The height lies opposite the angle."],
          [`$\\sin \\theta = \\frac{${L}}{${h}}$`, NaN, "The ratio is upside down. A sine is never larger than 1."],
        ];
        return {
          ask: `A board of ${L} mm rises from the table. Its far end lies on books that are ${h} mm high. Which line finds the angle $\\theta$?`,
          figure: triangle({ points: [[0, 0], [base, 0], [base, h]], sides: [null, `${h} mm`, `${L} mm`], corners: ["\u03b8"], size: [330, 200], alt: `A right triangle. Its long side is the board, ${L} mm. It rises from the corner with the angle \u03b8. The side opposite \u03b8 is ${h} mm high.` }),
          choices: lines.map(l => l[0]), right: 0, slips: lines.map(l => l[2]),
          why: "The height lies opposite the angle, and the board is the long side. Opposite over long side is the sine.",
          again: lines.find(l => abs(l[1] - atan2(h, base)) < 1e-9)[0],
        };
      },
    },
    {
      id: "board-angle", goal: 2, std: ["F-TF.B.7", "G-SRT.C.8", "GEO-G.SRT.8", "MA.912.T.1.2"], level: 2, points: 2, minutes: 2, family: "books",
      make(r) {
        const [h, L] = board(r), a = asin(h / L) / RAD, q = h / L, clean = abs(q - round(q, 3)) < 1e-9;
        return {
          ask: `A board is ${L} mm long. Its far end lies on books that are ${h} mm high. At which angle does the board rise? Round to one decimal place.`,
          number: a, round: 1, unit: "\u00b0",
          slips: [
            [atan(q) / RAD, "The tangent was used. The board is the long side of the triangle, so the ratio is a sine."],
            [acos(q) / RAD, "The cosine was used. This is the angle at the top of the board."],
            [asin(q), "The calculator counts in radians. Set it to degrees."],
          ].filter(s => abs(s[0] - a) > .11),
          why: "Height over length is the sine of the angle. The inverse sine turns it back into the angle.",
          work: [`$\\sin \\theta = \\frac{${h}}{${L}} ${clean ? "=" : "\\approx"} ${g(q)}$`, `\u03b8 is about ${deg(a)}.`],
          // The other leg by the Pythagorean theorem, and then the tangent.
          again: atan2(h, flat(h, L)) / RAD,
        };
      },
    },
    {
      id: "books-height", goal: 2, std: ["G-SRT.C.8", "§111.42(c)(4)(E)", "§127.398(d)(4)(A)"], level: 2, points: 2, minutes: 2, family: "books",
      make(r) {
        const L = r.int(12, 40) * 10, a = r.int(12, 42), h = L * sin(a * RAD);
        return {
          ask: `A board of ${L} mm has to rise at an angle of ${a}\u00b0. How high must the books under its far end be? Round to the nearest millimeter.`,
          number: h, round: 0, unit: "mm",
          slips: [
            [round(L * cos(a * RAD)), "The cosine was used. This is how far the board reaches along the table."],
            [round(L * tan(a * RAD)), "The tangent was used. The board is the long side of the triangle."],
            [round(L * a / 90), "The angle was taken as a part of 90\u00b0. Height and angle don't grow in step."],
          ].filter(s => abs(s[0] - h) > 1.1),
          why: "The sine is height over length, so the height is the length times the sine.",
          work: [`$\\sin ${a}^\\circ = \\frac{h}{${L}}$`, `$h = ${L} \\times ${text(sin(a * RAD), [3, 4, 5, 6].find(d => round(L * round(sin(a * RAD), d)) === round(h)))} \\approx ${text(h, 0)}$`],
          // The side on the table times the tangent.
          again: L * cos(a * RAD) * tan(a * RAD),
        };
      },
    },
    {
      id: "steeper", goal: 3, std: ["Physics 1 1.5.A", "N-VM.A.1", "§111.42(c)(4)(I)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [lo, hi] = [r.int(5, 25), r.int(30, 60)], up = r.chance(), [a, b] = up ? [lo, hi] : [hi, lo];
        const grows = [sin, cos].map(f => f(b * RAD) > f(a * RAD));
        const say = ([p, q]) => p === q ? `Both of them ${p ? "grow" : "shrink"}` : `Along ${p ? "grows" : "shrinks"}, across ${q ? "grows" : "shrinks"}`;
        const all = [[true, false], [false, true], [true, true], [false, false]], right = all.findIndex(p => p[0] === up && p[1] !== up);
        return {
          ask: `A controller lies on a board. The board goes from ${a}\u00b0 to ${b}\u00b0. What happens to the two parts of the 1 g, along the board and across it?`,
          choices: all.map(say), right,
          slips: all.map((p, i) => i === right ? null : i < 2 ? "The two were mixed up. On a flat board the whole 1 g is across." : "The total is always 1 g. When one part grows, the other one has to shrink."),
          why: `The board gets ${up ? "steeper" : "flatter"}, so ${up ? "more" : "less"} of the 1 g lies along it. The total stays 1 g, so the other part ${up ? "shrinks" : "grows"}.`,
          again: say(grows),
        };
      },
    },
    {
      id: "parts", goal: 3, std: ["Physics 1 1.5.A", "§111.42(c)(4)(E)", "MA.912.NSO.3.1"], level: 2, points: 2, minutes: 2,
      make(r) {
        const a = r.int(8, 55), s = sin(a * RAD), c = cos(a * RAD);
        return {
          ask: `A controller lies still on a slope of ${a}\u00b0. What should its motion sensor read along the slope and across it? Round to three decimal places.`,
          table: [["Part", "Reading in g"], ["Along the slope", null], ["Across the slope", null]],
          blanks: [{ answer: s, round: 3 }, { answer: c, round: 3 }],
          why: "The push that holds the controller up is 1 g and points straight up. Along lies opposite the angle, across lies next to it.",
          work: [`Along: $1 \\times \\sin ${a}^\\circ \\approx ${g(s)}$`, `Across: $1 \\times \\cos ${a}^\\circ \\approx ${g(c)}$`],
          score: [[1, `Along is ${g(s)}. The two numbers swapped earn one point.`], [1, `Across is ${g(c)}.`]],
          // Each part from the other one, because the squares make 1.
          again: [sqrt(1 - c * c), sqrt(1 - s * s)],
        };
      },
    },
    {
      id: "angle-from-parts", goal: 3, std: ["F-TF.B.7", "MA.912.NSO.3.1", "T.TT.1", "Precalculus 3.10.A"], level: 2, points: 2, minutes: 2,
      make(r) {
        // Near 38.2 degrees the tangent is as large as the reading across, and a key would show one number for two things.
        let t = 0; do t = r.int(100, 550) / 10; while (abs(t - 45) < 3 || abs(t - 38.2) < 1);
        const p = round(sin(t * RAD), 3), q = round(cos(t * RAD), 3), a = atan2(p, q) / RAD;
        return {
          ask: `A motion sensor at rest reads ${g(p)} g along a slope and ${g(q)} g across it. How steep is the slope? Round to one decimal place.`,
          number: a, round: 1, within: .1, unit: "\u00b0",
          slips: [
            [atan2(q, p) / RAD, "The ratio is upside down. The slope is the angle between the push and across, so along lies opposite."],
            [round(p / q, 3), "This is the tangent. The inverse tangent turns it back into the angle."],
            [atan2(p, q), "The calculator counts in radians. Set it to degrees."],
          ],
          why: "Along lies opposite the angle and across lies next to it. Along over across is the tangent.",
          work: [`$\\tan \\theta = \\frac{${g(p)}}{${g(q)}} \\approx ${g(p / q)}$`, `\u03b8 is about ${deg(a)}.`],
          // The long side by the Pythagorean theorem, and then the sine.
          again: asin(p / hypot(p, q)) / RAD,
        };
      },
    },
    {
      id: "at-rest", goal: 3, std: ["G-SRT.C.8", "Physics 1 1.5.A"], level: 2, points: 2, minutes: 2,
      make(r) {
        // Angles whose two rounded parts still have squares that add up to 1.00.
        const two = (p, q) => `${text(p, 2)} and ${text(q, 2)}`, t = r.pick([16, 18, 20, 22, 25, 28, 32, 35, 40, 50, 55, 58, 62, 65, 68, 70]), p = round(sin(t * RAD), 2), q = round(cos(t * RAD), 2);
        const s = r.pick([2, 3, 4, 6, 7, 8]) / 10, half = r.pick([.5, .55, .45]), much = r.pick([[.85, .8], [.9, .7], [.75, .95], [.8, .85]]);
        const rest = round(1 - s, 2), sum = (a, b) => text(a * a + b * b, 2);
        const all = [
          [[p, q], null],
          [[s, rest], `These two add up to 1. Their squares add up to ${sum(s, rest)}.`],
          [[half, half], `Two equal parts at rest are 0.71 g each. These squares add up to ${sum(half, half)}.`],
          [much, `These squares add up to ${sum(...much)}, so more than the weight pushes on it.`],
        ];
        return {
          ask: "Four motion sensors read these numbers along and across a slope, in g. Which reading can come from a controller that lies still?",
          choices: all.map(c => two(...c[0])), right: 0, slips: all.map(c => c[1]),
          why: "At rest the push is exactly 1 g, so the squares of its two parts add up to 1.",
          work: [`$${text(p, 2)}^2 + ${text(q, 2)}^2 \\approx ${sum(p, q)}$`],
          again: two(...all.map(c => c[0]).find(c => abs(hypot(...c) - 1) < .02)),
        };
      },
    },
    {
      id: "repaired", goal: 4, std: ["F-TF.B.7", "SC.912.N.1.1"], level: 3, points: 3, minutes: 3,
      make(r) {
        const e = r.int(18, 60) / 1000, t = r.int(12, 42), p = round(sin(t * RAD) + e, 3), q = round(cos(t * RAD), 3), good = round(p - e, 3), a = atan2(good, q) / RAD;
        return {
          ask: `On a flat table a motion sensor reads ${g(e)} g along, where it should read 0. On a slope it reads ${g(p)} g along and ${g(q)} g across. Take the error away. How steep is the slope? Round to one decimal place.`,
          number: a, round: 1, within: .1, unit: "\u00b0",
          slips: [
            [atan2(p, q) / RAD, "The error is still in the reading."],
            [atan2(p + e, q) / RAD, "The error was added. The sensor reads too much, so it has to come off."],
            [atan2(q, good) / RAD, "The ratio is upside down. Along lies opposite the angle."],
          ],
          why: `The sensor reads ${g(e)} g too much along, flat or steep. Take that away first, then find the angle from the two parts.`,
          work: [`Along: $${g(p)} - ${g(e)} = ${g(good)}$`, `$\\tan \\theta = \\frac{${g(good)}}{${g(q)}} \\approx ${g(good / q)}$`, `\u03b8 is about ${deg(a)}.`],
          again: acos(q / hypot(good, q)) / RAD,
        };
      },
    },
    {
      id: "constant", goal: 4, std: ["§112.45(c)(2)(B)", "SC.912.N.1.1"], level: 3, points: 3, minutes: 3,
      make(r) {
        const e = r.pick([-1, 1]) * r.int(12, 60) / 1000, slopes = [0, ...r.sample([10, 15, 20, 25, 30, 35, 40], 3)];
        const should = slopes.map(a => round(sin(a * RAD), 3)), reads = should.map(v => round(v + e, 3)), more = e > 0, size = g(abs(e));
        return {
          ask: "A student tests a motion sensor on a flat table and on three slopes. Describe its error, and say how to repair the readings.",
          // No angles in the table. They would show that along grows with the slope, which another question asks.
          given: [["Place", "Table", "Slope A", "Slope B", "Slope C"], ["Along should read", ...should.map(g)], ["Along reads", ...reads.map(g)]],
          words: `Along is always ${size} g too ${more ? "large" : "small"}. ${more ? "Take" : "Add"} ${size} g ${more ? "away from" : "to"} every reading.`,
          score: [[1, "Says that the error is the same every time."], [1, `Names its size, ${size} g too ${more ? "large" : "small"}.`], [1, `${more ? "Takes it away from" : "Adds it to"} every reading.`]],
          why: "All four differences are the same. One test on a flat table finds such an error.",
          again: should.map((v, i) => [round(reads[i] - v, 3), round(reads[0], 3)]),
        };
      },
    },
    {
      id: "ruler-error", goal: 4, std: ["§111.42(c)(4)(E)", "SC.912.N.1.1", "MP4"], level: 2, points: 2, minutes: 2,
      make(r) {
        // The key prints both angles with one decimal, and their difference has to be the answer it prints.
        let L, h, m, k, one, two, d;
        do {
          L = r.int(14, 32) * 10; h = r.int(Math.ceil(L * .25 / 5), Math.floor(L * .6 / 5)) * 5; m = r.int(3, 8); k = h + m;
          one = asin(h / L) / RAD; two = asin(k / L) / RAD; d = two - one;
        } while (abs(round(two, 1) - round(one, 1) - round(d, 1)) > .05);
        return {
          ask: `A board is ${L} mm long, and its far end is ${h} mm high. A student reads ${k} mm on the ruler. By how many degrees is the student's angle too large? Round to one decimal place.`,
          number: d, round: 1, within: .1, unit: "\u00b0",
          slips: [
            [two, "This is the student's angle itself. The question asks how far off it is."],
            [m, "This is the error in millimeters."],
            [m / h * 100, "This is the error of the height in percent."],
          ].filter(s => abs(s[0] - d) > .16),
          why: "Find the angle for both heights with the inverse sine, and subtract.",
          work: [`$\\sin \\theta = \\frac{${h}}{${L}}$ gives ${deg(one)}.`, `$\\sin \\theta = \\frac{${k}}{${L}}$ gives ${deg(two)}.`, `The student's angle is about ${deg(d)} too large.`],
          again: (atan2(k, flat(k, L)) - atan2(h, flat(h, L))) / RAD,
        };
      },
    },
  ],
};
