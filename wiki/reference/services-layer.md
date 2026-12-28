# Services Layer

*Five ViewModel-bridge services carry engine state to the WPF UI and back, with a bench of smaller workers beside them.*

Five service classes bridge **PadForge.Engine** with the **WPF UI layer** and get full sections on this page: `InputService`, `SettingsService`, `DeviceService`, `RecorderService`, and `ForegroundMonitorService`. They run on the WPF dispatcher thread unless noted otherwise. The other classes in `PadForge.App/Services/`:

| Resident | Role |
|----------|------|
| `DsuMotionServer` | DSU motion server on its own UDP thread. Lifecycle [below](#dsu-server-lifecycle), protocol on [DSU Protocol Implementation](dsu-protocol.md) |
| `WebControllerServer` | Phone-as-controller HTTP/WebSocket server, which serves Remote Play's page too. Lifecycle [below](#web-controller-server-lifecycle) |
| `PcAddresses` | The addresses of this PC that a page tells a device to open: the one in the home's network and the one in a ZeroTier network. [How they are chosen](remote-play-internals.md#the-address-the-port-and-the-firewall) |
| `PageSocket` | The web socket of every page: a wrapper around the one `HttpListener` hands out, which never gets a cancellation token. A cancel cuts the connection with `Abort`. A token canceled while a send fails could freeze two threads for good |
| `RemotePlaySessions`, `RemotePlayHost`, `RemotePlayWeb`, `RemotePlayLink`, `PcMute` | Remote Play (`Services/RemotePlay/`): who may watch, the picture and the sound of each viewer, the page's routes, the requests of linked PCs, and the PC's mute while somebody watches. Wiring [below](#remote-play), the rest on [Remote Play Internals](remote-play-internals.md) |
| `WatchWindows`, `WatchStore` | The other direction (`Services/RemotePlay/Watch/`): the windows that show paired PCs, one for each, and what is remembered of each PC. `MainWindow.RemotePlay.cs` makes them. [Internals](remote-play-internals.md#the-window-that-shows-another-pc) |
| `WebControllerTls` | The HTTPS lane for that server (#296). Generates a self-signed cert, installs it to `LocalMachine\My`, and binds it to the port through `netsh`. Motion sensors exist only in a secure context, so plain HTTP cannot carry gyro. `LastFailure(port)` records why the latest attempt failed, another program's binding on the port or a failed bind, for the HTTPS note on the Web Controller page in Extras |
| `WebControllerAccess` | The plain HTTP address's access code: generation (10 characters of Crockford base 32, 50 bits, from `RandomNumberGenerator`), constant-time comparison, the `PadForgeWebCode` cookie, the loopback test for This PC Only, the admission ruling, and DPAPI storage |
| `WebCustomLayoutStore` | The browser-built custom pad layouts (#296), machine-scoped. Holds one validated JSON array that rides `AppSettingsData` in PadForge.xml, deliberately not `ProfileData`. It keeps 64 layouts at most (`Most`), since any device in the network can send one, and a new one past that is refused with 409 |
| `WebControllerBindingPool` | Reference-counted leases on the HTTPS binding `WebControllerTls` makes per port. The first lease creates the binding, and releasing the last one removes it off the calling thread |
| `WebControllerListener` (file) | `IWebControllerListener` and its `HttpListener` implementation `HttpWebControllerListener`, the seam `WebControllerServer` listens through |
| `WebMenusService` | Builds each Web Menus phone's snapshot on the UI timer and serves its icons by token (#471). [Below](#web-menus-471) |
| `QrCode` | Byte-mode QR generator ported from the Nayuki reference, used only to render the web controller's addresses as QR codes on the Web Controller page in Extras |
| `VoiceMacroService` | Voice macro recognition (#317). One session per microphone, no shared mic and no voice pseudo-device. Started and shut down by the engine's Step 1 device sweep, not by `InputService.Start()` |
| `VoskModelStore`, `VoskSession` (`VoskVoiceEngine.cs`) | The Vosk recognition engine behind the same session surface SAPI uses (#317). The model is an embedded resource, unpacked once to a re-creatable cache under TEMP because Vosk loads a model from a directory. Nothing is downloaded, so recognition works with no network. SAPI is the fallback until the unpack finishes, and for the rest of the run when libvosk will not load, which leaves the cache alone. libvosk reports a model it cannot read by returning null. The store reads the native handle, so such a model is deleted and unpacked again and is never published as ready. Windows will not move a folder while any file in it is open, and a virus scanner or sync client often has a just-written file open for a moment, so the unpacked folder's move into the cache is tried up to ten times over about five seconds before the unpack counts as failed and waits five minutes to try again. `UnknownWord` names the first word of a phrase that the loaded model lacks (`Model.FindWord`), which Vosk would leave out of its grammar, so the phrase dialog refuses that phrase |
| `NfcReaderService` | PC/SC monitor for NFC macro triggers (#150). [Below](#nfcreaderservice) |
| `WorkshopProfileMaterializer` | Workshop import to `ProfileData` bridge (#9). [Below](#workshopprofilematerializer-v41-9) |
| `WorkshopTuningApplier` | Folds a Workshop import's parked tuning stamps into the assigned device's own settings (#9). [Below](#workshoptuningapplier-v41-9) |
| `WiiPairingService` | In-app Bluetooth pairing ceremony for Wii controllers (#116), following the sequence Dolphin documents, over the Win32 Bluetooth API |
| `Ds3PairingService` | DualShock 3 guided USB pairing ceremony (#116): sixpair over WinUSB plus the radio-side device record BthPS3 needs |
| `Ds3DriverInstaller` | Installs and arms the embedded BthPS3 / BthPS3PSM drivers and binds a docked DS3 to WinUSB, reboot-free. On a PC that enforces Code Integrity and refuses PadForge's WinUSB package, such as an ARM64 Surface with Memory integrity on, the refusal is remembered for the run and the pad goes to Windows' own WinUSB entry (`winusb.inf`) instead. On a Surface Pro with Memory integrity on, PadForge 6.1 pairs a DualShock 3 by USB and connects it over Bluetooth through BthPS3. Detail on [Driver Installation Internals](driver-installation-internals.md) |
| `PsmPatchCoordinator` | Keeps this process from turning on BthPS3's PSM rewriting while a Wii pairing runs (`Ds3DriverInstaller.SuspendPsmEnablingForWii`), and holds the grace after BthPS3 refuses a pad outside the PlayStation 3 family (#602) |
| `PsmPatchSnapshot` | One read of the BthPS3 filter state, or the exact point where the read failed, for `PsmPatchCoordinator` |
| `PsmAutoDisableWatch` | Sees BthPS3 turn PSM patching off on a radio, from the `BthPS3PSMPatchEnabled` value the filter saves in the radio's `Device Parameters` key, so `Ds3PairingService` can answer the refusal with a grace (#602). It watches each key the filter saved its state in and the device key of every present radio, through `RegNotifyChangeKeyValue`, and a Bluetooth radio that arrives after launch is added when MainWindow sees its arrival (`IsRadioArrival`, `Ds3PairingService.OnBluetoothRadioArrived`) |
| `GyroCalibratorService` | Samples an at-rest controller and writes the per-(device, slot) gyro bias onto its `PadSetting` |
| `CursorControlService` | Owns the 200 Hz desktop-cursor timeline feeding the "Mouse Position X" / "Mouse Position Y" sources (#107). The clamp region is the screen inset on each edge by `insetX` and `insetY`, then moved by `offsetX` and `offsetY` pixels (`ClampPoint`), so the region need not be centered |
| `HeadsetTrackerRepair` | Rebinds a Sony headset whose head-tracker HID child is missing or parked at `CM_PROB_FAILED_START` (#188), ported from `sony-head-tracker`'s `bluetooth.cpp` |
| `StarterProfileCatalog` | Builds the bundled starter profiles (#256) in code as ordinary `ProfileData`, every source on the empty "(Any device)" GUID. The Desktop profile's Show Keyboard on X is a keyboard menu (`KeyboardMenuDefaults.Create`, opened with X) instead of a Win+Ctrl+O macro (#566) |
| `LegacyBaseMappingProjection` | Writes a slot's Base-layer rows into the layerless descriptor fields of every assigned device's `PadSetting`. Called from `SettingsService.UpdatePadSettingsFromViewModels` |
| `SlotAppearancePersistence` | Captures and applies the per-slot 3D preview appearance (`SlotModel3DAppearances`), and rebuilds it from the legacy per-`PadSetting` maps for files saved before the move |
| `ExternalControlService` | The control pipe `PadForge.Control` (#366, #600): one command line in, one answer out, one command per connection. `AutomationHost` owns it and serves it while Automation is on. Detail on [External Control Internals](external-control-internals.md) |
| `AutomationHost` | Automation's host (#600), the one object between outside programs and PadForge. `MainWindow.StartAutomationHost` makes it once the settings are loaded, before the engine, and it lives as long as the app. It holds the switch and the level (`AutomationLevel`: Commands, Read, Send Inputs, Change Settings), the control pipe, the Automation pipe and its sessions, the command set (`AutomationCommands`), Activity, the questions waiting for the user (`AutomationApprovals`) and the connected programs (`AutomationClients`). It does not depend on the engine: `InputService.AttachAutomation` hands it the engine at each start (`AttachEngine`) and takes it back at each stop. See [Automation](../features/automation.md) |
| `AutomationPipe`, `AutomationSessions`, `AutomationSession` | The Automation pipe `PadForge.Automation` (#600): one long-lived connection per program, served while Automation or Plugins is on, with the control pipe's access list. Who connected is read from the token Windows hands the server (`AutomationClientIdentity`): another user, another Windows session, low integrity and an app container are refused. Each connection opens with `hello` and is a session that owns its devices (`ProgramDevices`), its holds and claims on other devices' controls (`AutomationHolds`), its values and what it follows (`AutomationWatch`, run on the poll thread after Step 2). A session that holds or drives keeps a lease: a line every 250 ms for a script, 2,000 ms for any other program. See [Scripts](../features/scripts.md) |
| `AssistantServer` | The MCP server inside PadForge (#600): one server per Automation pipe connection whose hello says `kind=mcp`, with a tool collection built for the level in force. It also sets `AutomationHost.Call`, so a script's `call` line takes the assistant's path. `AssistantUndo` puts back a program's newest run of changes. See [AI Assistants](../features/assistants.md) |
| `PluginsController`, `PluginManager`, `BuiltInPlugins` | Plugins (#600). `MainWindow.StartPlugins` makes the controller after the Automation host, since plugins connect over its pipe, and `OnClosing` ends it before the host. `PluginManager` starts each approved plugin as a child process with PadForge's rights, hashes the file again before each start (SHA-256), and starts one that exits again after 1, 2, 4 and 8 s, stopping it at the fifth failure in a row. `BuiltInPlugins` runs the Test Controller and Replay. See [Plugins](../features/plugins.md) |
| `ProblemRecorder`, `RecorderHost` | Record a Problem (#600): a recording of what PadForge read, sent and logged, scrubbed of private values, written in the signed-in user's temp folder. The poll thread hands changes to a ring (`RecordingCapture`), and the recorder's own thread writes them ten times a second. `RecorderHost` answers for the running app, and `InputService.TickProblemRecorder` carries the Problem Recording macros on the UI tick. See [Record a Problem](../features/problem-recorder.md) |
| `ControllerDatabaseController`, `ControllerDatabaseUpdater` | The Controller Database row of the Settings Updates card (#600): Update Now, the row's reset and Download From. A download starts only when the user presses Update Now, one runs at a time, and a stored download replaces the section in memory and reaches PadForge.xml through the ordinary save. UI thread only. See [Controller Database](../features/controller-database.md) |
| `InstanceLock`, `InstanceSignal`, `RunningCopy`, `ClientRun`, `StartWithRights` | One running copy and its command line (#600). `Program.Main` decides what a start is before WPF loads: a client (`ClientRun`) hands its switches to the running copy with its caller's rights and exits with a code, and the app's start without rights starts the exe again through Windows' prompt (`StartWithRights`). The single-instance lock is a mutex in a private namespace only administrators can open (`InstanceLock`). `InstanceSignal` is the running copy's side: two message-only windows a second copy looks for (the signal window, and the ready window that stands while the copy is past its start and not closing) and a signal pipe that takes show, exit and a logon start's switches. See [Command Line](command-line.md) |
| `TouchControllerService` | The Touch Controller's state (#599), on the UI thread: on or off with the profile, which pad shows, hidden to the grip or showing, arranging or not, the device's registration at each engine start (`EngineStarted`, `EngineStopped`), and why nothing shows (`TouchControllerAbsence`). Every trigger asks for one refresh posted to the UI thread. `InputService.TouchController` holds it for the life of PadForge. [Below](#touch-controller-599) |
| `TouchControllerOverlay`, `TouchControllerArrangeHost` | The service's two hosts (#599), set by MainWindow. The overlay draws each cluster of the pad's controls as a layered, topmost, non-activating Win32 window on one thread of its own, and writes the device's state from that thread (`TouchPlay`). The arrange host opens Arrange (`TouchControllerArrangeWindow`) on the display the pad plays on. [Below](#touch-controller-599) |
| `GameSenseClient` | The client for the GameSense server inside SteelSeries GG (#494). One PADFORGE game carries the rumble event the tactile Rival mice play and a color event per device type (mouse, keyboard, headset). The peripheral host's GameSense worker makes every call. Detail on [Peripheral Outputs Internals](peripheral-outputs-internals.md) |
| `LogiLedEngineNative` | The registry-loader shim that finds and binds the LED engine G HUB or Logitech Gaming Software installs, for the peripheral host's LED SDK worker (`LedSdkBackend`, #494). Its process check (`lghub_agent`, `lgs`, `LCore`) also tells the linker whether that software runs |
| `SensaHapticsService` | Streams the Razer Sensa row's rumble into Razer Sensa HD haptics through the Interhaptics engine (#374). The peripheral host runs it only while that row is assigned to a virtual controller or Identify buzzes it (#494). Detail on [Sensa Haptics Internals](sensa-haptics-internals.md) |
| `PeripheralSwitchMigration` | Turns three retired Dashboard switches into assignments of the vendor rows that replaced them (#494): the Razer Chroma (#373) and Logitech LIGHTSYNC (#382) lightbar mirrors and Razer Sensa (#374). [Below](#peripheral-outputs-lifecycle-494) |
| `LinkStreamTimer`, `ReconnectPause`, `PairingQuestions` | Remote Link's timing (#138): the 125 Hz timer that sends this PC's shared devices and rests while no PC is connected, the pause between automatic calls to a paired PC, and the limit on how often other PCs may bring the pairing prompt. Detail on [Remote Link Internals](remote-link-internals.md) |
| `RemoteAssignmentService` | Applies a paired Remote Link peer's authenticated slot-assignment requests on the UI dispatcher, refused unless that peer's trust entry allows remote assignments. Detail on [Remote Link Internals](remote-link-internals.md) |
| `UpdateService` | In-app updates (#457): the release check, the download and its SHA-256 check, the record of an install waiting for the next launch, the handover to the helper that swaps the exe, and the cleanup. Detail on [Updates Internals](updates-internals.md) |
| `UpdateController` | The Settings > Updates card (#457): the check timer, Check Now, Install and Restart, the background download, and every status line. UI thread only. Detail on [Updates Internals](updates-internals.md) |
| `DreamcastScreenService` | What each Bliss-Box port's Dreamcast screen shows (#469), with the per-port choices `BlissBoxPortData` keeps in the settings file. Detail on [Bliss-Box Internals](bliss-box-internals.md) |
| `KeyboardScreenService` | What each keyboard screen shows (#519), with the per-screen mode, picture and pan `KeyboardScreenData` keeps in the settings file by the screen's id, the four keyboard screen macros, and the line on each screen's Devices row. Detail on [Keyboard Screens Internals](keyboard-screens-internals.md) |
| `GiveBackTask` and `GiveBackRun` | One-shot SYSTEM tasks that give a taken keyboard, mouse or touchpad back to Windows after a crash, kill or power cut (#549). [Below](#give-back-tasks-549) |
| `HiddenControllerRelease` | Cycles the hub port of a USB controller PadForge just hid, so a program that already opened it loses it (#484). [Below](#hiddencontrollerrelease-484) |
| `FreedButtonCleanup` | Clears mappings that name a chat word, voice phrase, NFC tag or handheld button after it is removed (#555). [Below](#freedbuttoncleanup-555) |
| `BthPS3Removal`, `HIDMaestroRemoval` | The Settings removal tools for the BthPS3 stack and for HIDMaestro, each with a Preview and a Run. [Below](#removal-tools-in-settings) |
| `TouchSenseBinding`, `WinUsbKeyboardBinding` | Read-only views of which TouchSense mice, keyboards and mice sit on PadForge's WinUSB package and what the Devices page offers (#494, #549) |
| `DisplayPose` | One slot as the controller picture page draws it (#555). [Below](#twitch-chat-and-the-controller-picture-page-555) |
| `GameModServer`, `GameModPortFiles` | The DSX-compatible UDP server for game mods and the two port files it keeps in step with a running DSX (#529). Detail on [Game Mods Internals](game-mods-internals.md) |
| `IcueSdkNative` | The iCUE SDK binding for the peripheral host's iCUE worker (#557). [Below](#peripheral-sdk-shims-494-557) |
| `VendorUsbDriverInstaller` | Binds the inbox WinUSB driver to the controllers the SDL fork reads through libusb (hifihedgehog/SDL#33), one package per device node on the DualShock 3 template. Detail on [Driver Installation Internals](driver-installation-internals.md) |
| `DriverPackageCatalog` | Writes and signs the catalog of each driver package PadForge stages (#587), in process, through the catalog functions of `wintrust.dll` and `SignerSignEx2` of `mssign32.dll`. Each package is an INF alone that takes its driver from `winusb.inf` or `xusb22.inf`. One catalog per `CatalogFile` entry, version 2, each INF a SHA-1 and a SHA-256 member, and the hardware IDs and the OS attribute for the machine's architecture. An INF with `CopyFiles` is refused. `Ds3DriverInstaller.SignDriverPackage` calls `Write` and `Sign` for both installers |
| `DsxStandIn` | The DSX.exe stand-in for game mods that turn themselves off without a process named DSX (#529). The embedded `PadForge.DsxStandIn.exe` is written to `%TEMP%\PadForge_DSX\DSX.exe` and runs only while the game mod server listens with its switch on, inside a job object that ends it with PadForge. Detail on [Game Mods Internals](game-mods-internals.md) |
| `CrosshairData` (file) | The saved shapes of the crosshairs and the magnifier (#585): `CrosshairData` (at most ten crosshairs, `MaxCrosshairs`, each with its switch, display, offset and look), `MagnifierData`, and the `CrosshairStyle`, `MagnifierMode`, `MagnifierFollow` and `LensShape` enums, saved by ordinal. Kept in the settings file globally and per profile. [Below](#crosshairs-and-magnifier-585) |
| `MagnifierService` | The magnifier's three modes (#585): Lens (a magnifier control in a topmost layered window the mouse goes through), Full Screen (`MagSetFullscreenTransform`, set back to 1 when it hides and when the engine stops) and Spotlight (a shade over the display with a cut-out). It follows the display's center, the pointer or the first crosshair that is on. UI thread only. [Below](#crosshairs-and-magnifier-585) |
| `LayerFlyoutDirector` | Decides on each UI tick what the Shift Layer Flyout does (#581): show a layer, hold it up, hide it, or nothing, from the layer each slot is on and each layer's Flyout choice. It holds no window |
| `DeviceOverlayDirector` | Decides when the profile flyout names a mapped device that disconnects or connects (#600), and a device no virtual controller uses when it connects (#623). `InputService.UpdateDeviceOverlays` reads the rows four times a second and hands it the readings (`DeviceOverlayReading`: the device, online or not, the controllers it is assigned to as bits, whether it raises overlays). It answers with one line at a time: the rate of one per device every ten seconds, bursts within half a second sharing a line, the third drop in a minute said once and five quiet minutes after it, PadForge's own drops said of nothing, and the settle after an engine start, a sleep or a port PadForge cycled. A device no controller uses says only that it connected, and whether a device is mapped is read again when its line shows. A device's first read says nothing, except a row that joined the list since the walk before (`DeviceOverlayReading.Joined`, from `InputService.SeenRows`), which is a device plugged in for the first time or one a program added, and is decided as a connect. It holds no window. See [Connection Overlays](../features/connection-overlays.md) |
| `RtssOverlay`, `RtssLines` | The overlays' lines in RivaTuner Statistics Server (#623). `RtssOverlay` opens RivaTuner's shared memory `RTSSSharedMemoryV2` when it exists, claims an entry owned by `PadForge`, writes the text under RivaTuner's busy bit and raises its frame counter, and clears the entry when the lines end, as CapFrameX's `RTSSCoreControl.cpp` (`UpdateOSD`, `ReleaseOSD`) and RTSSSharedMemoryNET's `OSD.cpp` write it. Each write opens the mapping and lets it go, so nothing stays open or polls while no overlay shows. Colors go in as `<C=RRGGBB>` from shared memory version 2.11 (`VersionTags`), a layout version, not a RivaTuner release. `RtssLines` holds the profile flyout's line and the shift layer's, the layer's under the other, in that one entry. It never starts RivaTuner, and with RivaTuner closed every call returns at once. UI thread only |

> **Engine-side subsystems (3.4).** Two more runtime subsystems sit alongside these services. `AudioPassthroughService` drives controller speaker output on its own worker and Bluetooth threads, and the Remote Link server runs the device-sharing transport. Both are wired through `InputService` and documented on their own pages: [Controller Audio Internals](controller-audio-internals.md) and [Remote Link Internals](remote-link-internals.md).

> **Head tracking (4.4.0, #355).** `HeadTrackingRuntime` and `HeadTrackerDevice` live in `PadForge.App/Common/Input/`, not in `Services/`, and `InputService` starts nothing for them. See [Head Tracking Internals](head-tracking-internals.md) for the runtime.

> **Game Telemetry (#531).** `GameTelemetryRuntime` and `GameTelemetryDevice` live in `PadForge.App/Common/Input/Telemetry/`. `InputManager` opens the row in Step 1, and `InputService` builds only its status lines (see [Game Telemetry Status](#game-telemetry-status-531)). See [Game Telemetry Internals](game-telemetry-internals.md) for the runtime.

> **Flydigi Apex sessions (#586).** `FlydigiApexService` and `FlydigiApexSession` live in `PadForge.App/Common/Input/Flydigi/`. The poll loop opens a session the first time it reads an Apex pad that answers with its model, and `InputManager.Stop` closes them all. `InputService.Start()` lets them open again (`FlydigiApexService.Restart`). See [FlydigiApexService](#flydigiapexservice) below and [Flydigi Apex Internals](flydigi-apex-internals.md).

> **Wheel centering (#588).** `WheelCenteringRuntime` lives in `PadForge.Engine/Common/Steering/`, one per wheel on its `UserDevice` (`UserDevice.Centering`, made on first use). The force feedback pass steps it on the polling thread. The Centering card and the Release Test window read it from the UI thread. `InputService.Centering.cs` loads the card's settings. See [Wheel Centering](#wheel-centering-588) below and [Wheel Centering Internals](wheel-centering-internals.md).

> **App-side helpers (3.6.0).** Five more App-side services and helpers, added in 3.6.0, run off the dispatcher thread on their own workers or as `static` P/Invoke surfaces. `HapticToneService` and `WiiSpeakerService` turn macro sounds into HD-haptic tones and Wii-speaker PCM. `NfcReaderService` (with `WinScard`) owns the PC/SC monitor for NFC macro triggers. `BluetoothLinkHelper` performs per-family Bluetooth disconnect. They live in `PadForge.Common.Input` (and `PadForge.Services` for `NfcReaderService`), and are documented in [App-Side Services and Helpers (3.6.0)](#app-side-services-and-helpers-360) below. 4.1.0 added three more to the same section: `TouchpadPulseService` (#219), `SwitchHomeLedSetter` (#226), and `RumbleAudioService` (#236, the Bass Shakers renderer). 4.3.0 added `SpaceMouseService` (#288), which opens 3Dconnexion 6DoF pucks directly and attaches them to SDL as virtual joysticks, because SDL's raw-input backend subscribes to the gamepad usage only and never turns a multi-axis controller into a joystick. It is owned by `InputManager`, not by `InputService`.

```mermaid
graph TB
    MW[MainWindow]
    IS[InputService]
    SS[SettingsService]
    DS[DeviceService]
    RS[RecorderService]
    FMS[ForegroundMonitorService]
    IM[InputManager<br/>Polling Thread]
    DSU[DsuMotionServer<br/>UDP Thread]
    WCS[WebControllerServer<br/>HTTP Thread]
    ABD[AudioBassDetector<br/>WASAPI Thread]

    MW <-->|30Hz UI timer| IS
    MW --> SS
    MW --> DS
    MW --> RS
    IS <-->|1000Hz polling| IM
    IS --> DSU
    IS --> WCS
    IS --> ABD
    IS --> FMS
    SS -->|Load/Save XML| IS
    DS -->|Device events| IS

    %% two rows under InputService
    DSU ~~~ ABD
    WCS ~~~ FMS

    style IS fill:#f3e5f5
    style IM fill:#e1f5fe
    style DSU fill:#e8f5e9
    style WCS fill:#e8f5e9
    style ABD fill:#fff3e0
    style FMS fill:#fff3e0
```

---

## Table of Contents

- [Architecture Overview](#architecture-overview)
- [Threading Model](#threading-model)
- [InputService](#inputservice)
  - [Constructor and Initialization](#constructor-and-initialization)
  - [Start / Stop / Dispose](#start-stop-dispose)
  - [30Hz UI Timer Tick](#30hz-ui-timer-tick)
  - [Dashboard Updates](#dashboard-updates)
  - [Devices Page Raw State](#devices-page-raw-state)
  - [Mapping Live Values](#mapping-live-values)
  - [Settings Sync (ViewModel to PadSetting)](#settings-sync-viewmodel-to-padsetting)
  - [Settings Forwarding (OnSettingsPropertyChanged)](#settings-forwarding-onsettingspropertychanged)
  - [Dashboard Forwarding (OnDashboardPropertyChanged)](#dashboard-forwarding-ondashboardpropertychanged)
  - [Engine Event Handlers](#engine-event-handlers)
  - [Device List Sync](#device-list-sync)
  - [Per-Device Settings Swap](#per-device-settings-swap)
  - [Copy / Paste Settings](#copy-paste-settings)
  - [Macro Snapshot Sync](#macro-snapshot-sync)
  - [Macro Trigger Recording](#macro-trigger-recording)
  - [DSU Server Lifecycle](#dsu-server-lifecycle)
  - [Game Mod Server Lifecycle (#529)](#game-mod-server-lifecycle-529)
  - [Game Telemetry Status (#531)](#game-telemetry-status-531)
  - [Twitch Chat and the Controller Picture Page (#555)](#twitch-chat-and-the-controller-picture-page-555)
  - [On-Screen Keyboard (#566)](#on-screen-keyboard-566)
  - [Precision Touchpads and Keyboard Takeovers (#549)](#precision-touchpads-and-keyboard-takeovers-549)
  - [Keyboard Screens and Screen Overlays (#519, #560)](#keyboard-screens-and-screen-overlays-519-560)
  - [Crosshairs and Magnifier (#585)](#crosshairs-and-magnifier-585)
  - [Wheel Centering (#588)](#wheel-centering-588)
  - [Device Overlays and RivaTuner (#600, #623)](#device-overlays-and-rivatuner-600-623)
  - [Touch Controller (#599)](#touch-controller-599)
  - [Web Controller Server Lifecycle](#web-controller-server-lifecycle)
  - [Audio Bass Detector Lifecycle](#audio-bass-detector-lifecycle)
  - [Peripheral Outputs Lifecycle (#494)](#peripheral-outputs-lifecycle-494)
  - [Device Hiding](#device-hiding)
  - [Auto-Idle](#auto-idle)
  - [Profile Switching](#profile-switching)
  - [Slot Reordering](#slot-reordering)
  - [Test Rumble](#test-rumble)
  - [All Public Methods](#inputservice-all-public-methods)
  - [All Events](#inputservice-all-events)
- [SettingsService](#settingsservice)
  - [Constructor and Initialization](#settingsservice-constructor-and-initialization)
  - [File Discovery](#file-discovery)
  - [Load](#load)
  - [Save](#save)
  - [MarkDirty and Autosave](#markdirty-and-autosave)
  - [Reset and Reload](#reset-and-reload)
  - [Profile Loading](#profile-loading)
  - [All Public Methods](#settingsservice-all-public-methods)
  - [All Events](#settingsservice-all-events)
- [DeviceService](#deviceservice)
  - [Constructor and Initialization](#deviceservice-constructor-and-initialization)
  - [Device Assignment](#device-assignment)
  - [Slot Management](#slot-management)
  - [Device Hiding Toggle](#device-hiding-toggle)
  - [All Public Methods](#deviceservice-all-public-methods)
  - [All Events](#deviceservice-all-events)
- [RecorderService](#recorderservice)
  - [Constructor](#recorderservice-constructor)
  - [Recording Flow](#recording-flow)
  - [Detection Algorithm](#detection-algorithm)
  - [Press recording (#566)](#press-recording-566)
  - [All Public Methods](#recorderservice-all-public-methods)
  - [All Events](#recorderservice-all-events)
- [ForegroundMonitorService](#foregroundmonitorservice)
  - [How It Works](#how-it-works)
  - [All Public Methods](#foregroundmonitorservice-all-public-methods)
  - [All Events](#foregroundmonitorservice-all-events)
  - [The manual-switch funnel](#the-manual-switch-funnel)
- [App-Side Services and Helpers (3.6.0)](#app-side-services-and-helpers-360)
  - [HapticToneService](#haptictoneservice)
  - [TouchpadPulseService](#touchpadpulseservice)
  - [SwitchHomeLedSetter](#switchhomeledsetter)
  - [WiiSpeakerService](#wiispeakerservice)
  - [RumbleAudioService](#rumbleaudioservice)
  - [NfcReaderService](#nfcreaderservice)
  - [WinScard](#winscard)
  - [BluetoothLinkHelper](#bluetoothlinkhelper)
  - [FlydigiApexService](#flydigiapexservice)
- [WorkshopProfileMaterializer (v4.1, #9)](#workshopprofilematerializer-v41-9)
- [WorkshopTuningApplier (v4.1, #9)](#workshoptuningapplier-v41-9)
- [Give-back and Cleanup Helpers](#give-back-and-cleanup-helpers)
- [MainWindow Service Wiring](#mainwindow-service-wiring)
- [Service Interaction Patterns](#service-interaction-patterns)

---

## Architecture Overview

```mermaid
flowchart LR
    Engine["InputManager<br/>background thread<br/>polls at about 1000 Hz"]
    Input["InputService<br/>UI thread<br/>30 Hz timer"]
    Store["SettingsManager<br/>static, shared"]
    Models["MainViewModel<br/>PadViewModels<br/>DashboardVM<br/>DevicesVM<br/>SettingsVM"]
    File["SettingsService<br/>XML load and save"]
    Engine -->|"engine state arrays"| Input
    Input -->|"pushes to ViewModels"| Models
    Models --> Store
    File --> Store
    Store -->|"PadSettings, slot types,<br/>macro snapshots"| Engine
```

### Data flow

| Direction | Mechanism | Frequency |
|-----------|-----------|-----------|
| Engine -> UI | InputService reads `CombinedOutputStates[]`, `SelectedDeviceVibrationStates[]`, `VibrationStates[]`, `CombinedTouchpadStates[]`, `CombinedRawHidStates[]`, `CombinedMidiRawStates[]`, `CombinedKbmRawStates[]`, `CombinedVrRawStates[]` | 30 Hz (UI timer) |
| UI -> Engine | InputService writes `SlotControllerTypes[]`, `SlotProfileIds[]`, `MacroSnapshots[]`, `_midiConfigs[]`, `_kbmConfigs[]` (KBM surfaces #408 and SOCD #205), `_deviceSlotConfigs[]`, `_perDeviceSlotConfigs[]`, `SelectedDeviceGuids[]`, plus per-slot Extended config via `SyncExtendedConfigToSlot()` | 30 Hz (SyncViewModelToPadSettings), and one slot at once when it starts or gets a device (SyncSlotToEngine) |
| UI -> PadSetting | InputService pushes deadzone, force feedback, mapping values to PadSetting objects | 30 Hz (SyncViewModelToPadSettings) |
| Engine event -> UI | `DevicesUpdated`, `FrequencyUpdated`, `ErrorOccurred` marshalled via `Dispatcher.BeginInvoke` | On engine event |
| Settings file -> Memory | SettingsService deserializes XML into SettingsManager collections | On load |
| Memory -> Settings file | SettingsService serializes SettingsManager + ViewModel state to XML | On MarkDirty (250 ms engine push, full save after 2 s quiet) |

> **Button SOCD (4.1.0, discussion #240).** KB+M slots get keyboard SOCD (#205) through the `_kbmConfigs[]` sync above. Controller slots (Xbox / PlayStation / Nintendo / Extended) have their own SOCD lane that bypasses the 30 Hz sync entirely: `MappingSet.SocdMode` / `SocdPairs` on the slot's MappingSet, read directly by the engine from `SettingsManager.SlotMappingSets` and applied to the slot's final combined output right before the Step 5 submit (`SlotButtonSocd`). Gamepad-surface slots pair buttons by mapping target name ("ButtonA:ButtonB"). Raw-surface slots (Extended, Nintendo) pair flat button indices ("12:13"). Pair semantics are the #205 `SocdCleaner` state machine: LastWins, Neutral, or FirstWins, with the winner's release re-pressing the still-held partner the same frame.

---

## Threading Model

PadForge uses three primary threads. Knowing which thread owns what prevents race conditions.

| Thread | Owner | Rate | Responsibilities |
|--------|-------|------|------------------|
| **UI thread** (WPF Dispatcher) | MainWindow | 30 Hz timer | All ViewModel property writes, device list sync, Home updates, overlay, crosshair and magnifier windows, macro recording, profile switching, settings forwarding |
| **Polling thread** | InputManager | 1000 Hz by default, 60 to 10000 | SDL input read, mapping, deadzone processing, virtual controller output, rumble, DSU broadcast |
| **Subsystem threads** | Various | Varies | DSU server (UDP), Web controller (HTTP/WebSocket), Audio bass detector (WASAPI), HidHide controller, the peripheral host's link thread and output workers (#494), one writer thread per Flydigi Apex session (#586), the control pipe's and the Automation pipe's workers and the sessions' clock (#600), the problem recorder's writer thread (#600), the Touch Controller overlay's own thread (#599), Remote Play's capture, encoder, sound and network threads while a device watches, and the threads of a window that shows another PC ([the list](remote-play-internals.md#threads-and-locks)) |

### Thread-safety conventions

| Data | Strategy |
|------|----------|
| **SettingsManager collections** (`UserDevices`, `UserSettings`) | `SyncRoot` lock on both UI and polling threads |
| **PadSetting string properties** | Atomic reference assignment. UI writes at 30 Hz, the polling thread reads at the poll rate (1000 Hz by default) |
| **InputManager arrays** (`CombinedOutputStates[]`, `VibrationStates[]`, etc.) | Simple value copies, no locking |
| **Macro snapshots** | Atomic array reference swap by UI thread. Polling thread reads the reference |
| **Engine events** (`DevicesUpdated`, `FrequencyUpdated`) | Fire on polling thread, marshalled to UI via `Dispatcher.BeginInvoke` |

---

## InputService

**File:** `PadForge.App/Services/InputService.cs`, plus eighteen partials: `InputService.Automation.cs` (the engine's side of the Automation pipe, #600), `InputService.DeviceOverlays.cs` (the device overlays' walk, #600, #623), `InputService.ProblemRecording.cs` (the problem recorder's share of the UI tick, #600), `InputService.TouchController.cs` (the Touch Controller's service and macros, #599), `InputService.RatePick.cs` (the polling rate's pick for this PC), `InputService.UiPark.cs` (the UI timer while the window cannot render), `InputService.Tablets.cs` (pen tablet capture, #484), `InputService.BlissBox.cs` (#469), `InputService.KeyboardScreens.cs` (#519, and the Screen Overlay windows, #560), `InputService.Falcon.cs` (#521), `InputService.GameMods.cs` (#529), `InputService.GameTelemetry.cs` (#531), `InputService.TwitchChat.cs` (#555), `InputService.Touchpads.cs` (Use Only in PadForge for precision touchpads, plus the WinUSB keyboard takeovers, #549), `InputService.OnScreenKeyboard.cs` (#566), `InputService.Crosshairs.cs` (the crosshair windows and the magnifier, #585), `InputService.Centering.cs` (the Centering card's settings, #588) and `InputService.RemotePlay.cs` (Remote Play's switch, firewall rule, mute and the controllers of those who watch)
**Implements:** `IDisposable`

Central service bridging the InputManager engine with WPF ViewModels. Owns the InputManager instance, runs the 30 Hz UI timer, and manages the subsystem lifecycles (DSU, game mod server, web server, Remote Link, peripheral outputs, overlays and the device overlays, crosshairs and magnifier, the Touch Controller, audio bass detector, foreground monitor, device hiding). The control pipe is no longer among them: `AutomationHost` serves it whether or not the engine runs (#600).

### Constructor and Initialization

```csharp
public InputService(MainViewModel mainVm)
```

**Constructor:**
1. Stores `MainViewModel` reference, captures `Dispatcher.CurrentDispatcher`, and points `HiddenControllerRelease.RowsPending` at `EngineIsListing`. Points `DeviceOverlayDirector.Silenced` at the diagnostics line for a device that went quiet, makes the RivaTuner lines (`RtssLines`) over one `RtssOverlay` and hands its `IsRunning` to the Overlays page (`DashboardViewModel.RivaTunerRunningCheck`), and makes the `TouchControllerService`, attached to the Touch Controller page's view model (#599, #623).
2. Subscribes to `Strings.CultureChanged` for language-change status refresh.
3. Subscribes to `SelectedDeviceChanged`, `MappingsRebuilt`, `LayerChanging` and `LayerActivated` on every `PadViewModel`, and sets each pad's `SteeringReloadCallback`.
4. Subscribes to `DevicesViewModel.PropertyChanged` for offline device detail display.
5. Wires the PS Move hooks (`PsMoveDirectService.PersistRequested` and `DockObserved`), the Navigation controller's dock hook (`Ds3DirectService.NavDockObserved`), and the Remote Link peer events on `SettingsViewModel` (revoke, revoke all, rename, connect, assignment permission, assignments dialog, identity protection). A docked PS Move or Navigation controller pairs on a `Task.Run` worker. The `_previousSelectedDevice` dictionary (per-pad device GUID for save-before-switch) is a field initializer.

### Start / Stop / Dispose

#### `Start()`

Startup sequence:

1. **Heal the slot topology**. `CompactSlotsForGaps()` closes pad-index gaps left by saves taken before compaction-on-delete landed, before the engine or the default snapshot sees the layout.
2. **Reset macro runtime latches**. Every macro's trigger latches and every action's toggle latches are cleared, so a Toggle left latched at the previous stop cannot re-fire with no input.
3. **Create InputManager**. The problem recorder's host takes the new engine and this service (`RecorderHost.Engine`, `RecorderHost.Input`, #600). `RemoteMidiInputDemand` is set to `HasFreshRemoteMidiDemand`, and `WindowRecorderListens` to `WindowRecorderListens`. `ApplyEffectivePollingRate()` sets `PollingRateHz` through the #365 resolver (`PollingRates.Resolve`), so an active profile's `PollingRateOverrideHz` outranks `SettingsViewModel.PollingRateHz`. `HmInactivityTimeoutSeconds` comes from `HmInactivityDestroyTimeoutSeconds`.
4. **Copy slot config**. Copies `SlotControllerTypes[]`, `SlotProfileIds[]`, Extended/MIDI/KBM configs, and the per-slot and per-device config bags from PadViewModels to the engine, and subscribes each pad's `ActiveDeviceConfigPropertyChanged` and `AssignOfferDismissed`. Home's `HomeOfferDismissed` is subscribed once (#574), and the assign-offer baseline is re-armed, so the first device walk after a start counts as the enumeration and offers nothing. `StartDeviceOverlays()` marks the rows as unsettled, so a device connected all along raises no overlay, and listens for Windows' sleep. `RtssLines.ClearAll()` empties any RivaTuner entry PadForge left (#623).
5. **Subscribe to the source registries**. `NfcTagRegistry.RegistryChanged` (#150), `VoicePhraseRegistry.RegistryChanged` (#317), `ChatCommandRegistry.RegistryChanged` (#555), `HandheldButtonRegistry.RegistryChanged` and `.ActivityChanged` (#343), `LearnedKeyMaps.Changed`, `KeyboardProfileBackups.Changed`, `AnalogKeyboardRuntime.KeyOrdersChanged` (#468), `BlissBoxRuntime.PortChanged` (#469) and `SdlDeviceWrapper.RumbleFoundAfterOpen`. `WatchCapture.TakeHooks` is set to `HooksForCapture` and `InputHookManager.Capture.HooksFree` is subscribed, so a window that shows another PC can take this one's keyboard and mouse. On an NFC tag register or remove, the handler re-reads each reader's `DeviceObjects` under `UserDevices.SyncRoot`, rebuilds every pad's input picker off the lock so the named tag appears or disappears as a bindable row, and refreshes the Devices-page tag preview if a reader is selected. Subscribed here, after settings load, so the load-time registry fan-out is not double-handled. The same block points `SdlDeviceWrapper.ExternalVoiceAugment` at `VoicePulse.Apply`, `UserDevice.Ds4BtMicEnabled` at the DualShock 4 microphone lane (#528), `StableXInputInstance.PersonaInScope` at `InputManager.ChecksUsbipAncestry`, and `BlissBoxApi.DeviceObjectsProvider` at `BlissBoxRuntime.ProvideObjects`. `Stop()` takes every one of these subscriptions down.
6. **Subscribe to engine events**. `DevicesUpdated`, `TabletCaptureChanged`, `TouchpadCaptureChanged`, `WinUsbTakeoversFound`, `ControllerDatabaseRowFirstUsed`, `FrequencyUpdated`, `ErrorOccurred`, `ErrorResolved`, `HmVcInactivityDestroyed`, `HmVcWentNonActive`. `WinUsbOrphanFind` is set to `WinUsbKeyboardBinding.FindOrphans` over the Settings opt-ins.
7. **Wire the static providers**. The `UserEffectsDispatcher` rumble / trigger / battery / test-target lambdas, the `SourceCoercion` gyro, gravity, balance, IR, gesture and menu providers, the `AudioPassthroughService` and `HapticToneService` hooks, and `InputManager.PointerModeCycleApply` / `GuideLedApply` / `GyroRecenterApply`. All are cleared again in `Stop()`.
8. **Create CursorControlService**. The 200 Hz cursor sampler backing the Mouse Position sources (#107).
9. **Start the self-healing sink workers**, unconditionally (cheap when nothing is configured): `RumbleAudioService.EnsureStarted()` (#236), `WiiSpeakerService.EnsureStarted()`, `HapticToneService.EnsureStarted()`. A one-shot `Reconcile()` on `AudioPassthroughService`, `WiiSpeakerService` and `HapticToneService` runs between them, and only when some device already has `AudioPassthroughEnabled`, so the audio threads stay off for users who never turn a mirror on. `FlydigiApexService.Restart()` (#586) then lets the Flydigi Apex sessions that the last engine stop closed open again.
10. **Subscribe to ViewModel changes**. `SettingsViewModel.PropertyChanged`, `DashboardViewModel.PropertyChanged`, `ResetTouchpadOverlayPositionRequested` and `ResetScreenOverlayPositionRequested`, and the touchpad-gesture hooks on `SettingsService`: `TouchpadGesturesProvider` hands over the working gesture list at save time, and `TouchpadGesturesApplier` re-seeds it at load. Every pad's input picker is then rebuilt, so the gesture gating applies on first paint.
11. **Create ForegroundMonitorService**. Subscribes `ProfileSwitchRequired` to `OnAutoProfileSwitchRequired`.
12. **Start the peripheral host**. `StartPeripheralOutputs()` (#494) has no setting: the peripheral host runs with the engine, and every peripheral output follows assignment. The Razer Chroma (#373) and Logitech LIGHTSYNC (#382) mirrors and the Razer Sensa switch (#374) became its vendor rows. See [Peripheral Outputs Lifecycle](#peripheral-outputs-lifecycle-494).
13. **Capture default profile snapshot**. Uses `PendingDefaultSnapshot` (from prior XML) or creates one via `SnapshotCurrentProfile()`.
14. **Start engine**. `_inputManager.Start()` launches the polling thread. When the backend fails to initialize, `IsRunning` stays false, and `Start()` calls `Stop()` and returns, so the interface never reads Running on an engine with no poll thread.
15. **Start subsystems**. DSU, the game mod server (#529), the web controller, Remote Play and Remote Link, each behind the switch on its Extras page. One listener serves the web controller and Remote Play, and it also runs for the answer page while both are off (`AnswerRouteWanted`, #600). `LetWatch` opens Remote Play's sessions before that listener starts. Then the Automation host gets the new engine (`AttachAutomationToEngine`, #600), the touchpad overlay opens when `EnableTouchpadOverlay` is on, the Screen Overlays that are on (`ScheduleScreenOverlaySync`), the crosshairs and the magnifier that are on (`OpenCrosshairs`, #585), the Touch Controller registers its device with the engine (`TouchController.EngineStarted`, #599), and the audio bass detector when a created slot uses audio rumble (`SyncAudioBassDetector`).
16. **Clear stale HidHide state and apply device hiding**, as one apply (`ApplyDeviceHidingAtEngineStart`): `HidHideController.ClearAll()` removes leftover entries unless `KeepHidHideCloaksBetweenLaunches` is on, then the HidHide blacklist and the input hooks are applied. A request for an apply that arrives meanwhile runs after.
17. **Start UI timer**. 30 Hz `DispatcherTimer` at `DispatcherPriority.Render` (`UiTimerIntervalMs` = 33). Subscribes `AmbientMotionProbe.RenderabilityChanged`, and `AttachUiWakes()` points `UiWake` and `UserDevice.OnlineNotice` at `RequestUiPass`, so a parked timer gets a pass when a duty asks for one (`InputService.UiPark.cs`).
18. **Update state**. Sets `IsEngineRunning = true`, writes "Engine started." (`Status_EngineStarted`) to the status line, and runs `UpdateIdleState()` so an empty config starts idle. `StartRatePick()` measures this PC and picks a polling rate when the settings file has none saved, or runs a Pick Again asked while the engine was stopped.
19. **Run this copy's own command line**. `StepsForTheFirstStart`, which MainWindow sets before the first start, is taken and run once: the steps of the command line that wait for the engine (`RunStartSteps(CommandLineSwitches.StartPhase.AfterEngine)`), such as a profile or a recording (#366, #600). They run in process, so they work with Automation off. A start that fails leaves them for the next one. A second copy hands its switches to the running copy instead (`ClientRun`).

Raw Input enumeration is not part of this sequence. Keyboards, mice, and consumer-control devices are enumerated by the engine's Step 1 (`InputManager.Step1.UpdateDevices.cs`): synchronously on the first cycle so devices exist before Step 2, then on a `Task.Run` worker whose results the next 2-second cycle consumes.

#### `Stop()`

1. Latches `_stopped` with `Interlocked.Exchange` so a second call returns immediately, then calls `BluetoothLinkHelper.ReEnablePendingDevNodes()`.
2. On the dispatcher: stops the UI timer and unsubscribes its Tick, `RenderabilityChanged` and the UI wakes (`DetachUiWakes`), clears each pad's live readings (`ClearLiveReadings`: every mapping row's `IsInputActive`, level, value and percent text, the Touchpad card's fingers, each mapped device's `IsSending`, and the pipeline liveness flags), unsubscribes `SettingsViewModel.PropertyChanged`, ends a polling rate measurement (`StopRatePick`, which saves nothing), unsubscribes `DashboardViewModel.PropertyChanged` and the two overlay position resets, and closes the touchpad overlay, the Screen Overlays (`CloseScreenOverlays`), the crosshairs and the magnifier (`CloseCrosshairs`), takes the Touch Controller's device off the engine (`TouchController.EngineStopped`, #599), closes the profile switch overlay, forgets what the device overlays knew (`StopDeviceOverlays`, #600), closes the shift-layer flyout (and resets `LayerFlyoutDirector`), the menu overlay and the On-Screen Keyboard window, and clears PadForge's RivaTuner entry (`RtssLines.ClearAll`, #623).
3. Leaves the constructor-only handlers subscribed on purpose: `Devices.PropertyChanged` and the per-pad `SelectedDeviceChanged` / `MappingsRebuilt` / `LayerChanging` / `LayerActivated`. `Start()` never re-adds them, so tearing them down on an engine stop would break device selection and mapping rebuilds until the app restarts.
4. Unsubscribes `ForegroundMonitorService.ProfileSwitchRequired` and drops the instance.
5. Stops the peripheral host (`StopPeripheralOutputs`), then the DSU server and the game mod server, ends every picture and controller of Remote Play (`LetWatch(false)`), and stops the web controller server, Remote Link, and the audio bass detector.
6. Calls `RemoveDeviceHiding(keepCloaks: Settings.KeepHidHideCloaksBetweenLaunches)`, so the persistent-cloaks setting is honored on shutdown while a mid-session `EnableInputHiding` toggle still decloaks immediately.
7. Unsubscribes every source registry and event `Start()` subscribed in its step 5, and the engine events, drops the per-pad device-config and assign-offer handlers and Home's `HomeOfferDismissed`, and on the dispatcher clears every pad's assign offer, Home's offer and the first-run device. Then it calls `_inputManager.Stop()`, takes the engine back from the Automation host (`DetachAutomationFromEngine`, #600), calls `_inputManager.Dispose()` and drops it from the problem recorder's host, nulls every static provider it wired in `Start()`, resets the MCU demand latches and the remote demand stamps, disarms the Switch NFC and Joy-Con IR hints, disposes `CursorControlService`, and clears the gravity and shake state. The Home tick stops with the engine, so a dispatcher callback queued after `_inputManager` is nulled re-runs the head tracking, game telemetry and Twitch chat status (each settles to Stopped), the G-Keys, analog keyboard, Bliss-Box, keyboard screen and Falcon lines, and `UpdateDevicePanelLines` for the selected Devices row. Queued after the null, it cannot be overwritten by a tick that raced the teardown.
8. Marshals back to the dispatcher for the final ViewModel state: the Dreamcast and keyboard screen services drop their shows and requests (`Reset`, or `DropRequests` when none was made), engine state "Stopped" ("Stopped", `Common_Stopped`), "Engine stopped." (`Status_EngineStopped`) on the status line, zeroed `PollingFrequency` and `OnlineDevices`, the answer page's listener started again on its own when it is wanted (`ApplyAnswerRoute`, #600), cleared initializing and create-failed indicators on the Home cards and the sidebar pills, and every device row marked offline and not sending.

The v2 `preserveExtendedNodes` parameter is gone. HIDMaestro creates and destroys virtual devices dynamically, so there's no need for the v2-era "keep the vJoy node alive across a restart" path.

#### `Dispose()`

Runs once (`Interlocked.Exchange` on `_disposed`). Calls `Stop()` in a try/catch (best-effort shutdown), disposes the `HiddenControllerRelease`, then clears `InputManager.PendingDeviceGuidMigrations` under its lock, after `Stop()` has halted the poll thread.

### 30Hz UI Timer Tick

`UiTimer_Tick` is the service layer heartbeat. Called ~30 times/second on the UI thread, it returns at once when the engine is not running, and otherwise runs these steps in sequence:

```
UiTimer_Tick
  |-- Touchpad overlay fingers to its virtual device  [only while the overlay shows]
  |-- Macro toggles of the touchpad overlay and the Screen Overlays
  |-- TickCrosshairs()                [#585: macros, Magnifier (While Held), stay on top]
  |-- TickTouchController()           [#599: Toggle Touch Controller, Show Touch Controller Pad,
  |                                    Touch Controller (While Held)]
  |-- TickBlissBox(), TickKeyboardScreens()  [#469, #519]
  |-- Web Menus phones                [#471, while the web controller is served]
  |-- Pending profile switch          [PendingProfileSwitchId, set by a shortcut activator]
  |-- Pending window toggle           [PendingToggleWindow]
  |-- Pending bulk VC toggle          [PendingToggleVCsDisabled, #91]
  |-- Update Pad ViewModels (gamepad state, vibration, raw HID / MIDI / KBM / VR state)
  |                                   [skipped while the display mirrors are suspended]
  |-- UpdateHomeHeld()                [Home's cards, only while Home shows]
  |-- UpdateGravityEstimates()
  |-- SuspendWhenBackground / HostIsForeground to the engine
  |-- UpdateDashboard()               [full rate when active, 5 Hz inactive, 1 Hz minimized,
  |                                    stopped behind a game with Continue Polling off]
  |-- UpdateDeviceOverlays()          [#600, #623: device overlays, DeviceOverlayDirector
  |                                    decides, a walk on each quarter second of the clock]
  |-- UpdateShiftLayerFlyout()        [SHIFT layer HUD, LayerFlyoutDirector decides]
  |-- UpdateMenuOverlayWindow()       [radial / touch menu HUD, gated by EnableMenuOverlay]
  |-- UpdateOnScreenKeyboard()        [#566]
  |-- UpdatePageLanes()
  |     |-- UpdateDevicesRawState(), UpdateDeviceRowLights(), UpdateSelectedDevicePicture()
  |     |                             [only if Devices page visible]
  |     |-- UpdateMappingLiveValues() [only if a controller page visible]
  |-- Battery UI refresh (5 s) and Guide-LED reapply (30 s)
  |-- UpdateMacroTriggerRecording()   [only if recording active]
  |-- UpdateExpressionVariableRecording()
  |-- UpdateMacroActionAxisRecording()
  |-- SyncViewModelToPadSettings()    [always, 30Hz]
  |-- SyncMacroSnapshots()            [always, 30Hz]
  |-- Audio rumble level meters       [only if detector active]
  |-- UpdateIdleState()               [auto-idle when no active slots]
  |-- ForegroundMonitor.CheckForegroundWindow()  [auto-profile switching]
  |-- TickProblemRecorder()           [#600: Problem Recording macros, the program in front]
  |-- "In front now" readout (1 s)    [the Profiles page, while auto-switching is on]
  |-- UpdateUiTimerRate()             [finally: park the timer at 1 s while the window
  |                                    cannot render and no duty needs the full rate]
```

The Devices and controller page lanes skip while the window is minimized or while `BackgroundUiSuspended()` holds: "Continue polling when window loses focus" (`EnablePollingOnFocusLoss`) is off and another process owns the foreground window. The overlay lanes and the macro lanes at the top run either way, since they work while a game holds the focus. While the window cannot render and no duty needs the full rate, the timer parks at one pass a second (`ParkedIntervalMs` = 1000, `InputService.UiPark.cs`), and a duty that has work posts one pass through `RequestUiPass`. The dashboard's 1 s gate, the port retries, the 5 s battery and 30 s Guide LED lanes and the device overlays' walk fall on those passes.

#### Pad ViewModel updates (per slot)

For each of the 16 slots:

| Slot type | Source array | Update call |
|-----------|-------------|-------------|
| All | `CombinedOutputStates[i]`, `SelectedDeviceVibrationStates[i]` (the Output bars of the Rumble & Haptics section's Motor Activity meter, the selected device's vibration after its settings) | `padVm.UpdateFromEngineState()` |
| All | `VibrationStates[i]` under `max()` with `PersonaHapticLevel(i)` (the meter's Raw bars, the game's command before any device's settings) | Sets `padVm.RawLeftMotorDisplay` and `RawRightMotorDisplay` |
| All | `CombinedTouchpadStates[i]` | `padVm.UpdateFromTouchpadState()` |
| Raw-HID surface (Extended, Nintendo), gated on `SlotRawHidSurface[i]` | `CombinedRawHidStates[i]` | `padVm.UpdateFromRawHidState()` |
| MIDI | `CombinedMidiRawStates[i]` | `padVm.UpdateFromMidiRawState()` |
| KB+M | `CombinedKbmRawStates[i]` | Sets `padVm.KbmOutputSnapshot` |
| VR | `CombinedVrRawStates[i]` | Sets `padVm.VrOutputSnapshot` |

The whole per-pad mirror block is skipped while the display mirrors are suspended (`DisplayMirrorsSuspended`): the window is minimized (`AmbientMotionProbe.IsWindowMinimized`), or `BackgroundUiSuspended()` holds. Each pad's writes run inside a `SuppressSettingsDirty` scope that gives back the value it found, since they are live display state and no setting. The `UpdateFrom*` mirrors do their own shadow-array change detection, so the first tick after either ends refreshes in full.

While a controller page shows, the block also feeds the per-device stick and trigger previews, the selected device's first two touchpad fingers for the Touchpad card, and the Gyro card's live rates, accelerations and calibration label.

Per-device stick/trigger previews read either KBM pre-deadzone values (synthesized into a `Gamepad` struct) or the selected device's `RawMappedState`.

KB+M cursor and scroll outputs are time-based rates, not per-poll displacements (4.1.0): full stick deflection moves the cursor at 1,200 px/s (`KeyboardMouseVirtualController.MouseFullScalePxPerSec`, the DS4Windows stick-as-mouse scale) and turns the wheel at ~33 notches/s, independent of the polling-rate setting. The per-stick KBM speed knob scales from those constants.

#### Visibility gating

Four flags gate per-page work:

| Flag | When true |
|------|-----------|
| **`IsDevicesPageVisible`** | Calls `UpdateDevicesRawState()`, `UpdateDeviceRowLights()` and `UpdateSelectedDevicePicture()` |
| **`IsPadPageVisible`** | Calls `UpdateMappingLiveValues()` and feeds the per-device previews in the pad mirror |
| **`IsHomePageVisible`** | Calls `UpdateHomeHeld()` (default `true`) |
| **`IsProfilesPageVisible`** | Setting it to true refreshes the active profile's topology and the profile cards' pictures |

All four are set by MainWindow navigation from the page's tag.

#### Menu overlay window (4.1.0, #9 B-17)

`UpdateMenuOverlayWindow()` pulls the poll thread's engaged-menu snapshot (`InputManager.ActiveMenuOverlay`) and drives the click-through `MenuOverlayWindow` HUD: lazily created on first engage, hidden when no menu is engaged, when `DashboardViewModel.EnableMenuOverlay` (default `true`) is off, or when the snapshot's `StampMs` is more than 250 ms old. That staleness gate is what takes the HUD down after a deleted, disabled, or emptied menu stops refreshing its snapshot without ever clearing it. The first engaged menu has the HUD. A menu that opens in place of another one (#630) takes it over in the same poll, unless another slot's menu has it, and a menu that closes on one controller while it is open on another of the slot goes over to that one (`HandOver`). Menus keep committing blind when the overlay is disabled. The read side is wired at engine start beside the touchpad and mouse gesture fired providers: `SourceCoercion.MenuItemFiredProvider` maps to `InputManager.IsMenuItemFired`, through which mapping rows, shift activators, and macro descriptor triggers all read fired menu items. Cleared with the other providers at `Stop()`.

### Dashboard Updates

Home (`Views/HomePage.xaml`) replaced the Dashboard in PadForge 6 (#574). Its view model is still `DashboardViewModel`, and the methods below keep their names.

#### `UpdateDashboard()` (private, UI timer)

Pushes engine statistics to `DashboardViewModel`: state key ("Running"/"Idle"/"Stopped"), localized status, `MainViewModel.HasActiveSlots`, and `PollingFrequency`. It refreshes the status lines on the same cadence: head tracking (#355), game telemetry (#531), Twitch chat (#555), G-Keys (#454), analog keyboards (#468), Bliss-Box (#469), keyboard screens (#519), Falcons (#521) and game mods (#529), and retries a DSU or web server whose port was in use. It copies the device list under `UserDevices.SyncRoot` into a reused array (`CopyDeviceRows`) and counts `OnlineDevices` on the copy outside the lock (`CountConnectedDevices`: the rows that are online and count as a device on the Devices page, `DeviceRowViewModel.IsCountedDevice`), the one count the interface prints, on Home's engine card. Then it calls `RefreshSlotSummaryProperties()` and `RefreshNavItemConnectedCounts()` with that copy.

#### `RefreshSlotSummaryProperties(IEnumerable<UserDevice> devices = null)` (public)

Updates each Home card's `SlotSummary`: the mapped device roster (`MappedDevices`), with each device's `IsOnline` and `IsSending` (the light beside its name, from `InputActivity.Look`, never lit on a stopped engine), the first device's line (`ReadFirstDevice`), `MappedDeviceCount`, `ConnectedDeviceCount`, `IsVirtualControllerConnected`, `IsInitializing`, `IsCreateFailed` and `IsEnabled`. A second pass numbers the cards (`SlotNumber`, written to the pad too), sets `OutputType` and `PresetName`, numbers each type (`TypeInstanceLabel`, e.g. the 2 of "PlayStation 2"), and gives the card its picture when the preset, type, finishes or view changed (`SetSlotPicture`).

#### Home's pictures and display mirrors

A card's picture is a still of the controller's 3D model while the controller page shows the 3D view, and the 2D art while it shows the 2D view (`PicturesAreStills`, from `Use2DControllerView`). `PictureOf` returns the still with the `LiveModel` it was drawn from, or the 2D art with its `LiveArt` layers. A still not yet made is asked for (`WantStill`) and made one at a time on a worker at `ApplicationIdle` (`StagePictures.MakeStillOnAWorker`), with a [`SceneDevice`](3d-model-system.md#home-cards-the-still-and-the-live-model) from the first to the last of them. `RefreshPictures` then gives Home, the Devices page's panel and the Profiles page's cards their pictures again. `UpdateSelectedDevicePicture` and `RefreshProfilePictures` follow the same rule.

`UpdateHomeHeld()` runs every UI tick while Home shows and the display mirrors run. For each card it calls `SlotSummary.ReadHeld` with the slot's `PadViewModel`. A card whose picture moves reads the pose (`ControllerPose`: stick tilt, trigger pull, held buttons) and raises `StagePose` only when a step changed. Any other card reads its marks' levels and raises `HeldLevels` only when one changed.

#### `RefreshNavItemConnectedCounts(IEnumerable<UserDevice>)` (private)

Updates each sidebar pill's `NavControllerItem`: `ConnectedDeviceCount`, `MappedDeviceCount`, `IsInitializing`, `IsVirtualControllerConnected` and `IsCreateFailed`.

### Devices Page Raw State

#### `UpdateDevicesRawState()` (private, 30Hz, gated by `IsDevicesPageVisible`)

Updates the raw input state display for the selected device:
1. Finds `UserDevice` for the selected `DeviceRowViewModel`.
2. On device change: rebuilds axis/button/POV collections via `devVm.RebuildRawStateCollections()`.
3. Updates axes in-place (`NormalizedValue = Axis[i] / 65535.0`), buttons, keyboard keys, analog keyboard keys, the gamepad test view, a Falcon's dot, POV hats, mouse motion/scroll, and gyro/accel (if supported).

#### `OnDevicesVmPropertyChanged()` (private)

Handles `SelectedDevice` changes when the engine is not running. Populates the detail panel from cached `UserDevice` capabilities so the layout is visible offline.

### Mapping Live Values

#### `UpdateMappingLiveValues()` (private, 30Hz, gated by `IsPadPageVisible`)

For the controller page shown, each mapping row gets `CurrentValueText`, `CurrentPercentText`, `IsInputActive` and `LiveLevel`. The Motion Gyro and Motion Accel rows read the slot's `MotionSnapshots` entry (degrees per second and g), formatted only when the rounded values change. The Motion Pitch, Yaw and Roll rows (#475) read `CombinedMotionRows`, and the button pressure rows (#476) read `CombinedPressureStates`. Every other row reads the slot's combined output for its type first (`ReadCombinedOutputValue`), and falls back to the selected device's `CustomInputState` through `ReadMappedValue`.

#### `ReadMappedValue(CustomInputState state, string descriptor, string deviceGuid, int slotIndex)` (private, static) -> `int`

Simplified Step 3 parser for display. Strips the I / H / IH prefixes (honoring `SourceCoercion.IsPrefixExemptDescriptor`), decodes the touchpad family first ("Touchpad N Click", "Touchpad N Finger M X|Y|Pressure|Down", plus the #9 B-1 half-region variants), then parses "Axis N", "Button N", "Slider N", "POV N" and reads from the state arrays. A directional hat ("POV N Up") reads 1 while the hat, turned by the device's grip (`SourceCoercion.GripPov`, #392), points that way, and 0 otherwise.

### Settings Sync (ViewModel to PadSetting)

#### `SyncViewModelToPadSettings()` (private, 30Hz)

Primary runtime sync path. For each pad slot:

1. **Always synced** (even with no device selected). `SyncSlotToEngine(i)` writes all but the last:
   - `SlotControllerTypes[i]` from `padVm.OutputType` and `SlotProfileIds[i]` from `padVm.ProfileId`
   - Extended config via `SyncExtendedConfigToSlot()`
   - MIDI, KBM, per-slot device config, and the per-(slot, device) config dictionary via `_midiConfigs[i]`, `_kbmConfigs[i]`, `_deviceSlotConfigs[i]`, `_perDeviceSlotConfigs[i]`
   - `SelectedDeviceGuids[i]`, cleared to `Guid.Empty` when the slot has no selection

2. **Per-device sync** (when a device is selected), dirty-gated:
   - Runs only when `padVm.SettingsSyncDirty` is set, the selected device changed, or the `PadSetting` instance itself was replaced (a device re-add rebuilds it). Idle pads raise no PropertyChanged, so the roughly eighty `ToString` writes never run on a quiet tick.
   - Calls `SaveViewModelToPadSetting(padVm, instanceGuid, syncMappings: false)`
   - Pushes deadzones (independent X/Y), anti-deadzones, linear, center offsets, max range (independent directions), trigger deadzones, force feedback gains, audio rumble settings
   - **Mapping descriptors are NOT synced** at 30 Hz to avoid a race condition. `ClearMappingDescriptors()` creates a window where the polling thread sees empty mappings

3. **Audio bass detector lifecycle**: detects when `AudioRumbleEnabled` or `AudioRumbleTriggersEnabled` toggles on any created slot and calls `SyncAudioBassDetector()`.

#### `SyncSlotToEngine(int i)` (internal)

Gives the engine what it builds and runs one slot's controller with, as the slot's page has it: the type, the preset, the Extended config, and the MIDI, KBM and device configs. `SyncViewModelToPadSettings` calls it for every slot. `DeviceService.SlotStarting` calls it right before a slot is made, gets a device or is switched on, because the engine runs many passes between two UI passes and would build the controller the number had last.

#### `HoldCreates()` (internal) -> `IDisposable`

Sets `InputManager.SlotsChanging`, so Step 5 makes no controller until the result is disposed. The disposal calls `SyncSlotToEngine` for every slot and lets the creates go on, in one hold of the pass. `ApplyProfile` holds them while it applies a profile, and MainWindow while the settings file is read again. Returns null without an engine and inside another hold.

#### `SaveViewModelToPadSetting(PadViewModel, Guid, bool syncMappings = true)` (private)

Writes all tuning parameters from ViewModel to PadSetting. Returns at once while `VmMappingsStale` or `SuppressMappingEditPush` is set. When `syncMappings` is true (explicit save, preset change, device switch), also clears and rewrites all mapping descriptors.

#### `LoadPadSettingToViewModel(PadViewModel, Guid)` (internal, static)

Reverse direction: reads PadSetting and populates the PadViewModel through `LoadPadSettingIntoViewModel` (deadzones, sensitivity curves, max ranges, center offsets, triggers, force feedback with the wheel's rotation range, the Centering card through `LoadCenteringSettings` (#588), the Falcon card, audio rumble, mapping descriptors). With no device, or no PadSetting for it, only the mappings are refreshed.

### Settings Forwarding (OnSettingsPropertyChanged)

```csharp
private void OnSettingsPropertyChanged(object sender, PropertyChangedEventArgs e)
```

Propagates `SettingsViewModel` changes to the engine at runtime. Every change first asks for a UI pass (`RequestUiPass`), so a parked timer carries it at once:

| Property | Action |
|----------|--------|
| `PollingRateHz` | Calls `ApplyEffectivePollingRate()`, so an active profile's polling override still outranks the global knob |
| `PollingRatePicking` | Runs the polling rate's pick for this PC (`RunRatePick`) |
| `HmInactivityDestroyTimeoutSeconds` | Sets `_inputManager.HmInactivityTimeoutSeconds` |
| `EnableInputHiding` | Calls `ApplyDeviceHiding()` or `RemoveDeviceHiding()`. Turning it off puts the input hooks back when a handheld chord still needs them |

### Dashboard Forwarding (OnDashboardPropertyChanged)

```csharp
private void OnDashboardPropertyChanged(object sender, PropertyChangedEventArgs e)
```

Propagates `DashboardViewModel` changes:

| Property | Action |
|----------|--------|
| `OverlayOutput` | Follows the overlays' Output (#623): the profile flyout and the shift-layer flyout follow it (`FollowOutput`), and Window alone clears PadForge's RivaTuner entry (`RtssLines.ClearAll`) |
| `EnableDsuMotionServer` | Starts or stops DSU server |
| `DsuMotionServerPort` | Restarts DSU server if enabled |
| `EnableGameModServer` | Starts or stops the game mod server (#529) |
| `GameModServerPort` | Restarts the game mod server if enabled |
| `GameModDsxStandIn` | Starts or stops the DSX.exe stand-in beside a running game mod server |
| `EnableWebController` | `ApplyWebPages()`: brings the listener in step with the pages wanted now. While it serves the web controller or Remote Play, the other one comes or goes on the running listener (`SetPages`). It starts for the first of the two and stops with the last, and it starts anew when a run for the answer page alone (#600) gives way or a plain address comes or goes |
| `EnableRemotePlay` | `ApplyRemotePlay()`: lets devices ask to watch, or ends every picture and every controller of theirs, then `ApplyWebPages()`. A listener that goes with it stays 500 ms longer (`PlayFarewellMs`), so the pages hear why |
| `RemotePlayNewController` | Gives every device that watches a new turn for a virtual controller (`GiveWatchersControllers`) |
| `RemotePlayMute` | `Mute.Follow()`: mutes the PC's output when somebody watches, or gives it its sound back |
| `WebControllerPort`, `EnableWebControllerPlainHttp`, `WebControllerPlainHttpPort`, `WebControllerPlainHttpLocalOnly` | Restarts the web server if the web controller is on or the answer page wants it. `WebControllerPort` restarts it for Remote Play too |
| `WebControllerAccessCode` | Hands the new code to the running server, which drops every session that joined through the plain address and ends the pictures that came by it (`RemotePlaySessions.StopPlain`), then refreshes the card's plain address and QR code |
| `EnableRemoteLink` | Starts or stops the Remote Link server (#138) |
| `RemoteLinkPort` | Restarts Remote Link if enabled |
| `EnableTouchpadOverlay` | Shows or hides the touchpad overlay window |
| `TouchpadOverlayOpacity` | Sets the live overlay's surface opacity |
| `ScreenOverlays` | Queues a Screen Overlay sync (`ScheduleScreenOverlaySync`, #560) |
| `Crosshairs` | Queues a crosshair sync (`ScheduleCrosshairSync`, #585) |
| `Magnifier` | Queues a magnifier sync (`ScheduleMagnifierSync`, #585) |

### Engine Event Handlers

All fire on the **polling thread** and are marshalled to UI via `Dispatcher.BeginInvoke`.

| Handler | Action |
|---------|--------|
| `OnDevicesUpdated` | Returns when the event came from an engine that is no longer current. Then `_peripheralHost?.DevicesChanged()` (#494, so the link pass runs at once for a device that came or went and the present collections are walked again), `SettingsManager.DropUnusedNetworkRows` (it drops offline rows of web controller pads and of a linked PC's devices that nothing uses, all but the 64 of each source seen last), `SyncDevicesList()`, `RefreshVoiceObjects()`, `RefreshChatObjects()`, `UpdatePadDeviceInfo()`, `GiveWatchersControllers()`, and, unless the engine is stopping, `EvaluateAssignOffers()`, `EvaluateHomeOffer()` and `EvaluateFirstRunDevice()` (after the rosters, so "slot has devices" reads this walk's truth). Then `CompleteOwedBlissBoxMappings()`, a `BuildDeviceRegistrySignature()` diff that calls `MarkDirty()` only when the registry actually changed, `ApplyAutomaticDeviceHiding()`, `ReseedPlayerIdentities(applySonyDispatchers: false)` (#191), `ApplyGuideLeds()` (#209), then a re-attach + `ReApplyUserEffects()` pass over every HM VC plus `ReApplyNonHmUserEffects()`, repeated on a delayed burst at 250 / 750 / 1500 / 3000 / 6000 / 12000 / 15000 ms so SDL's PS5 player-default lightbar writes lose |
| `OnTabletCaptureChanged` | Updates the Devices row's tablet capture state and reports a failed capture. A rolled-back capture turns the tablet's HidHide toggle off and re-applies hiding |
| `OnTouchpadCaptureChanged`, `OnWinUsbTakeoversFound` | The precision touchpad and WinUSB keyboard takeovers (#549). See [Precision Touchpads and Keyboard Takeovers](#precision-touchpads-and-keyboard-takeovers-549) |
| `OnControllerDatabaseRowFirstUsed` | A controller was read through a new controller database row for the first time (#600). Calls `MarkDirty()` from the poll thread, so the row's mark is saved |
| `OnFrequencyUpdated` | No-op (frequency read on next UI tick) |
| `OnErrorOccurred` | `ShowError(message)`: `_mainVm.SetStatus(..., persist: true)`, and records the line as written so `ClearResolvedError` takes back that text |
| `OnErrorResolved` | `ClearResolvedError(message)`: clears the status line when it still shows that error's line as written, and leaves a later message alone |
| `OnHmVcInactivityDestroyed` | Raises `SlotInactivityTimedOut`, unless the event came from an engine that is no longer current, so MainWindow calls `OnSlotInactivityTimedOut`: `InputManager.TryInactivityTeardown` re-checks the slot under the poll thread's lock and tears the VC down and runs the cascade only when the slot is still inactive (#206) |
| `OnHmVcWentNonActive` | Runs the bubble-down cascade + `UpdatePadDeviceInfo()` after a non-delete VC teardown, sidebar disable or all-devices-unassigned (#206), for the current engine only |

### Device List Sync

#### `SyncDevicesList()` (private)

Synchronizes `DevicesViewModel.Devices` with `SettingsManager.UserDevices`:
1. Snapshots under lock.
2. Updates existing rows, adds new ones (skips virtual/shadow devices).
3. Removes stale or virtual rows.
4. Sorts physical devices first and merged `aggregate://` sources last, then by name, then VID:PID.
5. Calls `devVm.RefreshCounts()`.

#### `IsVirtualOrShadowDevice(UserDevice)` (internal, static)

Filters legacy and shadow virtual controllers from the Devices-page list (defense-in-depth: Step 1 already filters HIDMaestro upstream). Returns true for an online device whose name contains "ViGEm" or "Virtual Gamepad" or whose device path contains "vigem" or "virtual" (both case-insensitive), unless one of PadForge's own wrappers reads it (`IsOwnSchemeWrapper`: the web, peer, MIDI and other rows PadForge writes under its own schemes). Offline devices always return false because virtual controllers only exist while the engine is running.

#### `PopulateDeviceRow(DeviceRowViewModel, UserDevice, UserDevice[] snapshot)` (private)

Maps UserDevice properties to the ViewModel row: name, VID/PID, online status, capabilities, device type, slot assignments, HidHide state, instance path.

#### `UpdatePadDeviceInfo()` (public)

Rebuilds each PadViewModel's `MappedDevices` from `UserSettings.FindByPadIndex()`. Handles multi-device slots, auto-selects first device, refreshes the sidebar pills and Home's cards.

### Per-Device Settings Swap

#### `PopulateAvailableInputs(PadViewModel padVm, UserDevice ud)` (private)

Builds the input source dropdown for a pad slot. The list is cross-device and flat, ordered primary-device-first so the picker's group headers come out in slot-display order, and it always leads with the "(Any device)" group carrying the device-agnostic descriptors (the abstract `Gamepad *` family, gyro, the touchpad families) on the empty DeviceGuid. Per-device entries come from `MappingDisplayResolver.BuildInputChoices`, which prefers the live wrapper's sparse `SupportedButtonIndices` / `SupportedAxisIndices` so a device that populates only specific slots does not surface phantom "Button N" or "Axis N" rows, falls back to the positions `UserDevice` recorded when the device was last online (`CapButtonIndices` / `CapAxisIndices`, discussion #344), and reaches the dense `Math.Max(CapButtonCount, RawButtonCount)` / `CapAxeCount` range only for a device never seen online. It emits none of the abstract `Gamepad *` names, which live in the "(Any device)" group alone because each re-spells a read the device's group already lists, so hiding that group through the picker filter hides them all. A recognized gamepad's group keeps the flick-stick and stick-ring sources, gated on the stick axes the device reported. There the rings are named without the Gamepad prefix: `ResolveGamepadText(descriptor, anyDevice: false)` gives "Left Stick Ring", and the row resolver and `ResolveDescriptorText` pass the same context (a row's own device, the `padPrefixAlways` flag), so a bound row and the macro editor name a ring the way its group does. Menu-item sources (#9 B-17), one per cell of each enabled menu on the slot, join the "(Any device)" group on the empty DeviceGuid. Enabled custom touchpad gestures are appended per device. The flat list splits three ways through `PickerListForChoice` (#475): the bundled gyro sources (`Motion Gyro`, `Motion Gyro L`) go to `padVm.SlotMotionGyroInputs`, the bundled accelerometer sources to `padVm.SlotMotionAccelInputs`, and every other choice to `padVm.SlotAvailableInputs` (the Gyro card's Aim Engage picker, trigger-route activators, mirror engage, the mouse gestures' custom input, and a mapping row's gate pickers). Each row's source pickers bind the list `PickerListForRow` names for its target, and its modifier picker binds `SlotAvailableInputs` through `UseSharedParamInputs`. Its Up and Down pickers bind `padVm.SlotKeyInputs` through `UseSharedKeyInputs`: the entries of `SlotAvailableInputs` that `IsUpDownKeyChoice` accepts, which is `SourceKindRuntime.ReadsAsKey` on the descriptor. The key list is filled after the split, inside the same rebuild bracket, with the full list's own `InputChoice` instances, so the entry a row resolves from the full list is the item its picker holds. The macro trigger dropdown filters the whole flat list.

#### `RefreshInputNames()` (public)

Called when a device's switches change, since `ForceRawJoystickMode` gives a pad's inputs other names. It fills the source list of every controller page again and names the inputs again that macros, the variables of their expressions and profile shortcuts show (`NameMacroInputsAgain`), each only where a name is another one. `OnDevicesUpdated` runs that second half too, so the inputs of a device that connects get its names.

#### `OnSelectedDeviceChanged(object sender, PadViewModel.MappedDeviceInfo newDevice)` (private)

When the user selects a different device in a pad slot's dropdown:
1. **Saves** current ViewModel values to the previous device's PadSetting (skipped when re-adding the same device).
2. **Loads** the new device's PadSetting via `LoadPadSettingToViewModel()`.
3. Populates input dropdown via `PopulateAvailableInputs()`.
4. Updates the `_previousSelectedDevice` tracker.

#### `OnMappingsRebuilt(object sender, EventArgs e)` (private)

When mappings are rebuilt (OutputType or HIDMaestro profile change), reloads mapping descriptors from PadSetting without touching deadzone or force feedback settings.

### Copy / Paste Settings

#### `ApplyPadSettingToCurrentDevice(int padIndex, PadSetting source)` (public)

Applies a source PadSetting to the selected device. Used by Paste and "Copy From".

#### `ApplyPadSettingToCurrentDeviceTranslated(...)` (internal)

Applies with cross-layout translation (e.g., Xbox to Extended mapping key conversion). `copiedFrom` is the layout of the slot the settings came from, where that is another slot. On another wire the copied device's raw mappings and its per-mapping deadzone and Bidirectional entries move with the rows (`SettingsManager.MoveRawEntries`), by role or by placement as `LandingOf` rules, and the device-scoped rows are left out.

#### `BuildPerDeviceSettingsSnapshot(int sourcePadIndex, VirtualControllerType layoutType, bool layoutIsExtended)` (public static)

Snapshots every assigned device's full PadSetting on the source slot into a `PerDeviceSettingsEntry[]`. Each entry carries the device's `InstanceGuid`, `ProductGuid`, `ProductName`, and a nested `PadSettingJson` produced by `PadSetting.ToJson()` after clearing the outer-only slot-level payloads (`SlotDeviceConfigsJson`, `SlotExtendedConfigJson`, `SlotMidiConfigJson`, `SlotKbmConfigJson`, `SlotPerDeviceSettingsJson`, `SlotMultiSourceRows`, `DeviceScopedMultiSourceRows`) so the nesting doesn't recurse. Returns null when the source slot has zero UserSettings. The clipboard JSON path serializes the returned array as `__SlotPerDeviceSettings` on the wrapping PadSetting.

#### `ApplyPerDeviceSettingsToSlot(int targetPadIndex, PerDeviceSettingsEntry[] entries, VirtualControllerType sourceLayoutType, bool sourceLayoutIsExtended, VirtualControllerType targetLayoutType, bool targetLayoutIsExtended, SlotLayout? copiedFrom = null)` (internal)

Applies the per-device payload to a target slot. Iterates each entry, matches it to a target-slot device by `InstanceGuid` first (perfect round-trip on the same machine), then `ProductGuid` as a fallback (same controller model, different physical unit). Entries that match nothing are skipped. Paste never auto-creates devices. Each matched entry's nested PadSetting is reapplied via `ApplyPadSettingToCurrentDeviceTranslated` per device, so cross-layout pastes (e.g. Xbox→PS) still get the layout translation that single-device paste enjoys. The outer Copy / Paste flow's wholesale MappingSet replacement runs before this helper. This method only carries per-device tuning (deadzones, sensitivity, FFB, gyro, impulse triggers, adaptive triggers, lighting, TouchpadSettings). `copiedFrom` goes to each device's apply.

#### `FlushAllPadViewModels()` (public)

Flushes all active PadViewModel state to PadSettings. Call before reading PadSettings across slots (e.g., Copy From dialog).

#### `GetCurrentPadSetting(int padIndex)` (public)

Returns the PadSetting for the selected device after syncing ViewModel state.

### Macro Snapshot Sync

#### `SyncMacroSnapshots()` (private, 30Hz)

Creates a snapshot array of `MacroItem` objects per slot and assigns it to `_inputManager.MacroSnapshots[i]`. The engine reads these atomically each cycle. Empty lists set the snapshot to null.

A macro the engine did not read until now starts anew (`ForgetRunsOfNewcomers`). One of a profile just loaded that switches the profile itself also waits until its trigger was up once (`MacroItem.WaitForRelease`), since the button that loaded the profile is mostly still held. **On Release** does not wait: it runs as that button is let go. Neither does a formula that reads no button or axis (`SwitchesProfileAtAPress`).

### Macro Trigger Recording

#### `StartMacroTriggerRecording(MacroItem macro, int padIndex)` (public)

Starts recording button/axis/POV presses for a macro trigger combo. Captures axis baselines for delta detection. The macro runs nothing while its trigger is recorded (`MacroItem.WaitForRecording`), and `_heldBeforeRecording` notes the macros whose trigger is held already.

#### `StopMacroTriggerRecording()` (public)

Finalizes recording. Writes accumulated data to the MacroItem by trigger path:

| Path | Data written |
|------|-------------|
| InputDevice | Raw device buttons (`TriggerRawButtons`) + device GUID |
| Custom Extended | Numbered button words (`TriggerCustomButtonWords`) |
| OutputController | Xbox button bitmask (`TriggerButtons`) |

Also writes axis targets/directions and POV triggers.

The recorded inputs are mostly still held at the end, and no macro counts them as a press. The recorded macro waits until its trigger was up once (`MacroItem.WaitForRelease`), and so does every other macro the recording set off, on this slot and on each slot that has one of its devices. A macro whose trigger was held from before the recording does not wait.

#### `UpdateMacroTriggerRecording()` (private, 30Hz)

Called each UI tick during recording. Reads state per `TriggerSource`:

| Source | Behavior |
|--------|----------|
| InputDevice | Scans raw buttons/POVs from mapped devices. First press locks `_recordingDeviceGuid` |
| Numbered (custom Extended) | Accumulates from `CombinedRawHidStates` |
| OutputController | Accumulates from `CombinedOutputStates` Xbox button bitmask |

Axis detection: 25% threshold, 3-cycle hold confirmation (same as RecorderService).

### DSU Server Lifecycle

#### `StartDsuServerIfEnabled()` (private)

1. Checks `Dashboard.EnableDsuMotionServer` (the Motion Server page's switch in Extras) and engine existence, and returns when a server already runs.
2. Creates `DsuMotionServer`, subscribes to `StatusChanged`.
3. Validates port (1024-65535, default 26760).
4. Starts server. On success it assigns to `_inputManager.DsuServer`. On failure it disposes. A start that found the port bound by another program (`DsuMotionServer.PortInUse`) is tried again every 3 seconds (`PortInUseRetryMs`) by `RetryDsuServerOnPortInUse` on the `UpdateDashboard` tick, while the switch is on and the engine runs.

#### `StopDsuServer()` (private)

1. Clears `_inputManager.DsuServer`.
2. Disposes server instance.

### Game Mod Server Lifecycle (#529)

In `InputService.GameMods.cs`. The server is `GameModServer`, documented with the rest of the feature in [Game Mods Internals](game-mods-internals.md).

#### `StartGameModServerIfEnabled()` (private)

1. Checks `Dashboard.EnableGameModServer` and engine existence, and returns when a server already runs.
2. Creates `GameModServer` and subscribes to `StatusChanged`, which refreshes the status line on the Game Mods page in Extras on the UI thread.
3. Validates the port (1024-65535, default 6969).
4. Starts the server with the stand-in switch (`DsxStandIn`). A failed start disposes the server and leaves its status on the page: the port in use, or the bind that failed. A port in use is tried again every 3 seconds (`PortInUseRetryMs`) from `UpdateGameModLines` on the `UpdateDashboard` tick, while the switch is on and the engine runs.

#### `StopGameModServer()` (private)

Disposes the server, which stops the stand-in, closes the socket, joins the receive thread and ends everything the mods hold, then sets the status to Stopped.

#### `UpdateGameModLines()` (private)

Runs on the `UpdateDashboard` cadence. When `GameModEffects.Version` changed, or once a second while the mods hold anything, it refreshes the status and sets the three controller page lines (`GameModTriggersLine`, `GameModImpulseLine`, `GameModLightsLine`) on every pad. The Devices page's tick sets the selected row's `GameModLine` through `GameModDeviceLine`. A Flydigi Apex pad with a session (#586) plays a mod's trigger effects itself and counts its lights as the controller's own.

### Game Telemetry Status (#531)

In `InputService.GameTelemetry.cs`. `InputService` opens no socket for Game Telemetry: `InputManager` opens the row (`GameTelemetryDevice`) in Step 1, and its runtime is on [Game Telemetry Internals](game-telemetry-internals.md). This partial builds the two status lines.

#### `UpdateGameTelemetryStatus()` (private)

Runs on the `UpdateDashboard` cadence, beside `UpdateHeadTrackingStatus`, and keeps the same cache. The key is the row instance, its `StatusVersion` and `GameTelemetryRuntime.ForwardPort`, so the line is rebuilt only when one of them moves. A reopen restarts `StatusVersion` at 0, which is why the instance is part of the key. While the switch is off, the engine is down or the row has not opened, it sets `GameTelemetryStatus` to Stopped and `IsGameTelemetryReceiving` to false. Otherwise it sets the line from `BuildGameTelemetryStatus`, and `IsGameTelemetryReceiving` (the Extras page's flame, ember while a game's data arrives and gold while the row waits) to whether a game sends.

#### `ResetGameTelemetryStatusCache()` (private)

Drops the cache on a language change, so the next update rebuilds the line in the new language, Stopped included.

#### `BuildGameTelemetryStatus(TelemetryStatus status, GameTelemetryFormat format)` (internal static) -> `string`

The line the Game Telemetry page in Extras and the Devices row share: why nothing arrives, or which game sends and from where. It names the forward port whenever packets go on to one. A game's own name is never translated. A format two games send with nothing in it that tells them apart, Project CARS 2's (Automobilista 2 sends it too) and the ETS2 plugin's (American Truck Simulator loads it too), is named by the Game list's entry for both, which is translated.

#### `UpdateGameTelemetryDevicePanel(DevicesViewModel devVm, UserDevice ud)` (internal static)

Called from `UpdateDevicePanelLines`, the selected row's panel, with `UpdateHeadTrackerDevicePanel` beside it. It rebuilds the row's `GameTelemetryStatus` only when the row instance or its `StatusVersion` moved, and clears the line once a stopped engine has retired the row. Both run there, rather than on the live-input path, so the engine-stop refresh clears them too.

### Twitch Chat and the Controller Picture Page (#555)

In `InputService.TwitchChat.cs`. `InputManager` opens the Twitch Chat row in Step 1 (`InputManager.TwitchChat.cs`), and this partial builds what the UI shows of it. The chat client, the claim queue and the registry are on [Twitch Chat Internals](twitch-chat-internals.md).

#### `UpdateTwitchChatStatus()` (private)

Runs on the `UpdateDashboard` cadence. The Twitch Chat page's line and flame in Extras read "Stopped" while the switch is off, the engine is down or the row has not opened. Otherwise the line is `BuildTwitchChatStatus(channel, state, paused)` and is rebuilt only when the row instance, its `StatusVersion` or the pause moves (the Game Telemetry status's cache key, since a reopen restarts the version at 0). `ResetTwitchChatStatusCache()` drops it on a language change. `UpdateTwitchChatDevicePanel` does the same for the selected Devices row.

#### Chat words

`RefreshChatObjects()` re-derives the row's words and button span after the `ChatCommandRegistry` changes (`OnChatCommandRegistryChanged`), so a word added while the row is open can be mapped without a reopen. A removed word, voice phrase, NFC tag or handheld button raises `ButtonFreed`, and `SettingsService` runs `FreedButtonCleanup` for it, with the engine stopped too (see [Give-back and cleanup helpers](#give-back-and-cleanup-helpers)).

#### Controller picture page

`StartWebServerIfEnabled` hands the server `DisplaySlot = DisplayFrameFor`, `DisplayChatSlot = FirstTwitchChatSlot`, and the two slot-number mappers. `DisplayFrameFor(int slot)` runs on the page's socket task and returns null for a slot that is off. Otherwise it builds a `DisplayPose` from the slot's combined output: `DisplayPose.FromGamepad(CombinedOutputStates[slot])`, or `DisplayPose.FromRaw(CombinedRawHidStates[slot], profileId)` for a Nintendo slot and an Extended slot on a Valve or SInput lettered preset (`NintendoPreviewMap.UsesValveRoles`, #584), the controller page's own rule (`PadViewModel.PreviewRidesRawSurface`). It adds the web layout key for the slot's 2D asset folder (`WebLayoutFor`, the folder lower-cased, `DS3` drawn as `ds4`, empty as `xbox360`) and the finish the controller page shows. `FirstTwitchChatSlot()` is the lowest slot the Twitch Chat row is assigned to, or -1.

### On-Screen Keyboard (#566)

In `InputService.OnScreenKeyboard.cs`. The keyboard's state machine runs on the poll thread (`InputManager.OnScreenKeyboard*.cs`), described on [On-Screen Keyboard Internals](on-screen-keyboard-internals.md). This partial is the UI-timer leg, the menu overlay's shape.

#### `UpdateOnScreenKeyboard()` (private)

Each tick, from `InputManager.OnScreenKeyboardView`:

1. A new `InputManager` (each engine start makes one) gets the timing and the layout again.
2. The view counts as open only when `Open` is set and its `StampMs` is within 500 ms, so a poll thread that stopped refreshing (the engine stopped) hides the window. The menu comes from `FindKeyboardMenu(slot, menuId)`.
3. A layout or function-row change made on the keyboard's own keys is saved to the keyboard menu through `EditKeyboardMenu`, which edits the open menu editor's item when one is up and the menu directly otherwise. A change counts, not a difference, so a menu edited while the keyboard is open keeps the edit.
4. Windows' key repeat timing (`OskWindowsKeyboard.RepeatTiming`) is read every 5 s and handed over through `SetOnScreenKeyboardRepeat`.
5. The layout of the window that has focus (`OskWindowsKeyboard.ForegroundLayout`, which is where the keys land) is read at most every 250 ms while open, wrapped in an `OskWindowsLayout` and handed over whole through `SetOnScreenKeyboardLayout`. Caps Lock state goes in through `SetCaps`.
6. Hold-to-move arrives from `TakeOnScreenKeyboardMove` in percent of the work area, the unit of the menu's Screen Position. The fraction below a whole percent is carried to the next tick (`_oskMoveCarryX/Y`), and the result is clamped to 0..100 and saved through `SetKeyboardPlace`.
7. `OnScreenKeyboardWindow` is created on first use with three callbacks: commands go to `PostOnScreenKeyboardCommand`, a dragged place goes to `SetKeyboardPlace`, and a grip scale goes to the menu clamped to `MinScalePercent`..`MaxScalePercent`. `UpdateFromView` draws the poll thread's snapshot, with `DescribeKeyboardInput` naming each control's input.

### Precision Touchpads and Keyboard Takeovers (#549)

In `InputService.Touchpads.cs`, the pen tablet partial's hiding (`InputService.Tablets.cs`, #484) applied to a precision touchpad whose **Use Only in PadForge** switch is on (`UserDevice.TouchpadOnlyInPadForge`).

- **Hide and capture.** `AddTouchpadHides` adds the touchpad's HID collection, and only that collection, to the HidHide list while the engine runs, and `TouchpadCapture` opens it. `IsTouchpadCollectionRow` picks the row the switch sits on (a `HID\` path, not the merged `aggregate://` row), and `IsTouchpadMouseRow` marks a touchpad's mouse collection so its own hiding flag is never applied.
- **Give-back.** When the engine stops, PadForge closes or the switch is turned off, the hide comes off and the collection is restarted (`TakeHideOff`, `ReleaseTouchpads`). A touchpad is often a laptop's only pointer, so it is never left hidden with nothing reading it. A crash or a Windows restart releases it at once through `ReleaseTouchpadsNow` within `TouchpadReleaseBudgetMs` (1500 ms). A kill cannot run code, so the one-shot task registered before the hide is written (`CoverTouchpadHide`, retried no sooner than `TouchpadCoverRetryMs`, 60 s, after a refusal) releases it. A power cut ends that wait too, and the same task releases it at the next boot. See [Give-back and cleanup helpers](#give-back-and-cleanup-helpers).
- **Keep prompt.** A switch still waiting on its Keep prompt when the last session ended is taken back by `GiveBackTouchpadsNobodyKept` at the next start (`EndKeepsLeftPending`), with the `Status_TouchpadKeepExpired_Format` status line. `RetryOwedGiveBacks` retries a give-back that failed.
- **Capture changes.** `OnTouchpadCaptureChanged` and `HandleTouchpadCaptureChanged` handle a capture that failed or rolled back, with `TouchpadNodePresent` and `TouchpadGoneSettleMs` (500 ms) deciding whether the node left.
- **Keyboard and mouse takeovers.** `InputManager.WinUsbTakeoversFound` raises `OnWinUsbTakeoversFound`, which marshals to `AdoptTakeovers`. A device left on PadForge's WinUSB package with no record gets a `KeyboardTakeoverEntry` in `SettingsViewModel.KeyboardTakeovers`, an offline `UserDevice` row (`AddOfflineRowOf`) so the Devices page has its Restore with the engine off, an immediate save, and the status `Status_DriverAdopted_Format`. The binding itself is `VendorUsbDriverInstaller`'s, read by `WinUsbKeyboardBinding`.

### Keyboard Screens and Screen Overlays (#519, #560)

In `InputService.KeyboardScreens.cs`. `KeyboardScreens` makes the `KeyboardScreenService` on first use, handing it `OverlayNumbers`, `OverlaySize` and `ChoicesChanged` callbacks into `DashboardViewModel`'s overlay list (the last names what an overlay shows on its card, #574). `TickKeyboardScreens()` runs every UI tick while the engine runs, ungated by focus, and the service holds itself to four passes a second. With the **Keyboard Screens** switch off and no Screen Overlay up, a service that ran lets go of what it held (`LetGoOfScreens`, which closes every screen's session). With the switch off and an overlay up, the sessions close and the overlay keeps running.

`SyncScreenOverlays()` brings the `ScreenOverlay` windows into line with `DashboardViewModel.ScreenOverlays`: it closes windows whose item is gone, hides a disabled one (`DetachOverlay`), creates a window per enabled item, places it (`PlaceScreenOverlay`), attaches it to the service (`AttachOverlay` with a content sink and a bounds function), shows it, and moves an off-screen window back onto a monitor (`OverlayPlacement.EnsureOnScreen`). It changes only what differs, so a second call does nothing, and a window mid-gesture keeps its place. `ScheduleScreenOverlaySync()` queues it once on the dispatcher. `ToggleScreenOverlays(int mask)` serves the Toggle Screen Overlay macro: bit 0 is every overlay (any on, they all go off, else all come on), bit N is overlay N, and the windows follow at once so a macro that goes on to show a picture finds its window up. `OnScreenOverlayPositionChanged` writes a dragged window's place, size and monitor back to its item. `KeyboardScreensSwitched(false)` closes the sessions and restores a G19 screen interface bound to WinUSB on a worker. `UpdateKeyboardScreensStatus` and `UpdateKeyboardScreenDeviceRow` build the Settings switch's lines and the selected row's line and button. The Settings lines warn (`KeyboardScreensStatusIsWarning`) only when no screen was found. Detail on [Keyboard Screens Internals](keyboard-screens-internals.md).

### Crosshairs and Magnifier (#585)

In `InputService.Crosshairs.cs`. The Crosshair and Magnifier pages in Extras edit `DashboardViewModel.Crosshairs` and `DashboardViewModel.Magnifier`. The saved shapes are `CrosshairData` and `MagnifierData` (`CrosshairData.cs`), and the poll thread's side is `InputManager.Crosshairs.cs`. Every call runs on the UI thread, which owns the windows. Detail on [Crosshair and Magnifier Internals](crosshair-magnifier-internals.md).

- `ScheduleCrosshairSync()` and `ScheduleMagnifierSync()` queue one sync each on the dispatcher. `OnDashboardPropertyChanged` calls them when the `Crosshairs` or `Magnifier` property changes.
- `SyncCrosshairs()` brings the windows into line with the page's list. It closes the window of a crosshair that is gone, hides a crosshair that is off, makes a `CrosshairOverlay` (`Views/PixelOverlay.cs`) for one that is on, and shows its look. Each item gets `IsRunning` and a `Problem`: none, `NoPicture` for a picture crosshair whose file does not load, or `OffDisplay`. A display change that hides or shows a window queues the sync again. With the magnifier up, the lens leaves the new set of windows out of what it magnifies, and a magnifier that follows a crosshair moves with it. Running it twice changes nothing.
- `SyncMagnifier()` shows the magnifier (`MagnifierService.Show`) while its switch is on or a **Magnifier (While Held)** macro is held, raises the crosshair windows above the lens and the spotlight, and hides it otherwise. It writes the item's `IsRunning` and `Failure`.
- `TickCrosshairs()` runs every UI tick while the engine runs, ungated by focus, since a game holds it. It takes the **Toggle Crosshair** requests (`InputManager.ToggleCrosshairMask`), the **Toggle Magnifier** request (`ToggleMagnifierRequested`, which flips the switch) and the held state (`InputManager.MagnifierHeld`, a heartbeat that lapses after the macro's last beat). Once a second it puts the magnifier and then the crosshairs back above a game that went on top (`MagnifierService.Tend`, `KeepOnTop`).
- `ToggleCrosshairs(int mask)` follows the Screen Overlays' rule: bit 0 is every crosshair (any on, and they all go off, else they all come on), bit N is crosshair N.
- `OpenCrosshairs()` runs at engine start and queues both syncs. `CloseCrosshairs()` runs at engine stop: the windows close rather than hide, which prevents a shutdown hang, the magnifier closes and a full-screen zoom goes back to 1, and every item reads not running.

### Wheel Centering (#588)

`InputService.Centering.cs` holds two static helpers for the Centering card. `LoadCenteringSettings(padVm, ps, deviceGuid)` loads a device's Centering settings into the pad's view model with the facts of its wheel (`WheelCenteringFacts.Of`), and sets `CenteringMeasured` when the device's stored `WheelCalibration` parses as valid, the mark that the Release Test has measured it. `LoadPadSettingIntoViewModel` and `SettingsService` call it. `FindCenteringDevice(deviceGuid)` returns the `UserDevice` for the card's live view and the Release Test, or null for the empty GUID.

The runtime is not in `InputService`. Each wheel's `WheelCenteringRuntime` (`PadForge.Engine/Common/Steering/WheelCenteringRuntime.cs`) is on its `UserDevice.Centering`. Step 2's force feedback pass steps it on the polling thread with the device's `CenteringSettings`, its calibration, its steering axis and, in Vehicle mode, the speed and grip from Game Telemetry. The Centering card (`PadPage.xaml.cs`) and the Release Test window (`ReleaseTestDialog.xaml.cs`) read it, and start and cancel a test, from the UI thread, and every member takes the runtime's one lock. Detail on [Wheel Centering Internals](wheel-centering-internals.md).

### Device Overlays and RivaTuner (#600, #623)

`InputService.DeviceOverlays.cs` runs the overlays that name a device. `UpdateDeviceOverlays(drops, returns, unmappedKinds)` runs on every UI tick with the Device Disconnected Overlay, the Device Connected Overlay and, while the Unmapped Device Overlay is on, its kinds (`UnmappedDeviceOverlayKinds`). With every switch off the director forgets what it knew, so an overlay turned on later starts from what is true then. Otherwise it walks the rows on each quarter second of the clock (`WhenToWalk`, `DeviceOverlayDirector.WalkMs` = 250). With the UI timer parked and the director quiet, the parked timer's once-a-second pass walks, and a pass a change asked for puts the timer back at its full rate and waits for the next quarter second.

A walk reads the rows (`ReadDevices`): every device assigned to a virtual controller that exists and is on, with those controllers as bits, and, with the Unmapped Device Overlay's kinds, every device of those kinds that no such controller uses, raises overlays and is not hidden from the Devices list (#611). A row raises overlays when it stands for a device a person plugs in (`RaisesDeviceOverlays`): no merged row, no consumer-control collection and no row PadForge or an extra feeds, while a MIDI device, a Falcon, an analog keyboard and a device a program adds (`program://`) do. Each reading carries PadForge's own drop stamps (`OwnDrops`) and whether its row joined the list since the walk before (`SeenRows.Joined`). `DeviceOverlayDirector` decides from the readings and answers one line at a time, which shows on the profile switch overlay's window (`DeviceOverlayText`), on the monitor of the window in front, with clicks passing through and a drop shown for twice the Duration: a line for one device names it as the Devices list does, a drop that left a controller with no device names the controller, and a connect names the controllers the device drives, or says no controller uses it, with the battery level when PadForge knows it. The shift-layer flyout stands in the same place and gives way while a device overlay is up (`DeviceOverlayIsUp`). An engine start marks the rows as unsettled and listens for Windows' sleep (`StartDeviceOverlays`), and an engine stop forgets everything (`StopDeviceOverlays`).

The profile switch overlay and the shift-layer flyout hand their lines to `RtssLines` as well when the Output (`OverlayOutput`: `Window`, `RivaTuner` or `Both`) is not `Window`. `RtssLines` keeps the flyout's line and the layer's and writes both, the layer's under the flyout's, into PadForge's one entry through `RtssOverlay`. Every write opens RivaTuner's shared memory, checks the header and lets the mapping go. While a shift layer set to stay shows through RivaTuner, its entry is read once a second and written again when it no longer holds the line. A letter outside the system code page becomes a question mark. See [Connection Overlays](../features/connection-overlays.md).

### Touch Controller (#599)

`TouchControllerService` (`Services/TouchController/`) holds the Touch Controller's state on the UI thread for the whole life of PadForge, and `InputService.TouchController` exposes it to the page and the hosts. A setting, the profile, the pad store, the engine, a display change, the grip or a macro each ask for one refresh posted to the UI thread (`RequestRefresh`), and the refresh reads everything as it stands then. A refresh that changes the pad, the display or what shows lets every control go first. The page's status card reads why nothing shows (`TouchControllerAbsence`: Off, No Pad Chosen, Pad Missing, Engine Stopped, Exclusive Full Screen).

`EngineStarted` takes the new engine, and the device (`TouchControllerDevice`) joins its device list when a pad shows (`InputManager.RegisterTouchControllerDevice`). `EngineStopped` lets every control go, ends an Arrange as a Cancel, takes the device off the list, ends Touch Controller (While Held)'s hold and takes the windows down. `TickTouchController` (`InputService.TouchController.cs`) carries the macros on each UI tick while the engine runs, ungated by focus: Toggle Touch Controller flips the profile's switch, Show Touch Controller Pad shows the pad it names, the next or the previous, and Touch Controller (While Held) shows the pad while the macro is held.

The two hosts are set by MainWindow. `TouchControllerOverlay` makes each cluster of the pad's controls one plain Win32 window, with the grip and its menu as two more, all with `WS_EX_LAYERED`, `WS_EX_TOPMOST`, `WS_EX_NOACTIVATE` and `WS_EX_TOOLWINDOW`, shown without activation, so the game keeps the focus. Each window is drawn through `UpdateLayeredWindowIndirect` with alpha of at least 1 inside the hit shapes and 0 elsewhere, so a touch on a clear pixel goes to the window below. Every window lives on one thread of its own with its own message loop. That thread reads `WM_POINTERDOWN`, `WM_POINTERUPDATE`, `WM_POINTERUP` and `WM_POINTERCAPTURECHANGED` and writes the device's state itself through `TouchPlay`, so the engine sees a touch on its next pass with no UI timer between. The touch windows report nothing to the read gate and do not keep the UI timer from parking. While a pad is up the thread keeps one timer at the soonest deadline, among them a once-a-second check that keeps the windows on top and hears a game in exclusive full screen (`ReportExclusiveFullScreen`). `TouchControllerArrangeHost` opens Arrange (`TouchControllerArrangeWindow`, run by `TouchControllerArrangeSession`) on the display the pad plays on. Done saves the pad through the store, Cancel leaves it as it was, and a Done the store refuses, a pad with no control, keeps the surface open and says why. `TouchControllerPressFeedback` plays Press Sound and Press Rumble, both off by default. See [Touch Controller](../features/touch-controller.md).

### Web Controller Server Lifecycle

#### `StartWebServerIfEnabled()` (private)

1. Reads the pages wanted now (`WebPagesWanted`): `ServedPages.Controls` for the web controller and `ServedPages.Play` for Remote Play, each while its switch in Extras is on and an engine exists. With neither it goes on for the answer page alone (`AnswerRouteWanted`, #600) or returns. It also returns when a server already runs, unless that one runs for the answer page alone.
2. Creates `WebControllerServer`, subscribes to `StatusChanged`, `DeviceConnected`, `DeviceDisconnected`, and `ProfileSwitchRequested` (#471).
3. Device connect/disconnect calls `_inputManager.RegisterExternalDevice()` / `UnregisterExternalDevice()`.
4. Validates port (1024-65535, default 8080). Hands the server the access code with `SetPlainAccessCode` before the start, and builds `PlainHttpOptions(port, localOnly)` when **Also Serve Plain HTTP** is on and the web controller is among the pages. With Remote Play among them, `OpenPlayPort` writes the firewall rule for its picture.
5. Calls `Start(port, plain, pages)` on a `Task.Run`, not on the UI thread. `WebControllerTls.EnsureHttpsBinding` spawns `netsh` up to four times (show, delete, add, show), each capped at five seconds, and this method is reached straight from the switch's `PropertyChanged` handler. The firewall rule's own two spawns already run on the thread pool. It then hops back to the dispatcher, and if the start failed or the user has since toggled off or changed the port, it disposes the launching instance and clears `IsWebControllerRunning`.

A start refused because another program holds the port is retried by `RetryWebServerOnPortInUse` on the `UpdateDashboard` tick, every 3 seconds (`PortInUseRetryMs`) while one of the switches is on and the engine runs. It first probes the port with `WebControllerServer.ProbePort`, a listener on `http://+:<port>/` started and closed at once, which is the prefix the start registers last, after any HTTPS fallback. The probe spawns nothing, and only a free port gets the full start with its `netsh` calls. On a running server whose plain address was refused for a port in use, the same tick calls `RetryPlainAddress`, which adds the prefix again on the running listener. A refused `AddPrefix` leaves the main address serving, so the add is its own probe. One log line marks each outage, and a language change keeps the reason on the page.

`OnWebServerStatusChanged` publishes `WebControllerStatus`, `WebControllerClientCount`, and `IsWebControllerRunning` (from the lifecycle, never from the switch), then calls `RefreshWebControllerAddresses`. A server without the web controller's pages changes none of these, and Remote Play's page gets its addresses or the reason for none through `ShowPlayAddress` either way. The server raises its status for a changed address of the PC too (`FollowAddresses`), so the pages follow it to another network. `RefreshWebControllerAddresses` publishes `WebControllerUrl`, `WebControllerHttpsWarning`, `WebControllerPlainStatus`, `WebControllerPlainUrl` and the controller picture page's address (`TwitchChatDisplayUrl`), and rebuilds each QR (`WebControllerQr`, `WebControllerPlainQr`, with `HasWebControllerQr` and `HasWebControllerPlainQr`) through `WebControllerServer.RenderQr` only when its URL changed, since building a QR matrix is not free. The plain address gets no QR in This PC Only mode, where its URL names localhost. The same refresh runs after a language change, because the HTTPS note and the plain status are built from strings.

`WebControllerServer` itself caps at 16 clients, Remote Play's controllers among them, serves its browser assets from embedded resources under the `PadForge.WebAssets.` prefix, and asks `WebControllerTls.AcquireBinding(port)` for a lease on the port's HTTPS binding. The first lease on a port runs `WebControllerTls.EnsureHttpsBinding(port)`, which never deletes an sslcert binding it does not own (identified by PadForge's own `appid` GUID) and returns null on any failure, in which case the server falls back to plain HTTP. HTTPS matters because `DeviceMotionEvent` exists only in a secure context, so gyro from a phone requires it. On a fallback, `HttpsUnavailable` names the reason, read from `WebControllerTls.LastFailure` or set when http.sys refused the HTTPS prefix, and formats it at read time so it follows the language.

The plain HTTP address is a second prefix, `http://+:<plain port>/`, added with `IWebControllerListener.AddPrefix` to the listener that already serves the main one, so one accept loop serves both. A started `HttpListener` registers a new prefix with http.sys before recording it, so a refused plain prefix leaves the main address serving, and `PlainStatus` names three refusals: the port in use, access denied, and the same port as the main address. A missing access code, like any other failure, shows "Failed to start". The access code is written only by `SetPlainAccessCode`, never by `Start`, so a code changed while the server starts is the one it enforces.

The accept loop rules on every request before dispatching it, reading only the request line and headers. A request whose local port is the plain port goes through `WebControllerAccess.Evaluate`, judged against the plain options the loop was started with rather than the live field `Stop` clears: in This PC Only mode a non-loopback peer is refused first, then the `PadForgeWebCode` cookie admits, then a `?code=` query admits and gets a `Set-Cookie` (`HttpOnly; SameSite=Strict`, no expiry) on anything but a WebSocket handshake. The pages use absolute paths, so the cookie is what carries the code to their scripts, images, API calls and socket. A refusal is answered with 403 on the thread pool, with a one-line page for a page load. Sessions opened through the plain address are marked `ViaPlain`, and a new code cancels exactly those sessions, whose receive loops then run their normal teardown. Remote Play's pictures that came in by the plain address end with them. The code change and that sweep happen under the registration lock a session registers under, and registration refuses a plain session admitted under a code replaced before it registered, so no session slips between the sweep and its own install.

The main address asks for no code, so a page of another site could use it through the user's browser. A request on it whose `Origin` names another host than `Host`, or than `X-Forwarded-Host` behind a proxy, gets 403 (`IsOfAnotherSite`). Browsers name the page in `Origin` with each socket and with whatever can change something. A program that is no browser names none, and is served.

The plain port's firewall rule, "PadForge Web Controller (HTTP)", names the port rather than the executable, because http.sys receives the traffic in the kernel and a program rule would never match. `ApplyPlainFirewallRule` opens it for a served LAN address and removes it for This PC Only, on a failed or absent plain address, and at `Stop`. Requests run one at a time off the caller's thread, and one superseded before its turn is skipped, so the newest lands last. A removal runs once per process when nothing was opened, which also clears a rule left by a process that ended while serving.

`/api/info` returns `{"secureUrl": ...}`: the main HTTPS address, or null while the main address is plain HTTP or the peer is this PC. A gamepad layout opened over plain HTTP reads it to turn its **Motion needs HTTPS** note into a link to the same page on the secure address.

#### Controller picture page and viewer names (#555)

A socket whose query carries `view` is the controller picture page, a read-only view of one slot for an OBS browser source. `HandleDisplayAsync` makes no device and takes no client slot, and at most `MaxDisplays` (4) pages may watch at once, a fifth getting 503. About 30 times a second (a 33 ms delay) it sends three kinds of message: `slot` (the shown slot number, layout key and finish) when the slot, its drawing or its finish changes, the pose (`DisplayPose.ToMessage`) only when it differs from the last one sent, and `chat` (`ChatMessage` of the live `TwitchChatRuntime` row's snapshot) when the row, its `ShowVersion` changes or a second has passed, so a claim's clock counts down. The watched slot comes from `DisplaySlotFor(view)`: the 1-based number the query names as PadForge shows slots (`DisplayNamedSlot`), else the first slot the Twitch Chat row is assigned to (`DisplayChatSlot`), else the slot shown first. It is asked once a second, because the chat row's slot takes the settings lock. A page that joined through the plain address is closed when the code changes, as the plain controllers are. `DisplayUrl` is the page on the plain address with the code (`display.html?<code query>`), or null when the plain address is not served: OBS's browser engine cancels a page whose certificate it does not trust, so the self-signed main address will not do. The page's assets are `display.html` and `js/display_client.js` under `PadForge.App/WebAssets/`.

A phone controller's query may carry `name`. `CleanViewerName` drops control, format, line and paragraph separator and surrogate characters (a right-to-left override could make one name pose as another) and anything the settings file cannot hold (`XmlSafeText.Clean`), trims, and keeps at most `MaxViewerNameLength` (24) characters. The device row is then named `Browser Gamepad: <name>`, `<custom name>: <name>` or `<layout stem> Web Controller: <name>`. The identity stays the client id, so mappings survive a new name.

#### Web Menus (#471)

A socket opened with `type=menus` registers a menu surface, a `WebControllerDevice` with layout key `"menus"` named `Web Menus N`. Another page whose layout query names `menus` gets the default layout instead. The server wires the device's `MenusFeedChanged` to a text send through the session's send gate and its `ProfileRequested` to `ProfileSwitchRequested`, unwires both at teardown, and calls `ResendMenusFeed` once the session is connected, which makes the next build send the snapshot whole. `ProcessMessage` takes two messages from the page, both only while the session accepts input. `{"type":"cell","slot","menu","cell","down"}` calls `SetMenuCell`, and `{"type":"profile","id"}` calls `RequestProfile`. A menu surface ignores `input`, `motion` and `touchpad` messages.

A Web Menus session answers the #402 ping as a forwarded pad does (`UsesInputDeadline`): the page echoes `{"type":"hb","n"}` while it is visible and its socket keeps up, an expiry after three seconds without a timely echo neutralizes the device and lets go of every tile, and the fresh echo that ends a lapse brings `{"type":"resync"}`, on which the page resends the tiles still under a finger. `SendTextAsync` awaits without capturing the context, so a snapshot send begun on the UI thread never waits behind the dispatcher while it holds the send gate, which would delay the ping past its round-trip limit.

`WebMenusService.Tick` runs on the UI timer while the server serves the web controller, at most every 100 ms, ungated by the app's focus since the phone is the point while a game holds it. Under the UserDevices lock it collects every online menu surface. It builds every snapshot with `BuildFeed`, publishes the icon tokens they name, and only then hands each to `SetMenusFeed`, which sends only a changed one, so a snapshot on the wire always finds its pictures served. A snapshot carries the PC's active profile and the profile list (Default is the list's `__default__` entry), the slots the phone is assigned to, each by the number PadForge shows for it (`InputService.ShownSlotNumber`) and in that order, and one page per menu that passes the engine's own gates (`InputManager.IsWebMenuShown`, which asks `IsWebMenuFireable` and `IsMenuLayerOpen`), so the page never offers a tile the engine refuses. A page carries the slot's index, which a press names back (`slot`), the number PadForge shows for it (`number`), the menu id and name, the cell count clamped to 64, whether labels show, and one entry per bound cell, the last item on an index winning as the overlay binds them: the index, the label or, for a cell with neither a label nor an icon, what it does (`MenuCellNames.Of`, as on the overlay), an emoji glyph or a picture URL, `on` when the cell's macro is a Toggle (its latch, whatever set it), and `open` when the cell opens a menu that the phone shows as a page too (#630), the number of the menu whose page it turns to.

Pictures go by token. `/api/menuicon?t=<token>` serves an icon only when the current snapshot named that token, the first eight bytes of the reference's SHA-256 in hex. `MenuIconResolver.TryReadIconBytes` reads the bytes (a package entry, a loose file up to 16 MB, or Steam art) outside a lock, and only PNG, JPEG, GIF, or BMP by their leading bytes is served, with `Cache-Control: no-cache`. A picture is cached per reference under a lock, unless a registry change landed during its read, the cache clears on every registry change, and each build drops pictures no current snapshot names. Anything else is a 404. A phone can load the icons its page shows and nothing else from the PC, and the page never sees a path.

`InputService.RequestProfileFromWebMenus` checks the id against the profile list, then sets `PendingProfileSwitchIsManual` and `PendingProfileSwitchId` (null for `__default__`), the path a controller shortcut takes, so the switch records a manual override and, when **Profile Switch Overlay** is on, raises the switch flyout. Requests go through `_pendingWebMenusProfile`: the newest one wins, and a burst takes one dispatcher call. `IsShareableDevice` keeps menu surfaces off Remote Link, since a tap fires the menus of the PC the phone is connected to.

#### `StopWebServer()` (private)

Unsubscribes from `StatusChanged`, disposes server, clears status and client count, and clears both addresses, their QR codes, the plain status and the HTTPS note, so the Web Controller page and Remote Play's show no QR code or address for a server that has stopped.

### Remote Play

In `InputService.RemotePlay.cs`. Remote Play runs while its switch is on and an engine exists, since its controllers are the engine's devices. `LetWatch(on)` hands that to `RemotePlaySessions.Shared` and follows its `Changed`. Off ends every picture and every controller of a device. At a crash `EndWatchersNow` does the same and sends the ups of what the devices held. It has a thread of its own for that, and the crash waits for it half a second at most (`PlayCrashMs`).

`Mute` is **Mute This PC While Streaming** (`PcMute`). `Follow` runs after each change of the sessions, when the setting changes and once at the app's start, where it turns on what a crash left muted. It runs off the UI thread. `End` gives the output its sound back when PadForge closes, when Windows ends the session (`EndMuteForSessionEnd`) and at a crash (`PanicQuiesceOutputs`).

`OpenPlayPort` writes the firewall rule `PadForge Remote Play` for UDP at the web port, one `netsh` run after the other and off the UI thread. `HearLinkedPcs` lets linked PCs ask, once for each Remote Link server. `Link` is that server for the windows that show another PC, and `HooksForCapture` gives such a window the input hooks. `RemotePlayHost.PortHeld` tells the page's status line that another program has the UDP port, and `ShowWhyNoPlayPage` that one has the TCP port.

`GiveWatchersControllers` runs on the UI thread after each change of the sessions, in `OnDevicesUpdated`, at the end of a profile switch and when **Automatic Virtual Controller** is turned on. It gives a new Xbox slot to each controller of a watching device that no slot uses, one turn a session. A linked PC's controller that connected to it by itself over Bluetooth LE could be a neighbor's, so it gets none until the user has assigned it in one profile. When somebody starts to watch, `ShowWatchedOverlay` says so on the [profile switch overlay](#profile-switch-overlay), and `EndRemovedPc` ends what a linked PC watches when the user removes it. Who may watch, the picture, the sound and the network are on [Remote Play Internals](remote-play-internals.md).

### Audio Bass Detector Lifecycle

#### `SyncAudioBassDetector()` (internal)

Called on engine start, slot changes, and during 30 Hz sync when `AudioRumbleEnabled` toggles. Starts the detector if any slot enables audio rumble. Stops it if none do.

#### `StartAudioBassDetector()` (private)

Creates `AudioBassDetector`, starts it and assigns it to `_inputManager.AudioBassDetector`. The detector listens until it is stopped. While Windows has no output, or its audio service is still starting, it is silent. When the capture does not open, or Windows ends it later, the detector opens it again after a pause: half a second, doubled with each loss up to half a minute (`EndpointCapture.RetryPauseMs`). A new default output opens it without that pause.

#### `StopAudioBassDetector()` (private)

Clears `_inputManager.AudioBassDetector`, disposes detector, zeros all pad level meters.

#### Audio rumble level meter update (in UiTimer_Tick)

When `_audioBassDetector != null`, reads `BassEnergy` and pushes to `padVm.AudioRumbleLevelMeter` for each created slot with `AudioRumbleEnabled`.

### Peripheral Outputs Lifecycle (#494)

A mouse, keyboard, lit unit or vendor row assigned to a virtual controller is an output device of that controller. When it is the device picked on the controller page, the Lights section shows its lighting card when PadForge can light it, and the Rumble section its force feedback card when it can rumble. `PeripheralOutputHost` (`PeripheralOutputHost.cs` line 23) runs that subsystem for as long as the engine runs. It replaced `ChromaLightbarService`, `LightsyncLightbarService` and the Sensa switch's service lifecycle, and no peripheral output has a switch of its own anymore. Detail on [Peripheral Outputs Internals](peripheral-outputs-internals.md).

#### `StartPeripheralOutputs()` (private)

`InputService.cs` line 12606, step 12 of `Start()`. Returns when there is no engine or a host already runs. It builds the host, hands it `SlotHasController` (`InputManager.HasVirtualControllerAt`, `InputManager.Step5.VirtualDevices.cs` line 3855) so a slot keeps its lighting claims while a reorder rebuilds its effects dispatcher, subscribes `CapabilitiesChanged`, subscribes `FlydigiApexService.Changed` (`OnFlydigiSessionsChanged`, #586, which asks for a rescan and runs a full effects pass on every slot, since a session opens seconds after its pad arrives) and `FlydigiApexService.ModelRecorded`, and starts it.

`PeripheralOutputHost.Start` (`PeripheralOutputHost.cs` line 276) starts the HID++, GameSense, Razer Chroma and LED SDK workers, the four direct backends (LampArray, SteelSeries, Razer and TouchSense) and the `PeripheralLink` thread. That thread reads which vendor software is present every 5 s (`PresenceMs`), walks the present HID collections for the direct backends every 30 s (`RescanMs`) and sooner when a device comes or goes, and runs a link pass every 500 ms (`LinkMs`): it ties each online vendor row, each online unit row, and each online mouse or keyboard on this PC, to its output paths, drops the lighting claims of devices no longer assigned to their slot, and keeps each row's recorded outputs current. The GameSense, Chroma and LED SDK workers reach the vendor's software only while something assigned uses it, and GameSense also while Identify buzzes a Rival. The HID++ worker scans the Logitech HID++ collections on its own, and plays or lights only a unit a linked row asks for. A direct backend finds its devices from the walk with nothing written to any of them, and opens only a unit a linked row asks for. `SensaLifecycle` (`PeripheralOutputHost.cs` line 957) runs the `SensaHapticsService` worker only while the Razer Sensa row is assigned to a virtual controller or Identify buzzes it, and starts a worker that ended on its own again after 30 s (`SensaRestartMs`).

#### `StopPeripheralOutputs()` (private)

`InputService.cs` line 12624, step 5 of `Stop()`. Unsubscribes the two Flydigi events and `CapabilitiesChanged`, and disposes the host. `PeripheralOutputHost.Stop` (`PeripheralOutputHost.cs` line 390) joins the link thread, stops the Sensa worker, the direct backends, and the LED SDK, Chroma, GameSense and HID++ workers, each releasing what it holds so the devices go back to their own software or effect, then clears every lighting claim and publishes an empty link table.

#### `OnPeripheralCapabilitiesChanged()` (private)

`InputService.cs` line 12659. Raised from the link thread when a row's recorded outputs (`UserDevice.PeripheralOutputs`) change, and from a pool thread when a Flydigi Apex pad's record takes the model the pad answered with (#586). On the dispatcher it marks the settings dirty, so the record that keeps a sleeping device's cards up reaches disk, and resyncs the Devices list, whose rumble chip reads it.

`OnDevicesUpdated` tells the host that a device row came or went (`PeripheralOutputHost.DevicesChanged`), so the link pass runs at once rather than at the next 500 ms tick, and the present HID collections are walked again. `RequestPeripheralRescan` passes on Windows' notice of a HID interface arriving, which `MainWindow.OnDeviceChangeMessage` receives, so a lit device with no row of its own is found when it is plugged in. `PanicQuiesceOutputs` (`InputService.cs` line 16099) waits up to 250 ms in all for the GameSense worker to tell GG that a tactile Rival is silent, for the Razer Sensa worker to render the zero and for the TouchSense worker to send its stop (`PeripheralOutputHost.WaitForSilence`). It then hands every device lit on its own back to its own effect (`ReleaseLightingNow`): the Logitech units over HID++ first, then the LampArray, SteelSeries and Razer units, all inside one 750 ms deadline. `IsShareableDevice` (`InputService.cs` line 14526) keeps the vendor rows off Remote Link: each stands for this PC's vendor software and has no input.

The retired PadForge 5 Dashboard switches the vendor rows replaced are read once at load. `LoadFromFile` runs `PeripheralSwitchMigration` (`PeripheralSwitchMigration.cs` line 38) at `SettingsService.cs` line 652, and `ProfileTransfer.Import` runs it at `ProfileTransfer.cs` line 259. [Settings and Serialization](settings-and-serialization.md) has the rules.

### Device Hiding

#### `ApplyDeviceHiding()` (public)

Only acts if `EnableInputHiding` is on. A call that arrives while an apply runs is noted and runs once the first is done. Two mechanisms:

**HidHide (driver-level):**
1. Reads HidHide's inverse flag. With **Inverse application cloak** on, PadForge takes its own entries off the list, hides nothing, and shows `Status_HidHideInverse` once each time the cloak comes on, taking the line back when the flag reads off. A read that fails keeps the last answer.
2. Otherwise builds whitelist (PadForge exe + user paths). `SyncWhitelist()` adds/removes only PadForge-managed entries, and lists PadForge's native image path too. A list it cannot read or write is logged, and the sync in step 4 then adds no new hides.
3. For each `UserDevice` with `HidHideEnabled`: converts `DevicePath` to HID instance ID (fallback: VID/PID lookup for synthetic paths like "XInput#0"). Any HID collection's id is the row's own node (`HidHideController.IsDeviceNodeId`), a collection of a root-enumerated device included: vJoy's joysticks are `HID\HIDCLASS&COLnn`, with no vendor ID, and went to the VID/PID lookup, which matched nothing (#515). Caches resolved IDs for offline pre-emptive blacklisting. An online row with Hide from Games off keeps its own nodes out of every other record's hide (`BuildHidHideKeepOut`). Until the engine has listed its devices no row reads online, so a row left visible holds new hides off its nodes whether or not it is online. Skipped while stood down: inverse mode, or a refusal that still stands.
4. `HidHideController.SyncManagedDevices(desiredIds)`. Atomic diff-based sync.
5. Activates cloaking if any devices are blacklisted.
6. After a write, `ProbeOwnHidHideReach` opens one hidden HID interface the way SDL enumerates (#484). The probe runs once more for a hidden controller that is back on a new device stack, after the release reconnected it or after it reconnected by itself. Refused, it takes every entry back, latches `_hidHideRefusedPadForge` until HidHide's whitelist changes or its inverse flag reads off, and shows `Status_HidHideRefusedPadForge`. See [Self-Access Check](driver-installation-internals.md#self-access-check).
7. Once the probe has passed, the ids the sync added, tablets excluded, go to `HiddenControllerRelease.Release`, whose batch reads HidHide's blacklist and PadForge's controller rows when it runs. See [Releasing a Controller Opened Before Its Hide](driver-installation-internals.md#releasing-a-controller-opened-before-its-hide).

**Input hooks (keyboard/mouse):**
1. For each device with `ConsumeInputEnabled` and a slot assignment: `CollectSuppressedInputs` reads the mapping rows and `CollectMacroTriggerKeys` the macros' triggers. "Button {index}" descriptors give VKey codes or mouse button IDs. For a mouse, the movement and wheel turns that are read go into a `ConsumedMouse`, and the list of those to [`MouseMotionConsume.Mice`](engine-library.md#mousemotionconsume). A row or macro that runs on some layers only holds its input back while one of them is engaged. The rows of a slot that is off hold nothing back, and neither do its macros with no actions.
2. Creates/updates `InputHookManager` if inputs need suppressing, a mouse's movement or wheel is held back, or a handheld chord needs the hooks. Otherwise stops and disposes it, unless `InputCapture.NeedsHooks` says that a window which shows another PC still has the keyboard and the mouse. That window takes the hooks through `HooksForCapture`, and `OnHooksFree` lets them go.

What is held back is worked out anew after a save, a profile switch, a slot turned on or off, and Settings' Reload.

#### `RemoveDeviceHiding(bool keepCloaks = false)` (public)

Calls `HidHideController.RemoveManagedDevices()` (best-effort), stops and disposes `InputHookManager`. With `keepCloaks: true` the HidHide blacklist removal and whitelist-tracking clear are skipped, so only the input hooks tear down.

#### `SyncWhitelist(HashSet<string> desiredWinPaths, string nativeSelfPath, out List<string> listNow)` (private)

Converts Windows paths to DOS device paths and adds `nativeSelfPath`, PadForge's image in the form the driver records, unconverted (`DesiredWhitelistEntries`). Only modifies PadForge-managed entries. Entries from HidHide Client or other tools are left untouched. Tracked via `_managedWhitelistDosPaths`. Returns false when the driver's list could not be read or the write was refused. `listNow` hands back the driver's list once the sync is done, null when it failed, and a standing refusal lifts when that list differs from the one recorded at the refusal (`SameWhitelist`).

### Auto-Idle

#### `UpdateIdleState()` (private, 30Hz)

Sets `_inputManager.IsIdle`. A slot counts as active when it is created, enabled, and has an **online** mapped device, so a slot whose every assigned pad is asleep idles the engine instead of reading as "Forging". Five overrides keep the engine awake with no active slot: a macro that can turn a controller on again while a slot with an online device is turned off (`InputManager.AnyMacroCanTurnAControllerOn`: an enabled macro with **Turn Virtual Controllers On or Off** or a switch to another profile), a Remote Link server with live connections, a pending HM teardown inside the inactivity window, a measurement for the polling rate's pick (`InputManager.RatePickHolds`), and the `PADFORGE_POLL_AWAKE` bench switch. Idle mode skips input/mapping/output and sleeps at ~20 Hz, reducing CPU to ~0%. Device enumeration continues at a reduced rate, every 5000 ms against the running loop's `EnumerationIntervalMs` of 2000, so new controllers still appear on the Devices page.

### Profile Switching

#### `SnapshotCurrentProfile()` (public) -> `ProfileData`

Captures current runtime state:
1. Flushes all PadViewModel values to PadSettings.
2. Collects `ProfileEntry` (InstanceGuid, ProductGuid, MapTo, checksum, and the Bliss-Box owed and kept targets) and deduplicated `PadSetting` clones.
3. Captures `SlotCreated[]`, `SlotEnabled[]`, `SlotControllerTypes[]`, `SlotProfileIds[]` (per-slot HIDMaestro profile slug), a deep clone of every slot's `MappingSet`, the Extended / MIDI / KBM / per-device slot configs, the DSU, game mod server (#529), game telemetry (#531) and web server settings (Remote Link is app-scoped, not per profile), all seven per-group slot orders (Xbox, PlayStation, Nintendo, Extended, Keyboard + Mouse, MIDI, VR), the slot appearances (`SlotModel3DAppearances`), the custom touchpad gestures, the overlay settings (touchpad geometry and opacity, menu overlay, shift-layer flyout, profile overlay, the device overlays and the Unmapped Device Overlay's kinds, Duration and Output, #600, #623), the Touch Controller's switch and pad (#599), the Screen Overlays (#560), and the crosshairs and the magnifier (#585).
4. Captures `ProfileData.Macros` (`<ProfileMacros>`), a copy of the current macro set. A profile carries its own macros, so switching profiles swaps macros too. A `null` `Macros` marks a pre-macro-era profile and leaves the live macros untouched on apply.

#### `ApplyProfile(ProfileData profile)` (public)

Restores a profile, in this order. Step 5 makes no controller until the whole profile is in place (`HoldCreates()`), so none is built from a slot that is only half set. The end of that hold gives the engine the type, the settings and the macros of every slot at once. Until then it runs the macros of before, and a new type on a page turns none of them (`MacrosComeAnew`). While the slots close up around a gap there is no hold, since the engine has each controller at its new number already.

1. **Clear the carried runtime.** `InputManager.ClearAllShiftRuntime()` drops toggle latches, was-down markers, the engagement stack and custom-layer state, so a held activator at swap time cannot leave the new profile mid-engagement. `SourceCoercion.ResetMcuDemandLatches()` frees the camera for NFC immediately instead of after a stale latch lapses (#248). `_inputManager?.ResetMenuRuntime()` drops menu contexts keyed on (slot, device, menu id), which would otherwise let the new profile's cell actions fire from the old profile's in-flight gesture.
2. **Restore the MappingSets by deep clone.** `SettingsManager.SlotMappingSets[s] = CloneMappingSetDeep(profile.SlotMappingSets[s])` (#61), so live mutations (auto-map on reassignment, edits on the controller page) cannot poison the stored snapshot. A null `SlotMappingSets` marks a profile saved before multi-source rows landed, whose mappings live in its per-device PadSettings. Once step 5 has applied those, every live set is nulled and `SettingsService.RefreshMappingSetsFromLegacy()` rebuilds the sets from them through the legacy migrator, the rebuild `ApplyDefaultProfile` runs when it has no snapshot.
3. **Rebuild the gesture catalog.** `ApplyProfileTouchpadGestures(profile)` compiles the in-box templates plus this profile's recorded ones and swaps them onto the InputManager atomically.
4. **Topology**. Sets `SlotCreated[]`, `SlotEnabled[]`, `OutputType`, `ProfileId` (per-slot HM profile slug), and unassigns devices from destroyed slots. The HM slug update gates Step 5's per-slot diff: `UpdateVirtualDevices()` Pass 1 in `InputManager.Step5.VirtualDevices.cs` compares each slot's `SlotProfileIds[]` against the live `HMaestroVirtualController.ProfileId`. Slots whose new slug matches stay live untouched. Slots whose slug differs are destroyed and recreated with the new identity.
5. **Device assignments (single-pass transition)**. Builds the desired final assignment map from `profile.Entries` first, then transitions each `UserSetting` directly old → new `MapTo` (or → -1 for entries dropped from the new profile). The "find UserSetting" gate is "not yet consumed by a prior entry in this same apply pass," not the previous reset-MapTo-to-negative gate. This avoids the reset window where the polling thread could observe `HasAnyDeviceMapped == false` for surviving slots and fall into the `!HasAnyDeviceMapped` immediate-destroy branch of `UpdateVirtualDevices()` in `InputManager.Step5.VirtualDevices.cs`. Slots whose mapping is unchanged across profiles transition with zero teardown. Assigned entries are matched before parked ones, so a parked controller of the same model does not take the only one here. An entry takes the `UserSetting` of the device it names. Where that device has none and is not connected, another device of its product stands in for it: only a connected one for a device this PC knows, and a connected one first for an identity this PC never had, as in a profile from another PC. A device stands in for one other at most, and never when the profile places it by name, so two connected controllers of one model each keep the places the profile gives them. `DevicesForEntries` reads which devices the entries name, which are connected and which are free, before the settings' lock is taken. A free device that was never assigned gets a new `UserSetting`. Keyboards, mice, consumer controls and touchpads are never free, since all of one kind share a product. An entry that finds nothing stays under its own identity until a device of its product without a place connects. Step 1 then moves it over, by the offline device's row or, for an identity this PC never had, by `InputManager.TakeForeignAssignment`.
6. **Device-GUID remap for same-product reconnects**. When an entry binds by `ProductGuid` rather than `InstanceGuid`, the pairing is recorded and `RemapDeviceGuidsInSlotMappingSets` re-points the just-cloned rows, their sources and their keys' controllers, at the instance that actually bound. The macro half of the map is held back and applied after `LoadMacros`, because that call clears and repopulates every pad's macros. `RekeyDeviceConfig` carries the same remap into the stored PadSetting device pins (gyro Aim Engage, both trigger-route activators, the per-device touchpad and mouse-gesture catalogs).
7. **Slot orders**. `SlotOrders.RebuildFromCurrentTopology` rebuilds all seven per-group lists from the profile's saved arrays, or ascending defaults when the profile predates them.
8. **Extended, MIDI and KB+M configs**. Restores per-slot Extended config (`Customize` toggle, axis/trigger/POV/button counts, OEM-name override, product string), MIDI config (channel, CC/note ranges, velocity, and the legacy output port when the profile records a choice for it, **None** included), and the KB+M slot's `Surfaces` (#408) and `SocdMode` / `SocdPairs` (#205).
9. **Macros**. When `profile.Macros` is non-null, replaces the live macro set via `LoadMacros(profile.Macros)`. A null value leaves the current macros in place (pre-macro-era profile). Applied after the Extended configs so each macro rebuilds against the right per-pad button style and count.
10. **Service toggles**. `SettingsService.ApplyProfileServiceToggles(profile)` (`SettingsService.cs` line 4876) applies the head-tracking opinions a profile carries, `EnableHeadTracking` and `EnableHeadTrackingFreeTrack`. A null leg leaves the global value alone. The Chroma, LIGHTSYNC and Sensa legs are gone (#494): the vendor rows they became ride the profile's device assignments in step 5.
11. **Server and overlay settings**. DSU, game mod server (with its DSX stand-in switch) and web controller enable and port (ports validated to 1024-65535, and the web port through `TakeProfileWebPort`, which leaves the one in use alone while Remote Play is on), the game telemetry settings (`ApplyGameTelemetrySettings`, then `EnableGameTelemetry`), plus `EnableTouchpadOverlay`, the Touch Controller's switch and pad (`EnableTouchController`, `TouchControllerPadId`, #599), `EnableMenuOverlay`, `EnableShiftLayerFlyout`, `EnableProfileOverlay`, the device overlays (`EnableDeviceDisconnectedOverlay`, `EnableDeviceConnectedOverlay`, `EnableControllersOverlay`, `EnableUnmappedDeviceOverlay` and `UnmappedDeviceOverlayKinds`, #600, #623), the overlays' Duration and Output (`OverlayDurationSeconds`, `OverlayOutput`, #623), the touchpad overlay's monitor, position, size and opacity, the Screen Overlays (`LoadScreenOverlays`), and the crosshairs and the magnifier (`LoadCrosshairs`, `LoadMagnifier`).
12. **Rebuilds UI**. Applies the profile's slot appearances, then `UpdatePadDeviceInfo()`, reloads PadSettings, refreshes mapping rows per pad through `RefreshMappingsToViewModel` and `PopulateAvailableInputs`, then `SyncDevicesList()`. The whole reconciliation runs under `VmMappingsStale = true` in a `try` / `finally`. That window closes only when the last pad has re-read its rows: clearing it earlier left every pad stale-but-pushable, and an autosave landing inside the window rebuilt the incoming profile's MappingSet from the outgoing profile's MappingItems.
13. **After the switch**. Gives the devices that watch through Remote Play a new turn for a virtual controller (`GiveWatchersControllers(again: true)`), works out anew what Consume Mapped Inputs holds back (`ApplyAutomaticDeviceHiding`), and asks for a lights pass on every slot (`UserEffectsDispatcher.RequestFullRefreshAll`), since the new profile's [Keep the Game's Color](../features/lighting.md#keep-the-games-color) time may already be over.

#### `OnProfileSwitchRequired(string profileId)` (private)

The single switch funnel. Returns immediately when `profileId` already equals `SettingsManager.ActiveProfileId`. Saves outgoing state via `SaveActiveProfileState()`, sets `ActiveProfileId` before `ApplyProfile` so the topology label updates the right profile, applies the target profile (or `SettingsManager.PendingDefaultSnapshot` when `profileId` is null), then runs `ResetRuntimeStateForProfileSwitch()`.

`ResetRuntimeStateForProfileSwitch()` first re-resolves the polling rate (`ApplyEffectivePollingRate`, so the new profile's override or its absence takes effect), then is the one owner of the state a switch must not carry: source-kind runtime (Incremental cruise, ramp throttle, Toggle latches, Rapid Trigger zones), shift-toggle latches, gyro engage stickies, trigger-route engage, gesture contexts, Gyro Tilt's captured pose, and the pitch and roll rates simulated from the accelerometer (#474). It exists as one method because the set had drifted three ways, with the manual lanes running none of it while the foreground-monitor lane doing the same switch ran all five.

#### `OnAutoProfileSwitchRequired(string profileId)` (private)

The `ForegroundMonitorService` shim. Records the active profile id, calls `OnProfileSwitchRequired`, and raises `AutoProfileSwitchApplied` only when the id actually changed (#175). Manual paths call `OnProfileSwitchRequired` directly and never flare the pills.

#### `SaveActiveProfileState()` (public)

Snapshots current state. Default profile: updates `SettingsManager.PendingDefaultSnapshot`. Named profile: updates stored data in `SettingsManager.Profiles`.

#### `RefreshDefaultSnapshot()` (public)

Refreshes the default profile snapshot from current state. Called after saving when no profile is active.

#### `ApplyDefaultProfile()` (public)

Applies `SettingsManager.PendingDefaultSnapshot` to revert to the pre-profile state. With no snapshot it rebuilds the default state as a first run does, from the per-device `PadSetting` canon, and clears the slots the default never created. The rebuilt sets have no layers, so each pad's layer tabs are rebuilt with them and its mapping list goes back to Base. Its Menus, Bass Shakers, SOCD and Keep Awake cards are read again too.

### Slot Reordering

The reorder model rests on five rules:

- **Pad indices are data identity.** A pad's mappings, profile, devices, settings, and dirty flags live at its pad index and never move on reorder.
- **Visual position is the kernel-slot anchor.** Within an HM-backed group (Xbox / PlayStation / Nintendo / Extended), the VC at visual position V holds kernel slot V. `SlotOrders[group][V] = padIndex` says which pad's data the VC at slot V is serving.
- **Reorder repoints, not rebuilds.** `SwapSlots` / `MoveSlot` mutate `SlotOrders` (visual order). The kernel VC at each visual position stays put. The pad-index pointer in `_virtualControllers[]` moves so the data at the new pad-at-position-V feeds into V's kernel slot.
- **Same-profile reorders are zero-flicker.** Pointer swap in `_virtualControllers[]` plus `FeedbackPadIndex` update on the moved VC. Per-VC state arrays move with the VC.
- **Different-profile positions destroy + recreate.** Only the specific positions whose profile changed. Matching positions in the same reorder still pointer-swap.

Per-pad state (`_slotInactiveCounter`, `_createFailed`, `_createFailedType`, `_createFailedProfile`, `_hmInactivityFired`, `_slotInitializing`, `_pendingDisposeTask`, `_pendingConnectTask`) describes the pad's lifecycle and stays at the pad index. `_createFailedType` / `_createFailedProfile` record the type and profile the latch was set for, so Pass 1 can clear it once the slot is reconfigured. Pass 1 clears it too for a pad that a reorder has given a VC, and `IsVirtualControllerCreateFailed` is false for a pad that has one. Per-VC state (`_extendedAppliedProductString`, `_extendedAppliedLayout`, `_extendedAppliedFfbEnabled`, `_extendedAppliedVendorId`, `_extendedAppliedProductId`, `_oemOverrideClaimedVidPid`, `_lastAppliedOemLabel`, its motors in `VibrationStates`, and the light, player lights and trigger effects its game set) moves with the VC.

#### `SwapSlots(int padIndexA, int padIndexB)` (public)

Swaps two slots' visual positions within their (shared) group. Early-returns on equal indices and on either index out of range. Snapshots the pre-swap order, mutates `SlotOrders` via `SwapWithinGroup`, then calls `RebuildKernelOrderAfterReorder(groupType, oldOrder)` followed by `RefreshAfterSlotReorder()`. Cross-group calls are rejected: the upstream drag affordance already prevents them.

#### `MoveSlot(int sourcePadIndex, int targetVisualPosition)` (public)

Moves a slot from its current visual position to a new visual position within the same group. Guards first: the source index must be in range and `SlotCreated`, the source must appear in its group's order list, and the target position must be inside that list and different from the source. Snapshots the pre-move order, mutates `SlotOrders` via `MoveWithinGroup`, then calls `RebuildKernelOrderAfterReorder(groupType, oldOrder)` and `RefreshAfterSlotReorder()`.

#### `RebuildKernelOrderAfterReorder(VirtualControllerType groupType, IReadOnlyList<int> oldOrder)` (private)

Thin delegator. Reads the new order from `SettingsManager.SlotOrders.GetOrderFor(groupType)` and calls `_inputManager.RerouteVirtualControllersForReorder(groupType, oldOrder, newOrder)`. The engine method accepts only the four kernel-slot groups (Xbox, PlayStation, Nintendo, Extended) and early-returns for the rest (Keyboard + Mouse, MIDI, VR), whose slot order is not tied to a kernel-side index allocation.

#### `InputManager.RerouteVirtualControllersForReorder(VirtualControllerType groupType, IReadOnlyList<int> oldOrder, IReadOnlyList<int> newOrder)` (public)

Lives on `InputManager` in `PadForge.App/Common/Input/InputManager.Step5.VirtualDevices.cs`, namespace `PadForge.Common.Input`. It is part of the App project, not `PadForge.Engine`.

Walks `oldOrder` against `newOrder` position by position and decides per visual position whether to reuse the existing VC at that kernel slot or destroy it.

Entry guards: the group must be Xbox, PlayStation, Nintendo, or Extended, and `oldOrder` and `newOrder` must both be non-null and the same length. A zero-length order returns immediately.

Three-step implementation:

1. **Decide per position.** For each visual position V, compare the profile of the VC at `oldOrder[V]` against `SlotProfileIds[newOrder[V]]`. Same profile: the VC at V is reused. Different profile: the old VC is queued for destruction. An out-of-range `newPad` queues the old VC for destruction. A position whose `newPad` has no VC and is not active is skipped entirely, so the old VC is neither reused nor destroyed and the kernel VC simply stays at its old pad index. While walking, snapshot the per-VC state at each `oldPad` so it can travel with the VC.
2. **Destroy mismatched VCs.** Each goes through `DestroyVirtualController(oldPad, asyncDispose: true)`, which releases OEM override claims and queues HIDMaestro teardown to the thread pool. Per-pad state at these old pads is cleared. Where a reused VC takes the pad, the old VC's `DualSensePassthroughDispatcher` is stopped first (`StopLightLane`), because its last frame would land on a pad that the other game drives by then.
3. **Re-route reused VCs.** For each reused VC, write the VC pointer plus its per-VC state snapshot, its motors (its element of `VibrationStates[]`) among it, into the destination pad's slot in the engine arrays. Per-VC state cleared at the old pad if it differs from the new pad. Then one call of `HMaestroVirtualController.RetargetToPads` takes every reused VC whose pad changed, each with the configuration of its new pad. It moves what the games set (`UserEffectsDispatcher.MoveGameRecords`) and `FeedbackPadIndex`, stops the old pass-through dispatchers, and rebuilds the VCs' effect dispatchers at the new pads. A dispatcher captures its pad in a readonly field and resolves physical targets from it, so without this a moved VC keeps driving the old pad's physical controllers. The VCs go through it together because their games keep writing: with one VC after the other, a report of the second one's game would enter the slot the first has just taken.

The method runs on the UI thread and allocates its own `UserSetting[64]` scan buffer for the activity check. `IsSlotActive`'s parameterless overload reads the poll thread's preallocated scratch buffer, so any other thread must pass its own or the read races the poll thread's reuse. One allocation per reorder, and a reorder is a user action, not a tick.

Same-profile cycles (Example: insert a Profile-A slot at the top of an all-Profile-A group) collapse to a pure pointer rotation across `_virtualControllers[]` with no kernel teardown. Zero-flicker for the game side. Different-profile positions go through the regular destroy + recreate path. Pass 2's visual-order gate plus `ApplyAscendingIndexPreemption` recreate them with the new pad's profile, taking the lowest free kernel slot (which is V, because surviving VCs at positions < V keep theirs). The swap-only path does not engage Pass 2's preemption.

Group types outside the four kernel-slot groups are rejected at the entry. Cross-group moves do not route through here at all: they go through `MoveSlotToGroupTail`.

Reorders make per-position reuse decisions, so a same-profile rotation involves zero VC destroys.

#### `MoveSlotToGroupTail(int padIndex)` (public)

Moves a slot to the tail of its type group after the caller has already set the pad's new `OutputType`. This method does not write `SlotControllerTypes[padIndex]`. It reads `_mainVm.Pads[padIndex].OutputType` as the new type, finds the group whose order list currently contains the pad, and calls `SlotOrders.MoveToGroupTail(padIndex, oldType, newType)`, then `MarkDirty()` and `RefreshAfterSlotReorder()`.

Two branches short-circuit that path. A pad in no group's order list is simply appended to its target group (`SlotOrders.Add`), then marked dirty and refreshed. A pad whose old group already equals `newType` returns without doing anything.

The 30 Hz sync pushes the pad's new `OutputType` into `SlotControllerTypes[padIndex]`, which Step 5 Pass 1 detects as a type change and destroys the old-group VC. The new group's ordinary creation logic spins up the VC at the tail.

#### `OnSlotDeleted(int padIndex, VirtualControllerType deletedType, int oldGroupPosition, bool deletedSlotHadActiveVc = true)` (public)

Runs the bubble-down cascade after `DeviceService.DeleteSlot` removes a slot. Surviving HM VCs at higher visual positions in the same group drop to the lowest free kernel slot, matching the disconnect/reconnect shape an external observer sees. Takes the pre-removal group position captured by `DeleteSlot` (returned in its `SlotDeletionInfo`). The cascade is skipped when `deletedSlotHadActiveVc` is false, and `RunBubbleDownCascadeAfterDelete` itself returns early for any group other than Xbox, PlayStation, Nintendo, or Extended, and for a negative old position. MIDI, Keyboard + Mouse, and VR are no-ops.

Before the cascade, `EndHoldsOfMissingControllers()` clears what the engine keeps by number for every number without a controller: what its macros hold or play, what a button toggled on it, the layer switched on there (`InputManager.ClearShiftRuntime`), its menus (`ClearMenuRuntimeForSlot`), and the resting grip its motion is read against. `ApplyProfile` and a reload of the settings file call it as well.

Afterward the method compacts pad indices via `CompactSlotsForGaps()` so the controllers list stays contiguous from index 0, falling through to `RefreshAfterSlotReorder()` only when no compaction ran. It ends with `ReseedPlayerIdentities()`, because every surviving slot's display number may have shifted.

### Test Rumble

#### `SendTestRumble(int padIndex, Guid? deviceGuid)` (public)

Sets both main motors to 65535 (full-scale). Optional device GUID filter. Clears after 500 ms via a one-shot `DispatcherTimer`, generation-gated in two tiers. Each motor field and the directional block clears only if no newer pulse wrote that same field of the same motors. Those generations are kept with the motors (`_testPulseMotorGenerations`), so a pulse ends on the motors it set, wherever a reorder has put them. The device filter clears only for the newest pulse on the slot. The two-argument overload delegates to the four-argument form with `left: true, right: true`.

```csharp
// Overload for selective motors
public void SendTestRumble(int padIndex, Guid? deviceGuid, bool left, bool right)
```

For Extended slots the four-argument form also emits a directional constant-force effect, but only when exactly one side is requested (`left != right`). It sets `HasDirectionalData = true`, `EffectType = 1` (`FfbEffectTypes.Const`), `SignedMagnitude = 10000`, `DeviceGain = 255`, and `Direction` 8192 for left or 24576 for right, on the "force comes from" convention, so wheels and joysticks push the correct way instead of only rattling. The clear path is gated on the same `isExtended && (left != right)` condition, so a both-motors test never wipes four directional fields it did not write on a shared `VibrationStates` entry. The scalar motors are still set for rumble-only devices sharing the slot.

When `deviceGuid` is non-null **and not `Guid.Empty`**, the call also stores the GUID in `_inputManager.TestRumbleTargetGuid[padIndex]`. Three consumers read that filter:

| Consumer | Where |
|----------|-------|
| The Sony effects dispatcher | `UserEffectsDispatcher.TestRumbleTargetGuidProvider`, wired in `Start()` and nulled in `Stop()`. A non-empty target also nulls `overrides.RumbleRight` / `RumbleLeft` so external-writer rumble mirroring cannot beat the user's test |
| Physical rumble in Step 2, haptic mice, keyboards and the Razer Sensa row included (#494) | `InputManager.Step2.UpdateInputStates.cs` |
| Steering-lock feedback | `InputManager.Step3.SteeringLockFeedback.cs` |

The gate is `target == Guid.Empty || ud.InstanceGuid == target`, so a test from a per-device card (impulse triggers, force feedback, adaptive triggers, lighting) fires only on the device picked on the controller page.

#### `SendTestImpulseTrigger(int padIndex, Guid? deviceGuid, bool left, bool right)` (public)

Trigger-motor sibling for Xbox One+ impulse triggers (#74). Sets `VibrationStates[padIndex].LeftTriggerMotorSpeed` / `RightTriggerMotorSpeed` to 65535 and lets the Step-2 `ApplyForceFeedback` path forward them via `SDL_RumbleGamepadTriggers`. Same device-GUID filter and 500 ms clear as `SendTestRumble`.

### Bulk Virtual Controller toggle (3.2, Issue #91)

`InputService.ToggleVCsDisabled` is an `Action` set by `MainWindow` so the engine can fan out a profile-shortcut combo into `DeviceService.SetSlotEnabled` calls for every created slot. The flow:

1. A profile-shortcut activator on the polling thread (Step 4b) sets `_inputManager.PendingToggleVCsDisabled`.
2. `UiTimer_Tick` (UI thread) consumes the flag, clears it, and calls `ToggleVCsDisabled?.Invoke()` when at least one slot is created.
3. The UI handler reads each `SlotCreated[i]`. If any `SlotEnabled[i]` is true it disables them all, else enables them all.
4. `AfterSlotPowerChange()` updates the sidebar (`MainViewModel.RefreshNavControllerItems()`) and Home's cards (`RefreshSlotSummaryProperties()`), and runs `ApplyAutomaticDeviceHiding()`, so the keys and the mouse that the mappings of a slot now off held back go to Windows again. The power switches of a single controller end in the same call.
5. `UiTimer_Tick` itself calls `ShowVCsToggleOverlay(anyEnabled)`, which raises the `ProfileSwitchOverlay` flyout in green or red. MainWindow is not the caller. The enum member the shortcut carries is `SwitchProfileMode.ToggleVCsDisabled`.

The profile-switch flyout is gated differently: `ShowProfileSwitchOverlay` runs only when `Dashboard.EnableProfileOverlay` is true. The VC-toggle flyout is not gated on that setting.

### InputService All Public Methods

| Method | Signature | Description |
|--------|-----------|-------------|
| *(constructor)* | `InputService(MainViewModel mainVm)` | Captures the dispatcher and wires the app-lifetime ViewModel handlers |
| `Start` | `void Start()` | Creates engine, starts all subsystems, begins UI timer |
| `Stop` | `void Stop()` | Stops engine and all subsystems |
| `Dispose` | `void Dispose()` | Calls Stop() for cleanup |
| `RefreshSlotSummaryProperties` | `void RefreshSlotSummaryProperties(IEnumerable<UserDevice> devices = null)` | Updates Home's controller cards |
| `RefreshDeviceList` | `void RefreshDeviceList()` | Full re-sync of device list UI |
| `UpdatePadDeviceInfo` | `void UpdatePadDeviceInfo()` | Refreshes PadViewModel device info for all pads |
| `ApplyDeviceHiding` | `void ApplyDeviceHiding()` | Applies HidHide + input hooks based on settings |
| `RemoveDeviceHiding` | `void RemoveDeviceHiding(bool keepCloaks = false)` | Removes all device hiding (`keepCloaks: true` leaves the HidHide blacklist in place) |
| `SendTestRumble` | `void SendTestRumble(int padIndex, Guid? deviceGuid)` | Sends brief test rumble (both motors 65535) |
| `SendTestRumble` | `void SendTestRumble(int padIndex, Guid? deviceGuid, bool left, bool right)` | Sends selective test rumble |
| `SendTestImpulseTrigger` | `void SendTestImpulseTrigger(int padIndex, Guid? deviceGuid, bool left, bool right)` | Test pulse on the impulse-trigger motors (#74) |
| `IdentifyDevice` | `void IdentifyDevice(Guid instanceGuid)` | Buzzes one device so the user can tell which physical pad a row is (#293). A mapped device rides the `SendTestRumble` lane, an unmapped one gets the direct train, which goes through Remote Link's relay for a peer's row (`RemoteLinkOutputRouter.ShipIdentify`). A haptic mouse, keyboard or the Razer Sensa row takes the train as levels through `PeripheralOutputs.SetMotors`, under its output gate (#494), and holds its shared haptic path for the train (`PeripheralOutputs.BeginIdentify`), so GameSense plays that Rival and the host runs the Sensa worker for a row no controller holds |
| `TestBatteryNotification` | `void TestBatteryNotification()` | Pushes a synthetic low-battery event through the real delivery pipeline (tray balloon, status line, identify buzz) without draining a pad (#293). Leaves the edge state untouched |
| `BatteryEdgeDecision` | `static (bool Fire, bool Notified) BatteryEdgeDecision(bool hadState, int lastPct, bool notified, int pct, bool charging, int threshold)` | The pure low-battery edge rule (#293). Fires only on a crossing to at-or-below the threshold, never while charging. Charging or a rise past threshold+5 re-arms |
| `BatteryFullDecision` | `static (bool Fire, bool Notified) BatteryFullDecision(bool hadState, int lastPct, bool notified, int pct)` | The pure full-charge rule (opt-in, `BatteryNotifyFull`). Fires when the level rises to 100 during the session, so first sight at 100 stays quiet. A level of 90 or below re-arms, a margin wider than one step of a 10% gauge, so a pad that wobbles between 95 and 100 on the charger notifies once. State is kept while the option is off, so turning it on beside a full pad stays quiet |
| `BatteryRepeatDue` | `static bool BatteryRepeatDue(bool notified, int pct, bool charging, int threshold, long lastShownMs, long nowMs, int repeatMinutes)` | The optional repeat of the low notice: due every `BatteryNotifyRepeatMinutes` while the notice still stands, the level is at or below the threshold and the pad is not charging. 0 never repeats |
| `AssignOfferDecision` | `static bool AssignOfferDecision(...)` | The pure assign-offer rule, sibling of `BatteryEdgeDecision`. Decides whether a newly seen online device raises the slot's assign offer |
| `ReEvaluateAssignOffersForNav` | `void ReEvaluateAssignOffersForNav()` | Re-runs the offer evaluation after a navigation change |
| `HomeOfferDecision` | `static bool HomeOfferDecision(bool enabled, bool pending, bool online, bool eligible, bool assigned)` | Home's offer rule (#574): offered only while the prompt is on, the device still owes its answer, it is connected, it is a game controller, and no virtual controller uses it |
| `ReEvaluateHomeOffer` | `void ReEvaluateHomeOffer()` | Re-reads Home's offer between device walks, after the prompt's setting changed or Use It put the device on a virtual controller. Does nothing while the engine is stopped |
| `ReEvaluateFirstRunDevice` | `void ReEvaluateFirstRunDevice()` | The same read for Home's first page, when the last controller is deleted. Does nothing while the engine is stopped |
| `RequestPeripheralRescan` | `void RequestPeripheralRescan()` | Asks the peripheral host to walk the present HID collections again after Windows reports a HID interface arriving (#494). Nothing while the engine is stopped |
| `RefreshAfterDeviceAssignmentChange` | `void RefreshAfterDeviceAssignmentChange()` | The refresh after an assign or unassign: marks every grid stale, refreshes the device list and slot buttons, reseeds player identities, reconciles the audio and haptic sinks, merges the new devices' mappings, then reloads each slot's rows and its selected device's tuning |
| `ClearMenuRuntimeForSlot` | `static void ClearMenuRuntimeForSlot(int slot)` | Slot-scoped menu runtime reset (#413), the menu twin of `InputManager.ClearShiftRuntime` |
| `StartMacroActionAxisRecording` | `void StartMacroActionAxisRecording(ViewModels.MacroAction action, int padIndex)` | Records an axis source into a macro action's axis field |
| `StopMacroActionAxisRecording` | `void StopMacroActionAxisRecording()` | Ends that session |
| `ApplyPadSettingToCurrentDevice` | `void ApplyPadSettingToCurrentDevice(int padIndex, PadSetting source)` | Applies copied PadSetting |
| `FlushAllPadViewModels` | `void FlushAllPadViewModels()` | Saves all ViewModel state to PadSettings |
| `GetCurrentPadSetting` | `PadSetting GetCurrentPadSetting(int padIndex)` | Gets PadSetting for selected device |
| `StartMacroTriggerRecording` | `void StartMacroTriggerRecording(MacroItem macro, int padIndex)` | Starts macro trigger recording |
| `StopMacroTriggerRecording` | `void StopMacroTriggerRecording()` | Stops macro trigger recording |
| `SnapshotCurrentProfile` | `ProfileData SnapshotCurrentProfile()` | Captures current state as profile |
| `ApplyProfile` | `void ApplyProfile(ProfileData profile)` | Loads a profile into runtime state |
| `SaveActiveProfileState` | `void SaveActiveProfileState()` | Saves current state into active profile |
| `RefreshDefaultSnapshot` | `void RefreshDefaultSnapshot()` | Refreshes default profile from current state |
| `ApplyDefaultProfile` | `void ApplyDefaultProfile()` | Reverts to default profile |
| `RefreshProfileTopology` | `void RefreshProfileTopology()` | Refreshes active profile topology label |
| `SaveCurrentSetupInto` | `ProfileData SaveCurrentSetupInto(string profileId)` | Save Current Setup Here (#574): the live setup replaces what a stored profile holds, under that profile's id, name, games, polling override and screen pictures, without its Workshop provenance. Refuses the active profile and Default. Returns the stored profile, or null when nothing changed |
| `SwapSlots` | `void SwapSlots(int padIndexA, int padIndexB)` | Swaps two controller slots |
| `MoveSlot` | `void MoveSlot(int sourcePadIndex, int targetVisualPosition)` | Moves slot to visual position |
| `MoveSlotToGroupTail` | `void MoveSlotToGroupTail(int padIndex)` | Moves a slot to the tail of its type group |
| `OnSlotDeleted` | `void OnSlotDeleted(int padIndex, VirtualControllerType deletedType, int oldGroupPosition, bool deletedSlotHadActiveVc = true)` | Bubble-down cascade after `DeviceService.DeleteSlot` |
| `OnSlotInactivityTimedOut` | `void OnSlotInactivityTimedOut(int padIndex)` | Tears down the VC after the engine's HM inactivity timeout, runs the cascade (#206) |
| `ReseedPlayerIdentities` | `void ReseedPlayerIdentities(bool applySonyDispatchers = true)` | Re-seeds every assigned device's player number (#191) |
| `CreateEmptyProfile` | `ProfileData CreateEmptyProfile(string name, string pipeSeparatedExePaths, int pollingRateOverrideHz = 0)` | Creates a new empty profile. A non-zero override sets the profile's polling rate (#365) |
| `CreateSnapshotProfile` | `ProfileData CreateSnapshotProfile(string name, string pipeSeparatedExePaths, int pollingRateOverrideHz = 0)` | Snapshots current runtime state into a named profile |
| `DeleteProfile` | `bool DeleteProfile(string profileId)` | Deletes a profile. Returns true if the active profile reverted to default |
| `EditProfile` | `ProfileData EditProfile(string profileId, string newName, string newPipeSeparatedExePaths, int pollingRateOverrideHz = 0)` | Renames a profile and updates its exe paths and polling override |
| `LoadProfile` | `void LoadProfile(string profileId)` | Activates a profile, saving outgoing state first |
| `RevertToDefaultProfile` | `void RevertToDefaultProfile()` | Reverts to the default profile |
| `AddCustomTouchpadGesture` | `void AddCustomTouchpadGesture(TouchpadCustomGesture gesture)` | Adds a recorded gesture to the active profile's library |
| `DeleteCustomTouchpadGesture` | `void DeleteCustomTouchpadGesture(string name)` | Removes a custom gesture by name |
| `SetTouchpadRecordingTarget` | `void SetTouchpadRecordingTarget(Guid deviceGuid, int padIdx, Action<TouchpadInputState> onTick)` | Routes live touchpad frames to a gesture recorder |
| `ClearTouchpadRecordingTarget` | `void ClearTouchpadRecordingTarget()` | Stops touchpad-frame routing |
| `StartExpressionVariableRecording` | `void StartExpressionVariableRecording(MacroExpressionVariable variable, int padIndex)` | Records one input binding for a macro custom-expression variable. The macro then waits until its formula was off once |
| `StopExpressionVariableRecording` | `void StopExpressionVariableRecording()` | Stops a per-variable recording session |
| `RefreshAvailableInputsForSlot` | `void RefreshAvailableInputsForSlot(PadViewModel padVm)` | Rebuilds a slot's mapping input choices after an assignment change |
| `PanicQuiesceOutputs` | `void PanicQuiesceOutputs()` | On abnormal exit: zeros rumble, waits up to 250 ms for GG to stop a tactile Rival and for the Razer Sensa worker to render the zero, hands Logitech units lit over HID++ back to their own effect (#494), stops haptic tones, silences the Bass Shakers, lets go of the keys and buttons that a device holds through Remote Play, and turns on the output that is muted for it |
| `PurgeStaleHidHideCloaks` | `void PurgeStaleHidHideCloaks()` | Clears every HidHide blacklist entry (Reset to Defaults) |
| `ClearGyroAutoCalibLatch` | `void ClearGyroAutoCalibLatch(Guid instanceGuid, int slot)` | Re-arms auto-calibration for a (device, slot) pair, clearing both the dedup latch and the retry-attempts ledger under `UserDevices.SyncRoot` |
| `IsHmVcAt` | `bool IsHmVcAt(int padIndex)` | Whether the slot currently has an HM virtual controller |
| `NoteManualProfileSwitch` | `void NoteManualProfileSwitch()` | Records the foreground-monitor override and releases an external control hold. Every manual switch lane calls it. See [The manual-switch funnel](#the-manual-switch-funnel) |
| `ShutdownMidiInputs` | `void ShutdownMidiInputs()` | Tears down MIDI inputs before uninstalling the Windows MIDI Services App SDK runtime |
| `ResumeMidiInputs` | `void ResumeMidiInputs()` | Lifts that suppression once the uninstaller exits, or at once when the release before the uninstall gives up, so the next sweep enumerates through whichever API the next probe picks |
| `SwitchMidiApi` | `void SwitchMidiApi()` | After the runtime installs: `MidiVirtualController.ResetAvailability` alone. The reset starts a new MIDI generation, so the input sweep closes MIDI input and opens it again on the API the next probe picks, and Step 5 rebuilds each MIDI slot on it. MainWindow calls it on a worker, never the UI thread, because the reset waits behind a probe that hangs on a dead service |
| `PumpSdlEvents` | `void PumpSdlEvents()` | Pumps SDL's event queue on the UI thread for hot-plug (#116) |
| `RescanWiiControllers` | `void RescanWiiControllers()` | Re-opens SDL's Wii hidapi devices after a pairing (#116) |
| `SeedIdentityProtectionDisplay` | `void SeedIdentityProtectionDisplay()` | Reflects the persisted Remote Link identity-protection mode in the Remote Link page's dropdown, through `SettingsViewModel.SetIdentityProtectionModeSilently` so no change event re-fires. Must run after `SettingsService.Initialize()`, the only point at which `RemoteLink.IdentityProtection` holds the stored choice |
| `RefreshInputNames` | `void RefreshInputNames()` | Fills the source lists and names the inputs of macros and profile shortcuts again after a device's switches change |
| `ToggleMagCalibration` | `bool? ToggleMagCalibration(Guid deviceGuid)` | Starts or stops a magnetometer calibration run for one device. Null while the run goes on, and at its end whether a calibration was stored |
| `RequestGyroAutoCalibration` | `void RequestGyroAutoCalibration()` | Forces an auto-calibration pass over eligible at-rest devices |
| `BuildPerDeviceSettingsSnapshot` | `static PerDeviceSettingsEntry[] BuildPerDeviceSettingsSnapshot(int sourcePadIndex, VirtualControllerType layoutType, bool layoutIsExtended)` | Snapshots every assigned device's PadSetting on a slot for the clipboard |

The profile-CRUD, touchpad-gesture, and expression-variable methods are the domain logic behind MainWindow's UI handlers.

Beside them sit a set of `public static` helpers with no instance state, used by the pages and dialogs directly: `FormatExePaths`, `LocalizedDeviceName`, `CloneMappingSetDeep`, `SlotHasAnyMapping`, `ReplaceSlotMappingSet`, and the mapping-row Copy / Paste trio `ExtractAllRowsForSlot` (whole slot, every device's contribution), `ExtractDeviceScopedRowsForSlot` (one device's slice) and `ApplySlotMappingSetFromRows`. `ApplySlotMappingSetFromRows` drops a motion row that lost every input to the device retarget (`LostEveryMotionInput`): an empty motion row switches motion off, so copying one would stop the motion auto-map from filling that channel when the target slot's device arrives. A motion row that was empty to begin with, and a `NoInherit` row, copy as they are.

A Paste and a Copy From ask one rule how a table crosses between two raw slots: `LandingOf`, which answers a `RawLanding`. `AsTheyStand`: the two slots are read through the same wire tables (`NintendoPreviewMap.SameWireTables`), or one of them is a custom Extended slot, whose rows carry no roles, and the rows copy index for index. `ByRole`: two wires of the same pads, a Switch Pro and a Switch 2 Pro or two Valve controllers. The table copies whole, and `WireMoveOf` gives the move its raw names owe, which `ReplaceSlotMappingSet`, `ApplySlotRowsFromClipboard` and `ApplySlotSetExtrasJson` apply to the rows of every layer and to the SOCD pairs. `ByPlacement`: a Nintendo wire against a Valve one. Their roles are named apart, so the Base rows land the way two layouts' do (`ReplaceBaseRowsTranslated`), and the target keeps its layers, menus and SOCD pairs. `CopiesWhole` is the one predicate every gate in the two handlers asks. `CrossLayoutPasteTests` runs both handlers' steps over each kind of pair.

Three Build / Apply JSON codec pairs ride the clipboard beside them: `BuildShiftLayerSnapshotJson` / `ApplyShiftLayerSnapshotJson`, `BuildMenusSnapshotJson` / `ApplyMenusSnapshotJson`, and `BuildSlotSetExtrasJson` / `ApplySlotSetExtrasJson` (4.3.2: Bass Shakers, SOCD and Keep Awake ride slot Copy / Paste as `PadSetting.SlotSetExtrasJson`, and `ApplySlotSetExtrasJson` gates SOCD on `sameLayout` and moves the pairs through `wire` where the copy came from another wire of the same pads). Two of them carry public nested DTOs, `InputService.ShiftLayerSnapshot` and `InputService.SlotSetExtrasSnapshot`. The Copy path stores the three blobs in `PadSetting.SlotShiftActivatorsJson`, `SlotMenusJson` and `SlotSetExtrasJson`, and `PadSetting.ToJson` writes them to the clipboard JSON under `__SlotShiftActivators`, `__SlotMenus` and `__SlotSetExtras`. Slot macros travel beside them as `PadSetting.SlotMacrosJson` (`__SlotMacros`), and per-device tuning as `SlotPerDeviceSettingsJson` (`__SlotPerDeviceSettings`).

### InputService All Events

| Event | Signature | Description |
|-------|-----------|-------------|
| `AutoProfileSwitchApplied` | `event Action AutoProfileSwitchApplied` | Raised on the UI thread after an auto (foreground-match) switch actually changes the active profile. Manual paths never raise it. The profile pills flare on it (#175) |
| `SlotInactivityTimedOut` | `event EventHandler<int> SlotInactivityTimedOut` | Raised (marshalled to the UI thread) after the engine reports an HM VC's inactivity timeout. MainWindow calls `OnSlotInactivityTimedOut` in response (#206). Argument is the pad index |
| `ProblemRecordingAsked` | `internal event Action<RecorderResult> ProblemRecordingAsked` | (#600) Raised on the UI thread with what the problem recorder answered a Problem Recording macro, so the window can say why a recording did not start |

Beyond these three, UI updates flow through ViewModel properties and InputManager's marshalled events.

**Properties used as communication channels:**

| Property | Type | Description |
|----------|------|-------------|
| `Engine` | `InputManager` (get-only) | Access to underlying InputManager |
| `TouchController` | `TouchControllerService` (internal, get) | The Touch Controller's state and its two hosts for the life of PadForge (#599). See [Touch Controller](#touch-controller-599) |
| `IsDevicesPageVisible` | `bool` (get/set) | Gates Devices page raw state updates. Setting it true also gives the panel the selected device's picture |
| `IsPadPageVisible` | `bool` (get/set) | Gates mapping live value updates |
| `IsHomePageVisible` | `bool` (get/set, default `true`) | Gates `UpdateHomeHeld` |
| `IsProfilesPageVisible` | `bool` (get/set) | Setting it true refreshes the active profile's topology and the profile cards' pictures |
| `SettingsService` | `SettingsService` (set-only) | For triggering saves on cache updates |
| `GyroCalibrator` | `GyroCalibratorService` (get) | One lazily created sampler shared by every device and slot. It writes the at-rest bias onto the (device, slot)'s own `PadSetting`. The per-(device, slot) keying lives in InputService's `_gyroAutoCalibKicked` / `_gyroAutoCalibAttempts` ledgers, which `ClearGyroAutoCalibLatch` clears together |
| `ToggleMainWindow` | `Action` (get/set) | Callback to show/hide the main window. Set by MainWindow at startup. |
| `ToggleVCsDisabled` | `Action` (get/set) | Callback to bulk-toggle all created VC slots enabled/disabled (#91). Set by MainWindow. See [Bulk Virtual Controller toggle](#bulk-virtual-controller-toggle-32-issue-91). |

### Window Toggle via Global Macro

The `ToggleMainWindow` property is an `Action` delegate set by `MainWindow` during initialization. It handles three visibility states:

1. **Hidden** (system tray). Calls `RestoreFromTray()` + `ForceToForeground()`.
2. **Minimized or inactive**. Restores `WindowState`, honoring a full-screen session (`WindowStyle.None` + `Maximized`) instead of forcing `Normal`, then calls `Activate()` and `ForceToForeground()`.
3. **Foreground and visible**. Minimizes, or hides to the tray if `MinimizeToTray` is enabled.

The engine thread sets `InputManager.PendingToggleWindow = true` when a global macro with `SwitchProfileMode.ToggleWindow` fires. The UI thread consumes this volatile flag inside `UiTimer_Tick`, immediately after pending profile switch handling:

```csharp
if (_inputManager.PendingToggleWindow)
{
    _inputManager.PendingToggleWindow = false;
    ToggleMainWindow?.Invoke();
}
```

### Profile Switch Overlay

`ShowProfileSwitchOverlay(string profileId)` shows the profile's name on the `ProfileSwitchOverlay` window, which `SwitchOverlay()` makes the first time anything shows on it and wires with two properties it polls at ~30 Hz to track virtual controller initialization. `ShowVCsToggleOverlay(bool enabled)`, the device overlays ([Device Overlays and RivaTuner](#device-overlays-and-rivatuner-600-623)) and `ShowWatchedOverlay(names)`, which says that a device started to watch this PC, show on the same window. That note reads no switch and stays twice the Duration. With `RivaTuner` alone as the Output it shows in the window too, except over a game in exclusive fullscreen. Each show takes the Overlays page's Duration (`OverlayDurationSeconds`) and Output (`OverlayOutput`) of the moment, and the window hands its line to `RtssLines` when the Output is not `Window` (#623). A device overlay for a connect stays for the Duration, and a drop, a burst of drops or a device that keeps disconnecting stays twice as long (`DeviceOverlayTime`).

| Overlay property | Bound to (private) | Purpose |
|------------------|--------------------|---------|
| `CheckInitState` | `CheckAllSlotsInitState`, a `Func<(bool anyInitializing, bool allReady)>` | Whether any created and enabled slot is still initializing, and whether all are ready |
| `CheckAnyOffline` | `CheckAnyControllerOffline`, a `Func<bool>` | `true` when a created and enabled slot has no online physical device assigned. Shows a warning after the "Active" state |

`CheckAllSlotsInitState()` iterates all 16 slots. Where `SlotCreated[i] && SlotEnabled[i]`, it reads `IsVirtualControllerInitializing(i)` and `IsVirtualControllerConnected(i)`. `CheckAnyControllerOffline()` iterates the same slots, treats a slot with zero assigned settings as offline, and reads the device list under `lock (devices.SyncRoot)`.

### Profile Shortcut Recording (ProfilesPage Code-Behind)

Shortcut combo recording is implemented in `PadForge.App/Views/ProfilesPage.xaml.cs`, not InputService, because it requires direct access to the XAML `ItemsControl` and per-row `ProfileShortcutViewModel` instances.

**`ShortcutLearn_Click(object sender, RoutedEventArgs e)`**. Starts a 5-second recording window:
1. If the clicked row already reads `IsRecording`, it either stops the live session (when the row is the live one) or clears a stale flag by calling the row's own `CancelRecording()`, then returns.
2. Ends a recording on a different shortcut row as Stop does, so that row keeps the combo it shows. A recording of another recorder ends too.
3. Snapshots the row's current entries into `_preRecordEntries` and clears the row for live display.
4. Snapshots axis baselines from all online devices (`_recordAxisBaselines`).
5. Sets `InputService.SetSuppressGlobalMacros(true)` (an `internal` method) so the combo cannot fire during recording.
6. Creates a 33 ms `DispatcherTimer` (`_recordTimer`).

**`RecordTimer_Tick(object sender, EventArgs e)`**. Fires at ~30 Hz during recording:
1. Updates the countdown display via `RecordingCountdown`.
2. Honors the row's `TriggerDeviceGuid` filter: with a filter set, every other device is skipped. With none set, merged `aggregate://` devices are skipped.
3. Scans buttons and hats, and scans axes through the device's sparse `CapAxisIndices` (falling back to `CapAxeCount`, then the array length) so a device that populates only specific slots does not surface phantom axes. A left click on a button of the row that is recording, such as Stop, is skipped (`RecordedClick.IsOnAButtonOf`, which the macro recorder asks too), and so are a mouse's X and Y.
4. Detects an axis on a normalized delta of at least `AxisRecordDeltaThreshold` (0.25), then stores a per-entry `AxisThreshold` derived from the recorded position clamped away from center: `max(0.6, position - 0.05)` for a positive push, `min(0.4, position + 0.05)` for a negative one. An axis that rests at 0, such as a trigger (`InputManager.AxisRestsAtZero`), stores `min(0.6, position - 0.05)`, and one pulled farther while it is held takes the point along, up to 0.6.
5. Builds `TriggerButtonEntry[]` with per-button device tracking (`DeviceInstanceGuid`, `DeviceProductGuid`, `IsAxis`, `AxisIndex`, `AxisThreshold`, `AxisDirection`, `PovIndex`, `PovAngle`) and sets them on the ViewModel for live display. `RecordedCombo` keeps what was held together: letting go one after another takes nothing out, and the first press after the last one is up starts anew. The macro recorder uses the same class.
6. Auto-stops after `RecordTimeoutSeconds` (5 seconds).

**`StopRecording()`**. Finalizes:
1. Stops `_recordTimer`.
2. If valid entries were captured, calls `_recordingShortcut.SetLearnedButtons(entries)`.
3. Otherwise restores `_preRecordEntries` and calls the row's `CancelRecording()`, so an abandoned recording leaves the row's existing combo intact.
4. Clears `_recordAxisBaselines` and calls `ResumeShortcuts()`, which sets `WasTriggerActive` on every shortcut and then calls `SetSuppressGlobalMacros(false)`. The buttons are mostly still held at that moment, and no shortcut runs until its own were let go once.

**`CancelRecording()`** is the page's own abandon path, taken when the row that records is deleted or its Clear button ends the recording. It restores `_preRecordEntries` the same way, except after Clear, and calls `ResumeShortcuts()`.

---

## SettingsService

**File:** `PadForge.App/Services/SettingsService.cs`

Loads and saves PadForge settings to XML. Handles bidirectional sync between SettingsManager data and WPF ViewModels.

### SettingsService Constructor and Initialization

```csharp
public SettingsService(MainViewModel mainVm)
```

Stores the MainViewModel, points `AfterMappingSetsRefreshed` at the motion-row backfill, and subscribes to `DashboardViewModel.PropertyChanged` so a user's change of a service toggle records itself into the active profile.

#### `Initialize()`

1. Ensures `UserDevices` and `UserSettings` collections exist.
2. Finds settings file via `FindSettingsFile()`.
3. Loads if found. Otherwise initializes with defaults (`LoadOrStartFresh`). Either way the HIDMaestro catalog then asks these settings for the imported presets each time it is built (`HMaestroProfileCatalog.UserProfilesProvider`), and pairing a PS Move stores the motion calibration it reads (`Ds3PairingService.CalibrationStore`).
4. Sets `SettingsFilePath`, clears dirty flag, then marks the settings dirty again when the load changed something that has to reach the file.
5. Listens to the user's edits of the lists the settings hold (`ListenToLists(true)`), so an edit counts with the engine stopped too. `OnListEdited` marks the settings dirty on `SoundPackageManager.ListEdited`, on `IconPackageManager.ListEdited`, and on the `RegistryChanged` event of `NfcTagRegistry`, `VoicePhraseRegistry`, `ChatCommandRegistry` and `HandheldButtonRegistry`. The `ButtonFreed` event of those four runs [`FreedButtonCleanup`](#freedbuttoncleanup-555) on the window's thread.

### File Discovery

Search order (all relative to `AppDomain.CurrentDomain.BaseDirectory`):
1. `PadForge.xml` (primary)
2. `Settings.xml` (fallback)
3. If neither exists, returns the `PadForge.xml` path, which the first save creates. `Initialize()` then loads no file and runs `LoadProfiles(null, null)` for the Default profile alone.

### Load

#### `LoadFromFile(string filePath)` (public)

1. Deserializes `SettingsFileData` from XML, then moves pre-4.x config array names to the new ones (`MigrateLegacySchema`) and folds gyro stamps a slot still carries onto its assigned devices' Gyro cards (`FoldCarriedGyroStamps`), since assignment, the only other fold, will not run for those devices again.
2. Populates `UserDevices` and `UserSettings` under `SyncRoot` locks.
3. **PadSetting linking**: finds PadSetting by checksum and clones it. Cloning is critical. Without it, devices sharing a checksum would share one object.
4. Purges only the empty legacy orphans: a UserSetting parked at `MapTo == -1` with no PadSetting (`IsEmptyLegacyOrphan`). A parked row that carries a PadSetting survives, because `ApplyProfile` parks unassigned devices that way (#404).
5. Calls `LoadOrMigrateSlotMappingSets()` and `LoadAppSettings()` (or, for a file without `AppSettings`, creates slots from the stored assignments), publishes the user-imported HIDMaestro profiles (`HMaestroProfileCatalog.Reload`), then `LoadPadSettings()`, `LoadProfiles()`, `LoadMacros()`, `MaskMappingSetsForUncreatedSlots()`, each pad's `RebuildLayerTabs` with the shift activators of its loaded set, and `EnsureMotionRowsForAllSlots()`. Beside its layer tabs, each pad reads the cards that hold parts of the set again (`ReloadMenus`, `ReloadRumbleAudio`, `ReloadSocd`, `ReloadKeepAwake`), and its mapping list when that was shown before. `LoadMacros` and the mask run after `LoadProfiles`, because until it applies the active profile's topology `SlotCreated` holds the Default profile's, and a macro or mapping set on a slot only the active profile owns would be dropped (discussions #467 and #375). A mapping list that is open on a layer the file does not have goes back to Base.
6. Runs `PeripheralSwitchMigration.Run` (#494), which turns the retired Chroma, LIGHTSYNC and Sensa switches into vendor-row assignments. When it changed anything, `Initialize()` and `Reload()` mark the file dirty after their own clear, so the result is saved once.

#### `LoadAppSettings(AppSettingsData)` (internal)

Pushes to SettingsViewModel: `AutoStartEngine`, `MinimizeToTray`, `CloseToTray`, `AlwaysShowTrayIcon`, the three update switches (#457, see [Updates Internals](updates-internals.md)), `StartMinimized`, `StartAtLogin`, `EnablePollingOnFocusLoss`, `PollingRateHz` (the default 1000 when the file has none, a file that stored the old `PollingRateMs` interval being converted on read), theme, language, input hiding, auto-profile switching, slot types, Extended/MIDI configs, DSU/web server settings. It also seeds the machine-scoped web controller custom layouts with `WebCustomLayoutStore.LoadFrom(appSettings.WebCustomLayoutsJson)` (#296), which `BuildAppSettings` writes back from `WebCustomLayoutStore.Json`.

The 5.3.0 additions to the same load, each tolerant of a file that predates it:

- `ChatCommands` goes to `ChatCommandRegistry.LoadRegistry` (#555). A null list registers the usual words. An empty list stays empty. `TwitchChatChannel`, `TwitchChatClaimApproval` (a `TwitchClaimApproval` by number, falling back to the streamer when the number is not a defined value) and `EnableTwitchChat` go to `DashboardViewModel`. See [Twitch Chat Internals](twitch-chat-internals.md).
- `LearnedKeyMaps` (Map Key Lights names per device model) go to `LearnedKeyMaps.LoadRegistry`, and `KeyboardProfileBackups` (what a keyboard's stored lighting profile held before PadForge wrote its colors, for the hand-back a run owes) to `KeyboardProfileBackups.LoadRegistry` (#557).
- `ScreenOverlays` go to `DashboardViewModel.LoadScreenOverlays` (#560), and each profile carries its own list (`ProfileData.ScreenOverlays`, read by `LoadScreenOverlays(active.ScreenOverlays)` and written by `SnapshotScreenOverlays()`).
- `KeyboardTakeovers` (keyboards and mice the user took from Windows for PadForge alone, #549) are filtered through `KeyboardTakeovers.IsValid` into `SettingsViewModel.KeyboardTakeovers`, then `KeyboardTakeovers.Apply` hands them to the device pass and the input hooks. `ResetToDefaults` keeps them, because a taken device stays on PadForge's WinUSB driver whatever the settings say, and keeps `KeyboardProfileBackups` for the same reason: each is the only copy of a lighting profile PadForge wrote over.
- `BatteryNotifyRepeatMinutes` and `BatteryNotifyFull` (both opt-in) go to `SettingsViewModel`.

The 6.0.0 additions: `Crosshairs` and `Magnifier` go to `DashboardViewModel.LoadCrosshairs` and `LoadMagnifier` (#585), and each profile carries its own (`ProfileData.Crosshairs` and `.Magnifier`, loaded for the active profile the same way). The Centering card's settings ride the PadSetting and load through `InputService.LoadCenteringSettings` (#588).

The 6.1.0 additions: the Automation level, read through `AutomationLevels.FromSaved` (a number no level has reads as Commands), goes in before `EnableAutomation`, so the host turns on at the level the file holds, and `EnablePlugins` and the plugins with the Test Controller's and Replay's settings go to `DashboardViewModel.LoadPluginSettings` (#600). The problem recorder's four settings go to `SettingsViewModel` and to `ProblemRecorder.Instance` (#600). `EnableTouchController` and `TouchControllerPadId` go to `DashboardViewModel`, the Touch Controller's settings to `LoadTouchController`, and its pads to `TouchControllerPads.Load` (#599). The device overlay switches, the Unmapped Device Overlay's kinds, `OverlayDurationSeconds` and `OverlayOutput` go to `DashboardViewModel` (#600, #623). Each profile carries the Touch Controller's switch and pad and every overlay setting as well (`ApplyProfile` step 11).

The per-device config load and save (`ApplyDeviceSlotConfigData`, `BuildDeviceSlotConfigData`) now carry `KeyLighting`, `LedStripCounts` and the `ScreenColor*` fields (#557, #559). Macro actions carry the Set Key Colors and Clear Key Colors fields (`KeyColorTargets`, `KeyColorStyle`, `KeyColorHold`, `KeyColorMs`, `KeyColorRest`, `KeyRestR/G/B`), the Profile Shortcut fields (`ProfileShortcutMode`, `ProfileShortcutName`, #561), `ScreenOverlayNumber` (#560) and the cursor clamp offsets. A lighting stand-in paste keeps the target device's `LedStripCounts` and carries key and group colors without the colors of single lights (`KeyLightingSettings.WithoutLights`), because a light's number names another light on another model.

The 7.0.0 additions: `LoadFromFile` hands the file's Remote Play lists over before `LoadAppSettings` runs, so a device that may not watch is refused from the first moment. `RemotePlayPcs` go to `WatchStore.Shared`, `RemotePlayDevices` and `RemotePlayPausedUntil` to `RemotePlaySessions.Shared`, and `RemotePlayMutedOutputs`, the outputs a crash left muted, to `MutedOutputs`. `LoadAppSettings` then sets `RemotePlayNewController`, `RemotePlayMute` and `EnableRemotePlay`, which belong to the PC and to no profile. A profile's web port goes through `TakeProfileWebPort`, and `DefaultProfileWebControllerPort` holds the Default profile's own while Remote Play keeps the address at another one. The per-device config carries `GameColorHoldSeconds` (#629), and a macro action `OpenMenuId` (#630).

**Critical load order**: `SlotCreated[]` and `SlotEnabled[]` must load BEFORE `OutputType`, because OutputType fires PropertyChanged which reads SlotCreated.

#### `LoadPadSettings(UserSetting[], PadSetting[])` (private)

For each slot (first device only), loads all tuning parameters into PadViewModel: deadzones, sensitivity curves, max ranges, center offsets, triggers, force feedback, audio rumble, and the raw-surface stick and trigger settings. The mapping rows come from `SlotMappingSets` through `InputService.RefreshMappingsToViewModel`, never from the per-device descriptor fields. Per-mapping deadzones are loaded with a default of 50 (centered, no effect) for mappings that lack a stored value.

#### `LoadMacros(MacroData[], bool keepSounds = false)` (internal)

Rebuilds each PadViewModel's macro list from `MacroData[]`, grouped by pad index. It stops every macro sound unless `keepSounds` is set, which `ApplyProfile` does while controllers close up after a deletion, so the sounds of the others play on.

### Touchpad custom-gesture plumbing (v3.3)

`SettingsService` doesn't own the live custom-gesture list. That lives on `InputService._activeTouchpadGestures`. Two callback hooks bridge the two services without a reverse reference:

- `TouchpadGesturesProvider` (`Func<TouchpadCustomGesture[]>`): SettingsService calls this at save time to get the current gestures. Returns null when there are none.
- `TouchpadGesturesApplier` (`Action<TouchpadCustomGesture[]>`): SettingsService calls this after a load to seed InputService's working list.

Startup order matters: `LoadFromFile` runs before `InputService.Start()` wires the applier, so the load path stashes loaded gestures in `_pendingTouchpadGesturesToApply`. The applier-setter property auto-flushes the pending slot on first assignment.

### Save

#### `Save()` (public)

Calls `SaveToFile(_settingsFilePath)`.

#### `SaveToFile(string filePath)` (public)

1. `UpdatePadSettingsFromViewModels()` pushes all ViewModel values to PadSettings. It also pushes the grids into the slot MappingSets and projects each slot's Base-layer rows, per-mapping deadzones included, into the assigned devices' PadSettings.
2. For every PadSetting, flushes the raw-surface / MIDI / KBM / VR mapping dictionaries and the `MappingDeadZones` / `MappingBidirectional` dictionaries to their serializable arrays, recomputes the checksum, and copies it onto the UserSetting.
3. Updates active profile snapshot via `UpdateActiveProfileSnapshot()`.
4. Collects devices, user settings, deduplicated pad settings (under locks), then pushes the grids into the slot MappingSets once more and collects `SlotMappingSets`, app settings, macros, profiles.
5. Serializes `SettingsFileData` into memory (`XmlSafeText.Serialize`), then `WriteWhole` writes the bytes to `PadForge.xml.tmp` in the same folder, flushes to disk and swaps it over the settings file with `File.Replace` (`File.Move` when the file does not exist yet). A swap that fails with an I/O or access error is retried up to `SwapTries` (5) times, `SwapRetryMs` (50) apart, because a scanner that just opened the new file holds it briefly. A folder that takes no new file, or a volume that cannot swap, gets the bytes written straight into the settings file. On a full disk the save fails instead and the settings file stays as it is. A serializer failure never touches the file (#53), and a process killed mid-write leaves the whole old file.
6. Hands `KeyboardProfileBackups` back as persisted (`KeyboardProfileBackups.Persisted`), which lets the lighting write those backups guard go out (#557).
7. Clears the dirty flag.

`Save()` and `SaveToFile()` return `true` when the file was written, and a failure shows in the status line. `SaveNow()` runs `Save()` and then raises `AutoSaved` at once, for state that must not wait for the 2 s quiet time (the only copy of a Bliss-Box adapter's picture, #469). `SaveCount` counts the writes, so a caller can tell a later write from its own.

**Note**: When a named profile is active, `BuildAppSettings()` stores the default profile's slot state (from `PendingDefaultSnapshot`), not the current runtime state. This prevents the named profile's topology from contaminating the default.

### MarkDirty and Autosave

#### `MarkDirty()` (public)

Sets `IsDirty = true` and, from any thread (off-thread callers are marshalled to the dispatcher), arms a 250 ms `DispatcherTimer` that is started once and deliberately never restarted. Autosave is two-tier (#331). Every 250 ms tick pushes ViewModel state into the PadSettings and slot MappingSets (`UpdatePadSettingsFromViewModels` + `PushUiExtraSourcesIntoSlotMappingSets`), so the engine sees an edit within about 250 ms with no serialization and no disk write. That push never creates a `MotionGyro` or `MotionAccel` row for a grid entry with no source and no `NoInherit` flag (discussion #446): an empty motion row switches that channel off, so only a row the user emptied reads as off. Once 2 s (`PersistQuietMs`) have passed since the last `MarkDirty`, the timer stops and the full `Save()` runs, raising `AutoSaved`. One save per editing burst (e.g., a slider drag) instead of one per adjustment.

### Reset and Reload

#### `ResetToDefaults()` (public)

Clears all SettingsManager collections, resets all ViewModels to defaults, clears profiles, marks dirty. Remote Play goes off and forgets the devices that may watch this PC, the pause and the PCs watched from here. The record of muted outputs stays, since an output comes off it only once its sound is on.

#### `Reload()` (public)

Reloads from disk, discarding unsaved changes.

### Profile Loading

#### `LoadProfiles(ProfileData[], AppSettingsData)` (internal)

1. Adds the built-in Default profile at the top.
2. Adds each saved profile with topology counts.
3. If a named profile was active at shutdown, restores its slot config and captures the default snapshot from XML (`PendingDefaultSnapshot`).

#### `UpdateActiveProfileSnapshot()` (internal)

Called during Save. If a named profile is active, updates its stored snapshot from current state (entries, PadSettings, MappingSets, topology, configs, macros, server and overlay settings). It never rewrites the identity members (`Id`, `Name`, `ExecutableNames`, `WorkshopSource`).

#### `UpdateTopologyCounts(ProfileListItem, bool[], int[])` (internal, static)

Counts Xbox/PlayStation/Nintendo/Extended/MIDI/KBM/VR slots and sets the topology label (e.g., "2x Xbox, 1x PlayStation").

### SettingsService All Public Methods

| Method | Signature | Description |
|--------|-----------|-------------|
| `Initialize` | `void Initialize()` | Finds settings file, loads, initializes collections |
| `LoadFromFile` | `void LoadFromFile(string filePath)` | Loads settings from XML |
| `Save` | `bool Save()` | Saves to active settings file. True when written |
| `SaveNow` | `bool SaveNow()` | `Save()` plus an immediate `AutoSaved` |
| `SaveToFile` | `bool SaveToFile(string filePath)` | Saves to specified XML file. True when written |
| `MarkDirty` | `void MarkDirty()` | Marks dirty, arms the 250 ms engine push, full save after 2 s quiet |
| `MarkViewStateDirty` | `void MarkViewStateDirty()` | Marks interface state changed, a card opened or folded (#574). Saved on the same timer, and an autosave that writes nothing else shows no saved message and no Unsaved Changes line |
| `MirrorOnly` | `void MirrorOnly(Action reload)` | Runs a reload that copies stored state into a view, such as a controller page's rows when the page opens. For the call's length a mark made on the calling thread is ignored. UI thread |
| `Reload` | `void Reload()` | Reloads from disk |
| `ResetToDefaults` | `void ResetToDefaults()` | Resets all settings to defaults |
| `ApplyDeviceSlotConfigsToSlot` | `void ApplyDeviceSlotConfigsToSlot(int slotIndex, DeviceSlotConfigData[] configs)` | Applies per-device slot config (lighting, adaptive triggers, audio) to a slot |
| `ApplyKbmConfigToSlot` | `void ApplyKbmConfigToSlot(int slotIndex, KbmSlotConfigData cfg)` | Applies the KB+M slot config (SOCD #205) |
| `ApplyExtendedConfigToSlot` | `void ApplyExtendedConfigToSlot(int slotIndex, ExtendedSlotConfigData cfg, VirtualControllerType copiedType, string copiedPreset)` | Applies a copied layout to a slot of the type it was copied on. A Nintendo slot keeps its preset's counts and takes only the direction of the [axes that count down](../features/virtual-controllers.md#axes-that-count-down). On another preset than `copiedPreset` the slot takes the direction the copied rows were made for, not the axis names |
| `ApplyMidiConfigToSlot` | `void ApplyMidiConfigToSlot(int slotIndex, MidiSlotConfigData cfg)` | Applies the MIDI slot config, all but the legacy output port |
| `CopySlotConfigsAcrossSlots` | `void CopySlotConfigsAcrossSlots(int srcSlot, int dstSlot)` | Copies per-slot configs that live on PadViewModel between two slots |
| `BuildDeviceConfigSnapshotForSlot` | `DeviceSlotConfigData[] BuildDeviceConfigSnapshotForSlot(int slotIndex)` | The read half of the per-device slot config, used by profile capture and Copy |
| `BuildExtendedConfigSnapshotForSlot` | `ExtendedSlotConfigData BuildExtendedConfigSnapshotForSlot(int slotIndex)` | Same for the layout of an Extended or a Nintendo slot. Null on any other type |
| `BuildMidiConfigSnapshotForSlot` | `MidiSlotConfigData BuildMidiConfigSnapshotForSlot(int slotIndex)` | Same for the MIDI slot config, without the legacy output port |
| `BuildKbmConfigSnapshotForSlot` | `KbmSlotConfigData BuildKbmConfigSnapshotForSlot(int slotIndex)` | Same for the KB+M slot config |
| `IsDeviceSlotConfigDataConfigured` | `static bool IsDeviceSlotConfigDataConfigured(DeviceSlotConfigData c)` | Whether a serialized per-device config differs from defaults, so untouched slots serialize nothing |
| `IsDeviceConfigConfigured` | `static bool IsDeviceConfigConfigured(DeviceSlotConfig c)` | The live-object form of the same test |
| `RefreshMappingSetsFromLegacy` | `static void RefreshMappingSetsFromLegacy()` | Re-merges legacy per-device mappings into the slot MappingSets and raises `AfterMappingSetsRefreshed` |
| `StripDeviceFromAllSlots` | `static void StripDeviceFromAllSlots(Guid instanceGuid)` | Removes one device's rows from every slot's MappingSet |
| `StripDeviceFromSlot` | `static void StripDeviceFromSlot(Guid instanceGuid, int slotIndex)` | The same for one slot, leaving the device's sources on its other slots. A key that reads the device is dropped too, and a key source left with no key goes with the device's sources. A row the strip empties is dropped, a motion row included. A motion row that was already empty (motion switched off), a `NoInherit` row, and a Custom row (whose removed sources become blank placeholders) stay. Any other empty row is dropped |
| `LoadMacroFromData` | `static MacroItem LoadMacroFromData(MacroData md, VirtualControllerType outputType, int? extendedButtonCount, string extendedProfileId = null)` | Builds a live `MacroItem` from its serialized form |
| `BuildMacroDataForMacro` | `static MacroData BuildMacroDataForMacro(MacroItem macro, int padIndex)` | The reverse |
| `BuildMacroAction` / `BuildActionData` | `static MacroAction BuildMacroAction(ActionData ad)` / `static ActionData BuildActionData(MacroAction a)` | The per-action halves of the same pair |
| `SerializeMacrosToClipboard` | `static string SerializeMacrosToClipboard(MacroData[] macros, IReadOnlyList<MenuDefinitionEntry> menus = null)` | Macro clipboard envelope writer. `menus` is the source slot's, of which it names the ones the macros open |
| `TryParseMacroClipboard` | `static MacroClipboardEnvelope TryParseMacroClipboard(string json)` | Reader. Returns null on anything unparseable |
| `GetUserProfileRows` | `IReadOnlyList<ImportedProfileRow> GetUserProfileRows()` | The imported-HIDMaestro-profile rows behind Manage Profiles, each with the `Problem` line of a profile HIDMaestro left out of the pickers |
| `AddUserProfile` | `string AddUserProfile(string extractedJson, out string problem)` | Imports a user profile from JSON, suffixing its id. Returns the stored id, or null with the reason in `problem` when `HMaestroProfileCatalog.CheckUserProfile` finds HIDMaestro would refuse it or it has no HID descriptor, in which case nothing is stored |
| `DescribeUserProfileProblem` | `internal static string DescribeUserProfileProblem(HMaestroProfileCatalog.UserProfileProblem problem)` | The Manage Profiles line for a problem: HIDMaestro's reason and JSON path, or the missing descriptor |
| `RemoveUserProfile` | `void RemoveUserProfile(string id)` | Removes a saved user profile |
| `ExportUserProfile` | `void ExportUserProfile(string id, string filePath)` | Exports a saved profile to a file |

### SettingsService All Events

| Event | Signature | Description |
|-------|-----------|-------------|
| `AutoSaved` | `event EventHandler AutoSaved` | Raised after autosave completes |

**Properties:**

| Property | Type | Description |
|----------|------|-------------|
| `SettingsFilePath` | `string` (get) | Full path to active settings file |
| `SaveCount` | `int` (get) | How many times a save has written a settings file |
| `IsDirty` | `bool` (get) | Whether unsaved changes exist |
| `MutedOutputs` | `MutedOutputs` (internal, get) | The outputs that are muted because somebody watches this PC, or that a crash left so. `PcMute` reads and writes it |
| `RemoteLink` | `RemoteLinkRuntime` (get) | The Remote Link identity and trust list loaded from and saved to `AppSettingsData` |
| `TouchpadGesturesProvider` / `TouchpadGesturesApplier` | `Func` / `Action` (get/set) | The custom-gesture bridge described above |
| `AfterMappingSetsRefreshed` | `static Action` (get/set) | Runs after `RefreshMappingSetsFromLegacy`. The constructor points it at the motion-row backfill |

---

## DeviceService

**File:** `PadForge.App/Services/DeviceService.cs`

Handles UI-triggered device management: assign/unassign, hiding toggles, device removal, create/delete virtual controller slots. Bridges DevicesViewModel commands to SettingsManager and SettingsService.

### DeviceService Constructor and Initialization

```csharp
public DeviceService(MainViewModel mainVm, SettingsService settingsService)
```

Stores MainViewModel and SettingsService references. MainWindow then has `InputService.SyncSlotToEngine` take `SlotStarting`.

#### `WireEvents()` (public)

Subscribes to DevicesViewModel events:

| Event | Handler |
|-------|---------|
| `ToggleSlotRequested` | `OnToggleSlot` |
| `RemoveDeviceRequested` | `OnRemoveDevice` |
| `DeviceHidingChanged` | `OnDeviceHidingChanged` |
| `ListHidingRequested` | `OnListHidingRequested`: Hide from List or Show in List (#611) sets `UserDevice.HiddenFromList` on each picked device and marks the settings dirty. The device's input is untouched |
| `BatchSlotRequested` | `OnBatchSlotRequested`: a batch chip on the Devices page (#611) puts every picked device on the slot or takes it off, each through `SetDeviceSlotAssignment` |

#### `UnwireEvents()` (public)

Unsubscribes every DevicesViewModel event `WireEvents` subscribed. MainWindow calls it once, while closing.

### Device Assignment

#### `AssignDeviceToSlot(Guid instanceGuid, int slotIndex)` (public)

Assigns a device to a slot. A Devices row's slot toggle and a Remote Link request come here through `SetDeviceSlotAssignment`, and so do a device dropped on a sidebar pill (`TryAssignDeviceFromSidebarDrop`) and a controller created for a device (`MainWindow.CreateController`). Returns at once for a slot out of range, a device with no row, or a slot the device is already on.
1. Flushes the grids' pending edits (`FlushPendingDeviceEdits`).
2. Auto-creates the slot if needed, seeding its category default profile (`GetDefaultProfileId`) and the slot's wire stamp (`StampNintendoWire`), as `CreateSlot` does. Raises `SlotStarting` for a new slot and for an existing one.
3. `SettingsManager.AssignDeviceToSlot()`, populates `ProductGuid`.
4. Creates a default `PadSetting` when none exists or the stored one is foreign to this device (`IsForeignPadSetting`, gamepads only, after stripping the device's rows from the slot). Otherwise fills the empty auto-map targets. A Bliss-Box port records the default it owes the slot (`BlissBoxRuntime.NoteOwedDefault`).
5. Folds the import stamps into the device: `WorkshopTuningApplier.ApplyToAssignedDevice` and `FoldDeviceStamps` ([below](#workshoptuningapplier-v41-9)).
6. Updates the row's assigned slots, runs `AutoEnableHidingDefaults()`, marks dirty, re-merges the slot MappingSets (`RefreshMappingSetsFromLegacy`), writes `Status_DeviceAssigned_Format` with the slot's display number, and raises `DeviceAssignmentChanged` and `DeviceHidingStateChanged`.

#### `OnToggleSlot(object sender, int slotIndex)` (private)

Toggles the selected device's assignment to a slot (multi-slot support) through `SetDeviceSlotAssignment`. An unassign removes the device's UserSetting for that slot, strips its rows and its per-device config from the slot, and turns its hiding and input consumption off when no slot is left (`UnassignFromSlot`).

#### `SetDeviceSlotAssignment(Guid instanceGuid, int slotIndex, bool assigned)` (public) -> `bool`

Sets one route without changing the selected device. A request that matches the current state is a no-op that returns true. Also the entry point for Remote Link assignment requests (`RemoteAssignmentService`). Returns whether the device's assignment now matches `assigned`.

#### `UnassignDevice(Guid instanceGuid)` (public)

Removes all slot assignments for a device, strips its rows from every slot's MappingSet and its per-device config from every pad at once, so an immediate reassign starts clean, turns its hiding and input consumption off, marks dirty, and raises `DeviceAssignmentChanged` and `DeviceHidingStateChanged`.

### Slot Management

#### `CreateSlot(VirtualControllerType controllerType = Xbox)` (public) -> `int`

Creates the next available slot:
1. Rejects the create up front when the type is already at its cap: when `SettingsManager.CanSlotTakeType(controllerType, slotType)` fails, it returns -1. Only VR is capped below the global slot count (`MaxVrSlots` = 1), and the gate lives in `SettingsManager` rather than at each UI entry point because a type *switch* from the sidebar or the controller page would otherwise mint a second VR slot.
2. Sets `OutputType` before `SlotCreated` (order matters for sidebar rebuild).
3. Sets `ProfileId = GetDefaultProfileId(controllerType)` so the profile picker shows a selection immediately, and stamps the slot's wire (`StampNintendoWire`), so the first live preset change reads as a change. Per-category defaults (`InputManager.Step5.VirtualDevices.cs`): Xbox gets `DefaultXboxProfileId` (`xbox-series-xs-bt`), PlayStation gets `DefaultPlayStationProfileId` (`dualsense-composite`, the only PlayStation persona carrying the speaker, the microphone and the channel 3/4 voice-coil haptics), Nintendo gets `DefaultNintendoProfileId` (`switch-pro`, one of the category's four profiles: `switch-pro`, `switch-pro-usb`, `switch2-pro-controller` and `switch2-pro-controller-composite`), Extended gets `DefaultRawProfileId`, the Custom entry (`padforge-custom`). MIDI, Keyboard + Mouse, and VR have no HIDMaestro catalog profile (null).
4. Raises `SlotStarting`, sets `SlotCreated` and `SlotEnabled`, appends the pad to its group's order list, marks dirty, raises `DeviceAssignmentChanged`, and returns the slot index (0–15) or -1 if full.

The `Nintendo` type (4.1.0, #246) is `VirtualControllerType.Nintendo = 5`: a console-family bucket like Xbox / PlayStation (own sidebar group, icon, fixed catalog profile) riding the Extended raw-HID data path. It has no Customize surface. The fixed group order across the sidebar and Home is Xbox / PlayStation / Nintendo / Extended / Keyboard + Mouse / MIDI / VR (`VirtualControllerGroups.InOrder`, with `Vr = 6` appended in 4.2.0), and Nintendo slots cap at `SettingsManager.MaxNintendoSlots` (all 16 pads, like the other HM groups).

#### `DeleteSlot(int slotIndex)` (public) -> `SlotDeletionInfo`

Clears `SlotCreated[slotIndex]`, resets `SlotEnabled[slotIndex]` to true (the default for the next occupant), removes the pad from its group's order list, clears its wire stamp, calls `padVm.ResetAllSettings()` and nulls `SelectedMappedDevice` to prevent stale leaks, then removes every UserSetting row mapped to this slot (a device's rows on other slots stay). Returns a `SlotDeletionInfo` record struct (`VirtualControllerType Type`, `int OldGroupPosition`) carrying the deleted slot's type and its pre-removal index in the matching group's order list. Both are captured before `SlotOrders.Remove` mutates the list so `InputService.OnSlotDeleted` can drive the bubble-down cascade without re-querying. `OldGroupPosition` is -1 when the slot wasn't in any order list.

#### `SetSlotEnabled(int slotIndex, bool enabled)` (public)

Raises `SlotStarting` when the slot goes on, then sets `SettingsManager.SlotEnabled[slotIndex]` and marks dirty.

### Device Hiding Toggle

#### `OnRemoveDevice(object sender, Guid instanceGuid)` (private)

Removes a device and all associated settings (`SettingsManager.RemoveDevice`) and its per-device config on every pad. A keyboard screen's choices go with its row, and a Bliss-Box port's go back to the defaults (`KeyboardScreenService.Forget`, `DreamcastScreenService.Forget`). The virtual controller slot persists empty. Writes `Status_DeviceRemoved` and raises `DeviceAssignmentChanged`.

#### `OnDeviceHidingChanged(object sender, Guid instanceGuid)` (private)

Handles the Devices row's toggles and fields: HidHide, ConsumeInput, ForceRawJoystickMode (turning it on cancels whatever the device's Bliss-Box port owed a slot), the idle disconnect minutes, Quick Charge and the gun calibration, which a connected GunCon 2 or IR-camera Wii Remote takes at once (#485). Writes state to UserDevice, marks dirty, raises `DeviceHidingStateChanged`.

#### `AutoEnableHidingDefaults(UserDevice, DeviceRowViewModel, Func<bool> hidHideAvailable = null)` (internal static)

Sets default hiding for newly assigned devices. Gamepads, joysticks, wheels, flight sticks and first-person controllers: auto-enables HidHide (if driver available). Keyboards/mice: does not auto-enable consumption (blocking the only keyboard/mouse would lock out Windows).

### DeviceService All Public Methods

| Method | Signature | Description |
|--------|-----------|-------------|
| `WireEvents` | `void WireEvents()` | Subscribes to DevicesViewModel events |
| `UnwireEvents` | `void UnwireEvents()` | Unsubscribes from events |
| `AssignDeviceToSlot` | `void AssignDeviceToSlot(Guid instanceGuid, int slotIndex)` | Assigns a device to a slot, creating the slot when needed |
| `UnassignDevice` | `void UnassignDevice(Guid instanceGuid)` | Removes all slot assignments |
| `SetDeviceSlotAssignment` | `bool SetDeviceSlotAssignment(Guid instanceGuid, int slotIndex, bool assigned)` | Sets or clears one slot route for a device. Returns whether the result matches the request |
| `CreateSlot` | `int CreateSlot(VirtualControllerType controllerType = Xbox)` | Creates next available slot |
| `DeleteSlot` | `SlotDeletionInfo DeleteSlot(int slotIndex)` | Deletes a slot, unassigns devices, returns deleted type + pre-removal group position |
| `SetSlotEnabled` | `void SetSlotEnabled(int slotIndex, bool enabled)` | Enables/disables a slot |
| `FillEmptyAutoMappingsForSlot` | `static void FillEmptyAutoMappingsForSlot(int padIndex, VirtualControllerType outputType, string profileId, Dictionary<Guid, ClearedRows> cleared = null, ExtendedSlotConfig layout = null)` | Fills in the auto-map rows a slot is missing. A row the user cleared stays empty (`cleared`, from `RowsTheUserCleared`), and `layout` names a numbered preset's raw rows. Snapshots the slot under `UserSettings.SyncRoot` and resolves devices outside it, because `FindDeviceByInstanceGuid` takes `UserDevices` and the reverse order is an ABBA deadlock with the disconnect and migration paths |
| `FillEmptyPresetMappingsForSlot` | `static bool FillEmptyPresetMappingsForSlot(int padIndex, string fromProfileId, string toProfileId)` | For a live change from one PlayStation preset to another, fills the empty fields of every device on the slot that the new preset's default maps and the outgoing preset's default leaves empty: the DualShock 3 Full's ten pressure rows, and the touchpad, Mic Mute and Edge rows a DualShock 3 preset withheld at assign. Returns whether it filled one, so the caller merges the slot's set only then |
| `AutoMapIdentifiedPort` | `static bool AutoMapIdentifiedPort(UserDevice ud, BlissBoxGamepadMap map, Func<int, (VirtualControllerType, string, ExtendedSlotConfig)> slotShape, out bool mapped)` | Completes what a Bliss-Box port, or a Wii Remote assigned without an extension, owes each slot it is assigned to (`UserSetting.BlissBoxOwed`), through the controller identified in a port read raw (`map`), or through SDL's mapping when `map` is null. An owed default fills the slot's empty fields (`MergeEmptyFrom`). An owed pressure request fills only the ten pressure fields. Neither touches a target the user bound, recorded or cleared while it was owed (`BlissBoxKeptTargets`). Returns whether anything owed changed, so the caller saves, and `mapped` says whether a slot's mapping changed |
| `PortHasOwedMapping` | `static bool PortHasOwedMapping(UserDevice ud)` | True when the port owes a slot it is assigned to anything, the slots `AutoMapIdentifiedPort` completes. Asked before the grids' pending edits are flushed |
| `NoteMappedFor` | `static bool NoteMappedFor(UserDevice ud, BlissBoxGamepadMap map)` | Notes on each of a port's assignments the controller its rows were made for (`UserSetting.BlissBoxMappedFor`), where the settings name none and no default is owed. Returns whether it noted one, so the caller saves |
| `KeepAuthoredRow` | `static bool KeepAuthoredRow(int slot, string layer, string target, string negTarget)` | The user bound, recorded or cleared a row of the slot, so whatever a Bliss-Box port still owes the slot leaves the row's targets alone. A shift layer's rows keep nothing. Returns whether a port's kept targets changed |
| `CancelOwedMappingForSlot` | `static bool CancelOwedMappingForSlot(int slot)` | The user replaced or cleared the slot's whole routing (Clear All, a paste, Copy From), so no port owes the slot anything after. Returns whether anything owed was dropped |
| `CancelOwedMappingForDevice` | `static bool CancelOwedMappingForDevice(Guid instanceGuid)` | Force Raw Joystick Mode went on for the device, so nothing its port owed is filled |
| `CancelOwedMapping` | `static bool CancelOwedMapping(UserSetting us)` | A paste or Copy From replaced one assignment's setting |

`SlotDeletionInfo` is a `public readonly record struct (VirtualControllerType Type, int OldGroupPosition)` declared beside the service.

### DeviceService All Events

| Event | Signature | Description |
|-------|-----------|-------------|
| `DeviceAssignmentChanged` | `event EventHandler DeviceAssignmentChanged` | Fired after assign/unassign, a device removal, and a slot created or deleted. MainWindow refreshes PadViewModel device info |
| `DeviceHidingStateChanged` | `event EventHandler DeviceHidingStateChanged` | Fired when hiding toggles change and after an assignment change. InputService re-applies device hiding |
| `SlotStarting` (internal) | `event Action<int> SlotStarting` | Raised with a slot's number right before the slot is made, gets a device or is switched on. `InputService.SyncSlotToEngine` gives the engine the slot's type, preset and settings before the engine can build its controller |

---

## RecorderService

**File:** `PadForge.App/Services/RecorderService.cs`
**Implements:** `IDisposable`

Handles input recording for mapping assignment. When the user clicks "Record", captures current state as a baseline, polls at 30 Hz for changes, and writes the detected input descriptor to the MappingItem.

### RecorderService Constructor

```csharp
public RecorderService(MainViewModel mainVm)
```

Stores reference to MainViewModel.

### Recording Flow

<div class="pf-flow" markdown>

1. **The user clicks Record**
2. `StartRecording(mapping, padIndex)`
3. Capture the baseline state per listened device (a clone of `CustomInputState`)
4. Start the 30 Hz `DispatcherTimer` (`PollTick`)
5. **`PollTick`**, each tick:
    1. Check the timeout (10 seconds)
    2. Read the current state (clone)
    3. Motion Gyro or Motion Accelerometer row: `DetectMotion` only → `CompleteRecordingWithDescriptor`
    4. Wait-for-release phase (if `neutralizeBaseline`)
    5. Touchpad click, then voice phrases → `CompleteRecordingWithDescriptor`. A microphone or Twitch Chat row prefers the phrase's or word's own button
    6. Check buttons (instant detection)
    7. Check POV hats (instant detection)
    8. Analog keys past the recording depth (#468) → `CompleteRecordingWithDescriptor`
    9. Touchpad gestures → `CompleteRecordingWithDescriptor`
    10. MIDI notes, CC and pitch bend → `CompleteRecordingWithDescriptor`
    11. Check axes (3-cycle hold confirmation)
6. **`CompleteRecording`**, on detection:
    1. Build the descriptor string ("Button 0", "Axis 1", "POV 0 Up")
    2. Auto-detect inversion based on movement direction and target type
    3. Call `mapping.LoadDescriptor(descriptor)`
    4. Raise the `RecordingCompleted` event

</div>

Two private completion paths exist. `CompleteRecording(MapType type, int index, string povDirection, bool axisPositive = false, Guid winningDevice = default)` builds a descriptor from a numbered input. `CompleteRecordingWithDescriptor(string descriptor, Guid winningDevice = default)` takes an already-shaped descriptor and is how the touchpad-click, voice-phrase, touchpad-gesture and MIDI families finish. Param recordings (Up / Down / Modifier) take every on/off input above, MIDI notes, encoder detents and CCs included, and skip MIDI pitch bend and the axis block. A button pressure row (discussion #476) skips every button-class capture (`_analogOnly`), so a press records the analog read. Its modifier and Up and Down fields are still buttons. A stick ring or a touchpad finger ring is a key too, and it is picked from the list, because a recording sees a push to the rim as its axis.

#### `StartRecording(MappingItem mapping, int padIndex, bool negRecording = false)` (public)

Cancels any existing recording, captures a baseline `CustomInputState` for each online device it listens to, sets `mapping.IsRecording = true`, starts the 30 Hz timer, and writes `Status_RecordingPrompt_Format` to the status line.
- `negRecording`: records the negative direction of a bidirectional axis.
- The recorder listens to every device assigned to the slot, and the first to fire wins, unless `ListenOnly` names one device: a click on a cell of the mappings list sets it to the device of the cell's column, the recording that starts next takes it, and it is empty again after.
- With no listened device online, recording does not start: the status line shows `Status_NoDeviceToRecord`, `RecordingRefused` carries the slot and the line for the line under the controller's picture (#574), and `RecordingTimedOut` fires.
- `StartFollowUpRecording(mapping, padIndex, negRecording)` starts the recording a completed one prompts for, the other half of an axis. It listens to the devices the recording before it listened to, and waits for all buttons, POVs, held MIDI notes and pressed analog keys to return to neutral before detecting (`neutralizeBaseline`).
- Each public starter hands its param target to `StartRecordingInternal`: `None`, or the Up, Down or Modifier field for `StartRecordingExtraSourceParam`. `StartRecordingInternal` sets it after canceling the previous recording, because `CancelRecording` clears it. A starter that set it first lost it whenever another row was still recording, and the Ramp, Incremental or Invert On Hold key landed in the source's own descriptor.

#### Motion rows (#475)

`StartRecordingInternal` sets `_motionKind` from the target, 1 for `MotionGyro` and 2 for `MotionAccel`, unless a param field is being recorded, because a modifier is a button. With a motion kind and no active device carrying that sensor (`HasGyro` / `HasGyroAux`, `HasAccel` / `HasAccelAux`), recording does not start: the status line shows `Status_NoMotionSensorToRecord_Format`, `RecordingRefused` carries it, and `RecordingTimedOut` fires. Otherwise the prompt is `Status_RecordingMotionPrompt_Format`, and each tick runs `DetectMotion` and nothing else for each device.

A gyro records once its rate moves 1.5 rad/s (`MotionRecordGyroRadPerSec`, about 86°/s) from the reading at the start, the accelerometer's rule, so a pad that rests off zero records only when it turns: a DualShock 3's yaw rests near 2.7 rad/s on PadForge's own path. An accelerometer records once its vector moves half a g from the baseline (`MotionRecordAccelMs2`). The aux sensor wins when it moved more, recording `Motion Gyro L` or `Motion Accel L`. An accelerometer whose baseline has no reading, under half a g, takes its first reading as the baseline instead of counting it as a shake (`AccelReferenceMissing`): a device that had just connected, or a Nunchuk plugged in mid-recording.

The Motion Pitch, Yaw and Roll rows record like stick axis rows: `IsButtonLikeRecordingTarget` is false for them, and `ShouldAutoInvert` gives them the stick-axis rule.

#### Halves

A centered axis recorded for a press is stored as the half the user pushed, the `H` prefix (`RecordsAHalf`): on a button-like row, and on a trigger, a one-way Extended axis or one of the ten button pressure rows whose source is a Toggle or Rapid Trigger, which reads the pull as pressed past a threshold. A Direct source there keeps the full axis, and so does any axis that rests at zero (`InputManager.AxisRestsAtZero`: a gamepad trigger, a slider, a VR trigger or grip). A mouse's positive direction keeps the full axis and its negative direction takes the half (#200). Without the half, a stick at rest sits on the press threshold's center line and reads pressed with nothing touched.

#### Press recording (#566)

`StartRecordingPress` starts a freeform session (`StartRecordingFreeform` with a no-op callback) and sets `_pressMode`. Detection then routes through `PressLeg` instead of writing a descriptor. The first input is stored with `PressInput` and the baselines are re-taken with it held, so only an input that goes down after it counts. The first input moving further or coming back is not a second. A second input ends the recording through `FinishPress`, giving `RecordedPress` with both. The first alone ends it when it is let go (`PressFirstHeld` reads it as held above 0.35, the keyboard's release level) or when the 10 second timeout passes with a first input recorded.

`PressDescriptor` records an axis as the half pushed toward, with the mapping row's rule (`RecordsAHalf`, the `I` and `H` prefixes). `PressInput` turns a gamepad's input into its device-free position name (`Gamepad ButtonA`, through `SourceCoercion.GamepadAliasTable`) with an empty device, so a control works on any controller on the slot. A device that places the family its own way (a Bliss-Box port), a raw-mode gamepad and any other device keep the input and the device. Touchpad gestures record only when `takesGestures` is set (Opens With), because the keyboard holds the touchpad at rest. See [On-Screen Keyboard Internals](on-screen-keyboard-internals.md).

The Twitch Chat row records its Any Command (0) with the word's own button the same way the Microphone row does (#555). See [Twitch Chat Internals](twitch-chat-internals.md).

#### `CancelRecording()` (public)

Stops the timer, clears all recording state, sets `IsRecording = false`.

### Detection Algorithm

| Input type | Detection | Details |
|------------|-----------|---------|
| **Buttons** | Instant | Any button transitioning from unpressed to pressed |
| **POV hats** | Instant | Any POV transitioning from centered (-1) to a direction (8 sectors, 45 degrees each) |
| **Axes** | 3-cycle hold | Threshold: 16384 units (~25% of 65535 range). Largest absolute delta across axes and sliders wins. **Mouse exception**: instant accept (deltas return to center), and the wheel's axis counts from a quarter of its way from rest (`WheelPercent`), because one notch moves it 15,360 units |

**Auto-inversion**: `ShouldAutoInvert(MappingItem mapping, bool axisPositive, bool negRecording)` decides the "I" prefix. Rules, in evaluation order:

| Target | Result |
|--------|--------|
| Named stick axes (`LeftThumbAxisX/Y`, `RightThumbAxisX/Y`) | `negRecording ? axisPositive : !axisPositive` |
| `MotionPitch`, `MotionYaw`, `MotionRoll` (#475) | Same rule as the stick axes |
| `RawAxis*` on a row that has a negative direction | Same rule as the stick axes |
| KBM axes (`KbmMouse*`, `KbmScroll*`) | Never inverts. The screen convention is already correct |
| `LeftTrigger` / `RightTrigger` | Inverts when the axis value decreased |
| `RawAxis*` unidirectional, and every other target | Inverts when the user pushed negative |

KBM is checked before the triggers, so a KBM row never falls through to the trigger rule.

**Constants:**

| Constant | Value | Description |
|----------|-------|-------------|
| `PollIntervalMs` | 33 | ~30 Hz poll rate |
| `TimeoutSeconds` | 10 | Recording auto-cancels after this |
| `AxisThreshold` | 16384 | ~25% of full range |
| `WheelPercent` | 25 | A mouse wheel's own threshold, a little over half a notch. A turn toward the user recorded on a button row also takes this value as its deadzone, unless the deadzone was changed from 50 |
| `AxisHoldCycles` | 3 | Cycles axis must be held |
| `MotionRecordGyroRadPerSec` | 1.5 | Change in gyro rate from the reading at the start that records a Motion Gyro row (#475) |
| `MotionRecordAccelMs2` | 0.5 × 9.80665 | Accelerometer change from the baseline that records a Motion Accelerometer row (#475) |
| `AnalogKeyRecordDepth` | 0.5 | Analog key travel that records (#468) |
| `MidiPitchThreshold` | 6000 | Minimum pitch-bend delta |
| `RecordedKnobs.Threshold` | 10 | How far a MIDI CC moves (0 to 127) before it is taken |
| `RecordedKnobs.StepBand` | 16 | An endless encoder's steps lie this near 64 |
| `RecordedKnobs.SlowStep` | 3 | The largest step of an endless encoder turned slowly |
| `RecordedKnobs.RestLooks` | 9 | Looks without a change after which a CC is at rest, 300 ms at one every 33 |

`RecordedKnobs` tells a fader or a knob with ends from an endless encoder, for this recorder and the macro recorder. Both send values near 64. A CC that leaves the band, meets 64 or has come more than the threshold when it stops has ends, and is recorded as the CC. A pulse on a value that stands still, or a small step the CC stopped on, is recorded as its Up or Down.

### RecorderService All Public Methods

| Method | Signature | Description |
|--------|-----------|-------------|
| `StartRecording` | `void StartRecording(MappingItem mapping, int padIndex, bool negRecording = false)` | Starts input recording for a mapping row's primary source |
| `StartFollowUpRecording` | `void StartFollowUpRecording(MappingItem mapping, int padIndex, bool negRecording = false)` | The other half of an axis after a completed recording, on the same devices, after the held input is let go |
| `StartRecordingExtraSource` | `void StartRecordingExtraSource(MappingItem parent, MappingSourceItem extraSource, int padIndex, bool neutralizeBaseline = false, bool negRecording = false)` | Cross-device recording for a multi-source ExtraSource row. First device to fire wins |
| `StartRecordingExtraSourceParam` | `void StartRecordingExtraSourceParam(MappingItem parent, MappingSourceItem extraSource, int padIndex, ParamTarget target, bool followUp = false)` | Records an on/off input into an ExtraSource's Up / Down / Modifier param field (`followUp` for the Down key a completed Up key prompts for, on the Up key's devices): a button, a hat direction, a touchpad gesture, an analog key, or a MIDI note, encoder detent or CC. A param never records an axis or pitch bend: the param gate sits after the MIDI blocks and before the axis sweep, and the pitch-bend capture runs for a mapping row alone |
| `StartRecordingFreeform` | `void StartRecordingFreeform(int padIndex, Action<string, string> onComplete)` | Recording that delivers `(deviceGuid, descriptor)` to a callback without writing a MappingItem (shift activator dialog) |
| `StartRecordingPress` | `void StartRecordingPress(int padIndex, Action<RecordedPress> onComplete, bool takesGestures = false)` | Records one press, or a held pair, for an On-Screen Keyboard control or its Opens With (#566). See [Press recording](#press-recording-566) |
| `CancelRecording` | `void CancelRecording()` | Cancels without assigning |
| `Dispose` | `void Dispose()` | Cancels recording, disposes resources |

**Properties and nested types:**

| Member | Type | Description |
|--------|------|-------------|
| `IsRecording` | `bool` (get) | True while a mapping or freeform recording is active |
| `ListenOnly` | `Guid` (internal get/set) | The one device the next mapping recording listens to, or empty for every device of the slot |
| `ParamTarget` | `public enum { None, Up, Down, Modifier }` | Which param field `StartRecordingExtraSourceParam` writes |
| `RecordedPress` | `public readonly record struct (string Descriptor, string DeviceGuid, string AndDescriptor, string AndDeviceGuid)` | One press recording's result. `DeviceGuid` is `""` for every controller on the slot |

### RecorderService All Events

| Event | Signature | Description |
|-------|-----------|-------------|
| `RecordingCompleted` | `event EventHandler<RecordingResult> RecordingCompleted` | Raised on successful detection |
| `RecordingTimedOut` | `event EventHandler RecordingTimedOut` | Raised after 10 second timeout, and after a refused start |
| `RecordingRefused` | `event Action<int, string> RecordingRefused` | Raised when a mapping row's recording cannot start, with the slot's index and the status line's reason: no device of the slot is connected, or none has the motion sensor a motion row records. The line under the controller's picture shows it (#574). Raised before `RecordingTimedOut` |
| `RecordingCanceled` | `event EventHandler RecordingCanceled` | Raised when a cancel drops a freeform or press recording's callback unanswered: the user's stop, a timeout, or another recording starting. A record button waiting on that callback (a keyboard row, #566) leaves its Recording state here |

**RecordingResult fields:** `Mapping` (`MappingItem`), `ExtraSource` (`MappingSourceItem`, non-null when the recording targeted an extra source), `Descriptor` (`string`), `Type` (`MapType`), `IsParamRecording` (`bool`, true when only an Up / Down / Modifier param field was updated).

`Dispose()` cancels any live recording, then marks the service disposed.

---

## ForegroundMonitorService

**File:** `PadForge.App/Services/ForegroundMonitorService.cs`

Monitors the foreground window and fires an event when the foreground process matches a profile's executable list. Not a standalone timer. Called at 30 Hz from InputService's UI timer tick.

### How It Works

#### `CheckForegroundWindow()` (public)

Called at 30 Hz by `UiTimer_Tick`:

1. Bails if `EnableAutoProfileSwitching` is false, if `SettingsManager.ExternalProfilePinActive` is set (a script holds the profile, #366), or if no profiles exist.
2. Gets the foreground window handle via `GetForegroundWindow()`, its process ID, and the image path through `ProcessImage.PathOf`: `QueryFullProcessImageNameW` on a limited-query handle, the access Windows grants for a protected process, where `MainModule` needs memory-read access such a process refuses. The (hwnd, pid) pair is cached, so the same window costs no query, and a failed query is cached as null.
3. Skips if exe path unchanged (`_lastExePath` deduplication).
4. Matches against all profiles' `ExecutableNames` (pipe-separated full paths, case-insensitive).
5. Fires `ProfileSwitchRequired` only when the matched profile changes (`_lastMatchedProfileId`). Null signals reversion to default. While a manual override is active, a match on the overridden profile returns without firing, and a match on anything else clears the override first.

### ForegroundMonitorService All Public Methods

| Method | Signature | Description |
|--------|-----------|-------------|
| `CheckForegroundWindow` | `void CheckForegroundWindow()` | Polls foreground window and fires event on profile change |
| `SetManualOverride` | `void SetManualOverride(string currentProfileId)` | Sets the manual-override flag so auto-switching won't re-trigger the profile the user just overrode. Called only through `InputService.NoteManualProfileSwitch` |
| `InvalidateCache` | `void InvalidateCache()` | Drops `_lastExePath` and `_lastMatchedProfileId` so the next tick re-evaluates the current foreground window from scratch |
| `ReadInFront` | `static (string ExePath, string ProfileId) ReadInFront()` | The program in front now and the profile whose list names it, read fresh for the Profiles page's "In front now" line once a second, since `CheckForegroundWindow` reads nothing while an external pin holds or no profile exists. A null path is a foreground nothing could be read of |

**Properties:**

| Property | Type | Description |
|----------|------|-------------|
| `ManualOverrideActive` | `bool` (get) | True while a manual override suppresses re-triggering the overridden profile |
| `LastForegroundExePath` | `string` (get) | Last foreground exe path observed. Only updated on a tick that gets past the bails in step 1, so the Profiles page reads `ReadInFront` instead |
| `LastMatchedProfileId` | `string` (get) | Profile id the last foreground exe matched, or null |

### ForegroundMonitorService All Events

| Event | Signature | Description |
|-------|-----------|-------------|
| `ProfileSwitchRequired` | `event Action<string> ProfileSwitchRequired` | Fired with profile ID (or null for default) when foreground process matches a different profile |

### The manual-switch funnel

Five lanes switch the profile by hand, and all five call `InputService.NoteManualProfileSwitch()` before the switch, so the recorded override id is the pre-switch active profile:

| Lane | Call site |
|------|-----------|
| The title bar's profile switcher | `MainWindow.ActivateProfileFromSwitcher` |
| Profiles page Load button | `MainWindow.OnLoadProfile` |
| Revert to Default | `MainWindow.OnRevertToDefault` |
| A profile from Get Profiles applied at once | `MainWindow.AddWorkshopProfile` with `applyAfter` |
| Controller shortcut | `InputService.UiTimer_Tick`, when the engine sets `PendingProfileSwitchIsManual` |

`NoteManualProfileSwitch` does two things: `_foregroundMonitor.SetManualOverride(SettingsManager.ActiveProfileId)` records the override, and `SettingsManager.ExternalProfilePinActive = false` releases a hold an external script placed over the pipe (#366). The user outranks the script. The shortcut lane no longer calls `SetManualOverride` directly, and `PadForge.Tests/ExternalControlTests.cs` pins that: `EveryManualSwitchLaneGoesThroughThatChokePoint` reads the switcher, Load, Revert and shortcut call sites and asserts the tick body carries no direct `SetManualOverride`. The Get Profiles lane is not in that test. Until it was funneled here, a controller shortcut switched the profile while the script's pin stayed set, so the foreground monitor stayed suppressed and the tooltip's promise that switching by hand releases the hold was false on that lane. When Automation goes off, `AutomationHost.TurnedOff` calls `InputService.ReleaseExternalPin` (#600), which clears the pin and the monitor's cache, since no program can release the hold any more.

---

## App-Side Services and Helpers (3.6.0)

These do not live in `PadForge.App/Services/` (except `NfcReaderService`) and do not run on the WPF dispatcher. The two speaker/haptic services and `NfcReaderService` reconcile off slot assignments like `AudioPassthroughService`. `WinScard` is a pure P/Invoke surface.

Thread ownership varies, so read it per service rather than assuming:

| Service | Owns |
|---------|------|
| `HapticToneService` | A 3 s reconcile `Timer` plus a stream thread per sink |
| `WiiSpeakerService` | A 3 s reconcile `Timer` plus a stream thread per sink |
| `RumbleAudioService` | A 5 s reconcile `Timer` plus one WASAPI render thread per endpoint |
| `SwitchHomeLedSetter` | One lazy background worker (`SwitchHomeLed`) that owns every `SDL_SetJoystickLED` call |
| `NfcReaderService` | One blocking PC/SC monitor thread |
| `TouchpadPulseService` | Nothing. It is a `ConcurrentDictionary` of pulse cells whose expiry is computed at read time |
| `BluetoothLinkHelper` | Nothing, but it is not stateless: a static per-device debounce dictionary and a static pending devnode re-enable set |
| `WinScard` | Nothing |
| `FlydigiApexService` | A 1 s sweep `Timer` while any pad is listed, pool-thread opens, and one `FlydigiApex` writer thread per session |

The Engine-side pieces these lean on (the `Haptics/` encoders and reducers, `ConsumerControlWrapper`, `ConsumerUsageTable`, `IdleInputDetector`) are documented on [Engine Library](engine-library.md), not here.

### HapticToneService

**Files:** `PadForge.App/Common/Input/HapticToneService.cs`, `HapticToneService.Triton.cs`
**Namespace:** `PadForge.Common.Input`
**Type:** `internal static partial`

Turns macro sounds into HD-haptic tones on controllers whose haptics are LRAs (issue #147). Covers Nintendo Joy-Con and Pro (HD Rumble, report `0x10`), the Steam Controller 2015 (`0x8F` feature square wave), the Steam Deck, and SInput pads (#584, every ID SDL's SInput driver opens, `SInputControllerIdentity.IsSInput`). A Flydigi Apex 6 Pro (#586) is a family too, by the pad's own answer (`FlydigiApexService.HasVoiceCoils`), since the plain Apex 6 shares its IDs: its grips are voice coils that take samples, so the mix plays there as samples and is not reduced to a tone. A Steam Controller 2026 (#381) takes samples too, on every connection: one stream to its grips carries a virtual DualSense's haptics, the game's rumble and trigger effects, and PadForge's own sounds. That half of the service is on [Steam Controller Haptics Internals](steam-controller-haptics-internals.md). One that refuses samples plays tones by the `0x83` LFO-tone output report. On every other pad each rumble tick reduces the macro mix to one `(dominant frequency, amplitude)` pair via `HapticToneReducer` and encodes it per family through `HapticToneEncoder`. An SInput pad's tone is a type 1 frequency and amplitude frame in output report `0x03` (SINPUT-LIB-HID `sinput_lib_protocol.c`), which SDL's SInput driver never sends. The pad holds the last frame, so the sink writes when the tone changes and one all-zero frame when the cue ends, and sends a held tone again every 50 ms (`SInputRefreshMs`), because SDL's own type 2 rumble write replaces the frame whenever a game changes its rumble. A touchpad pulse holds its frame 20 ms (`SInputPulseMs`) at 160 Hz. The Apex 6 Pro's lane low-passes the 8 kHz mix at 400 Hz (`FlydigiLowPassHz`), averages each millisecond's eight frames into one signed-byte grip sample (`FlydigiSample`), and hands them to the pad's session, which owns every write to the pad, so nothing is written through the sink's own handle. When the sink stops, the grips go back to the pad's own rumble.

A pad with more than one actuator still plays that single mono tone. The combined Joy-Con pair is the exception since #223: its sink opens both children and drives both coils, routing the tone by the slot's active body motor (left motor → left coil, right motor → right, both or neither commanded → both coils), with each side staying hot for 300 ms after its motor drops so packet-rate rumble flapping doesn't strobe the audio.

Structurally the Valve/Nintendo analogue of the Sony speaker path: a controller assigned to a slot becomes an output sink whose `MacroMixer` is returned to `SoundMacroService`, so a macro `PlaySound` fans out to it with no macro-layer change. Family detection (`FamilyOf`) mirrors the bundled SDL's `controller_list.h` VID/PID table rather than a hand-picked PID list. Switch 2 is deliberately excluded (no reference plays an audible tone on its actuator).

Reconciled from `InputService.Start()`: `EnsureStarted()` starts a 3 s self-healing reconcile timer that builds and tears down sinks off the current slot assignments. `Reconcile()` runs once at start only when some device already has `AudioPassthroughEnabled`, so the audio threads stay off for users who never turn a mirror on. `EnsureStarted()` also subscribes `NfcTagRegistry.ControllerTagDetected`, and the handler re-asserts enable-vibration on every live gen-1 Joy-Con sink after a tag read, because the read leaves the controller's rumble disabled. `Shutdown()` unsubscribes it. Also carries a Remote Link lane (#138 x #147): `ApplyRemoteTone()` drives a device's tone from a paired peer's shipped `(freq, amp)` frame.

| Member | Signature | Description |
|--------|-----------|-------------|
| `DeviceHasHaptics` | `bool DeviceHasHaptics(UserDevice)` | Gates the controller page's Audio card, and through `TouchpadPulseService.DeviceHasSwipePulse` the Touchpad card's Swipe Haptics and Click Haptics. True for a Joy-Con (L / R / combined pair), Switch Pro, Steam Controller 2015, Steam Deck, Steam Controller 2026 (Triton), SInput or Flydigi Apex 6 Pro family device |
| `EnsureStarted` | `void EnsureStarted()` | Starts the periodic reconcile. Idempotent |
| `Reconcile` | `void Reconcile()` | Rebuilds the sink set from current slot assignments |
| `GetSlotSinkMixers` | `List<MixingSampleProvider> GetSlotSinkMixers(int slot, Guid? deviceFilter = null)` | Live macro-sink mixers for `SoundMacroService` |
| `TriggerTestTone` | `bool TriggerTestTone(Guid deviceGuid, float freqHz = 880f, int durationMs = 350)` | Plays a fixed test tone by device GUID, bypassing the mixer/reducer |
| `QueueTouchpadPulse` | `void QueueTouchpadPulse(Guid deviceGuid, int padIdx, float amplitude)` | (4.1.0, #219) Queues one touchpad swipe-haptic tick for the device's pad-side actuator (pad 0 = left, pad 1 = right). Called from the polling thread. The sink's stream thread drains and sends the family-specific one-shot, so pulse writes never interleave with tone writes on the same handle |
| `QueueTouchpadClick` | `void QueueTouchpadClick(Guid deviceGuid, int padIdx, float amplitude)` | (#622) Queues one touchpad click, when a pad goes down or comes up, for the same lane. The stream thread drains it ahead of the ticks: a Steam Controller 2026 plays its own 0x82 click on that pad, beside a stream that plays in the grips, and every other family the pulse its ticks use. A click skips the 40 ms tick cap, and its send holds the next tick back by that cap |
| `ApplyRemoteTone` | `void ApplyRemoteTone(UserDevice, float toneHz, float amplitude)` | Remote Link owner lane. Drives a local device's tone from a peer's frame |
| `SubmitPersonaHaptics` | `void SubmitPersonaHaptics(int slot, ReadOnlySpan<byte> pcm, int stride, int lOff, int rOff)` | Feeds interleaved PCM from the USB persona audio lane into the mixers of the slot's sinks |
| `SubmitGripHaptics` | `void SubmitGripHaptics(int slot, ReadOnlySpan<byte> pcm, int stride, int lOff, int rOff)` | (7.1.0, #381) The same samples for the slot's Steam Controllers whose grips play them. Copies them into each pad's ring and wakes its thread, with no lock of the service |
| `HasSampledGrips` | `bool HasSampledGrips(UserDevice)` | (7.1.0) A Steam Controller 2026 of this PC. Gates its own rows on the controller page |
| `TriggerPadOf` | `ITriggerEffectPad TriggerPadOf(Guid device)` | (7.1.0) The pad's grips as a pad that plays a DualSense's trigger effects, while they do, or null |
| `OnPolled` | `void OnPolled(UserDevice, CustomInputState)` | (7.1.0) The triggers' positions, from the polling thread, for the effects that depend on them |
| `Shutdown` | `void Shutdown()` | Tears down every sink |

**Provider seams**, all `public static` settable delegates cleared with the rest at engine stop:

| Seam | Signature | Purpose |
|------|-----------|---------|
| `ToneFilterProvider` | `Func<int, Guid, (int Mode, int LimitHz)>` | Per-(slot, device) tone filter. Modes are `ToneFilterOff` = 0, `ToneFilterCut` = 1, `ToneFilterFold` = 2 |
| `PersonaHapticsProvider` | `Func<int, Guid, bool, (bool Enabled, int GainPct)>` | Whether the USB-persona haptic lane is on for that pad, and at what gain. The third argument says whether this pad plays it unless told not to, as a Steam Controller 2026 does |
| `TritonLowPassProvider` | `Func<int, Guid, int>` | Sound Cutoff in Hz: where PadForge's own sounds end on a Steam Controller 2026 |
| `TritonGripSettingsProvider` | `Func<int, Guid, TritonGripSettings>` | (7.1.0) What else is set for its grips: Haptics Cutoff, Steady Rumble and Trigger Effect Strength |
| `SlotRumbleActiveProvider` | `Func<int, (bool Left, bool Right)>` | The slot's merged body-motor state, read from `FinalVibrationStates`, that routes the Joy-Con pair's tone to a side |

**Internal seams**, split out so the pure rules are unit-testable without a device:

| Member | Value or signature |
|--------|--------------------|
| `PairSideHoldMs` | `const int` = 300 |
| `ResolvePairSides` | `(bool Left, bool Right) ResolvePairSides(bool leftActive, bool rightActive, long nowMs, ref long leftLastMs, ref long rightLastMs, int holdMs = PairSideHoldMs)` |
| `ApplyToneFilter` | `(float ToneHz, float Amp) ApplyToneFilter(int mode, int limitHz, float toneHz, float amp, ref float lastPassHz, ref bool aboveLatch)` |
| `SelectPairChildPaths` | `(string PrimaryPath, string SecondPath, bool PrimaryIsRight) SelectPairChildPaths(string leftPath, string rightPath)` |
| `FirstUnclaimed` | `string FirstUnclaimed(List<string> candidates, HashSet<string> claimed)` |
| `FindHidPath` / `FindHidPaths` | `string FindHidPath(ushort vid, ushort pid)` / `List<string> FindHidPaths(ushort vid, ushort pid)` |
| `ExtractStereoPairs` | `int ExtractStereoPairs(ReadOnlySpan<byte> pcm, int stride, int lOff, int rOff, ref byte[] scratch)` |
| `GetOrCreateEngageCell` / `HoldEngaged` | The per-(slot, device) mirror engage cell and its release-hold rule |
| `RendersPersonaHaptics` | `bool RendersPersonaHaptics(int slot, Guid device)`. True while the device's sink on the slot plays the slot's persona haptics. Read lock-free from a snapshot `RecomputePersonaMask` rebuilds with `_personaSlotMask`, so the haptics-as-rumble layer (`PersonaHapticRumble`, #522) skips that pad |
| `BuildJoyConRumblePacket` | `byte[] BuildJoyConRumblePacket(byte timer, byte[] left4, byte[] right4, int outLen)` |

**Idle drain seams** (#371): `IdleDrainKeepMs` = 15, `IdleDrainMaxBlocks` = 5, and `IdleCatchUpDrain(Func<double> deepestBufferedMs, Func<bool> drainBlockHasContent)`, which holds the idle catch-up drain to one tick of depth. The seams of a Steam Controller 2026's grips are on [Steam Controller Haptics Internals](steam-controller-haptics-internals.md).

### TouchpadPulseService

**File:** `PadForge.App/Common/Input/TouchpadPulseService.cs`
**Namespace:** `PadForge.Common.Input`
**Type:** `internal static`

Sony-side delivery for touchpad swipe-haptic ticks (4.1.0, discussion #219) and touchpad clicks (#622). A tick from the Engine's `SwipeHapticsEvaluator` raises a short-lived pulse level per `(slot, device)`, and `InputService`'s per-device rumble provider mixes the level into the DS4 / DualSense rumble bytes via max(), the same idiom audio-bass rumble uses, so the effects dispatcher stays the sole rumble writer and a pulse coexists with live game rumble instead of replacing it. Burst shape: hold the intensity for `PulseDurationMs` = 80 ms, then drop to zero (DS4MapperTest's DS4 haptic burst duration). Repeated ticks re-arm the window, overlapping ticks max-combine, and 80 ms guarantees the dispatcher's 33 ms tick samples the pulse at least twice (on, then off). The Steam Controller family does NOT come through here. Its ticks and clicks ride `HapticToneService.QueueTouchpadPulse` and `QueueTouchpadClick`, per-side actuator commands.

| Member | Signature | Description |
|--------|-----------|-------------|
| `PulseDurationMs` | `const int` = 80 | Pulse hold time in ms (DS4MapperTest `HAPTICS_DURATION_DEFAULT`) |
| `IsSonyRumblePad` | `bool IsSonyRumblePad(UserDevice)` | The Sony pads the effects dispatcher is the sole rumble writer for. Mirrors the exact PID set of the SDL-rumble skip in `InputManager.Step2.ApplyForceFeedback` |
| `DeviceHasSwipePulse` | `bool DeviceHasSwipePulse(UserDevice)` | Gates the Touchpad card's Swipe Haptics: the device has a touchpad AND a haptic lane PadForge drives (`HapticToneService.DeviceHasHaptics` or a dispatcher-driven Sony pad) |
| `Pulse` | `void Pulse(int slot, Guid device, float amp)` | Raises the pulse level for `(slot, device)`. Called from the polling thread on a swipe tick or a touchpad click |
| `CurrentLevel` | `float CurrentLevel(int slot, Guid device)` | Current pulse level 0..1, read by the dispatcher's per-device rumble provider. 0 once the burst expires |
| `MixIntoMotors` | `void MixIntoMotors(ref ushort scaledLeft, ref ushort scaledRight, float level)` | Max-merges a pulse level into the scaled motor pair. The DS4 / DS5 touchpad sits center, so the tick drives both motors |
| `IsSlotActive` | `bool IsSlotActive(int slot)` | True while any device on the slot has a live pulse. Keepalive input for Step 2's dispatcher poke, without which the dispatcher's 33 ms timer parks on an otherwise idle slot and the pulse never reaches the motors |
| `Clear` | `void Clear()` | Drops every live pulse. Called from `InputManager.ResetGestureContexts` (profile switch / engine stop) so a burst never outlives its source |

`Pulse`, `CurrentLevel` and `IsSlotActive` each have an `internal` overload taking a trailing `long nowMs`. The public forms supply `Environment.TickCount64`. The overloads let the tests drive the burst window without a clock.

### SwitchHomeLedSetter

**File:** `PadForge.App/Common/Input/SwitchHomeLedSetter.cs`
**Namespace:** `PadForge.Common.Input`
**Type:** `internal static`

HOME-button LED brightness for Nintendo Switch controllers (4.1.0, discussion #226), the third #209 Guide-LED lane beside `XboxGipGuideLedWriter` and `SteamHomeLedSetter`. Rides SDL's per-device `SDL_SetJoystickLED` through `SdlDeviceWrapper.SetHomeLedBrightness`: the Switch HIDAPI driver converts max(r,g,b) to a 0–100 brightness and builds a subcommand 0x38 Set HOME Light packet that holds the LED steady at a 4-bit intensity, so brightness is genuinely variable (15 nonzero hardware steps). Unlike the 2015 Steam Controller's process-global hint, this lane is per device: two Switch pads on different slots hold different brightness values.

PID gate (`IsSwitchHomeLedDevice`, Nintendo VID 0x057E): 0x2007 Joy-Con (R), 0x2008 combined Joy-Con pair (the write fans to both children and the right one acts), 0x2009 Pro Controller, 0x200E charging grip (right slot acts). The gate is PID-only, with no transport check (the Xbox GIP lane, by contrast, is USB-only). Excluded on the SDL source: the standalone Joy-Con (L) (no HOME LED), the Switch 2 family (SDL's driver refuses the write), NSO classic controllers, and third-party pads. A masquerading clone that probes as a licensed controller fails safely inside SDL's own type check.

The Switch driver's subcommand path waits for the controller's ACK (~30 ms typical, 100 ms worst case per attempt) while SDL's global joystick lock is held, so `TrySet` only enqueues: a lazy background worker owns every `SDL_SetJoystickLED` call, latest-wins per device (a slider drag or a flash-on-engage macro collapses to the newest value), change-detected per SDL instance id. Only a successful write is recorded in the ledger, so a failed write retries on the next apply pass. Instance ids are never reused, so a reconnected pad structurally misses the ledger and the configured brightness reapplies on the connect-window `ApplyGuideLeds` pass. Nothing here ever throws into a caller. `ShouldWrite` / `RecordWritten` split the ledger contract out as a unit-test seam (`GuideLedTests`), no SDL required.

| Member | Signature | Description |
|--------|-----------|-------------|
| `TrySet` | `bool TrySet(UserDevice ud, int percent0to100)` | Queues a HOME LED brightness write for one Switch device. Latest-wins per device. Never throws, never blocks on device I/O |
| `IsSwitchHomeLedDevice` | `bool IsSwitchHomeLedDevice(ushort vendorId, ushort productId)` | The PID gate above |
| `ShouldWrite` | `bool ShouldWrite(uint sdlInstanceId, int percent)` | The ledger read: true when this instance has no recorded value or a different one |
| `RecordWritten` | `void RecordWritten(uint sdlInstanceId, int percent)` | The ledger write, taken only after a successful `SDL_SetJoystickLED` |
| `ResetLedgerForTests` | `void ResetLedgerForTests()` | Clears the ledger and both log-dedup maps so a test starts clean |

### WiiSpeakerService

**File:** `PadForge.App/Common/Input/WiiSpeakerService.cs`
**Namespace:** `PadForge.Common.Input`
**Type:** `internal static`

Plays macro sounds through a Wii Remote's built-in speaker as low-rate PCM (issue #146, sub-feature 2). The 48 kHz macro mix is resampled to signed 8-bit PCM at 2000 Hz mono and written as one `0x18` speaker report (20 samples) per 10 ms tick. PCM is used over 4-bit ADPCM because it is memoryless: a dropped or late report on the SDL-shared Bluetooth link is a single click, not a cascading decoder desync. The wire protocol (I2C register map, `0x14`/`0x16`/`0x18`/`0x19` reports) follows what dolphin's `Speaker.cpp` documents. Write path is chosen per device by a `BuildSink` probe: overlapped `WriteFile` when the BT stack accepts it, else synchronous `HidD_SetOutputReport`.

Same sink shape as `HapticToneService`: a Wii Remote assigned to a slot exposes its `MacroMixer` to `SoundMacroService`, and a per-slot system-audio loopback mirror is available (same option DualSense exposes). Wired from `InputService.Start()`: `EnsureStarted()` starts the 3 s reconcile timer, and `Reconcile()` runs once at start to resume a persisted mirror on launch.

| Member | Signature | Description |
|--------|-----------|-------------|
| `DeviceHasSpeaker` | `bool DeviceHasSpeaker(UserDevice)` | Gates the controller page's Audio card. True for a Wii Remote (RVL-CNT-01 / -TR) |
| `EnsureStarted` | `void EnsureStarted()` | Starts the periodic reconcile. Idempotent |
| `Reconcile` | `void Reconcile()` | Rebuilds the sink set from current slot assignments |
| `GetSlotSinkMixers` | `List<MixingSampleProvider> GetSlotSinkMixers(int slot, Guid? deviceFilter = null)` | Live macro-sink mixers for `SoundMacroService` |
| `Shutdown` | `void Shutdown()` | Tears down every speaker sink |

Writes go through the nested `internal sealed class WiiWritePool : IDisposable`, a serial (one slot, deliberately not pipelined) overlapped writer holding one pinned buffer, one manual-reset event and one native `OVERLAPPED`. `TrySend` blocks up to 1 s on the completion event. `Dispose` waits 100 ms per slot for the drain and deliberately leaks a slot's buffer and event if it times out, rather than freeing memory the kernel still owns.

### RumbleAudioService

**File:** `PadForge.App/Common/Input/RumbleAudioService.cs`
**Namespace:** `PadForge.Common.Input`
**Type:** `internal static`

Rumble-to-audio renderer for bass shakers and LFE channels (4.1.0, issue #236), surfaced in the UI as the controller page's Bass Shakers card. Routes the game feedback each slot's virtual controller receives to WASAPI render endpoints as low-frequency sine tones, four fixed voices per slot.

Data path: VC output callbacks fill a controller-local pack, the poll thread's feedback lane evaluates the slot's voice bindings once per tick and publishes the result (`PublishIfCurrent`), and the render thread reads the published packs as its only input. The class never reads `VibrationStates`, `FinalVibrationStates`, macro rumble, test rumble, or any per-physical-device projection, which makes the feedback loop (shaker tone to loopback to `AudioBassDetector` to audio rumble to louder tone) impossible by construction. Players are keyed by endpoint, not slot: all slots routed to one endpoint share a single `WasapiOut`, one sample clock, and one composite limiter.

A voice aims at `minimum + (gain - minimum) * rumble^curve` (`RumbleAudioSampleProvider.TargetFor`, #631), where the rumble is a value from 0 to 1, the gain is the voice's own times the master gain, and the minimum never passes that gain. No rumble is silence, whatever the minimum is. The 5 ms ramp that keeps a level change from clicking runs after it.

Lifecycle: `EnsureStarted()` is called unconditionally from `InputService.Start()` (cheap when no slot has a config). Silence is an explicit edge, never an inference from callback inactivity. Every edge calls `SilenceSlot` / `SilenceAll`, and a per-slot generation makes a stale in-flight poll publish lose against a newer silence edge:

| Edge | Call site |
|------|-----------|
| Idle entry, and each idle iteration | `InputManager.cs` |
| Suspended / unfocused loop | `InputManager.cs` |
| Engine stop | `InputManager.Stop`, followed immediately by `StopAll` |
| Panic quiesce | `InputService.PanicQuiesceOutputs` |
| Virtual controller destruction | `InputManager.Step5.VirtualDevices.cs` |
| Slot reset / reload | `PadViewModel` |

A configured-but-unresolved endpoint fails closed, with no fallback device. The renderer dies with the engine (`StopAll` in `InputManager.Stop`), deliberately not with `SoundMacroService.StopAll`, which runs on every profile apply.

| Member | Signature | Description |
|--------|-----------|-------------|
| `EnsureStarted` | `void EnsureStarted()` | Starts the 5 s reconcile worker. Idempotent |
| `Reconcile` | `void Reconcile(bool armRerunOnBusy = true)` | Rebuilds the endpoint players from the current configs. The periodic tick passes `false`, because arming the rerun latch on a timer pinned a thread-pool thread |
| `RequestReconcile` | `void RequestReconcile()` | Nudges the worker after a config edit. Never touches WASAPI on the calling thread |
| `GetGeneration` | `int GetGeneration(int slot)` | The slot's current silence generation, read before the poll thread evaluates its voices |
| `PublishIfCurrent` | `void PublishIfCurrent(int slot, int generation, long packed)` | Poll-thread publish, discarded if a silence edge advanced the slot's generation since `GetGeneration` was read |
| `ReadPack` / `ReadLastPublishMs` | `long ReadPack(int slot)` / `long ReadLastPublishMs(int slot)` | The render thread's inputs: the last published voice pack and when it landed |
| `ReadTestPack` | `long ReadTestPack(int slot, out int sweepCarrierHz)` | The test / sweep pack that overrides the live pack while a test is running |
| `SilenceSlot` / `SilenceAll` | `void SilenceSlot(int slot)` / `void SilenceAll()` | Explicit per-slot / all-slot silence edges |
| `PulseTestVoice` | `void PulseTestVoice(int slot, int voice, int durationMs, ushort value = 65535)` | The card's test buttons: plays one voice as a rumble of `value` would. A voice's **Test** plays full rumble, which is its authored gain, and the **Test** of Minimum Output plays `WeakestRumble` (257), one step of an 8-bit motor value |
| `StartSweep` / `StopTest` | `void StartSweep(int slot, int durationMs)` / `void StopTest(int slot)` | 20–120 Hz resonance-finding sweep on the LOW voice, and its stop |
| `GetSlotStatus` | `string GetSlotStatus(int slot)` | Per-slot endpoint status for the UI: null = inactive, "!" prefix = fail-closed error marker |
| `StopAll` | `void StopAll()` | Fades and disposes every endpoint player, stops the worker. Engine stop / app exit |

### NfcReaderService

**File:** `PadForge.App/Services/NfcReaderService.cs`
**Namespace:** `PadForge.Services`
**Implements:** `IDisposable`
**Type:** `internal sealed`, singleton (`static Active` property)

Owns one PC/SC context and a single background monitor thread that blocks in `SCardGetStatusChange` and raises `TagDetected(reader, uid)` when a tag arrives on any reader (issue #150). Event-driven, not polled: NFC arrival is an event, so there is no fixed-rate timer. Tolerates a stopped Smart Card service or zero readers (treated as "no NFC devices", inert like absent MIDI services), and re-establishes a dead context in place if the service stops and restarts mid-session.

Started lazily from Step 1 device enumeration (`InputManager.Step1.UpdateDevices.cs`, `UpdateNfcReaderDevices()`), which calls `Start()` and reads `GetReaders()` to register each reader as a device. Disposed by `ShutdownNfcReaders()`. `RegisterNfcTagDialog` subscribes to `TagDetected` directly while open.

| Member | Signature | Description |
|--------|-----------|-------------|
| `Active` | `static NfcReaderService Active { get; }` | The running singleton, or null when NFC is absent |
| `TagDetected` | `event Action<string, string>` | Raised on the monitor thread with `(reader, uid)`. UID is uppercase hex |
| `Start` | `static NfcReaderService Start()` | Establishes the context, starts the monitor. Returns null when the Smart Card service is unavailable |
| `GetReaders` | `List<string> GetReaders()` | Snapshot of currently visible reader names |
| `Dispose` | `void Dispose()` | Cancels the blocking wait, joins the thread, releases the context |

### WinScard

**File:** `PadForge.App/Common/Input/WinScard.cs`
**Namespace:** `PadForge.Common.Input`
**Type:** `internal static`

Thin `winscard.dll` P/Invoke surface (the Windows PC/SC stack) used by `NfcReaderService`. Signatures and the call sequence are taken from pcsc-sharp (BSD-2-Clause). The tag identity is its UID: `ReadUid` connects to the card on a reader, sends the ISO 7816 "Get Data" APDU `FF CA 00 00 00`, and returns the UID as an uppercase hex string. No tag writing, no keyed sectors.

| Member | Signature | Description |
|--------|-----------|-------------|
| `ListReaders` | `List<string> ListReaders(IntPtr ctx)` | Enumerates reader names. Empty list (never throws) when the service is stopped or no reader is present. The raw `SCardListReaders` P/Invoke behind it is private, because the size-then-fill multi-string pattern is not something a caller should reproduce |
| `ReadUid` | `string ReadUid(string reader)` | Reads the tag UID on a reader as uppercase hex, or null on any failure. Uses a short-lived per-read context |

The `SCard*` DllImports live here as well: `SCardEstablishContext`, `SCardReleaseContext`, `SCardIsValidContext`, `SCardCancel`, `SCardConnect`, `SCardDisconnect`, `SCardTransmit` and `SCardGetStatusChange`, plus the status-flag and return-code constants and the `SCARD_READERSTATE` / `SCARD_IO_REQUEST` structs.

One constant carries behavior rather than a value: `PNP_NOTIFICATION`, the `\\?PnP?\Notification` pseudo-reader. Watching that entry in `SCardGetStatusChange` makes the blocking call wake on a reader being added or removed, so a monitor started before the reader was plugged in still sees it. pcsc-sharp's `MonitorReaderEvents` uses the same sentinel.

### BluetoothLinkHelper

**File:** `PadForge.App/Common/Input/BluetoothLinkHelper.cs`
**Namespace:** `PadForge.Common.Input`
**Type:** `public static`

Per-family Bluetooth disconnect / power-off (issue #162). `TryDisconnectDevice()` routes each family to its own lane:

Branches are evaluated in this order, after a 3 s per-path debounce:

| Family | Mechanism |
|--------|-----------|
| Xbox (XInput-backend, SDL path `XInput#N`) | `XInputPowerOff` (`xinput1_4.dll` ordinal 103), targeted by a VID/PID walk over `XInputGetCapabilitiesEx` (ordinal 108) rather than the stored slot digit, with a `BTHLEDEVICE` devnode disable-cycle fallback for BLE Series pads |
| Valve (VID 0x28DE) | Steam `0x9F` (`ID_TURN_OFF_CONTROLLER`) feature report on the device's own HID handle, in both generation framings |
| Switch 2 | SDL fork effect passthrough (`SDL_SendGamepadEffect`), with a direct WinRT GATT write fallback |
| Xbox (HID-pathed, VID 0x045E) | The same `XInputPowerOff` lane |
| Combined gen-1 Joy-Con pair (0x057E:0x2008) | Resolves both children's HID paths, reads each child's own serial, and drops both links with no short-circuit |
| Everything else, Sony / Wii / BthPS3 pads included (BR/EDR classic BT) | `IOCTL_BTH_DISCONNECT_DEVICE` to every host radio, target MAC parsed from the HID serial (the DS4Windows path). A devnode cycle is the final fallback |

There is no dedicated BthPS3 lane. `IsBthPs3Path` exists only so the gate can admit a BthPS3 PDO, which carries none of the inbox Bluetooth markers, and it admits one only when a serial is known, because that address is what the generic lane targets. The DualShock 3, PS Move, and Navigation controller therefore drop through the same radio IOCTL as a DualSense.

`IsDisconnectTarget()` gates the four #162 UI surfaces (macro candidates, idle countdown, Devices-page control, Specific-device picker) so all four agree. It has three overloads. The one-argument form is path-only. The three-argument form forwards to the four-argument form with a null serial. The four-argument form is where the rules live: it excludes `peer://` (Remote Link) devices first, admits a BthPS3 path when a serial is known, then adds the Switch 2 family (which the SDL BLE driver leaves without a `DevicePath`) and the combined gen-1 Joy-Con pair, whose synthetic path the plain-path predicate cannot see.

The helper powers the idle-disconnect countdown and the Disconnect Controller macro action. `ReEnablePendingDevNodes()` is called at the top of `InputService.Stop()` to re-enable any devnode still inside its 30 s disable window.

| Member | Signature | Description |
|--------|-----------|-------------|
| `TryDisconnectDevice` | `bool TryDisconnectDevice(ushort vendorId, ushort productId, string devicePath, string serial, IReadOnlyList<string> bthInstanceIds = null, IntPtr gamepadHandle = default)` | Per-family disconnect. Debounced per device (3 s), which `LinkKey` names by its path, or by its serial where it has no path, as a Switch 2 controller on Bluetooth. The macro step's list of targets goes by the same name |
| `IsDisconnectTarget` | `bool IsDisconnectTarget(string devicePath)` | Path-only. A Bluetooth HID path or an SDL `XInput#N` path |
| `IsDisconnectTarget` | `bool IsDisconnectTarget(string devicePath, ushort vendorId, ushort productId)` | Forwards to the four-argument form with a null serial |
| `IsDisconnectTarget` | `bool IsDisconnectTarget(string devicePath, ushort vendorId, ushort productId, string serial)` | The real rule. Excludes `peer://`, admits a BthPS3 PDO when a serial is known, includes Switch 2 and the combined gen-1 Joy-Con pair (0x2008) |
| `IsBthPs3Path` | `bool IsBthPs3Path(string devicePath)` | Case-insensitive test for a Nefarius BthPS3 PDO path |
| `IsJoyConPair` | `bool IsJoyConPair(ushort vendorId, ushort productId)` | 0x057E:0x2008, the SDL combined gen-1 pair |
| `IsSwitch2` | `bool IsSwitch2(ushort vendorId, ushort productId)` | The Switch 2 family, mirroring SDL `usb_ids.h` |
| `BuildSwitch2ShutdownCommand` | `byte[] BuildSwitch2ShutdownCommand()` | The 20-byte BLE shutdown packet (`06 91 01 02 00 0C` then twelve zeros) |
| `BuildSteamPowerOffReport` | `byte[] BuildSteamPowerOffReport(int featureReportLength, byte reportId, bool withOffMagic)` | The `0x9F` feature report, optionally with the 2015 Steam Controller's confirmation magic |
| `TryParseXInputSlot` | `bool TryParseXInputSlot(string devicePath, out uint slot)` | Parses SDL's `XInput#N` path, N under 16 |
| `TryDisconnect` | `bool TryDisconnect(string serial)` | BR/EDR radio-IOCTL disconnect by HID-serial MAC. A comma-joined serial recurses and drops every half |
| `TryParseAddress` | `bool TryParseAddress(string serial, out long address)` | Parses a HID serial into the 8-byte little-endian IOCTL address |
| `CapabilitiesExSize` | `int CapabilitiesExSize { get; }` | Marshaled size of the undocumented `XINPUT_CAPABILITIES_EX`, pinned by a test |
| `ReEnablePendingDevNodes` | `void ReEnablePendingDevNodes()` | Shutdown flush. Re-enables any devnode still in its disable window |

### FlydigiApexService

**Files:** `PadForge.App/Common/Input/Flydigi/FlydigiApexService.cs`, `FlydigiApexSession.cs`
**Namespace:** `PadForge.Common.Input.Flydigi`
**Type:** `internal static` (the service), `internal sealed` (a session, `IDisposable`)

PadForge's own connection to a Flydigi Apex 4, Apex 5 or Apex 6 Pro (#586), beside SDL's. The service keeps one `FlydigiApexSession` per pad that is on. Detail on [Flydigi Apex Internals](flydigi-apex-internals.md).

- **Open.** `OnPolled` runs on the poll thread once per read of a pad whose IDs can be an Apex (`IsCandidate`). The first read asks the pad what it is on a pool thread (`FlydigiApexSession.Open`), since the answer can take seconds. A pad that does not answer is asked again after 5 s, then every 30 s: Flydigi Space Station holds the pad's replies while it runs, and a pad asleep on its receiver answers nothing. Until a session is up, the pad stays SDL's, read and rumbled as before. A pad that comes back at another path gets a new session there.
- **Record.** The model a pad answered with goes on its record (`UserDevice.FlydigiApexModel`, `Record`), so its cards stay up while it sleeps. A record that takes a model raises `ModelRecorded`, and `InputService` saves the settings for it. A session coming or going, or a model becoming known, raises `Changed`, which `InputService.OnFlydigiSessionsChanged` answers with a peripheral rescan and a full effects pass on every slot.
- **Session.** Two handles on the pad's vendor collection and one thread, `FlydigiApex`, that writes everything PadForge sends the pad. The newest value wins for each trigger and for rumble. An Apex 4 or 5 gets its force-trigger effects and rumble by the pacing its references give (`WriterLoop`). An Apex 6 Pro's motors are voice coils, so it gets a stream of one report every 8 ms with eight samples for the triggers and each grip (`StreamLoop`, above normal priority), and its motors go back to the pad after three quiet seconds. A command and the replies it waits for hold one lock, so the lighting family's exchanges and the writer never interleave. A write or an exchange that fails ten times running marks the session failed, and the service closes it.
- **Rumble and triggers.** Step 2 asks `TakeRumble` whether the session writes the pad's rumble this pass, and gives the triggers' positions to the session each read. A pad on no slot has its triggers released and its rumble stopped once (`Unassigned`).
- **Leave and stop.** A pad unread for 3 s (`StaleAfterMs`) has left, and the sweep, once a second, closes its session. `QuietAll` releases every pad's triggers and stops its rumble through its writer when the outputs are suspended, and `QuietAllNow` writes the same on the calling thread on the crash path. `InputManager.Stop` calls `Shutdown`, which closes every session and waits up to 2 s (`ShutdownWaitMs`) for their stop frames. `InputService.Start()` calls `Restart` so sessions open again.
- **Users.** `HapticToneService` plays the Apex 6 Pro's grips through `SessionOf`. The lighting family (`FlydigiApexLighting`) finds a pad by its collection (`SessionAt`, `ModelAt`). The screen dialog (`Views/FlydigiScreenDialog.xaml.cs`, opened from the pad's panel on the Devices page by `MainWindow.FlydigiScreen.cs`) sends the screen's picture through the session with `FlydigiScreenSender`. An Apex 4's send moves the pad to WinUSB and gives it back after, and the node stays on the record in the settings file (`FlydigiScreenBindings`) until then, so a send a crash cut off is given back at the next start.

No Flydigi Apex pad's screen was run with this build. The open, the pacing and the stream rest on the references the internals page cites, and the tests.

---

## WorkshopProfileMaterializer (v4.1, #9)

**File:** `PadForge.App/Services/WorkshopProfileMaterializer.cs`

Static bridge between the `PadForge.SteamWorkshop` translator and the app's profile model. `public static ProfileData Materialize(TranslatedProfile translated, SteamWorkshopSource source = null, VirtualControllerType gamepadType = VirtualControllerType.Xbox)` builds a `ProfileData` that carries only the slots the translation demands (`NeedsXboxSlot` / `NeedsKbmSlot`), packed from slot 0 with the gamepad VC first when present, so a split config lands the gamepad at slot 0 and Keyboard + Mouse at slot 1 while a keyboard-only config imports as a single KbM VC at slot 0. `gamepadType` is the virtual controller the config's gamepad half becomes (#574), Xbox or PlayStation, picked in Get Profiles (`CommunityConfigsPanel`), and any other value reads as Xbox. A PlayStation slot reads the same gamepad targets an Xbox slot does, so the bindings are the same either way. Each created slot is enabled, gets its type's default HIDMaestro profile id, and carries no device assignment by design.

What it stamps on a claimed slot:

| Stamp | Where it lands |
|-------|----------------|
| `MappingSet.Authoritative = true` | Every claimed slot, Xbox and KbM alike |
| Workshop stick deadzone shapes | Gamepad slot only. A keyboard slot has no sticks to shape |
| Gyro engage descriptor, invert, toggle | Every claimed slot |
| Gyro ratchet descriptors, pipe-joined into one string | Every claimed slot |
| Gyro space (`gyro_to_2d_conversion_style`, Player or World Space) as `WorkshopGyroSpace` | Every claimed slot |
| Gyro activation lane (`WorkshopGyroActivation`, `layer=encoded` pairs joined by `;`) and the re-center on each activation (`WorkshopGyroRecenterOnEngage`) | Every claimed slot |
| `MacroData.LayerMask` | All three macro build legs: the single macro, both hold-pair legs, and both region-clamp legs |

Slots the translation does not claim get a fresh `MappingSet` left non-authoritative, so a user can author on them normally.

It clones each translated menu (`MenuDefinitionEntry`, #9 B-17) onto every created slot's `MappingSet.Menus`. The menu runtime and the fired-set provider are slot-keyed, so a split config's two slots each carry their own copy and the overlay publisher dedupes at display time.

Steam's Show Keyboard (#566) no longer becomes a Run Program macro. `KeyboardMenuFor(TranslatedMacro, int menuId)` turns it into a keyboard menu (`KeyboardMenuDefaults.Create`) whose Opens With is the binding's first input and the second held with it, with the hosting read's axis half and threshold as the press point. The Long_Press, Double_Press and Release activators become the matching `OpenPress` (`Hold`, `DoublePress`, `Release`) with their times clamped to 50 ms through `KeyboardMenuDefaults.MaxOpenPressMs`, and the binding's layer gates the menu through `LayerMask`. The menu goes on one slot, the gamepad slot when there is one, so a split config's single press is not answered twice. A binding with no input to open it with makes no menu. See [On-Screen Keyboard Internals](on-screen-keyboard-internals.md).

Macros convert to `MacroData` on pad 0 with `OutputController` triggers. A profile or macro with no name takes "Workshop Profile" (`Workshop_DefaultProfileName`) or "Workshop Macro" (`Workshop_DefaultMacroName`), and the two legs of a hold pair take "{0} (hold)" and "{0} (release)", all translated. A macro carrying a device-free descriptor trigger converts instead through the exact picker path, `MacroItem.TryBuildTriggerEntry`, and is dropped when any descriptor fails to convert. The conversion returns an **empty** `MacroData[]`, never null, because null is the profile model's "this profile predates macros, leave the live set alone" sentinel and an import must not read as one. Two Steam constructs lower into pairs rather than single macros:

- A **hold pair** becomes a Set and a Clear latch macro sharing one `PairId`. The press leg latches On and repeats until release, the release leg fires `OnRelease` and latches Off.
- **MouseLimitRegion** becomes an engage / release clamp pair, `OnPress` and `OnRelease`.

Steam's normalized 0..65535 cursor coordinates convert to primary-monitor pixels for `MoveMouseToScreenPosition`, and the provenance block is stamped last. MainWindow's `AddWorkshopProfile` sink then mirrors the `.pfprofile` import path (name dedup, `Profiles` append, `MarkDirty`, optional `LoadProfile`). Full detail on [Steam Workshop Config Import Internals](steam-workshop-import-internals.md).

---

## WorkshopTuningApplier (v4.1, #9)

**File:** `PadForge.App/Services/WorkshopTuningApplier.cs`

Static companion to the materializer. A Steam config assumes one controller, so its tuning is per physical input, but the import runs before any device is assigned and device tuning is keyed by device GUID. The import therefore parks the values on the slot as `MappingSet.Workshop*` stamps. `public static bool ApplyToAssignedDevice(int slotIndex, PadSetting ps, string deviceGuid = null)` folds those stamps into the assigned device's own `PadSetting` at assignment time, then clears them, so from then on the values live in the user's settings and the existing cards show and edit them. It returns true when anything changed.

Rules:

- **Applied only where the user has not already chosen something.** Re-assigning a device cannot silently overwrite hand-set tuning.
- **Cleared unconditionally.** A stamp offered once has done its job. Leaving it would re-apply after the user deliberately changed the value back.
- **Called from every assignment funnel.** There is one today, `DeviceService.AssignDeviceToSlot`, which a Devices row's slot toggle (`SetDeviceSlotAssignment`) and a drop reach. Idempotent and cheap, so over-calling is free and under-calling is a silent regression. A guard test in `WorkshopTuningApplierTests` finds every method that calls `SettingsManager.AssignDeviceToSlot`, so a second funnel that forgets the call fails CI. `PeripheralSwitchMigration.AssignLive` (#494) does not call it, by design: it assigns a PC peripheral's output row, which has no stick or gyro for a stamp to fold into, and calling it there would clear the stamps before a gamepad is assigned.
- **Also folds per-source response shaping** the import writes onto its rows (`FoldSourceShaping`), which had the same live-in-the-engine, absent-from-the-cards defect one level down.

Before the folds run, `TargetsKeepingTheirRows` names the six card targets (both sticks' axes and both triggers) whose rows tune them differently from one another. Those targets keep their rows' tuning, and neither the stamped curves nor `FoldSourceShaping` touch their cards. These folds run from `ApplyToAssignedDevice` directly:

| Fold | Called from |
|------|-------------|
| `FoldGyroStamps(MappingSet, PadSetting)` | `ApplyToAssignedDevice`, and at load through `FoldCarriedGyroStamps`. Moves the slot's gyro activation by layer (`WorkshopGyroActivation`), the ratchet (`WorkshopGyroRatchetDescriptors`) and the re-center (`WorkshopGyroRecenterOnEngage`) onto the Gyro card's Gyro On rows (`PadSetting.GyroActivation`) and its Re-Center When Gyro Turns On switch (`GyroRecenterOnEngage`), where the card still holds none. Steam's ratchet is the Base layer's "on while not held" on any of its buttons (`Base=Release,Any,<buttons>`), and stands in only for a missing activation, since the translator stamps at most one of the two. `ClearGyroStamps` clears all three once folded |
| `FoldImportStamps(MappingSet, PadSetting, string deviceGuid, HashSet<string> kept)` | `ApplyToAssignedDevice`. The reWASD, DS4Windows and DSX import's stamps (#561, #589, see [Profile Import Internals](profile-import-internals.md)): `WorkshopCurves` onto a card whose curve is still linear, `WorkshopRumblePercent` onto both motor strengths when both are 100, `WorkshopGyroDeadZone` over the default only, `WorkshopGyroSpace` over the default Local only, and `WorkshopIdleDisconnectSeconds` onto the device record when its idle time is not set |
| `FoldSourceShaping(MappingSet, PadSetting, HashSet<string> kept)` | `ApplyToAssignedDevice` |
| `FoldTouchpadAcceleration(MappingSet, PadSetting, string deviceGuid)` | `ApplyToAssignedDevice` |
| `FoldTouchpadGlide(MappingSet, PadSetting, string deviceGuid)` | `ApplyToAssignedDevice`. Turns touchpad momentum on for pad 0 at the stamped glide (decay clamped to 0.80 to 1.00) where it is still off. Needs a device GUID to key the entry, so the stamp waits for an assignment that names one |
| `FoldGyroAcceleration(MappingSet, PadSetting)` | `ApplyToAssignedDevice` |
| `FoldStickGeometry(MappingSource, ShapingCard)` | `FoldSourceShaping`, one level down |

A single-source stick row with a dead zone geometry also hands its scale to the card: the card's curve takes the scale clamped to full ahead of the stamped exponent, and the row's `Sensitivity` goes back to 1. A row of several sources keeps its scales as coefficients.

`ApplyDeviceStamps(int slotIndex, DeviceSlotConfig cfg)` is separate because these stamps live on the device's own Lighting and Audio cards, which only the slot's view model holds (#561, #589). `DeviceService.FoldDeviceStamps` calls it right after `ApplyToAssignedDevice` when a device is assigned, and only when the slot holds such a stamp (`HasDeviceStamps`). Each stamp lands where the card still holds its default and is spent on the first device that takes it: `WorkshopBatteryColors` (`ApplyBatteryColors`, `low;high`, each `r,g,b`, where the card still reads red at empty and green at full), `WorkshopPlayerLedMode` (over Player Number), `WorkshopPlayerLedBrightness` (over High), `WorkshopMicLedMode` (over Off, and Follow Device Mute with no microphone picked takes the PC's default one) and `WorkshopHeadphoneVolume` (0 to 99, over 100).

`FoldCarriedGyroStamps(MappingSet[] sets, entries, PadSetting[] padSettings)` (internal static) runs from `SettingsFileData.FoldCarriedGyroStamps` when a file loads: a file saved while the engine still read the gyro stamps keeps them on slots whose devices are already assigned, and assignment, the only other fold, will not run for those devices again. It folds each slot's stamps onto the PadSetting of every stored assignment on the slot (a UserSetting or a profile's entry). A PadSetting that an assignment on another slot shares is copied before the fold and the entry repointed at the copy, so the other slot's device keeps its own. A slot with no assigned device keeps its stamps for the assignment to fold.

The deadzone-shape and gyro-engage folds are inline in the method body, not extracted helpers.

Outer range is folded only when no stick geometry is stamped. With a geometry stamp present, `FoldStickGeometry` folds the outer range itself and clears all three fields as a unit, so the two paths never both write it.

The gyro engage mode is derived rather than copied: Toggle wins, else `ReleaseToEngage` when the invert stamp is set, else Hold. It runs only when the target `PadSetting` has no engage button yet, and it forces `GyroAimEngageDeviceGuid` to the empty string, so the engage source stays device-agnostic. The stamps clear unconditionally afterward, making a second call a no-op.

`ParamFlickRotationOffsetDeg` needs no fold. It lives on the flick stick row's `MappingSource`, `SourceKindRuntime` reads it there, and the Flick Stick card seeds its Rotation Offset slider from that source (`SettingsService.LoadFlickStickCard`), so an import's value shows and edits on the card.

---

## Give-back and Cleanup Helpers

These live in `PadForge.App/Services/`, run off the poll thread, and exist because PadForge takes devices from Windows or installs drivers and has to put them back, including when it is killed.

### Give-back tasks (#549)

`GiveBackTask` registers one-shot Task Scheduler tasks that give a device back when no PadForge is left to do it: a crash, a kill, a power cut or a Windows restart while a keyboard or mouse waits on its Keep prompt (#549), or while a touchpad is taken (**Use Only in PadForge**). A task is created from an XML definition (`TaskXml`, `ExecutionTimeLimit` PT0S, runs on battery) through `schtasks`, driven by exit code alone because its text is localized. It runs as SYSTEM, as soon as it is registered and at boot, and is named `PadForge Give Back <16 hex digits of a hash of the id>` (`NameOf`).

The app holds a named pipe for each task (`PipeName`, and `RunPipeName` for a registration's own wait) and writes nothing. The task's first step reads that pipe with `find.exe`. Windows closes a pipe's server with its process however that ends, so the read ends at once when the app is killed, and also when the app deletes the task. At a boot no pipe is there to read. If the task still stands after that, a device is owed, and `PadForge.exe` starts in `GiveBackRun`'s mode (`--give-back-touchpad` or `--give-back-package`), as SYSTEM, with no window, on every platform. An exe moved or deleted since, or a run that did not get through, falls back to a command line of tools: `pnputil /delete-driver ... /uninstall /force` for a keyboard or mouse package (`KeyboardCommand`), and `HidHideCLI --dev-unhide` followed by `pnputil /restart-device` for a touchpad (`TouchpadCommand`, the CLI found by `FindCli`). The task goes once the device is back, and one whose give-back failed stays for the next boot. Entry points: `RegisterKeyboard(bindId, log)`, `RegisterTouchpad(instanceId, log)` returning an `Outcome`, `Delete(id, log)`, `Stands`, `AnAppHolds`.

`GiveBackRun.Run(args, seams)` tries the give-back every `TryEveryMs` (5000 ms) up to `Tries` (24) times, two minutes, since at a boot HidHide's control device or the collection can still be coming up. A run that never got through exits 1. A watchdog ends a run that hangs in a driver call past `RunLimitMs` (`2 * Tries * TryEveryMs`). `TakeHideOffNow` returns an `Attempt` (`Done`, `TryAgain`, `NothingAnswers`), and `NothingAnswers` counts as done only at the last try, because a driver that is gone took its hides with it. `GiveBackRun.Seams` holds the run's ways out to the machine, each a test's to replace.

### HiddenControllerRelease (#484)

Takes a controller PadForge just hid away from every program that opened it before the hide. HidHide decides access only when a handle is opened, so such a program kept the controller until it reconnected. For a USB controller that was already connected, `HiddenControllerRelease` cycles its hub port, the way HandheldCompanion releases a hidden pad, and the controller comes back where only whitelisted programs can open it. The device decision is `HidHideController.PickUsbDeviceToCycle`. Work runs on the thread pool, one batch after another, and a batch decides from what is true when it runs: it cycles only ids still on HidHide's blacklist, and a controller shown again in the meantime, or a receiver another pad has joined, stays connected. A batch that cannot decide yet keeps its ids and asks again every `RetryMs` (2 s), up to `ListingWaitMs` (10 s) while the engine has not listed its devices and `ListWaitMs` (60 s) while HidHide's list does not read. A USB device is cycled at most once per `CooldownMs` (30 s), with `PauseBetweenCyclesMs` (500 ms) between cycles in a batch. `TakeCycledIds` hands the cycled HID ids back to the apply, each with the time its port was cycled.

### FreedButtonCleanup (#555)

Clears what still names a button whose chat word, voice phrase, NFC tag or learned handheld button was removed. The registries give the lowest free button to the next one added, so a leftover binding would fire the new one with no warning. `ForChatWord`, `ForVoicePhrase`, `ForNfcTag` and `ForHandheldButton` each call `Clear(NamesButton, pads)`, which walks every place `InputService.RemapDeviceGuidsInSlotMappingSets`, `RemapDeviceGuidsInMacros` and `RemapDeviceGuidsInStoredPadSettings` follow a device: the slots' mapping sets (`ClearSet`), the `PadSetting`s they are rebuilt from (`WithoutButton`), the macros, the engage pins, and the same again in every saved profile. A source with no device names no button of this one, so it stays.

### Removal tools in Settings

- `BthPS3Removal`: removes the BthPS3 Bluetooth profile and PSM filter drivers PadForge installs the first time a PlayStation 3, Move or Navigation controller is paired, with the WinUSB package and signing certificate added for the pairing. `Preview()` plans from `Read()`'s `MachineState`, and `Run(Action stopEngine)` does the steps in BthPS3's own setup's order (`BthPS3Installer/CustomActions.cs UninstallDrivers`), running the setup's own uninstaller first when that setup installed it. It returns a `Report` of `Item`s (`ItemKind`, `ItemOutcome`, reason) and a `RemovalStatus`. BthPS3 stays while DsHidMini is installed and while a PlayStation controller is connected over Bluetooth, since BthPS3 2.12.0 to 3.2.0 crash Windows when a connected controller is torn down by the radio restart the removal does (nefarius/BthPS3#182, the gate `Ds3DriverInstaller.MayReplaceDriversNow` keeps). The engine stops first and stays stopped.
- `HIDMaestroRemoval` (#516, #518): removes HIDMaestro from the PC through HIDMaestro's `HMUninstall` (every virtual controller and record, the driver packages, the signing certificate, registry keys, files and the shared Windows keys it changed). `Preview(includeUsbip)` shows what would go, `Run(includeUsbip, stopEngine)` does it, and `IsDriverInstalled()` gates the button. A removal refuses while another program that embeds HIDMaestro runs, and names it (`HMUninstallStatus.Blocked`). PadForge itself never blocks it. The engine stays stopped afterward, and starting it installs HIDMaestro again. `MainWindow` drives both from the Settings page.

### Device-state readers for the Devices page

- `TouchSenseBinding` and `WinUsbKeyboardBinding` only read what Windows says about a TouchSense mouse's driver and about a keyboard or mouse read over WinUSB (#549): which bound devices are plugged in, what the Devices page offers a row, and what else leaves Windows when its node is bound (`Takes` flags, by the HID collections whose parent is the node). The binding and its restore are `VendorUsbDriverInstaller`'s, made only after the Devices page's confirm. `VendorUsbDriverInstaller.OptInKind` now carries `Keyboard` and `Mouse` beside `Xbox360Pad`, `Xbox360Receiver`, `IntelBaseStation`, `Prodikeys` and `TouchSenseMouse`, appended only so a kind's place is never reused. Keyboards and mice are offered by the row's HID collection (`WinUsbKeyboardBinding.QueryOffer`), not by IDs, so they have no row in `OptIns`. `IsClaimedByATable` tells whether a node already reached the package through one of the tables.
- `DisplayPose` is one slot as the controller picture page draws it: the lit controls by the web layouts' target names, trigger pulls 0 to 1 and sticks -1 to 1 with up positive. `FromGamepad` mirrors `PadViewModel.UpdateFromEngineState` and `FromRaw` mirrors `PadViewModel.UpdateNintendoPreviewFromRaw`, so the page lights what the controller page lights.

### Peripheral SDK shims (#494, #557)

`IcueSdkNative` binds Corsair's iCUE SDK (shipped inside PadForge, #557) for the peripheral host's iCUE worker. A single thread, the worker's, makes every call, and the session handler's delegate lives as long as the process. `LogiLedEngineNative` gained `SetLightingForKeyWithKeyName` (`KeyCallsAvailable`) for per-key Logitech boards, resolved per export so older engines still load. `GameSenseClient.SetColors` takes a want per device type: a type claimed with light colors travels on a second event with a handler per light (`GameSenseLights`), a type that changes between one color and light by light has its old event removed before the new one binds, and a light event GG refuses to bind leaves its type on the one-color event until the next connection. The second unanswered bind of a type's light event, across connections, puts it on the one-color event, so a slow bind cannot hold a device dark. Detail on [Peripheral Outputs Internals](peripheral-outputs-internals.md).

## MainWindow Service Wiring

**File:** `PadForge.App/MainWindow.xaml.cs`

MainWindow owns the service instances and wires them to ViewModels. Two notable behaviors:

### Theme changes

`OnThemeChanged(object sender, int themeIndex)` is wired to `SettingsViewModel.ThemeChanged`. It hands the index and the picked theme (`SettingsViewModel.SelectedThemeId`) to `ThemeManager.Apply` (#591), the one place a look is put on: PadForge's own look of that index, or the picked theme over its own base. `ThemeManager` pins the Ember accent after the theme apply, and its `Applied` event re-evaluates the steel ground through `UpdateSteelLayer()` and refreshes the web pages' sheet (`WebThemeSheet.Refresh`). Detail on [Themes Internals](themes-internals.md). The steel layer is a dark-theme surface: in Light the Mica backdrop stands alone (#175).

### Add a Controller and the Type Bar

**Add a Controller** (#574) is a dialog inside the window (`AddControllerHost`, a `ShellDialog` holding `AddControllerView`), not a popup. The sidebar's Add Controller entry, Home's add card, Home's offer and the Devices page open it (`OpenAddController`, with the device the new controller takes, or none). It closes on a change of page, on its close button and Escape, when the search opens, and when a type is picked: `CreateController` closes it, creates the slot (`DeviceService.CreateSlot`), assigns the device when one was named (`AssignDeviceToSlot`, then `InputService.ReEvaluateHomeOffer`), and opens the new controller's page.

The type bar that a sidebar pill's type chip or a Home card's type chip opens (`ShowTypeBar`, discussion #543) closes on window move, window resize and window deactivation (`CloseTypeBar`), so it never floats over stale content.

---

## Service Interaction Patterns

### Startup Sequence

```
Program.Main                              [before any of WPF loads, #600]
  |-- GiveBackRun.Run()                    [a give-back task's run, #549]
  |-- ClientRun.TryRun()                   [a client: hands its switches to the running copy, exits with a code]
  |-- StartWithRights.Run()                [no administrator rights: starts the exe again through Windows' prompt]
  |-- the app
App.OnStartup
  |-- UpdateService.TryRunApplyMode()     [--apply-update: this process is the update helper and never starts PadForge]
  |-- UpdateService.IsUpdateInProgress()
  |-- TakeSingleInstanceLock()            [InstanceLock: a copy that lost hands its switches to the winner]
  |-- InstanceSignal.Open()               [the signal window and pipe a second copy finds]
  |-- CommandLineSwitches.Parse()         [App.StartupRequest]
  |-- UpdateService.TryStartPendingInstall()  [a staged update installs before the engine or any window]
  |-- MainWindow constructor
  |     |-- Creates MainViewModel, SettingsService, InputService (with its TouchControllerService),
  |     |     RecorderService, DeviceService
  |     |     (InputService.SettingsService is set in its object initializer, for save triggers)
  |     |-- TouchController.ArrangeHost and, later, OverlayHost set   [#599]
  |     |-- InitializeProblemRecorder()     [#600]
  |     |-- DeviceService.WireEvents()          [subscribes to DevicesViewModel events]
  |     |-- SettingsService.Initialize()        [loads XML into SettingsManager, before Show()]
  |     |-- InputService.SeedIdentityProtectionDisplay()  [needs the parsed value]
  |     |-- LoadProfileShortcuts(), window placement restore, tray icon, driver status,
  |     |     sidebar (RefreshNavControllerItems) and Home's cards (RefreshDashboardActiveSlots)
  |     |-- StartAutomationHost()            [#600: the control pipe and the Automation pipe, engine or no engine.
  |     |                                     Its StartRemotePlay() ties Remote Play's page, tray mark and windows together]
  |     |-- StartPlugins()                   [#600: over the host's pipe]
  |     |-- RunStartSteps(BeforeEngine)      [this copy's own command line]
  |     |-- InputService.GiveBackTouchpadsNobodyKept()  [a Keep prompt the last session left, #549]
  |     |-- InputService.Mute.Follow()         [turns on what a crash left muted for Remote Play]
  |     |-- if (--engine, else Settings.AutoStartEngine) InputService.Start()
  |     |     |-- EnsureStarted: RumbleAudioService / WiiSpeakerService / HapticToneService
  |     |     |-- FlydigiApexService.Restart()  [#586]
  |     |     |-- StartPeripheralOutputs()      [#494]
  |     |     |-- InputManager.Start()          [launches polling thread]
  |     |     |-- StartDsuServerIfEnabled(), StartGameModServerIfEnabled()
  |     |     |-- LetWatch(), StartWebServerIfEnabled()  [Remote Play's sessions, then the pages]
  |     |     |-- StartRemoteLinkIfEnabled()
  |     |     |-- AttachAutomationToEngine()    [#600]
  |     |     |-- touchpad overlay, Screen Overlays, OpenCrosshairs()  [#560, #585]
  |     |     |-- TouchController.EngineStarted()  [#599]
  |     |     |-- SyncAudioBassDetector()
  |     |     |-- ApplyDeviceHidingAtEngineStart()
  |     |     |-- UI timer starts (30Hz)
  |     |     |-- StartRatePick(), then RunStartSteps(AfterEngine)
  |     |-- (engine not started: RunStartSteps(AfterEngine) at once)
  |     |-- new UpdateController(...).Start()   [the Updates card's timer, #457]
  |     |-- new ControllerDatabaseController(...).Start()  [the same card's Controller Database row, #600]
```

The update steps are detailed on [Updates Internals](updates-internals.md).

### Shutdown Sequence

`OnClosing` cancels the close. Unless Close to System Tray hides the window instead, it shows the shutdown overlay and finishes asynchronously.

```
MainWindow.OnClosing
  |-- e.Cancel = true
  |-- Close to System Tray on, no exit requested: commit the edit, Save() if dirty,
  |     hide to the tray, return (the engine keeps running)
  |-- InstanceSignal.MarkClosing()          [#600]
  |-- CommitEdits(this)                     [what is still being typed in any box]
  |-- StopPlugins(), StopWebDoor(), AutomationHost.Dispose()   [#600: plugins end while their pipe stands]
  |-- close the request card and the windows that show another PC, ProblemRecorder.Shutdown()  [#600]
  |-- unregister the device notifications
  |-- ShutdownOverlay shown, window forced visible
  |-- InputService.Mute.End()               [a PC muted for Remote Play has its sound again]
  |-- SettingsService.Save() if dirty
  |-- Stop the driver-status and SDL pump timers, cancel the Workshop update check,
  |     dispose the UpdateController and the ControllerDatabaseController
  |-- Dispose the tray icon and its menu host
  |-- DeviceService.UnwireEvents()
  |-- await Task.Run:                     [off the UI thread: this can take seconds]
  |     |-- RecorderService.Dispose()
  |     |-- InputService.Dispose() -> Stop()
  |     |     |-- UI timer stops, overlays, crosshairs, magnifier and the Touch Controller close,
  |     |     |     ViewModel events unsubscribed, RivaTuner entry cleared
  |     |     |-- StopPeripheralOutputs()  [#494]
  |     |     |-- StopDsuServer() / StopGameModServer() / LetWatch(false) / StopWebServer() /
  |     |     |     StopRemoteLink()
  |     |     |-- StopAudioBassDetector()
  |     |     |-- RemoveDeviceHiding(keepCloaks: KeepHidHideCloaksBetweenLaunches)
  |     |     |-- InputManager.Stop(), DetachAutomationFromEngine(), InputManager.Dispose()
  |     |     |     |-- AwaitPendingLifecycleTasks, DestroyAllVirtualControllers,
  |     |     |         DisposeHMaestroContextOnShutdown, FlydigiApexService.Shutdown()
  |     |-- MidiVirtualController.ShutdownForExit()   [MidiInputRuntime.Shutdown() and Shutdown() on a
  |     |     worker, waited on for at most 8 s]
  |     |-- Ds3DriverInstaller.CloseRepairs()  [a radio restart or an enumerator repair that runs now
  |     |     gives back what it took, waited on for at most 20 s]
  |-- _shutdownComplete = true, Close()
```

### Device Connected Flow

```
InputManager.UpdateDevices()              [polling thread, every 2s; 5s while idle]
  |-- SDL enumerates devices
  |-- DevicesUpdated event fires
  |-- Dispatcher.BeginInvoke:             [UI thread]
        |-- peripheral host told (DevicesChanged)
        |-- SyncDevicesList()
        |-- UpdatePadDeviceInfo()
        |-- GiveWatchersControllers()     [Remote Play's controllers]
        |-- assign offers, Home's offer, the first-run device
        |-- ApplyAutomaticDeviceHiding()  [blacklist newly connected devices]
        |-- player numbers, Guide LEDs, the effects re-apply burst
```

### Settings Change Flow

```
User drags slider on the controller page
  |-- PadViewModel property updates (data binding)
  |-- [next 30Hz tick] SyncViewModelToPadSettings()
  |     |-- SaveViewModelToPadSetting(syncMappings: false)
  |     |     |-- PadSetting properties updated (string refs, atomic)
  |     |     |-- Polling thread reads new values next cycle
```

### Profile Switch Flow

```
[30Hz tick] ForegroundMonitor.CheckForegroundWindow()
  |-- Detects new foreground matches different profile
  |-- ProfileSwitchRequired event fires
  |-- InputService.OnAutoProfileSwitchRequired -> OnProfileSwitchRequired(profileId)
        |-- SaveActiveProfileState()        [snapshot outgoing profile]
        |-- ApplyProfile(target)            [load incoming profile]
        |     |-- Set SlotCreated/Enabled/OutputType
        |     |-- Transition device assignments (single-pass, survivors untouched)
        |     |-- Apply Extended/MIDI/KB+M configs, macros
        |     |-- Apply server, overlay, crosshair and magnifier settings
        |     |-- UpdatePadDeviceInfo()
        |     |-- Reload PadSettings into ViewModels
        |     |-- Remote Play's controllers, input hiding and the lights, anew
        |-- ResetRuntimeStateForProfileSwitch()
```

### Recording Flow

```
User clicks Record button
  |-- MainWindow calls RecorderService.StartRecording(mapping, padIndex)
  |-- [30Hz timer] PollTick detects input change
  |-- CompleteRecording(type, index, povDirection, axisPositive, winningDevice)
  |     (descriptor-shaped inputs take CompleteRecordingWithDescriptor instead)
  |-- RecordingCompleted event fires
  |-- MainWindow receives result, optionally prompts for next mapping
```

---

## See Also

- [Architecture Overview](architecture-overview.md): Solution structure, threading model, `SettingsManager` vs `SettingsService`
- [Input Pipeline](input-pipeline.md): `InputManager` polling loop driven by `InputService`
- [Settings and Serialization](settings-and-serialization.md): `SettingsService` XML persistence, `PadSetting` data model
- [ViewModels](viewmodels.md): `PadViewModel`, `DashboardViewModel` consumed by service event handlers
- [XAML Views](xaml-views.md): `MainWindow.xaml.cs` wires services to ViewModels
- [Engine Library](engine-library.md): `Gamepad`, `CustomInputState`, `UserDevice`, `UserSetting`
- [DSU Protocol Implementation](dsu-protocol.md): `DsuMotionServer` lifecycle managed by `InputService`
- [Peripheral Outputs Internals](peripheral-outputs-internals.md): the peripheral host, its workers and the vendor rows that `InputService` starts with the engine
- [Twitch Chat Internals](twitch-chat-internals.md): the chat row, its registry and the claim queue behind `InputService.TwitchChat.cs`
- [On-Screen Keyboard Internals](on-screen-keyboard-internals.md): the keyboard behind `InputService.OnScreenKeyboard.cs` and `RecorderService.StartRecordingPress`
- [Screen Color Internals](screen-color-internals.md): the screen-following lights whose `ScreenColor*` fields `SettingsService` persists
- [Profile Import Internals](profile-import-internals.md): the reWASD, DS4Windows and DSX import whose stamps `WorkshopTuningApplier` folds
- [Keyboard Screens Internals](keyboard-screens-internals.md): `KeyboardScreenService` and the Screen Overlay windows
- [Crosshair and Magnifier Internals](crosshair-magnifier-internals.md): the crosshair windows and `MagnifierService` behind `InputService.Crosshairs.cs`
- [Remote Play Internals](remote-play-internals.md): what runs behind `InputService.RemotePlay.cs`
- [Flydigi Apex Internals](flydigi-apex-internals.md): `FlydigiApexService`, its sessions and the screen sender
- [Wheel Centering Internals](wheel-centering-internals.md): `WheelCenteringRuntime`, the Centering card and the Release Test
- [Driver Installation Internals](driver-installation-internals.md): `Ds3DriverInstaller`, `VendorUsbDriverInstaller` and `DriverPackageCatalog`

---

*Last updated for PadForge 7.1.0.*
