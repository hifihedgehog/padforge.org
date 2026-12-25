# Input Path

*How a device at the Pi becomes a row on the Devices page and values in PadForge's loop: which kernel drivers stay away, what SDL reads and through which node, how a new device is noticed, how often all of them are read, and what happens when one drops out.*

The input loop, the search for devices and the rows on **Devices** are PadForge's own code, the same as on Windows. What lies below them is the Pi's. Linux has to hand a controller over without writing to it. SDL is a Linux build of PadForge's fork with a layer in front of it. PadForge's calls to Windows are answered by a library that asks the Linux kernel instead.

A path begins at the root of the repository. One that begins with `PadForge.App/` or `PadForge.Engine/` is in PadForge's repository. One that begins with `src/` is in PadForge's fork of SDL, at commit `7bd9f13988`.

## The stations

| Station | What happens there | Source |
|---|---|---|
| Kernel | A driver takes the device and creates its nodes: `/dev/hidrawN`, `/dev/input/eventN`, or nothing but `/dev/bus/usb/BBB/DDD` | `tools/box-install/padforge-embedded-modprobe.conf` |
| udev | Rules open the nodes to the program and give some devices another driver | `70-padforge-embedded.rules`, `padforge-embedded-pads.rules` and `hid-generic-rebind` in `tools/box-install` |
| Reader | SDL, a reader in front of SDL or one of PadForge's own opens the node and keeps the newest state | `tools/box/sdlbox`, `tools/box/winshim`, `tools/box/model` |
| Sweep | `UpdateDevices` opens what is new, finds its row and lets go of what has left | `PadForge.App/Common/Input/InputManager.Step1.UpdateDevices.cs` |
| Loop | Every pass reads the state of each device, and the mappings work on that | `PadForge.App/Common/Input/InputManager.cs` |

## Kernel drivers that stay away

SDL has drivers of its own for PlayStation, Switch and Wii controllers. On Windows nothing else writes to these controllers. Linux has kernel drivers for them, and those write too. So `/etc/modprobe.d/padforge-embedded.conf` keeps four modules from loading by themselves.

| Module | Devices | Why it stays away |
|---|---|---|
| `hid_playstation` | DualShock 4, DualSense, DualSense Edge | It sets the light bar and the player lights as it takes the controller. At each press of a DualSense's mute button it switches the microphone and the mute light. |
| `hid_nintendo` | Joy-Con, Switch Pro Controller, the controllers for Nintendo Switch Online | As it takes a controller, it reads the calibration and sets the report mode, motion and rumble. SDL sends the same requests at about the same moment. |
| `hid_wiimote` | Wii Remote, Wii U Pro Controller | It answers a status report by asking for a report mode of its own, which undoes the one that SDL set. |
| `pn533_usb` | The NFC reader ACR122U and three others | It takes the reader for the kernel's own NFC. `pcscd`, through which PadForge reads tags, cannot take it back. |

`hid-sony` and `xpad` stay. The first starts a DualShock 3, and PadForge reads that controller through its hidraw node. The second reads every Xbox controller that SDL does not take.

### Another driver for the same controller

A PlayStation or Wii controller whose module is on that list would end up with no driver, and so with no hidraw node. The kernel marks these controllers as having a special driver, and `hid-generic`, which takes any other HID device, refuses them. The script `hid-generic-rebind` steps in. udev runs it when a Sony HID device or a Wii Remote on Bluetooth appears, and again when one loses its driver.

1. It waits up to 10 seconds for a lock. Several copies can run at once, and each changes the same kernel parameter.
2. It leaves a device alone that another driver holds. A DualShock 3 stays with `hid-sony` that way. Only `hid-playstation` and `hid-wiimote`, which can still be loaded from before the installation, have to give a device up.
3. It sets the parameter `ignore_special_drivers` of the module `hid` to 1, binds the device to `hid-generic`, and sets the parameter back to 0.

The second run is needed in daily use. Whenever a HID driver loads for some other controller, the kernel asks `hid-generic` again about each device that it holds. The parameter is 0 by then, so these controllers lose their driver, and the script gives it back.

A Switch controller needs no help. The kernel does not mark it, so `hid-generic` takes it by itself once `hid_nintendo` is away.

