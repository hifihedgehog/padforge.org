// The questions of B08, Who Are You?
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { hello } from "./B-figures.mjs";

const hex = (n, d = 2) => n.toString(16).toUpperCase().padStart(d, "0");
const big = s => s[0].toUpperCase() + s.slice(1);
// Two bytes as the cable brings them, from the four digits of the number.
const cable = four => `${four.slice(2)} ${four.slice(0, 2)}`;
const bytes = row => row.split(" ").map(b => parseInt(b, 16));
// Hexadecimal stands in the type of code.
const q = s => `\`${s}\``;

// A number with four different digits, so that every mistake gives another number. BEEF stands in one question alone.
function four(r, first = [0, 15]) {
  for (;;) {
    const d = [r.int(...first), r.int(0, 15), r.int(0, 15), r.int(0, 15)].map(v => hex(v, 1)).join("");
    if (new Set(d).size === 4 && /[A-F]/.test(d)) return d;
  }
}
// The row of digits read backward, and the digits turned around inside each byte.
const backward = row => [...row.replace(" ", "")].reverse().join(""), inside = row => row.split(" ").map(b => b[1] + b[0]).join("");

const MAKERS = [["044F", "Thrustmaster"], ["045E", "Microsoft"], ["046D", "Logitech"], ["054C", "Sony"], ["057E", "Nintendo"], ["0F0D", "Hori"], ["1532", "Razer"], ["20D6", "PowerA"], ["28DE", "Valve"], ["2DC8", "8BitDo"]];
const CLASSES = [
  ["00", "Each part of the device says for itself what it is", "`00` stands for \"ask my parts\"."],
  ["09", "The device is a hub", "`09` is the class of a hub."],
  ["FF", "The device is of its maker's own kind", "`FF` stands for a kind that only a driver for this maker knows."],
];
const HONEST = ["a school keyboard", "a school mouse", "a game controller", "a headset", "a stick with homework", "a braille keyboard", "a microscope", "a drawing tablet"];
const LIARS = ["a stick that types", "a cable that types"];

