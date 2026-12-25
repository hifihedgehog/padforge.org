# Head Tracking

*Turn your head to look around in a game. OpenTrack sends the movement over your network, and the Pi turns it into six axes that you map like a stick.*

![The Head Tracking page under Extras: its switch is on, the card says that poses arrive over UDP, and the cards Sources and Range stand below](../images/head-tracking-page.webp)

[OpenTrack](https://github.com/opentrack/opentrack) is a free program for a PC. It reads your head from a webcam, an infrared clip, a phone or an eye tracker. The PC can be the computer at the end of the USB cable or any other one on your network. The movement always comes over the network, because the USB cable carries controllers alone.

Some phone trackers send OpenTrack's format themselves. They can send to the Pi without OpenTrack.

---

## Turning it on

1. On the page, open **Extras** and click **Head Tracking** under **More Ways to Play**.
2. Turn on the switch at the top. The card under it then reads **Waiting for a tracker on UDP port 4242.**
3. [Set up OpenTrack](#setting-up-opentrack) and press *Start* there.
4. [Map the axes](#mapping-it).

| The card says | What it means |
|---|---|
| **Waiting for a tracker on UDP port 4242.** | The Pi listens, and no pose has come in the last second. |
| **Receiving over UDP from** and an address | Poses arrive. The address and the port are the sender's. |
| **UDP port 4242 is in use by another program.** | PadForge tries again every 3 seconds. Set another **UDP Port** if it stays. |
| **Stopped** | The switch is off, or PadForge's engine does not run. |

While it is on, every device on your network can send a pose. There is no code.

If a named [profile](../guides/profiles.md) is active when you turn head tracking on or off, that profile keeps your choice and applies it each time it loads. A profile in which you never touched the switch leaves it as it is. The port and the ranges are the same in every profile.

### Sources

**Enable UDP Tracking Input** is the Pi's one way to get a head pose. The switch at the top turns it on and off with it, so you can leave this one alone. **Reset All** on the card turns head tracking off.

PadForge on a PC also reads FreeTrack and OpenXR headsets. Both exist inside that PC alone, so the page has no switch for them. If you have such a headset, see [Head Tracking](https://padforge.org/docs/features/head-tracking/) in the documentation of PadForge for Windows.

### Range

The range says how far you have to move for a full push of the axis. A smaller number makes it react more strongly.

| Setting | Default | From | To | Used by |
|---|---|---|---|---|
| **Rotation Range (degrees)** | 90 | 1 | 180 | **Head Yaw**, **Head Pitch**, **Head Roll** |
| **Translation Range (cm)** | 30 | 1 | 500 | **Head X**, **Head Y**, **Head Z** |

At 90 degrees, a turn of 45 degrees is half a push. Moving farther than the range changes nothing more. A new number works at once.

### Per-Axis Range

**More** has a number for each axis: **Yaw**, **Pitch** and **Roll** in degrees, from 0 to 180, and **Lean Left and Right**, **Rise and Crouch** and **Lean Forward and Back** in centimeters, from 0 to 500. Zero is the default, and that axis then follows the range above. Any other number counts for that axis alone.

Use it where one axis is harder to move than the others. Most people turn their head much more easily than they lean forward, so a small **Lean Forward and Back** gives a full push over the few centimeters you do lean.

### UDP Port

**UDP Port**, also under **More**, is the number that OpenTrack sends to. The default is 4242, as in OpenTrack. The new number works about a second after you press Enter, or at once when you click elsewhere. Pick one from 1024 up. The page accepts a lower one, but the Pi does not let PadForge use it. The port rests while **Enable UDP Tracking Input** is off.

---

## Setting up OpenTrack

1. In OpenTrack, pick *UDP over network* under *Output*.
2. Open its settings with the button beside the list.
3. Enter the Pi's IPv4 address under *Remote IP address*. It has four boxes for numbers, so a name such as `living-room-pi.local` does not fit. Replace the address that stands there at first. You find the Pi's under **Settings**, then **General**, in the address on the card **Access Code**.
4. Leave *Port* at 4242, or enter the number from **UDP Port**.
5. Press *Start*.

The card on the Head Tracking page changes to **Receiving over UDP from** and the PC's address. What OpenTrack does to the movement, such as its filter and the curves under *Mapping*, has been applied by then.

If the card goes on waiting, check the address first. Then check that the PC and the Pi are on the same network.

---

## The device row

While head tracking is on, the [Devices](devices.md) page lists **Head Tracker (OpenTrack)**. The row stays there while no pose comes, so you can map it before you start OpenTrack. If you remove it, it comes back.

![The Devices page with Head Tracker (OpenTrack) picked. Its status line says that poses arrive, and Test Inputs shows six axes](../images/head-tracking-row.webp)

| Axis | Your head | Full push at |
|---|---|---|
| **Head Yaw** | Turns left and right. Right is a push to the right. | **Rotation Range (degrees)** |
| **Head Pitch** | Nods up and down. Up is a push up. | **Rotation Range (degrees)** |
| **Head Roll** | Tilts to a shoulder | **Rotation Range (degrees)** |
| **Head X** | Slides left and right | **Translation Range (cm)** |
| **Head Y** | Rises and ducks | **Translation Range (cm)** |
| **Head Z** | Leans in and back | **Translation Range (cm)** |

Every axis rests in the middle. When no pose has come for a second, all six go back there, so a closed OpenTrack or a camera that lost your face never leaves a stick pushed.

---

## Mapping it

PadForge maps none of the six axes by itself.

1. On the **Devices** page, pick **Head Tracker (OpenTrack)** and click the virtual controller under **Used By**.
2. Open that controller's page and its section **Mappings**.
3. On the row **Right Stick X**, pick **Head Yaw**. To look up and down, pick **Head Pitch** on **Right Stick Y**. Picking is easier than recording, since a head moves several axes at once.
4. In **Sticks & Triggers**, pick the head tracker under **Driven by** and raise the right stick's **Deadzone** until small movements do nothing.

If the row already has your controller's stick, use **Add Source** to put the head beside it. The one that is pushed farther then wins. [Mappings](mappings.md) has the other ways to combine them.

If an axis runs the wrong way, turn on **Invert** for it. The axes work on every row that takes one: a stick, a trigger, or the mouse of a Keyboard + Mouse controller. [Stick Deadzones](stick-deadzones.md) shapes them like a real stick.

An input set to **(Any Device)** never reads the head tracker. Pick its axis by name.

---

## What has been tried

A test program has sent OpenTrack's format to a Pi, and the six axes followed it. OpenTrack itself and a real head tracker have not been tried, so check each axis under **Test Inputs** on the **Devices** page and use **Invert** where one runs the wrong way.

## Related pages

- [Devices](devices.md): assigning the row and watching its axes
- [Mappings](mappings.md): picking, combining and turning around an input
- [Headset Head Tracking](headset-motion.md): the sensor in some Sony headphones, which needs no PC
- [Gyro](../guides/gyro.md): aiming with the motion sensors of a controller
- [Network](network.md): the Pi's address and the ports it answers on

*Last updated for PadForge Embedded 7.0.0.*
