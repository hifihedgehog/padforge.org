// The questions of E14, Reading the Wire.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { text } from "./lib.mjs";

const DIGITS = "0123456789ABCDEF";
const hex = v => DIGITS[Math.floor(v / 16)] + DIGITS[v % 16];
const hexes = list => list.map(hex).join(" ");
// The way back, from the two digits.
const read = s => 16 * DIGITS.indexOf(s[0]) + DIGITS.indexOf(s[1]);
// Eight bits as text, bit 7 first, made from the digits one by one.
const eight = s => [...s].map(d => DIGITS.indexOf(d).toString(2).padStart(4, "0")).join("");
const list = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1];
const TURNS = ["up", "up and right", "right", "down and right", "down", "down and left", "left", "up and left"];
const LET_GO = ["let go", "nothing", "none", "released", "nobody presses it", "center", "at rest"];
// A direction may be written in either order and without the "and".
const others = t => { const p = t.split(" and "); return p.length < 2 ? [] : [`${p[1]} and ${p[0]}`, p.join(" "), p.join("-"), `${p[1]} ${p[0]}`, `${p[1]}-${p[0]}`]; };
const CRC = m => { let c = 0xFFFFFFFF; for (const b of m) { c ^= b; for (let k = 0; k < 8; k++) c = c & 1 ? c >>> 1 ^ 0xEDB88320 : c >>> 1; } return (c ^ 0xFFFFFFFF) >>> 0; };
// Reads a pair, low byte first and with a sign, by turning every bit over when the top one is 1.
const signed = pair => { const [a, b] = pair.split(" "), s = eight(b) + eight(a), n = t => [...t].reduce((v, c) => 2 * v + +c, 0); return s[0] === "0" ? n(s) : -(n([...s].map(c => c === "1" ? "0" : "1").join("")) + 1); };
const pair = v => { const u = (v + 65536) % 65536; return [u % 256, Math.floor(u / 256)]; };
// Bytes that look like a report and stay as they are.
const still = (r, n) => Array.from({ length: n }, () => r.pick([0, 0, 1, 8, 0x0F, 0x20, 0x7F, 0x80, 0x80, 0xFF]));

