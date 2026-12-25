# Impulse Triggers

*Set how the motors in an Xbox controller's triggers vibrate: with the game, with the bass of your computer's sound, or all the time.*

![The Impulse Triggers card for an Xbox Series controller with More open: Overall Gain, the two Trigger Motor Activity bars, the gain and Test of each trigger, and the line Audio Bass Trigger Rumble](../images/impulse-triggers-card.webp)

Open the controller's page and go to **Rumble & Haptics**. The **Impulse Triggers** card belongs to the device picked under **Driven by**, and every device keeps its own settings.

A game's trigger rumble plays without any setting. The card makes it weaker, swaps its sides, and can run the motors without a game.

## When the card shows

The card shows for a device with trigger motors that the Pi can drive.

| Device | Card | What its triggers do |
| --- | --- | --- |
| Microsoft's Xbox One, Elite, Elite Series 2 and Xbox Series controllers, on a cable or over Bluetooth | Yes | Their motors run. |
| Flydigi Vader 4 Pro and Vader 5 Pro, outside their Xbox mode | Yes | Their motors run. |
| [Flydigi Apex](flydigi-apex.md) 4, 5 and 6 Pro | Yes | They play the rumble as a vibration in the trigger. |
| DualSense, DualSense Edge | No | They play a game's trigger rumble as a vibration, always at the strength the game sends. For anything else, use [Adaptive Triggers](adaptive-triggers.md). |
| Xbox controllers by other makers, Xbox 360 controllers and nearly all others | No | Nothing |

