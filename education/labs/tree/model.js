/* The family tree of twelve controllers, without a page: rows of traits, trees, the fewest changes that a tree needs, and
   what came and what went on each of its branches. Names, years, makers and traits come from the museum.

   A tree is an id, or a pair of two trees. The Atari joystick is the oldest and always stands at the start of the trunk, so
   a tree here holds the others only, and null is the Atari joystick alone. A place is the way to a branch: "" is the
   beginning of the trunk, "0" and "1" lead into the two halves of a pair, "10" goes on from there.

   A row is one number with a bit for each trait. The count is the usual one of biology (Fitch, 1971): the least number of
   times that a trait has to come or go. It doesn't depend on where the trunk begins. */

import { PADS, TRAITS } from "../lib/museum.js";

export const KEYS = Object.keys(TRAITS), WORDS = Object.values(TRAITS), START = "cx40", ALL = (1 << KEYS.length) - 1;
export const ROWS = PADS.filter(p => p.traits), IDS = ROWS.map(p => p.id), BY = Object.fromEntries(ROWS.map(p => [p.id, p]));
export const bits = keys => keys.reduce((m, k) => m | 1 << KEYS.indexOf(k), 0), MASK = Object.fromEntries(ROWS.map(p => [p.id, bits(p.traits)]));
export const list = m => KEYS.map((k, i) => i).filter(i => m >> i & 1), many = m => list(m).length, year = id => BY[id].year;

/* What the lab calls them: on a label, and in a sentence. */
const SHORT = { cx40: "Atari joystick", nes: "NES", genesis: "Genesis", snes: "Super NES", playstation: "PlayStation", n64: "Nintendo 64", dualshock: "DualShock", dreamcast: "Dreamcast", gamecube: "GameCube", duke: "Xbox", xbox360: "Xbox 360", ds4: "DualShock 4" };
export const short = id => SHORT[id], the = id => "the " + (id === "duke" ? "first Xbox pad" : /^(cx40|dualshock|ds4)$/.test(id) ? SHORT[id] : SHORT[id] + " pad"), The = id => "T" + the(id).slice(1);

/* Each team fills three rows: an old one, one from the middle and a young one. */
export const TEAMS = [0, 1, 2, 3].map(t => IDS.filter((_, i) => i % 4 === t));

/* The card of a controller says what no picture shows. The things to press and the count of switches are the museum's. */
const INSIDE = {
    cx40: "A cable goes to the console. Nothing in it shakes.", nes: "A cable goes to the console. Nothing in it shakes.", genesis: "A cable goes to the console. Nothing in it shakes.",
    snes: "Two of them sit under the top edge. A cable goes to the console. Nothing in it shakes.",
    playstation: "Four of them sit under the top edge. A cable goes to the console. Nothing in it shakes.",
    n64: "The stick measures how far it leans, and it can't be pressed. A cable goes to the console. A motor to plug in was sold later, so it doesn't count.",
    dualshock: "Both sticks measure how far they lean, and both can be pressed. Each handle has a motor. The four buttons at the top edge only switch on and off. A cable goes to the console.",
    dreamcast: "The stick and both triggers measure how far they move. The stick can't be pressed. A cable goes to the console. A motor to plug in was sold later, so it doesn't count.",
    gamecube: "Both sticks and both triggers measure how far they move. The sticks can't be pressed. There is one motor, and one button above the right trigger. A cable goes to the console. A pad without a cable was sold later, so that doesn't count.",
    duke: "Both sticks and both triggers measure how far they move. Both sticks can be pressed. There are two motors. No button sits above the triggers. A cable goes to the console.",
    xbox360: "Both sticks and both triggers measure how far they move. Both sticks can be pressed. There are two motors, and a button above each trigger. It sends by radio.",
    ds4: "Both sticks and both triggers measure how far they move. Both sticks can be pressed. There are two motors, and a button above each trigger. It feels when it is tilted, and the plate in the middle feels a finger. It sends by radio.",
};
export const card = id => ({ press: BY[id].count?.what ?? "cross, 2 sticks, 4 buttons for the right thumb, 2 triggers, a button above the right one, Start", inside: `${BY[id].count ? BY[id].count.on + " switches. " : ""}${INSIDE[id]}` });

/* Where to look when a box is wrong. */
export const SEE = ["A stick for the hand is so high that a fist goes around it.", "The cross is the flat pad under the left thumb, whatever its shape.", "Look at the top edge. Buttons there are for the index fingers. A trigger is not one of them.",
    "A thumb stick is a small round cap that stands up. The card says whether it measures.", "Count the small round sticks.", "The card says whether a stick can be pressed.", "The card says whether something in it shakes.", "The card says how many motors there are.",
    "The card says whether the triggers measure how far they move.", "The card says whether there is a cable.", "The card says whether it feels when it is tilted.", "The card says whether a part of it feels a finger."];

/* ---- trees ---- */

export const leaves = t => t === null ? [] : typeof t === "string" ? [t] : [...leaves(t[0]), ...leaves(t[1])];
export const at = (t, way) => [...way].reduce((s, i) => s[i], t);
export const places = (t, way = "") => t === null ? [] : typeof t === "string" ? [way] : [way, ...places(t[0], way + 0), ...places(t[1], way + 1)];
export const wayTo = (t, id) => places(t).find(w => at(t, w) === id);
export function hang(t, way, id) { return t === null ? id : way === "" ? [t, id] : way[0] === "0" ? [hang(t[0], way.slice(1), id), t[1]] : [t[0], hang(t[1], way.slice(1), id)]; }
export function take(t, id) { if (typeof t === "string" || t === null) return t === id ? null : t; const a = take(t[0], id), b = take(t[1], id); return a === null ? b : b === null ? a : [a, b]; }

