/* The contract lab in plain functions. A report descriptor is a list of clauses, and a PC cuts every report the way the clauses
   say. The words are the ones of contract.py. What Linux and Windows 11 make of each contract was recorded: a pad with those bytes
   was plugged in and sent three reports. */

import { stream } from "../lib/practice.js";

export const hex = v => v === null || v === undefined ? "" : v.toString(16).toUpperCase().padStart(2, "0"), show = b => [...b].map(hex).join(" "), bytes = t => (String(t).match(/[0-9a-f]{2}/gi) || []).map(q => parseInt(q, 16));

const SIZE = [0, 1, 2, 4], PAGES = { 1: "desktop controls", 9: "buttons" }, USES = { 1: "pointer", 2: "mouse", 4: "joystick", 5: "game pad", 48: "X", 49: "Y", 50: "Z", 57: "hat" };
export const minus = v => String(v).replace("-", "\u2212");

/* Cuts the bytes into clauses. A gap that nobody has filled yet is null. The first byte of a clause holds the size (bits 0 and
   1), the kind (2 and 3: 0 does something, 1 holds until it is changed, 2 counts for the next field) and what it is about. */
export function clauses(data) {
    const out = [];
    for (let at = 0; at < data.length;) {
        const p = data[at], n = SIZE[p & 3], body = data.slice(at + 1, at + 1 + n), c = { at, bytes: data.slice(at, at + 1 + n), kind: p >> 2 & 3, tag: p >> 4, short: body.length < n, open: body.includes(null) };
        if (!c.short && !c.open) { c.raw = body.reduce((v, b, i) => v + b * 256 ** i, 0); c.value = n && body[n - 1] > 127 ? c.raw - 256 ** n : c.raw; }
        out.push(c); at += 1 + n;
    }
    return out;
}

/* Goes through the clauses as a PC does. It stops at a gap, and what stands before the gap counts already. Linux reads a largest
   number as one above 0 when the smallest is not below 0, Windows always reads its highest bit as the sign. */
export function describe(data, system = "linux") {
    const list = clauses(data), held = { 1: 0, 2: 0 }, fields = []; let uses = [], first = 0, bit = 0, depth = 0, fault = "", open = false, page = 0, nameless = false;
    for (const c of list) {
        if (c.short) { fault = "cut"; break; }
        if (c.open) { open = true; break; }
        const name = n => page === 9 ? `button ${n}` : USES[n] || "no use";
        if (c.kind === 1) { held[c.tag] = c.tag === 1 || c.tag === 2 && (held[1] < 0 || system === "windows") ? c.value : c.raw; if (c.tag === 0) page = c.raw; c.words = c.tag === 0 ? `page: ${PAGES[c.raw] || c.raw}` : `${{ 1: "smallest number", 2: "largest number", 7: "bits each", 9: "how many" }[c.tag] || "something else"}: ${minus(held[c.tag])}`; }
        else if (c.kind === 2) { if (c.tag === 0) uses.push(name(c.raw)); else if (c.tag === 1) first = c.raw; else if (c.tag === 2) for (let n = first; n <= c.raw && n < first + 200; n++) uses.push(name(n)); c.words = c.tag === 0 ? `use: ${name(c.raw)}` : c.tag === 1 ? `from ${name(c.raw)}` : `to ${name(c.raw)}`; }
        else {
            if (c.tag === 10) { depth++; c.words = "begin"; }
            else if (c.tag === 12) { if (!depth) { fault = "end too many"; break; } depth--; c.words = "end"; }
            else if (c.tag === 8) {
                const none = c.raw & 1, n = held[9] || 0, size = held[7] || 0; if (!none && !uses.length) nameless = true; c.words = none ? "input: empty bits" : "input: a part of the report";
                for (let i = 0; i < n && fields.length < 300; i++) { fields.push({ name: none ? "empty" : uses.length ? uses[Math.min(i, uses.length - 1)] : "no use", at: bit, bits: size, min: held[1], max: held[2], empty: !!none }); bit += size; }
            }
            uses = []; first = 0;
        }
    }
    if (!fault && !open && depth) fault = "no end";
    return { list, fields, bits: bit, fault, open, nameless };
}

