/* The cross lab: one stiff part on one support does the work of four switches. Three things to do with it: find every
   pattern that a cross can make, do the same with four separate buttons, and take the support away. */

import { Controls } from "../lib/input.js";
import { calm } from "../lib/look.js";
import { by, picture } from "../lib/museum.js";
import { $, el, setup, keep, stat, choice, toggle, button, tasks, top, say } from "../lib/ui.js";
import { SIDES, WAY, REACH, ARM, NINE, SEVEN, ATARI, box, sides, words, against, asAtari, code, press } from "./model.js";

const controls = new Controls();
top(controls);

const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), SVG = "http://www.w3.org/2000/svg", ART = new URL("../lib/art/", import.meta.url).href;
const svg = (view, css, root, inner = "") => { const s = document.createElementNS(SVG, "svg"); s.setAttribute("viewBox", view); s.setAttribute("class", css); s.innerHTML = inner; root?.append(s); return s; };
const some = (root, name) => [...root.querySelectorAll(`[data-side="${name}"]`)], Name = s => s[0].toUpperCase() + s.slice(1), PAIRS = [["up", "down"], ["left", "right"]];
const found = { cross: new Set(), buttons: new Set(), flat: new Set() };            // the patterns of each activity stay while the page is open
const thumbs = new Map(), down = new Set(), keys = new Set();                       // where thumbs push, which of the four buttons stay down, which arrow keys are held
let atari = setup.atari === "1", leave = [];

/* A cross with round corners. h: half the width of an arm, l: its length. */
function plus(h, l, out = 8, inn = 5) {
    const p = [[-h, -l, out], [h, -l, out], [h, -h, inn], [l, -h, out], [l, h, out], [h, h, inn], [h, l, out], [-h, l, out], [-h, h, inn], [-l, h, out], [-l, -h, out], [-h, -h, inn]];
    return "M" + p.map(([x, y, r], i) => { const a = p.at(i - 1), b = p[(i + 1) % 12], go = q => { const d = Math.hypot(q[0] - x, q[1] - y); return `${x + (q[0] - x) / d * r} ${y + (q[1] - y) / d * r}`; }; return `${go(a)}Q${x} ${y} ${go(b)}`; }).join("L") + "Z";
}

/* ---- the cross from above: 100 is the length of an arm ---- */

