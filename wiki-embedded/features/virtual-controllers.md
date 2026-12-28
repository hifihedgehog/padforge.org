# Virtual Controllers

*What your computer gets for each type of controller, what comes back from a game, and how to turn a controller into another product.*

![The page of a PlayStation controller. The list Preset is open at the top and shows the DualSense and DualSense Edge models](../images/virtual-controllers-preset.webp)

A virtual controller is what your computer finds at its end of the USB cable. The Pi answers there with the name and the USB numbers of a real product, so your computer loads the driver it already has. You install nothing on it.

Two choices decide which product that is. The first is the type: Xbox, PlayStation, Nintendo, Extended, Keyboard + Mouse or MIDI. You pick it when you [add a controller](controller-slots.md#add-a-controller), and a click on the picture of the type in the sidebar [changes it](controller-slots.md#changing-a-controllers-type) later. The second is **Preset** at the top of the controller's page, the exact model. A new controller comes with a preset, and you can leave it there.

The controller in your hands has no part in this. Any device can drive any type, and [Mappings](mappings.md) decides which of its buttons presses which button of the virtual controller.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-embedded-choose-what-the-pc-gets-poster.jpg"
       aria-label="Video: choose what your PC gets, with PadForge Embedded 7.0.0">
<source src="/assets/video/padforge-tutorial-embedded-choose-what-the-pc-gets.mp4" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-embedded-choose-what-the-pc-gets.vtt" default>
</video>
<figcaption>The types a controller can have, the three more under Add Controller, the presets, two controllers on one cable, and the line that names the preset that fits, shown in PadForge Embedded 7.0.0 in 1 minute 4 seconds. Filmed from the program's own page. The controllers and the PC in it are simulated. The narration is a generated voice, with English captions. <a href="/assets/video/padforge-tutorial-embedded-choose-what-the-pc-gets-transcript.txt">Read the transcript</a>.</figcaption>
</figure>

---

## Which type to take

| Type | What a new one is | What can come back | Motion | Touchpad | Battery |
|---|---|---|---|---|---|
| [Xbox](#xbox) | A wired Xbox Series controller | Rumble, trigger rumble | No | No | No |
| [PlayStation](#playstation) | A DualSense on its cable, with its sound card | Rumble, trigger effects, light bar, player lights, sound | Yes | Yes | Yes |
| [Nintendo](#nintendo) | A Switch Pro Controller on its cable | Rumble | Yes | No | Always full |
| [Extended](#extended) | A plain game controller with 2 sticks, 2 triggers, a hat and 16 buttons | Force feedback | Some Steam and SInput presets | Some Steam and SInput presets | SInput Gamepad |
| [Keyboard + Mouse](#keyboard-mouse) | A USB keyboard and a USB mouse | Num Lock, Caps Lock, Scroll Lock | No | No | No |
| [MIDI](#midi) | A MIDI input with the name PadForge MIDI 1 | Nothing | No | No | No |

- Take Xbox for a PC game if you know nothing else about the game. It has to be the only controller on the cable.
- Take PlayStation for a game that uses motion, the touchpad or trigger effects, and when several people play.
- Take Nintendo for games and emulators that expect the Switch layout.
- Take Extended for wheels, joysticks, pedals, button panels and anything else with its own number of controls.
- Take Keyboard + Mouse for a program that knows no controllers.
- Take MIDI for music software.

Many games for Windows look for controllers through XInput, which lists Xbox controllers and nothing else. Such a game does not react to the other types by itself. Steam translates them for its games when Steam Input is on for the controller.

PadForge has a seventh type, **VR**. It works with SteamVR on the PC that runs PadForge, so the Pi shows it in gray with the words **Needs SteamVR.**, and you cannot pick it. PadForge's own page [VR Controllers](https://padforge.org/docs/features/vr-controllers/) describes it.

---

## Xbox

Your computer gets a wired Xbox controller. Windows loads its own Xbox driver for it and lists it in XInput.

A new controller has the preset Xbox Series X|S Controller (Bluetooth). On the cable it is the wired model of that controller, for the reason [given below](#bluetooth-in-a-presets-name).

!!! warning "One Xbox controller fills the cable"
    While an Xbox controller is there, no second controller, keyboard, mouse or MIDI port fits beside it. If you add one, PadForge keeps it off the cable and says so on its page. For two or more players take PlayStation or Nintendo controllers.

### Xbox presets

| Presets | What your computer gets |
|---|---|
| Xbox Series X\|S Controller (Bluetooth), Xbox Series X\|S Controller (Model 1914) | The wired Xbox Series controller. These two alone have a **Share** button. |
| Xbox One S Controller (Bluetooth), Xbox One S Controller (Model 1708), Xbox One S Controller (Model 1708): Full | The wired Xbox One S controller |
| Xbox One Controller (Original, Model 1537), Xbox One Controller (Rev 1, Model 1697) | The two Xbox One controllers before it |
| Xbox Elite Wireless Controller Series 1 | The first Elite controller |
| Xbox Elite Wireless Controller Series 2, Xbox Elite Series 2 Controller (Bluetooth), Xbox Elite Series 2 Controller (Bluetooth, PID 0x0B22) | The second Elite controller, wired |
| Xbox Adaptive Controller | The Xbox Adaptive Controller |
| Xbox 360 Controller (Wired), Xbox 360 Controller Type 2 | The wired Xbox 360 controller |
| Xbox 360 Arcade Stick, Xbox 360 Dance Pad, Xbox 360 Flight Stick, Xbox 360 Guitar Controller v1 and v2, Xbox 360 Racing Wheel v1 and v2 | A wired Xbox 360 controller that tells the game which kind it is. Take one for a game that asks for a guitar or a dance pad. |
| Xbox One S Controller (Bluetooth): Full | The Xbox One S controller as it is over Bluetooth. Your computer takes it for a plain game controller and not for an Xbox one. |

Change the preset only when something asks for it. If an older game does not react to the Series controller, try Xbox 360 Controller (Wired).

### Buttons of an Xbox controller

The rows in **Mappings** are **A**, **B**, **X**, **Y**, **Left Shoulder**, **Right Shoulder**, **Back**, **Start**, **Guide**, the two stick clicks, the D-pad, the two triggers and the two sticks. The two Series presets add **Share**. PadForge maps it by itself from the Share button of an Xbox controller, the microphone button of a DualSense or the Capture button of a Switch controller.

The Elite presets have no rows for paddles. The paddles of a real Elite controller can press any other row, as long as [no profile on the controller gives them a job](../devices/supported.md#xbox).

### What a game sends to an Xbox controller

Rumble goes to every device that drives the controller and has motors. A DualSense or a Switch Pro Controller in your hands rumbles in an Xbox game as well.

An Xbox One, Elite or Series preset also takes rumble for the triggers. [Impulse Triggers](impulse-triggers.md#where-trigger-rumble-comes-from) says which games send it and which controllers play it. The Xbox 360 presets have the two main motors and no more.

A real Xbox controller has no motion sensor and no touchpad, so a game gets neither from this type. An emulator can get the motion of your controller over the network, from the [Motion Server](motion-server.md).

### Settings of an Xbox controller

- **Layout** stands beside **Preset** while a wired Xbox 360 preset is picked. See [The layout of a wired Xbox 360 controller](#the-layout-of-a-wired-xbox-360-controller).
- [**SOCD**](mappings.md#socd-cleaning) under the picture decides what the game sees when you press left and right at once.
- [**Keep Controller Awake**](mappings.md#keep-controller-awake) under the picture holds a stick a little to one side, for games that turn to the mouse and keyboard as soon as one of them moves.

---

## PlayStation

Your computer gets a PlayStation controller on its cable. A new one has the preset DualSense (PS5): Full, which is a DualSense with its speaker, its headset jack and its microphone. Windows loads its own drivers for the controller and for the sound card.

This type carries the most. A game can read your motion and your touchpad, and it can send rumble, trigger effects, light and sound.

XInput does not list a PlayStation controller. Games with PlayStation support read it directly.

### PlayStation presets

| Preset | What your computer gets | Sound card |
|---|---|---|
| DualSense (PS5): Full | The controller of the PlayStation 5. A new controller has this preset. | Yes |
| DualSense (PS5) | The same controller without the sound card | No |
| DualSense Edge (PS5): Full | The DualSense Edge, with rows for its two back buttons and its two Fn buttons | Yes |
| DualSense Edge (PS5) | The same without the sound card | No |
| DualShock 4 v2 (CUH-ZCT2): Full | The second model of the PlayStation 4's controller | Yes |
| DualShock 4 v2 (CUH-ZCT2) | The same without the sound card | No |
| DualShock 4 v1 (CUH-ZCT1) | The first model of the PlayStation 4's controller | No |
| DualShock 4 v1 (Console Pairing) | The first model with more of its data blocks. It does not answer a console's check either. See [Game consoles](#game-consoles). | No |
| DualShock 3 (SIXAXIS): Full | The controller of the PlayStation 3, in the form it has on a Windows PC with Sony's driver. The emulators RPCS3 and PCSX2 read the pressure of its buttons in this form. | No |
| DualShock 3 (SIXAXIS) | The same controller in the form it has on its cable. Linux does not take this one for a DualShock 3. | No |
| DualSense (PS5, Bluetooth, Current Firmware), DualSense (PS5, Bluetooth, Launch Firmware), DualSense Edge (PS5, Bluetooth), DualShock 4 v2 (Bluetooth) | The controller with the reports it sends over Bluetooth. A game does not expect them on a cable, so take a preset without Bluetooth in its name. | No |

### Buttons of a PlayStation controller

The rows have the shapes ✕, ○, □ and △, then **L1**, **R1**, **L2**, **R2**, **L3**, **R3**, **Share**, **Options**, **PS**, the D-pad, the two sticks, the touchpad and the motion rows. Three groups of presets differ:

| Presets | What is different |
|---|---|
| DualSense and DualSense Edge | A row **Mute** for the microphone button |
| DualSense Edge | The rows **Left Back Button**, **Right Back Button**, **Left Fn** and **Right Fn** |
| DualShock 3 | **Select** and **Start** in the place of **Share** and **Options**, ten [pressure rows](mappings.md#button-pressure), and no touchpad |

PadForge fills these rows by itself when the controller you assign has the same buttons.

### What a game sends to a PlayStation controller

| From the game | Where it goes |
|---|---|
| Rumble | To every device that drives the controller and has motors |
| Trigger effects, with a DualSense preset | To a real DualSense or DualSense Edge, as the game made them. A Flydigi Apex and a Steam Controller of 2026 play them as [Adaptive Triggers](adaptive-triggers.md#when-the-card-shows) says. The trigger motors of an Xbox controller can play the vibrations among them. See [Translate Adaptive Trigger Vibrations](impulse-triggers.md#translate-adaptive-trigger-vibrations). |
| The color of the light bar | With a DualSense preset to a real DualSense, DualSense Edge or DualShock 4, and to mice, keyboards and other lit devices. With a DualShock 4 preset only to those other lit devices. See [Lighting](lighting.md#priority-chain). |
| Player lights and the light of the microphone button, with a DualSense preset | To a real DualSense or DualSense Edge |
| Sound and haptics, with a preset that has a sound card | To your controller's speaker or headset jack, and to its motors. See [Controller Audio](controller-audio.md#the-computers-sound). |

A DualShock 3 has a strong motor with steps and a weak one that is either on or off. Its presets pass on the rumble the same way.

### Motion, touchpad and battery of a PlayStation controller

If your device has a gyro, PadForge maps its motion to the rows **Motion Gyro** and **Motion Accelerometer**, and the game gets it. **Motion Passthrough** on the **Gyro** card, under **Motion & Touch**, decides what that is: **Raw**, the calibrated motion and nothing more, or **Tuned**, the motion after your own gyro settings. See [Gyro](../guides/gyro.md#motion-passthrough). A device without a gyro can turn the controller with a stick, through the rows [Motion Pitch, Yaw and Roll](mappings.md#motion-pitch-yaw-and-roll). A real DualShock 3 reads only one of the three turns, so its presets carry that turn and the accelerometer.

The touchpad takes two fingers and the click. From a controller with a touchpad they are mapped by themselves. See [Touchpad](touchpad.md).

The battery is that of the first connected device that reports one, with its level and whether it charges. A DualShock 3 preset says only that the battery charges or that it is full, as a real one does on its cable. If no device reports a level, the game reads 100 percent.

### Settings of a PlayStation controller

Under the picture are [**SOCD**](mappings.md#socd-cleaning) and [**Keep Controller Awake**](mappings.md#keep-controller-awake).

### Limits of a PlayStation controller

- The presets with a sound card add a speaker and a microphone to your computer's lists. If Windows moves its sound to the controller, pick your speakers again in its sound settings, or take DualSense (PS5).
- DualSense (PS5): Full and DualSense Edge (PS5): Full run at a higher USB speed than nearly all other presets. Up to three of them share the cable, and no other virtual controller fits beside them. If you want a PlayStation controller beside another type, take DualSense (PS5).

---

## Nintendo

Your computer gets the Pro Controller of the Switch or of the Switch 2, on its cable. A new one has the preset Nintendo Switch Pro Controller.

!!! note "It waits for a program that knows it"
    A Switch Pro Controller sends nothing until a program speaks Nintendo's language with it. Steam does, and so do emulators and the many games built on the SDL library. The window **Game Controllers** of Windows does not. A controller that stays still there is not broken.

### Nintendo presets

| Preset | When it starts to send | Motion | Rumble |
|---|---|---|---|
| Nintendo Switch Pro Controller | When a program speaks to it | Yes | Yes |
| Nintendo Switch Pro Controller (USB) | The same. On the cable these two are one and the same controller. | Yes | Yes |
| Nintendo Switch 2 Pro Controller | At once | No | No |
| Nintendo Switch 2 Pro Controller: Full | When Steam or a game with a recent SDL starts it | Yes | Yes |

Nintendo Switch 2 Pro Controller: Full has to be the only controller on the cable, like an Xbox controller. The other three share it.

### Buttons of a Nintendo controller

The rows are **B**, **A**, **Y**, **X**, **L**, **R**, **ZL**, **ZR**, **Minus**, **Plus**, **Home**, **Capture**, the two stick clicks, the D-pad, the two sticks and the motion rows. The Switch 2 presets add **C**, **GL** and **GR**.

PadForge maps the four face buttons by their place. The bottom button of your controller presses **B**, which is at the bottom of a Switch controller. **ZL** and **ZR** are buttons and not axes. A trigger presses them at its first touch, unless you [set another point](mappings.md#nintendo-virtual-controllers).

### What a game sends to a Nintendo controller

Rumble goes to every device that drives the controller and has motors. The table above names the preset without it.

### Motion and battery of a Nintendo controller

Motion works as on a [PlayStation controller](#motion-touchpad-and-battery-of-a-playstation-controller), with the same rows and the same **Motion Passthrough**. The plain Nintendo Switch 2 Pro Controller has no room for motion in its report. A note in its motion rows says so when you open one.

The battery is not passed on. A game always reads a full one from a Switch Pro Controller.

### Settings of a Nintendo controller

[**SOCD**](mappings.md#socd-cleaning) under the picture offers the buttons with their Nintendo names.

---

## Extended

An Extended controller is any other game controller: a wheel, a joystick, pedals, an arcade panel, a retro pad, one of Valve's controllers, or one that you design yourself.

A new one has the preset **Custom**. Your computer lists it as PadForge Game Controller, with two sticks, two triggers, one hat, 16 buttons and force feedback. In Windows it stands in the window **Game Controllers**, and games find it through DirectInput, the part of Windows for joysticks and wheels. XInput does not list it.

### Extended presets

There are 102 presets besides **Custom**. The list on the page is sorted by name.

??? info "All presets, by kind"
    | Kind | Presets |
    |---|---|
    | Racing wheels | Logitech Driving Force, Logitech Driving Force GT, Logitech Driving Force Pro, Logitech Formula Vibration Feedback Wheel, Logitech G PRO Racing Wheel (PlayStation), Logitech G PRO Racing Wheel (Xbox), Logitech G25 Racing Wheel, Logitech G27 Racing Wheel, Logitech G29 Driving Force Racing Wheel, Logitech G29 Driving Force Racing Wheel (PS4 mode), Logitech G920 Driving Force Racing Wheel, Logitech G923 Racing Wheel (PlayStation), Logitech G923 Racing Wheel (Xbox), Logitech GT Force (WingMan FFG), Logitech MOMO Racing (Black), Logitech MOMO Racing Force (Red), Logitech Speed Force Wireless (Wii), Logitech WingMan Formula GP, PXN VD6 WAS Bundle Racing Wheel, SteelSeries SRW-S1 Steering Wheel, Thrustmaster T150 Racing Wheel, Thrustmaster T248 Racing Wheel, Thrustmaster T300RS (PS3 Advanced/F1 Mode), Thrustmaster T300RS (PS3 Normal Mode), Thrustmaster T300RS Racing Wheel, Thrustmaster T500 RS Racing Wheel, Thrustmaster T80 Racing Wheel, Thrustmaster TS-PC Racer, Thrustmaster TS-XW Racer, Thrustmaster TX Racing Wheel (Xbox) |
    | Pedals, shifter, handbrake | Fanatec ClubSport Handbrake V1.5, Heusinkveld Ultimate Pedals, Thrustmaster T-Rudder Pedals, Thrustmaster TH8A Gear Shifter, VRS DirectForce Pro Pedals |
    | Flight and model aircraft | PhoenixRC 8-Axis Flight Controller, Saitek X52 Flight Control System, SideWinder Force Feedback 2 Joystick, Thrustmaster T.16000M Joystick, Thrustmaster T.Flight HOTAS 4, Thrustmaster T.Flight HOTAS One, VRC-2 Car/Flight Controller |
    | Valve and SInput | Steam Controller (2026), Steam Controller (Composite), Steam Controller (Wired), Steam Deck Controller, Steam Deck Controller (Composite), SInput Gamepad, Joypad-OS Steam Input Gamepad |
    | More from Nintendo | N64, SNES and Sega Genesis Controller (Nintendo Switch Online), each also as (USB), Nintendo Switch Joy-Con (L), Nintendo Switch Joy-Con (R), Nintendo Switch Joy-Con Charging Grip, the same with Joy-Con (L) or with Joy-Con (R), GameCube Controller Adapter (HID), Joypad-OS GameCube Adapter (HID) |
    | More from Sony | PlayStation 3 Blu-ray Remote, PlayStation Classic Controller, PlayStation Move Motion Controller |
    | Other gamepads | Amazon Luna Controller (Bluetooth LE), Amazon Luna Controller (USB), BigBen Game Pad for PS3, Flydigi Vader 4 Pro, Google Stadia Controller (Bluetooth), Google Stadia Controller (USB), HORI POKKEN Controller (Switch), HORIPAD for Nintendo Switch, HORIPAD Steam Controller, Logitech Gamepad F310, Logitech Wireless Gamepad F710, P5 General (PS5-compatible Activtor), PS3-compatible Alt Gamepad (GP2040-CE), Razer Panthera (PS4 Mode), Razer Wolverine V3 Pro (Wired), ShanWan/Gioteck PS3 Wireless Controller |
    | Retro pads and adapters | DaemonBite NES Controller Adapter, DaemonBite Sega Genesis/Saturn Controller Adapter, DaemonBite SNES Controller Adapter, HORI PC Engine Mini Pad, iBuffalo Classic USB SNES Gamepad, Retrolink/DragonRise SNES USB Controller, Sega Astro City Mini Controller, Sega Mega Drive Mini Gamepad, SNK Neo Geo Mini Controller, Taito Egret II Mini Controller |
    | Plain pads and maker boards | Adafruit CircuitPython Standard Gamepad, DragonRise DVTech JS19 Gamepad, DragonRise Generic Gamepad (PC TWIN SHOCK), DragonRise PC TWIN SHOCK Gamepad, Generic DirectInput USB Gamepad, Joypad-OS Generic HID Gamepad, Joypad-OS XAC-compatible Gamepad, MPG/FeralAI HID Gamepad (Hori FC Clone), NicoHood Arduino HID Gamepad (Generic), TinyUSB Generic Gamepad (RP2040/ESP32), TinyUSB Standard Gamepad (No Report ID) |

Wheel bases by Fanatec, MOZA and Simucube and sticks by VKB and Virpil are not among them, because PadForge has no description of their USB side. If you own such a device, you can [make a preset from it](#presets-of-your-own).

### The Extended Controller card

![The Extended Controller card with Customize on: Product String, VID, PID, the counts of sticks, triggers, POVs and buttons, and the switch Force Feedback](../images/virtual-controllers-extended.webp)

The card stands under the picture. With it you design a controller, or change the name and the numbers of a product.

| Setting | What it does | Range | With Custom |
|---|---|---|---|
| **Customize** | Turns the rows below on. While it is off, your computer gets the preset as it is. | | On |
| **Product String** | The name that your computer reads | | PadForge Game Controller |
| **VID**, **PID** | The USB numbers of the maker and the product. They are hexadecimal, with or without 0x. A field that holds no such number keeps the preset's own. | 0x0001 to 0xFFFF | 0xBEEF, 0xF000 |
| **Sticks** | How many sticks, with two axes each | 0 to 4 | 2 |
| **Triggers** | How many triggers, with one axis each | 0 to 8 | 2 |
| **POVs** | How many hats, with four directions each | 0 to 4 | 1 |
| **Buttons** | How many buttons. Your computer sees them in steps of 8, so 10 read as 16. | 0 to 128 | 16 |
| **Force Feedback** | Tells games that the controller can play forces | | On |

Sticks and triggers share eight axes. Three sticks and two triggers fit. For a fourth stick, set **Triggers** to 0 first. A number that does not fit is cut, and the field shows what PadForge took.

A field counts when you press Enter or leave it. A new number of **Sticks** or **Triggers** puts the deadzones of the device under **Driven by** back to their defaults. The arrow beside a row puts that row back. **Reset All** puts back the name, the USB numbers, the counts and the **Force Feedback** of the preset.

The rows in **Mappings** follow the counts: **Stick 1 X**, **Trigger 1**, **Button 1** and so on. In Windows, stick 1 of **Custom** is X and Y, stick 2 is Z and Z rotation, and the two triggers are X rotation and Y rotation. When you assign a gamepad, PadForge fills the rows in order.

On the preset of a wheel, **Stick 1 X** turns the wheel, **Trigger 1** is the accelerator, **Trigger 2** the brake and **Trigger 3** the clutch, if the wheel has one. Each pedal of a pedal set has a trigger row too, and a rudder has the X row of a stick. A gamepad accelerates with its right trigger and brakes with its left one, and it works no clutch.

### A product's own layout and the plain one

The preset of a product brings the layout that its maker built: its axes and buttons, their order and their steps. A game that knows a wheel or a joystick by its USB numbers expects that layout. A name, a **VID** or a **PID** of your own leaves it as it is.

Change a count or the switch **Force Feedback**, and PadForge builds the controller from the numbers on the card. Your computer still reads the name and the USB numbers of the product, but the axes and buttons have PadForge's plain order now, and a game that knows the product can misread them. Put the numbers back or click **Reset All**, and the product's own layout is back.

On many real steering wheels a pedal that nobody presses is at its highest value, and so is the throttle of some flight sticks. The virtual one counts the same way. In the plain layout a released pedal is at its lowest value.

A controller that you made with version 7.0.0 keeps what it had:

- With **Customize** on it has the plain layout. **Reset All** gives it the product's own, and so does picking a preset.
- A wheel or a flight stick with **Customize** off keeps its old direction. Pick another preset and then its own again, and it counts as the real one does.

SInput Gamepad and the Steam presets keep their own layout whatever the card says. Only Steam Deck Controller, the entry without (Composite), can get the plain one.

### Force feedback of an Extended controller

With force feedback, a game finds a controller that plays forces on two axes. It can send constant forces, ramps, vibrations and conditions such as a spring or a damper. A wheel or a joystick with force feedback that drives this controller plays them as forces. A gamepad rumbles in their place. See [Wheel](wheel.md) and [Force Feedback](force-feedback.md).

Two presets have it: **Custom**, which a new Extended controller has, and SideWinder Force Feedback 2 Joystick. The real wheels among the presets use languages of their makers for their forces, and PadForge does not read those. The switch **Force Feedback** on the card shows what the preset has. If you want forces, take **Custom**. You can also turn **Force Feedback** on for another preset, which then gets [the plain layout](#a-products-own-layout-and-the-plain-one).

### Presets of your own

**Controller Presets…** on the card opens a window for the presets that you add.

- **Import from a Connected Device** lists the devices at the Pi that describe their own layout, as most controllers, keyboards and mice do. Pick one and click **Import**. The window closes, and the controller has the new preset. You can then unplug the device.
- **Import from File…** reads a preset that somebody exported, a file that ends in .json. The controller has it when you close the window.
- **Imported** lists what you added. **Export…** saves a preset as a file. **Delete** removes it, and every controller that used it goes back to **Custom**.

In the list **Preset** such a name ends in (User Generated). If PadForge cannot use a file, the window says why, for example "This preset has no HID descriptor, so no controller can be made from it."

**Clone Device 1:1** on the same card copies the layout of a device and maps each of its inputs to the same number. It keeps the name on the card. [Mappings](mappings.md#clone-device-11) shows the steps.

### Steam and SInput presets

Steam and games with SDL know these controllers by name. All but the last have named rows, and [Mappings](mappings.md#valve-profiles-carry-lettered-rows) lists them.

| Preset | Motion and trackpads | Good to know |
|---|---|---|
| Steam Deck Controller (Composite) | Yes | It has to be the only controller on the cable. Rumble comes back. |
| Steam Deck Controller | No | A plain gamepad with the USB numbers of a Steam Deck. It has no rows for trackpads, and its motion rows reach no game. |
| Steam Controller (Composite), Steam Controller (Wired) | Yes | The model of 2015. Take the one with (Composite), which is the complete controller. Programs with SDL read no other. No rumble comes back. |
| Steam Controller (2026) | Yes | No rumble comes back. |
| SInput Gamepad | Yes | Rumble comes back, and the game sees the battery of your device. |
| Joypad-OS Steam Input Gamepad | No | Its rows have numbers. Rumble comes back. Leave its counts and **Force Feedback** as they are, or programs do not know it. |

### Nintendo presets among the Extended ones

The N64, SNES, Sega Genesis and Joy-Con presets wait for a program that speaks Nintendo's language, like the [Switch Pro Controller](#nintendo). Rumble comes back from the N64 and Joy-Con presets. The real SNES and Sega Genesis controllers have no motors.

### Settings of an Extended controller

Under the picture are the **Extended Controller** card and [**SOCD**](mappings.md#socd-cleaning), which counts numbered buttons from 0, so that 0 is **Button 1**.

---

## Keyboard + Mouse

Your computer gets a USB keyboard and a USB mouse. The keyboard is an HP USB Keyboard with every ordinary key and six keys at once. The mouse is a ZOWIE Gaming Mouse with five buttons and a wheel. You can put [other models](#keyboard-and-mouse-models) in their place.

PadForge maps nothing by itself here. The keyboard and the mouse join the cable once at least one row has a source. A model that you picked yourself needs no row for that. [Mappings](mappings.md#keyboard-and-mouse-rows) says what to put on which row.

**Input Surfaces** stands at the top of the page in the place of **Preset**:

| Choice | What is on the cable |
|---|---|
| **Keyboard + Mouse** | Both |
| **Keyboard Only** | The keyboard. The mouse rows disappear and keep their mappings. |
| **Mouse Only** | The mouse. The keyboard rows disappear and keep their mappings. |

### Keyboard and mouse models

![The part Types Through under the picture of the keyboard and the mouse, with its lists Keyboard and Mouse and the tags of the picked models](../images/virtual-controllers-keyboard-mouse.webp)

**Types Through** under the picture has the lists **Keyboard** and **Mouse**. **Default** is the plain pair above. **Same Device as the Mouse** and **Same Device as the Keyboard** put both halves on one model that has both, such as a wireless receiver.

Tags beside each list say what the model can do:

| Tag | What it means |
|---|---|
| **Keys at Once: Any** or a number | How many keys can be down together. A key beyond the number waits until another one is released. |
| **Lock Lights** | Your computer can set Num Lock, Caps Lock and Scroll Lock on it. The picture on the page shows the three lights. |
| **Media Keys** | It has keys for volume, playback and the like. |
| **Buttons** with a number | How many mouse buttons it has |
| **Wheel**, **Tilt Wheel** | It scrolls up and down, or also sideways. |

Pick a model with **Media Keys** if you want a button for the volume of your computer, and one with **Tilt Wheel** for the row **Scroll Horizontal**. The rows that a model cannot send disappear from the table. The arrow beside a list goes back to **Default**.

??? info "All 51 keyboards"
    8BitDo Retro Mechanical Keyboard, Apple Keyboard A1243, Apple Magic Keyboard A1644 (USB), Apple Magic Keyboard with Touch ID and Numeric Keypad (USB), Apple Wireless Keyboard (Bluetooth), Cherry G83 (RS 6000), Cherry KC 6000 Slim, Cherry Strait 3.0, Cooler Master CK352, Corsair K55 RGB PRO XT, Corsair K70 RGB MK.2 Low Profile, Corsair K70 RGB RAPIDFIRE, Corsair K95 RGB Platinum XT, Corsair STRAFE RGB, DREVO BladeMaster TE, Ducky DK2108, GamaKay LK67, Genius Imperator, Glorious GMMK Pro, HHKB Classic, HHKB Professional (Topre), HHKB Professional JP, HHKB Studio (Bluetooth), HP USB Keyboard, HyperX Alloy Elite RGB, Keychron Q6, Lenovo ThinkPad Compact Bluetooth Keyboard with TrackPoint, Lenovo Ultraslim Wireless Combo (keyboard), Logitech Bolt Receiver (keyboard), Logitech G710, Logitech G810, Logitech G815, Logitech Unifying Receiver (keyboard), Logitech USB Receiver C52E (keyboard), Microsoft Designer Keyboard (Bluetooth), Microsoft Natural Ergonomic Keyboard 4000, Microsoft Wired Keyboard 600, Obins Anne Pro 2, Raspberry Pi 400 Keyboard, Razer BlackWidow V3 Mini, Razer BlackWidow V4 Pro, Razer BlackWidow V4 X, Razer Cynosa Chroma Pro, Razer DeathStalker V2 Pro, Razer Huntsman V3 Pro, Razer Ornata V3, Razer Pro Type Ultra, Topre Realforce 108 US, Topre Realforce RGB, Truly Ergonomic CLEAVE, Varmilo MA109C

??? info "All 52 mice"
    Apple Pro Mouse, ASUS ROG Gladius, ASUS ROG Spatha, Corsair Harpoon RGB Wireless, Corsair M65 RGB Ultra, Corsair Scimitar RGB Elite, Dell MS116, Genius Gila, HyperX Pulsefire Dart (cable), HyperX Pulsefire Dart (receiver), Kensington Slimblade Trackball, Logitech Bolt Receiver (mouse), Logitech G403 HERO, Logitech G5, Logitech G500s, Logitech G502 HERO, Logitech G502 X, Logitech G903 LIGHTSPEED, Logitech Gaming Mouse G502, Logitech M557 (Bluetooth), Logitech MX Anywhere 3S (Bluetooth), Logitech MX Master 3S (Bluetooth), Logitech MX510, Logitech MX518, Logitech Unifying Receiver (mouse), Logitech USB Optical Mouse, Logitech USB Trackball, Microsoft 2.4GHz Transceiver v9.0 (mouse), Microsoft Classic IntelliMouse, Microsoft Notebook Optical Mouse, Microsoft Optical Mouse with Tilt Wheel, Microsoft Sculpt Touch Mouse (Bluetooth), Pulsar Xlite Wireless, Rapoo M50 Plus Silent, Razer Basilisk V2, Razer Basilisk V3 Pro, Razer Basilisk V3 X HyperSpeed, Razer Cobra, Razer DeathAdder V2, Razer DeathAdder V3, Razer DeathAdder V3 Pro, Razer Naga Trinity, Razer Orochi V2, Razer Viper Mini, Razer Viper Ultimate, Razer Viper V3 Pro, Redragon M690 PRO, SteelSeries Kana, SteelSeries Rival, SteelSeries Rival 600, Xiaomi Mi Wireless Mouse, ZOWIE Gaming Mouse

### Rows, settings and limits

The table starts with **Left Click**, **Right Click**, **Middle Click**, **Mouse 4**, **Mouse 5**, **Mouse X**, **Mouse Y**, **Scroll** and **Scroll Horizontal**. The keys follow, up to **F24**, the keys of Japanese keyboards and the media keys.

Under the picture stands [**SOCD**](mappings.md#socd-cleaning) with **Key Pairs**, which starts with W and S, A and D, and the arrow keys. **Sticks & Triggers** has a card for the speed of the pointer and the wheel, described in [Mouse and Scroll Speed](stick-deadzones.md#mouse-and-scroll-speed).

- The mouse sends movements, as every mouse does. The Pi does not know where the pointer is on your computer's screen, so it cannot put it on a certain spot.
- Your computer decides which letter a key makes. Set [Keyboard Layout](#keyboard-layout) to the one your computer uses.
- Nothing else comes back from the computer, and no game rumbles through a keyboard.

---

## MIDI

Your computer gets a MIDI input with the name PadForge MIDI 1. Windows and Linux have a driver for it. Pick it as an input in your music software.

Sticks and triggers send control changes, called CC, and buttons send notes. When you assign a gamepad, PadForge maps it like this:

| On your controller | Sends |
|---|---|
| Left stick sideways, left stick up and down, left trigger | CC 1, 2 and 3 |
| Right stick sideways, right stick up and down, right trigger | CC 4, 5 and 6 |
| A, B, X, Y | Notes 60, 61, 62 and 63 |
| Left shoulder, right shoulder | Notes 64 and 65 |
| Back, Start | Notes 66 and 67 |
| Left stick click, right stick click | Notes 68 and 69 |
| Guide | Note 70 |

The D-pad has no note at first. Raise **Note Count** to 15 and map its four directions to the new rows.

A CC runs from 0 to 127. A stick at rest is in the middle, at 63. Up and left lower it to 0, down and right raise it to 127. A trigger at rest is at 0. A note goes on when its button is pressed and off when it is released.

### The MIDI Output card

The card stands under the picture. **Channel** is on it, and the rest is under **More**.

| Setting | What it does | Range | Default |
|---|---|---|---|
| **Channel** | The MIDI channel for everything it sends | 1 to 16 | 1 |
| **CC Count** | How many CCs there are | 0 to 128 | 6 |
| **Start CC** | The number of the first CC. The others count up from it. | 0 to 127 | 1 |
| **Note Count** | How many notes there are | 0 to 128 | 11 |
| **Start Note** | The number of the first note. 60 is middle C. | 0 to 127 | 60 |
| **Velocity** | How hard every note is struck. A button knows no pressure here. | 1 to 127 | 127 |

The last CC and the last note cannot go past 127, so a high start leaves room for fewer. A number counts when you press Enter or leave the field, and the controller stays on the cable. **Reset All** puts the card back.

### Limits of a MIDI controller

What music software sends to the port is dropped. No light, rumble or motor of your controller follows it. When the controller goes, PadForge first ends the notes that sound and lets the pedals up.

To read a MIDI keyboard at the Pi, see [MIDI Input](midi-input.md).

---

## Pick another preset

1. Click the controller in the sidebar.
2. Open **Preset** at the top of its page and pick the model.

Your computer loses the controller and finds the new one after about a second. If other controllers share the cable, they leave and come back with it. A game that looks for controllers only when it starts has to be started again.

Your mappings and macros stay. If the old or the new **Extended** preset has numbered rows, PadForge maps a device again as long as you have changed none of its rows. Rows that you cleared stay empty. Otherwise its rows keep their numbers, so a shoulder button can land on the D-pad. Then take that device off and [assign it again](mappings.md#valve-profiles-carry-lettered-rows). On an **Extended** controller, the deadzones of the device under **Driven by** go back to their defaults. Buttons that only the new preset has are mapped from the devices you assigned, where they have such a button. The arrow beside **Preset** goes back to the one a new controller of the type gets.

The name, the **VID** and the **PID** on the **Extended Controller** card can stay as well, and with **Customize** on your computer then reads the old ones for the new product. If that happens, click **Reset All** on the card.

---

## Names, IDs and serial numbers

A program can tell controllers apart by their name and by two USB numbers, the vendor ID and the product ID. Every preset brings those of its product. Some of the names say little:

| Preset | Name that your computer reads |
|---|---|
| Xbox presets, except Xbox One S Controller (Bluetooth): Full | Controller |
| DualSense (PS5) and DualSense (PS5): Full | DualSense Wireless Controller |
| DualSense Edge (PS5) and DualSense Edge (PS5): Full | DualSense Edge Wireless Controller |
| DualShock 4 presets | Wireless Controller |
| DualShock 3 presets | PLAYSTATION(R)3 Controller |
| Nintendo Switch Pro Controller | Pro Controller |
| **Custom** | PadForge Game Controller |
| MIDI | PadForge MIDI and a number |

Windows and games may show a name of their own in its place.

When several controllers share the cable, your computer sees one USB device with several controllers in it. That device has the name and the numbers of the first controller. Keyboards, mice and MIDI stand behind the controllers, whichever you added first. A game that goes by the numbers takes all controllers for the first one, so give those that share the cable the same preset. A Keyboard + Mouse controller alone has the numbers of its keyboard, and they hold for the mouse too. The number at the end of a title such as PlayStation #2 is PadForge's own, and your computer does not see it.

The serial number of a virtual controller stays the same when the Pi restarts, so your computer knows it again. It changes when you rename the Pi, and for Xbox, PlayStation, Nintendo and Extended also when you move the controller or delete one before it. For your computer it is then another controller, and settings that a program keeps for the old one do not apply to it.

---

## Bluetooth in a preset's name

The cable is the Pi's only way to your computer. What you get for a preset with Bluetooth in its name depends on the maker:

| Presets | On the cable |
|---|---|
| Xbox, except Xbox One S Controller (Bluetooth): Full | The wired model of the same controller, as a real one is when you plug it in. Windows lists only that model in XInput. |
| Nintendo Switch Pro Controller, Joy-Con, and the N64, SNES and Sega Genesis controllers | The wired model as well, though their names do not mention Bluetooth |
| All others: PlayStation, Amazon Luna, Google Stadia, keyboards, mice, and Xbox One S Controller (Bluetooth): Full | The wireless form, unchanged |

So you can leave Xbox Series X|S Controller (Bluetooth) as it is. Picking the preset Xbox Series X|S Controller (Model 1914) in its place changes nothing for your computer.

How your own controller reaches the Pi has nothing to do with these names.

---

## The layout of a wired Xbox 360 controller

A real wired Xbox 360 controller has four USB interfaces: one for the gamepad, two for a headset and an accessory, and one for a security check. **Layout** beside **Preset** decides how many your computer gets. It shows only with a wired Xbox 360 preset.

| Choice | What your computer gets |
|---|---|
| **Four interfaces, as a retail pad** | All four, as on a controller from the shop. This is the default. |
| **Gamepad interface alone** | The gamepad and nothing else |

Leave the default unless your computer does not take the controller with it. PadForge uses the gamepad alone, so you lose nothing with the second choice. It makes no room on the cable, where an Xbox 360 controller is alone either way.

---

## How often your computer hears from a controller

By itself, PadForge works out the state of every virtual controller up to [1,000 times a second](input-precision.md). How often your computer picks it up depends on the preset, because real products differ too:

| Preset | Reports a second, at most |
|---|---|
| Xbox presets, except Xbox One S Controller (Bluetooth): Full | 250 |
| DualSense (PS5): Full, DualShock 4 v2 (CUH-ZCT2): Full, Nintendo Switch 2 Pro Controller: Full | 250 |
| Nintendo Switch Pro Controller | 67 |
| DualSense Edge (PS5): Full, DualSense (PS5), DualShock 4 v2 (CUH-ZCT2) | 1,000 |
| **Custom**, keyboards and mice | 1,000 |

For the fastest PlayStation controller take DualSense Edge (PS5): Full, or DualSense (PS5) if you do not need its sound card.

---

## Keys, text and the pointer from macros

A [macro](../guides/macros.md) or a [menu](../guides/menus.md) can press keys, type text, click, scroll and move the pointer on your computer. You need no Keyboard + Mouse controller for that. The Pi adds a keyboard and a mouse of its own to the cable, behind the controllers.

They join once a controller in use has such a macro step or menu cell, about three seconds after the last controller came or went. Your computer loses its controllers twice for a moment while they join. After that they stay until a new controller needs their room, and your controllers keep their names and numbers.

Not every set of controllers leaves room for them:

- An Xbox controller keeps them off the cable. Take a PlayStation or Nintendo controller if your macros type.
- They fit beside two controllers with the preset DualSense (PS5): Full, and not beside three.
- Among the other controllers they take the place of two.

If they do not fit, a line above your macros says so and names the change that helps, for example "An Xbox virtual controller keeps keys, text and mouse input from the computer. Pick a PlayStation or Nintendo controller type to send them."

Text goes out as the keys of the layout you picked, with accents where the layout has them. A character that this layout cannot type is left out, and so is every emoji. If a macro holds Shift, Ctrl or Alt at that time, PadForge lets go of the key for the text and presses it again afterward. Caps Lock on your computer does not turn the letters around.

The pointer moves from where it is. The Pi does not list the macro steps that put it on a certain spot of the screen, because it does not know the screen of your computer.

### Keyboard layout

A USB keyboard sends the place of a key and not the letter on it. Your computer turns the place into a letter. The Pi therefore has to know which layout your computer uses.

Open **Settings**, then **Input**, and pick it under **Keyboard Layout**. The list has 76 layouts. Until you pick one, it is the one of the United States. If Z and Y are swapped or signs come out wrong, this is the setting to look at.

The choice holds for the keys of a Keyboard + Mouse controller and for the text of macros, on every controller of the Pi, and it counts at once.

---

## When a controller joins and leaves

A virtual controller is on the cable while it is turned on and at least one of its devices is connected. This holds for Keyboard + Mouse and MIDI too.

| What happens | What your computer sees |
|---|---|
| You turn the controller off, delete it or take its last device away | It leaves at once. |
| Its device goes out of range or its battery dies | It stays for 60 seconds with everything released. If the device comes back in time, the game notices nothing. After that it leaves until the device is back. |
| Another controller joins or leaves | All of them leave and come back within about a second. Motors stop. |
| Your computer sleeps or restarts | Motors stop. If the computer cuts the power of its USB port, the Pi goes off too and starts again with the power. A press on a controller does not wake the computer. |

The 60 seconds are **Inactivity Timeout** in the card **Input Engine** under **Settings**, then **Input**. It takes 0 to 3,600 seconds, and 0 means that a controller never leaves by itself.

---

## How many fit on the cable

You can set up 16 virtual controllers. The USB port of the Pi holds fewer at a time:

| Controllers | At once |
|---|---|
| Xbox, Nintendo Switch 2 Pro Controller: Full, Steam Deck Controller (Composite) | 1, with nothing beside it |
| DualSense (PS5): Full, DualSense Edge (PS5): Full | 3, with no other virtual controller beside them |
| DualSense (PS5), DualShock 4 v2 (CUH-ZCT2), Nintendo Switch Pro Controller, **Custom**, MIDI | 7 in any mix |
| Keyboard + Mouse, DualShock 4 v2 (CUH-ZCT2): Full, the four Nintendo Switch Joy-Con presets with (L) or (R) in their name | Each counts as two of the seven |
| Steam Controller (Composite) | Counts as three of the seven |

PadForge changes nothing by itself when one more does not fit. The new controller stays off the cable, and the head of its page says why and names a change that makes room, for example "This controller cannot share the USB cable with the others. It can once it is set to DualSense (PS5)." As soon as there is room, it joins by itself.

[Several controllers on one cable](../guides/several-controllers.md) goes through the sets that work.

---

## Game consoles

No game console has been tried. The Xbox consoles and the PlayStation 4 and 5 check whether a controller is licensed, and PadForge Embedded does not answer that check. The names of the consoles in the list of presets are the names of controllers and promise nothing about a console.

---

## Computers other than Windows 11

The virtual controllers are ordinary USB devices, and nothing in them is made for Windows alone. What another computer does with one depends on its own drivers.

A computer with Linux has drivers for the Xbox, PlayStation and Nintendo controllers, for the forces of an Extended controller, and for keyboards, mice and MIDI. Two things differ there:

- The usual driver for Xbox controllers never sends rumble for the triggers.
- Of the two DualShock 3 presets, take DualShock 3 (SIXAXIS): Full.

If a computer does not react to a controller, try DualSense (PS5) or DualShock 4 v2 (CUH-ZCT2), the plainest of the PlayStation presets. Keyboard + Mouse asks the least of a computer.

---

## What has been tried

A real Raspberry Pi 400 has presented every type on this page to a laptop with Windows 11. Xbox, PlayStation, Nintendo and Extended controllers took presses there, their rumble or force feedback came back, and MIDI notes were read, but no key and no movement of the mouse was sent. About twenty more presets, the sound card, the keyboard layouts and typing from macros have run only with the Pi's own Linux in the place of the computer, and most presets on the lists have never been on a cable. Nobody has tried a Mac, Windows 10, a Steam Deck, a phone or a console.

---

## Related pages

- [Several controllers on one cable](../guides/several-controllers.md): which types stand beside each other.
- [Controllers](controller-slots.md): add, turn off, reorder and delete them.
- [Mappings](mappings.md): connect your buttons and sticks with the rows on this page.
- [Force Feedback](force-feedback.md): the strength of the rumble that comes back.
- [Troubleshooting](../troubleshooting.md): when your computer or a game does not see the controller.

*Last updated for PadForge Embedded 7.1.0.*
