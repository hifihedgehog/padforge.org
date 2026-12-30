// The questions of E08, Mixing Light.
//
// Nobody needs to see a color for them: every color stands as a word or as its numbers.
// The questions of a family give each other's answers away, so a form has one of them.
// `again` is the answer worked out a second time, by another way. check.mjs compares the two.
import { round, text } from "./lib.mjs";

const LIGHTS = ["red", "green", "blue"], ALL = [0, 1, 2], PARTS = { red: [1, 0, 0], green: [0, 1, 0], blue: [0, 0, 1], yellow: [1, 1, 0], magenta: [1, 0, 1], cyan: [0, 1, 1], white: [1, 1, 1], black: [0, 0, 0] };
const name = c => Object.keys(PARTS).find(n => PARTS[n].every((v, i) => v === (c[i] > 0 ? 1 : 0)));
const times = (a, b) => a.map((v, i) => v * b[i]), plus = (a, b) => a.map((v, i) => Math.max(v, b[i])), parts = n => LIGHTS.filter((_, i) => PARTS[n][i]);
const and = a => a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a.at(-1), big = s => s[0].toUpperCase() + s.slice(1), tell = c => `(${c.join(", ")})`;
// The light that is missing from white names the mix of the other two.
const WITHOUT = { red: "cyan", green: "magenta", blue: "yellow" };
const HEX = "0123456789ABCDEF", hex = n => HEX[n >> 4] + HEX[n % 16];
// Three whole differences whose distance is a whole number too. They are small enough to square by hand.
const EXACT = (() => { const o = []; for (let a = 4; a <= 30; a++) for (let b = a; b <= 30; b++) for (let c = b; c <= 30; c++) { const d = Math.sqrt(a * a + b * b + c * c); if (Number.isInteger(d) && a + b + c > d + 5) o.push([a, b, c, d]); } return o; })();
// Another color that is off by these differences, up or down, inside 0 to 255.
const near = (r, c, off) => c.map((v, i) => v + off[i] > 255 ? v - off[i] : v - off[i] < 0 ? v + off[i] : v + r.pick([-1, 1]) * off[i]);

const LOOKS = ["MS-PS4-2", "MS.PS4.B", "SC.7.P.10.2"], PERCENT = ["6.RP.A.3c", "MA.6.AR.3.4", "§111.26(b)(5)(B)", "7.CE.2"], CODES = ["2-DA-07", "6-8.DA.7", "CSP DAT-1.A"], SPACE = ["8.G.B.7", "8.G.B.8", "NY-8.G.7", "MA.8.GR.1.1", "8.MG.4"];

