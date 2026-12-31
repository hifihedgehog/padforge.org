/* The numbers of the price lab: the price index of each year, and prices as they stood in the Christmas catalogs of two
   stores. There is no page in here, so Node can check it. */

/* Consumer price index of the United States, the average of each year, with 1982 to 1984 as 100. From the table of the
   Federal Reserve Bank of Minneapolis, read in December 2026. 2025 is the last whole year. */
export const INDEX = {
    1975: 53.8, 1976: 56.9, 1977: 60.6, 1978: 65.2, 1979: 72.6, 1980: 82.4, 1981: 90.9, 1982: 96.5, 1983: 99.6, 1984: 103.9,
    1985: 107.6, 1986: 109.6, 1987: 113.6, 1988: 118.3, 1989: 124.0, 1990: 130.7, 1991: 136.2, 1992: 140.3, 1993: 144.5, 1994: 148.2,
    1995: 152.4, 1996: 156.9, 1997: 160.5, 1998: 163.0, 1999: 166.6, 2000: 172.2, 2001: 177.1, 2002: 179.9, 2003: 184.0, 2004: 188.9,
    2005: 195.3, 2006: 201.6, 2007: 207.3, 2008: 215.3, 2009: 214.5, 2010: 218.1, 2011: 224.9, 2012: 229.6, 2013: 233.0, 2014: 236.7,
    2015: 237.0, 2016: 240.0, 2017: 245.1, 2018: 251.1, 2019: 255.7, 2020: 258.8, 2021: 271.0, 2022: 292.7, 2023: 304.7, 2024: 313.7,
    2025: 321.9,
};
export const FIRST = 1975, LAST = 2025;

/* The same worth in the money of another year, and the change from one price to another in percent of the old one. */
export const worth = (price, from, to = LAST) => price * INDEX[to] / INDEX[from];
export const change = (old, now) => (now - old) / old * 100;

