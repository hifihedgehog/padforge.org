# Device Readers

*What reads the devices that SDL's Linux build does not: arcade boards, old serial controllers, DJI remotes, light guns, head trackers, MIDI, NFC and more. For each one: how the Pi reaches it, what PadForge gets, and what goes back.*

PadForge's fork of SDL has drivers for many devices that SDL itself does not know. Some of them exist for Windows alone, because they open their device with calls to Windows, or because the rule that lets them have a USB device is a rule for Windows. The other half of each driver, the part that knows the device's language, makes no system call at all.

So the Pi compiles the fork's protocol sources unchanged and puts a small file of its own around each one. That file opens the device the Linux way. The result ends up in SDL again, and PadForge reads it as it does on Windows.

Paths are written as on [Input Path](input-path.md): `PadForge.App/` and `PadForge.Engine/` are in PadForge's repository, `src/` is in the fork of SDL, and everything else is in this one.

## Three ways to hand a device over

| Way | Used by | What PadForge gets |
|---|---|---|
| A virtual joystick that the layer in front of SDL attaches | The readers in `tools/box/sdlbox`, and the reader for Bluetooth LE in `tools/box/sdlble` | A joystick from SDL |
| A virtual joystick that PadForge attaches itself | DualShock 3, SpaceMouse | A joystick from SDL |
| A row without SDL | MIDI devices, NFC readers, Falcons, analog keyboards, keyboard screens, headsets, microphones | An object with the interface `ISdlInputDevice`, the same one that wraps an SDL joystick |

The loop makes no difference between them. In each pass it asks every device for its state with the same call, `GetCurrentState`.

## How a reader in front of SDL works

