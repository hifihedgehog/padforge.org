/* Questions for H21, What Did It Cost? Percent change, the money of 2025, a price that stands still, and what lay in the box. */

import { round, text, graph } from "./lib.mjs";

/* Consumer price index of the United States, the average of each year, with 1982 to 1984 as 100. The lesson's numbers.py compares it with the lab's. */
const INDEX = {
  1977: 60.6, 1978: 65.2, 1979: 72.6, 1980: 82.4, 1981: 90.9, 1982: 96.5, 1983: 99.6, 1984: 103.9, 1985: 107.6, 1986: 109.6, 1987: 113.6, 1988: 118.3,
  1989: 124.0, 1990: 130.7, 1991: 136.2, 1992: 140.3, 1993: 144.5, 1994: 148.2, 1995: 152.4, 1996: 156.9, 1997: 160.5, 1998: 163.0, 1999: 166.6, 2000: 172.2,
  2001: 177.1, 2002: 179.9, 2003: 184.0, 2004: 188.9, 2005: 195.3, 2006: 201.6, 2007: 207.3, 2008: 215.3, 2009: 214.5, 2010: 218.1, 2011: 224.9, 2012: 229.6,
  2013: 233.0, 2014: 236.7, 2015: 237.0, 2016: 240.0, 2017: 245.1, 2018: 251.1, 2019: 255.7, 2020: 258.8, 2021: 271.0, 2022: 292.7, 2023: 304.7, 2024: 313.7, 2025: 321.9,
};
const NOW = INDEX[2025], worth = (p, y) => p * NOW / INDEX[y];
const one = v => text(v, 1), num = (v, d = Number.isInteger(v) ? 0 : 2) => text(v, d), usd = (v, d) => num(v, d) + " dollars";   // in words: a printed quiz shows a dollar sign with a backslash
const clear = v => Math.abs(v - Math.round(v)) < .4;               // no student lands on the other side of a half
const PERCENT = ["7.RP.A.3", "7.RP.3", "MA.7.AR.3.1", "NY-7.RP.3", "§111.27(b)(4)(D)"];

