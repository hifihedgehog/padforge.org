// The questions of B07, Six Digits.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.

// The remainder of a power after dividing by p, one factor after the other, and the same from the whole power.
const left = (g, n, p) => { let v = 1; for (let i = 0; i < n; i++) v = v * g % p; return v; };
const whole = (g, n, p) => Number(BigInt(g) ** BigInt(n) % BigInt(p));

// Small numbers for which the powers of the first reach everything below the second.
const PAIRS = [[2, 11], [6, 11], [7, 11], [8, 11], [2, 13], [6, 13], [7, 13], [3, 17], [5, 17], [6, 17], [7, 17], [2, 19], [3, 19], [10, 19], [5, 23], [7, 23], [10, 23]];

// Two secrets as in the lesson, with 5 and 23. All four numbers around them are different.
function two(r) {
  for (;;) {
    const [a, b] = r.sample([2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21], 2), A = left(5, a, 23), B = left(5, b, 23), S = left(B, a, 23);
    if (new Set([a, b, A, B, S, 5, 1]).size === 7) return { a, b, A, B, S };
  }
}
// Somebody in between with a secret of their own.
function three(r) {
  for (;;) {
    const q = two(r), m = r.pick([2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]), M = left(5, m, 23), x = left(M, q.a, 23), y = left(M, q.b, 23);
    if (![q.a, q.b].includes(m) && new Set([q.A, q.B, M]).size === 3 && x !== y && x > 1 && y > 1) return { ...q, m, M, x, y };
  }
}
const list = v => v.slice(0, -1).join(", ") + " and " + v.at(-1);

