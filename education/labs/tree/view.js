/* Draws a tree with its controllers at the ends. A branch is as long as the changes on it, so the shortest tree also has the
   least line. With years, each line ends in the year of the controller's first sale instead.

     const view = new TreeView(element, { boxes: 4, onPick, onPlace, onNode, onBox });
     view.set({ tree, wait: [ids], rows: masks, active: id, picked: id, costs: Map, ask: true, lit: 3, years: true, chosen: [ids] });

   The lines are one SVG. Controllers, branch points, places and boxes are buttons over it, so that every key and every
   screen reader finds them. */

import { el } from "../lib/ui.js";
import { picture } from "../lib/museum.js";
import { WORDS, BY, START, MASK, places, at, leaves, story, list, short, the, The, year } from "./model.js";

const names = l => l.map(short).join(", "), minus = "\u2212", sign = (i, came) => (came ? "+" : minus) + (i + 1);
export const said = m => list(m).map(i => `${i + 1} ${WORDS[i]}`).join(", "), and = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l.at(-1);
export const had = m => and(list(m).map(i => { const w = WORDS[i].toLowerCase(); return /^(shoulder|triggers|no)/.test(w) ? w : "a " + w; }));      // the traits as a sentence says them

export class TreeView {
    constructor(root, { boxes = 0, onPick, onPlace, onNode, onBox } = {}) {
        Object.assign(this, { root, boxes, onPick, onPlace, onNode, onBox, s: { tree: null, wait: [], rows: MASK } }); root.classList.add("tree");
        this.lines = document.createElementNS("http://www.w3.org/2000/svg", "svg"); this.lines.setAttribute("aria-hidden", "true"); root.append(this.lines);
        this.tell = el("p", "vh", root); this.parts = new Map(); this.heads = Array.from({ length: boxes }, (_, i) => { const h = el("div", "head", root); el("b", "", h, String(i + 1)); el("span", "", h, WORDS[i]); return h; });
        new ResizeObserver(() => this.draw()).observe(root);
    }

    set(s) { Object.assign(this.s, s); this.draw(); }

    /* A button that stays the same element from one drawing to the next, so that it keeps the focus. */
    part(key, kind, make) { let p = this.parts.get(key); if (!p) { p = el("button", kind, this.root); p.type = "button"; make?.(p); this.parts.set(key, p); } p.used = true; return p; }

