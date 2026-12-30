// Drawings for the questions of the strand Build, in the look of figures.mjs:
// `alt`, `svg` (light), `dark`, `look(name)`, `faults()`. One unit is half a
// point on paper, so type of 18 units prints at 9 points.
import { textWidth, esc } from "./figures.mjs";

const LOOKS = {
  light: { ink: "#16202e", soft: "#44536b", rule: "#8a94a6", faint: "#dde1e8", tint: "#f3f4f7", ember: "#e85f25", fill: "#ff6b2c",
    embertint: "#ffe6da", cold: "#1e6e9f", coldtint: "#dbe9f2", ground: "#ffffff", onfill: "#160a03", metal: "#d5dbe4" },
  dark: { ink: "#eef2f7", soft: "#a9b4c4", rule: "#5b687c", faint: "#263142", tint: "#121925", ember: "#ff6b2c", fill: "#ff6b2c",
    embertint: "#40200f", cold: "#7cc7ea", coldtint: "#17303f", ground: "#0a0e15", onfill: "#160a03", metal: "#2f3b4e" },
  print: { ink: "#000000", soft: "#333333", rule: "#808080", faint: "#cfcfcf", tint: "#f2f2f2", ember: "#000000", fill: "#000000",
    embertint: "#dcdcdc", cold: "#555555", coldtint: "#efefef", ground: "#ffffff", onfill: "#ffffff", metal: "#d0d0d0" },
};
const SIZE = 18, f2 = v => { if (!Number.isFinite(v)) throw new Error("a figure got a number that is not finite"); return String(+v.toFixed(2)); };

export class Pen {
  constructor(w, h) { this.w = w; this.h = h; this.marks = []; this.type = []; this.words = []; }
  line(points, c = "ink", w = 2.5, dash) { this.marks.push(`<path d="M${points.map(p => f2(p[0]) + " " + f2(p[1])).join("L")}" fill="none" stroke="[${c}]" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="${dash ? "butt" : "round"}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`); }
  shape(points, fill, c, w = 2) { this.marks.push(`<path d="M${points.map(p => f2(p[0]) + " " + f2(p[1])).join("L")}Z" fill="[${fill}]" ${c ? `stroke="[${c}]" stroke-width="${w}" stroke-linejoin="round"` : 'stroke="none"'}/>`); }
  rect(x, y, w, h, fill = null, c = "ink", sw = 2, r = 5) { this.marks.push(`<rect x="${f2(x)}" y="${f2(y)}" width="${f2(w)}" height="${f2(h)}" rx="${r}" fill="${fill ? `[${fill}]` : "none"}" ${c ? `stroke="[${c}]" stroke-width="${sw}"` : 'stroke="none"'}/>`); }
  dot(x, y, r = 5, c = "ink") { this.marks.push(`<circle cx="${f2(x)}" cy="${f2(y)}" r="${r}" fill="[${c}]"/>`); }
  arrow(x1, y1, x2, y2, c = "ink", w = 2.5) {
    const a = Math.atan2(y2 - y1, x2 - x1), s = 6 + w * 2.6;
    this.line([[x1, y1], [x2 - s * .8 * Math.cos(a), y2 - s * .8 * Math.sin(a)]], c, w);
    this.shape([[x2, y2], ...[.42, -.42].map(t => [x2 - s * Math.cos(a + t), y2 - s * Math.sin(a + t)])], c);
  }
  // y is the middle of the line of type.
  text(x, y, s, { anchor = "middle", c = "ink", size = SIZE, bold = false } = {}) {
    const w = textWidth(s, size, bold), x0 = x - { start: 0, middle: w / 2, end: w }[anchor];
    this.type.push(`<text x="${f2(x)}" y="${f2(y + size * .355)}" text-anchor="${anchor}" font-size="${f2(size)}"${bold ? ' font-weight="700"' : ""} fill="[${c}]">${esc(s)}</text>`);
    this.words.push([x0, y - size * .36, x0 + w, y + size * .36, s]);
  }
}

/** draw gives a Pen. Nothing is drawn before one of the looks is read. */
export function figure(alt, draw) {
  alt = String(alt).replace(/\s+/g, " ").trim();
  let pen = null; const done = {};
  const look = name => done[name] ??= (() => {
    pen ??= draw();
    const body = [...pen.marks, ...pen.type].join("\n").replace(/\[(\w+)\]/g, (m, k) => LOOKS[name][k] ?? m);
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${f2(pen.w)} ${f2(pen.h)}" width="${f2(pen.w)}" height="${f2(pen.h)}" role="img" font-family="Arial, Helvetica, sans-serif"><title>${esc(alt)}</title>\n${body}\n</svg>`;
  })();
  return {
    alt, look,
    get svg() { return look("light"); }, get dark() { return look("dark"); },
    get width() { pen ??= draw(); return pen.w; }, get height() { pen ??= draw(); return pen.h; },
    faults() {
      pen ??= draw(); const o = [], t = pen.words;
      t.forEach((a, i) => {
        if (a[0] < -1 || a[1] < -1 || a[2] > pen.w + 1 || a[3] > pen.h + 1) o.push(`"${a[4]}" leaves the picture`);
        for (const b of t.slice(i + 1)) if (Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1) o.push(`"${a[4]}" and "${b[4]}" lie on one another`);
      });
      return o;
    },
    toJSON() { return { alt, svg: look("print"), width: this.width, height: this.height }; },
  };
}

