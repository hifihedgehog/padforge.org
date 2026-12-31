/* Questions for E17, None Out of Seventeen. How often luck alone makes a table, what that share says, link or cause, and headlines that stay true. All tests in them are made up. */

import { round, text, dots } from "./lib.mjs";
import { Pen, figure } from "./B-figures.mjs";

/* Luck deals n of N things, K of them marked, and nothing goes back during a deal. */
const ways = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = c * (n - k + i) / i; return c; };
const chance = (N, K, n, k) => k > K || n - k > N - K ? 0 : ways(K, k) * ways(N - K, n - k) / ways(N, n);
const sum = a => a.reduce((s, v) => s + v, 0);
/* So many deals, counted: how many of them have 0 marked things, how many 1, and so on. */
function deals(r, N, K, n, times = 1000) {
  const out = Array(n + 1).fill(0);
  for (let t = 0; t < times; t++) { let left = K; for (let i = 0; i < n; i++) if (r() * (N - i) < left) left--; out[K - left]++; }
  return out;
}
/* Numbers for a test in which luck deals none about as often as wanted, from lo to hi. */
function test(r, lo, hi, [n0, n1] = [10, 20]) {
  for (;;) {
    const N = r.int(45, 98), K = r.int(Math.ceil(.12 * N), Math.floor(.34 * N)), n = r.int(n0, n1), p = chance(N, K, n, 0);
    if (n !== K && 2 * n < N && p >= lo && p <= hi) return { N, K, n, p };
  }
}
const pct = v => text(v, Number.isInteger(round(v, 6)) ? 0 : 1);
const TENTS = [["March 3", "April 2"], ["May 4", "June 1"], ["August 6", "September 3"], ["October 8", "November 5"]], MICE = [["January 9", "February 6"], ["April 13", "May 11"], ["June 15", "July 13"], ["September 14", "October 12"]];
/* Bars over the numbers 0, 1, 2, … with the count on top of each. */
function bars(counts, name) {
  const w = 440, h = 206, base = h - 58, high = Math.max(...counts), wide = (w - 40) / counts.length;
  return figure(`Bars of 1,000 deals. ${name}: ${counts.map((c, i) => `${i} in ${c} ${c === 1 ? "deal" : "deals"}`).join(", ")}.`, () => {
    const f = new Pen(w, h);
    counts.forEach((c, i) => {
      const x = 20 + i * wide, y = base - (base - 26) * c / high;
      if (c) f.rect(x + 4, y, wide - 8, base - y, "cold", null, 0, 0);
      f.text(x + wide / 2, y - 12, c, { bold: true }); f.text(x + wide / 2, base + 16, i, { c: "soft" });
    });
    f.line([[14, base], [w - 14, base]], "rule", 1.8); f.text(w / 2, base + 42, name);
    return f;
  });
}