function above(root, four) {
    const t = el("div", "cross-top", root), at = four ? 78 : REACH * 100, spot = k => [WAY[k][0] * at, -WAY[k][1] * at];
    t.tabIndex = 0; t.setAttribute("role", "application");
    t.setAttribute("aria-label", four ? "Four buttons from above. An arrow key presses one of them for as long as you hold it." : "The cross from above. An arrow key pushes an arm, two push a corner, Space pushes the middle.");
    const glow = `<defs><radialGradient id="cross-glow"><stop offset=".3" style="stop-color:var(--ember)"/><stop offset="1" style="stop-color:var(--ember);stop-opacity:0"/></radialGradient></defs>`;
    svg("-120 -120 240 240", "", t, glow + `<rect class="cross-case" x="-118" y="-118" width="236" height="236" rx="24"/>`
        + (four ? SIDES.map(k => `<circle class="cross-pit" cx="${spot(k)[0]}" cy="${spot(k)[1]}" r="37"/>`).join("") : `<path class="cross-pit" d="${plus(40, 108, 12, 5)}"/>`)
        + SIDES.map(k => { const [x, y] = spot(k), r = four ? 14 : 12.5; return `<g data-side="${k}"><circle class="cross-halo" cx="${x}" cy="${y}" r="42" style="fill:url(#cross-glow)"/><path class="cross-half" d="M${x - 2.5} ${y - r}A${r} ${r} 0 0 0 ${x - 2.5} ${y + r}ZM${x + 2.5} ${y - r}A${r} ${r} 0 0 1 ${x + 2.5} ${y + r}Z"/><circle class="cross-bridge" cx="${x}" cy="${y}" r="${r}"/></g>`; }).join(""));
    const arrow = k => { const [x, y] = WAY[k]; return `<path class="cross-arrow" d="M${x * 36 + y * 14} ${-y * 36 + x * 14}L${x * 36 - y * 14} ${-y * 36 - x * 14}L${x * 55} ${-y * 55}Z"/>`; };
    const key = svg("-120 -120 240 240", "", t, four ? SIDES.map(k => `<circle class="cross-cap" data-cap="${k}" cx="${spot(k)[0]}" cy="${spot(k)[1]}" r="31"/>`).join("")
        : `<path class="cross-body" d="${plus(32, 100)}"/>${SIDES.map(arrow).join("")}<circle class="cross-dent" r="17"/>${doing === "flat" ? "" : `<circle class="cross-pivot" r="25"/>`}`);
    const over = svg("-120 -120 240 240", "", t), ring = document.createElementNS(SVG, "circle"); for (const [k, v] of Object.entries({ class: "cross-ring", cx: spot("right")[0], cy: 0, r: 27 })) ring.setAttribute(k, v); over.append(ring);

    const where = e => { const b = t.getBoundingClientRect(); return [((e.clientX - b.left) / b.width - .5) * 2.4, (.5 - (e.clientY - b.top) / b.height) * 2.4]; };
    const near = ([x, y]) => { const k = Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : y > 0 ? "up" : "down"; return Math.hypot(x - WAY[k][0] * at / 100, y - WAY[k][1] * at / 100) < .5 ? k : null; };
    t.addEventListener("pointerdown", e => { if (four) { const k = near(where(e)); if (k) flip(k); return; } t.setPointerCapture(e.pointerId); thumbs.set(e.pointerId, where(e)); push(); });
    if (!four) { t.addEventListener("pointermove", e => { if (thumbs.has(e.pointerId)) { thumbs.set(e.pointerId, where(e)); push(); } }); for (const q of ["pointerup", "pointercancel"]) t.addEventListener(q, e => { if (thumbs.delete(e.pointerId)) push(); }); }

    return {
        root: t, ring,
        closed(now) { for (const k of SIDES) { for (const g of some(t, k)) g.classList.toggle("closed", !!now[k]); if (four) key.querySelector(`[data-cap="${k}"]`).classList.toggle("down", !!now[k]); } },
        move(go, at) {
            if (!four) key.style.transform = `perspective(560px) rotateX(${((go.up - go.down) * 5.5).toFixed(2)}deg) rotateY(${((go.right - go.left) * 5.5).toFixed(2)}deg) scale(${(1 - (go.up + go.down) * .015).toFixed(4)})`;
            for (const o of over.querySelectorAll(".cross-thumb")) o.remove();
            for (const [x, y] of at) { const c = document.createElementNS(SVG, "circle"); c.setAttribute("class", "cross-thumb"); c.setAttribute("cx", x * 100); c.setAttribute("cy", -y * 100); c.setAttribute("r", 36); over.append(c); }
        },
    };
}

/* ---- cut open: one pair of sides, its two contacts and its two lamps ---- */

