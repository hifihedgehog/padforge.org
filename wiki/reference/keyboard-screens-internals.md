# Keyboard Screens Internals

*How PadForge finds each keyboard screen, gives it a row, draws on it, which engine draws while Logitech Gaming Software runs, and how the keys beside a screen reach that screen's row.*

For the user-facing side see [Keyboard Screens](../features/keyboard-screens.md). The Screen Overlay shares the service. [The Screen Overlay](#the-screen-overlay) below covers it, and [Screen Overlay](../features/screen-overlay.md) is its user page.

| File | Responsibility |
| --- | --- |
| `PadForge.App/Services/KeyboardScreenService.cs` | Each screen's mode, kept by its row, the macros' shows, stopwatch and pan, a line for each screen's row and the lines under the Settings switch. Composes each screen's picture on the UI thread. |
| `PadForge.App/Common/Input/KeyboardScreens/KeyboardScreenHost.cs` | The worker thread that runs every engine, finds the screens, picks the picture LGS shows and deals LGS's keys to the screens. |
| `KeyboardScreenInfo.cs` | One screen: its id, kind, name and model, and its row's identity. |
| `KeyboardScreenFormats.cs` | Screen sizes, wire formats, each kind's key layout and the USB identities. |
| `KeyboardScreenRenderer.cs` | Text, pictures and a lightbar color drawn as pixels at a screen's size. |
| `LgsLcdScreens.cs` | The Logitech screens through LGS's LCD library. |
| `G15HidScreens.cs` | The monochrome screens over HID, without LGS, one per keyboard. |
| `G19UsbScreen.cs` | Each G19 over WinUSB, without LGS (`G19UsbScreen` for one, `G19UsbScreens` for all). |
| `ArxScreen.cs` | The Arx Control applet. |
| `Strike7Screen.cs` | The S.T.R.I.K.E. 7 applet. |
| `KeyboardScreenKeys.cs` | Each screen's held keys, by engine, with the press pulse. |
| `LightbarColors.cs` | The last lightbar color each DualShock 4 and DualSense took. |
| `PadForge.App/Views/ScreenOverlay.xaml.cs` | The Screen Overlay's window: its styles, click-through, drag, grip and pan. |
| `PadForge.App/Views/ScreenOverlayContentView.cs` | What an overlay shows, drawn to its window's size. |
| `PadForge.App/Views/OverlayPlacement.cs` | Where an overlay window sits, by monitor and DPI. |
| `PadForge.App/Views/FlyoutPlacement.cs` | The monitor of the window in front, and centering a window on a working area. |
| `PadForge.App/ViewModels/ScreenOverlayItem.cs` | One overlay on the Screen Overlay page of Extras. |
| `PadForge.App/Services/InputService.KeyboardScreens.cs` | The service's tick, and the overlay windows' lifecycle and toggles. |
| `PadForge.Engine/Common/Logitech/LogitechServerCatalog.cs` | Finds LGS's libraries by their class registrations. |
| `PadForge.Engine/Common/Logitech/LogitechLcdLibrary.cs`, `LogitechArxLibrary.cs` | The LCD and Arx exports. |
| `PadForge.Engine/Common/MadCatz/Strike7Library.cs` | The `Strike7API.dll` exports and callbacks. |

A screen's row is `PadForge.App/Common/Input/KeyboardScreenDevice.cs`, made and retired by the poll thread's sweep in `InputManager.KeyboardScreens.cs`. `KeyboardScreensRuntime.cs` mirrors the Settings switch to the engine and carries the present screens from the host to that sweep. The row's panel on the Devices page is filled by `UpdateKeyboardScreenDeviceRow` in `InputService.KeyboardScreens.cs`.

---

## Screens, kinds and threads

A screen is one physical screen, or one vendor applet, and `KeyboardScreenInfo` names it:

| Screen | Id | Row name |
| --- | --- | --- |
| A monochrome keyboard | `hid:046d:` its PID, then the container ID Windows gives every collection of the keyboard | **Logitech G15 Screen** and the like, from the PID |
| A G19 | `usb:` and the instance ID of its interface 0 | **Logitech G19 Screen** |
| Arx Control | `arx` | **Logitech Arx Control** |
| The S.T.R.I.K.E. 7 | `strike7` | **Mad Catz S.T.R.I.K.E. 7 Screen** |

The container ID groups a keyboard's collections the way the analog keyboards group theirs (`AnalogKeyboardHidRuntime.ContainerId`), so a keyboard is one screen and two keyboards are two. A collection whose devnode names no container is its own screen, by its path. Arx Control and the S.T.R.I.K.E. 7 are one screen each: LGS sends the Arx applet to every phone running the app, and Mad Catz's library reaches the screen through the keyboard's own software.

A kind is a class of screen: Monochrome (160 by 43), Color (320 by 240), Arx (480 by 320, scaled by the phone) and Strike7 (480 by 320). The kind sets a screen's size, its keys and its engine.

The service ticks on the UI thread, where WPF draws: four times a second, on every UI tick (33 ms) while a show plays, and at once after a change. It runs whether or not PadForge has focus, the Dreamcast screens' rule, so a clock keeps time behind a game. Each tick hands the host one picture per present screen with `Publish`, as top-down B, G, R, A pixels at the screen's size, or null when PadForge shows nothing there. A picture equal to the last one changes nothing.

The host keeps the latest picture per screen and runs every engine on one worker thread, `PadForge.KeyboardScreens`, every 20 ms and at once when a picture arrives. Each picture takes the next version from one counter for the whole host, so a screen that takes over as the kind's leader never presents a version the LGS session already wrote. Dispose stops, cancels, wakes and joins the worker for up to 5 seconds, and the worker shuts every engine down at the end of its own run, since Arx and the LCD library start and end on one thread, so a wait that runs out still ends in that shutdown. A stopping host publishes no screen list, and a new host's worker waits up to 5 seconds for the last one, `HidppBackend`'s predecessor rule. Each engine's pass has its own exception handler, so one that throws leaves the others drawing. After each pass the host lists the present screens in id order and publishes the list for the rows when it changes. Every vendor library call is made on that thread. The vendors' callbacks arrive on their own threads and only set flags or queue events. The monochrome keys arrive on the HID readers' threads, and each G19's keys on a reader thread of their own.

---

## Which engine draws

When LGS's LCD library loads and `LogiLcdInit` succeeds, LGS draws every Logitech screen it sees and the direct writers stand down. Two programs writing one screen would fight, and LGS owns its screens while it runs. Without LGS, each Logitech screen present gets its own picture through its direct writer, and the init is tried again every 10 seconds. Arx and the S.T.R.I.K.E. 7 run beside either.

Two functions decide it, and each has a test:

- `MonoDrawsDirectly(lgsActive, lgsSeesMono)` returns `!lgsActive || !lgsSeesMono`. Under LGS, the HID writer draws only while LGS sees no monochrome screen.
- `G19MayBind(lgsActive)` returns `!lgsActive`. A G19's screen interface is never bound to WinUSB while LGS holds the applet.

A G19 already on PadForge's WinUSB binding is drawn directly either way, since LGS's driver cannot reach the interface then. When LGS takes the applet, the HID writer forgets what it wrote, so a screen switched to Off later does not blank a screen LGS now draws.

LGS's library names no device (`LogitechLCDLib.h`), so LGS takes one picture for all of its monochrome screens and one for all of its color screens. Logitech's older lgLcd library could open one device by index (`lgLcdEnumerate`, `lgLcdOpen`), but its SDK marks those calls deprecated as of version 3, and it ships only as a static C library, which zzattack's Logitech-LCD project rebuilds into a DLL of its own. LgLCD.Net and zzattack's wrapper both open by type. The host gives it the picture of each kind's leading screen, the first in id order (`Leader`). With more than one screen of a kind, `SharedLeader` names that screen, and every one of their rows' lines says whose picture shows. LGS's LCD Emulator shows the same picture LGS sends the screens of its kind, and has no row.

---

## LGS's LCD library

`LogitechServerCatalog` lists every existing path that the class registration `{D0E790A5-01A7-49AE-AE0B-E986BDD0C21B}` names in its `ServerBinary` key, the 64-bit registration first. It reads only the machine's registrations under `HKEY_LOCAL_MACHINE`. `HKEY_CLASSES_ROOT` lays the user's classes over them, and the user's programs can write those, so a registration there would choose the library PadForge loads with its rights. `ReadPath` reads each value as written, takes its quotes off and fills its variables in from the machine's own environment. Logitech's static library, `LogitechLCDLib.lib`, reads that key inside `LogiLcdInit`. henninglive/logitech-lcd reads the same class and then falls back to the bare DLL name along the PATH. PadForge loads only the registered paths, as Logitech's library does.

`LogitechLcdLibrary` tries each path until one loads and resolves all seven exports, and the module stays mapped for the life of the process. A failed load is tried again after 30 seconds. The header's functions return a C++ `bool`, so each return is marshaled as one byte.

`LgsLcdScreens` registers the applet only for the kinds whose leading screen has a picture, so a kind set to Off stays with LGS's own applets, and a change in that set registers the applet again. It calls `LogiLcdUpdate` on every pass, as logitech-lcd's examples call it every frame. A monochrome picture goes out as 160 by 43 bytes, a pixel lit at 128 or more, and a color picture as 320 by 240 B, G, R, A pixels. After 2 seconds with nothing to show, the applet shuts down, so a mode changed in passing does not take it down and up again. `LogiLcdIsConnected` is read once a second for the rows' lines.

No reference on hand documents what the LCD library does when LGS restarts under a session (logitech-lcd, dcspy, LogitechStuff, foo_logitech_lcd and the lgLcd wrappers say nothing), so PadForge follows the Arx SDK's rule for the same LGS: a broken connection takes no further call and wants a shutdown (LogitechGArxControl.pdf, page 15), then a new init on a timer (page 8). Every 10 seconds while the session is up (`LgsCheckMs`), the worker reads the ids of LGS's running processes, `lgs` or `LCore`. When the process the session first saw is gone, the session shuts down and the init is tried again on its 10-second timer, the direct writers drawing meanwhile. When another LGS process replaced it, the session shuts down and opens again at once. A process list that cannot be read changes nothing. This has not run against a real LGS restart.

LGS reports the screen keys only to the applet in front, and it keeps the round applet key and the G19's settings key for itself. The button flags are `LogitechLCDLib.h`'s: `0x0001` to `0x0008` for the four monochrome keys, and `0x0100` to `0x4000` for the G19's Left, Right, OK, Cancel, Up, Down and Menu. LGS does not say which keyboard a key came from either, so `LgsLcdScreens` hands its flags to the host, which deals them (`DealLgsKeys`): a monochrome key goes to each keyboard whose own HID reader saw that key held, or go down within 350 ms (twice the pulse), and to the leading monochrome screen when none did. A color key goes to the leading G19.

---

## The monochrome screens over HID

The G15, G15 v2, G510, G510s, G13, Z-10 and GamePanel take a frame as one 992-byte output report. Byte 0 is report ID 3 and bytes 1 to 31 are zero. From byte 32 come six bands of eight rows, one byte per column of a band, with the band's top row in bit 0 and a set bit lighting the pixel. That is libg15's `dumpPixmapIntoLCDFormat`, and lcdproc, G15Interface and ecraven/g13 build the same bytes. The five rows of the last band below row 42 stay dark. A pixel lights where the picture's luminance is below half, the Dreamcast screen's threshold.

`G15HidScreens` scans every 3 seconds for HID interfaces whose path carries Logitech's VID and a monochrome PID, with the devnode of each for its container. It probes each collection through an open that asks for no access, as `VendorHidRuntime` does, and keeps the verdict until the path goes. The collections of one container are one keyboard. The keyboard's collection whose output report is 992 bytes is its screen, written through `RawHidOutput`, the wheel writers' path, with that keyboard's own picture. A collection of any other output length is never written. Every collection with input reports, except a keyboard or mouse collection that Windows keeps for itself, gets a `VendorHidReader`, and its keys reach that keyboard's row. When a keyboard's picture goes away without LGS, one blank frame clears its screen, since nothing else draws it. A keyboard unplugged and plugged in again inside one scan's 3 seconds lost its picture, so every collection of it forgets what was written and its cached handle, and the next pass draws the picture again.

The keys come from each model's input report, as Linux's hid-lg-g15 and libg15 decode them:

| Model | Report ID | Keys 1 to 4 | Applet key |
| --- | --- | --- | --- |
| G15, Z-10, GamePanel | 2 | bit 7 of bytes 2 to 5 | bit 7 of byte 8 |
| G15 v2 | 2 | bits 1 to 4 of byte 2 | bit 7 of byte 2 |
| G510, G510s | 3 | bits 1 to 4 of byte 4 | bit 0 of byte 4 |
| G13 | 1 | bits 1 to 4 of byte 6 | bit 0 of byte 6 |

The kernel does not bind the GamePanel, so its row rests on libg15, which reads it with the G15's 9-byte decoder. Linux hands over each report at its own length, and both decoders check that length. Windows pads every read to the longest input report of the collection, so here a report is told by its ID and needs at least its own length.

While LGS draws the monochrome screens (`AppletKeyOnly`, the reverse of `MonoDrawsDirectly`), the readers pass on the applet key alone, and keep each keyboard's held keys and the time each went down for LGS's keys to be dealt by. While PadForge draws them, LGS included when it sees no monochrome screen, the readers pass on all five keys, since nothing else reports them.

---

## The G19 over WinUSB

The G19's screen is interface 0 of `046D:C229`. Frames go to bulk OUT endpoint `0x02`, and the display keys come from interrupt IN endpoint `0x81` (gnome15's pylibg19 and G19USB). A frame is a 512-byte header and 320 by 240 RGB565 pixels, low byte first, column by column with x outer and y inner, 154,112 bytes in all. The header's first 16 bytes are fixed, and every later byte is its own index modulo 256, libg19's header as both references copy it.

