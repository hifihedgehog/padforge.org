/* The small game: a figure runs, blocks stand in its way. It knows two things to do, jump and pause, and never asks which
   controller told it. A block that nobody jumps over stops the figure, and it waits there. So nothing is lost, and nobody has
   to be fast. With calm() nothing moves by itself: every jump goes to the next block at once.

     const game = new Game(element); game.jump(); game.pause(); game.wake(); game.reset(); game.over, game.paused */

import { calm, colors, sharpCanvas } from "../lib/look.js";

const SPEED = 205, AIR = 0.8, HIGH = 92, BLOCK = 28, WIDE = 30, APART = 300;      // units a second, seconds, units

export class Game {
    #draw; #run = 0; #at = 0;

    constructor(root) { this.reset(true); this.#draw = sharpCanvas(root, (g, w, h) => this.#paint(g, w, h)); }

    /* gap: from the figure to the next block. air: how long the figure is in the air, or null. */
    reset(first = false) { Object.assign(this, { gap: 150, way: 0, over: 0, air: null, paused: false, awake: false }); if (!first) this.#draw(); }

    get stuck() { return this.gap <= 0 && this.air === null; }

    wake() { if (this.awake) return; this.awake = true; this.#go(); }

    /* Both say what came of it. */
    jump() {
        this.wake();
        if (this.paused) return "paused"; if (this.air !== null) return "jumps";
        this.air = 0;
        if (calm()) { this.air = AIR / 2; this.gap = -BLOCK; this.#draw(); setTimeout(() => { this.air = null; this.over++; this.gap = 0; this.#draw(); }, 450); } else this.#go();
        return "jumps";
    }
    pause() { this.wake(); this.paused = !this.paused; this.#draw(); if (!this.paused) this.#go(); return this.paused ? "pauses" : "goes on"; }

    #go() {
        if (calm()) { if (this.gap > 0) this.gap = 0; this.#draw(); return; }
        if (!this.#run) { this.#at = performance.now(); this.#run = requestAnimationFrame(t => this.#step(t)); }
    }

    #step(now) {
        const dt = Math.min(0.05, Math.max(0, now - this.#at) / 1000); this.#at = now; this.#run = 0;
        if (!this.paused) {
            if (this.air !== null) this.air += dt;
            const hold = this.gap <= 0 && this.gap > -4 && this.high < BLOCK + 2;               // the figure goes up first, then over
            if (!this.stuck && !hold) { this.gap -= SPEED * dt; this.way += SPEED * dt; }
            if (this.air !== null && this.air >= AIR) { this.air = null; if (this.gap <= 0 && this.gap > -BLOCK - WIDE) this.gap = 0; }
            if (this.gap < -BLOCK - WIDE - 8) { this.over++; this.gap += APART; }
        }
        this.#draw();
        if (!this.paused && !this.stuck) this.#run = requestAnimationFrame(t => this.#step(t));
    }

    get high() { if (this.air === null) return 0; const a = Math.min(1, this.air / AIR); return 4 * HIGH * a * (1 - a); }

    #paint(g, w, h) {
        const c = colors(), k = Math.max(0.85, Math.min(2.2, h / 190)), floor = h - 26 * k, x = w * 0.27, y = floor - this.high * k;
        g.strokeStyle = c.line2; g.lineWidth = 2; g.beginPath(); g.moveTo(0, floor); g.lineTo(w, floor); g.stroke();
        g.strokeStyle = c.line; g.beginPath(); for (let q = -((this.way * k) % (46 * k)); q < w; q += 46 * k) { g.moveTo(q, floor + 9 * k); g.lineTo(q + 16 * k, floor + 9 * k); } g.stroke();
        for (let i = 0; i < 12; i++) {                                                             // blocks of steel
            const l = x + (WIDE / 2 + this.gap + i * APART) * k; if (l > w) break;
            g.fillStyle = c.text3; g.beginPath(); g.roundRect(l, floor - BLOCK * k, BLOCK * k, BLOCK * k, 4 * k); g.fill();
            g.fillStyle = c.line2; g.fillRect(l + 5 * k, floor - (BLOCK - 5) * k, (BLOCK - 10) * k, 3 * k);
        }
        const run = this.air === null && !this.stuck && this.awake && !this.paused ? Math.sin(this.way / 11) : 0, up = this.air !== null;
        g.strokeStyle = c.ember; g.lineWidth = 5 * k; g.lineCap = "round"; g.beginPath();              // two legs
        for (const [s, d] of [[-1, run], [1, -run]]) { g.moveTo(x + s * 6 * k, y - 12 * k); g.lineTo(x + (s * 6 + d * 7 + (up ? -5 : 0)) * k, y - (up ? 5 : 2.5) * k); }
        g.stroke(); g.lineCap = "butt";
        g.fillStyle = c.ember; g.beginPath(); g.roundRect(x - WIDE / 2 * k, y - 46 * k, WIDE * k, 36 * k, 9 * k); g.fill();
        g.fillStyle = c.ground; g.beginPath(); g.roundRect(x - 3 * k, y - 38 * k, 15 * k, 9 * k, 4 * k); g.fill();
        if (this.paused) {
            g.globalAlpha = 0.55; g.fillStyle = c.field; g.fillRect(0, 0, w, h); g.globalAlpha = 1;
            g.fillStyle = c.coldText; const m = w / 2, t = h * 0.42, b = 22 * k; for (const s of [-1, 1]) { g.beginPath(); g.roundRect(m + s * 13 * k - 6 * k, t - b, 12 * k, 2 * b, 3 * k); g.fill(); }
            g.font = `600 ${Math.round(17 * k)}px "Segoe UI", system-ui, sans-serif`; g.textAlign = "center"; g.fillText("Paused", m, t + b + 24 * k);
        }
        g.fillStyle = c.text2; g.font = `600 ${Math.max(14, Math.round(14 * k))}px "Segoe UI", system-ui, sans-serif`; g.textAlign = "right"; g.fillText(`Blocks: ${this.over}`, w - 16, 26); g.textAlign = "left";
    }
}
