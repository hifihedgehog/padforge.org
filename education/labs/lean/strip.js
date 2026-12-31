/* The track of the contact, laid out straight: 0 V at the left end, the full voltage at the right end, the contact between them. */

import { colors, look } from "../lib/look.js";
import { fmt } from "../lib/say.js";
import { VOLTS } from "./model.js";

const FONT = '"Segoe UI Variable Text", "Segoe UI", system-ui, -apple-system, Roboto, sans-serif';

export function drawTrack(g, w, h, t, shown) {
    const c = colors(), k = Math.min(w / 460, h / 300); g.translate((w - 460 * k) / 2, (h - 300 * k) / 2); g.scale(k, k);
    // The place of the contact is a place on the stick's way: half of the way is R1 = 5 kilohms, on a new track and on an old one.
    const L = 50, R = 410, y = 150, half = (L + R) / 2, at = t.r1 <= 5 ? L + t.r1 / 5 * 180 : half + (t.r1 - 5) / (t.worn ? 7.5 : 5) * 180, thin = t.worn ? 8 : 0, dull = look() === "light" ? "#99a4b4" : "#47556c", metal = look() === "light" ? "#7f8b9e" : "#b3bfd0";
    const bar = (a, b, color) => { g.fillStyle = color; if (a < half && b > half) { bar(a, half, color); bar(half, b, color); return; } const d = a >= half ? thin : 0; g.fillRect(a, y + d, b - a, 24 - d); };
    bar(L, at, c.cold); bar(at, R, dull); g.fillStyle = metal; for (const x of [L - 12, R]) { g.beginPath(); g.roundRect(x, y - 6, 12, 36, 3); g.fill(); }
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = c.text; g.font = `600 19px ${FONT}`; g.fillText("0 V", L - 6, y - 24); g.fillText(`${fmt(VOLTS, 1)} V`, R + 6, y - 24);
    const under = (a, b, name, v, col) => { const m = (a + b) / 2, yy = y + 46; g.strokeStyle = col; g.lineWidth = 2; g.beginPath(); g.moveTo(a + 2, yy - 8); g.lineTo(a + 2, yy); g.lineTo(b - 2, yy); g.lineTo(b - 2, yy - 8); g.stroke(); g.fillStyle = col; g.font = `600 19px ${FONT}`; g.fillText(`${name} = ${fmt(v, 2).replace(/0$/, "")} k\u03a9`, Math.max(78, Math.min(382, m)), yy + 20); };
    if (Math.abs((L + at) / 2 - (at + R) / 2) < 150) throw new Error("the two names meet"); under(L, at, "R1", t.r1, c.coldText); under(at, R, "R2", t.r2, c.text2);
    const tip = y + (at >= half ? thin : 0); g.strokeStyle = metal; g.lineWidth = 4; g.lineCap = "round"; g.beginPath(); g.moveTo(at, 66); g.lineTo(at, tip - 9); g.stroke(); g.fillStyle = c.ember; g.beginPath(); g.arc(at, tip - 6, 7, 0, 7); g.fill();
    g.fillStyle = c.field; g.strokeStyle = c.ember; g.lineWidth = 2.5; g.beginPath(); g.roundRect(at - 46, 26, 92, 42, 12); g.fill(); g.stroke(); g.fillStyle = shown ? c.emberText : c.text; g.font = `700 22px ${FONT}`; g.fillText(shown ? `${fmt(t.volts, 1)} V` : "? V", at, 48);
}
