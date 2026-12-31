/* The drift lab. Let go of the stick, and it does not read zero. Three things to do about it: collect 200 readings and see
   a cloud, choose a dead zone that holds it, and compare three repairs. A small block on a floor shows what a game would
   do with each reading. The readings of a practice controller come from model.js, so every class measures the same. */

import { Controls } from "../lib/input.js";
import { practiceSet } from "../lib/practice.js";
import { Pad } from "../lib/pad.js";
import { Plane } from "../lib/plane.js";
import { Chart } from "../lib/chart.js";
import { Readings } from "../lib/readings.js";
import { colors, calm, sharpCanvas } from "../lib/look.js";
import { $, el, setup, keep, stat, choice, toggle, slider, button, tasks, top, say, fmt } from "../lib/ui.js";
import { Floor } from "./floor.js";
import { COUNT, GAP, GROUP, restAt, readings, measure, along, stack, out, enough, repair, through, far } from "./model.js";

const controls = new Controls({ practice: practiceSet() });
top(controls);
if (!setup.from && controls.source.kind === "screen") controls.choose("practice:C", false);        // the drawn stick is perfect, and there is nothing to find on it

const hand = $("#hand"), notes = $("#notes"), stage = $("#stage"), how = setup.spread === "sd" ? "sd" : "mad", three = v => fmt(v, 3);
const word = el("div", "word", stage), scene = el("div", "scene", stage);
const plane = new Plane(el("div", "", scene), { label: "The middle of the stick's plane, magnified" });
const chart = new Chart(el("div", "off", scene), { x: { min: -0.07, max: 0.07, step: 0.01, digits: 2, name: "x" }, y: { min: 0, max: 100, step: 100, hide: true }, label: "Dot plot" });
const over = el("div", "over", scene), lens = el("div", "lens off", scene), loupe = new Plane(el("div", "", lens), { arrows: false, names: ["", ""], label: "The dead zone as a circle around the readings" });
const floor = new Floor(el("div", "", scene), { room: (w, h) => floor.root.classList.contains("big") ? w > 520 ? [w * 0.17, h * 0.1, w * 0.83, h * 0.9] : [0, h * 0.2, w, h * 0.8] : [w * 0.13, h * 0.1, w * 0.74, h * 0.82] });
const padBox = el("div"), pad = new Pad(padBox, controls, { sticks: ["l"], buttons: ["a"], look: setup.pad || "xbox", spring: true });

let doing = "collect", leave = [], tick = null, let_go = null, before = 0;
const hear = (what, fn) => leave.push(controls.on(what, fn)), tell = (text, kind = "", more = null, quiet = false) => { word.className = "word " + kind; word.replaceChildren(); el("span", "", word, text); more?.(word); if (!quiet) say(text); };

/* One picture after the other. Each activity reads the state here, so reading faster never means drawing more often. */
requestAnimationFrame(function turn(now) { requestAnimationFrame(turn); const dt = Math.min(0.05, (now - before) / 1000); before = now; glide(dt); tick?.(controls.state, dt, now); });

/* ---- how far the picture reaches. z is half of its shorter side, and it glides there, as somebody turns a microscope ---- */

const zoom = { now: 1, to: 1, moved: true }, inner = p => { const b = p.root.getBoundingClientRect(); return [Math.max(1, b.width - 44), Math.max(1, b.height - 44)]; };
function reach(p, z) {
    const [w, h] = inner(p), k = z / Math.min(w, h);
    Object.assign(p, { x: [-k * w, k * w], y: [-k * h, k * h], step: z < 0.16 ? 0.05 : z < 0.4 ? 0.1 : 0.5, minor: z < 0.26 ? 0.01 : z < 0.4 ? 0.05 : 0.1, digits: z < 0.4 ? 2 : 1 }); p.redraw();
}
function glide(dt) {
    zoom.moved = zoom.now !== zoom.to; if (!zoom.moved) return;
    zoom.now = calm() || Math.abs(Math.log(zoom.now / zoom.to)) < 0.004 ? zoom.to : zoom.now * (zoom.to / zoom.now) ** Math.min(1, dt * 4.5); reach(plane, zoom.now);
}
/* The closest view that holds all of these points and (0, 0). */
function fit(points) {
    const [w, h] = inner(plane), m = Math.min(w, h); let x = 0, y = 0; for (const p of points) { x = Math.max(x, Math.abs(p[0])); y = Math.max(y, Math.abs(p[1])); }
    return [0.05, 0.06, 0.08, 0.1, 0.12, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.7].find(z => z * w / m > x * 1.1 && z * h / m > y * 1.12) || 1;
}
new ResizeObserver(() => { zoom.moved = true; reach(plane, zoom.now); fitted = null; if (doing === "collect" && mode !== "cloud") land(); }).observe(scene);
let fitted = null;

/* ---- where a stick rests. A practice controller starts at home. In Collect it rests at its next place after each push that follows
   a cloud. Choose holds it at home and Compare counts for itself (pin), so a class gets the same numbers there whatever it did before ---- */