`libsdlbox.so` lies between PadForge and SDL, as [Input Path](input-path.md#the-layer-in-front-of-it) describes. Each reader in it has three functions, declared in `tools/box/sdlbox/sdlbox.h`.

| Function | Runs | Does |
|---|---|---|
| `start` | Right after `SDL_Init` | Listens to its settings and looks for its device |
| `look` | Before SDL updates its joysticks, so in every pass of the loop | Takes what has arrived, opens a new device, closes one that left |
| `stop` | Before `SDL_Quit` | Closes everything |

`SDL_Init` starts them in this order: Rift DK1, iCade, USIO, the other USB devices, DJI over the network, DJI on a cable, serial ports, Konami, GunCon 2, Bluetooth LE. The one watch on `/dev/bus/usb` belongs to the USIO reader. The other USB readers go by its counter, so they come after it.

A reader describes each controller in a `struct pad`: name, IDs, type, number of axes, buttons, hats and sensors, a mapping row, a path, and a function that writes the current values. `pad_attach` does the rest.

1. It asks SDL whether there is a mapping row for this joystick already. SDL knows a virtual joystick by the bus number FF, a checksum of its name, the vendor, the product and the type. A row that you added stays.
2. If there is none, it adds the reader's own row.
3. It calls `SDL_AttachVirtualJoystick`.

From then on the device is a joystick like any other. While it is open, SDL calls the pad's function at each update, and the function hands over what the reader has.

A virtual joystick in SDL has no path, no serial number and no battery, so the layer answers these questions itself. The path is the kernel's name for the USB interface, such as `1-1.3:1.0`, or the hidraw node, the port or the network address. PadForge finds the row of a device without a serial number by this path. In another USB port the path is a different one, and the device gets the first free row of its model.

### USB devices

These readers use the kernel's own USB calls. The calls return at once, so no reader needs a thread. A few reads always wait in the kernel, and each look collects the ones that have finished.

The node of a new device can be there before udev has opened it to the program. A reader therefore tries every 100 ms, for 2 seconds after a USB device came. If the device still does not open, a line such as `Namco GunCon 2: a gun is connected and does not open` goes into the log.

A reader goes by the setting of SDL that the fork's driver has on Windows, `SDL_JOYSTICK_HIDAPI_ERGODEX` for example. The GunCon 2 and the P5 Glove are exceptions, because `sdlbox.c` uses their settings to turn the fork's own drivers off. All readers are on, and the page has no switch for them.

## USB devices, one by one

The files are in `tools/box/sdlbox`.

| Device | IDs | File | What PadForge gets | What goes back |
|---|---|---|---|---|
| Namco USIO, an arcade board | `0B9A:0910`, or `0B9A:0900` if it says that it is a USIO | `usio.c` | Two Taiko drums or four Tekken sticks | Requests for its inputs |
| Konami P3IO, from DanceDanceRevolution cabinets | `1CCF:8008` | `konami.c` | Two dance pads, one with 12 buttons and one with 9 | The commands that start it, then a question over and over to keep it going |
| Konami P4IO | `1CCF:8010` | `konami.c` | A joystick with 32 numbered buttons | A start command and a question about itself. Its lamps are left alone. |
| Namco GunCon 2, a light gun | `0B9A:016A` | `guncon.c` | X and Y, 6 buttons, a hat | One request for its report mode |
| Ergodex DX1, a pad with movable keys | `1603:0002` | `ergodex.c` | 52 buttons: 50 keys and the two buttons of the pad | The codes for its keys, at each connection |
| CH Products Multi-Function Panel | `068E:00F0` | `chmfp.c` | 102 buttons: 50 keys in green mode, the same 50 in red mode, and the two mode buttons | Nothing |
| Tacx head units T1904 and T1932 | `3561:1904`, `3561:1932` | `tacx.c` | 5 axes for steering, wheel speed, cadence, heart rate and resistance, and 4 buttons | A question for its version, and every 100 ms a frame that keeps the measurements coming and the brake off |
| NaturalPoint TrackIR 2 and 3 | `131D:0150`, `131D:0155` | `trackir.c` | 3 axes for the position and the size of the largest dot, and a button that is down while a dot is in view | The commands that start it, and one at the end that turns its infrared lights off |
| P5 Glove | `0D7F:0100` | `p5glove.c` | 5 axes for the fingers, 4 buttons | Nothing |
| DJI RC on a cable | `2CA3:1023` | `djirc.c` | A gamepad with both sticks and two dials | Requests for the sticks, over and over |
| Oculus Rift DK1 | `2833:0001`, with the maker's name "Oculus VR, Inc." | `riftdk1.c` | Yaw, pitch and roll as axes, an accelerometer and a gyro | Its setup, and a message every 3 seconds that keeps it sending |

The Rift is a HID device and comes through its hidraw node. All others are read as whole USB devices, so each has a rule in `tools/box-install/70-padforge-embedded.rules` that opens its node. `ergodex.c`, `chmfp.c`, `tacx.c`, `trackir.c` and `p5glove.c` share `vendorusb.c`, which finds the device, claims its interface and carries the reads and writes.

- The USIO has one ID in every cabinet, and its inputs mean something else in each game. On its row on **Devices** you choose **Read as Taiko Drums** or **Read as Tekken Sticks**. The board only speaks when it is asked. An answer that is not complete within 100 ms is given up, and after three of those in a row the joysticks go.
- The two pads of a P3IO appear once the board has answered. The fork can also give the P4IO's inputs the names of a jubeat or a DDR cabinet. PadForge does not ask for that, so its buttons are numbered.
- An Ergodex DX1 also has an interface that is an ordinary keyboard, and it stays one. Two of these pads are told apart by their USB port alone.
- The joystick of a Tacx head unit comes with the first measurement and goes one second after the last.
- The fork's own drivers for the GunCon 2 and the P5 Glove run on Linux as well. `sdlbox.c` turns them off, so that nothing is listed twice. The gun has its own reader here because it counts the lines of the picture, about 20 to 240 from top to bottom. SDL passes the axis of a real joystick on only once it has moved more than 409 from its first value, and a virtual joystick is exempt from that. The glove has one because the kernel gives it no hidraw node. SDL would have to read it through libusb, where its driver takes the glove's mouse for a second glove.

## iCade controllers

An iCade controller is a keyboard. It types one letter when you press a control and another when you let go. The ION iCade cabinet is known by its IDs, `15E4:0132`. Any other Bluetooth keyboard counts only after you have pressed **Read as iCade Controller** on its row on **Devices**.

`icade.c` gets the list of keyboards from `winshim.c`. PadForge's own Raw Input listener passes it every key, and the fork's decoder turns the letters into 8 buttons and a hat. Up to 8 of these controllers work at once. The row of a keyboard that is read this way goes to **Not Connected**, and the joystick takes its place.

## Serial controllers

`serial.c` reads controllers on a serial port: a USB adapter, a USB device that is a serial port itself, or the board's own port. Nothing on such a port says what hangs there, so you choose the port and the controller in the window **Pair a Controller**, in the family **Serial Controller (COM Port)**. PadForge writes your choices into one setting of SDL, `SDL_JOYSTICK_SERIAL`, as pairs of port and protocol.

| Kind | Protocols in the window |
|---|---|
| 3D mice and old joysticks | SpaceTec Spaceball 1003, 2003, 3003, 4000 FLX / SpaceTec SpaceOrb 360, SpaceBall Avenger / Magellan, SpaceMouse, Spaceball 5000, CadMan / Gravis Stinger / Logitech WingMan Warrior / Logitech CyberMan / I-Force |
| Remotes for models and drones | Zhen Hua RC / FlySky i-BUS / DJI RC-N1 / DJI Mavic Mini / DJI Phantom 3 / DJI Phantom 2 |
| Arcade boards | JVS I/O / Pony Canyon Master Controller / Konami BIO2 (beatmania IIDX) / Konami BIO2 (SOUND VOLTEX) / Konami KFCA (SOUND VOLTEX) / Konami PANB (Nostalgia) / Konami RVOL (MUSECA) / Konami MDXF (DanceDanceRevolution A) |
| Others | VRinsight CDU II, MCP Combo I / Kettler Ergometer |

- Up to 16 ports can be named, and one port can carry up to 4 controllers.
- Each port has a thread of its own, and that thread alone touches the port. If the port does not open, the thread tries again every second.
- An input that has no release of its own, such as a step of a dial or a coin, holds its button for 100 ms, so that the loop sees it.
- DJI remotes with the IDs `2CA3:1010`, `2CA3:1020` and `2CA3:1030` open without being named, because the IDs say what they are.
- Konami's boards stay closed until the list names one of them. The fork would open a BIO2 board by its ID too, but such a board shows no joystick before somebody has said which cabinet it comes from.
- Rumble goes back to one of them, the Logitech CyberMan. Forces go to an I-Force wheel or joystick. The other protocols send only what their device needs in order to report.

`winshim.c` finds the ports and gives them the names that Windows would use. It lists `ttyACM` and `ttyUSB` devices and the board's own port, unless the kernel writes its console there. The number from COM3 to COM256 is worked out from the IDs and the serial number of the device, or from its USB port if it has no serial number. So a port keeps its number when you plug it in again or restart the Pi.

## DJI remotes

| Way | Remotes | Read by |
|---|---|---|
| The network | DJI RC and DJI RC 2, on firmware that still opens TCP port 40007 | `djinet.c` |
| A cable, as a USB interface | DJI RC | `djirc.c` |
| A cable, as a serial port | DJI RC-N1, Mavic Mini, Phantom 2 and Phantom 3 | `serial.c` |

Over the network the reader dials only addresses that you added in the window **Pair a Controller**, in the family **DJI RC or RC 2 (Network)**. It takes up to 8. Each remote has a thread with its own connections. A remote is a gamepad with sticks, dials, 12 buttons and its battery level. After a second without stick positions the gamepad goes, and the reader dials again.

## Xbox controllers and Bluetooth LE

Two files in the same folder read nothing themselves.

- `gip.c` hands Microsoft's wired Xbox One, Elite and Series controllers from the kernel's driver to SDL's and back. [Input Path](input-path.md#xbox-controllers) says why. It also fills in the firmware version of a controller that has not told SDL its own.
- `ble.c` opens `libsdlble.so`, the reader for controllers that connect over Bluetooth LE. [Bluetooth Internals](bluetooth-internals.md#the-reader-for-bluetooth-le) covers it. Without that library the program runs on, and the log has a line that begins with `BLE: no reader`.

## What the layer answers in SDL's place

Linux describes force feedback in another way than Windows does. PadForge's code expects the answers of Windows, so the layer corrects a few of them.

| Call | What the layer does | Why |
|---|---|---|
| `SDL_GetHapticFeatures` | Takes the effect for two rumble motors out for a device that also has constant force | Linux adds rumble to every device with periodic effects. PadForge would take the wheel for a gamepad and close its force feedback. |
| `SDL_OpenHapticFromJoystick` | Says that a wheel has one force axis | Linux does not say how many there are, and SDL answers two. With one, PadForge puts the direction into the sign of the force. |
| `SDL_GetJoystickProperties` | Says that seven Thrustmaster and nine Fanatec wheels have rumble | PadForge drives these wheels with reports of its own, and starts that only for a device that says it has rumble or forces. On the Pi no kernel driver says so for them. |
| `SDL_OpenJoystick` | Says the same of four Fanatec pedals | The same |

## Readers in PadForge's own code

These are PadForge's classes. Where one of them asks Windows, a part made for the Pi answers.

| Device | Comes in through | Code | What PadForge gets | What goes back |
|---|---|---|---|---|
| DualShock 3, Navigation controller | hidraw | `Ds3DirectService.cs`, `tools/box/model/Ds3Node.cs` | 15 buttons, 6 axes, the pressure of 10 buttons, accelerometer and gyro. A Navigation controller has no motion. | Rumble and the four player lights |
| SpaceMouse and its relatives, from 3Dconnexion and Logitech | hidraw | `SpaceMouseService.cs` | 6 axes, 32 buttons | Nothing |
| MIDI devices | The ALSA sequencer | `MidiInputDevice.cs`, `tools/box/model/BoxMidiInput.cs` | 128 notes, 128 controllers and the pitch bend, from all channels together | Nothing |
| NFC readers | The service `pcscd` | `NfcReaderService.cs`, `NfcReaderDevice.cs` | A button for any tag and one for each tag you registered, held for 175 ms | The request for a tag's number |
| Novint Falcon | Force Dimension's own library | `Falcon/FalconDevice.cs`, `tools/box/model/shims/BoxForceDimension.cs` | 3 axes, 4 buttons | Forces |
| Analog keyboards | hidraw | `AnalogKeyboardHid.cs`, `AnalogKeyboardDevice.cs` | How far each key is down | What a model needs in order to report depth |
| Keyboard screens | hidraw, and libusb for the Logitech G19 | `KeyboardScreens/`, `tools/box/model/shims/BoxG19.cs` | The keys beside the screen | The picture |
| Sony headsets | hidraw, over Bluetooth | `SonyHeadsetHid.cs`, `SonyHeadsetMotionDevice.cs` | Turning, and an accelerometer if there is one | The setup that starts the sensor |

A name that does not begin with `tools/` is below `PadForge.App/Common/Input`, and `NfcReaderService.cs` is in `PadForge.App/Services`. Keyboards, mice, touchpads and pen tablets come through Raw Input, which [Input Path](input-path.md#keyboards-mice-and-touchpads) describes.

PadForge finds its HID devices by asking Windows for a list. On the Pi `tools/box/model/shims/BoxHidDevices.cs` gives that list from the hidraw nodes. The searches run at the start, for 10 seconds after `DeviceWatch.cs` has reported a change, and as long as a device that was found does not open.

### DualShock 3

The kernel's `hid-sony` stays on this controller, and PadForge reads and writes its hidraw node beside it. `Ds3Node.cs` picks the first node with Sony's vendor ID and the right product, so one DualShock 3 and one Navigation controller work at a time. The joystick has no serial number and no path of its own, and every DualShock 3 that you plug in uses the same row. Two reports to the controller are at least 150 ms apart, and rumble is sent again every 500 ms.

### MIDI

The kernel gives every MIDI device a client in the ALSA sequencer, and Linux's Bluetooth service does the same for one on Bluetooth. `BoxMidiInput.cs` opens the sequencer once and subscribes to the ports of each device that PadForge wants to read. The sequencer announces what comes and goes. If it refused these announcements, PadForge would look every 15 seconds instead.

- A device keeps its row by its USB IDs and its serial number, or by its USB port if it has none. A second device that comes out the same gets `-2` behind its ID.
- A sound card that the program may not open is asked again every second for five seconds and then left out. The log says so in a line with `MIDIINPUT`.
- Only notes, controllers and the pitch bend count. System messages have no input.

### NFC

One thread waits in the smart card service until a reader or a tag comes or goes, and reads the number of each new tag. `winshim.c` passes the calls to `libpcsclite.so.1`, the Linux form of the same interface. A rule in `tools/box-install/padforge-embedded-polkit.rules` lets the program's user ask the service. Without the service PadForge tries again after five seconds.

### Novint Falcon

The Falcon needs `libdhd.so`, a library that Force Dimension gives out and that does not come with PadForge Embedded. You pick the version for Linux on ARM on the page, and it goes into a folder `force-dimension` beside the program. A file for another kind of processor is refused. A thread of its own reads the position of the grip and sends the forces back in the same round.

## What nothing on the Pi reads

| Device | Why |
|---|---|
| MOGA in Mode A, Zeemote JS1, Chainpus BGP100, the Phonejoy pads of 2011 | They speak a serial protocol over Bluetooth. The fork's driver for it exists for Windows alone, and the Pi has no reader in its place. |
| Windows Mixed Reality motion controllers | The fork leaves them to other programs on Linux |
| PlayStation Move | PadForge's reader finds one only through a Windows driver |
| VR controllers | They reach PadForge through SteamVR or OpenXR, which run on a PC |

## Adding a reader

1. Find the protocol source in the fork. If it makes no system call, take it as it is.
2. Write a file in `tools/box/sdlbox` with a `start`, a `look` and a `stop`. `guncon.c` is a short one to begin from. A USB device with one interface to read fits into the frame of `vendorusb.c` and needs little more than its IDs, its endpoints and a decoder, as in `chmfp.c`.
3. Declare the three functions in `sdlbox.h` and call them in `sdlbox.c`, in `SDL_Init`, `SDL_Quit` and the function `look`. A USB reader has to come after the USIO's.
4. For a USB device, add a rule to `70-padforge-embedded.rules`. A HID device needs none, since every hidraw node is open to the program.
5. Name your file and the protocol sources in `tools/box-install/payload.sh`. The installer compiles them on the Pi with `gcc`.
6. Write a test beside it. `vendorusb-test.c`, `konami-test.c` and `dji-test.c` show how. The programs in `tools/linux-probe` play the device through the kernel's `raw_gadget`, so that the reader has a real USB device to open.

## What has been tried

Every reader on this page has run on a Pi with stand-ins alone, programs that send what the real device is documented to send. The hand-over of Microsoft's wired Xbox controllers from the kernel to SDL has too. For NFC the stand-in was a virtual reader, and for the Falcon it took the place of Force Dimension's library. Nobody has tried a Navigation controller.

## Related pages

- [Input Path](input-path.md): the way of every device, from the kernel to the loop.
- [Bluetooth Internals](bluetooth-internals.md): pairing and the reader for Bluetooth LE.
- [The Windows Layer](windows-layer.md): the library that answers for Raw Input, serial ports and the smart card service.
- [Supported Devices](../devices/supported.md): what you can plug in, for users.

*Last updated for PadForge Embedded 7.0.0.*
