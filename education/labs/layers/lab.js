/* The layers lab: five plates between a thumb and a jump, and one press that runs through all of them. Five things to do: follow a
   press, exchange a plate and see which others notice, put a program in between, look at the plates year by year, and add up the time. */

import { Controls, BUTTONS as PLACES } from "../lib/input.js";
import { Pad } from "../lib/pad.js";
import { Chart } from "../lib/chart.js";
import { Wire, practiceReport, pack, canWire } from "../lib/wire.js";
import { colors, sharpCanvas, calm, look } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, tasks, top } from "../lib/ui.js";
import { LAYERS, BUTTONS, CLOCKS, FIRST, LAST, STOPS, born, buttonOf, notices, most, wait, sum, when, mean, bounce, standing, knows, between } from "./model.js";

const controls = new Controls();
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), SVG = "http://www.w3.org/2000/svg", SLOW = 100, LIFT = 110;       // LIFT: ms on the screen from one plate to the next
const draw = (n, a, p, t) => { const e = document.createElementNS(SVG, n); for (const k in a) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; p?.append(e); return e; };
const num = (v, d = 1) => v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d }), ms = (v, d = 1) => `${num(v, d)}\u00a0ms`, hex = v => v.toString(16).toUpperCase().padStart(2, "0"), clock = v => v ? `0 to ${num(v, v % 1 ? 1 : 0)}\u00a0ms` : "at once";
let leave = [], act = {};
const hear = (what, fn) => leave.push(controls.on(what, fn));
const DOWN = [...LAYERS].reverse(), NAME = { switch: "Switch", report: "Report", driver: "Driver", interface: "Interface", game: "Game" };

/* ---- plates and the light that runs through them ---- */

function plate(root, layer, small = "", css = "") {
    const p = el("div", `layers-plate ${css}`, root), win = el("span", "layers-win", p), n = el("div", "layers-name", p); p.dataset.layer = layer;
    return { layer, root: p, win, name: el("h3", "", n, NAME[layer]), small: el("p", "", n, small), view: el("div", "layers-view", p), side: el("div", "layers-side", p) };
}
/* Five plates, the game on top and the switch at the bottom. Gives them by their names. */
const pile = (root, small = {}) => Object.fromEntries(DOWN.map(l => [l, plate(root, l, small[l])]));

