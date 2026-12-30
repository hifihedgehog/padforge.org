/* Two sides agree on a number in public, and somebody may sit in between. Numbers only, no page, so that Node can check
   them. */

import { stream } from "../lib/practice.js";

/* ---- the small numbers, the same as in the lesson ---- */

export const P = 23, G = 5, FROM = 2, TO = 21;

/* The powers of a number from the 1st to the last one that is new, each as its remainder by p. */
export function row(base, p = P) { const out = []; for (let i = 1, v = 1; i < p; i++) out.push(v = v * base % p); return out; }
export const power = (base, times, p = P) => row(base, p)[times - 1];

/* What both sides say, and what both work out. */
export function deal(a, b) { const A = power(G, a), B = power(G, b); return { a, b, A, B, left: power(B, a), right: power(A, b) }; }

/* The same with somebody in between, who passes a number on or sends an own one in its place. mine: the number that the
   one in between shares with this side, or null when there is none. */
export function between(a, b, m, ownToLeft, ownToRight) {
    const A = power(G, a), B = power(G, b), M = power(G, m), toLeft = ownToLeft ? M : B, toRight = ownToRight ? M : A;
    return { a, b, m, A, B, M, toLeft, toRight, left: power(toLeft, a), right: power(toRight, b), mineLeft: ownToLeft ? power(A, m) : null, mineRight: ownToRight ? power(B, m) : null };
}

/* A message whose letters all move on by the shared number. A toy: programs use a cipher that nobody can guess. */
export const shift = (text, by) => text.replace(/[A-Z]/g, c => String.fromCharCode((c.charCodeAt(0) - 65 + by % 26 + 26) % 26 + 65));
export const lock = (text, n) => shift(text, n), unlock = (text, n) => shift(text, -n);
/* Left's message on its way to Right. sent: as Left locks it. read: what the one in between can read of it. on: what goes on
   to Right, an own text where the one in between shares a number with Right. got: what Right reads. */
export function carry(q, text, mine) {
    const sent = lock(text, q.left), on = q.mineRight === null ? sent : lock(mine, q.mineRight);
    return { sent, read: q.mineLeft === null ? null : unlock(sent, q.mineLeft), on, got: unlock(on, q.right) };
}

/* ---- somebody who listens and tries every number ---- */

/* For each number of digits a prime for which the powers of 5 reach every remainder, a secret and what was said. */
export const SIZES = {
    2: { p: 23, secret: 7, said: 17 }, 3: { p: 983, secret: 790, said: 128 }, 4: { p: 9967, secret: 5697, said: 7445 },
    5: { p: 99923, secret: 84184, said: 4698 }, 6: { p: 999983, secret: 622697, said: 339107 }, 7: { p: 9999973, secret: 7114569, said: 8213827 },
    8: { p: 99999847, secret: 60301907, said: 67062773 }, 9: { p: 999999893, secret: 739829584, said: 867514831 },
};

/* The search from where it stands: at most n more tries. Five times v less p, up to four times, is the remainder. */
export function search(at, n) {
    const { p, said } = at, four = 4 * p, two = 2 * p; let { v, tries } = at; const end = Math.min(p - 1, tries + n);
    while (tries < end && v !== said) { v *= 5; if (v >= four) v -= four; if (v >= two) v -= two; if (v >= p) v -= p; tries++; }
    return { p, said, v, tries, found: v === said };
}
export const begin = digits => ({ p: SIZES[digits].p, said: SIZES[digits].said, v: 1, tries: 0, found: false });

/* Seconds in words that say something. */
export const YEAR = 365.25 * 86400, LIFE = 80 * YEAR, UNIVERSE = 13.8e9 * YEAR;
const NAMES = [["trillion", 1e12], ["billion", 1e9], ["million", 1e6]];
const round2 = v => { const k = 10 ** (Math.floor(Math.log10(v)) - 1); return Math.round(v / k) * k; };
export function span(s) {
    if (s < 1e-6) return `${short(s * 1e9)} ns`; if (s < 1e-3) return `${short(s * 1e6)} \u00b5s`; if (s < 1) return `${short(s * 1e3)} ms`;
    for (const [name, one, to] of [["second", 1, 120], ["minute", 60, 120], ["hour", 3600, 48], ["day", 86400, 730]]) if (s < one * to) { const v = short(s / one); return `${v} ${name}${v === "1" ? "" : "s"}`; }
    return `${many(s / YEAR)} years`;
}
const short = v => { const r = round2(v); return r < 10 ? String(+r.toFixed(1)) : Math.round(r).toLocaleString("en-US"); };
export function many(v) {
    if (v < 1e6) return Math.round(round2(v)).toLocaleString("en-US");
    if (v < 1e15) { const [name, one] = NAMES.find(q => v >= q[1] * .995), n = round2(v / one); return `${n < 10 ? +n.toFixed(1) : Math.round(n).toLocaleString("en-US")} ${name}`; }
    return `10^${Math.round(Math.log10(v))}`;
}