    draw() {
        const W = this.root.clientWidth, H = this.root.clientHeight, { tree, wait, rows, active, wrong = 0, picked, costs, ask, lit = null, years, chosen = [] } = this.s, nb = this.boxes; if (!W || !H) return;
        const small = W < 520, pad = small ? 8 : 16, bw = nb ? (small ? 43 : Math.min(76, W * 0.086)) : 0, bg = small ? 3 : 6, label = nb ? (small ? 86 : Math.max(200, W * 0.31)) : small ? 104 : Math.max(166, W * 0.235);
        const left = pad + 7, right = W - pad - nb * (bw + bg) - label - (small ? 6 : 12), top = nb ? (small ? 26 : W > 900 ? 86 : 66) : years ? 30 : pad / 2, bottom = H - (small ? 4 : 8);
        const hung = [START, ...leaves(tree)], ids = [...hung, ...wait], rh = (bottom - top) / Math.max(ids.length, nb ? 4 : 12), y = id => top + rh * (ids.indexOf(id) + 0.5), told = story(tree, rows), P = new Map(), kids = w => typeof at(tree, w) !== "string";
        this.root.classList.toggle("small", small); for (const p of this.parts.values()) p.used = false;

        /* where everything stands */
        const n = w => list(told.get(w).came).length + list(told.get(w).went).length, STUB = 0.85;
        const far = tree === null ? 1 : Math.max(...places(tree).filter(w => !kids(w)).map(w => { let u = 0; for (let k = 0; k <= w.length; k++) u += STUB + n(w.slice(0, k)); return u; }));
        const slot = Math.min(small ? 30 : 64, (right - left) / far), stub = slot * STUB, X = v => left + 34 + (v - 1976) / 38 * (right - left - 34), step = small ? 6 : 9;
        const setY = w => { const t = at(tree, w); if (!kids(w)) return P.set(w, { y: y(t) }), y(t); const v = (setY(w + 0) + setY(w + 1)) / 2; P.set(w, { y: v }); return v; };
        const setX = (w, from) => { const p = P.get(w); p.from = from; p.x = from + stub + slot * n(w); if (kids(w)) { setX(w + 0, p.x); setX(w + 1, p.x); } };
        const setT = w => { const p = P.get(w); p.x = kids(w) ? Math.min(setT(w + 0), setT(w + 1)) - step : X(year(at(tree, w))); if (kids(w)) for (const c of "01") P.get(w + c).from = p.x; return p.x; };
        const root = { x: left, y: y(START) }; if (tree !== null) { setY(""); root.y = (y(START) + P.get("").y) / 2; if (years) { root.x = Math.min(setT(""), X(year(START))) - step; P.get("").from = root.x; } else setX("", left); }
        const start = { x: years ? X(year(START)) : left + stub, y: y(START) };

        /* the lines */
        const out = [], has = m => lit !== null && m >> lit & 1, up = w => w === "" ? root : P.get(w.slice(0, -1));
        const line = (x0, y0, x1, y1, c) => { const r = Math.min(9, Math.abs(y1 - y0), Math.max(0, x1 - x0)), d = Math.sign(y1 - y0); out.push(`<path class="br ${c}" d="M${x0} ${y0}V${y1 - d * r}Q${x0} ${y1} ${x0 + r} ${y1}H${x1}"/>`); }, flat = (x0, x1, v, c) => out.push(`<path class="br ${c}" d="M${x0} ${v}H${x1}"/>`), tip = (x, v, c) => x < right - 4 && out.push(`<path class="tip ${c}" d="M${x + (years ? 9 : 5)} ${v}H${right}"/>`);
        if (years) for (let v = 1980; v <= 2010; v += small ? 10 : 5) out.push(`<path class="year" d="M${X(v)} ${top - 6}V${bottom}"/><text class="yearname" x="${X(v)}" y="${top - 11}">${v}</text>`);
        if (tree !== null) line(root.x, root.y, start.x, start.y, has(rows[START]) ? "lit" : ""); else flat(root.x, start.x, root.y, "");
        flat(root.x - 7, root.x, root.y, has(rows[START]) ? "lit" : ""); tip(start.x, start.y, "");
        const marks = [];
        for (const [w, e] of told) {
            const p = P.get(w), q = up(w), dash = active && at(tree, w) === active ? " dash" : "", was = has(told.get(w.slice(0, -1))?.has ?? rows[START]) && w !== "" || w === "" && has(rows[START]), is = has(e.has), all = [...list(e.went).map(i => [i, 0]), ...list(e.came).map(i => [i, 1])].sort((a, b) => a[0] - b[0]);
            line(q.x, q.y, p.x, p.y, dash);
            const spot = j => years ? Math.max(q.x + 4, p.x - Math.min(14, (p.x - q.x) / 2)) : q.x + stub + slot * (j + 0.5), at0 = all.findIndex(a => a[0] === lit);
            if (was && is) line(q.x, q.y, p.x, p.y, "lit" + dash); else if (is) flat(spot(at0), p.x, p.y, "lit" + dash); else if (was) line(q.x, q.y, spot(at0), p.y, "lit" + dash);
            all.forEach(([i, came], j) => { if (years && i !== lit) return; const x = spot(j), under = years && p.y > q.y, big = years || slot >= 19, size = years ? 15 : Math.max(11.5, Math.min(17, slot * 0.56)); marks.push(`<g class="tk ${came ? "came" : "went"}${lit === null ? "" : i === lit ? " on" : " off"}"><circle cx="${x}" cy="${p.y}" r="${years ? 6 : Math.max(3.4, Math.min(6, slot * 0.2))}"/>${big ? `<text x="${under ? x - 3 : x}" y="${under ? p.y + 21 : p.y - 10}" font-size="${size}">${sign(i, came)}</text>` : ""}</g>`); });
            if (!kids(w)) tip(p.x, p.y, is ? "lit" : "");
        }
        for (const [w, p] of P) if (kids(w)) out.push(`<circle class="nd${has(told.get(w).has) ? " lit" : ""}" cx="${p.x}" cy="${p.y}" r="${small ? 4 : 5}"/>`);
        if (years) for (const id of hung) { const p = id === START ? start : P.get([...P.keys()].find(w => at(tree, w) === id)); out.push(`<circle class="end${has(rows[id]) ? " lit" : ""}" cx="${p.x}" cy="${p.y}" r="6"/>`); }
        this.lines.setAttribute("viewBox", `0 0 ${W} ${H}`); this.lines.innerHTML = out.join("") + marks.join("");

        /* what a person can press */
        const put = (p, x, v, w, h) => Object.assign(p.style, { left: x - w / 2 + "px", top: v - h / 2 + "px", width: w + "px", height: h + "px" });
        const pw = nb ? (small ? 60 : Math.min(label * 0.5, rh * 1.35)) : small ? 38 : Math.min(label * 0.36, rh * 1.4), ph = Math.min(rh - (nb ? 10 : 4), pw * 0.8);
        for (const id of ids) {
            const b = this.part("leaf " + id, "leaf", q => { const f = el("span", "leaf-pic", q); f.append(picture(id, { sizes: "180px", alt: "" })); const t = el("span", "leaf-text", q); el("b", "", t, short(id)); el("small", "", t); this.drag(q, id); q.addEventListener("click", () => { if (q.dragged) q.dragged = false; else this.onPick?.(id); }); });
            b.querySelector("small").textContent = small ? year(id) : `${BY[id].maker}, ${year(id)}`; put(b, right + (small ? 3 : 6) + label / 2, y(id), label, rh - 3); Object.assign(b.firstChild.style, { width: pw + "px", height: ph + "px" });
            const w = hung.includes(id) && id !== START ? [...P.keys()].find(q => at(tree, q) === id) : null, off = !hung.includes(id), sel = picked === id || chosen.includes(id), e = w === null ? null : told.get(w);
            b.className = `leaf${sel ? " picked" : ""}${off && !sel && id !== active ? " off" : ""}${id === active ? " active" : ""}${lit === null ? "" : has(rows[id]) ? " lit" : " unlit"}`; b.setAttribute("aria-pressed", sel);
            b.setAttribute("aria-label", `${The(id)}, ${BY[id].maker}, ${year(id)}.${off ? " Not on the tree." : id === START ? " The start of the trunk." : ` On its own branch: ${[e.came ? "gained " + said(e.came) : "", e.went ? "lost " + said(e.went) : ""].filter(Boolean).join(", ") || "no change"}.`}`);
            for (let i = 0; i < nb; i++) { const c = this.part(`box ${id} ${i}`, "box", q => q.addEventListener("click", () => this.onBox?.(id, i))), on = rows[id] >> i & 1, x = right + (small ? 6 : 12) + label + i * (bw + bg) + bw / 2; put(c, x, y(id), bw, Math.min(bw, rh - 8)); c.disabled = id !== active; c.className = `box${id === active ? " open" : off ? " later" : ""}${on ? " on" : ""}${id === active && wrong >> i & 1 ? " look" : ""}`; c.setAttribute("aria-pressed", !!on); c.setAttribute("aria-label", `${WORDS[i]}: ${the(id)}`); }
        }
        this.heads.forEach((h, i) => Object.assign(h.style, { left: right + (small ? 6 : 12) + label + i * (bw + bg) - 3 + "px", width: bw + 6 + "px", height: top - 4 + "px" }));
        if (picked && costs && tree !== null) for (const [w, p] of P) { const q = up(w), b = this.part("place " + w, "place", k => k.addEventListener("click", () => this.onPlace?.(k.way))), c = costs.get(w); b.way = w; b.className = "place" + (ask ? " ask" : ""); b.textContent = ask ? c : ""; put(b, q.x + Math.min(stub / 2, 18) + (years ? 0 : 0), p.y, ask ? 30 : 26, 26); b.setAttribute("aria-label", `Hang it here, on the branch to ${names(leaves(at(tree, w)))}${ask ? `. ${c} changes in all` : ""}`); }
        else if (this.onNode && !years && !active) for (const [w, p] of P) if (kids(w)) { const b = this.part("node " + w, "node", k => k.addEventListener("click", () => this.onNode(k.way))); b.way = w; put(b, p.x, p.y, 26, 26); b.setAttribute("aria-label", `Common ancestor of ${names(leaves(at(tree, w)))}`); }
        for (const [k, p] of this.parts) if (!p.used) { if (p === document.activeElement) this.lost = true; p.remove(); this.parts.delete(k); }
        const whole = [...told].filter(([, e]) => e.came | e.went).map(([w, e]) => `on the branch to ${names(leaves(at(tree, w)))}: ${[e.came ? "gained " + said(e.came) : "", e.went ? "lost " + said(e.went) : ""].filter(Boolean).join(", ")}`); this.tell.textContent = `The trunk starts with ${the(START)}. ` + whole.join(". ");
    }

