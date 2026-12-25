# Bliss-Box Adapters

*Use the controllers of old consoles through a Bliss-Box adapter, each with its own button names and mapping, with rumble, DualShock 2 pressure, the Dreamcast VMU's screen and backups of N64 saves.*

A Bliss-Box adapter connects the controllers of old consoles over USB. PadForge knows the 4-Play, the Gamer-Pro, the Gamer-Pro jr. and the Advanced models, which this page calls GPA. Plug the adapter into a USB port of the Pi, and each of its ports gets a row of its own on the [Devices](devices.md) page.

Without any setting, PadForge reads every port as the same plain gamepad. Turn on **Read Bliss-Box Adapters**, and it also asks each port what is plugged into it. The buttons then have the names of that controller, the default mapping suits it, its motors run, and the tools on this page appear.

![The Devices page with a port of a Bliss-Box picked. The line under its name reads port 1, Nintendo 64 controller and the firmware, and its Settings card has the buttons Player Number, Back Up Controller Pak and Restore Controller Pak](../images/bliss-box-port.webp)

## Turning it on

Open **Settings > Hardware** and turn on **Read Bliss-Box Adapters** on the **Hardware Support** card. It is off by default. With the switch on and no adapter plugged in, the line beside it says *No Bliss-Box port found.*

!!! warning "Map the ports again after turning the switch on or off"
    With the switch off, a port is a **Gamepad** with one fixed layout, whatever is plugged in. With it on, the port is a **Joystick** in the layout of the adapter itself. The same button then has a different number, so a mapping from before points at the wrong buttons. Unassign the port from its virtual controller and assign it again. It then gets the default mapping for the way it is read now.

The adapter has settings of its own, such as its button map, turbo and the range of its sticks. PadForge does not change them. For that, plug the adapter into a computer and use the API Tool or DeviceBuddy from Bliss-Box.

## The port on the Devices page

Pick a port's row. The line under its name gives the player number, the controller in the port and the adapter's firmware, such as `Bliss-Box port 1 · DualShock 2 · firmware 4.86`. An empty port says *no controller*.

The row's **Settings** card holds the tools. Each one appears only where it applies:

| Tool | Appears for |
|---|---|
| **Player Number…** | Every port that answers |
| **Dreamcast Screen…** | A Dreamcast controller or the Dreamcast ASCII pad |
| **Back Up Controller Pak…** and **Restore Controller Pak…** | An N64 controller, on an adapter with firmware 3.0 or later |
| **Read Arrows One by One** | A PlayStation digital pad or dance mat, on an adapter with 3.x firmware |

While a backup, a restore or a player change runs, the port's other buttons wait until it ends.

### Button names

The pickers on the **Mappings** tab show the names of the controller in the port, such as **Cross** and **Left Stick X** for a DualShock 2 or **Z Trigger** and **C-Up** for an N64 controller. Plug in another controller, and the names change with it.

Which controllers have names depends on the adapter's firmware:

| Firmware | Controllers with named buttons |
|---|---|
| 3.x | Atari joystick, ColecoVision, Dreamcast, GameCube, Genesis 3-button and 6-button, Jaguar, Nintendo 64, Neo Geo, NES, PlayStation digital pad, DualShock, DualShock 2, Saturn pad and 3D Control Pad, SNES, TurboGrafx-16, 3DO, Wii Classic Controller |
| 4.x, a GPA | All of these except the ColecoVision. Also the Atari 5200, the Atari and Coleco Gemini paddles, Master System paddle, Arkanoid, Bally Astrocade, Pippin, CD-i, Dreamcast ASCII pad, PC gameport joystick, Wii Nunchuk, TurboGrafx-16 6-button pad, PlayStation flight stick, PlayStation pad, FM Towns pad, Virtual Boy and XE-1 AP |
| 2.x | None. Only the pressure of a DualShock 2 has names. |
| 1.x | None. The switch does nothing for these adapters, and their ports stay plain gamepads. |

PadForge reads any other controller too, with numbers for names, such as **Button 3**.

The names follow the adapter's default button map. If you changed that map in the adapter, the names stay where they were, because the adapter does not say which map it uses.

A PlayStation pad on a GPA has one more button. Hold Select and Start for about two seconds, and the adapter sends a button of its own in place of the two. PadForge names it **Guide**.

## Default mapping

Assign a port to a virtual controller, and PadForge maps the controller that is in it. The table names the button that goes to each of the four face buttons. The bottom one is A on a virtual Xbox controller and Cross on a virtual PlayStation controller.

