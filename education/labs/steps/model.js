/* The numbers of the steps lab, without a page, so that Node can test them.
   speed: steps in a minute. 0 stands for rest. count: beats of a heart in 15 seconds. */

export const SPEEDS = [90, 120, 150], ARROWS = ["left", "down", "up", "right"], LETTERS = { left: "L", down: "D", up: "U", right: "R" };
/* Eight steps for each speed. Nobody has to cross the feet: left and right are far apart, up and down take either foot. */
export const PATTERNS = { 90: "LRLRUDUD", 120: "LRUDLRUD", 150: "LRLRLRUD" };
export const read = word => { const w = String(word || "").toUpperCase().replace(/[^LDUR]/g, ""); return w.length === 8 ? w : null; };
export const arrow = letter => ARROWS.find(a => LETTERS[a] === letter);
/* The next arrow when somebody turns one: around the clock. */
export const turned = letter => "LURD"["LURD".indexOf(letter) + 1] || "L";

export const steps = (speed, seconds) => speed * seconds / 60;
export const perMinute = (count, seconds = 15) => count * 60 / seconds;

/* Which step belongs to which beat. A beat listens from halfway after the one before it to halfway before the next one.
   beats, presses: times in thousandths of a second. Gives for each beat how late the step was (early is below zero) or null. */
export function judge(beats, presses, gap) {
    const off = beats.map(() => null); let extra = 0;
    for (const p of presses) {
        const i = Math.max(0, Math.min(beats.length - 1, Math.round((p - beats[0]) / gap))), d = Math.round(p - beats[i]) || 0;
        if (Math.abs(d) > gap / 2 + 1 || off[i] !== null) extra++; else off[i] = d;
    }
    return { off, extra };
}
export const average = off => { const a = off.filter(v => v !== null).map(Math.abs); return a.length ? Math.floor(a.reduce((s, v) => s + v, 0) / a.length + 0.5) : null; };

/* The number for how hard it feels, as the CDC words it: 0 is sitting, 5 and 6 are moderate, from 7 or 8 on it is vigorous, 10 is all you can. */
export const level = n => n < 5 ? "light" : n < 7 ? "moderate" : "vigorous";

/* ---- the practice class. We made its numbers up. They are always the same ---- */

/* Fifteen students. Beats in 15 seconds at rest and after 90, 120 and 150 steps a minute, then how hard each speed felt. */
export const CLASS = [
    [17, 23, 26, 30, 2, 4, 5], [18, 24, 27, 31, 3, 4, 6], [19, 25, 29, 33, 2, 3, 5], [19, 24, 28, 33, 3, 5, 7], [20, 26, 30, 34, 3, 5, 7],
    [20, 26, 30, 35, 4, 6, 8], [21, 27, 31, 35, 3, 5, 7], [21, 27, 31, 36, 4, 6, 8], [22, 27, 30, 36, 3, 6, 7], [21, 28, 32, 37, 4, 6, 8],
    [22, 28, 33, 38, 4, 5, 7], [23, 29, 33, 39, 5, 7, 8], [24, 30, 34, 40, 5, 7, 9], [25, 31, 36, 42, 6, 8, 9], [26, 32, 37, 43, 6, 8, 10],
].map((r, i) => ({ id: i + 1, count: { 0: r[0], 90: r[1], 120: r[2], 150: r[3] }, hard: { 90: r[4], 120: r[5], 150: r[6] } }));
/* The practice student, whose pulse anybody may count, is number 11. */
export const STUDENT = CLASS[10];

export const pulses = (speed, list = CLASS) => list.map(s => perMinute(s.count[speed])).sort((a, b) => a - b);
export function middle(list) { const a = [...list].sort((x, y) => x - y), n = a.length; return n ? n % 2 ? a[(n - 1) / 2] : (a[n / 2 - 1] + a[n / 2]) / 2 : null; }
/* What the heart would do if it kept pace with the feet from 90 steps on. */
export const pace = (speed, from = middle(pulses(90))) => from / 90 * speed;

/* ---- the practice heart ---- */

/* When the practice student stops, the heart slows down at once. rate: beats a minute, t seconds after the last step. The first
   15 seconds hold exactly the count of the table, and the first beat comes half a beat after the start. */
const REST = perMinute(STUDENT.count[0]), FALL = 50;
const top_ = speed => speed ? REST + (perMinute(STUDENT.count[speed]) - REST) * (15 / FALL) / (1 - Math.exp(-15 / FALL)) : REST;
export const rate = (speed, t) => REST + (top_(speed) - REST) * Math.exp(-t / FALL);
const since = (speed, t) => (REST * t + (top_(speed) - REST) * FALL * (1 - Math.exp(-t / FALL))) / 60;
export function heartbeats(speed, seconds) {
    const out = []; for (let k = 0.5; ; k++) { let a = 0, b = seconds; if (since(speed, seconds) < k) return out; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (since(speed, m) < k) a = m; else b = m; } out.push(b); }
}
