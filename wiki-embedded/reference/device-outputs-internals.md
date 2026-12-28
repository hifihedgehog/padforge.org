# Outputs to Devices

*How rumble, trigger effects, lights, wheel forces and pictures get from PadForge to the devices plugged into the Pi: the path each one takes on Linux, who may write, and what happens when a device leaves.*

PadForge's own code decides what a device gets and when, and it builds most of the reports itself. That code is the same as on Windows. The last step differs. Where PadForge calls a Windows driver, the Pi writes to one of these:

- A hidraw node, the kernel's raw access to one HID device. What is written there goes to the device as one report.
- An event node, which a kernel driver offers for a device that it reads itself. It takes force feedback effects.
- A USB device without a kernel driver, through libusb.
- A serial port.

Paths on this page that begin with `tools/` are in PadForge Embedded's repository. The others are in PadForge's, in the folder `PadForge.App/Common/Input` unless they name another one.

## Files

| File | What it does |
|---|---|
| `InputManager.Step2.UpdateInputStates.cs` | `ApplyForceFeedback`, which gathers a device's levels and hands them to its writer |
| `PadForge.Engine/Common/ForceFeedbackState.cs`, `SdlDeviceWrapper.cs` | Rumble and forces for the devices that SDL writes to |
| `UserEffectsDispatcher.cs`, `PlayStationEffectWriter.cs`, `DualSensePassthroughDispatcher.cs` | The DualSense and the DualShock 4 |
| `Ds3DirectService.cs` | The DualShock 3 |
| `Flydigi/` | The Flydigi Apex controllers and their screens |
| `RawHidOutput.cs` | The one door for reports to wheels, pedals and one-color keyboard screens |
| `LogitechRawHidWriter.cs`, `FanatecRawHidWriter.cs`, `ThrustmasterRawHidWriter.cs`, `WheelCenteringWriter.cs` | The reports for wheels and pedals |
| `Peripherals/` | Keyboards, mice and light strips |
| `KeyboardScreens/` | Screens on keyboards |
| `tools/box/sdlbox/sdlbox.c`, `gip.c` | A layer in front of SDL, and Microsoft's wired Xbox controllers |
| `tools/box/model/shims/BoundaryHidWrite.cs` | The write to a hidraw node, in place of Windows' calls |
| `tools/box/model/shims/BoxG19.cs`, `BoxApex4.cs`, `BoxTouchSense.cs`, `BoxForceDimension.cs` | Four kinds of device that PadForge opens through a Windows driver on a PC |
| `tools/box/winshim/winshim.c` | Windows' HID, WinUSB and serial calls, answered on Linux |
| `tools/box/model/PortLink.cs` | The stop when the computer goes away |

## From a level to a device

`ApplyForceFeedback` runs for each device on every pass of the input loop, right after the device was read.

1. SDL lets a rumble run for 65.5 seconds at most. A level that lasts longer is asked for again at half that time.
2. A DualSense and a DualShock 4 leave the pass here. A writer of their own sends everything they get.
3. A device that is on no controller slot is stopped once. After that it gets nothing.
4. For each slot that the device is on, its levels are put together: the game's rumble, the haptics that a game plays as sound on a virtual DualSense, and the rumble of macros. A constant force fills in while those are silent. The device's own strengths and its swap of the motors apply next, and **Trigger Routing** after them.
5. Each motor takes the highest level that any slot gives it. A force with a direction comes from the first slot that has one.
6. One writer at a time has the device. A pass that finds it taken does not wait, and the next pass tries again.
7. The level goes to the writer for that kind of device. Nearly every writer sends a level only when it has changed.

With **Fold Trigger Rumble into Main Motors** on, a device without trigger motors plays the trigger levels on its main motors.

## Which way each output goes