/* The number that a field holds in a report. */
export function read(report, f) {
    let v = 0; for (let i = f.bits - 1; i >= 0; i--) v = v * 2 + ((report[f.at + i >> 3] || 0) >> (f.at + i & 7) & 1);
    return f.min < 0 && v >= 2 ** (f.bits - 1) ? v - 2 ** f.bits : v;
}

/* The two PCs. Both check the grammar. Windows also wants a report to end where a byte ends, and a use for every number. What
   a person gets to read: Windows says the same words for every fault, Linux writes the reason into its log. */
export const SYSTEMS = [["windows", "Windows 11"], ["linux", "Linux"]];
export const FAULTS = { "no end": "There is a begin without an end.", "end too many": "There is an end without a begin.", cut: "The last clause is cut off." };
const SAYS = { windows: "This device cannot start. (Code 10)", linux: { "no end": "unbalanced collection at end of report description", "end too many": "collection stack underflow", cut: "item fetching failed" } };

export function pc(data, system = "windows") {
    const d = describe(data, system), whole = !d.fault && !d.open && system === "windows", why = d.fault ? FAULTS[d.fault] : whole && d.nameless ? "A number in the report has no use." : whole && d.bits % 8 ? `The report has ${d.bits} bits, and ${d.bits} bits don\u2019t fill whole bytes.` : "";
    return { ...d, refused: !!why, why, says: why ? system === "windows" ? SAYS.windows : SAYS.linux[d.fault] : "", size: Math.ceil(d.bits / 8) };
}

/* What the PC believes after a report: which buttons are down, and where the stick is, from -1 to 1 on each axis. A report that is
   shorter than the contract promises counts for nothing. */
export function believes(p, report) {
    const deaf = !p.open && p.size > report.length, r = deaf ? [] : report, down = [], has = {};
    for (const f of p.fields) {
        if (f.empty || !f.bits) continue; const v = deaf ? 0 : read(r, f), b = /^button (\d+)$/.exec(f.name);
        if (b) down[+b[1] - 1] = !deaf && v > 0; else if (f.name === "X" || f.name === "Y") has[f.name.toLowerCase()] = { v, lost: f.max <= f.min, at: deaf || f.max <= f.min ? 0 : Math.max(-1, Math.min(1, (v - f.min) / (f.max - f.min) * 2 - 1)) };
    }
    return { deaf, down: Array.from(down, q => !!q), x: has.x, y: has.y, stick: !!(has.x || has.y) };
}

/* ---- the pads ---- */

/* The class pad has two buttons and a stick from -127 to 127. A word gives a team a pad of its own. */
export const CLASS = { n: 2, limit: 127 };
export function padOf(word) { if (!word) return CLASS; const r = stream("pad " + word.toLowerCase()); return { n: 3 + Math.floor(r() * 5), limit: [127, 120, 100, 90, 64][Math.floor(r() * 5)] }; }

/* Three bytes: the buttons from bit 0 on, then X, then Y. 256 is added to a number below 0. */
export const pack = (pad, s) => [s.down.reduce((v, on, i) => v + (on ? 1 << i : 0), 0), s.x & 255, s.y & 255];

export const contract = ({ n, limit }) => bytes(`05 01 09 05 A1 01 05 09 19 01 29 ${hex(n)} 15 00 25 01 75 01 95 ${hex(n)} 81 02 75 ${hex(8 - n)} 95 01 81 03 05 01 09 30 09 31 15 ${hex(256 - limit)} 25 ${hex(limit)} 75 08 95 02 81 02 C0`);

/* The gaps of the contract that a student writes: the places of the missing bytes. */
export const GAPS = [11, 17, 19, 23, 35, 37, 39, 41];

/* The file for contract.py and usbpad.py: a clause on each line, a note behind it. */
export function file(data) {
    let deep = 0; return describe(data).list.map(c => { if (c.words === "end") deep = Math.max(0, deep - 1); const line = show(c.bytes).padEnd(11) + "# " + "  ".repeat(deep) + (c.words || "?"); if (c.words === "begin") deep++; return line; }).join("\n") + "\n";
}

