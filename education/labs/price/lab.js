/* The price lab: what a price of an old catalog was worth. Percent asks how far a price went up or down, Worth takes a price
   through the years with the price index, Years does that for one thing in several catalogs, and Boxes looks at what lay in the box. */

import { Controls } from "../lib/input.js";
import { by, picture, tall } from "../lib/museum.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, tasks, top, say, fmt, big, commas } from "../lib/ui.js";
import { INDEX, FIRST, LAST, SETS, ALONE, PAIRS, LINES, BOXES, price, lacks, worth, change, tag, about, percent, readMoney, judge, judgeWorth } from "./model.js";
import { drawing } from "./things.js";

const controls = new Controls(); top();
const stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
let leave = [];                                                 // what the running activity wants undone when another one starts
const hear = (what, fn) => leave.push(controls.on(what, fn));

/* What a link carries: the two prices, the price and its years, the row of catalogs, the pair of boxes. */
const money = (s, lo, hi) => { const v = readMoney(s ?? ""); return v >= lo && v <= hi ? v : null; }, year = (s, or) => { const v = money(s, FIRST, LAST); return v ? Math.round(v) : or; };
const S = {
    pair: PAIRS.find(p => p.id === setup.pair) || (setup.a ? null : PAIRS[0]), swap: setup.swap === "1", old: 0, now: 0,
    id: price(setup.id) ? setup.id : "nes88", own: null, to: null, guess: money(setup.guess, 1, 1e5), ask: setup.ask === "1",
    line: LINES[setup.set] ? setup.set : "nes", show: setup.show === "1", in: year(setup.money, LAST),
    box: BOXES[setup.box] ? setup.box : "snes", even: setup.even === "1",
};
if (S.pair) [S.old, S.now] = S.swap ? [S.pair.now, S.pair.old] : [S.pair.old, S.pair.now]; else [S.old, S.now] = [money(setup.a, 0.01, 1e5) || 100, money(setup.b, 0, 1e5) ?? 80];
{ const p = money(setup.p, 0.01, 1e5); if (p) S.own = { id: "own", name: "Your own price", price: p, year: year(setup.y, 2000) }; }
const taken = () => S.own || price(S.id); S.to = year(setup.to, taken().year);
const calc = v => commas(String(+v.toFixed(3)).replace("-", "\u2212"));

function build(doing) {
    for (const f of leave) f(); leave = [];
    for (const r of [stage, hand, notes]) { r.replaceChildren(); r.scrollTop = 0; }
    const word = el("div", "word price-word", stage), text = el("div", "", word), more = el("div", "", word); text.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["percent", "Percent"], ["worth", "Worth"], ["years", "Years"], ["boxes", "Boxes"]], doing, go).root.querySelector("legend").className = "vh";
    return { stats: doing === "percent" ? null : el("div", "stats", hand), panel: el("div", "panel price-panel", hand), steps: el("div", "", notes), table: el("div", "", notes),
        tell(big, small = "", act = null) { text.replaceChildren(); el("p", "", text, big); if (small) el("p", "quiet", text, small); more.replaceChildren(); if (act) button(more, act[0], act[1], "small"); } };
}
const rename = (s, name) => { s.root.querySelector(".stat-name").textContent = name; };

/* A price tag of paper. The words around it say the same, so a screen reader skips it. */
function paper(root, css = "") {
    const t = el("div", "price-tag " + css, root), a = el("b", "", t), b = el("span", "", t); t.setAttribute("aria-hidden", "true");
    return { root: t, set(x, y = "") { a.textContent = x; b.textContent = y; b.hidden = !y; } };
}

/* A field for money or a percent, with its sign and a button. fn gets the number, or NaN. */
function asks(root, before, after, name, act, fn) {
    const f = el("form", "price-ask", root); if (before) el("span", "", f, before); const i = el("input", "field", f); i.type = "text"; i.inputMode = "decimal"; i.autocomplete = "off"; i.setAttribute("aria-label", name); if (after) el("span", "", f, after);
    const b = el("button", "ember", f, act); b.type = "submit"; f.addEventListener("submit", e => { e.preventDefault(); const v = readMoney(i.value); i.toggleAttribute("aria-invalid", !Number.isFinite(v)); fn(v); });
    return { root: f, input: i, clear() { i.value = ""; i.removeAttribute("aria-invalid"); } };
}

/* ---- Percent: two prices as bars, and a ruler that calls the old one 100 percent ---- */

const found = [];