## Who may open which node

The program runs as the user `_padforge`, which is also in the groups `input`, `audio`, `dialout` and `video`.

| Node | Open to | What it is for |
|---|---|---|
| Every `/dev/hidrawN` | `input` | SDL's own drivers, and every report that PadForge writes itself |
| `/dev/input/eventN` | `input`, by Debian's own rule | Keyboards, mice, and controllers that SDL reads as Linux joysticks |
| `/dev/bus/usb/BBB/DDD`, for the devices named in the rules | `_padforge` | Devices that are read as whole USB devices |
| `/dev/uinput` | `_padforge` | Copies of keyboards and mice while keys are held back |

Debian leaves hidraw nodes to `root` alone. SDL would then read a DualSense through its event node, without its microphone button, touchpad and light bar.

At its start the service waits until udev has worked through the events of the boot, for 30 seconds at most. Without that wait SDL could find a controller's event node first and its hidraw node later, and list the controller twice in a row.

### Xbox controllers

An Xbox controller on a cable is no HID device. The kernel's `xpad` reads the ones of every maker and gives each an event node. For some of them SDL has a driver of its own that brings more, and it reaches them through libusb.

| Controller | What SDL's driver brings |
|---|---|
| Microsoft's Xbox One, Elite and Series controllers | Trigger motors, the Elite's paddles, the level of the Guide light, the firmware version |
| Microsoft's Xbox 360 controller and the receivers for wireless ones | Chatpad and uDraw tablet |
| Controllers of the original Xbox, of any maker | The pressure of the buttons and every control of a Steel Battalion |

The rules open the USB nodes of these three groups, and SDL takes such a controller from `xpad` as it opens it. The node of any other Xbox controller stays closed. It stays with `xpad`, and SDL reads its event node.

The first group needs two more steps. A controller of that group names its firmware version once, in a packet that it sends until something answers.

- Before SDL starts, `tools/box/sdlbox/gip.c` takes each one that is already plugged in from `xpad` and resets it, so that it sends that packet again.
- For one that is plugged in later, `padforge-embedded-pads.rules` holds the event node back. udev waits until SDL has the controller and the node is gone, for 1 second at most. After that the node opens, and a controller that SDL did not take is read through `xpad`. PadForge would otherwise list the controller, lose it and list it again.

## SDL on the Pi

### The build

`tools/box-install/sdl-build.sh` builds the fork for the Pi's processor, without X11 and Wayland. It puts `sdl-box.h` in front of two of the fork's files and changes none of them.

- `SDL_hidapi_wii.c` leaves the Motion Plus off on Linux, because `hid-wiimote` would drive it. That module is away here, so SDL turns the Motion Plus on as it does on Windows.
- `SDL_gamepad.c` hides each device whose name ends in " Nunchuk", since `hid-wiimote` gives an extension a node of that name. SDL calls a remote that holds a Nunchuk "Nintendo Wii Remote with Nunchuk", and that one must not be hidden.

### The layer in front of it

PadForge's calls to SDL go to `libsdlbox.so`, which lies beside `libSDL3.so.0`. It defines a few of SDL's functions itself and lets the others through. Its `SDL_Init` also starts readers for devices that the fork reads on Windows alone. Its `SDL_UpdateJoysticks` and `SDL_PumpEvents` ask those readers first and then call SDL's own. [Device Readers](device-readers.md) has each of them.

PadForge starts four parts of SDL: joysticks, gamepads, haptics and video. Video runs with the driver `dummy`, which opens no window. Settings of SDL that matter here:

| Setting | Value | Set in | Effect |
|---|---|---|---|
| `SDL_VIDEO_DRIVER` | `dummy` | `padforge-embedded.service` | No window system is needed |
| `SDL_GAMECONTROLLERCONFIG_FILE` | `gamecontrollerdb-box.txt` | `padforge-embedded.service` | The Pi's own rows are read before the first controller is listed |
| `SDL_HIDAPI_LIBUSB_WHITELIST` | `0` | `padforge-embedded.service` | SDL may list more than its fixed list through libusb, the Xbox controllers above among them |
| `SDL_JOYSTICK_BLACKLIST_DEVICES` | PlayStation Move, Navigation, DualShock 3 | PadForge, and `sdlbox.c` for the DualShock 3 | SDL leaves alone what PadForge reads itself |
| `SDL_HIDAPI_IGNORE_DEVICES` | `0x146b/0x0603` | PadForge | A Nacon controller that does not answer SDL's questions is read another way |

