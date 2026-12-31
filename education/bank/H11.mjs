// The questions of H11, Six Ways to Move.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.
import { plane, round } from "./lib.mjs";

const { cos, hypot, sin, PI } = Math;

// ── A solid thing ────────────────────────────────────────────────────

// Its place, and where its right side, its top and its front point. x goes to the right, y up, z toward the viewer.
const START = { p: [0, 0, 0], right: [1, 0, 0], up: [0, 1, 0], front: [0, 0, -1] };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** The six ways. line: what a slide goes along, or what a turn goes around. turn: 1 when the second motion of `to`
 *  goes to the left, seen from the tip of the line. */
const WAYS = {
  side: { line: "right", name: "A slide left or right", to: ["slide left", "slide right"] },
  rise: { line: "up", name: "A slide up or down", to: ["slide down", "slide up"] },
  ahead: { line: "front", name: "A slide forward or back", to: ["slide back", "slide forward"] },
  pitch: { line: "right", turn: 1, name: "A pitch", to: ["pitch down", "pitch up"], what: "In a pitch the nose goes up or down." },
  yaw: { line: "up", turn: -1, name: "A yaw", to: ["yaw left", "yaw right"], what: "In a yaw the nose goes left or right." },
  roll: { line: "front", turn: 1, name: "A roll", to: ["roll left", "roll right"], what: "In a roll one side goes down and the other one up." },
};
const ALL = Object.keys(WAYS), SLIDES = ALL.slice(0, 3), TURNS = ALL.slice(3);
const said = ([way, d]) => WAYS[way].to[d > 0 ? 1 : 0], big = s => s[0].toUpperCase() + s.slice(1);

/** One motion along or around the thing's own line. A turn is a quarter turn. */
function go(q, [way, d]) {
  const w = WAYS[way], u = q[w.line];
  if (!w.turn) return { ...q, p: q.p.map((v, i) => v + d * u[i]) };
  const spin = v => { const c = cross(u, v), k = dot(u, v); return v.map((_, i) => u[i] * k + w.turn * d * c[i]); };
  return { ...q, right: spin(q.right), up: spin(q.up), front: spin(q.front) };
}
const run = list => list.reduce(go, START), same = (a, b) => ["p", "right", "up", "front"].every(k => a[k].every((v, i) => v === b[k][i]));
/** Do two motions end in the same place in both orders? */
const trade = (a, b) => same(run([a, b]), run([b, a]));

const WHERE = [["right", [1, 0, 0]], ["left", [-1, 0, 0]], ["up", [0, 1, 0]], ["down", [0, -1, 0]], ["toward you", [0, 0, 1]], ["away", [0, 0, -1]]];
const word = v => WHERE.find(w => dot(w[1], v) === 1)[0];
// The second way needs no vectors. A quarter turn in the room moves a direction one place on in a ring of four.
// Turns around a thing's own lines end where the same turns end around the lines of the room in the other order.
const RING = { pitch: ["away", "up", "toward you", "down"], yaw: ["away", "right", "toward you", "left"], roll: ["up", "right", "down", "left"] };
const ring = (w, [way, d]) => { const o = RING[way], i = o.indexOf(w); return i < 0 ? w : o[(i + d + 4) % 4]; };
const nose = list => [...list].reverse().reduce(ring, "away");

const ACCEPT = { right: ["to the right", "the right"], left: ["to the left", "the left"], up: ["upward", "straight up"], down: ["downward", "straight down"], "toward you": ["toward me", "to me", "you", "me", "toward"], away: ["away from you", "away from me", "forward"] };
const HOLD = [
  ["A toy plane points away from you, and its wings are level. Each turn is a quarter turn around the plane's own lines.", "the nose", "toy plane"],
  ["A closed book lies flat, its cover up and its top edge away from you. Each turn is a quarter turn around the book's own strips.", "the top edge", "book"],
  ["A remote points away from you, its buttons up. Each turn is a quarter turn around the remote's own lines.", "the front end", "remote"],
];
/** Two quarter turns around different lines. */
const twoTurns = r => r.sample(TURNS, 2).map(w => [w, r.pick([-1, 1])]);