export default {
  lesson: "B08",
  title: "Who Are You?",
  grades: [10, 13],
  goals: [
    "Read the first 18 bytes of a USB device and name its maker, its product and its class.",
    "Turn two bytes, low byte first, into one number, and back.",
    "Change what a device says about itself and predict what the PC will write down.",
    "Compare ways to keep a false keyboard out, by what they stop and by what they cost.",
  ],
  questions: [
    {
      id: "read-field", goal: 1, std: ["9-12.DA.8", "AR-IO"], level: 1, points: 1, minutes: 1,
      make(r) {
        const m = four(r, [0, 3]), p = four(r), product = r.chance(), want = product ? p : m, other = product ? m : p, at = product ? 10 : 8;
        const data = [0x12, 1, 0, 2, r.pick([0, 0xFF]), 0, 0, 0x40, ...bytes(cable(m)), ...bytes(cable(p)), r.int(0, 9), r.int(1, 9), 1, 2, 3, 1];
        return {
          ask: `These are the first 18 bytes of a USB device. Which number does its ${product ? "product" : "maker"} have?`,
          figure: hello({ data, names: [["USB version", 3, 4], ["class", 5, 5], ["maker", 9, 10], ["product", 11, 12], ["version", 13, 14]] }),
          choices: [want, cable(want).replace(" ", ""), other, cable(other).replace(" ", "")].map(q), right: 0,
          slips: [null, "The low byte comes first on the cable. The two bytes have to change places.", `This is the number of the ${product ? "maker" : "product"}.`, `These are the two bytes of the ${product ? "maker" : "product"}, in the order of the cable.`],
          why: `The ${product ? "product" : "maker"} is in bytes ${at + 1} and ${at + 2}, low byte first. ${q(cable(want))} is ${q(want)}.`,
          again: q(hex(data[at] + 256 * data[at + 1], 4)),
        };
      },
    },
    {
      id: "class-byte", goal: 1, std: ["AR-IO"], level: 1, points: 1, minutes: 1,
      make(r) {
        const c = r.int(0, 2);
        return {
          ask: `The class byte of a USB device is ${q(CLASSES[c][0])}. What does that tell the PC?`,
          choices: [...CLASSES.map(k => k[1]), "The device is a keyboard that nobody has used yet"], right: c,
          slips: [...CLASSES.map((k, i) => i === c ? null : k[2]), "No byte of the 18 says how often a device was used."],
          why: CLASSES[c][2],
          few: "The lesson has three classes.",
          again: { "00": "Each part of the device says for itself what it is", "09": "The device is a hub", FF: "The device is of its maker's own kind" }[CLASSES[c][0]],
        };
      },
    },
    {
      id: "length-byte", goal: 1, std: ["9-12.DA.8"], level: 2, points: 1, minutes: 1,
      make(r) {
        let n; do n = 2 * r.int(10, 60); while (n === 18 || +hex(n) === n || !/^\d\d$/.test(hex(n)) && r.chance(.6));
        const h = hex(n);
        return {
          ask: `Every USB descriptor begins with a byte that says how long it is. One of them begins with ${q(h)}. How many bytes long is it?`,
          number: n,
          slips: [...(/^\d\d$/.test(h) ? [[+h, "All of these bytes are hexadecimal. The first digit counts 16s."]] : []), [parseInt(h[0], 16) + parseInt(h[1], 16), "The two digits were added. The first one counts 16s."]],
          why: "The byte is hexadecimal. Its first digit counts 16s, and its second one counts single bytes.",
          work: [`$${parseInt(h[0], 16)} \\times 16 + ${parseInt(h[1], 16)} = ${n}$`],
          again: parseInt(h, 16),
        };
      },
    },
    {
      id: "two-devices", goal: 1, std: ["9-12.DA.8"], level: 2, points: 2, minutes: 2,
      make(r) {
        const m = r.pick(MAKERS)[0], p = four(r), v = `${hex(r.int(0, 9))} ${hex(r.int(1, 9))}`, c = r.pick(["00", "FF"]);
        let same; do same = [r.chance(.55), r.chance(.45), r.chance(.5), r.chance(.5)]; while (same.every(Boolean) || same.filter(Boolean).length < 2 || same[1] && !same[0]);
        const m2 = same[0] ? m : r.pick(MAKERS.filter(k => k[0] !== m))[0]; let p2 = p, v2 = v;
        while (!same[1] && p2 === p) p2 = four(r); while (!same[2] && v2 === v) v2 = `${hex(r.int(0, 9))} ${hex(r.int(1, 9))}`;
        const c2 = same[3] ? c : c === "00" ? "FF" : "00", A = [cable(m), cable(p), v, c], B = [cable(m2), cable(p2), v2, c2];
        const says = ["They have the same maker", "They have the same product number", "They have the same device version", "They have the same class"], field = ["maker", "product", "device version", "class"];
        return {
          ask: "Two USB devices sent these bytes. What is true? Choose all.",
          given: [["Field", "First device", "Second device"], ...field.map((f, i) => [f, q(A[i]), q(B[i])])],
          choices: says, rights: [0, 1, 2, 3].filter(i => same[i]), keepOrder: true,
          slips: says.map((_, i) => same[i] ? null : `The bytes for the ${field[i]} are ${q(A[i])} and ${q(B[i])}.`),
          why: "Compare the bytes of one field at a time. Two devices agree in a field only if all of its bytes are the same.",
          again: says.filter((_, i) => A[i] === B[i]),
        };
      },
    },
    {
      id: "swap", goal: 2, std: ["3A-DA-09"], level: 1, points: 1, minutes: 1, family: "order",
      make(r) {
        let n; do n = four(r); while (new Set([n, cable(n).replace(" ", ""), backward(cable(n)), inside(cable(n))]).size < 4);
        const c = cable(n);
        return {
          ask: `A USB cable brings a number in two bytes, first ${q(c.slice(0, 2))} and then ${q(c.slice(3))}. Which number is it?`,
          choices: [n, c.replace(" ", ""), backward(c), inside(c)].map(q), right: 0,
          slips: [null, "The bytes stand in the order of the cable. They have to change places.", "The whole row was turned around, digit by digit. Only the two bytes change places.", "The digits inside each byte were swapped. The bytes have to change places, and their digits stay."],
          why: `${q(c.slice(0, 2))} is the low byte, because it comes first. It goes behind ${q(c.slice(3))}.`,
          again: q(hex(bytes(c)[1] * 256 + bytes(c)[0], 4)),
        };
      },
    },
    {
      id: "onto-the-cable", goal: 2, std: ["3A-DA-09", "AR-Representation"], level: 2, points: 2, minutes: 2, family: "order",
      make(r) {
        const n = four(r), c = cable(n);
        return {
          ask: `A product has the number ${q(n)}. In which order do its two bytes cross the USB cable? Write both bytes.`,
          text: c, same: [c.replace(" ", "")],
          slips: [[`${n.slice(0, 2)} ${n.slice(2)}`, "USB sends the low byte first."], [backward(n).replace(/(..)(..)/, "$1 $2"), "The digits inside a byte keep their places. Only the two bytes swap."]],
          why: `The low byte of ${q(n)} is ${q(n.slice(2))}, and USB sends it first.`,
          score: [[1, "Splits the number into its two bytes"], [1, "Puts the low byte first"]],
          again: [parseInt(n, 16) & 255, parseInt(n, 16) >> 8].map(v => hex(v)).join(" "),
        };
      },
    },
    {
      id: "decimal", goal: 2, std: ["AR-Representation", "CSP DAT-1.A"], level: 2, points: 2, minutes: 2,
      make(r) {
        const lo = r.int(17, 250), hi = r.int(2, 47), n = lo + 256 * hi;
        return {
          ask: `A USB cable brings a number in two bytes. The first byte is ${q(hex(lo))}, which is ${lo}. The second one is ${q(hex(hi))}, which is ${hi}. What is the number in decimal?`,
          number: n,
          slips: [[lo * 256 + hi, "Here the first byte counts the 256s. The low byte comes first, so the second one does."], [lo + hi, "The two bytes were only added. The second one counts 256s."], [lo + 16 * hi, "The second byte counts 256s. A 16 is the step between two digits inside a byte."]],
          why: "The low byte comes first. It counts single steps, and the second byte counts 256s.",
          work: [`$${lo} + ${hi} \\times 256 = ${r.n(n)}$`],
          again: parseInt(hex(hi) + hex(lo), 16),
        };
      },
    },
    {
      id: "windows-line", goal: 3, std: ["AR-IO", "3A-DA-09"], level: 2, points: 2, minutes: 2,
      make(r) {
        const m = four(r, [0, 3]), p = four(r);
        return {
          ask: `Bytes 9 to 12 of a USB device are \`${cable(m)} ${cable(p)}\`. They hold the maker and the product. What does Windows write down behind VID and behind PID?`,
          table: [["Name in Windows", "Number"], ["VID", null], ["PID", null]],
          blanks: [{ answer: m }, { answer: p }],
          why: "VID is the maker's number and PID the product's. Each one has two bytes, low byte first.",
          score: [[1, "VID is right"], [1, "PID is right"]],
          again: [[0, 1], [2, 3]].map(([a, b]) => { const d = bytes(`${cable(m)} ${cable(p)}`); return hex(d[a] | d[b] << 8, 4); }),
        };
      },
    },
    {
      id: "own-bytes", goal: 3, std: ["3A-DA-09"], level: 2, points: 2, minutes: 2,
      make(r) {
        const p = four(r), c = `EF BE ${cable(p)}`;
        return {
          ask: `On PadForge's page a team leaves VID at ${q("0xBEEF")} and types ${q("0x" + p)} for PID. Which four bytes cross the cable, first the maker and then the product?`,
          text: c, same: [c.replace(/ /g, "")],
          slips: [[`BE EF ${p.slice(0, 2)} ${p.slice(2)}`, "The low byte of each number goes first."], [`EF BE ${p.slice(0, 2)} ${p.slice(2)}`, "The product's two bytes change places as well."], [`${cable(p)} EF BE`, "The maker comes first, then the product."]],
          why: "Each of the two numbers is sent with its low byte first, and the maker comes before the product.",
          score: [[1, "The maker's two bytes are right"], [1, "The product's two bytes are right"]],
          again: [0xBEEF, parseInt(p, 16)].flatMap(n => [n % 256, Math.floor(n / 256)]).map(v => hex(v)).join(" "),
        };
      },
    },
    {
      id: "sure-of", goal: 3, std: ["S1-PHY-PP-08"], level: 3, points: 2, minutes: 2,
      make(r) {
        const [n, who] = r.pick(MAKERS), says = [`The device sent the number ${q(n)}`, `The device was made by ${who}`, `The PC asked ${who} about the device`, `The device has a driver from ${who}`], stick = r.pick(["a USB stick", "a game controller", "a keyboard", "a mouse"]);
        return {
          ask: `Somebody plugs in ${stick}. The PC reads the maker's number ${q(n)}, which belongs to ${who}. What do you know for sure?`,
          choices: says, right: 0,
          slips: [null, "Any device can send any number. Nothing in the 18 bytes proves it.", "The PC reads the number from the device and asks nobody.", "The number helps the PC to look for a driver. It doesn't bring one."],
          why: "The number comes from the device itself. The PC takes its word.",
          few: "Ten makers and four devices give 40 questions.",
          again: says.find(c => /^The device sent/.test(c) && c.includes(MAKERS.find(m => m[1] === who)[0])),
        };
      },
    },
    {
      id: "on-the-list", goal: 4, std: ["SC.912.CO.1.7", "9-12.CY.2"], level: 2, points: 2, minutes: 2, family: "count",
      make(r) {
        const pool = r.shuffle([1, 2, 3, 4, 5, 6, 7, 8]), names = r.sample(HONEST, 4), liar = r.pick(LIARS), copies = r.chance(.6);
        const devices = names.map((name, i) => ({ name, n: pool[i], honest: true })); const listed = devices.filter(() => r.chance(.5)); if (!listed.length || listed.length === 4) return this.make(r);
        const list = listed.map(d => d.n).sort((a, b) => a - b), sent = `1209:000${copies ? r.pick(list) : pool[4]}`; const all = r.shuffle([...devices, { name: liar, n: +sent.slice(-1), honest: false }]), away = r.chance();
        const code = d => `1209:000${d.n}`, on = d => list.includes(d.n);
        return {
          ask: `A PC lets in only devices whose numbers are on its list: ${list.map(n => q(`1209:000${n}`)).join(", ").replace(/, ([^,]*)$/, " and $1")}. These five come. How many ${away ? "honest devices does it send away" : "devices get in"}?`,
          given: [["Device", "Number that it sends"], ...all.map(d => [d.name, q(code(d))])],
          number: away ? all.filter(d => d.honest && !on(d)).length : all.filter(on).length,
          slips: away ? [...(copies ? [] : [[4 - list.length + 1, `${big(liar)} is sent away too, but it isn't honest.`]])] : [...(copies ? [[list.length, `${big(liar)} sends a number that is on the list, so it gets in as well.`]] : [])],
          why: away ? "Every device whose number is missing from the list is sent away, honest or not." : "The PC looks at the number and at nothing else.",
          again: away ? 4 - list.length : list.length + (copies ? 1 : 0),
        };
      },
    },
    {
      id: "yes-without-reading", goal: 4, std: ["9-12.CY.2"], level: 2, points: 1, minutes: 1, family: "count",
      make(r) {
        const n = 10 * r.int(2, 30), k = r.int(1, 6), none = r.chance(.4), into = n / 10 * k;
        return {
          ask: `Each of a school's ${n} PCs asks before a new keyboard works. ${r.pick(["A false keyboard", "A stick that types"])} comes to every PC, and ${k} in 10 people say yes without reading. How many ${none ? "are kept out" : "get in"}?`,
          number: none ? n - into : into,
          slips: [[none ? into : n - into, none ? "This is how many get in." : "This is how many are kept out."], [n - k, "This takes 10 PCs for the whole school."]],
          why: `${k} in 10 of ${n} are ${into}.`,
          work: [none ? `$${n} - ${n} \\div 10 \\times ${k} = ${n - into}$` : `$${n} \\div 10 \\times ${k} = ${into}$`],
          again: Array.from({ length: n }, (_, i) => i % 10 < k).filter(yes => yes !== none).length,
        };
      },
    },
    {
      id: "why-this-way", goal: 4, std: ["HS-SYS-SE-33", "§127.676(d)(7)(F)", "Cybersecurity 2.3.B"], level: 3, points: 3, minutes: 4, family: "ways",
      make(r) {
        const k = r.int(0, 2), n = q(`1209:000${r.int(1, 9)}`), place = r.pick(["school", "library", "town hall"]);
        const [ask, words, score] = [
          [`A ${place} lets in only USB keyboards with the number ${n}, the ones it bought. A stick that types sends ${n} too. What happens, and why? Name one thing that would help.`,
            "The stick gets in, because its number is on the list. A number is easy to copy, and nothing proves it. It would help if a new keyboard had to type a code that is on the screen.",
            [[1, "Says that the stick gets in"], [1, "Says that a device can send any number, and nothing proves it"], [1, "Names something that would help, such as a code to type, a question to a person, or closed ports"]]],
          [`The PCs of a ${place} ask a person before a new keyboard works. Some people say yes without reading. Give one reason why they do that, and name two things that would make it less likely.`,
            "The question comes often, and people want to get on with their work. It would help to ask less often, with a list of devices that the PC knows already. It would also help if the question named what was plugged in, so that a stick that calls itself a keyboard stands out.",
            [[1, "Gives a reason, such as many questions or haste"], [1, "Names one thing that helps, such as fewer questions"], [1, "Names a second one, such as a clear question or a word with everybody who works there"]]],
          [`The PCs of a ${place} show a code, and a new keyboard has to type it. Why does that keep out a stick that types? Who with an honest keyboard is kept out as well, and what helps them?`,
            "The stick can't see the screen, so it doesn't know the code. A person who can't see the screen doesn't know it either. The PC can read the code aloud.",
            [[1, "Says that the stick can't see the code"], [1, "Names a person who can't read the screen"], [1, "Names something that helps, such as reading the code aloud"]]],
        ][k];
        return { ask, words, score, why: "Every way has something that it stops and somebody who pays for it.", few: "Three ways and three places, and one of them with nine numbers.", again: [[["gets in", "comes often", "can't see the screen"].findIndex(q => words.includes(q)), k]] };
      },
    },
    {
      id: "who-pays", goal: 4, std: ["3A-NI-06"], level: 3, points: 2, minutes: 2, family: "ways",
      make(r) {
        const k = r.int(0, 2), place = r.pick(["school", "library", "town hall"]);
        const way = ["lets in only devices whose numbers are on a list", "asks the person in front of it before a new device works", "shows a code that a new keyboard has to type"][k];
        const who = ["Someone with an honest device whose number nobody has added", "The person at the PC, who has to read and answer each time", "Someone who types in braille and can't see the screen", "Someone who brings no device at all"];
        return {
          ask: `Each PC of a ${place} ${way}. Who pays the highest price for that?`,
          choices: who, right: k,
          slips: who.map((_, i) => i === k ? null : ["That is the price of a list.", "That is the price of a PC that asks.", "That is the price of a code on the screen.", "Nothing at the USB port changes for this person."][i]),
          why: ["A list sends away everything that isn't on it, honest or not.", "The PC leaves the decision to a person, again and again.", "The code is on the screen, and not everybody can see it."][k],
          few: "Three ways and three places give 9 questions.",
          again: who[["list", "asks", "code"].findIndex(q => way.includes(q))],
        };
      },
    },
  ],
};
