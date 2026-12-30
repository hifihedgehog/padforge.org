// The questions of E16, Smooth but Slow.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { round, text } from "./lib.mjs";

const sum = l => l.reduce((s, v) => s + v, 0);
const mean = l => sum(l) / l.length;
const list = l => l.map(v => text(v)).join(", ");
// As many decimals as the number has: 0.1, 0.25, 13.3.
const short = v => text(v, (String(+v.toFixed(6)).split(".")[1] ?? "").length);
// The two filters: how many readings late, and which part of the noise is left.
const lateN = n => (n - 1) / 2, leftN = n => 1 / Math.sqrt(n);
const lateA = a => (1 - a) / a, leftA = a => Math.sqrt(a / (2 - a));
// The same from the weight of every reading, k readings old. Nothing above is used here.
const weights = s => s.n ? Array(s.n).fill(1 / s.n) : Array.from({ length: 600 }, (_, k) => s.a * (1 - s.a) ** k);
const age = s => sum(weights(s).map((w, k) => k * w));
const rest = s => Math.sqrt(sum(weights(s).map(w => w * w)));
// Readings a second whose length in milliseconds has no long tail.
const RATES = [50, 100, 125, 200, 250, 500];

export default {
  lesson: "E16",
  title: "Smooth but Slow",
  grades: [13, 13],
  goals: [
    "Work out a moving average by hand.",
    "Measure the noise a filter leaves and its delay, and find the rule behind each.",
    "Write both filters down, one as steps and one as a line of code, and use them.",
    "Choose a filter for a limit and defend the choice with numbers.",
  ],
  questions: [
    {
      id: "next-average", goal: 1, std: ["F-BF.A.1a"], level: 1, points: 1, minutes: 1,
      make(r) {
        const n = r.pick([4, 5]);
        let all, last;
        do { all = Array.from({ length: n + 2 }, () => r.int(-4, 15)); last = all.slice(-n); }
        while (new Set([sum(last) / n, sum(last), mean(all), mean(all.slice(0, n))].map(v => v.toFixed(3))).size < 4);
        const before = mean(all.slice(1, n + 1));
        return {
          ask: `A moving average takes the last ${n} readings. These came in, the newest one last: ${list(all)}. What is its output now?`,
          number: round(sum(last) / n, 4),
          slips: [
            [sum(last), `This is the sum. Divide it by ${n}.`],
            [round(mean(all), 4), `All ${n + 2} readings were averaged. Only the last ${n} count.`],
            [round(mean(all.slice(0, n)), 4), `The oldest ${n} readings were taken. The newest ones stand at the end.`],
          ],
          why: `Only the last ${n} readings count: ${list(last)}.`,
          work: [`Their sum is ${text(sum(last))}.`, `$${text(sum(last))} \\div ${n} = ${short(sum(last) / n)}$`],
          // From the output before: the newest reading comes in, the oldest one goes out.
          again: before + (all[n + 1] - all[1]) / n,
        };
      },
    },
    {
      id: "average-table", goal: 1, std: ["F-BF.A.1a", "SEP Using Mathematics and Computational Thinking (9-12)"], level: 2, points: 3, minutes: 3,
      make(r) {
        // Each new reading differs from the one that leaves by a multiple of n, so the averages are whole.
        const n = r.pick([3, 4]);
        let x;
        do {
          x = Array.from({ length: n }, () => r.int(-4, 12));
          for (let k = 0; k < 2; k++) x.push(x[k] + n * r.pick([-2, -1, 1, 2, 3]));
        } while (sum(x.slice(0, n)) % n || x.some(v => v < -6 || v > 20) || new Set(x).size < n);
        const out = [0, 1, 2].map(k => sum(x.slice(k, k + n)) / n);
        return {
          ask: `A moving average takes the last ${n} readings. Fill in its output for readings ${n} to ${n + 2}.`,
          table: [["Reading", ...x.map((_, i) => String(i + 1))], ["Stick", ...x.map(v => text(v))], ["Average", ...Array(n - 1).fill("\u2013"), null, null, null]],
          blanks: out.map(v => ({ answer: v })),
          score: [[3, "One point for each average."]],
          why: `Each output is the sum of the last ${n} readings, divided by ${n}.`,
          work: out.map((v, k) => `Reading ${n + k}: $${text(sum(x.slice(k, k + n)))} \\div ${n} = ${text(v)}$`),
          again: [0, 1, 2].reduce((o, k) => [...o, k ? o[k - 1] + (x[n + k - 1] - x[k - 1]) / n : mean(x.slice(0, n))], []),
        };
      },
    },
    {
      id: "jump-arrives", goal: 1, std: ["F-BF.A.1a"], level: 2, points: 2, minutes: 2,
      make(r) {
        const n = r.pick([5, 7, 8, 9, 11, 12, 15, 16, 20]), j = r.int(3, 12) * 10, x = Array.from({ length: j + 2 * n }, (_, i) => i + 1 >= j ? 1 : 0);
        return {
          ask: `A signal jumps from 0 to 1 at reading ${j} and stays there. A moving average takes the last ${n} readings. At which reading is its output 1 for the first time?`,
          number: j + n - 1,
          slips: [
            [j + n, `Reading ${j} is already the first of the ${n} new readings.`],
            [j + lateN(n), "This is the mean delay. The question asks when the whole jump has arrived."],
            [j, "At this reading only one of the values in the average is new."],
            [n, "This counts from the jump. The question asks for the number of the reading."],
          ],
          why: `The output is 1 when all ${n} values in the average come from after the jump.`,
          work: [`Reading ${j} is the first one, so the last of them is reading $${j} + ${n} - 1 = ${j + n - 1}$.`],
          again: x.findIndex((_, i) => i + 1 >= n && x.slice(i + 1 - n, i + 1).every(v => v === 1)) + 1,
        };
      },
    },
    {
      id: "noise-left", goal: 2, std: ["S-ID.A.2", "MSF-Statistics"], level: 1, points: 1, minutes: 1, family: "root",
      make(r) {
        const k = r.pick([3, 4, 5, 6]), n = k * k, end = r.int(2, 9) / 200, s = +(end * k).toFixed(3);
        return {
          ask: `The noise of a signal has a spread of ${text(s, 3)}. Its errors are independent. A moving average takes the last ${n} readings. What spread is left?`,
          ...r.options(end, [
            [s / n, `The spread was divided by ${n}. The rule divides by the square root of ${n}.`],
            [s / (n - 1), `N \u2212 1 belongs to the rule for the delay. The noise rule divides by the square root of ${n}.`],
            [2 * s / n, `The spread was divided by half of ${n}. The rule divides by the square root of ${n}.`],
            [s - end, "This is the part that the filter takes away."],
            [s / 2, `Half is left when the average takes 4 readings, and here it takes ${n}.`],
            [s, "An average of independent errors has a smaller spread than each of them."],
          ], { d: 3 }),
          why: `The square root of ${n} is ${k}, so $\\frac{1}{${k}}$ of the spread is left.`,
          work: [`$${text(s, 3)} \\div ${k} = ${text(end, 3)}$`],
          again: text(s * rest({ n }), 3),
        };
      },
    },
    {
      id: "how-many", goal: 2, std: ["S-ID.A.2", "MSF-Statistics"], level: 2, points: 2, minutes: 2, family: "root",
      make(r) {
        const k = r.int(3, 10), end = r.int(1, 8) / 100, s = +(end * k).toFixed(2);
        return {
          ask: `The errors of a signal are independent, with a spread of ${text(s, 2)}. How many readings does a moving average need to bring the spread down to ${text(end, 2)}?`,
          number: k * k,
          slips: [
            [k, `With ${k} readings the spread is divided by the square root of ${k}, and that is too little.`],
            [2 * k, `The spread falls with the square root of N. Take ${k} times ${k}.`],
          ],
          why: `The spread has to fall to $\\frac{1}{${k}}$. An average of N readings divides it by $\\sqrt{N}$, so $\\sqrt{N} = ${k}$.`,
          work: [`$${text(s, 2)} \\div ${text(end, 2)} = ${k}$`, `$N = ${k}^2 = ${k * k}$`],
          again: Array.from({ length: 200 }, (_, i) => i + 1).find(n => s * rest({ n }) <= end + 1e-9),
        };
      },
    },
    {
      id: "delay-ms", goal: 2, std: ["SEP Using Mathematics and Computational Thinking (9-12)", "MP4"], level: 2, points: 2, minutes: 2, family: "delay",
      make(r) {
        const rate = r.pick(RATES), one = 1000 / rate, n = r.pick([6, 8, 11, 12, 13, 15, 16, 17, 21, 31, 41]);
        return {
          ask: `A page reads a stick ${rate} times a second. A moving average takes the last ${n} readings. How many milliseconds late is its output?`,
          number: lateN(n) * one, unit: "ms",
          slips: [
            [n * one, `This is the time that ${n} readings take. The delay is the mean age of the readings.`],
            [n / 2 * one, `The newest reading is 0 readings old and the oldest one ${n - 1}, so take half of ${n - 1}.`],
            [(n - 1) * one, "This is the age of the oldest reading. The delay is the mean age of all of them."],
            ...(one === 1 ? [] : [[lateN(n), `This is the delay in readings. One reading takes ${text(one)} milliseconds.`]]),
          ].filter(([v]) => v !== lateN(n) * one),
          why: `The mean age of the ${n} readings is ${short(lateN(n))} readings, and one reading takes ${text(one)} milliseconds.`,
          work: [`$\\frac{${n} - 1}{2} = ${short(lateN(n))}$`, `$${short(lateN(n))} \\times ${text(one)} = ${short(lateN(n) * one)}$`],
          again: round(age({ n }) * one, 6),
        };
      },
    },
    {
      id: "why-late", goal: 2, std: ["MP4"], level: 3, points: 3, minutes: 3, family: "delay",
      make(r) {
        const d = r.int(2, 50), n = 2 * d + 1, ages = Array.from({ length: n }, (_, k) => k);
        return {
          ask: `A moving average takes the last ${n} readings of a stick. How many readings late is its output? Explain it with the ages of the readings.`,
          words: `It is ${d} readings late. The newest reading is 0 readings old and the oldest one ${n - 1}. On average, all ${n} are ${d} readings old, so the output shows where the stick was ${d} readings ago.`,
          lines: 4,
          score: [[1, `Says ${d} readings.`], [1, `Says that the newest reading is 0 readings old and the oldest one ${n - 1}.`], [1, "Says that the delay is the mean age of the readings."]],
          why: `The mean of 0 and ${n - 1} is ${d}, and the ages in between spread evenly around it.`,
          again: [[mean(ages), d], [ages[n - 1], n - 1]],
        };
      },
    },
    {
      id: "outputs", goal: 3, std: ["F-BF.A.1a", "SEP Using Mathematics and Computational Thinking (9-12)"], level: 2, points: 3, minutes: 3, family: "exponential",
      make(r) {
        let a, J;
        do { a = r.pick([.1, .2, .25, .3, .4, .5]); J = a === .25 ? 16 * r.int(1, 5) : a === .5 ? 8 * r.int(1, 10) : 10 * r.int(1, 9); } while (a === .2 && J === 10);
        const out = []; let y = 0;
        for (let k = 0; k < 3; k++) { y = +(y + a * (J - y)).toFixed(6); out.push(y); }
        const A = short(a);
        return {
          ask: `An exponential filter has α = ${A}, and its output is 0. Now the reading jumps to ${J} and stays there. What are the next three outputs?`,
          table: [["Reading after the jump", "1", "2", "3"], ["Output", null, null, null]],
          blanks: out.map(v => ({ answer: v })),
          score: [[3, "One point for each output. A later one counts when it follows from the one before."]],
          why: `Each time the output moves ${A} of what is left to ${J}.`,
          work: out.map((v, k) => `$${short(k ? out[k - 1] : 0)} + ${A} \\times (${J} - ${short(k ? out[k - 1] : 0)}) = ${short(v)}$`),
          // What is still missing after k readings is the part 1 - a, k times.
          again: [1, 2, 3].map(k => J - J * (1 - a) ** k),
        };
      },
    },
    {
      id: "which-line", goal: 3, std: ["F-BF.A.1a"], level: 1, points: 1, minutes: 1, family: "exponential",
      make(r) {
        const [x, y] = r.pick([["x", "y"], ["reading", "output"], ["new", "out"]]), a = r.pick([.05, .1, .15, .2, .25, .3, .35, .4, .45]), b = +(1 - a).toFixed(2);
        // Each line, what it does with a reading and an output, and the mistake in it.
        const plus = r.chance(), lines = plus ? [
          [`${y} = ${y} + ${a} * (${x} - ${y})`, (x, y) => y + a * (x - y), null],
          [`${y} = ${x} + ${a} * (${x} - ${y})`, (x, y) => x + a * (x - y), "This starts at the new reading and goes past it."],
          [`${y} = ${y} + ${a} * (${y} - ${x})`, (x, y) => y + a * (y - x), "The difference is turned around, so the output runs away from the reading."],
          [`${y} = ${a} * (${x} - ${y})`, (x, y) => a * (x - y), "The old output is missing in front, so the filter forgets where it was."],
        ] : [
          [`${y} = ${a} * ${x} + ${b} * ${y}`, (x, y) => a * x + b * y, null],
          [`${y} = ${b} * ${x} + ${a} * ${y}`, (x, y) => b * x + a * y, `The two shares are swapped. This goes ${b} of the way.`],
          [`${y} = ${a} * ${x} + ${y}`, (x, y) => a * x + y, "The old output keeps its full weight, so the output grows without an end."],
          [`${y} = ${a} * ${x} - ${b} * ${y}`, (x, y) => a * x - b * y, "The old output is taken away. It has to be added."],
        ];
        return {
          ask: `An exponential filter goes ${short(a)} of the way from its old output to the new reading. ${x === "x" ? "Here `x` is the reading and `y` the output. " : ""}Which line does that?`,
          choices: lines.map(l => ({ code: l[0] })), right: 0, slips: lines.map(l => l[2]),
          why: `The way from the old output to the reading is \`${x} - ${y}\`. The new output is the old one plus ${short(a)} of that.${plus ? "" : ` Sorted, this is ${short(a)} of the reading and ${b} of the old output.`}`,
          // Try the lines: from 4 toward 10 the way is 6.
          again: lines.filter(l => Math.abs(l[1](10, 4) - (4 + 6 * a)) < 1e-9 && Math.abs(l[1](-5, 3) - (3 - 8 * a)) < 1e-9).map(l => l[0])[0],
        };
      },
    },
    {
      id: "old-values", goal: 3, std: ["3B-AP-11", "S1-XCS-XC-05"], level: 1, points: 1, minutes: 1,
      make(r) {
        const n = r.int(6, 60), a = r.pick([.05, .08, .1, .15, .2, .25, .3, .4]);
        const kept = { average: n, exponential: 1 };
        const say = (p, q) => `Average: ${p}. Exponential: ${q}.`, both = v => v === 1 ? "1 output" : `${v} readings`;
        return {
          ask: `A moving average takes the last ${n} readings. An exponential filter has α = ${short(a)}. How much does each of them have to keep in memory?`,
          choices: [say(both(n), both(1)), say(both(1), both(n)), say(both(n), both(n)), say(both(1), both(1))], right: 0,
          slips: [null, "The two were swapped.", "The exponential filter needs only its last output.", "The average has to know which reading is the oldest one, so it keeps them all."],
          why: `The average needs all of its ${n} readings, because the oldest one goes out next. The exponential filter goes on from its last output.`,
          again: say(both(kept.average), both(kept.exponential)),
        };
      },
    },
    {
      id: "endless-list", goal: 3, std: ["F-BF.A.1a", "3B-AP-11", "HS-ALG-PS-03"], level: 3, points: 3, minutes: 3,
      make(r) {
        const n = r.pick([4, 5, 6, 8, 10, 12, 15, 20]), d = r.pick([50, 100, 150, 200, 250, 300, 400, 500]), t = 2 * d + 1;
        // Run the program: the ages of what stands in the list after t readings.
        const store = []; for (let i = 0; i < t; i++) store.push(i);
        return {
          ask: `This program should average the last ${n} readings. What is wrong with it? How many readings late is its output after ${text(t)} readings? How do you repair it?`,
          code: "for each new reading x:\n    put x at the end of the list\n    y = sum of the list / length of the list",
          words: `Old readings never leave the list. After ${text(t)} readings the program averages all ${text(t)} of them, so its output is ${text(d)} readings late. It needs one more step: when the list has more than ${n} readings, take out the oldest one.`,
          lines: 5,
          score: [[1, "Says that old readings stay in the list, so all of them are averaged."], [1, `Says ${text(d)} readings.`], [1, `Gives the repair: take out the oldest reading when there are more than ${n}.`]],
          why: `The mean age of ${text(t)} readings is $\\frac{${t} - 1}{2} = ${text(d)}$ readings.`,
          again: [[mean(store.map(i => t - 1 - i)), d], [store.length, t]],
        };
      },
    },
    {
      id: "largest-n", goal: 4, std: ["CAC Criterion 3 (2)", "MP4"], level: 2, points: 2, minutes: 2,
      make(r) {
        const rate = r.pick(RATES), one = 1000 / rate, d = r.pick([3, 4, 6, 7, 8, 10, 12, 15]), limit = d * one;
        return {
          ask: `A page reads a stick ${rate} times a second. A moving average may be at most ${text(limit)} milliseconds late. How many readings can it take at most?`,
          number: 2 * d + 1,
          slips: [
            [d, `This is the delay in readings. The delay is about half of N, so N is larger.`],
            [2 * d, "One more fits. The newest reading is 0 readings old, so it adds nothing to the delay."],
            [d + 1, "The oldest reading may be older than the limit, because the mean age counts."],
          ],
          why: `${text(limit)} milliseconds are ${d} readings. The delay is $\\frac{N - 1}{2}$ readings.`,
          work: [`$${text(limit)} \\div ${text(one)} = ${d}$`, `$\\frac{N - 1}{2} \\leq ${d}$, so $N \\leq ${2 * d + 1}$`],
          again: Array.from({ length: 80 }, (_, i) => i + 1).filter(n => age({ n }) * one <= limit + 1e-9).pop(),
        };
      },
    },
    {
      id: "least-noise", goal: 4, std: ["CAC Criterion 3 (2)", "EAC Criterion 3 (6)", "1.5.d"], level: 3, points: 2, minutes: 3,
      make(r) {
        const one = 1000 / r.pick([100, 125, 250, 500]), D = r.pick([5, 6, 8, 10, 12]), limit = D * one;
        const N = [3, 5, 7, 9, 11, 13, 15, 17, 21, 25, 31, 41].map(n => ({ n })), A = [.5, .4, .25, .2, .125, .1, .08, .05].map(a => ({ a }));
        const d = s => s.n ? lateN(s.n) : lateA(s.a), left = s => s.n ? leftN(s.n) : leftA(s.a);
        const from = (l, lo, hi) => l.filter(s => d(s) > lo + 1e-9 && d(s) <= hi + 1e-9);
        // One setting just inside the limit, one or two over it, the others well inside and noisier.
        const first = r.chance() ? [N, A] : [A, N], [P, Q] = from(first[0], .6 * D, D).length ? first : [first[1], first[0]];
        const best = r.pick(from(P, .6 * D, D)), over = r.pick(from(Q, 1.1 * D, 2.6 * D)), low = from([...N, ...A], 0, .62 * d(best));
        const one1 = r.pick(low), two = r.pick(low.filter(s => Math.abs(d(s) - d(one1)) > .3)), all = [best, over, one1, two];
        const say = s => s.n ? `Moving average, N = ${s.n}` : `Exponential filter, α = ${short(s.a)}`;
        const ms = s => short(d(s) * one);
        return {
          ask: `A page reads a stick every ${text(one)} milliseconds. The output may be at most ${text(limit)} milliseconds late. Which of these settings keeps the limit with the least noise?`,
          choices: all.map(say), right: 0,
          slips: all.map((s, i) => !i ? null : i === 1 ? `This one is ${ms(s)} milliseconds late, more than the limit allows.` : `This one keeps the limit, but it leaves ${text(left(s), 2)} of the noise.`),
          why: "Among the settings that keep the limit, the latest one leaves the least noise.",
          work: all.map(s => `${say(s)}: ${ms(s)} ms, ${text(left(s), 2)} of the noise`),
          // The delay and the noise from the weights of the readings.
          again: say(all.filter(s => age(s) * one <= limit + 1e-6).sort((p, q) => rest(p) - rest(q))[0]),
        };
      },
    },
    {
      id: "choose-job", goal: 4, std: ["SEP Constructing Explanations and Designing Solutions (9-12)", "EAC Criterion 3 (6)", "1.5.d"], level: 3, points: 3, minutes: 3,
      make(r) {
        const one = 1000 / r.pick([100, 125, 200, 250]), n = [r.pick([3, 4, 5]), r.pick([9, 11, 13, 16]), r.pick([49, 64, 81, 100])];
        const rows = n.map((k, i) => ["ABC"[i], text(leftN(k), 2), `${text(lateN(k) * one, 0)} ms`]);
        const job = r.pick([
          ["the weight on a kitchen scale", 2, "the last digit would jump the whole time", "Nobody minds a short wait on a scale"],
          ["the temperature of a room", 2, "the heating would switch on and off for no reason", "A room warms up slowly, so a short delay does no harm"],
          ["the brake pedal of a car", 0, "the brakes would act too late", "The car has to brake at once, and a little trembling does no harm"],
          ["the throttle of an electric scooter", 0, "the motor would push too late and stop too late", "The rider feels a delay more than a little trembling"],
        ]), [thing, best, harm, reason] = job, pick = rows[best], other = rows[2 - best];
        return {
          ask: `A sensor reads ${thing}, and a filter calms the readings. Which of the three settings do you choose for this job? Defend it with its numbers.`,
          given: [["Setting", "Noise left", "Late by"], ...rows],
          words: `${pick[0]}. ${pick[1]} of the noise is left, and the output is ${pick[2]} late. ${reason}. With ${other[0]}, ${harm}.`,
          lines: 5,
          score: [[1, "Names a setting and both of its numbers."], [1, "Says what the noise does in this job."], [1, "Says what the delay does in this job."]],
          why: "Another setting counts too when both numbers and the job support it.",
          again: n.map((k, i) => [rows[i][1], text(rest({ n: k }), 2)]),
        };
      },
    },
  ],
};
