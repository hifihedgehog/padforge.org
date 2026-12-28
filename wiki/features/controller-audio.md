# Controller Audio

*Play sound through a controller: a real pad speaker on Sony and Wii pads, a vibrating haptic tone on Joy-Con, Pro, Steam, Deck, and SInput pads, or a real haptic audio stream on the grips of a Steam Controller 2026 and of a Flydigi Apex 6 Pro.*

![The Audio card in the Lights & Sound section, with Master Volume and the mirror switch](../images/pad-audio.png)

Some controllers can make sound. A DualSense or DualShock 4 has a small speaker in the pad. A Wii Remote has a built-in speaker too. Other controllers have no speaker but can turn a sound into a single vibrating tone. PadForge drives whichever kind the assigned device provides, using a mirror of a Windows audio output and the sound effects your [Macros](../guides/macros.md) play. The **Audio** card sits in the **Lights & Sound** section of the controller page. It is **per pad per slot**: every setting follows the device picked under **Driven by**, and the card appears when that device can make sound.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-dualsense-triggers-light-sound-poster.jpg?v=3"
       aria-label="Video: a DualSense&#x27;s adaptive triggers, lightbar and speaker, recorded live in PadForge 7.0.0">
<source src="/assets/video/padforge-tutorial-dualsense-triggers-light-sound.mp4?v=3" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-dualsense-triggers-light-sound.vtt?v=3" default>
</video>
<figcaption>The left trigger set to Weapon on the Adaptive Triggers card, the lightbar to Rainbow Cycle, and the switch that mirrors the PC's sound to the DualSense speaker, recorded live in PadForge 7.0.0 in 1 minute 7 seconds. The DualSense was simulated, and a script pulled its trigger. No game ran during the take. The narration is a generated voice, with English captions. The Sonic the Hedgehog theme's picture: Sonic on Kronos Island, a frame of the Sonic Frontiers trailer from SEGA's own YouTube channel, CC BY 3.0, found on Wikimedia Commons. The Sonic the Hedgehog logo is a trademark of SEGA. <a href="/assets/video/padforge-tutorial-dualsense-triggers-light-sound-transcript.txt?v=3">Read the transcript</a>.</figcaption>
</figure>

---

## When the card shows

The Audio card appears when the device picked under **Driven by** is a model that supports pad audio. Three groups qualify:

- **Sony pads with a speaker:** DualSense, DualSense Edge, DualShock 4.
- **Wii Remote:** its built-in speaker.
- **Haptic pads:** Joy-Con (left, right, or the combined pair), Switch Pro Controller, Steam Controller (2015), the Steam Deck built-in pads, the Steam Controller 2026, SInput pads, and the Flydigi Apex 6 Pro.

