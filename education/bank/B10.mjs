// The questions of B10, A Thousand Times a Second.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.

const q = s => `\`${s}\``, clean = v => +v.toFixed(6), us = v => v.toLocaleString("en-US");
const NTH = ["first", "second", "third", "fourth", "fifth", "sixth"];

// When each of the wake-ups comes in a loop that starts at 0. late: how much later than asked, one by one.
function runs(late, step, fromPlan) {
  const out = []; let due = 0, now = 0;
  for (const l of late) { due = (fromPlan ? due : now) + step; now = Math.max(now, due + l); out.push(now); }
  return out;
}

// What makes a wake-up late. Real-time priority takes away the first two, each in two wordings.
const GOES = [["Linux lets its timer run a little too long to save power", "Linux ends its timer together with a later one to save power"], ["Another ordinary program has its turn on the processor", "It stands in line behind other ordinary programs"]];
const STAYS = [
  ["The processor was asleep and has to wake up first", "Priority wakes no processor any faster."],
  ["Its own work took too long in the round before", "The program goes first, but its work takes as long as before."],
  ["A program with a higher real-time priority is running", "Of two real-time programs, the higher one goes first."],
  ["Its step is too short for the work in one round", "The program goes first, but its work takes as long as before."],
];

// Programs for which only the newest value counts, and programs for which every one does.
const NEWEST = ["It shows on a screen where a stick is now", "It turns a camera toward a person who walks by", "It shows the speed of a car on the dashboard", "It keeps a model helicopter level"];
const EVERY = [
  ["It records a singer through a microphone", "What is dropped leaves a gap in the sound."],
  ["It counts the pulses of a water meter, one in each pass", "A pulse that is dropped is never counted."],
  ["It copies a file in small pieces, one in each pass", "The copy would have holes."],
  ["It writes down each sale at a cash register", "A sale would be missing."],
];