function percents() {
    const ui = build("percent"), bars = el("div", "price-bars", stage), area = el("div", "price-area", bars), ruler = el("div", "price-ruler", area), level = el("div", "price-level", area), feet = el("div", "price-feet", bars); ruler.setAttribute("aria-hidden", "true");
    const oldBar = el("div", "price-bar old", area), gone = el("div", "gone", oldBar), goneText = el("span", "", gone), left = el("div", "left", oldBar), newBar = el("div", "price-bar now", area), more = el("div", "gone", newBar), moreText = el("span", "", more), rest = el("div", "left", newBar), foot = [el("span", "", feet), el("span", "", feet)];
    const oldTag = paper(area, "old"), newTag = paper(area, "now"), lip = el("button", "price-lip", area); lip.type = "button"; lip.setAttribute("role", "slider"); lip.setAttribute("aria-label", "New price"); lip.setAttribute("aria-orientation", "vertical"); lip.setAttribute("aria-valuemin", 0);
    let scale = 0, held = null, right = false, how = false, dragged = false, way = 0, last = null; const solved = new Set();

    const which = choice(ui.panel, "Two prices", PAIRS.map(p => [p.id, `${p.name}, ${p.from} to ${p.to}`]), S.pair?.id, v => { S.pair = PAIRS.find(p => p.id === v); S.swap = false; [S.old, S.now] = [S.pair.old, S.pair.now]; fresh(); }); which.root.classList.add("price-list");
    const two = el("div", "price-two", ui.panel), fields = ["Old", "New"].map((n, i) => { const l = el("label", "", two); el("span", "", l, n); const q = el("input", "field", l); q.type = "text"; q.inputMode = "decimal"; q.autocomplete = "off"; q.addEventListener("change", () => { const v = readMoney(q.value), ok = i ? v >= 0 : v > 0; if (ok && v < 1e5) { set(i ? S.old : v, i ? v : S.now); fresh(); } else show(); }); return q; });
    button(two, "Swap", () => { S.swap = !S.swap; [S.old, S.now] = [S.now || 1, S.old]; fresh(); }, "small").title = "The new price becomes the old one";
    const answer = el("div", "price-answer", ui.panel), dir = choice(answer, "It went", [["1", "up"], ["-1", "down"]], null, v => { way = +v; }), form = asks(answer, "by", "%", "Percent", "Check", v => check(v)); dir.root.classList.add("price-way");
    const help = button(ui.panel, "Show how", () => { how = true; draw(); }, "small price-how");
    ui.table.classList.add("price-found"); const table = new Readings(ui.table, { title: "What you found", file: "percent", removable: false, tools: ["copy"], empty: "A right answer goes here.", columns: [{ key: "what", name: "What", csv: "what" }, { key: "years", name: "Years", csv: "years" }, { key: "change", name: "Change", csv: "change" }] }); table.set(found);
    const steps = tasks(ui.steps, [
        { text: "Drag the top of the new price. What does the dashed line show?", hint: "It runs to the ruler, and the old price is 100% there.", done: () => dragged },
        { text: "Take Atari\u2019s console again. By how many percent did its price fall?", hint: "The ruler shows how much is left. Work out how much is gone.", done: () => solved.has("atari") },
        { text: "Check the NES set and the price index.", done: () => solved.has("nes") && solved.has("all") },
        { text: "Swap the two prices of Atari\u2019s console. Is it 75% again?", done: () => solved.has("atari swapped") },
        { text: "Say why the same two prices give two different numbers." },
    ], { keep: true });

    const unit = v => S.pair?.index ? fmt(v, 1) : tag(v), years = () => S.pair ? S.swap ? [S.pair.to, S.pair.from] : [S.pair.from, S.pair.to] : ["old", "new"];
    const set = (a, b) => { S.old = a; S.now = b; S.pair = null; S.swap = false; which.set(null); };
    const store = () => keep({ pair: S.pair && S.pair !== PAIRS[0] ? S.pair.id : null, swap: S.pair && S.swap, a: S.pair ? null : S.old, b: S.pair ? null : S.now });
    function fresh() { right = how = false; last = null; way = 0; dir.set(null); form.clear(); store(); draw(); }

    function check(v) {
        const said = !Number.isFinite(v) ? "none" : !way && v >= 0.5 ? "side" : judge(S.old, S.now, way || 1, v); right = said === "yes"; how = false; last = { said, v };
        if (right && S.pair) { solved.add(S.pair.id + (S.swap ? " swapped" : "")); const [a, b] = years(), r = { what: S.pair.name, years: `${a} to ${b}`, change: percent(change(S.old, S.now)) }; if (!found.some(q => q.what === r.what && q.years === r.years)) { found.push(r); table.set(found); } }
        draw(); steps();
    }
    function show() { fields.forEach((q, i) => { const v = i ? S.now : S.old; if (document.activeElement !== q || !held) q.value = S.pair?.index ? fmt(v, 1) : tag(v); }); }
    function draw() {
        const { old, now } = S, p = change(old, now), up = now > old, still = Math.abs(p) < 0.5, top = Math.max(old * 1.22, now * 1.06); if (!held) scale = top; const h = v => v / scale * 100 + "%", [a, b] = years();
        oldBar.style.height = h(old); newBar.style.height = h(now); left.style.flexBasis = Math.min(1, now / old) * 100 + "%"; gone.hidden = up || still; rest.style.flexBasis = Math.min(1, old / Math.max(now, 1e-9)) * 100 + "%"; more.hidden = !up || still; level.style.bottom = h(now); lip.style.bottom = h(now); oldTag.root.style.bottom = h(old); newTag.root.style.bottom = h(now);
        goneText.textContent = right ? `${Math.round(-p)}% gone` : ""; moreText.textContent = right ? percent(p) : ""; oldTag.set(unit(old)); newTag.set(unit(now)); foot[0].textContent = a; foot[1].textContent = b;
        // The ruler: steps of ten percent, or wider ones where the new price is many times the old one.
        const all = scale / old * 100, step = [10, 20, 25, 50, 100, 200, 500, 1000, 5000, 1e5].find(s => all / s <= 13) || 1e6; ruler.replaceChildren(); for (let k = 0; k <= all + 1e-6; k += step) { const t = el("span", k === 100 ? "whole" : "", ruler, commas(k) + "%"); t.style.bottom = h(k * old / 100); } if (100 % step) { const t = el("span", "whole", ruler, "100%"); t.style.bottom = h(old); }
        lip.setAttribute("aria-valuemax", Math.round(scale)); lip.setAttribute("aria-valuenow", now); lip.setAttribute("aria-valuetext", `${unit(now)}, the old one is ${unit(old)}`); show(); help.disabled = how;
        const it = S.pair?.index ? "number" : "price", story = S.pair ? S.pair.index ? `The price index was ${unit(old)} in ${a} and ${unit(now)} in ${b}.` : `${S.pair.name} cost ${unit(old)} in ${a} and ${unit(now)} in ${b}.` : `The old price is ${unit(old)}, the new one ${unit(now)}.`;
        const line = `${calc(now)} \u2212 ${calc(old)} = ${calc(now - old)}, and ${calc(now - old)} \u00f7 ${calc(old)} = ${calc((now - old) / old)}. That is ${percent(p)}.`;
        const why = last && !right && {
            none: ["Type a number.", ""], side: ["Up or down? Choose that first.", ""], way: ["The number fits. Look again which way it went.", ""], near: ["Near. Round only at the end.", ""],
            left: up ? [`The new ${it} is ${big(last.v, 0)}% of the old one.`, "The old one alone is 100%. How much was added?"] : [`${big(last.v, 0)}% is how much is left.`, `The old ${it} was 100%. How much is gone?`],
            base: ["That is a part of the new " + it + ".", `The old ${it} is the 100%, so divide by the old one.`], dollars: [`That is the change in ${S.pair?.index ? "points" : "dollars"}.`, `Which part of the old ${it} is it?`],
            part: ["That is the part as a decimal.", "Percent means out of a hundred."], no: ["Not yet.", `Take the change, divide it by the old ${it}, and write that as a percent.`],
        }[last.said];
        if (how) ui.tell(line, story); else if (right) ui.tell(still ? `${percent(p)}. The ${it} stood still.` : up ? `Up ${Math.round(p)}%. The new ${it} is ${Math.round(100 + p)}% of the old one.` : `Down ${Math.round(-p)}%. The new ${it} is ${Math.round(100 + p)}% of the old one.`, story);
        else if (why) ui.tell(why[0], why[1] || story); else ui.tell(`By how many percent did the ${it} change?`, story);
    }

    /* The top of the new price can be dragged, moved with the arrows, or with a stick. */
    const lift = v => { dragged = true; set(S.old, clamp(Math.round(v), 0, scale)); right = how = false; last = null; draw(); steps(); };
    lip.addEventListener("pointerdown", e => { if (e.button) return; e.preventDefault(); lip.setPointerCapture(e.pointerId); lip.focus({ preventScroll: true }); held = { id: e.pointerId, y: e.clientY, v: S.now }; bars.classList.add("held"); });
    lip.addEventListener("pointermove", e => { if (held?.id === e.pointerId) lift(held.v - (e.clientY - held.y) / area.clientHeight * scale); });
    for (const n of ["pointerup", "pointercancel"]) lip.addEventListener(n, () => { if (held) { held = null; bars.classList.remove("held"); store(); draw(); } });
    lip.addEventListener("keydown", e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }[e.key]; if (!d) return; e.preventDefault(); lift(S.now + d); store(); });
    let then = 0, sum = 0; hear("frame", (s, now) => { const dt = Math.min(50, now - then) / 1000; then = now; const v = Math.abs(s.ly) > 0.2 ? s.ly : 0; if (!v) { if (sum) { sum = 0; store(); } return; } sum += v * dt * scale / 3; if (Math.abs(sum) >= 1) { const d = Math.trunc(sum); sum -= d; lift(S.now + d); } });
    draw();
}

