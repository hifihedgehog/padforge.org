// The questions of H15, One Press, Five Layers.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.

const LAYERS = ["3A-CS-02", "AR-IO"], CALLS = ["CSP AAP-3.B", "3A-CS-02"], WAITS = ["AR-IO"];
const clean = v => +v.toFixed(6);
/** Slips of a number answer: no value twice, none that is the answer. */
const slips = (right, list) => list.filter(([v], i, a) => Number.isFinite(v) && Math.abs(v - right) > 1e-9 && a.findIndex(q => Math.abs(q[0] - v) < 1e-9) === i);
/** Choices with their slips. The right one has none. */
const choose = all => ({ choices: all.map(a => a[0]), right: all.findIndex(a => !a[1]), slips: all.map(a => a[1]), keepOrder: true });

/** A small pile that works. Each layer gives something to the next one, and each believes something of the one below. */
const PILE = { volts: 0, report: "5.5", driver: 1, call: "is_down" };
const presses = (gives, believes, down) => {
  const pressed = (down ? gives.volts : 3.3 - gives.volts) === believes.volts, bytes = { [gives.report]: pressed }, numbers = { [gives.driver]: !!bytes[believes.report] };
  return gives.call === believes.call && !!numbers[believes.driver];
};
const WHO = { volts: "report", report: "driver", driver: "interface", call: "game" };
/** Who has to be rewritten when a layer gives something else? Every layer is tried alone, and the one that mends the pile is it. */
const rewritten = change => {
  const gives = { ...PILE, ...change }, good = b => presses(gives, b, true) && !presses(gives, b, false);
  return good(PILE) ? [] : Object.keys(PILE).filter(k => good({ ...PILE, [k]: gives[k] }) && gives[k] !== PILE[k]).map(k => WHO[k]);
};
/** The longest and the average wait, from every moment at which a press can come between two looks. */
const every = periods => {
  const all = periods.map(T => Array.from({ length: 200 }, (_, i) => T * (i + 1) / 200)), mean = l => l.reduce((s, v) => s + v, 0) / l.length;
  return { most: all.reduce((s, l) => s + Math.max(...l), 0), mean: all.reduce((s, l) => s + mean(l) - l[0] / 2, 0) };
};