// ── Motions, things and jobs from every day ──────────────────────────

// What somebody sees, the way that it is, the reason, and the line as an arrow for the second way.
const SEEN = [
  ["You nod your head.", "pitch", "The line from ear to ear keeps its place.", [1, 0, 0]],
  ["You shake your head to say no.", "yaw", "The line from the neck to the top of the head keeps its place.", [0, 1, 0]],
  ["You lay your head on your shoulder.", "roll", "The line from the back of the head to the nose keeps its direction.", [0, 0, 1]],
  ["The nose of a plane goes up, and both wings stay level.", "pitch", "It is a turn around the line from wing to wing.", [1, 0, 0]],
  ["The nose of a plane goes to the right, and both wings stay level.", "yaw", "It is a turn around the line straight up through the plane.", [0, 1, 0]],
  ["The left wing of a plane goes down, and the right one goes up.", "roll", "It is a turn around the line from tail to nose.", [0, 0, 1]],
  ["You turn a key in the lock of a door in front of you.", "roll", "The key turns around its own long line, which points forward.", [0, 0, 1]],
  ["A door swings open on its hinges.", "yaw", "It is a turn around the line of the hinges, which points up.", [0, 1, 0]],
  ["You open the lid of a chest that stands in front of you.", "pitch", "It is a turn around the line of the hinges, which goes from left to right.", [1, 0, 0]],
  ["You turn around on a swivel chair.", "yaw", "It is a turn around a line that points up.", [0, 1, 0]],
  ["An elevator takes you to the next floor.", "rise", "Every part goes equally far in the same direction, up or down.", [0, 1, 0]],
  ["You pull a drawer toward you.", "ahead", "Every part goes equally far in the same direction, toward you.", [0, 0, 1]],
  ["You push a sliding door to the side.", "side", "Every part goes equally far in the same direction, to the side.", [1, 0, 0]],
];

// How many numbers each thing needs, and how many slides and turns are held for the second way. A point has no turn.
const THINGS = [
  [[1, "An elevator in its shaft", 2, 3], [1, "A drawer in a desk", 2, 3], [1, "A door on its hinges", 3, 2], [1, "A train car on a straight track", 2, 3], [1, "A wheel on a fixed axle", 3, 2]],
  [[2, "The tip of a pen on a page", 1, 3], [2, "A dot on a screen", 1, 3], [2, "A spotlight that turns left, right, up and down", 3, 1], [2, "A bead that slides and spins on a straight wire", 2, 2]],
  [[3, "A book that lies flat on a table", 1, 2], [3, "A chair that stands on the floor", 1, 2], [3, "A boat on a calm lake", 1, 2], [3, "A puzzle piece flat on a table", 1, 2]],
  [[6, "A drone in the air", 0, 0], [6, "A submarine under water", 0, 0], [6, "A satellite in space", 0, 0], [6, "A phone in your hand", 0, 0]],
];

// Two motions at the same time: what is claimed, the motions, and their names in a sentence.
const BOTH = [
  ["A screw turns and goes into the wood at the same time.", [["roll", 1], ["ahead", 1]], "The screw rolls and slides forward."],
  ["A drone rises and turns to the left at the same time.", [["rise", 1], ["yaw", -1]], "The drone slides up and yaws."],
  ["A car drives around a curve.", [["ahead", 1], ["yaw", 1]], "The car slides forward and yaws."],
  ["A diver falls and turns head over heels.", [["rise", -1], ["pitch", -1]], "The diver slides down and pitches."],
  ["A crane takes a box up and to the left at the same time.", [["rise", 1], ["side", -1]], "The box slides up and slides to the left."],
  ["A spinning top wanders to the right.", [["yaw", 1], ["side", 1]], "The top yaws and slides to the right."],
  ["A cork is twisted and pulled up out of a bottle.", [["yaw", 1], ["rise", 1]], "The cork yaws and slides up."],
  ["An arrow spins while it flies forward.", [["roll", 1], ["ahead", 1]], "The arrow rolls and slides forward."],
];

