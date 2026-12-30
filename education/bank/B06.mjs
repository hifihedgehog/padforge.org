// The questions of B06, Name, Address, Port.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.

// Short code stands between backticks.
const q = s => `\`${s}\``;

// A made-up Raspberry Pi: its name and its address.
const NAMES = ["hello1", "hello2", "lab3", "lab7", "desk4", "cart2", "bench5", "panel", "corner", "window"];
const machine = r => ({ host: `${r.pick(NAMES)}.local`, ip: `10.42.0.${r.int(11, 240)}` });

// What curl prints when nobody opens, as Windows 11 says it. Two lines, so that it fits on a phone.
const failed = (n, at, ms) => `curl: (${n}) Failed to connect to ${at}\nafter ${ms} ms: Could not connect to server`;
const refusedMs = r => r.int(2031, 2079), silentMs = r => r.int(21031, 21079);

// The five steps, and what each question says when one of them is broken.
const STEPS = { name: "The name", machine: "The machine", guard: "The guard", program: "The program", code: "The code" };
function says(ask, broken) {
  const lost = broken === "name" || broken === "machine";
  if (ask === "ping name") return lost ? "No such name" : "A reply";
  if (ask === "ping address") return broken === "machine" ? "No reply" : "A reply";
  if (lost) return "(6) No such name";
  if (ask === "port 80") return "302";
  return { guard: "(28) after 21 seconds", program: "(7) after 2 seconds", code: "401" }[broken];
}
const ASKS = { "ping name": "Ping the name", "ping address": "Ping the address", "port 80": "Ask port `80` by name", "port 8088": "Ask port `8088` by name" };
// The steps that fit all answers seen.
const left = (asks, broken) => Object.keys(STEPS).filter(s => asks.every(a => says(a, s) === says(a, broken)));

