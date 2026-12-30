// The questions of B11, Every Byte Yours.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.

const hex = (n, d = 2) => n.toString(16).toUpperCase().padStart(d, "0");
const bytes = row => row.split(" ").map(b => parseInt(b, 16));
// Hexadecimal stands in the type of code.
const q = s => `\`${s}\``;
// A number as a byte: 256 is added to a number below zero.
const low = n => n < 0 ? 256 + n : n;
const row = (...v) => v.map(n => hex(low(n))).join(" ");

const LIMITS = [60, 64, 80, 90, 100, 110, 120, 127];
// Up is below zero, as on every game controller.
const WAYS = [["left", -1, 0, "right"], ["right", 1, 0, "left"], ["up", 0, -1, "down"], ["down", 0, 1, "up"]];
const HELD = ["No button is down", "Button 1 is down", "Button 2 is down", "Both buttons are down"];

// What four of the clauses say, for a number n.
const SAYS = { 75: n => `Each number has ${n} bits`, 95: n => `There are ${n} numbers of this kind`, 25: n => `No number is larger than ${n}`, 29: n => `The buttons go up to button ${n}` };

// The first byte of a clause: two bits for the kind, two for the bytes that follow.
const KIND = ["It does something", "It holds until it is changed", "It counts for the next input only"], FOLLOW = ["nothing follows", "one byte follows", "two bytes follow"];
const FIRST = [0x05, 0x06, 0x09, 0x0A, 0x14, 0x15, 0x16, 0x19, 0x1A, 0x24, 0x25, 0x26, 0x29, 0x2A, 0x35, 0x36, 0x39, 0x45, 0x46, 0x55, 0x65, 0x75, 0x79, 0x81, 0x82, 0x85, 0x91, 0x92, 0x95, 0x96, 0xA1, 0xB1, 0xB2, 0xC0];

// Goes through a contract clause by clause and adds up the bits of its inputs.
function bitsOf(contract) {
  const b = bytes(contract); let size = 0, count = 0, all = 0;
  for (let i = 0; i < b.length; i += 1 + [0, 1, 2, 4][b[i] & 3]) {
    if (b[i] === 0x75) size = b[i + 1];
    if (b[i] === 0x95) count = b[i + 1];
    if (b[i] === 0x81) all += size * count;
  }
  return all;
}
const TOP = "05 01 09 05 A1 01", BUTTONS = "05 09 19 01 29 02 15 00 25 01 75 01 95 02 81 02", EMPTY = "75 06 95 01 81 03", STICK = "05 01 09 30 09 31 15 81 25 7F 75 08 95 02 81 02";
// Seven changes to the contract of a pad with two buttons, what comes out, and what Windows 11 did with it in our runs.
const CHANGES = [
  ["The six empty bits are left out", [TOP, BUTTONS, STICK, "C0"], false, "The report has only 18 bits then, and Windows wants whole bytes."],
  ["The end, its last clause, is left out", [TOP, BUTTONS, EMPTY, STICK], false, "Without its end the contract isn't complete, and Windows refuses it."],
  ["The stick comes before the buttons", [TOP, STICK, BUTTONS, EMPTY, "C0"], true],
  ["X and Y change places", [TOP, BUTTONS, EMPTY, STICK.replace("09 30 09 31", "09 31 09 30"), "C0"], true],
  ["X and Y go from 0 to 255 instead of −127 to 127", [TOP, BUTTONS, EMPTY, STICK.replace("15 81 25 7F", "15 00 26 FF 00"), "C0"], true],
  ["X and Y have 16 bits each instead of 8", [TOP, BUTTONS, EMPTY, STICK.replace("75 08", "75 10"), "C0"], true],
  ["A third button takes one of the empty bits", [TOP, BUTTONS.replace("29 02", "29 03").replace("95 02", "95 03"), EMPTY.replace("75 06", "75 05"), STICK, "C0"], true],
];

