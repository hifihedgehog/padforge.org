// The questions of H16, Rhythm Is a Fraction.
//
// Every length is a whole number of eighths, 8 eighths are one bar, and every question says
// so by itself, because the exam puts it beside two other subjects. `again` is the answer
// worked out a second time by another way: with the numbers and signs that stand in the
// finished text, with fractions over a common bottom, or one press after the other.
//
// Seven families. A form takes one question of each at most, so no form fills two bars or
// asks for two lengths of time.

import { Pen, figure } from "./B-figures.mjs";

const NOTE = { 8: "whole note", 4: "half note", 2: "quarter note", 1: "eighth note" }, PART = { 8: "1", 4: "1/2", 2: "1/4", 1: "1/8" };
const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"], NAMES = ["Ana", "Ben", "Eva", "Kim", "Leo", "Mia", "Sam", "Tom"];
const total = l => l.reduce((s, n) => s + n, 0), sum = l => l.map(n => PART[n]).join(" + "), eighths = l => l.map(n => `${n}/8`).join(" + ");
/** What a sum such as "1/2 + 1/8" makes, in eighths. It reads the finished text and knows nothing of the lists. */
const reads = s => s.match(/\d+(?:\/\d+)?/g).reduce((a, p) => { const [t, b = 1] = p.split("/").map(Number); return a + 8 * t / b; }, 0);
const notes = (n, k) => `${COUNT[k]} ${NOTE[n]}${k > 1 ? "s" : ""}`;

/** Every order of notes from 1/2, 1/4 and 1/8 with `from` to `to` notes, as a list of lists. */
const all = (from, to) => { let out = [], now = [[]]; for (let i = 1; i <= to; i++) { now = now.flatMap(l => [4, 2, 1].map(n => [...l, n])); if (i >= from) out = out.concat(now); } return out; };
const LISTS = all(2, 5), FULL = LISTS.filter(l => total(l) === 8), SHORT = LISTS.filter(l => total(l) === 6 || total(l) === 7), LONG = LISTS.filter(l => total(l) === 9 || total(l) === 10);
const ofSum = (n, most = 3) => LISTS.filter(l => total(l) === n && l.length <= most);

/** The bar as a strip of paper with the notes in it. The rest is empty. */
function strip(list) {
  const U = 42, H = 58, n = total(list);
  return figure(`A strip of paper is one bar. Its parts from left to right: ${list.map(p => PART[p]).join(", ")}. ${n < 8 ? "The rest is empty." : ""}`, () => {
    const f = new Pen(8 * U + 8, H + 8); let x = 4;
    f.rect(4, 4, 8 * U, H, null, "rule", 2, 0);
    for (const p of list) {
      f.rect(x, 4, p * U, H, "tint", "ink", 2, 0); const m = x + p * U / 2, [a, b] = PART[p].split("/");
      f.text(m, 21, a, { bold: true }); f.line([[m - 10, 33], [m + 10, 33]], "ink", 2); f.text(m, 46, b, { bold: true }); x += p * U;
    }
    return f;
  });
}

/** Notes in words, with their length in eighths. */
const SAID = [[2, "one quarter note"], [2, "two eighth notes"], [3, "three eighth notes"], [3, "a quarter note and an eighth note"], [4, "one half note"], [4, "two quarter notes"], [4, "four eighth notes"],
  [5, "five eighth notes"], [5, "a half note and an eighth note"], [6, "three quarter notes"], [6, "a half note and a quarter note"], [6, "six eighth notes"], [8, "one whole note"], [8, "two half notes"], [8, "four quarter notes"], [8, "eight eighth notes"]];
const WORD = { a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, eight: 8 }, LONG_IS = { whole: 8, half: 4, quarter: 2, eighth: 1 };
const long = s => [...s.matchAll(/\b(an?|one|two|three|four|five|six|eight) (whole|half|quarter|eighth) notes?/g)].reduce((t, [, k, n]) => t + WORD[k] * LONG_IS[n], 0);
const mean = s => { const v = s.match(/\d+/g).map(Number); let t = 0; for (const x of v) t += x; return t / v.length; };
const list4 = v => `${v[0]}, ${v[1]}, ${v[2]} and ${v[3]}`;
/** Four different numbers from lo to hi whose average is m. */
function four(r, m, lo, hi) { for (;;) { const v = [r.int(lo, hi), r.int(lo, hi), r.int(lo, hi)]; v.push(4 * m - total(v)); if (v[3] >= lo && v[3] <= hi && new Set(v).size === 4) return v; } }

