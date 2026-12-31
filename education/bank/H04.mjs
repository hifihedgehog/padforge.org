// The questions of H04, The Family Tree.
//
// `again` is the answer worked out a second time, by another way than the one that made the answer. The trees here are made by
// chance: their pads are called A, B, C and so on, and the trunk starts with none of the traits.
import { figure, Pen } from "./B-figures.mjs";

const TRAITS = ["cross", "shoulder buttons", "thumb stick", "motor"], TELL = "Trait 1 is a cross, 2 shoulder buttons, 3 a thumb stick, 4 a motor.";
const many = n => ["no", "one", "two", "three", "four", "five", "six", "seven", "eight"][n], and = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l.at(-1), minus = "\u2212", cap = s => s[0].toUpperCase() + s.slice(1);

/* ---- trees: a letter, or a pair of trees. A place is a word of 0 and 1, the way from the trunk to a branch. ---- */
const leaves = t => typeof t === "string" ? [t] : [...leaves(t[0]), ...leaves(t[1])], places = (t, w = "") => typeof t === "string" ? [w] : [w, ...places(t[0], w + 0), ...places(t[1], w + 1)], at = (t, w) => [...w].reduce((q, c) => q[+c], t), way = (t, x) => places(t).find(w => at(t, w) === x);
const FOUR = [["A", ["B", ["C", "D"]]], [["A", "B"], ["C", "D"]], ["A", [["B", "C"], "D"]]], FIVE = [["A", ["B", ["C", ["D", "E"]]]], [["A", "B"], ["C", ["D", "E"]]], ["A", [["B", "C"], ["D", "E"]]]];

/* A tree with marks: every trait is gained once, and some are lost again behind that place. Marks that a shorter story could
   replace are thrown away, so a tree never shows more changes than it needs. Some shapes have no room for two losses and get one. */
function grown(r, tree, traits, losses, tries = 0) {
    const marks = {}, all = places(tree), add = (w, k, up) => (marks[w] ??= []).push([k, up]);
    const spots = r.shuffle(all.filter(w => w !== "")).slice(0, traits - 1), from = ["", ...spots];
    for (let k = 1; k <= traits; k++) add(from[k - 1], k, true);
    const can = []; for (let k = 1; k <= traits; k++) for (const w of all) if (w.length > from[k - 1].length && w.startsWith(from[k - 1])) can.push([w, k]);
    const lost = []; for (const [w, k] of r.shuffle(can)) if (lost.length < losses && !lost.some(l => l[1] === k) && !(marks[w]?.length > 1)) { add(w, k, false); lost.push([w, k]); }
    const has = w => { const s = new Set(); for (let i = 0; i <= w.length; i++) for (const [k, up] of marks[w.slice(0, i)] ?? []) up ? s.add(k) : s.delete(k); return [...s].sort(); };
    const spare = Array.from({ length: traits }, (_, i) => i + 1).some(k => fitch(tree, leaves(tree).filter(p => has(way(tree, p)).includes(k))) !== Object.values(marks).flat().filter(m => m[0] === k).length);
    return spare || lost.length !== losses ? grown(r, tree, traits, losses - (tries > 40 ? 1 : 0), tries > 40 ? 0 : tries + 1) : { tree, marks, has, lost, n: Object.values(marks).flat().length };
}
/* The same row, read from the pad back to the trunk: the mark nearest to the pad decides. */
const back = (g, w) => [1, 2, 3, 4].filter(k => { for (let i = w.length; i >= 0; i--) { const m = (g.marks[w.slice(0, i)] ?? []).find(q => q[0] === k); if (m) return m[1]; } return false; });