const MID = 160, OUT = REACH * 126, BALL = 113, GAP = 15, FLOOR = 142;
function cut(root, pair, four) {
    const X = pair.map((_, i) => MID + (i ? OUT : -OUT)), lamp = x => `<image href="${ART}lamp-off.webp" x="${x - 30}" y="174" width="60" height="60"/>`;
    const part = (k, x) => `<path class="cross-wire" data-side="${k}" d="M${x} 154V182"/><ellipse class="cross-glow" data-side="${k}" cx="${x}" cy="136" rx="46" ry="26" style="fill:url(#cross-glow)"/><path class="cross-metal" data-side="${k}" d="M${x - 18} 139h15v4h-15zM${x + 3} 139h15v4h-15z"/>`;
    const under = (k, x) => `<path class="cross-rubber" d="M${x - 27} 109H${x + 27}L${x + 22} 120H${x - 22}Z"/><rect class="cross-pad" data-side="${k}" x="${x - 18}" y="119" width="36" height="5" rx="1.5"/>`;
    const s = svg("0 -6 320 242", "cross-cut", root,
        `<text class="head" x="8" y="9">cut from ${pair.join(" to ")}</text><rect class="cross-board" x="8" y="${FLOOR}" width="304" height="13" rx="3"/>${pair.map((k, i) => part(k, X[i])).join("")}<g data-skirts></g>`
        + (four ? pair.map((k, i) => `<g data-button="${k}"><path class="cross-plastic" d="M${X[i] - 33} 100V56q0 -9 9 -9h48q9 0 9 9v44h7v11h-80v-11z"/>${under(k, X[i])}</g>`).join("")
            : `<g data-key>${doing === "flat" ? "" : `<path class="cross-ball" d="M${MID - 29} ${BALL}A29 29 0 0 0 ${MID + 29} ${BALL}Z"/>`}<path class="cross-plastic" d="M42 103V54q0 -9 10 -8.500l66 8V103ZM278 103V54q0 -9 -10 -8.500l-66 8V103Z"/><path class="cross-plastic" d="M28 103L118 98H202L292 103V109L202 114H118L28 109Z"/><path class="cross-plastic cross-front" d="M120 100V53q0 -9 9 -9h62q9 0 9 9v47z"/>${pair.map((k, i) => under(k, X[i])).join("")}</g>${doing === "flat" ? `<path class="cross-gone" d="M${MID - 29} ${BALL}A29 29 0 0 0 ${MID + 29} ${BALL}"/>` : ""}`)
        + `<path class="cross-shell" d="M0 64H${four ? 14 : 30}V80H0ZM320 64H${four ? 306 : 290}V80H320Z${four ? "M94 64H226V80H94Z" : ""}"/>`
        + (four ? "" : `<path class="cross-lead" d="M${MID} 161V134"/><text class="name" x="${MID}" y="175">${doing === "flat" ? "no support" : "support"}</text>`)
        + pair.map((k, i) => `${lamp(X[i])}<image class="cross-lamp" data-side="${k}" href="${ART}lamp-on.webp" x="${X[i] - 30}" y="174" width="60" height="60"/><text x="${X[i] + (i ? -55 : 55)}" y="193">${k}</text><text class="digit" data-digit="${k}" data-side="${k}" x="${X[i] + (i ? -55 : 55)}" y="231">0</text>`).join("") + "<g data-push></g>");
    s.setAttribute("role", "img"); s.setAttribute("aria-label", `Cut from ${pair.join(" to ")}, with the contacts and lamps of both sides`);
    const key = s.querySelector("[data-key]"), skirts = s.querySelector("[data-skirts]"), arrows = s.querySelector("[data-push]");
    // A push on the drawing is a push on the part: it says how far out on these two arms the thumb is.
    const where = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.getScreenCTM().inverse()); return p.y > 20 && p.y < 136 && Math.abs(p.x - MID) < 140 ? (p.x - MID) / 126 : null; }, put = (e, u) => thumbs.set(e.pointerId, pair[0] === "up" ? [0, -u] : [u, 0]);
    s.addEventListener("pointerdown", e => { const u = where(e); if (u === null) return; e.preventDefault(); if (four) { if (Math.abs(u) > .45) flip(pair[u > 0 ? 1 : 0]); return; } s.setPointerCapture(e.pointerId); put(e, u); push(); });
    if (!four) { s.addEventListener("pointermove", e => { const u = where(e); if (u !== null && thumbs.has(e.pointerId)) { put(e, u); push(); } }); for (const q of ["pointerup", "pointercancel"]) s.addEventListener(q, e => { if (thumbs.delete(e.pointerId)) push(); }); }
    return {
        closed(now) { for (const k of pair) for (const g of some(s, k)) g.classList.toggle("closed", !!now[k]); },
        digits() { for (const k of pair) s.querySelector(`[data-digit="${k}"]`).textContent = digit(k); },
        move(go, at) {
            const sink = (go[pair[0]] + go[pair[1]]) / 2 * GAP, a = Math.atan2((go[pair[1]] - go[pair[0]]) / 2 * GAP, OUT), turn = (x, y) => four ? [x, y + go[pair[x > MID ? 1 : 0]] * GAP] : [MID + (x - MID) * Math.cos(a) - (y - BALL) * Math.sin(a), BALL + (x - MID) * Math.sin(a) + (y - BALL) * Math.cos(a) + sink];
            if (four) for (const k of pair) s.querySelector(`[data-button="${k}"]`).setAttribute("transform", `translate(0 ${(go[k] * GAP).toFixed(2)})`); else key.setAttribute("transform", `translate(0 ${sink.toFixed(2)}) rotate(${(a * 180 / Math.PI).toFixed(3)} ${MID} ${BALL})`);
            skirts.innerHTML = X.map(x => [-1, 1].map(d => { const [px, py] = turn(x + d * 24, 116), foot = x + d * 39; return `<path class="cross-skirt" d="M${px.toFixed(1)} ${py.toFixed(1)}Q${(foot + d * 1).toFixed(1)} ${((py + FLOOR) / 2 - 6).toFixed(1)} ${foot} ${FLOOR - 2}"/>`; }).join("")).join("");
            // Where the push is. Up is at the left end of its drawing, as it is the left one of its two digits.
            arrows.innerHTML = four ? "" : at.map(([x, y]) => { const u = pair[0] === "up" ? -y : x, px = MID + u * 126, [, py] = turn(px, 47); return `<g class="cross-push"><line x1="${px.toFixed(1)}" y1="${(py - 32).toFixed(1)}" x2="${px.toFixed(1)}" y2="${(py - 14).toFixed(1)}"/><path d="M${(px - 9).toFixed(1)} ${(py - 15).toFixed(1)}h18l-9 13z"/></g>`; }).join("");
        },
    };
}

