/* What the wire lab knows without a page. The finished format of a report, the captured reports for the readers of a table, the
   pairs of bytes to work out, and what a counter, a sum and a CRC-32 notice. The lab, the key it prints, numbers.py of the lesson
   and project P7 all take it from here.

     format("willow")              // rows: byte, bits, name, how it is read, allowed values, what it belongs with, a note
     captures("willow", 1)         // five reports: bytes, truth, and the truth in words. Round 1 stands in the printed key
     checkRow(format(""), row)     // what is right about a row that a student wrote
     pairs("")                     // five pairs of bytes, three to read and two to write

   Without a code word it is the report of the student sheet. */

import { practiceReport, pack, crc32, take } from "../lib/wire.js";
import { stream } from "../lib/practice.js";
import { blank } from "../lib/input.js";

export { crc32 };
export const hex = (v, n = 2) => Number(v).toString(16).toUpperCase().padStart(n, "0");
export const bin = v => { const s = Number(v).toString(2).padStart(8, "0"); return s.slice(0, 4) + " " + s.slice(4); };
export const word = code => String(code || "").trim().toLowerCase();
export const count = v => String(v).replace(/^-/, "\u2212").replace(/\B(?=(\d{3})+$)/g, ",");

/* ---- the format, one row for each field ---- */

export const KINDS = {
    bit: "one bit: 1 is yes", number: "a number from 0 up", low: "low byte first, with a sign", high: "high byte first, with a sign",
    count: "a counter: 1 more in each report", check: "a checksum of the bytes before it",
};
const LINKS = {
    "left stick x": ["left stick y"], "left stick y": ["left stick x"], "right stick x": ["right stick y"], "right stick y": ["right stick x"],
    "left trigger": ["left trigger, pulled"], "left trigger, pulled": ["left trigger"], "right trigger": ["right trigger, pulled"], "right trigger, pulled": ["right trigger"],
    "acceleration x": ["acceleration y", "acceleration z"], "acceleration y": ["acceleration x", "acceleration z"], "acceleration z": ["acceleration x", "acceleration y"],
    battery: ["charging"], charging: ["battery"], checksum: ["bytes 0 to 15"],
};
export const NAMES = ["A", "B", "X", "Y", "D-pad", "left stick x", "left stick y", "right stick x", "right stick y", "left trigger", "right trigger", "left bumper", "right bumper", "View", "Menu",
    "left stick, pressed", "right stick, pressed", "left trigger, pulled", "right trigger, pulled", "acceleration x", "acceleration y", "acceleration z", "report counter", "battery", "charging", "checksum"];
export const WITH = ["nothing", ...NAMES.filter(n => LINKS[n] && n !== "checksum"), "bytes 0 to 15"];

const list = a => a.length > 2 ? a.slice(0, -1).join(", ") + " and " + a.at(-1) : a.join(" and ");
export const places = (byte, bits) => bits === 32 ? `${byte} to ${byte + 3}` : bits === 16 ? `${byte} and ${byte + 1}` : String(byte);
export const bitsOf = (bit, bits) => bits >= 8 ? "all" : bits === 1 ? String(bit) : `${bit} to ${bit + bits - 1}`;

export function format(code = "") {
    const m = practiceReport(word(code)), note = f => /stick x$/.test(f.name) ? "00 is left, FF is right" : /stick y$/.test(f.name) ? (f.up ? "FF is up, 00 is down" : "00 is up, FF is down") : f.name === "D-pad" ? "0 is up, then clockwise to 7. 8 is let go."
        : /trigger$/.test(f.name) ? "00 is let go, FF is all the way" : /pulled$/.test(f.name) ? "1 when the trigger reads 31 or more" : /^acc/.test(f.name) ? "8,192 is 1 g" : f.name === "report counter" ? "After 255 comes 0" : f.name === "battery" ? "Reads 9 here" : f.name === "charging" ? "1 with a cable" : f.name === "checksum" ? "CRC-32, low byte first" : "1 is pressed";
    const rows = m.fields.map(f => {
        const kind = f.name === "report counter" ? "count" : f.name === "checksum" ? "check" : f.bits === 1 ? "bit" : f.signed ? (f.big ? "high" : "low") : "number";
        const [lo, hi] = f.signed ? [-32768, 32767] : f.name === "D-pad" ? [0, 8] : [0, 2 ** f.bits - 1];
        return { field: f, name: f.name, byte: f.offset, bit: f.bit, bits: f.bits, kind, lo, hi, with: LINKS[f.name] || [], note: note(f) };
    }).sort((a, b) => a.byte - b.byte || a.bit - b.bit);
    return { code: word(code), model: m, rows };
}
export const linkText = r => r.with.length ? list(r.with) : "nothing";
export const howText = r => r.kind === "bit" ? `one bit: ${r.note}` : `${KINDS[r.kind]}. ${r.note.replace(/\.$/, "")}`;
export const valueText = r => r.kind === "check" ? "any" : `${count(r.lo)} to ${count(r.hi)}`;