const spots = {}, offs = {}, spot = id => spots[id] ||= { place: 1, turn: 0 };
let pushed = false, pin = 0;
function rest() { const m = controls.source.model; if (m) { const n = pin || spot(controls.source.id).place; m.off = offs[m.id + n] ||= restAt(m.id, n); } }
controls.on("state", s => {
    const m = controls.source.model, d = m ? far([controls.screen.lx, controls.screen.ly]) : far([s.lx, s.ly]);
    if (d > 0.6) { pushed = true; return; } if (d > 0.35) return;
    if (pushed) { pushed = false; const q = spot(controls.source.id); if (q.turn && !pin) { q.place++; q.turn = 0; } let_go?.(); }
    rest();
});
controls.on("source", rest);

/* Once around the rim and let go, for whoever doesn't drag. */
function swing() {
    if (swing.on) return; swing.on = true; const from = performance.now(), long = calm() ? 250 : 900;
    const step = now => { const t = Math.max(0, (now - from) / long), a = t * 2 * Math.PI, r = Math.min(1, t * 6); controls.play(t < 1 ? { lx: r * Math.cos(a), ly: r * Math.sin(a) } : { lx: 0, ly: 0 }); if (t < 1) requestAnimationFrame(step); else swing.on = false; };
    requestAnimationFrame(step);
}
function swinger(root) { const b = button(root, "Push and let go", swing), show = () => { b.hidden = controls.source.kind === "real"; }; show(); hear("source", show); return b; }

/* ---- 200 readings, one every 10 milliseconds ---- */

const clouds = []; let busy = null;
/* A cloud carries a short name and a number. Two controllers side by side, such as a real one and PadForge's virtual one, must not share a name. */
const SHORT = [[/edge/i, "Edge"], [/dualsense/i, "DualSense"], [/dualshock|playstation|^wireless controller/i, "DualShock"], [/xbox|xinput/i, "Xbox"], [/switch|pro controller|joy-con/i, "Switch"], [/steam/i, "Steam"]];
const nameOf = s => s.model ? s.model.id : s.kind === "real" ? SHORT.find(([q]) => q.test(s.name))?.[1] || "Real" : s.kind === "code" ? "Code" : "Screen";
function gather(done, lost) {
    busy?.stop(); const s = controls.source, m = s.model, q = spot(s.id), plan = m && readings(m.id, q.place, q.turn + 1), got = [], from = performance.now(), first = [controls.state.lx, controls.state.ly];
    const stop = () => { off(); if (busy === mine) busy = null; }, off = controls.every(4, v => {
        const now = [v.lx, v.ly]; if (controls.source.id !== s.id) { stop(); return lost?.(true); }
        if (plan ? far([controls.screen.lx, controls.screen.ly]) > 0.05 : Math.hypot(now[0] - first[0], now[1] - first[1]) > 0.25 || far(first) > 0.6) { stop(); return lost?.(); }
        const n = Math.min(COUNT, Math.floor((performance.now() - from) / GAP) + 1); while (got.length < n) got.push(plan ? plan[got.length] : now);
        if (got.length === COUNT) { stop(); q.turn++; done({ source: s.id, name: nameOf(s), place: q.place, points: got, ...measure(got, how) }); }
    });
    const mine = busy = { got, stop }; leave.push(stop);
}
const none = c => c.far === 0, noneText = () => controls.source.kind === "screen" ? "All 200 readings are exactly 0. This stick is only drawn, so it is perfect." : "All 200 readings are exactly 0. Push the stick once around its rim, let go and collect again. If they stay 0, this computer cuts small values away.";
const offer = w => button(w, "Use practice controller C", () => controls.choose("practice:C"), "small");
/* The cloud the other two activities work with: the first one of a practice controller, the last one of a real controller. */
const current = (place = 1) => { const m = controls.source.model; if (!m) return clouds.findLast(c => c.source === controls.source.id) || null; const p = readings(m.id, place); return { source: controls.source.id, name: m.id, place, points: p, ...measure(p, how) }; };

/* ---- what a cloud looks like. Computed things are cold blue: a line from (0, 0) to the middle, a ring as wide as the spread ---- */

const dots = (points, color, r, alpha) => ({ kind: "dots", points, color, r, alpha });
function sums(c, words = true, name = "") {
    const k = Math.min(...inner(plane)) / 2 / zoom.now, q = 8 / k, at = [c.x, c.y], s = [], a = c.x / (c.offset || 1), b = c.y / (c.offset || 1), side = a >= 0 ? -1 : 1, lean = side * Math.abs(b);
    if (c.offset * k > 5) s.push({ kind: "segment", from: [0, 0], to: at, color: "cold", wide: 3.5 });
    if (c.spread * k > 5) s.push({ kind: "circle", r: c.spread, at, color: "cold", wide: 3 });
    s.push({ kind: "segment", from: [c.x - q, c.y], to: [c.x + q, c.y], color: "cold", wide: 3.5 }, { kind: "segment", from: [c.x, c.y - q], to: [c.x, c.y + q], color: "cold", wide: 3.5 });
    if (words && c.offset * k > 5) s.push({ kind: "label", at: [c.x / 2, c.y / 2], dx: lean * 13 + side * 4, dy: -13 * Math.abs(a) * Math.sign(c.y || 1), align: side < 0 ? "right" : "left", size: 16, color: "cold", text: `offset ${three(c.offset)}` });
    if (words && c.spread * k > 5) { const ys = c.points.map(p => p[1]), low = Math.min(...ys), under = 17 - low * k, over = under > -10 && under < 42, up = 14 + Math.max(...ys) * k, both = !!name && (over || (up < 10 && up > -32)); s.push({ kind: "label", at: [c.x, over ? Math.max(...ys) : low], dy: over ? -14 : 17, size: 16, color: "cold", text: `${both ? name + ", " : ""}spread ${three(c.spread)}` }); sums.named = both; } else sums.named = false;
    return s;
}