| Controller | Bottom | Right | Left | Top | Also |
|---|---|---|---|---|---|
| PlayStation pads | Cross | Circle | Square | Triangle | L2 and R2 are the triggers |
| SNES | B | A | Y | X | L and R are the shoulder buttons |
| NES | A | B | | | |
| Nintendo 64 | A | B | C-Down | C-Left | Z is the left trigger, L and R the shoulder buttons, C-Up is Back |
| Genesis | A | B | X | Y | C is the right shoulder button, Z the left one, Mode the right trigger |
| GameCube | A | X | B | Y | L and R are the triggers, Z is the right shoulder button, the C-stick the right stick |
| Wii Classic Controller | B | A | Y | X | ZL and ZR are the triggers, minus is Back, plus is Start. On a GPA, Home is Guide |
| Wii Nunchuk | | | | | Z is the left trigger, C the left shoulder button |
| Dreamcast | A | B | X | Y | L and R are the triggers |
| Saturn | A | B | X | Y | L and R are the triggers, C is the right shoulder button, Z the left one |
| Neo Geo | A | B | C | D | On a GPA the four stay unmapped |
| TurboGrafx-16 | II | I | | | Run is Start |
| 3DO | B | C | A | | P is Start, X is Back |
| Jaguar | B | C | A | | Pause is Start, Option is Back |
| Atari joystick | Fire | | | | |
| ColecoVision | Right fire | Left fire | | | |

The sticks, the D-pad and Start go to the same place on the virtual controller, and Select goes to Back.

Some controllers have no default mapping, so map them yourself: the Atari 5200 controller, all paddles and dials, the controllers of the Bally Astrocade, Pippin, CD-i, FM Towns and Virtual Boy, the XE-1 AP, the PC gameport joystick, and every controller whose buttons have numbers.

The C buttons of an N64 controller do not act as a right stick. C-Right goes to an extra button that most virtual controllers lack, so map it yourself if a game needs it.

You can assign a port while it is empty. It gets the default mapping as soon as you plug in a controller that has one. A row that you set or clear in the meantime stays as you left it. **Clear All** on the Base layer, **Paste** and **Copy From…** on the virtual controller cancel the wait, and so does **Force Raw Joystick Mode (Bypass Gamepad Remapping)** on the port.

A mapping stays when you plug another kind of controller into the port. To get the default mapping for the new one, unassign the port and assign it again.

