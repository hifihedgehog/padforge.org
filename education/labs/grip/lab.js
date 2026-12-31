/* The grip lab: hands as dots on a line, and controllers that are made for one length of hand. Four things to do: one size for
   everybody, two sizes, what the spread does, and real controllers beside a hand. */

import { Controls } from "../lib/input.js";
import { calm } from "../lib/look.js";
import { by, picture, tall } from "../lib/museum.js";
import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, stat, choice, slider, button, paste, tasks, top, say, fmt } from "../lib/ui.js";
import * as M from "./model.js";

const controls = new Controls(); top(null);                     // a real controller is heard, and there is none on the screen to pick

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), whole = v => fmt(v, v % 1 ? 1 : 0);
const NS = "http://www.w3.org/2000/svg", EDGE = 28, KEPT = [];
let leave = [];                                                 // what the running activity wants undone when another one starts
const hear = (what, fn) => leave.push(controls.on(what, fn));

/* ---- the class: the practice class, or the notes that somebody typed ---- */

let hands, own, avg, rule = clamp(Math.round(+setup.rule) || M.RULE, 1, 20);
function group(list) { own = list.length > 1; hands = [...(own ? list : M.PRACTICE)].sort((a, b) => a - b); avg = M.average(hands); }
group(M.fromWord(setup.hands));

/* ---- drawing ---- */

const DEFS = `<defs><g id="grip-hand"><path class="skin" d="${M.HAND}"/><path class="crease" d="${M.CREASES}"/><path class="wrist" d="${M.WRIST}"/></g>`
    + `<g id="grip-pad"><path class="shell" d="${M.PAD}"/><path class="parts" d="${M.PAD_PARTS}"/></g></defs>`;
const n1 = v => Math.round(v * 10) / 10;
const text = (x, y, s, c = "", at = "middle") => `<text x="${n1(x)}" y="${n1(y)}" text-anchor="${at}" class="${c}">${s}</text>`;
const line = (x1, y1, x2, y2, c) => `<path class="${c}" d="M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}"/>`;
const rect = (x, y, w, h, c, r = 0) => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(Math.max(0, w))}" height="${n1(Math.max(0, h))}" rx="${r}" class="${c}"/>`;
const handAt = (x, y, mm, k, c = "") => `<g class="hand-shape ${c}" transform="translate(${n1(x)} ${n1(y)}) scale(${(mm * k / 100).toFixed(4)} ${(-mm * k / 100).toFixed(4)})"><use href="#grip-hand"/></g>`;
const padAt = (x, y, wide, c = "") => `<g class="pad-shape ${c}" transform="translate(${n1(x)} ${n1(y - wide * M.PAD_TALL / 200)}) scale(${(wide / 100).toFixed(4)})"><use href="#grip-pad"/></g>`;

/* A drawing that fills its box and is drawn again when the box changes. */
class Drawing {
    constructor(root, label) {
        this.root = root; root.classList.add("grip-draw"); root.tabIndex = 0; root.setAttribute("role", "application"); root.setAttribute("aria-label", label);
        this.svg = document.createElementNS(NS, "svg"); this.svg.setAttribute("aria-hidden", "true"); this.svg.innerHTML = DEFS + "<g></g>"; this.g = this.svg.lastElementChild; root.append(this.svg);
        const o = new ResizeObserver(() => { const b = root.getBoundingClientRect(); this.w = b.width; this.h = b.height; this.u = clamp(b.width / 720, 1, 1.45); this.svg.style.fontSize = `${14 * this.u}px`; this.draw(); }); o.observe(root); leave.push(() => o.disconnect());
    }
    /* The scale under the drawing: a line, its numbers, and the average as the point where it balances. */
    axis(X, lo, hi, y, step = 5) {
        const u = this.u; let s = line(EDGE - 10, y, this.w - EDGE + 10, y, "axis"); const every = (X(step) - X(0)) < 34 * u ? step * 2 : step;
        for (let v = Math.ceil(lo); v <= hi; v++) { const big = v % step === 0; if (big || X(1) - X(0) > 4) s += line(X(v), y, X(v), y + (big ? 8 : 4) * u, "tick"); if (v % every === 0) s += text(X(v), y + 25 * u, v, "num"); }
        const x = clamp(X(avg), 62 * u, this.w - 62 * u);
        return s + `<path class="balance" d="M${n1(X(avg))} ${n1(y + 2)}l${7 * u} ${11 * u}h${-14 * u}z"/>` + text(x, y + 46 * u, `average ${whole(+avg.toFixed(1))} mm`, "cold");
    }
}

