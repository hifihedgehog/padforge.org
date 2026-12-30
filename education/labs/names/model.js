/* The names lab without a page: lines of the volunteers' list, read just as they stand there, and what a game makes of them.

   The lines are copied from SDL_GameControllerDB, https://github.com/mdqinc/SDL_GameControllerDB, commit 01af257a of
   November 26, 2026. Copyright (C) 1997-2025 Sam Lantinga and contributors, zlib license. Nothing in them was changed. */

export const LINES = {
    xbox360: "030000005e0400008e02000000000000,Xbox 360 Controller,a:b0,b:b1,back:b6,dpdown:h0.4,dpleft:h0.8,dpright:h0.2,dpup:h0.1,leftshoulder:b4,leftstick:b8,lefttrigger:+a2,leftx:a0,lefty:a1,rightshoulder:b5,rightstick:b9,righttrigger:-a2,rightx:a3,righty:a4,start:b7,x:b2,y:b3,platform:Windows,",
    ds4: "030000004c050000c405000000000000,PS4 Controller,a:b1,b:b2,back:b8,dpdown:h0.4,dpleft:h0.8,dpright:h0.2,dpup:h0.1,guide:b12,leftshoulder:b4,leftstick:b10,lefttrigger:a3,leftx:a0,lefty:a1,rightshoulder:b5,rightstick:b11,righttrigger:a4,rightx:a2,righty:a5,start:b9,touchpad:b13,x:b0,y:b3,platform:Windows,",
    switch: "030000007e0500000920000000000000,Nintendo Switch Pro Controller,a:b0,b:b1,back:b8,dpdown:h0.4,dpleft:h0.8,dpright:h0.2,dpup:h0.1,guide:b12,leftshoulder:b4,leftstick:b10,lefttrigger:b6,leftx:a0,lefty:a1,misc1:b13,rightshoulder:b5,rightstick:b11,righttrigger:b7,rightx:a2,righty:a3,start:b9,x:b2,y:b3,platform:Windows,",
    sidewinder: "030000005e0400000700000000000000,Microsoft SideWinder,a:b0,b:b1,back:b8,dpdown:h0.4,dpleft:h0.8,dpright:h0.2,dpup:h0.1,leftshoulder:b6,lefttrigger:b7,leftx:a0,lefty:a1,rightshoulder:b5,righttrigger:b2,start:b9,x:b3,y:b4,platform:Windows,",
};
export const FOUR = Object.keys(LINES);
export const TITLE = { xbox360: "Xbox 360", ds4: "DualShock 4", switch: "Switch Pro", sidewinder: "SideWinder" };

/* More lines of the same copy, for whoever wants to try another controller. */
export const MORE = [
    "030000004c0500006802000000000000,PS3 Controller,a:b2,b:b1,back:b9,dpdown:h0.4,dpleft:h0.8,dpright:h0.2,dpup:h0.1,guide:b12,leftshoulder:b6,leftstick:b10,lefttrigger:a3~,leftx:a0,lefty:a1,rightshoulder:b7,rightstick:b11,righttrigger:a4~,rightx:a2,righty:a5,start:b8,x:b3,y:b0,platform:Windows,",
    "030000004c050000da0c000000000000,Sony PlayStation Classic Controller,a:b2,b:b1,back:b8,dpdown:+a1,dpleft:-a0,dpright:+a0,dpup:-a1,leftshoulder:b6,lefttrigger:b4,rightshoulder:b7,righttrigger:b5,start:b9,x:b3,y:b0,platform:Windows,",
    "030000007e0500006920000000000000,Nintendo Switch 2 Pro Controller,a:b0,b:b1,back:b14,dpdown:b8,dpleft:b10,dpright:b9,dpup:b11,guide:b16,leftshoulder:b12,leftstick:b15,lefttrigger:b13,leftx:a0,lefty:a1~,misc1:b17,misc2:b20,paddle1:b18,paddle2:b19,rightshoulder:b4,rightstick:b7,righttrigger:b5,rightx:a2,righty:a3~,start:b6,x:b2,y:b3,platform:Windows,",
];

