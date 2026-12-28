# Logs and Diagnostics

*Where the Pi writes down what it does, what the lines mean, what a problem recording holds, and which tests you can run on a Pi.*

The programs of PadForge Embedded write to the journal, the log that systemd keeps for the whole system. PadForge also holds its last 4,000 diagnostic lines in memory. A snapshot, a problem recording and the report of a crash take them from there.

## The journal

| What you want to read | Command |
|---|---|
| PadForge since the Pi started | `sudo journalctl -b -u padforge-embedded` |
| The same while it goes on | `sudo journalctl -f -u padforge-embedded` |
| All units of PadForge Embedded together | `sudo journalctl -b -u 'padforge-embedded*'` |
| Wi-Fi and the setup network | `sudo journalctl -b -u padforge-embedded-setup` |
| Updates | `sudo journalctl -u padforge-embedded-update`. What the installer printed is [in a file of its own](updates-internals.md#when-something-ends-in-the-middle). |
| Bluetooth | `sudo journalctl -b -u bluetooth` |
| The kernel, with USB, Wi-Fi and the supply voltage | `sudo journalctl -b -k` |

`-b` means since the last start of the Pi. `-o cat` leaves out what the journal puts in front of each line. [Services and Rights](services-and-rights.md#the-units) says what each unit runs.

To pass a log on, write it into a file. Read the file first, because it can hold your Pi's name, the public address of your network and the phrases that voice macros heard.

```bash
sudo journalctl -b -u padforge-embedded > padforge.log
```

This writes it on the Pi. To bring it to your own computer, type `scp USER@NAME.local:padforge.log .` there.

With the ready-made card, the journal is kept on the card. It is still there after a restart, and `-b -1` in place of `-b` shows the time before the last one. It takes a tenth of the file system at most, and never more than 4 GB.

Raspberry Pi OS keeps the journal in memory and loses it at each restart. To keep it on the card there too, write these two lines into `/etc/systemd/journald.conf.d/60-keep.conf` and restart the Pi. Make the folder first if it is not there.

```ini
[Journal]
Storage=persistent
```

## The first words of a line

Each line of PadForge begins with the time, to the millisecond. It is in the time zone of the browser that opened the page last, so it can differ by hours from the time that the journal puts in front. The words after it say which part wrote the line:

| First words | What the line is about | More |
|---|---|---|
| `model:` | PadForge's services start and stop, and a page opens, closes or waits long for an answer | [Page Server Internals](page-server-internals.md#what-the-log-shows) |
| `setup:` | Somebody picked a network on the setup page, and the setup helper took it or refused it | [Setup Network Internals](setup-network-internals.md#options-and-logs) |
| `update:` | A downloaded update is installed at this start | [Updates and Recovery Internals](updates-internals.md#an-update-that-waits-for-the-next-start) |
| `device watch:` | The kernel reported a device that came or went | [Input Path](input-path.md#in-the-log) |
| `bluetooth:`, `pair:`, `link:` | The search, a pairing step by step, and a link that PadForge ends | [Bluetooth Internals](bluetooth-internals.md) |
| `box-gadget:`, `gadget-run:`, `usbip-gadget:`, or a number of seconds with three decimals | The USB-C port and the bridge | [USB Bridge Internals](usb-bridge-internals.md#the-log) |
| `cable-room:` | A controller that was left off the cable has room now | [A controller that does not fit](usb-bridge-internals.md#a-controller-that-does-not-fit) |
| `box-input:` | The keyboard and the mouse that type for macros and menus | [PadForge's own keyboard and mouse](usb-bridge-internals.md#padforges-own-keyboard-and-mouse) |
| `screen:`, `display:`, `touch:` | The display at the HDMI port, a PC's picture and sound, and touch panels | [Display Internals](display-internals.md#log-lines) |
| `voice macros:` | The speech model in its folder | [Settings and Files](settings-and-files.md#in-other-folders) |
| `DIAG` | One of PadForge's own diagnostic lines | [Below](#padforges-own-lines) |
| `EXC` | An error inside the program, written once for each type and method, even when PadForge dealt with it | [The Windows Layer](windows-layer.md#a-call-that-nothing-answers) |
| `NATIVE` | A library that PadForge asked for is not there | [The Windows Layer](windows-layer.md#a-call-that-nothing-answers) |
| `DISPATCHER` | An error in work on the thread of PadForge's services | [Below](#when-an-error-ends-the-program) |
| `RESULT` | PadForge's services did not start. The program ends, and systemd starts it again. | |

A line without such a word is a sentence of the page's server. These lines call the Pi a box:

```text
serving http://living-room-pi.local:8088/ with the access code in /var/lib/padforge-embedded/box.json
nobody has used the box for 15 minutes, so it restarts for its Wi-Fi chip
a page asked for a new access code. Sockets of other pages closed: 1
```

A healthy log has lines with `EXC` and `NATIVE missing` too. PadForge asks for some things that only Windows has, and goes on without them.

## What stays out of the log

PadForge and its helpers leave these out:

- The access code. The line with `serving` names the file that holds it.
- The names and passwords of networks. The setup helper writes `joining the chosen network`.
- What a page sends. A slow message stands there with its command and its size.
- PadForge's lines about pairing a Wii controller, because they hold the address of every Bluetooth device nearby.
- The serial numbers and Bluetooth addresses of controllers. `(left out)` stands in their place.
- Lines that would fill the card: each press of a button, and the counts of a microphone, of a controller's sound and of a game's effects.
- What comes too often. PadForge's own lines are counted by kind, and their first two words tell the kind. Each kind has 200 places and gets one back every 10 minutes. `[59 more like it before]` at the end of a line counts the ones that found no place.

PadForge's memory holds the last four kinds all the same. A recording and a snapshot put [stand-ins](#what-is-replaced) in place of the addresses and serial numbers in them, and `crash.log` has them as they are. Other services write their own lines into the same journal. Pass on the log of one unit, not the whole journal.

## PadForge's own lines

PadForge's engine writes a line when something comes, goes or fails. The newest 4,000 stay in memory. SDL's lines are among them, down to its level for debugging, as `SDL [category/priority]` and the text.

On the Pi they go to the journal as well, with `DIAG` in front. They call a virtual controller a slot and count from 0.

| After `DIAG` | What it is about |
|---|---|
| `HEARTBEAT` | [The input loop](#the-heartbeat), every 10 seconds for half an hour, and then every 10 minutes |
| `STALL`, `DEV +`, `DEV -`, `MAPPINGS` | [The input loop and the controllers](input-path.md#in-the-log) |
| `VCTRACE`, `VCGATE`, `FFBANY` | [Virtual controllers](virtual-controllers-internals.md#in-the-log) |
| `KBMHID` | A virtual keyboard or mouse that took no report |
| `HIDWRITE`, `GUIDELED` | [What goes out to your controllers](device-outputs-internals.md#in-the-log) |
| `PERIPHERAL` | Lights and motors of keyboards, mice and other devices |
| `VOICE`, `PERSONA`, `SINK` | Microphones, the sound of a virtual DualSense, and sound on its way to a controller |
| `RLInternet`, `STUN`, `PUNCH`, `RELAY`, `PATH`, `WEBTLS` | [Remote Link and the Web Controller](network-services-internals.md#what-the-journal-shows) |
| `RECORDER` | The problem recorder failed at something |
| `ERROR` | An error that the engine caught, with its place in the code |

Other words name a feature or a maker, such as `TOUCHPAD` or `FLYDIGI`.

!!! note "A recording has these lines to itself"
    PadForge hands its lines to one reader at a time. While a problem recording or **Keep the Last 60 Seconds** runs, or a snapshot is made, the journal gets no line with `DIAG`. Within five seconds of its end the journal has them again, and `DIAG a recording of a problem had these lines until now` marks the place. The lines from the time between are not added to the journal. All other lines go on, and so does the memory with the last 4,000.

If you need every line whatever else happens, have PadForge write them into a file. Type `sudo systemctl edit padforge-embedded`, add these lines and restart PadForge:

```ini
[Service]
Environment=PADFORGE_DIAG=/tmp/padforge-lines.log
```

At 8 MB the file gets `.old` behind its name, in place of an older one, and a new file begins. `/tmp` is memory on the Pi, so the files are gone once the Pi restarts. With this variable PadForge also measures more of its own work, which takes some processor time. And while lines go into a file, the journal gets them back after a recording only when PadForge restarts.

PadForge on a PC has a switch for such a file, **Keep a Diagnostics Log**. The Pi's page has none, and a settings file from a PC does not turn it on.

## How PadForge measures itself

### The heartbeat

Every 10 seconds the input loop makes one line, whatever it is doing. The journal gets all of them for about half an hour, and then one every 10 minutes. If the line is there, the loop runs and the log works. Then a time without other lines means that nothing happened. This is its form, with dots in place of the figures:

```text
DIAG HEARTBEAT poll hz=.. idle=0 cycle=..ms load passes=../s sleeps=../s work=..us longest=..us late=..us latest=..us gc=../../.. pause=..ms line=..us thread=..% alloc=..B Sdl=.. Sweep=.. Read=.. Engage=.. Map=.. Macros=.. Motion=.. Virtual=.. Output=.. quiet=on skipped=../..
```

| Field | Meaning |
|---|---|
| `hz`, `idle`, `cycle` | The measured rate, 1 while the loop rests, and how long this pass took |
| `passes`, `sleeps` | How often the loop ran and how often it slept, in a second |
| `work`, `longest` | The mean time of a pass and the longest one |
| `late`, `latest` | How long after its time a pass began, the mean and the worst |
| `gc`, `pause` | How often .NET cleared memory of generation 0, 1 and 2, and how long all threads stood still for it |
| `line` | How long the heartbeat before this one took to write |
| `thread` | The processor time of the loop, as a share of one core |
| `alloc` | How much new memory a pass takes, in bytes |
| `Sdl` to `Output` | The mean time of each part of a pass, in microseconds. A second number with `B` is the part's new memory. |
| `skipped` | How often a virtual controller kept the result of the pass before, because no input had moved. The second number is how often its mappings allowed that. |

The parts stand in the order in which a pass runs them:

| Part | What the loop does |
|---|---|
| `Sdl` | SDL reads its controllers |
| `Sweep` | Every two seconds it looks for devices that came or went |
| `Read` | It copies the state of each device |
| `Engage` | It works out which gyro, trigger and mirror functions are switched on, and combines the motion of a virtual controller's devices |
| `Map` | Mappings |
| `Macros` | Macros, the On-Screen Keyboard, and the keys that are held back |
| `Motion` | Motion for virtual controllers and for the Motion Server |
| `Virtual` | The virtual controllers get their state |
| `Output` | Steering angles, the player number of a DualShock 3 and a Move, and the rumble for the bass shakers |

While no virtual controller has a connected controller, [the loop rests](input-path.md#the-loop). The line has `hz=0 idle=1` then, and no fields from `load` to `Output`.

When SDL or the sweep takes 25 ms or a whole pass 50 ms, the loop writes a line with `STALL` at once.

### Options for measuring

`CoreCheck --serve`, the program behind the service, has options that the service does not use:

| Option | What it does |
|---|---|
| `--passes` | Every 10 seconds a line with `PASSES` has the time from one pass to the next, as median, 99th and 99.9th percentile and longest. Each gap over 2 ms gets a line with `LATE`. |
| `--trace FILE` | It writes down [the bridge's reports](usb-bridge-internals.md#the-log). |
| `--watch ID` | It shows on the display the linked PC whose ID begins with these characters. With `any` it takes the first one. Every 10 seconds a line with `STREAM` says how the picture runs. |
| `--times FILE` | It writes the way of each picture to the display into a file. |
| `--presses PIPE` | It takes presses for the display's pages from a named pipe, one in each line: `Up`, `Down`, `Left`, `Right`, `Accept`, `Back` or `Both`. |

To use one, copy the line that begins with `ExecStart=` from `systemctl cat padforge-embedded`. Type `sudo systemctl edit padforge-embedded` and write `[Service]`, then an empty `ExecStart=`, then the copied line with the option at its end. Restart PadForge. Take the lines out again afterward, because they stay through an update, and with them the old command line.

## A problem recording

[Problem Recorder](../features/problem-recorder.md) shows how to record, read and save one. This section is about the file.

While it records, PadForge writes `PadForge-recording-YYYYMMDD-HHMMSS.log.partial` in the folder `/tmp/PadForge Recordings`, ten times a second. At the end the text becomes a zip of the same name with one `.log` in it. If the program ends in the middle, the next start finishes the cut text. The folder is in memory, so a restart of the Pi empties it.

| Limit | Value |
|---|---|
| Length | 30 minutes |
| Size of the zip | 20 MB |
| How long a finished one waits for you | 7 days |
| Devices | 256 |
| Errors written out | 40, each cut at 300 characters. The rest are counted. |
| Changes that **Keep the Last 60 Seconds** holds | 1,048,576. When there are more, the oldest go. |

### The order of the file

```text
PadForge problem recording, format 2
Status: finished. ...
Holds: ...
Started ... UTC, ... local time (...)
== Summary ==
== Scrub check ==
== System ==
== Devices ==
== Virtual controllers ==
== Settings ==
== Events ==
== End ==
sha256 ...
```

The system part begins with the versions of PadForge and .NET. A line with `Linux`, the kernel's version, the system's name and the number of processor cores follows soon after. The hash at the end is made from all lines above it, each with a single line feed at its end. In the file itself a line ends with carriage return and line feed.

The summary looks for the first place on the way of an input where something was off. It goes from the device over your mappings and the virtual controller to the rumble that came back, and last to stalls near a mark. It lists 40 findings at most.

### The events

Each line under `== Events ==` has the seconds since the start, a letter, the device (`D1`) or virtual controller (`C1`) it is about, and the content:

```text
0.000000 I D1 full online LeftX=40000 LeftTrigger=65535 DPad=9000 A=1 RightStick=1 Gyro=1.5,0,-2 Battery=80,charging
0.500000 O C1 full type=Xbox360 Buttons=Start+A LeftX=-1200
1.000000 F C1 rumble=30000,30000,0,0
1.200000 F D1 wrote=30000,30000,0,0
3.000000 T - stall sdl=31 sweep=0 pass=52
```

`full` opens a whole state, and what it does not name is at rest. The lines after it hold only what changed. A full one comes again every 5 seconds, so a reader can begin anywhere.

| Letter | What the line holds | Part of the recording |
|---|---|---|
| `I`, `R` | What a device reported, and what PadForge's reader said about it: a failed read, a second reader that saw something else | **Input** |
| `O`, `S` | What a virtual controller was given, and whether it went out | **Output** |
| `X` | What XInput reads. The Pi has no XInput, so it writes none. | **Output** |
| `F` | Rumble, lights and force | **Feedback** |
| `T` | The passes of each second, stalls, and calls to a device that took 20 ms or longer | **Timing** |
| `W`, `E` | How the program and the system are doing, and errors | **Window and Errors** |
| `A` | What other programs asked for | **Activity** |
| `L` | PadForge's own lines. Those from before the start have a time with a minus. | **Diagnostics Lines** |
| `C` | A setting that changed | **Settings and Devices** |
| `M` | The start, a mark and the stop | In every file |

Some words come from Windows. In `W` lines the window is the thread of PadForge's services, and `PC` is the Pi. In `R` lines `Raw Input` is a second look at the device through its hidraw node. How PadForge's window is shown, the size of its text and Windows' own record of a crash have no lines on the Pi.

### What is replaced

[Problem Recorder](../features/problem-recorder.md#what-is-replaced) lists what PadForge takes out. These stand in the file for it:

| Private value | Stand-in |
|---|---|
| The user, the name of the Pi, your Twitch channel | `<user>`, `<pc>`, `<channel>` |
| PadForge's folder, any other folder | `<padforge>`, `<folder>` |
| The serial number of the first device | `<serial of D1>` |
| Addresses of Bluetooth, of your network, of the internet | `<bt 1>`, `<lan-ip 1>`, `<public-ip 1>` |
| Codes, keys and paired PCs | `<access-code 1>`, `<pairing-code 1>`, `<key 1>`, `<peer 1>` |
| Names that you typed | `<device-name 1>`, `<profile 1>`, `<macro 1>`, `<layer 1>`, `<tag 1>`, `<phrase 1>`, `<word 1>` |
| A text that a macro types, what a voice macro heard | `<text of 12 characters>`, `<speech of 9 characters>` |
| A device's path, a host, a sound device, a phone, a program and its arguments | `<i 1>`, `<host 1>`, `<audio 1>`, `<phone 1>`, `<program 1>`, `<args>` |

One value has one stand-in in the whole file. PadForge replaces it in two ways:

1. A field that is known to hold a private value gets the stand-in when it is written.
2. Free text is searched for every value that is known by then, and for anything that has the shape of an address. A value of one character is not searched for. From five characters on it is also found inside a longer word. A line whose search takes longer than half a second is replaced by `<line left out>`.

Before the first line, PadForge sends the Pi's own values through as a test. If one comes out again, nothing is recorded. At the end it searches the whole text a second time. The scrub check at the front says how many values were replaced and what the second search found. The lines with `I`, `O`, `S` and `T` and the rumble hold numbers that the recorder wrote itself. They are not searched, unless one names a device or an error.

## A snapshot

**Save a Snapshot** writes the same file without events of its own. It has the system, the devices, the virtual controllers and the settings as they are now, and the lines from PadForge's memory. It goes through the same replacing and opens in the same window. Its lines reach back as far as the last 4,000 do.

## When an error ends the program

An error that nothing in the program catches ends it. Before that, PadForge adds a report to `crash.log`:

```bash
sudo cat /var/lib/padforge-embedded/crash.log
```

A report has the time of day without a date, the type and message of the error with every error inside it, the places in the code, and the lines from PadForge's memory. PadForge then stops all rumble, and systemd starts it again after 3 seconds.

Nothing is replaced in this file, so read it before you pass it on. Each report is added at the end, and nothing deletes old ones. Delete the file when you are done with it.

- An error in work on the thread of PadForge's services does not end the program. It leaves one line with `DISPATCHER` in the journal and nothing in `crash.log`.
- A fault inside a C library ends the program without a report. The journal has systemd's line about how it ended. PadForge's service turns on no memory dump.

## Where every thread stands

A thread that hangs writes nothing. .NET can still say where each thread of the program is, and the program goes on meanwhile. The two tools for it are in the source, in the folder `tools/stacks`.

1. Copy `stackcollect.py` to the Pi and collect for two seconds:

    ```bash
    pid=$(systemctl show -p MainPID --value padforge-embedded)
    sudo python3 stackcollect.py /tmp/dotnet-diagnostic-$pid-*-socket hang.nettrace 2
    ```

2. Copy `hang.nettrace` to a computer with the .NET 10 SDK, into the folder `tools/stacks/stackread`, and type there:

    ```bash
    dotnet run -c Release -- hang.nettrace
    ```

It prints the first stack that was seen of each thread, with PadForge's methods by name. With `counts` as a last word it prints how many samples each thread has and how many different stacks are in them. A thread with many samples and a single stack has not moved.

## Tests on a Pi

The program's own checks are in the installed program. The first argument picks a set:

```bash
sudo -u _padforge env LD_LIBRARY_PATH=/usr/lib/padforge-embedded /var/lib/padforge-embedded/CoreCheck --updates
```

`--help` is not among them. The program answers this to it, and to every other option that it does not know, and ends with 2:

```text
The box has no --help.
```

Most sets write a line for each check, which begins with `ok` or `FAIL`. A set ends with 0 when all of it holds.

The sets in this table work with controllers, PCs and files that they make up. They write into folders of their own under `/tmp`, and some open a port of the Pi for a moment. PadForge can go on beside them, but they take processor time from it, so run them while nobody plays.

| Set | What it checks |
|---|---|
| `--updates` | Which build counts as newer, and an update that waits |
| `--imports` | Files from other mapping programs |
| `--search` | Search in the title bar |
| `--visits`, `--at-box` | How the page's server treats visitors that mean harm, and the access code by keys on a controller |
| `--display`, `--over`, `--zoom`, `--touch` | The pages of the display, the overlays, the Magnifier, and fingers on a touch panel |
| `--screensetup`, `--screenlink` | The settings of the display, and pairing a PC there |
| `--client`, `--play`, `--playpage` | Remote Play at the display, in a browser, and on its page |
| `--pads`, `--nodes` | Who has the controllers at the moment, and the list of HID devices |
| `--padpage`, `--shims` | Parts of a controller's page, and the stand-ins for Windows' window code |
| `--pictures` | Pictures and texts that the Pi draws itself |
| `--languages /usr/share/padforge-embedded/web` | The language of the pages before the access code |
| `--art /usr/share/padforge-embedded/assets` | The pictures of the controllers |
| `--keys /usr/lib/padforge-embedded/libSDL3.so.0` | What the Pi's own keyboard types, in every layout |
| `--midi` | MIDI messages, byte by byte |

Leave the others alone on a Pi that somebody uses:

- `--cross`, `--kbm`, `--room`, `--pages`, and `--screenlink` with the path of SDL's library start PadForge's services a second time, and so does that path as the first argument. They use settings of their own. Stop PadForge first with `sudo systemctl stop padforge-embedded`.
- `--wifi` checks the setup at the display. It works with a settings file of its own, so your keyboard layout stays as it is.
- `--pair` takes a message bus of its own.
- `--sound`, `--peer-sound`, `--cards`, `--capture`, `--outputs`, `--host-sound`, `--show`, `--hid`, `--screen`, `--serial`, `--apex4`, `--presets` and `--link` need a real sound card, display or device, or a stand-in for one. Some of them play a sound or write to the device. Stop PadForge before `--show`, because [two decoders at once can stop the Pi](video-decoder-internals.md#trying-the-decoders-by-themselves).

`CoreCheck --help` lists all of them. The first lines of each file in `tools/box/corecheck` say what a set does and what it takes. [Build and Publish](build-and-publish.md#the-programs-own-checks) shows how to run them on a computer.

## What has been tried

On two Raspberry Pi 400s the installed program passed `--languages`, `--art`, `--pictures`, `--kbm`, `--keys`, `--midi`, `--presets`, `--cards` and `--link`. On one of the two `--hid`, `--search`, `--play` and `--client` passed as well, and `--sound`, `--peer-sound`, `--capture` and `--apex4` ran with stand-ins for the devices. The other sets have run under Linux on a computer. Recordings and snapshots were made and read on a Raspberry Pi 400, and the stack tools found the place of a hang there. The program was ended there by an error on purpose: `crash.log` had the error, and the controller's motors stopped.

## Related pages

- [Problem Recorder](../features/problem-recorder.md): record a problem and read it on the page.
- [Troubleshooting](../troubleshooting.md): faults by what you see, and where a report goes.
- [Services and Rights](services-and-rights.md): the units behind the commands.
- [Settings and Files](settings-and-files.md): what else lies in PadForge's folder.
- [Build and Publish](build-and-publish.md): the checks on a computer.

*Last updated for PadForge Embedded 7.1.0.*
