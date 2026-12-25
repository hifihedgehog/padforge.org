# Bluetooth Internals

*How a wireless controller gets into PadForge on the Pi: what is changed in BlueZ, what each family of the pairing window does, the reader for Bluetooth LE, and the rule for controllers that nobody paired.*

Paths are written as on [Input Path](input-path.md): `PadForge.App/` is in PadForge's repository, `src/` is in the fork of SDL, and everything else is in this one.

## Two ways in

| | HID over Bluetooth | A service of the maker's own |
|---|---|---|
| Controllers | DualSense, DualShock 4, Xbox, Switch Pro Controller, Joy-Con, Steam Controller, Wii Remote, keyboards, mice | Switch 2 controllers, Poké Ball Plus, Daydream, Gear VR, Oculus Go, Zwift, Myo, the iOS guitar of Guitar Hero Live |
| Who holds the link | BlueZ, the Bluetooth service of Linux | The reader in `tools/box/sdlble` |
| What PadForge reads | `/dev/hidrawN` or `/dev/input/eventN`, as on a cable | A virtual joystick in SDL |
| Pairing | In the window that **Pair a Controller** opens | None, except for a Daydream |

Both kinds of Bluetooth have a service for HID devices. Its number is `1124` in classic Bluetooth and `1812` in Bluetooth LE, the low-energy kind. BlueZ connects either one, and the controller gets its nodes in `/dev`. From there on it is read like a controller on a cable, as [Input Path](input-path.md) describes.

The controllers in the right column send their input over Bluetooth LE through a GATT service that their maker made up. PadForge's fork of SDL has two drivers for them, and the Pi runs both.

On Windows an ordinary controller is paired in the system's settings, and PadForge's window is for those that need more than that. The Pi has no such settings. So its window begins with a family that PadForge on Windows does not have, **Bluetooth Controller**.

## What is changed in BlueZ

Two files in `tools/box-install` change how `bluetoothd`, the program behind BlueZ, runs.

`padforge-embedded-bluetooth.conf` becomes `/etc/systemd/system/bluetooth.service.d/padforge-embedded.conf`. It starts `bluetoothd` with the option `-f`, which names another settings file. Debian's `main.conf` stays as it is, and nothing reads it anymore.

`padforge-embedded-bluez.conf` is that other file. It becomes `/etc/bluetooth/padforge-embedded.conf` and has five settings, all in the group `[LE]`. What it does not name keeps the default of `bluetoothd`.

| Setting | Value | Meaning |
|---|---|---|
| `MinConnectionInterval` | 6 | 7.5 ms |
| `MaxConnectionInterval` | 12 | 15 ms |
| `ConnectionSupervisionTimeout` | 300 | A link is lost after 3 seconds without a packet |
| `ScanIntervalDiscovery` | 96 | A search starts to listen every 60 ms |
| `ScanWindowDiscovery` | 14 | It listens for 8.75 ms each time |

The first three are for the controllers. A Bluetooth LE controller reports once in each connection interval, and a Switch 2 controller never asks for a shorter one. The kernel would pick 30 to 50 ms. It would also give a link up after 420 ms without a packet, and the Pi's radio shares its antenna with Wi-Fi. The longer time has a price: a controller that goes out of range keeps its last input until the 3 seconds are over.

The last two are for Wi-Fi. The reader for Bluetooth LE searches for as long as PadForge runs. The kernel's own search listens without a pause, and Wi-Fi on a Raspberry Pi 400 then carried less than 1 Mbit/s in place of 29 to 46. With these two settings a search takes about one seventh of the radio's time.

`install.sh` writes both files if `bluetoothd` is installed. When one of them has changed, it restarts the Bluetooth service, unless that service is stopped.

## BlueZ and PadForge

`tools/box/model/BoxBluetooth.cs` talks to BlueZ over D-Bus. As soon as `bluetoothd` is there:

