// The questions of E05, The Stick That Won't Sit Still.
//
// Readings are whole thousandths here, so sums and means are exact. `again` finds each answer a second time, by another way.
import { dots, round, text as number } from "./lib.mjs";

const mil = n => number(n / 1000, 3), two = v => number(v, 2), sum = a => a.reduce((s, v) => s + v, 0), abs = Math.abs;
// Five differences from a mean that add up to 0, and whose sizes have a whole mean.
const FIVE = (() => { const o = []; for (let a = -9; a <= -3; a++) for (let b = a + 1; b <= 1; b++) for (let c = b + 1; c <= 5; c++) for (let d = c + 1; d <= 8; d++) { const e = -(a + b + c + d); if (e > d && e <= 10 && (abs(a) + abs(b) + abs(c) + abs(d) + e) % 5 === 0) o.push([a, b, c, d, e]); } return o; })();
const reads = a => a.slice(0, -1).map(mil).join(", ") + " and " + mil(a.at(-1));

export default {
  lesson: "E05",
  title: "The Stick That Won't Sit Still",
  grades: [6, 8],
  decimals: 3,
  goals: [
    "Describe 200 readings with two numbers, the offset of their center and their spread.",
    "Draw a dot plot and work out its mean and its mean absolute deviation.",
    "Choose a dead zone from data and say what it costs.",
    "Tell drift from noise, and name the repair that fits each one.",
  ],
  questions: [
    {
      id: "which-number", goal: 1, std: ["6.SP.A.3", "NY-6.SP.3"], level: 1, points: 1, minutes: 1,
      make(r) {
        const s = r.int(2, 14), o = r.int(s + 12, 95), first = r.chance(), a = first ? o : s;
        const says = {
          offset: v => `The middle of all readings is ${mil(v)} away from (0, 0).`,
          spread: v => `On average, a reading is ${mil(v)} from the middle of all readings.`,
          far: v => `The farthest reading of all 200 is ${mil(v)} from (0, 0).`,
          moved: v => `The stick was pushed by ${mil(v)} while the lab was reading it.`,
        };
        const wrong = first ? "spread" : "offset";
        return {
          ask: `The lab read a stick 200 times and says: offset ${mil(o)}, spread ${mil(s)}. What does the ${first ? "first" : "second"} number tell?`,
          ...r.options(says[first ? "offset" : "spread"](a), [
            [says[wrong](a), `That is what the ${wrong} tells.`],
            [says.far(a), "That is a third number, the farthest reading. The two here describe all 200."],
            [says.moved(a), "Nobody touched the stick. The numbers describe how it rests."],
          ]),
          why: "The offset says where the readings are. The spread says how much they differ.",
          again: says[abs(a - o) < abs(a - s) ? "offset" : "spread"](a),
        };
      },
    },
    {
      id: "two-sticks", goal: 1, std: ["6.SP.A.3", "6.SP.B.5", "§111.26(b)(12)(B)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [o1, o2] = r.sample(Array.from({ length: 60 }, (_, i) => 20 + i), 2), [s1, s2] = r.sample(Array.from({ length: 18 }, (_, i) => 3 + i), 2);
        const say = (f, w) => f === w ? `Stick ${f} is farther off the center, and its readings differ more.` : `Stick ${f} is farther off the center, and the readings of stick ${w} differ more.`;
        const f = o1 > o2 ? "A" : "B", w = s1 > s2 ? "A" : "B", not = { A: "B", B: "A" };
        return {
          ask: "Two sticks were read 200 times each. Which sentence is right?",
          given: [["Stick", "Offset", "Spread"], ["A", mil(o1), mil(s1)], ["B", mil(o2), mil(s2)]],
          ...r.options(say(f, w), [
            [say(not[f], w), "The larger offset belongs to the stick that is farther off."],
            [say(f, not[w]), "The larger spread belongs to the readings that differ more."],
            [say(not[f], not[w]), "Both numbers were compared the wrong way around."],
          ]),
          why: `${mil(Math.max(o1, o2))} is the larger offset, and ${mil(Math.max(s1, s2))} is the larger spread.`,
          again: say(["B", "A"][+(Math.sign(o1 - o2) > 0)], ["B", "A"][+(Math.sign(s1 - s2) > 0)]),
        };
      },
    },
    {
      id: "after-a-push", goal: 1, std: ["6.SP.A.3", "NY-6.SP.2", "§112.27(b)(2)(B)"], level: 2, points: 2, minutes: 2,
      make(r) {
        // The centers are given as points: with the offsets alone, readings could have moved around (0, 0) at the same distance.
        const kind = r.int(0, 2), at = [r.pick([-1, 1]) * r.int(20, 50), r.pick([-1, 1]) * r.int(10, 40)], s = r.int(4, 10), point = p => `(${mil(p[0])}, ${mil(p[1])})`;
        const to = kind === 1 ? at : [at[0] + r.pick([-1, 1]) * r.int(9, 18), at[1] + r.pick([-1, 1]) * r.int(3, 9)], s2 = kind === 0 ? s : s * r.pick([2, 3]);
        const all = ["They moved to another place and differ as much as before.", "They stayed in their place and differ more than before.", "They moved to another place and differ more than before.", "Nothing about them changed."];
        const slips = [
          kind === 1 ? "The center is the same, so the readings stayed in their place." : "The spread grew, so the readings differ more.",
          kind === 0 ? "The spread is the same. The center moved." : "The center moved, so the readings are at another place.",
          kind === 0 ? "The spread is the same, so they differ as much as before." : "The center is the same, so they did not move.",
          kind === 2 ? "Center and spread both changed." : "One of the two changed. Compare the rows once more.",
        ];
        return {
          ask: `A stick was read 200 times${kind === 0 ? ", pushed once and read" : ". Months later it was read"} again. What happened to its readings?`,
          given: [["When", "Center of the readings", "Spread"], ["Before", point(at), mil(s)], ["After", point(to), mil(s2)]],
          choices: all, right: kind, keepOrder: true, slips: slips.map((t, i) => i === kind ? null : t),
          why: `The center ${kind === 1 ? "stayed where it was" : "is at another place"}. The spread ${kind === 0 ? "stayed, so the readings differ as much as before" : "grew, so the readings differ more"}.`,
          again: all[[[3, 1], [0, 2]][+(Math.hypot(to[0] - at[0], to[1] - at[1]) > 0)][+(s2 / s > 1.5)]],
        };
      },
    },
    {
      id: "mean", goal: 2, std: ["6.SP.B.5", "§111.26(b)(12)(B)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const m = r.int(14, 80), a = r.shuffle(r.pick(FIVE).map(d => m + d)), mid = [...a].sort((p, q) => p - q)[2];
        return {
          ask: `Five readings of x are ${reads(a)}. What is their mean?`,
          number: round(sum(a) / 5000, 3),
          slips: [
            [sum(a) / 1000, "This is the sum. Divide it by 5."],
            ...(mid !== m ? [[mid / 1000, "This is the median, the reading in the middle."]] : []),
            [(Math.max(...a) - Math.min(...a)) / 1000, "This is the range, the largest reading minus the smallest."],
          ],
          why: "The mean is the sum of the readings divided by how many there are.",
          work: [`$${a.map(mil).join(" + ")} = ${mil(sum(a))}$`, `$${mil(sum(a))} \\div 5 = ${mil(m)}$`],
          // From any guess, the mean of the differences leads to the mean.
          again: (a[0] + sum(a.map(v => v - a[0])) / 5) / 1000,
        };
      },
    },
    {
      id: "mean-absolute-deviation", goal: 2, std: ["6.SP.B.5", "NY-6.SP.3"], level: 2, points: 3, minutes: 3,
      make(r) {
        const m = r.int(14, 80), d = r.shuffle(r.pick(FIVE)), a = d.map(v => m + v), far = d.map(abs);
        return {
          ask: `Five readings have the mean ${mil(m)}. How far is each one from the mean? The mean of those distances is the mean absolute deviation.`,
          table: [["Reading", "Distance from the mean"], ...a.map(v => [mil(v), null]), ["Mean absolute deviation", null]],
          blanks: [...far.map(v => ({ answer: v / 1000, round: 3 })), { answer: sum(far) / 5 / 1000, round: 3 }],
          score: [[2, "The five distances are right, none of them negative. One slip costs one point."], [1, "Their mean is right."]],
          why: "A distance has no sign. Add the five distances and divide by 5.",
          work: [`$${far.map(mil).join(" + ")} = ${mil(sum(far))}$`, `$${mil(sum(far))} \\div 5 = ${mil(sum(far) / 5)}$`],
          // The readings above the mean and those below it are equally far away in all.
          again: [...a.map(v => (Math.max(v, m) - Math.min(v, m)) / 1000), 2 * sum(d.filter(v => v > 0)) / 5 / 1000],
        };
      },
    },
    {
      id: "read-the-dots", goal: 2, std: ["6.SP.B.4", "§111.26(b)(13)(A)", "MA.6.DP.1.4"], level: 2, points: 2, minutes: 2,
      make(r) {
        const m = r.int(4, 12) * 5, k = r.pick([3, 4, 5]); let d;
        do { d = Array.from({ length: 11 }, () => r.int(-8, 8)); d.push(-sum(d)); } while (abs(d[11]) > 8 || d.filter(v => abs(v) > k).length < 2 || d.filter(v => abs(v) === k).length < 1 || !d.some(v => v > k) || !d.some(v => v < -k));
        const a = d.map(v => m + v), n = d.filter(v => abs(v) > k).length, sorted = [...a].sort((p, q) => p - q);
        return {
          ask: `The dot plot shows 12 readings of x, and the dashed line is their mean. How many readings are more than ${mil(k)} away from the mean?`,
          figure: dots({ data: a.map(v => v / 1000), step: .001, name: "Reading of x", x: [(m - 10) / 1000, (m + 10) / 1000], xstep: .005, marks: [[m / 1000, `mean ${mil(m)}`]], size: 440 }),
          number: n,
          slips: [
            [12 - n, `This is how many are not more than ${mil(k)} away.`],
            [d.filter(v => abs(v) >= k).length, `A reading that is exactly ${mil(k)} away does not count.`],
            [d.filter(v => v > k).length, "This counts only one side of the mean."],
            [d.filter(v => v < -k).length, "This counts only one side of the mean."],
          ],
          why: `Count the dots below ${mil(m - k)} and the dots above ${mil(m + k)}.`,
          work: [`Below ${mil(m - k)}: ${d.filter(v => v < -k).length}`, `Above ${mil(m + k)}: ${d.filter(v => v > k).length}`],
          again: sorted.findIndex(v => v >= m - k) + 12 - 1 - sorted.findLastIndex(v => v <= m + k),
        };
      },
    },
    {
      id: "same-mean", goal: 2, std: ["6.SP.A.3", "NY-6.SP.3"], level: 2, points: 1, minutes: 1,
      make(r) {
        const m = r.int(20, 80), near = r.shuffle(r.pick([[-2, -1, 1, 2], [-2, 0, 0, 2], [-1, -1, 0, 2], [-3, 1, 1, 1], [-1, 0, 0, 1]])), wide = r.shuffle(r.pick([[-9, -7, 7, 9], [-12, -4, 6, 10], [-10, -8, 8, 10], [-8, -8, 6, 10], [-14, 2, 5, 7]]));
        const first = r.chance(), sets = first ? [wide, near] : [near, wide], w = first ? "A" : "B", n = first ? "B" : "A", mad = d => sum(d.map(abs));
        return {
          ask: `Both sets have the mean ${mil(m)}. Which set has the larger mean absolute deviation?`,
          given: [["Set", "Readings"], ["A", sets[0].map(v => mil(m + v)).join(", ")], ["B", sets[1].map(v => mil(m + v)).join(", ")]],
          ...r.options(`Set ${w}, because its readings are farther from the mean.`, [
            [`Set ${n}, because its readings are closer to the mean.`, "Close to the mean, the distances are small, and so is their mean."],
            ["Neither, because the means are equal.", "The mean tells where the readings are. How much they differ is another question."],
            ["Nobody can tell from four readings.", "Four distances have a mean too."],
          ]),
          why: "It is the mean distance from the mean, so it grows when readings lie farther out.",
          again: `Set ${mad(sets[0]) > mad(sets[1]) ? "A" : "B"}, because its readings are farther from the mean.`,
        };
      },
    },
    {
      id: "readings-that-get-out", goal: 3, std: ["6.SP.B.5", "6.DA.3"], level: 1, points: 1, minutes: 1,
      make(r) {
        const z = r.int(4, 12), n = r.int(2, 6), out = Array.from({ length: n }, () => z * 10 + r.int(1, 25)), within = Array.from({ length: 8 - n }, () => r.int(Math.max(2, z * 10 - 25), z * 10 - 1)), all = r.shuffle([...out, ...within]);
        return {
          ask: `Eight readings lie this far from (0, 0): ${reads(all)}. The dead zone is ${two(z / 100)}. How many readings get out of it?`,
          number: n,
          slips: [[8 - n, "These are the readings inside. They count as zero."]],
          why: `A reading gets out when it is farther from (0, 0) than ${two(z / 100)}.`,
          work: [`Farther than ${two(z / 100)}: ${[...out].sort((p, q) => p - q).map(mil).join(", ")}`],
          again: 8 - [...all].sort((p, q) => p - q).filter(v => v / 1000 <= z / 100).length,
        };
      },
    },
    {
      id: "smallest-zone", goal: 3, std: ["6.SP.B.5", "MP4", "STEL-8M"], level: 2, points: 2, minutes: 2, family: "zone",
      make(r) {
        const s = r.int(4, 14), o = r.int(22, 90), far = (() => { let f; do f = o + 2 * s + r.int(1, s); while (f % 10 === 0 || Math.ceil(f / 10) === Math.ceil(o / 10)); return f; })(), z = Math.ceil(far / 10) / 100;
        return {
          ask: "A stick was read 200 times while nobody touched it. The dead zone of a game can be set in steps of 0.01. Which is the smallest dead zone that holds all readings?",
          given: [["Offset", "Spread", "Farthest reading"], [mil(o), mil(s), mil(far)]],
          number: z,
          slips: [
            [Math.floor(far / 10) / 100, `The farthest reading, ${mil(far)}, still gets out.`],
            [Math.ceil(o / 10) / 100, "This holds the middle of the readings, and some of them lie farther out."],
            [Math.ceil((o + s) / 10) / 100, "Offset and spread together don't reach the farthest reading."],
            [far / 1000, "The game takes only steps of 0.01."],
          ],
          why: `The dead zone has to reach past ${mil(far)}, the farthest reading. The next step is ${two(z)}.`,
          again: Array.from({ length: 40 }, (_, i) => (i + 1) / 100).find(v => v * 1000 > far - 1e-9),
        };
      },
    },
    {
      id: "travel-lost", goal: 3, std: ["STEL-5G", "MP4"], level: 2, points: 2, minutes: 2,
      make(r) {
        const T = r.pick([8, 9, 10, 11, 12]), z = r.pick([5, 8, 10, 12, 15, 20, 24, 25, 30]), way = T * z / 100;
        return {
          ask: `The top of a stick moves ${T} mm from the middle to the rim. A game has a dead zone of ${two(z / 100)}. How far does a thumb push before the game notices?`,
          number: way, unit: "mm", within: .0501,
          slips: [
            [T - way, "This is the part of the way that still works."],
            [z / 100, "This is the dead zone itself. It is a part of the whole way."],
            [z, "This is the lost part in percent."],
            [round(T / z, 2), "Multiply the whole way by the dead zone."],
          ],
          why: `The dead zone takes ${z} percent of the way.`,
          work: [`$${T} \\times ${two(z / 100)} = ${number(way, 2)}$`],
          again: T - T * (100 - z) / 100,
        };
      },
    },
    {
      id: "choose-a-zone", goal: 3, std: ["STEL-2S", "MP4", "1.5.b"], level: 3, points: 3, minutes: 3, family: "zone",
      make(r) {
        const base = r.int(35, 120), f = r.sample(Array.from({ length: 28 }, (_, i) => base + i).filter(v => v % 10), 4), top = Math.max(...f), z = Math.ceil(top / 10);
        return {
          ask: "A stick is pushed four times and read 200 times after each push. Choose a dead zone for it. Give your reason with two numbers, and say what it costs.",
          given: [["Push", "1", "2", "3", "4"], ["Farthest reading", ...f.map(mil)]],
          words: `I choose ${two(z / 100)}. The farthest reading after all four pushes is ${mil(top)}, so no reading gets out. I lose ${z} percent of the travel, and a push smaller than ${two(z / 100)} does nothing.`,
          score: [[1, `Chooses a size that holds all four, ${two(z / 100)} or a little more.`], [1, `Uses the largest of the four numbers, ${mil(top)}.`], [1, "Says that small pushes are lost."]],
          why: "The stick rests at another place after each push, and the dead zone has to hold them all.",
          again: [[Array.from({ length: 40 }, (_, i) => i + 1).find(k => f.every(v => v <= k * 10)), z], [[...f].sort((p, q) => q - p)[0], top]],
        };
      },
    },
    {
      id: "which-repair", goal: 4, std: ["MS-DAT-DC-24", "STEL-8L"], level: 2, points: 2, minutes: 2, family: "repair",
      make(r) {
        const big = r.int(45, 95), small = r.int(3, 6), little = r.int(5, 8), wide = r.int(21, 34), first = r.chance(), P = first ? [big, small] : [little, wide], Q = first ? [little, wide] : [big, small];
        const say = (a, b) => `P: ${a}. Q: ${b}.`, off = "take the offset away", avg = "average many readings", right = first ? say(off, avg) : say(avg, off);
        return {
          ask: "Two sticks rest untouched, and each one needs one repair. Which repair fits which stick?",
          given: [["Stick", "Offset", "Spread"], ["P", ...P.map(mil)], ["Q", ...Q.map(mil)]],
          ...r.options(right, [
            [first ? say(avg, off) : say(off, avg), "The two were mixed up. A large offset is drift, a large spread is noise."],
            [say(avg, avg), `Stick ${first ? "P" : "Q"} is steady, but far off. The mean of its readings is just as far off.`],
            [say(off, off), `Stick ${first ? "Q" : "P"} is already near the center. Its readings differ, and they still differ after a shift.`],
          ]),
          why: "Taking the offset away moves all readings to the center. Averaging makes them differ less.",
          again: say(...[P, Q].map(([o, s]) => o > 3 * s ? off : avg)),
        };
      },
    },
    {
      id: "numbers-after-a-repair", goal: 4, std: ["6.SP.A.3", "MS-DAT-DC-24"], level: 2, points: 2, minutes: 2,
      make(r) {
        const o = r.int(30, 95), s = r.pick([6, 9, 12, 15, 18]), shift = r.chance(), say = (a, b) => `offset ${mil(a)}, spread ${mil(b)}`;
        return {
          ask: shift ? `A stick has an offset of ${mil(o)} and a spread of ${mil(s)}. The lab subtracts the middle of the readings from every reading. Which numbers does it show now?`
            : `A stick has an offset of ${mil(o)} and a spread of ${mil(s)}. The lab replaces every ten readings by their mean. Which numbers can it show now?`,
          ...r.options(shift ? say(0, s) : say(o, s / 3), shift ? [
            [say(0, 0), "All readings moved by the same amount, so they still differ from each other."],
            [say(o, 0), "Subtracting the middle moves the readings to (0, 0), so the offset is gone."],
            [say(o, s / 3), "That would fit averages. A shift changes the offset, and the spread stays."],
          ] : [
            [say(0, s), "That would fit a shift to the center. Averages stay where the readings are."],
            [say(0, 0), "Averages are steadier, but they are still off the center."],
            [say(o, s * 2), "The mean of ten readings jumps less than one reading."],
          ]),
          why: shift ? "Every reading moves by the same amount. The offset is gone, and the distances between readings stay." : "High and low readings cancel in a mean. An offset is in every reading, so it stays.",
          again: shift ? say(o - o, s) : say(sum(Array(10).fill(o)) / 10, round(s / Math.sqrt(9), 0)),
        };
      },
    },
    {
      id: "it-still-moves", goal: 4, std: ["6.SP.A.3", "§112.28(b)(2)(B)", "MP4"], level: 3, points: 3, minutes: 3, family: "repair",
      make(r) {
        const drift = r.chance(), o = drift ? r.int(40, 90) : r.int(1, 3), s = drift ? r.int(3, 6) : r.int(15, 30);
        return {
          ask: drift ? `A stick has an offset of ${mil(o)} and a spread of ${mil(s)}. A friend averages 100 readings, and the hero still walks away by itself. Explain why, and name the repair that helps.`
            : `A stick has an offset of ${mil(o)} and a spread of ${mil(s)}. A friend takes the offset away, and the hero still shivers. Explain why, and name the repair that helps.`,
          words: drift ? `Averaging makes the spread smaller, and here the spread was small already. The middle of the readings stays ${mil(o)} off the center, so the game still sees a push. Taking the offset away helps.`
            : `Taking the offset away moves all readings, but they differ as much as before. The spread stays ${mil(s)}, so the game sees a small push that changes all the time. Averaging many readings helps.`,
          score: drift ? [[1, "Says that averaging changes the spread and not the offset."], [1, `Says that the readings are still ${mil(o)} off the center.`], [1, "Names the repair: take the offset away."]]
            : [[1, "Says that a shift changes the offset and not the spread."], [1, `Says that the readings still differ, with a spread of ${mil(s)}.`], [1, "Names the repair: average many readings."]],
          why: drift ? "This stick drifts. Noise is not its problem." : "This stick is noisy. Drift is not its problem.",
          again: [[+(o > 3 * s), +drift], [+(s > 3 * o), +!drift]],
        };
      },
    },
  ],
};
