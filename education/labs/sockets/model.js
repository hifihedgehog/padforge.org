/* The sockets lab without a page: the back of the white box of 2018 with its 19 sockets, the parts that plug into them, three
   players with a game each, five things that could change, and seven controllers with the question who can work them. */

/* The sockets from left to right, as one looks at the back. id: the name in a game's state. fine: the socket also hears how far
   a part is pushed. x: the middle of the hole as a part of the body's width, from the millimeters measured on the model. */
const WIDE = 292;
export const SOCKETS = [
    ["y", "Y", "Y", 119.61], ["x", "X", "X", 107.02], ["b", "B", "B", 94.42], ["a", "A", "A", 81.83],
    ["rs", "RS", "Right stick, pressed in", 69.24], ["rb", "RB", "Right bumper", 56.65], ["rt", "RT", "Right trigger", 44.05, 1], ["lt", "LT", "Left trigger", 31.46, 1],
    ["start", "Menu", "Menu", 18.87], ["back", "View", "View", 6.28], ["x2", "X2", "X2, for the right stick", -6.32, 1], ["x1", "X1", "X1, for the left stick", -18.91, 1], ["guide", "Xbox", "Xbox button", -31.5],
    ["lb", "LB", "Left bumper", -44.09], ["ls", "LS", "Left stick, pressed in", -56.69],
    ["right", "\u2192", "D-pad right", -69.28], ["up", "\u2191", "D-pad up", -81.87], ["down", "\u2193", "D-pad down", -94.46], ["left", "\u2190", "D-pad left", -107.06],
].map(([id, name, long, mm, fine], i) => ({ id, name, long, place: i + 1, fine: !!fine, x: (WIDE / 2 - mm) / WIDE }));
export const socket = id => SOCKETS.find(s => s.id === id);
/* The name in a sentence. label is what stands above the hole, with words for the arrows. spoken is what the game gets from a switch in it. */
export const label = id => { const s = socket(id); return !s ? "" : s.long.startsWith("D-pad") ? s.long : s.name; };
const HEARD = { rs: "a press on the right stick", ls: "a press on the left stick", rb: "the right bumper", lb: "the left bumper", rt: "the right trigger", lt: "the left trigger", guide: "the Xbox button", right: "right on the D-pad", up: "up on the D-pad", down: "down on the D-pad", left: "left on the D-pad", x1: "the left stick, pushed up", x2: "the left stick, pushed down" };
export const spoken = id => HEARD[id] || socket(id)?.name || "";

/* The parts. kind "press" is on or off, "far" also says how far, "stick" moves in all directions. of: two plugs of one part.
   tone: the color of its cable. */
export const PARTS = {
    big: { name: "Large button", kind: "press", tone: 0 }, pedal: { name: "Pedal", kind: "far", tone: 1 }, stick: { name: "Stick", kind: "stick", tone: 2 }, puff: { name: "Puff", kind: "press", of: "tube", tone: 3 }, suck: { name: "Suck", kind: "press", of: "tube", tone: 4 },
    mouth: { name: "Mouth stick", kind: "stick", tone: 2 }, lip: { name: "Lip switch", kind: "press", tone: 0 },
    foot: { name: "Foot stick", kind: "stick", tone: 2 }, one: { name: "Foot button 1", kind: "press", tone: 0 }, two: { name: "Foot button 2", kind: "press", tone: 1 }, three: { name: "Foot button 3", kind: "press", tone: 4 },
};
export const FREE = ["big", "pedal", "stick", "puff", "suck"];
/* A stick fits X1 and X2. Every other part is a switch, and a switch goes in anywhere. */
export const fits = (part, id) => PARTS[part].kind !== "stick" || id === "x1" || id === "x2";

/* What a game gets when parts are worked. plugs: { big: "rt" }, worked: { big: 1, pedal: 0.4, stick: [0.5, 0] }. */
export function sends(plugs, worked) {
    const s = { lx: 0, ly: 0, rx: 0, ry: 0, buttons: {} };
    for (const [part, id] of Object.entries(plugs)) {
        const v = worked[part], p = PARTS[part]; if (!id || !p) continue;
        if (p.kind === "stick") { const k = id === "x1" ? "l" : "r"; s[k + "x"] += v?.[0] || 0; s[k + "y"] += v?.[1] || 0; continue; }
        const on = v > 0.5 ? 1 : 0;
        if (id === "x1") s.ly += on; else if (id === "x2") s.ly -= on;                  // a switch in X1 pushes the left stick up, and in X2 down
        else s.buttons[id] = p.kind === "far" && socket(id).fine ? +v || 0 : on;
    }
    return s;
}
/* How strongly a socket is in use while a game gets this state, from 0 to 1. */
export const level = (id, s) => id === "x1" ? Math.min(1, Math.hypot(s.lx, s.ly)) : id === "x2" ? Math.min(1, Math.hypot(s.rx, s.ry)) : s.b[id] || 0;

/* ---- three players ----
   They were made up for the class. What they work with comes from published stories: a player with lip controls, tubes and a mouth
   joystick (Associated Press, 2011), a player who uses his feet (Microsoft, 2018), a player who went by sound (a magazine of 1984). */
