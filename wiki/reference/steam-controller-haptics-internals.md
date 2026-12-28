# Steam Controller Haptics Internals

*How PadForge plays a game's haptics, its rumble, its trigger effects and PadForge's own sounds on the two grips of a 2026 Steam Controller. One stream of samples carries all of it, over reports 0x86 and 0x88, by cable, through the dongle and over Bluetooth. A pad that takes no samples gets 0x83 tones.*

This is the developer's companion to [Controller Audio](../features/controller-audio.md#steam-controller-2026-grips), to the Steam Controller section of [Adaptive Triggers](../features/adaptive-triggers.md#steam-controller-2026) and to the HD-haptic tones section of [Controller Audio Internals](controller-audio-internals.md#hd-haptic-tones-147). Issue #381 and discussion #371 (the stream), issue #147 (the tones), issue #622 (the touchpads' ticks and clicks).

The code calls the pad Triton, Valve's own name for it, and the dongle Puck.

---

## Files

In `PadForge.Engine/Haptics`, with no device access:

| File | Role |
|---|---|
| `TritonPcmFormat.cs` | The four ways a connection carries samples: the stream mode, the samples in a packet, and how full the pad's buffer is kept. |
| `TritonPcmEncoder.cs` | The bytes: report 0x86, report 0x88, G.711 mu-law, float to 16-bit. |
| `TritonHapticStream.cs` | The stream: when it starts, what its first packets carry, when each packet leaves, when it starts over. |
| `HapticPlayoutRing.cs` | The game's samples between the thread they arrive on and the thread that plays them. |
| `HapticDecimator.cs`, `HapticLowPass.cs`, `HapticPeakLimiter.cs` | From 48 kHz to the pad's rate, the user's upper limit, and the level that keeps a mix under full scale. |
| `TritonGripRumble.cs` | A gamepad's two rumble motors as two tones. |
| `TritonTriggerHaptics.cs` | A DualSense's trigger effects as clicks, knocks, ticks and vibration. |
| `HapticToneEncoder.cs` | The 0x83 tone, the 0x82 tick and click, and the note tables of the trackpads and the grips. |

In `PadForge.App/Common/Input`:

| File | Role |
|---|---|
| `HapticToneService.Triton.cs` | `TritonGrips`, the grips of one pad: the question to the pad, the loop that plays, the settings. `GripSounds`, PadForge's own sounds out of the sink's mixer. |
| `HapticToneService.cs` | The sink of every pad with haptic actuators. It opens the raw HID handle, picks the formats by the connection, plays tones, and tears down. |
| `TritonPcmSupport.cs` | `TritonPcmWriteRing` (up to eight reports on their way), `TritonReportReader` (the pad's answer), `TritonPcmLowPassProvider` (the low-pass under PadForge's own sounds). |
| `ITriggerEffectPad.cs`, `UserEffectsDispatcher.TriggerEffectPads.cs` | The pads that play a DualSense's trigger effects and are none, and the pass that hands them their effects. |
| `AudioPassthroughService.cs` | Hands the haptic channels of a virtual DualSense to `SubmitGripHaptics` and to `SubmitPersonaHaptics`. |

`SdlDeviceWrapper.GiveRumbleTo` and `TakeRumbleFrom` (`PadForge.Engine/Common`) decide who plays the pad's rumble. `MediaWait` (`PadForge.Engine/RemotePlay/Media`) is the high-resolution timer the stream's thread rests on.

---

## How the pad plays samples

Valve's firmware is closed. sc26re rebuilds it in the open, steam-controller-stuff documents its reports from a disassembly, and TritonLib and steam-controller-live-haptics stream to real pads. Paths below without a repository name are sc26re's.

