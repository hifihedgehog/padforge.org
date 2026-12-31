/* PadForge Education: the script of the hub, the lists and the pages for teachers and families. Every page reads
   without it. Nothing is stored and nothing is sent. */
import "./labs/lib/older.js";     // first: what a browser of 2022 lacks

const $ = id => document.getElementById(id), all = (q, p = document) => [...p.querySelectorAll(q)];
const moves = !matchMedia("(prefers-reduced-motion: reduce)").matches;
const show = (e, on) => { if (e) e.hidden = !on; };

/** Calls fn once, when the element comes near the window. */
function near(e, fn) {
    if (!e) return;
    const o = new IntersectionObserver(s => { if (s.some(x => x.isIntersecting)) { o.disconnect(); fn(); } }, { rootMargin: "500px 0px" });
    o.observe(e);
}

// A search takes the words one by one. "Triangles" finds "triangle", and "pi" finds neither "pins" nor "pilot".
const flat = s => ` ${s.toLowerCase().replace(/\u2019/g, "'").replace(/[^\p{L}\p{N}#']+/gu, " ").trim()} `;
const terms = s => flat(s).trim().split(" ").filter(Boolean).map(w => w.length < 4 ? new RegExp(` ${w}(s|\\d+)? `) : ` ${w.replace(/('?s|ing)$/, m => w.length - m.length > 3 ? "" : m)}`);
const holds = (text, term) => typeof term === "string" ? text.includes(term) : term.test(text);

/* ── Header: clear over the first picture, away on the way down, back on the way up ── */
{
    const bar = document.querySelector(".sh"), menu = document.querySelector(".sh-menu"), clear = bar?.hasAttribute("data-clear");
    let last = scrollY;
    const go = () => {
        const y = scrollY;
        if (clear) bar.classList.toggle("sh-clear", y < 24);
        if (y > last + 6) { if (y > 240 && !menu?.open) bar.classList.add("sh-away"); last = y; }
        else if (y < last - 6 || y < 24) { bar.classList.remove("sh-away"); last = y; }
    };
    if (bar) { addEventListener("scroll", go, { passive: true }); go(); }
    if (menu) {
        menu.addEventListener("click", e => { if (e.target.closest("nav a")) menu.open = false; });
        document.addEventListener("click", e => { if (!menu.contains(e.target)) menu.open = false; });
        document.addEventListener("keydown", e => { if (e.key === "Escape" && menu.open) { menu.open = false; menu.querySelector("summary").focus(); } });
    }
}

/* ── The line between the white shell and the clear one ── */
{
    const stage = $("lens"), range = $("lensRange");
    if (stage) {
        let x = 50, run = 0, touched = false;
        const put = v => { x = Math.max(0, Math.min(100, v)); stage.style.setProperty("--x", x.toFixed(2)); range.value = Math.round(x); range.setAttribute("aria-valuetext", `${Math.round(x)} percent white, ${Math.round(100 - x)} percent clear`); };
        const glide = (to, ms) => new Promise(done => {
            const from = x, mine = ++run; let start = 0;
            requestAnimationFrame(function step(t) {
                if (run !== mine) return done(false);
                start ||= t;
                const k = Math.min(1, (t - start) / ms);
                put(from + (to - from) * (k < 0.5 ? 4 * k ** 3 : 1 - (2 - 2 * k) ** 3 / 2));
                if (k < 1) requestAnimationFrame(step); else done(true);
            });
        });
        const at = e => { const r = stage.getBoundingClientRect(); return (e.clientX - r.left) / r.width * 100; };
        stage.addEventListener("pointerdown", e => { if (e.button) return; touched = true; stage.classList.add("held"); stage.setPointerCapture(e.pointerId); if (moves) glide(at(e), 160); else put(at(e)); });
        stage.addEventListener("pointermove", e => { if (stage.classList.contains("held")) { run++; put(at(e)); } });
        for (const k of ["pointerup", "pointercancel", "lostpointercapture"]) stage.addEventListener(k, () => stage.classList.remove("held"));
        range.addEventListener("input", () => { touched = true; run++; put(+range.value); });
        // It moves once, so that it shows it can.
        if (moves) Promise.all(all("img", stage).map(i => i.decode().catch(() => 0))).then(() => new Promise(r => setTimeout(r, 500))).then(async () => { if (!touched && scrollY < 200 && await glide(74, 900) && !touched) glide(50, 1300); });
    }
}

/* ── The stick on the plane ── */
near($("hubPlane"), async () => {
    const [{ Controls }, { Pad }, { Plane }] = await Promise.all(["input", "pad", "plane"].map(n => import(`/education/labs/lib/${n}.js`)));
    const box = $("hubPlane"), hand = $("hubPad"), line = $("hubLine"), word = $("hubWord"), say = $("hubSay");
    const controls = new Controls(), n = v => { const t = Math.abs(v).toFixed(2); return v < 0 && t !== "0.00" ? "\u2212" + t : t; };
    hand.replaceChildren(); box.replaceChildren();
    new Pad(hand, controls, { look: "xbox", sticks: ["l"], buttons: [] });
    const plane = new Plane(box, { x: [-1.12, 1.12], y: [-1.12, 1.12], step: 0.5, minor: 0.1, digits: 1, label: "The stick on the coordinate plane", trail: 60 });
    let quiet = 0;
    const draw = (x, y) => {
        const d = Math.hypot(x, y), a = Math.abs(x).toFixed(2), b = Math.abs(y).toFixed(2), c = d.toFixed(2);
        plane.shapes = [{ kind: "circle", r: 1, color: "text2", dash: true }, ...(d > 0.04 ? [{ kind: "triangle", to: [x, y] }] : [])];
        plane.follow(x, y);
        const [p, q, r] = line.querySelectorAll("b");
        p.textContent = a; q.textContent = b; r.textContent = c;
        line.querySelector("span").textContent = Math.abs(a * a + b * b - c * c) < 0.0006 ? "=" : "\u2248";
        word.textContent = d < 0.05 ? "At rest both numbers are close to 0." : d > 0.965 ? `x is ${n(x)} and y is ${n(y)}. That is the rim, and all the way around it the distance stays close to 1.` : `x is ${n(x)} and y is ${n(y)}. The point is ${c} from the center.`;
        clearTimeout(quiet); quiet = setTimeout(() => { say.textContent = word.textContent; }, 700);
    };
    plane.onMove = (x, y) => { const d = Math.max(1, Math.hypot(x, y)); controls.play({ lx: x / d, ly: y / d }); };
    controls.play({ lx: 0.6, ly: 0.8 });
    controls.on("state", s => draw(s.lx, s.ly));
    draw(0.6, 0.8);
});

/* ── Find a lesson ── */
{
    const form = $("finder"), list = $("lessons");
    if (form && list) {
        const cards = all("[data-bands]", list), groups = all("[data-group]", list), first = +list.dataset.first || 0, more = $("all"), text = new Map(cards.map(c => [c, flat(c.dataset.find)]));
        let open = !first;
        const run = () => {
            const f = new FormData(form), band = f.get("band"), subject = f.get("subject") || "", strand = f.get("strand") || "", words = terms(f.get("q") || "");
            const fit = cards.filter(c => (!band || c.dataset.bands.split(" ").includes(band)) && (!subject || c.dataset.subjects.split(" ").includes(subject)) && (!strand || c.dataset.strand === strand) && words.every(w => holds(text.get(c), w)));
            const plainly = !band && !subject && !strand && !words.length, cut = plainly && !open ? first : fit.length;
            for (const c of cards) c.hidden = true; list.toggleAttribute("data-short", plainly && !open);
            fit.slice(0, cut).forEach(c => { c.hidden = false; }); groups.forEach(g => { g.hidden = !g.querySelector("[data-bands]:not([hidden])"); });
            show(more, cut < fit.length); show($("none"), !fit.length);
            $("found").textContent = fit.length === 1 ? "1 lesson" : `${fit.length} lessons`;
        };
        form.addEventListener("input", run); form.addEventListener("submit", e => e.preventDefault());
        more?.querySelector("button").addEventListener("click", () => { open = true; const next = cards.find(c => c.hidden); run(); next?.querySelector("a").focus({ preventScroll: true }); });
        $("none")?.querySelector("button").addEventListener("click", () => { form.reset(); open = true; run(); });
        // Another page may ask for a grade or a subject: /education/lessons/?grade=6-8&subject=math
        const q = new URLSearchParams(location.search);
        for (const [k, name] of [["grade", "band"], ["subject", "subject"], ["strand", "strand"], ["q", "q"]]) {
            const v = q.get(k), e = form.elements[name];
            if (v && e) { if (e instanceof RadioNodeList) { const r = [...e].find(i => i.value === v); if (r) r.checked = true; } else e.value = v; }
        }
        form.hidden = false; run();
    }
}

/* ── A quiz from a word ── */
near($("paper"), async () => {
    const box = $("paper"), form = $("wordForm"), input = $("wordIn");
    if (!form) return;
    const look = document.createElement("link"); look.rel = "stylesheet"; look.href = "/education/bank/view.css"; document.head.append(look);
    const [{ form: make }, { paper }] = await Promise.all([import("/education/bank/forms.mjs"), import("/education/bank/view.mjs"), new Promise(r => { look.onload = look.onerror = r; })]);
    let mine = 0;
    const run = async () => {
        const n = ++mine, which = new FormData(form).get("form"), made = await make("quiz", "E04", input.value, which === "B" ? "B" : "A");
        if (n !== mine) return;
        const top = box.scrollTop;
        paper(box, made); box.classList.toggle("key", which === "key"); box.scrollTop = top;
        $("wordSay").textContent = `The quiz for the word ${made.code}, ${which === "key" ? "key of form A" : "form " + which}, stands on the page.`;
    };
    let wait = 0;
    form.addEventListener("submit", e => e.preventDefault());
    input.addEventListener("input", () => { clearTimeout(wait); wait = setTimeout(run, 180); });
    all("[name=form]", form).forEach(r => r.addEventListener("change", () => { box.scrollTop = 0; run(); }));
    await run(); form.hidden = false;
});

