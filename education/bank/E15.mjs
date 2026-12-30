/* Questions for E15, Thumbs and Targets. Movement time, the index of difficulty, and what a fitted line says. */

import { round, text, scatter } from "./lib.mjs";

const bits = (d, w) => Math.log2(d / w + 1);
const ms = v => `${text(v, 0)} ms`;
const line = (a, b) => `time = ${text(a, 0)} + ${text(b, 0)} × ID`;
const cap = s => s[0].toUpperCase() + s.slice(1);
/* Least squares: intercept, slope, R squared and what is left over. */
function fit(p) {
  const n = p.length, mx = p.reduce((s, q) => s + q[0], 0) / n, my = p.reduce((s, q) => s + q[1], 0) / n;
  const b = p.reduce((s, q) => s + (q[0] - mx) * (q[1] - my), 0) / p.reduce((s, q) => s + (q[0] - mx) ** 2, 0), a = my - b * mx, rest = p.map(q => q[1] - a - b * q[0]);
  return { a, b, rest, r2: 1 - rest.reduce((s, v) => s + v * v, 0) / p.reduce((s, q) => s + (q[1] - my) ** 2, 0) };
}
/* Devices with an intercept and a slope that a test could give, in milliseconds. */
const DEVICES = [["stick", 380, 620], ["mouse", 180, 270], ["trackpad", 330, 520], ["touch screen", 140, 220], ["stylus", 100, 180]];
const device = r => { const [name, lo, hi] = r.pick(DEVICES); return { name, b: 10 * r.int(lo / 10, hi / 10), a: 10 * r.int(4, 24) }; };
const RINGS = [1, 1.58, 2.32, 3.17, 4.09, 5.04, 6.02];     // the IDs of Fitts's plates, 2 to 16 inches away and a quarter to 2 inches wide

