/* The tree lab: twelve controllers, twelve traits, and the tree that needs the fewest changes. Four things to do: a tree of
   four that draws itself from a table, the three rows of a team, the tree of all twelve, and the same tree on a ruler of years. */

import { screenIs } from "../lib/look.js";
import { Controls } from "../lib/input.js";
import { picture } from "../lib/museum.js";
import { Readings } from "../lib/readings.js";
import { $, el, setup, keep, stat, choice, button, tasks, top, say } from "../lib/ui.js";
import { KEYS, WORDS, BY, IDS, START, MASK, FOUR, TEAMS, TREES, SEE, card, list, many, year, short, the, The, leaves, at, wayTo, hang, take, tidy, same, count, story, times, costs, cheapest, firsts, early, write, read } from "./model.js";
import { TreeView, walk, had, and } from "./view.js";

const controls = new Controls(), stage = $("#stage"), hand = $("#hand"), notes = $("#notes"), source = $("#source");
top(controls);
const real = () => { source.hidden = !controls.sources.some(s => s.kind === "real"); }; controls.on("source", real); real();       // there is no controller on the screen here, so the menu waits for a real one

let leave = [], back = null;                                    // what the running activity wants undone when another one starts, and what Escape and B do
const known = new Set(), marked = Object.fromEntries(IDS.map(i => [i, 0])), changes = n => `${n} ${n === 1 ? "change" : "changes"}`, low = i => WORDS[i][0].toLowerCase() + WORDS[i].slice(1), often = n => ["never", "once", "twice"][n] || n + " times";

/* The parts every activity has: a line of words with its buttons, which activity, two or three numbers, steps. */
function build(kind) {
    for (const f of leave) f(); leave = []; back = null; for (const r of [stage, hand, notes]) r.replaceChildren(); stage.className = "stage " + kind;
    const word = el("div", "word", stage), text = el("span", "", word), act = el("div", "row tight", word); text.setAttribute("aria-live", "polite");
    choice(el("div", "", hand), "What to do", [["four", "Four"], ["table", "Table"], ["twelve", "Twelve"], ["years", "Years"]], doing, go).root.querySelector("legend").className = "vh";
    return { stats: el("div", "stats", hand), steps: el("div", "", notes), tell(t, tone = "", ...buttons) { word.className = "word " + tone; text.textContent = t; const had = act.contains(document.activeElement); act.replaceChildren(); act.hidden = !buttons.length; for (const [name, fn, c] of buttons) button(act, name, fn, c || ""); if (had) act.firstChild?.focus(); } };
}

/* The controller that is looked at, large, from the front and from the side. On a phone it stands over the tree. */
function looking() {
    const box = el("section", "see"), pics = el("div", "see-pics", box), h = el("h2", "", box), p = el("p", "quiet", box), mq = screenIs("(max-width: 779px)"), put = () => mq.matches ? stage.insertBefore(box, stage.children[1]) : hand.append(box); let now;
    put(); mq.addEventListener("change", put); leave.push(() => mq.removeEventListener("change", put));
    return id => { if (id === now) return; now = id; pics.replaceChildren(picture(id, { view: "front", alt: `${The(id)} from the front` }), picture(id, { alt: `${The(id)} from the side` })); h.textContent = BY[id].name; p.textContent = `${BY[id].maker}. ${BY[id].sold}.`; };
}

/* ---- Four: fill a row, and the tree draws itself. Then hang one of them on another branch. ---- */