const act = (id, name, at, more = {}) => ({ id, name, at, ...more });
export const PLAYERS = {
    racer: { name: "Racer", wants: "race a car", works: "A stick with the mouth, a puff, a suck, and a push with the lower lip.", parts: ["mouth", "puff", "suck", "lip"], self: "gas",
        acts: [act("steer", "Steer", "x1"), act("gas", "Gas", "rt"), act("brake", "Brake", "lt"), act("boost", "Boost", "a"), act("pause", "Pause", "start")] },
    soccer: { name: "Soccer player", wants: "play soccer", works: "Both feet, on a stick and on buttons as wide as a foot. There is money for three parts.", parts: ["foot", "one", "two"], more: "three", pads: ["a", "b"], self: "change",
        acts: [act("run", "Run", "x1"), act("pass", "Pass", "a"), act("shoot", "Shoot", "b"), act("sprint", "Sprint", "rt"), act("change", "Change player", "lb"), act("pause", "Pause", "start")] },
    explorer: { name: "Explorer", wants: "find a way through a cave", works: "Every button of an ordinary controller, with two hands. This player goes by ear.", parts: [], hands: true, self: "jump",
        acts: [act("walk", "Walk", "x1"), act("turn", "Turn", "x2"), act("jump", "Jump", "a"), act("grab", "Grab", "x"), act("map", "Read the map", "back", { seen: true }), act("pause", "Pause", "start")] },
};
export const CHANGES = { none: "Nothing yet", more: "Ten more sockets", half: "Parts at half the price", friend: "A friend with a second controller", self: "The game does one thing by itself", aloud: "The game says the map aloud" };

/* The parts that stand on the table for a player. */
export const shelf = (id, change = "none") => { const p = PLAYERS[id]; return p.more && change === "half" ? [...p.parts, p.more] : p.parts; };

/* Who does each thing in the game: a part, "pad" (one of the box's own two), "hands", "game", "voice", "friend", or null for nobody. */
export function layout(id, { box = true, plugs = {}, change = "none" } = {}) {
    const p = PLAYERS[id], have = shelf(id, change), used = {}; for (const [part, at] of Object.entries(plugs)) if (at && have.includes(part)) used[at] = part;
    const rows = p.acts.map(a => {
        const part = box ? used[a.at] : null, stick = a.at === "x1" || a.at === "x2"; let by = null;
        if (p.hands) by = a.seen ? change === "aloud" ? "voice" : null : "hands"; else if (change === "self" && a.id === p.self) by = "game";
        else if (part && (!stick || PARTS[part].kind === "stick")) by = part; else if (box && p.pads?.includes(a.at)) by = "pad";
        return { ...a, by };
    });
    const own = rows.filter(r => r.by && r.by !== "game").length; if (change === "friend" && own) for (const r of rows) r.by ||= "friend";     // a friend who does everything plays alone
    const n = rows.filter(r => r.by).length; return { rows, n, of: rows.length, own, all: n === rows.length };
}

/* The most that any choice of plugs can reach. */
export function most(id, more = {}) {
    const have = shelf(id, more.change), at = PLAYERS[id].acts.map(a => a.at); let top = 0;
    const go = (i, plugs, taken) => { if (i === have.length) { top = Math.max(top, layout(id, { ...more, plugs }).n); return; } go(i + 1, plugs, taken); for (const s of at) if (!taken.has(s) && fits(have[i], s)) go(i + 1, { ...plugs, [have[i]]: s }, new Set(taken).add(s)); };
    go(0, {}, new Set()); return top;
}

/* A layout as text for the address: big.start_stick.x1 */
export const pack = plugs => Object.entries(plugs).filter(([, s]) => s).map(([p, s]) => `${p}.${s}`).join("_");
export const unpack = (text, have) => { const out = {}, taken = new Set(); for (const q of String(text || "").split("_")) { const [p, s] = q.split("."); if (have.includes(p) && socket(s) && fits(p, s) && !taken.has(s)) { out[p] = s; taken.add(s); } } return out; };

/* ---- the years ----
   works: 1 says that it can be worked with this alone, 0 that it can't, 0.5 that one can argue. why gives the reason, and who says so. */