/* Whether the PC reads the pad right, whatever the player does. */
export function honest(p, pad) {
    if (p.refused || p.open) return false;
    const l = pad.limit, tries = [[0, 0], [l, 0], [-l, 0], [0, l], [0, -l], [1, -1], [Math.round(l / 2), -Math.round(l / 3)]].flatMap(([x, y], i) => [{ x, y, down: Array.from({ length: pad.n }, (_, k) => k === i % pad.n) }, { x, y, down: Array(pad.n).fill(false) }]);
    return tries.every(s => { const b = believes(p, pack(pad, s)); return !b.deaf && b.x && b.y && Math.abs(b.x.at - s.x / l) < 1e-6 && Math.abs(b.y.at - s.y / l) < 1e-6 && s.down.every((on, i) => b.down[i] === on) && b.down.slice(pad.n).every(on => !on); });
}

/* ---- reading: six reports that came over the cable ---- */

/* The same word, the same six reports. They get harder: a button and a plain number, then numbers below 0, then both. */
export function reports(word) {
    const r = stream("report " + word.toLowerCase()), n = (a, b) => a + Math.floor(r() * (b - a + 1)), sign = () => r() < .5 ? -1 : 1, one = () => r() < .5 ? [true, false] : [false, true];
    return [{ down: one(), x: 16 * n(2, 7), y: 0 }, { down: [false, false], x: 0, y: 127 }, { down: one(), x: -n(1, 9), y: 0 }, { down: [true, true], x: n(17, 99), y: -127 }, { down: one(), x: -n(20, 126), y: n(20, 126) }, { down: [r() < .5, true], x: sign() * n(20, 126), y: -n(20, 126) }];
}

/* ---- breaking ---- */

const G = show(contract(CLASS)), put = (from, to) => { if (!G.includes(from)) throw Error(from); return bytes(G.replace(from, to)); }, BUTTONS = "05 09 19 01 29 02 15 00 25 01 75 01 95 02 81 02 75 06 95 01 81 03", STICK = "05 01 09 30 09 31 15 81 25 7F 75 08 95 02 81 02";
export const BREAKS = [
    { id: "gap", name: "No empty bits", data: put(" 75 06 95 01 81 03", ""), what: "The clauses of the six empty bits are gone.", why: "X begins right behind the buttons, six bits too early." },
    { id: "end", name: "No end", data: put(" C0", ""), what: "The last byte, C0, is gone." },
    { id: "first", name: "Stick first", data: put(`${BUTTONS} ${STICK}`, `${STICK} ${BUTTONS}`), what: "The stick\u2019s clauses stand before the ones of the buttons.", why: "The byte of the buttons is read as X, and X as Y." },
    { id: "wide", name: "16-bit stick", data: put("75 08", "75 10"), what: "75 10 says 16 bits for X and 16 for Y.", why: "The contract promises five bytes. Three come, and the PC throws every report away." },
    { id: "range", name: "0 to 255", data: put("15 81 25 7F", "15 00 26 FF 00"), what: "X and Y go from 0 to 255, says the contract.", why: "A stick at rest sends 00, and that now means all the way left and up." },
    { id: "three", name: "Three buttons", data: put("29 02 15 00 25 01 75 01 95 02 81 02 75 06", "29 03 15 00 25 01 75 01 95 03 81 02 75 05"), what: "There is a button 3, and five empty bits are left.", why: "Button 3 never goes down, and nothing else has moved." },
    { id: "swap", name: "Y before X", data: put("09 30 09 31", "09 31 09 30"), what: "09 31 stands before 09 30.", why: "Left and right have become up and down." },
    { id: "names", name: "No names", data: put(" 09 30 09 31", ""), what: "09 30 and 09 31 are gone.", why: "The two numbers of the stick have no use, so the PC sees a pad without a stick." },
];

/* The bytes that a broken contract doesn't share with the right one, for the eye. */
export function changed(data) {
    const a = clauses(contract(CLASS)).map(c => show(c.bytes)), b = clauses(data).map(c => show(c.bytes)), w = Array.from({ length: a.length + 1 }, () => Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let k = b.length - 1; k >= 0; k--) w[i][k] = a[i] === b[k] ? w[i + 1][k + 1] + 1 : Math.max(w[i + 1][k], w[i][k + 1]);
    const out = new Set(); let i = 0, k = 0; while (k < b.length) { if (i < a.length && a[i] === b[k]) { i++; k++; } else if (i < a.length && w[i + 1][k] >= w[i][k + 1]) i++; else out.add(k++); }
    return out;
}

/* refuses, wrong or right. */
export function verdict(data, system) { const p = pc(data, system); return p.refused ? "refuses" : honest(p, CLASS) ? "right" : "wrong"; }