/* Hands on a line. Each size is a strip as wide as the rule allows, and above it stands the controller. */
class Line extends Drawing {
    sizes = []; picked = null; active = 0; from = null;
    constructor(root, { size, pick }) {
        super(root, `${hands.length} hands on a line from ${hands[0]} to ${hands.at(-1)} millimeters. Arrow keys go from hand to hand.`);
        this.tell = { size, pick }; const lo = Math.floor((hands[0] - 5) / 5) * 5, hi = Math.ceil((hands.at(-1) + 5) / 5) * 5, more = Math.max(0, 50 - (hi - lo)) / 2;
        this.lo = lo - Math.ceil(more / 5) * 5; this.hi = hi + Math.ceil(more / 5) * 5;
        root.addEventListener("keydown", e => { const n = hands.length - 1, i = this.picked, to = { ArrowRight: i === null ? 0 : Math.min(n, i + 1), ArrowLeft: i === null ? n : Math.max(0, i - 1), Home: 0, End: n }[e.key]; if (to === undefined) return; e.preventDefault(); pick(to); });
        let id = null, start, moved;
        const at = e => { const b = root.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
        const near = (x, y, far) => { let k = null, d = far; this.dots.forEach((q, i) => { const e = Math.hypot(q.x - x, q.y - y); if (e < d) { d = e; k = i; } }); return k; };
        root.addEventListener("pointerdown", e => {
            const [x, y] = at(e); if (y < this.low) return; id = e.pointerId; moved = false; root.setPointerCapture(id); start = [x, y];
            if (!this.sizes.length) return;
            const mm = this.mm(x), gap = i => Math.abs(this.sizes[i] - mm); this.active = this.sizes.reduce((b, _, i) => gap(i) < gap(b) ? i : b, 0); this.off = gap(this.active) <= rule + 2 ? this.sizes[this.active] - mm : 0;
        });
        root.addEventListener("pointermove", e => {
            const [x, y] = at(e); if (e.pointerId !== id) { root.classList.toggle("grab", y >= this.low && this.sizes.length > 0); return; }
            if (!moved && Math.abs(x - start[0]) < 5) return; moved = true;
            if (this.sizes.length) size(this.active, this.mm(x) + this.off); else { const i = near(x, this.dots[0].y, 60); if (i !== null && i !== this.picked) pick(i); }
        });
        const up = e => { if (e.pointerId !== id) return; id = null; if (moved || e.type === "pointercancel") return; const [x, y] = at(e), i = near(x, y, e.pointerType === "mouse" ? 16 : 26); if (i !== null) pick(i); else if (this.sizes.length) size(this.active, this.mm(x)); };
        root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up);
    }
    mm(x) { return this.lo + (x - EDGE) / this.k; }
    draw() {
        const { w, h, u, lo, hi, sizes } = this; if (!w || !h) return;
        const k = this.k = (w - 2 * EDGE) / (hi - lo), X = v => EDGE + (v - lo) * k, base = h - 58 * u, n = Math.max(1, sizes.length), many = sizes.length > 1;
        // Each dot stands at its own number. Where two would touch, one goes on top of the other.
        let r = clamp(k * 0.72, 5, 15), last; const pile = () => { last = []; this.dots = hands.map(v => { const x = X(v); let i = 0; while (last[i] !== undefined && x - last[i] < 2 * r - 0.5) i++; last[i] = x; return { v, x, y: base - r - 3 - i * 2 * r }; }); return last.length * 2 * r; };
        for (let t = 0; t < 4 && pile() > h * 0.42; t++) r *= Math.max(0.3, h * 0.42 / (last.length * 2 * r)); if (r < 2) r = 2;
        const strip = base - Math.max(84 * u, last.length * 2 * r + 24), foot = strip - 38 * u; this.low = strip - 34 * u;
        // The hand and the controllers above, all to one scale.
        const s = Math.min((foot - 12 - 22 * u) / (hi * 1.13), (w - 40 - 18 * n) / (n * 0.9 * hi + 0.72 * hi)), top = 12 + Math.max(0, foot - 12 - 22 * u - s * hi * 1.13) / 2, wrist = top + s * hi, pw = 0.9 * hi * s, hw = 0.72 * hi * s, room = (sizes.length > 2 ? 30 : sizes.length ? 22 : 0) * u, gap = (w - room - n * pw - hw) / (n + 2), right = w - room - gap, hx = right - hw / 2 + 0.056 * hi * s, mid = top + s * hi * 0.5, tight = pw < 128 * u, i = this.picked, mm = i === null ? avg : hands[i];
        let o = "";
        sizes.forEach((q, j) => { o += rect(right - hw - 6, wrist - (q + rule) * s, hw + 12, 2 * rule * s, "zone"); });
        o += line(right - hw - 6, wrist, right + 6, wrist, "from") + handAt(hx, wrist, mm, s, i === null ? "plain" : "");
        sizes.forEach((q, j) => {
            const y = wrist - q * s, x = right + 11; o += line(right - hw - 6, y - rule * s, right + 6, y - rule * s, "zone-edge") + line(right - hw - 6, y + rule * s, right + 6, y + rule * s, "zone-edge");
            if (many) o += text(x + j % 2 * 11 * u, y + 5 * u, j + 1, "live", "start"); else if (2 * rule * s > 14 * u) o += text(x, y - rule * s + 5 * u, q + rule, "live", "start") + text(x, y + rule * s + 5 * u, q - rule, "live", "start");
        });
        const missing = i === null || !sizes.length ? 0 : Math.min(...sizes.map(q => Math.abs(hands[i] - q))) - rule, short = i !== null && sizes.length && hands[i] < sizes.reduce((a, b) => Math.abs(b - hands[i]) < Math.abs(a - hands[i]) ? b : a);
        this.miss = missing > 0 ? { mm: missing, short } : null;
        o += text(tight ? right - hw / 2 : clamp(right - hw / 2, 90, w - 82 * u), foot - 4, i === null ? tight ? "average" : "the average hand" : tight ? `${hands[i]} mm` : `a hand of ${hands[i]} mm`, i === null ? "" : "cold");
        for (let j = 0; j < n; j++) { const x = gap + pw / 2 + j * (pw + gap), q = sizes[j] ?? avg; o += padAt(x, mid, 0.9 * q * s, sizes.length ? "" : "ghost") + text(x, foot - 4, sizes.length ? `${many ? j + 1 + ": " : ""}${tight ? "" : "made for "}${q} mm` : "made for the average", sizes.length ? "live" : ""); }
        // The strips and the dots.
        const tags = [];
        sizes.forEach((q, j) => {
            const x0 = X(q - rule), x1 = X(q + rule), y = strip - 13 * u - (tags.some(t => Math.abs(t - X(q)) < 72 * u) ? 30 * u : 0); tags.push(X(q));
            o += `<g class="strip"><rect class="wash" x="${n1(x0)}" y="${strip}" width="${n1(x1 - x0)}" height="${base - strip}"/>` + line(x0, strip, x0, base, "edge") + line(x1, strip, x1, base, "edge") + line(X(q), y, X(q), strip, "edge");
            o += rect(X(q) - 31 * u, y - 14 * u, 62 * u, 28 * u, "tag", 14 * u) + text(X(q), y + 5 * u, many ? `${j + 1}: ${q}` : q, "tag-text") + "</g>";
        });
        o += line(X(avg), strip + 4, X(avg), base, "mean");
        this.dots.forEach((d, j) => { const on = M.fits(d.v, sizes, rule); o += `<circle class="${on ? "in" : "out"}${this.show ? " show" : ""}" ${this.show && on ? `style="animation-delay:${j * 28}ms"` : ""} cx="${n1(d.x)}" cy="${n1(d.y)}" r="${n1(on ? r - 0.5 : r - 1.5)}"/>`; });
        if (i !== null) o += `<circle class="ring" cx="${n1(this.dots[i].x)}" cy="${n1(this.dots[i].y)}" r="${n1(r + 4)}"/>`;
        this.g.innerHTML = o + this.axis(X, lo, hi, base); this.show = false;
    }
}

