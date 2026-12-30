// The questions of B05, From Volts to Numbers.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { round } from "./lib.mjs";

const MATH = "SEP Using Mathematics and Computational Thinking (9-12)", OHM = "§112.45(c)(6)(E)", CODE = "§127.696(d)(10)(C)";
const dec = v => String(+v.toFixed(4)), listed = a => a.slice(0, -1).join(", ") + " and " + a.at(-1);
const clip = v => Math.max(-1, Math.min(1, v));

// A made-up stick: its counts at the left end, at rest and at the right end.
const stick = r => { let s; do { s = [r.int(60, 240), r.int(430, 590), r.int(790, 990)]; } while (Math.abs(s[2] + s[0] - 2 * s[1]) < 30); return s; };
const program = (away, up, down) => `def position(count):\n    if count >= ${away}:\n        return (count - ${away}) / ${up}\n    return (count - ${away}) / ${down}`;
// True when a value would be rounded from exactly halfway.
const half = (v, d) => { const k = Math.abs(v) * 10 ** d * 10; return Math.abs(k - Math.round(k)) < 1e-6 && Math.round(k) % 10 === 5; };

export default {
  lesson: "B05",
  title: "From Volts to Numbers",
  grades: [9, 12],
  goals: [
    "Work out the voltage of a divider, and check it with a measurement.",
    "Say how a chip turns a voltage into a number with ten questions.",
    "Write the function that turns a count into a position, from three measured points.",
    "Find the fault in a stick’s program from what the player does.",
  ],
  questions: [
    {
      id: "share-of-the-volts", goal: 1, std: [OHM, "PH.8", "Physics 2 11.5.C"], level: 1, points: 1, minutes: 1,
      make(r) {
        const whole = r.pick([2000, 5000, 10000, 20000, 50000]), volts = r.pick([3.3, 5, 6, 9, 12]), k = r.pick([1, 2, 3, 4, 6, 7, 8, 9]), left = whole * k / 10, v = +(volts * k / 10).toFixed(4);
        return {
          ask: `A track has ${r.n(whole)} ohms from end to end and ${dec(volts)} volts across it. ${r.n(left)} ohms lie between the contact and ground. How many volts does the contact give?`,
          number: v, unit: "volts",
          slips: [[+(volts - v).toFixed(4), "This is what the other part of the track gets."]],
          why: "The part next to ground gets the same share of the volts as it has of the ohms.",
          work: [`$${dec(volts)} \\times ${r.n(left)} \\div ${r.n(whole)} = ${dec(v)}$ volts`],
          again: +(volts / whole * left).toFixed(4),
        };
      },
    },
    {
      id: "ohms-from-the-volts", goal: 1, std: [OHM, "PH.8", "Physics 2 11.5.C"], level: 2, points: 2, minutes: 2,
      make(r) {
        const whole = r.pick([2000, 5000, 10000, 20000, 50000]), volts = r.pick([3.3, 5, 6, 9, 12]); let k; do k = 5 * r.int(1, 19); while (k === 50);
        const left = whole * k / 100, v = +(volts * k / 100).toFixed(4);
        return {
          ask: `A track has ${r.n(whole)} ohms from end to end and ${dec(volts)} volts across it. The contact gives ${dec(v)} volts. How many ohms lie between the contact and ground?`,
          number: left, unit: "ohms",
          slips: [[whole - left, "This is the other part of the track."], [k / 100, "This is only the share. Multiply it by the ohms of the whole track.", ""]],
          why: "The contact’s share of the volts is also its share of the ohms.",
          work: [`$${dec(v)} \\div ${dec(volts)} = ${dec(k / 100)}$`, `$${dec(k / 100)} \\times ${r.n(whole)} = ${r.n(left)}$ ohms`],
          score: [[1, "Finds the share of the volts"], [1, "Takes the same share of the ohms"]],
          again: Math.round(v * whole / volts),
        };
      },
    },
    {
      id: "two-tracks", goal: 1, std: [OHM, "PH.8"], level: 3, points: 2, minutes: 2,
      make(r) {
        const W = [2000, 5000, 10000, 20000], right = r.int(0, 2); let a, b, k, m;
        do { a = r.pick(W); b = r.pick(W); k = 5 * r.int(2, 18); m = right === 2 ? k : 5 * r.int(2, 18); } while (a === b || (right === 0 && !(k >= m + 10 && a * k < b * m)) || (right === 1 && !(m >= k + 10 && b * m < a * k)));
        const A = a * k / 100, B = b * m / 100, more = A > B ? "A" : "B";
        return {
          ask: `Two tracks have 3.3 volts across them. Track A has ${r.n(a)} ohms, and ${r.n(A)} of them lie between its contact and ground. Track B has ${r.n(b)} ohms, and ${r.n(B)} of them lie there. Which contact gives more volts?`,
          choices: ["The contact of track A", "The contact of track B", "Both give the same", "That depends on the current"], right, keepOrder: true,
          slips: [0, 1, 2, 3].map(i => i === right ? null : i === 3 ? "The current is the same in both parts of a track, and it cancels out." : i === 2 ? "Work out both shares. They are different." : ["A", "B"][i] === more ? "It has more ohms there, but that alone doesn’t count. Compare the shares." : "Compare what share of its own track each contact has."),
          why: `${r.n(A)} of ${r.n(a)} ohms is ${k} percent, and ${r.n(B)} of ${r.n(b)} is ${m} percent. ${right === 2 ? "The same share gives the same volts." : "The larger share gives more volts."}`,
          again: ["The contact of track A", "The contact of track B", "Both give the same"][A * b > B * a ? 0 : A * b < B * a ? 1 : 2],
        };
      },
    },
    {
      id: "current", goal: 1, std: [OHM], level: 1, points: 1, minutes: 1,
      make(r) {
        let whole, volts, mA; do { whole = r.pick([1000, 2000, 4000, 5000, 8000, 10000, 20000, 25000, 40000, 50000]); volts = r.pick([3, 3.3, 5, 6, 9, 12]); mA = volts / whole * 1000; } while (half(mA, 2));
        return {
          ask: `A track has ${r.n(whole)} ohms from end to end and ${dec(volts)} volts across it. How much current flows through it, in milliamperes? Round to two decimals.`,
          number: mA, round: 2, unit: "milliamperes",
          slips: [[whole / volts, "This divides the ohms by the volts."]],
          why: "The current is the voltage divided by the ohms. That gives amperes, and one ampere has 1,000 milliamperes.",
          work: [`$${dec(volts)} \\div ${r.n(whole)} \\times 1,000 = ${r.n(mA, 2)}$ milliamperes`],
          again: 1000 / (whole / volts),
        };
      },
    },
    {
      id: "what-it-counts", goal: 2, std: ["HS.PS4.A", MATH], level: 2, points: 2, minutes: 2,
      make(r) {
        let volts, steps, v, x; do { volts = r.pick([3.3, 5]); steps = r.pick([256, 512, 1024, 4096]); v = r.int(20, volts * 100 - 20) / 100; x = v / volts * steps; } while (x % 1 < .2 || x % 1 > .8);
        const n = Math.floor(x), ten = Math.round(v / volts * 1000);
        return {
          ask: `A chip cuts ${dec(volts)} volts into ${r.n(steps)} equal steps. The contact gives ${v.toFixed(2)} volts. What does the chip count? It counts only steps that are full.`,
          number: n,
          slips: [[n + 1, "The last step isn’t full yet."], ...(steps === 1024 && ten !== n && ten !== n + 1 ? [[ten, "This is for 1,000 steps. The chip has 1,024."]] : [])],
          why: "The count is the share of the volts, taken from all steps, without the part behind the point.",
          work: [`$${v.toFixed(2)} \\div ${dec(volts)} \\times ${r.n(steps)} = ${r.n(x, 1)}$`],
          score: [[1, "Finds the share of the volts and takes it from all steps"], [1, "Leaves out the step that isn’t full"]],
          again: Array.from({ length: steps }, (_, i) => i + 1).filter(i => i * volts / steps <= v).length,
        };
      },
    },
    {
      id: "add-the-ones", goal: 2, std: ["CSP DAT-1.A"], level: 1, points: 1, minutes: 1,
      make(r) {
        let n, b; do { n = r.int(5, 62); b = [32, 16, 8, 4, 2, 1].map(w => n & w ? 1 : 0); } while (b.filter(Boolean).length < 2 || b.join() === [...b].reverse().join());
        const back = [...b].reverse().reduce((sum, x) => 2 * sum + x, 0), ones = b.filter(Boolean).length;
        return {
          ask: `A small chip asks six questions about a voltage. A yes is worth 32, 16, 8, 4, 2 and 1, in this order. Its answers are ${listed(b.map(String))}, and 1 means yes. What does it count?`,
          number: n,
          slips: [[back, "This starts with the last answer. The first one is worth the most."], ...(ones !== n && ones !== back ? [[ones, "This is how many yeses there are. Each one has its own worth."]] : [])],
          why: `Add up what every 1 is worth: ${[32, 16, 8, 4, 2, 1].filter((_, i) => b[i]).join(" + ")}.`,
          again: b.reduce((sum, x) => 2 * sum + x, 0),
        };
      },
    },
    {
      id: "the-first-three", goal: 2, std: ["CSP DAT-1.A", "HS.PS4.A", "3B-CS-02"], level: 2, points: 3, minutes: 3,
      make(r) {
        const S = r.pick([32, 48, 64]); let v; do v = r.int(1, S - 1); while (v % (S / 8) === 0);           // in tenths of a volt
        const asked = [], got = []; let base = 0; for (let w = S / 2; w >= S / 8; w /= 2) { const t = base + w, yes = v >= t; asked.push(t / 10); got.push(yes ? 1 : 0); if (yes) base = t; }
        const eighth = Math.floor(v * 8 / S), bit = [eighth >> 2 & 1, eighth >> 1 & 1, eighth & 1];
        return {
          ask: `A chip measures from 0 to ${dec(S / 10)} volts. The contact gives ${dec(v / 10)} volts. The table shows the first three questions of the chip. Fill in the voltages it asks about, and its answers. Write 1 for yes and 0 for no.`,
          table: [["Question", "Is it this many volts or more?", "Answer"], ["1", dec(asked[0]), null], ["2", null, null], ["3", null, null]], blanks: [got[0], asked[1], got[1], asked[2], got[2]],
          why: "Each question cuts what is left in half. After a 1 the upper half is left, after a 0 the lower one.",
          score: [[1, "Has the first answer and the second voltage right"], [1, "Has the second answer and the third voltage right"], [1, "Has the third answer right"]],
          again: [bit[0], S / 10 * (bit[0] / 2 + 1 / 4), bit[1], S / 10 * (bit[0] / 2 + bit[1] / 4 + 1 / 8), bit[2]].map(x => +x.toFixed(4)),
        };
      },
    },
    {
      id: "more-questions", goal: 2, std: ["CSP DAT-1.A", "HS.PS4.A"], level: 3, points: 1, minutes: 1,
      make(r) {
        const a = r.int(6, 14), d = r.int(2, 6), b = a + d;
        return {
          ask: `One chip asks ${a} questions about a voltage. Another one asks ${b}. How many times as many steps does the second chip have?`,
          number: 2 ** d,
          slips: [...(2 * d !== 2 ** d ? [[2 * d, `Each question doubles the steps. Double ${d} times.`]] : []), [d, "These are the extra questions. Each one doubles the steps."]],
          why: `Each question doubles the steps, and there are ${d} more of them.`,
          work: [`$${Array(d).fill(2).join(" \\times ")} = ${2 ** d}$`],
          again: 2 ** b / 2 ** a,
        };
      },
    },
    {
      id: "run-the-function", goal: 3, std: [CODE, "F-BF.A.1a"], level: 2, points: 2, minutes: 2,
      make(r) {
        let s, up, down, c, v, wrong; do { s = stick(r); up = s[2] - s[1]; down = s[1] - s[0]; c = r.int(s[0] + 15, s[2] - 15); v = (c - s[1]) / (c >= s[1] ? up : down); wrong = (c - s[1]) / (c >= s[1] ? down : up); } while (Math.abs(c - s[1]) < 60 || half(v, 2) || round(v, 2) === round(wrong, 2));
        return {
          ask: `What does this function give for the count ${c}? Round to two decimals.`,
          code: program(s[1], up, down), number: v, round: 2,
          slips: [[wrong, c >= s[1] ? `${c} is ${s[1]} or more, so the first division holds.` : `${c} is less than ${s[1]}, so the last line holds.`], [-v, "Take the rest away from the count. Then the sign comes out right."]],
          why: `${c} is ${c >= s[1] ? "to the right" : "to the left"} of the rest, so the position is ${c >= s[1] ? "above" : "below"} 0.`,
          work: [`$${c} - ${s[1]} = ${r.n(c - s[1])}$`, `$${r.n(c - s[1])} \\div ${c >= s[1] ? up : down} = ${r.n(v, 2)}$`],
          score: [[1, "Takes the right one of the two divisions"], [1, "Works it out with the right sign"]],
          again: c >= s[1] ? 1 - (s[2] - c) / up : -1 + (c - s[0]) / down,
        };
      },
    },
    {
      id: "fill-the-function", goal: 3, std: ["F-BF.A.1a", CODE, MATH], level: 2, points: 3, minutes: 3,
      make(r) {
        const [a, b, c] = stick(r);
        return {
          ask: `A stick counts ${a} at its left end, ${b} at rest and ${c} at its right end. The function should give −1, 0 and 1 there. Which numbers belong in place of A, B and C?`,
          code: program("A", "B", "C"), table: [["Letter", "Number"], ["A", null], ["B", null], ["C", null]], blanks: [b, c - b, b - a],
          why: "Taking the rest away gives 0 at rest. Dividing by the way to an end gives 1 there.",
          work: [`$${c} - ${b} = ${c - b}$ and $${b} - ${a} = ${b - a}$`],
          score: [[1, "Takes the rest away"], [1, "Divides by the way to the right end"], [1, "Divides by the way to the left end"]],
          again: [a + (b - a), (c - a) - (b - a), (c - a) - (c - b)],
        };
      },
    },
    {
      id: "slope-and-intercept", goal: 3, std: ["F-LE.A.2"], level: 2, points: 2, minutes: 2,
      make(r) {
        let D, b; do { D = r.pick([200, 250, 400, 500]); b = 10 * r.int(42, 60); } while (b + D > 1020);
        const c = b + D;
        return {
          ask: `The right side of a stick’s program is one straight line. It gives 0 at the count ${b} and 1 at the count ${r.n(c)}. Fill in its slope and its intercept.`,
          table: [["Number of the line", "Value"], ["Slope", null], ["Intercept", null]], blanks: [{ answer: 1 / D, accept: [`1/${D}`] }, +(-b / D).toFixed(4)],
          why: `The line climbs 1 while the count goes up by ${D}. At the count 0 it lies ${b} counts to the left of the rest.`,
          work: [`$1 \\div ${D} = ${dec(1 / D)}$`, `$0 - ${b} \\times ${dec(1 / D)} = ${r.n(-b / D, 3)}$`],
          score: [[1, "Has the slope"], [1, "Has the intercept with its minus sign"]],
          again: [1 / (c - b), +(1 - c / D).toFixed(4)],
        };
      },
    },
    {
      id: "one-line-enough", goal: 3, std: ["F-LE.A.2", MATH], level: 3, points: 2, minutes: 2,
      make(r) {
        let a, c; do { a = r.int(60, 240); c = r.int(790, 990); } while ((a + c) % 2 || Math.abs(a + c - 1024) < 12);
        const m = (a + c) / 2;
        return {
          ask: `A stick counts ${a} at its left end and ${c} at its right end. One straight line gives −1 at the left end and 1 at the right end. At which count would the stick have to rest, so that this line gives 0 there?`,
          number: m,
          slips: [[(c - a) / 2, "This is half the way from end to end. Start at the left end and add it."], [512, "This is the middle of all counts. The stick uses only some of them."]],
          why: "A straight line has its 0 halfway between −1 and 1. That is the count halfway between the two ends.",
          work: [`$(${a} + ${c}) \\div 2 = ${m}$`],
          score: [[1, "Sees that 0 lies halfway between the ends"], [1, "Finds the count halfway"]],
          again: a + (0 + 1) * (c - a) / 2,
        };
      },
    },
    {
      id: "which-number", goal: 4, std: [CODE, MATH], level: 3, points: 2, minutes: 2,
      make(r) {
        const [a, b, c] = stick(r), up = c - b, down = b - a, by = r.int(60, 100), kind = r.int(0, 5);
        const F = ["The number that is taken away is too small", "The number that is taken away is too large", "The divisor for the right side is too large", "The divisor for the right side is too small", "The divisor for the left side is too large", "The divisor for the left side is too small"];
        const rule = [[b - by, up, down], [b + by, up, down], [b, up + by, down], [b, up - by, down], [b, up, down + by], [b, up, down - by]][kind], p = x => clip((x - rule[0]) / (x >= rule[0] ? rule[1] : rule[2]));
        const at = [b, b + up / 2, c, b - down / 2, a].map(p), all = [kind, ...r.sample([0, 1, 2, 3, 4, 5].filter(i => i !== kind), 3)];
        const seen = Math.abs(at[0]) > .005 ? (at[0] > 0 ? 0 : 1) : at[2] < .995 ? 2 : at[1] > .505 ? 3 : at[4] > -.995 ? 4 : 5;
        const without = ["The player would run to the right while nobody touches the stick.", "The player would run to the left while nobody touches the stick.", "The right end would give less than 1.", "Halfway to the right it would give more than 0.50.", "The left end would stay above −1.", "Halfway to the left it would already be below −0.50."];
        return {
          ask: "Somebody changed one number in the program of a stick. The stick’s own numbers stayed the same. The table shows what the program gives now. Which number was changed?",
          given: [["The stick is", "The program gives"], ["at rest", r.n(at[0], 2)], ["halfway to the right", r.n(at[1], 2)], ["at its right end", r.n(at[2], 2)], ["halfway to the left", r.n(at[3], 2)], ["at its left end", r.n(at[4], 2)]],
          choices: all.map(i => F[i]), right: 0,
          slips: all.map((i, k) => k ? (kind < 2 && i > 1 ? "Look at the rest before the ends. It should give 0." : without[i]) : null),
          why: ["At rest it should give 0. It gives more, so too little is taken away.", "At rest it should give 0. It gives less, so too much is taken away.", "The rest is right, and the right end stays below 1. The program divides by too much there.", "The rest is right, and halfway to the right it already gives more than 0.50. The program divides by too little.", "The rest is right, and the left end stays above −1. The program divides by too much there.", "The rest is right, and halfway to the left it is already below −0.50. The program divides by too little."][kind],
          again: F[seen],
        };
      },
    },
    {
      id: "nobody-touches-it", goal: 4, std: ["F-BF.A.1a", CODE], level: 3, points: 3, minutes: 4,
      make(r) {
        let s; do s = stick(r); while (half(s[1] / 1023, 2) || half(s[0] / 1023, 2));
        const [a, b, c] = s;
        return {
          ask: `A stick counts ${a} at its left end, ${b} at rest and ${c} at its right end. Its program says \`return count / 1023\`. What does the player do while nobody touches the stick? Can the player run to the left? What does the program have to do with a count?`,
          words: `At rest the program gives ${r.n(b / 1023, 2)}, so the player runs to the right at about half speed. Even at the left end it gives ${r.n(a / 1023, 2)}, so the player can never run to the left. The program has to take ${b} away. Then it divides by ${c - b} on the right and by ${b - a} on the left.`,
          score: [[1, `Says that the player runs to the right, at about ${r.n(b / 1023, 2)} of full speed`], [1, "Says that the position never falls below 0, so the player can’t run to the left"], [1, "Takes the count at rest away and divides by the way to each end"]],
          why: "A count is never below 0. The minus sign comes from taking the rest away.",
          again: [[(c - b) + (b - a), c - a], [a / 1023 > 0, true]],
        };
      },
    },
  ],
};