Two of the haptic pads take a stream of samples instead of a tone. The Steam Controller 2026 does on its two grips, over a USB cable, its wireless dongle and Bluetooth. See [Steam Controller 2026 grips](#steam-controller-2026-grips). The Flydigi Apex 6 Pro does on its two grip voice coils. See [Flydigi Apex 6 Pro grips](#flydigi-apex-6-pro-grips).

SInput pads are the IDs SDL's SInput driver opens, among them the ProGCC, the GC Ultimate and the FireBird pads. Their tone goes out as SInput's frequency and amplitude frame. Firmware built on HOJA plays the pitch. OpenPuck firmware plays the amplitude only, so a tone there is a buzz whose strength follows the sound.

Switch 2 controllers are not included: no known method plays an audible tone on them.

Inside the card, the mirror controls appear for any device with a reachable speaker or actuator:

- **DualSense and DualSense Edge:** USB or Bluetooth.
- **DualShock 4:** Bluetooth, the Sony USB wireless adapter, or a cable for the second model (CUH-ZCT2). On the adapter or a cable the pad plays through its own USB audio device, the way a DualSense on USB does, and PadForge sends it to the built-in speaker, the headphone jack or both with the **Output Path** row. See [DualShock 4 on USB](#dualshock-4-on-usb). The first model (CUH-ZCT1) has no audio on a cable, so its mirror controls do not appear and the card says "PadForge has no path to a speaker on the selected device over this connection. Macro sounds for this pad play on the system default output."
- **Wii Remote:** mirrors into its built-in speaker at the same low rate as its macro sounds.
- **Haptic-tone pads:** mirror the captured audio as a tracking haptic tone, the same reduction a macro sound gets. Expect a pitch-following buzz, not the source audio.
- **Steam Controller 2026:** mirror the captured audio into the grips as a low-passed stream. Bass and rumble come through as vibration. What lies above the Sound Cutoff you set falls off at 24 dB per octave.
- **Flydigi Apex 6 Pro:** mirror the captured audio into the grips as samples below 400 Hz.

Macro sounds do not depend on the mirror switch. They play on whatever the slot's assigned devices can produce, whenever a macro fires.

---

## Mirror a Windows audio output

Turn on **Mirror System Audio to the Controller Speaker** and pick a source under **More**. PadForge captures that Windows output with a loopback and streams it to the pad speaker.

| Control | What it does |
|---|---|
| Mirror System Audio to the Controller Speaker | Per-device switch. Off by default. On the card itself. |
| Mirror Source | Under **More**. "System Default" or any active output device on the PC. |
| Master Volume | 0–100%, on the card itself. Slot-wide: one level for every device on the slot, unlike the per-device mirror and tone settings. Sets the level on DualSense, DualSense Edge, and the haptic pads. On a DualShock 4 and a Wii Remote it sets the level of macro sounds, as it does for macro sounds that fall back to the PC's default output. Each Play Sound action's own volume multiplies with it. A game's DualSense haptics on a Steam Controller 2026 follow Haptics Gain instead. |

Picking "System Default" follows whatever Windows is using at the moment. Switch from speakers to headphones and the mirror follows, with nothing to reconfigure. Pick a specific output instead when you want one particular device's sound on the pad.

The mirror captures a Windows **output endpoint**, not a single program. To send one game's sound to the pad, point that game (or all of Windows) at the output you are mirroring. A game's own controller audio needs no mirror when the slot's virtual controller carries audio, as the default DualSense for new PlayStation slots does: the game plays it to that virtual pad, and PadForge passes it to the physical Sony pads on the slot. On other slots, point the game at the output you are mirroring.

---

## Haptic pad controls

Joy-Con, Pro, Steam, Deck, Steam Controller 2026, SInput, and Flydigi Apex 6 Pro pads show extra rows under the Audio card's **More**. A resonant actuator buzzing along with background music is more intrusive than a small speaker playing it, so Play Mirrored Audio and High Tones let you rein it in. A Flydigi Apex 6 Pro shows Play Mirrored Audio, Play DualSense Haptics on This Controller and its Haptics Gain. It shows neither High Tones nor the two cutoffs of a Steam Controller 2026.

<!-- SCREENSHOT: pad-audio-haptic-controls -->
![Play Mirrored Audio and High Tones under the Audio card's More](../images/pad-audio-haptic-controls.png)

### Play Mirrored Audio

Choose when the mirror tone plays.

| Setting | What it does |
|---|---|
| Always | The tone tracks the mirrored audio the whole time the mirror is on. Default. |
| While an Input Is Held | The tone plays only while a button or trigger you pick is held. An **Engage Input** picker with a record button sets that input. |
| While the Game Rumbles | The tone plays only while the slot's game vibration is active, including haptics a game plays through a DualSense (PS5): Full controller's audio. |

Whenever the tone is gated to an input or to rumble, a **Release Delay** box keeps it playing for a moment after that source stops, so it does not clip off the instant the source drops. Default 500 ms.

### High Tones

Decide what happens to pitches above a limit you set. This applies to the mirror, macro sounds, and the test tone.

| Setting | What it does |
|---|---|
| Off | Every pitch plays. Default. |
| Cut Them Off | Pitches above the limit go silent. |
| Fold Them Down an Octave | Pitches above the limit drop an octave at a time until they fall under it, keeping their pitch character lower down. |

**Tone Limit** sets the cutoff, 100 to 1300 Hz, default 800 Hz. That keeps engine and impact rumble while catching high-pitched beeps. Folding is the gentler choice.

### Play DualSense Haptics on This Controller

On by default for a Steam Controller 2026 and off by default for every other pad. When a game drives the slot as a virtual DualSense and sends authored haptic audio, that track plays on this pad's actuators as tones. It is derived from the audio, so it approximates the designer's feel rather than reproducing it. With the switch on, a **Haptics Gain** slider shows under it, 25 to 300%, default 100%. With it off, the pad feels the track as [rumble](force-feedback.md#dualsense-haptics-played-as-audio) instead, through its Force Feedback settings.

A Steam Controller 2026 plays the track itself, as the designer mixed it: the left channel on the left grip and the right channel on the right. On a Flydigi Apex 6 Pro the switch feeds the track into the grip stream the same way, below 400 Hz.

### Haptics Cutoff

Shown for a Steam Controller 2026 while the switch above is on. It keeps a game's haptics below this frequency, 60 to 3600 Hz. At 3600, the default, they play whole. From about 250 Hz up the grips can be heard as well as felt, so lower the cutoff if you hear them more than you feel them. Over Bluetooth the pad takes half as many samples a second, and haptics above about 1,800 Hz do not get through.

### Sound Cutoff

Shown for a Steam Controller 2026. It keeps the sounds PadForge plays on the grips, a macro's sounds and the mirror, below this frequency, so the grips vibrate instead of audibly playing sound. Raise it for sharper detail, lower it for quieter play. Range 60 to 1000 Hz, default 250. The High Tones setting does not show for this pad. The cutoffs take its place.

Through 7.0.0 this row was named Actuator Low-Pass Cutoff and held for a game's haptics too, which ended at 250 Hz unless you raised it. If a game's haptics were on then, a cutoff of your own goes on for both rows. With the old default, or with the highest value, the haptics play whole now.

---

## Steam Controller 2026 grips

The Steam Controller 2026's firmware plays a stream of samples on its two grips. PadForge sends one over the USB cable, over the wireless dongle and over Bluetooth, and puts everything there is to feel into it: a game's DualSense haptics, its rumble, its [trigger effects](adaptive-triggers.md#steam-controller-2026), macro sounds, the mirror and the Test button. All of it plays at once, and nothing in it silences anything else. Nothing has to be turned on.

![The Audio card of a Steam Controller 2026, with Play DualSense Haptics on This Controller, Haptics Gain, Haptics Cutoff and Sound Cutoff](../images/pad-audio-steam-grips.png)

To feel a game's DualSense haptics, put the pad on a PlayStation virtual controller whose preset carries audio, DualSense (PS5): Full or DualSense Edge (PS5): Full. New PlayStation controllers have the first one. The game has to support a DualSense's haptics over USB.

What to expect:

- Rumble plays as steady tones: the heavy motor on the left grip at 40 to 52 Hz, the light motor on the right grip at 56 to 74 Hz. The harder a game drives a motor, the stronger and higher its tone. The pad's own rumble pulses instead, and it silences the haptics on a grip whose motor stands still. **Steady Rumble**, under the [Force Feedback](force-feedback.md#rumble-settings) card's **More**, gives you the pad's own rumble back.
- The stream starts when there is something to feel and ends ten seconds after the last of it, so an idle pad sends nothing.
- Touchpad ticks and clicks are the pad's own effects. They play under the touchpad while the stream runs in the grips.
- Over the cable the samples are 16-bit at 8 kHz. Over the dongle they are 8-bit (G.711 mu-law) at 8 kHz, and at 4 kHz when the dongle's radio does not keep up. Over Bluetooth they are 8-bit at 4 kHz.
- PadForge asks the pad whether it takes the stream. A pad that refuses keeps its own rumble and plays sounds as the single tone described on this page. So does a pad that PadForge cannot ask over Bluetooth. A pad that does not answer gets the stream beside its own rumble.

A Steam Controller 2026 that is connected to a [linked PC](../guides/remote-link.md) gets no stream. It plays one tone at a time and its own rumble.

A user confirmed the stream of PadForge 4.4.0 on their own pad, over the cable and the dongle. The stream of 7.1.0 sends the same reports there at a steadier pace. The one over Bluetooth is new in 7.1.0, and it ran on a real pad on December 28, 2026: each channel played on its own grip only, and rumble and a trigger effect came through. Detail on the protocol is on [Steam Controller Haptics Internals](../reference/steam-controller-haptics-internals.md).

---

## Flydigi Apex 6 Pro grips

The Apex 6 Pro's grips are voice coils that take samples, one a millisecond. PadForge mixes everything the slot plays for the pad, the mirror, macro sounds and a virtual DualSense's authored haptics when Play DualSense Haptics on This Controller is on, into one stream, keeps it under 400 Hz, and sends it to the grips through its own connection to the pad. The left channel plays the left grip and the right channel the right. While nothing plays, the grips go back to the pad's own rumble, two seconds after the last sound. The Test button plays its tone at 400 Hz, the top of what the grips take. The plain Apex 6 has no voice coils and gets no Audio card.

High Tones, Tone Limit, Haptics Cutoff and Sound Cutoff do not show for this pad: it plays samples, not one pitch, and the 400 Hz limit is fixed. Play DualSense Haptics on This Controller and its Haptics Gain show for it, off by default.

No Flydigi pad was run with this build. The grip stream follows ApexSenseBridge, which drives the same grips.

---

## DualSense headset jack

A DualSense or DualSense Edge adds these rows under the Audio card's **More**. Audio Buffer Length appears only over Bluetooth.

| Control | What it does |
|---|---|
| Headphone Volume | Hardware volume of the pad's headset jack, 0–100%. Written into the pad's firmware register, so it holds with no app in the loop. The **Raise Headphone Volume** and **Lower Headphone Volume** macro actions step the same setting by 10% each. |
| Audio Buffer Length | The Bluetooth audio buffer, 16 to 255, default 48. One buffer carries the speaker, the haptics, and the microphone together, so it is not a speaker knob on its own. Lower is less delay and more dropouts. A change takes effect a few seconds later. |
| Output Path | Where the pad plays its audio: Default, Headphones (Stereo), Headphones (Mono), Headphones + Speaker, Speaker Only, Follow Headphone Jack. |

Headphones + Speaker plays mono on the headset side, a firmware limit. Over Bluetooth that mode plays through the headphones only. Follow Headphone Jack switches to headphones when something is plugged in and back to the speaker when unplugged. PadForge reads the jack state from the pad itself whenever the slot has audio to play, over USB or Bluetooth, so the switch works with or without a virtual DualSense on the slot.

A DualShock 4 on Bluetooth gets Headphone Volume and Output Path as well, described under [DualShock 4 headset jack](#dualshock-4-headset-jack). A DualShock 4 on USB gets Output Path alone, described under [DualShock 4 on USB](#dualshock-4-on-usb).

When PadForge stops mapping a Sony pad, when the engine stops and when PadForge closes, it puts back what it changed. A pad it moved off its headphone path returns to it, and a DualSense whose Headphone Volume it lowered returns to full. Switching **Output Path** from an explicit choice back to **Default** does the same for a DualSense. Windows audio to the pad then keeps playing through the jack.

### A DualSense on Bluetooth and USB at once

Plug a cable into a DualSense that is already paired over Bluetooth and the pad holds both links for a while. Its firmware mutes the USB audio interface in both directions while the Bluetooth link stands: the speaker endpoint still shows up in Windows and plays without error, and nothing comes out. When PadForge builds the wired audio path for such a pad it drops the stale Bluetooth link itself, once per plug-in, so the speaker plays. Input had already moved to USB. This finishes the switch for audio.

The drop runs once for each time you plug the cable in. If you re-link Bluetooth on purpose while the cable stays in, PadForge leaves that link alone until the next unplug. A pad that was never on Bluetooth is unaffected. The fix was verified end to end on a DualSense: the dual state formed live, the drop fired within five seconds, and the mirror measured on the pad's own microphone at the same level as a USB-only pad.

---

## DualShock 4 headset jack

A DualShock 4 on Bluetooth gets two of the DualSense's rows under **More**, Headphone Volume and Output Path, and they work the same way. Its stream plays on the built-in speaker or on the headphone jack, never both at once, so Output Path leaves Headphones + Speaker out of its list. Audio Buffer Length stays DualSense-only, since the DualShock 4 has no such setting.

| Output Path | Where a DualShock 4 plays |
|---|---|
| Default | The built-in speaker, in mono, as in 5.1.0 and earlier |
| Headphones (Stereo) | The headphone jack, in stereo, with the speaker muted |
| Headphones (Mono) | The headphone jack, the same sound in both ears, with the speaker muted |
| Speaker Only | The built-in speaker, in mono, with the jack muted |
| Follow Headphone Jack | Headphones (Stereo) while something is plugged in and Speaker Only while nothing is. Default until PadForge has read the jack once |

Headphone Volume sets the jack's level from 0 to 100%, and the **Raise Headphone Volume** and **Lower Headphone Volume** macro actions step it by 10%. PadForge reads the jack from the pad's own reports, so Follow Headphone Jack works with or without a virtual controller on the slot.

A headset microphone plugged into the jack works too. When the slot's virtual controller carries audio, the microphone becomes that virtual controller's microphone in Windows, so a game or chat app records from it, and [Voice Macros](voice-macros.md) can listen to it as well. PadForge turns the controller's microphone on only while something records or listens, since an open microphone uses Bluetooth bandwidth.

The stream to the pad keeps running through quiet stretches instead of stopping two seconds after the last sound. It sends silence instead, as DS4-Sound-Link does, whose notes say a stop makes the controller pop and power down its headphone amplifier. It ends when nothing on the slot plays to the pad anymore: Mirror System Audio is off, no macro sound plays on the controller, and no virtual controller sends it audio.

---

## DualShock 4 on USB

The second-model DualShock 4 (CUH-ZCT2) on a cable and any DualShock 4 on Sony's USB wireless adapter play through a USB audio device that Windows lists as a headset. PadForge picks where that device's sound comes out. The first model (CUH-ZCT1) has no audio on a cable and never shows these rows.

**Output Path** is the only audio row a USB DualShock 4 shows. **Headphone Volume** is a Bluetooth row, because Windows keeps the level of the USB headset. **Audio Buffer Length** belongs to the DualSense.

| Output Path | Where a DualShock 4 on USB plays |
|---|---|
| Default | The built-in speaker while PadForge plays to the pad (the mirror, a macro sound or a virtual controller's audio), and the headphone jack the rest of the time |
| Headphones (Stereo) | The headphone jack, left and right |
| Headphones (Mono) | The headphone jack, the same sound in both ears |
| Headphones + Speaker | The built-in speaker and the jack at once, both in mono |
| Speaker Only | The built-in speaker, in mono |
| Follow Headphone Jack | Headphones (Stereo) while something is plugged in and Speaker Only while nothing is. Default until PadForge has read the jack once |

PadForge reads the jack from the pad's USB reports, so Follow Headphone Jack works with or without a virtual controller on the slot. A route that includes the speaker also turns the speaker volume on at its top level. The speaker plays at that one level, and Master Volume sets the level of macro sounds only.

Macro sounds skip a USB DualShock 4 on **Headphones (Stereo)** or **Headphones (Mono)** while nothing is plugged into its jack. They play on the system default output or another controller on the slot instead. On the other routes the pad takes them whether or not a headset is plugged in. The **Test** button plays on the selected pad whatever the jack reads.

Crossfeed runs on **Headphones (Stereo)** alone, and on Follow Headphone Jack while something is plugged in. The mono routes carry a mono mix.

This route has not been run on a wired pad or on the adapter yet. It follows the feature report a DualShock 4 owner found on a wired CUH-ZCT2, the Controllers Wiki's listing of it and the pad's USB descriptor.

---

## Crossfeed, EQ, and limiter

![The Crossfeed, Parametric EQ and Limiter lines of the Audio card, the EQ open](../images/pad-audio-dsp.png)

The DualSense, DualSense Edge, and DualShock 4 get a short processing chain that runs on everything the slot plays, mirror audio and macro sounds alike, before it is encoded for the pad. Its three stages are lines that fold open at the foot of the Audio card: **Crossfeed**, **Parametric EQ** and **Limiter**, in the order they run. Pads that play sound as a haptic tone or as haptic samples, and the Wii Remote, do not get these lines. All three are per pad per slot, and every row has its own reset button.

### Crossfeed

Headphones hand each ear one channel and nothing of the other, which never happens with speakers and is part of why hard-panned game audio over the DualSense jack wears on you. Crossfeed mixes a little of each channel into the other, the way a room does. The picker carries the classic bs2b presets, each shown with the cutoff and feed it stores:

| Level | Cutoff, feed |
|---|---|
| Off | |
| Low, Medium, High | 360 Hz at 6.0 dB, 500 Hz at 4.5 dB, 700 Hz at 3.0 dB |
| Low (Easy), Medium (Easy), High (Easy) | 360 Hz at 8.4 dB, 500 Hz at 7.2 dB, 700 Hz at 6.0 dB. High (Easy) is the C. Moy setting. |
| Jan Meier | 650 Hz at 9.5 dB |
| bs2b Default | 700 Hz at 4.5 dB |
| Custom | Your own Cutoff (300 to 2000 Hz) and Feed (1.0 to 15.0 dB) on two sliders |

Cutoff is the crossover: below it the channels blend toward mono, above it they stay separated, so a lower cutoff crossfeeds less. Feed is how far below the direct sound the opposite channel arrives under the cutoff, so a higher feed crossfeeds less. The ranges are libbs2b's own.

Crossfeed only runs on a genuine stereo route. That means Output Path set to Default or Headphones (Stereo), or Follow Headphone Jack unless it has switched to the speaker. The mono headset paths and Speaker Only carry a mono mix, and crossfeed is skipped there rather than run over nothing. On a DualShock 4, whose Default is the mono speaker, it runs on Headphones (Stereo), and on Follow Headphone Jack while something is plugged in.

### Parametric EQ

Turn on **Parametric EQ** and a graphic EQ appears: a log-frequency curve from 20 Hz to 20 kHz with the summed response drawn across it and one handle per band. Drag a handle to move its frequency, and its gain on Peak and shelf bands. Roll the wheel over a handle to widen or narrow it (Q). Under the curve, each band has a row with an on switch, a type picker, and Frequency (Hz), Gain (dB), and Q boxes you can type into. Band types are Peak, Low Shelf, High Shelf, High Pass, Low Pass, and Notch. **Add Band** appends a 1 kHz peak, **Clear** removes them all, and the **Preamp** row sets the overall level before the bands, −30 to +12 dB.

For a correction matched to a specific pair of headphones, use AutoEq:

1. Open [autoeq.app](https://autoeq.app) and choose your headphone model.
2. Pick **Custom Parametric Eq** and download it. You get a `.txt`.
3. Back in PadForge, turn on **Parametric EQ**, click **Import from File…**, and pick that `.txt`.

The import replaces the bands and sets the preamp AutoEq ships (a negative value so the profile's boosts do not clip). A status line under the buttons says what it did, naming the band count, the preamp, and the file. **Import from Clipboard** does the same for a profile that arrived as text, from the AutoEq repo or a forum post.

Do not use AutoEq's Graphic Eq download. It carries no filter lines and cannot be imported. If you pick it, the status line says so and your current EQ is left alone, which is also what happens for anything else unreadable.

### Limiter

On by default, with a Ceiling slider, 5 to 100% of full scale, default 98%. The chain feeds the Bluetooth encoder or the USB audio output directly, so a band boosted by a few dB without a limiter clips there, and that clipping sounds far worse than the boost sounds better. Leave it on whenever any band is above 0 dB.

---

## Macro sounds

A [macro](../guides/macros.md) **Play Sound** action fans out to every sound sink the slot's assigned devices provide. A Sony pad or Wii Remote plays it through the speaker. A DualShock 4 on USB skips it on a headphone-only Output Path while nothing is plugged into the jack. A haptic-tone pad plays it as a vibrating tone, and a Steam Controller 2026 or a Flydigi Apex 6 Pro plays it on its grips. If the slot has no sound-capable device, the sound falls back to the PC's default output. When that output goes away, such as a headset you unplug, the sounds playing on it end, and the next one plays on the new default output.

One macro can reach several devices at once. Assign a DualSense and a Joy-Con to the same slot and a macro sound plays on both: the pad speaker and the Joy-Con tone.

Supported files for a macro's own sound: WAV, MP3, M4A, AAC, WMA, and FLAC, played through Windows' built-in codecs. A sound package can also carry OGG files, which play the same way. Anything bundled in a package plays like a loose file.

### Real speaker vs haptic tone

The two kinds of output sound very different.

**Real speaker (higher fidelity).** DualSense, DualSense Edge, and DualShock 4 play through their actual pad speaker. A DualShock 4 reaches its speaker over Bluetooth, on a cable (the second model) and on Sony's USB wireless adapter. The Wii Remote plays through its built-in speaker at a low sample rate, so expect beeps and short cues, not music or speech.

**Haptic tone (lower fidelity).** Joy-Con, Pro, Steam, Deck, and SInput pads have no speaker, only haptic actuators. PadForge reduces the sound to a single vibrating tone: one dominant pitch with a volume envelope. Beeps, alerts, and simple melodic cues come through. Speech and music do not. A haptic actuator plays one frequency at a time, so however many a pad has (one on a lone Joy-Con, two on a Pro or Steam Controller) it still plays that one mono tone. A combined Joy-Con pair plays it through both Joy-Cons, and while a game is rumbling, the tone follows the side the rumble drives: left motor plays the left Joy-Con, right motor the right, both or neither play both. Pick short, distinct sounds for these pads. A 2015 Steam Controller plays every tone at its full gain, +6 dB, the top of the range the pad takes.

**Haptic stream (the Steam Controller 2026 and the Flydigi Apex 6 Pro).** The sound itself goes to the grips, low-passed: at the Sound Cutoff you set on the Steam Controller, at 400 Hz on the Apex 6 Pro. Bass-heavy cues land as felt vibration. A high beep is filtered out. Raise the Sound Cutoff and the Steam Controller starts to be audible as a small speaker.

---

## Sound macros and packages on this card

Two more lines fold open at the foot of the Audio card.

- **Sound Macros.** The slot's sound macros, with their count at the end of the line. **New Sound Macro** creates one. Click a row to open that macro under [Macros & Menus](../guides/macros.md).
- **Sound Packages.** **Add Package…** registers an existing `.pfsounds` file. **Create Package…** bundles sound files you pick into a new `.pfsounds` file. **Remove** takes a package off the list without deleting the file.

A `.pfsounds` package travels with a shared profile. A macro that plays a packaged sound resolves on another PC once that PC has the same package file.

---

## Test, stop, and reset

**Test** and **Stop All Sounds** sit at the end of the Audio card's **More**.

| Button | What it does |
|---|---|
| Test | Plays a short test tone on the selected device only, so you can check one pad without firing the others on the slot. On a haptic pad it plays as a brief vibrating tone. On a Sony pad it plays only while the pad already has audio running: the mirror on, a sound macro on the slot, or a virtual controller with audio. |
| Stop All Sounds | Stops every macro sound playing on the slot. The mirror keeps running. |

Every setting row has its own reset button that returns just that setting to its default. The Audio card's header carries a **Reset All** button that clears the whole card for the selected device at once, the Crossfeed, Parametric EQ and Limiter lines included, and returns the slot-wide Master Volume to 100%.

---

## Limits

- **A first-model DualShock 4 (CUH-ZCT1) plays over Bluetooth only.** It has no audio on a cable. The second model on a cable and any DualShock 4 on Sony's USB wireless adapter play through their USB audio device, which Windows lists as a headset. Headphone Volume is a Bluetooth row, and the USB speaker plays at one level.
- **A DualShock 4 on Bluetooth streams while audio routes to it.** Its stream runs through silence for as long as the slot plays anything to it, which keeps its radio busy and draws on its battery. Turn Mirror System Audio off when you do not need it.
- **The mirror is endpoint-level, not per-app.** It mirrors a Windows output device, not one program's sound.
- **The pad speaker is small.** It suits voice, prompts, and effects more than music.
- **Haptic-tone pads render one pitch, not audio.** Joy-Con, Pro, Steam, Deck, and SInput pads reduce a sound to a single vibrating tone. Use them for beeps and short cues. Speech and music will not survive the trip.
- **An SInput pad on OpenPuck firmware plays no pitch.** Its motors take the tone's strength only.
- **The Steam Controller 2026 plays the stream on its grips only.** Its firmware does not play one on the actuators under the touchpads. PadForge's own sounds play below the Sound Cutoff, apart from the Test button's tone. The grips are a vibration channel, not a speaker.
- **The stream of 7.1.0 has run on a real Steam Controller 2026 over Bluetooth only.** Over the cable and the dongle it sends the reports of 4.4.0, which a user confirmed, at a steadier pace.
- **No Flydigi pad was run with this build.** The Apex 6 Pro's grip stream follows ApexSenseBridge, which drives the same grips.
- **A dual-connected DualSense needs the radio dropped.** The pad's own firmware mutes USB audio while a Bluetooth link stands. PadForge drops that link when it builds the wired audio path. A DualSense whose radio was dropped while the cable is in does not re-link on the PS button until you unplug it.
- **The Wii Remote speaker is low-rate.** Expect beeps and short cues, not clean playback.
- **Switch 2 controllers have no audio output here.** They get no Audio card.

---

## Related pages

- [Macros](../guides/macros.md): the Play Sound action and sound packages that feed the speaker.
- [Force Feedback](force-feedback.md): the rumble the slot receives from games. The slot's **Bass Shakers** card runs the opposite direction of this page: it routes that rumble to an audio output as low-frequency tones for a bass shaker or subwoofer.
- [Lighting](lighting.md): the other DualSense and DualShock 4 output feature.
- [Adaptive Triggers](adaptive-triggers.md): trigger feedback on the same pads.
- [Controller Slots](controller-slots.md): assign a DualSense or DualShock 4 to a slot.
- [Devices](devices.md): confirm the pad and its connection (USB or Bluetooth).
- [Remote Link](../guides/remote-link.md): send the pad speaker audio to a pad on another PC.
- [Steam Controller Haptics Internals](../reference/steam-controller-haptics-internals.md): the stream's protocol and its timing.
- [Controller Audio Internals](../reference/controller-audio-internals.md): the sinks, the tone encoders and the DSP chain.

---

*Last updated for PadForge 7.1.0.*