/* ---- the numbers of today: points on a curve (X25519, RFC 7748) ---- */

export const Q = 2n ** 255n - 19n, BASE = 9n;
const mod = v => { v %= Q; return v < 0n ? v + Q : v; };
const inverse = v => { let r = 1n, b = mod(v); for (let e = Q - 2n; e; e >>= 1n) { if (e & 1n) r = r * b % Q; b = b * b % Q; } return r; };

/* k times the point with this x, as a fraction: the ladder of RFC 7748, section 5. */
function ladder(k, u) {
    let [x1, x2, z2, x3, z3] = [u, 1n, 0n, u, 1n], swap = 0n;
    for (let t = 254n; t >= 0n; t--) {
        const bit = k >> t & 1n; if (swap ^ bit) [x2, z2, x3, z3] = [x3, z3, x2, z2]; swap = bit;
        const a = x2 + z2, aa = mod(a * a), b = x2 - z2, bb = mod(b * b), e = aa - bb, c = x3 + z3, d = x3 - z3, da = mod(d * a), cb = mod(c * b);
        x3 = mod((da + cb) ** 2n); z3 = mod(x1 * mod((da - cb) ** 2n)); x2 = mod(aa * bb); z2 = mod(e * (aa + 121665n * e));
    }
    return swap ? [x3, z3] : [x2, z2];
}
export function times(k, u = BASE) { const [x, z] = ladder(k, u); return x * inverse(z) % Q; }

/* 32 bytes, the lowest first, are a secret number after three small changes: a multiple of 8 between 2^254 and 2^255. */
export const fromBytes = b => b.reduce((s, v, i) => s | BigInt(v) << BigInt(8 * i), 0n);
export const secretOf = b => fromBytes(b) & ((1n << 255n) - 8n) | 1n << 254n;
export const SPREAD = 2 ** 251;
/* A side's number that anybody may hear, 77 digits long. Its secret was made by chance and thrown away. */
export const SAID = 51824319040255342667755221435713185617300263200091012355156036408823555853819n;

/* The search among them, in order: each step adds 8 times the base point. x of a sum follows from both and their difference. */
const add = ([xa, za], [xb, zb], [xd, zd]) => { const p = (xa - za) * (xb + zb) % Q, q = (xa + za) * (xb - zb) % Q; return [zd * ((p + q) ** 2n % Q) % Q, mod(xd * ((p - q) ** 2n % Q))]; };
export function beginCurve(said, start = 2n ** 254n) { return { said, step: ladder(8n, BASE), before: ladder(start - 8n, BASE), now: ladder(start, BASE), start, tries: 0, found: false }; }
export function searchCurve(at, n) {
    let { before, now, tries } = at; const { said, step } = at;
    for (const end = tries + n; tries < end; ) { tries++; if (mod(now[0] - said * now[1]) === 0n) return { ...at, before, now, tries, found: true, secret: at.start + 8n * BigInt(tries - 1) }; const next = add(now, step, before); before = now; now = next; }
    return { ...at, before, now, tries };
}

/* ---- SHA-256 ---- */

const primes = []; for (let n = 2; primes.length < 64; n++) if (primes.every(p => n % p)) primes.push(n);
const part = v => (v - Math.floor(v)) * 2 ** 32 | 0, K = Int32Array.from(primes, p => part(Math.cbrt(p))), FIRST = Int32Array.from(primes.slice(0, 8), p => part(Math.sqrt(p))), W = new Int32Array(64);

