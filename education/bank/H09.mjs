// The questions of H09, Two Dots of Light.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { plane, round, text, triangle } from "./lib.mjs";

const { abs, atan2, cos, hypot, sin, tan, PI } = Math, RAD = PI / 180;
const MATH = "SEP Using Mathematics and Computational Thinking (9-12)";

/** What a camera sees of two lights 20 cm apart on a wall: [[across, up], [across, up]], the left light first.
 *  The player stands d meters away, and x to the right. Turned and twisted to the right, and tilted up, is positive. */
function see({ d = 2.5, turn = 0, tilt = 0, twist = 0, pane = 1728 } = {}) {
  return [-.1, .1].map(light => {
    const c = (a, b, t) => [a * cos(t) - b * sin(t), a * sin(t) + b * cos(t)];
    const [x, z] = c(light, d, turn * RAD), [y, deep] = c(0, z, tilt * RAD), [u, v] = [x * cos(twist * RAD) - y * sin(twist * RAD), x * sin(twist * RAD) + y * cos(twist * RAD)];
    return [round(512 + pane * u / deep), round(384 + pane * v / deep)];
  });
}
const gap = ([a, b]) => hypot(b[0] - a[0], b[1] - a[1]);

// Every move of the player: what the dots do, what somebody says who sees only the picture, and the move for the camera.
const MOVES = [
  ["turns the remote to the left", "Both dots go to the right.", "Turned the remote to the left", { turn: -1 }],
  ["turns the remote to the right", "Both dots go to the left.", "Turned the remote to the right", { turn: 1 }],
  ["aims the remote higher", "Both dots go down.", "Aimed the remote higher", { tilt: 1 }],
  ["aims the remote lower", "Both dots go up.", "Aimed the remote lower", { tilt: -1 }],
  ["twists the remote to the left, like a key", "The left dot rises, and the right one sinks.", "Twisted the remote to the left", { twist: -1 }],
  ["twists the remote to the right, like a key", "The right dot rises, and the left one sinks.", "Twisted the remote to the right", { twist: 1 }],
  ["takes a step toward the TV", "The dots move apart.", "Took a step toward the TV", { d: -1 }],
  ["takes a step back from the TV", "The dots move closer together.", "Took a step back from the TV", { d: 1 }],
];
const other = m => MOVES[MOVES.indexOf(m) ^ 1];
/** Which of the eight moves fits two pictures? It looks at nothing but the places of the dots. */
function guess(was, is) {
  const [l, r] = [0, 1].map(i => [is[i][0] - was[i][0], is[i][1] - was[i][1]]), grown = gap(is) / gap(was), lean = r[1] - l[1];
  if (abs(lean) > 15) return MOVES[lean > 0 ? 5 : 4];
  if (abs(grown - 1) > .08) return MOVES[grown > 1 ? 6 : 7];
  return abs(l[0]) > abs(l[1]) ? MOVES[l[0] > 0 ? 0 : 1] : MOVES[l[1] < 0 ? 2 : 3];
}
/** Four choices: the right move, the one against it, and two others. */
const four = (r, m) => r.shuffle([m, other(m), ...r.sample(MOVES.filter(k => k !== m && k !== other(m)), 2)]);

// The tangent of every fifth degree, as it stands in the list that a question shows.
const LIST = [10, 15, 20, 25, 30, 35, 40, 45].map(a => [a, round(tan(a * RAD), 2)]);
/** Two dots a certain twist apart, so that their quotient is the one in the list. */
function twisted(r, a) {
  let dx, dy;
  do { const g = r.int(110, 320); dx = round(g * cos(a * RAD)); dy = round(g * sin(a * RAD)); } while (round(dy / dx, 2) !== LIST.find(l => l[0] === a)[1] || abs(atan2(dy, dx) / RAD - a) > .4);
  return [dx, dy];
}
/** The distance with one decimal that fits a product best, found by trying. */
const tried = (N, p) => { let best = .1; for (let k = 1; k < 200; k++) if (abs(k / 10 * p - N) < abs(best * p - N)) best = k / 10; return best; };
/** Is N ÷ p far enough from the middle between two steps of 0.1? */
const clear = (N, p) => abs(N / p * 10 - Math.floor(N / p * 10) - .5) > .06;