    /* A mouse may also carry a controller to its branch. A finger taps twice, so that the page can still be scrolled. */
    drag(b, id) {
        b.addEventListener("pointerdown", e => {
            if (e.pointerType === "touch" || e.button || !this.onPlace || id === START) return; const x0 = e.clientX, y0 = e.clientY; let ghost = null;
            const move = q => { if (!ghost && Math.hypot(q.clientX - x0, q.clientY - y0) > 9) { b.dragged = true; if (this.s.picked !== id) this.onPick?.(id); ghost = b.firstChild.cloneNode(true); ghost.classList.add("ghost"); this.root.append(ghost); } if (ghost) { const r = this.root.getBoundingClientRect(); ghost.style.left = q.clientX - r.left + "px"; ghost.style.top = q.clientY - r.top + "px"; } };
            const up = q => { removeEventListener("pointermove", move); removeEventListener("pointerup", up); if (!ghost) return; ghost.remove(); setTimeout(() => { b.dragged = false; }); const near = [...this.parts.values()].filter(p => p.classList.contains("place")).map(p => { const r = p.getBoundingClientRect(); return [Math.hypot(q.clientX - r.left - r.width / 2, q.clientY - r.top - r.height / 2), p]; }).sort((a, c) => a[0] - c[0])[0]; if (near && near[0] < 42) this.onPlace(near[1].way); };
            addEventListener("pointermove", move); addEventListener("pointerup", up);
        });
    }
}

/* Arrow keys and a D-pad walk from one button to the nearest one in that direction. */
export function walk(root, dir) {
    const all = [...root.querySelectorAll("button:not(:disabled)")].filter(b => b.offsetParent), now = root.contains(document.activeElement) && document.activeElement.matches("button") ? document.activeElement : null; if (!all.length) return; if (!now) return (root.querySelector(".box.open, .place, .trait-box") || all[0]).focus();
    const c = b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, [x, y] = c(now), [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir];
    const best = all.filter(b => b !== now).map(b => { const [u, v] = c(b), along = (u - x) * dx + (v - y) * dy, side = Math.abs((u - x) * dy) + Math.abs((v - y) * dx); return [along > 3 ? along + 2.2 * side : Infinity, b]; }).sort((a, b) => a[0] - b[0])[0]; if (best && best[0] < Infinity) best[1].focus();
}
