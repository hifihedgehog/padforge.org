# USB Bridge Internals

*How a virtual controller gets from the program to the Pi's USB-C port: the kernel module, the bridge and its sockets, what the bridge answers by itself, how several controllers share one cable, and what happens when the computer sleeps or the cable is pulled.*

A virtual controller is an object inside PadForge. Your computer sees it because a second program presents it at the Pi's USB-C port. That program is the USB bridge, `usbip-gadget`, one C file. The bridge knows USB and very little about controllers. It passes each request of your computer to PadForge and each answer back. The descriptors, the reports and the answers are PadForge's, and [Virtual Controllers Internals](virtual-controllers-internals.md) says how they are made. Only the MIDI device is the bridge's own.

```mermaid
graph TB
    subgraph "PadForge"
        V0[virtual controller]
        V1[virtual controller]
        MIDI[MIDI]
    end
    subgraph "the sockets"
        S0[padforge-usbip-0.sock]
        S1[padforge-usbip-1.sock]
        S2[padforge-midi-2.sock]
    end
    B["the bridge<br/>usbip-gadget"]
    subgraph "the kernel"
        RAW["/dev/raw-gadget"]
        DWC["dwc2, the USB controller"]
    end
    PORT[the USB-C port]
    PC[your computer]

    V0 --- S0
    V1 --- S1
    MIDI --- S2
    S0 --- B
    S1 --- B
    S2 --- B
    B --- RAW
    RAW --- DWC
    DWC --- PORT
    PORT ---|cable| PC
```

Paths on this page are in the repository's folder `tools`, unless they begin with a slash.

## Files

| File | What it holds |
|---|---|
| `usb-gadget/usbip-gadget.c` | The bridge |
| `box-install/gadget-run` | The script that finds the USB controller and starts the bridge |
| `box/model/BoxGadget.cs` | What may share the port, and the bridge's starts, stops and restarts |
| `box/model/shims/BoundaryHidMaestro.cs` | The program's end of each socket, and which device gets which port number |
| `box/model/PortLink.cs` | Stops the motors when the computer goes away |
| `box/model/CableRoom.cs` | Finds a way to fit a controller that was left out |
| `box/model/shims/BoxInput.cs` | PadForge's own keyboard and mouse for macros and menus |
| `box/model/BoxMidi.cs` | The program's half of the MIDI device |
| `box/model/Xbox360Layout.cs` | The two layouts of a wired Xbox 360 controller |
| `box-install/dkms.conf`, `install.sh`, `70-padforge-embedded.rules`, `padforge-embedded.service` | The kernel module, the port's mode and the rights |
| `usb-gadget/persona.c`, `persona.py` and the scripts beside them | Test programs, which the installer leaves out |

## The port

The USB-C port of a Raspberry Pi is wired to a USB controller that Linux drives with `dwc2`. It can be a host or a device. One line in `/boot/firmware/config.txt` makes it a device:

```
dtoverlay=dwc2,dr_mode=peripheral
```

The installer adds the line, and it takes effect at the next start. The card image has it from the beginning. Linux then lists the controller under `/sys/class/udc`.

The port runs at one speed at a time, either full speed (12 Mbit/s) or high speed (480 Mbit/s). The bridge asks for the speed of the device that it presents. Besides endpoint 0, the controller has seven IN endpoints and seven OUT endpoints. IN is the direction to your computer.

## Raw Gadget

