// The questions of H02, One Knob, One Button.
//
// In the game of 1958 the number of the knob was the angle of a hit, in the game of 1972 it was the place of a paddle.
// `again` is the answer worked out a second time, by another way.
//
// The three questions of level 3 are one family, "say why". So form A and form B have one each.

const KINDS = ["Knob", "Two buttons", "Stick"], IN = { "Knob": "a knob", "Two buttons": "two buttons", "Stick": "a stick" };
const JOB = { angle: ["1958", "The game of 1958. Its knob set an angle."], place: ["1972", "The game of 1972. Its knob set a place."] };
// Things that a knob can work in a new game: some it aims, some it moves along a line.
const AIMS = ["a ramp tips up or down", "a garden hose aims higher or lower", "a slide gets steeper or flatter", "a beam of light points higher or lower", "a basketball flies off higher or lower", "a fountain sprays higher or lower"];
const MOVES = ["a boat moves along a river", "a net moves along the goal line", "a bucket moves along a roof", "a hook moves along a crane", "a ladder moves along a wall", "a cart moves along a shelf", "a ferry moves along the shore"];
const TRUE58 = ["The knob sets the angle of the hit.", "A button makes the hit.", "There is no paddle on the screen.", "The ball flies over a net."], TRUE72 = ["The knob sets the place of the paddle.", "The player moves a paddle.", "The paddle has to be where the ball comes."];
const HERE = ["the knob of a stove", "a dimmer that slides", "the handle of a faucet", "the volume knob of a radio", "a dial with the days"], THERE = ["the volume buttons of a remote", "the switch of a car window", "the arrow keys of a keyboard", "the zoom buttons of a camera", "the up and down buttons of a desk"];
// Years of the first sale, from the museum's list.
const LATER = { 1972: "a game with a knob for a paddle", 1977: "a joystick with one button", 1985: "a flat pad with a cross", 1997: "a shaking pad with two sticks", 2005: "a pad with two sticks and no wire", 2020: "a pad with two sticks and a touch pad" };
const BOTH = ["It has a button.", "Your hand works it.", "One part of it makes a number.", "The button counts when you press it."], NOW = ["It has two sticks.", "It has a cross for the thumb.", "One thumb can steer in every direction.", "It has more than ten things to press.", "It can shake."];
const PLACES = [["You move a bucket to catch drops of water. Each drop falls at a new place.", "bucket"], ["You move a net to catch leaves. Each leaf falls at a new place.", "net"], ["You move a dog to catch balls. Each ball comes to a new place.", "dog"], ["You move a truck to meet boxes. Each box comes down at a new place.", "truck"], ["You move a hat to catch coins. Each coin falls at a new place.", "hat"]];
const add = l => l.reduce((a, b) => a + b, 0), Name = s => s[0].toUpperCase() + s.slice(1);

