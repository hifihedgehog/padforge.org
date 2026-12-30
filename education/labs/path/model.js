/* The path lab, numbers and rules without a page: a small network with four machines, the way from an address that
   somebody types to an answer, what each test says when one step is broken, and how long a code holds out.

   The messages and the times are the ones of Windows 11, read on December 30, 2026 with ping and curl 8.22 against a
   machine whose name service, program and filter were turned off one after the other. The answers of the ports are the
   ones of PadForge Embedded: port 80 sends every visitor on to 8088, and 8088 wants the access code. */

import { stream } from "../lib/practice.js";

/* ---- the network ---- */

export const ME = "10.42.0.5", NET = "10.42.0.";
const PI = { 22: "SSH", 80: "Redirect", 8088: "PadForge" };
export const MACHINES = [
    { name: "printer", kind: "a printer", last: 12, doors: { 80: "Settings" } },
    { name: "hello2", kind: "a Raspberry Pi", last: 23, doors: PI },
    { name: "hello1", kind: "a Raspberry Pi", last: 47, doors: PI },
    { name: "tablet", kind: "a tablet", last: 61, doors: {} },
];
export const ip = m => NET + m.last;
export const machineAt = address => MACHINES.find(m => ip(m) === address) || null;
export const machineNamed = name => MACHINES.find(m => m.name + ".local" === name) || null;

/* How long the PC waits, in seconds. */
export const WAIT = { answer: 0.1, name: 3, refused: 2, silent: 21, ping: 3 };

