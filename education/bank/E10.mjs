// The questions of E10, Bend the Curve.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { graph, round, text } from "./lib.mjs";

const two = v => text(v, 2), three = v => text(v, 3), abs = Math.abs;
const rest = d => round(1 - d, 2);
/** What the game gets: nothing up to the dead zone d, then shift, stretch and power. */
const curve = (d, n) => x => x <= d + 1e-9 ? 0 : ((x - d) / (1 - d)) ** n;
/** The second part of the rule as a formula. */
const rule = (d, n) => { const f = d ? `\\frac{x - ${two(d)}}{${two(rest(d))}}` : "x"; return n === 1 ? `$${f}$` : d ? `$\\left(${f}\\right)^${n}$` : `$x^${n}$`; };
/** The same with its left side, as one formula. */
const law = (name, d, n) => `$${name} = ${rule(d, n).slice(1)}`;
/** Pushes with two decimals that leave a share with two decimals after shift and stretch, so that rounding on the way does no harm: [d, x, u]. */
const NICE = (() => { const o = []; for (let d = 5; d <= 40; d++) for (let u = 10; u <= 90; u += 5) { const x = d + u * (100 - d) / 100; if (abs(x - Math.round(x)) < 1e-9) o.push([d / 100, Math.round(x) / 100, u / 100]); } return o; })();
const DEAD = [...new Set(NICE.map(q => q[0]))].filter(d => NICE.filter(q => q[0] === d).length > 3);
/** The power that turns u into y, found by halving the interval. */
const seek = (u, y) => { let a = .1, b = 9; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (u ** m > y) a = m; else b = m; } return (a + b) / 2; };
/** A dead zone, a power and two pushes whose powers of x differ by 0.3 or more. */
const APART = (() => { const o = []; for (let d = 12; d <= 28; d++) for (let n = 15; n <= 28; n++) for (const a of [.4, .45, .5]) for (const b of [.75, .8, .85]) { const [p, q] = [a, b].map(x => Math.log(curve(d / 100, n / 10)(x)) / Math.log(x)); if (p - q > .3) o.push([d / 100, n / 10, a, b]); } return o; })();
const PUSH = "Push x", GAME = "What the game gets, y";

