# Build and Publish

*Build, publish, and release reference for PadForge.*

---

## Solution Structure

```
PadForge.sln
├── PadForge.Engine/          Class library (net10.0-windows)
│   ├── Common/               SDL3 P/Invoke, input types, device wrappers
│   ├── Data/                 PadSetting, UserDevice, UserSetting
│   ├── Flydigi/              Flydigi Apex protocol, trigger effects, screen format (#586)
│   ├── Haptics/, Menus/, Mouse/, Touchpad/
│   ├── Privacy/              The scrubber that replaces private values in a problem recording (#600)
│   ├── Recording/            A problem recording's format: codec, reader, summary (#600)
│   ├── RemoteLink/           Pairing and transport for the Remote Link feature
│   ├── RemotePlay/           Remote Play's engine half: Media/ (RTP, rate, Opus), Rtc/ (a browser's
│   │                         way in), Link/ (the way between two linked PCs), touch and key places
│   └── Properties/           AssemblyInfo.cs
│
├── PadForge.App/             WPF application (net10.0-windows10.0.26100.0)
│   ├── Common/               SettingsManager, DriverInstaller, InputManager pipeline
│   ├── Search/               Search's index, matcher and navigator (#574)
│   ├── Views/                XAML pages and code-behind
│   ├── ViewModels/           MVVM ViewModels
│   ├── Services/             InputService, SettingsService, DeviceService, etc., and the
│   │                         Automation/, Plugins/, Install/, Catalog/, TouchController/ and
│   │                         RemotePlay/ folders
│   ├── Themes/               WPF resource dictionaries
│   ├── WebAssets/             HTML/CSS/JS for the web controller and Remote Play
│   ├── VoiceModels/          Embedded Vosk model zip for voice macros
│   ├── ThirdParty/           OpenVR C# binding (openvr_api.cs)
│   ├── Models3D/             3D model classes (Base, DS3, DS4, DualSense, DualSenseEdge,
│   │                         SteamController, SteamController2, SteamDeck,
│   │                         Switch2Pro, Xbox360, XboxSeries), and the pose, glow,
│   │                         still and live-model classes Home's cards share
│   ├── Models2D/             2D overlay layouts (12 layout classes), the colorway table, the Nintendo preview map, the touch-area type, Home's live 2D art
│   ├── 2DModels/             PNG overlay images, 14 families
│   ├── 3DModels/             OBJ meshes (DS3/, DS4/, DualSense/, DualSenseEdge/,
│   │                         SteamController/, SteamController2/, SteamDeck/,
│   │                         Switch2Pro/, XBOX360/, XboxSeries/), the Sony and
│   │                         Xbox sets split by colorway subfolder
│   ├── Converter/            WPF value converters
│   ├── Controls/             Custom controls (RangeSlider, CurveEditor, EqCurveControl,
│   │                         SettingResetButton, TriggerTravelArc, MarqueeLabel, ClickBorder, ...)
│   ├── Resources/            Icons, SDL3 DLL, embedded driver installers, localization
│   └── Properties/           AssemblyInfo.cs
│
├── PadForge.SteamWorkshop/   Steam Workshop import client (net10.0-windows)
│   ├── Api/                  SteamKit2 anonymous CM session + direct Steam HTTPS clients
│   ├── Vdf/                  Steam Input VDF parser
│   ├── Model/                Typed config model
│   ├── Translation/          VDF-to-PadForge config translator
│   ├── Cache/, Local/        File-system cache, local Steam discovery
│   └── Properties/           AssemblyInfo.cs
│
├── PadForge.Tests/           xunit suite for App + Engine (net10.0-windows10.0.26100.0)
├── PadForge.SteamWorkshop.Tests/  xunit suite for the Workshop client (offline fixtures + golden translation snapshots)
├── PadForge.NativeChecks/    Console helper (net10.0-windows) that PadForge.Tests runs in a child
│                             process against the bundled x64 SDL3.dll
├── PadForge.DsxStandIn/      The DSX.exe stand-in for DSX game mods (net462 WinExe, assembly name DSX).
│                             PadForge.App builds it and embeds the exe
├── PadForge.PluginProbe/     Console helper (net10.0) that compiles the plugin kit's C# file, so a kit
│                             that would not build fails the build. PadForge.Tests starts it as a plugin
│
├── skills/padforge/          PadForge's own skill for assistants, embedded in the exe (#600)
├── screenshots/              Captured UI images the README uses
├── .github/                  Issue templates, the build workflow, and the issue and discussion automation workflows
├── nuget-local/              Local NuGet source (the MIDI Services App SDK runtime's projection)
├── nuget.config               Registers nuget.org + nuget-local/ as package sources
├── global.json                Pins the .NET SDK to the 10.0 band (10.0.100, rollForward latestFeature, no previews)
├── .gitattributes             `* text=auto`: every text file is stored with LF
│
└── tools/                    Standalone utilities, NOT part of PadForge.sln
    ├── DsuDiag/              DSU/Cemuhook diagnostic client
    ├── Ds4InputDump/         DS4 raw HID input dump (Sony Report 0x01 passthrough debug)
    ├── PersonaVerify/        WASAPI consumer-side check of HIDMaestro composite USB personas
    ├── SteamWorkshopSmoke/   Manually-run smoke harness for the live Steam network paths
    ├── SteamWorkshopSweep/   Wild-corpus regression sweep for the Workshop config translator
    ├── WdgProbe/             Runs the app's own ACPI _WDG / WMI learner path outside the app
    ├── OutputFamilyProbe/    Creates one virtual controller of each family through PadForge's own code
    │                         and reads what Windows delivers
    ├── combomeasure/         WPF width-measurement harness for the pad page's lighting pickers, every language
    ├── rowmeasure/           WPF width-measurement harness for fixed-size rows, every language
    ├── l10n/                 Translation checker, resx writer, and the rules every translation passes
    ├── deploy.ps1            Copy the published exe to C:\PadForge and restart
    └── *.ps1 / *.py          Screenshot capture, UIA diagnostics, runtime traces, asset
                              generation (see Development Scripts)
```

Line endings are repo-enforced. `.gitattributes` opens with a `* text=auto` rule, so a text file committed from a CRLF working tree is still stored with LF. A CRLF copy of one file once turned a 167-line change into a 12,000-line diff. Narrower rules set the exceptions. The BthPS3 and BthPS3PSM INFs are stored and checked out byte for byte (`-text`), because a signed catalog hashes the exact bytes of each INF it covers and two of upstream's signed INFs mix CRLF lines with one bare LF. Converting them in either direction makes the catalog reject them, and `BthPs3DriverUpgradeTests` pins the SHA-256 of every bundled BthPS3 file so such a checkout fails the suite. The DualShock 3 WinUSB INF is signed on the machine that installs it and checks out with CRLF. `*.sh` scripts check out with LF, because bash reads a carriage return as part of each command.

## Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| .NET SDK | 10.0 | `net10.0-windows10.0.26100.0` target framework. `global.json` asks for 10.0.100 or a later 10.0 feature band, no previews |
| Windows SDK | 10.0.26100.57 | Set via `WindowsSdkPackageVersion` in App csproj |
| Windows | 10 or 11 | WPF builds on Windows only. An x64 machine builds both the x64 and the ARM64 exe |
| Clone folder | About 125 characters or fewer | The build runs `cswinrt.exe`, which cannot write past Windows' 259-character path limit. The App project refuses a deeper clone with a message (`RefuseCsWinRTPathPastLimit`) |
| Visual Studio (optional) | 2022+ | Not required. Its own MSBuild runs on .NET Framework, which lacks the Brotli the art packer needs, so build with the `dotnet` CLI |

Minimum supported OS: Windows 10 1809 (build 17763), set via `SupportedOSPlatformVersion` in the App csproj.

All native DLLs, the HidHide installer, and model assets are checked into the repository. The build downloads nothing beyond the NuGet restore. Windows MIDI Services adds no download to the build: the in-box API is part of Windows, and the build reads its metadata from `Resources/WinMD`. The App SDK runtime that the Settings card installs downloads at run time, never at build time.

## Build Commands

### Debug Build

```bash
dotnet build -c Debug
```

Output: `PadForge.App/bin/Debug/net10.0-windows10.0.26100.0/win-x64/`

Suitable for development and debugging. **Not deployable**. Produces about 400 loose files, the self-contained .NET runtime among them, instead of one exe.

### Release Build

```bash
dotnet build -c Release
```

Output: `PadForge.App/bin/Release/net10.0-windows10.0.26100.0/win-x64/`

Not deployable. Use `dotnet publish` for deployment.

### Publish (Portable Deployment)

```bash
dotnet publish -c Release
# or explicitly:
dotnet publish PadForge.App/PadForge.App.csproj -c Release
```

Output: `PadForge.App/bin/Release/net10.0-windows10.0.26100.0/win-x64/publish/`

| File | Description |
|------|-------------|
| `PadForge.exe` | single-file self-contained, about 310 MB for the x64 publish of 7.0.0. The only file in the publish directory |

For Windows on ARM (since 4.5.1), add the runtime identifier:

```bash
dotnet publish PadForge.App/PadForge.App.csproj -c Release -r win-arm64
```