/* ---- the parts around the stage ---- */

const steps_ = (root, list) => { const one = tasks(root, list); return () => list.forEach(one); };

const LIST = [["collect", "Collect"], ["choose", "Choose"], ["compare", "Compare"]];
function build() {
    for (const f of leave) f(); leave = []; tick = let_go = null; pin = doing === "collect" ? 0 : 1; rest(); hand.replaceChildren(); notes.replaceChildren(); hand.dataset.do = notes.dataset.do = doing;
    choice(el("div", "", hand), "What to do", LIST, doing, go).root.querySelector("legend").className = "vh"; hand.append(padBox); pad.point(null);
    const big = doing === "choose"; plane.root.classList.toggle("off", big); lens.classList.toggle("off", !big); chart.root.classList.add("off"); floor.root.classList.toggle("big", big); floor.root.classList.remove("off"); floor.marks = []; floor.onFall = floor.onMark = null; floor.home(); fly = null; mode = "cloud"; fitted = null;
    return { stats: el("div", "stats", hand), panel: el("div", "panel", hand), steps: el("div", "", notes), table: el("div", "tight", notes) };
}
const plain = (root, name, options, value, fn) => { const c = choice(root, name, options, value, fn); c.root.querySelector("legend").className = "vh"; return c; };
const madeUp = root => { const p = el("p", "quiet", root), show = () => { p.textContent = controls.source.model ? `Practice controller ${controls.source.model.id} is made up. Every class gets the same readings from it.` : "Lay the controller down and don't touch it while the lab reads."; }; show(); hear("source", show); return p; };

/* ---- Collect: the cloud, and the cloud as a dot plot ---- */

let mode = "cloud", fly = null;
const spread2 = 0.92, paint = sharpCanvas(over, g => {
    if (!fly) return; const c = colors(), t = fly.t; for (const f of fly.sets) { g.fillStyle = f.last ? c.ember : c.axis; g.globalAlpha = f.last ? 0.75 : 0.5; f.from.forEach((p, i) => { const e = Math.max(0, Math.min(1, t * 1.35 - 0.35 * f.late[i])), k = e < 0.5 ? 4 * e ** 3 : 1 - (2 - 2 * e) ** 3 / 2; g.beginPath(); g.arc(p[0] + (f.to[i][0] - p[0]) * k, p[1] + (f.to[i][1] - p[1]) * k, f.r[0] + (f.r[1] - f.r[0]) * k, 0, 7); g.fill(); }); }
});
const GROUND = { cloud: null, x: 0, y: 1 };

