// The questions of B09, Not as Root.
//
// `again` is the answer worked out a second time, by another way than the one
// that made the answer. check.mjs compares the two on a thousand forms.

const q = s => `\`${s}\``;

// Services with a user of their own name, and the device that each one reads.
const SERVICES = ["fan", "lamp", "pump", "horn", "gate", "scale", "clock", "meter", "chime", "heater"];

// ── Letters ──────────────────────────────────────────────────────────

const RW = "rw-", R = "r--", W = "-w-", NONE = "---";
const DOES = { [NONE]: "nothing", [R]: "only read", [W]: "only write", [RW]: "read and write" };
const DIGIT = { [RW]: 6, [R]: 4, [W]: 2, [NONE]: 0 };
/** The nine letters as the four digits of MODE, bit by bit. */
const mode = letters => "0" + parseInt([...letters].map(c => c === "-" ? 0 : 1).join(""), 2).toString(8).padStart(3, "0");

/** May somebody read this file? line: letters, owner, group and name, as `stat` shows them. */
function mayRead(line, user, groups) {
  const [letters, owner, group] = line.split(" ");
  return letters[user === owner ? 1 : groups.includes(group) ? 4 : 7] === "r";
}

// Files as they are on the card: one for each of four groups, two for everybody, and four that stay closed.
const OF = { audio: "crw-rw---- root audio /dev/snd/seq", dialout: "crw-rw---- root dialout /dev/ttyACM0", input: "crw-rw---- root input /dev/input/mice", video: "crw-rw---- root video /dev/video0" };
const FOR_ALL = ["-rw-r--r-- root root /etc/passwd", "crw-rw-rw- root root /dev/null"];
const CLOSED = ["crw------- root root /dev/gpiochip0", "crw------- root root /dev/vcio", "-rw-r----- root shadow /etc/shadow", "crw-rw---- root _padforge /dev/uinput"];

// ── Jobs ─────────────────────────────────────────────────────────────

const GROUPS = { audio: "`audio`, for speakers and microphones", dialout: "`dialout`, for serial ports", input: "`input`, for keyboards and mice", video: "`video`, for cameras" };
const NEEDLESS = { audio: "Nothing in its job makes or hears a sound.", dialout: "Nothing in its job goes through a serial port.", input: "Nobody presses a key for it.", video: "Its job needs no camera." };
const JOBS = [
  [["audio", "input"], "A program plays a chime each time somebody presses a key"],
  [["audio", "input"], "A program says each letter aloud when somebody presses its key"],
  [["input", "video"], "A program takes a picture with the camera when somebody presses a key"],
  [["input", "video"], "A program moves a camera while somebody holds down a key"],
  [["dialout", "input"], "A program sends each key press out through a serial port"],
  [["dialout", "input"], "A program moves a robot on a serial port while somebody holds down a key"],
  [["audio", "dialout"], "A program reads a thermometer on a serial port and says the number aloud"],
  [["audio", "dialout"], "A program listens for a clap and switches a lamp on a serial port"],
  [["audio", "video"], "A program records a play with a camera and a microphone"],
  [["audio", "video"], "A program plays a chime when its camera sees somebody"],
  [["dialout", "video"], "A program reads a scale on a serial port and takes a picture of each parcel with a camera"],
  [["dialout", "video"], "A program watches a gate with a camera and opens it through a serial port"],
];

// Programs that read one thing and do one thing with it: the user, what it reads, its group, and what it finds out.
const READS = [
  ["scale", "a scale on a serial port", "dialout", "the weight"],
  ["warm", "a thermometer on a serial port", "dialout", "the temperature"],
  ["meter", "a water meter on a serial port", "dialout", "the number"],
  ["loud", "a microphone", "audio", "how loud it is"],
  ["pedal", "a foot pedal that works like a keyboard", "input", "each step on it"],
  ["gate", "a camera", "video", "how many people it sees"],
  ["rain", "a rain gauge on a serial port", "dialout", "the rain of the day"],
  ["wind", "a wind meter on a serial port", "dialout", "the wind"],
];

