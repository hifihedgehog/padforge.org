// The questions of H18, Step on It.
//
// The exam puts them beside music and algebra, so every question says by itself what is
// counted and in which time. The numbers of students are made up and stay in the range that
// the lesson shows. The 433 young athletes and their average of 197 are real, and so is the
// old rule. `again` is the answer worked out a second time by another way: from the finished
// text, from the alt text of a figure, or one count after the other until a minute is full.
//
// A form takes one question of each family at most.

import { graph, dots } from "./lib.mjs";

const NAMES = ["Ana", "Ben", "Eva", "Kim", "Leo", "Mia", "Sam", "Tom"];
const nums = s => s.match(/\d+/g).map(Number);
/** What a count makes in a minute, one count after the other. */
const whole = (n, seconds) => { let all = 0; for (let t = 0; t < 60; t += seconds) all += n; return all; };
const gcd = (a, b) => b ? gcd(b, a % b) : a, part = (a, b) => `${a / gcd(a, b)}/${b / gcd(a, b)}`;
const big = s => s[0].toUpperCase() + s.slice(1);

/** Step speed along the bottom, pulse at the side, as on the student sheet. */
const AXES = { x: [0, 150], y: [40, 200], xstep: 30, ystep: 20, xname: "Steps a minute, 0 is at rest", yname: "Heartbeats a minute", size: [440, 290] };
const SAYS = "Steps a minute go along the bottom from 0 to 150, heartbeats a minute at the side from 40 to 200.";

/** Two speeds of the feet, and the part by which the second one is faster. */
const SPEEDS = [[60, 90, 1, 2], [100, 150, 1, 2], [80, 120, 1, 2], [90, 120, 1, 3], [120, 150, 1, 4], [90, 150, 2, 3], [60, 100, 2, 3], [100, 120, 1, 5]];

/** The scale from 0 to 10 in four steps. */
const LEVELS = ["At rest, 0", "Light, 1 to 4", "Moderate, 5 or 6", "Vigorous, 7 to 10"];
const BREATH = ["Somebody who moves is above 0.", "Light work leaves breath for singing.", "Moderate work leaves breath for talking and none for singing.", "Vigorous work leaves breath for only a few words."];

/** What changes how hard the steps are: 1 is more work, -1 less, 0 the same. */
const CHANGES = [["lift the knees higher", 1], ["take larger steps", 1], ["swing both arms", 1], ["go to a faster beat", 1], ["take smaller steps", -1], ["go to a slower beat", -1], ["take every second beat", -1], ["clap and rest the feet", -1],
  ["count the pulse twice", 0], ["begin with the other foot", 0], ["turn the sound down", 0], ["face the other way", 0]];

const TRUE = ["It can be light for one student and vigorous for another.", "The pulses at the end differ from student to student.", "Smaller steps make the work easier.", "Every heart beats before the first step too.", "The talk test shows how hard it is for you."];
const FALSE = [["Every student has the same pulse at the end.", "The beat is the same for all. The hearts are different."], ["The student with the lowest pulse has won.", "A pulse is a measurement and no score."], ["Each heart beats once for every step.", "A heart keeps its own time. It doesn't follow the feet."],
  ["The beat shows how hard the work is for you.", "The beat sets the speed. How hard it is, the talk test tells you."], ["Lifting the knees makes the work easier.", "Higher knees are more work."], ["A pulse that goes up is a bad sign.", "A body that moves needs more blood, so the heart beats faster."]];

