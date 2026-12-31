// The questions of H19, First? Says Who?
//
// Most of the sources in them are made up, and each question says so. The patents are real.
// `again` is the answer worked out a second time, by another way than the one that made the answer.
import { text } from "./lib.mjs";

const GOALS = [
  "Judge a source by who made it, for whom, when, and how they know.",
  "Find the word that makes a claim about a first false or doubtful.",
  "Write a sentence that a source shows and no other source speaks against.",
  "Compare a paper of the time with a memory, and say what each is good for.",
];
// Things that a town may have had, and what people did there.
const TOWN = [["skate hall", "skated", "Oak Street"], ["puppet theater", "saw puppets", "Hill Road"], ["indoor pool", "swam", "Lake Street"], ["bowling hall", "bowled", "Elm Street"], ["climbing wall", "climbed", "Mill Road"], ["model train club", "ran trains", "Park Street"]];
const an = w => (/^[aeiou]/.test(w) ? "an " : "a ") + w;
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const day = (m, d) => `${MONTHS[m]} ${d}`, dollars = v => text(v) + " dollars";

export default {
  lesson: "H19",
  title: "First? Says Who?",
  grades: [6, 12],
  goals: GOALS,
  questions: [
    {
      id: "kind-of-source", family: "kinds", goal: 1, std: ["D2.His.13.6-8"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [thing] = r.pick(TOWN), y = r.int(1931, 1969), kind = r.int(0, 2), late = y + r.int(31, 54);
        const say = [
          ["A reporter writes about it for the paper of the next day.", "A visitor takes a photo at the door that morning.", "The owner signs the bill for the paint that week.", "A builder notes it in a diary that evening."],
          [`One of the builders tells about it in ${late}.`, `A visitor of that morning writes down in ${late} how it was.`, `The owner talks about it on the radio in ${late}.`],
          [`A writer who was born later puts it into a book of ${late}.`, `A web page of ${2011 + y % 13} sums up what old papers say.`, `Somebody who never saw it makes a poster for the town in ${late}.`],
        ];
        const source = r.pick(say[kind]), last = +(source.match(/(?:19|20)\d\d/) ?? [y])[0];
        const names = ["A paper of the time", "A memory", "A later text"], slips = ["It was made years later.", "A memory comes years later from somebody who was there.", "A later text comes from somebody who wasn't there."];
        return {
          ask: `Made up: ${an(thing)} opened in ${y}. ${source} Which kind of source is that?`,
          choices: names, right: kind, keepOrder: true, slips: slips.map((s, i) => i === kind ? null : s),
          why: ["It was made when the thing happened.", "It comes years later from somebody who was there.", "It comes from somebody who wasn't there and used other sources."][kind],
          again: last - y < 1 ? names[0] : /builders|visitor|owner/.test(source) ? names[1] : names[2],
        };
      },
    },
    {
      id: "choose-primary", family: "kinds", goal: 1, std: ["Analysis Skills 6-8, Research 4", "§113.20(c)(29)(F)"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const [thing] = r.pick(TOWN), y = r.int(1935, 1972), k = r.int(2, 3), later = y + r.int(33, 48);
        const yes = r.sample(["A photo that a visitor took that morning", "A ticket with the date of that day", `What a builder told in ${later}`, "A letter that the owner wrote that week"], k);
        const no = r.sample([["A web page that sums up old papers", "Its writer used the words of others."], ["A school book of today", "Its writer wasn't there."], [`A film of ${later} with actors`, "Actors play what others have told."], ["An encyclopedia page about the town", "It is put together from other sources."]], 5 - k);
        const list = r.shuffle([...yes.map(s => [s, null]), ...no]);
        return {
          ask: `Made up: ${an(thing)} opened in ${y}. Which of these are primary sources for that day? Choose all.`,
          choices: list.map(q => q[0]), rights: list.map((q, i) => q[1] ? -1 : i).filter(i => i >= 0), slips: list.map(q => q[1]),
          why: "A primary source comes from somebody who was there. That may be a paper of the time or a memory.",
          again: list.map(q => q[0]).filter(s => /visitor took|with the date|builder told|owner wrote/.test(s)),
        };
      },
    },
    {
      id: "good-for-what", goal: 1, std: ["D2.His.13.6-8", "D3.2.6-8"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const [thing, , street] = r.pick(TOWN), y = r.int(1938, 1966), late = y + r.int(35, 50);
        const all = [
          ["bill", `The bill for the paint, ${y}`, `What did the paint for the ${thing} cost?`, "A bill tells what was paid."],
          ["poster", `The poster for the opening, ${y}`, `At what time did the ${thing} open on the first day?`, "A poster tells day and hour."],
          ["builder", `What a builder told in ${late}`, `Why did the builders want the ${thing} on ${street}?`, "The memory of a builder tells reasons."],
          ["guide", "A travel guide of this year", `What do people say about the ${thing} today?`, "A new guide tells what people think now."],
        ], [key, right, ask, why] = r.pick(all), order = r.shuffle(all);
        return {
          ask: `Made up: a town has old papers about its ${thing}. Which source answers this question best? "${ask}"`,
          choices: order.map(q => q[1]), right: order.findIndex(q => q[0] === key), slips: order.map(q => q[0] === key ? null : q[3]),
          why, again: order.map(q => q[1]).find(s => ({ cost: /bill/, time: /poster/, "Why did": /builder/, today: /guide/ })[["cost", "At what time", "Why did", "today"].find(w => ask.includes(w)).replace("At what ", "")].test(s)) ?? right,
        };
      },
    },
    {
      id: "what-a-patent-shows", goal: 1, std: ["SS.912.A.1.2", "D2.His.13.6-8"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const [y, what] = r.pick([[1948, "a game with knobs and a picture tube"], [1981, "a key in the shape of a cross"], [1986, "an analog joystick for electronic games"], [1987, "a cross for the thumb, for Nintendo"], [1993, "a steering wheel that shakes"]]);
        const wrong = r.sample([[`Nobody in the world had the idea before ${y}`, "The inventor only had to swear to believe that. An older one may turn up."], [`Stores in the country sold it in ${y}`, "A patent describes an idea. Somebody has to build and sell it."], ["It worked better than all others of its time", "A patent compares nothing."], [`Many people in the country knew it in ${y}`, "The paper says nothing about who knew it."]], 3);
        const right = r.pick([`Somebody had written the idea down by ${y}`, `Somebody asked for rights to it by ${y}`]), order = r.shuffle([[right, null], ...wrong]);
        return {
          ask: `A U.S. patent of ${y} describes ${what}. What does this paper show for sure?`,
          choices: order.map(q => q[0]), right: order.findIndex(q => !q[1]), slips: order.map(q => q[1]),
          why: "A patent shows who asked for rights, when, and for what. It doesn't prove that nobody was earlier or that anybody bought it.",
          again: order.map(q => q[0]).find(s => /^Somebody/.test(s)),
        };
      },
    },
    {
      id: "open-question", goal: 2, std: ["Skills USII.d", "D3.2.6-8"], level: 2, points: 1, minutes: 1,
      make(r) {
        const say = r.pick([`A newspaper of ${r.int(1908, 1939)} says that`, "The town's web page says that", "A museum says that", "A sign at the door says that"]);
        const [thing, act] = r.pick([["the bridge on Elm Street", "to open for ships"], ["the school on Hill Road", "to teach by radio"], ["the pool in the park", "to heat its water"], ["the theater on Main Street", "to show films with sound"], ["the bus line to the lake", "to run on electricity"], ["the library on Second Street", "to lend out music"]]);
        const where = r.pick(["in the state", "in the country", "in the county"]), gap = r.int(0, 3), Thing = thing[0].toUpperCase() + thing.slice(1);
        const claim = [`${say} ${thing} was the first ${where}.`, `${say} ${thing} was the first ${act}.`, `${Thing} was the first ${where} ${act}.`, `${say} ${thing} was the first ${where} ${act}.`][gap];
        const names = ["First to do what?", "First where?", "Who says so?", "It answers all three"];
        return {
          ask: `This claim is made up. "${claim}" Which question does it leave open?`,
          choices: names, right: gap, keepOrder: true,
          slips: [`The claim says it: ${act}.`, `The claim says it: ${where}.`, `The claim says it: ${say.replace(/ says that$/, "").toLowerCase()}.`, `Ask again: ${names[gap] === names[3] ? "" : names[gap]}`].map((s, i) => i === gap ? null : s),
          why: gap === 3 ? "It says first to do what, where, and who says so." : "A claim about a first needs three answers: first to do what, where, and who says so.",
          again: !/first .*to (open|teach|heat|show|run|lend)/.test(claim) ? names[0] : !/in the (state|country|county)/.test(claim) ? names[1] : !/says that/.test(claim) ? names[2] : names[3],
        };
      },
    },
    {
      id: "shaky-word", goal: 2, std: ["RH.6-8.8", "§126.19(c)(9)(D)"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const y = r.int(1921, 1974), n = r.int(3, 9) * 100, m = r.int(11, 29) * 1000, [thing] = r.pick(TOWN);
        const [claim, source, right, others] = r.pick([
          [`Our ${thing} was the only one in the state in ${y}.`, `A map of ${y} shows two of them in the state.`, "only", ["state", "Our", "one"]],
          ["The owner of the pool invented the wave machine.", "The patent for the wave machine names another person.", "invented", ["machine", "owner", "pool"]],
          [`Everybody in town came to the concert of ${y}.`, `The paper of the next day counts ${n} guests, and ${text(m)} people lived there.`, "Everybody", ["concert", "town", "came"]],
          [`Our bakery sent the first cake by mail in ${y}.`, `An advertisement of ${y - r.int(2, 6)} from another state offers cakes by mail.`, "first", ["bakery", "mail", "cake"]],
          ["The lighthouse was always white.", `A photo of ${y} shows it with red stripes.`, "always", ["lighthouse", "white", "was"]],
          ["The old mill never stood still.", `A diary of ${y} tells of two weeks without water, when it stopped.`, "never", ["still", "stood", "mill"]],
          ["The test proved that the ball flies farthest in summer.", "The notes say that it was one throw on one day.", "proved", ["farthest", "ball", "summer"]],
          [`The slide of ${y} was the tallest in the country.`, `A photo of ${y - 1} shows a taller one in the next town.`, "tallest", ["country", "slide", "was"]],
        ]), order = r.shuffle([right, ...others]);
        return {
          ask: `This claim and this source are made up. The claim: "${claim}" The source: ${source} Which word makes the claim shaky?`,
          choices: order, right: order.indexOf(right), slips: order.map(w => w === right ? null : "The source says nothing against this word."),
          why: `The source speaks against "${right}". Without that word much of the claim can stay.`,
          again: order.find(w => /^(only|invented|everybody|first|always|never|proved|tallest)$/i.test(w)),
        };
      },
    },
    {
      id: "fact-judgment-taste", goal: 2, std: ["RH.6-8.8", "Skills USII.d"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const F = ["The Nintendo 64 came out in Japan in June 1996.", "The patent of 1987 names Ichiro Shirai.", "The tennis game was shown on October 18, 1958.", "The letter is dated December 2008."];
        const J = ["An older patent exists, so this one wasn't the first.", "Two papers agree, so the date is most likely right.", "The writer was there, so the letter can help us.", "The page has no date, so we need a second source."];
        const O = ["A stick is more fun than a cross.", "Old games look better than new ones.", "Shaking is the best thing about a controller.", "Blue controllers are nicer than black ones."];
        const extra = r.int(0, 2), rows = r.shuffle([F, J, O].flatMap((list, i) => r.sample(list, i === extra ? 2 : 1).map(s => [s, "FJO"[i]])));
        return {
          ask: "F is a fact that you can check, J is a judgment with a reason, and O is an opinion, a matter of taste. Write F, J or O.",
          table: [["Sentence", "F, J or O"], ...rows.map(q => [q[0], null])], blanks: rows.map(q => q[1]),
          score: [[1, "Finds the judgment, the one with a reason in it."], [1, "Tells the facts from the matters of taste."]],
          why: "A fact can be looked up. A judgment has a \"so\" in it that you can weigh. A matter of taste is neither right nor wrong.",
          again: rows.map(([s]) => /, so /.test(s) ? "J" : /fun|better|best|nicer/.test(s) ? "O" : "F"),
        };
      },
    },
    {
      id: "supported-sentence", family: "sentence", goal: 3, std: ["RH.9-10.9", "RH.11-12.9"], level: 3, points: 2, minutes: 2,
      make(r) {
        const [thing, did, street] = r.pick(TOWN), y = r.int(1931, 1964), m = r.pick(["March", "April", "May", "June", "October"]), late = y + r.int(41, 57), guide = r.int(2012, 2024);
        const given = [["Source", "What it says"], [`Newspaper, ${m} ${y}`, `${an(thing)[0].toUpperCase() + an(thing).slice(1)} opens on ${street}.`], [`A memory, told in ${late}`, `"We ${did} at another place in town before that."`], [`Town web page, ${guide}`, `"The first one in the whole state."`]];
        const list = [[`People ${did} on ${street} in ${y}`, null], [`The ${thing} was the first in the state`, "The memory tells of another place before it, and only the web page says so."], [`Nobody ${did} in town before ${y}`, "The memory speaks against it."], [`The ${thing} opened in ${late}`, "That is the year when the memory was told."]], order = r.shuffle(list);
        return {
          ask: "These three sources are made up. One source has to show a sentence, and no other source may speak against it. Which sentence can stand?",
          given, choices: order.map(q => q[0]), right: order.findIndex(q => !q[1]), slips: order.map(q => q[1]),
          why: `The newspaper of ${y} shows it, and the two others don't speak against it.`,
          again: `People ${given[2][1].match(/We (.+) at another/)[1]} on ${given[1][1].match(/on (.+)\./)[1]} in ${given[1][0].slice(-4)}`,
        };
      },
    },
    {
      id: "write-it", family: "sentence", goal: 3, std: ["RH.11-12.9", "D2.His.16.9-12"], level: 3, points: 3, minutes: 3,
      make(r) {
        const thing = r.pick(["folding kayak", "solar oven", "glow-in-the-dark kite", "rolling suitcase", "electric scooter"]), y = r.int(1961, 1988), older = y - r.int(2, 9), web = r.int(2012, 2024), [from, seen] = r.sample(["Ohio", "Maine", "Texas", "Oregon", "Florida"], 2), A = an(thing), Big = A[0].toUpperCase() + A.slice(1);
        return {
          ask: "These three sources are made up. Write one sentence that is true by them. One source has to show it, and no other source may speak against it. Name the source that shows it.",
          given: [["Source", "What it says"], [`Magazine, ${older}`, `A photo from ${seen} shows ${A}.`], [`Patent, ${y}`, `${Big}. The inventor is from ${from}.`], [`Company web page, ${web}`, `"We invented the ${thing} in ${y}."`]],
          lines: 4,
          words: `In ${older} somebody in ${seen} had ${A}, as a photo in a magazine shows. Another good one: A patent of ${y} for ${A} names an inventor from ${from}.`,
          score: [[1, "No source speaks against the sentence."], [1, "It says who or what, and where or when."], [1, "It names the source that shows it."]],
          why: `"Invented" and "first" don't work here, because the photo of ${older} is older than the patent.`,
          again: [[older < y ? 1 : 0, 1], [web > y ? 1 : 0, 1]],
        };
      },
    },
    {
      id: "first-where", goal: 2, std: ["Skills USII.d", "D3.2.6-8"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const same = r.chance(.6), aFirst = r.chance(), m = r.int(2, 5), n = r.int(7, 10);
        const pair = (month, first) => { const p = r.int(2, 12), q = p + r.int(2, 15); return first ? [day(month, p), day(month, q)] : [day(month, q), day(month, p)]; };
        const jp = pair(m, aFirst), us = pair(n, same ? aFirst : !aFirst);
        const names = ["Maker A was first in both countries", "Maker B was first in both countries", "A was first in Japan, B in the United States", "B was first in Japan, A in the United States"], right = same ? (aFirst ? 0 : 1) : aFirst ? 2 : 3;
        const time = s => MONTHS.indexOf(s.split(" ")[0]) * 40 + +s.split(" ")[1], j = time(jp[0]) < time(jp[1]) ? "A" : "B", u = time(us[0]) < time(us[1]) ? "A" : "B";
        return {
          ask: "Two made-up makers began to sell a controller that shakes in the same year. The table has the days. Which sentence is true?",
          given: [["Maker", "Japan", "United States"], ["A", jp[0], us[0]], ["B", jp[1], us[1]]],
          choices: names, right, keepOrder: true, slips: names.map((_, i) => i === right ? null : "Compare the two days in each column."),
          why: j === u ? `Maker ${j} has the earlier day in both columns.` : `In Japan maker ${j} was earlier, and in the United States maker ${u} was.`,
          again: j === u ? `Maker ${j} was first in both countries` : `${j} was first in Japan, ${u} in the United States`,
        };
      },
    },
    {
      id: "years-between", goal: 4, std: ["D2.His.13.6-8"], level: 1, points: 1, minutes: 1,
      make(r) {
        const y = r.int(1971, 1989), z = r.int(2008, 2025), who = r.pick(["One of its makers", "The person who drew it", "Somebody who tested it", "The first person who bought it"]), what = r.pick(["A made-up game", "A made-up controller", "A made-up handheld game"]);
        let k = 0; for (let v = y; v < z; v++) k++;
        return {
          ask: `${what} came out in ${y}. ${who} tells about it in ${z}. How many years lie between the thing and the memory?`,
          number: z - y, slips: [[z - y + 1, "The first year was counted too."], [z - y - 10, "Ten years got lost in the subtraction."], [z - y + 10, "Ten years too many came out of the subtraction."]],
          why: "Take the earlier year from the later one. The more years, the more a memory may have changed.", work: [`${z} - ${y} = ${z - y}`],
          again: k,
        };
      },
    },
    {
      id: "contract-in-all", family: "contract", goal: 4, std: ["D3.2.6-8"], level: 2, points: 2, minutes: 2,
      make(r) {
        const a = r.nice.step(20000, 60000, 5000), b = a + r.nice.step(10000, 30000, 5000), n = r.int(3, 6);
        let sum = 0; for (let i = 0; i < n + 2; i++) sum += i < 2 ? a : b;
        return {
          ask: `A made-up contract asks for ${dollars(a)} at once and ${text(a)} a year later. Then come ${text(b)} a year for ${["three", "four", "five", "six"][n - 3]} years. How many dollars is that in all?`,
          number: 2 * a + n * b, slips: [[a + n * b, "One of the first two payments was left out."], [2 * a + b, "The later payment comes more than once."], [(n + 2) * a, "The later payments are larger than the first two."]],
          why: "Add the first two payments and all the later ones.", work: [`2 × ${text(a)} + ${n} × ${text(b)} = ${text(2 * a)} + ${text(n * b)}`, `${text(2 * a)} + ${text(n * b)} = ${text(2 * a + n * b)}`],
          again: sum,
        };
      },
    },
    {
      id: "contract-and-memory", family: "contract", goal: 4, std: ["RH.9-10.9", "D2.His.16.9-12"], level: 3, points: 2, minutes: 2,
      make(r) {
        const a = r.nice.step(35000, 70000, 5000), b = a + r.nice.step(10000, 30000, 5000), n = r.int(5, 7), pay = Array.from({ length: n }, (_, i) => i < 2 ? a : b);
        const names = ["The first two", "The first three", "The last two", "All of them"], sums = [2 * a, 2 * a + b, 2 * b, 2 * a + (n - 2) * b], right = r.int(0, 3), told = sums[right];
        return {
          ask: `A made-up contract has ${["five", "six", "seven"][n - 5]} payments. The first two are ${dollars(a)} each, and all the others are ${text(b)} each. Forty years later somebody remembers ${dollars(told)}. Which payments make that sum?`,
          choices: names, right, keepOrder: true, slips: names.map((s, i) => i === right ? null : `${s === "All of them" ? "All together make" : `${s} make`} ${dollars(sums[i])}.`),
          why: "Add the payments up, step by step. A wrong number for the whole can be a right number for a part.",
          again: names[[pay.slice(0, 2), pay.slice(0, 3), pay.slice(-2), pay].findIndex(p => p.reduce((s, v) => s + v, 0) === told)],
        };
      },
    },
    {
      id: "diary-and-memory", goal: 4, std: ["Grades 9-12 practice A.3", "D2.His.13.6-8"], level: 3, points: 3, minutes: 3,
      make(r) {
        const [thing] = r.pick(TOWN), y = r.int(1934, 1968), years = r.int(38, 55), [wet, dry] = r.pick([["a rainy", "a sunny"], ["a snowy", "a warm"], ["a windy", "a calm"]]), [d1, d2] = r.sample(["Monday", "Tuesday", "Wednesday", "Thursday", "Saturday"], 2), more = r.pick(["a band that played", "free lemonade for all", "a dog that ran in"]);
        return {
          ask: `Made up: a diary of ${y} says that the ${thing} opened that day, ${wet} ${d1}. In ${y + years} a guest of that day remembers ${dry} ${d2}, and ${more}. What is each of the two sources good for? Which one do you believe about the weekday, and why?`,
          lines: 5,
          words: `The diary was written on that day, so I believe it about the weekday and the weather. After ${years} years a guest can mix up two days. The memory is still good for things that the diary leaves out, such as ${more}.`,
          score: [[1, "Says that the diary is good for the day or the weather, because it was written then."], [1, "Says that the memory can tell something that the diary leaves out."], [1, "Chooses one of them for the weekday and gives a reason."]],
          why: "A paper of the time is strong for days and numbers. A memory can tell what nobody wrote down.",
          again: [[y + years - y, years], [d1 === d2 ? 1 : 0, 0]],
        };
      },
    },
  ],
};
