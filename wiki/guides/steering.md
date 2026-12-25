# Steering

*Two per-stick steering modes make a thumbstick act like a steering wheel, plus a Motion Lean input that steers from controller tilt.*

Winding and Angle to Axis live in the **Sticks & Triggers** section of a controller's page, one mode per stick: each stick's card has a **Steering** part under its **More** row. They write to the stick's virtual axis. Motion Lean is a separate input you map like a gyro source, tuned on the **Motion Steering** card inside the **Gyro** card, in the **Motion & Touch** section. The math follows JoyShockMapper's steering stick modes. The at-lock haptic feedback is PadForge's addition. To steer with a mouse, a trackball or a spinner, see [Mouse Steering](../features/mouse-steering.md).

Every mode is off by default. With **Steering Mode** set to **Off**, the stick is a normal stick. Pick a mode to make it act like a steering wheel.

On a Keyboard + Mouse controller the two cards are **Mouse Movement** and **Scroll Wheel**, and a mode steers the rows of its card in the same way.

When other inputs share a row with the stick, a mode changes only the stick. A button, Flick Stick or a gyro on that row keeps doing what it does.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-steering-from-a-stick-poster.jpg?v=3"
       aria-label="Video: steering from a thumbstick, recorded live in PadForge 7.0.0">
<source src="/assets/video/padforge-tutorial-steering-from-a-stick.mp4?v=3" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-steering-from-a-stick.vtt?v=3" default>
</video>
<figcaption>The left stick's Steering Mode set to Winding under its More in Sticks & Triggers, with Wind Range, Wind Power and Unwind Rate, then Angle to Axis in the same list, recorded live in PadForge 7.0.0 in 1 minute 2 seconds. The DualSense was simulated, and a script turned its stick. No game ran during the take. The narration is a generated voice, with English captions. The Sonic the Hedgehog theme's picture: Sonic on Kronos Island, a frame of the Sonic Frontiers trailer from SEGA's own YouTube channel, CC BY 3.0, found on Wikimedia Commons. The Sonic the Hedgehog logo is a trademark of SEGA. <a href="/assets/video/padforge-tutorial-steering-from-a-stick-transcript.txt?v=3">Read the transcript</a>.</figcaption>
</figure>

## Modes

Winding and Angle to Axis turn with both directions of the stick. The row of the direction you do not steer with may be empty, or hold a trigger or a button. PadForge then reads that direction from the stick itself.

### Winding

Rotating the stick winds a virtual wheel. Turn clockwise and the wheel turns right. **Wind Range** is the total lock-to-lock travel. The default 900 is 2.5 turns from one lock to the other, so full lock lands at 450 degrees (1.25 turns) each way from center. The accumulator tracks total angular travel, not the stick's current position, so you can keep winding past lock and then unwind back through the overshoot.

Below full deflection the wind leaks back toward center at **Unwind Rate** degrees per second (default 1800), scaled by how far you've released, so a partial release bleeds slowly and a full release snaps back. **Wind Power** (default 1) curves the output: above 1 softens the response near center and steepens it toward lock, below 1 does the opposite.

| Setting | Default | Range |
| --- | --- | --- |
| Wind Range | 900° | 90–2520 |
| Wind Power | 1 | 0–4 |
| Unwind Rate | 1800°/s | 0–10000 |

### Angle to Axis

Positional, no accumulator. The stick's angle relative to one axis maps straight to that axis. Before deadzones, holding the stick at 45° gives half output and pushing to 90° saturates. Magnitude scales with how far the stick is deflected, and releasing the stick drops the output immediately.

It projects onto a half-plane, so up-and-right and down-and-right read the same angle. Pick **Angle to Axis (X)** to drive the X axis or **Angle to Axis (Y)** for Y. A common driving layout pairs one stick's X variant with steering and leaves the other axis for throttle.

| Setting | Default | Range |
| --- | --- | --- |
| Angle Inner Deadzone | 0° | 0–89 |
| Angle Outer Deadzone | 10° | 0–89 |

The outer deadzone is measured from 90°, so the default reaches full lock at 80° instead of forcing an exact 90°.

### Stick Deadzone

Both stick modes show a **Stick Deadzone** row. Below this deflection the stick reads as centered, so no steering builds up. It applies to Winding and to Angle to Axis alike.

| Setting | Default | Range |
| --- | --- | --- |
| Stick Deadzone | 15% | 0–90% |

### Motion Lean

Motion Lean is not a stick mode. It's an input you pick from a mapping's input picker, like any gyro source, and map to a steering axis. Its tuning lives on the **Motion Steering** card inside the **Gyro** card, not with the sticks. Gravity, read through the same source the Gyro card uses, drives the axis. **Controller Orientation** tells PadForge which way the controller is held (Forward, Left, Right, Backward) so the lean axis is correct.