- A report 0x88 reaches the two grips and nothing else (`app/src/haptics.c:864-869`). PadForge used to configure target 5 as well, both trackpads. That did nothing for this report, and PadForge no longer sends it.
- Each grip has a buffer of 512 bytes (`app/src/haptics_pwm_ibex.c:62`): 32 ms at 8 kHz in 16-bit, 64 ms at 8 kHz in mu-law, 128 ms at 4 kHz in mu-law. A full buffer refuses what comes (`:463-468`).
- Playback starts with the packet that finds more than 16 ms waiting (`:661-663`, `:679-681`). The pad takes 12 ms at once and from then on 8 ms every 8 ms. A buffer that runs dry is emptied, and playback waits for 16 ms again.
- The pad refuses a format while a stream runs. A start is a stop, 10 ms, and the configuration (TritonLib `src/TritonController.cpp:284-302`).
- Each grip sums up to eight effects at once (`:63`), and the stream is one of them. An order to stop a grip stops all of them and empties the buffer. Report 0x80 gives that order for a grip whose motor speed is 0 (`app/src/haptics.c:1207-1213`), report 0x81 with an on time of 0 (`:1286-1293`), and report 0x82 with command 0 (`:1354-1361`).

The last point is why the pad's own rumble and a game's haptics don't get along. A game that drives one motor silences the haptics on the other grip each time SDL sends the level again, every 40 ms. PadForge plays the rumble inside the stream and sends no 0x80 while it does.

Everything about timing follows from the buffer. A fill of N ms leaves N minus 12 ms behind each take, which is what a late packet may cost, and a sample is felt N plus 4 ms after it leaves, less its own packet.

---

## Which connection gets which format

`HapticToneService` reads the product ID from the pad's device path and gives `TritonGrips` its formats, best first:

| Connection | Product ID | Format | One packet | Leave together | Fill at the start | To spare |
|---|---|---|---|---|---|---|
| USB cable | `0x1302` | `Cable`: mode 0, 8 kHz, 16-bit | 15 frames, 1.875 ms | 2 | 11 packets, 20.6 ms | 4.9 ms |
| Dongle | `0x1304`, `0x1305` | `Puck`: mode 8, 8 kHz, mu-law | 31 frames, 3.875 ms | 1 | 8 packets, 31 ms | 15.1 ms |
| Dongle, second choice | `0x1304`, `0x1305` | `PuckNarrow`: mode 9, 4 kHz, mu-law | 31 frames, 7.75 ms | 1 | 5 packets, 38.75 ms | 19 ms |
| Bluetooth | `0x1303` | `Bluetooth`: mode 9, 4 kHz, mu-law | 31 frames, 7.75 ms | 1 | 6 packets, 46.5 ms | 26.75 ms |

The dongle's USB interfaces are polled every 2 ms (steam-controller-stuff `readme.md:16`), which leaves no room for the 533 packets a second of the 16-bit format. steam-controller-live-haptics names 4 kHz as the dongle's clean rate on a busy radio (`README.md:26-27`, `:122`) and streams 4 kHz over Bluetooth on Windows (`haptics.cpp:237-245`).

In the test model of the pad (`TritonPadModel`) a hit is felt at most 29.5 ms after its samples reach the stream by cable, 42.5 ms through the dongle, 51.3 ms there at 4 kHz, and 61.8 ms over Bluetooth. The first hit after a pause takes up to 6 ms longer, since the stream has to start.

---

## The reports

### 0x86: configure the stream

Four bytes: `[0x86, operation, target, mode]`. Operation 1 stops and 2 configures (TritonLib `include/TritonController.h:623-626`). PadForge sends target 2, both grips, and pads the report to the interface's `OutputReportByteLength`.

The target table of 0x86 is not the side table of 0x83. The two swap the grips and the trackpads (steam-controller-stuff `dissector.lua:167-174` against `264-275`), so the code shares no enum between them. And 0x86 as the type byte inside *feature* report 0x01 is the factory reset (`TritonController.h:230`). `TritonPcmEncoder` builds output reports only.

There are twelve modes: 8, 4, 2 and 1 kHz in 16-bit, 8-bit and mu-law (steam-controller-stuff `readme.md:107-119`). PadForge uses 0, 8 and 9.