export default {
  lesson: "E15",
  title: "Thumbs and Targets",
  grades: [12, 13],
  goals: [
    "Measure two devices in a random order, and say what the order is good for.",
    "Describe a scatterplot of time over difficulty by its form, direction, strength and unusual points.",
    "Say what the slope, the intercept, a residual and R² of a fitted line mean, with their units.",
    "Use fitted lines to compare two devices and to choose the size of a button.",
  ],
  questions: [
    {
      id: "what-else", goal: 1, std: ["PS.DC.3", "HCI-Evaluation"], level: 2, points: 1, minutes: 1, family: "order",
      make(r) {
        const [p, q] = r.sample(DEVICES, 2).map(d => d[0]), n = r.int(8, 24), t = 10 * r.int(70, 110), change = 10 * r.int(8, 25), faster = r.pick([true, false]), u = faster ? t - change : t + change;
        const practice = "Everybody had more practice by then.", tired = "Everybody was more tired by then.";
        return {
          ask: `${n} people tap the same rings, first with a ${p}, then with a ${q}. The mean times are ${ms(t)} and ${ms(u)}. What else but the device could explain this?`,
          choices: [faster ? practice : tired, faster ? tired : practice, "The second device had smaller targets.", "The second device had fewer taps."], right: 0,
          slips: [null, faster ? "Tired people get slower. The second device was faster." : "Practice makes people faster. The second device was slower.",
            "Both devices had the same rings, so the targets were the same.", "Both devices had the same rings. And a mean doesn't grow with the number of taps."],
          why: `The ${q} always came second and was ${faster ? "faster" : "slower"}. ${faster ? "Practice" : "Tiredness"} alone can do that.`,
          again: u - t < 0 ? practice : tired,
        };
      },
    },
    {
      id: "repair-the-order", goal: 1, std: ["PS.DC.3", "EAC Criterion 3 (6)"], level: 3, points: 3, minutes: 3, family: "order",
      make(r) {
        const [p, q] = r.sample(DEVICES, 2).map(d => d[0]), n = 2 * r.int(5, 15);
        return {
          ask: `${n} people test a ${p}, then a ${q}. What does this fixed order mix up with the result, and why can nobody undo it later? Repair the plan.`,
          lines: 4, words: `People get faster with practice and slower when they are tired. The ${q} always comes second, so it gets all of that. A difference between the two means can come from the device or from the order, and the numbers can't tell which. Repair: draw the order at random for each person, or let half of them, ${n / 2} people, start with the ${q}.`,
          score: [[1, "Practice or tiredness is named."], [1, "The order and the device always change together, so their effects can't be told apart."], [1, `The order is drawn at random, or half of the people start with the ${q}.`]],
          why: "Whatever comes second gets the practice and the tiredness.",
          again: [[n / 2, n - n / 2]],
        };
      },
    },
    {
      id: "work-out-id", goal: 2, std: ["S2-DSC-AM-05", "HCI-User"], level: 2, points: 2, minutes: 2,
      make(r) {
        const w = r.int(1, 6), far = Array.from({ length: 40 - 2 * w }, (_, i) => 2 * w + 1 + i).filter(v => !RINGS.some(k => Math.abs(k - bits(v, w)) < .02)), d = r.pick(far), q = d / w + 1, id = Math.log2(q);     // no ID that a figure prints
        let lo = 0, hi = 8;                                   // the same number by halving an interval, without a logarithm
        for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (2 ** m < q) lo = m; else hi = m; }
        return {
          ask: `A target is ${d} units away and ${w} ${w > 1 ? "units" : "unit"} wide. What is its index of difficulty, $\\log_2(\\frac{D}{W} + 1)$, in bits? Round to two decimal places.`,
          number: id, round: 2, unit: "bits",
          slips: [[Math.log2(d / w), "The + 1 is missing. It stands for the target itself."], [round(q, 2), "The logarithm is missing."], [Math.log(q), "This is the natural logarithm. Divide it by ln 2."], [Math.log2(w / d + 1), "D and W are swapped."]],
          why: "Divide the distance by the width, add 1, and take the logarithm with base 2.",
          work: (say => [`$\\frac{${d}}{${w}} + 1 ${Number.isInteger(q * 100) ? "=" : "\\approx"} ${say}$`, `$\\ln ${say} \\div \\ln 2 \\approx ${text(id)}$`])(Number.isInteger(q) ? text(q) : text(q, [2, 3, 4, 5].find(d => round(Math.log2(round(q, d)), 2) === round(id, 2)))),
          again: (lo + hi) / 2,
        };
      },
    },
    {
      id: "as-hard-as", goal: 2, std: ["S2-DSC-AM-05", "HCI-User"], level: 2, points: 1, minutes: 1,
      make(r) {
        const w = r.int(2, 5), d = w * r.int(2, 6) + r.pick([0, 1]), k = r.pick([2, 3]), say = (a, b) => `${a} away and ${b} wide`, all = [[k * d, k * w], [k * d, w], [d, k * w], [d + k * w, k * w + w]];
        return {
          ask: `One target is ${say(d, w)}. Which target has the same index of difficulty?`,
          choices: all.map(q => say(...q)), right: 0,
          slips: [null, "Only the distance grew, so this one is harder.", "Only the width grew, so this one is easier.", "The same number was added to both. D ÷ W has to stay the same."],
          why: `ID depends on D ÷ W. For both targets it is ${text(d / w)}.`,
          again: say(...all.find(([a, b]) => a * w === d * b)),
        };
      },
    },
    {
      id: "in-words", goal: 2, std: ["S-ID.B.6c", "AI-S.ID.6", "PS.DS.5", "§111.47(c)(7)(A)"], level: 1, points: 1, minutes: 1, family: "scatter",
      make(r) {
        const kind = r.int(0, 3), hits = kind === 1, NAMES = ["Positive, linear and strong", "Negative, linear and strong", "Positive, curved and strong", "Positive, linear and weak"];
        const b = r.int(80, 110), draw = () => {
          const wild = r.shuffle([1, -1, 1, -1, 1, -1, 1]);
          return RINGS.map((x, i) => {
            const wobble = r.int(-6, 6);
            return [x, hits ? round(101 - 4.5 * x + wobble / 6, 0) : Math.round(kind === 2 ? 170 + 17 * x * x + wobble : 90 + b * x + wobble + (kind === 3 ? wild[i] * r.int(110, 170) : 0))];
          });
        };
        let points = draw();
        while (kind === 3 && (fit(points).r2 > .7 || fit(points).r2 < .35 || Math.min(...points.map(q => q[1])) < 30 || Math.max(...points.map(q => q[1])) > 970)) points = draw();
        const f = fit(points), bend = Math.min(f.rest[0], f.rest.at(-1)) > 0 && f.rest[3] < 0 && f.r2 < .985;
        return {
          ask: `Seven rings, from easy to hard. Which words describe how ${hits ? "the share of hits" : "the time"} depends on ID?`,
          figure: scatter({ points, x: [0, 7], y: hits ? [60, 100] : [0, 1000], xstep: 1, ystep: hits ? 10 : 200, xname: "ID, bits", yname: hits ? "Hits, percent" : "Time, ms", size: [300, 178] }),
          choices: NAMES, right: kind,
          slips: NAMES.map((s, i) => i === kind ? null : i === 1 ? "The points rise from left to right, so the direction is positive." : kind === 1 ? "The points fall from left to right, so the direction is negative."
            : i === 2 ? "The points don't bend one way. A straight line fits them as well as a curve." : i === 3 ? "The points lie close to one line or curve. That is a strong relationship." : kind === 2 ? "The points get steeper from left to right, so they follow a curve." : "The points lie far from any line. That is a weak relationship."),
          why: `The points ${hits ? "fall" : "rise"} from left to right${kind === 2 ? ", and they get steeper" : " along a straight line"}. They lie ${kind === 3 ? "far from it" : "close to it"}.`,
          again: f.b < 0 ? NAMES[1] : f.r2 < .75 ? NAMES[3] : bend ? NAMES[2] : NAMES[0],
        };
      },
    },
    {
      id: "describe", goal: 2, std: ["S-ID.B.6c", "AI-S.ID.6", "PS.DS.5", "§111.47(c)(7)(A)"], level: 2, points: 3, minutes: 3, family: "scatter",
      make(r) {
        const name = r.pick(["stick", "trackpad", "mouse"]), b = 5 * r.int(18, 24), a = 10 * r.int(5, 12), odd = r.int(1, 5), up = odd < 4 ? 1 : -1, points = RINGS.map((x, i) => [x, Math.round(a + b * x + r.int(-8, 8) + (i === odd ? up * r.int(210, 260) : 0))]);
        const rest = fit(points).rest.map(Math.abs), [x, y] = points[odd];
        return {
          ask: `Somebody taps seven rings with a ${name}. Describe the relationship between ID and time: its form and direction, its strength, and any unusual point.`,
          figure: scatter({ points, x: [0, 7], y: [0, 1000], xstep: 1, ystep: 200, xname: "ID, bits", yname: "Time, ms", size: [300, 178] }),
          lines: 3, words: `The points rise from left to right along a straight line, so the relationship is linear and positive. Without one point they lie close to the line, so it is strong. The ring at ${text(x)} bits is unusual. It took ${ms(y)}, far ${up > 0 ? "more" : "less"} than its neighbors would suggest.`,
          score: [[1, "Linear and positive, or words like them, with ID and time named."], [1, "Strong, apart from one point."], [1, `The ring at about ${text(x, 0)} bits is named as unusual, and that its time is far too ${up > 0 ? "long" : "short"}.`]],
          why: "Form, direction, strength and unusual points describe a scatterplot.",
          again: [[odd, rest.indexOf(Math.max(...rest))]],
        };
      },
    },
    {
      id: "what-the-slope-says", goal: 3, std: ["S-ID.C.7", "AI-S.ID.7", "§111.47(c)(7)(F)", "Statistics 5.5.B"], level: 1, points: 1, minutes: 1, family: "line",
      make(r) {
        const { name, a, b } = device(r), T = [`One more bit takes ${ms(b)} longer, on average.`, `One more unit of distance takes ${ms(b)} longer.`, `The easiest target takes ${ms(b)}.`, `One tap takes ${ms(b)}, on average.`];
        return {
          ask: `For a ${name}, the fitted line is ${line(a, b)}, in ms. What does ${b} say?`,
          choices: T, right: 0,
          slips: [null, "The horizontal axis counts bits of difficulty and not distance.", "The slope is a change and not the time of one target.", "That would be the mean time. The slope says how fast the time grows."],
          why: `${b} is the slope. Each step of 1 bit to the right takes the line ${ms(b)} up.`,
          again: T[[(a + b * 4) - (a + b * 3) === b, a === b, false, false].indexOf(true)],
        };
      },
    },
    {
      id: "slope-and-intercept", goal: 3, std: ["S-ID.C.7", "S-ID.7", "MA.912.DP.2.4", "PS.DS.6", "Statistics 5.5.B"], level: 2, points: 2, minutes: 3, family: "line",
      make(r) {
        const { name, a, b } = device(r);
        return {
          ask: `For a ${name}, the fitted line is ${line(a, b)}. Time is in milliseconds and ID in bits. Say what ${b} and ${a} mean, each with its unit.`,
          lines: 3, words: `${b} ms per bit is the slope. A target that is one bit harder takes ${ms(b)} longer, on average. ${a} ms is the intercept. At an ID of 0 the line stands at ${ms(a)}. No target has an ID of 0, so this lies outside the data.`,
          score: [[1, `The slope: ${ms(b)} longer for each added bit.`], [1, `The intercept: the line stands at ${ms(a)} where ID is 0.`]],
          why: "The slope is a change for each step to the right. The intercept is a height.",
          again: [[a, a + b * 0], [b, (a + b * 5 - (a + b * 2)) / 3]],
        };
      },
    },
    {
      id: "residual", goal: 3, std: ["Statistics 5.5.A", "S-ID.B.6a"], level: 2, points: 2, minutes: 2,
      make(r) {
        const { a, b } = device(r), id = r.pick(RINGS.slice(1)), said = a + b * id, t = Math.round(said) + r.pick([-1, 1]) * r.int(12, 95), rest = t - said;
        return {
          ask: `A line is fitted: ${line(a, b)}, in ms. A ring with an ID of ${text(id)} took ${ms(t)}. What is its residual, with its sign? Round to a whole number.`,
          number: rest, round: 0, within: .51, unit: "ms",
          slips: [[-rest, "The sign is turned around. A residual is the measured time minus the predicted time."], [said, "This is the time that the line predicts. Subtract it from the measured time."], [t - a, "Only the intercept was subtracted."]],
          why: `The ring was ${rest > 0 ? "slower" : "faster"} than the line says, so the residual is ${rest > 0 ? "positive" : "negative"}.`,
          work: [`$${a} + ${b} \\times ${text(id)} ${Number.isInteger(round(said, 6)) ? "=" : "\\approx"} ${text(said, 0)}$`, `$${text(t, 0)} - ${text(said, 0)} = ${text(t - round(said), 0)}$`],
          again: b * ((t - a) / b - id),
        };
      },
    },
    {
      id: "r-squared", goal: 3, std: ["PS.DS.6", "§111.47(c)(7)(A)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const v = r.int(81, 98), name = r.pick(DEVICES)[0], T = [`The line explains ${v} percent of the variation in the times.`, `About ${v} percent of the measured points lie exactly on the line.`, `A prediction from the line is right about ${v} percent of the time.`, `Each added bit makes a tap take about ${v} percent longer.`];
        // The same share from numbers: a line that leaves over 1 - v percent of the squares.
        const total = 5000, left = total - total * v / 100;
        return {
          ask: `A line is fitted to the times of a ${name}. R² is ${text(v / 100)}. What does that say?`,
          choices: T, right: 0,
          slips: [null, "Points rarely lie on the line. R² is about how much of their spread the line takes away.", "R² doesn't count right predictions.", "That would be about the slope. R² has no unit and says nothing about steepness."],
          why: "R² is the share of the variation in the times that the line explains.",
          again: T.find(s => s.startsWith("The line explains") && s.includes(` ${Math.round(100 * (1 - left / total))} `)),
        };
      },
    },
    {
      id: "what-is-left", goal: 3, std: ["Statistics 5.5.A", "PS.DS.5", "SEP Analyzing and Interpreting Data (9-12)"], level: 3, points: 3, minutes: 3,
      make(r) {
        const up = r.pick([1, -1]), b = r.int(150, 260), c = up * r.int(9, 14), six = [1, 2, 3, 4, 5, 6], f = fit(six.map(x => [x, 200 + b * x + c * (x - 3.5) ** 2 + r.int(-5, 5)])), left = f.rest.map(v => Math.round(v));     // six columns fit a phone
        const [ends, middle] = up > 0 ? ["above", "below"] : ["below", "above"];
        return {
          ask: `A line is fitted to six rings. R² is ${text(f.r2, 3)}. The table has its residuals. What do they show that R² hides? Is a straight line the right form for these points?`,
          given: [["ID, bits", ...six.map(String)], ["Residual, ms", ...left.map(v => text(v, 0))]],
          lines: 4, words: `The easiest and the hardest ring lie ${ends} the line, and the rings in the middle lie ${middle} it. So the points follow a slight curve, and a straight line is not quite the right form. R² is high for this curve too, because it only says how much of the variation the line explains.`,
          score: [[1, `Both ends lie ${ends} the line and the middle lies ${middle} it.`], [1, "This pattern is a bend, so the form is not quite straight."], [1, "R² can be high for a curve. The residuals show the bend."]],
          why: "Residuals of a good line have no pattern. Here they have one.",
          again: [[Math.sign(left[0]), up], [Math.sign(left[5]), up], [Math.sign(left[2]), -up], [Math.sign(left[3]), -up]],
        };
      },
    },
    {
      id: "how-much-longer", goal: 4, std: ["S-ID.B.6a", "HS-DAT-DI-25", "MSF-Statistics", "1.5.b"], level: 2, points: 2, minutes: 2,
      make(r) {
        const s = { a: 10 * r.int(14, 26), b: 10 * r.int(40, 60) }, m = { a: 10 * r.int(4, 12), b: 10 * r.int(18, 27) }, id = r.int(2, 5), other = r.pick(["mouse", "touch screen"]);
        const p = s.a + s.b * id, q = m.a + m.b * id;
        return {
          ask: `For a stick, ${line(s.a, s.b)}. For a ${other}, ${line(m.a, m.b)}. Times are in ms. A button has an ID of ${id} bits. How much longer does the stick take?`,
          number: p - q, unit: "ms",
          slips: [[s.b - m.b, "This is the difference for one bit. The button has more than one, and the lines start at different heights."], [(s.b - m.b) * id, "The intercepts were left out."], [p, "This is the stick's time. Subtract the other one."], [s.a - m.a, "Only the intercepts were compared."]],
          why: "Put the ID into both lines and subtract.",
          work: [`$${s.a} + ${s.b} \\times ${id} = ${text(p, 0)}$`, `$${m.a} + ${m.b} \\times ${id} = ${text(q, 0)}$`, `$${text(p, 0)} - ${text(q, 0)} = ${text(p - q, 0)}$`],
          again: (s.a - m.a) + (s.b - m.b) * id,
        };
      },
    },
    {
      id: "button-width", goal: 4, std: ["S-ID.B.6a", "S2-DSC-AM-05", "MA.912.DP.2.4", "HCI-User"], level: 3, points: 3, minutes: 3,
      make(r) {
        const { name, a, b } = device(r), id = r.pick([2, 3, 4]), k = 2 ** id - 1, w = r.int(2, Math.min(12, Math.floor(80 / k))) / 2, d = w * k, t = a + b * id;
        let lo = .01, hi = 100;                               // the width again: try widths until the line gives the time
        for (let i = 0; i < 80; i++) { const m = (lo + hi) / 2; if (a + b * bits(d, m) > t) lo = m; else hi = m; }
        return {
          ask: `For a ${name}, ${line(a, b)}, in ms, with $ID = \\log_2(\\frac{D}{W} + 1)$. A button is ${text(d, Number.isInteger(d) ? 0 : 1)} units away. One tap should take ${ms(t)}. How wide must it be?`,
          number: w, unit: w === 1 ? "unit" : "units",
          slips: [[d / 2 ** id, "The + 1 was left out."], [d / id, "D was divided by ID. First turn the logarithm around: D ÷ W + 1 is 2 to the power ID."], [k, "This is D ÷ W. Divide the distance by it."], [id, "This is the ID that the line allows."]],
          why: "The line gives the ID, the ID gives D ÷ W + 1, and the distance gives the width.",
          work: [`$ID = \\frac{${text(t, 0)} - ${a}}{${b}} = ${id}$`, `$\\frac{D}{W} + 1 = 2^${id} = ${k + 1}$`, `$W = \\frac{${text(d, Number.isInteger(d) ? 0 : 1)}}{${k}} = ${text(w, Number.isInteger(w) ? 0 : 1)}$`],
          again: round((lo + hi) / 2, 6),
        };
      },
    },
    {
      id: "two-lines-cross", goal: 4, std: ["HS-DAT-DI-25", "S-ID.C.7", "HCI-Evaluation", "1.5.b"], level: 3, points: 3, minutes: 3,
      make(r) {
        const at = r.pick([2, 2.5, 3, 3.5, 4]), gap = 20 * r.int(3, 8), b = 10 * r.int(16, 30), a = 10 * r.int(4, 12), A = { a: a + at * gap, b }, B = { a, b: b + gap }, T = (l, id) => l.a + l.b * id;
        const [x, y] = [1, 5], [a1, b1, a5, b5] = [T(A, x), T(B, x), T(A, y), T(B, y)];
        return {
          ask: `Device A: ${line(A.a, A.b)}, in ms. Device B: ${line(B.a, B.b)}. Which is better for easy targets, which for hard ones? Show it at 1 bit and at 5 bits.`,
          lines: 4, words: `At 1 bit, A takes ${ms(a1)} and B takes ${ms(b1)}, so B is better for easy targets. At 5 bits, A takes ${ms(a5)} and B takes ${ms(b5)}, so A is better for hard ones. A has the smaller slope, so it loses less time with each added bit.`,
          score: [[1, `The four times are right: ${ms(a1)} and ${ms(b1)} at 1 bit, ${ms(a5)} and ${ms(b5)} at 5 bits.`], [1, "B for easy targets, because its time at 1 bit is shorter."], [1, "A for hard targets, because its time at 5 bits is shorter or its slope is smaller."]],
          why: `The lines cross at ${text(at, Number.isInteger(at) ? 0 : 1)} bits. Below that B is faster, above it A is.`,
          again: [[at, (A.a - B.a) / (B.b - A.b)], [Math.sign(a1 - b1), 1], [Math.sign(a5 - b5), -1]],
        };
      },
    },
  ],
};
