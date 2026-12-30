/* The buzz lab, for children who can hardly read. Shake: the motors of a controller run, and sprinkles jump on a bowl with clear
   wrap. Sound: nothing touches the bowl, a loud sound does the same. Guess: was it low or high? */

import { Controls } from "../lib/input.js";
import { Wire, canWire } from "../lib/wire.js";
import { tone } from "../lib/sound.js";
import { calm } from "../lib/look.js";
import { $, el, setup, keep, choice, button, tasks, top, say, reader } from "../lib/ui.js";
import { BUZZ, NOTE, noteSwing, Wrap, Sprinkles, run, rounds } from "./model.js";
import { Bowl } from "./bowl.js";
import { icon } from "./icons.js";

const controls = new Controls(), wire = new Wire(controls, { practice: false }), stage = $("#stage"), hand = $("#hand"), notes = $("#notes");
top(controls);
const LONG = 8, FEEL = 1.6, SLOW = 1 / 20;                       // seconds of a buzz, seconds of a guess, and how slow "Slow it down" is

/* ---- what shakes: the motors of a real controller, or the speaker ---- */

const motor = () => { try { return controls.source.kind === "real" && !!navigator.getGamepads()[controls.source.index]?.vibrationActuator?.playEffect; } catch { return false; } };
const shaker = {
    stops: [], again: 0,
    /* motor: the page can shake it. wire: it was picked in the browser's list and shakes. click: it could, after a click. hum: the speaker. */
    get way() { return wire.real ? "wire" : motor() ? "motor" : controls.source.kind === "real" && canWire() && /dualsense|dualshock|wireless controller/i.test(controls.source.name) ? "click" : "hum"; },
    start(low, high, seconds) {
        this.stop(); const way = this.way, go = way === "wire" ? () => wire.shake(low ? 1 : 0, high ? 1 : 0) : () => controls.rumble({ strong: low ? 1 : 0, weak: high ? 1 : 0, ms: Math.min(5000, seconds * 1000) });
        if (way === "wire" || way === "motor") { go(); this.again = setInterval(go, way === "wire" ? 900 : 4000); return; }
        if (low) this.stops.push(tone(BUZZ.low.hz, seconds * 1000, { gain: high ? 0.22 : 0.3, shape: "sawtooth" }));
        if (high) this.stops.push(tone(BUZZ.high.hz, seconds * 1000, { gain: low ? 0.12 : 0.18, shape: "sawtooth" }));
    },
    stop() {
        if (this.again) { clearInterval(this.again); this.again = 0; if (wire.real) wire.shake(0, 0); else controls.rumble({ ms: 1 }); }
        for (const f of this.stops) f(); this.stops = [];
    },
};

/* ---- the bowl ---- */

const wrap = new Wrap(), sprinkles = new Sprinkles();
const word = el("div", "word", stage), line = el("span", "", word), box = el("div", "buzz-bowl", stage), bowl = new Bowl(box, wrap, sprinkles);
line.setAttribute("aria-live", "polite"); reader(word, () => line.textContent).prepend(icon("ear"));
box.tabIndex = 0; box.setAttribute("role", "button"); box.setAttribute("aria-label", "The wrap on the bowl. Press to tap it.");
let leave = [], tapped = null, live = 0;
const hear = (what, fn) => leave.push(controls.on(what, fn)), later = (s, fn) => { const id = setTimeout(fn, s * 1000), off = () => clearTimeout(id); leave.push(off); return off; };
const tell = (text, kind = "") => { word.className = "word " + kind; line.textContent = text; };

/* Moves the wrap and the sprinkles on. When everything lies still, nothing is computed and nothing is drawn. */
controls.on("frame", (s, now) => {
    const moving = wrap.parts.size || sprinkles.flying || bowl.tail > 0, dt = live ? Math.min(0.05, (now - live) / 1000) : 1 / 60;
    if (!moving) { live = 0; if (bowl.sliding) bowl.draw(); return; }
    live = now; const slow = bowl.slow ? SLOW : 1; if (!calm()) run(wrap, sprinkles, dt * slow); else still();
    bowl.tail = wrap.parts.size ? bowl.span : Math.max(0, bowl.tail - dt * slow); bowl.follow(); bowl.draw();
});
/* Without motion there is one still picture: the sprinkles in the air while something shakes, and on the wrap when nothing does. */
let frozen = "";
function still() {
    const key = [...wrap.parts].map(([n, p]) => n + p.want + p.swing).join(); if (key === frozen) { if (!wrap.parts.size) { live = 0; } return; } frozen = key;
    const busy = [...wrap.parts.values()].some(p => p.want); run(wrap, sprinkles, busy ? 0.4 : 1.5);
    if (busy) for (let i = 0; i < 400 && wrap.at < wrap.swing * 0.9; i++) run(wrap, sprinkles, 0.0004);
}

