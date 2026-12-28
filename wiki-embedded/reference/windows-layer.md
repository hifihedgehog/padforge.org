# The Windows Layer

*How PadForge's source, written for Windows, compiles and runs on the Pi, what stands in for Windows there, and how a new commit of PadForge is taken.*

PadForge is a WPF program that calls Windows' own libraries. .NET on Linux has neither. The Pi still runs PadForge's source and not a rewrite of it. These parts make that work:

| Part | How much | Where |
|---|---|---|
| PadForge's files as they are | 896 files | `tools/box/model/closure.txt` |
| Lines out of files that need Windows somewhere | About 1,070 ranges out of 159 files | `tools/box/model/lines.json` |
| Stand-ins in C# for WPF's types and for code that talks to Windows | 44 files, about 19,000 lines | `tools/box/model/shims` |
| A library in C that answers calls into Windows' libraries | 162 functions of Windows, about 13,000 lines | `tools/box/winshim/winshim.c` |
| Changes to PadForge's engine in the build's own copy | Nine places, and one file | `tools/box/build.sh`, `tools/box/model/engine-linux` |

A path below begins at the root of the repository. One that begins with `PadForge.App/` or `PadForge.Engine/` is in PadForge's repository. In the source, names that begin with `Box` are the Pi's own.

## Where the source comes from

`tools/box/padforge.source` names one commit of PadForge and the hash of the tree that the commit holds. `tools/box/build.sh` copies that commit to `../work/pf` and compares the hash of what it got. It writes nothing into the clone in `../sources`. The file can also name a second commit, which is then picked on top of the first. In this version that line is empty.

Three libraries come out of the source:

| Library | Made from |
|---|---|
| `PadForge.Engine.dll` | PadForge's engine, by the project in `tools/box/model/engine-linux` |
| `HIDMaestro.Core.dll` | HIDMaestro's core at one fixed commit, by the project in `tools/box/hidmaestro-linux` |
| `BoxModel.dll` | The files and lines of PadForge's app, the stand-ins, the page server and the display, by `tools/box/model/BoxModel.csproj` |

`BoxModel.csproj` has the language settings of PadForge's own project, so the compiler reads a file the same way in both.

## Files that go in whole

`closure.txt` has one path on each line. 860 of the files are from PadForge's app and 36 from its Steam Workshop reader. `corebuild.sh` in `tools/box/corecheck/build` makes a list for the compiler out of them, and each file is compiled from `../work/pf` without a change.

467 of these files are PadForge's input code, 176 its services and 89 its view models. Of the 48 files of `InputManager`, the class with the input loop, 42 go in whole and 6 by line ranges.

PadForge's app has 203 more C# files that are in neither list. Most of them are parts of a WPF window: controls, converters, the code behind a page, the classes of the 3D models. Others act on the PC they run on, such as Remote Play's sender and the start with Windows. The compiler never sees these files, and nothing warns about them until other code names one of their types.

## Files that go in by line ranges

`MainWindow.xaml.cs` cannot compile without WPF, but the code behind many of its buttons can. Other files are right except for one call to Windows. `lines.json` takes such files apart. Its 219 entries each write one new file, and `lines.py` puts it together. This entry replaces a single line of its file. A comment and four of the lines to check are left out here:

```json
{
  "name": "DirectBackends.cs",
  "source": "PadForge.App/Common/Input/Peripherals/DirectBackends.cs",
  "parts": [
    { "first": 1, "last": 60 },
    { "text": "            Add(backends, OutputFamily.TouchSenseUnit, () => new TouchSenseBackend(null, BoxTouchSense.ChannelOf, BoxTouchSense.Find));" },
    { "first": 62, "last": 82 }
  ],
  "check": {
    "61": "Add(backends, OutputFamily.TouchSenseUnit, () => new TouchSenseBackend());"
  },
  "prefix": "",
  "suffix": "",
  "sha": "9446962d33fab3c5",
  "left": "8010f4e8455a810c"
}
```

On a PC, PadForge reaches the motor of a TouchSense mouse through WinUSB. The Pi's line gives the same class two functions of its own. One finds the mouse among the kernel's `hidraw` nodes, and the other writes to that node. The rest of the file stays PadForge's.