/* Where every dot stands on the dot plot. Each cloud has a line of its own, the first one on top. */
function plot(axis) {
    const f = chart.frame; if (!f) return null; const z = zoom.to, [w, h] = inner(plane), half = z * Math.max(1, axis ? 1 : w / h), px = f.w / (2 * half);
    chart.axis({ min: -half, max: half, name: axis ? "y" : "x", step: [0.01, 0.02, 0.05, 0.1, 0.2, 0.5].find(s => s * px > 46) || 0.5 }, { max: f.h }); chart.x.digits = chart.x.step < 0.1 ? 2 : 1;
    const each = f.h / clouds.length, top_ = q => Math.max(...clouds.flatMap(c => stack(c.points.map(p => p[axis]), q).map(v => v[1]))), width = [0.05, 0.02, 0.01, 0.005, 0.002, 0.001, 0.0005].find(q => q * px < 26 && (each - 44) / top_(q) >= 0.65 * Math.min(q * px, 15) || q * px / 2 < 3.5) || 0.002;
    return clouds.map((c, i) => {
        const a = c.points.map(p => p[axis]), s = stack(a, width), high = Math.max(...s.map(q => q[1])), d = Math.min(width * px, 15), gap = Math.min(d, (each - 44) / high), base = each * (clouds.length - 1 - i);
        return { c, a, width, r: d / 2 * spread2, base, tall: high * gap, dots: s.map(([v, n]) => [v, base + (n - 1) * gap + d / 2]), ...along(a, how) };
    });
}
function land() {
    const axis = GROUND[mode], rows = plot(axis); if (!rows?.length) return; const l = [];
    rows.forEach((q, i) => {
        const last = i === rows.length - 1, high = q.base + q.tall + 12, edge = q.mean / chart.x.max, side = Math.abs(edge) < 0.5 ? "center" : edge > 0 ? "right" : "left";
        l.push({ kind: "band", from: q.mean - q.spread, to: q.mean + q.spread, y0: q.base, y1: high, color: "cold", alpha: 0.2 }, { kind: "line", points: [[0, q.base], [0, high + 14]], color: "text2", dash: [3, 6], wide: 2 }, { kind: "hline", y: q.base, color: "line", wide: 1.5 },
            { kind: "dots", points: q.dots, r: q.r, color: last ? "ember" : "line", alpha: last ? 0.9 : 0.65 }, { kind: "line", points: [[q.mean, q.base], [q.mean, high]], color: "cold", wide: 3.5 }, { kind: "label", at: [q.mean, high], dx: { center: 0, right: 40, left: -40 }[side], dy: -3, align: side, color: "cold", text: `center ${three(q.mean)}, spread ${three(q.spread)}` }, { kind: "label", at: [chart.x.min, q.base], dx: 8, dy: -8, align: "left", color: "text", text: q.c.name });
    });
    chart.layers = l; chart.label = `Dot plot of ${mode}. ` + rows.map(q => `${q.c.name}: center ${three(q.mean)}, spread ${three(q.spread)}, from ${three(q.low)} to ${three(q.high)}.`).join(" ");
    return rows;
}
const spotsOf = m => m === "cloud" ? clouds.map(c => c.points.map(p => plane.to(...p))) : plot(GROUND[m])?.map(q => q.dots.map(([v, y]) => { const f = chart.frame; return [f.l + (v - chart.x.min) / (chart.x.max - chart.x.min) * f.w, f.t + (1 - y / f.h) * f.h]; }));
function show(to, done) {
    const from = spotsOf(mode), then = spotsOf(to), r = m => m === "cloud" ? 3.4 : plot(GROUND[m])?.[0]?.r || 3, old = mode; mode = to; plane.root.classList.toggle("off", to !== "cloud"); chart.root.classList.toggle("off", to === "cloud"); floor.root.classList.toggle("off", to !== "cloud"); chart.layers = [];
    if (calm() || !from?.length || !then?.length || old === to) { fly = null; if (to !== "cloud") land(); done(); return; }
    const size = [r(old), r(to)]; fly = { t: 0, sets: from.map((p, i) => ({ from: p, to: then[i], r: size, last: i === from.length - 1, late: p.map((_, j) => (j * 7919 % COUNT) / COUNT) })), done: () => { if (to !== "cloud") land(); done(); } };
}

