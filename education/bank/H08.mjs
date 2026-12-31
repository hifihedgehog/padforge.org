/* Questions for H08, More to Press Every Year. Counting by a written rule, a line by eye, what its numbers say, and who is in the table. */

import { round, text, scatter } from "./lib.mjs";

const one = v => text(v, 1), mean = l => l.reduce((s, v) => s + v, 0) / l.length;
/* The best line, y = a + b x, by the distances from the middle, and once more by the sums. */
const best = p => { const mx = mean(p.map(q => q[0])), my = mean(p.map(q => q[1])), b = mean(p.map(q => (q[0] - mx) * (q[1] - my))) / mean(p.map(q => (q[0] - mx) ** 2)); return { a: my - b * mx, b }; };
const sums = p => { let n = 0, x = 0, y = 0, xx = 0, xy = 0; for (const [u, v] of p) { n++; x += u; y += v; xx += u * u; xy += u * v; } const b = (n * xy - x * y) / (n * xx - x * x); return { a: (y - b * x) / n, b }; };
const off = (p, a, b) => mean(p.map(([x, y]) => Math.abs(y - a - b * x)));
const eq = (a, b) => `things = ${one(a)} ${b < 0 ? "\u2212" : "+"} ${one(Math.abs(b))} × years`;
const plot = points => scatter({ points, x: [0, 45], y: [0, 30], xstep: 10, ystep: 10, xname: "Years after 1980", yname: "Things to press", size: [340, 200] });