| Key | What it holds |
|---|---|
| `parts` | Ranges of PadForge's file, copied byte for byte, and the Pi's own text between them. An entry with a single range has `first` and `last` in their place. |
| `prefix`, `suffix` | The namespace and class lines around a block that comes out of the middle of a file, and the closing braces |
| `check` | Lines of the source that must hold the text given here |
| `sha` | The start of the SHA-256 of every line that is copied |
| `left` | The same of the lines that the Pi's own text replaces |

Each file that comes out begins with a line that says where it is from, so you can go from an error of the compiler back to PadForge's file:

```csharp
// Lines 1-60 and 62-82 of PadForge.App/Common/Input/Peripherals/DirectBackends.cs at 01e407fde, copied unchanged. Lines 61-61 are left out.
```

The Pi's own text comes to about 4,600 lines in all, against 128,000 lines that are copied. Most of these texts have a comment with the reason, and many name the lines that they replace.

## What the build changes in its copy

PadForge's engine has a project of its own and goes in as a library. `build.sh` copies it to `../work/engine`, puts the files of `tools/box/model/engine-linux` beside it and changes this there:

| File of `PadForge.Engine` | Change | Reason |
|---|---|---|
| `RemoteLink/LinkServer.cs`, three lines, and `RemoteLink/LinkServer.RemotePlay.cs`, one | A datagram that nobody waits for goes out through `SendNow.To` | On Linux a plain send waits while the socket's buffer is full. `SendNow.To` drops the datagram instead. |
| `Common/AnalogKeyboard/Routes/RongYuanRoutes.cs`, five places | `SafeWaitHandle` becomes `BoxTimerHandle` | .NET on Linux closes a `SafeWaitHandle` in its own runtime, which does not know a timer of the Windows layer |
| `RemotePlay/Media/MediaWait.cs` | Left out. The file of the same name in `engine-linux` takes its place. | It waits on a Windows timer. The Pi's file waits with `ppoll`. |

Two more files in `engine-linux` replace something of .NET. `DataProtection.cs` encrypts the secrets in PadForge's settings, which Windows does for PadForge on a PC. It uses AES with a key that only the program's user can read. `Socket.cs` leaves out one call to a socket that .NET refuses on Linux.

HIDMaestro's core is compiled without a changed line. Its project leaves out the driver and the installers for Windows. .NET's own HTTP listener is compiled from .NET's source with a few changes, which [Page Server Internals](page-server-internals.md#the-listener) lists.

A fault that only the Pi has is repaired here, in `lines.json` or in a stand-in, and not in PadForge's repository.

## WPF's types

PadForge's view models, dialogs and services name about 300 types of WPF and of the libraries around it. The seven files `WpfShims*.cs` in `tools/box/model/shims` declare them again under the same full names, with the members that PadForge uses. Each has the mark `[WpfShim]`. When `Graph.cs` builds the state for the page, it leaves out every member whose type has this mark, so a brush or a window never goes to a browser.

They do less than WPF:

| In WPF | On the Pi |
|---|---|
| `Dispatcher` | Runs on the thread `model`. Work runs in the order in which it came. A priority changes nothing. |
| `DispatcherTimer` | Fires in the same loop, once the queue is empty. Its next interval starts when its work has ended, as in WPF. |
| `Window` | Never shows. The page draws PadForge's dialogs from their values. |
| `ShowDialog` | In many places `lines.json` cuts PadForge's method in two here, and the second half runs when the page closes the dialog. A question that has to be answered on the spot uses `Dispatcher.PushFrame`, which goes on running the queue until the answer is there. |
| Dependency properties | Keep a value and call the callback for a change. Bindings run. Styles, inherited values and animations do not. |
| Open and save dialogs | Answer with the file that the browser sent, or with a place from which the browser gets the file. A dialog that no page asked for answers as if you had canceled it. |
| Drawing | The types hold values. When PadForge needs the picture itself, for a keyboard's screen, a crosshair or an overlay, SkiaSharp draws it. Selawik stands in for Segoe UI. |
| XAML | None is loaded. The program carries the XAML of the pages and dialogs as text, because Search builds its index from it. |