export default {
  lesson: "E17",
  title: "None Out of Seventeen",
  grades: [9, 12],
  goals: [
    "Deal 17 of 93 controllers by luck, by hand and in the lab, and describe the counts.",
    "Say how often luck alone makes a table like the real one, and what that share does and doesn't mean.",
    "Explain why the table shows a link between sensor and stick, and no cause.",
    "Judge a headline again when the data grow, and write one that stays true.",
  ],
  questions: [
    {
      id: "set-up-the-deal", goal: 1, std: ["S-IC.A.2", "MP4", "MA.912.DP.5.5", "3B-DA-07"], level: 2, points: 3, minutes: 3,
      make(r) {
        const { N, K, n } = test(r, .005, .08), j = r.int(0, 1);
        return {
          ask: `A test had ${N} water bottles, and ${K} of them leaked. A steel cap was on ${n} of the ${N}, and ${j || "none"} of these leaked. You want to see with beans how often luck alone does that. Fill in the plan.`,
          table: [["One deal", "Beans"], ["In the cup at the start", null], ["Marked, for the bottles that leaked", null], ["Taken out without looking", null]], blanks: [N, K, n],
          score: [[1, `${N}, one bean for each bottle.`], [1, `${K}, for all that leaked, with either cap.`], [1, `${n}, as many as there are steel caps.`]],
          why: "The cup holds all bottles, and the marks say which ones leaked. No bean shows its cap, so luck alone decides which ones come out.",
          again: [(N - K) + K, j + (K - j), N - (N - n)],
        };
      },
    },
    {
      id: "how-many-to-expect", goal: 1, std: ["Statistics 3.15.A", "S-ID.B.5", "PS.DS.4", "MP2"], level: 2, points: 2, minutes: 2,
      make(r) {
        let t; do t = test(r, .004, .09); while (Math.abs(t.n * t.K / t.N * 10 % 1 - .5) < .02);
        const { N, K, n } = t, v = n * K / N;
        return {
          ask: `Of ${N} chargers in a test, ${K} got too hot. The old plug is on ${n} of the ${N}. If the plug made no difference, how many of these ${n} would you expect to get too hot? Round to one decimal place.`,
          number: v, round: 1,
          slips: [[100 * K / N, `This is the share of all chargers in percent. Take that share of the ${n}.`], [n * K / (N - n), `The ${n} belong to the ${N}. Divide by all ${N}.`], [K - v, "This is the count to expect among the other chargers."]],
          why: `Of all chargers, ${K} of ${N} got too hot. Without a difference, the ${n} would have about the same share.`,
          work: [`$\\frac{${K}}{${N}} \\times ${n} \\approx ${text(v, 1)}$`],
          again: n / (N / K),
        };
      },
    },
    {
      id: "describe-the-deals", goal: 1, std: ["Statistics 2.12.A", "PS.P.2", "§111.47(c)(5)(C)", "AP Statistics 15.0"], level: 2, points: 3, minutes: 3,
      make(r) {
        const { N, K, n } = test(r, .003, .015, [13, 20]), all = deals(r, N, K, n), top = all.findLastIndex(c => c > 0), c = all.slice(0, top + 1);
        let mid = 0; for (let s = c[0]; s < 500; s += c[++mid]);                       // the 500th deal, in order of size
        let best = null;                                                              // the narrowest range with 85 of 100 deals
        for (let lo = 0; lo <= top; lo++) for (let hi = lo; hi <= top; hi++) { const s = sum(c.slice(lo, hi + 1)); if (s >= 850 && (!best || hi - lo < best[1] - best[0] || hi - lo === best[1] - best[0] && s > best[2])) best = [lo, hi, s]; }
        const [lo, hi, s] = best, far = c.findIndex((v, i) => i > hi && v < 25), late = far < 0 ? 0 : sum(c.slice(far));
        const list = c.flatMap((v, i) => Array(v).fill(i));
        return {
          ask: `Of ${N} flashlights in a test, ${K} went out. Luck deals ${n} of the ${N}, 1,000 times. The bars show how many in a deal are among those that went out. Say where the middle is, where most deals lie, and what hardly ever comes up.`,
          figure: bars(c, "Flashlights that went out, in one deal"),
          lines: 3, words: `The middle is about ${mid}. From ${lo} to ${hi} lie ${s} of the 1,000 deals, so ${text(s / 10, 0)} percent. Hardly any deal has 0, only ${c[0]} of 1,000.${late ? ` Only ${late} have ${far} or more.` : ""}`,
          score: [[1, `A middle of about ${mid}.`], [1, `A range that holds most deals, such as ${lo} to ${hi}.`], [1, `A rare count is named: 0${late ? `, or ${far} and more` : ""}.`]],
          why: "The middle, the range of most deals and the rare counts describe what luck does.",
          again: [[mid, list[499]], [s, list.filter(v => v >= lo && v <= hi).length], [c[0], 1000 - list.filter(v => v > 0).length]],
        };
      },
    },
    {
      id: "count-the-dots", goal: 2, std: ["Statistics 2.3.A", "S-IC.A.2", "AII-S.IC.2", "S-IC.2"], level: 2, points: 2, minutes: 2,
      make(r) {
        let t, c, j, low;
        do { t = test(r, .02, .1, [9, 15]); c = deals(r, t.N, t.K, t.n, 40); j = r.int(1, 2); low = sum(c.slice(0, j + 1)); } while (low < 4 || low > 17 || low === c[j] || c[j] === 0 || c.findLastIndex(v => v > 0) > 8);
        const top = c.findLastIndex(v => v > 0), data = r.shuffle(c.flatMap((v, i) => Array(v).fill(i))), right = 100 * low / 40;
        return {
          ask: `Of ${t.n} speakers with a cable, ${j} crackled in a test. Each dot is one of 40 deals of ${t.n} by luck. In what percent of the deals do as few crackle as in the test, or fewer?`,
          figure: dots({ data, step: 1, name: "Speakers that crackled, in one deal", x: [0, Math.max(6, top)], xstep: 1, size: 330 }),
          number: right, unit: "percent",
          slips: [[100 * c[j] / 40, `Only the dots at ${j} were counted. A deal with fewer goes farther, so it counts too.`], [100 * (low - c[j]) / 40, `The dots at ${j} count too. They go as far as the test.`], ...(low === right ? [] : [[low, "This is the number of dots. Divide it by 40."]]), [100 - right, "These are the deals with more."]],
          why: `${low} of the 40 dots lie at ${j} or lower.`,
          work: [`$\\frac{${low}}{40} = ${text(right / 100, 3).replace(/0+$/, "")}$, which is ${pct(right)} percent`],
          again: 100 * data.filter(v => v <= j).length / data.length,
        };
      },
    },
    {
      id: "what-the-share-says", goal: 2, std: ["Statistics 3.13.B", "§111.47(c)(6)(H)", "HS-DAT-DI-26", "SEP Analyzing and Interpreting Data (9-12)"], level: 2, points: 1, minutes: 1, family: "share",
      make(r) {
        const rare = r.pick([true, false]);
        let t, c; do { t = rare ? test(r, .004, .016, [14, 22]) : test(r, .17, .4, [4, 8]); c = deals(r, t.N, t.K, t.n)[0]; } while (rare ? c < 3 || c > 20 : c < 150 || c > 420);
        const RARE = "Luck makes such a table rarely, so luck is a poor explanation.", OFTEN = "Luck makes such a table often, so luck is a good explanation.", p = pct(c / 10);
        return {
          ask: `In a test, none of ${t.n} watches with a round case leaked, and ${t.K} of the ${t.N - t.n} others did. Luck alone deals none in ${c} of 1,000 deals. What does that say?`,
          choices: [rare ? RARE : OFTEN, rare ? OFTEN : RARE, `The chance that the case makes no difference is ${p} percent.`, rare ? "A round case is the reason why a watch does not leak." : "The test proves that the case makes no difference at all."], right: 0,
          slips: [null, rare ? `${c} of 1,000 is ${p} percent. That is rare.` : `${c} of 1,000 is ${p} percent. That is often.`, "In every one of the deals the case made no difference. So the share can't say how likely that is.",
            rare ? "Something else may go with the round case. Nobody let chance decide." : "A real difference can hide in a small test. Luck as a good explanation is no proof."],
          why: `The share says how often luck alone goes as far as the test. Here that is ${p} percent of the deals.`,
          again: chance(t.N, t.K, t.n, 0) < .05 ? RARE : OFTEN,
        };
      },
    },
    {
      id: "the-friend", goal: 2, std: ["MP3", "Statistics 3.13.B", "AII-S.IC.6b", "S1-DSC-MI-07"], level: 3, points: 3, minutes: 3, family: "share",
      make(r) {
        let t, c; do { t = test(r, .003, .02, [13, 22]); c = deals(r, t.N, t.K, t.n)[0]; } while (c < 3 || c > 24 || c === 10 || c === 20);
        const p = text(c / 10, 1);
        return {
          ask: `None of ${t.n} headsets with a cable broke in a test. Luck deals none in ${c} of 1,000 deals. A friend says: "So the chance that the cable makes no difference is ${p} percent." What is ${p} percent a share of, and what is wrong with the friend's sentence?`,
          lines: 4, words: `It is a share of deals. Luck gave none in ${c} of 1,000 deals. In every deal the cable made no difference, because luck alone picked the headsets. So the share can't say how likely that is. It says only that luck rarely makes such a table.`,
          score: [[1, "It is a share of the deals that luck made."], [1, "In every deal it is taken for granted that the cable makes no difference."], [1, "So the share can't say how likely that is, only how rarely luck makes such a table."]],
          why: "The friend turned the sentence around. The share starts from no difference and doesn't judge it.",
          again: [[Number(p), 100 * c / 1000]],
        };
      },
    },
    {
      id: "a-small-deal", goal: 2, std: ["S-CP.B.9", "MP2"], level: 2, points: 2, minutes: 2,
      make(r) {
        const [things, bad, one] = r.pick([["pens", "dry", "pen"], ["batteries", "empty", "battery"], ["light bulbs", "broken", "light bulb"], ["matches", "wet", "match"]]);
        let N, K, n, p, back;
        do { N = r.int(6, 14); K = r.int(2, 5); n = r.int(2, 3); p = 100 * ways(N - K, n) / ways(N, n); back = 100 * ((N - K) / N) ** n; } while (N - K < n + 1 || p < 8 || p > 80 || round(p) === round(back) || Math.abs(p % 1 - .5) < .02 || Math.abs(p - 50) < 1);
        const good = N - K, top = Array.from({ length: n }, (_, i) => good - i), low = top.map((_, i) => N - i);
        let hit = 0, tries = 0;                               // the same chance by going through every pick, the bad ones first
        for (let m = 0; m < 1 << N; m++) { let c = 0; for (let i = 0; i < N; i++) c += m >> i & 1; if (c === n) { tries++; if (!(m & (1 << K) - 1)) hit++; } }
        return {
          ask: `A box holds ${N} ${things}, and ${K} of them are ${bad}. Luck picks ${n}, one after the other, and nothing goes back. What is the chance that ${n === 2 ? "both" : `all ${n}`} are fine? Round to a whole percent.`,
          number: p, round: 0, unit: "percent",
          slips: [[back, `Here each ${one} goes back before the next one. Then the same ${one} could come twice.`], [100 * good / N, `This is the chance for a single ${one}.`], [100 - p, `This is the chance that at least one is ${bad}.`]],
          why: `The first is fine in ${good} of ${N} cases. Then ${good - 1} of the ${N - 1} that are left are fine${n > 2 ? ", and so on" : ""}.`,
          work: [`$${top.map((v, i) => `\\frac{${v}}{${low[i]}}`).join(" \\times ")} \\approx ${text(p / 100)}$`],
          again: 100 * hit / tries,
        };
      },
    },
    {
      id: "same-shares", goal: 2, std: ["S-IC.B.5", "MA.912.DP.5.10", "MSF-Statistics"], level: 3, points: 1, minutes: 1,
      make(r) {
        const [what, part, did] = r.pick([["umbrellas", "with a wooden handle", "broke"], ["kettles", "with a glass lid", "broke"], ["gloves", "with a leather palm", "tore"], ["fans", "with a metal foot", "rattled"]]);
        const [a, b] = r.pick([[1, 3], [1, 4], [1, 5], [2, 5]]), times = r.int(2, 4), g = b * r.pick([1, 2]), size = [g, 2 * g, 4 * g], row = (k, m) => `${k || "None"} of ${m} and ${m * times * a / b} of ${m * times}`;
        const tables = [[0, size[0]], [0, size[1]], [0, size[2]], [size[2] * a / b, size[2]]], T = tables.map(q => row(...q));
        const luck = tables.map(([k, m]) => { const N = m * (times + 1), K = k + m * times * a / b; let s = 0; for (let i = 0; i <= k; i++) s += chance(N, K, m, i); return s; });
        return {
          ask: `Each answer is the table of one test of ${what}. It says how many ${part} ${did}, and then how many of the others. Which table does luck alone make least often?`,
          choices: T, right: 2,
          slips: [`The shares are the same as in the largest test. But with only ${size[0]} tested, luck deals none more often.`, `With ${size[1]} tested, luck deals none more often than with ${size[2]}.`, null, "Both groups have the same share. That is what luck tends to bring."],
          why: `The more are tested, the harder it is for luck to leave out all that ${did}.`,
          again: T[luck.indexOf(Math.min(...luck))],
        };
      },
    },
    {
      id: "only-a-link", goal: 3, std: ["S-ID.C.9", "CCC Cause and Effect (9-12)", "MA.912.DP.1.3"], level: 1, points: 1, minutes: 1,
      make(r) {
        const m = r.int(14, 25), M = r.int(40, 70), k = r.int(1, 3), K = Math.round(M * r.int(24, 38) / 100), T = ["Tires with a thick edge went flat less often in this test.", "A thick edge keeps the tire of a bike from going flat.", "Put on a tire with a thick edge, and it will stay full longer.", "The other tires went flat because their edges are too thin."];
        return {
          ask: `In a test of bike tires, ${k} of ${m} with a thick edge went flat, and ${K} of ${M} others did. Which sentence names a link and claims no cause?`,
          choices: T, right: 0,
          slips: [null, "\"Keeps from\" makes the edge the reason.", "This promises what the edge will do, so it takes the edge for the reason.", "\"Because\" names a cause."],
          why: "A link says that two things go together in the data. It gives no reason.",
          again: T.find(s => !/keeps|will|because/.test(s) && k / m < K / M),
        };
      },
    },
    {
      id: "split-by-price", goal: 3, std: ["S-ID.B.5", "S-IC.B.6", "PS.DS.4", "CCC Cause and Effect (9-12)"], level: 3, points: 3, minutes: 3,
      make(r) {
        const few = 10 * r.int(1, 2), many = few + 10 * r.int(1, 3), hi = 10 * r.int(3, 6), lo = 10 * r.int(1, 2), of = (p, m) => p * m / 100, all = few + many;
        const metal = of(hi, few) + of(lo, many), plastic = of(hi, many) + of(lo, few);
        return {
          ask: `A test of backpacks is split by price. Work out what percent tore in each of the four groups. Then say what explains the last row, the zipper or the price.`,
          given: [["Backpacks that tore", "Metal zipper", "Plastic zipper"], ["Cheap", `${of(hi, few)} of ${few}`, `${of(hi, many)} of ${many}`], ["Expensive", `${of(lo, many)} of ${many}`, `${of(lo, few)} of ${few}`], ["All", `${metal} of ${all}`, `${plastic} of ${all}`]],
          table: [["What to find", "Answer"], ["Cheap ones with a metal zipper, percent", null], ["Cheap ones with a plastic zipper, percent", null], ["Expensive ones with a metal zipper, percent", null], ["Expensive ones with a plastic zipper, percent", null], ["What explains the last row?", null]],
          blanks: [hi, hi, lo, lo, { answer: "the price", accept: ["price", "the price of the backpack", "the price of the backpacks"] }],
          score: [[1, `Cheap ones: ${hi} percent with either zipper.`], [1, `Expensive ones: ${lo} percent with either zipper.`], [1, `The price. ${many} of the ${all} metal zippers are on expensive backpacks, and those tear less often.`]],
          why: "At one price, both zippers do equally well. The price goes with the zipper and with the tears, and that makes a link.",
          again: [100 * of(hi, few) / few, 100 * of(hi, many) / many, 100 * of(lo, many) / many, 100 * of(lo, few) / few, plastic - metal === (hi - lo) * (many - few) / 100 ? "the price" : "the zipper"],
        };
      },
    },
    {
      id: "plan-a-test", goal: 3, std: ["S-IC.B.3", "Statistics 1.13.D", "PS.DC.3", "S-IC.3", "AII-S.IC.3"], level: 3, points: 3, minutes: 3,
      make(r) {
        const N = 10 * r.int(12, 60), h = 5 * r.int(3, 10), [a, b] = r.pick([["soft", "hard"], ["thick", "thin"], ["rubber", "plastic"]]);
        return {
          ask: `A shop looks at ${N} used phones. Those in a ${a} case have a cracked screen less often than those in a ${b} one. Name another reason that may be behind this. Then plan a test with ${2 * h} new phones that could show whether the case is the cause.`,
          lines: 5, words: `People who buy a ${a} case may take more care of their phones. For the test, all ${2 * h} new phones are of one model. Mix them and let chance decide: ${h} get a ${a} case and ${h} a ${b} one. Drop all of them in the same way and count the cracked screens. Then only the case and luck can make the groups differ.`,
          score: [[1, "Another reason that can go with the case, such as careful owners, the model or the age of the phone."], [1, "Phones that are alike and treated in the same way."], [1, "Chance decides which phone gets which case."]],
          why: "When chance decides, nothing but luck and the case can make the two groups differ.",
          again: [[2 * h, h + h]],
        };
      },
    },
    {
      id: "true-on-both-days", goal: 4, std: ["S-IC.B.6", "§111.47(c)(2)(C)", "MA.912.DP.5.11"], level: 1, points: 1, minutes: 1, family: "headline",
      make(r) {
        const n = r.int(11, 34), [d1, d2] = r.pick(TENTS), tested = [...Array(n).fill(false), true];      // true: this tent leaked
        const T = [`By ${d1}, none of ${n} tested tents with a round roof had leaked`, "None of the tested tents with a round roof has ever leaked", "Tents with a round roof never leak, not even in a storm", "A round roof keeps the rain out of a tent, a test shows"];
        const never = day => tested.slice(0, day === 1 ? n : n + 1).every(v => !v);
        return {
          ask: `On ${d1}, none of ${n} tested tents with a round roof had leaked. On ${d2}, one more was tested, and it leaked. Which headline is true on both days?`,
          choices: T, right: 0,
          slips: [null, `One of them leaked on ${d2}, so this is false from then on.`, `Only ${n} were tested, and "never" speaks of all of them.`, "This names a cause. And the next tent leaked."],
          why: "It gives the day and the number tested. A new test can't make it false.",
          again: T[[tested.slice(0, n).every(v => !v), never(1) && never(2), false, false].indexOf(true)],
        };
      },
    },
    {
      id: "one-more-tested", goal: 4, std: ["S-IC.A.2", "Statistics 2.3.A", "SEP Analyzing and Interpreting Data (9-12)", "1.5.b"], level: 2, points: 2, minutes: 2,
      make(r) {
        const [d1, d2] = r.pick(MICE);
        let t, a, b; do { t = test(r, .004, .02, [13, 20]); a = deals(r, t.N, t.K, t.n); b = deals(r, t.N + 1, t.K + 1, t.n + 1); } while (a[0] < 3 || a[0] > 25 || b[1] < 15 || b[0] === 0 || (b[0] + b[1]) % 10 === 0 || a[0] % 10 === 0);
        const row = c => [...c.slice(0, 5).map(v => text(v, 0)), text(sum(c.slice(5)), 0)], out = [a[0] / 10, (b[0] + b[1]) / 10];
        return {
          ask: `On ${d1}, none of ${t.n} computer mice with a cable had broken in a test. On ${d2}, one more was tested, and it broke. The first table counts 1,000 deals by luck for each day. What percent of them go as far as the test, or farther?`,
          given: [["Broken ones in a deal", "0", "1", "2", "3", "4", "5 or more"], [d1, ...row(a)], [d2, ...row(b)]],
          table: [["Day", "In the test", "Deals that go as far, percent"], [d1, `0 of ${t.n}`, null], [d2, `1 of ${t.n + 1}`, null]], blanks: out,
          score: [[1, `${pct(out[0])} percent: ${a[0]} of 1,000 deals have 0.`], [1, `${pct(out[1])} percent: ${b[0]} ${b[0] === 1 ? "deal" : "deals"} with 0 and ${b[1]} with 1.`]],
          why: "With 1 broken one in the test, deals with 0 go farther and deals with 1 go just as far. Both count.",
          again: [(1000 - sum(a.slice(1))) / 10, (1000 - sum(b.slice(2))) / 10],
        };
      },
    },
    {
      id: "write-a-headline", goal: 4, std: ["S-IC.B.6", "RST.9-10.8", "RST.11-12.8", "S-IC.6"], level: 3, points: 3, minutes: 3, family: "headline",
      make(r) {
        const n = r.int(9, 36), later = r.pick(["A week", "Ten days", "A month"]);
        return {
          ask: `A headline says: "Printers that load from the top never jam." In the test behind it, none of ${n} jammed. ${later} later, one more was tested, and it jammed. What is wrong with the headline? Write one that was true then and is true now.`,
          lines: 4, words: `"Never" speaks of all such printers, but only ${n} were tested, and the next one jammed. Better: "None of the first ${n} tested printers that load from the top jammed." This has the number tested and stays true, whatever the next test brings.`,
          score: [[1, `"Never" claims too much, because only ${n} were tested.`], [1, "The new headline has the number tested."], [1, `It has a day or words like "the first ${n}" or "so far", so it was true then and is true now.`]],
          why: "A headline with the day and the number tested says only what the test has shown.",
          again: [[n, n + 1 - 1]],
        };
      },
    },
  ],
};