export const WAYS = { hands: "Two hands", hand: "One hand", limb: "An arm or a foot", mouth: "Mouth, chin or breath" };
export const CARDS = [
    { id: "stick", year: 1977, by: "Atari", title: "A joystick", pic: "cx40", asks: "One hand holds the box, and its thumb presses the button. The other hand moves the stick.", works: { hands: 1, hand: 0, limb: 0, mouth: 0 },
        why: { hands: "One thumb on the button, the other hand on the stick.", hand: "One hand would have to hold the box, press the button and move the stick.", limb: "The stick fits a hand, and the button fits a thumb.", mouth: "Not as it was sold. In 1983 a player changed his." },
        price: "Two of them lay in the console\u2019s box. The set cost $178.95.", made: "Atari", asked: "Nobody. It lay in the box.", says: "Atari\u2019s instructions for a game, 1980, and a store catalog of 1977" },
    { id: "mouth", year: 1981, by: "an engineer", title: "A stick for the mouth", asks: "The lips move a small stick. Puff and suck press the button.", works: { hands: 0, hand: 0, limb: 0, mouth: 1 },
        why: { hands: "It was made for the mouth.", hand: "It was made for the mouth.", limb: "It was made for the mouth.", mouth: "Lips and breath work it." },
        price: "Just over $200 in 2011.", made: "Ken Yankelevitz, an engineer in California, by hand", asked: "A family in Pennsylvania. Atari sent the engineer to them.", says: "The maker, a website on accessible games, and a news story of 2011" },
    { id: "five", year: 1982, by: "the same engineer", title: "Five large buttons", asks: "Four buttons for the directions and one to fire. A light push is enough.", works: { hands: 1, hand: 1, limb: 1, mouth: 1 },
        why: { hands: "The ad sold it to everybody.", hand: "The maker\u2019s paper of 1983 names a hand.", limb: "The maker\u2019s paper names an arm, a wrist and a foot.", mouth: "The maker\u2019s paper names a stick held in the mouth." },
        price: "$19.95, or $14.95 as a kit", made: "Ken Yankelevitz again", asked: "Nobody. It was sold by mail to everybody.", says: "The maker\u2019s ad of October 1982 and his paper of June 1983" },
    { id: "pencil", year: 1983, by: "a player", title: "A pencil", pic: "pencil", asks: "The mouth moves the stick. Rubber bands hold a pencil over the button, and a light push on it fires.", works: { hands: 0, hand: 0, limb: 0, mouth: 1 },
        why: { hands: "He made it for his own way to play.", hand: "He made it for his own way to play.", limb: "He made it for his own way to play.", mouth: "The club\u2019s paper says that the mouth works it." },
        price: "A pencil and rubber bands", made: "John Dutton, a player in the United Kingdom", asked: "Nobody. He did it himself and sent his scores to a club.", says: "The club\u2019s paper, printed by Atari, February 1983" },
    { id: "letter", year: 1984, by: "a parent", title: "A letter", letter: true, asks: "A parent in New Zealand writes to a game magazine. Where can one learn about controllers and switches for a child of four and a half?", works: {}, why: {},
        price: "", made: "", asked: "A parent. The magazine prints the maker\u2019s address in California.", says: "The magazine\u2019s page of letters, October 1984" },
    { id: "free", year: 1989, by: "Nintendo", title: "Hands free", pic: "handsfree", asks: "The chin moves a stick. Puff and suck press the buttons. Straps hold it against the body.", works: { hands: 0, hand: 0, limb: 0, mouth: 1 },
        why: { hands: "It was made for players who don\u2019t use their hands.", hand: "It was made for the chin and the breath.", limb: "It was made for the chin and the breath.", mouth: "The order form asks for good control of the jaw or head, and for enough breath." },
        price: "$120. The console cost $79.99.", made: "Nintendo, with a children\u2019s hospital in Seattle", asked: "A mother in Oklahoma wrote to Nintendo. No store sold it. It had to be ordered by phone or by mail.", says: "Nintendo\u2019s order form, and The Strong, a museum, 2026" },
    { id: "box", year: 2018, by: "Microsoft", title: "19 sockets", pic: "xac", asks: "Two pads as wide as a hand, and a socket for each button. Plug in what you can work.", works: { hands: 1, hand: 1, limb: 1, mouth: 1 },
        why: { hands: "Its two pads and any part.", hand: "Its pads, or parts within reach of that hand.", limb: "Microsoft tells of players who use their feet.", mouth: "With parts for the mouth, which cost extra." },
        price: "$99.99, parts cost extra. A console with a game: $299.99.", made: "Microsoft, with groups of players and a hospital", asked: "Nobody has to ask the maker. Somebody has to pay for the parts.", says: "Microsoft, 2018" },
    { id: "plate", year: 2023, by: "Sony", title: "A round plate", pic: "access", asks: "It lies flat. Its caps come in several shapes, and its stick moves nearer or farther.", works: { hands: 1, hand: 1, limb: 0.5, mouth: 0.5 },
        why: { hands: "Two of them and an ordinary controller can play as one.", hand: "It lies on a table, so no second hand has to hold it.", limb: "An arm can push the caps. For a foot it has four sockets.", mouth: "Four sockets take switches. Sony\u2019s page doesn\u2019t say more." },
        price: "$89.99. A console: $499.99.", made: "Sony, with experts on accessibility", asked: "Nobody has to ask the maker.", says: "Sony, December 2023" },
];
export const card = id => CARDS.find(c => c.id === id);
/* What somebody said about a card against its sources. said: a Set of ways. Gives the ways that fit, that don't, and that can be argued. */
export function judge(c, said) {
    const out = { fit: [], not: [], open: [] };
    for (const k of Object.keys(WAYS)) (c.works[k] === 0.5 ? out.open : (c.works[k] === 1) === said.has(k) ? out.fit : out.not).push(k);
    return out;
}