1. PadForge takes the first adapter and reads the devices that BlueZ remembers.
2. It turns on the adapter's properties `Powered` and `Pairable`. BlueZ answers `Busy` while it is starting the adapter itself, so PadForge asks again every 250 ms, for up to 10 seconds.
3. It registers an agent and makes it the default one. The agent is the program that BlueZ sends its questions about a pairing to. It has the path `/org/padforge/embedded/agent` and the capability `KeyboardDisplay`, which means that it can show a code and take one.

All of this happens again when `bluetoothd` or the adapter comes back. The page gets the names of the devices and never their addresses.

### Pairing an ordinary controller

BlueZ searches while the window shows the family **Bluetooth Controller**. **Found Controllers** lists every device that has sent a name and is not paired, with controllers, keyboards and mice first. **Paired Controllers** lists the paired ones by name.

**Pair** does three things, one after the other:

1. It calls BlueZ's `Pair`. It cancels when 35 seconds go by without an answer, without a link that comes or goes, and without an open question on the page.
2. It sets `Trusted`, so that BlueZ lets the controller in later without asking.
3. It calls `Connect`, up to five times, one second apart. The search rests meanwhile.

**Remove** calls `RemoveDevice`. BlueZ forgets the controller, its pairing and its keys.

### What BlueZ asks

Some devices want a code or a yes before they pair. BlueZ asks the agent, and the page shows the question over whatever part of it is open.

| BlueZ's call | On the page | Answer |
|---|---|---|
| `RequestPinCode` | "Type the PIN for ..." | 1 to 16 characters |
| `RequestPasskey` | "Type the code ... shows" | A number of up to 6 digits |
| `RequestConfirmation` | "Pair with ...?" and a code to compare | **Pair** or **Reject** |
| `RequestAuthorization` | "Let ... pair with this device?" | **Allow** or **Reject** |
| `AuthorizeService` | "Let ... connect to this device?" | **Allow** or **Reject** |
| `DisplayPinCode`, `DisplayPasskey` | "Type this code on ..." and the code | None. PadForge answers BlueZ at once and leaves the code up. |

The dots stand for the device's name. BlueZ has one question open at a time and drops it after 60 seconds.

## The families of the window

PadForge's own pairing window runs on the Pi, without its calls to Windows. What it calls in their place is in `tools/box/model/BoxPairing.cs`. `PairDevice.cs` beside it compares the window with what the page last heard, every 100 ms, and sends the changes. No other family can be picked while a pairing runs.

