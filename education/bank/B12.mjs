// The questions of B12, From Power to Page.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.

const q = s => `\`${s}\``;
const tenths = v => Math.round(v * 10) / 10, thousandths = v => Math.round(v * 1000) / 1000;

// Services with short names, for unit files and chains.
const SERVICES = ["fan", "lamp", "pump", "horn", "gate", "scale", "clock", "meter", "chime", "heater"];

// ── Hashes ───────────────────────────────────────────────────────────

const HEX = "0123456789abcdef";
const digits = (r, n) => Array.from({ length: n }, () => HEX[r.int(0, 15)]).join("");
/** Another digit than d. */
const other = (r, d) => HEX[(HEX.indexOf(d) + r.int(1, 15)) % 16];
/** A hash that looks like this one: at the front, at both ends, or everywhere but at one place. */
function near(r, h, how) {
  if (how === 2) { const i = r.int(9, 15); return h.slice(0, i) + other(r, h[i]) + h.slice(i + 1); }
  const a = how ? 5 : 8, z = how ? h.length - 5 : h.length;
  return h.slice(0, a) + other(r, h[a]) + digits(r, z - a - 1) + h.slice(z);
}
const NEAR = ["Eight digits agree at the beginning, and then the two differ.", "The beginning and the end agree, and the middle differs.", "One digit in the middle differs."];

const PAIRS = ["Two files differ in one character.", "Two files have nothing in common.", "Somebody changes one letter in a copy of a file.", "One file has a comma that its copy lacks.", "Somebody swaps two words in a copy of a file.", "Two pictures differ in one point.", "Two songs have nothing in common.", "A copy of a file lacks the last letter."];

// ── Starts and plans ─────────────────────────────────────────────────

/** When each step is done. steps: { name: [seconds, [names of the steps it waits for]] }. */
function finish(steps) {
  const done = {}, at = n => done[n] ??= steps[n][0] + Math.max(0, ...steps[n][1].map(at));
  Object.keys(steps).forEach(at);
  return done;
}
// Four steps each: one at the beginning, two beside each other, one at the end.
const PLANS = [["disk", "settings", "sound", "menu"], ["battery", "compass", "camera", "motors"], ["disk", "fonts", "music", "title"], ["memory", "keyboard", "network", "login"], ["disk", "maps", "players", "match"], ["battery", "radio", "clock", "screen"]];

// What somebody did to a card, by the last layer that still runs.
const LAYERS = ["the bootloader", "the kernel", "systemd", "PadForge"];
const MISHAPS = [
  ["deletes `kernel8.img`", "gives `kernel8.img` another name", "swaps the card for an empty one"],
  ["deletes `/sbin/init`", "erases the second part of the card, `ROOT`", "writes a wrong name after `root=`"],
  ["writes a wrong program name after `ExecStart=`", "deletes the program that `ExecStart=` names", "takes PadForge off the list with `systemctl disable`"],
  ["pulls out the network cable for good", "gives the Raspberry Pi another name", "turns the Wi-Fi of the room off"],
];