`CoreCheck --shims` checks how these types behave where PadForge depends on it.

## Stand-ins for code that talks to Windows

The other files in `shims` have the names of what they replace. The compiler takes a type from the program's own source before one with the same name from a library. That is how a line of PadForge that says `WasapiOut` gets the Pi's class and not NAudio's.

| File | In place of | On the Pi |
|---|---|---|
| `BoundaryHidMaestro.cs` | HIDMaestro's `HMContext` | Creates the emulated USB device and serves it to the bridge on a Unix socket. No driver is installed. |
| `BoundaryHidExtract.cs` | HIDMaestro's `HMDeviceExtractor` | Reads a device's report descriptor from sysfs |
| `BoundaryHidWrite.cs` | Writing a report with `CreateFile` and `WriteFile` | Writes to the `hidraw` node |
| `BoundaryXboxImpulse.cs` | PadForge's writer for Xbox controllers with impulse triggers | Hands rumble and trigger rumble to SDL |
| `BoundaryAudio.cs`, `BoundaryAudioFiles.cs` | NAudio's player and file reader | ALSA plays. libsndfile reads WAV, FLAC, Ogg and MP3, and `libboxsound` reads AAC, M4A and WMA. |
| `BoundaryAudioCapture.cs`, `BoundaryAudioEndpoints.cs` | NAudio's recorder and list of devices | ALSA's cards. All listeners of one device share one reader. |
| `BoundaryRegistry.cs` | The registry | An empty one, apart from the processor's rated speed. What is written lasts until the program ends. |
| `BoundaryNamedMemory.cs` | Memory that games and tools share | Says that no other program has shared any |
| `BoundaryHttpSys.cs` | `netsh` and Windows' HTTP server | Notes which certificate a port has, for the HTTP listener |
| `BoundaryRemotePlay.cs` | The sending half of Remote Play | Has no display to offer |
| `BoundaryShellLaunch.cs` | Starting a program or opening a link | Starts nothing |
| `BoundaryScreens.cs` | Windows over the desktop | They never show. `BoxOverlays.cs` puts crosshairs and screen overlays on the Pi's display. |
| `Boundary.cs` | Parts that are left out, such as the motion sensor of a tablet PC | Answers that there is none |

The files that begin with `Box` do the Linux half of one feature each, or draw what WPF would draw. `BoxInput.cs` sends what macros and menus type through a USB keyboard and a USB mouse that the Pi adds on the cable. `BoxHostSound.cs` takes the computer's sound from the sound card of a virtual controller. `BoxG19.cs`, `BoxApex4.cs`, `BoxTouchSense.cs` and `BoxForceDimension.cs` each reach one kind of device.

### Openings that PadForge has for its tests

PadForge's source has a few places where its tests put an answer of their own. The Pi uses some of them, and then no line has to change:

| Opening | What the Pi puts there |
|---|---|
| `Strings.ValueSeam` | The Pi's own words, where PadForge's speak of Windows or of a PC (`PlatformWords.cs`) |
| `InputManager.SentForTest` | The reader of everything that PadForge types and clicks (`shims/BoxInput.cs`) |
| `MidiVirtualController.UseBackendFactoryForTest` | A USB MIDI port on the cable, and the MIDI devices at the Pi (`BoxMidi.cs`) |
| `DisplayBounds.Seam` | The place and size of the Pi's display, or of a PC's picture on it (`shims/BoxOverlays.cs`) |
| `FlyoutPlacement.MonitorSeam` | A monitor of no size, since the browser places the windows |
| `AuthenticodeSigner.Seam` | Says that no program is signed |

## The library in place of Windows' own

PadForge also calls the functions of Windows' libraries directly. Most of those calls stay in the source as they are, and `libwinshim.so` answers them. It is made from one C file. `install.sh` compiles it with gcc, on a Pi or while the card image is built.

### How a call gets there

