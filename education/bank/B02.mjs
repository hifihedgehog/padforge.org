// The questions of B02, A Button Made of Foil.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { circuit } from "./B-figures.mjs";

// What lies across the gap, what it is made of, and why it does what it does.
const THINGS = [
  ["a strip of foil", "metal"], ["a coin", "metal"], ["a key", "metal"], ["a bare paper clip", "metal"], ["an iron nail", "metal"], ["a bare copper wire", "metal"],
  ["a steel spoon", "metal"], ["a metal bottle cap", "metal"], ["a pencil lead", "graphite"],
  ["a strip of paper", "paper"], ["an eraser", "rubber"], ["a rubber band", "rubber"], ["a wooden stick", "wood"], ["a plastic ruler", "plastic"], ["a piece of cardboard", "cardboard"],
  ["a piece of cloth", "cloth"], ["a glass marble", "glass"], ["a strip of tape", "plastic"], ["a dry leaf", "a dry leaf"],
];
const closes = t => ["metal", "graphite"].includes(t[1]);
// The same thing said a second time, by name.
const KEEPS_BACK = new Set(["a strip of paper", "an eraser", "a rubber band", "a wooden stick", "a plastic ruler", "a piece of cardboard", "a piece of cloth", "a glass marble", "a strip of tape", "a dry leaf"]);
const big = s => s[0].toUpperCase() + s.slice(1);
const material = t => t[1] === "graphite" ? "The lead of a pencil is graphite, and graphite conducts" : t[1] === "metal" ? `${big(t[0])} is metal, and metal conducts` : `${big(t[0])} is an insulator`;

// A row of readings: how long each stretch is, open first and last. Twenty readings fit on a phone.
function row(r, presses) {
  for (;;) {
    const runs = []; for (let i = 0; i < presses; i++) runs.push([1, r.int(1, 4)], [0, r.int(1, 4)]);
    runs.push([1, r.int(1, 3)]); if (runs.reduce((s, q) => s + q[1], 0) <= 20) return runs;
  }
}
const text = runs => runs.flatMap(([v, n]) => Array(n).fill(v)).join(" ");
const total = (runs, v) => runs.filter(q => q[0] === v).reduce((s, q) => s + q[1], 0);

// The number in the program and the pin that carries it, looked up both ways.
const PIN = { 17: 11, 27: 13, 22: 15, 23: 16, 24: 18, 25: 22, 5: 29, 6: 31, 12: 32, 13: 33, 19: 35, 16: 36, 26: 37, 20: 38, 21: 40 };
const GPIO = [[11, 17], [13, 27], [15, 22], [16, 23], [18, 24], [22, 25], [29, 5], [31, 6], [32, 12], [33, 13], [35, 19], [36, 16], [37, 26], [38, 20], [40, 21]];

const heart = (down, up) => `if foil.is_pressed:\n    ${down}\nelse:\n    ${up}`;
// Runs these four lines with one reading after the other and says which buttons are down after each.
function play(code, readings) {
  const [, yes, , no] = code.split("\n"), down = new Set();
  return readings.map(v => { const [, what, name] = (v === 0 ? yes : no).match(/pad\.(press|release)\("(.)"\)/); what === "press" ? down.add(name) : down.delete(name); return [...down]; });
}

const LINKS = ["the foil and its wires", "the program", "the virtual controller in PadForge", "the cable to the PC", "the game's settings"];
const WHERE = [["`watch.py`", "changes from 1 to 0"], ["PadForge's page", "lights up"], ["the PC", "sees the press"]];

