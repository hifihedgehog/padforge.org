/* A controller to press: the picture of the real one, a drawing of it, or a plain pad, with a button of the page over each place. The picture is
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
    // Drawn after photos of the real one. The line gives C and Z the work of the right trigger and the right shoulder.
    sidewinder: { draw: sidewinder, alt: "Microsoft SideWinder game pad, a drawing", at: { a: [570, 267, 30], b: [624, 218, 30], x: [537, 186, 30], y: [585, 148, 30], back: [480, 338, 32], start: [480, 266, 25], ...cross(300, 202, 44) }, print: { a: "A", b: "B", x: "X", y: "Y", start: "Start", rightshoulder: "Z", righttrigger: "C" } },
    plain: { alt: "", at: { ...four(745, 178, 78, 38), back: [420, 178, 25], start: [540, 178, 25], leftstick: [365, 330, 54], rightstick: [595, 330, 54], ...cross(215, 178, 56) }, print: {} },
};

const NS = "http://www.w3.org/2000/svg";
const svg = (n, a, p) => { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (p) p.append(e); return e; };

/* The Microsoft SideWinder game pad of 1996, 1,350 wide. Its shell, the maker's name and the two small words are traced from photos. */
const SHELL = "M645 96Q675 95 705 96Q734 96 762 101Q791 106 823 115Q855 125 894 141Q933 158 962 174Q992 191 1018 210Q1044 228 1070 252Q1097 276 1118 303Q1139 331 1159 362Q1179 393 1200 436Q1221 478 1262 598Q1304 717 1322 795Q1339 873 1344 935Q1350 997 1347 1029Q1344 1061 1333 1084Q1322 1107 1313 1118Q1303 1129 1295 1133Q1288 1136 1279 1138Q1270 1139 1259 1137Q1248 1134 1229 1122Q1209 1110 1190 1088Q1170 1066 1136 1014Q1103 961 1075 903Q1046 845 1027 793Q1007 740 1003 737Q999 733 991 735Q983 737 936 770Q890 803 851 821Q813 838 775 848Q736 858 686 861Q636 863 655 862Q675 862 695 862Q714 863 664 861Q614 858 575 848Q537 838 499 821Q460 803 414 770Q367 737 359 735Q351 733 347 737Q343 740 323 793Q304 845 275 903Q247 961 214 1014Q180 1066 160 1088Q141 1110 121 1122Q102 1134 91 1137Q80 1139 71 1138Q62 1136 55 1133Q47 1129 37 1118Q28 1107 17 1084Q6 1061 3 1029Q0 997 6 935Q11 873 28 795Q46 717 88 598Q129 478 150 436Q171 393 191 362Q211 331 232 303Q253 276 280 252Q306 228 332 210Q358 191 388 174Q417 158 456 141Q495 125 527 115Q559 106 588 101Q616 96 645 96Z";
const WORDS = "M544 208L534 252L534 256L547 256L553 234L553 256L554 256L563 256L574 234L570 256L583 257L594 209L575 208L563 234L562 208ZM606 221L594 221L587 251L586 256L599 256ZM597 208L596 216L608 216L609 208ZM636 222L629 220L622 220L614 223L608 229L604 236L604 244L605 249L608 255L614 257L622 258L630 255L635 251L638 247L639 244L626 243L623 247L619 248L617 247L616 242L616 239L619 233L624 229L626 229L628 230L629 234L641 234L641 232L640 227ZM734 226L731 221L725 219L714 219L710 220L706 222L703 225L701 231L702 236L707 240L716 243L719 245L719 247L718 249L714 250L711 249L709 247L709 244L688 244L697 240L698 239L699 237L699 232L698 227L696 224L691 221L686 219L679 219L670 223L666 227L667 221L667 220L662 221L657 224L656 221L646 221L638 256L649 257L654 238L658 234L662 232L660 240L661 247L663 252L669 257L675 258L683 257L689 254L695 248L697 253L702 256L710 258L721 257L726 255L729 252L732 247L732 241L731 238L728 235L716 232L714 230L714 228L717 227L719 226L722 228L723 231L733 231L734 229ZM684 228L686 230L687 233L685 241L680 248L678 249L675 248L674 247L673 244L673 239L675 235L679 229L682 228ZM816 220L811 220L812 212L803 212L801 213L799 220L792 220L793 217L797 215L798 210L798 208L793 208L787 209L784 211L782 214L779 220L773 221L772 228L768 223L762 220L756 219L749 220L743 224L737 231L733 240L734 249L739 255L745 257L751 258L759 256L765 252L770 244L772 237L772 229L777 229L771 256L783 256L784 255L790 229L796 229L797 230L793 246L793 252L795 254L801 255L808 255L810 247L806 247L805 245L808 230L809 228L815 227ZM757 228L759 229L760 232L759 241L754 247L751 248L749 248L747 247L746 244L746 240L748 235L752 229L755 228ZM604.9 450.6L602.7 451.5L601.2 453.2L600.1 456.2L600.0 460.3L600.7 462.8L602.2 465.1L604.2 466.1L606.5 466.2L609.1 465.2L611.2 461.7L608.0 461.1L606.9 463.0L605.2 463.1L603.8 462.1L603.2 459.6L611.3 459.5L611.3 457.3L609.5 452.3L607.4 450.9ZM603.3 455.8L604.4 454.1L606.1 453.6L607.7 454.9L608.2 457.0L603.3 457.1ZM575.2 450.6L572.6 451.6L570.8 453.4L569.7 456.4L569.6 459.8L570.2 462.5L571.7 464.6L573.5 465.8L576.5 466.2L578.7 465.5L580.7 463.6L582.0 460.5L582.2 457.3L581.4 454.5L579.7 452.1L577.5 450.8ZM575.4 453.8L576.6 453.9L578.1 455.1L578.9 457.7L578.5 461.1L576.2 463.1L574.3 462.6L572.8 459.6L573.2 455.9ZM547.8 451.0L547.8 465.9L551.1 465.9L551.2 456.1L551.7 454.7L553.2 453.6L554.4 453.8L555.2 454.9L555.3 465.9L558.5 465.9L558.7 456.1L559.2 454.6L560.6 453.6L561.9 453.9L562.6 455.0L562.7 465.9L565.9 465.9L565.8 454.2L564.2 451.3L561.0 450.7L558.2 453.0L556.5 451.1L554.2 450.6L552.3 451.4L550.9 452.9L550.8 451.0ZM596.7 445.2L593.6 445.2L593.5 452.6L591.4 450.9L588.9 450.7L587.2 451.6L585.4 454.1L584.8 456.9L585.2 462.1L586.6 464.6L588.7 466.1L591.3 466.0L593.7 463.7L593.8 465.9L596.7 465.9ZM590.5 453.6L592.7 454.6L593.6 457.2L593.2 461.2L591.2 463.2L588.9 462.2L588.1 459.6L588.5 455.4ZM599.5 557.8L597.2 557.9L595.6 560.1L595.5 558.0L592.6 558.0L592.6 572.9L595.7 572.9L596.0 563.2L597.3 561.2L599.5 561.7L600.5 558.4ZM580.5 558.3L579.1 559.6L578.2 562.0L581.1 562.6L582.1 560.9L584.0 560.6L585.3 561.4L585.6 563.1L579.1 565.6L577.9 568.3L578.6 571.5L581.4 573.2L583.7 572.9L585.7 571.3L586.2 572.9L589.4 572.9L588.7 570.6L588.1 559.6L585.2 557.7ZM585.5 565.8L585.0 569.5L583.6 570.4L582.0 570.2L581.1 569.1L581.3 567.6ZM559.6 557.7L556.6 559.6L555.9 561.7L556.2 564.1L557.7 565.8L563.4 567.9L563.6 569.2L562.6 570.2L560.8 570.4L559.1 569.4L558.6 568.1L555.5 568.8L556.4 571.0L557.9 572.4L559.9 573.1L563.1 573.1L566.2 570.9L566.9 569.0L566.6 566.5L565.0 564.6L559.6 562.7L558.9 561.3L559.7 560.6L561.6 560.4L563.5 562.2L566.5 561.5L564.4 558.3ZM605.6 552.7L602.6 555.0L602.6 557.9L601.1 558.0L601.1 561.1L602.6 561.1L602.9 571.5L604.0 572.8L606.4 573.2L608.1 572.7L608.0 569.7L606.5 570.1L605.8 569.3L605.8 561.1L608.0 561.1L608.0 558.0L605.8 557.9ZM573.7 552.7L570.6 555.0L570.6 557.9L569.1 558.0L569.1 561.1L570.6 561.1L571.0 571.5L572.1 572.8L574.5 573.2L576.2 572.7L576.1 569.7L574.6 570.1L573.9 569.3L573.9 561.1L576.1 561.1L576.1 558.0L573.9 557.9Z";
const LETTERS = { A: "M-20 25L0 -25L20 25M-13 9L13 9", B: "M-15 -25L-15 25L3 25C21 25 21 -1 3 -1L-15 -1M2 -1C18 -1 18 -25 2 -25L-15 -25", C: "M17 -15C9 -30 -18 -30 -18 0C-18 30 9 30 17 15", M: "M-22 25L-22 -25L0 8L22 -25L22 25", X: "M-18 -25L18 25M18 -25L-18 25", Y: "M-18 -25L0 2L18 -25M0 2L0 25", Z: "M-16 -25L16 -25L-16 25L16 25" };
function sidewinder(alt = "", whole = false) {
    const s = svg("svg", { viewBox: whole ? "-10 0 1370 1150" : "-198 80 1745.5 781.8", class: "names-drawn", ...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": "true" }) });
    const black = "#2b2c30", dark = "#0e0f11", cap = "#5c6c6c", light = "#8ea09f", sign = "#e4e9e9";
    const line = (d, stroke, width, fill = "none") => svg("path", { d, fill, stroke, "stroke-width": width, "stroke-linecap": "round", "stroke-linejoin": "round" }, s), dot = (cx, cy, r, fill, ry = r) => svg("ellipse", { cx, cy, rx: r, ry, fill }, s);
    svg("path", { d: "M647 10L703 10L722 112L628 112Z", fill: cap }, s); line("M641 34L709 34M638 58L712 58M634 82L716 82", dark, 7);
    line(SHELL, "#666b73", 12, black); line("M196 668C262 664 318 690 346 744M1154 668C1088 664 1032 690 1004 744M484 690Q675 578 866 690", dark, 8);
    dot(348, 447, 143, dark); dot(348, 447, 127, cap, 130); line("M332 350Q348 331 364 350Q380 369 405 367Q430 365 428 390Q426 415 445 431Q464 447 445 463Q426 479 428 504Q430 529 405 527Q380 525 364 544Q348 563 332 544Q316 525 291 527Q266 529 268 504Q270 479 251 463Q232 447 251 431Q270 415 268 390Q266 365 291 367Q316 369 332 350Z", light, 7); dot(348, 447, 19, sign);
    for (const [n, x, y, r] of [["X", 778, 419, 43], ["Y", 865, 349, 41], ["Z", 955, 296, 39], ["A", 838, 566, 57], ["B", 936, 476, 54], ["C", 1047, 409, 51], ["M", 675, 695, 58]]) {
        dot(x, y, r, dark); dot(x, y, r - 7, cap); line(LETTERS[n], sign, 9).setAttribute("transform", `translate(${x} ${y}) scale(${r / 57})`);
    }
    for (const y of [455, 563]) { dot(675, y, 44, dark); dot(675, y, 27, black); dot(666, y - 9, 7, light); }
    line("M634 370C640 338 710 338 716 370C700 376 650 376 634 370Z", dark, 5, "#a9b3b1"); svg("path", { d: WORDS, fill: sign }, s);
    return s;
}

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
    const shot = document.createElement("div"); shot.className = "names-shot"; shot.append(A.pic ? picture(A.pic, { view: "front", alt: A.alt, sizes: "560px" }) : A.draw ? A.draw(A.alt) : plain(has)); root.append(shot);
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
export const thumb = (art, has = () => true) => ART[art]?.pic ? picture(ART[art].pic, { view: "front", alt: "", sizes: "110px" }) : ART[art]?.draw ? ART[art].draw("", true) : plain(k => !/stick/.test(k) || has(k));
