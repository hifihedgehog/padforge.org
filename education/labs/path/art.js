/* The path lab: the street. A machine is a house, its address is the house number, a port is a door. The upper half shows the
   street with your PC and four houses, the lower half the front of the house that a request has reached. */

import { MACHINES, ME, ip } from "./model.js";

const NS = "http://www.w3.org/2000/svg";
export const svg = (n, a, p, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; if (p) p.append(e); return e; };

/* The laptop, its screen w wide, standing on the line y with its left edge at x. */
function laptop(p, x, y, w, words, live) {
    const h = w * .6, g = svg("g", { class: "me" + (live ? " live" : "") }, p);
    svg("rect", { x: x + w * .06, y: y - h - 8, width: w * .88, height: h, rx: 6, class: "lid" }, g); svg("rect", { x: x + w * .06 + 5, y: y - h - 3, width: w * .88 - 10, height: h - 10, rx: 2.5, class: "screen" }, g);
    svg("path", { d: `M${x} ${y - 8}H${x + w}l-5 8H${x + 5}z`, class: "base" }, g);
    if (words) svg("text", { x: x + w / 2, y: y - h / 2 - 7 + w * .085, "text-anchor": "middle", class: "on-screen", "font-size": w * (words.length > 3 ? .17 : .26) }, g, words);
}

/* A house with its number. */
function house(p, m, x, y, w, h, { lit, seen, asked, slim }) {
    const roof = w * .27, g = svg("g", { class: "house" + (lit ? " lit" : "") + (seen ? " seen" : "") + (asked ? " asked" : "") }, p);
    svg("path", { d: `M${x} ${y}V${y - h}L${x + w / 2} ${y - h - roof}L${x + w} ${y - h}V${y}z`, class: "wall" }, g);
    svg("circle", { cx: x + w / 2, cy: y - h - roof * .32, r: w * .062, class: "window" }, g);
    svg("text", { x: x + w / 2, y: y - h / 2 + w * .13, "text-anchor": "middle", class: "number", "font-size": w * .4 }, g, m.last);
    svg("text", { x: x + w / 2, y: y + 19, "text-anchor": "middle", class: "address", "font-size": slim ? 13 : 14 }, g, slim ? "." + m.last : ip(m));
    if (seen) svg("text", { x: x + w / 2, y: y + 37, "text-anchor": "middle", class: "name", "font-size": slim ? 13 : 14 }, g, slim ? m.name : m.name + ".local");
}

/* A door with the port over it. what: closed, open, nobody. */
function door(p, port, x, y, w, h, { what, who, status, now }) {
    const g = svg("g", { class: `door ${what}${now ? " now" : ""}` }, p);
    if (what === "open") svg("path", { d: `M${x} ${y}H${x + w}L${x + w * 1.45} ${y + 26}H${x - w * .45}z`, class: "light" }, g);
    svg("rect", { x, y: y - h, width: w, height: h, rx: 3, class: "way" }, g);
    if (what === "open") { svg("path", { d: `M${x} ${y - h}L${x - w * .32} ${y - h + 9}V${y + 9}L${x} ${y}z`, class: "leaf" }, g); svg("text", { x: x + w / 2, y: y - h / 2 + 8, "text-anchor": "middle", class: "status", "font-size": w * (String(status).length > 3 ? .24 : .4) }, g, status); }
    if (what === "closed") svg("circle", { cx: x + w * .82, cy: y - h * .46, r: 3.4, class: "knob" }, g);
    if (what === "nobody") svg("text", { x: x + w / 2, y: y - h / 2 + 5, "text-anchor": "middle", class: "none", "font-size": 13 }, g, "nobody");
    svg("text", { x: x + w / 2, y: y - h - 10, "text-anchor": "middle", class: "port", "font-size": 19 }, g, port);
    svg("text", { x: x + w / 2, y: y + 40, "text-anchor": "middle", class: "who", "font-size": 13.5 }, g, who || "");
}

/* The picture. show(state) draws one moment: { step, part, trip, seen, extra }, where step is the newest one and part the trip's
   steps so far. seen holds the machines whose names are known. */