function four() {
    const ui = build("four"), see = looking(), todo = FOUR.slice(1), trees = []; let tree = null, k = 0, marks = 0, wrong = 0, picked = null, asked = false;
    const n = stat(ui.stats, "Changes", { digits: 0, tone: "live" }), came = stat(ui.stats, "Gained", { digits: 0 }), went = stat(ui.stats, "Lost", { digits: 0 });
    el("p", "legend", stage).append(...WORDS.slice(0, 4).flatMap((w, i) => [i ? ", " : "", el("span", "nb", null, `${i + 1} ${w}`)])); const view = new TreeView(el("div", "", stage), { boxes: 4, onPick: pick, onPlace: place, onNode: node, onBox: (id, i) => { marks ^= 1 << i; wrong = 0; draw(); } }); view.root.style.setProperty("--tall", "372px");
    const table = new Readings(el("div", "", notes), { title: "Trees of four", file: "trees-of-four", removable: false, tools: ["copy", "save"], empty: "A tree gets its line here when all four hang on it.", columns: [{ key: "pair", name: "Side by side" }, { key: "n", name: "Changes", digits: 0 }] });
    const check = tasks(ui.steps, [
        { text: "Mark what the NES pad has. Press Hang it.", hint: "Look at the pictures, not at what you remember.", done: () => k > 0 },
        { text: "Do the same for the next two.", done: () => k > 2 },
        { text: "Take the Super NES pad off and hang it on another branch. What happens to the count?", hint: "Click the pad, then a ring on a branch. A mouse can also carry it.", done: () => trees.length > 1 },
        { text: "Find all three trees that four controllers can make.", done: () => trees.length > 2 },
        { text: "Click the point where two branches meet. What did that ancestor have?", done: () => asked },
    ]);
    const draw = () => {
        const id = todo[k], rows = Object.fromEntries(FOUR.map((q, i) => [q, q === id ? marks : i <= k ? MASK[q] & 15 : 0])), base = picked ? tidy(take(tree, picked)) : tree, t = id ? tidy(hang(tree, cheapest(tree, id, rows), id), id) : base;
        view.set({ tree: t, wait: picked ? [picked] : todo.slice(k + 1), rows, active: id, wrong, picked, costs: picked ? costs(base, picked) : null });
        const s = [...story(t, rows).values()]; n.set(picked ? null : count(t, rows)); came.set(picked ? null : s.reduce((a, e) => a + many(e.came), 0)); went.set(picked ? null : s.reduce((a, e) => a + many(e.went), 0)); check();
    };
    const pair = t => leaves(t).slice(1).map(short).join(" and ");
    function ask(before = "") { const id = todo[k]; see(id); ui.tell(`${before}What does ${the(id)} have? Mark it.`, "", ["Hang it", done, "ember"]); }
    function done() {
        const id = todo[k]; wrong = marks ^ MASK[id] & 15;
        if (wrong) { const i = list(wrong)[0]; ui.tell(`Look again at box ${i + 1}. ${SEE[i].replace(" The card says whether it measures.", "")}`, "bad", ["Hang it", done, "ember"]); return draw(); }
        tree = tidy(hang(tree, cheapest(tree, id), id)); k++; marks = 0;
        if (todo[k]) ask(k === 1 ? "One trait gained, one lost: 2 changes. " : "Shoulder buttons gained: 3 changes. ");
        else { back = () => { if (picked) { picked = null; draw(); ui.tell("Back on its branch."); } }; note(); ui.tell("The same row as the Super NES pad, so nothing changes: still 3. Now click one of them and hang it on another branch."); }
        draw(); stage.querySelector(".box.open")?.focus({ preventScroll: true });
    }
    function note() { const fresh = !trees.some(t => same(t, tree)); if (fresh) { trees.push(tree); table.add({ pair: pair(tree), n: count(tree) }, true); } return fresh; }
    function pick(id) {
        see(id === START || todo[k] ? todo[k] || id : id); if (todo[k]) return ui.tell(`First hang ${the(todo[k])}. What does it have?`, "", ["Hang it", done, "ember"]);
        if (id === START) return ui.tell("The Atari joystick is the oldest of them. It stays at the start of the trunk."); if (picked === id) return back();
        picked = id; draw(); ui.tell(`Where does ${the(id)} hang? Choose a ring on a branch.`, "", ["Put it back", () => back()]);
    }
    function place(way) {
        const id = picked, was = count(tree); tree = tidy(hang(tidy(take(tree, id)), way, id)); picked = null; const fresh = note(), c = count(tree); draw();
        ui.tell(`${pair(tree)} side by side: ${changes(c)}. ${!fresh ? "You had this tree before." : c > 3 ? "Shoulder buttons have to be gained twice now." : ""}${trees.length === 3 && fresh ? " Those are all the trees that four can make." : ""}`, c < was ? "good" : ""); see(id); view.parts.get("leaf " + id)?.focus({ preventScroll: true });
    }
    function node(way) { asked = true; const h = story(tree).get(way).has & 15; ui.tell(`This common ancestor had ${h ? had(h) : "none of the four traits"}. Nobody ever saw it. The tree works it out.`); check(); }
    ask(); draw();
}

