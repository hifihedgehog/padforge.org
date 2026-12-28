# Controller Slots

*Add, change, copy, reorder and remove the virtual controllers that the Pi gives your computer.*

![The sidebar with three virtual controllers under Controllers: a PlayStation, a Nintendo and a Keyboard + Mouse one. Beside the first is an open row with the symbols of all types, and the one of PlayStation is lit](../images/controller-slots-types.webp)

A slot holds one [virtual controller](virtual-controllers.md): its type and preset, the devices that drive it, and all of its settings. PadForge has 16 slots. The USB cable carries fewer controllers at a time, and [Several controllers on one cable](../guides/several-controllers.md) says which ones go together.

Each virtual controller has an entry in the sidebar under **Controllers**, a card on [Home](home.md#controllers), and a page of its own.

---

## What a slot owns

Some settings belong to the virtual controller as a whole. The others belong to one device on it.

| Settings of | What they are |
|---|---|
| The virtual controller | Its type and preset, the [mappings](mappings.md) with their [shift layers](../guides/shift-layers.md), the [macros](../guides/macros.md) and [menus](../guides/menus.md), **SOCD**, **Keep Controller Awake** and [Bass Shakers](bass-shakers.md) |
| Each device on it | The deadzones of [sticks](stick-deadzones.md) and [triggers](trigger-deadzones.md), [rumble](force-feedback.md), [trigger effects](adaptive-triggers.md), [gyro](../guides/gyro.md), [touchpad](touchpad.md), [lights](lighting.md) and [sound](controller-audio.md) |

Two controllers that drive the same virtual controller therefore each keep their own deadzones. One controller that drives two virtual ones can have a deadzone on the first and none on the second.

---

## Add a controller

![Add a Controller with a DualSense picked under Driven By. Under Common are the tiles Xbox, PlayStation and Nintendo, and under More Outputs the tiles Keyboard + Mouse, Extended, MIDI and VR. VR is gray](../images/controller-slots-add.webp)

1. Click **Add Controller** in the sidebar, below the last controller. The window **Add a Controller** opens.
2. Under **Driven By**, pick the device that will drive the new controller. The list has every connected game controller that nothing uses yet. **Choose Later** adds the controller without a device.
3. Click a type. PadForge adds the controller at once and opens its page.

The X and the Esc key close the window with nothing added. **Driven By** is missing when there is no such device.

A gamepad is mapped already when the page opens, on every type but **Keyboard + Mouse**. There you choose yourself what presses which key. [Auto-mapping](mappings.md#auto-mapping) says which control lands where.

The window also opens from these places:

- the tile **Add Controller** after the last card on Home
- **Use It** in Home's [offer](home.md#the-offer) for a new device, and on a device's row on [Devices](devices.md)
- **New Controller** beside **Used By** in a device's panel on [Devices](devices.md)

If you open it for one device, **Driven By** has that device and **Choose Later**.

### Tiles that cannot be used

**VR** is always gray, and its tile says **Needs SteamVR.** That program would have to run on the Pi beside PadForge. PadForge's page [VR Controllers](https://padforge.org/docs/features/vr-controllers/) is about the Windows program, which can use it.

With 16 controllers all tiles are gray, and the window says *PadForge has 16 controllers, the most it can run. Delete one to add another.*

---

## Pick a type

The type decides what your computer gets. It does not have to match the controller in your hands: a DualSense can drive an Xbox controller, and an Xbox controller a PlayStation one.

Within a type, **Preset** at the top of the controller's page picks the exact model. [Virtual Controllers](virtual-controllers.md) describes every type and preset, and what comes back from a game. This table is the short way to a type:

### Quick type reference

| You want | Type |
|---|---|
| To play a PC game, and you are not sure | **Xbox** |
| Two or more players | **PlayStation** or **Nintendo**, the same one for everybody |
| Motion, a touchpad or trigger effects | **PlayStation** |
| A game or an emulator that reads a Switch Pro Controller | **Nintendo** |
| Motion from [a stick or buttons](mappings.md#motion-pitch-yaw-and-roll) | **PlayStation** or **Nintendo** |
| A wheel, a flight stick, pedals or a button box | **Extended** |
| A game that takes only a keyboard and a mouse, or the desktop | **Keyboard + Mouse** |
| Macros that type or move the pointer | Any type but **Xbox** |
| Music software | **MIDI** |

### Xbox

Most PC games read this type. It has the USB cable to itself, so no second controller, keyboard or mouse fits beside it. The new controller is a wired Xbox Series controller for your computer. More: [Xbox](virtual-controllers.md#xbox).

### PlayStation

A new one is a DualSense on its cable, with the preset DualSense (PS5): Full. It has motion, a touchpad, trigger effects and a sound card. The sound takes room on the cable, so at most three of them fit. The preset DualSense (PS5) is the same controller without sound, and it goes together with more. More: [PlayStation](virtual-controllers.md#playstation).

### Nintendo

A new one is a Switch Pro Controller on its cable, with motion and rumble. **ZL** and **ZR** are buttons on it, so a game reads them as pressed or not pressed and nothing in between.

It stays silent until a program speaks to it, as the real one does. The window **Game Controllers** of Windows does not, so nothing moves there. More: [Nintendo](virtual-controllers.md#nintendo).

### Extended

You set how many sticks, triggers, hats and buttons it has, up to 128 buttons. A hat is what a D-pad is called on a flight stick. A new one has the preset **Custom** with two sticks, two triggers, one hat, 16 buttons and force feedback. The list has 102 more presets, among them wheels, flight sticks, pedals and retro pads. More: [Extended](virtual-controllers.md#extended).

#### Valve personas

Five of these presets are the controllers of Valve: Steam Deck Controller, Steam Deck Controller (Composite), and three models of the Steam Controller. Their rows under **Mappings** have the names that the real controls have, and the picture shows the real controller. Steam Deck Controller (Composite) has the cable to itself, like an Xbox controller. More: [Steam and SInput presets](virtual-controllers.md#steam-and-sinput-presets).

### Keyboard + Mouse

Your computer gets a USB keyboard and a USB mouse, which are two of the seven places on the cable. They join as soon as you have mapped the first key or the pointer. More: [Keyboard + Mouse](virtual-controllers.md#keyboard-mouse).

### MIDI

Sticks and triggers send control changes, and buttons send notes. Music software finds an input with the name PadForge MIDI 1. More: [MIDI](virtual-controllers.md#midi).

---

## Controllers in the sidebar and on Home

An entry in the sidebar has these parts, from left to right:

| Part | What it shows or does |
|---|---|
| Flame | The state of the controller. Point at it to read the state. Click it to turn the controller on or off. |
| Number | The controller's place among all of them |
| Symbol of the type | Click it to [change the type](#changing-a-controllers-type). |
| `#2` | The controller's place among those of its type |
| Name of the preset | **Keyboard + Mouse** has the choice from **Input Surfaces** here, and **MIDI** the name of the type. |
| X | Deletes the controller at once. It shows while the mouse is on the entry, and always on a touch screen. |

A click on the rest of the entry opens the controller's page.

The states are those of [Home's cards](home.md#controller-state). A controller without a device is **Cold** on its card and reads **No device** in the sidebar.

[A card on Home](home.md#detailed-card) has the same flame, symbol and X, and it adds a picture and the devices.

### Changing a controller's type

1. Click the symbol of the type, in the sidebar or on the card. A row with all the types opens, and the current one is lit.
2. Click another type. Esc or a click beside the row closes it with nothing changed.

Your computer loses the old controller and finds the new one, and the others on the cable drop out with it for about a second. This also happens:

- The devices stay on the controller, and PadForge maps them for the new type. Between **Xbox** and **PlayStation** the rows are the same, so what you mapped there yourself stays.
- **Preset** goes to the default of the new type.
- The deadzones of the sticks and triggers go back to the defaults. Everything else you set for its devices stays, such as rumble, wheel, gyro, touchpad, lights and sound.
- The controller moves to the end of the new type's group.

PadForge does not remember the old preset or the old deadzones. If you may want them back, save a [profile](../guides/profiles.md) first.

---

## Slot limits

| Where | How many |
|---|---|
| In PadForge | 16 controllers, of any types |
| On the USB cable | Up to seven at a time. Some presets need more room, and an Xbox controller has the cable to itself. |
| In the [Motion Server](motion-server.md) | The motion of four controllers, the first four that you added |

A controller that has no room on the cable reads **Virtual controller failed**. A yellow line at the top of its page says so and names a preset that would make room, if there is one. The controller joins by itself as soon as it fits. [Several controllers on one cable](../guides/several-controllers.md) has the sets that go together.

A controller that is turned off takes no room. You can keep more of them than the cable carries and turn on the ones that you play with.

---

## Enable, disable, delete

### Enable and disable

Three switches do the same: the flame in the sidebar, the flame with the state on Home's card, and the one at the top of the controller's page.

When you turn a controller off, it leaves your computer at once and keeps all of its settings. Its [macros](../guides/macros.md) and the keys of its [menus](../guides/menus.md) rest too, but for a macro with a **Profile Shortcut** step, which can turn it on again. If a controller reads **Virtual controller failed** and its page gives no reason, turn it off and on. PadForge then tries again.

A controller also leaves when the last of its devices has been away for 60 seconds, and it comes back with the device. [Controller state](home.md#controller-state) says how to change that time.

### Delete

Click the X on the controller's entry or card, or **Delete virtual controller** in **More**, the three dots at the top of its page. PadForge does not ask first, and there is no way back.

- All settings of the controller are gone, with its mappings, macros and menus.
- Its devices stay in PadForge and on every other controller that they drive.
- The controllers after it move up by one number. A page that shows one of them stays with it.

Turn the controller off if you may need it again.

---

## Reorder controllers

### How to reorder

1. Take hold of a controller's entry in the sidebar, or of its card on Home, and drag it.
2. Let go on the middle of another controller of the same type, and the two change places. Let go near the edge of one, where the line shows, and the controller goes in there.

Esc ends the drag, and everything stays as it was. With a finger, start sideways, because a finger that moves up or down scrolls the list.

### Why order matters

Your computer gets the controllers of one type in the order of the list. Some games hand out player 1, player 2 and so on in that order. Others go by who presses a button first.

The order also counts when controllers of one type do not all fit on the cable. When the Pi starts, those further up in the list go first. A controller that is on the cable stays there.

The first controller on the cable gives its name and its USB numbers to all the others. [Why every player needs the same preset](../guides/several-controllers.md#why-every-player-needs-the-same-preset) says when that matters.

### What happens on reorder

| The two controllers | What your computer notices |
|---|---|
| Have the same preset | Nothing. They stay on the cable, and only their devices and settings change places. Two **Extended** ones with different settings on their cards are created anew. |
| Have different presets | They are created anew at their new places, so all controllers on the cable drop out for about a second. |
| One is turned off, or its devices are away | Nothing. |
| Are **Keyboard + Mouse** or **MIDI** controllers | Nothing. Only their numbers change. |

### Automatic type grouping

The list is sorted by type: Xbox, PlayStation, Nintendo, Extended, Keyboard + Mouse, MIDI. A new controller goes to the end of its group, and the numbers of all controllers after it go up by one. You can move a controller only within its group.

---

## Open a controller

Click its entry in the sidebar or its card on Home.

![The top of a PlayStation controller's page: PlayStation #1, the list Preset, the flame with the word Forging and three dots. Under it Driven by has a DualSense with its battery level, then Add Device. The six buttons of the sections are below](../images/controller-slots-header.webp)

The first line at the top is about the virtual controller:

| Part | What it does |
|---|---|
| Name and number | The type and the place within it. To change the type, use the sidebar or Home. |
| **Preset** | The exact model. The arrow beside it goes back to the default of the type. **Keyboard + Mouse** has **Input Surfaces** in its place, and **MIDI** has neither. |
| **Layout** | Shows with a wired Xbox 360 preset. [The Layout list](virtual-controllers.md#the-layout-of-a-wired-xbox-360-controller) explains its two choices. |
| Flame with the state | Turns the controller on or off |
| Three dots, **More** | **Copy**, **Paste**, **Copy From…**, **Clear All** and **Delete virtual controller** |

The second line, **Driven by**, has a chip for each device on the controller, with its name and its battery level. A light on the chip shows that the device sends input. Click a chip to get this device's settings in the sections below. The X on a chip takes the device off this controller, after a question. **Add Device** opens [Devices](devices.md).

Below that are the buttons of the sections:

| Section | What it holds |
|---|---|
| **Mappings** | [The picture](visualization.md) of the controller or the list of its [mappings](mappings.md), **SOCD**, **Keep Controller Awake**, and the card of an Extended or a MIDI controller. The button is called **Keys & Mouse** on a Keyboard + Mouse controller and **Notes & Controls** on a MIDI one. |
| **Sticks & Triggers** | [Stick Deadzones](stick-deadzones.md), [Trigger Deadzones](trigger-deadzones.md), and [Mouse Gestures](#mouse-gestures) |
| **Rumble & Haptics** | [Force Feedback](force-feedback.md), [Impulse Triggers](impulse-triggers.md), [Adaptive Triggers](adaptive-triggers.md), [Wheel](wheel.md), [Wheel Centering](wheel-centering.md) and [Bass Shakers](bass-shakers.md) |
| **Motion & Touch** | [Gyro](../guides/gyro.md), [Touchpad](touchpad.md), and the pointer of a [Wii Remote](../devices/wii-controllers.md) |
| **Lights & Sound** | [Lighting](lighting.md) and [Controller Audio](controller-audio.md) |
| **Macros & Menus** | [Macros](../guides/macros.md) and [Menus](../guides/menus.md) |

### Cards that come and go

**Mappings** and **Macros & Menus** are always there. Every other section shows only while it has a card for this controller. Most cards go by the device that you picked under **Driven by**, so pick another one if a card is missing.

| Card | Shows for |
|---|---|
| Stick deadzones | Every type but **MIDI** |
| Trigger deadzones | **Xbox**, **PlayStation**, and **Extended** with triggers. A **Nintendo** controller has ZL and ZR as buttons. |
| **Mouse Gestures** | A mouse |
| **Force Feedback** | A gamepad, joystick, wheel, flight stick or Novint Falcon, and a mouse that can play rumble |
| **Impulse Triggers** | A controller with motors in its triggers, and a Flydigi Apex |
| **Adaptive Triggers** | A DualSense, a DualSense Edge, a Flydigi Apex or a Steam Controller of 2026 |
| **Wheel** | A wheel by Logitech, Fanatec or Thrustmaster that PadForge knows. Another wheel with force feedback has **Centering** alone. |
| **Bass Shakers** | **Xbox**, **PlayStation** and **Nintendo**, and **Extended** with force feedback or rumble |
| **Gyro** | A device with a gyro or an accelerometer |
| **Touchpad** | A device with a touchpad |
| **IR Pointer** | A Wii Remote |
| **Lighting** | A device with lights that PadForge can set |
| Sound | A controller with a speaker, or with motors that can play tones |

---

## Copy, Paste and Copy From

All three are in **More**, the three dots at the top of a controller's page.

- **Copy** takes everything of the controller: mappings, layers, menus, macros, and the settings of its devices.
- **Paste** replaces all of that on another controller. The type, the preset and the devices of that controller stay.
- **Copy From…** copies from another of your controllers in one step and leaves the macros alone.

**Xbox** and **PlayStation** have the same rows, so everything goes along between them. Between types with different rows PadForge translates the mappings by place, and A of an Xbox controller lands on B of a Nintendo one. Shift layers and menus then stay behind. [Copy, Paste, Copy From](mappings.md#copy-paste-copy-from) has the rules, and what happens to a device that the other controller does not have.

---

## SOCD and Keep Controller Awake

Both cards stand under the picture in **Mappings**, and both are off at first.

**SOCD** decides what a game sees when you hold left and right at once: the last one pressed, the first one, or neither. Every type but **MIDI** has it. [SOCD cleaning](mappings.md#socd-cleaning) explains the modes and the pairs.

**Keep Controller Awake** holds a stick slightly to one side. It is for games that change their button prompts, or stop the rumble, as soon as a mouse or a keyboard moves. **Xbox** and **PlayStation** controllers have it. [Keep Controller Awake](mappings.md#keep-controller-awake) has the settings.

---

## Mouse Gestures

While a mouse is picked under **Driven by**, **Sticks & Triggers** has the card **Mouse Gestures**. Hold a button of the mouse, flick the mouse and let go of the button, and PadForge presses what you mapped to that direction. **Left**, **Right**, **Up** and **Down** are four gestures. The fifth is **Click**, for a press without a flick.

1. Turn on **Enable Mouse Gestures**.
2. Under **Gesture Buttons**, check the button that you want to hold. It still does what it is mapped to, so take one without another job, such as a side button.
3. Open a row in **Mappings** and pick the gesture under **Source**, such as *Mouse Gesture: X1 + Left*. **Record** does not take mouse gestures.

A [macro](../guides/macros.md#gesture-triggers) can start with a gesture too.

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Gesture Buttons** | The five buttons of a mouse and **Custom** | X1, a side button | Each checked button has five gestures of its own. |
| **Custom Activation Input** | Any input of a device on this controller | None | What you hold for **Custom**, such as a key or a pedal. A pedal counts from half of its travel. |
| **Flick Distance (counts)** | 10 to 5000 | 150 | How far the mouse has to go before you let go. A shorter way is a **Click**. At 1600 DPI, 150 counts are 2.4 mm. |
| **Cooldown** | 0 to 5000 ms | 100 ms | How long PadForge holds what the gesture presses |

The mouse still moves the pointer during a flick if you mapped its movement.

---

## One device on several controllers

A device can drive several virtual controllers at once, and several devices can drive one.

### Use cases

- One gamepad drives a **PlayStation** controller for the game and a **MIDI** controller for music software.
- One gamepad drives two **PlayStation** controllers, and two characters move alike.
- A gamepad and a keyboard at the Pi drive the same virtual controller. A button counts as pressed while it is held on either of them.

### How to assign

1. Open [Devices](devices.md) and select the device. **Add Device** on a controller's page opens **Devices** too.
2. Beside **Used By** there is a chip for each virtual controller, such as `PlayStation #1`. Click one to assign the device to it. A click on a lit chip takes the device off again. PadForge asks first, because its mappings on this controller are gone then.

With a mouse you can also drag the device's row onto a controller's entry in the sidebar, or the entry onto the row. A device that you assign to one more controller keeps the ones it drove before.

While a controller's page is open, PadForge offers a device that connects: *DualSense Wireless Controller just connected. Assign it to this virtual controller?* Press **Assign** or **Not Now**. After **Not Now** this controller does not ask for the device again until PadForge restarts.

Two switches decide which devices it offers. Both are on at first, in [Settings](settings.md#assignment-prompts) under **Input**, on the card **Assignment Prompts**:

- **Offer New Devices to the Open Virtual Controller** is for devices that PadForge has never seen before.
- **Offer Any Connecting Device When the Open Virtual Controller Has No Devices** is for known devices too, while the controller has none. A device that was connected before you opened the page counts as well.

A keyboard, a mouse or a touchpad is never offered. Assign it on **Devices**.

---

## What has been tried

On a Raspberry Pi 400, controllers were added, reordered, turned into other types, copied and deleted, and each had its own settings back after a restart. Most of these runs had a program in the place of the real controller, and the mouse gestures had one in the place of the mouse. A laptop with Windows 11 took two PlayStation controllers from one cable, and in another run two Nintendo ones. The rumble for each reached that one alone. How Windows and its games number the controllers after a reorder has not been looked at.

---

## Related pages

- [Several controllers on one cable](../guides/several-controllers.md): what fits together, and which preset makes room.
- [Virtual Controllers](virtual-controllers.md): every type and preset in full.
- [Devices](devices.md): what is connected to the Pi, and what each device drives.
- [Button and Axis Mappings](mappings.md): what each button, stick and trigger does.
- [Profiles](../guides/profiles.md): a whole set of controllers for each game.

---

*Last updated for PadForge Embedded 7.1.0.*
