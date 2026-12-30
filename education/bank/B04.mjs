// The questions of B04, One Press, Many Clicks.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { histogram } from "./lib.mjs";
import { trace } from "./B-figures.mjs";

const r1 = v => Math.round(v * 10 + 1e-9) / 10, r2 = v => Math.round(v * 100 + 1e-9) / 100;
const ms = v => `${v} ${v === 1 ? "millisecond" : "milliseconds"}`;
const listed = a => a.slice(0, -1).join(", ") + " and " + a.at(-1);

// A press: the moments of its changes, a multiple of `unit` apart. The first closes the contact, and so does the last.
const press = (r, touches, unit = .25, far = 3) => { const t = [0]; while (t.length < 2 * touches - 1) t.push(r2(t.at(-1) + unit * r.int(1, far))); return t; };

export default {
  lesson: "B04",
  title: "One Press, Many Clicks",
  grades: [9, 12],
  goals: [
    "Measure something that is too fast for the eye with time stamps.",
    "Draw a histogram of measured times and say what its middle and its longest value tell you.",
    "Choose how long a program waits, and defend the choice with two limits that you measured.",
    "Compare two ways to hide a bounce by what each one costs.",
  ],
  questions: [
    {
      id: "touches", goal: 1, std: ["CCC Scale, Proportion, and Quantity (9-12)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const n = r.int(3, 6), times = press(r, n), end = Math.ceil(times.at(-1) + .4);
        return {
          ask: "This is a pin during one press. It reads 0 while the contact touches. How many times does the contact touch?",
          figure: trace({ times, end, step: end > 5 ? 2 : 1 }), number: n,
          slips: [[2 * n - 1, "This counts every change. A touch is a change to 0."], [n - 1, "The last touch counts as well, the one that stays."]],
          why: "Each time the line falls to 0, the metal touches again.",
          again: times.filter((t, i) => i % 2 === 0).length,
        };
      },
    },
    {
      id: "from-the-stamps", goal: 1, std: ["CCC Scale, Proportion, and Quantity (9-12)", "3B-DA-06"], level: 2, points: 2, minutes: 2,
      make(r) {
        const n = r.pick([5, 7]), t0 = r.int(100000, 4900000), at = [t0]; while (at.length < n) at.push(at.at(-1) + r.int(6, 68));
        const s = v => (v / 100000).toFixed(5), long = (at.at(-1) - at[0]) / 100;
        return {
          ask: `Linux noted these ${n} changes of a pin during one press. How long did the contact bounce, in milliseconds?`,
          given: [["Change", "Moment, in seconds"], ...at.map((v, i) => [String(i + 1), s(v)])],
          number: long, unit: "milliseconds",
          slips: [[long / 1000, "This is in seconds. One second has 1,000 milliseconds.", "seconds"], [(at[1] - at[0]) / 100, "This is only the time from the first change to the second."]],
          why: "The bounce lasts from the first change to the last one.",
          work: [`$${s(at.at(-1))} - ${s(at[0])} = ${(long / 1000).toFixed(5)}$ seconds`, `$${(long / 1000).toFixed(5)} \\times 1,000 = ${r.n(long, 2)}$ milliseconds`],
          score: [[1, "Subtracts the first moment from the last"], [1, "Turns seconds into milliseconds"]],
          again: r2(at.slice(1).reduce((sum, v, i) => sum + (v - at[i]), 0) / 100),
        };
      },
    },
    {
      id: "between-pictures", goal: 1, std: ["CCC Scale, Proportion, and Quantity (9-12)"], level: 2, points: 2, minutes: 2,
      make(r) {
        let fps, b, x; do { fps = r.pick([30, 50, 60, 100, 120, 144]); b = r.int(8, 45) / 10; x = 1000 / fps / b; } while (x < 2 || x % 1 < .12 || x % 1 > .88);
        const all = Math.floor(x); let k = 0, t = 0; while (t + b <= 1000 / fps) { t += b; k++; }
        return {
          ask: `A game draws ${fps} pictures a second. A contact bounces for ${r.n(b, 1)} milliseconds. How many whole bounces like that fit between two pictures, one after the other?`,
          number: all,
          slips: [[all + 1, "The last one doesn't fit as a whole."], ...(Math.floor(fps / b) !== all ? [[Math.floor(fps / b), "This divides the pictures. Find the time between two of them first."]] : [])],
          why: "Find the time between two pictures first. Then divide it by the length of the bounce.",
          work: [`$1,000 \\div ${fps} = ${r.n(1000 / fps, 1)}$ milliseconds between two pictures`, `$${r.n(1000 / fps, 1)} \\div ${r.n(b, 1)} = ${r.n(r1(1000 / fps) / b, 1)}$`],
          score: [[1, "Finds the time between two pictures"], [1, "Divides it by the bounce and takes the whole number"]],
          again: k,
        };
      },
    },
    {
      id: "the-middle", goal: 2, std: ["Statistics 1.6.A", "S-ID.A.3"], level: 1, points: 1, minutes: 1,
      make(r) {
        const n = r.pick([7, 9]); let list, order; do { list = r.sample(Array.from({ length: 38 }, (_, i) => (i + 5) / 10), n); order = [...list].sort((a, b) => a - b); } while (list[n >> 1] === order[n >> 1]);
        const mid = order[n >> 1], mean = r1(list.reduce((a, b) => a + b, 0) / n);
        return {
          ask: `A switch bounced this long in ${n} presses, in milliseconds: ${listed(list.map(v => v.toFixed(1)))}. Half of the other presses are shorter than one of these, and half are longer. Which one is it?`,
          number: mid, unit: "milliseconds",
          slips: [[list[n >> 1], "This one stands in the middle of the line. Put the times in order of size first."], ...(mean !== mid && mean !== list[n >> 1] ? [[mean, "This is the average."]] : [])],
          why: `In order of size they are ${listed(order.map(v => v.toFixed(1)))}. The middle one has ${n >> 1} on each side.`,
          again: list.find(v => list.filter(w => w < v).length === list.filter(w => w > v).length),
        };
      },
    },
    {
      id: "longer-than-the-wait", goal: 2, std: ["1.5.b", "S-ID.A.1", "Statistics 1.5.A"], level: 2, points: 2, minutes: 2,
      make(r) {
        const mid = r.pick([1.2, 1.5, 1.8, 2.1]), data = []; while (data.length < 20) { const v = r2(mid * Math.exp(.5 * (r.int(-100, 100) + r.int(-100, 100)) / 90)); if (v < 5 && Math.abs(v * 2 - Math.round(v * 2)) > .03) data.push(v); }
        const cut = r.int(2, 7) / 2, over = data.filter(v => v > cut).length;
        if (over < 2 || over > 12 || over === 10) return this.make(r);
        const high = Array.from({ length: 10 }, (_, i) => data.filter(v => v >= i / 2 && v < i / 2 + .5).length);
        return {
          ask: `The histogram shows how long a switch bounced in twenty presses. A program looks away for ${r.n(cut, 1)} milliseconds after the first touch. How many of these presses still bounce when it looks again?`,
          figure: histogram({ data, edges: [0, 5, .5], name: "Length of the bounce in milliseconds", yname: "Presses" }), number: over,
          slips: [[20 - over, "These are the presses that have come to rest."], ...(high.slice(cut * 2).filter(Boolean).length !== over ? [[high.slice(cut * 2).filter(Boolean).length, "This counts the bars. Add up how high they are."]] : [])],
          why: `Add up all bars to the right of ${r.n(cut, 1)}.`,
          work: [`$${high.slice(cut * 2).filter(Boolean).join(" + ")} = ${over}$`],
          again: high.slice(cut * 2).reduce((a, b) => a + b, 0),
        };
      },
    },
    {
      id: "how-wide", goal: 2, std: ["S-ID.A.1", "Statistics 1.5.A"], level: 2, points: 1, minutes: 1,
      make(r) {
        const W = [.1, .2, .25, .5, 1, 2, 5]; let bars, long, k; do { bars = r.pick([10, 12, 15, 16, 20]); long = r.int(18, 190) / 10; k = W.findIndex(w => w * bars > long + .05); } while (k < 1 || k > 5 || Math.abs(W[k - 1] * bars - long) < .15);
        const from = Math.min(Math.max(0, k - r.int(0, 3)), W.length - 4), c = W.slice(from, from + 4);
        return {
          ask: `The longest of twenty bounces took ${r.n(long, 1)} milliseconds. Your line starts at 0 and has room for ${bars} bars of equal width. Which is the smallest width with which all twenty presses fit?`,
          choices: c.map(ms), right: c.indexOf(W[k]), keepOrder: true,
          slips: c.map(w => w === W[k] ? null : w < W[k] ? `${bars} bars of this width reach only to ${r.n(r2(w * bars), Number.isInteger(r2(w * bars)) ? 0 : 1)} milliseconds.` : "All presses fit, but a smaller width does the same."),
          why: `${bars} bars of ${W[k]} reach to ${r.n(r2(W[k] * bars), Number.isInteger(r2(W[k] * bars)) ? 0 : 1)} milliseconds, and the next smaller width stops before ${r.n(long, 1)}.`,
          again: ms(W.filter(w => long / w < bars)[0]),
        };
      },
    },
    {
      id: "longer-again", goal: 2, std: ["3B-DA-06", "S-ID.A.3"], level: 3, points: 2, minutes: 2,
      make(r) {
        let n, m; do { n = r.pick([10, 15, 20, 25, 30, 40, 50, 60]); m = r.pick([5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 80, 90, 100]); } while (100 * m % (n + m) || m > 4 * n);
        const p = 100 * m / (n + m), long = r.int(21, 88) / 10;
        return {
          ask: `A team pressed ${n} times, and the longest bounce took ${r.n(long, 1)} milliseconds. Now it presses ${m} more times in the same way. What is the chance that the longest bounce of all is a new one? Answer in percent.`,
          number: p, unit: "%",
          slips: [...(p !== 50 ? [[100 - p, "This is the chance that the longest one is among the first presses."], [50, "This is right only when both rounds have the same number of presses."]] : [[100, "A longer one can come, but nothing makes it sure."]])],
          why: `One of the ${n + m} presses is the longest, and each one is as likely as the others. ${m} of them are new.`,
          work: [`$${m} \\div (${n} + ${m}) = ${r.n(p / 100, 2)}$`],
          score: [[1, "Sees that the longest can be any of all presses"], [1, "Divides the new presses by all presses"]],
          again: Array.from({ length: n + m }, (_, i) => i).filter(i => i >= n).length / (n + m) * 100,
        };
      },
    },
    {
      id: "which-wait", goal: 3, std: ["1.5.b", "HS-PRO-TR-20", "§127.403(d)(7)(F)"], level: 2, points: 2, minutes: 2, family: "choose",
      make(r) {
        const long = r.int(18, 72) / 10, hold = r.int(38, 74), pause = r.int(41, 88), good = Math.round(long * r.int(22, 28) / 10), limit = Math.max(hold, pause) + r.int(8, 30), k = r.int(0, 3);
        const below = [r1(long * .5), r1(long * .8), r1(long + .1)], above = [limit, limit + r.int(20, 50), limit + r.int(60, 120)], waits = [...below.slice(3 - k), good, ...above.slice(0, 3 - k)];
        return {
          ask: "A team measured its switch and wants every press to count once, the quick ones too. Which wait is the best choice?",
          given: [["Measured", "Milliseconds"], ["Longest bounce of 40 presses", r.n(long, 1)], ["Shortest press", String(hold)], ["Shortest pause between two presses", String(pause)]],
          choices: waits.map(ms), right: k, keepOrder: true,
          slips: waits.map(w => w === good ? null : w < long ? "The longest bounce takes more time than that." : w < good ? "This has no room for a bounce that is a little longer." : "A quick press is over before that."),
          why: `${good} is well above ${r.n(long, 1)} and far below ${Math.min(hold, pause)}.`,
          again: ms(waits.filter(w => w > 1.5 * long && w < Math.min(hold, pause))[0]),
        };
      },
    },
    {
      id: "defend-it", goal: 3, std: ["1.5.b", "3B-DA-06", "HS-PRO-TR-20"], level: 3, points: 3, minutes: 4, family: "choose",
      make(r) {
        const long = r.int(18, 72) / 10, hold = r.int(38, 74), n = r.pick([20, 30, 40, 50]), good = Math.round(long * 2.5);
        return {
          ask: `A team pressed its switch ${n} times. The longest bounce took ${r.n(long, 1)} milliseconds, and the shortest press took ${hold}. The team says: "We wait ${r.n(long, 1)} milliseconds." What is the risk? Which wait would you take, and why?`,
          words: `The next press can bounce longer than ${r.n(long, 1)} milliseconds, and then it counts twice. I would take about ${good} milliseconds. That leaves room above the longest bounce, and it is well below the shortest press of ${hold} milliseconds.`,
          score: [[1, "Says that a later press can bounce longer and count twice"], [1, `Picks a wait with room above ${r.n(long, 1)} milliseconds`], [1, `Says that the wait stays below ${hold} milliseconds, so that quick presses count`]],
          why: "The longest one so far is no limit. The quickest finger is the limit on the other side.",
          again: [[good > 1.5 * long && good < hold, true]],
        };
      },
    },
    {
      id: "what-went-wrong", goal: 3, std: ["§127.403(d)(7)(F)", "9-12.AP.20"], level: 2, points: 2, minutes: 2,
      make(r) {
        const short = r.pick([.2, .3, .5, .8]), good = r.int(6, 15), long = r.int(9, 16) * 10, many = r.int(31, 68), few = r.int(8, 16), k = r.chance() ? 0 : 1, wait = k ? long : short, n = k ? few : many;
        const what = ["The contact was still bouncing when the wait was over", "Quick presses were over before the wait was", "The program noticed the first touch too late", "The switch closed more often than Linux can note"];
        return {
          ask: `Somebody pressed twenty times for each wait, some of them quickly. The program waits until the pin is quiet and then counts. What went wrong with the wait of ${wait} milliseconds?`,
          given: [["The program waits", "It counts"], [`${short} milliseconds`, String(many)], [`${good} milliseconds`, "20"], [`${long} milliseconds`, String(few)]],
          choices: what, right: k,
          slips: what.map((_, i) => i === k ? null : i < 2 ? (k ? "Then it would count more than twenty." : "Then it would count fewer than twenty.") : `With ${good} milliseconds the same program and the same switch gave 20.`),
          why: k ? "A press and a pause have to be longer than the wait, or the pin never gets quiet in between." : "The pin was quiet for a moment in the middle of the bounce, and the program took that for the end.",
          again: what[n > 20 ? 0 : 1],
        };
      },
    },
    {
      id: "how-late", goal: 4, std: ["9-12.AP.20"], level: 2, points: 2, minutes: 2,
      make(r) {
        const b = r.int(8, 64) / 10, w = r.pick([3, 4, 5, 6, 8, 10, 12, 15, 20]), v = r1(b + w);
        return {
          ask: `A contact bounces for ${r.n(b, 1)} milliseconds and comes to rest. A program counts as soon as the pin has been quiet for ${w} milliseconds. How long after the first touch does it count?`,
          number: v, unit: "milliseconds",
          slips: [[w, "The quiet time begins when the bounce is over."], ...(b > w ? [[r1(b - w), "The two times come one after the other, so add them."]] : [])],
          why: "The quiet time begins at the last change, and the bounce comes before it.",
          work: [`$${r.n(b, 1)} + ${w} = ${r.n(v, 1)}$`],
          again: (Math.round(b * 10) + w * 10) / 10,
        };
      },
    },
    {
      id: "count-the-counts", goal: 4, std: ["CCC Scale, Proportion, and Quantity (9-12)", "9-12.AP.20"], level: 2, points: 2, minutes: 2,
      make(r) {
        const away = r.pick([2, 3, 4, 5]), t = [0]; while (t.length < r.int(5, 7)) t.push(r1(t.at(-1) + r.int(5, 24) / 10));
        let open = -1, n = 0; const hit = []; for (const x of t) if (x >= open) { hit.push(x); n++; open = x + away; }
        if (n < 2 || n > 4 || n === t.length || t.some((x, i) => hit.some(h => Math.abs(x - h - away) < .15))) return this.make(r);
        const next = (from, k) => { const later = t.find(x => x > from + away); return later === undefined ? k : next(later, k + 1); };
        return {
          ask: `A contact touches at these moments, in milliseconds after the first touch: ${listed(t.map(v => String(v)))}. A program counts a touch and then ignores all others for ${away} milliseconds. How many times does it count this press?`,
          number: n,
          slips: [[t.length, `These are all touches. The program ignores those that come within ${away} milliseconds of one that counted.`], [1, "The contact still bounces when the program looks again."]],
          why: `It counts at ${listed(hit.map(String))}. A longer look away would make it one.`,
          score: [[1, "Counts the first touch and leaves out those that follow too soon"], [1, "Starts the time anew after each touch that counts"]],
          again: next(0, 1),
        };
      },
    },
    {
      id: "gate-or-game", goal: 4, std: ["9-12.AP.20", "HS-PRO-TR-20"], level: 2, points: 1, minutes: 1, family: "way",
      make(r) {
        const b = r.int(3, 9), w = 3 * b, s = Math.max(1, Math.floor(b / 3)), slow = r.chance(), late = r.pick([40, 50, 60, 80, 100]);
        const thing = slow ? r.pick(["A button that opens a gate", "A button that calls an elevator", "A button that starts a saw", "A button that lowers a barrier"]) : r.pick(["A button of a game controller", "A key of a music keyboard", "A button that stops a stopwatch", "A button of an arcade cabinet"]);
        const ways = [`Count at once, then look away for ${w} ms`, `Count at once, then look away for ${s} ms`, `Wait for ${w} ms of quiet, then count`, "Count every time the pin goes to 0"];
        return {
          ask: slow ? `${thing} must ignore short disturbances on its wire. It may answer up to ${late} milliseconds late. Its contacts bounce for up to ${b}. Which program fits best?` : `${thing} has to answer at once. Nothing disturbs its wire. Its contacts bounce for up to ${b} milliseconds. Which program fits best?`,
          choices: ways, right: slow ? 2 : 0,
          slips: [slow ? "A disturbance would count at once." : null, `After ${ms(s)} the contact may still bounce, and the press counts twice.`, slow ? null : "Every press would come late.", "One press would count several times."],
          why: slow ? "Waiting first ignores a short disturbance, and here the delay does no harm." : "Counting first costs no time, and the look away covers the whole bounce.",
          again: ways[slow ? ways.findIndex(x => x.startsWith("Wait")) : ways.findIndex(x => x.startsWith("Count at once") && +/(\d+) ms/.exec(x)[1] > b)],
        };
      },
    },
    {
      id: "what-it-costs", goal: 4, std: ["9-12.AP.20", "HS-PRO-TR-20"], level: 3, points: 3, minutes: 4, family: "way",
      make(r) {
        const b = r.int(12, 48) / 10, w = r.pick([5, 6, 8, 10, 12, 15, 20]);
        return {
          ask: `A game controller waits until a button has been quiet for ${w} milliseconds and counts then. Its contacts bounce for up to ${r.n(b, 1)} milliseconds. A player says that every press comes late. What would the player gain from a program that counts at the first touch? What does that program need, and what does it risk?`,
          words: `Every press would count at once and no longer up to ${r.n(r1(b + w), 1)} milliseconds late. The program has to look away for longer than the whole bounce of ${r.n(b, 1)} milliseconds, or one press counts twice. A short disturbance on the wire would count as a press.`,
          score: [[1, "Says that a press counts at once, without the bounce and the wait"], [1, "Says that the program has to look away for longer than the whole bounce"], [1, "Says that a disturbance on the wire counts as a press"]],
          why: "Both programs hide the bounce. One pays with time, and the other trusts the first touch.",
          again: [[r1(b + w), (Math.round(b * 10) + 10 * w) / 10]],
        };
      },
    },
  ],
};
