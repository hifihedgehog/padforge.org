# Problem Recorder

*Record a problem while it happens, read what the recording holds, and save it as one file for a report.*

A problem recording is a zip with what PadForge saw while the problem happened: your settings and devices, every input, what went to your computer, rumble and lights, and PadForge's own errors. A summary at the front names the first place to look.

PadForge replaces your private values before it writes anything, and it sends the recording to nobody. You read it, save it and decide where it goes.

![The card Diagnostics in Settings. The row Record a Problem has the button Start Recording, the row Save a Snapshot stands under it, and More is closed](../images/problem-recorder-card.webp)

---

## Record a problem

Open **Settings** and go to **Data & Privacy**. On the card **Diagnostics**:

1. Press **Start Recording** beside **Record a Problem**.
2. Make the problem happen. The button counts the time and the size, as in **Stop Recording (1:42, 3.4 MB)**.
3. Press the button again. PadForge writes the summary, and the recording opens for you to read.

The Pi records, not your browser. You can close the page while you play, and stop the recording later from any browser.

A recording ends by itself after 30 minutes, or when its zip reaches 20 MB. It follows up to 256 devices.

Every key and button pressed on a device at the Pi while it records is in the file, keyboards and mice included. So is every key pressed on a PC that is connected through [Remote Link](../guides/remote-link.md), which shares its keyboard with the Pi. Type no password on any of these meanwhile. The keyboard of any other computer is not in the file, because the Pi never sees it.

Before it starts, PadForge checks that the Pi's own names, serial numbers and addresses would stay out of the file. If one would get in, nothing is recorded, and the row says *Recording did not start. A check found a private value of this device that would not be kept out of the file.*

### Without the page

