# Bass Shakers

*The Bass Shakers card routes the game rumble and force feedback a virtual
controller receives to an audio output as low-frequency tones, for bass
shakers and subwoofers.*

<!-- SCREENSHOT: pad-bass-shakers -->
![The Bass Shakers card with its More open on the four voices](../images/pad-bass-shakers.png)

The **Bass Shakers** card is the last card in the **Rumble & Haptics** section
of a controller's page. Its settings belong to the whole controller, not to a
device, so its chip reads **Whole controller**. It works with Xbox, DualShock 3, DualShock 4, DualSense,
and Nintendo Switch Pro virtual controllers, plus Extended virtual controllers
with force feedback, from the preset or from the **Force Feedback** switch under **Customize**. It also works with the Steam Deck Controller (Composite), the SInput Gamepad, the Joypad-OS Steam Input Gamepad, the Joy-Con presets, their charging grips and the N64 Controller presets. Game feedback and Test Rumble play through the audio output. Macro rumble stays on the controller.

A game that supports the DualSense's haptics over USB plays them through the
controller's audio rather than as rumble. On a **DualSense (PS5): Full** or
**DualSense Edge (PS5): Full** virtual controller, **Low Motor** follows the
loudness of the left haptic channel and **High Motor** the right, so those
games reach the shaker too.

---

## The card

**Route Rumble to an Audio Output** is on the card. The rest are under its
**More** row, with the four voices and the shaker check after them.

| Control | What it does |
| --- | --- |
| **Route Rumble to an Audio Output** | Plays the game rumble and force feedback this virtual controller receives as low-frequency tones on the selected audio output. Turning it off keeps every setting. |
| **Output Device** | The playback device that receives the rumble tones. System Default follows the Windows default playback device. If the selected device disappears, audio stays off until it returns. |
| **Channel Mode** | **Mono (All Channels)** plays every voice on both channels of the stereo stream. **Controller Stereo** splits them like the controller: low motor and left trigger on the left channel, high motor and right trigger on the right. |
| **Master Gain** | Overall loudness applied after each voice’s own gain. Keep headroom so the four voices do not clip when they play together. |
| **Minimum Output** | The strength every voice starts at as soon as its motor gets any rumble, 0–50%. Weak rumble moves a gamepad's light motors but not the weight in a shaker. Raise this until weak rumble moves your shaker. **Test** plays the weakest rumble on the low motor's voice for 1.5 seconds, so you can find the value with no game running. No voice plays louder than the gains you set, so full rumble stays as it is. With Master Gain at 30%, raising the minimum past 30% changes nothing. 0% is off. |
| **Response Curve** | How a voice grows from the weakest rumble to the strongest, 0.20–1.00. 1.00 is a straight line. Lower values make weak and medium rumble stronger and leave full rumble as it is. At 0.50, 10% rumble plays as strong as 32% does on the straight line. |

A minimum plays for as long as the game sends any rumble at all, and silence
stays silent. On a virtual wheel the game's steering force counts as rumble,
and so do its spring, damper, inertia and friction effects. The shaker keeps
playing while the game runs one, even with the wheel at rest. The haptics a
game sends as DualSense sound fade out over up to 0.17 seconds, and the
minimum lasts as long.

A status line under the Output Device picker reads "Audio output is not running." while
the routing is off, "Playing to {device}." while it runs, and warns when
the selected output device is unavailable. Bluetooth audio devices add
noticeable latency, and the card says so under the picker.

---

## Voices

Four feedback channels each get their own row: **Low Motor**,
**High Motor**, **Left Trigger**, and **Right Trigger**.

| Per-voice control | What it does |
| --- | --- |
| Enable | Plays this feedback channel as a tone. Gain and frequency stay set while it is off. |
| Frequency | Tone frequency for this channel, 20–120 Hz. |
| Gain | Loudness of this channel before master gain. |
| Level meter | Live bar showing the game feedback this channel receives, before its gain and Master Gain. **Test** and **Frequency Sweep** do not move it. |
| **Test** | Plays this channel’s tone for 1.5 seconds at its set gain. |

Default frequencies: 40 Hz low motor, 80 Hz high motor, 60 Hz on both
triggers. Every voice starts enabled at 100% gain. Master Gain starts at
50%.

---

## Frequency Sweep

Under **Check the Shakers**, **Frequency Sweep** sweeps a tone from 20 to 120 Hz over eight seconds on
the low motor routing. Note where your shaker responds strongest and set
the voice frequencies there. **Stop** ends a running test or sweep.

---

## Reset controls

The enable, output device, channel mode, master gain, minimum output and
response curve rows each carry a reset button, and each voice row carries one that restores that voice to
enabled, 100% gain, and its default frequency. The card's
header carries a **Reset All** (**Reset Rumble to Audio**) that returns the output device, channel mode,
master gain, minimum output, response curve and all four voices to their defaults. It leaves the routing
toggle as you set it, since the enable row has its own reset.

---

## Related pages

- [Force Feedback](force-feedback.md) covers rumble on the physical pad,
  including audio-bass-driven rumble (the opposite direction: audio into
  motors).
- [Controller Audio](controller-audio.md) covers the controller's own
  speaker and haptic-tone audio.

---

*Last updated for PadForge 7.1.0.*