export default {
  lesson: "B02",
  title: "A Button Made of Foil",
  grades: [6, 8],
  goals: [
    "Build a switch from foil and tell from a 1 or a 0 whether its circuit is closed.",
    "Predict which materials close a circuit, then test them.",
    "Read a short program, say what it will do, and change it.",
    "Find a fault by checking one link of the chain at a time.",
  ],
  questions: [
    {
      id: "read-pin", goal: 1, std: ["PS.9"], level: 1, points: 1, minutes: 1,
      make(r) {
        const t = r.pick([...THINGS, null]), shut = !!t && closes(t);
        const all = ["1, because the circuit is open", "0, because the circuit is closed", "1, because the circuit is closed", "0, because the circuit is open"];
        const slips = shut ? [`${material(t)}. So the circuit is closed.`, null, "The circuit is closed, and a closed foil switch reads 0.", "The number is right. It reads 0 because the circuit is closed."]
          : [null, t ? `${material(t)}. So the circuit is open.` : "Nothing joins the two pieces of foil. So the circuit is open.", "The number is right. It reads 1 because the circuit is open.", "An open circuit leaves the pin at 3.3 volts, and that reads 1."];
        return {
          ask: "The picture shows a foil switch. What does the pin read, and why?",
          figure: circuit({ thing: t?.[0] }),
          choices: all, right: shut ? 1 : 0, slips,
          why: shut ? `${material(t)}. It joins the pin to ground, and the pin reads 0.` : `${t ? material(t) : "Nothing lies across the gap"}. The pin stays at 3.3 volts and reads 1.`,
          few: "There are twenty things to lay across the gap.",
          again: !t || KEEPS_BACK.has(t[0]) ? "1, because the circuit is open" : "0, because the circuit is closed",
        };
      },
    },
    {
      id: "count-presses", goal: 1, std: ["2-CS-02"], level: 2, points: 2, minutes: 2,
      make(r) {
        const n = r.int(2, 5), runs = row(r, n), s = text(runs), zeros = total(runs, 0);
        return {
          ask: "`watch.py` printed this row while somebody used a foil button. How many presses are in it?",
          code: s, lang: "terminal",
          number: n,
          slips: [[zeros, "Each 0 is one reading. Zeros side by side belong to one press."], [n + 1, "These are the times when the switch was open."], [total(runs, 1), "The ones were counted. A 1 means that the switch is open."]],
          why: "A press is a group of zeros. A 1 between two groups means that the switch was open again.",
          again: (s.match(/1 0/g) ?? []).length,
        };
      },
    },
    {
      id: "how-long", goal: 1, std: ["2-CS-02"], level: 2, points: 2, minutes: 2,
      make(r) {
        const rate = r.pick([5, 10, 20]), long = r.int(3, 6), other = r.int(1, Math.min(4, long - 1)), first = r.chance();
        const runs = [[1, r.int(1, 3)], [0, first ? long : other], [1, r.int(1, 4)], [0, first ? other : long], [1, r.int(1, 3)]], s = text(runs);
        return {
          ask: `A program reads a foil switch ${rate} times a second. This is its row. How many seconds did the longer press last?`,
          code: s, lang: "terminal",
          number: long / rate, unit: "s",
          slips: [[long, `This is the number of readings. ${rate} of them are one second.`], [(long + other) / rate, "Both presses were added."], [other / rate, "This is the shorter press."], [long * rate, "Divide the readings by the readings in one second."]],
          why: `The longer press has ${long} zeros. ${rate} readings are one second.`,
          work: [`$${long} \\div ${rate} = ${long / rate}$`],
          // Each reading stands for a stretch of milliseconds.
          again: Math.max(...s.split("1").map(p => (p.match(/0/g) ?? []).length)) * (1000 / rate) / 1000,
        };
      },
    },
    {
      id: "conductors", goal: 2, std: ["CCC Structure and Function (6-8)", "PS.9"], level: 1, points: 2, minutes: 1,
      make(r) {
        const k = r.int(2, 3), pick = [...r.sample(THINGS.filter(closes), k), ...r.sample(THINGS.filter(t => !closes(t)), 5 - k)];
        return {
          ask: "Which of these close the gap of a foil switch, so that the pin reads 0? Choose all.",
          choices: pick.map(t => t[0]), rights: pick.flatMap((t, i) => closes(t) ? [i] : []), slips: pick.map(t => closes(t) ? null : `${material(t)}. The pin still reads 1.`),
          why: pick.some(t => t[1] === "graphite") ? "Metal and graphite let current through. The other things keep it back." : "Metal lets current through. The other things keep it back.",
          again: pick.map(t => t[0]).filter(s => !KEEPS_BACK.has(s)),
        };
      },
    },
    {
      id: "fill-results", goal: 2, std: ["SEP Planning and Carrying Out Investigations (6-8)"], level: 2, points: 3, minutes: 2,
      make(r) {
        // Of each thing the team wrote down one fact, and the other two follow from it.
        let shut; do shut = [0, 1, 2].map(() => r.chance()); while (new Set(shut).size < 2);
        const know = r.shuffle([0, 1, 2]), facts = shut.map(s => [s ? 0 : 1, s ? "yes" : "no", s ? "conductor" : "insulator"]);
        return {
          ask: "A team tested three things and wrote down one fact about each. Fill in the rest.",
          table: [["Thing", "The pin reads", "Is the circuit closed?", "Conductor or insulator?"], ...facts.map((f, i) => ["ABC"[i], ...f.map((v, k) => k === know[i] ? String(v) : null)])],
          blanks: facts.flatMap((f, i) => f.flatMap((v, k) => k === know[i] ? [] : [{ answer: v }])),
          why: "A conductor closes the circuit, and the pin reads 0. An insulator leaves it open, and the pin reads 1.",
          score: [[1, "Thing A: both cells"], [1, "Thing B: both cells"], [1, "Thing C: both cells"]],
          few: "Six patterns of open and closed and six ways to give one fact make 36 tables.",
          again: shut.flatMap((s, i) => [s ? 0 : 1, s ? "yes" : "no", (s ? "con" : "insu") + (s ? "ductor" : "lator")].filter((_, k) => k !== know[i])),
        };
      },
    },
    {
      id: "odd-result", goal: 2, std: ["SEP Planning and Carrying Out Investigations (6-8)"], level: 3, points: 3, minutes: 3,
      make(r) {
        const [thing, coat, bare] = r.pick([
          ["a paper clip with a colored plastic coat", "plastic coat", "a bare paper clip"], ["a nail with paint all over it", "paint", "a nail without paint"], ["a coin with clear tape around it", "tape", "the coin without the tape"],
          ["a wire in its plastic cover", "plastic cover", "a bare wire"], ["a metal lid with paint on both sides", "paint", "a lid without paint"], ["a key with a rubber cover", "rubber cover", "the key without its cover"],
        ]);
        return {
          ask: `A team lays ${thing} across the gap. The pin reads 1. "So metal is an insulator," they say. What is a better explanation, and how can they test it?`,
          words: `The ${coat} is the insulator. The metal inside never touches the foil, so the circuit stays open. They can test ${bare}. If the pin reads 0 then, the ${coat} was the reason.`,
          score: [[1, `Says that the ${coat} keeps the current back.`], [1, "Says that the metal never touches the foil, so the circuit is open."], [1, "Names a test that changes one thing: the same metal, bare."]],
          why: "Metal conducts, but only where it touches.",
          few: "There are six things with a cover.",
          again: [[/tape|coat|cover|paint/.test(thing), true], [/without|bare/.test(bare), true]],
        };
      },
    },
    {
      id: "which-pin", goal: 3, std: ["MS-PRO-RD-17"], level: 1, points: 1, minutes: 1,
      make(r) {
        const four = r.sample(Object.keys(PIN).map(Number), 4).sort((a, b) => a - b), g = r.pick(four);
        return {
          ask: `The program says \`Button(${g})\`. Onto which pin does the wire go?`,
          given: [["Number in the program", ...four.map(String)], ["Pin", ...four.map(v => String(PIN[v]))]],
          number: PIN[g],
          slips: [[g, "This is the number in the program. The table gives the pin that goes with it."], ...four.filter(v => v !== g).map(v => [PIN[v], `This pin goes with the number ${v} in a program.`])],
          why: `In the table, ${g} stands over pin ${PIN[g]}.`,
          again: GPIO.find(p => p[1] === g)[0],
        };
      },
    },
    {
      id: "down-or-up", goal: 3, std: ["SC.7.PE.3.6", "MS-PRO-RD-17"], level: 2, points: 3, minutes: 2,
      make(r) {
        const b = r.pick(["A", "B", "X", "Y"]), swapped = r.chance(.4), code = swapped ? heart(`pad.release("${b}")`, `pad.press("${b}")`) : heart(`pad.press("${b}")`, `pad.release("${b}")`);
        let v; do v = Array.from({ length: 4 }, () => r.int(0, 1)); while (new Set(v).size < 2);
        return {
          ask: `A program runs these lines again and again. Write down or up for the button ${b} after each reading.`,
          code,
          table: [["The pin reads", ...v.map(String)], [`${b} is`, ...v.map(() => null)]],
          blanks: v.map(q => ({ answer: (q === 0) !== swapped ? "down" : "up" })),
          why: `\`is_pressed\` is true when the pin reads 0. Then the program runs line 2, and otherwise line 4.${swapped ? " In this program the two are swapped." : ""}`,
          score: [[1, "Line 2 runs when the pin reads 0"], [1, "Line 4 runs when the pin reads 1"], [1, "All four cells are right"]],
          again: play(code, v).map(d => d.includes(b) ? "down" : "up"),
        };
      },
    },
    {
      id: "which-line", goal: 3, std: ["MS-PRO-RD-17"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [g, h] = r.sample(Object.keys(PIN), 2), name = r.pick(["Foil Pad", "Team Pad", "Class Pad", "Box Pad"]), b = r.pick(["A", "B", "X", "Y"]), pause = r.pick(["0.01", "0.02", "0.05"]);
        const [line, want] = r.pick([[1, `The wire moves from GPIO ${g} to GPIO ${h}.`], [2, `PadForge has to show the name "Pad ${r.int(2, 9)}".`], [8, "The program has to look at the pin half as often."]]);
        const code = `foil = Button(${g})\npad = Pad("${name}")\nwhile True:\n    if foil.is_pressed:\n        pad.press("${b}")\n    else:\n        pad.release("${b}")\n    sleep(${pause})`;
        const says = { 1: "Line 1 says which pin the program reads.", 2: "Line 2 says the name that PadForge shows.", 4: "Line 4 asks whether the foil is closed.", 8: "Line 8 says how long the program waits before it looks again." };
        return {
          ask: `${want} Which line has to change?`, code,
          choices: [1, 2, 4, 8].map(n => `Line ${n}`), right: [1, 2, 4, 8].indexOf(line), keepOrder: true, slips: [1, 2, 4, 8].map(n => n === line ? null : says[n]),
          why: says[line],
          again: `Line ${code.split("\n").findIndex(l => l.startsWith({ 1: "foil", 2: "pad =", 8: "    sleep" }[line])) + 1}`,
        };
      },
    },
    {
      id: "half-change", goal: 3, std: ["SC.7.PE.3.6", "§126.19(c)(2)(C)"], level: 3, points: 2, minutes: 2,
      make(r) {
        const [old, neu] = r.sample(["A", "B", "X", "Y"], 2), first = r.chance(), code = first ? heart(`pad.press("${neu}")`, `pad.release("${old}")`) : heart(`pad.press("${old}")`, `pad.release("${neu}")`), stuck = first ? neu : old, other = first ? old : neu;
        const end = play(code, [1, 0, 1]).at(-1);
        return {
          ask: `The foil has to press ${neu} in place of ${old}. Somebody changed only the marked line. What happens when you press and let go?`,
          code, mark: [first ? 2 : 4],
          choices: [`${stuck} goes down and stays down`, `${other} goes down and stays down`, `${stuck} goes down and comes up again`, `${other} goes down and comes up again`], right: 0,
          slips: [null, `Line 2 is the one that presses, and it says ${stuck}.`, `Look at line 4. It lets go of ${other}, and nothing lets go of ${stuck}.`, `Line 2 says ${stuck}, so ${other} never goes down.`],
          why: `Line 2 presses ${stuck}. Line 4 lets go of ${other}. No line lets go of ${stuck}.`,
          few: "Four buttons and two lines give 24 questions.",
          again: end.length === 1 ? `${end[0]} goes down and stays down` : "it comes up again",
        };
      },
    },
    {
      id: "looks-in-a-press", goal: 3, std: ["MS-PRO-RD-17"], level: 2, points: 2, minutes: 2,
      make(r) {
        const pause = r.pick([.01, .02, .05, .1]), n = r.int(3, 12), press = +(pause * n).toFixed(4);
        let c = 0; for (let t = 0; t < Math.round(press * 1000); t += Math.round(pause * 1000)) c++;
        return {
          ask: `A program looks at the foil and then runs \`sleep(${pause})\`, again and again. A press lasts ${press} ${press === 1 ? "second" : "seconds"}. About how many times does the program look during the press?`,
          number: n,
          slips: [[Math.round(1 / pause), "This is how often it looks in one whole second."], [+(press * pause).toFixed(4), "The two numbers were multiplied. Divide the press by the pause."], [Math.round(press * 100), "This would be right for a pause of 0.01 seconds."]],
          why: "It looks once in every pause. Count how many pauses fit into the press.",
          work: [`$${press} \\div ${pause} = ${n}$`],
          again: c,
        };
      },
    },
    {
      id: "where-is-it", goal: 4, std: ["2-CS-03", "7-8.NSD.3"], level: 2, points: 2, minutes: 2, family: "links",
      make(r) {
        const at = r.int(1, 2), b = r.pick(["A", "B", "X", "Y"]), bad = ["", `${b} stays dark`, "sees nothing"], good = ["changes from 1 to 0", `${b} lights up`, "sees the press"];
        const right = [[], [1, 2], [3, 4]][at], before = [0, 1, 3], after = [0, 2, 4];
        return {
          ask: "One link of a foil button is broken. A team looked at these places, one after the other. Which link can it be? Choose all.",
          given: [["Where they looked", "What it did"], ...WHERE.slice(0, at + 1).map((w, i) => [w[0], i === at ? bad[i] : good[i]])],
          choices: LINKS, rights: right, keepOrder: true,
          slips: LINKS.map((_, i) => right.includes(i) ? null : i < right[0] ? `The press got as far as ${WHERE[at - 1][0]}, so this link works.` : "An earlier place is already wrong. This link comes after it."),
          why: at === 1 ? "The number was right and the page was wrong. The broken link lies between the two." : "The page was right and the PC was wrong. The broken link lies between the two.",
          few: "Two places and four buttons give 8 questions.",
          again: LINKS.filter((_, i) => i >= before[at] && i <= after[at]),
        };
      },
    },
    {
      id: "surely-fine", goal: 4, std: ["2-CS-03", "7-8.NSD.3"], level: 2, points: 2, minutes: 2, family: "links",
      make(r) {
        const b = r.pick(["A", "B", "X", "Y"]), page = r.chance(.6), ok = page ? 3 : 1;
        return {
          ask: page ? `You press the foil, and ${b} lights up on PadForge's page. Which links work for sure? Choose all.` : `You press the foil, and \`watch.py\` changes from 1 to 0. You want ${b} in the game. Which links can still be broken? Choose all.`,
          choices: LINKS.slice(0, 4), rights: page ? [0, 1, 2] : [1, 2, 3], keepOrder: true,
          slips: LINKS.slice(0, 4).map((_, i) => i < ok === page ? null : page ? "The page shows what goes into the cable. It can't show what comes out." : "`watch.py` shows the change, so the foil and its wires close the circuit."),
          why: page ? "The press went through the foil, the program and PadForge to get to the page." : "`watch.py` shows that the foil and its wires close the circuit, and no more than that.",
          few: "Two places and four buttons give 8 questions.",
          again: page ? LINKS.slice(0, LINKS.indexOf("the cable to the PC")) : LINKS.slice(LINKS.indexOf("the program"), 4),
        };
      },
    },
    {
      id: "next-look", goal: 4, std: ["2-CS-03", "6-8.CS.3"], level: 3, points: 3, minutes: 3,
      make(r) {
        const b = r.pick(["A", "B", "X", "Y"]), k = r.int(0, 3);
        const [saw, sure, next, reason] = [
          ["`watch.py` changes from 1 to 0, but PadForge's page stays dark", "The foil, the wires and the pin work", "the program", "It is the next link after the pin"],
          ["`watch.py` stays at 1, pressed or open", "The circuit stays open, even while somebody presses", "the foil and the two wires", "They come before the first place that is wrong"],
          [`PadForge's page lights up ${b}, but the game sees nothing`, "The foil, the program and PadForge work", "the cable and then the game", "They are the only links after the page"],
          ["`watch.py` stays at 0, pressed or open", "The circuit stays closed, even when nobody presses", "the gap between the two pieces of foil", "Something lies across it, such as foil that is too long"],
        ][k];
        return {
          ask: `A foil button has to press ${b} in a game. ${big(saw)}. What do you know for sure? Where do you look next, and why?`,
          words: `${sure}. I look at ${next}. ${reason}.`,
          score: [[1, `Says what is sure: ${sure[0].toLowerCase() + sure.slice(1)}.`], [1, `Looks at ${next}.`], [1, "Gives a reason that uses what was seen."]],
          why: "Everything before a place that is right works. The fault lies between the last right place and the first wrong one.",
          few: "Four kinds of fault and four buttons give 16 questions.",
          again: [[["the program", "the foil and the two wires", "the cable and then the game", "the gap between the two pieces of foil"].indexOf(next), k], [/changes|lights/.test(saw), k % 2 === 0]],
        };
      },
    },
  ],
};
