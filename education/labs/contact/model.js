/* The foil button as numbers: what a thing across the gap does to the pin, what the program makes of it, and what each
   place along the chain shows when one link is broken. No page in here, so Node can test it.

   The voltages come from the data sheet of the Raspberry Pi 4 Model B: a resistor of about 47,000 ohms leads from 3.3 volts
   to the pin, under 0.8 volts the pin reads 0, and over 2.0 volts it reads 1. */

import { stream } from "../lib/practice.js";

export const VOLTS = 3.3, PULL = 47000, LOW = 0.8, HIGH = 2;

/* The voltage at the pin with something of this resistance between the two pieces of foil. */
export const volts = ohms => ohms === Infinity ? VOLTS : VOLTS * ohms / (PULL + ohms);

/* What runs through it, in millionths of an ampere. */
export const micro = ohms => ohms === Infinity ? 0 : VOLTS / (PULL + ohms) * 1e6;

/* What the pin reads at this voltage. Between the two levels it keeps what it read before. */
export const level = (v, before = 1) => v < LOW ? 0 : v > HIGH ? 1 : before;

/* Typical values. Metal and graphite have a few ohms, most of it where they touch. Paper, rubber and plastic have
   billions. Skin has up to 100,000 ohms when it is dry and about 1,000 when it is wet (NIOSH 98-131). */
export const THINGS = [
    { id: "foil", name: "foil", the: "The foil", ohms: 1, why: "Foil is metal." },
    { id: "coin", name: "coin", the: "The coin", ohms: 1, why: "A coin is metal." },
    { id: "clip", name: "bare clip", the: "The bare paper clip", ohms: 1, why: "The clip is bare metal." },
    { id: "coated", name: "coated clip", the: "The coated paper clip", ohms: 1e10, why: "There is metal inside, but the plastic around it keeps current back." },
    { id: "lead", name: "pencil lead", the: "The pencil lead", ohms: 20, why: "A pencil lead is graphite, and graphite conducts." },
    { id: "key", name: "key", the: "The key", ohms: 1, why: "A key is metal." },
    { id: "paper", name: "paper", the: "The paper", ohms: 1e10, why: "Paper keeps current back, however hard you press." },
    { id: "eraser", name: "eraser", the: "The eraser", ohms: 1e10, why: "Rubber keeps current back." },
    { id: "band", name: "rubber band", the: "The rubber band", ohms: 1e10, why: "Rubber keeps current back." },
    { id: "ruler", name: "plastic ruler", the: "The plastic ruler", ohms: 1e10, why: "Plastic keeps current back." },
    { id: "dry", name: "dry finger", the: "The dry finger", ohms: 100000, why: "Dry skin lets only a little current through. The pin stays above 2 volts." },
    { id: "wet", name: "wet finger", the: "The wet finger", ohms: 1000, why: "Wet skin conducts a hundred times better than dry skin." },
];
export const thing = id => THINGS.find(t => t.id === id) || THINGS[0];
export const conducts = t => level(volts(t.ohms)) === 0;

/* ---- the program ---- */

export const PINS = { 17: 11, 27: 13, 22: 15, 23: 16 };                    // the number in the program and the pin that carries it
export const start = () => ({ gpio: 17, down: ["press", "A"], up: ["release", "A"], wait: 0.01 });

/* The twelve lines, with the four places a person can change. A place is [name, value]. */
export const lines = p => [
    ["from time import sleep"],
    ["from pins import Button"],
    ["from pad import Pad"],
    [],
    ["foil = Button(", ["gpio", p.gpio], ")", ["#", `GPIO ${p.gpio} is pin ${PINS[p.gpio]}`]],
    ['pad = Pad("Foil Pad")', ["#", "the name that PadForge shows"]],
    ["while True:"],
    ["    if foil.is_pressed:"],
    ["        pad.", ["down0", p.down[0]], '("', ["down1", p.down[1]], '")'],
    ["    else:"],
    ["        pad.", ["up0", p.up[0]], '("', ["up1", p.up[1]], '")'],
    ["    sleep(", ["wait", p.wait], ")", ["#", `look about ${Math.round(1 / p.wait)} time${p.wait === 1 ? "" : "s"} a second`]],
];
export const text = p => lines(p).map(l => l.map(q => typeof q === "string" ? q : q[0] === "#" ? "" : String(q[1])).join("")).join("\n");