The macro step [Problem Recording](../guides/macros.md#problem-recording) lets a button do it while you play. It has three choices:

- **Start or Stop Recording** does what the button on the page does.
- **Mark the Recording** notes the moment. The summary lists each mark with its time and with what moved in the five seconds before it and after it, up to 40 marks.
- **Save the Last 60 Seconds** keeps [the last minute](#keep-the-last-60-seconds).

### What to Record

**What to Record**, under **More** on the same card, has a switch for each part of a recording. All eight are on at first. A part that is turned off is left out of the next recording, and the file says which parts it holds. You cannot change the switches while a recording runs.

| Part | What it holds |
|---|---|
| **Settings and Devices** | The versions of PadForge and Linux, each device and what it has, your virtual controllers, your settings and mappings, and each setting that changed while it recorded |
| **Input** | What each device reported and what PadForge read from it |
| **Output** | What each virtual controller was given, and whether it went out |
| **Feedback** | Rumble, lights and force, as the game asked for them and as they went to your controller |
| **Timing** | How often PadForge read the controllers in each second, where it stalled, and each device that took 20 ms or longer to answer |
| **Window and Errors** | Moments when PadForge did not answer the page, how busy the Pi was and how much memory it had left every ten seconds, and up to 40 errors |
| **Activity** | What other programs asked of PadForge. No other program can drive PadForge on the Pi, so this part stays empty. |
| **Diagnostics Lines** | The lines that PadForge writes about its own work |

### Keep the Last 60 Seconds

This is for a problem that comes once an evening. Turn on **Keep the Last 60 Seconds** under **More**. PadForge then holds the last minute in memory for as long as its engine runs. When the problem has happened, press **Save the Last 60 Seconds** beside the switch, or use the macro step. The minute opens like any other recording.

The switch is off at first. Once it is on, it stays on when the Pi restarts. A mark that you set while nothing records goes into the minute.

### Write Typed Letters and Numbers as One Key

With this switch on, a recording shows that a letter or a number was typed, but not which one. It is under **More** too and off at first. Keys that a mapping, a macro or another setting uses are written as pressed, and so is every key that is no letter and no number. If you turn it on later, it covers the minute that is kept already, too.

An [analog keyboard](analog-keyboards.md) that PadForge reads is the exception. How far each of its keys is pressed is written key by key all the same. Turn off **Input** if that must stay out.

---

## Read Your Recording

When you stop a recording on the page, the window **Read Your Recording** opens. It shows the text as you would share it, in English whatever language the page has. The line at the top says when the recording ran, for how long, and what ended it.

![The window Read Your Recording. On the left are the Summary and the eight parts with a switch and a size each, and the line of the scrub check. On the right is the text of the Summary, and Delete, Copy Summary, Save and Save and Post stand below](../images/problem-recorder-review.webp)

On the left are the **Summary** and the eight parts. Click a name to read that part. The switch beside it decides whether the part goes into the file that you save.

The window opens on **Settings and Devices**. Click **Summary** first, since it may answer the question without a report. It names the first place to look, and then lists what PadForge found:

- A stick that never came to rest, a button that was down the whole time, or a device that went offline.
- An input that moved while the target of its mapping never changed.
- A virtual controller that was not connected.
- Rumble that a game asked for and that reached none of its controllers within a second.
- A stall of PadForge close to one of your marks.

`D1` is the first device in it and `C1` the first virtual controller. Under the findings, the summary names each device, with how many reports a second it sent and the longest gap between them.

### The scrub check

The line under the parts counts what was replaced: *Scrub check: PadForge replaced 12 values of 3 private kinds. None of this device's names, serials or addresses is in the parts you keep.* The check runs again each time you turn a part off or on.

If it finds one of the Pi's own values in a part, the line says so, and you cannot save until you turn that part off.

### Save it

| Button | What it does |
|---|---|
| **Delete** | Deletes the recording at once |
| **Copy Summary** | Copies the summary, for a message or a report |
| **Save…** | Downloads a zip with the parts you kept |
| **Save and Post** | Downloads the zip, copies the summary, and opens the page for a new question in our repository on GitHub, which needs an account there |

The Pi deletes its own copy after the download, so keep the file that your browser has.

The zip holds one text file, which any editor opens.

### A recording that waits for you

A recording waits when nobody has read it yet: it reached its limit, a macro ended it or saved the last minute, or you closed the window without saving. [Home](home.md) then says *A problem recording from 21:14 is waiting for you to read it.*, with **Review** and **Delete**. **Delete** asks nothing first.

!!! warning "Save a recording before you switch the Pi off"
    The Pi keeps recordings in its memory and not on the card. They are gone after a restart or a power cut.

If PadForge alone stops and starts again, as after an update, a recording that was running is finished and waits on Home. One that has waited for seven days is deleted at the next start of PadForge.

### Save a Snapshot

**Save a Snapshot…** on the same card takes PadForge, Linux, your devices and your settings as they are now, with the latest lines that PadForge wrote about its work. It opens in the same window. Use it for a question about your setup, where nothing has to happen first. It works beside a running recording too.

---

## What is replaced

Before PadForge writes a recording, it replaces:

- the Pi's name, its user and its folders
- serial numbers, Bluetooth addresses, network addresses and the names of other computers
- access codes, pairing codes, keys, and the devices you paired in [Remote Link](../guides/remote-link.md)
- email addresses, your Twitch channel, and the names of phones and sound devices
- the names that you typed for devices, profiles, macros, layers, NFC tags, voice phrases and chat words
- what a voice macro heard you say, and the text that a macro types

Each becomes a stand-in such as `<user>` or `<serial of D1>`. The same value has the same stand-in in the whole file, so a reader can still tell one device from another.

---

## Send a recording

Our repository opens for questions and reports on January 18, 2027. Until then, press **Save…** and keep the file.

Reports are public, so read the recording before you attach it, and turn off a part that you want to keep to yourself.

[Tell us about a fault](../troubleshooting.md#tell-us-about-a-fault) says where a report goes and what to write beside the file. We can play the recording back with [Replay](plugins.md#replay) as the devices that made it. So can you, on your own Pi.

---

## What has been tried

Recording a problem, the window that reads it, **Keep the Last 60 Seconds** and **Save a Snapshot** ran on a Raspberry Pi 400. The macro step ran there with a stand-in, a program that sends what a real controller is documented to send.

---

## Related pages

- [Troubleshooting](../troubleshooting.md): faults by what you see, and where a report goes.
- [Test Controller and Replay](plugins.md): play a recording back.
- [Macros](../guides/macros.md): put a mark or a recording on a button.
- [Settings](settings.md): the other cards of the page.

---

*Last updated for PadForge Embedded 7.1.0.*
