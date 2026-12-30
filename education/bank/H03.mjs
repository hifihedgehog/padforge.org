// The questions of H03, The Cross.
//
// A pattern is four digits: up, down, left, right, and 1 is closed. A cross on a support is two stiff seesaws.
// `again` is the answer worked out a second time, by another way than the one that made the answer.
import { text } from "./lib.mjs";

const SIDES = ["up", "down", "left", "right"], ORDER = "The digits are always for up, down, left and right. 1 means closed.";
const code = on => SIDES.map(s => on.includes(s) ? "1" : "0").join("");
const ALL = Array.from({ length: 16 }, (_, i) => i.toString(2).padStart(4, "0"));
// A cross can make a pattern when no pair of digits reads 11.
const can = c => c.slice(0, 2) !== "11" && c.slice(2) !== "11", NINE = ALL.filter(can), SEVEN = ALL.filter(c => !can(c));
// The same nine once more, as every position of one seesaw with every position of the other.
const SEESAW = ["00", "10", "01"], NINE2 = SEESAW.flatMap(a => SEESAW.map(b => a + b));
const PLACE = { "the upper left corner": ["up", "left"], "the upper right corner": ["up", "right"], "the lower left corner": ["down", "left"], "the lower right corner": ["down", "right"],
    "the upper arm": ["up"], "the lower arm": ["down"], "the left arm": ["left"], "the right arm": ["right"] };
const other = { up: "down", down: "up", left: "right", right: "left" }, Name = s => s[0].toUpperCase() + s.slice(1), WORD = { 3: "three", 4: "four", 5: "five", 6: "six", 7: "seven", 8: "eight", 9: "nine", 10: "ten" };
const at = w => `${/corner/.test(w) ? "In" : "On"} ${w}`;
const from = on => `That pattern comes from ${Object.keys(PLACE).find(k => code(PLACE[k]) === code(on))}.`;
const flip = c => [...c].map(d => d === "1" ? "0" : "1").join(""), back = c => [...c].reverse().join("");

