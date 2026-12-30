/* A USB device introduces itself with 18 bytes. This file holds the 18 places with their names, some introductions that
   were recorded, what a computer makes of them, and four ways to run a door that false keyboards knock on. No page in here,
   so Node can test it.

   What a computer refuses was tried out with Linux 6.18: a second byte other than 01, a packet size other than 8, 16, 32 or
   64, and no configuration at all. It takes a wrong first byte. */

/* ---- numbers in two bytes, low byte first ---- */

export const hex = (n, digits = 2) => n.toString(16).toUpperCase().padStart(digits, "0");
export const join = (low, high) => low + 256 * high;
export const split = n => [n & 255, n >> 8];
export const row = bytes => bytes.map(b => hex(b)).join(" ");

/* "12 01 00 02" or "12010002" becomes numbers. null when it is not bytes. */
export function read(text) {
    const t = String(text).replace(/[\s,:]/g, "");
    return /^([0-9a-f]{2})+$/i.test(t) ? t.match(/../g).map(b => parseInt(b, 16)) : null;
}
/* A number that somebody typed: "045E", "0x45e" and "045e" are the same. */
export function number(text) { const m = /^\s*(?:0x)?([0-9a-f]{1,4})\s*$/i.exec(String(text)); return m ? parseInt(m[1], 16) : null; }

/* ---- the 18 places ---- */

export const FIELDS = [
    ["length", 0, 1, "length"], ["kind", 1, 1, "kind"], ["usb", 2, 2, "USB version"], ["class", 4, 1, "class"], ["subclass", 5, 1, "subclass"],
    ["protocol", 6, 1, "protocol"], ["packet", 7, 1, "packet size"], ["maker", 8, 2, "maker"], ["product", 10, 2, "product"], ["version", 12, 2, "device version"],
    ["tmaker", 14, 1, "text for maker"], ["tproduct", 15, 1, "text for product"], ["tserial", 16, 1, "text for serial"], ["configs", 17, 1, "configs"],
].map(([id, at, size, name]) => ({ id, at, size, name }));
export const field = id => FIELDS.find(f => f.id === id);
export const at = place => FIELDS.find(f => place >= f.at && place < f.at + f.size);
export const value = (b, id) => { const f = field(id); return f.size === 1 ? b[f.at] : join(b[f.at], b[f.at + 1]); };

/* The question of the computer: a request in eight bytes. */
export const QUESTION = read("80 06 00 01 00 00 12 00");

/* Numbers of makers, from the public list usb.ids of December 2026, from Raspberry Pi's own and, for PowerA and PDP, from SDL's
   list of game controllers. */
export const MAKERS = {
    0x03F0: "HP", 0x044F: "Thrustmaster", 0x045E: "Microsoft", 0x046A: "Cherry", 0x046D: "Logitech", 0x04D9: "Holtek", 0x04F2: "Chicony", 0x054C: "Sony", 0x057E: "Nintendo",
    0x05AC: "Apple", 0x0781: "SanDisk", 0x0951: "Kingston", 0x0B05: "ASUS", 0x0E6F: "PDP", 0x0F0D: "Hori", 0x1038: "SteelSeries", 0x1209: "pid.codes", 0x1532: "Razer", 0x17EF: "Lenovo",
    0x18D1: "Google", 0x1D6B: "Linux Foundation", 0x20D6: "PowerA", 0x2109: "VIA Labs", 0x239A: "Adafruit", 0x24C6: "PowerA", 0x28DE: "Valve", 0x2DC8: "8BitDo", 0x2E8A: "Raspberry Pi", 0x413C: "Dell",
};
export const maker = n => MAKERS[n] || null;

/* What the class byte of a whole device says. */
export const CLASSES = {
    0x00: "Each part says for itself what it is", 0x01: "Sound", 0x02: "Network or modem", 0x03: "Keyboard, mouse or controller", 0x08: "Storage", 0x09: "Hub", 0x0E: "Video",
    0xEF: "Several parts that belong together", 0xFF: "The maker's own kind",
};
const PARTS = [0x01, 0x03, 0x08, 0x0E];
export const kindOf = c => CLASSES[c] ? CLASSES[c] + (PARTS.includes(c) ? ". This class belongs to a part" : "") : "Not on our list";