function tap() { wrap.tap(); tone(105, 190, { gain: 0.26, shape: "triangle" }); tapped?.(); }
box.addEventListener("pointerdown", e => { const r = box.getBoundingClientRect(), f = bowl.find(e.clientX - r.left, e.clientY - r.top); if (!f) return; e.preventDefault(); if (f.what === "wrap") tap(); else touched?.(f.what); });
box.addEventListener("pointermove", e => { const r = box.getBoundingClientRect(), f = bowl.find(e.clientX - r.left, e.clientY - r.top); box.style.cursor = f && (f.what === "wrap" || touched) ? "pointer" : ""; });
box.addEventListener("keydown", e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); if (!e.repeat) tap(); } });
let touched = null, halt = () => {};                               // what a touch on the picture's controller does, and what Escape does
addEventListener("keydown", e => { if (e.key === "Escape") halt(); else if (/^[1-9]$/.test(e.key) && !e.ctrlKey && !e.altKey && !e.metaKey) hand.querySelectorAll(".buzz-big button")[e.key - 1]?.click(); });
document.addEventListener("visibilitychange", () => { if (document.hidden) halt(); }); addEventListener("pagehide", () => halt());

/* A real controller: its left side is the low motor, its right side the high one. */
const LEFT = ["lb", "lt", "ls", "up", "down", "left", "right", "back"], sides = s => { const at = Object.entries(s.b).filter(([k, v]) => v > 0.5 && k !== "guide").map(q => q[0]); return { low: at.some(k => LEFT.includes(k)), high: at.some(k => !LEFT.includes(k)) }; };
const real = () => controls.source.kind === "real" || controls.source.kind === "code";

/* ---- the parts of every activity ---- */

function build() {
    halt(); for (const f of leave) f(); leave = []; for (const r of [hand, notes]) r.replaceChildren(); wrap.still(); tapped = touched = null; bowl.ask = bowl.peek = bowl.slow = false; bowl.secret = ""; bowl.speaker = null; bowl.span = 0.2; frozen = "";
    choice(el("div", "", hand), "What to do", [["shake", "Shake"], ["sound", "Sound"], ["guess", "Guess"]], doing, go).root.querySelector("legend").className = "vh";
    const steps = el("div", "", notes), way = el("div", "panel buzz-way", notes); way.setAttribute("aria-label", "What shakes"); way.setAttribute("role", "group");
    const show = () => {
        const w = shaker.way, isReal = controls.source.kind === "real"; way.replaceChildren(icon(w === "hum" || w === "click" ? "speaker" : "pad")); const t = el("div", "", way);
        el("p", "", t, w === "motor" || w === "wire" ? "Your controller shakes." : w === "click" ? "Now the speaker hums." : "The speaker hums.");
        el("p", "quiet", t, w === "motor" || w === "wire" ? "Hold a button on its left side for low, on its right side for high." : w === "click" ? "This controller can shake too. The browser asks you first." : isReal ? "This browser can't shake a controller. Chrome and Edge on a computer can." : "Do you have a controller? Plug it in and press a button on it.");
        if (w === "click") button(t, "Use this controller", async () => { halt(); try { await wire.connect(); } catch { /* the list was closed */ } show(); }, "ember");
    };
    show(); hear("source", () => { halt(); show(); }); leave.push(wire.on("source", show));
    return { steps, show };
}
const big = (root, text, pic, fn, kind = "") => { const b = el("button", kind, root); b.type = "button"; b.append(icon(pic)); el("span", "", b, text); b.addEventListener("click", () => { b.classList.remove("buzz-hint"); fn(b); }); return b; };
/* The steps, with a button that reads the one that comes next. */
function steps(root, list) {
    const check = tasks(root, list), head = root.querySelector("h2"), row = el("div", "buzz-steps-head"); head.replaceWith(row); row.append(head); reader(row, () => root.querySelector("li.now p")?.textContent || "All done.");
    return check;
}

/* ---- Shake ---- */

