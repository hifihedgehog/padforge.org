// The questions of E02, Two-Button Messages.
//
// Every question brings the codes it needs, so nobody has to know Morse by heart.
// `again` is the answer worked out a second time, by another way.
//
// The three questions of level 3 are one family, "say why". So form A and form B have
// one each, and both forms are about as hard.

const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
const MORSE = Object.fromEntries("AB BAAA BABA BAA A AABA BBA AAAA AA ABBB BAB ABAA BB BA BBB ABBA BBAB ABA AAA B AAB AAAB ABB BAAB BABB BBAA".split(" ").map((p, i) => [ABC[i], p]));
const LETTER = Object.fromEntries(Object.entries(MORSE).map(([c, p]) => [p, c]));
const place = c => ABC.indexOf(c) + 1;                                                             // A is 1
const five = c => (place(c) - 1).toString(2).padStart(5, "0").replaceAll("0", "A").replaceAll("1", "B");
const show = p => [...p].join(" ");
const flip = (p, i) => p.slice(0, i) + (p[i] === "A" ? "B" : "A") + p.slice(i + 1);
const starts = (p, q) => p !== q && (p.startsWith(q) || q.startsWith(p));
const ORDER = ["first", "second", "third", "fourth", "last"];
const add = a => a.reduce((s, v) => s + v, 0);
const presses = w => ({ count: add([...w].map(place)), five: 5 * w.length, morse: add([...w].map(c => MORSE[c].length)) });

const WORDS = "CAT DOG HEN COW FOX OWL ANT BEE FROG GOAT DUCK BIRD FISH TREE LEAF SEED ROOT RAIN SNOW WIND MOON STAR BOOK DESK LAMP DOOR SHIP BOAT BUS TRAIN ROAD HILL LAKE SAND ROCK MILK BREAD SOUP PEAR PLUM NUT EGG CUP PLATE SPOON HOUSE".split(" ");
const SHORT = WORDS.filter(w => w.length < 5);
// pick-a-code prints the counts of its word, so its words are never those of the sums.
const OTHER = "BALL KITE DRUM RING COAT SOCK SHOE GLOVE BENCH CLOCK CHAIR TABLE PAPER PEN PAINT BRUSH STONE RIVER CLOUD STORM NIGHT NORTH SOUTH EAST WEST BRIDGE TOWER GATE WALL ROOF FLOOR STREET CORNER PARK FIELD FOREST GARDEN FLOWER GRASS HORSE SHEEP MOUSE TIGER ZEBRA SNAKE".split(" ");
const SAY = ["YES", "NO", "HELP", "WAIT", "STOP", "GO", "COME", "LOOK", "LEFT", "RIGHT", "UP", "DOWN"];

/** Every way to read a row of presses as Morse letters. */
const readings = p => p === "" ? [[]] : [1, 2, 3, 4].filter(n => n <= p.length && LETTER[p.slice(0, n)]).flatMap(n => readings(p.slice(n)).map(rest => [LETTER[p.slice(0, n)], ...rest]));
/** The words in a row of presses, taken off its front one by one. The code needs no pause. */
function take(row, code) {
  const out = [];
  while (row) { const w = Object.keys(code).find(k => row.startsWith(code[k])); if (!w) throw new Error(`nothing starts with ${row}`); out.push(w); row = row.slice(code[w].length); }
  return out;
}
// A letter whose presses are also two other letters, without a pause between them. In the other order the two would be other presses.
const SPLIT = ABC.flatMap(c => [1, 2, 3].filter(n => n < MORSE[c].length).map(n => [c, LETTER[MORSE[c].slice(0, n)], LETTER[MORSE[c].slice(n)]])).filter(([, x, y]) => x && y && MORSE[x] + MORSE[y] !== MORSE[y] + MORSE[x]);
// Two letters that one flipped press of Five turns into each other.
const TURNS = ABC.flatMap(c => [0, 1, 2, 3, 4].map(i => [c, i, ABC[parseInt(flip(five(c), i).replaceAll("A", "0").replaceAll("B", "1"), 2)]])).filter(t => t[2]);