/* ---- introductions, recorded from the virtual controllers of PadForge Embedded 7.1.1 ---- */

export const DEVICES = [
    ["dualsense", "DualSense", "12 01 00 02 00 00 00 40 4C 05 E6 0C 00 01 01 02 03 01", "Sony Interactive Entertainment", "DualSense Wireless Controller"],
    ["edge", "DualSense Edge", "12 01 00 02 00 00 00 40 4C 05 F2 0D 00 01 01 02 03 01", "Sony Interactive Entertainment", "DualSense Edge Wireless Controller"],
    ["xbox", "Xbox controller", "12 01 00 02 FF 47 D0 40 5E 04 12 0B 03 05 01 02 03 01", "Microsoft", "Controller"],
    ["x360", "Xbox 360 controller", "12 01 00 02 FF FF FF 40 5E 04 8E 02 14 01 01 02 03 01", "\u00a9Microsoft Corporation", "Controller"],
    ["switch", "Switch Pro Controller", "12 01 00 02 00 00 00 40 7E 05 09 20 10 02 01 02 03 01", "Nintendo Co., Ltd.", "Pro Controller"],
    ["switch2", "Switch 2 Pro Controller", "12 01 00 02 EF 02 01 40 7E 05 69 20 01 01 01 02 03 01", "Nintendo", "Switch 2 Pro Controller"],
    ["custom", "PadForge Custom", "12 01 00 02 00 00 00 40 EF BE 00 F0 00 01 01 02 03 01", "PadForge", "PadForge Game Controller"],
    ["midi", "PadForge MIDI", "12 01 00 02 00 00 00 40 EF BE 00 F1 00 01 00 02 00 01", "", "PadForge MIDI 1"],
].map(([id, name, bytes, maker, product]) => ({ id, name, bytes: read(bytes), maker, product }));
export const device = id => DEVICES.find(d => d.id === id);

/* Where two introductions differ: the places, counted from 0. */
export const differ = (a, b) => a.map((v, i) => i).filter(i => a[i] !== b[i]);

/* ---- what each place means, in one or two sentences ---- */

const version = n => `${n >> 12 ? n >> 12 : ""}${(n >> 8) & 15}.${hex(n & 255)}`;
export function meaning(b, id) {
    const v = value(b, id), t = n => v ? `Text number ${v} is ${n}. The PC asks for it afterwards.` : `00 means that there is no text for ${n}.`;
    if (id === "length") return `This introduction has ${v} bytes.${v === 18 ? "" : " The standard says 18, which is 12 in hexadecimal."}`;
    if (id === "kind") return v === 1 ? "01 means: this is about the whole device." : "01 would mean a whole device. This is something else.";
    if (id === "usb") return `The device keeps to USB ${version(v).replace(/0$/, "")}.`;
    if (id === "class") return `${kindOf(v)}.${v === 0xFF ? " The PC needs a driver that knows this device." : ""}`;
    if (id === "subclass" || id === "protocol") return v ? "This narrows the class down. A driver looks for it." : "00: the class has nothing to add here.";
    if (id === "packet") return `The PC talks to the device in packets of up to ${v} bytes.`;
    if (id === "maker") return maker(v) ? `${hex(v, 4)} is the number of ${maker(v)}.` : `${hex(v, 4)} is not on our list of makers.`;
    if (id === "product") return `The maker gives each product its own number. This one is ${hex(v, 4)}.`;
    if (id === "version") return `Version ${version(v)} of the device. The maker counts it.`;
    if (id === "tmaker") return t("the maker's name"); if (id === "tproduct") return t("the product's name"); if (id === "tserial") return t("the serial number");
    return `The device can be set up in ${v} way${v === 1 ? "" : "s"}.`;
}

/* ---- what the computer writes down ---- */

