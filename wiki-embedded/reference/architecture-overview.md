# Architecture Overview

*Which programs run on the Pi, how a button press reaches your computer, how rumble comes back, which threads do the work, and where each part stands in the source.*

PadForge Embedded is PadForge's own source, compiled for Linux. Around it stand the Pi's own parts: a layer that answers in place of Windows, a page server that shows PadForge's window in a browser, pages for a display at the Pi, and a bridge that puts the virtual controllers on the USB cable. This page shows how they fit together. Each part has an article of its own in this reference.

A path begins at the root of the repository. One that begins with `PadForge.App/` or `PadForge.Engine/` is in PadForge's repository, at the commit that `tools/box/padforge.source` names.

## The whole way in one picture

```text
  controllers                                             your computer
    |    ^                                                  ^    |
    |    |  USB, Bluetooth, radio adapter        USB cable  |    |
    v    |                                                  |    v
 +--------------------------- Linux kernel ---------------------------+
 |  hidraw nodes, input events, USB devices            Raw Gadget     |
 +--|----^--------------------------------------------------^----|----+
    v    |                                                  |    v
 +----------------------------------------+  +-------------------------+
 | CoreCheck                              |  | usbip-gadget            |
 |                                        |  |                         |
 |  SDL and the readers around it         |  |  a thread for each      |
 |      |    ^                            |  |  endpoint               |
 |      v    |                            |  +-------------------------+
 |  input loop, 1,000 passes a second     |          ^    |
 |      |    ^                            |          |    |  USB/IP on
 |      v    |                            |          |    |  a Unix
 |  HIDMaestro's emulated USB devices ----|----------+    |  socket
 |                                   <----|---------------+
 |                                        |
 |  model thread: settings, view models   |
 |      |                    |            |
 |  page server           display         |
 +------|--------------------|------------+
        v                    v
  browser, port 8088    screen at the HDMI port
```

Presses go down on the left and up on the right. Rumble, lights and force feedback go the other way.

## The programs

| Program | Unit | Runs as | What it does |
|---|---|---|---|
| `CoreCheck --serve` | `padforge-embedded.service` | `_padforge` | PadForge, the page server and the display, in one process |
| `usbip-gadget` | None. The program starts it through the script `gadget-run`. | `_padforge` | Puts all virtual controllers on the USB port |
| `setup-helper` | `padforge-embedded-setup.service` | `root` | Opens the setup network while the Pi has no other, and joins the one you pick |
| `setup-redirect` | `padforge-embedded-setup-redirect.socket` | A user made for each connection | Answers port 80 and sends the browser on to port 8088 |
| `update-helper` | `padforge-embedded-update.service` | `root` | Checks a downloaded update and installs it |
| `bootloader-settings` | `padforge-embedded-bootloader.service` | `root` | Updates the board's bootloader and turns off its network install, once after an installation |

The units are in `tools/box-install`. The program itself is a .NET 10 program that brings its own runtime. It is called `CoreCheck` because it also holds the tests of its parts, each behind a switch of its own. `--serve` is the switch for the installed program.

The program has no rights of `root`. A network to join and an update to install need them, so each of the two helpers takes a few fixed questions on a Unix socket. [Services and Rights](services-and-rights.md) lists what each program may do.

## Inside the program

| Part | Source | What it does |
|---|---|---|
| PadForge | `PadForge.App/`, `PadForge.Engine/` | Devices, mappings, macros, profiles, lighting, force feedback, Remote Link. It is the code that runs on Windows. |
| The start | `tools/box/model/BoxCore.cs` | Makes PadForge's application object and its services in the order in which PadForge's window makes them, and starts the engine |
| The model thread | `tools/box/model/CoreHost.cs` | Plays the thread that draws PadForge's window on Windows |
| The Windows layer | `tools/box/model/shims`, `tools/box/winshim` | Answers where PadForge calls WPF or Windows. It has [its own article](windows-layer.md). |
| SDL | PadForge's fork of SDL, `tools/box/sdlbox`, `tools/box/sdlble` | Reads the controllers. A layer in front of SDL adds readers for devices that SDL does not read on Linux. |
| HIDMaestro | `HIDMaestro.Core`, `tools/box/model/shims/BoundaryHidMaestro.cs` | Emulates the USB device of each virtual controller. A Keyboard + Mouse slot has two. |
| The USB port | `tools/box/model/BoxGadget.cs` | Starts and stops the bridge, and decides which devices fit on the port together |
| The page | `tools/box/model/PageServer.cs`, `tools/box/web` | Serves PadForge's page and carries its state to each browser |
| The display | `tools/box/model/screen`, `tools/libboxscreen` | Draws the pages at the HDMI port, and decodes and shows a PC's picture for Remote Play |