export default {
  lesson: "E14",
  title: "Reading the Wire",
  grades: [9, 12],
  goals: [
    "Find which byte and which bits carry a control by changing one thing at a time.",
    "Read buttons, positions and signed numbers from bytes, and write numbers as two bytes.",
    "Tell which mistakes a counter, a sum and a CRC-32 notice, and which ones they miss.",
    "Write a format so that somebody else can read a report with it.",
  ],
  questions: [
    {
      id: "which-bit", goal: 1, std: ["3A-DA-09", "CSP CRD-2.C"], level: 1, points: 1, minutes: 1,
      make(r) {
        const b = r.int(1, 7), rest = r.pick([0, 8, 128, 1, 16, 64, 9, 24, 136, 3, 12, 192]) & ~(1 << b), now = rest + 2 ** b;
        return {
          ask: `A byte of a report reads ${hex(rest)} in hex. Somebody holds one button, and it reads ${hex(now)}. Which bit turned to 1? Bit 0 is the bit worth 1.`,
          number: b,
          slips: [
            [7 - b, "The bits were counted from the left. Bit 0 stands at the right end."],
            [b + 1, "The bits were counted from 1. The bit worth 1 is bit 0."],
            [2 ** b, `The bit is worth ${2 ** b}. The question asks for its place.`],
            [b % 4, "The left digit holds bits 4 to 7."],
          ],
          why: `${hex(now)} is ${2 ** b} more than ${hex(rest)}, and ${2 ** b} is what bit ${b} is worth.`,
          work: [`${eight(hex(rest)).replace(/(....)/, "$1 ")} turns into ${eight(hex(now)).replace(/(....)/, "$1 ")}.`],
          again: [0, 1, 2, 3, 4, 5, 6, 7].find(i => 2 ** i === read(hex(now)) - read(hex(rest))),
        };
      },
    },
    {
      id: "one-at-a-time", goal: 1, std: ["MP8", "CCC Patterns (9-12)", "AR-IO"], level: 2, points: 3, minutes: 3, family: "log",
      make(r) {
        const n = 5, places = r.shuffle([0, 1, 2, 3, 4]), [c, p, s] = places, q = r.chance(.6) ? p : places[3], [a, b] = r.sample([0, 1, 2, 3, 4, 5, 6, 7], 2);
        const rest = still(r, n); rest[c] = r.int(0x10, 0xE0); rest[p] = r.pick([0, 8]) & ~(1 << a) & ~(1 << b); if (q !== p) rest[q] = 0; rest[s] = 0x80;
        const row = (k, change) => { const o = [...rest]; o[c] += k; change(o); return o; };
        const rows = [["nothing", row(0, () => {})], ["A", row(1, o => { o[p] += 2 ** a; })], ["B", row(2, o => { o[q] += 2 ** b; })], ["left stick up", row(3, o => { o[s] = 0; })]];
        // The second way looks at the text of the table alone: a column that is new in every row is the counter.
        const cell = rows.map(([, o]) => o.map(hex)), runs = cell[0].findIndex((_, i) => new Set(cell.map(l => l[i])).size === 4), found = k => cell[k].findIndex((v, i) => i !== runs && v !== cell[0][i]);
        const bit = (k, i) => { const x = eight(cell[0][i]), y = eight(cell[k][i]); return 7 - [...x].findIndex((v, j) => v !== y[j]); };
        return {
          ask: "Somebody held one control at a time and wrote down the report in hex. One byte is a counter and changes by itself. Which byte and which bit carry each control? Bit 0 is the bit worth 1.",
          table: [["Held", ...rest.map((_, i) => `Byte ${i}`), "Which byte?", "Which bit?"], ...rows.map(([name], k) => [name, ...cell[k], ...[["none", "none"], [null, null], [null, null], [null, "all"]][k]])],
          blanks: [{ answer: p }, { answer: a }, { answer: q }, { answer: b }, { answer: s }],
          score: [[1, "Finds the byte and the bit of A."], [1, "Finds the byte and the bit of B."], [1, "Finds the byte of the stick."]],
          why: `Compare each row with the first one. Byte ${c} is new in every row, so it is the counter.`,
          work: [`A: byte ${p} goes from ${hex(rest[p])} to ${hex(rest[p] + 2 ** a)}, which is ${2 ** a} more. That is bit ${a}.`, `B: byte ${q} goes from ${hex(rest[q])} to ${hex(rest[q] + 2 ** b)}, which is ${2 ** b} more. That is bit ${b}.`],
          again: [found(1), bit(1, found(1)), found(2), bit(2, found(2)), found(3)],
        };
      },
    },
    {
      id: "two-at-once", goal: 1, std: ["MP8", "CCC Patterns (9-12)", "1.5.c"], level: 3, points: 2, minutes: 2,
      make(r) {
        const [i, j] = r.sample([1, 2, 3, 4, 5, 6, 7, 8, 9], 2).sort((x, y) => x - y), one = r.pick(["A", "B", "X", "Y"]), two = r.pick(["the left bumper", "the right bumper", "the View button", "the Menu button"]), a = 2 ** r.int(0, 7), b = 2 ** r.int(0, 7);
        return {
          ask: `Somebody presses ${one} and ${two} at the same time. Byte ${i} goes from 00 to ${hex(a)}, and byte ${j} goes from 00 to ${hex(b)}. Can they say which byte carries ${one}? What should they do next?`,
          words: `No. Both bytes changed at the same moment, so each of them could carry ${one}. They should let go, hold ${one} alone and look again. The byte that changes then is the one.`,
          score: [[1, "Says no, because both changes came together."], [1, `Says to hold ${one} alone, or the other one alone, and to look again.`]],
          why: "Two changes at once leave two explanations. One change leaves one.",
          again: [[eight(hex(a)).replace(/0/g, "").length + eight(hex(b)).replace(/0/g, "").length, 2]],
        };
      },
    },
    {
      id: "read-a-byte", goal: 2, std: ["3A-DA-09", "9-12.DA.8", "§127.394(d)(7)(A)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const NAMES = ["X", "A", "B", "Y"], down = r.sample([0, 1, 2, 3], r.pick([1, 2, 2])).sort(), pad = r.int(0, 8), v = down.reduce((s, k) => s + 16 * 2 ** k, pad);
        const say = (ks, t) => `${list([...ks].sort().map(k => NAMES[k]))}, and the D-pad ${t}`, turn = k => k === 8 ? "let go" : TURNS[k];
        const back = down.map(k => 3 - k), rest = [0, 1, 2, 3].filter(k => !down.includes(k));
        return {
          ask: `In one format, bits 0 to 3 of a byte are the D-pad: 0 is up, then clockwise to 7, and 8 is let go. Bits 4 to 7 are the buttons X, A, B and Y. The byte reads ${hex(v)} in hex. What is down?`,
          ...r.options(say(down, turn(pad)), [
            [say(back, turn(pad)), "The bits were counted from the left. Bit 4 is the right one of its four, and it is X."],
            [say(rest, turn(pad)), "These are the buttons whose bits are 0. A 1 means pressed."],
            [say(down, turn(pad === 8 ? 0 : 8)), pad === 8 ? "The D-pad reads 8, which is let go. Up is 0." : `The D-pad reads ${pad}. It would read 8 if nobody pressed it.`],
            [say(down, turn((pad + 7) % 8)), pad === 8 ? "The D-pad reads 8, and in this format 8 is let go." : "The D-pad was counted from 1. Up is 0."],
            [say(down, turn((16 - pad) % 8)), "The D-pad counts clockwise."],
          ]),
          why: `The left digit has the buttons, and the right digit is the D-pad. ${hex(v)} is ${eight(hex(v)).replace(/(....)/, "$1 ")}.`,
          work: [`Bit${down.length > 1 ? "s" : ""} ${list(down.map(k => k + 4))}: ${list(down.map(k => NAMES[k]))}`, `The D-pad reads ${pad}: ${turn(pad)}`],
          // From the text of the bits, read from its right end.
          again: (s => `${list("XABY".split("").filter((_, k) => s[3 - k] === "1"))}, and the D-pad ${[...TURNS, "let go"][parseInt(s.slice(4), 2)]}`)(eight(hex(v))),
        };
      },
    },
    {
      id: "pair", goal: 2, std: ["AR-Representation", "MP7", "§127.673(d)(6)(K)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const hi = r.int(1, 4), lo = r.int(16, 250), v = 256 * hi + lo;
        return {
          ask: `Two bytes make one number, and the low byte comes first. They read ${hexes([lo, hi])}, which is ${lo} and ${hi}. Which number is it?`,
          number: v,
          slips: [
            [256 * lo + hi, "The pair was read from left to right. The first byte counts the ones."],
            [lo + hi, "The bytes were added. A 1 in the second byte is worth 256."],
            [100 * hi + lo, "The second byte counts the 256s, and it was taken for hundreds."],
            [256 * hi, "The first byte was left out."],
          ],
          why: "The first byte counts the ones, and the second one counts the 256s.",
          work: [`$${hi} \\times 256 + ${lo} = ${text(v)}$`],
          again: parseInt(hex(hi) + hex(lo), 16),
        };
      },
    },
    {
      id: "below-zero", goal: 2, std: ["3A-DA-09", "AR-Representation", "§127.674(d)(5)(N)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const v = -r.int(3, 700), [lo, hi] = pair(v), u = 256 * hi + lo;
        return {
          ask: `A sensor sends ${hexes([lo, hi])}, low byte first and with a sign. In decimal the bytes are ${lo} and ${hi}. Which number is it?`,
          number: v,
          slips: [
            [u, `That is the number without a sign. The top bit is 1, so ${text(65536)} comes off.`],
            [-lo, "Only the first byte was read. The second one counts the 256s."],
            [256 * lo + hi > 32767 ? 256 * lo + hi - 65536 : 256 * lo + hi, "The pair was read from left to right. The first byte counts the ones."],
            [-(u - 32768), "The top bit was read as a minus sign. In two's complement it is worth \u221232,768."],
            [u - 65535, `One too many. There are ${text(65536)} patterns, because 0 counts too.`],
          ],
          why: `The top bit is 1, so the number lies below 0. Take ${text(65536)} away.`,
          work: [`$${hi} \\times 256 + ${lo} = ${text(u)}$`, `$${text(u)} - ${text(65536)} = ${text(v)}$`],
          again: signed(hexes([lo, hi])),
        };
      },
    },
    {
      id: "write-pairs", goal: 2, std: ["CM.DRS.1", "3A-DA-09", "§127.674(d)(5)(N)"], level: 3, points: 3, minutes: 3,
      make(r) {
        const a = 256 * r.int(1, 7) + r.int(17, 254), b = -r.int(2, 240), [al, ah] = pair(a), [bl, bh] = pair(b), way = v => ((v + 65536) % 65536).toString(16).toUpperCase().padStart(4, "0");
        const cell = v => ({ answer: hex(v), ...(v < 16 ? { accept: [DIGITS[v]] } : {}) });
        return {
          ask: "Write each number as two bytes in hex, low byte first and with a sign. The first row is done.",
          table: [["Number", "First byte", "Second byte"], ["500", "F4", "01"], [text(a), null, null], [text(b), null, null]],
          blanks: [cell(al), cell(ah), cell(bl), cell(bh)],
          score: [[1, `Finds both bytes of ${text(a)}, in this order.`], [1, `Finds the first byte of ${text(b)}.`], [1, "Finds FF as its second byte."]],
          why: `The second byte says how many 256s there are, and the first one has the rest. For a number below 0, add ${text(65536)} before you start.`,
          work: [`$${text(a)} = ${ah} \\times 256 + ${al}$. ${al} is ${hex(al)}.`, `$${text(b)} + ${text(65536)} = ${text(b + 65536)} = 255 \\times 256 + ${bl}$. ${bl} is ${hex(bl)}.`],
          again: [way(a).slice(2), way(a).slice(0, 2), way(b).slice(2), way(b).slice(0, 2)],
        };
      },
    },
    {
      id: "two-formats", goal: 2, std: ["CSP DAT-1.A", "AR-IO"], level: 2, points: 2, minutes: 2,
      make(r) {
        const [m, n] = r.sample([0, 1, 2, 3, 4, 5, 6, 7, 8], 2), one = k => k === 8 ? "let go" : TURNS[k], two = k => k === 0 ? "let go" : TURNS[k - 1], cell = t => ({ answer: t, accept: t === "let go" ? LET_GO : others(t) });
        // The second way walks around the D-pad, one step for each number.
        const walk = (k, first) => { let at = first === 0 ? 0 : -1, s = 0; while (s < k) { at++; s++; } return at < 0 || at > 7 ? "let go" : TURNS[at]; };
        return {
          ask: "Controller 1 sends 0 when the D-pad is pressed up, counts clockwise to 7, and sends 8 when it is let go. Controller 2 sends 0 when the D-pad is let go. Up is 1, and it counts clockwise to 8. What does each number mean?",
          table: [["The D-pad reads", "Controller 1", "Controller 2"], [String(m), null, null], [String(n), null, null]],
          blanks: [cell(one(m)), cell(two(m)), cell(one(n)), cell(two(n))],
          score: [[1, "Reads both numbers for controller 1."], [1, "Reads both numbers for controller 2."]],
          why: "The number is the same. Each controller has its own format, and the format says what it means.",
          again: [walk(m, 0), walk(m, 1), walk(n, 0), walk(n, 1)],
        };
      },
    },
    {
      id: "lost", goal: 3, std: ["SC.912.CO.2.10", "AR-IO"], level: 2, points: 2, minutes: 2,
      make(r) {
        const lost = r.int(2, 6), from = r.chance(.75) ? r.int(256 - lost, 255) : r.int(3, 240), to = (from + lost + 1) % 256;
        const between = Array.from({ length: lost }, (_, i) => hex((from + 1 + i) % 256));
        // Count up from the first byte until the second one comes.
        let k = 0; for (let v = from; v !== to; v = v === 255 ? 0 : v + 1) k++;
        return {
          ask: `Every report starts with a counter, one byte in hex. It goes up by 1 each time, and after FF comes 00. One report arrives with ${hex(from)}, and the next one that arrives has ${hex(to)}. How many reports got lost in between?`,
          number: lost, unit: "reports",
          slips: [
            [lost + 1, "These are the steps. The last step leads to a report that did arrive."],
            [Math.abs(from - to), "The bytes were subtracted. The counter goes past FF and starts again at 00."],
            [lost + 2, "Both reports that arrived were counted too."],
            [lost - 1, "One is missing. Write down every number between the two."],
          ],
          why: `Missing: ${between.join(", ")}.`,
          again: k - 1,
        };
      },
    },
    {
      id: "who-notices", goal: 3, std: ["SC.912.CO.2.10"], level: 2, points: 2, minutes: 2, family: "guards",
      make(r) {
        const kind = r.pick(["flip", "swap", "swap", "shift", "lost"]), sent = r.sample(Array.from({ length: 24 }, (_, i) => 10 * i + 4), 4), got = [...sent], [i, j] = r.sample([0, 1, 2, 3], 2), step = r.int(1, 3);
        if (kind === "flip") got[i] ^= 1; if (kind === "swap") [got[i], got[j]] = [got[j], got[i]]; if (kind === "shift") { got[i] += step; got[j] -= step; }
        const names = ["A counter that goes up by 1 with every message", "The sum of all bytes in the message", "A CRC-32 of all bytes in the message"], sum = m => m.reduce((s, b) => s + b, 0) % 256;
        const rights = { flip: [1, 2], swap: [0, 1], shift: [0, 1], lost: [1, 2] }[kind], arrived = "The message arrived, so its number is the one that was expected.";
        return {
          ask: kind === "lost" ? `A sender sends the message ${hexes(sent)}. It gets lost, and the next message arrives as it was sent. Which of these miss that something is wrong? Choose all.`
            : `A sender sends ${hexes(sent)}. The message arrives as ${hexes(got)}. Which of these ${kind === "flip" ? "notice" : "miss"} the mistake? Choose all.`,
          choices: names, rights, keepOrder: true,
          slips: { flip: [arrived, null, null], swap: [null, null, "Two bytes changed places. A CRC-32 depends on where each byte stands, so it comes out different."], shift: [null, null, "Two bytes changed. A CRC-32 depends on where each byte stands, so it comes out different."], lost: ["The next message has a number that is 2 higher and not 1. The counter notices that.", null, null] }[kind],
          why: { flip: "One byte is different, so the sum and the CRC-32 come out different.", swap: "The message arrived, so the counter is right. The same bytes make the same sum in any order.", shift: `The message arrived, so the counter is right. One byte went up by ${step} and another one down by ${step}, so the sum is the same.`, lost: "The counter jumps by 2. The other two only look at a message that is there." }[kind],
          again: kind === "lost" ? [names[1], names[2]] : names.filter((_, i) => [false, sum(sent) !== sum(got), CRC(sent) !== CRC(got)][i] === (kind === "flip")),
        };
      },
    },
    {
      id: "fool-the-sum", goal: 3, std: ["SC.912.CO.2.10", "1.5.c"], level: 3, points: 3, minutes: 3, family: "guards",
      make(r) {
        const [a, b, c] = r.sample(Array.from({ length: 48 }, (_, i) => i + 3), 3), s = a + b + c;
        return {
          ask: `A message holds the numbers ${a}, ${b} and ${c}, and behind them their sum, ${s}. Write a wrong message that still fits the sum. Would a CRC-32 notice your change? Explain.`,
          words: `${b}, ${a}, ${c} has the same sum, ${s}. So has ${a + 1}, ${b - 1}, ${c}. A CRC-32 notices both changes, because it also depends on the order and the place of each number. A sum adds the same numbers in any order.`,
          score: [[1, `Writes three other numbers, or another order, with the sum ${s}.`], [1, "Says that a CRC-32 notices it."], [1, "Says why: a sum is the same in any order, and a CRC-32 depends on the order."]],
          why: "A sum misses every change that adds up to 0.",
          again: [[b + a + c, s], [a + 1 + (b - 1) + c, s], [CRC([a, b, c]) !== CRC([b, a, c]), true], [CRC([a, b, c]) !== CRC([a + 1, b - 1, c]), true]],
        };
      },
    },
    {
      id: "best-row", goal: 4, std: ["HS-DAT-DC-22", "CAC Criterion 3 (3)"], level: 2, points: 1, minutes: 1,
      make(r) {
        const k = r.int(0, 3), n = r.int(1, 17), low = r.int(0, 1) * 4;
        const [what, choices, slips, needs] = [
          ["the left stick, up and down", [`Byte ${n}, 0 is up, 255 is down`, `Byte ${n}, a number from 0 to 255`, "One byte, 0 is up, 255 is down", `Byte ${n}, up and down, all eight bits`],
            ["", "It leaves out which end is up.", "It leaves out which byte it is.", "It leaves out how the number is read."], [/Byte \d/, /0 is up/]],
          ["the D-pad", [`Byte ${n}, bits ${low} to ${low + 3}, 0 is up, then clockwise, 8 is let go`, `Byte ${n}, bits ${low} to ${low + 3}, a number from 0 to 8 for the direction`, `Byte ${n}, 0 is up, then clockwise, 8 is let go`, `Bits ${low} to ${low + 3}, 0 is up, then clockwise, 8 is let go`],
            ["", "It leaves out where the counting starts and what 8 means.", "It leaves out which bits of the byte are the D-pad.", "It leaves out which byte it is."], [/Byte \d/, /bits \d/i, /0 is up/]],
          ["the left trigger", [`Byte ${n}, 0 is let go, 255 is pulled all the way`, `Byte ${n}, a number from 0 to 255, all eight bits`, "One byte, 0 is let go, 255 is pulled all the way", `Byte ${n}, tells how far the trigger is pulled`],
            ["", "It leaves out which end means pulled.", "It leaves out which byte it is.", "It leaves out which numbers it can send and what they mean."], [/Byte \d/, /0 is let go/]],
          ["how far the controller leans", [`Bytes ${n} and ${n + 1}, low byte first, with a sign, below 0 is left`, `Bytes ${n} and ${n + 1}, one number, with a sign, below 0 is left`, `Bytes ${n} and ${n + 1}, low byte first, one number for the lean`, "Two bytes, low byte first, with a sign, below 0 is left"],
            ["", "It leaves out which byte comes first.", "It leaves out the sign and which side is which.", "It leaves out which bytes they are."], [/Bytes \d/, /low byte first/, /with a sign/]],
        ][k];
        return {
          ask: `Four teams write a row for ${what}. Which row is enough for a reader who has never seen the controller?`,
          choices, right: 0, slips: slips.map(s => s || null),
          why: "A row has to say where the control stands and what its numbers mean.",
          again: choices.filter(c => needs.every(q => q.test(c))).join(" / "),
        };
      },
    },
    {
      id: "repair-a-row", goal: 4, std: ["HS-DAT-DC-22", "CAC Criterion 3 (3)", "CSP DAT-1.A"], level: 3, points: 2, minutes: 3,
      make(r) {
        const n = r.int(2, 14), kind = r.pick(["rest", "end", "order", "sign"]), [lo, hi] = [r.int(20, 250), r.int(1, 6)], v = 256 * hi + lo, turned = 256 * lo + hi, w = -r.int(30, 600), [wl, wh] = pair(w), end = r.pick([0, 255]);
        const say = {
          rest: [`"Byte ${n}, bits 0 to 3, D-pad: 0 is up, then clockwise to 7." The readers find an 8 there.`, `The row leaves out what the D-pad sends when nobody presses it. The numbers 0 to 7 are the eight directions, so 8 has to mean let go. Write: 0 to 7 clockwise from up, 8 is let go.`, "Says that let go is missing.", "Writes that 8 means let go, or that nobody presses the D-pad.", [[TURNS.length, 8]]],
          end: [`"Byte ${n}, left stick, up and down: a number from 0 to 255." The readers find ${hex(end)} there.`, `The row leaves out which end is up. ${hex(end)} is one end, and the readers can't say which one. Write: 0 is up, 255 is down, or the other way around if the lab shows that.`, "Says that the row leaves out which end is up.", "Writes a row that names both ends, such as 0 is up and 255 is down.", [[read(hex(end)), end]]],
          order: [`"Bytes ${n} and ${n + 1}, lean: one number, without a sign." The readers find ${hexes([lo, hi])} there.`, `The row leaves out which byte comes first. Low byte first it is ${text(v)}, and high byte first it is ${text(turned)}. Write: low byte first, or high byte first.`, "Says that the order of the two bytes is missing.", "Writes which byte comes first, or gives both numbers.", [[parseInt(hex(hi) + hex(lo), 16), v], [parseInt(hex(lo) + hex(hi), 16), turned]]],
          sign: [`"Bytes ${n} and ${n + 1}, lean: one number, low byte first." The readers find ${hexes([wl, wh])} there.`, `The row leaves out the sign. With a sign the number is ${text(w)}, and without one it is ${text(w + 65536)}. Write: with a sign, and which side is below 0.`, "Says that the sign is missing.", "Writes that the number has a sign, or gives both numbers.", [[signed(hexes([wl, wh])), w], [parseInt(hex(wh) + hex(wl), 16), w + 65536]]],
        }[kind];
        return {
          ask: `A team writes this row. ${say[0]} What does the row leave out? Write what is missing.`,
          words: say[1], score: [[1, say[2]], [1, say[3]]],
          why: "A reader has nothing but the row. What it leaves out, the reader has to guess.",
          again: say[4],
        };
      },
    },
    {
      id: "write-a-format", goal: 4, std: ["HS-DAT-DC-22", "MP8", "1.5.c"], level: 3, points: 3, minutes: 3, family: "log",
      make(r) {
        const [c, w, h] = r.shuffle([0, 1, 2, 3, 4]), b = r.int(0, 7), flipped = r.chance(), left = flipped ? 255 : 0, right = 255 - left, device = r.pick([["steering wheel", "horn"], ["steering wheel", "light button"], ["crane lever", "stop button"], ["lever", "button"]]);
        const rest = still(r, 5); rest[c] = r.int(0x10, 0xE0); rest[w] = r.pick([0x7F, 0x80]); rest[h] = r.pick([0, 1, 4, 16]) & ~(1 << b);
        const row = (k, change) => { const o = [...rest]; o[c] += k; change(o); return o; };
        const rows = [["nothing", row(0, () => {})], [`${device[0]} all the way left`, row(1, o => { o[w] = left; })], [`${device[0]} all the way right`, row(2, o => { o[w] = right; })], [`${device[1]} held`, row(3, o => { o[h] += 2 ** b; })]];
        const given = [["What was done", ...rest.map((_, i) => `byte ${i}`)], ...rows.map(([n, o]) => [n, ...o.map(hex)])];
        const cell = given.slice(1).map(l => l.slice(1)), runs = cell[0].findIndex((_, i) => new Set(cell.map(l => l[i])).size === 4 && Math.abs(read(cell[3][i]) - read(cell[0][i])) === 3), found = k => cell[k].findIndex((v, i) => i !== runs && v !== cell[0][i]);
        return {
          ask: `A ${device[0]} with a ${device[1]} sends five bytes. Somebody did one thing at a time and wrote them down in hex. One byte is a counter. Write the format, so that somebody else can read it.`,
          given,
          table: [["Name", "Byte", "Bit", "All the way left", "All the way right"], [device[0], null, "all", null, null], [device[1], null, null, "none", "none"]],
          blanks: [{ answer: w }, { answer: hex(left) }, { answer: hex(right) }, { answer: h }, { answer: b }],
          score: [[1, `Finds the byte of the ${device[0]}.`], [1, "Writes what it sends at both ends."], [1, `Finds the byte and the bit of the ${device[1]}.`]],
          why: `Byte ${c} goes up by 1 in every row, so it is the counter. Bit 0 is the bit worth 1.`,
          work: [`${hex(rest[h] + 2 ** b)} is ${2 ** b} more than ${hex(rest[h])}. That is bit ${b}.`],
          again: [found(1), cell[1][found(1)], cell[2][found(2)], found(3), Math.log2(read(cell[3][found(3)]) - read(cell[0][found(3)]))],
        };
      },
    },
  ],
};