### 0x88: samples for both grips

A fixed layout of 64 bytes, one side after the other:

| Offset | Content |
|---|---|
| 0 | `0x88` |
| 1 | Bytes per side: 30 in 16-bit, 31 in mu-law |
| 2 to 32 | Left grip |
| 33 to 63 | Right grip |

The right grip's bytes always begin at 33, also in 16-bit, where only 30 of each side's 31 bytes carry samples. 16-bit samples are little-endian (TritonLib `src/TritonController.cpp:117-126`).

`MuLawEncode` is the usual G.711 encoder: bias `0x84`, clip at 32635, complemented output. Silence is `0xFF`. It gives the same bytes as the encoders of steam-controller-live-haptics (`haptics.cpp:91-99`) and sc2ds (`main.cpp:96-110`) except for -32768, which it takes for -32767. The C encoders negate that value in place and overflow. `FloatToS16` clips and turns a sample that is no number into silence.

### 0x44: the pad's answer

An input report, `[0x44, actuator, status]`. Actuator 0 is the left grip and 1 the right (steam-controller-stuff `readme.md:121-134`, `dissector.lua:151-158`):

| Bit | Meaning |
|---|---|
| `0x01` | Samples were lost to a full buffer |
| `0x02` | The stream stopped, probably on an empty buffer |
| `0x04` | The stream needs more samples |
| `0x08` | The stream has enough |
| `0x10` | The format was refused as invalid |
| `0x20` | The format was accepted |
| `0x40` | The format was refused because a stream runs |

PadForge reads the last three, and only while it asks.

---

## The question and its four answers

A pad's rumble may move into the stream only when the stream is known to play, so `TritonGrips.Ask` asks first. It stops the stream, waits 10 ms, lets go of the input reports from before, sends the configuration, listens up to 250 ms for report 0x44, and stops the stream again. `TritonReportReader` reads through PadForge's own handle. Windows gives every open handle its own copy of the pad's reports, so SDL misses none of them.

| Answer | Why | What follows |
|---|---|---|
| `Yes` | Bit `0x20` | The stream plays, and the pad's rumble with it. |
| `None` | The order left, and nothing came back | The stream plays beside the pad's own rumble. PadForge asks again after 1.5 s and after 3 s more, each time once the stream is off. |
| `No` | Bit `0x10` | The next format of the connection, and after the last one the tones. |
| `Unsent` | The order did not leave | Over Bluetooth, two more questions with the same pauses, then the tones. By cable and through the dongle the stream starts and proves itself. |

A stream that does not get through (`Unfit`, below) moves a pad on the dongle to 4 kHz and from there to the tones, and a pad on Bluetooth to the tones. A pad on the cable stays with its stream unless it says no.

---

## The stream

`TritonHapticStream` has four states. `Step(now, wanted)` does what is due and says when to come back. All times are `MediaClock`'s, 100 ns units of the performance counter.

1. **Off.** Nothing is sent. The first start after a build sends a stop, since another program may have left a stream running.
2. **Settling.** The 10 ms between a stop and the configuration.
3. **Filling.** The packets of the fill leave as fast as the connection takes them, with at most two on their way. Each is built when it can leave, so it carries the newest samples. The fill sets the stream's clock: the pad starts with the packet that finds 16 ms waiting (`StartPacket`: the 10th by cable, the 6th through the dongle, the 4th at 4 kHz), and beats are counted from the moment that packet leaves.
4. **Running.** Each beat sends its packets, two by cable and one elsewhere. A late thread sends at once what it owes.

### When it starts over

| What happened | What the stream does |
|---|---|
| A beat is later than `SpareTime` | It starts over in the next silence, since the buffer may have run dry. |
| A beat is later than `StallTime`, 8 ms more | It starts over at once with a full buffer. |
| An order to stop reached the grips (`Disturb`) | It starts over in the next silence. |
| The connection refused packets until a restart, or a configuration did not leave, three times in 20 s | `Unfit`: this connection does not carry the format. |