## From a button to your computer

1. The controller sends a report over USB, Bluetooth or its adapter, and the kernel hands it to SDL.

2. The input loop wakes for its next pass. It is `PollingLoop` in `PadForge.App/Common/Input/InputManager.cs` and runs up to 1,000 passes a second unless you set another rate. Each pass begins with `SDL_UpdateJoysticks`, which takes in what the controllers have sent.

3. The pass runs PadForge's six steps:

    | Step | Method | What happens |
    |---|---|---|
    | 1 | `UpdateDevices` | Opens controllers that came and lets go of those that went. It runs every 2 seconds, not in every pass, and every 5 while the loop rests. |
    | 2 | `UpdateInputStates` | Reads the state of every device. The slot's rumble goes to the controller here too. |
    | 3 | `UpdateOutputStates` | Runs the mapping rows, dead zones and curves of each device in each slot |
    | 4 | `CombineOutputStates`, `EvaluateMacros` | Makes one state of all devices in a slot, then lets the macros change it |
    | 5 | `UpdateVirtualDevices` | Makes and removes virtual controllers, and hands each one its new state |
    | 6 | `PublishSteeringAngles` | Notes each slot's steering angle for the page and for steering rumble |

4. Step 5 hands the state to HIDMaestro. `HMController.SubmitState` writes it to memory that the emulated device shares, and signals an event. For most presets the input loop makes this call itself. A preset whose call can wait gets a thread in between, so that it never holds up the loop.

5. The emulated device takes the report. Its thread `HMUsbipInput_N` wakes and answers the read that the bridge has waiting. If no read waits, the report is kept for the next one, and a newer report takes its place. A keyboard or a mouse keeps its reports in a queue, so that a quick key press is not lost.

6. The answer crosses a Unix socket in the USB/IP format. In `usbip-gadget` the thread of that endpoint writes it to Raw Gadget, and the USB port gives it to your computer at the computer's next poll. Where a computer polls less often than once a millisecond, the bridge waits and asks the device one millisecond before the next poll. Your computer then gets a fresh state and not one from the time of its last poll.

PadForge's six steps are the same files as on Windows, but for a few lines. What follows Step 5 differs. On Windows a driver plugs the device into the same PC. Here the bridge plugs it into another computer.

[Input Path](input-path.md), [Virtual Controllers Internals](virtual-controllers-internals.md) and [USB Bridge Internals](usb-bridge-internals.md) follow the three stretches in detail.

## Rumble on its way back

1. Your computer sends a report to the virtual controller. The bridge's thread for that endpoint reads it from Raw Gadget and sends it over the socket to the emulated device. A request on the control endpoint goes to the device as well.

2. The device puts the report in a ring in memory. The thread `HMOutputReader_N` looks into that ring every 8 ms and hands everything it finds to PadForge. On Windows an event wakes this thread. .NET on Linux cannot wait for that event, so `libwinshim.so` refuses to open it, and HIDMaestro looks by the clock instead. A rumble can wait up to 8 ms here.

3. PadForge decodes it. `PadForge.App/Common/Input/HMaestroVirtualController.cs` reads the motors out of the report and writes them to the slot.

4. In the next pass of the input loop, Step 2 hands the slot's motors to every controller in it. A controller that is in several slots gets the larger value of each motor.

5. Most controllers get their rumble through SDL. A DualSense or a DualShock 4 is an exception: PadForge writes one report to it that holds rumble, lights and trigger effects together, and `UserEffectsDispatcher` is the only place that writes it. Logitech, Fanatec and Thrustmaster wheels take the reports of their makers. [Outputs to Devices](device-outputs-internals.md) has each way.