export default {
  lesson: "E02",
  title: "Two-Button Messages",
  grades: [3, 5],
  goals: [
    "Send a word with two buttons in three different codes.",
    "Count presses, and use the counts to say which code fits a job.",
    "Show what one wrong press does to a message.",
    "Invent a code and check that nobody can mix it up.",
  ],
  questions: [
    {
      id: "count-letters", goal: 1, std: ["2-3.NSD.4"], level: 1, points: 1, minutes: 1,
      make(r) {
        const n = r.sample([2, 3, 4, 5, 6, 7, 8, 9, 10], 3), row = by => n.map(v => ABC[v - 1 + by]).join(" ");
        return {
          ask: `With Count, A is 1 press, B is 2, C is 3, and so on. You read ${n[0]}, ${n[1]} and ${n[2]} presses. Which letters are these?`,
          ...r.options(row(0), [
            [row(1), "Each letter is one too far. A is 1, so counting starts at A."],
            [row(-1), "Each letter is one too early. A is 1, so counting starts at A."],
            [[...n].reverse().map(v => ABC[v - 1]).join(" "), "The letters were read from the end."],
            [[n[1], n[0], n[2]].map(v => ABC[v - 1]).join(" "), "The first two letters changed places."],
          ]),
          why: `Count along the alphabet. ${n.map(v => `Letter ${v} is ${ABC[v - 1]}`).join(". ")}.`,
          again: n.map(v => String.fromCharCode(64 + v)).join(" "),
        };
      },
    },
    {
      id: "five-halves", goal: 1, std: ["4.DA.1.c", "2-3.NSD.4"], level: 2, points: 2, minutes: 2,
      make(r) {
        const from = r.int(0, 18), row = ABC.slice(from, from + 8), p = [0, 1, 2].map(() => r.pick(["A", "B"])).join("");
        const at = q => row[parseInt(q.replaceAll("A", "0").replaceAll("B", "1"), 2)], back = [...p].reverse().join("");
        let left = row; for (const k of p) left = k === "A" ? left.slice(0, left.length / 2) : left.slice(left.length / 2);
        return {
          ask: `8 letters stand in a row: ${row.join(" ")}. A keeps the left half, B keeps the right half. You press ${p[0]}, then ${p[1]}, then ${p[2]}. Which letter is left?`,
          ...r.options(at(p), [
            [at([...p].map(k => k === "A" ? "B" : "A").join("")), "A and B were mixed up. A keeps the left half."],
            ...(back === p ? [] : [[at(back), "The presses were read from the end."]]),
            [at(flip(p, 2)), "The first two presses are right. The last one keeps the other letter."],
            [at(flip(p, 0)), "The first press keeps the other half."],
            [at(flip(p, 1)), "The second press keeps the other half."],
          ]),
          why: `8 letters, then ${(p[0] === "A" ? row.slice(0, 4) : row.slice(4)).join(" ")}, then two letters, then one: ${at(p)}.`,
          again: left[0],
        };
      },
    },
    {
      id: "no-pause", goal: 1, std: ["2-3.NSD.4", "4.PS4.C"], level: 2, points: 1, minutes: 1,
      make(r) {
        const [c, x, y] = r.pick(SPLIT), p = MORSE[c];
        const all = readings(p).map(l => l.join(" "));
        return {
          ask: `In Morse, ${c} is ${show(p)}, ${x} is ${show(MORSE[x])}, and ${y} is ${show(MORSE[y])}. You press ${show(p)} without a pause. What can your friend read?`,
          ...r.options(`${c} or ${x} ${y}`, [
            [`Only ${c}`, `Without a pause it can also be ${x} and then ${y}.`],
            [`Only ${x} ${y}`, `Without a pause it can also be the one letter ${c}.`],
            [`Only ${y} ${x}`, "The two letters are in the wrong order."],
          ]),
          why: "In Morse a pause ends each letter. Without it, your friend can read one letter or two.",
          again: all.includes(c) && all.includes(`${x} ${y}`) && !all.includes(`${y} ${x}`) ? `${c} or ${x} ${y}` : "",
        };
      },
    },
    {
      id: "five-size", goal: 2, std: ["SC.5.PE.2.3"], level: 1, points: 1, minutes: 1, family: "sum",
      make(r) {
        const w = r.pick(WORDS); let again = 0; for (const c of w) again += five(c).length;
        return {
          ask: `With Five, every letter takes 5 presses. How many presses does ${w} take?`,
          number: 5 * w.length, unit: "presses",
          slips: [[w.length, "The letters were counted, not the presses."], [5 + w.length, "The numbers were added. Each letter takes 5 presses."], [5, "This is one letter only."]],
          why: `${w} has ${w.length} letters. ${w.length} times 5 is ${5 * w.length}.`,
          again,
        };
      },
    },
    {
      id: "morse-sum", goal: 2, std: ["SC.5.PE.2.3", "§112.6(b)(2)(B)"], level: 2, points: 2, minutes: 2, family: "sum",
      make(r) {
        const w = r.pick(SHORT), p = [...w].map(c => MORSE[c]), n = presses(w).morse, long = Math.max(...p.map(q => q.length)), all = p.join("");
        const slips = [[w.length, "The letters were counted, not the presses."], [long, "Only the longest letter was counted."], [all.replaceAll("B", "").length, "Only the presses of A were counted."], [all.replaceAll("A", "").length, "Only the presses of B were counted."]];
        return {
          ask: `The table shows the letters of ${w} in Morse. How many presses does the word take?`,
          given: [["Letter", ...w], ["Morse", ...p.map(show)]],
          number: n, unit: "presses", slips: slips.filter(([v], i) => v && v !== n && slips.findIndex(s => s[0] === v) === i),
          why: `Count the presses of each letter and add them: ${p.map(q => q.length).join(" + ")} = ${n}.`,
          again: all.replaceAll("A", "").length + all.replaceAll("B", "").length,
        };
      },
    },
    {
      id: "three-sums", goal: 2, std: ["4-PS4-3", "§112.5(b)(2)(D)"], level: 2, points: 3, minutes: 3, family: "sum",
      make(r) {
        const w = r.pick(SHORT), n = presses(w);
        return {
          ask: `How many presses does ${w} take in each code? Add the presses of its letters.`,
          given: [["Letter", ...w], ["Count", ...[...w].map(c => String(place(c)))], ["Five", ...[...w].map(() => "5")], ["Morse", ...[...w].map(c => String(MORSE[c].length))]],
          table: [["Code", `Presses for ${w}`], ["Count", null], ["Five", null], ["Morse", null]],
          blanks: [{ answer: n.count }, { answer: n.five }, { answer: n.morse }],
          score: [[1, "Count is right."], [1, "Five is right."], [1, "Morse is right."]],
          why: `Count: ${[...w].map(place).join(" + ")} = ${n.count}. Five: ${[...w].map(() => 5).join(" + ")} = ${n.five}. Morse: ${[...w].map(c => MORSE[c].length).join(" + ")} = ${n.morse}.`,
          again: [add([...w].map(c => c.charCodeAt(0))) - 64 * w.length, [...w].map(five).join("").length, [...w].map(c => MORSE[c]).join("").length],
        };
      },
    },
    {
      id: "pick-a-code", goal: 2, std: ["SEP Engaging in Argument from Evidence (3-5)", "1B-DA-07", "3-5.ETS1.C"], level: 3, points: 2, minutes: 2, family: "say why",
      make(r) {
        const w = r.pick(OTHER.filter(v => { const n = presses(v); return n.count > n.five && n.five > n.morse; })), n = presses(w);
        return {
          ask: `${w} takes ${n.count} presses with Count, ${n.five} with Five and ${n.morse} with Morse. You want to send it many times. Which code do you pick? Use a number to say why.`,
          words: `Morse. It takes only ${n.morse} presses, and Count takes ${n.count}. Another code is right too when a number carries it, such as: "Five, because every letter has 5 presses and I never have to wait."`,
          score: [[1, "Picks a code and gives a reason."], [1, "Uses a number that fits the reason."]], lines: 3,
          why: "Each code has something for it: few presses, no pause, or easy to learn. A number shows which one fits.",
          again: [[n.count, add([...w].map(c => c.charCodeAt(0) - 64))], [n.five, [...w].map(five).join("").length], [n.morse, [...w].map(c => MORSE[c]).join("").length]],
        };
      },
    },
    {
      id: "one-flip", goal: 3, std: ["§112.6(b)(2)(B)", "4.PS4.C"], level: 2, points: 2, minutes: 2,
      make(r) {
        const c = r.pick(ABC.filter(l => TURNS.filter(t => t[0] === l).length > 3)), four = r.sample(TURNS.filter(t => t[0] === c), 4), hit = r.pick(four);
        const row = [...four].sort((a, b) => a[2] < b[2] ? -1 : 1), right = row.indexOf(hit), step = 2 ** (4 - hit[1]);
        return {
          ask: `You send ${c} with Five: ${show(five(c))}. On the way the ${ORDER[hit[1]]} press flips. Which letter arrives?`,
          given: [["Letter", ...row.map(t => t[2])], ["Five", ...row.map(t => show(five(t[2])))]],
          choices: row.map(t => t[2]), right, keepOrder: true,
          slips: Object.fromEntries(row.map((t, i) => [i, `This arrives when the ${ORDER[t[1]]} press flips.`]).filter(([i]) => i !== right)),
          why: `${show(five(c))} turns into ${show(five(hit[2]))}, and that is ${hit[2]}.`,
          again: ABC[place(c) - 1 + (five(c)[hit[1]] === "A" ? step : -step)],
        };
      },
    },
    {
      id: "wrong-letters", goal: 3, std: ["SC.5.PE.2.3", "§112.5(b)(2)(B)"], level: 1, points: 2, minutes: 2,
      make(r) {
        const f = r.int(52, 66), m = r.int(70, 84);
        return {
          ask: "You send 100 letters with each code. On the way some presses flip. How many letters arrive wrong?",
          table: [["Code", "Right", "Wrong"], ["Five", String(f), null], ["Morse", String(m), null]],
          blanks: [{ answer: 100 - f }, { answer: 100 - m }],
          score: [[1, "Five is right."], [1, "Morse is right."]],
          why: `Right and wrong make 100. 100 minus ${f} is ${100 - f}, and 100 minus ${m} is ${100 - m}.`,
          again: [100 - m + (m - f), 100 - f - (m - f)],
        };
      },
    },
    {
      id: "who-notices", goal: 3, std: ["§112.7(b)(2)(B)", "4.PS4.C"], level: 3, points: 2, minutes: 2, family: "say why",
      make(r) {
        const [c, , y] = r.pick(TURNS);
        return {
          ask: `You send ${c} with Five. One press flips, and your friend reads ${y}. Can your friend see that something went wrong? Say why.`,
          words: `No. ${y} is a letter too, so it looks right. Your friend can only guess from the rest of the word.`,
          score: [[1, "Says no."], [1, `Says that ${y} is a letter too, or that it looks like any other letter.`]], lines: 3,
          why: `${show(five(c))} turned into ${show(five(y))}. Both are letters in Five.`,
          again: [[[...five(c)].filter((k, i) => k !== five(y)[i]).length, 1]],
        };
      },
    },
    {
      id: "repair", goal: 4, std: ["3-5-ETS1-3"], level: 2, points: 1, minutes: 1, family: "check",
      make(r) {
        const w = r.sample(SAY, 4), p = r.shuffle(["AA", "AB", "BA", "BB"]), twin = r.pick([0, 1, 2]), code = [p[0], p[1], p[2], p[twin]], all = ["AA", "AB", "BA", "BB"];
        return {
          ask: `${w[twin]} and ${w[3]} have the same code. Which new code for ${w[3]} makes all four codes differ?`,
          given: [["Word", ...w], ["Code", ...code.map(show)]],
          choices: all.map(show), right: all.indexOf(p[3]), keepOrder: true,
          slips: Object.fromEntries([0, 1, 2].map(i => [all.indexOf(p[i]), `${w[i]} has this code already.`])),
          why: `${show(p[3])} is the only one of the four that is still free.`,
          again: show(all.find(q => !code.includes(q))),
        };
      },
    },
    {
      id: "needs-a-pause", goal: 4, std: ["4-PS4-3"], level: 2, points: 1, minutes: 1, family: "check",
      make(r) {
        const [v, w] = r.sample(SAY, 2), P = ["A", "B", "AA", "AB", "BA", "BB", "AAB", "ABA", "BAB", "BBA"], pairs = P.flatMap(p => P.filter(q => q !== p).map(q => [p, q]));
        const say = ([p, q]) => `${v} is ${show(p)}, ${w} is ${show(q)}`, hit = r.pick(pairs.filter(([p, q]) => starts(p, q))), size = hit.join("").length;
        // The wrong choices are about as long as the right one.
        const fine = r.shuffle(pairs.filter(([p, q]) => !starts(p, q) && Math.abs(p.length + q.length - size) < 2));
        return {
          ask: "One of these codes needs a pause after each word. Which one?",
          ...r.options(say(hit), fine.slice(0, 5).map(q => [say(q), "Neither word is the beginning of the other one, so this code needs no pause."])),
          why: `${show(hit[0].length < hit[1].length ? hit[0] : hit[1])} is the beginning of ${show(hit[0].length < hit[1].length ? hit[1] : hit[0])}. Without a pause nobody knows where the word ends.`,
          again: [hit, ...fine.slice(0, 5)].filter(([p, q]) => { const n = Math.min(p.length, q.length); return p.slice(0, n) === q.slice(0, n); }).map(say).join(" / "),
        };
      },
    },
    {
      id: "read-a-code", goal: 4, std: ["4.PS4.C", "4-PS4-3"], level: 2, points: 2, minutes: 2,
      make(r) {
        const w = r.sample(SAY, 3), p = r.sample(["AA", "AB", "BA", "BB"], 3), code = Object.fromEntries(w.map((v, i) => [v, p[i]])), said = r.shuffle(w), row = said.map(v => code[v]).join("");
        return {
          ask: `A team made this code. It needs no pause. You read ${show(row)}. What does the team say?`,
          given: [["Word", ...w], ["Code", ...p.map(show)]],
          ...r.options(said.join(" "), [
            [[...said].reverse().join(" "), "The words were read from the end."],
            [[said[1], said[0], said[2]].join(" "), "The first two words changed places."],
            [[said[0], said[2], said[1]].join(" "), "The last two words changed places."],
            [[said[1], said[2], said[0]].join(" "), "The first word was put at the end."],
          ]),
          why: `Every word has 2 presses. Take them off the front, two at a time: ${said.map(v => `${show(code[v])} is ${v}`).join(", ")}.`,
          again: take(row, code).join(" "),
        };
      },
    },
    {
      id: "finish-the-code", goal: 4, std: ["4-PS4-3", "3-5-ETS1-2"], level: 3, points: 2, minutes: 2, family: "say why",
      make(r) {
        const [u, v, w] = r.sample(SAY, 3), k = r.pick(["A", "B"]), o = k === "A" ? "B" : "A", code = [k, o + "A", o + "B"];
        return {
          ask: `Your code for ${u} is ${k}. Give ${v} and ${w} a code, so that your team needs no pause.`,
          words: `${v} is ${show(code[1])}, and ${w} is ${show(code[2])}. Other answers are right too when both start with ${o} and neither is the beginning of the other one.`,
          score: [[1, `Both new codes start with ${o}.`], [1, "The two codes differ, and neither is the beginning of the other one."]], lines: 2,
          why: `${k} means ${u} at once, so no other code may start with ${k}.`,
          again: [[code.flatMap((p, i) => code.slice(i + 1).filter(q => starts(p, q))).length, 0], [new Set(code).size, 3]],
        };
      },
    },
  ],
};