/* The places a thumb or a finger can go to: the list's word, what a person says, and the library's name for it. */
export const PLACES = [
    ["a", "bottom button", "Bottom", "a"], ["b", "right button", "Right", "b"], ["x", "left button", "Left", "x"], ["y", "top button", "Top", "y"],
    ["leftshoulder", "left shoulder", "Left shoulder", "lb"], ["rightshoulder", "right shoulder", "Right shoulder", "rb"],
    ["lefttrigger", "left trigger", "Left trigger", "lt"], ["righttrigger", "right trigger", "Right trigger", "rt"],
    ["back", "Back button", "Back", "back"], ["start", "Start button", "Start", "start"],
    ["leftstick", "left stick, pressed in,", "Left stick", "ls"], ["rightstick", "right stick, pressed in,", "Right stick", "rs"],
    ["dpup", "cross, up,", "Up", "up"], ["dpdown", "cross, down,", "Down", "down"], ["dpleft", "cross, left,", "Left", "left"], ["dpright", "cross, right,", "Right", "right"],
].map(([key, name, short, pad]) => ({ key, name, short, pad }));
export const placeOf = key => PLACES.find(p => p.key === key);

/* The numbers of the layout that the W3C calls "standard", https://www.w3.org/TR/gamepad/, section 14. */
export const WEB = { a: 0, b: 1, x: 2, y: 3, leftshoulder: 4, rightshoulder: 5, lefttrigger: 6, righttrigger: 7, back: 8, start: 9, leftstick: 10, rightstick: 11, dpup: 12, dpdown: 13, dpleft: 14, dpright: 15, guide: 16 };

/* One value of a line. b1 is button 1, a2 axis 2, +a2 its upper half, a3~ axis 3 turned around, h0.4 hat 0 with the value 4. */
export function value(v) {
    let m;
    if ((m = /^b(\d+)$/.exec(v))) return { kind: "button", n: +m[1], text: m[1] };
    if ((m = /^([+-]?)a(\d+)(~?)$/.exec(v))) return { kind: "axis", n: +m[2], half: m[1], turned: !!m[3], text: `axis ${m[2]}` };
    if ((m = /^h(\d+)\.(\d+)$/.exec(v))) return { kind: "hat", n: +m[1], v: +m[2], text: `hat ${m[1]}` };
    return null;
}

/* A whole line: its ID, its name, its fields in their order, and what each place sends. Null when it is no line of the list. */
export function read(line) {
    const part = String(line).trim().split(",").map(s => s.trim()).filter(Boolean);
    if (part.length < 3 || !/^[0-9a-f]{32}$/i.test(part[0])) return null;
    const fields = part.slice(2).map(s => { const i = s.indexOf(":"); return i > 0 ? [s.slice(0, i), s.slice(i + 1)] : null; });
    if (fields.some(f => !f)) return null;
    const sends = {};
    for (const [k, v] of fields) { const q = value(v); if (q) sends[k] = q; }
    if (!Object.keys(sends).length) return null;
    const low = i => (part[0].slice(i + 2, i + 4) + part[0].slice(i, i + 2)).toUpperCase();        // the low byte stands first
    return { id: part[0], name: part[1], fields, sends, platform: (fields.find(f => f[0] === "platform") || [])[1] || "", vendor: low(8), product: low(16) };
}

/* The number of the button in a place, or null: an axis is no button, and not every controller has every place. */
export const number = (line, key) => line.sends[key]?.kind === "button" ? line.sends[key].n : null;

/* The word of the list for a button number. */
export const wordFor = (line, n) => (Object.entries(line.sends).find(([, q]) => q.kind === "button" && q.n === n) || [])[0] || null;

/* What a game with the rule { jump, pause } does with a number. */
export const does = (rule, n) => n === null || n === undefined ? null : n === rule.jump ? "jump" : n === rule.pause ? "pause" : null;

/* Does this rule work with this controller, if the thumb wants to jump in one place and pause in another? */
export const fits = (line, rule, jump = "a", pause = "start") => number(line, jump) === rule.jump && number(line, pause) === rule.pause && rule.jump !== rule.pause;

/* The single rule that works with the most of some controllers. */
export function bestRule(lines, jump = "a", pause = "start") {
    let best = { count: 0 };
    for (const l of lines) { const rule = { jump: number(l, jump), pause: number(l, pause) }, count = lines.filter(q => fits(q, rule, jump, pause)).length; if (count > best.count) best = { rule, count }; }
    return best;
}

/* How many tables: one for each pair of a game and a controller, or one for each of them with one imagined pad in the middle. */
export const tables = (games, pads) => ({ apart: games * pads, middle: games + pads });

/* How many of the first ten places have the number of the web's layout. */
export const TEN = PLACES.slice(0, 10).map(p => p.key);
export const likeTheWeb = line => TEN.filter(k => number(line, k) === WEB[k]).length;
