/* Questions for H10, Left Out, Let In. Whom a controller lets in, a layout for a player, what the way in costs, and who is speaking.
   All players, makers and texts in these questions are made up. A player is described by what this player works with. */

import { round, text } from "./lib.mjs";

const num = v => text(v, Number.isInteger(v) ? 0 : 2), usd = v => num(v) + " dollars";
const WHO = ["2-IC-21", "6-8.IC.21", "SC.7.ET.3.1", "STEL-6C"], PLAN = ["8.CSY.1", "7-8.IC.6"], COST = ["MS-SYS-IM-37", "2-IC-21"];
const cap = s => s[0].toUpperCase() + s.slice(1), row = l => l.slice(0, -1).join(", ") + " and " + l.at(-1);

/* A controller with one thing to work, and the player whom it lets in. */
const ALONE = [
  ["a stick that the chin moves", "the chin"], ["a tube that hears a puff", "the breath"], ["two pedals on the floor", "both feet"], ["a button that hears a hum", "the voice"],
  ["a ring that one finger pulls", "one finger"], ["a lever beside the knee", "a knee"], ["a pad that hangs beside the elbow", "an elbow"], ["a camera that follows the eyes", "the eyes"],
];

/* Things in towns and houses that one person needs and others use too. */
const RAMPS = [
  ["a door that opens by itself", ["library", "school", "museum"], "a visitor in a wheelchair", "somebody with a stroller", "somebody who carries boxes"],
  ["words under every film", ["museum", "school", "theater"], "a viewer who goes by eye", "somebody in a loud room", "somebody who is learning the language"],
  ["a lever in place of a round doorknob", ["library", "school", "hotel"], "a visitor who opens doors with an elbow", "somebody with full hands", "somebody with wet gloves"],
  ["a voice that names every stop", ["bus", "train"], "a rider who goes by ear", "somebody who reads a book", "somebody who is new in town"],
  ["a floor that comes down to the curb", ["bus"], "a rider in a wheelchair", "somebody with a stroller", "somebody with a heavy suitcase"],
  ["very large letters on its signs", ["station", "museum", "hospital"], "a visitor who sees little", "somebody who drives by", "somebody who left the glasses at home"],
  ["a faucet that starts by itself", ["school", "restaurant", "hotel"], "a guest with little strength in the hands", "somebody with paint on the hands", "a small child"],
  ["an elevator beside the stairs", ["station", "library", "theater"], "a visitor in a wheelchair", "somebody with a cart full of books", "somebody with a stroller"],
];

/* What could change, and why it doesn't help where it is wrong. */
const MORE = "More sockets on the controller", HALF = "The same parts at a lower price", ALOUD = "The game says its map aloud", SELF = "The game does one thing by itself", LIGHT = "The game shows each warning as a light",
  NEAR = "An arm that brings the stick nearer";
const MISS = {
  [MORE]: "The controller has sockets enough. Something else is missing.", [HALF]: "The price of the parts is not what stands in the way here.", [ALOUD]: "The map is not what stands in the way here.",
  [LIGHT]: "The warnings are not what stands in the way here.", [NEAR]: "This player reaches every part. Something else is missing.", [SELF]: "This player can work everything that the game asks for.",
};

/* Who is speaking: why one can tell, what is missing when it is chosen wrongly, and six sentences. */
const VOICES = [
  ["A maker who wants to sell it", "The words want you to buy it.", "A maker would want you to buy it. These words don't.", ["Order yours today.", "Now every game gets better!", "You will never want another one.", "Take it home tonight and win tomorrow.", "Your friends will want one too.", "It has never been so cheap."]],
  ["A player who uses it", "The words tell how it is to play with it.", "A player would tell how it is to play with it.", ["I laughed so much that I forgot the time.", "My thumbs hurt after an hour.", "I can play with my sister now.", "I waited three months for mine.", "At last I can run and jump at once.", "I still miss a button for my left foot."]],
  ["A museum that keeps it", "The words tell where the thing comes from and what is known about it.", "A museum would tell where the thing comes from and what is known about it.", ["Two of these boxes are known.", "It came to us with a letter from 1981.", "How many were sold is unknown.", "The label on its back gives the year 1979.", "A family gave it to us in 1996.", "It stands behind glass."]],
  ["A newspaper that tested it", "The words tell of a test that measures and compares.", "A newspaper that tests would measure it or compare it with others.", ["We used six pads for a week.", "In our test, two of five buttons stuck.", "We timed ten players with both pads.", "The box says 8 ounces, and our scale says 10.", "It came second of eight in our test.", "We gave each pad up to five points."]],
];

