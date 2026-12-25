# Supported Devices

*Which controllers, wheels, keyboards and other devices the Pi reads, how each one connects, and what works on it.*

Connect your controller to the Pi and open **Devices** on [the page](../features/the-page.md). If the controller has a row there, the Pi reads it.

The Pi knows more than 2,000 devices by name. About half of them are [keyboards, mice and other devices with lights](#rgb-keyboards-mice-and-other-lit-devices). It carries the tables of PadForge for Windows, and [PadForge's list for Windows](https://padforge.org/docs/devices/supported/) has the names. From the [public list of controllers](../features/controller-database.md) the Pi takes the entries for Linux.

The tables here go by kind. A controller that is in none of them still gets a row on **Devices** if Linux reads it as a controller. Its buttons and axes then have numbers in place of names, and you can [give it a layout](../features/controller-database.md#find-a-mapping-and-guess-a-layout).

Few of these devices have been on a real Pi so far. [What has been tried](#what-has-been-tried) names them.

---

## How a device connects

| Way | For |
|---|---|
| A USB-A port of the Pi, with a cable or with the receiver that came with the device | Nearly everything on this page |
| Bluetooth | Controllers, keyboards, mice and some headphones. [Pair over Bluetooth](../guides/bluetooth.md) says which buttons to press. |
| A USB serial adapter | [Old joysticks and other devices](#serial-ports) with a serial plug |
| Your network | [A phone](../guides/web-controller.md), [the controllers of a PC](../guides/remote-link.md) and [two DJI remotes](#over-the-network) |

There is no driver to install. Only the [Novint Falcon](../features/novint-falcon.md#what-it-needs) needs a library that you download yourself.

Controllers on cables take their power from the Pi. [USB ports and hubs](raspberry-pi.md#usb-ports-and-hubs) says how many of them it can feed.

A gamepad is mapped when you assign it to a virtual controller. A wheel, a flight stick, an arcade stick, a guitar, a drum kit, a dance pad, a keyboard and a mouse start without mappings. [Map All](../features/mappings.md#3-map-all) asks for one input after the other and fills them in.

---

## Gamepads

Look under the system that your controller was made for. If it has a switch for several systems, the position of the switch counts. *Buttons* in these tables means the sticks, the triggers and the D-pad too.

### Xbox

| Controller | Connection | What works |
|---|---|---|
| Microsoft's Xbox One and Xbox Series controllers, the Elite models too | Cable, or [Bluetooth](../guides/bluetooth.md#xbox) if the controller has it | Buttons, rumble and the [motors in the triggers](../features/impulse-triggers.md) |
| Xbox Adaptive Controller | Cable or Bluetooth | Its buttons and what you plug into its jacks |
| Xbox One and Xbox Series controllers of other makers | Cable or their receiver | Buttons and rumble. The motors in the triggers stay still. |
| Xbox 360 controllers | Cable | Buttons and rumble |
| Wireless Xbox 360 controllers | Microsoft's wireless receiver, which takes four | Buttons and rumble. Guitars, drum kits, dance pads, wheels and the uDraw GameTablet come in this way too. |
| Controllers of the first Xbox | An adapter from their plug to USB | Buttons with their [pressure](../features/mappings.md#button-pressure), and rumble |
| Xbox 360 Big Button pads | Their receiver, which takes four | Buttons |

The back paddles of an Elite are buttons of their own only while the profile on the controller gives them no other job. An Elite Series 2 leaves them free while none of its three profile lights is on. The first Elite gives each paddle a job from the start. To change that, open Microsoft's Xbox Accessories app on a Windows PC and save a profile on the controller in which the paddles have no job.

The keys of a Chatpad have a row of their own on **Devices**. It works through Microsoft's wireless receiver. On a cable it needs a controller whose **Revision**, under **Details** on **Devices**, is `0x0110` or `0x0114`.

### PlayStation

| Controller | Connection | What works |
|---|---|---|
| DualSense, DualSense Edge | Cable or Bluetooth | Buttons, motion, touchpad, rumble and haptics, [trigger effects](../features/adaptive-triggers.md), [lights](../features/lighting.md) and [sound](../features/controller-audio.md). On an Edge the back buttons and the Fn buttons as well. |
| DualShock 4 | Cable, Bluetooth or Sony's USB wireless adapter | Buttons, motion, touchpad, rumble, light and sound. The first model has no sound on a cable. |
| DualShock 3 | Cable | Buttons with their pressure, motion and rumble. See [DualShock 3](dualshock-3.md). |
| PlayStation Navigation | Cable | Buttons. See [PlayStation Move](ps-move.md), which also has the way for a Move wand. |
| PS VR Aim Controller | Cable | Buttons, no motion |
| PlayStation 4 and 5 controllers of other makers | Cable, their receiver, or Bluetooth if they have it | Buttons, and what the controller itself reports of motion, touchpad, rumble and light |
| PlayStation 3 controllers of other makers | Cable or their receiver | Buttons. Some also report how hard you press and how you tilt them. Do not count on rumble. |

### Nintendo

| Controller | Connection | What works |
|---|---|---|
| Switch Pro Controller | Cable or Bluetooth | Buttons, motion and rumble. Over Bluetooth it also [reads NFC tags](../features/nfc-tags.md#switch-controllers-as-readers). |
| Joy-Con | Bluetooth, or a charging grip on a cable | Buttons, motion and rumble. A left and a right one together are one controller. The right one also reads NFC tags and a [Ring-Con](wii-controllers.md#ring-con). |
| The controllers of the NES, Famicom, SNES, N64 and Sega Genesis that Nintendo makes for the Switch | Bluetooth, or a cable if the controller has a port for it | Buttons |
| Switch 2 Pro Controller, GameCube controller for the Switch 2 | Cable, or [Bluetooth without pairing](../guides/bluetooth.md#controllers-that-connect-without-pairing) | Buttons, motion and rumble |
| Joy-Con 2 | Bluetooth without pairing | Buttons, motion, rumble and the [optical mouse](wii-controllers.md#joy-con-2-optical-mouse). Each half has a row of its own. |
| Switch controllers of other makers | Cable, their receiver, or Bluetooth if they have it | Buttons. Over Bluetooth motion and rumble too, if the controller has them. |
| Wii Remote with its extensions, Wii U Pro Controller, Balance Board | Mayflash DolphinBar, or Bluetooth with a [problem that is still open](wii-controllers.md#what-has-been-tried) | See [Wii Controllers](wii-controllers.md) |
| Poké Ball Plus | Bluetooth without pairing. Press its top button to wake it. | Buttons, no motion |

A GameCube controller needs [an adapter](#gamecube-adapters).

### Steam

| Controller | Connection | What works |
|---|---|---|
| Steam Controller of 2015 | Cable, its wireless adapter, or [Bluetooth](../guides/bluetooth.md#steam-controller) | Buttons, both trackpads and motion. It has no motors, so its trackpads play the rumble. |
| Steam Controller of 2026 | Cable, its wireless adapter, or Bluetooth | Buttons with the four on the back, both trackpads, motion, rumble, and the touch sensors in the sticks and the grips |
| HORI Wireless HORIPAD for Steam | Cable or Bluetooth | Buttons, motion, and the touch sensors in the sticks. No rumble. |

### Flydigi

Use the cable or the USB receiver. A Flydigi then has a row under its own name, with rumble and with its extra buttons. If the controller has a DInput mode, turn that on. In its Xbox mode it is an Xbox 360 controller to the Pi.

| Model | Motion | What else it has |
|---|---|---|
| Apex 4, Apex 5, Apex 6 Pro | Yes | Trigger effects, lights and a screen. See [Flydigi Apex Controllers](../features/flydigi-apex.md). |
| Apex 6 | Yes | |
| Apex 3 | On the cable only | |
| Apex 2 | No | |
| Vader 5 Pro, Vader 4 Pro | Yes | [Motors in the triggers](../features/impulse-triggers.md) |
| Vader 3 Pro, Vader 3 | Yes | |
| Vader 2 Pro | On the cable only | |
| Vader 2 | No | |
| Direwolf 4, Direwolf 3 | Yes | |

An Apex 5, an Apex 6, an Apex 6 Pro and a Vader 5 Pro have to let other programs use them. Open Flydigi's Space Station on a computer once and turn on *Allow third-party apps to take over mappings*. Until then the Pi sees an Xbox controller. An Apex 5 also needs firmware 7.0.3.1 or later, and a Vader 5 Pro 7.1.4.1 or later.

### 8BitDo

Most 8BitDo controllers can pose as several controllers. In D-input mode the Pi sees the 8BitDo controller itself, and the table is about that mode. In X-input mode it sees an Xbox controller, with rumble and without motion.

The way into D-input mode differs from model to model. A Pro 2 and a Pro 3 have a switch for it, and D is the place. An SN30 Pro starts in it when you turn it on with B and Start held together. The controller's manual has the way for the others.

| Model | What works in D-input mode |
|---|---|
| SN30 Pro, SF30 Pro, Pro 2, Pro 3 | Buttons, motion, rumble and battery. If motion and rumble are missing, update the controller's firmware. |
| Ultimate 2 | The same, from firmware 1.03 on |
| Ultimate 3 | Buttons, motion, rumble and battery |
| Ultimate 3C+ | Buttons, rumble and battery, no motion |
| Ultimate 2C | Buttons |
| Smaller and older ones, such as the Zero 2, Micro, M30, Lite 2 and Lite SE | Buttons |

### GameSir

| Model | Connection | What works |
|---|---|---|
| G7 Pro | Cable or its receiver | Buttons and rumble, as an Xbox controller |
| G7 Pro | Bluetooth | Buttons and rumble |
| G7 Pro 8K, Tarantula 8K | Cable or their receiver | Buttons with the extra ones, motion and rumble |
| G7 Pro 8K, Tarantula 8K | Bluetooth | Buttons and rumble |
| Others, such as the T4 Pro, T3, G3w and K1 FLUX | Cable, receiver or Bluetooth | Buttons. One that poses as an Xbox controller rumbles too. |

A Tarantula 8K whose **Revision** is `0x0229` or lower needs new firmware from GameSir first.

### Other makers

| Controller | Connection | What works |
|---|---|---|
| Google Stadia Controller | Cable, or Bluetooth after [Google's update](../guides/bluetooth.md#other-controllers-keyboards-and-mice) | Buttons and rumble |
| Amazon Luna Controller | Cable or Bluetooth | Buttons. Rumble over Bluetooth only. |
| NVIDIA SHIELD Controller | Cable, or Bluetooth if it has it | Buttons and rumble, and the touchpad of the first model |
| SteelSeries Nimbus | Bluetooth | Buttons, no rumble |
| Logitech F310, F510, F710 | Cable or its receiver | Buttons. The F510 and the F710 rumble. |
| ZUIKI EVOTOP | Cable, its receiver or Bluetooth | Buttons and rumble, and motion in its DInput mode |
| Controllers with SInput firmware, such as the ProGCC and the GC Ultimate | Cable, or Bluetooth if they have it | Whatever the controller reports: buttons, rumble, motion, touch and lights |

### Controllers of old consoles

The real ones come in through an adapter:

- [Bliss-Box](../features/bliss-box.md), which knows which controller is plugged into each port
- [Nintendo's GameCube adapter](#gamecube-adapters) and others like it
- Buffalo's [converter for PlayStation controllers](../features/force-feedback.md#playstation-pads-through-a-padix-converter)
- adapters by raphnet, Mayflash, HuiJia, Hyperkin, EMS, RetroUSB and Retrode. PadForge has a layout for many of them, for example for raphnet's Dual N64 to USB, its adapters for the GameCube and the NES, and Mayflash's for the Saturn.

New controllers in an old shape are gamepads too. PadForge has layouts for the S4 Pro, D6, Defender Pro and Brawler64 Pro by Retro Fighters, and for the controllers of THEC64, the Atari VCS, the Astro City Mini, the Egret II Mini and the Sega Genesis Mini.

Many cheap gamepads and PlayStation 2 adapters have a chip by DragonRise, PantherLord, GreenAsia or Zeroplus. Their buttons work and their motors stay still, because the Pi's Linux leaves out that part of its drivers.

---

## Racing wheels

The Pi reads the steering, the pedals and the buttons of every USB wheel that Linux knows as a controller. [Wheels](../features/wheel.md#supported-wheels) lists those that also take a game's force: by Logitech, Fanatec, Thrustmaster, Moza and other makers.

These older wheels take it as well, through drivers that the Pi's Linux has:

- Thrustmaster Motor Sport GT, Logitech WingMan Formula Force, AVB Mag Turbo Force and Top Shot Force Feedback Racing Wheel, ACT LABS Force RS, Saitek R440 Force Wheel, and Guillemot Race Leader and Force Feedback Racing Wheel, all with a USB plug
- Logitech Speed Force Wireless for the Wii, with its USB receiver

Pedals and a shifter with a USB plug of their own are rows of their own. Assign them to the same virtual controller as the wheel.

---

## Flight controls

A flight stick, a throttle, rudder pedals and a button box are read as axes, buttons and hats with numbers. Each device is a row of its own, and one virtual controller takes several of them.

- For a flight simulator, assign the device to an Extended controller. [Clone Device 1:1](../features/mappings.md#clone-device-11) then hands all its axes and buttons to your computer as they are.
- Linux passes on 79 buttons of one device at most. A panel or a stick with more loses the rest. The devices [further down](#specialty-and-legacy-controllers) that have a reader of their own keep all of theirs.
- The Logitech WingMan Force, the AVB Top Shot Pegasus and Guillemot's Jet Leader and Jet Leader 3D, with a USB plug, also play a game's force.
- A 3Dconnexion SpaceMouse has [a page of its own](spacemouse.md).

---

## Arcade sticks

The Pi reads USB sticks by HORI, Qanba, Mad Catz, Razer, NACON, PowerA, Venom, Hit Box and other makers. A stick with a switch for several systems shows up as a stick for the system that is set.

PadForge knows most of these as arcade sticks. Their inputs have numbers then, and you map them yourself. A stick that poses as a gamepad is mapped when you assign it.

---

## GameCube adapters

Nintendo's adapter for the Wii U and the Switch reads up to four GameCube controllers, each with a row of its own. Adapters by Mayflash and others with the same chips work the same way.

For rumble, plug in the adapter's second USB plug as well. On Nintendo's it is the gray one, and it brings the power for the motors. A WaveBird has no motor.

The Pi also has layouts for single-controller adapters by Cyber Gadget and HuiJia, and for PowerA's wired Switch controller in the GameCube shape.

---

## Specialty and legacy controllers

PadForge knows how to read each of these. Most of their inputs have numbers. **Test Inputs** on **Devices** shows which one moves.

### Plug in over USB

| Kind | Device | What the Pi reads |
|---|---|---|
| Light guns | Namco GunCon 2 | The aim and the buttons. It works only with a CRT. See [Light gun](../features/devices.md#light-gun). |
| | Top Shot Elite and Top Shot Fearmaster for the PlayStation 3 | Where the gun sees the two lights of its sensor bar, its sticks and its buttons |
| Trains | Taito's Densha de GO! controllers: Type 2, Shinkansen and Ryojohen | The brake as the left trigger, the power as the right one, and the buttons |
| | Multi Train Controller, Train Mascon | The lever as the left stick, the reverser as the right one |
| | ZUIKI MASCON for the Switch, MASCON PRO | The lever and the buttons |
| Cockpits | Steel Battalion controller | Its buttons, levers and pedals. The lamps stay off. |
| | CH Products Multi-Function Panel | 102 buttons |
| | NaturalPoint TrackIR 2 and TrackIR 3 | The place and the size of the largest dot, as three axes |
| Remotes | DJI RC | Both sticks and two dials, no buttons |
| | PhoenixRC adapter | 8 axes |
| Arcade boards | Namco USIO | Two Taiko drums or [four Tekken sticks](../features/devices.md#namco-usio-layout) |
| | Konami P3IO | Two dance pads |
| | Konami P4IO | 32 buttons |
| Music | Rock Band guitars and drums for the PlayStation 3, the Wii and the Xbox 360, and Guitar Hero's for the PlayStation 3 and the Xbox 360 | Frets, strum, whammy and pads |
| | Rock Band 3 Pro guitar for the PlayStation 3 or the Wii | The fret of each string, how hard you pluck it, the tilt and the buttons |
| | Rock Band 3 MIDI Pro Adapter for the PlayStation 3 or the Wii | The guitar or the drums that are plugged into it |
| | Guitar Hero Live guitar, through its receiver for the PlayStation 3, Wii U, PlayStation 4 or Xbox 360 | Frets, strum and whammy |
| | Dream Cheeky Roll-Up Drum Kit | 6 pads |
| | Creative Prodikeys | Its music keys |
| Boards and gloves | Tony Hawk RIDE and SHRED boards | The four infrared sensors, the tilt of the nose and of the tail, and the buttons. A board has a row only while it is on. |
| | uDraw GameTablet for the PlayStation 3 | The pen, the buttons and the accelerometer |
| | Gametrak | Both cords as six axes, 12 buttons and a hat |
| | P5 Glove | Five fingers as axes, and 4 buttons |
| Others | Ergodex DX1 | 52 buttons |
| | Microsoft SideWinder Game Voice | 8 buttons |
| | Intel Wireless Series base station | Up to eight gamepads |
| | Tacx T1904 and T1932 | Steering, wheel speed, cadence, heart rate and resistance, and 4 buttons. The brake stays off. |
| | Oculus Rift DK1 | The direction of the head as three axes, and its motion |
| | OCZ Neural Impulse Actuator | 1 axis |

### Bluetooth LE

The Pi connects to these by itself. [Controllers that connect without pairing](../guides/bluetooth.md#controllers-that-connect-without-pairing) has the rest.

| Device | What the Pi reads |
|---|---|
| Google Daydream controller | The touchpad as the left stick, the buttons and the motion. Pair it first. |
| Samsung Gear VR controller | The touchpad as the left stick, the buttons and the motion |
| Oculus Go controller | The touchpad as the left stick, and the buttons |
| Guitar Hero Live guitar for iOS | Frets, strum, and the whammy as the right stick |
| Zwift Play, Zwift Click | The buttons. A Zwift Ride and a Click v2 are not read. |
| Myo armband | Five hand poses as buttons, the turn of the arm as three axes, and the motion |

### Serial ports

The Pi reads old 3D mice, the Gravis Stinger, Logitech's WingMan Warrior and CyberMan, I-Force wheels and sticks, two kinds of remote controls for model aircraft, Kettler ergometers, Pony Canyon's train controls, and arcade boards with JVS and by Konami. Most have a serial plug and need a USB serial adapter. VRinsight panels and the DJI RC-N1, Mavic Mini, Phantom 2 and Phantom 3 remotes need only their USB cable. [Serial controllers](../features/devices.md#serial-controllers) has the list, the cables for the others and the steps.

### Over the network

The DJI RC and the DJI RC 2 send their sticks over your network, if they still have old firmware. See [DJI RC and RC 2](../features/devices.md#dji-rc-and-rc-2).

### Through another controller

- Guitars, drums, a turntable and two tablets plug into a [Wii Remote](wii-controllers.md#guitars-drums-and-other-extensions).
- A Ring-Con slides onto a [right Joy-Con](wii-controllers.md#ring-con).
- A controller that is paired to a phone comes through the [phone's browser](../guides/web-controller.md#browser-gamepad-a-controller-paired-to-the-phone).

### Keyboard protocol

The ION iCade cabinet is an arcade stick with eight buttons. A small Bluetooth pad in iCade mode becomes a controller once you press **Read as iCade Controller**. See [Pads in iCade mode](../features/devices.md#pads-in-icade-mode).

---

## RGB keyboards, mice and other lit devices

PadForge lights more than a thousand keyboards, mice, headsets, mousepads, monitors and light strips by Razer, Logitech, SteelSeries, Corsair, ASUS, Keychron and many other makers. They have to be plugged into the Pi or paired with it, and their makers' programs are not needed.

[What PadForge lights](../features/peripherals.md#what-padforge-lights) has them by maker. [PadForge's list for Windows](https://padforge.org/docs/devices/supported/) has the names of the models, laptops among them.

---

## Beyond gamepads

| Device | What the Pi reads | More |
|---|---|---|
| Keyboards, mice and media keys | Every key, every button, the wheel and the movement | [Devices](../features/devices.md#keyboards-mice-and-media-keys) |
| Analog keyboards | How far each key is down | [Analog Keyboards](../features/analog-keyboards.md#supported-keyboards) |
| Touchpads for computers, drawing tablets | Fingers and gestures, the pen and its pressure | [Touchpad](../features/touchpad.md#touchpads-that-you-plug-in) |
| 3Dconnexion SpaceMouse | All six directions of the cap | [SpaceMouse](spacemouse.md) |
| MIDI keyboards and controllers | Notes, knobs, faders and pitch bend | [MIDI Input](../features/midi-input.md) |
| NFC readers that follow the CCID standard, such as the ACR122U | Each tag as a button | [NFC Tags](../features/nfc-tags.md) |
| USB microphones | Phrases as buttons | [Voice Macros](../features/voice-macros.md) |
| Head trackers through OpenTrack | The pose of your head as six axes | [Head Tracking](../features/head-tracking.md) |
| Some Sony headphones | How your head turns | [Headset Head Tracking](../features/headset-motion.md) |
| Novint Falcon | The handle and its four buttons. It pushes back. | [Novint Falcon](../features/novint-falcon.md) |
| Logitech MX Master 4, iFeel Mouse and iFeel MouseMan | They play rumble | [Haptic mice](../features/force-feedback.md#haptic-mice-and-the-razer-sensa-row) |
| Bass shakers on a USB sound adapter | They play rumble as low tones | [Bass Shakers](../features/bass-shakers.md) |
| Logitech G13, G15, G19 and G510 | The keys beside the screen. The Pi draws on the screen. | [Keyboard Screens](../features/keyboard-screens.md) |

---

## What the Pi does not read

| Device | What to do |
|---|---|
| Xbox Wireless Adapter | Connect the controller with a cable or over Bluetooth. |
| DualShock 3 and Navigation controller over Bluetooth | Use the cable. |
| PlayStation Move wand | Bring it [through a PC](ps-move.md#a-move-wand-through-a-pc). |
| VR headsets with their controllers, and Windows Mixed Reality controllers | Run PadForge on the PC that they work with, and [link the PC to the Pi](../guides/remote-link.md). |
| Steam Deck and other handheld PCs, as a controller | Open the Pi's phone page in the handheld's browser and use [Browser Gamepad](../guides/web-controller.md#browser-gamepad-a-controller-paired-to-the-phone). |
| Guitar Hero Live guitar with its receiver for the Xbox One | The receivers for the other consoles work. |
| Keyboard of Rock Band 3 for the PlayStation 3 or the Wii | Leave its receiver out, and connect the keyboard's MIDI jack with a USB MIDI cable. |
| MOGA controllers in Mode A | Switch to Mode B, if the controller has it. |
| Zeemote JS1, Chainpus BGP100, the Phonejoy controllers of 2011 | There is no way. They use an old kind of Bluetooth connection that the Pi has no reader for. |
| Copies of the Xbox 360 wireless receiver that have the USB number `05C6:9244` | They get no row. Use a receiver by Microsoft. |

---

## What has been tried

Two real controllers have been on a Raspberry Pi 400: a DualSense, on its cable and over Bluetooth, and an Xbox Series X controller on a cable.

The devices in this table have been tried with a stand-in, a program that sends what the real device is documented to send.

| Kind | Tried with a stand-in |
|---|---|
| Xbox | Series and Elite controllers on a cable, a Series controller over Bluetooth, the Xbox 360 controller with a Chatpad, the Xbox 360 receiver, a controller of the first Xbox |
| PlayStation | DualShock 4, DualShock 3 on its cable |
| Nintendo | Switch Pro Controller, Joy-Con, Switch 2 Pro Controller, Joy-Con 2, GameCube controller for the Switch 2, Poké Ball Plus, Wii Remote with some of its extensions, Balance Board, DolphinBar |
| Other gamepads | Steam Controllers of 2015 and 2026, Flydigi's Apex 4, Apex 5 and Apex 6 Pro, a controller with SInput firmware |
| Wheels | Logitech G29, Thrustmaster T300RS, Fanatec CSL DD |
| Light guns and arcade | GunCon 2, Top Shot Elite, iCade, Namco USIO, Konami P3IO and P4IO |
| Flight and desk | Steel Battalion, SpaceMouse, TrackIR 2 and 3, CH Multi-Function Panel, Ergodex DX1, PhoenixRC adapter, Game Voice, Tacx T1904 and T1932, the DJI RC on its cable, the DJI RC and RC 2 over the network, and on a serial port a Gravis Stinger and an I-Force wheel and stick |
| Music | Guitar Hero Live receiver and iOS guitar, Rock Band 3 Pro guitar, Creative Prodikeys, MIDI keyboards |
| Keyboards and mice | A Wooting, a Ducky and a Razer keyboard, a Logitech G15 and G19 with their screens, media keys, a touchpad, a drawing tablet, a Logitech MX Master 4 and G502 X PLUS, an iFeel Mouse, a Corsair light strip |
| Others | Bliss-Box, Buffalo's PlayStation converter, Intel's base station, uDraw GameTablet, Tony Hawk board, Rift DK1, P5 Glove, Daydream, Gear VR, Oculus Go, Zwift Play and Click, Myo, Novint Falcon, NFC readers, microphones, a sound adapter for bass shakers, OpenTrack, Sony headphones |

Nobody has tried the other devices on this page on a Pi, neither a real one nor a stand-in. That goes for the GameCube adapters and for every controller by 8BitDo, GameSir, Google, Amazon, NVIDIA and SteelSeries.

---

## Related pages

- [Your First Controller](../start/first-controller.md): from a controller at the Pi to a game.
- [Pair over Bluetooth](../guides/bluetooth.md): which buttons to press on each controller.
- [Devices](../features/devices.md): the list on the page, and what each device sends.
- [Controller Database](../features/controller-database.md): when the buttons have numbers or are in the wrong places.
- [Raspberry Pi Boards](raspberry-pi.md): the ports, their power, and hubs.

---

*Last updated for PadForge Embedded 7.0.0.*
