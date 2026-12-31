// The questions of H17, Note 69 Is an A.
//
// Every question says by itself what a key's number and its hertz are, because the exam puts
// it beside two other subjects. A calculator is enough for all of them. `again` is the answer
// worked out a second time by another way: one key after the other with a root found by halving,
// or with the numbers that stand in the finished text.
//
// Eleven families. A form takes one question of each at most.

import { text, round } from "./lib.mjs";

const hz = n => 440 * 2 ** ((n - 69) / 12), two = v => text(v, 2), one = v => text(v, 1);
/** The number that makes m when s of it are multiplied, found by halving the interval. */
const root = (s, m = 2) => { let a = 1, b = m; for (let i = 0; i < 60; i++) { const x = (a + b) / 2; let p = 1; for (let k = 0; k < s; k++) p *= x; if (p < m) a = x; else b = x; } return (a + b) / 2; };
const STEP = root(12);
/** From key 69 to key n, one key after the other. */
const walk = n => { let f = 440; for (let k = 69; k < n; k++) f *= STEP; for (let k = 69; k > n; k--) f /= STEP; return f; };
const law = (a, h, p = 12) => `$f(n) = ${text(a)} \\cdot 2^{(n-${h})/${p}}$`, RULE = law(440, 69);
/** Reads a rule out of the finished text and gives its value for key n. */
const reads = (s, n) => { const [, a, h, p] = s.match(/= ([\d,]+) \\cdot 2\^\{\(n-(\d+)\)\/(\d+)\}/); return +a.replace(/,/g, "") * 2 ** ((n - h) / p); };
const nums = s => s.match(/\d[\d,]*(?:\.\d+)?/g).map(q => +q.replace(/,/g, ""));
const NAMES = ["Ana", "Ben", "Eva", "Kim", "Leo", "Mia", "Sam", "Tom"], range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i), th = s => s + (s > 10 && s < 14 ? "th" : ["th", "st", "nd", "rd"][s % 10] ?? "th");
const KEYBOARD = "On a music keyboard every key has a number, and each key multiplies the frequency by the same factor.";
/** Tunes of three and four notes, all of them our own: numbers of keys. */
const TUNES = [[62, 65, 64, 69], [60, 67, 63, 65], [64, 62, 67, 71], [57, 61, 64, 59], [65, 60, 62, 70], [67, 64, 72, 69], [59, 66, 62, 64], [61, 63, 70, 66]];