export default {
  lesson: "B07",
  title: "Six Digits",
  grades: [10, 13],
  goals: [
    "Work out a shared secret from numbers that everybody may hear.",
    "Explain why longer numbers stop a listener.",
    "Show how somebody in between gives themselves away.",
    "Say why six digits are enough when one side has to choose first.",
  ],
  questions: [
    {
      id: "what-left-says", goal: 1, std: ["SEC-Crypto", "9-12S.NI.6"], level: 1, points: 1, minutes: 1, family: "powers",
      make(r) {
        let g, p, a; do { [g, p] = r.pick(PAIRS); a = r.int(2, 9); } while (g ** a < p || g ** a > 2500 || left(g, a, p) < 2);
        const all = g ** a, said = all % p;
        return {
          ask: `Two teams use powers of ${g} and divide by ${p}. Left's secret is ${a}. Which number does Left say?`,
          number: said,
          slips: [[Math.floor(all / p), `That is how many times ${p} fits. The remainder is asked.`], [g * a % p, `That comes from ${g} times ${a}. It has to be the power.`], [all, "That is the whole power. Divide it and take the remainder."]].filter(([v], i, s) => v !== said && v > 0 && s.findIndex(x => x[0] === v) === i),
          why: `Take ${g} to the power of ${a}, divide by ${p}, and keep the remainder.`,
          work: [`$${g}^${a} = ${r.n(all)}$`, `$${r.n(all)} = ${Math.floor(all / p)} \\times ${p} + ${said}$`],
          again: left(g, a, p),
        };
      },
    },
    {
      id: "they-share", goal: 1, std: ["SEC-Crypto", "9-12S.NI.6"], level: 2, points: 2, minutes: 2, family: "powers",
      make(r) {
        let g, p, a, b, heard; do { [g, p] = r.pick(PAIRS); a = r.int(2, 4); b = r.int(2, p - 2); heard = left(g, b, p); } while (a === b || a === heard || b === (p - 1) / 2 || heard < 3 || heard ** a < p || heard ** a > 5000 || heard ** a % p < 2);
        const all = heard ** a, S = all % p, own = left(g, a, p);
        return {
          ask: `Two teams use powers of ${g} and divide by ${p}. Left's secret is ${a}, and Left hears ${heard} from Right. Which number do the two share?`,
          number: S,
          slips: [[own, "That is the number that Left says."], [heard * a % p, `That comes from ${heard} times ${a}. It has to be the power.`]].filter(([v], i, s) => v !== S && v > 0 && s.findIndex(x => x[0] === v) === i),
          why: `Left takes the number that it heard to the power of its own secret, divides by ${p}, and keeps the remainder.`,
          work: [`$${heard}^${a} = ${r.n(all)}$`, `$${r.n(all)} = ${Math.floor(all / p)} \\times ${p} + ${S}$`],
          score: [[1, `Takes the power of ${heard}`], [1, `Finds the remainder after dividing by ${p}`]],
          again: whole(g, a * b, p),
        };
      },
    },
    {
      id: "why-the-same", goal: 1, std: ["SEC-Crypto", "SC.912.PE.3.18"], level: 3, points: 3, minutes: 4,
      make(r) {
        const { a, b, A, B, S } = two(r);
        return {
          ask: `Two teams use powers of 5 and divide by 23. Left's secret is ${a}, and Left says ${A}. Right's secret is ${b}, and Right says ${B}. Explain why both work out the same number.`,
          words: `The ${B} comes from ${b} fives, multiplied. Left takes it ${a} times, and that makes ${a * b} fives. The ${A} comes from ${a} fives, and Right takes it ${b} times. That makes ${a * b} fives too. Both divide by 23 and keep the remainder.`,
          score: [[1, "Says that each number they heard is a power of 5"], [1, "Says that each side takes it to the power of its own secret"], [1, `Says that both end with ${a * b} fives, or that the order makes no difference`]],
          why: `Both have 5 to the power of ${a * b}. Divided by 23, it has the remainder ${S}.`,
          lines: 5,
          again: [[left(B, a, 23), whole(A, b, 23)], [S, whole(5, a * b, 23)]],
        };
      },
    },
    {
      id: "who-may-know", goal: 1, std: ["SC.912.PE.3.18", "CSP IOC-2.B"], level: 1, points: 1, minutes: 1,
      make(r) {
        const { a, A, S } = two(r), side = r.pick(["Left", "Right"]);
        const all = [`The ${a} that ${side} picks`, `The ${A} that ${side} says`, `The ${S} that both work out`, "The six digits on both screens"], order = r.shuffle([0, 1, 2, 3]);
        return {
          ask: "Two devices agree on a secret. Which of these may a stranger see? Choose all.",
          choices: order.map(i => all[i]), rights: [order.indexOf(1), order.indexOf(3)].sort(), keepOrder: true,
          slips: order.map(i => ["This is the secret of one side. With it, a stranger works out everything.", null, "This is the shared secret itself.", null][i]),
          why: "What is said aloud is public from the beginning. The six digits are made from it, so they give nothing away.",
          again: order.map(i => all[i]).filter(s => / says$|digits/.test(s)),
        };
      },
    },
    {
      id: "find-the-secret", goal: 2, std: ["9-12S.NI.6", "9-12.CY.4"], level: 2, points: 1, minutes: 1,
      make(r) {
        let g, p, a; do { [g, p] = r.pick(PAIRS.filter(q => q[1] < 14)); a = r.int(3, p - 2); } while (left(g, a, p) === a);
        const row = Array.from({ length: p - 1 }, (_, i) => left(g, i + 1, p)), said = row[a - 1];
        return {
          ask: `Two teams use powers of ${g} and divide by ${p}. The remainders, from the first power on, are ${list(row)}. Left says ${said}. What is Left's secret?`,
          number: a,
          slips: [[row[said - 1], `That stands at place ${said}. Find the ${said} and count its place.`]].filter(([v]) => v && v !== a),
          why: `The ${said} stands at place ${a}, so it comes from the power ${a}. With a row this short, anybody can look it up.`,
          again: (() => { let n = 1, v = g; while (v !== said) { v = v * g % p; n++; } return n; })(),
        };
      },
    },
    {
      id: "try-them-all", goal: 2, std: ["N-Q.A.1", "9-12.CY.4"], level: 2, points: 2, minutes: 2, family: "digits",
      make(r) {
        let n, rate, s, unit, per, v;
        do {
          n = r.int(10, 19); rate = r.pick([10, 20, 40, 50, 80, 100, 200, 250, 400, 500, 800]); s = 10 ** n / (rate * 1e6);
          [unit, per] = s < 2 * 86400 ? ["hours", 3600] : s < 730 * 86400 ? ["days", 86400] : ["years", 365 * 86400]; v = s / per;
        } while (v < 1 || v > 2000);
        const said = v < 100 ? Math.round(v * 10) / 10 : Math.round(v);
        return {
          ask: `A computer makes ${rate} million tries a second. How many ${unit} does it need to try all numbers with ${n} digits? Round to ${v < 100 ? "one decimal" : "a whole number"}.`,
          number: said, within: Math.max(v < 100 ? .1 : 1, v * .004), unit,
          slips: [[s, "These are seconds."], ...(unit !== "hours" ? [[Math.round(s / 3600), "These are hours."]] : [])],
          why: `Divide how many numbers there are by the tries a second. Then turn seconds into ${unit}.`,
          work: [`$10^{${n}} \\div ${r.n(rate * 1e6)} = ${r.n(s)}$ seconds`, unit === "hours" ? `$${r.n(s)} \\div 3,600 = ${r.n(said, v < 100 ? 1 : 0)}$ hours` : unit === "days" ? `$${r.n(s)} \\div 86,400 = ${r.n(said, v < 100 ? 1 : 0)}$ days` : `$${r.n(s)} \\div 86,400 \\div 365 = ${r.n(said, v < 100 ? 1 : 0)}$ years`],
          score: [[1, "Finds the seconds"], [1, `Turns them into ${unit}`]],
          again: (w => w < 100 ? Math.round(w * 10) / 10 : Math.round(w))(10 ** (n - 6) / rate / { hours: 60, days: 1440, years: 525600 }[unit] / 60),
        };
      },
    },
    {
      id: "more-computers", goal: 2, std: ["9-12.CY.4"], level: 3, points: 2, minutes: 2, family: "digits",
      make(r) {
        const k = r.int(1, 5), m = r.int(1, 9), many = m * 10 ** k, need = m === 1 ? k : k + 1;
        return {
          ask: `A listener tries every number, first with one computer and then with ${r.n(many)}. How many more digits does it take, so that the search lasts at least as long as before?`,
          number: need,
          slips: [m === 1 ? [k + 1, `${r.n(many)} has ${k + 1} digits, but ${k} more digits already make ${r.n(many)} times as many numbers.`] : [k, `${k} more digit${k > 1 ? "s" : ""} make${k > 1 ? "" : "s"} ${r.n(10 ** k)} times as many numbers. That is less than ${r.n(many)}.`]],
          why: `Each digit more takes ten times as long. ${need === 1 ? "One of them makes" : `${need} of them make`} it ${r.n(10 ** need)} times as long${m === 1 ? "" : `, and that is more than ${r.n(many)}`}.`,
          score: [[1, "Says that each digit more takes ten times as long"], [1, "Finds how many digits that takes"]],
          again: (() => { let d = 0, t = 1; while (t < many) { t *= 10; d++; } return d; })(),
        };
      },
    },
    {
      id: "said-and-heard", goal: 3, std: ["§127.676(d)(15)(E)", "S1-CYB-TS-07"], level: 2, points: 2, minutes: 2, family: "between",
      make(r) {
        const { a, b, m, A, B, M } = three(r);
        return {
          ask: `Left says ${A} and Right says ${B}. Somebody in between keeps both numbers and sends ${M} to each side. Fill in the table.`,
          table: [["Side", "Said", "Heard", "The other side said"], ["Left", String(A), null, null], ["Right", String(B), null, null]],
          blanks: [{ answer: M }, { answer: B }, { answer: M }, { answer: A }],
          why: `Left heard ${M}, and Right never said it. Right heard ${M} too, and Left said ${A}.`,
          score: [[1, `Both heard ${M}`], [1, `The other sides said ${B} and ${A}`]],
          again: [whole(5, m, 23), whole(5, b, 23), whole(5, m, 23), whole(5, a, 23)],
        };
      },
    },
    {
      id: "two-locks", goal: 3, std: ["Cybersecurity 3.1.B", "S1-CYB-TS-07"], level: 2, points: 1, minutes: 1, family: "between",
      make(r) {
        const { x, y } = three(r), [from, to, mine, other] = r.chance() ? ["Left", "Right", x, y] : ["Right", "Left", y, x];
        return {
          ask: `Somebody in between shares ${x} with Left and ${y} with Right. ${from} locks a message for ${to}. What can the one in between do with it?`,
          choices: [`Open it with ${mine}, read it, and lock it with ${other}`, `Open it with ${other}, read it, and lock it with ${mine}`, "Carry it on to the other side without reading it", "Open it only when both numbers are used together"], right: 0,
          slips: [null, `${from} locked it with the number that ${from} knows, and that is ${mine}.`, `${from} and the one in between have the same number, so it opens.`, "Each lock takes one number."],
          why: `${from} believes that ${mine} is shared with ${to}. The one in between has it, and shares ${other} with ${to}.`,
          again: `Open it with ${{ Left: x, Right: y }[from]}, read it, and lock it with ${{ Left: x, Right: y }[to]}`,
        };
      },
    },
    {
      id: "argue", goal: 3, std: ["SEP Engaging in Argument from Evidence (9-12)", "MP3", "§127.676(d)(15)(E)"], level: 3, points: 3, minutes: 4,
      make(r) {
        const { a, b, m, A, B, M } = three(r);
        return {
          ask: `Left reads aloud: "I said ${A} and heard ${M}." Right reads aloud: "I said ${B} and heard ${M}." Write an argument that somebody sits in between. Use two of these numbers as evidence.`,
          words: `Somebody sits in between. Right said ${B}, and Left heard ${M}. Without anybody in between, Left would have heard ${B}. The one in between kept it and sent their own number. They have to do that, because they can share a secret with Left only through a number of their own.`,
          score: [[1, "Claims that somebody sits in between"], [1, `Names two numbers that should be the same and differ, such as ${B} and ${M}`], [1, "Gives the reason: the one in between has to send their own number"]],
          why: `Left should have heard ${B}, and Right should have heard ${A}.`,
          lines: 5,
          again: [[whole(5, a, 23), A], [whole(5, b, 23), B], [whole(5, m, 23), M]],
        };
      },
    },
    {
      id: "one-guess", goal: 4, std: ["SEC-Crypto"], level: 1, points: 1, minutes: 1, family: "chance",
      make(r) {
        const plain = r.chance(), n = plain ? r.int(2, 8) : r.int(2, 5), k = plain ? 10 : r.pick([4, 5, 6, 7, 8, 9, 12, 15, 16, 20]), all = k ** n;
        return {
          ask: plain ? `Both screens show ${n} digits. Somebody in between has one guess for each pairing. On average, the guess is right once in how many pairings?`
            : `Both screens show ${n} small pictures. There are ${k} kinds of pictures. Somebody in between has one guess for each pairing. On average, the guess is right once in how many pairings?`,
          number: all,
          slips: [[n * k, "The choices for each place are multiplied and not added."], ...(n ** k !== all && n ** k < 1e9 ? [[n ** k, "The number of places is the exponent."]] : [])].filter(([v]) => v !== all),
          why: `Each of the ${n} places has ${k} choices, and they multiply.`,
          work: [`$${k}^${n} = ${r.n(all)}$`],
          again: Array.from({ length: n }).reduce(v => v * k, 1),
        };
      },
    },
    {
      id: "get-through", goal: 4, std: ["SEC-Crypto", "3B-NI-04"], level: 2, points: 2, minutes: 2, family: "chance",
      make(r) {
        const d = r.int(2, 6), hits = r.pick([2, 3, 4, 5, 6, 8, 12, 15, 20, 25, 30, 40, 50]), runs = hits * 10 ** d;
        return {
          ask: `Somebody sits in between in ${r.n(runs)} pairings. One side always hands over an envelope first, and the screens show ${d} digits. About how many of these pairings get through?`,
          number: hits,
          slips: [[runs / 10 ** (d - 1), `That would be right for ${d - 1} digit${d > 2 ? "s" : ""}.`], [runs / 10, "Each digit has to match. That is one factor of 10 for each of them."]].filter(([v], i, s) => v !== hits && s.findIndex(x => x[0] === v) === i),
          why: `With ${d} digits, one guess is right once in ${r.n(10 ** d)} times.`,
          work: [`$${r.n(runs)} \\div 10^${d} = ${hits}$`],
          score: [[1, `Finds that 1 in ${r.n(10 ** d)} gets through`], [1, "Divides the number of pairings by it"]],
          again: Array.from({ length: d }).reduce(v => v / 10, runs),
        };
      },
    },
    {
      id: "nearly-the-same", goal: 4, std: ["CSP IOC-2.B", "SC.912.PE.3.18"], level: 2, points: 1, minutes: 1,
      make(r) {
        const s = Array.from({ length: 6 }, () => r.int(0, 9)), i = r.int(1, 4); while (s[i] === s[i + 1]) s[i + 1] = r.int(0, 9);
        const t = s.slice(), swap = r.chance(); if (swap) [t[i], t[i + 1]] = [t[i + 1], t[i]]; else t[i] = (t[i] + r.int(1, 9)) % 10;
        const one = s.join(""), other = t.join(""), same = s.filter((v, k) => v === t[k]).length;
        return {
          ask: `Two devices pair. One shows \`${one}\` and the other \`${other}\`. What do you do, and why?`,
          choices: ["Press Reject, because the two sides heard different numbers", `Press Pair, because ${same === 5 ? "five" : "four"} of the six digits are right`, "Press Pair, because each device makes its own six digits", "Wait, because the digits become the same after a while"], right: 0,
          slips: [null, "One changed word makes six new digits. The ones that match are luck.", "Both make them out of the same words, so all six have to be the same.", "The digits of a pairing stay as they are."],
          why: "The digits stand for everything that was said. If one of them differs, somebody has changed something.",
          again: one === other ? "Press Pair" : "Press Reject, because the two sides heard different numbers",
        };
      },
    },
    {
      id: "what-it-changes", goal: 4, std: ["SEC-Crypto", "3B-NI-04"], level: 3, points: 2, minutes: 2, family: "envelope",
      make(r) {
        const d = r.int(4, 8), rate = r.pick([1, 2, 3, 4, 5, 6, 8, 10, 20, 50]), all = 10 ** d;
        return {
          ask: `Both screens show ${d} digits. Somebody in between tries ${rate} million numbers a second until the digits match. Now Left hands over a sealed envelope first. What does it change?`,
          choices: [`One guess remains, and it is right once in ${r.n(all)} times`, `The search goes on, and it takes ${r.n(all)} times as long`, "The search goes on, and nobody hears the numbers anymore", "One guess remains, and the digits become a secret"], right: 0,
          slips: [null, "There is nothing to search anymore. The number has to be chosen before the others are known.", "Everybody still hears the numbers. They come too late for a choice.", "Everybody may see the digits, with an envelope or without."],
          why: "Whoever is in between has to choose a number before the envelope is opened, and nobody can change it after that.",
          again: `One guess remains, and it is right once in ${"1" + "0".repeat(d)} times`.replace(/\d+/, v => (+v).toLocaleString("en-US")),
        };
      },
    },
  ],
};