/* ---- Table: three rows for each team, twelve for the class ---- */

function table() {
    const ui = build("table"); ui.stats.remove(); let team = Math.min(4, Math.max(1, +setup.team || 1)), id, wrong = 0;
    const desk = el("div", "desk", stage), pics = el("div", "see-pics", desk), text = el("div", "", desk), boxes = el("div", "trait-boxes", desk), press = el("p", "", text), inside = el("p", "", text), box = KEYS.map((_, i) => { const b = button(boxes, "", () => { if (known.has(id)) return; marked[id] ^= 1 << i; wrong = 0; draw(); }, "trait-box"); el("i", "", b); el("b", "", b, String(i + 1)); el("span", "", b, WORDS[i]); return b; });
    const panel = el("div", "panel", hand); choice(panel, "Your team", [1, 2, 3, 4].map(t => [t, "Team " + t]), team, v => { team = v; keep({ team: v }); mine(); }).root.classList.add("which"); const three = el("div", "mine", panel), row = el("div", "row", panel);
    button(row, "Fill in the rest", () => { for (const i of IDS) known.add(i); draw(); ui.tell("All twelve rows are in the table. Which controllers have the same row?", "", ["Go on to Twelve", () => go("twelve"), "ember"]); }); el("p", "quiet", panel, "The other rows come from the museum's table. Every row says what lay in the box on the first day of sale.").style.marginTop = "8px";
    const check = tasks(ui.steps, [
        { text: "Pick your team. Mark all that your first controller has, and press Check the row.", hint: "The picture shows the outside. The card says the rest.", done: () => TEAMS[team - 1].some(i => known.has(i)) },
        { text: "Do your other two.", done: () => TEAMS[team - 1].every(i => known.has(i)) },
        { text: "Press Fill in the rest. Which controllers have the same row?", done: () => known.size === 12 },
    ]);
    const all = new Readings(el("div", "class-table", notes), { title: "The class", file: "controllers-and-traits", removable: false, tools: ["copy", "save"], columns: [{ key: "name", name: "", csv: "controller" }, ...KEYS.map((q, i) => ({ key: q, name: String(i + 1), csv: WORDS[i], digits: 0 }))] });
    const mine = () => { id = TEAMS[team - 1].find(i => !known.has(i)) || TEAMS[team - 1][0]; show(); };
    function show() { wrong = 0; pics.replaceChildren(picture(id, { view: "front", alt: `${The(id)} from the front`, sizes: "340px" }), picture(id, { alt: `${The(id)} from the side`, sizes: "340px" })); const c = card(id); press.replaceChildren(el("b", "", null, "To press: "), c.press + "."); inside.replaceChildren(el("b", "", null, "Inside: "), c.inside); ask(); draw(); }
    function ask() { const next = TEAMS[team - 1].find(i => !known.has(i)); if (!known.has(id)) ui.tell(`${The(id)}, ${year(id)}. What does it have?`, "", ["Check the row", test, "ember"]); else if (next) ui.tell(`The row of ${the(id)} is right.`, "good", [`Next: ${short(next)}`, () => { id = next; show(); }, "ember"]); else ui.tell(`Your three rows are right. ${known.size} of 12 are in the table.`, "good", ["Go on to Twelve", () => go("twelve"), "ember"]); }
    function test() { wrong = marked[id] ^ MASK[id]; if (wrong) { const l = list(wrong), i = l[0]; ui.tell(`Look again at ${l.length > 1 ? l.slice(0, -1).map(q => q + 1).join(", ") + " and " + (l.at(-1) + 1) : i + 1}. ${SEE[i]}`, "bad", ["Check the row", test, "ember"]); } else { known.add(id); ask(); } draw(); }
    function draw() {
        box.forEach((b, i) => { const on = (known.has(id) ? MASK[id] : marked[id]) >> i & 1; b.setAttribute("aria-pressed", !!on); b.classList.toggle("look", !!(wrong >> i & 1)); b.setAttribute("aria-disabled", known.has(id)); });
        three.replaceChildren(); for (const i of TEAMS[team - 1]) { const b = button(three, "", () => { id = i; show(); }); b.setAttribute("aria-pressed", i === id); const f = el("span", "leaf-pic", b); f.append(picture(i, { alt: "", sizes: "100px" })); const t = el("span", "", b); el("b", "", t, short(i)); el("small", "", t, `${BY[i].maker}, ${year(i)}`); if (known.has(i)) el("span", "ok", b, "done"); }
        all.set(IDS.map(i => ({ name: short(i), ...Object.fromEntries(KEYS.map((q, j) => [q, known.has(i) ? MASK[i] >> j & 1 : "\u00b7"])) }))); all.body.querySelectorAll("td:not(:first-child)").forEach(d => { d.className = d.textContent === "1" ? "yes" : d.textContent === "0" ? "no" : "wait"; }); check();
    }
    back = () => { const l = TEAMS[team - 1]; id = l[(l.indexOf(id) + 2) % 3]; show(); }; mine();
}

