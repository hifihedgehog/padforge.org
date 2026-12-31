// The questions of H07, A Weight That Runs in Circles.
//
// F = m · r · ω² gives every answer. `again` works it out by the speed on the circle, F = m · v² ÷ r,
// or by the ratio of two settings. check.mjs compares the two on a thousand forms.
import { graph, round, text, wave } from "./lib.mjs";

const W = f => 2 * Math.PI * f;                                                       // turns a second to radians a second
const push = (g, mm, f) => g * mm * 1e-6 * W(f) ** 2;                                 // newtons, from grams, millimeters and turns a second
const push2 = (g, mm, f) => { const m = g / 1000, r = mm / 1000, v = 2 * Math.PI * r * f; return m * v * v / r; };
const RULE = "F = m · r · ω²", TIMES = { 2: "twice", 3: "three times", 4: "four times" }, PART = { 2: "a quarter", 3: "a ninth", 4: "a sixteenth" };
const plus = (a, b) => a + b;

export default {
  lesson: "H07",
  title: "A Weight That Runs in Circles",
  grades: [9, 12],
  goals: [
    "Work out the force of a turning weight from its mass, its radius and its speed.",
    "Show with a graph that the force grows with the square of the speed.",
    "Find how many times a motor turns in a second from a recording.",
    "Explain with the formula why a controller of 1997 has two motors, and what a shaker can do that a motor can't.",
  ],
  questions: [
    {
      id: "omega", goal: 1, std: ["Physics 1 5.1.A"], level: 1, points: 1, minutes: 1,
      make(r) {
        const f = r.int(12, 180), w = W(f);
        return {
          ask: `A motor turns ${f} times a second. How large is ω? Round to a whole number.`,
          number: w, round: 0, within: Math.max(1, Math.round(w * .006)), unit: "rad/s",
          slips: [[Math.PI * f, "One turn is 2π radians. This is half of it."], [f / (2 * Math.PI), "The turns were divided by 2π in place of multiplied."], [360 * f, "This is the angle in degrees."]],
          why: `One turn is 2π radians, so ω = 2π · f.`,
          work: [`2 × 3.1416 × ${f} = ${text(2 * 3.1416 * f, 1)}`],
          again: 360 * f * Math.PI / 180,
        };
      },
    },
    {
      id: "faster", goal: 1, std: ["A-SSE.A.1", "§112.45(c)(2)(C)"], level: 1, points: 1, minutes: 1, family: "square",
      make(r) {
        const k = r.pick([2, 3]), n = r.int(2, 15) / 10;
        return {
          ask: `A motor pushes with ${text(n, 1)} N. How hard does it push at ${TIMES[k]} the speed?`,
          ...r.options(n * k * k, [
            [n, "The force changes when the speed changes."],
            [n * k, "This follows the speed itself. The formula has the speed squared."],
            [n * (k + 2), "The factor was added to 2. It has to be multiplied by itself."],
            [n * 2 * k * k, "This is twice too much. The square of the factor is enough."],
            [n * k ** 3, "The speed was used three times. It is squared."],
            [n * k ** 4, "The factor was squared twice."],
          ], { d: 1, unit: "N" }),
          why: `The speed is squared, so ${TIMES[k]} the speed gives ${k * k} times the force.`,
          work: [`${text(n, 1)} × ${k} × ${k} = ${text(n * k * k, 1)}`],
          again: text(n * push2(3, 4, 20 * k) / push2(3, 4, 20), 1) + " N",
        };
      },
    },
    {
      id: "force", goal: 1, std: ["Physics 1 2.9.A", "N-Q.A.1", "§112.45(c)(5)(D)", "HS.PS2.A"], level: 2, points: 2, minutes: 2,
      make(r) {
        const g = r.int(4, 12), mm = r.int(3, 7), f = r.int(24, 48), n = push(g, mm, f);
        return {
          ask: `A weight of ${g} g turns ${f} times a second. Its center of mass is ${mm} mm from the middle of the shaft. Find the force ${RULE} and round it to two decimals.`,
          number: n, round: 2, within: round(Math.max(.02, n * .012), 2), unit: "N",
          slips: [
            [g * mm * W(f) ** 2, "Grams and millimeters went into the formula. It needs kilograms and meters."],
            [g * mm * 1e-6 * f * f, "The turns a second stand in the place of ω. One turn is 2π radians."],
            [g * mm * 1e-6 * W(f), "The angular speed was used once. It is squared."],
          ],
          why: `Turn grams into kilograms, millimeters into meters and turns into radians, then use ${RULE}.`,
          work: (say => [`ω = 2π × ${f} = ${say}`, `${text(g / 1000, 3)} × ${text(mm / 1000, 3)} × ${say}² = ${text(n, 2)}`])(text(W(f), round(g * mm * 1e-6 * round(W(f), 1) ** 2, 2) === round(n, 2) ? 1 : 2)),
          again: push2(g, mm, f),
        };
      },
    },
    {
      id: "forces", goal: 1, std: ["A-SSE.A.1", "§112.45(c)(2)(C)"], level: 2, points: 2, minutes: 2, family: "square",
      make(r) {
        const f = r.pick([10, 15, 20, 25]), n = r.int(2, 8) / 10, k = r.pick([3, 4]);
        return {
          ask: "One motor runs at three speeds. Fill in the two forces that are missing.",
          table: [["Turns a second", text(f), text(2 * f), text(k * f)], ["Force (N)", text(n, 1), null, null]],
          blanks: [round(4 * n, 1), round(k * k * n, 1)],
          score: [[1, `${text(4 * n, 1)} N at ${2 * f} turns a second`], [1, `${text(k * k * n, 1)} N at ${k * f} turns a second`]],
          why: `Twice the speed gives 4 times the force, and ${TIMES[k]} the speed gives ${k * k} times the force.`,
          work: [`4 × ${text(n, 1)} = ${text(4 * n, 1)}`, `${k * k} × ${text(n, 1)} = ${text(k * k * n, 1)}`],
          again: [2, k].map(q => round(n * push2(5, 5, f * q) / push2(5, 5, f), 1)),
        };
      },
    },
    {
      id: "lighter", goal: 1, std: ["A-SSE.A.1", "§112.45(c)(2)(C)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const k = r.pick([2, 3]), left = r.pick(k === 2 ? [.5, 1, 1.5, 2, 2.5, 3] : [.5, 1, 1.5, 2]), g = left * k * k, f = r.pick([20, 25, 30, 40, 50]), it = r.chance(), u = it ? "g" : "mm";
        return {
          ask: it ? `A weight of ${text(g, g % 1 ? 1 : 0)} g turns ${f} times a second. The motor should turn ${k * f} times a second and push no harder than before. Which mass does it need?`
            : `A weight turns ${f} times a second, its center of mass ${text(g, g % 1 ? 1 : 0)} mm from the shaft. The motor should turn ${k * f} times a second and push no harder. Which radius does it need?`,
          ...r.options(left, [
            [g / k ** 3, "The speed was used three times. It is squared."],
            [g / k ** 4, "The factor was squared twice."],
            [g / k, `The force grows ${k * k} times, not ${k} times. Dividing by ${k} is too little.`],
            [g, "With the same weight a faster motor pushes harder."],
            [g * k, `More ${it ? "mass" : "radius"} makes the force larger. It has to get smaller.`],
          ], { d: 2, unit: u }),
          why: `${k === 2 ? "Twice" : "Three times"} the speed makes ω² ${k * k} times as large. ${it ? "The mass" : "The radius"} has to be divided by ${k * k}, and the force stays.`,
          work: [`${text(g, g % 1 ? 1 : 0)} ÷ ${k * k} = ${text(left, left % 1 ? 1 : 0)}`],
          again: text(g * push2(6, 6, f) / push2(6, 6, k * f), 2) + " " + u,
        };
      },
    },
    {
      id: "over-what", goal: 2, std: ["S-ID.C.7", "A-SSE.A.1"], level: 1, points: 1, minutes: 1,
      make(r) {
        const all = ["ω", "ω²", "m", "r"], [right, what] = r.pick([["ω²", "speed"], ["m", "mass"], ["r", "radius"]]);
        return {
          ask: `Only the ${what} of a turning weight changes. Over which quantity do you draw its force to get a straight line from zero?`,
          choices: all, right: all.indexOf(right), keepOrder: true,
          slips: all.map(a => a === right ? null : a === "ω" ? (right === "ω²" ? "Over ω the points lie on a curve, because the formula has the square." : "The speed stays the same here.") : `This one stays the same here, so the points would stand above each other.`),
          why: `In ${RULE} the force is a fixed number times ${right}, when all the rest stays the same.`,
          few: "The formula has three quantities that can change, one version for each.",
          again: { speed: "ω²", mass: "m", radius: "r" }[what],
        };
      },
    },
    {
      id: "slope", goal: 2, std: ["S-ID.C.7", "N-Q.A.1", "§112.45(c)(2)(C)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const g = r.pick([4, 5, 8, 10]), mm = r.pick([2, 3, 4, 5, 6]), at = r.pick([40, 50, 60, 80]), n = g * mm * 1e-6 * at * 1000, top = [1, 2, 3, 4, 5].find(v => n <= v * .98) ?? 5;
        return {
          ask: `The line shows the force of a motor over ω². Its weight has a mass of ${g} g. How far is the center of mass from the shaft, in millimeters?`,
          figure: graph({ curves: [{ f: x => n * x / at }], points: [[at, n, `${text(n, 2)} N`]], x: [0, 100], y: [0, top], xstep: 20, ystep: top / (top === 1 ? 5 : top), xname: "ω² in thousand rad²/s²", yname: "Force in N", size: [440, 185],
            alt: `A graph of the force over the square of the angular speed. It is a straight line from zero through a point at ${at} thousand and ${text(n, 2)} newtons.` }),
          number: mm, within: .06, unit: "mm",
          slips: [[mm / 1000, "This is the radius in meters."], [n / at * 1000, "This is the slope alone. It still has the mass in it."]],
          why: `The slope of the line is mass times radius. Divide it by the mass.`,
          work: [`Slope: ${text(n, 2)} ÷ ${text(at * 1000)} is ${g * mm} millionths of a kg·m.`, `Divided by ${text(g / 1000, 3)} kg that is ${text(mm / 1000, 3)} m, or ${mm} mm.`],
          again: round(n, 2) * 1e6 / (at * 1000 * g),
        };
      },
    },
    {
      id: "claim", goal: 2, std: ["§112.45(c)(2)(C)", "A-SSE.A.1"], level: 3, points: 2, minutes: 2,
      make(r) {
        const f = r.pick([10, 12, 15, 20, 25, 30]), first = r.int(10, 40) / 100, n = [1, 2].map(k => round(first * k * k, 2));
        return {
          ask: `A motor pushes with ${text(n[0], 2)} N at ${f} turns a second and with ${text(n[1], 2)} N at ${2 * f}. A student says: "Twice the turns, twice the force." Is that right? Say why.`,
          lines: 3,
          words: `No. The turns are doubled, but ${text(n[1], 2)} N is 4 times ${text(n[0], 2)} N. The force grows with the square of the speed.`,
          score: [[1, "Says no and compares the two forces: 4 times as much."], [1, "Says that the force grows with the square of the speed."]],
          why: `The force over the turns a second is no straight line. Over their square it is one.`,
          again: [[n[1], n[0] * push2(2, 3, 2 * f) / push2(2, 3, f)]],
        };
      },
    },
    {
      id: "strip", goal: 3, std: ["PH.2", "SEP Using Mathematics and Computational Thinking (9-12)"], level: 2, points: 2, minutes: 2, family: "count",
      make(r) {
        const s = r.pick([.05, .1, .2, .25, .5]), n = s === .5 ? r.int(10, 14) : s === .05 ? r.int(3, 9) : r.int(4, 14), f = Math.round(n / s), t = text(s, s * 10 % 1 ? 2 : 1);
        return {
          ask: `The recording shows the force on the case for ${t} seconds. How many times does the motor turn in a second?`,
          figure: wave({ waves: [["Force", f, 1]], seconds: s, unit: "s", size: 460, alt: `A wave with ${n} whole waves, one behind the other, in ${t} seconds.` }),
          number: f, unit: "turns a second",
          slips: [[n, "This is the count in the recording, and the recording is shorter than a second."], [n * s, "The count was multiplied by the time. It has to be divided."], [2 * f, "The waves were counted up and down. One turn is one whole wave."]],
          why: "One whole wave is one turn. Divide the count by the time.",
          work: [`${n} ÷ ${t} = ${text(f)}`],
          again: n * Math.round(1 / s),
        };
      },
    },
    {
      id: "peaks", goal: 3, std: ["PH.2"], level: 1, points: 1, minutes: 1, family: "count",
      make(r) {
        const s = r.pick([.2, .25, .4, .5]), n = r.pick([8, 10, 12, 14, 16, 18].filter(q => Math.abs(q / s - Math.round(q / s)) < 1e-9)), t = text(s, s === .25 ? 2 : 1), f = n / s;
        return {
          ask: `In a recording of a motor it takes ${t} seconds from the first of ${n + 1} peaks to the last. How many times does the motor turn in a second?`,
          ...r.options(f, [
            [(n + 1) / s, "The peaks were counted. The time runs over the gaps, and there is one gap less."],
            [n, "This is the number of turns between the two peaks. It still has to be divided by the time."],
            [(n - 1) / s, "One gap is missing. There is one gap less than there are peaks."],
            [n + 1, "These are the peaks. Count the gaps and divide by the time."],
            [2 * f, "This is twice too much. One gap is one whole turn."],
          ], { d: 0 }),
          why: `${n + 1} peaks have ${n} gaps, and one gap is one turn.`,
          work: [`${n} ÷ ${t} = ${text(f)}`],
          again: text(Math.round(n * 100 / (s * 100))),
        };
      },
    },
    {
      id: "minute", goal: 3, std: ["Physics 1 5.1.A", "N-Q.A.1"], level: 1, points: 1, minutes: 1,
      make(r) {
        const f = r.int(25, 190), up = r.chance(.25);
        return {
          ask: up ? `A motor turns ${f} times a second. How many turns is that in a minute?` : `A data sheet says ${text(60 * f)} turns a minute. How many turns is that in a second?`,
          number: up ? 60 * f : f, unit: up ? "turns a minute" : "turns a second",
          slips: up ? [[round(f / 60, 2), "A minute has more turns than a second, so the number gets larger."], [f * 100, "A minute has 60 seconds."]] : [[3600 * f, "A second has fewer turns than a minute, so the number gets smaller."], [60 * f / 100, "A minute has 60 seconds."]],
          why: "A minute has 60 seconds.",
          work: [up ? `${f} × 60 = ${text(60 * f)}` : `${text(60 * f)} ÷ 60 = ${f}`],
          again: up ? Array.from({ length: 60 }, () => f).reduce(plus) : W(60 * f) / 60 / (2 * Math.PI),
        };
      },
    },
    {
      id: "which", goal: 4, std: ["Physics 1 2.9.A", "§112.45(c)(5)(D)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const A = [r.pick([8, 10, 12]), 5, 50], B = [r.pick([1, 1.5]), 3, 170], to = r.int(0, 2), f = to === 0 ? r.pick([30, 35, 40]) : r.pick([100, 120, 140, 160]), n = round(to === 0 ? push(A[0], A[1], f) : to === 1 ? push(B[0], B[1], f) : push(B[0], B[1], f) / 4, 2);
        const near = (m, q) => q[2] >= f && Math.abs(m(q[0], q[1], f) - n) < .02, row = (name, q) => [name, `${text(q[0], q[0] % 1 ? 1 : 0)} g`, `${q[1]} mm`, `${q[2]} turns a second`], got = round(push(...(to === 0 ? A : B).slice(0, 2), f), 2);
        return {
          ask: `A game wishes for ${text(n, 2)} N at ${f} shakes a second. Which motor can do it?`,
          given: [["Motor", "Mass", "Radius", "Fastest"], row("A", A), row("B", B)],
          choices: ["Motor A", "Motor B", "Neither of them"], right: to, keepOrder: true,
          slips: [0, 1, 2].map(i => i === to ? null : i === 2 ? "One of them can. Work out its force at this speed." : i === 0 ? "Motor A can't turn this fast." : to === 0 ? "Motor B is much too weak at this speed." : `Motor B gets to this speed, but there it pushes with ${text(got, 2)} N.`),
          why: to === 2 ? `Motor A is too slow, and motor B pushes with ${text(got, 2)} N at ${f} turns a second, four times as hard as the game wishes.` : `At ${f} turns a second motor ${"AB"[to]} pushes with ${text(n, 2)} N.`,
          work: [`ω = 2π × ${f} = ${text(W(f), 1)}`, `Motor ${to === 0 ? "A" : "B"}: ${RULE} = ${text(got, 2)} N`],
          again: near(push2, A) ? "Motor A" : near(push2, B) ? "Motor B" : "Neither of them",
        };
      },
    },
    {
      id: "second-motor", goal: 4, std: ["SEP Using Mathematics and Computational Thinking (9-12)", "A-SSE.A.1", "HS.PS2.A"], level: 3, points: 3, minutes: 3,
      make(r) {
        const k = r.pick([2, 3, 4]), f = r.pick([30, 35, 40, 45]), n = r.pick([1.5, 2, 2.5, 3]), big = k * k * n, d = v => text(v, v % 1 ? 1 : 0);
        return {
          ask: `A motor pushes with ${d(n)} N at ${f} turns a second. How hard does it push at ${k * f}? A game wishes for ${d(n)} N there too. What must be different in a second motor?`,
          lines: 4,
          words: `At ${k * f} turns a second the same motor would push with ${d(big)} N, ${k * k} times as hard. A second motor needs a lighter weight, or one closer to the shaft. Its mass times radius is ${PART[k]} of the first motor's, and then it pushes with ${d(n)} N at ${k * f} turns a second.`,
          score: [[1, `${d(big)} N, or "${k * k} times as hard"`], [1, "The second motor has a lighter weight or a smaller radius."], [1, `Mass times radius is ${PART[k]} of the first motor's, because ω² is ${k * k} times as large.`]],
          why: `One motor has one curve. For the same force at another speed the weight has to be another one.`,
          again: [[big, n * push2(9, 5, k * f) / push2(9, 5, f)], [push2(9, 5, f), push2(9 / k / k, 5, k * f)]],
        };
      },
    },
    {
      id: "shaker", goal: 4, std: ["SEP Using Mathematics and Computational Thinking (9-12)", "A-SSE.A.1"], level: 3, points: 3, minutes: 3,
      make(r) {
        const k = r.pick([2, 2, 3]), left = r.int(2, k === 2 ? 8 : 5) / 10, a = round(left * k * k, 1), f = r.pick([40, 45, 50, 55]);
        return {
          ask: `A shaker swings a weight ${text(a, 1)} mm to each side, ${f} times a second. Now it should shake ${k * f} times a second and push as hard as before. How far must it swing, and what keeps a motor with a turning weight from doing the same?`,
          lines: 4,
          words: `It must swing ${text(left, 1)} mm. The shakes are ${TIMES[k]} as fast, so ω² is ${k * k} times as large, and the swing has to be ${PART[k]} of what it was. In a motor the radius takes the place of the swing. It is fixed in metal, so a faster motor always pushes harder.`,
          score: [[1, `${text(left, 1)} mm`], [1, `Says that ω² is ${k * k} times as large, so the swing is ${PART[k]} of what it was.`], [1, "Says that mass and radius of a motor are fixed, or that its force always grows with its speed."]],
          why: `In ${RULE} the swing stands in the place of r, and a signal can change it.`,
          again: [[left, a * push2(1, 1, f) / push2(1, 1, k * f)]],
        };
      },
    },
  ],
};