export default {
  lesson: "H16",
  title: "Rhythm Is a Fraction",
  grades: [4, 5],
  goals: [
    "Fill a bar with notes so that their parts make exactly 1.",
    "Show that two eighth notes last as long as one quarter note.",
    "Say what a faster beat changes and what it leaves alone.",
    "Read how early or late a press was, in thousandths of a second, and find an average.",
  ],
  questions: [
    {
      id: "how-many-eighths", goal: 1, std: ["5.NF.A.1", "5.CE.2"], level: 1, points: 1, minutes: 1, family: "sum",
      make(r) {
        const l = r.pick(LISTS.filter(l => total(l) < 8 && new Set(l).size > 1)), n = total(l), g = strip(l);
        return {
          ask: "The strip is one bar of music, and it is 1 whole. The notes in it are parts. How many eighths of the bar do they fill?",
          figure: g, number: n,
          slips: [[l.length, "This is the number of notes. Say how many eighths long each note is, and add."], [8 - n, "This is the part that is still empty."], [l.reduce((s, p) => s + 8 / p, 0), "Here the bottom numbers were added. Turn each part into eighths first."]],
          why: `${eighths(l)} = ${n}/8.`,
          again: reads(g.alt.match(/right: (.+?)\. /)[1]),
        };
      },
    },
    {
      id: "what-is-missing", goal: 1, std: ["5.NF.A.1", "5.CE.2"], level: 2, points: 2, minutes: 1.5, family: "missing",
      make(r) {
        const k = r.pick([2, 3, 5]), n = 8 - k, l = r.pick(ofSum(n).filter(l => new Set(l).size > 1)), who = r.pick(NAMES);
        // The filled part is the common mistake, so it is always there. How many smaller ones come with it decides the place of the right one.
        const low = [1, 2, 3, 4].filter(v => v < k), high = [3, 4, 5, 6, 7].filter(v => v > k), j = r.int(k === 5 ? 1 : 0, Math.min(3, low.length));
        const some = (list, c) => { const must = list.filter(v => v === n); return [...must, ...r.sample(list.filter(v => v !== n), c - must.length)]; };
        const slip = v => v === n ? "This part is full already. The question asks for the rest." : v > k ? `Then the bar is ${v - k}/8 too long.` : `Then ${k - v}/8 ${k - v > 1 ? "are" : "is"} still missing.`;
        const wrongs = [...some(low, j), ...some(high, 3 - j)].map(v => [`${v}/8`, slip(v)]);
        return {
          ask: `One bar of music is 1 whole. ${who} begins a bar with ${sum(l)}. What part of the bar is missing?`,
          ...r.options(`${k}/8`, wrongs),
          why: `${sum(l)} is ${eighths(l)}, and that is ${n}/8. From ${n}/8 to 8/8 it is ${k}/8.`,
          again: `${8 - reads(sum(l))}/8`,
        };
      },
    },
    {
      id: "fill-the-rest", goal: 1, std: ["5.NF.A.1", "5.CE.2"], level: 2, points: 2, minutes: 2, family: "missing",
      make(r) {
        const rows = r.sample([2, 3, 4, 5, 6, 7], 3).map(n => r.pick(ofSum(n)));
        return {
          ask: "One bar of music is 1 whole. How many eighth notes fill the rest of each bar?",
          table: [["The bar begins with", "Eighth notes that fill the rest"], ...rows.map(l => [sum(l), null])],
          blanks: rows.map(l => ({ answer: 8 - total(l) })),
          score: [[1, "Two rows are correct."], [1, "The third row is correct too."]],
          why: `Count each beginning in eighths. ${rows.map(l => `${sum(l)} is ${total(l)}/8`).join(". ")}. A full bar has 8/8.`,
          again: rows.map(l => { let left = 8 - reads(sum(l)), k = 0; while (left > 0) { left -= 1; k++; } return k; }),
        };
      },
    },
    {
      id: "which-are-full", goal: 1, std: ["4.NF.B.3b", "§111.6(b)(3)(B)", "MA.4.FR.2.1"], level: 2, points: 2, minutes: 2, family: "full",
      make(r) {
        const k = r.pick([2, 3]), good = r.sample(FULL, k), low = r.int(1, 4 - k), bad = [...r.sample(SHORT, low), ...r.sample(LONG, 5 - k - low)], l = [...good, ...bad];
        const slip = v => total(v) < 8 ? `This makes ${total(v)}/8. ${8 - total(v)}/8 ${total(v) === 7 ? "is" : "are"} missing.` : `This makes ${total(v)}/8. That is ${total(v) - 8}/8 too much.`;
        return {
          ask: "One bar of music is 1 whole. Which bars are full? Choose all of them.",
          choices: l.map(sum), rights: good.map((_, i) => i), slips: l.map((v, i) => i < k ? null : slip(v)),
          why: `A bar is full when its parts make 8/8. ${good.map(eighths).join(" = 8/8. ")} = 8/8.`,
          again: l.map(sum).filter(s => reads(s) === 8),
        };
      },
    },
    {
      id: "repair-the-bar", goal: 1, std: ["5.NF.A.1", "4.NF.B.3b"], level: 3, points: 2, minutes: 2.5, family: "full",
      make(r) {
        const over = r.chance(), l = r.pick((over ? LONG : SHORT).filter(l => l.length > 2 && (!over || l.includes(total(l) - 8)))), n = total(l), d = Math.abs(n - 8), who = r.pick(NAMES), fixed = over ? l.filter((_, i) => i !== l.lastIndexOf(d)) : [...l, d];
        return {
          ask: `One bar of music is 1 whole. ${who} writes these notes into one bar: ${sum(l)}. What is wrong with this bar? Write one way to repair it.`,
          words: `The notes make ${n}/8. That is ${d}/8 ${over ? "too much" : "too little"}. One way is ${sum(fixed)}.`,
          score: [[1, `Says that the bar is ${d}/8 too ${over ? "long" : "short"}, or that the notes make ${n}/8.`], [1, "Gives a bar whose parts make exactly 1. There is more than one."]], lines: 3,
          why: `${eighths(l)} = ${n}/8. A full bar has 8/8.`,
          again: [[reads(sum(l)), n], [reads(sum(fixed)), 8]],
        };
      },
    },
    {
      id: "just-as-long", goal: 2, std: ["4.NF.A.1", "§117.115(b)(2)(A)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [n, what] = r.pick(SAID), twin = r.pick(SAID.filter(([m, s]) => m === n && s !== what)), wrongs = r.shuffle(SAID.filter(([m]) => m !== n)).map(([m, s]) => [s, `This is ${m}/8 of a bar. ${what[0].toUpperCase() + what.slice(1)} ${/ and |s$/.test(what) ? "are" : "is"} ${n}/8.`]);
        const o = r.options(twin[1], wrongs);
        return {
          ask: `A bar of music has four beats. Which of these lasts just as long as ${what}?`,
          ...o,
          why: `A half note is 4/8 of the bar, a quarter note 2/8, an eighth note 1/8. Both make ${n}/8.`,
          again: o.choices.filter(s => long(s) === long(what)).join(" / "),
        };
      },
    },
    {
      id: "take-out-put-in", goal: 2, std: ["4.NF.A.1"], level: 2, points: 1, minutes: 1,
      make(r) {
        const pairs = SAID.filter(([n]) => n % 2 === 0).flatMap(([n, s]) => [4, 2, 1].filter(m => m < n && !s.includes(NOTE[m]) && n % m === 0).map(m => [n, s, m])), [n, what, m] = r.pick(pairs), who = r.pick(NAMES);
        let k = 0; for (let left = long(what); left > 0; left -= long(`one ${NOTE[m]}`)) k++;
        return {
          ask: `${who} takes ${what} out of a bar and fills the gap with ${NOTE[m]}s. How many ${NOTE[m]}s does it take?`,
          number: n / m,
          slips: [[n, m > 1 ? `The gap is ${n} eighths long. One ${NOTE[m]} is ${m} eighths long.` : ""], [n / m / 2, "That fills only half of the gap."], [2 * n / m, "That is twice as long as the gap."]].filter(s => s[1] && s[0] % 1 === 0),
          why: `The gap is ${n}/8 of the bar. ${n / m} times ${m}/8 is ${n}/8.`,
          again: k,
        };
      },
    },
    {
      id: "same-and-different", goal: 2, std: ["4.NF.A.1", "MU:Pr4.2.4"], level: 3, points: 2, minutes: 2.5, family: "say why",
      make(r) {
        const [n, k, m] = r.pick([[4, 2, 2], [2, 2, 1], [4, 4, 1], [8, 2, 4], [8, 4, 2]]), [a, b] = r.sample(NAMES, 2), one = `one ${NOTE[n]}`, many = notes(m, k), p = n === 8 ? "the whole bar" : `${PART[n]} of the bar`;
        return {
          ask: `In a bar of music ${a} plays ${one}. ${b} plays ${many} at the same speed. What is the same? What is different?`,
          words: `Both last just as long, ${p}. ${a} plays one long sound, and ${b} plays ${COUNT[k]} shorter ones.`,
          score: [[1, "Says that both last just as long, or names the same part of the bar."], [1, `Says that ${a} plays one sound and ${b} plays ${COUNT[k]}.`]], lines: 3,
          why: `${notes(m, k)[0].toUpperCase() + many.slice(1)} make ${k * m}/8, and ${one} is ${n}/8. The sum is the same, the rhythm is new.`,
          again: [[long(one), long(many)], [k * m, n]],
        };
      },
    },
    {
      id: "how-many-seconds", goal: 3, std: ["MP2", "MU:Cn11.1.4"], level: 2, points: 2, minutes: 2, family: "time",
      make(r) {
        // These four speeds give whole seconds for every length.
        const b = r.pick([30, 40, 120, 240]), beats = r.pick([2, 4, 8, 12, 16, 20, 24, 28, 32, 36, 40].filter(k => k * 60 / b > 1)), v = 60 / b, one = { 240: "1/4", 120: "1/2" }[b] ?? String(v), what = beats === 2 ? "one half note, which lasts two beats," : beats === 4 ? "one bar" : `${{ 8: "two", 12: "three", 16: "four", 20: "five", 24: "six", 28: "seven", 32: "eight", 36: "nine", 40: "ten" }[beats]} bars`;
        let t = 0; for (let i = 0; i < beats; i++) t += v;
        return {
          ask: `A bar of music has four beats. At 60 beats a minute, one beat takes 1 second. How many seconds ${beats > 4 ? "do" : "does"} ${what} take at ${b} beats a minute?`,
          number: beats * v,
          slips: [[beats, "This is the time at 60 beats a minute."], [v, "This is the time of one beat."], [beats * b / 60, b > 60 ? "More beats in a minute means that each beat is shorter." : "Fewer beats in a minute means that each beat is longer."], ...(beats > 4 ? [[4 * v, "This is the time of one bar."]] : [])],
          why: `60 seconds hold ${b} beats, so one beat takes ${one} ${v < 1 ? "second" : "seconds"}. Then ${beats} beats take ${beats} × ${one} = ${beats * v} seconds.`,
          again: t,
        };
      },
    },
    {
      id: "what-part-now", goal: 3, std: ["MP2", "4.NF.A.1"], level: 1, points: 1, minutes: 1, family: "part",
      make(r) {
        const n = r.pick([2, 4, 8]), [k, how] = r.pick([[2, "twice"], [3, "three times"], [4, "four times"]]), who = r.pick(NAMES);
        const wrongs = [[`1/${n * k}`, "This is the note's part of the slow bar. The fast bar is shorter too."], ...[2, 3, 4, 6, 8].filter(m => m !== n && m !== n * k).map(m => [`1/${m}`, `The bar still has ${n} notes of the same length, and not ${m}.`])];
        return {
          ask: `A bar of music has ${COUNT[n]} notes of the same length. ${who} plays the whole bar ${how} as fast. What part of the fast bar is one note?`,
          ...r.options(`1/${n}`, wrongs),
          why: `Every note gets shorter, and the bar gets shorter too. There are still ${COUNT[n]} notes of the same length in it.`,
          again: `1/${Math.round((4 / k) / (4 / n / k))}`,
        };
      },
    },
    {
      id: "now-they-are-shorter", goal: 3, std: ["MP2", "MU:Cn11.1.4"], level: 3, points: 2, minutes: 2.5, family: "say why",
      make(r) {
        const [who, other] = r.sample(NAMES, 2), [n, m, how] = r.pick([[2, 1, "twice"], [4, 2, "twice"], [4, 1, "four times"]]), slow = 8 / n;
        return {
          ask: `${who} plays a bar of ${notes(n, slow)}, and then the whole bar again ${how} as fast. ${other} says: "Now they are ${NOTE[m]}s." Is that true? Say why.`,
          words: `No. Each note takes less time, but the bar takes less time too. There are still ${COUNT[slow]} notes in it, so each one is still ${PART[n]} of the bar, a ${NOTE[n]}.`,
          score: [[1, "Says no."], [1, `Says that the bar gets shorter too, or that each note is still ${PART[n]} of its bar.`]], lines: 3,
          why: "A faster beat changes the seconds. The parts of the bar stay as they are.",
          again: [[slow * n, 8], [8 / slow, n]],
        };
      },
    },
    {
      id: "closest-press", goal: 4, std: ["MP6"], level: 1, points: 1, minutes: .5,
      make(r) {
        const v = r.sample(Array.from({ length: 81 }, (_, i) => i + 8), 4), least = Math.min(...v), ends = r.shuffle(["late", "early", "late", "early"]), c = v.map((x, i) => `${x} ${ends[i]}`);
        let best = 0; c.forEach((s, i) => { if (parseInt(s) < parseInt(c[best])) best = i; });
        return {
          ask: "A music game says how early or late four presses were, in thousandths of a second. Which press was the closest to the beat?",
          choices: c, right: v.indexOf(least), keepOrder: true,
          slips: v.map((x, i) => x === least ? null : x === Math.max(...v) ? "This one was the farthest away. The number says how far off a press was." : `${x} is farther away than ${least}. It makes no difference whether a press is early or late.`),
          why: `The number says how far off a press was. ${least} is the smallest one.`,
          again: c[best],
        };
      },
    },
    {
      id: "average-of-four", goal: 4, std: ["MP6"], level: 2, points: 2, minutes: 2,
      make(r) {
        const m = r.int(15, 48), v = four(r, m, 5, 80), t = total(v), s = [...v].sort((a, b) => a - b), ask = `Four presses in a music game were off by ${list4(v)} thousandths of a second. How many thousandths of a second is the average?`;
        return {
          ask, number: m,
          slips: [[t, "This is the sum. Divide it by 4, because there are four presses."], [t / 2, "Here the sum was divided by 2. There are four presses."], [(s[0] + s[3]) / 2, "This is the middle between the smallest and the largest number. All four count."], [(s[1] + s[2]) / 2, "This is the middle of the list. For the average, add all four and divide by 4."]],
          why: `${v.join(" + ")} = ${t}, and ${t} ÷ 4 = ${m}.`,
          again: mean(ask),
        };
      },
    },
    {
      id: "which-round", goal: 4, std: ["MP6"], level: 3, points: 3, minutes: 4, family: "rounds",
      make(r) {
        const m = r.int(16, 40), d = r.pick([-6, -5, -4, -3, 3, 4, 5, 6]), who = r.pick(NAMES), a = four(r, m, 5, 70), b = four(r, m + d, 5, 70), best = d > 0 ? 1 : 2;
        return {
          ask: `${who} plays two rounds of a music game, four presses each. Round 1 was off by ${list4(a)} thousandths of a second, round 2 by ${list4(b)}. Which round was closer to the beat on average? Show how you know.`,
          words: `Round ${best}. Round 1: ${a.join(" + ")} = ${4 * m}, and ${4 * m} ÷ 4 = ${m}. Round 2: ${b.join(" + ")} = ${4 * (m + d)}, and ${4 * (m + d)} ÷ 4 = ${m + d}.`,
          score: [[1, `The average of round 1 is ${m}.`], [1, `The average of round 2 is ${m + d}.`], [1, `Names round ${best}, or the round with the student's own smaller average.`]], lines: 4,
          why: "The smaller average is closer to the beat, because the numbers say how far off the presses were.",
          again: [[mean(list4(a)), m], [mean(list4(b)), m + d], [mean(list4(a)) < mean(list4(b)) ? 1 : 2, best]],
        };
      },
    },
  ],
};
