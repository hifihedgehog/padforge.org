// The questions of E12, Adding Up a Turn.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { graph, round, text } from "./lib.mjs";

// A number with the decimals it has, and no more.
const n = v => text(v, (String(+v.toFixed(6)).split(".")[1] ?? "").length), plus = l => l.reduce((a, b) => a + b, 0);
const TIME = "Time in seconds", RATE = "Rate in degrees per second";
// The area under a function, added up from many midpoints. Exact for straight lines that bend between two pieces.
const area = (f, a, b, parts = 3600) => { let s = 0; for (let i = 0; i < parts; i++) s += f(a + (b - a) * (i + .5) / parts); return s * (b - a) / parts; };
// The sum of a rule over n intervals.
const sums = (f, a, b, m) => { const h = (b - a) / m, k = [...Array(m).keys()]; return { left: h * plus(k.map(i => f(a + i * h))), right: h * plus(k.map(i => f(a + (i + 1) * h))), midpoint: h * plus(k.map(i => f(a + (i + .5) * h))) }; };

export default {
  lesson: "E12",
  title: "Adding Up a Turn",
  grades: [11, 13],
  goals: [
    "Read the area under a graph of a turning rate as the angle turned, with its unit and its sign.",
    "Add up rate times time with left, right, midpoint and trapezoid sums, and write the exact total as an integral.",
    "Compare how the error of each sum changes when the number of intervals doubles.",
    "Work out how a small constant error in a rate grows in the sum, and take it away.",
  ],
  questions: [
    {
      id: "unit", goal: 1, std: ["Calculus AB CHA-4.A", "N-Q.A.1"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [it, all, time] = r.pick([
          ["A controller turns", "°", "s"], ["A wheel turns", "turns", "min"], ["A motor turns", "rad", "s"], ["A fan turns", "turns", "s"], ["A car drives", "m", "s"],
          ["A train drives", "km", "h"], ["A pump runs", "liters", "min"], ["A printer runs", "pages", "min"], ["A heater runs", "J", "s"], ["A phone loads a film", "MB", "s"],
        ]), rate = `${all}/${time}`;
        return {
          ask: `${it}. A graph shows its rate in ${rate}, over the time in ${time}. What is the unit of the area under the graph?`,
          choices: [all, rate, time, `${rate}\u00b2`], right: 0, slips: [null, "This is the unit of the height. An area is height times width.", "This is the unit of the width. An area is height times width.", "Here the height was divided by the width. That gives the slope of the graph."],
          why: `The height is in ${rate} and the width in ${time}. Multiplied, ${time} cancels and ${all} is left.`,
          few: "There are ten kinds of rate, and the choices change their places.",
          again: rate.split("/")[0],
        };
      },
    },
    {
      id: "straight-lines", goal: 1, std: ["Calculus AB CHA-4.A", "Physics 1 5.1.A", "§112.45(c)(5)(A)"], level: 2, points: 2, minutes: 2, family: "area",
      make(r) {
        const A = 10 * r.int(3, 9), a = r.int(1, 2), b = r.int(1, 3), c = r.int(1, 2), T = a + b + c, flat = A * b, slopes = A * (a + c) / 2, f = t => t < a ? A * t / a : t <= a + b ? A : A * (T - t) / c;
        return {
          ask: "The graph shows how fast a controller turns. How far does it turn in all?",
          figure: graph({ curves: [{ f }], x: [0, T], y: [0, 100], xstep: 1, ystep: 20, xname: TIME, yname: RATE, size: [440, 210], alt: `A graph of a turning rate made of three straight lines. It rises from 0 to ${A} degrees per second in the first ${a === 1 ? "second" : `${a} seconds`}, stays there until ${a + b} seconds, and is back at 0 after ${T} seconds.` }),
          number: A * a / 2 + A * b + A * c / 2, unit: "degrees",
          // The flat part and the two slopes can be the same number. Then one sentence covers both slips.
          slips: [[A * T, "Both slopes were counted as full rectangles. A triangle is half of one."], [A, "This is the highest rate. The angle is the area under the line."], [flat, flat === slopes ? "A part is missing. The flat part and the two slopes all count." : "This is the flat part alone. The two slopes count too."], [slopes, "These are the two slopes alone. The flat part counts too."]].filter(([v], i, l) => v !== A * (T + b) / 2 && l.findIndex(q => q[0] === v) === i),
          why: "The angle is the area under the line: a triangle, a rectangle and another triangle.",
          work: [`First triangle: $0.5 \\cdot ${A} \\cdot ${a} = ${n(A * a / 2)}$`, `Rectangle: $${A} \\cdot ${b} = ${flat}$`, `Second triangle: $0.5 \\cdot ${A} \\cdot ${c} = ${n(A * c / 2)}$`, `Together: $${n(A * a / 2)} + ${flat} + ${n(A * c / 2)} = ${n(A * (T + b) / 2)}$ degrees`],
          again: (T + b) / 2 * A,
        };
      },
    },
    {
      id: "below-zero", goal: 1, std: ["Calculus AB CHA-4.A", "Physics 1 5.1.A"], level: 2, points: 3, minutes: 3, family: "area",
      make(r) {
        const p = r.pick([2, 4]), q = r.pick([2, 4]), [A, B] = r.pick([[20, 40], [20, 60], [40, 20], [40, 60], [60, 20], [60, 40], [40, 40], [60, 60], [20, 20]].filter(([a, b]) => a * p !== b * q)), up = r.pick([1, -1]);
        const f = t => up * (t <= p ? A * (1 - Math.abs(t - p / 2) / (p / 2)) : -B * (1 - Math.abs(t - p - q / 2) / (q / 2))), one = up * p * A / 2, two = -up * q * B / 2;
        return {
          ask: "The graph shows how fast a controller turns, in degrees per second. A turn to the left counts as plus. Where does it point at the end, measured from where it began? Give the angle with its sign.",
          figure: graph({ curves: [{ f }], x: [0, p + q], y: [-60, 60], xstep: 1, ystep: 20, xname: "s", yname: "Rate", size: [440, 220], alt: `A graph of a turning rate made of straight lines. From 0 to ${p} seconds it goes ${up > 0 ? "up" : "down"} to ${n(up * A)} degrees per second and back to 0. From ${p} to ${p + q} seconds it goes ${up > 0 ? "down" : "up"} to ${n(-up * B)} degrees per second and back to 0.` }),
          number: one + two, unit: "degrees",
          slips: [[Math.abs(one) + Math.abs(two), "Both pieces were counted as plus. Below 0 the controller turns to the right, and that counts as minus."], ...(-(one + two) === one ? [[one, "Only the first piece was counted, or the sign was turned around."]] : [[-(one + two), "The sign was turned around. Above 0 counts as plus."], [one, "Only the first piece was counted."]])],
          why: `The piece above 0 counts as plus, and the piece below 0 counts as minus. Each one is a triangle.`,
          work: [`First piece: $0.5 \\cdot ${up > 0 ? A : `(${n(-A)})`} \\cdot ${p} = ${n(one)}$`, `Second piece: $0.5 \\cdot ${up > 0 ? `(${n(-B)})` : B} \\cdot ${q} = ${n(two)}$`, `Together: $${n(one + two)}$ degrees`],
          again: round(area(f, 0, p + q), 6),
        };
      },
    },
    {
      id: "readings", goal: 2, std: ["Calculus AB LIM-5.A", "MA.912.C.4.2", "F-BF.A.1a"], level: 2, points: 2, minutes: 2, family: "sum",
      make(r) {
        const h = r.pick([.1, .2, .5]), unit = { .1: 10, .2: 5, .5: 2 }[h], v = [0, r.int(3, 7), r.int(8, 12), r.int(6, 12), r.int(2, 5)].map(k => k * unit * (h === .5 ? 4 : 1)), first = v.slice(0, 4), sum = plus(first) * h;
        return {
          ask: `A gyroscope gives a reading every ${n(h)} seconds. Take each reading for the time until the next one. How far does the controller turn from the first reading to the last?`,
          given: [["Time in seconds", ...v.map((_, i) => n(i * h))], ["Degrees per second", ...v.map(n)]],
          number: round(sum, 6), unit: "degrees",
          slips: [[plus(first), `The rates were added, but each one lasts only ${n(h)} seconds.`], [round(plus(v) * h, 6), "All five readings were used. After the last one there is no more time to count."], [round(plus(v) * h * 4 / 5, 6), "This is the mean of all five readings times the whole time. Each reading has to count until the next one."]].filter(([q], i, l) => Math.abs(q - sum) > 1e-6 && l.findIndex(p => p[0] === q) === i),
          why: `This is a left sum with four intervals. Each interval is ${n(h)} seconds wide and has the reading at its start.`,
          work: [`$${first.map(n).join(" + ")} = ${n(plus(first))}$`, `$${n(plus(first))} \\cdot ${n(h)} = ${n(sum)}$ degrees`],
          // As a game does it: the old angle plus one piece, reading by reading.
          again: round(v.slice(1).reduce((angle, _, i) => angle + v[i] * h, 0), 6),
        };
      },
    },
    {
      id: "formula-sum", goal: 2, std: ["Calculus AB LIM-5.A", "MA.912.C.4.1", "MA.912.C.4.2"], level: 2, points: 3, minutes: 3, family: "sum",
      make(r) {
        const [k, c] = r.pick([[40, 2], [60, 2], [80, 2], [120, 2], [40, 3], [60, 3], [80, 3], [30, 4], [20, 4]]), m = r.pick([2, 4]), rule = r.pick(["left", "right", "midpoint"]), f = t => k * t * (c - t), s = sums(f, 0, 1, m), at = [...Array(m).keys()].map(i => (i + { left: 0, right: 1, midpoint: .5 }[rule]) / m);
        // The closed forms of the three sums for the rate kct - kt^2.
        const closed = { left: k * c * (m - 1) / (2 * m) - k * (m - 1) * (2 * m - 1) / (6 * m * m), right: k * c * (m + 1) / (2 * m) - k * (m + 1) * (2 * m + 1) / (6 * m * m), midpoint: k * c / 2 - k * (1 / 3 - 1 / (12 * m * m)) }[rule];
        return {
          ask: `A controller turns for one second. Its rate is $w(t) = ${k}t(${c} - t)$ degrees per second. Work out the ${rule} sum with ${m} intervals. Round to two decimals.`,
          number: round(s[rule], 2), round: 2, unit: "degrees",
          slips: [...["left", "right", "midpoint"].filter(q => q !== rule).map(q => [round(s[q], 2), `This is the ${q} sum.`]), [round(s[rule] * m, 2), `These are the rates alone. Each one lasts ${n(1 / m)} seconds.`]].filter(([v], i, l) => Math.abs(v - s[rule]) > .01 && l.findIndex(p => p[0] === v) === i),
          why: `Each interval is ${n(1 / m)} seconds wide. The ${rule} sum takes the rate ${rule === "midpoint" ? "in the middle" : `at the ${rule} end`} of each one.`,
          work: [...at.map(t => `$w(${n(t)}) = ${n(f(t))}$`), `$(${at.map(t => n(f(t))).join(" + ")}) \\cdot ${n(1 / m)} \\approx ${text(round(s[rule], 2), 2)}$ degrees`],
          again: round(closed, 2),
        };
      },
    },
    {
      id: "integral", goal: 2, std: ["Calculus AB CHA-4.D", "Calculus AB CHA-4.E", "MA.912.C.4.3"], level: 1, points: 1, minutes: 1,
      make(r) {
        const it = r.pick(["A controller", "A wheel", "A camera", "A valve"]), a = r.int(0, 4), b = a + r.int(2, 5), f = t => t * t + 2, exact = b ** 3 / 3 + 2 * b - a ** 3 / 3 - 2 * a;
        // Each choice with what it gives for one rate, t squared plus 2.
        const list = [
          [`$\\int_${a}^${b} w(t) dt$`, exact, null],
          [`$w(${b}) - w(${a})$`, f(b) - f(a), "This is how much the rate changed. The angle is the area under the rate."],
          [`$w(${b}) \\cdot (${b} - ${a})$`, f(b) * (b - a), "This takes the last rate for the whole time."],
          [`$\\frac{w(${b}) - w(${a})}{${b} - ${a}}$`, (f(b) - f(a)) / (b - a), "This is how fast the rate changes, on average."],
        ];
        return {
          ask: `${it} turns at $w(t)$ degrees per second. Which of these is the angle it turns from ${a} to ${b} seconds?`,
          choices: list.map(q => q[0]), right: 0, slips: list.map(q => q[2]),
          why: `The integral adds up rate times a tiny piece of time, from ${a} to ${b} seconds.`,
          again: list.reduce((best, q) => Math.abs(q[1] - area(f, a, b)) < Math.abs(best[1] - area(f, a, b)) ? q : best)[0],
        };
      },
    },
    {
      id: "too-small", goal: 2, std: ["Calculus AB LIM-5.A", "MA.912.C.4.1"], level: 3, points: 3, minutes: 3,
      make(r) {
        const up = r.pick([true, false]), rule = r.pick(["left", "right"]), lo = 10 * r.int(0, 3), hi = 10 * r.int(6, 12), m = r.pick([4, 5, 10]), [a, b] = up ? [lo, hi] : [hi, lo], small = up === (rule === "left"), s = sums(t => a + (b - a) * t * (2 - t), 0, 1, m)[rule];
        return {
          ask: `The rate of a turn ${up ? "rises" : "falls"} all the time, from ${a} to ${b} degrees per second. Is a ${rule} sum with ${m} intervals smaller or larger than the real turn? Explain why.`,
          why: `The ${rule} end of each interval has its ${small ? "lowest" : "highest"} rate, because the rate ${up ? "rises" : "falls"} all the time.`,
          lines: 4,
          words: `It is ${small ? "smaller" : "larger"}, because every rectangle ${small ? "stays below" : "sticks out above"} the curve.`,
          score: [[1, small ? "Smaller" : "Larger"], [1, `The ${rule} end of each interval has its ${small ? "lowest" : "highest"} rate, because the rate ${up ? "rises" : "falls"}.`], [1, `The rectangles ${small ? "stay below" : "stick out above"} the curve, in words or in a drawing.`]],
          again: [[small ? -1 : 1, Math.sign(s - (a + (b - a) * 2 / 3))]],
        };
      },
    },
    {
      id: "doubling", goal: 3, std: ["Calculus AB LIM-5.A", "HS-ALG-PS-03", "S1-XCS-XC-05"], level: 2, points: 2, minutes: 1, family: "error",
      make(r) {
        const rule = r.pick(["left", "right", "midpoint", "trapezoid"]), half = rule === "left" || rule === "right", m = r.pick([4, 5, 6, 8, 10, 20]), e = r.int(2, 15) * .16, right = half ? e / 2 : e / 4;
        const low = r.pick(half ? [1, 1, 0] : [1, 0]), high = r.sample([[round(e, 2), "The error doesn't stay the same. Narrower intervals follow the curve more closely."], [round(2 * e, 2), "More intervals make the error smaller, and this is larger."], [round(e * 3 / 4, 2), half ? "More than a quarter of the error goes away." : "Three quarters go away. A quarter is left."]], 2 - low);
        return {
          ask: `The rate of a turn rises along a smooth curve. A ${rule} sum with ${m} intervals is off by ${n(e)} degrees. About how far is it off with ${2 * m} intervals?`,
          ...r.options(round(right, 2), [
            [round(half ? e / 4 : e / 2, 2), half ? "A quarter is left for a midpoint or a trapezoid sum." : "Half is left for a left or a right sum."],
            ...(low ? [[round(half ? e / 8 : e / 16, 2), half ? "Three doublings take away that much, and this is one." : "Two doublings take away that much, and this is one."]] : []),
            ...high,
          ], { d: 2, unit: " degrees" }),
          why: `With twice as many intervals, the error of a ${rule} sum gets about ${half ? "half" : "a quarter"} as large.`,
          // The error goes with 1/n for the ends of an interval, and with 1/n squared for its middle and for trapezoids.
          again: `${text(round(e * m ** (half ? 1 : 2) / (2 * m) ** (half ? 1 : 2), 2), 2)} degrees`,
        };
      },
    },
    {
      id: "next-row", goal: 3, std: ["Calculus AB LIM-5.A", "HS-ALG-PS-03", "MA.912.C.4.2"], level: 3, points: 2, minutes: 2, family: "error",
      make(r) {
        const m = r.pick([2, 4, 5, 10]), a = r.int(5, 30) * .4, b = r.int(3, 12) * .16, swap = r.pick([true, false]), row = (k, x, y) => [String(k), ...(swap ? [y, x] : [x, y])], end = [a / 4, b / 16];
        return {
          ask: `Two sums add up the same turn. One is a left sum, and the other one is a trapezoid sum. The table has their errors in degrees. Fill in the errors that you expect with ${4 * m} intervals.`,
          table: [["Intervals", "Sum 1", "Sum 2"], row(m, text(a, 2), text(b, 2)), row(2 * m, text(a / 2, 2), text(b / 4, 2)), row(4 * m, null, null)],
          blanks: (swap ? [end[1], end[0]] : end).map(v => ({ answer: round(v, 2), round: 2 })),
          why: `Sum ${swap ? 2 : 1} loses half of its error each time, so it is the left sum. Sum ${swap ? 1 : 2} loses three quarters, so it is the trapezoid sum.`,
          score: [[1, `Half of ${text(a / 2, 2)} for Sum ${swap ? 2 : 1}`], [1, `A quarter of ${text(b / 4, 2)} for Sum ${swap ? 1 : 2}`]],
          again: [a * m / (4 * m), b * m ** 2 / (4 * m) ** 2].map(v => +v.toFixed(2)).sort((x, y) => swap ? x - y : y - x),
        };
      },
    },
    {
      id: "every-nth", goal: 3, std: ["Calculus AB LIM-5.A", "N-Q.A.1"], level: 1, points: 1, minutes: 1,
      make(r) {
        const it = r.pick(["A gyroscope", "A phone", "A controller"]), f = r.pick([50, 100, 200, 250, 500]), k = r.pick([5, 10, 20, 25].filter(q => q < f / 1.5)), all = r.pick([1, 2]) === 1;
        return {
          ask: `${it} gives ${f} readings of its turning rate each second. A program uses every ${k}th one${all ? "" : " and adds them up"}. For how many seconds does each of these readings have to stand?`,
          number: round(k / f, 6), unit: "seconds",
          slips: [[round(1 / f, 6), "This is the time between two readings of the sensor. The program skips most of them."], [round(f / k, 6), "This is how many readings the program uses in a second."]].filter(([v]) => Math.abs(v - k / f) > 1e-9),
          why: `The program uses ${n(f / k)} readings a second, so its intervals are ${n(k / f)} seconds wide.`,
          again: round(1 / (f / k), 6),
        };
      },
    },
    {
      id: "still", goal: 4, std: ["F-LE.A.1b", "Physics 1 5.1.A", "§127.406(d)(11)(G)"], level: 2, points: 2, minutes: 1, family: "drift",
      make(r) {
        const rest = r.int(1, 9) / 10, m = r.pick([2, 3, 4, 5, 10]);
        return {
          ask: `A sensor lies still, but it reads ${n(rest)} degrees per second all the time. A game adds that up. What does its sum say after ${m} minutes?`,
          number: round(rest * 60 * m, 6), unit: "degrees",
          slips: [[round(rest * m, 6), "The minutes were not turned into seconds."], [round(rest * 60, 6), "This is the sum after one minute."], [rest, "This is the rate. The sum adds it up second by second."]].filter(([v]) => Math.abs(v - rest * 60 * m) > 1e-6),
          why: `The sum grows by ${n(rest)} degrees in every second, and ${m} minutes have ${60 * m} seconds.`,
          work: [`$${n(rest)} \\cdot ${60 * m} = ${n(rest * 60 * m)}$ degrees`],
          again: (() => { let tenths = 0; for (let i = 0; i < 60 * m; i++) tenths += Math.round(rest * 10); return tenths / 10; })(),
        };
      },
    },
    {
      id: "repair", goal: 4, std: ["F-BF.A.1a", "§127.406(d)(11)(G)", "HS-SYS-HW-30"], level: 2, points: 3, minutes: 2, family: "drift",
      make(r) {
        const rest = r.pick([-1, 1, 1]) * r.int(2, 9) / 10, t = r.pick([5, 10, 15, 20, 30]), real = 5 * r.int(6, 36), sum = round(real + rest * t, 6);
        return {
          ask: `At rest, a sensor reads ${n(rest)} degrees per second. A controller turns for ${t} seconds, and the sum of its readings says ${n(sum)} degrees. How far did it really turn?`,
          number: real, unit: "degrees",
          slips: [[round(sum + rest * t, 6), "The rest was added once more. It has to be taken away."], [sum, "The rest is still in this sum."], [round(sum - rest, 6), "The rest was taken away once. It is in every second of the turn."]].filter(([v], i, l) => Math.abs(v - real) > 1e-6 && l.findIndex(p => p[0] === v) === i),
          why: `In ${t} seconds the rest puts ${n(rest * t)} degrees into the sum. Take them away.`,
          work: [`$${n(rest)} \\cdot ${t} = ${n(rest * t)}$`, `$${n(sum)} - ${rest < 0 ? `(${n(rest * t)})` : n(rest * t)} = ${n(real)}$ degrees`],
          again: round((sum / t - rest) * t, 6),
        };
      },
    },
    {
      id: "find-rest", goal: 4, std: ["F-LE.A.1b", "PH.1", "HS-SYS-HW-30"], level: 2, points: 2, minutes: 2, family: "drift",
      make(r) {
        const T = r.pick([20, 30, 40, 50, 60]), rest = r.int(2, 9) / 10, S = round(rest * T, 6), top = S > 30 ? 60 : S > 15 ? 30 : 15;
        return {
          ask: `A sensor lies still for ${T} seconds. The graph shows what the sum of its readings says. What does the sensor read at rest?`,
          figure: graph({ curves: [{ f: t => rest * t }], points: [[T, S, `${n(S)} degrees`]], x: [0, T], y: [0, top], xstep: 10, ystep: top / 3, xname: TIME, yname: "Sum in degrees", size: [440, 210], alt: `A graph of a sum over ${T} seconds. It is a straight line from 0 up to ${n(S)} degrees after ${T} seconds.` }),
          number: rest, unit: "degrees per second",
          slips: [[S, `This is the sum after ${T} seconds. The rate is what one second adds.`], [round(T / S, 6), "The seconds were divided by the degrees."]].filter(([v]) => Math.abs(v - rest) > 1e-6),
          why: "The line is straight, so every second adds the same angle. Its slope is the rate that the sensor reads.",
          work: [`$${n(S)} \\div ${T} = ${n(rest)}$ degrees per second`],
          again: round((rest * T - rest * T / 2) / (T - T / 2), 6),
        };
      },
    },
    {
      id: "more-readings", goal: 4, std: ["F-LE.A.1b", "Calculus AB CHA-4.D", "§127.406(d)(11)(G)"], level: 3, points: 3, minutes: 3,
      make(r) {
        const rest = r.int(2, 9) / 10, T = r.pick([30, 60, 120]), S = round(rest * T, 6), f = r.pick([50, 100, 200, 250]), times = r.pick([2, 4, 10]), more = f * times;
        return {
          ask: `A sensor lies still and reads ${n(rest)} degrees per second. It gives ${f} readings each second, and after ${T} seconds their sum says ${n(S)} degrees. Would ${n(more)} readings each second repair this? Explain, and say what does repair it.`,
          why: `The rate is wrong by ${n(rest)} degrees per second in every reading. More readings add up the same wrong rate.`,
          lines: 4,
          words: `No, the sum still says ${n(S)} degrees. There are more readings, but each one counts for a shorter time, and the rate is as wrong as before. To repair it, measure what the sensor reads at rest and take that away from every reading.`,
          score: [[1, `No, or the sum stays at ${n(S)} degrees.`], [1, "Every reading is wrong by the same rate, and more of them don't change that."], [1, "Measure the rest first, and take it away from every reading."]],
          again: [[S, round(plus(Array(more).fill(rest / more)) * T, 6)]],
        };
      },
    },
  ],
};