[Raw Gadget](https://github.com/xairy/raw-gadget) is a Linux kernel module that hands USB requests to an ordinary program through the file `/dev/raw-gadget`. An older kernel interface for this, GadgetFS, cuts each control request to 256 bytes. The report descriptor of a DualSense has 273.

The kernels of Raspberry Pi OS come without the module. The installer brings its source at one fixed commit, which `sources.sh` names. DKMS builds it for each installed kernel and again for each new one. The installer also installs the packages that bring a new kernel's headers along, because DKMS needs them.

`/etc/modules-load.d/padforge-embedded.conf` loads the module at the start. A udev rule gives `/dev/raw-gadget` to the group `_padforge` with mode 0660. The bridge needs nothing else, so it runs without root, as the same user `_padforge` as the program.

## How the bridge starts and stops

`BoxGadget` starts `gadget-run` with one argument for each device. The script checks that `/dev/raw-gadget` is there, takes the first USB controller under `/sys/class/udc` and runs the bridge on it.

| Argument of the bridge | Meaning |
|---|---|
| `SOCKET,BUSID` | One device, by its socket and its USB/IP bus ID |
| `gamepad:SOCKET,BUSID` | A wired Xbox 360 controller that shows the first of its four interfaces alone |
| `midi:PATH,NAME` | The MIDI device under this name |
| `--trace FILE` | Writes a line for each report that the computer took |
| `--probe SOCKET` | Reads one device as a computer would, without a USB port |
| `--rest CONTROLLER` | Makes the port quiet ([The quiet port](#the-quiet-port)) |

At its start the bridge connects to every socket, imports the devices and reads their descriptors. When there are several, it joins them into one. Then it opens `/dev/raw-gadget`, names the USB controller and the speed, and waits for events.

One bridge serves the whole port. A USB device cannot get new interfaces while it is connected. So each time a controller joins, leaves or gets another preset, `BoxGadget` stops the bridge and starts a new one for the devices that are there now. Your computer loses all of its controllers for about a second.

To stop the bridge, the program sends `SIGTERM` and repeats it every 200 ms until the script has ended. After 5 seconds it sends `SIGKILL`. A bridge that an earlier run of the program left behind is stopped the same way at the start.

A bridge that ends by itself is started again after 1 second. If that happens five times in a row, each time before it has run for a minute, the program starts it once a minute from then on. A bridge that has run for a minute counts from the beginning again, and so does a change of the controllers.

## The socket

Each device has a Unix stream socket of its own in the program's folder, `/var/lib/padforge-embedded/padforge-usbip-N.sock`. Its mode is 0600. N is a port number that the program gives out. Controllers get the lowest free number from 0 to 6. PadForge's own keyboard and mouse get 7 and 8, so they never take the number of a controller.

What goes over the socket is USB/IP, the format that carries USB over a network. HIDMaestro's devices speak it already, because on Windows a USB/IP driver is at the other end. All numbers in it are big-endian. The version is `0x0111`.

### The import

The bridge first asks for the device by its bus ID, which is `1-1` on port 0 and `1-2` on port 1.

| Message | Bytes | Content |
|---|---|---|
| Request | 40 | Version, code `0x8003`, status 0, the bus ID in 32 bytes |
| Answer | 320 | Version, code `0x0003`, status, then a block of 312 bytes about the device |

The bridge reads these fields of the block:

| Offset | Field |
|---|---|
| 288, 292 | Bus number and device number, which make up the device's address in every later packet |
| 296 | Speed: 2 is full, 3 is high |
| 300, 302, 304 | Vendor ID, product ID and version |
| 306 to 311 | Class, subclass, protocol, configuration value, number of configurations, number of interfaces |

The program waits up to 15 seconds for the import. It waits for the bridge and not for a computer. A virtual controller is ready with no cable plugged in.

### The transfers

Everything after that goes over the same connection. Each packet has a header of 48 bytes. The bridge sends a submit (command 1) and gets its answer (command 3). An unlink (command 2) takes a waiting transfer back, and command 4 answers that.

| Offset | In a submit | In the answer |
|---|---|---|
| 0 | 1 | 3 |
| 4 | Sequence number | The same number |
| 8 | Device: bus number and device number | |
| 12 | Direction, 1 for IN | |
| 16 | Endpoint number, without the direction | |
| 20 | Flags | Status: 0, or a negative Linux error number |
| 24 | Length of the data or of the buffer | Bytes that were moved |
| 28 | Start frame, always 0 | |
| 32 | Number of packets, or `0xffffffff` when the transfer is not sound | Number of packets |
| 36 | Interval of the endpoint | |
| 40 | The setup packet, 8 bytes, for endpoint 0 | |

Data for the device follows the header of the submit, and data from the device follows the header of the answer. A sound transfer ends with 16 bytes for each packet: offset, length, actual length and status.

All devices share one counter for the sequence numbers and one table of 64 transfers. The answers may come in any order. A read on an input endpoint has none until the device has something to send.

## Control requests

A computer sets a device up through endpoint 0. Not every request gets as far as the device.

| Request | Who answers |
|---|---|
| Set address, get status, and the standard set and clear feature | `dwc2`. The bridge never sees them. |
| Device descriptor and configuration descriptor of one device alone | The device. For a wired Xbox 360 controller with its gamepad interface alone, the bridge gives the shortened configuration. |
| The same with several devices on the port | The bridge, from the descriptor that it built |
| Strings, report descriptors, class requests, vendor requests | The device that the interface, endpoint or string belongs to |
| Set configuration | Every device. Then the bridge starts the endpoints. |
| Set interface | The device. The bridge stops the interface's endpoints before and starts those of the new setting after. |

The device has 5 seconds for an answer. For a request that reads, your computer gets the data or a stall. One without data is confirmed or refused as the device answers. For one that brings data, Raw Gadget confirms them to the computer as soon as the bridge fetches them. If the device then refuses them, only the log says so.

The bridge changes two things on the way:

- `bMaxPacketSize0` becomes 64, the packet size of endpoint 0 on this controller. A wired Xbox 360 controller says 8.
- A controller with force feedback gets two more reports in its descriptor, Block Load (`0x12`) and Pool (`0x13`). HIDMaestro's device answers both and does not declare them. Linux's force feedback driver accepts no device without them. The bridge also raises the descriptor's length wherever the device names it. `PADFORGE_PID_REPORTS=0` in the bridge's environment turns this off.

The same driver sends its force feedback reports to an OUT endpoint, and HIDMaestro's effect store listens on endpoint 0 only. For such an interface the bridge turns each report into a Set Report request. The computer's next control request waits until those are done, so that the order stays.

## Reports to the computer

One thread serves each IN endpoint. It asks the device for a report, gets it, and writes it to Raw Gadget. The write returns when the computer has taken the report. Then the thread waits until 1 ms before the computer's next poll and asks again. So the report carries what the controller did a moment before the poll, and not what it did right after the last one.

A device with nothing new leaves the read open. The computer's polls find nothing until there is something.

The time between two polls comes from `bInterval` in the endpoint's descriptor:

| Speed | Period |
|---|---|
| High | 2 to the power of (`bInterval` - 1), times 125 µs |
| Full | `bInterval` in ms, cut down to a power of two, 128 at most |

A computer may poll faster than the descriptor asks. In the first second, and then in one second out of 30, the thread asks without waiting and measures the gaps between reports that were ready. The median becomes the new period if it is shorter than the descriptor's. The log then has a line such as `in 0x81: the host polls every 1.000 ms, not 4.000`.

## Reports from the computer

One thread serves each OUT endpoint. It reads what the computer sent and hands it to the device, which passes it on to PadForge. In the rumble command of an Xbox One or Series controller, motor levels above 100 become 100. Linux's driver sends levels up to 127, and the scale ends at 100.

The bridge drops what a computer sends to the MIDI device.

## Sound

The presets **DualSense (PS5): Full**, **DualSense Edge (PS5): Full** and **DualShock 4 v2 (CUH-ZCT2): Full** have a sound card with a speaker and a microphone. Its endpoints exist only while the computer plays or records. The computer turns them on by choosing another setting of the interface.

A sound packet is due every millisecond. One that finds nobody waiting is lost, and nobody is told. So two threads share each endpoint. The first only takes packets from the computer or gives it packets. It runs ahead of ordinary threads (`SCHED_FIFO`, priority 20), which the service allows with `LimitRTPRIO=20`. The second carries the sound over the socket in batches of 4 ms.

| | Speaker | Microphone |
|---|---|---|
| Waiting in the program | Up to 8 batches | 2 reads of one batch |
| Held in the bridge | At most 32,768 bytes | 3 batches (12 ms) before the first packet goes out |
| When something is missing | Silence takes the place of a lost packet | Silence, until 3 batches are there again |
| When the two clocks differ | Each batch goes on as it comes, so no delay builds up | A packet is one sample longer or shorter now and then |

[Sound Internals](sound-internals.md) follows the sound from there.

## Several devices as one

A USB device port holds one device. When several controllers are on it, the bridge presents a composite, one device with all their interfaces.

| Part | What the computer gets |
|---|---|
| Vendor ID, product ID, version, names, serial number | Those of the first device |
| Device class | 0, which means that each interface says what it is |
| Configuration | One, with value 1 |
| Interfaces | Every device's, one after another, with new numbers |
| Endpoints | New numbers from 1 up, IN and OUT counted apart |
| Names of the other devices' interfaces | 16 string numbers for each device, from `0x40` on |
| Audio headers | The new numbers of the interfaces that they list |
| Power | The sum, 500 mA at most |

A request for an interface, an endpoint or one of these strings goes to its device, with the device's own number put back. Of the other requests, the ones that the bridge does not answer itself go to the first device.

`BoxGadget.Members` sets the order: the controllers by their port numbers, then keyboards, mice and MIDI by theirs. So the first device is the controller that came first, or the one that took its number after it left.

One device has one pair of IDs. Your computer therefore reads the IDs of the first device for all of them. A game that goes by the ID takes every one of them for the first controller.

## What fits on the port

One device alone may need no more than the seven IN and seven OUT endpoints of the port. For several there are three rules. `BoxGadget.Refusal` checks all of this before a device joins, and the bridge applies the three rules again to the descriptors that it read.

1. All devices have the same speed.
2. Every interface is HID or audio, with no descriptors other than those two bring. A MIDI device counts as audio.
3. Together they have at most seven IN and seven OUT endpoints. An endpoint that several settings of an interface use counts once.

These are the numbers for the default presets and the ones nearest to them:

| Preset | Speed | IN | OUT | Period of the input report | Shares the port |
|---|---|---|---|---|---|
| **Xbox Series X\|S Controller (Bluetooth)**, the default | full | 1 | 1 | 4 ms | no |
| **Xbox 360 Controller (Wired)**, four interfaces | full | 4 | 3 | 4 ms | no |
| The same with its gamepad interface alone | full | 1 | 1 | 4 ms | no |
| **DualSense (PS5): Full**, the default | high | 2 | 2 | 4 ms | yes |
| **DualSense Edge (PS5): Full** | high | 2 | 2 | 1 ms | yes |
| **DualSense (PS5)** | full | 1 | 1 | 1 ms | yes |
| **DualShock 4 v2 (CUH-ZCT2)** | full | 1 | 1 | 1 ms | yes |
| **DualShock 4 v2 (CUH-ZCT2): Full** | full | 2 | 2 | 4 ms | yes |
| **Nintendo Switch Pro Controller**, the default | full | 1 | 1 | 1 ms, with a new report every 15 ms | yes |
| **Nintendo Switch 2 Pro Controller: Full** | full | 2 | 2 | 4 ms | no |
| **Custom**, the default of Extended | full | 1 | 1 | 1 ms | yes |
| Keyboard + Mouse, the default pair | full | 2 | 1 | 1 ms | yes |
| MIDI | full | 1 | 1 | none | yes |
| PadForge's own keyboard and mouse | that of the others | 2 | 1 | 1 ms | yes |

So three **DualSense (PS5): Full** fit, with 6 IN and 6 OUT. Seven **Nintendo Switch Pro Controller** fit, with 7 and 7. A keyboard, a mouse and five controllers with one endpoint each way make 7 and 6. A **DualSense (PS5): Full** shares with no **Nintendo Switch Pro Controller**, because their speeds differ.

No rule counts the time on the cable. A millisecond at full speed has room for 1,500 bytes, before USB's own overhead. Seven controllers that each send and take a report of 64 bytes in every millisecond need 896 of them. A **DualSense (PS5): Full** gets 384 bytes of sound a millisecond and sends 192 from its microphone. At high speed a millisecond has room for 60,000.

## Why an Xbox controller is alone

The interfaces of an Xbox controller are neither HID nor audio. They are the maker's own kind, class `0xFF`, and Windows has a driver for the whole device. Rule 2 keeps such a device away from every other one, for two reasons:

- Two Xbox One or Series controllers joined into one device stopped Windows 11 with a blue screen, on both tries. The error was `7E`, while Microsoft's own driver `dc1-controller.sys` started.
- No Windows computer has been given a joined device with an Xbox 360 interface, so the bridge refuses to make one.

For tests, Linux can be host and device at once through its driver `dummy_hcd`. There several Xbox 360 controllers may join. Neither the bridge nor `BoxGadget.Refusal` allows it on the USB-C port. The layout **Gamepad interface alone** therefore changes what the computer sees, and not what fits beside it.

**Nintendo Switch 2 Pro Controller: Full** and **Steam Deck Controller (Composite)** have interfaces beyond HID and audio too. They are alone on the port for the same rule.

## A controller that does not fit

When the port refuses a device, PadForge marks the controller as failed and says in its message line that it could not be created. The devices on the port stay as they are. From then on `CableRoom` looks at such controllers twice a second.

It searches for one change of preset that gives every device room. The controller that was left out is tried first, then each controller on the port. For an Xbox, PlayStation or Nintendo controller it first tries the presets that the others have. The cable has one pair of IDs, so a game that goes by them then takes each controller for what it is. After that come two presets at most, without the one that the controller has already:

| The controller has | First | Then |
|---|---|---|
| A preset of the DualSense Edge | **DualSense Edge (PS5)** | **DualShock 4 v2 (CUH-ZCT2)** |
| Another preset of the DualSense | **DualSense (PS5)** | **DualShock 4 v2 (CUH-ZCT2)** |
| The type Xbox | **Xbox 360 Controller (Wired)** | **DualShock 4 v2 (CUH-ZCT2)** |
| The type Nintendo | **Nintendo Switch Pro Controller** | **DualShock 4 v2 (CUH-ZCT2)** |
| Any other PlayStation preset, or Extended | | **DualShock 4 v2 (CUH-ZCT2)** |
| The type Keyboard + Mouse or MIDI | | |

The Xbox 360 preset helps only with `dummy_hcd`. For the USB-C port the search goes on to the DualShock 4, which asks for little: one HID interface, one endpoint each way, full speed.

The result stands in the message line and at the head of the controller's page:

| Text | When |
|---|---|
| *This controller cannot share the USB cable with the others. It can once it is set to DualSense (PS5).* | A change on this controller helps. |
| *This controller cannot share the USB cable with the others. It can once Virtual Controller 1 is set to DualSense (PS5).* | A change on another one helps. |
| *This controller cannot share the USB cable with the others. Turn one of them off to use it.* | No single change helps. |

If the preset belongs to another type, the type stands before it: *PlayStation, DualShock 4 v2 (CUH-ZCT2)*.

An example: a **DualSense (PS5): Full** is on the port, at high speed. A Nintendo controller is added, at full speed. The DualShock 4 on its slot would not help, because it runs at full speed too. **DualSense (PS5)** on the first slot does, and that is what the page says.

`CableRoom` changes no preset by itself. It keeps looking, and when two looks in a row find room, it has PadForge make the controller again. The log then says `cable-room: slot 1 has room now, and its controller is made again`. Slots count from 0 there. A controller whose own device is switched on comes before one whose device is off.

## PadForge's own keyboard and mouse

Macros and menus can press keys, type text and move the pointer. A virtual controller cannot send any of that, so `BoxInput` puts a keyboard and a mouse of its own on the port. They take 2 IN endpoints and 1 OUT.

They join once a controller in use has a macro or a menu with such a step, and no controller has come or gone for 3 seconds. The keyboard comes first and the mouse after it, so the bridge starts twice. They run at the speed of the devices that are there. They stay from then on, since each change takes all devices off the computer for a moment.

A controller comes first. If a new one fits only without the pair, the pair leaves in the same start of the bridge. It comes back when it fits again. Beside an Xbox controller it never does, and the page says so over the macros.

## Reset, sleep and a pulled cable

| Line in the log | What happened | What the bridge does |
|---|---|---|
| `connect` | The bridge has the USB controller. No computer has to be there. | Waits |
| `disconnect` | The computer reset the port, or the power on the cable went away. `dwc2` reports both in this way. | Stops the endpoints, takes waiting reads back and resets every device |
| `reset` | A reset on a USB controller that reports it as such | The same |
| `suspend` | The cable went quiet. The computer sleeps, it put the port to rest, or it is no longer there. | Keeps the endpoints and the reports |
| `resume` | It is back | Goes on |

A computer may reset a port that it has set up already. `disconnect` then stands in the log although nobody touched the cable. A new `endpoints on` line after it says that the computer has set the device up again.

While the port sleeps, `dwc2` takes no new report. The thread keeps the one it has and writes it after the wake. A key that you let go during the sleep therefore does not stay down on the computer. The bridge sends no wake signal, so a button press does not wake a sleeping computer.

The program reads the bridge's lines. On `disconnect`, `reset` and `suspend`, and when the bridge ends, `PortLink` sets the four motor values and the game's force to zero for each controller on the port. Without this your real controller would go on rumbling at the last strength. Its lights keep what the computer sent last. PadForge's own keyboard lets go of all keys.

## The quiet port

From the start of the Pi on, `dwc2` tells the computer that a device is there, and nothing answers behind it. Windows would then list an unknown USB device whose descriptor request failed.

So the service's first step is `gadget-run --rest`. It takes the USB controller through Raw Gadget and lets it go again. After that the port is quiet until the first controller comes. It is quiet again after the last one has left, because the bridge ends then and closes `/dev/raw-gadget`.

The step runs as root. That early, udev may not have opened the file to the program's group yet.

## The log

The bridge's lines go to the journal among the program's own: `sudo journalctl -b -u padforge-embedded`. Most begin with the seconds since the Pi was started.

| Line | Meaning |
|---|---|
| `gadget-run: /dev/raw-gadget is missing, so the raw_gadget module is not loaded` | DKMS built nothing for this kernel, or the module did not load. |
| `gadget-run: no USB device controller under /sys/class/udc` | The line in `config.txt` is missing, or the Pi has not been restarted since. |
| `imported 1-1: 054c:0ce6, ...` | The bridge got a device from the program. |
| `composite: device 1 is interfaces 4 to 7` | How several devices were joined. Devices count from 0. |
| `start: 054c:0ce6 on NAME at high speed, configuration 1, 227 bytes` | The device is on the port. |
| `setup 80 06 00 01 00 00 12 00 -> 18 bytes` | A control request and its outcome |
| `endpoints on at high speed, address/bInterval: 0x84/6 0x03/6` | The computer has set the device up. |
| `interface 1 setting 1, address/bInterval: 0x01/4(sound)` | The computer opened the speaker. |
| `the devices cannot share the port: ...` | The bridge's own check refused a joined device. |
| `box-gadget: the bridge ended while its port was plugged in. Starting it again.` | It ended by itself. |
| `box-gadget: the bridge ended while its port was plugged in, five times in a row. Starting it again in a minute.` | It keeps ending. From here on, a line that the bridge says at every start stands in the log once. |

A game can send rumble 1,000 times a second. Each OUT endpoint, and endpoint 0 for class and vendor requests, may therefore write 200 lines and earns one more every 10 minutes. A line such as `out 0x03: 512 reports without a line` counts the rest.

`--trace FILE` adds a line a second for each IN endpoint, with the number of reports, the gaps between them and how long the program took to answer. The file gets the time and the first 16 bytes of each report. The service does not use it. To turn it on, add `--trace` and a path to the program's own command line in the service, and take it out again, because a trace grows without a limit.

## Tests without PadForge

`usbip-gadget --probe SOCKET` prints the descriptors and the first reports of a device that no bridge holds. It asks for the bus ID `1-1`, which is port 0. Its last line starts with `probe:`. Its exit status is 0 when a report came, 3 when none came within 3 seconds, 4 when the device has no input endpoint for reports, and 5 when a report descriptor came incomplete. A Nintendo controller waits for the computer's first word, so 3 is right for it.

`persona.py` compiles one of HIDMaestro's profiles into a file, and `persona.c` presents that file through Raw Gadget. This shows what a computer makes of a profile when no PadForge is involved. On the computer's side, `list-nodes.ps1` lists what Windows made of the device, `sdl-watch.py` prints what SDL reads and sends rumble, `hid-watch.py` counts raw reports, `haptic-watch.py` plays forces and `midi-watch.py` prints MIDI messages.

## What has been tried

A Raspberry Pi 400 has presented controllers through the bridge to one computer with Windows 11: one Xbox, one PlayStation, one Nintendo and one Extended controller, two **Nintendo Switch Pro Controller** as one device, two **DualSense (PS5): Full** as one device, an Extended controller beside a keyboard and a mouse, and the MIDI device. The sound endpoints, several Xbox 360 controllers and PadForge's own keyboard and mouse have run only with the Pi's own Linux as the computer. A sleeping computer and the return of a controller that did not fit have run only with a stand-in for the port. More than two game controllers on a real cable have not been tried.

## Related pages

- [Virtual Controllers Internals](virtual-controllers-internals.md): where the descriptors and reports come from.
- [Several controllers on one cable](../guides/several-controllers.md): the same limits for the person who plays.
- [Installer Internals](installer-internals.md): the kernel module and the line in `config.txt`.
- [Services and Rights](services-and-rights.md): the user `_padforge`, its groups and its limits.
- [Logs and Diagnostics](logs-and-diagnostics.md): the other lines of the log.

*Last updated for PadForge Embedded 7.1.0.*