`G19UsbScreens` lists the USB nodes every 5 seconds and keeps a `G19UsbScreen` for each interface 0 of `046D:C229`, by its instance ID. A G19 that leaves takes its screen and its keys with it. Each `G19UsbScreen` looks at its own node:

- On WinUSB with PadForge's device interface, it opens the interface and draws that G19's picture.
- On no driver or the generic HID driver, and only while LGS is not active, it binds WinUSB through `VendorUsbDriverInstaller`, the installer behind PadForge's other WinUSB bindings: one INF that names the VID, PID and MI the way libwdi writes them. The bind takes seconds, so it runs on its own task while the other screens keep drawing. A failed bind is tried again after a minute, three times at most for one plug-in, `VendorUsbBindingService`'s count. A bind and `Restore` share one gate, and a bind waiting at it while the host stopped binds nothing.
- On any other driver, LGS's or another program's WinUSB binding, it leaves the interface alone. The row's line names the driver, by the provider its INF names (`DEVPKEY_Device_DriverProvider`): a Logitech driver, or one whose provider cannot be read, gets the line that says to start Logitech Gaming Software, and any other, such as libusbK from Zadig, gets a line that says PadForge leaves it alone.

Interface 1, the G-keys, stays with Windows throughout.

The open follows `Ds3DirectService`'s USB path: an overlapped handle, `WinUsb_Initialize`, the pipes found by ID and type, and a transfer timeout on each. A frame write gets 1000 ms, gnome15's and G19USB's timeout. A key read gets 100 ms, so the reader notices a closed screen. A failed frame write closes the screen, and the next look opens it again. So does a key read that fails, which is how a G19 unplugged and plugged in again inside one look's wait gets its picture back. The reader's loss is tied to its own handle, so a reader that outlived its session never closes the next one.

