// The questions of H14, Same Button, Different Number.
//
// The controllers in these questions are made up. Their numbers come from the form's code, and each question brings the
// table or the line that a student needs. `again` works the answer out a second time, by another way.
const PLACES = ["bottom", "right", "left", "top"], LETTER = { bottom: "a", right: "b", left: "x", top: "y", Start: "start" };
const up = s => s[0].toUpperCase() + s.slice(1), many = (n, one, more = one + "s") => `${n} ${n === 1 ? one : more}`;
const WORDS = ["None", "One", "Two", "Three", "Four"];

/** A made-up controller: four round buttons with four numbers in a row, in any order, and Start with a higher one. */
const pad = r => { const low = r.int(0, 1), n = r.shuffle([0, 1, 2, 3].map(v => v + low)); return { bottom: n[0], right: n[1], left: n[2], top: n[3], Start: r.int(6, 11) }; };
const one = p => [["Place", ...[...PLACES, "Start"].map(up)], ["Number", ...[...PLACES, "Start"].map(k => String(p[k]))]];
const cell = (t, k, row = 1) => t[row][t[0].indexOf(up(k))];
const all = pads => [["Controller", ...[...PLACES, "Start"].map(up)], ...pads.map((p, i) => ["ABC"[i], ...[...PLACES, "Start"].map(k => String(p[k]))])];
const two = pads => [["Controller", ...pads.map((_, i) => "ABCDE"[i])], ...["bottom", "Start"].map(k => [up(k), ...pads.map(p => String(p[k]))])];
/** The piece of a line in the list, and the way back from it. */
const piece = p => PLACES.map(k => `${LETTER[k]}:b${p[k]}`).join(",");
const sent = (line, letter) => +line.split(",").map(s => s.split(":b")).find(s => s[0] === letter)[1];
const said = s => +s.match(/\d+/)[0];
const adds = (n, times) => Array.from({ length: times }, () => n).reduce((a, b) => a + b, 0);

/** Four answers to the same problem: what each one does, what it fixes, whom it leaves out. */
const FACTS = [
  { name: "XInput", does: "Names for pads that act like an Xbox 360 pad, four at most", fixes: "A game asks for a name and needs no table of its own.", out: "people whose pad doesn't act like an Xbox 360 pad, and a fifth player" },
  { name: "The volunteers' list", does: "One line for each model that somebody has added", fixes: "One line serves every game that uses the list.", out: "people whose model nobody has added" },
  { name: "Linux", does: "Drivers say south, east, west or north, old ones often don't", fixes: "Every program can ask for a place, whatever is printed there.", out: "people whose pad has an older driver, and people who don't use Linux" },
  { name: "The web's layout", does: "Numbered places on web pages, for pads the browser knows", fixes: "A page needs no table for the pads that the browser knows.", out: "people whose pad the browser doesn't know, and other programs" },
];
const facts = [["Answer", "What it does"], ...FACTS.map(f => [f.name, f.does])];

