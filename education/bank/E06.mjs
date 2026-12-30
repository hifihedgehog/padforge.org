// The questions of E06, How Fast Are You?
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { boxes, five, text } from "./lib.mjs";

const up = (a, b) => a - b, sum = a => a.reduce((s, v) => s + v, 0);
/** As many decimals as the number has, two at most: 243.5, 0.25, 17. */
const say = v => { let d = 0; while (d < 2 && Math.abs(v * 10 ** d - Math.round(v * 10 ** d)) > 1e-7) d++; return text(v, d); };
const row = a => a.slice(0, -1).map(say).join(", ") + " and " + say(a.at(-1));
/** The middle, found by taking the fastest and the slowest away in pairs. */
const peel = a => { let d = [...a].sort(up); while (d.length > 2) d = d.slice(1, -1); return sum(d) / d.length; };
/** The value that has exactly k smaller ones. */
const above = (a, k) => a.find(v => a.filter(w => w < v).length === k);

/** n different times of one person around a middle. People are slow more often than fast. */
function tries(r, n, mid = r.int(222, 276), wide = r.int(18, 30)) {
  const t = new Set();
  while (t.size < n) { const u = 2 * (r() + r() + r()) - 3; t.add(Math.round(mid + wide * u * (u > 0 ? 1.2 : .9))); }
  return [...t];
}
/** Draws until the numbers suit the question. */
function until(make, good) { for (let i = 0; i < 5000; i++) { const v = make(); if (good(v)) return v; } throw new Error("no numbers suit this question"); }

const PAIRS = [["Right hand", "Left hand"], ["Morning", "Evening"], ["With music", "Without music"], ["First ten", "Last ten"], ["Controller A", "Controller B"]];
const pair = r => r.shuffle(r.pick(PAIRS));
const LINE = "Reaction time (milliseconds)";

