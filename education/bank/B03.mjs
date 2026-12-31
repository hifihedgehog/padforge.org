// The questions of B03, Eight Buttons, One Tune.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { Pen, figure } from "./B-figures.mjs";

const STEPS = [2, 2, 1, 2, 2, 2, 1], NAMES = ["A", "B", "X", "Y", "LB", "RB", "Back", "Start"], EIGHT = [1, 2, 3, 4, 5, 6, 7, 8].map(String);
const build = (from, steps = STEPS) => steps.reduce((l, s) => [...l, l.at(-1) + s], [from]);
const stepsOf = notes => notes.slice(1).map((n, i) => n - notes[i]);
const list = l => `${l.slice(0, -1).join(", ")} and ${l.at(-1)}`;
const hz = n => 440 * 2 ** ((n - 69) / 12), note = h => Math.round(69 + 12 * Math.log2(h / 440));

// Notes whose whole hertz double exactly from octave to octave, also after rounding: [note, hertz].
const CLEAN = Array.from({ length: 60 }, (_, i) => 36 + i).map(n => [n, Math.round(hz(n))]);
const doubles = (n, h, k) => { const m = h * 2 ** k; return Number.isInteger(m) && Math.round(hz(n + 12 * k)) === m; };
const PAIRS = CLEAN.flatMap(([n, h]) => [-1, 1, 1, 2].filter(k => doubles(n, h, k)).map(k => [n, h, k]));
const FOURS = CLEAN.filter(([n, h]) => [1, 2, 3].every(k => doubles(n, h, k))).map(([n]) => [0, 12, 24, 36].map(d => [n + d, Math.round(hz(n + d))]));

// Other scales, of five steps. Each one ends an octave above its first note.
const OTHERS = [[2, 2, 3, 2, 3], [3, 2, 2, 3, 2], [2, 1, 4, 1, 4], [2, 3, 2, 3, 2], [1, 4, 2, 1, 4], [2, 3, 2, 2, 3]];

const THINGS = ["A music keyboard", "A drum pad", "An electronic flute", "A controller with PadForge"];

/** A tune of n notes from the first notes of a scale. No note comes three times in a row, and at least three notes are in it. */
function tune(r, n, of) {
  for (;;) {
    const t = [r.int(0, of - 1)];
    while (t.length < n) { const next = Math.min(of - 1, Math.max(0, t.at(-1) + r.pick([-2, -1, -1, 0, 1, 1, 2]))); t.push(next); }
    if (new Set(t).size >= 3 && !t.some((v, i) => i > 1 && v === t[i - 1] && v === t[i - 2])) return t;
  }
}

/** The tune as blocks: one line for each of five notes, the lowest one below. */
const picture = (notes, t) => figure(`A tune as ${t.length} blocks from left to right. The lines belong to the notes ${notes.join(", ")}, and the lowest line is ${notes[0]}. The blocks lie on these lines, counted from below: ${t.map(i => i + 1).join(", ")}.`, () => {
  const p = new Pen(620, 196), y = i => 174 - i * 38;
  notes.forEach((n, i) => { p.line([[62, y(i)], [612, y(i)]], "rule", 1.5); p.text(44, y(i), String(n), { anchor: "end", bold: true }); });
  t.forEach((i, k) => p.rect(76 + k * 90, y(i) - 13, 78, 26, "ember", "ink", 2, 6));
  return p;
});

