# Touchpad

*Use a touchpad as a mouse, as a stick, as a D-pad or for gestures, and set how each of them feels.*

![The Touchpad card for a DualSense, with Mouse Sensitivity X, Mouse Sensitivity Y and Jitter Reduction at the top, a drawing of the pad with a dot under a finger below them, and eight closed lines at the foot](../images/touchpad-card.webp)

A game that uses the touchpad of a PlayStation controller needs nothing from this page. When you assign a device with a touchpad to a virtual PlayStation controller, PadForge maps two fingers and the click by itself. This page is about everything else that a touchpad can do.

Open the controller's page and go to **Motion & Touch**. The **Touchpad** card shows while the device under **Driven by** has a touchpad:

- a DualShock 4, a DualSense or a DualSense Edge
- a Steam Controller of 2015 or 2026 or a Steam Deck, which have two touchpads each
- a controller with SInput firmware and a touchpad
- a phone with a [Web Controller](../guides/web-controller.md) layout that has a touchpad
- a touch screen at the Pi, with the [Touchpad Overlay](overlays.md#touchpad-overlay) or with a touch area of the [Touch Controller](touch-controller.md)
- a [touchpad](#touchpads-that-you-plug-in) or a [drawing tablet](#drawing-tablets) on one of the Pi's USB ports

---

## What lives on this card

| Part | What it is for |
|---|---|
| [**Mouse Output**](#mouse-output) | Speed and feel when a finger moves the mouse. It stands on the card itself, with more settings under **More**. |
| [**Stick / D-Pad Output**](#stick-d-pad-output) | The pad as a stick or a D-pad |
| [**Synthetic Pressure**](#synthetic-pressure) | Three steps of pressure for pads that cannot feel how hard you press |
| [**Swipe Haptics**](#swipe-haptics) | Small pulses while your finger slides |
| [**Click Haptics**](#click-haptics) | A pulse when you press the pad in and when you let it go |
| [**Gesture Detection**](#gesture-detection) | Turns gestures on |
| [**In-Box Gestures**](#in-box-gestures) | Swipes, taps, pinches, shapes and more |
| [**Custom Gestures**](#custom-gestures) | Gestures that you record |

All switches are off at first, except **Jitter Reduction**. The numbers start at values that work, so you can turn a feature on and change them later.

A controller with two touchpads has the list **Touchpad Number** at the top of the card. 1 is the left pad and 2 the right one. Each pad keeps its own settings. Only **Synthetic Pressure** counts for both.

---

## What you can map

These inputs stand in the **Source** list of a row in [**Mappings**](mappings.md#2-source-dropdown), in the group of your device:

| Input | What it reads |
|---|---|
| **Touchpad 1 Finger 1 X**, **Touchpad 1 Finger 1 Y** | On **Mouse X** and **Mouse Y**, the finger's movement. On a stick, its place on the pad: the middle of the pad is the center of the stick, and so is a lifted finger. |
| **Touchpad 1 Finger 1 Touch** | On while the finger is on the pad |
| **Touchpad 1 Finger 1 Pressure** | How hard the finger presses. A DualSense and a DualShock 4 cannot tell and read full with every touch. |
| **Touchpad Click** | The press of the pad. On a Steam Deck and a Steam Controller of 2026 that is the left pad, and **Misc 2** is the right one. |
| **Touchpad Stick X**, **Touchpad D-Pad Up** and the others of their group | The pad as a stick or a D-pad. They need [Stick / D-Pad Output](#stick-d-pad-output). |
| **Swipe Up**, **Tap**, **Circle (Clockwise)** and so on | [Gestures](#in-box-gestures), once you turn them on |

A second finger has the same inputs with **Finger 2** in the name.

A device with one touchpad also has parts of the pad as inputs of their own. **Touchpad 1 Finger 1 Touch (Left Half)** is on only while the finger is in that half. There are four halves and four quadrants, which meet in the middle of the pad, so **(North Quadrant)** is the triangle at the upper edge. The four quadrants make four buttons. **Touchpad Click** has the four halves too.

A device with two touchpads shows the number of the pad before a gesture or a stick, as in **Touchpad 2: Swipe Up**.

!!! note "The Pi cannot place the pointer"
    PadForge on Windows can put the pointer where your finger is on the pad. The Pi sends movements like any mouse, so its card has no settings for that. **Touchpad 1 Pointer X** and **Touchpad 1 Pointer Y** are in the list all the same. On **Mouse X** and **Mouse Y** they do nothing.

---

## Mouse Output

To move your computer's pointer with a touchpad:

1. Assign the device to a [Keyboard + Mouse](virtual-controllers.md#keyboard-mouse) controller.
2. In the first section, **Keys & Mouse**, click **List**, open the row **Mouse X** and pick **Touchpad 1 Finger 1 X**. In the row **Mouse Y**, pick **Touchpad 1 Finger 1 Y**.
3. Open **Left Click** and pick **Touchpad Click**. To click with a tap instead, turn on [**Tap / Double Tap / Triple Tap**](#in-box-gestures) and pick **Tap**.

The pointer follows your finger as on a laptop. You can lift the finger, put it down somewhere else and slide on.

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Mouse Sensitivity X** | 0.05 to 10× | 1.00 | The speed to the left and right |
| **Mouse Sensitivity Y** | 0.05 to 10× | 1.00 | The speed up and down |
| **Jitter Reduction** | On, off | On | Slows the smallest movements, so a resting finger does not shake the pointer. Nothing is cut off. You can still move it by a hair. |

At 1.00, a slide over the whole width of the pad sends 960 mouse counts. How far the pointer goes for that depends on the mouse speed that is set on your computer.

A slide over the whole height sends 960 as well. Since a pad is wider than it is high, the same finger movement takes the pointer farther up and down than sideways. Lower **Mouse Sensitivity Y** until both feel alike. On a DualSense or a DualShock 4, start with 0.50.

**More** has the rest:

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Invert Mouse X** | On, off | Off | A finger that goes right moves the pointer left |
| **Invert Mouse Y** | On, off | Off | A finger that goes down moves the pointer up |
| **Momentum** | On, off | Off | The pointer rolls on when you lift a moving finger. See [Momentum](#momentum). |
| **Response** | **Simple**, **Trackpad** | **Simple** | Whether the finger's speed counts. See [Response](#response). |

### Response

With **Simple**, the pointer goes as far as the finger, at any speed. **Trackpad** works like the touchpad of a laptop. A slow finger moves the pointer less, so you can hit something small, and a fast one moves it farther. The curve is that of libinput, which reads the touchpads of most Linux desktops.

| Finger speed | How far the pointer goes with **Trackpad** |
|---|---|
| Nearly still | A third of the way that **Simple** goes |
| From 6 mm/s to the **Speed Threshold** | The same way |
| Above the **Speed Threshold** | Farther. With the default threshold, up to 5.3 times as far, which a finger reaches at 520 mm/s. |

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Speed Threshold** | 20 to 600 mm/s | 130 | From this speed on, the pointer goes farther. With **Trackpad** only. |
| **Pad Width** | 20 to 150 mm | 69 | The real width of your pad. PadForge works out the finger's speed from it. With a number that is too large, the pointer speeds up too early. With **Trackpad** only. |
| **Acceleration** | 0 to 5 | 0 | Strengthens fast movements. Even 5 adds only a few percent to a quick slide. If you want a pointer that speeds up, pick **Trackpad**. With **Simple** only. |

### Momentum

With **Momentum** the pointer behaves like a trackball. Flick your finger over the pad and lift it while it moves. The pointer rolls on in the same direction, slows down evenly and stops. A touch stops it at once.

These rows rest until **Momentum** is on:

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Momentum Glide** | 0.80 to 1.00 | 0.90 | How long the pointer rolls. At 0.95 it rolls twice as far as at 0.90. At 1.00 it rolls until you touch the pad. |
| **Fling Boost** | 0.1 to 5 | 1.00 | The speed at the start of the roll. 1.00 is the speed of the finger. At 2.00 the pointer rolls four times as far. |
| **Fling Threshold** | 0 to 2 | 0.29 | How fast the finger has to be when you lift it, in pad widths a second. A slower one leaves the pointer where it is. |
| **Max Fling Speed** | 0 to 30 | 0, no limit | The fastest start of a roll, in pad widths a second. A quick flick is about 25. |
| **Stack Flings** | On, off | Off | Each swipe adds its speed to the roll before it. To stop the pointer, touch the pad and lift the finger without moving it. Without a **Max Fling Speed** the limit is 60. |

At the defaults, a flick of 10 pad widths a second rolls for about 2,100 counts and stops within half a second.

---

## Stick / D-Pad Output

Turn on **Enable Stick / D-Pad Output**, and the pad is a stick that has its center wherever your finger lands. Slide away from there to push it. Lift the finger, and it is centered.

Then map the new inputs. **Touchpad Stick X** and **Touchpad Stick Y** belong on the two rows of a stick. **Touchpad D-Pad Up**, **Touchpad D-Pad Right**, **Touchpad D-Pad Down** and **Touchpad D-Pad Left** are buttons.

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Max Radius** | 5 to 50% | 30% | How far you slide for a full push, as a share of the pad. A smaller number makes the stick quicker. |
| **Inner Deadzone** | 0 to 10% | 2% | The first bit of the way, which does not push the stick yet |
| **D-Pad Mode** | **Off**, **4-Way**, **8-Way** | **4-Way** | **4-Way** presses one direction at a time. **8-Way** presses two on a diagonal. **Off** takes the four directions out of the list. |
| **D-Pad Activation** | 5 to 50% | 15% | How far you slide before a direction is pressed |

The shares are of the pad's width when you slide sideways and of its height when you slide up or down. Only the first finger counts. The switch for gestures does not matter here.

---

## Synthetic Pressure

The buttons of a DualShock 2 and a DualShock 3 feel how hard you press, and some games use that. A touchpad that cannot feel it reads full as soon as you touch it. With **Enable Synthetic Pressure** it reads three steps:

| Your finger | The **Pressure** input reads |
|---|---|
| Off the pad | 0% |
| On the pad | **Touch Pressure Level**, 0 to 100%, 50% by default |
| Pressing the pad in | 100% |

Map the input to a trigger, or to a [pressure row](mappings.md#button-pressure) of a DualShock 3 preset. The list also has the pressure in parts of the pad. The four quadrants and **(Center)** make five buttons with pressure, and a finger is on one of them at a time.

Leave the switch off for the pads of a Steam Deck or a Steam Controller of 2026. They measure the pressure.

---

## Swipe Haptics

With **Enable Swipe Haptics** you feel a short pulse each time your finger has come a little farther on the pad, about 13 over its whole width. **Pulse Intensity** is the strength, from 5 to 100%, with 50% as the default. A finger that rests, lands or presses the pad in gives no pulse.

The line shows only for a device that can do it:

| Device | What pulses |
|---|---|
| DualSense, DualSense Edge, DualShock 4 | Both rumble motors, for a moment. When the game rumbles too, you feel the stronger of the two. |
| Steam Deck, Steam Controllers | The motor under that pad |
| SInput controller with a touchpad | The motor on the pad's side |

Phones, touch screens, drawing tablets and touchpads that you plug in have nothing that could pulse.

---

## Click Haptics

With **Enable Click Haptics** the same devices give one pulse when you press the pad in and one when you let it go. **Click Intensity** is the strength, from 5 to 100%, with 50% as the default.

It is meant for the pads of a Steam Deck and a Steam Controller of 2026. They have no click of their own while PadForge reads them.

---

## Gesture Detection

**Enable Gestures on This Touchpad** is the switch for all gestures of this pad. Turn it on, and then turn on the [gestures](#in-box-gestures) that you want or [record your own](#custom-gestures). A gesture is in the **Source** list only while it is turned on.

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Recognize** | **In-Box Only**, **Custom Only**, **Both** | **Both** | Which gestures count: the ones that PadForge knows, the ones that you recorded, or both |
| **Cooldown** | 0 to 5000 ms | 100 ms | How long the pad ignores the next gesture. What you mapped to a gesture stays pressed for the same time. |

If a game misses a gesture, raise **Cooldown**. With 0 the press is so short that hardly any game sees it. The second tap of a double tap has to come after the **Cooldown**, so keep it short if you use double taps.

To map a gesture, pick it from the **Source** list, or click **Record** in the row and do it on the pad. A double or triple tap is recorded as **Tap**, so pick those two from the list. In a [macro](../guides/macros.md), pick it under **Add from List**, since the macro's recording does not catch gestures.

---

## In-Box Gestures

![The line In-Box Gestures on the Touchpad card, open, with 4-Way Swipes and Tap / Double Tap / Triple Tap turned on and the limits of the swipes and the taps under them](../images/touchpad-gestures.webp)

| Switch | Inputs | How to do it |
|---|---|---|
| **Touch Spots (Left / Right / Top / Multitouch)** | **Left Touch**, **Right Touch**, **Top Touch**, **Multitouch** | Rest a finger there. The upper quarter is the top. Below it, the left two fifths are left and the rest is right. Two fingers are **Multitouch**. |
| **4-Way Swipes (Up / Down / Left / Right)** | **Swipe Up** and three more | Slide and lift. A slanted swipe counts for the nearest direction. |
| **8-Way Swipes (Adds Diagonals)** | **Swipe Up-Right** and three more | The same, slanted |
| **Radial Zones (Weapon-Wheel Style)** | **Radial Zone 8/0 (0°)** and so on: how many zones there are, which one it is and its angle | Slide away from where your finger landed. Zone 0 is up, and the numbers go clockwise. Slide around to change the zone. |
| **Tap / Double Tap / Triple Tap** | **Tap**, **Double Tap**, **Triple Tap**, **Two-Finger Tap** | Touch briefly without moving |
| **Long Press** | **Long Press** | Hold a finger still |
| **Two-Finger Swipes** | **Two-Finger Swipe Up** and three more | Slide two fingers side by side |
| **Pinch / Spread** | **Two-Finger Pinch**, **Two-Finger Spread**, **Two-Finger Pinch / Spread Axis** | Move two fingers together or apart |
| **Rotate** | **Two-Finger Rotate Clockwise**, **Two-Finger Rotate Counter-Clockwise**, **Two-Finger Rotate Axis** | Turn two fingers around each other |
| **Three-Finger Gestures**, **Four-Finger Gestures** | A swipe in four directions and a tap for each | With three or four fingers |
| **Five-Finger Tap** | **Five-Finger Tap** | Touch with the whole hand |
| **Shape Gestures (Circle, Square, Triangle, Z, Checkmark)** | **Circle (Clockwise)**, **Circle (Counter-Clockwise)**, **Square**, **Triangle**, **Z Shape**, **Checkmark** | Draw the shape in one stroke, at any size and place. Most strokes with a bend count as the shape that they resemble most, so an L can count as a square. |

The line says "Off until enabled" while **Enable Gestures on This Touchpad** is off or **Recognize** is on **Custom Only**.

A pad sees only so many fingers. A DualSense and a DualShock 4 see two, and each pad of a Steam Deck or a Steam Controller sees one. Gestures with three to five fingers need a touch area of the [Touch Controller](touch-controller.md) or a [touchpad that you plug in](#touchpads-that-you-plug-in).

How long a gesture lasts:

- A swipe, a tap or a shape counts when you lift the finger. It then presses once.
- A touch spot is held while your finger is there. **Long Press** and a radial zone are held until you lift it.
- A pinch and a rotation are pressed as soon as the fingers have moved far enough, and stay pressed until you lift them. Their two axes follow the fingers. They keep their last value after you lift them, until the next touch with two fingers.
- A double tap sends **Tap** at the first touch and then **Double Tap**. A triple tap sends all three.

The swipes and taps of one finger on **Touchpad 1** are also there as **(Left Half)** and **(Right Half)**. The half where the finger landed counts.

With **8-Way Swipes (Adds Diagonals)** on, swipe straight when you use two or more fingers. A slanted one then does nothing.

The limits stand under their switches:

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Swipe Distance (0..1)** | 0.01 to 1 | 0.15 | How far a swipe has to go, as a share of the pad |
| **Swipe Time Window** | 50 to 5000 ms | 500 ms | How long a swipe of one finger may take |
| **Zone Count** | 4, 6, 8, 12 | 8 | How many radial zones there are |
| **Center Deadzone (0..1)** | 0 to 0.90 | 0.30 | How far you slide before a zone is pressed |
| **Tap Time Window** | 30 to 1000 ms | 350 ms | How long a tap may take |
| **Multi-Tap Gap** | 50 to 2000 ms | 300 ms | The longest break between the taps of a double tap |
| **Tap Max Travel** | 0.01 to 0.30 | 0.04 | How far the finger may slip during a tap |
| **Long-Press Duration** | 100 to 5000 ms | 500 ms | How long you hold for a long press |
| **Long-Press Max Travel** | 0.01 to 0.30 | 0.05 | How far the finger may slip during a long press |
| **Two-Finger Angle** | 5 to 90° | 25° | How much the directions of the two fingers may differ in a swipe |
| **Pinch Threshold** | 0.05 to 1 | 0.25 | How much the distance of the fingers has to change. 0.25 is a quarter. |
| **Rotate Threshold** | 5 to 90° | 20° | How far the fingers have to turn |
| **Shape Match Threshold** | 0.1 to 10 | 3.00 | How far a gesture with two or more fingers may differ from your recording. A lower number is stricter. It hardly changes what a stroke with one finger matches. |

---

## Custom Gestures

![The window Record a Gesture with an S drawn on its surface, the line Drawing… with 1 / 3 samples, and S Shape in the field Name](../images/touchpad-recorder.webp)

1. Turn on **Enable Gestures on This Touchpad**, open **Custom Gestures** and click **+ Record New Gesture**.
2. Draw the gesture on the controller's touchpad. The window shows the stroke as you draw. Use one finger or more, but the same number each time. A tap is not enough.
3. Draw it again until the window says "All samples captured. Name the gesture and click Save."
4. Type a **Name** and click **Save**.

The gesture is now in the **Source** list under its name, and it needs none of the switches under **In-Box Gestures**. Its size and its place on the pad do not matter, but its angle does. **Remove** deletes it. If you save a second one with the same name, it replaces the first.

**Clear** starts over. Under **More**, **Samples to Capture** is 1, 3 or 5, with 3 as the default. "More samples give a surer match, and fewer are quicker to record."

Your gestures belong to the [profile](../guides/profiles.md) in use. They work on every touchpad that has gestures turned on and **Recognize** on **Custom Only** or **Both**.

---

## Two virtual controllers on one touchpad

If you assign a device to two virtual controllers, each of them has its own settings for the touchpad. Swipes can be on for one and off for the other, and a swipe then reaches only the first. That goes for everything on the card except your recorded gestures, which all controllers of the profile share.

---

## Touchpads that you plug in

A touchpad for a computer, one that Windows calls a precision touchpad, works on a USB port of the Pi. It moves nothing on your computer until you map it. On [Devices](devices.md) it has two rows:

- The row with the type **Touchpad** has up to five fingers and all gestures. It has no click and no pressure.
- The mouse with the same name has the movement of the pointer and the clicks. Map it like [any mouse](mappings.md#keyboard-and-mouse-rows).

**All Touchpads (Merged)** stands for every touchpad of this kind at once.

The mouse row does what Windows does with its default settings, and the Pi has no place to change them:

| Do this | What the mouse row gives |
|---|---|
| Slide one finger | Movement |
| Press the pad in | The left button. In the lower right corner or with two fingers it is the right button, with three fingers the middle one. |
| Tap | A left click. With two fingers it is a right click. |
| Tap, then touch again and slide | The left button stays pressed, so you drag |

Scrolling with two fingers does not come through.

---

## Drawing tablets

Plug the tablet into the Pi and assign the row with the type **Drawing Tablet**. The pen is one finger on a touchpad: where it touches is **Touchpad 1 Finger 1 X** and **Touchpad 1 Finger 1 Y**, and its contact is **Touchpad 1 Finger 1 Touch**. The list has the pressure, **Pen Barrel Button**, **Pen Secondary Barrel Button**, **Pen Eraser**, **Pen Inverted** and **Pen In Range** as far as the tablet reports them.

| To get | Map this |
|---|---|
| The mouse pointer | The pen's X and Y to **Mouse X** and **Mouse Y**, as [above](#mouse-output). The pointer moves with the pen. It does not jump to the place where the pen lands. |
| A stick | Turn on **Enable Stick / D-Pad Output** and map **Touchpad Stick X** and **Touchpad Stick Y**. The stick has its center where the pen lands. |
| Four buttons | **Touchpad 1 Finger 1 Touch (North Quadrant)** and the other three quadrants |
| A trigger that follows the pressure | **Touchpad 1 Finger 1 Pressure** to a trigger |
| The touchpad of a PlayStation controller | Nothing. PadForge fills the rows by itself. The pen does not click the touchpad, so map a pen button to **Touchpad Click** if the game needs it. |

PadForge reads tablets that describe their pen in the standard way for USB devices. One that works only with its maker's program is not listed as a **Drawing Tablet**.

---

## Reset buttons

The arrow at the end of a row brings back that row's default. **Reset All** at the head of the card is for **Mouse Output** with everything under its **More**. Each line has a **Reset All** of its own, except **Custom Gestures**. No reset deletes a recorded gesture.

---

## What has been tried

The outputs, the gestures, the recorder and the pulses have run on a Raspberry Pi with stand-ins, programs that send what a real controller, touchpad or tablet is documented to send. No finger has moved on a real touchpad for this yet, and nobody has felt the pulses.

## Credits

Shapes are matched after the $Q Super-Quick Recognizer and the method of GestureSign, and the curve of **Trackpad** comes from libinput. **About** has the names and the licenses.

## Related pages

- [Mappings](mappings.md): rows, sources and how several of them combine.
- [Overlays](overlays.md#touchpad-overlay): a touchpad on a touch screen at the Pi.
- [Web Controller](../guides/web-controller.md#touchpad): a phone as a touchpad.
- [Menus](../guides/menus.md): a ring or a grid that you steer with a touchpad.
- [Gyro](../guides/gyro.md): the other half of **Motion & Touch**.

*Last updated for PadForge Embedded 7.0.0.*
