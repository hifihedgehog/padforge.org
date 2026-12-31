// The questions of H12, Eight Buttons, One Wire.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { bits } from "./lib.mjs";

const NAMES = ["A", "B", "Select", "Start", "Up", "Down", "Left", "Right"], ORDER = NAMES.join(", ");
const NTH = ["first", "second", "third", "fourth", "fifth", "sixth", "seventh", "eighth"];
const COUNT = ["no", "one", "two", "three", "four", "five", "six", "seven"];
const say = l => !l.length ? "no button" : l.length < 2 ? l[0] : l.slice(0, -1).join(", ") + " and " + l.at(-1);
const row = b => b.join(" ");
const same = (a, b) => a.join() === b.join();

// One way: a list of eight places. The other way: one number, where A is worth 128 and Right is worth 1.
const on = down => NAMES.map(n => down.includes(n) ? 1 : 0);
const seen = b => NAMES.filter((_, i) => b[i]);
const lose = (b, i) => [...b.slice(0, i), ...b.slice(i + 1), 1];
const worth = down => down.reduce((s, n) => s + 2 ** (7 - NAMES.indexOf(n)), 0);
const spread = v => v.toString(2).padStart(8, "0").split("").join(" ");
const held = v => NAMES.filter((_, i) => Math.floor(v / 2 ** (7 - i)) % 2);
// The places in front of the lost one stay. What is behind it counts double, plus the 1 that comes in.
const lost = (v, i) => { const w = 2 ** (8 - i), k = 2 ** (7 - i); return Math.floor(v / w) * w + (v % k) * 2 + 1; };

/** Buttons that two thumbs can press together: a cross never gives Up with Down or Left with Right. */
const press = (r, n, from = NAMES) => { let l; do l = r.sample(from, n); while (l.includes("Up") && l.includes("Down") || l.includes("Left") && l.includes("Right")); return NAMES.filter(k => l.includes(k)); };
/** Three wrong lists of buttons, all different from the right one. */
const wrong = (right, tries) => { const o = [], met = [right.join()]; for (const [l, why] of tries) if (l && l.length && !met.includes(l.join()) && o.length < 3) { met.push(l.join()); o.push([l, why]); } return o; };
const moved = (l, d) => { const p = l.map(n => NAMES.indexOf(n) + d); return p.every(i => i >= 0 && i < 8) ? p.map(i => NAMES[i]) : null; };
const turned = l => NAMES.filter((_, i) => l.includes(NAMES[7 - i]));
/** The same buttons with one of them changed for a neighbor, in every way there is. */
const swapped = l => [...l].reverse().flatMap(k => [1, -1].map(d => NAMES[NAMES.indexOf(k) + d]).filter(n => n && !l.includes(n)).map(n => NAMES.filter(m => m === n || l.includes(m) && m !== k)));