/* What somebody typed, taken apart. port: the one that counts, given: whether it was typed. */
export function parse(text) {
    const t = String(text).trim().toLowerCase(), m = /^(?:(https?):\/\/)?([^/:?#\s]+)(?::(\d{1,6}))?(?:[/?#]\S*)?$/.exec(t);
    if (!t) return { error: "Type a name or an address." };
    if (!m) return { error: "A PC can’t read that. Try hello1.local or 10.42.0.47:8088." };
    const secure = m[1] === "https", host = m[2], port = m[3] ? +m[3] : secure ? 443 : 80, four = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(host);
    if (port < 1 || port > 65535) return { error: "Ports go from 1 to 65,535." };
    if (/^[\d.]+$/.test(host) && (!four || four.slice(1).some(n => +n > 255))) return { error: "An address has four numbers from 0 to 255." };
    if (!four && !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)*$/.test(host)) return { error: "A name has letters, digits and hyphens." };
    if (!four && !host.endsWith(".local")) return { error: "Names in this network end in .local." };
    return { scheme: secure ? "https" : "http", host, port, given: !!m[3], isAddress: !!four, text: `${secure ? "https" : "http"}://${host}${m[3] ? ":" + m[3] : ""}` };
}

/* One trip, step by step. Each step: { at, ok, say, secs } and what it found out. open: the access code is known. */
export function trip(typed, { open = false, known = null } = {}) {
    const p = parse(typed); if (p.error) return { error: p.error, steps: [] };
    const steps = [], out = { ...p, steps, address: null, machine: null, program: null, status: null, next: null, secs: 0 };
    const add = s => { steps.push(s); out.secs += s.secs; return s; };
    if (p.isAddress) { out.address = p.host; add({ at: "name", ok: true, skip: true, secs: 0, say: `${p.host} is an address already. The PC doesn’t have to ask anybody.` }); }
    else if (known) { out.address = known; add({ at: "name", ok: true, skip: true, secs: 0, say: `The PC still knows that ${p.host} is ${known}.` }); }
    else {
        const m = machineNamed(p.host);
        if (!m) { add({ at: "name", ok: false, asked: p.host, secs: WAIT.name, say: `Nobody answers to ${p.host}. The PC gives up after 3 seconds.` }); return out; }
        out.address = ip(m); add({ at: "name", ok: true, asked: p.host, who: m, secs: WAIT.answer, say: `The PC asks everybody for ${p.host}. One machine says: “I am, at ${ip(m)}.”` });
    }
    const m = out.machine = machineAt(out.address);
    if (!m) { add({ at: "address", ok: false, secs: out.address === ME ? WAIT.refused : WAIT.silent, say: out.address === ME ? `${ME} is your own PC. Nobody is waiting for you there.` : `No machine has the address ${out.address}. The PC waits 21 seconds for an answer.` }); return out; }
    add({ at: "address", ok: true, who: m, secs: 0, say: `Now the PC talks to ${out.address} alone. It is ${m.kind}.` });
    out.program = m.doors[p.port] || null;
    const why = p.given ? `The port is ${p.port}.` : `No port was typed, and ${p.scheme} means ${p.port}.`;
    if (!out.program) { add({ at: "port", ok: false, secs: WAIT.refused, say: `${why} Nobody waits there. The machine says no, and the PC gives up after 2 seconds.` }); return out; }
    add({ at: "port", ok: true, secs: 0, say: `${why} ${out.program === "Redirect" ? "A small program waits there." : out.program === "Settings" ? "The printer’s settings are there." : out.program + " waits there."}` });
    const say = { SSH: "SSH answers in a language of its own, and it is not HTTP.", Redirect: `The program says 302: go to port 8088. The PC starts again.`, Settings: "The printer says 200 and sends its page.", PadForge: open ? "PadForge says 200 and sends its page." : "PadForge says 401: who are you? It wants the access code." }[out.program];
    out.status = { SSH: 0, Redirect: 302, Settings: 200, PadForge: open ? 200 : 401 }[out.program];
    if (out.status === 302) out.next = `http://${p.host}:8088`;
    add({ at: "program", ok: out.status === 200 || out.status === 302, status: out.status, secs: WAIT.answer, say });
    return out;
}

/* The whole way, with the second trip that a 302 starts. */
export function way(typed, options = {}) {
    const first = trip(typed, options); if (!first.next) return [first];
    return [first, trip(first.next, { ...options, known: first.isAddress ? null : first.address })];
}
export const answer = t => t.error ? "" : t.status === 0 ? "not HTTP" : t.status ? String(t.status) : t.steps[t.steps.length - 1].at === "name" ? "no name" : t.steps[t.steps.length - 1].at === "address" && t.address !== ME ? "silence" : "refused";

/* ---- Find the break ---- */

export const PLACES = [
    { id: "name", name: "Name", is: "Nobody answers to the name any more. The machine is fine." },
    { id: "machine", name: "Machine", is: "The Raspberry Pi is off." },
    { id: "guard", name: "Guard", is: "A firewall in the network throws away everything for port 8088." },
    { id: "program", name: "Program", is: "PadForge isn’t running." },
    { id: "code", name: "Code", is: "Nothing is broken. PadForge wants the access code." },
];
const HOST = "hello1.local", AT = "10.42.0.47";
export const TESTS = [
    { id: "pn", name: "Ping the name", command: `ping -4 -n 1 ${HOST}` },
    { id: "pa", name: "Ping the address", command: `ping -n 1 ${AT}` },
    { id: "c80", name: "Ask port 80", command: `curl.exe -I http://${HOST}` },
    { id: "c88", name: "Ask port 8088", command: `curl.exe -I http://${HOST}:8088` },
];
const lost = place => place === "name" || place === "machine";
/* What a test prints when one place is broken, how long that takes, and a short name for the result. */
export function result(test, place) {
    const reply = [`Reply from ${AT}: bytes=32 time=2ms TTL=64`];
    if (test === "pn") return lost(place) ? { kind: "nohost", secs: WAIT.ping, lines: [`Ping request could not find host ${HOST}.`, "Please check the name and try again."] } : { kind: "reply", secs: WAIT.answer, lines: [`Pinging ${HOST} [${AT}] with 32 bytes of data:`, ...reply] };
    if (test === "pa") return place === "machine" ? { kind: "unreachable", secs: WAIT.ping, lines: [`Pinging ${AT} with 32 bytes of data:`, `Reply from ${ME}: Destination host unreachable.`] } : { kind: "reply", secs: WAIT.answer, lines: [`Pinging ${AT} with 32 bytes of data:`, ...reply] };
    if (lost(place)) return { kind: "6", secs: WAIT.name, lines: [`curl: (6) Could not resolve host: ${HOST}`] };
    if (test === "c80") return { kind: "302", secs: WAIT.answer, lines: ["HTTP/1.1 302 Found", `Location: http://${HOST}:8088/`] };
    if (place === "program") return { kind: "7", secs: WAIT.refused, lines: [`curl: (7) Failed to connect to ${HOST}:8088 after 2069 ms:`, "Could not connect to server"] };
    if (place === "guard") return { kind: "28", secs: WAIT.silent, lines: [`curl: (28) Failed to connect to ${HOST}:8088 after 21065 ms:`, "Could not connect to server"] };
    return { kind: "401", secs: WAIT.answer, lines: ["HTTP/1.1 401 Unauthorized"] };
}
/* The places that fit everything seen so far. */
export const left = (tests, place) => PLACES.map(p => p.id).filter(p => tests.every(t => result(t, p).kind === result(t, place).kind));
/* The fewest tests that can name the place for sure. */
export function fewest(place) {
    const ids = TESTS.map(t => t.id), sets = n => n === 1 ? ids.map(i => [i]) : ids.flatMap((a, i) => ids.slice(i + 1).map(b => [a, b]));
    for (const n of [1, 2]) if (sets(n).some(s => left(s, place).length === 1)) return n;
    return 3;
}
/* A test that speaks against a verdict, in words. null when nothing seen speaks against it. */
export function against(tests, place, verdict) {
    const t = tests.find(t => result(t, place).kind !== result(t, verdict).kind); if (!t) return null;
    const k = result(t, place).kind, n = TESTS.find(x => x.id === t).name.toLowerCase();
    return { nohost: `“${cap(n)}” found no host, so the name has to be part of it.`, reply: t === "pn" ? "The ping by name got a reply, so name and machine are fine." : "The ping by address got a reply, so the machine is there.", unreachable: "Nobody was at the address, so the machine is gone.", 302: "Port 80 answered, so name and machine are fine.", 6: "curl could not resolve the name, so it never came to a port.", 7: "Port 8088 said no within 2 seconds, so somebody was there to say it.", 28: "Port 8088 was silent for 21 seconds. A machine without the program says no at once.", 401: "PadForge answered 401, so everything on the way works." }[k];
}
const cap = s => s[0].toUpperCase() + s.slice(1);
/* The breaks behind a word: the same word, the same row. No place comes three times in a row. */
export function breaks(word, n = 6) {
    const r = stream("path " + String(word).trim().toLowerCase()), out = [];
    while (out.length < n) { const p = PLACES[Math.floor(r() * PLACES.length)].id; if (out.at(-1) === p && out.at(-2) === p) continue; out.push(p); }
    return out;
}

/* ---- Guess the code ---- */

export const codes = digits => 10 ** digits;
export const minutes = (digits, rate) => codes(digits) / rate;
/* A time in the unit that a person would pick. */
export function span(min) {
    const s = min * 60, U = [["second", 1], ["minute", 60], ["hour", 3600], ["day", 86400], ["year", 86400 * 365]]; let u = U[0];
    for (const q of U) if (s >= q[1] * (q[0] === "year" ? 1 : q[0] === "second" ? 0 : 1.5)) u = q;
    const v = s / u[1], d = v < 10 ? 1 : 0; if (s < .95) return { value: v, unit: "second", text: "less than a second" };
    const t = v < 10 ? Math.round(v * 10) / 10 : Math.round(v);
    return { value: v, unit: u[0], text: `${t.toLocaleString("en-US", { maximumFractionDigits: d })} ${u[0]}${t === 1 ? "" : "s"}` };
}
/* Places to compare with, in minutes. */
export const MARKS = [["a song", 4], ["a class", 45], ["a day", 1440], ["a month", 43800], ["a year", 525600], ["a life", 525600 * 80], ["since the pyramids", 525600 * 4600]];
export const enough = (rate, min) => { for (let d = 1; d <= 12; d++) if (minutes(d, rate) > min) return d; return null; };