export default {
  lesson: "H18",
  title: "Step on It",
  grades: [5, 8],
  goals: [
    "Count a pulse for 15 seconds and turn it into beats a minute.",
    "Draw a graph of pulse against step speed, and say what it shows.",
    "Find the speed that is moderate for you, with the talk test and a number from 0 to 10.",
    "Check the rule \"220 minus your age\" against numbers that somebody measured.",
  ],
  questions: [
    {
      id: "beats-a-minute", goal: 1, std: ["6.RP.A.3b", "2.5.12"], level: 1, points: 1, minutes: 1, family: "rate",
      make(r) {
        const s = r.pick([10, 15, 15, 20, 30]), k = 60 / s, n = r.int(Math.ceil(64 / k), Math.floor(168 / k)), ask = `${r.pick(NAMES)} counts ${n} heartbeats in ${s} seconds. How many beats a minute is that?`, [c, t] = nums(ask);
        return {
          ask, number: n * k,
          slips: [[n, `This is the count of ${s} seconds. A minute is longer.`], [n * s, `${s} seconds fit into a minute ${k} times, and not ${s} times.`], ...(k === 4 ? [[n * 2, "Times 2 makes half a minute."]] : [[n * 4, "Times 4 belongs to a count of 15 seconds."]])],
          why: `${s} seconds fit into a minute ${k} times. ${n} × ${k} = ${n * k}.`,
          again: whole(c, t),
        };
      },
    },
    {
      id: "beats-that-were-missed", goal: 1, std: ["6.RP.A.3b"], level: 2, points: 2, minutes: 2, family: "error",
      make(r) {
        const m = r.pick([1, 2, 3]), s = r.sample([6, 10, 15, 20, 30, 60], 3).sort((a, b) => a - b);
        return {
          ask: `Somebody counts a pulse and misses ${["", "one beat", "two beats", "three beats"][m]}. Then the count is turned into beats a minute. How many beats a minute is the result too low?`,
          table: [["The count takes", "Beats a minute too low"], ...s.map(t => [`${t} seconds`, null])],
          blanks: s.map(t => ({ answer: m * 60 / t })),
          score: [[1, "Two rows are correct."], [1, "The third row is correct too."]],
          why: `The mistake is multiplied with the count. ${s.map(t => t === 60 ? `60 seconds are the minute itself, so it stays ${m}` : `${t} seconds fit in ${60 / t} times, so it is ${m} × ${60 / t}`).join(". ")}.`,
          again: s.map(t => whole(m, t)),
        };
      },
    },
    {
      id: "counted-too-late", goal: 1, std: ["PE.6.C.2.9", "2.8.15"], level: 3, points: 2, minutes: 2.5, family: "say why",
      make(r) {
        const [a, b] = r.sample(NAMES, 2), n = r.int(34, 42), d = r.int(6, 12), ask = `${a} and ${b} step to a fast beat. At the end their hearts beat equally fast. When the beat stops, ${a} counts at once and gets ${n} beats in 15 seconds. ${b} talks for a minute first and then gets ${n - d} beats in 15 seconds. How far apart are their results in beats a minute? Why?`, q = nums(ask);
        return {
          ask,
          words: `${4 * n} and ${4 * (n - d)} are ${4 * d} beats a minute apart. A heart slows down when the steps stop, and ${b} counted too late.`,
          score: [[1, `The results are ${4 * d} beats a minute apart.`], [1, "Says that a heart slows down as soon as the steps stop, or that the second count came too late."]], lines: 3,
          why: "To know the pulse of the steps, count right after the last one.",
          again: [[whole(q[0], q[1]) - whole(q[2], q[3]), 4 * d]],
        };
      },
    },
    {
      id: "what-a-point-says", goal: 2, std: ["5.G.A.2"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [s, v] = r.pick([[30, [8, 9, 10, 11]], [60, [8, 9, 10, 11, 12]], [90, [11, 12, 13, 14]], [120, [10, 14, 15, 16, 17]]]), p = 10 * r.pick(v), q = r.pick(["A", "K", "P", "R"]);
        const g = graph({ ...AXES, points: [[s, p, q]], alt: `A graph of pulse against step speed. ${SAYS} Point ${q} stands over ${s} at the height of ${p}.` }), say = (s, p) => `At ${s} steps a minute the heart beats ${p} times a minute.`, [x, y] = nums(g.alt.split("stands over")[1]);
        return {
          ask: `The graph shows the pulse of one student. What does point ${q} say?`,
          figure: g,
          ...r.options(say(s, p), [
            [say(p, s), "The steps stand along the bottom, and the heartbeats stand at the side."],
            [`After ${s} minutes the heart beats ${p} times a minute.`, "The bottom shows steps a minute. It shows no time."],
            [`At rest the heart beats ${p} times a minute.`, `At rest means 0 steps, at the left edge. Point ${q} stands over ${s}.`],
            [`At ${s} steps the heart beats ${p} times more than at rest.`, "The side shows the whole pulse, and not how much it grew."],
          ]),
          why: `Straight down from ${q} stands ${s} steps a minute. Straight to the left stands ${p} beats a minute.`,
          again: say(x, y),
        };
      },
    },
    {
      id: "put-in-the-points", goal: 2, std: ["5.G.A.2"], level: 2, points: 3, minutes: 2.5,
      make(r) {
        // Every point lies where two lines cross, so that a finger on a phone finds it.
        const axes = { ...AXES, x: [0, 160], xstep: 40 }, a = 20 * r.int(3, 5), s = r.pick([40, 80]), b = a + 20 * r.int(1, 2), c = b + 20 * r.int(1, 2), ask = `At rest ${r.pick(NAMES)} has a pulse of ${a} beats a minute. At ${s} steps a minute it is ${b}, and at 120 steps a minute it is ${c}. Put three points into the graph: A for rest, B for ${s} steps, C for 120 steps.`, q = nums(ask);
        return {
          ask,
          draw: graph({ ...axes, alt: `An empty graph. ${SAYS.replace("150", "160")}` }),
          drawn: graph({ ...axes, points: [[0, a, "A"], [s, b, "B"], [120, c, "C"]], segments: [[0, a, s, b], [s, b, 120, c]] }),
          set: { points: [{ name: "A", at: [0, a] }, { name: "B", at: [s, b] }, { name: "C", at: [120, c] }], snap: 20 },
          score: [["A", 0, a], ["B", s, b], ["C", 120, c]].map(([n, x, y]) => [1, `${n} stands over ${x} at the height of ${y}.`]),
          why: "The steps stand along the bottom, and rest is 0 steps. The pulse stands at the side.",
          again: { A: [0, q[0]], B: [q[1], q[2]], C: [q[3], q[4]] },
        };
      },
    },
    {
      id: "by-what-part", goal: 2, std: ["7.RP.A.2a"], level: 2, points: 1, minutes: 1.5, family: "growth",
      make(r) {
        const SIMPLE = [[1, 2], [1, 3], [1, 4], [1, 5], [2, 5], [1, 6], [3, 4], [2, 3]];
        const [s1, s2, t, u] = r.pick(SPEEDS.filter(([, , t, u]) => t / u > .24)), [a, b] = r.pick([[1, 3], [1, 4], [1, 5], [2, 5], [1, 6]].filter(([a, b]) => a / b < t / u)), p = r.pick(Array.from({ length: 37 }, (_, i) => 84 + i).filter(v => v % b === 0 && v % 2 === 0)), d = p * a / b, q = p + d;
        const ask = `From ${s1} to ${s2} steps a minute the speed grows by ${t}/${u}. A pulse goes from ${p} to ${q} beats a minute. By what part of ${p} does it grow?`, [, , , , p2, q2] = nums(ask);
        const slip = (x, y) => part(x, y) === part(t, u) ? "This is how much the steps grow. The pulse grows by less." : part(x, y) === part(d, q) ? `${d} is this part of the new pulse. The question asks for a part of the old one.` : `${x}/${y} of ${p} is ${x / y > a / b ? "more" : "less"} than ${d}.`;
        const wrongs = [[t, u], [d, q].map(v => v / gcd(d, q)), ...SIMPLE].filter(([x, y]) => part(x, y) !== part(a, b)).map(([x, y]) => [part(x, y), slip(x, y)]);
        return {
          ask, ...r.options(part(a, b), wrongs),
          why: `${q} \u2212 ${p} = ${d}, and ${d} is ${part(a, b)} of ${p}.`,
          again: part(q2 - p2, p2),
        };
      },
    },
    {
      id: "pace-of-the-feet", goal: 2, std: ["7.RP.A.2a", "6.RP.A.3b"], level: 2, points: 2, minutes: 2, family: "growth",
      make(r) {
        const [s1, s2, a, b] = r.pick(SPEEDS), p = r.pick(Array.from({ length: 31 }, (_, i) => 90 + i).filter(v => v % b === 0 && v !== s1 && v !== s2)), x = p * a / b, ask = `At ${s1} steps a minute a heart beats ${p} times a minute. Then the feet go up to ${s2} steps a minute. How many times a minute would the heart beat if it kept pace with the feet?`, q = nums(ask);
        return {
          ask, number: p + x,
          slips: [[p + s2 - s1, `This adds ${s2 - s1} beats. To keep pace, the pulse has to grow by the same part as the steps.`], [x, "This is only the rise. Add it to the first pulse."], [s2, "This is the number of steps."]],
          why: `The feet do ${a}/${b} more. ${a}/${b} of ${p} is ${x}, and ${p} + ${x} = ${p + x}. A real heart beats less often, because it starts above 0.`,
          again: q[1] / q[0] * q[2],
        };
      },
    },
    {
      id: "twice-the-steps", goal: 2, std: ["7.RP.A.2a", "PE.6.C.2.9"], level: 3, points: 2, minutes: 2.5, family: "say why",
      make(r) {
        const s = r.pick([50, 60, 70, 75]), p = r.int(47, 57) * 2, q = p + 2 * r.int(14, 24), who = r.pick(NAMES), ask = `${who} says: "Twice as many steps make twice as many heartbeats." In a test a heart beats ${p} times a minute at ${s} steps a minute, and ${q} times at ${2 * s} steps. Is ${who} right? Say why.`, n = nums(ask);
        return {
          ask,
          words: `No. Twice ${p} is ${2 * p}, and the heart beats only ${q} times. It beats at rest too, so it starts high above 0 and has less far to climb.`,
          score: [[1, `Says no and uses the numbers, for example that twice ${p} is ${2 * p}.`], [1, "Says that a heart beats at rest too, so the pulse starts above 0."]], lines: 3,
          why: "The feet start at 0 steps a minute. A heart starts at its pulse at rest.",
          again: [[n[2] / n[0] < 2, true], [p + p, 2 * n[0]], [n[3] / n[1], 2]],
        };
      },
    },
    {
      id: "sing-or-talk", goal: 3, std: ["Grade 5, 4.9", "§116.17(b)(16)(A)"], level: 1, points: 1, minutes: 1, family: "talk",
      make(r) {
        const k = r.int(1, 3), does = r.pick(["steps to a beat", "climbs stairs", "jumps rope", "rides a bike", "dances", "walks up a hill"]);
        const sign = r.pick([[], ["sings a song at the same time", "has enough breath to sing along"], ["can talk in whole sentences, but has no breath to sing", "can tell a story, but has no breath to sing"], ["needs a new breath after three words", "gets out only two or three words at a time"]][k]);
        const ask = `${r.pick(NAMES)} ${does} and ${sign}. How hard is this work on a scale from 0 to 10?`;
        return {
          ask, choices: LEVELS, right: k, keepOrder: true, slips: LEVELS.map((_, i) => i === k ? null : BREATH[i]),
          why: BREATH[k], again: LEVELS[/three words/.test(ask) ? 3 : /no breath/.test(ask) ? 2 : 1],
        };
      },
    },
    {
      id: "sort-the-dots", goal: 3, std: ["6.SP.A.2", "§116.17(b)(16)(A)"], level: 2, points: 2, minutes: 1.5, family: "dots",
      make(r) {
        const n = [r.int(2, 6), r.int(4, 8), r.int(2, 6)], data = [[2, 3, 4], [5, 6], [7, 8, 9]].flatMap((v, i) => { const pile = v.map(() => 0); while (pile.reduce((a, b) => a + b, 0) < n[i]) { const j = r.int(0, v.length - 1); if (pile[j] < 5) pile[j]++; } return v.flatMap((q, j) => Array(pile[j]).fill(q)); });
        const over = [...new Set(data)].map(v => `${data.filter(q => q === v).length} over ${v}`).join(", "), g = dots({ data, step: 1, x: [0, 10], xstep: 1, size: 440, name: "How hard did it feel, from 0 to 10?", alt: `A dot plot of how hard it felt on a scale from 0 to 10. Dots: ${over}.` }), piles = [...g.alt.matchAll(/(\d+) over (\d+)/g)].map(m => [+m[2], +m[1]]), sum = (a, b) => piles.reduce((s, [v, c]) => v >= a && v <= b ? s + c : s, 0);
        return {
          ask: `A group of ${data.length} students steps to the same beat. Each dot is one student. For how many is the work light, moderate and vigorous?`,
          figure: g,
          table: [["How hard is it?", "Students"], ...LEVELS.slice(1).map(l => [l, null])],
          blanks: n.map(answer => ({ answer })),
          score: [[1, "Two numbers are right."], [1, "The third one is right too."]],
          why: `Count the dots over 1 to 4, over 5 and 6, and over 7 to 10. ${n.join(" + ")} = ${data.length}.`,
          again: [sum(1, 4), sum(5, 6), sum(7, 10)],
        };
      },
    },
    {
      id: "what-to-change", goal: 3, std: ["§116.27(b)(8)(B)"], level: 1, points: 1, minutes: 1, family: "change",
      make(r) {
        const h = r.pick([2, 3, 8, 9]), way = h < 5 ? 1 : -1, of = w => CHANGES.filter(c => c[1] === w), two = r.int(1, 2), right = r.pick(of(way)), wrongs = [...r.sample(of(-way), two), ...r.sample(of(0), 3 - two)], all = [right, ...wrongs];
        return {
          ask: `${r.pick(NAMES)} steps to a beat of ${r.pick([90, 100, 110, 120, 130])} a minute. On a scale from 0 to 10 it feels like ${h}. Which change can make the work moderate, a 5 or a 6?`,
          choices: all.map(c => big(c[0])), right: 0, slips: [null, ...wrongs.map(c => c[1] ? `This makes it even ${way > 0 ? "easier" : "harder"}.` : "This leaves the work as it is.")],
          why: `${h} is ${way > 0 ? "light, so it takes more work" : "vigorous, so it takes less work"}. ${big(right[0])}, and the work gets ${way > 0 ? "harder" : "easier"}.`,
          again: all.filter(c => (5.5 - h) * c[1] > 0).map(c => big(c[0])).join(" / "),
        };
      },
    },
    {
      id: "one-beat-for-all", goal: 3, std: ["§116.27(b)(8)(B)", "2.8.15"], level: 2, points: 2, minutes: 1.5, family: "one beat",
      make(r) {
        const k = r.pick([2, 3]), good = r.sample(TRUE, k), bad = r.sample(FALSE, 5 - k), choices = [...good, ...bad.map(b => b[0])];
        return {
          ask: `A class steps to one beat of ${r.pick([90, 100, 120, 130])} steps a minute. Which sentences are true? Choose all of them.`,
          choices, rights: good.map((_, i) => i), slips: [...good.map(() => null), ...bad.map(b => b[1])],
          why: "Everybody has the same beat and another heart. The talk test and the scale tell each student how hard it is.",
          again: choices.filter(c => /^(It can|The pulses|Smaller|Every heart|The talk)/.test(c)),
        };
      },
    },
    {
      id: "rule-and-average", goal: 4, std: ["3.8.4"], level: 2, points: 2, minutes: 2, family: "rule",
      make(r) {
        const a = r.int(10, 17), m = r.int(190, Math.min(201, 217 - a)), ask = `An old rule says: the highest pulse is 220 minus the age. A laboratory measures the highest pulse of ${r.pick([16, 18, 20, 24, 30])} students of age ${a}. The average is ${m} beats a minute. How many beats a minute is the rule too high?`, q = nums(ask);
        return {
          ask, number: 220 - a - m,
          slips: [[220 - a, "This is what the rule says. Take the average away from it."], [220 - m, "Take the age away from 220 first."], [m - a, "Take the age away from 220, and not from the average."]],
          why: `The rule says 220 \u2212 ${a} = ${220 - a}. ${220 - a} \u2212 ${m} = ${220 - a - m}.`,
          again: q[0] - q[2] - q[3],
        };
      },
    },
    {
      id: "two-ages", goal: 4, std: ["3.8.4"], level: 3, points: 3, minutes: 3.5, family: "rule",
      make(r) {
        const [a, b] = r.sample(NAMES, 2), [x, y] = r.pick([[11, 14], [11, 15], [12, 14], [12, 15], [12, 16], [13, 15], [13, 16]]), ask = `An old rule says: the highest pulse is 220 minus the age. In a study 433 young athletes reached 197 beats a minute on average, and their age made no difference. What does the rule say for ${a}, age ${x}, and for ${b}, age ${y}? Name two ways in which the study disagrees with the rule.`, q = nums(ask);
        return {
          ask,
          words: `The rule says ${220 - x} for ${a} and ${220 - y} for ${b}. Both are higher than 197. In the rule the pulse goes down with age, and in the study the age made no difference.`,
          score: [[1, `The rule says ${220 - x} and ${220 - y}.`], [1, "Says that the rule is higher than the 197 that was measured."], [1, "Says that the rule changes with age and that the measured pulse stayed the same."]], lines: 5,
          why: "A rule that is easy to work out can still be wrong. A measurement shows it.",
          again: [[q[0] - q[3], 220 - x], [q[0] - q[4], 220 - y], [q[0] - q[4] > q[2], true]],
        };
      },
    },
  ],
};