const CONTROLS = [["lever", 1], ["stick", 2], ["stick that twists", 3], ["puck", 6]];
const TYPED = { lever: ["a lever", "the lever"], stick: ["a stick", "the stick"], "stick that twists": ["a stick that twists", "the stick that twists", "twisting stick", "stick twists"], puck: ["a puck", "the puck"] };
// The job, its ways, and the same ways by name for the second way.
const JOBS = [
  [["A gate in a canal goes up and down.", 1, ["rise"]], ["A valve lets in more or less water.", 1, ["roll"]], ["A curtain is drawn open and shut.", 1, ["side"]]],
  [["A pen draws on a flat page.", 2, ["side", "ahead"]], ["A pointer goes anywhere on a screen.", 2, ["side", "rise"]], ["A spotlight turns left, right, up and down.", 2, ["pitch", "yaw"]]],
  [["A sofa is moved and turned on the floor.", 3, ["side", "ahead", "yaw"]], ["A crane takes boxes up, to the side and forward.", 3, SLIDES], ["A camera on a stand turns in every way.", 3, TURNS]],
  [["A diving robot moves and turns freely.", 6, ALL], ["A camera flies around an actor at any angle.", 6, ALL], ["A crane moves a box in three ways and turns it one way.", 4, [...SLIDES, "yaw"]], ["A robot's hand puts a box on a shelf at any angle.", 6, ALL]],
];

const TURNING = ["turn a valve", "screw in a light bulb", "tip a cup of water", "turn a key in a lock", "twist the lid off a jar", "turn a card over", "wind up a clock"];

// ── Turns on the plane ───────────────────────────────────────────────

const PLANE = [
  ["A quarter turn to the left", "$(-y, x)$", ([x, y]) => [-y, x], 90],
  ["A quarter turn to the right", "$(y, -x)$", ([x, y]) => [y, -x], -90],
  ["A half turn", "$(-x, -y)$", ([x, y]) => [-x, -y], 180],
];
const TO = [["to the right", [1, 0]], ["to the left", [-1, 0]], ["up", [0, 1]], ["down", [0, -1]]];
const plus = (a, b, k) => a.map((v, i) => v + k * b[i]);
/** The turn a second time, by sine and cosine. */
const turned = ([x, y], deg) => [x * cos(deg * PI / 180) - y * sin(deg * PI / 180), x * sin(deg * PI / 180) + y * cos(deg * PI / 180)].map(v => round(v, 9));