| Family | What it does | Where |
|---|---|---|
| **Bluetooth Controller** | Pairs what BlueZ can pair by itself | `BoxBluetooth.cs` |
| **Nintendo Wii** | Pairs a Wii Remote, a Wii U Pro Controller or a Balance Board by its SYNC button | `PadForge.App/Services/WiiPairingService.cs`, on top of `BoxWii` in `BoxPairing.cs` |
| **Sony DualShock 3** | Writes the Pi's address into the controller on its cable. Off with the BlueZ of Debian 13. | `BoxDs3Pairing` in `BoxPairing.cs` |
| **PlayStation Move / Navigation** | The same, and off as well | The same |
| **Serial Controller (COM Port)** | Takes a serial port and the controller on it. No Bluetooth. | [Device Readers](device-readers.md#serial-controllers) |
| **DJI RC or RC 2 (Network)** | Takes the network address of a remote. No Bluetooth. | [Device Readers](device-readers.md#dji-remotes) |

### Wii controllers

A Wii controller in SYNC wants a PIN of six raw bytes: the address of the radio it pairs with, lowest byte first. BlueZ knows that. Its plugin `autopair` answers these controllers with exactly those bytes, so the Pi only has to ask for the pairing.

1. PadForge searches in passes of 2.56 seconds until something is paired or the window closes. The search under them runs on from pass to pass and ends 5 seconds after the last one. A device is asked for its name only after it was found, and a search that stopped with each pass would miss most names.
2. A device counts as a Wii controller when its name begins with `Nintendo`. One without a name counts by its device class, `0x002504` or `0x000508`. Those that are not paired yet come first.
3. BlueZ gets 30 seconds for `Pair`. Then the controller is marked as trusted and its HID service is connected, for which BlueZ gets 20 seconds. By BlueZ's own notes, a Wii Remote comes back by itself later only if this service was connected right after the pairing.
4. When the window closes after a pairing, PadForge turns SDL's Wii driver off and on eight times in about 11 seconds, so that SDL opens the controller afresh.

On Windows the window can also pair a remote while you hold 1 and 2 on it. The PIN is the remote's own address then. An agent hands BlueZ its PIN as text, which cannot carry six raw bytes, and the plugin would answer with the radio's address anyway. So the check box **Temporary Pairing (Hold 1 and 2)** is not on the Pi's page.

### DualShock 3, Navigation controller and Move

A DualSense or a DualShock 4 pairs like any other controller. Sony's older ones are paired on their cable. The address of the radio is written into the controller, and the two never agree on a key. BlueZ lets such a controller connect from version 5.83 on. Debian 13 has 5.82.

`BoxDs3Pairing.RadioTakesThem` reads the installed version from Debian's list of packages. With an older one the window says that the controller cannot connect over Bluetooth yet, and **Pair** stays off. Nothing is written, so the controller keeps the console or the PC that it belongs to.

BlueZ would overwrite that address as well. It has a plugin of its own for pairing on a cable, `sixaxis`, and the DualShock 3 and the Navigation controller are both in its list. When one of them is plugged in, the plugin asks whether the controller may connect, and a yes writes the Pi's address into it. With an older BlueZ PadForge answers no by itself, and the page shows no question.

With BlueZ 5.83 or newer, **Pair** does this for a DualShock 3 or a Navigation controller:

1. PadForge reads the radio's address and finds the controller's hidraw node.
2. It reads the controller's own address from feature report `0xF2`.
3. It answers the plugin's question with yes. The plugin writes the radio's address into report `0xF5`. BlueZ asks nothing about a controller that it already keeps, and PadForge writes the report itself then.
4. It reads `0xF5` back until the address is there, for up to 5 seconds.
5. It marks BlueZ's record of the controller as trusted.

The plugin does not know the PlayStation Move. For a Move, PadForge writes the address itself, with report `0x05`, and reads the calibration of the motion sensors over the same cable. The last step then fails with any version, because BlueZ has no call that takes in a controller it has not found by radio.

## The reader for Bluetooth LE

The fork's two drivers are in `src/joystick/windows` and written for Windows. `SDL_ble_switch2joystick.c` reads the Switch 2 controllers. `SDL_blegattjoystick.c` reads the others, with a file for each kind in `src/joystick/ble` that decodes what it sends. The Pi compiles all of these unchanged into `libsdlble.so`. Five files from `tools/box/sdlble` take the place of what lies under them on Windows:

| File | In place of |
|---|---|
| `bus.c` | Windows' watcher for advertisements and its list of pairings. It asks BlueZ over D-Bus. |
| `gatt.c` | Windows' calls for GATT. It speaks the Attribute Protocol over a socket of the kernel. |
| `pads.c` | The part of SDL that drivers report to. It turns each controller into a virtual joystick. |
| `events.c` | Windows' events, on which one of the drivers waits |
| `crypto.c` | Windows' cryptography, for the key exchange of older Zwift firmware |

### Search, link and joystick

The reader searches in turns of 30 seconds with a second between them, for Bluetooth LE alone. It pauses while a link is being made. It also starts no search of its own while another one runs, such as that of the pairing window, since BlueZ reports what any search finds to everybody. A device is near when BlueZ gives it a signal strength. One that BlueZ only remembers has none. A controller that BlueZ holds connected does not advertise, so every 2 seconds the reader looks for those as well.

The link is a socket on L2CAP channel 4, the channel of the Attribute Protocol. BlueZ offers GATT over D-Bus as well, but there each report would cross the bus as a message of its own.

- A link gets 20 seconds to come up, and a request 3 seconds for its answer.
- The reader asks for packets of up to 247 bytes.
- A thread for each link reads the socket and calls the driver.
- The link is encrypted if BlueZ has a pairing with the controller. Without one the reader does not ask for it, because that would start a pairing.
- When BlueZ holds the link itself, as after a pairing in the window, the reader asks it to let go and connects anew.

Each controller becomes a virtual joystick with the name, the IDs and the serial number that its driver gives. The serial number is the radio address. SDL keeps no path, no serial number and no battery level for a virtual joystick, so the layer in front of SDL answers for these. Rumble, effects and the player number go the other way, from PadForge through the virtual joystick to the driver. A sensor delivers only while PadForge has it on.

SDL would not know the buttons of such a joystick. The reader gives it a mapping row for each one, unless there is one already, such as a row that you made in PadForge.

A lost link removes the joystick, and the next advertisement brings it back. Switch 2 controllers get [more time](#switch-2-controllers).

### Which controllers it takes

| Controller | Known by | Pairing |
|---|---|---|
| Switch 2 Pro Controller, Joy-Con 2, GameCube controller | Nintendo's company number `0x0553` and the controller's IDs in the advertisement | Never |
| Poké Ball Plus | The name `Pokemon PBP` | Not needed |
| Daydream | The name `Daydream controller` | Needed first |
| Gear VR | Its service, or a name that begins with `Gear VR Controller` | Tried without |
| Oculus Go | A name that begins with `OMVR`, or its service | Tried without |
| iOS guitar of Guitar Hero Live | A name with `Ble Guitar` in it, or the service `1523` | Not needed |
| Zwift | Zwift's company number `0x094A` and one of four type numbers | Not needed |
| Myo | Its service | Not needed |

The fork could pair by itself. PadForge leaves that off (`SDL_JOYSTICK_BLE_PAIRING`), because a new pairing can cost an Oculus Go controller the one with its headset. So a Daydream shows up once you have paired it in the family **Bluetooth Controller**. A Gear VR or Oculus Go controller that refuses an unpaired Pi needs the same.

When a link does not come up, or is lost before the joystick has appeared, the reader leaves the address alone for 5 seconds. When a controller connects and then refuses a step, it waits 15 seconds, and twice as long after each further time, up to 5 minutes.

### Switch 2 controllers

These need no pairing with the Pi, and the driver leaves it out on purpose. A pairing would store the Pi on the controller and end the one with its console.

Once the link is up, the driver turns on the replies, reads the calibration of the sticks and turns on the input. A link that does not come up is tried again at the next advertisement, without the wait of 5 seconds. If the controller's service cannot be read, for example while the controller is in use on a cable, the same waits of 15 seconds to 5 minutes apply.

Each Joy-Con 2 is a joystick of its own, with the layout for being held sideways. It has two more axes for its mouse sensor and three for its magnetometer. The driver declares the gyroscope and the accelerometer of every Switch 2 controller at 250 Hz.

A copy of a Joy-Con 2 from another maker can stay silent after that. When it does not answer the calibration reads, or has sent no input after 1.5 seconds, the driver goes through the start that the console uses, again without the pairing. A controller read this way has no gyroscope.

When a link is lost, the controls go to rest at once. The link gets 12 seconds to come back, and the driver looks every 250 ms. After that the joystick is removed, and the controller is found anew when it advertises. One that PadForge has turned off itself is removed at once.

## Controllers that connect by themselves

The reader asks nobody. It connects to each of these controllers that is on and near, and that may be your neighbor's. So a controller that came this way has no place on the Pi until somebody assigns it to a virtual controller, in the profile in use or in a saved one.

`CameByItself` in `tools/box/model/screen/ScreenPads.cs` tells it from the others. The reader's controllers have a radio address where others have a path, and a Switch 2 controller has no path at all.

Any controller needs an assignment before it plays. One that came by itself is also kept from everything else a controller can do without one:

- It gets a row of its own. PadForge otherwise gives a controller it has not met the row of an equal one that is switched off, with everything that is assigned there.
- It does not move the pages on the display. When no other controller can, the display's start page names it and says that no virtual controller uses it.
- No linked PC gets it. A PC that you watch on the display gives each controller it gets a virtual controller.

One assignment is enough. PadForge finds the row again by the radio address.

## Coming back, and ending a link

A paired classic controller calls the Pi when it is turned on, and BlueZ lets it in without a question because it is trusted. A paired HID controller with Bluetooth LE sends advertisements. BlueZ has given its address to the kernel, which connects it whenever it hears one. Either way new nodes appear, and the controller gets [its old row](input-path.md#which-row-a-device-gets).

Two settings of a controller on **Devices** end its link. **Idle Disconnect** does it after a time without input, and **Disconnect Bluetooth When Plugged In over USB** when the controller starts to charge. The macro step **Disconnect Controller** does it as well. PadForge goes down this list until something works:

1. A Steam Controller gets its own command to turn off.
2. A Switch 2 controller gets its command to turn off, through the reader.
3. Any other controller is looked up by its radio address, and BlueZ's `Disconnect` ends the link. The answer may take up to 45 seconds. For two joined Joy-Con this is done twice.
4. A HID controller on Bluetooth LE would be connected again at once. So the Pi sets BlueZ's property `Blocked` and clears it after 30 seconds. An Xbox Series controller gives up in that time and turns itself off.

When a controller charges at one of the Pi's own ports, its row may already be on the cable. Then only step 3 is left for its radio link. The same step runs when PadForge plays sound on a controller over its cable. While its Bluetooth link is still up, such a controller stays silent.

For steps 1 to 4 each controller gets one try in 3 seconds, so a macro that repeats does no harm. When PadForge ends during the 30 seconds, it clears `Blocked` first. What a power cut leaves blocked is let in again at the next start.

## In the log

[Logs and Diagnostics](logs-and-diagnostics.md) says how to read the program's log. These lines are about Bluetooth:

| Line | Meaning |
|---|---|
| `bluetooth: up, the default agent, 2 paired` | PadForge has the adapter, and BlueZ remembers two devices |
| `bluetooth: pairing got no answer in 35 s, canceled` | The controller fell silent while it was being paired |
| `bluetooth: paired and connected` | **Pair** went through |
| `bluetooth: a controller on its cable keeps the address it has` | A DualShock 3 or Navigation controller was plugged in, and BlueZ's question was answered no |
| `pair: search on`, `pair: paired a remote` | Steps of the Wii pairing |
| `link: ended a controller's Bluetooth link` | One of the settings above, or a macro, ended it |
| `DIAG SDL [7/3] BLE` | The reader for Bluetooth LE or one of its two drivers. The line goes on with what it did. |

PadForge's own lines about the Wii pairing are kept out of the log, because they list every Bluetooth device nearby.

## Trying it without a radio

Two of the program's own checks play BlueZ on a private D-Bus, so no radio and no controller takes part. Their sources are `PairCheck.cs` and `LinkCheck.cs` in `tools/box/corecheck`.

- `CoreCheck --pair` presses **Pair** while BlueZ answers, stays silent or asks for a code. It takes the adapter away and brings it back, and it looks at the window's families with an older and a newer BlueZ.
- `CoreCheck --link` creates controllers through `/dev/uhid` and lets them sit idle, charge and play sound. It also runs the macro step and reads the **Firmware** line of a Low Energy controller. After each case it prints what BlueZ was asked. It needs to run as `root`.

[Build and Publish](build-and-publish.md#the-programs-own-checks) shows how to start the first one.

## What has been tried

A real DualSense was paired in the window on a real Pi and drove a virtual controller over Bluetooth. A stand-in for a Wii Remote, a program that sends what the real one is documented to send, was paired by SYNC, but its connection fell silent within five seconds. Every kind of controller that the reader takes was run as a stand-in, and no real controller has held a link with the Pi over Bluetooth LE. No DualShock 3, Navigation controller or Move has connected over Bluetooth.

## Related pages

- [Pair over Bluetooth](../guides/bluetooth.md): the same window from the side of the person who uses it.
- [Input Path](input-path.md): what happens to a controller once it has its nodes.
- [Device Readers](device-readers.md): the readers for USB, serial ports and the network.
- [Wii Controllers](../devices/wii-controllers.md): extensions, the pointer and the DolphinBar.

*Last updated for PadForge Embedded 7.0.0.*