/* ── The quiz and exam maker ── */
if ($("makeForm")) (async () => {
    const form = $("makeForm"), box = $("makePaper"), at = form.elements, facts = $("mkFacts");
    const WORDS = "maple river copper lantern anchor meadow falcon pepper harbor velvet cedar comet marble cactus ribbon thunder pebble saddle walnut beacon canyon clover ember feather glacier hazel island juniper kettle lemon magnet nickel orchid pretzel quartz rocket saffron timber umbrella violet whistle zipper bamboo candle dolphin engine garden hammer".split(" ");
    const any = n => crypto.getRandomValues(new Uint32Array(1))[0] % n, fresh = () => `${WORDS[any(WORDS.length)]}-${10 + any(90)}`;
    // The address keeps the choice behind its #, which a browser sends to nobody.
    const read = () => {
        const q = new URLSearchParams(location.hash.slice(1)), what = q.has("exam") ? "exam " + q.get("exam") : q.has("quiz") ? "quiz " + q.get("quiz") : "";
        if ([...at.what.options].some(o => o.value === what)) at.what.value = what;
        at.word.value = q.get("word") || at.word.value || fresh();
        for (const [k, name] of [["form", "form"], ["show", "view"]]) { const r = [...at[name]].find(i => i.value === q.get(k)); if (r) r.checked = true; }
        return !!what;
    };
    const keep = () => { const [what, id] = at.what.value.split(" "), q = new URLSearchParams({ [what]: id, word: at.word.value.trim(), form: at.form.value }); if (at.view.value === "key") q.set("show", "key"); history.replaceState(null, "", "#" + q); };
    const asked = read();
    const look = document.createElement("link"); look.rel = "stylesheet"; look.href = "/education/bank/view.css"; document.head.append(look);
    const [{ form: make }, { paper, print, practice }] = await Promise.all([import("/education/bank/forms.mjs"), import("/education/bank/view.mjs"), new Promise(r => { look.onload = look.onerror = r; })]);
    let mine = 0, sheet = null, last = "";
    const run = async () => {
        const n = ++mine, [what, id] = at.what.value.split(" "), made = await make(what, id, at.word.value, at.form.value);
        if (n !== mine) return;
        const top = box.scrollTop, same = last === at.what.value + at.view.value;
        sheet = paper(box, made); box.classList.toggle("key", at.view.value === "key"); box.scrollTop = same ? top : 0; last = at.what.value + at.view.value;
        facts.textContent = `${made.points} points, ${made.minutes} minutes, ${made.count} questions. Form ${made.letter} for the word ${made.code}.`;
    };
    let wait = 0;
    form.addEventListener("submit", e => e.preventDefault());
    form.addEventListener("input", e => { clearTimeout(wait); wait = setTimeout(() => { keep(); run(); }, e.target === at.word ? 220 : 0); });
    at.word.addEventListener("blur", () => { if (!at.word.value.trim()) { at.word.value = fresh(); keep(); run(); } });
    $("mkNew").addEventListener("click", () => { at.word.value = fresh(); keep(); run(); });
    $("mkPrint").addEventListener("click", () => sheet && print(sheet, "form"));
    $("mkKey").addEventListener("click", () => sheet && print(sheet, "key"));
    $("mkLink").addEventListener("click", async e => { keep(); const b = e.currentTarget, say = b.textContent; try { await navigator.clipboard.writeText(location.href); b.textContent = "Copied"; } catch { b.textContent = "The address holds it"; } setTimeout(() => { b.textContent = say; }, 1800); });
    addEventListener("hashchange", () => { if (read()) { run(); $("make").scrollIntoView(); } });
    await run(); form.hidden = false;
    if (asked) $("make").scrollIntoView();
    // Practice with the same questions, further down.
    const pick = $("xpWhat"), place = $("practicePlace");
    show($("practice"), true);
    pick.addEventListener("change", () => practice(place, pick.value, { dark: true }));
    near(place, () => practice(place, pick.value, { dark: true }));
})();

/* ── The standards page ── */
if ($("stForm")) {
    const form = $("stForm"), at = form.elements, say = $("stSay"), sets = all(".st-set"), squeeze = s => s.replace(/[^a-z0-9]/gi, "");
    let rows, wait;
    // What a row can be found by: its words, the code without its dots, and the names of its set and its lessons.
    const read = () => rows ||= sets.flatMap(set => all("tbody tr", set).map(tr => {
        const code = tr.querySelector("th a").textContent, [low, high] = tr.dataset.g.split(" ").map(Number);
        const hay = `${tr.textContent} ${squeeze(code)} ${set.querySelector(".st-name").textContent} ${tr.closest("table").getAttribute("aria-label") || tr.closest(".st-group").querySelector("h2").textContent}`.toLowerCase();
        return { tr, set, low, high, full: !!tr.querySelector(".st-full"), hay, text: flat(hay) };
    }));
    const run = () => {
        const words = at.q.value.toLowerCase().trim().split(/\s+/).filter(Boolean).map(w => /\d/.test(w) ? h => h.hay.includes(w) || h.hay.includes(squeeze(w)) : h => terms(w).every(x => holds(h.text, x))), g = at.grade.value, full = at.fit.value === "full", on = !!(words.length || g || full), left = new Map();
        for (const r of read()) {
            const fits = (!full || r.full) && (!g || (r.low <= +g && r.high >= +g)) && words.every(w => w(r));
            r.tr.hidden = !fits;
            if (fits) left.set(r.set, (left.get(r.set) || 0) + 1);
        }
        const n = [...left.values()].reduce((a, b) => a + b, 0);
        for (const set of sets) {
            const k = left.get(set) || 0, b = set.querySelector(".st-n b");
            b.dataset.all ||= b.textContent;
            b.textContent = on && k < +b.dataset.all ? `${k} of ${b.dataset.all}` : b.dataset.all;
            set.querySelector(".st-n span").hidden = on;
            set.hidden = !k;
            all(".st-group", set).forEach(x => { x.hidden = !x.querySelector("tbody tr:not([hidden])"); });
            set.open = on && k > 0 && n <= 60;
        }
        say.textContent = !on ? "" : n ? `${n} ${n === 1 ? "code fits" : "codes fit"}, in ${left.size} ${left.size === 1 ? "set" : "sets"}.` : "No code fits. Try one word less, or a topic such as angles.";
        const q = new URLSearchParams(); if (words.length) q.set("q", at.q.value.trim()); if (g) q.set("grade", g); if (full) q.set("fit", "full");
        history.replaceState(null, "", (q.size ? "?" + q : location.pathname) + (on ? "" : location.hash));
    };
    const go = () => { const set = document.getElementById(location.hash.slice(1) || "none"); if (set?.matches(".st-set")) { set.open = true; set.scrollIntoView(); } };
    form.addEventListener("input", e => { clearTimeout(wait); wait = setTimeout(run, e.target === at.q ? 160 : 0); });
    form.addEventListener("submit", e => { e.preventDefault(); run(); });
    form.hidden = false;
    const asked = new URLSearchParams(location.search);
    if (asked.size) { at.q.value = asked.get("q") || ""; at.grade.value = asked.get("grade") || ""; if (asked.get("fit") === "full") at.fit.value = "full"; run(); }
    addEventListener("hashchange", go); go();
}

