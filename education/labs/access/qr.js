/* A QR code for the link to a layout, made in the page, so nothing is sent anywhere.

     drawQr(canvas, "https://...");      // black on white with a quiet border

   Byte mode, error level M, the smallest version from 1 to 20 that holds the text. After the QR-Code-generator by Project
   Nayuki (https://www.nayuki.io/page/qr-code-generator-library), MIT License:
   Copyright (c) Project Nayuki. Permission is hereby granted, free of charge, to any person obtaining a copy of this software and
   associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the
   rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to
   whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission
   notice shall be included in all copies or substantial portions of the Software. The Software is provided "as is", without warranty
   of any kind, express or implied, including but not limited to the warranties of merchantability, fitness for a particular purpose
   and noninfringement. In no event shall the authors or copyright holders be liable for any claim, damages or other liability,
   whether in an action of contract, tort or otherwise, arising from, out of or in connection with the Software or the use or other
   dealings in the Software. */

const ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26], BLOCKS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16];
const mul = (x, y) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 255; };
function divisor(n) { const r = [...Array(n - 1).fill(0), 1]; let root = 1; for (let k = 0; k < n; k++) { for (let j = 0; j < n; j++) { r[j] = mul(r[j], root); if (j + 1 < n) r[j] ^= r[j + 1]; } root = mul(root, 2); } return r; }
function remainder(data, div) { let r = Array(div.length).fill(0); for (const b of data) { const f = b ^ r[0]; r = [...r.slice(1), 0].map((v, i) => v ^ mul(div[i], f)); } return r; }

class Grid {
    constructor(ver) {
        const n = this.n = ver * 4 + 17; this.ver = ver; this.m = Array.from({ length: n }, () => Array(n).fill(false)); this.fix = Array.from({ length: n }, () => Array(n).fill(false));
        for (let i = 0; i < n; i++) { this.set(6, i, i % 2 === 0); this.set(i, 6, i % 2 === 0); }
        for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let y = -4; y < 5; y++) for (let x = -4; x < 5; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); this.set(cx + x, cy + y, d !== 2 && d !== 4); }
        const at = this.spots(), last = at.length - 1; at.forEach((a, i) => at.forEach((b, j) => { if (!(i === 0 && j === 0 || i === 0 && j === last || i === last && j === 0)) for (let y = -2; y < 3; y++) for (let x = -2; x < 3; x++) this.set(a + x, b + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }));
        this.format(0, true);
        if (ver >= 7) { let rem = ver; for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1F25); const bits = ver << 12 | rem; for (let i = 0; i < 18; i++) { const a = n - 11 + i % 3, b = Math.floor(i / 3), on = (bits >>> i) & 1; this.set(a, b, on); this.set(b, a, on); } }
    }
    set(x, y, dark) { if (x >= 0 && y >= 0 && x < this.n && y < this.n) { this.m[x][y] = !!dark; this.fix[x][y] = true; } }
    spots() { if (this.ver === 1) return []; const k = Math.floor(this.ver / 7) + 2, step = Math.floor((this.ver * 4 + k * 2 + 1) / (k * 2 - 2)) * 2; return [6, ...Array.from({ length: k - 1 }, (_, i) => this.n - 7 - step * (k - 2 - i))]; }
    format(mask, reserve) {
        let rem = mask; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537); const bits = (mask << 10 | rem) ^ 0x5412, n = this.n, put = (x, y, i) => { if (reserve) this.fix[x][y] = true; else this.m[x][y] = !!((bits >>> i) & 1); };
        for (let i = 0; i < 6; i++) put(8, i, i); put(8, 7, 6); put(8, 8, 7); put(7, 8, 8); for (let i = 9; i < 15; i++) put(14 - i, 8, i); for (let i = 0; i < 8; i++) put(n - 1 - i, 8, i); for (let i = 8; i < 15; i++) put(8, n - 15 + i, i); this.set(8, n - 8, true);
    }
    get words() { return Math.floor((this.n * this.n - this.fix.flat().filter(Boolean).length) / 8); }
}
const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
function penalty(m) {
    const n = m.length; let p = 0; const line = f => { for (let i = 0; i < n; i++) for (let j = 1, run = 1; j < n; j++) { run = f(i, j) === f(i, j - 1) ? run + 1 : 1; p += run === 5 ? 3 : run > 5 ? 1 : 0; } };
    line((i, j) => m[i][j]); line((i, j) => m[j][i]); for (let x = 0; x < n - 1; x++) for (let y = 0; y < n - 1; y++) if (m[x][y] === m[x + 1][y] && m[x][y] === m[x][y + 1] && m[x][y] === m[x + 1][y + 1]) p += 3; return p;
}

/* Columns of true for dark: grid[x][y]. null when the text is too long. */
export function qr(text) {
    const data = [...new TextEncoder().encode(text)]; let ver = 1, g, room, cc; for (; ver <= 20; ver++) { g = new Grid(ver); room = g.words - ECC[ver] * BLOCKS[ver]; cc = ver <= 9 ? 8 : 16; if (4 + cc + data.length * 8 <= room * 8) break; } if (ver > 20) return null;
    let bits = "0100" + data.length.toString(2).padStart(cc, "0") + data.map(b => b.toString(2).padStart(8, "0")).join(""); bits += "0".repeat(Math.min(4, room * 8 - bits.length)); bits += "0".repeat((8 - bits.length % 8) % 8);
    const words = bits.match(/.{8}/g).map(b => parseInt(b, 2)); for (let i = 0; words.length < room; i++) words.push(i % 2 ? 0x11 : 0xEC);
    const total = g.words, nb = BLOCKS[ver], el = ECC[ver], short = nb - total % nb, size = Math.floor(total / nb) - el, div = divisor(el), blocks = []; let k = 0;
    for (let i = 0; i < nb; i++) { const n = size + (i >= short ? 1 : 0), dat = words.slice(k, k + n); k += n; blocks.push([...dat, ...Array(size + 1 - n).fill(null), ...remainder(dat, div)]); }
    const stream = []; for (let c = 0; c < size + 1 + el; c++) for (const b of blocks) if (b[c] !== null) stream.push(b[c]);
    let i = 0; const n = g.n; for (let right = n - 1; right >= 1; right -= 2) { if (right === 6) right = 5; for (let v = 0; v < n; v++) for (let j = 0; j < 2; j++) { const x = right - j, y = ((right + 1) & 2) === 0 ? n - 1 - v : v; if (!g.fix[x][y] && i < stream.length * 8) { g.m[x][y] = !!((stream[i >>> 3] >>> (7 - (i & 7))) & 1); i++; } } }
    let best = null, low = Infinity; for (let q = 0; q < 8; q++) { for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if (!g.fix[x][y] && MASKS[q](x, y)) g.m[x][y] = !g.m[x][y]; g.format(q); const p = penalty(g.m); if (p < low) { low = p; best = g.m.map(r => [...r]); } for (let x = 0; x < n; x++) for (let y = 0; y < n; y++) if (!g.fix[x][y] && MASKS[q](x, y)) g.m[x][y] = !g.m[x][y]; }
    return best;
}

export function drawQr(canvas, text, unit = 8) {
    const m = qr(text); if (!m) return false; const n = m.length + 8, c = canvas.getContext("2d"); canvas.width = canvas.height = n * unit; c.fillStyle = "#fff"; c.fillRect(0, 0, n * unit, n * unit); c.fillStyle = "#000";
    m.forEach((col, x) => col.forEach((dark, y) => { if (dark) c.fillRect((x + 4) * unit, (y + 4) * unit, unit, unit); })); return true;
}