/* One block of 64 bytes changes the eight numbers of the state. */
function block(h, m, o) {
    for (let i = 0; i < 16; i++, o += 4) W[i] = m[o] << 24 | m[o + 1] << 16 | m[o + 2] << 8 | m[o + 3];
    for (let i = 16; i < 64; i++) { const x = W[i - 15], y = W[i - 2]; W[i] = W[i - 16] + W[i - 7] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ x >>> 3) + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ y >>> 10) | 0; }
    let a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], k = h[7];
    for (let i = 0; i < 64; i++) {
        const t = k + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + (e & f ^ ~e & g) + K[i] + W[i] | 0, u = ((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + (a & b ^ a & c ^ b & c) | 0;
        k = g; g = f; f = e; e = d + t | 0; d = c; c = b; b = a; a = t + u | 0;
    }
    h[0] += a; h[1] += b; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += k;
}
/* The message with its end mark and its length, in whole blocks. */
function padded(m) { const n = Math.ceil((m.length + 9) / 64) * 64, b = new Uint8Array(n); b.set(m); b[m.length] = 128; new DataView(b.buffer).setUint32(n - 4, m.length * 8); return b; }
const bytesOf = (h, to = new Uint8Array(32), at = 0) => { for (let i = 0; i < 8; i++) { to[at++] = h[i] >>> 24; to[at++] = h[i] >>> 16; to[at++] = h[i] >>> 8; to[at++] = h[i]; } return to; };
export function sha256(m) { const h = FIRST.slice(), b = padded(m); for (let o = 0; o < b.length; o += 64) block(h, b, o); return bytesOf(h); }
export const hex = b => Array.from(b, v => v.toString(16).padStart(2, "0")).join("");

/* ---- the six digits, as PadForge makes them (LinkHandshake.cs) ---- */

const ascii = t => Uint8Array.from(t, c => c.charCodeAt(0));
const join = parts => { const b = new Uint8Array(parts.reduce((s, p) => s + p.length, 0)); let o = 0; for (const p of parts) { b.set(p, o); o += p.length; } return b; };
/* Every part has its length before it, in four bytes with the lowest first, so that no two lists of parts look alike. */
const listed = parts => join(parts.flatMap(p => [Uint8Array.of(p.length, p.length >>> 8, p.length >>> 16, p.length >>> 24), p]));
export const hash = (...parts) => sha256(listed(parts));

/* A message: each field with its length before it, in two bytes with the highest first. */
export const message = (...fields) => join(fields.flatMap(f => [Uint8Array.of(f.length >>> 8, f.length), f]));
export const CAN = Uint8Array.of(1, 0);
export const says = q => message(q.key, q.number, CAN, q.name);
export const envelope = q => message(hash(ascii("padforge-link v1 commit"), q.key, q.number, CAN, q.name));

/* The digits are a short form of all that went over the air. */
const SAS = ascii("padforge-link v1 sas"), low = h => (h[0] | h[1] << 8 | h[2] << 16 | h[3] << 24) >>> 0;
export const digits = (...sent) => low(hash(SAS, hash(...sent))) % 1e6;
export const six = n => String(n).padStart(6, "0");

/* One side with its public key, its random number and the key that is its name. All of them are random bytes here. */
const some = (r, n) => Uint8Array.from({ length: n }, () => r() * 256);
export const side = r => ({ key: some(r, 32), number: some(r, 16), name: some(r, 32) });

/* A whole pairing with somebody in between, by PadForge's rules: whoever calls sends an envelope first. The one in between
   answers Left and calls Right. Nobody picks a number after seeing the other's. */
export function sealed(r) {
    const left = side(r), right = side(r), mine = side(r), other = side(r);
    return { left: digits(envelope(left), says(mine), says(left)), right: digits(envelope(other), says(right), says(other)) };
}
export const same = (a, b, d) => (a - b) % 10 ** d === 0;

/* Without envelopes: Right's digits stand already, and the answer to Left is still to be sent. The one in between tries one
   number after the other in it until Left would see the same digits. Only the last blocks change from try to try. */
export class Fitting {
    constructor(r, d, right) {
        this.d = 10 ** d; this.left = side(r); this.mine = side(r); this.right = right ?? digits(says(side(r)), says(side(r))); this.tries = 0; this.now = null; this.found = false;
        const all = padded(listed([says(this.left), says(this.mine)])); this.at = 4 + 90 + 4 + 34 + 2 + 12; this.start = FIRST.slice(); block(this.start, all, 0); block(this.start, all, 64); this.tail = all.slice(128);
        const s = padded(listed([SAS, new Uint8Array(32)])); this.sas = s; this.state = new Int32Array(8); this.view = new DataView(this.tail.buffer); this.from = this.view.getUint32(this.at - 128);
    }
    step(n) {
        const h = this.state, { tail, sas, view, start, right, d } = this, at = this.at - 128;
        for (let i = 0; i < n && !this.found; i++) {
            view.setUint32(at, this.from + this.tries >>> 0); this.tries++;
            h.set(start); block(h, tail, 0); block(h, tail, 64); bytesOf(h, sas, 28); h.set(FIRST); block(h, sas, 0); block(h, sas, 64);
            const v = h[0]; this.now = (v >>> 24 | v >>> 8 & 0xff00 | (v & 0xff00) << 8 | v << 24) >>> 0; this.now %= 1e6; this.found = (this.now - right) % d === 0;
        }
        return this.found;
    }
    /* The number of the last try, and the digits worked out anew from whole messages. */
    get number() { const b = this.mine.number.slice(); new DataView(b.buffer).setUint32(12, this.from + this.tries - 1 >>> 0); return b; }
    again() { return digits(says(this.left), says({ ...this.mine, number: this.number })); }
}

/* The digits of the lesson's picture. We tried numbers until a pairing showed them. This is the one. */
export function pictured() { const f = new Fitting(numbersOf("picture"), 6, 274961); f.tries = 1109893; f.step(1); return f.now; }

/* A word stands for a class's own numbers: the same word, the same pairings. */
export const numbersOf = (word, k = 0) => stream(`six ${word} ${k}`);
