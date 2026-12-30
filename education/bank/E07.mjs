// The questions of E07, Eight Switches, One Number.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { bits, text } from "./lib.mjs";

const PLACES = [128, 64, 32, 16, 8, 4, 2, 1];
// Eight switches as text, in two halves of four.
const eight = v => { const s = PLACES.map(p => v & p ? "1" : "0").join(""); return s.slice(0, 4) + " " + s.slice(4); };
// The way back without any bit operation: double and add.
const worth = s => [...s.replace(/\s/g, "")].reduce((n, b) => 2 * n + (b === "1" ? 1 : 0), 0);
const parts = v => PLACES.filter(p => v & p);
const add = v => parts(v).join(" + ") || "0";
const back = v => worth([...eight(v).replace(" ", "")].reverse().join(""));
// A number with `lo` to `hi` switches on.
const some = (r, lo, hi, from = 1, to = 255) => { const o = []; for (let v = from; v <= to; v++) { const n = parts(v).length; if (n >= lo && n <= hi) o.push(v); } return r.pick(o); };
const HEX = "0123456789ABCDEF";
const hex = v => HEX[Math.floor(v / 16)] + HEX[v % 16];
const enough = n => { let b = 0; while (2 ** b < n) b++; return b; };
const doubled = n => "2" + " × 2".repeat(n - 1);