/* Runs the program one line at a time. read(gpio) gives what a pin reads now. */
export class Runner {
    constructor(program, read) { this.program = program; this.read = read; this.line = 5; this.down = new Set(); this.looks = 0; this.saw = null; }

    /* Runs the line that is next, and says what it did: { line, button, is } for a change of the controller. */
    step() {
        const p = this.program, line = this.line, say = ([word, name]) => {
            const was = this.down.has(name); if (word === "press") this.down.add(name); else this.down.delete(name);
            return was === this.down.has(name) ? { line } : { line, button: name, is: this.down.has(name) };
        };
        if (line === 8) { this.saw = this.read(p.gpio) === 0; this.looks++; this.line = this.saw ? 9 : 11; return { line }; }
        if (line === 9) { this.line = 12; return say(p.down); }
        if (line === 11) { this.line = 12; return say(p.up); }
        this.line = { 5: 6, 6: 7, 7: 8, 12: 7 }[line];
        return { line };
    }

    /* One whole round, from line 7 to the end of line 12. */
    round() { while (this.line !== 7) this.step(); let did = {}; do { const d = this.step(); if (d.button) did = d; } while (this.line !== 7); return did; }
}

/* ---- the chain with a broken link ---- */

export const LINKS = [["foil", "the foil and its wires"], ["program", "the program"], ["padforge", "the virtual controller"], ["cable", "the cable"], ["game", "the game's settings"]];

export const FAULTS = [
    { id: "paper", link: "foil", name: "Paper under one wire", was: "Paper lay under the metal end of one wire." },
    { id: "strip", link: "foil", name: "Foil across the gap", was: "A thin strip of foil lay across the gap." },
    { id: "number", link: "program", name: "Button(27) in line 5", was: "Line 5 said Button(27), and the wire is on GPIO 17." },
    { id: "word", link: "program", name: "release in line 9", was: "Line 9 said release, so nothing ever pressed A." },
    { id: "off", link: "padforge", name: "The virtual controller is off", was: "The virtual controller was turned off in PadForge." },
    { id: "charge", link: "cable", name: "A cable that only charges", was: "The cable only charges. It has no wires for data." },
    { id: "setting", link: "game", name: "Another button in the game", was: "The game was set to another button." },
];

/* What each place shows while somebody presses the foil or lets go. fault: an id, or null for a chain that works.
   pin: 0 or 1. page and pc: "lit", "dark" or "off" (no controller there). game: does the ball rise? */
export function chain(fault, pressed) {
    const pin = fault === "paper" ? 1 : fault === "strip" ? 0 : pressed ? 0 : 1;
    const says = fault === "number" || fault === "word" ? false : pin === 0;
    const page = fault === "off" ? "off" : says ? "lit" : "dark";
    const pc = fault === "off" || fault === "charge" ? "off" : says ? "lit" : "dark";
    return { pin, page, pc, game: pc === "lit" && fault !== "setting" };
}

/* What somebody writes down after a press at one of the three places. */
export function notes(fault, place) {
    const up = chain(fault, false)[place], down = chain(fault, true)[place];
    if (place === "pin") return up === down ? `stays at ${up}` : "changes to 0";
    if (up === "off") return place === "pc" ? "finds no controller" : "the controller is off";
    return up === down ? (up === "lit" ? "A stays lit" : "A stays dark") : "A lights up";
}

/* The links that can still be the broken one after these looks. seen: { pin, page, pc } with what notes() said. */
export const possible = seen => [...new Set(FAULTS.filter(f => Object.entries(seen).every(([k, v]) => notes(f.id, k) === v)).map(f => f.link))];

/* A word hides a fault: the same word, the same fault, so two teams can swap words. */
export const WORDS = "acorn anchor basket cactus candle cloud comet copper dragon falcon feather forest garden ginger hammer harbor igloo island jacket kettle ladder lantern lemon magnet maple marble meadow needle orange otter pebble pepper piano pocket purple quartz ribbon river rocket saddle shadow silver stone summer teapot thunder tiger velvet violin wagon walnut window winter yellow zebra".split(" ");
export const plain = word => String(word || "").trim().toLowerCase();
export const faultOf = word => FAULTS[Math.floor(stream("fault " + plain(word))() * FAULTS.length)];
export const wordsFor = id => WORDS.filter(w => faultOf(w).id === id);
