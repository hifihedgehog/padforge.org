// The questions of H06, Three Ways to Measure a Lean.
//
// The pairs, the volts and the tables are made here and don't come from the lab. `again` finds each answer a second time, by another way.
import { graph, round, text as number } from "./lib.mjs";

const PAIRS = ["11", "01", "00", "10"], at = n => PAIRS[((n % 4) + 4) % 4];
const deg = v => `${number(v)}°`, one = v => number(v, 1), side = v => v > 0 ? "right" : "left";
const ORDER = "When the stick leans right, the pairs of a wheel with slits go 11, 01, 00, 10, 11.";
// The signal at 0°, 4°, 8°, 12°, 16° and 20°. Each part is a multiple of 4 and smaller than the one before, so the line gets flatter.
const SETS = (() => { const o = []; for (let a = 7; a <= 10; a++) for (let b = 3; b < a; b++) for (let c = 2; c < b; c++) for (let d = 2; d < c; d++) { const e = 25 - a - b - c - d; if (e >= 1 && e < d) o.push([a, b, c, d, e].reduce((s, v) => [...s, s.at(-1) + 4 * v], [0])); } return o; })();
const show = s => [["Lean", ...s.map((_, i) => deg(4 * i))], ["Signal", ...s.map(v => number(v))]];