/* ---- a chart with paper tags on it ---- */

class Field {
    constructor(root, label, place) {
        this.root = el("div", "price-field", root); this.chart = new Chart(el("div", "", this.root), { x: { min: 1974, max: 2027, step: 10, digits: 0, plain: true }, y: { min: 0, max: 400, step: 100 }, label });
        this.over = el("div", "price-over", this.root); this.place = place; new ResizeObserver(() => this.later()).observe(this.root);
    }
    X(v) { const f = this.chart.frame, a = this.chart.x; return f.l + (v - a.min) / (a.max - a.min) * f.w; }
    Y(v) { const f = this.chart.frame, a = this.chart.y; return f.t + (a.max - v) / (a.max - a.min) * f.h; }
    show(layers, x, high) {
        const step = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 1e4, 2e4, 5e4, 1e5, 2e5].find(s => high / s <= 6) || 1e6, max = Math.ceil(high / step - 1e-9) * step, labels = []; for (let v = 0; v <= max + 1e-9; v += step) labels.push([v, tag(v)]);
        this.chart.axis(x, { max, step, labels }); this.chart.layers = layers; this.later();
    }
    later() { this.due ||= requestAnimationFrame(() => { this.due = 0; if (this.chart.frame) this.place(); }); }

    /* Ties a tag to a point: over the curve, clear of the other tags, with a thread between them. */
    tie(t, x, y, curve = [], others = []) {
        const f = this.chart.frame, w = t.root.offsetWidth, h = t.root.offsetHeight, toLeft = x - 12 - w > f.l + 2, x0 = toLeft ? x - 12 - w : Math.min(x + 12, f.l + f.w + 14 - w); let low = y - 20;
        for (const [px, py] of curve) if (px > x0 - 8 && px < x0 + w + 8) low = Math.min(low, py - 14);
        for (const o of others) if (x0 < o[2] + 6 && x0 + w > o[0] - 6 && low > o[1] - 6 && low - h < o[3] + 6) low = o[1] - 8;
        low = Math.max(low, h - 4); t.root.classList.toggle("flip", toLeft); t.root.style.left = x0 + "px"; t.root.style.top = low - h + "px";
        t.thread ||= el("i", "price-thread", this.over); const hx = toLeft ? x0 + w - 9 : x0 + 9, hy = low - h / 2, dx = hx - x, dy = hy - y; Object.assign(t.thread.style, { left: x + "px", top: y + "px", width: Math.hypot(dx, dy) + "px", transform: `rotate(${Math.atan2(dy, dx)}rad)` });
        return [x0, low - h, x0 + w, low];
    }
}

/* ---- Worth: one price on its way through the years ---- */

const tried = new Set(), solvedWorth = new Set();