/* ---- what Twelve and Years share: which tree, and the list of traits ---- */

const NAMES = { mine: "Yours", maker: "By maker", year: "By year", short: "Shortest" }, LINES = { maker: "Each maker on a branch of its own", year: "One trunk in the order of the years", short: "The shortest tree we found" };
const first = ["nes", ["snes", "playstation"]], given = tidy(read(setup.t || "") ?? first), work = { tree: given, wait: IDS.slice(1).filter(i => !leaves(given).includes(i)), past: [], best: null, seen: new Set() }, full = () => !work.wait.length; if (full()) work.best = count(work.tree);
let lit = +setup.trait >= 1 && +setup.trait <= 12 ? setup.trait - 1 : null;

function traits(root, fn) {
    const box = el("div", "panel trait-list", root); box.setAttribute("role", "group"); box.setAttribute("aria-label", "Traits. Choose one, and its lines light up."); const rows = WORDS.map((w, i) => { const b = button(box, "", () => { lit = lit === i ? null : i; keep({ trait: lit === null ? null : lit + 1 }); fn(); }); el("b", "", b, String(i + 1)); el("span", "", b, w); return [b, el("span", "", b)]; });
    return s => rows.forEach(([b, n], i) => { const [a, z] = times(s, i); n.textContent = [a ? "+" + a : "", z ? "\u2212" + z : ""].filter(Boolean).join(" "); n.title = `gained ${often(a)}, lost ${often(z)}`; b.setAttribute("aria-pressed", lit === i); });
}

/* ---- Twelve: hang one after the other where it adds the least. Then compare. ---- */