export default {
  lesson: "H08",
  title: "More to Press Every Year",
  grades: [8, 9],
  goals: [
    "Count by a written rule, and show how another rule changes the count.",
    "Lay a line through a scatter plot by eye, and judge it by how far off the dots are.",
    "Say in words and units what a line tells you, and test what it predicts.",
    "Explain how the choice of data changes a line, and what has to stand under it.",
  ],
  questions: [
    {
      id: "count-by-rule", goal: 1, std: ["MP6", "8.PS.3"], level: 1, points: 1, minutes: 1, family: "rule",
      make(r) {
        const sticks = r.int(1, 2), buttons = r.int(4, 13), triggers = r.pick([0, 2, 4]), n = 1 + 2 * sticks + buttons + triggers;
        return {
          ask: `This is the rule: A cross, a stick, a trigger and a button are 1 each. If a stick can be pressed, that is 1 more. A pad has a cross, ${sticks === 1 ? "one stick" : "two sticks"} that can be pressed${triggers ? `, ${triggers} triggers` : ""} and ${buttons} buttons. How many things is that?`,
          number: n, slips: [[n + 3, "The cross was counted as 4."], [n - sticks, `The press of the ${sticks === 1 ? "stick" : "sticks"} was left out.`]],
          why: `The cross is 1, the ${sticks === 1 ? "stick with its press is" : "sticks with their presses are"} ${2 * sticks}, ${triggers ? `the triggers are ${triggers}, ` : ""}and the buttons are ${buttons}.`,
          again: ["cross", ...Array(sticks).fill(["stick", "press"]).flat(), ...Array(triggers).fill("trigger"), ...Array(buttons).fill("button")].length,
        };
      },
    },
    {
      id: "another-rule", goal: 1, std: ["MP6", "8.PS.3"], level: 2, points: 2, minutes: 2, family: "rule",
      make(r) {
        const n = r.int(11, 32), s = r.int(1, 2), sticks = ["one stick", "two sticks"][s - 1], press = ["the press of the stick", "the two presses"][s - 1];
        return {
          ask: `Rule A counts a cross as 1 and the press of a stick as 1 more. Rule B counts a cross as 4 and leaves the presses out. A pad has a cross and ${sticks} that can be pressed. By rule A it has ${n} things. How many by rule B?`,
          ...r.options(n + 3 - s, [
            [n + 3, `The cross is right, and ${press} stayed in.`],
            [n - s, `The cross was still counted as 1. As 4 it adds 3.`],
            [n + 4 - s, "The cross was 1 before. Counting it as 4 adds 3, and here 4 were added."],
            [n + 3 + s, `Rule B leaves out ${press}. Here ${s === 1 ? "it was" : "they were"} added once more.`],
            [n - 3 - s, "Counting the cross as 4 adds 3. Here 3 were taken away."],
            [n, "The two rules don't give the same number. The cross adds 3, and only the presses go."],
          ], { d: 0 }),
          why: `The cross adds 3, and ${press} ${s === 1 ? "takes 1" : "take 2"} away: ${n} + 3 \u2212 ${s} = ${n + 3 - s}.`,
          again: n - 1 - s + 4,
        };
      },
    },
    {
      id: "two-counts", goal: 1, std: ["MP6", "8.PS.3"], level: 3, points: 2, minutes: 2, family: "say-the-rule",
      make(r) {
        const a = r.int(12, 27), [more, why] = r.pick([[3, "One page may count the cross as 1 thing and the other as 4."], [2, "One page may count the press of each of the two sticks, and the other may leave it out."], [5, "One page may count the cross as 1 and leave out the press of the two sticks. The other may count the cross as 4 and each press as 1 more."]]);
        return {
          ask: `One page says that a pad has ${a} inputs. Another page says ${a + more} for the same pad. It has one cross and two sticks that can be pressed. How can both be right, and what is missing on both pages?`,
          lines: 3, words: `They counted by different rules. ${why} Both pages leave out the rule. It has to stand next to the number.`,
          score: [[1, `Two rules are named that give ${more} more, or an example such as the cross or the press of a stick.`], [1, "The rule for counting has to stand next to the number."]],
          why: "A count means something only together with its rule.",
          again: [[more, (more > 2 ? 4 - 1 : 0) + (more === 3 ? 0 : 2)]],
        };
      },
    },
    {
      id: "how-far-off", goal: 2, std: ["8.SP.A.2", "8.SP.2"], level: 1, points: 1, minutes: 1, family: "miss",
      make(r) {
        const n = r.int(6, 21), up = r.pick([true, false]), tenth = r.pick([1, 2, 3, 4, 6, 7, 8, 9]), whole = r.int(1, 5), line = up ? n - whole - 1 + tenth / 10 : n + whole + tenth / 10, d = Math.abs(n - line), wrong = up ? whole + 1 + tenth / 10 : whole + 1 - tenth / 10, side = up ? "low" : "high", other = up ? "high" : "low";
        return {
          ask: `A line through a table says ${one(line)} things for ${r.int(1984, 2022)}. The controller of that year has ${n}. Is the line too high or too low, and by how much?`,
          choices: [[side, d], [other, d], [side, wrong], [other, wrong]].map(([w, v]) => `${w === "low" ? "Low" : "High"}, by ${one(v)}`), right: 0,
          slips: [null, `The line says ${up ? "less" : "more"} than the controller has, so it is too ${side}.`, `The tenths were taken the wrong way around. From ${one(Math.min(n, line))} to ${one(Math.max(n, line))} it is ${one(d)}.`, "The tenths were taken the wrong way around, and the direction is wrong too."],
          why: `The line says ${one(line)}, and the controller has ${n}.`,
          again: `${line < n ? "Low" : "High"}, by ${one(Math.abs(10 * n - Math.round(10 * line)) / 10)}`,
        };
      },
    },
    {
      id: "average-miss", goal: 2, std: ["8.SP.A.2", "8.SP.2"], level: 2, points: 2, minutes: 3, family: "miss",
      make(r) {
        for (;;) {
          const a = r.int(25, 70), b = r.int(2, 5), years = r.sample([0, 5, 10, 15, 20, 25, 30, 35, 40], 4).sort((p, q) => p - q), says = years.map(x => a + b * x), has = says.map(v => Math.round(v / 10) + r.pick([-4, -3, -2, 2, 3, 4])), miss = says.map((v, i) => 10 * has[i] - v), all = miss.reduce((s, v) => s + Math.abs(v), 0), signed = Math.abs(miss.reduce((s, v) => s + v, 0));
          if (all % 4 || signed === all || has.some(v => v < 2)) continue;
          const largest = Math.max(...miss.map(Math.abs));
          return {
            ask: "How far off is this line on average? A miss above the line and a miss below it both count as positive numbers.",
            given: [["Year", ...years.map(x => String(1980 + x))], ["Things", ...has.map(String)], ["The line says", ...says.map(v => one(v / 10))]],
            number: all / 40, slips: [[signed / 40, "Misses above and below the line were taken off each other."], [all / 10, "The sum of the misses was not divided by 4."], [largest / 10, "That is the largest miss and not the average."]].filter(([v], i, l) => Math.abs(v - all / 40) > .06 && l.findIndex(q => Math.abs(q[0] - v) < .06) === i),
            work: [`${miss.map(v => one(Math.abs(v) / 10)).join(" + ")} = ${one(all / 10)}`, `${one(all / 10)} ÷ 4 = ${one(all / 40)}`],
            why: "Each miss is the distance from the dot straight up or down to the line. The average is their sum divided by how many there are.",
            again: mean(years.map((x, i) => Math.abs(has[i] - (a / 10 + b / 10 * x)))),
          };
        }
      },
    },
    {
      id: "which-line", goal: 2, std: ["8.SP.A.2", "S-ID.B.6c", "NY-8.SP.2", "MA.8.DP.1.3"], level: 2, points: 2, minutes: 2, family: "plot",
      make(r) {
        for (;;) {
          const a = r.int(2, 6), b = r.pick([.2, .3, .4]), points = [2, 8, 14, 20, 27, 34, 41].map(x => [x, Math.round(a + b * x + r.pick([-1.2, -.6, 0, .6, 1.2]))]), sets = [[a, b], [a, round(b + .4, 1)], [a + 9, b], [a + 41 * b, -b].map(v => round(v, 1))], misses = sets.map(([p, q]) => off(points, p, q));
          if (misses[0] > 1 || misses.slice(1).some(v => v < 3)) continue;
          return {
            ask: "Which line fits these dots best? The years are counted from 1980.",
            figure: plot(points), choices: sets.map(q => eq(...q)), right: 0,
            slips: [null, `This line rises too fast. After 40 years it says ${one(sets[1][0] + 40 * sets[1][1])}.`, "This line is as steep as the dots, but it runs above all of them.", "This line falls from left to right, and the dots rise."],
            why: `Look at 0 years, where the line has to be near ${a}. Then look at 40 years, where it has to be near ${one(a + 40 * b)}.`,
            again: eq(...sets[misses.indexOf(Math.min(...misses))]),
          };
        }
      },
    },
    {
      id: "what-the-slope-says", goal: 3, std: ["8.SP.A.3", "S-ID.C.7"], level: 1, points: 1, minutes: 1, family: "equation",
      make(r) {
        const a = r.int(3, 14), b = r.pick([.2, .3, .4, .5, .6, .7, .8, .9]), T = [`Each year, the line goes up by ${one(b)} buttons.`, `Each new remote has ${one(b)} buttons more.`, `In 1980, the line says ${one(b)} buttons.`, `The dots are off by ${one(b)} buttons on average.`];
        return {
          ask: `A line through a table of TV remotes says: buttons = ${a} + ${one(b)} × years after 1980. What does the ${one(b)} tell you?`,
          choices: T, right: 0,
          slips: [null, "Several remotes can come in one year, and none in the next. The number belongs to a year.", `That is the other number, ${a}.`, "How far off the dots are doesn't stand in the equation."],
          why: `One year more adds one more ${one(b)}.`,
          again: T[[1981, 1990, 2005].every(y => Math.abs(a + b * (y + 1 - 1980) - a - b * (y - 1980) - b) < 1e-9) ? 0 : 2],
        };
      },
    },
    {
      id: "use-the-equation", goal: 3, std: ["8.SP.A.3", "§111.28(b)(5)(D)"], level: 2, points: 2, minutes: 2, family: "equation",
      make(r) {
        const a = r.int(15, 80) / 10, b = r.int(21, 58) / 100, n = r.pick([10, 20, 30, 40, 50]), v = a + b * n, year = 1977 + n;
        return {
          ask: `The line of a table is: things = ${one(a)} + ${text(b, 2)} × years after 1977. What does it say for ${year}?`,
          number: round(v, 1), slips: [[round(b * n, 1), "The first number of the equation was left out."], [round((a + b) * n, 1), "The two numbers were added first. The product comes first."], [round(a + b * (n + 7), 1), "The years were counted from 1970, and the equation counts from 1977."]],
          work: [`${year} is ${n} years after 1977.`, `${text(b, 2)} × ${n} = ${one(b * n)}`, `${one(a)} + ${one(b * n)} = ${one(v)}`],
          why: "First find how many years after 1977 it is.",
          again: Array.from({ length: n }).reduce(s => s + Math.round(100 * b), Math.round(100 * a)) / 100,
        };
      },
    },
    {
      id: "in-ten-years", goal: 3, std: ["8.SP.A.3", "S-ID.C.7"], level: 2, points: 2, minutes: 2, family: "ten",
      make(r) {
        const tens = r.pick([2, 3, 4]), rise = r.int(11, 49) / 10, p = r.int(20, 70) / 10, q = p + tens * rise, last = 1980 + 10 * tens;
        return {
          ask: `A line says ${one(p)} things for 1980 and ${one(q)} for ${last}. Fill in the table.`,
          table: [[`Rise from 1980 to ${last}`, "Rise in ten years", `What it says for ${last + 10}`], [null, null, null]],
          blanks: [q - p, rise, q + rise].map(v => ({ answer: round(v, 1), round: 1 })),
          score: [[1, "The rise over all the years, and the rise in ten years."], [1, `The value for ${last + 10}.`]],
          work: [`${one(q)} \u2212 ${one(p)} = ${one(q - p)}`, `From 1980 to ${last} it is ${tens} times ten years: ${one(q - p)} ÷ ${tens} = ${one(rise)}`, `${one(q)} + ${one(rise)} = ${one(q + rise)}`],
          why: "A straight line rises by the same amount in every ten years.",
          again: [(tens * Math.round(10 * rise)) / 10, (Math.round(10 * q) - Math.round(10 * p)) / tens / 10, (Math.round(10 * p) + (tens + 1) * Math.round(10 * rise)) / 10],
        };
      },
    },
    {
      id: "outside-the-years", goal: 3, std: ["8.SP.A.3", "S-ID.C.7"], level: 3, points: 3, minutes: 3, family: "outside",
      make(r) {
        for (;;) {
          const a = r.int(20, 70) / 10, b = r.pick([.2, .3, .4, .5]), n = r.pick([17, 22, 27, 32, 37]), v = a - b * n;
          if (v > -1.05 || v < -11) continue;
          return {
            ask: `A table runs from 1977 to 2023. Its line is: things = ${one(a)} + ${one(b)} × years after 1977. What does it say for ${1977 - n}? Give two reasons to doubt that.`,
            lines: 4, words: `${1977 - n} is ${n} years before 1977, so the line says ${one(a)} \u2212 ${one(b)} × ${n} = ${one(v)}. A controller can't have fewer than 0 things to press. And the table has no controller from before 1977, so nothing shows how the line goes on there.`,
            score: [[1, `The value is ${one(v)}, or the work shows that ${n} years were taken away.`], [1, "Fewer than 0 things is impossible."], [1, "The year lies far outside the years of the table."]],
            why: "A line is good for the years that have dots.",
            again: [[Math.round(10 * v), Math.round(10 * a) - Math.round(10 * b) * n]],
          };
        }
      },
    },
    {
      id: "take-one-out", goal: 4, std: ["8.SP.A.1", "S-ID.B.6c"], level: 2, points: 2, minutes: 2, family: "plot",
      make(r) {
        const T = ["Steeper", "Flatter", "The same", "Falling"], want = r.int(0, 1);
        for (;;) {
          const a = r.int(3, 13), b = r.pick([.3, .35, .4]), points = [2, 9, 16, 23, 30, 37, 43].map(x => [x, Math.round(a + b * x + r.pick([-.8, 0, .8]))]), i = r.pick([0, 1, 5, 6]), high = r.pick([true, false]), y = points[i][1] + (high ? 1 : -1) * r.int(8, 11);
          if (y < 1 || y > 28 || points.some(q => q[1] > 28)) continue;
          const without = points.filter((q, k) => k !== i); points[i] = [points[i][0], y]; const turn = best(without).b - best(points).b;
          if (Math.abs(turn) < .06 || best(without).b < .2) continue;
          const early = i < 2, right = turn > 0 ? 0 : 1; if (right !== want) continue;
          return {
            ask: `The dot at ${points[i][0]} years and ${y} things is taken out. What is the new best line like?`,
            figure: plot(points), choices: T, right,
            slips: T.map((_, k) => k === right ? null : k < 2 ? `The dot pulls the ${early ? "left" : "right"} end of the line ${high ? "up" : "down"}. Without it that end goes ${high ? "down" : "up"}.` : k === 2 ? "The dot lies far from the others, so it pulls the line toward itself." : "The other dots still rise from left to right."),
            why: `The dot lies far ${high ? "above" : "below"} the others and pulls the ${early ? "left" : "right"} end of the line ${high ? "up" : "down"}. Without it, that end goes ${high ? "down" : "up"}.`,
            again: T[sums(without).b > sums(points).b ? 0 : 1],
          };
        }
      },
    },
    {
      id: "under-the-number", goal: 4, std: ["8.SP.A.1", "8.PS.3"], level: 3, points: 3, minutes: 3, family: "say-the-rule",
      make(r) {
        const b = r.int(11, 89) / 10, [thing, rule] = r.pick([["TV remotes", "a key with two ends is 1 or 2"], ["phones", "a key with two ends is 1 or 2"], ["car dashboards", "a knob that can also be pressed is 1 or 2"]]);
        return {
          ask: `A website prints: "Every ten years, ${thing} get ${one(b)} more buttons." Write three things that have to stand under this sentence.`,
          lines: 3, words: `How the buttons were counted, for example whether ${rule}. Which ${thing} are in the table, and who chose them. From which years they are.`,
          score: [[1, "The rule for counting."], [1, `Which ${thing} are in the table, how many, or who chose them.`], [1, "The years, or how far the dots are from the line."]],
          why: "A line describes its table. A reader has to know what was counted and what is in the table.",
          again: [[Math.round(10 * b), +(b * 10).toFixed(0)]],
        };
      },
    },
    {
      id: "delete-the-dot", goal: 4, std: ["8.SP.A.1"], level: 3, points: 2, minutes: 2, family: "far-dot",
      make(r) {
        const year = r.int(1979, 2021), n = r.int(3, 9), line = n + r.int(65, 98) / 10, high = r.pick([true, false]), has = high ? n + 16 : n, says = high ? has - (line - n) : line;
        return {
          ask: `A controller of ${year} has ${has} things to press. The line of the table says ${one(says)}. Somebody wants to delete the dot because it must be wrong. What do you answer?`,
          lines: 3, words: "First count again by the same rule. If the count is right, the dot stays. A dot far from the line is a reason to ask what is different about this controller. Whoever leaves it out has to say so.",
          score: [[1, "Count again, or check that the rule was the same."], [1, "A right count stays in the table, or leaving it out has to be said."]],
          why: "Far from the line is no proof of an error.",
          again: [[Math.round(10 * Math.abs(has - says)), Math.round(10 * (line - n))]],
        };
      },
    },
  ],
};
