/* The switch from its side, the pin it leads to, and the program that counts. The cap goes down with the finger, the copper
   bar under it lands on two contacts and springs up again. */

const NS = "http://www.w3.org/2000/svg";
export const svg = (n, a, p, t) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t !== undefined) e.textContent = t; if (p) p.append(e); return e; };

const GAP = 56, DOWN = 66, TOP = 58, BAR = 175;

/* How high the bar hangs over the contacts at a time in milliseconds. times: its changes, the first one at 0. Pressed down
   it comes from above and flies after every second change, let go it is the other way around. lead: how long the way down
   and the way up take. */
export function height(times, t, down, lead = 0.5) {
    if (down && t < 0) return Math.min(GAP, GAP * -t / lead);
    if (!down && t < 0) return 0;
    let i = 0; while (i + 1 < times.length && times[i + 1] <= t) i++;
    if (i % 2 !== (down ? 1 : 0)) return 0;
    if (i === times.length - 1) return Math.min(GAP, GAP * (t - times[i]) / lead);
    const long = times[i + 1] - times[i], most = Math.max(...times.slice(1).map((v, k) => v - times[k])), x = (t - times[i]) / long;
    return 4 * x * (1 - x) * (7 + 25 * long / most);
}

export function scene(root, slim, press) {
    root.replaceChildren(); const s = svg("svg", { viewBox: slim ? "0 0 372 318" : "0 0 680 256", role: "group", "aria-label": "The switch, the pin and the program" }, root), text = (x, y, t, c = "", size = 15, anchor = "middle") => svg("text", { x, y, "text-anchor": anchor, "font-size": size, class: c }, s, t);
    const k = svg("g", { transform: slim ? "translate(18 2)" : "translate(4 2)" }, s), way = slim ? "M86 224V238M262 224V246H300V262" : "M86 224V238M262 224V240H362V128H398";
    // The wires behind everything: one contact leads to ground, the other to the pin.
    svg("path", { d: way, class: "wire" }, k); if (!slim) svg("path", { d: "M518 128H546", class: "wire thin" }, k);
    svg("path", { d: "M68 239H104M75 245H97M82 251H90", class: "wire" }, k); const lit = svg("path", { d: way, class: "lit" }, k);
    const p = svg("g", { class: "press" }, k); svg("rect", { x: 18, y: 0, width: 312, height: 228, rx: 18, class: "zone" }, p);
    const cap = svg("g", {}, p); svg("rect", { x: 118, y: 6, width: 112, height: 46, rx: 12, class: "cap" }, cap); svg("rect", { x: 130, y: 12, width: 88, height: 5, rx: 2.5, class: "shine" }, cap); svg("rect", { x: 152, y: 52, width: 44, height: 7, class: "stem" }, cap);
    const spring = svg("path", { class: "spring" }, p), bar = svg("g", {}, p); svg("rect", { x: 54, y: BAR - 1, width: 240, height: 12, rx: 6, class: "copper" }, bar); for (const x of [86, 262]) svg("path", { d: `M${x - 15} ${BAR + 10}h30a15 11 0 0 1-30 0z`, class: "copper" }, bar);
    for (const x of [86, 262]) { svg("rect", { x: x - 27, y: 196, width: 54, height: 12, rx: 3, class: "copper" }, p); svg("rect", { x: x - 5, y: 207, width: 10, height: 18, class: "leg" }, p); }
    svg("path", { d: "M30 212V52a10 10 0 0 1 10-10H106V54H46a4 4 0 0 0-4 4V207H306V58a4 4 0 0 0-4-4H242V42H308a10 10 0 0 1 10 10V212a7 7 0 0 1-7 7H37a7 7 0 0 1-7-7z", class: "case" }, p);
    const B = slim ? { pin: [8, 262, 170, 50], sum: [194, 262, 170, 50] } : { pin: [402, 72, 116, 112], sum: [554, 72, 118, 112] }, box = ([x, y, w, h], c) => svg("rect", { x, y, width: w, height: h, rx: 13, class: "box " + c }, s);
    const one = box(B.pin, "pin"); box(B.sum, "sum"); let digit, count;
    if (slim) { text(20, 292, "The pin reads", "", 14.5, "start"); text(206, 292, "It counted", "", 14.5, "start"); digit = text(154, 298, "1", "digit", 30); count = text(334, 298, "0", "digit", 30); }
    else { text(460, 60, "The pin reads"); text(613, 60, "It counted"); digit = text(460, 148, "1", "digit", 56); count = text(613, 148, "0", "digit", 56); }
    press(p, "Press the button");
    return { set({ cap: c, up, n }) {
        const y = c * DOWN, low = BAR - up, d = (low - TOP - y) / 10, closed = up <= 0; let q = `M174 ${TOP + y}`; for (let i = 0; i < 10; i++) q += `L${i === 9 ? 174 : 174 + (i % 2 ? 17 : -17)} ${(TOP + y + (i + 1) * d).toFixed(1)}`;
        cap.setAttribute("transform", `translate(0 ${y.toFixed(1)})`); bar.setAttribute("transform", `translate(0 ${(-up).toFixed(1)})`); spring.setAttribute("d", q); lit.classList.toggle("on", closed); one.classList.toggle("on", closed);
        digit.textContent = closed ? "0" : "1"; digit.classList.toggle("on", closed); count.textContent = n.toLocaleString("en-US"); s.classList.toggle("down", c > 0);
    } };
}
export const OPEN = GAP;