const FACTS = ["It has five buttons.", "The cable is six feet long.", "It weighs 9 ounces.", "It works with two consoles.", "It comes in gray.", "The stick is 2 inches high.", "It came out in October.", "It has a switch on its back."];
const SELLS = ["Nobody will beat you now.", "You deserve the best.", "Your friends will want one.", "Hurry and get yours today.", "Win more from day one.", "Every game gets more fun."];

const BOAST = [["It has 12 buttons", "the number of buttons"], ["It works with every game", "the games it works with"], ["Every large store has it", "the stores that have it"], ["It comes in four colors", "the colors"]];
const TROUBLE = [["The buttons are too small for my thumbs", "how small the buttons are"], ["The buttons at the back are too far away for me", "how far away the buttons are"], ["It slips out of my hand", "how badly it can be held"], ["My wrist hurts after half an hour", "how it feels after half an hour"]];

export default {
  lesson: "H10",
  title: "Left Out, Let In",
  grades: [6, 12],
  goals: [
    "Say for a controller whom it let in, whom it left out and who had to ask.",
    "Plan a controller layout for a player and name what stays out of reach.",
    "Show with a price how a controller can leave somebody out.",
    "Find the words in a text that show who is speaking and what that person wants.",
  ],
  questions: [
    {
      id: "whom-does-it-let-in", goal: 1, std: WHO, level: 1, points: 1, minutes: 1, family: "in",
      make(r) {
        const pick = r.sample(ALONE, 4), [part, how] = pick[0], say = h => `A player who works with ${h}`;
        return {
          ask: `All that a controller has is ${part}. Whom does it let in?`,
          choices: pick.map(p => say(p[1])), right: 0,
          slips: pick.map((p, i) => i ? `This controller has nothing that ${p[1]} could work.` : null),
          why: "A controller lets in whoever can give what it asks for.",
          again: say(ALONE.find(p => p[0] === part)[1]),
        };
      },
    },
    {
      id: "who-can-play", goal: 1, std: [...WHO, "7-8.IC.6"], level: 2, points: 2, minutes: 2, family: "in",
      make(r) {
        const all = [1, 2].flatMap(h => ["eye", "ear", "eye and ear"].map(by => ({ h, by })));
        for (;;) {
          const need = r.int(1, 2), clue = r.pick(["pictures", "sounds"]), by = clue === "pictures" ? "eye" : "ear", P = r.sample(all, 4), hands = n => n === 1 ? "one hand" : "two hands";
          const fits = P.map(p => p.h >= need && p.by.includes(by)), n = fits.filter(Boolean).length;
          if (n < 2 || n > 3) continue;
          return {
            ask: `A controller needs ${hands(need)}. The game gives its clues only as ${clue}. Which players can play the whole game as it is? Choose all.`,
            given: [["Player", "Plays with", "Follows a game by"], ...P.map((p, i) => [String(i + 1), hands(p.h), p.by])],
            choices: P.map((_, i) => `Player ${i + 1}`), rights: P.flatMap((_, i) => fits[i] ? [i] : []), keepOrder: true,
            slips: P.map((p, i) => fits[i] ? null : p.h < need ? "This player plays with one hand, and the controller needs two." : `This player goes by ${p.by}, and the clues are only ${clue}.`),
            why: `A player needs both: ${hands(need)} for the controller, and the ${by} for the clues.`,
            again: P.map((p, i) => [p, i]).filter(([p]) => !(need === 2 && p.h === 1) && (p.by === "eye and ear" || p.by === by)).map(([, i]) => `Player ${i + 1}`),
          };
        }
      },
    },
    {
      id: "who-had-to-ask", goal: 1, std: ["D2.His.3.6-8", "2-IC-21"], level: 1, points: 1, minutes: 1, family: "ask",
      make(r) {
        const asked = r.pick(["The maker builds one when a player writes.", "Its form says: No store has it, call us.", "An ad says at its end: We have others, write to us.", "The maker builds it after a talk with a family.", "It is made by hand for whoever sends a letter."]);
        const open = r.sample(["It lies in the box with the console.", "Every large store has it on a shelf.", "A catalog offers it to every home.", "It stands in the stores beside the other pads.", "It comes in one box with a game.", "Two of them come with every console."], 3);
        return {
          ask: "Four controllers were offered in four ways. For which one did a player have to ask the maker first?",
          choices: [asked, ...open], right: 0,
          slips: [null, ...open.map(() => "Nobody has to ask for this one. It is offered to everybody.")],
          why: "If no store has it and no box holds it, a player has to know about it and ask.",
          again: [asked, ...open].find(s => /writes|call us|write to us|talk|letter/.test(s)),
        };
      },
    },
    {
      id: "helps-others-too", goal: 1, std: ["2-IC-21", "6-8.IC.21", "SC.7.ET.3.1"], level: 3, points: 3, minutes: 3, family: "ramp",
      make(r) {
        const [thing, places, needs, a, b] = r.pick(RAMPS), place = r.pick(places);
        return {
          ask: `A ${place} gets ${thing}. ${cap(needs)} needs that. Name two other people whom it helps. What does it have in common with a controller with five large buttons?`,
          lines: 5, words: `It also helps ${a} and ${b}. Five large buttons let in players who work them with an arm or a foot, and others can play faster with them. In both cases, what one person needs makes things easier for others too.`,
          score: [[1, "Two other people whom it helps."], [1, "What one person needs makes things easier for others."], [1, "The large buttons let some players in, and others play faster or more easily with them."]],
          why: "A ramp at a curb helps in the same way. A wheelchair needs it, and a stroller rolls over it too.",
          again: [[needs, RAMPS.find(x => x[0] === thing)[2]]],
          few: "Eight things from daily life, each one checked by hand, in up to three places.",
        };
      },
    },
    {
      id: "out-of-reach", goal: 2, std: PLAN, level: 1, points: 1, minutes: 1, family: "count",
      make(r) {
        const s = r.int(14, 24), n = r.int(2, 6), m = n + r.int(2, 5);
        return {
          ask: `A controller has ${s} sockets. A player works ${n} parts, and each part does one thing. The game asks for ${m} things. How many things stay out of reach?`,
          number: m - n,
          slips: [[s - n, "That is how many sockets stay empty. Compare the parts with what the game asks for."], [s - m, "The sockets are enough. Compare the parts with what the game asks for."], [n, "That is how many things the player can do."], [m, "That is all that the game asks for. Some of it is in reach."]],
          work: [`${m} \u2212 ${n} = ${m - n}`],
          why: "The parts that a player works decide how much is in reach. The empty sockets don't help.",
          again: Array.from({ length: m }, (_, i) => i).filter(i => i >= n).length,
        };
      },
    },
    {
      id: "read-the-layout", goal: 2, std: PLAN, level: 2, points: 2, minutes: 2, family: "layout",
      make(r) {
        const things = ["Walk", ...r.sample(["Jump", "Grab", "Duck", "Throw", "Kick", "Pause", "Dive"], 3)], at = ["X1", ...r.sample(["A", "B", "X", "Y", "RT", "LT", "Menu"], 3)];
        const parts = ["stick", ...r.sample(["pedal", "large button", "puff", "lip switch", "elbow switch", "foot button"], 3)], miss = r.int(0, 3);
        const plug = at.map((s, i) => i !== miss ? s : i === 0 ? "X2" : r.pick(["LB", "RB", "View"]));
        return {
          ask: `The table shows what a game asks for. A player plugs in four parts: ${row(parts.map((p, i) => `the ${p} in ${plug[i]}`))}. What stays out of reach?`,
          given: [["In the game", ...things], ["Socket", ...at]],
          choices: things, right: miss,
          slips: things.map((_, i) => i === miss ? null : `The ${parts[i]} is in ${at[i]}, and that is the right socket for it.`),
          why: `Nothing is in ${at[miss]}. The ${parts[miss]} is in ${plug[miss]}, and this game has no use for that socket.`,
          again: things[at.findIndex(s => !plug.includes(s))],
        };
      },
    },
    {
      id: "which-change", goal: 2, std: PLAN, level: 2, points: 2, minutes: 2, family: "change",
      make(r) {
        const n = r.int(2, 7), k = r.int(1, n - 1), word = ["", "one", "two", "three", "four", "five", "six", "seven", "eight"];
        const [who, right, wrong] = r.pick([
          [`A player works ${word[n]} parts. The game asks for ${word[n + 1]} things, and each part does one of them.`, SELF, [MORE, HALF, ALOUD, NEAR, LIGHT]],
          [`A player works ${word[n]} parts and has the money for ${word[k]}. The game asks for ${word[n]} things.`, HALF, [MORE, ALOUD, NEAR, LIGHT]],
          ["A player works every button and goes by ear. The map of the game is only a picture.", ALOUD, [MORE, HALF, NEAR, LIGHT]],
          ["A player works every button and goes by eye. The warnings of the game are only sounds.", LIGHT, [MORE, HALF, NEAR, ALOUD]],
          ["A player works a stick with the chin. The stick stands a foot too far away.", NEAR, [MORE, HALF, ALOUD, LIGHT]],
        ]), T = [right, ...r.sample(wrong, 3)];
        return {
          ask: `${who} Which change lets this player reach the whole game?`,
          choices: T, right: 0, slips: T.map((t, i) => i ? MISS[t] : null),
          why: "First find what is missing: a part that the player can work, the money, the reach, or a game that speaks in the right way.",
          again: /asks for .*, and each/.test(who) ? SELF : /money/.test(who) ? HALF : /map/.test(who) ? ALOUD : /warnings/.test(who) ? LIGHT : NEAR,
        };
      },
    },
    {
      id: "is-it-a-switch", goal: 2, std: ["8.CSY.1"], level: 1, points: 1, minutes: 1, family: "word",
      make(r) {
        const T = [
          r.pick(["A tube that hears a puff", "A pedal that says on or off", "A pad that an elbow presses", "A button for the lower lip", "A button under a foot", "A pad that a head pushes"]),
          "A stick that moves in all directions",
          ...r.sample([["A list of parts and their sockets", "That is a layout."], ["A hole that a plug goes into", "That is a socket."], ["A cable with a plug on each end", "A cable connects. It says nothing by itself."], ["A stand that holds a controller", "A stand holds. It says nothing to the game."]], 2),
        ];
        return {
          ask: "Which of these is a switch, as people who plan layouts use the word?",
          choices: T.map(t => Array.isArray(t) ? t[0] : t), right: 0,
          slips: T.map((t, i) => i === 0 ? null : i === 1 ? "A stick says which way and how far. A switch says on or off." : t[1]),
          why: "A switch is a part that says on or off. It can be a button, a pedal or a puff.",
          again: T.map(t => Array.isArray(t) ? t[0] : t).find(t => /puff|pedal|presses|button|pushes/.test(t)),
          few: "Six switches and six pairs of other things make 36 versions.",
        };
      },
    },
    {
      id: "times-the-console", goal: 3, std: COST, level: 2, points: 2, minutes: 2, family: "ratio",
      make(r) {
        for (;;) {
          const p = 5 * r.int(9, 36), c = 10 * r.int(6, 40), v = p / c, near = v * 10 % 1;
          if (v < .15 || v > 2.6 || Math.abs(v - 1) < .15 || Math.abs(near - .5) < .12) continue;
          return {
            ask: `A controller for the feet costs ${usd(p)}. The console for it costs ${usd(c)}. How many times the price of the console is the price of the controller? Round to one decimal.`,
            number: round(v, 1), round: 1,
            slips: [[round(c / p, 1), "The prices were divided the other way around. The controller comes first."], [Math.abs(p - c), "That is the difference in dollars. Divide the two prices."]],
            work: [`${num(p)} ÷ ${num(c)} = ${text(v, Math.abs(v * 10 - Math.round(v * 10)) < 1e-9 ? 1 : 2)}`],
            why: v > 1 ? "The number is larger than 1, so the controller costs more than the console." : "The number is smaller than 1, so the controller costs less than the console.",
            again: 1 / (c / p),
          };
        }
      },
    },
    {
      id: "the-way-in", goal: 3, std: COST, level: 1, points: 1, minutes: 1, family: "sum",
      make(r) {
        const box = 5 * r.int(10, 26), k = r.int(3, 6), e = 5 * r.int(2, 9);
        return {
          ask: `A box with sockets costs ${usd(box)}. A player needs ${k} parts for it, and each part costs ${usd(e)}. What do the box and the parts cost together?`,
          number: box + k * e, unit: "dollars",
          slips: [[k * e, "The box itself is missing."], [box + e, "Only one part was counted."], [box, "The parts are missing. Without them, nothing is plugged in."]],
          work: [`${num(k)} × ${num(e)} = ${num(k * e)}`, `${num(box)} + ${num(k * e)} = ${num(box + k * e)}`],
          why: "What lets a player in is the box and all the parts that this player needs.",
          again: Array(k).fill(e).reduce((s, v) => s + v, box),
        };
      },
    },
    {
      id: "every-player", goal: 3, std: [...COST, "6-8.IC.21"], level: 3, points: 3, minutes: 3, family: "ratio",
      make(r) {
        for (;;) {
          const p = 10 * r.int(7, 24), c = 10 * r.int(8, 30), v = p / c;
          if (v < .5 || v > 2.2 || Math.abs(v - 1) < .12 || Math.abs(v * 10 % 1 - .5) < .1) continue;
          return {
            ask: `An ad says: "Our controller lets every player in." It costs ${usd(p)}. The console costs ${usd(c)}, and an ordinary controller comes with it. How can a player still be left out? Use numbers.`,
            lines: 4, words: `Whoever needs this controller pays ${num(c)} + ${num(p)} = ${usd(c + p)}. Other players pay ${usd(c)}, because their controller comes with the console. The controller alone costs ${text(v, 1)} times as much as the console. A player who can't pay that stays out, even if the controller fits.`,
            score: [[1, `A right number from both prices, such as ${usd(c + p)} together or ${text(v, 1)} times.`], [1, "Other players pay for the console alone."], [1, "Whoever can't pay for the controller is left out, even if it fits."]],
            why: "A price can leave somebody out just like a button that is too small.",
            again: [[round(v, 1), round((c + p) / c - 1, 1)]],
          };
        }
      },
    },
    {
      id: "who-is-speaking", goal: 4, std: ["RH.6-8.6"], level: 2, points: 2, minutes: 1, family: "voice",
      make(r) {
        const right = r.int(0, 3), [, why, , lines] = VOICES[right], [a, b] = r.sample(lines, 2);
        return {
          ask: `Somebody says about a controller: "${a} ${b}" Who is speaking?`,
          choices: VOICES.map(v => v[0]), right,
          slips: VOICES.map((v, i) => i === right ? null : v[2]), why,
          again: VOICES.find(v => v[3].includes(a) && v[3].includes(b))[0],
        };
      },
    },
    {
      id: "words-that-sell", goal: 4, std: ["RH.6-8.6", "D2.His.6.6-8"], level: 2, points: 2, minutes: 2, family: "words",
      make(r) {
        const facts = r.sample(FACTS, 3), sell = r.pick(SELLS), at = r.int(1, 3), all = [...facts.slice(0, at), sell, ...facts.slice(at)];
        return {
          ask: `A maker writes: "${all.join(" ")}" Which sentence shows best what the maker wants from the reader?`,
          choices: [sell, ...facts], right: 0,
          slips: [null, ...facts.map(() => "Anybody can check that. It tells what the thing is and not what the maker wants.")],
          why: "This sentence can't be checked. It speaks to the reader, so that the reader buys.",
          again: all.find(s => !FACTS.includes(s)),
        };
      },
    },
    {
      id: "two-sides", goal: 4, std: ["RH.9-10.6", "D2.His.6.6-8"], level: 3, points: 3, minutes: 3, family: "sides",
      make(r) {
        const [[a, na], [b, nb]] = r.sample(BOAST, 2), [t, nt] = r.pick(TROUBLE), p = 5 * r.int(6, 24);
        return {
          ask: `Two texts tell of one controller. The maker: "${a}. ${b}." A player: "${t}. It cost me ${usd(p)}." What does each text leave out? Why could that be?`,
          lines: 5, words: `The maker leaves out the price and ${nt}. The maker wants to sell it. The player leaves out ${na} and ${nb}. The player tells how it was to use it. Both can be true at the same time.`,
          score: [[1, "Something that the maker leaves out, such as the price."], [1, `Something that the player leaves out, such as ${na}.`], [1, "A reason: the maker wants to sell, and the player tells how it was to use it."]],
          why: "Each writer picks the details that fit what this writer wants.",
          again: [[na, BOAST.find(x => x[0] === a)[1]], [nb, BOAST.find(x => x[0] === b)[1]]],
        };
      },
    },
  ],
};