export default {
  lesson: "B03",
  title: "Eight Buttons, One Tune",
  grades: [6, 8],
  goals: [
    "Write a note as a number, and tell what one more and twelve more do.",
    "Find the pattern of steps in a scale, and build the scale from any note.",
    "Set up eight buttons of a game controller so that they play a scale.",
    "Write a short tune as numbers that another team can play.",
  ],
  questions: [
    {
      id: "cable-numbers", goal: 1, std: ["2-DA-07"], level: 1, points: 1, minutes: 1,
      make(r) {
        const thing = r.pick(THINGS), n = r.int(48, 84), choices = ["Three small numbers", "The sound of the note", "A recording of the note", "The shape of the wave"];
        return {
          ask: `${thing} is connected to a computer, and somebody plays note ${n}. What goes through the cable when the note starts?`,
          choices, right: 0,
          slips: [null, "Nobody would hear the cable. The computer makes the sound.", "Nothing is recorded. The computer makes the sound from the numbers.", "The computer draws its own wave. The cable only says which note it has to be."],
          why: "The numbers say that a note starts, which note it is, and how hard it was struck. The computer makes the sound.",
          again: choices.find(c => /numbers/.test(c)),
        };
      },
    },
    {
      id: "still-sounds", goal: 1, std: ["2-DA-07", "6-8.DA.7"], level: 2, points: 2, minutes: 2,
      make(r) {
        const three = r.sample(build(r.int(55, 70)), 3), stays = r.pick(three), rows = [];
        // Each note starts, and two of them end again, always after their start.
        const waits = three.map(n => [n]).map(([n]) => ({ n, left: n === stays ? 1 : 2 }));
        while (waits.some(w => w.left)) { const w = r.pick(waits.filter(q => q.left)), starts = w.left === (w.n === stays ? 1 : 2); rows.push([starts ? 144 : 128, w.n, starts ? r.int(40, 127) : 0]); w.left--; }
        return {
          ask: "These numbers came through the cable, one row after the other. 144 starts a note, and 128 ends it. Which note still sounds at the end?",
          given: [["Kind", "Note", "How hard"], ...rows.map(q => q.map(String))],
          number: stays, within: 0, plain: true,
          slips: three.filter(n => n !== stays).map(n => [n, `Note ${n} has a row with 128, so it has ended.`]),
          why: `Every other note has a row with 144 and a row with 128. Note ${stays} has started and never ended.`,
          again: rows.reduce((sum, [kind, n]) => sum + (kind === 144 ? n : -n), 0),
        };
      },
    },
    {
      id: "octave-note", goal: 1, std: ["SEP Using Mathematics and Computational Thinking (6-8)", "6.RP.A.1"], level: 2, points: 2, minutes: 1, family: "octave",
      make(r) {
        const [n, h, k] = r.pick(PAIRS), to = n + 12 * k, h2 = h * 2 ** k;
        return {
          ask: `Note ${n} has about ${r.n(h)} hertz. Which note has about ${r.n(h2)} hertz?`,
          number: to, within: 0, plain: true,
          slips: [
            [n + 8 * k, "The mistake is to count the eight notes of a scale. An octave has twelve half steps."],
            ...(k === 1 ? [[2 * n, "Twice the hertz is twelve more. It is not twice the number."]] : k === 2 ? [[n + 12, "That is one octave, and it has twice the hertz. Four times the hertz takes two octaves."]] : [[n + 12, `That note has twice the hertz of note ${n}. Half the hertz lies twelve below.`]]),
            [n + k, `One ${k < 0 ? "less" : "more"} is only a half step.`],
          ].filter(([v], i, all) => v !== to && all.findIndex(q => q[0] === v) === i),
          why: k === 1 ? "Twice the hertz is one octave higher, and that is twelve half steps." : k === 2 ? "Four times the hertz is two octaves higher, and that is 24 half steps." : "Half the hertz is one octave lower, and that is twelve half steps.",
          work: [`$${n} ${k < 0 ? "-" : "+"} ${Math.abs(12 * k)} = ${to}$`],
          again: note(h2),
        };
      },
    },
    {
      id: "octave-table", goal: 1, std: ["SEP Using Mathematics and Computational Thinking (6-8)", "6.RP.A.1"], level: 2, points: 3, minutes: 2, family: "octave",
      make(r) {
        const four = r.pick(FOURS), full = r.int(0, 3);
        let hide; do { hide = four.map((_, i) => i === full ? -1 : r.int(0, 1)); } while (!hide.includes(0) || !hide.includes(1));
        const rows = four.map((q, i) => q.map((v, c) => c === hide[i] ? null : r.n(v)));
        return {
          ask: "Each row is an octave above the row before it. Fill in the three empty cells.",
          table: [["Note", "Hertz"], ...rows],
          blanks: four.flatMap((q, i) => hide[i] < 0 ? [] : [{ answer: q[hide[i]] }]),
          why: "An octave is twelve half steps, and it doubles the hertz.",
          score: four.flatMap((q, i) => hide[i] < 0 ? [] : [[1, `Row ${i + 1}: ${hide[i] ? `${r.n(q[1])} hertz` : `note ${q[0]}`}`]]),
          again: four.flatMap((q, i) => hide[i] < 0 ? [] : [hide[i] ? Math.round(hz(q[0])) : note(q[1])]),
        };
      },
    },
    {
      id: "ratio", goal: 1, std: ["6.RP.A.1"], level: 2, points: 1, minutes: 1,
      make(r) {
        const n = r.int(45, 75), up = r.pick([1, 1, 2]), low = r.chance(.4), f = 2 ** up, say = v => low ? `1 to ${v}` : `${v} to 1`, [a, b] = low ? [n, n + 12 * up] : [n + 12 * up, n];
        const choices = [say(f), low ? `${f} to 1` : `1 to ${f}`, say(12 * up), say(up === 1 ? 4 : 2)];
        return {
          ask: `Note ${n + 12 * up} is ${up === 1 ? "one octave" : "two octaves"} above note ${n}. What is the ratio of the hertz of note ${a} to the hertz of note ${b}?`,
          choices, right: 0,
          slips: [null, `The order is turned around. The question starts with note ${a}, the ${low ? "lower" : "higher"} one.`, `${12 * up} is the number of half steps.`, up === 1 ? "That is the ratio for two octaves." : "That is the ratio for one octave. Each octave doubles once more."],
          why: up === 1 ? "An octave doubles the hertz." : "Each octave doubles the hertz, and 2 × 2 = 4.",
          again: low ? `1 to ${Math.round(hz(b) / hz(a))}` : `${Math.round(hz(a) / hz(b))} to 1`,
        };
      },
    },
    {
      id: "build-scale", goal: 2, std: ["CCC Patterns (6-8)", "SEP Using Mathematics and Computational Thinking (6-8)", "MP7"], level: 2, points: 3, minutes: 2, family: "build",
      make(r) {
        const from = r.pick(Array.from({ length: 46 }, (_, i) => 40 + i).filter(n => ![55, 60, 65].includes(n))), notes = build(from);
        return {
          ask: `A scale has the steps 2, 2, 1, 2, 2, 2, 1. It starts at ${from}. Write its other seven numbers.`,
          table: [["Note", ...EIGHT.slice(0, 4)], ["Number", String(from), null, null, null], ["Note", ...EIGHT.slice(4)], ["Number", null, null, null, null]],
          blanks: notes.slice(1).map(answer => ({ answer })),
          why: `Add one step after the other. The last number is ${notes[7]}, twelve above the first.`,
          score: [[3, "All seven numbers. Each wrong step takes off one point."]],
          again: STEPS.map((_, i) => from + 12 - STEPS.slice(i + 1).reduce((a, b) => a + b, 0)),
        };
      },
    },
    {
      id: "other-scale", goal: 2, std: ["CCC Patterns (6-8)", "MP7"], level: 3, points: 3, minutes: 3, family: "build",
      make(r) {
        const steps = r.pick(OTHERS), a = r.int(50, 66), b = a + r.pick([-7, -5, -4, -3, 3, 4, 5, 7]), one = build(a, steps), two = build(b, steps);
        return {
          ask: `This scale has other steps. Find them, and build the same scale from note ${b}.`,
          table: [["Note", ...EIGHT.slice(0, 6)], [`From ${a}`, ...one.map(String)], [`From ${b}`, String(b), ...Array(5).fill(null)]],
          blanks: two.slice(1).map(answer => ({ answer })),
          why: `The steps are ${steps.join(", ")}. They stay the same from every first note.`,
          score: [[1, `Finds the steps ${steps.join(", ")}`], [2, "All five numbers. Each wrong step takes off one point."]],
          again: one.slice(1).map(n => n + b - a),
        };
      },
    },
    {
      id: "pick-scale", goal: 2, std: ["CCC Patterns (6-8)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const from = r.int(45, 74), wrong = r.pick([[2, 1, 2, 2, 1, 2, 2], [2, 2, 2, 1, 2, 2, 1], [2, 2, 1, 2, 2, 1, 2], [2, 1, 2, 2, 2, 1, 2]]), at = STEPS.findIndex((s, i) => s !== wrong[i]);
        const ways = [STEPS, wrong, Array(7).fill(1), Array(7).fill(2)], choices = ways.map(w => build(from, w).join(" "));
        return {
          ask: "Which of these rows has the steps 2, 2, 1, 2, 2, 2, 1?",
          choices, right: 0,
          slips: [null, `Look at the step from ${build(from, wrong)[at]} to ${build(from, wrong)[at + 1]}. It is ${wrong[at]} here.`, "All steps are 1 here. That is how the eight buttons play as they come.", "All steps are 2 here. Two of them have to be 1."],
          why: "The third and the seventh step are 1, and all the others are 2.",
          again: choices.find(c => stepsOf(c.split(" ").map(Number)).join() === STEPS.join()),
        };
      },
    },
    {
      id: "set-button", goal: 3, std: ["SEP Using Mathematics and Computational Thinking (6-8)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const b = r.pick(NAMES.slice(0, 6)), n = r.pick(build(60)), choices = [`Click key ${n}, then press ${b}`, `Press ${b}, then click key ${n}`, `Click key ${n} two times`, `Press ${b} until note ${n} plays`];
        return {
          ask: `PadForge's page shows a piano. How do you make the ${b} button play note ${n}?`,
          choices, right: 0,
          slips: [null, "The page listens after the click. A press before the click tells it nothing.", "The clicks name the note. The page still has to learn which button plays it.", "The button plays the same note each time. The page needs a click first."],
          why: "The click says which note is meant. The next press says which button plays it.",
          again: choices.find(c => c.includes("click") || c.includes("Click") ? c.toLowerCase().indexOf("click") < c.indexOf("press") : false),
        };
      },
    },
    {
      id: "last-keys", goal: 3, std: ["SEP Using Mathematics and Computational Thinking (6-8)", "MP7"], level: 2, points: 2, minutes: 2,
      make(r) {
        const from = r.int(48, 72), notes = build(from), missing = r.sample(notes.slice(1, 7), 2).sort((a, b) => a - b), have = notes.filter(n => !missing.includes(n)), given = r.shuffle(NAMES).slice(0, 6);
        const out = Array.from({ length: 13 }, (_, i) => from + i).filter(n => !notes.includes(n)), wrong = r.sample(out, 3), five = [...missing, ...wrong].sort((a, b) => a - b);
        return {
          ask: `A team builds the scale from ${from}, with the steps 2, 2, 1, 2, 2, 2, 1. Six buttons have their notes. Which keys does the team still have to click? Choose all.`,
          given: [["Button", ...given], ["Note", ...have.map(String)]],
          choices: five.map(String), rights: five.flatMap((n, i) => missing.includes(n) ? [i] : []), keepOrder: true,
          slips: five.map(n => missing.includes(n) ? null : `The scale leaves out ${n}. It goes from ${notes.filter(m => m < n).at(-1)} to ${notes.find(m => m > n)}.`),
          why: `The whole scale is ${list(notes)}.`,
          again: five.filter(n => { let at = from, i = 0; while (at < n) at += STEPS[i++]; return at === n; }).map(String),
        };
      },
    },
    {
      id: "wrong-button", goal: 3, std: ["CCC Patterns (6-8)", "MP7"], level: 3, points: 2, minutes: 2,
      make(r) {
        const from = r.int(48, 72), notes = build(from);
        // One note is off by one, and the row still climbs.
        let i, off; do { i = r.int(1, 6); off = r.pick([-1, 1]); } while (notes[i] + off <= notes[i - 1] || notes[i] + off >= notes[i + 1]);
        const played = notes.map((n, k) => k === i ? n + off : n);
        return {
          ask: "These buttons should play a scale with the steps 2, 2, 1, 2, 2, 2, 1. One of them has a wrong note, and the first one is right. Which button is it, and which note does it need?",
          given: [["Button", ...NAMES], ["Note", ...played.map(String)]],
          table: [["Button", "The note it needs"], [null, null]],
          blanks: [{ answer: NAMES[i] }, { answer: notes[i] }],
          why: `After ${notes[i - 1]} the step has to be ${STEPS[i - 1]}. So ${NAMES[i]} needs ${notes[i]} in place of ${played[i]}.`,
          score: [[1, `The button is ${NAMES[i]}`], [1, `It needs note ${notes[i]}`]],
          again: (at => [NAMES[at], played[at + 1] - STEPS[at]])(played.findIndex((n, k) => k > 0 && n - from !== STEPS.slice(0, k).reduce((a, b) => a + b, 0))),
        };
      },
    },
    {
      id: "press-the-tune", goal: 4, std: ["6-8.DA.7", "2-DA-07"], level: 1, points: 2, minutes: 1,
      make(r) {
        const notes = build(r.pick([60, 60, 55, 57, 62, 65])).slice(0, 5), t = tune(r, 5, 5);
        return {
          ask: "Another team wrote this tune. Which button plays each note?",
          given: [["Button", ...NAMES.slice(0, 5)], ["Note", ...notes.map(String)]],
          table: [["Tune", ...t.map(i => String(notes[i]))], ["Button", ...t.map(() => null)]],
          blanks: t.map(i => ({ answer: NAMES[i] })),
          why: "Look up each number in the first table. The button above it plays the note.",
          score: [[2, "All five buttons. Each wrong button takes off one point."]],
          again: t.map(i => notes[i]).map(n => ["A", "B", "X", "Y", "LB"][notes.filter(m => m < n).length]),
        };
      },
    },
    {
      id: "tune-picture", goal: 4, std: ["6-8.DA.7"], level: 2, points: 2, minutes: 2,
      make(r) {
        const notes = build(r.pick([60, 60, 55, 57, 62, 65])).slice(0, 5);
        let t, others; do {
          t = tune(r, 6, 5); const k = r.int(1, 4), change = [...t]; change[k] = t[k] === 4 ? 3 : t[k] + 1;
          others = [t.map(i => 4 - i), [...t].reverse(), change];
        } while (new Set([t, ...others].map(String)).size < 4);
        const say = l => l.map(i => notes[i]).join(" "), at = t.findIndex((v, i) => v !== others[2][i]);
        return {
          ask: "The picture shows a tune from left to right. Which numbers belong to it?",
          figure: picture(notes, t),
          choices: [t, ...others].map(say), right: 0,
          slips: [null, "High and low are turned around. The higher a block, the higher its number.", "This is the tune from its end to its start.", `Look at block ${at + 1} once more. It lies on the line of ${notes[t[at]]}.`],
          why: "Read the line of each block, from left to right.",
          again: t.map(i => 174 - i * 38).map(y => notes[[174, 136, 98, 60, 22].indexOf(y)]).join(" "),
        };
      },
    },
    {
      id: "left-out", goal: 4, std: ["2-DA-07", "6-8.DA.7"], level: 3, points: 3, minutes: 3,
      make(r) {
        const notes = build(r.pick([60, 60, 55, 57, 62, 65])).slice(0, 5), t = tune(r, 8, 5).map(i => notes[i]);
        return {
          ask: `A team gets a tune on paper: ${t.join(" ")}. It plays all the notes, and the writers say that it sounds different. Name two things that these numbers leave out. Tell how to write one of them down.`,
          words: "The numbers don't say how fast to play, and they don't say how long each note is. The writers can put the speed above the tune, such as 120 notes a minute. A dash behind a number can say that this note is held longer.",
          score: [[1, "Names one thing, such as the speed, the loudness, or the length of the notes."], [1, "Names a second one."], [1, "Tells how to write one of them down, such as a number for the speed or a dash for a long note."]],
          lines: 5,
          why: "A list of notes says which note comes next. Time and loudness need signs of their own.",
          again: [[t.length, 8], [t.every(n => notes.includes(n)), true]],
        };
      },
    },
  ],
};
