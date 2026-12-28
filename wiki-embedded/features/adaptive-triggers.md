# Adaptive Triggers

*Give each trigger of a DualSense a resistance, a click or a vibration of its own, in any game.*

![The Adaptive Triggers card of a DualSense. Right Trigger is on Weapon, its graph shows a block that ends in a line, and Range, Strength and Frequency (Hz) stand under it. Left Trigger is Off.](../images/adaptive-triggers-card.webp)

Open the controller's page and go to **Rumble & Haptics**. The **Adaptive Triggers** card belongs to the device picked under **Driven by**, and every device keeps its own settings.

The card changes only what you feel. To change what the game gets from a trigger, see [Trigger Deadzones](trigger-deadzones.md).

A game that sends trigger effects of its own needs nothing here. See [Games with their own effects](#games-with-their-own-effects).

## When the card shows

The card shows for a device that can play trigger effects, on every type of virtual controller.

| Device | How it plays them |
| --- | --- |
| DualSense, DualSense Edge | Its triggers push back and vibrate. |
| [Flydigi Apex](flydigi-apex.md#trigger-effects) 4 and 5 | Its triggers push back and vibrate. PadForge picks the closest of three effects: an even resistance, a vibration, and a resistance that gives way. |
| Flydigi Apex 6 Pro | Its triggers vibrate. Every effect plays as a vibration. |
| Steam Controller of 2026 | Its triggers have no motors. The [grip on the same side](#steam-controller-of-2026) plays each effect. |

The motors in the triggers of an Xbox controller have a card of their own, [Impulse Triggers](impulse-triggers.md).

## Effect modes

**Left Trigger** and **Right Trigger** have a row each. Open the list in the row and pick an effect. The trigger plays it at once.

| Effect | What you feel |
| --- | --- |
| **Off** | Nothing. The trigger moves freely. |
| **Feedback** | The same resistance from the start point to the end of the pull |
| **Weapon** | A resistance from the start point to the end point. There it gives way with a click, like the trigger of a gun. |
| **Vibration** | A steady buzz as soon as you pull past the start point |
| **Multiple-Position Feedback** | Bumps between the start point and the end point, like a ratchet |
| **Slope Feedback** | A resistance that is light at the start point and grows up to the end point. Past the end point it stays at its strongest. |
| **Multiple-Position Vibration** | Short bursts of vibration between the start point and the end point |

## Live preview

Each effect in the open list has a graph, drawn with the settings of that trigger. The left edge is a trigger at rest and the right edge one that is pulled all the way. Small marks divide the pull into ten parts.

![The open list of Right Trigger: seven cards in three columns, each with the name of an effect and its graph. A light blue line on the picked card marks how far the trigger is pulled.](../images/adaptive-triggers-modes.webp)

While a trigger has an effect, its graph also stands beside the closed list. The light blue line follows your finger there too, so you can see where in the pull the effect starts. It does so on **Xbox** and **PlayStation** virtual controllers. On the other types it stands still.

## Per-trigger settings

The settings stand under a trigger's row while it has an effect.

| Setting | Range | Default | What it does |
| --- | --- | --- | --- |
| **Range** | 0 to 100% | 0 to 100% | The start point and the end point. 0% is a trigger at rest, 100% one that is pulled all the way. |
| **Strength** | 0 to 100% | 78% | How hard the trigger pushes back, or how strongly it vibrates |
| **Frequency (Hz)** | 0 to 255 | 10 | How fast **Vibration** and **Multiple-Position Vibration** buzz. At 0 nothing vibrates. The other effects do not use it. |

**Feedback** and **Vibration** use only the start point. They last to the end of the pull, wherever the end point stands.

**Slope Feedback** and the two Multiple-Position effects divide the pull into ten parts and the strength into eight steps, so a small change of a setting can make no difference. In the two Multiple-Position effects, every second part between the start point and the end point is a bump or a burst. The whole range has five of them, and a range from 20 to 60% has three.

The small button beside a setting puts its default back. The one in a trigger's row turns the trigger **Off** and resets all of its settings, and **Reset All** at the top of the card does that for both triggers.

The effects end when you take the DualSense off its virtual controller, when you delete that controller and when PadForge stops.

## Steam Controller of 2026

The triggers of this controller cannot push back, so its grips play what a finger would feel. The left grip belongs to the left trigger and the right grip to the right one.

- Where a resistance sets in, the grip clicks.
- While you pull against a resistance, it ticks lightly. A trigger that you hold still is silent.
- Where a resistance gives way, as in **Weapon**, it knocks hard.
- A vibration plays at its own frequency. A slow one comes as single blows.

**Trigger Effect Strength**, the first row of the card, sets how strongly the grips play all of this, a game's effects too. It goes from 0 to 100% and starts at 50%. At 0% they play none. **Reset All** sets it back as well.

Trigger rumble does not come to these grips as an effect. [**Fold Trigger Rumble into Main Motors**](force-feedback.md#rumble-settings) brings it to the motors.

## GameCube preset

**GameCube** at the end of a trigger's row fills in the click of a GameCube trigger: a range from 56 to 63% and a strength of 100%. It leaves the effect as it is, so pick **Weapon** as well. While the trigger is **Off**, its settings are hidden and you see no change. You can still change the values afterward.

If the game should get a full pull when the trigger clicks, set the [ceiling](trigger-deadzones.md#ceiling-right-handle) of that trigger to 60%.

## Games with their own effects

Some PC games set the triggers of a DualSense themselves. For such a game, take a **PlayStation** virtual controller with a DualSense preset, which every new one has. PadForge then plays the game's effects in your DualSense as the game sent them.

Leave both triggers **Off** on the card for that game. Otherwise the card's effect can take a trigger of the DualSense back as soon as the game has sent no effect for one and a half seconds, also in the middle of play.

When several effects want the same trigger, it plays the first in this list:

1. The effect of the game
2. The effect of a macro's step [Adaptive Trigger Effect](../guides/macros.md#adaptive-trigger-effect)
3. Trigger rumble as a vibration. It comes from a game on an **Xbox** virtual controller, from [Trigger Routing](force-feedback.md#trigger-routing) or from the macro step [Rumble Trigger Override](../guides/macros.md#rumble-trigger-override).
4. The cue of [Steering Lock Feedback](../guides/steering.md#at-lock-feedback), if the trigger is **Off** on this card
5. The effect on this card

A game's last effect does not stay behind. When the game has sent nothing at all for 15 seconds, for example because you closed it, PadForge frees the triggers of the DualSense.

## What a game reads back

A DualSense tells a game what its triggers are doing, for example whether one is held against a resistance. PadForge copies this from your DualSense into the virtual one. There is nothing to set.

This takes a DualSense or DualSense Edge on the Pi and one of the presets DualSense (PS5), DualSense (PS5): Full, DualSense Edge (PS5) and DualSense Edge (PS5): Full. With any other controller, the game reads triggers without an effect. If several of them drive one virtual controller, the game reads the first.

## How a PlayStation pad's trigger press is read

This is about the trigger as an input. A DualSense and a DualShock 4 report how far a trigger is pulled, and PadForge takes that value. Some fightsticks that identify as one of them report only whether L2 or R2 is pressed. PadForge notices this at the first press and reads the trigger as pulled all the way while it is pressed.

That first press can arrive up to 50 milliseconds late, once for each trigger after the stick connects.

## What has been tried

On a Raspberry Pi 400, the settings of this card with the effects **Weapon**, **Vibration** and **Slope Feedback** have reached a stand-in for a DualSense, a program that takes what the real controller is documented to take. A trigger effect from a laptop with Windows 11 has reached a real DualSense on the Pi's USB port, with a test program in the game's place. With PadForge Embedded, what a game reads back, fightsticks without analog triggers, the Flydigi Apex and the Steam Controller of 2026 have run with stand-ins alone. On a real Steam Controller of 2026 the effect **Weapon** works on the left trigger over Bluetooth, with PadForge 7.1.0 for Windows. What the effects feel like on a real DualSense has not been checked yet.

## Related pages

- [Impulse Triggers](impulse-triggers.md): the motors in the triggers of an Xbox controller.
- [Force Feedback](force-feedback.md): rumble, and Trigger Routing that sends it to the triggers.
- [Trigger Deadzones](trigger-deadzones.md): where a pull starts and ends for the game.
- [Flydigi Apex](flydigi-apex.md): how an Apex plays these effects.
- [Macros](../guides/macros.md#adaptive-trigger-effect): trigger effects at the press of a button.

*Last updated for PadForge Embedded 7.1.0.*