function collect() {
    const ui = build(), steps = collect.steps ||= {}; let near = setup.zoom !== "1", fixed = +setup.zoom && near ? +setup.zoom : 0, dirty = true, out_ = 0, first = true, open = !clouds.length, trace = [], held = null, slow = 0;
    const so = stat(ui.stats, "Offset", { digits: 3, tone: "cold" }), ss = stat(ui.stats, "Spread", { digits: 3, tone: "cold" }), sf = stat(ui.stats, "Farthest", { digits: 3 }), names = t => [so, ss, sf].forEach((s, i) => { s.root.firstChild.textContent = t[i]; });
    const row = el("div", "row tight", ui.panel), go1 = button(row, `Collect ${COUNT} readings`, () => start(), "ember"); swinger(row);
    const kinds = plain(ui.panel, "The picture", [["cloud", "Cloud"], ["x", "Dot plot x"], ["y", "Dot plot y"]], "cloud", v => turn(v)), views = plain(ui.panel, "The view", [["near", "Close up"], ["far", "Whole stick"]], near ? "near" : "far", v => { near = v === "near"; fixed = 0; keep({ zoom: near ? null : 1 }); dirty = true; if (!near) steps.whole = true; if (mode !== "cloud") { kinds.set("cloud"); turn("cloud"); } });
    madeUp(ui.panel);
    const table = new Readings(ui.table, { title: "Clouds", names: i => clouds[i]?.name || "", removable: false, file: "clouds", max: 4, empty: "Each cloud of 200 readings gets a row here.", columns: [{ key: "x", name: "x", csv: "center x", digits: 3 }, { key: "y", name: "y", csv: "center y", digits: 3 }, { key: "offset", name: "offset", digits: 3 }, { key: "spread", name: "spread", digits: 3 }, { key: "far", name: "farthest", digits: 3 }] });
    const all = button(ui.table, "Save all readings", () => { const t = new Readings(el("div"), { file: "readings", max: 1000, columns: [{ key: "c", name: "cloud" }, { key: "n", name: "reading", digits: 0 }, { key: "x", name: "x", digits: 5 }, { key: "y", name: "y", digits: 5 }] }); t.rows = clouds.flatMap(c => c.points.map((p, i) => ({ c: c.name, n: i + 1, x: p[0], y: p[1] }))); t.save(); }, "small");
    const check = steps_(ui.steps, [
        { text: "Push the stick and let go. Where does the dot stop?", hint: "Drag the stick on the screen. With a real controller, just push.", done: () => steps.pushed },
        { text: `Collect ${COUNT} readings. Nobody touches the stick.`, hint: "The A button does it too.", done: () => clouds.length > 0 },
        { text: "Look at the dot plot of x. Is its center at zero?", done: () => steps.plot },
        { text: "Push it, let go and collect again. What changed? What stayed?", done: () => clouds.some((c, i) => i && c.source === clouds[i - 1].source && c.place !== clouds[i - 1].place) },
        { text: "Pick practice controller D at the top and collect. Which number says that its cloud is wider?", done: () => new Set(clouds.map(c => c.source)).size > 1 },
    ]);

    const ask = () => { const c = clouds.at(-1), p = clouds.at(-2); tell(!c ? "Nobody touches the stick. Does it read zero?" : p && p.source === c.source && p.place !== c.place ? "Same stick, after a push. Which number changed, and which one stayed?" : p && p.source !== c.source ? "Two sticks. Which one is farther off, and which cloud is wider?" : `${COUNT} readings make a cloud. Where is its middle, and how wide is it?`, "", null, !c); };
    function numbers() {
        const c = clouds.at(-1), q = mode !== "cloud" && c ? along(c.points.map(p => p[GROUND[mode]]), how) : null;
        names(q ? [`Center of ${mode}`, `Spread of ${mode}`, `Range of ${mode}`] : ["Offset", "Spread", "Farthest"]); so.set(q ? q.mean : c?.offset); ss.set(q ? q.spread : c?.spread); sf.set(q ? q.high - q.low : c?.far);
    }
    function turn(to) {
        if (!clouds.length) { kinds.set("cloud"); tell("Collect readings first. Then every reading becomes a dot."); return; }
        if (fly || busy) { kinds.set(mode); return; }
        keep({ show: to === "cloud" ? null : to }); show(to, () => { dirty = true; }); numbers(); if (to === "cloud") ask(); else {
            steps.plot = true; const c = clouds.at(-1), few = new Set(c.points.map(p => p[GROUND[to]])).size, w = plot(GROUND[to])?.[0].width;
            tell(few < 6 ? `This stick has only ${few} different value${few > 1 ? "s" : ""} here, like a ruler with few marks.` : `Each dot is one reading of ${to}. A column is ${fmt(w, w < 0.001 ? 4 : 3)} wide.`); check();
        }
    }
    function start() {
        if (busy || fly) return; if (mode !== "cloud") { kinds.set("cloud"); keep({ show: null }); show("cloud", () => { dirty = true; }); fly = null; }
        gather(c => {
            go1.disabled = false; if (none(c)) { dirty = true; tell(noneText(), "", offer); return; }
            c.kind = c.name; c.n = 1 + Math.max(0, ...clouds.filter(q => q.kind === c.kind).map(q => q.n)); c.name += " " + c.n; clouds.push(c); open = false; if (clouds.length > 4) clouds.shift(); fitted = null; dirty = true;
            table.set(clouds); ui.table.classList.toggle("drift-long", clouds.some(c => c.name.length > 8)); numbers(); ask(); say(`${COUNT} readings. Offset ${three(c.offset)}, spread ${three(c.spread)}, farthest ${three(c.far)}.`); check(); if (setup.show === "x" || setup.show === "y") { kinds.set(setup.show); turn(setup.show); }
        }, other => { go1.disabled = false; dirty = true; if (other) ask(); else tell("The stick moved. Let go and collect again.", "bad"); });
        if (busy) { go1.disabled = true; tell("Reading the stick. Nobody touches it.", "", w => { busy.show = el("b", "", w, ""); }); }
    }

    function draw(live) {
        const s = [], got = busy?.got, r = zoom.now < 0.3 ? 3.4 : 2.4; clouds.forEach((c, i) => { const last = i === clouds.length - 1 && !got && !open; s.push(dots(c.points, last ? "ember" : "line", r, last ? 0.75 : 0.5)); });
        if (open && !got) s.push(dots(trace, clouds.length ? "ember" : "text2", r, 0.45)); if (got) s.push(dots(got, "ember", r, 0.75)); const c = clouds.at(-1), many = clouds.length > 1;
        let named = false; if (c && !got && !open) { s.push(...sums(c, true, many ? c.name : "")); named = sums.named; } if (many || got || open) for (const q of got || open ? clouds : clouds.slice(0, -1)) s.push(...sums(q, false).slice(-2).map(e => ({ ...e, color: "text2" })));
        if (many || got || open) for (const q of clouds) if (q !== c || !named) {       // above the cloud, or below it where the numbers of the axis stand
            const ys = q.points.map(p => p[1]), k = Math.min(...inner(plane)) / 2 / zoom.now, up = 14 + Math.max(...ys) * k, low = up < 10 && up > -32; s.push({ kind: "label", at: [q.x, low ? Math.min(...ys) : Math.max(...ys)], dy: low ? 17 : -14, size: 16, color: "text", text: q.name });
        }
        plane.shapes = s; plane.point = live;
    }
    tick = (s, dt, now) => {
        const here = [s.lx, s.ly], d = far(here), out = d > 0.35; if (out) { out_ = now; if (first) { first = false; steps.touched = true; tell("Let go. Where does the dot come to rest?"); } }
        if (fly) { fly.t += dt / 1.1; if (fly.t >= 1) { const f = fly; fly = null; f.done(); } paint(); }
        floor.push(...here, dt); if (mode !== "cloud") return;
        const away = now - out_ < 260; if (away || busy) trace = []; else if (open && (!trace.length || trace.at(-1)[0] !== here[0])) { trace.push(here); if (trace.length > COUNT) trace.shift(); } fitted ??= fit([...clouds.flatMap(c => c.points), ...(controls.source.model ? readings(controls.source.model.id, spot(controls.source.id).place) : [[here[0] * 1.5, here[1] * 1.5]])]);
        zoom.to = now < soon ? 1 : away || !near ? 1 : fixed || fitted;
        if (!calm() || away || now - slow > 1000) { held = here; slow = now; } const live = busy ? busy.got.at(-1) : open || away ? held : null; if (busy?.show) busy.show.textContent = `${busy.got.length} of ${COUNT}`;
        if (dirty || zoom.moved || live || draw.was) { draw(live); dirty = false; draw.was = live; }
    };
    let_go = () => { steps.pushed = open = true; trace = []; fitted = null; dirty = true; if (!busy) { pad.point("a"); if (clouds.length) tell("Collect again. Is it the same place as before?"); else tell("Close to zero. Is it zero? Collect readings."); } check(); };
    table.onChange = rows => { if (!rows.length && clouds.length) { clouds.length = 0; open = true; trace = []; for (const k in spots) delete spots[k]; rest(); fitted = null; dirty = true; if (mode !== "cloud") { kinds.set("cloud"); show("cloud", () => {}); keep({ show: null }); } numbers(); ask(); } all.hidden = !clouds.length; };
    hear("press", k => { if (k === "a") start(); }); hear("source", () => { fitted = null; dirty = open = true; trace = []; });
    table.set(clouds); ui.table.classList.toggle("drift-long", clouds.some(c => c.name.length > 8)); numbers(); ask(); check(); pad.point("ls"); if (clouds.length) pad.point("a");
}
const soon = performance.now() + (calm() ? 0 : 700);              // the picture starts with the whole stick, where the dot seems to stand on zero