/* The least number of changes for one trait. Fitch: sets that meet cost nothing. Again: try both states at every branch point. */
function fitch(t, yes) { let n = 0; const go = q => { if (typeof q === "string") return new Set([yes.includes(q) ? 1 : 0]); const a = go(q[0]), b = go(q[1]), c = [...a].filter(v => b.has(v)); if (c.length) return new Set(c); n++; return new Set([...a, ...b]); }; if (!go(t).has(0)) n++; return n; }
function trial(t, yes) { const inner = places(t).filter(w => typeof at(t, w) !== "string"); let best = 99; for (let m = 0; m < 1 << inner.length; m++) { const s = w => typeof at(t, w) === "string" ? +yes.includes(at(t, w)) : m >> inner.indexOf(w) & 1; best = Math.min(best, places(t).reduce((n, w) => n + (s(w) !== (w === "" ? 0 : s(w.slice(0, -1)))), 0)); } return best; }

/* Why a pad, or a branch point, doesn't have trait k. */
const missing = (g, w, k, who) => { const gain = Object.keys(g.marks).find(p => g.marks[p].some(m => m[0] === k && m[1])); return !w.startsWith(gain) ? gain.startsWith(w) ? `Trait ${k} was gained behind ${who}.` : `Trait ${k} was gained on another branch.` : `Trait ${k} was gained and then lost on the way to ${who}, at ${minus}${k}.`; };

const told = g => Object.entries(g.marks).flatMap(([w, l]) => l.map(([k, up]) => `trait ${k} is ${up ? "gained" : "lost"} on the branch to ${and(leaves(at(g.tree, w)))}`));
function drawing(tree, { marks = {}, yes = null, points = {}, alt }) {
    const pads = leaves(tree), row = 29, side = yes ? 124 : 92, W = 470 + side - 92;
    return figure(alt, () => {
        const f = new Pen(W, pads.length * row + 14), y = w => { const t = at(tree, w); return typeof t === "string" ? 12 + row * (pads.indexOf(t) + .5) : (y(w + 0) + y(w + 1)) / 2; }, slot = 46, stub = 16, end = W - side, dots = [];
        const go = (w, x0, y0) => {
            const v = y(w), l = marks[w] ?? [], x1 = typeof at(tree, w) === "string" ? end : x0 + stub + slot * Math.max(1, l.length); if (v !== y0) f.line([[x0, y0], [x0, v]]); f.line([[x0, v], [x1, v]]);
            l.forEach(([k, up], i) => { const x = x0 + stub * .7 + slot * (i + .5); dots.push(() => { f.dot(x, v, 12, up ? "fill" : "cold"); if (!up) f.dot(x, v, 9.6, "ground"); f.text(x, v, (up ? "+" : minus) + k, { bold: true, size: 13.5, c: up ? "onfill" : "cold" }); }); });
            if (typeof at(tree, w) === "string") f.text(end + 12, v, `Pad ${at(tree, w)}${yes ? yes.includes(at(tree, w)) ? ": yes" : ": no" : ""}`, { anchor: "start", bold: !!yes?.includes(at(tree, w)) }); else { go(w + 0, x1, v); go(w + 1, x1, v); if (points[w]) { f.dot(x1, v, 11, "ink"); f.text(x1, v, points[w], { c: "ground", bold: true, size: 15 }); } }
        };
        go("", 14, y("")); for (const d of dots) d(); return f;
    });
}
function twoTrees(t, u, tell, alt) {
    return figure(alt, () => { const f = new Pen(600, 146); [t, u].forEach((tree, i) => { const x = 304 * i, pads = leaves(tree), y = w => { const q = at(tree, w); return typeof q === "string" ? 42 + 29 * pads.indexOf(q) : (y(w + 0) + y(w + 1)) / 2; }, go = (w, x0, y0) => { const v = y(w), end = typeof at(tree, w) === "string", x1 = end ? x + 172 : x0 + 36; if (v !== y0) f.line([[x0, y0], [x0, v]]); f.line([[x0, v], [x1, v]]); if (end) f.text(x1 + 10, v, `Pad ${at(tree, w)}: ${tell[at(tree, w)]}`, { anchor: "start" }); else { go(w + 0, x1, v); go(w + 1, x1, v); } }; f.text(x + 12, 12, `Tree ${i + 1}`, { anchor: "start", bold: true }); go("", x + 14, y("")); }); return f; });
}
const marked = (g, points) => drawing(g.tree, { marks: g.marks, points, alt: `A tree of pads ${and(leaves(g.tree))}. From the trunk on, ${told(g).join(", ")}.${points ? ` The branch point of ${and(leaves(at(g.tree, Object.keys(points)[0])))} is called X.` : ""}` });

