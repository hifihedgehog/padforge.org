/* The pictures on the buttons of the buzz lab, drawn in the color of the text. */

const SVG = "http://www.w3.org/2000/svg";
const wave = f => { let d = ""; for (let i = 0; i <= 96; i++) d += (i ? "L" : "M") + (4 + i * 56 / 96).toFixed(1) + " " + (20 - f(i / 96)).toFixed(1); return `<path d="${d}"/>`; };
const sin = (n, a) => x => a * Math.sin(2 * Math.PI * n * x);
const horn = '<path d="M8 15h8l11-9v28l-11-9H8z" fill="currentColor"/>';

const DRAWN = {
    low: wave(sin(1.5, 13)), middle: wave(sin(3, 12)), high: wave(sin(6, 11)), both: wave(x => sin(1.5, 9)(x) + sin(6, 5)(x)),
    stop: '<rect x="20" y="8" width="24" height="24" rx="5" fill="currentColor"/>', play: '<path d="M23 7l22 13-22 13z" fill="currentColor"/>',
    loud: horn + '<path d="M35 14q5 6 0 12M42 9q10 11 0 22M49 4q15 16 0 32"/>', soft: horn + '<path d="M35 14q5 6 0 12"/>', speaker: horn + '<path d="M35 14q5 6 0 12M42 9q10 11 0 22"/>', ear: horn + '<path d="M35 14q5 6 0 12M42 9q10 11 0 22"/>',
    snail: '<path d="M6 34h40q8 0 8-8v-8"/><path d="M54 18l-5-9M54 18l5-9"/><path d="M42 32a14 14 0 1 0-26 0M34 24a6 6 0 1 0-9 5"/>',
    pad: '<path d="M18 8h28q9 0 12 17 2 9-4 9-4 0-9-9H19q-5 9-9 9-6 0-4-9 3-17 12-17z"/><path d="M16 17h8M20 13v8"/><circle cx="44" cy="17" r="2.6" fill="currentColor" stroke="none"/>',
    eye: '<path d="M6 20q26-27 52 0-26 27-52 0z"/><circle cx="32" cy="20" r="6" fill="currentColor"/>',
    yes: '<path d="M18 21l10 10 18-22"/>', no: '<path d="M20 20h24"/>',
};

export function icon(name) {
    const s = document.createElementNS(SVG, "svg"); s.setAttribute("viewBox", "0 0 64 40"); s.setAttribute("class", "buzz-icon"); s.setAttribute("aria-hidden", "true"); s.innerHTML = `<g fill="none" stroke="currentColor" stroke-width="4.4" stroke-linecap="round" stroke-linejoin="round">${DRAWN[name]}</g>`; return s;
}