export default {
  lesson: "H11",
  title: "Six Ways to Move",
  grades: [9, 12],
  goals: [
    "Name the three slides and the three turns of a solid thing, and say why there is no seventh.",
    "Show that the order of two turns matters, while every length and angle stays.",
    "Match a job with the number of ways that its control has to offer.",
    "Say how a delay changes the way you steer, and work out the time that it costs.",
  ],
  questions: [
    {
      id: "which-way", goal: 1, std: ["G-CO.A.4"], level: 1, points: 1, minutes: .5,
      make(r) {
        const [see, way, why, line] = r.pick(SEEN), turn = !!WAYS[way].turn, all = r.shuffle([way, ...r.sample(ALL.filter(w => w !== way), 3)]);
        return {
          ask: `${see} Which of the six ways to move is this?`,
          choices: all.map(w => WAYS[w].name), right: all.indexOf(way), keepOrder: true,
          slips: all.map(w => w === way ? null : turn && WAYS[w].turn ? WAYS[w].what : turn ? "In a slide every part goes the same way. Here something turns." : WAYS[w].turn ? "In a turn one line keeps its place. Here every part goes the same way." : "It is a slide, but it goes along another line."),
          why,
          again: Object.values(WAYS).find(w => !!w.turn === /turn|nod|shake|lay|nose|wing|swings|open the lid/.test(see) && dot(START[w.line], line) ** 2 === 1).name,
        };
      },
    },
    {
      id: "numbers", goal: 1, std: ["G-CO.A.4", "MP3"], level: 2, points: 2, minutes: 2,
      make(r) {
        const rows = r.shuffle(THINGS.map(t => r.pick(t)));
        return {
          ask: "Numbers can say exactly where a thing is and how it is turned. How many numbers does each of these need?",
          table: [["The thing", "How many numbers"], ...rows.map(t => [t[1], null])],
          blanks: rows.map(t => ({ answer: t[0] })),
          score: [[1, "Two or three rows are right."], [1, "All four rows are right."]],
          why: "Count the ways in which each thing can still move. A thing that is free has three slides and three turns.",
          again: rows.map(t => 6 - t[2] - t[3]),
        };
      },
    },
    {
      id: "seventh", goal: 1, std: ["MP3", "G-CO.A.4"], level: 3, points: 2, minutes: 2,
      make(r) {
        const [claim, moves, names] = r.pick(BOTH), end = run(moves), one = moves.find(m => WAYS[m[0]].turn);
        // The second way counts what is different at the end: each number of the place, and a turn when some direction changed.
        const changed = end.p.filter(v => v !== 0).length + (["right", "up", "front"].some(k => dot(end[k], START[k]) !== 1) ? 1 : 0);
        return {
          ask: `Somebody says: "${claim} So it moves in a seventh way." What do you answer? Name the ways that you see.`,
          words: `There is no seventh way. ${names} Both happen at the same time, and both belong to the six. ${one ? "One number says how far it went, and another one how far it turned." : "Two numbers say how much of each."}`,
          score: [[1, "Says that two of the six ways happen at the same time."], [1, `Names both. ${names}`]],
          why: "Every motion of a solid thing is made of the three slides and the three turns.",
          few: "There are eight motions, and each one asks for other names.",
          again: [[changed, 2]],
        };
      },
    },
    {
      id: "nose", goal: 2, std: ["G-CO.B.6", "GEO-G.CO.6"], level: 2, points: 2, minutes: 2, family: "two turns",
      make(r) {
        const [hold, part] = r.pick(HOLD), [a, b] = twoTurns(r), rows = [[a, b], [b, a]];
        const middle = l => word(go(START, l[0]).front), end = l => word(run(l).front), tell = w => w === "up" || w === "down" || w === "away" ? w : w === "toward you" ? w : `to the ${w}`;
        return {
          ask: `${hold} Where does ${part} point at the end? Write up, down, left, right, toward you or away.`,
          table: [["The turns", `At the end ${part} points`], ...rows.map(l => [`${big(said(l[0]))}, then ${said(l[1])}`, null])],
          blanks: rows.map(l => ({ answer: end(l), accept: ACCEPT[end(l)] })),
          score: rows.map(l => [1, `${big(said(l[0]))} first: ${end(l)}.`]),
          why: "The first turn also moves the line that the second turn goes around. So the order decides where it ends.",
          work: rows.map(l => `After "${said(l[0])}" ${part} points ${tell(middle(l))}, and after "${said(l[1])}" ${middle(l) === end(l) ? "it still does" : tell(end(l))}.`),
          again: rows.map(nose),
        };
      },
    },
    {
      id: "trade", goal: 2, std: ["G-CO.B.6"], level: 2, points: 1, minutes: 1.5,
      make(r) {
        const d = () => r.pick([-1, 1]), pair = (a, b) => r.shuffle([[a, d()], [b, d()]]), slides = () => { const [a, b] = r.sample(SLIDES, 2); return pair(a, b); }, on = w => WAYS[w].line;
        const screw = () => { const t = r.pick(TURNS); return pair(t, SLIDES.find(s => on(s) === on(t))); }, mixed = () => { const t = r.pick(TURNS); return pair(t, r.pick(SLIDES.filter(s => on(s) !== on(t)))); }, turns = () => { const [a, b] = r.sample(TURNS, 2); return pair(a, b); };
        const says = p => `${big(said(p[0]))}, ${said(p[1])}`;
        let five, right;
        do { const extra = r.pick([slides, screw, mixed, turns]); five = [slides(), screw(), mixed(), turns(), extra()]; right = [true, true, false, false, extra === slides || extra === screw]; } while (new Set(five.map(p => p.map(said).sort().join())).size < 5);
        return {
          ask: "A book makes two motions, each along or around its own lines. The turns are quarter turns. Which pairs end in the same place in both orders? Choose all.",
          choices: five.map(says), rights: right.flatMap((yes, i) => yes ? [i] : []),
          slips: five.map((p, i) => right[i] ? null : p.every(m => WAYS[m[0]].turn) ? "The first turn moves the line that the second one goes around." : "After the turn the slide goes in another direction."),
          why: "Two slides may trade places. So may a slide and a turn that belong to the same line, as in a screw.",
          again: five.filter(p => trade(...p)).map(says),
        };
      },
    },
    {
      id: "corner", goal: 2, std: ["G-CO.A.2", "F-BF.A.1c", "§111.41(c)(3)(B)", "G.RLT.3"], level: 2, points: 2, minutes: 2.5, family: "grid",
      make(r) {
        const [name, rule, turn, deg] = r.pick(PLANE), [to, dir] = r.pick(TO), k = r.int(2, 4), a = [r.int(1, 4), r.int(1, 4)], b = plus(a, [r.int(2, 3), 0], 1), c = plus(a, [0, r.int(1, 3)], 1), say = p => `(${r.n(p[0])}, ${r.n(p[1])})`;
        const one = plus(turn(a), dir, k), two = turn(plus(a, dir, k));
        return {
          ask: `Corner A of the triangle is at ${say(a)}. ${name} around the origin takes $(x, y)$ to ${rule}. The slide goes ${k} ${to}. Where does A end in each order?`,
          figure: plane({ x: [-8, 8], y: [-8, 8], step: 1, labels: 2, size: 330, triangle: [a, b, c], points: [[...a, "A"]], alt: `A grid from ${r.n(-8)} to 8 both ways. A small triangle has its corner A at ${say(a)}.` }),
          table: [["Order", "x", "y"], ["Turn first, then slide", null, null], ["Slide first, then turn", null, null]],
          blanks: [...one, ...two].map(v => ({ answer: v })),
          score: [[1, `Turn first: ${say(one)}.`], [1, `Slide first: ${say(two)}.`]],
          why: "The turn also turns the direction of the slide before it. So the two ends are different.",
          work: [`Turn: ${say(turn(a))}. Then slide: ${say(one)}.`, `Slide: ${say(plus(a, dir, k))}. Then turn: ${say(two)}.`],
          again: [...plus(turned(a, deg), dir, k), ...turned(plus(a, dir, k), deg)],
        };
      },
    },
    {
      id: "stays", goal: 2, std: ["G-CO.A.2", "MA.912.GR.2.2"], level: 2, points: 2, minutes: 2, family: "grid",
      make(r) {
        const [p, q, g] = r.nice.triple(20), a = [r.int(-5, 5), r.int(-5, 5)], b = plus(a, [p * r.pick([-1, 1]), q * r.pick([-1, 1])], 1), t = r.pick(PLANE), [to, dir] = r.pick(TO), k = r.int(2, 9), say = v => `(${r.n(v[0])}, ${r.n(v[1])})`;
        const turn = `${t[0][0].toLowerCase()}${t[0].slice(1)} around the origin`, slide = `a slide of ${k} ${to}`, first = r.chance();
        const ends = [a, b].map(v => first ? plus(turned(v, t[3]), dir, k) : turned(plus(v, dir, k), t[3]));
        return {
          ask: `Side AB of a triangle goes from A ${say(a)} to B ${say(b)}. The triangle makes ${first ? turn : slide} and then ${first ? slide : turn}. How long is side AB at the end?`,
          number: g,
          slips: [[p + q, "Here across and up were added. They are the short sides of a right triangle."], [g + k, "The slide takes both corners along. The side stays as long as it is."], [g * g, "This is the square of the length. Take its root."]],
          why: "Turns and slides keep every length, so the side is as long as at the start.",
          work: [`$${p}^2 + ${q}^2 = ${g * g}$, and $\\sqrt{${g * g}} = ${g}$.`],
          again: round(hypot(ends[1][0] - ends[0][0], ends[1][1] - ends[0][1]), 6),
        };
      },
    },
    {
      id: "swapped", goal: 2, std: ["G-CO.B.6", "MP3"], level: 3, points: 2, minutes: 2.5, family: "two turns",
      make(r) {
        const [, part, thing] = r.pick(HOLD), [a, b] = twoTurns(r), ends = r.shuffle([[a, b], [b, a]]).map(l => word(run(l).front)), tell = { right: "to the right", left: "to the left", "toward you": "back at the student", away: "away" }, at = w => tell[w] ?? w, [c, d] = r.sample(SLIDES, 2);
        return {
          ask: `Two students turn the same kind of ${thing} around its own lines. Both make two quarter turns: ${said(a)} and ${said(b)}. At the end ${part} of one points ${at(ends[0])}, and that of the other one ${at(ends[1])}. How can that be? Does it happen with two slides, too?`,
          words: "They made the two turns in different orders. The first turn also moves the line that the second one goes around, so the second turn does something else. With two slides it does not happen. They end in the same place in both orders.",
          score: [[1, "Says that the order was different, because the first turn moves the line of the second one."], [1, "Says that two slides end in the same place in both orders."]],
          why: "Two slides may trade places. Two quarter turns around different lines may not.",
          again: [[trade(a, b), false], [trade([c, 1], [d, 1]), true], [nose([a, b]) === nose([b, a]), false]],
        };
      },
    },
    {
      id: "jobs", goal: 3, std: ["STEL-7W"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const rows = r.sample(JOBS, 2).map(j => r.pick(j)), least = n => CONTROLS.find(c => c[1] >= n)[0];
        return {
          ask: "A lever has 1 way, a stick 2, a stick that twists 3 and the puck 6. How many ways does each job need? Which is the smallest control that is enough?",
          table: [["The job", "Ways", "Smallest control"], ...rows.map(j => [j[0], null, null])],
          blanks: rows.flatMap(j => [{ answer: j[1] }, { answer: least(j[1]), accept: TYPED[least(j[1])] }]),
          score: rows.map(j => [1, `${j[1]} ${j[1] === 1 ? "way" : "ways"}, ${least(j[1])}.`]),
          why: "Count the slides and the turns of each job. The control has to offer at least as many.",
          again: rows.flatMap(j => { const n = new Set(j[2]).size; return [n, n > 3 ? "puck" : n > 2 ? "stick that twists" : n > 1 ? "stick" : "lever"]; }),
        };
      },
    },
    {
      id: "ghost", goal: 3, std: ["STEL-7W", "MA.912.GR.2.3"], level: 2, points: 1, minutes: 1,
      make(r) {
        const k = r.int(0, 3), n = [1, 2, 3, r.int(4, 6)][k], used = r.sample([0, 1, 2, 3, 4, 5], n), row = ALL.map((w, i) => used.includes(i) ? r.pick([-1, 1]) * (i < 3 ? r.int(2, 20) : 5 * r.int(2, 18)) : 0).map((v, i) => r.n(v) + (i < 3 ? " cm" : "°"));
        const left = row.filter(c => !/^0\D/.test(c)).length;
        return {
          ask: "The table says how a robot's hand still has to move to reach a block. Each control can be set to any ways you like. Which is the smallest one that gets the hand there?",
          given: [["Right", "Up", "Forward", "Pitch", "Yaw", "Roll"], row],
          choices: ["A lever, 1 way", "A stick, 2 ways", "A stick that twists, 3 ways", "The puck, 6 ways"], right: k, keepOrder: true,
          slips: CONTROLS.map(([, ways], i) => i === k ? null : i < k ? `The hand needs ${n} ways. This control has only ${ways}.` : "This works, but a smaller control is enough."),
          why: n === 1 ? "Only one of the six numbers is different from 0." : n === 6 ? "All six numbers are different from 0." : `${["Two", "Three", "Four", "Five"][n - 2]} of the six numbers are different from 0.`,
          again: left > 3 ? "The puck, 6 ways" : left > 2 ? "A stick that twists, 3 ways" : left > 1 ? "A stick, 2 ways" : "A lever, 1 way",
        };
      },
    },
    {
      id: "no-turn", goal: 3, std: ["STEL-7W", "MP3"], level: 3, points: 2, minutes: 2,
      make(r) {
        const job = r.pick(TURNING), end = run(Array.from({ length: 30 }, () => [r.pick(["side", "ahead"]), r.pick([-1, 1])]));
        return {
          ask: `A robot's hand has to ${job}. Its control is a stick that slides the hand to the sides, forward and back. A friend says: "Push the stick often enough, and it will work." What do you answer?`,
          words: "It will never work. The stick only slides the hand, and no number of slides makes a turn. The job needs one more way, a turn. A stick that twists has it.",
          score: [[1, "Says that slides never make a turn."], [1, "Says that the control needs one more way, a turn, or names a control that has one."]],
          why: "A control has to offer the ways that the job needs.",
          few: "There are seven jobs that need a turn.",
          again: [[dot(end.front, START.front), 1], [dot(end.up, START.up), 1]],
        };
      },
    },
    {
      id: "late", goal: 4, std: ["STEL-2V"], level: 1, points: 1, minutes: 1,
      make(r) {
        const d = r.int(2, 9), t = r.int(5, 40), back = r.chance();
        let seen = t; for (let i = 0; i < d; i++) seen++;
        return {
          ask: back ? `Between a push and its picture ${d} seconds pass. At second ${t + d} you see the robot's hand move. At which second did you push?` : `Between a push and its picture ${d} seconds pass. You push at second ${t}. At which second do you see the robot's hand move?`,
          number: back ? t : t + d,
          slips: [[back ? t + 2 * d : t - d, back ? "The push came before the picture, so the delay is taken away." : "The picture comes after the push, so the delay is added."], [d, "This is the delay itself."]].filter(([v]) => v > 0),
          why: `Every picture is ${d} seconds late.`,
          again: back ? seen - d : seen,
        };
      },
    },
    {
      id: "cost", goal: 4, std: ["STEL-2V"], level: 2, points: 3, minutes: 2.5,
      make(r) {
        const n = r.int(4, 15), t = r.int(2, 6), d = r.pick([3, 4, 5, 6, 7, 8].filter(v => v !== t));
        let waits = 0, ahead = 0;
        for (let i = 0; i < n; i++) { waits += t; waits += d; ahead += t; }
        return {
          ask: `A job takes ${n} pushes of ${t} seconds. Between a push and its picture ${d} seconds pass, and you wait that long after each push. With a forecast you wait only once, at the end. How long does the job take?`,
          table: [["How you steer", "Seconds"], ["Without a delay", null], ["With the delay", null], ["With the delay and a forecast", null]],
          blanks: [n * t, n * (t + d), n * t + d].map(v => ({ answer: v })),
          score: [[1, `${n} × ${t} = ${n * t}.`], [1, `${n} × (${t} + ${d}) = ${n * (t + d)}.`], [1, `${n * t} + ${d} = ${n * t + d}.`]],
          why: `Each wait costs ${d} seconds. Without a forecast there are ${n} waits, with it there is one.`,
          again: [ahead, waits, ahead + d],
        };
      },
    },
    {
      id: "too-far", goal: 4, std: ["STEL-2V"], level: 3, points: 2, minutes: 2,
      make(r) {
        const d = r.int(5, 9), cm = r.int(3, 12), more = r.pick([1, 2, 3]), all = more + 1, times = { 1: "once more", 2: "twice more", 3: "three times more" }[more];
        let at = 0; const pictures = []; for (let i = 0; i <= more; i++) { at += cm; pictures.push([i + d, at]); }
        return {
          ask: `Each push moves a robot's hand ${cm} cm, and it is ${cm} cm away from a block. Between a push and its picture ${d} seconds pass. A student pushes, sees nothing happen and pushes ${times} right away. What will happen? How should the student steer?`,
          words: `${all === 2 ? "Both" : `All ${all}`} pushes count. The hand goes ${all} × ${cm} = ${all * cm} cm, and that is ${more * cm} cm too far. It is better to push once, to wait ${d} seconds until the picture of that push is there, and only then to push again.`,
          score: [[1, `Says that every push counts, and that the hand goes too far, ${all * cm} cm.`], [1, "Says: one push, then wait for its picture, then the next push."]],
          why: `While the student sees nothing for ${d} seconds, every push still arrives.`,
          again: [[pictures.at(-1)[1], all * cm], [pictures.at(-1)[1] - cm, more * cm]],
        };
      },
    },
  ],
};