/* What a catalog printed. in: what lay in the box. */
const row = (id, year, name, price, inside, store, page, note) => ({ id, year, name, price, in: inside, store, page, note });
export const SETS = [
    row("pong", 1975, "TV game with two knobs", 98.95, "one panel with two knobs, for one game", "Sears", 410),
    row("atari77", 1977, "Atari\u2019s console", 178.95, "console, 2 joysticks, 2 paddles, 1 game", "Sears", 2, "Sears sold it under a name of its own, Video Arcade."),
    row("atari79", 1979, "Atari\u2019s console", 154.95, "console, 2 joysticks, 2 paddles, 1 game", "Sears", 651, "Sears sold it under a name of its own, Video Arcade."),
    row("atari80", 1980, "Atari\u2019s console", 144.95, "console, 2 joysticks, 2 paddles, 1 game", "JCPenney", 557, "This was the price until December 27. The regular one was $164.95."),
    row("intv80", 1980, "Intellivision", 269.95, "console, 2 controllers, 1 game", "JCPenney", 556),
    row("atari83", 1983, "Atari\u2019s console", 89.99, "console, 2 joysticks, 2 games", "Sears", 596, "Atari gave $30 of it back."),
    row("vectrex83", 1983, "Vectrex", 99.99, "console with a screen of its own, 1 control panel, 1 game built in", "Sears", 603),
    row("intv83", 1983, "Intellivision II", 99.99, "console, 2 controllers, 1 game, a part that makes it talk", "Sears", 604),
    row("a5200", 1983, "Atari 5200", 149.99, "console, 2 controllers, 1 game", "Sears", 606),
    row("atari84", 1984, "Atari\u2019s console", 44.99, "console, 2 joysticks, 1 game", "Sears", 589),
    row("nes86", 1986, "NES", 89.99, "console, 2 pads, 1 game", "Sears", 523),
    row("nes88", 1988, "NES set", 99.99, "console, 2 pads, a pointer that sees light, 2 games on one cartridge", "Sears", 441),
    row("nes89", 1989, "NES set", 99.99, "console, 2 pads, a pointer that sees light, 2 games on one cartridge", "Sears", 410),
    row("gen89", 1989, "Genesis", 189.95, "console, 1 pad, 1 game", "Sears", 414),
    row("nes90", 1990, "NES set", 99.99, "console, 2 pads, a pointer that sees light, 2 games on one cartridge", "JCPenney", 451),
    row("gen90", 1990, "Genesis", 189.99, "console, 1 pad, 1 game", "JCPenney", 454, "Who ordered before November got a second game."),
    row("nes91", 1991, "NES set", 99.95, "console, 2 pads, a pointer that sees light, 2 games on one cartridge", "Sears", 512),
    row("gen91", 1991, "Genesis", 149.99, "console, 1 pad, 1 game", "Sears", 509),
    row("snes91", 1991, "Super NES", 199.95, "console, 2 pads, 1 game", "Sears", 515),
    row("snes94", 1994, "Super NES", 129.98, "console, 2 pads, 2 games", "JCPenney", 586),
    row("nes94", 1994, "NES, a smaller one", 46.99, "console, 1 pad, no game", "JCPenney", 588),
    row("gen94", 1994, "Genesis", 119.99, "console, 1 pad, 1 game, a T-shirt", "JCPenney", 591),
    row("snes96", 1996, "Super NES", 114.99, "console, 1 pad, no game", "JCPenney", 579),
    row("gen96", 1996, "Genesis", 124.99, "console, 1 pad, 1 game", "JCPenney", 581),
    row("saturn96", 1996, "Saturn", 229.99, "console, 1 pad, 1 game", "JCPenney", 582, "This was the price until the end of December. After that it was $249.99."),
];
export const ALONE = [
    row("paddles77", 1977, "Two paddles for Atari", 9.95, "a pair of knobs on one plug", "Sears", 2),
    row("stick79", 1979, "Joystick for Atari", 9.95, "one joystick", "Sears", 651),
    row("panel83", 1983, "Panel for the Vectrex", 34.99, "one control panel", "Sears", 603),
    row("c5200", 1983, "Controller for the 5200", 24.99, "one controller", "Sears", 606),
    row("max88", 1988, "NES Max pad", 24.99, "one pad", "Sears", 441),
    row("adv88", 1988, "NES joystick for the table", 44.99, "one large joystick", "Sears", 441),
    row("genpad90", 1990, "Pad for the Genesis", 19.99, "one pad", "JCPenney", 454),
    row("other96", 1996, "Super NES pad, other maker", 12.99, "one pad", "JCPenney", 579),
    row("satpad96", 1996, "Pad for the Saturn", 24.99, "one pad", "JCPenney", 582),
];
export const ALL = [...SETS, ...ALONE];
export const price = id => ALL.find(p => p.id === id);

/* Two prices, or the index of two years, for the first activity. */
export const PAIRS = [
    { id: "atari", name: "Atari\u2019s console", from: 1977, to: 1984, old: 178.95, now: 44.99 },
    { id: "snes", name: "Super NES", from: 1991, to: 1996, old: 199.95, now: 114.99 },
    { id: "nes", name: "NES set", from: 1988, to: 1991, old: 99.99, now: 99.95 },
    { id: "all", name: "Price index", from: 1988, to: 1991, old: INDEX[1988], now: INDEX[1991], index: true },
];

/* The same thing in the catalogs of several years. */
export const LINES = {
    nes: { name: "NES set", ids: ["nes88", "nes89", "nes90", "nes91"], box: "The same things lay in the box each year." },
    atari: { name: "Atari\u2019s console", ids: ["atari77", "atari79", "atari80", "atari83", "atari84"], box: "From 1983 on the box had no paddles." },
    genesis: { name: "Genesis", ids: ["gen89", "gen90", "gen91", "gen94", "gen96"], box: "A pad and a game lay in the box each year." },
    snes: { name: "Super NES", ids: ["snes91", "snes94", "snes96"], box: "The box changed each time. Look at them under Boxes." },
};