export default {
  lesson: "B09",
  title: "Not as Root",
  grades: [11, 13],
  goals: [
    "Look up what a running service may do, and say who decided it.",
    "Read owner, group and mode of a file, and write a rule that gives one device to one service.",
    "Turn a program into a service with a user of its own, and repair it with the help of the journal.",
    "Judge a unit file, and take away the rights that the program doesn't need.",
  ],
  questions: [
    {
      id: "which-user", goal: 1, std: ["3B-CS-01", "S1-CYB-NO-06"], level: 1, points: 1, minutes: 1,
      make(r) {
        const s = r.pick(SERVICES), named = r.chance(.3), second = named ? `User=${s}` : r.pick(["SupplementaryGroups=audio", "SupplementaryGroups=input", "PrivateNetwork=yes", "ProtectSystem=strict"]);
        const code = `ExecStart=/usr/bin/python3 /opt/${s}/${s}.py\n${second}`, choices = r.shuffle(["root", s, "pi", "nobody"]), right = named ? s : "root";
        return {
          ask: "A unit file says only this about the program. Which user does it run as?",
          code,
          choices: choices.map(q), right: choices.indexOf(right),
          slips: choices.map(c => c === right ? null : { root: "The system takes root only when no line names a user.", [s]: "This is the name of its folder. A user counts when a line `User=` names it.", pi: "It makes no difference who logs in. The system starts the program.", nobody: named ? "The second line names a user." : "The system takes root when no line names a user." }[c]),
          why: named ? "The line `User=` names the user." : "No line names a user, so the system takes root.",
          again: q(/^User=(.+)$/m.exec(code)?.[1] ?? "root"),
        };
      },
    },
    {
      id: "what-can-it-read", goal: 1, std: ["SC.912.CS.3.2", "OS-Protection", "§127.676(d)(11)(D)"], level: 2, points: 2, minutes: 2,
      make(r) {
        const mine = r.sample(Object.keys(OF), 2).sort(), others = Object.keys(OF).filter(g => !mine.includes(g)), k = r.int(0, 2), user = r.pick(SERVICES);
        const right = k === 0 ? mine.map(g => OF[g]) : k === 1 ? [OF[r.pick(mine)], r.pick(FOR_ALL)] : [...mine.map(g => OF[g]), r.pick(FOR_ALL)];
        const wrong = r.sample([...others.map(g => OF[g]), ...CLOSED], 4 - right.length), list = r.shuffle([...right, ...wrong]);
        return {
          ask: `A program runs as ${q(user)} in the groups ${q(mine[0])} and ${q(mine[1])}. Which of these can it read? The lines show the letters, the owner, the group and the name. Choose all.`,
          choices: list.map(code => ({ code })), rights: list.flatMap((l, i) => right.includes(l) ? [i] : []),
          slips: list.map(l => { if (right.includes(l)) return null; const g = l.split(" ")[2]; return g === "root" ? "It belongs to root, and the group and all others get no letter." : `The program isn't in the group ${q(g)}, and all others get no letter.`; }),
          why: "It owns none of these files. The middle three letters count where it is in the group, and the last three everywhere else.",
          again: list.filter(l => mayRead(l, user, mine)),
        };
      },
    },
    {
      id: "leave-it", goal: 1, std: ["S1-CYB-NO-06", "SEC-Foundations", "3B-NI-04"], level: 3, points: 3, minutes: 4, family: "words",
      make(r) {
        const thing = r.pick(["door bell", "thermometer", "lamp timer", "fish feeder", "water meter", "scale", "clock", "rain gauge", "light switch", "coffee machine"]), k = r.int(0, 3);
        const [says, but] = [
          ["It works, so leave it as it is.", "It works just as well with fewer rights."],
          ["I wrote it myself, so I trust it.", "The author can have made a mistake that nobody has found."],
          ["It has only twelve lines.", "One wrong line is enough."],
          ["It does only one small thing.", "What a program does and what it may do are two things."],
        ][k];
        return {
          ask: `The unit file of a ${thing} names no user. Somebody says: "${says}" What do you answer? Say what can happen, and name a better way.`,
          words: `It runs as root, so it may do everything. ${but} Whoever finds a mistake in it can read the passwords or swap any program. It should get a user of its own, with only the rights that its job needs.`,
          score: [[1, "Says that it runs as root, or that it may do everything"], [1, "Says what somebody could do who finds a mistake in it"], [1, "Gives it a user of its own, with what its job needs and no more"]],
          lines: 4,
          why: "A mistake in a program can do what the program may do.",
          again: [[["works", "wrote", "lines", "small"].findIndex(w => says.includes(w)), k]],
        };
      },
    },
    {
      id: "letters-to-digits", goal: 2, std: ["Cybersecurity 5.2.D"], level: 1, points: 1, minutes: 1,
      make(r) {
        const [a, b, c] = r.pick([[RW, R, NONE], [RW, R, R], [RW, RW, R], [R, R, NONE], [RW, RW, NONE], [R, NONE, NONE], [RW, NONE, NONE], [RW, W, NONE], [RW, RW, W], [R, RW, NONE], [NONE, RW, NONE], [RW, NONE, R]]), kind = r.pick(["-", "c"]);
        const by = f => "0" + [a, b, c].map(f).join(""), right = by(t => DIGIT[t]);
        const wrong = [
          [by(t => ({ 6: 6, 4: 2, 2: 4, 0: 0 })[DIGIT[t]]), "Reading counts 4 and writing counts 2. Here they have changed places."],
          [by(t => [...t].filter(x => x !== "-").length), "This counts the letters. But an `r` counts 4 and a `w` counts 2."],
          ["0" + [c, b, a].map(t => DIGIT[t]).join(""), "The owner comes first, then the group, then everybody else."],
          ["0" + [b, a, c].map(t => DIGIT[t]).join(""), "The owner comes first, and the group second."],
          [by(t => DIGIT[t] && DIGIT[t] + 1), "An odd digit lets somebody run a file. No `x` stands in these letters."],
          [`0${DIGIT[a]}${DIGIT[b]}${DIGIT[b]}`, "The last digit is the one for everybody else. Here it repeats the group."],
          [`0${DIGIT[a]}${DIGIT[a]}${DIGIT[c]}`, "The middle digit is the one for the group. Here it repeats the owner."],
        ].filter(([v], i, all) => v !== right && all.findIndex(o => o[0] === v) === i);
        // From none to three of the wrong ones are larger, so that the right one can stand anywhere.
        const small = r.shuffle(wrong.filter(w => w[0] < right)), large = r.shuffle(wrong.filter(w => w[0] > right)), n = Math.min(large.length, Math.max(3 - small.length, r.int(0, 3)));
        const some = [[right, null], ...large.slice(0, n), ...small.slice(0, 3 - n)].sort((x, y) => x[0] < y[0] ? -1 : 1);
        return {
          ask: `A file has the letters ${q(kind + a + b + c)}. How does a rule write them after ${q("MODE=")}?`,
          choices: some.map(v => q(v[0])), right: some.findIndex(v => v[1] === null), keepOrder: true,
          slips: some.map(v => v[1]),
          why: "One digit each for the owner, the group and everybody else. Reading counts 4, and writing counts 2.",
          again: q(mode(a + b + c)),
        };
      },
    },
    {
      id: "what-may-it-do", goal: 2, std: ["SC.912.CS.3.2", "Cybersecurity 5.2.D", "OS-Protection"], level: 2, points: 2, minutes: 2, family: "letters",
      make(r) {
        const s = r.pick(SERVICES), group = r.pick(["sound", "light", "garden", "house"]), dev = `/dev/${r.pick(["horn0", "lamp1", "valve2", "motor0"])}`, k = r.int(0, 3);
        // k 0: the owner, who is in the group as well. 1: in the group. 2: neither. 3: root.
        const [a, b, c] = r.pick([[[R, RW, NONE], [NONE, RW, NONE], [R, RW, RW], [NONE, R, R], [RW, R, NONE]], [[RW, R, NONE], [RW, NONE, R], [RW, W, NONE], [RW, RW, R], [RW, R, RW]], [[RW, RW, R], [RW, R, NONE], [R, NONE, RW], [RW, RW, NONE]], [[RW, R, NONE], [R, R, NONE], [NONE, R, NONE], [RW, NONE, NONE]]][k]);
        const owner = k === 0 ? s : k === 3 ? "pi" : "root", who = k === 3 ? "root" : s, right = k === 3 ? "read and write" : DOES[[a, b, c][k]], list = ["nothing", "only read", "only write", "read and write"];
        const parts = [[a, "the owner"], [b, "the group"], [c, "everybody else"]];
        const line = `c${a}${b}${c} ${owner} ${group} ${dev}`;
        return {
          ask: k === 3 ? "The line shows the letters, the owner, the group and the name of a device. What may a program of `root` do with it?"
            : `The user ${q(s)} is ${k === 2 ? "in no group but its own" : `in the group ${q(group)}`}. The line shows the letters, the owner, the group and the name of a device. What may a program of ${q(s)} do with it?`,
          code: line,
          choices: list, right: list.indexOf(right), keepOrder: true,
          slips: list.map(l => { if (l === right) return null; if (k === 3) return "No letters stop root."; const p = parts.find(([t], i) => i !== k && DOES[t] === l); return p ? `The letters ${q(p[0])} count for ${p[1]}.` : "None of the nine letters say so."; }),
          why: [`It owns the file, so the first three letters count. Linux takes the first three that fit, although ${q(s)} is in the group, too.`, "It is in the group, so the middle three letters count.", "It is neither the owner nor in the group, so the last three letters count.", "Root may read and write every file, whatever the letters say."][k],
          again: who === "root" ? list[3] : list[[0, 4, 2, 6].indexOf(parseInt(mode(a + b + c)[1 + (owner === who ? 0 : k === 1 ? 1 : 2)], 8))],
        };
      },
    },
    {
      id: "write-the-rule", goal: 2, std: ["SC.912.CS.3.2", "S2-CYB-TS-06", "Cybersecurity 5.2.D"], level: 2, points: 2, minutes: 2, family: "rule",
      make(r) {
        const [dev, group] = r.pick([["fan0", "cooler"], ["lamp1", "light"], ["horn0", "sound"], ["pump2", "garden"], ["lock0", "door"], ["scale0", "kitchen"], ["meter1", "water"], ["motor3", "blinds"], ["bell0", "porch"], ["valve0", "heating"]]), k = r.int(0, 3);
        const [text, b, c] = [
          [`The group ${q(group)} may do the same, and nobody else may open it.`, RW, NONE],
          [`The group ${q(group)} may only read it, and nobody else may open it.`, R, NONE],
          [`The group ${q(group)} may do the same, and everybody else may only read it.`, RW, R],
          [`The group ${q(group)} and everybody else may only read it.`, R, R],
        ][k];
        return {
          ask: `Root may read and write the device ${q("/dev/" + dev)}. ${text} Fill in the rule.`,
          table: [[q("KERNEL=="), q("GROUP="), q("MODE=")], [null, null, null]],
          blanks: [{ answer: dev, accept: [`"${dev}"`] }, { answer: group, accept: [`"${group}"`] }, { answer: `06${DIGIT[b]}${DIGIT[c]}`, accept: [`6${DIGIT[b]}${DIGIT[c]}`, `"06${DIGIT[b]}${DIGIT[c]}"`] }],
          why: "Behind the 0 comes one digit each for root, the group and everybody else. Reading counts 4, and writing counts 2.",
          score: [[1, "The name and the group are right"], [1, "The mode is right"]],
          again: [dev, group, mode(RW + b + c)],
        };
      },
    },
    {
      id: "which-word", goal: 3, std: ["3B-CS-01", "9-12S.CS.2"], level: 1, points: 1, minutes: 1,
      make(r) {
        const s = q(r.pick(SERVICES)), words = ["cat", "daemon-reload", "enable", "restart"], k = r.int(0, 3);
        const ask = r.pick([
          [`You want to see the lines of the unit file of ${s}.`, `Somebody asks which user the unit file of ${s} names.`],
          [`You changed the unit file of ${s}. The system still knows the old text.`, `The unit file of ${s} has a new line. The system has to read it.`],
          [`From now on, ${s} has to begin together with the computer.`, `The service ${s} has to come on the list for each start of the computer.`],
          [`The service ${s} is running. It has to end and begin anew at once.`, `The system has read the new unit file of ${s}. The old program is still running.`],
        ][k]);
        const does = ["This word shows the unit file and changes nothing.", "This word makes the system read all unit files again.", "This word puts a service on the list for each start.", "This word ends the program of a service and starts it again."];
        return {
          ask: `${ask} Which word follows ${q("sudo systemctl")}?`,
          choices: words.map(q), right: k, keepOrder: true,
          slips: does.map((d, i) => i === k ? null : d),
          why: does[k],
          again: q(/see the lines|asks which/.test(ask) ? "cat" : /old text|has a new line/.test(ask) ? "daemon-reload" : /computer/.test(ask) ? "enable" : "restart"),
        };
      },
    },
    {
      id: "the-journal-says", goal: 3, std: ["S1-CYB-NO-06", "CAC Criterion 3 (2)"], level: 2, points: 2, minutes: 2, family: "journal",
      make(r) {
        const s = r.pick(SERVICES), k = r.int(0, 3), wrong = ["the user", "the rule", "the path", "the section"];
        const code = [
          "Failed to determine user credentials: No such process",
          `Permission denied: /dev/${s}0`,
          `Unable to locate executable '/usr/bin/${r.pick(["pyton3", "phyton3", "pyhton3", "python33"])}':\nNo such file or directory`,
          `Unknown key '${r.pick(["User", "ProtectSystem", "PrivateNetwork"])}' in section [${r.pick(["Unit", "Install"])}], ignoring.`,
        ][k];
        return {
          ask: `This stands in the journal of the new service ${q(s)}. What do you have to put right?`,
          code, lang: "terminal",
          choices: wrong, right: k, keepOrder: true,
          slips: ["Then the journal would speak of user credentials.", "Then it would say `Permission denied` and name the device.", "Then it would say that it can't locate the program.", "Then it would call a key unknown."].map((t, i) => i === k ? null : t),
          why: ["The unit file names a user that this computer doesn't know. Somebody has to make it.", "The device belongs to somebody else. A rule has to give it to the group of the service.", "The name of the program is misspelled in the line `ExecStart=`.", "This key counts only under `[Service]`."][k],
          again: wrong[/credentials/.test(code) ? 0 : /denied/.test(code) ? 1 : /locate/.test(code) ? 2 : 3],
        };
      },
    },
    {
      id: "works-as-root", goal: 3, std: ["CAC Criterion 3 (2)", "§127.676(d)(11)(D)"], level: 3, points: 2, minutes: 2, family: "journal",
      make(r) {
        const s = r.pick(SERVICES), u = q(s);
        // What the system does with each cause: does the program run, and as whom?
        const causes = [
          ["section", ["The line stands under `[Unit]`", "The line stands under `[Install]`"], null],
          ["reload", ["Nobody ran `daemon-reload`", "The system never read the new file"], null],
          ["restart", ["Nobody restarted the service", "The program from before is still running"], null],
          ["user", [`There is no user ${u}`, `Nobody has made the user ${u}`], "Then the program wouldn't start at all."],
          ["rule", ["The device belongs to root alone", "No rule gives it the device"], "Then the program couldn't open its device, and it would fall silent."],
          ["path", ["The path of the program is misspelled", "The line `ExecStart=` has a typing mistake"], "Then the program wouldn't start at all."],
        ].map(([id, texts, slip]) => ({ id, text: r.pick(texts), slip }));
        const list = r.shuffle([...r.sample(causes.slice(0, 3), 2), ...r.sample(causes.slice(3), 2)]);
        const runsAs = { section: "root", reload: "root", restart: "root", user: null, rule: null, path: null };
        return {
          ask: `A team added the line ${q("User=" + s)} to a unit file. The program works as before, and all eight doors are still open. What can be the reason? Choose all.`,
          choices: list.map(c => c.text), rights: list.flatMap((c, i) => c.slip ? [] : [i]),
          slips: list.map(c => c.slip),
          why: "A program with eight open doors runs as root. So the system never got to use the new line.",
          again: list.filter(c => runsAs[c.id] === "root").map(c => c.text),
        };
      },
    },
    {
      id: "needed-groups", goal: 4, std: ["SEC-Foundations", "HS-SYS-HW-29"], level: 2, points: 2, minutes: 2, family: "needs",
      make(r) {
        const [need, job] = r.pick(JOBS), list = r.shuffle(Object.keys(GROUPS));
        const seen = { audio: /chime|aloud|clap|microphone/, dialout: /serial/, input: /key/, video: /camera/ };
        return {
          ask: `${job}. Which groups does its service need? Choose all.`,
          choices: list.map(g => GROUPS[g]), rights: list.flatMap((g, i) => need.includes(g) ? [i] : []),
          slips: list.map(g => need.includes(g) ? null : NEEDLESS[g]),
          why: "Each group opens one kind of device. A group that the job doesn't need is one more open door.",
          few: "Two programs for each of the six pairs of groups.",
          again: list.filter(g => seen[g].test(job)).map(g => GROUPS[g]),
        };
      },
    },
    {
      id: "what-is-left", goal: 4, std: ["SEC-Foundations", "OS-Protection"], level: 2, points: 2, minutes: 2, family: "needs",
      make(r) {
        const k = r.int(0, 2), P = "ProtectSystem=strict", N = "PrivateNetwork=yes", lines = [[P], [N], [P, N]][k], s = q(r.pick(SERVICES));
        const can = r.shuffle([
          ["device", r.pick(["Open its device", "Read its device"])],
          ["journal", r.pick(["Write a line into the journal", "Print a line that the journal keeps"])],
          ["files", r.pick(["Leave a file in `/tmp`", "Write a text into `/tmp`"])],
          ["network", r.pick(["Fetch a web page", "Send a line to another computer"])],
        ]);
        const closes = { files: k !== 1, network: k !== 0 };
        return {
          ask: `The service ${s} may open one device, write into ${q("/tmp")} and use the network. Its unit file gets the ${lines.length > 1 ? "lines" : "line"} ${lines.map(q).join(" and ")}. What can it still do? Choose all.`,
          choices: can.map(c => c[1]), rights: can.flatMap(([id], i) => closes[id] ? [] : [i]),
          slips: can.map(([id]) => closes[id] ? { files: `${q(P)} makes all files on the card read-only for it, and ${q("/tmp")} too.`, network: `${q(N)} gives it a network with nobody in it.` }[id] : null),
          why: ["This line closes the files. The device, the network and the journal stay.", "This line closes the network. The device, the files and the journal stay.", "The first line closes the files, and the second one closes the network. The device and the journal stay."][k],
          again: can.map(c => c[1]).filter(t => !(lines.includes(P) && /tmp/.test(t)) && !(lines.includes(N) && /web|another/.test(t))),
        };
      },
    },
    {
      id: "wrong-for-the-job", goal: 4, std: ["CAC Criterion 3 (2)", "S2-CYB-TS-06"], level: 3, points: 2, minutes: 2, family: "judge",
      make(r) {
        const [user, what, group, finds] = r.pick(READS), k = r.int(0, 3), extra = r.pick(Object.keys(GROUPS).filter(g => g !== group));
        // k 0: root. 1: a group too many. 2: it sends, and its network is closed. 3: it keeps a file, and files are read-only.
        const does = k === 2 ? `sends ${finds} to another computer` : k === 3 ? `adds ${finds} to the file ${q(`/srv/${user}.txt`)}` : `writes ${finds} into the journal`;
        const lines = [k === 0 ? "User=root" : `User=${user}`, `SupplementaryGroups=${k === 1 ? [group, extra].sort().join(" ") : group}`, "ProtectSystem=strict", "PrivateNetwork=yes"], right = [0, 1, 3, 2][k];
        const fits = l => /^User=/.test(l) ? l !== "User=root" : /^Supp/.test(l) ? l.split("=")[1] === group : /^Protect/.test(l) ? !does.startsWith("adds") : !does.startsWith("sends");
        return {
          ask: `A program reads ${what} and ${does}. One line of its unit file is wrong for this job. Which one?`,
          choices: lines.map(code => ({ code })), right,
          slips: lines.map((l, i) => i === right ? null : i === 0 ? "A user of its own is right. Root would open every door." : i === 1 ? "The program needs this group for what it reads." : i === 2 ? "It writes no file, so it loses nothing by this line." : "It sends nothing, so it loses nothing by this line."),
          why: ["As root, the program may do everything. Its job needs one device.", `Its job has nothing to do with the group ${q(extra)}.`, "With this line, the program has a network with nobody in it. Nothing gets out.", "With this line, all files on the card are read-only for the program."][k],
          again: lines.find(l => !fits(l)),
        };
      },
    },
    {
      id: "without-root", goal: 4, std: ["SEC-Foundations", "CAC Criterion 3 (2)", "§127.676(d)(11)(D)"], level: 3, points: 3, minutes: 4, family: "words",
      make(r) {
        const [thing, dev] = r.pick([["thermometer", "ttyACM0"], ["fan", "fan0"], ["lamp", "lamp0"], ["scale", "ttyUSB0"], ["garden pump", "pump0"], ["door lock", "lock0"], ["robot arm", "ttyACM1"], ["horn", "horn0"], ["water meter", "ttyUSB1"], ["window blind", "motor0"]]), k = r.int(0, 3);
        const because = ["so that it can open", "because only root can open", "because its author got no other way to open", "since it needs"][k];
        return {
          ask: `A unit file from the web says ${q("User=root")} for a ${thing}, ${because} ${q("/dev/" + dev)}. Name two steps that give it the device without root. What gets better?`,
          words: "The program gets a user of its own, and the line `User=` names it. A rule gives the device to the group of this user. When somebody finds a mistake in the program, one door is open, and the others stay closed.",
          score: [[1, "Names a user of its own in the unit file"], [1, "Gives the device to a group of this user, with a rule or with `SupplementaryGroups=`"], [1, "Says that a mistake in the program then opens fewer doors"]],
          lines: 4,
          why: "Root is one way to open a device, and it opens everything else as well.",
          again: [[["so that", "only root", "author", "since"].findIndex(w => because.includes(w)), k]],
        };
      },
    },
  ],
};
