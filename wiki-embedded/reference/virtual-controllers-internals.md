# Virtual Controllers Internals

*What your computer gets for each type of virtual controller: the USB device and its descriptors, its reports and how often they go out, how rumble, trigger effects, lights and forces come back, and when a virtual controller comes and goes.*

Three parts make a virtual controller. PadForge decides what its buttons and sticks do. HIDMaestro, the library that PadForge uses for this on a PC too, makes a USB device of it, with descriptors, reports and answers. The bridge carries that device to the Pi's USB-C port. This page follows the first two parts, and [USB Bridge Internals](usb-bridge-internals.md) follows the third.

<div class="pf-flow" markdown>

1. **A pass of PadForge's loop**: one slot's buttons, sticks, triggers, motion, touchpad
2. **`HMaestroVirtualController`** makes a state of them, or a finished report
3. **`HMController`** writes it to shared memory and wakes the device
4. **`UsbipEmulatedDevice`** builds the report, answers your computer's requests
    - Rumble, trigger effects, lights and forces come back to it from the bridge
5. **The bridge**, the USB cable, your computer

</div>

A path that begins with `tools/` is in PadForge Embedded's repository. One that begins with `sdk/` or `profiles/` is in HIDMaestro's, at the commit that `tools/sources.sh` names. The others are in PadForge's, in the folder `PadForge.App/Common/Input`.

## Files

| File | What it holds |
|---|---|
| `InputManager.Step5.VirtualDevices.cs` | Makes virtual controllers, takes them away and feeds them |
| `HMaestroVirtualController.cs` | One virtual controller of the types Xbox, PlayStation, Nintendo and Extended |
| `HMaestroProfileCatalog.cs` | Which presets each type has, and the preset **Custom** |
| `SonyReportPackers.cs`, `ValveReportPackers.cs`, `SInputReportPacker.cs`, `ExtendedReportPacker.cs` | Reports that PadForge builds itself |
| `HMaestroFfbDecoder.cs` | Force feedback effects |
| `KeyboardMouseVirtualController.cs`, `KbmHidDevices.cs` | The type Keyboard + Mouse |
| `MidiVirtualController.cs` | The type MIDI |
| `profiles/` | HIDMaestro's presets, one JSON file each |
| `sdk/HIDMaestro.Core/HMController.cs` | The program's side of one device |
| `sdk/HIDMaestro.Core/Internal/Usbip/` | The device: `UsbPresentation.cs`, `UsbDescriptorSet.cs`, `UsbipEmulatedDevice.cs`, `XusbFunction.cs`, `GipFunction.cs`, `UsbAudioEngine.cs` |
| `tools/box/hidmaestro-linux/` | The project that compiles HIDMaestro for Linux, without a changed line of its source |
| `tools/box/model/shims/BoundaryHidMaestro.cs` | Makes the device on a port of the Pi, where a PC would use a driver |
| `tools/box/model/KbmDefaults.cs`, `BoxMidi.cs`, `Xbox360Layout.cs` | The default keyboard and mouse, the MIDI device, the two layouts of a wired Xbox 360 controller |

## Presets

Each choice under **Preset** comes from a JSON file, and so does each model of a keyboard or a mouse. HIDMaestro calls such a file a profile. It has nothing to do with the profiles that you save in PadForge.

The file holds the IDs, the names and the HID report descriptor. Some hold more: a whole USB configuration, the protocol that the controller speaks, or the answers to what a game asks it.

HIDMaestro's folder `profiles` has 344 of these files. 97 of them name a product and give no report descriptor, so nothing can be made of them, and PadForge leaves them out. It also leaves out the Wii U GameCube adapter (`WithheldProfileIds` in `HMaestroProfileCatalog.cs`). That leaves 246: 23 for Xbox, 14 for PlayStation, 4 for Nintendo, 102 for Extended, 51 keyboards and 52 mice. PadForge builds one more itself, **Custom**.

The presets that you add with **Controller Presets…** are JSON texts of the same kind. PadForge keeps them in `PadForge.xml`, in the block `UserProfiles`, and loads them with the others.

This is what your computer gets for the default of each type and for some others:

| Preset | IDs and version | Maker and product name | Interfaces |
|---|---|---|---|
| **Xbox Series X\|S Controller (Bluetooth)**, the default of Xbox | 045E:0B12, 5.03 | `Microsoft`, `Controller` | 1, for the protocol of the Xbox One |
| **Xbox 360 Controller (Wired)** | 045E:028E, 1.14 | `©Microsoft Corporation`, `Controller` | 4 of Microsoft's own class |
| **DualSense (PS5): Full**, the default of PlayStation | 054C:0CE6, 1.00 | `Sony Interactive Entertainment`, `DualSense Wireless Controller` | 3 for sound, 1 HID |
| **DualSense (PS5)** | 054C:0CE6, 1.00 | The same | 1 HID |
| **DualShock 4 v2 (CUH-ZCT2)** | 054C:09CC, 1.00 | `Sony Interactive Entertainment`, `Wireless Controller` | 1 HID |
| **Nintendo Switch Pro Controller**, the default of Nintendo | 057E:2009, 2.10 | `Nintendo Co., Ltd.`, `Pro Controller` | 1 HID |
| **Custom**, the default of Extended | BEEF:F000, 1.00 | `PadForge`, `PadForge Game Controller` | 1 HID, with force feedback |
| Keyboard + Mouse with nothing picked | 03F0:354A and 1AF3:0001, both 1.00 | `HP`, `HP USB keyboard` and `ZOWIE`, `ZOWIE Gaming mouse` | Two devices with 1 HID each |
| MIDI | BEEF:F100, 1.00 | No maker, `PadForge MIDI 1` | 2, for MIDI |