/* ---- the chart: up and down are the rows, left and right the columns ---- */

function chart(root) {
    const p = el("div", "panel", root), h = el("div", "cross-head", p), title = el("h2", "", h), t = el("table", "cross-chart", p), cells = new Map();
    button(h, "Clear", () => { found[doing].clear(); draw(); }, "small");
    const head = el("tr", "", el("thead", "", t)), body = el("tbody", "", t); el("td", "", head).style.boxShadow = "none"; ["neither", "left", "right", "left and right"].forEach(w => { el("th", "", head, w).scope = "col"; });
    ["neither", "up", "down", "up and down"].forEach((w, r) => { const tr = el("tr", "", body); el("th", "", tr, w).scope = "row"; for (let c = 0; c < 4; c++) cells.set(box(r, c), el("td", "", tr)); });
    return { draw(now) { const n = found[doing].size; title.textContent = `${n} of 16 patterns`; for (const [c, d] of cells) { const got = found[doing].has(c); d.textContent = got ? (atari ? asAtari(c) : c) : ""; d.classList.toggle("got", got); d.classList.toggle("now", got && c === now); d.setAttribute("aria-label", `${words(c)}: ${got ? "found" : "empty"}`); } } };
}

/* ---- the picture of a real pad, with the lab's own buttons over it ---- */