The display keys arrive as a 2-byte report whose byte 1 is always `0x80`. Bits 0 to 7 of byte 0 are Settings, Cancel, Menu, OK, Right, Left, Down and Up.

Turning **Drive Keyboard Screens** off resets the service, which closes the handles, and `G19UsbScreen.Restore` then gives every G19's interface 0 back to Windows when it sits on PadForge's package. The restore takes seconds, so it runs off the UI thread.

---

## Arx Control

`LogitechArxLibrary` loads from the class registration `{267CEDC5-DC30-4155-818B-C023A80AEA78}`, which Logitech's `LogitechGArxControlLib.lib` reads in `LoadFunctionPointers`. The callback takes an event type, a value, an argument and a context, and LGS receives it inside a two-pointer context structure that it keeps for the session. PadForge pins that structure for the session and makes the delegate once per library object, which is never dropped.

Arx Control's row is there while the library loads, so it can be set before a phone connects, even to Off. A registration whose library will not load or lacks the Arx exports leaves no row and gets its own line under the Settings switch, *found its library and could not use it, and the diagnostics log says why* (`ArxRouteFor`), apart from the line for no registration at all, *needs Logitech Gaming Software 8.52 or later*. The applet is one page holding one picture. The page goes out with `LogiArxAddContentAs` and `LogiArxSetIndex` right after the init, as the SDK's ARX_Test sample and LogitechStuff's CSRadar send theirs, and again on every phone arrival (event `0x08`), as ArxWidgetManager's widgets do. Each new picture goes out through `LogiArxAddImageFromBitmap` under one of two names in turn, `screen0.png` and `screen1.png`, and `LogiArxSetTagPropertyById` then points the page's image at it, so the app never reads a picture that is still being replaced. The bitmap is B, G, R, A, the order in the SDK guide's figure on page 12. LGS compresses each picture to PNG and sends it over Wi-Fi, so a new picture goes out at most every 250 ms.

