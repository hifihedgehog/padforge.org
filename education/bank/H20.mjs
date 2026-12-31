// The questions of H20, Who Owns a Shake?
//
// Every claim, case and sum in them is made up, and each question says so. The rules are the real ones:
// a claim covers a thing that has every part on its list, the right ends 20 years after the first filing,
// and a later claim gets the date of an older text only if that text describes the thing.
// `again` is the answer worked out a second time, by another way than the one that made the answer.
import { text } from "./lib.mjs";

const GOALS = [
  "Say what a patent gives an inventor, what it asks for in return, and when it ends.",
  "Compare two patent claims part by part, and decide which things they cover.",
  "Settle a dispute in writing, and name the strongest reason of each side.",
  "Add up what was paid in a case, and explain why two counts differ.",
];
// A thing, four parts that a claim can ask for, and three parts that no claim asks for.
const THINGS = [
  ["desk lamp", ["a battery", "a light sensor", "a folding arm", "a table clip"], ["a mirror", "a clock", "a pen cup"]],
  ["umbrella", ["a folding handle", "a button", "a small lamp", "a wrist strap"], ["a whistle", "a mirror", "a hook"]],
  ["bottle", ["a straw", "a filter", "a screw lid", "a finger loop"], ["a cup", "a mirror", "a clock"]],
  ["alarm clock", ["a bell", "a lamp", "a shaking motor", "a nap button"], ["a radio", "a mirror", "a calendar"]],
  ["desk fan", ["a motor", "a battery", "a timer", "a table clamp"], ["a lamp", "a mirror", "a hook"]],
  ["bike lock", ["a steel cable", "a number ring", "a bell", "a frame hook"], ["a lamp", "a horn", "a mirror"]],
  ["lunch box", ["a second lid", "a cold pack", "a strap", "a fork slot"], ["a mirror", "a clock", "a cup"]],
  ["desk chair", ["a turning seat", "a footrest", "a lamp", "a bag hook"], ["a cup holder", "a bell", "a timer"]],
  ["backpack", ["a rain cover", "a small lamp", "a steel frame", "a hip belt"], ["a whistle", "a mirror", "a cup holder"]],
];
const an = w => (/^[aeiou]/.test(w) ? "an " : "a ") + w, list = a => `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`, upper = s => s[0].toUpperCase() + s.slice(1);
const the = p => p.replace(/^an? /, "the "), dollars = v => text(v) + " dollars", MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export default {
  lesson: "H20",
  title: "Who Owns a Shake?",
  grades: [9, 12],
  goals: GOALS,
  questions: [
    {
      id: "what-a-patent-gives", goal: 1, std: ["D2.Eco.9.9-12", "12.2.3"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [thing, parts] = r.pick(THINGS), part = r.pick(parts), verb = r.pick(["making", "selling", "using"]);
        const order = r.shuffle([[`Stop others from ${verb} it for a limited time`, null], [`Stop others from ${verb} it for all time`, "The right ends 20 years after the first filing."], ["Build and sell it, whatever other patents say", "An older patent may cover a part of it."], ["Keep secret from everybody how it works", "The patent explains it, and everybody can read that."]]);
        return {
          ask: `What does a patent for ${an(thing)} with ${part} let its owner do?`,
          choices: order.map(q => q[0]), right: order.findIndex(q => !q[1]), slips: order.map(q => q[1]),
          why: "A patent is a right to stop others, and it has an end. It is no permission to build.",
          again: order.map(q => q[0]).find(s => /^Stop others/.test(s) && !/all time/.test(s)),
        };
      },
    },
    {
      id: "when-it-ends", goal: 1, std: ["D2.Eco.9.9-12"], level: 2, points: 1, minutes: 1,
      make(r) {
        const y = r.int(1996, 2019), g = r.int(2, 4), f = g + r.int(1, 3);
        let end = y; for (let k = 0; k < 20; k++) end++;
        return {
          ask: `A made-up patent was filed in ${y} and granted in ${y + g}. A second one of ${y + f} uses the date of the first one. By the rule of 20 years, in which year do both end?`,
          number: y + 20, plain: true, slips: [[y + g + 20, "The 20 years begin with the filing, and the grant comes later."], [y + f + 20, "The second patent uses the date of the first one."], [y + 10, "Ten years are missing."]],
          why: "The 20 years begin on the day of the first filing. A later patent with that date ends on the same day.", work: [`${y} + 20 = ${y + 20}`],
          again: end,
        };
      },
    },
    {
      id: "the-deal", goal: 1, std: ["9-12.IC.28", "3A-IC-28"], level: 1, points: 2, minutes: 1.5,
      make(r) {
        const O = ["The right to stop others from making the thing", "The right to stop others from selling the thing", "The right to ask for money for a license", "Protection for a limited time"];
        const G = ["A text that says how to build the thing", "Drawings that everybody may look at", "A clear list of what is protected"];
        const N = ["A promise that the thing will sell well", "The right to build the thing in every case", "A proof that the thing is better than others", "A right that never ends"];
        const extra = r.int(0, 2), rows = r.shuffle([O, G, N].flatMap((all, i) => r.sample(all, i === extra ? 2 : 1).map(s => [s, "OGN"[i]])));
        return {
          ask: "A patent is a deal. Write O for what the owner gets, G for what the inventor gives in return, and N for what is no part of the deal.",
          table: [["What", "O, G or N"], ...rows.map(q => [q[0], null])], blanks: rows.map(q => q[1]),
          score: [[1, "Tells what the owner gets from what the inventor gives."], [1, "Finds what is no part of the deal."]],
          why: "The inventor explains the thing to everybody. In return the owner can stop others for a limited time. Nobody promises that it sells or that it may be built.",
          again: rows.map(([s]) => /promise|every case|proof|never/.test(s) ? "N" : /text|Drawings|list/.test(s) ? "G" : "O"),
        };
      },
    },
    {
      id: "help-and-hold", goal: 1, std: ["9-12.IC.28", "3A-IC-28", "§113.44(d)(17)(A)"], level: 3, points: 2, minutes: 2.5,
      make(r) {
        const [thing, parts] = r.pick(THINGS), part = r.pick(parts), few = r.int(3, 9), many = r.int(2, 9) * 1000, small = r.chance();
        const owner = small ? `A company of ${few} people` : `A company of ${text(many)} people`, other = small ? `a company of ${text(many)} people` : `a company of ${few} people`;
        return {
          ask: `Made up: ${owner[0].toLowerCase() + owner.slice(1)} owns a patent for ${an(thing)} with ${part}. Now ${other} wants to sell one, too. Name one way in which the patent helps new ideas, and one way in which it holds them back.`, lines: 4,
          words: `It helps, because the owner can earn money with the idea before others copy it, and because everybody can read how it works. It holds back, because the other company has to wait, pay for a license, or leave out ${the(part)}.${small ? "" : " A company so small may lack the money for that."}`,
          score: [[1, "Names a way in which it helps, such as time to earn money, or a text that others learn from."], [1, "Names a way in which it holds back, such as waiting, paying, or a way around."]],
          why: "Both are true at the same time. That is why the right has an end.",
          again: [[small ? few : many, +(owner.match(/\d[\d,]*/)[0].replace(",", ""))], [small ? many : few, +(other.match(/\d[\d,]*/)[0].replace(",", ""))]],
        };
      },
    },
    {
      id: "covered-thing", family: "covers", goal: 2, std: ["D2.Civ.12.9-12"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const [thing, parts, extras] = r.pick(THINGS), p = r.shuffle(parts), more = r.chance(.7), one = s => `One with ${list(s)}`;
        const right = one(r.shuffle([...p, ...(more ? r.sample(extras, 1) : [])]));
        const wrong = r.sample(p, 3).map((gone, i) => [one(r.shuffle([...p.filter(q => q !== gone), ...r.sample(extras, i === 1 ? 1 : 2)])), `It lacks ${gone}.`]), order = r.shuffle([[right, null], ...wrong]);
        return {
          ask: `This claim is made up. It asks for ${an(thing)} with ${list(p)}. Which ${thing} does the claim cover?`,
          choices: order.map(q => q[0]), right: order.findIndex(q => !q[1]), slips: order.map(q => q[1]),
          why: `It has every part on the list.${more ? " One part more changes nothing." : ""}`,
          again: order.map(q => q[0]).find(s => p.every(q => s.replace("One with ", "").split(/, | and /).includes(q))),
        };
      },
    },
    {
      id: "two-claims", family: "covers", goal: 2, std: ["D2.Civ.12.9-12"], level: 2, points: 3, minutes: 2.5,
      make(r) {
        const [thing, parts, extras] = r.pick(THINGS), p = r.shuffle(parts), A = [p[0], p[1], p[2]], B = [p[0], p[1], p[3]], word = thing.split(" ").at(-1);
        const rows = r.sample([[...A, r.pick(extras)], [...B, r.pick(extras)], [...p], [p[1], p[2], p[3]]], 3).map(s => r.shuffle(s)), covers = (claim, s) => claim.every(q => s.includes(q)) ? "yes" : "no";
        const missing = (claim, s) => claim.split(", ").filter(q => !s.split(", ").includes(q)).length;
        const given = [["Claim", "It asks for"], ["A", A.join(", ")], ["B", B.join(", ")]], table = [[upper(word), "Covered by A?", "Covered by B?"], ...rows.map(s => [s.join(", "), null, null])];
        return {
          ask: `Here are two made-up claims for ${an(thing)}. Which ${word}s does each claim cover? Write yes or no.`,
          given, table, blanks: rows.flatMap(s => [covers(A, s), covers(B, s)]),
          score: [[3, "One point for each row with both answers right."]],
          why: `Go through the list part by part. One missing part is enough, and the claim doesn't cover the ${word}.`,
          again: table.slice(1).flatMap(([s]) => [given[1][1], given[2][1]].map(claim => missing(claim, s) ? "no" : "yes")),
        };
      },
    },
    {
      id: "broader-claim", goal: 2, std: ["D2.Eco.9.9-12"], level: 2, points: 1, minutes: 1,
      make(r) {
        const [thing, parts] = r.pick(THINGS), p = r.shuffle(parts), gone = r.pick(p), rest = p.filter(q => q !== gone), aShort = r.chance(), [short, long] = aShort ? ["Claim 1", "Claim 2"] : ["Claim 2", "Claim 1"];
        const order = r.shuffle([[`${short}, because a thing needs fewer parts to be covered`, null], [`${long}, because it protects one part more`, "A claim protects the whole list and not each part. A longer list is easier to get around."], [`${long}, because a longer list leaves fewer ways around it`, "It is the other way around. Every part on the list can be left out."], ["Both the same, because they describe one thing", `One without ${gone} is covered by ${short.toLowerCase()} only.`]]);
        const count = s => s.split(/, | and /).length, lists = [aShort ? rest : p, aShort ? p : rest].map(list);
        return {
          ask: `Two claims for ${an(thing)} are made up. Claim 1 asks for ${lists[0]}. Claim 2 asks for ${lists[1]}. Which one protects more, and why?`,
          choices: order.map(q => q[0]), right: order.findIndex(q => !q[1]), slips: order.map(q => q[1]),
          why: `A thing has to have every part on the list. One without ${gone} gets around ${long.toLowerCase()}, and ${short.toLowerCase()} still covers it.`,
          again: `Claim ${count(lists[0]) < count(lists[1]) ? 1 : 2}, because a thing needs fewer parts to be covered`,
        };
      },
    },
    {
      id: "judge", goal: 2, std: ["RH.9-10.8", "D2.Civ.12.9-12"], level: 3, points: 3, minutes: 3.5,
      make(r) {
        const [thing, parts] = r.pick(THINGS), p = r.shuffle(parts), gone = r.pick(p), rest = p.filter(q => q !== gone), y = r.int(2003, 2016), z = y + r.int(2, 4), it = the(gone), word = thing.split(" ").at(-1);
        return {
          ask: `Made up: claim A of ${y} asks for ${an(thing)} with ${list(p)}. Claim B of ${z} has the same text behind it and leaves out ${it}. Every drawing shows ${it}. Does claim B cover ${an(word)} without it? Decide, give two reasons, and answer the other side.`, lines: 5,
          words: `Yes. A claim says what is protected, and claim B doesn't name ${it}. Claim A does name it, so the writers knew how to ask for it and left it out later. The other side will say that every drawing shows ${it}. But the drawings are examples, and the list draws the line.`,
          score: [[1, "Decides, with a reason from the claims or the drawings."], [1, "Gives a second reason, such as the difference between A and B."], [1, "Says what the other side would answer, and what speaks against it."]],
          why: "A student can also decide for the other side. Then the answer has to say why claim A names the part and claim B leaves it out.",
          again: [[p.length - rest.length, 1], [rest.includes(gone) ? 1 : 0, 0]],
        };
      },
    },
    {
      id: "first-day", goal: 2, std: ["HS-SYS-IM-36", "D2.Civ.12.9-12"], level: 3, points: 2, minutes: 2,
      make(r) {
        const [thing, one, two] = r.pick([["lamp", "one arm", "two arms"], ["bottle", "one straw", "two straws"], ["lock", "one bell", "two bells"], ["chair", "one footrest", "two footrests"], ["fan", "one motor", "two motors"], ["backpack", "one belt", "two belts"]]);
        const y = r.int(1997, 2009), kase = r.int(0, 2), claims = y + r.int(5, 7), shop = kase === 2 ? claims + r.int(1, 2) : y + r.int(2, 4);
        const rows = [[y, `The first text describes ${an(thing)} with ${kase === 0 ? `${one} or ${two.split(" ")[0]}` : one}.`], [shop, `A store begins to sell ${an(thing)} with ${two}.`], [claims, `New claims ask for ${an(thing)} with ${two}.`]].sort((a, b) => a[0] - b[0]);
        const names = [`No, the claims get the date of ${y}`, `Yes, the claims get the date of ${claims}`, `No, the claims get the date of ${claims}`, "Yes, new claims never get an older date"], right = kase;
        const text0 = rows.find(q => /first text/.test(q[1]))[1], has = / or two/.test(text0), date = has ? y : claims;
        const slips = [`The text of ${y} describes ${one} and says nothing of ${two}.`, kase === 0 ? `The text of ${y} already describes ${two}.` : `The store began after ${claims}.`, kase === 0 ? `The text of ${y} already describes ${two}.` : `The store began before ${claims}.`, "They get it if the first text describes the thing."];
        return {
          ask: `Made up: new claims get the date of the first text only if that text describes the thing. Is the ${thing} in the store older than the claims?`,
          given: [rows.map(q => String(q[0])), rows.map(q => q[1])], choices: names, right, keepOrder: true, slips: slips.map((s, i) => i === right ? null : s),
          why: `The first text describes ${kase === 0 ? `${two}, so the claims get its date` : `${one}, so the claims get their own date`}. The store began ${shop < (kase === 0 ? y : claims) ? "before" : "after"} that.`,
          again: `${shop < date ? "Yes" : "No"}, the claims get the date of ${date}`,
        };
      },
    },
    {
      id: "strongest-reason", goal: 3, std: ["RH.9-10.8"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const [thing, parts, extras] = r.pick(THINGS), claim = r.sample(parts, 3), gone = r.pick(claim), more = r.pick(extras), maker = r.chance(), has = r.shuffle([...(maker ? claim.filter(q => q !== gone) : claim), more]), word = thing.split(" ").at(-1);
        const order = r.shuffle(maker
          ? [[`Our ${word} lacks ${gone}`, null], ["We never heard of the patent", "The law asks what was sold. Nobody has to know the patent."], [`We added ${more}`, "One part more doesn't help. The list of the claim decides."], ["We sell ours for less money", "The price is no part of the claim."]]
          : [[`Your ${word} has every part on our list`, null], [`Your ${word} looks a lot like ours`, "A court goes through the parts and doesn't ask for looks."], ["We worked on the idea for many years", "The work alone gives no right. The claim does."], [`Nobody needs ${more} on ${an(word)}`, "The extra part changes nothing."]]);
        return {
          ask: `A made-up claim asks for ${an(thing)} with ${list(claim)}. A maker sells one with ${list(has)}. The owner of the patent wants money. Which is the strongest reason for the ${maker ? "maker" : "owner"}?`,
          choices: order.map(q => q[0]), right: order.findIndex(q => !q[1]), slips: order.map(q => q[1]),
          why: maker ? "One missing part is enough, and the claim doesn't cover the thing." : "A claim covers a thing that has every part on its list.",
          again: claim.every(q => has.includes(q)) ? `Your ${word} has every part on our list` : `Our ${word} lacks ${claim.find(q => !has.includes(q))}`,
        };
      },
    },
    {
      id: "cause-or-order", goal: 3, std: ["RH.9-10.8"], level: 2, points: 2, minutes: 1.5,
      make(r) {
        const [thing, part, says, why] = r.pick([["bike lock", "a bell", "The bell made it too heavy.", "weight"], ["desk lamp", "a clock", "The clock used too much power.", "power"], ["bottle", "a filter", "The filter was hard to clean.", "cleaning"], ["alarm clock", "a radio", "The radio cost too much.", "the cost"], ["desk chair", "a lamp", "The lamp needed a cable.", "the cable"], ["umbrella", "a small lamp", "The lamp got wet too often.", "the rain"]]);
        const a = r.int(0, 5), b = r.int(6, 11), banFirst = r.chance(), ban = MONTHS[banFirst ? a : b], show = MONTHS[banFirst ? b : a], word = thing.split(" ").at(-1), names = `and the maker names ${why} as its reason`;
        const order = r.shuffle([[`The ban came first, ${names}`, banFirst ? null : "Look at the two months again."], [`The new ${word} came first, ${names}`, banFirst ? "Look at the two months again." : null], [`The maker left out ${the(part)} because of the ban`, banFirst ? "It may be so, but none of these papers says it." : "The ban came later, and no paper speaks of a link."], [`The ban had nothing to do with the new ${word}`, "The maker names a reason and says nothing about the ban."]]);
        return {
          ask: `Made up: in ${ban} a court bans the sale of ${an(thing)} with ${part}. In ${show} of the same year its maker shows one without it and writes: "${says}" What do these papers show?`,
          choices: order.map(q => q[0]), right: order.findIndex(q => !q[1]), slips: order.map(q => q[1]),
          why: "The papers show an order of events and the reason that the maker gave. They don't show that one thing caused the other.",
          again: `The ${MONTHS.indexOf(ban) < MONTHS.indexOf(show) ? "ban" : `new ${word}`} came first, ${names}`,
        };
      },
    },
    {
      id: "settle", goal: 3, std: ["D2.Civ.12.9-12", "9-12.IC.2"], level: 3, points: 3, minutes: 3.5,
      make(r) {
        const [thing] = r.pick(THINGS), n = r.nice.step(20000, 90000, 5000), low = r.int(1, 3), high = low + 2 * r.int(1, 3), mid = (low + high) / 2, years = r.int(2, 7), things = thing.replace(/box$/, "boxe") + "s";
        let sum = 0; for (let i = 0; i < 5; i++) sum += n / 5 * mid;
        return {
          ask: `Made up: a maker has sold ${text(n)} ${things} that a patent covers. The patent owner asks for ${dollars(high)} each, and the maker offers ${low}. The patent ends in ${years} years. Write an agreement that both could sign, and one reason for each side to sign it.`, lines: 5,
          words: `The maker pays ${dollars(mid)} for each of the ${text(n)} ${things}, ${dollars(n * mid)} in all. It pays the same for each new one until the patent ends in ${years} years. The owner says yes, because it gets money now and needs no court. The maker says yes, because it can go on selling.`,
          score: [[1, "Names a sum for the things already sold."], [1, "Says what happens with the things still to be sold, and until when."], [1, "Gives a reason for each side that this side would accept."]],
          why: `Every sum with a reason is fine. A sum between the two offers lies from ${dollars(n * low)} to ${dollars(n * high)}.`,
          again: [[n * mid, sum], [2 * mid, low + high]],
        };
      },
    },
    {
      id: "payments", goal: 4, std: ["12.2.3"], level: 2, points: 2, minutes: 2,
      make(r) {
        const d = r.nice.step(300000, 900000, 50000), i = r.nice.step(25000, 85000, 5000), k = r.int(6, 12), p = r.nice.step(4500, 14500, 500);
        let sum = d + i; for (let j = 0; j < k; j++) sum += p;
        return {
          ask: `Made up: a court sets ${dollars(d)}. Interest of ${dollars(i)} comes on top, and so do ${k} license payments of ${dollars(p)} each. How many dollars in all?`,
          number: d + i + k * p, slips: [[d + i + p, `The payment comes ${k} times.`], [d + k * p, "The interest is missing."], [d + i, "The license is missing."]],
          why: "Work out the license first. Then add the three sums.", work: [`${k} × ${text(p)} = ${text(k * p)}`, `${text(d)} + ${text(i)} + ${text(k * p)} = ${text(d + i + k * p)}`],
          again: sum,
        };
      },
    },
    {
      id: "two-counts", goal: 4, std: ["RH.9-10.8"], level: 2, points: 2, minutes: 2,
      make(r) {
        let v, all; const tenth = x => Math.round(x * 10) / 10;
        // Only one way to explain the difference: no two sums of these numbers are equal.
        do { v = [r.int(300, 600) / 10, r.int(21, 69) / 10, r.int(81, 179) / 10, r.int(71, 159) / 10]; all = Array.from({ length: 16 }, (_, m) => tenth(v.reduce((s, x, i) => s + (m >> i & 1 ? x : 0), 0))); } while (new Set(all).size < 16);
        const names = ["damages", "interest", "license", "fees"], out = r.int(1, 3), total = tenth(v[0] + v[1] + v[2] + v[3]), less = tenth(total - v[out]), firstLess = r.chance(), [a, b] = firstLess ? [less, total] : [total, less], who = firstLess ? "first" : "second";
        const order = r.shuffle([1, 2, 3].map(i => [`The ${who} one leaves out the ${names[i]}, ${text(v[i], 1)} million`, i === out ? null : `Then it would count ${text(tenth(total - v[i]), 1)} million.`]).concat([["One of the two papers has a mistake in it", "Both sums can be made from the numbers in the table."]]));
        const gap = tenth(Math.max(a, b) - Math.min(a, b));
        return {
          ask: `Made up: two papers count what a case has cost a maker. The first one says ${text(a, 1)} million dollars, and the second one says ${text(b, 1)} million. Why do they differ?`,
          given: [["In millions", "Damages", "Interest", "License", "Fees during the appeal"], ["Dollars", ...v.map(x => text(x, 1))]],
          choices: order.map(q => q[0]), right: order.findIndex(q => !q[1]), slips: order.map(q => q[1]),
          why: `The difference is ${text(gap, 1)} million. Look for that sum in the table. Both papers can be right, because they count different things.`, work: [`${text(Math.max(a, b), 1)} \u2212 ${text(Math.min(a, b), 1)} = ${text(gap, 1)}`],
          again: order.map(q => q[0]).find(s => s.endsWith(`, ${text(gap, 1)} million`)),
        };
      },
    },
  ],
};
