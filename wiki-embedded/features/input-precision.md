# Input Precision

*How often PadForge reads your controllers, how fine a value is when it reaches your computer, and where time goes between a button and the game.*

![The card Input Engine with the list under Polling Rate open. It shows the levels from Light to Faster, each with its rate and the time between two passes. Responsive has the tag Picked.](../images/input-precision-levels.webp)

By itself, PadForge reads your controllers up to 1,000 times a second. It keeps every step that a stick or a trigger sends. How many of them your computer gets, and how soon, depends on the preset of the virtual controller.

The polling rate is in **Settings** under **Input**. To watch a single value on its way, open the controller's page and go to **Sticks & Triggers**. **Raw** is what came in, and **Output** is what goes out.

## Polling rate

The polling rate is how many times a second PadForge reads all your controllers and updates the virtual ones. One such round is a pass. You set the rate in the row **Polling Rate (Unless a Profile Overrides It)**.

| Property | Value |
|---|---|
| At first | The level that the Pi picks, 1,000 a second at most |
| Range | 60 to 10,000 a second |
| Steps | Eight levels from 125 to 10,000, or any whole number under **Custom rate** |
| While no connected controller is in use | About 20 a second |

[Settings](settings.md#polling-rate) lists the levels.

### How the Pi picks the rate

When the engine starts for the first time, PadForge times its own work. It runs 1,000 passes a second, lets 250 of them go by and times the next 2,000. Then it picks the fastest level at which the passes take at most half of one processor core:

| One pass takes | The Pi picks |
|---|---|
| Up to 500 microseconds | **Responsive**, 1,000 a second |
| Up to 1,000 microseconds | **Balanced**, 500 |
| Up to 2,000 microseconds | **Light**, 250 |
| More | **Power saver**, 125 |

It never picks more than 1,000. Your computer asks a virtual controller for a report once a millisecond at most, so a faster rate brings it no more reports.

**How it was picked** shows the result for your Pi: the time of one pass, and the share of the processor that each level up to **Faster** takes. The shares count all four cores together, so half of one core is 12.5%.

**Pick again** measures once more and sets the level that it finds, also in place of a rate that you set yourself. Press it after you move the card to another model of Raspberry Pi. If the Pi is busy with something else at that moment, such as a PC's picture, the measurement can end without a result. Your rate then stays as it was.

### A rate of your own

Above **Responsive** a press waits less for the next pass. At 2,000 passes a second it waits half a millisecond at most and not a whole one, and the passes take twice as much of the processor. Below **Responsive** the Pi has less to do, and a press can wait longer, up to 8 ms at 125 passes a second.

**Polling rate** on [Home](home.md) shows the rate that PadForge reaches. If it stays well below the one you set, the Pi cannot keep up, and a lower level is the better choice.

The pointer and the scroll wheel of a Keyboard + Mouse controller move at the same speed at every rate. [Mouse and scroll speed](stick-deadzones.md#mouse-and-scroll-speed) has the numbers.

### Per-profile override

A profile can have a rate of its own. Pick **Edit…** in the profile's **More** menu, open **More** in that window and choose a **Polling Rate**. Every profile starts with **Use the global rate**, which is the rate from **Settings**.

While such a profile is active, the row in **Settings** says so, as in *Overridden while profile “Racing” is active: 500 Hz*. [Profiles](../guides/profiles.md#polling-rate-override) has the steps.

### When PadForge rests

A virtual controller is in use while it is turned on and one of its devices is connected. While none is, PadForge runs about 20 passes a second, and **Polling rate** on [Home](home.md) shows a dash. The full rate is back as soon as a device connects.

These keep the full rate too:

- A virtual controller whose devices have left, until **Inactivity Timeout** takes it off your computer. That is 60 seconds unless you [change it](settings.md#inactivity-timeout).
- A PC that is connected through [Remote Link](../guides/remote-link.md).
- A controller that moves through the pages on the Pi's display.

## Stick resolution

Inside PadForge a stick axis has 65,536 positions from one edge to the other, and a trigger has 32,768. That holds everything these controllers send:

| Controller at the Pi | Positions of a stick axis | Positions of a trigger |
|---|---|---|
| Xbox One, Elite and Series | 65,536 | 1,024 |
| Xbox 360 | 65,536 | 256 |
| DualShock 4, DualSense | 256 | 256 |
| Switch Pro Controller | 4,096 at most | None, it is a button |
| Wheels and joysticks | As many as the device sends, 65,536 at most | |

At its default settings PadForge changes a stick's value by at most 3 of the 65,536 positions, and it does not change a trigger's. One step of a DualSense's stick is 257 of them. So a virtual DualSense sends the same 256 positions as the real one that drives it.

The coarser end decides what a game gets. A DualSense that drives a virtual Xbox controller still has 256 positions for each stick axis. An Xbox controller that drives a virtual DualSense loses its finer steps.

## Output precision by slot type

A [slot](controller-slots.md) holds one virtual controller. Its report has a fixed number of steps for each value, as the real product has.

| Virtual controller | Positions of a stick axis | Positions of a trigger |
|---|---|---|
| Extended with **Custom** | 65,536 | 65,536 |
| Xbox One, Elite, Adaptive and Series presets | 65,536 | 1,024 |
| Xbox 360 presets | 65,536 | 256 |
| PlayStation presets | 256 | 256 |
| Nintendo Switch Pro presets | 3,073 | None, it is a button |
| Nintendo Switch 2 Pro presets | 4,096 | None, it is a button |

### Extended slots

A new Extended controller has the finest report of all, with 65,536 steps for every stick axis and trigger. With the preset of a product, your computer gets the steps of the real one:

- Logitech G29 Driving Force Racing Wheel: 65,536 for the wheel and 256 for each pedal.
- Thrustmaster T.16000M Joystick: 16,384 for the stick, 256 for its twist and its throttle.
- Saitek X52 Flight Control System: 2,048 for the stick, 1,024 for its twist and 256 for the throttle.

If a game lets you assign the axes of any controller, take **Custom** for a wheel or a flight stick. A product's preset has 65,536 steps too once you change a count or the switch **Force Feedback** on its card, because it then gets [PadForge's plain layout](virtual-controllers.md#a-products-own-layout-and-the-plain-one). SInput Gamepad and most of the Steam presets always keep their own.

### Xbox slots

All presets have 65,536 steps for a stick axis. A trigger has 1,024 from the Xbox One on and 256 on the Xbox 360. A game that uses XInput gets 256 from every preset, because XInput keeps a trigger in one byte.

### PlayStation slots

A stick axis and a trigger have 256 steps, as on the real controllers. **L2** and **R2** are also buttons, and they press as soon as the trigger leaves its rest.

For finer sticks, use an Extended controller with **Custom** if the game takes any controller. The game then shows no PlayStation buttons.

### Nintendo slots

The Switch Pro presets send values from 512 to 3,584, which is 3,073 positions. The Switch 2 Pro presets use all 4,096. **ZL** and **ZR** are buttons, and [Mappings](mappings.md#nintendo-virtual-controllers) says how far a trigger has to go to press them.

## Deadzone precision

PadForge calculates deadzones, ranges and curves with fractions, and rounds the result to one of the 65,536 positions.

A deadzone makes the remaining steps larger. At 10%, the other 90% of the way spread over the whole output, and each step grows by 11%. A steep part of a curve skips positions, and a flat part turns several into one.

At the defaults, the shape **Scaled Radial** moves a value by 3 positions at most and **Axial** by 2. Many rows under **More** take the raw value too, where 32768 is 100%. [Stick Deadzones](stick-deadzones.md) and [Trigger Deadzones](trigger-deadzones.md) explain each setting.

## POV hats

| Virtual controller | D-pad in its report |
|---|---|
| Extended, DualShock 4, DualSense | A hat with eight directions and a center |
| Xbox, Nintendo | Four buttons. Two of them held together are a diagonal. |

An Extended controller can have up to four hats.

## Output throughput

One report carries the whole state of a controller, so more inputs do not mean more reports. The preset sets how often one goes to your computer:

| Virtual controller | Reports a second, at most | While nothing changes |
|---|---|---|
| Xbox One, Elite, Adaptive and Series presets | 250 | None |
| Xbox 360 presets | 250 | About 62 |
| DualSense (PS5): Full, DualShock 4 v2 (CUH-ZCT2): Full | 250 | The same number |
| DualSense Edge (PS5): Full, and the PlayStation presets without a sound card | 1,000 | The same number |
| Nintendo Switch Pro presets | 67 | The same number |
| Nintendo Switch 2 Pro Controller | 1,000 | About 62, or the same number while a device with motion sensors drives it |
| Nintendo Switch 2 Pro Controller: Full | 250 | The same number |
| **Custom** and most Extended presets | 1,000 | About 62 |
| Keyboard and mouse | 1,000 | None |

Xbox One S Controller (Bluetooth): Full is an exception among the Xbox presets. It sends as often as **Custom**, and its D-pad is a hat.

PadForge has one new state a pass. Below 1,000 passes a second, the presets with 1,000 reports send fewer.

## What adds delay

A press waits at four places on its way to the game:

| Where | For what | How long, at most |
|---|---|---|
| In your controller | Its next report | On a cable 4 ms for an Xbox controller, a DualShock 4 or a DualSense, and 1 ms for a DualSense Edge. Over Bluetooth it depends on the controller. |
| In PadForge | The next pass, and the pass itself | At 1,000 passes a second, 1 ms for the wait and half a millisecond for the pass |
| At the USB port | Your computer, which fetches the report | 2 ms with a preset of 1,000 reports a second, 8 ms with 250, 16 ms with a Switch Pro preset |
| In the game | The next picture that it draws | 17 ms at 60 pictures a second |

The Pi's share is the second and the third line. Together they are about 4 ms at most with the fastest presets, and about 10 ms with those of 250 reports. An average press waits about half as long.

To keep the Pi's share small, take a preset with 1,000 reports a second, such as DualSense Edge (PS5): Full or **Custom**. Set the polling rate to **Responsive** or above.

Some things add to it:

- A phone with the [Web Controller](../guides/web-controller.md) and a PC on [Remote Link](../guides/remote-link.md) add the time that the network takes.
- A macro with **On Single Press** runs after its **Press Window** has passed, which is 442 ms in a new macro. Macros and layers with a hold time wait for that time too.
- When you plug a controller in or pull one out, the others stand still for a moment. Connect your controllers before you play.

Rumble comes back the other way. PadForge looks for it every 8 ms and passes it on with its next pass.

A PC's picture has a longer way, and [Remote Play](remote-play.md#delay) describes it.

## What has been tried

On a Raspberry Pi 400, PadForge picked **Responsive** and held 1,000 passes a second with its Test Controller, or 993 to 999 while the Pi also decoded a video as it does for Remote Play. Set to 8,000 with four controllers, it reached about 5,000. A Windows 11 computer got about 250 reports a second from DualSense (PS5): Full. The other rates and times on this page come from the program's code, and nobody has measured the whole way from a button to the game.

## Related pages

- [Settings](settings.md#polling-rate): the levels of the polling rate, and the rest of the Input Engine card.
- [Stick Deadzones](stick-deadzones.md) and [Trigger Deadzones](trigger-deadzones.md): what changes a value on its way.
- [Virtual Controllers](virtual-controllers.md#how-often-your-computer-hears-from-a-controller): the types, their presets and what each one can do.
- [Input Path](../reference/input-path.md#the-loop): the loop behind the polling rate, for readers of the code.

*Last updated for PadForge Embedded 7.1.0.*