/* ---- Choose: how large must the dead zone be, and what does it cost? ---- */

const MARKS = [[0.42, 0.3], [-0.36, 0.5], [-0.58, -0.26], [0.06, -0.5], [0.58, -0.3]];
function choose() {
    const ui = build(), steps = choose.steps ||= {}; let zone = Math.max(0, Math.min(0.3, +setup.zone || 0)), cloud = null, from = null, over_ = false, still = 0, lensZ = 0.1, dirty = true, away = 0;
    const so = stat(ui.stats, "Get out", { digits: 0, unit: "of 200", tone: "live" }), sl = stat(ui.stats, "Travel lost", { digits: 0, unit: "%" }), st = stat(ui.stats, "Five marks", { digits: 1, unit: "s" });
    const bar = slider(ui.panel, "Dead zone", { min: 0, max: 0.3, step: 0.01, value: zone, digits: 2 }, v => set(v)), row = el("div", "row tight", ui.panel); row.style.marginTop = "6px"; button(row, "Start again", () => again());
    madeUp(ui.panel);
    const table = new Readings(ui.table, { title: "Runs", file: "runs", max: 12, removable: false, empty: "Five marks make a run.", columns: [{ key: "zone", name: "dead zone" }, { key: "out", name: "get out", digits: 0 }, { key: "s", name: "seconds", digits: 1 }] });
    const runs = choose.runs ||= []; table.set(runs); table.onChange = r => { if (!r.length) runs.length = 0; };
    const check = steps_(ui.steps, [
        { text: "Nobody touches the stick. Watch the block.", hint: "The game takes every small reading for a push.", done: () => steps.slid },
        { text: "Make the dead zone larger, until no reading gets out and the block stands still.", hint: "Move the slider, or pull the circle.", done: () => cloud && !out(cloud.points, zone) && still > 0.8 },
        { text: "Drive the block onto the marks, from 1 to 5. Stay on each one for a moment.", hint: "Use the stick, or pull on the floor.", done: () => runs.some(r => r.fresh) },
        { text: "Set the dead zone to 0.24 and do it again. What is harder now?", done: () => runs.some(r => r.fresh && r.zone >= 0.2) },
        { text: "Which size do you choose for this stick? Give your reason with two numbers." },
    ]);
    const count = () => cloud ? out(cloud.points, zone) : null;
    function line() {
        const n = count(); if (n === null) return; if (over_) return;
        if (from) tell(floor.next < 5 ? `Mark ${floor.next + 1} is next.` : "", "", null, true);
        else tell(n > 20 ? `${n} of ${COUNT} readings get out. The block slides away by itself.` : n ? `${n} of ${COUNT} readings get out. The block still creeps.` : "No reading gets out. The block stands still. Drive it onto the marks.", n ? "" : "good");
    }
    function again() { from = null; over_ = false; still = 0; st.set(null); floor.marks = MARKS; floor.home(); line(); }
    function set(v) { zone = Math.round(v * 100) / 100; bar.set(zone); keep({ zone: zone || null }); so.set(count()); sl.set(zone * 100); dirty = true; again(); check(); }
    function use(c) { cloud = c; dirty = true; if (none(c)) { so.set(0); tell(noneText(), "", offer); } else set(zone); }
    function begin() { const c = current(); from = null; over_ = false; if (c) use(c); else { cloud = null; so.set(null); floor.marks = MARKS; gather(use, other => other || tell("Let go of the stick, so that the lab can read it.", "bad", w => button(w, "Read again", begin, "small"))); tell("Let go. The lab reads the stick 200 times."); } }

    const pull = e => { const b = loupe.root.getBoundingClientRect(), f = loupe.frame; if (f) set(Math.min(0.3, Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2) / f.k)); };
    lens.onpointerdown = e => { e.preventDefault(); lens.setPointerCapture(lens.pull = e.pointerId); pull(e); }; lens.onpointermove = e => { if (lens.hasPointerCapture(e.pointerId)) pull(e); };
    floor.steer = (x, y) => controls.play({ lx: x, ly: y });
    floor.onFall = () => { if (!from) steps.slid = true; check(); };
    floor.onMark = n => { if (n < 5) line(); else { const s = (performance.now() - from) / 1000; over_ = true; st.set(s); runs.push({ zone, out: count(), s, fresh: true }); table.set(runs); tell(`All five in ${fmt(s, 1)} seconds with a dead zone of ${fmt(zone)}.`, "good"); } check(); };

    tick = (s, dt, now) => {
        const real = controls.source.kind === "real", here = [s.lx, s.ly], person = real ? far(here) > 0.25 : far([controls.screen.lx, controls.screen.ly]) > 0.01, [x, y] = through(...here, zone); if (person) away = now;
        floor.push(x, y, dt); still = x || y ? Math.max(0, still - dt * 4) : still + dt; if (!from && !steps.slid && Math.hypot(...floor.at) > 0.35 && !person) { steps.slid = true; check(); } if (still > 0.8) check();
        if (person && !from && !over_ && cloud && far([x, y])) { from = performance.now(); line(); } if (from && !over_) st.set((performance.now() - from) / 1000);
        const w = !cloud ? 0.1 : lens.pull !== undefined && lens.hasPointerCapture(lens.pull) ? Math.max(lensZ, zone * 1.08) : Math.max(0.1, zone * 1.25, cloud.far * 1.12); if (Math.abs(w - lensZ) > 0.0005) { lensZ = calm() ? w : lensZ + (w - lensZ) * Math.min(1, dt * 8); dirty = true; }
        const live = now - away < 200 || !calm() ? here : null; if (dirty || live || busy) {
            const p = cloud?.points || busy?.got || [], i = [], o = []; for (const q of p) (far(q) > zone ? o : i).push(q);
            reach(loupe, lensZ); loupe.step = lensZ > 0.16 ? 0.2 : 0.1; loupe.minor = loupe.step / 4; loupe.digits = 1; loupe.shapes = [...(zone ? [{ kind: "circle", r: zone, color: "cold", wide: 3, fill: 0.2 }] : []), dots(i, "line", 1.8, 0.8), dots(o, "ember", 2, 0.9), ...(live && far(live) < lensZ * 1.3 ? [dots([live], "text", 3.5, 1)] : [])]; dirty = false;
        }
    };
    hear("source", () => begin()); hear("press", k => { if (k === "a") again(); }); begin();
}
floor.onSteer = (x, y) => { if (doing === "choose") floor.steer?.(x, y); };