function worths() {
    const ui = build("worth"), from = stat(ui.stats, "Index", { digits: 1, tone: "cold" }), to = stat(ui.stats, "Index", { digits: 1, tone: "live" }), times = stat(ui.stats, "Times", { digits: 2 });
    let last = null, how = false; const key = () => `${taken().price}/${taken().year}/${S.to}`, open = () => !S.ask || last === "yes" || how || S.to === taken().year;
    const f = new Field(stage, "", place), a = paper(f.over, "old"), b = paper(f.over, "now"), ring = el("button", "price-ring", f.over); ring.type = "button"; ring.setAttribute("role", "slider"); ring.setAttribute("aria-orientation", "vertical"); ring.setAttribute("aria-label", `Your guess for ${LAST}`); ring.setAttribute("aria-valuemin", 0); const ringText = el("span", "", ring);
    const card = el("div", "price-card", ui.panel), bar = slider(ui.panel, "Year", { min: FIRST, max: LAST, step: 1, value: S.to, digits: 0, slim: true }, v => travel(v));
    toggle(ui.panel, "I work it out first", S.ask, on => { S.ask = on; fresh(); }); const form = asks(ui.panel, "$", "", "Your result in dollars", "Check", v => { last = Number.isFinite(v) ? judgeWorth(taken().price, taken().year, S.to, v) : "none"; if (last === "yes") solvedWorth.add(key()); draw(); }), help = button(form.root, "Show how", () => { how = true; draw(); }, "small");
    const mine = el("form", "price-own", ui.panel); el("p", "", mine, "A price of your own"); const row = el("div", "", mine), put = [["Price", "$20"], ["Year", "1999"]].map(([n, hint]) => { const q = el("input", "field", row); q.type = "text"; q.inputMode = n === "Price" ? "decimal" : "numeric"; q.autocomplete = "off"; q.placeholder = hint; q.setAttribute("aria-label", n === "Price" ? "Your own price in dollars" : "Its year"); if (n === "Price") el("span", "", row, "in"); return q; }); el("button", "", row, "Take it").type = "submit";
    mine.addEventListener("submit", e => { e.preventDefault(); const p = readMoney(put[0].value), y = Math.round(readMoney(put[1].value)), ok = [p > 0 && p < 1e5, y >= FIRST && y <= LAST]; ok.forEach((v, i) => put[i].toggleAttribute("aria-invalid", !v)); if (!ok[0]) return ui.tell("Type a price, such as 49.99.", "Dollars and cents, without words."); if (!ok[1]) return ui.tell(`Type a year from ${FIRST} to ${LAST}.`, "The lab knows the index of these years."); take({ id: "own", name: "Your own price", price: p, year: y }); });
    const list = shelf(ui.table, id => take(price(id)));
    const steps = tasks(ui.steps, [
        { text: `What is $99.99 of 1988 in the money of ${LAST}? Drag the ring to your guess.`, done: () => S.guess !== null },
        { text: `Drag the year to ${LAST}. How close was your guess?`, hint: "Drag on the graph, or use the slider.", done: () => S.to === LAST },
        { text: "Take three other prices from the table.", done: () => tried.size >= 3 },
        { text: "Switch on \u201cI work it out first\u201d and get two of them right.", hint: "Old price \u00d7 index of the new year \u00f7 index of the old year.", done: () => solvedWorth.size >= 2 },
        { text: `Which console of the table cost the most in the money of ${LAST}?`, hint: "It is not the one with the highest number on its page.", done: () => S.id === "intv80" && !S.own && S.to === LAST && open() },
    ], { keep: true });

    const store = () => keep({ id: S.own || S.id === "nes88" ? null : S.id, p: S.own?.price, y: S.own?.year, to: S.to === taken().year ? null : S.to, guess: S.guess, ask: S.ask });
    function fresh() { last = null; how = false; form.clear(); store(); draw(); }
    function travel(y) { S.to = clamp(Math.round(y), FIRST, LAST); bar.set(S.to); fresh(); }
    function take(p) { const stay = S.to === taken().year; S.own = p.id === "own" ? p : null; if (!S.own) { if (S.id !== p.id) tried.add(p.id); S.id = p.id; } S.guess = null; if (stay) { S.to = p.year; bar.set(S.to); } fresh(); }
    const high = () => worth(taken().price, taken().year, LAST) * 1.3;

    function draw() {
        const p = taken(), v = worth(p.price, p.year, S.to), same = S.to === p.year, know = open(), points = [], d = Math.sign(S.to - p.year) || 1; for (let y = p.year; d > 0 ? y <= S.to : y >= S.to; y += d) points.push([y, worth(p.price, p.year, y)]);
        f.points = points; f.chart.label = `The worth of ${tag(p.price)} of ${p.year}, from ${Math.min(p.year, S.to)} to ${Math.max(p.year, S.to)}`;
        f.show([...(same ? [] : [{ kind: "line", points: [[p.year, p.price], [S.to, p.price]], color: "cold", dash: true, wide: 2 }, { kind: "line", points: [[S.to, 0], [S.to, v]], color: "ember", dash: [3, 6], wide: 1.5 }, { kind: "line", points, color: "ember", wide: 4 }]), { kind: "dots", points: [[p.year, p.price]], color: "cold", r: 7 }, { kind: "dots", points: [[S.to, v]], color: "ember", r: 8 }], null, Math.max(high(), (S.guess || 0) * 1.05));
        rename(from, `Index ${p.year}`); from.set(INDEX[p.year]); rename(to, same ? "Another year" : `Index ${S.to}`); to.set(same ? null : INDEX[S.to]); times.set(same ? null : know ? INDEX[S.to] / INDEX[p.year] : "?");
        a.set(tag(p.price), p.year); a.root.hidden = same; if (a.thread) a.thread.hidden = same; b.set(same ? tag(p.price) : know ? about(v) : "$ ?", S.to);
        card.replaceChildren(); el("b", "", card, `${p.name}, ${p.year}: ${tag(p.price)}`); if (S.own) el("p", "", card, "What lay in the box? Write it down with the price."); else { el("p", "", card, `In the box: ${p.in}.`); el("p", "quiet", card, `${p.store} catalog, page ${p.page}.${p.note ? " " + p.note : ""}`); }
        form.root.hidden = !S.ask || same; help.disabled = how; ring.hidden = S.to === LAST && S.guess === null; const g = S.guess ?? p.price; ringText.textContent = S.guess === null ? "Your guess" : about(g); ring.setAttribute("aria-valuenow", g.toFixed(0)); ring.setAttribute("aria-valuetext", about(g)); ring.setAttribute("aria-valuemax", Math.round(high())); ring.classList.toggle("set", S.guess !== null);
        const sum = `${calc(p.price)} \u00d7 ${INDEX[S.to]} \u00f7 ${INDEX[p.year]} = ${big(Math.round(v * 100) / 100)}`, guessed = S.to === LAST && S.guess !== null ? `Your guess was ${about(S.guess)}. ` : "";
        const no = { none: ["Type your result as a number.", "Dollars, without words."], turned: ["You went the other way.", "The index of the year you go to stands on top."], points: ["You added the points of the index.", "The index counts in parts: multiply by the new one, divide by the old one."], one: ["You used one index. It takes two.", `Multiply by the index of ${S.to} and divide by that of ${p.year}.`], near: ["Near. Round only at the end.", "A factor that is rounded too early moves the result."], no: ["Not yet.", `Old price \u00d7 index of ${S.to} \u00f7 index of ${p.year}.`] }[last];
        if (same) ui.tell(`What was ${tag(p.price)} of ${p.year} worth in other years?`, S.guess === null ? `Set your guess for ${LAST}, then drag the year.` : "Drag the year, on the graph or with the slider.");
        else if (know) ui.tell(`Things that cost ${tag(p.price)} in ${p.year} cost ${about(v)} in ${S.to}, on average.`, guessed + sum);
        else if (no) ui.tell(...no); else ui.tell(`What is ${tag(p.price)} of ${p.year} in the money of ${S.to}?`, `The index was ${fmt(INDEX[p.year], 1)} in ${p.year} and ${fmt(INDEX[S.to], 1)} in ${S.to}.`);
        list(S.own ? null : S.id); steps();
    }
    function place() {
        const p = taken(), X = y => f.X(y), px = f.points.map(([y, v]) => [X(y), f.Y(v)]), v = worth(p.price, p.year, S.to), first = S.to === p.year ? [] : [f.tie(a, X(p.year), f.Y(p.price), px)];
        f.tie(b, X(S.to), f.Y(v), px, first); ring.style.left = X(LAST) + "px"; ring.style.top = f.Y(S.guess ?? p.price) + "px";
    }
    /* On the graph a drag moves the year. The ring goes up and down with the guess. */
    f.chart.onMove = x => { const y = clamp(Math.round(x), FIRST, LAST); if (y !== S.to) travel(y); };
    let held = null; const guess = v => { S.guess = clamp(Math.round(v), 1, Math.round(f.chart.y.max)); draw(); };
    ring.addEventListener("pointerdown", e => { if (e.button) return; e.preventDefault(); ring.setPointerCapture(e.pointerId); ring.focus({ preventScroll: true }); held = { id: e.pointerId, y: e.clientY, v: S.guess ?? taken().price, k: (f.chart.y.max - f.chart.y.min) / f.chart.frame.h }; });
    ring.addEventListener("pointermove", e => { if (held?.id === e.pointerId) guess(held.v - (e.clientY - held.y) * held.k); });
    for (const n of ["pointerup", "pointercancel"]) ring.addEventListener(n, () => { if (held) { held = null; store(); } });
    ring.addEventListener("keydown", e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 5, PageDown: -5 }[e.key]; if (!d) return; e.preventDefault(); guess((S.guess ?? taken().price) + d * Math.max(1, Math.round(f.chart.y.max / 100))); store(); });
    hear("press", k => { const d = { left: -1, right: 1, lb: -10, rb: 10 }[k]; if (d) travel(S.to + d); });
    draw();
}