export default {
  lesson: "H17",
  title: "Note 69 Is an A",
  grades: [9, 12],
  goals: [
    "Read the frequencies of keys, and show that 12 keys up double them.",
    "Find the factor from one key to the next, and say why it is the twelfth root of 2.",
    "Write the frequency as a function of the key's number, check it, and use it in both directions.",
    "Explain why a tune stays the same tune when one number is added to every note.",
  ],
  questions: [
    {
      id: "twelve-keys", goal: 1, std: ["MU:Cn11.0.T.Ia", "F-LE.A.1c"], level: 1, points: 1, minutes: 1, family: "octave",
      make(r) {
        const [a, d] = r.pick(range(48, 84).flatMap(n => [[n, 12], [n, -12]]).filter(([n, d]) => { const v = +hz(n).toFixed(2); return round(d > 0 ? 2 * v : v / 2, 1) === round(walk(n + d), 1); }));
        const v = +hz(a).toFixed(2), up = d > 0, w = up ? 2 * v : v / 2;
        return {
          ask: `On a music keyboard key ${a} has ${two(v)} hertz. How many hertz does key ${a + d} have, 12 keys ${up ? "up" : "down"}? Round to one decimal place.`,
          number: round(w, 1), round: 1,
          slips: [[round(v + d, 1), "Each key multiplies the frequency. 12 keys don't add 12 hertz."], [round(up ? v / 2 : 2 * v, 1), up ? "This is 12 keys down." : "This is 12 keys up."], [round(up ? v + 440 : v - 220, 1), up ? "440 hertz is the step from key 69 to key 81. Other keys have other steps." : "220 hertz is the step from key 69 down to key 57. Other keys have other steps."]].filter(s => s[0] > 0 && Math.abs(s[0] - w) > 1),
          why: `12 keys up double the frequency, and 12 keys down halve it. ${two(v)} ${up ? "× 2" : "÷ 2"} = ${one(w)}.`,
          again: round(walk(a + d), 1),
        };
      },
    },
    {
      id: "which-key", goal: 1, std: ["F-LE.A.1c"], level: 1, points: 1, minutes: 1, family: "octave",
      make(r) {
        const [k, word] = r.pick([[2, "four times"], [3, "eight times"], [-1, "half"], [-2, "a quarter of"]]), a = r.int(k < 0 ? 64 : 50, k < 0 ? 90 : 74), n = a + 12 * k, m = 2 ** k;
        const o = r.options(n, [
          [a + Math.sign(k), "One key multiplies by about 1.06."], [a + 12 * Math.sign(k) * (k === -1 ? 2 : 1), k === -1 ? "This key has a quarter of the frequency." : `This key has ${k > 0 ? "twice" : "half"} the frequency.`],
          [k > 0 ? a + 12 * m : a - 6, k > 0 ? `12 keys up double the frequency. For ${word} as much it takes 12 more, ${k} times in all.` : "6 keys down are half of the way."], [k > 0 ? a * m : Math.round(a * m), "The number of the key grows by adding, and the frequency by multiplying."],
          [a + 12 * (k + Math.sign(k)), "That is one step of 12 keys too many."], [a + 6 * Math.sign(k), "After 6 keys you are only halfway to the next double or half."],
        ].filter(w => w[0] > 0 && w[0] <= 127), { d: 0 });
        let q = a; for (let f = walk(a), aim = f * m; Math.abs(f - aim) > 1e-6 * aim;) { q += Math.sign(k); f = walk(q); }
        return {
          ask: `On a music keyboard 12 keys up double the frequency. Which key has ${word} the frequency of key ${a}?`,
          ...o,
          why: `${{ 2: "Four times is doubled twice", 3: "Eight times is doubled three times", "-1": "Half is 12 keys down", "-2": "A quarter is half of a half" }[k]}. ${a} ${k > 0 ? "+" : "\u2212"} ${Math.abs(k) > 1 ? `${Math.abs(k)} × ` : ""}12 = ${n}.`,
          again: String(q),
        };
      },
    },
    {
      id: "same-factor", goal: 2, std: ["F-LE.A.1c"], level: 1, points: 1, minutes: 1, family: "step",
      make(r) {
        const k = r.int(1, 5), a = r.int(57, 63), b = r.int(a + 7, a + 14), f = [a, a + k, b, b + k].map(n => +hz(n).toFixed(2)), x = 2 ** (k / 12), d1 = Math.round(f[1] - f[0]), d2 = Math.round(f[3] - f[2]);
        const right = `Both multiply by about ${two(x)}.`;
        return {
          ask: `On a music keyboard key ${a} has ${two(f[0])} hertz, and key ${a + k} has ${two(f[1])}. Key ${b} has ${two(f[2])} hertz, and key ${b + k} has ${two(f[3])}. What do these two steps have in common?`,
          choices: [right, `Both add about ${d1} hertz.`, `Both add about ${d2} hertz.`, `Both multiply by about ${two(x + .12)}.`], right: 0,
          slips: [null, `That is true for the first step. The second one adds ${d2}.`, `That is true for the second step. The first one adds ${d1}.`, `${two(f[1])} ÷ ${two(f[0])} is ${two(x)}.`],
          why: `${two(f[1])} ÷ ${two(f[0])} = ${two(x)}, and ${two(f[3])} ÷ ${two(f[2])} = ${two(x)}. Equal steps are equal factors.`,
          again: `Both multiply by about ${two((f[1] / f[0] + f[3] / f[2]) / 2)}.`,
        };
      },
    },
    {
      id: "in-the-middle", goal: 2, std: ["N-RN.A.1", "F-LE.A.1c"], level: 2, points: 2, minutes: 2, family: "middle",
      make(r) {
        let a, f, w; do { a = r.int(45, 78); f = Math.round(hz(a)); w = f * Math.SQRT2; } while (Math.round(w) !== Math.round(f * 1.4142));
        const j = r.int(0, 2), at = k => f * 2 ** (k / 12);
        const low = r.sample([[f + 6, "6 keys up don't add 6 hertz. Each key multiplies."], [at(4), "These are 4 keys up."], [at(5), "These are 5 keys up."]], j), high = [[1.5 * f, "This is the middle by adding. The keys multiply, so the middle has to be reached with the same factor twice."], ...r.sample([[at(8), "These are 8 keys up."], [at(9), "These are 9 keys up."], [2 * f - 6, "6 keys down don't take 6 hertz away."]], 2 - j)];
        const all = [[w, null], ...low, ...high].map(([v, s]) => [`${text(Math.round(v))} hertz`, s]);
        return {
          ask: `${KEYBOARD} Key ${a} has ${text(f)} hertz, and key ${a + 12} has ${text(2 * f)}. Key ${a + 6} lies in the middle. Which frequency does it have?`,
          choices: all.map(q => q[0]), right: 0, slips: all.map(q => q[1]),
          why: `6 keys and 6 more make the factor 2. So 6 keys make the square root of 2, about 1.4142. ${text(f)} × 1.4142 = ${text(Math.round(w))}.`,
          again: all.map(q => q[0]).reduce((p, q) => { const [x, y] = [p, q].map(s => nums(s)[0]), off = v => Math.abs(v / f - 2 * f / v); return off(y) < off(x) ? q : p; }),
        };
      },
    },
    {
      id: "other-steps", goal: 2, std: ["N-RN.A.1", "F-IF.C.8b"], level: 2, points: 2, minutes: 2, family: "root",
      make(r) {
        const s = r.pick([5, 7, 9, 10, 14, 15, 17, 19, 22, 24, 31, 36, 41, 43, 48, 53]), right = `the ${th(s)} root of 2`;
        const o = r.options(right, [[`2 divided by ${s}`, `This is smaller than 1, so the frequency would fall.`], [`1 plus 1/${s}`, `That adds ${s} equal pieces. The factors multiply, and ${s} of these make ${two((1 + 1 / s) ** s)}.`], [`the square root of ${s}`, `${s} of these factors make far more than 2.`], [`1 plus 2/${s}`, `${s} of these factors make ${two((1 + 2 / s) ** s)}, and it should be 2.`], [`2 to the power of ${s}`, "This is a very large number. One step is a small one."]]);
        const value = c => { const v = nums(c); return /square root/.test(c) ? Math.sqrt(v[0]) : /root of 2/.test(c) ? root(v[0]) : /divided/.test(c) ? v[0] / v[1] : /plus/.test(c) ? v[0] + v[1] / v[2] : v[0] ** v[1]; };
        return {
          ask: `Suppose a keyboard needs ${s} equal steps until the frequency has doubled. By which factor does one step multiply the frequency?`,
          ...o,
          why: `${s} equal factors multiplied make 2. The number that does that is the ${th(s)} root of 2, about ${text(2 ** (1 / s), 4)}.`,
          again: o.choices.filter(c => Math.abs(value(c) ** s - 2) < 1e-6).join(" / "),
        };
      },
    },
    {
      id: "why-the-root", goal: 2, std: ["N-RN.A.1", "F-IF.C.8b"], level: 3, points: 3, minutes: 3, family: "say why",
      make(r) {
        const s = r.pick([5, 7, 10, 12, 15, 17, 19, 22, 24, 31]), [m, verb] = r.pick([[2, "doubled"], [3, "tripled"], [4, "grown to four times as much"], [5, "grown to five times as much"]]);
        return {
          ask: `On an instrument each step up multiplies the frequency by the same factor x. After ${s} steps the frequency has ${verb}. Write x with a root or with an exponent, and say why it has to be this number.`,
          words: `x is the ${th(s)} root of ${m}, or $${m}^{1/${s}}$. After ${s} steps the frequency was multiplied by x ${s} times, so by $x^{${s}}$. That has to be ${m}.`,
          score: [[1, `Writes the ${th(s)} root of ${m}, or ${m} to the power of 1/${s}.`], [1, `Says that the factor is used ${s} times, or writes x to the power of ${s}.`], [1, `Says that all ${s} factors together make ${m}.`]], lines: 4,
          why: `$x^{${s}} = ${m}$, so x is the ${th(s)} root of ${m}, about ${text(m ** (1 / s), 4)}.`,
          again: [[round(root(s, m) ** s, 6), m], [round(root(s, m), 4), round(m ** (1 / s), 4)]],
        };
      },
    },
    {
      id: "use-the-rule", goal: 3, std: ["F-LE.A.2", "F-LE.2", "MA.912.AR.5.4", "AII-F.LE.2"], level: 2, points: 2, minutes: 2, family: "forward",
      make(r) {
        const n = r.pick(range(46, 92).filter(k => (k - 69) % 12)), k = n - 69, w = hz(n), below = k < 0;
        return {
          ask: `On a music keyboard the frequency of key n is ${RULE}, in hertz. What frequency does key ${n} have? Round to one decimal place.`,
          number: round(w, 1), round: 1,
          slips: [[round(440 * 2 ** (-k / 12), 1), below ? "The exponent is negative here. Key 69 is higher than this key." : "The exponent is positive here. This key is higher than key 69."], [round(440 * 2 ** k / 12, 1), "The exponent needs parentheses. Divide by 12 before you raise 2 to it."], [round(440 + 440 / 12 * k, 1), "Here every key adds the same number of hertz. It multiplies by the same factor."], [round(440 * 2 ** k, 1), "The 12 is missing in the exponent."]].filter(s => s[0] > .5 && s[0] < 1e6),
          why: `Key ${n} lies ${Math.abs(k)} ${Math.abs(k) === 1 ? "key" : "keys"} ${below ? "below" : "above"} key 69. So the exponent is ${text(k)}/12.`,
          work: [`$f(${n}) = 440 \\cdot 2^{${k}/12} = ${one(w)}$`],
          again: round(walk(n), 1),
        };
      },
    },
    {
      id: "new-start", goal: 3, std: ["F-LE.A.2", "F-IF.C.8b", "§111.40(c)(5)(B)", "A.F.2"], level: 2, points: 2, minutes: 2, family: "rule",
      make(r) {
        const h = r.pick([33, 45, 57, 81, 93, 105]), a = hz(h), g = h + (h < 69 ? 12 : -12), o = r.options(law(a, h), [
          [law(440, h), `At key ${h} this rule gives 440. The key has ${text(a)}.`], [law(a, 69), `At key 69 this rule gives ${text(a)}. The key has 440.`], [law(a, h, 24), `Here the frequency doubles only after 24 keys.`], [law(a, h, 6), "Here the frequency doubles after 6 keys already."], [law(a, g), `At key ${g} this rule gives ${text(a)}. The key has ${text(hz(g))}.`],
        ]);
        return {
          ask: `On a music keyboard the frequency of key n is ${RULE}. Which other rule gives the same value for every key?`,
          ...o,
          why: `Key ${h} has ${text(a)} hertz. So the rule can start with ${text(a)} at key ${h}, and 12 keys still double it.`,
          again: o.choices.filter(c => [57, 64, 69, 75, 90].every(n => Math.abs(reads(c, n) / walk(n) - 1) < 1e-9)).join(" / "),
        };
      },
    },
    {
      id: "repair-the-rule", goal: 3, std: ["F-IF.C.8b", "MP4"], level: 3, points: 2, minutes: 3, family: "repair",
      make(r) {
        const p = r.pick([6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 18, 24]), n = r.pick([57, 81, 93]), who = r.pick(NAMES), w = 440 * 2 ** ((n - 69) / p), t = hz(n);
        return {
          ask: `On a music keyboard key 69 has 440 hertz and key ${n} has ${text(t)}. ${who} writes the rule ${law(440, 69, p)}. Test the rule on key ${n}. What is wrong with it, and how do you repair it?`,
          words: `For key ${n} the rule gives ${one(w)} hertz, and the key has ${text(t)}. The rule doubles the frequency every ${p} keys. It has to double every 12 keys, so 12 has to take the place of ${p}.`,
          score: [[1, `Works out ${one(w)} hertz for key ${n}, or says that the rule gives too ${w > t ? "much" : "little"} there.`], [1, `Puts 12 in the place of ${p}, because 12 keys double the frequency.`]], lines: 3,
          why: "The number that divides n \u2212 69 says after how many keys the frequency has doubled.",
          again: [[one(reads(law(440, 69, p), n)), one(w)], [round(reads(law(440, 69), n)), round(walk(n))]],
        };
      },
    },
    {
      id: "back-to-the-number", goal: 3, std: ["F-LE.A.2", "SEP Using Mathematics and Computational Thinking (9-12)"], level: 3, points: 3, minutes: 4, family: "backward",
      make(r) {
        const at = f => 69 + 12 * Math.log2(f / 440), fine = range(26, 170).map(k => 10 * k).filter(f => { const n = at(f), c = n * 10 - Math.floor(n * 10); return Math.abs(c - .5) > .2 && Math.abs(n - Math.round(n)) > .15; }), F = r.pick(fine), n = at(F), w = round(n, 1), k = Math.floor(n);
        let a = 40, b = 110; for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (440 * STEP ** (m - 69) < F) a = m; else b = m; }
        return {
          ask: `On a music keyboard the frequency of key n is ${RULE}, in hertz. Which number n belongs to ${text(F)} hertz? Try numbers, or solve the equation. Round to one decimal place.`,
          number: w, round: 1,
          slips: [[Math.round(n), "This is the nearest key. The question asks for one decimal place."], [round(69 + 12 * (F - 440) / 440, 1), "Here every key adds the same number of hertz. It multiplies by the same factor."]].filter(s => Math.abs(s[0] - w) > .15 && s[0] > 0),
          why: `Key ${k} has ${one(hz(k))} hertz, and key ${k + 1} has ${one(hz(k + 1))}. Between them ${w} comes closest, with ${one(hz(w))}.`,
          work: [`$${text(F)} = 440 \\cdot 2^{(n-69)/12}$`, `$n = 69 + 12 \\cdot \\frac{\\log(${text(F)}/440)}{\\log 2} \\approx ${one(n)}$`],
          again: round((a + b) / 2, 1),
        };
      },
    },
    {
      id: "same-tune", goal: 4, std: ["MU:Cn11.0.T.Ia"], level: 1, points: 1, minutes: 1, family: "tune",
      make(r) {
        const t = r.pick(TUNES), d = r.pick([-7, -5, -4, -3, 2, 3, 4, 5, 7]), m = t.map(n => n + d), say = l => l.join(", "), i = r.int(1, 3), s = r.pick([-1, 1]);
        const wrongs = [[say(m.map((n, j) => j === i ? n + s : n)), "One note is off by 1. All of them have to move by the same number."], [say(m.map((n, j) => j === 3 ? t[3] : n)), "The last note has stayed where it was."], [say([...m].reverse()), "These are the right notes in another order."], [say(t.map((n, j) => n + d + j)), "Every note was moved by a different number. The same number has to go into all of them."], [say(t.map(n => n + (n > t[0] ? d : 0))), "The first note has stayed where it was."]];
        const o = r.options(say(m), wrongs), steps = c => nums(c).slice(1).map((n, j) => n - nums(c)[j]).join();
        return {
          ask: `A tune is written as numbers of keys: ${say(t)}. Which of these is the same tune, only ${d > 0 ? "higher" : "lower"}?`,
          ...o,
          why: `${Math.abs(d)} was ${d > 0 ? "added to" : "taken from"} every number. So all steps between the notes stay the same.`,
          again: o.choices.filter(c => steps(c) === steps(say(t))).join(" / "),
        };
      },
    },
    {
      id: "move-the-notes", goal: 4, std: ["F-LE.2", "MU:Cn11.0.T.Ia"], level: 2, points: 3, minutes: 3, family: "move",
      make(r) {
        const t = r.pick(TUNES).slice(0, 3), d = r.pick([2, 3, 4, 5, 7, 8, 9, 10]), x = round(2 ** (d / 12), 4), f = t.map(n => +hz(n).toFixed(2));
        return {
          ask: `On a music keyboard ${d} is added to every note of a tune. That multiplies each frequency by $2^{${d}/12}$, about ${text(x, 4)}. Fill in the table. Round the new hertz to whole numbers.`,
          table: [["Key", "Hertz", "New key", "New hertz"], ...t.map((n, i) => [String(n), two(f[i]), null, null])],
          blanks: t.flatMap((n, i) => [{ answer: n + d }, { answer: Math.round(f[i] * x), round: 0, within: 1 }]),
          score: [[1, "All three new keys are right."], [1, "One or two of the new frequencies are right."], [1, "All three new frequencies are right."]],
          why: `Add ${d} to each key, and multiply each frequency by ${text(x, 4)}.`,
          again: t.flatMap(n => { let k = n; for (let i = 0; i < d; i++) k++; return [k, Math.round(walk(k))]; }),
        };
      },
    },
    {
      id: "one-note-tells", goal: 4, std: ["F-LE.A.2", "SEP Using Mathematics and Computational Thinking (9-12)"], level: 3, points: 3, minutes: 3, family: "find out",
      make(r) {
        const t = r.pick(TUNES), [a, b] = r.sample(t, 2), d = r.pick([-7, -5, -4, -3, 3, 4, 5, 7, 8].filter(k => a + k !== b)), [p, q, s] = [a, a + d, b].map(n => +hz(n).toFixed(2)), w = s * q / p;
        return {
          ask: `On a music keyboard the same number was added to every note of a tune. Its first note went from ${two(p)} to ${two(q)} hertz. The next note had ${two(s)} hertz. How many hertz does it have now? Round to a whole number.`,
          number: Math.round(w), round: 0, within: 1,
          slips: [[Math.round(s + q - p), "Here the same number of hertz was added. What stays the same is the factor."], [Math.round(s * p / q), "The factor was used the wrong way around."], [Math.round(q), "This is the new frequency of the first note."]].filter(v => Math.abs(v[0] - w) > 2),
          why: `The first note was multiplied by ${two(q)} ÷ ${two(p)} = ${text(q / p, 4)}. Every note gets the same factor, and ${two(s)} × ${text(q / p, 4)} = ${text(Math.round(w))}.`,
          again: Math.round(walk(b + d)),
        };
      },
    },
    {
      id: "why-the-same", goal: 4, std: ["MU:Cn11.0.T.Ia", "F-IF.C.8b"], level: 3, points: 2, minutes: 3, family: "say why too",
      make(r) {
        const t = r.pick(TUNES), [a, b] = r.sample(t, 2).sort((p, q) => p - q), d = r.pick([2, 3, 4, 5, 6, 7, 8, 9, 10]), x = 2 ** ((b - a) / 12), f = [a, b, a + d, b + d].map(n => +hz(n).toFixed(2));
        return {
          ask: `On a music keyboard key ${a} has ${two(f[0])} hertz and key ${b} has ${two(f[1])}. Now ${d} is added to both numbers. Key ${a + d} has ${two(f[2])} hertz, and key ${b + d} has ${two(f[3])}. Why does the step between the two notes sound the same as before? Use a division.`,
          words: `The factor from one note to the other is the same: ${two(f[1])} ÷ ${two(f[0])} = ${two(x)}, and ${two(f[3])} ÷ ${two(f[2])} = ${two(x)}. Both frequencies were multiplied by the same number.`,
          score: [[1, `Divides both pairs and gets ${two(x)} twice.`], [1, "Says that equal steps are equal factors, or that both notes were multiplied by the same number."]], lines: 4,
          why: "A step sounds the same when the factor is the same. The number of hertz between the notes has grown.",
          again: [[two(f[1] / f[0]), two(f[3] / f[2])], [two(f[1] / f[0]), two(x)]],
        };
      },
    },
  ],
};
