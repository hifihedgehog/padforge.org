/* The parts on the table and the pictures of the cards, drawn plain, and four small signs for what a player works. No part on the
   table shows a product. Each part has svg, out (where its cables leave it) and show(value), which moves it. */

const NS = "http://www.w3.org/2000/svg"; let count = 0;
const make = (inside, box = "0 0 160 120") => { const s = document.createElementNS(NS, "svg"); s.setAttribute("viewBox", box); s.setAttribute("aria-hidden", "true"); s.setAttribute("focusable", "false"); s.innerHTML = inside; return s; };
const shine = (id, light, dark) => `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></linearGradient>`;
const shade = (x, y, rx, ry = 9) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#000" opacity=".22"/>`;
const TONES = { ember: ["#ff9057", "#e2561b", "#a83a0a"], blue: ["#7fc4ea", "#2f86b8", "#1a5f88"], green: ["#74d6a0", "#2c9a62", "#1b6d43"], violet: ["#d3bbff", "#8d63d6", "#5b3a9c"], yellow: ["#f7d980", "#c8942a", "#8a6200"] };

/* A round button on a ring. It goes down when somebody presses it. */
function dome(tone, mark = "") {
    const id = "p" + ++count, [a, b, c] = TONES[tone];
    const svg = make(`<defs>${shine(id, a, b)}${shine(id + "r", "#5b6a7f", "#333f50")}</defs>${shade(80, 100, 70, 14)}
        <path d="M12 78v12c0 14 30 24 68 24s68-10 68-24V78z" fill="#242e3b"/><ellipse cx="80" cy="78" rx="68" ry="25" fill="url(#${id}r)"/><ellipse cx="80" cy="77" rx="58" ry="20" fill="#1a222d"/>
        <g class="moves"><path d="M27 60v16c0 11 24 19 53 19s53-8 53-19V60z" fill="${c}"/><ellipse cx="80" cy="60" rx="53" ry="20" fill="url(#${id})"/><ellipse cx="64" cy="53" rx="24" ry="6" fill="#fff" opacity=".3"/>${mark ? `<text x="80" y="69" text-anchor="middle" font-size="24" font-weight="700" fill="#fff">${mark}</text>` : ""}</g>`);
    const g = svg.querySelector(".moves"); return { svg, show(v) { g.style.transform = `translateY(${v * 9}px)`; } };
}

/* A pedal from the side. It turns around its heel. */
function pedal() {
    const id = "p" + ++count, svg = make(`<defs>${shine(id, ...TONES.blue)}</defs>${shade(82, 107, 68, 8)}<rect x="14" y="94" width="134" height="12" rx="6" fill="#333f50"/><rect x="14" y="92" width="134" height="7" rx="3.5" fill="#5b6a7f"/>
        <path class="spring" d="M118 92l-8-7 16-7-16-7 16-7-8-7" fill="none" stroke="#8a97a9" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
        <g class="moves"><rect x="22" y="76" width="126" height="16" rx="8" fill="${TONES.blue[2]}"/><rect x="22" y="72" width="126" height="14" rx="7" fill="url(#${id})"/>${[48, 64, 80, 96, 112, 128].map(x => `<path d="M${x} 75v8" stroke="#fff" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/>`).join("")}</g><circle cx="30" cy="86" r="10" fill="#242e3b"/><circle cx="30" cy="86" r="4" fill="#8a97a9"/>`);
    const g = svg.querySelector(".moves"), s = svg.querySelector(".spring"); g.style.transformOrigin = "30px 86px"; s.style.transformOrigin = "118px 92px";
    const p = { svg, show(v) { g.style.transform = `rotate(${-25 + 21 * v}deg)`; s.style.transform = `scaleY(${1 - .82 * v})`; } }; p.show(0); return p;
}

