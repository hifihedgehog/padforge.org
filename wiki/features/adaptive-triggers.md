# Adaptive Triggers

*Per-trigger feedback effects for the DualSense, the Flydigi Apex and the Steam Controller 2026, with mode cards that preview each effect and track your live trigger pull.*

<!-- SCREENSHOT: pad-adaptive-triggers -->
![Adaptive Triggers card with a trigger's effect picker and its live graph](../images/pad-adaptive-triggers.png)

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

The **Adaptive Triggers** card sits in the **Rumble & Haptics** section of a controller's page. It follows the device picked in the **Driven by** row of the controller's header, the same way the [Lighting](lighting.md) card does, so its chip reads **This device**. It appears when that device is a DualSense or DualSense Edge, or one of the pads named below, and hides for anything else. On a slot with a DualSense plus an Xbox pad, the card hides while the Xbox pad is selected. Pick the DualSense in the Driven by row again and the card comes back.

A [Flydigi Apex](flydigi-apex.md) 4, 5 or 6 Pro gets the card too. An Apex 4 and 5 play the effects with their force triggers. An Apex 6 Pro's triggers vibrate and do not resist, so each effect plays as a vibration that follows what the effect does. The card title's tooltip says which. No Flydigi pad was run with this build.

A [Steam Controller 2026](#steam-controller-2026) gets the card too. Its triggers have no motors, so the grip on the same side plays each effect while you pull the trigger.

These settings drive the trigger when no game is writing to it. A game that programs the triggers itself writes through a separate path, and its effects override this card while it runs.

A [game mod made for DSX](game-mods.md) can set the triggers too. Its effects override this card until the mod's program exits, the mod resets the controller, or you click **Clear Mod Effects** on the [Devices](devices.md) page, and an orange line above the card names the program meanwhile. A game writing to the virtual DualSense still comes first. When the mod's effects end, this card's settings return, and a trigger with no setting of its own is released.

A macro's **Adaptive Trigger Effect** action can set the triggers as well (see [Game Telemetry](game-telemetry.md#adaptive-trigger-effect)). It comes after a game and a mod and before this card, and when its effect ends this card's settings return.

A DualSense holds its trigger program in firmware with no timeout, so an exiting game would otherwise leave its last effect loaded. After fifteen seconds with no packet from the game, PadForge sends a release frame that sets both triggers to Off and claims nothing else, and this card's effects load again. The triggers also let go when the pad leaves its virtual controller, when you delete that controller and when PadForge closes. Reconnecting the pad, or restarting PadForge, also reasserts this card: a configured effect reloads and Off ships a release.

---

## Effect modes

Each trigger, **Left Trigger** and **Right Trigger**, is a row of the card with its effect picker. Open the picker and click a mode's card. Seven modes:

| Mode | Feel |
|---|---|
| Off | No resistance. Trigger feels normal. |
| Feedback | Constant push-back from the start point to fully pressed. |
| Weapon | Soft pull into a firm click at the end point. Gun-trigger feel. |
| Vibration | Continuous buzz once you cross the start point. |
| Multiple-Position Feedback | Ratcheting force bumps inside the start-to-end range. Like clicking through detents. |
| Slope Feedback | Resistance ramps from light at the start point to full at the end point, then holds at peak. Bow-draw feel. |
| Multiple-Position Vibration | Short buzz bursts inside the start-to-end range. |

---

## Live preview

The open picker shows the mode cards in three columns. Each card names a mode and draws its own sparkline of the resistance or vibration shape across the full trigger pull. Left edge is released. Right edge is fully pressed. Nine faint ticks divide the pull into ten zones. The selected card reads ember.

While a trigger has an effect, the same graph stands beside its picker and redraws as you drag the Range, Strength, and Frequency sliders. It carries a marker line at the trigger's current pull position, and so does the selected card in the open picker. Squeeze the physical trigger and the marker slides in real time, so you can see where the effect starts against your actual pull.

The shapes are drawn in PadForge's ember accent color.

| Mode | Shape on the card |
|---|---|
| Off | Empty track |
| Feedback | Solid bar from start to the right edge |
| Weapon | Solid bar inside [start, end] with a click marker at the end |
| Vibration | Continuous sine wave from start onward |
| Multiple-Position Feedback | Alternating bumps inside [start, end] |
| Slope Feedback | Triangular ramp from start to end, held at peak past end |
| Multiple-Position Vibration | Stuttering sine bursts inside [start, end] |

---

## Per-trigger settings

Each trigger's three sliders sit under its row while it has an effect. They hide while the mode is Off. Range and Strength read in percent. PadForge stores each as the byte the trigger firmware takes, 0 to 255, and shows it as the nearest whole percent.

### Range (start and end)

A dual-thumb slider from 0% to 100%, with a box for each end. 0% is fully released. 100% is fully pressed. Start sets where the effect begins. End sets where it stops.

Some modes use only the start thumb. Feedback uses start. Vibration uses start. The preview draws both from the start to the end of the pull.

### Strength

A 0% to 100% slider for how hard the effect pushes back, or how strong the buzz is on the vibration modes. The default is 78% (the byte 200, firm but not maxed). Setting strength to 0 blanks the preview. Multiple-Position Feedback, Slope Feedback, and Multiple-Position Vibration then send Off. Feedback, Weapon, and Vibration send their effect with a zero force byte.

### Frequency (Hz)

A 0 to 255 slider. Vibration and Multiple-Position Vibration use it to set the buzz rate. The byte reaches the trigger firmware as written. Default is 10. PadForge's own impulse-trigger translation buzzes at 15.

Setting frequency to 0 in a vibration mode gives no buzz, and the preview hides the wave.

### Reset buttons

Every slider has its own reset button. Range snaps to 0% to 100%. Strength snaps to 78%. Frequency snaps to 10. The reset at the end of a trigger's row (**Reset Left Trigger**, **Reset Right Trigger**) clears every parameter on that trigger and sets the mode back to Off. **Reset All** on the card does that for both triggers.

---

## Steam Controller 2026

The triggers of a Steam Controller 2026 have no motors. PadForge plays each effect on the grip of the same side while you pull the trigger, the left trigger's on the left grip and the right trigger's on the right. That holds for a game's effects on a virtual DualSense, for a [game mod](game-mods.md)'s, for a macro's and for the ones you set on this card.

| What the effect does | What the grip plays |
|---|---|
| A resistance sets in | One click |
| You pull on against a resistance | A tick every twentieth of the travel, stronger the stronger the resistance is, and weaker on the way back |
| The trigger gives way, as at the end point of Weapon | One hard knock |
| The trigger vibrates, at 45 Hz or more | A vibration at that frequency |
| The trigger vibrates, below 45 Hz | That many separate blows a second |

A trigger you hold still plays nothing unless its effect vibrates. A game's galloping and machine effects keep their own rhythm.

**Trigger Effect Strength**, the first row of the card, sets how strongly the grips play all of this, a game's effects included. It goes from 0 to 100% and starts at 50%. At 0% the grips play no trigger effects. **Reset All** on the card returns it to 50%.

![The Adaptive Triggers card of a Steam Controller 2026, with Trigger Effect Strength over the effects](../images/pad-triggers-steam-grips.png)

The effects go out in the stream that [Steam Controller 2026 grips](controller-audio.md#steam-controller-2026-grips) describes, beside the game's haptics and its rumble. A pad that does not take the stream plays no trigger effects. The trigger rumble of an Xbox game reaches the grips when [Fold Trigger Rumble into Main Motors](force-feedback.md#rumble-settings) is on.

The Weapon effect ran on a real Steam Controller 2026 over Bluetooth with PadForge 7.1.0, with its click, its ticks and its knock. The other effects have run in tests only.

---

## GameCube preset

Each trigger's row carries a **GameCube** button at its end. It stays visible whatever the trigger's mode, so you can find it first.

1. Click **GameCube** on the trigger's row.
2. The Range and Strength sliders fill with GameCube trigger values drawn from the [DualSenseSupport](https://github.com/Mxater/DualSenseSupport) and [DualSenseY-v2](https://github.com/WujekFoliarz/DualSenseY-v2) community presets. Start is about 56%, end is about 63%, force at max. The result is the physical click-feel of a real GameCube trigger.
3. Select Weapon as the mode if it isn't already. The button leaves the mode as it is.
4. Pair with a trigger ceiling ([Trigger Deadzones](trigger-deadzones.md)) and an axis-to-button mapping from [Button and Axis Mappings](mappings.md) for an analog-then-digital trigger.

The sliders stay editable after loading. It's a one-click loader, not a lock.

---

## What a game reads back

A DualSense reports the state of its own trigger effects in its input
report: two feedback bytes carrying a stop-location and a status nibble
each, and a byte of active effect-mode nibbles. Games that drive adaptive
triggers read those back to decide whether a trigger is being held against
its effect.

A virtual DualSense answers with any controller on the slot. It works the
state out itself, from the effect the game last set and how far the
trigger is pulled, for the three effects a real pad reports: resistance
(mode 0x21), weapon (0x25) and vibration (0x26). HIDMaestro 2.4.4 does
this on the USB and the Bluetooth presets, so it needs PadForge 7.1.0 or
later.

With a physical DualSense or DualSense Edge on the slot and a USB preset
on the virtual pad, which are DualSense (PS5), DualSense Edge (PS5) and
their Full forms, the game reads the real pad's own answer. PadForge
copies the eight bytes at payload offsets 40 through 47 from the physical
pad into the virtual report. They come from the bundled SDL fork, which
publishes them as a joystick property. SDL upstream parses nothing from
that range.

Before 4.5.0 a virtual DualSense sent zeros there, and through 7.0.0 it
did so without a real DualSense on the slot. A game that checks the bytes
saw no effect running, so holding L2 against a resistance it had itself
commanded did nothing.

---

## How a PlayStation pad's trigger press is read

This part is about trigger input, not effects. It covers every pad SDL reads through its PS4 and PS5 drivers: the DualShock 4, the DualSense, the DualSense Edge, and third-party pads and fightsticks that identify as one of them.

Each report from such a pad carries L2 and R2 twice: an analog value from 0 to 255, and a digital bit. Some fightsticks set only the bit and leave the value at 0, so SDL read a set bit with the value at 0 as a full press. A pad with analog triggers that sets the bit one report before its value moves then read as fully pressed for one report at the start of a press (#618).

The bundled SDL now works out each trigger's kind from its reports, starting over each time it opens the pad:

- A value above 0 makes the trigger analog. From then on the value alone counts and the bit is ignored.
- A set bit with the value at 0 leaves the trigger where it was for that report. If the next report still has the bit set and the value at 0, the trigger is digital and reads as fully pressed while the bit is set. If the bit is clear, the kind stays open.
- A trigger that no report settles within 50 ms turns digital, for a stick that sends a report only when an input changes.
- A digital trigger that later sends a value above 0 turns analog.

Limits:

- On a stick that sets only the bit, the first press after the pad opens reads one report late, or 50 ms late on a stick that reports only on a change.
- A pad whose bit leads its value by two or more reports still reads one full press on its first press after it opens.
- No pad that sets its bit ahead of its value was run with this build. The reports of the pad behind #618 were never captured, so a one-report lead is the likely cause, not a measured one.

The rule is in the SDL fork's `SDL_hidapi_ps_trigger.h`, and [SDL3 Integration](../reference/sdl3-integration.md) lists the fork's change.

---

## Tips

- For Multiple-Position Feedback, narrow the Range to a partial span (such as 20% to 60%) to feel the bumps. The default 0% to 100% range spreads them across the whole pull and can feel like one rough surface.
- For Weapon, set the end point close to where you want the click. Strength governs the click force, not the soft zone before it.
- For Slope, the gradient is most pronounced at high strength (78% and up). At low strengths the ramp is too subtle to feel.
- The Frequency (Hz) slider shows for every mode except Off. Only Vibration and Multiple-Position Vibration use it. The value persists for when you switch back to a vibration mode.

---

## Related pages

- [Force Feedback](force-feedback.md): rumble passthrough, audio bass rumble, and constant force on the body motors.
- [Trigger Deadzones](trigger-deadzones.md): floor, ceiling, and curve for the trigger axis before it reaches the game.
- [Impulse Triggers](impulse-triggers.md): Xbox impulse trigger motors, audio bass trigger rumble, and constant trigger force.
- [Lighting](lighting.md): lightbar modes, palettes, and Input Reactive overlay.
- [Flydigi Apex](flydigi-apex.md): the Apex pads, whose triggers play these effects.
- [Controller Audio](controller-audio.md#steam-controller-2026-grips): the stream that carries these effects to a Steam Controller 2026's grips.
- [Button and Axis Mappings](mappings.md): the trigger axis source picker.

---

*Last updated for PadForge 7.1.0.*