function real(root, four) {
    const id = four ? "snes" : "nes", b = el("div", "cross-pad-box", root); b.append(picture(id, { view: "front", alt: "", sizes: "316px" }));
    const zone = four ? { up: [757, 141], down: [757, 283], left: [664, 212], right: [849, 212] } : null, W = 26, L = 80, s = svg("0 0 960 416", "", b, four
        ? SIDES.map(k => `<circle class="cross-zone" data-zone="${k}" cx="${zone[k][0]}" cy="${zone[k][1]}" r="42"/>`).join("")
        : `<g transform="translate(168 247)"><rect class="cross-zone" x="-${L}" y="-${L}" width="${2 * L}" height="${2 * L}"/>` + SIDES.map(k => { const [x, y] = WAY[k]; return `<path class="cross-zone" data-zone="${k}" d="M${x * W + y * W} ${-y * W + x * W}L${x * L + y * W} ${-y * L + x * W}L${x * L - y * W} ${-y * L - x * W}L${x * W - y * W} ${-y * W - x * W}Z"/>`; }).join("") + "</g>");
    if (!four) {
        const area = s.querySelector("g"), at = e => { const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(area.getScreenCTM().inverse()); return [Math.max(-1, Math.min(1, p.x / L)), Math.max(-1, Math.min(1, -p.y / L))]; };
        area.addEventListener("pointerdown", e => { e.preventDefault(); area.setPointerCapture(e.pointerId); thumbs.set(e.pointerId, at(e)); push(); }); area.addEventListener("pointermove", e => { if (thumbs.has(e.pointerId)) { thumbs.set(e.pointerId, at(e)); push(); } }); for (const q of ["pointerup", "pointercancel"]) area.addEventListener(q, e => { if (thumbs.delete(e.pointerId)) push(); });
    }
    for (const z of s.querySelectorAll("[data-zone]")) {
        const k = z.dataset.zone; z.setAttribute("tabindex", "0"); z.setAttribute("role", "button"); z.setAttribute("aria-pressed", "false"); z.setAttribute("aria-label", four ? `${{ up: "X", down: "B", left: "Y", right: "A" }[k]}, the button for ${k}` : `${Name(k)} arm`);
        const on = () => { thumbs.set("pad" + k, [WAY[k][0] * .8, WAY[k][1] * .8]); push(); }, off = () => { if (thumbs.delete("pad" + k)) push(); };
        if (four) { z.addEventListener("pointerdown", e => { e.preventDefault(); flip(k); }); z.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); flip(k); } }); continue; }
        z.addEventListener("blur", off);
        z.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); on(); } }); z.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") off(); });
    }
    el("p", "cross-cap-line", root, four ? `The pad of ${by(id).year}: a cross and four separate buttons` : `The pad of ${by(id).year}: one cross in place of four buttons`);
    return { closed(now) { for (const z of s.querySelectorAll("[data-zone]")) { z.classList.toggle("on", !!now[z.dataset.zone]); z.setAttribute("aria-pressed", !!now[z.dataset.zone]); } } };
}

/* ---- what is pressed right now ---- */

const on = v => v > .5 ? 1 : 0, other = () => controls.source.kind !== "screen";
/* Gives which contacts are closed, how far each side went down (0 to 1), and where the thumbs are. */
function read() {
    const b = controls.state.b;
    if (doing === "buttons") { const c = other() ? { up: on(b.up) | on(b.y), down: on(b.down) | on(b.a), left: on(b.left) | on(b.x), right: on(b.right) | on(b.b) } : Object.fromEntries(SIDES.map(k => [k, down.has(k) || keys.has(k) ? 1 : 0])); return { closed: c, travel: c, at: [] }; }
    if (!other()) { const at = [...thumbs.values()].map(([x, y]) => { const f = Math.abs(x) + Math.abs(y); return f > 1 ? [x / f, y / f] : [x, y]; }), p = press(at, doing !== "flat"); return { closed: p.closed, travel: p.travel, at }; }
    // A real D-pad says which of its contacts are closed, and not where the thumb is.
    const x = on(b.right) - on(b.left), y = on(b.up) - on(b.down), any = SIDES.some(k => on(b[k])), at = any ? [x && y ? [x * .5, y * .5] : [x * .8, y * .8]] : [], p = press(at, doing !== "flat");
    return doing === "flat" ? { closed: p.closed, travel: p.travel, at } : { closed: Object.fromEntries(SIDES.map(k => [k, on(b[k])])), travel: against(code(b)) ? press([]).travel : p.travel, at: against(code(b)) ? [] : at };
}
/* Somebody pushes on the screen. The contacts become the state of the controller on the screen, so that every part of the lab hears of it the same way. */
function push() { if (other()) controls.choose("screen", false); const c = read().closed; controls.play({ buttons: { ...c } }); draw(); }
function flip(k) { down.has(k) ? down.delete(k) : down.add(k); push(); }
const digit = k => (atari ? !last.closed[k] : last.closed[k]) ? "1" : "0";

let last = { closed: {}, travel: {}, at: [] }, go = { up: 0, down: 0, left: 0, right: 0 }, ui, used = false, tried = new Set(), before = "0000", running = 0, then = 0;

