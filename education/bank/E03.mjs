// The questions of E03, Treasure on the Grid.
//
// Every place has whole numbers, as on the map of the lab. `again` is the answer worked
// out a second time, by another way: a walk is walked step by step, a point is read back
// out of the finished picture, and a rule is tried on every pair.
//
// Every question belongs to one of six families, and a form takes one of each at most. A
// quiz needs six questions. So each quiz has a walk, a name, a swap, a clue, two lists and
// one "say why" of level 3. No text says "right" where it means "correct", because
// right is a direction here. Small pictures and short choices leave the room for a form B
// that shares nothing with form A.

import { plane } from "./lib.mjs";

const at = (x, y) => `(${x}, ${y})`, of = s => s.match(/\d+/g).map(Number);
const upTo = (lo, hi) => Array.from({ length: hi - lo + 1 }, (_, i) => lo + i), two = (r, lo, hi) => r.sample(upTo(lo, hi), 2);
const GRID = { x: [0, 10], y: [0, 10], step: 1, size: 300 };
/** The points of a finished picture as places on the grid, in the order in which they were drawn. */
const seen = g => { const F = g.frame, part = (v, a, b) => Math.round((v - a) / (b - a) * F.x[1]); return [...g.look("light").matchAll(/<circle cx="([\d.]+)" cy="([\d.]+)" r="6"/g)].map(m => [part(m[1], F.left, F.right), part(m[2], F.bottom, F.top)]); };
/** Where a walk ends, such as "3 right, 5 up". It starts in the corner or at another place. */
const walk = (s, [x, y] = [0, 0]) => { for (const [, n, to] of s.matchAll(/(\d+) (right|left|up|down)/g)) for (let i = 0; i < n; i++) { x += (to === "right") - (to === "left"); y += (to === "up") - (to === "down"); } return at(x, y); };
/** The texts of a list of [text, slip] that pass a test. The right one stands there too. */
const pass = (right, wrongs, test) => [right, ...wrongs.map(w => w[0])].filter(test).join(" / ");
/** Four places for the letters: one on each axis, one inside, and the origin or one more inside. They
 *  stand two steps apart or more, so no letter gets between another point and its own. */
const APART = upTo(2, 5).flatMap(a => upTo(2, 5).flatMap(b => upTo(1, 5).flatMap(c => upTo(1, 5).flatMap(d => [[0, 0], [d, c]].map(e => [[a, 0], [0, b], [c, d], e])))))
  .filter(s => s.every((p, i) => s.slice(i + 1).every(q => Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1])) > 1)));
const steps = (n, to) => `${n} ${n === 1 ? "step" : "steps"} ${to}`;