/* A stick on a box. flat: a wide, flat top for a foot. */
function stick(tone, flat = false) {
    const id = "p" + ++count, [a, b, c] = TONES[tone];
    const svg = make(`<defs>${shine(id, a, b)}${shine(id + "r", "#5b6a7f", "#333f50")}</defs>${shade(80, 108, 58, 9)}<rect x="28" y="78" width="104" height="30" rx="10" fill="#242e3b"/><rect x="28" y="73" width="104" height="28" rx="10" fill="url(#${id}r)"/><ellipse cx="80" cy="78" rx="30" ry="8" fill="#1a222d"/>
        <path class="shaft" stroke="#8a97a9" stroke-width="${flat ? 13 : 9}" stroke-linecap="round"/><g class="moves">${flat ? `<path d="M-46-2v9c0 8 20 14 46 14s46-6 46-14v-9z" fill="${c}"/><ellipse cx="0" cy="-2" rx="46" ry="14" fill="url(#${id})"/><ellipse cx="-14" cy="-6" rx="20" ry="4.5" fill="#fff" opacity=".3"/>` : `<circle r="17" fill="url(#${id})"/><circle cx="-5" cy="-6" r="5" fill="#fff" opacity=".4"/>`}</g>`);
    const g = svg.querySelector(".moves"), s = svg.querySelector(".shaft"), high = flat ? 46 : 32;
    const p = { svg, show(v) { const [x, y] = v || [0, 0], X = 80 + x * 28, Y = high - y * 11 + Math.abs(x) * 5; s.setAttribute("d", `M80 78L${X} ${Y}`); g.setAttribute("transform", `translate(${X} ${Y}) rotate(${flat ? x * 12 : 0})`); } }; p.show(); return p;
}

/* A tube to blow into and to suck on. Two arrows at its end show which way the air goes. */
function tube() {
    const svg = make(`${shade(112, 108, 42, 8)}<path d="M116 70C116 22 84 12 48 34" fill="none" stroke="#5b6a7f" stroke-width="12" stroke-linecap="round"/><path d="M116 70C116 22 84 12 48 34" fill="none" stroke="#a9b4c4" stroke-width="12" stroke-dasharray="3 5"/>
        <rect x="80" y="68" width="68" height="38" rx="9" fill="#242e3b"/><rect x="80" y="64" width="68" height="37" rx="9" fill="#4a586c"/><circle cx="98" cy="83" r="6" class="one"/><circle cx="130" cy="83" r="6" class="two"/><path d="M52 31L30 45" stroke="#eef2f7" stroke-width="15" stroke-linecap="round"/><path d="M31 44.500l-3 2" stroke="#8a97a9" stroke-width="9" stroke-linecap="round"/>
        <g class="air in" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 22h24M20 14l9 8-9 8"/></g><g class="air out" fill="none" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M30 74H6M15 66l-9 8 9 8"/></g>`);
    const [a, b] = svg.querySelectorAll(".air"); return { svg, show(v, which) { (which === "suck" ? b : a).classList.toggle("on", v > .5); } };
}

/* A thin stick for the lips, held by an arm. */
function mouth() {
    const id = "p" + ++count, svg = make(`<defs>${shine(id, ...TONES.green)}</defs>${shade(124, 109, 30, 7)}<path d="M126 104V64" stroke="#5b6a7f" stroke-width="11" stroke-linecap="round"/><rect x="100" y="98" width="52" height="10" rx="5" fill="#333f50"/><rect x="108" y="48" width="38" height="26" rx="9" fill="#4a586c"/><circle cx="108" cy="61" r="9" fill="#242e3b"/><path class="shaft" stroke="#c9d1dc" stroke-width="7" stroke-linecap="round"/><g class="moves"><circle r="13" fill="url(#${id})"/><circle cx="-4" cy="-4" r="4" fill="#fff" opacity=".4"/></g>`);
    const g = svg.querySelector(".moves"), s = svg.querySelector(".shaft"), p = { svg, show(v) { const [x, y] = v || [0, 0], X = 30 + x * 13, Y = 61 - y * 24; s.setAttribute("d", `M106 61L${X} ${Y}`); g.setAttribute("transform", `translate(${X} ${Y})`); } }; p.show(); return p;
}