/* ---- Compare: three repairs for the same 200 readings ---- */

function compare() {
    const ui = build(), on = new Set((setup.fix || "").split("").filter(k => "oaz".includes(k))), steps = {}, rows = []; let zone = Math.max(0.01, Math.min(0.3, +setup.zone || 0.07)), cloud = null, center = null, now_ = [], morph = null, late = 0, dirty = true, pushes = 0;
    const so = stat(ui.stats, "Offset", { digits: 3, tone: "cold" }), ss = stat(ui.stats, "Spread", { digits: 3, tone: "cold" }), sf = stat(ui.stats, "Farthest", { digits: 3 });
    const part = (k, name, text) => { const b = el("div", "fix", ui.panel), t = toggle(b, name, on.has(k), v => { v ? on.add(k) : on.delete(k); if (k === "o") center = v ? [cloud.x, cloud.y] : null; keep({ fix: [...on].join("") }); apply(); }); el("p", "quiet", b, text); return t; };
    const t1 = part("o", "Take the offset away", "Subtracts the center from each reading."), t2 = part("a", "Average ten readings", `Ten readings become one after ${fmt(GROUP * GAP / 1000, 1)} s.`), t3 = part("z", "Dead zone", "Each reading in the circle counts as 0.");
    const bar = slider(t3.root.parentNode, "Radius", { min: 0.01, max: 0.3, step: 0.01, value: zone, digits: 2, slim: true }, v => { zone = v; keep({ zone: v }); on.add("z"); t3.set(true); keep({ fix: [...on].join("") }); apply(true); }); bar.root.querySelector("label").className = "vh"; t3.root.after(bar.root);
    swinger(el("div", "row tight", ui.panel));
    const table = new Readings(ui.table, { title: "After the repair", file: "repairs", max: 10, removable: false, empty: "Switch a repair on.", columns: [{ key: "name", name: "" , csv: "repair" }, { key: "offset", name: "offset", digits: 3 }, { key: "spread", name: "spread", digits: 3 }, { key: "far", name: "farthest", digits: 3 }] });
    const check = steps_(ui.steps, [
        { text: "Take the offset away. Which number changed?", done: () => on.has("o") && on.size === 1 },
        { text: "Switch it off and average ten readings. Which number changed now?", done: () => on.has("a") && on.size === 1 },
        { text: "Switch on both. How small can the dead zone be now?", hint: "Move its slider. The block has to stand still.", done: () => on.size === 3 && !out(repair(cloud.points, { average: true, center }), zone) },
        { text: "Leave them on. Push and let go. Does the old offset still fit?", done: () => steps.pushed },
        { text: "One repair is for drift, one is for noise. Which is which?" },
    ]);
    table.onChange = r => { if (!r.length) rows.length = 0; };
    const fix = () => ({ average: on.has("a"), center: on.has("o") ? center : null, zone: on.has("z") ? zone : 0 });
    const title = () => ([on.has("o") && "Offset away", on.has("a") && "Average of ten", on.has("z") && `Dead zone ${fmt(zone)}`].filter(Boolean).join(", ") || "No repair") + (pushes ? ", after a push" : "");
    function apply(slide = false) {
        if (!cloud) return; const to = repair(cloud.points, fix()), m = measure(to, how), n = to.filter(p => far(p) > 0).length, only = on.size === 1 ? [...on][0] : on.size ? "more" : "";
        if (!slide) floor.home(); morph = calm() || slide || !now_.length ? null : { from: now_, to, t: 0 }; if (!morph) now_ = to; cloud.after = { ...m, points: to }; so.set(m.offset); ss.set(m.spread); sf.set(m.far); dirty = true;
        tell(pushes && on.has("o") ? "The stick rests at another place now. Does the old offset still fit?" : on.has("z") ? (n ? `${n} of ${COUNT} readings still get out.` : "Every reading counts as zero. So does every push that stays in the circle.") : { "": "The readings as they come. The block leans, shivers and slides.", o: "Every reading moved by the same amount. Which number changed?", a: "Every ten readings became one. Which number changed?", more: "Two repairs at once. How small can a dead zone be now?" }[only]);
        clearTimeout(late); late = setTimeout(() => { const name = title(); if (!rows.some(r => r.name === name)) { rows.push({ name, offset: m.offset, spread: m.spread, far: m.far }); if (rows.length > 10) rows.shift(); table.set(rows); } }, 650); check();
    }
    leave.push(() => clearTimeout(late));
    function use(c) { cloud = { ...c }; if (none(c)) { tell(noneText(), "", offer); so.set(0); ss.set(0); sf.set(0); return; } if (on.has("o") && !center) center = [c.x, c.y]; zoom.to = setup.zoom ? +setup.zoom : fit(c.points); floor.home(); apply(); }
    function begin() { center = null; pushes = 0; now_ = []; rows.length = 0; table.set([]); pin = 1; rest(); const c = current(); if (c) use(c); else { cloud = null; plane.shapes = []; plane.point = null; gather(use, other => other || tell("Let go of the stick, so that the lab can read it.", "bad", w => button(w, "Read again", begin, "small"))); tell("Let go. The lab reads the stick 200 times."); } }
    let_go = () => {
        const s = controls.source; if (!cloud || none(cloud)) return; const next = c => { pushes++; now_ = []; if (on.has("o")) steps.pushed = true; use(c); check(); };
        if (s.model) next(current(++pin)); else gather(next);
    };
    tick = (s, dt, now) => {
        if (morph) { morph.t = Math.min(1, morph.t + dt / 0.9); const e = morph.t, k = e < 0.5 ? 4 * e ** 3 : 1 - (2 - 2 * e) ** 3 / 2; now_ = morph.from.map((p, i) => [p[0] + (morph.to[i][0] - p[0]) * k, p[1] + (morph.to[i][1] - p[1]) * k]); if (e === 1) { now_ = morph.to; morph = null; } dirty = true; }
        const away = far([s.lx, s.ly]) > 0.35; if (cloud?.after && !away) floor.push(...cloud.after.points[Math.floor(now / GAP) % COUNT], dt); else floor.push(s.lx, s.ly, dt);
        if (!cloud?.after || !(dirty || zoom.moved)) return; dirty = false; const c = cloud.after, z = on.has("z");
        plane.point = null; plane.shapes = [...(z ? [{ kind: "circle", r: zone, color: "cold", wide: 3, fill: 0.16 }] : []), ...(on.size ? [dots(cloud.points, "line", 2.6, 0.4)] : []), dots(now_, "ember", on.has("a") ? 4.4 : 3.4, 0.75), ...(morph ? [] : sums({ ...c, points: now_ }))];
    };
    hear("source", () => begin()); begin(); zoom.now = zoom.to; reach(plane, zoom.now);
}

const DO = { collect, choose, compare };
function go(what) { doing = what; keep({ do: what === "collect" ? null : what }); DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
if (DO[setup.do]) doing = setup.do;
DO[doing]();
globalThis.lab = { controls, clouds, floor, zoom, enough };       // so that a test, or a curious student, can play it from the console