Output: `PadForge.App/bin/Release/net10.0-windows10.0.26100.0/win-arm64/publish/`, one `PadForge.exe`. It cross-compiles on an x64 machine. With no `-r` the build is x64, so every existing command produces what it always has. See [Building for ARM64](#building-for-arm64) for what differs.

`SDL3.dll`, `libusb-1.0.dll`, `xinput1_4.dll`, `HAR.dll`, `Interhaptics.RazerProvider.dll`, `iCUESDK.x64_2019.dll`, `MysticLight_SDK_x64.dll` and the three Visual C++ runtime files are `<Content>` items in the App csproj, and the Vosk package's own targets add `libvosk.dll` plus the MinGW runtime it links against (`libgcc_s_seh-1.dll`, `libstdc++-6.dll`, `libwinpthread-1.dll`). A plain x64 `dotnet build` drops all fourteen beside the output assembly. On publish they are folded into the bundle by `IncludeNativeLibrariesForSelfExtract`, and the publish directory holds `PadForge.exe` alone.

The custom gamepad mapping database ships embedded in the assembly, not as a loose file. See [gamecontrollerdb_padforge.txt](#gamecontrollerdb_padforgetxt) under Embedded Resources.

> **Critical:** Always use `dotnet publish` for deployment, never `dotnet build`. The project is configured for single-file self-contained publish. `dotnet build` produces non-functional multi-file output.

### Run Tests

```bash
dotnet test -c Release
```

Runs both xunit suites in the solution:

| Project | Covers | Notes |
|---------|--------|-------|
| `PadForge.Tests` | App + Engine | References the same pre-built `HIDMaestro.Core.dll` the App uses (the FFB decoder tests construct SDK types). Builds `PadForge.NativeChecks` and `PadForge.PluginProbe` without taking their assemblies, and starts them as child processes |
| `PadForge.SteamWorkshop.Tests` | Workshop client | Offline only: VDF fixtures under `Fixtures/`, hand-reviewed translation snapshots under `Golden/`. No test touches the live Steam network |

The live Steam network paths are exercised by the manually-run `tools/SteamWorkshopSmoke` harness instead.

### What the tests leave alone

A test run leaves the PC it runs on as it found it, apart from files in the temp folder, and reaches no other program or machine. Every call in the app, the engine and the workshop library that would change it is refused in the test process, by a flag that only a test assembly sets in a `[ModuleInitializer]`. The flags are false in the app, where each call runs as written. A test hands the code a fake, a seam, a path of its own, or a server of its own on 127.0.0.1. Reads of the PC are not refused, and neither are the app's own files in its own folders, with these exceptions. The device tree walk behind a device's link (`DeviceTransport`) is refused, so a row's link is what its path and ids say on any machine the tests run on. A problem recording made in a test reads no driver state, no Application log, no Downloads folder and no controller through XInput, DirectInput or Raw Input, and an install names no folder of the bench's own user. Each of those answers from a test's own seam or not at all.

The refusals matter most in a mutation run, which builds the code with one check removed and so runs code no test ran before. Such a build started SteamVR from the test process on 2026-10-11 and again on 2026-10-12.

| Refused in the test process | Asked at | Tests |
|-----------------------------|----------|-------|
| A VR runtime's library or instance | `VrRuntimeGate` | `VrRuntimeOffLimitsTests` |
| A virtual MIDI device, a MIDI session, a WinMM port, the MIDI service's restart, the endpoint sweep | `MidiVirtualController`, the three MIDI backends, `MidiServiceRecovery`, `MidiEndpointJanitor` | `MachineOffLimitsTests`, `MidiServiceOffLimitsTests` |
| The driver installer's process starts, downloads, registry writes and folder deletes outside the temp folder | `DriverInstaller` | `MachineOffLimitsTests` |
| HidHide's control device and a USB hub port cycle | `HidHideController` | `HidHideOffLimitsTests` |
| A real HID collection opened or written through the shared HID helpers | `RealHidAccess` | `HidDevicesOffLimitsTests`, `HidppOffLimitsTests`, `LampArrayOffLimitsTests` |
| The lock Razer's programs share | `RazerGuard` | `RazerMutexOffLimitsTests` |
| A bound TouchSense mouse, and a vendor USB driver change | `RealTouchSenseAccess`, `VendorUsbDriverInstaller` | `TouchSenseOffLimitsTests` |
| The update check, its download and its helper | `UpdateService` | `UpdateServiceOffLimitsTests` |
| A device opened by a writer that makes its own handle, SDL's device layer, the smart card service | `DirectDeviceAccess` | `TestHostFenceTests` |
| A page, a folder or a program handed to the shell, and the clipboard | `ShellLaunch` | `TestHostFenceTests` |
| A socket or a listener bound beyond loopback | `NetworkListenerGate` | `NetworkListenerGateTests`, `TestHostListenerTests` |
| A Bluetooth link dropped, a controller powered off, a device paired or rebound | `BluetoothLinkHelper` | `TestHostFenceTests` |
| A virtual controller device, the HIDMaestro context, the sweep of the PC's virtual controllers | `HMaestroVirtualController` | `TestHostFenceTests` |
| The FreeTrack memory and mutex every tracker shares | `FreeTrackReader` | `TestHostFenceTests` |
| Injected keys, buttons, cursor moves and touches, and low-level hooks | `InputHookManager` | `TestHostFenceTests` |
| The logon task | `StartupHelper` | `TestHostFenceTests` |
| The DualShock 3 drivers and their certificate, the radio cycle, the pairing records | `Ds3DriverInstaller` | `TestHostFenceTests` |
| The web controller's certificate, its http.sys binding and its firewall rules | `WebControllerTls` | `TestHostFenceTests` |
| The mutexes other analog keyboard programs share | `AnalogKeyboardNamedMutex` | `TestHostFenceTests` |
| A tablet collection captured or restarted | `TabletNative` | `TestHostFenceTests` |
| Sound played on an audio endpoint, an output's mute, the master volume, a program's volume in the mixer, an endpoint switched on, the default output | `AudioEndpointAccess` | `TestHostFenceTests` |
| Razer's Chroma server and Sensa runtime, SteelSeries GG, Logitech's LED engine and G-key library | `VendorProgramGate` | `TestHostFenceTests` |
| A call, a datagram, a web request or a name lookup beyond loopback | `OutboundNetworkGate` | `TestHostFenceTests` |
| A request to Steam, and the Steam client's connect | `SteamHttp` | `TestHostFenceTests`, `SteamOffLimitsTests` |
| A pipe served or written to under the name a running PadForge serves | `ExternalControlService` | `TestHostFenceTests` |
| A DSU server on the port every DSU client polls | `DsuMotionServer` | `TestHostFenceTests` |
| A game mod server on the port every DSX mod sends to, and the port files the mods read | `GameModServer`, `GameModPortFiles` | `TestHostFenceTests` |
| A telemetry row bound to a game's port, and Assetto Corsa's shared memory | `GameTelemetryDevice`, `KunosSharedMemory` | `TestHostFenceTests` |
| The start of a display capture, Remote Play's included | `ScreenColorSource` | `TestHostFenceTests` |
| Windows' video encoders and decoders looked for or opened | `MediaFoundation` | `TestHostFenceTests` |
| A give-back task registered or deleted in Task Scheduler | `GiveBackTask` | `TestHostFenceTests` |
| A laptop's lighting set through its ACPI device or WMI method, a serial port opened, the mainboard name read through WMI | `OwnLightingChannels`, `AsusAuraCoreLighting` | `TestHostFenceTests` |
| A connection to an OpenRGB SDK server, OpenRGB's process opened for its command line, its settings file read | `OpenRgbTcpLink`, `OpenRgbServerPort` | `TestHostFenceTests` |
| The iCUE SDK's library loaded | `IcueSdkNative` | `TestHostFenceTests` |
| The PC's keyboard layout read, which a reWASD import reads every key through | `DirectInputKeys` | `TestHostFenceTests` |
| The question which program the window in front belongs to, asked to tell when a game has closed (#629) | `GameProgramWatch` | `TestHostFenceTests` |
| Windows' full-screen magnifier zoom (#585) | `MagnifierNative` | `TestHostFenceTests` |
| `xinput1_4.dll` loaded for OpenXInput's slot identity call (#583) | `XInputSlotIdentity` | `TestHostFenceTests` |
| The GameInput service, which HIDMaestro's context asks `sc.exe` about and starts as it is built | A flag inside the HIDMaestro SDK, set through reflection by `GameInputServiceOffLimits` | `TestHostFenceTests` |
| The Automation pipe of a PadForge running on the PC, served in its place or opened by the copy an assistant starts (#600) | `AutomationPipe`, `PipeOwner` | `TestHostFenceTests`, `AutomationPipeTests` |
| A PadForge running on the PC: its windows looked up or posted to, its lock opened, its exit waited for (#600) | `RunningCopy` | `TestHostFenceTests` |
| The console of whatever started the tests, and a message box | `CallerConsole` | `TestHostFenceTests` |
| A copy of the exe started with administrator rights | `StartWithRights` | `TestHostFenceTests` |
| A plugin started from anywhere but the test host's own folder (#600) | `PluginLauncher` | `TestHostFenceTests`, `PluginLauncherTests` |
| A tunnel program for the web helper (#600) | `WebTunnels` | `TestHostFenceTests` |
| The bench user's own folders named for an install, and any program an install starts (#600) | `UserFolders`, `UserInstall` | `TestHostFenceTests` |
| A recording written to the bench's temp folder, the Downloads folder read, the Application log read for crashes (#600) | `RecordingFolder`, `NativeCrashRecord` | `TestHostFenceTests` |
| A controller read through XInput, a force-feedback device asked through DirectInput, a game controller looked up in Raw Input, while a test records (#600) | `XInputReadBack`, `ForceActuators`, `RecorderReaders` | `TestHostFenceTests` |
| A dialog placed on a monitor, where the desktop's clicks would reach it | `DialogWindow` | `TestHostFenceTests`, `DialogFrameTests` |
| The Touch Controller's Arrange surface and touch windows placed on a monitor (#599) | `TouchControllerArrangeWindow`, `TouchControllerOverlay` | `TestHostFenceTests` |
| A window that shows another PC put on the desktop, with its bar, its flyout and its player | `WatchWindow` | `TestHostFenceTests` |
| A Raw Input usage registered or taken away by the precision touchpad reader or the Raw Input listener | `PrecisionTouchpadReader`, `RawInputListener` | `TestHostFenceTests`, `RawInputMousePauseTests` |

`TestHostFenceTests` also lists every call of a kind that reaches the machine: process starts, clipboard writes, input imports, `CreateFile` imports, pipes, sound outputs, libraries loaded by path, and network clients. `TestHostListenerTests` lists every socket. A new call of one of those kinds fails its list until it is read and either given a refusal or entered as one that needs none.

Code that reaches the machine in a new way gets its refusal in the same change: a flag on the class that makes the call, a `[ModuleInitializer]` in `TestHostFences.cs` that sets it, and a row in `TestHostFenceTests`.

## Single-File Publish Configuration

The App csproj defines these publish properties:

```xml
<!-- Single-file portable publish: dotnet publish -c Release -->
<PropertyGroup>
  <RuntimeIdentifiers>win-x64;win-arm64</RuntimeIdentifiers>
  <RuntimeIdentifier Condition="'$(RuntimeIdentifier)' == ''">win-x64</RuntimeIdentifier>
  <NativeArch Condition="'$(RuntimeIdentifier)' == 'win-arm64'">arm64</NativeArch>
  <NativeArch Condition="'$(NativeArch)' == ''">x64</NativeArch>
  <PublishSingleFile>true</PublishSingleFile>
  <SelfContained>true</SelfContained>
  <IncludeNativeLibrariesForSelfExtract>true</IncludeNativeLibrariesForSelfExtract>
  <EnableCompressionInSingleFile>true</EnableCompressionInSingleFile>
  <DebugType>embedded</DebugType>
</PropertyGroup>
```

| Property | Value | Effect |
|----------|-------|--------|
| `RuntimeIdentifiers` | `win-x64;win-arm64` | The two architectures the project restores and builds for |
| `RuntimeIdentifier` | `win-x64` unless `-r` says otherwise | x64 stays the default, so an unadorned command builds what it always has |
| `NativeArch` | `x64` or `arm64` | The resource folder the native DLLs for this build come from. Every architecture-specific `<Content>` item is keyed on it |
| `PublishSingleFile` | `true` | Bundles all managed assemblies into one exe |
| `SelfContained` | `true` | Embeds .NET 10 runtime (no install needed on target) |
| `IncludeNativeLibrariesForSelfExtract` | `true` | Packs native DLLs into the exe. Extracted to temp dir at runtime |
| `EnableCompressionInSingleFile` | `true` | Compresses the bundle to reduce exe size |
| `DebugType` | `embedded` | Embeds debug symbols in assemblies (no `.pdb` files). Preserves stack traces for crash diagnostics |

**Note:** `RuntimeIdentifier` sits in a plain `PropertyGroup` with no publish-only condition, so `dotnet build` also targets `win-x64` and produces a RID-specific output folder.

### Building for ARM64

Built since 4.5.1, though its virtual controllers did not work with HIDMaestro until 6.0. PadForge 6.0 was tested on a Surface Pro with a Snapdragon X2 Plus under Windows 11: a DualSense over Bluetooth on an Xbox virtual controller, hidden with HidHide. The checks for the other ARM64 paths on this page are static.

Every bundled native binary sits in a folder named for its architecture: `Resources/SDL3/x64` and `Resources/SDL3/arm64`, and the same pair for `OpenXInput` and `VisualCpp`. `Interhaptics`, `Corsair` and `MysticLight` have an `x64` folder only. `NativeBinaryArchitectureTests` reads the PE header of every `.dll` and `.sys` in an `x64` or `arm64` folder under `Resources` and fails when a file's machine type differs from its folder name. It exists because Microsoft's own ARM64 redist folder ships a `vcruntime140_1.dll` that is an x64 image.

A publish for either architecture is refused by the `RequireBundledNatives` target if `SDL3.dll` or `libusb-1.0.dll` is missing from `Resources/SDL3/<arch>`, or `xinput1_4.dll` from `Resources/OpenXInput/<arch>`, an x64 publish if `iCUESDK.x64_2019.dll` is missing from `Resources/Corsair/x64` or `MysticLight_SDK_x64.dll` from `Resources/MysticLight/x64`, and an ARM64 publish if `libvosk.dll` is missing from `Resources/Vosk/arm64`. Those `Content` items are conditioned on `Exists`, so without that target a missing DLL would publish anyway, and the auto build runs no tests that would notice. Without `SDL3.dll` the input engine cannot start. Without `libusb-1.0.dll` wired Switch 2 controllers and the GameCube adapter never open, which is the 4.5.0 regression. Without the fork's `xinput1_4.dll` SDL loads the system one and PadForge reads its own virtual controllers back as input. The same target refuses any runtime other than `win-x64` and `win-arm64`, which would otherwise be handed the x64 libraries. A plain `dotnet build` is let through with a message. `SDL3.dll` and `xinput1_4.dll` come from the forks, the ARM64 pair cross-compiled with `cmake -A ARM64`.

The `RefuseInBoxMidiBinaries` target runs after `ComputeResolvedFilesToPublishList` and refuses a publish whose file list carries anything named `Windows.Devices.Midi2` (the DLL, `.pri` or `.pdb` from Microsoft's preview package, which NuGet copies from its `runtimes/win-*/native` folder by itself). PadForge uses the copy of the in-box API that Windows installs in System32 and ships none of its own. The project takes only the metadata, `Resources/WinMD/Windows.Devices.Midi2.winmd` from the 0.99.88-preview.10 package, as a `CsWinRTInputs` item with `CsWinRTIncludes` set to `Windows.Devices.Midi2`, and C#/WinRT 2.3.1 compiles the projection into `PadForge.dll`. C#/WinRT 2.3.1 resolves the Windows metadata it needs from an installed Windows SDK, so the build machine needs the Windows 11 SDK (10.0.26100).

Three features have a native half, and `PadForge.Engine/Common/PlatformSupport.cs` decides each one by the architecture that half follows:

| Feature | Decided by | On ARM64 |
|---|---|---|
| HidHide | Machine architecture (`OSArchitecture`) | A kernel driver has to match the machine, so the choice follows the machine and not the build. An ARM64 machine gets HidHide's ARM64 driver (`Resources/HidHideArm64/HidHide_ARM64.zip`, driver 1.6.280.0), installed with HidHide's tool (`nefconc.exe`, nefcon 1.20.0, ARM64). An x64 machine gets the x64 MSI, which only the x64 build embeds |
| Vosk voice engine | Process architecture (`ProcessArchitecture`) | The ARM64 build bundles `Resources/Vosk/arm64/libvosk.dll`. The Vosk package carries the x64 one. Both builds embed the model |
| Razer Sensa HD haptics | Process architecture | Not available. The Interhaptics SDK ships for Win32 and x64 only, and Razer lists Synapse for x86-64 Windows only. The Razer Sensa row never opens (#494), and loading settings that turned the old Sensa switch on only clears it |

Each rule names the architectures that have the native half and answers false for every other.

`HidHideArm64Installer` performs upstream's documented manual install in the order HidHide's own setup uses: `nefconc install HidHide.inf root\HidHide`, then an upper class filter on HIDClass, XnaComposite and XboxComposite, and on removal the filters first, then the device. A class filter entry that names a driver which is not running can stop every keyboard and mouse from starting. HidHide's x64 setup ships a watchdog service for that and an ARM64 install has none. So the filters are added only after the driver's control device opens, a removal that stops part way with the device node still in tries to put them back, and at startup on an ARM64 machine PadForge takes out a filter entry whose service is gone, or is registered and stopped, which is the watchdog's own condition. nefcon's `remove` takes the device node alone, so the service and the driver package stay, as they do after HidHide's own uninstall. Nothing registers this install with Windows Installer, so "installed" is read from the service, the device node and the HIDClass filter. `HidHideArm64InstallerTests` pins that order and the hashes of both bundled files.

Nobody publishes `libvosk.dll` for Windows ARM64. Vosk's maintainer wrote the recipe for one (vosk-api 1b308a30, `travis/Dockerfile.winaarch64`) and never shipped its output. `tools/build-libvosk-arm64.sh` is that recipe with the same flags and every source pinned to a commit, run from Git Bash with a portable llvm-mingw toolchain. It refuses a build folder that is not empty, because what comes out is shipped. Its header lists each difference from upstream with the reason. The DLL links its C++ runtime statically, so it imports `KERNEL32` and the Universal C Runtime alone, where the x64 one needs three MinGW DLLs beside it. The same recipe aimed at x64 produced recognition output identical to the official x64 library, word timings included. Two runs of the script differ in bytes, so the bundled file is pinned by hash, and `BundledVoskArm64Tests` reads its export and import tables and checks that it exports every function the managed binding calls and imports no DLL the ARM64 build lacks. `PlatformSupportTests` pins both halves of that rule on an x64 bench, because each rule is a pure function of the architecture it is handed. An x64 bench cannot tell a live property wired to the machine from one wired to the process, since both are x64 there, so the same tests also pin that wiring in the source.

Four more features load a library the vendor's own software installs, and PadForge has no gate for them because the load itself answers. `LogitechGkey.dll` comes in x64 and x86 only (`LogitechGKeyCatalog`), and the SteamVR input service loads `bin\win64\openvr_api.dll` (`OpenVrConsumerService`), so an ARM64 process gets neither. The Logitech LED engine, which paints the LIGHTSYNC row's devices and any Logitech device a virtual controller lights while G HUB or Logitech Gaming Software runs (#494), and the OpenXR runtime are whatever the registry names, so they work in an ARM64 process only if the vendor registers an ARM64 one. None of these crashes the app. G-keys and OpenXR each show a status line. The LED SDK worker logs the failed load and tries again every 30 seconds while something assigned needs it, and the SteamVR input service logs the failed load and keeps retrying.

One more ARM64 piece lives in the SDL fork. Its Xbox Elite paddle reader (`SDL_XINPUT_PADDLES`) builds for x64 and, since fork commit 55858640d2, for ARM64. It has two routes. The Bluetooth route uses public WinRT calls. The USB and Xbox Wireless Adapter route reads an undocumented format from the Windows GameInput service, so the fork switches it on only where the files behind that format belong to a version family it has read, by product version: `GameInputSvc.exe` and `GameInput.dll` 0.2309.26100 from revision 8875, `Windows.Gaming.Input.dll` 10.0.26100 from 8737 and `drivers\xboxgip.sys` 10.0.26100 from 8972. `GameInputRedist.dll` is optional, and must be major version 3 when it is there. That is Windows 11 24H2 or 25H2 at build 26100.8973 or 26200.8973 (July 28, 2026) or later. On Windows 10 and older Windows 11 the route stays off, and paddles are read over Bluetooth only. The version resource carries no architecture, so one table serves x64 and ARM64. Until fork commit 64f0e367b7 the check was five exact file hashes. They matched the Windows updates dated 2026-08-27 to 2026-09-14 with GameInput redistributable 3.3.221.0, and no ARM64 installation (hifihedgehog/SDL#32). When the route stays off, the joystick's `SDL.joystick.xinput.paddle.error` property holds the reason. PadForge shows that reason on the device's panel.

The reader is C++, so `SDL3.dll` imports `msvcp140.dll` on both architectures, and `vcruntime140_1.dll` on x64, where that file's exception handler exists. Neither `msvcp140.dll` nor `vcruntime140.dll` carries an `Exists` condition, so a missing one stops the build and names it. `BundledSdlRuntimeImportsTests` reads each bundled `SDL3.dll` for the runtime DLLs it names and fails when one is not in that architecture's `Resources/VisualCpp` folder. It was written before the ARM64 reader was delivered and failed on that delivery, which is how the ARM64 `msvcp140.dll` came to be bundled with it.

Vosk's NuGet targets add their win-x64 natives whenever the BUILD machine is Windows, whatever the target. `DropX64OnlyNativesOnArm64` takes them back out of an ARM64 build, which gets its own `libvosk.dll` from a `Content` item. An ARM64 publish without that file is refused by `RequireBundledNatives`.

Drivers follow the machine. HIDMaestro 2.4.5 and BthPS3 3.2.1 each carry an x64 and an ARM64 payload. On Windows on ARM every HIDMaestro virtual controller is a USB device on usbip-win2's host controller, which HIDMaestro installs in place of its own driver. Both builds embed both BthPS3 payloads, because the driver is chosen by the machine and not by the build. `Ds3DriverInstaller.SignDriverPackage()`, which signs the DualShock 3 WinUSB package and every package `VendorUsbDriverInstaller` writes, writes its catalog for `_v100_ARM64_RS3` on an ARM64 machine (`DriverPackageCatalog.OsAttribute`, fed `RuntimeInformation.OSArchitecture`). The ARM64 attribute names a Windows release, and RS3 is the first on ARM64. On a PC that enforces Code Integrity, such as an ARM64 Surface with Memory integrity on, Windows refuses that package for its signature. `Ds3DriverInstaller` remembers the refusal until the next start, does not offer the package again, and binds the pad to Windows' own WinUSB driver instead (`BindInboxWinUsb`). On a Surface Pro with Memory integrity on, PadForge 6.1 pairs a DualShock 3 by USB and connects it over Bluetooth through BthPS3. Windows MIDI Services needs nothing from the build on either architecture.

## Project Configuration Details

### PadForge.App.csproj

```xml
<PropertyGroup>
  <OutputType>WinExe</OutputType>
  <TargetFramework>net10.0-windows10.0.26100.0</TargetFramework>
  <SupportedOSPlatformVersion>10.0.17763.0</SupportedOSPlatformVersion>
  <WindowsSdkPackageVersion>10.0.26100.57</WindowsSdkPackageVersion>
  <RootNamespace>PadForge</RootNamespace>
  <AssemblyName>PadForge</AssemblyName>
  <UseWPF>true</UseWPF>
  <UseWindowsForms>true</UseWindowsForms>  <!-- For NotifyIcon system tray -->
  <LangVersion>latest</LangVersion>
  <Nullable>disable</Nullable>
  <ImplicitUsings>enable</ImplicitUsings>
  <GenerateAssemblyInfo>false</GenerateAssemblyInfo>  <!-- Manual AssemblyInfo.cs -->
  <AllowUnsafeBlocks>true</AllowUnsafeBlocks>
  <StartupObject>PadForge.Program</StartupObject>
</PropertyGroup>
```

Settings that matter here:

| Property | Value | Purpose |
|----------|-------|---------|
| `TargetFramework` | `net10.0-windows10.0.26100.0` | .NET 10 + Windows SDK 26100 (Win 11 24H2). Enables WinRT APIs. |
| `SupportedOSPlatformVersion` | `10.0.17763.0` | Minimum OS: Windows 10 1809 |
| `WindowsSdkPackageVersion` | `10.0.26100.57` | Pins Windows SDK NuGet package version |
| `UseWindowsForms` | `true` | `NotifyIcon` system tray only (not WinForms UI) |
| `GenerateAssemblyInfo` | `false` | Uses manual `Properties/AssemblyInfo.cs` |
| `Nullable` | `disable` | Nullable reference types not used |
| `AllowUnsafeBlocks` | `true` | Unsafe code in the App project |
| `StartupObject` | `PadForge.Program` | The process's entry is `Program.Main`, which decides before any WPF assembly loads. A give-back task's run (`GiveBackRun`) answers there, because at a boot it runs in a session with no desktop. A client start (`ClientRun`) hands its switches to the running copy or serves an assistant, with its caller's rights. A start without administrator rights starts the exe again with them (`StartWithRights`). Every other start goes on to `App` |

**WinForms implicit using removal**. Prevents `System.Drawing` / `System.Windows.Forms` ambiguity with WPF types:
```xml
<ItemGroup>
  <Using Remove="System.Drawing" />
  <Using Remove="System.Windows.Forms" />
</ItemGroup>
```

### PadForge.Engine.csproj

```xml
<PropertyGroup>
  <AllowUnsafeBlocks>true</AllowUnsafeBlocks>
  <TargetFramework>net10.0-windows</TargetFramework>
  <RootNamespace>PadForge.Engine</RootNamespace>
  <AssemblyName>PadForge.Engine</AssemblyName>
  <LangVersion>latest</LangVersion>
  <Nullable>disable</Nullable>
  <ImplicitUsings>enable</ImplicitUsings>
  <GenerateAssemblyInfo>false</GenerateAssemblyInfo>
  <DebugType>embedded</DebugType>
</PropertyGroup>
```

The Engine targets `net10.0-windows` (no specific SDK version needed). SDL3 and system interop use raw `[DllImport]` P/Invoke. The only NuGet references are the Remote Link crypto packages (see below).

### Assembly Versioning

App, Engine, and SteamWorkshop share one version via `SharedVersion.cs` at the repo root. All three csproj files link it in:

```xml
<Compile Include="..\SharedVersion.cs" Link="Properties\SharedVersion.cs" />
```

`SharedVersion.cs` carries `AssemblyVersion` and `AssemblyFileVersion`. The assemblies cannot drift apart because they compile against the same file. `Properties/AssemblyInfo.cs` in the App and the Engine carries the other assembly metadata (title, copyright, COM GUID, and theme info in the App). The SteamWorkshop one carries only `InternalsVisibleTo`. None of them carries version attributes. Every project sets `<GenerateAssemblyInfo>false</GenerateAssemblyInfo>` so the build does not regenerate either file.

**Important:** Edit `SharedVersion.cs` to bump the version. Never re-introduce `AssemblyVersion` to `Properties/AssemblyInfo.cs`. It would override the shared version on whichever assembly carries it and the drift guard breaks. GitHub Releases use git tag names (e.g., `v4.4.0`) as the user-facing version, but the binary's `AssemblyVersion` should match. The current shared version is `7.0.0.0`.

### Build Identity

Every build between two releases carries the same version, so the App also stamps the commit it was built from. The `StampBuildIdentity` target in the App csproj runs before `CoreCompile`, reads `git`, and writes `PadForgeBuildIdentity.g.cs` into the intermediate folder with three `AssemblyMetadata` attributes: the commit count (`PadForgeBuildNumber`), the seven-character hash (`PadForgeCommit`) and the full hash (`PadForgeCommitSha`). It stamps them only in a full, non-shallow clone of this repository whose `HEAD` holds `PadForge.App/PadForge.App.csproj`. A shallow clone, a tree with no git, or a checkout nested inside another repository stamps nothing. The target clears the three properties before it reads git, so a `/p:` override on the command line does not reach the exe.

`BuildIdentity.Display` turns the stamp into the text the Diagnostics card's App Version shows, for example `4.5.3 (r3682@176208e)`, or the version alone when nothing was stamped. The in-app updater orders dev builds by the commit count. See [Updates Internals](updates-internals.md#build-identity).

## NuGet Dependencies

### PadForge.App

| Package | Version | Source | Purpose |
|---------|---------|--------|---------|
| **CommunityToolkit.Mvvm** | 8.4.2 | nuget.org | MVVM: `ObservableObject`, `RelayCommand` |
| **Concentus** | 2.2.2 | nuget.org | Pure-C# Opus encoder and decoder for the DualSense Bluetooth speaker and microphone streams. The Engine references it too, for Remote Play's sound |
| **HelixToolkit.Core.Wpf** | 2.27.3 | nuget.org | 3D viewport rendering (OBJ model loading, camera, lighting) |
| **Microsoft.Windows.CsWinRT** | 2.3.1 | nuget.org | Generates the projection of the in-box `Windows.Devices.Midi2` from `Resources/WinMD` at build time |
| **ModelContextProtocol.Core** | 2.4.0 | nuget.org | The Model Context Protocol's C# SDK, core package only (Apache-2.0): the server assistants reach over the Automation pipe, and the copy of `PadForge.exe` an assistant starts (#600). It brings the Microsoft.Extensions.AI, Logging and DependencyInjection abstractions. No hosting package and no ASP.NET Core |
| **Microsoft.Windows.Devices.Midi2** | 1.0.16-rc.3.7 | **nuget-local/** | Projection of the Windows MIDI Services App SDK runtime: Microsoft's install, or the build the Settings card installs |
| **NAudio.Wasapi** | 2.2.1 | nuget.org | WASAPI capture, playback and endpoint enumeration, Media Foundation decode, and mixing through its NAudio.Core dependency: the controller speaker mirror, macro sounds, voice-macro microphones, bass shakers, bass-driven rumble detection, and Remote Play's capture of the PC's sound |
| **Nefarius.Utilities.DeviceManagement** | 6.1.0 | nuget.org | Driver-store install, class filters, and USB CyclePort for the DualShock 3 Bluetooth stack (same library BthPS3's own installer uses) and for releasing a hidden USB controller |
| **System.Management** | 10.0.13 | nuget.org | WMI queries behind the handheld hidden-button learner (ACPI `_WDG` event classes) |
| **System.Speech** | 10.0.13 | nuget.org | SAPI recognizer behind the voice-macro trigger (#317) |
| **Vosk** | 0.3.38 | nuget.org | Offline recognizer for voice macros (Apache-2.0, Alpha Cephei). Phrase-list grammar with an `[unk]` bucket, so non-phrase audio decodes as unknown. Its targets file also copies `libvosk.dll` and the MinGW runtime into the output |
| **WPF-UI** | 4.3.0 | nuget.org | Fluent Design theme for WPF (dark mode, NavigationView, controls) |

`HIDMaestro.Core` (the virtual controller client) is a project `<Reference>` with a `HintPath` into `Resources/HIDMaestro/`, not a NuGet package. The shipped DLL reports file version `2.4.5.0`. The csproj comment that names the shipped build is hand-maintained, so when the two disagree the DLL's own file version is the authority.

The App also holds `<ProjectReference>`s to `PadForge.Engine` and `PadForge.SteamWorkshop`, and one to `PadForge.DsxStandIn` that takes no assembly (`ReferenceOutputAssembly="false"`): the `EmbedDsxStandIn` target embeds the exe it builds as `PadForge.DsxStandIn.exe`, and a build without it stops.

### PadForge.SteamWorkshop

| Package | Version | Purpose |
|---|---|---|
| **SteamKit2** | 3.5.0 | Steam protocol client (LGPL-2.1: its license.txt grants 2.1 or any later version, its package metadata says LGPL-2.1-only) for the anonymous CM session behind Workshop config lookup. Pinned exactly: Valve adjusts the Steam protocol periodically and SteamKit2 catches up in point releases |

The Workshop client is the #9 community config import feature. Every client constructor checks `ISteamWorkshopGate` and throws when the user has not opted in, so no network work can happen until the "Enable Community Configs" toggle in Settings (backed by `EnableCommunityConfigLookup`) is on.

### PadForge.Engine

| Package | Version | Purpose |
|---|---|---|
| **BouncyCastle.Cryptography** | 2.7.0 | X25519 / Ed25519 / ChaCha20-Poly1305 for Remote Link pairing and transport, on the Win10 1809 floor where the in-box AEAD is gated to Win11 22000+, and the DTLS handshake of Remote Play with a browser |
| **Concentus** | 2.2.2 | Pure-C# Opus encoder and decoder for Remote Play's sound |
| **System.Security.Cryptography.ProtectedData** | 10.0.13 | DPAPI at-rest protection for this PC's Remote Link identity key |

All SDL3 and system interop still uses raw `[DllImport]` P/Invoke.

### Test Projects

`PadForge.Tests` and `PadForge.SteamWorkshop.Tests` both reference coverlet.collector 6.0.4, Microsoft.NET.Test.Sdk 17.14.1, xunit 2.9.3, and xunit.runner.visualstudio 3.1.4. `PadForge.Tests` also references Jint 4.17.0, a JavaScript interpreter its web-page tests run the pages' scripts in.

### Local NuGet Source (`nuget-local/`)

The Windows MIDI Services App SDK runtime's projection is not on nuget.org. The `.nupkg` is stored locally:

```
nuget-local/Microsoft.Windows.Devices.Midi2.1.0.16-rc.3.7.nupkg
```

`nuget.config` at the solution root registers this folder as a package source:

```xml
<configuration>
  <packageSources>
    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" />
    <add key="local" value="nuget-local" />
  </packageSources>
</configuration>
```

Both `nuget.config` and `nuget-local/` must be present alongside `PadForge.sln` for `dotnet restore` to succeed.

## Native DLLs (Content Items)

Declared as `<Content>` + `CopyToOutputDirectory`, which puts them in `bin/.../publish/` alongside `PadForge.exe` during a non-single-file build. With `PublishSingleFile=true` plus `IncludeNativeLibrariesForSelfExtract=true` (both set in the csproj) the same files get folded into the single-file bundle and extracted to `%TEMP%\.net\PadForge\<hash>\` at first launch. Either way the user never has to drop a DLL alongside the EXE. Single-file deploy is one file.

The full native set in the bundle:

`<arch>` is `x64` or `arm64`, picked by `$(NativeArch)`.

| Library | Origin | Caller | In the ARM64 build |
|---|---|---|:-:|
| `SDL3.dll` | `<Content>`, `Resources/SDL3/<arch>/` | `SDL3Minimal.cs` | Yes |
| `libusb-1.0.dll` | `<Content>`, `Resources/SDL3/<arch>/` | SDL3's HIDAPI backend, loaded at run time by the file name compiled into `SDL3.dll` | Yes |
| `xinput1_4.dll` | `<Content>`, `Resources/OpenXInput/<arch>/` | SDL3's XInput backend, and `BluetoothLinkHelper` for ordinals 108 / 103 | Yes |
| `vcruntime140.dll` | `<Content>`, `Resources/VisualCpp/<arch>/` | `SDL3.dll` | Yes |
| `msvcp140.dll` | `<Content>`, `Resources/VisualCpp/<arch>/` | `SDL3.dll`, for its C++ Elite paddle reader | Yes |
| `vcruntime140_1.dll` | `<Content>`, `Resources/VisualCpp/x64/` | The x64 `SDL3.dll`. It holds an exception handler that exists for the x64 ABI alone | No |
| `HAR.dll` | `<Content>`, `Resources/Interhaptics/x64/` | `SensaHapticsService` (#374), the Razer Sensa row's worker (#494), P/Invoked lazily | No |
| `Interhaptics.RazerProvider.dll` | `<Content>`, `Resources/Interhaptics/x64/` | Loaded by `HAR.dll` as its Razer Sensa backend | No |
| `iCUESDK.x64_2019.dll` | `<Content>`, `Resources/Corsair/x64/` | `IcueSdkNative` (#557), the redist library of Corsair's iCUE SDK 4.0.84, loaded by name while iCUE runs | No |
| `MysticLight_SDK_x64.dll` | `<Content>`, `Resources/MysticLight/x64/` | `MysticLightNative` (#557), the x64 library of MSI's Mystic Light SDK 1.0.0.8, loaded while Mystic Light runs | No |
| `libvosk.dll` | x64: Vosk 0.3.38 package targets. ARM64: `<Content>`, `Resources/Vosk/arm64/` | `Vosk.dll`, behind `VoskVoiceEngine` (#317) | Yes |
| `libgcc_s_seh-1.dll`, `libstdc++-6.dll`, `libwinpthread-1.dll` | Vosk 0.3.38 package targets | MinGW runtime `libvosk.dll` links against | No |

### SDL3.dll and libusb-1.0.dll

```xml
<Content Include="Resources\SDL3\$(NativeArch)\SDL3.dll" Link="SDL3.dll"
         Condition="Exists('Resources\SDL3\$(NativeArch)\SDL3.dll')">
  <CopyToOutputDirectory>PreserveNewest</CopyToOutputDirectory>
</Content>
<Content Include="Resources\SDL3\$(NativeArch)\libusb-1.0.dll" Link="libusb-1.0.dll"
         Condition="Exists('Resources\SDL3\$(NativeArch)\libusb-1.0.dll')">
  <CopyToOutputDirectory>PreserveNewest</CopyToOutputDirectory>
</Content>
```

- **`Link="SDL3.dll"`**. Flattens to output root (next to `PadForge.exe`) instead of preserving the subdirectory path.
- **`Condition="Exists(...)"`**. Build succeeds even if the DLL is absent (e.g., fresh clone).
- **SDL3.dll** is a **custom fork** with WinUSB support for Switch 2 Pro Controller. The fork tree is not inside the PadForge repository. It lives in a sibling `SDL3-build/SDL/` checkout, and only the built DLL is committed here. See [SDL3 Integration](sdl3-integration.md) for build instructions.
- **libusb-1.0.dll** provides WinUSB access for Switch 2 Pro Controller communication. The x64 copy is upstream's `VS2022/MS64` build and the ARM64 copy is upstream's `MinGW-llvm-aarch64` build, both 1.0.29 and both unmodified.
- **SDL loads libusb by a file name compiled into `SDL3.dll`**, and that name has to be a file bundled beside it. The fork's build reads the name off libusb's import library with `dumpbin`. When a Visual Studio update removed the `dumpbin` its build cache pointed at, the fallback was the import library's own name, and the seven x64 DLLs delivered September 10 to 15, 2026 asked Windows for `libusb-1.0.lib`. libusb never loaded, so in PadForge 4.5.0 a wired Switch 2 Pro Controller, Joy-Con 2 or Switch 2 GameCube controller did not work, because `SDL_hidapi_switch2.c` starts each of them through libusb and returns false without it, and the GameCube adapter, which SDL reaches through libusb alone, was never seen. The fork's configure now stops on a name that is not a DLL, and `BundledSdlLibusbNameTests` checks the delivered bytes from PadForge's side for both architectures.

Source location: `PadForge.App/Resources/SDL3/<arch>/`

### xinput1_4.dll (OpenXInput shim)

```xml
<Content Include="Resources\OpenXInput\$(NativeArch)\xinput1_4.dll" Link="xinput1_4.dll"
         Condition="Exists('Resources\OpenXInput\$(NativeArch)\xinput1_4.dll')">
  <CopyToOutputDirectory>PreserveNewest</CopyToOutputDirectory>
</Content>
```

- **OpenXInput-derived.** Forked from `Nemirtingas/OpenXInput` with a HIDMaestro classifier added to the enumeration step so HM virtuals are skipped during slot assignment.
- **Replaces the system `xinput1_4.dll` via DLL search order.** In a loose build the DLL sits in the application directory, which Windows searches before `System32` for non-KnownDLLs. In the single-file exe it is extracted to `%TEMP%\.net\PadForge\<hash>\`, and `App.OnStartup` passes that folder to `SetDllDirectory`, which also puts it ahead of `System32`. Either way, when SDL3 calls `LoadLibrary("xinput1_4.dll")` this copy resolves first and SDL's XInput backend uses it instead of Microsoft's.
- **`devobj.dll` is deliberately not shipped alongside it.** A stub `devobj.dll` would pre-empt `System32\devobj.dll` for the whole process and crash `setupapi.dll` during HID class enumeration. `xinput1_4.dll`'s `devobj.dll` import resolves from `System32` unaided. See [Driver Installation Internals](driver-installation-internals.md).

Source location: `PadForge.App/Resources/OpenXInput/<arch>/`. The ARM64 DLL links the C runtime statically and has the same export table as the x64 one, down to the unnamed ordinals 100 to 104, 108 and 109.

## Embedded Resources

Compiled into the assembly. **Not** visible as separate files in the output.

### gamecontrollerdb_padforge.txt

```xml
<EmbeddedResource Include="gamecontrollerdb_padforge.txt" />
```

Custom SDL gamepad mapping database with PadForge-specific entries (e.g., DualShock 3 via DsHidMini SDF). Embedded under the manifest name `PadForge.gamecontrollerdb_padforge.txt` and streamed to SDL from memory at startup by `InputManager.LoadEmbeddedGamepadMappings()`, one `SDL_AddGamepadMapping` call per line. It is no longer copied to the output folder. Community mappings can be submitted via the GitHub issue template.

Source location: `PadForge.App/gamecontrollerdb_padforge.txt`

### Driver Installers (EmbeddedResource)

```xml
<EmbeddedResource Include="Resources\HidHide_1.5.230_x64.exe"
                  Condition="'$(NativeArch)' == 'x64'" />
```

| Resource | Purpose |
|----------|---------|
| `HidHide_1.5.230_x64.exe` | HidHide setup for x64 machines. Hides physical controllers from other applications. Embedded in the x64 build only, since only that build can run on an x64 machine |
| `HidHideArm64/HidHide_ARM64.zip` | HidHide's Microsoft-signed ARM64 driver package (driver 1.6.280.0), byte for byte as upstream publishes it. Embedded in both builds, because the driver is chosen by the machine and not by the build |
| `HidHideArm64/nefconc.exe` | nefcon 1.20.0, the ARM64 console build. HidHide's own install tool, which `HidHideArm64Installer` runs as a native child process. Embedded in both builds |

The HIDMaestro user-mode driver is **not** managed by `DriverInstaller`. The driver binaries, INF and profiles all ship inside `HIDMaestro.Core.dll` (referenced as a `<Reference>`, so it's bundled into the single-file EXE). `InputManager` calls `HMContext.InstallDriver()` on first start (from `EnsureHMaestroContext()` in `PadForge.App/Common/Input/`), which registers the driver with Windows through `pnputil` from inside PadForge's already-elevated process. No separate installer EXE. On Windows on ARM, and on x64 for the composite USB personas and the profiles whose backend is USB/IP, a virtual controller is a USB device on usbip-win2's host controller, which HIDMaestro installs from the driver it carries the first time such a controller is created. The OpenXInput shim (`xinput1_4.dll` only) ships as `<Content>` and is bundled into the single-file EXE via `IncludeNativeLibrariesForSelfExtract`. `devobj.dll` is deliberately not shipped. See [Driver Installation Internals](driver-installation-internals.md) for why a bundled stub would crash HID class enumeration. The Windows MIDI Services App SDK runtime the Settings card installs is PadForge's own build of Microsoft's runtime, 1.0.17-rc.4.25, published at hifihedgehog/PadForge-MIDI-Runtime (`DriverInstaller.MidiRuntimeReleaseUrl`). It is downloaded when the user clicks Install, run only when its SHA-256 matches the one in the code, and installed with `msiexec /i ... /qn /norestart`.

PadForge v2's vJoy and ViGEmBus installers are no longer bundled. v4 detects either driver on first launch and offers to uninstall via the legacy driver cleanup dialog. See [Driver Installation Internals](driver-installation-internals.md).

### BthPS3 / DS3 Bluetooth Drivers (EmbeddedResource)

```xml
<EmbeddedResource Include="Resources\BthPS3\**\*.*">
  <LogicalName>BthPS3.%(RecursiveDir)%(Filename)%(Extension)</LogicalName>
</EmbeddedResource>
```

Microsoft-signed BthPS3 + BthPS3PSM drivers (nefarius release) and the DS3 WinUSB INF, embedded so the single-file app can install them at DualShock 3 pairing time with no MSI and no external installer. `Ds3DriverInstaller.ExtractDrivers()` walks every manifest resource whose name starts with `BthPS3.`, strips that prefix, and drops the files under `%TEMP%\PadForge\BthPS3Drivers\` before running `pnputil`. The explicit `LogicalName` preserves the subdirectory layout inside the manifest name. The two 3.2.1 INFs that carry a binary, `BthPS3.inf` and `BthPS3PSM.inf`, each name both architectures, `[SourceDisksFiles.amd64]` and `[SourceDisksFiles.arm64]`, and Windows installs the binary that matches the machine, so both builds of PadForge embed both.

| Directory | Contents |
|-----------|----------|
| `Resources/BthPS3/BthPS3/` | `BthPS3.inf`/`.cat` (profile driver) + `BthPS3_PDO_NULL_Device.inf`/`.cat` (raw PDO extension), with `x64/BthPS3.sys` and `ARM64/BthPS3.sys` |
| `Resources/BthPS3/BthPS3PSM/` | `BthPS3PSM.inf`/`.cat` (L2CAP PSM filter), with `x64/BthPS3PSM.sys` and `ARM64/BthPS3PSM.sys` |
| `Resources/BthPS3/WinUSB/` | `ds3_winusb.inf` only (DS3-over-USB WinUSB binding). The matching `ds3_winusb.cat` is not checked in. `Ds3DriverInstaller.SignWinUsbPackage()` regenerates and signs it against this machine's certificate every run, because a stale catalog left by an earlier run still chains and would hand `pnputil` hashes that no longer match the INF. PadForge writes the catalog and the signature in its own process (`Services/DriverPackageCatalog.cs`, through wintrust.dll's catalog functions and mssign32.dll's `SignerSignEx2`), with no Inf2Cat.exe or signtool.exe |

### 3D Model Assets (EmbeddedResource)

```xml
<!-- 3D controller model assets (adapted from Handheld Companion, CC BY-NC-SA 4.0;
     Switch2Pro set split from the purchased hado CGTrader model) -->
<EmbeddedResource Include="3DModels\**\*.jpg" />
```

Only the opaque texture atlases are embedded directly, as JPEG, because JPEG is already compressed. Everything else goes through the `EmbedPackedArt` target described below. Loaded at runtime via `ControllerModelBase.LoadModel()`.

The Sony and Xbox families are split one folder per colorway. The counts below are one colorway's full part set. Not every colorway folder carries its own (see `SharedGeometry` under Packed Art).

| Directory | Colorways | Contents |
|-----------|-----------|----------|
| `3DModels/XBOX360/` | none, flat | 31 OBJ files (Xbox 360 controller parts) |
| `3DModels/XboxSeries/` | 21 (Carbon, Starfield, Robot, Sonic, and so on) | 32 OBJ files each, 34 for Starfield |
| `3DModels/DS3/` | none, flat | 20 OBJ files |
| `3DModels/DS4/` | 2 (JetBlack, MagmaRed) | 37 OBJ files each |
| `3DModels/DualSense/` | 10 (White, Midnight, SpiderMan2, and so on) | 32 OBJ files each, Touchpad split for click-mapping |
| `3DModels/DualSenseEdge/` | 1 (Edge) | 40 OBJ files |
| `3DModels/Switch2Pro/` | none, flat | 32 OBJ files |
| `3DModels/SteamDeck/` | none, flat | 46 OBJ files |
| `3DModels/SteamController/` | none, flat | 33 OBJ files (2015 Steam Controller) |
| `3DModels/SteamController2/` | none, flat | 29 OBJ files (2026 Steam Controller) |

The two Steam Controller sets are meshed from Valve's own STEP releases by `tools/steam_controller_2015_mesh.py` and `tools/steam_controller_2026_mesh.py`. Two follow-up scripts fix up what the conversion left wrong: `steam_controller_2026_pads.py` gives each 2026 trackpad only its own surface, and `steam_deck_stick_well.py` opens the Deck's capped stick wells. The DualShock 3 set is a model bought on CGTrader, split by `tools/dualshock3_mesh.py`.

There is no Xbox One mesh set and no `ControllerModelXboxOne` class. The Series mesh serves Xbox One, Elite, and Adaptive, and the Switch 2 Pro mesh serves both Switch generations. `ControllerModelView` passes a `wantExtraControls` flag so a borrowing profile gets inert meshes for controls it does not have.

### Packed Art (EmbedPackedArt target)

Meshes, transparent atlases and the speech model are too big to ship raw and
compress badly inside the single-file bundle, which deflates each resource on
its own. The `EmbedPackedArt` target runs an inline `PackAssets` task before
`PrepareForBuild` and rewrites all three into Brotli streams:

| Source | Packed as | What the packer does |
|---|---|---|
| `3DModels/**/*.obj` | `.objbr` | Brotli over the mesh text |
| `3DModels/**/*.png` | `.pngbr` | Inflates the IDAT data and re-emits it as one IDAT of stored deflate blocks, then Brotli over the whole file |
| `VoiceModels/*.zip` | `.zipbr` | Re-emits the zip entries stored, then Brotli over the archive |

The PNG and zip cases both follow the same rule: store first, compress once.
Deflating data that is already deflated costs size, so the packer strips the
inner compression and lets Brotli see the raw bytes. That is where most of the
saving comes from. Opaque atlases skip the whole path because they ship as
JPEG.

Two traps the target handles explicitly. Packing is incremental on file
timestamps, so art that has not changed is not repacked and only the first
build pays. And each packed file is named for the resource it becomes, so its
name carries dots. MSBuild reads the segment before the extension as a culture
when it matches one. `Switch2Pro/GL.obj` became
`PadForge._3DModels.Switch2Pro.GL.objbr`, whose `GL` is Galician, and that mesh
was routed into a satellite assembly and disappeared from the pad. The
`EmbeddedResource` items carry `WithCulture="false"` for that reason.

A separate `SharedGeometry` table in `ControllerModelBase` names twelve
colorways whose meshes match a sibling colorway's. Each one keeps only the
meshes that differ, none for most of them, and loads the rest from the
sibling, which drops 352 duplicate meshes from the bundle. Eight Xbox Series
skins (Sonic and the seven Razer editions) carry no meshes at all: they load the
Carbon set whole and bring only their own shell texture.

### Web Controller Assets (EmbeddedResource)

```xml
<!-- Web controller frontend assets (embedded, served by WebControllerServer) -->
<EmbeddedResource Include="WebAssets\**\*" />
```

HTML/CSS/JS for the browser-based virtual controller and for Remote Play's page. Served at runtime by `WebControllerServer`, which runs an `HttpListener` accept loop, not Kestrel.

| File | Purpose |
|------|---------|
| `WebAssets/index.html` | The phone's home page: the layout used last, four common layouts, More Layouts (#574) |
| `WebAssets/js/home_client.js` | Its client: the layout tiles, the finish dots, the viewer's name |
| `WebAssets/css/padforge.css` | The colors and shared parts of every page, the app's dark brushes (#574) |
| `WebAssets/controller.html` | Virtual gamepad UI |
| `WebAssets/touchpad.html` | Touchpad surface UI |
| `WebAssets/menus.html` | Web Menus: a slot's Touch Grid menus as tiles |
| `WebAssets/display.html` | The controller picture page for a stream's browser source (#555): a read-only drawing of a slot's controller, lit from its live output |
| `WebAssets/custom.html` | Custom controller builder UI |
| `WebAssets/answer.html` | The page a paired phone answers PadForge's automation questions on (#600) |
| `WebAssets/gamepad.html` | Browser Gamepad page: forwards a controller paired to the phone or built into the handheld |
| `WebAssets/play.html` | Remote Play's page: the PC's picture with a pad over it |
| `WebAssets/css/controller.css` | Gamepad styling |
| `WebAssets/css/layout_view.css` | Styling of the resting controller drawing the home page's cards and the picture page share |
| `WebAssets/css/pad_widgets.css` | Styling of a custom pad's controls, for the pad's own page and Remote Play's |
| `WebAssets/js/controller_client.js` | WebSocket client logic |
| `WebAssets/js/custom_client.js` | Custom layout client logic |
| `WebAssets/js/pad_fit.js` | Places a custom pad's controls on a screen of any shape, each keeping its size and shape |
| `WebAssets/js/pad_widgets.js` | Draws a custom pad's controls and reads touches on them, for the pad's own page and Remote Play's |
| `WebAssets/js/gamepad_client.js` | Gamepad API reader and WebSocket forwarding for the Browser Gamepad page |
| `WebAssets/js/gamepad_map.js` | Puts a controller the Gamepad API reads into PadForge's slots, for the Browser Gamepad page and Remote Play's |
| `WebAssets/js/layout_view.js` | One controller drawing at rest, shared by the home page's cards and the controller picture page (#555) |
| `WebAssets/js/display_client.js` | The controller picture page's client: it lights the drawing from the slot's live output and shows who plays through Twitch chat. It sends nothing |
| `WebAssets/js/play_client.js` | Remote Play's client: the talk with the PC, the menu, the pad and what it sends |
| `WebAssets/js/play_picture.js` | Remote Play's picture and sound: one WebRTC connection that only receives |
| `WebAssets/js/play_input.js` | Fingers on Remote Play's picture: a touch on the PC, and two fingers that zoom |
| `WebAssets/js/play_touchpad.js` | The same picture as a laptop's touchpad, for small things and for games that take a mouse and no touches |
| `WebAssets/js/play_mouse.js` | A computer's mouse on the picture, and its lock for a game that hides the pointer |
| `WebAssets/js/play_keys.js` | The phone's own keyboard, the row of keys it lacks, and a keyboard that is attached |
| `WebAssets/js/fullscreen.js` | Fullscreen toggle for the web controller pages and Remote Play's, added where the browser supports element fullscreen |
| `WebAssets/js/nipplejs.min.js` | Virtual joystick library |

### Page Markup for Search (EmbeddedResource)

```xml
<EmbeddedResource Include="Views\PadPage.xaml;Views\SettingsPage.xaml;Views\ExtrasPage.xaml;Views\DevicesPage.xaml;Views\ProfilesPage.xaml"
                  LogicalName="PadForge.SearchSources.%(Filename)%(Extension)" WithCulture="false" />
```

Search (#574) builds its index from the markup of these five pages, read at run time, so the index cannot fall behind a page. Each file is both a WPF `Page` and an embedded resource.

The catalog assistants read (#600) takes the dialogs' markup the same way: `Views\*Dialog.xaml`, `RequestCard.xaml`, `AddControllerView.xaml`, `SearchPanel.xaml`, `RecordingReviewView.xaml`, `HomePage.xaml`, `AboutPage.xaml` and `MainWindow.xaml`, under `PadForge.CatalogSources.%(Filename)%(Extension)`.

### Automation Files (EmbeddedResource)

What PadForge writes to disk on request (#600). The Automation page in Extras has **Save a Library…** and **Save the Skill as a ZIP…**, and the Plugins page has **Save the Plugin Kit…**:

| Resource | Manifest name | Written by |
|---|---|---|
| `Resources/Automation/PadForge.ahk`, `padforge.py`, `PadForge.psm1` | `PadForge.Automation.*` | Save a Library… |
| `Resources/Plugins/PadForgePlugin.cs`, `PadForgePlugin.csproj`, `build.ps1`, `plugin.py`, `plugin.ps1`, `plugin.ahk`, `README.md`, and `Services/Automation/PipeOwner.cs` | `PadForge.Plugins.*` | Save the Plugin Kit… |
| `skills/padforge/**/*.md`, `**/*.json` | `PadForge.Assistant.Skill/<path>` | Save the Skill as a ZIP…, and served over the Skills extension |

The plugin kit's C# file is excluded from PadForge's own compile (`<Compile Remove="Resources\Plugins\**" />`). `PipeOwner.cs` is compiled into PadForge and embedded beside the kit, so PadForge and a C# plugin keep one rule of who serves a PadForge pipe. `PadForge.PluginProbe` compiles the kit's file with warnings as errors.

### Controller Database Baseline (EmbeddedResource)

`gamecontrollerdb_baseline.txt` is what the bundled `SDL3.dll` carries of the community controller database, written by `tools/gen_controller_database_baseline.py` at each SDL take (#600). The Controller Database row in Settings, Updates keeps only the rows that are new or changed against it.

### Starter Themes (EmbeddedResource)

`Resources/Themes/*.pftheme`, embedded as `PadForge.Themes.<name>.pftheme` (#591). Each is a theme file, the same file Settings' **Save a Copy…** writes, generated by `tools/gen_starter_themes.py`.

### Voice Model (EmbeddedResource)

`VoiceModels/vosk-model-small-en-us-0.15.zip`, the offline Vosk recognizer model behind voice macros (#317). The `EmbedPackedArt` target above repacks it to about 37 MB. It ships inside the exe rather than downloading on first use, so voice macros work on a machine with no internet. Vosk loads a model from a folder, so once voice macros are on and have phrases, or somebody types one in the phrase dialog, `VoskModelStore` unpacks it to `%TEMP%\PadForge\voice-models` and loads it from there.

### License Notices (EmbeddedResource)

```xml
<EmbeddedResource Include="..\LICENSE" LogicalName="PadForge.ThirdPartyNotices.txt" />
```

The repository's `LICENSE`, which carries PadForge's license, the third-party licenses and attributions, and their full license texts, is embedded as `PadForge.ThirdPartyNotices.txt`, so the notices travel inside the single-file exe. No code reads it.

### Localization Strings (EmbeddedResource)

```xml
<EmbeddedResource Update="Resources\Strings\Strings.resx">
  <Generator>PublicResXFileCodeGenerator</Generator>
  <LastGenOutput>Strings.Designer.cs</LastGenOutput>
</EmbeddedResource>

<PropertyGroup>
  <RespectAlreadyAssignedItemCulture>true</RespectAlreadyAssignedItemCulture>
</PropertyGroup>
<ItemGroup>
  <EmbeddedResource Update="Resources\Strings\Strings.*.resx">
    <Culture>$([System.String]::Copy('%(Filename)').Substring(8))</Culture>
    <LogicalName>PadForge.Resources.Strings.%(Filename).resources</LogicalName>
  </EmbeddedResource>
  <EmbeddedResource Include="Resources\Strings\Languages.tsv" LogicalName="PadForge.Languages.tsv" />
</ItemGroup>
```

`Strings.resx` holds the American English text every lookup falls back to, and each `Strings.<tag>.resx` beside it holds one translation. `Languages.tsv` lists them, one row per language, and `LanguageCatalog` reads it. [Settings](../features/settings.md#language) lists the languages and [Architecture Overview](architecture-overview.md#localization) describes how a culture finds its row.

MSBuild names the culture of a satellite `.resx` itself only for a tag it knows, and embeds a file with any other tag, such as `chk` or `tzo`, in the main assembly under a name no culture looks up. The second item group takes the culture and the resource name from the file name for every translation, and `RespectAlreadyAssignedItemCulture` keeps the build from undoing that.

The csproj carries `PublicResXFileCodeGenerator` metadata on `Strings.resx`, but the checked-in `Strings.Designer.cs` is hand-written. It implements `INotifyPropertyChanged` and a weak `CultureChanged` event so live language switching refreshes XAML bindings, which no generator emits. Access is through the singleton: `Strings.Instance.PropertyName`.

A new translation goes through `tools/l10n`: `check_translation.py` holds a `Strings.<tag>.resx` to the rules in `rules.py`, and `write_resx.py` writes one from a JSON object of keys and text in the layout of `Strings.resx`, refusing one that breaks a rule. The new language then needs its row in `Languages.tsv` and the count in `LanguageCatalogTests.LanguageCount`.

### 2D Model Assets (Resource)

```xml
<!-- 2D controller model assets (Gamepad-Asset-Pack by AL2009man, MIT license) -->
<Resource Include="2DModels\**\*.png" />
```

PNG overlay images for the 2D controller schematic view. Fourteen families: `DS3/`, `DS4/`, `DualSense/`, `DUALSENSEEDGE/`, `MOUSE/`, `STEAMCONTROLLER/`, `STEAMCONTROLLER2/`, `STEAMDECK/`, `SWITCH2PRO/`, `SWITCHPRO/`, `VRCONTROLLER/`, `XBOX360/`, `XBOXONE/`, `XBOXSERIES/`. Uses `Resource` (not `EmbeddedResource`) so they load as WPF pack URIs (`pack://application:,,,/2DModels/...`).

The matching overlay layouts live in `Models2D/ControllerOverlayLayout.cs` as twelve static classes: `Xbox360Layout`, `DualShock3Layout`, `DS4Layout`, `DualSenseLayout`, `DualSenseEdgeLayout`, `XboxOneSLayout`, `XboxSeriesXLayout`, `SwitchProLayout`, `Switch2ProLayout`, `SteamDeckLayout`, `SteamControllerLayout`, `SteamController2Layout`.

### Other Resources

```xml
<Resource Include="Resources\PadForge.ico" />
<Resource Include="Resources\PadForge-logo.png" />
<Resource Include="Resources\PadForge-icon.png" />
<Resource Include="Resources\Fonts\Aurebesh.ttf" />
```

| Resource | Purpose |
|----------|---------|
| `PadForge.ico` | Application icon. Declared as `<Resource>`. The taskbar/exe icon is wired separately via `<ApplicationIcon>Resources\PadForge.ico</ApplicationIcon>` in the main PropertyGroup |
| `PadForge-logo.png` | Brand wordmark image (About page, headers) |
| `PadForge-icon.png` | Brand app-icon image |
| `Resources/Fonts/Aurebesh.ttf` | The font Galactic Basic draws the interface in (#590, OFL-1.1, Reserved Font Name AUREBESH), byte for byte the font project's own file, because the license lets it keep that name only unmodified. Its license and attribution sit beside it |
| `Resources/ControllerIcons.xaml` | XAML vector icon definitions (resource dictionary) |

## CI/CD (GitHub Actions)

Workflow: `.github/workflows/build.yml`

### Triggers

```yaml
on:
  push:
    branches: [v7-dev]
  pull_request:
    branches: [v7-dev]
  workflow_dispatch:
```

Runs on every push/PR to `v7-dev` and on manual trigger. `v6-dev` stays at the 6.1.4 release.

### Build job (one per architecture)

A matrix runs `win-x64` and `win-arm64` side by side on `windows-latest`. Nearly all of a build is the art pack and each architecture packs its own, so two publishes in one job would double the wall clock. `fail-fast` is off: a broken ARM64 build shows red on the run and does not cancel the x64 build the dev feed depends on. x64 keeps every name it has always had, and ARM64 adds `-arm64`.

1. **Checkout**. `actions/checkout@v5`, `fetch-depth: 0` (full history for commit counting, which the [build identity](#build-identity) stamp also needs)
2. **Setup .NET**. `actions/setup-dotnet@v5`, `dotnet-version: 10.x`
3. **Get build info**. Commit count and 7-character SHA, exported as job outputs. It runs before Publish so that a failed publish cannot leave its copy of those outputs blank
4. **Publish**. `dotnet publish PadForge.App/PadForge.App.csproj -c Release`, plus `-r win-arm64` for the ARM64 leg
5. **Upload artifact**. `actions/upload-artifact@v7`, publish directory as `PadForge_r{COMMIT_COUNT}@{COMMIT_SHORT}`, with `-arm64` appended for ARM64

### Archive job (push only)

`archive` puts every build into the rolling archive. It runs under `!cancelled()`, so a failed ARM64 build does not stop it and a canceled run publishes nothing. It cannot publish without x64: the x64 artifact download is its first step and fails before any release is touched. It sits in no concurrency group and takes no lock, because the archive must never lose a build, and runs for different commits upload files with different names.

1. **Download x64 build**, then **Download ARM64 build** with `continue-on-error`. `actions/download-artifact@v8`
2. **Package release zips**. Deletes any `*.pdb`, then `7z a -mx=9` over each publish directory into `PadForge_r{N}@{SHA}.zip` and `PadForge_r{N}@{SHA}-arm64.zip`. With no ARM64 build, x64 is released alone
3. **Release rolling dev archive**. Uploads the zips to the active archive part with `--clobber`, rolling to a new part first when the active one is full

### Latest job (push only)

`latest` rewrites `latest-v7-dev`. It runs only after a successful `archive` job, on `ubuntu-latest`, in a concurrency group per branch with `queue: max`: one run publishes at a time and the others wait in the order they came. By default a third run would take the place of the waiting one, and since builds do not finish in the order of their commits, an older build could throw out the newest.

1. **Decide whether this commit should be published**. Builds do not finish in push order, so the job asks the branch as it is now. A commit that a force-push left out of the branch's history is skipped, and so is a commit older than the one already published. An API error fails the job and leaves the published release untouched
2. **Fetch this build from the archive**. Downloads the zips the archive job uploaded and renames them `PadForge.zip` and `PadForge-arm64.zip`, so nothing is compressed twice
3. **Stage, then swap**. Deletes staging drafts that dead runs left, creates the new release as a draft titled `PadForge r{N}@{SHA}` with its zips attached, and checks that every file uploaded. Only then does it delete the old release, move the `latest-v7-dev` tag to this commit, and publish the draft under that tag. It reads the release back and fails if the files or the commit differ

### Automatic Releases (push to v7-dev only)

On push (not PR), the workflow maintains two GitHub releases keyed off the branch ref name:

| Release | Behavior |
|---------|----------|
| **`archive-v7-dev`** | Accumulates every build as `PadForge_r{N}@{SHA}.zip` and `PadForge_r{N}@{SHA}-arm64.zip`. Uploads with `--clobber`. Preserves the tag across builds. Rolls to a new part when full (see below). |
| **`latest-v7-dev`** | Replaced when a push's build is newer than the published one. Titled `PadForge r{N}@{SHA}`, with `PadForge.zip` (x64) and `PadForge-arm64.zip` from that build. The "always current" download link. The replacement is built as a draft and swapped in only once it holds every file, so a failed upload never leaves the link without a download. |

Both are pre-releases. The notes of `latest-v7-dev` link to the archive part that holds its build and to the run's log, and the first archive part's notes link to `latest-v7-dev`.

The in-app updater's pre-release channel reads `latest-v{major}-dev`: it takes the build number from the title `PadForge r{N}@{SHA}` and picks `PadForge.zip` or `PadForge-arm64.zip` by name. A comment in `build.yml` says so. Renaming the tag, the title format, or either zip breaks that channel for every installed copy. See [Updates Internals](updates-internals.md#couplings).

**Rolling archive parts.** GitHub caps a release at 1000 assets. A push adds up to two assets, so the workflow watches the active archive and, once it reaches 990 assets, creates the next numbered part (`archive-v7-dev-2`, `archive-v7-dev-3`, and so on) targeting the current commit. The count is read without a lock, so runs that overlap all see the same number, and 990 leaves room for five of them at once. Each new part's notes link back to the previous part.

### Artifact Naming

Format: `PadForge_r{COMMIT_COUNT}@{COMMIT_SHORT}`, the commit count and the 7-character hash (e.g., `PadForge_r342@f35bb36`), with `-arm64` appended for the ARM64 build

### Environment Variables

```yaml
env:
  DOTNET_NOLOGO: true
  DOTNET_CLI_TELEMETRY_OPTOUT: true
```

### Formal Releases

Created manually via `gh release create` with a version tag (e.g., `v4.4.0`, `v4.4.0-beta1`). The in-app updater's release channel reads GitHub's latest release and accepts only a `vX.Y.Z` tag with no suffix, so a suffixed tag is never offered as an update. See [Release Workflow](#release-workflow) below.

## Deployment

PadForge is portable. No installer required.

### Local Deployment

Copy the publish output to any folder:
```bash
cp PadForge.App/bin/Release/net10.0-windows10.0.26100.0/win-x64/publish/PadForge.exe C:\PadForge\PadForge.exe
```

There are no companion files. Every native library (`SDL3.dll`, `libusb-1.0.dll`, `xinput1_4.dll`, the Visual C++ runtime, `HAR.dll`, `Interhaptics.RazerProvider.dll`, `iCUESDK.x64_2019.dll`, `MysticLight_SDK_x64.dll`, `libvosk.dll`, and the MinGW runtime) is folded into the single-file bundle on publish and extracted to `%TEMP%\.net\PadForge\<hash>\` at first launch. The gamepad mapping database is embedded in the assembly, so no `.txt` file sits alongside the exe either. A deploy is one `PadForge.exe`.

### Development Deploy Script

```bash
tools/deploy.ps1   # Kill running instance, copy the published exe to C:\PadForge, relaunch
```

The script does not build. Run `dotnet publish -c Release` first. It checks for the published exe before stopping anything, so a missing build never leaves the machine without a running PadForge.

### First Run

PadForge creates `PadForge.xml` alongside the executable to store settings, mappings, and profiles. An unhandled exception appends to `crash.log` in the same directory (`App.xaml.cs`, `AppDomain.CurrentDomain.BaseDirectory`). Those two files are the only ones PadForge is allowed to write beside the exe.

PadForge runs with administrator rights. `app.manifest` declares `asInvoker`, because a start that hands its switches to the running copy, or serves an assistant, answers on its caller's console, which a copy Windows raised through its prompt cannot reach. The start that is the app asks Windows for the rights itself, once, with the same prompt (`Services/StartWithRights.cs`), and a start that already has them asks for nothing. HIDMaestro / HidHide management and the MIDI runtime's install and uninstall run inside the elevated process.

## Release Workflow

### 1. Update Version (if needed)

- Edit `SharedVersion.cs` at the repo root. Updates `AssemblyVersion` and `AssemblyFileVersion` for App, Engine, and SteamWorkshop in one place.

### 2. Build

```bash
dotnet publish PadForge.App/PadForge.App.csproj -c Release
dotnet publish PadForge.App/PadForge.App.csproj -c Release -r win-arm64
```

### 3. Deploy and Test

```bash
cp PadForge.App/bin/Release/net10.0-windows10.0.26100.0/win-x64/publish/PadForge.exe C:\PadForge\PadForge.exe
```

Run `C:\PadForge\PadForge.exe` and verify functionality.

### 4. Commit and Push

```bash
git add -A
git commit -m "Release vX.Y.Z"
git push
```

### 5. Create Binary Zips

```bash
cd PadForge.App/bin/Release/net10.0-windows10.0.26100.0/win-x64/publish
zip -r PadForge-vX.Y.Z-win-x64.zip .
cd ../../win-arm64/publish
zip -r PadForge-vX.Y.Z-win-arm64.zip .
```

Each publish directory holds one file, so the 6.0.0 assets are `PadForge-v6.0.0-win-x64.zip` and `PadForge-v6.0.0-win-arm64.zip`, each containing `PadForge.exe` and nothing else. An x64 PC runs only the x64 exe.

The in-app updater finds a release by these names: a `vX.Y.Z` tag with no suffix, zips ending in `-win-x64.zip` and `-win-arm64.zip`, and `PadForge.exe` at the root of each zip. It offers an asset only when GitHub reports a SHA-256 `digest` for it. See [Updates Internals](updates-internals.md#couplings).

### 6. Create GitHub Release

```bash
gh release create vX.Y.Z --title "PadForge vX.Y.Z" --notes "Release notes here"
gh release upload vX.Y.Z PadForge-vX.Y.Z-win-x64.zip PadForge-vX.Y.Z-win-arm64.zip
```

Use `--prerelease` for beta/RC releases. Use `--latest` for the default download.

## Diagnostic Tools (`tools/`)

Standalone diagnostic utilities and development scripts. None of the tool projects are in `PadForge.sln`. Build and run each from its own folder.

| Tool | Command | Framework | Dependencies | Purpose |
|------|---------|-----------|--------------|---------|
| **DsuDiag** | `cd tools/DsuDiag && dotnet run` | net8.0 | None | Real-time DSU/Cemuhook UDP client for verifying gyro/accel axis mapping |
| **Ds4InputDump** | `cd tools/Ds4InputDump && dotnet run` | net10.0-windows | None (raw HID) | Dumps DS4 raw HID input frames. Used to validate Sony Report 0x01 passthrough on PlayStation virtual controllers |
| **SteamWorkshopSmoke** | `cd tools/SteamWorkshopSmoke && dotnet run` | net10.0-windows | PadForge.SteamWorkshop | Manually-run smoke harness for the live Steam network paths. The test suite has no live-network tests, so this is the end-to-end check against real Steam endpoints |
| **SteamWorkshopSweep** | `cd tools/SteamWorkshopSweep && dotnet run` | net10.0-windows | PadForge.SteamWorkshop | Mass wild-corpus regression sweep for the Workshop config translator: harvests top-by-vote configs for every game in `games.csv`, caches the VDFs, translates everything, and reports reason keys outside the lockdown-approved set |
| **combomeasure** | `cd tools/combomeasure && dotnet run` | net10.0-windows (WPF) | WPF-UI 4.3.0 | Renders the real WPF-UI ComboBox with the app's style and font, then reads back `ActualWidth` per option in every language `Languages.tsv` lists, a string a partial translation leaves out measured in English as the window shows it. Lists every option wider than the picker `PadPage.xaml` gives it, by language and key |
| **rowmeasure** | `cd tools/rowmeasure && dotnet run` | net10.0-windows (WPF) | WPF-UI 4.3.0 | The same measurement for the fixed-size rows the 2026-09-15 audit flagged: the Profiles shortcut row, the raw hat strip, the equalizer row and its headings, the gesture recorder's hint and the pad page's first tier, in every language `Languages.tsv` lists. Reads each element's desired width, margin included, and lists every equalizer option and heading wider than its column, by language and key |
| **PersonaVerify** | `dotnet run --project tools/PersonaVerify -- [diagLogPath]` | net10.0-windows10.0.26100.0 | NAudio 2.2.1 | Consumer-side integration check for HIDMaestro composite USB personas. Measures at the persona's own WASAPI endpoints instead of trusting PadForge's internal counters, which read healthy while Windows received full-scale noise. Also renders four channels (speaker on 1/2, authored haptics on 3/4) so the haptics lane is exercised with no game running. Pass a `PADFORGE_DIAG` log path for the log-backed checks. The audio checks run without it |
| **OutputFamilyProbe** | `dotnet run --project tools/OutputFamilyProbe -- --list` | net10.0-windows10.0.26100.0 | PadForge.Engine, PadForge.App | Creates one virtual controller of each family through PadForge's own code path, submits a known state the way the poll loop does, and reads what Windows delivers. `--list` names each family, its profile, its lane and how it is read, and needs no rights |
| **WdgProbe** | `dotnet run --project tools/WdgProbe -- [seconds]` | net10.0-windows | PadForge.Engine, System.Management 10.0.13 | Runs the handheld hidden-button learner's own path outside the app (#343): dumps the firmware ACPI `_WDG` table, lists the WMI event classes that pass the gate, then subscribes and prints every event for the given seconds. Compiles the app's `AcpiWmi.cs` and `WmiEventRuntime.cs` directly, so it cannot drift from what PadForge does |

The v2 vJoy SDK utilities and the ad-hoc vJoy diagnostic scripts were deleted during the 4.1.0 cycle (dead-feature cleanup: `tools/` went from ~128 entries to 16, and has grown back to 82 entries with the capture, tracing, audit, lighting-table generator, and asset-generation scripts). Nothing in `tools/` targets the deprecated vJoy stack anymore.

### Development Scripts

| Script | Purpose |
|--------|---------|
| `deploy.ps1` | Kill running instance, copy the published exe to `C:\PadForge`, relaunch |
| `kill_padforge.ps1` | Elevated kill of a running PadForge instance |
| `diag-sweep.ps1` | Runtime self-diagnostics harvest: deploys the fresh build, launches with `PADFORGE_DIAG` armed, walks every page via UI Automation so lazily realized templates evaluate their bindings. Must run elevated or UIA sees zero elements |
| `capture_all.ps1` | The one screenshot script: captures every wiki and README screenshot in a run, backs up `PadForge.xml`, injects test data and drives the UI. It replaced the separate colorway, VR, web and mouse-gesture scripts. `capture_all_wrapper.ps1` runs it elevated with logging |
| `prep_xml_for_capture.ps1` | Preps `PadForge.xml` with 5 slot types and sample macros for screenshot runs. `prep_xml_for_capture_wrapper.ps1` adds logging |
| `settings_guard.ps1` | Dot-sourced by every script that writes the settings file. Backs the file up with a marker, puts it back at the end, and restores a backup a killed run left. `CaptureHarnessSetupTests` fails a script that writes the file without it |
| `a11y_uia_audit.ps1` | Runtime screen-reader audit: walks each sidebar page, each extra's page and each controller page section through UI Automation and reports focusable elements with no name, names with private-use glyphs, and names shaped like .NET type names |
| `a11y_nvda_tab_pass.ps1` | Starts a portable NVDA with a silent synthesizer and its IO log, presses Tab a set number of times on a page, and quits NVDA. Run it elevated. `a11y_nvda_speech_parse.py` prints each utterance from the log |
| `render_readme_header.ps1` | Renders `tools/readme_header.html` to `screenshots/header.png`, the README banner, with headless Edge |
| `check_fork_refs.py` | Lists the docs pages' SDL fork commit hashes that the shipped fork commit does not contain, and prints every source line a page cites in the fork. Run on every take of a fork build |
| `verify_plugin_rows.mjs` / `verify_plugin_rows.py` | Hold the frames SignalRGB's plugins send against the frames the lighting rows send |
| `convert_screenshots.ps1` | Converts and renames captured wiki images into `screenshots/` |
| `add_slots_via_ui.ps1` | Restores a `PadForge.xml` backup, then adds slot types via UI Automation |
| `mirror_screenshots.py` | Mirrors captured screenshots into the repo and the website. Any destination without a source is an error, not a note, because every stale picture this project shipped came from a mirror step that skipped one silently |
| `btaudio-trace.ps1` | Launches the deployed build with the diagnostic mirror armed and tails the `BTAUDIO` heartbeat, one line per second per pad while the DualSense Bluetooth stream thread lives. Its absence is a finding: the thread stopped |
| `button-trace.ps1` | Tails `BTNSURFACE` and `BTNEDGE` to answer why a mapped button does nothing. `gp=0 raw=1` is SDL's gamepad mapping dropping it, `gp=0 raw=0` is nothing arriving from the pad |
| `effect-trace.ps1` | Tails `DS5EFFECT` for ghost adaptive triggers after a game exits: enqueues, queue depth and drops, and whether writes are still going out |
| `steam_controller_2015_mesh.py` | Converts Valve's 2015 Steam Controller STEP assembly into PadForge's per-part OBJs. Meshes the CAD rather than decimating the vendor STLs |
| `steam_controller_2026_mesh.py` | Converts Valve's 2026 Steam Controller STEP into per-part OBJs. Valve shipped one merged solid, so the parts are found in the geometry |
| `steam_controller_2026_pads.py` | Splits the 2026 trackpad meshes into connected components and keeps only each pad's own surface, so hovering a trackpad stops lighting a rear paddle |
| `steam_deck_stick_well.py` | Cuts the disc capping each Steam Deck stick well and drops a dark socket behind it, so the stick has an opening under it |
| `dualshock3_mesh.py` | Splits the bought DualShock 3 model into per-part OBJs and its atlas. Each stick is cut at the dome's edge, the bezel collar stays with the body, and the run prints the stick pivots and trigger hinges |
| `probe_macro_list.ps1` | Dumps control type, class, and name of everything in the Macros part of Macros & Menus, so the capture harness's macro-presence gate can match on what UI Automation really exposes |
| `verify_site_carousel.ps1` | Opens the padforge.org page (the local repository copy by default) in a visible browser and screenshots the finish carousel twice, 11 seconds apart by default, to prove it advances. Headless cannot answer this, because the carousel pauses on `document.hidden` |
| `gen_*.py` (35 scripts) | Generators for the lighting tables (the `*.g.cs` files under `Common/Input/Peripherals/`, its `HidFamilies/` folder and `Views/`), the keyboard layouts and the 2D art. Each reads pinned commits of its reference projects (OpenRGB, QMK, the vendor SDK headers, SignalRGB's plugins) and writes one C# table. Run one when its reference moves, and commit the regenerated `.g.cs` with it. Two write data instead: `gen_starter_themes.py` writes the starter themes (#591), and `gen_controller_database_baseline.py` writes `gamecontrollerdb_baseline.txt` at each SDL take (#600) |
| `overlay_positions.py` | Generates 2D overlay positions from labeled Gamepad-Asset-Pack SVGs. Positions are generated, never placed by eye |
| `gen_2d_colorways.py` | Emits the 2D colorway art for the five stock families plus the derived DualSense Edge set. Only sprites that differ from the default are written |
| `gen_dualsense_edge_art.py` | Extends the DualSense 2D set into `2DModels/DUALSENSEEDGE`, adding the four extra controls as floating tiles |
| `gen_switchpro_s2_art.py` | Extends the Switch Pro 2D set into `2DModels/SWITCH2PRO`, adding the C button and the GL/GR grip buttons. Runs before `overlay_positions.py`, which reads the base it writes |
| `gen_mouse_art.py` | Renders the vendored mouse SVG into the layers the KBM preview composites |
| `dualshock3_art.py` | Draws the DualShock 3 2D set in the DualShock 4 art's style from a measured front photograph, since the asset pack has none. `overlay_positions.py` imports it and writes `DualShock3Layout` from the rects it returns |

## Troubleshooting Build Issues

| Issue | Cause | Fix |
|-------|-------|-----|
| `SDL3.dll` missing (a publish is refused, a plain build prints a message) | DLL not in `Resources\SDL3\<arch>\` | Build it from the PadForge SDL fork. An upstream SDL3 release lacks the fork's HIDMaestro filter, Switch 2 Pro driver and PS5 status bytes |
| MIDI package not found | `nuget.config` missing or `nuget-local/` folder missing | Ensure both are present at solution root |
| `Build refused: cswinrt.exe cannot write past Windows' 259-character path limit` | The clone sits in a folder longer than about 125 characters, which puts C#/WinRT's output folder past the 210 characters its longest generated file allows (`RefuseCsWinRTPathPastLimit`). Without that check `cswinrt.exe` drops the files past the limit, or exits with code -1073740791 and no mention of the path | Clone PadForge into a shorter folder, such as `C:\src\PadForge` |
| Missing WPF types | Using `dotnet build` instead of `dotnet publish` for deployment | Always use `dotnet publish -c Release` for deployment |
| `System.Drawing` ambiguity | WinForms implicit usings conflict with WPF | Ensure `<Using Remove="System.Drawing" />` is in csproj |
| HelixToolkit errors | Package restore failed | Run `dotnet restore` first |
| Large exe size (about 310 MB for the x64 publish of 7.0.0) | Expected. Self-contained with bundled .NET runtime, WPF native libs, the HIDMaestro SDK, and every embedded mesh, driver, and asset | `EnableCompressionInSingleFile` already enabled |
| CI build fails | .NET 10 SDK not available in runner | Check that the `actions/setup-dotnet` step still resolves `dotnet-version: 10.x` |
| `HIDMaestro.Core` reference fails to resolve | `Resources/HIDMaestro/HIDMaestro.Core.dll` missing or wrong build | Drop a Release-build `HIDMaestro.Core.dll` from a tagged HIDMaestro release into `Resources/HIDMaestro/` |

---

## See Also

- [Architecture Overview](architecture-overview.md): Solution structure, dependencies, design philosophy
- [Engine Library](engine-library.md): Shared data types, SDL3 P/Invoke, device wrappers
- [Settings and Serialization](settings-and-serialization.md): XML persistence, data models
- [SDL3 Integration](sdl3-integration.md): Custom SDL3 fork, build instructions
- [Driver Installation Internals](driver-installation-internals.md): Driver lifecycle (HIDMaestro, HidHide, MIDI Services) and legacy v2 cleanup
- [HIDMaestro Deep Dive](hidmaestro-deep-dive.md): HM SDK surface, OpenXInput shim, four-surface filtering architecture
- [DSU Protocol Implementation](dsu-protocol.md): `DsuDiag` diagnostic tool in `tools/`
- [Updates Internals](updates-internals.md): the build identity stamp and the release names the in-app updater reads

---

*Last updated for PadForge 7.1.1.*