/* { ok, why } and, when it is ok, what a PC notes about the device. */
export function notebook(b, texts = {}) {
    if (b[1] !== 1) return { ok: false, why: "The second byte is not 01, so this is no device's introduction." };
    if (![8, 16, 32, 64].includes(b[7])) return { ok: false, why: "A packet size is 08, 10, 20 or 40. The PC cannot talk to this device." };
    if (b[17] === 0) return { ok: false, why: "The device says that there is no way to set it up." };
    const vid = value(b, "maker"), pid = value(b, "product");
    const same = DEVICES.find(d => value(d.bytes, "maker") === vid && value(d.bytes, "product") === pid);
    return { ok: true, vid, pid, maker: maker(vid), kind: kindOf(b[4]), name: texts.product || "", like: same ? same.id : null, id: `USB\\VID_${hex(vid, 4)}&PID_${hex(pid, 4)}&REV_${hex(value(b, "version"), 4)}`, note: b[0] === 18 ? "" : "The first byte has to be 12. Linux takes the device anyway." };
}

/* A device of nobody, for writing your own: 1209:0001 is set aside for tests (pid.codes). */
export const OWN = read("12 01 00 02 00 00 00 40 09 12 01 00 00 01 01 02 00 01");

/* ---- the door ---- */

/* Eight things that come to every PC. says: what the PC reads. false: it types by itself.
   The numbers are test numbers of pid.codes, and the devices are made up. */
export const ARRIVALS = [
    { id: "keys", name: "The school's keyboard", says: "keyboard", number: "1209:0001" },
    { id: "mouse", name: "The school's mouse", says: "mouse", number: "1209:0002" },
    { id: "stick", name: "A stick with homework", says: "storage", number: "1209:0003" },
    { id: "pad", name: "A game controller", says: "controller", number: "1209:0005" },
    { id: "braille", name: "A braille keyboard", says: "keyboard", number: "1209:0006" },
    { id: "head", name: "A headset", says: "sound", number: "1209:0009" },
    { id: "typer", name: "A stick that types", says: "keyboard", number: "1209:0010", false: true },
    { id: "copy", name: "A stick that types and copies", says: "keyboard", number: "1209:0001", false: true },
];
export const KNOWN = ["1209:0001", "1209:0002"];                          // what the school bought, so the PC has seen it
export const RULES = [["open", "Open"], ["list", "List"], ["ask", "Ask"], ["code", "Code"]];
export const PCS = 10;

/* What happens to one arrival at PC number pc (1 to 10). list: a Set of numbers. yes: of ten people, how many say yes without
   reading. aloud: the PC reads its code aloud. Gives { in, asked, why }. */
export function door(a, rule, { list = new Set(KNOWN), yes = 2, aloud = false } = {}, pc = PCS) {
    if (rule === "list") return list.has(a.number) ? { in: true, asked: false, why: "Its number is on the list." } : { in: false, asked: false, why: "Its number is not on the list." };
    if (rule === "ask") {
        if (KNOWN.includes(a.number)) return { in: true, asked: false, why: "The PC knows this number already." };
        return a.false ? { in: pc <= yes, asked: true, why: pc <= yes ? "Somebody said yes without reading." : "\u201cA keyboard? That is a stick.\u201d" } : { in: true, asked: true, why: "Somebody read the question and said yes." };
    }
    if (rule === "code") {
        if (a.says !== "keyboard") return { in: true, asked: false, why: "It does not say that it is a keyboard." };
        if (a.false) return { in: false, asked: true, why: "It cannot see the code, so it cannot type it." };
        return a.id === "braille" && !aloud ? { in: false, asked: true, why: "The student cannot see the code." } : { in: true, asked: true, why: "Somebody typed the code with it." };
    }
    return { in: true, asked: false, why: "Everything gets in." };
}

/* The whole school: ten PCs with eight arrivals each. */
export function school(rule, set) {
    const sum = { liars: 0, sent: 0, asked: 0 };
    for (let pc = 1; pc <= PCS; pc++) for (const a of ARRIVALS) { const d = door(a, rule, set, pc); if (a.false && d.in) sum.liars++; if (!a.false && !d.in) sum.sent++; if (d.asked) sum.asked++; }
    return sum;
}
export const LIARS = ARRIVALS.filter(a => a.false).length * PCS, HONEST = ARRIVALS.filter(a => !a.false).length * PCS;