After 2 seconds with nothing to show, `LogiArxShutdown` ends the applet.

A call that fails with LGS's connection broken (error 6) or the SDK not initialized (error 4) means LGS takes no further call, so the session shuts down and the init is tried again after 10 seconds, the SDK guide's procedure (pages 15 and 8). The callback does not report LGS exiting, and a still picture makes no call after it goes out, so while a picture stands, one `LogiArxSetTagPropertyById` every 5 seconds points the page's image at the picture it already shows, which changes nothing while LGS answers (page 13).

---

## The S.T.R.I.K.E. 7

Mad Catz's `Strike7API.dll` reaches the keyboard's own software over a named pipe. The call order is the SDK's (`STRIKE7 API v2_2.pdf`, page 2, and its C example, `Program.cpp`). The active, inactive, touch and reset events are registered for every applet of the process (applet ID 0), and `OpenApplet` then registers the applet with its name, a 100 by 70 icon in B, G, R, A and the device list `{0x0738A109, 0}`. An applet may draw only between its active event, when the user picks it on the V.E.N.O.M. screen, and its inactive event, when the user presses the home key. `AppletDraw` followed by `AppletUpdateScreen` draws the whole 480 by 320 screen, at most every 50 ms.

The S.T.R.I.K.E. 7's row is there while the library loads. The applet is open only while the screen has something to show, so its icon leaves the V.E.N.O.M. screen when the screen is set to Off. A finger dragged across the screen pans a chosen picture the way Mad Catz's map applet scrolls its map: each touch event moves the picture by the distance from the last one, until the finger lifts.

The library is x64 code, so the ARM64 build reports it unavailable and never tries to load it. It links MSVCR90 and MSVCP90 through a manifest dependency on `Microsoft.VC90.CRT` 9.0.21022.8, and a load that fails while that runtime is missing from the side-by-side store names the runtime as the reason. Until the runtime is there, the engine loads nothing and checks the store once a minute, and a finished install of the runtime makes it load at once.

**Download Strike7API.dll** fetches Mad Catz's SDK, strike7_api 1.1, from AIDA64's server, checks it, extracts one file, checks that, and keeps it in the temp folder:

| Item | Value |
| --- | --- |
| SDK | `https://download.aida64.com/users/strike7_api_1_1.zip`, 6,972,426 bytes |
| SDK SHA-256 | `A54950780B23196659D063643B8D787B5EFA08EB93098354D66FC8C2F591108D` |
| Entry kept | `STRIKE7 API V1_1/API/x64/Strike7API.dll` |
| Library SHA-256 | `86808D4FCE73E05D06CE01A1269D8FD711F45B8A31A6BE0AF648DCF8F1E9194C` |
| Kept at | `%TEMP%\PadForge\strike7\Strike7API.dll` |

The engine checks the kept copy's hash again before it loads it, so a damaged copy is reported and never loaded. A copy picked with **Choose Strike7API.dll…** loads as it is. **Install Visual C++ 2008 Runtime** downloads Microsoft's 2008 SP1 redistributable for x64, checks its Microsoft signature, runs it with `/q`, and counts it done only once the runtime is in the side-by-side store.

---

## What a mode shows

`Compose` turns a screen's mode into a picture at its kind's size:

- Profile Name, Profile Number, Clock (`HH:mm`), Play Time, Stopwatch and Offline Devices draw text with `RenderText` and its `FitText`: bold, centered, on as many lines as the words need, at the largest size that fits. The sizes run from the height inside the margin down to 6 in steps of one, and `FitText` finds the size by halving, since a smaller one never needs more room. Text that does not fit at 6 keeps the lines the screen holds and ends in an ellipsis. `TextFaces.Shown` first cuts a text longer than `TextFaces.MostShown` (1,000) characters with an ellipsis, because WPF lays out every line before it cuts at the height. The Screen Overlay and the labels of a menu's overlay take the same cut. The face is `TextFaces.Screen`: Segoe UI, or under Galactic Basic the Aurebesh font with Segoe UI behind it for the characters it lacks. A monochrome screen gets aliased black text on white with no margin, cut to one bit at half luminance. A color screen gets white on black inside a margin of a twentieth of its width, 4 pixels at the least.
- Offline Devices lists the mapped devices that are offline, by the names the Devices list shows, joined with commas, or *All connected* (`OfflineDevicesText`). Mapped is the device overlays' own reading (`InputService.ReadMappedDevices`): a device a person plugs in, assigned to a controller that exists and is on.
- Chosen Picture draws the picture at its own size with `RenderWindow`. Where the picture is larger than the screen, a screen-sized window shows it from the pan position, held to the picture's edges. Where it is smaller, it is centered.
- Profile Picture draws the active profile's picture with `RenderFitted`, scaled down to fit and centered, never scaled up. Without a picture it shows the profile's name.
- Lightbar Color fills the screen with the color through `RenderColor`. A monochrome screen shows the color's luminance, by the BT.601 weights, through a 4 by 4 Bayer matrix: white lights no pixel, black lights all and a mid gray half.

Each screen keeps its last composed picture and what it shows, the text's face included, and draws again only when that changes, since a frame of the larger screens is over half a megabyte and the tick runs four times a second. Pictures are read through a 16 MB cap and decoded no larger than 2048 pixels on a side by `BoundedBitmap`. A picture that fails to load is read again after 5 seconds, or at once when a screen's settings change.

Play Time counts from when the active profile switched in, and starts over when the engine starts.

### Lightbar Color

`UserEffectsDispatcher` records each pad's color in `LightbarColors`, by device and slot, where it builds the final DualShock 4 or DualSense effect bytes. It records only a frame that asserts the bar: a DualShock 4 frame always does (bits 1 and 2 of `validFlag0`), and a DualSense frame does when bit 2 of `validFlag1` is set. The screen therefore shows the color the pad took, whatever set it. A screen shows the color of the lowest slot among the slots its row feeds, or among all slots when its row feeds none, whose device is still online and mapped to that slot, and a device that left is forgotten. With two keyboards in two slots, each shows its own player's color. Until a color is on record, the screen shows nothing and its row's line says it waits for one. The record clears when the engine stops or the feature is switched off.

---

## Macros

The four actions are numbered 58 to 61 in `MacroActionType`: Show Keyboard Screen, Keyboard Screen Mode, Stopwatch and Pan Keyboard Screen Picture. Each fires once and advances, the Dreamcast screen's shape, and sits in both of `EvaluateMacros`' dispatch switches. They queue requests for the service with the macro's slot, at most 64 waiting and none while the feature is off, and the service applies them on its next tick to the screens whose rows feed that slot (`Feeding`, by each row's `UserSetting.MapTo`), the Show Dreamcast Screen macro's rule. A request for the Screen Overlay kind skips that rule ([Macros on an overlay](#macros-on-an-overlay)).

A pass takes the requests that wait as it begins (`TakeRequests`) and leaves later ones to the next pass. A macro set to Always can ask hundreds of times a second, and the pictures are decoded on the UI thread, so a pass that ran until the queue was empty would never end. Of several shows waiting for one target, the same kind and slot or the same overlay number, only the last is decoded.