| Device | Who writes | The way out |
|---|---|---|
| DualSense, DualSense Edge, DualShock 4 | PadForge | hidraw |
| DualShock 3, Navigation controller | PadForge | hidraw, behind the Windows layer's WinUSB calls |
| Flydigi Apex 4, 5 and 6 Pro | SDL, and PadForge once the controller has answered it | hidraw |
| Steam Controller of 2026 | PadForge for what its grips play, SDL for the rest | hidraw |
| Joy-Cons, the Switch Pro Controller and others that SDL has a HID driver for | SDL | hidraw |
| Switch 2 controllers on Bluetooth | SDL's driver for them, in `libsdlble.so` | BlueZ |
| Microsoft's Xbox One, Elite and Series controllers on a cable | SDL | libusb |
| The same controllers on Bluetooth | SDL | hidraw |
| Microsoft's wired Xbox 360 controller and wireless receiver, original Xbox controllers | SDL | libusb |
| Xbox controllers by other makers, on a cable | SDL | The event node of the kernel's xpad driver |
| Any other controller whose kernel driver has force feedback | SDL | Its event node |
| Logitech, Fanatec and Thrustmaster wheels, Fanatec pedals, Padix converters | PadForge | hidraw |
| Other wheels and sticks with force feedback | SDL's haptic part | The event node |
| I-Force wheels and sticks on a serial port | The I-Force driver of PadForge's SDL, in `libsdlble.so` | The serial port |
| Bliss-Box adapters, for rumble and the picture on a Dreamcast memory card | PadForge | hidraw, as feature reports |
| Lit keyboards, mice and strips | PadForge | hidraw, and a serial port for four kinds |
| Logitech MX Master 4 and iFeel mice, for haptics | PadForge | hidraw |
| Screens on keyboards | PadForge | hidraw, or libusb for the G19 |
| Novint Falcon | Force Dimension's own library | The USB device |

A device that is HID stays with its hidraw node, even though libusb could reach it. `libsdlble.so` is built from `tools/box/sdlble` and holds the parts of PadForge's SDL that it has for Windows alone.

## Xbox controllers

The kernel's xpad driver plays the two main motors of an Xbox One controller. Its packet has a place for each trigger motor, and xpad writes zero there. So the program takes Microsoft's own wired controllers from xpad and leaves them to SDL's Xbox One driver. That driver reaches them through libusb and sends all four motors in one packet, each at a level from 0 to 100.

`tools/box/sdlbox/gip.c` does this for the product IDs 02D1, 02DD, 02E3, 02EA, 0B00 and 0B12 of Microsoft's vendor ID 045E:

- Before SDL starts, each of these controllers is taken from xpad and reset. One that another driver or program holds is left alone.
- When one is plugged in later, `padforge-embedded-pads.rules` holds back the nodes that xpad makes for it, for up to a second. SDL takes the controller in that time.
- What SDL did not take goes back to xpad, once after SDL has started and once after it has ended.

On Bluetooth the same controllers have a hidraw node, and SDL sends all four levels there in one report. Controllers by other makers stay with xpad. Their main motors rumble and their trigger motors do not.

`tools/box/model/shims/BoundaryXboxImpulse.cs` stands in for PadForge's Windows writer. It calls SDL's rumble and SDL's trigger rumble and counts a level as sent only when SDL took both. A level that SDL refused goes out again on the next pass.

SDL has one setting for the light of all Xbox One controllers that it holds. So **Guide Button LED** gives every one of them the same brightness, the last that was set. It works for controllers on a cable.

## DualSense and DualShock 4

One report carries everything that these controllers take: rumble, the light bar, the trigger effects, the player lights and the mute light. A second writer would undo parts of the first one's report, so `UserEffectsDispatcher` is the only one, and SDL's rumble is never called for them. A timer of 33 ms drives its animations.

| Controller | Report on a cable | Report on Bluetooth |
|---|---|---|
| DualSense, DualSense Edge | 0x02 | 0x31, with a checksum |
| DualShock 4 | 0x05 | 0x11, with a checksum |

`BoundaryHidWrite.Write` opens the controller's node for each report, writes it and closes the node again. The kernel's own driver, `hid_playstation`, sets the light bar and the player lights itself, so it stays unloaded on the Pi.

Trigger effects come from two places. The settings under **Adaptive Triggers** go through `UserEffectsDispatcher`. The effects that a game sends to a virtual DualSense go through `DualSensePassthroughDispatcher`, to every DualSense on the slot. It keeps one report waiting, folds newer ones into it, and leaves 8 ms between two writes to a controller. When the game has sent nothing for 15 seconds, it lets the triggers go.

