/* The numbers of the note lab, without a page, so that Node can test them. A key is a whole number, 0 to 127, and 69 sounds
   at 440 hertz. The keyboard on the screen has 25 of them. */

export const LOW = 57, HIGH = 81, HOME = 69, KEYS = Array.from({ length: HIGH - LOW + 1 }, (_, i) => LOW + i);
/* The five short keys among twelve. */
export const isBlack = n => [1, 3, 6, 8, 10].includes(((n % 12) + 12) % 12);

export const hz = n => 440 * 2 ** ((n - 69) / 12);
export const number = f => 69 + 12 * Math.log2(f / 440);
/* The key below and the key above a frequency. A key that hits it is both. */
export const beside = f => { const n = number(f), k = Math.round(n); return Math.abs(n - k) < 1e-6 ? [k, k] : [Math.floor(n), Math.ceil(n)]; };

/* 440 hertz, then twelve times the same factor: 13 numbers. */
export const chain = (x, from = 440, steps = 12) => Array.from({ length: steps + 1 }, (_, k) => from * x ** k);

/* The student's rule: a hertz at key h, and twice as many every p keys. */
export const rule = ({ a, h, p }) => n => a * 2 ** ((n - h) / p);
/* A key fits when the rule comes within 0.05 hertz of it. */
export const fitting = f => KEYS.filter(n => Math.abs(f(n) - hz(n)) < 0.05);
/* Two tones that are d hertz apart swell and fade d times a second. */
export const swell = (f, g) => Math.abs(f - g);

/* A tune of our own, as numbers of keys, and one that somebody types. */
export const TUNE = [62, 65, 64, 69, 67, 64, 65, 62];
export function readTune(text) {
    const l = (String(text || "").match(/\d+/g) || []).map(Number).filter(n => n >= 36 && n <= 96).slice(0, 12);
    return l.length > 1 ? l : null;
}
export const times = d => 2 ** (d / 12);

/* What a music keyboard sends for one press: "a key goes down" on channel 1, the key's number, and how hard it was struck. */
export const sent = (n, hard = 100) => [144, n, hard];
