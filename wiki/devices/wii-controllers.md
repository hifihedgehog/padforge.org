# Wii Controllers

*Pair a Wii Remote, Nunchuk, Classic Controller, or Wii U Pro Controller over Bluetooth and map it like any other pad.*

![The Pair a Wii Remote dialog with the Nintendo Wii family picked, before a scan](../images/wii-pair.png)

The Windows pairing wizard can't pair a Wii controller on its own. The controller's Bluetooth PIN isn't something you can type, and it changes with which sync method you use. PadForge runs the whole handshake through the Windows Bluetooth system, so you pair from inside the app.

---

## Pairing a Wii controller

1. Open the [Devices](../features/devices.md) page.
2. Click **Pair a Controller**, at the top of the page. The **Pair a Wii Remote** dialog opens.
3. Leave **Controller Family** on **Nintendo Wii**. The other entries pair a **Sony DualShock 3**, a **PlayStation Move / Navigation** controller, a **Serial Controller (COM Port)** and a **DJI RC or RC 2 (Network)**.
4. Click **Pair** in the dialog to start scanning. The **Pair** button gives way to **Cancel** while the scan runs.
5. Press the red **SYNC** button under the battery cover on the back of the controller.
6. The controller appears in the found list and pairs on its own. You don't select it.
7. On success, **Cancel** becomes **Done**. Click **Done** to close.

Pressing SYNC bonds the controller. You pair once, and it reconnects on any button press afterward.

### Temporary pairing

Check **Temporary Pairing (Hold 1 and 2)** before you scan, then hold the **1** and **2** buttons instead of pressing SYNC. This pairs for the current session only. It does not bond the controller, so you re-pair the next time.

---

## Supported controllers

PadForge reads all four forms. Each maps as a normal pad in the **Mappings** section of the controller page ([Mappings](../features/mappings.md)).

| Controller | Layout |
|---|---|
| **Wii Remote** / **Wii Remote Plus** | Seven buttons: A, B, 1, 2, +, -, and Home. The D-Pad maps as a single POV (hat), not four separate buttons. The remote has no face-button cluster. |
| **Wii Remote + Nunchuk** | The same buttons and D-Pad POV, plus the Nunchuk stick on Left X/Y, the C button on Left Shoulder, and the Z button on Left Trigger. |
| **Classic Controller** | Standard gamepad layout. |
| **Wii U Pro Controller** | Standard gamepad layout. |

Attach or detach a Nunchuk while the remote stays connected and PadForge re-identifies the controller without a restart. The first Nunchuk or Classic Controller you plug into a remote that is on a virtual controller already is mapped then: its sticks, shoulder buttons and triggers. What you mapped or cleared yourself stays. A remote that was mapped with one of the two keeps those rows when the other one takes its place. Take the remote off the virtual controller and assign it again to map the new one.

With a Classic Controller, a guitar or another extension in it, the remote's own buttons stay usable as extra buttons. A, B, 1, 2, +, - and Home are **Button 32** to **Button 38** in that order, and the remote's D-pad is **Button 22** to **Button 25** for up, down, left and right. A Nunchuk changes nothing: the remote's buttons keep their places beside it.

### Guitars, drums and other extensions

A Wii Remote also reads these extensions:

| Extension | Layout |
|---|---|
| **Guitar Hero guitar** | Green, red, yellow and blue frets on the face buttons, orange on Left Shoulder, the pedal on Right Shoulder, strum on the D-pad's up and down. The stick, whammy and the touch bar are axes, and the remote's accelerometer gives tilt. |
| **Guitar Hero World Tour and Band Hero drums** | The pads on the face buttons, the bass pedal on Left Shoulder, orange on Right Shoulder. Each pad's hit velocity and the hi-hat pedal are extra axes. |
| **DJ Hero turntable** | The green, red and blue buttons of either platter on three face buttons, Euphoria on the fourth, and each platter's own buttons as extra buttons. The platter rates are on the right stick, and the crossfader and the effects dial are extra axes. |
| **Taiko no Tatsujin TaTaCon** | The drum faces on the stick buttons, the rims on the triggers |
| **uDraw GameTablet, Drawsome tablet** | Pen position and pressure as axes, and a button that reads the pen in range. The uDraw adds the pen's two buttons. |
| **Densha de GO! Shinkansen controller** | The brake and power levers on the triggers, the face buttons and the D-pad |