function twelve() {
    const ui = build("twelve"); let which = NAMES[setup.tree] && setup.tree !== "short" ? setup.tree : setup.tree === "short" ? "short" : "mine", picked = null, ask = !!setup.cost;
    const n = stat(ui.stats, "Changes", { digits: 0, tone: "live" }), best = stat(ui.stats, "Your shortest", { digits: 0 }), view = new TreeView(el("div", "", stage), { onPick: pick, onPlace: place, onNode: node }); view.root.style.setProperty("--tall", "520px");
    const panel = el("div", "panel", hand), sel = el("div", "which", panel), row = el("div", "row tight", panel), undo = button(row, "Take back", () => undone()), again = button(row, "Start again", () => { past(); work.tree = tidy(first); work.wait = IDS.slice(1).filter(i => !leaves(first).includes(i)); go2("mine"); }), list12 = traits(hand, () => { draw(); if (lit !== null && !picked) { const [a, z] = times(story(tree()), lit); ui.tell(`${WORDS[lit]}: gained ${often(a)}, lost ${often(z)} on this tree.`); } });
    const table = new Readings(el("div", "", notes), { title: "Trees of twelve", file: "trees-of-twelve", removable: false, tools: ["copy", "save"], empty: "Each tree that you finish or look at gets its line here.", columns: [{ key: "name", name: "Tree" }, { key: "n", name: "Changes", digits: 0 }] });
    const tree = () => which === "mine" ? work.tree : tidy(TREES[which]), wait = () => which === "mine" ? work.wait : [];
    const check = tasks(ui.steps, [
        { text: "Hang the Genesis pad on the branch that adds the fewest changes.", hint: "Its row is 1 for the cross and 0 for the rest. Who has the same row?", done: () => !work.wait.includes("genesis") },
        { text: "Hang the other seven, one after the other.", hint: "Show the count puts a number on every branch.", done: full },
        { text: "Look at By maker and By year. Which one needs fewer changes?", done: () => work.seen.has("maker") && work.seen.has("year") },
        { text: "Can you save a change on your own tree? Take one controller off and try another branch.", done: () => full() && (work.moved || work.best === 15) },
        { text: "Choose trait 3. Which two pads lost their shoulder buttons?", done: () => lit === 2 },
    ], { keep: true });
    const past = () => { work.past.push([work.tree, work.wait]); if (work.past.length > 60) work.past.shift(); }, save = () => keep({ tree: which === "mine" ? null : which, t: same(work.tree, first) ? null : write(work.tree) });
    function menu() { sel.replaceChildren(); choice(sel, "Which tree", Object.entries(NAMES).filter(([v]) => v !== "short" || full() || which === "short"), which, go2).root.querySelector("legend").className = "vh"; }
    function go2(v) { which = v; picked = null; if (v !== "mine") work.seen.add(v); save(); menu(); next(); if (v !== "mine") ui.tell(`${LINES[v]}: ${changes(count(tree()))}.`); }
    function next(before = "") {
        const id = wait()[0]; if (id) { picked = id; question(before); } else if (which === "mine") { picked = null; const c = count(work.tree); ui.tell(before || `Your tree: ${changes(c)}. ${c > 15 ? "Take one off and try another branch. Can you save a change?" : "That is as short as the shortest we found."}`, c === 15 ? "good" : ""); } draw();
    }
    function question(before = "") { ui.tell(`${before}Where does ${the(picked)} hang? Choose a ring on a branch.`, "", ask ? ["Hide the count", counts] : ["Show the count", counts], ...(work.wait.includes(picked) ? [] : [["Put it back", () => back()]])); }
    function counts() { ask = !ask; keep({ cost: ask }); question(); draw(); }
    function draw() {
        const t = tree(), base = picked && !wait().includes(picked) ? tidy(take(t, picked)) : t, others = wait().filter(i => i !== picked), c = count(base);
        view.set({ tree: base, wait: picked ? [picked, ...others] : others, picked, costs: picked ? costs(base, picked) : null, ask, lit }); n.set(c); best.set(work.best); list12(story(base)); undo.disabled = !work.past.length;
        const lines = [...["maker", "year"].filter(v => work.seen.has(v)).map(v => ({ name: NAMES[v], n: count(TREES[v]) })), ...(work.best ? [{ name: "Yours", n: work.best }] : []), ...(work.seen.has("short") ? [{ name: "Shortest we found", n: count(TREES.short) }] : [])]; if (JSON.stringify(lines) !== JSON.stringify(table.rows)) table.set(lines); check();
    }
    function pick(id) { if (id === START) return ui.tell("The Atari joystick is the oldest of the twelve. It stays at the start of the trunk."); if (picked === id) return wait().includes(id) ? question() : back(); picked = id; question(); draw(); stage.querySelector(".place")?.focus({ preventScroll: true }); }
    function place(way) {
        const id = picked, t = tree(), hung = !wait().includes(id), base = hung ? tidy(take(t, id)) : t, least = Math.min(...costs(base, id).values()), was = count(t), now = tidy(hang(base, way, id)), c = count(now), rest = wait().filter(i => i !== id); past(); which = "mine"; work.tree = now; work.wait = rest; picked = null; if (full()) { work.best = Math.min(work.best ?? 99, c); if (hung) work.moved = true; } save(); menu();
        const d = c - was, add = `${The(id)} adds ${c === count(base) ? "no change" : changes(c - count(base))}: ${c} in all.${c > least ? " Another branch would add fewer." : ""} `;
        if (rest.length) next(add); else next(hung ? `${d ? `${Math.abs(d)} ${d < 0 ? "fewer" : "more"}` : "The same count"}: ${changes(c)} now.${c === 15 ? " That is as short as the shortest we found." : c > least ? " Another branch would need fewer." : ""}` : `All twelve hang: ${changes(c)}. ${c > 15 ? "Take one off and try another branch. Can you save a change?" : "That is as short as the shortest we found."}`);
        const f = rest.length ? stage.querySelector(".place") : view.parts.get("leaf " + id); f?.focus({ preventScroll: true });
    }
    function undone() { const p = work.past.pop(); if (!p) return; [work.tree, work.wait] = p; go2("mine"); }
    function node(way) { const h = story(tree()).get(way).has; ui.tell(`The common ancestor of ${(l => l.length > 3 ? l.slice(0, 3).map(short).join(", ") + " and the rest" : and(l.map(short)))(leaves(at(tree(), way)))} had ${had(h) || "none of these traits"}. Nobody ever saw it.`); }
    back = () => { if (picked && !wait().includes(picked)) { picked = null; next(); if (which !== "mine") ui.tell(`${LINES[which]}: ${changes(count(tree()))}.`); } else undone(); };
    go2(which);
}