With the default deadzones, lock lands at 45° of tilt from neutral. The inner 15° is dead, so small neutral wobble does nothing, and the 30° above it carries the full sweep.

| Setting | Default | Range |
| --- | --- | --- |
| Lean Inner Deadzone | 15° | 0–179 |
| Lean Outer Deadzone | 135° | 0–179 |
| Controller Orientation | Forward | Forward / Left / Right / Backward |

A Wii Nunchuk or a left Joy-Con exposes its own lean source in the input picker, **Nunchuk Lean** or **Left Joy-Con Lean**. It steers from that second sensor's tilt, using the same math and the same Motion Steering card tuning.

Motion Lean needs a controller with a motion sensor. Without one it produces no output.

Motion Lean is smoothed. After a quick tilt, nine tenths of it have arrived about four to five seconds later. For a wheel that follows your hands at once, map **Gyro Tilt X** to the steering axis instead, on a controller with a gyroscope and an accelerometer. Its range is **Full Tilt Range** on the [Gyro Tilt](gyro.md#gyro-tilt) line.

## Continuous steering rumble

For a cue throughout the turn, turn on **Enable Steering Angle Rumble** under **More** on the **Force Feedback** card, in the **Rumble & Haptics** section. It follows the selected virtual stick axis, so an ordinary wheel-axis mapping works too. Center adds no rumble, and the rumble rises to the configured strength at full travel. Each direction plays on its own motor unless **Motor** puts both on the left or the right motor. The option is off by default and saves per assigned device.

See [Steering Angle Rumble](../features/force-feedback.md#steering-angle-rumble) for the axis selector, the motor choice, strength, center deadzone, output support, and interaction with game rumble.

## At-lock feedback

When a steering source saturates at full lock, PadForge can make the wheel feel like it hit a wall. **Steering Lock Feedback** folds open inside the **Both Sticks** card, after the per-stick cards in the **Sticks & Triggers** section, with **Flick Stick** after it. Every channel is set per assigned device and off by default, and rows the selected device can't play are hidden.

| Toggle | What it does | Hardware |
| --- | --- | --- |
| **Rumble Pulse on Lock** | Grip-motor pulse on lock entry | Any pad with rumble |
| **Trigger Vibration on Lock** | The same pulse on the trigger actuators | Xbox One and later impulse triggers, DualSense adaptive triggers |
| **Lightbar Pulse on Lock** | Lightbar flashes a color on lock entry | DualSense / DualShock 4 / PS Move |
| **Trigger Resistance Near Lock** | DualSense trigger resistance ramps up as the wheel approaches lock, so you feel it coming | DualSense |

**Trigger Resistance Near Lock** only engages on triggers you haven't already configured on the Adaptive Triggers card, so it never overrides your own trigger effects.

**Pulse Length** sets how long the rumble and trigger pulses last. The lightbar pulse has its own timing: it jumps to the chosen color on lock entry, holds at full strength for **Hold Time**, then fades back out over **Decay**.

| Setting | Default | Range |
| --- | --- | --- |
| Pulse Length | 80 ms | 0–2000 |
| Hold Time | 80 ms | 0–2000 |
| Decay | 250 ms | 0–5000 |

The **Color** list picks where the lightbar color comes from:

- **Fixed**: one color, chosen in a full picker under **Lightbar Color** with an HSV field, swatch, **Hex** box, and RGB sliders. The default is red.
- **Random Hue**: a random full-brightness hue on every lock entry.
- **Palette Step**: a dedicated palette editor. Add colors to step through, one per lock. The palette belongs to this card alone. Leave it empty and the pulse goes dark instead of borrowing colors from another feature, and the step position restarts at the first color when PadForge restarts.

At-lock feedback fires for every steering source on the slot, including a **Nunchuk Lean** or **Left Joy-Con Lean** row. Steer from the second sensor and all four channels still work. A stick mode or a lean source counts on a row that drives a stick of an Xbox, PlayStation, Nintendo or Extended controller, and on the mouse and scroll rows of a Keyboard + Mouse controller. A **Mouse Travel** input from [Mouse Steering](../features/mouse-steering.md) counts on any row, a virtual wheel's steering axis included.

No controller-speaker tone plays on lock entry.

Physical feedback honors the per-slot test target: when you're testing one assigned device, only it reacts.

## Notes

- The steering mode is per stick. Both sticks can run different modes at once, and each keeps its own winding state.
- Switching profiles clears a stick's winding state. Setting a stick back to Off makes it a normal stick again.
- The mode and its tunables save with the profile.
- A DS4Windows profile with a steering wheel emulation axis imports as a Motion Lean row on that axis, with the inner deadzone at 0 and the outer deadzone set from the profile's range. See [Import from reWASD, DS4Windows and DSX](profile-import.md).

---

*Last updated for PadForge 7.0.0.*