/* ── A plan for one child at home ── */
if ($("hpForm")) {
    const form = $("hpForm"), at = form.elements, box = $("hpWeeks"), sum = $("hpSum"), aside = $("hpOut"), LIST = JSON.parse($("hpData").textContent), BY = Object.fromEntries(LIST.map(l => [l.id, l])), out = new Set(), SPARE = 15;
    const el = (tag, css, ...kids) => { const e = document.createElement(tag); if (css) e.className = css; e.append(...kids.filter(k => k != null && k !== "")); return e; };
    const time = n => [n >= 60 && `${Math.floor(n / 60)} h`, (n % 60 || !n) && `${n % 60} min`].filter(Boolean).join(" "), low = s => s.startsWith("PE") ? s : s[0].toLowerCase() + s.slice(1);
    const count = (n, one, many) => `${n} ${n === 1 ? one : many}`, listed = a => a.length < 2 ? a.join("") : `${a.slice(0, -1).join(", ")} and ${a.at(-1)}`;
    const asked = () => ({ age: +at.age.value, hours: +at.hours.value, weeks: +at.weeks.value, want: all('[name="want"]:checked', form).map(e => e.value), pi: at.pi.checked });

    /** The lessons for this child, each after the one that it builds on. */
    function chosen({ age, want, pi }, all = false) {
        const fits = l => (age >= l.low && age <= l.high || l.first && age > l.high) && (pi || !l.build) && (!want.length || l.areas.some(a => want.includes(a)));
        const take = new Map();
        for (const l of LIST) if (fits(l)) { const before = BY[l.needs]; if (before && !take.has(before.id) && (all || !out.has(l.id))) take.set(before.id, before); take.set(l.id, l); }
        return [...take.values()].filter(l => all || !out.has(l.id));
    }

    /** Puts lessons into weeks. One that is longer than a week goes on at its next step, and one that the weeks can't hold stays out. */
    function fill(lessons, hours, weeks) {
        const most = hours * 60 + SPARE, plan = [], late = [], sumOf = w => w.reduce((n, r) => n + r.min, 0);
        for (const l of lessons) {
            const whole = l.min <= most, days = /^(Days?|Sitting) /.test(l.steps[0][0]);
            const parts = whole ? [["", l.min]] : l.steps.flatMap(([name, n]) => { const k = Math.ceil(n / most), to = i => Math.round(n * i / k / 5) * 5; return k < 2 ? [[name, n]] : Array.from({ length: k }, (_, i) => [`${name}, part ${i + 1}`, to(i + 1) - to(i)]); });
            const added = []; let week = plan.length - 1, used = week < 0 ? 0 : sumOf(plan[week]), done = 0;
            if (week < 0 || used && !whole && !days) { week++; used = 0; }
            for (const [name, n] of parts) {
                if (used + n > most) { week++; used = 0; }
                const seen = Math.round(l.screen * done / l.min / 5) * 5; done += n; used += n;
                const s = Math.round(l.screen * done / l.min / 5) * 5 - seen, last = added.at(-1);
                if (last?.week === week) { last.min += n; last.screen += s; last.names.push(name); } else added.push({ l, week, min: n, screen: s, names: [name], first: !last });
            }
            if (week >= weeks) { late.push(l); continue; }
            added.at(-1).last = true;
            for (const r of added) (plan[r.week] ||= []).push(r);
        }
        return { plan, late };
    }

    /** Day 1, Day 2 and Day 3 are Days 1 to 3. The steps of a lesson keep their names. */
    function named(r) {
        const n = r.names.filter(Boolean), m = n.map(s => /^(Day|Sitting)s? (\d+)(?:(?: and | to )(\d+))?$/.exec(s));
        if (!n.length || !m.every(Boolean)) return listed(n);
        const a = +m[0][2], b = +(m.at(-1)[3] || m.at(-1)[2]);
        return a === b ? `${m[0][1]} ${a}` : `${m[0][1]}s ${a} ${b - a > 1 ? "to" : "and"} ${b}`;
    }

    function row(r, age) {
        const { l } = r, img = el("img"), a = el("a", "", l.title), min = el("span", "hm-min"), leave = el("button", "hp-drop", "Leave out", el("span", "vh", `: ${l.title}`));
        Object.assign(img, { src: `/education/img/rows/${l.pic}-240.avif`, width: 240, height: 135, alt: "", loading: "lazy", decoding: "async" });
        a.href = l.href; min.setAttribute("aria-hidden", "true"); leave.type = "button";
        for (let i = 0; i < Math.max(1, Math.round(r.min / 5)); i++) min.append(el("i", i < Math.round(r.screen / 5) ? "on" : ""));
        leave.addEventListener("click", () => { out.add(l.id); run(true); (aside.querySelector("button:last-child") || form.elements.age).focus({ preventScroll: true }); });
        const child = BY[chosen(asked()).find(x => x.needs === l.id)?.id], part = named(r);
        const note = !r.first ? "" : age <= l.high ? "" : child && l.id !== "C01" ? `A first step for ${child.title}.` : "A first step. Later lessons build on it.";
        return el("li", "hp-row", img, el("div", "hp-what", a, el("p", "", [part, part ? low(l.count) : l.count].filter(Boolean).join(", ")), note && el("p", "", note)), el("div", "hp-time", min, el("span", "", `${r.min} min`), r.first ? leave : null));
    }

    let now = null;
    function run(keep = false) {
        const q = asked(), lessons = chosen(q), { plan, late } = fill(lessons, q.hours, q.weeks), rows = plan.flat(), total = rows.reduce((n, r) => n + r.min, 0), screen = rows.reduce((n, r) => n + r.screen, 0);
        const by = {}; for (const r of rows) { const k = r.l.count.split(/ and | or /)[0]; by[k] = (by[k] || 0) + r.min; }
        const later = LIST.length && Array.from({ length: 18 - q.age }, (_, i) => q.age + 1 + i).map(age => [age, chosen({ ...q, age }, true).filter(l => !chosen(q, true).includes(l)).length]).find(([, n]) => n);
        now = { q, plan };
        box.classList.add("by-week");
        box.replaceChildren(...plan.map((w, i) => { const min = w.reduce((n, r) => n + r.min, 0); return el("section", "hp-week", el("h3", "", `Week ${i + 1}`, w.length > 1 ? el("span", "", time(min)) : null), el("ul", "", ...w.map(r => row(r, q.age)))); }));
        const b = el("b", "", `${count(plan.length, "week", "weeks")}, ${time(total)}`), more = [];
        if (!rows.length) sum.replaceChildren(out.size ? "You have left out every lesson for this age." : `None of our lessons for age ${q.age} is about ${q.want.length > 1 ? "these subjects" : "this subject"}. Pick another one, or none for all of them.`);
        else {
            if (late.length) more.push(`There ${late.length === 1 ? "is one more lesson" : `are ${late.length} more lessons`} for age ${q.age}. Add weeks or hours to fit ${late.length === 1 ? "it" : "them"} in.`);
            else if (plan.length < q.weeks) more.push(`${["That is", "In this subject that is"][q.want.length] || "In these subjects that is"} every lesson that we have for age ${q.age}${later ? `. At ${later[0]} there ${later[1] === 1 ? "is one" : `are ${later[1]}`} more` : ""}.`);
            sum.replaceChildren(b, `, about ${time(screen)} of it on a screen.`, el("span", "", `${listed(Object.entries(by).sort((a, c) => c[1] - a[1]).map(([k, n], i) => `${i ? low(k) : k} ${time(n)}`))}. ${more.join(" ")}`));
        }
        show($("hpDo"), rows.length); show(aside, out.size);
        aside.replaceChildren("Left out, press one to put it back:", ...[...out].map(i => { const e = el("button", "", BY[i].title); e.type = "button"; e.addEventListener("click", () => { out.delete(i); run(true); form.elements.age.focus({ preventScroll: true }); }); return e; }));
        if (keep) history.replaceState(null, "", "#" + [`age=${q.age}`, `hours=${q.hours}`, `weeks=${q.weeks}`, q.want.length && `want=${q.want.join("+")}`, q.pi && "pi=1", out.size && `not=${[...out].join("+")}`].filter(Boolean).join("&"));
        show($("hpKeep"), rows.length && location.hash.includes("age="));
    }
    /** An address that ends in a plan opens that plan. */
    function read() {
        const m = Object.fromEntries(location.hash.slice(1).split("&").map(s => s.split("="))); if (!m.age) return false;
        const pick = (name, v) => { for (const e of all(`[name="${name}"]`, form)) if (e.type === "radio") e.checked = e.value === v || e.checked && !all(`[name="${name}"]`, form).some(x => x.value === v); };
        if (all("option", at.age).some(o => o.value === m.age)) at.age.value = m.age;
        pick("hours", m.hours); pick("weeks", m.weeks); at.pi.checked = m.pi === "1";
        const want = (m.want || "").split("+"); for (const e of all('[name="want"]', form)) e.checked = want.includes(e.value);
        out.clear(); for (const i of (m.not || "").split("+")) if (BY[i]) out.add(i);
        return true;
    }
    form.addEventListener("submit", e => e.preventDefault());
    form.addEventListener("change", () => run(true));
    addEventListener("hashchange", () => { if (read()) run(); });
    const there = read(); show(form, true); run(); if (there) $("plan").scrollIntoView({ behavior: "instant" });

    const lines = () => now.plan.flatMap((w, i) => w.map(r => ({ week: i + 1, r, part: named(r), did: r.last ? r.l.did : "", kept: r.last ? r.l.kept : "" })));
    $("hpPrint").addEventListener("click", () => {
        const cell = (tag, ...k) => el(tag, "", ...k), head = ["Week", "Date", "Lesson", "Counts for", "Planned", "Took", "What your child did", "What we kept"];
        $("hpPaper").replaceChildren(el("h2", "", "Learning plan and log"), el("p", "hp-who", el("span", "", "Child"), el("i"), el("span", "", "School year"), el("i")),
            el("table", "", el("thead", "", el("tr", "", ...head.map(h => { const e = cell("th", h); e.scope = "col"; return e; }))),
                el("tbody", "", ...lines().map(({ week, r, part, did, kept }) => el("tr", "", cell("td", `${week}`), cell("td"), el("td", "", el("b", "", r.l.title), part && el("br"), part), cell("td", r.l.count), cell("td", `${r.min} min`), cell("td"), cell("td", did), cell("td", kept))))),
            el("p", "", "Fill in the date and the time when a lesson is done. The words under \u201cWhat your child did\u201d come from its home guide, so change what was different. padforge.org/education/homeschool"));
        document.documentElement.classList.add("only-plan"); print();
    });
    addEventListener("afterprint", () => document.documentElement.classList.remove("only-plan"));
    $("hpSave").addEventListener("click", () => {
        const q = s => /[",\n]/.test(s) ? `"${String(s).replaceAll('"', '""')}"` : s, rows = [["Week", "Date", "Lesson", "Part", "Counts for", "Minutes planned", "About how many on a screen", "Minutes it took", "What your child did", "What we kept", "Home guide"],
            ...lines().map(({ week, r, part, did, kept }) => [week, "", r.l.title, part, r.l.count, r.min, r.screen, "", did, kept, new URL(r.l.href, "https://padforge.org").href])];
        const a = el("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + rows.map(l => l.map(q).join(",")).join("\r\n")], { type: "text/csv" })); a.download = `learning-plan-age-${now.q.age}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    });
}

/* ── The Raspberry Pi lessons ── */
if ($("beArt")) {
    const art = $("beArt"), key = $("bePress"), chain = $("beChain"), say = $("beSay"); let down = 0, timer = 0;
    const set = on => {
        clearTimeout(timer); art.classList.toggle("on", on); chain.classList.toggle("on", on); key.setAttribute("aria-pressed", on);
        if (on) { down = performance.now(); art.classList.add("used"); say.textContent = "The foil closes the gap. Pin 11 reads 0. The program presses A, and the PC sees it."; } else say.textContent = "The gap is open again.";
    };
    const up = () => { const left = 260 - (performance.now() - down); if (left > 0) timer = setTimeout(set, left, false); else set(false); };        // a short tap is long enough to see
    key.hidden = false;
    key.addEventListener("pointerdown", e => { if (e.button) return; try { key.setPointerCapture(e.pointerId); } catch {} set(true); });
    for (const n of ["pointerup", "pointercancel"]) key.addEventListener(n, () => key.getAttribute("aria-pressed") === "true" && up());
    key.addEventListener("keydown", e => { if ((e.key === " " || e.key === "Enter") && !e.repeat) { e.preventDefault(); set(true); } });
    key.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") up(); });
    key.addEventListener("blur", () => key.getAttribute("aria-pressed") === "true" && up());
    key.addEventListener("click", e => { if (!e.detail && key.getAttribute("aria-pressed") === "false") { set(true); timer = setTimeout(set, 1200, false); } });      // a screen reader's press
    key.addEventListener("contextmenu", e => e.preventDefault());

    // The shopping list.
    const form = $("beForm"), at = form.elements, list = $("beList"), [title, rows] = list.children, prices = JSON.parse($("bePrices").textContent), done = $("beDone"), copy = $("beCopy");
    const money = n => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }), WORDS = " one two three four five six seven eight nine ten eleven twelve".split(" ");
    let text = "";
    const count = () => {
        const n = Math.min(99, Math.max(1, Math.round(+at.n.value) || 6)), own = at.own.value === "1", stick = at.stick.checked, some = { pi: own ? 0 : n, each: n, wires: Math.ceil((stick ? 10 : 6) * n / 20), one: 1, stick: stick ? n : 0, board: stick ? Math.ceil(n / 2) : 0 };
        const who = `${WORDS[n] || n} team${n === 1 ? "" : "s"}`, lines = prices.map(([one, many, price, url, kind]) => [some[kind], some[kind] === 1 ? one : many, price, url]).filter(l => l[0]), sum = lines.reduce((s, l) => s + l[0] * l[2], 0);
        title.textContent = `For ${who} that ${n === 1 ? "has a Raspberry Pi" : "have Raspberry Pis"}`; if (!own) title.textContent = `For ${who}, with ${n === 1 ? "a new Raspberry Pi" : "new Raspberry Pis"}`;
        rows.replaceChildren(...lines.map(([k, name, price, url]) => { const d = document.createElement("div"), t = document.createElement("dt"), a = document.createElement("a"), v = document.createElement("dd"); a.href = url; a.textContent = name; t.append(`${k} × `, a); v.textContent = money(k * price); d.append(t, v); return d; }),
            (() => { const d = document.createElement("div"), t = document.createElement("dt"), v = document.createElement("dd"); d.className = "hb-sum"; t.textContent = "Together"; v.textContent = money(sum); d.append(t, v); return d; })());
        text = [title.textContent, "", ...lines.map(([k, name, price, url]) => `${k} x ${name}: ${money(k * price)}  ${url}`), `Together: ${money(sum)}`, "", "Prices of December 29 and 30, 2026, before tax and shipping.", "The lessons: https://padforge.org/embedded/education/"].join("\n"); done.textContent = "";
    };
    form.hidden = false; form.addEventListener("input", count); form.addEventListener("submit", e => e.preventDefault()); count();
    const copied = async (what, button, status) => { const was = button.textContent; try { await navigator.clipboard.writeText(what); button.textContent = "Copied"; status.textContent = "Copied."; } catch { button.textContent = "Select and copy it"; status.textContent = "This browser doesn’t allow copying. Select the text and copy it."; } setTimeout(() => { button.textContent = was; }, 2200); };
    copy.addEventListener("click", () => copied(text, copy, done));

    // The lines for the terminal, with the names that the teacher chose. Only letters, digits, - and _ get into them.
    const names = $("beNames"), host = $("beHost"), user = $("beUser");
    const line = () => { const at = `${user.value.replace(/[^\w-]/g, "") || "pi"}@${host.value.replace(/\.local$/i, "").replace(/[^a-z0-9-]/gi, "") || "foil1"}.local`; $("beCode1").textContent = "ssh " + at; $("beCode3").textContent = `scp class.tar.gz ${at}:`; };
    names.hidden = false; names.addEventListener("input", line); names.addEventListener("submit", e => e.preventDefault()); line();
    for (const b of all(".be-copies button")) b.addEventListener("click", () => copied($(b.dataset.copy).textContent + "\n", b, $("beCopied")));
    document.querySelector(".be-copies").hidden = false;

    const only = $("itPrint"); only.parentElement.hidden = false;
    only.addEventListener("click", () => { document.documentElement.classList.add("only-it"); addEventListener("afterprint", () => document.documentElement.classList.remove("only-it"), { once: true }); print(); });
}

/* ── The research desk ── */
{
    const box = $("rdPairs");
    if (box) {
        // One pair of papers at a time. The answer opens after the choice.
        const SAY = { both: "Both can be right", one: "One is wrong", open: "These two can’t settle it" };
        const list = all(".rd-pair", box), foot = $("rdFoot"), next = $("rdNext"), count = $("rdCount");
        let at = 0, good = 0;
        const go = (n, focus) => {
            at = n; list.forEach((li, i) => show(li, i === at));
            count.textContent = ""; show(foot, false);
            const ask = list[at].querySelector(".rd-ask"), why = list[at].querySelector(".rd-why");
            why.replaceChildren(); for (const b of ask.children) { b.disabled = false; b.className = ""; }
            if (focus) ask.firstElementChild.focus({ preventScroll: true });
        };
        for (const li of list) {
            const key = li.querySelector(".rd-key"), ask = document.createElement("div"), why = document.createElement("div");
            ask.className = "rd-ask"; why.className = "rd-why"; why.setAttribute("role", "status");
            for (const [k, words] of Object.entries(SAY)) {
                const b = document.createElement("button"); b.type = "button"; b.textContent = words; b.value = k; ask.append(b);
            }
            ask.addEventListener("click", e => {
                const b = e.target.closest("button"); if (!b) return;
                const right = b.value === li.dataset.right; good += right;
                for (const x of ask.children) { x.disabled = true; if (x.value === li.dataset.right) x.className = "good"; else if (x === b) x.className = "off"; }
                why.replaceChildren(...[...key.querySelectorAll("div > p")].map(p => p.cloneNode(true)));
                const last = at === list.length - 1;
                count.textContent = last ? `You got ${good === list.length ? `all ${list.length}` : `${good} of ${list.length}`}.` : "";
                next.textContent = last ? "Start again" : "Next two papers"; show(foot, true); next.focus({ preventScroll: true });
            });
            key.hidden = true; key.after(ask, why);
        }
        next.addEventListener("click", () => { const last = at === list.length - 1; if (last) good = 0; go(last ? 0 : at + 1, true); });
        go(0);
        // On paper all six stand with their answers.
        addEventListener("beforeprint", () => { list.forEach(li => { show(li, true); li.querySelector(".rd-key").open = true; }); all(".rd-group, .rd-forms .fold").forEach(d => { d.dataset.was = d.open ? 1 : ""; d.open = true; }); });
        addEventListener("afterprint", () => { list.forEach((li, i) => show(li, i === at)); all(".rd-group, .rd-forms .fold").forEach(d => d.open = !!d.dataset.was); });
    }

    const paper = $("rdPrint");
    if (paper) {
        show(paper.parentElement, true);
        paper.addEventListener("click", () => { const c = document.documentElement.classList; c.add("only-desk"); addEventListener("afterprint", () => c.remove("only-desk"), { once: true }); print(); });
    }

    const form = $("rdForm");
    if (form) {
        const groups = all(".rd-group"), rows = all("#rdPlaces li"), hits = $("rdHits");
        const texts = rows.map(r => flat(r.dataset.find)), first = groups.map(g => g.open);
        const look = () => {
            const want = terms(form.q.value), print = form.use.value === "print", on = want.length > 0 || print;
            let n = 0;
            rows.forEach((r, i) => { const yes = (!print || r.dataset.use !== "link") && want.every(w => holds(texts[i], w)); show(r, yes); n += yes; });
            groups.forEach((g, i) => { const k = all("li", g).filter(r => !r.hidden).length; show(g, k > 0); g.open = on ? k > 0 : first[i]; g.querySelector("summary span").textContent = k; });
            hits.textContent = !on ? "" : n ? `${n} ${n === 1 ? "place" : "places"}` : "No place has all of these words. Try one word less.";
        };
        form.addEventListener("submit", e => { e.preventDefault(); look(); });
        form.addEventListener("input", look); show(form, true);
        if (form.q.value || form.use.value) look();
    }

    const parts = $("rdParts"), forms = $("rdForms");
    if (parts) {
        parts.addEventListener("change", e => forms.dataset.show = e.target.value);
        show(parts, true);
        // A copy keeps the italics where the program that receives it can show them.
        for (const row of all("dl > div", forms)) {
            const b = document.createElement("button"), dd = row.querySelector("dd"); b.type = "button"; b.textContent = "Copy";
            b.setAttribute("aria-label", `Copy the ${row.querySelector("dt").textContent} form`);
            b.addEventListener("click", async () => {
                const plain = dd.textContent, rich = dd.innerHTML.replace(/<\/?span[^>]*>|<wbr>/g, "");
                try {
                    if (window.ClipboardItem) await navigator.clipboard.write([new ClipboardItem({ "text/plain": new Blob([plain], { type: "text/plain" }), "text/html": new Blob([rich], { type: "text/html" }) })]);
                    else await navigator.clipboard.writeText(plain);
                    b.textContent = "Copied";
                } catch { b.textContent = "Select it by hand"; }
                setTimeout(() => b.textContent = "Copy", 1800);
            });
            const cell = document.createElement("dd"); cell.className = "rd-copy"; cell.append(b); row.append(cell);
        }
    }
}

/* ── The album ── */
{
    const wall = $("abWall");
    if (wall) {
        // A kind of number lights the controllers that send it and names the part.
        const form = $("abKinds"), say = $("abSay"), items = all("li", wall), first = say.textContent;
        const WORDS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen"];
        const pick = () => {
            const on = form.querySelector("input:checked"), k = on.value; let n = 0;
            if (k) wall.dataset.show = k; else delete wall.dataset.show;
            for (const li of items) {
                const yes = !!k && li.dataset.kinds.split(" ").includes(k); n += yes;
                li.classList.toggle("on", yes); li.querySelector(".ab-part").textContent = yes ? li.dataset[k] : "";
            }
            const b = document.createElement("b"); b.textContent = on.dataset.say || "";
            say.replaceChildren(...(k ? [b, ` ${WORDS[n]} of the sixteen send it.`] : [first]));
        };
        form.addEventListener("change", pick); show(form, true); pick();

        const c = document.documentElement.classList;
        const paper = (button, name) => { show(button.parentElement, true); button.addEventListener("click", () => { c.add(name); addEventListener("afterprint", () => c.remove(name), { once: true }); print(); }); };
        paper($("abPrint"), "only-cards"); paper($("abMinePrint"), "only-mine"); paper($("abSigns"), "only-signs");

        // Which one is talking? One round at a time, the lines come in one by one.
        const box = $("abRounds"), list = all(".ab-round", box), foot = $("abFoot"), why = $("abWhy"), count = $("abCount"), next = $("abNext");
        let at = 0, good = 0, timer = 0, seen = false;
        const run = () => {
            clearInterval(timer);
            const rows = all("tbody tr", list[at]); if (!moves) return;
            rows.forEach(r => { r.className = "wait"; }); let i = 0;
            timer = setInterval(() => { rows[i].className = "new"; if (++i === rows.length) clearInterval(timer); }, 420);
        };
        const go = (n, focus) => {
            at = n; list.forEach((li, i) => show(li, i === at)); show(foot, false);
            const li = list[at]; li.querySelector("thead")?.remove(); for (const b of all("button", li)) { b.disabled = false; b.className = ""; }
            if (seen) run(); if (focus) li.querySelector("button").focus({ preventScroll: true });
        };
        const answer = (li, b) => {
            const right = b.parentElement.dataset.id === li.dataset.right; good += right;
            for (const x of all("button", li)) { x.disabled = true; if (x.parentElement.dataset.id === li.dataset.right) x.className = "good"; else if (x === b) x.className = "off"; }
            clearInterval(timer); all("tbody tr", li).forEach(r => { r.className = ""; });
            const head = document.createElement("thead"), row = head.insertRow();
            for (const h of li.dataset.heads.split("|")) { const th = document.createElement("th"); th.scope = "col"; th.textContent = h; row.append(th); }
            li.querySelector("table").prepend(head);
            why.replaceChildren(...li.querySelector(".ab-why div > p").cloneNode(true).childNodes);
            const last = at === list.length - 1;
            count.textContent = last ? `You got ${good === list.length ? `all ${list.length}` : `${good} of ${list.length}`}.` : `${at + 1} of ${list.length}`;
            next.textContent = last ? "Start again" : "Next one"; show(foot, true); next.focus({ preventScroll: true });
        };
        why.setAttribute("role", "status");
        for (const li of list) {
            for (const o of all(".ab-pick li", li)) { const b = document.createElement("button"); b.type = "button"; b.append(...o.childNodes); o.append(b); b.addEventListener("click", () => answer(li, b)); }
            show(li.querySelector(".ab-why"), false);
        }
        next.addEventListener("click", () => { const last = at === list.length - 1; if (last) good = 0; go(last ? 0 : at + 1, true); });
        go(0);
        // The first lines wait until somebody looks at them.
        if (moves) all("tbody tr", list[0]).forEach(r => { r.className = "wait"; });
        const eye = new IntersectionObserver(e => { if (e.some(x => x.isIntersecting)) { eye.disconnect(); seen = true; run(); } }, { threshold: 0.35 });
        eye.observe(box);

        // A card of one's own. The picture is only shown here, it goes nowhere.
        const file = $("abFile"), img = $("abImg"), mine = $("abMine");
        show(file.parentElement, true);
        const grow = t => { t.style.height = "auto"; t.style.height = `${t.scrollHeight + 2}px`; };
        if (!CSS.supports("field-sizing", "content")) for (const t of all("textarea", mine)) t.addEventListener("input", () => grow(t));
        file.addEventListener("change", () => { const f = file.files[0]; if (img.src) URL.revokeObjectURL(img.src); if (f) { img.src = URL.createObjectURL(f); img.alt = "Your picture"; } else img.removeAttribute("src"); show(img, !!f); });
        mine.addEventListener("reset", () => { if (img.src) URL.revokeObjectURL(img.src); img.removeAttribute("src"); show(img, false); });
        mine.addEventListener("submit", e => e.preventDefault());
    }
}

/* ── The timeline of controllers ── */
if (document.querySelector(".tl")) {
    const root = document.querySelector(".hi-story"), stage = $("years"), range = $("hiRange"), ticks = $("hiTicks"), pic = $("hiPic"), year = $("hiYear");
    const stops = all(".tl").map(e => ({ e, at: +e.dataset.at, hand: e.classList.contains("tl-hand") })).sort((a, b) => a.at - b.at || b.hand - a.hand);
    const from = +range.min, wide = +range.max - from, share = at => (at - from) / wide * 100 + "%";
    const says = (s, q) => s.e.querySelector(q)?.textContent.trim() ?? "";
    // One step for each date: what came out for the hand and for the program on the same day stands on the stage together.
    const steps = stops.reduce((l, s) => { const t = l.at(-1); if (t && t.at === s.at && !t.all.some(x => x.hand === s.hand)) t.all.push(s); else l.push({ at: s.at, all: [s] }); return l; }, []);
    let i = -1, shown = {}, timer = 0;

    for (const s of stops) { s.tick = document.createElement("i"); s.tick.className = s.hand ? "h" : "p"; s.tick.style.left = share(s.at); ticks.append(s.tick); }
    for (let y = 1960; y <= 2020; y += 10) { const b = document.createElement("b"); b.textContent = y; b.style.left = share(y); ticks.append(b); }

    // The words of a card stand on the stage too, with a heading of the right rank.
    const copy = (s, box) => {
        const say = s.e.querySelector(".tl-say").cloneNode(true), name = document.createElement("h3");
        name.textContent = says(s, "h5");
        say.querySelector("h5").replaceWith(name);
        if (!s.hand) { const when = document.createElement("p"); when.className = "tl-when"; when.textContent = says(s, ".tl-year"); name.after(when); }
        box.replaceChildren(say);
    };
    const put = (k, back) => {
        k = Math.max(0, Math.min(steps.length - 1, k));
        if (k !== i) {
            stage.style.setProperty("--way", k < i ? -1 : 1);
            if (i >= 0) for (const s of steps[i].all) s.tick.classList.remove("on");
            i = k;
            const now = steps[i], past = steps.slice(0, k + 1).flatMap(s => s.all), hand = past.findLast(s => s.hand) ?? stops.find(s => s.hand), prog = past.findLast(s => !s.hand) ?? stops.find(s => !s.hand);
            if (shown.hand !== hand) {
                copy(hand, $("hiHand"));
                const img = hand.e.querySelector("img")?.cloneNode();
                if (img) { img.loading = "eager"; img.sizes = "(max-width: 1100px) 90vw, 620px"; img.alt = says(hand, "h5"); }
                pic.replaceChildren(...(img ? [img] : []));
                year.classList.toggle("bare", !img);
            }
            if (shown.prog !== prog) copy(prog, $("hiProg"));
            shown = { hand, prog };
            for (const s of now.all) s.tick.classList.add("on");
            year.textContent = Math.floor(now.at);
            range.setAttribute("aria-valuetext", `${Math.floor(now.at)}. ${now.all.map(s => `${s.hand ? "In the hand" : "In the program"}: ${says(s, "h5")}. ${says(s, ".tl-new")}`).join(" ")}`);
            $("hiBack").disabled = !i; $("hiNext").disabled = i === steps.length - 1;
        }
        if (!back) range.value = steps[i].at;
    };
    const halt = () => { clearTimeout(timer); timer = 0; $("hiPlay").textContent = "Play"; };
    const step = () => { put(i + 1); if (i < steps.length - 1) timer = setTimeout(step, 3600); else halt(); };
    $("hiPlay").onclick = () => { if (timer) return halt(); if (i === steps.length - 1) put(0); $("hiPlay").textContent = "Stop"; timer = setTimeout(step, 1200); };
    $("hiBack").onclick = () => { halt(); put(i - 1); };
    $("hiNext").onclick = () => { halt(); put(i + 1); };
    range.addEventListener("input", () => { halt(); const v = +range.value; put(steps.reduce((best, s, k) => Math.abs(s.at - v) < Math.abs(steps[best].at - v) ? k : best, 0), true); });
    range.addEventListener("change", () => put(i));
    range.addEventListener("keydown", e => {
        const k = { ArrowRight: i + 1, ArrowUp: i + 1, ArrowLeft: i - 1, ArrowDown: i - 1, PageUp: i + 8, PageDown: i - 8, Home: 0, End: steps.length - 1 }[e.key];
        if (k !== undefined) { e.preventDefault(); halt(); put(k); }
    });
    new IntersectionObserver(s => { if (!s.at(-1).isIntersecting && timer) halt(); }).observe(stage);
    show(stage, true);
    put(0);
    document.querySelector('.fr-say a[href="#story"]').href = "#years";

    // The list for children who don't read yet, and the list on paper.
    show(document.querySelector(".hi-tools"), true);
    $("hiShow").addEventListener("change", e => root.classList.toggle("hi-few", e.target.value === "few"));
    $("hiPrint").onclick = () => { all("img", root).forEach(x => x.loading = "eager"); Promise.all(all("img", root).map(x => x.decode().catch(() => 0))).then(() => print()); };
    addEventListener("beforeprint", () => all("img", root).forEach(x => x.loading = "eager"));

    // Which one came first? Five pictures by chance, whose years lie far enough apart.
    const row = $("hfRow"), said = $("hfSay"), pool = stops.filter(s => s.hand && s.e.querySelector("img") && !/ of (19|20)\d\d/.test(says(s, "h5")));
    let five = [], order = [];
    const deal = () => {
        const gap = +document.querySelector('[name="hfGap"]:checked').value;
        five = [];
        for (let n = 0; five.length < 5 && n < 400; n++) {
            five = [];
            for (const s of [...pool].sort(() => Math.random() - 0.5)) if (five.length < 5 && five.every(x => Math.abs(x.at - s.at) >= gap)) five.push(s);
        }
        order = [];
        row.replaceChildren(...five.map(s => {
            const li = document.createElement("li"), b = document.createElement("button"), img = s.e.querySelector("img").cloneNode(), n = document.createElement("span"), words = document.createElement("span");
            b.type = "button"; n.className = "n"; n.setAttribute("aria-hidden", "true"); img.loading = "eager"; img.sizes = "260px";
            words.append(says(s, "h5"), document.createElement("small"));
            b.append(img, words, n); li.append(b); s.b = b;
            b.onclick = () => press(s);
            return li;
        }));
        said.textContent = "";
    };
    const press = s => {
        const at = order.indexOf(s);
        if (at >= 0) order.splice(at, 1); else order.push(s);
        for (const x of five) { const n = order.indexOf(x) + 1; x.b.querySelector(".n").textContent = n || ""; x.b.setAttribute("aria-pressed", n > 0); x.b.querySelector("small").textContent = n ? `Number ${n}` : ""; }
        if (order.length < 5) { said.textContent = order.length ? `${5 - order.length} to go. Press one again to take it back.` : ""; return; }
        const right = [...five].sort((a, b) => a.at - b.at), good = order.filter((x, k) => x === right[k]).length;
        for (const x of five) { const ok = order.indexOf(x) === right.indexOf(x); x.b.disabled = true; x.b.classList.add(ok ? "good" : "off"); x.b.querySelector("small").textContent = `${Math.floor(x.at)}, ${ok ? "right" : `number ${right.indexOf(x) + 1}`}`; }
        said.textContent = good === 5 ? "All five are in the right place." : `${good ? `${good} of 5 ${good === 1 ? "is" : "are"} in the right place.` : "None is in its place yet."} The right order: ${right.map(x => `${says(x, "h5")} ${Math.floor(x.at)}`).join(", ")}.`;
        $("hfMore").focus({ preventScroll: true });
    };
    if (pool.length > 6) { show($("first"), true); deal(); $("hfMore").onclick = () => { deal(); row.querySelector("button").focus({ preventScroll: true }); }; $("hfGap").addEventListener("change", deal); }
}

/* ── Pages for single readers ── */
if (document.querySelector(".fr-page")) {
    // A letter or a text for a syllabus: the button copies its words.
    for (const b of all("button[data-note]")) {
        const words = $(b.dataset.note), box = b.parentElement, say = box.nextElementSibling, was = b.textContent;
        box.hidden = false;
        b.addEventListener("click", async () => {
            const text = all("p, li", words).map(e => (e.tagName === "LI" ? "• " : "") + e.innerText.trim()).join("\n\n").replace(/(• .*)\n\n(?=• )/g, "$1\n");
            try { await navigator.clipboard.writeText(text); b.textContent = "Copied"; say.textContent = "Copied."; }
            catch { b.textContent = "Select and copy it"; say.textContent = "This browser doesn’t allow copying. Select the text and copy it."; }
            setTimeout(() => { b.textContent = was; }, 2200);
        });
    }

    // Tabs from a list of sections, each with its heading. The address opens one of them: …/high-school/#physics
    const tabs = $("hsTabs");
    if (tabs) {
        const parts = [...tabs.children], list = document.createElement("div"), names = [];
        list.className = "hs-list"; list.setAttribute("role", "tablist"); list.setAttribute("aria-labelledby", "hc-h");
        const pick = (i, focus) => { parts.forEach((p, k) => { p.hidden = k !== i; names[k].setAttribute("aria-selected", k === i); names[k].tabIndex = k === i ? 0 : -1; }); if (focus) names[i].focus(); };
        parts.forEach((p, i) => {
            const b = document.createElement("button"); b.type = "button"; b.className = "hs-tab"; b.id = `${p.id}-tab`; b.textContent = p.querySelector("h3").textContent;
            b.setAttribute("role", "tab"); b.setAttribute("aria-controls", p.id); p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", b.id);
            b.addEventListener("click", () => { pick(i); history.replaceState(null, "", `#${p.id}`); }); names.push(b); list.append(b);
        });
        list.addEventListener("keydown", e => {
            const i = names.indexOf(document.activeElement), n = names.length, to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: n - 1 }[e.key];
            if (i < 0 || to === undefined) return; e.preventDefault(); pick((to + n) % n, true);
        });
        const upright = matchMedia("(min-width: 901px)"), turn = () => list.setAttribute("aria-orientation", upright.matches ? "vertical" : "horizontal"); upright.addEventListener("change", turn); turn();
        tabs.prepend(list); tabs.classList.add("on");
        const asked = () => { const i = parts.findIndex(p => `#${p.id}` === location.hash); if (i >= 0) { pick(i); $("courses").scrollIntoView({ block: "start" }); } return i >= 0; };
        if (!asked()) pick(0); addEventListener("hashchange", asked);
    }

    // The lean of the tilt lab, drawn by the lab's own code on a table as wide as the page.
    near($("hsLean"), async () => {
        const [{ drawLean, fit, onPicture }, { colors, sharpCanvas }] = await Promise.all([import("/education/labs/tilt/scene.js"), import("/education/labs/lib/look.js")]);
        const box = $("hsLean"), form = $("hsForm"), bar = form.elements.tilt, sum = $("hsSum"), say = $("hsSay"), beside = matchMedia("(min-width: 1181px)"), two = v => v.toFixed(2);
        const parts = () => { const t = bar.value * Math.PI / 180; return [Math.sin(t), Math.cos(t)]; };
        const still = box.querySelector("picture"); let quiet = 0;
        const ask = sharpCanvas(box, (g, w, h) => {
            const c = colors(), W = beside.matches ? w * 0.56 : w, { k, y } = fit(W, h, 160), [along, across] = parts(), a = +bar.value;
            const wood = g.createLinearGradient(0, y, 0, y + 30 * k); wood.addColorStop(0, "#1a2331"); wood.addColorStop(1, c.ground);
            g.fillStyle = wood; g.fillRect(0, y, w, 30 * k); g.fillStyle = c.axis; g.fillRect(0, Math.round(y) - 1, w, 2);
            drawLean(g, W, h, { ...c, field: c.ground }, { L: 160, lean: a, body: "controller", read: { along, across, total: 1 }, gravity: false, parts: true, angles: true, books: `${a}°`, height: null, length: null });
        });
        const put = () => {
            const [along, across] = parts().map(two), angle = Math.round(Math.atan2(along, across) * 180 / Math.PI), [b, d] = sum.querySelectorAll("b");
            b.textContent = along; d.textContent = across; sum.querySelector("strong").textContent = `${angle}°`; bar.style.setProperty("--at", bar.value / bar.max); bar.setAttribute("aria-valuetext", `${bar.value} degrees`);
            clearTimeout(quiet); quiet = setTimeout(() => { say.textContent = `Along the board ${along} g, across it ${across} g. The angle is ${angle} degrees.`; }, 700); ask();
        };
        onPicture(() => { still.hidden = true; ask(); }); bar.addEventListener("input", put); beside.addEventListener("change", ask); form.addEventListener("submit", e => e.preventDefault());
        form.hidden = false; box.setAttribute("role", "img"); box.setAttribute("aria-label", still.querySelector("img").alt.split(".")[0] + "."); put(); clearTimeout(quiet);
    });

    // A homework text for the chosen lesson.
    if ($("coTasks")) {
        const rows = JSON.parse($("coTasks").textContent), form = $("coForm"), pick = form.elements.lesson, paper = $("task"), at = k => paper.querySelector(`[data-t="${k}"]`), say = form.parentElement.querySelector("[role=status]");
        const fill = () => {
            const t = rows.find(r => r.id === pick.value);
            at("title").firstElementChild.textContent = `Homework: ${t.title}`; at("question").textContent = t.question; at("minutes").textContent = t.minutes;
            for (const k of ["lab", "pdf", "word"]) at(k).href = at(k).textContent = t[k];
            at("goals").replaceChildren(...t.goals.map(g => { const li = document.createElement("li"); li.textContent = g; return li; }));
        };
        pick.addEventListener("change", () => { fill(); say.textContent = `The homework is now ${pick.selectedOptions[0].textContent}.`; });
        form.addEventListener("submit", e => e.preventDefault()); form.hidden = false; fill();
    }

    // One switch: the first press lets the light walk, the next one picks what is lit.
    if ($("spArt")) {
        const art = $("spArt"), key = $("spPress"), form = $("spForm"), out = $("spOut"), rings = [...$("spRings").children]; let at = -1, walk = 0, left = 0, up = 0;
        const light = (i, css) => rings.forEach((r, k) => r.setAttribute("class", k === i ? css : "")), tell = (words, hit) => { out.textContent = words; out.classList.toggle("picked", !!hit); };
        const step = () => { if (!left--) { clearInterval(walk); walk = 0; light(-1); return tell("Press to start again"); } at = (at + 1) % rings.length; light(at, "on"); tell(rings[at].dataset.name); };
        const go = () => { clearInterval(walk); walk = setInterval(step, form.elements.pace.value * 1000); };
        const press = () => {
            art.classList.add("used", "on"); clearTimeout(up); up = setTimeout(() => art.classList.remove("on"), 240);
            if (walk) { clearInterval(walk); walk = 0; light(at, "hit"); tell(`You pressed ${rings[at].dataset.name}`, true); } else { at = -1; left = 24; step(); go(); }
        };
        key.addEventListener("pointerdown", e => { if (!e.button) press(); });
        key.addEventListener("click", e => { if (!e.detail) press(); });                         // the space bar, Enter and a screen reader's press
        key.addEventListener("contextmenu", e => e.preventDefault()); form.addEventListener("submit", e => e.preventDefault());
        form.addEventListener("change", () => walk && go()); form.hidden = key.hidden = false;
        const only = $("spPrint"); only.parentElement.hidden = false;
        only.addEventListener("click", () => { const c = document.documentElement.classList; c.add("only-log"); addEventListener("afterprint", () => c.remove("only-log"), { once: true }); print(); });
    }

    // Five presses, one letter: each press keeps the half of the row over the key.
    if ($("lbRow")) {
        const box = $("lbCode"), row = $("lbRow"), places = [...row.children], tape = $("lbTape"), keys = [...$("lbKeys").children], out = $("lbOut"), again = $("lbNew");
        let low = 0, n = 32, code = "", word = "", fresh = true, late = 0;
        const letter = i => i < 26 ? String.fromCharCode(65 + i) : "", span = (a, m) => { const x = letter(a), y = letter(Math.min(a + m - 1, 25)); return !x ? "no letter" : x === y ? x : `${x} to ${y}`; };
        const draw = () => { places.forEach((p, i) => p.classList.toggle("off", i < low || i >= low + n)); row.dataset.n = n; if (n > 1) keys.forEach((k, i) => { k.lastElementChild.textContent = span(low + i * n / 2, n / 2); }); };
        const home = () => { clearTimeout(late); late = 0; low = 0; n = 32; code = ""; draw(); };
        const print = c => {
            if (fresh) { tape.replaceChildren(); fresh = false; }
            const s = document.createElement("span"), b = document.createElement("b"); s.className = "new"; b.textContent = c; s.append(b);
            for (const k of code) { const i = document.createElement("i"); i.className = k.toLowerCase(); i.textContent = k; s.append(i); }
            tape.append(s); tape.scrollLeft = tape.scrollWidth; word += c; tape.setAttribute("aria-label", `On the paper tape: ${word}`);
        };
        const press = k => {
            if (late) home();
            n /= 2; low += k * n; code += "AB"[k]; draw();
            keys[k].classList.add("down"); setTimeout(() => keys[k].classList.remove("down"), 110);
            if (n > 1) { out.textContent = `${n} places left. ${k ? "B" : "A"} kept ${span(low, n)}.`; return; }
            const c = letter(low), said = code.split("").join(" "); if (c) print(c);
            out.textContent = c ? `${said} is ${c}. The next letter?` : `${said} has no letter. Try again.`; late = setTimeout(home, moves ? 900 : 1400);
        };
        keys.forEach((k, i) => k.addEventListener("click", () => press(i)));
        box.addEventListener("keydown", e => { const k = "ab".indexOf(e.key.toLowerCase()); if (k < 0 || e.key.length > 1 || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return; e.preventDefault(); press(k); });
        again.addEventListener("click", () => { home(); word = ""; fresh = false; tape.replaceChildren(); tape.setAttribute("aria-label", "The paper tape is empty."); out.textContent = "Find your letter. Which side is it on?"; });
        // The buttons of a real controller, while the row is on the screen.
        let seen = false, held = [false, false], clock = 0;
        const read = () => { const p = [...navigator.getGamepads()].find(q => q && q.connected); if (!p) return; [0, 1].forEach(i => { const on = !!p.buttons[i]?.pressed; if (on && !held[i]) press(i); held[i] = on; }); };
        const run = () => { clearInterval(clock); clock = seen && navigator.getGamepads && [...navigator.getGamepads()].some(Boolean) ? setInterval(read, 12) : 0; };
        new IntersectionObserver(l => { seen = l.at(-1).isIntersecting; run(); }).observe(row); addEventListener("gamepadconnected", run); addEventListener("gamepaddisconnected", run);
        for (const e of [$("lbKeys"), out, again]) e.hidden = false;
        draw();
    }

    // Esports: five tries fall into a hill, and the same five stand on a scale beside a screen's wait. The rules are those of the reaction lab.
    if ($("esLamp")) {
        const lamp = $("esLamp"), word = lamp.firstElementChild, small = lamp.lastElementChild, bins = $("esBins"), hill = $("esHill"), out = $("esSay"), scale = $("esScale"), mark = scale.querySelector(".es-two b");
        const put = (e, text) => e.replaceChildren(...text.split(/(\d[\d.]* ms)/).map((s, i) => i % 2 ? Object.assign(document.createElement("span"), { className: "nb", textContent: s }) : s));      // a number and its unit stay together
        const EARLY = 100, LATE = 2000, WANT = 5, show5 = l => l.slice(0, -1).join(", ") + " and " + l.at(-1);
        let phase = "idle", timer = 0, began = 0, tries = [], frame = 0;
        const face = (css, w, s = "") => { lamp.className = "es-lamp" + (css ? " " + css : ""); word.textContent = w; small.textContent = s; };
        const arm = () => { phase = "wait"; face("wait", "Wait"); timer = setTimeout(() => requestAnimationFrame(() => { if (phase !== "wait") return; face("lit", "Now"); phase = "on"; began = performance.now(); timer = setTimeout(() => stop("No press. Start again when you are ready."), LATE); }), 1200 + 2300 * Math.random()); };
        const stop = say => { clearTimeout(timer); phase = "idle"; face("", tries.length === WANT ? "Again" : "Start", "Space, a click or a controller button"); if (say) put(out, say); };
        const block = (ms, fresh) => {
            const c = Math.min(19, Math.floor((ms - 100) / 25)), i = document.createElement("i"); i.style.setProperty("--c", c); i.style.setProperty("--r", [...bins.children].filter(e => +e.style.getPropertyValue("--c") === c).length);
            if (fresh && moves) i.className = "new"; i.ms = ms; bins.append(i);
        };
        const start = () => { tries = []; bins.replaceChildren(); hill.setAttribute("aria-label", "No tries yet."); out.textContent = "Press as soon as the lamp lights up."; arm(); };
        const done = () => {
            const l = [...tries].sort((a, b) => a - b), mid = l[2], gap = l[4] - l[0]; let once = false;
            for (const i of bins.children) if (!once && i.ms === mid) { i.classList.add("mid"); once = true; }
            hill.setAttribute("aria-label", `Your five tries: ${show5(l)} milliseconds. The middle one is ${mid}.`);
            stop(`Your number is ${mid} ms, the middle of ${show5(l)}. ${frame ? `This screen shows a new picture every ${frame.toFixed(1)} ms, and that wait is in it too.` : "The wait of the screen and the mouse is in it too."}`);
            const top = [400, 600, 800, 1200, 2000].find(v => v >= l[4]) || 2000; scale.style.setProperty("--top", top); [...scale.querySelectorAll(".es-ticks span")].forEach((e, i) => { e.textContent = top / 4 * i + (i === 4 ? " ms" : ""); });
            [...scale.querySelectorAll(".es-two i")].forEach((e, i) => e.style.setProperty("--x", tries[i])); mark.style.setProperty("--a", l[0]); mark.style.setProperty("--z", l[4]);
            $("esWho").textContent = "Your five tries"; put($("esGap"), `Your five tries lie ${gap} ms apart. Which gap would you work on first?`); tell();
        };
        const hit = at => {
            if (phase === "idle") return start();
            if (phase !== "wait" && phase !== "on") return;
            clearTimeout(timer); const ms = phase === "on" ? Math.round(at - began) : 0; phase = "shown";
            if (ms < EARLY) { face("", "Too early", "doesn\u2019t count"); timer = setTimeout(arm, 1200); return; }
            tries.push(ms); face("", ms + " ms", `try ${tries.length} of ${WANT}`); block(ms, true);
            timer = setTimeout(tries.length === WANT ? done : arm, tries.length === WANT ? 700 : 900);
        };
        const moment = e => Math.abs(performance.now() - e.timeStamp) < 1000 ? e.timeStamp : performance.now(); let down = 0;
        lamp.addEventListener("pointerdown", e => { if (e.button) return; down = performance.now(); hit(moment(e)); });
        lamp.addEventListener("keydown", e => { if (e.repeat || e.key !== " " && e.key !== "Enter") return; e.preventDefault(); hit(moment(e)); });
        lamp.addEventListener("keyup", e => { if (e.key === " ") e.preventDefault(); });
        lamp.addEventListener("click", e => { if (e.detail === 0 && performance.now() - down > 700) hit(performance.now()); });     // a screen reader or a switch presses without a pointer
        document.addEventListener("visibilitychange", () => { if (document.hidden && phase !== "idle") stop("Stopped, because the page was hidden."); });
        let seen = false, held = false, clock = 0;
        const read = () => { const on = [...navigator.getGamepads()].some(p => p && p.connected && p.buttons.some(b => b.pressed)); if (on && !held) hit(performance.now()); held = on; };
        const run = () => { clearInterval(clock); clock = seen && navigator.getGamepads && [...navigator.getGamepads()].some(Boolean) ? setInterval(read, 4) : 0; };
        new IntersectionObserver(l => {
            seen = l.at(-1).isIntersecting; run(); if (!seen && phase !== "idle") stop("Stopped.");
            if (seen && !frame) { let last = 0, all = []; const step = t => { if (last) all.push(t - last); last = t; if (all.length < 40) requestAnimationFrame(step); else frame = all.sort((a, b) => a - b)[20]; }; requestAnimationFrame(step); }
        }).observe(lamp); addEventListener("gamepadconnected", run); addEventListener("gamepaddisconnected", run);
        const rate = $("esRate"), tell = () => {
            const r = +rate.querySelector(":checked").value, w = 1000 / r, l = tries.length === WANT ? tries : null, gap = l ? Math.max(...l) - Math.min(...l) : 61; $("esNew").style.setProperty("--w", w);
            put($("esBuy"), r === 60 ? "With 60 pictures a second a new one comes every 16.7 ms. On average the lamp waits half of that for its picture." : `With 60 pictures a second a new one comes every 16.7 ms. With ${r} it comes every ${w.toFixed(1)} ms, so the lamp can be on the glass up to ${(1000 / 60 - w).toFixed(1)} ms sooner.`);
            scale.setAttribute("aria-label", `On one scale in milliseconds: a screen with 60 pictures a second waits 16.7 ms for the next one, a screen with ${r} waits ${w.toFixed(1)}. ${l ? "Your five tries" : "Five tries of one player"} lie ${gap} ms apart.`);
        };
        rate.addEventListener("change", tell); for (const e of [lamp, rate]) e.hidden = false;
        const paper = $("esPrint"); paper.closest(".actions").hidden = false;
        paper.addEventListener("click", () => { const c = document.documentElement.classList; c.add("only-sheet"); addEventListener("afterprint", () => c.remove("only-sheet"), { once: true }); print(); });
    }

    // Music, art and PE: a bar of eight steps with drums, three lamps over one picture, a ruler that is read in milliseconds.
    if ($("muKeys")) {
        const box = $("muKeys"), keys = all("button", box), tempo = $("muTempo"), play = $("muPlay"), Sound = window.AudioContext || window.webkitAudioContext, near8 = [0, 0, 0];
        const on = (row, step) => keys[row * 8 + step].getAttribute("aria-pressed") === "true";
        const stand = (row, step) => { keys[row * 8 + near8[row]].tabIndex = -1; near8[row] = step; keys[row * 8 + step].tabIndex = 0; };
        keys.forEach((k, i) => {
            const row = i >> 3, step = i & 7; k.disabled = false; k.tabIndex = step ? -1 : 0;
            k.addEventListener("click", () => { const v = !on(row, step); k.setAttribute("aria-pressed", v); k.classList.toggle("on", v); stand(row, step); });
            k.addEventListener("keydown", e => {
                const to = { ArrowRight: [row, Math.min(7, step + 1)], ArrowLeft: [row, Math.max(0, step - 1)], ArrowDown: [Math.min(2, row + 1), step], ArrowUp: [Math.max(0, row - 1), step], Home: [row, 0], End: [row, 7] }[e.key];
                if (!to || e.ctrlKey || e.altKey || e.metaKey) return; e.preventDefault(); stand(...to); keys[to[0] * 8 + to[1]].focus();
            });
        });
        const one = v => (Math.round(v * 10) / 10).toLocaleString("en-US", { maximumFractionDigits: 1 }), piece = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
        const tell = () => {
            const n = +tempo.value, ms = 60000 / n, line = (left, v, right) => { const s = document.createElement("span"), exact = Math.abs(v * 10 - Math.round(v * 10)) < 1e-9; s.append(left + (exact ? " = " : " \u2248 "), piece("b", one(v) + " ms"), right); return s; };
            $("muBpm").textContent = n + " beats a minute"; tempo.style.setProperty("--at", (n - 60) / 120); tempo.setAttribute("aria-valuetext", `${n} beats a minute, ${one(ms)} milliseconds from beat to beat`);
            $("muMath").replaceChildren(line("60,000 \u00f7 " + n, ms, " from beat to beat"), " ", line(one(ms) + " \u00f7 2", ms / 2, " from step to step"));
        };
        tempo.addEventListener("input", tell); tell();
        let ctx, noise, timer = 0, next = 0, step = 0, marks = [], lit = -1;
        const drum = (t, long, gain, freq, bend) => {
            const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + long); g.connect(ctx.destination); let s;
            if (bend) { s = ctx.createOscillator(); s.frequency.setValueAtTime(freq, t); s.frequency.exponentialRampToValueAtTime(bend, t + 0.1); s.connect(g); }
            else { const f = ctx.createBiquadFilter(); f.type = "highpass"; f.frequency.value = freq; s = ctx.createBufferSource(); s.buffer = noise; s.connect(f); f.connect(g); }
            s.start(t); s.stop(t + long + 0.02);
        };
        const light = i => { if (i === lit) return; keys.forEach((k, n) => k.classList.toggle("now", (n & 7) === i)); lit = i; };
        const plan = () => { while (next < ctx.currentTime + 0.12) { if (on(0, step)) drum(next, 0.05, 0.08, 7000); if (on(1, step)) drum(next, 0.16, 0.2, 1100); if (on(2, step)) drum(next, 0.28, 0.35, 150, 50); marks.push([next, step]); next += 30 / tempo.value; step = (step + 1) & 7; } };
        const draw = () => { if (!timer) return; const t = ctx.currentTime - (ctx.outputLatency || 0); while (marks.length && marks[0][0] <= t) light(marks.shift()[1]); requestAnimationFrame(draw); };
        const stop = () => { clearInterval(timer); timer = 0; marks = []; light(-1); play.textContent = "Play"; play.setAttribute("aria-pressed", "false"); ctx?.suspend(); };
        play.addEventListener("click", async () => {
            if (timer) return stop();
            if (!ctx) { ctx = new Sound(); noise = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
            await ctx.resume(); if (timer) return; next = ctx.currentTime + 0.08; step = 0; timer = setInterval(plan, 25); plan(); draw(); play.textContent = "Stop"; play.setAttribute("aria-pressed", "true");
        });
        document.addEventListener("visibilitychange", () => { if (document.hidden && timer) stop(); });
        new IntersectionObserver(([e]) => { if (!e.isIntersecting && timer) stop(); }).observe($("beat"));
        show($("muRun"), !!Sound);
        import("/education/labs/light/model.js").then(M => {
            const faders = ["r", "g", "b"].map(k => $("mu-" + k)), said = $("muSaid"), section = $("light");
            const color = () => {
                const c = faders.map(f => +f.value), without = i => M.nameOf(c.map((v, k) => k === i ? 0 : v)); section.style.setProperty("--lamps", c.join(" "));
                faders.forEach((f, i) => { f.style.setProperty("--at", c[i] / 255); f.nextElementSibling.textContent = c[i]; f.setAttribute("aria-valuetext", `${c[i]} of 255`); });
                $("muHex").textContent = "#" + M.code(c); $("muName").textContent = M.nameOf(c); const b = i => piece("b", without(i));
                if (c.some(Boolean)) said.replaceChildren("Where all three lamps meet, the wall is ", piece("b", M.nameOf(c)), ". In each shadow one lamp is missing: without green it is ", b(1), ", without red ", b(0), ", without blue ", b(2), ".");
                else said.textContent = "All three lamps are off, and the wall is black.";
            };
            faders.forEach(f => f.addEventListener("input", color)); color(); show($("muLamps"), true);
        }).catch(() => {});
        const rule = $("muRuler").firstElementChild, hand = $("muHand"), TOP = 24, INCH = 41; let inch = 7.5, held = false;
        const set = v => {
            inch = Math.min(12, Math.max(0, Math.round(v * 4) / 4)); const ms = Math.round(1000 * Math.sqrt(2 * inch * 0.0254 / 9.81)), whole = Math.floor(inch), part = ["", "\u00bc", "\u00bd", "\u00be"][(inch - whole) * 4], words = (whole || !part ? whole : "") + part + (inch <= 1 && inch > 0 ? " inch" : " inches");
            hand.setAttribute("transform", `translate(0 ${TOP + (12 - inch) * INCH})`); hand.setAttribute("aria-valuenow", inch); hand.setAttribute("aria-valuetext", `${words}, ${ms} milliseconds`);
            $("muBig").firstElementChild.textContent = ms + " ms"; $("muBig").lastElementChild.textContent = words;
        };
        const from = e => { const r = rule.getBoundingClientRect(); return 12 - ((e.clientY - r.top) / r.height * 560 - TOP) / INCH; };
        rule.setAttribute("role", "group"); rule.setAttribute("aria-label", "A ruler with inches on the left and milliseconds on the right");
        for (const [k, v] of Object.entries({ role: "slider", tabindex: 0, "aria-label": "Where the hand caught the ruler", "aria-orientation": "vertical", "aria-valuemin": 0, "aria-valuemax": 12 })) hand.setAttribute(k, v);
        hand.addEventListener("pointerdown", e => { if (e.button) return; held = true; hand.setPointerCapture(e.pointerId); }); hand.addEventListener("pointermove", e => { if (held) set(from(e)); });
        for (const n of ["pointerup", "pointercancel"]) hand.addEventListener(n, () => { held = false; }); hand.addEventListener("touchstart", e => e.preventDefault(), { passive: false });
        rule.addEventListener("click", e => { if (!hand.contains(e.target)) set(from(e)); });
        hand.addEventListener("keydown", e => { const to = { ArrowUp: inch + 0.25, ArrowRight: inch + 0.25, ArrowDown: inch - 0.25, ArrowLeft: inch - 0.25, PageUp: inch + 1, PageDown: inch - 1, Home: 0, End: 12 }[e.key]; if (to === undefined || e.ctrlKey || e.altKey || e.metaKey) return; e.preventDefault(); set(to); });
        set(7.5);
    }

    // The controller that comes apart: 25 pictures drawn on a canvas, and the lines follow their parts.
    if ($("adView")) {
        const view = $("adView"), slide = $("adSlide"), canvas = $("adDraw"), pen = canvas.getContext("2d"), spots = JSON.parse(view.dataset.spots), last = spots.length - 1;
        const lines = all("svg g", view), parts = all(".ad-parts li", view), pictures = []; let now = last, goal = last, speed = 90, run = 0, then = 0;
        const draw = () => {
            const i = Math.min(Math.floor(now), last), t = now - i, j = Math.min(i + 1, last);
            pen.globalAlpha = 1; pen.drawImage(pictures[i], 0, 0, canvas.width, canvas.height);
            if (t > 0.01) { pen.globalAlpha = t; pen.drawImage(pictures[j], 0, 0, canvas.width, canvas.height); }
            lines.forEach((g, k) => {
                const [a, b] = [0, 1].map(n => spots[i][k][n] + (spots[j][k][n] - spots[i][k][n]) * t), x = a.toFixed(2), y = (b * 1.5).toFixed(2), [line, dot, round, number] = g.children;
                line.setAttribute("d", line.getAttribute("d").replace(/^M[\d.]+ [\d.]+/, `M${x} ${y}`)); const aside = a + +g.dataset.aside; dot.setAttribute("cx", x); round.setAttribute("cx", aside); for (const c of [dot, round]) c.setAttribute("cy", y); number.setAttribute("x", aside); number.setAttribute("y", b * 1.5 + 1.35);
            });
        };
        const mark = () => { slide.value = Math.round(now); slide.style.setProperty("--at", now / last); const v = Math.round(now); slide.setAttribute("aria-valuetext", v === 0 ? "Closed" : v === last ? "Open" : `${Math.round(v / last * 100)} percent open`); };
        const move = time => {
            const d = goal - now, step = Math.max(0, Math.min(0.1, (time - then) / 1000)) * speed; then = time;          // a frame can bear an earlier time than the start
            now = Math.abs(d) <= step ? goal : now + Math.sign(d) * step; draw(); if (document.activeElement !== slide || now === goal) mark(); run = now === goal ? 0 : requestAnimationFrame(move);
        };
        const go = (to, pace) => { goal = to; speed = pace; if (!moves) { now = goal; draw(); mark(); } else if (!run) { then = performance.now(); run = requestAnimationFrame(move); } };
        near(view, async () => {
            const got = await Promise.all(spots.map(async (_, i) => { const p = new Image(); p.src = `/education/img/for/apart/${String(i).padStart(2, "0")}-760.avif`; await p.decode(); return p; })).catch(() => null);
            if (!got) return; pictures.push(...got);
            const pic = view.querySelector(".ad-pic"), r = pic.getBoundingClientRect();
            if (moves && (r.top > innerHeight * 0.85 || r.bottom < 0)) {                           // not on the screen yet: it waits closed, then it opens
                now = goal = 0;
                const sight = new IntersectionObserver(all => { if (all.some(e => e.isIntersecting)) { sight.disconnect(); setTimeout(() => view.dataset.used || go(last, 13), 500); } }, { threshold: 0.45 }); sight.observe(pic);
            }
            draw(); mark(); canvas.hidden = $("adPull").hidden = false;
        });
        slide.addEventListener("input", () => { view.dataset.used = "yes"; slide.style.setProperty("--at", slide.value / last); go(+slide.value, 90); });
        parts.forEach((li, k) => { for (const [when, on] of [["pointerenter", true], ["pointerleave", false], ["focusin", true], ["focusout", false]]) li.addEventListener(when, () => { li.classList.toggle("on", on); lines[k].classList.toggle("on", on); }); });
        addEventListener("beforeprint", () => { if (pictures.length) { now = goal = last; draw(); mark(); } });
    }

    // The class ballot: a vote opens what the papers say, and a button prints the ballot alone.
    if ($("soSheet")) {
        const sheet = $("soSheet"), print1 = $("soPrint");
        sheet.addEventListener("change", e => { e.target.closest("fieldset").querySelector("details").open = true; });
        sheet.addEventListener("submit", e => e.preventDefault());
        show(print1.parentElement, true);
        print1.addEventListener("click", () => { const c = document.documentElement.classList; c.add("only-ballot"); addEventListener("afterprint", () => c.remove("only-ballot"), { once: true }); print(); });
    }
}

/* ── The class setup page ── */
near($("ckPad"), async () => {
    // One controller after another: every button and both rims once. A part that was seen stays blue.
    const lib = n => import(`/education/labs/lib/${n}.js`), [{ Controls }, { Pad, buttonName }, { Wire, canWire }, { default: PLACE }] = await Promise.all(["input", "pad", "wire", "pads/place"].map(lib));
    const box = $("ckPad"), now = $("ckNow"), count = $("ckCount"), drift = $("ckDrift"), controls = new Controls(), PARTS = "a b x y lb rb lt rt back start ls rs up down left right".split(" "), ALL = PARTS.length + 2, GOOD = "This one works.";
    let mine = null, pad, look, wire, done, rims, marks, good = 0, aside = 0, calm = 0, waits = now.textContent;
    const svg = (n, a, p) => { const e = document.createElementNS("http://www.w3.org/2000/svg", n); for (const k in a) e.setAttribute(k, a[k]); p?.append(e); return e; };
    const tell = (a, b = count.textContent) => { waits = a; now.textContent = a; now.classList.toggle("good", a === GOOD); if (count.textContent !== b) count.textContent = b; };
    const nameOf = k => k === "ls" || k === "rs" ? `${k === "ls" ? "left" : "right"} stick pressed in` : k === "lrim" || k === "rrim" ? `${k === "lrim" ? "left" : "right"} stick around its rim` : buttonName(k, look).replace(/^(Left|Right) /, w => w.toLowerCase());

    function start(s) {
        const raw = s.raw || "", ps = /0ce6|0df2|dualsense/i.test(raw), was = look; look = ps ? "ps" : /054c/i.test(raw) ? "ds4" : "xbox";
        mine = s.id; done = new Set(); rims = { l: new Set(), r: new Set() }; clearInterval(calm); drift.hidden = true;
        if (!pad || was !== look) { pad?.remove(); box.replaceChildren(); pad = new Pad(box, controls, { look, play: false, label: "What the controller does" }); marks?.remove(); marks = null; }
        marks?.remove(); for (const g of Object.values(pad.keys)) g.classList.remove("done");
        marks = svg("svg", { viewBox: "0 0 1000 750", class: "pad-keys su-rims", "aria-hidden": "true" }, box);
        for (const w of ["l", "r"]) {
            const c = PLACE[look].caps[w.toUpperCase()].box, x = (c[0] + c[2] / 2) * 1000, y = (c[1] + c[3] / 2) * 750, at = (a, r) => `${(x + r * Math.cos(a)).toFixed(1)} ${(y - r * Math.sin(a)).toFixed(1)}`;
            for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, d = 0.31; svg("path", { d: `M${at(a - d, 84)}A84 84 0 0 0 ${at(a + d, 84)}`, class: "su-arc", "data-at": w + i }, marks); }
            svg("circle", { cx: x, cy: y, r: 30, class: "su-in", "data-at": w + "s" }, marks);
        }
        $("ckDo").hidden = false;
        const name = ps ? "DualSense" : look === "ds4" ? "DualShock 4" : s.name;
        tell(`${name}. Press every button, and push each stick once around its rim.${s.standard ? "" : " This browser doesn\u2019t know the model, so a button may light up in the wrong place."}`); tally();
    }
    function tally() {
        const open = [...PARTS, "lrim", "rrim"].filter(k => !done.has(k));
        count.textContent = `${done.size} of ${ALL} parts checked${open.length && open.length < 5 ? `. Still open: ${open.map(nameOf).join(", ")}.` : "."}`;
        if (!open.length) { tell(GOOD); rest(); }
    }
    // At rest: how far from the center both sticks stand, once they have been let go.
    function rest() {
        let last = [9, 9], same = 0;
        clearInterval(calm); calm = setInterval(() => {
            const s = controls.state, d = [Math.hypot(s.lx, s.ly), Math.hypot(s.rx, s.ry)];
            same = d.every((v, i) => v < 0.45 && Math.abs(v - last[i]) < 0.02) ? same + 1 : 0; last = d;
            if (same < 4) return;
            clearInterval(calm); count.textContent = `All ${ALL} parts checked. At rest the left stick stands ${d[0].toFixed(2)} from the center, the right one ${d[1].toFixed(2)}.`; drift.hidden = Math.max(...d) < 0.1;
        }, 150);
    }
    function see(k) { if (done.has(k)) return; done.add(k); pad.keys[k]?.classList.add("done"); marks.querySelector(`[data-at="${k}"]`)?.classList.add("done"); tally(); }
    function next(put = true) {
        if (mine) { if (done.size === ALL) good++; else if (put) aside++; }
        mine = null; clearInterval(calm); drift.hidden = true; $("ckDo").hidden = true; for (const e of all(".done", box)) e.classList.remove("done");
        tell("Plug in the next one and press any button on it.", [good && `${good} ${good === 1 ? "works" : "work"} so far`, aside && `${aside} put aside`].filter(Boolean).join(", ") + (good || aside ? "." : ""));
    }
    controls.on("source", s => { if (s.kind === "real" && s.id !== mine) start(s); });
    controls.on("press", k => { if (controls.source.kind !== "real") return; if (!mine) start(controls.source); if (PARTS.includes(k) && k !== "lt" && k !== "rt") see(k); });
    controls.on("state", s => {
        if (!mine || controls.source.id !== mine) return;
        if (s.lt > 0.9) see("lt"); if (s.rt > 0.9) see("rt");
        for (const w of ["l", "r"]) {
            marks.querySelector(`[data-at="${w}s"]`).classList.toggle("on", s.b[w + "s"] > 0.5);
            if (Math.hypot(s[w + "x"], s[w + "y"]) < 0.8) continue;
            const i = Math.round(Math.atan2(s[w + "y"], s[w + "x"]) / (Math.PI / 4) + 8) % 8; if (rims[w].has(i)) continue;
            rims[w].add(i); marks.querySelector(`[data-at="${w}${i}"]`).classList.add("done"); if (rims[w].size === 8) see(w + "rim");
        }
    });
    addEventListener("gamepaddisconnected", e => {
        if (mine !== "real:" + e.gamepad.index) return;
        if (done.size === ALL) next(); else { mine = null; $("ckDo").hidden = true; tell("The connection is gone. If nobody pulled the cable, try another one."); }
    });
    $("ckNext").addEventListener("click", () => next());
    $("ckShake").addEventListener("click", async () => {
        const back = waits, say = s => { now.classList.remove("good"); now.textContent = s; setTimeout(() => { if (now.textContent === s) tell(waits); }, 2600); };
        const byWire = async () => { if (!wire?.real || !await wire.shake(1, 1)) return false; setTimeout(() => wire.shake(0, 0), 700); return true; };
        if (await byWire() || await controls.rumble({ strong: 1, weak: 1, ms: 700 })) return say("Both sides should shake now.");
        // Windows hides the motors of a PlayStation controller from the simple way. Chrome and Edge reach them after a click in their own list.
        if (look !== "xbox" && canWire()) { wire ||= new Wire(controls, { practice: false }); try { if (await wire.connect() && await byWire()) return say("Both sides should shake now."); } catch { /* the list was closed */ } return; }
        say("This browser can\u2019t shake it. Chrome and Edge on a computer can."); waits = back;
    });
});
if ($("suForm")) {
    const form = $("suForm"), at = form.elements, letter = $("suLetter"), [, want, price, use] = letter.children, copy = $("suCopy"), money = n => "$" + Math.ceil(n).toLocaleString("en-US");
    const KIND = { wired: ["wired game controller", 14.99, 31.99, "Students use them as lab equipment. A stick is a coordinate plane, a button is a switch, and a trigger is a dial that reads from 0 to 1."],
                   ps5: ["PlayStation 5 controller", 74, 74, "Students use them as lab equipment. A stick is a coordinate plane, a sensor measures how the controller turns and tilts, and its light mixes red, green and blue."] };
    const run = () => {
        const n = Math.min(999, Math.max(1, Math.round(+at.n.value) || 24)), share = +at.share.value, [name, low, high, text] = KIND[at.kind.value], need = Math.ceil(n / share), spare = Math.ceil(need / 8), sum = need + spare, b = s => { const e = document.createElement("b"); e.textContent = s; return e; };
        const who = share === 1 || n === 1 ? `${need} for ${n === 1 ? "one student" : `${n} students, one for each`}` : `${need} for ${n} students who work in ${share === 2 ? "pairs" : "threes"}`, cost = low === high ? money(sum * low) : `${money(sum * low)} to ${money(sum * high)}`, each = low === high ? `$${low} (price of December 2026)` : `$${low} to $${high} (prices of December 2026)`;
        want.replaceChildren("I would like to buy ", b(`${sum} ${name}s`), ` for my class: ${who}, and ${spare} spare ${spare === 1 ? "one" : "ones"}.`);
        price.replaceChildren(`A new one costs ${each}. The set costs `, b(cost), " before tax and shipping.");
        use.textContent = text; $("suSay").textContent = `${sum} controllers, ${cost}.`;
    };
    form.addEventListener("submit", e => e.preventDefault()); form.addEventListener("input", run);
    copy.addEventListener("click", async () => { const say = copy.textContent; try { await navigator.clipboard.writeText([...letter.children].map(e => e.textContent.trim()).join("\n\n")); copy.textContent = "Copied"; } catch { getSelection().selectAllChildren(letter); copy.textContent = "Selected. Press Ctrl+C"; } setTimeout(() => { copy.textContent = say; }, 1900); });
    form.hidden = false;
    const only = $("itPrint"); only.parentElement.hidden = false;
    only.addEventListener("click", () => { const c = document.documentElement.classList; c.add("only-it"); addEventListener("afterprint", () => c.remove("only-it"), { once: true }); print(); });
}