The [(Any Device)](mappings.md#gamepad-sources) entries of the pickers follow the same table, so **Gamepad A** is B on an SNES pad. They read nothing from a controller without a default mapping.

## DualShock 2 pressure

A DualShock 2 measures how hard you press the D-pad's four directions, the four face buttons, L1, R1, L2 and R2. With the switch on, these are twelve more inputs, with names such as **Cross Pressure**, **D-Pad Up Pressure** and **R2 Pressure**. Each reads 0 at rest and full when the button is pressed all the way. The buttons go on working as buttons.

Mapped to a trigger, the pressure is the trigger's pull. Mapped to a button, it presses the button once it passes the row's **Axis-to-Button Deadzone**, so a light touch and a hard press can do different things.

Pick the port's row on the Devices page to watch them. **DualShock 2 Pressure** under **Test Inputs** has a bar and a percentage for each.

On a PlayStation controller with one of the two DualShock 3 presets, the default mapping also fills the ten [pressure rows](mappings.md#button-pressure). The rows for L2 and R2 read the buttons themselves, which are either on or off. For an analog pull, pick **L2 Pressure** and **R2 Pressure** on those two rows.

## Rumble

With the switch on, PadForge runs the motors through the adapter's own commands:

| Controller | Motors |
|---|---|
| DualShock, DualShock 2 | Two. The game's strong motor drives the large one, its weak motor the small one. |
| GameCube, N64 and Dreamcast controller, Dreamcast fishing rod | One, at the stronger of the game's two levels |
| Any other | None |

A GPA takes each new level at once. An adapter with 3.x firmware skips a reading of the controller for every motor command, so PadForge sends it new levels ten times a second at most. It picks the strongest level since the last one, so you still feel a short hit, up to a tenth of a second late.

The motors stop when the game stops them, when you unassign the port and when PadForge stops. The [Force Feedback](force-feedback.md) page describes the settings. One of them, **Fold Trigger Rumble into Main Motors**, adds a game's trigger rumble to these motors.

## Dance mats and the arrows

On a dance mat you step on left and right, or on up and down, at the same time. A D-pad cannot report that. So once two opposite directions have been pressed together, the adapter also sends the four directions as buttons. PadForge names them **Up Arrow**, **Down Arrow**, **Left Arrow** and **Right Arrow**. For a dance mat, map these four and not the D-pad.

For a PlayStation mat on an adapter with 3.x firmware, turn on **Read Arrows One by One** on the port's **Settings** card. PadForge then asks the mat for its directions itself, up to 60 times a second, and the four arrows work from the first step. Meanwhile the adapter skips most of its own readings of the mat. PadForge stops asking as soon as the adapter sends the arrows by itself.

## Dreamcast screen

A VMU is the memory unit with a small screen that sits in a Dreamcast controller. **Dreamcast Screen…** on the port's **Settings** card opens a window that sets what it shows. The preview has the VMU's 48 by 32 black and white pixels. Nothing reaches the port until you press **Save**.

![The Dreamcast Screen window, set to Chosen Picture. The preview shows the chosen picture in two shades, and Choose Picture is below the list](../images/bliss-box-dreamcast-screen.webp)

| Show | The VMU shows |
|---|---|
| **The Adapter’s Picture** | The picture that the adapter keeps. This is the default. |
| **Profile Name** | The active profile's name |
| **Profile Number** | The active profile's place in the profile list. The Default profile is 0. |
| **Profile Picture** | The active profile's own picture, or its name when it has none |
| **Clock** | The time of day, new every minute |
| **Play Time** | Hours and minutes since PadForge found the controller. It starts again when the controller was out of its port for more than ten seconds. |
| **Chosen Picture** | A picture you choose |

**Choose Picture…** takes a file from the computer or phone that shows the page: a PNG or BMP, a `.lcd` file from VMU Animator, or a `.vms` file that holds an icon. Of an animation it takes the first picture. The `.vms` file of a saved game does not work. PadForge shrinks a larger picture to fit and centers a smaller one. Dark parts turn black, and the rest stays light.

With **Profile Picture**, the button names the active profile, and the picture belongs to that profile. **Remove Profile Picture** takes it away again.

PadForge keeps a copy of the picture that was in the adapter before it writes its first one. **The Adapter’s Picture** puts that one back. The last picture stays in the adapter when you turn the switch off or shut the Pi down, so go back to **The Adapter’s Picture** before that if you want the old one.

The controller's input stands still while the adapter stores a picture, for up to two thirds of a second.

!!! warning "A clock wears out the adapter's memory"
    The adapter stores every picture in a memory that is rated for 100,000 writes. PadForge writes only when the picture changes, and once a second at most. **Clock** and **Play Time** change every minute, which adds up to 100,000 after about ten weeks without a break.

## N64 Controller Pak

A Controller Pak is the memory card that plugs into an N64 controller. **Back Up Controller Pak…** reads all of it, and your browser downloads it as a 32 KB `.mpk` file, the format that N64 emulators read. **Restore Controller Pak…** writes such a file to the pak. It asks first, because it replaces every save on the pak.

A line at the bottom of the page shows how far it is, such as *Reading the Controller Pak: 45%*. PadForge checks every block. If it cannot read a block in three tries, or if the pak refuses more than 16 writes, it gives up and tells you to reseat the pak. A Rumble Pak holds no saves, and PadForge says so.

## Player number

**Player Number…** sets the port's number, 1 to 4, with **Set Player**. The adapter stores the number, and the port comes back as a new device, so assign it to its virtual controller again. Its Dreamcast screen setting starts over as well, after PadForge has put the adapter's own picture back.

If the change does not take, the port keeps its number and its settings, and the page says *The adapter kept its player number. Try again.*

## Macros

The macro action **Show Dreamcast Screen** plays up to eight pictures on the VMU of every Dreamcast controller whose port is assigned to the macro's virtual controller. After that, each port shows its own setting again. The [macros guide](../guides/macros.md#show-dreamcast-screen) has its fields. Each picture is a write to the adapter's memory. A macro that repeats the action without end, at a picture a second, reaches 100,000 in about a day.

## Limitations

- PadForge cannot read the saves on a VMU. The only memory it backs up is the N64 Controller Pak.
- When you pull a GameCube, Dreamcast or Saturn 3D controller out of its port, its triggers can read as half pressed for up to half a second.
- A picture that you send to the adapter from a computer, after PadForge has made its copy, is replaced without another copy.

## What has been tried

No real Bliss-Box adapter has been plugged into a Raspberry Pi yet. A Raspberry Pi 400 has worked with a stand-in, a program that answers the way the adapter is documented to answer. The N64 backup and restore, the player number, the Dreamcast screen and its macro, and **Read Arrows One by One** have run that way. The rumble and the pressure of a DualShock 2 have not run at all.

## Related pages

- [Devices](devices.md): the port's row and its cards
- [Button and Axis Mappings](mappings.md): the pickers and the Axis-to-Button Deadzone
- [Force Feedback](force-feedback.md): the settings for rumble
- [Macros](../guides/macros.md#show-dreamcast-screen): pictures on a VMU from a macro
- [Device Readers](../reference/device-readers.md): how the program talks to the adapter

*Last updated for PadForge Embedded 7.0.0.*