function shake() {
    const ui = build(), on = { low: false, high: false }, seen = new Set(); let end = null, held = false;
    const grid = el("div", "buzz-big buzz-two", hand), B = { low: big(grid, "Low buzz", "low", () => press("low")), high: big(grid, "High buzz", "high", () => press("high")), both: big(grid, "Both", "both", () => press("both")), stop: big(grid, "Stop", "stop", () => { stop(); seen.size && seen.add("stop"); check(); }) };
    const slow = big(el("div", "buzz-big", hand), "Slow it down", "snail", () => { bowl.slow = !bowl.slow; keep({ slow: bowl.slow }); draw(); talk(); check(); }, "buzz-wide");
    const check = steps(ui.steps, [
        { text: "Press Low buzz.", done: () => seen.has("low") },
        { text: "Press High buzz. What is new?", done: () => seen.has("high") },
        { text: "Press Stop. Look at the sprinkles.", done: () => seen.has("stop") },
        { text: "Press Slow it down. Then press Low buzz.", done: () => bowl.slow && on.low },
        { text: "What makes the sprinkles jump? Tell a friend." },
    ]);
    const press = k => { if ((k === "both" && on.low && on.high) || (k !== "both" && on[k] && !(on.low && on.high))) stop(); else start(k !== "high", k !== "low"); };
    function start(low, high, long = LONG) {
        /* Two motors never run in step. A little drift lets their swings add up in every way within a second, so both together always throw higher than one. */
        on.low = low; on.high = high; const two = low && high, part = two ? 0.85 : 1; wrap.set("low", low ? part : 0, BUZZ.low); wrap.set("high", high ? part : 0, two ? { ...BUZZ.high, hz: BUZZ.high.hz * 1.02 } : BUZZ.high); shaker.start(low, high, long);
        seen.add(low && high ? "both" : low ? "low" : "high"); end?.(); end = long === LONG ? later(LONG, () => stop()) : null; B.low.classList.remove("buzz-hint"); draw(); talk(); check();
    }
    function stop() { if (on.low || on.high) shaker.stop(); on.low = on.high = false; end?.(); wrap.still(); draw(); talk(); }
    function draw() { const both = on.low && on.high; for (const k of ["low", "high", "both"]) B[k].setAttribute("aria-pressed", k === "both" ? both : on[k] && !both); slow.setAttribute("aria-pressed", bowl.slow); bowl.follow(); bowl.draw(); }
    function talk() {
        const s = bowl.slow, o = on.low && on.high ? "b" : on.low ? "l" : on.high ? "h" : "";
        tell(!o ? (s ? "It is slow now. Press Low buzz." : seen.size ? "Quiet. The sprinkles stay down." : "Press Low buzz. What do the sprinkles do?") : s ? "The wrap goes up and down. It throws the sprinkles." : o === "l" ? "Low buzz. The wrap shakes. The sprinkles jump." : o === "h" ? "High buzz. The wrap shakes faster." : "Low and high. The sprinkles jump more.");
    }
    tapped = () => { seen.add("tap"); tell("You tapped the wrap. It shook."); }; touched = press; halt = stop;
    hear("state", s => { if (!real()) return; const { low, high } = sides(s); if (low || high) { if (low !== on.low || high !== on.high || !held) { held = true; start(low, high, 60); } } else if (held) { held = false; stop(); seen.add("stop"); check(); } });
    bowl.slow = !!setup.slow; B.low.classList.add("buzz-hint"); draw(); talk();
}

/* ---- Sound ---- */

function sound() {
    const ui = build(), seen = new Set(); let note = NOTE[setup.note] ? setup.note : "middle", loud = setup.loud !== "0", on = false, end = null; const s = bowl.speaker = { hz: NOTE[note].hz, loud, on: false }; bowl.span = 0.05;
    const how = el("div", "buzz-big buzz-two buzz-one", hand), L = { loud: big(how, "Loud", "loud", () => play(note, true)), soft: big(how, "Soft", "soft", () => play(note, false)) }, which = el("div", "buzz-big buzz-three buzz-one", hand), N = { low: big(which, "Low", "low", () => play("low", loud)), middle: big(which, "Middle", "middle", () => play("middle", loud)), high: big(which, "High", "high", () => play("high", loud)) };
    big(el("div", "buzz-big", hand), "Stop", "stop", () => stop(), "buzz-wide");
    const check = steps(ui.steps, [
        { text: "Press Loud. Do the sprinkles jump?", done: () => seen.has("loud") },
        { text: "Press Soft. Do they jump now?", done: () => seen.has("soft") },
        { text: "Press Low, Middle and High.", done: () => seen.has("low") && seen.has("middle") && seen.has("high") },
        { text: "Look at the bowl. Did a hand touch it?" },
        { text: "What shook the wrap? Tell a friend." },
    ]);
    function play(n, l) {
        shaker.stop(); note = n; loud = l; on = true; keep({ note: n === "middle" ? null : n, loud: l ? null : "0" }); const { hz } = NOTE[n]; Object.assign(s, { hz, loud: l, on: true });
        wrap.set("note", 1, { hz, swing: noteSwing(hz, l) }); wrap.parts.get("note").soft = l ? 1 : 0.22; shaker.stops.push(tone(hz, 5000, { gain: l ? 0.3 : 0.05, shape: "triangle" }));
        seen.add(l ? "loud" : "soft"); if (asked) seen.add(n); asked = true; end?.(); end = later(5, () => stop()); L.loud.classList.remove("buzz-hint"); draw(); check();
        tell(l ? "Loud. The sound shakes the wrap. The sprinkles jump." : "Soft. The wrap shakes a little. The sprinkles stay down.");
    }
    let asked = false; for (const b of Object.values(N)) b.addEventListener("click", () => { asked = true; });
    function stop() { if (!on) return; shaker.stop(); on = s.on = false; end?.(); wrap.still(); draw(); tell("Quiet. Nothing shakes."); }
    function draw() { for (const k of ["loud", "soft"]) L[k].setAttribute("aria-pressed", on && (k === "loud") === loud); for (const k in N) N[k].setAttribute("aria-pressed", on && k === note); bowl.draw(); }
    halt = stop; hear("press", k => { if (real()) play(LEFT.includes(k) ? "low" : "high", loud); }); L.loud.classList.add("buzz-hint"); draw(); tell("Press Loud. The speaker does not touch the bowl.");
}