export default {
  lesson: "E06",
  title: "How Fast Are You?",
  grades: [6, 8],
  goals: [
    "Find the median and the quartiles of ten tries and draw them as a box plot.",
    "Decide with a rule that was made before looking which tries count.",
    "Compare two groups by their medians and boxes and say whether they differ.",
    "Explain how sense, nerves, brain, muscle and machine share a reaction time.",
  ],
  questions: [
    {
      id: "median-of-five", goal: 1, std: ["6.SP.B.5", "MA.6.DP.1.2", "§111.26(b)(12)(C)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const t = until(() => r.shuffle([...tries(r, 4), r.int(330, 420)]), a => { const s = [...a].sort(up), m = sum(a) / 5; return new Set(a).size === 5 && a[2] !== s[2] && Number.isInteger(m) && (s[0] + s[4]) % 2 === 0 && Math.min(...s.slice(1).map((v, i) => v - s[i])) > 3 && s.every(v => Math.abs(v - m) > 3); });
        const s = [...t].sort(up);
        return {
          ask: `Five tries took ${row(t)} ms. What is the median?`,
          ...r.options(s[2], [
            [t[2], "This is the third try as they were played. Put the tries in order first."],
            [sum(t) / 5, "This is the mean. One slow try pulls it up."],
            [(s[0] + s[4]) / 2, "This lies halfway between the fastest and the slowest try."],
            [s[1], "In order, this is the second of five. The third one is the middle."],
            [s[3], "In order, this is the fourth of five. The third one is the middle."],
          ], { d: 0, unit: " ms" }),
          why: `In order they are ${row(s)}. The third of five is the middle.`,
          again: `${peel(t)} ms`,
        };
      },
    },
    {
      id: "one-slow-try", goal: 1, std: ["6.SP.B.5", "SEP Analyzing and Interpreting Data (6-8)"], level: 2, points: 1, minutes: 1,
      make(r) {
        const s = tries(r, 5).sort(up), slow = r.int(380, 640), why = r.pick(["sneezes", "looks away", "yawns", "hears a door"]), late = [...s.slice(0, 4), slow];
        const said = (m, a) => m && a ? "Both of them grow." : m ? "The median grows, and the mean stays." : a ? "The mean grows, and the median stays." : "Both of them stay.";
        return {
          ask: `Five tries take ${row(s)} ms. In a second set the person ${why}, and the last one takes ${slow} ms in place of ${s[4]}. The other four are the same. What happens to the median and the mean?`,
          choices: [said(false, true), said(true, false), said(true, true), said(false, false)], right: 0,
          slips: [null, "The mean uses every number, so it grows. The middle one is still the same try.", `The median is the middle one. In order, that is still ${s[2]} ms.`, "The mean adds up all the numbers, and one of them has grown."],
          why: `The middle one is still ${s[2]} ms. The mean grows from ${text(sum(s) / 5, 1)} to ${text(sum(late) / 5, 1)} ms.`,
          again: said(peel(late) > peel(s), sum(late) / 5 > sum(s) / 5),
        };
      },
    },
    {
      id: "quartiles", goal: 1, std: ["6.SP.A.3", "MA.6.DP.1.3", "NY-7.SP.1"], level: 2, points: 3, minutes: 3, family: "box",
      make(r) {
        const t = until(() => tries(r, 10), a => (a[4] + a[5]) / 2 !== five(a)[2]), s = [...t].sort(up), [, a, m, b] = five(t);
        return {
          ask: `Ten tries took ${row(t)} ms, in the order of play. Find the numbers of their box plot.`,
          table: [["Lower quartile", "Median", "Upper quartile", "Length of the box"], [null, null, null, null]],
          blanks: [a, m, b, b - a],
          why: "Put the tries in order first. The quartiles are the middles of the two halves.",
          work: [`In order: ${s.join(", ")}`, `Median: halfway between the 5th and the 6th, $(${s[4]} + ${s[5]}) \\div 2 = ${say(m)}$`, `Quartiles: the 3rd is ${a}, the 8th is ${b}.`, `Length of the box: $${b} - ${a} = ${b - a}$`],
          score: [[1, "The median."], [1, "Both quartiles."], [1, "The length of the box. It counts when it fits the student's own quartiles."]],
          again: [above(t, 2), peel(t), above(t, 7), above(t, 7) - above(t, 2)],
        };
      },
    },
    {
      id: "draw-the-box", goal: 1, std: ["6.SP.B.4", "MA.6.DP.1.5", "§111.26(b)(12)(A)"], level: 2, points: 3, minutes: 3, family: "box",
      make(r) {
        const s = until(() => [...new Set(tries(r, 14).map(v => 5 * Math.round(v / 5)))].slice(0, 10).sort(up), a => { if (a.length < 10) return false; const [lo, q, m, p, hi] = five(a); return m % 5 === 0 && p - q >= 25 && p - m >= 10 && m - q >= 10 && hi - p >= 10 && q - lo >= 10 && hi <= p + 1.5 * (p - q) && lo >= q - 1.5 * (p - q); });
        const n = five(s), x = [Math.floor((n[0] - 5) / 20) * 20, Math.ceil((n[4] + 5) / 20) * 20], o = { groups: [["", n]], name: LINE, x, xstep: 20, values: true };
        if (peel(s) !== n[2] || above(s, 2) !== n[1] || above(s, 7) !== n[3]) throw new Error("the box and its second way disagree");
        return {
          ask: `These ten tries stand in order, and none of them is an outlier: ${row(s)} ms. Draw their box plot above the line.`,
          draw: boxes({ ...o, groups: [["", null]], alt: `An empty number line for reaction times from ${x[0]} to ${x[1]} milliseconds, with a number at every 20.` }),
          drawn: boxes({ ...o, alt: `A box plot. The whiskers end at ${n[0]} and ${n[4]}, the box goes from ${n[1]} to ${n[3]}, and the median is ${n[2]}.` }),
          why: `The box goes from ${n[1]} to ${n[3]}, with the median at ${n[2]}. The whiskers end at ${n[0]} and ${n[4]}.`,
          work: [`Median: $(${s[4]} + ${s[5]}) \\div 2 = ${n[2]}$`, `Quartiles: the 3rd and the 8th try, ${n[1]} and ${n[3]}`],
          score: [[1, `The line in the box stands at ${n[2]}.`], [1, `The box goes from ${n[1]} to ${n[3]}.`], [1, `The whiskers end at ${n[0]} and ${n[4]}.`]],
        };
      },
    },
    {
      id: "which-tries-count", goal: 2, std: ["2-DA-08", "6-8.DA.8", "6.DA.1"], level: 2, points: 1, minutes: 1,
      make(r) {
        const early = [r.int(41, 86), r.int(92, 99)], fine = [r.int(101, 112), ...tries(r, 2), r.int(390, 690)], all = [...early, ...fine];
        return {
          ask: "Two rules were made before the test. A press in the first 100 ms is a guess and falls out. Every other try stays. Which tries count? Choose all.",
          choices: all.map(v => `${v} ms`), rights: [2, 3, 4, 5],
          slips: [`${early[0]} ms is inside the first 100, so it falls out.`, `${early[1]} ms is close to the limit, and still inside the first 100.`, null, null, null, null],
          why: `Only the two presses under 100 ms fall out. ${fine[0]} ms is late enough. ${fine[3]} ms is slow, but no rule takes it out.`,
          // Whole numbers from 100 on have three digits.
          again: all.map(String).filter(v => v.length === 3).map(v => `${v} ms`),
        };
      },
    },
    {
      id: "outlier-limit", goal: 2, std: ["NY-7.SP.1", "§112.26(b)(2)(B)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const a = r.int(212, 262), box = 2 * r.int(9, 26), b = a + box, m = a + r.int(6, box - 6);
        return {
          ask: `The box of a box plot goes from ${a} to ${b} ms, and the median is ${m} ms. A value is an outlier when it lies more than one and a half boxes away from the box. What is the longest time that is still no outlier?`,
          number: b + 1.5 * box, unit: "ms",
          slips: [
            [b + box, "This is one box away. The rule says one and a half."],
            [1.5 * box, "This is the distance alone. It starts at the upper end of the box."],
            [m + 1.5 * box, "The distance starts at the end of the box, not at the median."],
            [a + 1.5 * box, "The distance was measured from the lower end of the box."],
            [b * 1.5, "One and a half boxes are meant. The upper quartile was multiplied."],
          ],
          why: `The box is ${box} ms long, and one and a half boxes are ${1.5 * box} ms. They are added to the upper end.`,
          work: [`Length of the box: $${b} - ${a} = ${box}$`, `One and a half boxes: $1.5 \\times ${box} = ${1.5 * box}$`, `Limit: $${b} + ${1.5 * box} = ${b + 1.5 * box}$`],
          // From the lower end it is two and a half boxes.
          again: a + 2.5 * box,
        };
      },
    },
    {
      id: "too-late-for-a-rule", goal: 2, std: ["SC.6.N.1.1", "MP3", "LS.1"], level: 3, points: 2, minutes: 2,
      make(r) {
        const t = tries(r, 9).sort(up), reason = r.pick(["I looked away", "I sneezed", "I was thinking of lunch", "My finger slipped", "Somebody talked to me"]);
        const slow = until(() => r.int(t[8] + 90, t[8] + 280), v => { const [, a, , b] = five([...t, v]); return v > b + 1.5 * (b - a) + 9; }), [, a, , b] = five([...t, slow]);
        return {
          ask: `A student made ten tries. Nine of them lie between ${t[0]} and ${t[8]} ms, and one took ${slow} ms. The student says: “${reason}, so I leave this one out.” There was no rule for that before the test. Should the try stay? Give a reason.`,
          words: "The try stays. A rule about which tries count has to be made before anybody sees the numbers. After that, everybody finds a reason to leave out the tries they don't like. The median hardly changes because of one slow try.",
          score: [[1, "The try stays."], [1, "The rule has to come before the numbers, or people leave out what they don't like."]],
          why: "It is an outlier, and still no rule from before the test takes it out.",
          // The key calls it an outlier, so it has to be one.
          again: [[slow > a + 2.5 * (b - a) ? 1 : 0, 1]],
        };
      },
    },
    {
      id: "gap-in-boxes", goal: 3, std: ["7.SP.B.3", "NY-7.SP.4", "MA.7.DP.1.2"], level: 2, points: 2, minutes: 2,
      make(r) {
        const [one, two] = pair(r), long = r.pick([40, 50]), short = r.pick([20, 30]), part = r.pick(long === 40 ? [.25, .75, 1.25, 1.5] : [.2, .4, .6, .8, 1.2, 1.4]), m = 10 * r.int(23, 25), M = m + Math.round(part * long);
        const box = (mid, l) => { const a = mid - 10 * r.int(1, l / 10 - 1), b = a + l; return [a - 10 * r.int(1, 2), a, mid, b, b + 10 * r.int(1, 3)]; };
        const g = r.shuffle([[one, box(m, r.chance() ? long : short)], [two, null]]), first = g.find(q => q[1]), len = first[1][3] - first[1][1];
        g.find(q => !q[1])[1] = box(M, len === long ? short : long);
        return {
          ask: "The box plots show ten tries in each group. Divide the gap between the medians by the length of the longer box. What do you get?",
          figure: boxes({ groups: g, name: LINE, xstep: 20 }),
          number: (M - m) / long,
          slips: [
            [(M - m) / short, "The gap was divided by the shorter box."],
            [M - m, "This is the gap alone. Divide it by the longer box."],
            [long / (M - m), "The division was turned around."],
            [(M - m) / (long + short), "The two boxes were added. Only the longer one counts."],
          ],
          why: `The medians are ${m} and ${M} ms, and the longer box is ${long} ms.`,
          work: [`Gap: $${M} - ${m} = ${M - m}$`, `Gap in boxes: $${M - m} \\div ${long} = ${say((M - m) / long)}$`],
          again: part,
        };
      },
    },
    {
      id: "do-they-differ", goal: 3, std: ["7.SP.B.3", "NY-7.SP.4", "§111.27(b)(12)(A)"], level: 3, points: 3, minutes: 3,
      make(r) {
        const [one, two] = pair(r), kind = r.int(0, 2), part = r.pick([[.1, .2, .25, .3, .4], [.6, .7, .75, .8, .9], [1.2, 1.25, 1.4, 1.5, 1.75]][kind]);
        const long = r.pick([20, 24, 28, 30, 32, 36, 40, 44].filter(l => Math.abs(2 * l * part - Math.round(2 * l * part)) < 1e-9)), short = long - r.int(3, 9), gap = Math.round(2 * long * part) / 2, m = r.int(450, 520) / 2, M = m + gap;
        const box = (mid, l) => { const a = Math.floor(mid - l * r.pick([.4, .5, .6])); return [a, mid, a + l]; }, turn = r.chance();
        const rows = r.shuffle([[one, ...box(m, turn ? long : short)], [two, ...box(M, turn ? short : long)]]);
        const end = ["That is under half a box, so these tries show no difference.", "That is between half a box and one box, so nobody can tell yet. Each group needs ten more tries.", `That is more than one box, so the groups differ. “${one}” has the shorter times.`][kind];
        return {
          ask: "Do these two groups of ten tries differ? Measure the gap between the medians in boxes, and use the longer box. Under half a box, the tries show no difference. Over one box, the groups differ. In between, ten more tries are needed. Give your numbers.",
          given: [["Group", "Lower quartile", "Median", "Upper quartile"], ...rows.map(q => [q[0], ...q.slice(1).map(say)])],
          words: `The gap is ${say(M)} − ${say(m)} = ${say(gap)} ms. The longer box is ${long} ms. ${say(gap)} ÷ ${long} = ${say(gap / long)}. ${end}`,
          score: [[1, `The gap is ${say(gap)} ms, and the longer box is ${long} ms.`], [1, `The gap is ${say(gap / long)} of the longer box, or a comparison that says the same.`], [1, ["The tries show no difference. “Both are equally fast” says too much and earns nothing.", "Nobody can tell yet, more tries are needed.", "The groups differ."][kind]]],
          why: `${say(gap / long)} ${["is less than 0.5", "lies between 0.5 and 1", "is more than 1"][kind]}.`,
          again: [[Math.max(...rows.map(q => q[3] - q[1])), long], [Math.abs(rows[0][2] - rows[1][2]), gap], [gap * 2 < long ? 0 : gap > long ? 2 : 1, kind], [gap / long, part]],
        };
      },
    },
    {
      id: "careful-sentence", goal: 3, std: ["7.SP.B.3", "MP3", "MS-DAT-DI-27"], level: 3, points: 2, minutes: 2,
      make(r) {
        const [one, two] = pair(r), box = r.int(24, 48), gap = r.int(2, Math.floor(box * .36)), m = r.int(450, 530) / 2, M = m + gap, rows = r.shuffle([[one, m], [two, M]]);
        const all = ["These tries show no difference.", "Both groups are equally fast.", `“${one}” is the faster group.`, "Ten more tries will turn it around."];
        return {
          ask: `In two groups of ten tries, “${rows[0][0]}” has a median of ${say(rows[0][1])} ms and “${rows[1][0]}” has ${say(rows[1][1])} ms. The longer box is ${box} ms. Which sentence do the numbers support?`,
          choices: all, right: 0,
          slips: [null, "Ten tries can't show that. A small difference would hide in the spread.", `The gap is ${say(gap)} ms, only about ${text(gap / box, 2)} of the longer box. That is too little for ten tries.`, "Nobody knows what the next tries will be."],
          why: `The gap is ${say(gap)} ms. That is less than half of the longer box, so ten tries can't tell the groups apart.`,
          again: all[2 * Math.abs(rows[0][1] - rows[1][1]) < box ? 0 : 2],
        };
      },
    },
    {
      id: "way-of-the-signal", goal: 4, std: ["MS-LS1-8", "MS.LS1.D"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [sign, sense] = r.pick([["A lamp lights up", "eye"], ["A tone sounds", "ear"], ["A controller buzzes in the hand", "skin"]]), who = r.pick(["thumb", "finger"]);
        const wrong = r.sample([
          [["brain", "nerve", sense, "nerve", "muscle"], `The brain knows of it only after the ${sense} has sent a signal.`],
          [[sense, "nerve", "muscle", "nerve", "brain"], "The muscle waits for an order, and the order comes from the brain."],
          [["nerve", sense, "brain", "nerve", "muscle"], `The nerve gets its signal from the receptors of the ${sense}.`],
          [[sense, "nerve", "brain", "muscle", "nerve"], "A nerve carries the order to the muscle, so it comes before the muscle."],
          [[sense, "brain", "nerve", "nerve", "muscle"], `The signal needs a nerve to get from the ${sense} to the brain.`],
        ], 3), next = { [sense]: "in", in: "brain", brain: "out", out: "muscle" }, way = [sense];
        while (next[way.at(-1)]) way.push(next[way.at(-1)]);
        return {
          ask: `${sign}, and a ${who} presses. Which way does the signal take through the body?`,
          choices: [[sense, "nerve", "brain", "nerve", "muscle"], ...wrong.map(w => w[0])].map(w => w.join(", ")), right: 0, slips: [null, ...wrong.map(w => w[1])],
          why: `Receptors in the ${sense} start a nerve signal. The brain notices it and decides. Another nerve carries the order to the muscle.`,
          again: way.map(w => w === "in" || w === "out" ? "nerve" : w).join(", "),
        };
      },
    },
    {
      id: "order-without-machine", goal: 4, std: ["STEL-8L", "§112.26(b)(2)(B)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const names = ["Flash", "Buzz", "Tone"], part = [r.pick([8, 17]), r.int(45, 65), r.int(74, 104)];
        const own = until(() => names.map(() => r.int(392, 480) / 2), a => { const s = [...a].sort(up), t = a.map((v, i) => v + part[i]).sort(up); return s[1] - s[0] >= 6 && s[2] - s[1] >= 6 && t[1] - t[0] >= 6 && t[2] - t[1] >= 6 && a.map((v, i) => [v, i]).sort((p, q) => p[0] - q[0]).map(q => q[1]).join() !== a.map((v, i) => [v + part[i], i]).sort((p, q) => p[0] - q[0]).map(q => q[1]).join(); });
        const seen = own.map((v, i) => v + part[i]), order = v => [0, 1, 2].sort((a, b) => v[a] - v[b]), words = o => o.map(i => names[i].toLowerCase()).join(", "), right = order(own), was = order(seen);
        const others = r.sample([[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]].filter(o => o.join() !== right.join() && o.join() !== was.join()), 2);
        const slip = o => { const k = own[o[0]] > own[o[1]] ? 0 : 1, [a, b] = [o[k], o[k + 1]]; return `Without the machine, ${names[b].toLowerCase()} takes ${say(own[b])} ms and ${names[a].toLowerCase()} takes ${say(own[a])} ms.`; };
        return {
          ask: "The table shows the medians of one student's tries, in milliseconds. Take the machine's part away from each. Which order is right then, from the shortest time to the longest?",
          given: [["Signal", "Measured", "The machine's part"], ...names.map((n, i) => [n, say(seen[i]), say(part[i])])],
          choices: [right, was, ...others].map(words), right: 0,
          slips: [null, "This is the order of the measured medians, with the machine still in them.", ...others.map(slip)],
          why: `Without the machine they take ${names.map((n, i) => `${say(own[i])} ms (${n.toLowerCase()})`).join(", ")}.`,
          work: names.map((n, i) => `${n}: $${say(seen[i])} - ${part[i]} = ${say(seen[i] - part[i])}$`),
          again: words([0, 1, 2].map(i => [i, own.filter(v => v < own[i]).length]).reduce((o, [i, k]) => { o[k] = i; return o; }, [])),
        };
      },
    },
    {
      id: "two-things-changed", goal: 4, std: ["SEP Planning and Carrying Out Investigations (6-8)", "STEL-8L"], level: 3, points: 2, minutes: 2,
      make(r) {
        const [one, two] = r.pick([["the right hand", "the left hand"], ["the left hand", "the right hand"], ["the black controller", "the white controller"], ["the white controller", "the black controller"], ["the thumb", "the index finger"]]), M = { flash: 17, buzz: 58, tone: 90 };
        const [a, b] = r.pick([["flash", "tone"], ["flash", "buzz"], ["buzz", "tone"]]), more = M[b] - M[a], gap = r.int(Math.round(more * .4), Math.round(more * .9));
        return {
          ask: `A student tests ${one} with a ${a} and ${two} with a ${b}, ten tries each. The ${a} gives a median that is ${gap} ms shorter. The student says that ${one} is faster. What is wrong with this test?`,
          words: `Two things changed at once, and one of them is the signal. The machine adds about ${M[a]} ms to a ${a} and about ${M[b]} ms to a ${b}. That alone can make a gap of ${more} ms. Both groups need the same signal.`,
          score: [[1, "The signal changed too, so two things are different."], [1, `The machine adds more to a ${b} than to a ${a}, or: the gap can come from the machine.`]],
          why: `The machine alone makes a gap of ${more} ms, and only ${gap} ms were measured.`,
          again: [[gap < M[b] - M[a] ? 1 : 0, 1], [M[a] + more, M[b]]],
        };
      },
    },
    {
      id: "what-is-left", goal: 4, std: ["MS-LS1-8", "MS.LS1.D"], level: 2, points: 2, minutes: 2,
      make(r) {
        const machine = r.int(48, 66), per = r.pick([15, 20, 25]), way = r.pick([1.6, 1.8, 2]), nerve = Math.round(per * way), left = r.int(150, 205), all = left + nerve + machine;
        return {
          ask: `A computer tells a controller to buzz, and a thumb presses ${all} ms later. The first ${machine} ms are the machine's part. The signal ran ${say(way)} meters through nerves, and it needs ${per} ms for each meter. How much time is left for the skin, the brain and the muscle?`,
          number: all - machine - per * way, unit: "ms",
          slips: [
            [all - machine, "The way through the nerves is still in it."],
            [all - nerve, "The machine's part is still in it."],
            [all - machine - per, "That takes away one meter of nerve, and the signal ran farther."],
            [machine + nerve, "This is the part that has to go."],
          ],
          why: `The nerves took only ${nerve} ms. Most of the time goes by elsewhere, above all in the brain.`,
          work: [`Nerves: $${say(way)} \\times ${per} = ${nerve}$`, `Left: $${all} - ${machine} - ${nerve} = ${left}$`],
          again: left,
        };
      },
    },
  ],
};