/* Five of the twelve controllers with their rows for the traits 4, 5, 7 and 9. numbers.py of the lesson compares them with the museum's table. */
export const REAL = [["NES", "Nintendo", 1985, "0000"], ["Genesis", "Sega", 1988, "0000"], ["Super NES", "Nintendo", 1990, "0000"], ["PlayStation", "Sony", 1994, "0000"], ["Nintendo 64", "Nintendo", 1996, "1000"], ["DualShock", "Sony", 1997, "1110"], ["Dreamcast", "Sega", 1998, "1001"], ["GameCube", "Nintendo", 2001, "1111"], ["Xbox", "Microsoft", 2001, "1111"], ["Xbox 360", "Microsoft", 2005, "1111"], ["DualShock 4", "Sony", 2013, "1111"]];
const SHOWN = ["a thumb stick that measures", "a second stick", "a motor", "triggers that measure"];

export default {
  lesson: "H04",
  title: "The Family Tree",
  grades: [7, 10],
  goals: [
    "Describe a controller by traits that it has or doesn't have.",
    "Count on a family tree how often traits were gained and lost.",
    "Compare trees by their changes and explain why the one with the fewest is the best guess.",
    "Explain with years and makers where a family tree of designs differs from one of living things.",
  ],
  questions: [
    {
      id: "row", goal: 1, std: ["MS-LS4-2", "§113.19(c)(19)(A)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const all = Array.from({ length: 14 }, (_, i) => i + 1), v = r.pick(all), row = n => [8, 4, 2, 1].map(b => n & b ? 1 : 0).join(", ");
        const parts = ["a cross", "shoulder buttons", "a thumb stick", "a motor"], yes = parts.filter((_, i) => v & 8 >> i), no = parts.filter((_, i) => !(v & 8 >> i)), ask = `A pad has ${and(yes)}, but ${and(no.map(q => "no " + q.replace(/^a /, "")))}. Which row is it? Order: cross, shoulder buttons, thumb stick, motor. 1 is yes.`;
        const wrong = [[15 - v, "The 1 and the 0 are the wrong way around."], [v ^ 1, "The motor is wrong."], [v ^ 4, "The shoulder buttons are wrong."], [v ^ 2, "The thumb stick is wrong."]].filter(([n]) => n !== v).slice(0, 3), list = r.shuffle([[v, ""], ...wrong]);
        return { ask, choices: list.map(q => row(q[0])), right: list.findIndex(q => q[0] === v), slips: list.map(q => q[1]), why: "Each trait gets a 1 if the pad has it and a 0 if it doesn't.", again: ["cross", "shoulder", "thumb", "motor"].map(w => ask.includes("no " + w) ? 0 : 1).join(", "), few: "Four traits make fourteen rows that are neither all yes nor all no." };
      },
    },
    {
      id: "count-marks", goal: 2, std: ["MS-LS4-2", "D2.His.2.6-8"], level: 1, points: 1, minutes: 1, family: "marks",
      make(r) {
        const g = grown(r, r.pick(FOUR), 4, r.int(0, 2)), up = Object.values(g.marks).flat().filter(m => m[1]).length;
        return { ask: "Each dot on this tree is a trait that was gained or lost. How many changes does it need?", figure: marked(g), number: g.n, slips: [[up, "The traits that were lost count too."], [4, "Pads or traits were counted, and not the changes."]].filter(s => s[0] !== g.n), why: "A trait gained is one change, and a trait lost is one change.", work: [`${up} gained + ${g.lost.length} lost = ${g.n}`], again: up + g.lost.length };
      },
    },
    {
      id: "who-lost", goal: 2, std: ["MS-LS4-2", "D2.His.2.6-8"], level: 2, points: 1, minutes: 1,
      make(r) {
        let g, k, who; do { g = grown(r, r.pick(FOUR), 4, 1); [, k] = g.lost[0] ?? [, 0]; who = g.lost.length ? leaves(at(g.tree, g.lost[0][0])) : []; } while (who.length !== 1);
        const pads = leaves(g.tree), gain = Object.keys(g.marks).find(w => g.marks[w].some(m => m[0] === k && m[1]));
        return { ask: `${TELL} Which pad lost a trait that its ancestors had?`, figure: marked(g), choices: pads.map(p => "Pad " + p), right: pads.indexOf(who[0]), keepOrder: true, slips: pads.map(p => p === who[0] ? "" : g.has(way(g.tree, p)).includes(k) ? `Pad ${p} still has trait ${k}.` : `Pad ${p} never had trait ${k}. It hangs in front of the place where the trait was gained.`), why: `Trait ${k} was gained on the branch to ${and(leaves(at(g.tree, gain)))}. The mark ${minus}${k} stands on the branch to pad ${who[0]}.`, again: "Pad " + pads.find(p => { const w = way(g.tree, p); return w.startsWith(gain) && !back(g, w).includes(k); }) };
      },
    },
    {
      id: "pad-row", goal: 2, std: ["MS-LS4-2"], level: 2, points: 2, minutes: 2, family: "walk",
      make(r) {
        let g, p, h; do { g = grown(r, r.pick(FOUR), 4, r.int(1, 2)); p = r.pick(leaves(g.tree)); h = g.has(way(g.tree, p)); } while (h.length < 2 || h.length > 3);
        const w = way(g.tree, p), ways = k => missing(g, w, k, `pad ${p}`), more = r.shuffle([1, 2, 3, 4].filter(k => !h.includes(k))).sort((a, b) => /lost/.test(ways(b)) - /lost/.test(ways(a))), less = r.pick(h), wrong = [[h.filter(k => k !== less), `Trait ${less} was gained on the way to pad ${p}.`], ...more.map(k => [[...h, k].sort(), ways(k)])];
        if (wrong.length < 3) wrong.push([[...h.filter(k => k !== less), more[0]].sort(), `Trait ${less} is missing, and pad ${p} doesn't have trait ${more[0]}.`]); const l = r.shuffle([[h, ""], ...wrong.slice(0, 3)]);
        return { ask: `A plus is a trait gained, a minus a trait lost. The trunk starts with none of them. Which traits does pad ${p} have?`, figure: marked(g), choices: l.map(q => and(q[0])), right: l.findIndex(q => q[0] === h), slips: l.map(q => q[1]), why: `Walk from the trunk to pad ${p}. A plus adds a trait, a minus takes it away.`, again: and(back(g, w)) };
      },
    },
    {
      id: "ancestor", goal: 2, std: ["MS-LS4-2"], level: 2, points: 2, minutes: 2, family: "walk",
      make(r) {
        let g, x, h; do { g = grown(r, r.pick(FOUR), 4, r.int(0, 1)); x = r.pick(places(g.tree).filter(w => w !== "" && typeof at(g.tree, w) !== "string")); h = g.has(x); } while (h.length < 2 || h.length > 3);
        const below = and(leaves(at(g.tree, x)));
        return { ask: `${TELL} The trunk starts with none of them. Point X is the common ancestor of pads ${below}. Which traits did it have?`, figure: marked(g, { [x]: "X" }), choices: TRAITS.map(cap), rights: h.map(k => k - 1), keepOrder: true, slips: [1, 2, 3, 4].map(k => h.includes(k) ? "" : missing(g, x, k, "X")), why: "Only the marks between the trunk and X count. What comes behind X came later.", again: back(g, x).map(k => cap(TRAITS[k - 1])) };
      },
    },
    {
      id: "least", goal: 2, std: ["MS-LS4-2"], level: 3, points: 2, minutes: 2,
      make(r) {
        const t = r.pick(FIVE), pads = leaves(t), yes = pads.filter(() => r.int(0, 1)), n = yes.length > 1 && yes.length < 5 ? fitch(t, yes) : 0; if (!n) return this.make(r);
        return { ask: "Yes and no say which pads have a motor. The trunk starts without one. What is the smallest number of times that the motor was gained or lost?", figure: drawing(t, { yes, alt: `A tree of pads ${and(pads)}. Side by side hang ${places(t).filter(w => Array.isArray(at(t, w)) && at(t, w).every(q => typeof q === "string")).map(w => and(at(t, w))).join(", and ")}. A motor have ${and(yes)}.` }), number: n, slips: [[yes.length, "Every pad with a motor was counted. Pads that hang together can share one gain."]].filter(s => s[0] !== n), why: n === 1 ? "One gain is enough, because all pads with a motor hang behind the same branch point." : `Try it with ${n - 1 === 1 ? "one change" : many(n - 1) + " changes"}: at least one pad always comes out wrong.`, again: trial(t, yes) };
      },
    },
    {
      id: "best-guess", goal: 3, std: ["MP3", "MS-LS4-2"], level: 3, points: 3, minutes: 3,
      make(r) {
        const a = r.int(14, 22), b = a + r.int(3, 11), [x, y] = r.shuffle([["Tree 1", a], ["Tree 2", b]]), good = x[1] < y[1] ? x : y, other = good === x ? y : x;
        return { ask: `Two trees hang the same twelve pads in different ways. ${x[0]} needs ${x[1]} changes, and ${y[0].toLowerCase()} needs ${y[1]}. Which one is the better guess? Give the reason, and say whether it is a proof.`, words: `${good[0]}. It needs ${other[1] - good[1]} fewer changes. Every change needs a reason of its own, so this tree leaves less to explain. It is no proof, because a trait can also be gained twice.`, score: [[1, `Chooses ${good[0].toLowerCase()}, with ${good[1]} changes.`], [1, "Says that fewer changes leave less to explain or less to chance."], [1, "Says that it is a guess and no proof."]], why: "The tree with the fewest changes explains the same table with the least.", again: [[Math.min(a, b), good[1]], [b - a, other[1] - good[1]]], lines: 4 };
      },
    },
    {
      id: "why-twice", goal: 3, std: ["MS-LS4-2"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const [one, two, what, noun] = r.pick([["Birds", "bats", "wings", "wings"], ["Butterflies", "birds", "wings", "wings"], ["Sharks", "dolphins", "a fin on the back", "fins"], ["Bats", "butterflies", "wings", "wings"], ["Dolphins", "sharks", "fins", "fins"], ["Bats", "birds", "wings", "wings"]]);
        const o = [[`Both groups gained ${noun} on their own, so this trait misleads.`, ""], [`One group took its ${noun} from the other.`, "Animals inherit traits from their parents and from nobody else."], ["The tree needs more changes than any other tree.", "It needs very few. The trouble is that it goes by a single trait."], [`${cap(noun)} are too small a part of the body to be a trait.`, "Anything that an animal has or doesn't have can be a trait."]], l = r.shuffle(o);
        return { ask: `${one} and ${two} both have ${what}. A tree by this one trait hangs them side by side, but they are no close relatives. What went wrong?`, choices: l.map(q => q[0]), right: l.indexOf(o[0]), slips: l.map(q => q[1]), why: "The same trait can be gained twice. That is why biologists compare many traits at once.", again: l.map(q => q[0]).find(q => /on their own/.test(q)), few: "Few pairs of animals are known this well." };
      },
    },
    {
      id: "two-trees", goal: 3, std: ["MS-LS4-2", "MP3"], level: 2, points: 2, minutes: 3,
      make(r) {
        const want = r.int(0, 2), sum = (t, rows, f) => [0, 1, 2].reduce((n, k) => n + f(t, "ABCD".split("").filter((_, i) => rows[i][k])), 0), name = (t, m) => typeof t === "string" ? m[t] : t.map(q => name(q, m)), mixed = () => { const l = r.shuffle(["A", "B", "C", "D"]); return name(r.pick(FOUR), { A: l[0], B: l[1], C: l[2], D: l[3] }); }, tidy = t => typeof t === "string" ? t : t.map(tidy).sort((a, b) => leaves(a).length - leaves(b).length || (leaves(a)[0] < leaves(b)[0] ? -1 : 1));
        for (;;) {
          const rows = ["A", "B", "C", "D"].map(() => [0, 1, 2].map(() => r.int(0, 1))), t = tidy(mixed()), u = tidy(mixed()), a = sum(t, rows, fitch), b = sum(u, rows, fitch), on = [0, 1, 2].map(k => rows.filter(q => q[k]).length); if (JSON.stringify(t) === JSON.stringify(u) || on.some(n => n < 1 || n > 3) || on.filter(n => n > 1).length < 2 || (a === b ? 2 : a < b ? 0 : 1) !== want) continue;
          const tell = Object.fromEntries(rows.map((q, i) => ["ABCD"[i], ["S", "T", "M"].filter((_, k) => q[k]).join(" ") || "none"])), o = ["Tree 1", "Tree 2", "Both need the same."], a2 = sum(t, rows, trial), b2 = sum(u, rows, trial), nest = q => typeof q === "string" ? q : `(${q.map(nest).join(" and ")})`;
          return { ask: "S is shoulder buttons, T a thumb stick, M a motor. The trunk starts with none of them. Which tree needs fewer changes?", figure: twoTrees(t, u, tell, `Two trees side by side for the same four pads. Pad ${Object.entries(tell).map(e => e.join(": ")).join(", pad ")}. Tree 1 joins ${nest(t)}. Tree 2 joins ${nest(u)}.`), choices: o, right: want, keepOrder: true, slips: o.map((_, i) => i === want ? "" : "The traits have to be counted one by one, on each tree."), why: `Tree 1 needs ${a} changes, tree 2 needs ${b}. Pads with the same trait should hang together.`, again: o[a2 === b2 ? 2 : a2 < b2 ? 0 : 1] };
        }
      },
    },
    {
      id: "two-makers", goal: 4, std: ["D2.His.2.6-8"], level: 2, points: 2, minutes: 2,
      make(r) {
        for (;;) {
          const k = r.int(0, 3), some = r.sample(REAL, 4).sort((a, b) => a[2] - b[2] || REAL.indexOf(a) - REAL.indexOf(b)), have = some.filter(p => p[3][k] === "1"), pairs = []; for (let i = 0; i < some.length; i++) for (let j = i + 1; j < some.length; j++) pairs.push([some[i], some[j]]);
          const fits = ([a, b]) => a[3][k] === "1" && b[3][k] === "1" && a[1] !== b[1] && b[2] - a[2] <= 2, good = pairs.filter(fits); if (good.length !== 1 || have.length < 3) continue;
          const why = ([a, b]) => a[3][k] !== "1" || b[3][k] !== "1" ? `${a[3][k] !== "1" ? a[0] : b[0]} doesn't have it.` : a[1] === b[1] ? `Both are from ${a[1]}.` : `They are ${b[2] - a[2]} years apart.`, close = pairs.filter(q => !fits(q)).sort((a, b) => (b[0][3][k] + b[1][3][k]).split("1").length - (a[0][3][k] + a[1][3][k]).split("1").length), l = r.shuffle([good[0], ...close.slice(0, 3)]), name = ([a, b]) => `${a[0]} and ${b[0]}`;
          return { ask: `Two makers sold a controller with ${SHOWN[k]} within two years of each other. Which two controllers are these?`, given: [["Controller", "Maker", "Year", cap(SHOWN[k])], ...some.map(p => [p[0], p[1], String(p[2]), p[3][k] === "1" ? "yes" : "no"])], choices: l.map(name), right: l.indexOf(good[0]), slips: l.map(q => fits(q) ? "" : why(q)), why: `Both have it, the makers are ${good[0][0][1]} and ${good[0][1][1]}, and ${good[0][1][2]} ${minus} ${good[0][0][2]} = ${good[0][1][2] - good[0][0][2]}.`, again: name(have.flatMap((a, i) => have.slice(i + 1).map(b => [a, b])).filter(([a, b]) => new Set([a[1], b[1]]).size === 2 && new Set([0, 1, 2]).has(b[2] - a[2]))[0]) };
        }
      },
    },
    {
      id: "what-years-show", goal: 4, std: ["D2.His.10.6-8", "RH.9-10.3"], level: 3, points: 2, minutes: 1.5,
      make(r) {
        const y = r.int(1988, 2012), d = r.int(1, 2), [t] = r.sample(["a second stick", "a motor", "triggers that measure", "a touch surface", "a motion sensor", "shoulder buttons"], 1), o = [[`The second maker sold it ${d === 1 ? "one year" : "two years"} later.`, ""], ["The second maker took it from the first.", "The years don't say who had seen what."], ["The two makers worked on it together.", "The years don't say who worked with whom."], ["The first maker had the better idea.", "A year says nothing about how good an idea is."]], l = r.shuffle(o);
        return { ask: `One maker sold a pad with ${t} in ${y}. Another maker sold one with ${t} in ${y + d}. What do these two years prove?`, choices: l.map(q => q[0]), right: l.indexOf(o[0]), slips: l.map(q => q[1]), why: "Years show the order. To know more, you need a paper or a person who was there.", again: l.map(q => q[0]).find(q => q.includes(["one year", "two years"][y + d - y - 1])) };
      },
    },
    {
      id: "patent", goal: 4, std: ["D2.His.10.6-8"], level: 2, points: 1, minutes: 1,
      make(r) {
        const y = r.int(1990, 2015), n = r.int(2, 4), o = [["Its makers knew the older pads.", ""], ["Its makers had built the older pads.", "A drawing of a pad doesn't say who built it."], ["The older pads were never sold.", "The drawings say nothing about sales."], ["The new pad has the same traits.", "Then it would hardly be a new pad. The drawings show what was there before."]], l = r.shuffle(o);
        return { ask: `A patent of ${y} describes a new pad. Its first ${many(n)} drawings show older pads. What do these drawings prove about the new pad?`, choices: l.map(q => q[0]), right: l.indexOf(o[0]), slips: l.map(q => q[1]), why: "Nobody can draw a pad without knowing it. The drawings say no more than that.", again: l.map(q => q[0]).find(q => /knew/.test(q)) };
      },
    },
    {
      id: "where-it-ends", goal: 4, std: ["STEL-6F", "MS-LS4-2"], level: 3, points: 3, minutes: 3,
      make(r) {
        const [thing, one, idea] = r.pick([["game controllers", "a controller", "a motor"], ["bicycles", "a bicycle", "a gear"], ["phones", "a phone", "a camera"], ["sneakers", "a sneaker", "an air cushion"], ["guitars", "a guitar", "a pickup"], ["headphones", "a pair of headphones", "a microphone"]]);
        return { ask: `You can draw a family tree of animals, and one of ${thing}. Explain one way in which the two trees are different. Use ${idea} as your example.`, words: `An animal gets its traits from its parents. The people who make ${one} can also take up an idea from another maker, or have a new one. So ${idea} can turn up on two branches that are far apart.`, score: [[1, "Says that animals inherit traits from their parents."], [1, "Says that a designer can use an idea from another maker or a new idea."], [1, `Uses ${idea} as an example.`]], why: "Inheriting goes from parent to child. Ideas can jump from branch to branch.", again: [[thing.length > 0 ? 1 : 0, 1]], few: "The question stays the same, and the thing in it changes.", lines: 4 };
      },
    },
  ],
};
