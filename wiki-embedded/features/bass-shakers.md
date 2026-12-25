# Bass Shakers

*Feel a game's rumble and force feedback through bass shakers or a subwoofer connected to the Pi.*

PadForge turns the strength of the rumble into low tones, between 20 and 120 Hz, and plays them on one of the Pi's sound outputs. The shaker's amplifier plugs into that output. Your computer needs no setting for it.

![The Bass Shakers card with its switch on and More open: the output device, the gains, and a row for each of the four voices](../images/bass-shakers-card.webp)

To find it, open the controller's page and go to **Rumble & Haptics**. **Bass Shakers** is the last card. Its settings belong to the virtual controller and not to one of your devices, so its chip reads **Whole controller**.

**Xbox**, **PlayStation** and **Nintendo** virtual controllers always have the card. An **Extended** one has it when it takes [force feedback](force-feedback.md#extended-force-feedback) or rumble, and a new one does. **Keyboard + Mouse** and **MIDI** have none.

These play on the shaker:

- The rumble and force feedback that the game sends to this virtual controller. The gains on the Force Feedback card do not change them here.
- **Test Rumble** and the motors' **Test** buttons on the cards above, so you can try the shaker without a game.
- The haptics of DualSense games. Such a game plays them to the controller as sound and sends no rumble. On a **DualSense (PS5): Full** or **DualSense Edge (PS5): Full** virtual controller, **Low Motor** follows the loudness of the left haptic channel and **High Motor** the right.

Rumble that PadForge adds itself stays on the controller, such as that of macros, [Audio Rumble](force-feedback.md#audio-rumble), [Steering Angle Rumble](force-feedback.md#steering-angle-rumble), [Constant Force](force-feedback.md#constant-force) and [Trigger Routing](force-feedback.md#trigger-routing).

## Connect a shaker

Plug the amplifier into one of these:

- a USB sound adapter in a USB port of the Pi
- the headphone jack of a Raspberry Pi 4 Model B, the only one of the five boards that has a jack
- a display or a receiver on one of the Pi's HDMI ports

The Pi plays to no Bluetooth speaker.

## The card

**Route Rumble to an Audio Output** turns the shakers on. It is off by default. Turning it off keeps every setting. The rest is under **More** and can be changed while the switch is on.

| Control | Range | Default | What it does |
| --- | --- | --- | --- |
| **Output Device** | The Pi's sound outputs | **System Default** | The output the tones play on |
| **Channel Mode** | **Mono (All Channels)** or **Controller Stereo** | **Mono (All Channels)** | Mono plays every tone on both sides. Controller Stereo plays the low motor and the left trigger on the left, the high motor and the right trigger on the right. |
| **Master Gain** | 0 to 100% | 50% | Loudness of all four voices, on top of each voice's own gain. At 100% one voice reaches a quarter of the output's full level, so the four together never clip. Set the rest at the amplifier. |
| **Minimum Output** | 0 to 50% | 0% | How strong the weakest rumble plays. See [Weak rumble](#weak-rumble). |
| **Response Curve** | 0.20 to 1.00 | 1.00 | How the tones grow from weak rumble to strong. See [Weak rumble](#weak-rumble). |

### Output Device

An output's name begins with that of its sound card. `vc4-hdmi-0` and `vc4-hdmi-1` are the two HDMI ports, and `bcm2835 Headphones` is the jack. A USB adapter has the name its maker gave it. Plug in an adapter or a display and open the list again to see it.

**System Default** is the first of the outputs that works. A display or the jack can come before a USB adapter, so pick the adapter by its name.

The line under the picker says how it stands:

| Line | Meaning |
| --- | --- |
| *Audio output is not running.* | The switch is off, or PadForge's engine is stopped. |
| *Playing to* and a name | The tones go to that output. |
| *The selected output device is unavailable. Audio stays off until it returns.* | The output you picked is gone, for example because its adapter or display was unplugged, and the list shows it as **(Unavailable Device)**. PadForge looks for it every five seconds and plays on no other output in the meantime. |
| *This device has no sound output. Connect a display with speakers or a USB sound adapter.* | The Pi has no output at all. |

Several virtual controllers can use one output, and so can the sounds of your [macros](../guides/macros.md). PadForge mixes them.

### Weak rumble

A shaker may not move at a weak signal, and the weak rumble of a game is then lost on it. Two settings bring it back.

**Minimum Output** is the strength at which the weakest rumble plays. Press the **Test** beside it, which plays the weakest rumble a controller can receive on the **Low Motor** voice for 1.5 seconds. Raise the setting until the shaker moves. At 0% you hear next to nothing. Full rumble stays as it was, because no tone plays louder than your gains allow.

**Response Curve** at 1.00 is a straight line. A lower number makes weak and medium rumble stronger and leaves full rumble as it is. At 0.50, a quarter of full rumble plays as half.

## Voices

A voice is the tone of one motor. Each of the four has two rows, one for its frequency and one for its gain.

| Voice | What it plays | Default frequency |
| --- | --- | --- |
| **Low Motor** | The heavy motor on a controller's left side | 40 Hz |
| **High Motor** | The light motor on its right side | 80 Hz |
| **Left Trigger** and **Right Trigger** | The motors in the triggers of an Xbox controller | 60 Hz |

A wheel's or a flight stick's force feedback plays on **Low Motor** and **High Motor**, divided by the direction the game gives each force. A game's trigger rumble reaches the Pi only through [certain Xbox virtual controllers](impulse-triggers.md#where-trigger-rumble-comes-from).

| Control | What it does |
| --- | --- |
| Check box | Plays this voice. All four are checked at first. A cleared voice is silent, its **Test** included, and keeps its frequency and gain. |
| **Frequency** | The pitch of the tone, 20 to 120 Hz. |
| **Test** | Plays the voice at full rumble for 1.5 seconds. |
| **Gain** | Loudness of this voice before **Master Gain**, 0 to 100%. The default is 100%. |
| Bar | The rumble this voice receives, before the gains. **Test** and **Frequency Sweep** do not move it. |

## Frequency Sweep

Every shaker has a frequency at which it shakes hardest. To find it, press **Frequency Sweep** beside **Check the Shakers**. A tone climbs from 20 to 120 Hz in eight seconds, which is 12.5 Hz each second. If the shaker is strongest after two seconds, that is 45 Hz. Set the voices near that frequency.

The sweep uses the **Low Motor** voice. It plays at that voice's gain, only on the left side in **Controller Stereo**, and not at all while **Low Motor** is cleared. **Stop** ends a test or a sweep.

## Reset controls

The switch, **Output Device**, **Channel Mode**, **Master Gain**, **Minimum Output** and **Response Curve** each have a reset button. The one on a voice's row checks the voice again and puts back 100% gain and the default frequency. **Reset All** at the top of the card resets everything but the switch.

## What has been tried

On a Raspberry Pi 400, **Test** and **Frequency Sweep** have played to a stand-in for a sound card. No amplifier and no shaker has been connected yet, and no game's rumble has been played this way.

## Related pages

- [Force Feedback](force-feedback.md): the rumble on the controller itself, and rumble made from sound.
- [Impulse Triggers](impulse-triggers.md): the motors in the triggers of an Xbox controller.
- [Controller Audio](controller-audio.md): sound on the controller's own speaker.

*Last updated for PadForge Embedded 7.0.0.*