None of them reads behind an active Motion Plus, and none has the IR pointer.

### D-pad mapping

Every Wii controller's D-pad maps as a single POV hat. Older builds also listed the four D-pad directions as separate raw rows in the picker. Those raw rows are gone. A mapping made against an old raw D-pad row no longer fires, so re-record it onto the POV hat.

The hat turns with the remote's hold. Set **Held As** in the Gyro card's **Grip** fold to one of the two sideways holds and the remote's physical Right reads as Up, so Up on the mapping table is up in the hold. See [Holds](#holds).

---

## Mayflash DolphinBar

A Mayflash DolphinBar in mode 4 lists four remote slots to Windows, and PadForge reads each remote in them as a Wii Remote.

The bar gives no serial number for a remote. PadForge reads the remote's factory calibration from its memory and uses it as the serial, so a remote keeps its slot assignment and mappings in whichever of the bar's four slots it lands in. The serial is read again at every connection, since another remote can sync into the slot.

- An empty bar slot gets no device row. A slot that fails every write is not a remote, however much input it sends. A remote that syncs into it later appears once it answers a status request.
- A remote saved under the bar slot it sat in before 5.3.0 takes that entry over the first time it connects with a serial. Its slot assignments carry over. An entry that is online is never taken.

Nobody has run a DolphinBar with this code yet. The driver change was written against mode 4.

---

## Motion

The Wii Remote's accelerometer and the Wii Motion Plus gyro flow through the same sensor pipeline as any other motion pad. Gyro-to-mouse, gyro-to-stick, and motion mapping all work. See [Gyro](../guides/gyro.md) for calibration, sensitivity, and the engage controls.

A Nunchuk carries its own accelerometer. When one is attached, three more sources appear in the picker: **Nunchuk Accelerometer**, **Nunchuk Lean** and **Nunchuk Shake**. They read the Nunchuk's own motion, separate from the remote's, so you can map each hand independently. **Nunchuk Accelerometer** is offered only on the **Motion Accelerometer** row, the one row that reads it.

The Nunchuk accelerometer sources work over Remote Link too, so a Nunchuk shared from another PC exposes them just like a local one.

### Holds

The driver delivers the remote's motion in the aiming frame only. Hold the remote sideways and every axis a game reads is a quarter turn off. The **Held As** row, in the **Grip** fold of the Gyro card ([Gyro](../guides/gyro.md#grip)) in the controller page's **Motion & Touch** section, rotates the gyro, the accelerometer, and gravity into the frame of the hold you are using. It applies to the mapping rows, to the motion a Nintendo or PlayStation slot reports, and to the [DSU Motion Server](../reference/dsu-motion-server.md) feed.

| Held As | The hold |
|---|---|
| Pointing | Aimed at the screen, buttons up. The default. |
| Sideways, Face Up | The NES-style hold. Top edge left, buttons up. |
| Wii Wheel, Face Toward You | The wheel shell. Top edge left, buttons toward you. |
| Upright | Pointer at the ceiling, buttons toward you. |

The two sideways holds differ only in which way the buttons face, and they need different rotations, so pick the one that matches. The D-pad turns with the grip in both sideways holds. Changing the hold recenters the motion neutrals, so hold the remote still for a moment afterward. The Nunchuk is its own body in the other hand and keeps its own frame.

The Gyro card shows for a remote without Motion Plus as well. On an accelerometer-only remote it carries the **Grip**, **Motion Steering** and **Gyro Tilt** folds and hides what acts on gyro rates: Motion Passthrough, the calibration, the sensitivity, the live rates, and the **Engage**, **Response Shaping** and **Reference Frame** folds.

### Emulators

Keep **Motion Passthrough** on the Gyro card at **Raw**, the default. An emulator integrates the rate it receives, and on **Tuned** the card's default tuning runs smoothing and a 3°/s deadzone on that rate first, which leaves the integrated orientation drifting after a tilt and wrong after a sharp turn. Details on [Gyro](../guides/gyro.md#motion-passthrough).