## DualShock 3

PadForge writes the whole report of this controller itself, from a thread in `Ds3DirectService`: the small motor on or off, the strength of the large one, and the player lights. Two reports are at least 150 ms apart. The current one goes out again every 500 ms, so that a held rumble goes on.

On a PC, PadForge reaches the controller through Windows' WinUSB driver. On the Pi, `tools/box/model/Ds3Node.cs` finds its hidraw node, and the Windows layer turns the WinUSB requests into output and feature reports. The kernel's `hid-sony` driver stays on the controller, and SDL is told to leave it alone.

## Flydigi Apex

A Flydigi Apex 4, 5 or 6 Pro starts out with SDL, which reads it and rumbles it. PadForge asks the controller over its hidraw node which model it is. One that does not answer is asked again after 5 seconds, then every 30 seconds.

After the answer, one thread in `FlydigiApexSession` writes everything PadForge sends to it:

- The Apex 4 and the Apex 5 get a command for a trigger when its effect changes. An Apex 4 confirms nothing, so each of these commands goes out again after 100 and after 500 ms.
- The Apex 6 Pro gets samples, in a report every 8 ms: eight for the triggers, eight for the left grip and eight for the right one. After 3 quiet seconds the motors go back to the controller's own rumble.

A controller that has not been read for 3 seconds counts as gone, and its thread ends.

## Steam Controller of 2026