### Three ways in

| Way | What comes in through it |
|---|---|
| hidraw | Every controller that one of SDL's HIDAPI drivers knows, PlayStation, Switch, Steam and 8BitDo among them |
| libusb | The Xbox controllers above, the GameCube adapter, Switch 2 controllers on a cable, the Xbox 360 Big Button receiver, the Intel Wireless Series base station, the train controllers for Densha de GO! |
| evdev | Any other game controller: an event node that udev marks as a joystick |

The drivers for hidraw and libusb stand before the one for evdev in SDL's list. If two drivers find the same vendor and product, SDL keeps the entry of the first and drops the other. So a controller with two nodes has one row.

## How SDL knows the buttons

SDL's own drivers know the buttons of their controllers. A controller that comes in through evdev has only numbers, and SDL needs a mapping row that says which number is A. The rows come from these places. A later one takes the place of an earlier one for the same controller.

1. SDL's own rows for Linux, 291 of them, are compiled in.
2. SDL reads `gamecontrollerdb-box.txt` before it lists the first controller. The file has 196 rows: 190 from SDL_GameControllerDB, five for the ports of a Bliss-Box and one for the PS VR Aim Controller.
3. Right after SDL has started, PadForge adds the rows that a download of the controller database changed, then its own rows, then the rows that you added.

A row that is new in a download goes to SDL when its controller turns up, just before the controller is opened. If there is no row at all, SDL works out a mapping from the button codes that the kernel reports. If those do not look like a gamepad's, PadForge opens the device as a plain joystick with numbered buttons.

### The Pi's own list

SDL_GameControllerDB has 758 rows for Linux in the copy that the fork carries, and on Linux the fork compiles none of them in. So `tools/box/model/linuxrows.py` picks the ones that the Pi needs. It asks SDL's own library about every row and leaves out each controller that SDL reads without it: the ones on SDL's own list of controllers, the ones with a HIDAPI driver, flight sticks and wheels.

The same script writes `gamecontrollerdb_baseline.linux.txt`. PadForge compares a download with it to tell a new row from a changed one, which you see on [the card for the controller database](../features/controller-database.md). Each line begins with a letter:

| Letter | Lines | Meaning |
|---|---|---|
| S | 305 | One of SDL's own rows for Linux maps this controller |
| K | 196 | The row is in `gamecontrollerdb-box.txt` |
| O | 117 | Left out, though SDL maps the same vendor and product on another system or another bus. A download brings such a row in as a new one. |
| N | 153 | Left out, or its ID is not in the form that the Pi reads |

On Linux the ID of a controller also has its bus and its version in it. SDL looks for a row of the same version first and then for one of any version. A row for USB never serves the same controller on Bluetooth. `tools/box/model/lines.json` has the few lines of PadForge's database code that differ for this reason.

## Keyboards, mice and touchpads

SDL reads none of these. PadForge asks for them through Windows' Raw Input, and `tools/box/winshim/winshim.c` answers from the event nodes. One thread reads every node and watches `/dev/input` for new ones.

- A keyboard is a node that has each key from Esc to S. A mouse has a left button and moves in X and Y. Touchscreens, pen tablets, motion sensors and the remote control inputs of an HDMI port are neither.
- Every one gets a path in the form that Windows uses. It holds a hash of the bus, the IDs, the name, and the serial number or else the place on the bus. A keyboard keeps its row across a restart. One without a serial number keeps it as long as it stays in the same USB port.
- Media keys, precision touchpads and pens come from hidraw nodes and arrive as Raw Input too.

PadForge sets a keyboard hook when a mapping holds a key, a mouse button or movement back. On Windows the key then never reaches the game. A key typed at the Pi reaches your computer only through a mapping, so here the hook concerns nothing but the Linux console. While it is set, the thread grabs each keyboard and mouse and gives the console a copy of it, made with uinput. The copy carries what the hook lets through. A hook that does not answer within 2 seconds is passed over for that key.