/* What is right about a row. The place comes first, because the rest means nothing at the wrong place. */
export function checkRow(form, row) {
    const t = form.rows.find(r => r.name === row.name), ok = { place: false, read: false, values: false, with: false }, at = `Byte ${row.byte}`;
    if (!t) return { ok, all: false, say: "Choose a name first." };
    const inside = row.byte >= t.byte && row.byte < t.byte + Math.ceil(t.bits / 8), free = t.kind === "check" || t.kind === "count" ? null : t.name;
    ok.place = row.byte === t.byte && row.bit === t.bit && row.bits === t.bits;
    if (!ok.place) {
        const s = !inside ? (t.kind === "count" ? `${at} does not count. One box goes up by 1 in every report, even when nobody touches the controller.` : t.kind === "check" ? "The checksum is somewhere else. Four boxes in a row change in every report, in no order that you can see."
            : /^acc/.test(t.name) ? `${at} does not answer when the controller leans that way.` : /^(battery|charging)$/.test(t.name) ? `${at} does something else. This one stands still, whatever you press.` : `${at} does not answer to ${free}. ${/stick [xy]$/.test(t.name) ? "Push it" : /trigger$/.test(t.name) ? "Pull it" : "Press it"} and see which box lights up.`)
            : t.bits === 1 ? `${at} is right. Hold ${/^[ABXY]$/.test(t.name) ? t.name : "it"} and see which bit turns to 1.` : t.name === "D-pad" ? `${at} is right. Go around the D-pad and let go. Which bits change?`
                : t.bits === 8 ? `${at} is right. All eight bits belong to it.` : t.bits === 16 ? (row.byte === t.byte ? "The place is right, and the number has two bytes. Choose how it is read." : `${at} is the second half of it. The number starts one byte before.`) : t.kind === "check" ? "It has four bytes. Pick the first one and choose how it is read." : `${at} is right. Which of its bits belong to it?`;
        return { ok, all: false, say: s };
    }
    ok.read = row.kind === t.kind; ok.values = t.kind === "check" || row.lo === t.lo && row.hi === t.hi; ok.with = t.with.length ? t.with.includes(row.with) : !row.with || row.with === "nothing";
    const s = !ok.read ? (t.kind === "low" || t.kind === "high" ? "The place is right. Lean it slowly: one of the two boxes runs, the other one creeps. The one that runs is the low byte." : t.kind === "count" ? "The place is right. What does it do from one report to the next?" : t.kind === "bit" ? "The place is right. One bit is not a number, it says yes or no." : "The place is right. How is it read?")
        : !ok.values ? (t.kind === "bit" ? "The place is right. A bit has two values, 0 and 1." : t.name === "D-pad" ? "The place is right. Which numbers does the D-pad send, the one for letting go included?" : t.bits === 8 ? "The place is right. The smallest is 0. What is the largest number in eight bits?" : t.bits === 16 ? "The place is right. With a sign, 16 bits go from \u221232,768 to 32,767." : `The place is right. What is the largest number in ${t.bits} bits?`)
            : !ok.with ? (t.with.length ? `The place is right. Which other row says something about the same part?` : "The place is right. It belongs with nothing else.") : `All of it is right: ${t.name} is in byte ${places(t.byte, t.bits)}${t.bits < 8 ? `, ${t.bits === 1 ? "bit" : "bits"} ${bitsOf(t.bit, t.bits)}` : ""}.`;
    return { ok, all: ok.read && ok.values && ok.with, say: s };
}

