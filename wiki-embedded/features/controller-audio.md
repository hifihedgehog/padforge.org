# Controller Audio

*Hear your computer's sound and the sounds of your macros on a controller: from its speaker or its headphone jack, or as vibration on a controller that has no speaker.*

![The Audio card under Lights & Sound for a DualSense, with Master Volume, the mirror switch, and the lines Crossfeed, Parametric EQ, Limiter, Sound Macros and Sound Packages](../images/controller-audio-card.webp)

Open the controller's page and go to **Lights & Sound**. The **Audio** card belongs to the device picked under **Driven by**, and every device keeps its own settings. **Master Volume** is the exception. It counts for all devices of the virtual controller.

Two kinds of sound can play there: what your computer plays to the virtual PlayStation controller at the cable, and what your [macros](../guides/macros.md) play.

---

## The computer's sound

The Pi hears your computer only through a virtual controller that has a sound card. Three PlayStation presets have one:

- **DualSense (PS5): Full**, which a new PlayStation controller gets
- **DualSense Edge (PS5): Full**
- **DualShock 4 v2 (CUH-ZCT2): Full**

With every other preset or controller type, no sound of the computer reaches the Pi. [Virtual Controllers](virtual-controllers.md) explains how to change the preset and which types can stand beside it.

To play the computer's sound on the controller:

1. Give the virtual controller one of the three presets.
2. On the computer, open the sound settings and pick the controller as the output. The entry carries the controller's name, such as DualSense Wireless Controller.