/* ── Find a standard ── */
{
    const form = $("standardFind"), out = $("standardHits");
    if (form && out && !form.dataset.page) {
        const input = form.querySelector("input"); let book = null, mine = 0;
        const read = () => book ||= fetch("/education/standards.json").then(r => r.json()).then(d => ({ ...d, hay: d.rows.map(r => `${r[2]} ${r[2].replace(/[^a-z0-9]/gi, "")} ${d.names[r[1]]} ${r[4]} grade ${r[3]} ${[...r[6], ...r[7]].map(i => d.lessons[i][0]).join(" ")}`.toLowerCase()) }));
        const el = (n, c, ...kids) => { const e = document.createElement(n); if (c) e.className = c; e.append(...kids); return e; };
        const run = async () => {
            const n = ++mine, words = input.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
            if (!words.length) { out.replaceChildren(); out.classList.remove("on"); return; }
            const d = await read(); if (n !== mine) return;
            const code = input.value.toLowerCase().replace(/[^a-z0-9.\-]/g, ""), fit = d.rows.map((r, i) => i).filter(i => words.every(w => d.hay[i].includes(w)));
            fit.sort((a, b) => d.rows[b][2].toLowerCase().startsWith(code) - d.rows[a][2].toLowerCase().startsWith(code) || a - b);
            out.replaceChildren(...fit.slice(0, 8).map(i => {
                const [, name, c, , short, , full, part] = d.rows[i];
                const links = [...full, ...part].slice(0, 4).flatMap((id, k) => { const a = el("a", "", d.lessons[id][0]); a.href = d.lessons[id][1]; return [k ? ", " : "", a, full.includes(id) ? " in full" : " in part"]; });
                return el("div", "hit", el("b", "", `${c}, ${d.names[name]}`), el("span", "", short), el("span", "", ...links, full.length + part.length > 4 ? " and more" : ""));
            }), ...(fit.length > 8 ? [el("div", "hit", (() => { const a = el("a", "", `All ${fit.length} on the standards page`); a.href = "/education/standards/?q=" + encodeURIComponent(input.value); return a; })())] : fit.length ? [] : [el("div", "hit", el("span", "", "No lesson claims a standard with these words. Try a grade, a state or a topic such as angles."))]));
            out.classList.add("on");
        };
        input.addEventListener("focus", read, { once: true }); input.addEventListener("input", run); form.addEventListener("submit", e => { e.preventDefault(); run(); });
        form.hidden = false;
    }
}