export function street(root) {
    const s = svg("svg", { "aria-hidden": "true" }, root); let W = 0, H = 0, last = null;
    new ResizeObserver(() => { const b = root.getBoundingClientRect(), k = Math.max(1, Math.min(b.width / 680, b.height / 470)); W = Math.round(b.width / k); H = Math.round(b.height / k); if (W && H) { s.setAttribute("viewBox", `0 0 ${W} ${H}`); show(last, true); } }).observe(root);
    function show(state, still) {
        last = state; if (!W || !H) return; s.replaceChildren(); s.classList.toggle("still", !!still);
        const slim = W < 520, { step = null, trip = null, seen = new Set(), done = false } = state || {}, lw = slim ? 66 : 108, x0 = slim ? 84 : 172, gap = slim ? 9 : 22, hw = (W - x0 - (slim ? 4 : 16) - 3 * gap) / 4;
        const top = slim ? 62 : 58, hh = Math.min(hw * .86, H * .19), y = top + hw * .27 + hh, fy = y + 52, me = [slim ? 6 : 18, lw];
        const at = trip && trip.machine, i = at ? MACHINES.indexOf(at) : -1, cx = k => x0 + k * (hw + gap) + hw / 2, had = n => trip && trip.steps.slice(0, state.part).some(q => q.at === n && q.ok), asked = step && step.at === "name" && !step.skip;
        const fx = slim ? 4 : 18, fw = W - 2 * fx, fh = H - fy - (slim ? 6 : 14), hx = x0 + i * (hw + gap), front = had("address");
        if (front) { svg("path", { d: `M${hx} ${y}L${fx} ${fy}H${fx + fw}L${hx + hw} ${y}z`, class: "lens" }, s); svg("rect", { x: fx, y: fy, width: fw, height: fh, rx: 14, class: "front" }, s); }
        else svg("rect", { x: fx, y: fy, width: fw, height: fh, rx: 14, class: "empty" }, s);
        svg("path", { d: `M0 ${y}H${W}`, class: "ground" }, s);
        // the way of the request: a call to everybody, then a line to one house
        if (asked) {
            const by = top - 26, g = svg("g", { class: "call" }, s), x = me[0] + lw / 2, up = y - lw * .6 - 14;
            svg("path", { d: `M${x} ${up}V${by}H${cx(3)}`, pathLength: 1, class: "run" }, g); for (let k = 0; k < 4; k++) svg("path", { d: `M${cx(k)} ${by}V${y - hh - hw * .27 - 5}`, class: "drop", style: `--k:${k}` }, g);
            svg("text", { x: slim ? 6 : x + 12, y: by - 11, class: "ask", "font-size": slim ? 14 : 16 }, g, `Who is ${step.asked}?`);
        }
        MACHINES.forEach((m, k) => house(s, m, x0 + k * (hw + gap), y, hw, hh, { lit: had("address") && k === i || asked && step.who === m, seen: seen.has(m), asked, slim }));
        const status = trip && had("port") && trip.steps.slice(0, state.part).some(q => q.at === "program") ? (trip.status || "?") : done && trip && !trip.program ? "?" : "";
        laptop(s, me[0], y, lw, status ? String(status) : "", !!status);
        svg("text", { x: me[0] + lw / 2, y: y + 19, "text-anchor": "middle", class: "address", "font-size": slim ? 13 : 14 }, s, slim ? "." + ME.split(".").pop() : ME); svg("text", { x: me[0] + lw / 2, y: y + 37, "text-anchor": "middle", class: "you", "font-size": slim ? 13 : 14 }, s, "Your PC");
        const lost = trip && !at && trip.steps.slice(0, state.part).some(q => q.at === "address");
        if (lost) svg("path", { d: `M${me[0] + lw + 2} ${y}H${W}`, pathLength: 1, class: "beam run" }, s);
        if (!front) { svg("text", { x: W / 2, y: fy + (H - fy) / 2, "text-anchor": "middle", class: "calm", "font-size": slim ? 14 : 16 }, s, lost ? "No house has that number" : done ? "No house was reached" : "The house you reach opens here"); return; }
        // the front of the house
        svg("path", { d: `M${me[0] + lw + 2} ${y}H${cx(i)}`, pathLength: 1, class: "beam" + (step.at === "address" ? " run" : "") }, s);
        const doors = Object.keys(at.doors).map(Number); if (!doors.includes(trip.port)) doors.push(trip.port); doors.sort((a, b) => a - b);
        const dw = slim ? 56 : 74, dh = Math.min(slim ? 92 : 112, fh - 108), dg = slim ? Math.min(28, (fw - 24 - doors.length * dw) / Math.max(1, doors.length - 1)) : 40, all = doors.length * dw + (doors.length - 1) * dg, dx = slim ? fx + (fw - all) / 2 : fx + fw - all - 44, dy = fy + fh - 58;
        if (!slim) { svg("text", { x: fx + 24, y: fy + fh / 2 - 18, class: "title", "font-size": 24 }, s, ip(at)); svg("text", { x: fx + 24, y: fy + fh / 2 + 8, class: "sub", "font-size": 16 }, s, seen.has(at) ? at.name + ".local" : cap(at.kind)); svg("text", { x: fx + 24, y: fy + fh / 2 + 31, class: "sub", "font-size": 14 }, s, seen.has(at) ? at.kind : ""); }
        const hit = had("port") || step.at === "port" || step.at === "program", talk = step.at === "program";
        doors.forEach((d, k) => { const mine = d === trip.port && hit, who = at.doors[d]; door(s, d, dx + k * (dw + dg), dy, dw, dh, { what: !who ? (mine ? "nobody" : "closed") : mine && talk ? "open" : "closed", who: who || "", status: trip.status || "?", now: mine }); });
        if (hit) { const k = doors.indexOf(trip.port), ex = dx + k * (dw + dg) + dw / 2, ty = dy - dh - 34; svg("path", { d: `M${cx(i)} ${fy}V${fy + 14}H${ex}V${ty}`, pathLength: 1, class: "beam" + (step.at === "port" ? " run" : "") }, s); svg("path", { d: `M${ex - 6} ${ty - 1}L${ex} ${ty + 7}L${ex + 6} ${ty - 1}z`, class: "tip" }, s); }
    }
    return show;
}
const cap = t => t[0].toUpperCase() + t.slice(1);