/* A small plate for the lower lip. */
function lip() {
    const id = "p" + ++count, svg = make(`<defs>${shine(id, ...TONES.ember)}</defs>${shade(116, 109, 34, 7)}<path d="M118 100C118 58 100 50 74 52" fill="none" stroke="#5b6a7f" stroke-width="11" stroke-linecap="round"/><path d="M118 100C118 58 100 50 74 52" fill="none" stroke="#a9b4c4" stroke-width="11" stroke-dasharray="3 5"/><rect x="90" y="96" width="56" height="12" rx="6" fill="#333f50"/><g class="moves"><rect x="22" y="43" width="58" height="19" rx="9.5" fill="${TONES.ember[2]}"/><rect x="22" y="39" width="58" height="19" rx="9.5" fill="url(#${id})"/><rect x="30" y="43" width="30" height="4.5" rx="2.2" fill="#fff" opacity=".35"/></g>`);
    const g = svg.querySelector(".moves"); g.style.transformOrigin = "78px 52px"; return { svg, show(v) { g.style.transform = `rotate(${v * -16}deg)`; } };
}

/* out: where the cables leave the drawing, from 0 to 1 of its width and height. */
export const DRAW = {
    big: () => ({ ...dome("ember"), out: { big: [.5, .5] } }), pedal: () => ({ ...pedal(), out: { pedal: [.12, .74] } }), stick: () => ({ ...stick("green"), out: { stick: [.5, .64] } }), tube: () => ({ ...tube(), out: { puff: [.61, .56], suck: [.82, .56] } }),
    mouth: () => ({ ...mouth(), out: { mouth: [.8, .42] } }), lip: () => ({ ...lip(), out: { lip: [.76, .82] } }), foot: () => ({ ...stick("green", true), out: { foot: [.5, .64] } }),
    one: () => ({ ...dome("ember", "1"), out: { one: [.5, .5] } }), two: () => ({ ...dome("blue", "2"), out: { two: [.5, .5] } }), three: () => ({ ...dome("yellow", "3"), out: { three: [.5, .5] } }),
};

/* A button on top of a box, seen from the front and above. */
const knob = (x, y, rx, face, side, up = 5) => `<path d="M${x - rx} ${y - up}v${up}a${rx} ${rx * .68} 0 0 0 ${2 * rx} 0v${-up}z" fill="${side}"/><ellipse cx="${x}" cy="${y - up}" rx="${rx}" ry="${rx * .68}" fill="${face}"/>`;
const tint = (id, a, b) => `<defs>${shine(id, a, b)}</defs>`;

/* Pictures of cards that have no photo. They follow what was printed then: the maker's paper of June 1983, his ad of October 1982, the
   club's paper of February 1983 and the order form of 1989. The plate gives way to its photo as soon as the museum has one. */
