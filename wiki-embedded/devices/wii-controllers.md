# Wii Controllers

*Connect a Wii Remote, a Wii U Pro Controller or a Balance Board, and map the pointer, the motion and the extensions. The special sensors of the Joy-Con are on this page too.*

![The Devices page with a Wii Remote and its Nunchuk picked in the list. The card Test Inputs shows the Nunchuk's stick moved, and the card Settings has the row Gun Calibration](../images/wii-controllers-devices.webp)

A Wii controller reaches the Pi over the Pi's own Bluetooth, or through a [Mayflash DolphinBar](#mayflash-dolphinbar) in one of its USB-A ports. Read [what has been tried](#what-has-been-tried) before you choose.

Once it is connected, it is a controller like any other. Assign it on [Devices](../features/devices.md) and change what its buttons do in [Mappings](../features/mappings.md).

---

## Pairing a Wii controller

1. Open **Devices** and press **Pair a Controller**.
2. Set **Controller Family** to **Nintendo Wii**. The title of the window changes to **Pair a Wii Remote**.
3. Press **Pair**.
4. Press SYNC on the controller. A Wii Remote and a Balance Board have a red SYNC button under the battery cover. A Wii U Pro Controller has a small one on its back.
5. Keep the controller near the Pi while its lights blink. It is paired without another click.
6. Press **Done**.

The Pi looks until it has found a controller or you press **Cancel**. Controllers that blink at the same time are all paired.

Holding 1 and 2 on a Wii Remote does not pair it with the Pi. Use SYNC.

---

## Supported controllers

PadForge fills in this layout when you assign the controller to a virtual Xbox controller. You can change every part of it.

| Controller | Layout |
|---|---|
| Wii Remote, Wii Remote Plus | The trigger B presses A, and the button A presses B. 1 is X and 2 is Y. Plus is Start, Minus is Back and Home is the Xbox button. The D-pad is the D-pad. The remote has no sticks, so the virtual sticks stay in the middle. |
| Wii Remote with Nunchuk | The same. The Nunchuk's stick is the left stick, C is the left shoulder button and Z the left trigger. |
| Wii Remote with Classic Controller | Sticks, D-pad, L, R, Plus, Minus and Home go to their counterparts. The four face buttons go by their place, so the bottom one presses A. ZL and ZR are the triggers. They are buttons, so a trigger is pulled all the way or not at all. |
| Wii U Pro Controller | The same as the Classic Controller, and its sticks can be pressed |

The motor of a Wii Remote is on or off, so weak and strong rumble feel the same. The four lights show the number of the virtual controller.

!!! note "Plug in the extension first"
    PadForge fills in the layout at the moment when you assign the controller, and only for what the controller has then. If you plug in a Nunchuk or a Classic Controller later, its sticks and shoulder buttons are in the list of inputs, but nothing uses them. Map them by hand. Or take the remote off the virtual controller under **Used By** and put it back. That fills in the whole layout and undoes what you had changed.

### Guitars, drums and other extensions

These three have a place on a gamepad, so PadForge fills in a layout for them as well:

| Extension | Layout on a virtual Xbox controller |
|---|---|
| DJ Hero turntable | Green, red and blue of either platter are A, B and X, and the Euphoria button is Y. The left platter moves the right stick sideways, and the right platter moves it up and down. The crossfader, the effects dial and the buttons of each single platter are extra inputs. |
| Taiko drum (TaTaCon) | The left and the right half of the drum's face press the two sticks. The left and the right rim pull the two triggers. |
| Densha de GO! Shinkansen controller | The brake lever is the left trigger and the power lever the right one. The buttons and the D-pad go to their counterparts. |

The others have numbers in place of names. Nothing is mapped until you do it, for example with **Map All** in **Mappings**.

| Extension | Its inputs |
|---|---|
| Guitar Hero guitar | Button 0 to 4 are the frets green, red, yellow, blue and orange. Button 5 is the pedal, 6 is Minus and 7 is Plus. Strumming is POV 0 up and down. Axis 0 and 1 are the stick, Axis 3 is the whammy bar and Axis 4 the touch bar. A Guitar Hero III guitar has no touch bar. For the tilt, take **Gyro Tilt X** or **Gyro Tilt Y**. |
| Guitar Hero World Tour drums, Band Hero drums | Button 0 to 5 are green, red, blue, yellow, the bass pedal and orange. Axis 6 to 11 tell how hard each of them was hit, in the same order. Axis 12 is the hi-hat pedal. |
| uDraw GameTablet, Drawsome tablet | Axis 0 and 1 are the place of the pen, and Axis 2 is its pressure. Button 2 is on while the tablet sees the pen. Button 0 and 1 are the two buttons on the pen of a uDraw. |

While a Classic Controller, a guitar, a drum, a turntable or the Shinkansen controller is plugged in, the buttons of the remote itself do nothing. Its D-pad still works, as Button 22 to 25.

### D-pad mapping

The D-pad comes as one POV, POV 0, whose four directions you can map one by one. In the two [sideways holds](#holds) the directions turn with the remote.

---

## Mayflash DolphinBar

The DolphinBar is a sensor bar with a Bluetooth radio of its own. Plug it into a USB-A port of the Pi and set it to mode 4. The bar's mode button steps through its four modes, and the fourth light stands for mode 4. In the other modes the bar turns a remote into a keyboard, a mouse or a simple gamepad.

To connect a remote, press SYNC on the bar and then the red SYNC button in the remote. You do not need **Pair a Controller**.

- The bar has room for four remotes. Each one has a row of its own on **Devices**, and an empty place has none.
- A remote that you turn on later appears after a few seconds.
- A remote keeps its settings, whichever of the four places it gets. The bar gives no serial number, so PadForge tells the remotes apart by the calibration that the factory stored in each of them.

---

## Motion

Every Wii Remote has an accelerometer. A gyro comes with Motion Plus, which is built into a Wii Remote Plus and is an adapter for the older ones. You set up both on the card **Gyro** in the section **Motion & Touch** of the controller's page, as for any other controller. [Gyro](../guides/gyro.md) explains it.

The gyro works on the remote alone, with a Nunchuk and with a Classic Controller. With any other extension it does not.

A remote without Motion Plus shows the card too. It has the folds **Grip**, **Motion Steering** and **Gyro Tilt** there, which work from the accelerometer.

A Nunchuk has an accelerometer of its own, and the list of inputs has three sources for it:

| Source | What it reads |
|---|---|
| **Nunchuk Lean** | How far you tilt the Nunchuk, for steering or a stick |
| **Nunchuk Shake** | How hard you shake it, for a button |
| **Nunchuk Accelerometer** | The whole sensor, for the row **Motion Accelerometer**. Only that row offers it. |

### Holds

A Wii Remote measures its motion as if it pointed at the screen with its buttons up. If you hold it another way, tell PadForge with **Held As** in the fold **Grip** of the card **Gyro**:

| **Held As** | How you hold the remote |
|---|---|
| **Pointing** | Pointed at the screen, buttons up. The default. |
| **Sideways, Face Up** | Like a small gamepad: the front end to the left, buttons up |
| **Wii Wheel, Face Toward You** | In the wheel: the front end to the left, buttons toward you |
| **Upright** | Front end to the ceiling, buttons toward you |

This turns the motion for your mappings, for the virtual controller and for the [Motion Server](../features/motion-server.md). In the two sideways holds the D-pad turns with it, so that up is up in your hands. The Nunchuk stays as it is, because the other hand holds it.

A change also makes PadForge take the remote's position as the new middle. Hold it still for a moment.

### Emulators

Leave **Motion Passthrough** on the card **Gyro** at **Raw**, the default, when an emulator reads the motion. An emulator adds up how far the remote has turned. **Tuned** takes its dead zone off every turn, by default 3° a second, and slow turns vanish. The remote in the game then drifts away from the one in your hand.

---

## IR pointer

A Wii Remote has an infrared camera in its front and aims by the two lights of a sensor bar. Put a sensor bar above or below the screen that you play on. A DolphinBar is one, and two other infrared lights work as well.

The pointer works on the remote alone, with a Nunchuk and with a Classic Controller. Its sources are in the list of inputs:

| Source | What it reads |
|---|---|
| **IR Pointer X**, **IR Pointer Y** | The place that you point at, across and down |
| **IR Offscreen** | On while the remote does not see the sensor bar |

Map the first two to a stick, or to **Mouse X** and **Mouse Y** of a Keyboard + Mouse controller to [move the mouse](#pointer-mode).

- When the remote loses sight of the bar, the pointer stays at its last place until the bar is back. After the remote connects and after a change of profile, it reads the middle until it sees the bar.
- You can twist the remote in your hand. The pointer stays where you point.
- **IR Offscreen** turns on 0.15 seconds after the bar is gone and off as soon as it is back. Many light gun games reload when you point off the screen, so map it to the reload button. It can also start a macro.
- **Sensitivity** in the source's row goes from 0.1 to 5.0. At 1.0, the default, a stick is pushed all the way when the bar is about to leave the camera's view.

### Pointer Mode

![The card IR Pointer on the page of a Keyboard + Mouse controller. Mode reads FPS Mouse, the slider FPS Speed stands at 35, and More is open with Sensor Bar Position, Vertical Offset and Smoothing](../images/wii-controllers-ir-pointer.webp)

The card **IR Pointer** is in **Motion & Touch** too. On the Pi its **Mode** has one entry, **FPS Mouse**. It counts for **Mouse X** and **Mouse Y** alone. Sticks and buttons read the pointer itself.

With **FPS Mouse** the remote steers the mouse the way a stick does. The further from the middle you point, the faster the mouse moves. It rests while you point at the middle, within 4% of the way to the edge, and while the remote does not see the bar.

**FPS Speed** goes from 5 to 100, and the default is 35. At 35 the mouse moves by 280 counts a second when you point at the edge, and each step adds 8.

The other modes of PadForge on Windows put the cursor on the spot that you point at. The Pi has none of them, because it does not know the size of your computer's screen.

### Pointer tuning

These rows are on the same card under **More**. They change the pointer for sticks and buttons too.

| Row | What it does | Range and default |
|---|---|---|
| **Sensor Bar Position** | Where the bar stands | **Centered**, **Above the Screen** or **Below the Screen**. The default is **Centered**. |
| **Vertical Offset** | Moves the aim toward the bar. At 50% that is a quarter of the way from top to bottom. With **Centered** it does nothing. | 0 to 50%, default 0 |
| **Smoothing** | Steadies a pointer that shakes. The higher the value, the later the pointer follows. | 0 to 100%, default 0 |

### Light gun

Calibrate the remote to your screen, and the aim reaches from edge to edge. The page has to be open in a browser on the screen that you play on.

1. Pick the remote on **Devices**, and press **Calibrate** in the row **Gun Calibration** of the card **Settings**. The browser goes to full screen.
2. Point at the first target from where you play, and press B.
3. Do the same for the three others.

Esc or Home on the remote cancels. The range is kept for this remote, and a calibrated remote ignores **Sensor Bar Position** and **Vertical Offset**. [Devices](../features/devices.md#light-gun) has the messages and what to do about them.

For a light gun game that aims with a stick:

- Map **IR Pointer X** and **IR Pointer Y** to one stick, X to X and Y to Y.
- Leave the dead zone of that stick at 0 in **Sticks & Triggers**. Above 0, the default shape **Scaled Radial** keeps the stick inside a circle, and the corners of the screen are out of reach. [Stick Deadzones](../features/stick-deadzones.md) has the shapes.
- Set the dead zone of the emulator to 0 as well, and let it use the stick's whole range.
- Map **IR Offscreen** to the reload button of the game.

---

## Balance Board

Pair the Balance Board like a Wii Remote. It has three sources:

| Source | What it reads |
|---|---|
| **Balance Total Weight** | Your weight, from 0 to 150 kg. PadForge takes the scale from the board's own calibration. |
| **Balance Lean X** | How far your weight is to the right or to the left |
| **Balance Lean Y** | How far your weight is to the front or to the back |

Lean is a ratio, so it does not depend on what you weigh. If a direction comes out the wrong way, turn on **Invert** for that source. The weight cannot be set to zero with something on the board.

!!! warning "Clear the stick rows first"
    PadForge takes the board for a gamepad and puts its four corner sensors on the two sticks when you assign it. A game then sees two sticks that do not rest. In **Mappings**, press the × at the end of the rows **Left Stick X**, **Left Stick Y**, **Right Stick X** and **Right Stick Y**. Then add the sources above to the rows that you want.

---

## Speaker

A Wii Remote plays macro sounds from its own speaker, at 2,000 samples a second. That is enough for beeps and short cues, and too little for music. The card **Audio** in **Lights & Sound** has the volume. See [Controller Audio](../features/controller-audio.md).

---

## Left Joy-Con motion

Two Joy-Con that are connected at the same time become one controller, and each half has a motion sensor of its own. The plain gyro sources, such as **Gyro Yaw**, read the average of both. To use one hand by itself, take one of these. They are in the list for a pair only.

| Source | What it reads |
|---|---|
| **Left Joy-Con Gyro Pitch**, **Left Joy-Con Gyro Yaw**, **Left Joy-Con Gyro Roll**, **Left Joy-Con Gyro Horizontal (Yaw + Roll)** | How fast the left half turns |
| **Right Joy-Con Gyro Pitch**, **Right Joy-Con Gyro Yaw**, **Right Joy-Con Gyro Roll**, **Right Joy-Con Gyro Horizontal (Yaw + Roll)** | How fast the right half turns |
| **Left Joy-Con Lean** | How far the left half is tilted |
| **Left Joy-Con Shake** | How hard the left half is shaken |
| **Left Joy-Con Motion Gyro**, **Left Joy-Con Accelerometer** | The whole sensor of the left half, for the rows **Motion Gyro** and **Motion Accelerometer** |

So each hand can have a job of its own, such as steering with the left and aiming with the right.

- The motion that a virtual controller passes on comes from the right half. The last two sources of the table switch it to the left one.
- The settings on the card **Gyro** count for both halves. **Sensitivity** in a source's row counts for that row alone.
- **Calibrate Gyro** measures both halves in one go, so put both down before you press it.
- [Devices](../features/devices.md) shows the left half as **Aux Gyroscope** and **Aux Accelerometer**.

### One slot for every Joy-Con grip

PadForge knows a pair of Joy-Con as three controllers: the pair, the left half alone and the right half alone. Each has its own settings, and it keeps its assignment while it is away. Assign all three to the same virtual controller, and it goes on working when you split the pair or put it together again.

A half by itself is laid out for the sideways hold, with the rail up. The stick is turned to match. The four buttons are A, B, X and Y by their place, SL and SR are the shoulder buttons, Minus or Plus is Start, and Capture or Home is the Xbox button. L and ZL, or R and ZR, have no place in this layout, so map them yourself. If you want to hold a half upright, map its controls by hand.

The Joy-Con 2 are different. Each half always is a controller of its own, laid out for the sideways hold. If you assign both to one virtual controller, both sticks move its left stick. To play with both as a pair:

1. Assign both halves to the same virtual controller.
2. In **Mappings**, press **More** and then **Clear All**.
3. Press **Map All**. For each control that the page names, press the button or move the stick that you want for it, on either half.

---

## Joy-Con IR brightness

The right Joy-Con has an infrared camera at the end of its grip. **IR Brightness** reads how bright its picture is. Cover the camera with a finger and the value rises to full. With nothing in front of it, the value is low.

Map it to a button to use the cover as a press, or to a trigger or a stick for a value in between. It works with a right Joy-Con alone and in a pair. A left Joy-Con and the Joy-Con 2 do not have it.

The camera is on only while a mapping reads it, because it takes from the battery.

---

## Ring-Con

A right Joy-Con in the rail of a Ring-Con, the ring of Ring Fit Adventure, reads how the ring bends:

| Source | What it reads |
|---|---|
| **Ring-Con Squeeze** | How hard you press the ring together |
| **Ring-Con Pull** | How hard you pull it apart |

Each goes from nothing at rest to full. For both on one stick axis, add both sources to its row and turn on **Invert** for the pull.

- The Joy-Con has to be connected over Bluetooth, alone or in a pair.
- Slide it into the ring before you connect it. A ring that you attach later is found the next time the Joy-Con connects.
- Hold the ring at rest when the Joy-Con connects, and when you map the ring. PadForge takes the first reading as the resting point.
- The ring is read only while a mapping uses it. While **IR Brightness** or an [NFC tag](../features/nfc-tags.md) is mapped, the ring reads nothing, because the camera and the tag reader come first.

---

## Joy-Con 2 optical mouse

Each Joy-Con 2 has the sensor of an optical mouse on its inner edge. Stand it on that edge and slide it over the table. **Mouse Motion X** and **Mouse Motion Y** read the movement.

Map them to a stick to look around, to **Mouse X** and **Mouse Y** of a Keyboard + Mouse controller, to its wheel, or to a button. **Sensitivity** in the source's row goes from 0.1 to 5.0, and the default is 1.0.

---

## What has been tried

No real Wii or Switch controller has been connected to a Pi yet. A stand-in for a Wii Remote, a program that sends what the real one is documented to send, paired over Bluetooth, but its connection fell silent within five seconds, and the cause is not known. Stand-ins that were connected without the radio worked, two of them in the way a DolphinBar shows its remotes: the remote, the Nunchuk, the Classic Controller, the guitar, the Balance Board, the pointer, the calibration, the gyro, rumble, the lights and the speaker. The other extensions, and on the Joy-Con the infrared camera, the Ring-Con, the left half's motion and the optical mouse, have not been tried at all.

---

## Related pages

- [Pair over Bluetooth](../guides/bluetooth.md): every kind of controller, and how to remove a pairing.
- [Gyro](../guides/gyro.md): sensitivity, calibration and aiming by motion.
- [Button and Axis Mappings](../features/mappings.md): sources, modes and **Map All**.
- [NFC Tags](../features/nfc-tags.md): the tag reader of a Joy-Con and a Pro Controller.
- [Supported Devices](supported.md): the other controllers that the Pi reads.

---

*Last updated for PadForge Embedded 7.0.0.*