export default {
  lesson: "B10",
  title: "A Thousand Times a Second",
  grades: [13, 13],
  goals: [
    "Repair a loop that falls behind its plan, and say where the time went.",
    "Measure how late 10,000 wake-ups come, and compare four runs by their middle, their tail and their worst value.",
    "Explain what a wake-up waits for, and which part of it real-time priority takes away.",
    "Decide what a program does with a pass that comes late, and judge a promise about time.",
  ],
  questions: [
    {
      id: "which-line", goal: 1, std: ["SPD-Embedded"], level: 1, points: 1, minutes: 1, family: "line",
      make(r) {
        const due = r.pick(["due", "next", "wake"]), step = r.pick(["STEP", "PERIOD", "TICK"]), start = r.pick(["start", "begin"]), late = r.int(5, 15) * 10;
        const lines = [`${due} += ${step};`, `${due} = now() + ${step};`, `${due} = ${start} + ${step};`, `${due} = now();`];
        // Each line at work for a thousand rounds with a step of 1,000. The one on its plan ends one lateness behind 1,000,000.
        const end = k => { let d = 0, now = 0; for (let i = 0; i < 1000; i++) { d = [d + 1000, now + 1000, 1000, now][k]; now = Math.max(now, d + late); } return now; };
        return {
          ask: `In each round a loop sets ${q(due)}, calls ${q(`sleep_until(${due})`)} and does its work. Each wake-up comes about ${late} microseconds late. Which line keeps the loop on its plan?`,
          choices: lines.map(code => ({ code })), right: 0,
          slips: [null, "This line counts from the moment at which the program runs, and that is late already.", "This time has passed after the first round. From then on the loop doesn't wait.", "This line asks for the present moment, so the loop never waits."],
          why: "The planned time grows by one step in each round, whatever happens to the wake-ups.",
          again: lines[[0, 1, 2, 3].findIndex(k => end(k) === 1e6 + late)],
        };
      },
    },
    {
      id: "third-wake-up", goal: 1, std: ["SPD-Embedded"], level: 2, points: 2, minutes: 2, family: "drift",
      make(r) {
        const step = r.pick([1, 2, 4, 5]), late = [r.int(1, 9), r.int(1, 9), r.int(1, 9)].map(v => v / 10), ms = v => r.n(v, 1);
        const a = clean(3 * step + late[0] + late[1] + late[2]), b = clean(3 * step + late[2]);
        return {
          ask: `Two loops start at 0 ms and ask for a wake-up every ${step} ms. In both, the first three wake-ups come ${ms(late[0])}, ${ms(late[1])} and ${ms(late[2])} ms late. When does the third one come, in ms?`,
          table: [[`With ${q("due = now() + STEP;")}`, `With ${q("due += STEP;")}`], [null, null]],
          blanks: [{ answer: a }, { answer: b }],
          why: "The first loop counts from the moment at which it ran, so every delay moves all wake-ups after it. The second loop counts from the plan.",
          work: [`$3 \\times ${step} + ${late[0]} + ${late[1]} + ${late[2]} = ${a}$`, `$3 \\times ${step} + ${late[2]} = ${b}$`],
          score: [[1, "The time for the first loop is right"], [1, "The time for the second loop is right"]],
          again: [false, true].map(plan => clean(runs(late, step, plan)[2])),
        };
      },
    },
    {
      id: "time-lost", goal: 1, std: ["SPD-Embedded", "OS-Real-time"], level: 2, points: 2, minutes: 2, family: "drift",
      make(r) {
        const step = r.pick([1, 2, 4, 5]), late = r.int(5, 20) * 10, n = r.pick([2000, 4000, 5000, 6000, 8000, 10000, 20000]), plan = clean(n * step / 1000), lost = clean(n * late / 1e6), all = clean(plan + lost);
        return {
          ask: `A loop sets ${q(`due = now() + ${step === 1 ? "MS" : `${step} * MS`};`)} in each of its ${us(n)} rounds. Each wake-up comes ${late} microseconds late, and the work takes next to no time. How long does the loop run?`,
          ...r.options(all, [
            [plan, `This is the plan. The loop falls behind it by ${late} microseconds in each round.`],
            [lost, "This is only the time that the loop loses."],
            [clean(plan - lost), "Each wake-up comes late, so the loop takes longer than its plan."],
            [clean(plan + 10 * lost), `${late} microseconds are ${late / 1000} ms. Here they were taken for ${late / 100} ms.`],
            [clean(plan + 2 * lost), "The loop loses one lateness in each round. Here each was counted twice."],
          ], { d: 2, unit: "s" }),
          why: "The loop counts from the moment at which it ran. So each round lasts one step and one lateness.",
          work: [`$${us(n)} \\times ${clean(step + late / 1000)} = ${us(clean(all * 1000))}$ ms`],
          again: `${r.n(clean(runs(Array(n).fill(late), step * 1000, false).at(-1) / 1e6), 2)} s`,
        };
      },
    },
    {
      id: "read-classes", goal: 2, std: ["MSF-Statistics"], level: 1, points: 1, minutes: 1,
      make(r) {
        const n = r.pick([5000, 10000, 20000]), c = [0, r.int(11, 390), r.int(60, 390), r.int(21, 190)]; c[0] = n - c[1] - c[2] - c[3];
        return {
          ask: `The table sorts a run of ${us(n)} wake-ups by how late they came. How many of them came more than 1,024 microseconds late?`,
          given: [["Late by", "under 256 µs", "256 to 1,024 µs", "1,024 to 4,096 µs", "over 4,096 µs"], ["Wake-ups", ...c.map(us)]],
          number: c[2] + c[3],
          slips: [[c[3], "The class from 1,024 to 4,096 counts, too."], [c[1] + c[2] + c[3], "The class from 256 to 1,024 lies below the limit."]],
          why: "The last two classes lie above 1,024 microseconds.",
          work: [`$${c[2]} + ${c[3]} = ${c[2] + c[3]}$`],
          again: n - c[0] - c[1],
        };
      },
    },
    {
      id: "late-in-a-minute", goal: 2, std: ["SF-Evaluation", "MSF-Statistics"], level: 2, points: 2, minutes: 2,
      make(r) {
        const share = r.pick([99, 99.5, 99.8, 99.9]), rate = r.pick([100, 125, 200, 250, 500, 1000]), n = r.pick([5000, 10000, 20000, 30000, 50000]), limit = r.pick([200, 300, 400, 500]), rest = Math.round((100 - share) * 10);
        const a = n * rest / 1000, b = rate * 60 * rest / 1000; if (!Number.isInteger(b)) return this.make(r);
        return {
          ask: `A loop makes ${us(rate)} passes a second. In a test of ${us(n)} passes, ${share} percent were less than ${limit} microseconds late. How many were later, in the test and in one minute?`,
          table: [["In the test", "In one minute"], [null, null]],
          blanks: [{ answer: a }, { answer: b }],
          why: `${rest / 10} percent were later. In one minute the loop makes ${us(rate * 60)} passes.`,
          work: [`$${us(n)} \\times ${rest / 1000} = ${a}$`, `$${us(rate * 60)} \\times ${rest / 1000} = ${b}$`],
          score: [[1, "The number for the test is right"], [1, "The number for one minute is right"]],
          again: [n - Math.round(n * share / 100), Math.round(rate * 60 - rate * 60 * share / 100)],
        };
      },
    },
    {
      id: "which-run", goal: 2, std: ["S-ID.A.3", "SF-Evaluation"], level: 2, points: 2, minutes: 2,
      make(r) {
        const base = r.int(8, 16), kinds = [
          [base + 50 + r.int(8, 24), r.int(200, 400), r.int(500, 950)],
          [base + 50 + r.int(-3, 3), r.int(80, 150) * 100 + r.int(0, 99), r.int(160, 240) * 100 + r.int(0, 99)],
          [base, r.int(100, 190), r.int(300, 900)],
        ];
        const order = r.shuffle([0, 1, 2]), rows = order.map(k => kinds[k]);
        // The longest tail is B, the smallest middle C.
        const tail = Math.max(...rows.map(v => v[2])), low = Math.min(...rows.map(v => v[0]));
        return {
          ask: "A program ran three times: (A) alone, (B) beside busy programs, (C) beside them with real-time priority. The table shows how late its wake-ups came, in microseconds. Write the right letter behind each run.",
          table: [["Run", "Middle", "99.9 percent", "Worst", "Letter"], ...rows.map((v, i) => [`${i + 1}`, ...v.map(us), null])],
          blanks: order.map(k => ({ answer: "ABC"[k] })),
          why: "The turns of other programs make a long tail. Real-time priority takes the tail away, and about 50 microseconds of the middle.",
          score: [[1, "Finds the run beside busy programs by its tail"], [1, "Tells the other two apart by their middles"]],
          again: rows.map(v => v[2] === tail ? "B" : v[0] === low ? "C" : "A"),
        };
      },
    },
    {
      id: "next-number", goal: 3, std: ["OS-Real-time"], level: 1, points: 1, minutes: 1, family: "together",
      make(r) {
        const step = r.pick([1, 2, 4, 5]), k = r.int(3, 6), m = r.int(2, k), late = clean(k * step + r.int(3, 59) / 10), ms = v => r.n(clean(v), 1), right = clean(late - (m - 1) * step);
        return {
          ask: `A program asks to be woken every ${step} ms. After a long wait, ${["", "", "", "three", "four", "five", "six"][k]} wake-ups come at the same moment. The first of them is ${ms(late)} ms late. How late is the ${NTH[m - 1]} one?`,
          number: right, unit: "ms",
          slips: [[clean(late + (m - 1) * step), "It was due later than the first one, so it is less late."], [late, `They came together, but each was due ${step} ms after the one before.`]],
          why: `The ${NTH[m - 1]} one was due ${(m - 1) * step} ms after the first one, and both came at the same moment.`,
          work: [`$${ms(late)} - ${(m - 1) * step} = ${ms(right)}$`],
          again: clean((100 + late) - (100 + (m - 1) * step)),
        };
      },
    },
    {
      id: "what-goes-away", goal: 3, std: ["OS-Scheduling"], level: 2, points: 2, minutes: 2,
      make(r) {
        const list = r.shuffle([...GOES.map(g => [r.pick(g)]), ...r.sample(STAYS, 2)]);
        return {
          ask: "A program comes late. Each of these can be the reason. Which ones go away when it gets real-time priority? Choose all.",
          choices: list.map(c => c[0]), rights: list.flatMap((c, i) => c.length === 1 ? [i] : []),
          slips: list.map(c => c[1] ?? null),
          why: "A real-time program gets no extra time on its timer, and it interrupts every ordinary program.",
          few: "Two of four wrong reasons go with two right ones, and each of those has two wordings.",
          again: list.filter(c => /timer|ordinary programs?/.test(c[0])).map(c => c[0]),
        };
      },
    },
    {
      id: "parts-of-the-middle", goal: 3, std: ["S-ID.A.3", "EAC Criterion 3 (6)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const start = r.int(6, 24), wake = r.int(7, 38), timer = r.int(46, 56);
        return {
          ask: `Three runs have these middles, in microseconds: ${start + wake} idle with real-time priority, ${start} busy with real-time priority, ${start + timer} busy without it. How long does each part take?`,
          table: [["An idle processor wakes up", "An ordinary timer ends late"], [null, null]],
          blanks: [{ answer: wake }, { answer: timer }],
          why: "Two runs that differ in one thing show what this one thing costs.",
          work: [`$${start + wake} - ${start} = ${wake}$`, `$${start + timer} - ${start} = ${timer}$`],
          score: [[1, "The time for the processor is right"], [1, "The time for the timer is right"]],
          again: [[start, start + wake], [start, start + timer]].map(([a, b]) => { let n = 0; while (a + n < b) n++; return n; }),
        };
      },
    },
    {
      id: "two-numbers", goal: 3, std: ["OS-Scheduling", "S-ID.A.3"], level: 3, points: 3, minutes: 3, family: "words",
      make(r) {
        const m = r.int(54, 74), t = r.int(4, 18);
        return {
          ask: `On a busy computer, most wake-ups of a program come about ${m} microseconds late, and a few come ${t} milliseconds late. Where does each number come from? What changes with real-time priority?`,
          words: `Most of the ${m} microseconds are extra time. Linux may let the timer of an ordinary program end up to 50 microseconds late. The ${t} milliseconds are waits: other programs had their turns first. With real-time priority the extra time is gone, and the program takes the processor at once. The long waits nearly all disappear.`,
          score: [[1, "Explains the small number with the timer of an ordinary program"], [1, "Explains the large number with the turns of other programs"], [1, "Says that real-time priority takes away the extra time and nearly all long waits"]],
          lines: 5,
          why: "The middle and the tail have different causes, and real-time priority works on both.",
          again: [[m > 50 && m < 100, true], [t * 1000 > 40 * m, true]],
        };
      },
    },
    {
      id: "dropped", goal: 4, std: ["OS-Real-time"], level: 2, points: 2, minutes: 2,
      make(r) {
        const step = r.pick([1, 2, 4, 5]), n = r.pick([2000, 4000, 5000, 6000, 10000]), d = r.int(12, 190), took = clean((n + d) * step / 1000), plan = clean(n * step / 1000), extra = clean(took - plan);
        return {
          ask: `A loop with a step of ${step} ms drops passes when it is too far behind. ${us(n)} passes took ${r.n(took, 3)} seconds. About how many did it drop?`,
          number: d, within: 1, unit: "passes",
          slips: step > 1 ? [[d * step, `So many milliseconds were lost. A pass is due every ${step} ms.`]] : [],
          why: `The plan was ${us(plan)} seconds. Each pass that is dropped makes the run ${step} ms longer.`,
          work: [`$${r.n(took, 3)} - ${us(plan)} = ${r.n(extra, 3)}$ s, or ${us(d * step)} ms`, ...(step > 1 ? [`$${us(d * step)} / ${step} = ${d}$`] : [])],
          again: Math.round(took * 1000 / step) - n,
        };
      },
    },
    {
      id: "newest-or-every", goal: 4, std: ["OS-Real-time", "CAC Criterion 3 (1)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const k = r.int(2, 3), list = r.shuffle([...r.sample(NEWEST, k).map(s => [s]), ...r.sample(EVERY, 4 - k)]);
        return {
          ask: "A program is several passes behind. Which of these programs may drop them, because only the newest value counts? Choose all.",
          choices: list.map(c => c[0]), rights: list.flatMap((c, i) => c.length === 1 ? [i] : []),
          slips: list.map(c => c[1] ?? null),
          why: "A position, a speed or a direction is like a weather report: only the last one counts. Sound, pulses and sales are like letters.",
          again: list.filter(c => /^It (shows|turns|keeps)/.test(c[0])).map(c => c[0]),
        };
      },
    },
    {
      id: "clock-starts-late", goal: 4, std: ["SF-Evaluation"], level: 2, points: 2, minutes: 2,
      make(r) {
        const message = r.int(8, 45) / 10, look = r.int(3, 30) / 10, takes = r.int(60, 190) / 10, ms = v => r.n(clean(v), 1);
        if (Math.abs(message - look) < .4 || takes < message + look + 1) return this.make(r);
        // The same once more in steps of a tenth of a millisecond: the clock counts from the message on until the program sees the press.
        let shown = 0; for (let t = 1; t <= Math.round((takes + look) * 10); t++) if (t > Math.round(message * 10)) shown++;
        return {
          ask: `A machine pushes a switch against a button. The switch's message starts a clock on a PC, and the press stops it. The controller takes ${ms(takes)} ms to report the press. The message takes ${ms(message)} ms, and the program sees the press ${ms(look)} ms late. What does the clock show?`,
          ...r.options(clean(takes - message + look), [
            [clean(takes + message + look), "While the message is on its way, the clock isn't running yet."],
            [clean(takes - message - look), "When the program looks late, the clock runs longer."],
            [clean(takes + message - look), "It is the other way around. A late message makes the time shorter, a late look makes it longer."],
            [takes, "This is what the controller takes. The clock starts late and stops late."],
          ], { d: 1, unit: "ms" }),
          why: "The clock misses the time that the message takes, and it counts the time until the program looks.",
          work: [`$${ms(takes)} - ${ms(message)} + ${ms(look)} = ${ms(takes - message + look)}$`],
          again: `${ms(shown / 10)} ms`,
        };
      },
    },
    {
      id: "the-claim", goal: 4, std: ["EAC Criterion 3 (6)", "SF-Evaluation"], level: 3, points: 3, minutes: 3, family: "words",
      make(r) {
        const kind = r.int(0, 2), m = r.int(35, 95), secs = r.int(5, 60), [share, rate] = r.pick([[99, 1000], [99, 500], [98, 1000], [98, 500], [98, 250], [99.5, 1000], [95, 200], [95, 1000]]), often = Math.round(rate * (100 - share) / 100);
        const better = "A better sentence: \"In one hour beside a busy program, 99.9 percent of our passes were less than 1 ms late, and the worst one was 6 ms late.\"";
        const [claim, hides, first] = [
          [`Half of our passes are less than ${m} microseconds late.`, "It says nothing about the other half. A few of those can be many milliseconds late.", "Says that the other half can hold a long tail"],
          [`We measured ${us(secs * 1000)} passes, one a millisecond. None was late. Our box is never late.`, `So many passes are only ${secs} seconds. What happens once a minute can easily be missed.`, `Says that the test lasted only ${secs} seconds`],
          [`${share} percent of our ${us(rate)} passes a second are on time.`, `The others are ${often} in every second, and nobody knows how late they are.`, `Works out that ${often} passes a second are late`],
        ][kind];
        return {
          ask: `A company writes about its box for controllers: "${claim}" Name two things that this hides, and write a better sentence.`,
          words: `${hides} It also leaves out what else was running. ${better}`,
          score: [[1, first], [1, "Asks what else was running, or under which conditions the company measured"], [1, "Writes a sentence with a condition, a length of time and a number for the late ones"]],
          lines: 5,
          why: "A promise about time needs a condition, a length of time, and a number for the tail.",
          again: [[secs * 1000 / 1000, secs], [often, Math.round(rate - rate * share / 100)]],
        };
      },
    },
  ],
};
