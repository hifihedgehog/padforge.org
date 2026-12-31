/* The arcade lab. Two things to do: play one of three games for two people who help each other, and count every press of a panel.
   A switch may be a controller's, a key, a finger on the small panels of this page, or the computer's as a partner. */

import { Controls } from "../lib/input.js";
import { Readings } from "../lib/readings.js";
import { calm, colors, sharpCanvas } from "../lib/look.js";
import { say } from "../lib/say.js";
import { tone } from "../lib/sound.js";
import { $, el, setup, keep, choice, toggle, button, tasks, top } from "../lib/ui.js";
import * as M from "./model.js";

const controls = new Controls(), stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), NAME = { up: "Up", down: "Down", left: "Left", right: "Right", a: "A", start: "Start" }, WAYS = ["up", "down", "left", "right", "a"]; top();
const many = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`, KINDS = Object.fromEntries(M.GAMES), PANEL = [...WAYS, "start"].map(w => [0, w]).concat(WAYS.map(w => [1, w])), label = (p, w) => `${p + 1} ${NAME[w]}`;

/* ---- the switches: two controllers, the keys and the fingers, all at once ---- */

let swap = setup.swap === "1", alone = setup.with === "1", sound = setup.sound === "1", rules = setup.rules === "1", list = [], act = {}, leave = [];
const held = [{}, {}], tapped = [new Set(), new Set()];
const seek = () => { const r = controls.sources.filter(q => q.kind === "real").slice(0, 2); list = swap ? r.length > 1 ? [r[1], r[0]] : [null, r[0]] : r; act.who?.(); };
/* who: what holds the switch down. A press that ends before the next look still counts, because it stays in tapped. */
function hold(p, w, who, on) { const s = held[p][w] ||= new Set(); if (on) { s.add(who); tapped[p].add(w); } else s.delete(who); }
const loose = () => { for (const h of held) for (const w in h) h[w].clear(); };
/* The switches of player p that are closed right now. more: the controller's other buttons as well. */
function closed(p, more) {
    const r = list[p] && controls.read(list[p].id), o = {}, on = r && { up: r.b.up > 0.5 || r.ly > 0.5, down: r.b.down > 0.5 || r.ly < -0.5, left: r.b.left > 0.5 || r.lx < -0.5, right: r.b.right > 0.5 || r.lx > 0.5, a: r.b.a > 0.5, start: r.b.start > 0.5 };
    for (const w in NAME) if (on?.[w] || held[p][w]?.size || tapped[p].has(w)) o[w] = true;
    if (more && r) for (const [k, v] of Object.entries(r.b)) if (v > 0.5 && !(k in NAME)) more(k);
    return o;
}
const KEYS = { KeyW: [0, "up"], KeyS: [0, "down"], KeyA: [0, "left"], KeyD: [0, "right"], KeyF: [0, "a"], Space: [0, "start"], ArrowUp: [1, "up"], ArrowDown: [1, "down"], ArrowLeft: [1, "left"], ArrowRight: [1, "right"], Enter: [1, "a"], NumpadEnter: [1, "a"] };
addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; const t = e.target, q = KEYS[e.code]; if (t.closest?.("textarea, select, input:not([type=radio]):not([type=checkbox])")) return;
    // Letters play from everywhere. The other keys belong to a button, a choice or a table while it has the focus.
    if (!/^Key/.test(e.code) && t.closest?.("button, a, input, .readings-scroll")) return; if (e.code === "KeyN" && !e.repeat) return act.guests?.(); if (!q) return; e.preventDefault(); if (!e.repeat) hold(...q, e.code, true);
});
addEventListener("keyup", e => { const q = KEYS[e.code]; if (q) hold(...q, e.code, false); }); addEventListener("blur", loose);
document.addEventListener("visibilitychange", () => { if (document.hidden) loose(); else if (document.fullscreenElement === stage) awake(true); });

/* ---- the screen of the hall: full, and it stays on ---- */

let lock = null; async function awake(on) { try { if (!on) { await lock?.release(); lock = null; } else if (!lock || lock.released) lock = await navigator.wakeLock.request("screen"); } catch { lock = null; } }
const full = () => document.fullscreenElement === stage ? document.exitFullscreen() : stage.requestFullscreen?.().catch(() => {}); document.addEventListener("fullscreenchange", () => awake(document.fullscreenElement === stage));
const sing = (hz, ms, gain = 0.12, shape = "triangle") => { if (sound) tone(hz, ms, { gain, shape }); };

/* ---- the parts that both activities have ---- */

const sign = (root, p) => { const s = el("i", "arc-sign s" + (p + 1), root); s.setAttribute("aria-hidden", "true"); return s; };
let pointed = 0; hand.addEventListener("pointerup", () => { pointed = performance.now(); }, true);
/* After a click the keys belong to the wall again. Whoever came with the Tab key stays where they are. */
const back = () => { if (performance.now() - pointed < 400) requestAnimationFrame(() => act.wall?.focus({ preventScroll: true })); };
function build(what) {
    for (const f of leave) f(); leave = []; act = {}; loose(); for (const r of [stage, hand, notes]) r.replaceChildren(); notes.classList.toggle("arc-play", what === "play");
    const word = el("div", "word arc-word", stage), a = el("span", "", word), b = el("span", "arc-clock", word), s = { body: el("div", "body", stage), steps: el("div", "", notes), table: el("div", "", notes), check() {}, tell(l, r = "") { if (a.textContent !== l) a.textContent = l; if (b.textContent !== r) b.textContent = r; } };
    choice(el("div", "arc-tabs", hand), "What to do", [["play", "Play"], ["check", "Check the panel"]], what, v => { go(v); back(); }).root.querySelector("legend").className = "vh"; return s;
}
/* The two players: which controller or keys each one has, and a small panel for the mouse or a finger. */
function players() {
    const two = el("div", "arc-hands", hand), who = [], marks = [{}, {}];
    for (const p of [0, 1]) {
        const c = el("div", "panel arc-player", two), h = el("h2", "", c); sign(h, p); el("span", "", h, `Player ${p + 1}`); const x = el("div", "arc-cross", c); x.setAttribute("role", "group"); x.setAttribute("aria-label", `Switches of player ${p + 1}`);
        for (const w of WAYS) {
            const b = marks[p][w] = el("button", "arc-key " + w, x, w === "a" ? "A" : ""); b.type = "button"; b.tabIndex = -1; b.setAttribute("aria-label", `Player ${p + 1}, ${NAME[w]}`);
            b.addEventListener("pointerdown", e => { if (e.button) return; b.setPointerCapture(e.pointerId); hold(p, w, "finger" + e.pointerId, true); }); for (const t of ["pointerup", "pointercancel", "lostpointercapture"]) b.addEventListener(t, e => hold(p, w, "finger" + e.pointerId, false));
            b.addEventListener("click", e => { if (!e.detail) { hold(p, w, "tap", true); setTimeout(() => hold(p, w, "tap", false), 100); } else back(); }); b.addEventListener("contextmenu", e => e.preventDefault());
        }
        who.push(el("p", "quiet", c));
    }
    const r = el("div", "arc-pair", hand); button(r, "Swap", () => { swap = !swap; keep({ swap }); seek(); back(); }, "small").title = "Player 1 gets the other controller";
    act.who = () => { for (const p of [0, 1]) { const q = list[p], n = q ? (q.label || q.name).replace(/^Sony (Interactive|Computer) Entertainment /i, "").replace(/ Wireless Controller| Controller\b/i, "") : p && alone && act.wall && !act.count ? "the computer" : p ? "arrow keys, Enter" : "W A S D and F"; if (who[p].textContent !== n) who[p].textContent = who[p].title = n; } };
    act.keys = k => { for (const p of [0, 1]) for (const w of WAYS) if (marks[p][w].classList.contains("on") !== !!k[p][w]) marks[p][w].classList.toggle("on", !!k[p][w]); }; return r;
}

/* ---- the wall, drawn ---- */

const lamps = ["off", "on"].map(n => { const i = new Image(); i.src = new URL(`../lib/art/lamp-${n}.webp`, import.meta.url).href; i.addEventListener("load", () => act.ask?.()); return i; });
/* The lamps in the size of the moment. A picture of 716 points that is made small again for each of 45 places would cost time. */
let small = { size: 0, of: [] }; const lampAt = size => { const n = Math.round(size * (devicePixelRatio || 1)); if (small.size !== n && lamps.every(i => i.complete && i.naturalWidth)) small = { size: n, of: lamps.map(i => { const c = document.createElement("canvas"); c.width = c.height = n; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(i, 0, 0, n, n); return c; }) }; return small.of; };
const line = (g, way, width, color, back) => { g.lineJoin = g.lineCap = "round"; for (const [w, c] of [[width * 1.75, back], [width, color]]) { if (!c) continue; g.lineWidth = w; g.strokeStyle = c; g.beginPath(); way(); g.stroke(); } };
const ring = (g, x, y, r) => () => g.arc(x, y, r, 0, 7), diamond = (g, x, y, r) => () => { g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath(); }, arrow = (g, x, y, dx, dy, r) => { g.beginPath(); g.moveTo(x + dx * r, y + dy * r); g.lineTo(x - dy * r - dx * r * 0.4, y + dx * r - dy * r * 0.4); g.lineTo(x + dy * r - dx * r * 0.4, y - dx * r - dy * r * 0.4); g.closePath(); g.fill(); };
const star = (g, x, y, r) => { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 - Math.PI / 2, q = i % 2 ? r * 0.36 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fill(); };
function wall(root, game) {
    let men = [], last = 0; const still = calm();
    const ask = sharpCanvas(root, (g, w, h) => {
        const s = game(), c = colors(), of = [c.ember, c.cold], now = performance.now(), sx = (w - 4) / (M.W + 0.34), sy = Math.min((h - 4) / (M.H + 0.34), sx * 1.18), u = Math.min(sx, sy), x0 = (w - sx * M.W) / 2, y0 = (h - sy * M.H) / 2, X = x => x0 + (x + 0.5) * sx, Y = y => y0 + (y + 0.5) * sy, size = u * 0.8, pic = lampAt(size), lens = [0, size * 0.017, size * 0.3], put = (i, x, y) => { if (pic[i]) g.drawImage(pic[i], X(x) - size / 2, Y(y) - size / 2, size, size); };
        g.globalAlpha = s && !s.over ? 1 : 0.3; for (let y = 0; y < M.H; y++) for (let x = 0; x < M.W; x++) if (!(s?.game === "pass" && x === M.WALL)) put(0, x, y);
        if (!s) return; const width = Math.max(3, u * 0.062);
        if (s.game === "pass") for (let y = 0; y < M.H; y++) {          // the wall between the two, with a hatch in every row
            const open = M.meet(s) && s.men[0].y === y, a = X(M.WALL) - sx * 0.26, b = y0 + y * sy; g.fillStyle = c.line2; g.beginPath(); g.roundRect(a, b + 1, sx * 0.52, sy - 2, 5); g.fill(); g.fillStyle = open ? c.ember : c.ground; g.beginPath(); g.roundRect(a + sx * 0.08, b + sy * 0.34, sx * 0.36, sy * 0.32, 5); g.fill();
        }
        for (const q of s.wants) {
            const x = X(q.x), y = Y(q.y) + lens[1]; g.fillStyle = "#0a0e15"; g.beginPath(); g.arc(x, y, lens[2] * 1.04, 0, 7); g.fill();
            if (q.spark) { g.fillStyle = of[s.giver]; star(g, x, y, lens[2] * 0.94); continue; } const half = q.who === 2 && s.game === "lamps" && [0, 1].find(p => s.t - s.armed[p] < 0.9), lit = ["#ff7a3f", "#8bd3f4"];
            if (q.who !== 1) { if (half === 0) { g.fillStyle = "rgba(255,107,44,.45)"; g.beginPath(); g.arc(x, y, lens[2] * 0.8, 0, 7); g.fill(); } line(g, ring(g, x, y, lens[2] * (q.who === 2 ? 0.8 : 0.58)), width, lit[0]); }
            if (q.who) { if (half === 1) { g.fillStyle = "rgba(124,199,234,.5)"; g.beginPath(); diamond(g, x, y, lens[2] * 0.52)(); g.fill(); } line(g, diamond(g, x, y, lens[2] * (q.who === 2 ? 0.5 : 0.7)), width, lit[1]); }
        }
        for (const q of s.glow) { g.globalAlpha = Math.min(1, Math.max(0, (0.7 - (s.t - q.t)) / 0.45)); put(1, q.x, q.y); g.globalAlpha = s.over ? 0.3 : 1; }
        // The players' signs glide to their places. Whoever asked for less motion sees them jump.
        const dt = Math.min(60, now - last); let far = false; last = now; men = s.men.map((m, i) => { const o = men[i]; if (still || !o || Math.hypot(o.x - m.x, o.y - m.y) > 2.5) return { x: m.x, y: m.y }; const k = 1 - Math.exp(-dt / 28), n = { x: o.x + (m.x - o.x) * k, y: o.y + (m.y - o.y) * k }; if (Math.hypot(n.x - m.x, n.y - m.y) < 0.02) return { x: m.x, y: m.y }; far = true; return n; });
        for (const [i, m] of men.entries()) {
            const x = X(m.x), y = Y(m.y), one = s.game === "one"; if (one || i === 1) line(g, diamond(g, x, y, u * (one ? 0.45 : 0.6)), width * 1.15, of[1], c.field); if (one || i === 0) line(g, ring(g, x, y, u * (one ? 0.51 : 0.445)), width * 1.15, of[0], c.field);
            if (one) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.fillStyle = of[(dx !== 0) === (M.across(s) === 0) ? 0 : 1]; arrow(g, x + dx * u * 0.68, y + dy * u * 0.68, dx, dy, u * 0.115); }
            if (s.held === i) { g.fillStyle = "#0a0e15"; g.beginPath(); g.arc(x, y + lens[1], lens[2] * 1.04, 0, 7); g.fill(); g.fillStyle = of[i]; star(g, x, y + lens[1], lens[2] * 0.94); }
        }
        if (far) ask();
    }); return ask;
}

/* ---- the two things to do ---- */

/** A game that was stopped keeps its line when there is a time in it. The number of its lamps stays empty. */
const stop = q => { if (q.lamps !== null || q.cut) return; if (q.start === null && q.one === null && q.got === null) rows.splice(rows.indexOf(q), 1); else q.cut = true; };
const rows = [], done = new Set(); let kind = KINDS[setup.game] ? setup.game : "lamps", guests = 1, came = null, turn = 0, game = null; const tally = new M.Tally(), rest = new Map(); let zeroed = false;
const DO = {
    play(s) {
        const box = act.wall = el("div", "arc-wall", s.body); box.tabIndex = 0; box.setAttribute("role", "application"); box.setAttribute("aria-label", "The wall with 45 lamps. Space starts a game."); const bar = el("div", "arc-time"); s.body.before(bar); const left = el("i", "", bar), ask = act.ask = wall(box, () => game), card = el("div", "arc-card", box), big = el("strong", "", card), under = el("span", "", card);
        box.addEventListener("pointerdown", () => box.focus({ preventScroll: true })); let row = null, was = false, shown = -1, bot = { key: null, next: 0, until: 0 }, note = 0;
        const title = (a, b) => { card.hidden = !a; big.textContent = a || ""; under.textContent = b || ""; }, idle = () => { game = null; row = null; title(KINDS[kind], "Press Start"); s.tell("Two players, 60 seconds"); left.style.transform = "scaleX(1)"; ask(); }, since = () => (performance.now() - came) / 1000, first = q => !rows.some(r => r !== row && r.g === guests && r[q] !== null);
        choice(el("div", "arc-tabs", hand), "Which game", M.GAMES, kind, v => { kind = v; keep({ game: v === "lamps" ? null : v }); turn = 0; drop(); idle(); text(); back(); }).root.querySelector("legend").className = "vh";
        const r = el("div", "arc-go", hand); button(r, "Start", () => { begin(); pointed = performance.now(); back(); }, "ember"); button(r, "New guests", () => { act.guests(); back(); }); if (document.fullscreenEnabled) button(r, "Wall only", () => full()?.then?.(() => box.focus())).title = "The wall fills the screen";
        const pair = players(); toggle(pair, "Computer as player 2", alone, v => { alone = v; keep({ with: v }); act.who(); back(); }); const more = el("div", "arc-pair", hand); toggle(more, "Sound", sound, v => { sound = v; keep({ sound: v }); sing(523, 160); back(); }); toggle(more, "Show the rules", rules, v => { rules = v; keep({ rules: v }); text(); back(); });
        const how = el("div", "panel arc-rules", hand), text = () => { how.hidden = !rules; how.replaceChildren(...M.RULES[kind].map(t => el("p", "", null, t))); }; text();
        const table = new Readings(s.table, { title: "Guests, times in seconds", file: "games", removable: false, empty: "Each game gets a row.", names: i => rows[i]?.g ?? "", columns: [{ key: "start", name: "Start", csv: "start pressed after s", digits: 1 }, { key: "one", name: "lamp 1", csv: "first lamp after s", digits: 1 }, { key: "got", name: "got it", csv: "got it after s", digits: 1 }, { key: "lamps", name: "lamps", digits: 0 }, { key: "vain", name: "in vain", csv: "pushes in vain", digits: 0 }, { key: "kind", name: "game" }, { key: "at", name: "time of day" }] });
        const print = () => table.set(rows.map(q => ({ ...q, start: q.start ?? "\u2013", one: q.one ?? "\u2013", got: q.got ?? "\u2013", lamps: q.lamps ?? "\u2013" }))), drop = () => { if (row && !game?.over) { stop(row); row = null; print(); } }; print(); table.onChange = l => { if (!l.length && rows.length) { rows.length = 0; guests = 1; came = null; turn = 0; } };
        s.check = tasks(s.steps, [
            { text: "Play one game. Nobody explains it.", done: () => ended() > 0 },
            { text: "Play it again. What did you know this time?", done: () => ended() > 1 },
            { text: "Press \u201cNew guests\u201d and let two others play. When did they get it?", done: () => rows.some(q => q.g > 1 && q.lamps !== null) },
            { text: "Try another game. Which one explains itself?", done: () => done.size > 1 },
            { text: "Which line of a manual would have helped you most?" },
        ], { keep: true }); const ended = () => rows.filter(q => q.lamps !== null).length;
        function begin() {
            if (game && !game.over) return; game = M.start(kind, `${setup.code || "arcade"} ${++turn}`); row = { g: guests, start: null, one: null, got: null, lamps: null, vain: 0, kind: KINDS[kind], at: new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) }; if (came === null) came = performance.now(); else if (first("start")) row.start = since();
            rows.push(row); print(); bot = { key: null, next: 0.6, until: 0 }; shown = -1; note = 0; title(null); say(`${KINDS[kind]} starts.`, true); sing(392, 120);
        }
        act.guests = () => { drop(); guests = rows.length ? Math.max(...rows.map(q => q.g)) + 1 : 1; came = performance.now(); turn = 0; idle(); s.tell("The clock is running"); say("New guests. The clock is running.", true); };
        const hear = n => {
            if (n.what === "lamp") { row.lamps = null; if (row.one === null && first("one")) { row.one = since(); print(); } if (row.got === null && game.lit >= M.KNOWN[kind] && first("got")) { row.got = since(); print(); } sing([523, 587, 659, 784, 880][game.lit % 5], 170); }
            else if (n.what === "vain") sing(147, 70, 0.06); else if (n.what === "take" || n.what === "hand") sing(n.what === "take" ? 330 : 440, 110); else if (n.what === "trade") { title("Trade"); note = 1.5; sing(660, 240); }
            else if (n.what === "end") { row.lamps = game.lit; row.vain = game.vain[0] + game.vain[1]; done.add(kind); print(); title(many(game.lit, "lamp"), "Press Start"); s.tell(`${KINDS[kind]}: ${many(game.lit, "lamp")} in 60 seconds`); left.style.transform = "scaleX(0)"; say(`The game is over. You lit ${many(game.lit, "lamp")}.`, true); sing(523, 420); s.check(S); }
        };
        act.tick = (dt, k) => {
            const go = !!(k[0].start || k[1].start); if (go && !was) begin(); was = go; if (!game || game.over) return;
            if (note) { note = Math.max(0, note - dt); if (!note) title(null); return; }          // the clock stands still while the two trade
            if (alone) { if (bot.key && game.t >= bot.until) bot.key = null; if (!bot.key && game.t >= bot.next) { bot.key = M.helper(game, 1); bot.next = game.t + 0.32; bot.until = game.t + 0.09; } if (bot.key) k[1][bot.key] = true; }
            M.step(game, dt, k); for (const n of game.news) hear(n); if (game.over) return ask();
            const t = Math.ceil(game.left * 10); if (game.news.length || game.glow.length || t !== shown) ask(); if (t !== shown) { shown = t; left.style.transform = `scaleX(${game.left / M.SECONDS})`; s.tell(many(game.lit, "lamp"), `${Math.ceil(game.left)} s`); }
        };
        idle(); s.check(S);
    },

    check(s) {
        act.count = true; const wide = act.wall = el("div", "arc-two", s.body), cells = {}; wide.tabIndex = 0; wide.setAttribute("role", "application"); wide.setAttribute("aria-label", "Both panels with a count in every switch");
        const cell = (root, p, w) => { const c = el("div", "arc-switch " + w, root); el("span", "", c, NAME[w]); cells[label(p, w)] = { c, b: el("b", "", c, "0") }; };
        const side = p => { const d = el("div", "arc-side", wide), h = el("h2", "", d); sign(h, p); el("span", "", h, `Player ${p + 1}`); const x = el("div", "arc-field", d); for (const w of WAYS) cell(x, p, w); return d; }; side(0); const mid = el("div", "arc-mid", wide); cell(mid, 0, "start"); side(1); const other = el("p", "arc-other quiet", s.body);
        const r = el("div", "arc-go", hand); button(r, "Zero the counts", () => { tally.zero(); rest.clear(); zeroed = true; fresh(); s.tell("All counts are zero."); back(); }, "ember"); if (document.fullscreenEnabled) button(r, "Counts only", () => full()?.then?.(() => wide.focus())).title = "The counts fill the screen"; players(); el("p", "panel quiet arc-hint", hand, "Your finger, the panel\u2019s own program and this page count the same presses. Where two of them differ, a press was lost or doubled on the way.");
        const table = new Readings(s.table, { title: "What arrived", tools: ["copy", "save"], file: "presses", removable: false, names: i => label(...PANEL[i]), columns: [{ key: "n", name: "presses", digits: 0 }, { key: "gap", name: "closest", csv: "closest two in ms", digits: 0 }, { key: "held", name: "held", csv: "shortest held in ms", digits: 0 }] });
        const most = f => Math.max(0, ...Object.values(tally.of).map(f)), least = () => Math.min(...Object.values(tally.of).map(q => q.gap ?? Infinity));
        s.check = tasks(s.steps, [
            { text: "Close one switch. Does the same one light here?", done: () => tally.all > 0 },
            { text: "Zero the counts. Press one switch 20 times. Does this page say 20?", done: () => zeroed && most(q => q.n) >= 20 },
            { text: "Press it as fast as you can. What is your closest?", done: () => least() < 300 },
            { text: "Press a switch 100 times while somebody else counts along.", done: () => most(q => q.n) >= 100 },
            { text: "A count is too high, another one too low. What does each of them tell you?" },
        ], { keep: true });
        const BUTTON = { b: "B", x: "X", y: "Y", lb: "LB", rb: "RB", lt: "LT", rt: "RT", back: "Back", ls: "LS", rs: "RS", guide: "Guide" };
        function fresh() {
            for (const [n, q] of Object.entries(cells)) { const a = tally.at(n); q.b.textContent = a.n; q.c.classList.toggle("on", a.on); q.c.classList.toggle("some", a.n > 0); }
            table.set(PANEL.map(([p, w]) => { const a = tally.at(label(p, w)); return { n: a.n, gap: a.gap ?? "\u2013", held: a.held ?? "\u2013" }; })); other.textContent = rest.size ? `Other buttons: ${[...rest].map(([n, q]) => `player ${n} ${many(q.n, "time")}`).join(", ")}` : "No other button was pressed."; s.check(S);
        }
        act.tick = (dt, k, now) => {
            let news = null; const both = !!(k[0].start || k[1].start); for (const [p, w] of PANEL) if (tally.put(label(p, w), w === "start" ? both : !!k[p][w], now)) news = [p, w];
            for (const p of [0, 1]) { const on = new Set(); closed(p, b => on.add(b)); for (const b in BUTTON) { const n = `${p + 1} ${BUTTON[b]}`, q = rest.get(n); if (on.has(b) && !q?.on) { rest.set(n, { n: (q?.n || 0) + 1, on: true }); news ||= [p, null]; } else if (q?.on && !on.has(b)) q.on = false; } }
            if (!news) return; const [p, w] = news; if (w) s.tell(`Player ${p + 1}, ${NAME[w]}: ${many(tally.at(label(p, w)).n, "press").replace("presss", "presses")}`); fresh();
        };
        fresh(); s.tell("Close a switch. The same one has to light here.");
    },
};

/* What a test, a teacher's own script or the steps look at. */
const S = globalThis.lab = { controls, rows, tally, rest, get game() { return game; }, get what() { return what; }, get kind() { return kind; }, get guests() { return guests; }, get list() { return list; } };
let what = "play", last = performance.now();
function go(w) { what = w; keep({ do: w === "play" ? null : w }); if (game && !game.over) game = null; [...rows].forEach(stop); const s = build(w); DO[w](s); seek(); }
controls.on("source", seek); go(DO[setup.do] ? setup.do : "play");
/* The switches are read every 8 ms, more often than the screen draws. */
controls.every(8, () => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000), k = [closed(0), closed(1)]; last = now; for (const t of tapped) t.clear(); act.keys?.(k); act.tick?.(dt, k, now); });