/* The table of catalog prices. A tap on a row takes it. */
function shelf(root, pick) {
    root.className = "readings price-shelf"; const head = el("div", "readings-head", root); el("h2", "", head, "Catalog prices"); let which = ALONE.some(p => p.id === S.id) ? ALONE : SETS, chosen;
    choice(head, "Which prices", [["sets", "Consoles"], ["alone", "Controllers"]], which === SETS ? "sets" : "alone", v => { which = v === "sets" ? SETS : ALONE; fill(); }).root.querySelector("legend").className = "vh";
    const scroll = el("div", "readings-scroll", root), t = el("table", "", scroll), h = el("tr", "", el("thead", "", t)), body = el("tbody", "", t); for (const n of ["Year", "What", "Price"]) el("th", "", h, n).scope = "col";
    const mark = () => { for (const b of body.querySelectorAll("button")) { const on = b.value === chosen; b.setAttribute("aria-pressed", on); b.closest("tr").classList.toggle("on", on); } };
    const fill = () => { body.replaceChildren(); for (const p of which) { const r = el("tr", "", body); el("td", "", r, p.year); const b = el("button", "", el("td", "", r), p.name); b.type = "button"; b.value = p.id; b.addEventListener("click", () => pick(p.id)); el("td", "", r, tag(p.price)); } mark(); };
    fill(); return id => { if (id !== chosen) { chosen = id; mark(); const r = body.querySelector(".on"); if (r) { const a = r.getBoundingClientRect(), b = scroll.getBoundingClientRect(); if (a.top < b.top + 30 || a.bottom > b.bottom) scroll.scrollTop += a.top - b.top - 62; } } };
}

