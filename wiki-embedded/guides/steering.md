# Steering

*Turn a stick or the tilt of a controller into a steering wheel, and feel it when you reach full lock.*

![The Steering rows on the card of the left stick. Steering Mode is set to Winding, and under it stand Wind Range at 900°, Wind Power at 1, Unwind Rate at 1800 and Stick Deadzone at 15%.](../images/steering-winding.webp)

There are three ways to steer, and all of them are off until you pick one:

| Way | How you steer |
|---|---|
| [Winding](#winding) | You turn the stick around its rim, more than once if you like |
| [Angle to Axis](#angle-to-axis) | The direction of the stick is the angle of the wheel |
| [Motion Lean](#motion-lean) | You tilt the controller like a wheel |

To steer with a mouse, a trackball or a spinner, see [Mouse Steering](../features/mouse-steering.md).

## Modes

For the modes of a stick, open the controller's page, go to **Sticks & Triggers**, open **More** on the stick's card and pick a **Steering Mode**. **Off** is a normal stick. Each stick has a mode of its own, and it belongs to the device that is picked under **Driven by**.

These modes work on Xbox, PlayStation, Nintendo and Extended controllers. On a Keyboard + Mouse controller they steer the mouse and the scroll wheel: the further you steer, the faster the pointer moves.

- A mode takes over one axis of the stick. The other keeps its mapping, so the stick also moves up and down while you turn it. If the game reacts to that, set **Deadzone Shape** on the same card to **Axial** and **Deadzone Y** to 100%, or **Deadzone X** with **Angle to Axis (Y)**. Do not clear the row of that axis in **Mappings**. The steering reads both directions of the stick there, and without one of them **Winding** stands still.
- It steers on the **Base** layer. A [shift layer](shift-layers.md) that maps the same stick gets a normal stick.
- **Deadzone**, the curves and the other settings of the card work on the steering afterwards. Leave them at their defaults at first.

On Xbox and PlayStation controllers the card's live view keeps showing the stick itself. **Value** in the row **Left Stick X** of **Mappings** shows the wheel.

### Winding

Turn the stick around its rim like a wheel. Clockwise steers to the right. PadForge adds up the angle that you turn, so you can go around more than once. When you let go, the wheel turns back to the center.

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Wind Range** | 90 to 2520° | 900° | The turn from full left to full right. With 900°, one and a quarter turns from the center reach full lock. |
| **Wind Power** | 0 to 4 | 1 | Above 1 the wheel is softer near the center, and below 1 it is quicker there. 0 works like 1. |
| **Unwind Rate** | 0 to 10,000° a second | 1,800° a second | How fast the wheel turns back when you let go. With 0 it stays where it is. |

With the defaults the wheel is back from full lock in a quarter of a second. A stick that you let go only partly turns it back more slowly.

If you turn past full lock, PadForge keeps the extra angle, and you have to turn it back before the wheel leaves the lock. If the wheel creeps back while you hold the stick at its rim, the stick does not quite reach a full push. Lower **Unwind Rate** then. A change of the profile centers the wheel.

### Angle to Axis

Point the stick where the top of the wheel would be. With **Angle to Axis (X)**, straight up is the center, half lock is 40° to the side and full lock is 80°. Straight down works like straight up. When you let go, the steering is at the center at once.

**Angle to Axis (Y)** does the same for the up and down axis, with straight left and straight right as its center.

The push counts as well: a stick that is pushed halfway steers less than half as far as one at its rim.

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Angle Inner Deadzone** | 0 to 89° | 0° | The first degrees from the center that do not steer yet |
| **Angle Outer Deadzone** | 0 to 89° | 10° | The last degrees before 90° that count as full lock |

### Stick Deadzone

Winding and Angle to Axis both have **Stick Deadzone** (0 to 90%, default 15%). Below it the stick counts as centered. Winding then turns back, and Angle to Axis sends nothing.

### Motion Lean

**Motion Lean** is a source of every controller with a motion sensor. You map it like any other input:

1. Go to **Mappings**, click **List** and open the row that steers, for example **Left Stick X**. On an Xbox or a PlayStation controller it is in the group **Left Stick**, which starts folded.
2. Pick **Motion Lean** in the **Source** list of your controller.
3. For its settings, go to **Motion & Touch** and open **Motion Steering** on the **Gyro** card.

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Lean Inner Deadzone** | 0 to 179° | 15° | The tilt that does not steer yet |
| **Lean Outer Deadzone** | 0 to 179° | 135° | Counts down from 180°, so 135° puts full lock at a tilt of 45° |
| **Controller Orientation** | **Forward**, **Left**, **Right**, **Backward** | Forward | How you hold the controller. Change it when you hold it sideways or turned around. |

The center is the way the controller stood at its first reading. PadForge takes a new center after a change of the profile or of the [grip](gyro.md#grip), and when a macro runs the action [Gyro Recenter](macros.md#gyro-recenter).

The steering needs several seconds to reach a new tilt. On a controller with a gyroscope, [Gyro Tilt](gyro.md#to-steer) follows your hands at once.

A Wii Nunchuk has a lean source of its own, **Nunchuk Lean**, and the left half of a pair of Joy-Cons has **Left Joy-Con Lean**. Both use the same settings.

## Continuous steering rumble

To feel the steering all the time, go to **Rumble & Haptics**, open **More** on the **Force Feedback** card and turn on **Enable Steering Angle Rumble**. The rumble grows from the center to full lock, and each direction has a motor of its own. It works with every way to steer, on Xbox and PlayStation virtual controllers. [Steering Angle Rumble](../features/force-feedback.md#steering-angle-rumble) has its settings.

## At-lock feedback

**Steering Lock Feedback** plays a cue when the steering reaches full lock. Go to **Sticks & Triggers**, find the **Both Sticks** card and open the line. Its switches start turned off, and it shows only what the device under **Driven by** can do.

![The line Steering Lock Feedback, open on the Both Sticks card of a DualSense. Its four switches stand above Pulse Length, and Color, Lightbar Color, Hold Time and Decay stand below it.](../images/steering-lock-feedback.webp)

| Switch | What you feel or see | Works on |
|---|---|---|
| **Rumble Pulse on Lock** | A short pulse in the grips | Every device with rumble |
| **Trigger Vibration on Lock** | A short pulse in the triggers | DualSense, and every controller with the [Impulse Triggers](../features/impulse-triggers.md#when-the-card-shows) card, such as the Xbox One and Series controllers |
| **Lightbar Pulse on Lock** | The lightbar jumps to a color and fades back | Devices with a lightbar |
| **Trigger Resistance Near Lock** | The triggers get stiffer, the closer you come to the lock | DualSense, Flydigi Apex 4 and 5. An Apex 6 Pro vibrates instead. |

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Pulse Length** | 0 to 2000 ms | 80 ms | How long the pulse in the grips and in the triggers lasts |
| **Color** | **Fixed**, **Random Hue**, **Palette Step** | Fixed | **Fixed** takes **Lightbar Color**, which is red at first. **Random Hue** takes a new color at every lock. **Palette Step** goes through the colors that you add under **Palette**, one at each lock. |
| **Hold Time** | 0 to 2000 ms | 80 ms | How long the lightbar keeps the color |
| **Decay** | 0 to 5000 ms | 250 ms | How long it takes to fade back |

With an empty palette the lightbar goes dark for the pulse.

Two limits:

- The cues belong to the modes of a stick, to **Motion Lean** on a stick, the mouse or the scroll wheel, and to [mouse steering](../features/mouse-steering.md) on every row. **Gyro Tilt** plays none.
- A trigger that has an effect of its own on the [Adaptive Triggers](../features/adaptive-triggers.md) card, or one from a game, keeps that effect.

## What has been tried

Every setting on this page has run on a Raspberry Pi with a stand-in, a program that sends what a controller is documented to send. Steering on a Keyboard + Mouse controller has not run on a Pi yet, and neither have the cues there and on Nintendo and Extended controllers. No real controller has steered with any of it, and no real DualSense has played the cues.

## Related pages

- [Stick Deadzones](../features/stick-deadzones.md): the other settings of a stick's card.
- [Gyro](gyro.md): the other ways to use a motion sensor.
- [Wheels](../features/wheel.md): use a real steering wheel.

*Last updated for PadForge Embedded 7.0.0.*
