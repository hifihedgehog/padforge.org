/* A controller to press: the picture of the real one, or a plain drawing, with a button of the page over each place. The picture is
   960 wide, only its upper part is shown, and every place has its center and its size in those units. */

import { picture } from "../lib/museum.js";
import { PLACES } from "./model.js";

const four = (x, y, d, r, e = d) => ({ a: [x, y + e, r], b: [x + d, y, r], x: [x - d, y, r], y: [x, y - e, r] });
const cross = (x, y, d) => ({ dpup: [x, y - d, 24], dpdown: [x, y + d, 24], dpleft: [x - d, y, 24], dpright: [x + d, y, 24] });

/* print: what stands on the button of the real thing. */
export const ART = {
    xbox360: { pic: "xbox360", alt: "Xbox 360 controller", at: { ...four(763, 166, 74, 36, 78), back: [376, 166, 25], start: [584, 166, 25], leftstick: [200, 165, 60], rightstick: [620, 330, 66], ...cross(335, 330, 48) }, print: { a: "A", b: "B", x: "X", y: "Y", back: "Back", start: "Start", leftshoulder: "LB", rightshoulder: "RB", lefttrigger: "LT", righttrigger: "RT" } },
    ds4: { pic: "ds4", alt: "DualShock 4", at: { ...four(790, 179, 72, 35, 73), back: [277, 81, 25], start: [683, 81, 25], leftstick: [321, 313, 56], rightstick: [639, 313, 56], ...cross(170, 179, 52) }, print: { a: "Cross", b: "Circle", x: "Square", y: "Triangle", back: "Share", start: "Options", leftshoulder: "L1", rightshoulder: "R1", lefttrigger: "L2", righttrigger: "R2" } },
    // The museum has the successor of this controller. The places and signs that count here are the same on both.
    switch: { pic: "switch2pro", alt: "Switch 2 Pro Controller, the successor of the Switch Pro, with the same letters in the same places", at: { ...four(737, 207, 81, 40, 69), back: [362, 131, 27], start: [600, 131, 27], leftstick: [211, 207, 66], rightstick: [601, 346, 70], ...cross(337, 348, 50) }, print: { a: "B", b: "A", x: "Y", y: "X", back: "\u2212", start: "+", leftshoulder: "L", rightshoulder: "R", lefttrigger: "ZL", righttrigger: "ZR" } },
    plain: { alt: "", at: { ...four(745, 178, 78, 38), back: [420, 178, 25], start: [540, 178, 25], leftstick: [365, 330, 54], rightstick: [595, 330, 54], ...cross(215, 178, 56) }, print: {} },
};

const NS = "http://www.w3.org/2000/svg";
const svg = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };

/* A pad that is nobody's: gray, with the places that a line names and no sign on any of them. */
function plain(has) {
    const s = svg("svg", { viewBox: "0 0 960 430", class: "names-plain" }), at = ART.plain.at;
    svg("path", { d: "M165 34 Q190 14 250 18 H710 Q770 14 795 34 C880 50 925 130 940 260 L958 470 H2 L20 260 C35 130 80 50 165 34 Z", class: "body" }, s);
    if (has("dpup")) svg("path", { d: "M190 96 h50 v57 h57 v50 h-57 v57 h-50 v-57 h-57 v-50 h57 Z", class: "part" }, s);
    for (const k of ["a", "b", "x", "y", "back", "start", "leftstick", "rightstick"]) if (has(k)) svg(k === "back" || k === "start" ? "rect" : "circle", k === "back" || k === "start" ? { x: at[k][0] - 28, y: 164, width: 56, height: 28, rx: 14, class: "part" } : { cx: at[k][0], cy: at[k][1], r: at[k][2], class: "part" }, s);
    return s;
}

/* art: a key of ART. has(key): is there such a place? press(key, down): null for a picture that can't be pressed. Gives { show(key, down), point(key) }. */
export function padView(root, art, has, press) {
    const A = ART[art] || ART.plain, live = {}; root.replaceChildren(); root.className = "names-pad"; root.setAttribute("role", "group"); root.setAttribute("aria-label", "The controller");
    const shot = document.createElement("div"); shot.className = "names-shot"; shot.append(A.pic ? picture(A.pic, { view: "front", alt: A.alt, sizes: "560px" }) : plain(has)); root.append(shot);
    const over = svg("svg", { viewBox: "0 0 960 430", class: "names-keys" }, root), keys = PLACES.filter(p => has(p.key));
    const ring = svg("circle", { class: "pad-ring", r: 50 }, over); ring.style.display = "none";
    const live1 = (e, p) => {
        const sign = A.print[p.key]; e.setAttribute("aria-label", p.short + (/^(Bottom|Right|Left|Top|Up|Down)$/.test(p.short) ? (p.key.startsWith("dp") ? " on the cross" : " button") : "") + (sign && sign !== p.short ? `, marked ${sign === "\u2212" ? "minus" : sign === "+" ? "plus" : sign}` : "")); e.dataset.key = p.key; live[p.key] = e;
        if (!press) return;
        let id = null, held = false; const up = q => { if (q.pointerId === id) { id = null; press(p, 0); } };
        e.setAttribute("role", "button"); e.setAttribute("tabindex", "0"); e.classList.add("live");
        e.addEventListener("pointerdown", q => { q.preventDefault(); id = q.pointerId; try { e.setPointerCapture(id); } catch { } press(p, 1); }); e.addEventListener("pointerup", up); e.addEventListener("pointercancel", up);
        e.addEventListener("keydown", q => { if ((q.key === " " || q.key === "Enter") && !q.repeat) { q.preventDefault(); held = true; press(p, 1); } });
        e.addEventListener("keyup", q => { if (held && (q.key === " " || q.key === "Enter")) { held = false; press(p, 0); } }); e.addEventListener("blur", () => { if (held) { held = false; press(p, 0); } });
    };
    for (const p of keys) if (A.at[p.key]) { const [x, y, r] = A.at[p.key]; live1(svg("circle", { cx: x, cy: y, r, class: "pad-key" }, over), p); }
    for (const p of keys) if (/shoulder|trigger/.test(p.key)) { const t = document.createElement("span"); t.className = "names-tab " + p.key; t.textContent = p.short; root.append(t); live1(t, p); }
    return {
        show(k, on) { live[k]?.classList.toggle("on", !!on); },
        point(k) { const q = A.at[k]; ring.style.display = q ? "" : "none"; if (q) { ring.setAttribute("cx", q[0]); ring.setAttribute("cy", q[1]); ring.setAttribute("r", q[2] + 12); } },
    };
}

/* A small picture for a card or the head of a table. */
export const thumb = (art, has = () => true) => ART[art]?.pic ? picture(ART[art].pic, { view: "front", alt: "", sizes: "110px" }) : plain(k => !/stick/.test(k) || has(k));