export default {
  lesson: "B11",
  title: "Every Byte Yours",
  grades: [13, 13],
  goals: [
    "Read a report of three bytes bit by bit with the help of its contract.",
    "Write the contract for a game controller of your own and say what each clause does.",
    "Turn a Raspberry Pi into that controller and move its stick with a program.",
    "Predict what a PC does with a broken contract, and tell a loud fault from a silent one.",
  ],
  questions: [
    {
      id: "which-report", goal: 1, std: ["AR-Representation"], level: 1, points: 1, minutes: 1,
      make(r) {
        const L = r.pick(LIMITS), b = r.int(0, 3), [way, x, y, back] = r.pick(WAYS), n = L * (x + y);
        return {
          ask: `A pad sends three bytes: two buttons, with button 1 in bit 0, then X, then Y. X and Y go from ${r.n(-L)} to ${L}, and up is below 0. ${HELD[b]}, and the stick is pushed all the way ${way}. Which report does the pad send?`,
          choices: [row(b, L * x, L * y), row(b, -L * x, -L * y), row(b, L * y, L * x), row([3, 2, 1, 0][b], L * x, L * y)].map(q), right: 0,
          slips: [null, `Here the stick is pushed all the way ${back}.`, "X is the second byte and Y the third. Here they have changed places.", "The stick is right, but the first byte stands for other buttons."],
          why: `The first byte is ${q(hex(b))}. ${x ? "X" : "Y"} is ${r.n(n)}, and that is the byte ${q(row(n))}.`,
          again: q([b, L * x, L * y].map(v => (v & 255).toString(16).padStart(2, "0")).join(" ").toUpperCase()),
        };
      },
    },
    {
      id: "read-report", goal: 1, std: ["AR-Representation"], level: 2, points: 2, minutes: 2, family: "sign",
      make(r) {
        const neg = -r.int(2, 126), pos = r.int(10, 126), [x, y] = r.shuffle([neg, pos]), b = r.int(0, 3), line = row(b, x, y);
        return {
          ask: `A contract says: two buttons in the first byte, then X, then Y, both from ${r.n(-127)} to 127. The report ${q(line)} arrives. What are X and Y in decimal?`,
          table: [["Field", "Number"], ["X", null], ["Y", null]],
          blanks: [{ answer: x }, { answer: y }],
          why: `${q(row(neg))} is ${low(neg)}. This contract has numbers below zero, so a byte above 127 stands for 256 less.`,
          work: [`$${low(neg)} - 256 = ${neg}$`],
          score: [[1, "X is right"], [1, "Y is right"]],
          again: bytes(line).slice(1).map(v => (v ^ 128) - 128),
        };
      },
    },
    {
      id: "two-contracts", goal: 1, std: ["AR-Representation", "HS-DAT-DC-22"], level: 2, points: 2, minutes: 2, family: "sign",
      make(r) {
        const b = r.int(129, 254);
        return {
          ask: `Two pads send the same byte for X: ${q(hex(b))}. Their contracts give X different ranges. Which number does the PC read from each pad?`,
          table: [["The contract says", "The PC reads"], ["0 to 255", null], [`${r.n(-127)} to 127`, null]],
          blanks: [{ answer: b }, { answer: b - 256 }],
          why: `Without numbers below zero the byte is ${b}. With them, a byte above 127 stands for 256 less.`,
          work: [`$${b} - 256 = ${b - 256}$`],
          score: [[1, "The number for 0 to 255 is right"], [1, "The number for the range with a sign is right"]],
          again: [[...hex(b)].reduce((n, d) => 16 * n + parseInt(d, 16), 0), -((~b & 255) + 1)],
        };
      },
    },
    {
      id: "clause-says", goal: 2, std: ["AR-IO"], level: 1, points: 1, minutes: 1,
      make(r) {
        const n = r.int(2, 12), all = Object.keys(SAYS), code = r.pick(all), list = [code, ...all.filter(c => c !== code)];
        return {
          ask: `The contract of a game controller holds the clause ${q(`${code} ${hex(n)}`)}. What does it say?`,
          choices: list.map(c => SAYS[c](n)), right: 0,
          slips: list.map(c => c === code ? null : `That would be the clause ${q(`${c} ${hex(n)}`)}.`),
          why: `${q(code)} stands for ${{ 75: "the number of bits", 95: "how many numbers there are", 25: "the largest number", 29: "the last button" }[code]}.`,
          again: [`Each number has ${n} bits`, `There are ${n} numbers of this kind`, `No number is larger than ${n}`, `The buttons go up to button ${n}`]["75 95 25 29".split(" ").indexOf(code)],
        };
      },
    },
    {
      id: "empty-bits", goal: 2, std: ["HS-DAT-DC-22", "AR-Representation"], level: 2, points: 1, minutes: 1,
      make(r) {
        const n = r.int(2, 14), d = r.pick([0, 4]), used = n + d, gap = -used & 7; if (!gap) return this.make(r);
        return {
          ask: `${r.pick(["A game pad", "An arcade panel", "A flight stick"])} has ${n} buttons with one bit each${d ? " and a D-pad with four bits" : ""}. X comes next and has to begin with a new byte. How many empty bits does the contract need?`,
          number: gap,
          slips: used % 8 === gap ? [] : [[used % 8, used < 8 ? "So many bits are in use. The empty ones fill up the byte." : "So many bits are in use in the last byte. The empty ones fill it up."]],
          why: `${d ? `The buttons and the D-pad have ${used} bits. ` : ""}The next whole byte ends at ${used + gap} bits.`,
          work: [`$${used + gap} - ${used} = ${gap}$`],
          again: [1, 2, 3, 4, 5, 6, 7].find(k => Number.isInteger((used + k) / 8)),
        };
      },
    },
    {
      id: "range-bytes", goal: 2, std: ["HS-DAT-DC-22", "EAC Criterion 3 (2)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const L = r.int(17, 126);
        return {
          ask: `The stick of a pad goes from ${r.n(-L)} to ${L}. In its contract, ${q("15")} gives the smallest number and ${q("25")} the largest. Which byte stands behind each of them? Write two hexadecimal digits.`,
          table: [["Clause", "Byte behind it"], [q("15"), null], [q("25"), null]],
          blanks: [{ answer: hex(256 - L) }, { answer: hex(L) }],
          why: `A byte has no sign, so 256 is added to a number below zero. ${r.n(-L)} becomes ${256 - L}, and that is ${q(hex(256 - L))}.`,
          work: [`$256 - ${L} = ${256 - L}$`],
          score: [[1, "The byte for the smallest number is right"], [1, "The byte for the largest number is right"]],
          again: [(~L & 255) + 1, L].map(v => "0123456789ABCDEF"[v >> 4] + "0123456789ABCDEF"[v & 15]),
        };
      },
    },
    {
      id: "first-byte", goal: 2, std: ["AR-IO"], level: 2, points: 1, minutes: 2,
      make(r) {
        const v = r.pick(FIRST), k = v >> 2 & 3, z = v & 3, bits = v.toString(2).padStart(8, "0"), other = r.pick([0, 1, 2].filter(n => n !== k)), last = r.pick([0, 1, 2].filter(n => n !== z));
        const say = (a, b) => `${KIND[a]}, and ${FOLLOW[b]}`;
        return {
          ask: `A clause begins with the byte ${q(hex(v))}. In bits that is ${q(`${bits.slice(0, 4)} ${bits.slice(4, 6)} ${bits.slice(6)}`)}. What do the last four bits say about the clause?`,
          choices: [say(k, z), say(other, z), say(k, last), say(other, last)], right: 0,
          slips: [null, `The kind is ${q(bits.slice(4, 6))}. ${KIND[k]}.`, `The last two bits are ${q(bits.slice(6))}, so ${FOLLOW[z]}.`, `The kind is ${q(bits.slice(4, 6))}, and the last two bits are ${q(bits.slice(6))}.`],
          why: `${q(bits.slice(4, 6))} is the kind of the clause. ${q(bits.slice(6))} says how many bytes follow.`,
          again: [["00", "It does something"], ["01", "It holds until it is changed"], ["10", "It counts for the next input only"]].find(p => p[0] === bits.slice(4, 6))[1] + ", and " + { "00": "nothing follows", "01": "one byte follows", 10: "two bytes follow" }[bits.slice(6)],
        };
      },
    },
    {
      id: "report-length", goal: 2, std: ["HS-DAT-DC-22", "AR-IO"], level: 3, points: 2, minutes: 3,
      make(r) {
        const n = r.pick([2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14]), gap = -n & 7, w = r.pick([8, 16]), k = r.int(2, 4), all = n + gap + w * k;
        const code = `75 01 95 ${hex(n)} 81 02 95 ${hex(gap)} 81 03\n75 ${hex(w)} 95 ${hex(k)} 81 02`;
        return {
          ask: `This is the part of a contract that has to do with length. ${q("75")} gives the bits of each number, ${q("95")} says how many numbers there are, and each ${q("81")} is an input. How many bits long is a report?`,
          code, number: all, unit: "bits",
          slips: [[n + w * k, "The second input has bits too. They are empty, but they cross the cable."], [n + 8 * gap + w * k, `At the second ${q("81")} each number still has one bit. ${q("75 08")} comes later.`]].filter(([v], i, l) => v !== all && l.findIndex(s => s[0] === v) === i),
          why: `${q("75 01")} holds until the next ${q("75")}, so it counts for the first two inputs.`,
          work: [`$${n} \\times 1 + ${gap} \\times 1 + ${k} \\times ${w} = ${all}$`],
          again: bitsOf(code.replace("\n", " ")),
        };
      },
    },
    {
      id: "bytes-out", goal: 3, std: ["SPD-Embedded", "AR-Representation"], level: 2, points: 2, minutes: 2,
      make(r) {
        const neg = -r.int(2, 126), pos = r.int(2, 126), [x, y] = r.shuffle([neg, pos]), b = r.int(0, 3), out = row(b, x, y), lost = row(b, Math.abs(x), Math.abs(y));
        return {
          ask: `A program calls ${q(`report(${b}, ${x}, ${y})`)}. Which three bytes go to the cable? Write them in hexadecimal.`,
          code: "def report(b, x, y):\n    return bytes([b, x % 256, y % 256])",
          text: out, same: [out.replace(/ /g, "")],
          slips: [[lost, `The sign got lost. ${r.n(neg)} becomes ${256 + neg}, which is ${q(row(neg))}.`]],
          why: `${q("% 256")} turns ${r.n(neg)} into ${256 + neg}. The other two numbers stay as they are.`,
          score: [[1, "The byte for the number below zero is right"], [1, "The other two bytes are right"]],
          again: [b, x, y].map(v => ((v % 256 + 256) % 256).toString(16).padStart(2, "0").toUpperCase()).join(" "),
        };
      },
    },
    {
      id: "circle", goal: 3, std: ["SPD-Embedded"], level: 3, points: 2, minutes: 3,
      make(r) {
        const cos = r.chance(), a = r.pick([1, -1]), b = r.pick([1, -1]), L = r.pick([50, 60, 80, 90, 100, 120]);
        const start = cos ? (a > 0 ? "right" : "left") : (b > 0 ? "bottom" : "top"), clock = (cos ? a * b : -a * b) > 0, across = { right: "left", left: "right", top: "bottom", bottom: "top" }[start];
        const say = (place, way) => `It starts at the ${place} and runs ${way ? "clockwise" : "counterclockwise"}`;
        const at = t => { const x = a * (cos ? Math.cos(t) : Math.sin(t)), y = b * (cos ? Math.sin(t) : Math.cos(t)); return Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : (y > 0 ? 2 : 0); };
        return {
          ask: `A program sends these points to a pad while ${q("angle")} grows from 0. Where on the PC's screen does the stick start, and which way does it run?`,
          code: `x = round(${a * L} * math.${cos ? "cos" : "sin"}(angle))\ny = round(${b * L} * math.${cos ? "sin" : "cos"}(angle))\npad.write(report(0, x, y))`,
          choices: [say(start, clock), say(start, !clock), say(across, clock), say(across, !clock)], right: 0,
          slips: [null, "This is the way it runs on paper, where Y grows upward. For a pad, Y grows downward.", `At angle 0 the cosine is 1. That puts the stick at the ${start}.`, `At angle 0 the stick is at the ${start}. For a pad, Y grows downward.`],
          why: `At angle 0 the cosine is 1 and the sine is 0. For a pad, a Y above 0 is down.`,
          again: say(["top", "right", "bottom", "left"][at(0)], (at(Math.PI / 2) - at(0) + 4) % 4 === 1),
        };
      },
    },
    {
      id: "once", goal: 4, std: ["OS-Devices"], level: 1, points: 1, minutes: 1,
      make(r) {
        const m = r.int(2, 20), rate = r.pick([100, 125, 250, 500, 1000]);
        return {
          ask: `Somebody plugs in a pad and plays for ${m} minutes. The pad sends ${r.n(rate)} reports a second. How often does the PC read the pad's contract in this time?`,
          number: 1,
          slips: [[rate * m * 60, "So many reports arrive. The contract comes only once, when the pad is plugged in."], [m * 60, "The contract comes only once, when the pad is plugged in."]],
          why: "The PC reads the contract when the pad comes. After that it only cuts the reports the way the contract says.",
          again: ["plugged in", ...Array(m).fill("reports")].filter(e => e === "plugged in").length,
        };
      },
    },
    {
      id: "without-a-word", goal: 4, std: ["CAC Criterion 3 (2)", "OS-Devices"], level: 2, points: 2, minutes: 2,
      make(r) {
        const no = r.sample(CHANGES.slice(0, 2), r.int(1, 2)), list = r.shuffle([...no, ...r.sample(CHANGES.slice(2), 4 - no.length)]);
        return {
          ask: "A pad has two buttons and a stick. It stays as it is, and somebody changes its contract. Which of these changes does Windows 11 take without a complaint? Choose all.",
          choices: list.map(c => c[0]), rights: list.flatMap((c, i) => c[2] ? [i] : []),
          slips: list.map(c => c[2] ? null : c[3]),
          why: "Windows checks the grammar of a contract: whole bytes and an end. It can't check whether the contract is true.",
          few: "Four of the seven changes can be picked in 30 ways.",
          again: list.filter(c => { const s = c[1].join(" "); return bitsOf(s) % 8 === 0 && s.endsWith("C0"); }).map(c => c[0]),
        };
      },
    },
    {
      id: "at-rest", goal: 4, std: ["CAC Criterion 3 (2)", "HS-DAT-DC-22"], level: 3, points: 2, minutes: 2, family: "silent",
      make(r) {
        const L = r.int(40, 127), sees = ["A stick that is pushed all the way left and up", "A stick in the middle", "A stick that is pushed all the way right and down", "No controller at all"];
        return {
          ask: `The stick of a pad sends numbers from ${r.n(-L)} to ${L}. The pad's contract says 0 to ${2 * L}, and Windows takes it. What does a game see when nobody touches the stick?`,
          choices: sees, right: 0,
          slips: [null, `A stick at rest sends 0. Between 0 and ${2 * L} the middle is ${L}.`, "0 is the smallest number of this contract. For a pad that is the left and the upper edge.", "The grammar of this contract is right, so Windows lists the pad."],
          why: `A stick at rest sends 0 for X and for Y. In a contract from 0 to ${2 * L} that is the smallest number.`,
          again: sees[[0, L, 2 * L].indexOf(low(0))],
        };
      },
    },
    {
      id: "player-writes", goal: 4, std: ["CAC Criterion 3 (2)", "EAC Criterion 3 (2)"], level: 3, points: 3, minutes: 4, family: "silent",
      make(r) {
        const k = r.pick([0, 0, 1, 2, 2]), n = r.int(3, 8), [way, x, y] = r.pick(WAYS), turned = WAYS.find(w => w[1] === y && w[2] === x)[0];
        const [line, words, first] = [
          [`I push the stick ${way}, and my figure runs ${turned}.`, "X and Y have changed places in the contract. Windows checks only the grammar, and the grammar is right. A test would push the stick right, left, up and down and compare each time with what the PC shows.", "Says that X and Y have changed places"],
          ["My figure runs to the upper left corner by itself.", "The contract says that the numbers begin at 0, but the stick also sends numbers below zero. Windows checks only the grammar, and the grammar is right. A test would let go of the stick and look whether the PC shows the middle.", "Says that the contract gives the stick a range that begins at 0"],
          [`Button ${n} does nothing.`, `The contract names only ${n - 1} buttons, so the bit of button ${n} counts as an empty one. Windows checks only the grammar, and the grammar is right. A test would press every button and look whether the PC shows each one.`, `Says that the contract leaves out button ${n}`],
        ][k];
        return {
          ask: `A shop sells a pad. Windows lists it and says OK beside it. Then a player writes: "${line}" What can be wrong in the pad's contract? Why did Windows take it? Name a test that would have found the fault.`,
          words, score: [[1, first], [1, "Says that Windows checks the grammar and not whether the contract is true"], [1, "Names a test that compares what the hand does with what the PC shows"]],
          why: "The pad works and the contract is well formed. They only don't agree, and nothing in the PC can see that.",
          few: "Three faults. One of them shows in four directions, and one with six buttons.",
          again: [[k === 0 ? [["left", "up"], ["right", "down"]].some(p => p.includes(way) && p.includes(turned)) : words.includes(k === 1 ? "begin at 0" : `only ${n - 1} buttons`), true]],
        };
      },
    },
  ],
};