export default {
  lesson: "E03",
  title: "Treasure on the Grid",
  grades: [5, 5],
  goals: [
    "Find a place from two numbers, first right and then up.",
    "Name the origin, the x-axis and the y-axis.",
    "Show what happens when somebody swaps the two numbers.",
    "Turn two rules into points, and say what the points have in common.",
  ],
  questions: [
    {
      id: "which-walk", goal: 1, std: ["5.G.A.1", "§111.7(b)(8)(B)"], level: 1, points: 1, minutes: 1, family: "walk",
      make(r) {
        const [x, y] = two(r, 2, 10), right = `${x} right, ${y} up`;
        const wrongs = [
          [`${y} right, ${x} up`, "The numbers are swapped. The first number goes right."],
          [`${x} up, ${y} right`, "Here the first number goes up. It has to go right."],
          [`${x - 1} right, ${y - 1} up`, "The corner was counted as 1. It is 0, and the first step ends at 1."],
        ];
        return {
          ask: `A treasure is at ${at(x, y)}. You start in the corner, at (0, 0). How do you walk?`,
          ...r.options(right, wrongs),
          why: `The first number goes right, the second goes up. So ${at(x, y)} is ${x} right and ${y} up.`,
          again: pass(right, wrongs, s => walk(s) === at(x, y)),
        };
      },
    },
    {
      id: "read-point", goal: 1, std: ["5.G.A.1", "6.MG.3"], level: 1, points: 1, minutes: 1, family: "walk",
      make(r) {
        const [x, y] = two(r, 2, 9), figure = plane({ ...GRID, points: [[x, y, "P"]], alt: `A grid from 0 to 10. Point P is ${steps(x, "right")} from the corner and ${steps(y, "up")}.` });
        return {
          ask: "Where is point P?",
          figure,
          ...r.options(at(x, y), [
            [at(y, x), "The numbers are swapped. The first number says how far right."],
            [at(x + 1, y + 1), "The corner was counted as 1. It is 0."],
            [at(x - 1, y), "The second number is correct. The first one is one step off."],
            [at(x, y - 1), "The first number is correct. The second one is one step off."],
          ]),
          why: `From the corner it is ${steps(x, "right")} and ${steps(y, "up")}.`,
          again: seen(figure).map(p => at(...p)).join(" / "),
        };
      },
    },
    {
      id: "plot-two", goal: 1, std: ["MA.5.GR.4.1", "5.G.A.1"], level: 2, points: 2, minutes: 2, family: "walk",
      make(r) {
        // B lies on an axis, so that a 0 matters.
        const A = two(r, 1, 9), k = r.int(2, 9), B = r.chance() ? [0, k] : [k, 0], drawn = plane({ ...GRID, points: [[...A, "A"], [...B, "B"]] });
        return {
          ask: `Mark two points on the grid and write their letters beside them. A is at ${at(...A)}, and B is at ${at(...B)}.`,
          draw: plane({ ...GRID, alt: "An empty grid from 0 to 10." }),
          drawn,
          set: { points: [{ name: "A", at: A }, { name: "B", at: B }], snap: 1 },
          score: [[1, "A is in its place. A swapped pair earns nothing."], [1, "B is in its place."]],
          why: `A is ${A[0]} right and ${A[1]} up. B is ${B[0]} right and ${B[1]} up, so it lies on the ${B[0] ? "x" : "y"}-axis.`,
          again: Object.fromEntries(seen(drawn).map((p, i) => ["AB"[i], p])),
        };
      },
    },
    {
      id: "which-letter", goal: 2, std: ["MA.5.GR.4.1", "5.G.A.1"], level: 1, points: 1, minutes: 1, family: "names",
      make(r) {
        const what = r.pick(["origin", "x-axis", "y-axis"]), NAMES = ["K", "L", "M", "N"];
        // The origin lies on both axes. So it is in the picture only when the question asks for it.
        const spots = r.shuffle(r.pick(APART.filter(s => (at(...s[3]) === at(0, 0)) === (what === "origin"))));
        const lies = ([x, y]) => x + y === 0 ? "origin" : y === 0 ? "x-axis" : x === 0 ? "y-axis" : "";
        const figure = plane({ x: [0, 6], y: [0, 6], step: 1, size: 220, points: spots.map((p, i) => [...p, NAMES[i]]), alt: `A grid from 0 to 6 with four points. ${spots.map(([x, y], i) => `${NAMES[i]} is ${x} right and ${y} up from the corner.`).join(" ")}` });
        return {
          ask: what === "origin" ? "Which point is the origin?" : `Which point lies on the ${what}?`,
          figure,
          choices: NAMES, right: spots.findIndex(p => lies(p) === what), keepOrder: true,
          slips: spots.map(p => lies(p) === what ? null : lies(p) ? `This point lies on the ${lies(p)}, the line that goes ${lies(p) === "x-axis" ? "right" : "up"}.` : "This point lies inside the map and on neither axis."),
          why: { origin: "The origin is the corner where you start, at (0, 0).", "x-axis": "The x-axis is the line that goes right from the origin.", "y-axis": "The y-axis is the line that goes up from the origin." }[what],
          again: seen(figure).flatMap(([x, y], i) => ({ origin: !x && !y, "x-axis": !y, "y-axis": !x })[what] ? [NAMES[i]] : []).join(" / "),
        };
      },
    },
    {
      id: "write-the-names", goal: 2, std: ["MA.5.GR.4.1", "§111.7(b)(8)(A)"], level: 2, points: 2, minutes: 2, family: "names",
      make(r) {
        const [a, b] = two(r, 1, 10), rows = r.shuffle([["origin", 0, 0], ["x-axis", a, 0], ["y-axis", 0, b]]);
        return {
          ask: "Where is each point? Write origin, x-axis or y-axis beside it. You need each name once.",
          table: [["Point", "Name"], ...rows.map(([, x, y]) => [at(x, y), null])],
          blanks: rows.map(([n]) => ({ answer: n, accept: [n, n.replace("-", " ")].flatMap(s => [s, "the " + s, "on the " + s, "at the " + s]).concat(n[0]) })),
          score: [[1, "The origin is correct."], [1, "The x-axis and the y-axis are correct."]],
          why: `(0, 0) is the corner where you start. ${at(a, 0)} is ${a} right and 0 up, so you stay on the x-axis. ${at(0, b)} is 0 right and ${b} up, so you stay on the y-axis.`,
          again: rows.map(([, x, y]) => walk(`${x} right, then ${y} up`) === at(0, 0) ? "origin" : walk(`${y} up`) === at(0, 0) ? "x-axis" : "y-axis"),
        };
      },
    },
    {
      id: "which-stays", goal: 3, std: ["5.G.A.1", "MP7"], level: 1, points: 1, minutes: 1, family: "swap",
      make(r) {
        const k = r.int(1, 10), z = r.int(1, 10), o = r.chance() ? [z, 0] : [0, z], [a, b] = two(r, 1, 10), [c, d] = two(r, 1, 10);
        const wrongs = [o, [a, b], [c, d], [k, k > 5 ? k - 1 : k + 1]].map(([x, y]) => [at(x, y), `Swapped, this is ${at(y, x)}, and that is another place.`]);
        return {
          ask: "You swap the two numbers of each point. Which point stays at the same place?",
          ...r.options(at(k, k), wrongs),
          why: `Both numbers of ${at(k, k)} are ${k}. Swapped, it is still ${at(k, k)}.`,
          again: pass(at(k, k), wrongs, s => { const [x, y] = of(s); return walk(`${x} right, ${y} up`) === walk(`${y} right, ${x} up`); }),
        };
      },
    },
    {
      id: "way-back", goal: 3, std: ["5.G.A.1", "§111.7(b)(8)(B)"], level: 2, points: 2, minutes: 2, family: "swap",
      make(r) {
        const [x, y] = two(r, 1, 10), d = Math.abs(x - y), way = ([h, v]) => `${d} ${h}, then ${d} ${v}`, to = x < y ? ["left", "up"] : ["right", "down"];
        const wrongs = [["left", "up"], ["right", "down"], ["right", "up"], ["left", "down"]].filter(w => w.join() !== to.join())
          .map(([h, v]) => [way([h, v]), h === to[0] ? `The way ${h} is correct. But from ${at(y, x)} the treasure is farther ${to[1]}.` : v === to[1] ? `The way ${v} is correct. But from ${at(y, x)} the treasure is farther ${to[0]}.` : `This is the way from the treasure to you. You stand at ${at(y, x)}.`]);
        return {
          ask: `A treasure is at ${at(x, y)}. You swap the two numbers, walk there and dig. Nothing! How do you get to the treasure from this place?`,
          ...r.options(way(to), wrongs),
          why: `Swapped, you stand at ${at(y, x)}. To ${at(x, y)} it is ${steps(d, to[0])} and ${steps(d, to[1])}.`,
          again: pass(way(to), wrongs, s => walk(s, [y, x]) === at(x, y)),
        };
      },
    },
    {
      id: "who-finds-it", goal: 3, std: ["§111.7(b)(8)(B)", "5.G.A.1"], level: 3, points: 2, minutes: 2, family: "say why",
      make(r) {
        const [x, y] = two(r, 1, 10), good = `${y} up, then ${x} right`, bad = `${x} up, then ${y} right`, one = r.chance(), [hit, miss] = one ? ["first", "second"] : ["second", "first"];
        return {
          ask: `Two friends read the clue ${at(x, y)}. The first one goes ${one ? good : bad}. The second one goes ${one ? bad : good}. Who finds the treasure? Say why.`,
          words: `The ${hit} friend. ${x} is the first number, so it goes right, and ${y} goes up. It is fine to walk up first. The ${miss} friend ends at ${at(y, x)}.`,
          score: [[1, `Names the ${hit} friend.`], [1, `Says that the first number goes right, or that the ${miss} friend ends at ${at(y, x)}.`]], lines: 3,
          why: "The first number always goes right. It makes no difference which way you walk first.",
          again: [[walk(good), at(x, y)], [walk(bad), at(y, x)]],
        };
      },
    },
    {
      id: "why-a-rule", goal: 3, std: ["5.G.A.1", "MP7"], level: 3, points: 2, minutes: 2, family: "say why",
      make(r) {
        const [a, b] = two(r, 1, 10), k = r.pick(upTo(1, 10).filter(v => v !== a && v !== b));
        return {
          ask: `Somebody says "${a} and ${b}", and two friends can end up at different places. With "${k} and ${k}" they always meet. Why?`,
          words: `With ${a} and ${b}, one friend can go ${a} right and ${b} up, and the other one ${b} right and ${a} up. These are two places. With ${k} and ${k} both ways end at ${at(k, k)}.`,
          score: [[1, `Names the two places ${at(a, b)} and ${at(b, a)}, or says that the order makes the place.`], [1, `Says that ${k} and ${k} is the same in both orders.`]], lines: 3,
          why: "Two different numbers name two places, one for each order. A rule says which number goes right.",
          again: [[walk(`${a} right, ${b} up`) === walk(`${b} right, ${a} up`), false], [walk(`${k} right, ${k} up`), at(k, k)]],
        };
      },
    },
    {
      id: "follow-the-clue", goal: 4, std: ["§111.7(b)(4)(C)", "5.G.A.2"], level: 1, points: 1, minutes: 1, family: "clue",
      make(r) {
        const times = r.chance(), [x, k] = r.pick(upTo(2, 7).flatMap(x => upTo(2, 5).map(k => [x, k])).filter(([x, k]) => x !== k && (times ? x * k : x + k) <= 10)), y = times ? x * k : x + k;
        const wrongs = [
          [at(y, x), "The numbers are swapped. x goes right, so it comes first."],
          [at(x, k), `${k} is ${times ? "how many times" : "how many more"}. y is ${times ? `${k} times ${x}` : `${x} plus ${k}`}.`],
          [at(k, x), `x is ${x}, so the first number is ${x}.`],
          [at(x, times ? x + k : x * k), times ? "Here the numbers were added. The clue says times." : "Here the numbers were multiplied. The clue says more, so add."],
        ];
        return {
          ask: `The clue says: x is ${x}. y is ${k} ${times ? "times" : "more than"} x. Where is the treasure?`,
          ...r.options(at(x, y), wrongs),
          why: `x is ${x}. y is ${times ? `${k} times ${x}` : `${x} plus ${k}`}, and that is ${y}.`,
          again: pass(at(x, y), wrongs, s => { const [v, w] = of(s); let n = times ? 0 : v; for (let i = 0; i < k; i++) n += times ? v : 1; return v === x && w === n; }),
        };
      },
    },
    {
      id: "points-that-fit", goal: 4, std: ["§111.7(b)(8)(C)", "MP7"], level: 2, points: 2, minutes: 2, family: "clue",
      make(r) {
        const k = r.int(2, 5), low = r.sample(upTo(0, 10 - k), 4), n = r.pick([2, 3]), xMore = r.chance(), [big, small] = xMore ? ["x", "y"] : ["y", "x"];
        const point = (s, b) => xMore ? at(b, s) : at(s, b);
        const all = [
          ...low.slice(0, n).map(s => [point(s, s + k), null]),
          [point(low[n] + k, low[n]), `Here ${small} is ${k} more than ${big}. The clue says it the other way around.`],
          [point(k, k), "Here x and y are the same."],
          ...(n === 2 ? [[point(low[3], low[3] + k + 1), `Here ${big} is ${k + 1} more than ${small}.`]] : []),
        ];
        return {
          ask: `The clue says: ${big} is ${k} more than ${small}. Which points fit? Choose all of them.`,
          choices: all.map(a => a[0]), rights: low.slice(0, n).map((_, i) => i), slips: all.map(a => a[1]),
          why: `Read each pair into the clue. ${low.slice(0, n).map(s => `${s + k} is ${k} more than ${s}`).join(". ")}.`,
          again: all.map(a => a[0]).filter(s => { const [x, y] = of(s); return (xMore ? x - y : y - x) === k; }),
        };
      },
    },
    {
      id: "two-lists", goal: 4, std: ["5.OA.B.3", "5.PFA.1"], level: 2, points: 2, minutes: 2, family: "lists",
      make(r) {
        const a = r.int(1, 5), b = r.pick(upTo(2, 9).filter(v => v !== a)), s = r.int(0, 5), list = (from, by) => { const l = [from]; while (l.length < 5) l.push(l.at(-1) + by); return l; };
        const row = (name, from, by) => [name, String(from), String(from + by), null, null, null];
        return {
          ask: `x starts at 0 and grows by ${a}. y starts at ${s} and grows by ${b}. Fill in both lists.`,
          table: [["List", "1st", "2nd", "3rd", "4th", "5th"], row("x", 0, a), row("y", s, b)],
          blanks: [2 * a, 3 * a, 4 * a, s + 2 * b, s + 3 * b, s + 4 * b].map(answer => ({ answer })),
          score: [[1, "The list of x is correct."], [1, "The list of y is correct."]],
          why: `Add ${a} each time for x, and ${b} each time for y. The last pair is ${at(4 * a, s + 4 * b)}.`,
          again: [...list(0, a).slice(2), ...list(s, b).slice(2)],
        };
      },
    },
    {
      id: "x-to-y", goal: 4, std: ["5.OA.B.3", "§111.7(b)(8)(C)"], level: 2, points: 2, minutes: 2, family: "lists",
      make(r) {
        const times = r.chance(), k = r.int(2, times ? 6 : 9), from = times ? r.int(0, 2) : r.int(1, 6), X = upTo(from, from + 3), Y = X.map(v => times ? k * v : v + k);
        const does = s => { const n = of(s)[0]; return X.every((v, i) => (s.startsWith("Add") ? v + n : v * n) === Y[i]); };
        const test = s => { const n = of(s)[0], add = s.startsWith("Add"); return [s, `Try it on the last pair. ${X[3]} ${add ? "plus" : "times"} ${n} is ${add ? X[3] + n : X[3] * n}, and y is ${Y[3]}.`]; };
        const right = times ? `Multiply by ${k}` : `Add ${k}`;
        const wrongs = times ? [
          [`Add ${k}`, "This is how the list of y grows. Look at x and y of one pair."],
          test(`Add ${Y[1] - X[1]}`), test(`Multiply by ${k + 1}`),
          ["Add 1", "This is how the list of x grows. Look at x and y of one pair."],
        ] : [
          ["Add 1", "This is how each list grows. Look at x and y of one pair."],
          test(`Multiply by ${k}`), test(`Add ${k - 1}`), test(`Add ${k + 1}`),
        ];
        return {
          ask: "Look at one pair after the other. What do you do to x to get y?",
          given: [["List", "1st", "2nd", "3rd", "4th"], ["x", ...X.map(String)], ["y", ...Y.map(String)]],
          ...r.options(right, wrongs.filter(w => !does(w[0]))),
          why: `${X.map((v, i) => `${v} ${times ? "times" : "plus"} ${k} is ${Y[i]}`).join(". ")}.`,
          again: pass(right, wrongs, does),
        };
      },
    },
    {
      id: "does-it-belong", goal: 4, std: ["5.OA.B.3", "MP7"], level: 3, points: 3, minutes: 3, family: "say why",
      make(r) {
        const k = r.int(2, 6), n = r.int(5, 9), yes = r.chance(), m = yes ? k * n : k * (n - 1);
        let y = 0; for (let i = 0; i < n; i++) y += k;
        return {
          ask: `The points ${at(1, k)}, ${at(2, 2 * k)} and ${at(3, 3 * k)} follow one rule. What is the rule? Does ${at(n, m)} follow it too? Say how you know.`,
          words: `The rule is: y is ${k} times x. ${yes ? "Yes" : "No"}, because ${k} times ${n} is ${k * n}.${yes ? "" : ` The point has to be ${at(n, k * n)}.`}`,
          score: [[1, `Gives the rule: y is ${k} times x.`], [1, yes ? "Says yes." : "Says no."], [1, `Shows that ${k} times ${n} is ${k * n}, or goes on point by point to ${at(n, k * n)}.`]], lines: 3,
          why: `Going on by one point, x grows by 1 and y grows by ${k}. So y stays ${k} times x.`,
          again: [[y, k * n], [m === y, yes]],
        };
      },
    },
  ],
};