/* The same tree always looks the same: the smaller half first, and of two alike the one with the older controller. last: this one goes to the end. */
const oldest = t => Math.min(...leaves(t).map(i => IDS.indexOf(i)));
export function tidy(t, last) { if (t === null || typeof t === "string") return t; const [a, b] = t.map(q => tidy(q, last)), key = q => [leaves(q).includes(last), leaves(q).length, oldest(q)], x = key(a), y = key(b), i = [0, 1, 2].find(k => x[k] !== y[k]); return x[i] < y[i] ? [a, b] : [b, a]; }
export const same = (a, b) => JSON.stringify(tidy(a)) === JSON.stringify(tidy(b));

/* The count, for all traits at once: z are the traits that a branch point can be without, o those it can have. */
export function count(t, rows = MASK) {
    let n = 0; const go = q => { if (typeof q === "string") return [~rows[q] & ALL, rows[q]]; const a = go(q[0]), b = go(q[1]), z = a[0] & b[0], o = a[1] & b[1], none = ALL & ~(z | o); n += many(none); return [z | none, o | none]; };
    if (t !== null) go([START, t]); return n;
}

/* One way to do it with that few changes. The trunk begins as the Atari joystick. Where two ways need equally few, the change
   comes as late as it can: a trait comes twice, and is not had by an ancestor and lost again.
   Gives a map from each place to { has, came, went }: the row at its far end, and the traits that came and went on the way. */
export function story(t, rows = MASK) {
    const out = new Map(places(t).map(w => [w, { has: 0, came: 0, went: 0 }])); if (t === null) return out;
    KEYS.forEach((_, i) => {
        const cost = q => { if (typeof q === "string") return { c: rows[q] >> i & 1 ? [Infinity, 0] : [0, Infinity] }; const a = cost(q[0]), b = cost(q[1]), up = s => Math.min(a.c[s], a.c[1 - s] + 1) + Math.min(b.c[s], b.c[1 - s] + 1); return { a, b, c: [up(0), up(1)] }; };
        (function go(n, way, from) { const is = n.c[from] <= n.c[1 - from] + 1 ? from : 1 - from, e = out.get(way); e.has |= is << i; e.came |= (is > from) << i; e.went |= (is < from) << i; if (n.a) { go(n.a, way + 0, is); go(n.b, way + 1, is); } })(cost(t), "", rows[START] >> i & 1);
    });
    return out;
}
/* How often trait i came and went. */
export const times = (s, i) => [...s.values()].reduce((n, e) => [n[0] + (e.came >> i & 1), n[1] + (e.went >> i & 1)], [0, 0]);

/* The count for each place where id could hang. */
export const costs = (t, id, rows = MASK) => new Map(places(t).map(w => [w, count(hang(t, w, id), rows)]));
export const cheapest = (t, id, rows = MASK) => t === null ? "" : [...costs(t, id, rows)].reduce((a, b) => b[1] < a[1] ? b : a)[0];

/* Every tree of these controllers, for a test and for a class that asks how many there are. */
export function* every(ids, t = null) { if (!ids.length) { yield t; return; } for (const w of t === null ? [""] : places(t)) yield* every(ids.slice(1), hang(t, w, ids[0])); }

const trunk = l => l.reduceRight((rest, x) => rest === null ? x : [x, rest], null), MAKERS = [...new Set(ROWS.map(p => p.maker))].filter(m => m !== BY[START].maker);
export const FOUR = ["cx40", "nes", "snes", "playstation"];
export const TREES = {
    maker: trunk(MAKERS.map(m => trunk(ROWS.filter(p => p.maker === m).map(p => p.id)))),
    year: trunk(IDS.slice(1)),
    short: trunk([["nes", "genesis"], ["snes", "playstation"], "n64", "dreamcast", "gamecube", "dualshock", "duke", ["xbox360", "ds4"]]),
};

/* ---- years ---- */

/* When each maker first sold a controller of the table with trait i: [{ maker, year, id }], the earliest first. */
export const firsts = i => { const m = new Map(); for (const p of ROWS) if (MASK[p.id] >> i & 1 && !m.has(p.maker)) m.set(p.maker, { maker: p.maker, year: p.year, id: p.id }); return [...m.values()]; };
/* Does the tree let a trait come before anybody of the table had it? Gives [{ i, before, first }]. */
export const early = t => [...story(t)].flatMap(([w, e]) => list(e.came).map(i => { const l = leaves(at(t, w)), had = l.filter(q => MASK[q] >> i & 1); return { i, before: Math.min(...l.map(year)), first: Math.min(...had.map(year)) }; })).filter(q => q.before < q.first);

/* ---- a tree in the address: a letter for each controller in the order of the years, and a minus that joins the last two ---- */
export const write = t => t === null ? "" : typeof t === "string" ? String.fromCharCode(97 + IDS.indexOf(t)) : write(t[0]) + write(t[1]) + "-";
export function read(text) { const s = [], seen = new Set(); for (const c of String(text)) { if (c === "-") { if (s.length < 2) return undefined; const b = s.pop(), a = s.pop(); s.push([a, b]); } else { const id = IDS[c.charCodeAt(0) - 97]; if (!id || id === START || seen.has(id)) return undefined; seen.add(id); s.push(id); } } return s.length === 1 ? s[0] : undefined; }