/* One line for each hand, as long as the hand is far from the average. */
class Rows extends Drawing {
    percent = 100; picked = null;
    constructor(root, { pull, pick }) {
        super(root, `${hands.length} lines from the average to each hand. Arrow keys go from hand to hand.`);
        const far = Math.max(12, ...hands.map(v => Math.abs(v - avg))) * 1.5; this.lo = avg - far - 2; this.hi = avg + far + 2; let id = null, held, y0, moved;
        root.addEventListener("keydown", e => { const n = hands.length - 1, i = this.picked, to = { ArrowUp: i === null ? 0 : Math.min(n, i + 1), ArrowRight: i === null ? 0 : Math.min(n, i + 1), ArrowDown: i === null ? n : Math.max(0, i - 1), ArrowLeft: i === null ? n : Math.max(0, i - 1), Home: 0, End: n }[e.key]; if (to === undefined) return; e.preventDefault(); pick(to); });
        const at = e => { const b = root.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
        root.addEventListener("pointerdown", e => { const [x, y] = at(e), i = clamp(Math.round((this.base - 10 - y) / this.row - 0.5), 0, hands.length - 1); id = e.pointerId; root.setPointerCapture(id); held = i; y0 = x; moved = false; pick(i); });
        root.addEventListener("pointermove", e => { if (e.pointerId !== id) return; const [x] = at(e), d = hands[held] - avg; if (!moved && Math.abs(x - y0) < 5) return; moved = true; if (Math.abs(d) > 1) pull(clamp((this.lo + (x - EDGE) / this.k - avg) / d * 100, 0, 150)); });
        root.addEventListener("pointerup", e => { if (e.pointerId === id) id = null; }); root.addEventListener("pointercancel", () => { id = null; });
    }
    draw() {
        const { w, h, u, lo, hi } = this; if (!w || !h) return; const k = this.k = (w - 2 * EDGE) / (hi - lo), X = v => EDGE + (v - lo) * k, base = this.base = h - 58 * u, now = M.squeeze(hands, this.percent), head = 34 * u, row = this.row = (base - head - 10) / hands.length, r = clamp(row * 0.4, 2.5, 10), mad = M.spread(now);
        let o = `<rect class="wash" x="${n1(X(avg - rule))}" y="${head}" width="${n1(2 * rule * k)}" height="${n1(base - head)}"/>` + line(X(avg - rule), head, X(avg - rule), base, "edge") + line(X(avg + rule), head, X(avg + rule), base, "edge") + text(X(avg), head - 11 * u, `our rule: ${rule} mm to each side`, "live");
        now.forEach((v, i) => { const y = base - 10 - (i + 0.5) * row, on = M.fits(v, [avg], rule); o += line(X(avg), y, X(v), y, `far ${on ? "on" : ""}${i === this.picked ? " held" : ""}`) + `<circle class="${on ? "in" : "out"}" cx="${n1(X(v))}" cy="${n1(y)}" r="${n1(r)}"/>`; });
        o += line(X(avg), head, X(avg), base, "mean full");
        const y = base - 10 - 0.9 * row, x1 = X(avg + mad), low = Math.max(24 * u, row * 1.6); o += rect(X(avg), base - low, x1 - X(avg), 9 * u, "mad", 2) + text(x1 + 8, base - low + 10 * u, `${fmt(mad, 1)} mm, the mean distance`, "cold halo", "start");
        if (this.picked !== null) { const i = this.picked, v = now[i], q = base - 10 - (i + 0.5) * row, left = v < avg; o += `<circle class="ring" cx="${n1(X(v))}" cy="${n1(q)}" r="${n1(r + 4)}"/>` + text(X(v) + (left ? -r - 8 : r + 8), q + 5 * u, `${fmt(Math.abs(v - avg), 1).replace(/\.0$/, "")} mm`, "cold halo", left ? "end" : "start"); }
        this.g.innerHTML = o + this.axis(X, lo, hi, base, 10);
    }
}

/* ---- the parts every activity has ---- */

const TABS = [["one", "One size"], ["two", "Two sizes"], ["spread", "Spread"], ["pads", "Pads"]];
function build() {
    for (const f of leave) f(); leave = []; hand.classList.remove("grip-typing"); for (const r of [stage, hand, notes]) { r.replaceChildren(); r.scrollTop = 0; }
    const word = el("div", "word", stage); word.setAttribute("aria-live", "polite"); const box = el("div", "", stage);
    choice(el("div", "", hand), "What to do", TABS, doing, go).root.querySelector("legend").className = "vh";
    return { box, stats: el("div", "stats", hand), panel: el("div", "panel", hand), steps: el("div", "", notes), table: el("div", "", notes), tell(t, kind = "") { word.className = "word " + kind; word.textContent = t; } };
}

/* Our rule, in words and as a number that a student may change. */
function rulePanel(fn) {
    const p = el("div", "panel grip-rule", hand); el("h2", "", p, "Our rule"); const t = el("p", "", p), q = [];
    const words = () => { t.replaceChildren("A controller fits a hand that is at most ", el("b", "", null, `${rule} mm`), " shorter or longer than the hand it was made for."); };
    slider(p, "Allowed", { min: 1, max: 20, step: 1, value: rule, unit: "mm", slim: true }, v => { rule = v; keep({ rule: v === M.RULE ? null : v }); words(); fn(); }); words();
}

/* Whose hands are these? */
function classPanel() {
    const p = el("div", "panel", hand); let form = null; const c = choice(p, "Whose hands?", [["practice", "Practice class"], ["own", "Our own"]], own ? "own" : "practice", v => { if (v === "own") open(); else if (own) use([]); else shut(); });
    const note = el("p", "quiet", p, own ? `${hands.length} notes without names. The link carries them too.` : "25 made-up hands, after a published table."); note.style.marginTop = "8px";
    const shut = () => { form?.root.remove(); form = null; note.hidden = false; hand.classList.remove("grip-typing"); };
    const open = () => {
        if (form) return; note.hidden = true; hand.classList.add("grip-typing"); form = paste(p, { title: "Type the notes, in millimeters", hint: "No names. They stay in this page and in its link.", rows: 3 }, rows => {
            const r = M.readHands(rows); if (r.hands.length < 2) { form.root.querySelector(".row .quiet").textContent = "Two hands or more, please."; return; }
            use(r.hands); say(`${r.hands.length} hands${r.cm ? ", turned from centimeters into millimeters" : ""}${r.odd ? `. ${r.odd} left out, because no hand is that long` : ""}.`, true);
        });
        const t = form.root.querySelector("textarea"); t.placeholder = "171, 168, 180"; if (own) t.value = hands.join(", "); t.style.marginTop = "6px"; t.focus({ preventScroll: true });
    };
    const use = list => { group(list); KEPT.length = 0; tried = false; guess = null; places = {}; keep({ hands: own ? M.toWord(list) : null, at: null }); go(doing); };
    return c;
}

/* ---- One size, Two sizes ---- */

let tried = false, guess = null, places = {};                   // the guess and the places of the sizes stay while the page is open
if (setup.at) { const a = String(setup.at).split("-").map(Number).filter(v => v >= 80 && v <= 260); if (a.length === 1) { places.one = a; tried = true; } else if (a.length) places.two = a.slice(0, 3); }
const middles = k => Array.from({ length: k }, (_, i) => Math.round(hands[0] + (hands.at(-1) - hands[0]) * (i + 0.5) / k));

function sizing(kind) {
    const ui = build(), n = hands.length, one = kind === "one", seen = new Set(), sizes = one ? tried ? places.one ??= [Math.round(avg)] : [] : places.two ??= middles(2), of = c => `${c} of ${n}`;
    const v = new Line(ui.box, { size: (i, mm) => put(i, mm), pick }); v.sizes = sizes;
    const sf = stat(ui.stats, "Fits", { tone: "live" }), sp = stat(ui.stats, "In percent", { digits: 0, unit: "%" }); let scales = [], loose = false;
    const now = () => M.count(hands, sizes, rule), most = () => M.best(hands, sizes.length, rule);
    const table = new Readings(ui.table, { title: "Your choices", file: "sizes", max: 30, tools: ["copy", "clear"], empty: "Press Keep this choice, and it stays here.", columns: [{ key: "made", name: "made for", digits: 0 }, { key: "rule", name: "rule", digits: 0 }, { key: "fits", name: "fits", digits: 0 }, { key: "part", name: "%", digits: 0 }] });
    if (KEPT.length) table.set(KEPT); table.onChange = rows => { KEPT.splice(0, KEPT.length, ...rows); check(); };
    const save = () => { if (!sizes.length) return attempt(); const c = now(); table.add({ made: [...sizes].sort((a, b) => a - b).join(" + "), rule, fits: c, part: c / n * 100, k: sizes.length }); };

    function panel() {
        ui.panel.replaceChildren(); scales = [];
        if (!sizes.length) {
            slider(ui.panel, "Your guess", { min: 0, max: n, step: 1, value: guess ?? Math.round(n / 2), unit: `of ${n}` }, g => { guess = g; });
            const row = el("div", "row", ui.panel); row.style.marginTop = "8px"; button(row, "Try it", attempt, "ember"); return;
        }
        const box = el("div", "grip-sizes", ui.panel);
        sizes.forEach((s, i) => { scales.push(slider(box, one ? "Made for" : `Size ${i + 1}`, { min: v.lo, max: v.hi, step: 1, value: s, unit: "mm", slim: true }, mm => put(i, mm, true))); });
        const row = el("div", "row tight", ui.panel); row.style.marginTop = "8px"; button(row, "Keep this choice", save, "ember");
        if (one) button(row, "The average", () => { put(0, avg); }).title = "Back to the average hand"; else button(row, sizes.length > 2 ? "Two sizes" : "Add a third", () => { if (sizes.length > 2) sizes.pop(); else { sizes.splice(0, 3, ...middles(3)); } v.active = 0; loose = false; panel(); draw(); talk(); });
    }
    function attempt() {
        tried = true; sizes[0] = Math.round(avg); places.one = sizes; v.show = !calm(); keep({ at: sizes[0] }); panel(); draw();
        ui.tell(`Made for the average hand, it fits ${of(now())}.${guess === null ? "" : ` Your guess was ${guess}.`}`); check(); ui.panel.querySelector("button.ember").focus({ preventScroll: true });
    }
    function put(i, mm, typed) {
        const s = clamp(Math.round(mm), v.lo, v.hi); if (sizes[i] === s) return; sizes[i] = s; loose = true; v.active = i; if (!typed) scales[i].set(s); keep({ at: sizes.join("-") }); draw(); talk(); check();
    }
    function pick(i) {
        v.picked = i; v.draw(); const m = v.miss, on = sizes.length && !m; if (m) seen.add(i);
        const t = !sizes.length ? `This hand is ${hands[i]} mm long. ${hands[i] === Math.round(avg) ? "That is the average." : `The average is ${whole(+avg.toFixed(1))} mm.`}` : on ? `This hand is ${hands[i]} mm long. It fits.` : `This hand is ${hands[i]} mm long, ${m.mm} mm too ${m.short ? "short" : "long"}.`;
        ui.tell(t); check();
    }
    function talk() {
        const c = now(), top = loose && c === most(), made = sizes.length === 1 ? `Made for ${sizes[0]} mm, it fits` : `Made for ${sizes.slice(0, -1).join(", ")} and ${sizes.at(-1)} mm, they fit`;
        ui.tell(`${made} ${of(c)}.${top ? ` No other ${["", "place", "two", "three"][sizes.length]} can do better.` : ""}`, top ? "good" : "");
    }
    function draw() { v.draw(); const c = now(); sf.set(sizes.length ? of(c) : null); sp.set(sizes.length ? c / n * 100 : null); }
    const kept = k => table.rows.some(r => r.k === k && r.rule === rule && r.fits === M.best(hands, k, rule));
    const check = tasks(ui.steps, one ? [
        { text: `Guess how many of the ${n} one controller fits. Then press Try it.`, hint: "It is made for the average hand. Our rule says what fits.", done: () => tried },
        { text: "Touch a dot that is left out. How much is missing?", hint: "The strip across the hand is what the rule allows.", done: () => seen.size > 0 },
        { text: "Move the controller along the line. Where does it fit the most hands?", hint: "Drag the strip, or use the slider.", done: () => loose && now() === most() },
        { text: "Keep that choice and copy it to your sheet.", done: () => kept(1) },
        { text: "Allow 10 mm in our rule. How many does one size fit now?", done: () => rule >= 10 },
    ] : [
        { text: "Move size 1 and size 2. Fit as many hands as you can.", hint: "Drag a strip, or use its slider.", done: () => loose },
        { text: "Find two sizes that fit the most.", hint: "The line at the top says when no other two do better.", done: () => sizes.length === 2 && now() === most() },
        { text: "Keep that choice and copy it to your sheet.", done: () => kept(2) },
        { text: "Whom do your two sizes leave out? Touch two of those dots.", done: () => seen.size > 1 },
        { text: "Would a third size be worth it? Say why.", hint: "Add a third, and see how many more it fits." },
    ], { keep: true });

    rulePanel(() => { loose = loose || !one; draw(); if (sizes.length) talk(); check(); }); classPanel(); panel(); draw();
    if (one && !tried) ui.tell(`One controller for the average hand. How many of the ${n} does it fit?`); else if (one) ui.tell(`Made for ${sizes[0]} mm, it fits ${of(now())}.${guess === null ? "" : ` Your guess was ${guess}.`}`); else ui.tell(`Two sizes for ${n} hands. Where do they fit the most?`);
    // A real controller: D-pad or stick along the line, A keeps the choice, B takes the other size.
    const step = d => { if (sizes.length) put(v.active, sizes[v.active] + d); else pick(clamp((v.picked ?? (d > 0 ? -1 : n)) + d, 0, n - 1)); };
    hear("press", b => { if (b === "left") step(-1); else if (b === "right") step(1); else if (b === "a") save(); else if (b === "b" && sizes.length > 1) { v.active = (v.active + 1) % sizes.length; say(`Size ${v.active + 1}`, true); } });
    glide(step); check();
}

/* A stick that is held moves on and on, faster the farther it leans. */
function glide(step) { let sum = 0, was = 0; hear("frame", (s, now) => { const t = Math.min(50, now - was); was = now; if (Math.abs(s.lx) < 0.3) { sum = 0; return; } sum += s.lx * t / 60; while (Math.abs(sum) >= 1) { step(Math.sign(sum)); sum -= Math.sign(sum); } }); }

/* ---- Spread: the average stays, and the count changes ---- */

function apart() {
    const ui = build(), n = hands.length, v = new Rows(ui.box, { pull: p => set(Math.round(p / 5) * 5), pick }); let far = false; const end = Math.max(...hands.map(x => Math.abs(x - avg)));
    const sa = stat(ui.stats, "Average", { digits: 1, unit: "mm", tone: "cold" }), ss = stat(ui.stats, "Spread", { digits: 1, unit: "mm", tone: "cold" }), sf = stat(ui.stats, "One size fits", { digits: 0, tone: "live" });
    const sl = slider(ui.panel, "How far apart the hands are", { min: 0, max: 150, step: 5, value: 100, unit: "%" }, p => set(p, true)), row = el("div", "row tight", ui.panel); row.style.marginTop = "6px";
    button(row, "Together", () => set(v.percent - 25)); button(row, "Apart", () => set(v.percent + 25)); button(row, "As they are", () => set(100));
    const fit = () => M.count(M.squeeze(hands, v.percent), [avg], rule), draw = () => { v.draw(); sa.set(avg); ss.set(M.spread(M.squeeze(hands, v.percent))); sf.set(fit()); };
    function set(p, typed) { p = clamp(p, 0, 150); if (p === v.percent) return; v.percent = p; v.picked = null; if (!typed) sl.set(p); draw(); talk(); check(); }
    function talk() { const c = fit(); ui.tell(v.percent === 100 ? `The class as it is. One size for the average fits ${c} of ${n}.` : `The average is still ${whole(+avg.toFixed(1))} mm. One size for it now fits ${c} of ${n}.`); }
    function pick(i) { v.picked = i; const x = M.squeeze(hands, v.percent)[i], d = Math.abs(x - avg); if (v.percent === 100 && d > end - 0.01) far = true; v.draw(); ui.tell(`This hand is ${whole(+x.toFixed(1))} mm long, ${whole(+d.toFixed(1))} mm from the average.`); check(); }
    const check = tasks(ui.steps, [
        { text: "Touch the hand that is farthest from the average. How far is it?", hint: "Each line is one hand's distance from the average.", done: () => far },
        { text: "Push the hands together until one size fits half of them.", hint: "Drag a dot toward the middle, or use the slider.", done: () => fit() >= n / 2 && v.percent < 100 },
        { text: "Pull them apart to 150 percent. How many fit now?", done: () => v.percent >= 150 },
        { text: "Which number changed together with the count: the average or the spread?" },
    ], { keep: true });
    ui.table.className = "panel grip-say"; el("h2", "", ui.table, "What the spread is"); el("p", "", ui.table, "Take each hand's distance from the average. Add them all up, and divide by the number of hands."); const sum = hands.reduce((q, x) => q + Math.abs(x - avg), 0); el("p", "grip-sum", ui.table, `${whole(+sum.toFixed(1))} ÷ ${n} = ${fmt(sum / n, 1)} mm`); el("p", "quiet", ui.table, "That is this class as it is.");
    rulePanel(() => { draw(); talk(); check(); }); classPanel(); draw(); ui.tell("Each line is one hand's distance from the average. Their mean is the spread.");
    hear("press", b => { if (b === "left") set(v.percent - 5); else if (b === "right") set(v.percent + 5); else if (b === "a") set(100); }); glide(d => set(v.percent + 5 * d)); check();
}

/* ---- Pads: real controllers beside a hand, all to one scale ---- */

const DUKE = by("duke").size.mm;
const WIDTHS = [["model", `${fmt(DUKE[0], 0)} mm`, DUKE[0], "by our own measurement on photos", "the width that we measured on photos"], ["ifixit", `${fmt(M.mm(6.25), 0)} mm`, M.mm(6.25), "by one source", "the width that iFixit gives"], ["others", `${fmt(M.mm(7), 0)} mm`, M.mm(7), "by two others", "the width that Dimensions.com and Engadget give"]];
const BESIDE = [["controllers", "Controller S"], ["nes", "NES pad"], ["dualsense", "DualSense"], ["nano", "Nano"]];
const wide = id => by(id).size.mm[0];

function pads() {
    const ui = build(), seen = new Set(); let mm = clamp(Math.round(+setup.hand) || 175, 120, 210), src = WIDTHS.some(w => w[0] === setup.width) ? setup.width : "model", other = BESIDE.some(b => b[0] === setup.beside) ? setup.beside : "controllers", on = false;
    const v = new Drawing(ui.box, "Two controllers and a hand, drawn to one scale."), holders = [0, 1].map(() => { const d = el("div", "grip-real"); v.root.insertBefore(d, v.svg); return d; }); v.root.removeAttribute("tabindex"); v.root.setAttribute("role", "img");
    const W = () => WIDTHS.find(w => w[0] === src), sh = stat(ui.stats, "Hand", { digits: 0, unit: "mm", tone: "cold" }), sd = stat(ui.stats, "Duke", { digits: 0, unit: "mm", tone: "live" }), so = stat(ui.stats, "The other", { digits: 0, unit: "mm" });
    const like = () => { const a = M.BY_AGE.reduce((p, q) => Math.abs(q[1] - mm) < Math.abs(p[1] - mm) ? q : p); return Math.abs(a[1] - mm) < 3.6 ? a[0] : null; }, tag = id => { const p = by(id); return `${id === "duke" ? "The Duke" : BESIDE.find(b => b[0] === id)[1]}, ${p.year}`; };
    const fill = () => { holders[0].replaceChildren(picture("duke", { view: "front", sizes: "480px" })); holders[1].replaceChildren(picture(other, { view: "front", sizes: "480px" })); };
    v.draw = function () {
        const { w, h, u } = this; if (!w || !h) return; const a = W()[2], b = wide(other), t1 = tall("duke", "front"), room = 32 * u, most = Math.max(...WIDTHS.map(q => q[2])), h2 = Math.max(...BESIDE.map(([id]) => wide(id) * tall(id, "front")));
        const s = Math.min((w - 48) / (0.72 * 210 + most), (h - 2 * room - 30) / (most * t1 + h2), (h - 62) / (1.13 * 210)), px = w - 16 - most * s / 2, y1 = Math.max(12, (h - (most * t1 + h2) * s - 2 * room - 10) / 2), y2 = y1 + most * t1 * s + room + 10, wrist = (h + 210 * 1.0 * s) / 2 - 4;
        const put = (e, x, y, wd, t) => { Object.assign(e.style, { left: `${x - wd * s / 2}px`, top: `${y}px`, width: `${wd * s}px`, height: `${wd * t * s}px` }); }; put(holders[0], px, y1 + (most - a) * t1 * s, a, t1); put(holders[1], px, y2, b, tall(other, "front"));
        const rule_ = (wd, y, name) => line(px - wd * s / 2, y, px + wd * s / 2, y, "size") + line(px - wd * s / 2, y - 6, px - wd * s / 2, y + 6, "size") + line(px + wd * s / 2, y - 6, px + wd * s / 2, y + 6, "size") + text(clamp(px, name.length * 3.8 * u + 6, w - name.length * 3.8 * u - 6), y + 19 * u, name, "live halo");
        const hx = on ? px - a * s * 0.18 : 14 + 0.413 * 210 * s, hy = on ? Math.max(y1 + most * t1 * s + 6, mm * s + 12) : wrist, age = like();
        this.g.innerHTML = handAt(hx, hy, mm, s, on ? "over" : "") + (on ? "" : text(hx - 0.02 * mm * s, wrist - mm * s - 10, `${mm} mm`, "cold") + text(clamp(hx - 0.056 * mm * s, 84, 400), Math.min(h - 8, wrist + 0.13 * mm * s + 20), age ? `average at ${age} years` : "", ""))
            + rule_(a, y1 + most * t1 * s + 9, `${tag("duke")}: ${fmt(a, 0)} mm`) + rule_(b, y2 + b * tall(other, "front") * s + 9, `${tag(other)}: ${fmt(b, 0)} mm`);
    };
    const p1 = slider(ui.panel, "The hand", { min: 120, max: 210, step: 1, value: mm, unit: "mm" }, x => { mm = x; keep({ hand: x === 175 ? null : x }); draw(); talk("hand"); check(); });
    const top_ = el("div", "row tight", ui.panel); top_.style.margin = "4px 0 0"; const over = button(top_, "Hand on the Duke", () => { on = !on; over.setAttribute("aria-pressed", on); draw(); }); over.setAttribute("aria-pressed", "false"); button(top_, "Print true size", print_).title = "Both controllers as large as they are, on paper";
    const p2 = el("div", "panel", hand); choice(p2, "How wide is the Duke? The sources disagree.", WIDTHS.map(w => [w[0], w[1]]), src, x => { src = x; seen.add(x); keep({ width: x === "model" ? null : x }); draw(); talk("width"); check(); });
    const p3 = el("div", "panel grip-wrap", hand); choice(p3, "Under it", BESIDE, other, x => { other = x; seen.add(x); keep({ beside: x === "controllers" ? null : x }); fill(); draw(); talk("other"); check(); });
    const draw = () => { v.draw(); sh.set(mm); sd.set(W()[2]); so.set(wide(other)); };
    function talk(what) {
        const a = W()[2], b = wide(other), age = like();
        if (what === "width") ui.tell(`${W()[1]} ${W()[3]}. The sources are ${fmt(M.mm(7) - M.mm(6.25), 0)} mm apart.`);
        else if (what === "hand") ui.tell(`This hand is ${mm} mm long${age ? `, the average at ${age} years` : ""}. The Duke is ${fmt(a, 0)} mm wide.`);
        else if (other === "controllers") ui.tell(`The Controller S is ${fmt(b, 0)} mm wide, ${fmt(b / a * 100, 0)} percent of the Duke. Two writers call it “about two-thirds” of its size.`);
        else ui.tell(`The ${BESIDE.find(q => q[0] === other)[1]} of ${by(other).year} is ${fmt(b, 0)} mm wide, ${fmt(b / a * 100, 0)} percent of the Duke.`);
    }
    function print_() {
        document.querySelector(".grip-paper")?.remove(); const box = el("div", "grip-paper", document.body);
        for (const [id, wd, by_] of [["duke", W()[2], W()[4]], [other, wide(other), other === "controllers" ? WIDTHS[0][4] : ""]]) {
            const page = el("section", "", box); el("h1", "", page, `${by(id).name}`); el("p", "", page, `${by(id).year}. True size: ${fmt(wd, 0)} mm wide${by_ ? ", " + by_ : ""}. Lay your hand on it.`);
            const f = el("div", "grip-true", page); f.style.width = `${wd}mm`; f.style.height = `${(wd * tall(id, "front")).toFixed(1)}mm`; f.append(picture(id, { view: "front", sizes: "960px" }));
            el("div", "grip-check", page); el("p", "", page, "This line is 100 mm long. If your ruler says something else, print again at 100 percent."); el("p", "quiet", page, "PadForge Education, padforge.org/education. CC BY-NC-SA 4.0. The name belongs to its maker.");
        }
        document.body.classList.add("grip-print"); Promise.all([...box.querySelectorAll("img")].map(i => i.decode?.().catch(() => 0))).then(() => { if (!globalThis.lab.quiet) window.print(); });
    }
    const check = tasks(ui.steps, [
        { text: "Set the hand to 150 mm. Is the Duke wider than this hand is long?", done: () => mm >= 148 && mm <= 151 },
        { text: "Look at the Duke with the widths of the sources, 159 and 178 mm. What could explain the difference?", done: () => seen.has("ifixit") && seen.has("others") },
        { text: "Two writers call the Controller S “about two-thirds” of the Duke. Could they mean the width?", hint: "Put the NES pad under the Duke, then the Controller S again.", done: () => seen.has("nes") && seen.has("controllers") },
        { text: "Put the Nano of 2026 under the Duke.", done: () => seen.has("nano") },
        { text: "Print the true size, and lay your hand on it." },
    ], { keep: true });
    ui.table.className = "panel grip-say"; el("h2", "", ui.table, "What the sources say");
    const t = el("table", "table grip-sources", ui.table), hd = el("tr", "", el("thead", "", t)); for (const q of ["Source", "Width", "Weight"]) el("th", "", hd, q).scope = "col"; const tb = el("tbody", "", t);
    for (const d of M.DUKE) { const r = el("tr", "", tb); el("th", "", r, d.name).scope = "row"; el("td", "", r, d.inches ? `${fmt(M.mm(d.inches), 0)} mm` : "not given"); el("td", "", r, d.grams || d.ounces ? `${fmt(d.grams || d.ounces * 28.3495, 0)} g` : "not given"); }
    seen.add(src); fill(); draw(); ui.tell(`A hand and two controllers, all to one scale. How wide is the Duke?`);
    hear("press", b => { if (b === "left" || b === "right") { const x = clamp(mm + (b === "left" ? -1 : 1), 120, 210); p1.set(x); mm = x; draw(); talk("hand"); check(); } }); glide(d => { const x = clamp(mm + d, 120, 210); if (x === mm) return; p1.set(x); mm = x; draw(); talk("hand"); check(); }); check();
}
addEventListener("afterprint", () => { document.body.classList.remove("grip-print"); document.querySelector(".grip-paper")?.remove(); });

const DO = { one: () => sizing("one"), two: () => sizing("two"), spread: apart, pads };
let doing = DO[setup.do] ? setup.do : "one";
function go(what) { doing = what; const p = what === "one" ? tried && places.one : what === "two" ? places.two : null; keep({ do: what === "one" ? null : what, at: p ? p.join("-") : null }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
globalThis.lab = { controls, get hands() { return hands; }, get average() { return avg; }, get rule() { return rule; }, get sizes() { return places; }, get tried() { return tried; }, model: M };
DO[doing]();