[What fits on the port](usb-bridge-internals.md#what-fits-on-the-port) lists the speed, the endpoints and the polling period of each. When several devices share the port, your computer reads the IDs of the first one for all.

## From a preset to a USB device

On a PC, HIDMaestro can make a device with a Windows driver of its own, or as a USB device over USB/IP. The Pi takes the second way for every preset. `Build` in `UsbPresentation.cs` makes it in one of four ways:

| Way | For which presets | Where the descriptors come from |
|---|---|---|
| Written out | Ten, listed below | The preset holds the device descriptor and the configuration |
| Made from the report descriptor | Every other preset for a HID device | `Derive` in `UsbPresentation.cs` |
| Xbox 360 | Nine wired presets and **Xbox 360 Wireless Controller** | `profiles/models/xusb-companion.json` |
| Xbox One and later | The seven wired Xbox One, Elite, Adaptive and Series presets without Full in their name | `profiles/models/gip-gamepad.json` |

The ten are **DualSense (PS5): Full**, **DualSense Edge (PS5): Full**, **DualShock 4 v2 (CUH-ZCT2): Full**, **Xbox One S Controller (Model 1708): Full**, **Nintendo Switch 2 Pro Controller: Full**, the two Joy-Con charging grips that hold a Joy-Con, **Steam Controller (2026)**, **Steam Controller (Composite)** and **Steam Deck Controller (Composite)**.

### Made from the report descriptor

`Derive` writes a device with one HID interface:

- It runs at full speed, or at high speed when a report is longer than 64 bytes.
- The device descriptor has class 0, the preset's IDs and its version, or 1.00 when the preset names none. Strings 1, 2 and 3 are the maker, the product and the serial number.
- The one configuration has the value 1 and asks for 500 mA.
- Endpoint `0x81` carries input. Endpoint `0x01` is there when the report descriptor has an output report. Both are interrupt endpoints with a period of 1 ms, and as large as the longest report.

The configuration is 34 bytes long, or 41 with the second endpoint.

Three presets name values of the real controller instead: **Nintendo Switch Joy-Con Charging Grip**, **N64 Controller (Nintendo Switch Online) (USB)** and **SNES Controller (Nintendo Switch Online) (USB)**. Their endpoints have a period of 8 ms, and their configuration says that the controller can wake the computer. The N64 controller has its output endpoint at `0x02`.

### The wired Xbox 360 controller

| Interface | Class | Endpoints, address/`bInterval` | On the real controller |
|---|---|---|---|
| 0 | FF/5D/01 | `0x81`/4, `0x01`/8 | The game controller |
| 1 | FF/5D/03 | `0x82`/2, `0x02`/4, `0x83`/64, `0x03`/16 | The headset |
| 2 | FF/5D/02 | `0x84`/16 | Plug-in modules |
| 3 | FF/FD/13 | none | The security check |

All of them are interrupt endpoints with 32 bytes. The headset and the modules behave as on a controller with nothing plugged in, and nothing answers a security check. The nine presets share one pair of IDs. A byte in the configuration, the XInput subtype, says if it is a gamepad, a guitar, a wheel or another kind.

With **Layout** set to **Gamepad interface alone**, your computer gets interface 0 and nothing else. HIDMaestro's device stays the same then, and the bridge leaves the other three out.

**Xbox 360 Wireless Controller** gives your computer the receiver, 045E:0719, with eight interfaces and one controller on its first place. It has eight endpoints each way, one more than the port. So `BoxGadget` refuses it, and the page's list leaves it out (`CableRoom.TooLarge`). It shows only for a controller that has it already, from a PC's settings.

### Xbox One, Elite and Series controllers

These have one interface of class FF/47/D0, with the interrupt endpoints `0x81` and `0x01`, 64 bytes and `bInterval` 4. A Microsoft OS descriptor names the compatible ID `XGIP10`, which Windows' driver `dc1-controller` lists. The version and the length of the input report come from the model: 5.03 and 48 bytes for the Series controller, 4.08 and 18 bytes for the One S.

The virtual controller speaks first:

1. It sends a hello (`0x02`) every 500 ms until your computer answers. The message holds the IDs, the firmware version and a part of the serial number.
2. Your computer asks what the controller can do (`0x04`). The answer goes out in pieces of 58 bytes. One entry in it says that the controller works without Microsoft's security exchange.
3. Your computer sends the start command (`0x05`). Input reports go out from here on.
4. A status message (`0x03`) goes out at the start, then ten more, one second apart, then one every 20 seconds.

Windows then makes a game controller of its own behind it, 045E:02FF, and lists that one in XInput.

### Bluetooth presets on a cable

A real Bluetooth controller becomes a wired one when you plug it in. The Pi does the same with a preset if its wired form takes the same values from PadForge (`CableModel` and `PresentsUsbModel` in `BoundaryHidMaestro.cs`). That holds for these:

| Preset | On the cable |
|---|---|
| **Xbox Series X\|S Controller (Bluetooth)** | **Xbox Series X\|S Controller (Model 1914)**, 045E:0B12 |
| **Xbox One S Controller (Bluetooth)** | **Xbox One S Controller (Model 1708)**, 045E:02EA |
| **Xbox Elite Series 2 Controller (Bluetooth)** and **Xbox Elite Series 2 Controller (Bluetooth, PID 0x0B22)** | **Xbox Elite Wireless Controller Series 2**, 045E:0B00 |
| **Nintendo Switch Pro Controller**, both Joy-Cons, and the N64, SNES and Genesis controllers for Nintendo Switch Online | Their USB forms |

In its Bluetooth form on a cable, an Xbox controller is a plain HID device to Windows, and XInput does not list it.

The others go on the cable in their Bluetooth form: **DualSense (PS5, Bluetooth, Launch Firmware)**, **DualSense (PS5, Bluetooth, Current Firmware)**, **DualSense Edge (PS5, Bluetooth)**, **DualShock 4 v2 (Bluetooth)**, **Xbox One S Controller (Bluetooth): Full** and the Bluetooth presets of the Amazon Luna and the Google Stadia. Each of these controllers has a wired preset as well, and that is the one to pick. The Bluetooth keyboards and mice and the **PlayStation 3 Blu-ray Remote** go out unchanged too, and have no wired preset.

## Serial numbers

Your computer tells two devices with the same IDs apart by the serial number. HIDMaestro makes it from a text such as this one:

```text
board:living-room-pi|padforge:slot0:Xbox
```

It holds the Pi's name, the virtual controller's place in the list of its type, counted from 0, and the type. For a keyboard or a mouse it holds the slot instead of the place. A SHA-256 hash turns the text into the number, `HM` and twelve hexadecimal digits.

Nothing is stored. The number is the same after a restart and with another preset, so your computer finds what it has saved for the controller. It is another one when the virtual controller moves to another place in the list, or when the Pi gets another name. If a virtual controller that still runs has the number of a place, a new one there gets the number of the first place that is free, until PadForge starts again.

The descriptor of a real DualSense names no serial number. HIDMaestro changes one byte of it to give it one. A preset that brings a serial number, such as **Steam Deck Controller (Composite)**, keeps it with other last digits. The MIDI device has none.

## How a report gets to your computer

In step 5 of each pass, PadForge hands every slot's result to its virtual controller. The preset decides in which form:

| Preset | What PadForge hands over | Who builds the report |
|---|---|---|
| Xbox | A state: buttons, D-pad, sticks and triggers as numbers from 0 to 1 | HIDMaestro |
| DualSense and DualShock 4, wired | A finished report | PadForge |
| DualShock 3, and the Bluetooth presets of PlayStation | A state with touchpad, motion and battery | HIDMaestro |
| Nintendo | A state with motion | HIDMaestro, for a Switch Pro Controller by its own protocol |
| Extended | A state | HIDMaestro |
| Extended with more than 32 buttons or more than one POV, and five presets with [a report of their own](#extended) | A finished report | PadForge |

`HMController` writes it to a block of shared memory and wakes the device's thread. A counter in the block tells the thread when it has read half of an old state and half of a new one. Then it reads again. If the bridge has a read open, the report answers it. If not, the report is kept for the next read, and a newer one takes its place. A keyboard and a mouse keep up to eight reports in order, so a short press is not lost.

HIDMaestro's call can wait up to 200 ms for a controller with a protocol of its own, such as the Switch Pro Controller. Those get a thread between the loop and HIDMaestro, so the loop does not wait with it (`HMaestroSubmitLane.cs`).

### Where the values stand

The numbers count bytes from the start of the report.

| | Xbox 360 | DualSense | DualShock 4 | **Custom** |
|---|---|---|---|---|
| Length | 20 | 64 | 64 | 16 |
| Start | `00 14` | `01` | `01` | `01` |
| Sticks | 6 to 13 | 1 to 4 | 1 to 4 | 1 to 8 |
| Triggers | 4, 5 | 5, 6 | 8, 9 | 9 to 12 |
| D-pad and buttons | 2, 3 | 8 to 10 | 5 to 7 | 13 to 15 |
| Gyroscope | | 16 to 21 | 13 to 18 | |
| Accelerometer | | 22 to 27 | 19 to 24 | |
| Clock | | 28 to 31, in 1/3 µs | 10, 11, in 16/3 µs | |
| Touchpad | | 33 to 40 | 33 to 42 | |
| Battery | | 53 | 30 | |

A stick has 16 bits for each axis on the Xbox 360 and in **Custom**, and 8 on the two from Sony. The Series controller sends the same values in Microsoft's message `0x20`, with triggers from 0 to 1,023.

The gyroscope counts 16 for each degree per second, and the accelerometer 8,192 for each g. The touchpad has 1,920 × 1,080 points on a DualSense and 1,920 × 943 on a DualShock 4. When PadForge does not know the battery level, it sends 100 percent. Bytes 42, 43 and 48 of a DualSense's report say what its triggers do. PadForge copies bytes 41 to 48 from the real DualSense on the slot, so a game can read them back.

### How often a report goes out

| Preset | When |
|---|---|
| Every PlayStation preset, and the five presets with a report of their own | On every pass, because each report has a new time or a new counter |
| Xbox 360, **Custom** | When something changed, and every 16 ms while nothing does |
| Xbox One, Elite and Series | On a clock of 4 ms, when something changed |
| Nintendo Switch Pro | On a clock of 15 ms, once a program has spoken to it |
| Keyboard and mouse | At each change |

PadForge makes 1,000 passes a second at most, unless you set [another rate](input-path.md#the-polling-rate). At a higher rate, a report with nothing new but its time or its counter waits until 0.75 ms after the one before (`EveryPassFrameGate.cs`). How many reports arrive depends on your computer, which asks at the period that the descriptor names. It asks a **DualSense (PS5): Full** every 4 ms, so it gets 250 reports a second.

The Switch Pro Controller sends nothing by itself. It waits for a command of Nintendo's protocol, and it sends motion only after a program has asked for it. A program that reads the controller's memory gets the calibration values from the preset.

When no controller of a slot is connected any more, PadForge hands over one report with everything at rest and then nothing. The wired presets of the DualSense and the DualShock 4 repeat that report every 4 ms, or every 1 ms for the DualSense Edge.

## What comes back

What your computer sends goes into a ring with 64 places. A thread looks into it every 8 ms and hands each report to `HMaestroVirtualController`.

| Preset | What your computer sends | What PadForge takes from it |
|---|---|---|
| Xbox One, Elite and Series | Command `0x09` with four levels from 0 to 100, a length, a pause and repeats | The levels of both triggers and both motors. They hold until the next command. |
| Xbox 360 | `00 08` and two levels from 0 to 255 | Both motors. It ignores the command for the ring of lights. |
| DualSense | Report `0x02`, 48 bytes | Motors, trigger effects and lights |
| DualShock 4 | Report `0x05`, 32 bytes | Motors and the light bar |
| Nintendo Switch Pro, the N64 and Joy-Con presets | Rumble in the reports `0x01` and `0x10` | Both motors, or the one that an N64 controller or a single Joy-Con has |
| DualShock 3, **Nintendo Switch 2 Pro Controller: Full**, **SInput Gamepad**, **Joypad-OS Steam Input Gamepad**, **Steam Deck Controller (Composite)** | Rumble in reports of their own | Both motors |
| Presets with force feedback | HID's force feedback reports | [Effects](#force-feedback) |
| A keyboard | One byte for its lights | Num Lock, Caps Lock and Scroll Lock, for the picture of the keyboard on the page |
| MIDI | MIDI messages | Nothing. The bridge drops them. |

The levels become the slot's four motor levels, and [Outputs to Devices](device-outputs-internals.md) follows them from there.

### What a game sends to a DualSense

| Bytes of report `0x02` | Content |
|---|---|
| 1, 2 | Flags that say which parts of the report count |
| 3, 4 | Right motor, left motor |
| 5 to 7 | Volume of headphones, speaker and microphone |
| 9 | Mute light |
| 11 to 21 | Effect of the right trigger |
| 22 to 32 | Effect of the left trigger |
| 44 | Player lights |
| 45 to 47 | Light bar: red, green, blue |

PadForge reads a report only at its full length, and drops one from a Bluetooth preset whose checksum is wrong. The motor levels count when their flags are set. Without those flags the report ends the rumble on a DualSense, and it changes nothing on a DualShock 4.

The report also goes to every real DualSense on the slot, with the trigger effects as the game wrote them. PadForge takes the color of the light bar out of it for a real DualShock 4 on the slot, and for the slot's keyboards, mice and other lit devices. The color that a game sends to a virtual DualShock 4 goes to those lit devices alone, and to no PlayStation controller.

The controller's own report `0x01` tells the game what its triggers do. Byte 48 holds the number of the effect that runs on each trigger: 1 for resistance, 2 for a weapon, 3 for vibration. The upper halves of bytes 42 and 43 say how far the pull has come in it, 42 for the right trigger and 43 for the left one. PadForge leaves these bytes at zero unless a real DualSense drives the controller, and HIDMaestro then fills them in (`TriggerEffects.cs`). In the presets for Bluetooth they stay zero.

A game asks a DualSense or a DualShock 4 for more than its buttons. HIDMaestro answers from a model file. For a DualSense these are the calibration of the motion sensors (`0x05`), a Bluetooth address that ends in the port number (`0x09`) and the firmware's version (`0x20`). A DualShock 4 has the same three under `0x02`, `0x12` and `0xA3`.

### Force feedback

A preset has force feedback when its report descriptor holds HID's block for it. **Custom** and **SideWinder Force Feedback 2 Joystick** have one, and the switch **Force Feedback** under [Extended](#extended) adds it to others. HIDMaestro's device gives out the places for the effects, 16 at once, and PadForge plays them.

| Report | Name | What PadForge does |
|---|---|---|
| `0x11` | Set Effect | Takes the kind, the duration, the gain and the direction |
| `0x12` | Set Envelope | Takes the fade in and the fade out, and plays them over the effect's own times |
| `0x13` | Set Condition | Takes a spring, damper, inertia or friction, for two axes |
| `0x14` | Set Periodic | Takes the strength and the period |
| `0x15` | Set Constant Force | Takes the strength and its sign |
| `0x16` | Set Ramp Force | Takes the two ends, and goes from one to the other over the effect's duration |
| `0x1A` | Effect Operation | Starts an effect, starts it alone, or stops it |
| `0x1B` | Block Free | Forgets the effect |
| `0x1C` | Device Control | Mutes, stops, resets, pauses |
| `0x1D` | Device Gain | Scales everything |

A wheel or a stick gets the strongest running force, with its strength and direction, and a running spring, damper or friction beside it. A controller with two motors gets all running effects added up, each shared between left and right by its direction. An effect with a duration ends by PadForge's clock, with no further message.

## The sound card of a DualSense

**DualSense (PS5): Full** has a configuration of 227 bytes with four interfaces:

| Interface | Content | Endpoint | Data |
|---|---|---|---|
| 0 | Volume and mute | | |
| 1 | Speaker | `0x01`, 392 bytes, every 1 ms | 48,000 Hz, 16 bits, 4 channels |
| 2 | Microphone | `0x82`, 196 bytes, every 1 ms | 48,000 Hz, 16 bits, 2 channels |
| 3 | HID | `0x84` and `0x03`, 64 bytes, every 4 ms | The reports |

Your computer takes the first three for a USB sound card. Channels 1 and 2 are the speaker, and channels 3 and 4 drive the two vibration motors. The sound endpoints are there only while your computer plays or records.

The DualSense Edge has the same card. **DualShock 4 v2 (CUH-ZCT2): Full** has 32,000 Hz stereo for a headset and a microphone with 16,000 Hz and one channel. [Sound Internals](sound-internals.md) says where the sound goes and where it comes from.

## Extended

With **Customize** on, you can change a preset of Extended: **Product String**, **VID**, **PID**, the number of **Sticks**, **Triggers**, **POVs** and **Buttons**, and **Force Feedback**. A name, a **VID** or a **PID** leaves the preset's report descriptor as it is. Once a count or **Force Feedback** differs from the preset's, PadForge builds a new one in this order: sticks, triggers, POVs, buttons, force feedback. `HMaestroProfileCatalog.SendsPlainReport` decides that. A controller that 7.0.0 saved with **Customize** on has `KeepsPresetReport` off and gets a new descriptor every time, until somebody picks a preset or clicks **Reset All**. HIDMaestro fills the buttons up to whole bytes, so 11 buttons become 16, of which 5 are never pressed. The widest layout has eight axes, four POVs and 128 buttons in 36 bytes, and one more byte for the report's ID with force feedback.

If a layout cannot be built, PadForge says so and presents the preset without your changes. Five presets keep a report of their own, whatever the numbers say, because PadForge builds it byte by byte: **SInput Gamepad**, **Steam Controller (2026)**, **Steam Controller (Composite)**, **Steam Controller (Wired)** and **Steam Deck Controller (Composite)**.

## Keyboard + Mouse and MIDI

A slot of the type Keyboard + Mouse has two devices. It has one when it is set to **Keyboard Only** or **Mouse Only**, or when the same model is picked for both halves. With nothing picked they are the **HP USB Keyboard** and the **ZOWIE Gaming Mouse**, and they join the cable once something is mapped to a key, a button or a movement. A model that you pick does not wait for a mapping.

A stick at its end moves the pointer 1,200 counts a second and the wheel 33 notches, before the slot's own speed settings. A keyboard sends key numbers and no characters, so the letter depends on the layout that your computer uses. Tell PadForge that layout on the card **Keyboard Layout** in **Settings**. There are 76, and it is the US one until you pick another.

The MIDI device belongs to the bridge. PadForge hands it packets of 4 bytes, one for each note or control change. When the device goes, PadForge waits 100 ms after the last message, so that a program on the computer can still read it.

## When a virtual controller comes and goes

A slot gets its virtual controller when it is turned on and one of its controllers is connected. No computer has to be there. `UpdateVirtualDevices` looks at this on every pass.

PadForge makes one at a time, on the thread pool, and keeps to the order of the list within a type. If a virtual controller higher in the list becomes ready later, the lower ones of its type leave and are made again after it. One waits 45 seconds at most for another above it.

On the Pi, `CreateOnPort` in `BoundaryHidMaestro.cs` goes through these steps:

1. It takes the lowest free port.
2. It makes the device with its descriptors and its serial number.
3. It opens the socket for the bridge.
4. It asks for a place on the cable. A device [that does not fit](usb-bridge-internals.md#a-controller-that-does-not-fit) is refused here.
5. It waits until the bridge has the device, 15 seconds at most.
6. It starts the controller's protocol and connects its sound.

If a step fails, everything before it is given back. PadForge tries again when you pick another type, preset, keyboard or mouse, when you turn the slot off and on, and when one of its controllers comes back. A device that did not fit also gets another try once the cable has room.

| What happens | What PadForge does |
|---|---|
| The slot's last connected controller goes | Sends one report with everything at rest. The virtual controller stays. |
| None comes back within the **Inactivity Timeout**, 60 seconds unless you change it | Takes the virtual controller away. At 0 it stays for good. |
| The slot is turned off or deleted, or its last controller is unassigned | Takes it away at once |
| You pick another type, preset, keyboard or mouse, or change a field under **Customize** | Makes it again |
| You move it within its list | Leaves the devices on the cable and feeds them from the other slots. Only where the presets differ are they made again. |
| The engine stops, or the program ends | Takes all of them away |

When a virtual controller of the type Xbox, PlayStation, Nintendo or Extended goes, those below it in the list of its type are made again too, so that the list has no gap. Settings and mappings stay in every case. Each time a device leaves or joins, all controllers go from your computer for about a second, because [one bridge serves the whole port](usb-bridge-internals.md#how-the-bridge-starts-and-stops).

## In the log

`sudo journalctl -u padforge-embedded | grep DIAG` shows PadForge's own lines. Slots count from 0 there.

| Line | Meaning |
|---|---|
| `VCTRACE slot=0 async create KICK type=Xbox` | PadForge starts to make a virtual controller. |
| `VCTRACE slot=0 async create RESULT vc=...` | It is done. `vc=null` means that nothing was made. |
| `VCTRACE slot=0 devices OFFLINE (grace begins, ...)` | The last controller has gone, and the timeout runs. |
| `VCGATE needCreate=1 ...` | Every 5 seconds while a slot waits, with the state of each waiting slot |
| `FFBANY idx=0 src=HidOutput rid=0x02 len=47 ...` | A report of another kind than the one before came from your computer, with its first 12 bytes |

## What has been tried

A Raspberry Pi 400 has presented the defaults of Xbox, PlayStation, Nintendo and Extended and the wired Xbox 360 controller to a computer with Windows 11, which read the presses and sent rumble or forces back. That computer also read the notes of the MIDI device, and a trigger effect that a test program there sent to the virtual DualSense reached a real one unchanged. The keys and movements of Keyboard + Mouse, the sound of a DualSense, and the presets for the DualShock 3 and 4, the Switch 2 Pro Controller, SInput and Valve's controllers have been read only by the Pi's own Linux in the computer's place. Most other presets have not been tried, and neither has a game console.

## Related pages

- [USB Bridge Internals](usb-bridge-internals.md): how the device gets to the cable.
- [Virtual Controllers](../features/virtual-controllers.md): the types and presets for the person who plays.
- [Outputs to Devices](device-outputs-internals.md): from the slot's levels to your real controller.
- [Sound Internals](sound-internals.md): the sound of a virtual DualSense.
- [Input Path](input-path.md): how a device at the Pi reaches PadForge's loop.

*Last updated for PadForge Embedded 7.1.0.*