export default {
  lesson: "H03",
  title: "The Cross",
  grades: [6, 8],
  goals: [
    "Find all patterns that four switches can make, and those that a cross on a support makes.",
    "Explain why seven of the sixteen patterns can't happen.",
    "Read a drawing and three claims of a patent, and tell what the patent protects.",
  ],
  questions: [
    {
      id: "push-to-digits", family: "digits", goal: 1, std: ["RST.6-8.4"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [where, on] = r.pick(Object.entries(PLACE)), c = code(on);
        const wrong = on.length === 2 ? [[code([other[on[0]], on[1]]), from([other[on[0]], on[1]])], [code([on[0], other[on[1]]]), from([on[0], other[on[1]]])], [code([on[0]]), "A corner closes two contacts."], [code(["up", "down"]), "Up and down can't both be closed."]]
          : [[code([other[on[0]]]), "The two digits of a pair were swapped."], [flip(c), "1 means closed. Here 0 was read as closed."], [back(c), "The order was read from the right."], [code(on[0] === "up" || on[0] === "down" ? [on[0], "right"] : ["up", on[0]]), "One arm closes one contact."]];
        const list = wrong.filter(([w], i) => w !== c && wrong.findIndex(q => q[0] === w) === i).slice(0, 3), order = r.shuffle([[c], ...list]);
        return {
          ask: `A thumb pushes ${on.length === 2 ? "into " : ""}${where} of a cross on a support. ${ORDER} Which pattern comes?`,
          choices: order.map(q => q[0]), right: order.findIndex(q => q.length === 1), slips: order.map(q => q[1] ?? null),
          why: on.length === 2 ? `${Name(on[0])} and ${on[1]} are closed, so their two digits are 1.` : `Only the contact under that arm closes, so one digit is 1.`,
          again: NINE2.find(p => [...p].every((d, i) => (d === "1") === on.includes(SIDES[i]))),
          few: "There are eight places to push.",
        };
      },
    },
    {
      id: "digits-to-push", family: "digits", goal: 1, std: ["RST.6-8.4"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [where, on] = r.pick(Object.entries(PLACE)), c = code(on), pool = Object.entries(PLACE).filter(([, q]) => q.length === on.length && code(q) !== c), wrong = r.sample(pool, 3), order = r.shuffle([[where, on], ...wrong]);
        return {
          ask: `A cross on a support sends ${c}. ${ORDER} Where is the thumb?`,
          choices: order.map(([w]) => at(w)), right: order.findIndex(([w]) => w === where), slips: order.map(([w, q]) => w === where ? null : `That push gives ${code(q)}.`),
          why: on.length === 2 ? `The digits for ${on.join(" and ")} are 1.` : `The digit for ${on[0]} is 1.`,
          again: at(Object.keys(PLACE).find(k => { const q = PLACE[k]; return q.length === [...c].filter(d => d === "1").length && q.every(s => c[SIDES.indexOf(s)] === "1"); })),
          few: "There are eight places to push, and the other choices change.",
        };
      },
    },
    {
      id: "how-many-patterns", family: "count", goal: 1, std: ["MP3"], level: 1, points: 1, minutes: 1,
      make(r) {
        const n = r.int(3, 7), what = r.pick(["A box", "A panel", "A toy", "A game pad", "A remote"]);
        return {
          ask: `${what} has ${WORD[n]} switches. Each one is open or closed. How many patterns can they make?`,
          number: 2 ** n, slips: [[2 * n, "The switches were counted twice. Each new switch doubles the number of patterns."], [2 ** n - 1, "The pattern with every switch open was forgotten."], [n * n, "The number of switches was multiplied by itself."]],
          why: "Each new switch doubles the number of patterns.", work: [`${"2 × ".repeat(n - 1)}2 = ${text(2 ** n)}`],
          again: Array.from({ length: 200 }, (_, i) => i.toString(2)).filter(s => s.length <= n).length,
          few: "Five numbers of switches are left when the answer has to stay a number that a head can find.",
        };
      },
    },
    {
      id: "seesaws", goal: 1, std: ["MP3", "§111.27(b)(1)(G)"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const n = r.int(2, 4), what = r.pick(["A toy", "A playground", "A model", "A machine"]), side = r.pick(["left", "right"]);
        let k = 0; for (let v = 0; v.toString(3).length <= n; v++) k++;
        return {
          ask: `${what} has ${n === 2 ? "two" : WORD[n]} seesaws. Each one is down on the ${side}, down on the ${side === "left" ? "right" : "left"}, or level. How many different positions can they show together?`,
          number: 3 ** n, slips: [[3 * n, "The positions were added. Every position of one seesaw goes with every position of the next one."], [2 ** n, "Level was forgotten. It is a position too."], [2 * n, "The ends were counted."]],
          why: "Every position of one seesaw goes with every position of the others, so the threes are multiplied.", work: [`${"3 × ".repeat(n - 1)}3 = ${3 ** n}`],
          again: k, few: "Three numbers of seesaws fit a head.",
        };
      },
    },
    {
      id: "round-key", goal: 1, std: ["MP3"], level: 3, points: 2, minutes: 2,
      make(r) {
        const n = r.int(5, 10), what = r.pick(["round key", "round pad", "disc"]);
        let k = 0; for (let v = 0; v < 2 ** n; v++) { const on = [...v.toString(2).padStart(n, "0")].map(Number), s = on.reduce((a, b) => a + b, 0); if (s < 2 || (s === 2 && on.some((b, i) => b && on[(i + 1) % n]))) k++; }
        return {
          ask: `A ${what} tips on a support. Under it, ${WORD[n]} contacts lie in a circle. A push closes one contact, or two that lie side by side. How many patterns can it make? Count letting go too.`,
          number: 2 * n + 1, slips: [[2 * n, "Letting go is a pattern too."], [n + 1, "The pushes between two contacts were forgotten."], [2 ** n, `That is what ${WORD[n]} separate switches can make.`], [n, "Only the pushes on one contact were counted."]],
          why: `${n} pushes close one contact, ${n} close two neighbors, and letting go closes none.`, work: [`${n} + ${n} + 1 = ${2 * n + 1}`],
          again: k, few: "Six numbers of contacts, and three names for the key.",
        };
      },
    },
    {
      id: "count-the-rest", family: "count", goal: 2, std: ["MP3", "§111.27(b)(1)(G)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const n = r.pick([4, 5, 6]), k = 2 ** (n - 2), both = 2 ** (n - 4), rest = 2 ** n - 2 * k + both, [a, b, c, d] = r.pick([["up", "down", "left", "right"], ["A", "B", "X", "Y"], ["red", "blue", "green", "yellow"]]), pairs = r() < .5 ? [[a, b], [c, d]] : [[c, d], [a, b]];
        const say = both === 1 ? "1 pattern has both pairs." : `${both} patterns have both pairs.`;
        return {
          ask: `${Name(WORD[n])} switches make ${2 ** n} patterns. In ${k} of them, ${pairs[0].join(" and ")} are both closed. In ${k}, ${pairs[1].join(" and ")} are both closed. ${say} How many patterns are left without a closed pair?`,
          number: rest, slips: [[2 ** n - 2 * k, "The patterns with both pairs were taken away twice."], [2 ** n - 2 * k - both, "The patterns with both pairs belong to the two groups already."], [2 ** n - k, "Only one of the two pairs was taken away."]],
          why: "Patterns with both pairs stand in both groups, so they are counted twice. Take that away once.", work: [`${k} + ${k} - ${both} = ${2 * k - both}`, `${2 ** n} - ${2 * k - both} = ${rest}`],
          again: Array.from({ length: 2 ** n }, (_, i) => i.toString(2).padStart(n, "0")).filter(p => p.slice(0, 2) !== "11" && p.slice(2, 4) !== "11").length,
          few: "Three numbers of switches, three sets of names, two orders.",
        };
      },
    },
    {
      id: "which-can", goal: 2, std: ["MP3"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const k = r.int(2, 3), yes = r.sample(NINE.filter(c => c !== "0000"), k), no = r.sample(SEVEN, 5 - k), list = r.shuffle([...yes, ...no]);
        return {
          ask: `${ORDER} Which patterns can a cross on a support make? Choose all.`,
          choices: list, rights: list.map((c, i) => can(c) ? i : -1).filter(i => i >= 0),
          slips: list.map(c => can(c) ? null : c === "1111" ? "All four are closed only when the support is gone." : `${c.slice(0, 2) === "11" ? "Up and down" : "Left and right"} are both closed here.`),
          why: "The cross can't close up with down, or left with right. One of the two always goes up.",
          again: list.filter(c => NINE2.includes(c)),
        };
      },
    },
    {
      id: "why-never", goal: 2, std: ["MP3", "§111.27(b)(1)(G)"], level: 3, points: 3, minutes: 3,
      make(r) {
        const c = r.pick(SEVEN.filter(q => q !== "1111")), [a, b] = c.slice(0, 2) === "11" ? ["up", "down"] : ["left", "right"];
        return {
          ask: `${ORDER} Explain why a cross on a support can never send ${c}. Say what happens to one arm when the other one is pushed down.`,
          words: `In ${c}, ${a} and ${b} are both closed. The cross is one stiff part that tips on its support. When the ${a} arm is pushed down, the ${b} arm goes up and its contact opens. So the two can't be closed at once.`,
          score: [[1, `Says that ${c} means ${a} and ${b} at the same time.`], [1, "Says that one arm goes up when the arm across from it goes down."], [1, "Gives the reason: the cross is one stiff part, and it tips on the support."]],
          again: [[c[SIDES.indexOf(a)], "1"], [c[SIDES.indexOf(b)], "1"], [NINE2.includes(c) ? 1 : 0, 0]],
          why: "The cross is one stiff part. Two arms across from each other can't both be down.",
          few: "Six patterns can be asked for.",
        };
      },
    },
    {
      id: "worn-support", goal: 2, std: ["MP3"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const names = ["A", "B", "C", "D"], bad = r.int(0, 3), odd = r.pick(SEVEN), at = r.int(0, 2), rows = names.map(() => r.sample(NINE, 3)); rows[bad][at] = odd;
        return {
          ask: `${ORDER} Each of four old controllers is pushed three times on its cross. In which one is the support worn down?`,
          given: [["Controller", "Push 1", "Push 2", "Push 3"], ...rows.map((q, i) => [names[i], ...q])],
          choices: names, right: bad, keepOrder: true,
          slips: names.map((_, i) => i === bad ? null : "A cross on a good support can make all three of these patterns."),
          why: `${odd} has ${odd.slice(0, 2) === "11" ? "up with down" : "left with right"}. A cross on a good support can't do that.`,
          again: names[rows.findIndex(q => q.some(c => !NINE2.includes(c)))],
        };
      },
    },
    {
      id: "claim-covers", family: "claims", goal: 3, std: ["RH.6-8.1"], level: 2, points: 2, minutes: 2,
      make(r) {
        const shape = r.pick(["round", "square", "six-sided", "star-shaped"]), n = r.pick([3, 4, 5, 6, 8]), layer = "over a soft layer", under = `${WORD[n]} contacts`;
        const list = [[`One ${shape} key on a support, ${layer} with ${under}`], [`One ${shape} key without a support, ${layer} with ${under}`, "The support is missing."], [`${Name(WORD[n])} separate buttons, ${layer} with ${under}`, "There is one button for each contact, and no key that tips on a support."], [`One ${shape} key that slides on a flat board, ${layer} with ${under}`, "A key that slides has no support to tip on."]];
        const order = r.shuffle(list);
        return {
          ask: "Claim 1 of the patent for the cross asks for one key on a support, several contacts below it, and a soft layer that lifts the key again. Which of these has every part on the list?",
          choices: order.map(q => q[0]), right: order.findIndex(q => q.length === 1), slips: order.map(q => q[1] ?? null),
          why: "Check the list part by part. Claim 1 doesn't say which shape the key has.",
          again: list.map(q => q[0]).find(s => /^One/.test(s) && / on a support/.test(s) && !/slides/.test(s)),
          few: "Four shapes and five numbers of contacts.",
        };
      },
    },
    {
      id: "which-claims", family: "claims", goal: 3, std: ["RH.6-8.1"], level: 3, points: 2, minutes: 2,
      make(r) {
        const [cross, screen] = r.pick([[true, false], [true, false], [false, true], [false, false]]), shape = cross ? "a cross with four arms" : r.pick(["a round key", "a square key", "a star-shaped key"]), thing = screen ? r.pick(["A pocket game with a screen", "A small game for the hand, with a screen,"]) : r.pick(["A pad for a game console, without a screen,", "A remote for a toy car, without a screen,"]);
        const rights = cross ? [0, 1] : [1, 2], names = ["Claim 1", "Claim 8", "Claim 9"];
        return {
          ask: `${thing} has ${shape} on a support, over a soft layer with contacts. Which claims ${cross ? "describe it" : "ask for something it lacks"}? Choose all.`,
          given: [["Claim", "What it asks for"], ["Claim 1", "A key on a support, contacts, and a soft layer"], ["Claim 8", "The same, and the key is a cross with four arms"], ["Claim 9", "A small game with a screen, and four arms on a support"]],
          choices: names, rights, keepOrder: true,
          slips: [cross ? null : "Claim 1 names no shape, and this thing has all it asks for.", null, cross ? "Claim 9 asks for a screen, and this thing has none." : null],
          why: cross ? "Claim 9 asks for a screen, and this thing has none." : "Claims 8 and 9 ask for four arms. Claim 1 doesn't name a shape.",
          again: cross ? [names[0], names[1], !/without a screen/.test(thing) && names[2]].filter(Boolean) : [names[0], names[1], names[2]].filter((_, i) => i && !/cross/.test(shape)),
          few: "Three kinds of things in several words.",
        };
      },
    },
    {
      id: "where-it-says", goal: 3, std: ["RST.6-8.4"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [ask, right, wrong, why] = r.pick([
          ["Where does a patent say what it protects?", "In its claims", [["In its drawings", "A drawing shows one way to build the thing."], ["In its title", "The title only names the thing."], ["In the inventor's name", "The name says who had the idea."]], "The drawings show one way to build the thing. The claims at the end say what is protected."],
          ["What is a claim of a patent?", "A sentence that says what is protected", [["A drawing of the invention", "A drawing shows one way to build the thing."], ["A price for the invention", "A patent has no price list."], ["A test of the invention", "A claim tests nothing. It lists parts."]], "A patent ends with numbered claims. Each one lists the parts of the thing that it protects."],
          ["In a patent, two drawings show a part with the number 13. What does that tell you?", "Both drawings show the same part", [["The part is 13 millimeters long", "The number is a name and no length."], ["The patent has 13 drawings", "The number belongs to a part."], ["The part is in claim 13", "Parts and claims are counted apart."]], "A part keeps its number in every drawing and in the text."],
          ["Why does a patent put numbers on the parts in its drawings?", "So that the text can name each part", [["So that a reader can build them in order", "The numbers are names. They give no order."], ["So that a reader knows how many there are", "Many numbers are left out."], ["So that a reader can see their size", "The numbers are names and no lengths."]], "A part keeps its number in every drawing and in the text."],
        ]);
        const order = r.shuffle([[right], ...wrong]);
        return { ask, choices: order.map(q => q[0]), right: order.findIndex(q => q.length === 1), slips: order.map(q => q[1] ?? null), why, again: right, few: "Four questions on how a patent is read." };
      },
    },
    {
      id: "is-it-free", goal: 3, std: ["RH.6-8.1", "Analysis Skills 6-8, Research 4"], level: 3, points: 3, minutes: 3,
      make(r) {
        const shape = r.pick(["round", "square", "star-shaped"]), who = r.pick(["A company", "A toy maker", "A school club"]), year = r.pick([1988, 1989, 1990, 1991]);
        return {
          ask: `It is ${year}, and the patent for the cross is in force. ${who} wants to sell a ${shape} key on a support, over a soft layer with contacts. "The patent is about a cross," they say, "so we are free to do it." Are they right? Use claim 1 as it stands below.`,
          given: [["Claim", "What it asks for"], ["Claim 1", "A key on a support, contacts, and a soft layer"]],
          words: `No. Claim 1 asks for a key on a support, contacts and a soft layer. The ${shape} key has all of these parts. Claim 1 doesn't name the shape of the key, so it covers a ${shape} one too.`,
          score: [[1, "Says no."], [1, "Finds every part of claim 1 in the new key: the support, the contacts, the soft layer."], [1, "Says that claim 1 doesn't name a shape."]],
          why: "A thing is covered when it has every part on the list of a claim. The shape isn't on the list of claim 1.",
          again: [[shape === "cross" ? 1 : 0, 0], [year > 1987 ? 1 : 0, 1]],
          few: "Three shapes, three makers and four years.",
        };
      },
    },
  ],
};