/* Two boxes. Each thing has a kind, the picture's id in the museum or null, and more than one if there are several. What the
   second box lacks has a price of its own, with the page it stands on. */
const thing = (kind, name, pic = null, add = null) => ({ kind, name, pic, add });
export const BOXES = {
    snes: { name: "Super NES", a: "snes91", b: "snes96",
        first: [thing("console", "Console"), thing("pad", "Pad", "snes"), thing("pad2", "Second pad", "snes", { price: 12.99, what: "A pad of another maker", from: "the same page", other: true }), thing("game", "Game", null, { price: 64.99, what: "One game", from: "the same page" })],
        second: [thing("console", "Console"), thing("pad", "Pad", "snes")] },
    atari: { name: "Atari\u2019s console", a: "atari77", b: "atari84",
        first: [thing("console", "Console"), thing("stick", "Joystick", "cx40"), thing("stick2", "Second joystick", "cx40"), thing("paddles", "Two paddles", "paddle", { price: 14.99, what: "Two paddles", from: "the catalog of 1983, because that of 1984 has none" }), thing("game", "Game")],
        second: [thing("console", "Console"), thing("stick", "Joystick", "cx40"), thing("stick2", "Second joystick", "cx40"), thing("game", "Game")] },
    genesis: { name: "Genesis", a: "gen91", b: "gen94",
        first: [thing("console", "Console"), thing("pad", "Pad", "genesis"), thing("game", "Game")],
        second: [thing("console", "Console"), thing("pad", "Pad", "genesis"), thing("game", "Game"), thing("shirt", "T-shirt")] },
};
export const lacks = b => b.first.filter(t => !b.second.some(q => q.kind === t.kind));

/* Money as people write it: cents where they matter, a comma after the thousands. */
const grouped = s => s.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
export const tag = v => "$" + grouped(v.toFixed(Math.abs(v * 100 - Math.round(v) * 100) < 0.5 ? 0 : 2));     // as it was printed or typed
export const about = v => v < 19.995 ? "$" + v.toFixed(2) : "$" + grouped(v.toFixed(0));                     // a result
export const percent = v => { const r = Math.round(Math.abs(v)); return r ? `${v < 0 ? "\u2212" : "+"}${grouped(String(r))}%` : "0%"; };

/* What somebody typed as money or as a plain number: $1,057, 99.95, 99,95. */
export function readMoney(s) {
    let t = String(s).replace(/[$%\s]/g, ""); if (/^\d{1,3}(,\d{3})+(\.\d*)?$/.test(t)) t = t.replaceAll(",", ""); else t = t.replace(",", ".");
    return /^(\d+\.?\d*|\.\d+)$/.test(t) ? +t : NaN;
}

/* An answer about the change from old to now. way: 1 for up, -1 for down. Says yes, or which number it is instead. */
export function judge(old, now, way, typed) {
    const size = Math.abs(change(old, now)), is = v => Math.abs(typed - v) <= 0.6, up = now > old;
    if (size < 0.5) return is(size) ? "yes" : is(100) ? "left" : "no";
    if (is(size)) return way === (up ? 1 : -1) ? "yes" : "way";
    if (is(now / old * 100)) return "left";
    if (is(Math.abs(now - old) / now * 100)) return "base";
    if (is(Math.abs(now - old))) return "dollars";
    if (size > 2 && Math.abs(typed - size / 100) <= 0.006) return "part";
    return Math.abs(typed - size) <= 2 ? "near" : "no";
}

/* An answer about the worth in another year. A factor that was rounded to two decimals still counts. */
export function judgeWorth(price, from, to, typed) {
    const v = worth(price, from, to), is = (q, part = 0.006) => Math.abs(typed - q) <= Math.max(v < 20 ? 0.02 : 0.6, q * part);
    if (is(v)) return "yes";
    if (is(price * INDEX[from] / INDEX[to])) return "turned";
    if (is(price + INDEX[to] - INDEX[from])) return "points";
    if (is(price * INDEX[to] / 100) || is(price * INDEX[to])) return "one";
    return is(v, 0.03) ? "near" : "no";
}