/* A student's table in the address: byte.bit.bits.name.kind.lo.hi.with.note, rows apart by _ */
const KEYS = Object.keys(KINDS);
export const packRows = rows => rows.map(r => [r.byte, r.bit, r.bits, NAMES.indexOf(r.name), KEYS.indexOf(r.kind), r.lo ?? "", r.hi ?? "", Math.max(0, WITH.indexOf(r.with)), String(r.note || "").replaceAll("_", " ")].join(".")).join("_");
export const unpackRows = text => String(text || "").split("_").map(t => t.split(".")).filter(q => q.length >= 8 && NAMES[q[3]] && KEYS[q[4]]).map(q => ({ byte: +q[0], bit: +q[1], bits: +q[2], name: NAMES[q[3]], kind: KEYS[q[4]], lo: q[5] === "" ? null : +q[5], hi: q[6] === "" ? null : +q[6], with: WITH[q[7]] || "nothing", note: q.slice(8).join(".") }));

/* ---- captured reports: what was the player doing? ---- */

export const TURNS = ["up", "up and right", "right", "down and right", "down", "down and left", "left", "up and left"];
const ARMS = [["up"], ["up", "right"], ["right"], ["right", "down"], ["down"], ["down", "left"], ["left"], ["left", "up"]];
export const BUTTON = { a: "A", b: "B", x: "X", y: "Y", lb: "left bumper", rb: "right bumper", back: "View", start: "Menu", lt: "left trigger", rt: "right trigger", ls: "left stick, pressed", rs: "right stick, pressed" };

/* What a state says, in the parts a reader has to find: buttons, D-pad, both sticks. */
export function reading(s) {
    const turn = (x, y) => Math.hypot(x, y) < 0.35 ? null : ((Math.round(Math.atan2(x, y) / (Math.PI / 4)) + 8) % 8), arm = (a, b) => (s.b[a] > 0.5 ? 1 : 0) - (s.b[b] > 0.5 ? 1 : 0);
    return { buttons: Object.keys(BUTTON).filter(k => s.b[k] > 0.12), pad: turn(arm("right", "left"), arm("up", "down")), left: turn(s.lx, s.ly), right: turn(s.rx, s.ry) };
}
export const readingText = q => { const o = [...q.buttons.map(k => BUTTON[k]), ...(q.pad === null ? [] : ["D-pad " + TURNS[q.pad]]), ...(q.left === null ? [] : ["left stick " + TURNS[q.left]]), ...(q.right === null ? [] : ["right stick " + TURNS[q.right]])]; return o.length ? list(o) : "nothing"; };
export const same = (a, b) => a.pad === b.pad && a.left === b.left && a.right === b.right && a.buttons.length === b.buttons.length && a.buttons.every(k => b.buttons.includes(k));

export function captures(code = "", round = 1) {
    const r = stream(`capture ${word(code)} ${round}`), m = practiceReport(word(code)), pick = a => a.splice(Math.floor(r() * a.length), 1)[0], face = ["a", "b", "x", "y"], near = () => (r() < 0.5 ? -0.003 : 0.003);
    const todo = [
        { b: [pick(face)] },                                                    // one bit
        { pad: pick([1, 3, 5, 7]) },                                            // one number for a direction: the table has to say where 0 is
        { ly: r() < 0.5 ? 1 : -1 },                                             // which way is up?
        { b: [pick(face), pick(["lb", "rb"])] },                                // two bytes at once
        { b: [pick(face)], lt: Math.round((0.4 + r() * 0.45) * 255) / 255 },    // a number and a bit that the number sets
    ];
    let n = Math.floor(r() * 200);
    return todo.map(q => {
        const s = blank(); for (const k of ["lx", "ly", "rx", "ry"]) s[k] = near(); if (q.ly) s.ly = q.ly; for (const k of q.b || []) s.b[k] = 1; if (q.pad !== undefined) for (const k of ARMS[q.pad]) s.b[k] = 1; if (q.lt) s.lt = s.b.lt = q.lt;
        n = (n + 20 + Math.floor(r() * 180)) % 256; const truth = reading(s);
        return { bytes: pack(m, s, { counter: n, a: [0, 1, 0] }), state: s, truth, text: readingText(truth) + (q.lt ? `, at ${Math.round(q.lt * 255)} of 255` : "") };
    });
}

/* ---- two bytes, one number ---- */