export default {
  lesson: "E08",
  title: "Mixing Light",
  grades: [6, 8],
  goals: [
    "Predict the color that two or three lights make together.",
    "Explain with a model what a colored sheet sends back in colored light.",
    "Write a color as percents, as numbers from 0 to 255 and as a hex code.",
    "Measure how far apart two colors are with the Pythagorean theorem.",
  ],
  questions: [
    {
      id: "two-lights", goal: 1, std: ["§127.190(d)(1)(B)", "1.1.d"], level: 1, points: 1, minutes: 1, family: "mix",
      make(r) {
        const [i, j] = r.sample(ALL, 2), k = 3 - i - j, [a, b] = [LIGHTS[i], LIGHTS[j]], mix = plus(PARTS[a], PARTS[b]);
        return {
          ask: `${big(a)} light and ${b} light, both at 255, fall on a white spot. What color is it?`,
          ...r.options(name(mix), [
            [name(plus(PARTS[a], PARTS[LIGHTS[k]])), `That takes ${a} light and ${LIGHTS[k]} light.`],
            [name(plus(PARTS[b], PARTS[LIGHTS[k]])), `That takes ${b} light and ${LIGHTS[k]} light.`],
            ["white", `White needs ${LIGHTS[k]} light too.`],
            ["black", "The spot is black only when all three lights are off."],
            [a, `One light does not cover the other. The ${b} light adds to it.`],
            ...(k === 2 ? [["brown", "This is what red paint and green paint make. Paint takes light in. Light adds."]] : []),
          ]),
          why: `Light adds. ${big(a)} light and ${b} light both come back from the spot, and that looks ${name(mix)}.`,
          again: WITHOUT[LIGHTS[k]],
        };
      },
    },
    {
      id: "which-lights", goal: 1, std: ["§127.190(d)(1)(B)", "1.1.d"], level: 1, points: 1, minutes: 1, family: "mix",
      make(r) {
        // A spot in the color of one light asks for the two others, so that every version has two right answers.
        const n = r.pick(["yellow", "magenta", "cyan", "red", "green", "blue"]), c = PARTS[n], one = parts(n).length === 1, right = i => one ? !c[i] : !!c[i];
        return {
          ask: `A spot on a white wall looks ${n}. Which lights ${one ? "are missing there" : "fall on it"}? Choose all.`,
          few: "Six colors are made of one or two lights, and each is one question.",
          choices: LIGHTS.map(l => `${big(l)} light`), rights: ALL.filter(right), keepOrder: true,
          slips: LIGHTS.map((l, i) => right(i) ? null : one ? `Without ${l} light, no light would fall there at all.` : `With ${l} light too, the spot would look ${name(plus(c, PARTS[l]))}.`),
          why: parts(n).length > 1 ? `${big(and(parts(n)))} light together look ${n}.` : `${big(n)} light alone looks ${n}. Any other light would change the color.`,
          again: LIGHTS.filter(l => one ? l !== n : WITHOUT[l] !== n).map(l => `${big(l)} light`),
        };
      },
    },
    {
      id: "paint-and-light", goal: 1, std: LOOKS.slice(0, 2), level: 3, points: 2, minutes: 2, family: "mix",
      make(r) {
        const [a, b, paint] = r.pick([["Red", "green", "a dark brown"], ["Blue", "green", "a dark blue-green"], ["Red", "blue", "a dark purple"], ["Yellow", "blue", "a dark green"], ["Magenta", "green", "a dark gray"], ["Cyan", "red", "a dark gray"]]), mix = name(plus(PARTS[a.toLowerCase()], PARTS[b]));
        return {
          ask: `${a} paint and ${b} paint make ${paint}. ${a} light and ${b} light make a bright ${mix}. Why does mixed paint get darker and mixed light get brighter?`,
          few: "It is one idea. Only the two colors change.",
          words: "Each paint takes light in. Two paints take in more than one, so less light comes back to the eye. Each lamp gives light. Two lamps give more than one, so more light comes back to the eye.",
          score: [[1, "Paint takes light in, so two paints send back less."], [1, "Light adds, so two lamps send more to the eye."]],
          why: "Paint takes light away. A lamp adds light.",
          again: [[mix, WITHOUT[b] === a.toLowerCase() ? "white" : WITHOUT[LIGHTS.find(l => l !== a.toLowerCase() && l !== b)]]],
        };
      },
    },
    {
      id: "sheet-in-light", goal: 2, std: LOOKS, level: 2, points: 1, minutes: 1, family: "sheet",
      make(r) {
        const all = ["white", "red", "green", "blue", "yellow"].flatMap(s => ["red", "green", "blue", "yellow"].map(l => [s, l])), [s, l] = r.pick(all), c = times(PARTS[l], PARTS[s]), right = name(c), out = parts(l).filter((_, i) => !PARTS[s][LIGHTS.indexOf(parts(l)[i])]);
        return {
          ask: `A ${s} sheet of paper lies in ${l} light. What does it look like?`,
          ...r.options(right, [
            [s, `It looks ${s} in white light. Here it gets nothing but ${l} light.`],
            [l, `The sheet takes in the ${and(out)} light. It can't look ${l}.`],
            ["black", `The sheet sends back ${right} light, so it isn't black.`],
            [name(plus(PARTS[l], PARTS[s])), "This counts the sheet as a lamp. A sheet makes no light."],
            ["magenta", "Magenta needs red light and blue light."],
            ["cyan", "Cyan needs green light and blue light."],
          ]),
          why: right === "black" ? `A ${s} sheet sends back only ${and(parts(s))} light. It takes in the ${l} light, and nothing comes back.` : `A ${s} sheet sends back ${and(parts(s))} light. Of the ${l} light, ${and(parts(right))} comes back.`,
          // What falls on the sheet, without what the sheet takes in.
          again: name(PARTS[l].map((v, i) => v && !out.includes(LIGHTS[i]) ? 1 : 0)),
        };
      },
    },
    {
      id: "sheet-model", goal: 2, std: LOOKS, level: 2, points: 2, minutes: 2,
      make(r) {
        const s = r.pick(["red", "green", "blue", "yellow"]), c = r.sample([40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240], 3), back = times(c, PARTS[s]);
        return {
          ask: `In our model a sheet sends back all of a light, times 1, or nothing of it, times 0. A ${s} sheet lies in this light. How much comes back?`,
          table: [["Light", "The lamp sends", "The sheet sends back"], ...LIGHTS.map((l, i) => [big(l), text(c[i]), null])],
          blanks: back.map(v => ({ answer: v })),
          score: [[1, `${big(and(parts(s)))} light comes back in full.`], [1, "The other numbers are 0."]],
          why: `A ${s} sheet sends back ${and(parts(s))} light and takes in ${and(LIGHTS.filter(l => !parts(s).includes(l)))} light.`,
          work: LIGHTS.map((l, i) => `${big(l)}: ${c[i]} \u00d7 ${PARTS[s][i]} = ${back[i]}`),
          again: LIGHTS.map((l, i) => parts(s).includes(l) ? c[i] : 0),
        };
      },
    },
    {
      id: "mystery-sheet", goal: 2, std: LOOKS, level: 3, points: 2, minutes: 2,
      make(r) {
        const s = r.pick(["yellow", "magenta", "cyan", "yellow", "magenta", "cyan", "white", "red", "green", "blue"]), seen = LIGHTS.map((l, i) => PARTS[s][i] ? l : "black"), gone = LIGHTS.filter(l => !parts(s).includes(l));
        return {
          ask: "A sheet looks like this in three lights. What color is it in white light?",
          given: [["In red light", "In green light", "In blue light"], seen],
          ...r.options(s, [
            ...Object.keys(PARTS).filter(n => n !== s && n !== "black").map(n => { const d = LIGHTS.find((_, i) => PARTS[n][i] !== PARTS[s][i]), i = LIGHTS.indexOf(d); return [n, PARTS[n][i] ? `A ${n} sheet would look ${d} in ${d} light.` : `A ${n} sheet would look black in ${d} light.`]; }),
            ["black", "A black sheet would look black in all three lights."],
          ]),
          why: `It sends back ${and(parts(s))} light${gone.length ? ` and takes in ${and(gone)} light` : ""}. In white light it looks ${s}.`,
          again: gone.length === 0 ? "white" : gone.length === 1 ? WITHOUT[gone[0]] : seen.find(q => q !== "black"),
        };
      },
    },
    {
      id: "why-black", goal: 2, std: LOOKS, level: 3, points: 3, minutes: 3, family: "sheet",
      make(r) {
        const [s, l] = r.pick([["red", "green"], ["red", "blue"], ["green", "red"], ["green", "blue"], ["blue", "red"], ["blue", "green"], ["yellow", "blue"], ["blue", "yellow"]]);
        return {
          ask: `A ${s} sheet of paper looks black in ${l} light. Explain why. Use the words \u201creflect\u201d and \u201cabsorb\u201d.`,
          few: "Only eight pairs of a sheet and a light from the lesson give black.",
          words: `A ${s} sheet reflects only ${and(parts(s))} light. ${big(l)} light has none of it. The sheet absorbs the ${l} light, so nothing comes back to the eye.`,
          score: [[1, `The sheet reflects only ${and(parts(s))} light.`], [1, `It absorbs the ${l} light.`], [1, "No light comes back to the eye, so it looks black."]],
          why: "Black is what the eye calls a spot that sends no light.",
          again: [[name(times(PARTS[s], PARTS[l])), "black"]],
        };
      },
    },
    {
      id: "percent-to-number", goal: 3, std: PERCENT, level: 2, points: 2, minutes: 2, family: "percent",
      make(r) {
        const p = r.pick([4, 12, 15, 16, 24, 25, 28, 32, 35, 36, 44, 45, 48, 52, 55, 56, 64, 65, 68, 72, 75, 76, 84, 85, 88, 92, 95, 8, 5, 96, 22, 34, 38, 42, 46, 58, 62, 66, 74, 78, 82, 86]), v = 255 * p / 100;
        return {
          ask: `A light is set to ${p} percent. 100 percent is 255. Which number is ${p} percent? Round to a whole number.`,
          number: v, round: 0,
          slips: [
            [p, `This is the percent. 100 percent is 255, so ${p} percent is a larger number.`],
            [round(100 * p / 255), "Here 255 was the divisor. Take the percent of 255."],
            [255 - round(v), "This is what is left up to 255."],
          ],
          why: `${p} percent of 255 is ${p} hundredths of 255.`,
          work: [`255 \u00f7 100 = 2.55`, `2.55 \u00d7 ${p} = ${text(v, Number.isInteger(v) ? 0 : Number.isInteger(+(v * 10).toFixed(6)) ? 1 : 2)}`, `Rounded: ${round(v)}`],
          again: 255 - 255 * (100 - p) / 100,
        };
      },
    },
    {
      id: "number-to-percent", goal: 3, std: ["NY-6.RP.3", ...PERCENT.slice(1)], level: 2, points: 2, minutes: 2, family: "percent",
      make(r) {
        const n = r.pick(Array.from({ length: 240 }, (_, i) => i + 10).filter(v => Math.abs(v - 127.5) > 5 && Math.abs(v / 2.55 % 1 - .5) > .05)), v = n / 255 * 100, l = r.pick(LIGHTS);
        return {
          ask: `The ${l} light of a color is set to ${n}. 255 is 100 percent. What percent is ${n}? Round to a whole percent.`,
          number: v, round: 0, unit: "percent",
          slips: [
            [n, "This is the number. 255 is 100 percent, so the percent is smaller."],
            [round(255 / n * 100), "The two numbers were divided the wrong way around."],
            [100 - round(v), "This is what is left up to 100 percent."],
          ],
          why: `Divide ${n} by 255. That gives the part, and times 100 it is the percent.`,
          work: [`${n} \u00f7 255 \u2248 ${text(n / 255, 3)}`, `Times 100 and rounded: ${round(v)} percent`],
          again: 100 - (255 - n) / 2.55,
        };
      },
    },
    {
      id: "hex-part", goal: 3, std: CODES, level: 2, points: 2, minutes: 2,
      make(r) {
        const a = r.int(2, 15), b = r.pick(ALL.concat(3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15).filter(v => v !== a)), n = 16 * a + b, h = hex(n), l = r.pick(LIGHTS), said = d => HEX[d] === String(d) ? String(d) : `${HEX[d]} is ${d}`;
        const slips = [[a + b, "The two digits were added. The left one counts sixteens."], [10 * a + b, a < 10 && b < 10 ? "This reads the two digits as an ordinary number. The left one counts sixteens." : "The left digit was counted as tens. It counts sixteens."], [16 * b + a, "The two digits were swapped. The left one counts sixteens."]];
        return {
          ask: `In the hex code of a color, the part for ${l} is ${h}. The left digit counts sixteens, and the letters A to F are 10 to 15. Which number from 0 to 255 is ${h}?`,
          number: n, slips: slips.filter((s, i) => s[0] !== n && slips.findIndex(q => q[0] === s[0]) === i),
          why: `${h} is ${a} sixteens and ${b}.`,
          work: [...[a, b].filter(d => d > 9).map(d => said(d)), `16 \u00d7 ${a} = ${16 * a}`, `${16 * a} + ${b} = ${n}`],
          again: parseInt(h, 16),
        };
      },
    },
    {
      id: "hex-code", goal: 3, std: CODES, level: 1, points: 1, minutes: 1,
      make(r) {
        const c = r.sample([0, 51, 102, 153, 204, 255], 3), code = q => q.map(hex).join(""), [x, y, z] = c, low = [...c].sort((p, q) => p - q);
        return {
          ask: `In hex, ${low.map(v => `${v} is ${hex(v)}`).join(", ").replace(/, ([^,]*)$/, " and $1")}. Which hex code is ${tell(c)}?`,
          ...r.options(code(c), [
            [code([z, y, x]), "Here blue stands first. A code starts with red."],
            [code([y, x, z]), "Red and green are swapped."],
            [code([x, z, y]), "Green and blue are swapped."],
            [code([y, z, x]), "The three parts are in the wrong places. The order is red, green, blue."],
          ]),
          why: `The code has two digits for each light, in the order red, green, blue: ${hex(x)}, ${hex(y)}, ${hex(z)}.`,
          again: (x * 65536 + y * 256 + z).toString(16).toUpperCase().padStart(6, "0"),
        };
      },
    },
    {
      id: "which-line", goal: 4, std: SPACE, level: 1, points: 1, minutes: 1,
      make(r) {
        const [a, b, c] = r.sample([5, 10, 12, 15, 18, 20, 24, 25, 30, 35, 40, 45], 3), d = Math.hypot(a, b, c);
        const lines = [
          [`$d^2 = ${a}^2 + ${b}^2 + ${c}^2$`, Math.sqrt(a * a + b * b + c * c), null],
          [`$d = ${a} + ${b} + ${c}$`, a + b + c, "This is the way along the edges of the box. The straight line is shorter."],
          [`$d = ${a}^2 + ${b}^2 + ${c}^2$`, a * a + b * b + c * c, "The square root is missing. The sum of the squares is $d^2$."],
          [`$d = \\sqrt{${a} + ${b} + ${c}}$`, Math.sqrt(a + b + c), "The differences have to be squared before they are added."],
        ];
        return {
          ask: `Two colors differ by ${a} in red, ${b} in green and ${c} in blue. Which line gives their distance $d$?`,
          choices: lines.map(l => l[0]), right: 0, slips: lines.map(l => l[2]),
          why: "The three differences are the edges of a box, and the distance is its longest diagonal. So $d^2$ is the sum of their squares.",
          again: lines.find(l => Math.abs(l[1] - d) < 1e-9)[0],
        };
      },
    },
    {
      id: "distance", goal: 4, std: SPACE, level: 2, points: 3, minutes: 3,
      make(r) {
        const e = r.pick(EXACT), off = r.shuffle(e.slice(0, 3)), t = r.sample([0, 51, 77, 102, 128, 153, 179, 204, 230, 255], 3), m = near(r, t, off);
        return {
          ask: `The target is the color ${tell(t)}. A team made ${tell(m)}. Find the three differences and the distance.`,
          table: [["Light", "Red", "Green", "Blue", "Distance"], ["Off by", null, null, null, null]],
          blanks: [...off, e[3]].map(v => ({ answer: v })),
          score: [[1, "The three differences are right."], [2, "The distance follows from the student's differences. 1 point if only the square root is missing."]],
          why: "Square the three differences, add them, and take the square root.",
          work: [`Differences: ${off.join(", ")}`, `$d^2 = ${off.map(v => `${v}^2`).join(" + ")} = ${off.map(v => text(v * v)).join(" + ")} = ${text(e[3] ** 2)}$`, `$d = \\sqrt{${text(e[3] ** 2)}} = ${e[3]}$`],
          // Across the floor of the box, then up.
          again: [...t.map((v, i) => Math.abs(v - m[i])), Math.hypot(Math.hypot(t[0] - m[0], t[1] - m[1]), t[2] - m[2])],
        };
      },
    },
    {
      id: "closer", goal: 4, std: SPACE, level: 3, points: 2, minutes: 2,
      make(r) {
        // One team is off in all three lights, the other in one light only, by less than the sum and more than the distance.
        const off = r.sample([10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30], 3), sum = off[0] + off[1] + off[2], far = Math.hypot(...off), one = r.int(Math.ceil(far) + 2, sum - 3);
        const three = LIGHTS.map((l, i) => `${off[i]} in ${l}`), single = `${one} in ${r.pick(LIGHTS)} only`, first = r.chance(), [A, B] = first ? [and(three), single] : [single, and(three)], x = first ? "A" : "B", y = first ? "B" : "A", say = v => text(v, 1);
        return {
          ask: `Team A is off by ${A}. Team B is off by ${B}. Which team is closer to the target color, and why? Distances are rounded to one decimal place.`,
          ...r.options(`Team ${x}. Its distance is ${say(far)}.`, [
            [`Team ${y}. Its distance is ${say(one)}.`, `The distance of team ${y} is right, but it is the larger one.`],
            [`Team ${y}. Its sum is ${one}.`, "The differences were added. That is the way along the edges of the box."],
            [`Team ${x}. Its sum is ${sum}.`, "The team is right, but the sum of the differences is no distance."],
          ]),
          why: `Team ${x} is ${say(far)} from the target, team ${y} is ${say(one)}. The smaller distance is closer.`,
          work: [`Team ${x}: $\\sqrt{${off.map(v => `${v}^2`).join(" + ")}} = \\sqrt{${text(off.reduce((s, v) => s + v * v, 0))}} \\approx ${say(far)}$`, `Team ${y}: only one light is off, by ${one}, so the distance is ${one}.`],
          // Across the floor of the box, then up.
          again: (() => { const d = Math.hypot(Math.hypot(off[0], off[1]), off[2]); return d < one ? `Team ${x}. Its distance is ${d.toFixed(1)}.` : "the other team"; })(),
        };
      },
    },
  ],
};