/** A resistor that stands upright, from y1 to y2. */
export function resistor(f, x, y1, y2, c = "ink") {
  const n = 6, a = y1 + 6, b = y2 - 6, p = [[x, y1], [x, a]];
  for (let i = 0; i < n; i++) p.push([x + (i % 2 ? -9 : 9), a + (b - a) * (i + .5) / n]);
  f.line([...p, [x, b], [x, y2]], c, 2.5);
}
/** The three lines that stand for ground. */
export function ground(f, x, y, c = "ink") { for (const [w, d] of [[15, 0], [9, 6], [4, 12]]) f.line([[x - w, y + d], [x + w, y + d]], c, 2.5); }

/** A foil switch on a pin. `thing` lies across the gap, or nothing does. The pin's number is a question mark, or `reads`. */
export function circuit({ thing = null, reads = "?" } = {}) {
  const alt = `A circuit. Inside the Raspberry Pi, a resistor leads from 3.3 volts to a pin. The pin is wired to one piece of foil. Ground is wired to a second piece. ${thing ? `Across the gap between them lies ${thing}.` : "Nothing lies across the gap between them."} The pin reads ${reads === "?" ? "a question mark" : reads}.`;
  return figure(alt, () => {
    const right = thing ? textWidth(thing, SIZE, true) : textWidth("nothing", SIZE, true), f = new Pen(Math.max(420, 372 + right), 222), x = 172, y = 104, g = 172;
    f.rect(6, 26, 204, 190, "tint", "rule", 2, 8); f.text(108, 12, "inside the Raspberry Pi", { c: "soft", size: 16 });
    f.text(150, 46, "3.3 volts", { anchor: "end" }); f.line([[x - 14, 46], [x + 14, 46]]); resistor(f, x, 46, y); f.dot(x, y, 5);
    f.rect(18, 78, 122, 52, "ground", "ink", 2, 6); f.text(79, 92, "the pin reads", { size: 16 }); f.text(79, 115, String(reads), { bold: true, size: 24 }); f.line([[140, y], [x, y]]);
    f.text(148, g + 14, "ground", { anchor: "end" }); f.line([[x, g], [x, g + 14]]); ground(f, x, g + 14);
    f.line([[x, y], [252, y]]); f.line([[x, g], [252, g]]);
    for (const p of [y, g]) { f.rect(252, p - 17, 92, 34, "metal", "ink", 2, 4); f.text(270, p, "foil", { size: 16, c: "soft" }); }
    if (thing) { f.rect(300, y - 11, 32, g - y + 22, "ground", "ink", 2.5, 4); f.line([[334, (y + g) / 2], [356, (y + g) / 2]], "rule", 2); f.text(362, (y + g) / 2, thing, { anchor: "start", bold: true }); }
    else f.text(318, (y + g) / 2, "nothing", { bold: true });
    return f;
  });
}

/** The first 18 bytes of a USB device in rows of 8 and 10, counted from 1. names: [text, first, last] under the bytes. */
export function hello({ data, names = [], marked = [] }) {
  const hex = b => b.toString(16).toUpperCase().padStart(2, "0"), W = 52, H = 36, LEFT = 6, STEP = names.length ? 102 : 68;
  const alt = `18 bytes. ${data.map((b, i) => `Byte ${i + 1}: ${hex(b)}`).join(", ")}.` + names.map(([n, a, b]) => ` ${n[0].toUpperCase() + n.slice(1)}: byte ${a}${b > a ? ` and ${b}` : ""}.`).join("");
  return figure(alt, () => {
    const p = new Pen(2 * LEFT + 10 * W, 2 * STEP - (names.length ? 6 : 8)), at = n => n <= 8 ? [LEFT + (n - 1) * W, 0] : [LEFT + (n - 9) * W, STEP];
    data.forEach((b, i) => {
      const [x, y] = at(i + 1), on = marked.includes(i + 1);
      p.text(x + W / 2, y + 9, i + 1, { size: 14, c: "soft" });
      p.rect(x + 3, y + 20, W - 6, H, on ? "embertint" : "tint", on ? "ember" : "rule", on ? 3 : 1.4, 7);
      p.text(x + W / 2, y + 20 + H / 2, hex(b), { size: 20, bold: on });
    });
    for (const [name, a, b] of names) {
      const [x0, y] = at(a), [x1] = at(b), q = y + 20 + H + 5;
      p.line([[x0 + 6, q], [x0 + 6, q + 6], [x1 + W - 6, q + 6], [x1 + W - 6, q]], "soft", 2);
      p.text((x0 + x1 + W) / 2, q + 20, name, { size: 17 });
    }
    return p;
  });
}

/** What a pin reads while a contact closes: 1 at first, and the other way round at each of `times`, in milliseconds. The first is 0. */
export function trace({ times, end, step = 1 }) {
  const alt = `What a pin reads over time. It is 1 before the first touch. ${times.map((t, i) => `At ${t} milliseconds it goes ${i % 2 ? "up to 1" : "down to 0"}.`).join(" ")} Then it stays.`;
  return figure(alt, () => {
    const f = new Pen(460, 164), x0 = 62, x1 = 440, X = t => x0 + (t / end) * (x1 - x0), hi = 24, lo = 88, p = [[34, hi]];
    for (let t = 0; t <= end + 1e-9; t += step) { f.line([[X(t), 10], [X(t), 112]], "faint", 1.5); f.text(X(t), 130, String(+t.toFixed(3))); }
    times.forEach((t, i) => p.push([X(t), i % 2 ? lo : hi], [X(t), i % 2 ? hi : lo]));
    f.line([...p, [x1 + 12, times.length % 2 ? lo : hi]], "ember", 3);
    f.line([[34, 112], [x1 + 12, 112]], "rule", 2);
    f.text(14, hi, "1", { bold: true }); f.text(14, lo, "0", { bold: true });
    f.text(x1 + 12, 153, "milliseconds after the first touch", { anchor: "end", c: "soft", size: 16 });
    return f;
  });
}