class Beam {
    #run = 0; #last = 0;
    /* stops: gives for each stop the points on the way to it, the window of its plate last. */
    constructor(root, stops) { this.stops = stops; this.at = this.to = -1; this.clocks = null; this.off = new Set(); this.box = el("div", "layers-beam", root); this.again = sharpCanvas(this.box, g => this.#draw(g)); }
    spot(win) { const a = win.getBoundingClientRect(), b = this.box.getBoundingClientRect(); return [a.left + a.width / 2 - b.left, a.top + a.height / 2 - b.top, a.width / 2]; }
    go(to, quick = calm()) {
        this.to = to; cancelAnimationFrame(this.#run); if (quick || to < this.at) { this.at = to; return this.again(); }
        this.#last = performance.now(); const step = () => { const now = performance.now(); this.at = Math.min(this.to, this.at + (now - this.#last) / LIFT); this.#last = now; this.again(); if (this.at < this.to) this.#run = requestAnimationFrame(step); }; step();
    }
    stop() { cancelAnimationFrame(this.#run); }
    #draw(g) {
        const c = colors(), all = this.stops(); if (!all.length || !all[0].length) return; const r = all[0].at(-1)[2] || 12, line = (pts, w, col, a = 1) => { g.beginPath(); pts.forEach((p, i) => g[i ? "lineTo" : "moveTo"](p[0], p[1])); g.lineWidth = w; g.strokeStyle = col; g.globalAlpha = a; g.stroke(); g.globalAlpha = 1; };
        const way = i => i ? [all[i - 1].at(-1), ...all[i]] : [all[0].at(-1)]; g.lineCap = g.lineJoin = "round";
        for (let i = 1; i < all.length; i++) line(way(i), r * .24, c.axis, .4);
        const lit = [], at = this.at; for (let i = 0; i <= Math.min(all.length - 1, Math.floor(at)); i++) lit.push(...way(i).slice(i ? 1 : 0));
        const k = Math.floor(at), part = at - k; if (at >= 0 && part > 0 && k + 1 < all.length) { const w = way(k + 1), d = w.map((p, i) => i ? Math.hypot(p[0] - w[i - 1][0], p[1] - w[i - 1][1]) : 0); let left = part * sum(d); for (let i = 1; i < w.length && left > 0; i++) { const q = Math.min(1, left / (d[i] || 1)); lit.push([w[i - 1][0] + (w[i][0] - w[i - 1][0]) * q, w[i - 1][1] + (w[i][1] - w[i - 1][1]) * q]); left -= d[i]; } }
        if (lit.length > 1) { line(lit, r * 1.5, c.ember, .1); line(lit, r * .8, c.ember, .2); line(lit, r * .3, c.ember); if (look() !== "light") line(lit, r * .1, "#fff", .75); }
        all.forEach((s, i) => {
            const [x, y] = s.at(-1), on = i <= at + 1e-6, off = this.off.has(i); g.lineWidth = r * .15; g.beginPath(); g.arc(x, y, r * .86, 0, 7); g.fillStyle = c.field; g.fill(); g.strokeStyle = on ? c.ember : off ? c.line2 : c.axis; g.globalAlpha = on ? 1 : .7; g.stroke(); g.globalAlpha = 1;
            const turn = this.clocks?.[i]; if (turn !== undefined && turn !== null && !on) { g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * .7, -Math.PI / 2, -Math.PI / 2 + turn * 2 * Math.PI); g.closePath(); g.fillStyle = c.cold; g.globalAlpha = .55; g.fill(); g.globalAlpha = 1; }
            if (on) { g.fillStyle = c.ember; g.globalAlpha = .25; g.beginPath(); g.arc(x, y, r * 1.3, 0, 7); g.fill(); g.globalAlpha = 1; g.beginPath(); g.arc(x, y, r * .52, 0, 7); g.fill(); g.fillStyle = "#fff"; g.globalAlpha = .85; g.beginPath(); g.arc(x, y, r * .2, 0, 7); g.fill(); g.globalAlpha = 1; }
        });
    }
}

/* ---- the game: a ball and a wall ---- */

class Game {
    constructor(root) {
        const s = draw("svg", { viewBox: "0 0 340 74", role: "img", "aria-label": "The game: a ball in front of a low wall" }, root); this.side = 0;
        draw("path", { d: "M4 66H336", stroke: "var(--axis)", "stroke-width": 2.5, "stroke-linecap": "round" }, s); draw("rect", { x: 163, y: 42, width: 14, height: 24, rx: 3, fill: "var(--cold)" }, s);
        this.ball = draw("g", { class: "layers-ball" }, s); draw("circle", { r: 11, fill: "var(--ember)" }, this.ball); draw("path", { d: "M-6.5 -4a7.6 7.6 0 0 1 5 -3.8", fill: "none", stroke: "#fff", "stroke-opacity": .75, "stroke-width": 2.4, "stroke-linecap": "round" }, this.ball); this.#at(0);
    }
    #at(q) { this.ball.style.transform = `translate(${118 + 104 * q}px, ${(54 - 160 * q * (1 - q)).toFixed(1)}px)`; }
    /* Over the wall and, the next time, back again. */
    jump() { const from = this.side, to = this.side = 1 - from; this.#at(to); if (!calm()) this.ball.animate(Array.from({ length: 13 }, (_, i) => { const q = from + (to - from) * i / 12; return { transform: `translate(${118 + 104 * q}px, ${(54 - 160 * q * (1 - q)).toFixed(1)}px)` }; }), { duration: 520 }); }
}

/* ---- what every part has ---- */

const PARTS = [["press", "Press"], ["swap", "Swap"], ["between", "Between"], ["years", "Years"], ["time", "Time"]];
let doing = PARTS.some(p => p[0] === setup.do) ? setup.do : "press";

function go(kind, first = false) {
    for (const f of leave) f(); leave = []; act = {}; doing = kind;
    if (!first) keep(Object.fromEntries(["plate", "kind", "hid", "what", "prog", "rule", "year", "every", "ask", "fps"].map(k => [k, null]))); keep({ do: kind === "press" ? null : kind });
    for (const r of [stage, hand, notes]) r.replaceChildren();
    const word = el("span", "", el("div", "word", stage)); word.setAttribute("aria-live", "polite");
    const all = el("div", `layers-in layers-${kind}`, el("div", "layers-scene", stage));
    choice(el("div", "layers-tabs", hand), "What to do", PARTS, kind, k => go(k)).root.querySelector("legend").className = "vh";
    ({ press: pressPart, swap: swapPart, between: betweenPart, years: yearsPart, time: timePart })[kind]({ all, tell: t => { if (word.textContent !== t) word.textContent = t; } });
}

/* ---- Press: one press through five plates ---- */

const MODEL = practiceReport(), CLOSED = "A web page can't look in here.", START = "Five plates lie between your thumb and the ball. Press A.";
function pressPart({ all, tell }) {
    const box = el("div", "layers-pile", all), p = pile(box), up = LAYERS.map(l => p[l]), beam = new Beam(box, () => up.map(q => [beam.spot(q.win)])), LIMIT = most(CLOCKS);
    let rec = null, run = 0, count = 0, wire = null, bytes = null, edge = null; const S = { presses: 0, slow: 0, past: [], get rec() { return rec; }, get real() { return controls.source.kind === "real"; }, get wire() { return !!wire?.real; } };

    // the switch: its voltage
    const v = draw("svg", { viewBox: "0 0 340 74", role: "img", "aria-label": "The voltage at the switch" }, p.switch.view), X = t => 60 + (t + .8) * 47; for (const [y, t] of [[16, "3.3 V"], [54, "0 V"]]) { draw("text", { x: 48, y: y + 4.5, "text-anchor": "end" }, v, t); draw("path", { d: `M56 ${y}H336`, stroke: "var(--line)", "stroke-width": 1.5 }, v); } for (let t = 0; t <= 5; t++) draw("path", { d: `M${X(t)} 58v5`, stroke: "var(--axis)", "stroke-width": 1.5 }, v); draw("text", { x: 336, y: 73, "text-anchor": "end", class: "layers-tiny" }, v, "5 ms"); draw("text", { x: X(0), y: 73, "text-anchor": "middle", class: "layers-tiny" }, v, "0");
    const trace = draw("path", { class: "layers-trace" }, v), shut = Object.fromEntries(["switch", "report", "driver"].map(l => [l, el("p", "layers-shut", p[l].view, CLOSED)]));
    // the report: 20 bytes. The driver: numbers. The interface: names. The two rows of lamps stand in the same columns.
    const cells = Array.from({ length: 20 }, () => el("span", "", p.report.view.querySelector(".layers-bytes") || el("div", "layers-bytes", p.report.view))), numbers = el("div", "layers-lamps numbers", p.driver.view), names = el("div", "layers-lamps", p.interface.view), dots = BUTTONS.map(b => el("span", "", numbers, String(b.number))), tags = BUTTONS.map(b => el("span", "", names, b.name)), game = new Game(p.game.view);
    const allow = button(p.report.view, "Read its report", async () => { wire ||= listen(); try { if (!await wire.connect()) tell("No controller was chosen."); } catch { tell("The browser could not open this controller."); } show(); }, "small"), time = up.map((q, i) => { const b = el("b", "", q.side, "\u2013"), s = el("small", "", q.side, i ? "" : "starts the clock"); return [b, s]; });

    const pad = new Pad(el("div", "", hand), controls, { sticks: [], buttons: BUTTONS.map(b => b.key) }); pad.point("a");
    const main = button(hand, "Press A", () => controls.play({ buttons: { a: 1 } }) && setTimeout(() => controls.play({ buttons: { a: 0 } }), 90), "ember layers-go"), again = button(hand, "Again, slowly", () => rec && play(true), "layers-wide");
    const stats = el("div", "stats", hand), one = stat(stats, "This press", { digits: 1, unit: "ms", tone: "live" }), two = stat(stats, "Longest wait", { digits: 0 }); el("pre", "layers-code", hand, "while playing:\n    if is_down(\"A\"):\n        jump()\n    draw()      # 60 times a second");
    const steps = el("div", "", notes), panel = el("div", "panel layers-past", notes); el("h2", "", panel, "Where the time went"); const key = el("p", "layers-key", panel), bars = el("div", "layers-bars", panel); for (const l of ["report", "interface", "game"]) el("span", l, key, l);

    /* The report of a real controller. A bit that goes from 0 to 1 is a button that went down. */
    function listen() {
        const w = new Wire(controls, { practice: false }); w.on("source", () => { bytes = edge = null; show(); });
        w.on("report", r => { const old = bytes, f = old && w.fields.find(f => f.bits === 1 && f.offset < 20 && !(old[f.offset] >> f.bit & 1) && r.bytes[f.offset] >> f.bit & 1); bytes = [...r.bytes]; if (!f) return; edge = { byte: f.offset, from: old[f.offset], bytes: bytes.slice(0, 20), time: performance.now() }; if (rec?.real && !rec.edge && edge.time - rec.time < 80) { rec.edge = edge; show(); } });
        return w;
    }

    /* What stands on the plates when a press is t ms old. */
    const show = (t = rec ? 1e6 : -1) => {
        const real = S.real, b = rec && buttonOf(rec.key), have = i => !!rec && t >= rec.at[i] && (i < 4 || rec.key === "a"), level = LAYERS.findLastIndex((_, i) => have(i)), hid = real && rec?.edge, seen = real ? hid ? hid.bytes : bytes?.slice(0, 20) : packed(have(1) ? rec.key : null);
        // the voltage, as far as the press is old
        const to = real || !rec ? 5 : Math.min(5, Math.max(-.8, t)); let d = `M${X(-.8)} 16`; if (rec && !real) { let y = 16; for (const e of rec.edges) if (e <= to) d += `H${X(e).toFixed(1)}V${y = y === 16 ? 54 : 16}`; } trace.setAttribute("d", d + `H${X(to).toFixed(1)}`);
        // what a page can't see of a real controller
        for (const l in shut) { p[l].view.classList.toggle("shut", real && !(l === "report" && bytes)); shut[l].textContent = l !== "report" ? CLOSED : S.wire ? "Press a button on it." : canWire() ? "Only if you allow it." : "Chrome on a computer can look here."; } allow.hidden = !real || S.wire || !canWire();
        if (seen) cells.forEach((c, i) => { c.textContent = i < seen.length ? hex(seen[i]) : ""; c.classList.toggle("hot", have(1) && i === (real ? hid?.byte : b.byte)); });
        dots.forEach((q, i) => q.classList.toggle("on", !real && have(2) && i === b.number)); tags.forEach((q, i) => q.classList.toggle("on", have(3) && i === b.number));
        const say = { switch: !real && rec ? "3.3 to 0 volts" : "a contact", report: real ? hid ? `byte ${hid.byte}: ${hex(hid.from)} \u2192 ${hex(hid.bytes[hid.byte])}` : "bytes" : have(1) ? `byte ${b.byte}: ${hex(b.byte === 5 ? 8 : 0)} \u2192 ${hex(seen[b.byte])}` : "bytes", driver: !real && have(2) ? `button ${b.number} is down` : "numbers", interface: have(3) ? `${b.name} is down` : "names", game: have(4) ? "jump()" : "asks for A" };
        LAYERS.forEach((l, i) => { const q = p[l], [x, y] = time[i], w = rec?.w[i]; q.small.textContent = say[l]; q.root.classList.toggle("on", i <= level); if (!i) { x.textContent = rec ? "0" : "\u2013"; return; } x.textContent = !have(i) ? "\u2013" : w === null ? "?" : i === 2 ? "+ 0" : `+ ${num(w)}`; y.textContent = real && i === 4 && have(4) && w !== null ? "measured" : i === 2 ? "counted as 0" : clock(LIMIT[i]); });
        beam.clocks = run && !calm() ? LIMIT.map((m, i) => m && (i < 4 || rec.key === "a") ? ((t - rec.at[i]) / m % 1 + 1) % 1 : null) : null; if (level !== beam.to) beam.go(level, !run || calm()); else beam.again();
        const whole = have(4) ? real ? rec.w[4] : rec.at[4] : null; one.set(whole); two.set(have(4) ? longest() : null); again.disabled = !rec || !!run;
    };
    const longest = () => LAYERS[rec.w.reduce((m, q, i) => (q ?? 0) > (rec.w[m] ?? 0) ? i : m, 0)], packed = key => pack(MODEL, { lx: 0, ly: 0, rx: 0, ry: 0, lt: 0, rt: 0, b: Object.fromEntries(PLACES.map(k => [k, +(k === key)])) }, { counter: count });
    const list = () => { bars.replaceChildren(); for (const r of S.past.slice(-Math.max(5, Math.floor(bars.clientHeight / 23)))) { const row = el("div", "", bars), b = el("div", "layers-bar", row); r.w.forEach((w, i) => { if (w) el("i", LAYERS[i], b).style.width = w / 25 * 100 + "%"; }); el("span", "", row, ms(r.at[4])); } if (!S.past.length) el("p", "quiet", bars, "Every press of A leaves a bar here, as long as it took."); };
    function done(slow) {
        cancelAnimationFrame(run); run = 0; if (slow) S.slow++; show(); const b = buttonOf(rec.key); if (rec.key === "a") game.jump();
        tell(rec.key !== "a" ? `Every plate up to the interface knows of ${b.name}. The game never asks for it.` : rec.real ? rec.w[4] === null ? "The page saw your press and drew the next picture." : `The page saw your press, and ${ms(rec.w[4])} later it drew the next picture. That was measured.` : slow ? `The light waited longest at the ${longest()}. In all it took ${ms(rec.at[4])}.` : `From the press to the jump: ${ms(rec.at[4])}. Now watch it again, slowly.`); check(S);
    }
    function play(slow) {
        cancelAnimationFrame(run); run = 0; beam.go(-1, true); if (!slow || calm()) return done(slow);
        const t0 = performance.now() + 350, end = Math.max(rec.key === "a" ? rec.at[4] : rec.at[3], 1) + 1.4, on = () => { const t = (performance.now() - t0) / SLOW; if (t >= end) return done(true); run = requestAnimationFrame(on); show(t); }; tell(`The same press, ${SLOW} times slower.`); on();
    }
    /* seen: how long ago a real controller's press came in, in ms, or null when the browser doesn't say. */
    function press(key, seen) {
        if (!buttonOf(key)) return; const real = seen !== undefined, w = real ? LIMIT.map((v, i) => i === 4 ? seen ?? v / 2 : v / 2) : wait(LIMIT); count++; rec = { key, w, at: when(w), edges: bounce(), real, time: performance.now() };
        if (real) { rec.w = [0, null, 0, null, seen]; if (edge && rec.time - edge.time < 80) rec.edge = edge; } if (key === "a") { S.presses++; if (!real) { S.past.push(rec); list(); } } play(false);
    }
    hear("press", k => { if (!S.real) press(k); }); hear("source", () => { rec = bytes = edge = null; cancelAnimationFrame(run); run = 0; pad.point(S.real ? null : "a"); show(); tell(S.real ? "Your controller is in charge. Two plates show what this page can see of it." : START); });
    // With a real controller the page does what a game does: it looks once for every picture. The browser says when the button came in.
    let looks = 0; const was = {}; const watch = () => { looks = requestAnimationFrame(watch); if (!S.real) return; let q = null; try { q = navigator.getGamepads()[controls.source.index]; } catch { /* no right to look */ } if (!q) return; if (bytes && !rec) show(); PLACES.slice(0, 12).forEach((k, i) => { const on = !!q.buttons[i]?.pressed; if (on && was[k] === false) { const t = performance.now() - q.timestamp; press(k, t >= 0 && t < 60 ? t : null); } was[k] = on; }); }; looks = requestAnimationFrame(watch); leave.push(() => cancelAnimationFrame(looks), () => cancelAnimationFrame(run), () => beam.stop(), () => wire?.stop());
    act = { a: () => main.click(), r: () => again.click() };
    const check = tasks(steps, [
        { text: "Press A. How long does it seem to take?", done: s => s.presses > 0 },
        { text: "Press Again, slowly. At which plate does the light wait longest?", done: s => s.slow > 0 },
        { text: "Press A ten times. Which part of the bars changes the most?", done: s => s.presses >= 10 },
        { text: "Press B. How far does it get, and why no farther?", done: s => s.rec?.key === "b" },
        { text: "Look at two neighbors. What does the lower one know that it doesn't hand on?" },
    ]);
    globalThis.lab = { controls, state: S }; list(); show(); tell(S.real ? "Your controller is in charge. Press A on it." : START);
}

/* ---- Swap: exchange a plate. Who notices? ---- */

const DOES = {
    game: { old: ["The ball jumps while A is down.", 'if is_down("A"): jump()'], new: ["The ball jumps while B is down.", 'if is_down("B"): jump()'] },
    interface: { old: ['is_down("A") says whether A is down.', "return button(1)"], new: ["buttons has one bit for each. A is 0x1000.", "if button(1): buttons |= 0x1000"] },
    driver: { old: ["button(1) is 1 while A is down.", "return report[5] >> 5 & 1"], new: ["button(2) is 1 while A is down.", "return report[5] >> 5 & 1"] },
    report: { old: ["Byte 5, bit 5 is 1 while A is down.", "if pin(7) == LOW: report[5] |= 32"], new: ["Byte 6, bit 0 is 1 while A is down.", "if pin(7) == LOW: report[6] |= 1"] },
    switch: { old: ["Pin 7 is at 0 volts while A is down.", "a rubber dome closes the contact"], new: ["Pin 7 is at 3.3 volts while A is down.", "pressing opens the contact"] },
};
/* What the new plate does inside when it keeps its promise. */
const INSIDE = { switch: "a green fret closes the contact", report: "report[5] |= (1 - pin(7)) << 5", driver: "return int(report[5] & 32 > 0)", interface: "return button(NUMBER[name])", game: 'if is_down("A"): launch()' };
const MEND = { report: "if pin(7) == HIGH: report[5] |= 32", driver: "return report[6] >> 0 & 1", interface: "return button(2)", game: "if buttons & 0x1000: jump()" }, SELF = "return report[byte] >> bit & 1";
const NEW = {
    switch: { old: ["The green fret of a guitar", "Pressed, it pulls pin 7 to 0 volts, as the button did."], new: ["A contact that opens", "At rest it is closed. Pressed, it lets pin 7 go up to 3.3 volts."] },
    report: { old: ["A pad of another maker", "Another chip with another program. A is still byte 5, bit 5."], new: ["A pad with an order of its own", "It sends A in byte 6, bit 0."] },
    driver: { old: ["A newer driver", "Written anew from the first line to the last. A is still button 1."], new: ["A driver that counts from 1", "A was button 1. Now it is button 2."] },
    interface: { old: ["A newer version", "Faster inside, with the same calls as before."], new: ["An interface with other calls", "There is no is_down any longer. One number has a bit for each button."] },
    game: { old: ["Another game", "It asks for A, too."], new: ["A game that asks for B", "Above the game there is only its player."] },
};
const KIND = [["old", "Keeps its promise"], ["new", "Another way"]];

function swapPart({ all, tell }) {
    let layer = LAYERS.includes(setup.plate) ? setup.plate : "switch", kind = setup.kind === "new" ? "new" : "old", hid = !!setup.hid, tested = false, run = 0; const said = new Set(), S = { get layer() { return layer; }, get kind() { return kind; }, get hid() { return hid; }, get tested() { return tested; }, get who() { return notices(layer, kind, hid); }, found: {}, right: 0, get said() { return [...said]; } };
    const box = el("div", "layers-pile", all), p = pile(box), up = LAYERS.map(l => p[l]), beam = new Beam(box, () => up.map(q => [beam.spot(q.win)]));
    for (const l of LAYERS) { const q = p[l]; q.does = el("p", "layers-does", q.view); q.line = el("p", "layers-line", q.view); const b = q.mark = el("label", "layers-mark", q.side), i = q.input = el("input", "", b); i.type = "checkbox"; i.setAttribute("aria-label", `The ${l} has to change`); el("span", "", b, "must change"); i.addEventListener("change", () => { said[i.checked ? "add" : "delete"](l); }); q.word = el("span", "layers-word", q.side); }

    const which = choice(el("div", "layers-tabs", hand), "Which plate do you exchange?", LAYERS.map(l => [l, NAME[l]]), layer, l => { layer = l; keep({ plate: l === "switch" ? null : l }); fresh(true); }), how = choice(el("div", "", hand), "The new one", KIND, kind, k => { kind = k; keep({ kind: k === "new" ? k : null }); fresh(true); });
    const card = el("div", "panel layers-card", hand), title = el("h2", "", card), text = el("p", "", card), ask = el("p", "quiet layers-ask", hand, "Mark every plate that has to be rewritten now. Then test it."), test = button(hand, "Test it", () => run_(), "ember layers-go"), self = toggle(el("div", "panel", hand), "The report describes itself", hid, v => { hid = v; keep({ hid: v }); fresh(); });
    const steps = el("div", "", notes), panel = el("div", "panel layers-who", notes); el("h2", "", panel, "Who had to be rewritten?"); const t = el("table", "table", panel), h = el("tr", "", el("thead", "", t)), body = el("tbody", "", t), cell = {}; el("th", "", h, "New plate").scope = "col"; for (const [, n] of KIND) el("th", "", h, n).scope = "col";
    for (const l of DOWN) { const r = el("tr", "", body); el("th", "", r, NAME[l]).scope = "row"; for (const [k] of KIND) { const b = cell[l + k] = button(el("td", "", r), "?", () => { layer = l; kind = k; which.set(l); how.set(k); keep({ plate: l === "switch" ? null : l, kind: k === "new" ? k : null }); fresh(true); }, "bare"); b.setAttribute("aria-label", `${NAME[l]}, ${k === "new" ? "another way" : "keeps its promise"}: not tested`); } }

    /* What stands on a plate: its promise, and the line with which it asks the one below. */
    const put = () => {
        const who = S.who; for (const l of LAYERS) {
            const q = p[l], swapped = l === layer, now = DOES[l][swapped ? kind : "old"], mended = tested && who.includes(l); q.root.classList.toggle("new", swapped); q.root.classList.toggle("bad", mended); q.root.classList.toggle("fine", tested && !mended && !swapped);
            q.small.textContent = swapped ? "exchanged" : ""; const own = l === "driver" && hid ? [now[0], SELF] : swapped && kind === "old" ? [l === "game" ? "A rocket starts while A is down." : now[0], INSIDE[l]] : now; q.does.textContent = own[0]; q.does.classList.toggle("changed", swapped && kind === "new"); q.line.replaceChildren(); q.line.classList.toggle("plain", l === "switch"); if (mended) { el("s", "", q.line, own[1]); el("b", "", q.line, MEND[l]); } else q.line.textContent = own[1];
            q.mark.hidden = swapped || tested; q.word.textContent = swapped ? "new" : tested ? mended ? "rewritten" : "notices nothing" : ""; q.input.checked = said.has(l); }
        title.textContent = NEW[layer][kind][0]; text.textContent = NEW[layer][kind][1] + (hid && layer === "report" && kind === "new" ? " Its descriptor says so." : ""); test.disabled = !!run; ask.hidden = tested;
    };
    function fresh(slide = false) {
        clearTimeout(run); run = 0; tested = false; said.clear(); beam.off.clear(); beam.go(-1, true); put(); tell(`New: ${NEW[layer][kind][0].toLowerCase().replace(" b", " B")}. Who has to change?`);
        if (slide && !calm()) p[layer].root.animate([{ transform: "translateX(60%)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 420, easing: "cubic-bezier(.16, 1, .3, 1)" });
    }
    function run_() {
        const who = S.who, i = LAYERS.indexOf(who[0]), guess = said.size === who.length && who.every(l => said.has(l)); clearTimeout(run); beam.go(-1, true);
        const end = () => { run = 0; tested = true; if (!hid) S.found[layer + kind] = who.join(); S.right += guess; beam.go(4); put(); if (!hid || layer !== "report") { const c = cell[layer + kind]; c.textContent = who[0] || "nobody"; c.className = who.length ? "bare hit" : "bare none"; c.setAttribute("aria-label", `${NAME[layer]}, ${kind === "new" ? "another way" : "keeps its promise"}: ${who[0] || "nobody"}`); }
            tell(`${who.length ? `Only the ${who[0]} had to be rewritten.` : layer === "game" && kind === "new" ? "No plate has to change. The player has to: B jumps now." : "Nobody has to change a line."} ${guess ? "You had it right." : said.size ? "You marked something else." : "You marked nobody."}`); check(S); };
        if (!who.length) { beam.go(4); if (calm()) end(); else { run = setTimeout(end, 5 * LIFT + 80); put(); } return; }
        // The light gets as far as the plate that can't read what comes from below.
        beam.go(i - 1); tell(`The ${who[0]} can't read what the new ${layer} gives it.`); if (calm()) return end(); run = setTimeout(end, 1500); put();
    }
    leave.push(() => clearTimeout(run), () => beam.stop()); hear("press", k => { if (k === "a" && controls.source.kind !== "screen") tested ? fresh() : run_(); }); act = { t: () => test.click() };
    const check = tasks(steps, [
        { text: "Put the guitar's fret in for the switch, and test it. Who has to change?", done: s => s.found.switchold !== undefined },
        { text: "Exchange the report for a pad with an order of its own. Mark first, then test.", done: s => s.found.reportnew !== undefined },
        { text: "Test all ten. What does the table show?", done: s => Object.keys(s.found).length === 10 },
        { text: "Turn on The report describes itself, and exchange the report once more.", done: s => s.hid && s.tested && s.layer === "report" && s.kind === "new" },
        { text: "Say the rule in one sentence. Use the word promise." },
    ]);
    globalThis.lab = { controls, state: S }; fresh();
}

/* ---- Between: a program that is a game on one side and a controller on the other ---- */

const VALUE = { a: { switch: "0 volts", report: "byte 5: 08 \u2192 28", driver: "button 1", interface: "A" }, pedal: { switch: "0 volts", report: "byte 0: 00 \u2192 01", driver: "button 0", interface: "a button without a name" } };
function betweenPart({ all, tell }) {
    let what = setup.what === "pedal" ? "pedal" : "a", program = !!setup.prog, rule = !!setup.rule, run = 0, last = null; const S = { get what() { return what; }, get program() { return program; }, get rule() { return rule; }, get last() { return last; }, seen: new Set(), below: "", top: "" };
    const box = el("div", "layers-two", all), left = el("div", "layers-pile", box), right = el("div", "layers-pile", box), a = pile(left), b = pile(right), at = {}; for (const l of LAYERS) { at["left " + l] = a[l]; at["right " + l] = b[l]; } at.program = a.game;
    const path = () => between({ what, program, rule }).stops, narrow = () => innerWidth < 780;
    // The light leaves the program at the top, goes over to the other pile and down between the two. On a phone the piles stand on each other.
    const beam = new Beam(box, () => path().map((s, i, every) => { const w = beam.spot(at[s].win); if (every[i - 1] !== "program" || narrow()) return [w]; const from = beam.spot(at.program.win), o = beam.box.getBoundingClientRect(), y = Math.max(from[2] * .35, at.program.root.getBoundingClientRect().top - o.top - from[2] * .5), mid = (left.getBoundingClientRect().right + right.getBoundingClientRect().left) / 2 - o.left; return [[from[0], y], [mid, y], [mid, w[1]], w]; }));

    choice(el("div", "", hand), "What is pressed?", [["a", "Button A"], ["pedal", "A foot pedal"]], what, v => { what = v; keep({ what: v === "pedal" ? v : null }); fresh(); });
    const q = el("div", "panel", hand), t1 = toggle(q, "A program in between", program, v => { program = v; keep({ prog: v }); fresh(); }), t2 = toggle(q, "It counts the pedal as A", rule, v => { rule = v; keep({ rule: v }); fresh(); }), main = button(hand, "Press it", () => press(), "ember layers-go"), stats = el("div", "stats", hand), one = stat(stats, "Plates", { digits: 0, tone: "cold" }), two = stat(stats, "Jump", { digits: 0, tone: "live" });
    const quiz = el("div", "panel layers-quiz", hand); choice(quiz, "To the real controller the program is", [["game", "a game"], ["driver", "a driver"], ["pad", "a controller"]], "", v => { S.below = v; check(S); }); choice(quiz, "To the game it is", [["game", "a game"], ["switch", "a switch"], ["pad", "a controller"]], "", v => { S.top = v; check(S); });
    const steps = el("div", "", notes), panel = el("div", "panel", notes); el("h2", "", panel, "Where such programs sit"); el("p", "quiet", panel, "A program such as PadForge reads the real controller the way a game does. A driver such as HIDMaestro lets it hand in reports again, as a controller of its own.");

    const show = () => {
        const stops = path(), n = beam.to; box.classList.toggle("alone", !program); a.game.name.textContent = program ? "Program" : "Game"; a.game.root.classList.toggle("program", program); b.switch.name.textContent = "No switch"; b.switch.root.classList.add("none"); one.set(stops.length); two.set(last === null ? null : last ? "yes" : "no"); t2.input.disabled = !program; t2.root.classList.toggle("dim", !program);
        const there = s => stops.indexOf(s) >= 0 && stops.indexOf(s) <= n; for (const l of LAYERS) { const L = a[l], R = b[l]; if (l !== "game") L.small.textContent = there("left " + l) ? VALUE[what][l] : { switch: what === "a" ? "under a thumb" : "under a foot", report: "bytes", driver: "numbers", interface: "names" }[l]; L.root.classList.toggle("on", there(l === "game" ? program ? "program" : "left game" : "left " + l)); const asked = what === "a" || rule; R.root.classList.toggle("on", there("right " + l)); if (l !== "switch") R.small.textContent = there("right " + l) ? l === "game" ? asked ? "jump()" : "waits for A" : asked ? VALUE.a[l] : { report: "byte 5: 08", driver: "nothing is down", interface: "nothing is down" }[l] : { report: "written by a program", driver: "numbers", interface: "names", game: "asks for A" }[l]; }
        a.game.small.textContent = program ? there("program") ? rule && what === "pedal" ? "button 0 counts as A" : what === "a" ? "A is A" : "no rule for button 0" : "asks like a game" : there("left game") ? what === "a" ? "jump()" : "waits for A" : "asks for A"; b.switch.small.textContent = "a driver stands in for it";
    };
    function fresh() { clearTimeout(run); run = 0; last = null; beam.go(-1, true); show(); tell(!program ? what === "a" ? "The pile that you know. Press it." : "A foot pedal is plugged in. The game asks for A. What will happen?" : what === "a" ? "The program reads the left pile and writes the reports of the right one." : rule ? "The program has a rule: the pedal counts as A." : "The program hands everything on as it is."); check(S); }
    function press() {
        clearTimeout(run); beam.go(-1, true); const r = between({ what, program, rule }), end = r.stops.length - 1; last = null; beam.go(end); const step = () => { show(); if (beam.at < end) { run = setTimeout(step, 40); return; } run = 0; last = r.jumps; S.seen.add([what, program, rule && program].join()); show(); tell(r.jumps ? program ? `The ball jumps, after ${r.stops.length} plates. The game saw a controller and button A.` : `The ball jumps, after ${r.stops.length} plates.` : program ? "No jump. The program had no rule for the pedal." : "No jump. The pedal is a button without a name, and the game asks for A."); check(S); }; step();
    }
    leave.push(() => clearTimeout(run), () => beam.stop()); hear("press", k => { if (k === "a" && controls.source.kind !== "screen") press(); }); act = { p: press };
    const check = tasks(steps, [
        { text: "Press the foot pedal without a program. How far does it get?", done: s => s.seen.has("pedal,false,false") },
        { text: "Put a program in between and let the pedal count as A. Press again.", done: s => s.seen.has("pedal,true,true") },
        { text: "Which plates had to be rewritten for that?" },
        { text: "What is the program to the controller below, and what to the game? Choose twice.", done: s => s.below === "game" && s.top === "pad" },
        { text: "Every plate that looks at a clock adds a wait. Which ones came in with the program?" },
    ]);
    globalThis.lab = { controls, state: S }; fresh();
}

/* ---- Years: which plates stood there? ---- */

function yearsPart({ all, tell }) {
    let year = Math.max(FIRST, Math.min(LAST, Math.round(+setup.year) || 1977)); const S = { get year() { return year; }, get stands() { return standing(year); }, been: new Set() }, X = y => (y - FIRST) / (LAST - FIRST) * 100;
    const box = el("div", "layers-pile", all), p = pile(box), up = LAYERS.map(l => p[l]), beam = new Beam(box, () => up.filter(q => born[q.layer] <= year).map(q => [beam.spot(q.win)]));
    for (const l of LAYERS) { const q = p[l]; q.side.remove(); const r = el("div", "layers-road", q.view); q.bar = el("i", "", r); q.bar.style.left = X(born[l]) + "%"; q.now = el("i", "layers-now", r); q.stops = STOPS.filter(s => s.layer === l).map((s, i) => { const e = el("span", "layers-stop" + (i % 2 ? " low" : ""), r); e.style.left = X(s.year) + "%"; el("b", "", e, s.name); el("small", "", e, String(s.year)); return [e, s]; }); }
    const axis = el("div", "layers-axis", el("div", "layers-foot", all)), flag = el("b", "", axis), tens = [1980, 1990, 2000, 2010, 2020, 2030].map(y => { const e = el("span", "", axis, String(y)); e.style.left = X(y) + "%"; return [e, y]; });

    const s = slider(el("div", "panel", hand), "Year", { min: FIRST, max: LAST, step: 1, value: year }, v => set(v)); s.root.querySelector(".slider-field input").style.width = "4em"; const quick = el("div", "layers-quick", hand); for (const y of [1977, 1981, 1992, 1996, 1997, 2005, 2012, 2021]) button(quick, String(y), () => set(y), "small");
    const stats = el("div", "stats", hand), one = stat(stats, "Plates in between", { digits: 0, tone: "cold" }), more = el("div", "panel layers-card", hand), t2 = el("h2", "", more), x2 = el("p", "", more), steps = el("div", "", notes), card = el("div", "panel layers-card large", notes), title = el("h2", "", card), text = el("p", "", card);
    const show = () => {
        const n = S.stands, k = knows(year), now = STOPS.filter(q => q.year === year); if (s.value !== year) s.set(year); flag.style.left = X(year) + "%"; flag.textContent = year; for (const [e, y] of tens) e.style.visibility = Math.abs(y - year) / (LAST - FIRST) * axis.clientWidth < 48 ? "hidden" : ""; one.set(Math.max(0, n.filter(l => l !== "switch" && l !== "game").length));
        for (const l of LAYERS) { const q = p[l], on = n.includes(l); q.root.classList.toggle("ghost", !on); q.bar.style.right = 100 - X(Math.max(born[l], year)) + "%"; q.now.style.left = X(year) + "%"; q.small.textContent = on ? l === "game" ? year < 1992 ? "reads by itself" : "asks" : `since ${born[l]}` : "not there yet"; if (l === "switch" && on) q.small.textContent = "a contact"; for (const [e, st] of q.stops) { e.classList.toggle("past", st.year <= year); e.classList.toggle("now", st.year === year); } }
        title.textContent = `A game of ${year} has to know`; text.textContent = k[1]; more.hidden = !now.length; t2.textContent = `New in ${year}: ${now.map(q => q.name).join(", ")}`; x2.textContent = now.map(q => q.text).join(" "); beam.at = beam.to = -1; beam.go(up.filter(q => n.includes(q.layer)).length - 1, true);
        tell(n.length < 2 ? "No plate at all: the ruler begins with a game of 1977." : n.length === 2 ? `In ${year} nothing stands in between. The game reads the switches itself.` : `In ${year}, ${n.length - 2 === 2 ? "two plates stand" : "three plates stand"} between the switch and the game.`); check(S);
    };
    const set = y => { year = Math.max(FIRST, Math.min(LAST, Math.round(y))); S.been.add(year); keep({ year: year === 1977 ? null : year }); show(); };
    // The year can also be dragged on the ruler itself.
    let held = null; const road = p.game.view.firstChild, to = e => { const r = road.getBoundingClientRect(); set(FIRST + (e.clientX - r.left) / r.width * (LAST - FIRST)); }; box.addEventListener("pointerdown", e => { const r = road.getBoundingClientRect(); if (e.clientX < r.left - 6 || e.clientX > r.right + 6) return; e.preventDefault(); held = e.pointerId; box.setPointerCapture(held); to(e); }); box.addEventListener("pointermove", e => { if (e.pointerId === held) to(e); }); for (const n of ["pointerup", "pointercancel"]) box.addEventListener(n, () => { held = null; });
    leave.push(() => beam.stop()); act = { arrowleft: () => set(year - 1), arrowright: () => set(year + 1) };
    const check = tasks(steps, [
        { text: "Go to 1977 and to 1981. What stands between switch and game?", done: s => s.been.has(1977) && s.been.has(1981) },
        { text: "From which year on can a game ask Windows?", done: s => s.year === 1992 },
        { text: "Go to 1997, then to 2005. What must a game no longer ask its player?", done: s => s.been.has(1997) && s.year === 2005 },
        { text: "Which plate has had the most versions? Whom does a new one cost work?" },
        { text: "A game of 2005 meets a controller of today. Why can that work?" },
    ]);
    globalThis.lab = { controls, state: S }; S.been.add(year); show();
}

/* ---- Time: who waits for whom ---- */

function timePart({ all, tell }) {
    const clocks = { report: [1, 4, 15].includes(+setup.every) ? +setup.every : 4, look: setup.ask === "0" ? 0 : 4, fps: [30, 60, 120, 240].includes(+setup.fps) ? +setup.fps : 60 }; let rec = null, past = [], run = 0, grown = 1;
    const S = { clocks, get past() { return past; }, get rec() { return rec; }, get most() { return sum(most(clocks)); }, tried: {} }, id = () => [clocks.report, clocks.look, clocks.fps].join("/");
    const box = el("div", "layers-pile", all), p = pile(box, { switch: "the press", report: "", driver: "no clock known", interface: "", game: "" }), up = LAYERS.map(l => p[l]), limit = up.map((q, i) => i ? el("small", "", q.side) : null), over = el("div", "layers-beam", box); over.setAttribute("role", "img");
    const again = sharpCanvas(over, (g, w, h) => {
        const c = colors(), o = over.getBoundingClientRect(), v = p.game.view.getBoundingClientRect(), L = v.left - o.left + 4, R = v.right - o.left - 6, z = Math.max(12, Math.min(18, (R - L) / 27)), top_ = S.most, M = top_ <= 26 ? 26 : top_ <= 40 ? 40 : 60, X = t => L + t / M * (R - L), Y = up.map(q => { const b = q.view.getBoundingClientRect(); return b.top + b.height / 2 - o.top; }), end = up[0].root.getBoundingClientRect().bottom - o.top, w_ = most(clocks), font = (k, b = 600) => { g.font = `${b} ${z * k}px "Segoe UI Variable Text", "Segoe UI", system-ui, sans-serif`; }, line = (x0, y0, x1, y1) => { g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
        g.textBaseline = "middle"; g.lineCap = "round"; g.lineJoin = "round"; const step = M <= 26 ? 5 : 10; font(.92, 500);
        for (let t = 0; t <= M; t += step) { g.strokeStyle = c.line2; g.lineWidth = 1; line(X(t), Y[4] - z * 2, X(t), end); g.fillStyle = c.text2; g.textAlign = "center"; g.fillText(String(t), X(t), end + z * 1.1); } g.textAlign = "right"; g.fillStyle = c.text; font(.95); g.fillText("Milliseconds after the press", R + 4, end + z * 2.4);
        [1, 3, 4].forEach(i => { const m = w_[i]; if (!m) return; const f = rec ? rec.at[i] % m : 0; g.strokeStyle = c.cold; g.lineWidth = 2; for (let t = f; t <= M; t += m) line(X(t), Y[i] - z * .75, X(t), Y[i] + z * .75); g.globalAlpha = .4; g.lineWidth = 1.5; line(X(0), Y[i], X(M), Y[i]); g.globalAlpha = 1; });
        if (past.length > 1) { g.fillStyle = c.ember; g.globalAlpha = .35; for (const q of past) { g.beginPath(); g.arc(X(q.at[4]), Y[4] - z * 2.25, z * .18, 0, 7); g.fill(); } g.globalAlpha = 1; }
        if (!rec) return; const t = rec.at[4] * grown, pts = [[X(0), Y[0]]]; let last = 0; for (let i = 1; i < 5; i++) { pts.push([X(last), Y[i]]); const to = Math.min(t, rec.at[i]); pts.push([X(to), Y[i]]); last = to; if (t < rec.at[i]) break; }
        const way = (wide, a) => { g.globalAlpha = a; g.lineWidth = wide; g.strokeStyle = c.ember; g.beginPath(); pts.forEach((q, i) => g[i ? "lineTo" : "moveTo"](...q)); g.stroke(); g.globalAlpha = 1; }; way(z * .9, .16); way(z * .28, 1);
        g.fillStyle = c.ember; for (const q of [pts[0], pts.at(-1)]) { g.beginPath(); g.arc(q[0], q[1], z * .42, 0, 7); g.fill(); } font(1, 700); g.textAlign = "left";
        [1, 3, 4].forEach(i => { if (t < rec.at[i] - 1e-9 || !w_[i]) return; const s = ms(rec.w[i]), tw = g.measureText(s).width, x = Math.min(R - tw - 4, X(rec.at[i]) + z * .7); g.fillStyle = c.field; g.globalAlpha = .82; g.beginPath(); g.roundRect(x - 5, Y[i] - z * 1.95, tw + 10, z * 1.35, 5); g.fill(); g.globalAlpha = 1; g.fillStyle = c.emberText; g.fillText(s, x, Y[i] - z * 1.25); });
    });

    const set = (k, v) => { clocks[k] = v; past = []; rec = null; keep({ every: clocks.report === 4 ? null : clocks.report, ask: clocks.look ? null : "0", fps: clocks.fps === 60 ? null : clocks.fps }); show(); tell(`At most ${ms(S.most)} now. Press once, or 100 times.`); };
    choice(el("div", "", hand), "The controller is asked", [[1, "every 1 ms"], [4, "4 ms"], [15, "15 ms"]], clocks.report, v => set("report", v)); choice(el("div", "", hand), "The interface looks", [[4, "every 4 ms"], [0, "when it is asked"]], clocks.look, v => set("look", v)); choice(el("div", "", hand), "Pictures in a second", [[30, "30"], [60, "60"], [120, "120"], [240, "240"]], clocks.fps, v => set("fps", v));
    const row = el("div", "layers-pair", hand), one_ = button(row, "Press once", () => press(1), "ember"), many = button(row, "100 times", () => press(100)), stats = el("div", "stats", hand), a = stat(stats, "This press", { digits: 1, unit: "ms", tone: "live" }), b = stat(stats, "Mean", { digits: 1, unit: "ms" }), c_ = stat(stats, "At most", { digits: 1, unit: "ms", tone: "cold" });
    const steps = el("div", "", notes), panel = el("div", "panel layers-graph", notes); el("h2", "", panel, "How long the presses took"); const chart = new Chart(el("div", "", panel), { x: { min: 0, max: 30, step: 10, name: "Time", unit: "ms" }, y: { min: 0, max: 20, step: 10, name: "Presses" }, label: "How long the presses took" });

    const show = () => {
        const w = most(clocks); limit.forEach((e, i) => { if (e) e.textContent = i === 2 ? "counted as 0" : clock(w[i]); }); p.report.small.textContent = `asked every ${clocks.report} ms`; p.interface.small.textContent = clocks.look ? `looks every ${clocks.look} ms` : "answers when asked"; p.game.small.textContent = `looks every ${num(w[4])} ms`; a.set(rec ? rec.at[4] : null); b.set(past.length ? mean(past.map(q => q.at[4])) : null); c_.set(S.most); again();
        over.setAttribute("aria-label", rec ? `The press waits ${num(rec.w[1])} ms for the report, ${num(rec.w[3])} ms for the interface and ${num(rec.w[4])} ms for the game. In all ${num(rec.at[4])} ms.` : "No press yet.");
        const M = S.most <= 30 ? 30 : S.most <= 40 ? 40 : 60, bin = M / 15, n = Array(15).fill(0); for (const q of past) n[Math.min(14, Math.floor(q.at[4] / bin))]++; const hi = Math.max(20, Math.ceil(Math.max(...n) / 10) * 10); chart.axis({ max: M, step: M / 3 }, { max: hi, step: hi > 40 ? 20 : 10 }); chart.layers = [{ kind: "bars", points: n.map((k, i) => [i * bin, (i + 1) * bin, k]), color: "cold" }, ...(past.length > 1 ? [{ kind: "vline", x: mean(past.map(q => q.at[4])), color: "ember", wide: 2.5 }] : [])]; chart.label = past.length ? `${past.length} presses between ${num(Math.min(...past.map(q => q.at[4])))} and ${num(Math.max(...past.map(q => q.at[4])))} ms, ${num(mean(past.map(q => q.at[4])))} on the average.` : "No presses yet."; check(S);
    };
    function press(n) {
        cancelAnimationFrame(run); for (let i = 0; i < n; i++) { const w = wait(most(clocks)); rec = { w, at: when(w) }; past.push(rec); } past = past.slice(-1000); if (n >= 100) S.tried[id()] = mean(past.map(q => q.at[4]));
        const end = () => { grown = 1; show(); const w = rec.w, i = w.indexOf(Math.max(...w)); tell(n === 1 ? `${ms(rec.at[4])} in all. The longest wait was the one for the ${LAYERS[i]}.` : `${past.length} presses: ${ms(mean(past.map(q => q.at[4])))} on the average, at most ${ms(S.most)}.`); };
        if (n > 1 || calm()) return end(); const t0 = performance.now(), long = 300 + rec.at[4] * 40; grown = 0; show(); const on = () => { grown = Math.min(1, (performance.now() - t0) / long); again(); if (grown < 1) run = requestAnimationFrame(on); else end(); }; run = requestAnimationFrame(on);
    }
    leave.push(() => cancelAnimationFrame(run)); hear("press", k => { if (k === "a" && controls.source.kind !== "screen") press(1); }); act = { p: () => press(1), m: () => press(100) };
    const check = tasks(steps, [
        { text: "Press once. At which marks does the orange path climb?", done: s => s.past.length > 0 },
        { text: "What will the mean be? Work it out, then press 100 times.", done: s => s.tried["4/4/60"] !== undefined },
        { text: "Ask the controller every 1 ms. What does that save at most?", done: s => s.clocks.report === 1 && s.past.length > 0 },
        { text: "Back to 4 ms, and 120 pictures. What does that save at most?", done: s => s.clocks.report === 4 && s.clocks.fps === 120 && s.past.length > 0 },
        { text: "One clock may get faster. Which one do you choose, and why?" },
    ]);
    globalThis.lab = { controls, state: S }; show(); tell("The blue marks show when a layer looks. A press waits for the next one.");
}

/* Keys for people who don't use a mouse. */
addEventListener("keydown", e => {
    if (e.repeat && !e.key.startsWith("Arrow") || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.("input[type=text], textarea, select")) return; const k = e.key.toLowerCase(); if (k.startsWith("arrow") && e.target.closest?.("input, button")) return;
    if (act[k]) { act[k](); e.preventDefault(); }
});
go(doing, true);