## How a new device is noticed

Three listeners wait for the kernel, so nothing has to be searched over and over.

| Listener | Hears | What follows |
|---|---|---|
| SDL | udev, for hidraw nodes, USB devices and joysticks | SDL lists its devices again 50 ms, 300 ms and 2 seconds after a change |
| `tools/box/winshim/winshim.c` | inotify, for `/dev` and `/dev/input` | A new keyboard or mouse stands in the next list of Raw Input |
| `tools/box/model/DeviceWatch.cs` | udev, for hidraw nodes, serial ports, input nodes, USB devices and sound cards | PadForge gets the notice that Windows would send to its window. For the next 10 seconds its own readers look for devices each time they are asked. |

`UpdateDevices` then takes the result over. This sweep runs in the first pass, every 2 seconds while the loop is active and every 5 seconds while it rests. It goes through SDL's joysticks first. After them come the devices that need no SDL: keyboards, mice and media keys, pen tablets, touchpads, MIDI devices, NFC readers, microphones, head trackers, keyboard screens, Falcons, analog keyboards and the ports of a Bliss-Box.

So a controller has its row after about two seconds, or five while the loop rests. A keyboard or a mouse can take one sweep longer, since its list is read between two sweeps.

## Which row a device gets

A row on **Devices** holds the device's settings and its assignments, so a device that returns has to find its own. `FindOrCreateUserDevice` looks for it by an identity:

| What the device has | Its identity |
|---|---|
| A serial number. Over Bluetooth it is the radio address. | Vendor, product and serial number |
| A node and no serial number | The node's path, such as `/dev/hidraw3`, with vendor and product |
| Neither, as some of PadForge's own readers | SDL's ID for the joystick |

The first of these that fits wins:

1. A row of the same model with the same serial number whose joystick has just gone. It is the same controller, back at once.
2. The row with exactly this identity.
3. If the device in that row is connected at this moment, there are two devices with one serial number. Some copies of controllers all report the same. The second one gets the first row of its model that is not connected, or a new one.
4. A device that reports a serial number for the first time takes the row that it had by its node.
5. The first row of the same model that is not connected.
6. A new row. Home offers to assign it.

Number 5 is on purpose. Nobody can see which of two equal controllers is which, so the first one that is turned on gets the first row with its settings. A node's path can also change from one time to the next, and this is how a controller without a serial number finds its row again. The other side of it: a second DualSense that has never been at this Pi takes over the row of the first one while that one is off.

A controller that connected to the Pi by itself is the exception. It never takes the row of another one of its model, because it may be your neighbor's. [Bluetooth Internals](bluetooth-internals.md#controllers-that-connect-by-themselves) has that rule.

## The loop