Its grips play [one stream of samples](sound-internals.md#the-grips-of-a-steam-controller-2026). A game's rumble goes into it while **Steady Rumble** is on and the controller has said that it takes the stream. Otherwise SDL sends the rumble, and the controller plays it itself.

`UserEffectsDispatcher.TriggerEffectPads.cs` hands the trigger effects to this controller and to the Flydigi Apex. For each trigger it takes the first of these that is there: the game's effect, a macro's, and the one set under **Adaptive Triggers**. On an Apex, trigger rumble and the cues of the steering lock come before the last. When a game turns its effect off, the trigger keeps it for another 100 ms, since games turn effects off and on many times a second.

## Wheels and pedals

PadForge builds the reports for these wheels itself:

| Maker | Wheels |
|---|---|
| Logitech | G25, G27, G29, G923 for PlayStation and PC, Driving Force, Driving Force Pro, Driving Force GT, MOMO Racing, MOMO Force, WingMan Formula Force GP |
| Fanatec | CSL Elite, CSL DD, DD Pro, ClubSport DD, ClubSport V2 and V2.5, Podium DD1 and DD2, CSR Elite, Porsche 911 GT3 RS |
| Thrustmaster | T300RS, T248, TX, TS-XW, TS-PC |

A force is sent when it changes, and the wheel holds it until the next one. The rotation range, the auto-center strength and the shift lights are sent when they change too. When a wheel refuses a report, PadForge waits 100 ms and then sends the wheel its whole state again.

SDL names a wheel by its event node. `HidrawOf` in `BoundaryHidWrite.cs` follows `/sys/class/input/eventN/device/device/hidraw` to the hidraw node of the same device. The Pi's kernel has no driver of its own for the Fanatec and Thrustmaster wheels in the table, nor for Fanatec's pedals. SDL then sees no force feedback on them, and PadForge leaves such a device out. So `sdlbox.c` reports rumble for each of them. The kernel has no force feedback for the G923 either, nor for a G29 with its switch at PS4. PadForge knows both by their IDs and drives them without that report.

Some wheels in the table still get nothing from the Pi. The T248, TX, TS-XW and TS-PC start in a mode that the kernel's `hid-thrustmaster` does not switch. [Wheels](../features/wheel.md#supported-wheels) lists what works.

### Opening a wheel

A Thrustmaster or Fanatec wheel takes forces only after some reports that open it. `BoundaryHidWrite` sends them each time it opens the wheel's node. They are the ones that the community's Linux drivers for these wheels send:

| Wheel | Reports |
|---|---|
| T300RS | Full gain, then the report that opens the wheel |
| T248, TX, TS-XW, TS-PC | Seven packets, full gain, then two opening reports |
| Fanatec | Three opening reports |

If one of them fails, the node is closed again and PadForge's next report starts over. Reports to a Thrustmaster wheel are filled up to 64 bytes, or 32 for a T300RS in its PlayStation 4 mode.

### The writer thread

PadForge keeps a wheel's node open between reports and gives each write one second. A write to a hidraw node cannot be called back on Linux. The kernel waits up to 5 seconds for a USB device to take a report, and it blocks the caller for that time.

So every open, write and close of such a node is made on a thread named `HID writer`, and PadForge's thread waits for that one. After a second the report counts as failed and PadForge goes on. The node stays shut until the kernel has let go of the report, so that no later report can overtake it. A `HID writer` thread runs ahead of ordinary threads and ends after 10 seconds without work.

### Forces through SDL

Any other wheel gets its forces through SDL's haptic part and the event node of its kernel driver. On Linux SDL says that every device's forces act on two axes. `sdlbox.c` sets a wheel to one, and PadForge then puts the side that a force pushes to into its sign.

## Keyboards, mice and light strips

`PeripheralOutputHost` starts a worker for each family of devices. These find devices on the Pi:

| Worker | Devices |
|---|---|
| `HidppBackend` | Logitech devices that speak HID++, the haptics of the MX Master 4 included |
| `LampArrayBackend` | Devices with the HID standard for lighting |
| `SteelSeriesDirectBackend` | SteelSeries devices |
| `RazerDirectBackend` | Razer devices |
| `HidLightingBackend` | Over 100 families by many makers, listed in `HidLightingFamilies.All` |
| `TouchSenseBackend` | Logitech's iFeel mice, for rumble alone |

The HID devices are listed every 30 seconds, and sooner when one arrives, with at least a second between two looks. A device is opened for writing when a slot's lighting asks for it. A picture that it shows already is not sent again. When no slot asks any more, the device gets its own lighting back.

Four kinds of light are serial ports: the Dygma Raise, the BlinkyTape, the HYTE mouse mat and Skydimo strips. The Windows layer lists the Pi's `ttyACM` and `ttyUSB` ports as COM ports from COM3 to COM256. The number comes from the device's own IDs, so it stays the same after a restart.

## Screens

| Screen | Pixels | The way out |
|---|---|---|
| G13, G15, G15 v2, G510, G510s, Z-10, GamePanel | 160 × 43, one color | One output report of 992 bytes on the hidraw node |
| G19 | 320 × 240 | 154,112 bytes to USB endpoint 02, through libusb |
| Flydigi Apex 4 | 160 × 80 | libusb, while the controller is in its Xbox mode |
| Flydigi Apex 5 and 6 Pro | 160 × 80 | A serial port that the controller adds to its cable |

One thread in `KeyboardScreenHost` draws and writes all screens on keyboards. `BoxG19.cs` takes USB interface 0 of a G19 from the kernel's driver, which gets it back when the screen is closed.

An Apex 4 comes back as an Xbox 360 controller while its picture is written. `BoxApex4.cs` takes it from xpad for that time. The program keeps a note of the controller until it has been given back, so a transfer that was cut off is cleared up at the next start.

## Who may write

The program runs as the user `_padforge`, which is in the groups `input`, `audio`, `dialout` and `video`.

| Node | Who may open it | Which rule |
|---|---|---|
| Every hidraw node | The group `input` | `70-padforge-embedded.rules` |
| Event nodes | The group `input` | Debian's own |
| Serial ports | The group `dialout` | Debian's own |
| USB devices on a list | The group `_padforge` | `70-padforge-embedded.rules` |

The list holds the devices that are reached through libusb, Microsoft's Xbox controllers among them. A device that is missing there cannot be opened that way. When you add a driver that needs libusb, add the device's IDs to `tools/box-install/70-padforge-embedded.rules`.

`padforge-embedded-modprobe.conf` keeps three kernel drivers unloaded that write to their controllers on their own: `hid_playstation`, `hid_wiimote` and `hid_nintendo`. The kernel's generic HID driver takes those controllers instead, and it writes nothing.

## When a device leaves

`MarkDeviceOffline` in `InputManager.Step1.UpdateDevices.cs` runs when a device is gone:

1. Its motors get a last stop, in case it still listens.
2. The rumble level of a mouse, a keyboard or a Bliss-Box port goes to zero, and the claim on its lights ends.
3. SDL's handle is closed.
4. Everything that PadForge remembers of what the device was sent is dropped: a wheel's range, auto-center, force and lights, and the open node.

So a device that comes back is sent everything again. A wheel gets its opening reports and its force first, then its range, its centering and its lights.

When the engine stops, `StopAllForceFeedback` sets every level to zero and stops the wheels, which would hold their last force otherwise. After a crash `QuiesceOutputs` does the same and refuses every later write.

## When the computer leaves

A computer that restarts, goes to sleep or loses the cable sends no last zero. `PortLink.cs` watches the link of each virtual controller. When it goes down, the four motor levels of the slot and the game's force go to zero, and the force feedback decoder forgets the effects that the computer had loaded. The lights keep what the computer sent last.

## What has no path on the Pi

| Output of PadForge for Windows | Why the Pi has none |
|---|---|
| Lighting through Logitech G HUB, Razer Synapse, SteelSeries GG, Corsair iCUE, ASUS Armoury Crate, MSI Mystic Light, Wootility and OpenRGB's server | The maker's program has to run beside PadForge. PadForge looks for it in the Windows registry and among the running programs, and finds nothing in either place on the Pi. Devices that PadForge lights on its own are not affected. |
| Rumble on SteelSeries Rival 500, 700 and 710 mice and on Razer Sensa devices | SteelSeries GG and Razer's own runtime play it. |
| Screens that a maker's program draws: Logitech Gaming Software, **Arx Control** and the **S.T.R.I.K.E. 7** keyboard | The build leaves out the code that loads the maker's library. |
| **RPM Shift LEDs** from a game that keeps its telemetry in the PC's memory, such as iRacing or Assetto Corsa | The game runs on another machine. A game that sends telemetry over the network can send it to the Pi. |
| **Screen Color** | It reads the picture on the PC's screen. |
| Lights of ASUS TUF and HP Omen laptops | They are reached through the laptop's own firmware, so PadForge has to run on that laptop. |

## In the log

PadForge's diagnostic lines go to the system journal with `DIAG` in front. `sudo journalctl -u padforge-embedded | grep DIAG` shows them.

| Line | Meaning |
|---|---|
| `HIDWRITE write failed on /dev/hidraw3, errno 110` | A report did not go out. The second word is the step: `open`, `descriptor size`, `opening report`, `write` or `feature report`. The number is Linux's error. Each one is written once for a path. |
| `GUIDELED xbox sethint pct=40 val="0.39" ret=True` | The Guide light got a new brightness |
| `G19 screen: not opened, ...` | libusb did not get the G19, with the reason |
| `FLYDIGI screen: ...` | A step of an Apex 4's picture |
| `DEV - ...` | A device left, with its name |

Error 13 at `open` is missing rights, 19 is a device that has gone, and 110 is a report that took more than a second.

## What has been tried

On a Raspberry Pi 400 a wired DualSense took a computer's rumble, a trigger effect and the motor tests, and a wired Xbox Series controller took a computer's rumble while xpad still drove it. No other real device has been written to. Programs that answer in a device's place have taken the outputs to Microsoft's wired Xbox controllers with their trigger motors, a G29, a T300RS, a CSL DD, Fanatec's pedals, an MX Master 4, an iFeel mouse, a Logitech G502, a Ducky keyboard, a Corsair light strip, the screens of a G15 v2 and a G19, a Novint Falcon, a Bliss-Box adapter and the Flydigi Apex 4, 5 and 6 Pro. No other lit device has been tried in any form.

## Related pages

- [Virtual Controllers Internals](virtual-controllers-internals.md): how the computer's rumble and forces arrive
- [Input Path](input-path.md): the loop that these writes belong to
- [Sound Internals](sound-internals.md): haptics and rumble that travel as sound
- [Services and Rights](services-and-rights.md): the user, the groups and the udev rules
- [Force Feedback](../features/force-feedback.md): the settings on the page

*Last updated for PadForge Embedded 7.1.0.*