export default {
  lesson: "H15",
  title: "One Press, Five Layers",
  grades: [12, 13],
  goals: [
    "Follow one press through five layers, and say what each one hands on and what it keeps to itself.",
    "Exchange one layer, and use the promises between the layers to say which others have to change.",
    "Add up waits as ranges, and use the sum to decide which layer is worth making faster.",
    "Explain where a program in between sits, and what layers give a game and cost it.",
  ],
  questions: [
    {
      id: "who-says", goal: 1, std: LAYERS, level: 1, points: 1, minutes: 1, family: "says",
      make(r) {
        const names = ["switch", "report", "driver", "interface"], at = r.int(0, 3);
        const said = [`Pin ${r.int(2, 30)} is at 0 volts.`, `Byte ${r.int(3, 9)} is ${r.pick(["18", "28", "48", "88"])}.`, `Button ${r.int(0, 15)} is down.`, `${r.pick(["A", "B", "X", "Y"])} is down.`][at];
        const voice = ["A switch knows only volts.", "A report is a row of bytes.", "A driver speaks in numbered buttons.", "The interface answers with the name of a button."];
        return {
          ask: `A press goes from a thumb to a game through switch, report, driver and interface. Which of them says this to the next one: "${said}"`,
          ...choose(names.map((n, i) => [`the ${n}`, i === at ? null : voice[i]])),
          why: voice[at],
          again: `the ${/volts/.test(said) ? "switch" : /^Byte/.test(said) ? "report" : /^Button/.test(said) ? "driver" : "interface"}`,
        };
      },
    },
    {
      id: "keeps", goal: 1, std: LAYERS, level: 2, points: 2, minutes: 2, family: "says",
      make(r) {
        const pile = ["report", "driver", "interface", "game"], at = r.int(0, 2), low = pile[at], high = pile[at + 1];
        const facts = [`that the contact bounced ${r.int(2, 6)} times`, `that the button is bit ${r.int(0, 7)} of byte ${r.int(3, 9)}`, `that the button has the number ${r.int(0, 15)}`, `that the button has the name ${r.pick(["A", "B", "X", "Y"])}`];
        const all = facts.map((f, i) => [f, i === at ? null : i < at ? `This was kept further down. The ${low} never heard it.` : i === at + 1 ? `This is what the ${low} hands on.` : `The ${low} doesn't know it. A higher layer adds it.`]);
        // What each layer hears from below and what it makes of it.
        const knows = { report: [0, 1], driver: [1, 2], interface: [2, 3], game: [3] };
        const mixed = r.shuffle(all);
        return {
          ask: `A press goes through switch, report, driver, interface and game. What does the ${low} know that the ${high} never hears?`,
          ...choose(mixed),
          why: [`The report hands on one clean bit. The bounces end there.`, `The driver says only the number of the button. Byte and bit stay with it.`, `The interface answers with a name. The number stays with it.`][at],
          again: facts[knows[low].find(i => !knows[high].includes(i))],
        };
      },
    },
    {
      id: "fault", goal: 1, std: ["3A-CS-02", "9-12.CS.2"], level: 3, points: 2, minutes: 2,
      make(r) {
        const names = ["X", "A", "B", "Y"], want = r.int(0, 3), other = r.pick([0, 1, 2, 3].filter(i => i !== want)), byte = r.int(3, 9), pin = r.int(2, 30), bad = r.int(0, 3), act = r.pick(["the ball jumps", "the car brakes", "the door opens", "the lamp goes on"]), hex = i => (8 | 16 << i).toString(16).padStart(2, "0");
        const good = [`pin ${pin} at 0 volts`, `byte ${byte} is ${hex(want)}`, `button ${want}`, `${names[want]} is down`, act], now = [...good];
        if (bad === 0) { now[1] = `byte ${byte} is 08`; now[2] = "no button"; now[3] = "nothing is down"; }
        if (bad === 1) { now[2] = `button ${other}`; now[3] = `${names[other]} is down`; }
        if (bad === 2) now[3] = `${names[other]} is down`;
        now[4] = "nothing happens";
        const layers = ["Report", "Driver", "Interface", "Game"];
        return {
          ask: `The game asks for ${names[want]}. The table shows what each layer says when that button is pressed, on a good day and today. Which layer has the fault?`,
          given: [["Layer", "On a good day", "Today"], ...["Switch", ...layers].map((l, i) => [l, good[i], now[i]])],
          ...choose(layers.map((l, i) => [`the ${l.toLowerCase()}`, i === bad ? null : i < bad ? "It says the same as on a good day." : "It hears something wrong already. The fault lies further down."])),
          why: `Go up from the switch. The ${layers[bad].toLowerCase()} is the lowest layer that hears the right thing and says a wrong one.`,
          again: `the ${["switch", "report", "driver", "interface", "game"][good.findIndex((g, i) => g !== now[i])]}`,
        };
      },
    },
    {
      id: "who-notices", goal: 2, std: CALLS, level: 2, points: 2, minutes: 2,
      make(r) {
        const at = r.int(0, 2), next = ["report", "driver", "interface"][at], keeps = r.chance(), p = r.int(8, 30), b = r.int(6, 9), k = r.int(0, 7), n = r.int(2, 9);
        const [text, change] = [
          [[`A magnet and a sensor take the place of a button's contact. When it is pressed, pin ${p} goes to 0 volts as before.`, {}], [`A new contact opens when it is pressed. Pin ${p} then goes up to 3.3 volts and no longer down to 0.`, { volts: 3.3 }]],
          [[`A controller gets a new chip. Its report still has button A in byte ${b}, bit ${k}.`, {}], [`A new controller comes out. Its report has button A in byte ${b}, bit ${k}, and no longer in byte 5.`, { report: `${b}.${k}` }]],
          [[`A driver is written anew from the first line to the last. A is still button number ${n}.`, {}], [`A new driver gives button A the number ${n} and no longer the number 1.`, { driver: n }]],
        ][at][keeps ? 0 : 1];
        return {
          ask: `${text} Which other layers have to be rewritten?`,
          ...choose(r.shuffle([
            ["no other layer", keeps ? null : `The ${next} counts on the old promise.`],
            [`only the ${next}`, keeps ? "The promise to it is the same as before." : null],
            [`the ${next} and all above it`, keeps ? "The promise is the same as before, so nobody notices." : `The ${next} gets a new line and then says the same as before.`],
            ["only the game", keeps ? "The game hears the same as before." : `The game hears from the interface, and the ${next} mends the change before that.`],
          ])),
          why: keeps ? `The new part keeps the old promise, so the ${next} hears no difference.` : `The promise to the ${next} has changed. The ${next} is rewritten once and keeps its own promise, so the change ends there.`,
          again: (w => w.length ? `only the ${w[0]}` : "no other layer")(rewritten(change)),
        };
      },
    },
    {
      id: "line", goal: 2, std: ["CSP AAP-3.B"], level: 2, points: 2, minutes: 2,
      make(r) {
        const names = r.shuffle(["X", "A", "B", "Y"]), first = r.int(0, 4), byte = r.int(2, 5), [want, other] = r.sample(names, 2), act = r.pick(["jump", "brake", "open_door", "light_on"]), kind = r.int(0, 2);
        const code = `def button(n):              # the driver\n    return report[${byte}] >> (${first} + n) & 1\n\nNUM = {${names.map((n, i) => `"${n}": ${i}`).join(", ")}}\ndef is_down(name):          # the interface\n    return button(NUM[name])\n\nif is_down("${want}"):            # the game\n    ${act}()`;
        const [text, mark] = [
          [`A new controller sends the same four buttons in byte ${r.int(6, 9)} and no longer in byte ${byte}.`, "report["],
          [`A new driver counts the four buttons in another order.`, "NUM ="],
          [`The player wants to use ${other} and no longer ${want}.`, "if "],
        ][kind], lines = [2, 4, 6, 8], right = [2, 4, 8][kind];
        const does = { 2: "Line 2 knows byte and bit.", 4: "Line 4 knows which number belongs to which name.", 6: "Line 6 only hands the question on.", 8: "Line 8 knows which button the game wants." };
        return {
          ask: `This program works. ${text} Which line has to change?`,
          code,
          ...choose(lines.map(l => [`line ${l}`, l === right ? null : `${does[l]} That stays the same.`])),
          why: `${does[right]} All other lines stay as they are.`,
          again: `line ${code.split("\n").findIndex(l => l.trim().startsWith(mark) || (mark === "report[" && l.includes(mark))) + 1}`,
        };
      },
    },
    {
      id: "new-inside", goal: 2, std: CALLS, level: 3, points: 3, minutes: 3,
      make(r) {
        const games = r.int(4, 60) * 10, driver = r.chance();
        const [what, next, broken] = driver
          ? ["driver", "interface", "the new driver gives button A another number"]
          : ["chip that writes the report", "driver", "the new report has button A in another byte"];
        return {
          ask: `A company makes a new ${what} for its controller. Inside, nothing is as before, but the promise to the layer above is the same. Somebody says: "Now ${games} games have to be rewritten." Is that right? Explain it with the word promise. Then name a change that would make work for somebody, and say for whom.`,
          lines: 4,
          words: `No game has to be rewritten. The ${next} gets the same answers as before, because the promise is the same. So it stays as it is, and so does everything above it. There would be work if ${broken}. Then the ${next} has to be rewritten, and still no game.`,
          score: [[1, "Says that no game has to be rewritten."], [1, "Gives the reason: the promise to the next layer is the same."], [1, `Names a broken promise and who has the work, here the ${next}.`]],
          why: "Only a changed promise is noticed, and only by the layer right above.",
          again: [[0, rewritten({}).length], [1, rewritten(driver ? { driver: 7 } : { report: "8.0" }).filter(l => l === next).length]],
        };
      },
    },
    {
      id: "longest", goal: 3, std: WAITS, level: 1, points: 1, minutes: 1, family: "waits",
      make(r) {
        const a = r.pick([1, 2, 4, 5, 8, 10, 15]), b = r.pick([1, 2, 4, 5, 8]), c = r.pick([6, 9, 10, 12, 16, 20, 25, 33]), most = a + b + c;
        return {
          ask: `The controller is asked every ${a} ms, the interface looks every ${b} ms, the game every ${c} ms. How long can a press take at most from the switch to the game?`,
          number: most, unit: "ms",
          slips: slips(most, [[most / 2, "This is the average. A press that comes right after a look waits the whole time."], [Math.max(a, b, c), "Only the slowest clock was counted. The press waits at all three."]]),
          why: `At worst the press just misses every look: ${a} + ${b} + ${c} = ${most}.`,
          again: clean(every([a, b, c]).most),
        };
      },
    },
    {
      id: "average", goal: 3, std: WAITS, level: 2, points: 2, minutes: 2, family: "waits",
      make(r) {
        const a = r.pick([1, 2, 4, 5, 8, 10, 15]), b = r.pick([1, 2, 4, 5, 8]), f = r.pick([25, 30, 40, 50, 60, 75, 120]), c = 1000 / f, mean = (a + b + c) / 2;
        if (Math.abs(mean * 10 % 1 - .5) < .02) return this.make(r);
        return {
          ask: `The controller is asked every ${a} ms, the interface looks every ${b} ms, the game ${f} times a second. How long does a press wait on the average? Round to one decimal.`,
          number: mean, round: 1, unit: "ms",
          slips: slips(mean, [[a + b + c, "This is the longest wait. The shortest one is 0, and the average lies in the middle."], [(a + b + f) / 2, `${f} looks a second are 1,000 ÷ ${f} ms from one to the next.`], [(a + b + c) / 3, "The three waits come one after the other, so they are added and not shared by three."]]),
          why: `The game looks every 1,000 ÷ ${f} = ${r.n(c, 1)} ms. The longest wait is ${a} + ${b} + ${r.n(c, 1)} = ${r.n(a + b + c, 1)} ms, and the average is half of it.`,
          again: clean(every([a, b, c]).mean),
        };
      },
    },
    {
      id: "two-offers", goal: 3, std: WAITS, level: 2, points: 2, minutes: 2, family: "faster",
      make(r) {
        const [a, a2] = r.pick([[4, 1], [8, 1], [8, 2], [10, 1], [10, 2], [15, 1], [15, 5], [12, 4]]), [f, f2] = r.pick([[30, 60], [60, 120], [50, 100], [60, 90], [40, 80], [120, 240], [100, 200]]), b = r.pick([2, 4, 5]);
        const one = a - a2, two = 1000 / f - 1000 / f2, d = v => r.n(v, 1);
        if (Math.abs(one - two) < .8 || d(one) === d(two)) return this.make(r);
        const first = one > two, say = (o, v) => `offer ${o}, by ${d(v)} ms`, all = [
          [say(1, one), first ? null : "The saving is right, but offer 2 saves more."],
          [say(2, two), first ? "The saving is right, but offer 1 saves more." : null],
          first ? [say(2, 1000 / f2), `This is how long one picture takes now. The saving is the difference to ${d(1000 / f)} ms.`] : [say(1, a / a2), "This is how many times as often the controller is asked. It is no time."],
          first ? [say(1, a / a2 === one ? a : a / a2), a / a2 === one ? "This is the old wait. A short wait is left." : "This is how many times as often the controller is asked. It is no time."] : [say(2, 1000 / f2 === two || d(1000 / f2) === d(two) ? 1000 / f : 1000 / f2), `One picture took ${d(1000 / f)} ms and now takes ${d(1000 / f2)} ms. The saving is the difference.`],
        ];
        if (new Set(all.map(q => q[0])).size < 4) return this.make(r);
        const before = every([a, b, 1000 / f]).most, gain = [before - every([a2, b, 1000 / f]).most, before - every([a, b, 1000 / f2]).most];
        return {
          ask: `A press waits for the report, up to ${b} ms for the interface, and for the game. Offer 1: the controller is asked every ${a2} ms and no longer every ${a} ms. Offer 2: the game draws and looks ${f2} times a second and no longer ${f} times. Which offer shortens the longest wait more, and by how much? The times are rounded to one decimal.`,
          ...choose(r.shuffle(all)),
          why: `Offer 1 saves ${a} − ${a2} = ${d(one)} ms. Offer 2 saves 1,000 ÷ ${f} − 1,000 ÷ ${f2} = ${d(two)} ms.`,
          again: say(gain[0] > gain[1] ? 1 : 2, Math.max(...gain)),
        };
      },
    },
    {
      id: "times-as-fast", goal: 3, std: WAITS, level: 3, points: 3, minutes: 3, family: "faster",
      make(r) {
        const k = r.pick([2, 4, 5]), a = k * r.int(1, 3), b = r.pick([2, 4, 5]), c = r.pick([10, 12, 16, 20, 25]), old = a + b + c, now = a / k + b + c, less = (old - now) / old * 100, word = { 2: "twice", 4: "four times", 5: "five times" }[k], part = { 2: "half", 4: "a quarter", 5: "a fifth" }[k];
        if (Math.abs(less % 1 - .5) < .03) return this.make(r);
        return {
          ask: `A press waits up to ${a} ms for the report, ${b} ms for the interface and ${c} ms for the game. Somebody says: "My new controller is asked ${word} as often, so my press arrives ${word} as fast." Work out the longest wait before and after. What is right about that, and what is wrong?`,
          lines: 4,
          words: `Before, the longest wait is ${a} + ${b} + ${c} = ${old} ms. Now it is ${r.n(a / k)} + ${b} + ${c} = ${r.n(now)} ms. The wait for the report is ${part} as long, so that much is right. The other two waits stay the same, and the whole press takes ${r.n(less, 0)} percent less time, not ${100 - 100 / k}.`,
          score: [[1, `Finds ${old} ms and ${r.n(now)} ms.`], [1, "Says that only the wait for the report gets that much shorter."], [1, "Says that the other two clocks stay as they are, so the whole press gains less."]],
          why: "A faster clock shortens its own wait and nobody else's.",
          again: [[old, clean(every([a, b, c]).most)], [clean(now), clean(every([a / k, b, c]).most)]],
        };
      },
    },
    {
      id: "in-between", goal: 4, std: LAYERS, level: 2, points: 2, minutes: 2,
      make(r) {
        const thing = r.pick(["foot pedal", "steering wheel", "guitar", "old joystick", "set of large buttons", "dance mat"]);
        const one = ["switch", "report", "driver", "interface", "game"], way = [...one.slice(0, 4), "program", ...one.slice(1)], after = way[way.indexOf("program") + 1], before = way[way.indexOf("program") - 1];
        // Each sentence, whether it is true, and a test of it on the way of the press.
        const yes = [
          ["To the real device it is a game, because it asks.", () => before === "interface"],
          ["To the game it is a controller, because reports come from it.", () => after === "report"],
          ["The press passes more layers than without the program.", () => way.length > one.length],
          ["The game doesn't need a new line for it.", () => way.at(-1) === one.at(-1)],
        ], no = [
          ["It stands between the switch and the report.", () => way.indexOf("program") < way.indexOf("report"), "The program reads what the first interface says, so it stands above it."],
          ["It changes the lines of the game.", () => way.at(-1) !== one.at(-1), "The game asks as before and gets its answer as before."],
          ["The press arrives sooner than without the program.", () => way.length < one.length, "The press passes more layers, and some of them look only now and then."],
          ["The game has to ask the program and no longer the interface.", () => way.at(-2) === "program", "The game doesn't know the program. It asks the interface, as before."],
        ];
        const all = r.shuffle([...r.sample(yes, 2), ...r.sample(no, 2)]), good = new Set(yes.map(y => y[0]));
        return {
          ask: `A program stands between a real ${thing} and a game. It reads the ${thing} and hands in reports as a controller of its own. Which two sentences are true?`,
          choices: all.map(q => q[0]), rights: all.map((q, i) => good.has(q[0]) ? i : -1).filter(i => i >= 0), slips: all.map(q => q[2] ?? null), keepOrder: true,
          why: "The press climbs up to the program, starts again as a report, and climbs up to a game that is the same as before.",
          again: all.filter(q => q[1]()).map(q => q[0]),
        };
      },
    },
    {
      id: "gets-lost", goal: 4, std: LAYERS, level: 2, points: 1, minutes: 1,
      make(r) {
        const n = r.int(8, 18), [part, does] = r.pick([["a touchpad", "a finger slides over it"], ["a motion sensor", "the player turns the controller"], ["a small microphone", "the player blows into it"], ["a light sensor", "the room gets dark"], ["a wheel", "a finger turns it"]]);
        return {
          ask: `An interface has answers for ${n} buttons, two sticks and two triggers. A new controller also has ${part}. What does a game hear when ${does}?`,
          ...choose(r.shuffle([
            ["nothing, because the interface has no answer for it", null],
            [`that button ${n + 1} is down`, `The interface answers for ${n} buttons and names no more.`],
            ["the bytes of the report, because the driver sends them on", "The game hears only from the interface."],
            ["that a stick has moved, because sticks come closest", "No layer turns this part into a stick unless somebody writes that rule."],
          ])),
          why: "What a promise doesn't name gets lost on the way.",
          again: ["buttons", "sticks", "triggers"].some(w => part.includes(w.slice(0, -1))) ? "" : "nothing, because the interface has no answer for it",
        };
      },
    },
    {
      id: "had-to-know", goal: 4, std: ["9-12.NSD.2"], level: 1, points: 1, minutes: 1,
      make(r) {
        const at = r.int(0, 2), act = r.pick(["a ball jump", "a car brake", "a door open", "a lamp light up"]);
        const when = ["It is 1977, and a console has nothing between its switches and the game.", "It is 1997, and Windows gives every joystick a list of numbered buttons.", "It is 2006, and Windows answers by the name of a button."][at];
        const all = [["at which address and in which bit the switch stands", "That was so in 1977, when no layer stood in between."], ["a number, and the player has to say which one", "That was so with the numbered buttons of 1997."], ["the name of the button", "Names came to Windows in 2005, with XInput."], ["how many volts are on the wire", "In all three years a bit stood there already, and the game read no volts."]];
        const o = all.map((q, i) => [q[0], i === at ? null : q[1]]);
        return {
          few: "Three steps of history, each with four uses of a button.",
          ask: `${when} One button should make ${act}. What does the game have to know about that button?`,
          ...choose(o),
          why: ["The game reads the port itself, so it has to know the place of every bit.", "Every button has a number and no name. Which number is right differs from one joystick to the next.", "The layers below take care of everything else."][at],
          again: all[/nothing between/.test(when) ? 0 : /numbered/.test(when) ? 1 : 2][0],
        };
      },
    },
    {
      id: "which-way", goal: 4, std: ["CSP AAP-3.B", "AR-IO"], level: 3, points: 3, minutes: 3,
      make(r) {
        const wait = r.int(2, 9), home = r.chance(), n = r.int(4, 12), years = r.int(3, 10);
        const [scene, answer, first] = home
          ? [`A team writes a game. For ${years} years it is to run with every controller that people have at home.`,
            `Ask the interface. In ${years} years many controllers will come out that nobody knows today. Their drivers are new, and the interface still keeps its promise, so the game stays as it is. It costs up to ${wait} ms for each press, and whatever the interface has no name for gets lost.`,
            "Recommends the interface, or gives a good reason for the other way."]
          : [`A team builds one machine for a museum. Its ${n} buttons are part of the machine and will never be exchanged.`,
            `Reading the report itself can be right here. The ${n} buttons stay the same, so no exchange can stop the game, and every press saves up to ${wait} ms. It costs work if a part breaks and the new one sends another report. Then the game has to be rewritten.`,
            "Recommends one way with a reason that fits a machine that stays the same."];
        return {
          ask: `${scene} The game can read the report itself, or ask the interface of the operating system. The interface adds a wait of up to ${wait} ms. Which way do you recommend? Give one reason for it and one thing that it costs.`,
          lines: 4,
          words: answer,
          score: [[1, first], [1, "The reason speaks of an exchange: who has to be rewritten, or that nobody ever will."], [1, home ? `Names a cost, such as the ${wait} ms or what the interface has no name for.` : "Names a cost, such as a new game when a part of the machine is replaced."]],
          why: "A layer pays when something below it will change.",
          again: [[wait, clean(every([wait]).most)], [home ? 0 : 1, home ? rewritten({}).length : rewritten({ report: "7.1" }).length]],
        };
      },
    },
  ],
};