export default {
  lesson: "H14",
  title: "Same Button, Different Number",
  grades: [9, 12],
  goals: [
    "Write the table that makes one game work with four controllers.",
    "Read a line of a public list in which letters stand for places.",
    "Compare how many tables are needed with and without one imagined controller in the middle.",
    "Compare two answers to the same problem and say whom each one leaves out.",
  ],
  questions: [
    {
      id: "what-happens", goal: 1, std: ["AR-IO"], level: 1, points: 1, minutes: 1,
      make(r) {
        const p = pad(r), place = r.pick([...PLACES, "Start"]), n = p[place], kind = r.int(0, 2), free = [0, 1, 2, 3, 4, 6, 7, 8, 9, 10, 11].filter(v => v !== n), other = r.sample(free, 2);
        const jump = kind === 0 ? n : other[0], pause = kind === 1 ? n : other[1], t = one(p);
        return {
          ask: `A game says: button ${jump} jumps, button ${pause} pauses. This table shows what a controller sends. Somebody presses its ${place} button. What happens?`,
          given: t,
          choices: ["The figure jumps.", "The game pauses.", "Nothing happens."], right: kind, keepOrder: true,
          slips: [`This button sends ${n}. The game jumps at ${jump}.`, `This button sends ${n}. The game pauses at ${pause}.`, `The button sends ${n}, and the game waits for this number.`].map((s, i) => i === kind ? null : s),
          why: kind === 2 ? `The button sends ${n}. The game waits for ${jump} and ${pause}.` : `The button sends ${n}, and at ${n} the game ${kind ? "pauses" : "jumps"}.`,
          again: { [jump]: "The figure jumps.", [pause]: "The game pauses." }[cell(t, place)] ?? "Nothing happens.",
        };
      },
    },
    {
      id: "which-button", goal: 1, std: ["AR-IO"], level: 1, points: 1, minutes: 1,
      make(r) {
        const p = pad(r), k = r.pick(PLACES), t = one(p), name = q => `The ${q} button`;
        return {
          ask: `A game says that button ${p[k]} jumps. This table shows what a controller sends. Which of its buttons makes the figure jump?`,
          given: t,
          choices: PLACES.map(name), right: PLACES.indexOf(k), keepOrder: true,
          slips: PLACES.map(q => q === k ? null : `The ${q} button sends ${p[q]}.`),
          why: `The game waits for ${p[k]}, and here the ${k} button sends it.`,
          again: name(t[0][t[1].slice(0, 5).indexOf(String(p[k]))].toLowerCase()),
        };
      },
    },
    {
      id: "fill-the-table", goal: 1, std: ["3A-AP-21"], level: 2, points: 2, minutes: 2,
      make(r) {
        const pads = [pad(r), pad(r), pad(r)], k = r.pick(PLACES), t = all(pads);
        return {
          ask: `A player wants to jump with the ${k} button and pause with Start, on each of these controllers. Fill in the numbers that the game needs.`,
          given: t,
          table: [["Controller", "Jump", "Pause"], ...pads.map((_, i) => ["ABC"[i], null, null])],
          blanks: pads.flatMap(p => [{ answer: p[k] }, { answer: p.Start }]),
          why: `Read the column "${up(k)}" for the jump and the column "Start" for the pause.`,
          score: [[1, "The three numbers for the jump"], [1, "The three numbers for the pause"]],
          again: pads.flatMap((_, i) => [+cell(t, k, i + 1), +cell(t, "Start", i + 1)]),
        };
      },
    },
    {
      id: "how-many-can-play", goal: 1, std: ["3B-AP-15"], level: 2, points: 2, minutes: 2, family: "one-pair",
      make(r) {
        const [b, wrong] = r.sample([0, 1, 2], 2), [s, late] = r.sample([7, 8, 9, 10, 11], 2), n = r.int(1, 3);
        const rest = [[b, late], [wrong, s], [b, late], [wrong, late]].slice(0, 4 - n), pads = r.shuffle([...adds2(n, [b, s]), ...rest]).map(([x, y]) => ({ bottom: x, Start: y }));
        const right = pads.filter(p => p.bottom === b && p.Start === s).length, jumps = pads.filter(p => p.bottom === b).length, pauses = pads.filter(p => p.Start === s).length, either = pads.filter(p => p.bottom === b || p.Start === s).length;
        const slips = [[jumps, "These can jump. On some of them Start sends another number."], [pauses, "These can pause. On some of them the bottom button sends another number."], [either, "The controllers where one of the two works were counted, too."]].filter(([v], i, all) => v !== right && all.findIndex(q => q[0] === v) === i);
        return {
          ask: `A game says: button ${b} jumps, button ${s} pauses. The bottom button should jump, and Start should pause. With how many of these four controllers does that work?`,
          given: two(pads),
          number: right, slips,
          why: `Both numbers have to fit: ${b} for the bottom button and ${s} for Start.`,
          work: [`Bottom sends ${b} on ${jumps} of them. Start sends ${s} on ${pauses} of them.`, `Both fit on ${right}.`],
          again: jumps + pauses - either,
        };
      },
    },
    {
      id: "best-pair", goal: 1, std: ["3B-AP-15"], level: 3, points: 2, minutes: 3, family: "one-pair",
      make(r) {
        const [often, best] = r.sample([0, 1, 2, 3], 2), [s1, s2, s3] = r.sample([6, 7, 8, 9, 10, 11], 3);
        const pads = r.shuffle([[often, s1], [often, s2], [often, s3], [best, s2], [best, s2]]).map(([x, y]) => ({ bottom: x, Start: y }));
        const fits = (b, s) => pads.filter(p => p.bottom === b && p.Start === s).length, name = (b, s) => `${b} for the jump, ${s} for the pause`;
        let top = null; for (let b = 0; b < 12; b++) for (let s = 0; s < 12; s++) if (!top || fits(b, s) > top.n) top = { n: fits(b, s), name: name(b, s) };
        return {
          ask: "A game may listen to one pair of numbers, the same for all controllers. The bottom button should jump, and Start should pause. Which pair works with the most of these controllers?",
          given: two(pads),
          choices: [name(best, s2), name(often, s2), name(often, s1), name(best, s1)], right: 0,
          slips: [null, "Each number is the most common one in its row. One controller alone has both.", "One controller alone has this pair.", "No controller has this pair."],
          why: `Count the pairs and not the single numbers. ${name(best, s2)} fits two controllers, and every other pair fits one at most.`,
          again: top.name,
        };
      },
    },
    {
      id: "read-the-line", goal: 2, std: ["3A-CS-01"], level: 1, points: 1, minutes: 1, family: "line",
      make(r) {
        const n = r.sample([0, 1, 2, 3, 4, 5, 6, 7], 4), p = Object.fromEntries(PLACES.map((k, i) => [k, n[i]])), k = r.pick(PLACES), line = piece(p);
        return {
          ask: `In the volunteers' list, \`a\` is the bottom button, \`b\` the right one, \`x\` the left one and \`y\` the top one. A line says \`${line}\`. Which number does the ${k} button send?`,
          ...r.options(p[k], PLACES.filter(q => q !== k).map(q => [p[q], `This is \`${LETTER[q]}\`, the ${q} button.`])),
          why: `The ${k} button is \`${LETTER[k]}\` in the list, and \`${LETTER[k]}:b${p[k]}\` means button ${p[k]}.`,
          again: sent(line, LETTER[k]),
        };
      },
    },
    {
      id: "what-it-says", goal: 2, std: ["3A-CS-01"], level: 1, points: 1, minutes: 1, family: "line",
      make(r) {
        const k = r.pick(PLACES), n = r.int(2, 14), other = r.pick(PLACES.filter(q => q !== k)), L = LETTER[k].toUpperCase(), right = `The ${k} button sends ${n}.`;
        return {
          ask: `A line of the volunteers' list says \`${LETTER[k]}:b${n}\`. What does that mean?`,
          choices: [right, `The button marked ${L} sends ${n}.`, `The ${other} button sends ${n}.`, `The ${k} button is pressed ${n} times.`], right: 0,
          slips: [null, "The letter is the name of a place. What is printed there differs from pad to pad.", `The ${other} button is \`${LETTER[other]}\` in the list.`, "The number is the button's own number and counts nothing."],
          why: `\`${LETTER[k]}\` is the ${k} button, and \`b${n}\` is button ${n}.`,
          again: `The ${{ a: "bottom", b: "right", x: "left", y: "top" }[LETTER[k]]} button sends ${n}.`,
        };
      },
    },
    {
      id: "marked-button", goal: 2, std: ["3A-CS-01"], level: 2, points: 2, minutes: 2,
      make(r) {
        const p = pad(r), PRINT = { X: "top", A: "right", B: "bottom", Y: "left" }, sign = r.pick(Object.keys(PRINT)), k = PRINT[sign], line = piece(p), turned = Object.entries({ y: "X", b: "A", a: "B", x: "Y" }).find(q => q[1] === sign)[0];
        return {
          ask: `On a pad, X is printed on the top button, A on the right one, B on the bottom one and Y on the left one. Its line in the volunteers' list says \`${line}\`. Which number does the button marked ${sign} send?`,
          number: p[k],
          slips: [[sent(line, sign.toLowerCase()), `This is \`${sign.toLowerCase()}\` in the list. The list's letters are places, whatever is printed on the button.`]],
          why: `${sign} is printed on the ${k} button. The list calls this place \`${LETTER[k]}\`, and the line says \`${LETTER[k]}:b${p[k]}\`.`,
          again: sent(line, turned),
        };
      },
    },
    {
      id: "write-the-line", goal: 2, std: ["AR-IO"], level: 2, points: 2, minutes: 2,
      make(r) {
        const p = pad(r), all = [...PLACES, "Start"], text = all.map(k => `${LETTER[k]}:b${p[k]}`).join(",");
        // The other way: go through the numbers from low to high, then put the pieces in the order of the list.
        const again = Object.keys(p).sort((a, b) => p[a] - p[b]).map(k => [LETTER[k], `${LETTER[k]}:b${p[k]}`]).sort((a, b) => a[0] === "start" ? 1 : b[0] === "start" ? -1 : a[0] < b[0] ? -1 : 1).map(q => q[1]).join(",");
        return {
          ask: "This table shows what a controller sends. Write its piece of the line for the volunteers' list. Take the places in the order `a`, `b`, `x`, `y`, `start`, and put a comma between two of them.",
          given: one(p),
          text, slips: [[text.replaceAll(":b", ":"), "A `b` stands in front of the number. It says that a button sends it, and no axis."]],
          why: "`a` is the bottom button, `b` the right one, `x` the left one and `y` the top one.",
          score: [[1, "Five words in this order, each with a colon and a `b`"], [1, "Five right numbers"]],
          again,
        };
      },
    },
    {
      id: "both-ways", goal: 3, std: ["MP7", "3A-DA-10", "9-12.DA.9"], level: 2, points: 2, minutes: 1,
      make(r) {
        const g = r.int(3, 12), p = r.pick([5, 6, 8, 10, 12, 15, 20, 25, 30, 40]);
        return {
          ask: `There are ${g} games and ${p} controllers. How many tables does it take each way?`,
          table: [["Way", "Tables"], ["Each game has a table for each controller", null], ["One table each, for one imagined pad in the middle", null]],
          blanks: [{ answer: g * p }, { answer: g + p }],
          why: `Every game meets every controller: ${g} × ${p}. With one pad in the middle, each of them meets that pad alone: ${g} + ${p}.`,
          score: [[1, `${g} × ${p} = ${g * p}`], [1, `${g} + ${p} = ${g + p}`]],
          again: [adds(g, p), adds(1, g) + adds(1, p)],
        };
      },
    },
    {
      id: "one-more", goal: 3, std: ["3A-DA-10", "9-12.DA.9"], level: 2, points: 2, minutes: 2,
      make(r) {
        const g = r.int(4, 40), p = r.int(5, 60);
        return {
          ask: `There are ${g} games and ${p} controllers. A new controller comes out, and all games have to work with it. How many new tables does that take each way?`,
          table: [["Way", "New tables"], ["Each game has a table for each controller", null], ["One table each, for one imagined pad in the middle", null]],
          blanks: [{ answer: g }, { answer: 1 }],
          why: `Without the pad in the middle, each of the ${g} games needs a table for the new controller. With it, one table from the controller to that pad is enough.`,
          score: [[1, `${g}, one in each game`], [1, "1, for the new controller"]],
          again: [g * (p + 1) - g * p, (g + p + 1) - (g + p)],
        };
      },
    },
    {
      id: "is-it-worth-it", goal: 3, std: ["MP7", "3A-DA-10"], level: 3, points: 3, minutes: 2,
      make(r) {
        const g = r.pick([1, 1, 2, 3, 4, 5]), p = r.int(3, 14), a = g * p, m = g + p, saves = a > m;
        return {
          ask: `A team has ${many(g, "game")} and ${p} controllers. Does one imagined pad in the middle save tables here? Write both counts, then decide.`,
          words: `Each game with each controller takes ${g} × ${p} = ${a} tables. With one pad in the middle it takes ${g} + ${p} = ${m}. So the pad in the middle ${saves ? `saves ${many(a - m, "table")}` : `costs ${many(m - a, "table")} more`} here.`,
          score: [[1, `Finds ${a} tables without the pad in the middle.`], [1, `Finds ${m} tables with it.`], [1, saves ? `Says yes, ${a} is more than ${m}.` : `Says no, ${a} is less than ${m}.`]],
          why: g === 1 ? "A single game gains nothing from a pad in the middle. It needs a table for each controller either way, and one more for itself." : "A product grows faster than a sum. Two games with two controllers take 4 tables both ways. With more of them, the pad in the middle saves.",
          again: [[a, adds(p, g)], [m, adds(1, g + p)], [saves, (g - 1) * (p - 1) > 1]],
        };
      },
    },
    {
      id: "left-out", goal: 4, std: ["9-12.CS.1", "3A-AP-21"], level: 2, points: 1, minutes: 2,
      make(r) {
        const CASES = [
          [0, "Five friends want to play together. Each of them has an Xbox 360 pad, the list has a line for it, and the browser and the driver know it."],
          [0, "A pad acts quite unlike an Xbox 360 pad. The list has a line for it, and the browser and a new driver know it."],
          [1, "A pad acts like an Xbox 360 pad, and the browser and a new driver know it. Nobody has written a line for this model."],
          [2, "A pad acts like an Xbox 360 pad, the list has a line for it, and the browser knows it. Its driver is an old one."],
          [3, "A pad acts like an Xbox 360 pad, the list has a line for it, and it has a new driver. For the browser it is an unknown device."],
        ];
        const [i, story] = r.pick(CASES), key = ["Five friends|quite unlike", "Nobody has written", "an old one", "unknown device"].findIndex(w => new RegExp(w).test(story));
        return {
          ask: `${story} Which of the four answers leaves somebody out here?`,
          given: facts,
          choices: FACTS.map(f => f.name), right: i, keepOrder: true,
          slips: FACTS.map((f, j) => j === i ? null : `It leaves out ${f.out}. That is another case.`),
          why: `${FACTS[i].name} leaves out ${FACTS[i].out}.`,
          again: FACTS[key].name,
          few: "There are four answers, and each one leaves out groups of its own.",
        };
      },
    },
    {
      id: "compare-two", goal: 4, std: ["9-12.CS.1", "3B-AP-15"], level: 3, points: 3, minutes: 4,
      make(r) {
        const [i, j] = r.sample([0, 1, 2, 3], 2).sort((a, b) => a - b), A = FACTS[i], B = FACTS[j], name = f => f.name === "Linux" ? f.name : f.name[0] === "T" ? "t" + f.name.slice(1) : f.name;
        return {
          ask: `Compare two answers to the same problem, ${name(A)} and ${name(B)}. What does each one fix, and whom does it leave out?`,
          given: [facts[0], ...facts.slice(1).filter(q => q[0] === A.name || q[0] === B.name)],
          words: `${A.name}: ${A.fixes} It leaves out ${A.out}. ${B.name}: ${B.fixes} It leaves out ${B.out}.`,
          score: [[1, "Says for both what a game or a page no longer has to do by itself."], [1, `Names whom ${name(A)} leaves out: ${A.out}.`], [1, `Names whom ${name(B)} leaves out: ${B.out}.`]],
          why: "Each answer works for somebody and leaves somebody out. The table says for whom it was made.",
          again: [[A.name, facts[i + 1][0]], [B.name, facts[j + 1][0]]],
          few: "Two of four answers make six pairs.",
        };
      },
    },
  ],
};

/** The same pair several times. */
function adds2(n, pair) { return Array.from({ length: n }, () => pair); }
