// The questions of H13, Time Is a Number.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.

const LINE = ["F-LE.B.5", "F-LE.A.1b"], RULE = ["F-BF.A.1a", "F-LE.A.1b"], COUNT = ["HS-SYS-HW-30"], BITS = ["3A-DA-09"];
const clean = v => +v.toFixed(6);
/** Rounds of a loop in a time, counted one after the other. */
const rounds = (time, loop) => { let n = 0, t = loop; while (t <= time + 1e-9) { n++; t += loop; } return n; };
/** The line through two points, read at x. */
const through = (x, [x1, y1], [x2, y2]) => y1 + (y2 - y1) * (x - x1) / (x2 - x1);
/** Slips of a number answer: no value twice, none that is the answer. */
const slips = (right, list) => list.filter(([v], i, a) => Number.isFinite(v) && Math.abs(v - right) > 1e-9 && a.findIndex(q => Math.abs(q[0] - v) < 1e-9) === i);

export default {
  lesson: "H13",
  title: "Time Is a Number",
  grades: [9, 12],
  goals: [
    "Write the time of a reading as a linear function of the resistance, and say what its two numbers mean.",
    "Find what a loop counts in a given time, and explain why a faster computer counts more for the same stick.",
    "Turn a count into a place from 0 to 255 with calibration, on one line or on two.",
    "Find a number from 0 to 255 with eight questions, and say why eight are enough.",
  ],
  questions: [
    {
      id: "two-numbers", goal: 1, std: LINE, level: 1, points: 1, minutes: 1, family: "meaning",
      make(r) {
        const start = r.pick([12, 18, 24, 30, 36, 45]), slope = r.pick([5, 7, 9, 11, 13]), first = r.chance();
        const all = r.shuffle([
          ["the time when the stick's resistance is 0", first ? null : `This is the ${start}. With R = 0 only the ${start} is left.`],
          ["the time that every kilohm adds", first ? `This is the ${slope}. It is multiplied by R.` : null],
          ["the time at the largest resistance", "That is the value of the whole rule at the largest R."],
          ["the resistance that is in the stick", "The resistance is R. Both numbers of the rule belong to the time."],
        ]);
        return {
          ask: `The time of a reading is time = ${start} + ${slope} × R, in microseconds, with R in kilohms. What does the ${first ? start : slope} tell you?`,
          choices: all.map(a => a[0]), right: all.findIndex(a => !a[1]), slips: all.map(a => a[1]), keepOrder: true,
          why: first ? `At R = 0 the rule gives ${start} + 0 = ${start}.` : `One kilohm more makes the time ${slope} microseconds longer.`,
          // The second way: change R by one and see which number that is, or set it to 0.
          again: (() => { const f = R => start + slope * R; return (first ? f(0) : f(8) - f(7)) === f(0) ? "the time when the stick's resistance is 0" : "the time that every kilohm adds"; })(),
        };
      },
    },
    {
      id: "rule-from-table", goal: 1, std: RULE, level: 2, points: 2, minutes: 2, family: "rule",
      make(r) {
        const step = r.pick([10, 20, 25, 50]), slope = r.int(3, 14), start = r.int(8, 48), ks = [0, 1, 2, 3].map(i => i * step), t = ks.map(k => start + slope * k);
        const say = (a, b) => `time = ${r.n(a)} + ${r.n(b)} × R`, o = r.options(say(start, slope), [
          [say(start, slope * step), `${r.n(slope * step)} is what ${step} kilohms add, not one.`.replace(", not one", " together")],
          [say(slope, start), "The two numbers changed places."],
          [say(0, slope), `At 0 kilohms this rule gives 0, and the table says ${start}.`],
          [say(t[1], slope), `The table starts at 0 kilohms with ${start}.`],
          [say(start, slope + start), "The start was added to the slope."],
        ]);
        return {
          ask: "The table shows the time of a reading for four resistances. Which rule fits, with R in kilohms and the time in microseconds?",
          given: [["Resistance in kilohms", ...ks.map(String)], ["Time in microseconds", ...t.map(v => r.n(v))]],
          ...o,
          why: `At 0 the time is ${start}. Each step of ${step} kilohms adds ${r.n(slope * step)}, so one kilohm adds ${r.n(slope * step)} ÷ ${step} = ${slope}.`,
          again: say(through(0, [ks[1], t[1]], [ks[3], t[3]]), (t[3] - t[2]) / (ks[3] - ks[2])),
        };
      },
    },
    {
      id: "back-to-place", goal: 1, std: RULE, level: 2, points: 2, minutes: 2, family: "rule",
      make(r) {
        const start = r.pick([12, 18, 24, 30, 42]), slope = r.pick([4, 5, 8, 11, 12]), k = r.int(12, 95), t = start + slope * k;
        return {
          ask: `The time of a reading is time = ${start} + ${slope} × R, in microseconds, with R in kilohms (kΩ). A reading takes ${r.n(t)} microseconds. Find R.`,
          number: k, unit: "kΩ",
          slips: slips(k, [[+(t / slope).toFixed(1), `The ${start} was not taken off first.`], [+(t / (start + slope)).toFixed(1), `The ${start} doesn't grow with R, so it can't be added to the ${slope}.`], [t - start, `This is what the stick adds in microseconds. Divide it by ${slope}.`]]),
          why: `${r.n(t)} − ${start} = ${r.n(t - start)}, and ${r.n(t - start)} ÷ ${slope} = ${k}.`,
          again: (() => { let R = 0; while (start + slope * R < t) R++; return R; })(),
        };
      },
    },
    {
      id: "twice", goal: 1, std: LINE, level: 3, points: 3, minutes: 3, family: "meaning",
      make(r) {
        const start = r.pick([24, 30, 36, 48, 60]), slope = r.pick([6, 8, 10, 11, 12]), k = r.pick([20, 25, 30, 35, 40, 45]), a = start + slope * k, b = start + slope * 2 * k;
        return {
          ask: `The time of a reading is time = ${start} + ${slope} × R, in microseconds, with R in kilohms. Somebody says: "Twice the resistance takes twice the time." Test the claim with ${k} and ${2 * k} kilohms, and explain what you find.`,
          lines: 4,
          words: `${start} + ${slope} × ${k} = ${r.n(a)} and ${start} + ${slope} × ${2 * k} = ${r.n(b)}. Twice ${r.n(a)} would be ${r.n(2 * a)}, so the claim is false. Only the part ${slope} × R doubles. The ${start} microseconds are there once in each reading, whatever the stick does.`,
          score: [[1, `Finds ${r.n(a)} and ${r.n(b)}.`], [1, `Compares ${r.n(b)} with ${r.n(2 * a)} and says that the claim is false.`], [1, `Says that the ${start} doesn't double.`]],
          why: "A line that doesn't begin at 0 doesn't double when R doubles.",
          again: [[2 * a - b, start], [b - a, slope * k]],
        };
      },
    },
    {
      id: "rounds", goal: 2, std: COUNT, level: 1, points: 1, minutes: 1, family: "count",
      make(r) {
        const loop = r.pick([3, 4, 6, 7, 8, 9]), n = r.int(21, 95), t = clean(n * loop + r.int(1, loop * 10 - 5) / 10);
        return {
          ask: `A timer runs for ${r.n(t, 1)} microseconds. One round of a loop takes ${loop} microseconds, and only finished rounds count. What does the loop count?`,
          number: n,
          slips: slips(n, [[n + 1, "The last round isn't finished when the timer stops."], [Math.round(t * loop), "The time was multiplied. Ask how often a round fits into it."], [+(t / loop).toFixed(2), "Only whole rounds count."]]),
          why: `${r.n(t, 1)} ÷ ${loop} = ${r.n(t / loop)}, and only whole rounds count.`,
          again: rounds(t, loop),
        };
      },
    },
    {
      id: "same-stick", goal: 2, std: COUNT, level: 2, points: 1, minutes: 1,
      make(r) {
        const k = r.int(2, 9), n = r.int(24, 88), word = ["", "", "two", "three", "four", "five", "six", "seven", "eight", "nine"][k];
        const all = r.shuffle([
          [`The time is the same, and the count is about ${r.n(n * k)}.`, null],
          [`The time is ${word} times as long, and the count is ${n}.`, "The time comes from the stick and the card. A faster computer doesn't change it."],
          [`The time and the count are the same, and the count is ${n}.`, "In the same time a faster loop gets around more often."],
          [`The time is the same, and the count is about ${r.n(n / k, 0)}.`, "A shorter round fits into the time more often and not less often."],
        ]);
        return {
          ask: `A computer counts ${n} rounds to read a joystick. Another one needs ${["", "", "half", "a third", "a fourth", "a fifth", "a sixth", "a seventh", "an eighth", "a ninth"][k]} of the time for a round. It reads the same stick in the same place. What does it find?`,
          choices: all.map(a => a[0]), right: all.findIndex(a => !a[1]), slips: all.map(a => a[1]), keepOrder: true,
          why: `The time belongs to the stick. In that time the faster loop gets around ${word} times as often.`,
          again: `The time is the same, and the count is about ${r.n(rounds(n * 60, 60 / k))}.`,
        };
      },
    },
    {
      id: "two-counters", goal: 2, std: COUNT, level: 2, points: 2, minutes: 3, family: "count",
      make(r) {
        const [slow, fast] = r.pick([[10, 4], [12, 5], [8, 3], [9, 2], [10, 3], [12, 4]]), start = r.pick([21, 25, 26, 27, 29, 31]), slope = r.pick([9, 10, 11, 13]), k = r.pick([20, 30, 40, 50, 60, 70, 80, 90]), a = start, b = start + slope * k, q = (t, l) => Math.floor(t / l + 1e-9);
        return {
          ask: `The time of a reading is time = ${start} + ${slope} × R, in microseconds, with R in kilohms. One round takes ${slow} microseconds on computer A and ${fast} on computer B. Only finished rounds count. Fill in the table.`,
          table: [["R in kilohms", "Time", "Count of A", "Count of B"], ["0", r.n(a), null, null], [String(k), null, null, null]],
          blanks: [{ answer: q(a, slow) }, { answer: q(a, fast) }, { answer: b }, { answer: q(b, slow) }, { answer: q(b, fast) }],
          score: [[1, `The time is ${r.n(b)} microseconds.`], [1, "All four counts are right."]],
          why: `Each count is the time divided by the time of one round, without the rest.`,
          again: [rounds(a, slow), rounds(a, fast), Array.from({ length: k }, () => slope).reduce((s, v) => s + v, start), rounds(b, slow), rounds(b, fast)],
        };
      },
    },
    {
      id: "wrong-computer", goal: 2, std: COUNT, level: 3, points: 3, minutes: 3,
      make(r) {
        const slow = r.pick([8, 10, 12]), times = r.pick([3, 4, 5]), fast = slow / times, loops = r.int(38, 60), t = loops * slow, least = r.int(2, 5), most = 2 * loops - least, seen = rounds(t, fast), word = { 3: "three", 4: "four", 5: "five" }[times];
        return {
          ask: `A game counts rounds to read a joystick. From its slow computer it knows three counts: ${least} is left, ${loops} is the middle, ${most} is right. On a new computer a round takes one ${{ 3: "third", 4: "fourth", 5: "fifth" }[times]} of the time. Nobody touches the stick. What does the game believe, and why? How can the player mend it?`,
          lines: 4,
          words: `The stick takes the same time as before, but the new computer gets around ${word} times as often and counts about ${r.n(seen)}. That is more than ${most}, so the game believes that the stick is as far right as it goes. The player saves new counts for left, middle and right.`,
          score: [[1, `Says that the count is about ${r.n(seen)}, ${word} times as large.`], [1, `Says that the game sees far right, because ${r.n(seen)} is more than ${most}.`], [1, "Says that new counts have to be saved, or calibrated."]],
          why: "The count belongs to the stick and to the computer. The game knows only the counts of the old one.",
          again: [[seen, loops * times], [seen > most ? 1 : 0, 1], [clean(t / fast), clean(loops * times)]],
        };
      },
    },
    {
      id: "share", goal: 3, std: ["F-BF.A.1a", "HS-SYS-HW-30"], level: 2, points: 2, minutes: 2, family: "one-line",
      make(r) {
        const least = r.int(4, 19), range = r.pick([20, 25, 40, 50, 75, 80, 100, 120]), q = r.pick([.2, .3, .4, .6, .7, .8]), n = clean(least + range * q), most = least + range;
        if (!Number.isInteger(n)) return this.make(r);
        return {
          ask: `At a steady speed a person counts ${least} in a short time, ${most} in a long time and ${n} in an unknown time. How far is the unknown time on the way from the short to the long one? Give a number from 0 to 1 and round to two decimals.`,
          number: q, round: 2,
          slips: slips(q, [[clean(n / most), `The least count was not taken off. With this rule the short time would get ${r.n(least / most)} in place of 0.`], [clean((n - least) / most), "The least count was taken off above the line and has to be taken off below it too."], [clean((most - n) / range), "This is the way that is left to the long time."]]),
          why: `(${n} − ${least}) ÷ (${most} − ${least}) = ${n - least} ÷ ${range} = ${r.n(q)}.`,
          again: through(n, [least, 0], [most, 1]),
        };
      },
    },
    {
      id: "place", goal: 3, std: ["F-BF.A.1a", "HS-SYS-HW-30"], level: 2, points: 2, minutes: 2, family: "one-line",
      make(r) {
        const least = r.int(3, 18), most = least + r.pick([90, 100, 110, 120, 150, 180, 200]), n = r.int(least + 15, most - 12), p = 255 * (n - least) / (most - least);
        if (Math.abs(p % 1 - .5) < .02) return this.make(r);
        return {
          ask: `A joystick counts ${least} in the left corner and ${most} in the right one. On one line from 0 to 255, which place belongs to the count ${n}? Round to a whole number.`,
          number: p, round: 0,
          slips: slips(p, [[clean(255 * n / most), `The least count was not taken off. The left corner would not be 0.`], [clean(255 * (n - least) / most), `Below the line stands ${most} − ${least}, the way from corner to corner.`], [clean(100 * (n - least) / (most - least)), "This is the place in percent. The game counts from 0 to 255."]]),
          why: `255 × (${n} − ${least}) ÷ (${most} − ${least}) = ${r.n(p, 1)}, which rounds to ${r.n(p, 0)}.`,
          again: through(n, [least, 0], [most, 255]),
        };
      },
    },
    {
      id: "two-lines", goal: 3, std: ["F-BF.A.1a", "HS-SYS-HW-30"], level: 3, points: 2, minutes: 2,
      make(r) {
        const least = r.int(3, 12), left = r.pick([32, 40, 64, 80]), right = r.pick([32, 50, 60, 64].filter(v => v !== left)), mid = least + left, most = mid + right, up = r.chance(), n = up ? mid + r.int(8, right - 6) : least + r.int(8, left - 6);
        const p = up ? 128 + 127 * (n - mid) / right : 128 * (n - least) / left, one = 255 * (n - least) / (most - least);
        if (Math.abs(p % 1 - .5) < .02 || Math.round(p) === Math.round(one)) return this.make(r);
        return {
          ask: `A joystick counts ${least} in the left corner, ${mid} at rest and ${most} in the right corner. The game uses two lines: from place 0 to 128 left of the rest, and from 128 to 255 right of it. Which place belongs to the count ${n}? Round to a whole number.`,
          number: p, round: 0,
          slips: slips(p, [[clean(one), "This is the place on one line from corner to corner. It doesn't know where the stick rests."], up ? [clean(127 * (n - mid) / right), "The 128 places left of the rest have to be added."] : [clean(255 * (n - least) / left), "Left of the rest the places go up to 128 and not to 255."], up ? [clean(128 + 127 * (n - least) / right), `Right of the rest, begin to count at ${mid}.`] : [clean(128 * n / mid), `The left corner counts ${least}, so take that off first.`]]),
          why: up ? `${n} is above ${mid}, so the place is 128 + 127 × (${n} − ${mid}) ÷ ${right} = ${r.n(p, 1)}.` : `${n} is below ${mid}, so the place is 128 × (${n} − ${least}) ÷ ${left} = ${r.n(p, 1)}.`,
          again: up ? through(n, [mid, 128], [most, 255]) : through(n, [least, 0], [mid, 128]),
        };
      },
    },
    {
      id: "speed-drops-out", goal: 3, std: ["F-BF.A.1a", "SEP Using Mathematics and Computational Thinking (9-12)"], level: 3, points: 3, minutes: 3, family: "one-line",
      make(r) {
        const [a, b, u] = r.pick([[4, 14, 9], [5, 15, 11], [6, 16, 9], [5, 25, 17], [4, 24, 10], [8, 18, 12], [6, 26, 20]]), [v, w] = r.pick([[1, 2], [1, 3], [2, 3], [2, 5], [1, 4], [3, 4]]), q = (u - a) / (b - a), one = [a, b, u].map(t => t * v), two = [a, b, u].map(t => t * w), row = l => `${l[0]}, ${l[1]} and ${l[2]}`;
        return {
          ask: `Two people count silently, each at a steady speed, for a short, a long and an unknown time. Person 1 counts ${row(one)}, person 2 counts ${row(two)}. Work out for both how far the unknown time is on the way from the short to the long one. Why do the counts differ, and why do the two answers agree?`,
          lines: 4,
          words: `Person 1: (${one[2]} − ${one[0]}) ÷ (${one[1]} − ${one[0]}) = ${r.n(q)}. Person 2: (${two[2]} − ${two[0]}) ÷ (${two[1]} − ${two[0]}) = ${r.n(q)}. Whoever counts faster gets a larger number in all three rounds. The same factor stands above and below the line, so it cancels.`,
          score: [[1, `Finds ${r.n(q)} for both.`], [1, "Says that the counts differ because the speeds differ."], [1, "Says that the speed is a factor above and below the line and cancels."]],
          why: "A share of the way has no speed in it.",
          again: [[clean(through(one[2], [one[0], 0], [one[1], 1])), clean(q)], [clean(through(two[2], [two[0], 0], [two[1], 1])), clean(q)]],
        };
      },
    },
    {
      id: "best-question", goal: 4, std: BITS, level: 1, points: 1, minutes: 1, family: "halving",
      make(r) {
        const size = r.pick([16, 32, 64, 128]), low = size * r.int(1, 256 / size - 2), high = low + size - 1, mid = low + size / 2;
        const o = r.options(mid, [[low + 1, "A no would find the number at once, but a yes would leave almost all of them."], [high, "A yes would find the number at once, but a no would leave almost all of them."], [low + size / 4, "A yes would leave three quarters of the numbers."], [low + size * 3 / 4, "A no would leave three quarters of the numbers."], [size / 2, "This is how many numbers should be left, and not the place where to cut."], [low + high, "The two ends were added. The middle is half of that."], [128, `This is the middle of 0 to 255. Here the numbers run from ${low} to ${high}.`]].filter(([v]) => v !== mid), { d: 0 });
        return {
          ask: `You look for a number and know that it lies from ${low} to ${high}. You ask: "Is it at x or higher?" Which x halves what is left, whatever the answer is?`,
          ...o,
          why: `From ${low} to ${mid - 1} there are ${size / 2} numbers, and from ${mid} to ${high} there are ${size / 2}.`,
          again: (() => { let x = low; while (x - low < high - x + 1) x++; return r.n(x, 0); })(),
        };
      },
    },
    {
      id: "answers-to-place", goal: 4, std: BITS, level: 2, points: 2, minutes: 2, family: "halving",
      make(r) {
        let p; do p = r.int(20, 235); while (p % 8 === 0); const bits = p.toString(2).padStart(8, "0").split("").map(Number);
        return {
          ask: `A stick stands at a place from 0 to 255. A console asks eight times "Is it at this place or higher?", first at 128, and each question halves what is left. The answers are ${bits.map(b => b ? "yes" : "no").join(", ")}. Where does the stick stand?`,
          number: p,
          slips: slips(p, [[255 - p, "Yes and no changed places. A yes means at this place or higher."], [parseInt([...bits].reverse().join(""), 2), "The answers were read from the end. The first one is worth 128."], [bits.reduce((s, b) => s + b, 0), "This is how many answers are yes. Each yes is worth another number."]]),
          why: `Each yes adds what it is worth: ${bits.map((b, i) => b ? 2 ** (7 - i) : 0).filter(Boolean).join(" + ")} = ${p}.`,
          // The second way: play the game and look at what is left.
          again: (() => { let lo = 0, hi = 256; for (const b of bits) { const m = (lo + hi) / 2; if (b) lo = m; else hi = m; } return lo; })(),
        };
      },
    },
  ],
};