If the link to your computer goes down, `tools/box/model/PortLink.cs` sets the slot's motors and forces to zero. Otherwise a controller would go on shaking with the last level it was sent. The link counts as down when the port reports a reset, a disconnect or a suspend, and when the bridge ends or starts again.

## Threads and rates

These are the threads to know first. Sound, MIDI, touch panels and the readers beside SDL have threads of their own, and the articles about them describe those.

| Thread | Runs | Work |
|---|---|---|
| `PadForge.InputManager` | Up to 1,000 passes a second, or the rate that is set. About 20 a second [while it rests](input-path.md#the-polling-rate). | The input loop |
| `model` | When work arrives, and after 50 ms at the latest | Every service and view model of PadForge. PadForge's own pass for its window runs here every 33 ms, and so does the pass that sends changes to open pages. |
| `HMUsbipInput_N`, one for each emulated device | When the loop has written a state | Answers the bridge's read with the new report |
| `HMOutputReader_N`, one for each emulated device | Every 8 ms | Takes what your computer sent |
| `BoxUsbipConn`, one for each connection of the bridge | When a request comes | Reads the bridge's requests |
| In `usbip-gadget`: one for each endpoint | At the rate at which your computer polls | Moves reports between the socket and the USB port |
| In `usbip-gadget`: two for each sound endpoint | At every USB packet, and every 4 ms | One keeps the packets on time, the other carries the sound |
| `box display` | At a change, and every 50 to 100 ms while a display is connected | The display's pages, and the request for a PC's picture |
| `box screen` | At each picture | Shows pictures on the display |
| `device watch` | When the kernel reports a change | Tells PadForge about controllers and sound cards that came or went |

### The rate of the input loop

With no rate saved, PadForge measures how long a pass takes when its engine starts. It then picks the fastest of its levels, 1,000 passes a second at most, that stays within a budget. On a PC the budget is 0.5 percent of the whole processor, since games run beside it. On the Pi it is half of one core (`tools/box/model/BoxRatePick.cs`). A rate that you set yourself can be anything from 60 to 10,000.

### Priorities

PadForge gives some of its threads a higher priority, which .NET ignores on Linux. So the Windows layer does it: a thread that calls Windows' `timeBeginPeriod` gets the real-time class `SCHED_FIFO` with priority 10 from `libwinshim.so`. These are the input loop and the threads that time sound and vibration for controllers. The bridge's threads for sound have priority 20. `LimitRTPRIO=20` in `padforge-embedded.service` allows both.

### What belongs to the model thread

PadForge's view models and dialogs belong to the model thread, as they belong to the window's thread on Windows. Work from any other thread goes into its queue: PadForge's through WPF's `Dispatcher`, whose stand-in is in `WpfShims.cs`, and the Pi's own through `BoxCore.Post`. The queue runs in the order in which the work came. A dialog that waits for an answer goes on running the queue meanwhile, so every open page keeps getting its changes.

The model thread never waits for a browser. What it has for a page goes into a queue for that page, and a page whose queue is full is cut off and connects again.

## Start and stop

Before the program starts, its unit does three things. It takes the USB port off the bus, so that Windows does not list an unknown device meanwhile. It waits until the kernel's events from the boot have been handled, for 30 seconds at most. It sets the processor to its full speed.

Then `Serve` in `tools/box/corecheck/Program.cs` runs:

1. An update that was downloaded and waits goes to the update helper, and the program ends. The helper starts it again afterward.
2. The page's port is noted, so that none of PadForge's own listeners takes it.
3. The thread `model` starts. It makes PadForge's application object and its services, reads the settings, gives the work that this has caused one second, and starts the engine. The input loop runs from here on.
4. The display's thread starts.
5. The page server opens port 8088.

Step 3 may take two minutes. If PadForge's services do not run by then, the program ends with an error.

At `SIGTERM` the page server stops first, then the display. Then PadForge closes as its window would on Windows: it saves its settings and stops the engine, which takes the virtual controllers off your computer. The program waits up to 35 seconds for that, and the unit allows 40.

If the program ends with an error, systemd starts it again after 3 seconds. If only the bridge ends, the program starts it again after 1 second. When it ends for the sixth time within a minute, the port stays empty until a controller joins, leaves or changes.

## What is PadForge's and what is the Pi's own

| From | What goes in | How |
|---|---|---|
| PadForge's app and its Steam Workshop reader | 895 files, about 422,000 lines | Whole |
| PadForge's app, and one file of its engine | About 128,000 lines out of 158 more files | By line ranges |
| PadForge's engine | Its own project, all files but one | Compiled as `PadForge.Engine.dll` |
| PadForge's texts | English and every translation | Whole |
| HIDMaestro | `HIDMaestro.Core` with its controller presets | Compiled without a changed line of source |
| SDL | PadForge's fork | Built for Linux at a fixed commit |

The rest is the Pi's own. In `tools/box/model` that is about 230 C# files with 67,000 lines, `shims` and `screen` included. `winshim.c` has about 13,000 lines of C, and the bridge has 3,100. The readers beside SDL, the page, the display's library, the installer with its helpers and the card image come on top.

Two rules follow from this split:

- What PadForge has comes from PadForge. The build makes its copy of PadForge's source from one commit and stops if the files are not that commit's.
- What fails on the Pi alone is repaired in the Pi's own files. A few lines of PadForge's engine are changed in a copy as it is compiled, and [The Windows Layer](windows-layer.md#what-the-build-changes-in-its-copy) lists them.

## The source folders

| Folder | What is in it |
|---|---|
| `tools/box/model` | The program's library: the start, the page server, Bluetooth, files, and the lists that say which of PadForge's files go in |
| `tools/box/model/shims` | Stand-ins for WPF, and for code of PadForge that talks to Windows |
| `tools/box/model/screen` | The display's pages, Remote Play at the display, keyboards, mice and touch panels |
| `tools/box/model/engine-linux` | The project that compiles PadForge's engine for Linux |
| `tools/box/model/words` | The Pi's own texts in PadForge's other languages |
| `tools/box/corecheck` | `Program.cs` with `--serve`, and the tests behind the other switches |
| `tools/box/web` | The page: HTML, CSS and JavaScript |
| `tools/box/page-check` | Tests of the page in a browser |
| `tools/box/winshim` | `libwinshim.so`, which answers calls into Windows' libraries |
| `tools/box/sdlbox`, `tools/box/sdlble` | The layer in front of SDL and its readers |
| `tools/box/hidmaestro-linux` | The project that compiles HIDMaestro's core for Linux |
| `tools/box/httplistener` | The HTTP listener, from .NET's source |
| `tools/usb-gadget` | The bridge, and small programs that show what a computer gets from it |
| `tools/libboxscreen` | Video decoders and the output to the display |
| `tools/libboxsound`, `tools/libvosk` | The decoder of AAC, M4A and WMA sounds, and the speech recognizer |
| `tools/box-install` | The installer, the units, the helpers and the rules for devices |
| `tools/box-image` | The card image and the release |
| `tools/linux-probe` | Stand-in devices and other programs for tests |
| `tools/stacks` | Two tools that [show where each thread stands](logs-and-diagnostics.md#where-every-thread-stands) |

`BUILDING.md` at the root says how to compile all of it, and [Build and Publish](build-and-publish.md) explains the steps.

## Limits

- One computer at a time. The bridge uses the first USB device controller that the kernel lists under `/sys/class/udc`.
- At most seven devices on that port, and fewer when their endpoints run out. The program counts on seven in each direction. A virtual controller with an interface that is neither HID nor sound, such as an Xbox 360 controller, has the port to itself. [Several controllers on one cable](../guides/several-controllers.md) has the combinations.
- When a virtual controller comes, goes or gets another preset, the bridge starts anew, since your computer has all of them as one USB device. It sees every one of them go and come back.
- PadForge has 16 slots, here as on Windows.

## Related pages

- [The Windows Layer](windows-layer.md): how PadForge's source compiles and runs without Windows.
- [Input Path](input-path.md): the six steps in detail.
- [USB Bridge Internals](usb-bridge-internals.md): from the socket to the cable.
- [Page Server Internals](page-server-internals.md): how the page gets PadForge's state.
- [Services and Rights](services-and-rights.md): the units and what each may do.

*Last updated for PadForge Embedded 7.0.0.*
