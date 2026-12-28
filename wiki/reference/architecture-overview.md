# Architecture Overview

*High-level architecture: solution structure, project layout, design philosophy, threading model, data flow, dependencies, and build system.*

> **Note:** This page describes the cross-cutting architecture and project layout. The day-to-day virtual-controller lifecycle (HIDMaestro thread-pool create/destroy, OpenXInput shim, bubble-down cascade, inactivity timeout) is documented in [HIDMaestro Deep Dive](hidmaestro-deep-dive.md).

```mermaid
graph TB
    subgraph "Presentation Layer. PadForge.App"
        UI[WPF Views<br/>Home . Devices . Profiles . Extras . Controller page . Settings . About]
        VM[ViewModels<br/>PadViewModel . DashboardViewModel . DevicesViewModel . SettingsViewModel]
    end

    subgraph "Services Layer. PadForge.App"
        IS[InputService<br/>Engine lifecycle . 30Hz UI sync]
        SS[SettingsService<br/>XML load/save . auto-save . profiles]
        DS[DeviceService<br/>Device list sync . HidHide]
        GMS[GameModServer #529<br/>DSX game mod UDP . loopback]
        RPL[Remote Play<br/>Sessions . capture . encoders . sound . watch windows]
        RS[RecorderService<br/>Input mapping recorder]
        FMS[ForegroundMonitorService<br/>Per-app profile switching]
    end

    subgraph "Engine. PadForge.App/Common/Input"
        IM[InputManager<br/>Polling loop . Steps 1-6]
        HMP[HM lifecycle thread pool<br/>Create / Destroy off polling thread]
        ABD[AudioBassDetector<br/>WASAPI loopback . IIR filter]
        RAS[RumbleAudioService<br/>Bass Shakers . WASAPI render]
        PH[PeripheralOutputHost #494<br/>HID++ . LampArray . Razer . SteelSeries . TouchSense<br/>Chroma . LED SDK . GameSense . Sensa workers]
        GTD[GameTelemetryDevice #531<br/>game telemetry UDP . Assetto Corsa shared memory]
    end

    subgraph "Virtual Controllers"
        MS[Xbox<br/>Xbox 360 / One / Series / Elite / Adaptive]
        SONY[PlayStation<br/>DS3 / DS4 / DualSense / DualSense Edge]
        NIN[Nintendo<br/>Switch Pro . Switch 2 Pro]
        EXT[Extended<br/>Sticks . Wheels . Custom HID]
        KBM[Keyboard+Mouse<br/>SendInput, no driver]
        MIDI[MIDI<br/>Windows MIDI Services or WinMM]
        VR[VR<br/>SteamVR left+right hand pair]
    end

    subgraph "Data Layer. PadForge.Engine"
        PS[PadSetting . UserSetting . UserDevice<br/>Gamepad . RawHidState . Vibration]
        SDL[SdlDeviceWrapper<br/>SDL3 P/Invoke]
        RIL[RawInputListener<br/>Keyboard . Mouse]
        IHM[InputHookManager<br/>LL hooks . input suppression]
    end

    subgraph "External Systems"
        SDL3[SDL3.dll<br/>Custom fork: HM filter + Switch 2 Pro + 16-XInput + Share button]
        OXI[OpenXInput<br/>xinput1_4 shim]
        HM[HIDMaestro<br/>UMDF2 user-mode driver, or USB devices on usbip-win2<br/>ships 344 profiles, PadForge offers 246 it can deploy<br/>+ native OpenVR driver for the VR slot]
        HH[HidHide Driver]
        WMS[Windows MIDI Services<br/>or legacy WinMM]
        WASAPI[Windows Audio<br/>WASAPI Loopback + Render]
        DSU_CLIENT[DSU Clients<br/>Cemu / Dolphin / Yuzu / Ryujinx]
        BROWSER[Web Browsers<br/>Phone / tablet]
        PEER[Remote Link Peers<br/>Paired PadForge PCs, LAN or internet relay]
        VEND[Peripheral vendors<br/>Razer Synapse . Logitech G HUB . SteelSeries GG<br/>Logitech HID++ devices]
        MODS[DSX game mods<br/>GTA V . RDR2 . Skyrim . Forza]
        GAMES[Driving games<br/>Forza . F1 . WRC . BeamNG . AMS2 . ACC]
    end

    UI --> VM
    VM --> IS
    VM --> SS
    IS --> IM
    IS --> ABD
    IS --> DS
    IS --> FMS
    IS --> PH
    IS --> GMS
    IS --> RPL
    MODS -.->|UDP, default 6969, loopback| GMS
    IM --> GTD
    GAMES -.->|UDP, default 20777, every address| GTD
    IM -.->|levels, claims| PH
    PH -.->|REST, LED SDK, GameSense, HID++| VEND
    RS --> IM
    IM --> HMP
    IM --> KBM
    IM --> MIDI
    IM --> RAS
    HMP --> MS
    HMP --> SONY
    HMP --> NIN
    HMP --> EXT
    HMP --> VR
    IM --> SDL
    IM --> RIL
    IM --> IHM
    ABD --> WASAPI
    RAS --> WASAPI
    SDL --> SDL3
    SDL --> OXI
    MS --> HM
    SONY --> HM
    NIN --> HM
    EXT --> HM
    VR --> HM
    MIDI --> WMS
    DS --> HH
    IM -.->|UDP, default 26760| DSU_CLIENT
    IM -.->|HTTP+WS| BROWSER
    RPL -.->|WebRTC over UDP| BROWSER
    IM -.->|TCP+UDP, crypto-paired| PEER

    style UI fill:#e1f5fe
    style IM fill:#f3e5f5
    style HMP fill:#f3e5f5
    style PS fill:#e8f5e9
    style SDL3 fill:#fff3e0
    style OXI fill:#fff3e0
    style HM fill:#fff3e0
```

---

## Solution Structure

Eight projects (PadForge.App, PadForge.Engine, PadForge.SteamWorkshop, PadForge.NativeChecks, PadForge.PluginProbe, PadForge.DsxStandIn, and the two test projects). All but PadForge.DsxStandIn target .NET 10:

| Project | Target | Role |
|---|---|---|
| **PadForge.App** | `net10.0-windows10.0.26100.0` (WPF, WinExe) | UI, input pipeline, virtual controllers, services |
| **PadForge.Engine** | `net10.0-windows` (Class Library) | Shared data types, SDL3 P/Invoke, device wrappers, input state structures |
| **PadForge.SteamWorkshop** | `net10.0-windows` (Class Library) | Steam Workshop config import (#9, v4.1): anonymous Steam clients over SteamKit2, VDF parser, Steam Input config model and translator, file cache. References Engine. See [Steam Workshop Config Import Internals](steam-workshop-import-internals.md) |
| **PadForge.Tests** | `net10.0-windows10.0.26100.0` (xUnit) | Unit tests. References App, Engine, NativeChecks and PluginProbe (`Microsoft.NET.Test.Sdk` + `xunit` + `coverlet.collector`) |
| **PadForge.SteamWorkshop.Tests** | `net10.0-windows` (xUnit) | Parser, client, cache, and translator tests, including 30 golden Workshop fixtures |
| **PadForge.NativeChecks** | `net10.0-windows` (console Exe) | Out-of-process checks the test suite runs against a bundled `SDL3.dll` (joystick, keyboard, and mouse enumeration, button mapping). References Engine |
| **PadForge.PluginProbe** | `net10.0` (console Exe) | The tests' helper for plugins (#600). It compiles the plugin kit's C# file (`Resources/Plugins/PadForgePlugin.cs`) with warnings as errors, so a kit that would not build fails the build. The plugin tests start it as a plugin |
| **PadForge.DsxStandIn** | `net462` (WinExe, assembly name `DSX`) | The 5.5 KB DSX.exe stand-in for game mods that check for a running DSX (#529). It waits on PadForge's process and exits with it. PadForge.App builds it and embeds the exe as the resource `PadForge.DsxStandIn.exe`. See [Game Mods Internals](game-mods-internals.md) |

`PadForge.App` references `PadForge.Engine` and `PadForge.SteamWorkshop`, and builds `PadForge.DsxStandIn` through a project reference that takes no assembly (`ReferenceOutputAssembly="false"`) and embeds its exe. The Engine has no WPF dependencies and is reusable. App, Engine, and SteamWorkshop use `GenerateAssemblyInfo=false` and share `AssemblyVersion` / `AssemblyFileVersion` via the repo-root `SharedVersion.cs` linked into each of their csproj files (`<Compile Include="..\SharedVersion.cs" Link="Properties\SharedVersion.cs" />`). Per-project `Properties/AssemblyInfo.cs` carries no version attributes.

---

## Project Layout

### PadForge.App

```
PadForge.App/
  Program.cs                          # Process entry (StartupObject), decided before WPF loads: a give-back task's run, a client start that hands its switches to the running copy or serves an assistant (ClientRun), a start without rights that starts the exe again with them (StartWithRights), or the app
  App.xaml / App.xaml.cs              # WPF application: update-helper and pending-update checks, single-instance lock (InstanceLock) and the signal a second copy finds (InstanceSignal), single-file OpenXInput SetDllDirectory, global exception handling
  MainWindow.xaml / MainWindow.xaml.cs # Shell: title bar with Search and the profile switcher, sidebar, page hosting, event wiring
  MainWindow.BlissBox.cs / .Falcon.cs / .FlydigiScreen.cs / .KeyboardScreens.cs  # The shell's handlers for those devices' actions and dialogs
  MainWindow.Answer.cs / .Assistant.cs / .Automation.cs / .Plugins.cs / .ProblemRecording.cs / .Web.cs  # The shell's side of the automation suite and the problem recorder (#600)
  MainWindow.RemotePlay.cs            # The shell's side of Remote Play
  app.manifest                        # asInvoker, per-monitor DPI awareness. The app's own start asks for administrator rights itself (Services/StartWithRights.cs)
  gamecontrollerdb_padforge.txt       # Custom SDL gamepad mappings (two entries: the DualShock 3 under DsHidMini SDF / SXS and the PS VR Aim Controller (#506))
  gamecontrollerdb_baseline.txt       # What the bundled SDL3.dll carries of the community controller database, written by tools/gen_controller_database_baseline.py (#600)
  Properties/
    AssemblyInfo.cs                   # Assembly metadata only (title, copyright, theme, COM GUID). AssemblyVersion + AssemblyFileVersion live in ..\SharedVersion.cs, linked into the App, Engine, and SteamWorkshop csproj files.

  Common/
    BidiText.cs                       # Text and tooltips that keep a Latin name and its brackets together in right-to-left text
    ControllerIcons.cs                # SVG path data for controller type icons (Xbox, PlayStation, Nintendo, Extended, MIDI, KB+M)
    CurveLut.cs                       # Sensitivity curve LUT generation (per-axis response curves)
    DecimalComma.cs                   # Takes a comma typed or pasted into a decimal number's box as the point
    DriverInstaller.cs                # HidHide install, Windows MIDI Services runtime install and uninstall, SteamVR install without Steam (steamcmd). Legacy ViGEmBus / vJoy uninstall
    HidHideController.cs              # HidHide IOCTL API: blacklist/whitelist/cloaking via \\.\HidHide
    MappingDisplayResolver.cs         # Descriptor → grid display label, including the contextual aux-motion labels
    ProfileTransfer.cs                # Profile export / import payloads
    SceneDevice.cs                    # Has WPF make its software 3D device on its drawing thread before a controller's still is drawn
    SoundPackageManager.cs            # Sound package install, listing, and lookup for macro sound actions
    SetupApiInterop.cs                # SetupAPI P/Invoke shared by the device-ancestry walks
    SettingsManager.cs                # Slot arrays, profiles, PadSetting defaults, partial class (see below)
    StartupHelper.cs                  # Launch-at-logon via a schtasks ONLOGON task (/RL HIGHEST), migrating the legacy HKCU\...\Run entry
    TextDirection.cs                  # Gives each TextBlock in a right-to-left window the direction its own text needs
    VirtualKey.cs                     # Windows VK code → display name lookup table

    Telemetry/                        # Racing-telemetry sources feeding wheel RPM LEDs and wheel centering (#588)
      TelemetryHub.cs                 # Demand-driven owner of the sources, publishes one current snapshot for FFB dispatch. Keeps a source closed on a port the Game Telemetry row holds (YieldPort, ReclaimPort)
      ITelemetrySource.cs             # Source interface, and IUdpTelemetrySource for the sources that bind a port
      GameTelemetryRowSource.cs       # The Game Telemetry row's engine values, first in the hub's order (#531)
      ForzaUdpTelemetrySource.cs      # Forza Data Out (default port 5300)
      CodemastersUdpTelemetrySource.cs / OutGaugeTelemetrySource.cs / ScsTruckTelemetrySource.cs
      AssettoCorsaTelemetrySource.cs / IRacingTelemetrySource.cs / MadnessTelemetrySource.cs
      RFactor1TelemetrySource.cs / RFactor2TelemetrySource.cs / RaceRoomTelemetrySource.cs
      RpmLedMap.cs                    # RPM fraction → per-vendor LED bitmask
      SurfaceGrips.cs                 # Each game's surface or weather field as road grip for wheel centering (#588)

    Input/
      AudioBassDetector.cs            # WASAPI loopback capture + 8th-order IIR bass extraction
      InputManager.cs                 # Core partial class: fields, Start/Stop, PollingLoop, IDisposable
      InputManager.Step1.UpdateDevices.cs       # Device enumeration (SDL3 + Raw Input)
      InputManager.Step1.UsbipVhciGuard.cs      # Self-readback guard: the test Step 1 runs on each device it opens (SelfVirtualSuppressions.PassOver), with the PnP-ancestry walk that keeps PadForge's own composite USB persona out
      InputManager.Step2.UpdateInputStates.cs   # Input state reading + force feedback
      InputManager.Step3.MappingSetEval.cs      # Per-VC MappingSet evaluation (rows, sources, combine modes, shift layers)
      InputManager.Step3.SteeringLockFeedback.cs # At-lock steering feedback for winding-stick / 2D steering (#94)
      InputManager.Step3.UpdateOutputStates.cs  # Mapping engine (descriptor → OutputState)
      InputManager.Step4.CombineOutputStates.cs # Multi-device merge per slot
      InputManager.Step4b.EvaluateMacros.cs     # Macro trigger/action state machine
      InputManager.Step5.VirtualDevices.cs      # HIDMaestro + MIDI + KBM virtual controller lifecycle (HM lifecycle on thread pool)
      InputManager.Step6.PublishSteeringAngles.cs # Steering angle frame per slot
      InputManager.MenuRuntime.cs     # Radial / touch menu runtime: per-(slot, device, menu) hover-commit contexts (#9)
      InputManager.OpenMenu.cs        # Open Menu: a cell, a phone's tile or a macro opens another menu of the slot (#630)
      HMaestroVirtualController.cs    # IVirtualController for HIDMaestro (Xbox, PlayStation, Nintendo, Extended)
      HMaestroVRController.cs         # IVirtualController for the VR slot type (#49): one HMVRController drives both SteamVR hands
      HMaestroProfileCatalog.cs       # HIDMaestro profile lookup (HMProfile per VC subtype)
      HMaestroFfbDescriptor.cs        # HID PID output report ids the FFB decoder dispatches on (HM's AddPidFfbBlock emits the descriptor itself)
      HMaestroFfbDecoder.cs           # Decodes raw HM feedback packets into Vibration / FFB state
      SonyReportPackers.cs            # DS4 / DualSense Report 0x01 input passthrough packers
      UserEffectsDispatcher.cs        # Per-slot sole writer of Sony effect packets (rumble + lightbar + AT + mic LED), and the color of each lit mouse, keyboard and vendor row on the slot (#494)
      PlayStationEffectWriter.cs      # Low-level PlayStation effect packet write helper called by the dispatcher
      TouchpadPulseService.cs         # Sony-side swipe-tick and click pulse delivery: 80 ms bursts max-combined into the dispatcher's rumble bytes (#219, #622)
      DualSensePassthroughDispatcher.cs # Per-slot worker forwarding game-driven DS5 effect output reports (AT)
      Ds5EffectSynthesizer.cs         # Builds DS5 (DualSense) effect packets from the slot's DeviceSlotConfig
      Ds4EffectSynthesizer.cs         # Builds DS4 (DualShock 4) effect packets from the slot's DeviceSlotConfig
      XboxImpulseHidWriter.cs         # Raw HID writer for Xbox One+ rumble + impulse triggers (sole writer, bypasses SDL)
      SwitchHomeLedSetter.cs          # Switch HOME-button LED brightness via per-device SDL_SetJoystickLED, queued off-thread (#226)
      Ds3DirectService.cs             # Surfaces a BthPS3 RAW-PDO DualShock 3 (no DsHidMini) as an SDL virtual joystick
      Ds4SbcEncoder.cs                # Clean-room SBC encoder for the DS4 Bluetooth audio stream (32 kHz stereo, bitpool 48)
      AudioMuteService.cs             # Tracks system default-output mute state for audio-rumble gating
      SlotButtonSocd.cs               # Controller-button SOCD cleaner, applied to the slot's final combined output at the Step 5 submit (#240)
      RumbleAudioService.cs           # Rumble-to-audio (Bass Shakers) renderer: endpoint-keyed WASAPI players fed from the poll loop (#236)
      RumbleAudioSampleProvider.cs    # Allocation-free sine synthesizer for one rumble-to-audio endpoint (#236)
      MidiVirtualController.cs        # IVirtualController for MIDI: its own Windows MIDI Services port, or a picked port through WinMM
      MidiApiSelection.cs             # Picks the in-box Windows.Devices.Midi2 or the App SDK runtime, and predicts the API for the Settings card
      MidiBackend*.cs                 # IMidiBackend and its three implementations: in-box, App SDK runtime, legacy WinMM (MidiBackendLegacy)
      MidiRuntimeSwitch.cs            # The Settings card's runtime install and uninstall as MIDI sees them: the release before the uninstaller runs, its end once the uninstaller exits, and the switch onto a runtime whose install finished late
      KeyboardMouseVirtualController.cs # IVirtualController for Win32 SendInput (KB+Mouse)
      InputExceptionEventArgs.cs      # Event args wrapping an Exception raised on the polling thread
      TouchOutput.cs                  # Touches this PC's screen for the devices that watch it (Remote Play)
      OutputPlayer.cs                 # A player on a sound output that knows when its stream has ended
      MirrorDsp.cs                    # Controller-audio DSP chain for the DualSense speaker/jack mirror: crossfeed, parametric EQ, limiter, AutoEq import (#347)

  Services/
    InputService.cs                   # Bridge: InputManager (engine thread) ↔ UI (30Hz timer)
    SettingsService.cs                # Settings load/save, applies PadSettings to InputManager
    DeviceService.cs                  # Device list UI sync (ObservableCollection from UserDevices)
    DsuMotionServer.cs                # UDP server on a configurable port (default 26760). DSU/Cemuhook motion protocol
    ForegroundMonitorService.cs       # Polls GetForegroundWindow at 30Hz for per-app profile switching
    RecorderService.cs                # Input mapping recorder (physical input → mapping descriptors)
    WebControllerServer.cs            # Embedded HTTP+WebSocket server for browser-based virtual controllers and Remote Play's page
    CursorControlService.cs           # Samples the desktop cursor at 200 Hz for the Mouse Position X/Y sources (#107) while one is read or a pin/clamp is engaged, every 250 ms otherwise
    GyroCalibratorService.cs          # Averages held-still gyro readings into a per-(device, slot) at-rest bias
    NfcReaderService.cs               # PC/SC context + monitor thread raising TagDetected on tag presence (#150)
    WiiPairingService.cs              # In-app Bluetooth pairing ceremony for Wii controllers (#116)
    Ds3PairingService.cs             # Guided USB pairing ceremony for the DualShock 3 (#116)
    Ds3DriverInstaller.cs             # Installs/arms Nefarius BthPS3 + BthPS3PSM + DS3 WinUSB INF
    StarterProfileCatalog.cs          # The bundled starter profiles (#256): genre archetypes with no device GUIDs baked in
    WorkshopProfileMaterializer.cs    # Turns a translated Workshop config into a real ProfileData with its VC slots (#9)
    WorkshopTuningApplier.cs          # Moves a Workshop import's device tuning onto the device once one is assigned (#9)
    HeadsetTrackerRepair.cs           # Repairs a Sony headset whose head-tracker HID node never enumerates (#188)
    VoiceMacroService.cs              # Voice macro recognition (#317): one session per microphone, pulsing that device's phrase buttons
    VoskVoiceEngine.cs                # Vosk offline recognizer behind the same session surface SAPI uses (#317)
    WebControllerTls.cs               # HTTPS lane for the web controller (#296): motion sensors need a secure context
    RemotePlay/                       # Remote Play: who may watch, the picture, the sound and the windows (see Remote Play below)
    PageSocket.cs                     # The web socket of every page
    PcAddresses.cs                    # The addresses of this PC that a page tells a device to open
    PairingQuestions.cs / ReconnectPause.cs / LinkStreamTimer.cs  # Remote Link: how often a caller may ask to pair, how often a PC heard on the network is called, and the timer that sends shared devices while a PC is connected
    WebControllerAccess.cs            # The plain HTTP address's access code: generation, cookie, admission, DPAPI storage
    WebCustomLayoutStore.cs           # Browser-built custom pad layouts (#296), machine-scoped on AppSettingsData
    WebMenusService.cs                # Web Menus snapshots per phone on the UI timer, icons served by token (#471)
    QrCode.cs                         # Byte-mode QR generator (Nayuki port) for the web-controller card's URL
    UpdateService.cs                  # In-app updates (#457): checks GitHub, downloads and verifies the build for this machine, replaces the running exe. Also holds BuildIdentity
    UpdateController.cs               # Runs the Settings > Updates card (#457): automatic checks, Check Now, background download, Install and Restart

  ViewModels/
    ViewModelBase.cs                  # Base class: INotifyPropertyChanged, OnCultureChanged hook
    MainViewModel.cs                  # Shell VM: navigation, sidebar items, profile list, Pads[] array
    DashboardViewModel.cs             # Behind Home and Extras: the controller cards, the engine state, and each extra's switch and status
    DashboardViewModel.Home.cs / .Cards.cs / .Extras.cs / .Crosshairs.cs / .FirstRun.cs  # Its Home, card, Extras, crosshair and first-run parts
    AddControllerViewModel.cs         # Add a Controller (#574): the type tiles and the device that drives the new controller
    SearchViewModel.cs                # Search (#574), opened from the title bar's box or Ctrl+K
    PadViewModel.cs                   # Per-slot mapping/settings/deadzone/macro configuration
    PadViewModel.Sections.cs          # The controller page's six sections and which of the page's former tabs each holds (#574)
    PadViewModel.Mouse.cs             # Mouse Gestures group state (Sticks & Triggers): per-(slot, device) mouse-gesture settings (#200)
    PadViewModel.Touchpad.cs          # Touchpad group state (Motion & Touch): per-(slot, device, pad) gesture settings
    PadViewModel.AudioDsp.cs          # Audio group state (Lights & Sound): crossfeed / EQ / limiter settings per (slot, device) (#347)
    PadViewModel.Centering.cs         # Wheel centering's card and the Release Test (#588)
    DevicesViewModel.cs               # Physical device list with live input visualization
    DeviceRowViewModel.cs             # Single device card in the Devices page
    SettingsViewModel.cs              # App-level settings (polling rate, driver status, etc.)
    MappingItem.cs                    # Single axis/button mapping row in PadPage
    MappingSourceItem.cs              # One source row within a multi-source MappingItem (Engine.Data.MappingSource)
    MacroItem.cs                      # Macro definition: trigger, actions, repeat mode, state machine
    ShiftLayerInfo.cs                 # VM wrapper around one ShiftActivator on a slot's MappingSet (#61)
    MenuEditorItem.cs                 # Editor VM for one radial / touch menu on a slot's MappingSet, write-through like the mapping grid (#9)
    MidiSlotConfig.cs                 # Per-slot MIDI config: channel, velocity, CC/note counts, legacy output port
    DeviceSlotConfig.cs               # Per-slot, per-device output config (the Adaptive Triggers and Lighting groups, a mouse's or keyboard's Control This Device’s Lighting switch, #494)
    KbmSlotConfig.cs                  # Per-slot keyboard+mouse output config (SOCD / Snap Tap, #205)
    ExtendedSlotConfig.cs                 # Extended VC config: axis/button/POV/stick/trigger counts (HIDMaestro Extended profile)
    StickConfigItem.cs                # Thumbstick deadzone / anti-deadzone / linear config
    TriggerConfigItem.cs              # Trigger deadzone / anti-deadzone / max range config
    ProfileShortcutViewModel.cs       # Global button-combo → profile-switch shortcut row (GlobalMacroData)
    RemoteLinkNearbyPeer.cs           # One PadForge PC discovered on the LAN, listed on the Remote Link page in Extras (#138)
    RemoteLinkTrustedPeer.cs          # One trusted peer row in the Settings paired-peer manager (#138)
    CrosshairItem.cs / MagnifierItem.cs # One crosshair, and the magnifier, as their Extras pages edit them (#585)

  Search/
    SearchService.cs, SearchIndexBuilder.cs, SearchMatcher.cs, SearchNavigator.cs, ...  # Search (#574): an index built from the pages' own markup, the live pages, controllers, devices and profiles, the documentation, and the way to each result

  Views/
    HomePage.xaml(.cs), HomePage.Cards.cs # Home (#574): a card per controller with its live 3D or 2D picture, the engine's state, Add Controller
    PadPage.xaml(.cs)                 # The controller page: a header and six sections, from Mappings to Macros & Menus (#574)
    ExtrasPage.xaml(.cs)              # Extras (#574): a catalog of sixteen tiles (ExtrasPage.Keys), each opening the page of one optional feature
    AddControllerView.xaml(.cs)       # Add a Controller, hosted in a ShellDialog (#574)
    SearchPanel.xaml(.cs)             # Search (#574): the query, the grouped results and the key hints, hosted in a ShellDialog
    DevicesPage.xaml(.cs)             # Physical device list with live input visualization
    SettingsPage.xaml(.cs)            # Polling rate, driver install, Updates card (#457)
    ProfilesPage.xaml(.cs)            # Profile management: save/load/delete
    AboutPage.xaml(.cs)               # Version, credits, license
    ControllerModelView.xaml(.cs)     # 3D controller visualization (HelixToolkit viewport)
    ControllerModel2DView.xaml(.cs)   # 2D controller overlay (Canvas-based)
    ControllerSchematicView.xaml(.cs) # Schematic controller diagram (vector-based)
    KBMPreviewView.xaml(.cs)          # Keyboard+Mouse interactive preview
    MidiPreviewView.xaml(.cs)         # MIDI piano keyboard + CC slider preview
    MousePreviewControl.xaml(.cs)     # Read-only mouse graphic for Devices page detail pane
    VRPreviewView.xaml(.cs)           # VR slot preview: left and right hand controller art with live input regions (#49)
    MenuOverlayWindow.xaml(.cs)       # Click-through radial / touch menu HUD, pulled from ActiveMenuOverlay on the ~30 Hz UI timer (#9)
    IconPicker.xaml(.cs)              # Shared emoji and image picker for menu cells and shift layers, in a Popup (#471)
    CopyFromDialog.xaml(.cs)          # Copy mappings + every assigned device's tuning from another slot
    ProfileDialog.xaml(.cs)           # Save new profile (name + exe list)
    RemoteLinkPairDialog.xaml(.cs)    # First-contact pairing approval: short authentication string + fingerprint (#138)
    RemoteLinkPasswordDialog.xaml(.cs) # Set/enter the Remote Link portable-identity password (#138)

  Models3D/
    ControllerModelBase.cs            # Abstract base for 3D models (OBJ loading, part animation)
    ControllerModelXbox360.cs         # Xbox 360 3D model parts and animation bindings
    ControllerModelXboxSeries.cs      # Xbox Series 3D model, real Share button, replaces the Xbox One stand-in for Series profiles
    ControllerModelDS3.cs             # DualShock 3 mesh, one appearance
    ControllerModelDS4.cs             # DualShock 4 3D model parts and animation bindings
    ControllerModelDualSense.cs       # DualSense 3D model
    ControllerModelDualSenseEdge.cs   # DualSense Edge: DualSense body against the DualSenseEdge asset folder
    ControllerModelSwitch2Pro.cs      # Switch 2 Pro mesh, serves every Nintendo slot (switch-pro and switch2-pro profile families)
    ControllerModelSteamDeck.cs       # Steam Deck mesh (#337/#338)
    ControllerModelSteamController.cs # 2015 Steam Controller mesh (#337/#338)
    ControllerModelSteamController2.cs # 2026 Steam Controller mesh (#337/#338)
    ControllerPose.cs / ModelGlow.cs  # How far sticks tilt and triggers turn, and how held parts light, shared by the controller page and Home's cards
    ControllerStill.cs / LiveModel.cs # A Home card's still picture of a model, and the frozen model the card moves (#574)

  Models2D/
    ControllerOverlayLayout.cs        # 2D overlay positioning data (button/stick coordinates)
    Controller2DColorways.cs          # Per-colorway sprite variants for the 2D overlays
    NintendoPreviewMap.cs             # Raw-HID button index to Nintendo preview target mapping
    PadTouchArea.cs                   # A touchpad's touch area in its click sprite's pixels
    LiveArt.cs                        # A controller's 2D art as a Home card moves it (#574)

  2DModels/                           # PNG sprites from Gamepad-Asset-Pack (MIT)
    DS3/                              # DualShock 3 sprites, drawn by tools/dualshock3_art.py
    DS4/                              # DualShock 4 sprites
    DualSense/                        # DualSense sprites
    DUALSENSEEDGE/                    # DualSense Edge sprites
    XBOX360/                          # Xbox 360 sprites
    XBOXONE/                          # Xbox One S sprites (shared with Elite / Adaptive)
    XBOXSERIES/                       # Xbox Series sprites (adds Share button overlay)
    SWITCHPRO/                        # Switch Pro sprites
    SWITCH2PRO/                       # Switch 2 Pro sprites
    STEAMDECK/ STEAMCONTROLLER/ STEAMCONTROLLER2/  # Valve family sprites, dispatched by ControllerModel2DView like every other family
    VRCONTROLLER/                     # VR slot preview art (#49)
    MOUSE/                            # Mouse layers for the KBM preview

  3DModels/                           # OBJ meshes, loaded from the assembly's resource stream (MSBuild renames the folder to _3DModels)
    DS3/                              # DualShock 3 meshes, flat, split by tools/dualshock3_mesh.py
    DS4/                              # DualShock 4 meshes
    DualSense/                        # DualSense meshes (Touchpad split out for click-mapping)
    DualSenseEdge/                    # DualSense Edge meshes
    XBOX360/                          # Xbox 360 meshes (Handheld Companion, CC BY-NC-SA 4.0)
    XboxSeries/                       # Xbox Series meshes, also serve Xbox One / Elite / Adaptive profiles
    Switch2Pro/                       # Switch 2 Pro meshes (every Nintendo slot)
    SteamDeck/                        # Steam Deck meshes, flat (#337/#338)
    SteamController/                  # 2015 Steam Controller meshes, flat, from Valve's STEP (#337/#338)
    SteamController2/                 # 2026 Steam Controller meshes, flat, from Valve's STEP (#337/#338)

  Controls/
    CurveEditor.xaml(.cs)             # Interactive sensitivity curve editor (Bezier/linear)
    RangeSlider.cs                    # Dual-thumb range slider (deadzone min/max)
    TriggerTravelArc.xaml(.cs)        # Trigger travel arc visual for the adaptive-trigger surfaces
    EqCurveControl.cs                 # Graphic EQ response curve for the controller-audio DSP group (#347)
    SettingRow.cs, SegmentButton.cs, FoldList.cs, ExtraTile.cs, ShellDialog.cs, SearchField.cs, ...  # The PadForge 6 controls the boards draw (#574)

  Views/Controls/
    LabeledShapeIcon.xaml(.cs)        # Labeled shape glyph
    ProfilePill.xaml(.cs)             # Profile chip used in the shell and dialogs
    TriggerEffectGraph.xaml(.cs)      # Adaptive-trigger effect curve graph

  Converter/
    BoolToTriggerShapeKindConverter.cs # bool → trigger shape kind (left / right)
    BoolToVisibilityConverter.cs      # bool → Visible / Collapsed
    CrossGeometryConverter.cs         # Cross/X geometry for close buttons
    NormToCanvasConverter.cs          # Normalized float → Canvas pixel coordinate
    SignedNormToCanvasConverter.cs    # Signed normalized (-1..+1) → centered Canvas position
    NullToCollapsedConverter.cs       # null → Collapsed, non-null → Visible
    PercentToSizeConverter.cs         # Percentage → pixel size
    SlopedWedgeGeometryConverter.cs   # Wedge geometry for trigger visuals
    StringToVisibilityConverter.cs    # Non-empty string → Visible, empty → Collapsed
    DzShapeNameConverter.cs           # DeadZoneShape → display name
    EnumEqualityVisibilityConverter.cs / EnumIndexConverter.cs  # Enum comparison and index binding
    IndexLessThanVisibilityConverter.cs / IndexToLetterConverter.cs / OneBasedIndexConverter.cs
    HexToBrushConverter.cs / RgbToBrushConverter.cs  # Color string or RGB triple → Brush
    CultureLanguageConverter.cs       # Culture → the language its picker row declares (#504)
    EqBandTypeNameConverter.cs        # EQ band type enum → display name (#347)
    EnumEqualityConverter.cs          # Enum name match → bool
    BracketPartConverter.cs           # The part of a string before, inside or after its first bracket pair, for an in-sentence link (#574)
    BytePercentConverter.cs           # A 0 to 255 byte setting shown as a percent (#574)
    FoldSummaryConverters.cs / ResetAllNameConverter.cs  # A folded card's On / Off, and the screen-reader name of a card's Reset All (#574)
    LogScaleConverter.cs              # A whole number on a 0 to 100 slider by its logarithm

  Resources/
    ControllerIcons.xaml              # XAML resource dictionary with controller icon geometries
    Shell.xaml                        # The sidebar's line icons and the templates that draw the sidebar (#574)
    Dialogs.xaml                      # The frame every PadForge 6 dialog is, and the parts the dialog boards repeat (#574)
    ZackslyIcons/                     # Vendor button-glyph icon set
    Automation/                       # The AutoHotkey, Python and PowerShell libraries Save a Library… writes, and their examples (#600)
    Plugins/                          # The plugin kit Save the Plugin Kit… writes: a C# plugin with its project and build script, one plugin per library language, and the kit's guide (#600)
    Themes/                           # The starter themes, one .pftheme file each (#591)
    Fonts/Aurebesh.ttf                # The Aurebesh font Galactic Basic is drawn in, with its license and attribution beside it (#590)
    BthPS3/                           # Microsoft-signed BthPS3 + BthPS3PSM drivers and the DS3 WinUSB INF (embedded)
    PadForge.ico                      # Application icon
    PadForge-logo.png                 # App logo bitmap (WPF Resource)
    PadForge-icon.png                 # App icon bitmap (WPF Resource)
    Strings/
      Strings.resx                    # Base (American English) UI string resources
      Strings.Designer.cs             # Hand-written INotifyPropertyChanged resource accessor
      Strings.<tag>.resx              # One translation per file, en-GB among them (see Localization)
      Languages.tsv                   # The one list of languages the catalog reads
    SDL3/x64/SDL3.dll                 # SDL3 native library (custom fork: HM filter + Switch 2 Pro + 16-XInput + Share button)
    SDL3/arm64/, OpenXInput/arm64/, VisualCpp/arm64/   # ARM64 copies for the win-arm64 build (since 4.5.1)
    SDL3/x64/libusb-1.0.dll           # libusb for HIDAPI backend (Switch 2 support)
    VisualCpp/x64/                    # msvcp140.dll, vcruntime140.dll, vcruntime140_1.dll: SDL3.dll's C++ runtime, bundled so no redistributable install is needed
    Vosk/arm64/libvosk.dll            # ARM64 Vosk recognizer, built by tools/build-libvosk-arm64.sh (the x64 build takes the Vosk package's own)
    OpenXInput/x64/xinput1_4.dll      # OpenXInput fork. Single-file-embedded into PadForge.exe. SetDllDirectory at launch resolves it ahead of System32. Filters HM virtuals from PadForge's own XInput view
    Interhaptics/x64/HAR.dll          # Interhaptics engine, P/Invoked lazily by SensaHapticsService, the Razer Sensa row's worker (#374, #494)
    Interhaptics/x64/Interhaptics.RazerProvider.dll  # HAR.dll's Razer Sensa backend
    Corsair/x64/iCUESDK.x64_2019.dll  # Corsair's iCUE SDK 4.0.84 redist library, loaded while iCUE runs (#557)
    MysticLight/x64/MysticLight_SDK_x64.dll  # MSI's Mystic Light SDK 1.0.0.8, loaded while Mystic Light runs (#557)
    WinMD/Windows.Devices.Midi2.winmd # Metadata of the in-box Windows MIDI Services API, projected at build time
    HIDMaestro/HIDMaestro.Core.dll    # HIDMaestro SDK v2.4.4, x64 and ARM64 payloads of its driver and of usbip-win2's host controller in one assembly (HMContext, HMProfile, HMController, SubmitState, SubmitRawReport)
    HidHide_1.5.230_x64.exe           # Embedded HidHide installer (x64 build only)
    HidHideArm64/                     # HidHide_ARM64.zip (the Microsoft-signed ARM64 driver) + nefconc.exe, embedded in both builds for ARM64 machines

  WebAssets/
    index.html                        # The phone's home page: the layout used last, four common layouts, More Layouts (#574)
    js/home_client.js                 # Its client: the layout tiles, the finish dots, the viewer's name (#555, #574)
    css/padforge.css                  # The colors and shared parts of every page, the app's dark brushes (#574)
    controller.html                   # Controller UI shell (dynamic overlay layout)
    touchpad.html                     # Touchpad surface UI
    css/controller.css                # The playing page: a controller's 2D art with touch zones over it
    js/controller_client.js           # WebSocket client, touch handling, layout renderer
    js/nipplejs.min.js                # Virtual joystick library for analog sticks
    custom.html                       # Browser-side custom pad builder (#296)
    js/custom_client.js               # Builder client, persists layouts via /api/custom-layouts (#296)
    js/pad_fit.js                     # Places a custom pad's controls on a screen of any shape, each keeping its size and shape
    gamepad.html                      # Browser Gamepad: forwards a controller paired to the phone (#402, #415)
    js/gamepad_client.js              # Its client: Gamepad API reads, the ping echo, resync (#402)
    js/fullscreen.js                  # Fullscreen toggle where the browser offers element fullscreen (#402)
    menus.html                        # Web Menus: a slot's Touch Grid menus as tiles, with the profile picker (#471)
    display.html, js/display_client.js, css/layout_view.css, js/layout_view.js  # The controller picture page for a stream's browser source (#555), and the resting drawing it shares with the home page's cards
    css/pad_widgets.css, js/pad_widgets.js  # A custom pad's controls, for its own page and Remote Play's
    js/gamepad_map.js                 # A controller the browser's Gamepad API reads, put into PadForge's slots, for the Browser Gamepad page and Remote Play's
    play.html, js/play_*.js           # Remote Play's page
    answer.html                       # The page a paired phone answers PadForge's automation questions on (#600, Services/WebAnswer.cs)

  Themes/
    Generic.xaml                      # Custom control default styles (RangeSlider)
```

### PadForge.Engine

```
PadForge.Engine/
  Properties/
    AssemblyInfo.cs

  Common/
    SDL3Minimal.cs              # SDL3 P/Invoke declarations (init, joystick, gamepad, haptic, sensor)
    ISdlInputDevice.cs          # Interface: GetCurrentState(), GetDeviceObjects(), rumble
    SdlDeviceWrapper.cs         # Joystick/Gamepad open, state reading, GUID construction, haptic
    SdlKeyboardWrapper.cs       # Keyboard via Raw Input, ISdlInputDevice adapter
    SdlMouseWrapper.cs          # Mouse via Raw Input with delta accumulation, ISdlInputDevice adapter
    RawInputListener.cs         # Hidden HWND_MESSAGE window, RIDEV_INPUTSINK, per-device state
    CustomInputState.cs         # API-agnostic input snapshot: axes[24], sliders[8], povs[4], buttons[256], gyro[3], accel[3], per-pad touchpads[]
    DeviceObjectItem.cs         # Metadata for one axis/button/hat on a device
    ForceFeedbackState.cs       # Per-device rumble: change detection, haptic effect lifecycle
    GamepadTypes.cs             # Gamepad struct (XInput layout), TouchpadState, RawHidState, KbmRawState, MidiRawState
    LfeOutputState.cs           # Packed per-slot LFE voice state for rumble-to-audio: four ushort voices in one long, one Volatile read/write per side (#236)
    InputTypes.cs               # DeviceObjectTypeFlags + MapType enums, ObjectGuid + InputDeviceType constant classes
    VirtualControllerTypes.cs   # VirtualControllerType enum (Xbox 0, PlayStation 1, Extended 2, Midi 3, KeyboardMouse 4, Nintendo 5, Vr 6), IVirtualController interface
    VrRawState.cs               # One slot's VR output: VrHandRaw left + right, button bits mirroring HMVRButton exactly (#49)
    InputHookManager.cs         # WH_KEYBOARD_LL / WH_MOUSE_LL hooks for mapped input suppression
    MouseMotionConsume.cs       # Which movement and wheel directions of a mouse Consume Mapped Inputs holds back
    HeldKeys.cs / NumberPad.cs  # The name a held key went down with, and the Shift that Windows lets go of for the number pad
    MergedInput.cs              # The merged rows' part of a keyboard or mouse PadForge reads without Raw Input
    InputCapture.cs             # This PC's keyboard and mouse while a window gives them to the PC it shows (Remote Play)
    OwnTouch.cs                 # Tells PadForge's own touches from a finger on this PC's screen
    PrecisionTouchpadReader.cs  # Windows Precision Touchpad reader (Raw Input, HID descriptors, tip-switch, multi-report frame assembly, HID-contact-id-stable slot assignment)
    TouchpadOverlayDevice.cs    # On-screen overlay touchpad surface (implements ISdlInputDevice)
    WebControllerDevice.cs      # Virtual input device from browser clients (implements ISdlInputDevice)

  Data/
    DeadZoneShape.cs            # Deadzone shape enum
    DeviceTuning.cs             # Per-pad-per-slot tuning bag (gyro, etc.)
    MappingRow.cs               # One output row inside a MappingSet (Target, Sources, CombineMode, LayerMask)
    MappingSet.cs               # Per-VC mapping table: rows + ShiftActivators (Issue #61) + Menus (#9)
    MappingSetMigrator.cs       # Loads v2 per-device PadSetting mapping fields into the v3 MappingSet shape
    MappingSource.cs            # One physical input feeding a row: Kind, DeviceGuid, Descriptor, Invert, Half, …
    MappingTranslation.cs       # Cross-layout mapping translation (Xbox/PlayStation/Nintendo/Extended/MIDI/KBM equivalence)
    PadSetting.cs               # Per-slot tuning (deadzones, force feedback, lighting, AT, MIDI, etc.)
    PassthroughCloneGenerator.cs # 1:1 passthrough clone of a physical device onto an Extended VC (#196)
    RumbleAudioConfig.cs        # Per-slot Rumble to Audio config carried on the MappingSet (#236)
    PerDeviceSettingsEntry.cs   # (v3.3) Clipboard payload. One per assigned device on Copy / Paste / Copy From, carrying a nested PadSettingJson
    ShiftActivator.cs           # One activator on a MappingSet: input descriptor, Mode, Kind, LayerMask, color
    UserDevice.cs               # Physical device record: GUID, name, capabilities, runtime state
    UserSetting.cs              # Links a UserDevice (InstanceGuid) to a pad slot (MapTo) with a PadSetting

  Menus/
    MenuDefinitionEntry.cs      # (v4.1) XML-serializable menu definition: kind (radial/grid), host surface, fire type, items with optional direct bindings (#9)
    MenuEvaluator.cs            # (v4.1) Hover-commit state machine: engage, hover, Click / ClickRelease / TouchRelease / Always fire types (#9)
    MenuSelectionMath.cs        # (v4.1) Pure radial-wedge / grid-cell selection math on the shipped #88 radial-zone convention (#9)
    MenuLinks.cs                # (7.0.0) Which menu a cell opens, and which of two menus a shared push or press belongs to (#630)
    MenuPush.cs                 # (7.0.0) One push on a menu's Steer With, from its start until it is let go (#630)

  Touchpad/
    GestureRecognizer.cs        # (v3.3) Per-tick touchpad recognizer: Tier 1 (swipes/radial/taps/longpress), Tier 2 (pinch/rotate/multi-finger), Tier 3 (shape matches via ShapeRecognizer + angular-margin)
    ShapeRecognizer.cs          # (v3.3) Canonical $Q point-cloud matcher (Magrofuoco/Vatavu/Anthony/Wobbrock 2018). Resample → Scale → TranslateTo, matched[]-tracked CloudDistance, LUT-driven ComputeLowerBound, bidirectional CloudMatch
    ShapeTemplate.cs            # (v3.3) Pre-processed template: PointCloud + LookupTable, FingerCount, ThresholdOverride, AngularSignature
    AngularMarginRecognizer.cs  # (v3.3) Per-segment angle-direction matcher that follows the algorithm GestureSign's PointPatternAnalyzer describes. Runs alongside ShapeRecognizer on single-finger templates, and its match counts when both name a shape
    InBoxShapeTemplates.cs      # (v3.3) Procedural builders for the in-box shapes (Circle, CircleCCW, Square, Triangle, Z, Checkmark)
    TouchpadCustomGesture.cs    # (v3.3) XML-serializable user-recorded gesture, compiled to a ShapeTemplate at profile load
    TouchpadGestureContext.cs   # (v3.3) Per-(slot, device, padIdx) gesture state: finger paths, timestamps, FiredGesturesThisFrame, cooldown
    TouchpadGestureSettings.cs  # (v3.3) Per-(slot, device, padIdx) toggles + thresholds (every feature off by default)
    TouchpadSettingsEntry.cs    # (v3.3) Serialization wrapper that pairs TouchpadGestureSettings with its (DeviceGuid, TouchpadIndex) key inside PadSetting
    SwipeHapticsEvaluator.cs    # (v4.1) Per-(slot, device, pad) finger-travel accumulator emitting a swipe-haptic tick per travel detent (#219)
    ClickHapticsEvaluator.cs    # Per-(slot, device, pad) debounce of the pad's click into a click on press and on release (#622)
    TouchpadGestureAutoArm.cs   # Turns on the gesture families an imported profile's mappings read

  Mouse/                        # Mouse-gesture recognition (#200)
    MouseGestureRecognizer.cs   # Per-tick recognizer over the accumulated mouse path
    MouseGestureContext.cs      # Per-(slot, device) gesture state
    MouseGestureSettings.cs     # Per-(slot, device) toggles + thresholds
    MouseGestureSettingsEntry.cs # Serialization wrapper keyed by device GUID

  RemotePlay/                   # Remote Play's messages, packets, pacing, WebRTC and the stream between paired PCs: Media/, Rtc/, Link/ (see Remote Play below)

  RemoteLink/                   # Peer-to-peer controller sharing over LAN or the internet (#138, #294). Off by default
    LinkServer.cs               # TCP control listener (pairing handshake) + UDP input/feedback stream
    LinkServer.RemotePlay.cs    # The server's part of Remote Play between two paired PCs
    LinkDiscovery.cs            # LAN discovery of nearby PadForge PCs (the Remote Link page's nearby list)
    LinkConnection.cs           # ILinkControlChannel: transport-agnostic duplex control channel
    LinkHandshake.cs            # SAS pairing handshake, yields the 32-byte session key + trust material
    LinkSession.cs              # AEAD seal/open of datagrams on the input/feedback channel
    DeviceListPieces.cs         # A device list that one packet does not hold, cut into pieces and joined again
    TcpControlChannel.cs        # ILinkControlChannel over TCP: u32-length-prefixed framing with a size cap
    UdpControlChannel.cs        # ILinkControlChannel over a punched UDP path, same framing contract (#294)
    CustomInputStateCodec.cs    # Compact absolute-frame codec for CustomInputState datagrams
    OutputEffectCodec.cs        # Codec for the reverse output relay (rumble / effect, consumer → owner)
    PeerCrypto.cs               # Pinned suite: X25519, Ed25519, ChaCha20-Poly1305, HKDF-SHA256 (BouncyCastle)
    PeerIdentity.cs             # This PC's long-lived Ed25519 identity, SHA-256 fingerprint
    PeerTrust.cs                # One trusted-peer record (Ed25519 public key, serialized to PadForge.xml)
    PeerTrustStore.cs           # Trust list + admission decision (FirstContact vs known key)
    IdentityProtector.cs        # At-rest wrap of the private identity key (DPAPI or password)
    AntiReplayWindow.cs         # IPsec-style sliding replay window over the datagram sequence (RFC 6479)
    RemotePeerDevice.cs         # A peer-exposed device surfaced into the local pipeline (peer:// path)
    StunClient.cs               # STUN binding requests that learn this PC's reflexive address (#294)
    NatProfile.cs / PortPredictor.cs # NAT behavior classification and the port guess a symmetric NAT needs (#294)
    HolePuncher.cs              # UDP hole punch against the peer's candidate addresses (#294)
    PunchedConnection.cs        # The datagram path a landed punch yields (#294)
    IrohRelayClient.cs          # iroh relay client, the guaranteed lane when a punch cannot land (#294)
    LinkCode.cs                 # Short shareable link code that carries the peer identity (#294)
    LinkAssignments.cs          # The versioned, bounded remote-assignment payloads inside a session (LinkAssignmentCodec)
    LinkConnectionLifetime.cs   # One connection's device inventory, slot reservations and reconnect authorization
    LinkAdmissionCoordinator.cs / OwnedLinkCallbacks.cs # Admission attempts by server epoch and revocation, and callbacks keyed to their owner
    Dht/                        # First-contact signaling over the public BitTorrent DHT (#294), because
                                #   an idle host's router drops the caller's probes and neither side can
                                #   punch first: Bencode, Krpc, UdpKrpcTransport, Bep44Record (BEP 44
                                #   mutable items), CodeRendezvous, IPresenceStore, DhtPresenceStore,
                                #   PresenceRecord, PresenceService, RemoteLinkInternetService
```

### tools/

```
tools/
  DsuDiag/                      # Standalone DSU client for motion data diagnostics
  Ds4InputDump/                 # DS4 raw HID input dump (Report 0x01 passthrough debug)
  PersonaVerify/                # Composite USB persona audio verification harness
  SteamWorkshopSmoke/           # Manually-run live-network smoke harness for the Workshop client
  SteamWorkshopSweep/           # Wild-corpus regression sweep for the Workshop config translator
  WdgProbe/                     # Runs the handheld learner's ACPI _WDG / WMI path outside the app (#343)
  OutputFamilyProbe/            # One virtual controller of each family through PadForge's own code, read back from Windows
  combomeasure/                 # WPF width-measurement harness for the lighting pickers in every language
  rowmeasure/                   # The same harness for fixed-size rows (Profiles shortcut row, raw hat strip, equalizer row, gesture recorder hint, pad page first tier) in every language
  build-libvosk-arm64.sh        # Builds the ARM64 libvosk.dll bundled at PadForge.App/Resources/Vosk/arm64
  l10n/                         # Translation checker, resx writer, and the rules every translation passes
  capture_all.ps1               # The one screenshot script: every wiki and README screenshot in one run (+ _wrapper for elevation)
  prep_xml_for_capture.ps1      # Preps PadForge.xml with sample slots and macros for capture runs
  convert_screenshots.ps1 / add_slots_via_ui.ps1 / probe_macro_list.ps1
  mirror_screenshots.py         # Mirrors captured shots into the repo and the site, erroring on any gap
  diag-sweep.ps1                # Runtime self-diagnostics harvest via UI Automation, must run elevated
  btaudio-trace.ps1 / button-trace.ps1 / effect-trace.ps1  # Diag-mirror tails: DualSense BT audio,
                                #   button surface and edges, DS5 effect lane
  deploy.ps1                    # Copy the published exe to C:\PadForge and relaunch
  kill_padforge.ps1             # Elevated kill of a running instance
  verify_site_carousel.ps1      # Site carousel check
  overlay_positions.py          # 2D controller overlay coordinate generator
  gen_mouse_art.py / gen_2d_colorways.py / gen_dualsense_edge_art.py / gen_switchpro_s2_art.py
  gen_*.py                      # Also the lighting-table generators that write the *.g.cs files (#557)
  steam_controller_2015_mesh.py / steam_controller_2026_mesh.py  # Valve STEP to per-part OBJs
  dualshock3_mesh.py / dualshock3_art.py  # DualShock 3 mesh split and its drawn 2D set
  steam_controller_2026_pads.py / steam_deck_stick_well.py       # Mesh fix-ups on those sets
```

### New since the initial trees (through 4.0.0)

The `Common/Input/`, `Services/`, `Engine/Data/`, and `Engine/RemoteLink/` trees above cover the core pipeline and the physical-device / Remote Link subsystems. Later feature work added these files, kept here so the core trees stay readable:

**App `Common/Input/`**

- `SocdCleaner.cs`. SOCD / Snap Tap cleaner for the keyboard VC (#205)
- `XboxGipGuideLedWriter.cs`. Guide-button LED brightness for Xbox One+ over the `\\.\XboxGIP` interface (#209)
- `SteamHomeLedSetter.cs`. Home-button LED brightness for the 2015 Steam Controller via SDL's Steam HIDAPI hint (#209)
- `SwitchHomeLedSetter.cs`. HOME-button LED brightness for the Switch Pro Controller and right Joy-Con via per-device `SDL_SetJoystickLED`, queued to a background worker because the Switch subcommand path waits for the controller's ACK under SDL's joystick lock (#226, the third #209 lane, since 4.1.0)
- `PlayerIdentityDefaults.cs`. Console-style player color / DualSense pip idle-floor defaults (#191)
- `RemoteLinkOutputRouter.cs`. Consumer-side hub for the reverse output relay (#138)
- `FanatecRawHidWriter.cs` / `LogitechRawHidWriter.cs` / `ThrustmasterRawHidWriter.cs`. Per-vendor wheel/pedal FFB writers, over `RawHidOutput.cs` (shared overlapped raw-HID write)
- `SincResamplingSampleProvider.cs`. Windowed-sinc resampler for the haptic-tone downmix (#147)
- `SoundMacroService.cs`. Sound playback for macro actions (#83)
- `BluetoothBatteryService.cs`. Bluetooth battery percent read from the device's own PnP battery property (#187)
- `BluetoothLinkHelper.cs`. Host-side Bluetooth disconnect / power-off via `IOCTL_BTH_DISCONNECT_DEVICE` (#162)
- `HapticToneService.cs` (HD haptic tones #147) with `HapticToneService.Triton.cs` (the grips of a 2026 Steam Controller, #381), `MidiInputDevice.cs` (MIDI input #128), `NfcReaderDevice.cs` / `NfcTagRegistry.cs` / `WinScard.cs` (NFC #150), `AudioPassthroughService.cs`, `WiiSpeakerService.cs`

**Engine `Common/`**

- `ConsumerControlWrapper.cs` + `ConsumerUsageTable.cs` (Consumer Control #168), `MidiInputState.cs`, `TouchpadInputState.cs`, `IdleInputDetector.cs`, and the `Common/Mapping/` subtree (`SourceCoercion`, `SourceEvaluator`, `CombineHelper`, `MappingExpression`, `TargetKind`, `SourceKindRuntime`)
- `ConstantForceEvaluator.cs` / `ConstantTriggerForceEvaluator.cs`. Fill in the user-configured Constant Force / Constant Trigger Force override when game-driven rumble is silent
- `CustomControllerLayout.cs`. Per-slot HID descriptor shape for the Extended VC path (replaces the v2 `ExtendedDeviceConfig` struct)
- `MacroRumbleOverride.cs`. Per-slot ephemeral rumble override driven by the `MacroActionType.Rumble` action
- `ShiftCycleStepper.cs`. Pure Next/Previous/wrap/Base stepping math for a Shift Cycle activator cursor (#119)
- `DeviceNameSanitizer.cs`. Cleans HID product-string device names (trailing NULs / fixed-size buffer junk)
- `StableXInputInstance.cs`. Resolves a stable PnP instance ID for an XInput-backed Xbox pad when SDL reports a synthetic `XInput#N` path
- `XboxControllerIdentity.cs`. Single source of truth for "is this an Xbox One+ pad that accepts the 9-byte impulse-trigger HID output report"
- `SdlDiagLog.cs`. In-memory diagnostics ring (SDL DEBUG lines, poll-loop stall watchdogs, subsystem diagnostics). `crash.log` is the only sanctioned on-disk artifact
- `GamepadObjectNames.cs`. Canonical display names for the gamepad axes / buttons the mapping surfaces show
- `SyntheticInstanceId.cs`. Stable instance ID for devices SDL surfaces without a real PnP path
- `SpaceMouseDecoder.cs`. Descriptor-driven decode of 3Dconnexion 6DoF reports (#288). Shape comes from the report descriptor, never from report length. Reports `0x1C` and `0x1D` carry the numbers of the keys held (`IsNumberDown`)

**Engine namespaces**

- `Haptics/` (`HapticToneEncoder`, `HapticToneReducer`, `WiiSpeakerAdpcm`, since 4.4.0 `TritonPcmEncoder` for the 2026 Steam Controller's native PCM haptics, #381, and since 7.1.0 the classes that make and time that stream, among them `TritonHapticStream`, `HapticPlayoutRing`, `TritonGripRumble` and `TritonTriggerHaptics`). Since 4.1.0: `Menus/` (`MenuDefinitionEntry`, `MenuEvaluator`, `MenuSelectionMath`, and since 7.0.0 `MenuLinks` and `MenuPush`) and `Touchpad/SwipeHapticsEvaluator.cs`, joined by `Touchpad/ClickHapticsEvaluator.cs` (#622). The `RemoteLink/` subtree is listed in full above.

New `InputDeviceType` values `Touchpad = 26`, `Midi = 27`, `Nfc = 28`, `ConsumerControl = 29` (append-only, serialized as ints in `PadForge.xml`) make NFC readers, Consumer Control collections, and MIDI devices device sources. Later cycles appended `HeadsetMotion = 30`, `Microphone = 31`, `HandheldButtons = 32`, `SystemMotion = 33`, `HeadTracker = 34`, `Tablet = 35`, `VrController = 36`, `LogitechGKeys = 37`, `AnalogKeyboard = 38`, `WebMenus = 39`, the vendor rows' `PeripheralLighting = 40` and `PeripheralHaptics = 41` (#494), `KeyboardScreenKeys = 42` (#519), `NovintFalcon = 43` (#521), `GameTelemetry = 44` (#531), `TwitchChat = 45` (#555) and `Program = 46` (a device a script, assistant or plugin adds over the Automation pipe, #600) under the same rule. A Remote Link peer's shared controller surfaces through `RemotePeerDevice` (an `ISdlInputDevice`), carrying the peer's own device type.

### Since 4.1.0

The 4.1.0 cycle's Workshop import (#9) and its discussion spin-offs added:

- **Flick stick (#225)**. `SourceKindRuntime.TickFlickStick` turns stick rotation into calibrated mouse counts on the dedicated `KbmRawState.MouseFlickX` lane, resolved layer-aware off the `KbmMouseX` row and forwarded 1:1 by the KBM VC (no `MouseSensitivity`, no velocity accumulator)
- **Absolute touchpad pointer (#9 B-15)**. A "Touchpad N Pointer" source family that claims the `MouseAbsX/Y` absolute-cursor lane while a finger is engaged (Steam's `mouse_region` behavior). The KBM VC positions the cursor via `SetCursorPos` on the primary monitor
- **Touchpad swipe haptics (#219)**. `Engine/Touchpad/SwipeHapticsEvaluator.cs` accumulates finger travel into per-detent ticks. `TouchpadPulseService.cs` delivers 80 ms pulses through the Sony dispatcher's rumble bytes, `HapticToneService.QueueTouchpadPulse` covers the Steam Controller family. Click haptics (#622) add `Engine/Touchpad/ClickHapticsEvaluator.cs`, which turns each pad's click into a click on press and on release through the same two lanes, `HapticToneService.QueueTouchpadClick` for the Steam Controller family
- **Radial / touch menus (#9 B-17)**. `Engine/Menus/` (definition model on the slot's `MappingSet`), `InputManager.MenuRuntime.cs` (per-(slot, device, menu) hover-commit runtime), `InputManager.OpenMenu.cs` (one menu opens another, #630), `MenuEditorItem.cs` (the menu editor's VM in Macros & Menus), `MenuOverlayWindow.xaml(.cs)` (click-through HUD)
- **Mouse-gesture Custom activation (#216)**. A sixth gesture-activation session armed by a recorded cross-device input (keyboard key, gamepad button, wheel pedal) held while gesturing
- **Switch HOME LED (#226)**. `SwitchHomeLedSetter.cs`, the third #209 Guide LED lane (see the writer list above)
- **Nintendo virtual controllers (#215/#246)**. `VirtualControllerType.Nintendo`, a fourth HM-backed slot family. A console-family face like Xbox / PlayStation (own group, icon, Nintendo button lettering) riding the Extended raw-HID data path on a catalog profile (`switch-pro` by default, with the Switch 2 Pro's `switch2-pro-controller` and `switch2-pro-controller-composite` also in the picker). No Customize surface: the slot always deploys the catalog profile as-is
- **Rumble to Audio / Bass Shakers (#236)**. Routes the game feedback each slot's virtual controller receives to WASAPI render endpoints as low-frequency sine tones. `RumbleAudioService` + `RumbleAudioSampleProvider` (App) render, `LfeOutputState` (Engine) packs the four voices into one long, and the poll loop's `UpdateRumbleAudioLane` publishes once per tick from the slot's `MappingSet.RumbleAudio` config. Surfaced as the Bass Shakers group under Rumble & Haptics
- **Controller-button SOCD (#240)**. `SlotButtonSocd.cs` extends #205's keyboard Snap Tap to gamepad and raw-HID slots: pair cleaning on the slot's final combined output right before the Step 5 submit, configured via `MappingSet.SocdMode` / `SocdPairs`

### Since 4.2.0

**App `Common/Input/`**

- `HMaestroVRController.cs`. The VR slot type (#49). One `HMVRController` pipe drives both SteamVR hands. Haptic pulses arrive as (hand, amplitude, duration) and fan into the slot's `Vibration` entry with a decay timer, because the rumble path latches motor speeds until someone writes zero
- `SonyHeadsetMotionDevice.cs` / `SonyHeadsetHid.cs` / `HeadTrackerHid.cs` / `HeadTrackerMath.cs`. Sony headset head tracker (WH-1000XM5 family) over Bluetooth Classic as an Android Head Tracker HID sensor collection, surfaced as a motion-only `ISdlInputDevice` (#188). `HeadTrackerMath` synthesizes an angular rate from consecutive rotation vectors when the descriptor reports rotation but no gyro usage
- `AtToImpulseTranslator.cs`. Adaptive-trigger blocks a game writes to a virtual DualSense, translated to Xbox impulse-trigger output when the physical pad is an Xbox One+ (#271 item 3)
- `MidiServiceRecovery.cs` / `MidiEndpointJanitor.cs`. A `midisrv` restart, at most once every two minutes, for a hung create, a hung availability probe, a hung input session or connection, a hung endpoint query or legacy port listing, a release before a runtime uninstall whose worker was at work 15 s without finishing, or a refused session, and never for a hang in a classic driver, which no restart reaches, or on a PC without the MIDI service. Also removal of PadForge MIDI endpoint devnodes Windows MIDI Services stranded past their owner's death
- `PlayStationEffectWriter.cs`. The former `SonyEffectWriter.cs`, renamed to match the PlayStation VC family naming

**App `Common/`**

- `Telemetry/`. Racing-telemetry sources for wheel RPM LEDs, listed in the tree above
- `AmbientMotionProbe.cs`, `StickBoundary.cs`, `StickPeakHoldBehavior.cs`, `StickTrailBehavior.cs`, `EmberTheme.cs`, `DeviceTransport.cs`, `DeviceTypeGlyph.cs`, `MenuIconResolver.cs`, `ComboBoxWidthBehavior.cs`

**Engine**

- `Common/VrRawState.cs`. `VrHandRaw` left + right per slot. Button bits mirror `HMVRButton` exactly, so the wrapper's conversion is a cast rather than a table
- `Mouse/`. Mouse-gesture recognition, listed in the tree above
- `Data/RumbleAudioConfig.cs`, `Touchpad/TouchpadGestureAutoArm.cs`

`VirtualControllerType.Vr = 6` is appended after `Nintendo`. Numeric values are persisted, so the enum is append-only.

### Since 4.2.0, shipped in 4.3.0

**App `Common/Input/`**

- `OpenVrConsumerService.cs`. Consumes real VR hardware as input sources (#287). The HMD pose becomes a "VR Headset" device (lean and orientation axes plus gyro / accel), and every tracked controller becomes a "VR Controller" device. Runs its own `OpenVrConsumer` thread
- `SpaceMouseService.cs`. 3Dconnexion SpaceMouse bridge (#288). Opens the 6DoF HID puck directly and streams it into SDL as a virtual joystick, so the mapping grid, macros, curves, DSU, and per-app profiles consume it unchanged. Report shape comes from `Engine/Common/SpaceMouseDecoder.cs`. The nine keys a SpaceMouse Enterprise sends by number alone (`NumberKeys`) follow the first 32 buttons
- `PsMoveDirectService.cs`. PS Move over USB and Bluetooth (#277). Per-pad calibration blobs are read over USB and cached by MAC, and the Bluetooth lane scales its sensors from them, the psmoveapi architecture
- `MicrophoneInputDevice.cs`. A Windows capture endpoint exposed to the pipeline as an `ISdlInputDevice` (#317). Its buttons are the registered voice phrases: button 0 is "Any Phrase", each phrase sits at its own stable index
- `VoicePhraseRegistry.cs` / `VoicePulse.cs`. The persisted phrase-to-index registry, and the per-pad pulse store `SdlDeviceWrapper.ExternalVoiceAugment` applies each poll so a spoken phrase reads as an ordinary button press

**App `Services/`**

- `VoiceMacroService.cs` / `VoskVoiceEngine.cs`. Voice macro recognition (#317), one session per microphone. Vosk is the shipped engine, behind the same session surface SAPI uses
- `WebControllerTls.cs` / `WebCustomLayoutStore.cs` / `QrCode.cs`. The web controller's HTTPS lane, its browser-built custom pad layouts, and the QR generator for the pairing card (#296)
- `WebControllerAccess.cs`. The access code that guards the web controller's optional plain HTTP address, its cookie, and its encrypted storage
- `WebMenusService.cs`. The Web Menus page's content (#471): one snapshot per phone, built on the UI timer from the engine's own menu gates, and the token table `/api/menuicon` serves icons from

**Engine**

- `Common/SpaceMouseDecoder.cs`, `Common/GamepadObjectNames.cs`, `Common/SyntheticInstanceId.cs`
- `RemoteLink/`. The #294 internet lane, listed in full in the tree above: `StunClient`, `NatProfile`, `PortPredictor`, `HolePuncher`, `PunchedConnection`, `UdpControlChannel`, `IrohRelayClient`, `LinkCode`. Direct punch first, iroh relay as the guaranteed fallback

### Peripheral outputs (#494)

A mouse, keyboard, lit unit or vendor row assigned to a virtual controller is an output device of that controller, the way a DualSense is. It takes the controller's lighting through its own Lighting group under Lights & Sound when PadForge can light it, and its rumble through its own Force Feedback group under Rumble & Haptics when it can rumble. A device is lit through its vendor's software while that software runs. While it does not, PadForge lights the device on its own where it has a path to it: Logitech HID++, a Razer or SteelSeries control collection, or a HID LampArray collection. This subsystem replaced the Razer Chroma (#373) and Logitech LIGHTSYNC (#382) lightbar mirror services and the Razer Sensa switch (#374). Detail on [Peripheral Outputs Internals](peripheral-outputs-internals.md).

**App `Common/Input/Peripherals/`**

- `PeripheralOutputs.cs`. The hub: the link table, each row's haptic level, each lighting claim and the ruling between claims, the Set Chroma Color assertions, the backend states. Every setter is lock-free or takes only the hub's own leaf state
- `PeripheralLinker.cs`. Vendor software presence, read from the registry, files and process names, the watch on running vendor programs, and the pure rules that tie a row to its output paths
- `PeripheralOutputHost.cs`. Runs with the engine: the link pass, every 500 ms while anything is lit or owed and on a notice otherwise, the walk of the present HID collections, claim pruning, the workers' lifetimes, the crash path, and the Razer Sensa worker while its row is assigned or Identify buzzes it
- `PeripheralOutputRow.cs`. The Razer Chroma, Logitech LIGHTSYNC, SteelSeries GG and Razer Sensa rows, synthetic devices with no inputs
- `PeripheralUnitRow.cs`. The row of a lit unit no mouse or keyboard row reaches: a headset, a mousepad or a light strip that Windows lists as a HID LampArray
- `PeripheralLightingColor.cs` / `GameLightbarCapture.cs`. One device's color for one slot under the game's lightbar, and that lightbar as a DualShock 4 or DualSense virtual controller receives it
- `GameColorHold.cs` / `GameProgramWatch.cs`, in `Common/Input/`. How long a device keeps a game's color (#629): the lengths, which one counts for a device, and when one is over. The second says which program the game is and whether it has closed
- `PeripheralRouteText.cs`. The line the Lighting and Force Feedback groups show: where the output goes, and why it does not show
- `PeripheralProductIds.cs`. Product IDs that name a Razer or SteelSeries device's kind
- `HidppBackend.cs` / `HidppUnits.cs` / `HidppLightPlan.cs`. The Logitech HID++ worker: unit discovery, receiver pairing tables, battery reads, feature 0x19B0 waveforms, and the light plans for features 0x8070 and 0x8071 with their per-key partners 0x8080 and 0x8081
- `IDirectUnitBackend.cs` / `DirectBackends.cs`. The contract of a backend that lights or rumbles one device at a time, and the one place those backends are made
- `LampArrayBackend.cs` / `LampArrayProtocol.cs` / `WindowsLightingState.cs`. The HID LampArray worker, its reports and descriptor checks, and whether Windows Dynamic Lighting lights a collection
- `RazerDirectBackend.cs` / `RazerDirectProtocol.cs` / `RazerDirectTable.cs` / `RazerGuard.cs`. The Razer worker, its 90-byte report, the product table, and the lock third-party Razer tools share
- `SteelSeriesDirectBackend.cs` / `SteelSeriesDirectProtocol.cs`. The SteelSeries worker and the frames of each command family
- `TouchSenseBackend.cs` / `TouchSenseProtocol.cs` / `TouchSenseChannel.cs` / `TouchSenseWinUsb.cs` / `TouchSenseMouseDevice.cs`. Rumble on a Logitech iFeel mouse bound to WinUSB: the worker, its frames, the one WinUSB handle per mouse, and the mouse row PadForge reads itself
- `ChromaBackend.cs` / `LedSdkBackend.cs` / `GameSenseBackend.cs`. The Razer Chroma REST, Logitech LED SDK and SteelSeries GameSense workers

**App `Common/Input/`**

- `InputManager.PeripheralRows.cs`. Step 1's phase 1m, which opens and retires the vendor rows and the unit rows
- `InputManager.TouchSenseMice.cs`. Step 1's phase 1n, which opens and retires the rows of bound TouchSense mice
- `HidCollectionRuntime.cs` / `HidReportChannel.cs` / `RealHidAccess.cs`. The walk of every present HID collection, the report channel with bounded calls, and the test host's refusal of real devices
- `HidppHaptics.cs`. The HID++ 2.0 frames for the haptic feature 0x19B0
- `HapticRumbleShaper.cs`. Rumble strength to a waveform and a repeat interval, for devices that play fixed waveforms

**App `Services/`**

- `GameSenseClient.cs`. The client for the GameSense server in SteelSeries GG: one PADFORGE game with a tactile rumble event and a color event per device type
- `LogiLedEngineNative.cs`. Finds and binds the LED engine G HUB or Logitech Gaming Software installs, so PadForge ships nothing of Logitech's
- `SensaHapticsService.cs`. The Razer Sensa row's worker, through the bundled Interhaptics engine
- `TouchSenseBinding.cs`. Which TouchSense mice are bound to PadForge's WinUSB package, and whether a mouse still on Windows' driver declares the buzz report
- `PeripheralSwitchMigration.cs`. Turns the retired switches into vendor-row assignments, once per file

`ChromaLightbarService.cs` and `LightsyncLightbarService.cs` are gone.

### Game mods (#529)

Game mods written for DSX send DualSense trigger programs and lights as JSON over UDP on the same PC. With **Accept DSX Game Mods** on, PadForge listens in DSX's place and plays what the mods send on the DualSense and DualShock 4 controllers on its virtual controllers. Detail on [Game Mods Internals](game-mods-internals.md).

**App `Common/Input/`**

- `GameModProtocol.cs`. The packet parser, the trigger encoder for DSX's 27 trigger modes and 17 custom modes, the light conversions, and the reply
- `GameModEffects.cs`. What the mods hold on each of their controllers, which virtual controller each controller number reaches, and the trigger thresholds Step 5 applies
- `GameModSender.cs`. The program that owns a mod's UDP port, found in the system's UDP tables, and the process handle that says when it exits

**App `Services/`**

- `GameModServer.cs`. The loopback UDP server: one receive thread, the reply to each packet, and the senders it watches
- `GameModPortFiles.cs`. The two port files mods read, written when the server starts
- `DsxStandIn.cs`. Extracts and runs the DSX.exe stand-in, tied to PadForge's lifetime by a kill-on-close job object
- `InputService.GameMods.cs`. The server's lifetime, the Game Mods tile's and page's status line in Extras, and the Devices and pad page lines

**`PadForge.DsxStandIn/`**

- `Program.cs`. The stand-in: it waits on the process ID passed as its one argument and exits when that process does

Driving games send their telemetry over UDP, and Assetto Corsa publishes it in shared memory. With **Listen for Game Telemetry** on, the Game Telemetry row reads it, Custom Expression variables read it in its own units, and the wheel RPM lights read the game from the row (#531). Detail on [Game Telemetry Internals](game-telemetry-internals.md).

**App `Common/Input/Telemetry/`**

- `TelemetryFrame.cs`, `TelemetryDecoders.cs`, `TelemetryReader.cs`. The frame, one decoder per game family, and the format choice with Auto-Detect's hold
- `KunosSharedMemory.cs`. Assetto Corsa's three pages, opened read-only
- `CustomTelemetryFormat.cs`. The user's packet formats and their readers
- `GameTelemetryRuntime.cs`. The mirror of the Game Telemetry settings the engine reads, the expression values and the wheel lights' engine values
- `GameTelemetryDevice.cs`. The row: the socket, the forward socket, the axes and buttons

**App `Common/Input/`**

- `InputManager.GameTelemetry.cs`. Step 1 phase 1i2
- `MacroTriggerEffects.cs`. The adaptive trigger effects macros hold, one store per slot

**App `Services/`**

- `InputService.GameTelemetry.cs`. The status line of the Game Telemetry tile and page in Extras, and the Devices panel line

### Since 5.2.2, shipped in 5.3.0

**App `Program.cs`.** The process's entry (`StartupObject`). A give-back task's run (`GiveBackRun`) answers in `Main` before any WPF assembly loads, since at a boot it runs in a session with no desktop. Every other start creates `App` and runs it.

**App `Common/ConfigImport/`** (#561). Import of another tool's profile file. Detailed on [Profile Import Internals](profile-import-internals.md).

- `ForeignConfigReader.cs`, `ForeignConfigImporter.cs`. The file's kind from its contents, never its extension, and the reason keys of the import preview, each an `Import_Tr_*` string
- `RewasdTranslator.cs`, `Ds4WindowsTranslator.cs`. A reWASD `.rewasd` file (JSON, schema 3) and a DS4Windows profile (XML, root `DS4Windows`) turned into a profile
- `ImportBuilder.cs`, `DirectInputKeys.cs`. The rows, layers and macros a translator builds, and the DirectInput scan codes of reWASD's keyboard buttons mapped to Windows virtual keys through the active layout

**App `Common/Input/OnScreenKeyboard/`** (#566). The keyboard menu style. Detailed on [On-Screen Keyboard Internals](on-screen-keyboard-internals.md).

- `OskModel.cs`, `OskEngine.cs`, `OskView.cs`. How the keyboard is laid out and driven, what its controls and pointers read each tick, and each key as the window draws it. `InputManager.OnScreenKeyboard.cs` runs it on the poll thread
- `OskPredictor.cs`. Word suggestions from Windows' own text prediction (`Windows.Data.Text.TextPredictionGenerator`), asked off the poll thread
- `OskTextFocusWatcher.cs`. UI Automation focus events for **Open for Text Boxes**, subscribed only while a menu asks
- `OskWindows.cs`. The keyboard layout of the window being typed into, read once per layout with `ToUnicodeEx`
- Engine `Menus/KeyboardMenu.cs` holds the layouts and the control defaults (`KeyboardMenuDefaults`), and `Menus/MenuHotbar.cs` runs Steam Input's hotbar mode on four inputs. App `Views/OnScreenKeyboardWindow.xaml(.cs)` is the window, and `Views/OverlayPlacement.cs` places it, the Screen Overlay and the Touchpad Overlay on a monitor in DPI units

**App `Common/Input/ScreenColor/`** (#559). The Screen Color lighting mode. Detailed on [Screen Color Internals](screen-color-internals.md).

- `ScreenColorSource.cs`. The color or picture one device's settings ask of the screen, with one result shared by devices with the same settings. Reading keeps a display's capture running
- `ScreenCaptureWorker.cs`, `ScreenDxgi.cs`, `WindowsCaptureGrabber.cs`. The capture thread and its two grabbers, Desktop Duplication and Windows.Graphics.Capture
- `StreamedScreen.cs`. The small pictures Remote Play makes of a display for the lighting while it reads that display, and the grabber that takes them
- `ScreenColorMath.cs`. One downscaled picture of a display and the reductions taken from it. `Peripherals/ScreenPicture.cs` is the small picture a device's lights spread across

**App `Common/Input/Twitch/`** (#555). The Twitch Chat row. Detailed on [Twitch Chat Internals](twitch-chat-internals.md).

- `TwitchChatClient.cs`, `TwitchChatDevice.cs`, `TwitchChatRuntime.cs`. The IRC connection, the synthetic row that presses buttons when viewers type commands, and what the controller picture page reads of the chat
- `ChatCommandRegistry.cs`, `ChatCommandParser.cs`, `ChatCommandPlayer.cs`. The words offered as buttons (a stable button per word), their steps, and the commands waiting to play
- `ChatGamepadPlacement.cs`, `ChatTurns.cs`. Where the usual words sit in SDL's gamepad layout, and who approves a viewer's `!claim`. Engine `Common/GamepadPlacement.cs` is the placement rule the Bliss-Box ports share
- App `Services/DisplayPose.cs` and `WebAssets/display.html` draw the controller for a stream's browser source. `Views/ChatCommandsDialog.xaml(.cs)` edits the word list

**Screen Overlay** (#560). `Views/ScreenOverlay.xaml(.cs)` is a borderless, never-focused window that shows what a keyboard screen shows, `Views/ScreenOverlayContentView.cs` draws its content, and `ViewModels/ScreenOverlayItem.cs` is one overlay's group on the Screen Overlay page in Extras, identified by its number.

**Key colors and lighting backends** (#557). Detailed on [Peripheral Outputs Internals](peripheral-outputs-internals.md).

- `Common/Input/MacroKeyColors.cs`, `ViewModels/MacroKeyColorChoices.cs`. The Set Key Colors and Clear Key Colors actions: the lights an action names, and the per-slot store they play in
- `Peripherals/KeyFrame.cs`, `LightMap.cs`, `KeyLightingSettings.cs`, `LearnedKeyMaps.cs`, `KeyboardProfileBackups.cs`. The light colors one controller asks of one device, what one light is, what a layer's other lights show, the key names learned with Map Key Lights, and a keyboard's stored lighting profile as it was before PadForge wrote over it
- `ViewModels/KeyColorsCardViewModel.cs`, `KeyTargetPickerViewModel.cs`, `LedStripsCardViewModel.cs`, `MapKeyLightsViewModel.cs`, with `Views/KeyLightsView.cs` and `Views/MapKeyLightsDialog.xaml(.cs)`. The Key Colors and LED Strips cards, the picker the macro actions share, and Map Key Lights
- `Peripherals/HidLightingBackend.cs`, `HidLightingFamily.cs` and the `HidFamilies/` folder. One worker that lights every device of the OpenRGB controller families through the device's own lighting collection, light by light, and one file per family
- `Peripherals/OpenRgbBackend.cs`, `OpenRgbClient.cs`, `OpenRgbProtocol.cs`, `OpenRgbDevices.cs`, `OpenRgbKeys.cs`, `OpenRgbServerPort.cs`. The OpenRGB route: while OpenRGB runs with its SDK server on, PadForge lights its devices through that server
- `Peripherals/SdkCategoryBackend.cs`, `AuraSdkBackend.cs`, `MysticLightBackend.cs`, `IcueBackend.cs`, `WootingRgbSdkBackend.cs`, `VendorPrograms.cs`, `OwnLightingChannels.cs`, `Services/IcueSdkNative.cs`. The vendor SDK routes (ASUS Aura, MSI Mystic Light, Corsair iCUE, Wooting) that light a vendor's devices by kind while the vendor's program runs, and the ACPI and WMI channels laptops are lit through
- `tools/gen_*.py` write the `*.g.cs` tables these use. See [Build and Publish](build-and-publish.md#diagnostic-tools-tools)

**WinUSB keyboards, mice and touchpads** (#549). Detailed in [Driver Installation Internals](driver-installation-internals.md#keyboards-and-mice-use-only-in-padforge).

- `Common/Input/WinUsbKeyboards/`. `WinUsbKeyboardChannel`, `WinUsbKeyboardDevice`, `WinUsbMouseDevice`, `HidKeyboardReports`, `HidMouseReports` and `KeyboardTakeovers`: a keyboard or mouse read over WinUSB and presented as the row it had
- `Common/Input/Touchpads/` and Engine `Common/Touchpads/`. A precision touchpad read by PadForge alone: `TouchpadNodes`, `TouchpadMouseDevice`, `TouchpadCapture`, `TouchpadPointer`, `TouchpadMouse`
- `Services/WinUsbKeyboardBinding.cs`, `GiveBackTask.cs`, `GiveBackRun.cs`, `Views/KeepDriverDialog.xaml(.cs)`. The offer, the Task Scheduler give-back and the Keep prompt

**Other additions.** `Common/Input/BluetoothFirmwareService.cs` (a Bluetooth LE pad's firmware revision from its Device Information service), `Common/Input/Ds4UsbAudio.cs` (where a DualShock 4's USB audio plays, #546), `Services/FreedButtonCleanup.cs` (clears what still names a removed word, phrase, tag or learned button), Engine `Common/Mapping/BoundedReads.cs` (the range, sector, stage, wedge and disc reads Steam imports lower to), Engine `Common/XmlSafeText.cs` (text the settings file can hold), `Controls/MarqueeLabel.cs` and `Converter/LogScaleConverter.cs`.

**Subsystem folders with their own pages.**

| Folder | Page |
|---|---|
| Engine `Common/AnalogKeyboard/` and `Routes/`, App `Common/Input/AnalogKeyboard*.cs` | [Analog Keyboards Internals](analog-keyboards-internals.md) |
| Engine `Common/BlissBox/`, App `MainWindow.BlissBox.cs`, `Services/DreamcastScreenService.cs` | [Bliss-Box Internals](bliss-box-internals.md) |
| Engine `Common/ForceDimension/`, App `Common/Input/Falcon/`, `MainWindow.Falcon.cs` | [Novint Falcon Internals](novint-falcon-internals.md) |
| App `Common/Input/KeyboardScreens/`, `MainWindow.KeyboardScreens.cs`, Engine `Common/Logitech/LogitechArxLibrary.cs`, `Common/MadCatz/Strike7Library.cs` | [Keyboard Screens Internals](keyboard-screens-internals.md) |
| Engine `Common/Logitech/` (the G-key files) | [Logitech G-Keys Internals](logitech-g-keys-internals.md) |
| Engine `Common/OpenXr/` | [OpenXR Input Internals](openxr-input-internals.md) |
| App `Services/ExternalControlService.cs` | [External Control Internals](external-control-internals.md) |
| App `Common/Input/AcpiWmi.cs` | [Handheld PC Buttons Internals](handheld-buttons-internals.md) |

Engine `Common/Tablets/` holds the pen tablet capture (`WindowsTabletDevice`, `TabletCaptureQueue`) that the taken-touchpad capture copies. See [Touchpads](driver-installation-internals.md#touchpads).

### Since 5.3.1, shipped in 6.0.0

**The interface** (#574). PadForge 6 rebuilt the interface in place. The sidebar holds Home, Devices, Profiles, Extras, a Controllers label over one entry per controller, and Add Controller, with Settings and About in its footer (`MainWindow.xaml.cs`, `BuildNavigationItems`). `Views/HomePage.xaml(.cs)` and `HomePage.Cards.cs` replaced the Dashboard. `Views/ExtrasPage.xaml(.cs)` is a catalog of the optional features, twelve tiles in 6.0.0, fifteen in 6.1.0 and sixteen with Remote Play, each opening a page (`ExtrasPage.Keys`). The controller page groups its former tabs into six sections (`ViewModels/PadViewModel.Sections.cs`). Search is `Search/` and `Views/SearchPanel.xaml(.cs)`, Add a Controller is `Views/AddControllerView.xaml(.cs)` with `ViewModels/AddControllerViewModel.cs`, and the parts the shell and the dialogs share are `Resources/Shell.xaml`, `Resources/Dialogs.xaml`, `Views/DialogWindow.cs` and `Controls/ShellDialog.cs`. Home's cards move their pictures through `Models3D/ControllerStill.cs`, `LiveModel.cs`, `ControllerPose.cs`, `ModelGlow.cs` and `Models2D/LiveArt.cs`. `DashboardViewModel` kept its name and backs Home and Extras.

**Polling rate.** The loop's rate is a number of passes a second, 60 to 10,000 (`InputManager.PollingRateHz`), resolved from the global setting and a profile's override by `Common/Input/PollingRates.cs`. `PollSchedule.cs` says when each pass is due, `EveryPassFrameGate.cs` spaces the frames sent on every pass at high rates, and `InputManager.PollLoad.cs` writes what the passes cost on the heartbeat line. See [Engine Thread](#1-engine-thread-inputmanager-polling-rate).

**SInput pads** (#584). Engine `Common/SInputControllerIdentity.cs` names the SInput pads SDL opens, and App `Common/Input/SInputReportPacker.cs` packs report 0x01 of the Extended SInput Gamepad persona. `Common/Input/HMaestroSubmitLane.cs` sends a virtual controller's frames from a thread of its own on a profile with a protocol host, whose submit can wait up to 200 ms for the driver, so the poll thread does not wait.

**Flydigi Apex** (#586). Engine `Flydigi/` (the protocol, the trigger effects and their translator, the screen format) and App `Common/Input/Flydigi/` (the service, the session, the screen's pictures and sender), with `UserEffectsDispatcher.TriggerEffectPads.cs`, `Peripherals/HidFamilies/FlydigiApexLighting.cs`, `MainWindow.FlydigiScreen.cs` and `Views/FlydigiScreenDialog.xaml(.cs)`. Detail on [Flydigi Apex Internals](flydigi-apex-internals.md).

**Crosshairs and the magnifier** (#585). App `Common/Crosshairs/`, `Services/CrosshairData.cs`, `Services/MagnifierService.cs`, `Services/InputService.Crosshairs.cs`, `Common/Input/InputManager.Crosshairs.cs` (the macro toggles), `Controls/CrosshairView.cs`, `Controls/MagnifierViews.cs` and `Views/PixelOverlay.cs`. Detail on [Crosshair and Magnifier Internals](crosshair-magnifier-internals.md).

**Wheel centering** (#588). Engine `Common/Steering/` (the steering model, the vehicle, road grip, the Release Test), App `Common/Input/WheelCenteringWriter.cs` and `WheelCenteringFacts.cs`, `Common/Telemetry/SurfaceGrips.cs`, `Services/InputService.Centering.cs`, `ViewModels/PadViewModel.Centering.cs`, `Controls/SteeringCharts.cs` and `Views/ReleaseTestDialog.xaml(.cs)`. Detail on [Wheel Centering Internals](wheel-centering-internals.md).

### Since 6.0.0, shipped in 6.0.1

**Themes** (#591). App `Common/Themes/` (the theme file, its palette and tokens, the theme engine and manager, game looks and Steam game art, and `WebThemeSheet`, which dresses the web pages in the theme), `Controls/ThemeBackdrop.cs`, `Views/Controls/ThemeGallery.xaml(.cs)` and `Views/ThemeBuilderDialog.xaml(.cs)`. The starter themes are `Resources/Themes/*.pftheme`, written by `tools/gen_starter_themes.py`. Detail on [Themes Internals](themes-internals.md).

**Languages and imports.** `Converter/LanguageFaceConverter.cs` and the Aurebesh font (`Resources/Fonts/`, #590), and `Common/ConfigImport/DsxTranslator.cs`, which imports a DSX profile (#589).

### Since 6.0.1, shipped in 6.1.0

**Touch Controller** (#599). An on-screen controller drawn over the desktop and played by touch. App `Common/TouchController/` holds the pad model, its placement, labels, scene and renderer, and the starter pads. App `Services/TouchController/` holds the service, the Arrange session and its host, and `Overlay/`, the plain Win32 windows the pad is drawn in (`TouchControllerOverlay`). The device is Engine `Common/TouchControllerDevice.cs`, which the service registers as a program's device is registered (`InputManager.TouchController.cs`), and `InputManager.TouchControllerPress.cs` plays Press Rumble. `Services/TouchControllerData.cs` is what `PadForge.xml` keeps, `Services/InputService.TouchController.cs`, `ViewModels/TouchControllerPage.cs` and `DashboardViewModel.TouchController.cs` run its page in Extras, and `Views/TouchControllerArrangeWindow.xaml(.cs)` is Arrange. See [Touch Controller](../features/touch-controller.md).

**Automation** (#600). App `Services/Automation/` serves the `PadForge.Automation` pipe (`AutomationPipe`, one connection per program), with the sessions, the levels and consent, the approval questions, holds and claims, and the devices a program adds (`ProgramDevices`, `InputDeviceType.Program`). `Assistant/` is the Model Context Protocol server assistants reach over that pipe (`AssistantServer`, built on `ModelContextProtocol.Core`), its tools and their undo, and the copy of `PadForge.exe` an assistant starts. `Web/` is the web helper: the same protocol over HTTP (`WebMcp`), its access and its tunnels. `Services/Plugins/` starts and watches plugins, `Services/Install/` is `--install`, and `Services/Catalog/` lists the live objects and dialogs an assistant can name. On the engine side, `InputManager.Automation.cs` is the pass hook a program's watch reads, `InputManager.OutputCauses.cs` marks what a program fed, and `ProgramInputGate.cs` and `Common/OwnOutputGuard.cs` keep a program's keys and clicks from windows that run with rights and from PadForge's own question buttons. The libraries, the plugin kit and PadForge's skill for assistants are embedded resources (`Resources/Automation/`, `Resources/Plugins/`, `skills/padforge/`), and `PadForge.PluginProbe` builds the kit. See [Automation](../features/automation.md), [Assistants](../features/assistants.md), [Scripts](../features/scripts.md) and [Plugins](../features/plugins.md).

**One running copy and the command line** (#600). `Common/CommandLineSwitches.cs` reads the command line the same way for every reader. `Services/ClientRun.cs` is a start that hands its switches to the running copy and prints the answer, `RunningCopy.cs` finds that copy, `InstanceLock.cs` is the single-instance lock in a private namespace bounded by the Administrators group, `InstanceSignal.cs` is the running copy's side, and `StartWithRights.cs` starts the app with administrator rights. See [Command Line](command-line.md).

**Problem recorder** (#600). App `Common/Recording/` (the capture the poll thread feeds, the readers it compares, the store, the review and the save), Engine `Recording/` (the recording's format, `RecordingCodec` and `RecordingReader`) and Engine `Privacy/PrivacyScrubber.cs`, which replaces private values before a recording is saved. `Services/ProblemRecorder.cs`, `ProblemRecorderHost.cs`, `InputService.ProblemRecording.cs`, `MainWindow.ProblemRecording.cs` and `Views/RecordingReviewView.xaml(.cs)` run it. `InputManager.Recording.cs` holds the poll thread's taps. See [Problem Recorder](../features/problem-recorder.md).

**Controller database** (#600). `Common/Input/ControllerDatabase*.cs` (the download, the rows, the baseline and the rule of which row SDL is given), `InputManager.ControllerDatabase.cs`, which hands SDL a new row before Step 1 opens its joystick, and `Services/ControllerDatabaseController.cs`, `ControllerDatabaseUpdater.cs` and `ControllerDatabaseProfileRows.cs`. `ViewModels/SdlMappingCard.cs` and `Views/SdlMappingDialog.xaml(.cs)` show a device's SDL mapping. See [Controller Database](../features/controller-database.md).

**Connection overlays** (#623). `Services/DeviceOverlayDirector.cs` says what a device overlay shows, `InputService.DeviceOverlays.cs` runs them, and `Services/RtssOverlay.cs` shows the profile, controller, device and shift-layer overlays through RivaTuner Statistics Server. See [Connection Overlays](../features/connection-overlays.md).

**Mouse steering** (#600). `InputManager.MouseTravel.cs` gives the engine's Mouse Travel input the road and the force a game sends, Engine `Common/Steering/TireReturn.cs` brings a let-go wheel back the way a car's front tires do, and `ViewModels/MappingItem.MouseTravel.cs`, `MappingSourceItem.MouseTravel.cs` and `Services/Catalog/MouseSteeringCatalog.cs` carry a row's mouse settings. See [Mouse Steering](../features/mouse-steering.md).

**Menu opener** (#603). Engine `Menus/MenuOpener.cs` keeps Opens With's press state for each menu on each slot.


**Polling rate levels.** `Common/Input/PollingRateLevels.cs` names the rates and picks one for a PC from what a pass costs there, measured by `InputManager.RatePick.cs` and `Services/InputService.RatePick.cs`. `ViewModels/SettingsViewModel.PollingRate.cs`, `Resources/PollingRateList.xaml`, `Controls/PollingRateListKeys.cs` and `Converter/PollingRateMsConverter.cs` draw the list.

**Engine cost.** `InputManager.ReadGate.cs` stops reading a keyboard, mouse, touchpad, microphone or consumer control that nothing reads, and stops Raw Input's mouse listening while no mouse is read. `InputManager.SlotQuiet.cs` reuses Step 3's result for a slot whose devices did not move. `Services/InputService.UiPark.cs` slows the UI timer while the window cannot render, and `Services/UiWake.cs` asks for a UI pass when one is needed. `Common/Input/DeviceWalkPacer.cs` paces the device watch loops. `InputManager.PollQos.cs` opts the process out of Windows' power throttling, and `InputManager.QuietCount.cs`, `InputManager.PollPin.cs` and Engine `Common/LoopWakes.cs` serve bench switches (`PADFORGE_DIAG`, `PADFORGE_POLL_PIN`) and do nothing while those are unset.

**Other additions.** `Common/Input/HMaestroContexts.cs` (the one place a HIDMaestro context is made or the SDK's sweep and removal are called), `Common/Input/AudioServiceWatch.cs` (the microphone list registers again when an audio service restarts), `Services/PsmAutoDisableWatch.cs` (#602), `Services/DriverStatusLane.cs`, `Services/DualShock3PressureFill.cs` and `Common/ProcessIntegrity.cs`.

### Since 6.1.4, shipped in 7.0.0

**Open Menu** (#630). A menu cell, a cell's tile on a phone or a macro step opens another menu of its slot. Engine `Menus/MenuLinks.cs` says which menu a cell opens and which of two menus a shared push or press belongs to, `Menus/MenuPush.cs` follows one push until it is let go, and `InputManager.OpenMenu.cs` opens the one menu and closes the others. The number of the menu is in `MenuItemDefinition.OpenMenuId` and `MacroAction.OpenMenuId`. See [Input Pipeline](input-pipeline.md#open-menu).

`Views/RequestCard.xaml(.cs)` shows a question above other windows, and the page it belongs to lists the same one (`ViewModels/RequestItem.cs`). It asks for programs (#600) and for devices that want to watch this PC.

### Remote Play

This PC's picture and sound on another device, which plays from there, and another PC's picture and sound in a window here. App `Services/RemotePlay/` holds who may watch (`RemotePlaySessions`, `RemotePlayStore`), the page's routes and its talk with the PC, what a device's touches, keys and clicks do (`RemotePlayInput`), the capture and the encoders (`Picture/`), the sound and the PC's mute (`Sound/`), and the window's side: its decoder, its sound and the capture of this PC's keyboard and mouse (`Watch/`). Engine `RemotePlay/` holds what touches no display, no sound output and no window: the messages of touch, mouse and keyboard, packets, pacing and rate (`Media/`), PadForge's own WebRTC code (`Rtc/`) and the stream between two paired PCs (`Link/`). `Services/InputService.RemotePlay.cs`, `ViewModels/RemotePlayPage.cs`, `Views/WatchWindow.xaml` and `MainWindow.RemotePlay.cs` run it, and `Services/PageSocket.cs` is the web socket of every page. The page is `WebAssets/play.html` with `play_client.js`, `play_picture.js`, and a script each for touch, the touchpad, the mouse and the keys (`play_input.js`, `play_touchpad.js`, `play_mouse.js`, `play_keys.js`). See [Remote Play Internals](remote-play-internals.md).

### PadForge.SteamWorkshop

```
PadForge.SteamWorkshop/
  ISteamWorkshopGate.cs      # Opt-in gate. Every client constructor throws when it is off
  Api/                       # SteamWorkshopClient (SteamKit2 anonymous CM), Store / Community /
                             #   RemoteStorage / UGC / Artwork HTTPS clients, shared SteamHttp
  Vdf/                       # Original VDF parser (VdfParser, VdfNode, VdfSyntaxException)
  Model/                     # Typed SteamInputConfig model (groups, presets, activators, bindings)
  Translation/               # ConfigTranslator, TranslationReport + reason keys, slot resolver, VK tables
  Cache/                     # SteamWorkshopCache: %LOCALAPPDATA%\PadForge\SteamWorkshopCache, dual budgets
  Local/                     # LocalWorkshopConfigStore: legacy read from the local Steam install
```

Added for the Steam Workshop config import (#9, v4.1). Full detail on [Steam Workshop Config Import Internals](steam-workshop-import-internals.md).

---

## Design Decisions

### Why SDL3 (not DirectInput or raw XInput)

**SDL3 is the sole input abstraction** for all physical controllers, including Xbox/XInput gamepads.

| Advantage | Detail |
|---|---|
| Unified API | Gamepad API normalizes button/axis layouts across Xbox, DualSense, Switch Pro, etc. No per-family code paths |
| Sensor support | Gyro and accelerometer from DualSense, DS4, Switch Pro, and Joy-Con via one API. DirectInput has no gyro/accel |
| Background input | `SDL_HINT_JOYSTICK_ALLOW_BACKGROUND_EVENTS` reads input without window focus |
| Gamepad database | SDL's `gamecontrollerdb` + PadForge's `gamecontrollerdb_padforge.txt` auto-map hundreds of controllers |
| HIDAPI backend | Reads exotic controllers (Switch 2 Pro via custom fork) that no Windows API supports natively |

PadForge makes **no** XInput call to read controller input. XInput slot assignment (0–3) for a new HIDMaestro Xbox virtual controller is deterministic: Step 5 gates the driver's `CreateController` calls by visual position so `xinputhid` allocates kernel slots in creation order, and SDL's XInput backend never sees the HM slots, because the OpenXInput fork's `xinput1_4.dll` it loads skips HIDMaestro devices. The only direct `xinput1_4.dll` P/Invoke anywhere is `XInputGetCapabilitiesEx` / `XInputPowerOff` (ordinals 108 / 103) in `BluetoothLinkHelper`, for host-side Bluetooth power-off (#162).

The SDL3 hints that set this up:

```csharp
SDL_SetHint(SDL_HINT_XINPUT_ENABLED, "1");                 // Xbox enumeration via XInput backend ("SDL_XINPUT_ENABLED")
SDL_SetHint(SDL_HINT_JOYSTICK_ALLOW_BACKGROUND_EVENTS, "1"); // Background input without focus
SDL_SetHint(SDL_HINT_JOYSTICK_HIDAPI_SWITCH2, "1");         // Switch 2 Pro (custom fork)
```

### Why HIDMaestro (not ViGEmBus + vJoy)

Virtual Xbox, PlayStation, Nintendo, Extended, and VR controllers all come from **HIDMaestro**. v2 used ViGEmBus for Xbox / DS4 virtuals and vJoy for everything else. v3 replaces both:

| Advantage | Detail |
|---|---|
| One driver, two roles | HIDMaestro covers Xbox-family, DS4 / DualSense, Switch Pro, and arbitrary HID descriptors (flight sticks, wheels, HOTAS). v2 needed ViGEmBus + vJoy side by side |
| 344 profiles in HIDMaestro's catalog | HIDMaestro ships 344 profiles for the long tail of DirectInput devices, keyboards and mice, and PadForge offers the 246 it can deploy (23 Xbox, 14 PlayStation, 4 Nintendo, 102 Extended, 51 keyboards, 52 mice), plus a profile builder for custom HID descriptors. vJoy was generic-only |
| DualSense native | A real virtual DualSense (lightbar, adaptive triggers, mic LED, touchpad). ViGEmBus only emulated Xbox 360 and DS4 |
| Per-controller `OutputReceived` | One callback per virtual device delivers full game output (rumble, lightbar, AT, FFB). Feeds Sony's `UserEffectsDispatcher` and the FFB decoder |
| One marker to filter | Every HM device carries `HIDMAESTRO` in its path or hardware IDs (a composite persona on its emulated host controller), so one classifier filters them from SDL enumeration. v2's two drivers needed two filters and produced N² phantom controllers at edge cases |
| User-mode (UMDF2) | No kernel-mode HID stack to fight with, no SetupAPI device-node rebuild rules, no `vJoyInterface.dll` handle generation logic. On Windows on ARM every virtual controller is a USB device on usbip-win2's host controller, which HIDMaestro installs in place of its own driver, and Windows' own drivers bind it. On x64 so are the composite USB personas and the profiles whose backend is USB/IP, such as Xbox One S Controller (Model 1708): Full |

### Why Polling (not event-driven)

The input pipeline is a **fixed-rate polling loop**, 1000 passes a second by default and 60 to 10,000 as set:

| Reason | Detail |
|---|---|
| Deterministic timing | Consistent latency regardless of controller type or OS scheduling |
| Multi-device merging | Reads all devices synchronously each frame. Merged output reflects a single point in time |
| Macro evaluation | Natural "frames" for the macro trigger/action state machine |
| Steady output rate | Virtual controllers get constant updates. Event-driven output would burst on activity and go silent on idle |

---

## Design Philosophy

### MVVM with CommunityToolkit.Mvvm

ViewModels extend `ObservableObject` (CommunityToolkit.Mvvm). Properties are hand-written and raise change notifications through `SetProperty`, and commands are `RelayCommand` instances built in code. The `[ObservableProperty]` and `[RelayCommand]` source generators are not used. `ViewModelBase` adds `OnCultureChanged()` for live language switching.

### Command + Event Decoupling

VMs expose commands and raise events instead of calling services or the input pipeline, with a few static-service calls as the exception (PadViewModel drives `RumbleAudioService`'s Bass Shakers test tones directly):

1. VMs raise events (e.g. `PadViewModel.SelectedDeviceChanged`, `PadViewModel.GyroCalibrateRequested`, `DevicesViewModel.ToggleSlotRequested`)
2. `MainWindow.xaml.cs` or service classes subscribe
3. Handlers call `InputService`, `SettingsService`, etc.

This keeps VMs testable and decoupled from the engine thread.

### No DI Container

Dependencies are wired manually in `App.xaml.cs` and `MainWindow.xaml.cs`:

```
Program.Main()
  → GiveBackRun (a give-back task's run answers here and exits)
  → ClientRun (a start that hands its switches to the running copy, or serves an assistant, answers and exits)
  → StartWithRights (a start without administrator rights starts the exe again with them and exits)
  → App.OnStartup()
  → UpdateService.TryRunApplyMode (a copy started with --apply-update is the update installer: it replaces the old copy and exits)
  → UpdateService.IsUpdateInProgress (a launch while an update helper holds the exe exits quietly)
  → Single-instance lock (InstanceLock), then InstanceSignal opens for a second copy to find
  → UpdateService.TryStartPendingInstall (an update downloaded last session installs now, then this copy exits)
  → SetDllDirectory on the single-file extraction directory (OpenXInput's xinput1_4.dll ahead of System32)
  → HIDMaestro orphan sweep on a background task
  → Early language restore (regex parse of PadForge.xml before full load)
  → new MainWindow()
      → Creates MainViewModel (root VM with Pads[] array)
      → Creates SettingsService, InputService, RecorderService, DeviceService
      → Wires ViewModel events → service handlers
      → SettingsService.Initialize() loads PadForge.xml
      → InputService.Start() (when Auto-Start Engine on Launch is on) creates InputManager, starts polling thread
      → UpdateController.Start() arms the automatic update checks (#457)
```

See [Updates Internals](updates-internals.md) for the update steps.

### Title Bar

The window extends its content into the title bar (`ExtendsContentIntoTitleBar`) over a Mica backdrop. The bar (`AppBrandingBar` in `MainWindow.xaml`, 52 pixels high) holds the PadForge mark and name, the Search box, the profile switcher, and the window's own buttons from WPF-UI's `TitleBar`, which keeps Snap Layouts. A click on the Search box, or Ctrl+K anywhere, opens Search. The bar sits on the window's darkest ground (`SteelWindowBrush`) with a hairline under it (#574), and while the engine runs a warm light (`TitleWarmth`) lies across it.

---

## SettingsManager vs SettingsService

Two classes with distinct roles:

### SettingsManager (static, `Common/SettingsManager.cs`)

A **static data container** shared between engine and UI threads:

- **`UserDevices`** / **`UserSettings`** collections (`SyncRoot` locking)
- **Slot arrays**: `SlotCreated[]`, `SlotEnabled[]`
- **Profile data**: `Profiles`, `ActiveProfileId`, `EnableAutoProfileSwitching`
- **Per-type limits**: `MaxXbox360Slots`, `MaxPlayStationSlots`, `MaxExtendedSlots`, etc.
- **Helpers**: `CreateDefaultPadSetting()`, `AssignDeviceToSlot()` / `UnassignDevice()`, `GetAssignedSlots()`, `CanSlotTakeType()` (slot swapping is `InputService.SwapSlots()`)

Partial class split across:
- `Common/SettingsManager.cs`. Profiles, slot arrays, helpers
- `InputManager.Step1.UpdateDevices.cs`. `UserDevices`/`UserSettings` declarations and collection classes

Has no knowledge of XML, ViewModels, or UI.

### SettingsService (instance, `Services/SettingsService.cs`)

The **persistence and sync layer**:

- **Loads** `PadForge.xml` (or `Settings.xml` fallback) via `XmlSerializer` into `SettingsManager`
- **Saves** `SettingsManager` state to XML (manual + auto-save timer)
- **Syncs** SettingsManager data bidirectionally with ViewModels
- **Manages profiles**: save-as, load, delete, default snapshot
- **Tracks dirty state**: `IsDirty` flag, `AutoSaved` event

The engine thread reads `SettingsManager` without referencing the WPF-dependent `SettingsService`.

---

## InputManager Partial Class Split

`InputManager` is a `partial class` split across 47 files for **pipeline stage isolation**. Each file owns one stage's fields, helpers, and state. This avoids a 5000+ line monolith while keeping stages in a single class (they share per-slot arrays and virtual controller references).

| File | Stage | Responsibility |
|---|---|---|
| `InputManager.cs` | Core | Fields, constants, `Start()`/`Stop()`, `PollingLoop(int generation, int pollRun)`, `IDisposable`, motion snapshots, DSU broadcast |
| `InputManager.MenuRuntime.cs` | Steps 2–4b | Radial / touch menu runtime (#9): per-(slot, device, menu) hover-commit contexts ticked in Step 2, fired items read by Step 3 rows / activators / macro triggers, direct bindings delivered in Step 4b |
| `InputManager.OpenMenu.cs` | Steps 2, 4b | Open Menu (#630): a cell or a phone's tile opens another menu in Step 2, a macro step in Step 4b |
| `InputManager.Step1.UpdateDevices.cs` | Step 1 | SDL device enumeration, open/close, HIDMaestro filtering, `UserDevices`/`UserSettings` collection classes |
| `InputManager.KeyboardScreens.cs` | Step 1 | Keyboard screens (#519), Phase 1j2: a row per screen the screen host publishes, with the keys beside it |
| `InputManager.Falcon.cs` | Steps 1, 2 | Novint Falcon (#521), Phase 1j3: the worker sweep that opens Falcons, their rows, and Step 2's hand-off of each Falcon's combined force to its haptic thread |
| `InputManager.BlissBox.cs` | Step 1 | Bliss-Box adapters (#469), Phase 1l: an API sidecar beside each online port row while Read Bliss-Box Adapters is on |
| `InputManager.PeripheralRows.cs` | Step 1 | Peripheral outputs (#494), Phase 1m: the Razer Chroma, Logitech LIGHTSYNC, SteelSeries GG and Razer Sensa rows, each open while its vendor's software is installed, and the unit rows of lit devices no mouse or keyboard row reaches |
| `InputManager.TouchSenseMice.cs` | Step 1 | Peripheral outputs (#494), Phase 1n: the rows of Logitech iFeel mice bound to WinUSB, read over WinUSB on a thread of their own |
| `InputManager.Step1.UsbipVhciGuard.cs` | Step 1 | Self-readback guard, so PadForge never ingests its own virtual controller. It holds the test Step 1 runs on each device it opens (`SelfVirtualSuppressions.PassOver`). A device is passed over on an `HM-CTL-` serial, a `HIDMAESTRO` path, a HIDMaestro hardware id other than the host controller's stamp on its own node or one above it, a place under the usbip-win2 host controller below a USB device whose instance id ends in HIDMaestro's serial (`HM` and twelve hex digits), or a place under that controller with the vendor and product id of a composite persona this process has live, is creating or retired within 10 s, or of any composite profile while the launch sweep runs. An id held on that last ground alone is opened again once it lapses while its device is still in the device tree (`ReleaseLapsed`). Under a host controller that carries the `ROOT\HIDMAESTRO_UDE` stamp, the SDL and OpenXInput forks drop the HID and XUSB interfaces of all of these before Step 1, a real pad forwarded over usbip-win2 included, except a pad xboxgip serves, whose XUSB interface sits past OpenXInput's walk and keeps its slot. An Xbox One instrument that GameInput reports is listed whatever host controller it sits under, and so is what hidapi reads through libusb |
| `InputManager.Step2.UpdateInputStates.cs` | Step 2 | Read `CustomInputState` per device, apply FFB from `VibrationStates[]` + audio bass |
| `InputManager.Step3.MappingSetEval.cs` | Step 3 | Evaluate the per-VC MappingSet (rows, sources, combine modes, shift layers) into OutputState |
| `InputManager.Step3.SteeringLockFeedback.cs` | Step 3 | At-lock steering feedback for the winding-stick / 2D steering path (#94) |
| `InputManager.Step3.UpdateOutputStates.cs` | Step 3 | Map `CustomInputState` → `OutputState` via `PadSetting` descriptors (deadzones, curves, inversion, range clamping) |
| `InputManager.Step4.CombineOutputStates.cs` | Step 4 | Merge device OutputStates per slot into `CombinedOutputStates[]` (max-wins axes, OR buttons) |
| `InputManager.Step4b.EvaluateMacros.cs` | Step 4b | Evaluate macro triggers, execute actions (button/axis overrides, volume OSD, toggle) |
| `InputManager.Step5.VirtualDevices.cs` | Step 5 | Create/destroy `IVirtualController` (HM lifecycle on thread pool, see [HIDMaestro Deep Dive](hidmaestro-deep-dive.md)), submit `CombinedOutputStates[]` via `HMController.SubmitState` / `SubmitRawReport` (HM) or per-VC paths (VR / MIDI / KBM), XInput slot detection |
| `InputManager.Step6.PublishSteeringAngles.cs` | Step 6 | Publish each Xbox / PlayStation slot's steering angle frame (`PublishSteeringAngleFrame`) |
| `InputManager.GyroTilt.cs` | Steps 2–3 helper | Gyro Tilt, the degree-ranged hold mode beside the usual rate mode: Step 2 updates the gravity estimate per (device, slot), Step 3 reads it |
| `InputManager.GyroSimulation.cs` | Steps 2–3 helper | Pitch and Roll Simulation for a DualShock 3 (#474): Step 2 updates the accelerometer rate estimate per (device, slot), Step 3 reads it |
| `InputManager.MenuPublication.cs` | Steps 2-5 | The publication scope Steps 2 through 5 run inside, so a menu cannot observe a half-written frame |
| `InputManager.SteeringAngleRumble.cs` | Steps 6, 2 helper | Steering Angle Rumble: Step 6 publishes each Xbox / PlayStation slot's combined frame, and the next Step 2 force-feedback pass turns the chosen virtual stick axis into rumble |
| `InputManager.Tablets.cs` | Step 1 helper | Windows pen and drawing tablet rows, and their capture state |
| `InputManager.MotionRows.cs` | Steps 3–4 and the motion stage | The Motion Pitch, Yaw and Roll rows (#475): Step 3 reads them per device, Step 4 combines them, and `ApplyMotionRows` composes the slot's motion after the macro pass for Step 5 and DSU |
| `InputManager.PollLoad.cs` | The loop | What the passes cost, by part of a pass, written on the heartbeat line every 10 s |
| `InputManager.GameTelemetry.cs` | Step 1 | Game telemetry (#531), Phase 1i2: the Game Telemetry row's lifecycle, run by the poll thread itself |
| `InputManager.TwitchChat.cs` | Step 1 | Twitch chat (#555), Phase 1i3: the Twitch Chat row's lifecycle, the Game Telemetry row's shape |
| `InputManager.WinUsbKeyboards.cs` | Step 1 | Keyboards and mice bound to WinUSB (#549): a worker finds and opens them on the sweep's cadence, and the poll thread registers and retires their rows |
| `InputManager.Touchpads.cs` | Step 1 helper | Precision touchpads PadForge reads alone: the captured touchpad's motion and buttons fed to its mouse row |
| `InputManager.OnScreenKeyboard.cs`, `.Output.cs`, `.TextFocus.cs` | Steps 2–5 | The On-Screen Keyboard (#566): its runtime on the poll thread, where its keys go (Types Through), and Open for Text Boxes |
| `InputManager.Crosshairs.cs` | Step 4b helper | The Toggle Crosshair, Toggle Magnifier and Magnifier (While Held) macros (#585), carried out on the UI thread |
| `InputManager.PressureRows.cs` | Steps 3–5 | The button pressure rows (discussion #476): Step 3 reads them per device, Step 4 keeps the harder press per button, and Step 5 hands them to the DualShock 3 (SIXAXIS): Full virtual controller |
| `InputManager.TouchController.cs`, `.TouchControllerPress.cs` | Device rows | The Touch Controller's device (#599): the service registers its row as a program's device is registered, and Press Rumble's pulses per slot |
| `InputManager.Automation.cs` | Step 2 | Automation (#600): the devices programs add, and the hook a program's watch reads at the end of Step 2 on every pass |
| `InputManager.OutputCauses.cs` | Steps 2–5 | What a program fed (#600): Step 2 marks it per device, and after Step 4 each slot works out which keys, buttons and pointer a marked control reaches |
| `InputManager.Recording.cs` | The loop | The problem recorder's taps (#600), one volatile read each while no recording runs |
| `InputManager.ControllerDatabase.cs` | Step 1 | Controller database rows (#600): a new row goes to SDL when Step 1 meets the joystick it is for, before it opens it |
| `InputManager.MouseTravel.cs` | Step 3 helper | The road and the force a game sends, for the Mouse Travel input (#600) |
| `InputManager.ReadGate.cs` | Step 2 | Reads that pause while nothing reads the device, Raw Input's mouse listening among them |
| `InputManager.SlotQuiet.cs` | Step 3 | Quiet slots: Step 3's result reused while nothing a slot's pure rows read moved |
| `InputManager.RatePick.cs` | The loop | The rate the loop holds while it measures its pass for the polling rate's pick |
| `InputManager.PollQos.cs` | The loop | The process's power throttling: opted out unless the `PADFORGE_POLL_QOS` bench switch says otherwise |
| `InputManager.QuietCount.cs`, `.PollPin.cs` | The loop | Bench switches: the count of quiet passes under `PADFORGE_DIAG`, and the poll thread's core under `PADFORGE_POLL_PIN` |

`SettingsManager` is also a partial class. Its collection types are declared alongside the Step 1 code that populates them.

---

## Threading Model

Eighteen documented execution contexts. Some run whenever the engine runs, the rest start on demand. The on-demand device services added since 4.2.0 spin their own named threads on top of these (`OpenVrConsumer` for #287, `SpaceMouseMonitor` / `SpaceMouseRead` for #288, `PsMoveDirectRead` / `PsMoveDirectWrite` for #277, `VoiceMacro` for #317, `PadForge.HeadTrackerUdp` for #355), each publishing through the same `ISdlInputDevice` or SDL virtual-joystick seam Step 1 already reads. Head tracking (#355) is an extra: `HeadTrackingRuntime` is a static mirror the Home and Extras view model (`DashboardViewModel`) writes on the UI thread and the poll thread reads. Its UDP and FreeTrack inputs switch independently. Each has a global value (`AppSettingsData.HeadTrackingEnabled`, `AppSettingsData.HeadTrackingFreeTrack`) and a nullable per-profile opinion (`ProfileData.EnableHeadTracking`, `ProfileData.EnableHeadTrackingFreeTrack`), and the global value stands whenever the active profile has no opinion. The OpenXR input (#403), the port, and the ranges are global only. With every input off there is no device row, no UDP socket, no FreeTrack mapping, and no thread.

### 1. Engine Thread (InputManager, polling rate)

```csharp
_pollingThread = new Thread(() => PollingLoop(generation, pollRun))
{
    Name = "PadForge.InputManager",
    IsBackground = true,
    Priority = ThreadPriority.AboveNormal
};
```

Runs the 6-step pipeline (see [Input Pipeline](input-pipeline.md)) `PollingRateHz` times a second: 1000 by default, 60 to 10,000 (`MinPollingRateHz`, `MaxPollingRateHz`), set on the Settings page or by the active profile, and read before every pass, so a change takes effect at once.

The passes stand on one schedule (`PollSchedule`), and the thread sleeps between them on a waitable timer. It does not spin. `PollingLoop` makes the timer with `CreateWaitableTimerExW` and `CREATE_WAITABLE_TIMER_HIGH_RESOLUTION`, an ordinary one if that fails, and `SleepOnTimer` falls back to `Thread.Sleep` when no timer arms. Windows wakes the thread on its clock's tick, so a pass starts up to one tick late and the processor rests for the whole wait.

- `timeBeginPeriod(1)` holds a one-millisecond clock for the loop's life.
- Above 1000 passes a second (`FineClockAboveHz`) the loop also asks Windows for its finest clock (`NtSetTimerResolution`, half a millisecond on the PCs measured in the code's comments), and gives it back below that rate and while idle.
- When the rate is above the wakes' own rate, or a wake landed late, the passes owed run back to back. The schedule bounds that, so a processor that cannot hold the rate still sleeps between its bursts (#331).
- `PollingLoop` is compiled optimized before its first pass (`AggressiveOptimization`), so the runtime's mid-loop recompile no longer holds the thread between two passes.
- The process opts out of Windows' power throttling (`InputManager.PollQos.cs`, `SetProcessInformation` with `ProcessPowerThrottling`), so Windows neither slows its threads nor ignores its timer resolution requests while the window is hidden or minimized. A Windows that refuses both is asked for execution speed alone.

**Auto-idle** (about 20 passes a second, `Thread.Sleep(50)`) activates when no created and enabled slot has an online mapped device, unless a paired Remote Link peer is connected or a virtual controller is still waiting out its inactivity timeout. With **Continue Polling When Window Loses Focus** off and PadForge in the background, the loop sends neutral states once and then runs about 10 passes a second (`ApplyFocusSuspension`, `RestSuspended(100, ...)`). What macros hold rests meanwhile (`RestMacroHolds`): trigger effects, key colors and light bar colors are let go and the pointer is free, and the first macro pass after it gives them back. In that rest a program that follows devices, or a problem recording, has every online device read at the polling rate, and a program's single read is answered with one read of every device. Both branches restart the schedule, so no burst follows them.

### 2. UI Thread (WPF Dispatcher, ~30 Hz)

`InputService` runs a `DispatcherTimer` at ~33ms interval (`UiTimerIntervalMs`). While the window cannot render and no duty needs a pass at that rate, the timer parks at 1000 ms (`InputService.UiPark.cs`, `ParkedIntervalMs`), and a duty that has work asks for one pass through `UiWake`. Each pass:

- Reads `CombinedOutputStates[]` / `CombinedKbmRawStates[]` for Home's cards and the controller page's picture
- Reads `UserDevice.InputState` for Devices page live visualization (only when visible)
- Pushes macro snapshots from PadViewModels to `MacroSnapshots[]`
- Updates `SlotControllerTypes[]`, `SlotCustomLayouts[]`, `SlotRawHidSurface[]`, `_midiConfigs[]`
- Syncs device list from `UserDevices` → `DevicesViewModel` (via `DeviceService`)
- Updates the engine figures Home shows (polling rate, online devices)
- Runs macro trigger recording

All WPF binding occurs on this thread. Engine results use atomic reference swap (`Volatile.Read`/write) or value copy semantics.

### 3. WASAPI Audio Thread (AudioBassDetector)

`AudioBassDetector` captures the loopback of the default output with an `EndpointCapture`, whose own thread delivers audio buffers via `DataAvailable`. The callback runs an 8th-order cascaded IIR low-pass filter (configurable cutoff, 20 to 2000 Hz, default 80 Hz) and updates a volatile `_bassEnergy` float (0.0–1.0). The engine reads this in Step 2 via `AudioBassDetector.MotorValue` (the 0..65535 projection of `BassEnergy`) and merges it with game rumble via `max()`. The UI meter reads `BassEnergy`.

Implements `IMMNotificationClient` to restart capture on default audio device change. A capture that Windows ends, or that does not open because there is no output yet, is opened again after a pause, half a second at first and up to half a minute while the tries fail (`RestartLater`).

### 4. Raw Input Thread (Hidden HWND_MESSAGE Window)

```csharp
public static class RawInputListener
```

A background thread creates a message-only window (`HWND_MESSAGE`) and runs a `GetMessageW` pump. Registered for:

- `HID_USAGE_GENERIC_KEYBOARD` with `RIDEV_INPUTSINK` (background capture)
- `HID_USAGE_GENERIC_MOUSE` with `RIDEV_INPUTSINK`
- Consumer Control (usage page 0x0C, usage 0x01) with `RIDEV_INPUTSINK` (#168)

Per-device state tracked via `RAWINPUT.header.hDevice` in concurrent dictionaries. The engine reads state in Step 2 via `GetKeyboardState()` / `ConsumeMouseDelta()`.

**Mouse listening pauses.** While nothing reads a mouse, `InputManager.ReadGate.cs` calls `RawInputListener.SetMouseListening(false)`, and the pump takes the mouse usage alone away from Windows (`RIDEV_REMOVE`), so a moving mouse no longer wakes it. The HID usages stay registered. So does the keyboard usage, except while a window gives this PC's keyboard to the PC it shows and while a handheld's button is learned. Windows passes PadForge's keyboard hook over while a window of PadForge's own is in front and Raw Input reads the keyboards, so for that time the keyboards are the hook's alone. The mice are still listed from `GetRawInputDeviceList`, so the device lists see them come and go. Every reader outside the mappings (the window, a program or plugin session, a recording, the On-Screen Keyboard, a global macro) counts as a read. On a resume every mouse's buttons are let go, then the buttons held at that moment are read once (`SeedHeldButtons`) and set on the merged mouse, and on the mouse itself when Raw Input lists one mouse. With two or more mice no one mouse is given them, so a button held through a resume reads up on its mouse until it is pressed again. The buttons PadForge's own output holds are left out of the seed.

**Async enumeration**: Keyboard, mouse, and Consumer Control discovery runs on a `Task.Run` background thread when a Step 1 pass finds a look due (`RawInputLookDue`): after a device change, or on a timer, when a timed look reads the handles first and lists the devices in full only if they moved. The first pass runs synchronously on the poll thread so devices are ready for Step 2. Slow HID enumeration never stalls the poll loop. Results merge into the device list on the next pass after the task completes.

**Mouse path notes:** `lLastX`/`lLastY` are accumulated as relative deltas. For reports whose `usFlags` has `MOUSE_MOVE_ABSOLUTE` (bit 0) set, the `lLastX`/`lLastY` delta is discarded (buttons and wheel in the same report are still consumed): RDP virtual mice, Wacom tablets in absolute mode, and some KVMs deliver 0..65535 absolute coordinates that would inject huge spurious motion into the gamepad-mapping aim and scroll paths. PadForge's mouse-as-source path is delta-only by design. Both wheels are read, `RI_MOUSE_WHEEL` and `RI_MOUSE_HWHEEL` (horizontal scroll).

### 5. Precision Touchpad Reader Thread

```csharp
public sealed class PrecisionTouchpadReader
```

A separate hidden message-only window background thread receives WM_INPUT for the digitizer touchpad top-level collection (`0x0D / 0x05`) with `RIDEV_INPUTSINK`. Each enumerated PTP device shows up as a `UserDevice` with `CapType = Touchpad` and `ud.Device == null`. The reader's per-device state replaces an `ISdlInputDevice` wrapper.

The reader implements four spec-mandatory behaviors on top of the basic HidP_GetUsageValue parse: tip-switch (usage 0x42) for "is this contact touching," multi-report frame assembly across the 2-contacts-per-report fragmentation typical of certified PTP hardware, HID-contact-id-stable slot assignment so engine-side paths don't extend with the wrong physical finger when a low-slot finger lifts, and a 100 ms staleness clear. Field-level reference: [Engine Library](engine-library.md#precisiontouchpadreader).

Per-device state is held in `PtpDeviceState` keyed by `RAWINPUTHEADER.hDevice`. The engine reads it in Step 2 via `_ptpReader.ReadInto(hDevice, state)`.

### 6. DSU Receive Thread

`DsuMotionServer` runs a dedicated background thread named `PadForge.DsuServer` on a blocking `Socket.ReceiveFrom` loop, handling DSU client subscriptions (Cemu, Dolphin). Motion data is broadcast by the engine thread after Step 4b and the motion stage (no separate send thread). DSU protocol is limited to 4 slots. Slots 4–15 skip broadcast.

### 7. Input Hook Thread (InputHookManager, on demand)

```csharp
_hookThread = new Thread(() => HookThreadProc(ready))
{
    Name = "InputHookManager",
    IsBackground = true,
    Priority = ThreadPriority.Highest
};
```

Created when a mapped input has to be held back (**Consume Mapped Inputs (Hooks)**), when a handheld chord needs it, and when a window that shows another PC takes the keyboard and the mouse (`InputService.HooksForCapture`). Installs `WH_KEYBOARD_LL` / `WH_MOUSE_LL` hooks and runs a `GetMessageW` pump. Suppression sets update via volatile reference swap from the UI thread. Stopped when none of them needs it any more, when the engine stops and when hiding is turned off. [Input Pipeline](input-pipeline.md#the-order-in-the-hooks) has the order in which the hooks ask.

### 8. Web Controller Server Thread

```csharp
var acceptThread = new Thread(() => AcceptLoop(ownedListener, token, generation, servedPlain))
{
    Name = "PadForge.WebServer",
    IsBackground = true
};
```

Runs while the web controller or Remote Play is on, and while the page that answers an assistant's questions is needed. It is an `HttpListener` accept loop, one loop for the main address and the optional plain HTTP address, and rules on each plain-address request's access code before dispatching it. A request that a page of another site makes to the main address is refused. WebSocket connections spawn async tasks per client. Each browser client creates a `WebControllerDevice` (implements `ISdlInputDevice`) visible in Step 1 enumeration. Also serves static assets and the `/api/layout` and `/api/info` JSON.

### 9. Mouse Injector Thread (InputManager, ~500 Hz)

```csharp
_mouseInjectorThread = new Thread(() => MouseInjectorLoop(generation, pollThread))
{
    Name = "PadForge.MouseInjector",
    IsBackground = true,
    Priority = ThreadPriority.AboveNormal
};
```

Started in `Start()` right after the polling thread, so it runs whenever the engine runs. The poll thread and the KBM virtual controller accumulate macro mouse-move deltas with `Interlocked.Add` into `_pendingMouseDx` / `_pendingMouseDy` (scroll into `_pendingScroll` / `_pendingScrollH`). Keys, buttons and Text Blocks the poll thread queues go out through the same thread, in order (`FlushPendingInput`). This thread drains the deltas with `Interlocked.Exchange`, issues `SendInput`, then waits 2 ms on `MouseWorkSignal` while input keeps arriving (~500 Hz cap for moves, held near 2 ms by the poll loop's `timeBeginPeriod(1)`). A queued key or button ends that wait at once. With nothing pending it parks on the same signal until something is queued. While Windows refuses to let a key or a button go, at a security prompt or the lock screen, it wakes ten times a second and tries again.

Injected input is processed synchronously: it traverses every process's low-level hook chain. A `SendInput` on the poll thread itself could collapse a 1000 Hz poll rate to ~200 Hz, which is why the syscall is offloaded here. Accumulated delta is batched, never dropped. On shutdown the loop waits for the poll thread to end, then sends everything queued before the stop.

### 10. Remote Link Server (async loops, on demand)

`LinkServer` (issue #138) is not a dedicated `Thread`. `Start(port)` opens a TCP listener and a UDP socket, then launches `AcceptLoopAsync` and `UdpLoopAsync` as fire-and-forget tasks on the thread pool, plus a 3-second `Timer` for keepalive and dead-connection reaping. TCP carries the pairing handshake, UDP carries the input/feedback datagram stream. Each paired peer's shared controller becomes a `RemotePeerDevice` visible in Step 1 enumeration. Off by default. Nothing listens until Remote Link is enabled, and the crypto identity gate runs before any peer input reaches the pipeline.

### 11. Bass Shakers WASAPI Render (RumbleAudioService, on demand)

`RumbleAudioService` (issue #236) renders each slot's inbound game feedback as low-frequency sine tones. Players are keyed by audio endpoint, not by slot: every slot routed to one endpoint shares a single NAudio `WasapiOut` (shared mode, event-sync, 30 ms buffers), one sample clock, and one composite limiter. Each `WasapiOut` runs its own render thread, and a 5-second reconcile `Timer` resolves configured endpoints and prunes dead players. The poll loop's `UpdateRumbleAudioLane` publishes a packed four-voice `LfeOutputState` long per slot each tick (`Volatile.Write`). `RumbleAudioSampleProvider` reads it on the render thread (`Volatile.Read`) and aims each voice at `minimum + (gain - minimum) * rumble^curve`, or at silence without rumble (`TargetFor`, #631). On a composite DualSense persona the lane also merges the loudness of the persona's haptic channels, which HIDMaestro's pacing thread follows in `AudioPassthroughService.FollowPersonaHaptics` (discussion #522). The slot's rumble readers take the same level through `InputManager.WithPersonaHaptics`. Silence is an explicit edge, never an inference from callback inactivity: idle entry, engine stop, and slot delete publish it synchronously. A configured-but-unresolved endpoint fails closed (no fallback device).

### 12. Peripheral Outputs (PeripheralOutputHost, with the engine)

`InputService.Start()` starts `PeripheralOutputHost` (#494) beside the engine, and `Stop()` disposes it. The host owns a `PeripheralLink` thread, which reads vendor software presence, walks the present HID collections for the direct backends (every 30 s unless a walk is asked for sooner), and runs the link pass every 500 ms while anything is lit or owed. Otherwise it waits for a notice: a claim, an assignment, a device change, a backend's new snapshot, or a change to what the presence read looks at (`VendorStateNotice`), which reads the presence at once. Where that notice could not watch every source, the presence read stays due every 5 s. It starts fourteen workers: the `PeripheralHidpp` and `PeripheralGameSense` threads, the Razer Chroma and Logitech LED SDK loops on the thread pool, and one thread for each of the ten direct backends `DirectBackends.Create` lists, `PeripheralLampArray`, `PeripheralSteelSeries`, `PeripheralHidLighting`, `PeripheralOpenRgb`, `PadForge AURA SDK`, `PadForge MYSTIC LIGHT SDK`, `PeripheralIcue`, `PeripheralWootingSdk`, `PeripheralRazer` and `PeripheralTouchSense`. A `SensaHaptics` thread runs only while the Razer Sensa row is assigned to a virtual controller or Identify buzzes it, and each Logitech iFeel mouse bound to WinUSB has a `TouchSenseMouse` thread that reads its input reports. Neither the poll thread nor an effects dispatcher calls a vendor's software or writes to a mouse or keyboard. Step 2 stores haptic levels and the dispatchers store lighting claims in `PeripheralOutputs`, each behind a lock-free store or a leaf lock, and every device or vendor call runs on the worker that owns it.

### 13. Game Mod Server Thread (GameModServer, on demand)

`GameModServer` (#529) runs a background thread named `PadForge.GameModServer` while **Accept DSX Game Mods** is on and the engine runs. It blocks in `Socket.ReceiveFrom` on a loopback socket with a 500 ms timeout, answers each packet, and applies its instructions to `GameModEffects`. Between packets, at most every 500 ms, it checks the senders: one whose process exited, or one with no process found that has been quiet for 15 seconds, loses everything it set. A change to a hold queues one effects pass on the thread pool for the slot it reaches, so the receive thread never waits on a HID write.

### 14. Game Telemetry Receive Thread (GameTelemetryDevice, on demand)

The Game Telemetry row (#531) runs a background thread named `PadForge.GameTelemetryUdp` while **Listen for Game Telemetry** is on, the engine runs, and the Game list holds anything but Assetto Corsa, which only shared memory carries. It blocks in `Socket.ReceiveFrom`, copies each packet to the forward port, and decodes it under the row's state lock. The poll thread reads the frame in Step 2 and polls Assetto Corsa's shared memory there itself. Closing the socket ends the thread, and retiring the row waits up to 50 ms for it.

### 15. Screen Color Capture Thread (ScreenCaptureWorker, on demand)

Each display a Screen Color lighting mode reads (#559) gets a background thread named `PadForge Screen Color` (`ThreadPriority.BelowNormal`, MTA) that grabs the desktop image and hands the lighting threads one whole downscaled picture by reference. Reading through `ScreenColorSource` keeps the capture running, and a display nothing has read for a while stops (`IsIdle`). See [Screen Color Internals](screen-color-internals.md).

### 16. Twitch Chat Connection (TwitchChatClient, on demand)

`TwitchChatClient` (#555) is not a dedicated `Thread`. While the Twitch Chat row is on, `RunAsync` loops as a task on the thread pool, reconnecting after a failed session. See [Twitch Chat Internals](twitch-chat-internals.md).

### 17. Text Focus Watcher (OskTextFocusWatcher, on demand)

`OskTextFocusWatcher` (#566) subscribes to UI Automation's focus event on a background thread named `PadForge text focus`, and only while a keyboard menu has **Open for Text Boxes** on, because a focus watcher costs every program that answers UI Automation a query per focus change.

### 18. Remote Play (on demand)

Remote Play has threads only while a device watches: one for each display it captures, one or two for each encoder, one for the PC's sound, one for each connection that sends, one for each address of the PC in use, and one for each handshake. Each ends with its last user. The one that repeats held touches (`PadForge.TouchOutput`) begins with the first touch and sleeps while no finger is down. A window that shows another PC has a thread for the picture, one for its display's refresh, one for the sound and, from the first click into the picture on, one for the keyboard and the mouse. [Remote Play Internals](remote-play-internals.md#threads-and-locks) has their names and priorities.

### Thread Safety Summary

| Shared State | Writer | Reader | Sync |
|---|---|---|---|
| `UserDevices.Items` | Engine (Step 1) | UI, Engine | `SyncRoot` lock |
| `UserSettings.Items` | UI thread | Engine (Steps 2–5) | `SyncRoot` lock |
| `UserDevice.InputState` | Engine (Step 2) | UI timer | Atomic ref swap |
| `CombinedOutputStates[]` | Engine (Steps 4, 4b) | Engine (Steps 5, 6), UI timer | Single-thread write, value copy (struct) on the UI read |
| `VibrationStates[]` | HIDMaestro callbacks, UI test rumble, Step 5 publication, reorder and teardown | Engine (Step 2) | None. The motor speeds are plain 16-bit values, each written and read whole |
| `MacroSnapshots[]` | UI timer | Engine (Step 4b) | Atomic ref swap |
| `SlotControllerTypes[]` | UI timer | Engine (Step 5) | Volatile read |
| `MotionSnapshots[]` / `DsuMotionSnapshots[]` | Engine (loop) | Step 5 / DSU broadcast | Same thread |
| `RawInputListener` state | Raw Input thread | Engine (Step 2) | ConcurrentDictionary |
| `InputHookManager` sets | UI thread | Hook callbacks | Volatile ref swap |
| `WebControllerDevice.InputState` | WebSocket task | Engine (Step 2) | Atomic ref swap |
| `AudioBassDetector._bassEnergy` | WASAPI callback | Engine (Step 2) | Volatile float |
| `_pendingMouseDx` / `_pendingMouseDy` | Engine (Step 4b), KBM VC | Mouse Injector thread | `Interlocked.Add` / `Exchange` |
| `RemotePeerDevice` state | Remote Link UDP loop | Engine (Step 2) | `_stateLock` (double-buffered) |
| `RumbleAudioService` voice packs | Engine (poll lane) | WASAPI render thread | Volatile long (four packed voices) |
| `PeripheralOutputs` link table (#494) | `PeripheralLink` thread | Engine (Step 2), effects dispatchers, peripheral workers, UI | Immutable table swapped whole (`Volatile.Write`) |
| `PeripheralOutputs` haptic levels | Engine (Step 2), Remote Link relay, Identify | HID++, GameSense, TouchSense and Sensa workers | Leaf lock per row on write, volatile bits on read |
| `PeripheralOutputs` lighting claims | Effects dispatchers | Every lighting worker (Chroma, LED SDK, GameSense, HID++ and the lighting direct backends), the controller page's route line | `ConcurrentDictionary`, leaf lock per claim |
| `PeripheralOutputs` direct units and unit rows (#494) | `PeripheralLink` thread | Engine (Step 1 phase 1m), peripheral workers, UI | Immutable snapshots swapped whole (`Volatile.Write`) |
| A direct backend's snapshot and crash record | Its worker thread | `PeripheralLink` thread, the crash path | Immutable, swapped whole |
| `GameModEffects` holds (#529) | Game mod server thread, UI (Clear Mod Effects), server stop | Effects dispatchers, Engine (Step 5 thresholds), UI timer | Copy-on-write array published whole under a leaf lock, read with `Volatile.Read` |
| Game Telemetry row frame (#531) | Game telemetry receive thread, Engine (Step 2, shared memory) | Engine (Step 2), UI timer (status) | The row's `_stateLock` |
| `GameTelemetryRuntime` engine values (#531) | Engine (Step 2) | `TelemetryHub` poll thread | Leaf lock (`_engineLock`) |
| `MacroTriggerEffectState` per slot (#531) | Engine (Step 4b) | Effects dispatchers, Engine (Step 2, Xbox trigger translation) | Leaf lock per slot, volatile flags for the empty check |

---

## Data Flow

Physical controller to game:

<div class="pf-flow" markdown>

1. **Physical controller** (USB or Bluetooth)
2. **`SDL3.dll`** (HID, XInput or HIDAPI backend)
3. **Step 1: `UpdateDevices()`**
    - `SDL_GetJoysticks()` → open new devices → `SdlDeviceWrapper`
    - HIDMaestro virtuals are already filtered upstream by the SDL3 fork (HID paths) and the OpenXInput fork (XInput slots), with a self-readback guard behind both
    - Update the `UserDevices` collection (add new, mark disconnected)
4. **Step 2: `UpdateInputStates()`**
    - For each online device: `SdlDeviceWrapper.GetCurrentState()` → `CustomInputState`, stored as `UserDevice.InputState` (atomic swap)
    - Apply force feedback: `VibrationStates[]` + `AudioBass` → physical rumble
5. **Step 3: `UpdateOutputStates()`**, for each `UserSetting` (device → slot binding)
    - Evaluate the slot's MappingSet rows (PadSetting descriptors when the set is empty)
    - Apply per-mapping deadzones (activation threshold per mapping row)
    - Apply global deadzones, sensitivity curves, inversion, range clamping
    - `CustomInputState` → per-device `OutputState` (`Gamepad` struct)
6. **Step 4: `CombineOutputStates()`**, for each slot (0–15)
    - Merge all device OutputStates mapped to this slot
    - Axes: max absolute value wins
    - Buttons: OR (any device pressing = pressed)
    - Also produces `RawHidState`, `MidiRawState`, `KbmRawState`, `VrRawState`
7. **Step 4b: `EvaluateMacros()`**, for each slot with macros
    - Check triggers against `CombinedOutputStates`
    - Execute actions: button overrides, axis overrides, volume OSD, toggle
    - Modify `CombinedOutputStates` in-place
8. **Step 5: `UpdateVirtualDevices()`**, for each created slot
    - Create or destroy the `IVirtualController` if the type changed or the slot was toggled (HM lifecycle dispatched to the thread pool, see [HIDMaestro Deep Dive](hidmaestro-deep-dive.md))
    - Submit `CombinedOutputStates[i]` → virtual controller
    - Xbox / PlayStation / Nintendo / Extended: `HMaestroVirtualController`
        - → `HMController.SubmitState` (gamepad path)
        - → `SubmitRawHidState` → `HMController.SubmitState` (raw-HID surface: Extended custom layouts + Nintendo)
        - → `HMController.SubmitRawReport` (Sony Report 0x01 passthrough on DS4 / DualSense)
    - VR: `HMaestroVRController` → `HMVRController` (both SteamVR hands from one slot)
    - KBM: `SendInput()` → Win32 keyboard and mouse events
    - MIDI: Windows MIDI Services → virtual MIDI port, or WinMM → the port the slot picked
9. **Step 6: `PublishSteeringAngles()`**
    - Pack `CombinedOutputStates[i]` → `_steeringAngleFrames[i]` (Xbox / PlayStation slots)
    - Read by the next pass's Step 2 for Steering Angle Rumble. The UI timer reads `CombinedOutputStates[]` itself at 30 Hz
10. **The game** reads the virtual controller via XInput, DirectInput, SDL or raw HID

</div>

### Reverse data flow (game rumble → physical controller)

<div class="pf-flow" markdown>

1. **The game** sends rumble via XInput or DirectInput FFB
2. **HIDMaestro feedback packet** (UMDF2 driver → `HMController.OutputReceived`)
    - `HMaestroFfbDecoder` parses the packet → Vibration / FFB state
    - Writes to the controller's own motors, the slot's entry of `VibrationStates[]`
3. **Step 2: `ApplyForceFeedback()`** (engine thread)
    - Reads `VibrationStates[slot]` for each device in that slot
    - Merges a DualSense persona's haptics played as audio (max, #522), unless the device plays them itself
    - Merges with audio-bass rumble (max), macro rumble (max), and Constant Force
    - Routes by source-pad VID/PID to the per-family writer:
        - Sony (DS4/DualSense) → `UserEffectsDispatcher` (sole writer, SDL skipped)
        - Xbox One+ (One/Elite/Series) → `XboxImpulseHidWriter` raw HID (sole writer, SDL skipped)
        - Haptic mice and keyboards, the Razer Sensa row → `PeripheralOutputs` level, played by the HID++, GameSense, TouchSense or Interhaptics worker (sole writer, SDL skipped, #494)
        - Everything else → `SDL_RumbleJoystick` or SDL haptic effects

</div>

Since 4.1.0 the same inbound feedback also feeds the optional Rumble to Audio path (#236): once per tick the poll loop's `UpdateRumbleAudioLane` publishes each slot's packed voice state to `RumbleAudioService`, which renders it as low-frequency tones on the configured audio endpoint (the Bass Shakers group under Rumble & Haptics).

Lighting takes a parallel path (#494). A DualShock 4 or DualSense virtual controller records the lightbar color a game writes (`GameLightbarCapture`). The slot's `UserEffectsDispatcher` turns each lit mouse's, keyboard's, unit row's or vendor row's Lighting mode into a color under that game color, and stores it in `PeripheralOutputs` as the slot's claim on the device, with the device's Lighting Hold. The workers paint the claim that rules each device or shared path: a device's own claim beats a vendor row, then the smaller displayed player number wins. Which worker paints a device follows the link table. While the vendor's program runs that is the Razer Chroma, Logitech LED SDK or SteelSeries GameSense worker, or the OpenRGB, ASUS Aura, MSI Mystic Light, Corsair iCUE or Wooting SDK backend (#557). Otherwise it is the HID++ worker or the direct backend that reaches the device on its own: LampArray, SteelSeries, Razer, or the HID lighting worker of the OpenRGB controller families. See [Input Pipeline](input-pipeline.md#peripheral-outputs-494).

---

## NuGet Dependencies

| Package | Version | Project | Purpose |
|---|---|---|---|
| **CommunityToolkit.Mvvm** | 8.4.2 | App | MVVM: `ObservableObject`, `SetProperty`, `RelayCommand` |
| **Concentus** | 2.2.2 | App, Engine | Pure-C# Opus encoder and decoder for the DualSense Bluetooth speaker and microphone, and for Remote Play's sound |
| **HelixToolkit.Core.Wpf** | 2.27.3 | App | 3D viewport for controller model visualization |
| **Microsoft.Windows.CsWinRT** | 2.3.1 | App | Generates the projection of the in-box `Windows.Devices.Midi2` from `Resources/WinMD` |
| **ModelContextProtocol.Core** | 2.4.0 | App | The Model Context Protocol's C# SDK, core package only (Apache-2.0): the server assistants reach over the Automation pipe, and the copy of `PadForge.exe` an assistant starts (#600). It brings the Microsoft.Extensions.AI, Logging and DependencyInjection abstractions. No hosting package and no ASP.NET Core |
| **Microsoft.Windows.Devices.Midi2** | 1.0.16-rc.3.7 | App | Projection of the Windows MIDI Services App SDK runtime: Microsoft's install, or the build the Settings card installs |
| **NAudio.Wasapi** | 2.2.1 | App | WASAPI loopback capture for bass-driven rumble, plus the WASAPI capture and render behind Bass Shakers, macro sounds, controller audio, haptic tones, voice macros, and Remote Play's sound |
| **Nefarius.Utilities.DeviceManagement** | 6.1.0 | App | Driver-store install, class filters, and USB CyclePort for the BthPS3 DualShock 3 stack (#116) and for releasing a hidden USB controller |
| **System.Management** | 10.0.13 | App | ACPI-WMI event subscriptions for handheld hidden buttons and their learner (#343) |
| **System.Speech** | 10.0.13 | App | SAPI recognizer session for voice macros (#317) |
| **Vosk** | 0.3.38 | App | Offline voice-macro recognizer (Apache-2.0). Phrase-list grammar with an `[unk]` bucket |
| **WPF-UI** | 4.3.0 | App | Fluent Design theme (Windows 11-style UI) |
| **BouncyCastle.Cryptography** | 2.7.0 | Engine | Remote Link crypto: X25519, Ed25519, ChaCha20-Poly1305, HKDF-SHA256 (#138). The DTLS handshake of Remote Play |
| **System.Security.Cryptography.ProtectedData** | 10.0.13 | Engine | DPAPI wrap of the Remote Link private identity key at rest (#138) |
| **SteamKit2** | 3.5.0 | SteamWorkshop | Anonymous Steam CM session for Workshop search (#9). LGPL-2.1: its license.txt grants 2.1 or any later version, and its package metadata says LGPL-2.1-only. protobuf-net and ZstdSharp.Port arrive transitively |

`HIDMaestro.Core.dll` is referenced as a project-local `<Reference>` (`Resources/HIDMaestro/HIDMaestro.Core.dll`), not a NuGet package. The DLL is copied from a tagged HIDMaestro release build to keep PadForge pinned to a known-good HIDMaestro snapshot. The shipped build reports file version `2.4.4.0`. See [HIDMaestro Deep Dive](hidmaestro-deep-dive.md).

Native libraries folded into `PadForge.exe` and extracted at first launch to the single-file extraction directory (`%TEMP%\.net\PadForge\<hash>\`). Each architecture folder below has an `arm64` twin the ARM64 build takes, except `Interhaptics`, `Corsair` and `MysticLight`, which ship x64 only:

| Library | Caller | Notes |
|---|---|---|
| `SDL3.dll` | `SDL3Minimal.cs` | Custom fork: HM filter + Switch 2 Pro + 16-XInput + Share button support. `Resources/SDL3/x64/` |
| `libusb-1.0.dll` | SDL3's HIDAPI backend | WinUSB access for the Switch 2 Pro Controller. `Resources/SDL3/x64/` |
| `msvcp140.dll`, `vcruntime140.dll`, `vcruntime140_1.dll` | `SDL3.dll` | The C++ runtime SDL3.dll imports (its Elite paddle reader is C++), bundled so no redistributable install is needed. `vcruntime140_1.dll` is x64 only. `Resources/VisualCpp/x64/` |
| `xinput1_4.dll` | SDL3's XInput backend, `BluetoothLinkHelper` | OpenXInput fork. Single-file-embedded. `App.OnStartup` calls `SetDllDirectory` on the extraction directory, so the loader resolves the extracted copy ahead of System32. Filters HM virtuals from PadForge's own XInput view. `Resources/OpenXInput/x64/` |
| `iCUESDK.x64_2019.dll` | `IcueSdkNative` (#557) | The redist library of Corsair's iCUE SDK 4.0.84, loaded by name while iCUE runs. x64 only. `Resources/Corsair/x64/` |
| `MysticLight_SDK_x64.dll` | `MysticLightNative` (#557) | The x64 library of MSI's Mystic Light SDK 1.0.0.8, loaded while Mystic Light runs. x64 only. `Resources/MysticLight/x64/` |
| `HAR.dll` | `SensaHapticsService` (#374), the Razer Sensa row's worker (#494) | Interhaptics engine, P/Invoked lazily, so a missing DLL degrades to a diagnostics line. `Resources/Interhaptics/x64/` |
| `Interhaptics.RazerProvider.dll` | `HAR.dll` | The Razer Sensa backend `HAR.dll` loads. `Resources/Interhaptics/x64/` |
| `libvosk.dll` + `libgcc_s_seh-1.dll`, `libstdc++-6.dll`, `libwinpthread-1.dll` | `Vosk.dll`, behind `VoskVoiceEngine` (#317) | x64: added by the Vosk 0.3.38 package's own targets file, not by the csproj, and the three MinGW DLLs are what that `libvosk.dll` links against. ARM64: a `<Content>` item, `Resources/Vosk/arm64/libvosk.dll`, built by `tools/build-libvosk-arm64.sh` with its runtime linked in, so it has no companions |

The Logitech LED engine is not in the bundle. `LogiLedEngineNative` loads the one G HUB or Logitech Gaming Software registers under its `ServerBinary` key (#494). The Razer Chroma and SteelSeries GameSense paths are HTTP calls to servers Razer Synapse and SteelSeries GG run, so they load no library at all.

---

## Build System

PadForge **must** be built with `dotnet publish` (not `dotnet build`). Produces a single-file self-contained executable:

```bash
dotnet publish PadForge.App/PadForge.App.csproj -c Release
```

The publish properties (`PadForge.App.csproj`):

```xml
<RuntimeIdentifiers>win-x64;win-arm64</RuntimeIdentifiers>
<RuntimeIdentifier Condition="'$(RuntimeIdentifier)' == ''">win-x64</RuntimeIdentifier>
<PublishSingleFile>true</PublishSingleFile>
<SelfContained>true</SelfContained>
<IncludeNativeLibrariesForSelfExtract>true</IncludeNativeLibrariesForSelfExtract>
<EnableCompressionInSingleFile>true</EnableCompressionInSingleFile>
```

Output: `PadForge.App/bin/Release/net10.0-windows10.0.26100.0/win-x64/publish/PadForge.exe`, or `win-arm64/publish/` with `-r win-arm64`. See [Building for ARM64](build-and-publish.md#building-for-arm64).

`SDL3.dll`, `libusb-1.0.dll`, `msvcp140.dll`, `vcruntime140.dll`, `vcruntime140_1.dll` (x64 only), `xinput1_4.dll`, `HAR.dll`, `Interhaptics.RazerProvider.dll`, `iCUESDK.x64_2019.dll` and `MysticLight_SDK_x64.dll` are declared as `<Content>` items with `CopyToOutputDirectory=PreserveNewest` and `Link="filename"` (flattened to root), each read from the `$(NativeArch)` folder (`x64` or `arm64`) of its resource directory. A publish without `SDL3.dll`, `libusb-1.0.dll` or `xinput1_4.dll` is refused (the `RequireBundledNatives` target), and so is an x64 publish without the iCUE or Mystic Light library and an ARM64 publish without its `libvosk.dll`. With `PublishSingleFile=true` plus `IncludeNativeLibrariesForSelfExtract=true` they get folded into the single-file EXE and extracted to a `%TEMP%\.net\PadForge\<hash>\` directory at first launch, so `PadForge.exe` ships standalone with no adjacent DLLs required at deploy time. The `<Content>` declaration is what makes the build pick them up at all. Without it the publish output would lack them entirely. On x64, `libvosk.dll` and the three MinGW runtime DLLs ride in the same way, added by the Vosk package's targets file rather than by the csproj. The ARM64 build drops those four and takes its own `libvosk.dll` from a `<Content>` item.

`UseWindowsForms=true` is set in the csproj. Required for `System.Windows.Forms.NotifyIcon` (system tray). WinForms implicit usings are removed to avoid WPF type ambiguities.

Embedded resources (extracted at install/runtime):

| Resource | Content |
|---|---|
| `HidHide_1.5.230_x64.exe` | HidHide installer (x64 build only) |
| `HidHideArm64/HidHide_ARM64.zip`, `HidHideArm64/nefconc.exe` | The ARM64 HidHide driver and the tool that installs it (both builds) |
| `BthPS3/**/*` | BthPS3 + BthPS3PSM drivers and the DS3 WinUSB INF |
| `gamecontrollerdb_padforge.txt` | PadForge SDL gamepad mapping additions |
| `gamecontrollerdb_baseline.txt` | What the bundled `SDL3.dll` carries of the community controller database, against which the Controller Database row keeps only new or changed rows (#600) |
| `Resources/Automation/PadForge.ahk`, `padforge.py`, `PadForge.psm1` | The script libraries Save a Library… writes (#600) |
| `Resources/Plugins/*`, `Services/Automation/PipeOwner.cs` | The plugin kit Save the Plugin Kit… writes (#600) |
| `skills/padforge/**/*.md`, `*.json` | PadForge's own skill for assistants, served over the Skills extension and written by Save the Skill as a ZIP… (`PadForge.Assistant.Skill/...`, #600) |
| `Resources/Themes/*.pftheme` | The starter themes (`PadForge.Themes.*`, #591) |
| `Views/*Dialog.xaml` and seven other views | The dialogs' markup, which the catalog reads (`PadForge.CatalogSources.*`, #600) |
| `PadForge.DsxStandIn.exe` | The DSX.exe stand-in for DSX game mods, built by `PadForge.DsxStandIn` (`EmbedDsxStandIn` target) |
| `Views/PadPage.xaml`, `SettingsPage.xaml`, `ExtrasPage.xaml`, `DevicesPage.xaml`, `ProfilesPage.xaml` | The pages' own markup, which Search builds its index from (`PadForge.SearchSources.*`, #574) |
| `LICENSE`, `Resources/Strings/Languages.tsv` | The third-party notices (`PadForge.ThirdPartyNotices.txt`) and the language list |
| `3DModels/**/*.obj`, `*.png`, `*.jpg` | 3D controller meshes and atlases. The `EmbedPackedArt` target Brotli-packs the meshes and PNG atlases (`.objbr`, `.pngbr`), and the JPEG atlases embed as they are |
| `VoiceModels/*.zip` | The Vosk voice model, packed by `EmbedPackedArt` |
| `WebAssets/**/*` | The pages of the web controller and of Remote Play (served by WebControllerServer) |
| `2DModels/**/*.png` | 2D controller sprites (included as `<Resource>`, not `<EmbeddedResource>`) |
| `Resources/Fonts/Aurebesh.ttf` | The Aurebesh font Galactic Basic is drawn in (a `<Resource>`, #590) |

See [Build and Publish](build-and-publish.md#embedded-resources) for the full list.

HIDMaestro's user-mode UMDF2 driver ships inside `HIDMaestro.Core.dll` (referenced as a project-local `<Reference HintPath>` and bundled into the single-file EXE). `DriverInstaller` does not handle HM. On first engine start, `InputManager.Step5.VirtualDevices.EnsureHMaestroContext` calls `HMContext.InstallDriver()` to register the driver with Windows via `pnputil`. OpenXInput's `xinput1_4.dll` is embedded in the single-file EXE via `<Content>` + `IncludeNativeLibrariesForSelfExtract`. `App.xaml.cs` calls `SetDllDirectory` on the extract directory so the loader resolves PadForge's copy ahead of `C:\Windows\System32\xinput1_4.dll`. `devobj.dll` is deliberately not bundled. A stub `devobj.dll` from OpenXInput's source tree would hijack `setupapi.dll`'s own `DevObj*` imports and crash HID class enumeration. The system `devobj.dll` resolves from System32 unaided.

---

## Localization

The interface text lives in `Resources/Strings/`. `Strings.resx` holds American English, the text every lookup falls back to, and each `Strings.<tag>.resx` beside it holds one translation. `Languages.tsv` is the one list of languages: tag, English name, own name, direction, script, and whether the translation holds every string. `Common/LanguageCatalog.cs` reads it, and the language picker, the tests and the measuring tools all read the catalog. [Settings](../features/settings.md#language) lists the languages.

A partial translation shows English wherever it has no string. `Strings.en-GB.resx` holds only the strings British English writes differently and reads the American text for the rest, so the catalog counts it complete.

### Satellite Resources

MSBuild names the culture of `Strings.<tag>.resx` itself only for a tag it knows. A file tagged `chk` or `tzo` it embeds in the main assembly under a name no culture looks up, and that language would show English. `PadForge.App.csproj` takes the culture and the resource name from the file name for every translation, and `RespectAlreadyAssignedItemCulture` keeps the build from undoing it. `LanguageCatalogTests` fails on a translation the build left out of its satellite.

### Finding a Language

`LanguageCatalog.Find(tag)` returns the row for a tag, else the row an alias names: a saved `en`, from before American and British English each had a row, reads `en-US`, bare `pt` reads `pt-PT`, `zh` reads `zh-Hans`, `nb` and `nn` read `no`, `tl` reads `fil`, and Windows' `ku-Arab` reads `ckb`. `Resolve(culture)` walks the culture's parents to the first row that answers (de-AT reads `de`, zh-TW reads `zh-Hant`) and returns null for a language with no row, which shows English.

English follows CLDR. A region whose parent is `en-001`, directly or through `en-150`, reads British English: the United Kingdom, Ireland, Australia, New Zealand, India, South Africa, most of the Commonwealth and the English of continental Europe. The United States and its territories, Canada and the Philippines read American English. .NET's `CultureInfo.Parent` hands every English region straight to `en`, so the catalog keeps the regions in `BritishEnglishRegions`, and `LanguageCatalogTests` holds the list to the CLDR data in Windows' own ICU, read through `icu.dll`.

`ResourceManager` looks a string up through `CultureInfo.Parent` alone, which never reaches a row the catalog finds through an alias or a CLDR parent. So the first thing `App.OnStartup()` does after its known-folder lookup is swap the Windows display language for the culture of its row (`LanguageCatalog.InterfaceCulture`), ahead of the update helper's windows. Reset to Defaults goes through the same call. Without it, Windows set to nb-NO showed English, and en-AU showed American English while the picker named British English.

### Right to Left

A language whose row says `rtl` lays every window out right to left: Arabic, Persian, Urdu and Central Kurdish. `UiLanguage.Direction` sets the window's `FlowDirection` from the catalog, so Hebrew Windows with no Hebrew translation shows English left to right. WPF mirrors every element that inherits the direction, drawings included, so every `Canvas`, `Path`, `Polygon`, `Polyline`, `Line`, `Image` and 3D viewport in the markup declares left to right itself or sits under an element that does, and the flames and platform logos the main window builds in code pin themselves. `RightToLeftPinsTests` reads the markup and fails on a drawing with no pin. The touchpad overlay, the on-screen menus and the light gun's calibration window call `UiLanguage.KeepLeftToRight` and stay left to right whole: mirrored, a calibration target drawn at the top left would sit at the top right while the calibration still read it as the left. The welcome tour's canvas is the one drawing that mirrors, because it cuts its spotlight out at the window coordinates of the control it points at.

Unicode does not mirror arrows, so a string that shows a flow with an arrow points it from source to receiver in the reading direction of its language.

WPF's bidi pass has no bracket-pair rule. In a right-to-left paragraph, the closing bracket of "Igor Budzhak (MIT)" followed by Arabic takes the paragraph's direction and is drawn mirrored on the far side of the name. `Common/BidiText.cs` puts each Latin stretch that holds a bracket pair into a `Run` of its own with `FlowDirection` set to left to right, an embedding that keeps both brackets inside it, and the translation rules keep the textbook fix, a direction mark, out of every string. Its `Text` property binds in place of `TextBlock.Text`, and its `ToolTip` property in place of `ToolTip`. Every string on the About page, the formula chips' tooltips and the pad page strings whose translations held such a pair go through it. `BidiTextTests` draws a credit both ways and checks the closing bracket's position.

Every other TextBlock in a right-to-left window is handled by `Common/TextDirection.cs`, data and template parts included. `UiLanguage` sets its inherited `Watch` property on each right-to-left window, so WPF calls back for every element that joins the tree. A class handler for `Loaded` would miss most TextBlocks, because WPF raises `Loaded` only on elements with handlers of their own. Text with no right-to-left letter that the window's direction would draw differently, such as a device named "Controller (XBOX 360 For Windows)" or text that starts with a digit, takes the direction of its first letter, left to right, as HTML's `dir="auto"` does. So does a number label such as a slot's "#1", which a right-to-left line draws as "1#", and any text with no right-to-left letter that a block trims, so its ellipsis falls after the last letter shown. Its alignment and padding are mirrored with it, so it stays in place. Text that mixes right-to-left letters with Latin bracketed stretches gets those stretches as left-to-right Runs. New Inlines cost a laid-out TextBlock the binding on its `Text`, so the class first takes the text over: it copies the binding on `Text`, the binding a template or style put there, or the `Content` of the ContentPresenter that shows the string, and builds the Runs from that source on every change. Text a trigger sets and Inlines written with formatting are left alone. Tooltips and context menus are watched as they open. `TextDirectionTests` draws device names, bound text, template text, ContentPresenter strings and a tooltip in a right-to-left window, and an unwatched copy of the device name as the positive control.

### Translation Rules

`tools/l10n/check_translation.py` holds a translation to the rules in `tools/l10n/rules.py`: the numbered placeholders, braces and line breaks of the English, digits 0 to 9, no invisible character or special space (a joiner between two letters of a word excepted), the names in `tools/l10n/names.txt` in Latin letters, decimal numbers written with a period, and the strings that must agree with each other. Number boxes read and write the en-US notation in every language, and a box reads a typed `1,0` as 10. `TranslationRulesTests` holds every file in the tree to the same rules. `tools/l10n/write_resx.py` writes a translation, given as a JSON object of keys and text, into `Strings.<tag>.resx` in the layout of `Strings.resx` and refuses one that breaks a rule.

### Strings.Designer.cs

Despite the `<auto-generated>` header, this file is **hand-written** (not ResXFileCodeGenerator). It implements `INotifyPropertyChanged` so XAML bindings update on language change.

Design:

- **Singleton**: `Strings.Instance` is the binding source for all XAML strings.
- **Weak event pattern**: Instance-method handlers stored as `(WeakReference<object>, MethodInfo)` to avoid preventing GC. Static/lambda handlers use strong references. Dead entries pruned on every raise.
- **`ChangeCulture(CultureInfo)`**: Sets `CurrentUICulture` + `DefaultThreadCurrentUICulture`, raises `PropertyChanged` for all properties (refreshing bindings), then raises `CultureChanged` for ViewModel-side refresh.

### XAML Binding Pattern

```xml
{Binding PropName, Source={x:Static strings:Strings.Instance}}
```

WPF updates all bound text when `ChangeCulture()` fires `PropertyChanged`.

### ViewModel Integration

`ViewModelBase` subscribes to `Strings.CultureChanged` and exposes `virtual OnCultureChanged()`. Derived VMs override it to refresh computed strings. Weak references mean VMs need not unsubscribe.

### Live Language Switching

`Strings.ChangeCulture()` applies immediately. No restart needed:

1. `CurrentUICulture` updated.
2. `PropertyChanged` fires for every resource property, refreshing all XAML bindings.
3. `CultureChanged` fires, letting VMs recompute culture-dependent strings.

### Early Language Restore

`App.OnStartup()` applies the saved language **before** creating UI. Reads `<Language>` from `PadForge.xml` via regex (no full deserialization) and sets `CurrentUICulture` so the first window renders correctly.

### Window Language and Fonts

`Common/UiLanguage.cs` declares the interface language on every window, as `xml:lang` does in markup, and sets the window's layout direction (see [Right to Left](#right-to-left)). `App.OnStartup()` calls `UiLanguage.Start()` right after it swaps in the interface culture, ahead of the update helper, whose windows open before anything else. From then on a class handler for the `Loaded` event of `Window` sets `Window.Language` and `FlowDirection` as each window loads, and a `Strings.CultureChanged` handler sets them again on every open window when the language changes. Menus, tooltips and drop-downs take the language and direction of the window they open from.

Chinese, Japanese and Korean share their characters, and WPF picks the font for one from the language its text is declared in: Microsoft YaHei UI under `zh-Hans`, Microsoft JhengHei UI under `zh-Hant`, Yu Gothic UI under `ja`, Malgun Gothic under `ko`. Text with no declared language is `en-US`, which takes the last row of WPF's fallback font table, where the Japanese font comes first. Until this was added, a Simplified Chinese interface was drawn in Yu Gothic UI (#504).

Only those three languages are declared. A window's language is also the culture its bindings format and parse numbers in, and the pad page has hundreds of number boxes that read and write the en-US notation. Declared German would read a typed `0.5` as 5. The Chinese, Japanese and Korean cultures write numbers as en-US does. `UiLanguageTests` checks that against every number format in the markup and every such culture .NET knows.

A comma typed into a decimal number's box is the decimal point. `Common/DecimalComma.cs`, started by `UiLanguage.Start()`, listens to every TextBox and acts on those whose Text is bound to a double, a float or a decimal, or shows a byte as a percent through `BytePercentConverter`, as the start, the end and the strength of an adaptive trigger do. It types a point in the comma's place, and gives pasted text with one comma and no point the point too. A pasted `1,000` stays a thousand. Boxes for text and whole numbers keep their commas, and so do WPF-UI's `NumberBox` and the counts of Travel to Full Lock, which read the notation Windows is set to.

Each row of the language picker declares its own language through `CultureLanguageConverter`, so each language's name is drawn in its own font whatever language the interface is in. The binding names `ConverterCulture`, because WPF refuses a binding on `Language` that would take its culture from the property being set.

---

## Static and Singleton Classes

| Class | Location | Lifetime | Role |
|---|---|---|---|
| `SettingsManager` | `Common/SettingsManager.cs` + partial in Step1 | Static | Shared state: slot arrays, UserDevices/UserSettings, profiles |
| `RawInputListener` | `Engine/Common/RawInputListener.cs` | Static | Per-device keyboard/mouse input via hidden window |
| `InputManager` | `Common/Input/InputManager.cs` | Singleton | Polling loop, 6-step pipeline, virtual controller lifecycle |
| `InputService` | `Services/InputService.cs` | Singleton | UI–engine bridge, 30Hz timer, macro recording, DSU/web lifecycle |
| `SettingsService` | `Services/SettingsService.cs` | Singleton | XML persistence, auto-save, profile CRUD, ViewModel sync |
| `DeviceService` | `Services/DeviceService.cs` | Singleton | Device list sync, HidHide whitelist management |
| `RemotePlaySessions` | `Services/RemotePlay/RemotePlaySessions.cs` | Singleton (`Shared`) | Who may watch this PC, who does, and the devices that are kept |
| `WatchStore` | `Services/RemotePlay/Watch/WatchStore.cs` | Singleton (`Shared`) | What is remembered of each PC watched from here: the picks, the volume and the window's place |
| `PeripheralOutputs` | `Common/Input/Peripherals/PeripheralOutputs.cs` | Static | Peripheral output hub (#494): link table, haptic levels, lighting claims, Set Chroma Color, backend states |

---

## Slot System

Up to **16 virtual controller slots** (`MaxPads = 16`). Per-type limits:

| Type | Limit | Constant |
|---|---|---|
| Xbox | 16 | `MaxXbox360Slots = MaxPads` (constant name preserved from v2) |
| PlayStation | 16 | `MaxPlayStationSlots = MaxPads` |
| Nintendo | 16 | `MaxNintendoSlots = MaxPads` |
| Extended | 16 | `MaxExtendedSlots = 16` |
| MIDI | 16 | `MaxMidiSlots = MaxPads` |
| Keyboard+Mouse | 16 | `MaxKeyboardMouseSlots = MaxPads` |
| VR | 1 | `MaxVrSlots = 1` |

The sidebar's Add Controller entry and Home's Add Controller tile hide when all 16 slots are in use.

VR is the one type capped below the global count. One slot already drives both SteamVR hands, so a second would fight the first over the same pair of devices. `SettingsManager.CanSlotTakeType()` enforces the cap in one place, because a type switch on an existing slot could otherwise mint a second VR slot past the add-popup's own check.

> **XInput visibility**: The XInput API addresses only slots 0–3. Xbox VCs beyond slot 3 still work but may be invisible to XInput-only games. DirectInput, SDL, and raw HID see all 16. PlayStation, Nintendo, and Extended VCs are unaffected by the XInput slot cap.

Per-slot state arrays in `SettingsManager`:

```csharp
public static bool[] SlotCreated;   // Slot exists in config
public static bool[] SlotEnabled;   // Slot is active (user toggle)
```

Per-slot state arrays in `InputManager`:

```csharp
public Gamepad[] CombinedOutputStates;          // Step 4 output
public RawHidState[] CombinedRawHidStates;      // Step 4 output (raw-HID axes/buttons/POVs: Extended custom + Nintendo)
public MidiRawState[] CombinedMidiRawStates;    // Step 4 output (MIDI)
public KbmRawState[] CombinedKbmRawStates;      // Step 4 output (KeyboardMouse)
public VrRawState[] CombinedVrRawStates;        // Step 4 output (VR: the slot's left+right hand pair)
public Vibration[] VibrationStates;              // HIDMaestro feedback
public MotionSnapshot[] MotionSnapshots;         // DSU motion data
public MacroItem[][] MacroSnapshots;             // Macro definitions
public VirtualControllerType[] SlotControllerTypes;  // Configured type
internal bool[] SlotRawHidSurface;               // Raw-HID pipeline (custom axis/button counts) vs Gamepad preset pipeline
internal MidiSlotConfig[] _midiConfigs;          // Per-slot MIDI configuration
```

Pad indices are data identity. A pad's mappings, profile, devices, and settings live at its pad index and never move. Visual position within an HM-backed group (Xbox / PlayStation / Nintendo / Extended) is the kernel-slot anchor: drag-reorder mutates `SettingsManager.SlotOrders` and reroutes the pad-index pointer in `_virtualControllers[]` so the data at the new pad-at-position-V feeds into V's kernel slot. Same-profile reorders pointer-swap, and the motors, the light and the trigger effects a game set move with the controller. Different-profile positions destroy + recreate. See [Services Layer#slot-reordering](services-layer.md#slot-reordering).

---

## See Also

- [Input Pipeline](input-pipeline.md): 6-step polling loop, mapping engine, macro evaluation
- [Services Layer](services-layer.md): `InputService`, `SettingsService`, `DeviceService`, `RecorderService`, `ForegroundMonitorService`
- [Engine Library](engine-library.md): `Gamepad`, `CustomInputState`, `IVirtualController`, `PadSetting`, `UserDevice`
- [ViewModels](viewmodels.md): `PadViewModel`, `DashboardViewModel`, `DevicesViewModel`, `SettingsViewModel`
- [XAML Views](xaml-views.md): `HomePage`, `PadPage`, `ExtrasPage`, `DevicesPage`, `SettingsPage`
- [Settings and Serialization](settings-and-serialization.md): XML persistence, `SettingsManager`, `SettingsService` data flow
- [Virtual Controllers](../features/virtual-controllers.md): `IVirtualController` implementations (`HMaestroVirtualController` for Xbox / PlayStation / Nintendo / Extended, `HMaestroVRController` for VR, plus MIDI and KB+M)
- [HIDMaestro Deep Dive](hidmaestro-deep-dive.md): HM SDK surface, thread-pool lifecycle, OpenXInput shim, bubble-down cascade
- [SDL3 Integration](sdl3-integration.md): SDL3 P/Invoke, device enumeration, state reading, haptic
- [Build and Publish](build-and-publish.md): Build commands, publish configuration, CI/CD
- [Peripheral Outputs Internals](peripheral-outputs-internals.md): Mice, keyboards and vendor rows as output devices of a virtual controller
- [Remote Play Internals](remote-play-internals.md): the picture, the sound and the input of a device that watches this PC, and the window that shows another PC

---

*Last updated for PadForge 7.1.0.*