export default {
  lesson: "B06",
  title: "Name, Address, Port",
  grades: [9, 12],
  goals: [
    "Say what a name, an address and a port each do on the way to a page.",
    "Run one test for each step and read what the PC answers.",
    "Write a chart that leads somebody else to the step that broke.",
    "Work out how long a code holds out against somebody who guesses.",
  ],
  questions: [
    {
      id: "what-it-finds", goal: 1, std: ["CSP CSN-1.A", "SC.912.CO.2.16"], level: 1, points: 1, minutes: 1, family: "way",
      make(r) {
        const m = machine(r), k = r.int(0, 2), host = k === 1 ? m.ip : m.host, port = r.pick([8088, 8080, 9000, 5000]);
        const finds = ["The address of a machine", "One machine in the network", "One program on the machine", "The person who made the page"];
        const url = `http://${host}:${port}`, part = [m.host, m.ip, String(port)][k];
        return {
          ask: `Somebody types ${q(url)}. What does the part ${q(part)} find?`,
          choices: finds, right: k,
          slips: [k === 1 ? "The address is there already." : "That is what a name finds.", k === 0 ? "The name only leads to an address. The address leads to the machine." : "That is what an address finds.", "That is what a port finds.", "Nothing in this line says who made the page."].map((s, i) => i === k ? null : s),
          why: ["The PC asks who has this name, and the machine answers with its address.", "An address belongs to one machine.", "Each program on a machine listens at a port of its own."][k],
          again: finds[new URL(url).port === part ? 2 : /^[\d.]+$/.test(part) ? 1 : 0],
        };
      },
    },
    {
      id: "which-door", goal: 1, std: ["CSP CSN-1.A"], level: 2, points: 1, minutes: 1,
      make(r) {
        const m = machine(r), secure = r.chance(), typed = r.chance(.35) ? r.pick([8080, 8088, 9000, 5000]) : null, host = r.chance() ? m.host : m.ip;
        const url = `${secure ? "https" : "http"}://${host}${typed ? ":" + typed : ""}`, port = typed || (secure ? 443 : 80);
        return {
          ask: `Somebody types ${q(url)}. Which port does the PC ask first?`,
          text: String(port),
          slips: [...(typed ? [[secure ? "443" : "80", "That port counts only when nobody types another one."]] : [[secure ? "80" : "443", secure ? "`http` means `80`. This line begins with `https`." : "`https` means `443`. This line begins with `http`."], ...(secure ? [] : [["8088", "The PC gets there later, when port `80` sends it on."]])])],
          why: typed ? "The port stands behind the colon." : `Nobody typed a port, and ${q(secure ? "https" : "http")} means ${q(port)}.`,
          again: new URL(url).port || { "http:": "80", "https:": "443" }[new URL(url).protocol],
        };
      },
    },
    {
      id: "who-answers", goal: 1, std: ["HS-SYS-NT-34", "SC.912.CO.2.16"], level: 2, points: 2, minutes: 2,
      make(r) {
        const names = r.sample(["hello1", "hello2", "printer", "camera", "desk4"], 3), last = r.sample([12, 23, 34, 47, 58, 61, 76, 89], 4), sets = r.shuffle([[80], [22, 80], [22, 80, 8088]]);
        const rows = names.map((n, i) => ({ n, ip: `10.42.0.${last[i]}`, ports: sets[i] })), k = r.int(0, 2), row = r.pick(rows.filter(x => k !== 1 || x.ports.length < 3));
        const port = k === 1 ? r.pick([22, 8088, 9000].filter(p => !row.ports.includes(p))) : k === 0 ? r.pick(row.ports.filter(p => p !== 22)) : r.pick([80, 8088]), ip = k === 2 ? `10.42.0.${last[3]}` : row.ip;
        const there = rows.find(x => x.ip === ip);
        return {
          ask: `These three machines are in a network. A PC asks for ${q(`http://${ip}:${port}`)}. What happens?`,
          given: [["Machine", "Address", "Ports with a program"], ...rows.map(x => [x.n, q(x.ip), x.ports.map(q).join(", ")])],
          choices: ["A program answers", "The machine is there and says no", "Nobody answers, and the PC waits", "The PC asks everybody who has this name"], right: k, keepOrder: true,
          slips: [k === 1 ? `Nobody listens at port ${q(port)} on this machine.` : "No machine has this address.", k === 0 ? `A program listens at port ${q(port)} there.` : "Nobody is there who could say no.", k === 0 ? `The machine has this address, and a program listens at port ${q(port)}.` : "The machine is there, so its no comes quickly.", "An address was typed. The PC doesn't need a name."].map((s, i) => i === k ? null : s),
          why: [`The machine ${row.n} has this address, and a program listens at port ${q(port)}.`, `The machine ${row.n} has this address, but nobody listens at port ${q(port)}.`, "None of the three machines has this address."][k],
          again: ["A program answers", "The machine is there and says no", "Nobody answers, and the PC waits"][!there ? 2 : there.ports.some(p => p === port) ? 0 : 1],
        };
      },
    },
    {
      id: "in-order", goal: 1, std: ["1.5.c", "HS-SYS-NT-34"], level: 2, points: 3, minutes: 3, family: "way",
      make(r) {
        const m = machine(r), way = ["The PC asks who has this name", "The Raspberry Pi answers with its address", "The PC asks the port that `http` stands for", "That port sends the PC on to PadForge's port", "The PC asks PadForge for the page", "PadForge asks for the access code"];
        let order; do order = r.shuffle([0, 1, 2, 3, 4, 5]); while (order.filter((v, i) => v === i).length > 1);
        return {
          ask: `Somebody types ${q(`http://${m.host}`)}. Then six messages cross the network. Number them from 1 to 6.`,
          table: [["Message", "Number"], ...order.map(i => [way[i], null])],
          blanks: order.map(i => ({ answer: i + 1 })),
          why: "The name comes first, because the PC needs an address. `http` means port `80`, and that one sends the PC on to PadForge at `8088`.",
          score: [[1, "The two messages about the name come first"], [1, "The two with the port of `http` follow"], [1, "The two with PadForge come last"]],
          again: order.map(i => way.indexOf(way[i]) + 1),
        };
      },
    },
    {
      id: "tell-the-way", goal: 1, std: ["1.5.c", "CSP CSN-1.A"], level: 2, points: 3, minutes: 4, family: "way",
      make(r) {
        const m = machine(r), port = r.pick([8088, 8080, 9000, 5000]);
        return {
          ask: `A PC and a Raspberry Pi are in one network. Somebody types ${q(`http://${m.host}:${port}`)}. Say in three steps how the PC gets to the right program. Use the words name, address and port.`,
          words: `The PC asks everybody in the network for the name ${m.host}, and the machine that has it answers with its address. The address leads to this one machine. The port ${q(port)} leads to one of the programs that run there.`,
          score: [[1, "Says that the name leads to an address"], [1, "Says that the address leads to one machine"], [1, "Says that the port leads to one program on it"]],
          why: "Each step finds what the next one needs.",
          again: [[new URL(`http://${m.host}:${port}`).hostname, m.host], [+new URL(`http://${m.host}:${port}`).port, port]],
        };
      },
    },
    {
      id: "three-digits", goal: 2, std: ["Networking 2.1.A", "S1-CYB-NO-05"], level: 1, points: 1, minutes: 1,
      make(r) {
        const m = machine(r), k = r.int(0, 3), [code, word] = [["200", "OK"], ["302", "Found"], ["401", "Unauthorized"], ["429", "Too Many Requests"]][k], at = `http://${r.chance() ? m.host : m.ip}${code === "302" ? "" : ":8088"}`;
        const means = ["Here is the page", "The page is at another place", "Give the code first", "Too many tries, so wait"];
        return {
          ask: "A PC asked a machine and got this answer. What does it mean?",
          code: `> curl.exe -I ${at}\nHTTP/1.1 ${code} ${word}`, lang: "terminal", mark: [2],
          choices: means, right: k, keepOrder: true,
          slips: means.map((_, i) => i === k ? null : `That is what ${["200", "302", "401", "429"][i]} means.`),
          why: "The three digits come from the program. So the machine and the port worked.",
          again: { 2: means[0], 3: means[1], 41: means[2], 49: means[3] }[code[0] === "4" ? "4" + code[2] : code[0]],
        };
      },
    },
    {
      id: "two-or-21", goal: 2, std: ["3B-NI-03", "S1-CYB-NO-05"], level: 2, points: 2, minutes: 2,
      make(r) {
        const m = machine(r), k = r.int(0, 2), port = r.pick([8088, 9000, 8080, 5000]), at = k === 2 ? m.host : r.chance() ? m.host : m.ip, ms = k ? silentMs(r) : refusedMs(r);
        const out = k === 2 ? `curl: (6) Could not resolve host: ${m.host}` : failed(k ? 28 : 7, `${at}:${port}`, ms);
        const what = ["The machine is on, and nobody listens at this port", "Nobody answers, so the machine may be off", "Nobody in the network answers to this name", "The program is there and wants a code first"];
        return {
          ask: "What does this answer tell you?",
          code: `> curl.exe -I http://${at}:${port}\n${out}`, lang: "terminal",
          choices: what, right: k,
          slips: what.map((_, i) => i === k ? null : ["A no from the machine comes after 2 seconds, with a 7 in brackets.", "Silence takes 21 seconds and ends with a 28 in brackets.", "With an unknown name, the PC says that it could not resolve the host.", "Then the answer would be 401."][i]),
          why: ["Only somebody who is there can say no, and it takes 2 seconds.", "The PC asked five times and heard nothing for 21 seconds. A firewall can cause that as well.", "Without an address the PC can't ask any machine."][k],
          again: /resolve/.test(out) ? what[2] : +/after (\d+) ms/.exec(out)[1] > 10000 ? what[1] : what[0],
        };
      },
    },
    {
      id: "what-is-proven", goal: 2, std: ["§127.681(d)(4)(H)", "S1-CYB-NO-05"], level: 2, points: 2, minutes: 2,
      make(r) {
        const m = machine(r), k = r.int(0, 5);
        const [line, out, rights] = [
          [`ping -4 -n 1 ${m.host}`, `Reply from ${m.ip}: bytes=32 time=2ms TTL=64`, [0, 1]],
          [`ping -n 1 ${m.ip}`, `Reply from ${m.ip}: bytes=32 time=2ms TTL=64`, [1]],
          [`curl.exe -I http://${m.host}:8088`, "HTTP/1.1 401 Unauthorized", [0, 1, 2]],
          [`curl.exe -I http://${m.ip}:8088`, "HTTP/1.1 401 Unauthorized", [1, 2]],
          [`curl.exe -I http://${m.host}:8088`, failed(7, `${m.host}:8088`, refusedMs(r)), [0, 1]],
          [`curl.exe -I http://${m.ip}:8088`, failed(7, `${m.ip}:8088`, refusedMs(r)), [1]],
        ][k];
        const list = ["The name leads to an address", "The machine is on", "A program listens at port `8088`", "The access code is right"], byName = line.includes(".local");
        // An answer that proves one thing alone asks for what it leaves open.
        if (rights.length === 1) return {
          ask: "What does this answer leave open? Choose all.",
          code: `> ${line}\n${out}`, lang: "terminal",
          choices: list, rights: /^ping/.test(line) ? [0, 2, 3] : [0, 3], keepOrder: true,
          slips: list.map((_, i) => i === 1 ? "The machine answered, so it is on." : i === 2 && !/^ping/.test(line) ? "The number 7 in brackets says that nobody listens at this port." : null),
          why: "The question went to an address, so it says nothing about the name. Nobody gave a code either.",
          again: list.filter((_, i) => [!byName, !/Reply|401|\(7\)/.test(out), !/HTTP|\(7\)/.test(out), true][i]),
        };
        return {
          ask: "What does this answer prove? Choose all.",
          code: `> ${line}\n${out}`, lang: "terminal",
          choices: list, rights, keepOrder: true,
          slips: list.map((_, i) => rights.includes(i) ? null : ["The question went to an address, so nobody looked for a name.", "", /^ping/.test(line) ? "A ping asks the machine and no program." : "The number 7 in brackets says that nobody listens at this port.", "Nobody gave a code yet."][i]),
          why: "An answer proves every step that it needed, and no other one.",
          again: list.filter((_, i) => [byName, /Reply|401|\(7\)/.test(out), /HTTP/.test(out), false][i]),
        };
      },
    },
    {
      id: "which-step", goal: 2, std: ["Networking 2.1.A", "S1-CYB-NO-05", "§127.681(d)(4)(H)"], level: 3, points: 2, minutes: 2, family: "fault",
      make(r) {
        const broken = r.pick(Object.keys(STEPS)), order = Object.keys(ASKS);
        let asks; do asks = r.sample(order, r.int(2, 3)).sort((a, b) => order.indexOf(a) - order.indexOf(b)); while (left(asks, broken).length > 1);
        const wrong = r.sample(Object.keys(STEPS).filter(s => s !== broken), 3), choices = r.shuffle([broken, ...wrong]), host = machine(r);
        return {
          ask: `The page of PadForge on ${q(host.host)} fails to open. Somebody asked these questions. Which step stops it?`,
          given: [["Question", "Answer"], ...asks.map(a => [ASKS[a], says(a, broken)])],
          choices: choices.map(s => STEPS[s]), right: choices.indexOf(broken),
          slips: choices.map(s => { if (s === broken) return null; const a = asks.find(x => says(x, s) !== says(x, broken)); return `Then "${ASKS[a]}" would say: ${says(a, s)}.`; }),
          why: { name: "The machine replies at its address, and nobody answers to the name.", machine: "Nobody replies at the address either, so the machine is off or out of the network.", guard: "The machine is there, and port `8088` keeps silent. Something throws the questions away.", program: "The machine says no at port `8088`. It is on, and PadForge isn't running.", code: "PadForge answered. All it wants is its code." }[broken],
          again: STEPS[left(asks, broken)[0]],
        };
      },
    },
    {
      id: "next-question", goal: 3, std: ["3A-CS-03", "9-12.CS.3", "9-12.NSD.3"], level: 3, points: 2, minutes: 2, family: "chart",
      make(r) {
        const m = machine(r), k = r.int(0, 2), first = ["port 8088", "port 80", "port 80"][k], pair = [["name", "machine"], ["guard", "program"], ["program", "code"]][k];
        const seen = says(first, pair[0]), split = Object.keys(ASKS).filter(a => a !== first && says(a, pair[0]) !== says(a, pair[1]));
        const others = Object.keys(ASKS).filter(a => !split.includes(a)), choices = [split[0], ...others], text = a => ASKS[a];
        return {
          ask: `A chart begins with "${ASKS[first]}". For ${q(m.host)} the answer is ${q(seen)}. The fault can still be the ${pair[0]} or the ${pair[1]}. Which question tells the two apart?`,
          choices: choices.map(text), right: 0,
          slips: choices.map((a, i) => !i ? null : a === first ? "That was the first question. The answer would be the same." : `The answer would be "${says(a, pair[0])}" both times.`),
          why: `With a broken ${pair[0]} the answer to it is "${says(split[0], pair[0])}". With a broken ${pair[1]} it is "${says(split[0], pair[1])}".`,
          few: "Three pairs of steps, each on ten machines.",
          again: text(["ping address", "port 8088", "port 8088"][k]),
        };
      },
    },
    {
      id: "write-the-chart", goal: 3, std: ["3A-CS-03", "9-12.CS.3", "9-12.NSD.3", "§127.681(d)(4)(H)"], level: 3, points: 3, minutes: 4, family: "chart",
      make(r) {
        const m = machine(r), k = r.int(0, 2);
        const [first, a, b, words, score] = [
          [`Ping the address ${q(m.ip)}`, "a reply", "no reply", "No reply: the machine is off or out of the network. Switch it on, or look at its cable or Wi-Fi. A reply: the machine is fine. Next, ask port `8088` by its name.",
            [[1, "Says that no reply points to the machine"], [1, "Says that a reply clears the machine"], [1, "Names a next question that divides what is left, such as port `8088` by its name"]]],
          [`Ping the name ${q(m.host)}`, "a reply", "no such name", "No such name: it is the name or the machine. Ping the address next. A reply there means that only the name broke. A reply to the first ping: name and machine are fine. Next, ask port `8088`.",
            [[1, "Says that \"no such name\" leaves the name or the machine"], [1, "Names a question that tells these two apart, such as a ping to the address"], [1, "Says that a reply clears both, and goes on to port `8088`"]]],
          [`Ask ${q(`http://${m.host}:8088`)}`, "a no after 2 seconds", "silence for 21 seconds", "A no after 2 seconds: the machine is on, and PadForge isn't running. Start it. Silence for 21 seconds: the machine is off, or a guard throws the questions away. Ping the address next. With a reply it is the guard.",
            [[1, "Says that the quick no points to the program"], [1, "Says that silence leaves the machine or the guard"], [1, "Names a question that tells these two apart, such as a ping to the address"]]],
        ][k];
        return {
          ask: `PadForge's page fails to open. A chart for a friend begins like this: ${first}. Write what the chart says for the answers "${a}" and "${b}". Name the step that broke, or the next question.`,
          words, score, why: "In a good chart, every answer leads to the fault or to the next question.",
          again: [[["Ping the address", "Ping the name", "Ask"].findIndex(s => first.startsWith(s)), k]],
        };
      },
    },
    {
      id: "how-many-codes", goal: 4, std: ["N-Q.A.1"], level: 1, points: 1, minutes: 1, family: "codes",
      make(r) {
        const plain = r.chance(), n = plain ? r.int(3, 7) : r.int(3, 6), k = plain ? 10 : r.pick([3, 4, 5, 6, 7, 8, 9, 11, 12, 13, 14, 15]), all = k ** n;
        return {
          ask: plain ? `A page wants a code of ${n} digits, each from 0 to 9. How many different codes are there?` : `A lock wants ${n} signs in a row, and each one is one of ${k} symbols. How many different codes are there?`,
          number: all,
          slips: [[n * k, "The choices for each place are multiplied and not added."], ...(plain ? [[9 ** n, "From 0 to 9 there are ten digits."]] : n ** k !== all ? [[n ** k, "Each place has its choices. The number of places is the exponent."]] : [])],
          why: `Each of the ${n} places has ${k} choices, and they multiply.`,
          work: [`$${k}^${n} = ${r.n(all)}$`],
          again: Array.from({ length: n }).reduce(a => a * k, 1),
        };
      },
    },
    {
      id: "how-long", goal: 4, std: ["N-Q.A.1"], level: 2, points: 2, minutes: 2, family: "codes",
      make(r) {
        const n = r.int(4, 6), rate = r.pick([5, 6, 8, 10, 12, 15, 16, 20, 24, 25, 30, 32, 40, 48, 50]), min = 10 ** n / rate, unit = n < 5 ? "hours" : "days", per = n < 5 ? 60 : 1440, v = min / per;
        if (v < 1) return this.make(r);
        const said = Math.round(v * 10) / 10;
        return {
          ask: `A page takes ${rate} wrong tries a minute. Its code has ${n} digits. How many ${unit} does it take to try all of them? Round to one decimal.`,
          number: said, within: .1, unit,
          slips: [[Math.round(min * 10) / 10, "These are minutes."], ...(unit === "days" ? [[Math.round(min / 60 * 10) / 10, "These are hours."]] : [])],
          why: `Divide the number of codes by the tries a minute. Then turn minutes into ${unit}.`,
          work: [`$${r.n(10 ** n)} \\div ${rate} = ${r.n(min)}$ minutes`, unit === "hours" ? `$${r.n(min)} \\div 60 = ${r.n(said, 1)}$ hours` : `$${r.n(min)} \\div 60 \\div 24 = ${r.n(said, 1)}$ days`],
          score: [[1, "Finds the minutes"], [1, `Turns them into ${unit}`]],
          again: Math.round(10 ** n * (60 / rate) / (unit === "hours" ? 3600 : 86400) * 10) / 10,
        };
      },
    },
    {
      id: "digit-or-limit", goal: 4, std: ["N-Q.A.1"], level: 3, points: 2, minutes: 2,
      make(r) {
        const n = r.int(4, 8), cut = r.pick([2, 3, 4, 5, 20, 30]), rate = cut * r.int(1, 6) * (cut < 10 ? 10 : 2), less = rate / cut, digit = cut < 10;
        const A = `A code of ${n + 1} digits, because it takes 10 times as long`, B = `${less} tries a minute, because it takes ${cut} times as long`;
        return {
          ask: `A page has a code of ${n} digits and takes ${rate} wrong tries a minute. Somebody wants to make guessing slower. Which change does more?`,
          choices: [A, B, `A code of ${n + 1} digits, because it takes twice as long`, "Neither, because the time stays the same"], right: digit ? 0 : 1,
          slips: [digit ? null : `This is true, but ${less} tries a minute make it ${cut} times as long.`, digit ? `This is true, but one more digit makes it 10 times as long.` : null, "One more digit gives 10 times as many codes.", "Both changes make it take longer."],
          why: `One more digit gives 10 times as many codes. With ${less} tries in place of ${rate}, each code waits ${cut} times as long.`,
          again: 10 ** (n + 1) / rate > 10 ** n / less ? A : B,
        };
      },
    },
  ],
};