/* ---- Years: the same thing in several catalogs ---- */

const looked = new Set();

function catalogs() {
    const ui = build("years"), a = stat(ui.stats, "As printed", { tone: "cold" }), b = stat(ui.stats, "Money of", { tone: "live" }), c = stat(ui.stats, "All prices"); let turned = false;
    const f = new Field(stage, "", place), tags = [];
    const which = choice(ui.panel, "Which one", Object.entries(LINES).map(([k, l]) => [k, `${l.name}, ${price(l.ids[0]).year} to ${price(l.ids.at(-1)).year}`]), S.line, v => { S.line = v; store(); draw(); }); which.root.classList.add("price-list");
    const on = toggle(ui.panel, "Show it in the money of one year", S.show, v => { S.show = v; store(); draw(); }), bar = slider(ui.panel, "Money of", { min: FIRST, max: LAST, step: 1, value: S.in, digits: 0, slim: true }, v => { S.in = v; turned = S.show; store(); draw(); }), box = el("p", "quiet price-note", ui.panel);
    ui.table.classList.add("price-found"); let table = null;
    const steps = tasks(ui.steps, [
        { text: `Look at the price of the NES set. Then show it in the money of ${LAST}.`, done: () => S.show && S.line === "nes" },
        { text: "Read the three numbers on top. What did all prices do in these years?" },
        { text: "Change the year of the money. The dollars move. Do the percents?", hint: "Move the slider Money of.", done: () => turned },
        { text: `Take Atari\u2019s console. Which fell more, the printed price or the one in the money of ${LAST}?`, done: () => S.line === "atari" && S.show },
        { text: "Say in one sentence how a price can stand still and fall." },
    ], { keep: true });
    const store = () => keep({ set: S.line === "nes" ? null : S.line, show: S.show, money: S.in === LAST ? null : S.in });
    function draw() {
        const l = LINES[S.line], rows = l.ids.map(price), w = rows.map(p => worth(p.price, p.year, S.in)), [first, end] = [rows[0], rows.at(-1)]; f.rows = rows; f.w = w; looked.add(S.line);
        const long = end.year - first.year, x = { min: first.year - Math.max(0.6, long / 10), max: end.year + Math.max(0.6, long / 6), step: 1, labels: rows.map(p => [p.year, String(p.year)]) }, high = Math.max(...rows.map(p => p.price), ...w) * 1.22, line = p => p.map((v, i) => [rows[i].year, v]);
        f.chart.label = `${l.name}: ${rows.map((p, i) => `${tag(p.price)} in ${p.year}${S.show ? `, ${about(w[i])} in the money of ${S.in}` : ""}`).join(". ")}`;
        f.show([...(S.show ? [{ kind: "line", points: line(w), color: "ember", wide: 4 }, { kind: "dots", points: line(w), color: "ember", r: 7 }] : []), { kind: "line", points: line(rows.map(p => p.price)), color: "cold", wide: 3, dash: S.show ? [8, 7] : null }, { kind: "dots", points: line(rows.map(p => p.price)), color: "cold", r: 7 }], x, high);
        while (tags.length < 2 * rows.length) tags.push(paper(f.over, "small")); tags.forEach((t, i) => { const k = i >> 1, r = rows[k], it = r && (i % 2 ? S.show && about(w[k]) : tag(r.price)); t.root.hidden = !it; if (it) { t.set(it); t.root.classList.toggle("old", !(i % 2)); t.root.classList.toggle("now", !!(i % 2)); } });
        const dp = change(first.price, end.price), dw = change(w[0], w.at(-1)), di = change(INDEX[first.year], INDEX[end.year]); a.set(percent(dp)); rename(b, `Money of ${S.in}`); b.set(S.show ? percent(dw) : "?"); c.set(S.show ? percent(di) : "?"); bar.root.hidden = !S.show; box.textContent = l.box;
        const moves = Math.abs(dp) < 0.5 ? "stood still" : `${dp < 0 ? "fell" : "rose"} by ${Math.round(Math.abs(dp))}%`, inMoney = `In the money of ${S.in} it ${dw < 0 ? "fell" : "rose"} by ${Math.round(Math.abs(dw))}%`;
        if (!S.show) ui.tell(`${l.name}, ${first.year} to ${end.year}: what did the price do?`, "These are the prices as the catalogs printed them."); else ui.tell(`The printed price ${moves}. ${inMoney}.`, `All prices together ${di < 0 ? "fell" : "rose"} by ${Math.round(di)}% from ${first.year} to ${end.year}.`);
        ui.table.replaceChildren(); table = new Readings(ui.table, { title: l.name, file: "years", removable: false, tools: ["copy", "save"], columns: [{ key: "y", name: "Year", csv: "year", digits: 0 }, { key: "p", name: "Price", csv: "price" }, ...(S.show ? [{ key: "w", name: `In ${S.in}`, csv: `money of ${S.in}` }] : [])] }); table.set(rows.map((p, i) => ({ y: p.year, p: tag(p.price), w: about(w[i]) }))); steps();
    }
    /* Each number stands where it covers the least: over its dot, under it, or beside it. The higher one of a year would rather
       stand over. They look for their places three times, so that an early one can make room for a late one. */
    function place() {
        const r = f.chart.frame, at = f.rows.map((p, i) => [[f.X(p.year), f.Y(p.price)], [f.X(p.year), f.Y(f.w[i])]]), kinds = S.show ? [1, 0] : [0], boxes = [];       // what must stay free, with how much it counts
        for (const k of kinds) at.forEach((q, i) => {
            const [x, y] = q[k]; boxes.push([x - 9, y - 9, x + 9, y + 9, 5]); if (!i) return;
            const [a, b] = at[i - 1][k], n = Math.ceil(Math.hypot(x - a, y - b) / 9); for (let m = 1; m < n; m++) { const u = a + (x - a) * m / n, v = b + (y - b) * m / n; boxes.push([u - 3, v - 3, u + 3, v + 3, 1]); }
        });
        const cover = (a, b) => Math.max(0, Math.min(a[2], b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[3], b[3]) - Math.max(a[1], b[1])), all = [];
        f.rows.forEach((p, i) => kinds.forEach(k => { const e = tags[2 * i + k].root, [x, y] = at[i][k], w = e.offsetWidth, h = e.offsetHeight, over = !S.show || (k ? f.w[i] >= p.price : p.price > f.w[i]); all.push({ e, w, h, ways: [[x - w / 2, y - h - 13, over ? 0 : 40], [x - w / 2, y + 13, over ? 40 : 0], [x + 8, y - h - 11, 70], [x - 8 - w, y - h - 11, 70], [x + 8, y + 11, 70], [x - 8 - w, y + 11, 70], [x + 14, y - h / 2, 90], [x - 14 - w, y - h / 2, 90]].map(([a, b, like]) => [clamp(a, 0, r.l + r.w + 12 - w), b, like]) }); }));
        for (let pass = 0; pass < 3; pass++) for (const t of all) {
            const cost = ([a, b, like]) => { const box = [a, b, a + t.w, b + t.h]; return like + boxes.reduce((s, q) => s + q[4] * cover(box, q), 0) + all.reduce((s, o) => s + (o === t || !o.box ? 0 : 3 * cover(box, o.box)), 0) + 3 * (t.w * t.h - cover(box, [r.l - 12, 0, r.l + r.w + 16, r.t + r.h - 2])); };
            const [a, b] = t.ways.reduce((p, q) => cost(q) < cost(p) ? q : p); t.box = [a - 3, b - 2, a + t.w + 3, b + t.h + 2]; t.e.style.left = a + "px"; t.e.style.top = b + "px";
        }
    }
    hear("press", k => { const d = { left: -1, right: 1, lb: -10, rb: 10 }[k]; if (d && S.show) { S.in = clamp(S.in + d, FIRST, LAST); bar.set(S.in); turned = true; store(); draw(); } if (k === "a") { S.show = !S.show; on.set(S.show); store(); draw(); } });
    draw();
}

