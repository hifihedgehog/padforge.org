// The questions of B01, The Card Decides.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
const SIX = ["A", "B", "X", "Y", "LB", "RB"], FOUR = SIX.slice(0, 4);
const big = s => s[0].toUpperCase() + s.slice(1);
const button = b => `button ${b}`;
const list = l => l.length ? l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l.at(-1)}` : l[0] : "nothing";

// Rules are { what the PC sees: what drives it }. Everything a press does follows from them.
const same = set => Object.fromEntries(set.map(b => [b, b]));
const sees = (rules, press) => Object.keys(rules).filter(b => rules[b] === press);
const table = rules => [["The PC sees", "It is driven by"], ...Object.entries(rules)];
// The ways to write two buttons into one cell.
const cell = l => ({ answer: list(l), accept: l.length === 2 ? [`${l[1]} and ${l[0]}`, l.join(", "), [...l].reverse().join(", "), l.join(" + "), [...l].reverse().join(" + "), l.join(" "), [...l].reverse().join(" ")] : l.length ? [] : ["no button", "none", "-", "–"] });

// Every button of the set drives exactly one, and at least three have a new job.
function shuffled(r, set) {
  for (;;) { const d = r.shuffle(set), rules = Object.fromEntries(set.map((b, i) => [b, d[i]])); if (set.filter(b => rules[b] !== b).length >= 3 && !set.some(b => rules[b] !== b && rules[rules[b]] === b)) return rules; }
}

const HARD = ["a mouse", "a screen", "a memory card", "a game controller", "a USB cable", "a keyboard", "a printer", "a pair of headphones"];
const SOFT = ["a game", "a web browser", "a music app", "a drawing program", "a weather app", "a program for email", "a calculator app", "an app with maps"];

const MACHINES = [
  ["a music player", "to play music"], ["a weather station", "to measure the weather"], ["a photo frame", "to show pictures"], ["a doorbell with a camera", "to show who is at the door"],
  ["an old game machine", "to run games"], ["a controller adapter", "to pass presses on"], ["a robot toy", "to drive around"], ["a sign at a train station", "to show the next trains"],
];

// What goes in, the rule, what comes out.
const SYSTEMS = [
  ["an automatic door", "Somebody walks up to the door.", "If somebody is near, open.", "The door slides open."],
  ["a street light", "It gets dark outside.", "If it is dark, switch on.", "The lamp lights up."],
  ["a smoke alarm", "Smoke gets into the case.", "If there is smoke, be loud.", "The alarm beeps."],
  ["a heater", "The room has 60 degrees.", "If it has less than 68 degrees, heat.", "The heater gets warm."],
  ["a hand dryer", "Somebody holds wet hands under it.", "If hands are there, blow.", "Warm air comes out."],
  ["a parking gate", "A car stops in front of the gate.", "If a car waits, open.", "The bar goes up."],
  ["a robot vacuum", "The robot touches a wall.", "If something is in the way, turn around.", "The wheels turn the other way."],
  ["an elevator", "Somebody presses 3.", "If 3 is pressed, go to floor 3.", "The cabin moves to floor 3."],
  ["a garden sprinkler", "The soil gets dry.", "If the soil is dry, water it.", "Water runs onto the plants."],
  ["a crossing light", "Somebody presses the button at the street.", "If the button is pressed, stop the cars.", "The walk sign lights up."],
  ["a controller adapter", "A goes down on the controller.", "If A goes down, send B.", "The PC gets B."],
  ["a night light", "Somebody walks past in the dark.", "If something moves, switch on.", "The small lamp lights up."],
];

const JOBS = [["jump", "The player jumps"], ["run", "The player runs"], ["throw", "The player throws"], ["brake", "The car brakes"], ["honk", "The car honks"], ["kick", "The player kicks"]];

export default {
  lesson: "B01",
  title: "The Card Decides",
  grades: [6, 8],
  goals: [
    "Test a computer with and without its card, and tell what the hardware does and what the software does.",
    "Draw a system and label its input, its program and its output.",
    "Predict from a rule what will come out, then test it.",
    "Change a rule so that a button does another job.",
  ],
  questions: [
    {
      id: "hard-or-soft", goal: 1, std: ["SC.7.CO.1.3"], level: 1, points: 2, minutes: 1,
      make(r) {
        const hard = r.chance(), k = r.int(2, 3), pick = [...r.sample(hard ? HARD : SOFT, k), ...r.sample(hard ? SOFT : HARD, 5 - k)];
        return {
          ask: `Which of these are ${hard ? "hardware" : "software"}? Choose all.`,
          choices: pick, rights: pick.flatMap((t, i) => i < k ? [i] : []),
          slips: pick.map((t, i) => i < k ? null : hard ? `This is software. ${big(t)} is a program that a computer runs.` : `This is hardware. You can touch ${t}.`),
          why: hard ? "Hardware is what you can touch. The others are programs." : "Software is programs. The others are parts that you can touch.",
          again: pick.filter(t => /app|program|game$|browser/.test(t) !== hard),
        };
      },
    },
    {
      id: "best-proof", goal: 1, std: ["CCC Cause and Effect (6-8)"], level: 3, points: 2, minutes: 2,
      make(r) {
        const does = r.sample(["plays music", "shows a desktop", "passes presses on", "shows the weather", "runs old games"], 3);
        const b = r.pick(["old", "new"]), c = r.pick(["black", "white"]), [k1, k2] = r.sample([1, 2, 3], 2), other = { old: "new", new: "old", black: "white", white: "black" };
        const rows = r.shuffle([["fair", b, c, k1], ["fair", b, c, k2], ["board", other[b], c, r.pick([k1, k2])], ["cable", b, other[c], r.pick([k1, k2])]]);
        const pairs = []; for (let i = 0; i < 4; i++) for (let j = i + 1; j < 4; j++) pairs.push([i, j]);
        const good = pairs.findIndex(([i, j]) => rows[i][0] === "fair" && rows[j][0] === "fair"), bad = r.sample(pairs.filter((_, i) => i !== good), 3);
        const four = r.shuffle([pairs[good], ...bad]).sort((p, q) => p[0] - q[0] || p[1] - q[1]), name = ([i, j]) => `Tests ${i + 1} and ${j + 1}`;
        const differ = ([i, j]) => ["board", "cable", "card"].filter((_, n) => rows[i][n + 1] !== rows[j][n + 1]);
        return {
          ask: "A class wants to show that the card decides what the computer does. Which two tests are the best proof?",
          given: [["Test", "Board", "Cable", "Card", "The computer"], ...rows.map((q, i) => [String(i + 1), q[1], q[2], String(q[3]), does[q[3] - 1]])],
          choices: four.map(name), right: four.indexOf(pairs[good]), keepOrder: true,
          slips: four.map(p => { const d = differ(p); return p === pairs[good] ? null : d.includes("card") ? `The ${d.filter(w => w !== "card").join(" and the ")} changed too. So nobody knows what made the difference.` : `The card is the same in both. These tests show nothing about the card.`; }),
          why: "Only the card changes between these two tests. So only the card can be the reason for the new result.",
          again: name(pairs.filter(p => differ(p).join() === "card")[0]),
        };
      },
    },
    {
      id: "yes-or-no", goal: 1, std: ["CCC Cause and Effect (6-8)", "SC.7.CO.1.3"], level: 2, points: 3, minutes: 2,
      make(r) {
        const b = r.pick(FOUR), rows = r.sample([[true, true], [true, false], [false, true], [false, false]], 3), say = v => v ? "yes" : "no";
        return {
          ask: `A board is connected to a PC. PadForge is set up on its card. Somebody loads the page and presses ${b} on the controller. Write yes or no.`,
          table: [["Is the card in?", "Is the controller plugged into the board?", "Does the page open?", `Does the PC see ${b}?`], ...rows.map(([card, pad]) => [say(card), say(pad), null, null])],
          blanks: rows.flatMap(([card, pad]) => [{ answer: say(card) }, { answer: say(card && pad) }]),
          why: "The page comes from the program on the card. A press needs both, the program and a controller that sends it.",
          score: rows.map((_, i) => [1, `Row ${i + 1}: both cells`]),
          again: rows.flatMap(q => { const n = q.filter(Boolean).length; return [n === 2 || n === 1 && q[0] ? "yes" : "no", n === 2 ? "yes" : "no"]; }),
        };
      },
    },
    {
      id: "same-board", goal: 1, std: ["SC.7.CO.1.3"], level: 2, points: 3, minutes: 3,
      make(r) {
        const [m, n] = r.sample(MACHINES, 2);
        return {
          ask: `The same small computer board is in ${m[0]} and in ${n[0]}. How can one board do two jobs? Use the words hardware and software.`,
          words: `The board is the hardware, and it is the same in both. The software is different. One program tells the board ${m[1]}, and the other one tells it ${n[1]}.`,
          score: [[1, "Says that the hardware, the board, is the same."], [1, "Says that the software, the program on the card, is different."], [1, "Says that the software tells the board what to do."]],
          why: "The software decides which job the hardware does.",
          again: [[m[0] !== n[0], true], [/^to /.test(m[1]) && /^to /.test(n[1]), true]],
        };
      },
    },
    {
      id: "label-parts", goal: 2, std: ["CCC Systems and System Models (6-8)", "STEL-2M", "§126.17(c)(12)(A)"], level: 1, points: 2, minutes: 1,
      make(r) {
        const [name, ...lines] = r.pick(SYSTEMS), order = r.shuffle([0, 1, 2]), what = ["input", "program", "output"];
        return {
          ask: `This is what happens in ${name}. Write input, program or output beside each line.`,
          table: [["What happens", "Which part is it?"], ...order.map(i => [lines[i], null])],
          blanks: order.map(i => ({ answer: what[i], accept: i === 1 ? ["the program", "rule"] : [`the ${what[i]}`] })),
          why: "The input goes in. The program is the rule that decides. The output comes out.",
          score: [[1, "The program is right"], [1, "Input and output are right"]],
          again: order.map(i => lines[i].startsWith("If ") ? "program" : lines[i] === lines.at(-1) ? "output" : "input"),
        };
      },
    },
    {
      id: "steps-in-order", goal: 2, std: ["4-6.NSD.2", "CCC Systems and System Models (6-8)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const [p, q] = r.sample(FOUR, 2);
        // Each step begins where the one before it ends.
        const steps = [["finger", "controller", `The controller notices that ${p} is down.`], ["controller", "board", `The board gets ${p} from the controller.`], ["board", "rule", `The program finds the rule that ${p} drives ${q}.`], ["rule", "cable", `The board sends ${q} to the PC.`]];
        const order = r.shuffle([0, 1, 2, 3]);
        let at = "finger"; const place = {}; for (let n = 1; n <= 4; n++) { const s = steps.find(t => t[0] === at); place[s[2]] = n; at = s[1]; }
        return {
          ask: `On an adapter, ${p} drives the ${q} that the PC sees. A finger presses ${p}. Number the steps from 1 to 4.`,
          table: [["Step", "Number"], ...order.map(i => [steps[i][2], null])],
          blanks: order.map(i => ({ answer: i + 1 })),
          why: "The input comes first, then the program looks up its rule, and the output comes last.",
          score: [[1, "The input stands before the program"], [1, "The output stands after the program"]],
          again: order.map(i => place[steps[i][2]]),
        };
      },
    },
    {
      id: "missing-part", goal: 2, std: ["CCC Systems and System Models (6-8)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const b = r.pick(FOUR), k = r.int(0, 2), saw = r.pick([
          ["PadForge's page opens, but it shows no controller", "The page opens and says that it waits for a controller"],
          ["A light on the board is on, but no page opens", "The board has power, but the browser finds no page"],
          [`${b} lights up on PadForge's page, but the PC gets nothing`, `The page shows the press of ${b}, but the game never gets it`],
        ][k]);
        const parts = ["The input: no controller is connected to the board", "The program: no card is in the board", "The output: no data gets through the cable to the PC"];
        const slips = [
          [null, "The page comes from the program, so the program is running.", "The page shows no press yet. The fault comes before the cable."],
          ["The page comes from the board. It would open without a controller too.", null, "First the page has to open. It comes from the program on the card."],
          [`The page shows ${b}, so the press got in.`, `The page shows ${b}, so the program is running.`, null],
        ][k];
        return {
          ask: `Somebody presses ${b}, and the game does nothing. ${saw}. Which part of the system is missing?`,
          choices: parts, right: k, keepOrder: true, slips,
          why: ["The program runs, but nothing goes into it.", "Without the card there is no program, and without a program there is no page.", "Input and program work. The press gets lost on its way out."][k],
          few: "Three missing parts, two ways to notice each and four buttons give 24 questions.",
          again: parts[/shows no controller|waits for/.test(saw) ? 0 : /no page/.test(saw) ? 1 : 2],
        };
      },
    },
    {
      id: "read-rule", goal: 3, std: ["SC.7.PE.2.1"], level: 1, points: 1, minutes: 1,
      make(r) {
        const rules = shuffled(r, FOUR), p = r.pick(FOUR.filter(b => rules[b] !== b)), [out] = sees(rules, p);
        return {
          ask: `These are the rules of an adapter. Somebody presses ${p}. What does the PC see?`,
          given: table(rules),
          choices: FOUR.map(button), right: FOUR.indexOf(out), keepOrder: true,
          slips: FOUR.map(b => b === out ? null : b === rules[p] ? `The rules were read the wrong way around. Look for ${p} on the right side.` : b === p ? `On this adapter ${p} is driven by ${rules[p]}. Look for ${p} on the right side.` : `The rule for ${b} names ${rules[b]}.`),
          why: `Only one rule names ${p} on the right side. It is the rule for ${out}.`,
          again: button(table(rules).find((q, i) => i && q[1] === p)[0]),
        };
      },
    },
    {
      id: "all-seen", goal: 3, std: ["SC.7.PE.2.1", "MS-ALG-PS-03"], level: 2, points: 2, minutes: 2,
      make(r) {
        const p = r.pick(SIX), n = r.int(2, 3), hit = r.sample(SIX, n), rules = Object.fromEntries(SIX.map(b => [b, hit.includes(b) ? p : r.pick(SIX.filter(q => q !== p))]));
        return {
          ask: `These are the rules of an adapter. Somebody presses ${p}. Which buttons does the PC see? Choose all.`,
          given: table(rules),
          choices: SIX.map(button), rights: SIX.flatMap((b, i) => hit.includes(b) ? [i] : []), keepOrder: true,
          slips: SIX.map(b => hit.includes(b) ? null : `The rule for ${b} names ${rules[b]}, so ${p} does nothing here.`),
          why: `Find every row with ${p} on the right side. The PC sees all of these buttons at once.`,
          again: sees(rules, p).map(button),
        };
      },
    },
    {
      id: "no-job", goal: 3, std: ["SC.7.PE.2.1"], level: 2, points: 1, minutes: 1,
      make(r) {
        const idle = r.pick(FOUR), rest = FOUR.filter(b => b !== idle), twice = r.pick(rest), d = r.shuffle([...rest, twice]), rules = Object.fromEntries(FOUR.map((b, i) => [b, d[i]]));
        return {
          ask: "These are the rules of an adapter. Which button of the controller has no job now?",
          given: table(rules),
          choices: FOUR.map(button), right: FOUR.indexOf(idle), keepOrder: true,
          slips: FOUR.map(b => b === idle ? null : `A press of ${b} gives the PC ${list(sees(rules, b))}.`),
          why: `No rule names ${idle} on the right side, so a press of ${idle} does nothing. The PC can still see ${idle}, when somebody presses ${rules[idle]}.`,
          again: button(FOUR.find(b => !Object.values(rules).includes(b))),
        };
      },
    },
    {
      id: "one-change", goal: 3, std: ["CCC Cause and Effect (6-8)", "SC.7.PE.2.1"], level: 3, points: 3, minutes: 3, family: "one-rule",
      make(r) {
        const set = r.sample(SIX, 4).sort((a, b) => SIX.indexOf(a) - SIX.indexOf(b)), [q, p] = r.sample(set, 2), rules = { ...same(set), [q]: p };
        return {
          ask: `At first each button drives itself. Then one rule changes: ${q} is driven by ${p} now. What does the PC see after each press? Write "nothing" where it sees no button.`,
          table: [["You press", "The PC sees"], ...set.map(b => [b, null])],
          blanks: set.map(b => cell(sees(rules, b))),
          why: `The rule for ${p} is still there, so ${p} drives two buttons. No rule names ${q} anymore.`,
          score: [[1, `The row of ${p}: ${list(sees(rules, p))}`], [1, `The row of ${q}: nothing`], [1, "The two other rows"]],
          again: set.map(b => b === q ? "nothing" : b === p ? list(set.filter(c => c === p || c === q)) : b),
        };
      },
    },
    {
      id: "which-rule", goal: 4, std: ["MS-ALG-PS-03"], level: 2, points: 2, minutes: 2,
      make(r) {
        const [[job, does]] = r.sample(JOBS, 1), [g, p] = r.sample(SIX, 2), rule = (a, b) => `The PC's ${a} is driven by ${b}`;
        const choices = [rule(g, p), rule(p, g), rule(g, g), rule(p, p)];
        return {
          ask: `${does} when the PC sees ${g}. Somebody wants to ${job} with ${p}. Which rule makes that happen?`,
          choices, right: 0,
          slips: [null, `This rule gives the PC ${p} when ${g} goes down. The game waits for ${g}.`, `This is the rule as it comes. It takes a press of ${g}.`, `This rule gives the PC ${p}. The game waits for ${g}.`],
          why: `The game waits for ${g}. So the rule for ${g} has to change, and it has to name ${p}.`,
          again: choices.find(c => { const [, a, b] = c.match(/PC's (\w+) is driven by (\w+)/); return a === g && b === p; }),
        };
      },
    },
    {
      id: "write-rules", goal: 4, std: ["MS-ALG-PS-03", "SC.7.PE.2.1"], level: 3, points: 3, minutes: 3,
      make(r) {
        const set = r.sample(SIX, 4).sort((a, b) => SIX.indexOf(a) - SIX.indexOf(b)), rules = shuffled(r, set), want = set.map(p => [p, sees(rules, p)[0]]);
        return {
          ask: "The first table says what each press has to give the PC. Write the rules that do it.",
          given: [["You press", "The PC has to see"], ...want],
          table: [["The PC sees", "It is driven by"], ...set.map(b => [b, null])],
          blanks: set.map(b => ({ answer: rules[b] })),
          why: "Look for the button on the right side of the first table. The press that stands beside it is its driver.",
          score: [[1, "Two rows are right"], [2, "All four rows are right"]],
          again: set.map(b => want.find(w => w[1] === b)[0]),
        };
      },
    },
    {
      id: "what-changed", goal: 4, std: ["CCC Cause and Effect (6-8)"], level: 3, points: 2, minutes: 2, family: "one-rule",
      make(r) {
        const set = r.sample(SIX, 4).sort((a, b) => SIX.indexOf(a) - SIX.indexOf(b)), [q, p] = r.sample(set, 2), swap = r.chance(.4);
        const ways = [[`Only the rule for ${q}: it is driven by ${p}`, { ...same(set), [q]: p }], [`Only the rule for ${p}: it is driven by ${q}`, { ...same(set), [p]: q }], [`Both rules: ${[p, q].sort((a, b) => SIX.indexOf(a) - SIX.indexOf(b)).join(" and ")} changed places`, { ...same(set), [q]: p, [p]: q }]];
        const right = swap ? 2 : 0, seen = rules => set.map(b => list(sees(rules, b))), saw = seen(ways[right][1]);
        return {
          ask: "At first each button drove itself. Somebody changed the rules and tested four buttons. What was changed?",
          given: [["You press", "The PC sees"], ...set.map((b, i) => [b, saw[i]])],
          choices: ways.map(w => w[0]), right,
          slips: ways.map((w, i) => i === right ? null : (at => `Then a press of ${set[at]} would give ${seen(w[1])[at]}.`)(seen(w[1]).findIndex((s, n) => s !== saw[n]))),
          why: swap ? "Both buttons do each other's job, and neither one is without a job. That takes two new rules." : `A press of ${p} gives two buttons, and a press of ${q} gives nothing. So the rule for ${p} is still the old one.`,
          again: saw.includes("nothing") ? `Only the rule for ${set[saw.indexOf("nothing")]}: it is driven by ${set[saw.findIndex(s => / and /.test(s))]}` : ways[2][0],
        };
      },
    },
  ],
};