/* ---- Guess ---- */

function guess() {
    const ui = build(); let list, at, right, state, round = 0, off = null;                          // state: ready, heard, told, over
    const box = el("div", "buzz-big", hand), again = big(box, "Play it", "play", () => play(), "buzz-wide buzz-tall"), two = el("div", "buzz-big buzz-two buzz-one", hand), G = { low: big(two, "Low", "low", () => answer("low")), high: big(two, "High", "high", () => answer("high")) };
    const dots = el("ol", "buzz-dots panel", hand); dots.setAttribute("aria-label", "Five tries");
    const eyes = big(el("div", "buzz-big", hand), "Show the wiggle", "eye", () => { bowl.peek = !bowl.peek; eyes.setAttribute("aria-pressed", bowl.peek); bowl.draw(); }, "buzz-wide");
    const check = steps(ui.steps, [
        { text: "Press Play it. Feel it or hear it.", done: () => state === "heard" },
        { text: "Was it low or high? Press one.", done: () => at > 0 },
        { text: "Do all five.", done: () => state === "over" },
        { text: "Close your eyes and play again.", done: () => round > 1 && state === "over" },
    ]);
    function fresh() { round++; list = rounds(setup.code ? `${setup.code} ${round}` : String(Math.random())); at = right = 0; state = "ready"; dots.replaceChildren(...list.map((_, i) => { const d = el("li", ""); d.setAttribute("aria-label", `Try ${i + 1}`); return d; })); label("Play it"); bowl.ask = true; tell("Press Play it. Is it low or high?"); }
    const label = t => { again.querySelector("span").textContent = t; };
    function pulse(kind, show) { off?.(); shaker.start(kind === "low", kind === "high", FEEL); bowl.secret = show ? "" : kind; if (show) wrap.set(kind, 1, BUZZ[kind]); off = later(FEEL, () => { shaker.stop(); wrap.still(); bowl.secret = ""; bowl.draw(); if (show) next(); }); bowl.draw(); }
    function play() { if (state === "over") { fresh(); } if (state === "told") return; again.classList.remove("buzz-hint"); state = "heard"; bowl.ask = true; label("Play it again"); tell("Low or high? Press one."); pulse(list[at], false); check(); }
    function answer(kind) {
        if (state !== "heard") { if (state === "ready") { tell("Press Play it first."); again.classList.add("buzz-hint"); } return; }
        const k = list[at], ok = k === kind, d = dots.children[at]; right += ok; state = "told"; d.className = ok ? "buzz-ok" : "buzz-no"; d.append(icon(ok ? "yes" : "no")); d.setAttribute("aria-label", `Try ${at + 1}: ${ok ? "right" : "it was " + k}`); at++; bowl.ask = false;
        tell(ok ? `Yes. It was ${k}.` : k === "low" ? "It was low. Low is slow." : "It was high. High is fast.", ok ? "good" : ""); G[k].classList.add("buzz-was"); pulse(k, true); check();
    }
    function next() { for (const b of Object.values(G)) b.classList.remove("buzz-was"); if (at === 5) { state = "over"; label("Play again"); tell(`You found ${right} of 5.`, "good"); say(`You found ${right} of 5.`, true); check(); return; } state = "ready"; bowl.ask = true; label("Play it"); tell("Press Play it. Is it low or high?"); again.classList.add("buzz-hint"); bowl.draw(); }
    halt = () => { shaker.stop(); };
    hear("press", k => { if (!real()) return; if (state === "heard") answer(LEFT.includes(k) ? "low" : "high"); else play(); });
    bowl.peek = !!setup.peek; eyes.setAttribute("aria-pressed", bowl.peek); fresh(); again.classList.add("buzz-hint"); bowl.draw();
}

const DO = { shake, sound, guess };
let doing = DO[setup.do] ? setup.do : "shake";
function go(what) { doing = what; keep({ do: what === "shake" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[doing]();
globalThis.lab = { controls, wire, wrap, sprinkles, bowl, shaker };
