/* The layers lab without a page: five layers between a thumb and a jump. Each asks the one below it a small question and answers
   the one above it. What happens when one of them is exchanged is worked out here by letting a press run through all five. */

/* From the bottom up. */
export const LAYERS = ["switch", "report", "driver", "interface", "game"];
export const above = layer => LAYERS[LAYERS.indexOf(layer) + 1] ?? null;

/* Ten buttons of the practice report of the wire lab. Bytes 5 and 6 carry them, one bit each. A is byte 5, bit 5. */
export const BUTTONS = [["x", "X", 5, 4], ["a", "A", 5, 5], ["b", "B", 5, 6], ["y", "Y", 5, 7], ["lb", "LB", 6, 0], ["rb", "RB", 6, 1], ["lt", "LT", 6, 2], ["rt", "RT", 6, 3], ["back", "View", 6, 4], ["start", "Menu", 6, 5]]
    .map(([key, name, byte, bit], number) => ({ key, name, byte, bit, number }));
export const buttonOf = key => BUTTONS.find(b => b.key === key) || null;

/* ---- a small pile that works: what each layer gives to the one above, and how the one above asks for it ---- */

/* gives: what a layer offers. asks: how a layer reads the one below. The first of each is the pile before any exchange. */
export const GIVES = {
    switch: { old: "low", new: "high" },            // the voltage on pin 7 while the button is down
    report: { old: "5.5", new: "6.0" },             // byte and bit of button A
    driver: { old: 1, new: 2 },                     // the number of button A
    interface: { old: "call", new: "bits" },        // is_down("A"), or a word with one bit for each button
    game: { old: "A", new: "B" },                   // the button that lets the ball jump
};
const LOW = LAYERS.slice(0, 4);
export const start = () => ({ gives: Object.fromEntries(LAYERS.map(l => [l, GIVES[l].old])), asks: Object.fromEntries(LOW.map(l => [above(l), GIVES[l].old])), describes: false });

/* A press of A, or nobody presses, through a pile. Gives what each layer has in its hands, and whether the ball jumps. */
export function run(pile, down) {
    const g = pile.gives, a = pile.asks, volts = (g.switch === "low") === down ? 0 : 3.3;
    const pressed = a.report === "low" ? volts === 0 : volts !== 0, bytes = [8, 0], [byte, bit] = g.report.split(".").map(Number);
    if (pressed) bytes[byte - 5] |= 1 << bit;
    const [rb, rk] = (pile.describes ? g.report : a.driver).split(".").map(Number), read = bytes[rb - 5] >> rk & 1, numbers = { [g.driver]: read };
    const answer = numbers[a.interface] ?? 0, known = a.game === g.interface;                 // a call that doesn't exist stops the game
    return { volts, pressed, bytes, read, number: g.driver, answer, known, jumps: known && !!answer };
}
export const works = pile => run(pile, true).jumps && !run(pile, false).jumps;

/* Which other layers have to be rewritten when one is exchanged? Every layer is tried alone: the ones that mend the pile are it. */
export function notices(layer, kind, describes = false) {
    const pile = start(); pile.describes = describes; pile.gives[layer] = GIVES[layer][kind]; if (layer === "game" || works(pile)) return [];
    return Object.keys(pile.asks).filter(l => l !== layer && Object.values(GIVES[LAYERS[LAYERS.indexOf(l) - 1]]).some(v => works({ ...pile, asks: { ...pile.asks, [l]: v } })));
}

/* ---- time: who waits for whom ---- */

export const CLOCKS = { report: 4, look: 4, fps: 60 };                         // a DualSense by USB, Chrome, and a usual screen
/* The most that a press can wait at each layer, from the bottom up. The switch starts the clock. The driver counts as 0, since no source gives a figure. */
export const most = ({ report, look, fps } = CLOCKS) => [0, report, 0, look, 1000 / fps];
export const wait = (w, r = Math.random) => w.map(v => v && Math.max(1, Math.round(v * (1 - r()) * 10)) / 10);      // in tenths, so that what a student adds up is right
export const sum = a => a.reduce((s, v) => s + v, 0);
export const when = w => w.map((_, i) => sum(w.slice(0, i + 1)));                  // the moment at which each layer has the press
export const mean = a => a.length ? sum(a) / a.length : null;

/* How the contact of a button closes: the moments in ms at which the voltage changes, from high to low and back. It ends low. The
   lengths are after 16 kinds of switches that Jack Ganssle measured: 1.6 ms on the average. */
export function bounce(r = Math.random) {
    const long = Math.min(4.4, 0.35 - 1.25 * Math.log(1 - r())), n = 2 * Math.round(1 + r() * 2.4), at = [0]; let t = 0;
    const part = Array.from({ length: n }, (_, i) => (0.25 + r()) * (n - i)); const all = sum(part);
    for (const p of part) at.push(t += p / all * long);
    return at;
}
export const voltage = (edges, t) => { let n = 0; for (const e of edges) if (t >= e) n++; return n % 2 ? 0 : 3.3; };

/* ---- years ---- */

export const FIRST = 1975, LAST = 2030;
export const STOPS = [
    { year: 1977, layer: "switch", name: "Atari 2600", text: "The switches of two sticks are eight bits at one address." },
    { year: 1981, layer: "switch", name: "IBM PC", text: "A card turns a stick into a time, and a button into a bit." },
    { year: 1992, layer: "driver", name: "Windows 3.1", text: "Windows has a driver for the joystick card." },
    { year: 1992, layer: "interface", name: "joyGetPos", text: "A program asks Windows and no longer the port." },
    { year: 1996, layer: "report", name: "USB HID", text: "A device says in its report descriptor what each bit means." },
    { year: 1997, layer: "interface", name: "DirectInput", text: "Any joystick is a list of numbered buttons and axes." },
    { year: 2005, layer: "interface", name: "XInput", text: "Buttons have names, and up to four pads can play." },
    { year: 2012, layer: "interface", name: "Gamepad API", text: "First draft for web pages." },
    { year: 2021, layer: "interface", name: "GameInput", text: "One set of calls for pads, keyboards and mice." },
];
export const born = { switch: 1977, report: 1996, driver: 1992, interface: 1992, game: 1977 };
export const standing = year => LAYERS.filter(l => born[l] <= year);
/* What a game on a PC had to know by itself, from the year on that stands with it. */
export const KNOWS = [
    [1975, "No game of this kind yet"],
    [1977, "The address of the port, and which bit is which switch. 0 means moved."],
    [1981, "The address of the port, four bits for the buttons, and how to count a time."],
    [1992, "One call of Windows. It answers with the position and up to four buttons."],
    [1997, "Numbered buttons. Which number jumps? The game has to ask its player."],
    [2005, "The name of a button. The game asks for A."],
    [2012, "In a web page, the place of a button in a list. Number 0 is A."],
    [2021, "The name of a button, with the same calls for a pad, a keyboard and a mouse."],
];
export const knows = year => KNOWS.findLast(k => k[0] <= year);

/* ---- a program in between: one press on its way through two piles ---- */

/* what: "a" or "pedal". program: is one there? rule: does it count the pedal as A? Gives the stops of the press and whether the ball jumps. */
export function between({ what, program, rule }) {
    const left = LAYERS.slice(0, 4).map(l => "left " + l), right = LAYERS.slice(1).map(l => "right " + l);
    if (!program) return { stops: [...left, "left game"], jumps: what === "a" };
    return { stops: [...left, "program", ...right], jumps: what === "a" || rule };
}