function draw() {
    last = read(); const c = code(last.closed), n = found[doing];
    if (last.at.length || c !== "0000") { if (!used) ui.top.ring.remove(); used = true; }
    if (used) { n.add(c); if (last.at.length) tried.add(c === "0000" ? (last.at.length > 1 ? "two" : "middle") : Math.min(...last.at.map(([x, y]) => Math.min(Math.abs(x), Math.abs(y)))) > ARM ? "corner" : Math.hypot(...last.at[0]) < .3 ? "middle" : "arm"); }
    ui.top.closed(last.closed); for (const q of ui.cuts) { q.closed(last.closed); q.digits(); } ui.pad.closed(last.closed); ui.chart.draw(c);
    ui.number.replaceChildren(...(atari ? ATARI : SIDES).map(k => { const s = el("span", last.closed[k] ? "closed" : "", null, k); s.append(el("b", "", null, digit(k))); return s; }).map(s => { s.append(s.firstChild); return s; }));
    ui.counts.cross.set(found.cross.size); ui.counts.buttons.set(found.buttons.size); ui.counts.flat.set(found.flat.size);
    tell(c); if (c !== before) { before = c; say(c === "0000" ? `Nothing is closed. ${n.size} patterns found.` : `${Name(words(c))}. ${n.size} patterns found.`); }
    ui.check(); running ||= requestAnimationFrame(step);
}

/* The key takes a tenth of a second for its way. */
function step(now) {
    const k = calm() ? 1 : 1 - Math.exp(-Math.min(50, then ? now - then : 16) / 32); then = now; let rest = 0;
    for (const s of SIDES) { const want = last.travel[s] || 0; go[s] += (want - go[s]) * k; if (Math.abs(want - go[s]) < .004) go[s] = want; else rest = 1; }
    ui.top.move(go, last.at); for (const q of ui.cuts) q.move(go, last.at);
    running = rest ? requestAnimationFrame(step) : 0; if (!rest) then = 0;
}

function tell(c) {
    const n = found[doing].size, d = atari ? asAtari(c) : c, w = Name(words(c)), are = sides(c).length === 1 ? "is" : "are", middle = last.at.length && c === "0000";
    const [text, kind = ""] = {
        cross: () => middle ? [last.at.length > 1 ? "Two thumbs push against each other. The cross stays level, and nothing closes." : "You push the middle, and nothing closes. The support holds the cross."] : SEVEN.includes(c) ? [`${w} at once: ${d}. A cross on a support can't do that. What is different inside this controller?`, "bad"]
            : c !== "0000" ? [`${w} ${are} closed. The pattern is ${d}.`] : !used ? ["Push the right arm of the cross. Which lamp comes on?"] : NINE.every(q => found.cross.has(q)) ? ["All nine found. The other seven boxes stay empty. Why?", "good"] : n < 3 ? [`Let go, and it is ${d}. That is a pattern too.`] : [`${n} patterns so far. Are there more?`],
        buttons: () => n === 16 ? [c === "0000" ? "All sixteen found, and each new button doubled the count." : `${w} ${are} closed: ${d}. All sixteen found.`, "good"] : SEVEN.includes(c) ? [`${w} are closed: ${d}. The cross can't do that.`] : c !== "0000" ? [`${w} ${are} closed: ${d}. A second button can go down too.`] : ["Press the four buttons in every combination. How many patterns are there?"],
        flat: () => c !== "0000" ? [`${w} ${are} closed: ${d}. Where is your thumb? The lamps don't tell.`, "bad"] : used ? [`${n} patterns are left. Put the support back: press Cross.`] : ["The support is gone. Push the right arm again. What is different?"],
    }[doing]();
    if (ui.word.textContent !== text) ui.word.textContent = text; ui.word.className = "word " + kind;
}

/* ---- the three activities ---- */

const STEPS = {
    cross: () => [
        { text: "Push the right arm of the cross. Which lamp comes on?", hint: "On the big cross, with the arrow keys, or on a real D-pad.", done: () => found.cross.has("0001") },
        { text: "Push into a corner. How many lamps are on?", done: () => [...found.cross].some(c => sides(c).length === 2) },
        { text: "Find every pattern that the cross can make.", hint: "Letting go is a pattern too. Try the middle and two thumbs as well.", done: () => NINE.every(c => found.cross.has(c)) },
        { text: "Look at the empty boxes. What do they have in common?" },
    ],
    buttons: () => [
        { text: "Press left and right at the same time.", hint: "A click keeps a button down. Click it again, and it comes up.", done: () => [...found.buttons].some(c => c.endsWith("11")) },
        { text: "Fill all sixteen boxes.", done: () => found.buttons.size === 16 },
        { text: "One button makes 2 patterns, two make 4. What do three make?" },
    ],
    flat: () => [
        { text: "Push the right arm. How many lamps are on?", done: () => tried.has("arm") },
        { text: "Push a corner, then the middle. Do you get another pattern?", done: () => tried.has("corner") && tried.has("middle") },
        { text: "Compare the three counts under the pad. What does the support do?" },
    ],
};