/* ---- Years: the tree on a ruler. Which trait comes to two makers within two years? ---- */

function years() {
    const ui = build("years"); let which = NAMES[setup.tree] && (setup.tree !== "mine" || full()) ? setup.tree : "short", chosen = [];
    const n = stat(ui.stats, "Changes", { digits: 0 }), h = stat(ui.stats, "Have it", { digits: 0 }), d = stat(ui.stats, "Years apart", { digits: 0, tone: "live" }), view = new TreeView(el("div", "", stage), { onPick: pick }); view.root.style.setProperty("--tall", "540px");
    const panel = el("div", "panel", hand); choice(el("div", "which", panel), "Which tree", Object.entries(NAMES).filter(([v]) => v !== "mine" || full()), which, v => { which = v; keep({ tree: v }); light(); }).root.querySelector("legend").className = "vh"; const list12 = traits(hand, () => { chosen = []; light(); });
    const table = new Readings(el("div", "", notes), { title: "Two makers, two years", file: "two-makers", removable: false, empty: "A pair gets its line here when it fits.", columns: [{ key: "t", name: "Trait", digits: 0 }, { key: "a", name: "First" }, { key: "b", name: "Next" }, { key: "y", name: "Years", csv: "years apart", digits: 0 }] }), tree = () => tidy(which === "mine" ? work.tree : TREES[which]);
    const check = tasks(ui.steps, [
        { text: "Choose trait 4 in the list. Which lines light up?", done: () => lit === 3 },
        { text: "Click two of them: two makers, two years apart or less.", hint: "Take the oldest one of each maker.", done: () => table.rows.length > 0 },
        { text: "Find a second trait that came to two makers within two years.", done: () => new Set(table.rows.map(r => r.t)).size > 1 },
        { text: "Choose trait 9 on the shortest tree. When does the tree need it, and when was it sold?", done: () => lit === 8 && which === "short" },
    ], { keep: true });
    function light() { const e = lit === null ? null : early(tree()).find(q => q.i === lit); ui.tell(lit === null ? "Each line ends in the year of its first sale. Choose a trait in the list." : e ? `This tree needs ${low(lit)} before ${e.before}. The oldest of the twelve that has them is from ${e.first}.` : `${WORDS[lit]}: click two controllers that have it, from two makers.`, e ? "bad" : ""); draw(); }
    function draw() { const t = tree(), y = chosen.map(year); view.set({ tree: t, wait: [], years: true, lit, chosen }); n.set(count(t)); h.set(lit === null ? null : `${IDS.filter(i => MASK[i] >> lit & 1).length} of 12`); d.set(chosen.length === 2 ? Math.abs(y[0] - y[1]) : null); list12(story(t)); check(); }
    function pick(id) {
        if (lit === null) return ui.tell("Choose a trait in the list first."); if (!(MASK[id] >> lit & 1)) return ui.tell(`${The(id)} doesn't have it. Choose two that light up.`, "bad"); const f = firsts(lit).find(q => q.maker === BY[id].maker);
        if (chosen.includes(id)) chosen = chosen.filter(i => i !== id); else if (f.id !== id) { ui.tell(`${f.maker} had it before, in ${the(f.id)} of ${f.year}. Take the oldest one of each maker.`, "bad"); return; } else chosen = [...chosen.slice(-1), id];
        if (chosen.length === 2) { const [a, b] = [...chosen].sort((p, q) => IDS.indexOf(p) - IDS.indexOf(q)), y = year(b) - year(a), ok = y <= 2; ui.tell(`${short(a)} of ${year(a)}, ${short(b)} of ${year(b)}: two makers, ${y ? `${y} ${y === 1 ? "year" : "years"} apart` : "in the same year"}.${ok ? "" : " That is more than two years."}`, ok ? "good" : ""); if (ok && !table.rows.some(r => r.t === lit + 1 && r.a.startsWith(short(a) + ",") && r.b.startsWith(short(b) + ","))) table.add({ t: lit + 1, a: `${short(a)}, ${year(a)}`, b: `${short(b)}, ${year(b)}`, y }, true); }
        else if (chosen.length) ui.tell(`${The(chosen[0])} of ${year(chosen[0])}. Now one of another maker.`); draw();
    }
    back = () => { chosen = []; light(); }; light();
}

/* ---- keys and a real controller ---- */

const ARROWS = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down" };
stage.addEventListener("keydown", e => { if (ARROWS[e.key]) walk(stage, ARROWS[e.key]); else if (e.key === "Escape" || e.key === "Backspace") back?.(); else return; e.preventDefault(); });
controls.on("press", k => { if (["left", "right", "up", "down"].includes(k)) walk(stage, k); else if (k === "a") { if (document.activeElement.matches("button")) document.activeElement.click(); else walk(stage, "down"); } else if (k === "b") back?.(); });

const DO = { four, table, twelve, years };
let doing = DO[setup.do] ? setup.do : "four";
function go(what) { doing = what; keep({ do: what === "four" ? null : what, tree: null, trait: null }); lit = null; DO[what](); const c = hand.querySelector(".choice input:checked"); if (c && document.activeElement === document.body) c.focus({ preventScroll: true }); }
DO[doing]();
globalThis.lab = { controls, work, known };                     // so that a test, or a curious student, can look at it from the console