export default {
  lesson: "H02",
  title: "One Knob, One Button",
  grades: [3, 5],
  goals: [
    "Tell what one knob did in a game of 1958 and in a game of 1972.",
    "Run a fair test of three controls.",
    "Use your own counts to say which control fits a game.",
    "Tell what a control of 1958 and one of today share, and what has changed.",
  ],
  questions: [
    {
      id: "same-job", family: "two games", goal: 1, std: ["STEL-4G", "D2.His.2.3-5"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const kind = r.pick(["angle", "place"]), other = kind === "angle" ? "place" : "angle", what = r.pick(kind === "angle" ? AIMS : MOVES), right = JOB[kind][1];
        const order = r.shuffle([[right, null], [JOB[other][1], `That is true, but this knob sets ${kind === "angle" ? "an angle" : "a place"}.`],
          [`The game of ${JOB[kind][0]}. Its knob set ${other === "angle" ? "an angle" : "a place"}.`, `The game is right, but its knob set ${kind === "angle" ? "an angle" : "a place"}.`],
          [`The game of ${JOB[other][0]}. Its knob set ${kind === "angle" ? "an angle" : "a place"}.`, `In ${JOB[other][0]} the knob set ${other === "angle" ? "the angle of the hit" : "the place of the paddle"}.`]]);
        return {
          ask: `In a new game you turn a knob, and ${what}. Which old game used its knob in the same way?`,
          choices: order.map(q => q[0]), right: order.findIndex(q => q[0] === right), slips: order.map(q => q[1]),
          why: kind === "angle" ? "This knob aims something, so its number is an angle. In 1958 the knob aimed the ball." : "This knob moves something along a line, so its number is a place. In 1972 the knob moved a paddle.",
          again: / along /.test(what) ? JOB.place[1] : JOB.angle[1],
          few: "There are 13 things to aim or to move.",
        };
      },
    },
    {
      id: "which-number", goal: 1, std: ["D2.His.2.3-5"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const [a, b, c, d] = r.sample(Array.from({ length: 18 }, (_, i) => 10 + 5 * i), 4), before = r.int(1, 2), turns = before === 1 ? [a, c] : [a, b, c], who = r.pick(["A player", "Your friend", "A visitor"]);
        const wrong = [[d, "The knob was turned to this number after the hit."], ...turns.slice(0, -1).map(v => [v, "The knob was turned again before the hit."]), ...(before === 1 ? [[b, "The knob was turned to this number long after the hit."]] : [])];
        const after = before === 1 ? `to ${d} and then to ${b}` : `to ${d}`;
        return {
          ask: `In the game of 1958 the knob counts only at the moment of the hit. ${who} turns the knob to ${turns.join(", then to ")}. Now comes the hit. After that the knob goes ${after}. Which number aims the ball?`,
          ...r.options(c, wrong),
          why: `The knob stood at ${c} when the button was pressed. What the hand does later can't change the ball.`,
          again: [...turns, "hit", d].reduce((s, v) => v === "hit" ? { ...s, aim: s.at } : { ...s, at: v }, {}).aim,
        };
      },
    },
    {
      id: "true-for", family: "two games", goal: 1, std: ["D2.His.2.3-5", "Analysis Skills K-5, Time 3"], level: 1, points: 2, minutes: 1.5,
      make(r) {
        const year = r.pick(["1958", "1972"]), k = r.int(2, 3), good = year === "1958" ? TRUE58 : TRUE72, bad = year === "1958" ? TRUE72 : TRUE58.slice(0, 3), list = r.shuffle([...r.sample(good, k), ...r.sample(bad, 5 - k)]);
        return {
          ask: `What is true for the game of ${year}? Choose all.`,
          choices: list, rights: list.map((s, i) => good.includes(s) ? i : -1).filter(i => i >= 0),
          slips: list.map(s => good.includes(s) ? null : `This is true for the game of ${year === "1958" ? "1972" : "1958"}.`),
          why: year === "1958" ? "In 1958 the knob aimed the ball and a button hit it. No paddle was on the screen." : "In 1972 the knob moved a paddle. The ball was hit when the paddle was in its way.",
          again: list.filter(s => (/angle|button|no paddle|over a net/.test(s) ? "1958" : "1972") === year),
          few: "Seven sentences, two games, two or three of them right.",
        };
      },
    },
    {
      id: "fair-or-not", family: "fair", goal: 2, std: ["SEP Planning and Carrying Out Investigations (3-5)", "§112.6(b)(1)(B)"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [a, b] = r.sample(KINDS, 2), n = r.pick([12, 15, 16, 20, 24, 25, 30]), less = r.pick([5, 6, 8, 10]);
        // What each test changes: control, player, balls, speed.
        const tests = r.shuffle([[`You play the same ${n} balls.`, [1, 0, 0, 0], null], [`A friend plays the same ${n} balls.`, [1, 1, 0, 0], "The control changes and the player changes too."], [`You play only ${less} of the balls.`, [1, 0, 1, 0], "The control changes and the number of balls changes too."], [`You play ${n} faster balls.`, [1, 0, 0, 1], "The control changes and the speed changes too."]]);
        return {
          ask: `You test ${IN[a]} with ${n} balls. Now you test ${IN[b]}. Which test is fair?`,
          choices: tests.map(t => t[0]), right: tests.findIndex(t => !t[2]), slips: tests.map(t => t[2]),
          why: "In a fair test only one thing changes. Here it is the control.",
          again: tests.filter(t => add(t[1]) === 1).map(t => t[0]).join(" / "),
        };
      },
    },
    {
      id: "what-else", family: "fair", goal: 2, std: ["SEP Planning and Carrying Out Investigations (3-5)", "§112.6(b)(1)(B)"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const [a, b] = r.sample(KINDS, 2), n = r.pick([10, 12, 15, 20, 25, 30]), m = r.pick([10, 12, 15, 20, 25, 30].filter(v => v !== n)), [p, q] = r.sample(["Player 1", "Player 2", "Player 3"], 2), [s, t] = r.sample(["slow", "normal", "fast"], 2), [g, h] = r.shuffle(["1958", "1972"]);
        const names = ["The player", "The number of balls", "The speed of the balls", "The game"], rows = [["Player", p, q], ["Balls", String(n), String(m)], ["Speed", s, t], ["Game", g, h]], bad = r.int(0, 3);
        const given = [["What", "Test 1", "Test 2"], ["Control", a, b], ...rows.map((w, i) => i === bad ? w : [w[0], w[1], w[1]])];
        return {
          ask: "In a fair test of two controls only the control changes. Look at the table. What else changes here?",
          given, choices: names, right: bad, keepOrder: true, slips: names.map((_, i) => i === bad ? null : "This is the same in both tests."),
          why: `${names[bad]} changes from ${rows[bad][1]} to ${rows[bad][2]}. So nobody knows what made the hits, the control or this change.`,
          again: { Player: "The player", Balls: "The number of balls", Speed: "The speed of the balls", Game: "The game" }[given.slice(2).find(w => w[1] !== w[2])[0]],
        };
      },
    },
    {
      id: "two-rounds", family: "count", goal: 3, std: ["STEL-4G"], level: 2, points: 3, minutes: 2.5,
      make(r) {
        const rows = KINDS.map(() => [r.int(3, 10), r.int(3, 10)]);
        return {
          ask: "Each control plays two rounds of 10 balls. Write how many balls it hits in both rounds together.",
          table: [["Control", "Round 1", "Round 2", "Together"], ...rows.map(([a, b], i) => [KINDS[i], String(a), String(b), null])],
          blanks: rows.map(([a, b]) => ({ answer: a + b })),
          score: KINDS.map(k => [1, `${k}: the sum is right.`]),
          why: `Add the two rounds: ${rows.map(([a, b]) => `${a} + ${b} = ${a + b}`).join(", ")}.`,
          again: rows.map(([a, b]) => 20 - (10 - a) - (10 - b)),
        };
      },
    },
    {
      id: "how-many-more", family: "count", goal: 3, std: ["STEL-4G"], level: 2, points: 2, minutes: 2,
      make(r) {
        const game = r.int(0, 1), one = r.sample([8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19], 3), two = r.sample([8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19], 3), col = game ? two : one, off = game ? one : two, most = Math.max(...col), least = Math.min(...col);
        const slips = [[most, "This is the most hits. Take the fewest away from it."], [most + least, "The two numbers were added."], [Math.max(...off) - Math.min(...off), `This is the answer for the game of ${game ? "1958" : "1972"}.`], [most - add(col) + most + least, "The control in the middle was taken for the last one."]];
        return {
          ask: `The table shows the hits out of 20 balls. Look at the game of ${game ? "1972" : "1958"}. How many more balls does the best control hit than the last one?`,
          given: [["Control", "1958", "1972"], ...KINDS.map((k, i) => [k, String(one[i]), String(two[i])])],
          number: most - least, unit: "balls", slips: slips.filter(([v], i) => v !== most - least && v > 0 && slips.findIndex(s => s[0] === v) === i),
          why: `The most hits are ${most}, with ${IN[KINDS[col.indexOf(most)]]}. The fewest are ${least}, with ${IN[KINDS[col.indexOf(least)]]}.`, work: [`${most} \u2212 ${least} = ${most - least}`],
          again: [...col].sort((a, b) => a - b).reduce((s, v, i, l) => i ? s + v - l[i - 1] : 0, 0),
        };
      },
    },
    {
      id: "how-far-down", goal: 3, std: ["STEL-4G"], level: 2, points: 2, minutes: 2,
      make(r) {
        const step = r.pick([15, 20, 25, 30]), t = r.int(2, 3), from = r.pick([70, 75, 80, 85, 90, 95, 100].filter(v => v - step * t >= 5)), end = from - step * t; let at = from; for (let i = 0; i < t; i++) at -= step;
        return {
          ask: `A paddle is at ${from}. Two buttons move it down ${step} in one second. The ball gets there in ${t} seconds. What is the lowest place that the paddle can reach in time?`,
          number: end, slips: [[step * t, `This is how far it moves. Take it away from ${from}.`], [from - step, "This is the place after one second."], [from + step * t, "The paddle goes down, so take away."]].filter(([v], i, l) => v !== end && l.findIndex(q => q[0] === v) === i),
          why: `In ${t} seconds it moves ${t} times ${step}, and that is ${step * t}. So it gets from ${from} to ${end}.`, work: [`${t} × ${step} = ${step * t}`, `${from} \u2212 ${step * t} = ${end}`],
          again: at,
        };
      },
    },
    {
      id: "be-here", goal: 3, std: ["STEL-4G"], level: 2, points: 1, minutes: 1,
      make(r) {
        const here = r.chance(), [good, bad] = here ? [HERE, THERE] : [THERE, HERE], hit = r.pick(good), list = r.shuffle([hit, ...r.sample(bad, 3)]);
        return {
          ask: `A knob says "be here". It stays where your hand leaves it. Two buttons say "go that way". Something moves while you press. Which of these says "${here ? "be here" : "go that way"}"?`,
          choices: list.map(Name), right: list.indexOf(hit), slips: list.map(s => s === hit ? null : here ? "Something moves while you press it, so it says \"go that way\"." : "It stays where your hand leaves it, so it says \"be here\"."),
          why: here ? `${Name(hit)} stays where your hand leaves it.` : `With ${hit}, something moves while you press.`,
          again: Name(list.find(s => /buttons|switch|keys/.test(s) !== here)),
        };
      },
    },
    {
      id: "years-between", family: "then and now", goal: 4, std: ["D2.His.2.3-5"], level: 1, points: 1, minutes: 1,
      make(r) {
        const all = [1958, ...Object.keys(LATER).map(Number)], from = r.pick([1958, 1972, 1977]), to = r.pick(all.filter(y => y > from + 8)), old = from === 1958 ? "a tennis game with one knob and one button" : LATER[from];
        return {
          ask: `In ${from} came ${old}. In ${to} came ${LATER[to]}. How many years lie between them?`,
          number: to - from, unit: "years", slips: [[to - from + 10, "Ten years too many. Count on in tens first."], [to - from - 10, "Ten years were lost. Count on in tens first."], [to - from + 1, "The first year was counted too."]].filter(([v]) => v > 0),
          why: `From ${from} to ${to} are ${to - from} years.`,
          again: Array.from({ length: 200 }, (_, i) => from + i).indexOf(to),
          few: "Every year has a source, so there are only thirteen pairs.",
        };
      },
    },
    {
      id: "both-of-them", family: "then and now", goal: 4, std: ["Analysis Skills K-5, Time 3", "D2.His.2.3-5"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const k = r.int(2, 3), list = r.shuffle([...r.sample(BOTH, k), ...r.sample(NOW, 5 - k)]);
        return {
          ask: "Look for what stayed the same. What is true for the box of 1958 and for a game controller of today too? Choose all.",
          choices: list, rights: list.map((s, i) => BOTH.includes(s) ? i : -1).filter(i => i >= 0),
          slips: list.map(s => BOTH.includes(s) ? null : "This is true only for a controller of today."),
          why: "The box of 1958 had one knob and one button. A controller of today has buttons too, and its sticks make numbers.",
          again: list.filter(s => !/two sticks|cross|thumb|ten|shake/.test(s)),
        };
      },
    },
    {
      id: "is-it-fair", family: "say why", goal: 2, std: ["SEP Planning and Carrying Out Investigations (3-5)", "§112.6(b)(1)(B)"], level: 3, points: 2, minutes: 2,
      make(r) {
        const [a, b] = r.sample(KINDS, 2), n = r.pick([20, 25, 30]), m = r.pick([10, 12, 15]), x = r.int(n - 8, n - 3), y = r.int(m - 4, m - 1);
        return {
          ask: `You hit ${y} of ${m} balls with ${IN[a]}. A friend hits ${x} of ${n} balls with ${IN[b]} and says: "Mine is better." Is this a fair test? Say why.`,
          words: `No. The control changed, and the player and the number of balls changed too. So nobody knows what made the hits.`,
          score: [[1, "Says no."], [1, "Names one more thing that changed: the player or the number of balls."]], lines: 3,
          why: "In a fair test only one thing changes. Here three things change.",
          again: [[[["you", "friend"], [a, b], [m, n]].filter(([p, q]) => p !== q).length, 3]],
        };
      },
    },
    {
      id: "pick-one", family: "say why", goal: 3, std: ["W.4.1", "STEL-4G"], level: 3, points: 2, minutes: 2.5,
      make(r) {
        const [story, thing] = r.pick(PLACES), best = r.int(0, 2), other = (best + r.int(1, 2)) % 3, hits = [0, 1].map(i => { const top = r.int(16, 19), win = i ? best : other; return KINDS.map((_, k) => k === win ? top : r.int(8, top - 3)); });
        const low = Math.min(...hits[1]), last = hits[1].indexOf(low);
        return {
          ask: `You make a new game. ${story} Here are your hits out of 20. Which control do you pick for the new game? Use a number to say why.`,
          given: [["Control", "1958: the angle of a hit", "1972: the place of a paddle"], ...KINDS.map((k, i) => [k, String(hits[0][i]), String(hits[1][i])])],
          words: `${Name(IN[KINDS[best]])}. The ${thing} needs a place, as the paddle of 1972 did. There ${IN[KINDS[best]]} hit ${hits[1][best]} balls, and ${IN[KINDS[last]]} hit only ${low}.`,
          score: [[1, `Picks ${IN[KINDS[best]]} with a number from the game of 1972.`], [1, `Says that the ${thing} needs a place, or that the new game is like the one of 1972.`]], lines: 3,
          why: "The new game asks for a place, so the hits of 1972 count.",
          again: [[Math.max(...hits[1]), hits[1][best]], [hits[1].filter(v => v >= hits[1][best]).length, 1]],
        };
      },
    },
    {
      id: "same-and-changed", family: "say why", goal: 4, std: ["Analysis Skills K-5, Time 3", "D2.His.2.3-5"], level: 3, points: 2, minutes: 2,
      make(r) {
        const y = r.pick([1985, 1997, 2005, 2020]), more = { 1985: "a cross for the thumb", 1997: "two sticks", 2005: "two sticks", 2020: "two sticks" }[y], where = r.pick(["for a museum", "for a poster", "for your class book"]);
        return {
          ask: `You write a sign ${where}. It stands beside the box of 1958 and ${LATER[y]} from ${y}. Write one thing that stayed the same and one thing that changed.`,
          words: `Both have a button that you press at the right moment. The box has one knob, and the pad has ${more} and more buttons.`,
          score: [[1, "Names one thing that both of them have."], [1, "Names one thing that only one of them has."]], lines: 3,
          why: "The box had one knob and one button. Later pads have more parts, and a button still counts when you press it.",
          again: [[y > 1958 ? 1 : 0, 1]],
          few: "Four pads and three places for the sign.",
        };
      },
    },
  ],
};