- Show Keyboard Screen carries up to eight frames as base64 PNGs, each fitted to the kind's size when it is added, a frame time of at least 100 ms and a repeat count. `DecodeFrames` and `OverlayFrames` read no more than the first eight entries (`MaxFrames`), and `FramePicture` skips an entry whose picture has a side over 800 pixels (`KeyboardScreenFormats.OverlayFrameSide`), read from its header before anything is decoded. The show plays on each screen of that kind in the slot, over its mode, and hands the screen back when it ends.
- Keyboard Screen Mode writes the mode of each screen of that kind in the slot to the settings, where it stays.
- Stopwatch starts, pauses or resets the one stopwatch every screen shares. It keeps its time across engine restarts.
- Pan Keyboard Screen Picture moves the window of each screen in the slot over its chosen picture by the step, 16 pixels by default, and stops at the picture's edges.

---

## Settings

`AppSettingsData` holds `KeyboardScreensEnabled` (off by default), `Strike7LibraryPath` (absent for PadForge's download) and the `KeyboardScreens` list. The list holds one `Screen` element per screen whose choices differ from the defaults, the way `BlissBoxPorts` keeps a Dreamcast pad's: a `Device` attribute holding the row's InstanceGuid, `Mode` (Lightbar Color by default), `Picture`, `PanX`, `PanY`, and the overlay's `Zoom` and `LightbarSlot`. Loading drops an entry with no readable device and a second entry for one device, puts an unknown mode back to the default and a negative pan to zero. Each profile keeps its own `KeyboardScreenPicture`, which every screen in Profile Picture mode shows, and the Default profile's is `DefaultProfileKeyboardScreenPicture`.

The **Hardware Support** card in Settings holds the switch, the S.T.R.I.K.E. 7 library's buttons under it and lines for the feature as a whole (`SubsystemLines`): Arx Control's or the S.T.R.I.K.E. 7's library while neither has a row, and no screen found when there is no row at all. It sets nothing for one screen and names none. Each screen's line and dialog are on its row's panel.

---

## The rows

`KeyboardScreenDevice` is an `ISdlInputDevice` shaped like `LogitechGKeysDevice`: a synthetic row per screen, device type 42, VID `0x4B53` ("KS"), and a PID per kind: `0x4B4D` ("KM"), `0x4B43` ("KC"), `0x4B41` ("KA") and `0x4B37` ("K7"). Its InstanceGuid is an MD5 of the screen's id, the same each time the screen is found. Its buttons are the kind's one fixed layout whichever engine reads a key, so a saved mapping keeps its key:

| Kind | Button index | Key |
| --- | --- | --- |
| Monochrome | 0 to 3 | The four keys under the screen |
| Monochrome | 4 | The applet key |
| Color | 0 to 6 | The G19's Left, Right, OK, Cancel, Up, Down and Menu |
| Color | 7 | The G19's settings key |
| Arx, Strike7 | none | |

Each engine reports a screen's held keys to `KeyboardScreenKeys` under the screen's id and its own name, `hid`, `g19` or `lgs`, and the screen's row reads their union, so two keyboards stay apart. A key that goes down stays asserted for at least 175 ms, the G-key row's pulse, so a tap between two polls still gives a macro its edge. The poll thread's sweep makes a row for each screen the host publishes and retires a row whose screen left, the Falcons' shape, and a row the user removes from the Devices page comes back while its screen is still there. Like the G-keys, a row numbers its own buttons from 0, so it never answers an (Any Device) mapping.

The row's panel on the Devices page shows the screen's line under the device's name and, among the panel's tools, a button named for its kind, which opens the screen's dialog (`ConfigureKeyboardScreen` in `MainWindow.KeyboardScreens.cs`), the Dreamcast Screen button's place.

---

## The Screen Overlay

The Screen Overlay (`KeyboardScreenKind.Overlay`, appended after `Strike7`) shows a screen's modes in a window on the PC's own display. `KeyboardScreenFormats.Kinds` leaves it out, so no engine draws it and the host never sees it. It needs no Keyboard Screens switch: `KeyboardScreenService.Reachable` lets an overlay's macro through with the switch off, and `Tick(hardware)` opens devices and vendor libraries only when `hardware` is true.

### Identity and data

An overlay is a number from 1 to `KeyboardScreenInfo.MaxOverlays` (8). `KeyboardScreenInfo.Overlay(number)` makes its info with the id `overlay` and the number, and `OverlayRow(number)` is that id's MD5 row GUID, the key its `KeyboardScreenData` is kept under beside the keyboard screens'. No row is made for it on the Devices page, and it feeds no slot.

What an overlay shows is a `KeyboardScreenData` entry in the global `KeyboardScreens` list, with two fields only an overlay uses: `Zoom`, the Chosen Picture's size in percent of the size that fits the window (100 by default, `MaxZoom` 2000), and `LightbarSlot`, the slot whose lightbar the Lightbar mode follows (`LowestSlot`, -1, for the lowest slot with a color). `Normalize` clamps both.

The window's own settings are a `ScreenOverlayData` per overlay: a `Number` attribute and `Enabled` (false), `Opacity` (0.8), `Monitor` (0), `Left` and `Top` (`OverlayPlacement.NoPlace`, -100000, for no saved place) and `Width` and `Height` (320 and 240). `AppSettingsData` and every `ProfileData` hold them as `ScreenOverlays`, one `Overlay` element each. A profile switch loads the profile's list with `DashboardViewModel.LoadScreenOverlays`, and the profile snapshot saves the page's list into the profile. A null list, from a file before the overlay, is one overlay, off. Loading drops an entry whose number is outside 1 to 8 or already taken.

`ScreenOverlayItem` is one overlay on the **Screen Overlay** page, which the **Screen Overlay** tile of **Extras** opens (`ExtrasPage.xaml`). Its setters clamp `Opacity` to 0 to 1, `Width` to at least 80 and `Height` to at least 60. `DashboardViewModel.AddScreenOverlay` gives a new overlay the lowest free number, and `RemoveScreenOverlay` keeps at least one. The numbers stay through a removal, so a macro that names overlay 3 keeps meaning the same window.

### In the service

`KeyboardScreenService` keeps an `OverlayScreen` per number in a `SortedDictionary`: its info, a `Sink` and a `Bounds` reader while its window is up, its show as a `FrameShow<BitmapSource>`, and the pan at the start of a drag. `AttachOverlay` sets the sink and bounds when the window comes up, and `DetachOverlay` clears them when it goes down. The show stays either way.

Each tick, `TickOverlay` hands the sink a `ScreenOverlayContent`: a record of text, a picture, a fill color, the zoom and pan, and a `Blank` reason (`None`, `Off`, `NoLightbar`, `NoPicture`). A show's frame comes first. Otherwise `OverlayContent` turns the mode into content the way `Compose` turns it into a keyboard screen's picture, with WPF left to draw it at the window's size:

- Profile Name, Profile Number, Clock (`HH:mm`), Play Time and Stopwatch are text.
- Profile Picture is the profile's picture, or its name as text.
- Chosen Picture is the picture at its own size with the zoom and pan, or `Blank.NoPicture`.
- Lightbar Color is `LightbarContent`, which asks `LightbarColors.TryGetLowest` with a filter for the chosen slot, or none for the lowest slot. No color gives `Blank.NoLightbar`.
- Offline Devices is text from `OfflineDevicesText`.
- Off is `ScreenOverlayContent.Nothing`.

`OverlayPreview` gives the dialog the same content from choices not saved yet.

With the switch off and no window up, `InputService.TickKeyboardScreens` runs `TickWithNothingUp`, which applies queued requests, counts play time and advances the overlays' shows, and then `ReleaseWhileIdle`. While the window is hidden or minimized the UI timer parks at one tick a second unless a duty needs it (`InputService.UiDutyLive`): the Keyboard Screens switch, an overlay window that is up and a show playing on an overlay (`AnyShow`) keep it at its full rate, and each queued request and each Toggle Screen Overlay wakes it (`UiWake.Request`). With the switch off and a window up, `CloseHost` closes the screens' sessions and the overlay keeps its pictures and play time. `Active` is true while the host runs or an overlay has run.

### Macros on an overlay

The macro actions carry a `ScreenOverlayNumber`, 0 for every overlay and 1 to 8 for one. `OverlaysFor(number)` reaches the named overlay, or for 0 every number on the Screen Overlay page (`OverlayNumbers`), windows up or down. A macro on any slot reaches an overlay.

- Show Keyboard Screen with the Overlay kind decodes its frames with `OverlayFrames`: up to 8, each kept with its own proportions and transparency, no longer than `KeyboardScreenFormats.OverlayFrameSide` (800) on a side. A repeat count of 0 holds the show (`Held`) until the next show or mode request. A held show of one frame is still (`IsStill`) and lets the tick go back to four passes a second.
- Keyboard Screen Mode with the Overlay kind writes the mode and ends a held show.
- Pan Keyboard Screen Picture moves each overlay it names with `PanOverlay`, held to `ScreenOverlayContentView.PanLimits` for the window's size, or its saved size from `OverlaySize` while the window is down. At 0 it also pans the keyboard screens that feed the slot.
- Toggle Screen Overlay is `MacroActionType.ToggleScreenOverlay` (66), in both of `EvaluateMacros`' switches. `RequestScreenOverlayToggle` sets bit `number` of `InputManager.ToggleScreenOverlayMask` with `Interlocked.Or`, and the UI tick drains it into `InputService.ToggleScreenOverlays`. Bit 0 turns every overlay off when any is on, and on when none is. Each other bit flips its overlay. The windows follow at once, ahead of the keyboard screens' tick, so a show in the same press finds its window up.

reWASD's crosshair commands do not import as Toggle Screen Overlay. Since PadForge's own crosshairs (#585), `RewasdTranslator` turns types 101 to 110 into Toggle Crosshair for crosshairs 1 to 10 and type 120 into Toggle Crosshair for every crosshair ([Crosshair](../features/crosshair.md)).

### The window

`ScreenOverlay` (`Views/ScreenOverlay.xaml.cs`) is a borderless, transparent, topmost WPF window with no taskbar button, built from the Touchpad Overlay. `OnSourceInitialized` sets `WS_EX_NOACTIVATE` and `WS_EX_TOOLWINDOW` before the first show, and its hook answers `WM_MOUSEACTIVATE` with `MA_NOACTIVATE`, so a macro that shows it during a game takes no focus.

It has two states. `SetArranging(true)`, while PadForge is the foreground process, clears `WS_EX_TRANSPARENT`, gives the drag surface a brush of alpha 1 (the least Windows routes a layered window's input to) and shows the ember outline and the corner grip. `SetArranging(false)` sets `WS_EX_TRANSPARENT`, so clicks reach the program beneath. A gesture in progress finishes in the state it began in. g-helper's `HardwareOverlay` and Forza-Telemetry-Splitter's `OverlayForm` run the same two states.

The right button or one finger drags the window, the grip sizes it, and the left button drags a zoomed picture's pan through `PanDragged` and `KeyboardScreenService.DragOverlayPan`. Each converts physical pixels to DIPs at the window's DPI. A lost capture or a hide ends a gesture. `KeepOnTop` walks the windows above the overlay (`GW_HWNDPREV`). When a visible window of another process sits above it, it puts the overlay back with `SetWindowPos(HWND_TOPMOST)` and `SWP_NOACTIVATE`, g-helper's check. It runs once a second while PadForge is not in front, and PadForge's own windows above it stay there. `SetContentOpacity` sets the opacity of the content view alone.

`ScreenOverlayContentView` draws the content to its bounds and draws again only when the content changes. A picture scales by `PictureScale`, the size that fits the bounds with its proportions kept, times the zoom. `FitPicture` centers it, or above 100 percent starts an overflowing direction at the pan, `RenderWindow`'s rule. Text is bold in `TextFaces.Screen`, white on black, inside a margin of a twentieth of the width (4 at the least), at the largest size that fits, found by halving. A change of the face, as a switch to or from Galactic Basic, draws it again. A color fills the bounds. The empty hint shows only while arranging, with the blank's reason.

### Placing the windows

`InputService.SyncScreenOverlays` brings the windows into line with the page whenever `DashboardViewModel.ScreenOverlays` raises a change, and on engine start. It closes windows whose overlay is gone, hides and detaches one turned off, and creates, places, attaches and shows one turned on. An overlay with no saved place, one the user never placed or one whose Reset Position came while it was hidden, is centered by `FlyoutPlacement.CenterOn` on the working area of the monitor that holds the window in front (`FlyoutPlacement.Front`, read before it shows), and moved 32 DIPs (`ScreenOverlayStep`) down and across per number after the first. `OverlayPlacement.EnsureOnScreen` centers an overlay no monitor's working area overlaps. A finished drag or resize saves `Left`, `Top`, `Width`, `Height` and the monitor under the window's center (`GetCurrentMonitor`). Reset Position centers a window that is up on the monitor it is on, or clears the saved place of one that is down. The engine's stop closes the windows rather than hiding them.

### Tests

`PadForge.Tests/ScreenOverlayTests.cs` holds the kind's place and the engine list, the macro editor's overlay choices and ordinals, the requests from any slot and with every window down, held and timed shows, every mode's content, the lightbar slot, the saved choices, picture loading and fitting, zoom, pan limits, the Pan macro and drag, the content view's drawing, the window's styles, arranging, click-through and `KeepOnTop`, opacity, placement, the page's add, remove and load, the settings and profile round trips, a pass that takes only the requests waiting as it began, the last of several shows for one target, and the bounds on a show's pictures.

---

## Residual

No keyboard with a screen, phone with Arx Control or S.T.R.I.K.E. 7 is on the bench, so none of the drawing or key paths has run against hardware or vendor software. The HID report is checked byte for byte against a line-for-line port of libg15's `dumpPixmapIntoLCDFormat`, and the G19 frame against G19USB's header and `ConvertBitmapToRGB565`. The key decoders, each screen's identity, the keys of two screens kept apart, the leading screen LGS shows, the macros' slot rule, the light bar by slot, the hand-off rules, the pulse, the renderer, the shows, the stopwatch, the pan limits, the settings round trip and the macro ordinals have behavioral tests. Every vendor library refuses to load in the test host, and fence tests check that each library load and each G19's device open ask their gate first. That Windows gives each keyboard's collections one container, and two keyboards two, is Windows' container rule as the analog keyboards rely on it, not measured on these models.

---

## Related pages

- [Keyboard Screens](../features/keyboard-screens.md)
- [Logitech G-Keys Internals](logitech-g-keys-internals.md): the row shape this one copies, and the other LGS library PadForge loads.
- [Peripheral Outputs Internals](peripheral-outputs-internals.md): mice, keyboards and lit units that take a virtual controller's lighting.
- [Input Pipeline](input-pipeline.md)

---

*Last updated for PadForge 7.0.0.*
