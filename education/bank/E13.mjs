// The questions of E13, Caught in Between.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { round, text } from "./lib.mjs";

const big = v => text(v, 0);
const THINGS = ["stick", "trigger", "button", "D-pad", "touchpad", "motion sensor"];
// The time from one look to the next in words. Most rates give no whole number of milliseconds.
const wait = f => `${1000 % f ? "about " : ""}${big(round(1000 / f))} ms`;

export default {
  lesson: "E13",
  title: "Caught in Between",
  grades: [9, 12],
  goals: [
    "Describe what a list of samples keeps of a push and what it loses.",
    "Work out how many short taps a sampling rate catches, and which rate is enough.",
    "Find the size of a step from the number of bits.",
    "Work out how much room a recording takes, and say what a copy of it keeps.",
  ],
  questions: [
    {
      id: "time-between", goal: 1, std: ["N-Q.A.1", "§127.403(d)(7)(C)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const f = r.pick([4, 5, 10, 20, 25, 50, 100]), T = 1000 / f;
        return {
          ask: `A program looks at a ${r.pick(THINGS)} ${f} times a second. How long is it from one look to the next?`,
          ...r.options(T, [
            [f, "The number of looks was taken for the time."],
            [T / 10, "A second was taken for 100 ms. It has 1,000."],
            [T * 10, "A second was taken for 10,000 ms. It has 1,000."],
            ...[T / 5, T / 2, T * 2, T * 5].map(v => [v, `At this distance a second has room for ${1000 / v === 1 ? "one look" : `${1000 / v} looks`}.`]),
          ], { d: 0, unit: " ms" }),
          why: `A second has 1,000 ms, and 1,000 ÷ ${f} is ${T}.`,
          again: (() => { let t = 0; while (t * f < 1000) t++; return `${t} ms`; })(),
        };
      },
    },
    {
      id: "last-number", goal: 1, std: ["HS.PS4.A", "§127.394(d)(6)(C)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const f = r.pick([4, 5, 10]), k = r.int(1, 2 * f), at = i => text(i / f, 2), t = round((k + r.pick([.6, .7, .8])) / f, 2);
        // Even hundredths far enough apart, so that the middle of two is a number of its own.
        const [x, v, y] = r.sample([12, 24, 38, 46, 60, 74, 86], 3).map(n => (n + 2 * r.int(0, 2)) / 100), say = q => text(q, 2);
        return {
          ask: `A program looks ${f} times a second. It gets ${say(x)} at ${at(k - 1)} s, ${say(v)} at ${at(k)} s and ${say(y)} at ${at(k + 1)} s. Which number does it have at ${say(t)} s?`,
          ...r.options(say(v), [
            [say((v + y) / 2), "A program draws no line between two looks. It keeps the last number."],
            [say(y), `This number comes only with the look at ${at(k + 1)} s.`],
            [say(x), `This number was replaced at the look at ${at(k)} s.`],
            [say(0), "Between two looks the last number stays. It does not go back to 0."],
          ]),
          why: `The last look before ${say(t)} s was at ${at(k)} s. The program keeps that number until the next look.`,
          again: say([x, v, y][Math.floor(t * f + 1e-9) - k + 1]),
        };
      },
    },
    {
      id: "looks-in-a-drop", goal: 1, std: ["HS.PS4.A", "9-12.DA.8"], level: 2, points: 2, minutes: 2,
      make(r) {
        // In hundredths of a second. The drop never starts or ends right at a look.
        const f = r.pick([10, 20, 25, 50]), gap = 100 / f, off = lo => { let v = lo; while (v % gap === 0) v++; return v; };
        const a = off(r.int(30, 240)), b = off(a + r.int(3, r.pick([6, 12, 20]))), s = v => `${text(v / 100, 2)} s`, hit = [];
        for (let v = 0; v < b; v += gap) if (v > a) hit.push(v);
        const before = Math.floor(a / gap) * gap;
        return {
          ask: `A stick drops at ${s(a)} and is back at ${s(b)}. A program looks at it ${f} times a second, first at 0 s. How many looks fall into the drop?`,
          number: hit.length, within: 0,
          why: hit.length === 0 ? `The looks are ${10 * gap} ms apart. One is at ${s(before)}, the next one at ${s(before + gap)}. The drop lies between them.`
            : `The looks are ${10 * gap} ms apart. ${hit.length === 1 ? `Only the one at ${s(hit[0])} falls` : `Those from ${s(hit[0])} to ${s(hit.at(-1))} fall`} into the drop.`,
          again: Math.floor(b / gap) - Math.floor(a / gap),
        };
      },
    },
    {
      id: "same-list", goal: 1, std: ["HS.PS4.A", "S1-XCS-XC-01", "§127.403(d)(7)(C)"], level: 3, points: 3, minutes: 3, family: "argue",
      make(r) {
        const d = r.pick([10, 20, 25, 40, 50, 100]), T = r.pick([20, 40, 50, 100, 200].filter(t => t > d)), N = 1000 / d, low = text(r.int(10, 60) / 100, 2);
        return {
          ask: `Push A stays at 0.80. Push B does the same, but drops to ${low} for ${d} ms and comes back. A program looks every ${T} ms and gets the same list for both. How can that be, and which rate would always show the drop?`,
          words: `The drop lasts ${d} ms, and the looks are ${T} ms apart. It fits between two looks, so no number shows it. With a look every ${d} ms or more often, one of them always meets the drop. That is at least ${N} looks a second.`,
          score: [[1, "Says that the drop lies between two looks."], [1, `Compares ${d} ms with ${T} ms.`], [1, `Names a rate of at least ${N} looks a second.`]],
          why: "What happens between two looks is in no list. A look at least as often as the drop is long can't miss it.",
          again: [[Array.from({ length: 1000 }, (_, i) => i + 1).find(f => 1000 / f <= d), N], [Array.from({ length: 200 }, (_, i) => i / 200 * T).some(start => start > 0 && start + d < T) ? 1 : 0, 1]],
        };
      },
    },
    {
      id: "share", goal: 2, std: ["SEP Using Mathematics and Computational Thinking (9-12)", "N-Q.A.1"], level: 2, points: 2, minutes: 2,
      make(r) {
        const f = r.pick([2, 4, 5, 8, 10, 20, 25]), T = 1000 / f, taps = [];
        for (let t = 5; t < T; t += 5) if (Number.isInteger(100 * t / T) && t >= T / 10) taps.push(t);
        const tap = r.pick(taps), share = 100 * tap / T;
        return {
          ask: `A program looks at a button ${f} times a second. Many taps come at chance moments, and each one lasts ${tap} ms. What percent of them does the program see?`,
          number: share, unit: "%", within: .5,
          why: `The looks are ${T} ms apart. A tap is seen when it starts in the last ${tap} ms before a look.`,
          work: [`Time from look to look: $1,000 \\div ${f} = ${T}$ ms`, `Share that is seen: $${tap} \\div ${T} = ${text(tap / T, 2)}$, or ${share} percent`],
          // A thousand taps that start one after the other between two looks.
          again: Array.from({ length: 1000 }, (_, i) => (i + .5) * T / 1000).filter(s => s + tap >= T).length / 10,
        };
      },
    },
    {
      id: "which-rates", goal: 2, std: ["SC.912.CO.2.7", "§127.403(d)(7)(C)"], level: 2, points: 2, minutes: 2, family: "enough",
      make(r) {
        const all = [5, 10, 20, 25, 40, 50, 60, 100, 125, 250], tap = r.int(9, 120), fits = all.filter(f => 1000 / f < tap), late = all.filter(f => 1000 / f > tap);
        const many = r.int(Math.max(2, 5 - late.length), Math.min(3, fits.length)), list = [...r.sample(late, Math.min(5 - many, late.length)), ...r.sample(fits, many)].sort((a, b) => a - b);
        return {
          ask: `The shortest taps last ${tap} ms. How many looks a second are enough to see every tap? Choose all that are.`,
          choices: list.map(f => `${f} looks`), rights: list.flatMap((f, i) => 1000 / f < tap ? [i] : []), keepOrder: true,
          slips: list.map(f => 1000 / f < tap ? null : `The looks are ${wait(f)} apart. A tap of ${tap} ms can fall between two of them.`),
          why: `A rate is enough when the time from look to look is no longer than a tap. $1,000 \\div ${tap}$ is about ${text(1000 / tap, 1)}, so it takes at least ${Math.ceil(1000 / tap)} looks.`,
          again: list.filter(f => f * tap >= 1000).map(f => `${f} looks`),
        };
      },
    },
    {
      id: "one-run", goal: 2, std: ["SEP Using Mathematics and Computational Thinking (9-12)"], level: 2, points: 1, minutes: 1,
      make(r) {
        const p = r.pick([20, 25, 30, 40, 50, 60, 70, 75, 80]), n = p + r.pick([-1, 1]) * r.int(2, 6), more = n > p;
        const said = ["It fits. Taps come at chance moments, so a run lands near the rule.", `The rule is wrong. A right rule would give exactly ${p}.`,
          `The program looked ${more ? "more" : "less"} often than it was set to.`, `Taps that come later are ${more ? "easier" : "harder"} to see.`];
        return {
          ask: `By the rule, a program sees ${p} of 100 equal taps. In one run it sees ${n}. What does that say about the rule?`,
          ...r.options(said[0], [
            [said[1], "The rule gives a share. One run of 100 taps seldom hits it exactly."],
            [said[2], "The rate is the same in every run. Only the moments of the taps change."],
            [said[3], "Every tap has the same chance to meet a look."],
          ]),
          why: `A coin does not land heads exactly 50 times in 100 either. A second run would give another number near ${p}.`,
          again: Math.abs(n - p) <= 2 * Math.sqrt(p * (100 - p) / 100) ? said[0] : said[1],
        };
      },
    },
    {
      id: "enough", goal: 2, std: ["SC.912.CO.2.7", "SEP Using Mathematics and Computational Thinking (9-12)", "S1-XCS-XC-01"], level: 3, points: 3, minutes: 3, family: "enough",
      make(r) {
        const f = r.pick([10, 15, 20, 25, 30, 40, 50, 60, 100, 120]), T = 1000 / f, taps = [];
        for (let t = 5; t <= 150; t += 5) if (t <= .8 * T && t >= .25 * T && f * t % 10 === 0 || t >= 1.2 * T && t <= 2.5 * T) taps.push(t);
        const tap = r.pick(taps), yes = tap > T, N = Math.ceil(1000 / tap), share = big(round(100 * tap / T));
        return {
          ask: `A game looks at a button ${f} times a second. The shortest taps last ${tap} ms. Is that enough to see every tap? Argue with numbers.`,
          words: yes ? `Yes. The looks are ${wait(f)} apart. That is less than a tap of ${tap} ms, so at least one look falls into every tap.`
            : `No. The looks are ${wait(f)} apart, and a tap of ${tap} ms fits in between. The game sees only about ${share} of 100 such taps. It takes at least ${N} looks a second to see them all.`,
          score: [[1, `Finds the time between two looks, ${wait(f)}.`], [1, `Compares it with the ${tap} ms of a tap.`], [1, yes ? "Says yes, because every tap meets a look." : `Says no, and names the share that is seen or a rate of at least ${N}.`]],
          why: yes ? "The looks are closer together than a tap is long." : "A tap can start after one look and end before the next one.",
          again: [[f * tap >= 1000 ? 1 : 0, yes ? 1 : 0], [Math.min(100, Math.round(f * tap / 10)), Math.min(100, Math.round(100 * tap / T))], [Array.from({ length: 1000 }, (_, i) => i + 1).find(n => n * tap >= 1000), N]],
        };
      },
    },
    {
      id: "bits-needed", goal: 3, std: ["AR-Representation", "CSP DAT-1.A"], level: 1, points: 1, minutes: 1,
      make(r) {
        const n = r.int(9, 3000), b = Math.ceil(Math.log2(n));
        return {
          ask: `A program has to tell ${big(n)} places of a stick apart. How many bits does each number need at least?`,
          ...r.options(b, [
            [b - 1, `${b - 1} bits make only ${big(2 ** (b - 1))} values.`],
            [b - 2, `${b - 2} bits make only ${big(2 ** (b - 2))} values.`],
            [b - 3, `${b - 3 > 1 ? `${b - 3} bits make` : "1 bit makes"} only ${big(2 ** (b - 3))} values.`],
            ...[1, 2, 3].map(k => [b + k, `${b + k} bits are more than it takes. ${b} bits already make ${big(2 ** b)} values.`]),
          ], { d: 0 }),
          why: `Every bit doubles the number of values. ${b} bits make ${big(2 ** b)}, and ${b - 1} bits only ${big(2 ** (b - 1))}.`,
          again: (() => { let k = 0, v = 1; while (v < n) { v += v; k++; } return String(k); })(),
        };
      },
    },
    {
      id: "step-size", goal: 3, std: ["CSP DAT-1.B", "§127.673(d)(6)(L)", "AR-Representation"], level: 2, points: 2, minutes: 2,
      make(r) {
        const [what, lo, hi, unit] = r.pick([["A stick goes from \u22121 to 1", -1, 1, ""], ["A trigger goes from 0 to 1", 0, 1, ""], ["A dial turns from 0 to 270 degrees", 0, 270, "degrees"],
          ["A slider goes from 0 to 60 mm", 0, 60, "mm"], ["A wheel turns from \u2212450 to 450 degrees", -450, 450, "degrees"], ["A pedal goes from 0 to 100 percent", 0, 100, "percent"]]);
        const b = r.int(2, 10), n = 2 ** b, step = (hi - lo) / (n - 1), d = Math.max(1, 1 - Math.floor(Math.log10(step)));
        return {
          ask: `${what}. A program keeps its place with ${b} bits, and both ends are possible values. How large is one step? Round to ${d === 1 ? "one decimal" : `${["", "", "two", "three", "four", "five"][d]} decimals`}.`,
          number: round(step, 6), round: d, ...unit && { unit },
          why: `${b} bits make ${big(n)} values, and between them are ${big(n - 1)} steps.`,
          work: [`Values: $2^{${b}} = ${big(n)}$`, `Steps between them: $${big(n)} - 1 = ${big(n - 1)}$`, `Size of one step: $${hi - lo} \\div ${big(n - 1)} ${Math.abs(step - round(step, d)) < 1e-9 ? "=" : "\\approx"} ${text(round(step, d), d)}$`],
          again: (() => { let k = 0; for (let v = 1; v < n; v++) k++; return round((hi - lo) / k, 6); })(),
        };
      },
    },
    {
      id: "more-bits", goal: 3, std: ["CSP DAT-1.B", "AR-Representation"], level: 2, points: 1, minutes: 1,
      make(r) {
        const a = r.int(8, 12), k = r.int(3, Math.min(6, 16 - a)), b = a + k, what = r.pick(["stick", "trigger", "pen", "dial", "motion sensor"]);
        return {
          ask: `One recording of a ${what} keeps ${a} bits for each number, another one keeps ${b}. About how many times smaller is a step of the second one?`,
          ...r.options(2 ** k, [
            [k, `Each extra bit cuts the step in half. ${k} extra bits do that ${k} times.`],
            [2 * k, `${k} was doubled once. Each of the ${k} extra bits doubles the number of steps.`],
            [2 ** (k - 1), "One extra bit was left out."],
            [2 ** (k + 1), "One bit too many was counted."],
            [10 ** k, "Each extra bit was counted as ten times finer. A bit has only two values."],
            [2 ** b, `This is how many values ${b} bits make.`],
          ], { d: 0 }),
          why: `${k} extra bits cut the step in half ${k} times, and $2^{${k}} = ${2 ** k}$.`,
          again: String(Math.round((2 ** b - 1) / (2 ** a - 1))),
        };
      },
    },
    {
      id: "room", goal: 4, std: ["N-Q.A.1", "3A-DA-10"], level: 2, points: 2, minutes: 2,
      make(r) {
        const [what, n] = r.pick([["A stick", 2], ["A trigger", 1], ["A motion sensor", 3], ["A controller", 6], ["A pair of sticks", 4]]), bits = r.pick([8, 16]), f = r.pick([50, 60, 100, 125, 250]), m = r.pick([1, 2, 5, 10]);
        const second = n * bits / 8 * f;
        return {
          ask: `${what} sends ${n === 1 ? "1 number" : `${n} numbers`} of ${bits} bits, ${f} times a second. 8 bits are 1 byte. How many bytes does a recording take?`,
          table: [["Length of the recording", "Bytes"], ["1 second", null], [m === 1 ? "1 minute" : `${m} minutes`, null]],
          blanks: [{ answer: second, round: 0 }, { answer: second * 60 * m, round: 0 }],
          why: "Bytes in one look, times looks in a second, times seconds.",
          work: [`1 second: $${n} \\times ${bits / 8} \\times ${f} = ${big(second)}$ bytes`, `${m === 1 ? "1 minute" : `${m} minutes`}: $${big(second)} \\times ${60 * m} = ${big(second * 60 * m)}$ bytes`],
          again: [1, 60 * m].map(s => { let all = 0; for (let i = 0; i < n; i++) all += bits * f * s; return all / 8; }),
        };
      },
    },
    {
      id: "copy", goal: 4, std: ["HS-PS4-2"], level: 1, points: 1, minutes: 1,
      make(r) {
        const n = r.int(5, 60);
        return {
          ask: `A list of samples is copied ${n} times, each copy from the last one. What does copy ${n} have?`,
          ...r.options("Every number of the first list, unchanged", [
            ["The numbers of the first list, a little less exact", "A copier reads each bit as 0 or 1 and writes a fresh one. No error adds up."],
            ["The first list and what happened between the looks", "What no look saw was never in the list, so no copy has it."],
            [`${n} times as many numbers as the first list`, "A copy is as long as the list it comes from."],
          ]),
          why: "A copier reads each bit as 0 or 1 and writes a fresh one. What no look saw stays lost.",
          again: (() => { let list = [.12, .8, -.4], first = JSON.stringify(list); for (let i = 0; i < n; i++) list = list.map(v => v); return JSON.stringify(list) === first ? "Every number of the first list, unchanged" : ""; })(),
        };
      },
    },
    {
      id: "half-the-room", goal: 4, std: ["3A-DA-10", "9-12.DA.9"], level: 3, points: 3, minutes: 3, family: "argue",
      make(r) {
        const n = r.int(2, 6), f = r.pick([40, 50, 60, 80, 100, 120, 200, 250]);
        return {
          ask: `A recording keeps ${n} numbers of 16 bits, ${f} times a second. It has to take half as much room, and all ${n} numbers are needed. Name two ways to do it. What does each one lose?`,
          words: `One way is ${f / 2} looks a second. Then the looks are twice as far apart, and more quick moves fall between them. The other way is 8 bits for each number. Then the steps are larger, and small moves get lost.`,
          score: [[1, `Halves the rate to ${f / 2}, and halves the bits to 8.`], [1, "Says that fewer looks lose quick moves."], [1, "Says that fewer bits make larger steps, so small moves get lost."]],
          why: "Room is numbers, times bits, times looks. Half of the bits or half of the looks makes half of the room.",
          again: [[2 * n * 16 * (f / 2), n * 16 * f], [2 * n * 8 * f, n * 16 * f]],
        };
      },
    },
  ],
};