One thread, `PadForge.InputManager`, runs `PollingLoop`. In each pass SDL takes in the newest reports. Then the sweep runs if it is due, every device is read, and the mappings work on what was read. [Architecture Overview](architecture-overview.md#from-a-button-to-your-computer) follows one pass to its end.

Between two passes the thread sleeps. Passes that are late run back to back, for up to 8 ms. A loop that is further behind than 2 ms or four passes, whichever is longer, drops the passes that it missed.

While no virtual controller has a connected controller, the loop rests. It runs about 20 passes a second then, still reads the devices and feeds no virtual controller. It stays at the full rate while a virtual controller waits out its **Inactivity Timeout**, while a PC is linked, while the rate is being measured, while a controller works the pages on the display, and while somebody at the Pi asks for the access code there.

### The polling rate

**Settings** has the rate under **Polling Rate (Unless a Profile Overrides It)**. A rate of your own can be anything from 60 to 10,000 passes a second.

| Level | Passes a second | One pass every |
|---|---|---|
| Power saver | 125 | 8 ms |
| Light | 250 | 4 ms |
| Balanced | 500 | 2 ms |
| Responsive | 1,000 | 1 ms |
| Fast | 2,000 | 0.5 ms |
| Faster | 4,000 | 0.25 ms |
| Fastest | 8,000 | 0.125 ms |
| Maximum | 10,000 | 0.1 ms |

If the settings hold no rate, PadForge picks one when its engine starts. **Pick again** repeats that. It runs the loop at 1,000 passes a second, lets 250 passes go by, and times 2,000 more in eight groups. The median of the eight groups says what a pass costs. If the processor was more than 20 percent busy meanwhile, it measures again after 3 seconds. When the processor stays busy for 20 seconds, nothing is saved, and the next start of the engine tries again.

The pick is the fastest level that costs at most half of one core, and never more than 1,000 passes a second. A controller on a full-speed USB port sends at most one report a millisecond, so more passes would find nothing new. In numbers:

| A pass costs | The pick |
|---|---|
| Up to 500 microseconds | Responsive, 1,000 |
| Up to 1,000 microseconds | Balanced, 500 |
| Up to 2,000 microseconds | Light, 250 |
| More | Power saver, 125 |

On a PC the budget is 0.5 percent of the whole processor, because games run beside PadForge there. The Pi runs nothing beside it (`tools/box/model/BoxRatePick.cs`).

## When a device drops out

A read that fails takes the device offline in the same pass. A joystick that is missing from SDL's list without a failed read gets 2 seconds to come back before it counts as gone.

When a device goes offline:

- Its rumble is stopped and SDL's handle is closed.
- PadForge forgets what it had written to the device. A wheel gets its range, its centering and its lights again when it returns.
- Everything it held goes to rest: buttons up, sticks centered, triggers released, MIDI notes off. No button stays pressed on your computer.

The row keeps its assignments. The virtual controller stays on the cable too, until none of its controllers has been connected for as long as **Inactivity Timeout** in **Settings** says. That is 60 seconds unless you change it.

## What the Pi leaves alone

| Device | Why |
|---|---|
| Its own virtual controllers | They leave through the port to your computer, where the Pi is the device and not the host. The Pi's own kernel never sees them as something plugged in, so nothing has to filter them. |
| Its own copies of keyboards and mice | `winshim.c` marks each copy `winshim-copy` and does not list it |
| The joystick node of a DualShock 3 | PadForge reads this controller itself and would have two rows for it |
| The event node of a 3Dconnexion device | The same. Two rules take its joystick mark away. |
| A PlayStation Move | PadForge's reader finds one only through a Windows driver |

A board for development can be an exception to the first line. With the kernel's `dummy_hcd` loaded, the Pi plugs its virtual controllers into itself, and no second computer is needed. `BoxGadget.OwnHost` knows that port. The rules close the USB devices on it, the MIDI reader skips its sound card, and the program does not take what hangs there for a controller in somebody's hands.

## In the log

[Logs and Diagnostics](logs-and-diagnostics.md) says how to read the program's log. These lines are about input:

| Line | Meaning |
|---|---|
| `device watch: add hidraw` | udev reported a new node |
| `DIAG DEV + SDL#` | The sweep opened a joystick. The line goes on with its IDs, name, type and path. |
| `DIAG DEV -` | A device went offline |
| `DIAG MAPPINGS embedded` | How many mapping rows went to SDL at the start |
| `DIAG STALL` | SDL or a sweep took 25 ms or longer, or a whole pass took 50 ms |

## What has been tried

A real DualSense has driven a virtual controller on a real Pi, on its cable and over Bluetooth. A real Xbox Series X controller was read there through the kernel's `xpad`, and rumble from the computer reached it. SDL's own driver for that controller, and most other devices named here, were tried with stand-ins, programs that send what the real device is documented to send. The pick of the polling rate has run on a Pi as well. Nobody has tried the GameCube adapter, the Switch 2 controllers on a cable, the Xbox 360 Big Button receiver or the train controllers in any form.

## Related pages

- [Device Readers](device-readers.md): the readers in front of SDL and beside it, device by device.
- [Bluetooth Internals](bluetooth-internals.md): pairing, and the controllers that need none.
- [The Windows Layer](windows-layer.md): the library that answers PadForge's calls to Windows.
- [Architecture Overview](architecture-overview.md): where the loop stands among the other parts.
- [Virtual Controllers Internals](virtual-controllers-internals.md): what happens to the values after the mappings.

*Last updated for PadForge Embedded 7.0.0.*