export const toPair = v => { const u = v < 0 ? v + 65536 : v; return [u & 255, u >> 8]; };
export const fromPair = ([a, b]) => { const u = a + 256 * b; return u > 32767 ? u - 65536 : u; };
export function pairs(code = "") {
    if (!word(code)) return [["read", 300], ["read", -200], ["read", -8192], ["write", 1000], ["write", -2]].map(([kind, v]) => ({ kind, v }));
    const r = stream("pairs " + word(code)), n = (a, b) => a + Math.floor(r() * (b - a + 1));
    return [["read", n(260, 1500)], ["read", -n(20, 900)], ["read", 256 * n(8, 60)], ["write", n(300, 3000)], ["write", -n(2, 60)]].map(([kind, v]) => ({ kind, v }));
}
/* Why a typed number is not the one, for the mistakes that people make. */
export function pairSlip([a, b], v) {
    const u = a + 256 * b, back = b + 256 * a;
    if (v === back || v === back - 65536) return "That reads the pair the wrong way around. The first byte is the small end, and the second one counts the 256s.";
    if (v === u && u > 32767) return "That is right without a sign. The top bit is 1, so take 65,536 away.";
    if (v === a + b) return "That adds the two bytes. One in the second byte is worth 256.";
    if (v === +(hex(b) + hex(a)) || v === +(hex(a) + hex(b))) return "Those are the digits of the bytes. In hex the first digit of a pair counts sixteens.";
    return `The first byte is ${a}. The second one is ${b}, and each of its ones is worth 256.`;
}

/* ---- the guards: a counter, a sum, a CRC-32 ---- */

export const MESSAGE = [0x10, 0x20, 0xF4, 0x01];
export const sum8 = bytes => bytes.reduce((s, b) => s + b, 0) % 256;
export const missing = (a, b) => (b - a + 255) % 256;

/* ---- which box answers ----
   Some bytes run by themselves: a counter, a clock, a checksum. They are left out, so that one box lights up when one thing is
   pressed. A number that flips back and forth by 1 or 2 trembles, and for that byte a change has to be larger. In every other
   byte a change of 1 counts, because the D-pad goes from 8 to 7. settle: the time in milliseconds to learn what runs, for a real
   controller. */
export class Watcher {
    constructor(n, now = 0, settle = 0) {
        Object.assign(this, { t0: now, now, settle, n: 0, ready: false });
        this.cells = Array.from({ length: n }, () => ({ v: null, home: null, before: null, seen: 0, up: 0, clock: false, carry: false, busy: 0, runs: false, shaky: 0, lit: false, moved: -1e9, shook: -1e9, since: 0, told: null }));
    }

    /* held: a button is down or a stick is moving, so nothing that changes now runs by itself. Gives back what has settled at a new value. */
    feed(bytes, now, { held = false } = {}) {
        const dt = Math.min(100, now - this.now) / (this.settle ? 5000 : 1500), news = [], learn = ++this.n <= 12 || now - this.t0 < this.settle, first = !learn && !this.ready; this.now = now; this.ready = !learn;
        this.cells.forEach((c, i) => {
            const v = bytes[i], step = c.v === null ? 0 : (v - c.v + 256) % 256, d = Math.min(step, 256 - step), far = x => Math.min((v - x + 256) % 256, (x - v + 256) % 256);
            if (d) {
                if (step !== 1) { if (c.up < 4) c.clock = c.carry = false; c.up = 0; } else { c.up++; if (v === 0 && c.up > 40) c.clock = true; if (i && this.cells[i - 1].clock && !bytes[i - 1]) c.carry = true; }      // only a counter goes from 255 on to 0, and the byte after it takes the carry. One jump is a lost report or a pause, two are something else
                if (d < 3 && v === c.before && now - c.moved < 50) c.shaky++;
                c.before = c.v; c.moved = c.shook = now;
            } else if (now - c.moved > 1000) { c.up = 0; c.clock = false; }
            if (d > 2 || d && c.shaky < 2) c.since = now;
            c.v = v; if (learn) { c.seen += d > 0; c.home = v; return; }
            if (first) { if (c.seen > 0.58 * (this.n - 1) && c.shaky < c.seen / 3) { c.busy = 1; c.runs = true; } c.clock ||= c.up >= 8; }
            if (!held) c.busy += ((d > 2) - c.busy) * dt;
            c.runs = c.clock || c.carry || (c.runs ? c.busy > 0.2 : c.busy > 0.55); if (c.runs) { c.lit = false; c.home = v; c.told = null; return; }
            const small = c.shaky < 2 ? 0 : 2; c.lit = far(c.home) > small;
            if (!c.lit) { c.told = null; if (!held && v !== c.home && now - c.moved > 2600) c.home = v; return; }
            if (now - c.since > 60 && !(c.told !== null && far(c.told) <= small)) { news.push({ byte: i, from: c.home, to: v }); c.told = v; }
            if (!held && now - c.since > 2600) { c.home = v; c.lit = false; c.told = null; }
        });
        return news;
    }
}
export { take };
