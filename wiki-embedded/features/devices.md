# Devices

*Every controller, keyboard, mouse and other device that the Pi reads, what each one sends right now, and which virtual controllers use it.*

![The Devices page. The list at the left has the connected devices in parts by kind, and a DualSense is picked. The panel at the right shows its picture, a lit chip beside Used By, and the card Test Inputs with one stick pushed and one button pressed](../images/devices-page.webp)

Plug a controller into one of the Pi's USB-A ports, or [pair it over Bluetooth](../guides/bluetooth.md). A few seconds later it stands in the list on **Devices**, which you open in the sidebar of [the page](the-page.md).

Your computer gets nothing from it yet. That starts when a [virtual controller](controller-slots.md) uses the device. You decide that here, under **Used By**.

---

## Page layout

| Part | What it has |
|---|---|
| The head | How many devices are connected, **Pair a Controller**, and a button that draws the list again |
| The filters | **Search devices**, and buttons for the kind of device and for **Connected** or **Not Connected** |
| The list | The connected devices, in parts by kind. At its end are the folds **Not Connected** and **Hidden**. |
| The panel | The picked device: its picture, its link and battery, **Used By**, and the cards **Test Inputs**, [SDL Mapping](controller-database.md#the-sdl-mapping-card), **Settings** and **Details** |

A card that has nothing for the device is left out. In a narrow window and on a phone the panel stands under the list, and a click on a device takes you down to it.

---

## The device table

### Search and segments

**Search devices** finds a device by its name, by its product's name, by its type, and by its vendor and product number, such as `054C:0CE6`.

The buttons beside it pick a kind:

| Button | What the list shows |
|---|---|
| **Gamepad** | Controllers with sticks, triggers and buttons, and guitars, drums and dance mats |
| **Joystick** | Joysticks, flight sticks and arcade sticks |
| **Wheel** | Steering wheels |
| **Keyboard** | Keyboards, and [analog keyboards](analog-keyboards.md) |
| **Mouse** | Mice |
| **Other** | Everything else: touchpads, drawing tablets, MIDI devices, NFC readers, media keys, microphones, lit devices without keys, and the rows that PadForge feeds itself |

Three more buttons pick **All**, **Connected** or **Not Connected**. PadForge remembers every device that it has seen, with all you set for it, until you remove it.

### Rows

| Part of a row | What it tells you |
|---|---|
| The tile at the start | The kind of device. The tile lights up while the device sends something, so press a button on a controller to find its row. |
| Name and type | The name that the device reports, and its type under it |
| Link | **Bluetooth** or **USB**, where PadForge can tell |
| Battery | The charge in percent, for a device that reports it. The word **Low** stands beside it from 15% down. **Battery Alerts** in [Settings](settings.md) has that level. |
| Used By | A mark for each virtual controller that uses the device, such as `Xbox #1`. A connected game controller that nothing uses has the button **Use It** there. |
| The X at the end | [Removes the device](#removing-a-device). It shows while the pointer is on the row, and always on a touch screen. |

**All Keyboards (Merged)**, **All Mice (Merged)** and their like are always in the list, even with nothing plugged in. Each stands for every device of its kind at once. Use one of them when a mapping has to work with whichever keyboard is at hand. They do not count as connected devices.

Click a row to pick it. Hold Ctrl and click to add a row or take it out, or Shift to pick a run of rows. On a Mac, Command does what Ctrl does. Esc deselects all of them.

### Removing a device

Click the X on the row, or **Remove Device** under **Details**. PadForge asks once more. Then it forgets the device, its mappings and its settings, and the virtual controllers lose it. The virtual controllers themselves stay.

- If the device is still connected, it comes back within seconds as a new one without settings.
- A Bluetooth controller stays paired with the Pi. To end that too, [remove the pairing](../guides/bluetooth.md#remove-a-pairing).

### Hiding devices from the list

**Hide from List**, at the top of the panel, moves a device to the fold **Hidden** at the end of the list. It goes on working for its virtual controllers and macros. To bring it back, open the fold, pick the device and click **Show in List**.

Hide what you never map, such as the media keys of a keyboard. The [overlay for unmapped devices](connection-overlays.md) leaves a hidden device out as well.

### Several devices

![Three devices are picked in the list. The panel shows their tiles, three devices selected, the chips beside Used By, and the buttons Hide from List, Copy Details and Remove Devices](../images/devices-several.webp)

With more than one row picked, the panel has one card for all of them.

- A chip beside **Used By** is filled when all of the devices are on that virtual controller, and has an orange edge when some are. A click puts all of them on it. A click on a filled chip takes all of them off, after a question.
- **Hide from List** and **Show in List** move all of them.
- **Copy Details** copies the details of each, one after the other.
- **Remove Devices** asks once and removes all of them.

**Used By** is missing there while you have no virtual controller. **New Controller** makes one for a single device only.

---

## The device panel

### Head

The panel begins with a picture of the device, gray while it is not connected, and its name and type. For some devices a line says more, for example which controller is in a port of a [Bliss-Box](bliss-box.md) or whether [Twitch Chat](twitch-chat.md) is being read.

**Test Rumble** makes the controller rumble, so that you can tell which of two you have in your hand. A device without rumble has no such button. Some wheels, and Fanatec's pedals, have it only while a virtual controller uses them.

### Used By

Each virtual controller has a chip here with its type and number, such as `PlayStation #1`. Click a chip to put the device on that virtual controller, and click a lit chip to take the device off. PadForge then asks first, and **Unassign** goes on. A lit chip means that the device is on. More than one can be lit. See [Assigning devices to controllers](#assigning-devices-to-controllers).

### Test Inputs

**Test Inputs** shows what the device sends at this moment, before any mapping. A gamepad shows its two sticks, its triggers in percent and the names of the buttons that you hold. The names are those of an Xbox controller, so Cross on a PlayStation controller shows as **A**. **More** opens every axis, button and sensor under it. Any other device shows all of that right away. [Raw input](#raw-input) explains the numbers.

This is the first place to look when something does not work. If a button does nothing here, the fault is in the controller, its cable or its layout. If it does something here and nothing in the game, look at [Mappings](mappings.md).

### Settings

The card shows only for a device that has something to set.

| Setting | Which device has it | More |
|---|---|---|
| **Mouse DPI** | A mouse. Type the DPI that the mouse has, from 0 to 50,000. [Mouse Steering](mouse-steering.md) then shows its travel in centimeters. 0 means not set. | |
| **Idle Disconnect** | A controller on Bluetooth | [Power](#idle-disconnect) |
| **Disconnect Bluetooth When Plugged In over USB** | A controller that has Bluetooth | [Power](#quick-charge) |
| **Read Arrows One by One** | A PlayStation pad in a Bliss-Box | [Bliss-Box Adapters](bliss-box.md#dance-mats-and-the-arrows) |
| **Gun Calibration** | A GunCon 2, or a Wii Remote with its infrared camera | [Light gun](#light-gun) |

Some devices have buttons under these rows:

| Button | More |
|---|---|
| **Read as iCade Controller**, **Read as Keyboard** | [Pads in iCade mode](#pads-in-icade-mode) |
| **Read as Tekken Sticks**, **Read as Taiko Drums** | [Namco USIO layout](#namco-usio-layout) |
| **Register / Manage NFC Tags** | [NFC Tags](nfc-tags.md) |
| **Manage Voice Macros** | [Voice Macros](voice-macros.md) |
| **Manage Chat Commands** | [Twitch Chat](twitch-chat.md) |
| **Map Key Lights** | [Lighting](lighting.md#map-key-lights) |
| **Player Number…**, **Dreamcast Screen…**, **Back Up Controller Pak…**, **Restore Controller Pak…** | [Bliss-Box Adapters](bliss-box.md) |
| **Monochrome Screen…**, **Color Screen…** | [Keyboard Screens](keyboard-screens.md) |
| **Controller Screen…** | [Flydigi Apex Controllers](flydigi-apex.md) |
| **Calibrate Reach** | [Novint Falcon](novint-falcon.md) |

**Reset All** puts the rows of the card back to their defaults.

PadForge on Windows also has switches here that hide a device from games. The Pi needs none. Your computer sees only the virtual controllers, never what is plugged into the Pi.

### Details

![The fold Details, open. It has the lines from Product to SDL GUID, the switch Force Raw Joystick Mode, and the buttons Copy Details and Remove Device](../images/devices-details.webp)

**Details** is folded at first. A line that the device has nothing for is left out.

| Line | What it says |
|---|---|
| **Product** | The name of the model |
| **Type** | The kind of device |
| **Capabilities** | How many axes, buttons and D-pads it has, and whether it has rumble, a gyroscope, an accelerometer, a touchpad or a tag reader |
| **VID:PID** | The number of the maker and the number of the product, such as `054C:0CE6` for a DualSense |
| **Link** | **Bluetooth** or **USB** |
| **Battery** | The charge, and whether it is charging |
| **Path** | Where Linux lists the device, such as `/dev/hidraw2`. The number can change each time you plug the device in. A keyboard and a mouse have a longer path that stays. |
| **Serial Number** | The number of this one device. For most Bluetooth controllers it is their Bluetooth address. |
| **Firmware**, **Revision** | See [Firmware and revision](#firmware-and-revision) |
| **App GUID** | The ID under which PadForge keeps all you set for this device. See [Reconnection and GUID persistence](#reconnection-and-guid-persistence). |
| **SDL GUID** | The ID under which SDL looks for a [mapping](controller-database.md) |

Under the lines is the switch **Force Raw Joystick Mode (Bypass Gamepad Remapping)** for a gamepad. [Its own part](#force-raw-joystick-mode) is further down.

**Copy Details** copies the lines as text, for a bug report for example. The text has the serial number in it.

### Firmware and revision

**Firmware** is the version of the software in the controller. Each maker counts in its own way:

| Controller | What the line looks like |
|---|---|
| DualSense and other Sony controllers | `2.24` |
| Xbox and Nintendo controllers | `5.5` and `3.72` |
| Xbox controllers over Bluetooth | `5.23.6.0` |
| All others | The bare number, such as `0x0123` |

**Revision** is the version of the device itself, such as `0x0100`. Both lines show only while the device is connected, and only when it reports them. Some controllers report their firmware a few seconds after they connect.

### Submit Device Mapping button

**Submit Device Mapping** shows for a joystick, a wheel and any other controller that PadForge does not take for a gamepad. It opens a form on GitHub with the numbers of your device filled in. [Send a layout to others](controller-database.md#send-a-layout-to-others) shows how to use it.

### Pads in iCade mode

Some small Bluetooth pads have an iCade mode. They pair as a keyboard then, and type one letter when a button goes down and another when it comes up. PadForge can read such a pad as a controller:

1. Pick the pad's keyboard in the list.
2. Click **Read as iCade Controller** on the card **Settings**.

The keyboard goes to **Not Connected**, and an iCade Controller comes in its place. The directions become the D-pad. The iCade buttons A, B, C and D become Back, the left shoulder button, Start and the right shoulder button, and E to H become the four face buttons. **Read as Keyboard** turns it back. Both apply to every pad of that model.

The ION iCade cabinet needs none of this. PadForge knows it. The Pi reads up to eight iCade devices at a time.

### Namco USIO layout

The arcade cabinets of Taiko no Tatsujin and Tekken use the same USB board with a different wiring. PadForge reads the board as two Taiko drums at first. For a Tekken cabinet, pick one of the drums and click **Read as Tekken Sticks**. The drums go to **Not Connected**, and four arcade sticks come in their place. **Read as Taiko Drums** goes back.

---

## Assigning devices to controllers

There are three ways to give a device to a virtual controller.

### Used By chips

Pick the device and click the chip of the virtual controller beside **Used By**.

### Drag and drop

Drag the row onto a controller in the sidebar. With several rows picked, all of them go along. A finger cannot drag a row, so on a phone or a tablet use the chips.

### Use It and New Controller

**Use It** on a row and **New Controller** in the panel open the choice of controller types. Pick one, and PadForge creates a virtual controller of that type with this device on it. Both are missing once you have 16 virtual controllers.

### What happens on assignment

A gamepad works at once, because PadForge knows its layout and fills in the mappings. A joystick, a wheel, a keyboard or a mouse starts without mappings, and you make them yourself. [Auto-mapping](mappings.md#auto-mapping) has the few exceptions.

When you take a device off a virtual controller, PadForge asks first, because its mappings there are gone then. Put it back, and it starts over.

For a controller that is new to PadForge, [Home](home.md#the-offer) asks what games should see, so you can do the first assignment there.

---

## Multi-controller assignment

One device can be on several virtual controllers at the same time. Light more than one chip beside **Used By**. Each virtual controller has its own mappings, dead zones and macros for the device.

That is useful when the left half of a controller plays for one person and the right half for another, or when one button box has buttons for two virtual controllers. If you want the same input only once in a game, put the device on one of them only.

Several devices can also drive one virtual controller, for example a wheel and a set of pedals.

---

## Raw input

The full readout in **Test Inputs** has these parts. A device shows the ones it has.

### Axes

Each axis has a name, a bar and a number from 0 to 65535. **Axis 0** is the first one. A [mapping](mappings.md) shows the same numbers for a device without a layout.

- A stick at rest is near 32767, the middle.
- A trigger at rest is at 0 on a gamepad. On a joystick or a pedal it can rest at either end.
- A stick that does not rest near the middle drifts. [Stop a stick that drifts](stick-deadzones.md#stop-a-stick-that-drifts) helps.

A gamepad has its left stick on 0 and 1, the left trigger on 2, the right stick on 3 and 4, and the right trigger on 5. A gamepad without one of them skips the number.

### Buttons

Each button is a circle with a number, and it lights up while you press it. Press a button to learn its number. On a gamepad the numbers are always the same:

| Number | Button on an Xbox controller |
|---|---|
| 0, 1, 2, 3 | A, B, X, Y |
| 4, 5 | The left and the right shoulder button |
| 6, 7 | View and Menu |
| 8, 9 | A press on the left and on the right stick |
| 10 | The Xbox button |
| 11 | Share |
| 12 to 15 | The back paddles: upper right, upper left, lower right, lower left |
| 16 | A press on the touchpad, on controllers that have one |
| 17 and up | Further buttons of the model |

A button that the controller does not have leaves a gap in the numbers.

### Keyboards

A keyboard shows a picture of its keys. The ones that you hold light up. An [analog keyboard](analog-keyboards.md) shows how far down each key is.

### Mice

A mouse shows a picture that follows its buttons, its wheel and the direction in which it moves.

### POV / D-pad

**D-Pad / POV** shows a small compass for each D-pad or hat, with a line in the direction that you press.

### Gyroscope

**Gyroscope** shows how fast the controller turns. The three numbers are near 0 while it lies still. If they are not, a cursor steered by gyro creeps, and [Motion aiming](../guides/gyro.md) has the calibration.

### Accelerometer

**Accelerometer** shows the pull of gravity and every shake, in meters per second squared. While the controller lies still, the axis that points up or down reads about 9.8, and the others are near 0.

A second pair of readouts, **Aux Gyroscope** and **Aux Accelerometer**, shows for the left Joy-Con of a pair. A Nunchuk has the second one.

---

## Touchpads

The touchpad of a controller is a part of the controller. **Test Inputs** draws it with a dot for each finger. For a controller with two touchpads it draws both.

A touchpad that you plug into the Pi by itself, and a drawing tablet, get rows of their own under **Other**.

[Touchpad](touchpad.md) shows what you can map to a touchpad.

---

## Keyboards, mice and media keys

Plug a keyboard or a mouse into the Pi, or pair it over Bluetooth, and you can map every key, every button and the movement of the mouse.

- What you type does not reach your computer by itself. That also goes for the keys of a Raspberry Pi 400, 500 or 500+. To type on your computer with them, map them to a [Keyboard + Mouse](virtual-controllers.md) controller.
- At the Pi the keys work [the pages on its display](the-display.md#with-a-keyboard) and nothing else.
- Media keys, such as Play/Pause and Volume Up, are a row of their own with the type **Consumer Control**. **Test Inputs** shows them by name.
- A keyboard with several functions can have more than one row. Press a key and see which one lights up.

---

## Other kinds of devices

| Row | What it is | More |
|---|---|---|
| **Analog Keyboard** | A keyboard that knows how far down each key is. It stands beside the row of the normal keyboard. | [Analog Keyboards](analog-keyboards.md) |
| **MIDI Controller** | A MIDI keyboard or a pad with knobs. **Test Inputs** draws its keys and its controls. | [MIDI Input](midi-input.md) |
| **NFC Reader** | A tag reader on USB. Each tag that you register is a button. | [NFC Tags](nfc-tags.md) |
| **Microphone** | A microphone on the Pi. Each phrase that you register is a button. | [Voice Macros](voice-macros.md) |
| **Lighting** | A headset, a mousepad, a light strip or another lit device without keys or buttons. It has no **Test Inputs**. | [Devices without keys or buttons](peripherals.md#devices-without-keys-or-buttons) |
| **Keyboard Screen** | The screen of a gaming keyboard and the keys beside it | [Keyboard Screens](keyboard-screens.md) |
| **Novint Falcon** | A 3D controller with a grip on three arms | [Novint Falcon](novint-falcon.md) |
| **Web Menus** | A phone that shows your menus | [Web Controller](../guides/web-controller.md#web-menus) |
| **Head Tracker** | Your head's position, sent by a tracking program | [Head Tracking](head-tracking.md) |
| **Headset Tracker** | The motion sensor of a Sony headset | [Headset Head Tracking](headset-motion.md) |
| **Game Telemetry** | Speed, engine revs and gear from a driving game | [Game Telemetry](game-telemetry.md) |
| **Twitch Chat** | Words that viewers type in your channel | [Twitch Chat](twitch-chat.md) |
| **Touch Controller** | The controller that PadForge draws on a touch screen at the Pi | [Touch Controller](touch-controller.md) |

A phone that you use as a controller, the **Test Controller**, and the devices that another PadForge shares with the Pi are in the list too. See [Web Controller](../guides/web-controller.md), [Test Controller and Replay](plugins.md) and [Remote Link](../guides/remote-link.md).

---

## Pairing a controller

**Pair a Controller** opens a window. Pick the kind of controller under **Controller Family**. For everything that comes over Bluetooth, follow [Pair over Bluetooth](../guides/bluetooth.md). The two other kinds are here.

### Serial controllers

Old joysticks and other devices with a serial plug need a USB serial adapter in one of the Pi's USB-A ports. The adapter does not say what is connected to it, so you say it once:

1. Pick **Serial Controller (COM Port)** under **Controller Family**.
2. Pick the adapter under **Port**.
3. Pick your controller under **Controller**, and click **Add**.

PadForge opens that port from then on, and the controller stands in the list like any other. The window lists it under **Added Controllers**, where you also remove it. The Pi reads up to 16 of them. A second controller on the same port replaces the first.

The ports have names such as COM3, as on Windows, but the Pi gives the numbers itself. A port keeps its number through a restart. An adapter without a serial number is known by the USB port that it is in, so leave it there.

| Entry in the list | What it reads |
|---|---|
| SpaceTec Spaceball 1003, 2003, 3003, 4000 FLX | A ball that you push and turn in six directions, with 12 buttons |
| SpaceTec SpaceOrb 360, SpaceBall Avenger | The same with 7 buttons |
| Magellan, SpaceMouse, Spaceball 5000, CadMan | A cap that you push and turn in six directions, with 12 buttons |
| Gravis Stinger | A gamepad |
| Logitech WingMan Warrior | A flight stick with a dial |
| Logitech CyberMan | A mouse that also tilts and turns |
| Zhen Hua RC | The remote control of a model aircraft, 4 axes |
| FlySky i-BUS | The receiver of a FlySky remote control, 14 channels. Its bare pins need a USB-to-UART cable in place of the adapter. |
| JVS I/O | Arcade boards, a stick for each player and up to four players. They need a USB adapter for RS-485. |
| VRinsight CDU II, MCP Combo I | Panels for flight simulators, 70 and 72 buttons, on their own USB cable |
| Kettler Ergometer | An exercise bike: cadence, power, speed, heart rate and target power as axes |
| I-Force | Wheels and joysticks with force feedback |
| Pony Canyon Master Controller | The controls of a train |
| DJI RC-N1, DJI Mavic Mini, DJI Phantom 3, DJI Phantom 2 | Remote controls of drones, on a USB cable |
| The six entries that begin with Konami | Boards of the arcade cabinets that the entry names |

A remote of the DJI RC-N1 family is read as soon as you plug it in, without an entry.

### DJI RC and RC 2

These two remotes can send their sticks over your network. Put the remote and the Pi on the same network, pick **DJI RC or RC 2 (Network)** under **Controller Family**, type the remote's address under **Address** and click **Add**. The Pi reads up to 8 of them.

This works only with old firmware. DJI has closed the port, 40007, that the remote sent its sticks on. A DJI RC on a USB cable needs no entry.

---

## Power

### Idle Disconnect

**Idle Disconnect** ends the connection of a Bluetooth controller that nobody uses, so that it sleeps and saves its battery. Type the minutes. There is no upper limit. **0 means never**, and that is the default.

- A button, the D-pad, a trigger, a stick that you push more than halfway and a finger on the touchpad count as use. Moving the controller does not.
- Charging does not stop the countdown.
- To play on, press the button that you connect it with, such as PS or the Xbox button. An Xbox Series X controller and others with Bluetooth Low Energy are kept off for 30 seconds, so that they turn themselves off. Wait that long before you press it.

A controller on a cable has no connection to end. A controller of a linked PC has no such row, because its connection belongs to that PC.

### Quick Charge

With **Disconnect Bluetooth When Plugged In over USB**, a controller lets go of Bluetooth as soon as it begins to charge. Its radio then takes nothing from the battery that you want to fill. The switch is off at first, and each controller has its own.

| What you do | What happens |
|---|---|
| You plug the controller into the Pi | It goes on over the cable |
| You plug it into a charger | It goes silent and charges |
| You connect it over Bluetooth again with the cable still in | It stays connected until you unplug it and plug it in the next time |
| You turn the switch on while the controller is charging | Nothing until the next time you plug it in |

PadForge reads the battery every five seconds, so it can take a moment.

---

## Light gun

A light gun has to know where the edges of your screen are. **Gun Calibration** on the card **Settings** measures them for a GunCon 2 and for a Wii Remote. The Wii Remote needs its sensor bar, and the GunCon 2 a CRT.

1. Open PadForge's page in a browser on the screen that you play on. The targets show there, and nowhere else.
2. Pick the gun on **Devices** and click **Calibrate**. The browser goes to full screen.
3. Stand where you play. Aim at the target and pull the trigger. On a Wii Remote, press B.
4. Do the same for the three others. The targets come in the order top left, top right, bottom right, bottom left.

The new range counts at once and is kept for this gun. The line under the row changes from **Not calibrated. The remote aims with its default range.** to **Calibrated to a screen.** for a Wii Remote. For a GunCon 2 it shows the range in numbers. The reset arrow beside **Calibrate** goes back to the default.

| What you see | What to do |
|---|---|
| **Calibrate** is dimmed | Connect the gun. If it is connected, use another browser, because this one offers no full screen. |
| **The gun did not see the screen. Aim at the target and pull the trigger again.** | Aim at the target again. A GunCon 2 sees only the picture of a CRT. |
| **The Wii Remote did not see the sensor bar. Point it at the target and press B again.** | See that the sensor bar is on, and point at the target again |
| **The shots landed too close together to measure the screen. Start again at the first target.** | Begin again, and point at each target in its corner |
| The targets go away before the fourth shot | You pressed Esc, A or B on the gun or Home on the remote, or the gun lost its connection. The old range stays. Start again. |

After a calibration a Wii Remote ignores **Sensor Bar Position** and **Vertical Offset**, because the measurement has both in it. A gun of a linked PC is calibrated on that PC.

---

## Force Raw Joystick Mode

PadForge knows the layout of most gamepads, so a button has a name and a place. **Force Raw Joystick Mode (Bypass Gamepad Remapping)** turns that off for one controller. PadForge then takes its buttons and axes with the numbers that the controller itself gives them.

### Turn it on when

- a button does nothing in **Test Inputs**, though it works elsewhere
- the controller has more buttons or axes than the gamepad layout has room for

If buttons only come out in the wrong places, try [another mapping](controller-database.md#find-a-mapping-and-guess-a-layout) first. It keeps the names and the automatic mapping.

### How to turn it on

1. Pick the controller and open **Details**.
2. Turn on **Force Raw Joystick Mode (Bypass Gamepad Remapping)**.

It is saved for this controller. The switch shows only for gamepads. Joysticks and wheels without a layout are always read this way.

### What changes

- **Test Inputs** follows at once. The numbers of buttons and axes start at 0 and can differ from the ones in [Buttons](#buttons).
- The lists of inputs, the macros, the profile shortcuts and a linked PC call the inputs by these numbers, such as **Button 4** and **Axis 2**.
- What you picked under **(Any Device)** reads nothing from this controller any more. Pick those inputs again under the controller's own name.
- The mappings that you have now were made for the old numbers. Record them again with [Map All](mappings.md#3-map-all).
- A new assignment gets no mappings by itself.

### When not to use it

Leave it off when the controller works. You would lose the names of the buttons and the automatic mapping, and gain nothing.

---

## Reconnection and GUID persistence

Everything that you set for a device hangs on its **App GUID**, an ID that PadForge makes. When the device comes back, PadForge finds it again by that ID, also after a restart of the Pi.

### How the GUID is built

| What the device has | What the ID is made from | When it stays the same |
|---|---|---|
| A serial number | The serial number, with the vendor and product number | Always, in any port. Bluetooth controllers belong here, and the DualSense on its cable too. |
| No serial number | Its path, with the vendor and product number | As long as Linux gives it the same path |
| Neither | SDL's ID of the model | Always. Without such an ID it is a number that is new each time. |

### What that means

- A controller with a serial number keeps its settings in any port.
- A controller without one can get another path when you plug it in again. PadForge then takes the first device of the same model that is not connected, with everything assigned to it. With one controller of a model you notice nothing.
- That also happens with a new controller. Put a DualSense away, connect another one for the first time, and it takes the place of the first. PadForge does this on purpose, because nobody knows which of two equal controllers they took out of the drawer.
- If two equal controllers have changed places, swap them under **Used By**.
- A controller that [connects without pairing](../guides/bluetooth.md#controllers-that-connect-without-pairing) never takes another one's place. It waits until you assign it.

### Devices that are not connected

A device that you unplug or turn off goes to the fold **Not Connected** within a few seconds, and keeps all its settings. You can pick it there, put it on a virtual controller or take it off, and it does as you set it when it comes back.

---

## Troubleshooting

| What you see | What to do |
|---|---|
| The device is not in the list | [The controller does not show up on the page](../troubleshooting.md#the-controller-does-not-show-up-on-the-page) |
| It is in the list, and nothing in **Test Inputs** moves | Unplug it and plug it in again. If that does not help, try another cable. Some cables only charge. |
| **Test Inputs** moves, and the virtual controller does not | [The virtual controller does not follow the real one](../troubleshooting.md#the-virtual-controller-does-not-follow-the-real-one) |
| The buttons have numbers and nothing is mapped | [The buttons have numbers in place of names](../troubleshooting.md#the-buttons-have-numbers-in-place-of-names) |
| The buttons are in the wrong places | [The buttons come out wrong](../troubleshooting.md#the-buttons-come-out-wrong) |
| A controller has the settings of another one | See [What that means](#what-that-means). Swap the two under **Used By**. |
| A device that you removed is back | It was still connected. Unplug it first, then remove it. |

---

## What has been tried

On a Raspberry Pi 400, a DualSense on its cable and over Bluetooth, and an Xbox Series X controller on its cable, have been used with this page. The other kinds of devices here were tried with stand-ins, programs that send what the real device is documented to send. No real light gun, serial controller, DJI remote, arcade board or iCade pad has been connected to a Pi, and **Idle Disconnect** has not yet ended the connection of a real controller.

---

## Related pages

- [Pair over Bluetooth](../guides/bluetooth.md): what to press on each controller.
- [Controller Slots](controller-slots.md): add virtual controllers and change them.
- [Button and Axis Mappings](mappings.md): what each input does.
- [Controller Database](controller-database.md): the layouts by which PadForge knows a controller.
- [Supported Devices](../devices/supported.md): what you can plug into the Pi.

---

*Last updated for PadForge Embedded 7.1.0.*