A thread that slept too long is no fault of the connection and does not count toward `Unfit`.

### Two clocks

The pad plays by its own clock. Two crystals part by up to 100 parts in a million, 6 ms a minute, and the buffer has 5 to 27 ms to spare. The stream therefore starts over in a silence of 250 ms once half of the spare time may be gone at that rate: after 24 s by cable, 76 s through the dongle, 95 s there at 4 kHz, 134 s over Bluetooth. A vibration that knows no silence is faded out within one packet, the pad gets the length of a fill in silence, and the stream starts again. By cable that is a hole of about 45 ms, after 73 s at the earliest. On the other connections it comes after 227, 285 and 401 s.

### How long it stays on

The stream goes on for ten seconds after the last thing to feel (`Linger`) and then stops with one report 0x86. A start costs 10 ms by cable and up to 45 ms over Bluetooth, and within a game the next effect comes soon. While the stream is off, the pad gets nothing.

---

## The game's samples

HIDMaestro tells of each piece of a virtual DualSense's four-channel sound twice, with the same bytes. `HMAudioOutput.FramesSubmitted` comes the moment the game's piece arrives. `FramesReceived` comes when the piece has played out, about 20 ms later with Windows' audio driver, and PadForge does not use it. `AudioPassthroughService.OnPersonaFrames` takes each piece as it arrives. `FeelInTheGrips` hands the two haptic channels to `HapticToneService.SubmitGripHaptics` first, outside the feed's lock. `RoutePersonaFrames` then serves the pads that play tones (`SubmitPersonaHaptics`) and the Sony pads ([Controller Audio Internals](controller-audio-internals.md#composite-usb-persona-lanes)).

`RoutePersonaFrames` serves the tones before it looks for Sony pads. A slot whose only pad plays tones has none, and before #381 it returned there. `TritonPcmTests.PersonaSubmit_RunsBeforeTheSonyTargetGate` holds the order.

`SubmitGripHaptics` takes no lock of the service. It copies the samples into the pad's `HapticPlayoutRing` and wakes the stream's thread if the stream is off.

The ring joins a game that brings 10 or 20 ms at once to a pad that takes a few at a time, and keeps what waits small:

- It holds 341 ms. When a start finds more than 40 ms waiting, the oldest go.
- After a pause, playing goes on once what waits lasts until the next transfer is due and leaves the cushion behind it. The cushion is 2 ms. Each gap in the middle of an effect raises it by 1 ms, up to 10 ms.
- Every half second it looks at the lowest level it reached. What lies above the cushion goes: in silence at once, and in a vibration without silences after a second, blended over one packet when it is 10 ms or more.
- Below 64 of 32768 (-54 dB) a sample counts as silence.
- A ring that runs dry lets its last sample die away within a few milliseconds. A cut to zero would be a knock.

From there each packet is made in `TritonHapticStream.Build`:

<div class="pf-flow" markdown>

1. `HapticPlayoutRing.Read` at 48 kHz
2. `HapticDecimator` to 8 or 4 kHz
3. `HapticLowPass` at Haptics Cutoff, unless that is at its top
4. Haptics Gain
5. The rumble, the trigger effects, PadForge's own sounds and the Test tone
6. `HapticPeakLimiter`
7. `TritonPcmEncoder`

</div>

`HapticDecimator` is one windowed sinc with Kaiser's window. It is flat to 80 % of the new band and 60 dB down where the band would fold back, and it delays every frequency alike, by 1.1 ms to 8 kHz and 2.3 ms to 4 kHz, so a hit keeps its shape. `HapticPeakLimiter` turns the whole mix down when a peak would pass 97 % of full scale, holds that for 25 ms and lets go over 100 ms. A mix below full scale passes untouched.

---

## The rumble

With the answer `Yes` and **Steady Rumble** on, `TritonGrips` calls `SdlDeviceWrapper.GiveRumbleTo`. From then on every level PadForge sets for this pad goes to `TritonGripRumble.Set`, the one in force first, and SDL sends no 0x80. If SDL was playing a rumble it is stopped once, and that stop empties the grips' buffer, so the stream is told by `Disturb`.

| Motor | Grip | Pitch, slowest to fastest | Level | Two thirds of an order after |
|---|---|---|---|---|
| Heavy | Left | 40 to 52 Hz | -20 to -5 dB | 32 ms up, 50 ms down |
| Light | Right | 56 to 74 Hz | -15 to -8 dB | 20 ms up, 32 ms down |

Each motor is a weight that takes a moment to spin up and to run out and turns faster the harder it is driven. The pitch and the level follow its speed, and the phase runs on through every change, so no order makes a step in the samples.

`TakeRumbleFrom` gives the rumble back to SDL with the level in force. That happens when the switch goes off, when the stream proves unfit, and at teardown.

---

## The trigger effects

The Steam Controller is an `ITriggerEffectPad`, as the Flydigi Apex pads are. `UserEffectsDispatcher.DriveTriggerEffectPad` works out each trigger's 11-byte DualSense block in the usual order, a game's effect, a game mod's, a macro's, the Adaptive Triggers card, and calls `SetTriggerBlock`. On a pad of several slots the games, the mods and the macros of each count ([Which block](flydigi-apex-internals.md#which-block)). `MovesTriggers` is false for this pad, so the levels of Impulse Triggers and the steering lock's cues stay off its triggers. Fold Trigger Rumble into Main Motors and the lock's own rumble bring both to its grips.

`HapticToneService.OnPolled` gives `TritonTriggerHaptics` the triggers' positions on every poll. `InputManager.TriggerAxes` says where they stand: axes 2 and 5 of a pad read as a gamepad, 4 and 5 of one read raw under Force Raw Joystick Mode.

| What the finger would feel | What the grip on that side plays |
|---|---|
| A force sets in | A click, 120 Hz, 7 ms |
| The trigger moves on against a force | A tick every twentieth of the travel, 150 Hz, 4 ms, half as strong on the way back |
| A force gives way under the pull | A knock, 90 Hz, 14 ms |
| A bow is drawn and lets go | Ticks that grow with the draw, then a snap, 75 Hz, 22 ms |
| The effect vibrates at 45 Hz or more | A tone at that frequency |
| The effect vibrates below 45 Hz, or gallops | Separate blows, the first at once |
| A machine effect | Its frequency at its two strengths in turn |

A blow is a sine that starts at its full height and dies away, with a second, higher one for its edge. The times above are how long the low one takes to fall to about a third. A change of force waits until the last blow is 12 ms old, and a tick until it is 8 ms old. The block layouts are those of Nielk1's TriggerEffectGenerator, revision 6. Types 0x21, 0x22, 0x23, 0x25, 0x26 and 0x27 are read with their zones, 0x01, 0x02, 0x06, 0x11 and 0x12 in their older form, and 0x00 and 0x05 end an effect. A type with no meaning leaves the last effect as it is.

**Trigger Effect Strength** scales the whole. At 0 the pad is no trigger effect pad any more: `HapticToneService.TriggerPadOf` returns null, and a change of that state asks every effects pass for a refresh.

---

## PadForge's own sounds

The sink's `MacroMixer` sums the macro sounds and the mirror of the PC's sound at 48 kHz. `GripSounds` reads it through `TritonPcmLowPassProvider` at **Sound Cutoff** (250 Hz unless changed) and `SincResamplingSampleProvider` at the stream's rate. While the mixer has no input, it reads nothing. While the stream is off it reads what has come due, so the mirror does not pile up, and keeps the first block that can be heard. The stream that starts for it plays that block first.

The mirror's samples arrive by the sound card's clock and leave by this one. When more than 120 ms wait, `TrimMirror` lets go of all but 60.

The Test button's tone and a tone from a linked PC are made in the stream as one sine on both grips. They pass no cutoff.

A touchpad's tick or click is the pad's own effect, one report 0x82 per pad (`HapticToneEncoder.EncodeTritonHapticCommand`), side 0 left and 1 right, command 1 for a tick and 2 for a click. It plays under the trackpad while the stream plays in the grips. `SendBeside` puts it into the write ring among the packets, so no packet waits for it.

---

## Settings

`TritonGripSettingsProvider`, `PersonaHapticsProvider` and `TritonLowPassProvider` answer for one slot and device. The stream's thread asks four times a second. The settings live in `DeviceSlotConfig` and are saved with the slot's device.

| Control | Field | Range | Default |
|---|---|---|---|
| Play DualSense Haptics on This Controller | `AudioPersonaHapticsOff` | On, off | On |
| Haptics Gain | `AudioPersonaHapticsGain` | 25 to 300 % | 100 % |
| Haptics Cutoff | `AudioHapticsTopHz` | 60 to 3600 Hz, 3600 plays them whole | 3600 Hz |
| Sound Cutoff | `AudioTritonLowPassHz` | 60 to 1000 Hz | 250 Hz |
| Steady Rumble | `SteadyGripRumble` | On, off | On |
| Trigger Effect Strength | `GripTriggerStrength` | 0 to 100 % | 50 % |

The switch for the haptics is on for this pad and off for the other haptic pads. `PlaysPersonaHaptics(byDefault)` and `SetPersonaHaptics(on, byDefault)` keep the two apart: `AudioPersonaHapticsEnabled` is the other pads' field and `AudioPersonaHapticsOff` this one's.

Files from before 7.1.0 have one cutoff for sounds and haptics. `SettingsService.HapticsTopOf` carries it over to the haptics when the user had turned them on and had set a cutoff other than 250 or 1000 Hz, the old default and the old top. In every other case they play whole.

---

## The thread

`StreamLoop` calls `TritonGrips.Play` on the sink's own thread. Play comes back when the sink ends, or with false when the pad takes no samples, and then the same thread goes on with the tone loop below.

- At rest the thread has the priority BelowNormal and wakes four times a second for the settings. While a sound may begin, as after a macro was fired, it looks every 15 ms.
- While the stream runs, Windows' multimedia scheduler has it as a "Pro Audio" task (`AvSetMmThreadCharacteristicsW`). Where that service is missing, the thread runs at AboveNormal.
- It rests on `MediaWait`, a high-resolution waitable timer, and never calls `timeBeginPeriod`.
- What other threads bring is taken note of and wakes it: the haptics from HIDMaestro's audio thread, the triggers from the poll thread, the rumble under the pad's rumble lock, the trigger blocks from the effects pass. None of them waits for the pad.

`TritonPcmWriteRing` keeps up to eight reports on their way through overlapped `WriteFile` calls, so the stream's clock sets the pace and not the completion of each write. Over Bluetooth one report at a time is on its way, as steam-controller-live-haptics sends them. After four failed writes in a row the ring refuses reports until a configuration gets through (`Forgive`). A ring that cannot create its events throws, `Play` returns false, and the pad gets tones.

---

## Teardown

`TeardownSink` ends the loop, wakes the thread and waits up to 3 s for it. The loop's own way out stops the stream, gives the rumble back to SDL and takes the pad out of the effects pass. Then `TeardownSink` raises `TornDown`, which no report and no configuration passes, and calls `TritonGrips.Close`. Close stops the stream of a thread that did not end in time. A pad that was playing tones gets the 0x83 stop on its actuators in place of that. The handle is closed last.

---

## Diagnostics

With `PADFORGE_DIAG` set or the diagnostics log on:

| Line | When | Fields |
|---|---|---|
| `HAPTICDIAG triton-build` | A sink is built | `usb`, `puck`, the report lengths Windows names, the end of the path |
| `TRITONPCM slot=N FORMAT answer=` | After each question | `Yes`, `None`, `No` or `Unsent` |
| `TRITONPCM slot=N FORMAT level=` | Every 5 s while the stream runs | The ring's level and cushion in frames, its gaps, restarts, failed writes, and whether the stream has the rumble |
| `TRITONPCM slot=N FORMAT does not get through` | The stream proved unfit | Restarts, failed writes |
| `TRITONPCM slot=N no events for its writes` | The write ring could not be made | The exception |
| `HAPTICBUF` | Every 5 s on a tone sink with haptics or the mirror on | `personaMs`, `mirrorMs`, `idleDrained` |

FORMAT is `cable`, `puck`, `puck 4 kHz` or `bluetooth`.

---

## A linked PC's pad

A pad on another PC has a path that begins with `peer://`. Its sink here writes to no pad. It reduces the sounds to one tone and sends that over Remote Link, and the PC that has the pad plays it through its own `TritonGrips`. The rows for the grips therefore show only for a pad of this PC (`HapticToneService.HasSampledGrips`). A pad that only another PC uses gets a sink when a tone arrives and loses it ten seconds after the last one.

---

## The 0x83 tones

A pad that takes no samples plays tones, as every 2026 Steam Controller on Bluetooth did before 7.1.0. How a sound becomes a tone is on [Controller Audio Internals](controller-audio-internals.md#hd-haptic-tones-147). What belongs to this pad:

- `MsgHapticLfoTone`, output report 0x83, ten bytes: `[0x83, actuator, gain, frequency u16, duration u16, lfo_freq u16, lfo_depth u8]`, little-endian. The actuators are 0 and 1 (trackpads) and 3 and 4 (grips). A duration of `0x7FFF` holds the tone. Gain `0x80` stops it.
- The gain is signed dB with 0 as full. `AmpToGainDb` gives `20 log10(amp)`, no lower than -40 and never above 0.
- The grips play from their own table of notes (`TritonGripHz` beside `TritonTrackpadHz`, 128 each, from SteamHapticsSinger), so they sound the same pitch as the trackpads.
- Over Bluetooth the first tone of a sound follows a report 0x80 with both speeds at 0, which frees a haptic engine that a burst of tones has jammed. After that a tone is sent again at most every 40 ms, SDL's own interval.
- By cable four tones at once garble, a limit of the firmware found with a probe of its own. By cable and through the dongle the pair 0 and 3 plays (`TritonActuatorsWired`).
- By cable and through the dongle reports go by `WriteFile`, since the firmware on the cable refuses `SET_REPORT` with error 31. Over Bluetooth they go by `HidD_SetOutputReport`. Only the stream's packets and its configuration use `WriteFile` there.

### The idle catch-up drain

A tone sink that is idle reads 10 ms and then sleeps on the 15 ms timer, which takes about 16 ms. The haptics and the mirror write 10 ms every 10 ms, so what waits grows. Their buffers (250 and 500 ms) drop new samples when they are full and keep the oldest, and every sound then comes late by the length of the buffer.

`IdleCatchUpDrainOwned` runs on each idle wake while either of the two is on. While the fuller buffer holds more than `IdleDrainKeepMs` (15 ms) it reads another block, at most `IdleDrainMaxBlocks` (5), and stops at the first block that can be heard. The Flydigi Apex 6 Pro's grips use it too, with their full tick as the block. A Steam Controller whose grips play samples has no use for it: its ring keeps itself small, and `GripSounds` reads what has come due.

The rule behind it: a producer that writes by the clock needs a consumer that keeps up with it at every pace the consumer has, idle included.

---

## Tests

All in `PadForge.Tests`:

| Class | What it holds |
|---|---|
| `TritonHapticStreamTests` | The stream against `TritonPadModel`, a model of the pad's buffer with the connection in front of it on a clock the test moves: no dropout, the delays above, late threads, standstills, clocks that run off, every frequency at its strength. |
| `TritonGripEffectTests` | What the rumble and each trigger effect play. |
| `TritonGripLaneTests` | The whole way through the real service with a pad made of delegates: the four answers, the formats, the rumble's moves, the settings, teardown. |
| `TritonPadConnectionTests` | The write ring and the report reader on a real overlapped pipe. |
| `TritonGripSettingsTests` | The settings in the file, the defaults, files from before 7.1.0. |
| `TritonPcmTests` | The bytes of 0x86 and 0x88, mu-law against known values, the low-pass, the ring without an event. |
| `PersonaIdleDrainTests` | The idle catch-up drain. |

The person who asked for the stream in discussion #371 ran PadForge 4.4.0's on their pad. The stream of 7.1.0 ran on a real pad over Bluetooth on December 28, 2026. Each channel played on its own grip only, and rumble and the Weapon effect of a trigger came through. Nothing was measured on the pad. The timing on this page rests on the model, and the model on the sources below.

---

## References

| Reference | What it grounds |
|---|---|
| sc26re, `app/src/haptics_pwm_ibex.c:62-63`, `332-390`, `463-500`, `661-690` | The buffer of 512 bytes, the eight effects, rates and formats, the full buffer, the 16 ms before playback |
| sc26re, `app/src/haptics.c:29-31`, `548-569`, `864-885`, `1207-1213`, `1286-1293`, `1354-1361` | The pad's own tick and click and their gains, the sides of 0x82, where 0x88 goes, the orders that stop a grip |
| steam-controller-stuff, `readme.md:16`, `101-134`, `dissector.lua:53`, `151-174`, `264-275` | The dongle's polling, the modes, report 0x44, the target table of 0x86 beside that of 0x83 |
| steam-controller-live-haptics, `haptics.cpp:91-99`, `202-218`, `237-245`, `README.md:19-27`, `122` | Mu-law, the start of a stream, 4 kHz over Bluetooth on Windows and on a busy dongle |
| TritonLib, `src/TritonController.cpp:55-135`, `284-302`, `include/TritonController.h:230`, `623-626` | The packets, the 10 ms between a stop and a start, 16-bit only by cable, the factory reset |
| sc2ds, `main.cpp:88-110`, `467-491` | A second mu-law encoder and a second 0x88 layout |
| Nielk1's TriggerEffectGenerator, revision 6 | The bytes of the trigger effects |
| SDL, `src/joystick/hidapi/steam/controller_structs.h`, `SDL_hidapi_steam_triton.c:130-155`, `237-239` | The reports 0x80 to 0x85, `haptic_type_t`, the 40 ms interval, the triggers' place in SDL's axes |
| sc2-research, `docs/HAPTICS.md:5`, `14` | The sides of 0x82 and the gain range of -23 to +24 dB |
| SteamHapticsSinger, `main.cpp:24-37`, `252-285` | The bytes of 0x83, 0 dB as the reference, the two note tables |
| SteamlessController, `SteamController.cpp:337-359`, `HidDevice.cpp:181-220` | One tone report every 40 ms, overlapped `WriteFile`, side 0 left and 1 right |

---

## Related pages

- [Controller Audio](../features/controller-audio.md#steam-controller-2026-grips): the user's guide to the stream and its rows.
- [Adaptive Triggers](../features/adaptive-triggers.md#steam-controller-2026): what each effect feels like in the grips.
- [Force Feedback](../features/force-feedback.md#rumble-settings): the Steady Rumble switch.
- [Controller Audio Internals](controller-audio-internals.md): the sinks, how a sound becomes a tone, and the other haptic pads.
- [Flydigi Apex Internals](flydigi-apex-internals.md): the other pads that play a DualSense's trigger effects.
- [Remote Link Internals](remote-link-internals.md): how a tone from another PC reaches this sink.

---

*Last updated for PadForge 7.1.0.*