export default {
  lesson: "E10",
  title: "Bend the Curve",
  grades: [9, 12],
  goals: [
    "Write a stick's response as a piecewise function with the domain of each part.",
    "Explain the dead zone as a shift and a stretch, and say what both do to a graph.",
    "Find average rates of change near the center and near the rim and compare them.",
    "Find the dead zone and the power of an unknown curve from measured points.",
  ],
  questions: [
    {
      id: "inside", goal: 1, std: ["F-IF.B.4", "A2.F.2"], level: 1, points: 1, minutes: 1,
      make(r) {
        // With the power 3 the push lies so far inside that the second part would give a negative number one can see.
        const n = r.chance(.35) ? 2 : 3, d = r.int(n === 3 ? 24 : 12, 35) / 100, x = r.chance(.06) ? d : r.int(5, Math.floor(n === 3 ? 120 * d - 20 : 100 * d - 2)) / 100;
        return {
          ask: `A curve has a dead zone of ${two(d)} and a power of ${n}. A full push gives 1. What does the game get for a push of ${two(x)}?`,
          ...r.options(0, [
            [x - d, "This is the push after the shift. Inside the dead zone the first part of the rule holds."],
            [((x - d) / (1 - d)) ** n, "This is the second part of the rule. It holds only above the dead zone."],
            [x ** n, "The dead zone was forgotten. This is the push raised to the power."],
            [x, "This is the push itself. The dead zone turns it into 0."],
            [1 - d, "This is what is left of a full push after the dead zone."],
            [d, "This is the size of the dead zone and not what comes out."],
            [1, "Only a full push gives 1."],
          ].filter(o => round(o[0], 2))),
          why: `The dead zone reaches up to ${two(d)}, and ${two(x)} ${x === d ? "is its edge" : "lies inside it"}. There the first part of the rule gives 0.`,
          again: Math.max(0, Math.round(x * 100) - Math.round(d * 100)) ? "more than 0" : "0",
        };
      },
    },
    {
      id: "which-rule", goal: 1, std: ["F-BF.A.1a", "Precalculus 1.14.A"], level: 1, points: 1, minutes: 1,
      make(r) {
        const d = r.int(8, 35) / 100, n = r.pick([2, 3]), D = two(d), R = two(rest(d));
        const wrong = r.sample([
          [`$(x - ${D})^${n}$`, x => (x - d) ** n, `The stretch is missing. A full push gives only ${two(rest(d) ** n)}.`],
          [`$\\frac{x^${n} - ${D}}{${R}}$`, x => (x ** n - d) / (1 - d), "The power comes last. First take off the dead zone and stretch."],
          [`$\\left(\\frac{x + ${D}}{${R}}\\right)^${n}$`, x => ((x + d) / (1 - d)) ** n, "This moves the curve to the left. The dead zone moves it to the right."],
          [`$\\left(\\frac{x - ${D}}{${D}}\\right)^${n}$`, x => ((x - d) / d) ** n, `Divide by what is left of a full push, and that is ${R}.`],
        ], 3), all = [[rule(d, n), curve(d, n), null], ...wrong];
        return {
          ask: `A curve has a dead zone of ${D} and a power of ${n}. A full push gives 1. Which rule holds for pushes above ${D}?`,
          choices: all.map(a => a[0]), right: 0, slips: all.map(a => a[2]),
          why: `Take off ${D}, divide by ${R} so that a full push is 1 again, then raise to the power ${n}.`,
          // The right rule leaves zero at the edge, gives 1 at the rim, and halfway between them one half to the power.
          again: all.find(([, f]) => abs(f(d + 1e-7)) < 1e-5 && abs(f(1) - 1) < 1e-9 && abs(f((1 + d) / 2) - .5 ** n) < 1e-9)[0],
        };
      },
    },
    {
      id: "work-out", goal: 1, std: ["F-IF.C.7b", "F-BF.A.1a", "§111.42(c)(2)(F)"], level: 2, points: 3, minutes: 3,
      make(r) {
        const d = r.pick(DEAD), n = r.pick([2, 3]), [p, q] = r.sample(NICE.filter(v => v[0] === d), 2).sort((a, b) => a[1] - b[1]), low = r.int(3, Math.round(d * 100)) / 100, xs = [low, p[1], q[1]], f = curve(d, n);
        return {
          ask: `A curve has a dead zone of ${two(d)} and a power of ${n}. A full push gives 1. What does the game get for each push? Round to three decimal places.`,
          table: [[PUSH, ...xs.map(two)], ["Game y", null, null, null]],
          blanks: xs.map(x => ({ answer: f(x), round: 3 })),
          why: `Up to ${two(d)} the game gets 0. Above it, take off ${two(d)}, divide by ${two(rest(d))}, and raise to the power ${n}.`,
          work: [`${two(low)} is in the dead zone, so y is 0.`, ...[p, q].map(([, x, u]) => `$\\frac{${two(x)} - ${two(d)}}{${two(rest(d))}} = ${two(u)}$ and $${two(u)}^${n} ${abs(u ** n - round(u ** n, 3)) < 1e-9 ? "=" : "\\approx"} ${three(u ** n)}$`)],
          score: [[1, "0 for the push in the dead zone."], [2, "One point for each of the other two numbers."]],
          // Counted from the rim: what is missing to a full push, as a part of the way that is left.
          again: xs.map(x => x > d ? Math.exp(n * Math.log(1 - (1 - x) / (1 - d))) : 0),
        };
      },
    },
    {
      id: "write-rule", goal: 1, std: ["F-BF.A.1a", "Precalculus 1.14.A", "MA.912.AR.9.10"], level: 2, points: 3, minutes: 3,
      make(r) {
        const d = r.int(6, 40) / 100, n = r.pick([2, 3, 4]), D = two(d), R = two(rest(d));
        return {
          ask: `A curve has a dead zone of ${D} and a power of ${n}. A full push gives 1. Write its whole rule $f(x)$, and say for which pushes each part holds.`,
          words: `$f(x) = 0$ for $0 \\le x \\le ${D}$, and ${law("f(x)", d, n)} for $${D} < x \\le 1$.`,
          lines: 3,
          score: [[1, `The first part is 0 and holds from 0 to ${D}.`], [1, `The second part takes ${D} off x, divides by ${R} and raises to the power ${n}.`], [1, `The second part holds above ${D} and up to 1. The edge may belong to either part.`]],
          why: `The dead zone needs a part of its own. Without it, the second part would give ${three((-d / (1 - d)) ** n)} for a stick that nobody touches.`,
          again: [[round(((1 - d) / rest(d)) ** n, 6), 1], [round((((1 + d) / 2 - d) / rest(d)) ** n, 6), round(.5 ** n, 6)]],
        };
      },
    },
    {
      id: "graph-moves", goal: 2, std: ["F-BF.B.3", "Precalculus 1.12.A", "MA.912.F.2.2"], level: 1, points: 1, minutes: 1,
      make(r) {
        const d = r.int(5, 40) / 100, n = r.pick([2, 3, 4]), D = two(d), side = { right: `It moves ${D} to the right and gets narrower.` };
        return {
          ask: `The rule $y = x^${n}$ becomes ${law("y", d, n)} with a dead zone. What happens to the part of the graph that rises from 0 to 1?`,
          ...r.options(side.right, [
            [`It moves ${D} to the left and gets narrower.`, `The new curve is 0 at x = ${D}. That is farther to the right.`],
            [`It moves ${D} to the right and gets wider.`, `It was 1 wide. Now it runs from ${D} to 1 and is ${two(rest(d))} wide.`],
            [`It moves ${D} down and gets narrower.`, "A number taken off x moves a graph sideways. Taken off y, it would move it down."],
          ]),
          why: `The curve now starts at x = ${D} and still ends at x = 1, so it is ${two(rest(d))} wide.`,
          again: (() => { const g = x => (x - d) / rest(d), from = -g(0) / (g(1) - g(0)), to = (1 - g(0)) / (g(1) - g(0)); return `It moves ${two(abs(from))} to the ${from > 0 ? "right" : "left"} and gets ${to - from < 1 ? "narrower" : "wider"}.`; })(),
        };
      },
    },
    {
      id: "graph-rule", goal: 2, std: ["F-BF.B.3", "F-IF.C.7b", "MA.912.F.2.4"], level: 2, points: 2, minutes: 2,
      make(r) {
        const d = r.pick([.1, .2, .3, .4]), n = r.pick([1, 2, 3]), u = r.pick([.4, .5, .6, .7]), x = d + u * (1 - d), y = u ** n;
        const n2 = r.pick([1, 2, 3].filter(k => k !== n)), d2 = r.pick([.1, .2, .3, .4].filter(k => abs(k - d) > .01)), n0 = n === 1 ? 2 : n;
        const all = [[d, n, null], [d, n2, `The dead zone fits, but at P this rule gives ${two(u ** n2)}.`], [d2, n, `This curve would leave zero at ${two(d2)}.`], [0, n0, "This rule has no dead zone. Its curve leaves zero at the center."]];
        return {
          ask: `The graph shows a curve with a dead zone. It goes through P at about (${two(x)}, ${two(y)}). Which rule holds above the dead zone?`,
          figure: graph({ curves: [{ f: curve(d, n) }], points: [[x, y, "P"]], xname: PUSH, yname: GAME, xstep: .1, ystep: .2, size: [400, 270],
            alt: `A graph of what the game gets against the push, both from 0 to 1. The curve stays at 0 up to a push of ${two(d)}, then rises through P at about (${two(x)}, ${two(y)}) to (1, 1).` }),
          choices: all.map(a => rule(a[0], a[1])), right: 0, slips: all.map(a => a[2]),
          why: `The curve leaves zero at ${two(d)}, so ${two(d)} comes off x. At P the stretched push is ${two(u)}, and ${n === 1 ? "y is the same number, so the power is 1" : `${two(u)} to the power ${n} is about ${two(y)}`}.`,
          again: (() => { const fits = all.filter(([a, b]) => { const g = curve(a, b); return abs(g(x) - y) < .004 && g(d) === 0 && g(d + .02) > 0; }); if (fits.length !== 1) throw new Error("the graph fits " + fits.length + " rules"); return rule(fits[0][0], fits[0][1]); })(),
        };
      },
    },
    {
      id: "only-shift", goal: 2, std: ["F-BF.B.3", "Precalculus 1.12.A", "MP4"], level: 3, points: 3, minutes: 3,
      make(r) {
        const d = r.int(8, 35) / 100, n = r.pick([2, 3]), D = two(d), R = two(rest(d)), top = (1 - d) ** n;
        return {
          ask: `A programmer gives a stick a dead zone of ${D} and writes $y = (x - ${D})^${n}$ for all pushes above it. What does the game get for a full push? What does a player notice? How do you repair the rule?`,
          words: `A full push gives only ${two(top)}, so the hero never reaches top speed. Divide $x - ${D}$ by ${R} before you raise it to the power. Then a full push gives 1.`,
          score: [[1, `Finds ${two(top)} for a full push.`], [1, "Says that the game never reaches its largest value or top speed."], [1, `Divides by ${R} before the power.`]],
          why: "A shift alone moves the end of the curve out of reach. The stretch brings it back to (1, 1).",
          again: [[round(top, 6), round(Array(n).fill(rest(d)).reduce((a, b) => a * b, 1), 6)], [round(((1 - d) / rest(d)) ** n, 6), 1]],
        };
      },
    },
    {
      id: "rate-table", goal: 3, std: ["F-IF.B.6", "AII-F.IF.6", "MA.912.F.1.3"], level: 2, points: 2, minutes: 2,
      make(r) {
        const d = r.int(4, 18) / 100, n = r.pick([1.5, 2, 2.5, 3]), a = r.pick([.2, .25]), w = r.pick([.05, .1, .2]), xs = [a, round(a + w, 2), round(1 - w, 2), 1], ys = xs.map(x => round(curve(d, n)(x), 3)), m = i => round((ys[i + 1] - ys[i]) / w, 2);
        return {
          ask: "The first table shows what a game gets for four pushes. Find the average rate of change near the center and near the rim. Round to two decimal places.",
          given: [[PUSH, ...xs.map(two)], ["Game y", ...ys.map(three)]],
          table: [["From x", "to x", "Average rate of change"], [two(xs[0]), two(xs[1]), null], [two(xs[2]), two(xs[3]), null]],
          blanks: [0, 2].map(i => ({ answer: m(i), round: 2 })),
          why: `Divide the change in y by the change in x. Both steps are ${two(w)} wide.`,
          work: [0, 2].map(i => `$\\frac{${three(ys[i + 1])} - ${three(ys[i])}}{${two(w)}} = ${two(m(i))}$`),
          // Whole thousandths of y, divided by whole hundredths of x.
          again: [0, 2].map(i => (Math.round(ys[i + 1] * 1000) - Math.round(ys[i] * 1000)) / Math.round(w * 100) / 10),
        };
      },
    },
    {
      id: "rate-formula", goal: 3, std: ["F-IF.B.6", "Precalculus 1.3.A", "AI-F.IF.6"], level: 2, points: 2, minutes: 2, family: "rate",
      make(r) {
        const n = r.pick([2, 3]), [a, b] = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 2).sort((p, q) => p - q).map(v => v / 10), up = b ** n - a ** n, m = round(up / (b - a), 4);
        return {
          ask: `What is the average rate of change of $f(x) = x^${n}$ from x = ${two(a)} to x = ${two(b)}?`,
          number: m,
          slips: [
            [round(up, 4), "This is the change in y. Divide it by the change in x."],
            [round((b - a) / up, 2), "The quotient is upside down. The change in y goes on top."],
            [round((a ** n + b ** n) / 2, 4), "This is the mean of the two values. The rate compares how much they change."],
            [round(b ** n / b, 4), "This uses only the second point. The rate needs the change between two points."],
          ],
          why: "The average rate of change is the change in y divided by the change in x.",
          work: [`$f(${two(b)}) - f(${two(a)}) = ${three(b ** n)} - ${three(a ** n)} = ${three(up)}$`, `$\\frac{${three(up)}}{${two(b - a)}} = ${two(m)}$`],
          // The factor b - a cancels.
          again: n === 2 ? a + b : a * a + a * b + b * b,
        };
      },
    },
    {
      id: "rate-graph", goal: 3, std: ["F-IF.B.6", "Precalculus 1.2.A"], level: 2, points: 2, minutes: 2, family: "rate",
      make(r) {
        const d = r.pick([0, .1, .2]), n = r.pick([1.5, 2, 2.5, 3]), w = r.pick([.3, .4, .5]), a = r.pick([.2, .3, .4, .5, .6, .7].filter(v => v + w < 1.01)), b = round(a + w, 1), f = curve(d, n), A = round(f(a), 2), B = round(f(b), 2), m = round((B - A) / w, 4), near = .2;
        return {
          ask: `Read the points A and B. Estimate the average rate of change from A to B, and round to one decimal place.`,
          figure: graph({ curves: [{ f }], points: [[a, f(a), "A"], [b, f(b), "B"]], xname: PUSH, yname: GAME, xstep: .1, ystep: .1, size: [400, 300],
            alt: `A graph of what the game gets against the push, both from 0 to 1. The curve goes through A at about (${two(a)}, ${two(f(a))}) and B at about (${two(b)}, ${two(f(b))}).` }),
          number: m, round: 1, within: near,
          slips: [
            [round(B - A, 2), "This is the change in y. Divide it by the change in x."],
            [round(w / (B - A), 2), "The quotient is upside down. The change in y goes on top."],
            [round(B / b, 2), "This is the rate from the center to B. The question starts at A."],
          ].filter(s => abs(s[0] - m) > near + .02),
          why: "Read both points, then divide the change in y by the change in x. An estimate may be off by 0.2.",
          work: [`$\\frac{${two(B)} - ${two(A)}}{${two(b)} - ${two(a)}} \\approx ${text(m, 1)}$`],
          again: B / w - A / w,
        };
      },
    },
    {
      id: "steer-finely", goal: 3, std: ["F-IF.B.6", "F-IF.B.4", "Precalculus 1.2.A"], level: 3, points: 3, minutes: 3,
      make(r) {
        const n = r.pick([2, 3, 4]), rim = r.chance(), a = (rim ? r.int(13, 16) : r.int(1, 5)) / 20, b = round(a + r.pick([.1, .15, .2]), 2), m = (b ** n - a ** n) / (b - a), line = m > 1, P = `$y = x^${n}$`, L = "$y = x$";
        return {
          ask: `Two curves are ${L} and ${P}. A player keeps the stick between ${two(a)} and ${two(b)} and wants to steer finely there. Which curve is better for that? Compare the average rates of change.`,
          words: `The better curve is ${line ? L : P}. From ${two(a)} to ${two(b)} the average rate of change is about ${two(m)} for ${P} and 1 for ${L}. With the smaller rate, the same movement of the thumb changes the game less.`,
          score: [[1, `Finds both rates, about ${two(m)} and 1.`], [1, `Chooses ${line ? L : P}, the curve with the smaller rate.`], [1, "Says that the same movement of the thumb then changes the game less."]],
          why: rim ? "Near the rim a power curve is steep, so there the straight line is the calmer one." : "Near the center a power curve is flat, so a small movement of the thumb changes little.",
          again: [[round(m, 6), round({ 2: a + b, 3: a * a + a * b + b * b, 4: (a + b) * (a * a + b * b) }[n], 6)], [line ? 1 : 0, rim ? 1 : 0]],
        };
      },
    },
    {
      id: "find-power", goal: 4, std: ["S-ID.B.6a", "MA.912.F.2.4", "A2.ST.2"], level: 2, points: 3, minutes: 3, family: "power",
      make(r) {
        const [d, x, u] = r.pick(NICE.filter(q => q[2] >= .3 && q[2] <= .8)), n = r.int(13, 34) / 10, y = round(u ** n, 3), a = Math.log(y) / Math.log(u);
        return {
          ask: `A curve has a dead zone of ${two(d)}, goes through (${two(x)}, ${three(y)}) and ends at (1, 1). Which power does it have? Round to one decimal place.`,
          number: a, round: 1, within: .06,
          slips: [
            [round(Math.log(y) / Math.log(x), 2), "The dead zone was forgotten. Shift and stretch x first."],
            [round(Math.log(y) / Math.log(x - d), 2), `The stretch is missing. Divide by ${two(rest(d))} before you look for the power.`],
            [round(Math.log(u) / Math.log(y), 2), "The quotient is upside down. It is ln y divided by ln u."],
          ].filter(s => abs(s[0] - a) > .08),
          why: "Shift and stretch the push first. Then find the power that turns it into y, with logarithms or by trying.",
          work: [`$u = \\frac{${two(x)} - ${two(d)}}{${two(rest(d))}} = ${two(u)}$`, `$n = \\frac{\\ln ${three(y)}}{\\ln ${two(u)}} \\approx ${text(n, 1)}$`, `By trying: $${two(u)}^{${text(n, 1)}} \\approx ${three(u ** n)}$`],
          again: seek(u, y),
        };
      },
    },
    {
      id: "two-powers", goal: 4, std: ["S-ID.B.6a", "MP1"], level: 3, points: 2, minutes: 2, family: "power",
      make(r) {
        const [d, n, x1, x2] = r.pick(APART), f = curve(d, n), p = [x1, x2].map(x => Math.log(f(x)) / Math.log(x)), P = p.map(v => text(v, 1));
        const right = "Shift and stretch x first, then look for the power.";
        return {
          ask: `A curve has a dead zone of ${two(d)}. At one of its points a power of ${P[0]} turns x into y, at another one a power of ${P[1]}. How do you find the one power of the curve?`,
          ...r.options(right, [
            ["Take the mean of the two powers that you have.", `The mean is ${text((p[0] + p[1]) / 2, 1)}. After shift and stretch both points give ${text(n, 1)}.`],
            ["Take the power of the point nearer to the rim.", `It comes closer, but it is ${P[1]} and the curve has ${text(n, 1)}.`],
            ["Shift and stretch y first, then look for the power.", "The dead zone is a part of the push, so it comes off x."],
            ["Measure many more points and take the most frequent power.", "Every other point gives one more power, as long as the dead zone stays in x."],
          ]),
          why: `The power works on the push after shift and stretch. Then both points give ${text(n, 1)}.`,
          again: (() => { const v = [x1, x2].map(x => seek((x - d) / (1 - d), f(x))); return abs(v[0] - v[1]) < 1e-6 && abs(p[0] - p[1]) > .1 ? right : "something else"; })(),
        };
      },
    },
    {
      id: "claim", goal: 4, std: ["S-ID.B.6a", "MP4", "MA.912.F.1.1"], level: 3, points: 3, minutes: 3,
      make(r) {
        const d = r.pick(DEAD), n = r.pick([2, 3]), pts = r.sample(NICE.filter(q => q[0] === d && q[2] >= .25 && q[2] <= .8), 3).sort((a, b) => a[1] - b[1]), xs = pts.map(q => q[1]), said = xs.map(curve(d, n)), true1 = r.chance();
        // The other curve has the same dead zone and another power, so that the points are clearly away from the claim.
        const n2 = n === 2 ? 3 : 2, ys = xs.map((x, i) => round(Math.max(.001, curve(d, true1 ? n : n2)(x) + r.int(-6, 6) / 1000), 3)), off = ys.map((y, i) => abs(y - said[i])), k = off.indexOf(Math.max(...off));
        return {
          ask: `A student says that a curve has a dead zone of ${two(d)} and a power of ${n}. The table shows three measured points. Each y can be off by up to 0.01. Do the points agree with the student? Use numbers.`,
          given: [[PUSH, ...xs.map(two)], ["Measured y", ...ys.map(three)]],
          words: true1 ? `Yes. For these pushes the rule gives ${three(said[0])}, ${three(said[1])} and ${three(said[2])}. Each measured y is less than 0.01 away.`
            : `No. For a push of ${two(xs[k])} the rule gives ${three(said[k])}, but the measured y is ${three(ys[k])}. That is much more than 0.01 away.`,
          score: [[1, "Works out what the student's rule gives for at least one push, or the power for one point."], [1, true1 ? "Compares all three points with the rule and with the 0.01." : "Compares the two numbers and uses the 0.01."], [1, true1 ? "Says that the points agree." : "Says that the points disagree."]],
          why: true1 ? "The differences are as small as the error of the measurement." : `A power of ${n2} fits these points.`,
          work: pts.map(([, x, u], i) => `$${two(u)}^${n} ${abs(said[i] - round(said[i], 3)) < 1e-9 ? "=" : "\\approx"} ${three(said[i])}$, measured ${three(ys[i])}`),
          again: [[Math.max(...off) < .0101 ? 1 : 0, true1 ? 1 : 0], [Math.max(...off) > .04 ? 1 : 0, true1 ? 0 : 1], [round(said[1], 6), round(Math.exp(n * Math.log(1 - (1 - xs[1]) / (1 - d))), 6)]],
        };
      },
    },
  ],
};