For a device without the card, **Fold Trigger Rumble into Main Motors** on the [Force Feedback](force-feedback.md#rumble-settings) card plays trigger rumble in the main motors.

## Where trigger rumble comes from

A game's trigger rumble reaches the Pi only through an **Xbox** virtual controller whose preset is an Xbox One, Elite or Series controller. A new Xbox virtual controller has such a preset. The Xbox 360 presets and the other controller types carry no trigger rumble. [Virtual Controllers](virtual-controllers.md) shows where to change the preset.

The game has to send it as well. XInput, which many Windows games use for controllers, has only the two main motors. On a computer with Linux, the usual driver for Xbox controllers never sends it.

The triggers can also run without such a game:

- [Constant Trigger Force](#constant-trigger-force) runs them until you turn it off.
- [Audio Bass Trigger Rumble](#audio-bass-trigger-rumble) follows your computer's sound.
- [Trigger Routing](force-feedback.md#trigger-routing) on the Force Feedback card turns the rumble of the main motors into trigger rumble.
- [Macros](../guides/macros.md) run them with the step **Rumble Trigger Override**.
- [Steering Lock Feedback](../guides/steering.md#at-lock-feedback) gives them a short pulse at full lock. The bars on the card do not show it.

When several of these come together, each trigger plays the strongest. Constant Trigger Force steps back while a game drives a trigger.

## The card

**Overall Gain** is on the card. The rest is under **More**.

| Setting | Range | Default | What it does |
| --- | --- | --- | --- |
| **Overall Gain** | 0 to 100% | 100% | Strength of both triggers. At 100% they play what the game sends. |
| **Left Trigger**, **Right Trigger** | 0 to 100% | 100% | Strength of one trigger. It multiplies with **Overall Gain**, so 50% in both leaves a quarter. |
| **Swap Left and Right Trigger Motors** | On or off | Off | Each side plays on the other trigger. **Left Trigger** and its **Test** then belong to the right motor, and **Right Trigger** to the left. |
| **Translate Adaptive Trigger Vibrations** | On or off | Off | Plays the trigger effects of a DualSense game. See [below](#translate-adaptive-trigger-vibrations). |

These settings do not change what Trigger Routing, macros and Steering Lock Feedback play. Trigger Routing has a **Scale** of its own, a macro step its own strength, and the pulse at full lock a fixed one.

### Test buttons

**Test** beside **Left Trigger** and **Right Trigger** runs that motor at full strength for half a second. The gains apply. Only the picked device plays it, and the buttons rest while that device is offline.

### Trigger motor activity

The bars under **Trigger Motor Activity** show what the picked device's trigger motors get, after the gains. If they stay still while you play, the game sends no trigger rumble.

### Translate Adaptive Trigger Vibrations

With a **PlayStation** virtual controller that is a DualSense to the computer, a game can send effects for its triggers. This switch plays the vibrating ones on your Xbox controller, and they follow how far you pull the trigger. Effects that make a trigger stiff play nothing, because an Xbox controller's triggers can only vibrate. The macro step **Adaptive Trigger Effect** plays here in the same way.

The bars on the card do not show these effects. A Flydigi Apex does not have the switch, since it plays all of them by itself.

## Constant Trigger Force

**Apply Constant Trigger Force**, under **More**, runs the trigger motors without a break until you turn it off. On an Xbox controller that is a steady buzz and no resistance. It pauses while a game or a **Test** drives either trigger, and comes back when that ends.

| Setting | Range | Default | What it does |
| --- | --- | --- | --- |
| **Left Trigger** | 0.00 to 1.00 | 0.00 | Strength on the left trigger. 1.00 is full strength, and the gains above apply to it. |
| **Right Trigger** | 0.00 to 1.00 | 0.00 | The same on the right trigger. |

The two rows show while the switch is on. Nothing plays until you raise one of them.

## Audio Bass Trigger Rumble

This line at the foot of the card makes the triggers vibrate with the bass of the sound that your computer plays.

The Pi hears your computer only through a virtual **PlayStation** controller with a sound card. **DualSense (PS5): Full**, which a new PlayStation virtual controller gets, has one. The controller in your hands can still be an Xbox controller. An **Xbox** virtual controller has the cable to itself, so a game's own trigger rumble and rumble from sound do not go together.

1. Make the virtual controller a **PlayStation** one.
2. On the computer, pick that controller as the sound output.
3. Turn on the switch on the line **Audio Bass Trigger Rumble**, and open the line for its settings.

[Audio Rumble](force-feedback.md#audio-rumble) does the same for the main motors and says where you hear the sound then.

| Setting | Range | Default | What it does |
| --- | --- | --- | --- |
| The switch on the line | On or off | Off | Turns it on for this device. The rows below rest while it is off. |
| **Sensitivity** | 1.0 to 60.0 | 4.0 | How much the loudness of the bass is multiplied. A high value reaches full strength from quiet sound. |
| **Bass Cutoff (Hz)** | 20 to 2000 | 80 | Where the bass ends. Sound at half this frequency counts about 40%, at this frequency about 6%, and at twice this frequency nothing. |
| **Left Trigger**, **Right Trigger** | 0 to 100% | 100% | The share that each trigger gets. **Overall Gain** and the gains under **More** apply on top. |

**Level** shows the bass after **Sensitivity**, so set that until loud parts nearly fill the bar.

PadForge listens to the sound once for all devices. If several have the switch on, the **Sensitivity** and **Bass Cutoff (Hz)** of one count for all: those of the first virtual controller, and there of the device picked under **Driven by**. The two shares stay with each device.

## Reset controls

Every setting has a reset button beside it. **Reset All** at the top of the card sets the whole card back, with Constant Trigger Force and Audio Bass Trigger Rumble. **Reset All** on the open line **Audio Bass Trigger Rumble** sets back that line alone.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| The card is missing. | Look at **Driven by**. The card shows only while a device with trigger motors is picked there. |
| The triggers stay still in a game. | Press **Test**. If the triggers vibrate, the game sends no trigger rumble or the virtual controller has a preset without it. See [where it comes from](#where-trigger-rumble-comes-from). |
| The wrong trigger vibrates. | Turn on **Swap Left and Right Trigger Motors**. |
| The triggers do not follow the sound. | Watch **Level** while music plays. If it stays empty, pick the PlayStation controller as the computer's sound output. If it hardly moves, raise **Sensitivity**. |
| The triggers buzz all through the music. | Lower **Sensitivity** or **Bass Cutoff (Hz)**. |

## What has been tried

On a Raspberry Pi 400, trigger rumble has reached stand-ins for Microsoft's wired Xbox Series and Elite controllers, and rumble from sound has reached one for an Xbox Series controller on Bluetooth. A stand-in is a program that sends and takes what the real controller does. The Pi's own Linux took the computer's place. Nobody has felt the triggers of a real controller yet, **Translate Adaptive Trigger Vibrations** has not been tried, and no Flydigi controller has been connected.

## Related pages

- [Force Feedback](force-feedback.md): the two main motors, and forces for wheels and flight sticks.
- [Adaptive Triggers](adaptive-triggers.md): resistance and vibration in the triggers of a DualSense.
- [Flydigi Apex](flydigi-apex.md): what an Apex controller's triggers can play.
- [Bass Shakers](bass-shakers.md): trigger rumble as low tones on a shaker.

*Last updated for PadForge Embedded 7.0.0.*