The sound now plays on the DualSense, DualSense Edge and DualShock 4 controllers assigned to that virtual controller. Only a [first-model DualShock 4 on a cable](#when-the-card-shows) stays silent. There is no switch to turn on, and the volume you set on the computer counts. If one of them is assigned to several virtual controllers with sound, it plays the sound of the first one.

Any other controller needs the [mirror](#mirror-a-windows-audio-output). The haptics that a game plays to a DualSense come in over the same sound card. [Force Feedback](force-feedback.md#dualsense-haptics-played-as-audio) says who feels them.

The same three presets have a microphone, which your computer lists as an input. It is the microphone of a DualSense, or of a headset in the jack of a DualShock 4. A DualSense goes first when both are assigned.

---

## When the card shows

The card shows for a device that can play sound in one of these ways.

| Device | What it plays |
|---|---|
| DualSense, DualSense Edge | The sound itself, on a cable or over Bluetooth |
| DualShock 4 | The sound itself, over Bluetooth, on Sony's USB wireless adapter, or on a cable if it is the second model (CUH-ZCT2) |
| Wii Remote | The sound itself at a very low quality, from its built-in speaker |
| Steam Controller 2026, Flydigi Apex 6 Pro | The low part of the sound, as vibration |
| Joy-Con, Switch Pro Controller, Steam Controller (2015), SInput controllers such as the ProGCC and the GC Ultimate | One tone at a time, as vibration |

A first-model DualShock 4 (CUH-ZCT1) has no sound on a cable. Its card says "PadForge has no path to a speaker on the selected device over this connection. Macro sounds for this pad play on the system default output." That output is [the Pi's own](#macro-sounds).

Switch 2 controllers have no **Audio** card, since no known method plays a tone on them.

---

## Mirror the computer's sound {#mirror-a-windows-audio-output}

**Mirror System Audio to the Controller Speaker** plays the computer's sound on the selected device, whichever virtual controller it came in on. It is off by default. Turn it on for:

- a Wii Remote
- a controller that plays sound as vibration
- a PlayStation controller that is assigned to another virtual controller than the one your computer plays to

A PlayStation controller on the virtual controller your computer plays to has the sound already. The mirror does not play it a second time.

| Control | What it does |
|---|---|
| **Master Volume** | 0 to 100%, default 100%. On a DualSense and a DualSense Edge it sets the built-in speaker. On a controller that vibrates it sets everything. On a DualShock 4, a Wii Remote and the Pi's own output it sets macro sounds alone. |
| **Mirror System Audio to the Controller Speaker** | One switch for each device, off by default. |
| **Mirror Source** | Under **More**. **System Default** is your computer's sound, and the Pi has no other source. A source that came with settings from a PC stands there as **(Unavailable Device)**, and the mirror stays silent until you pick **System Default**. |

The mirror adds up what the computer plays to all virtual controllers. The Pi's own sounds are not in it, and neither is the sound of [Remote Play](remote-play.md). To hear one program alone, pick the controller as the output of that program in your computer's sound settings and leave the rest where it is.

---

## Haptic pad controls

A controller that plays sound as vibration has more rows under **More**. They decide when it buzzes and how high its tones go.

### Play Mirrored Audio

This is when the mirror plays on the controller. You can set it while the mirror is on. Macro sounds play in every mode.

| Setting | The mirror plays |
|---|---|
| **Always** | The whole time. This is the default. |
| **While an Input Is Held** | While you hold the input set as **Engage Input**. Pick it from the list, or press the record button and then the input. Without one, the mirror plays the whole time. |
| **While the Game Rumbles** | While the game makes the virtual controller rumble. A game's haptics on a virtual DualSense count too. |

In the last two modes **Release Delay** lets the mirror play on for a moment, so that a tone does not break off. The default is 500 ms and the longest is 10,000 ms.

### High Tones

This is what happens to pitches above **Tone Limit**. It counts for the mirror, for macro sounds and for the test tone.

| Setting | Pitches above the limit |
|---|---|
| **Off** | Play as they are. This is the default. |
| **Cut Them Off** | Are silent |
| **Fold Them Down an Octave** | Drop by octaves until they are under the limit |

**Tone Limit** goes from 100 to 1300 Hz. The default of 800 Hz keeps the rumble of engines and impacts and catches high beeps. A Flydigi Apex 6 Pro and a Steam Controller 2026 have neither row.

### Play DualSense Haptics on This Controller

A game can send haptics to a virtual DualSense as sound. This switch plays them on the controller's own actuators. It is on by default for a Steam Controller 2026 and off for every other controller. While it is off, you feel them as [rumble](force-feedback.md#dualsense-haptics-played-as-audio). **Haptics Gain** appears with the switch, from 25 to 300%, default 100%.

A controller that plays one tone at a time only comes close to what the game sends. A Steam Controller 2026 and a Flydigi Apex 6 Pro play the haptics themselves.

On a Steam Controller 2026, **Haptics Cutoff** appears with the switch too. It holds back the part of a game's haptics above this frequency. The range is 60 to 3600 Hz. At the default of 3600 Hz they play whole. Lower it if you hear the grips more than you feel them.

### Sound Cutoff {#actuator-low-pass-cutoff}

This row shows only for a Steam Controller 2026. It counts for the mirror and for macro sounds. Sound above this frequency is held back, so the grips vibrate and do not play audibly. The range is 60 to 1000 Hz and the default 250 Hz. Raise it for sharper detail, and lower it if you hear the grips.

---

## Steam Controller 2026 grips {#steam-controller-2026-over-usb-or-the-dongle}

This controller takes one stream of sound for its two grips, on a cable, on its dongle and over Bluetooth. PadForge mixes everything into it that there is to feel, so nothing silences anything else:

- the mirror and macro sounds. Bass, engines and impacts come through as vibration.
- a game's [haptics](force-feedback.md#dualsense-haptics-played-as-audio)
- a game's rumble, while [**Steady Rumble**](force-feedback.md#rumble-settings) is on
- [trigger effects](adaptive-triggers.md#steam-controller-of-2026)

The left side plays in the left grip and the right side in the right one. Above **Sound Cutoff** and **Haptics Cutoff** the sound falls off by 24 dB per octave.

The stream starts with the first thing to feel and stops ten seconds after the last one. **Test** adds a tone of 880 Hz for 350 ms, which skips the cutoffs.

A controller that turns the stream down plays one tone at a time, like a Joy-Con, and its own rumble. So does one that is connected to a [linked PC](../guides/remote-link.md).

---

## Flydigi Apex 6 Pro grips

The grips of an Apex 6 Pro take the sound itself up to 400 Hz. That limit is fixed. The left channel plays in the left grip and the right channel in the right one. A grip that plays sound leaves out the rumble. The controller's own rumble returns five seconds after the last sound, and until then the grips play it as [tones](flydigi-apex.md#rumble). **Test** plays its tone at 400 Hz.

A plain Apex 6 has no such grips and no **Audio** card. [Flydigi Apex Controllers](flydigi-apex.md) covers the rest of these controllers.

---

## DualSense headset jack

A DualSense and a DualSense Edge have these rows under **More**.

| Row | What it does |
|---|---|
| **Headphone Volume** | The level of the jack, 0 to 100%, default 100%. The controller stores it. The macro steps **Raise Headphone Volume** and **Lower Headphone Volume** change it by 10 at a time, for every device of the virtual controller. |
| **Audio Buffer Length** | Over Bluetooth only. From 16 to 255, default 48. One buffer serves the speaker, the haptics and the microphone. A lower value means less delay and more dropouts. A DualSense on a Windows PC measured about 223 ms of delay at 255, 110 ms at 64 and 70 ms at 32, and at 16 the sound broke up often. |
| **Output Path** | Where the sound plays. |

A DualShock 4 has **Output Path** as well, with small differences.

| Output Path | DualSense, DualSense Edge | DualShock 4 over Bluetooth | DualShock 4 on USB |
|---|---|---|---|
| **Default** | The speaker | The speaker | The speaker |
| **Headphones (Stereo)** | The jack, left and right | The jack, left and right | The jack, left and right |
| **Headphones (Mono)** | The jack, the same in both ears | The jack, the same in both ears | The jack, the same in both ears |
| **Headphones + Speaker** | Both, in mono. Over Bluetooth the headphones alone | Not offered | Both, in mono |
| **Speaker Only** | The speaker | The speaker | The speaker |
| **Follow Headphone Jack** | The jack in stereo while something is plugged in, the speaker while nothing is | The same | The same |

**Follow Headphone Jack** reads the jack from the controller itself. Until the first reading it works as **Default**.

### A DualSense on Bluetooth and USB at once

Plug a cable into a DualSense that is connected over Bluetooth, and it holds both connections for a while. As long as Bluetooth stands, the controller keeps the sound on the cable silent. PadForge therefore ends the Bluetooth connection once each time you plug in the cable, if the controller has sound to play. If you connect Bluetooth again while the cable is in, PadForge leaves it alone until the next time.

---

## DualShock 4 headset jack

Over Bluetooth a DualShock 4 has **Headphone Volume** and **Output Path**, as the DualSense does. It plays on the speaker or on the jack and never on both.

The microphone of a headset in that jack can be the virtual controller's microphone, and [Voice Macros](voice-macros.md) can listen to it. PadForge turns it on only while the computer records or a voice macro listens, because an open microphone takes up Bluetooth.

The sound connection to a DualShock 4 does not pause when nothing plays. It sends silence as long as the mirror is on, a macro of the virtual controller has a sound, or the virtual controller has a sound card. That costs battery.

---

## DualShock 4 on USB

A second-model DualShock 4 (CUH-ZCT2) on a cable, and any DualShock 4 on Sony's USB wireless adapter, has **Output Path** as its only row of these three. The speaker always plays at its top level there.

Macro sounds skip this controller on **Headphones (Stereo)** and **Headphones (Mono)** while nothing is plugged into its jack. They go to another device of the virtual controller, or to the Pi's own output if there is none.

---

## Crossfeed, EQ, and limiter

These three lines are at the foot of the card for a DualSense, a DualSense Edge and a DualShock 4. They work in this order on everything the controller plays.

![The Parametric EQ line, open. Preamp stands over a curve with a handle for each of six bands. The rows of the bands and the buttons Add Band, Import from File…, Import from Clipboard and Clear are below](../images/controller-audio-eq.webp)

### Crossfeed

Over headphones each ear hears one channel alone. Crossfeed mixes a little of each channel into the other, as a room does with loudspeakers. It is **Off** by default.

| Level | Cutoff and feed |
|---|---|
| **Low**, **Medium**, **High** | 360 Hz at 6.0 dB, 500 Hz at 4.5 dB, 700 Hz at 3.0 dB |
| **Low (Easy)**, **Medium (Easy)**, **High (Easy)** | 360 Hz at 8.4 dB, 500 Hz at 7.2 dB, 700 Hz at 6.0 dB |
| **Jan Meier** | 650 Hz at 9.5 dB |
| **bs2b Default** | 700 Hz at 4.5 dB |
| **Custom** | Your own **Cutoff**, 300 to 2000 Hz, and **Feed**, 1.0 to 15.0 dB |

The channels blend below the cutoff, so a lower cutoff blends less. The feed says how much quieter the other channel arrives, so a higher feed blends less too.

Crossfeed works only where the sound is in stereo. That is **Headphones (Stereo)**, and **Follow Headphone Jack** while something is plugged in.

### Parametric EQ

Turn on the switch on the line, then open it. The curve runs from 20 Hz to 20 kHz and has a handle for each band.

- Drag a handle to change its frequency, and its gain on a **Peak**, **Low Shelf** or **High Shelf** band. Turn the mouse wheel over it to change its Q.
- Under the curve, every band has a row with the check box **On**, a **Type**, **Frequency (Hz)**, **Gain (dB)** and **Q**. The other types are **High Pass**, **Low Pass** and **Notch**.
- **Add Band** adds a peak at 1 kHz. **Clear** removes all bands.
- **Preamp** sets the level before the bands, from 30 dB down to 12 dB up.

For a correction that fits your headphones:

1. Open `autoeq.app` on your computer and choose the model of your headphones.
2. Pick **Custom Parametric Eq** and download it. You get a `.txt` file. The Graphic Eq download does not work.
3. In PadForge, turn on **Parametric EQ**, open it, click **Import from File…** and pick that file.

The import replaces the bands and sets the preamp. The line under the buttons says what it did. If it finds nothing to import, your EQ stays as it was.

**Import from Clipboard** does the same for a profile you copied as text, from a forum post for example. It opens a window. Paste the text there and click **Import**.

### Limiter

The limiter is on by default and holds the sound under its **Ceiling**, 5 to 100%, default 98%. Leave it on while a band is boosted. Without it, a boosted band distorts.

---

## Macro sounds

A macro's **Play Sound** step plays on every device of the virtual controller that can play sound, so a DualSense and a Joy-Con both play it. If no device can, it plays on the Pi's own output, such as a display with speakers or a USB sound card. PadForge picks that output itself. While the Pi has none, those sounds play nowhere. One that you plug in later is found within 10 seconds.

**Browse…** on the step takes `.wav`, `.mp3`, `.m4a`, `.aac`, `.wma`, `.flac` and `.ogg` files from the computer or phone you use the page on, and copies them to the Pi. A file with more than two channels does not play. A sound plays for up to 5 minutes and 49 seconds.

When a PlayStation controller has just connected, PadForge first opens its sound connection. A macro sound that comes before that is not played.

### Real speaker vs haptic tone

A DualSense, a DualSense Edge and a DualShock 4 play the sound itself. A Wii Remote does too, but at 2,000 samples a second. That is enough for beeps and short cues and too little for speech or music.

Joy-Con, the Switch Pro Controller, the Steam Controller (2015) and SInput controllers have no speaker. PadForge finds the strongest pitch in the sound and plays that one tone, as loud as the sound is. Beeps and simple melodies come through. Speech and music do not. A pair of Joy-Cons plays the tone on both sides. While a game rumbles on one side alone, the tone plays on that side.

A Steam Controller 2026 and a Flydigi Apex 6 Pro play the low part of the sound itself. You feel a deep sound, and a high beep is filtered out.

---

## Sound macros and packages on this card

- **Sound Macros** lists the macros of this virtual controller that play a sound. **New Sound Macro** makes one and opens it under **Macros & Menus**. Click a row to open its macro there.
- **Sound Packages** are files that hold many sounds. **Add Package…** copies a `.pfsounds` file to the Pi. **Create Package…** makes one from sound files you pick, keeps it on the Pi and downloads a copy in your browser. **Remove** takes a package off the list, and its file leaves the Pi the next time PadForge starts.

A [shared profile](../guides/profiles.md) carries the packages its macros use. It does not carry a sound file that you picked for a step by itself.

---

## Test, stop, and reset

| Button | What it does |
|---|---|
| **Test** | Under **More**. Plays a short tone on the selected device alone. A PlayStation controller plays it only if the mirror is on, a macro of the virtual controller has a sound, or the virtual controller has a sound card. |
| **Stop All Sounds** | Under **More**. Stops all macro sounds of the virtual controller. The mirror plays on. |
| **Reset All** | At the top of the card. Sets everything on the card back for the selected device, and **Master Volume** to 100% for all of them. Every setting also has a reset button of its own. |

---

## Limits

- While other work keeps the Pi busy, sound over Bluetooth can have gaps.
- An SInput controller with OpenPuck firmware plays no pitch. It buzzes as loud as the sound is.
- The speaker in a controller is small. It suits effects and voices more than music.

---

## What has been tried

The computer's sound, the mirror, macro sounds, haptics, the jack and the three sound lines have run on a Raspberry Pi 400 with stand-ins, programs that send and take what the real controllers are documented to. A Linux system stood in for the computer. A Windows 11 PC has played haptics to the Pi over the cable, and no other sound from one has been checked. Nobody has heard a Pi on a real controller, a display or a real sound card. The sound of a DualShock 4 on USB has not been tried at all.

The haptics work on a real Steam Controller 2026 over Bluetooth with PadForge 7.1.0 for Windows, each channel in its own grip. At a Raspberry Pi they have run with a stand-in for the controller on its cable, and not over Bluetooth yet.

---

## Related pages

- [Macros](../guides/macros.md): the **Play Sound** step and what starts it.
- [Force Feedback](force-feedback.md): rumble, and vibration from the computer's sound.
- [Bass Shakers](bass-shakers.md): a game's rumble as low tones on a sound output of the Pi.
- [Voice Macros](voice-macros.md): a phrase that starts a macro, heard by a controller's microphone.
- [Virtual Controllers](virtual-controllers.md): the presets with a sound card.

---

*Last updated for PadForge Embedded 7.1.0.*