/* ---- Boxes: what lay in them ---- */

const boxed = Object.fromEntries(Object.keys(BOXES).map(k => [k, { found: new Set(), put: new Set() }]));
/* How each controller lies: which picture of the museum shows it, and its turn in the first and in the second box in degrees. From above a joystick would hide its stick. */
const LIES = { pad: ["front", -8, 6], pad2: ["front", 9, -10], stick: ["side", -6, 3], stick2: ["side", 5, -7], paddles: ["side", 3, -4] };

function boxes() {
    const ui = build("boxes"), a = stat(ui.stats, "As sold"), b = stat(ui.stats, "Same things", { tone: "live" }), c = stat(ui.stats, `Money of ${LAST}`, { tone: "cold" }); let tapped = null, seen = new Set(), both = [];
    const pair = el("div", "price-pair", stage), which = choice(ui.panel, "Which boxes", Object.entries(BOXES).map(([k, q]) => [k, `${q.name}, ${price(q.a).year} and ${price(q.b).year}`]), S.box, v => { S.box = v; tapped = null; store(); draw(); }); which.root.classList.add("price-list");
    toggle(ui.panel, `In the money of ${LAST}`, S.even, on => { S.even = on; store(); draw(); }); const note = el("p", "quiet price-note", ui.panel); const back = button(ui.panel, "Take it out again", () => { boxed[S.box].put.clear(); tapped = null; draw(); }, "small");
    ui.table.classList.add("price-found"); const table = new Readings(ui.table, { title: "Ways to compare", file: "boxes", removable: false, tools: ["copy"], columns: [{ key: "what", name: "", csv: "what" }, { key: "a", name: "First", csv: "first" }, { key: "b", name: "Second", csv: "second" }, { key: "c", name: "Change", csv: "change" }] });
    const store = () => keep({ box: S.box === "snes" ? null : S.box, even: S.even }), full = k => lacks(BOXES[k]).every(t => boxed[k].put.has(t.kind));
    const steps = tasks(ui.steps, [
        { text: "The Super NES: tap what the second box lacks.", hint: "Two things lay only in the first box.", done: () => lacks(BOXES.snes).every(t => boxed.snes.found.has(t.kind)) },
        { text: "Put both into the second box. What happens to the change?", done: () => boxed.snes.put.size === 2 },
        { text: "Do the same with Atari\u2019s console. Does the box explain its price too?", done: () => boxed.atari.put.size === 1 },
        { text: "What does the second box of the Genesis lack?", done: () => seen.has("genesis") },
        { text: `Switch on the money of ${LAST}. Which change is the fairest one, and why?`, done: () => S.even },
    ], { keep: true });

    /* One thing in a box: a picture from the museum, as large as its place allows when it is turned, or a drawing where there is no picture. */
    function put(root, t, fn, css = "") {
        const e = el(fn ? "button" : "div", "price-thing a-" + t.kind.replace(/\d$/, "") + " " + css, root); if (fn) { e.type = "button"; e.addEventListener("click", fn); }
        const pic = el("span", "price-pic", e), plain = () => pic.replaceChildren(drawing(t.kind)), [view, ...turns] = LIES[t.kind] || []; el("span", "", e, t.name); if (!view || !by(t.pic)?.pic?.[view]) { plain(); return e; }
        const img = picture(t.pic, { view, alt: "", sizes: "240px" }), turn = turns[both.indexOf(root)], a = Math.abs(turn) * Math.PI / 180, k = tall(t.pic, view), set = (n, v) => img.style.setProperty(n, v);
        set("--turn", turn + "deg"); set("--across", (Math.cos(a) + k * Math.sin(a)).toFixed(3)); set("--down", (Math.sin(a) + k * Math.cos(a)).toFixed(3)); img.addEventListener("error", plain); pic.append(img); return e;
    }
    function draw() {
        const q = BOXES[S.box], st = boxed[S.box], A = price(q.a), B = price(q.b), miss = lacks(q), sum = B.price + miss.reduce((s, t) => s + (st.put.has(t.kind) ? t.add.price : 0), 0), show = (v, y) => S.even ? about(worth(v, y)) : tag(+v.toFixed(2)); seen.add(S.box); const old = document.activeElement?.dataset?.kind; pair.replaceChildren();
        both = [[A, q.first, A.price], [B, q.second, sum]].map(([p, things, total], i) => { const s = el("section", "price-side", pair); s.setAttribute("aria-label", `The box of ${p.year}`); const box = el("div", "price-carton", s), t = paper(s, i ? "now" : "old"); t.set(show(total, p.year), S.even ? `${p.year}, money of ${LAST}` : p.year); box.style.gridTemplateRows = `minmax(0, 1.25fr) repeat(${Math.ceil((Math.max(q.first.length, q.second.length) - 1) / 2)}, minmax(0, 1fr))`; return box; });
        for (const t of q.first) { const m = miss.includes(t), e = put(both[0], t, () => { if (m) st.found.add(t.kind); tapped = t; draw(); }, m && st.found.has(t.kind) ? "found" : ""); e.dataset.kind = "a-" + t.kind; if (m && st.found.has(t.kind)) e.setAttribute("aria-label", `${t.name}, only in the first box`); }
        for (const t of q.first) {
            const here = q.second.find(s => s.kind === t.kind); if (here) { put(both[1], here); continue; }
            if (st.put.has(t.kind)) { const e = put(both[1], t.add.other ? { ...t, pic: null } : t, null, "added"); el("em", "", e, tag(t.add.price)); }
            else if (st.found.has(t.kind)) { const e = el("button", "price-thing empty a-" + t.kind.replace(/\d$/, ""), both[1]); e.type = "button"; e.dataset.kind = "b-" + t.kind; el("b", "", e, `Put it in: ${tag(t.add.price)}`); e.setAttribute("aria-label", `Put in: ${t.add.what}, ${tag(t.add.price)}`); e.addEventListener("click", () => { st.put.add(t.kind); tapped = null; draw(); }); }
            else el("div", "price-thing blank a-" + t.kind.replace(/\d$/, ""), both[1]);
        }
        for (const t of q.second.filter(t => !q.first.some(s => s.kind === t.kind))) put(both[1], t);
        const said = change(A.price, B.price), now = change(A.price, sum), fair = change(worth(A.price, A.year), worth(sum, B.year)), use = S.even ? fair : now; a.set(percent(said)); b.set(full(S.box) ? percent(now) : "?"); c.set(S.even ? percent(fair) : "?");
        const rows = [{ what: "As sold", a: tag(A.price), b: tag(B.price), c: percent(said) }]; if (miss.length && full(S.box)) rows.push({ what: "Same things", a: tag(A.price), b: tag(+sum.toFixed(2)), c: percent(now) }); if (S.even) rows.push({ what: `In ${LAST}`, a: about(worth(A.price, A.year)), b: about(worth(sum, B.year)), c: percent(fair) }); table.set(rows);
        const adds = miss.filter(t => st.put.has(t.kind)); note.textContent = adds.length ? adds.map(t => `${t.add.what}: ${tag(t.add.price)}, from ${t.add.from}.`).join(" ") : `${A.store} ${A.year}, page ${A.page}, and ${B.store} ${B.year}, page ${B.page}.`; back.hidden = !st.put.size;
        const left = miss.filter(t => !st.found.has(t.kind)).length, plus = adds.map(t => " + " + fmt(t.add.price, 2)).join("");
        if (!miss.length) ui.tell("The second box lacks nothing. It even holds one thing more, a T-shirt.", `So the two prices can be compared as they are: ${percent(use)}.`);
        else if (full(S.box)) ui.tell(`With the same things in both boxes the change is ${percent(use)}${S.even ? "" : `, not ${percent(said)}`}.`, S.even ? `In the money of ${LAST} that is ${show(sum, B.year)} against ${show(A.price, A.year)}.` : `${fmt(B.price, 2)}${plus} = ${fmt(sum, 2)}`);
        else if (tapped && !miss.includes(tapped)) ui.tell(`${tapped.name}: that lies in both boxes.`, "Look for a thing that only the first box has."); else if (left) ui.tell(tapped ? `Yes, the second box has ${tapped.kind === "game" ? "no game" : tapped.kind === "pad2" ? "one pad only" : "no paddles"}. What else?` : "What lay in the first box and not in the second one?", tapped ? "" : "Tap it in the first box.");
        else ui.tell("That is all it lacks. Now put it in.", "Tap the empty place in the second box.");
        if (old) (pair.querySelector(`[data-kind="${old}"]`) || pair.querySelector('[data-kind^="b-"]') || pair.querySelector("button"))?.focus({ preventScroll: true }); steps();
    }
    hear("press", k => { const all = [...pair.querySelectorAll("button")], at = all.indexOf(document.activeElement), d = { left: -1, up: -1, right: 1, down: 1 }[k]; if (d) all[(at + d + all.length) % all.length]?.focus(); if (k === "a" && at >= 0) all[at].click(); });
    draw();
}

const DO = { percent: percents, worth: worths, years: catalogs, boxes };
function go(what) { keep({ do: what === "worth" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[DO[setup.do] ? setup.do : "worth"]();
globalThis.lab = { controls, S, worth, change, INDEX, price, say };       // so that a test, or a curious student, can look at it from the console
