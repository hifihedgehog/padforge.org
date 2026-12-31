// The questions of H05, Big Hands, Small Hands.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { dots, round, text } from "./lib.mjs";

const abs = Math.abs, sum = v => v.reduce((a, b) => a + b, 0), up = (a, b) => a - b;
const STD = { plot: ["6.SP.B.4", "NY-6.SP.4"], center: ["6.SP.B.5"], fit: ["MS-ETS1-2", "STEL-7S"], why: ["6.SP.A.3"], source: ["WHST.6-8.8"] };
const list = v => v.slice(0, -1).join(", ") + " and " + v.at(-1);
const mm = v => `${v} mm`;
/** How many hands lie at most `rule` from one of the sizes. */
const fits = (hands, sizes, rule = 5) => hands.filter(h => sizes.some(s => abs(h - s) <= rule)).length;
/** The same count by another way: every length that a size covers is ticked off on a list. */
const ticked = (hands, sizes, rule = 5) => { const on = new Set(); for (const s of sizes) for (let v = s - rule; v <= s + rule; v++) on.add(v); let n = 0; for (const h of hands) if (on.has(h)) n++; return n; };
/** The most hands that k sizes can fit. */
const best = (hands, k, rule = 5) => { const h = [...hands].sort(up), go = (i, k) => { if (!k || i >= h.length) return 0; let j = i; while (j < h.length && h[j] <= h[i] + 2 * rule) j++; return Math.max(go(i + 1, k), j - i + go(j, k - 1)); }; return go(0, k); };
/** A hand from a bell curve. */
const bell = (r, mean, sd) => Math.round(mean + sd * 1.414 * (r() + r() + r() + r() + r() + r() - 3));
/** Five hands whose average is a whole number, and how far each one is from it. */
function five(r) {
  for (;;) {
    const d = r.sample([-19, -17, -15, -13, -11, -9, -8, -6, -4, -3, -2, 2, 3, 4, 6, 7, 9, 10, 12, 14, 16, 18], 4), e = -sum(d);
    if (abs(e) > 20 || abs(e) < 2 || d.includes(e)) continue;
    const a = r.int(166, 184), off = r.shuffle([...d, e]), hands = off.map(v => a + v), mid = [...hands].sort(up)[2];
    if (mid !== a) return { a, off, hands, mid };
  }
}
const place = n => n + (n % 100 > 10 && n % 100 < 14 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th");

export default {
  lesson: "H05",
  title: "Big Hands, Small Hands",
  grades: [6, 8],
  goals: [
    "Show a group's measurements in a dot plot, and find the average and the spread.",
    "Use a rule to count whom one size fits and whom two sizes fit, and say who is left out.",
    "Explain with numbers why a thing made for the average misses many people.",
    "Compare sources that disagree, and plan a measurement that settles it.",
  ],
  questions: [
    {
      id: "read-dots", goal: 1, std: STD.plot, level: 1, points: 1, minutes: 1,
      make(r) {
        for (;;) {
          const hands = Array.from({ length: r.int(12, 16) }, () => bell(r, 175, 9)).map(v => Math.max(156, Math.min(194, v))).sort(up), line = r.pick([165, 170, 175, 180]), more = hands.filter(v => v > line).length, at = hands.filter(v => v === line).length, places = new Set(hands.filter(v => v > line)).size;
          if (more < 3 || more > 9 || !at || hands.some(v => abs(v - line) === 1)) continue;
          const slips = [[more + at, `The hands of exactly ${line} mm were counted too.`]]; if (places !== more && places !== more + at) slips.push([places, "Dots on top of each other were counted as one hand."]);
          return {
            ask: `Each dot is one hand. How many hands are longer than ${line} mm?`,
            figure: dots({ data: hands, x: [155, 195], xstep: 5, name: "Length of the hand in mm" }),
            number: more, within: 0, slips,
            why: `The dots to the right of ${line} count. A dot on top of another one is a hand of its own.`,
            again: hands.length - hands.filter(v => v <= line).length,
          };
        }
      },
    },
    {
      id: "average-of-five", goal: 1, std: STD.center, level: 1, points: 1, minutes: 1,
      make(r) {
        const { a, hands, mid } = five(r), ends = (Math.min(...hands) + Math.max(...hands)) / 2;
        const slips = [[mid, "This is the hand in the middle, the median."]]; if (ends !== a && ends !== mid) slips.push([ends, "Only the shortest and the longest hand were used."]);
        return {
          ask: `Five hands are ${list(hands)} mm long. What is their average?`,
          number: sum(hands) / 5, unit: "mm", within: 0, slips,
          work: [`${hands.join(" + ")} = ${sum(hands)}, and ${sum(hands)} ÷ 5 = ${a}.`],
          why: "Add all five and divide by 5.", again: a,
        };
      },
    },
    {
      id: "mean-distance", goal: 1, std: STD.center, level: 2, points: 2, minutes: 2,
      make(r) {
        const { a, off, hands } = five(r), far = off.map(abs), range = Math.max(...hands) - Math.min(...hands), left = sum(off.filter(v => v < 0));
        return {
          ask: `Five hands are ${list(hands)} mm long. Their average is ${a} mm. What is the spread, the mean of their distances from the average? Round to one decimal.`,
          number: sum(far) / 5, unit: "mm", within: .001, round: 1, slips: [[range, "This is the range, from the shortest hand to the longest."], [sum(far), "The distances were added and not divided by 5."], [0, "Distances to the left were counted as negative."]],
          work: [`The distances are ${list(far)}. Their sum is ${sum(far)}, and ${sum(far)} ÷ 5 = ${text(sum(far) / 5, 1)}.`],
          why: "Find each distance, add them, and divide by 5.",
          // The distances to the left and to the right of the average are equally large together.
          again: round(-2 * left / 5, 1),
        };
      },
    },
    {
      id: "all-hands-grow", goal: 1, std: STD.center, level: 2, points: 2, minutes: 1,
      make(r) {
        const a = r.int(150, 185), s = r.int(6, 12), g = r.int(2, 9), say = (m, d) => `${m} and ${d}`, old = [a - s, a + s, a - s, a + s], now = old.map(v => v + g), m = sum(now) / 4;
        return {
          ask: `The average hand of a class is ${a} mm long, and the spread is ${s} mm. In a year every hand grows ${g} mm. What are the average and the spread then, in mm?`,
          ...r.options(say(a + g, s), [
            [say(a + g, s + g), "The spread was moved too. All distances stay as they were."],
            [say(a, s + g), "The two numbers were mixed up. The average moves with the hands."],
            [say(a, s), "The average moves when every hand grows."],
          ]),
          why: `Every hand moves by ${g} mm, and so does the average. The distances stay the same.`,
          again: say(m, sum(now.map(v => abs(v - m))) / 4),
        };
      },
    },
    {
      id: "which-hand", goal: 2, std: STD.fit, level: 1, points: 1, minutes: 1,
      make(r) {
        const m = r.int(160, 192), t = r.pick([3, 4, 5, 6, 8]), good = m + r.pick([-1, 1]) * r.int(1, t), low = r.int(0, 3), wrong = r.sample([1, 2, 3, 4, 6, 8, 11], 3).map((d, i) => i < low ? m - t - d : m + t + d);
        const c = [good, ...wrong];
        return {
          ask: `A controller is made for a hand of ${m} mm. It fits every hand that is at most ${t} mm shorter or longer. Which hand does it fit?`,
          ...r.options(good, wrong.map(v => [v, `This hand is ${abs(v - m)} mm away, and the rule allows ${t}.`]), { d: 0, unit: "mm" }),
          why: `The controller fits hands from ${m - t} to ${m + t} mm.`,
          again: mm(c.find(v => (v - (m - t)) * (m + t - v) >= 0)),
        };
      },
    },
    {
      id: "count-ten", goal: 2, std: STD.fit, level: 2, points: 2, minutes: 2,
      make(r) {
        for (;;) {
          const hands = Array.from({ length: 10 }, () => bell(r, 175, 10)), m = r.int(171, 179), n = fits(hands, [m]), strict = hands.filter(h => abs(h - m) < 5).length, low = hands.filter(h => h <= m && h >= m - 5).length;
          if (n < 2 || n > 7 || strict === n || Math.min(...hands) < 150 || Math.max(...hands) > 205) continue;
          const slips = [[strict, "A hand that is exactly 5 mm away fits too. The rule says at most 5."]]; if (low !== n && low !== strict) slips.push([low, "Only the shorter hands were counted."]);
          return {
            ask: `Ten hands are ${list(hands)} mm long. A controller made for ${m} mm fits hands at most 5 mm shorter or longer. How many of the ten?`,
            number: n, within: 0, slips,
            work: [`It fits from ${m - 5} to ${m + 5} mm: ${list(hands.filter(h => abs(h - m) <= 5))}.`],
            why: `Count the hands from ${m - 5} to ${m + 5} mm, both ends included.`, again: ticked(hands, [m]),
          };
        }
      },
    },
    {
      id: "best-pair", goal: 2, std: STD.fit, level: 2, points: 2, minutes: 2,
      make(r) {
        for (;;) {
          const a = r.int(161, 166), b = a + r.int(15, 21), near = (c, n) => Array.from({ length: n }, () => c + r.int(-4, 4)), hands = [...near(a, r.int(4, 6)), ...near(b, r.int(4, 6)), a - r.int(8, 11), b + r.int(8, 11)].sort(up), avg = Math.round(sum(hands) / hands.length);
          const pairs = [[a, b], [hands[0], hands.at(-1)], [avg - 2, avg + 3], [a - 1, a + 5]], n = pairs.map(p => fits(hands, p)), say = p => `${p[0]} and ${p[1]}`;
          if (n.slice(1).some(v => v >= n[0] - 1) || new Set(pairs.map(say)).size < 4) continue;
          const most = Math.max(...pairs.map(p => ticked(hands, p)));
          return {
            ask: "Each dot is one hand. A size fits hands at most 5 mm shorter or longer. Which two sizes, in mm, fit the most hands?",
            figure: dots({ data: hands, x: [145, 205], xstep: 10, name: "Length of the hand in mm" }),
            ...r.options(say(pairs[0]), [[say(pairs[1]), "These are the shortest and the longest hand. Few hands are near them."], [say(pairs[2]), "Both sizes stand near the average, and few hands are there."], [say(pairs[3]), "Both sizes serve the same shorter hands."]]),
            why: `Made for ${a} and ${b} mm, two sizes fit ${n[0]} of ${hands.length} hands. The other pairs fit ${list(n.slice(1).sort(up))}.`,
            again: say(pairs.find(p => ticked(hands, p) === most)),
          };
        }
      },
    },
    {
      id: "how-many-sizes", goal: 2, std: STD.fit, level: 3, points: 3, minutes: 3,
      make(r) {
        for (;;) {
          const n = r.pick([20, 24, 25, 28, 30]), hands = Array.from({ length: n }, () => bell(r, 175, 11)), [a, b, c] = [1, 2, 3].map(k => best(hands, k));
          if (b - a < 5 || c - b < 2 || c >= n || c - b >= b - a - 1) continue;
          return {
            ask: `Of ${n} hands, one size fits ${a} at best, two sizes fit ${b}, and three fit ${c}. Every size costs the same to set up. How many would you make? Give a reason with two numbers.`,
            words: `For example two sizes. The second size adds ${b - a} hands, and the third one adds only ${c - b}. With two sizes ${n - b} people are left out, and I would tell them so. Three sizes are right too, when the reason is the ${n - c} people who are left out then in place of ${n - b}.`,
            score: [[1, "A clear number of sizes."], [1, "Two numbers that belong to the reason."], [1, "What the choice costs: who is left out, or what one more size adds."]],
            lines: 4, why: "Any number of sizes is right when its reason holds.", again: [[b - a, a + (b - a) - a], [n - b, n - c + (c - b)]],
          };
        }
      },
    },
    {
      id: "two-groups", goal: 3, std: STD.why, level: 2, points: 2, minutes: 1,
      make(r) {
        const a = r.int(165, 185), near = r.int(3, 7), far = near + r.int(4, 8), first = r.chance(), s = first ? [near, far] : [far, near], good = first ? 1 : 2, bad = 3 - good;
        return {
          ask: `Two groups have 20 hands each, with an average of ${a} mm. The mean distance from it is ${s[0]} mm in group 1 and ${s[1]} mm in group 2. Where does a controller made for ${a} mm most likely fit more hands, and why?`,
          ...r.options(`Group ${good}, because its hands are closer to the average`, [
            [`Group ${bad}, because its hands are farther from the average`, "A hand far from the average is a hand that the controller misses."],
            [`Group ${bad}, because the larger number means more hands`, "The number is a distance. It doesn't count hands."],
            ["The same in both, because the averages are equal", "The average says where the middle is, not how many hands are near it."],
          ]),
          why: "The smaller the mean distance, the closer the hands lie to the size that the controller is made for.",
          again: `Group ${s.indexOf(Math.min(...s)) + 1}, because its hands are closer to the average`,
        };
      },
    },
    {
      id: "outside-the-range", goal: 3, std: STD.why, level: 1, points: 1, minutes: 1,
      make(r) {
        const lo = r.int(2, 12), hi = r.int(85, 97); if (lo === 100 - hi) return this.make(r);
        return {
          ask: `A maker designs for hands from the ${place(lo)} to the ${place(hi)} percentile. How many of 100 people have hands outside that range?`,
          number: lo + 100 - hi, within: 0, slips: [[lo, "Only the smaller hands were counted."], [100 - hi, "Only the larger hands were counted."], [hi - lo, "These are the people inside the range."]],
          why: `${lo} of 100 have smaller hands, and ${100 - hi} have larger ones.`, again: 100 - (hi - lo),
        };
      },
    },
    {
      id: "fits-nobody", goal: 3, std: STD.why, level: 3, points: 3, minutes: 3,
      make(r) {
        for (;;) {
          const a = r.int(168, 182), low = r.sample([7, 8, 9, 10, 11, 12, 13, 14, 15], 3), high = r.sample([7, 8, 9, 10, 11, 12, 13, 14, 15], 3); if (sum(low) !== sum(high)) continue;
          const hands = r.shuffle([...low.map(v => a - v), ...high.map(v => a + v)]), near = Math.min(...low, ...high);
          return {
            ask: `Six hands are ${list(hands)} mm long. Their average is ${a} mm. A controller made for it fits hands at most 5 mm away. Whom does it fit? Explain how that can happen.`,
            words: `It fits nobody. The nearest hand is ${near} mm from the average, and the rule allows 5. The average lies between three shorter hands and three longer ones, and nobody has to be there.`,
            score: [[1, "It fits nobody."], [1, `A number that shows it, such as ${near} mm for the nearest hand.`], [1, "The average lies between the hands and doesn't have to be anybody's hand."]],
            lines: 4, why: "An average is a point between the numbers.", again: [[fits(hands, [a]), 0], [sum(hands) / 6, a]],
          };
        }
      },
    },
    {
      id: "two-widths", goal: 4, std: STD.source, level: 2, points: 2, minutes: 2,
      make(r) {
        for (;;) {
          const q = r.int(21, 29), inches = q / 4, first = inches * 25.4, b = Math.round(first) + r.pick([-1, 1]) * r.int(7, 24), gap = abs(first - b); if (abs(gap % 1 - .5) < .08) continue;
          return {
            ask: `One source says that a controller is ${text(inches, inches % 1 ? 2 : 0)} inches wide. Another one says ${b} mm. One inch is 25.4 mm. How far apart are the two widths? Round to a whole millimeter.`,
            number: round(gap, 0), unit: "mm", within: 0, round: 0, slips: [[round(b - inches, 0), "Inches and millimeters were subtracted without changing one of them."], [round(first, 0), "This is the first width in millimeters. The other one still has to be compared with it."]],
            work: [`${text(inches, inches % 1 ? 2 : 0)} × 25.4 = ${text(first, 1)}, and the difference to ${b} is ${text(gap, 1)}.`],
            why: "Two numbers can be compared when they have the same unit.",
            // In tenths of a millimeter, with whole numbers only.
            again: Math.round(abs(q * 254 - b * 40) / 40),
          };
        }
      },
    },
    {
      id: "what-explains-it", goal: 4, std: STD.source, level: 1, points: 1, minutes: 1,
      make(r) {
        const a = r.int(28, 48) * 10, b = a + r.int(4, 9) * 10, [x, y] = r.shuffle([a, b]);
        return {
          ask: `Two websites give ${x} g and ${y} g for the same controller. What could explain so large a difference?`,
          ...r.options("the cable", [
            ["the ruler", "A ruler measures a length and no weight."],
            ["rounding", `Rounding changes a weight by a few grams, not by ${b - a}.`],
            ["the color", "Two colors of one controller weigh nearly the same."],
          ]),
          why: "A long cable weighs tens of grams, and one of them may have weighed it too.", again: "the cable",
        };
      },
    },
    {
      id: "settle-it", goal: 4, std: STD.source, level: 3, points: 3, minutes: 3,
      make(r) {
        const a = r.int(140, 165), b = a + r.int(6, 22), [x, y] = r.shuffle([a, b]);
        return {
          ask: `Two websites give ${x} mm and ${y} mm for the width of one controller. You have it, a ruler and a partner. Write a plan that settles it.`,
          words: "Put the controller flat between two books that stand upright. Measure from book to book in millimeters, at the widest place. Do it three times, then let the partner do it. Write down the numbers and how you measured, so that others can do the same.",
          score: [[1, "From where to where: the widest place, or two fixed points."], [1, "More than one measurement, or more than one person."], [1, "The numbers and the way of measuring are written down for others."]],
          lines: 4, why: "A number can be checked when it says how it was measured.", again: [[abs(x - y), b - a]],
        };
      },
    },
  ],
};