export default {
  lesson: "H06",
  title: "Three Ways to Measure a Lean",
  grades: [9, 12],
  decimals: 1,
  goals: [
    "Test three ways to measure a lean, and say how each one goes wrong.",
    "Read a direction from the order of two bits, and spot a missed step.",
    "Work out where a contact stands on its track from its voltage.",
    "Turn a signal that is no straight line back into degrees.",
  ],
  questions: [
    {
      id: "power-on", goal: 1, std: ["3B-CS-02"], level: 2, points: 2, minutes: 2,
      make(r) {
        const lean = r.pick([-1, 1]) * 2 * r.int(2, 9), to = r.chance(.4) ? 0 : 2 * r.int(-9, 9), sign = v => v < 0 ? `(${number(v)})` : number(v), where = v => `${number(Math.abs(v))}° to the ${side(v)}`;
        if (to === lean) return this.make(r);
        return {
          ask: `A pad counts slits that pass a light. The power comes on while the stick leans ${where(lean)}. Then ${to ? `it goes to ${where(to)}` : "the thumb lets go"}. What does the pad say each time? Left is negative.`,
          table: [["Moment", "Real lean", "The pad says, in degrees"], ["The power comes on", deg(lean), null], [to ? "The stick has moved" : "The thumb has let go", deg(to), null]],
          blanks: [{ answer: 0 }, { answer: to - lean }],
          score: [[1, "The first number is 0."], [1, `The second number is ${number(to - lean)}, with its sign.`]],
          why: "The counter starts at zero wherever the stick stands. From there it counts the steps.",
          work: [`$${number(lean)} - ${sign(lean)} = 0$`, `$${number(to)} - ${sign(lean)} = ${number(to - lean)}$`],
          again: [lean, to].map(v => { let count = 0; for (let n = lean / 2; n !== v / 2;) { const d = Math.sign(v / 2 - n); n += d; count += d; } return 2 * count; }),
        };
      },
    },
    {
      id: "whose-line", goal: 1, std: ["F-IF.B.4", "3B-CS-02"], level: 2, points: 2, minutes: 2,
      make(r) {
        const kind = r.int(0, 3), k = r.pick([-40, -30, 30, 40]), steps = r.pick([4, 5]), bend = r.pick([.3, .38, .45]), X = r.pick([16, 20, 24]), Y = r.pick([40, 80, 100, 200]);
        const shape = [
          u => Math.round(u * steps) / steps,
          u => u,
          u => u < 0 ? -1 + (u + 1) * (1 + k / 100) : k / 100 + u * (1 - k / 100),
          u => (1 + bend) * u - bend * u ** 3,
        ][kind], f = v => Y * shape(v / X), p = (x, y) => `(${number(x)}, ${number(y, 0)})`;
        const all = ["Light through a wheel with slits", "A contact on a new track", "A contact on a worn track", "A magnet above two sensors"];
        const looks = ["Its counter knows whole steps, so its line is a staircase.", "Its line is straight from one end to the other.", "Its line is straight on each side, with a corner in the middle.", "Its line bends smoothly and gets flatter toward both ends."];
        const alt = [`The line is a staircase with ${2 * steps + 1} equal levels from ${number(-Y)} to ${Y}.`, `The line is straight from ${p(-X, -Y)} through (0, 0) to ${p(X, Y)}.`, `The line goes straight from ${p(-X, -Y)} to ${p(0, f(0))}, has a corner there, and goes straight on to ${p(X, Y)}.`, `The line goes from ${p(-X, -Y)} through ${p(-X / 2, f(-X / 2))}, (0, 0) and ${p(X / 2, f(X / 2))} to ${p(X, Y)}. It is steep in the middle and flat at both ends.`][kind];
        const v = Array.from({ length: 81 }, (_, i) => f(X * (i - 40) / 40)), turn = v.slice(1, -1).map((q, i) => Math.abs(v[i] - 2 * q + v[i + 2]) > 1e-6 * Y), n = turn.filter(Boolean).length;
        return {
          ask: `The graph shows the signal of a stick that leans from ${X}° left to ${X}° right. Which sensor is it?`,
          figure: graph({ x: [-X, X], y: [-Y, Y], xstep: X / 2, ystep: Y / 2, xname: "°", yname: "Signal", curves: [f], size: [400, 220], alt: `A graph of the signal over the lean. ${alt}` }),
          choices: all, right: kind, keepOrder: true, slips: looks.map((t, i) => i === kind ? null : t),
          why: looks[kind],
          again: all[new Set(v.map(q => q.toFixed(3))).size < 12 ? 0 : n === 0 ? 1 : n === 1 ? 2 : 3],
        };
      },
    },
    {
      id: "what-is-inside", goal: 1, std: ["SC.912.CO.2.7", "3B-CS-02"], level: 3, points: 2, minutes: 2,
      make(r) {
        const kind = r.int(0, 2), a = 2 * r.int(2, 9), b = r.pick([-1, 1]) * r.int(2, 9), c = r.pick([6, 8, 10, 12, 14]), d = r.pick([2, 3]);
        const seen = [
          { again: true, middle: r.pick([-1, 1]) * a, half: 0 },
          { again: false, middle: b, half: 0 },
          { again: false, middle: 0, half: d },
        ][kind];
        const story = [
          `Yesterday it said ${deg(seen.middle)} with the stick at rest. You switched it off and on with the stick at rest, and now it is right.`,
          `It is right at both ends, and in the middle it says ${deg(b)}. You switch it off and on with the stick at rest, and nothing changes.`,
          `It is right in the middle and at both ends. At ${deg(c)} it says ${deg(c + d)}, and at ${deg(-c)} it says ${deg(-c - d)}, since it was new.`,
        ][kind];
        const all = ["A wheel with slits and a counter", "A contact on a worn track", "A magnet, and a program without a table"];
        const slips = [
          kind === 1 ? "A new start would have set its middle right." : "Its mistake would be the same at every lean.",
          kind === 0 ? "A worn track stays worn when you switch the pad on again." : "A worn track shows its mistake in the middle.",
          kind === 0 ? "A new start changes nothing about a bent line." : "A bent line goes through zero in the middle.",
        ];
        return {
          ask: `What is inside this pad? ${story}`,
          choices: all, right: kind, keepOrder: true, slips: slips.map((t, i) => i === kind ? null : t),
          why: ["A new start sets the counter to zero, and the stick was at rest.", "The ends of a track stay right, and the voltage in its middle moves when one half wears.", "A bent line and a straight one meet in the middle and at both ends, and nowhere else."][kind],
          again: all[seen.again ? 0 : seen.middle ? 1 : 2],
        };
      },
    },
    {
      id: "which-way-for-the-job", goal: 1, std: ["HS-ETS1-3", "SC.912.CO.2.7"], level: 3, points: 2, minutes: 2,
      make(r) {
        const years = r.pick([10, 15, 20, 25, 30]);
        const jobs = [
          { what: r.pick(["The lever of a crane", "The pedal of a bus", "The flap of an airplane"]), needs: `It must say its angle as soon as the power comes on. It moves all day for ${years} years. A computer reads it.`, start: true, wear: true, table: true },
          { what: r.pick(["The knob of a radio", "The wheel of a robot", "The roll of a printer"]), needs: `It turns around and around without an end, and only the change counts. It moves all day for ${years} years.`, start: false, wear: true, table: false },
          { what: r.pick(["The lever of a model", "A slider on a stage", "The handle of a toy"]), needs: `It is used for ${r.pick(["one evening", "one day", "a weekend", "three days", "a week"])}. It must say its place as soon as the power comes on. No program can turn a bent line back into degrees.`, start: true, wear: false, table: false },
        ], kind = r.int(0, 2), job = jobs[kind];
        const all = ["A magnet above two sensors", "Slits, a light and a counter", "A contact on a track"];
        const slips = [
          kind === 1 ? "A magnet that swings above two sensors tells a lean. Here a part turns without an end, and steps are easy to count." : "Its line is bent, and here nobody can straighten it.",
          "A counter calls its starting place zero, so it doesn't know the place when the power comes on.",
          `A contact rubs on its track, and the track wears out in ${years} years.`,
        ];
        return {
          ask: `${job.what} needs a sensor. ${job.needs} Which way fits best?`,
          choices: all, right: kind, keepOrder: true, slips: slips.map((t, i) => i === kind ? null : t),
          why: ["Nothing rubs, and the place is known at once. The computer has a table for the bent line.", "Nothing rubs, and a count needs no middle when only the change matters.", "It knows its place at once, its line is straight, and it has no time to wear out."][kind],
          again: all[!job.start ? 1 : job.wear ? 0 : 2],
        };
      },
    },
    {
      id: "next-pair", goal: 2, std: ["3B-CS-02"], level: 1, points: 1, minutes: 1,
      make(r) {
        const n = r.int(0, 3), d = r.pick([-1, 1]), k = r.int(1, 6), end = at(n + d * k), flip = v => v === "1" ? "0" : "1", some = k === 1 ? "one step" : `${k} steps`;
        const wrong = PAIRS.filter(p => p !== end).map(p => [p, k % 2 && p === at(n - d * k) ? `That is ${some} to the ${side(-d)}.` : p === at(n) ? "This is the pair at the start." : "Go through the order again, one pair for each step."]);
        return {
          ask: `${ORDER} The counter sees ${at(n)}. Then the stick goes ${some} to the ${side(d)}. What does the counter see now?`,
          ...r.options(end, wrong),
          why: "One bit changes at each step, and after four steps the pair is the same again. To the left the order runs backward.",
          again: (() => { let [a, b] = at(n); for (let i = 0; i < k; i++) (a === b) === (d > 0) ? a = flip(a) : b = flip(b); return a + b; })(),
        };
      },
    },
    {
      id: "count-the-strip", goal: 2, std: ["3B-CS-02"], level: 2, points: 3, minutes: 3,
      make(r) {
        let d = r.pick([-1, 1]); const way = [0], from = r.int(0, 3), turns = r.pick([[2], [3], [4], [2, 4], [1, 4], [3, 5], [2, 5]]);
        for (let i = 0; i < 6; i++) { if (turns.includes(i)) d = -d; way.push(way.at(-1) + d); }
        const strip = way.map(v => at(from + v)), end = way.at(-1);
        return {
          ask: `${ORDER} A step to the right adds 1, a step to the left takes 1 away. Write the count under each pair.`,
          table: [["Pair", ...strip], ["Count", "0", ...way.slice(1).map(() => null)]],
          blanks: way.slice(1).map(v => ({ answer: v })),
          score: [[2, "The six counts are right. One slip costs one point, and counts that go on right after it are right."], [1, `The last count fits the strip. It says that the stick stands ${end ? `${Math.abs(end)} ${Math.abs(end) === 1 ? "step" : "steps"} to the ${side(end)} of its start` : "where it started"}.`]],
          why: "Find each pair in the order. Its neighbor on one side is a step to the right, the one on the other side a step to the left.",
          work: [strip.slice(1).map((p, i) => `${strip[i]} to ${p}: ${side(way[i + 1] - way[i])}`).join(", ")],
          // A bit rule in place of the order: equal bits and a change of the first bit mean right.
          again: (() => { let c = 0; return strip.slice(1).map((p, i) => { const q = strip[i]; return c += (q[0] === q[1]) === (q[0] !== p[0]) ? 1 : -1; }); })(),
        };
      },
    },
    {
      id: "how-fast", goal: 2, std: ["3B-CS-02"], level: 3, points: 2, minutes: 2,
      make(r) {
        const looks = r.pick([50, 60, 80, 100, 120, 150, 200, 250, 300, 400, 500]), step = r.pick([1.5, 2, 2.5, 3, 4]);
        return {
          ask: `A counter looks at its sensors ${looks} times a second. One step is ${number(step, step % 1 ? 1 : 0)}°. How many degrees may the stick go in a second, so that no step is missed?`,
          number: looks * step, unit: "°",
          slips: [
            [looks / step, "This divides. Between two looks the stick may go one step, so multiply."],
            [2 * looks * step, "Then the stick goes two steps between two looks, both bits change, and a step is missed."],
            [looks, "This is the number of looks. Each look allows one step, and a step has more than one degree."],
          ],
          why: "Between two looks the stick may go one step and no more.",
          work: [`$${looks} \\cdot ${number(step, step % 1 ? 1 : 0)} = ${number(looks * step)}$`],
          again: step / (1 / looks),
        };
      },
    },
    {
      id: "share-of-the-volts", goal: 3, std: ["3B-CS-02"], level: 1, points: 2, minutes: 2,
      make(r) {
        const all = r.pick([5, 10]), v0 = r.pick([3, 4, 5, 6, 9]), r1 = r.pick(Array.from({ length: all - 1 }, (_, i) => i + 1).filter(v => 2 * v !== all)), r2 = all - r1, v = round(v0 * r1 / all, 1);
        return {
          ask: `A contact cuts a track with ${v0} V into R1 = ${r1} kΩ on the side of 0 V and R2 = ${r2} kΩ. What does it read? Use $V = V_0 \\cdot \\frac{R_1}{R_1 + R_2}$.`,
          number: v, unit: "V",
          slips: [
            [round(v0 * r2 / all, 1), "This is the share of R2. The part on the side of 0 V goes on top."],
            [round(v0 * r1 / r2, 1), "Below the line stands the whole track, R1 and R2 together."],
          ],
          why: "The voltage at the contact is the share of R1 in the whole track.",
          work: [`$${v0} \\cdot \\frac{${r1}}{${r1} + ${r2}} = ${v0} \\cdot \\frac{${r1}}{${all}} = ${one(v)}$`],
          again: v0 - v0 * r2 / all,
        };
      },
    },
    {
      id: "volts-to-degrees", goal: 3, std: ["F-IF.B.4"], level: 2, points: 2, minutes: 2,
      make(r) {
        const mid = r.pick([2, 2.5, 3]), per = r.pick([.05, .1]), lean = r.pick([-1, 1]) * 2 * r.int(2, 9), v = round(mid + per * lean, 2);
        return {
          ask: `A pad takes ${one(mid)} V for the middle and ${number(per, per === .1 ? 1 : 2)} V for one degree. Right has more volts, left is negative. The contact reads ${one(v)} V. What lean does the pad say?`,
          number: lean, unit: "°",
          slips: [
            [-lean, "The size is right. Compare the voltage with the middle once more."],
            [round(v / per, 0), "This counts from 0 V. The lean counts from the middle."],
            [round((v - mid) * 10, 0) === lean ? round((v - mid) * 20, 0) : round((v - mid) * 10, 0), `One degree has ${number(per, per === .1 ? 1 : 2)} V here.`],
          ],
          why: "Take the middle away from the voltage. Then see how many degrees fit into the rest.",
          work: [`$${one(v)} - ${one(mid)} = ${one(v - mid)}$`, `$${one(v - mid)} \\div ${number(per, per === .1 ? 1 : 2)} = ${number(lean)}$`],
          again: (() => { let n = 0; const go = Math.sign(v - mid); while (Math.abs(mid + go * n * per - v) > 1e-6) n++; return go * n; })(),
        };
      },
    },
    {
      id: "a-worn-track", goal: 3, std: ["3B-CS-02"], level: 3, points: 3, minutes: 3,
      make(r) {
        // One half is worn. The voltage in the middle is a whole number of tenths, and the lean a whole number of degrees.
        const [half, worn] = r.pick([[9, 11], [3, 5], [6, 10], [7, 13], [3, 7], [6, 14], [5, 15], [4, 6], [6, 9], [8, 12], [10, 15]]), right = r.chance(), v0 = r.pick([4, 8, 12]), per = v0 / 40;
        const r1 = right ? half : worn, r2 = right ? worn : half, v = round(v0 * r1 / (r1 + r2), 1), lean = round((v - v0 / 2) / per, 0);
        return {
          ask: `The contact stands in the middle of an old track with ${v0} V. New, each half had ${half} kΩ. Now R1, on the side of 0 V, has ${r1} kΩ and R2 has ${r2} kΩ. The pad still takes ${v0 / 2} V for the middle and ${one(per)} V for one degree. Right has more volts, left is negative.`,
          table: [["Question", "Answer"], ["What does the contact read, in volts?", null], ["What lean does the pad say, in degrees?", null]],
          blanks: [{ answer: v }, { answer: lean }],
          score: [[2, "The voltage is right. The right numbers in the wrong place of the formula earn one point."], [1, "The lean fits the voltage, with its sign."]],
          why: "The worn half has more resistance, so it takes a larger share of the volts. The contact didn't move, and its voltage did.",
          work: [`$${v0} \\cdot \\frac{${r1}}{${r1} + ${r2}} = ${one(v)}$`, `$(${one(v)} - ${v0 / 2}) \\div ${one(per)} = ${number(lean)}$`],
          again: [v0 / (r1 + r2) * r1, 40 * r1 / (r1 + r2) - 20],
        };
      },
    },
    {
      id: "two-neighbors", goal: 4, std: ["F-IF.B.4"], level: 1, points: 1, minutes: 1, family: "points",
      make(r) {
        const s = r.pick(SETS), i = r.int(1, 5), v = r.int(s[i - 1] + 2, s[i] - 2), say = k => `Between ${deg(4 * k - 4)} and ${deg(4 * k)}`, guess = Math.min(5, Math.floor(v / 20) + 1);
        const wrong = r.shuffle([1, 2, 3, 4, 5].filter(k => k !== i)).sort((p, q) => (q === guess) - (p === guess)).slice(0, 3);
        return {
          ask: `The signal of a magnet above two sensors is ${v}. This table is in the pad's program. Where is the stick?`,
          given: show(s),
          ...r.options(say(i), wrong.map(k => [say(k), k === guess ? `A program that takes the line for straight divides ${v} by 5 and ends here. The table says something else.` : `There the signal goes from ${s[k - 1]} to ${s[k]}.`])),
          why: `${v} lies between ${s[i - 1]} and ${s[i]}.`,
          again: say(s.filter(q => q < v).length),
        };
      },
    },
    {
      id: "between-two-points", goal: 4, std: ["F-IF.B.4"], level: 2, points: 2, minutes: 2, family: "points",
      make(r) {
        const s = r.pick(SETS), i = r.int(2, 5), k = r.int(1, 3), a = s[i - 1], b = s[i], v = a + k * (b - a) / 4, lean = 4 * (i - 1) + k;
        return {
          ask: `The signal of a magnet above two sensors is ${v}. This table is in the pad's program, and between two points it goes straight. How far does the stick lean?`,
          given: show(s),
          number: lean, unit: "°",
          slips: [
            [4 * (i - 1), `There the signal is ${a}. The stick leans a little more.`],
            [4 * i, `There the signal is ${b}. The stick leans a little less.`],
            ...(round(v / 5, 1) !== lean ? [[round(v / 5, 1), "This takes the line for straight, with 100 at 20°. Use the table."]] : []),
          ],
          why: `From ${a} to ${b} the signal grows by ${b - a}, and the lean grows by 4°.`,
          work: [`$${v} - ${a} = ${v - a}$, and that is ${["a quarter", "half", "three quarters"][k - 1]} of ${b - a}`, `$${4 * (i - 1)} + ${k} = ${lean}$`],
          again: 4 * i - (b - v) / (b - a) * 4,
        };
      },
    },
    {
      id: "without-the-table", goal: 4, std: ["F-IF.B.4"], level: 2, points: 1, minutes: 1,
      make(r) {
        const s = r.pick(SETS), i = r.int(1, 4), full = r.pick([10, 20, 25]), one1 = 100 / full, lean = full * i / 5, v = s[i], says = round(v / one1, 1);
        return {
          ask: `A magnet's signal is ${v} at ${deg(lean)} and 100 at ${full}°. A program takes the line for straight, so ${one1} stands for one degree. How many degrees too many does it say at ${deg(lean)}?`,
          number: round(says - lean, 1), unit: "°",
          slips: [
            [says, "This is what the program says. Take away the real lean."],
            [v - one1 * lean, "This is how much larger the signal is. Turn it into degrees."],
          ],
          why: "Turn the signal into degrees the way the program does, and compare with the real lean.",
          work: [`$${v} \\div ${one1} = ${one(says)}$`, `$${one(says)} - ${lean} = ${one(says - lean)}$`],
          again: (v - one1 * lean) / one1,
        };
      },
    },
  ],
};