export default {
  lesson: "E07",
  title: "Eight Switches, One Number",
  grades: [6, 8],
  goals: [
    "Turn eight buttons into one number from 0 to 255, and back.",
    "Show the same byte as switches, as a number, in hex and as a letter.",
    "Find how many bits are enough for a number of positions.",
    "Use a mask to check one button inside a byte.",
  ],
  questions: [
    {
      id: "switches-to-number", goal: 1, std: ["2-DA-07", "6.EE.A.1", "§126.18(c)(5)(A)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const v = some(r, 2, 4, 9);
        return {
          ask: "Eight buttons are eight switches. 1 means pressed. Which number do they make?",
          figure: bits({ value: v }), number: parts(v).reduce((s, p) => s + p, 0),
          slips: [
            [back(v), "The switches were read from the right to the left."],
            [parts(v).length, "The pressed buttons were counted. Each one has a worth of its own."],
            [255 - v, "The worth of the buttons that are up was added."],
          ],
          why: "Add the worth of every switch that shows 1.",
          work: [`${add(v)} = ${v}`],
          again: worth(eight(v)),
        };
      },
    },
    {
      id: "number-to-switches", goal: 1, std: ["CSP DAT-1.C", "MP7", "§126.18(c)(5)(A)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const v = some(r, 3, 5, 20);
        // Take the largest worth that still fits, again and again.
        let left = v; const steps = [];
        for (const p of PLACES) if (p <= left) { steps.push(`${p} fits into ${left}. ${left - p} ${left - p === 1 ? "is" : "are"} left.`); left -= p; }
        return {
          ask: `Which switches make the number ${v}? Write 1 or 0 in each box.`,
          draw: bits({}), drawn: bits({ value: v, total: true }), set: { bits: v },
          why: `${add(v)} = ${v}. These switches are 1, the others are 0.`,
          work: steps,
          again: worth(eight(v)),
        };
      },
    },
    {
      id: "largest", goal: 1, std: ["6.EE.A.1", "CSP DAT-1.B"], level: 1, points: 1, minutes: 1, family: "power",
      make(r) {
        const n = r.int(4, 10);
        return {
          ask: `A controller has ${n} buttons, and each one is a switch worth 1, 2, 4 and so on. What is the largest number they can make?`,
          ...r.options(2 ** n - 1, [
            [2 ** n, "This is how many different numbers there are. They start at 0, so the largest is one less."],
            [2 ** (n - 1), "This is the worth of the largest switch alone. The others count too."],
            [2 * n, `The buttons were counted twice. Each switch is worth twice as much as the one before.`],
            [2 ** (n - 1) - 1, "One switch was left out."],
            [2 ** (n + 1) - 1, "One switch too many was counted."],
          ], { d: 0 }),
          why: `All ${n} switches together make $2^{${n}} - 1 = ${text(2 ** n - 1)}$.`,
          again: text(Array.from({ length: n }, (_, i) => 2 ** i).reduce((s, p) => s + p, 0)),
        };
      },
    },
    {
      id: "one-more", goal: 1, std: ["MP7", "6.EE.A.1"], level: 2, points: 1, minutes: 1,
      make(r) {
        const v = some(r, 2, 4, 9), up = r.chance(), p = r.pick(PLACES.filter(q => q > 1 && !(v & q) === up)), w = up ? v + p : v - p, i = PLACES.indexOf(p);
        const swap = PLACES[i + 1];
        return {
          ask: `Some buttons are down, and together they make ${v}. ${up ? `Now the button worth ${p} goes down too.` : `Now the button worth ${p} is let go.`} Which number do they make?`,
          number: w,
          slips: [
            [up ? v + 1 : v - 1, `The button was counted as 1. It is worth ${p}.`],
            [up ? v - p : v + p, up ? "The worth was taken away. A button that goes down adds its worth." : "The worth was added. A button that is let go takes its worth away."],
            [up ? v + swap : v - swap, `The switch next to it is worth ${swap}.`],
          ],
          why: up ? "A button that goes down adds its worth." : "A button that is let go takes its worth away.",
          work: [`${v} ${up ? "+" : "\u2212"} ${p} = ${w}`],
          again: worth([...eight(v).replace(" ", "")].map((b, k) => k === i ? (up ? "1" : "0") : b).join("")),
        };
      },
    },
    {
      id: "letters", goal: 2, std: ["2-DA-07", "6-8.DA.7", "CSP DAT-1.A"], level: 2, points: 3, minutes: 3,
      make(r) {
        const [a, b] = r.sample(Array.from({ length: 24 }, (_, i) => i + 2), 2), letter = i => String.fromCharCode(65 + i);
        return {
          ask: "In the code that computers use for letters, A is 65, B is 66, C is 67, and so on through the alphabet. Fill in the empty cells.",
          table: [["Switches", "Number", "Letter"], ["0100 0001", "65", "A"], [eight(65 + a), null, null], [null, String(65 + b), letter(b)]],
          blanks: [{ answer: 65 + a }, { answer: letter(a) }, { answer: eight(65 + b) }],
          why: "The switches give the number, and the number gives the place in the alphabet.",
          work: [`${add(65 + a)} = ${65 + a}. ${65 + a} \u2212 65 = ${a}, so the letter is ${a} places after A: ${letter(a)}.`, `${65 + b} = ${add(65 + b)}, so the switches are ${eight(65 + b)}.`],
          again: [worth(eight(65 + a)), "ABCDEFGHIJKLMNOPQRSTUVWXYZ"[worth(eight(65 + a).slice(4)) + 16 * (eight(65 + a)[3] === "1" ? 1 : 0) - 1], (65 + b).toString(2).padStart(8, "0").replace(/(....)/, "$1 ")],
        };
      },
    },
    {
      id: "to-hex", goal: 2, std: ["2-DA-07", "6-8.DA.7"], level: 2, points: 2, minutes: 2, family: "hex",
      make(r) {
        // Halves that differ, one of them a letter, so that every mistake shows.
        const h = r.int(1, 15), l = r.pick(Array.from({ length: 16 }, (_, i) => i).filter(k => k !== h && (k > 9) !== (h > 9))), v = 16 * h + l;
        return {
          ask: `Hex writes a byte with two digits, one for each half. A to F stand for 10 to 15. The switches are ${eight(v)}. What is this byte in hex?`,
          ...r.options(hex(v), [
            [hex(16 * l + h), "The two halves changed places."],
            [`${h}${l}`, `${Math.max(h, l)} takes one digit in hex. It is written ${HEX[Math.max(h, l)]}.`],
            [String(v), "This is the number in our usual digits, not in hex."],
            [hex(16 * h + (l ^ 1)), "The last switch of the right half was read wrong."],
          ]),
          why: `The left half is ${h}${h > 9 ? `, written ${HEX[h]}` : ""}. The right half is ${l}${l > 9 ? `, written ${HEX[l]}` : ""}.`,
          work: [`${eight(v).slice(0, 4)} is ${h}, ${eight(v).slice(5)} is ${l}: ${hex(v)}`],
          again: worth(eight(v)).toString(16).toUpperCase(),
        };
      },
    },
    {
      id: "from-hex", goal: 2, std: ["2-DA-07", "§127.672(d)(4)(B)"], level: 2, points: 2, minutes: 2, family: "hex",
      make(r) {
        const h = r.int(1, 15), l = r.int(10, 15), v = h * 16 + l;
        return {
          ask: `Hex is a short way to write a byte. The left digit counts sixteens, the right digit counts ones, and A to F stand for 10 to 15. Which number is ${hex(v)}?`,
          number: v,
          slips: [
            [10 * h + l, "The left digit was counted as tens. It counts sixteens."],
            [h + l, "The digits were added. The left one counts sixteens."],
            [16 * l + h, "The two digits changed places."],
            [16 * h + l - 9, `${HEX[l]} stands for ${l}. A is 10, not 1.`],
          ],
          why: `${HEX[h]} counts ${h} sixteen${h > 1 ? "s" : ""}, and ${HEX[l]} is ${l}.`,
          work: [`$${h} \\times 16 + ${l} = ${v}$`],
          again: parseInt(hex(v), 16),
        };
      },
    },
    {
      id: "two-meanings", goal: 2, std: ["2-DA-07", "CSP DAT-1.A", "§126.19(c)(5)(A)"], level: 3, points: 2, minutes: 2,
      make(r) {
        const i = r.int(0, 25), v = 65 + i, c = String.fromCharCode(v), [one, two] = r.shuffle([`the number ${v}`, `the letter ${c}`]);
        return {
          ask: `A controller sends the switches ${eight(v)}. One program shows ${one}. Another program shows ${two}. Can both be right? Explain.`,
          words: `Yes. The switches ${eight(v)} make the number ${v}, and in the letter code ${v} stands for ${c}. The program decides what the byte means.`,
          score: [[1, `Says yes, and that ${v} is also the code of the letter ${c}.`], [1, "Says that the same switches mean what the program takes them for."]],
          why: `The byte is the same. One program reads it as a number and the other as a letter.`,
          few: "The alphabet has 26 letters, and two orders give 52.",
          again: [[worth(eight(v)), v], [c.charCodeAt(0), v]],
        };
      },
    },
    {
      id: "bits-for-positions", goal: 3, std: ["6.EE.A.1", "MP7"], level: 2, points: 2, minutes: 2,
      make(r) {
        const thing = r.pick(["A knob clicks into", "A dial stops at", "A lever has"]), n = r.pick([5, 6, 7, 9, 10, 11, 12, 14, 15, 17, 18, 20, 24, 25, 28, 30, 33, 36, 40, 48, 50, 60, 65, 72, 80, 90, 100]), b = enough(n);
        return {
          ask: `${thing} ${n} different positions, and each one gets a number of its own. How many bits are enough, if you use as few as you can?`,
          number: b, unit: "bits",
          slips: [
            [b - 1, `${b - 1} bits give only ${2 ** (b - 1)} patterns. ${n} positions need more.`],
            [b + 1, `This works, but ${b} bits already give ${2 ** b} patterns.`],
            [n, "This gives each position a switch of its own. Patterns of switches need far fewer."],
            [Math.ceil(n / 2), "The number of patterns doubles with every bit. It does not grow by two."],
          ],
          why: `${b - 1} bits give ${2 ** (b - 1)} patterns, which is too few. ${b} bits give ${2 ** b}.`,
          work: [`$2^{${b - 1}} = ${2 ** (b - 1)} < ${n}$`, `$2^{${b}} = ${2 ** b} \\ge ${n}$`],
          // The largest number needed is n minus 1, because counting starts at 0.
          again: (n - 1).toString(2).length,
        };
      },
    },
    {
      id: "too-few-bits", goal: 3, std: ["6.EE.A.1", "CSP DAT-1.B"], level: 3, points: 3, minutes: 3,
      make(r) {
        const dirs = r.pick([4, 8, 12, 16]), n = dirs + 1, right = enough(n), b = r.pick([right - 1, right, right + 1]), ok = 2 ** b >= n;
        const maker = r.pick(["A designer", "An engineer", "A student team"]), pad = r.pick(["direction pad", "direction switch", "round pad"]);
        return {
          ask: `A ${pad} has ${dirs} directions and a center position, where nothing is pressed. ${maker} wants to send its position with ${b} bits. Is that enough? Explain with numbers.`,
          words: ok ? `Yes. With the center there are ${n} positions, and ${b} bits give ${2 ** b} patterns. ${2 ** b} is ${2 ** b === n ? "exactly" : "at least"} ${n}, so every position gets a number of its own.`
            : `No. With the center there are ${n} positions, but ${b} bits give only ${2 ** b} patterns. ${n - 2 ** b === 1 ? "One position has" : `${n - 2 ** b} positions have`} no number of ${n - 2 ** b === 1 ? "its" : "their"} own. ${right} bits are enough.`,
          score: [[1, `Counts ${n} positions, with the center.`], [1, `Finds ${2 ** b} patterns for ${b} bits.`], [1, `Compares the two numbers and says ${ok ? "yes" : "no"}.`]],
          why: `${b} bits give ${2 ** b} patterns for ${n} positions.`,
          work: [`$2^{${b}} = ${doubled(b).replace(/×/g, "\\times")} = ${2 ** b}$`],
          again: [[(n - 1).toString(2).length <= b ? 1 : 0, ok ? 1 : 0], [Array(b).fill(2).reduce((s, k) => s * k, 1), 2 ** b]],
        };
      },
    },
    {
      id: "patterns", goal: 3, std: ["6.EE.A.1"], level: 1, points: 1, minutes: 1, family: "power",
      make(r) {
        const n = r.int(3, 9);
        return {
          ask: `How many different patterns can ${n} switches show, if each one is on or off?`,
          ...r.options(2 ** n, [
            [2 * n, "The switches were counted twice. Each new switch doubles the number of patterns."],
            [n * n, `This is ${n} times ${n}. Two choices for each of ${n} switches make 2 times 2 and so on.`],
            [2 ** n - 1, "This is the largest number they make. The pattern with all switches off counts too."],
            [2 ** (n - 1), "One switch was left out."],
            [2 ** (n + 1), "One switch too many was counted."],
            [2 ** n + 1, "The pattern with all switches off was counted twice."],
          ], { d: 0 }),
          why: `Every switch doubles the number of patterns: $2^{${n}} = ${2 ** n}$.`,
          again: String((() => { let k = 0; for (let v = 0; v.toString(2).length <= n; v++) k++; return k; })()),
        };
      },
    },
    {
      id: "which-pressed", goal: 4, std: ["MP7", "2-DA-07", "CSP DAT-1.C"], level: 2, points: 2, minutes: 2,
      make(r) {
        const v = some(r, 2, 4, 3, 63), places = [1, 2, 4, 8, 16, 32], down = places.map((p, i) => v & p ? i : -1).filter(i => i >= 0);
        return {
          ask: `Six buttons are worth 1, 2, 4, 8, 16 and 32. Together they send the number ${v}. Which buttons are pressed? Choose all.`,
          choices: places.map(p => `The button worth ${p}`), rights: down, keepOrder: true,
          slips: places.map(p => v & p ? null : `${v} is ${add(v)}. There is no ${p} in it.`),
          why: `${v} can be made in one way only: ${add(v)}.`,
          // Halve and look at what is left over.
          again: (() => { const o = []; for (let k = v, i = 0; k; k = Math.floor(k / 2), i++) if (k % 2) o.push(`The button worth ${2 ** i}`); return o; })(),
        };
      },
    },
    {
      id: "mask-one", goal: 4, std: ["MP7", "2-DA-07"], level: 2, points: 2, minutes: 2,
      make(r) {
        const v = some(r, 3, 5, 20), on = r.chance(.7), m = r.pick(PLACES.slice(0, 7).filter(p => !!(v & p) === on)), out = v & m ? m : 0;
        return {
          ask: `A program wants to know if the button worth ${m} is pressed. It keeps that switch and sets the other seven to 0. This is called masking. The byte is ${eight(v)}. Which number is left?`,
          ...r.options(out, [
            [out ? 0 : m, out ? `The switch worth ${m} shows 1, so its worth stays.` : `The switch worth ${m} shows 0, so nothing is left.`],
            [v, "The mask did nothing here. The other switches have to go to 0."],
            [v & ~m, "The mask was used the wrong way around. It keeps one switch and clears the others."],
            [1, `The switch was counted as 1. It is worth ${m}.`],
          ], { d: 0 }),
          why: out ? `The switch worth ${m} shows 1. It stays, and the others become 0.` : `The switch worth ${m} shows 0. The others become 0 too, so nothing is left.`,
          work: [`Byte: ${eight(v)}`, `Mask: ${eight(m)}`, `Left: ${eight(out)}, which is ${out}`],
          again: String(worth([...eight(v)].map((c, i) => eight(m)[i] === "1" ? c : c === " " ? c : "0").join(""))),
        };
      },
    },
    {
      id: "mask-two", goal: 4, std: ["MP7", "2-DA-07"], level: 3, points: 2, minutes: 2,
      make(r) {
        const [a, b] = r.sample(PLACES, 2).sort((p, q) => p - q), k = r.int(0, 3), out = [a + b, a, b, 0][k];
        const says = [`Both buttons`, `Only the button worth ${a}`, `Only the button worth ${b}`, "Neither of the two"];
        return {
          ask: `A program keeps the switches worth ${a} and ${b} of a byte and sets the others to 0. The number ${out} is left. Which of these two buttons are pressed?`,
          choices: says, right: k, keepOrder: true,
          slips: says.map((_, i) => i === k ? null : `Then ${[a + b, a, b, 0][i]} would be left.`),
          why: [`${a} + ${b} = ${a + b}, so both switches show 1.`, `${a} is left, so the switch worth ${b} shows 0.`, `${b} is left, so the switch worth ${a} shows 0.`, "Nothing is left, so both switches show 0. Other buttons may still be pressed."][k],
          again: ((x, y) => x && y ? says[0] : x ? says[1] : y ? says[2] : says[3])(Math.floor(out / a) % 2 === 1, Math.floor(out / b) % 2 === 1),
        };
      },
    },
  ],
};