export default {
  lesson: "H09",
  title: "Two Dots of Light",
  grades: [8, 10],
  goals: [
    "Tell what the bar at the TV does, and which way its two dots move in the remote's camera.",
    "Measure two dots in photos from four distances, and find the number that stays the same.",
    "Use similar triangles to explain that number and to work out a distance.",
    "Find how far a remote is twisted from the places of its two dots.",
  ],
  questions: [
    {
      id: "bar", goal: 1, std: ["HS-PS4-5"], level: 1, points: 1, minutes: 1,
      make(r) {
        const right = r.pick(["It shines with light that our eyes can't see.", "It sends out infrared light at both of its ends."]);
        const wrong = r.sample([
          ["It takes pictures of the remote.", "The camera is in the front end of the remote, and it takes pictures of the bar."],
          ["It measures how far away the player stands.", "The bar measures nothing. The two dots in the remote's picture tell how far away it is."],
          ["It tells the console where the remote points.", "The bar sends no messages. The remote sends what its camera sees."],
          ["It catches the light that the remote sends.", "The light goes the other way, from the bar to the remote."],
        ], 3);
        const choices = [right, ...wrong.map(w => w[0])];
        return {
          ask: r.pick(["A player points a remote at the TV, and a pointer on the screen follows. What does the bar at the TV do?", "What does the dark bar at the TV do while somebody plays with the remote?", "A remote of 2006 needs a bar at the TV to point at the screen. What does the bar do?"]),
          choices, right: 0, slips: [null, ...wrong.map(w => w[1])],
          why: "The bar only shines. The camera at the front end of the remote sees its two lights as two dots.",
          few: "There is one thing to know, asked in three ways.",
          again: choices.find(c => /light/.test(c) && !/catch/.test(c)),
        };
      },
    },
    {
      id: "way", goal: 1, std: ["HS-PS4-5"], level: 1, points: 1, minutes: 1, family: "moves",
      make(r) {
        const m = r.pick(MOVES), all = four(r, m), d = r.nice.step(2, 4, .5), [k, by] = Object.entries(m[3])[0], step = { turn: 6, tilt: 6, twist: 25, d: .8 }[k];
        return {
          ask: `The bar at the TV stays where it is. A player ${m[0]}. What do the two dots do in the picture of the remote's camera?`,
          choices: all.map(a => a[1]), right: all.indexOf(m), keepOrder: true,
          slips: all.map(a => a === m ? null : a === other(m) ? (k === "d" ? "It is the other way around. From farther away the dots lie closer together." : "The bar stays, and the camera moves. So the dots go against the hand.") : `This happens when the player ${a[0]}.`),
          why: k === "d" ? "Twice as far away, there are half as many points between the dots." : "The bar stays where it is. In the picture everything goes against the hand.",
          again: guess(see({ d }), see({ d, [k]: (k === "d" ? d : 0) + by * step }))[1],
        };
      },
    },
    {
      id: "places", goal: 1, std: ["HS-PS4-5", MATH], level: 2, points: 2, minutes: 2, family: "moves",
      make(r) {
        const m = r.pick(MOVES), all = four(r, m), [k, by] = Object.entries(m[3])[0], name = p => `(${p[0]}, ${p[1]})`;
        let was, is;
        do {
          // A twist turns the picture around its middle, so the dots stand near the middle then.
          const near = r.nice.step(1.2, 1.5, .1), far = r.nice.step(3.2, 4.4, .1), side = k === "twist" ? [0, 0] : [r.int(-4, 4), r.int(-3, 3)], from = { d: k === "d" ? (by > 0 ? near : far) : r.nice.step(1.5, 2.5, .5), turn: side[0], tilt: side[1] };
          was = see(from); is = see(k === "d" ? { ...from, d: by > 0 ? far : near } : { ...from, [k]: (from[k] ?? 0) + by * { turn: r.int(5, 8), tilt: r.int(4, 6), twist: r.int(25, 55) }[k] });
        } while ([...was, ...is].some(([x, y]) => x < 40 || x > 960 || y < 40 || y > 760));
        return {
          ask: "The picture shows what the camera in a remote sees. The hollow dots were there before the player moved, and the full dots after it. What did the player do?",
          figure: plane({ x: [0, 1000], y: [0, 800], step: 100, labels: 200, size: 400, xname: "", yname: "", points: [...was.map(([x, y]) => ({ x, y, hollow: true, c: "ink" })), ...is.map(([x, y]) => ({ x, y }))], alt: `A picture 1,000 points wide and 800 high. Before the move the dots are at ${was.map(name).join(" and ")}. After it they are at ${is.map(name).join(" and ")}. The first number counts across, the second up.` }),
          choices: all.map(a => a[2]), right: all.indexOf(m), keepOrder: true,
          slips: all.map(a => a === m ? null : a === other(m) ? (k === "d" ? "From farther away the dots lie closer together, from nearby farther apart." : "The dots go against the hand, because the bar stays where it is.") : `Then the picture would show this: ${a[1][0].toLowerCase()}${a[1].slice(1)}`),
          why: m[1].replace(/\.$/, "") + ` when the player ${m[0]}.`,
          again: guess(was, is)[2],
        };
      },
    },
    {
      id: "candles", goal: 1, std: ["HS-PS4-5"], level: 3, points: 2, minutes: 2,
      make(r) {
        const [claim, verb] = r.pick([["sees the remote", "see"], ["measures where the player stands", "measure"], ["tells the console where the remote points", "tell the console anything"], ["follows the remote", "follow anything"], ["catches a signal from the remote", "catch a signal"], ["feels how the hand moves", "feel anything"]]);
        return {
          ask: `Somebody says: "The bar at the TV ${claim}." But two candles in place of the bar do its job too. What does this show about the bar? Which part does the seeing?`,
          words: `A candle can't ${verb}. It only shines. So the bar only has to shine too. The camera at the front end of the remote does the seeing. It sees two bright dots.`,
          score: [[1, "Says that the bar only shines, as a candle does."], [1, "Says that the camera in the remote does the seeing."]],
          why: "The two lights are all that the remote needs from the bar.",
          few: "The claim has six versions.",
          again: [[round(gap(see({ d: 2 })) / gap(see({ d: 1 })), 2), .5]],
        };
      },
    },
    {
      id: "missing", goal: 2, std: [MATH], level: 2, points: 2, minutes: 2,
      make(r) {
        const [far, of] = r.pick([[[1, 2, 3, 4], 12], [[1, 2, 4, 5], 20], [[1, 2, 3, 5], 30], [[2, 3, 4, 6], 12], [[1, 2, 3, 6], 6]]), N = of * r.int(Math.ceil(300 / of), Math.floor(840 / of)), gone = r.sample([0, 1, 2, 3], 2).sort();
        // The second way: a photo 4,000 points wide shows so much wall from each meter that the product comes out.
        const wall = .2 * 4000 / N;
        return {
          ask: "One phone took a photo of the same two paper dots from each distance. Two numbers got lost. What should they be?",
          table: [["Distance in meters", ...far.map(String)], ["Points between the dots", ...far.map((d, i) => gone.includes(i) ? null : r.n(N / d))]],
          blanks: gone.map(i => ({ answer: N / far[i], within: 1.01 })),
          score: gone.map(i => [1, `${r.n(N / far[i])} points from ${far[i]} m.`]),
          why: `Distance times points stays the same, here ${r.n(N)}.`,
          work: gone.map(i => `${r.n(N)} ÷ ${far[i]} = ${r.n(N / far[i])}`),
          again: gone.map(i => .2 / (wall * far[i]) * 4000),
        };
      },
    },
    {
      id: "zoomed", goal: 2, std: [MATH], level: 2, points: 2, minutes: 2,
      make(r) {
        const far = r.pick([[1, 2, 3, 4], [2, 3, 4, 5], [1, 2, 4, 5], [1.5, 2, 3, 4], [1, 2, 3, 5]]), odd = r.int(0, 3), N = r.int(420, 900), zoom = r.int(121, 128) / 100;
        const p = far.map((d, i) => round(N / d * (1 + r.int(-7, 7) / 1000) * (i === odd ? zoom : 1))), all = far.map((d, i) => round(d * p[i])), rest = all.filter((_, i) => i !== odd);
        const mid = [...all].sort((a, b) => a - b), off = all.map(a => abs(a - (mid[1] + mid[2]) / 2));
        return {
          ask: "One phone took four photos of the same two dots. For one photo somebody used the zoom. From how far away was that photo taken?",
          given: [["Distance in meters", ...far.map(d => text(d, Number.isInteger(d) ? 0 : 1))], ["Points between the dots", ...p.map(v => r.n(v))]],
          choices: far.map(d => `${text(d, Number.isInteger(d) ? 0 : 1)} m`), right: odd, keepOrder: true,
          slips: all.map((a, i) => i === odd ? null : `Distance times points is ${r.n(a)} here, close to two of the others.`),
          why: `Distance times points is ${r.n(all[odd])} for this photo and between ${r.n(Math.min(...rest))} and ${r.n(Math.max(...rest))} for the others. A zoom adds points.`,
          again: `${text(far[off.indexOf(Math.max(...off))], Number.isInteger(far[off.indexOf(Math.max(...off))]) ? 0 : 1)} m`,
        };
      },
    },
    {
      id: "wall", goal: 3, std: ["MA.8.GR.2.4", "G-SRT.B.5", "§111.41(c)(7)(B)", "G.TR.3"], level: 2, points: 2, minutes: 2,
      make(r) {
        const per = r.int(6, 18) / 10, a = r.int(2, 4), b = r.pick([1, 2, 3, 4, 5, 6, 8].filter(k => k !== a)), w = round(per * a, 1), n = round(per * b, 1);
        return {
          ask: `From ${a} meters the photo of a phone shows ${r.n(w, 1)} meters of a wall, from edge to edge. How much of the wall does it show from ${b} ${b === 1 ? "meter" : "meters"}?`,
          number: n, unit: "m",
          slips: [[round(w + b - a, 1), "Adding or subtracting meters does not work. The wall in the photo changes by the same factor as the distance."], [round(w * a / b, 2), "The two distances changed places. From farther away the photo shows more wall."], [round(w * b, 1), `This would be right if the first photo came from 1 meter. It came from ${a}.`]].filter(([v]) => v > 0 && abs(v - n) > .01),
          why: `The two triangles between the camera and the wall are similar. The distance changes by the factor ${b} ÷ ${a}, and so does the width.`,
          work: [`${r.n(w, 1)} ÷ ${a} × ${b} = ${r.n(n, 1)}`],
          again: round(2 * b * tan(atan2(w / 2, a)), 6),
        };
      },
    },
    {
      id: "why-fewer", goal: 3, std: ["8.G.A.5", "G-SRT.B.5", MATH], level: 3, points: 2, minutes: 2,
      make(r) {
        const [k, part, times] = r.pick([[2, "half", "twice"], [3, "a third", "three times"], [4, "a quarter", "four times"]]), a = r.pick(k === 2 ? [1, 1.5, 2, 2.5, 3] : k === 3 ? [1, 1.5, 2] : [1, 1.5]), b = a * k, cm = r.pick([10, 15, 20, 25, 30]), n = v => text(v, Number.isInteger(v) ? 0 : 1);
        return {
          ask: `Two paper dots hang ${cm} cm apart on a wall. A photo from ${n(b)} meters has only ${part} as many points between them as a photo from ${n(a)} ${a === 1 ? "meter" : "meters"}. Why?`,
          words: `The angle of the camera stays the same. So from ${n(b)} meters the photo shows ${times} as much wall. But it has as many points as before. They are spread over ${times} as much wall, so only ${part} as many are left for the ${cm} cm.`,
          score: [[1, `Says that the photo shows ${times} as much wall.`], [1, "Says that the photo still has the same number of points in all."]],
          why: "The camera's triangles are similar, so the wall in the photo grows with the distance.",
          few: "There are ten pairs of distances and five gaps between the dots.",
          again: [[round(2 * b * tan(.6) / (2 * a * tan(.6)), 6), k], [round(cm / (b * k), 9), round(cm / (a * k * k), 9)]],
        };
      },
    },
    {
      id: "how-far", goal: 3, std: ["MA.8.GR.2.4", "G-SRT.B.5", MATH], level: 2, points: 2, minutes: 2,
      make(r) {
        let N, p;
        do { N = r.int(30, 90) * 10; p = round(N / r.nice.step(1.2, 6, .1)); } while (!clear(N, p) || p === N / 10);
        const d = round(N / p, 1);
        return {
          ask: `For a camera, distance in meters times points between two dots is always ${N}. Now it sees ${p} points between the dots. How many meters away are they? Round to one decimal.`,
          number: d, round: 1, unit: "m",
          slips: [[round(p / N, 1), "Here the points were divided by the product. It goes the other way around."], [N - p, "The number is a product. Divide it by the points."], [round(N * p / 1000, 1), "Here the two numbers were multiplied. The product is known already."]].filter(([v], i, l) => v > 0 && l.findIndex(q => q[0] === v) === i),
          why: `Distance times ${p} is ${N}, so the distance is ${N} ÷ ${p}.`,
          work: [`${N} ÷ ${p} = ${text(N / p, 2)}, and that is about ${r.n(d, 1)}.`],
          again: tried(N, p),
        };
      },
    },
    {
      id: "pane", goal: 3, std: ["G-SRT.C.8", "G-SRT.B.5"], level: 3, points: 3, minutes: 3,
      make(r) {
        let A, h, pane, N, p;
        do { A = r.pick([15, 18, 20, 22, 25, 28, 30, 32, 35]); h = r.pick([320, 400, 480, 500, 512, 600, 640, 720, 800, 960, 1000]); pane = h / +text(tan(A * RAD), 3); N = pane * .2; p = round(N / r.nice.step(1.4, 5, .1)); } while (!clear(N, p) || !clear(round(N), p) || p < 40);
        const t = text(tan(A * RAD), 3), d = round(N / p, 1);
        return {
          ask: `Half of a camera's picture is ${r.n(h)} points wide and fills ${A}°. The side across from the angle divided by the side next to it is tan ${A}° = ${t}. Two dots hang 0.20 m apart on a wall. Fill in the table. Round the first two answers to whole numbers and the last one to one decimal.`,
          figure: triangle({ points: [[0, 0], [1, 0], [1, tan(A * RAD)]], sides: ["?", r.n(h), ""], corners: [`${A}°`, "", ""], size: [400, 210], alt: `A right triangle. The side across from the angle of ${A}° is ${r.n(h)} points long. The side next to the angle has a question mark.` }),
          table: [["What is asked", "Number"], ["Points from the camera to its picture (the question mark)", null], ["That number × 0.20", null], [`Meters to the wall with ${p} points between the dots`, null]],
          blanks: [{ answer: round(pane), round: 0, within: pane * .004 + 1 }, { answer: round(N), round: 0, within: N * .004 + 1 }, { answer: d, round: 1, within: .1001 }],
          score: [[1, `${r.n(h)} ÷ ${t} is about ${r.n(round(pane))}.`], [1, `Times 0.20 it is about ${r.n(round(N))}.`], [1, `Divided by ${p} it is about ${r.n(d, 1)}.`]],
          why: "The dots on the picture and the dots on the wall make similar triangles with the camera. So distance times points is the first number times 0.20.",
          again: [h * 1000 / +t.replace("0.", ""), h * 200 / +t.replace("0.", ""), tried(N, p)],
        };
      },
    },
    {
      id: "slanted", goal: 3, std: ["G-SRT.C.8"], level: 3, points: 3, minutes: 3, family: "triangle",
      make(r) {
        let a, b, g, N;
        do { [a, b, g] = r.nice.triple(50); const k = r.int(2, 8); a *= k; b *= k; g *= k; N = r.int(30, 60) * 10; } while (b > a || g < 70 || g > 260 || !clear(N, g) || N / g < 1.4);
        const x = r.int(20, 60) * 10, y = r.int(10, 40) * 10;
        return {
          ask: `A twisted camera sees two dots at (${x}, ${y}) and (${x + a}, ${y + b}). The numbers count across and up. For this camera, distance in meters times points between the dots is ${N}. Fill in the table. Round the last number to one decimal.`,
          table: [["Across", "Up", "Points between the dots", "Distance in meters"], [null, null, null, null]],
          blanks: [{ answer: a }, { answer: b }, { answer: g }, { answer: round(N / g, 1), round: 1, within: .051 }],
          score: [[1, `Across ${a} and up ${b}.`], [1, `The longest side of the right triangle is ${g}.`], [1, `${N} ÷ ${g} is about ${r.n(round(N / g, 1), 1)}.`]],
          why: "Across, up and the line between the dots make a right triangle. The points between the dots are its longest side.",
          work: [`$${a}^2 + ${b}^2 = ${r.n(g * g)}$, and $\\sqrt{${r.n(g * g)}} = ${g}$.`, `${N} ÷ ${g} = ${text(N / g, 2)}`],
          again: [x + a - x, y + b - y, round(hypot(a, b), 6), tried(N, g)],
        };
      },
    },
    {
      id: "side", goal: 4, std: ["HS-PS4-5", MATH], level: 2, points: 1, minutes: 1,
      make(r) {
        const m = MOVES[r.pick([4, 5])], [p, q] = see({ d: r.nice.step(1.5, 3, .5), turn: r.int(-4, 4), tilt: r.int(-3, 3), twist: m[3].twist * r.int(8, 40) }), all = r.shuffle([m, other(m), MOVES[r.pick([0, 1, 2, 3])], MOVES[7]]);
        return {
          ask: `The camera in a remote sees the left dot at (${p[0]}, ${p[1]}) and the right dot at (${q[0]}, ${q[1]}). The numbers count across and up. What did the player do?`,
          choices: all.map(a => a[2]), right: all.indexOf(m), keepOrder: true,
          slips: all.map(a => a === m ? null : a === other(m) ? "The picture twists against the remote. The dot on the side of the twist is the higher one." : `Then both dots would stay at one height. ${a[1]}`),
          why: `The ${m === MOVES[5] ? "right" : "left"} dot is higher, so the remote is twisted to the ${m === MOVES[5] ? "right" : "left"}.`,
          again: MOVES[atan2(q[1] - p[1], q[0] - p[0]) > 0 ? 5 : 4][2],
        };
      },
    },
    {
      id: "twist", goal: 4, std: ["G-SRT.C.8", MATH], level: 2, points: 3, minutes: 3, family: "triangle",
      make(r) {
        const [a, t] = r.pick(LIST), [dx, dy] = twisted(r, a), x = r.int(20, 60) * 10, y = r.int(10, 40) * 10;
        return {
          ask: `The camera in a remote sees two dots at (${x}, ${y}) and (${x + dx}, ${y + dy}). The numbers count across and up. Fill in the second table. Round up ÷ across to two decimals, and take the twist from the first table.`,
          given: [["Up ÷ across", ...LIST.map(l => text(l[1], 2))], ["Twist", ...LIST.map(l => `${l[0]}°`)]],
          table: [["Across", "Up", "Up ÷ across", "Twist in degrees"], [null, null, null, null]],
          blanks: [{ answer: dx }, { answer: dy }, { answer: t, round: 2, within: .0101 }, { answer: a }],
          score: [[1, `Across ${dx} and up ${dy}.`], [1, `The quotient ${text(t, 2)}.`], [1, `The twist, ${a}°.`]],
          why: "Across and up are the short sides of a right triangle. Up ÷ across is the tangent of the twist.",
          work: [`${x + dx} − ${x} = ${dx} and ${y + dy} − ${y} = ${dy}`, `${dy} ÷ ${dx} = ${text(t, 2)}`],
          again: [x + dx - x, y + dy - y, dy / dx, 5 * round(atan2(dy, dx) / RAD / 5)],
        };
      },
    },
    {
      id: "mixed-up", goal: 4, std: ["G-SRT.C.8"], level: 3, points: 2, minutes: 2,
      make(r) {
        const a = r.pick([10, 15, 20, 25, 30, 35]), [dx, dy] = twisted(r, a);
        return {
          ask: `The right dot in a remote's picture lies ${dx} points across and ${dy} points up from the left dot. A student says: "The remote is twisted by ${90 - a}°." What did the student mix up? How far is the remote twisted?`,
          words: `The student divided across by up. That gives the other small angle of the right triangle. The twist is 90° − ${90 - a}° = ${a}°. It has to be less than 45°, because the dots lie farther across than up.`,
          score: [[1, "Says that across was divided by up, or that across and up changed places."], [1, `Gives ${a}°.`]],
          why: `Up ÷ across is ${text(dy / dx, 2)}, the tangent of ${a}°.`,
          again: [[a, 5 * round(atan2(dy, dx) / RAD / 5)], [90 - a, 5 * round(atan2(dx, dy) / RAD / 5)]],
        };
      },
    },
  ],
};