1. PadForge declares a function, for example with `DllImport("user32.dll")`.
2. .NET looks for a library of that name and finds none. It then asks the program (`Resolve` in `tools/box/model/BoxCore.cs`).
3. For eleven names the answer is `libwinshim.so`: `user32`, `kernel32`, `winmm`, `avrt`, `setupapi`, `hid`, `winusb`, `cfgmgr32`, `winscard`, `shell32` and `advapi32`. HIDMaestro gets it for `kernel32`, `advapi32` and `cfgmgr32`.
4. .NET looks for the function under the name in the declaration. On Windows, a declaration with Unicode text would also find the name with a `W` at its end. So the library has 11 functions under both names.
5. Where a declaration asks for the last error, .NET on Linux reads `errno`. The library writes Windows' error code there.

The same method answers for `SDL3`, with `libsdlbox.so`. That is the layer with the Pi's own readers, which [Device Readers](device-readers.md) describes.

### What it answers

| What PadForge asks for | Library | What comes back |
|---|---|---|
| Named memory, events, timers and waits | `kernel32` | Objects inside the program. HIDMaestro's emulated devices run on them. |
| A finer clock, or a thread that keeps time for sound | `winmm`, `avrt` | Real-time priority for the thread that asks |
| A file or device by name | `kernel32` | A keyboard or mouse, a `hidraw` node, a serial port, or a file that is there, for reading. Any other name is not found. |
| HID reports and what they mean | `kernel32`, `hid` | The `hidraw` node. The library reads the report descriptor itself. |
| Raw Input, message windows, keyboard and mouse hooks | `user32` | A thread that reads the event nodes in `/dev/input`, and message queues inside the program |
| Touchpads, pens and media keys | `user32`, `hid` | The `hidraw` nodes |
| Keyboard layouts | `user32` | Tables for 76 layouts, which `keylayouts.py` read from Windows. The US layout counts until you pick another. |
| Typing and clicking | `user32` | The answer that everything was taken. `BoxInput.cs` has read it by then. |
| Serial ports | `kernel32`, `setupapi`, `advapi32` | The kernel's serial devices, with a COM number for each |
| A DualShock 3 or a Navigation controller | `winusb` | Its `hidraw` node |
| NFC readers | `winscard` | `pcsc-lite`, Debian's service for smart cards |
| Memory, processor time and handles | `kernel32`, `user32` | `/proc`, for the problem recorder |
| Other devices and their drivers | `setupapi`, `cfgmgr32` | Empty lists |
| Monitors, the pointer, the window in front | `user32` | None |

The last two rows show the rule for everything that the Pi does not have. The library answers as Windows does on a PC without that thing, and PadForge goes the way it goes there.

### A call that nothing answers

A library that is not among the eleven stays missing, and the call throws `DllNotFoundException`. A function that `winshim.c` lacks throws `EntryPointNotFoundException`. Both leave lines in the log:

```text
NATIVE missing LIBRARY asked by ASSEMBLY
EXC TYPE @ CLASS.METHOD: MESSAGE
```

The first line comes once for each library. The second comes for every exception in the program, also for one that PadForge catches, once for each type and method. The message is cut at 160 characters. `sudo journalctl -u padforge-embedded` shows both. [Logs and Diagnostics](logs-and-diagnostics.md) is about the rest of the log.

PadForge expects some of these failures. Its input loop asks `ntdll.dll` how fine Windows' clock is. On the Pi nothing answers, PadForge catches that and counts on one millisecond. Its reader for some analog keyboards wants a named mutex, gets none and goes on without it.

PadForge's compiled source declares about 300 functions of the eleven libraries, and about 140 of them have no answer. Most of those are for work that belongs to Windows: installing a driver, starting a service, keeping a program in a job, injecting touch.

An exception that nobody catches ends the program, and systemd starts it again after 3 seconds. The two classes that read keyboards and mice, `InputHookManager` and `RawInputListener`, run on threads of their own where that could happen. The check `CoreCheck --wifi` looks up the functions that they declare.