export default {
  lesson: "B12",
  title: "From Power to Page",
  grades: [11, 13],
  goals: [
    "Check with a hash whether a file is the one that was released, and say what the check can't tell you.",
    "Read a computer's own record of a start, and put its layers in order.",
    "Find the chain of steps that decides when something is ready, and the slack of a step beside it.",
    "Put a slow step into a start, predict what it moves, and test the prediction.",
  ],
  questions: [
    {
      id: "digits-by-chance", goal: 1, std: ["SEC-Crypto"], level: 1, points: 1, minutes: 1,
      make(r) {
        const n = r.pick([32, 48, 64, 96, 128]), right = n / 16;
        return {
          ask: `${r.pick(PAIRS)} The two hashes have ${n} digits with 16 possible values each. At about how many places do they agree?`,
          ...r.options(right, [
            [0, "By chance, about one place in 16 agrees."],
            [1, "One place in 16 agrees by chance, and there are more than 16 places."],
            [n / 2, "Half of the places would agree if a digit had two possible values."],
            [n / 4, "A quarter of the places would agree if a digit had four possible values."],
            [n - 1, "One changed character changes the whole hash."],
          ]),
          why: `Each digit agrees by chance one time in 16, and ${n} is 16 times ${right}.`,
          again: tenths(Array.from({ length: n }, () => 1 / 16).reduce((s, p) => s + p, 0)),
        };
      },
    },
    {
      id: "which-file", goal: 1, std: ["Cybersecurity 5.6.D", "§127.676(d)(12)(E)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const mine = digits(r, 24), place = r.int(0, 3), how = r.shuffle([0, 1, 2]), minor = r.int(1, 7);
        const list = [0, 1, 2].map(i => ({ name: `version ${r.pick([1])}.${minor + i}`, hash: i === place ? mine : near(r, mine, how[i]) }));
        const code = [`${mine}  your file`, ...list.map(l => `${l.hash}  ${l.name}`)].join("\n"), choices = [...list.map(l => l.name), "none of them"];
        const same = code.split("\n").slice(1).findIndex(l => l.startsWith(code.slice(0, 24)));
        return {
          ask: "The first line is the hash of your file. The other three come from the list of its maker. Which released file is yours? To save space, a hash has only 24 digits here.",
          code,
          choices, right: place, keepOrder: true,
          slips: choices.map((c, i) => i === place ? null : i === 3 ? "One of the three agrees at all 24 places." : NEAR[how[i]]),
          why: place === 3 ? "Each of the three differs at one place or more, so your file is another one." : "Only this hash agrees at all 24 places.",
          again: choices[same < 0 ? 3 : same],
        };
      },
    },
    {
      id: "what-a-hash-tells", goal: 1, std: ["Cybersecurity 5.6.D", "§127.676(d)(12)(E)"], level: 3, points: 2, minutes: 2,
      make(r) {
        const yes = r.sample([["It is the file that was released", "It is the same file as the maker's"], ["Nothing got lost on the way", "The download is complete"], ["Nobody changed it on the way", "Nobody put another file in its place"]], 2).map(t => r.pick(t));
        const no = r.sample([
          ["It is the newest version", "An old version has a hash of its own, and that one agrees as well."],
          ["It runs on your computer", "The hash knows nothing about your computer."],
          ["Its maker can be trusted", "The hash comes from the maker, so it can't vouch for the maker."],
          ["It came from the maker's own server", "The same file has the same hash, wherever it lies."],
        ], 2);
        const list = r.shuffle([...yes.map(t => [t, null]), ...no]);
        return {
          ask: `You download ${r.pick(["a game", "an update", "a driver", "an image for a card", "a program"])}. Its hash agrees with the one on the maker's page. What do you know now? Choose all.`,
          choices: list.map(l => l[0]), rights: list.flatMap((l, i) => l[1] ? [] : [i]),
          slips: list.map(l => l[1]),
          why: "The hash says that you have the maker's file, whole and unchanged. It says nothing else.",
          again: list.map(l => l[0]).filter(t => !/newest|runs on|trusted|own server/.test(t)),
        };
      },
    },
    {
      id: "a-good-hash", goal: 1, std: ["SEC-Crypto", "§127.676(d)(12)(E)"], level: 3, points: 3, minutes: 4, family: "words",
      make(r) {
        const thing = r.pick(["ticket machines", "cash registers", "parking meters", "school computers", "departure boards", "game consoles", "door locks", "traffic lights", "bank machines", "smart watches"]), k = r.int(0, 3);
        const claim = ["Its hash was right on each of them", "Each of them checked the hash, and it was right", "On each of them, the hash agreed with the published one", "Every single one had the file with the right hash"][k];
        return {
          ask: `An update makes thousands of ${thing} crash. ${claim}. How can both be true? What could the maker have done before the release?`,
          words: "The right hash says only that this is the file that was released. The mistake was in it already when its hash was worked out. The maker could have tried the update on a few machines first.",
          score: [[1, "Says that a right hash means only that this is the released file"], [1, "Says that the mistake was in the file before the release"], [1, "Names a test first, or a release to a few machines first"]],
          lines: 4,
          why: "A hash compares two files. It doesn't judge them.",
          again: [[["was right on", "checked", "published", "single"].findIndex(w => claim.includes(w)), k]],
        };
      },
    },
    {
      id: "which-layer-broke", goal: 2, std: ["OS-Purpose", "3A-CS-02"], level: 2, points: 2, minutes: 2,
      make(r) {
        const k = r.int(0, 3), what = r.pick(MISHAPS[k]);
        return {
          ask: `${r.pick(["Somebody", "A friend", "A student", "Your team"])} ${what}. Then the Raspberry Pi starts. Which is the last layer that still runs?`,
          choices: LAYERS, right: k, keepOrder: true,
          slips: LAYERS.map((l, i) => i === k ? null : i < k ? "This layer finds the next one and starts it." : "The layer before it can't start this one."),
          why: ["The bootloader looks for `kernel8.img` on the card and doesn't find it.", "The kernel has to open the second part of the card and start systemd from it. Here it can't.", "systemd runs and starts the other services. It has no program to start for PadForge.", "All four layers run. PadForge needs neither a name nor a network for its start."][k],
          again: LAYERS[/kernel8|empty/.test(what) ? 0 : /init|ROOT|root=/.test(what) ? 1 : /ExecStart|disable/.test(what) ? 2 : 3],
        };
      },
    },
    {
      id: "before-the-diary", goal: 2, std: ["3A-CS-02"], level: 1, points: 1, minutes: 1,
      make(r) {
        const page = r.int(150, 320) / 10, boot = r.int(41, 129) / 10, all = tenths(page + boot);
        return {
          ask: `From the plug to the page, a stopwatch shows ${r.n(all, 1)} s. In the table of ${q("start.py")}, the page answers at ${r.n(page, 1)} s. How long did the bootloader take?`,
          ...r.options(boot, [
            [page, "This is the part after the bootloader."],
            [all, "This is the whole start, from the plug to the page."],
            [tenths(all + page), "The table is a part of the time on the stopwatch. Take it away."],
            [tenths(boot - 1), "This is one second too few."],
            [tenths(boot + 1), "This is one second too many."],
            [tenths(boot - 2), "This is two seconds too few."],
          ], { d: 1, unit: "s" }),
          why: "The table begins with the kernel. What the stopwatch shows beyond it is the bootloader's part.",
          again: r.n(Math.round(all * 10 - page * 10) / 10, 1) + " s",
        };
      },
    },
    {
      id: "started-and-ready", goal: 2, std: ["HS-SYS-HW-29", "9-12.NSD.2"], level: 2, points: 2, minutes: 2,
      make(r) {
        const start = r.int(80, 129) / 10, need = r.int(91, 169) / 10, page = tenths(start + need), done = tenths(r.chance(.3) ? 60 + r.int(90, 140) / 10 : start + r.int(20, 85) / 10);
        const line = (t, v) => t.padEnd(24) + v.toFixed(1).padStart(8), rows = [["the service is started", start], ["the page answers", page], ["systemd is done", done]].sort((a, b) => a[1] - b[1]);
        const code = rows.map(([t, v]) => line(t, v)).join("\n"), at = w => Number(code.split("\n").find(l => l.includes(w)).slice(24));
        return {
          ask: `These lines come from the table of ${q("start.py")}, in seconds. How long did PadForge need from its start until its page answered?`,
          code,
          ...r.options(need, [
            [page, "This counts from the kernel, and PadForge started later."],
            [start, "This is the time before PadForge started."],
            [tenths(Math.abs(page - done)), "This counts from `systemd is done`. PadForge's start has a line of its own."],
            [tenths(Math.abs(done - start)), "This is the time until systemd was done. The page has a line of its own."],
            [tenths(page + start), "Take the start away from the time of the page."],
            [done, "This is when systemd was done."],
          ], { d: 1, unit: "s" }),
          why: "PadForge starts, and then it gets ready. The time between the two lines is what it needed.",
          again: r.n(Math.round(at("page") * 10 - at("service") * 10) / 10, 1) + " s",
        };
      },
    },
    {
      id: "when-done", goal: 3, std: ["CAC Criterion 3 (1)"], level: 2, points: 2, minutes: 2, family: "plan",
      make(r) {
        const [first, left, right2, last] = r.pick(PLANS), a = r.int(2, 6), [b, c] = r.sample([2, 3, 4, 5, 6, 7, 8, 9], 2), d = r.int(1, 5);
        const right = a + Math.max(b, c) + d;
        return {
          ask: `${q(first)} takes ${a} s. ${q(left)} (${b} s) and ${q(right2)} (${c} s) wait for ${q(first)}, and ${q(last)} (${d} s) waits for both. When is ${q(last)} done?`,
          ...r.options(right, [
            [a + b + c + d, `${q(left)} and ${q(right2)} run side by side, so their times don't add up.`],
            [a + Math.min(b, c) + d, `${q(last)} waits for both, so the later one decides.`],
            [a + Math.max(b, c), `This is when ${q(last)} begins.`],
            [Math.max(b, c) + d, `The time of ${q(first)} is missing.`],
            [2 * a + b + c + d, `This counts ${q(first)} twice, and ${q(left)} and ${q(right2)} run side by side.`],
            [2 * a + Math.max(b, c) + d, `This counts ${q(first)} twice.`],
          ], { unit: "s" }),
          why: `${q(b > c ? left : right2)} is done last of the two, and ${q(last)} begins then.`,
          work: [`$${a} + ${Math.max(b, c)} + ${d} = ${right}$`],
          again: finish({ [first]: [a, []], [left]: [b, [first]], [right2]: [c, [first]], [last]: [d, [left, right2]] })[last] + " s",
        };
      },
    },
    {
      id: "which-step-to-shorten", goal: 3, std: ["CAC Criterion 3 (1)"], level: 3, points: 2, minutes: 3,
      make(r) {
        // The menu waits for the sound and for the settings with the controllers behind them. Nobody waits for the network and the lights.
        const t = { disk: r.int(2, 5), settings: r.int(3, 6), controllers: r.int(3, 6), menu: r.int(1, 3) }, way = t.settings + t.controllers;
        const long = r.chance(.5), sound = long ? way + r.int(1, 3) : r.int(3, way - 1);
        const steps = { disk: [t.disk, []], settings: [t.settings, ["disk"]], sound: [sound, ["disk"]], lights: [r.int(4, 9), ["disk"]], controllers: [t.controllers, ["settings"]], network: [way + r.int(4, 9), ["settings"]], menu: [t.menu, ["controllers", "sound"]] };
        const list = r.shuffle(long ? ["sound", r.pick(["settings", "controllers"]), "lights", "network"] : [r.pick(["settings", "controllers"]), "sound", "lights", "network"]);
        const code = Object.entries(steps).map(([n, [s, w]]) => `${n.padEnd(13)}${String(s).padStart(2)} s${w.length ? `  after ${w.join(" and ")}` : ""}`).join("\n");
        const right = list.indexOf(long ? "sound" : list.find(n => t[n]));
        const end = finish(steps).menu, sooner = n => finish({ ...steps, [n]: [steps[n][0] - 1, steps[n][1]] }).menu < end;
        return {
          ask: "You can make one of these steps a second faster. With which one is the menu done sooner?",
          code,
          choices: list.map(q), right,
          slips: list.map((n, i) => i === right ? null : n === "network" ? "It takes longest, and the menu doesn't wait for it." : n === "lights" ? "The menu doesn't wait for the lights." : n === "sound" ? "The sound is done before the controllers, so it has slack." : "The controllers are done before the sound, so this step has slack."),
          why: `The menu waits for two chains, and ${long ? "the one with the sound" : "the one with the settings and the controllers"} takes longer.`,
          again: q(list.filter(sooner).join()),
        };
      },
    },
    {
      id: "slack", goal: 3, std: ["CAC Criterion 3 (1)"], level: 3, points: 2, minutes: 2, family: "plan",
      make(r) {
        const [first, left, right2, last] = r.pick(PLANS), a = r.int(2, 6), b = r.int(2, 5), x = r.int(2, 5), right = r.int(2, 6), c = b + x + right, mid = r.pick(["fan", "lamp", "pump", "scale"]);
        const plan = n => finish({ [first]: [a, []], [left]: [b + n, [first]], [mid]: [x, [left]], [right2]: [c, [first]], [last]: [1, [mid, right2]] })[last];
        let n = 0; while (plan(n + 1) === plan(0)) n++;
        return {
          ask: `${q(first)} takes ${a} s. ${q(left)} (${b} s) and ${q(right2)} (${c} s) wait for it. ${q(mid)} (${x} s) waits for ${q(left)}. ${q(last)} waits for ${q(mid)} and ${q(right2)}. How much longer can ${q(left)} take before ${q(last)} moves?`,
          ...r.options(right, [
            [0, `${q(left)} isn't in the critical chain, so it has slack.`],
            [1, "One second is possible, and there is more."],
            [right + x, `${q(mid)} still has to run after ${q(left)}.`],
            [right + b, `${q(left)} needs its own time as well.`],
            [right + a, `Both ways begin with ${q(first)}, so its time makes no difference.`],
            [c, `This is the time of ${q(right2)} alone.`],
          ], { unit: "s" }),
          why: `${q(left)} and ${q(mid)} take ${b + x} s together, and ${q(right2)} takes ${c}.`,
          work: [`$${c} - (${b} + ${x}) = ${right}$`],
          again: n + " s",
        };
      },
    },
    {
      id: "the-longest-step", goal: 3, std: ["CAC Criterion 3 (1)", "3B-CS-01"], level: 3, points: 3, minutes: 4, family: "words",
      make(r) {
        const s = r.pick(["backup", "updates", "printer", "clock", "mail", "wait-online", "cleanup", "index", "camera", "firewall"]), t = r.int(12, 58), what = r.pick(["the page", "the login window", "the menu"]);
        return {
          ask: `${q(`${s}.service`)} takes ${t} seconds, longer than all other steps of a start. A friend wants to make it faster, so that ${what} opens sooner. How do you find out whether that helps? Explain both outcomes.`,
          words: `Print the critical chain of ${what} and look for this step. If it is in the chain, ${what} waits for it and opens sooner. If it isn't, other steps decide, and ${what} opens at the same time as before.`,
          score: [[1, "Looks into the critical chain, or asks what waits for this step"], [1, "Says that it helps if the step is in the chain"], [1, "Says that nothing moves if it isn't, although it is the longest step"]],
          lines: 4,
          why: "The longest step decides only if something waits for it.",
          again: [[t, Number(String(t))], [s.length > 0, true]],
        };
      },
    },
    {
      id: "what-moves", goal: 4, std: ["CAC Criterion 3 (1)", "3B-CS-01"], level: 3, points: 2, minutes: 3,
      make(r) {
        const s = q(r.pick(SERVICES)), start = r.int(80, 119) / 10, page = tenths(start + r.int(105, 149) / 10), done = tenths(start + r.int(61, 94) / 10), n = r.pick([4, 5, 6, 8, 10, 12, 15, 20]), chain = r.chance(.5);
        // The second way: a start with four steps, in tenths of a second.
        const plan = finish({ before: [Math.round(start * 10), []], slow: [10 * n, ["before"]], rest: [Math.round(done * 10) - Math.round(start * 10), ["before"]], page: [Math.round(page * 10) - Math.round(start * 10), [chain ? "slow" : "before"]] });
        return {
          ask: `PadForge starts at ${r.n(start, 1)} s, its page answers at ${r.n(page, 1)} s, and systemd is done at ${r.n(done, 1)} s. The new service ${s} takes ${n} s and starts at ${r.n(start, 1)} s, too. ${chain ? `PadForge has to wait for ${s}.` : `No service waits for ${s}.`} Fill in the new times.`,
          table: [["The page answers", "systemd is done"], [null, null]],
          blanks: [{ answer: chain ? tenths(page + n) : page }, { answer: Math.max(done, tenths(start + n)) }],
          why: `${chain ? `${s} is in the chain of the page, so the page moves by ${n} s.` : `${s} runs beside the chain of the page, so the page stays.`} systemd waits for all steps, and the last one decides.`,
          score: [[1, "The time of the page is right"], [1, "The time of systemd is right"]],
          again: [plan.page / 10, Math.max(plan.slow, plan.rest) / 10],
        };
      },
    },
    {
      id: "which-line", goal: 4, std: ["3B-CS-01", "9-12.NSD.2"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [a, b] = r.sample(SERVICES, 2).map(q), k = r.int(0, 3), words = ["After=", "Before=", "ExecStart=", "Wants="];
        const text = r.pick([
          [`${b} has to come first, and ${a} second.`, `${a} has to wait for ${b}.`],
          [`${a} has to come first, and ${b} second.`, `${b} has to wait for ${a}.`],
          [`${a} has to run a program from the folder \`/opt\`.`, `The program of ${a} gets a new name.`],
          [`Starting ${a} has to start ${b} as well, in any order.`, `${a} needs ${b} at its side. The order makes no difference.`],
        ][k]);
        const does = ["This line puts the other service first.", "This line puts the other service second.", "This line names the program that runs.", "This line starts another service as well. It sets no order."];
        const first = (text.match(/`(\w+)` has to come first/) ?? [])[1], waits = (text.match(/`(\w+)` has to wait/) ?? [])[1];
        return {
          ask: `${text} Which word begins the line in ${q(a.slice(1, -1) + ".service")}?`,
          choices: words.map(q), right: k, keepOrder: true,
          slips: does.map((d, i) => i === k ? null : d),
          why: does[k],
          again: q(/program/.test(text) ? "ExecStart=" : /order/.test(text) ? "Wants=" : (first ? q(first) === b : q(waits) === a) ? "After=" : "Before="),
        };
      },
    },
    {
      id: "read-the-chain", goal: 4, std: ["3B-CS-01", "HS-SYS-HW-29"], level: 2, points: 2, minutes: 2,
      make(r) {
        const [top, slow] = r.sample(SERVICES, 2), ms = (a, b) => r.int(a * 1000, b * 1000) / 1000, base = ms(2.1, 8.9), gap = r.int(5, 40) / 1000, at = thousandths(base + gap), took = ms(5.1, 24.9), own = ms(1.1, 4.9), right = thousandths(at + took);
        const s = v => v.toFixed(3) + "s", code = `${top}.service +${s(own)}\n\u2514\u2500${slow}.service @${s(at)} +${s(took)}\n  \u2514\u2500basic.target @${s(base)}`;
        const [, x, y] = /@([\d.]+)s \+([\d.]+)s/.exec(code);
        return {
          ask: `This is the top of a critical chain. The number after ${q("@")} says when a step began, and the one after ${q("+")} how long it took. When did ${q(top)} begin?`,
          code, lang: "terminal",
          ...r.options(right, [
            [at, `This is when ${q(slow)} began.`],
            [took, `This is how long ${q(slow)} took. It began later than at 0.`],
            [thousandths(right + own), `This is when ${q(top)} was done.`],
            [thousandths(at + own), `${q(top)} had to wait for the end of ${q(slow)}.`],
            [thousandths(took + own), `The time at which ${q(slow)} began is missing.`],
            [thousandths(right + base), `The time of ${q("basic.target")} is already in the one behind ${q("@")}.`],
          ], { d: 3, unit: "s" }),
          why: `${q(top)} begins when ${q(slow)} is done.`,
          work: [`$${s(at).slice(0, -1)} + ${s(took).slice(0, -1)} = ${s(right).slice(0, -1)}$`],
          again: r.n(Math.round(Number(x) * 1000 + Number(y) * 1000) / 1000, 3) + " s",
        };
      },
    },
  ],
};
