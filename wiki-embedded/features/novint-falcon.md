# Novint Falcon

*Play with a Novint Falcon at the Pi: the handle is a stick, the grip's four buttons are buttons, and a game's rumble and force feedback push the handle.*

The Novint Falcon is a game controller whose handle moves in three directions and pushes back with three motors. The Pi drives it through a library from Force Dimension, which you download yourself. PadForge works out the push from where the handle is and what the game plays, so it also works in a game that has never heard of the Falcon.

---

## What it needs

- A Falcon with its power supply and its USB cable, plugged into the Pi. It needs no driver there.
- Force Dimension's SDK for Linux on aarch64, the kind of processor in every Raspberry Pi that PadForge Embedded runs on. Its license does not let PadForge bring it along.

---

## Turning it on

1. Open **Settings > Hardware** and turn on **Drive Novint Falcon** on the **Hardware Support** card. It is off by default.
2. Press **Get Force Dimension’s SDK** under the switch. The [download page](https://www.forcedimension.com/software/sdk) opens in your browser. Download the SDK for Linux on aarch64.
3. Press **Choose the SDK…** and pick the file as you downloaded it. If your browser unpacked it, pick the file in it whose name starts with `libdhd.so`.
4. Connect the Falcon's power and its USB cable.
5. Pull the handle all the way out toward you, then push it all the way in. The Falcon needs this each time it gets power.

![The Hardware Support card with Drive Novint Falcon turned on. The line beside the switch says that there is no Force Dimension library yet, and two buttons stand under it](../images/novint-falcon-settings.webp)

Within a few seconds the line beside the switch reads, for example, *Force Dimension SDK 3.17.7, loaded from* and the place of the file. The Pi keeps its own copy through restarts and updates. If you choose another SDK later, an open Falcon closes and opens again with it.

Each Falcon gets a row on the [Devices](devices.md) page. The line under its name there says how it runs:

- *Falcon 1234: pull the handle all the way out, then push it all the way in, to home it* for the first 20 seconds, even if you have done it. The number is the Falcon's serial number.
- *Falcon 1234: running at 1.0 kHz* after that. PadForge then sets the force a thousand times a second.

A Falcon that loses its power or its cable goes offline, and PadForge opens it again when it is back. Turning the switch off takes the force off the handle and closes every Falcon.

### When no Falcon opens

The line beside the switch says why:

| The line says | What to do |
|---|---|
| Nothing | The engine is stopped. Start it on [Home](home.md#engine-card). |
| *No Force Dimension library on this device.* | Choose the SDK, as above. |
| *That library is for another kind of computer.* | You chose the SDK for another system. Take the one for Linux on aarch64. |
| *That file is not the Force Dimension library PadForge expects.* | You chose another file, or the download broke off. Download the SDK again. |
| *Found Force Dimension’s library and could not load it.* | The Pi cannot run this library. Try another version of the SDK. |
| *The library you chose did not load, so PadForge uses the copy above.* | The one from before still runs. |
| *No Falcon found. Plug in its power and its USB cable.* | PadForge looks again every 3 seconds. |
| *A Falcon is plugged in, and Force Dimension’s library could not open it:* | The library's own reason follows. Check the power and the cable. |

---

## The row

The row on the Devices page is called **Novint Falcon** and stands under the filter **Other**.

| Input | Reads |
|---|---|
| **Left/Right** | The handle left and right, or in the **Aim** feel, the aim |
| **Up/Down** | The handle up and down, or the aim. Up is the low end, as on a gamepad's stick. |
| **In/Out** | The handle toward you and away from you. Toward you is the high end. |
| **Button 1** to **Button 4** | The grip's buttons |

To use the Falcon, click a virtual controller under **Used By**. On an Xbox or PlayStation controller the handle then moves the right stick, and **Button 1** to **Button 4** are the right trigger, the left trigger, the right bumper and the press of the right stick. **In/Out** stays free. For that one, and on every other type of controller, pick the inputs in [Mappings](mappings.md). **(Any Device)** never reads the Falcon.

The Falcon has no second stick for walking. Give the same virtual controller another device for that, such as a keyboard.

### Calibrate Reach

The reach is how far the handle gets from its center to its edge. PadForge starts with 60 mm on every axis. If the stick is full too early or never gets there, measure your Falcon:

1. Pick its row on the Devices page and press **Calibrate Reach** on the **Settings** card.
2. Move the handle to every edge: left, right, up, down, in and out. You have four seconds, and the forces rest meanwhile.

The line under the button then gives the new reach, for example *Calibrated. Reach: 49 mm left and right, 29 mm up and down, 40 mm in and out.* PadForge takes 95% of half the way that the handle went on each axis. An axis that comes to less than 25 mm or more than 120 mm keeps its old reach, and the line says so.

PadForge keeps the reach by the Falcon's serial number, for every virtual controller that it drives.

---

## How it feels

Open the controller's page, pick the Falcon under **Driven by** and go to **Rumble & Haptics**. The **Novint Falcon** card stands above the [Force Feedback](force-feedback.md) card. It counts for this virtual controller alone, and each [profile](../guides/profiles.md) has its own settings. A Falcon that drives two virtual controllers follows the card of the first.

**Feel**, **Centering Spring** and **Force Limit** are on the card. The rest is under **More**.

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Feel** | **Joystick**, **Aim** | **Joystick** | What the handle does, as below |
| **Centering Spring** | 0 to 200% | 100% | **Joystick** alone. How hard the handle pulls back to its center. 100% is 3 newtons (N) at a full push. |
| **Force Limit** | 1 to 8 N | 8 N | The most force on the handle |
| **Kick Button** | **None**, **Button 1** to **Button 4** | **Button 1** | While you hold it, and for a quarter second after, rumble kicks the handle toward you. At other times rumble shakes it. |
| **Kick Strength** | 0 to 200% | 100% | Strength of the kick |
| **Shake Strength** | 0 to 200% | 100% | Strength of the shake |
| **Brace Button** | As above | **None** | **Aim** alone. While you hold it, the aim slows to 30% for fine adjustments. |
| **Preload Button** | As above | **None** | **Aim** alone. While you hold it, a steady 1.6 N toward you loads the handle, which smooths small corrections. |
| **Gravity Compensation** | 0 to 200% | 100% | How much of the handle's own weight the Falcon holds up |

### Joystick

The handle's position is the stick, as in the community program FalconJoystick. The stick is full at 85% of the reach in every direction. A spring pulls the handle back to its center, and past the 85% an end stop pushes harder and harder. The settings in [Stick Deadzones](stick-deadzones.md) work on top.

### Aim

The stick follows how fast the handle moves, like a mouse, as in the community program FalconJoyForce. When you move it very slowly, the stick follows how far the handle is from where it was a moment before, so slow aiming still turns the view.

To keep turning, hold the handle against its edge. Past 81% of the reach the view goes on turning left, right, up or down, the way you got there, and faster the farther you push. It stops when the handle is back inside 76%. The edge feels like a small ridge, then like a wall that grows up to 95% of the reach, with a nudge on the way back in.

If a game ignores slow aiming, raise **Anti-Deadzone X** and **Anti-Deadzone Y** of the right stick.

---

## A game's force

A game's rumble kicks or shakes the handle. On an [Extended controller with force feedback](virtual-controllers.md#force-feedback-of-an-extended-controller) a game also sends forces that have a direction.

**Overall Gain** on the Force Feedback card scales all of them and leaves the handle's own spring as it is. The card's other rumble settings apply too. **Force Limit** caps the sum.

- With **Kick Strength** at 100%, the kick is 8 N at full rumble and never less than 4.5 N. It stays while the rumble goes on, then fades, faster after a weak shot than after a strong one.
- With **Shake Strength** at 100%, the shake is between 3.2 and 7.8 N. It turns to another direction about seven times a second.
- A constant force, a ramp or a periodic effect pushes the handle away from the side it comes from. A force from the right pushes the handle left. At full strength it is as strong as **Force Limit**, up to 7.8 N.
- A spring, a damper, friction and inertia act on **Left/Right** and **Up/Down**. While a game's spring plays, the **Joystick** feel's own spring rests.

PadForge counts such a force as rumble too, so the handle also shakes while it plays. To feel the force alone, set **Shake Strength** and **Kick Strength** to 0%.

To feel the kick without a game, hold the kick button and press **Test Rumble** on the Force Feedback card.

All force comes in over half a second when a virtual controller takes the Falcon and when you change **Feel**, so the spring never snaps a handle that nobody holds. A Falcon without a virtual controller holds itself up and does nothing else. If your computer goes to sleep or you pull its cable, the game's force ends and the handle keeps its own spring.

Over [Remote Link](../guides/remote-link.md), a Falcon at the Pi can drive a virtual controller on a PC, and a PC's Falcon one on the Pi. That controller's card sets the feel, and its game pushes the handle. **Calibrate Reach** is on the side where the Falcon is plugged in.

---

## What has been tried

Nobody has used a real Falcon with a Pi yet, and Force Dimension's own library has not run on one. On a Raspberry Pi 400 a program that answers like that library stood in for both. Its handle, its buttons and **Calibrate Reach** worked, and it took forces of up to 7.8 N. For your first try with a real one, set **Force Limit** to 1 or 2 N.

## Related pages

- [Devices](devices.md): the Falcon's row and its live inputs
- [Force Feedback](force-feedback.md): the strength of a game's rumble
- [Mappings](mappings.md): the handle on another stick, or in and out on a trigger

*Last updated for PadForge Embedded 7.0.0.*