export default {
  lesson: "H12",
  title: "Eight Buttons, One Wire",
  grades: [6, 12],
  goals: [
    "Explain how two signals and one wire bring eight buttons to a console.",
    "Read eight bits as buttons and as one number, and write them for given buttons.",
    "Find what one lost bit does to a reading, and plan a repair.",
    "Compare a reading of 8 bits with one of 16, and say what grows and what stays.",
  ],
  questions: [
    {
      id: "which-wire", goal: 1, std: ["SC.6.CO.1.4", "1.1.d"], level: 1, points: 1, minutes: 1,
      make(r) {
        const jobs = {
          latch: ["tells the chip in the pad to copy all eight buttons", "gives one signal before the first bit of a reading", "sets the moment that a reading belongs to"],
          clock: ["tells the chip in the pad to hand out the next bit", "gives one signal for every bit of a reading", "makes the bits in the chip move up by one box"],
          data: ["carries the bits from the pad to the console", "brings the answer of the pad", "changes with the buttons that are pressed"],
        };
        const right = r.pick(Object.keys(jobs)), job = r.pick(jobs[right]), wires = ["latch", "clock", "data", "ground"];
        const about = { latch: "The latch comes once for each reading. It makes the copy.", clock: "The clock comes once for each bit. It hands them out.", data: "The data wire carries the answer. It gives no orders.", ground: "Ground is one of the two wires for power." };
        return {
          ask: `The cable of a game pad from 1985 has five wires. Which of these wires ${job}?`,
          choices: wires, right: wires.indexOf(right), slips: wires.map(w => w === right ? null : about[w]),
          why: about[right],
          few: "The cable has three signals, and each of them is asked for in three ways.",
          // The second way: who speaks on the wire, and how often in one reading.
          again: /carries|brings|changes/.test(job) ? "data" : /every bit|next bit|by one box/.test(job) ? "clock" : "latch",
        };
      },
    },
    {
      id: "next-button", goal: 1, std: ["SC.6.CO.1.4", "SC.7.PE.2.1"], level: 2, points: 1, minutes: 1,
      make(r) {
        const order = r.shuffle(NAMES), k = r.int(2, 6), right = order[k];
        const w = wrong([right], [[[order[k - 1]], `This is the last bit that arrived, the ${NTH[k - 1]} one.`], [k < 7 && [order[k + 1]], "This bit comes after the next one."], [[NAMES[k]], "This is the order of another pad. The order of this pad stands in the question."], [[order[7 - k]], "The places were counted from the end."], [[order[0]], "This bit arrived first."]]);
        const all = r.shuffle([[right, null], ...w.map(([l, s]) => [l[0], s])]);
        return {
          ask: `A pad sends one bit for each button, in this order: ${order.join(", ")}. ${COUNT[k][0].toUpperCase() + COUNT[k].slice(1)} bits of a reading have arrived. Which button does the next bit belong to?`,
          choices: all.map(a => a[0]), right: all.findIndex(a => !a[1]), slips: all.map(a => a[1]), keepOrder: true,
          why: `The next bit is the ${NTH[k]} one, and the ${NTH[k]} button in the order is ${right}.`,
          again: (() => { const chip = [...order]; for (let i = 0; i < k; i++) chip.shift(); return chip[0]; })(),
        };
      },
    },
    {
      id: "too-late", goal: 1, std: ["SC.7.PE.2.1", "SC.6.CO.1.4"], level: 2, points: 2, minutes: 2,
      make(r) {
        const down = press(r, 2), gone = r.pick(down), came = r.pick(NAMES.filter(n => !down.includes(n))), left = down.filter(n => n !== gone);
        const all = r.shuffle([[down, null], [NAMES.filter(n => left.includes(n) || n === came), "This is what is pressed at the end. The chip sends the copy that it made at the latch."], [NAMES.filter(n => down.includes(n) || n === came), `${came} was pressed after the copy was made.`], [left, `${gone} was still pressed when the copy was made.`]]);
        return {
          ask: `${say(down)} are pressed when the latch comes. While the bits travel, the player lets ${gone} go and presses ${came}. The order is ${ORDER}, and 1 means pressed. What does the console read?`,
          choices: all.map(a => row(on(a[0]))), right: all.findIndex(a => !a[1]), slips: all.map(a => a[1]), keepOrder: true,
          why: "The chip copied all buttons at the latch. What changes later has to wait for the next latch.",
          again: spread(worth(down)),
        };
      },
    },
    {
      id: "mixed", goal: 1, std: ["SC.6.CO.1.4"], level: 3, points: 3, minutes: 3,
      make(r) {
        const [x, y] = r.pick([["A", "B"], ["A", "Start"], ["B", "Start"], ["A", "Select"], ["B", "Select"], ["Select", "Start"], ["Up", "Down"], ["Up", "Left"], ["Up", "Right"], ["Down", "Left"], ["Down", "Right"], ["Left", "Right"]]), p = NAMES.indexOf(x), q = NAMES.indexOf(y), k = r.int(p + 1, q);
        // The pad without a copy looks at each button when its turn comes.
        const reads = NAMES.map((n, i) => (i < k ? [x] : [y]).includes(n) ? 1 : 0);
        return {
          ask: `A pad sends its bits in the order ${ORDER}, and 1 means pressed. When ${k === 1 ? "one bit has" : `${COUNT[k]} bits have`} arrived, the player lets ${x} go and presses ${y}. What does the console read for these two buttons if the pad copied all buttons at the start? What would it read from a pad without a copy? Explain.`,
          words: `With the copy it reads 1 for ${x} and 0 for ${y}, as it was at the latch. Without a copy it reads 1 for both, because the bit of ${x} went out before the change and the bit of ${y} after it. The player never pressed both at the same time.`,
          score: [[1, `With the copy: ${x} is 1 and ${y} is 0.`], [1, "Without the copy: both are 1."], [1, "Says that the two bits then come from different moments."]],
          why: "The copy keeps all eight bits at one moment.",
          few: "There are twelve pairs of buttons, and the change comes at one to three places.",
          again: [[reads[p], 1], [reads[q], 1], [on([x])[p], 1], [on([x])[q], 0]],
        };
      },
    },
    {
      id: "bits-to-buttons", goal: 2, std: ["2-DA-07", "6-8.DA.7", "§126.18(c)(5)(A)"], level: 1, points: 1, minutes: 1, family: "read",
      make(r) {
        const down = press(r, r.int(2, 3)), w = wrong(down, [[turned(down), "The bits were read from the right to the left. The first one is A."], [moved(down, 1), "Every button was counted one place too late."], [moved(down, -1), "Every button was counted one place too early."], ...swapped(down).map(l => [l, "One of the bits was counted at the wrong place."])]);
        const all = r.shuffle([[down, null], ...w]);
        return {
          ask: `A console reads ${row(on(down))} from its pad. The order is ${ORDER}, and 1 means pressed. Which buttons are pressed?`,
          choices: all.map(a => say(a[0])), right: all.findIndex(a => !a[1]), slips: all.map(a => a[1]), keepOrder: true,
          why: `The 1s stand at places ${say(down.map(n => String(NAMES.indexOf(n) + 1)))}.`,
          again: say(held(parseInt(on(down).join(""), 2))),
        };
      },
    },
    {
      id: "buttons-to-bits", goal: 2, std: ["2-DA-07", "3A-DA-09", "§126.18(c)(5)(A)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const down = press(r, r.int(2, 4)), v = worth(down);
        return {
          ask: `A pad sends its bits in the order ${ORDER}. 1 means pressed. ${say(down)} are pressed. Write the eight bits that the console reads.`,
          draw: bits({ places: false }), drawn: bits({ value: v, places: false, names: NAMES }), set: { bits: v },
          why: `Places ${say(down.map(n => String(NAMES.indexOf(n) + 1)))} get a 1, and all others get a 0: ${row(on(down))}.`,
          score: [[1, "Every pressed button has a 1 at its place."], [1, "All other places have a 0."]],
          again: parseInt(on(down).join(""), 2),
        };
      },
    },
    {
      id: "number-to-buttons", goal: 2, std: ["CSP DAT-1.C", "2-DA-07", "§127.672(d)(4)(B)"], level: 2, points: 2, minutes: 2, family: "read",
      make(r) {
        const down = press(r, r.int(2, 3)), v = worth(down), w = wrong(down, [[turned(down), "The worth was counted from the wrong end. A is worth 128, and Right is worth 1."], [moved(down, 1), "Every button was taken for its neighbor, which is worth half as much."], [moved(down, -1), "Every button was taken for its neighbor, which is worth twice as much."], ...swapped(down).map(l => [l, "One worth was taken from the wrong button. These buttons make another number."])]);
        const all = r.shuffle([[down, null], ...w]), parts = down.map(n => 2 ** (7 - NAMES.indexOf(n)));
        return {
          ask: `A program keeps a reading as one number. A is worth 128, B 64, Select 32, Start 16, Up 8, Down 4, Left 2 and Right 1. The number is ${v}. Which buttons are pressed?`,
          choices: all.map(a => say(a[0])), right: all.findIndex(a => !a[1]), slips: all.map(a => a[1]), keepOrder: true,
          why: `${parts.join(" + ")} = ${v}.`,
          work: (() => { let k = v; return down.map((n, i) => { const was = k; k -= parts[i]; return `${parts[i]} fits into ${was}, so ${n} is pressed. ${k || "Nothing"} ${k < 2 ? "is" : "are"} left.`; }); })(),
          again: say(held(v)),
        };
      },
    },
    {
      id: "lost-bit", goal: 3, std: ["SC.7.PE.2.1"], level: 2, points: 2, minutes: 2, family: "lost",
      make(r) {
        let b, i, tries;
        do {
          b = on(press(r, r.int(2, 3))); i = r.int(1, 5);
          tries = [[lose(b, i), null], [[...lose(b, i).slice(0, 7), 0], "The empty box at the end gets a 1, and here it has a 0."], [b[i] ? b.map((v, k) => k === i ? 0 : v) : b, b[i] ? "Here the bit became a 0. It is gone, and the others move up." : "This is what the chip holds. One bit of it is lost, and the others move up."], [lose(b, i + 1), `Here the ${NTH[i + 1]} bit is lost.`], [lose(b, i - 1), `Here the ${NTH[i - 1]} bit is lost.`]].filter((t, k, a) => a.findIndex(u => same(u[0], t[0])) === k);
        } while (tries.length < 4);
        const all = r.shuffle(tries.slice(0, 4));
        return {
          ask: `The chip in a pad holds ${row(b)}. The clock gives one pulse too many while the ${NTH[i]} bit is waiting. That bit is lost, and a 1 comes in at the end. What does the console read?`,
          choices: all.map(a => row(a[0])), right: all.findIndex(a => !a[1]), slips: all.map(a => a[1]), keepOrder: true,
          why: `The ${COUNT[i]} ${i === 1 ? "bit" : "bits"} in front of the lost one ${i === 1 ? "stays" : "stay"}. All bits behind it move up by one place.`,
          again: spread(lost(parseInt(b.join(""), 2), i)),
        };
      },
    },
    {
      id: "where-lost", goal: 3, std: ["SC.7.PE.2.1"], level: 3, points: 2, minutes: 2, family: "lost",
      make(r) {
        // The lost bit differs from both of its neighbors, so there is only one place that fits.
        let b, i;
        do { b = on(press(r, r.int(2, 4))); i = r.int(1, 6); } while (b[i] === b[i - 1] || b[i] === b[i + 1]);
        const l = lose(b, i), fits = b.map((_, k) => lose(b, k)).map((x, k) => same(x, l) ? k : -1).filter(k => k >= 0), last = b.reduce((m, v, k) => v !== l[k] ? k : m, 0);
        return {
          ask: `The chip in a pad held ${row(b)}. One clock pulse too many came, and the console read ${row(l)}. Which bit was lost? Write its place, from 1 to 8.`,
          number: i + 1,
          slips: [[8 - i, "The places were counted from the right."], [last + 1, "This is the last place that differs. Every place behind the lost bit can differ, so look for the first one."], [i, "Up to this place both rows are the same."]].filter(([v], k, a) => v !== i + 1 && a.findIndex(s => s[0] === v) === k),
          why: `The two rows are the same up to place ${i}. From place ${i + 1} on, each bit is the one that stood behind it.`,
          again: fits.length === 1 ? fits[0] + 1 : -1,
        };
      },
    },
    {
      id: "two-agree", goal: 3, std: ["SC.7.PE.2.1", "1.1.d"], level: 2, points: 2, minutes: 2,
      make(r) {
        const t = on(press(r, r.int(1, 2))), stop = r.int(3, 5), all = [];
        // Damaged readings, no two in a row the same, and then two good ones.
        do { all.length = 0; for (let k = 1; k <= 6; k++) all.push(k >= stop - 1 ? t : r.chance(.35) ? t : lose(t, r.int(0, 6))); }
        while (all.slice(0, stop - 1).some((x, k) => k && same(x, all[k - 1])) || same(all[0], all[1]) || all.findIndex((x, k) => k && same(x, all[k - 1])) !== stop - 1);
        const apart = all.findIndex((x, k) => all.slice(0, k).some(y => same(x, y)));
        return {
          ask: "A program reads the pad again and again. It stops when a reading is the same as the one before it. The table shows what the pad sends. How many readings does the program take?",
          given: [["Reading", "Bits"], ...all.map((x, k) => [String(k + 1), row(x)])], number: stop, unit: "readings",
          slips: [[stop - 1, "This is the first of the two readings that agree. The program needs the second one to compare."], [apart + 1, "This reading came up before, but the one right before it was different."], [2, "The first two readings differ, so the program has to go on."], [6, "The program stops as soon as two readings in a row are the same."]].filter(([v], k, a) => v !== stop && a.findIndex(s => s[0] === v) === k),
          why: `Readings ${stop - 1} and ${stop} are the same. No pair before them is.`,
          again: (() => { let n = 1; while (row(all[n]) !== row(all[n - 1])) n++; return n + 1; })(),
        };
      },
    },
    {
      id: "ignore-right", goal: 3, std: ["SC.7.PE.2.1"], level: 3, points: 3, minutes: 3,
      make(r) {
        const down = press(r, 2, NAMES.slice(0, 7)), b = on(down), i = r.int(0, NAMES.indexOf(down[1]) - 1), l = lose(b, i), game = seen(l), left = game.filter(n => n !== "Right");
        return {
          ask: `A lost bit always puts a 1 at the end, where Right stands. Somebody says: "Then the game can ignore Right." ${say(down)} are pressed, and the ${NTH[i]} bit is lost. The order is ${ORDER}. Does the idea repair this reading? Show the eight bits.`,
          words: `No. The chip holds ${row(b)}, and the console reads ${row(l)}. The game sees ${say(game)}. When it ignores Right, it believes that ${say(left)} ${left.length > 1 ? "are" : "is"} pressed. That is still wrong, because the bits behind the lost one moved up too.`,
          score: [[1, `Writes ${row(l)}.`], [1, `Says that ${say(left)} ${left.length > 1 ? "are" : "is"} left without Right.`], [1, "Says no, because the other bits moved up too."]],
          why: "A lost bit does two things. It adds a 1 at the end, and it moves every bit behind it.",
          again: [[row(l), spread(lost(worth(down), i))], [say(left), say(held(lost(worth(down), i) - 1))], [say(left) === say(down) ? 1 : 0, 0]],
        };
      },
    },
    {
      id: "grows-stays", goal: 4, std: ["SC.7.PE.2.1", "1.1.d"], level: 1, points: 2, minutes: 2,
      make(r) {
        const n = r.int(9, 52);
        return {
          ask: `A pad sends 8 bits through a cable with 5 wires. A newer pad works the same way and sends ${n} bits. Fill in what one reading of the newer pad takes.`,
          table: [["One reading", "Old pad", "Newer pad"], ["Bits", "8", String(n)], ["Latch signals", "1", null], ["Clock pulses", "8", null], ["Wires in the cable", "5", null]],
          blanks: [{ answer: 1 }, { answer: n }, { answer: 5 }],
          score: [[1, "One latch signal and five wires, as before."], [1, `${n} clock pulses, one for each bit.`]],
          why: "All buttons are still copied at one moment, and the bits still take turns on one wire. Only the clock has more to do.",
          again: [8 / 8, 8 + (n - 8), 2 + 2 + 1],
        };
      },
    },
    {
      id: "steps", goal: 4, std: ["F-LE.A.1b", "SC.7.PE.2.1"], level: 2, points: 2, minutes: 2, family: "steps",
      make(r) {
        const a = r.int(8, 19), b = r.int(12, 40), n = r.pick([10, 12, 14, 16, 20, 24, 32]);
        return {
          ask: `A program reads a pad. It takes ${a} steps for each bit, and ${b} more to begin and to finish. How many steps does it take for ${n} bits?`,
          number: a * n + b, unit: "steps",
          slips: [[a * n, `The ${b} steps to begin and to finish were left out.`], [(a + b) * n, `The ${b} steps come only once, and here they were counted for every bit.`], [a * 8 + b, "This is the answer for 8 bits."], n % 8 === 0 && [n / 8 * (a * 8 + b), `This is ${COUNT[n / 8]} times the answer for 8 bits. It counts the ${b} steps ${COUNT[n / 8]} times.`]].filter(Boolean).filter(([v], k, s) => v !== a * n + b && s.findIndex(x => x[0] === v) === k),
          why: `The bits take ${n} × ${a} = ${r.n(a * n)} steps. The ${b} others come once.`,
          work: [`${n} × ${a} + ${b} = ${r.n(a * n + b)}`],
          again: Array.from({ length: n }, () => a).reduce((s, k) => s + k, b),
        };
      },
    },
    {
      id: "twice", goal: 4, std: ["F-LE.A.1b", "1.1.d"], level: 3, points: 3, minutes: 4, family: "steps",
      make(r) {
        const a = r.int(8, 19), b = r.pick([10, 12, 16, 20, 24, 30]), n = r.pick([8, 10, 12]), x = a * n + b, y = a * 2 * n + b;
        return {
          ask: `A pad sends ${n} bits. The program takes ${a} steps for each bit, and ${b} more to begin and to finish. A designer doubles the number of bits and says: "Now the cable needs twice the wires, and a reading takes twice as long." Check both claims with numbers and reasons.`,
          words: `The wires stay the same, because the bits take turns on one wire. A reading took ${n} × ${a} + ${b} = ${r.n(x)} steps and now takes ${2 * n} × ${a} + ${b} = ${r.n(y)}. Twice as long would be ${r.n(2 * x)}. It is less, because the ${b} steps to begin and to finish come only once.`,
          score: [[1, "Says that the wires stay the same, because the bits take turns."], [1, `Finds ${r.n(x)} and ${r.n(y)} steps.`], [1, `Says that this is less than twice as long, because ${b} steps come only once.`]],
          why: `The clock pulses double, the wires stay, and the time grows by less than twice.`,
          again: [[2 * x - y, b], [y - x, n * a]],
        };
      },
    },
  ],
};