To answer one more function, write it into `winshim.c` with `EXPORT` in front and the exact name from the declaration. Set `errno` before it returns. [Build and Publish](build-and-publish.md#the-c-code) says how to run the tests that stand beside the file.

## Taking a new commit of PadForge

The commit does not move by itself. [Build and Publish](build-and-publish.md#take-a-newer-padforge) has the commands. In this layer the steps are:

1. Read what changed between the two commits. Look at new files, changed XAML, and changes in files that `lines.json` names.
2. Write the new commit and the hash of its tree into `tools/box/padforge.source`.
3. Move the line numbers in `lines.json`. An entry needs it when lines above its ranges came or went. That goes for `first`, `last` and the numbers in `check`. The repository has no script for this.
4. Run `bash tools/box/build.sh check`. It stops at the first entry that does not fit.
5. If an entry's lines only moved, `sha` and `left` hold as soon as the numbers are right. If the lines changed, read them. Correct the Pi's text if it has to follow, then write the new values with `lines.py --stamp` and the entry's name. The script has no way to stamp all entries at once.
6. Read the errors of the compiler. For a type that it does not know, find the new file. Add it to `closure.txt`, take lines of it into `lines.json`, or write a stand-in.
7. Bring what is new in the XAML into the page by hand, in `tools/box/web`.
8. Try the program on a Pi, and read its log for `NATIVE` and `EXC` lines.

A commit of PadForge that takes another SDL or another HIDMaestro moves those too. The [build page](build-and-publish.md#where-the-other-versions-stand) lists the files that name them. PadForge's list of controller mappings names the SDL that it was made for, and the Pi's own list has to name the same one.

## What the build refuses

The build stops when the source is not the one that it was written for. The words stand in the output of `build.sh check`. Those of the compiler are in `../work/logs/check.log`.

| It stops when | It says |
|---|---|
| The tree in `../work/pf` is not the one in `padforge.source` | `is tree ... and not ...` |
| `../work/pf` is there and `build.sh` did not make it | `so it stays as it is and nothing is built` |
| A line that `build.sh` replaces in the engine is not there exactly once | `is not the file this was written for` |
| `RongYuanRoutes.cs` does not name `SafeWaitHandle` five times | `does not name SafeWaitHandle five times` |
| PadForge's fix for a deadlock while Color Cycle runs is missing | `lacks PadForge's palette lock fix` |
| The ranges of an entry overlap or go past the end of the file | `are not in ... in order` |
| A line of `check` holds another text | `does not hold ...` |
| Copied or replaced lines have changed | `are not those it was written for` |
| PadForge's list of controller mappings is for another SDL than the Pi's | `Run linuxrows.py.` |
| PadForge has a mapping of its own that the Pi's script does not know | `holds a row this step does not know` |
| A line of .NET's HTTP listener that the project replaces is gone | `no longer ...`, with the file to read |

`payload.sh` looks at `../work/pf` once more before it packs the program.

## What no check notices

- A line that compiles can still do something else on Linux. Only a run shows that.
- A line that is left out with nothing in its place may change without a stop, unless `check` names it.
- A function of Windows that PadForge calls for the first time shows in the log when it is called, and not before.
- A few files reach a private member of PadForge by its name. The compiler does not see that it was renamed. Three such fields are looked up when the program starts, and it does not run without them (`tools/box/model/PortLink.cs`). The others fail when they are used.
- A new control in PadForge's XAML is missing from the page until somebody writes it there.
- `StockLooks.g.cs` holds the colors of PadForge's themes. It stays as it is until somebody runs `stocklooks.py`.
- `tools/box/model/words/check.py` compares the Pi's texts in other languages with PadForge's, and `tools/box/page-check/page-words.py` the English on the page. No build runs either of them.

## Related pages

- [Architecture Overview](architecture-overview.md): where this layer stands among the other parts.
- [Build and Publish](build-and-publish.md): the commands for a build and for a newer PadForge.
- [Device Readers](device-readers.md): the readers in front of SDL, which are the other half of the input side.
- [Page Server Internals](page-server-internals.md): how the state of PadForge's view models gets to the page.
- [Logs and Diagnostics](logs-and-diagnostics.md): the program's log and how to read it.

*Last updated for PadForge Embedded 7.1.0.*