export default {
  lesson: "H21",
  title: "What Did It Cost?",
  grades: [7, 9],
  goals: [
    "Find by how many percent a price went up or down.",
    "Turn an old price into the money of 2025 with the price index.",
    "Explain how a price can stand still and still fall.",
    "Say what has to stand beside a price before you compare it with another.",
  ],
  questions: [
    {
      id: "how-much-less", goal: 1, std: [...PERCENT, "8.CE.1"], level: 1, points: 1, minutes: 1, family: "percent",
      make(r) {
        const old = 20 * r.pick([2, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16]), p = r.pick([15, 20, 30, 35, 40, 45, 55, 60, 65, 70, 75, 80, 85, 90]), now = old * (100 - p) / 100;
        return {
          ask: `A price goes from ${num(old)} to ${usd(now)}. By how many percent does it go down?`,
          ...r.options(p, [
            [100 - p, "That is what is left of the old price."],
            [round((old - now) / now * 100), "The difference was divided by the new price. It has to be divided by the old one."],
            [old - now, "That is the difference in dollars. Divide it by the old price."],
            [now, "That is the new price in dollars."],
            ...(p % 10 ? [] : [[p / 10, `${text(p / 100, 2)} is ${p} percent. The point was moved by one place only.`]]),
          ], { d: 0, unit: "%" }),
          why: `The difference is ${usd(old - now)}, and ${text(old - now)} ÷ ${text(old)} = ${text((old - now) / old, 2)}.`,
          again: `${round(100 - 100 * now / old)}%`,
        };
      },
    },
    {
      id: "index-up", goal: 1, std: [...PERCENT, "D2.Eco.11.6-8"], level: 2, points: 2, minutes: 2, family: "index-percent",
      make(r) {
        for (;;) {
          const a = r.int(1977, 2012), b = a + r.int(5, 13), old = INDEX[a], now = INDEX[b], up = now - old, v = up / old * 100;
          if (!clear(v) || Math.abs(up - v) < 3) continue;
          return {
            ask: `The price index is one number for what many things cost together. By how many percent did prices go up from ${a} to ${b}? Round to the nearest whole percent.`,
            given: [["Year", String(a), String(b)], ["Price index", one(old), one(now)]],
            number: round(v), round: 0, unit: "percent",
            slips: [[round(up), "That is the difference of the two index numbers. Divide it by the old one."], [round(up / now * 100), "The difference was divided by the new number."], [round(now / old * 100), "That is the whole new number in percent of the old one. The change is 100 less."]],
            work: [`${one(now)} \u2212 ${one(old)} = ${one(up)}`, `${one(up)} ÷ ${one(old)} = ${text(up / old, 3)}`],
            why: "The change is divided by the old number.",
            again: now / old * 100 - 100,
          };
        }
      },
    },
    {
      id: "a-year-later", goal: 1, std: [...PERCENT, "8.CE.1", "7.EE.B.3"], level: 2, points: 2, minutes: 2, family: "after",
      make(r) {
        const old = 20 * r.int(3, 18), p = r.pick([5, 10, 15, 20, 25, 30, 35, 40]), up = r.pick([1, -1]), part = old * p / 100, v = old + up * part;
        return {
          ask: `A store sells a radio for ${usd(old)}. A year later the price is ${p} percent ${up > 0 ? "higher" : "lower"}. What does the radio cost then?`,
          number: v, unit: "dollars",
          slips: [[part, "That is only the part that changed."], [old + up * p, "The percent was taken as dollars."], [old - up * part, "The price went the other way."]],
          work: [`${p} percent of ${num(old)} is ${num(part)}.`, `${num(old)} ${up > 0 ? "+" : "\u2212"} ${num(part)} = ${num(v)}`],
          why: `${p} percent belongs to the old price.`,
          again: old * (100 + up * p) / 100,
        };
      },
    },
    {
      id: "down-and-up", goal: 1, std: [...PERCENT, "7.EE.B.3"], level: 3, points: 3, minutes: 3, family: "after",
      make(r) {
        const old = 100 * r.int(1, 9), p = 10 * r.int(1, 6), first = old * p / 100, mid = old - first, second = mid * p / 100, end = mid + second;
        return {
          ask: `A price of ${usd(old)} goes down by ${p} percent. A year later, the new price goes up by ${p} percent. Is it ${usd(old)} again? Work it out and explain what you find.`,
          lines: 4, words: `No, it is ${usd(end)}. ${p} percent of ${num(old)} is ${num(first)}, so the price falls to ${usd(mid)}. ${p} percent of ${num(mid)} is only ${num(second)}, so it rises to ${usd(end)}. The second percent is taken from a smaller number.`,
          score: [[1, `It falls to ${usd(mid)}.`], [1, `It rises to ${usd(end)}.`], [1, "The second percent is taken from a smaller number, so it is fewer dollars."]],
          why: "A percent belongs to the number that it is taken from.",
          again: [[end, old * (100 - p) * (100 + p) / 10000]],
        };
      },
    },
    {
      id: "into-2025", goal: 2, std: [...PERCENT, "D2.Eco.11.6-8", "N-Q.A.1"], level: 2, points: 2, minutes: 2, family: "worth",
      make(r) {
        for (;;) {
          const y = r.int(1977, 2006), p = r.pick([18.5, 19.95, 24.5, 29.95, 34.5, 39.95, 44.5, 49.95, 64.5, 79.95]), v = worth(p, y);
          if (!clear(v) || Math.abs(p * NOW / 100 - v) < 4) continue;
          return {
            ask: `${r.pick(["A backpack", "A radio", "A desk lamp", "A winter coat", "A kettle", "A pair of boots"])} cost ${usd(p)} in ${y}. The price index was ${one(INDEX[y])} in ${y} and ${one(NOW)} in 2025. How much is that in the money of 2025? Round to the nearest dollar.`,
            number: round(v), round: 0, within: 1, unit: "dollars",
            slips: [[round(p * INDEX[y] / NOW), "The two index numbers are the wrong way around. An old price gets larger in the money of 2025."], [round(p + NOW - INDEX[y]), "The difference of the index numbers was added as if it were dollars."], [round(p * NOW / 100), `The price was not divided by ${one(INDEX[y])}, the index of its year.`]],
            work: [`${num(p, 2)} × ${one(NOW)} ÷ ${one(INDEX[y])} = ${num(v, 2)}`],
            why: "Multiply by the index of the new year and divide by the index of the old one.",
            again: p * (NOW / INDEX[y]),
          };
        }
      },
    },
    {
      id: "rough-guess", goal: 2, std: ["7.EE.B.3", "7.RP.A.3"], level: 1, points: 1, minutes: 1, family: "rough",
      make(r) {
        const y = r.pick([1978, 1980, 1984, 1985, 1986, 1995, 1996, 1997, 1998, 1999]), p = 10 * r.int(2, 9), n = round(NOW / INDEX[y]);
        return {
          ask: `${r.pick(["A lamp", "A clock", "A jacket"])} cost ${usd(p)} in ${y}. The price index was ${one(INDEX[y])} then and ${one(NOW)} in 2025. Which is the best rough guess for the money of 2025?`,
          ...r.options(n * p, [1, 2, 3, 4, 5, 6].filter(k => k !== n).map(k => [k * p, k === 1 ? "The index went up a lot, so the amount has to get larger." : `That is ${k} times the price. ${one(NOW)} is about ${n} times as high as ${one(INDEX[y])}.`]), { d: 0, unit: "dollars" }),
          why: `${one(NOW)} is about ${n} times as high as ${one(INDEX[y])}, and ${n} × ${num(p)} = ${num(n * p)}.`,
          again: `${Array(n).fill(p).reduce((s, v) => s + v)} dollars`,
        };
      },
    },
    {
      id: "which-was-more", goal: 2, std: ["D2.Eco.11.6-8", "RH.6-8.7", "N-Q.A.1"], level: 2, points: 2, minutes: 2, family: "compare",
      make(r) {
        for (;;) {
          const a = r.int(1978, 1998), b = a + r.int(8, 22), p = 10 * r.int(4, 15), q = p + 10 * r.int(1, 9), x = worth(p, a), y = worth(q, b), d = round(Math.abs(x - y)), tag = q - p;
          if (d < 15 || Math.abs(d - tag) < 8 || !clear(Math.abs(x - y))) continue;
          const early = x > y, say = (when, by) => `The one of ${when}, by ${usd(by)}`;
          return {
            ask: `A desk cost ${usd(p)} in ${a}, and one like it cost ${usd(q)} in ${b}. In the money of 2025, which price is higher, and by about how much?`,
            given: [["Year", String(a), String(b), "2025"], ["Price index", one(INDEX[a]), one(INDEX[b]), one(NOW)]],
            choices: [say(a, d), say(b, d), say(b, tag), say(a, tag)], right: early ? 0 : 1,
            slips: [
              early ? null : `Turn both prices into the money of 2025. The one of ${b} is still higher.`,
              early ? "The number on the tag is higher, and the money was worth less. Turn both prices into the money of 2025." : null,
              "That is the difference of the two tags. The dollars of two years can't be subtracted.",
              "That is the difference of the two tags. The dollars of two years can't be subtracted.",
            ],
            work: [`${num(p)} × ${one(NOW)} ÷ ${one(INDEX[a])} = ${num(x, 2)}`, `${num(q)} × ${one(NOW)} ÷ ${one(INDEX[b])} = ${num(y, 2)}`],
            why: "Dollars of different years are different units. Bring both prices into the money of one year.",
            again: p / INDEX[a] > q / INDEX[b] ? say(a, round(NOW * (p / INDEX[a] - q / INDEX[b]))) : say(b, round(NOW * (q / INDEX[b] - p / INDEX[a]))),
          };
        }
      },
    },
    {
      id: "same-tag", goal: 3, std: ["D2.Eco.11.6-8", "RH.6-8.7"], level: 1, points: 1, minutes: 1, family: "still",
      make(r) {
        const a = r.int(1979, 2010), b = a + r.int(4, 12), p = r.pick([1.5, 2.25, 3.5, 4.75, 6.5, 12.5]), T = [`It was cheaper in ${b}`, `It was cheaper in ${a}`, "It cost the same in both years", `It cost ${usd(p)} in both years`];
        return {
          ask: `A ticket cost ${usd(p)} in ${a} and ${usd(p)} in ${b}. The price index went from ${one(INDEX[a])} to ${one(INDEX[b])}. What is true in the money of 2025?`,
          choices: T, right: 0,
          slips: [null, `Other prices went up, so ${usd(p)} bought less in ${b} than in ${a}.`, "The number on the tag was the same. The money was worth less in the later year.", "That is the number on the tag. In the money of 2025 both prices are higher."],
          why: `Other prices went up and the ticket stayed the same, so ${usd(p)} of ${b} was worth less.`,
          again: T[worth(p, b) < worth(p, a) ? 0 : 1],
        };
      },
    },
    {
      id: "keep-up", goal: 3, std: ["D2.Eco.11.6-8", "7.RP.A.3", "8.CE.1"], level: 2, points: 2, minutes: 2, family: "keep-up",
      make(r) {
        for (;;) {
          const a = r.int(1977, 2010), b = a + r.int(5, 14), p = 5 * r.int(9, 30), v = p * INDEX[b] / INDEX[a], sum = p + INDEX[b] - INDEX[a];
          if (!clear(v) || Math.abs(sum - v) < 3) continue;
          return {
            ask: `A jacket cost ${usd(p)} in ${a}. The price index was ${one(INDEX[a])} then and ${one(INDEX[b])} in ${b}. How much would the jacket cost in ${b} if it had gone up exactly like other prices? Round to the nearest dollar.`,
            number: round(v), round: 0, within: 1, unit: "dollars",
            slips: [[round(sum), "The difference of the index numbers was added as if it were dollars."], [round(p * INDEX[a] / INDEX[b]), "The two index numbers are the wrong way around. Other prices went up."], [p, "This is the old price. Other prices went up in the meantime."]],
            work: [`${num(p)} × ${one(INDEX[b])} ÷ ${one(INDEX[a])} = ${num(v, 2)}`],
            why: "A price that keeps up goes up by the same percent as the index.",
            again: p + p * (INDEX[b] - INDEX[a]) / INDEX[a],
          };
        }
      },
    },
    {
      id: "read-two-lines", goal: 3, std: ["RH.6-8.7", "N-Q.A.1"], level: 2, points: 2, minutes: 2, family: "graph",
      make(r) {
        const T = ["The tag went up, and the worth fell", "The tag and the worth both went up", "The tag and the worth both fell", "The tag fell, and the worth went up"], want = r.int(0, 2);
        for (;;) {
          const y = r.int(1980, 2002), p = r.int(14, 34), q = r.int(10, 46), a = worth(p, y), b = worth(q, y + 10);
          if (Math.abs(q - p) < 4 || Math.abs(a - b) < 9 || Math.max(a, b) > 96 || Math.min(a, b) - Math.max(p, q) < 20) continue;
          if ((q > p ? b < a ? 0 : 1 : 2) !== want) continue;
          const line = (u, v) => x => u + (v - u) * x / 10, figure = graph({
            curves: [{ f: line(p, q), name: "On the tag" }, { f: line(a, b), name: "In the money of 2025" }], x: [0, 10], y: [0, 100], xstep: 2, ystep: 20, xname: `Years after ${y}`, yname: "Dollars", size: [380, 240],
            alt: `Two straight lines over ten years. The price on the tag goes from ${text(p)} to ${text(q)} dollars. In the money of 2025 it goes from ${text(round(a))} to ${text(round(b))} dollars.`,
          });
          if (figure.faults().length) continue;                         // the two names would lie on one another
          return {
            ask: "One line shows the price of a thing as it stood on the tag. The other line shows the same price in the money of 2025. What happened in these ten years?",
            figure,
            choices: T, right: want,
            slips: T.map((_, i) => i === want ? null : `Look at each line alone. The tag goes from about ${num(p)} to ${usd(q)}, and the worth from about ${num(round(a))} to ${usd(round(b))}.`),
            why: want === 0 ? "The tag went up more slowly than other prices, so the thing got cheaper." : want === 1 ? "The tag went up faster than other prices, so the thing got more expensive." : "Even the number on the tag fell, and other prices went up.",
            again: T[q < p ? 2 : q / p > INDEX[y + 10] / INDEX[y] ? 1 : 0],
          };
        }
      },
    },
    {
      id: "what-do-you-answer", goal: 3, std: ["D2.Eco.11.6-8", "7.RP.A.3"], level: 3, points: 3, minutes: 3, family: "still",
      make(r) {
        for (;;) {
          const a = r.int(1979, 2010), b = a + r.int(5, 12), p = r.pick([20, 25, 30, 40, 50, 60]), up = (INDEX[b] - INDEX[a]) / INDEX[a] * 100;
          if (!clear(up) || up < 8) continue;
          return {
            ask: `A ticket cost ${usd(p)} in ${a} and still ${usd(p)} in ${b}. The price index went from ${one(INDEX[a])} to ${one(INDEX[b])}. Somebody says: "The price never moved, so the ticket got no cheaper." What do you answer? Use a number.`,
            lines: 4, words: `It did get cheaper. Other prices went up by ${round(up)} percent from ${a} to ${b}, and the ticket stayed at ${usd(p)}. So the same ${usd(p)} bought less of other things. In the money of 2025, the ticket went from ${num(round(worth(p, a)))} to ${usd(round(worth(p, b)))}.`,
            score: [[1, "Other prices went up in these years."], [1, `A right number: ${round(up)} percent, or ${num(round(worth(p, a)))} and ${usd(round(worth(p, b)))} in the money of 2025.`], [1, "The same money bought less, so the ticket got cheaper."]],
            why: "A price that stands still falls when other prices go up.",
            again: [[round(up), round(100 * INDEX[b] / INDEX[a]) - 100]],
          };
        }
      },
    },
    {
      id: "same-things", goal: 4, std: [...PERCENT, "7.EE.B.3"], level: 2, points: 3, minutes: 3, family: "box",
      make(r) {
        for (;;) {
          const first = 10 * r.int(16, 30), pad = 5 * r.int(3, 7), game = 5 * r.int(6, 12), second = first - pad - game - 5 * r.int(1, 8), full = second + pad + game, less = (first - full) / first * 100;
          if (second < 70 || !clear(less) || less < 2) continue;
          return {
            ask: `A console with 2 controllers and 1 game cost ${usd(first)}. Two years later it cost ${usd(second)}, with 1 controller and no game. Alone, a controller cost ${usd(pad)} then, and a game ${usd(game)}. Put the missing things into the second box. Round the percent to a whole number.`,
            table: [["Second box with the same things, in dollars", "Percent less than the first box"], [null, null]],
            blanks: [{ answer: full }, { answer: round(less), round: 0 }],
            score: [[1, `${usd(full)} for the second box.`], [2, `One for the difference, ${usd(first - full)}, and one for dividing it by ${num(first)}.`]],
            work: [`${num(second)} + ${num(pad)} + ${num(game)} = ${num(full)}`, `${num(first)} \u2212 ${num(full)} = ${num(first - full)}`, `${text(first - full)} ÷ ${text(first)} = ${text((first - full) / first, 3)}`],
            why: `As sold, the second box was ${round((first - second) / first * 100)} percent cheaper. Most of that was missing from the box.`,
            again: [first - (first - second - pad - game), 100 - 100 * full / first],
          };
        }
      },
    },
    {
      id: "enough-to-compare", goal: 4, std: ["N-Q.A.1", "D2.Eco.11.6-8"], level: 1, points: 1, minutes: 1, family: "beside",
      make(r) {
        const y = r.int(1978, 2004), p = r.int(12, 48), w = round(worth(p, y)), it = r.pick(["lamp", "clock", "chair", "kettle"]);
        const T = [`In ${y}, a ${it} cost ${usd(p)}. That is ${usd(w)} in the money of 2025.`, `In ${y}, a ${it} cost ${usd(p)}. That sounds like very little today.`, `A ${it} once cost ${usd(p)}. That is ${usd(w)} in the money of 2025.`, `A ${it} once cost ${usd(p)}. In 2025, the prices are much higher.`];
        return {
          ask: "Which text lets a reader check the old price and compare it with a price of 2025?",
          choices: T, right: 0,
          slips: [null, "The year is there. What the price comes to in the money of 2025 is missing.", "The year of the old price is missing, so nobody can check it.", "The year is missing, and so is what the price comes to in the money of 2025."],
          why: "A price belongs to a year. Beside it stands what it comes to in the money of 2025.",
          again: `In ${y}, a ${it} cost ${usd(p)}. That is ${usd(Math.round(NOW / INDEX[y] * p + 1e-9))} in the money of 2025.`,
        };
      },
    },
    {
      id: "before-you-believe", goal: 4, std: ["D2.Eco.11.6-8", "RH.6-8.7"], level: 3, points: 3, minutes: 3, family: "headline",
      make(r) {
        const y = r.int(1995, 2012), p = 5 * r.int(3, 11), b = y + r.int(5, 12);
        return {
          ask: `A headline says: "Game consoles cost ${p} percent less in ${b} than in ${y}." Write three questions that need an answer before you believe it.`,
          lines: 4, words: "Which two prices were compared, and where did they stand? Is the percent counted in the money of one year? What lay in each box, for example how many controllers and games?",
          score: [[1, "Which consoles and prices, or who says so."], [1, "Whether both prices are in the money of the same year."], [1, "What lay in the two boxes."]],
          why: "A percent between two prices says something only when the money and the boxes are the same.",
          again: [[100 - p, round(100 * (1 - p / 100))]],
        };
      },
    },
  ],
};