function begin() {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) r.replaceChildren();
    thumbs.clear(); down.clear(); keys.clear(); tried = new Set(); used = false; before = "0000"; go = { up: 0, down: 0, left: 0, right: 0 }; controls.play({ buttons: { up: 0, down: 0, left: 0, right: 0 } });
    const four = doing === "buttons", word = el("div", "word", stage); word.setAttribute("aria-live", "polite");
    const view = el("div", "cross-view", stage), left = el("div", "cross-left", view), t = above(left, four), number = el("div", "cross-number", left); number.setAttribute("aria-hidden", "true");
    const cuts = PAIRS.map(p => cut(view, p, four));
    choice(el("div", "", hand), "What to do", [["cross", "Cross"], ["buttons", "Four buttons"], ["flat", "No support"]], doing, v => { doing = v; keep({ do: v === "cross" ? null : v }); begin(); hand.querySelector(".choice input:checked").focus({ preventScroll: true }); }).root.querySelector("legend").className = "vh";
    const pad = real(el("div", "", hand), four), stats = el("div", "stats", hand), counts = { cross: stat(stats, "Cross", { digits: 0 }), buttons: stat(stats, "Four buttons", { digits: 0 }), flat: stat(stats, "No support", { digits: 0 }) };
    counts[doing].root.classList.add("live");
    const panel = el("div", "panel cross-panel", hand); toggle(panel, "As Atari wrote it in 1982", atari, v => { atari = v; keep({ atari: v }); note.hidden = !v; draw(); });
    const note = el("p", "quiet", panel, "Right, left, down, up. A 0 means closed. Compare the chart with Atari's list."); note.hidden = !atari;
    const steps = el("div", "", notes), check = tasks(steps, STEPS[doing](), { keep: true });
    ui = { word, top: t, number, cuts, pad, counts, check, chart: chart(notes) };
    arrowKeys(t.root, four);
    leave.push(controls.on("state", s => { if (s.source !== "screen") draw(); }), controls.on("source", () => { if (ui) draw(); }), controls.every(8, () => {}));
    draw(); if (four) ui.top.ring.remove();
}

/* The arrow keys are thumbs on the arms. They work on the cross, and right after the page opens, when nothing has the focus. */
function arrowKeys(root, four) {
    const K = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", " ": "middle" };
    const hit = e => { const k = K[e.key], a = document.activeElement; return k && (a === root || a === document.body) && !(four && k === "middle") && !e.ctrlKey && !e.altKey && !e.metaKey ? k : null; };
    const press = e => { const k = hit(e); if (!k) return; e.preventDefault(); if (e.repeat) return; if (four) keys.add(k); else thumbs.set("key" + k, k === "middle" ? [0, 0] : [WAY[k][0] * .8, WAY[k][1] * .8]); push(); };
    const lift = e => { const k = K[e.key]; if (k && (keys.delete(k) | thumbs.delete("key" + k))) push(); }, all = () => { let n = keys.size; keys.clear(); for (const k of [...thumbs.keys()]) if (String(k).startsWith("key")) { thumbs.delete(k); n++; } if (n) push(); };
    document.addEventListener("keydown", press); document.addEventListener("keyup", lift); addEventListener("blur", all); root.addEventListener("blur", all);
    leave.push(() => { document.removeEventListener("keydown", press); document.removeEventListener("keyup", lift); removeEventListener("blur", all); });
}

let doing = STEPS[setup.do] ? setup.do : "cross";
begin();
globalThis.lab = { controls, found, get now() { return code(last.closed); }, get go() { return go; } };          // so that a test, or a curious student, can play it from the console