The Motion Plus zero is calibrated when the remote connects. The scale is fixed in the driver, which reads no calibration block from the remote, so a fast turn can read a little short. See [Wii Controllers Internals](../reference/wii-controllers-internals.md#motion-plus-calibration-known-limitation).

---

## IR pointer

The Wii Remote's IR camera can drive an on-screen pointer. Point the remote at the screen and the camera tracks the sensor bar. Three mapping sources appear in the picker for a Wii Remote: **IR Pointer X**, **IR Pointer Y**, and **IR Offscreen**. They only show up when the assigned device is a Wii Remote.

Map **IR Pointer X** and **IR Pointer Y** to the right stick to aim, or to mouse motion to point the cursor at the screen.

When the camera loses sight of the sensor bar, near an edge of the screen or when you point away, the IR Pointer sources hold their last aim until the bar comes back, the way the cursor freezes. They used to jump to the center of the screen. A remote reads center until it first sees the bar after it connects, after a profile switch, or after its slot's mappings are replaced.

The aim corrects for twist. Roll the remote in your hand and the pointer stays on what you point at, because PadForge turns the aim back by the angle between the bar's two lights. The remote's accelerometer tells the left light from the right when the bar comes into view. It keeps reading while the bar is out of view, so a remote turned over out of sight is read the right way up when it finds the bar again.

**IR Offscreen** reads on when the camera loses sight of the sensor bar, so aiming off the screen registers as a press. Many lightgun games reload when you point off-screen, and this source drives that. It fits a button, an Up or Down key of an Incremental or Ramp source, and a macro trigger.

An **IR Pointer** card appears in the controller page's **Motion & Touch** section when the assigned device has an IR camera. It holds the pointer mode up front and the tuning under **More**.

### Pointer Mode

The card's **Mode** row sets how the aim drives the OS cursor. Pick one of four modes:

- **Mouse**: the cursor follows where you point, one-to-one.
- **FPS Mouse**: the offset from screen center becomes cursor velocity, for first-person games. This mode adds an **FPS Speed** slider (5 to 100, default 35) that sets cursor speed at full aim.
- **4:3 Border**: confines the cursor to a 4:3 region and pins it to the edge when you aim past it.
- **16:9 Border**: the same, for a 16:9 region.

The mode shapes the cursor only. **IR Pointer X** and **IR Pointer Y** mapped to a stick or button keep reading the raw aim.

<!-- SCREENSHOT: wii-pointer-mode -->
![The IR Pointer card with the Mode dropdown and the FPS Speed slider](../images/wii-pointer-mode.png)

### Pointer tuning

The rows under the card's **More** line the pointer up with your screen:

- **Sensor Bar Position**: **Centered**, **Above the Screen**, or **Below the Screen**. Set this to where your sensor bar actually sits so the pointer lines up.
- **Vertical Offset**: shifts the pointer up or down to compensate for the bar's height, 0 to 50 percent.
- **Smoothing**: steadies the pointer against camera jitter, 0 to 100 percent.

Each IR Pointer source row also has a **Sensitivity** dial, from 0.1 to 5.0.

A remote calibrated as a light gun ignores **Sensor Bar Position** and **Vertical Offset**, because the calibration measured where the bar sits.

![The IR Pointer card with sensor-bar position, vertical offset and smoothing under More](../images/pad-pointer.png)

### Light gun

Calibrate the remote to your screen and the crosshair lands on the spot it points at. Select the remote on the [Devices](../features/devices.md#light-gun) page, and on its **Gun Calibration** row click **Calibrate**. Four targets appear in turn. From where you play, point the remote at each one and press **B**. Esc or **Home** cancels. The range is saved for that remote, and every IR Pointer source and pointer mode aims through it. The row's reset button returns the remote to its default range.

<!-- SCREENSHOT: devices-light-gun -->
![The Gun Calibration row of a Wii Remote on the Devices page](../images/devices-light-gun.png)

For a light-gun game that aims with a stick:

- Map **IR Pointer X** and **IR Pointer Y** onto one stick of whichever virtual controller the game or emulator reads.
- Leave that stick's **Deadzone** at 0 in the controller page's **Sticks & Triggers** section ([Stick Deadzones](../features/stick-deadzones.md)). Above 0, the default **Scaled Radial** shape keeps the stick inside a circle, which cuts off the screen's corners.
- Set the emulator's own deadzone for that stick to 0 and its saturation to full. MAME, for one, starts at a 0.15 deadzone and 0.85 saturation.
- Map **IR Offscreen** to the game's reload button.

---

## Balance Board

The Wii Balance Board pairs the same way as any other Wii controller and exposes three sources:

- **Balance Total Weight**: the weight on the board, computed in real kilograms and scaled across a 0 to 150 kg range.
- **Balance Lean X**: the left-right weight shift, as a ratio.
- **Balance Lean Y**: the front-back weight shift, as a ratio.

Both leans rest in the middle while the board carries 5 kg or less, and they reach their end when all the weight is on one side.

The board's factory calibration is read automatically, so weight reads in real kilograms without setup. A board shared over [Remote Link](../guides/remote-link.md) sends its calibration along and reads the same on the other PC, when both PCs run PadForge 7. The weight zero-point (tare) is not adjustable in the app yet, so **Balance Total Weight** reads without a tare offset.

Assigning the board maps nothing by itself. Give a stick, a trigger or a button one of the three sources above. On a MIDI controller its four corner sensors have a control change each: 0, 1, 3 and 4.

![Balance Board sources in the mapping picker](../images/wii-balance-sources.png)

---

## Speaker

A Wii Remote can play macro sounds through its built-in speaker. The speaker is low-rate audio, so it handles beeps and short cues rather than music. Its settings are on the Audio card in the controller page's **Lights & Sound** section ([Controller Audio](../features/controller-audio.md)), as for other controllers with a speaker.

---

## Left Joy-Con motion

A combined Joy-Con pair carries a full motion sensor in each half. On a pair the plain **Gyro Pitch / Yaw / Roll / Horizontal** rows read both halves fused: each half is debiased against its own measured bias, then the two rates are averaged. The **Motion Gyro** passthrough row is never fused and reads the right half raw, because the passthrough has to stay a single real sensor stream. Each half also gets its own explicit rows, offered only on a pair:

| Source | Reads |
|---|---|
| **Left Joy-Con Gyro Pitch**, **Left Joy-Con Gyro Yaw**, **Left Joy-Con Gyro Roll**, **Left Joy-Con Gyro Horizontal (Yaw + Roll)** | The left half's rotation rate, raw, one row per axis. Bind them to mouse or stick axes like the plain gyro axes. |
| **Right Joy-Con Gyro Pitch**, **Right Joy-Con Gyro Yaw**, **Right Joy-Con Gyro Roll**, **Right Joy-Con Gyro Horizontal (Yaw + Roll)** | The right half's rotation rate, raw, which is what the plain rows read before fusion. |
| **Left Joy-Con Motion Gyro** | The left half's full gyro stream to the virtual controller's motion gyro output, in place of the right half's. It is offered only on the **Motion Gyro** row. |
| **Left Joy-Con Accelerometer** | The left half's full accelerometer stream to the virtual controller's motion accelerometer output. It is offered only on the **Motion Accelerometer** row. |
| **Left Joy-Con Lean** | The left half's tilt, for motion steering or any axis row. |
| **Left Joy-Con Shake** | How hard the left half is shaken, whatever its tilt, for shake-to-press bindings. |

The two hands read independently, so the left half can drive the cursor while the right half's gyro aims a stick.

**Left Joy-Con Accelerometer**, **Left Joy-Con Lean** and **Left Joy-Con Shake** are the same three sources that show as **Nunchuk Accelerometer**, **Nunchuk Lean** and **Nunchuk Shake** on a Wii Remote. The gyro rows have no Nunchuk counterpart. The Nunchuk carries no gyro.

- Joy-Con 2 pairs expose the same left-side sources.
- The left sensor runs through the same pipeline as the primary one. The sensitivity, response shaping, and engage controls on the [Gyro](../guides/gyro.md) card all apply, and those device-level sliders tune both halves at once. The per-row **Sensitivity** dial is the independent knob.
- Gyro calibration samples both halves in one run and stores a separate bias for each, so hold both halves still.
- The [Devices](../features/devices.md) page shows the left half's readings as **Aux Gyroscope** and **Aux Accelerometer**.
- The left-side sources work over [Remote Link](../guides/remote-link.md), like the Nunchuk pair.

### One slot for every Joy-Con grip

A Joy-Con set shows up as three separate devices over its lifetime: the combined pair, the left half alone, and the right half alone. Assignments are per device and persist while a device is offline, so you can assign all three to the same virtual controller slot, each with mappings that fit its grip (sideways single, upright pair). Whichever identity is currently connected feeds the slot. Splitting the pair or rejoining it switches mapping sets on its own, with nothing to reconfigure.

A single Joy-Con held sideways needs no rows of its own for that grip. PadForge reads a half as a small gamepad on its side: its stick already counts in the turned grip, SL and SR are the bumpers, and its four buttons are the action buttons. For another layout, save each grip as its own [profile](../guides/profiles.md), or put the alternate grip behind a [shift layer](../guides/shift-layers.md) to switch hold modes live without touching the device list.

---

## Joy-Con IR brightness

The right Joy-Con's IR camera reports a single brightness value, exposed as a source called **IR Brightness**. Cover the sensor and it reads bright. Uncover it and it reads dark. It works on the standalone right Joy-Con and on a combined pair, where the right half's camera feeds the source, so a split-pair grip can use the cover gesture too. The left Joy-Con alone does not have it, and neither does a Joy-Con 2 (its inner edge carries the optical mouse instead).

Map it three ways:

- To a button, using the row's threshold, so covering the sensor counts as a press.
- To a trigger, for an analog value.
- To a stick axis.

![IR Brightness source in the mapping picker](../images/joycon-ir-source.png)

---

## Ring-Con

A right Joy-Con on the rail of a Ring Fit Adventure Ring-Con reads the ring's flex as two sources, **Ring-Con Squeeze** and **Ring-Con Pull**. Each reads one direction, from nothing at rest to full at a hard squeeze or pull, so a squeeze and a pull map to separate buttons or triggers as they are. To drive one stick axis with both, add both sources to the row and turn on **Invert** for the pull.

It works on a standalone right Joy-Con and on a combined pair, over Bluetooth. PadForge switches the ring on only while a mapping reads one of its sources, because reading it keeps the Joy-Con's IR and NFC chip powered. The IR camera and the NFC reader share that chip and come first, so while any mapping reads **IR Brightness** or an NFC tag, the ring reads nothing.

The ring's resting point is its first reading each time it switches on, so hold it at rest for a moment when the Joy-Con connects. Slide the Joy-Con onto the ring before connecting it: a ring attached later is found the next time the Joy-Con connects.

---

## Joy-Con 2 optical mouse

A Nintendo Switch 2 Joy-Con has an optical mouse sensor on its inner edge, the flat side that clips onto the console. Stand the Joy-Con on that edge and slide it across a surface, and it drives two sources, **Mouse Motion X** and **Mouse Motion Y**. Either half works, left or right, as a standalone Joy-Con 2. A combined Joy-Con 2 pair does not expose the sensor, so split the pair to use it.

Map them to:

- A stick, for mouse-look.
- A button, using the row's **Invert** direction, the **Half** and **Bidirectional** options, and a threshold.
- Horizontal or vertical scroll.

Each Mouse Motion row has a **Sensitivity** dial. This needs PadForge's bundled controller library build that exposes the sensor.

![Mouse Motion sources in the mapping picker](../images/joycon2-mouse-sources.png)

---

## Requirements

- A Bluetooth radio. The Wii controller connects over Bluetooth, so the PC needs a working adapter.
- PadForge runs elevated. The Windows Bluetooth stack writes the link key itself, so nothing touches the registry.

---

## Related pages

- [Devices](../features/devices.md): the Pair a Controller button and the paired controller's row.
- [Gyro](../guides/gyro.md): tune the Wii Remote's motion sensors and set the hold.
- [Wii Controllers Internals](../reference/wii-controllers-internals.md): the pairing ceremony, the sensor frame, and the Motion Plus calibration limitation.
- [Driver Management](../features/driver-management.md): HIDMaestro and HidHide driver setup.

---

*Last updated for PadForge 7.0.0.*