export const PICTURES = {
    mouth: () => { const id = "p" + ++count; return make(`${tint(id, "#66768c", "#2c3848")}${shade(127, 110, 28, 6)}<path d="M138 109V74q0-20-20-20H98" fill="none" stroke="#333f50" stroke-width="22" stroke-linejoin="round"/><path d="M134 108V74q0-16-16-16H98" fill="none" stroke="#5b6a7f" stroke-width="5"/><path d="M70 70C66 92 44 78 40 92s26 18 52 10" fill="none" stroke="#8a97a9" stroke-width="3.5" stroke-linecap="round"/>
        <g transform="translate(84 50) rotate(30)"><rect x="-26" y="-28" width="54" height="56" rx="7" fill="url(#${id})"/><rect x="-26" y="-28" width="13" height="56" rx="5" fill="#242e3b"/><ellipse cx="-24" cy="0" rx="5" ry="12" fill="#5b6a7f"/><path d="M-24 0H-48" stroke="#c9d1dc" stroke-width="6"/><rect x="-70" y="-10" width="28" height="20" rx="10" fill="${TONES.ember[1]}"/><rect x="-65" y="-7" width="14" height="5" rx="2.5" fill="#fff" opacity=".4"/></g>`, "16 2 140 114"); },
    five: () => { const id = "p" + ++count; return make(`${tint(id, "#5b6a7f", "#2f3b4b")}${shade(80, 108, 74, 9)}<path d="M112 30C116 12 140 8 154 14" fill="none" stroke="#8a97a9" stroke-width="4" stroke-linecap="round"/><path d="M34 30h92l20 50H14z" fill="url(#${id})"/><path d="M14 80h132l-3 27H17z" fill="#222c39"/>
        ${[[38, 34], [122, 34], [135, 76], [25, 76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.8" fill="#c9d1dc"/>`).join("")}${knob(48, 49, 12, TONES.ember[1], TONES.ember[2])}${[[98, 44], [78, 56], [119, 56], [99, 69]].map(([x, y]) => knob(x, y, 12, "#f4f7fb", "#aab5c5")).join("")}`, "6 4 150 114"); },
    pencil: () => { const id = "p" + ++count; return make(`${tint(id, "#5b6a7f", "#2f3b4b")}${shade(84, 110, 60, 7)}<path d="M46 46h76l12 44H34z" fill="url(#${id})"/><path d="M34 90h100l-2 20H36z" fill="#222c39"/><path d="M44 54H124" stroke="#e8c48a" stroke-width="3"/><ellipse cx="90" cy="67" rx="25" ry="11" fill="#1a222d"/><path d="M82 66L84 12q6-7 12 0l2 54q-8 7-16 0z" fill="#3b4859"/><path d="M86.5 58L88 17" stroke="#8a97a9" stroke-width="3" stroke-linecap="round"/>${knob(56, 70, 10, "#e5484d", "#9c2226", 4)}
        <g transform="translate(53 62) rotate(13)"><path d="M-5-38H5V34H-5z" fill="#ffc94d"/><path d="M1.5-38H5V34H1.5z" fill="#d99a1f"/><path d="M-5 34H5L0 48z" fill="#f3d9b0"/><path d="M-1.7 43.2h3.4L0 48z" fill="#1a222d"/><path d="M-5-46q5-4 10 0v8H-5z" fill="#ef8f8f"/><path d="M-5-40H5v4H-5z" fill="#aab5c5"/></g><g fill="none" stroke="#e8c48a" stroke-width="3" stroke-linejoin="round"><path d="M43.8 54l4.5-3H61l4 3"/><path d="M35.5 84.500l4-3H54l5 3h73.5"/></g>`, "24 2 120 116"); },
    letter: () => { const id = "p" + ++count; return make(`${tint(id, "#f4f7fb", "#c9d1dc")}${shade(80, 108, 62, 7)}<path d="M36 52V16q0-4 4-4h80q4 0 4 4v36" fill="#fff" stroke="#aab5c5" stroke-width="1.5"/><path d="M48 24h42M48 33h64" stroke="#8a97a9" stroke-width="3" stroke-linecap="round"/><rect x="22" y="40" width="116" height="66" rx="6" fill="url(#${id})"/><path d="M24 102L66 70M136 102L94 70" stroke="#aab5c5" stroke-width="2"/><path d="M24 43q28 26 48 38 8 5 16 0 20-12 48-38" fill="#e4e9f0" stroke="#aab5c5" stroke-width="2" stroke-linejoin="round"/>`, "14 6 132 112"); },
    free: () => { const id = "p" + ++count; return make(`${tint(id, "#eef2f7", "#a9b4c4")}${shade(114, 110, 36, 6)}<path d="M104 38C100 12 120 2 136 6M136 44C146 24 146 12 136 6" fill="none" stroke="#5b6a7f" stroke-width="5" stroke-linecap="round"/><path d="M92 38q0-6 6-6h38q6 0 6 6l6 62q0 8-8 8H96q-8 0-8-8z" fill="url(#${id})"/><rect x="104" y="48" width="29" height="48" rx="6" fill="#4a586c"/>${[62, 82].map(y => `<circle cx="118" cy="${y}" r="7" fill="#dfe5ee"/><path d="M118 ${y - 5}v6" stroke="#4a586c" stroke-width="2.5" stroke-linecap="round"/>`).join("")}
        <path d="M94 52L48 66" stroke="#8a97a9" stroke-width="10" stroke-linecap="round"/><circle cx="94" cy="52" r="9" fill="#5b6a7f"/><path d="M16 46c0 32 44 32 46 2" fill="none" stroke="${TONES.ember[1]}" stroke-width="12" stroke-linecap="round"/><path d="M17.5 47c1 24 36 28 42 6" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width="3" stroke-linecap="round"/><path d="M90 92C64 98 76 62 74 40C73 27 64 24 52 27" fill="none" stroke="#5ab0de" stroke-width="5" stroke-linecap="round"/>`, "6 0 146 118"); },
    plate: () => { const id = "p" + ++count, ring = Array.from({ length: 8 }, (_, i) => { const a = (i * 45 + 22.5) * Math.PI / 180; return [96 + 37 * Math.cos(a), 60 + 25 * Math.sin(a)]; }).sort((a, b) => a[1] - b[1]); return make(`${tint(id, "#f4f7fb", "#bcc6d3")}${shade(96, 106, 54, 8)}<path d="M42 58v10c0 20 24 36 54 36s54-16 54-36V58z" fill="#8a97a9"/><rect x="6" y="62" width="52" height="18" rx="9" fill="#8a97a9"/><rect x="6" y="57" width="52" height="18" rx="9" fill="#dfe5ee"/><ellipse cx="96" cy="58" rx="54" ry="37" fill="url(#${id})"/>${ring.map(([x, y]) => knob(x, y, 10.5, "#fff", "#97a3b4", 4)).join("")}${knob(96, 61, 12, "#fff", "#97a3b4", 4)}<path d="M20 62V44" stroke="#4a586c" stroke-width="7" stroke-linecap="round"/><ellipse cx="20" cy="40" rx="12" ry="7" fill="#333f50"/>`, "2 14 152 104"); },
};

/* Signs for what a player works. */
const HAND = "M7.5 12.500V6.200a1.4 1.4 0 0 1 2.8 0v4.600V4.400a1.4 1.4 0 0 1 2.8 0v6.300V5.600a1.4 1.4 0 0 1 2.8 0v5.900V8.300a1.4 1.4 0 0 1 2.7 0v6.700c0 3.9-2.3 6.5-6 6.5-2.9 0-4.5-1.2-5.9-3.600l-2.6-4.500c-.8-1.5 1.3-2.7 2.3-1.400z";
const SIGNS = {
    hands: `<g transform="translate(-3.5 3.5) scale(.72)"><path d="${HAND}"/></g><g transform="translate(27.5 3.5) scale(-.72 .72)"><path d="${HAND}"/></g>`, hand: `<path d="${HAND}"/>`,
    limb: `<path d="M9.6 21.500c-2.8 0-3.4-2.4-3.2-4.7.2-2.4-.6-3.8-.8-6C5.3 7.6 7.2 5.9 10 5.900c3 0 4.8 1.9 4.6 4.9-.2 2.4-1.3 3.3-1.4 5.6-.1 2.6-.9 5.1-3.6 5.100z"/><circle cx="16.4" cy="7.7" r="1.5"/><circle cx="14.5" cy="4.9" r="1.6"/><circle cx="11.4" cy="3.2" r="1.7"/><circle cx="7.6" cy="3.5" r="1.9"/>`,
    mouth: `<path d="M1.5 12C4.5 8 7.3 6 9.3 6.600c1.2.4 1.9.8 2.7.8s1.5-.4 2.7-.8c2-.6 4.8 1.4 7.8 5.4-3.3 4.6-6.7 6.4-10.5 6.400S4.8 16.6 1.5 12z"/><path d="M4.5 12.100c4.6 1.3 10.4 1.3 15 0" class="line"/>`,
};
export const sign = way => { const s = make(SIGNS[way], "0 0 24 24"); s.classList.add("sockets-sign"); return s; };
