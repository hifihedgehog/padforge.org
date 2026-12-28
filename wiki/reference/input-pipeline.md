# Input Pipeline

*The six-step polling loop that runs 60 to 10000 times a second and turns raw device input into virtual controller output.*

---

The input pipeline runs on a dedicated background thread at the polling rate, set in Hz from 60 to 10000. A settings file with no rate runs at 1000 Hz until the engine's first start times its own pass and picks a level for the PC, 1000 Hz at most (see [Polling rate levels and the pick](#polling-rate-levels-and-the-pick)). It processes physical device input through six steps to produce virtual controller output.

```mermaid
graph TD
    subgraph "Engine Thread (60 to 10000 Hz)"
        SF[StepSensorFilters<br/>the parked UI timer's low-pass]
        SDL[SDL_UpdateJoysticks]
        BPF[SourceCoercion.BeginPollFrame]
        FLY[RetryPendingBlissBoxRows #469<br/>FlydigiReprobeTick #395<br/>RunControllerDatabaseWork #600]
        S1[Step 1: UpdateDevices<br/>SDL enumerate + Raw Input + tablets + PTP<br/>MIDI / NFC / mic / headset phases<br/>handheld buttons + head tracker + G-keys<br/>Twitch chat #555<br/>vendor rows #494<br/>keyboards and mice bound to WinUSB #549<br/>HM self-readback guard]
        S2[Step 2: UpdateInputStates<br/>Read pause for devices nothing reads<br/>SDL read axes/buttons/POV<br/>On-Screen Keyboard mask #566<br/>Program holds and marks #600<br/>Gesture + menu ticks, two-stage pulls<br/>Force feedback + audio bass]
        RL[TickRemoteLink<br/>#138 per-device delta accumulate]
        ENG[Engage settles<br/>gyro / trigger-route / haptic-mirror #185]
        MS[UpdateMotionSnapshots<br/>Gyro/Accel, SDL frame rotated by grip]
        DSU[BroadcastDsuMotion<br/>UDP, default port 26760]
        S3[Step 3: UpdateOutputStates<br/>MappingSet rows, PadSetting fallback<br/>Deadzones + curves<br/>Quiet slots reuse their rows]
        S4[Step 4: CombineOutputStates<br/>Multi-device merge<br/>OR/MAX/magnitude rules<br/>WorkOutOutputCauses #600]
        S4b[Step 4b: EvaluateMacros<br/>Trigger state machine<br/>Button/axis/volume/mouse<br/>FireTouchControllerPulses #599]
        OSK[TickOnScreenKeyboard #566<br/>PublishLayerGatedHookKeys]
        MR[ApplyMotionRows<br/>Motion Pitch / Yaw / Roll #475]
        S5[Step 5: UpdateVirtualDevices<br/>HIDMaestro lifecycle on thread pool<br/>Per-slot create/destroy/reorder<br/>Inactivity timeout + bubble-down cascade]
        S6[Step 6: PublishSteeringAngles<br/>Steering angle frame per slot]
        DS3[UpdateDs3PlayerNumber<br/>#191 bridged-DS3 player LED]
        MOVE[UpdateMovePlayerNumber<br/>#277 PS Move sphere player LED]
        RA[UpdateRumbleAudioLane<br/>#236 rumble-to-audio publish]
        WAIT[PollSchedule.Next<br/>sleep on the high-resolution timer]

        SF --> SDL
        SDL --> BPF
        BPF -->|every 2s or first cycle| S1
        BPF -->|skip if not due| FLY
        S1 --> FLY
        FLY --> S2
        S2 --> RL
        RL --> ENG
        ENG --> MS
        MS --> S3
        S3 --> S4
        S4 --> S4b
        S4b --> OSK
        OSK --> MR
        MR --> DSU
        DSU --> S5
        S5 --> S6
        S6 --> DS3
        DS3 --> MOVE
        MOVE --> RA
        RA --> WAIT
        WAIT -->|next cycle| SF
    end

    subgraph "UI Thread (30Hz)"
        UI_READ[Read CombinedOutputStates]
        UI_WRITE[Write MacroSnapshots<br/>SlotControllerTypes<br/>SlotCustomLayouts + SlotRawHidSurface + SlotExtended*]
    end

    subgraph "HIDMaestro Callback Thread"
        VIB[OutputReceived / OutputDecoded<br/>VR HapticReceived<br/>write VibrationStates]
    end

    S6 -.->|struct copy| UI_READ
    UI_WRITE -.->|atomic ref/value| S4b
    UI_WRITE -.->|atomic scalars, SlotCustomLayouts struct copy| S5
    VIB -.->|motor values| S2

    style S1 fill:#e1f5fe
    style S2 fill:#e1f5fe
    style S3 fill:#f3e5f5
    style S4 fill:#f3e5f5
    style S4b fill:#fff3e0
    style S5 fill:#e8f5e9
    style S6 fill:#e8f5e9
```

The pipeline is a `partial class InputManager` split across forty-seven files:

| File | Step | Purpose |
|---|---|---|
| `InputManager.cs` | Main | Fields, Start/Stop, PollingLoop, trigger-route settle, motion snapshots, DSU broadcast |
| `InputManager.MenuRuntime.cs` | Steps 2–4b | Menu runtime (#9): `MenuContexts` keyed (slot, device, menu), ticked in Step 2. A Hotbar menu reads four inputs (show, previous, next, fire) and keeps its bar up between presses (`MenuHotbar.Step`), a Radial Ring or Touch Grid opens with its **Opens With** input, one input or two held together (#603), by the slot's press of them, kept once per slot (`MenuOpenerShared`), while a hotbar's Show or Hide reads each device's own press, and a Keyboard menu (#566) builds no cells: `NoteKeyboardMenu` hands it to the On-Screen Keyboard. Fired items are read by Step 3 rows and activators, and direct bindings are delivered in Step 4b. Web Menus phone presses (#471) are marked in Step 2 beside the contexts |
| `InputManager.OpenMenu.cs` | Steps 2, 4b | Open Menu (#630): a menu cell or a phone's tile opens another menu of the slot in Step 2, a macro step in Step 4b. [Below](#open-menu) |
| `InputManager.Step1.UpdateDevices.cs` | Step 1 | Device enumeration and lifecycle |
| `InputManager.OnScreenKeyboard.cs` | Steps 2, 4b | The On-Screen Keyboard's runtime (#566): the per-controller mask Step 2 applies (`OnScreenKeyboardFilter`), the keyboard menus' Opens With and layer reads, the window's clicks, and `TickOnScreenKeyboard` after the macro pass. See [On-Screen Keyboard Internals](on-screen-keyboard-internals.md) and [Step 2](#on-screen-keyboard-mask-566) |
| `InputManager.OnScreenKeyboard.Output.cs` | Steps 4b, 5 | Where the keyboard's keys go (a keyboard menu's **Types Through**): Windows Input, a Keyboard + Mouse slot's keyboard, or a HIDMaestro keyboard the menu makes itself, and that keyboard's create and dispose lifecycle. See [Step 5](#on-screen-keyboard-output-566) |
| `InputManager.OnScreenKeyboard.TextFocus.cs` | Step 4b | The text-focus watcher (UI Automation) that opens a keyboard menu with **Open for Text Boxes**. It listens only while a menu asks |
| `InputManager.TwitchChat.cs` | Step 1 | Phase 1i3 (#555): the Twitch Chat row, one while its switch is on. The poll thread opens, reopens on a channel change and retires it, since the chat connection runs on a task of its own. See [Twitch Chat Internals](twitch-chat-internals.md) |
| `InputManager.Touchpads.cs` | Step 1 | Phase 1d2: the touchpads PadForge reads alone. `UpdateTouchpadMouseRows` gives a captured touchpad's mouse row the touchpad's own motion, taps and scroll (`TouchpadMouseDevice`). See [Step 1](#step-1-updatedevices) |
| `InputManager.WinUsbKeyboards.cs` | Step 1 | Phase 1o (#549): the keyboards and mice bound to WinUSB, read over WinUSB by PadForge alone. A worker sweeps and opens them, and the poll thread registers and retires their rows. See [Step 1](#step-1-updatedevices) |
| `InputManager.GameTelemetry.cs` | Step 1 | Phase 1i2 (#531): the Game Telemetry row, one while **Listen for Game Telemetry** is on. The poll thread opens, reopens and retires it itself, since opening binds a UDP port and tries Assetto Corsa's shared memory without blocking. A port another program holds is tried again on each sweep. See [Game Telemetry Internals](game-telemetry-internals.md) |
| `InputManager.KeyboardScreens.cs` | Step 1 | Phase 1j2 (#519): a row per screen the screen host publishes, registered and retired on the poll thread. A row reads a static the screen engines fill and opens with no I/O. See [Keyboard Screens Internals](keyboard-screens-internals.md) |
| `InputManager.Falcon.cs` | Steps 1, 2 | Phase 1j3 (#521): a sweep every 3 s on a worker opens Falcons through Force Dimension's library, and the poll thread registers and retires their rows. Step 2 hands each Falcon the force combined over every slot it feeds, under the first slot's settings, the silence edges drop the game force and keep the feel, and the quiesce closes every Falcon at zero force. See [Novint Falcon Internals](novint-falcon-internals.md) |
| `InputManager.BlissBox.cs` | Step 1 | Phase 1l (#469): one API sidecar per online Bliss-Box row while Read Bliss-Box Adapters is on. A change of the switch brings the pass forward to the next poll cycle, and motor hand-offs that a busy output gate or a refused SDL stop deferred are retried every 100 ms |
| `InputManager.PeripheralRows.cs` | Step 1 | Phase 1m (#494): the Razer Chroma, Logitech LIGHTSYNC, SteelSeries GG and Razer Sensa vendor rows, each open while its vendor's software is installed, and the unit rows of lit devices no mouse or keyboard row reaches. See [Step 1](#step-1-updatedevices) |
| `InputManager.TouchSenseMice.cs` | Step 1 | Phase 1n (#494): the rows of Logitech iFeel mice bound to WinUSB, which PadForge reads itself. See [Step 1](#step-1-updatedevices) |
| `InputManager.Step1.UsbipVhciGuard.cs` | Step 1 | The self-readback guard's test, `SelfVirtualSuppressions.PassOver`, and the record of the IDs it rejected. A composite persona carries neither the `HM-CTL-` serial nor a `HIDMAESTRO` path, so the test reads the device's own PnP node and up to eight above it by the engine's rule (`HidMaestroAncestry.Classify`). The `usbip2_ude` service or the hardware id `ROOT\HIDMAESTRO_UDE` HIDMaestro stamps on the usbip-win2 host controller marks the transport. Below it, a USB device whose instance id ends in HIDMaestro's own serial marks a persona. Any other hardware id that contains HIDMaestro marks a controller on HIDMaestro's own driver |
| `InputManager.Step2.UpdateInputStates.cs` | Step 2 | Input state reading and force feedback |
| `InputManager.Step3.UpdateOutputStates.cs` | Step 3 | Mapping engine (input -> Gamepad) |
| `InputManager.Step3.MappingSetEval.cs` | Step 3 | MappingSet evaluator (multi-source row resolve, combine modes, formula eval, shift-layer dispatch) |
| `InputManager.Step3.SteeringLockFeedback.cs` | Step 3 | Steering at-lock feedback (#94): AT-resistance ramp plus lock-entry lightbar / rumble / trigger-vibration pulses |
| `InputManager.Step4.CombineOutputStates.cs` | Step 4 | Multi-device merge per slot |
| `InputManager.Step4b.EvaluateMacros.cs` | Step 4b | Macro trigger/action state machine |
| `InputManager.Step5.VirtualDevices.cs` | Step 5 | Virtual controller output |
| `InputManager.Step6.PublishSteeringAngles.cs` | Step 6 | Publish each slot's steering angle frame for Steering Angle Rumble |
| `InputManager.GyroTilt.cs` | Steps 2–3 | Gyro Tilt gravity estimate per (device, slot): Step 2 updates it after each device read, and Step 3 reads it through `SourceCoercion.GyroTiltGravityProvider` |
| `InputManager.GyroSimulation.cs` | Steps 2–3 | Pitch and Roll Simulation for a DualShock 3 (#474): Step 2 updates the accelerometer rate estimate per (device, slot) after each device read, and Step 3 reads it through `SourceCoercion.SimulatedGyroProvider` |
| `InputManager.MotionRows.cs` | Steps 3–4b | The Motion Pitch, Yaw and Roll rows (#475): Step 3 evaluates them per device pass, Step 4 combines the pass's values, and `ApplyMotionRows` steps each slot's `MotionRowsModel` after Step 4b and composes it onto the motion snapshot. See [Motion Pitch, Yaw and Roll](#motion-pitch-yaw-and-roll) |
| `InputManager.PressureRows.cs` | Steps 3–4 | The button pressure rows (discussion #476): the gate, the Step 3 read per device pass, and the Step 4 combine Step 5 sends. See [Button pressure](#button-pressure) |
| `InputManager.MenuPublication.cs` | Steps 2–5 | `MenuPublicationSync` gate. Each poll frame holds it from Step 2 through Step 5, and UI menu edits take it too, so an edit never lands mid-frame. It must be taken before the device and settings locks |
| `InputManager.SteeringAngleRumble.cs` | Steps 6, 2 | Steering Angle Rumble: Step 6 publishes each Xbox / PlayStation slot's combined frame, and the next Step 2 force-feedback pass turns the chosen axis into rumble |
| `InputManager.Tablets.cs` | Step 1 | Pen tablets: `Start()` starts the reader and `Stop()` stops it, Step 1 adds and removes tablet devices, and `TabletCaptureChanged` reports capture changes |
| `InputManager.Crosshairs.cs` | Step 4b | The crosshair and magnifier requests of the macros (#585): `ToggleCrosshairMask` (a bit per crosshair, bit 0 for all) and `ToggleMagnifierRequested`, which InputService takes and clears on the UI thread, and the Magnifier (While Held) beat (`NoteMagnifierHeld`, `MagnifierHoldMs` = 100) that `MagnifierHeld` reads |
| `InputManager.PollLoad.cs` | Main | What the passes cost between two heartbeats (`PollLoad`, poll thread only): passes and sleeps a second, the mean and longest pass, how late passes started after their due time, the collections and their pause, the thread's share of a core, and the time and bytes of each part of a pass (`PollStep`: Sdl, Sweep, Read, Engage, Map, Macros, Motion, Virtual, Output). It is written on the `HEARTBEAT` line |
| `InputManager.ReadGate.cs` | Step 2 | The read pause: a keyboard, consumer control, precision touchpad, microphone or mouse that nothing reads is not read, and the Raw Input listener stops taking the mice's input while no mouse is read. See [Reads that pause](#reads-that-pause-while-nothing-reads-the-device) |
| `InputManager.SlotQuiet.cs` | Step 3 | Quiet slots: a slot whose rows are pure keeps what they last wrote while nothing they read moved. See [Quiet slots](#quiet-slots-step-3-reused-while-nothing-moved) |
| `InputManager.QuietCount.cs` | Steps 2–5 | The bench count of quiet passes and the timing of a pass's parts, armed by `PADFORGE_DIAG` (`QuietPassCount`). Unarmed, a pass pays one null check |
| `InputManager.RatePick.cs` | Main | The measurement behind the polling rate's pick: the loop holds 1000 Hz (`RatePickHz`) and times 2000 passes after a 250-pass warm-up. See [Polling rate levels and the pick](#polling-rate-levels-and-the-pick) |
| `InputManager.PollPin.cs` | Main | The `PADFORGE_POLL_PIN` bench switch: the poll thread left free (the default), held to one core, or both by turns |
| `InputManager.PollQos.cs` | Main | The process's power throttling under the `PADFORGE_POLL_QOS` switch: opted out (unset, the shipping behavior), so Windows neither slows its threads (EcoQoS) nor ignores its timer resolution requests while the window is hidden or minimized, left to Windows (`off`), or both by turns (`flip`) |
| `InputManager.Automation.cs` | Step 2 | Automation (#600): devices programs add, and `AutomationPass`, which Step 2 calls at its end with the devices read on the pass. See [Automation](../features/automation.md) |
| `InputManager.OutputCauses.cs` | Steps 2, 4 | What a program fed (#600): Step 2 marks it per device (`NoteProgramMarks`), and after Step 4 each slot works out which of its keys, buttons and pointer a marked control can reach (`WorkOutOutputCauses`) |
| `InputManager.Recording.cs` | Steps 2, 4b | The problem recorder's taps (#600) and the Problem Recording macro actions, whose start, stop and save the UI thread runs. See [Problem Recorder](../features/problem-recorder.md) |
| `InputManager.ControllerDatabase.cs` | Step 1 | Controller database rows (#600): a new row goes to SDL when Step 1 meets a joystick it is for, before the open, and `RunControllerDatabaseWork` runs the work the interface thread posted, once a poll cycle beside the Bliss-Box retries. See [Controller Database](../features/controller-database.md) |
| `InputManager.MouseTravel.cs` | Step 3 | What the Mouse Travel input (#600) asks the app for: the road a game reports and the force a game sends the slot's virtual wheel. See [Mouse Steering](../features/mouse-steering.md) |
| `InputManager.TouchController.cs` | Step 1 | The Touch Controller's device (#599), registered with each start's manager and reloaded in place when its surface changes. See [Touch Controller](../features/touch-controller.md) |
| `InputManager.TouchControllerPress.cs` | Step 4b | The Touch Controller's Press Rumble (#599): a press asks for a 60 percent pulse, 30 ms then a 20 ms fade, which the poll thread fires through the slot's rumble override after the macro pass (`FireTouchControllerPulses`) |

All files are in `PadForge.App/Common/Input/`.

## Contents

- [InputManager.cs. Main Class](#inputmanagercs-main-class)
- [Step 1: UpdateDevices](#step-1-updatedevices)
- [Step 2: UpdateInputStates](#step-2-updateinputstates)
- [Trigger Rumble Routing](#trigger-rumble-routing)
- [Step 3: UpdateOutputStates](#step-3-updateoutputstates)
- [Mouse Cursor as a Mapping Source](#mouse-cursor-as-a-mapping-source)
- [Shift Layer Activators and the Cycle Cursor](#shift-layer-activators-and-the-cycle-cursor)
- [Step 4: CombineOutputStates](#step-4-combineoutputstates)
- [Step 4b: EvaluateMacros](#step-4b-evaluatemacros)
- [Step 5: VirtualDevices](#step-5-virtualdevices)
- [Step 6: PublishSteeringAngles](#step-6-publishsteeringangles)
- [Thread Safety Summary](#thread-safety-summary)
- [Data Flow Summary](#data-flow-summary)
- [Key Types Reference](#key-types-reference)

---

## InputManager.cs. Main Class

**Namespace:** `PadForge.Common.Input`

### Class Declaration

```csharp
public partial class InputManager : IDisposable
```

### Constants and Properties

| Member | Type | Default | Description |
|---|---|---|---|
| `PollingRateHz` | `int` (property) | `1000` (`DefaultPollingRateHz`) | Passes a second, clamped to `MinPollingRateHz` 60 and `MaxPollingRateHz` 10000, read and written with `Volatile`. InputService sets it from Settings, or from the active profile's polling-rate override when one is set (#365). The loop reads it before every pass (`PassRateHz`), so a change takes effect at once. While a measurement for the polling rate's pick runs, the loop holds `RatePickHz` (1000) instead |
| `FineClockAboveHz` | `internal const int` | `1000` | The rate above which the loop holds Windows' finest timer clock (`HoldFineClock`) |
| `EnumerationIntervalMs` | `const int` | `2000` | Device re-enumeration interval (ms). Idle mode enumerates every 5000 ms instead |
| `MaxPads` | `const int` | `16` | Maximum virtual controller slots |
| `HmInactivityTimeoutSeconds` | `int` (property) | `60` | Seconds a virtual controller stays up while its mapped devices are offline. `0` disables the teardown. InputService copies it from the `HmInactivityDestroyTimeoutSeconds` setting |

### State Fields

| Field | Type | Description |
|---|---|---|
| `_pollingThread` | `Thread` | Background thread running PollingLoop (AboveNormal priority, IsBackground=true) |
| `_mouseInjectorThread` | `Thread` | Background thread running `MouseInjectorLoop` (AboveNormal priority, IsBackground=true) |
| `_running` | `volatile bool` | Loop control flag. Set false by `Stop()` to terminate |
| `_runGeneration` | `int` | Run stamp. `Start()` and `Stop()` each increment it, and a polling or mouse-injector loop whose stamp is stale exits. `Start()` increments it under `_runHandoffLock`, which orders a retiring loop's latch release against the next run |
| `SuspendWhenBackground` / `HostIsForeground` | `public volatile bool` | Focus-suspend inputs, written by the UI tick. `SuspendWhenBackground` is true when "Continue Polling When Window Loses Focus" is off. `HostIsForeground` defaults to true |
| `_focusSuspended` | `bool` | True while focus suspend holds the loop |
| `_idle` | `volatile bool` | When true, skips Steps 3–6 and sleeps at ~20 Hz. Step 2 still runs for Devices page preview. |
| `_sdlInitialized` | `bool` | Whether `SDL_Init` succeeded |
| `_disposed` | `bool` | Disposal guard |
| `_enumerationTimer` | `Stopwatch` | Time since last device enumeration |
| `_rateMeter` | `PollRateMeter` | Measures the pass rate over the schedule's own time: each pass is counted at the time it was due (`PollSchedule.Due`), a window at a time of one second |
| `_pollLoad` | `PollLoad` | What the passes cost between two heartbeats (`InputManager.PollLoad.cs`) |
| `_deviceSnapshotBuffer` | `UserDevice[]` | Pre-allocated buffer for Step 2 device snapshot (avoids LINQ/closure allocations). Grows dynamically. |
| `_settingSnapshotBuffer` | `UserSetting[]` | Pre-allocated buffer for Step 3 settings snapshot |
| `_padIndexBuffer` | `UserSetting[]` (starts at 64) | Pre-allocated buffer for `FindByPadIndex` lookups (Steps 2–5). Starts at 64, deliberately not `MaxPads`: it holds one slot's mappings, and `FindByPadIndex` silently truncates at the buffer length, so a slot-count constant here capped a slot at 16 device mappings. Step 2 and the motion snapshot grow it to the settings count. Poll thread only. The async create-failure validation passes its own buffer. |
| `_instanceGuidBuffer` | `UserSetting[MaxPads]` | Pre-allocated buffer for `FindByInstanceGuid` lookups (Step 2 FFB) |

### Public State Arrays

| Property | Type | Written By | Read By | Description |
|---|---|---|---|---|
| `CombinedOutputStates` | `Gamepad[MaxPads]` | Step 4, then Step 4b (engine) | Step 5, Step 6, UI | Combined gamepad state per slot |
| `CombinedRawHidStates` | `RawHidState[MaxPads]` | Step 4 (engine) | Step 5, UI | Combined raw HID state for Extended / Nintendo raw-surface slots |
| `CombinedMidiRawStates` | `MidiRawState[MaxPads]` | Step 4 (engine) | Step 5, UI | Combined MIDI raw state |
| `CombinedKbmRawStates` | `KbmRawState[MaxPads]` | Step 4 (engine) | Step 5, UI | Combined KBM raw state |
| `CombinedKbmCauses` | `KbmCause[MaxPads]` (internal) | After Step 4 (`WorkOutOutputCauses`) and the On-Screen Keyboard | Step 5 | What a program fed of each Keyboard + Mouse slot's keys, buttons and pointer on this pass (#600), which Step 5 submits with the slot's state |
| `CombinedVrRawStates` | `VrRawState[MaxPads]` | Step 4 (engine) | Step 5, UI | Combined VR hand-pair raw state for VR slots (#49) |
| `CombinedTouchpadStates` | `TouchpadState[MaxPads]` | Step 4 (engine) | Step 5, UI | Combined touchpad state for PlayStation slots and for Extended raw-surface slots on a Valve or SInput profile (`SlotCarriesTouchpad`) |
| `SlotRawTouchpadClick` | `bool[MaxPads]` | Step 3 (engine) | InputReactive lightbar | Raw physical touchpad click OR'd across the slot's devices, independent of VC type and click mapping |
| `FinalVibrationStates` | `Vibration[MaxPads]` | Step 2 (engine) | Combined Joy-Con pair tone sink | Per-slot post-processed vibration, each motor the max across the slot's devices with each device's own tuning applied. `HapticToneService.SlotRumbleActiveProvider` reads its body motors for the combined Joy-Con pair (discussion #223) |
| `SelectedDeviceVibrationStates` | `Vibration[MaxPads]` | Step 2 (engine) | UI | Per-slot vibration scaled by the tuning of the device selected in the controller page's Rumble & Haptics section. Drives the Output bars of that section's Motor Activity meter, beside the Raw bars that read `VibrationStates` |
| `VibrationStates` | `Vibration[MaxPads]` | HIDMaestro output threads, UI (test rumble), Step 5 (publication, teardown) | Step 2 (engine) | Per-slot rumble from games. **Cross-thread**: `HMController.OutputReceived` and, on Sony profiles, `OutputDecoded` write it (registered through `IVirtualController.RegisterFeedbackCallback`), and a VR slot's `HMVRController.HapticReceived` does the same. Test Rumble writes it from the UI thread. The element of a slot with a HIDMaestro controller is that controller's own: it comes with the publication and moves with the controller in a reorder. A teardown puts a new element at rest in its place. |
| `MotionSnapshots` | `MotionSnapshot[MaxPads]` | Engine (after Step 2, or after Step 4b on a slot the Motion Pitch, Yaw and Roll rows drive) | Step 5, UI | Per-slot gyro and accel reconciled from the slot's motion mapping rows, grip applied, sent with the virtual controller's report. On a slot the Motion Pitch, Yaw and Roll rows drive, the motion stage composes their model onto it. The DSU broadcast reads the internal `DsuMotionSnapshots` (four slots), which combines every assigned sensor when a slot has no motion rows. |
| `CombinedMotionRows` | `MotionRowValues[MaxPads]` | Step 4 (engine) | Motion stage, UI | The slot's Motion Pitch, Yaw and Roll values for the current pass, -1 to +1, combined across its devices (#475) |
| `CombinedPressureStates` | `ButtonPressureState[MaxPads]` | Step 4 (engine) | Step 5, UI | The slot's button pressure, 0 to 255 per button, the harder press across its devices (discussion #476) |
| `MacroSnapshots` | `MacroItem[][MaxPads]` | UI timer (30 Hz) | Step 4b (engine) | Per-slot macro definitions. **Cross-thread**: atomic reference swap. |
| `TestRumbleTargetGuid` | `Guid[MaxPads]` | UI | Step 2 | When non-empty, restricts test rumble to one device GUID in the slot |
| `CurrentFrequency` | `double` | Engine | UI | Measured pass rate (Hz), the passes over one second of their due times (`PollRateMeter`). Updated about once a second, 0 in idle and focus suspend |
| `IsRunning` | `bool` | `Start()` / `Stop()` | UI | Whether the polling loop is active |
| `DevicesEnumerated` | `bool` | Step 1 (engine) | `InputService.RowsAreCurrent` (UI thread) and `EngineIsListing`, which `HiddenControllerRelease` asks from the thread pool | Whether this run's poll thread has finished a device enumeration, so a row's `IsOnline` says what is connected. Step 1 notes the run at the end of each enumeration, before it raises `DevicesUpdated` (`NoteDevicesEnumerated`). False while stopped and from `Start()` until the first enumeration ends |
| `IsIdle` | `bool` | UI (InputService) | Engine | When true, skips Steps 3–6 and runs at ~20 Hz. InputService sets it when no created, enabled slot has an online mapped device, no Remote Link peer is connected, and no live virtual controller is waiting on its inactivity timeout. |
| `DsuServer` | `DsuMotionServer` | InputService | Engine | DSU motion server. When set, broadcasts motion data after Step 4b and the motion stage. |
| `AudioBassDetector` | `AudioBassDetector` | InputService | Engine | Audio bass detector. When set, bass energy is combined with game rumble via `max()`. |

### Events

```csharp
public event EventHandler DevicesUpdated;
public event EventHandler FrequencyUpdated;
public event EventHandler<InputExceptionEventArgs> ErrorOccurred;
public event EventHandler<string> ErrorResolved;
public event EventHandler<int> HmVcInactivityDestroyed;
public event EventHandler<int> HmVcWentNonActive;
public event Action<TouchpadInputState> RecordingTick;
public event Action<WindowsTabletDevice, int, bool, string> TabletCaptureChanged;
public event Action<TouchpadCapture, int, bool, string> TouchpadCaptureChanged;
```

| Event | Thread | Description |
|---|---|---|
| `DevicesUpdated` | Engine thread, the caller of the external-device register and unregister methods, and the tablet reader thread | Fired when the device list changes: a connect or disconnect, a Remote Link peer coming back, a tablet capture change, or the Flydigi Space Station service starting or stopping. UI must marshal to dispatcher. |
| `FrequencyUpdated` | Engine thread | Fired when `PollRateMeter` closes a window, about once per second, with the updated `CurrentFrequency`. Idle and focus-suspended passes fire it every pass with `CurrentFrequency` at 0. |
| `ErrorOccurred` | Engine thread, Step 5 create workers on the thread pool, and the thread calling `Start()` or `Stop()` | Non-fatal errors, plus the SDL init failures that stop `Start()`. `InputExceptionEventArgs` carries `Message` and `Exception`, which is null when there is no exception (for example an `SDL_Init` failure). |
| `ErrorResolved` | Engine thread, Step 5 create workers on the thread pool, and the caller that clears a MIDI slot's create failure (`ResolveMidiCreateError`) | A failure reported through `ErrorOccurred` has recovered. The argument is the message it was reported under, so a status line that still shows it can be cleared. A `RECOVERED` line goes to the diagnostics log (`RaiseErrorResolved`) |
| `HmVcInactivityDestroyed` | Engine thread | An HM-backed virtual controller reached its inactivity timeout. The argument is the pad index. InputService hops to the UI thread and runs the teardown and bubble-down cascade (see [Step 5](#step-5-virtualdevices)) |
| `HmVcWentNonActive` | Engine thread | An HM-backed slot's virtual controller was torn down for a non-delete reason (the slot turned off, every device unassigned). InputService runs the bubble-down cascade on the UI thread |
| `RecordingTick` | Engine thread | Raw touchpad state of the gesture recorder's target pad, fired each tick while the recorder is open |
| `TabletCaptureChanged` | Tablet reader thread | A pen tablet's capture state changed |
| `TouchpadCaptureChanged` | Precision-touchpad reader's capture callback | A touchpad capture's state changed: the capture, the change's revision, whether a hide just written is to be taken back, and the error. `DevicesUpdated` follows it |

### Constructor

```csharp
public InputManager()
```

Initializes `VibrationStates[]`, `FinalVibrationStates[]`, and `SelectedDeviceVibrationStates[]` with a `new Vibration()` per slot.

### SDL Initialization

```csharp
private bool InitializeSdl()
```

Sets SDL hints, then calls `SDL_Init` with flags:

```csharp
SDL_INIT_JOYSTICK | SDL_INIT_GAMEPAD | SDL_INIT_VIDEO | SDL_INIT_HAPTIC
```

Key hints (not exhaustive):
- `SDL_HINT_JOYSTICK_ALLOW_BACKGROUND_EVENTS = "1"`. Receive input without window focus
- `SDL_HINT_XINPUT_ENABLED = "1"`. Enable Xbox controller enumeration via the XInput backend
- `SDL_HINT_JOYSTICK_HIDAPI_FLYDIGI`. Set by `ApplyFlydigiEnhancedProtocol` before `SDL_Init` ("1" by default), following the Flydigi Enhanced Protocol setting (#395)
- `SDL_HINT_JOYSTICK_BLACKLIST_DEVICES = InputManager.JoystickBlacklistDevices` (`"0x054c/0x03d5,0x054c/0x0c5e,0x054c/0x042f"`). Keeps SDL's own rows for the PS Move ZCM1, ZCM2 and the Navigation controller out of the list, because `PsMoveDirectService` and `Ds3DirectService` surface them (#277)
- `SDL_HINT_JOYSTICK_HIDAPI_SWITCH2 = "1"`. Enable SDL's Switch 2 HIDAPI driver for USB-connected Pro Controller 2, Joy-Con 2 and NSO GameCube controllers, through libusb (no Bluetooth)
- `SDL_HINT_JOYSTICK_HIDAPI_WII = "1"`. Enable the Wii Remote / Nunchuk / Classic / Wii U Pro HIDAPI driver (#116). Relies on the fork's `HidD_SetOutputReport` fix
- `SDL_HINT_JOYSTICK_BLE_SWITCH2 = "1"`. Enable the fork's Bluetooth-LE Switch 2 driver (Pro Controller 2, Joy-Con 2 L/R, NSO GameCube), which speak BLE GATT, not HID-over-Bluetooth
- `SDL_HINT_JOYSTICK_BLE_SWITCH2_MOUSE = "1"`. Post Joy-Con 2 optical-mouse 16-bit counters on joystick axes 6/7 (#154)
- `SDL_HINT_JOYSTICK_HIDAPI_SWITCH_SHAPED_RUMBLE = "1"`. The fork's frequency-shaped classic Switch rumble (#271 item 4). Each motor's intensity also sweeps its frequency band (low motor roughly 41-160 Hz, high 160-320 Hz) with attack and decay transients. Classic LRA packet only, Switch 2 encoding untouched
- `SDL_HINT_JOYSTICK_BLE_SWITCH2_MAGNETOMETER = "1"`. The fork's Switch 2 BLE magnetometer channel: three raw int16 axes after the mouse counters, availability signaled by the raw axis count (9 = magnetometer, 11 = mouse plus magnetometer). PadForge reads them for Anchor Yaw to Compass (#271 item 5), which pulls gyro yaw toward the magnetic heading once a magnetometer calibration is stored
- `SDL_HINT_HIDAPI_IGNORE_DEVICES = InputManager.HidapiIgnoreDevices` (`"0x146b/0x0603"`). Keeps SDL's hidapi layer from probing the Nacon PS4 Compact, which froze the enumerating thread on connect (#235). The leading explanation in the code is a Sony third-party detection FEATURE read that never returns on Windows. Ignored pads ride the XInput / DirectInput lanes instead
- `SDL_HINT_JOYSTICK_HIDAPI_JOYCON_IR_SENSOR` is **not** set at init. The right Joy-Con's NIR camera and its NFC reader share one MCU (camera = mode 5, NFC = mode 4), so an always-on hint silently killed standalone right Joy-Con NFC. `InputService.RefreshSwitchNfcArming` sets it only while a right Joy-Con or combined Joy-Con pair of this machine is online, no NFC tag registration is capturing, and a configured "IR Brightness" input has been read within the last 10 s, on this machine or on a Remote Link peer the Joy-Con is shared with (source demand kind 3, see the [source-demand lane](remote-link-internals.md#the-source-demand-lane-241)) (#151, #248)
- `SDL_HINT_JOYSTICK_HIDAPI_JOYCON_RINGCON` is **not** set at init either. The fork reads a Ring-Con through the same MCU, and every look for a ring holds the MCU for seconds. `InputService.RefreshRingConArming` sets it only while a right Joy-Con or combined pair of this machine is online and a configured "Ring-Con Squeeze" or "Ring-Con Pull" input has been read within the last 10 s, on this machine or on a peer (source demand kind 2). The fork gives the MCU to the camera and NFC first, and it looks for a ring when a Joy-Con opens with the hint on and when the hint turns on, never on a timer (hifihedgehog/SDL#33, the fork's `docs/README-ringcon.md`)
- `SDL_HINT_JOYSTICK_HIDAPI_PS3_SIXAXIS_DRIVER = "1"`. Claim a DS3 running DsHidMini SixaxisCompatible mode for motion, pressure axes, and accel/gyro (#194). Do **not** also set `SDL_HINT_JOYSTICK_HIDAPI_PS3`
- `SDL_HINT_JOYSTICK_BLE = "1"`. The fork's driver for Bluetooth LE controllers that send input over a vendor GATT service (hifihedgehog/SDL#33): the Poke Ball Plus, the Daydream, Gear VR and Oculus Go controllers, the iOS Guitar Hero Live guitar, the Zwift Play and Click, and the Myo. It shares the Bluetooth LE transport the Switch 2 driver already runs, which scans through filtered advertisement watchers (SDL#55), and it connects to every matching controller in range that advertises, paired with this PC or not. `SDL_JOYSTICK_BLE_PAIRING` stays off, so SDL never writes or removes a bond. `SDL_Quit` waits up to 3 s for open links to close
- `SDL_HINT_JOYSTICK_HIDAPI_DREAMCHEEKY = "1"`. The Dream Cheeky roll-up drum kit, `1941:8021`. A weather station and a missile launcher share the ID, which is why the fork leaves the driver off, and either one reads here as a six-pad drum kit that reaches a game only when assigned to a slot
- `SDL_HINT_JOYSTICK_ICADE_RAWINPUT = "0"`. The iCade feed. `RawInputListener`'s window holds the keyboard Raw Input class, and Windows gives a class to one window per process, so SDL never registers for keyboards and `RawInputListener` hands each keyboard record to `SDL_ICadeProcessRawKeyboard`
- `SDL_HINT_JOYSTICK_SERIAL`. The serial controllers added in the pairing dialog, as comma-separated `port=protocol` entries (`SerialControllers.HintValue`, at most 16). The port is the COM port's device instance ID, which follows a USB adapter to a new COM number, or `COMn` when the ID cannot ride the hint. `InputManager.ApplySerialControllers` writes it under the joystick lock whenever the list changes, and the fork opens and closes ports to match. `InitializeSdl` replays the last value at every start, because `SDL_Quit` drops every hint
- `SDL_HINT_JOYSTICK_KONAMI_ACIO`. Written with the serial list: "1" only while it names one of Konami's ACIO boards (either BIO2 cabinet, KFCA, PANB, RVOL or MDXF, `SerialControllers.AcioHintValue`), "0" otherwise. The fork opens a BIO2's COM port by its IDs, and with no cabinet named it resets the board's bus, shows no joystick and keeps the port from a game. With the hint off it runs no ACIO protocol and leaves the port closed
- `SDL_HINT_JOYSTICK_ICADE_DEVICES`. The pads in iCade mode marked with **Read as iCade Controller** on the Devices page, as comma-separated `0xVVVV/0xPPPP` pairs (`ICadePads.HintValue`, at most 32, vendor 0 refused, the fork's parser rules). `InputManager.ApplyICadePads` writes it under the joystick lock on each change, and the fork's iCade driver decodes a listed keyboard at once
- `SDL_HINT_JOYSTICK_DJI_REMOTE_TCP_HOSTS`. The DJI RC and RC 2 remotes added by address in the pairing dialog, as comma-separated `a.b.c.d:port` keys (`DjiRemoteHosts.HintValue`, at most 8). `InputManager.ApplyDjiRemoteHosts` writes it under the joystick lock on each add or remove, and the fork's network driver connects and disconnects to match
- `SDL_HINT_JOYSTICK_HIDAPI_USIO_LAYOUT`. The Namco USIO's layout, `taiko` (the fork's default) or `tekken`, chosen from the board's cards on the Devices page. The board reads it when it opens, so `InputManager.ApplyUsioLayout` with `reopen` asks the poll thread to turn `SDL_HINT_JOYSTICK_HIDAPI_USIO` off before one of its SDL updates and on before the next (`AdvanceUsioReopen`, below), the way the fork names for opening a connected board again. `InitializeSdl` sets the layout before `SDL_Init` and ends a reopen left over from the last engine, turning the driver back on if that reopen had turned it off
- `SDL_HINT_VIDEO_ALLOW_SCREENSAVER = "1"`. Do not block screensaver

Post-init:
1. Calls `LoadEmbeddedGamepadMappings()`. Reads the `gamecontrollerdb_padforge.txt` resource embedded in the single-file exe and applies each non-comment line via `SDL_AddGamepadMapping`. The file-path overload (`SDL_AddGamepadMappingsFromFile`) is unusable when the file ships inside the exe rather than as a loose file next to it. The controller database's changed rows go in ahead of PadForge's own rows (`ControllerDatabaseUse.StartupRows`), and the user's own rows go in last, so each stands for its device over every row PadForge gives SDL (#600). The counts go to the diagnostics log as `MAPPINGS embedded applied=N database changed applied=N yours applied=N`
2. Calls `SDL_EnableScreenSaver()`. SDL_INIT_VIDEO disables the screensaver by default
3. Calls `SetThreadExecutionState(ES_CONTINUOUS)`. Clears execution-state flags so the PC can sleep
4. Starts the side-band device services. Each one but the vendor USB binder surfaces its hardware as a virtual joystick to the normal pipeline. Start failures are caught and logged and never fail SDL init. The two `Ds3DirectService` instances, `PsMoveDirectService`, and the provider wiring share one try/catch, so a DS3 start failure also skips the Navigation and Move services. `SpaceMouseService`, `VendorUsbBindingService` and `OpenVrConsumerService` each have their own:
   - `Ds3DirectService` (Bluetooth DS3 behind BthPS3, no DsHidMini)
   - A second `Ds3DirectService` with `navigation: true`. The PlayStation Navigation controller is a half sixaxis on the same BthPS3 stack (#277)
   - `PsMoveDirectService`. The Move motion controller's own protocol lane, ZCM1 (49-byte report) and ZCM2 (44-byte) (#277). It also supplies `SdlDeviceWrapper.ExternalPowerInfoProvider` and `ExternalDevicePathProvider` alongside `Ds3DirectService`, because SDL has no power or path channel for virtual joysticks
   - `SpaceMouseService`. 3Dconnexion 6DoF pucks, HID usage 0x08 Multi-axis Controller, invisible to SDL's raw-input backend (#288)
   - `VendorUsbBindingService`. Binds WinUSB, or xusb22, to the controllers Windows leaves with no driver or with its generic HID driver, as each one appears, with a 3 s sweep of the present USB nodes (hifihedgehog/SDL#33). A node whose bind to Windows' own WinUSB failed this run, or a plan with no route on a PC that refused PadForge's driver package, is left alone with no retry owed (`VendorUsbDriverInstaller.AutoBindLeaves`), since each attempt drops the device. A click on the Devices page still tries. See [Driver Installation Internals](driver-installation-internals.md#controllers-windows-leaves-without-a-driver-vendorusbdriverinstaller)
   - `OpenVrConsumerService`. Headset pose and tracked controllers through a background OpenVR client, a 5 s registry-file poll until SteamVR exists and runs, and it never launches SteamVR itself (#287)

**Error handling:** Catches `DllNotFoundException` (SDL3.dll missing) and generic exceptions. Raises `ErrorOccurred` but does not throw. `Start()` checks the return value and aborts on failure.

```csharp
private void ShutdownSdl()
```

Returns at once if SDL never initialized. Otherwise stops the side-band services (both `Ds3DirectService` instances, `PsMoveDirectService`, `SpaceMouseService`, `VendorUsbBindingService`, `OpenVrConsumerService`), calls `SDL_Quit()`, and clears `_sdlInitialized`. Called only by `Dispose()`.

### Start / Stop

```csharp
public void Start()
```

1. Returns at once if `_running` is set or the manager is disposed
2. Calls `InitializeSdl()`. Returns on failure
3. Replaces the composite-persona audio owner if the last `Stop()` closed it
4. Gives `RawInputListener` its own-device test once (`IsOwnVirtualDevicePath`, a HIDMaestro device path by `HidHideController.IsHidMaestroDevicePath`), then calls `RawInputListener.Start()`. Starts the `PadForge.RawInputListener` thread, whose hidden message-only window receives keyboard, mouse, and consumer-control input with `RIDEV_INPUTSINK`, so input arrives without focus
5. Calls `MidiEndpointJanitor.ScheduleSweep(0)`. A background sweep removes MIDI endpoint devnodes a previous run left behind
6. Creates `_ptpReader` with the same own-device test, subscribes to its capture changes (`AttachTouchpadCaptures`) and starts it. Precision-touchpad reader, always on so the Devices page can preview touchpad input and so a touchpad PadForge reads alone has a reader to capture through
7. Calls `StartTabletReader()`, then `UserEffectsDispatcher.ResumeAudioRoutes()` (the last stop handed the Sony pads' audio routes back, #546), `ResetOnScreenKeyboardRuntime()` (the On-Screen Keyboard starts closed with nothing held at rest) and `StartTextFocusWatcher()` (it listens only while a keyboard menu asks), then `BlissBoxRuntime.Open()` (the last stop closed the Bliss-Box runtime, #469)
8. Clears the steering-angle rumble frames, sets `_running = true`, restarts the enumeration stopwatch, and resets the rate meter (`_rateMeter.Reset()`)
9. Takes a new run stamp (`StampRun`, which increments `_runGeneration` under `_runHandoffLock`), registers the poll run (`SourceCoercion.BeginPollRun`), then creates and starts the polling thread (`PollingLoop(generation, pollRun)`, named `PadForge.InputManager`, AboveNormal, background)
10. Creates and starts the injector thread (`MouseInjectorLoop(generation, pollThread)`, named `PadForge.MouseInjector`, AboveNormal, background). It sends the ordered output queue and batches the mouse-move and scroll deltas into `SendInput` calls (`FlushPendingInput`), off the poll thread. See [SendInput helpers](#sendinput-helpers)

**Thread safety:** Call it from the UI thread. `SDL_Init` runs on the calling thread, and `PumpSdlEvents` must run on that same thread for hot-plug to work. The `_running` guard takes no lock. A call while the engine runs returns at once.

```csharp
public void Stop()
```

1. Lets go any program read waiting on a paused device or a focus-suspension read (`ReleasePausedReads`, `ReleaseSuspendedRead`) and forgets the read pause's plan (`ForgetPlanNames`), then returns at once unless `_running` is set
2. Sets `_running = false` and clears the steering-angle rumble frames
3. Calls `AudioPassthroughService.ClosePersonaOwner`, which retires the composite-persona audio feeds this run owns
4. Calls `SoundMacroService.StopAll()`, which releases the macro-sound WASAPI clients, then `AudioPassthroughService.Shutdown()`
5. Calls `WiiSpeakerService.Shutdown()` and `HapticToneService.Shutdown()`. Both streams die with the engine, not with a profile apply, because their suppression latch clears only in `EnsureStarted` at engine start. Then `FlydigiApexService.Shutdown()` ends each Flydigi Apex pad's session (#586): its triggers are released, its rumble stopped, and an Apex 6 Pro's motors handed back
6. Calls `RumbleAudioService.SilenceAll()`, then `PeripheralOutputs.SilenceHaptics()` (the same edge for haptic mice, keyboards and the Razer Sensa row, #494), then `RumbleAudioService.StopAll()`. Engine stop is an explicit #236 silence edge, and the renderer dies here rather than inside `SoundMacroService.StopAll`, which also runs on every profile apply and would otherwise silence the shakers on every profile switch
7. Increments `_runGeneration`. A polling or mouse-injector loop that outlives its join exits on the stale stamp at its next check. The polling loop's `finally` still runs then, and releases the macro latches only while no newer run has started (`ReleaseLatchesOnExit`): a later stamp is `Start()`'s, whose loop owns the latch sets and releases what this run left before its first frame (`ReleaseInheritedLatches`), and a release here raced it and sent ups for the keys it held. A retired iteration still finishes the steps it was in beside the new run
8. Joins the polling thread with a 3-second timeout. A timeout is logged and teardown continues
9. Signals `MouseWorkSignal` to unpark an idle injector, then joins the injector thread with a 1-second timeout. The injector's last act is to wait for the poll thread to end and send everything queued before the stop, in order, so the poll loop's exit release (`ReleaseLatchesOnExit`) is sent too
10. Stops `RawInputListener` and the On-Screen Keyboard's text-focus watcher (`StopTextFocusWatcher`)
11. Detaches the touchpad capture handler (`DetachTouchpadCaptures`), stops and disposes `_ptpReader`, then calls `StopTabletReader()`
12. Calls `StopAllForceFeedback()`. Best-effort stop on all devices. It zeroes every haptic peripheral level first, then stops each row's level again under that row's output gate, so a level a writer decided before the sweep cannot land after it (#494). `BlissBoxRuntime.Close()` then closes the Bliss-Box ports, each stopping its motors, before the SDL rows close (#469)
13. Calls `AwaitPendingLifecycleTasks(LifecycleWaitBound)`. Waits (bounded, 60 s) for in-flight HM connect/dispose tasks so a late connect can't orphan a controller in the kernel device tree, and keeps the tasks still running when the wait ends
14. Calls `DestroyAllVirtualControllers()`. Disconnects and disposes all VCs, and the keyboard menus' own HIDMaestro keyboards (`DestroyMenuKeyboardsLocked`). `FlushPendingInput(lockWaitMs: 1000)` then sends the key and button ups a Keyboard + Mouse controller's teardown queued after the injector ended, since the keys would otherwise stay down in Windows until the next start. `UserEffectsDispatcher.ReleaseAudioRoutes()` stops every Sony pad that still shakes, and hands every one PadForge left off its headset the headset back (#546)
15. Clears every `_slotInitializing` flag so post-stop reads return false
16. Calls `DisposeHMaestroContextOnShutdown(unfinished)`. Tears down the shared `HMContext`. The context leaves its field at once, so the next start sets up its own, and the dispose waits for any lifecycle task still running inside it
17. Calls `CloseAllDevices()`. Disposes every open device wrapper and clears its runtime state
18. Stops the enumeration stopwatch, resets the rate meter and zeroes `CurrentFrequency`

`IVirtualController.Disconnect()` takes no parameters. For a HIDMaestro slot it disposes the `HMController`, which removes the device. HIDMaestro itself has no disconnect call. The v2 vJoy "preserve nodes" path is gone. HM creates and destroys virtual devices dynamically without leaving stale joy.cpl entries behind.

### Main Polling Loop

```csharp
private void PollingLoop(int generation, int pollRun)
```

Background thread entry point, compiled optimized at its first call (`MethodImplOptions.AggressiveOptimization`), so the runtime never swaps in optimized code mid-loop on the poll thread. Marks its thread as the poll thread (`MarkPollThread`), sets `timeBeginPeriod(1)` for the loop's life (restored via `timeEndPeriod(1)` in `finally`) and creates the timer it sleeps on: `CreateWaitableTimerExW` with `CREATE_WAITABLE_TIMER_HIGH_RESOLUTION`, or an ordinary waitable timer where that kind is refused. The loop never spins. It then applies the `PADFORGE_POLL_PIN` and `PADFORGE_POLL_QOS` switches (`BeginPollPin`, `BeginPollQos`, which opts the process out of Windows' power throttling unless the switch says otherwise). Its first acts inside the loop's `try` are the run stamp Step 1 notes enumerations by, `ReleaseInheritedLatches(generation)` and the USIO owner token, then it builds the schedule (`new PollSchedule(Stopwatch.Frequency, TimerGrid(), PollingRateHz, now)`) and starts the load meter (`_pollLoad.Begin`).

**Per-pass execution order (active branch):**

<div class="pf-flow" markdown>

1. `PassRateHz()`: the set rate, or 1000 while the pick measures. `schedule.SetRate(rate)`, `HoldFineClock(rate > 1000)` and `EveryPassFrameGate.Engaged = rate > 1000` follow it
2. `AdvanceUsioReopen()`: a pending Namco USIO layout change. The driver hint goes off before one update and on before the next, so SDL closes the board and opens it in the new layout
3. `SDL_UpdateJoysticks()`: pump the SDL event queue `[PollStep.Sdl]`
4. `SourceCoercion.BeginPollFrame(pollRun, shortPassSeconds)`: advance the evaluator poll-frame gate once
5. **Step 1: `UpdateDevices()`**: enumerate, open and close devices. It runs on the first cycle, every 2 seconds, or at a Bliss-Box switch change
6. `RetryPendingBlissBoxRows()`: motor hand-offs a busy gate or a refused SDL stop deferred (#469)
    - `FlydigiReprobeTick()`: ask SDL to re-probe an unclaimed Flydigi vendor interface while Flydigi Enhanced Protocol is on (#395)
    - `RunControllerDatabaseWork()`: controller database work the interface thread posted (#600) `[PollStep.Sweep]`
7. **Step 2: `UpdateInputStates()`**: the read pause, read axes, buttons and POV from SDL, apply FFB
8. `TickRemoteLink(timed: true)`: `CheckReadGateLate()`, then `RemoteLinkPollTick` folds this poll's fresh snapshots into the #138 per-device delta accumulators `[PollStep.Read]`
9. `UpdateGyroEngageStates()`: settle per-slot gyro engage bits
    - `UpdateTriggerRouteEngageStates()`: settle per-slot trigger-route engage bits
    - `UpdateHapticMirrorEngageStates()`: settle each (slot, device) haptic-mirror engage cell (#185)
10. `UpdateMotionSnapshots()`: capture gyro and accel for Step 5 and DSU, plus the per-slot battery scan `[PollStep.Engage]`
11. **Step 3: `UpdateOutputStates()`**: map `CustomInputState` to `Gamepad` via the slot's MappingSet rows (PadSetting fields when the set is empty)
12. **Step 4: `CombineOutputStates()`**: merge multiple devices per slot
    - `WorkOutOutputCauses()`: which outputs a program's input reaches (#600) `[PollStep.Map]`
13. `CheckReadGateLate()`: a configuration change since Step 2 reads the paused devices now
14. **Step 4b: `EvaluateMacros()`**: trigger and action state machine, inject into `Gamepad`
    - `FireTouchControllerPulses()`: the Touch Controller's Press Rumble (#599)
15. `TickOnScreenKeyboard(true)`: the On-Screen Keyboard (#566). It runs after the macro pass, which may switch the layer that holds it open, and before Step 5, which sends a slot's keyboard the keys it typed
    - `PublishLayerGatedHookKeys(true)`: hand the low-level hooks the layer-gated inputs they eat this tick `[PollStep.Macros]`
16. `ApplyMotionRows()`: step the Motion Pitch / Yaw / Roll model (#475), compose, publish
    - `BroadcastDsuMotion()`: send to Cemuhook clients via UDP `[PollStep.Motion]`
17. **Step 5: `UpdateVirtualDevices()`**: create and destroy VCs, submit reports `[PollStep.Virtual]`
18. **Step 6: `PublishSteeringAngles()`**: publish each slot's steering angle frame
19. `UpdateDs3PlayerNumber()`: rate-limited player-LED refresh for the bridged Bluetooth DS3 (#191)
    - `UpdateMovePlayerNumber()`: same 500 ms cadence for the bridged PS Move sphere's player color (#277)
    - `UpdateRumbleAudioLane()`: publish per-slot rumble-to-audio packs (#236), after Step 5 so a slot destroyed this tick publishes zeros the same tick `[PollStep.Output]`
20. `RatePickPass(passGap)`: counts the pass into a running pick measurement
    - Stall watchdog, problem recording (`RecordPass`), heartbeat, rate meter (`PollRateMeter.TryPass`), sleep guard
21. `schedule.Next(now)`: 0 means the next pass runs at once. Otherwise sleep on the timer until it is due, then `schedule.Woke(now)`

</div>

Each iteration first steps the interface's sensor low-pass (`StepSensorFilters`, which InputService wires so the gravity filter keeps its cadence while the UI timer is parked, see [The parked UI timer](#the-parked-ui-timer)), then checks the idle gate (`BeginIdlePoll()`) and then focus suspend (`BeginSuspendedPass()`), both described below. Step 2 through Step 5 run inside `EnterMenuPublication()`, the `MenuPublicationSync` gate, so a radial or touch menu never observes a half-written frame. The bracketed names are the `_pollLoad.Mark` calls that close each part of the pass for the load meter (`InputManager.PollLoad.cs`). After the pass a stall watchdog writes a `STALL` line to the diagnostics ring when the SDL pump or enumeration takes 25 ms or more, or the pass 50 ms or more, and a `HEARTBEAT` line every 10 s, which the idle and focus-suspended branches write too (`WritePollHeartbeat`), so an idle engine's log still shows a live loop. The heartbeat line carries the measured rate, the idle flag, and what the passes since the last line cost (`PollLoad.Report`). The idle branch times its SDL pump and its five-second enumeration at the same 25 ms bar (`STALL idle sdl=`, `STALL idle enum=`).

The poll-wide `UpdateSensaLane` is gone (#494). The Razer Sensa row is a device now, and Step 2 gives it the rumble of the virtual controllers it is assigned to, through its own Force Feedback settings, like a haptic mouse (see [Peripheral Outputs](#peripheral-outputs-494)).

**Poll-frame gate:**

`SourceCoercion.BeginPollFrame(int run, double shortPassSeconds)` (`SourceCoercion.cs`) is called once per active pass with the loop's run token, right after `SDL_UpdateJoysticks()` and before Step 1 (`InputManager.cs`). The idle branch does not call it. It increments a shared `_pollFrameSeq` counter that gates every state-carrying evaluator cache in `SourceCoercion`: the dual-threshold gyro smoothing ring, the legacy gyro EMA, the IR pointer EMA, the Joy-Con 2 mouse velocity window, the trackball momentum state, and the touchpad relative-delta trackers. Each cache compares its stored sequence against `_pollFrameSeq` and re-serves the frame's value on repeat reads, so it advances once per poll no matter how many mapping rows read the same source. Without the gate, two gyro rows would halve the smoothing window the Motion & Touch section promises, and a second relative-touchpad row would consume the first one's delta. The counter and the caches it gates are polling-thread only. `InputManager.Start` registers each run before it starts the loop's thread (`SourceCoercion.BeginPollRun`) and hands the loop the token, which `BeginPollFrame` checks under the lock the registration takes. A loop Stop retired after a stalled join advances no frame once its replacement has started, and the registration ends the old loop's claim to be the poll thread. An IR pointer forget makes its poll-thread check and its immediate clear under the same lock. The same boundary applies the IR pointer forgets other threads asked for ([Wii Controllers Internals](wii-controllers-internals.md)).

**The reference pass:** the per-pass rules in `SourceCoercion` were written at `SourceCoercion.ReferencePassHz` = 1000, one pass every `ReferencePassSeconds` (1 ms). Above that rate the loop hands `BeginPollFrame` the length of the pass under way, measured from the start of the one before it (the rate's own length for the first pass after a rest), and the rules that spend a reading once a pass spend it over that shorter time: the legacy gyro smoothing raises its factor to the power of the pass's share of a millisecond, and a finger's movement on a scroll row is held over the reference pass. At or under 1000 Hz the value is 0 and the rules run as written. The Wii pointer's FPS Mouse mode (Step 3, `FpsMouse`) takes no pass length: its deflection is a speed, scaled by the 1 ms reference pass, and the Keyboard + Mouse controller spends it over its own pass (`KeyboardMouseVirtualController.MouseStickPixels`, 1200 px/s at full scale), so the cursor moves at the same speed at every rate.

**Every-pass frames above 1000 Hz:** `EveryPassFrameGate.Engaged` is set when the rate is above `EveryPassFrameGate.EveryPassUpToHz` (1000). Frames that otherwise go out on every pass, those that carry a clock or a counter and VR states, then wait while they say nothing new until `Spacing` (0.75 ms) after the last one, so a still pad keeps near the 1000 frames a second it sends at 1000 passes. A frame that says something new goes out on the pass that made it. At or under 1000 Hz the gate costs nothing.

**The schedule (`PollSchedule.cs`):**

The passes stand on one absolute schedule, a whole number of them a second. `SetRate` splits a second into whole `Stopwatch` ticks and carries the remainder, so 144 passes come exactly a second apart. A rate change keeps the next pass where it was due and spaces the ones after it at the new rate. After each pass the loop asks `Next(now)`: 0 runs the next pass at once, and any other value is the time to sleep until. `SleepOnTimer` arms the waitable timer with a negative relative due time in 100 ns units and blocks on `WaitForSingleObject`. A timer that is missing or does not arm falls back to `Thread.Sleep` for at least 1 ms, so the thread still gives the processor up. Windows ends the sleep on its clock's next tick at or after the due time.

Two bounds keep a slow moment from turning into a busy one:

- **The stall branch.** A schedule further behind than `StallBound` (2 ms, or four passes where that is longer), after a stall or a resume from sleep, drops the passes it missed and makes the next one due now.
- **The burst budget.** Owed passes run back to back for no longer than `BurstBudget`, one tick of the timer grid, after a wake. Once that time has gone, in owed passes or in one long pass, the schedule starts again and the loop sleeps a whole interval. Before this bound the loop ran on with no gap and starved the interface thread (#331).

`TimerGrid()` is Windows' finest timer period from `NtQueryTimerResolution`, or 1 ms where Windows does not say. `WakesPerSecond(grid)` turns it into wakes a second (2000 on a 0.5 ms grid), which the Settings page's polling tooltip states for the PC. A rate above that has several passes due at each wake, and they run back to back within the burst budget: above 2000 passes a second the passes run in groups at each timer wake, and the rate holds.

**The fine clock:** above `FineClockAboveHz` (1000) passes a second the loop asks Windows for its finest clock (`SetFineClock`, through `NtSetTimerResolution`), so the wakes come as often as Windows gives them. The clock is one for the whole PC and a finer one costs every program a little power, so `HoldFineClock` asks for it only when the wanted state differs from what the loop holds, and gives it back at or under 1000 Hz, on every idle and focus-suspended iteration, and in the loop's `finally`. At 1000 passes a second and under, a pass is due no more often than the 1 ms clock from `timeBeginPeriod(1)` ticks.

**The measured rate:** `PollRateMeter.TryPass` counts each pass at the time it was due (`PollSchedule.Due`), not the time it ran, and closes a window once a second of the schedule has passed, so the rate reads exactly 1000 at 1000 Hz rather than 999 or 1001. Passes the stall branch dropped still show as a lower rate. A closed window sets `CurrentFrequency` and fires `FrequencyUpdated`. The meter is reset in idle, in focus suspend, at `Start()` and at `Stop()`.

**Idle mode:**

When `IsIdle` is true, the loop enters low-power mode. `InputService.UpdateIdleState` sets it when no created, enabled slot has an online assigned device, no macro is there to turn a turned-off one with an online device on again, no Remote Link peer is connected, and (with the inactivity timeout above zero) no created, enabled slot still holds a virtual controller:
- Calls `RumbleAudioService.SilenceAll()` every iteration. The #236 feedback lane does not run in idle, so idle entry is an explicit silence edge and every iteration republishes it. Haptic peripherals (#494) take no such edge: Step 2 runs in idle and writes their level as it writes SDL rumble
- On the entry edge, zeroes the combined outputs and submits them once (`NeutralizeCombinedOutputs`, then `UpdateVirtualDevices()`), keeping the DSU motion cache. Every iteration then broadcasts a neutral motion frame to DSU clients (`BeginIdlePoll`)
- Advances a pending USIO reopen (`AdvanceUsioReopen`), then pumps `SDL_UpdateJoysticks()`
- Runs `UpdateDevices()` every 5 seconds (instead of 2), or at once on a Bliss-Box switch change, so new controllers still appear on the Devices page. Then `RetryPendingBlissBoxRows()`, `FlydigiReprobeTick()` and `RunControllerDatabaseWork()`
- Runs `UpdateInputStates()` for Devices page raw input preview. A device nothing reads pauses here as in the active branch (see [Reads that pause](#reads-that-pause-while-nothing-reads-the-device))
- Runs `TickRemoteLink(timed: false)` so shared devices keep streaming their #138 delta accumulation while no slot is active on this end
- Runs `EvaluateGlobalMacros()` so profile shortcuts still work from an empty profile
- Runs `WorkOutOutputCauses()` and `EvaluateConnectionMacros()`: the slot macros that read a device's connection (#600) run in idle, since the engine idles once the last device drops. A macro that was turned off comes along once, for the end of its run
- Runs `TickOnScreenKeyboard(step5Runs: false)`, so an open On-Screen Keyboard keeps working, and closing, with no slot active. No slot's Keyboard + Mouse controller is fed on this path
- Drops any Touch Controller press pulse (`DropTouchControllerPulses`, #599): no slot is active, so no motor would take it
- Calls `ReleaseAllLatchedMacroKeys()`. The slot macro evaluator's latched-key reconcile does not run in idle, so any `ToggleKey` latch is released rather than left stuck down. Latch bits stay set on the actions and re-assert when the pipeline wakes
- Calls `PublishLayerGatedHookKeys(evaluating: false)`: no slot macro or row runs, so the hooks eat no consume set at all (see [the layer-gated hook inputs](#layer-gated-hook-inputs))
- Skips Steps 3–6, apart from one neutral Step 5 submit on the idle entry edge
- Gives the fine clock back (`HoldFineClock(ref fineClock, false)`)
- Sleeps at ~20 Hz (`Thread.Sleep(50)`)
- Reports `CurrentFrequency = 0`, resets the rate meter and fires `FrequencyUpdated`, notes the resting pass for a problem recording (`RecordRestingPass(1)`) and writes the heartbeat
- Sets `firstCycle = true` and restarts the schedule (`schedule.Restart`) on every idle iteration, so the first active pass enumerates at once and no burst follows it

**Focus suspend:**

The engine half of the "Continue Polling When Window Loses Focus" setting. When `SuspendWhenBackground` is set (the user turned the switch off) and the host window is not foreground, the loop suspends instead of polling: on the entry edge it zeros every combined surface (`NeutralizeCombinedOutputs`, which also clears `CombinedMotionRows` and `CombinedPressureStates` and asks each motion model to restart its clock), submits once, and releases latched macro keys, so the game left behind is not stuck holding whatever was pressed when focus moved. It also releases the hooks' layer-gated inputs (`PublishLayerGatedHookKeys(evaluating: false)`). Each suspended iteration republishes the #236 silence edge and calls `PeripheralOutputs.SilenceHaptics(keepRelayed: true)`, which zeroes every haptic peripheral level except one a Remote Link peer drives, as a peer-driven SDL rumble keeps playing (#494), and silences each Novint Falcon with its feel kept (`SilenceFalcons`, #521). It still runs `UpdateVirtualDevices()` and `BroadcastDsuMotion()` at the loop's ~10 Hz, so create/dispose gates and both watchdogs keep advancing on neutral state and DSU clients keep getting neutral packets. Each pass then rests 100 ms in `RestSuspended(100, generation, usioOwner)`. No Step 2 runs in the suspension, so the rest reads every online device for the programs (`ReadForProgramsWhileSuspended`: the USIO step, `SDL_UpdateJoysticks()`, each device's read, the problem recording and the automation watcher): at the polling rate while a program follows devices or a problem recording runs, and otherwise once for each read a program session asks for (`AskSuspendedRead`), so a session that reads nothing costs nothing. When a reader of every device (a program session, the window shown) arrives while devices are paused, `BeginSuspendedPass` reads the paused devices once (`ResumeReadsWhileSuspended`). Each suspended iteration gives the fine clock back, reports `CurrentFrequency = 0`, notes the resting pass (`RecordRestingPass(2)`), writes the heartbeat, and restarts the schedule. Suspension stops the engine driving inputs. It does not stop the lifecycle machinery. Distinct from `_idle`, which engages when nothing is active. Focus suspend engages because things are active and the user wants them off while away.

**Sleep guard:** Every 5 seconds of active polling, calls `SetThreadExecutionState(ES_CONTINUOUS)` to clear execution-state flags SDL may re-assert, so the PC can still sleep.

### Reads that pause while nothing reads the device

`InputManager.ReadGate.cs`. A keyboard, a consumer control, a precision touchpad, a microphone, a mouse or a touchpad read as a mouse (`ReadPauseFamily`) that no slot, row, activator, macro, menu, setting or haptic mirror engage button names, and that Remote Link does not share, is not read: Step 2 skips its read and all of its per-device work. Every other kind is always read.

**When every device is read.** `EveryDeviceRead()` turns the pause off for the pass while any of these holds: a reader has not reported yet (the window, Remote Link and the automation host each report themselves, through `ReportWindowShown`, `ReportRemoteLinkShared` and `ReportProgramReaders`), the window is shown, a program or plugin session is live, a problem recording runs, a plugin's input setting is being picked, a recorder of the window listens (a macro trigger, a macro variable, a macro axis source or a mapping row being recorded), a touchpad gesture is recorded, a program follows or holds devices, the On-Screen Keyboard holds a device, or a global macro exists, since its triggers match devices by kind. The `PADFORGE_READ_GATE` bench switch set to `0` reads every device on every pass, and `bench` takes the window, Remote Link and the automation host as reported (hidden, nothing shared, no session).

**The decision.** `UpdateReadGate`, at the top of Step 2, builds a key (`ReadGateKey`) from every reference and number of the configuration and the readers' reports, and compares it whole on each pass without allocating. When the key moves, every device is read again and a scan on the thread pool decides the plan (`Decide`), which the poll thread takes on a later pass only while the key it was decided for still holds. A device pauses when its kind may pause and nothing the configuration holds names it. A merged row that is named keeps every device of its family read, and the mice on one Raw Input handle, which drain one count between them, pause and resume together (`ReadGroup`). A device that comes to take haptics or rumble after the scan is read (`ReadPaused`). The decision is never made from input.

**A paused device** publishes no state: its `InputState`, `ReadInputState` and `OldInputState` are null, as before its first read. A paused mouse's counts are dropped on each pass (`DrainPausedMouse`), so its first read after a resume hands out only what came since the last pass. A touchpad mouse whose capture stopped is read, which takes it offline as before.

**A change after Step 2.** A configuration change or a reader's report that lands after Step 2 took its key is caught by `CheckReadGateLate()`, which runs before Remote Link's tick, at the top of Step 3 and before the macros. It reads every paused device at once (`ReadLate`), so a device the change names reaches that step on the same pass, and the next pass decides again from a fresh scan. Writers on the window's thread that rewrite rows or pad settings in place call `NamesWritten`, and a re-key that renames a device calls `NoteNamesMoved`, so an in-place edit moves the key too.

**Readers off the poll thread.** A program's read of a paused device waits for the pass that resumes it (`PausedReadDone`). A live session reads every device, so every read resumes on the next pass.

**Listening follows the pause.** While the plan pauses a device and no precision touchpad is read, the touchpad reader stops listening in the background (`ListenForTouchpads`). While the plan pauses a device and no Raw Input mouse is read, the engine calls `RawInputListener.SetMouseListening(false)` (`ListenForMice`). The listener then takes the mouse usage alone away from Windows (`RIDEV_REMOVE`), so a moving mouse no longer wakes its message pump. The HID usages stay registered with their `RIDEV_DEVNOTIFY` notices. The keyboard usage stays registered too. Neither it nor the mouse usage carries `RIDEV_DEVNOTIFY`, and the mice are listed from `GetRawInputDeviceList`, which needs no registration, so a mouse that comes or goes is still seen, and the new device list moves the key, which reads every device until the next plan. Any reader outside the mappings reads every device, which listens again.

The change of registration runs on the listener's pump thread (`ApplyMouseListening` and `ApplyKeyboardListening`, posted as `WM_APP_LISTEN`). Either way every mouse's buttons are let go, since a button released while the mice were not listened to sent no release. A refused change is logged (`Raw Input registration of usage 2 with flags 0x... refused`, 2 for the mice and 6 for the keyboards), and the next ask posts again while the registration differs from the state asked for.

The keyboards are taken away from Raw Input for another reason. While one of PadForge's own windows is in front, Windows 11 passes PadForge's keyboard hook over as long as PadForge reads the keyboards through Raw Input, and only the hook can hold a key back. So the keyboard usage is off while another PC has the keyboard and the mouse ([Remote Play](remote-play-internals.md#this-pcs-keyboard-and-mouse-there)), until the keys it had are up (`CaptureTailMs`), and while a handheld PC's button is learned (`ListensToKeyboards`). The mice are listened to for as long as another PC has them, whatever the plan says (`ListensToMice`).

**Held buttons at a resume.** After the mouse usage is registered again, `SeedHeldButtons` reads the buttons held at that moment once, through `GetAsyncKeyState`, and sets them on the merged mouse until a record presses or releases them. The buttons PadForge's own `SendInput` output holds (`NoteOwnButton`) and the ones its virtual HID mice hold (`OwnHidOutput.HoldsButton`) are left out, since they are no input. Windows answers for every mouse together, so the held buttons go to a single mouse's row only when Raw Input lists exactly one mouse. With two or more mice, a button held on one of them reads up on that mouse's own row until it is pressed again. The merged mouse row reads it held either way.

### Quiet slots: Step 3 reused while nothing moved

`InputManager.SlotQuiet.cs`. A pure slot maps the same device states to the same outputs on every pass. When every device such a slot reads gives the state it gave on the pass its rows last ran, Step 3 leaves the slot's settings as that pass left them (`PrepareSlotSkips`, then the skip at the top of the settings loop), which is what running the rows again would write. Step 4 and everything after it run as always.

A slot is pure (`DecideSlotPurity`) when it is an Xbox slot with no raw surface or motion rows, no activators and only Base rows, no enabled macro holds its raw or descriptor trigger back (**Consume Trigger Buttons (Hide from Game)**), no steering at-lock feedback is on, and every source of an online device reads a plain axis, button, slider or hat directly, with no gate, no steering and no state of its own, through a stateless combine. A source of an offline device reads nothing. A row on a target the gamepad pass does not write (a motion stream, a touchpad, a raw button) is evaluated and its value dropped, so its sources may read the motion streams or the touchpad, whose states are not compared. A pass on which only a device's motion sensors moved reuses the rows.

The reuse acts only while the window is hidden and no program session is live (`SlotQuietActs`), since an edit in the window or by a program changes a row in place. A slot's rows are reused only from a pass that ran more than 250 ms (`SlotSettleMs`) after its configuration was decided on, because the providers that hand the rows their configuration keep each answer for 250 ms. Another writer of the slot's outputs, such as a device's teardown, makes the next pass run the rows. The `PADFORGE_POLL_QUIET` bench switch turns the reuse off (`0`) or on and off by turns each heartbeat window (`flip`). `PADFORGE_POLL_SHADOW=1` runs every slot's rows and compares what they wrote with what the reuse would have kept, and the heartbeat counts both.

### The parked UI timer

`InputService.UiPark.cs`. The UI timer runs every 33 ms (`UiTimerIntervalMs`). While the window cannot render (minimized or not visible, `AmbientMotionProbe.ComputeCannotRender`) and no duty needs a pass at that rate (`UiDutyLive`), the timer is parked at 1000 ms (`ParkedIntervalMs`). The duties that keep it at full rate are the touchpad overlay, crosshairs and the magnifier, a Touch Controller While Held hold, Bliss-Box and keyboard screens, the web server while it serves the Web Controller, a magnetometer calibration, device overlays with a decision still counting, a layer flyout set to stay, the radial menu's HUD and the On-Screen Keyboard while up, macro and source recording, a problem recording, and the engine's idle rule (a Nintendo pad online, a virtual controller waiting for its teardown, a linked PC that is connected). Other work comes to a parked timer by request: `RequestUiPass` posts one pass, and requests made before that pass runs post nothing more. The sensor low-pass that Player and World Space gyro, shake, lean, tilt and the compass read is stepped by the poll thread while the timer is parked (`StepSensorFilters` at the top of every loop iteration).

### Polling rate levels and the pick

`PollingRateLevels.cs`. The rate is a number of passes a second, and the Polling Rate list names eight levels, slowest first: Power saver (125 Hz), Light (250), Balanced (500), Responsive (1000), Fast (2000), Faster (4000), Fastest (8000) and Maximum (10000). A rate no level holds is a custom rate: choosing **Custom rate** shows a box for it. A profile's list starts with an entry for the global rate (`Choices(withGlobal: true)`). `PollingRates.Resolve` takes the profile's override when it has one and the global rate otherwise, held to 60 to 10000. A rate stored by an older PadForge as an interval of 1 to 16 ms becomes its rate in Hz (`PollingRates.FromIntervalMs`).

**The pick.** A settings file with no saved rate owes a pick: the engine's next start measures the pass, and **Pick again** on the Settings page (**Pick for this PC** while this PC has no pick) asks for a new one. While a measurement runs, the loop holds 1000 passes a second (`RatePickHz`) whatever the rate is set to, and the engine is held awake. `RatePickPass`, at the end of every active pass, lets a 250-pass warm-up go by (started again after any rest), then times 2000 passes in eight windows of 250 by the poll thread's cycle count. A pass costs the median window's cost, so a few windows another program slowed do not decide it. InputService measures again after a wait when the processor was busy, and saves the measurement taken on the quietest processor unless that one too was over its busy limit, when it saves nothing. `PollingRateLevels.Pick` takes the fastest level at or under Responsive (1000 Hz, `PickCapHz`) whose cost stays at or under 0.5 percent of all logical processors together (`PickBudgetPercent`), and Power saver when none does. The pick is saved with what one pass cost, the processor count, the day and the processor's name, so a settings file copied to another PC shows no pick there, and while its rate is still that pick's and nobody chose one, the new PC owes its own. A rate chosen in the list or the box while it measures stays.

### Slot Reorder

Pad indices are data identity. A slot's mappings, profile, devices, and settings live at its pad index and never move. Visual position is the kernel-slot anchor: in an HM-backed group the VC at visual position V holds kernel slot V. There is no per-slot data-array shuffle. Nothing in `InputManager` swaps `SlotControllerTypes[]` or the `Combined*States` arrays between pad indices, and there is no `SwapSlots` / `SwapSlotData` method on `InputManager`. What belongs to a VC goes with it: its applied Extended snapshot, its OEM-name claim and its motors, the element of `VibrationStates[]` its game writes to. So does what that game set: its light, its player lights and its trigger effects.

The UI-facing reorder verbs live on `InputService`: `SwapSlots(int, int)` (`InputService.cs`), `MoveSlot(int, int)`, and `MoveSlotToGroupTail(int)`. `SwapSlots` and `MoveSlot` mutate `SettingsManager.SlotOrders` for the new visual order, then route through `InputService.RebuildKernelOrderAfterReorder` to the sole `InputManager` reorder entry point. `MoveSlotToGroupTail` changes only the group order (see below):

```csharp
public void RerouteVirtualControllersForReorder(
    VirtualControllerType groupType, IReadOnlyList<int> oldOrder, IReadOnlyList<int> newOrder)
```

`InputManager.Step5.VirtualDevices.cs`. It runs on the UI thread under the VC lifecycle lock. Intra-group only, and only for the four HM-backed groups (Xbox / PlayStation / Nintendo / Extended). It early-returns for any other group and for null or length-mismatched orders. For each visual position V it decides per position:

- **Same profile at V**: reuse the kernel VC in place. The pad-index pointer in `_virtualControllers[]` moves so the new pad-at-position-V feeds V's kernel slot. The VC's motors and what its game set move with it, so a running rumble and the game's light continue on the new slot's devices, and `FeedbackPadIndex` is updated on the surviving VC. No teardown.
- **Different profile at V**: destroy the old VC via the regular async-dispose path. Pass 2's visual-order gate plus `ApplyAscendingIndexPreemption` recreate it with the new pad's profile at the lowest free kernel slot, which is V because every surviving VC at positions below V keeps its slot.
- **Inactive pad at V**: when the new pad at V has no VC and no online assigned device, the position is skipped and the old VC stays at its pad index. A VC displaced by that skip is destroyed before a reused VC takes its index.

Same-profile cycles collapse to a pure pointer rotation across `_virtualControllers[]` with zero kernel teardown. Cross-group moves go through `MoveSlotToGroupTail` and fall back to Pass 1 destroy / Pass 2 recreate. See [Services Layer#slot-reordering](services-layer.md#slot-reordering).

### Motion Snapshots

```csharp
private void UpdateMotionSnapshots()
```

Called after Step 2 (`InputManager.cs`). Iterates all 16 pad slots. A slot with `!SlotCreated` clears any stale snapshot and skips. The same walk also runs the per-slot battery scan (first-online-with-data reading into `BatteryPercents` / `BatteryCharging`, plus an all-device change signature that kicks the Battery lightbar repaint), independent of motion, and, on a PlayStation slot only (`SlotWantsDualSenseStatusBytes`), whose DualSense frame Step 5 stamps them into, reads the first assigned DualSense's trigger-feedback bytes into `Ds5StatusBytes` (#433).

**Source resolution.** The gyro channel and the accel channel resolve **separately** from the slot's `MappingSet` rows. The row that applies is the engaged layer's own row for the target, or the Base row when the layer has none, so a layer with no motion row of its own leaves Base driving. When that row has no motion input, because it was emptied or is a Do Not Inherit row with no source, `BuildMotionRowCandidates` (`InputManager.cs`) returns no rows and the channel sends nothing. Otherwise `ReconcileMappedMotion` (`InputManager.cs`) tries the row that applies, then the Base row, then any other row naming the target, and keeps the first whose combined sample has motion, so a row whose devices are all offline hands off to a row with a live device. Inside a row, `ReconcileMotionRow` reads every motion source. A source pinned to a device reads it while it is online, and a source with no device reads every enabled, online device assigned to the slot. The values combine per axis by the row's `CombineMode`: largest magnitude by default, or Sum, Average, or a Custom expression:

```csharp
var gyro = _motionHasGyroRow[padIndex]
    ? ReconcileMappedMotion(ms, MappingSetMigrator.MotionGyroTarget,
        requireGyro: true, padIndex, timestampUs) : default;
var accel = _motionHasAccelRow[padIndex]
    ? ReconcileMappedMotion(ms, MappingSetMigrator.MotionAccelTarget,
        requireGyro: false, padIndex, timestampUs) : default;
var mapped = JoinMotionChannels(gyro, accel, timestampUs);
```

The two sub-channels can land on different devices. A 250 ms row-presence gate caches, per channel, whether the slot's `MappingSet` has a gyro row and an accel row, so a channel without a row skips its per-tick walk (a new set reference or a changed row count re-scans immediately). Motion rows exist only on motion-capable slot families: `MappingSetMigrator.EnsureMotionRows` (`MappingSetMigrator.cs`) backfills them on load and on device assignment for **PlayStation and Nintendo** slots (the virtual Switch Pro gained a real IMU surface in HIDMaestro v1.3.18) and for Extended slots on a Valve or SInput profile. Other slot types have no motion rows, so `MotionSnapshots` gets `HasMotion = false`. DSU keeps a separate `DsuMotionSnapshots` array: while the DSU server runs, a slot in DSU range (0 to 3) with neither motion row takes the largest-magnitude value per axis across every enabled, online device assigned to it, reading a device's aux sensor only when it has no primary one. The same gate decides whether the Motion Pitch, Yaw and Roll rows drive the slot. When they do, the pass hands the snapshot to the motion stage instead of publishing it, and DSU gets the composed frame with no fallback to every assigned sensor (see [Motion Pitch, Yaw and Roll](#motion-pitch-yaw-and-roll)). The pre-v3.2.3 "first online device with sensors" walk is retired: the source now follows the mapping rows, and the per-tick walk hands off cleanly as devices come and go. A `"Motion Accel L"` source reads the aux (Nunchuk / left Joy-Con) accelerometer via `s.AccelAux` instead of the body IMU (#199 follow-up). A `"Motion Gyro L"` source does the same for the gyro channel (#252): `MappingSetMigrator.IsMotionGyroAuxDescriptor` flips a `gyroAux` flag, the read comes from `s.GyroAux`, and the flag is passed through to `GetPassthroughGyro` so the aux IMU keeps its own bias, gravity, and smoothing state.

**Delivery.** `BroadcastDsuMotion` sends `DsuMotionSnapshots` after Step 4b and the motion stage (below). Step 5 delivers `MotionSnapshots[padIndex]` through `SubmitRawHidState`'s IMU channel on Nintendo and Extended raw-surface slots, through `ValveReportPackers` and `SubmitRawReport` on Extended slots with a Valve profile, through `SInputReportPacker` on the SInput persona (#584), through the `SonyReportPackers` raw report on PlayStation slots with a USB Sony profile, and through the extended `SubmitGamepadState` overload on the other PlayStation profiles. An Extended layout with more than 32 buttons or more than one hat goes through `ExtendedReportPacker` when its report was made from its counts (Customize on), and carries no motion. `HasMotion = false` submits zeroes.

**No sign transform, one grip rotation.** The native SDL sensor frame is preserved apart from the (device, slot) grip. Accel is a raw scaled read, then rotated for the grip. Gyro goes through `GetPassthroughGyro`, whose calibrated read subtracts the (device, slot) bias and applies the same rotation. On a DualShock 3 with Pitch and Roll Simulation on (#474), that read returns the accelerometer-derived rate for pitch and roll instead, before the rotation and without the bias. The Gyro card's discretionary tuning runs on top only when Motion Passthrough (Motion & Touch section) is set to Tuned, which it is not by default:

```csharp
// Accel. MsToG = 1/9.80665, no negation:
ax = accel[0] * MsToG;   ay = accel[1] * MsToG;   az = accel[2] * MsToG;
// Grip (#392), body accelerometer only. The aux (Nunchuk / left Joy-Con)
// sensor is a separate body in the other hand and keeps its own frame:
if (!accelAux)
    SourceCoercion.ApplyMotionGrip(guid, padIndex, ref ax, ref ay, ref az);

// Gyro. GetPassthroughGyro always subtracts the calibration bias and
// applies the grip. Deadzone / sensitivity / smoothing / curve / invert
// run only with Motion Passthrough set to Tuned.
// Then RadToDeg = 180/PI, no negation:
SourceCoercion.GetPassthroughGyro(s, guid, padIndex,
    out float tunedPitch, out float tunedYaw, out float tunedRoll, gyroAux);
gx = tunedPitch * RadToDeg;   gy = tunedYaw * RadToDeg;   gz = tunedRoll * RadToDeg;
```

**Grip rotation (#392).** `SourceCoercion.RotateForGrip` (`SourceCoercion.cs`) turns a body-frame vector into the frame the game expects for the hold the user picked under Grip on the Gyro card. The driver delivers every controller in the frame of its natural hold, a Wii Remote aimed at the screen, +X right, +Y out of the face, +Z toward the player. Three other holds have tables, all proper rotations, so the same one serves gyro, accelerometer, and the gravity estimate alike:

| Grip | Hold | `(x, y, z)` becomes |
|---|---|---|
| `Sideways` | quarter turn about the vertical, top edge left, face up | `(z, y, -x)` |
| `WiiWheel` | top edge left and the face turned toward the player | `(z, x, y)` |
| `Upright` | top edge pointed up | `(x, -z, y)` |

An unknown or empty grip is the identity. `ApplyMotionGrip` is the in-place wrapper the snapshot builder and the Gyro card's readout call. The rotation applies to the body sensor only. `GripAxis` is the per-axis form, which lets a single-axis read debias its source axis before applying the sign. The hat turns with the hold too: see [D-Pad from POV](#d-pad-from-pov).

A source's `Invert` flips all three axes of its channel. On the gyro channel it stacks with the Gyro card's per-axis invert, which applies only while Motion Passthrough is set to Tuned (an axis inverted in both places has no net flip). An `InvertOnHold` modifier on the row flips the row's combined result while it is held. The DSU frame flips live downstream in `DsuMotionServer.BuildPadDataPacket` (accel `-X, -Y, -Z`, gyro `X, -Y, -Z`), and the Steam Deck axis map lives in `ValveReportPackers`. The Sony report packers write the snapshot's frame unchanged, and HIDMaestro's packers set the wire frame on the `SubmitRawHidState` and extended `SubmitGamepadState` paths.

Timestamp: microseconds, computed as `(long)(GetTimestamp() * (1_000_000.0 / Stopwatch.Frequency))`. The multiply runs in `double` because `GetTimestamp() * 1_000_000` overflows `Int64` once the machine has been up long enough (~10 days at a 10 MHz QPC).

```csharp
private void BroadcastDsuMotion()
```

Iterates the four DSU slots (`DsuMotionServer.MaxSlots`) and calls `DsuServer.BroadcastMotion(padIndex, DsuMotionSnapshots[padIndex], IsSlotActive(padIndex))`. While focus suspend is engaged it stamps each snapshot with the current time first. The DSU server may be null (no-op).

### Motion Pitch, Yaw and Roll

`InputManager.MotionRows.cs` and `MotionRowsModel` (`PadForge.Engine/Common/MotionRowsModel.cs`). The three rows (#475) turn stick, trigger, button and key input into the virtual controller's motion.

- **Gate.** The snapshot pass's 250 ms row gate also records whether any row on any layer names `MotionPitch`, `MotionYaw` or `MotionRoll` and holds an input other than an `InvertOnHold` modifier (`HasSourcedMotionAxisRow`). On a slot that carries motion (`SlotCarriesMotion`: PlayStation, Nintendo, or Extended on the raw surface with a Valve or SInput profile, `NintendoPreviewMap.UsesValveRoles`) such a row sets `_motionRowsActive[slot]`. The pass then keeps the slot's snapshot as the stage's base in `_motionRowsBase`, with whether its gyro and accelerometer channels are live, and publishes nothing for the slot.
- **Step 3.** While the stage is active, every device pass evaluates the three rows through `TryEvaluateMappingSetBipolarAxis`, the stick-axis evaluator (`TargetIsBipolarAxis` includes the three targets), into `UserSetting.MotionRowsOutputState`: three values from -1 to +1, stamped with the pass's `_stickTrimFrameSeq`. The gamepad row loop skips the three targets. Past 10%, that evaluator records output for the row's layer through `StampLayerActivity`, the mark the gamepad stick rows use, so a `Toggle` layer's auto-cancel counts a turning Motion row. On these targets alone, `SourceEvaluator.EvaluateForBipolarAxisTarget` reads a Direct or Toggle source that rests at zero one way: the trigger lane's 0 to 1 pull, signed by Invert. A Rapid Trigger source reads the same way, since a stick lane rewrites that kind to Direct before dispatch (#482). `SourceCoercion.SourceRestsAtZeroProvider` answers which sources rest at zero, wired by `InputService.Start` to `InputManager.SourceRestsAtZero`, the #443 activator test (a gamepad trigger, a slider, an analog key, a VR trigger or grip, a Bliss-Box pressure axis). A source the user set to Half keeps its own read.
- **Step 4.** `CombineMotionRows` takes the largest magnitude per axis across the slot's devices, the stick-axis rule, and only from values stamped with the current pass, so a device that stopped answering stops turning the slot. The result lands in `CombinedMotionRows[slot]`, which the Mappings grid's value column reads.
- **Motion stage.** `ApplyMotionRows` runs after Step 4b, so a Gyro Recenter lands in the same poll. Per slot it takes the posted requests and steps the slot's `MotionRowsModel` with the settings of the row that gave each value (`MotionAxis`): the departed layer's row when a menu commit made by leaving that layer gave it (`MotionRowValues.PitchRow`, `YawRow`, `RollRow`), else the active row (`FindActiveRowForTarget`). It then composes the model onto the base (`Compose`) and publishes to `MotionSnapshots` and `DsuMotionSnapshots`. Combined values stamped with an earlier pass read as zero. A slot with no online device publishes the base, which carries no motion, and restarts the model's clock, so the pose waits for the device's return. A slot whose stage turned off resets its model.

The model holds one orientation per slot, body to world in SDL's sensor frame: `q = speed · pitch(θ) · roll(φ)`. A Speed row turns `speed` as a local rotation, the way GamepadMotionHelpers integrates a real gyro (`GamepadMotion.hpp` `Motion::Update`). An Angle row sets the lean θ or φ through Dolphin's `ApproachAngleWithAccel` (`Dynamics.cpp`) at Dolphin's Tilt acceleration, (7 × 2π)² / 2π rad/s², capped at 1600°/s. A frame steps in slices of at most 5 ms, Dolphin's 200 Hz update, because the approach's overshoot guard holds only at that size. The reported gyro is the mean body rotation of the frame's slices, so it integrates back to the orientation. A frame gap over 250 ms restarts the clock without turning.

Directions follow the stick frame a row value carries, where positive is down on a Y axis and right on an X axis. Speed: up raises the nose (positive pitch), and right turns right and rolls the right side down (negative yaw and roll). Angle: up tips the nose down, as Dolphin's Tilt Forward does, and right lowers the right side. Yaw has no Angle response.

`Compose` follows Dolphin's emulated Wii Remote with a bound IMU (`WiimoteEmu.cpp` `GetAngularVelocity`, `GetAcceleration`): the model's rate adds to the real gyro when the slot's Motion Gyro channel is live, and the real accelerometer turns by the lean only. With no live accelerometer, the snapshot reports gravity turned by the whole orientation. `Compose` always sets `HasMotion`, so a driven slot with an online device reports motion even when no real sensor is live.

Other threads post requests with `Interlocked.Or` on `s_motionRowsRequests`, and the stage takes them at the slot's next pass. `RequestMotionRowsLevel` comes from the Gyro Recenter action and returns the Speed rotation to level without reporting the jump as rotation. `RequestMotionRowsReset` comes from `ClearSourceKindRuntime` on a profile switch, `ResetSourceKindRuntimeForSlot` on a paste or a deleted or uncreated slot, `ReplaceSlotMappingSet` on Copy From, and slot compaction. `NeutralizeCombinedOutputs` posts a clock restart, so a resumed poll does not turn through the pause.

### Button pressure

`InputManager.PressureRows.cs`, `ButtonPressureState` (`PadForge.Engine/Common/ButtonPressureState.cs`) and `HMaestroVirtualController.PressureOnTheWire`. The ten rows (discussion #476) set how hard cross, circle, square, triangle, L1, R1 and the D-pad are pressed, which HIDMaestro's `dualshock-3-full` persona, added in 1.10.0, sends in `HMGamepadState`'s pressure fields.

- **Targets and storage.** `MappingSetMigrator.PressureTargets` names them `PressureButtonA` through `PressureDPadRight` in the order SDL's PS3 driver posts the pressure axes: cross, circle, square, triangle, L1, R1, then the D-pad up, down, left and right. Each is a `PadSetting` string field of the same name, so the legacy merge (`BuildFromLegacy`, as a trigger-class row behind the controller gate), Copy, Paste, fill-empty and the save path's `ClearMappingDescriptors` carry them like every other mapping field. `TargetKindResolver` classes them `Trigger`. A cross-layout copy drops them, because `MappingTranslation` names no position for them.
- **Gate.** `SlotCarriesPressure` is a PlayStation slot on a profile `HMaestroProfileCatalog.ReportCarriesPressure` names, today only `dualshock-3-full`. `PressureRowsActive` adds the Motion rows' 250 ms row-presence check (`HasSourcedPressureRow`), rescanned at once on a new set or a changed row count.
- **Step 3.** While the gate is open, every device pass reads the ten rows through `TryEvaluateMappingSetRawTrigger`, the trigger evaluator, into `UserSetting.PressureOutputState` as rounded bytes (`PressureByte`). The gamepad row loop skips the targets. A device's value holds while the device is briefly unavailable and rests when it leaves, in the removed-device branch and in `NeutralizeMappedOutputsFor`, the rule `OutputState` follows.
- **Step 4.** `CombinePressureRows` takes the harder press per button across the slot's devices into `CombinedPressureStates[slot]`, the trigger rule. A closed gate rests the slot's state.
- **Step 4b.** Macros write the state too (#530). `EvaluateMacros` passes each gamepad slot's entry to `EvaluateSlotMacros(ref Gamepad, MacroItem[], ref ButtonPressureState)`, which copies it into the pass (`_macroPressure`, with `_preMacroPressure` kept for the yield gate), runs the evaluator and copies it back. The ten `MacroAxisTarget` pressure targets write the press with the pressure through `WritePressure`: above 0 sets the button bit and adds it to the pass's output overlay, 0 clears both, because PCSX2 counts any pressure as a press and HIDMaestro sends a pressed button at 0 as full. Set Axis, Hold Axis, the latched and toggled axes, Repeat Axis While Held and Cycle Tap List axis steps write the pull-scale value (`PressureFromPull`, at least 1 above 0). Axis Add and Scale Axis start from `CurrentPressure`, where a press with pressure 0 counts as 255, and a pressed button scaled by a factor above 0 stays at 1 at the least. The raw lane resolves the targets to no channel, and the two-argument evaluator writes nothing for them.
- **Step 5.** The extended `SubmitGamepadState` overload takes the combined state beside the final frame. `PressureOnTheWire` passes a button's pressure only while that frame presses the button, and a D-pad direction's only while the hat `MapHat` builds includes it. `WritePressure` fills `PressureA` (cross, `HMButton.A`) through `PressureDpadRight`. A pressed button sent with 0 goes out fully pressed, HIDMaestro's rule, so a macro or a key presses it all the way. The inactive-slot edge and `NeutralizeCombinedOutputs` rest the state.

The gate on the frame is there for PCSX2, which binds these ten buttons to the pressure axes alone (`SDLInputSource` `s_sdl_ps3_binding_pressure_mapping`) and counts any value above its button deadzone, 0 by default, as a press (`PadDualshock2::Set`). A pressure left up while a turbo, a consumed macro trigger, SOCD or a shift layer released the button would hold it down there.

The default mapping (`SettingsManager.CreateDefaultPadSetting`) fills the ten fields on the Full preset for a pad `ButtonPressureSources.AxesFor` recognizes: a 054C:0268 DualShock 3 with 16 raw axes and either 11 buttons (SDL's PS3 driver) or 15 (PadForge's own reader), whose pressures sit on axes 6 to 15 in SDL's order. A pad that is not connected answers from its cached entry. That entry keeps the larger of the raw button count and the 22 gamepad positions, so the SDL GUID's driver-signature byte stands in for the count: HIDAPI (`h`) is SDL's PS3 driver and 11 buttons, a virtual joystick (`v`) is PadForge's own reader and 15 (`Ds3DirectService.VirtualJoystickButtons`), and any other driver gives no answer. DsHidMini's SDF mode reports 17 buttons and another order, so it is left out, as PCSX2 leaves it out. An original Xbox controller of the gamepad family the fork's XID driver opens fills six (`ButtonPressureSources.IsXidGamepad`): an ID of `VendorUsbDriverInstaller.XidIdentities`, 12 raw axes, and 11, 12 or 15 buttons, through HIDAPI. The driver posts the pressures of A, B, X, Y, White and Black on axes 6 to 11 at the DualShock 3's scale, and its mapping puts White on the left shoulder and Black on the right, so they are the targets' cross through R1. Its D-pad is digital, so `AxesFor` answers -1 for the four D-pad targets and those fields keep their empty default. A cached entry answers from its HIDAPI GUID, ID and 12 axes, and a Remote Link copy from the owner's counts. A DualShock 2 in a Bliss-Box port read raw fills them from its own pressure axes, which its port's placement lists in the targets' order (`BlissBoxGamepadMap.PressureAxes`, see [Bliss-Box Internals](bliss-box-internals.md#the-default-mapping)). A live switch between PlayStation presets runs `DeviceService.FillEmptyPresetMappingsForSlot`. It fills each empty field that the new preset's default maps and the outgoing preset's default leaves empty: these ten on a switch to Full, plus the touchpad, Mic Mute and Edge rows a DualShock 3 preset withheld. It merges the slot's set when it filled one. A pressure row's recording takes an analog input only (`RecorderService._analogOnly`), so a press that moves a button and its pressure axis together records the axis.

### IDisposable

```csharp
public void Dispose()
```

Returns at once if already disposed. Otherwise calls `Stop()`, then shuts down the NFC readers, microphone devices, headset motion inputs, handheld inputs, head-tracker inputs, Game Telemetry inputs, the Twitch chat row, Logitech G-key inputs, the keyboard screens, the Falcons, the vendor peripheral rows (`ShutdownPeripheralRows`, #494), the TouchSense mice, the keyboards and mice bound to WinUSB (`ShutdownWinUsbKeyboards`), the touchpad mouse rows (`ShutdownTouchpadMice`) and the analog keyboard inputs (after the poll loop stops, before `ShutdownSdl()` tears down the device list their retire paths walk), then calls `ShutdownSdl()`, clears the gyro tilt and gyro simulation states, and marks the instance disposed. Its last line is `GC.SuppressFinalize(this)`. `InputManager` declares no finalizer, so teardown runs only through `Dispose()`: it joins threads and shuts down services every manager shares (voice macros, the NFC reader, the handheld chord runtime), which must never happen on the finalizer thread.

### Win32 P/Invoke

```csharp
// Timer resolution
[DllImport("winmm.dll", ExactSpelling = true)]
private static extern uint timeBeginPeriod(uint uPeriod);

[DllImport("winmm.dll", ExactSpelling = true)]
private static extern uint timeEndPeriod(uint uPeriod);

// The clock's periods in 100 ns units: coarsest, finest, current
[DllImport("ntdll.dll", ExactSpelling = true)]
private static extern int NtQueryTimerResolution(out uint coarsest, out uint finest, out uint current);

[DllImport("ntdll.dll", ExactSpelling = true)]
private static extern int NtSetTimerResolution(uint desired, [MarshalAs(UnmanagedType.U1)] bool set, out uint current);

// The load meter's processor share (PollLoad)
[DllImport("kernel32.dll")]
private static extern IntPtr GetCurrentThread();

[DllImport("kernel32.dll")]
[return: MarshalAs(UnmanagedType.Bool)]
private static extern bool QueryThreadCycleTime(IntPtr thread, out ulong cycles);

// The waitable timer the loop sleeps on
[DllImport("kernel32.dll", SetLastError = true)]
private static extern IntPtr CreateWaitableTimerExW(
    IntPtr lpTimerAttributes, IntPtr lpTimerName, uint dwFlags, uint dwDesiredAccess);

[DllImport("kernel32.dll", SetLastError = false)]
private static extern bool SetWaitableTimerEx(
    IntPtr hTimer, ref long lpDueTime, int lPeriod,
    IntPtr pfnCompletionRoutine, IntPtr lpArgToCompletionRoutine,
    IntPtr WakeContext, uint TolerableDelay);

[DllImport("kernel32.dll")]
private static extern uint WaitForSingleObject(IntPtr hHandle, uint dwMilliseconds);

[DllImport("kernel32.dll")]
private static extern bool CloseHandle(IntPtr hObject);

private const uint CREATE_WAITABLE_TIMER_HIGH_RESOLUTION = 0x00000002;
private const uint TIMER_ALL_ACCESS = 0x1F0003;
private const uint INFINITE = 0xFFFFFFFF;

// Power management
[DllImport("kernel32.dll")]
private static extern uint SetThreadExecutionState(uint esFlags);

private const uint ES_CONTINUOUS = 0x80000000;
```

---

## Step 1: UpdateDevices

**File:** `InputManager.Step1.UpdateDevices.cs`

Enumerates connected devices at 2-second intervals (5-second in idle mode). Opens new devices, marks disconnected ones offline, and fires `DevicesUpdated` on changes. It returns at once when SDL is not initialized. Otherwise it runs these phases in order:

| Phase | Source |
|---|---|
| 1 | SDL joysticks and gamepads. A controller database row for a joystick goes to SDL before the open (`OfferControllerDatabaseRow`, #600) and is marked in use once Step 1 keeps the device (`MarkControllerDatabaseRowInUse`). After the loop, `ReadRelativeAxesAgain` reads again the objects of a joystick opened before Raw Input's pump had read it (#600) |
| 1b | Raw Input keyboards |
| 1c | Raw Input mice |
| (unnumbered) | Drawing tablets from `WindowsTabletReader`, via `UpdateTabletDevices` (`InputManager.Tablets.cs`) |
| 1d | Precision touchpads, per hardware device |
| 1d2 | The mouse rows of touchpads PadForge reads alone, fed the touchpad's own motion and taps (`UpdateTouchpadMouseRows`, `InputManager.Touchpads.cs`) |
| 1e | Windows MIDI Services input endpoints (#128) |
| 1f | NFC PC/SC readers (#150) |
| 1f2 | Standalone Windows capture endpoints, the voice-macro microphones (#317) |
| 1g | Sony headset head trackers (#188) |
| 1h | Handheld PC hidden buttons plus the system motion sensor (#343) |
| 1i | Head tracker: OpenTrack UDP and FreeTrack shared memory (#355), plus an OpenXR headset and its left and right controller rows (#403) |
| 1i2 | Game telemetry: driving games' UDP telemetry and Assetto Corsa's shared memory (#531) |
| 1i3 | Twitch Chat: the chat of one channel as a row whose buttons are command words (#555) |
| 1j | Logitech G-keys (#454) |
| 1j2 | Keyboard screens, a row each: every monochrome keyboard and G19 the screen host finds, plus Arx Control and the S.T.R.I.K.E. 7 while their libraries load (#519) |
| 1j3 | Novint Falcons opened through Force Dimension's library (#521) |
| 1m | Vendor rows for peripheral outputs: Razer Chroma, Logitech LIGHTSYNC, SteelSeries GG and Razer Sensa, and the unit rows of lit devices no mouse or keyboard row reaches (#494) |
| 1n | Logitech iFeel mice bound to WinUSB, read over WinUSB (#494) |
| 1o | Keyboards and mice bound to WinUSB by **Use Only in PadForge**, read over WinUSB (#549) |
| 1k | Analog keyboards (#468) |
| 1l | Bliss-Box ports, beside their SDL rows (#469) |
| 2 | Debounced disconnect detection for SDL devices |

The Raw Input disconnect sweep (2b, 2c) runs inside the 1b/1c block, before the tablet phase. Phases 1d through 1j3, 1m, 1n and 1o retire their own vanished rows. Raw Input Consumer Control HID collections (#168) ride the same background pass as keyboards and mice and are consumed alongside them in phases 1b/1c. After Phase 2, `FlydigiWatchTick` flags a change when Flydigi's Space Station service started or stopped since its last scan (#395, below). The pass ends by noting its run as enumerated (`NoteDevicesEnumerated`, the answer `DevicesEnumerated` gives) and then raises `DevicesUpdated` when anything changed.

Phases 1e through 1j share one shape: an `_opened*` dictionary keyed by the source's stable id (a single device field in 1h, 1i, 1i2, and 1j), an open that runs through `FindOrCreateUserDevice` then `LoadFromExternalDevice` then `IsOnline = true`, a vanished-entry sweep that marks offline and neutralizes mapped outputs, and a `Shutdown*` method that suppresses the phase for the rest of the session. The shared `NfcReaderService` monitor is a separate object with its own lifecycle (started lazily from phase 1f, retried about every 5 s while the Smart Card service is absent), but each visible reader still becomes an `NfcReaderDevice` registered here like any other source.

Phases 1g and 1h split their work by cost. Blocking I/O (feature-report qualification, vendor HID enumeration, the sensor-stack probe) runs on a worker. The poll thread only registers what the worker finished and retires what vanished. Phase 1i needs no worker: a UDP bind and a file mapping do not block, and the OpenXR source starts its own thread, so the poll thread runs the whole lifecycle itself. Retiring the row does wait, up to 50 ms for the UDP receive thread and up to 2 s for the OpenXR thread. Phases 1i2, 1i3 and 1j follow the 1i shape.

The Flydigi Space Station check (#395) splits like 1g and 1h. `FlydigiWatchTick` starts its process scan on a worker every 10 s (`FlydigiWatchIntervalMs`), one scan at a time, and a later sweep marks the rows changed when the set of running Flydigi processes changed. `RecordFlydigiArrival` writes a Flydigi pad's arrival record from a worker after a scan of its own. The scan names the running processes from the list of process IDs (`RunningProcessList`: one `K32EnumProcesses` call, then `ProcessImage.PathOf` for each ID) and never walks every process's records. Every check for a running program reads it: the peripheral link, the Flydigi and handheld watches, the Razer Synapse and Logitech checks, and the SteamVR check behind **Uninstall**. `ProcessPresenceTests.NoProductionCode_WalksTheKernelsProcessRecords` fails on any production call that walks every process.

### Method Signature

```csharp
private void UpdateDevices()
```

**Called by:** `PollingLoop(int generation, int pollRun)`, on the first cycle and every 2 seconds (`EnumerationIntervalMs`), and every 5 seconds in idle mode

**Thread safety:** Runs on the engine thread only. Collection modifications use `UserDevices.SyncRoot` locking. `UpdateDevices` raises `DevicesUpdated` on the engine thread. The registration methods below and the tablet capture callback raise it on their callers' threads. UI consumers must marshal to the dispatcher.

**Error handling:** Each device open is try/catch-guarded. A single failure does not abort enumeration. The error is reported via `RaiseDeviceError` and the next device is processed. The touchpad and tablet lanes have no per-device guard.

### Tracking Fields

| Field | Type | Description |
|---|---|---|
| `_openedSdlInstanceIds` | `Dictionary<uint, SdlDeviceWrapper>` | SDL instance IDs of currently opened joysticks, skipped during enumeration. It holds the wrapper rather than the id alone, so the disconnect sweep can dispose an orphan no `UserDevice` points at anymore (after a UI Remove) instead of leaving SDL handles to a finalizer racing the poll loop. A replug rebind is skipped: `LoadFromSdlDevice` already disposed the stale wrapper when it swapped `ud.Device` |
| `_suppressedSelfVirtualIds` | `SelfVirtualSuppressions` | Instance IDs the self-readback guard rejected as PadForge's own HM virtuals. Kept so each pass skips them rather than reopening and re-probing every 2 s. An ID rejected only for its place under the usbip-win2 host controller is released once no persona of its vendor and product id is in scope and its device is still in the device tree (`ReleaseLapsed`) |
| `_sdlDisconnectCandidateSince` | `Dictionary<uint, DateTime>` | First tick each instance ID looked gone. Phase 2's debounce clock |
| `_openedKeyboardHandles` | `HashSet<IntPtr>` | Raw Input handles for tracked keyboards |
| `_openedMouseHandles` | `HashSet<IntPtr>` | Raw Input handles for tracked mice |
| `_openedConsumerHandles` | `HashSet<IntPtr>` | Raw Input handles for tracked Consumer Control collections (#168) |
| `_rawInputEnumPending` | `volatile bool` | True when fresh enumeration results, from the background task or the first synchronous pass, wait in the cache for the poll thread |
| `_rawInputEnumRunning` | `volatile bool` | True from dispatch until the background enumeration task finishes |
| `_cachedKeyboards` | `RawInputListener.DeviceInfo[]` | Cached keyboard enumeration results from the background thread |
| `_cachedMice` | `RawInputListener.DeviceInfo[]` | Cached mouse enumeration results from the background thread |
| `_cachedConsumerControls` | `RawInputListener.DeviceInfo[]` | Cached Consumer Control enumeration results from the background thread |
| `_rawInputCacheLock` | `object` | Lock protecting `_cachedKeyboards`, `_cachedMice`, and `_cachedConsumerControls` reads/writes |
| `_handheldDevice` | `volatile HandheldButtonsDevice` | The machine's hidden-buttons row while the feature is on (#343) |
| `_systemMotionDevice` / `_systemMotionPending` | `volatile SystemMotionDevice` | The handheld's built-in sensor row, and the worker's finished open waiting for the poll thread to register it |
| `_handheldLock` | `object` | Guards both handheld rows against the worker sweep |
| `_handheldNextSweepTicks` | `long` | Next due time for the 4 s worker sweep (`_handheldSweepIntervalMs`) |
| `_headTrackerDevice` | `volatile HeadTrackerDevice` | The head tracker row while any head-tracking input on the Extras page's Head Tracking page (OpenTrack UDP, FreeTrack, OpenXR) is on, per `HeadTrackingRuntime.AnyEnabled` (#355, #403) |
| `_headTrackerLock` | `object` | Guards the head tracker row's open / retire |
| `_gameTelemetryDevice` | `volatile GameTelemetryDevice` | The Game Telemetry row while **Listen for Game Telemetry** is on, per `GameTelemetryRuntime.Enabled` (#531) |
| `_gameTelemetryLock` | `object` | Guards the Game Telemetry row's open / retire |
| `_twitchChatDevice` | `volatile TwitchChatDevice` | The Twitch Chat row while `TwitchChatRuntime.Enabled` is on (#555) |
| `_twitchChatLock` | `object` | Guards the Twitch Chat row's open / retire |
| `_winUsbKeyboards` | `Dictionary<string, IWinUsbInputRow>` | The open WinUSB keyboard and mouse rows by interface path, guarded by `_winUsbKeyboardLock`. Rows a sweep finished wait in `_winUsbKeyboardsPending` for the poll thread, and `_winUsbKeyboardRetry` holds when a path may be opened again |
| `_touchpadMice` | `Dictionary<string, TouchpadMouseDevice>` | The mouse rows fed by a touchpad capture, by the touchpad's path. Poll thread only |

### Algorithm

**Phase 1: Open newly connected joystick devices**

```csharp
uint[] joystickIds = SDL_GetJoysticks();  // SDL3 API: returns array of instance IDs
var currentInstanceIds = new HashSet<uint>(joystickIds);
```

For each SDL instance ID:
1. Skip if in `_openedSdlInstanceIds` (already open) or `_suppressedSelfVirtualIds` (a rejected self-virtual)
2. Create `SdlDeviceWrapper` and call `wrapper.Open(instanceId)`. Opens as gamepad if recognized, joystick otherwise. A failed open disposes the wrapper and skips the ID
3. Self-readback guard: `_suppressedSelfVirtualIds.PassOver(instanceId, serial, path, vendor id, product id)` rejects the device as a PadForge HIDMaestro virtual on a marker or on its ancestry. The markers are a serial that starts with `HM-CTL-` and a device path that contains `HIDMAESTRO` (case-insensitive). For the ancestry, `HidMaestroAncestry.Classify` reads the device's own PnP node and up to eight above it. The walk starts at the device's HID interface. A joystick of SDL's XInput backend has only `XInput#N` for a path, so its walk starts at the XUSB interface OpenXInput says serves that number (`AncestryPathOf`, through `XInputSlotIdentity`), and a number OpenXInput names no interface for is let through. A persona can be such a pad since HIDMaestro 2.3.0, whose Xbox One and Series controllers on its USB/IP driver are served by xboxgip. The number is asked once and never waited for on the poll thread: when OpenXInput answers that it is busy in another thread's device I/O, `PassOver` logs `DEV identity busy`, Step 1 closes the joystick without recording it, and the next sweep opens it and asks again. A Hardware ID equal to `ROOT\HIDMAESTRO_UDE`, the id HIDMaestro 1.4.3 and later adds to `ROOT\USB\0000`, or the service `usbip2_ude` marks the usbip-win2 emulated host controller. Any other Hardware ID that contains `HIDMaestro` (`root\HIDMaestro` on the node HIDMaestro makes for a controller on its own driver, `HID\HIDMaestro` on a non-Xbox HID child) rejects the device as PadForge's own, whatever its ids and the scope, for the life of the process. Under that controller a device is rejected when a USB device on the way up has an instance id that ends in HIDMaestro's own serial, `HM` and twelve hex digits (`IsPersonaUsbInstanceId`). It is also rejected when its vendor id and product id are those of a composite persona PadForge has live (the product id matching either the persona's own or its HID device's, `HidProductId`), is creating or disposed within 10 seconds, or of any composite profile while the launch sweep runs (`ChecksUsbipAncestry`). `PassOver` logs a rejected ID and adds it to the set, and Step 1 disposes the wrapper. An ID rejected on its vendor and product id alone leaves the set once no persona of those ids is in scope and its device is still in the device tree (`ReleaseLapsed`, which runs before this loop), and the same pass opens it again
4. `FindOrCreateUserDevice(wrapper.InstanceGuid, wrapper.ProductGuid, currentInstanceIds, wrapper.SerialNumber, wrapper.PathInstanceGuid)`. Find existing or create new
5. If the row's InstanceGuid differs from the wrapper's (a same-serial twin), call `wrapper.OverrideInstanceGuid(ud.InstanceGuid)`
6. `ud.LoadFromSdlDevice(wrapper)`. Populate capabilities, name, VID/PID, and store the wrapper as `ud.Device`
7. Mark `ud.IsOnline = true`
8. Track in `_openedSdlInstanceIds`

Between the guard and step 4, an accepted device is logged (`DEV + SDL#`). A Logitech wheel with several modes that arrives in its Driving Force mode, or a G923 in its PlayStation mode, is then told to switch to its native mode, as new-lg4ff does when it probes one (`LogitechRawHidWriter.SwitchToNativeMode`, the reports from `NativeModeReports`): EXT_CMD9 after the revert-on-USB-reset command for the G29, the G27 and the Driving Force GT, EXT_CMD16 for the G25, EXT_CMD1 for the Driving Force Pro, and report 0x30 for the G923. The wheel detaches and comes back as its native model, and a `DEV LOGITECH` line records the switch. A wheel in another mode of its own stays where someone put it. No multi-mode Logitech wheel was run through this switch on Windows with this build.

PadForge's SDL3 fork keeps HIDMaestro virtual controllers out of `SDL_GetJoysticks` on its HID paths: the HIDAPI and DirectInput backends skip any HID interface whose path contains `HIDMAESTRO`, or whose devnode or any of its next four parents lists `HIDMAESTRO` in its Hardware IDs. The bundled OpenXInput-derived `xinput1_4.dll` filters XInput slots, since SDL's XInput backend has no such check. A virtual that slips past both, such as one a driver upgrade recreated with fresh instance paths, meets the self-readback guard in step 3. A composite persona's HID interface sits four nodes below the host controller HIDMaestro stamps, so the fork's filter drops it where the stamp is in place, and the guard's two ancestry tests decide only under a host controller without one. See [SDL3 Integration](sdl3-integration.md) for the fork-side patch.

**Phase 1b: Enumerate keyboards** via `EnumerateKeyboards(keyboards)`

Consumes the cached `RawInputListener.EnumerateKeyboards()` result. It first prunes tracked handles whose `UserDevice` is gone (removed via the UI while still connected), so the loop reopens them. Then, for each handle not in `_openedKeyboardHandles`:
1. Create `SdlKeyboardWrapper`, call `Open(kb)`
2. `FindOrCreateUserDevice(wrapper.InstanceGuid)`, load and mark online

> **Async enumeration:** Raw Input enumeration (`CreateFile` + `HidD_GetAttributes` + registry reads per device) is expensive, and on the polling thread it cost a spike of roughly 2-5 ms every 2 seconds. The first cycle runs synchronously to ensure devices are ready for Step 2. A later look runs on a background `Task.Run` (`LookAtRawInput`) only when one is due (`RawInputLookDue`) and none is still running (`_rawInputEnumRunning`). The full lists are read on the first pass, on every pass for the settle window after a device change the main window counts (`_rawInputScan`), and on the next pass after a list that failed. With nothing changed, only Raw Input's handles are read, every 15 s (`_rawInputTimed`), and the lists in full only when the handles moved or a listed device's path or name did not read (`RawInputListMoved`). A pass with no look reconciles the last lists again, so a row removed from the Devices page comes back on the next pass. The cache is consumed when a finished look waits (`_rawInputEnumPending`). The polling thread consumes cached results from `_cachedKeyboards`, `_cachedMice`, and `_cachedConsumerControls`, protected by `_rawInputCacheLock`. This keeps that enumeration cost off the polling thread.

**Phase 1c: Enumerate mice** via `EnumerateMice(mice)`

Same pattern as keyboards using `SdlMouseWrapper`, with one extra skip: a mouse whose device path already belongs to an online row (one the touchpad phase redirected to handle zero) is not reopened.

**Enumerate Consumer Controls** via `EnumerateConsumerControls()`

Consumer Control HID collections (media / browser keys, issue #168) enumerate on the same background Raw Input pass as keyboards and mice, cached in `_cachedConsumerControls` and consumed in `UpdateDevices` (`InputManager.Step1.UpdateDevices.cs`). `EnumerateConsumerControls` mirrors `EnumerateKeyboards`: for each new handle not in `_openedConsumerHandles`, it opens a `ConsumerControlWrapper`, runs `FindOrCreateUserDevice`, calls `ud.LoadFromConsumerDevice(wrapper)`, and marks the device online. `DetectDisconnectedHandles(_openedConsumerHandles, ...)` marks removed collections offline.

`FindOnlineDeviceByHandle` resolves a Raw Input handle back to its `UserDevice` by testing `RawInputHandle` on each raw-input wrapper kind. `ConsumerControlWrapper` was missing from that list, so `PruneOrphanedHandles` found no online record for any consumer handle, dropped every one, and the lane re-opened them on the same pass: three device flips every five seconds on an idle bench, each raising `DevicesUpdated` and a full hiding apply. The wrapper is in the list now, and the DEVCHG trace line that named the flap stays in the prune path.

**Tablet phase** via `UpdateTabletDevices(ref changed)` (`InputManager.Tablets.cs`)

`WindowsTabletReader` runs its own reader thread and skips HIDMaestro instances. This pass mirrors each attached tablet into a row through `FindOrCreateUserDevice(device.InstanceGuid)`, `LoadFromExternalDevice`, and `IsOnline = true`, and marks a vanished tablet offline and neutralizes its mapped outputs.

**Phase 1d2: Touchpads PadForge reads alone** via `UpdateTouchpadMouseRows(ref changed)` (`InputManager.Touchpads.cs`)

A precision touchpad can be switched to **Use Only in PadForge**. WinUSB cannot take an I2C touchpad, so the switch hides the touchpad's HID collection with HidHide while the engine runs, and PadForge opens that collection itself through `PrecisionTouchpadReader.CaptureFor` (a `TouchpadCapture`, the pen tablet capture's shape). Windows then moves no pointer with the touchpad, so the touchpad's mouse row would go silent. For each capture that `IsReading`, this phase finds the mouse row beside the touchpad (`FindTouchpadMouseRow`: a mouse record whose collection is under the same device, read off the poll thread by `LookUpMiceBeside`, retried every 5 s) and loads a `TouchpadMouseDevice` into it under the row's own id, path and name, so its slots and mappings carry over. The device presents a mouse row's shape (two motion axes, the wheel, five buttons) from the touchpad's own frames: motion, clicks, taps and two-finger scroll, each following the user's Windows touchpad setting. It feeds "All Mice (Merged)" as well. When the capture stops reading, the row goes offline and the Raw Input pass opens the mouse Windows reports again. The touchpad's own row keeps reading through the same reader, which files a capture's state under the touchpad's path. Phase 1d treats a capture start or stop as no disconnect: the handle changes and the id stays, so a row goes offline only when no current handle serves it.

**Phase 1e: Enumerate MIDI inputs** via `UpdateMidiInputDevices()`

MIDI endpoints become input devices. Enumeration is async (the device query is expensive and is kept off the poll loop) and gated on a MIDI API being available: the in-box `Windows.Devices.Midi2`, the App SDK runtime, or the legacy WinMM API. Under the legacy API every input port is listed, and only the ports a slot has assigned are opened, a slot on this PC or a Remote Link peer's (`RemoteMidiInputDemand`). Each endpoint becomes a `MidiInputDevice` and runs through `FindOrCreateUserDevice`, `LoadFromExternalDevice`, and `IsOnline = true`, the same as any other source. After the backend was torn down (`MidiVirtualController.Generation` moved), the sweep first closes every input and the shared session and opens them again on the current backend. The device exposes no gamepad axes or buttons. Its mappable surface is the MIDI namespace in `CustomInputState.Midi`. See [MIDI Input Internals](midi-input-internals.md).

**Phase 1h: Handheld PC hidden buttons and system motion** via `UpdateHandheldDevices()`

Two rows, both gated on the Settings toggle (`HandheldButtonRegistry.FeatureEnabled`). Off with nothing to retire, the phase reads the suppression flag, the toggle, and the three row fields, then returns with no lock or I/O, so a machine that never uses it pays nothing. Turning the toggle off retires the rows under `_handheldLock`, then calls `HandheldChordRuntime.Stop()` after releasing it, because Stop takes the runtime's own lock and joins its worker for up to 1 s, and holding `_handheldLock` across that would nest the two locks.

The button row is a `HandheldButtonsDevice`, a synthetic `ISdlInputDevice` whose buttons are the entries of `HandheldButtonRegistry`, each at its stable index. It opens with no I/O, so the poll thread creates it directly. A press asserts its button for at least 175 ms (`PulseMs`), since a firmware chord goes down and up within milliseconds and a macro poll still has to catch the edge. Three delivery paths feed it:

- **Chords.** `HandheldChordRuntime.Engine`, fed by the low-level keyboard hooks.
- **Vendor HID reports.** Collections the device keeps open, exactly the ones a definition names, or every present one while a Learn dialog captures. A `Value`-kind report button releases `VendorReportLearner.ValueHoldMs` after its last matching report, because event-style firmware sends no release.
- **WMI events.** `WmiEventRuntime` (`WmiEventRuntime.cs`) subscribes to vendor ACPI-WMI event classes in `root\WMI` and raises `EventReceived` on a WMI callback thread. Keys such as Lenovo's Vantage and Smart Connect arrive only as `LENOVO_UTILITY_EVENT` instances with a `PressTypeDataVal`, never as a keyboard or HID report.

The WMI subscription is scoped by firmware declaration, not by vendor name. `AcpiWmi.ReadEventGuids` (`AcpiWmi.cs`) parses the `_WDG` objects out of the DSDT and the first SSDT through `GetSystemFirmwareTable`, using the 20-byte `guid_block` layout Linux's `drivers/platform/x86/wmi.c` documents, and keeps the GUIDs whose flags carry `ACPI_WMI_EVENT` (0x08). Every SSDT shares one signature and the API returns only the first, so a `_WDG` in a later SSDT is never read and the gate fails closed. `WmiEventRuntime.EnumerateEventClasses` then returns only the `WmiEvent` subclasses whose GUID qualifier matches one of those entries. Every other WMI event class on the machine belongs to a kernel driver behind a Microsoft class driver, and subscribing to one of those sent an enable request that a driver completed twice and bug-checked the bench machine (0x44, `WmipSendWmiIrp`). A class the firmware gate turns down enters `_refused` so the 4 s sweep does not re-ask and re-log forever.

The motion row is a `SystemMotionDevice`, opened by the worker after one `SystemMotionDevice.IsAvailable()` probe and handed to the poll thread through `_systemMotionPending`. A failed open latches `_systemMotionOpenFailed` so the probe does not repeat. A dead or user-removed row clears `_systemMotionProbed`, so the next sweep re-probes and the sensor can come back.

The worker (`HandheldSweep`) runs at most every 4 s off the poll thread and carries every blocking call: `HandheldDaemonWatch.Refresh()` for the vendor daemon scan, `VendorHidRuntime.Enumerate()` plus `SyncReaders` for the collections, `SyncWmi()` for the subscriptions, and the sensor probe.

**Phase 1i: Head tracker** via `UpdateHeadTrackerDevice()`

One row while any head-tracking input on the Extras page's Head Tracking page is on (`HeadTrackingRuntime.AnyEnabled`), created through `HeadTrackerDevice.FromCurrentSettings()`. It is a synthetic `ISdlInputDevice` with six absolute axes, named Head Yaw / Pitch / Roll / X / Y / Z, fed by up to three inputs, each with its own toggle. The first is OpenTrack's "UDP over network" output, decoded from 48-byte datagrams by `HeadPose.TryDecodeOpenTrackUdp` on one receive thread bound to every IPv4 interface at the configured port. The second is the FreeTrack 2.0 `FT_SharedMem` mapping, polled from the read path with a changed `DataID` marking a new pose. The third is an OpenXR headset (#403), read on its own thread. The most recent pose drives the axes. UDP and FreeTrack carry the same pose from the same tracker, so interleaving them is harmless. With OpenXR on, the row also registers a left and a right controller row from the same session, and they retire with it.

A tracker that stops must not leave a stick pinned, so after `SilenceMs` (1000 ms) with no pose the axes return to center. The row itself stays online, which is what lets mappings be authored before the tracker is started.

The row is torn down on three conditions: every input going off, the user removing it or either OpenXR controller row from the Devices page (the NFC recreate pattern), and a config change, detected by comparing the device's `ConfigVersion` against `HeadTrackingRuntime.Version`. The next pass rebuilds it in the last two cases. The config check is how a port change, an input toggle, or a new OpenXR runtime choice takes effect without an app restart.

**Phase 1i2: Game telemetry** via `UpdateGameTelemetryDevice()` (#531, `InputManager.GameTelemetry.cs`)

One row while `GameTelemetryRuntime.Enabled` is on, created through `GameTelemetryDevice.FromCurrentSettings()`, the head tracker's rules throughout: retired with `NeutralizeMappedOutputsFor` when the switch goes off, recreated when the user removes it, and reopened when its `ConfigVersion` falls behind `GameTelemetryRuntime.Version`, which the switch, the port, the game, the custom format and the format list move. Before it binds, the row takes its port from the wheel lights' `TelemetryHub` (`YieldPort`) and gives it back when it closes. It opens even when the port is taken, so the status line can say so. `ShutdownGameTelemetryInputs` suppresses the phase. See [Game Telemetry Internals](game-telemetry-internals.md).

**Phase 1i3: Twitch Chat** via `UpdateTwitchChatDevice()` (#555, `InputManager.TwitchChat.cs`)

One row while `TwitchChatRuntime.Enabled` is on, created through `TwitchChatDevice.FromCurrentSettings()` and opened with no blocking I/O, since the chat connection runs on a task of its own. The poll thread runs the whole lifecycle, the Game Telemetry row's shape: off with nothing to retire, it reads three volatile fields and returns. The row retires with `NeutralizeMappedOutputsFor` when the switch goes off, when the user removes it from the Devices page (it comes back on the next pass), and when `ConfigVersion` falls behind `TwitchChatRuntime.Version`, which a channel change moves. Its buttons are the chat command words from `ChatCommandRegistry`, at stable indices, and viewers' commands press them. The registry raises `ButtonFreed` when a word is removed, and `SettingsService` clears what was mapped to that button (`FreedButtonCleanup.ForChatWord`). `ShutdownTwitchChatInputs` suppresses the phase. See [Twitch Chat Internals](twitch-chat-internals.md).

**Phase 1j: Logitech G-keys** via `UpdateLogitechGKeysDevice()` (#454)

One row while `LogitechGKeysRuntime.Enabled` is on. It opens even when the G-key SDK is absent, so the Devices list can say why the keys are quiet. The row is rebuilt when the user removes it, when `LogitechGKeysRuntime.Version` moves, and every 5 s while the SDK is not running. The poll thread runs the whole lifecycle, and `ShutdownLogitechGKeysInputs` suppresses the phase. See [Logitech G-Keys Internals](logitech-g-keys-internals.md).

**Phase 1m: Vendor rows** via `UpdatePeripheralRows()` (#494, `InputManager.PeripheralRows.cs`)

One row per vendor whose software stands behind it (`PeripheralRowWanted`): Razer Chroma while Razer Synapse is installed, Logitech LIGHTSYNC while G HUB or Logitech Gaming Software registers its LED engine, SteelSeries GG while GG is installed, and Razer Sensa while Razer's Sensa HD Haptics runtime (`RzInterHaptics.dll`) is found and this build can load the Interhaptics engine. The phase reads `PeripheralOutputs.Presence`, which the peripheral host fills from the registry, files and process names every 5 s, so the poll thread does no I/O here. Each row is a `PeripheralOutputRow` (`PeripheralOutputRow.cs`), a synthetic `ISdlInputDevice` with no inputs, a fixed path such as `razerchroma://local`, an id hashed from a fixed string, and the device type `PeripheralLighting` (40) or, for the Sensa row, `PeripheralHaptics` (41). A row opens through `FindOrCreateUserDevice`, `LoadFromExternalDevice` and `IsOnline = true`, retires when its software goes, and comes back on the next pass after the user removes it, the G-keys row's recreate pattern. `RetirePeripheralRow` stops the row's haptic level and releases its lighting claims, both keyed on the id because the record may already be gone, then marks the record offline and neutralizes its mapped outputs. `ShutdownPeripheralRows` suppresses the phase and retires every row.

The same phase opens the unit rows (`UpdatePeripheralUnitRows`). A unit row is a `PeripheralUnitRow`, the row of one lit device that no mouse or keyboard row reaches: a headset, a mousepad or a light strip that Windows lists as a HID LampArray. The peripheral host's link pass says which units those are (`PeripheralOutputs.UnitRows`), after a unit has gone unreached for 5 s, and the phase opens a row for each listed unit and retires a row whose unit left the list. The row's ids are hashed from the unit's family and its interface path, so the same device on the same port keeps its assignment across sessions.

**Phase 1n: TouchSense mice** via `UpdateTouchSenseMice(ref changed)`, which runs `SyncTouchSenseMice()` (#494, `InputManager.TouchSenseMice.cs`)

A Logitech iFeel mouse bound to WinUSB is no mouse to Windows any more, so it has no Raw Input row. A thread-pool task looks for the bound mice at most once a second (`TouchSenseBinding.FindBound`) and opens each one, since both calls block, and the poll thread registers the rows a sweep finished and takes a row whose channel closed offline. Each row is a `TouchSenseMouseDevice`, a mouse-type device that reads the mouse's input reports from its interrupt pipe on a thread of its own and carries the mouse's WinUSB interface path as its device path, which is how the peripheral host matches it to the unit that plays its rumble. The row joins "All Mice (Merged)" by itself, since the mouse sends no Raw Input record (`MergedInput`, see [Engine Library](engine-library.md)). A mouse whose open failed or whose channel closed is opened again 5 s later, and only once the channel it had before has closed, because WinUSB lets one handle open a device. A driver switch on the mouse's node holds the phase off that mouse until Windows has finished (`TouchSenseChannels.TryBeginOpen`). `ShutdownTouchSenseMice` suppresses the phase and retires every row.

**Phase 1o: Keyboards and mice bound to WinUSB** via `UpdateWinUsbKeyboards(ref changed)` (#549, `InputManager.WinUsbKeyboards.cs`)

A USB keyboard or mouse can be moved to Windows' inbox WinUSB driver from its Devices row (**Use Only in PadForge**, `VendorUsbDriverInstaller.OptInKind.Keyboard` and `Mouse`). Windows then stops typing or pointing with it, and PadForge reads its reports over WinUSB. The bound device has no Raw Input row, so this phase gives it one: a `WinUsbKeyboardDevice` or a `WinUsbMouseDevice`, under the id the takeover recorded (`KeyboardTakeovers`), which is the id its Raw Input row had, so slots, mappings and macros carry over. It feeds "All Keyboards (Merged)" or "All Mice (Merged)" too. The phase is the TouchSense phase's (1n): looking for the bound devices (`WinUsbKeyboardBinding.FindBound`) and opening one are blocking calls, so a worker (`SweepWinUsbKeyboards`) makes them on the sweep cadence of `TouchSenseSweepMs` and only while a takeover or an open row exists, and the poll thread registers the rows a sweep finished (`SyncWinUsbKeyboards`) and takes a row whose channel closed offline. A separate look every 5 s (`WinUsbOrphanLookMs`) finds a device left on PadForge's package with no takeover record. WinUSB lets one handle open a device, so a device opens again only after the channel it had before has closed, and every channel is listed in `TouchSenseChannels`, so a driver switch closes it first. A failed open waits `WinUsbKeyboardReopenMs` (`TouchSenseReopenMs`) and logs once. The keyboard stays in report protocol: `HidKeyboardReports` decodes the report descriptor as Linux's HID core builds its fields, and `HidMouseReports` decodes the mouse's. A pressed usage becomes a key index through `KbmHidKeyMap.TargetOf` on the foreground layout, once per press. The low-level hooks cannot tell keyboards apart, so a row PadForge's driver serves feeds neither the consume hook nor HidHide: `InputService.ServedByPadForgeDriver` skips it in `CollectSuppressedInputs` and in `AppliesHidHideFlag`. `ShutdownWinUsbKeyboards` suppresses the phase, waits for a sweep in the middle of an open, and closes every handle.

**Phase 2: Detect disconnected joystick devices (debounced)**

Iterates `_openedSdlInstanceIds`. Three signals suggest a device is gone: the row's `ud.Device` is null, `ud.Device.IsAttached` is false, or the SDL ID no longer appears in `SDL_GetJoysticks` (the belt-and-suspenders case for SDL keeping a stale `JoystickID` after the kernel device is gone, HIDMaestro#11).

Any one signal starts a countdown in `_sdlDisconnectCandidateSince`, and the device is marked offline only if the condition holds for the full `SdlDisconnectDebounceMs` window (2000 ms). That rides out the xinputhid slot-assignment transients a HIDMaestro virtual's creation induces on a coexisting physical Xbox, which resolve in tens to low hundreds of milliseconds, so the physical pad's SDL handle survives and its Devices-page preview keeps moving. A real unplug or pair-drop stays missing past the window and surfaces with only the debounce latency added.

One case skips the debounce: a device Step 2 already flipped offline (its `GetCurrentState` returned null on a detached handle) is finished off immediately, because detachment is permanent for a handle. Without that path `MarkDeviceOffline` became unreachable for real SDL unplugs once the detached-read guard shipped, so the handle leaked, the wheel-replug writer resets never ran, and per-slot output was never neutralized.

**Phase 2b-2c: Detect disconnected keyboards/mice**

```csharp
changed |= DetectDisconnectedHandles(_openedKeyboardHandles, keyboards);
changed |= DetectDisconnectedHandles(_openedMouseHandles, mice);
changed |= DetectDisconnectedHandles(_openedConsumerHandles, consumers);
```

The sweep runs inside the same Phase 1b/1c consume block, fed the cached background-enumeration arrays (`_cachedKeyboards` / `_cachedMice` / `_cachedConsumerControls`, read under `_rawInputCacheLock`), the latest background enumeration, or on the first pass the synchronous enumeration that primed the cache. It compares tracked handles against that set and marks a missing device offline, with one exception: while the Precision Touchpad reader is available, a missing mouse that is a touchpad's mouse row stays online and its wrapper is redirected to handle zero, because Windows then delivers the touchpad's synthetic mouse input with `hDevice` 0 (`StaysOnlineWhenHandleLeaves`, with `InputService.IsTouchpadMouseRow`). Any other mouse whose handle left was unplugged and goes offline.

### UserDevice Lookup Helpers

```csharp
private UserDevice FindFirstDeviceByInstanceGuid(Guid instanceGuid)
```
Manual loop under `SyncRoot` lock. It matches on `InstanceGuid` alone and returns the first row with that GUID, online or not, so the phases' `== null` checks detect a deleted row, not an offline one. Callers that need an online row test `IsOnline` themselves.

```csharp
private UserDevice FindOnlineDeviceBySdlInstanceId(uint sdlInstanceId)
```
Manual loop under `SyncRoot` lock. Only matches online devices with non-null `Device`.

```csharp
private UserDevice FindDeviceBySdlInstanceIdAnyState(uint sdlInstanceId)
```
The same loop without the online filter. Phase 2 uses it to finish off a device Step 2 already flipped offline, whose row still holds the dead SDL wrapper `MarkDeviceOffline` must dispose.

```csharp
internal UserDevice FindOrCreateUserDevice(Guid instanceGuid, Guid productGuid = default,
    HashSet<uint> livePresentSdlIds = null, string serialNumber = null, Guid pathGuid = default)
```

Resolution under `SyncRoot` lock:

1. **Flapped-unit rebind, hoisted above everything else.** A same-product, same-serial row still marked online whose claiming wrapper's SDL instance has left the present set is this same physical unit re-identifying inside the disconnect debounce. One physical device is never two present instances.
2. **Exact match** by InstanceGuid, subject to the same-serial twin gate: serial outranks device path in `BuildInstanceGuid`, so two units reporting an identical serial string build the same InstanceGuid. An exact-GUID row counts as a live twin's row only while its claiming wrapper's SDL instance is still present, which keeps the second unit from stealing the first one's row and disposing its live wrapper.
3. **Twin resolution**: when the exact row belongs to a live same-serial twin, the resolver adopts an offline same-product row with a non-empty InstanceGuid and keeps that row's identity. With no such row it adds a row with a fresh session GUID and the ProductGuid stamped. Neither path migrates settings.
4. **Path-key match** (#562): `pathGuid`, the identity the wrapper built from its device path before the device reported a serial (`SdlDeviceWrapper.PathInstanceGuid`). An offline row stored under that GUID takes the serial-built identity, with its settings migrated like the fallback's. A Wii Remote on a Mayflash DolphinBar had no serial until the SDL fork gave it one, so its row is keyed by the bar slot's path, and the first time the remote arrives with a serial it takes the offline row of the slot it sits in rather than the first offline row of its model
5. **Fallback match**: offline device with the same ProductGuid (a Bluetooth controller reconnecting on a new device path), for a device that has no assignment of its own. A profile from another PC can assign a controller before this PC meets it, since one with a serial has the same identity on every PC, and such a controller takes no other place. Restamps the row with the new InstanceGuid, moves every `UserSetting` row linked to the old GUID (one per slot) through `MigrateUserSettingGuid`, dropping a row that would duplicate an existing (new GUID, slot) pair, and queues the pair in `PendingDeviceGuidMigrations` so the UI thread re-keys device-pinned mapping rows, activator legs, menu entries, and per-pad slot configs.
6. **Create new**: first gives a device without an assignment the ones that a profile from another PC left under an identity this PC never had (`TakeForeignAssignment`), then adds a new `UserDevice` to `devices.Items` with `HomeOfferPending` set, since PadForge meets the device for the first time and Home owes it its offer (#574). A twin from step 3 that has a product identity gets the flag too. A row a settings file brings, or one an adoption re-keys, is a device already known and gets none.

`livePresentSdlIds`, `serialNumber` and `pathGuid` are supplied by the SDL sweep only. Every other caller omits both. Callers that pass a ProductGuid get exact, then product, then create. The Raw Input, touchpad, and tablet lanes pass none and get exact, then create.

```csharp
private void MarkDeviceOffline(UserDevice ud)
```

Detaches gyro-tilt gravity, logs `DEV -`, stops rumble (best effort), and disposes the device wrapper (best effort). It then clears the per-device write caches keyed on `DevicePath` (applied wheel settings, LEDs, and wheel FFB, plus the Logitech, Thrustmaster, wheel-centering and raw HID writer state) so a replug re-applies them. The row's own centering state (`ud.Centering.Reset()`) starts over too, since a wheel that comes back holds none of the centering it was sent (#588). Next it runs `NeutralizeMappedOutputsFor`, which calls `ud.ClearRuntimeState()` (`IsOnline = false`, and `Device`, `InputState`, `OldInputState`, and `ForceFeedbackState` nulled), resets the device's trackball momentum and voice pulses, and puts every output state of every linked `UserSetting` at rest (`NeutralizeOutputStates`): the gamepad, raw-mapped, Motion row, pressure, keyboard and mouse, VR and touchpad states, and the Extended raw and MIDI states in fresh arrays of the same shape at their rest values (a trigger slot at its minimum, a hat at -1, a MIDI CC at 64), so a device that drops off a slot another device keeps active leaves no held button, mouse button or note behind. Step 3's removed-device branch runs the same reset. Last, it invalidates the Xbox impulse writer's cached targets.

### External Device Registration

```csharp
public void RegisterExternalDevice(WebControllerDevice device)
public void RegisterPeerDevice(RemotePeerDevice device)
public void RegisterOverlayDevice(TouchpadOverlayDevice device)
public void UnregisterExternalDevice(Guid instanceGuid)
public void RegisterProgramDevice(ProgramDevice device)
public void UnregisterProgramDevice(ProgramDevice device)
public void RegisterTouchControllerDevice(TouchControllerDevice device)
public void UnregisterTouchControllerDevice(TouchControllerDevice device)
```

`InputService` calls `RegisterExternalDevice` from `WebControllerServer.DeviceConnected`, for a phone on the Web Controller and for the controller of a device that watches over Remote Play. The method subscribes to the web pad's `CapabilitiesChanged`. `RegisterPeerDevice` registers a Remote Link peer's shared controller (#138), and `RegisterOverlayDevice` the touchpad overlay. `UnregisterExternalDevice` handles `WebControllerServer.DeviceDisconnected`, a Remote Link peer's disconnect, and removal of the touchpad overlay device. Row lookups run under `UserDevices.SyncRoot`, except the capability-unsubscribe lookup, and `MarkDeviceOffline` runs outside the lock. `RegisterProgramDevice` (`InputManager.Automation.cs`) registers a device a program added (#600), and `RegisterTouchControllerDevice` (`InputManager.TouchController.cs`) the Touch Controller's device (#599). Both find and load the row under the device list's lock, so a settings reload on the window thread sees it either before the find or loaded and online, and both reload a row already online in place when the device's shape changes.

### Supporting Collection Classes

```csharp
public class DeviceCollection
{
    public DeviceList Items { get; }      // List<UserDevice> that counts its changes (Version)
    public object SyncRoot { get; }
}

public class SettingsCollection
{
    public SettingList Items { get; }      // List<UserSetting> that raises UserSetting.AssignmentNotice on each change
    public object SyncRoot { get; }
    public int Count { get; }                                          // Locking
    public List<UserSetting> FindByPadIndex(int padIndex)              // Locking, allocates
    public int FindByInstanceGuid(Guid instanceGuid, UserSetting[] buffer)  // Locking, non-allocating, skips MapTo < 0
    public int FindByPadIndex(int padIndex, UserSetting[] buffer)           // Locking, non-allocating
}
```

`DeviceList` counts each change to which records it holds (`Version`), so a reader that keeps a record it found asks the list again only once the count moved, with no lock taken to learn that. A change made through a `List` or `IList` reference to it is not counted. `SettingList` raises `UserSetting.AssignmentNotice` on each change to which records it holds, under the same rule, and assigning a new `SettingsManager.UserSettings` raises it too.

**Hot-path optimization:** Non-allocating overloads fill pre-allocated buffers, stop at `buffer.Length`, and return a count. The poll thread uses them every cycle in Steps 2, 4, and 5 and the motion-snapshot pass, one call per online device or created slot, to avoid GC pressure. `Count` sizes the buffers. The allocating overload exists for UI-thread use where convenience matters more.

### SettingsManager Partial

Declared in this file:

```csharp
public static partial class SettingsManager
{
    public static DeviceCollection UserDevices { get; set; }
    public static SettingsCollection UserSettings { get; set; }
}
```

---

## Step 2: UpdateInputStates

**File:** `InputManager.Step2.UpdateInputStates.cs`

Reads current input state from the online devices whose reads are not paused and applies force feedback (rumble). Runs even in idle mode so the Devices page raw input preview works.

### Method Signature

```csharp
private void UpdateInputStates()
```

**Called by:** `PollingLoop(int generation, int pollRun)`, every active cycle and every idle pass (about 20 Hz). It does not run while focus suspension holds the loop (`SuspendWhenBackground` on and PadForge not in the foreground).

**Thread safety:** Snapshots online devices under `SyncRoot`, then iterates without the lock. `ud.InputState` is swapped via atomic reference assignment.

**Error handling:** Per-device try/catch. An exception raises an error (`RaiseDeviceError`) and the loop moves to the next device. A null state from the reader, or a device with no handle, marks the device offline. SDL returning null is treated as disconnection. A linked PC's device and a Sony headset read nothing once their reports stop for seconds, though they are still connected, so such a device also lets go of what it held in its controllers (`NeutralizeOutputStates`) and is back with its next report.

### Algorithm

Once per tick, before the device loop: `BeginTravelReadPass` opens the pass's frame for the Mouse Travel inputs (#600), and when `AudioBassDetector` is set, it is decayed and handed its settings (see the audio bass rumble notes under [Force Feedback](#force-feedback)). Then `ComputeFinalVibrationStates()` fills `FinalVibrationStates` and `SelectedDeviceVibrationStates` for every created slot, the post-mix, post-gain feeds that the combined Joy-Con pair's tone sink and the Rumble & Haptics section's Motor Activity meter read. `UpdateReadGate(devices)` then keeps the read pause in step with the configuration (see [Reads that pause](#reads-that-pause-while-nothing-reads-the-device)).

1. **Snapshot online devices** into `_deviceSnapshotBuffer` under `SyncRoot` lock:
   ```csharp
   lock (SettingsManager.UserDevices.SyncRoot)
   {
       PruneGyroTiltGravity(devices);
       PruneGyroSimulation(devices);
       if (_deviceSnapshotBuffer.Length < devices.Count)
           _deviceSnapshotBuffer = new UserDevice[devices.Count];
       snapshotCount = 0;
       int online = 0;
       _pausedMice.Clear();
       for (int i = 0; i < devices.Count; i++)
       {
           // Online devices, plus one that answers again after a silence:
           // an attached Remote Link peer or a Sony headset
           if (devices[i].IsOnline || AnswersAfterSilence(devices[i].Device))
           {
               online++;
               if (!ReadPaused(devices[i]))
                   _deviceSnapshotBuffer[snapshotCount++] = devices[i];
               else if (devices[i].Device is SdlMouseWrapper or TouchpadMouseDevice)
                   _pausedMice.Add(devices[i]);
           }
       }
       _readGateOnline = online;
   }
   ```
   Outside the lock, each paused mouse's counts are dropped (`DrainPausedMouse`), and a touchpad mouse whose capture stopped is read instead. Then the programs' holds and claims step for the pass (`ControlHolds.BeginPass`, #600) and the program marks start (`BeginProgramMarks`).

2. **For each device in the snapshot** (outside lock):
   a. Save previous state for change detection:
      ```csharp
      ud.OldInputState = ud.InputState;
      ```
   b. Read new state. Two code paths:
      ```csharp
      if (ud.IsTouchpad && ud.Device == null && _ptpReader != null && _ptpReader.IsAvailable)
      {
          // Windows Precision Touchpad, no SDL wrapper. Pooled per-device
          // state pair, no per-tick allocation.
          newState = ud.PtpStatePool.Next();
          if (ud.InstanceGuid == PtpMergedGuid)
              _ptpReader.ReadInto(newState);
          else
          {
              IntPtr ptpHandle = FindPtpHandle(ud.InstanceGuid);
              if (ptpHandle != IntPtr.Zero)
                  _ptpReader.ReadInto(ptpHandle, newState);
          }
      }
      else if (ud.Device != null)
      {
          // SDL gamepad / joystick / keyboard / mouse / overlay / web client.
          newState = ud.Device.GetCurrentState(ud.ForceRawJoystickMode);
          // A Bliss-Box port's pressure and native arrows ride its own state (#469).
          if (newState != null && BlissBoxProtocol.IsPort(ud.VendorId, ud.ProdId))
              BlissBoxRuntime.Merge(ud, newState);
      }
      ```
      While a problem recording runs, the wrapper read is timed and named in it, and one that throws or hangs is recorded (#600).
      For SDL devices, `ForceRawJoystickMode` uses `SDL_GetJoystickAxis`/`SDL_GetJoystickButton` instead of `SDL_GetGamepadSnapshot`, bypassing SDL's gamecontrollerdb remapping. Used for devices like DS3 via DsHidMini SDF where the gamepad API drops buttons.
      For PTP devices, `_ptpReader.ReadInto` allocates `state.Touchpads[0]` if absent and copies the last committed frame. See [Engine Library](engine-library.md#precisiontouchpadreader) for the reader's tip-switch, multi-report frame assembly, and HID-contact-id-stable slot assignment.
   b2. **On-Screen Keyboard mask** (#566): `var rawState = newState`, then `newState = OnScreenKeyboardFilter(ud, newState)` while any device is masked (`_oskMasks.Count > 0`). A controller that drives an open keyboard menu reads at rest for everything downstream of this line. See [On-Screen Keyboard mask](#on-screen-keyboard-mask-566)
   b3. **Program holds and marks** (#600): `newState = ControlHolds.Apply(ud.InstanceGuid, newState)` lays a program's holds over what the mappings read, and `NoteProgramMarks(ud, rawState)` notes what of the state a program fed
   c. **Atomic reference swap**: `ud.ReadInputState = rawState` (the device's own state, for whoever follows it) and `ud.InputState = newState` (thread-safe for UI readers)
   d. Increment `ud.InputStateSeq`, hand a problem recording the device's own state (`RecordInput(ud, rawState)`), hand a Flydigi Apex pad's session the device's real state (`FlydigiApexService.OnPolled(ud, rawState)`, #586: its triggers' real positions, which a bow, a zone curve and the Apex 6 Pro's renderer follow), hand the grips of a 2026 Steam Controller its triggers' positions the same way (`HapticToneService.OnPolled(ud, rawState)`, #381), then run `UpdateGyroTiltGravity(ud, inputDevice, newState, timestamp)`, which updates the device's per-slot gyro-tilt gravity estimate, and `UpdateGyroSimulation`, the DualShock 3's Pitch and Roll Simulation estimate (#474)
   e. **Tick the disconnect lanes**: `UpdateIdleDisconnect(ud, rawState)` runs the #162 idle countdown and, inside it, the #372 Quick Charge edge (both below)
   f. **Drive the gesture engines**: `UpdateGestureContexts(ud, newState)` ticks the per-(slot, device, padIdx) touchpad recognizer for every slot the device is assigned to (see [Touchpad](../features/touchpad.md) for the per-slot fan-out semantics), and, whatever the gesture switch says, the swipe-haptic ticks (`UpdateSwipeHaptics`, #219) and Click Haptics (`UpdateClickHaptics`, #622: one click to the device's haptic lane when the pad goes down and again when it comes up, after `ClickHapticsEvaluator`'s debounce). A device that goes offline drops its click and swipe haptic state (`ForgetTouchpadHaptics`), so they seed again on its return, then `UpdateMouseGestureContexts(ud, newState)` runs the mouse-gesture recognizer (#200), the sibling lane for mouse-class devices.
   g. **Tick the menu runtime**: `UpdateMenuContexts(ud, newState, rawState)` advances the per-(slot, device, menu) hover-commit state for every slot the device is assigned to. Unlike the touchpad walk it is not gated on the device having touchpads, because sticks host menus too. Fired items are read back through `SourceCoercion.MenuItemFiredProvider` by mapping rows, shift activators, and macro descriptor triggers. A commit a menu makes with its own named layer gate closed, the layer having just ended, is recorded with that layer for the length of its pulse, so the departed layer's rows and macros, and the activators it hosts, still read it (see [Shift Layer Activators](#shift-layer-activators-and-the-cycle-cursor)). An Open Menu cell that fires opens its menu in the same poll (`OpensAnotherMenu`, see [Open Menu](#open-menu)).
   g2. **Step the two-stage pulls** (#561): `BoundedReads.StepPulls(ud.InstanceGuid, ud.InstanceGuidString, newState, now)` advances the hip fire and hair trigger state each trigger keeps, once per device per poll and before any row or macro reads, so a pull sees every release whether or not anything reads it this tick. It also advances the device's poll count, which the Steam hold-back latches compare against. See [Bounded reads](#bounded-reads-561)
   h. **Mark Web Menus presses** (#471): for a Web Menus phone (`WebControllerDevice.IsMenuSurface`), `UpdateMenuDirectPresses(ud, web)` reads the phone's held tiles through `ReadMenuPresses`, which keeps a released tile until `MenuEvaluator.CommitPulseMs` (100 ms) after its press so a quick tap still fires. The press stamp and the time it is weighed against both come from `MenuClock`, the menu runtime's one clock. It marks each tile whose press passes every gate: the phone is assigned to the slot, the menu passes `IsWebMenuFireable` (enabled, Touch Grid, **Show on Web Controller**, scoped to any device or to this phone), the cell is inside `min(CellCount, 64)`, `IsMenuLayerOpen` holds (Any Layer and Base always, a named layer only while it is the engaged one), and no runtime clear voided the press. The marks live in `MenuDirectPresses`, one 64-bit mask per (slot, device, menu) with the tick it was set and the newest press number. Each mask is rebuilt off to the side and written once, so a reader on another thread never sees one halfway. `IsMenuItemFired` and `IsMenuItemFiredByUnrestricted` read them beside the hover contexts, so direct bindings, mapping rows, shift activators and macro descriptor triggers all answer a tap, and the overlay's first-engaged ownership never sees one. A menu scoped to a phone answers every pass on the slot, since only that phone can press it. Every runtime clear that drops menu state drops the marks too, and voids the presses they held (`_voidedDirectPressSeq`): the phone keeps reporting a held tile, and a hover needs a fresh gesture after a clear, so a tile held through a profile switch stays unfired until it is pressed again. A press that has just begun on an Open Menu tile opens its menu on the PC (`OpenMenusFromPhone`), unless the phone shows that menu as a page itself, which it then turns to. A phone hosts no menu: `UpdateMenuContexts` returns at once for a menu surface, whose axes rest at zero.
   i. Call `WriteFeedback(ud)`, which runs `ApplyForceFeedback(ud)` and, while a problem recording runs, times the call in it. Apply rumble to the physical device.

After the device loop, a reader off the poll thread that waited for a device this pass resumed is let go (`ReleasePausedReads`, `ReleaseSuspendedRead`), the bench count of quiet passes takes the pass (`PADFORGE_DIAG`), and the automation watcher (`AutomationPass`, #600) hears the devices read on the pass. It only queues events and is null while no program follows anything.

### On-Screen Keyboard mask (#566)

**File:** `InputManager.OnScreenKeyboard.cs`

A keyboard menu is a menu of the Keyboard style on a slot. While it is open it owns the keyboard, and the controllers that drive it drive only the keyboard. The mask does this in Step 2, with no gate in Step 3, the macro pass or any other menu: `OnScreenKeyboardFilter` returns, for a masked device, a copy of its state from a pooled pair (`OskMask.Pool`) in which everything reads at rest, and every later consumer (mappings, macros, other menus, touchpad gestures, layer holds, in every slot the device feeds) reads that copy. The device's real state goes to the keyboard menus and the idle timer (`rawState`).

- **Who is masked.** `UpdateMenuContexts` hands each keyboard menu to `NoteKeyboardMenu` with the device's real state, without building cells or an overlay. `OpenKeyboard` takes the devices that drove the opening menu on that poll (`OskMask.Owned`), `TrackOwned` adds a device that starts driving the owner menu while it is open, and the keyboard closes when the last owned device goes offline. A mask whose device Step 2 has not read for `OskStaleMs` (300 ms) is dropped (`DropStaleMasks`).
- **At rest** (`HoldAtRest`). Buttons clear and hats go to -1. A gamepad's sticks go to center (32768) and its triggers to 0, a mouse's motion lanes to center. Any other axis or slider (a flight stick's twist, a wheel's pedal) has no rest PadForge can name, so it holds the value it had when the keyboard took the device (`TakeRest`). MIDI notes release, pitch bend recenters and controllers stay where they were. Analog keys release, gyro zeroes, and touch, capacitive sensing, NFC, IR and mouse deltas clear.
- **After the close.** The mask stays on a device that held an input at that moment: each such input reads at rest until it is let go, so the input that closed the keyboard never reaches a game (`KeepHeldSilent`). A trigger counts as let go under a tenth of its travel (`OskTriggerRest`), a centered axis within a quarter of its travel (`OskCenteredRest`). The mask goes once nothing it kept is held.
- **One poll late.** The mask reaches Step 3 one poll after the open, so a layer whose activator was the opening input ends because the keyboard held that activator at rest. A layer that ends within `OskLayerSettleMs` (100 ms) of the open is read that way, and the keyboard then stays open until it is closed another way.

The dispatch half runs after the macro pass: `TickOnScreenKeyboard` (see [Step 4b](#on-screen-keyboard-dispatch-566)). See [On-Screen Keyboard Internals](on-screen-keyboard-internals.md) for the engine, the layouts and the predictor.

### Pointer and Mouse-Sensor Reads

**File:** `PadForge.Engine/Common/SdlDeviceWrapper.cs`

The Wii IR pointer, right-Joy-Con NIR camera scalar, and Joy-Con 2 optical mouse ride dedicated raw joystick axes that SDL's gamepad mapping does not surface. `SdlDeviceWrapper.GetCurrentState` reads them joystick-direct after the gamepad-or-joystick state is built, each gated on a capability flag:

| Source | Reader | Axes | Populates |
|---|---|---|---|
| Wii IR pointer (#146) | `ReadIrPointer` (the step in `StepIrPointer`, the midpoint in `ComputeIrAim`) | 6-9 (two sensor-bar dots) | `CustomInputState.Ir`: `Ir.X` / `Ir.Y` in `[-1, +1]`, `Ir.Detected`, `Ir.Calibrated` |
| Right Joy-Con IR brightness (#151) | `ReadJoyConIr` | 6 (MCU average intensity) | `CustomInputState.JoyConIrIntensity` |
| Joy-Con 2 mouse (#154) | `ReadJoyCon2Mouse` | 6/7 (16-bit position counters) | `CustomInputState.JoyCon2MouseDX` / `DY` |
| WingMan Warrior spin dial (hifihedgehog/SDL#33) | `ReadSpinDial` | Ball 0, not an axis: `SDL_GetJoystickBall` returns the counts since the last read and clears them | `CustomInputState.JoyCon2MouseDX`, unscaled |
| Switch 2 magnetometer (#271 item 5) | `ReadSwitch2Magnetometer` | Three axes after the mouse pair (8-10), or 6-8 when the device has no mouse pair | Wrapper-local fields only, deliberately not `CustomInputState` |
| NFC tag reader (#241) | `ReadNfcTag` (`NfcPulseMs`) | Gamepad-layer, not an axis | `CustomInputState.NfcTag[]`, gated on `NfcArmedProvider` so the MCU stays off until a slot arms an NFC trigger. A held tag streams present, and the button releases `NfcPulseMs` (175 ms) after removal so a single-poll gap smooths into one clean momentary edge |

`ReadIrPointer` averages the two detected dots, mirrors X (not Y), and normalizes the 1024x768 camera frame to the stick range. It then corrects that midpoint for the remote's roll, a port of Touchmote's `pointer_considerRotation`, latches a press of the remote's B for the light-gun calibration screen, and maps the aim through the remote's calibration window when it has one, marking it `Ir.Calibrated` ([Wii Controllers Internals](wii-controllers-internals.md#twist-compensation)). The IR Pointer card's tuning (sensor-bar offset, smoothing) is applied later at the slot-scoped `SourceCoercion.ReadTunedIrPointer`, not here, because one remote can feed several slots. `ReadJoyCon2Mouse` turns the absolute 16-bit counters into signed per-poll deltas with wraparound, priming its previous value on the first poll so connect emits no spurious jump. All three fields are per device, so two remotes or Joy-Cons on one slot stay independent.

### Device Object Enumeration

```csharp
public DeviceObjectItem[] GetDeviceObjects()
```

Returns the list of axes, buttons, and POVs exposed by the device for mapping UI. Uses `Math.Max(NumButtons, RawButtonCount)` to include raw buttons beyond the standardized gamepad surface. For SDL-recognized gamepads `NumButtons` is 22, so positions 0–21 carry gamepad names (A through Guide, Misc 1, the four paddles, Touchpad, Misc 2–6), each gated on `SDL_GamepadHasButton` so a pad without paddles never lists them. Raw passthrough buttons at 22 and above are labeled "Button N", and a raw index the gamepad mapping already consumes is skipped so it is not listed twice. This ensures devices like DS3 via DsHidMini SDF that report more raw buttons than the gamepad mapping consumes have all buttons available for mapping.

### Force Feedback

```csharp
private void ApplyForceFeedback(UserDevice ud)
```

Applies rumble to a physical device based on vibration data from games via HIDMaestro.

**Pre-conditions:**
- `ud.ForceFeedbackState != null` (device has FFB tracking). A pad whose rumble SDL found only after the open (`SdlDeviceWrapper.TakeLateRumbleCapability`) had none when it was loaded, so `ApplyForceFeedback` makes its cache on the poll thread (`NeedsARumbleCache`). A haptic mouse, keyboard or the Razer Sensa row (#494) reports no SDL rumble, so loading it makes no cache. `ApplyForceFeedback` (`InputManager.Step2.UpdateInputStates.cs`) makes one on the poll thread when `PeripheralOutputs.TakesHaptics(ud)` holds, and zeroes the row's stored level first, since a new cache starts from zero. A Novint Falcon row (#521) reports no SDL rumble either and gets its cache the same way, without the stop, since its haptic thread renders the force each pass hands it
- `OutputsQuiesced` is false (the abnormal-exit quiesce, discussion #179)
- Xbox One+ impulse pads, the Padix PSX/USB converter, a Bliss-Box port, a haptic peripheral and a Novint Falcon need `ud.Device != null`. Vendor wheels and pedals need no device handle. Every other device needs `ud.Device != null` and `HasRumble || HasHaptic`

Ahead of the slot lookup, `ud.Device?.RenewHeldRumble()` asks SDL again for a level the device holds before SDL's 65.5 s cap on one rumble call ends it, whoever set it: this pass, a Remote Link peer's relayed frame or a Bliss-Box hand-back (#572).

A device with no slot left takes a separate branch: it gets one final zero on the tick its last slot goes (#402), unless a Remote Link peer holds its output. A Flydigi Apex pad with no slot lets its triggers and its session's rumble go once (`FlydigiApexService.Unassigned`, #586). A native wheel left at a force is stopped through `StopNativeWheel`, which also clears its centering (#588).

**Multi-slot vibration combination:**

A physical device can map to multiple VC slots. Each slot's vibration runs through this device's own chain for that slot, and the results combine via `max()` per motor:

```csharp
int slotCount = settings.FindByInstanceGuid(ud.InstanceGuid, _instanceGuidBuffer);
for (int i = 0; i < slotCount; i++)
{
    var us = _instanceGuidBuffer[i];
    int padIndex = us.MapTo;
    // skipped when TestRumbleTargetGuid[padIndex] names another device
    var raw = VibrationStates[padIndex];
    raw = WithPersonaHaptics(padIndex, ud.InstanceGuid, raw, _personaHapticScratch, hapticNow); // haptics played as audio (#522)
    var devicePs = us.GetPadSetting();
    var withMacro = ResolveUserRumble(padIndex, devicePs, raw, _macroRumbleScratch, ...); // macro + steering-angle rumble
    var effective = ConstantForceEvaluator.Resolve(withMacro, devicePs, _constantForceScratch);
    effective = ConstantTriggerForceEvaluator.Resolve(effective, devicePs, _constantTriggerForceScratch);
    ScaleRumbleForDevice(effective.LeftMotorSpeed, effective.RightMotorSpeed,
        devicePs, out ushort scaledL, out ushort scaledR);
    // trigger routing (#102), then:
    if (scaledL > combinedL) combinedL = scaledL;
    if (scaledR > combinedR) combinedR = scaledR;
    // trigger motors: scaled impulse, routed, steering pulse, AT translation, all max()
}
```

The trigger-motor channel max-combines four inputs per slot: the scaled impulse motors, the [routed](#trigger-rumble-routing) main-motor amplitude, the steering at-lock pulse (#94, injected unscaled), and the #271 adaptive-trigger-to-impulse translation when the device has trigger motors and `AtVibrationToImpulseEnabled` is on.

**Persona haptics (discussion #522):** a game that plays a DualSense's haptics through a composite persona's audio (DualSense (PS5): Full, DualSense Edge (PS5): Full) leaves the rumble bits clear, so the slot's `VibrationStates` entry reads 0. `WithPersonaHaptics` (`InputManager.Step5.VirtualDevices.cs`) layers the slot's haptic level onto that entry under `max()`, ahead of macro rumble. The level comes from `PersonaHapticLevel`: the haptic channels' loudness on the persona feed, the left channel on the left motor and the right on the right, and 0 once it is more than 100 ms old. Constant force therefore rests while the haptics play, and this device's gain, strengths and swap apply to them. The entry passes through unchanged for a device that plays the haptic track itself (`PersonaHapticRumble.TakesRumble`): one whose persona haptic ring the USB shaper or the Bluetooth tick polled within the last 500 ms, or a Steam or Switch pad whose haptic-tone sink plays the slot's persona haptics. A DualShock 4 plays PadForge's own bytes while the DualSense mirror holds a game's rumble release, every rumble bit clear (`Ds4EffectSynthesizer`), so the haptics reach it from the release on, under the release's enable bit. The meters, the Sony dispatcher's main-motor and trigger providers, the keepalive below and its change detection, the Bass Shakers lane, the haptic mirror's Rumble gate and the Raw bars of the Rumble & Haptics section's Motor Activity meter take the same level. `PersonaHapticRumbleTests.EveryReaderOfASlotsRumble_TakesThePersonaHaptics` fails on a new reader of `VibrationStates` that skips it.

**TestRumbleTargetGuid:** When non-empty, only the device with that GUID receives rumble for the slot. Set by the controller page's Test Rumble and impulse-trigger test buttons (for the selected device) and by the Devices page's Identify buzz (#293), so a test reaches one device without rumbling the others on the slot. The **Test** button on the Left Motor and Right Motor rows of the Rumble & Haptics section clears it and rumbles that motor on every device on the slot.

**Audio bass rumble combination:**

Two parts, on two cadences. Once per tick at the top of `UpdateInputStates`, when `AudioBassDetector` is set:
1. Calls `detector.DecayIfSilent()` to apply the decay curve when no audio is playing
2. `ApplyDetectorSettingsForTick` pushes sensitivity and cutoff Hz from the first audio-enabled PadSetting found, scanning slots in order and checking each slot's selected device first (main and trigger filter chains are walked separately)

Then per device inside `ScaleRumbleForDevice`, gated on that device's own `ps.AudioRumbleEnabled == "1"`:
3. Scales `detector.MotorValue` by `AudioRumbleLeftMotor` / `AudioRumbleRightMotor` percentages
4. Combines with game vibration via `max()`. Audio rumble fills gaps without overriding native game FFB

`ScaleRumbleForDevice` only consumes `MotorValue`. Calling `DecayIfSilent` or the setters there would multiply the decay rate across devices and race the WASAPI callback.

**Output:** `ApplyForceFeedback(ud)` early-routes by source-pad VID/PID before any SDL call. Sony pads (DualShock 4 / DualSense) get skipped here entirely. `UserEffectsDispatcher` writes the Sony effect packet (rumble, lightbar, adaptive triggers, mic LED) on its own 33 ms per-slot timer, and `ApplyForceFeedback` never sends these pads SDL rumble. On a slot running a virtual DualSense, `DualSensePassthroughDispatcher` also forwards the effects in the game's own reports (USB 0x02, Bluetooth 0x31 in either of its framings, and the state packet in Bluetooth 0x32 to 0x39) to the physical DualSense, and the dispatcher zeroes its rumble bytes for that pad while the game drives rumble. Xbox One+ pads (Xbox One / Elite / Series, and a pad that presents as one, such as a DualShock 3 on DsHidMini's XInput mode at 045E:02FF) are diverted to `XboxImpulseHidWriter.Write`, which scales each motor to 0..100 (value / 655) and writes one 9-byte report (`03 0F LT RT LM RM FF 00 EB`) with `WriteFile` to the XUSB interface OpenXInput serves the pad's XInput slot from (`XInputSlotIdentity`, #583). Two pads of one vendor and product id each get their own rumble: the writer writes nothing to an interface of another id, and checks a kept handle against the slot's interface and generation on every write. An OpenXInput busy answer refuses the write without the cooldown, and the next frame asks again. The position walk over Windows' XUSB list stays only for a process running Microsoft's xinput1_4.dll, which has no identity call. A pad whose interface lookup, open or write fails waits 1 s (`FailedRetryCooldownMs`) before the next try, because Step 2 re-arms a refused write every frame (`MarkDirectWriteFailed`) and each try ran the XUSB interface sweep. The engine's stop, the final zero after an unassignment and Identify pass `force` and try at once. SDL rumble is also skipped on this family, so SDL's stop never reaches these pads: the engine's stop and the crash quiesce send a pad left at a level a zero through the same writer (`StopAllForceFeedback`). The Padix PSX/USB converter (#440) gets the same sole-writer treatment through `PadixConverterRawHidWriter`: a 9-byte report whose byte 1 switches the small motor and byte 2 sets the big motor's level (0, or `0x7F` plus half the level). Logitech, Fanatec, and Thrustmaster wheels and pedals (gated by `IsLogitechWheel` / `IsFanatecWheel` / `IsThrustmasterWheel` / `IsFanatecPedal`) are diverted to their native vendor writers, which re-encode the decoded force into each vendor's own HID protocol and drive rotation range, auto-center, and RPM LEDs. See [Wheel Force Feedback Internals](wheel-ffb-internals.md). A Flydigi Apex pad whose session plays rumble takes the combined motors through `FlydigiApexService.TakeRumble` and skips SDL rumble (#586). A 2026 Steam Controller takes the ordinary SDL path, and `SdlDeviceWrapper` hands the level to the pad's sample stream in place of SDL while the stream plays its rumble (`GiveRumbleTo`, #381). A haptic mouse, keyboard or the Razer Sensa row is a sole writer too, the Bliss-Box shape: Step 2 records its level and a peripheral backend plays it (see [Peripheral Outputs](#peripheral-outputs-494)).

A Remote Link `peer://` device (#138) ships its combined vibration, or the semantic wheel frame for a vendor wheel, to the PC that owns it instead of writing locally. A local write is skipped when the device's `OutputSync` gate is contended or a remote peer holds the device's output lease.

Everything else falls through to the standard scratch-vibration handoff:
```csharp
ud.ForceFeedbackState.SetDeviceForces(ud, ud.Device, firstPadSetting, _combinedVibration);
```

`ForceFeedbackState.SetDeviceForces` then picks `SDL_RumbleJoystick` (with `uint.MaxValue` duration + change-detection) for the scalar-rumble path, or SDL haptic effects (LeftRight > Sine > Constant) when the device has an open haptic handle. PadForge opens one for every SDL haptic device except a rumble-capable pad whose haptic interface offers LeftRight. A device with trigger motors also gets `SDL_RumbleGamepadTriggers`, and a device without them can fold the trigger channels into its body motors (`TriggerRumbleFold`). The directional-haptic branch handles HID PID joysticks / wheels.

**Sony dispatcher keepalive:** Step 2 also walks the created slots to keep each Sony `UserEffectsDispatcher`'s 33 ms timer running while anything needs its per-tick write: game or test rumble (main or impulse-trigger motors), an active macro rumble or trigger rumble override, a steering at-lock trigger pulse (#94), a live touchpad swipe-haptic burst (`TouchpadPulseService.IsSlotActive(padIndex)`, #219), steering-angle rumble with a nonzero steering frame, a steering at-lock trigger resistance whose force changed within the last 100 ms (`SteeringResistanceHoldMs`) on a slot whose DualSense or Flydigi pad shows it, audio rumble on the motors or the triggers, an enabled constant force or constant trigger force with a nonzero value, or [persona haptics](#force-feedback) that a pad the dispatcher writes takes as rumble (`SonyPadTakesPersonaHaptics`: a DualShock 4, or a DualSense whose haptic route is down). A DualSense playing the haptics itself wakes nothing. The pass also writes `_sonyPersonaHapticSlots`, the bit per slot that `SlotRawRumbleProvider`'s change detection reads the level through. Config facts come from a snapshot refreshed every 250 ms (`RefreshSonyPokeCfg`). A second pass pokes each slot with the OR across its share group, the slots that have one Sony pad or one Flydigi Apex together, so the owner slot of a pad on several slots keeps writing while any of them needs it. The swipe-haptic poke matters on an otherwise idle slot: the burst rides the dispatcher's rumble bytes, so a parked timer would silently drop it.

### Wheel Centering (#588)

A force feedback wheel's **Centering** card has two modes. Spring mode is the single centering spring PadForge always sent. Vehicle mode adds the torque a car's steering puts on the rim at its speed and grip, from the steering feel model of Balachandran and Gerdes, for one of five cars. Step 2 computes it per wheel in `ApplyForceFeedback`, and the wheel runs the spring, damper and friction itself.

- **Which devices.** A Logitech, Fanatec or Thrustmaster wheel (not a Fanatec pedal), or a generic wheel SDL drives whose effects allow it (`ForceFeedbackState.IsGenericWheelVehicleCapable`). Centering runs only while the device is assigned to a created, enabled slot and the engine is not idle. A wheel with no game force on any slot still takes the pass, with the first such slot's settings.
- **The step.** `StepWheelCentering` builds `CenteringSettings.From` the slot's `PadSetting`, the published torque of the wheel (`WheelTorqueList`), the rotation range PadForge sends (clamped to 40 to 2520 degrees and the wheel's own limits), the effects the wheel has free beside a game's condition effect (`WheelCenteringWriter.EffectsBeside`) and the wheel's damper steps (`DamperSteps`: fifteen on Logitech and Fanatec, hundredths on Thrustmaster). In Vehicle mode with speed or grip from the game, it asks the telemetry hub for the current frame (`TelemetryHub.RequestActive`, `TryGetCurrent`). `ud.Centering.Step` then takes the wheel's calibration and the steering axis (axis 0) and returns a `CenteringFrame`: the constant force level and the spring, damper and friction the wheel should run, and whether the Release Test is running.
- **Writing it.** `WheelCenteringWriter.MergedForce` adds the centering force to the game's constant force on a wheel whose constant force has one slot. A game's own spring, damper or friction has its kind's place on the wheel while it plays, and centering's effect of that kind rests. `WheelCenteringWriter.Apply` writes the spring, damper and friction through each vendor's writer, and the change detection compares the force as it goes on the wire (`WireForce`). In Vehicle mode and during the Release Test, the software auto-center spring rests. During the Release Test the game's force and conditions are held off the wheel. A generic wheel carries the frame on `_combinedVibration.Centering`, and `ForceFeedbackState` plays it with SDL effects.
- **Remote Link.** A wheel on another PC gets the same frame as a tail on Remote Link's wheel frame (`OutputEffectCodec.CenteringTail.From(centeringFrame)`, through `RemoteLinkOutputRouter.ShipWheel`).
- **Stops.** `StopNativeWheel` stops a Logitech, Fanatec or Thrustmaster wheel's force and centering, resets `WheelCenteringWriter` and `ud.Centering`, and forgets the applied frame once the wheel took every report. A wheel that refused one stays noted and gets another stop after 100 ms. `StopNativeWheels` runs it for every wheel left at a force when the engine stops or PadForge quiesces after a crash, and a peer's wheel is stopped when the peer leaves.

No wheel and no game was run with this build. The wheel families' bytes are held against the Linux drivers in tests, and the stability rule, the oscillation guard and the Release Test against a simulated wheel. See [Wheel Force Feedback Internals](wheel-ffb-internals.md).

### Peripheral Outputs (#494)

A mouse, keyboard, lit unit or vendor row assigned to a virtual controller takes that controller's rumble when it can rumble, and its lighting when PadForge can light it, the way a DualSense does. The pipeline hands each output to `PeripheralOutputs` (`PeripheralOutputs.cs`), a static hub whose setters take no lock beyond their own leaf state, and the peripheral host's workers make every device and vendor call, so the poll thread never waits on a vendor's software. The workers and the vendor rows are on [Peripheral Outputs Internals](peripheral-outputs-internals.md).

#### Rumble

`isPeripheralHaptic` is `PeripheralOutputs.TakesHaptics(ud)`: a row with a haptic path now, or one whose record says it has one while its device sleeps. Such a row runs the per-slot chain above like any device, so its own Force Feedback settings scale the slot's rumble, then takes the sole-writer branch (`InputManager.Step2.UpdateInputStates.cs`). Trigger Rumble Fold applies as on SDL's path, since none of these devices has trigger motors. A level that differs from the snapshot goes to `PeripheralOutputs.SetMotors`, which keeps the stronger motor as one 0 to 1 level, and the first nonzero level wakes the HID++, GameSense and TouchSense workers at once. The level is kept whether or not a path answers now, so a device that wakes plays what the game holds, and a stop sent while it slept is never lost. A row with no slot left gets one final zero, unless a Remote Link peer holds it, and a row that goes offline, retires or is removed is zeroed at once. Over Remote Link, the PC that owns a haptic mouse or keyboard advertises rumble for it, so the other PC's row ships the slot's rumble back like any forwarded pad, and the owner hands the relayed level to `SetMotors` marked as relayed. The vendor rows are never shared.

Four workers play it. A Logitech unit with HID++ feature 0x19B0, such as the MX Master 4, plays one fixed waveform per pulse: `HapticRumbleShaper` picks subtle, damp or sharp collision for three strength levels with hysteresis, and the repeat interval shortens from 250 ms at the faintest to 80 ms at full strength. A Logitech iFeel mouse bound to WinUSB buzzes at the level's own strength through the TouchSense worker: one frame of pulses 300 ms long, sent again every 100 ms while the level holds and ended by a stop frame when it falls silent. The tactile Rival 500, 700 and 710 play through the GameSense tactile handler in SteelSeries GG, which drives every tactile Rival at once, so the Rival on the virtual controller with the smallest displayed player number sets the level. A row Identify buzzes rules that path for the length of its train, ahead of every rank (`PeripheralOutputs.BeginIdentify`). The Razer Sensa row streams its level into the Interhaptics engine.

Step 2 writes no level on three edges, so each zeroes the levels itself through `PeripheralOutputs.SilenceHaptics`: engine stop, the crash quiesce, and focus suspend, which keeps a level a Remote Link peer drives. A row zeroed this way owes a resend (`ConsumeResend`), so the level a game still asks for comes back the moment Step 2 writes again. Idle is no such edge, since Step 2 runs there.

#### Lighting

The slot's `UserEffectsDispatcher` colors each lit mouse, keyboard, unit row and vendor row assigned to the slot, with no Sony report written for them. `IsLitPeripheral` (`UserEffectsDispatcher.cs`) takes a row whose record says it has lighting or that a lighting path links now. `LightPeripheral` releases this slot's claim when the device's config is missing or, for a mouse or keyboard, its Control This Device’s Lighting switch (`PeripheralLightingEnabled`) is off. A vendor row or a unit row has no switch and lights from its config alone. Otherwise `PeripheralLightingColor.Resolve` (`PeripheralLightingColor.cs`) takes the DualSense's order: a lightbar the game wrote to the slot's virtual controller within the last 1.5 s wins, a device left at the Player Number default keeps the game's last color until the game has been silent for as long as the device's Keep the Game's Color choice says (15 s by default, #629), and anything else runs the Lights & Sound section's lighting mode through `Ds4EffectSynthesizer.ResolveLightbarRgb` with this slot's own player number. Battery mode reads a Logitech unit's HID++ charge (`PeripheralOutputs.BatteryOf`), and holds the full-charge color for any other device. The color goes to `PeripheralOutputs.SetLighting` as this slot's claim on the device, with the device's Lighting Hold (`PeripheralClaimLevel`), which says how firmly a worker may hold the device while it lights it.

Each claim belongs to one device on one slot. Where several claims meet on a device or a shared path, `PeripheralOutputs.Rules` decides: a device's own claim beats a vendor row, then the smaller displayed player number wins, then the lower slot. A device leaving the slot, going offline or having its switch turned off releases the slot's claim, and the peripheral link pass drops the claims of devices no longer assigned and of slots with neither a live dispatcher (`HasLiveDispatcher`, `UserEffectsDispatcher.cs`) nor a virtual controller.

The game's color comes from `GameLightbarCapture` (`GameLightbarCapture.cs`). A DualShock 4 or DualSense virtual controller's output reader checks each frame's declared length and checksum. A trusted frame whose validity flag marks a lightbar write records the decoded `lightbar` color, and any other trusted frame notes that the game is still there. `GraceMs` (1500) and the hold each device chose (`GameColorHold.cs`, `LapseMs` of 15000 by default) time the record, and it moves with its controller through a reorder. A dispatcher computes colors only when it runs, so a new game color, a controller leaving the slot, a charge change and a new link each ask the slot's dispatcher for a pass over its lit peripherals alone (`RequestPeripheralRefresh`, `UserEffectsDispatcher.cs`). The end of the grace window and the end of a hold ask for the slot's Sony pads too (`RequestLightRefresh`, `UserEffectsDispatcher.cs`). One such pass runs at a time on the thread pool, at most once per 33 ms animation tick. A mouse or keyboard whose switch is off keeps no animation timer running (`LightingDriven`, `UserEffectsDispatcher.cs`).

### Idle Detection

**File:** `PadForge.Engine/Common/IdleInputDetector.cs`

Step 2 feeds the #162 idle-disconnect countdown. `UpdateIdleDisconnect` (called from `UpdateInputStates` for each device) asks `IdleInputDetector` (`InputManager.Step2.UpdateInputStates.cs`) whether the device counts as idle this poll. It skips the test when `IdleDisconnectSeconds` is 0 and on the first tick of a new connection:

```csharp
bool idle = ud.CapType == InputDeviceType.Gamepad
    ? IdleInputDetector.IsGamepadIdle(state, ud.OldInputState)
    : IdleInputDetector.IsUnchanged(state, ud.OldInputState);
```

`IsGamepadIdle` (`IdleInputDetector.cs`) is an absolute test on the auto-map axis layout: no button pressed, no POV deflected, sticks (axes 0/1/3/4) inside a slop band around 32767 (`StickSlop` 16384), triggers (axes 2/5) at or below `TriggerSlop` 1024, no touchpad finger, and no NFC tag held on the reader. Extra axes past 5 (#193 pressure) and sliders fall back to change-detection against `OldInputState`. `IsUnchanged` is a change-detection test for devices whose layout and rest positions are unknown (raw joysticks, wheels, remotes): idle means nothing moved since the previous poll within `DeltaSlop` 1024, and a MIDI note, CC, or pitch-bend change counts as movement (#128). Both ignore gyro/accel (idle hand tremor never settles) but count the post-3.5.0 pointer families as activity through `PointerOrMouseActive`, so aiming the Wii IR pointer (#146), moving a Joy-Con 2 as a mouse (#154), or raw mouse motion (#200) does not read as idle. The countdown itself runs at ~1 Hz. A non-idle poll resets `ud.LastActiveTick`. See [Services Layer](services-layer.md) for the disconnect action the countdown drives.

### Quick Charge

`UpdateIdleDisconnect` also carries Quick Charge (#372, discussion #367): plug a Bluetooth pad into a charger and its radio link drops, so the pad charges instead of holding a wireless connection. `CheckQuickCharge` (`InputManager.Step2.UpdateInputStates.cs`) runs before the idle countdown and independent of it, so a device with `IdleDisconnectSeconds` at 0 still gets Quick Charge.

The trigger is the pad's own charging report, not a scan for a USB twin. The wrapper reads `SDL_GetGamepadPowerInfo` every 5 s (CHARGING or CHARGED counts as charging) on the same record the switch lives on, so a wall charger fires exactly like a PC port.

`CheckQuickCharge` skips a read with no battery level and no charge (`BatteryPercent` below 0, `BatteryCharging` false), which says nothing about the cable. SDL opens every joystick at unknown with no level until its driver posts a reading, so a read taken before a pad's first battery report is skipped. A charging read with no level still counts.

`QuickChargeStep(ud, charging, now)` is the pure decision, three gates in order:

1. **First observation seeds, never fires.** With `ud.LastQuickChargeCheckTick` still zero, the read is written into `QuickChargePrevCharging` and the tick stamped, and the method returns false. Both fields are `[XmlIgnore]`, so after an app restart the memory is the default `false`, and comparing a plugged-in pad's first read against that default fired a drop on a link the user had deliberately re-made with the cable in. The same rule means turning the switch on while already plugged does not drop the link. The trigger is the charging edge, never the charging state.
2. **~1 Hz cadence**, the idle countdown's own discipline: reads closer together than 1000 ms return false.
3. **`QuickChargeEdge`**: true exactly when the charging read goes false to true. A `false` read re-arms. A skipped read never gets this far, so an unplug that reads with no level and no charge does not re-arm. The edge memory lives on the record and deliberately survives a reconnect, so a user who re-links Bluetooth while the cable stays in reads charging with no edge and is left alone until the next unplug re-arms it.

Turning the switch off zeroes `LastQuickChargeCheckTick`, so the next enable seeds afresh from the first read the check does not skip, rather than firing on a stale unplugged memory.

Past the edge, two shapes reach the drop. `BuildInstanceGuid` keys identity on `serial:{vid}:{pid}:{serial}` and Sony pads report the same MAC serial on both transports, so the cable does not create a twin record. The USB arrival rebinds this record and overwrites `DevicePath` with the USB path:

- **Still Bluetooth-pathed**: the wall-charger shape, power with no USB data. It runs the full #162 lane through `FireIdleDisconnect`, after `BluetoothLinkHelper.IsDisconnectTarget` confirms the pad is one.
- **Wired-pathed**: the cable-into-PC shape. The record now reads through the USB wrapper, but the radio link may still be up, because SDL's de-dup removes only the joystick. The link is addressed by the record's own MAC serial, which the rebind preserves, and `BluetoothLinkHelper.TryDisconnect(serial)` runs on the thread pool. A pad that was never on Bluetooth makes this a cheap radio query that finds nothing.

Both paths write a `QUICKCHARGE` line to the diagnostics log, including the two refusals (a Bluetooth path that is not a disconnect target, a wired path with no parseable address).

---

## Trigger Rumble Routing

*What this section covers: how a slot's main-motor rumble (the left/right vibration a game sends through XInput) gets copied or moved onto the two trigger feedback channels, Xbox impulse triggers and the DualSense adaptive-trigger (AT) Vibration, per issue #102.*

Routing sits on the force-feedback write path, not the input-mapping path. It reads each device's own post-gain main-motor amplitudes for each slot the device is on, the values Step 2's [Force Feedback](#force-feedback) already resolved, and injects a derived value into the trigger output. The math lives in `InputManager.cs` (`UpdateTriggerRouteEngageStates`, `FindRouteCell`, `ParseRouteSource`, `RouteSideActive`, `ParseRouteScale`, `ApplyTriggerRouting`, `RouteMain`, `MarkRedirect`, `SettleRouteActivator`, `ApplyTriggerRoutingForSony`, `GetTriggerRouteMainRedirect`). Step 2's physical write applies it for every non-Sony device in `InputManager.Step2.UpdateInputStates.cs`, so a Redirect also silences a generic pad's main motors. The routed LT/RT reaches an Xbox pad's impulse triggers through `XboxImpulseHidWriter`, `SDL_RumbleGamepadTriggers` on another device with trigger motors, or the body motors when `TriggerRumbleFold` is on. On Sony pads, `InputService.SlotImpulseTriggerForDeviceProvider` carries the routed amplitude to a DualSense's AT Vibration, and `SlotRumbleForDeviceProvider` applies the Redirect silencing on DualShock 4 and DualSense alike. Both feed `UserEffectsDispatcher`.

State settles once per poll. `PollingLoop(int generation, int pollRun)` calls `UpdateTriggerRouteEngageStates()` at `InputManager.cs`, after `UpdateInputStates()`, the Remote Link poll tick, and `UpdateGyroEngageStates()`. Step 2's FFB write therefore consumes the engaged bits the previous poll settled. At 1000 Hz that is sub-millisecond staleness.

### Route Source

```csharp
internal static byte ParseRouteSource(string s) => s switch
{
    "MainLeft" => 1, "MainRight" => 2, "MaxOfBoth" => 3, "SumOfBoth" => 4, _ => 0,
};
```

The per-trigger source string parses to a byte that `RouteMain` switches on:

| Byte | Source | Amplitude fed to the trigger |
|---|---|---|
| 0 | `None` | Nothing routed (impulse-only behavior preserved) |
| 1 | `MainLeft` | Left main motor |
| 2 | `MainRight` | Right main motor |
| 3 | `MaxOfBoth` | `Math.Max(mainL, mainR)` |
| 4 | `SumOfBoth` | `Math.Min(mainL + mainR, 65535)` |

### Side-Active Gate

```csharp
internal static bool RouteSideActive(string source, string mode)
    => ParseRouteSource(source) != 0 && mode != "Off";
```

A trigger's routing is live only when its source is not `None` and its mode is not `Off`. Source `None` and mode `Off` are two separate off switches (the UI exposes both), and either one disables the side. Modes:

| Mode | Effect |
|---|---|
| `Off` | Routing disabled for the side |
| `Duplicate` (default) | Main motor keeps spinning on the physical device and the trigger gets a copy |
| `Redirect` | Main motor is silenced on the physical device, its energy moves to the trigger |

Each route cell caches `mode == "Redirect"` in `RedirectLeft` / `RedirectRight` for the write path.

### Scale

```csharp
private static double ParseRouteScale(string s)
    => System.Math.Clamp(int.TryParse(s, out int v) ? v : 100, 0, 200) / 100.0;
```

The per-trigger Scale slider is an integer percent string in `0..200`, parsed to a `0.0..2.0` multiplier. Out-of-range values clamp into the band, and an unparseable string reads as 100 (1.0). Default `"100"` maps to `1.0`.

### Per-Tick Settle: UpdateTriggerRouteEngageStates

```csharp
private void UpdateTriggerRouteEngageStates()
```

Runs once per poll across all 16 slots (`InputManager.cs`). The route lives on each device's own PadSetting, so the runtime keys it per (slot, device). A `TriggerRouteCell` holds one device's config plus its engaged and edge state.

1. (4 Hz, `_triggerRouteCfgRefreshTick`, 250 ms, mirroring `UpdateHapticMirrorEngageStates`) For each created slot, under `UserSettings.SyncRoot`, every UserSetting mapped to the slot whose left or right side passes `RouteSideActive` gets a cell from `_routeCells`, keyed by (slot, InstanceGuid) so its engaged and edge state survive the refresh. The cell takes the per-side source byte (`ParseRouteSource`, zeroed when that side fails `RouteSideActive`), scale (`ParseRouteScale`), Redirect flag, and activator descriptor / device / mode. The slot publishes its cells as `_triggerRouteCfg[slot]`, or null when none is active. A cell missing from the new snapshot is disengaged, its edge state cleared, and dropped.
2. (per poll) A null row clears `TriggerRouteEngagedLeft/Right[slot]` and continues. Otherwise each cell settles each side's activator with `SettleRouteActivator`, then ANDs it with the source-active flag: `cell.EngagedLeft = srcL && leftSettled`. The activator is settled **unconditionally** (its edge state must advance even when the source is `None`) and gated afterward.

`TriggerRouteEngagedLeft` / `TriggerRouteEngagedRight` (`volatile bool[MaxPads]`) are a summary, true when any device on the slot is engaged. The write paths read the cell for their own device.

### Activator: SettleRouteActivator

```csharp
internal static bool SettleRouteActivator(int slot, string descriptor, string deviceGuid,
    string mode, bool prevDown, bool curEngaged, out bool buttonDown)
```

Reads the activator's held state cross-device through `SourceCoercion.ButtonHeldProvider(deviceGuid, descriptor, slot)`, the same picker Gyro Aim Engage uses. Mode behavior:

| Activator mode | Engaged when |
|---|---|
| `Hold` (default) | Descriptor empty (always on) or the button is held |
| `Toggle` | Sticky bit flips on each rising edge (`buttonDown && !prevDown`) |
| `ReleaseToEngage` | Descriptor empty (always on) or the button is **not** held. Picker label **Release to Aim** |
| `AlwaysOn` | Always engaged, descriptor ignored |

`ResetTriggerRouteEngageStates()` runs on every profile switch (`InputService.ResetRuntimeStateForProfileSwitch`). It clears the slot bits and drops every published row and route cell, engaged and edge state included, so a new profile's `Toggle` activator does not inherit the prior profile's sticky state. It also zeroes `_triggerRouteCfgRefreshTick` so the next poll re-snapshots the new profile's config instead of settling from the stale one for up to 250 ms. It mirrors `ResetGyroEngageStates()`.

### Injection: ApplyTriggerRouting / RouteMain / MarkRedirect

```csharp
private void ApplyTriggerRouting(int slot, Guid device, ushort mainL, ushort mainR,
    out ushort routedLeft, out ushort routedRight, out bool zeroMainL, out bool zeroMainR)
```

Given one device's post-gain main-motor amplitudes on a slot, it emits the routed trigger amplitudes plus flags for which main motors to silence (`InputManager.cs`). It reads only that device's route cell (`FindRouteCell(slot, device)`). For each engaged side it calls `RouteMain(source, scale, mainL, mainR)` and, when Redirect is set, `MarkRedirect`:

```csharp
private static ushort RouteMain(byte source, double scale, ushort mainL, ushort mainR)
{
    int v = source switch
    {
        1 => mainL, 2 => mainR,
        3 => System.Math.Max(mainL, mainR),
        4 => System.Math.Min(mainL + mainR, 65535),
        _ => 0,
    };
    if (v <= 0 || scale <= 0) return 0;
    return (ushort)System.Math.Clamp((long)System.Math.Round(v * scale), 0, 65535);
}

private static void MarkRedirect(byte source, ref bool zeroL, ref bool zeroR)
{
    if (source == 1 || source >= 3) zeroL = true;   // MainLeft, Max, Sum
    if (source == 2 || source >= 3) zeroR = true;   // MainRight, Max, Sum
}
```

The routed value is computed from the **pre-redirect** main motor. Redirect moves the energy to the trigger rather than dropping it: the caller zeroes the physical main motor only after `RouteMain` has already read its amplitude.

After the routed value, the macro trigger override is max-combined in:

```csharp
MacroTriggerRumbleOverrides[slot].ComputeMotors(out ushort macroLT, out ushort macroRT);
if (macroLT > routedLeft) routedLeft = macroLT;
if (macroRT > routedRight) routedRight = macroRT;
```

`MacroTriggerRumbleOverrides[slot]` (a `MacroRumbleOverride`, populated by the Rumble Trigger Override macro action in Step 4b) is independent of the route activator, so it contributes even when both routing sides are disengaged. It max-combines the same way `MacroRumbleOverride` layers onto the main motors.

### Xbox Physical Write

In Step 2's physical-write path (`InputManager.Step2.UpdateInputStates.cs`), after the main motors are scaled per device and before the impulse motors are:

```csharp
ApplyTriggerRouting(padIndex, ud.InstanceGuid, scaledL, scaledR,
    out ushort routedLT, out ushort routedRT,
    out bool zeroMainL, out bool zeroMainR);
if (zeroMainL) scaledL = 0;
if (zeroMainR) scaledR = 0;
// ... main + impulse max-combine ...
if (routedLT > combinedLT) combinedLT = routedLT;   // routed layers onto the
if (routedRT > combinedRT) combinedRT = routedRT;    // impulse-trigger output
```

The routed amplitude layers onto the impulse-trigger output via `max()`, and the Redirect flags silence the physical main motors. A second call, in `ComputeFinalVibrationStates`, mirrors the same math for the motor meters (the Rumble & Haptics section's Motor Activity meter), so the meter reflects what the Scale slider is being tuned against.

### Sony Write

DS4 / DualSense output belongs to `UserEffectsDispatcher`, which runs on its own 33 ms per-slot timer (the virtual-DualSense passthrough in [Force Feedback](#force-feedback) is the one other writer). Two `InputManager` entry points serve it:

```csharp
internal void ApplyTriggerRoutingForSony(int slot, Guid device, PadSetting devicePs, Vibration raw,
    Vibration macroScratch, Vibration cfScratch, ref ushort triggerL, ref ushort triggerR)

internal void GetTriggerRouteMainRedirect(int slot, Guid device, out bool zeroMainL, out bool zeroMainR)
```

`ApplyTriggerRoutingForSony` (`InputManager.cs`) takes caller-owned scratch `Vibration` instances to stay off the input thread's buffers. It rebuilds the main-motor amplitude the same way the Sony main-rumble provider does (`ResolveUserRumble`, which is `MacroRumbleOverride.Merge` plus the steering-angle rumble merge, then `ConstantForceEvaluator.Resolve`, then `ScaleRumbleForDevice`), runs `ApplyTriggerRouting` for that device, and max-combines the routed amplitudes into the caller's `triggerL` / `triggerR`. `GetTriggerRouteMainRedirect` reports whether that device's engaged Redirect routing should silence each main motor on the physical Sony pad, DualShock 4 included. The game-facing virtual-controller state is left untouched.

The dispatcher reaches `ApplyTriggerRoutingForSony` through `InputService.SlotImpulseTriggerForDeviceProvider` (`InputService.cs`) and `GetTriggerRouteMainRedirect` through `SlotRumbleForDeviceProvider` (1001-1136). The impulse provider deliberately carries **no output-VC gate**. It walks every UserSetting row for the device across all slots (honoring each slot's `TestRumbleTargetGuid`), runs the constant-trigger / scale / routing chain per row, and max-combines the results. It falls back to the padIndex-only path, with a null PadSetting and no route of its own, only when the device has no assignment rows at all:

```csharp
UserEffectsDispatcher.SlotImpulseTriggerForDeviceProvider = (padIndex, deviceGuid) =>
{
    ushort maxL = 0, maxR = 0; bool anyRow = false, sawRow = false;
    lock (settings.SyncRoot)
        foreach us in settings.Items where us.InstanceGuid == deviceGuid:
            int slot = us.MapTo;
            sawRow = true;                 // before the test-target skip
            // skip when TestRumbleTargetGuid[slot] names another device
            var slotRaw = _inputManager.VibrationStates[slot];
            var rowPs = us.GetPadSetting();
            var effective = ConstantTriggerForceEvaluator.Resolve(slotRaw, rowPs, _constantTriggerForceScratchSony);
            _inputManager.ScaleTriggerRumbleForDevice(
                effective.LeftTriggerMotorSpeed, effective.RightTriggerMotorSpeed,
                rowPs, out ushort rowL, out ushort rowR);
            _inputManager.ApplyTriggerRoutingForSony(slot, deviceGuid, rowPs, slotRaw,
                _routeMainScratchSony, _routeCfScratchSony, ref rowL, ref rowR);
            maxL = max(maxL, rowL); maxR = max(maxR, rowR); anyRow = true;
    if (!anyRow && !sawRow) { /* same chain once on VibrationStates[padIndex], null PadSetting, Guid.Empty so no route applies */ }
    return ((byte)(maxR >> 8), (byte)(maxL >> 8));   // high byte, right then left
};
```

Only a DualSense consumes the impulse byte. It becomes an 11-byte AT Vibration block (`06 0F <strength> 00`: mode 0x06, frequency 15), held 100 ms after the last nonzero sample, and it applies only when no game-driven trigger effect already fills that trigger. A DualShock 4 has no trigger actuators, so routing reaches it only through Redirect zeroing and `TriggerRumbleFold`.

Game-written impulse triggers only ever arrive on Xbox-class VCs, so `raw.*TriggerMotorSpeed` is zero for a slot running a DualShock 4 / DualSense / generic VC, apart from the 500 ms impulse-trigger test pulses. The main-motor -> trigger routing and the macro override, on the other hand, source from the main motor that every VC type drives. Omitting the gate is what lets them reach a physical DualSense's AT Vibration regardless of the slot's output VC type. The provider returns the high byte of each scaled `ushort`, right channel first.

> One asymmetry: a DualSense's AT Vibration only carries a game's own impulse-trigger feedback when the slot runs an Xbox-class VC. Main-motor routing, the macro override, constant trigger force, and audio trigger rumble reach it on any VC type.

### PadSetting Fields

Twelve string fields on `PadSetting` back the feature (`PadForge.Engine/Data/PadSetting.cs`), all serialized as `[XmlElement]`, included in `ComputeChecksum`, and listed in the dirty-tracking allowlist:

| Field (Left / Right) | Default | Meaning |
|---|---|---|
| `*TriggerRouteSource` | `None` | Route source enum string |
| `*TriggerRouteMode` | `Duplicate` | `Off` / `Duplicate` / `Redirect` |
| `*TriggerRouteScale` | `100` | Scale percent (0..200) |
| `*TriggerRouteActivator` | `""` | Activator descriptor (empty = always on) |
| `*TriggerRouteActivatorDeviceGuid` | `""` | Device the activator reads from |
| `*TriggerRouteActivatorMode` | `Hold` | `Hold` / `Toggle` / `ReleaseToEngage` / `AlwaysOn` |

A per-pad route persists only because all twelve fields sit in `ComputeChecksum`, in `CopyablePropertyNames` (the list `CloneDeep` copies on load and on copy/paste), and in the `MarkDirty` allowlist in `MainWindow.xaml.cs`. See [Settings and Serialization](settings-and-serialization.md) for the dirty-gate mechanism.

**Hardware test status:** the routed-rumble path (Xbox impulse triggers and DualSense AT Vibration) is hypothesis-under-test. It has not been verified on physical hardware. See [Force Feedback](../features/force-feedback.md) for the trigger-feedback channels it writes into.

---

## Step 3: UpdateOutputStates

**File:** `InputManager.Step3.UpdateOutputStates.cs`

Maps each device's `CustomInputState` to a `Gamepad` struct, plus a `RawHidState`, `MidiRawState`, `KbmRawState`, `VrRawState`, or `TouchpadState` where the slot type calls for one. Mapping reads the slot's `MappingSet` rows, or the legacy `PadSetting` descriptors when the set has no rows. Contains the mapping engine, deadzone processing, sensitivity curves, and center offset corrections.

**Companion file (v3.2):** `InputManager.Step3.MappingSetEval.cs` holds `ApplyMappingSetToGamepad`, the evaluator for slots whose `MappingSet` has rows. Its caller, `MapInputToGamepadFromMappingSet` in `InputManager.Step3.UpdateOutputStates.cs`, runs it to resolve each row's multiple sources against the active shift layer, apply the selected combine mode, and write straight into the `Gamepad`, then runs the shared `ApplyPadSettingTuning` (trigger deadzones, center offsets, the #174 circular reshape, stick deadzones and curves). `MapInputToGamepad` is the no-rows branch and shares the same tuning pass. No synthesized `PadSetting` is involved. The mode is `row.CombineMode`, one of `MaxAbs` (UI label "Strongest"), `Sum` ("Combined"), `Average`, `OR` ("Either"), `AND` ("Both"), `XOR` ("Only One"), `StickTrim` ("Stick Trim", #155), or `Custom` (formula editor). The default, an empty string, acts as `MaxAbs` on axes and `OR` on buttons. A slot whose `MappingSet` has no rows skips the evaluator and maps through `MapInputToGamepad` and the legacy `PadSetting` fields.

### Method Signature

```csharp
private void UpdateOutputStates()
```

**Called by:** `PollingLoop(int generation, int pollRun)` (every active cycle, skipped in idle mode and while focus suspension parks the loop)

**Thread safety:** Snapshots UserSettings under `SyncRoot`, then iterates without the lock. `OutputState` is written in Steps 1 and 3 and read in Step 4, all on the poll thread, so the unlocked writes need no synchronization.

**Error handling:** Per-setting try/catch. On exception, `OutputState` is NOT zeroed. The last valid state is preserved to prevent transient zeros from propagating through Steps 4–6.

### Algorithm

Before the snapshot the pass reads the paused devices when the configuration moved since Step 2 (`CheckReadGateLate`), arms the per-pass device-state memo (`BeginDeviceStateMemo`), rebuilds the consumed macro-trigger sources (`RebuildConsumedTriggerSources`), resets the per-slot multi-source tracking (`BeginFrameMultiSourceTracking`, which bumps `FrameSeq` and stamps the frame's dt), clears `SlotRawTouchpadClick` and starts the pass's steering resistance (`BeginSteeringResistancePass`). After the snapshot, `PrepareSlotSkips` marks the quiet slots whose rows this pass reuses (see [Quiet slots](#quiet-slots-step-3-reused-while-nothing-moved)). `EndDeviceStateMemo()` disarms the memo after the loop.

1. **Snapshot all UserSettings** into `_settingSnapshotBuffer` under `SyncRoot` lock
2. **For each UserSetting:**
   a0. A setting on a quiet slot keeps what its rows last wrote and is skipped (under `PADFORGE_POLL_SHADOW` its rows run and are compared)
   a. Find the device by `us.InstanceGuid` via `FindFirstDeviceByInstanceGuid`
   b. If device not found: `NeutralizeOutputStates(us)` puts every output state at rest, the same reset `MarkDeviceOffline` runs, continue
   c. If device found but offline or `InputState == null`: **keep last valid OutputState** (no zero), continue
   d. Get `PadSetting` via `us.GetPadSetting()`: tuning, plus the legacy descriptors used when the `MappingSet` has no rows. A null `PadSetting` skips the device
   e. Map to gamepad. A slot whose `MappingSet` has rows takes `us.OutputState = MapInputToGamepadFromMappingSet(ud.InputState, ms, us.InstanceGuidString, ps, slotIndex, out rawMapped)`. Otherwise `us.OutputState = MapInputToGamepad(ud.InputState, ps, us.InstanceGuidString, slotIndex, out rawMapped)`
   f. Save `us.RawMappedState = rawMapped` (pre-deadzone snapshot for UI preview). The device's raw touchpad click (`FirstPadClicked`: `Buttons[16]`, or the first touchpad's own click on a program's device whose button 16 is its own) is OR'd into `SlotRawTouchpadClick[slot]`, and a slot with `MappingSet` rows runs `ApplySteeringLockFeedback`
   g. **Type-specific raw mapping** based on `SlotControllerTypes[slot]`:
      - Extended / Nintendo raw surface (`SlotControllerTypes[slot] is Extended or Nintendo && SlotRawHidSurface[slot]`): `EnsureRawShape(ref us.RawHidScratch, cfg)` then `MapInputToExtendedRaw(ref us.RawHidScratch, ud.InputState, ps, cfg, ms, deviceGuid, slot)`. The map builds into the poll-owned scratch, and a fresh copy is published to `us.RawHidOutputState` only on content change (`RawContentEquals` / `RawCopyOf`), because published arrays are read cross-thread by the UI and must stay immutable after publish
      - MIDI: same scratch/publish-on-change contract via `EnsureMidiShape` + `MapInputToMidiRaw(ref us.MidiRawScratch, ud.InputState, ps, ccCount, noteCount, ms, deviceGuid, slot)`
      - KeyboardMouse: `us.KbmRawOutputState = MapInputToKbmRaw(ud.InputState, ps, ms, deviceGuid, slot).WithSurfaces(keyboardEnabled, mouseEnabled)`, which drops the keyboard or mouse half the slot's surface mode turns off (#408). `KbmRawState` is all value fields, so a struct assign is already a copy
      - Vr: `us.VrRawOutputState = MapInputToVrRaw(ud.InputState, ps, ms, deviceGuid, slot)`
      These four, and the touchpad map in step j, carry the `MappingSet` context so their per-target evaluators resolve rows shift-layer aware (#221, see [Shift Layer Activators](#shift-layer-activators-and-the-cycle-cursor)).
   h. **Motion Pitch, Yaw and Roll (#475):** while `_motionRowsActive[slot]`, `us.MotionRowsOutputState = EvaluateMotionRows(ud.InputState, ms, deviceGuidStr, slot)`. See [Motion Pitch, Yaw and Roll](#motion-pitch-yaw-and-roll)
   i. **Button pressure (discussion #476):** while `PressureRowsActive(slot, ms)`, `us.PressureOutputState = EvaluatePressureRows(ud.InputState, ms, deviceGuidStr, slot)`. See [Button pressure](#button-pressure)
   j. **Touchpad** (every slot where `SlotCarriesTouchpad(slot)`: PlayStation, and the Valve and SInput frames on the raw surface): `us.TouchpadOutputState = MapInputToTouchpad(ud.InputState, ps, us.TouchpadOutputState, ms, deviceGuidStr, slot)`

### MapInputToGamepad

```csharp
private static Gamepad MapInputToGamepad(CustomInputState state, PadSetting ps, string deviceGuid, int slotIndex, out Gamepad rawMapped)
```

Legacy mapping function, used only when the slot's `MappingSet` has no rows. Processing order:

1. **Buttons** (17 total): A, B, X, Y, LB, RB, Back, Start, LS, RS, and Guide set bits in the 16-bit mask. Share, Mute (`ButtonMute`), Left/Right Paddle, and Left/Right Function set the `Gamepad` bool fields outside it (`Share`, `MicMute`, `LeftPaddle`, `RightPaddle`, `LeftFunction`, `RightFunction`). Each calls `MapToButtonPressed(state, ps.ButtonX, deviceGuid, slotIndex, TryParseIntStatic(ps.GetMappingDeadZone("ButtonX"), 0), gt, ps.GetMappingBidirectional("ButtonX") == "1")`, passing the per-mapping deadzone, the global threshold `gt`, and the bidirectional flag
2. **D-Pad**: If individual direction descriptors (`DPadUp`/`DPadDown`/`DPadLeft`/`DPadRight`) are set, each maps independently. Otherwise, the combined `DPad` descriptor extracts all 4 directions from a single POV hat via `MapDPadFromPov`.
3. **Triggers**: `MapToTrigger(state, ps.LeftTrigger)` -> unsigned 0–65535
4. **Thumbsticks**: `MapToThumbAxisWithNeg(state, ps.LeftThumbAxisX, ps.LeftThumbAxisXNeg)` -> signed short. Y axes negated via `NegateAxis()` to convert from unsigned pipeline (0=up) to XInput convention (positive Y = up).
5. **Snapshot raw mapped state** (`rawMapped = gp`). Captured before deadzone processing so the UI preview avoids double-processing
6. **Trigger deadzones**: `ApplyTriggerDeadZone` with deadzone, anti-deadzone, max range, and optional sensitivity curve LUT
7. **Center offsets**: `ApplyCenterOffset(value, offsetRaw)`. Shifts the axis by `CenterOffsetRaw(offsetPercent)`, that percentage of the center-to-edge span in counts (100% = 32768), clamped to `short`. Applied before deadzone. Compensates for stick drift.
8. **Circular reshaping** (#174): `StickBoundary.Reshape` warps the measured stick boundary (`LeftThumbBoundaryMap` / `RightThumbBoundaryMap`) onto a unit circle before the deadzone. The stored edge is in the stick's own raw frame, and the stick arrives here with its center offset added, so `StickBoundary.GetOrBuild(map, offsetX, offsetY)` moves the edge along with it. Center and boundary can be calibrated in either order for that reason. A stick with no boundary map passes through.
9. **Stick deadzones**: `ApplyDeadZone` with full parameter set: deadzone X/Y, anti-deadzone X/Y, linear, max range X/Y (both positive and negative directions independently), sensitivity curve LUT X/Y, deadzone shape

### Mapping Descriptor Format

`PadSetting` string fields (e.g., `ButtonA`, `LeftThumbAxisX`) contain mapping descriptors:

```
[Prefix]{MapType} {Index} [Direction]
```

**Prefixes (optional, combinable):**

| Prefix | Meaning |
|---|---|
| `I` | Inverted. Axis values flipped |
| `H` | Half-axis. On a trigger target the upper half (32768–65535) is rescaled to 0–65535. On a button target the threshold is measured inside the half. The thumbstick path ignores it |
| `IH` | Inverted half-axis |

`SourceCoercion.IsPrefixExemptDescriptor` names the four families whose own names begin with `I` or `H` (`IR Pointer X/Y`, `IR Brightness`, `IR Offscreen` and the `Hold` read), and the legacy prefix grammar checks it before reading a leading `I` as Invert or a leading `H` as Half, so those descriptors are read by their own names. `SourceCoercion.StripLegacyPrefix` is the one place that splits the prefix off. A `Hold` read that 5.3 to 7.0.0 saved without its letter gets it back when the stored rows are read (`MappingSetMigrator.UpgradeStoredRows`). Step 3's per-key path has a second grammar, `TryGetEngineOwnedSource`, which strips an `I`, `IH`, or `H` prefix only when the remainder is itself an engine-owned family. `DescriptorGrammarTests` pins the predicate and the migrator round-trip for `IR Pointer X/Y`, `IR Brightness` and the `Hold` read, and `PointerModeTests` pins `IR Offscreen`. A new I- or H-leading family has to be added to both grammars and to those tests by hand.

**MapType values:**

| MapType | Example | Description |
|---|---|---|
| `Axis` | `"Axis 1"` | Joystick axis (unsigned 0–65535) |
| `Button` | `"Button 0"` | Button press (digital, true/false -> 0 or 65535) |
| `Slider` | `"Slider 0"` | Slider control (unsigned 0–65535) |
| `POV` | `"POV 0 Up"` | POV hat direction |

**Pipe-separated OR logic:**

```
"Button 0|Button 5"   . Pressed if EITHER is pressed (buttons: OR)
"Axis 4|Button 8"     . Trigger: max of axis value or button (0 or 65535)
"Axis 1|Axis 3"       . Thumbstick: largest absolute magnitude wins
```

### MappingDescriptor Struct

```csharp
private struct MappingDescriptor
{
    public MapType Type;
    public int Index;
    public bool Inverted;
    public bool HalfAxis;
    public string PovDirection;  // "Up", "Down", "Left", "Right" (for POV)
    public bool IsValid;
}
```

### ParseDescriptor

```csharp
private static MappingDescriptor ParseDescriptor(string descriptor)
```

Parses `"IHAxis 2"` into `{Type=Axis, Index=2, Inverted=true, HalfAxis=true, IsValid=true}`.

Invalid/empty descriptors return `IsValid = false`. The strings `"0"` and `""` are treated as empty.

### Button Mapping

```csharp
private static bool MapToButtonPressed(CustomInputState state, string descriptor,
    string deviceGuid, int slotIndex,
    int deadZonePercent = 0, int globalThresholdPercent = 50, bool bidirectional = false)
private static bool MapToButtonPressedSingle(CustomInputState state, string descriptor,
    string deviceGuid, int slotIndex,
    int deadZonePercent = 0, int globalThresholdPercent = 50, bool bidirectional = false)
```

Parameters:
- `deadZonePercent`. Per-mapping deadzone (0–100). When greater than zero, overrides the global threshold for this mapping. Enables per-axis activation thresholds on individual mapping rows.
- `globalThresholdPercent`. Global `AxisToButtonThreshold` (default 50%). Used when `deadZonePercent` is zero.
- `bidirectional`. On a half-axis source, the button presses on either side of center: `|value - 32768| > 32767 * t`.

Before `ParseDescriptor`, `MapToButtonPressedSingle` returns false for a source the consume / postpone set suppresses, sends `Touchpad N Click` and `Touchpad N Finger M Down` to `MapTouchpadButton`, and sends the engine-owned families (`IR Pointer`, `IR Offscreen`, `IR Brightness`, `Balance`, `Mouse Position`, `Mouse Motion`, `Midi`, legacy prefix forms included) to `SourceCoercion.EvaluateForButtonTarget`.

| Source | Logic |
|---|---|
| Button | `state.Buttons[index]` |
| Axis | Per-mapping deadzone if set (`deadZonePercent > 0`), otherwise global `AxisToButtonThreshold` (`globalThresholdPercent`, default 50%). Full-axis: threshold applied over 0–65535. Half-axis: threshold applies within the active half range only (see below). |
| Slider | Same as axis |
| POV | `IsPovDirectionActive(SourceCoercion.GripPov(deviceGuid, slotIndex, state.Povs[index]), direction)` |

**Half-axis threshold adjustment**: When `desc.HalfAxis` is true, the threshold percentage applies within the active half range (center-to-edge), not the full 0–65535 range. This correctly maps centered joystick axes where the rest position is at midpoint (32768). The formula differs by direction:
- **Non-inverted** (positive half, 32768–65535): `threshold = 32768 + 32767 * t` where `t` is the normalized threshold (0.0–1.0). For example, 50% threshold = 49151.
- **Inverted** (negative half, 0–32767): `threshold = 32767 * (1 - t)`. For example, 50% threshold = 16383.

Multiple descriptors separated by `|` are OR'd.

### POV Direction Matching

```csharp
private static bool IsPovDirectionActive(int povValue, string direction)
```

Uses centidegree ranges with sector-based tolerances:
- **Cardinals** (Up, Right, Down, Left): +/-67.5-degree tolerance (135-degree sector including adjacent diagonals). Example: "Up" matches 29250–35999 and 0–6750.
- **Diagonals** (UpRight, DownRight, DownLeft, UpLeft): +/-22.5-degree tolerance (45-degree sector). Example: "UpRight" matches 2250–6750.

### D-Pad from POV

```csharp
private static void MapDPadFromPov(CustomInputState state, string descriptor, ref Gamepad gp,
    string deviceGuid, int slotIndex)
private static void MapDPadFromPovSingle(CustomInputState state, string descriptor, ref Gamepad gp,
    string deviceGuid, int slotIndex)
```

When individual D-pad directions (`DPadUp`, `DPadDown`, `DPadLeft`, `DPadRight`) are set, they take priority. Otherwise, the combined `DPad` descriptor reads a single POV hat and sets all 4 direction flags, supporting 8-way diagonals.

**The hat turns with the grip (#392).** Every POV read in Step 3 goes through `SourceCoercion.GripPov(deviceGuid, slotIndex, centidegrees)` (`SourceCoercion.cs`) before the direction match: `MapToButtonPressedSingle` (`InputManager.Step3.UpdateOutputStates.cs`), `MapDPadFromPovSingle`, `MapToTriggerSingle`, and `GetRawValue`. The `MappingSet` evaluator does the same through `SourceCoercion`, `SourceEvaluator`, and `SourceKindRuntime`, and Step 4b's macro POV triggers read the rotated value too. The D-pad is a vector in the same body frame as the sensors, so the hold that turns the gyro turns the hat. With the top edge to the left (`Sideways` and `WiiWheel` alike) the pad's physical Right points up in the world, so the reading is `((centidegrees - 9000) mod 36000)`: physical 9000 reads as 0 (Up), 0 as 27000 (Left), 18000 as 9000 (Right), 27000 as 18000 (Down). That is Dolphin's sideways D-pad table (`WiimoteEmu.cpp`, `dpad_sideways_bitmasks`), and the angle arithmetic carries the diagonals for free. `Upright` keeps the pad's Up pointing up and passes through, as does a centered (negative) reading.

### Trigger Mapping

```csharp
private static ushort MapToTrigger(CustomInputState state, string descriptor,
    string deviceGuid, int slotIndex)
private static ushort MapToTriggerSingle(CustomInputState state, string descriptor,
    string deviceGuid, int slotIndex)
```

Returns unsigned 16-bit (0–65535). Multiple descriptors: highest value wins (MAX).

- Full axis: `rawValue` directly (already 0–65535)
- Half axis: upper half rescaled: `(rawValue - 32768) * 65535 / 32767`
- Inverted: `65535 - rawValue` applied before conversion
- POV: digital. 65535 while the direction is active, else 0, and `Inverted` flips it. It does not use `GetRawValue`'s 32767 rest
- A suppressed source reads 0, and the engine-owned families go through `SourceCoercion.EvaluateForTriggerTarget`

### Thumbstick Axis Mapping

```csharp
private static short MapToThumbAxis(CustomInputState state, string descriptor,
    string deviceGuid, int slotIndex)
private static short MapToThumbAxisSingle(CustomInputState state, string descriptor,
    string deviceGuid, int slotIndex)
private static short MapToThumbAxisWithNeg(CustomInputState state, string posDescriptor, string negDescriptor,
    string deviceGuid, int slotIndex)
```

Converts unsigned (0–65535) to signed (-32768 to 32767): `signed = rawValue - 32768`.

When both `posDescriptor` and `negDescriptor` are set (typically for buttons mapped to axes):
- Positive pressed only: `+32767`
- Negative pressed only: `-32768`
- Both pressed: `0` (cancel out)
- Neither pressed: `0`

The pair reads through `MapToButtonPressed` at its defaults: no per-mapping deadzone and a 50% threshold, not the slot's `AxisToButtonThreshold`. The engine-owned families go through `SourceCoercion.EvaluateForBipolarAxisTarget`.

Y-axis negation (`NegateAxis()`) applied to ThumbLY and ThumbRY:
```csharp
private static short NegateAxis(short value)
    => value == short.MinValue ? short.MaxValue : (short)-value;
```
Clamps `short.MinValue` to `short.MaxValue` to avoid overflow (since -(-32768) overflows short).

### Bounded reads (#561)

**File:** `PadForge.Engine/Common/Mapping/BoundedReads.cs`

A source descriptor can read a band of one input instead of the input. The profile import (see [Profile Import Internals](profile-import-internals.md)) writes them for DS4Windows zones, stick sectors and two-stage trigger pulls, and for reWASD's equivalents and Steam's modes. `BoundedReads.IsBounded` recognizes a descriptor by its leading word:

| Descriptor | Reads |
|---|---|
| `Between {low} {high} {half}{invert} {input}` | The input at or past `low` and short of `high` (percent) |
| `Sector {center} {halfWidth} {deadZone} {stickRing}` | A stick past its dead zone and pointing within an angle of a direction. A second form takes two ellipses (an inner and an outer edge) |
| `Stage {mode} ...` | One stage of a two-stage pull: `HairTrigger`, `HipFire` or `HipFireExclusive`, the state machine of DS4Windows's `ProcessTwoStageTrigger` (`TwoStagePull`) |
| `Wedge`, `Disc`, `Hold`, `Ring`, `Level`, `Pull`, `Press` | Steam's modes and thresholds, each with Steam's hold-back latch |

`BoundedReads.Parse` caches parsed reads (256 entries, cleared when full). `SourceCoercion` tests `IsBounded` first in its bool, bipolar and unipolar readers and answers from `BoundedReads.Read`, so a bounded descriptor works under any target. `BoundedReads.InnerOf(descriptor)` returns the input a read takes, and everything that keys by input uses it: the any-device gate, the consume and postpone sets (`CanonicalPostponeDescriptor`) and an activator's suppression, so a row's bounded read is held back with the input it reads.

Two kinds keep state. The pulls are stepped by `StepPulls` in Step 2 (`s_pulls`, one array per device, replaced whole when a pull joins it, so the poll thread walks it without a lock). The Steam hold-backs keep a `Latch` per (device, slot, key). A latch last set before the previous poll belonged to a read that stopped running (its layer left, its row went away), and reads as reset, as Steam resets a mode's triggers when the mode comes back. A preview, which has no device, reads from the reset state every time.

### Source Kinds and the Ramped Envelope

*How `SourceEvaluator` dispatches each source by its `Kind` before the combine layer merges them, and the time-based Ramped axis envelope added in #111.*

Every source on a `MappingRow` carries a `Kind` discriminator (`MappingSource.Kind`, default `"Direct"`). The Step 3 combine layer in `InputManager.Step3.MappingSetEval.cs` does not read a source's raw value itself. It calls `SourceEvaluator` (`PadForge.Engine/Common/Mapping/SourceEvaluator.cs`) per source, per row: a single-source row on each device pass whose device the source matches, and a multi-source row once per frame across devices. `SourceEvaluator` switches on `Kind` to produce the per-source contribution that the row's combine mode then folds together.

Two gates run before the `Kind` switch. A blank `Direct` source reads nothing (`IsUnmappedDirect`), and a set `GateDescriptor` or `Gate2Descriptor` must also read held (`GateHeld`). The button lane checks the gates against its caller's threshold, and the axis and trigger lanes use 50%.

**Three target-shaped entry points.** The target's output class picks the method, so each kind returns a value already shaped for the destination:

| Method | Return | Used by row targets |
|---|---|---|
| `EvaluateForButtonTarget` | `bool` | Buttons, D-pad directions, POV directions |
| `EvaluateForBipolarAxisTarget` | `float` in [-1, +1] | Thumbstick axes, extended bipolar axes, KBM mouse/scroll, VR stick axes, MIDI CCs |
| `EvaluateForTriggerTarget` | `float` in [0, 1] | Triggers, unipolar extended axes, VR trigger and grip |

**Kind dispatch.** `src.Kind ?? "Direct"` selects the branch. Unknown values fall through to Direct (forward-compatible).

| Kind | Evaluation |
|---|---|
| `Direct` | Delegates to `SourceCoercion.EvaluateFor*Target`. On a bipolar target, a gyro rate source other than a pitch axis (the gravity-lean pair excluded) feeding a stick's X is then negated (`ShouldFlipForAxisFrame`): `LeftThumbAxisX`, `RightThumbAxisX`, `VrLayout.LStickX`, `VrLayout.RStickX`, or on Nintendo and Extended slots the raw axis that is the X of a stick in the slot's layout (`CustomControllerLayout.IsStickX`, handed down as `stickX`). So is one feeding the sideways wheel (`KbmScrollH`), a virtual touchpad's finger X (`TouchpadX1`, `TouchpadX2`), Motion Yaw or Motion Roll, apart from the gyro's roll on Motion Roll. On Motion Pitch in **Speed**, the gyro's pitch and the Y of the lean and tilt pairs are negated (`SourceCoercion.IsNoseDescriptor`): they are positive with the nose up, and the row counts like a stick's Y, positive down. No per-frame state. |
| `Toggle` | `SourceKindRuntime.TickToggle` latch over the Direct read of the same source (#461). See [TickToggle](#ticktoggle-the-toggle-latch-461) below. |
| `RapidTrigger` | `SourceKindRuntime.TickRapidTrigger` over the Direct read of the same source on the button and trigger lanes (#482). A stick lane reads it as Direct. See [TickRapidTrigger](#tickrapidtrigger-rapid-trigger-482) below. |
| `Incremental` | `SourceKindRuntime.TickIncremental` accumulator. `ParamUp`/`ParamDown` ramp a value between `ParamMin` and `ParamMax` at `ParamRate` of that range per second (0.5 sweeps it in 2 s). `ParamSticky` holds vs. snaps to `ParamMin` on release. The keys read as the Ramped kind's do ([TickRamped](#tickramped-the-ramped-axis-envelope-111), step 1). |
| `InvertOnHold` | A row modifier in Step 3, not a contribution. `IsRowModifierSource` keeps it out of the combine and the multi-source count, and `IsInvertOnHoldActive` flips the row's combined value while the `ParamModifier` input is held: negated on bipolar rows, `1 - v` on trigger rows. Button rows ignore it. The modifier reads the controller it names (`SourceKindRuntime.KeyDevice`: `ParamModifierDeviceGuid`, or the source's `DeviceGuid` for a modifier saved before keys carried a controller). An "(Any Device)" modifier counts only on a device that has its input (`HasAxesFor`), so a keyboard never holds a stick-ring modifier. On a row whose value spans the slot, a multi-source combine or a row whose sources are all pinned or read only keys (`RowValueIgnoresThePass`), it is read on every device on the slot (`AnyDeviceModifierHeld`), including devices whose pass does not evaluate the row. A modifier whose controller is offline reads released. Stateless. The descriptor and gates a modifier kept from its source are no input to it: the mouse lanes (absolute IR and touchpad pointer, gyro, trackpad, flick stick), the Combined D-Pad row, steering feedback, Consume Mapped Inputs, the touchpad gesture auto-arm, the Sticks tab's mouse preview, the controller annotations and the row's mapped chip skip them, as the row evaluators do. |
| `WindingStick`, `AngleToAxisX`, `AngleToAxisY`, `MotionLeanX`, `MotionLeanAuxX` | Steering kinds: read a whole 2D stick (or gravity) and project to one channel. `MotionLeanAuxX` is the same lean math over the aux (Nunchuk / left Joy-Con) gravity (#199). See [Steering Source Kinds](#steering-source-kinds) below and [Steering](../guides/steering.md). |
| `MotionShake`, `MotionShakeAux` | Bipolar targets only. `SourceCoercion.ReadShakeEnvelope`, unsigned `[0, 1]`, `Invert` not applied (#364). |
| `Ramped` | `SourceKindRuntime.TickRamped` time-based bipolar envelope (#111). Detailed below. |
| `MouseTravel` | Never stored (#600). A Mouse Travel input is read through `SourceKindRuntime.TickMouseTravel` on every lane, where the Toggle, Rapid Trigger and Incremental kinds take their Direct read. On the bipolar lane a `Direct` (or empty) source is read as `MouseTravel` when it is a Mouse Travel input (`IsMouseTravel`) or a Mouse Speed or Mouse Position source that steers by its own settings (`MouseSteerOf`). The wheel is the slot runtime's (`SourceKindRuntime.TickMouseTravel`), and the force a game sends the slot's virtual wheel can move it (`MouseTravelForceProvider`). See [Mouse Steering](../features/mouse-steering.md). |

`EvaluateForBipolarAxisTarget` promotes a `Direct` source by descriptor: `"Motion Lean"` to `MotionLeanX`, `"Motion Lean L"` to `MotionLeanAuxX`, `"Motion Shake"` to `MotionShake`, and `"Motion Shake L"` to `MotionShakeAux`. A Mouse Travel input, or a mouse source that steers, goes to `MouseTravel` the same way. Those inputs reach the lean or shake math with no Kind stamped on the source. A source stamped with another Kind is not promoted, and the button and trigger entry points do not promote.

#### TickRamped: the ramped axis envelope (#111)

`SourceKindRuntime.TickRamped` (`PadForge.Engine/Common/Mapping/SourceKindRuntime.cs`) maintains a signed `[-1, +1]` envelope per source. `SourceKindRuntime` is a sealed instance class, one per slot runtime, not a static. It models a keyboard-to-axis throttle: two keys drive a value that ramps over time instead of snapping.

State lives in `_rampedAccum`, a `Dictionary<(int slot, string target, int srcIdx), KeyAccumulator>` keyed the same way as the Incremental accumulator (`_incrementalAccum`). A `KeyAccumulator` holds the value, the frame it was last read in, the value when that frame began, and the Up and Down keys read so far in that frame by any reader. Two Ramped sources on one row keep independent envelopes because `srcIdx` differs. A second device pass in the same frame replays that frame's value from `_rampedReplay` instead of ramping again. A replay stamp holds the `FrameSeq` it was written in and is keyed by `(slot, target, commit layer, srcIdx)`. The commit layer is `""` except while the stand-in row of a menu commit made by leaving a layer is evaluated (`SourceKindRuntime.UseCommitLayer`), so that read is a reader of its own on the accumulator it shares with the engaged layer's row for the target. The value steps once a frame for all its readers: each reader's first tick adds its keys to the frame's and steps from where the frame started, so a key any reader holds counts once, and the reader that ticks last returns the value the frame ends on. `_incrementalReplay` is keyed the same way. Each frame:

1. Read the keys: `up = ReadKey(state, src.ParamUp, src.ParamUpDeviceGuid, ...)` (positive direction) and `down` the same way from `ParamDown` (negative direction). Each key reads the controller it names (`KeyDevice`: `ParamUpDeviceGuid` or `ParamDownDeviceGuid`, or the source's `DeviceGuid` for a key saved before keys carried a controller, empty for any controller on the slot). A key on the device whose state is in hand, the one `SourceCoercion.EffectiveDeviceGuid` names, reads that state through `ReadKeyOn`, which reads a key released while its input is held back from the mapping rows (`SourceCoercion.KeyHeldBackProvider`, which the app sets to `InputManager.KeyHeldBack`). A key on another controller, and an "(Any Device)" key, reads through `SourceCoercion.KeyHeldProvider`, which the app sets to `InputManager.KeyHeld`: a named controller while it is online, through its placement, or every device on the slot that answers the wildcard and has the key's input (`HasAxesFor`), with a menu cell read as the slot's, the empty guid `ActivatorLegGuid` gives a cell. An engine-only caller without the provider, or one with no slot, reads every key on the state in hand. In the reader, `Button N` and `POV N Dir` read directly, the hat in the held grip (#392). A touchpad gesture, a mouse gesture or a menu cell (`SourceCoercion.IsSlotEventDescriptor`) answers for one slot and one device, so `SourceCoercion.ReadSlotEventBool` reads it as a Button row does, on the device the key read is handed (`deviceGuid`) at a fixed 50%: the key holds while the gesture stays fired, and a gesture axis holds it past half. `IR Offscreen` (`SourceCoercion.IsIrOffscreenDescriptor`) keeps its 150 ms debounce per device and takes the same read. Any other descriptor falls to `SourceCoercion.ReadHardwareBoolDescriptor`, which reads the plain hardware-bool families (capsense, NFC tag, voice phrase, touchpad contact or click, a MIDI note, encoder detent or CC at 64 and above, and `IR Brightness`, the Ring-Con, an analog key, a stick ring and a touchpad finger ring at a fixed 50%, `SourceCoercion.KeyRingRadius` for the rings). Axes, mouse motion and MIDI pitch bend read false, because an analog input is not a sensible up/down trigger. `SourceKindRuntime.ReadsAsKey(descriptor)` answers what this reader can read as held from the descriptor alone, with the reader's branches in the reader's order (`SourceCoercion.IsHardwareBoolDescriptor`, with `IsMidiKeyDescriptor` and `IsTouchpadBoolDescriptor`, mirrors the hardware read without a state, so it wakes no Joy-Con MCU and marks no analog key as mapped, and `IsIrOffscreenDescriptor` names the one family besides the slot events that takes the Button row's read). The Up and Down pickers list only the inputs it accepts. `UpDownKeyPickerTests` runs the check against the reader: every listed entry moves an Incremental value under some input state, and no entry left out moves it under any.
2. Compute per-tick fractions of full travel: `attackStep = dt / ParamAttackTime` and `releaseStep = dt / ParamReleaseTime`. A time of 0 means instant (step = 1.0).
3. Drive the envelope:
   - **`up` only.** If the value is still on the negative side (`v < 0`), return toward zero at the release rate first, then attack `+1` once it crosses zero. Otherwise attack `+1` at `attackStep`.
   - **`down` only.** Mirror image: cross back through zero from the positive side, then attack `-1`.
   - **neither (or both) held, `ParamAutocenter == true`.** Ramp back toward zero at `releaseStep`.
   - **neither (or both) held, `ParamAutocenter == false`.** Cruise: hold the last value.
4. Clamp to `[-1, +1]`, store, return.

**Reverse speed-up.** When the opposite key is pressed while the value is still on the original side, the toward-zero step is multiplied by `ParamReverseMultiplier` (clamped to >= 1), but only when `ParamAutocenter` is on. With autocenter off the reverse uses the plain release rate. This is the `src.ParamAutocenter ? rev : 1.0` factor on the cross-zero branches.

Ramps are linear. The FreePIE `center_reduction` curvature shaping referenced in the issue is out of scope.

**Per-target folding.** The same envelope is read three ways depending on the target:

| Target method | Ramped handling |
|---|---|
| `EvaluateForButtonTarget` | Returns `false` unconditionally. A bipolar envelope has no defensible boolean reading, and picking a threshold would surprise the author. |
| `EvaluateForTriggerTarget` | Folds to `[0, 1]`: negative values clamp to 0, so the negative-direction key reads as a released trigger and only the positive key drives it. No `Invert` applied. |
| `EvaluateForBipolarAxisTarget` | Returns the full signed value, negated when `src.Invert` is set. |

#### Ramped fields on MappingSource

| Field | Default | Meaning |
|---|---|---|
| `Kind` | `"Direct"` | Set to `"Ramped"` to select the envelope |
| `ParamUp` | `""` | Positive-direction key descriptor (attacks toward +1) |
| `ParamDown` | `""` | Negative-direction key descriptor (attacks toward -1) |
| `ParamUpDeviceGuid` / `ParamDownDeviceGuid` | `null` | The controller each key reads: a device guid, or `""` for any controller on the slot. Null for a key saved before keys carried a controller, which reads on the source's `DeviceGuid` |
| `DescriptorDeviceGuid` | `null` | The controller the kept `Descriptor` was picked on, for an Incremental, Ramp or Invert on Hold source that sits on another device: a device guid, or `""` for an input picked under any controller. Null while the Descriptor reads the source's `DeviceGuid`. A switch back to a kind that reads the Descriptor returns the source there |
| `ParamAttackTime` | `0.30` | Seconds to travel 0 to ±1 while the matching key is held (0 = instant) |
| `ParamReleaseTime` | `0.30` | Seconds to travel ±1 back to 0 after release (and the base reverse rate) |
| `ParamReverseMultiplier` | `4.0` | Toward-zero step multiplier on a direction switch (gated on autocenter, min 1) |
| `ParamAutocenter` | `true` | `true` releases back to zero. `false` cruises (holds the last value) |

`_rampedAccum` is dropped three ways. `Clear()` drops it wholesale on every profile switch (`InputService.ResetRuntimeStateForProfileSwitch` calls `InputManager.ClearSourceKindRuntime`), so a ramped axis snaps to neutral on the next read after one. An engine stop leaves it alone. `ResetForSlot(slot)` drops every entry for one slot, and that is what the row-replacement path calls, because PadForge replaces a slot's rows wholesale rather than editing one in place. `ResetForRow(slot, target)` is the finer-grained twin, kept for a caller that edits a single row. Dropping the accumulator itself, rather than its frame-replay stamp alone, is deliberate: a re-authored row otherwise resumed the previous occupant's cruise position on the next tick. When controllers close up after a deletion, `InputManager.MoveRowStates` takes each one's entries along to its new number.

Every one of those methods swaps in a fresh dictionary instead of clearing in place. The dictionaries are mutated by the poll thread while `Clear` runs on the UI thread, and clearing a plain `Dictionary` under a concurrent writer can corrupt its buckets and hang a later lookup in an infinite loop. A poll tick still holding the old reference writes into an orphan that is about to be collected, which is exactly the state the reset wanted dropped.

#### UI surface

`MappingSourceItem.cs` (the `MappingSourceItem` ViewModel) exposes `Ramped` in the Kind dropdown via `KindOptions` (label `Pad_Mapping_Kind_Ramped`). `IsRampedKind` and `UsesUpDownKeys` (true for both Incremental and Ramped) gate the Up/Down key pickers, which bind the row's `KeyInputsView`: the slot's inputs that read as a key. The envelope controls bind to `ParamAttackTime` and `ParamReleaseTime` (sliders 0-5 s, the range the model clamps to), `ParamReverseMultiplier` (1-10), and `ParamAutocenter`. A pick or a recording lands a key with the controller it came from (`MappingSourceItem.SetParamKey`), and each key picker resolves its entry on that controller (`MappingDisplayResolver.FindChoiceOnDevice`). The source then follows its keys (`FollowKeysDevice`): it names the controller they share, or none when they read different controllers or any controller. Step 3 reads a source that names none on the passes of the devices that answer the wildcard, or on every pass where no online device answers (`KeysStandIn`), a gated one only on a pass that has its gates' axes. A row read once a frame reads an ungated one on the pass in hand, a bipolar pair of them on a slot no device answers for included, and a gated one on each answering device that has its gates' axes (`ReadsKeysOnPassInHand`). The per-frame replay keeps one tick a frame however many passes read it, and a layer-exit commit's read ticks under a stamp of its own. A key saved before keys carried a controller takes the controller of the entry its picker shows once the row's input list is in and carries the source's own controller (`AdoptLegacyKeyDevices`, from `MappingItem.RefreshExtraSourceInputs`, held while a load fills the row between `BeginLoadRow` and `EndLoadRow`). It reads on the source's controller until then, or for good when no listed controller offers its input or the list never carries the source's controller. An extra source that followed its keys away from the controller its Descriptor was picked on remembers that controller and its name, and saves the controller as `DescriptorDeviceGuid` while it sits on another device. It returns there when its kind goes back to one that reads the Descriptor (`RestoreDescriptorController`), and it follows its keys again when its kind returns to Incremental or Ramp, since the keys are kept across the trip. A load moves nothing.

#### TickToggle: the Toggle latch (#461)

`SourceKindRuntime.TickToggle` (`PadForge.Engine/Common/Mapping/SourceKindRuntime.cs`) latches a source's Direct read. The evaluator reads the source the way Direct does, decides whether it is pressed, and passes that with the level to hold:

| Target method | Press | Held level |
|---|---|---|
| `EvaluateForButtonTarget` | `SourceCoercion.EvaluateForButtonTarget` with the caller's threshold, the Direct read | pressed |
| `EvaluateForTriggerTarget` | `SourceCoercion.EvaluateForTriggerTarget` at or past `TogglePressLevel` | `1` |
| `EvaluateForBipolarAxisTarget` | `EvaluateBipolarKind("Direct", ...)`, the whole Direct branch with its descriptor promotions and axis-frame flip, at or past `TogglePressLevel` in magnitude | `+1` or `-1`, the sign of the latching read |

`TogglePressLevel` is `SourceCoercion.EffectiveThresholdPercent(src, 50) / 100`: the source's own `DeadZone` when one is set, otherwise half travel.

State lives in `_toggleState`, keyed `(slot, target, layer, srcIdx)`, an empty layer reading as Base, so a same-target row on another shift layer keeps a latch of its own. The accumulators keep `(slot, target, srcIdx)`. The latch flips on the rising edge of a press, the rule the macro Toggle (`MacroTriggerMode.Toggle` in `InputManager.Step4b.EvaluateMacros.cs`) and the shift-layer Toggle activator already follow. An any-device source is read once per device on the slot in one frame, so a frame's press is the OR of its reads, and `FlippedThisFrame` allows one flip per frame. `BuildCustomContribsForButton` reads every device for a Toggle source instead of stopping at the first one that answers true, since a latched toggle always answers true on the first device (`InputManager.Step3.MappingSetEval.cs`). A frame with no read at all (a closed shift layer, a Base row a layer overrides, a suppressed input, an offline device) releases the latch, and the first frame back treats the input as already held, so a press that began unobserved never flips it. `Clear`, `ResetForSlot`, and `ResetForRow` drop it with the other per-row state. The UI previews pass no runtime, and a Toggle read without one returns rest.

`SourceEvaluator.IsDescriptorKind` names Direct, Toggle and Rapid Trigger as the kinds that read their own descriptor. `IsUnmappedDirect` counts a blank Toggle or Rapid Trigger as a blank position. `MappingItem.IsPrimaryDescriptor` keeps the Source picker and the Record button on a Toggle or Rapid Trigger row. The save and load paths route either primary through the descriptor branch with its kind (`MappingSourceItem.DescriptorKind`), a Rapid Trigger one with its `ParamRapidTriggerDistance`, and the legacy merge keeps an any-device Toggle or Rapid Trigger row as authored, as it does an any-device Direct row (`SettingsService.cs`).

#### TickRapidTrigger: Rapid Trigger (#482)

`SourceKindRuntime.TickRapidTrigger` (`SourceKindRuntime.cs`) runs libhmk's Rapid Trigger state machine (`matrix_scan` in `src/matrix.c`, the non-continuous mode, where the actuation point is also the reset point) over a source's Direct read. The evaluator passes three values:

| Argument | Button lane | Trigger lane |
|---|---|---|
| `pastActuation` | `SourceCoercion.EvaluateForButtonTarget` with the caller's threshold, the Direct read | the same read with a threshold of 50, the default Toggle's trigger lane uses |
| `depth` | `SourceCoercion.EvaluateForTriggerTarget`, the source's 0 to 1 pull | the same |
| `distance` | `MappingSource.EffectiveRapidTriggerDistance` (`MappingSource.cs`) of `ParamRapidTriggerDistance`, over 100: 1 to 50 percent, a stored value below 1 reading as the default of 10 | the same |

The button lane returns the pressed state and the trigger lane 1 or 0. `EvaluateForBipolarAxisTarget` rewrites the kind to Direct before dispatch, so a stick row, the Motion rows' one-way read included, reads the source as Direct.

`StepRapidTrigger` (`SourceKindRuntime.cs`) keeps libhmk's three `key_dir` modes: outside the zone, pressed, and released inside the zone. Outside, a read past the actuation point presses and records the depth. Pressed, a deeper read moves the recorded point down, and a rise of more than the distance releases and records the shallow point. Released, a shallower read moves the point up, and a push of more than the distance presses again. A read short of the actuation point leaves the zone from either side. Both comparisons are strict, as libhmk's are, so travel of exactly the distance changes nothing. Because the zone comes from the Direct read, the first press lands where a Direct row presses: an analog key at or past its deadzone (`AnalogKeyPressed`), an axis strictly past it, with Invert, Half and Either applied the Direct way.

State lives in `_rapidTriggerState`, keyed `(slot, target, layer, srcIdx)` as Toggle's is, so a shift layer's row starts from its own zone. An any-device source is read once per device on the slot in a frame, and each read folds into the frame: `FramePast` ORs the reads and `FrameDepth` keeps the deepest. A deeper read steps again from `BaseMode` and `BaseExtremum`, where the previous frame ended, and a shallower one returns the current result, so a frame steps once on its deepest read whatever order the devices come in. The pressed result only grows with depth, so no read returns more than the frame's last one, and the OR and max combines across devices agree with it. `BuildCustomContribsForButton` reads every device for the kinds `SourceEvaluator.ReadsEveryDevice` (`SourceEvaluator.cs`) names, Toggle and Rapid Trigger. A frame with no read puts the input back outside the zone, as Toggle's latch releases, and the next read presses at once if the input is past the actuation point, as a Direct row would. `Clear`, `ResetForSlot`, and `ResetForRow` drop the state with Toggle's. With no runtime (the previews), the button lane returns the Direct read and the trigger lane a full pull past the actuation point, so no preview advances the polling thread's state.

`SourceCoercion.IsRapidTriggerSource` (`SourceCoercion.cs`) names the inputs with press depth: `Axis N` and `Slider N` (the gamepad aliases fold to them), analog keys, a MIDI control change or pitch bend, touchpad pressure, and the Ring-Con squeeze and pull. On any other input both lanes read the source as Direct. The view models ask the same predicate before they offer the mode: `MappingItem.PrimaryKindOptions` and `MappingSourceItem.KindChoices` list Rapid Trigger only for such an input, or none yet, on a button-class row or one of the two gamepad trigger rows, and a row that picks an input without depth drops back to Direct. The touchpad X/Y rows count as button-class for the deadzone but evaluate every source through `EvaluateForBipolarAxisTarget` as a position, so they do not offer it.

### Steering Source Kinds

A bipolar-axis row whose source carries a steering `Kind` (`WindingStick`, `AngleToAxisX`, `AngleToAxisY`, `MotionLeanX`, `MotionLeanAuxX`) is evaluated by `SourceKindRuntime` instead of read directly. The source reads the whole 2D stick (X from `Descriptor`, Y from `ParamYDescriptor`, both stamped by `SettingsService.ApplySteeringKindToRow` from the stick's two rows on Base) or, for `MotionLeanX` / `MotionLeanAuxX`, gravity from `GravityProvider`, and projects to the row's virtual-stick channel. Where the row of the other direction is empty, or holds a button or an axis that rests at 0, `OtherStickAxis` names the stick's own other axis instead (0 and 1, 3 and 4). For a source on (Any Device) it asks where the axis rests on each device of the slot (`InputService.RestsOn`).

- **WindingStick** accumulates signed angular travel (`atan2` delta × deflection) into a per-row winding angle, unwinds it below full deflection, and remaps `|angle| / range × 2` raised to `Wind Power` to the output. The accumulator is unclamped, so an overwind holds lock until it unwinds back through the overshoot.
- **AngleToAxisX / AngleToAxisY** project the stick's half-plane angle (`atan2(x, |y|)` or `atan2(y, |x|)`) through the inner/outer angle deadzones, scaled by deflection. No accumulator. Only the at-lock state described below updates.
- **MotionLeanX** derives a lean angle from the gravity vector and the controller orientation (`asin` of the side component), through the lean deadzones. **MotionLeanAuxX** runs the same `TickMotionLean` with `aux: true` over the aux (Nunchuk / left Joy-Con) gravity twin.

Each tick also updates a per-row at-lock state machine (Enter/Exit edges + saturation magnitude). After the bipolar writes, `InputManager.Step3.SteeringLockFeedback` reads those edges and fires the opt-in feedback channels (rumble, impulse, lightbar, adaptive-trigger resistance). See [Steering](../guides/steering.md).

The steering math is original C# written from the geometry described in JoyShockMapper (`src/JoyShock.cpp`, `src/main.cpp`). No GPL code is incorporated.

### Motion Shake

Two descriptors read an accelerometer shake as a source (#364): `"Motion Shake"` on the body sensor and `"Motion Shake L"` on the aux sensor, which the picker labels contextually ("Nunchuk Shake" on a Wii Remote). Both constants live on `SourceCoercion` (`SourceCoercion.cs`), with `IsMotionShakeDescriptor` / `IsMotionShakeAuxDescriptor` as the predicates.

The envelope is computed App-side, beside the gravity EMA on the same tick under the same lock (`InputService.UpdateShakeState`, `InputService.cs`), and handed to the engine through `SourceCoercion.ShakeEnvelopeProvider` / `ShakeEnvelopeProviderAux`. The math is a slow magnitude baseline (EMA, alpha 0.02) subtracted from the instantaneous accel magnitude, normalized against 2 g of deviation (19.6 m/s²) and clamped at 1, then max-combined with the previous envelope decayed at a 150 ms time constant. The decay is what bridges the magnitude's zero crossings during an oscillating shake: Dolphin's canonical emulated shake is 10 cm of travel at 6 Hz (`InputCommon` `Force.cpp`, `Shake::Shake`), so raw thresholding would flutter at twice that rate. An unknown device or a device with no accel yet reads 0.

`ReadShakeEnvelope` (`SourceCoercion.cs`) applies the per-source sensitivity and clamps to `[0, 1]`. The envelope is unsigned by nature, so `HalfAxis` and `Invert` have nothing to point at and are not applied. Per target class:

| Target class | Shake handling |
|---|---|
| Bipolar axis (`SourceEvaluator.EvaluateBipolarKind`, which `EvaluateForBipolarAxisTarget` calls, kinds `MotionShake` / `MotionShakeAux`) | The envelope straight through, `[0, 1]` |
| Trigger | No shake branch. `EvaluateForTriggerTarget` falls through to `SourceCoercion`, whose unipolar read does not recognize the descriptor and returns 0 |
| Button (`SourceCoercion`) | Fires above the per-source `DeadZone`, or `ShakeButtonDefaultThresholdPercent` (25, about 0.5 g of deviation) when none is set. The generic axis default would make a gentle bump a press |

### TryParseIntStatic

```csharp
private static int TryParseIntStatic(string value, int defaultValue)
```

Memoized integer parse for tuning strings. It runs `int.TryParse` (invariant culture) once per distinct string, caches the outcome in `s_intParseCache` (4096 entries, past which values still parse but are not cached), and returns `defaultValue` for null, empty, or unparseable input. Step 3 uses it for `AxisToButtonThreshold` and the per-mapping deadzones (`GetMappingDeadZone`). `ParseDescriptor` reads the index with `int.TryParse` directly.

### Deadzone Processing

```csharp
private static void ApplyDeadZone(ref short axisX, ref short axisY,
    double deadZoneX, double deadZoneY,
    double antiDeadZoneX, double antiDeadZoneY, double linear,
    double maxRangeX, double maxRangeY,
    double maxRangeXNeg, double maxRangeYNeg,
    double[] lutX, double[] lutY,
    DeadZoneShape shape)
```

Six deadzone shapes, selected via `PadSetting.LeftThumbDeadZoneShape` / `RightThumbDeadZoneShape`:

| Shape | Algorithm | Use Case |
|---|---|---|
| `Axial` | Independent per-axis deadzone (`ApplySingleDeadZone` on X and Y separately) | Simple per-axis (legacy) |
| `Radial` | Elliptical distance check `(nx/dzX)^2 + (ny/dzY)^2 < 1`, raw pass-through outside | Circular deadzone |
| `ScaledRadial` | Same elliptical check + rescales magnitude from `[dzR, mrR]` to `[0, 1]` | Smooth circular with no jump at deadzone edge. Default (`"2"`), and the fallback for an empty or out-of-range value |
| `SlopedAxial` | Per-axis DZ scales with other axis magnitude: `effDzX = dzXn * magY` | Cardinal direction locking |
| `SlopedScaledAxial` | Same + rescale from `[effDz, mr]` to `[0, 1]` | Cardinal lock without jump |
| `Hybrid` | Stage 1: Scaled Radial (center noise removal) then Stage 2: Sloped Scaled Axial (cardinal precision) | Best of both approaches |

**Post-deadzone pipeline.** `Axial` runs the per-axis `ApplySingleDeadZone`, which is unchanged: curve, then `output = adzNorm + remapped * (1.0 - adzNorm)`, then linear, then `sign * output * 32767.0` clamped to `short`.

The five shaped paths run `ApplyPostDeadZone`, and since 4.3.0 (#330) their anti-deadzone floors the stick **pair** by radial magnitude rather than each axis on its own:

1. **Sensitivity curve**, per axis, and only past the deadzone gate (`rem > 0`). An authored curve may carry a point at x=0 with y > 0, so looking it up at rest would reopen the rest drift the guard exists to stop
2. **Pair magnitude**: `pairMag = sqrt(remLutX^2 + remLutY^2)`, taken post-curve so the floor stays exact at every curve
3. **Ramp factor**: the raw pair's elliptical distance `sqrt((nx/dzX)^2 + (ny/dzY)^2)`, clamped at 1, scaling the configured anti-deadzone. Outside the deadzone ellipse it is 1 and the floor is the plain radial floor. Inside it scales down linearly, so a Sloped shape's center passthrough cannot snap to 20% of range the moment a pull crosses the ellipse. Both axes at zero deadzone ramp at full strength
4. **Radial floor** per axis: the vector magnitude maps `pairMag -> adz + pairMag * (1 - adz)` with direction preserved, computed as `remapped * ((adzNorm + pairMag * (1 - adzNorm)) / pairMag)`. On-axis (`pairMag <= remapped`) it collapses to the scalar formula so single-axis output is bit-identical to the pre-#330 pipeline, and at or past full deflection the floor adds nothing. `remapped <= 0` returns 0 outright, anti-deadzone or not
5. **Linear adjustment**: `output = remapped * linearFactor + floored * (1.0 - linearFactor)`
6. **Scale and clamp**: `sign * output * 32767.0`, clamped to `short` range

Flooring each axis alone forbade the band (0, anti) per axis, which cut wedge-shaped gaps out of a slow circle at every cardinal: the minor axis jumped from `-anti` to `+anti` as it crossed zero.

**Independent max range:** Each axis has separate positive and negative values. Input sign selects: `nx >= 0 ? maxRangeX : maxRangeXNeg`. Allows asymmetric stick range (e.g., less travel in one direction).

### Trigger Deadzone

```csharp
internal static ushort ApplyTriggerDeadZone(ushort value, double deadZone, double antiDeadZone,
    double maxRange, double[] lut = null)
```

The value passes through unchanged when `deadZone <= 0`, `antiDeadZone <= 0`, `maxRange >= 100`, and there is no LUT. Otherwise:

1. Normalize to 0.0–1.0
2. Zero guard: a released trigger (`norm <= 0`) returns 0 before anything else. With the shipped `deadZone == 0` default the strict `<` below never fired, so an anti-deadzone shipped a permanent phantom pull while the preview showed zero (#330 audit)
3. Deadzone: values below threshold zeroed
4. Max range: cap input ceiling
5. Remap from `[dzNorm, maxNorm]` to `[0, 1]`
6. Sensitivity curve LUT (if provided)
7. Anti-deadzone: offset output minimum
8. Scale to 0–65535 and clamp

### Raw Value Extraction

```csharp
private static int GetRawValue(CustomInputState state, MappingDescriptor desc,
    string deviceGuid, int slotIndex)
```

Returns unsigned 0–65535. The device GUID and slot index are there for the POV case, which reads through `GripPov`:

| Source | Value |
|---|---|
| Axis | `state.Axis[index]` |
| Slider | `state.Sliders[index]` |
| Button | 65535 (pressed) or 0 (released) |
| POV | `PovDirectionToAxisValue`. Up/Left = 0, Down/Right = 65535, inactive = 32767 |

On the evaluator side (`SourceCoercion`), a plain descriptor (`Button N`, `Axis N`, `Slider N`, or `POV N` with a direction, one to three digits, `IsPlainTypeIndexGrammar`) skips the descriptor-family tests and goes straight to the type-index read. `TryPlainTypeIndex` keeps each parse in a per-thread table of 1024 entries keyed by the string's identity (`PlainParseSlots`), which never grows, so a read allocates nothing. No family claims one of these shapes, and tests hold every family test to rejecting them.

### Raw-HID Mapping (Extended / Nintendo)

```csharp
internal static void MapInputToExtendedRaw(ref RawHidState raw,
    CustomInputState state, PadSetting ps,
    CustomControllerLayout cfg,
    MappingSet mappingSet, string thisDeviceGuid, int slotIndex)
```

`InputManager.Step3.UpdateOutputStates.cs`. Serves both Extended raw-surface slots and Nintendo slots (which ride the same raw-HID data path with a fixed catalog profile). Writes into the caller-owned `raw` (the per-setting `us.RawHidScratch`), starting with `raw.Clear()` so POVs begin centered. The caller republishes into `us.RawHidOutputState` only on content change, keeping the published arrays immutable after publish. Uses dictionary-based mappings (`ps.GetRawMapping("RawAxis0")`, etc.) instead of fixed gamepad field names. Sizes its axis, button, and POV arrays from `CustomControllerLayout`, capped at 8 axes, 128 buttons, and 4 POVs (`EnsureRawShape`). The trailing `mappingSet` / `thisDeviceGuid` / `slotIndex` arguments hand the v3.2 `MappingSet` evaluator the context it needs to resolve multi-source rows that target Extended channels.

- **Axes**: `MappingSet` row first (`TryEvaluateMappingSetRawTrigger` for trigger slots, `TryEvaluateMappingSetBipolarAxis` for the rest), then the legacy `RawAxis{i}` / `RawAxis{i}Neg` pair through `MapToRawTriggerAxis` (trigger slots, which rest at `short.MinValue`) or `MapToThumbAxisWithNeg`. No `NegateAxis`: `SubmitGamepadState` flips stick Y on the gamepad path, and the raw submit paths (`SubmitRawHidState`, `ExtendedReportPacker`) do not.
- **Buttons**: `TryEvaluateMappingSetButton` first, then the legacy `RawBtn{i}` descriptor through `MapToButtonPressed`, set via `raw.SetButton(i, true)`. Buttons in the layout's `TriggerClickButtonMask` (ZL/ZR on the Switch Pro) default to a 0% threshold, so any nonzero trigger value presses them. An explicit per-row threshold still applies.
- **POVs**: Direction buttons (`RawPov0Up`, etc., `MappingSet` row first through `EvalRawDirection`) combine into an eight-way POV value (0, 4500, … 31500 centidegrees, -1 = centered) via `DirectionToContinuousPov()`
- **Deadzones**: Each stick runs `ApplyCenterOffset`, the #174 circular reshape (sticks 0 and 1 only), and the shaped `ApplyDeadZone`, reading the Left/Right Thumb fields for sticks 0 and 1 and the `RawStick{g}*` keys for the rest. Each trigger runs `ApplyTriggerDeadZone` from the Left/Right Trigger fields or the `RawTrigger{g}*` keys. The pre-tuning axes are copied to `HardwareAxes` first.

### KBM Mouse Lanes: Flick Stick and the Absolute Touchpad Pointer

`MapInputToKbmRaw` fills several mouse lanes besides the relative deflection lane (`MouseDeltaX/Y`): gyro counts (`MouseGyroX/Y`, #79), touchpad rate counts (`MouseTouchX/Y`), the flick stick, the Wii IR absolute pointer (#146, Base row only, checked first), the absolute touchpad pointer, and the stick trackball coast (`MouseStickCoastX/Y`, #291). This section covers the flick stick and the touchpad pointer, both resolved layer-aware through `FindActiveRowForTarget`.

The gyro and touchpad rate lanes read the row's Invert on Hold modifier the way the row's bipolar evaluator does (`LaneRowInverted`: a modifier on a row of several sources, or one whose value ignores the pass, is an "(Any Device)" modifier across the slot), and flip both counts. The gyro and touchpad rate lanes sum every device pass, so each reads a source on one pass only (`LaneDeviceState`, the row evaluators' `SourceMatchesDevice` rule). A source pinned to a device reads on that device's own pass, so a pinned gyro read on a keyboard's pass too no longer turns the cursor twice. An "(Any Device)" source reads the pass's device only when that device answers any-device sources, so a pen tablet's touchpad never drives an "(Any Device)" trackpad row. An offline device contributes nothing.

**Flick stick (#225).** `TickFlickStickSources(state, mappingSet, thisDeviceGuid, slotIndex)` ticks every "Flick Stick" source on the active `KbmMouseX` row through `SourceKindRuntime.TickFlickStick` and sums the result into `KbmRawState.MouseFlickX`, a dedicated exact-counts lane, additive and independent of the velocity/absolute chain. The tick emits calibrated mouse counts (counts-per-360 on the source), not a `[-1..+1]` deflection. The same sources read as 0 through the coercion path, so a mixed gyro+flick row still sums its other sources normally. `KeyboardMouseVirtualController` forwards the counts 1:1 via `AccumulateMouseMoveInput`, bypassing the deflection lane's cursor rate (`MouseStickPixels`) and its sub-pixel accumulator, because the engine tick already carries its own sub-count residual and scaling would break the flick = exact camera angle contract. Layer hosting is the headline: while the hosting layer is off the row never evaluates, the tick's frame-sequence gap detection re-arms on the next engage, and no residual counts are emitted. The flick state is keyed by the row's layer as Toggle's is (`_flickState`), so a Base row and a layer's row on the same source never share an engaged flick. The source's own **Invert** flips the flick, as the bipolar evaluator turns every other source, and the row's Invert on Hold modifier flips the flick part with the rest of the row (`LaneRowInverted`).

**Absolute touchpad pointer (#9 B-15).** `FindEngagedTouchpadPointerSource` looks for an engaged "Touchpad N Pointer" source on the active `KbmMouseX` / `KbmMouseY` row and, while a finger is in contact inside the source's window, routes the evaluated position to the absolute-cursor channel (`KbmRawState.MouseAbsX/Y` + `MouseAbsValid`), the same channel the Wii IR pointer drives. The claim is engagement-gated so a row mixing relative sources (gyro, a stick) with a pointer source keeps its relative delta while no finger is down. Only the `MouseDeltaX/Y` lane yields to the claim: the gyro, touchpad-rate, and flick count lanes tick before it and are not gated by it, and an IR pointer source on the Base row is checked before the touchpad pointer. The moment a finger lands, the row routes absolute and warps the cursor (Steam's `mouse_region` behavior). Delivery is `SetCursorPos` over the primary monitor in `KeyboardMouseVirtualController`. A lifted finger leaves the lane unclaimed and contributes no delta, so the cursor holds its last position.

---

## Mouse Cursor as a Mapping Source

*How the desktop cursor position becomes a `[-1..+1]` mapping source (#107): a 200 Hz App-side sampler publishes the normalized position, and the engine reads it per row through `SourceCoercion`.*

"Mouse Position X" / "Mouse Position Y" are absolute-position sources, not the relative `Mouse Speed X/Y` motion deltas a mouse already exposes. They read the desktop cursor's distance from the primary-monitor center, normalized so a stick target tracks the cursor. The feature splits across two layers: `CursorControlService` (App) samples and publishes, `SourceCoercion` (Engine) reads and tunes. They communicate through one static delegate hook, `SourceCoercion.MouseCursorProvider`, with no engine dependency on the App's Win32 code.

### CursorControlService (the sampler)

**File:** `PadForge.App/Services/CursorControlService.cs`

A single `System.Threading.Timer` ticks every `SampleIntervalMs = 5` (200 Hz) while there is demand, and stops otherwise. The demand gate at the top of `Tick()`: with no pin or clamp engaged and no `MouseCursorProvider` read for `ProviderIdleMs = 2000`, the timer stops (`_samplerIdle`) and the tick returns before any monitor or cursor syscall. A provider read (`WakeSampler`) or a pin/clamp engage restores the 5 ms period at once, so the first read after an idle stretch sees at most one stale sample. While awake, each `Tick()`:

1. Resolves the primary monitor via `TryGetPrimaryRect`: `MonitorFromPoint((0,0), MONITOR_DEFAULTTOPRIMARY)` then `GetMonitorInfo`, returning `rcMonitor`. Re-queried every tick, so a resolution change is picked up on the next sample with no `WM_DISPLAYCHANGE` hook. Returns early if the monitor can't be resolved (the previously published sample stays).
2. Enforces the cursor-write contracts (`EnforcePin`, `EnforceClamp`) **before** sampling, so the published value reflects the post-write position.
3. Samples the cursor with `GetCursorPos`.
4. Normalizes against the stick range (±1 at 10% of screen width, unclamped) and publishes. A failed `GetCursorPos` or a zero-width rect returns first and leaves the previous sample.

**Normalization.** Center is the monitor-rect midpoint. The divisor is `div = w / 10f` where `w` is the monitor **width**, used on both axes:

```csharp
_normX = (p.X - centerX) / div;
_normY = (p.Y - centerY) / div;   // same width/10 divisor, not height
```

So sensitivity 1.0 reaches full deflection at 10% of screen width from center, and the vertical full-deflection distance equals that same pixel span (10% of width, not 10% of height). The published value is **unclamped**. A cursor near the edge or on a secondary monitor reads past `±1` and pins at the boundary only after the engine-side clamp.

**DPI.** The app declares PerMonitorV2 awareness in `app.manifest`, so `GetCursorPos` and `GetMonitorInfo` both return physical pixels. The normalization is straight pixel arithmetic with no DPI conversion, and it stays correct on a scaled primary monitor.

**Lock-free publish.** The sample is two independent `volatile float` fields, `_normX` and `_normY`, not a struct or tuple. A reader that catches a torn pair (X from tick N, Y from tick N−1) sees at worst one stale axis for one 5 ms tick. The axes are independent, so this is acceptable and avoids a lock on the read path.

**Lifecycle and the provider hook.** `InputService` owns the instance: it constructs `CursorControlService` when the engine starts and disposes it on stop.

| Step | Action |
|---|---|
| Constructor | Sets the static `Active = this`, wires `SourceCoercion.MouseCursorProvider` to a lambda that stamps `_lastProviderReadMs`, calls `WakeSampler()`, and returns `(_normX, _normY)`, then starts the timer (due time 0, period 5 ms) |
| `Dispose` | Sets `_disposed`, clears `Active` (only if it is this instance), sets `MouseCursorProvider = null`, disposes the timer |

While no service is alive the provider is null, and every engine-side reader returns 0 (center).

### Cursor-write ownership (pin / clamp / recenter)

The same service owns the cursor-**write** macro actions (#108 recenter, #109 pin, #110 region clamp, and the #9 Move Mouse to Position warp). Pin and clamp are enforced inside the sampler's tick before it samples, so those writes cannot race the read. Recenter and the warp are one-shot `SetCursorPos` calls made on the engine thread when the macro action runs. While `_currentMacroSlotRestricted` is set (a restricted peer feeds the slot or triggers one of its macros), all four are skipped, and a pin or clamp step only ends the hold that a macro of the same controller has (`LetPointerGo`). Each write entry point is invoked from a Step 4b macro action through the static `Active` instance:

| Macro action (`MacroActionType`) | Service method | Behavior |
|---|---|---|
| `MouseRecenter` | `RecenterCursor(centerX, centerY)` | Fires once per press. `SetCursorPos` snaps the selected axes to primary-monitor center. An unselected axis keeps its current coordinate |
| `MouseFixPosition` | `TogglePin(mode, x, y)` | Sticky toggle. While engaged, `EnforcePin` checks the pinned axes each tick before sampling and moves the cursor back to the pin target when it has moved off it |
| `MouseLimitRegion` | `ToggleClamp(mode, insetX, insetY)`, or `SetClamp(engaged, mode, insetX, insetY)` when `LatchDirection` is `On` or `Off` | Toggle (the default) flips the clamp. On and Off set it outright, so an engage and release pair cannot invert. While engaged, `EnforceClamp` keeps the cursor inside the per-edge inset rectangle on the clamped axes, writing only when an axis is outside |
| `MoveMouseToScreenPosition` | `MoveCursorTo(x, y)` | Fires once per press. One `SetCursorPos` to a coordinate the action's `MouseX` / `MouseY` setters already clamped on-screen |

`EnforcePin` and `EnforceClamp` run after the demand gate and the monitor lookup, before the cursor is sampled, so the next published sample already reflects the write. A pinned axis reports its pin coordinate, and a clamped axis never reports a position outside the inset rectangle. The `_isPinned` / `_isClamped` enable flags are `volatile bool`. The mode and coordinate fields are published before the flag is set true, so a tick that sees the flag turn on also sees a consistent config (release-on-write, acquire-on-read on the bool). An On-direction `SetClamp` on an engaged clamp rewrites the mode and insets in place while the flag stays true. See [Step 4b: EvaluateMacros](#step-4b-evaluatemacros) for the macro state machine that calls these.

### Engine read side (SourceCoercion)

**File:** `PadForge.Engine/Common/Mapping/SourceCoercion.cs`

A "Mouse Position" descriptor is a first-class `MappingSource` like any other, resolved through the same multi-source row machinery as Step 3's `MappingSet` evaluator (combine modes, custom formulas, shift layers). Three pieces wire it in:

- **Classification.** `ClassifyDescriptor` returns `SourceType.MouseCursor` for any descriptor starting with `"Mouse Position "`. The check sits after the `Gyro ` check and before `Midi ` so the prefix ordering is unambiguous.
- **Predicate.** `IsMouseCursorDescriptor(descriptor)` is a prefix test for `"Mouse Position "`. Its one caller is the Sticks & Triggers section's preview, `InputService.MouseCursorStickValue`. The per-source Sensitivity slider's visibility binds the view models' own `IsMouseCursorSource` check, and the three reader branches test the prefix inline.
- **Reader.** `ReadTunedMouseCursor(MappingSource src)`:

```csharp
var (normX, normY) = MouseCursorProvider();          // (0,0) when unwired
float baseVal = descriptorEndsWith(" X") ? normX
              : descriptorEndsWith(" Y") ? normY : 0f;
float v = baseVal * (float)src.MouseCursorSensitivity; // per-source multiplier
return Clamp(v, -1f, +1f);
```

`MappingSource.MouseCursorSensitivity` is a per-source `double` (default `1.0`, stored as an XML attribute). Invert is **not** applied here. The public `Evaluate*` wrappers apply it, matching the gyro and generic-axis paths.

The three internal readers dispatch to `ReadTunedMouseCursor` per target class:

| Reader (target class) | Mouse Position handling |
|---|---|
| `ReadAsBipolar` (stick / bipolar axis) | Returns `ReadTunedMouseCursor(src)` directly. `EvaluateForBipolarAxisTarget` then negates for Invert |
| `ReadAsUnipolar` (trigger) | Returns `Math.Abs(ReadTunedMouseCursor(src))`. `EvaluateForTriggerTarget` applies `1 - raw` for Invert |
| `ReadAsBool` (button / D-pad) | Fires when `Math.Abs(ReadTunedMouseCursor(src))` > `Max(threshold, 1) / 100`. The threshold is the per-source `DeadZone`, except that 0 and the untouched default 50 fall back to the global activation threshold (`EffectiveThresholdPercent`) |

This matches the gyro source, which is read by its own tuned reader (`ReadTunedGyroRate`) rather than the generic axis path. The Sticks & Triggers section's live preview, `InputService.MouseCursorStickValue`, reads each matching Mouse Position source through `SourceEvaluator.EvaluateForBipolarAxisTarget` (component select, sensitivity, clamp, Invert, and the per-source gates), skips postponed or consumed sources, and negates Y, so the preview tracks the cursor without re-running the per-slot multi-source dedup.

> **Status:** the cursor → stick runtime is hypothesis-under-test. The sampler, normalization, and reader paths are verified against the code, but the end-to-end cursor-to-virtual-stick behavior has not been validated in a live game.

### 3.6.0 device-family sources

The 3.6.0 device work added four `SourceType` values to `SourceCoercion.SourceType` (`SourceCoercion.cs` ~24-174), each a first-class `MappingSource` resolved through the same multi-source row machinery as Mouse Position:

| `SourceType` | Descriptor strings | Read from | Range |
|---|---|---|---|
| `IrPointer` (#146) | `"IR Pointer X"` / `"IR Pointer Y"` | `CustomInputState.Ir` (per device) | bipolar `[-1, +1]` |
| `BalanceBoard` (#146) | `"Balance Total Weight"` / `"Balance Lean X"` / `"Balance Lean Y"` | Wii Balance Board corner load cells on the stick axes + per-board kg calibration | weight unipolar `[0, 1]`, lean bipolar `[-1, +1]` |
| `JoyConIr` (#151) | `"IR Brightness"` | `CustomInputState.JoyConIrIntensity` (per device) | unipolar `[0, 1]` |
| `JoyCon2Mouse` (#154) | `"Mouse Motion X"` / `"Mouse Motion Y"` | `CustomInputState.JoyCon2MouseDX` / `DY` (per device), also a WingMan Warrior's spin dial | bipolar `[-1, +1]` windowed velocity (16,000 counts/s = full scale, #331) |

`ClassifyDescriptor` (`SourceCoercion.cs`) matches these prefixes in order after the `Mouse Position ` check: `Mouse Motion ` → `JoyCon2Mouse`, `Mouse Gesture ` → `MouseGesture`, `IR Pointer ` → `IrPointer`, exact `IR Offscreen` → `IrOffscreen`, exact `IR Brightness` → `JoyConIr`, `Balance ` → `BalanceBoard`, then `Midi `. IR Pointer, IR Brightness, and Mouse Motion read per device, so two remotes or two Joy-Cons on one slot keep separate pointers / deltas. `IrPointer` is read through its own tuned, slot-scoped reader `ReadTunedIrPointer` (sensor-bar offset and smoothing are per-(device, slot) Pointer-tab settings), the same pattern as `ReadTunedMouseCursor` and `ReadTunedGyroRate`. A `Calibrated` aim skips the sensor-bar offset. While no dot pair is seen, the reader serves the last value it read for that device, slot and axis, after smoothing and before the row's sensitivity, where it returned 0 before. `ForgetIrPointerForDevice` (`SourceCoercion.cs`) drops a removed device's held values beside the trackball reset in `NeutralizeMappedOutputsFor`.

---

## Shift Layer Activators and the Cycle Cursor

*How a slot's `MappingSet` decides which shift layer is active each frame, and how the #119 Cycle cursor walks a queue of layers.*

This is the Step 3 companion path. At the start of each per-device pass, `ApplyMappingSetToGamepad` (in `InputManager.Step3.MappingSetEval.cs`) calls `ResolveActiveLayerMask` to pick the layer mask in force for this slot and device, then rows whose `LayerMask` does not match are skipped. The activator configuration is static data in `MappingSet.ShiftActivators`. The engaged/latched/cursor state is per-slot runtime that resets on launch, profile switch, and slot-index compaction. See [Shift Layers](../guides/shift-layers.md) for the user-facing configuration.

Since 4.1.0 the gamepad pass is not the only layer-aware dispatch. The five non-gamepad per-VC output evaluators (Extended, MIDI, Keyboard+Mouse, VR, Touchpad) resolve each target's row through `FindActiveRowForTarget`, which picks the same row `ApplyMappingSetToGamepad` would: the engaged layer's row when it has sources, the Base row under `InheritUnmapped` fallthrough, or a suppressed result (replace mode / `NoInherit`) that tells the caller to skip the legacy per-key descriptor fallback so replace-mode suppression cannot leak the Base mapping back in (#221). They previously hard-filtered to Base via `FindBaseRowForTarget`. The engaged mask is read through the pure `GetEngagedLayerMask`. The activator tick already ran on the slot's gamepad pass, so these reads never re-tick the state machine.

### The ShiftActivator DTO

**File:** `PadForge.Engine/Data/ShiftActivator.cs`

A `MappingSet` carries a list of `ShiftActivator` objects, one per layer. Each activator names the layer it engages via `LayerMask` (default `"Shift"`) and the input that engages it (`DeviceGuid` + `Descriptor`). `DeviceGuid` may differ from the device the gated sources live on, so cross-device activation is allowed. `LayerName` is the display label, defaulting to `LayerMask` on creation but editable independently (e.g. `LayerMask="Shift1"`, `LayerName="Pit Stop"`).

| Field | Default | Purpose |
|---|---|---|
| `DeviceGuid` / `Descriptor` | `""` | Device + input that owns the activator. Empty `Descriptor` = input-less Passive layer |
| `Mode` | `"Hold"` | `Hold` / `Toggle` / `Custom` (Latch) / `Cycle` / `Sticky` / `Passive` (No Button) |
| `LayerMask` | `"Shift"` | Layer this activator engages, matched against each `MappingRow.LayerMask` |
| `LayerName` | `""` | Display name on the layer tab |
| `InheritUnmapped` | `false` | `false` = layer REPLACES Base. `true` = overlay-with-fallthrough (see below) |
| `Kind` | `"Button"` | `Button` / `Chord` / `Axis` read mode (v2) |
| `ChordSecondDeviceGuid` / `ChordSecondDescriptor` | `""` | Second half of a `Chord` activator (cross-device allowed) |
| `AxisThreshold` | `0.5` | `Axis` kind engages when `|axis| >= AxisThreshold` (normalized [-1, 1]), or `pull >= AxisThreshold` on a trigger-class source read 0..1 (#443) and on an axis with `AxisRest` |
| `AxisRest` | `0` | The end the axis rests at: `-1` the low one, `1` the high one, `0` neither. A pedal or a throttle does not say which, so `ShiftActivatorDialog` stores the end the axis stands at on Save (`EndAxisRestsAt`), and the pull counts from there. Unread with `AxisHalf` |
| `AxisHalf` / `AxisInvert` | `false` | `AxisHalf` makes the `Axis` kind direction-aware: only one signed half engages, `AxisInvert` picks the negative half |
| `GateDescriptor` | `""` | A second button that must also be held for an `Axis` activator to engage. Ignored by `Button` / `Chord` |
| `Gate2Descriptor` | `""` | A third input that must also be held, on every kind. Read against the activator's own device and checked before the `Kind` dispatch |
| `Gate3Descriptor` | `""` | A fourth input that must also be held, on every kind, read as `Gate2Descriptor` is. An imported profile can open a layer with four inputs |
| `DelayMs` | `0` | Hold-to-engage debounce. The input must stay down this long before the layer changes. The edge modes other than `Cycle` fire through `ComputeActivatorFire` (long-press fires once at `DelayMs`) |
| `DoublePressMs` | `0` | When greater than zero, only the second press of a press-release-press pair inside this window counts as engaged |
| `FireOnRelease` | `false` | Edge modes fire on the release instead of the press. `Toggle`, `Custom`, and `Sticky` do it through `ComputeActivatorFire(..., fireOnRelease)`, where `DelayMs` gates the press that arms the release. `Cycle` moves both step edges to the release through `CycleStepEdge` and ignores `DelayMs` |
| `ReleaseDelayMs` | `0` | `Hold` keeps the layer engaged this long past the release. A re-press inside the window cancels the pending disengage |
| `HostLayerMask` | `""` | The layer that must be engaged for this activator's press to count. Empty = any layer, every pre-v9 activator's behavior. `"Base"` = only from Base |
| `AutoCancelMs` | `0` | `Toggle` only. The toggle disengages by itself after this long with none of the layer's own rows active |
| `PostponeMapping` | `false` | `true` lets the activator's own source row fire alongside the layer change |
| `JumpToLayer` / `Color` | `""` | Legacy v2 jump target (now unused) and per-layer tab color |
| `CycleLayers` | `""` | Pipe-separated queue of layer masks for `Cycle` mode (`"Shift1\|Shift2\|Shift3"`) |
| `CyclePrevDeviceGuid` / `CyclePrevDescriptor` | `""` | The Previous button for `Cycle` mode (cross-device allowed) |
| `CycleWrap` | `true` | Cursor loops the ends together vs clamps |
| `CycleIncludeBase` | `false` | Whether Base is a stop in the rotation (see `ShiftCycleStepper`) |
| `Icon` | `""` | Single-grapheme glyph on the engaged-layer overlay. Empty falls back to `⇧` |

**Host-layer conditions (`HostLayerMask`).** An activator with a non-empty `HostLayerMask` engages only from that layer, which is what makes a Steam-style action-set graph expressible in the activator machinery itself: the same physical button carries a different activator per engaged layer. `UpdateActivatorState` (`InputManager.Step3.MappingSetEval.cs`) samples the gate on the raw rising edge, through `HostGateSatisfied`, and latches the verdict for the whole press in `rt.HostGateOpen[actIdx]`, cleared on the release. The latch matters both ways. A press that opens the gate stays open even though its own firing changes the layer, which `Hold` would otherwise oscillate on at tick rate. A press that finds the gate closed stays closed even if that layer becomes the host mid-hold, so entering a layer never conscripts an already-held button. A closed press also writes `false` into `WasDown`, which keeps the postpone suppression from consuming it, so the button's own mapping rows on the engaged layer fire instead. `Cycle`'s Previous button gets the same treatment through `HostGatePrevOpen` / `HostGatePrevRawWasDown`. `HostGateSatisfied` compares the host mask against the same engaged layer `ResolveActiveLayerMask` would return: `CustomLayer` when non-empty, otherwise the `LayerMask` of the activator at the tail of `Stack`, otherwise `"Base"`. A mask the slot no longer declares can never match, so the activator goes inert, and a same-named layer re-add revives it. A press that is a menu cell committed by leaving the host layer rises after that layer has ended, so `HostGateSatisfied` reads false for it, and `LayerExitCommitOpensActivator` opens the gate instead. It does so for a `Button` activator whose input is the cell and for a `Chord` whose two inputs are both such cells, each with no `Gate2Descriptor` or `Gate3Descriptor`. A `Cycle` whose Previous button is the cell opens its Previous latch the same way.

**Overlay vs replace (`InheritUnmapped`).** When a non-Base layer is active, the default (`false`) is REPLACE: only rows on that layer fire and every target the layer does not map outputs zero/false. Setting `InheritUnmapped = true` switches to overlay-with-fallthrough, so Base rows fall through for any target the active layer does not cover. In `ApplyMappingSetToGamepad`, "cover" means a matching-mask row that has at least one source or carries an explicit `MappingRow.NoInherit` flag. These covered targets are collected into a `shiftCoveredTargets` set each frame, and a Base row whose target is in that set is skipped. A matching-mask row with zero sources and `NoInherit = false` is transparent, so an author can write an "intentionally inherit" row without source data.

**A menu commit made by leaving a layer.** A menu set to a named layer sees that layer end one frame late, and Touch Release commits on the disengage, Steam's mode-shift-end commit, in a frame where the layer has already ended. The menu tick records such a commit with its layer for the length of the commit pulse (`NoteMenuCommitLayer` in `InputManager.MenuRuntime.cs`). After the row loop, `ApplyLayerExitCommitRows` takes, for each recorded layer, the row each target reads under that layer, through `FindRowUnderLayer`, the lookup `FindActiveRowForTarget` makes for the engaged layer. That is the layer's own row, or a Base row the layer lets through and the engaged layer does not already read. A row reads the committed cell as a source's input, as the Up or Down key of an Incremental or Ramp source (its other key reads released), or as an Invert on Hold modifier. Such a row runs through the per-target row evaluator (`EvaluateButtonRow`, `EvaluateBipolarAxisRow` or `EvaluateRawTriggerRow`) on a stand-in copy (`LayerExitCommitStandIn`) whose other sources read rest and whose settings come through `MappingRow.CopySettingsTo`, and merges into its target as a second contributor: a button ORs in, and an axis or trigger keeps the larger value. A Base row that two departed layers both reach merges once per layer. A stand-in's Incremental or Ramp source ticks once a frame under the departed layer's stamp (`SourceKindRuntime.UseCommitLayer`) and shares the accumulator of the engaged layer's row for the target. The value steps once a frame whoever reads it: the commit's keys join the engaged row's, so a key both hold counts once, and two departed layers that reach one Base row read their keys together. The non-gamepad evaluators merge the same result into their targets, the touchpad passthrough evaluator (`EvaluateTouchpadAxisRow`) included, and a Motion Pitch, Yaw or Roll row's commit turns with the departed row's own motion settings. An activator whose `HostLayerMask` is the departed layer and whose input is the committed cell opens its gate for the commit (`LayerExitCommitOpensActivator`), and so does a `Cycle`'s Previous button. The departed layer's other sources and rows stay inactive, and the rest of the frame keeps the new layer.

### Per-slot runtime state (`ShiftRuntime`)

The activator latch state does not live on the DTO. `InputManager.Step3.MappingSetEval.cs` holds a `private static readonly ShiftRuntime[] _shiftRuntime = new ShiftRuntime[MaxPads]`, one `ShiftRuntime` per VC slot, allocated lazily and sized to the activator count via `EnsureSize`.

| `ShiftRuntime` field | Meaning |
|---|---|
| `WasDown[i]` | Previous-frame down latch for activator `i` (also the Next-button latch in Cycle) |
| `ToggleOn[i]` | Toggle-mode engaged flag |
| `EngageStartTicks[i]` | Tick when the input went down, for the `DelayMs` debounce |
| `Stack` (`List<int>`) | Engaged-activator stack. Tail = most-recently-engaged (last-engaged-wins) |
| `CustomLayer` | Single-valued override set by Latch, Cycle, and the Switch Layer macro action (`ApplyMacroLayerSwitch`, #377). Non-empty wins over `Stack` |
| `CycleIndex[i]` | The shared Cycle cursor: `0` = Base, `1..N` index `CycleLayers` |
| `CyclePrevWasDown[i]` | Previous-button down latch (Next reuses `WasDown`) |
| `CycleLayersSplit[i]` / `CycleLayersSource[i]` | Cached split of `CycleLayers`, recomputed only when the source string changes (zero-alloc tick) |
| `StickyEngaged[i]` / `StickyConsumerActive[i]` / `StickyBaselines[i]` | Sticky engagement flag, consumer-held latch, and the cross-device engage-time snapshot |
| `HostGateOpen[i]` / `HostGateRawWasDown[i]` | The latched `HostLayerMask` verdict for the press, and the raw down state that detects its rising edge |
| `HostGatePrevOpen[i]` / `HostGatePrevRawWasDown[i]` | The same pair for a `Cycle` activator's Previous button |
| `DoublePressRawWasDown[i]` / `DoublePressAnchorTicks[i]` / `DoublePressActive[i]` | The `DoublePressMs` pair-detection state |
| `LongPressFired[i]` | One-shot latch for the `DelayMs` long-press fire |
| `AutoCancelLastActivityTicks[i]` | Last tick a layer row was active, for `AutoCancelMs` |
| `HoldLingerUntilTicks[i]` | Pending disengage deadline for `ReleaseDelayMs` |
| `LayerOutputTicks` | Per-layer last-output ticks (`ConcurrentDictionary<string, long>`). `StampLayerActivity` writes it when a non-Base row produces output (a button pressed, an axis past 10%, a trigger past 5%, a touchpad finger down): from the gamepad row write sites, from the four `TryEvaluateMappingSet*` evaluators that write every other row (Extended, keyboard and mouse, MIDI, VR, touchpad, and the Motion Pitch, Yaw and Roll rows), and from the keyboard and mouse slot's cursor lanes: a gyro mouse row that moved the cursor, a touchpad mouse row that moved it or holds a finger down inside its source's window (`SourceCoercion.TouchpadMouseFingerEngaged`, the gate the cursor read applies), a flick stick row that turned or is mid-flick, an IR pointer row while the remote sees the sensor bar, and an engaged touchpad pointer row. The `Toggle` auto-cancel reads it |
| `Version` | Bumped under `SyncRoot` on every `Stack` / `CustomLayer` write. `GetEngagedLayerMask` keys its per-slot memo on it, so repeated per-target lookups skip the lock while the engaged state is unchanged |
| `SyncRoot` | Per-instance lock guarding `Stack`, `CustomLayer`, and `CycleIndex` against UI-thread reads |

`SyncRoot` exists because the UI thread reads the live layer through `GetEngagedLayerMask` (used by the v3 visual overlay) while the polling thread mutates `Stack` / `CustomLayer`. `ClearAllShiftRuntime` (called from `InputService.ApplyProfile`, which `CompactSlotsForGaps` drives, and from `ResetRuntimeStateForProfileSwitch`) zeroes every slot's runtime so a profile or topology change starts un-engaged. `ClearShiftRuntime(slot)` does one slot when a single activator topology changes, and each number left without a controller (`InputService.EndHoldsOfMissingControllers`).

### ResolveActiveLayerMask and the dispatch loop

`ResolveActiveLayerMask(slotIndex, mappingSet, thisDeviceState, thisDeviceGuid)` runs once per device pass. It walks `mappingSet.ShiftActivators` and:

1. Updates latch state via `UpdateActivatorState` **only on the activator's owning-device pass** (`act.DeviceGuid` matches `thisDeviceGuid`). An activator with an empty `DeviceGuid` updates on every pass whose device answers "(Any Device)", and reads whichever slot device with the axes its input and gates read has it down (`PickWildcardActivatorState`), so every pass in a frame sees the same input. Every leg of that read takes the picked device's guid, the rule rows follow (`SourceCoercion.EffectiveDeviceGuid`), so a touchpad or mouse gesture and the per-device families answer for the device the input is on. A device without those axes is never picked, and its own read is released. A Cycle's Previous button on the same device is picked across the slot the same way (`PickWildcardPrevious`), and a device that has only its axes still advances the Cycle, with Next read as released. When no device on the slot can read the activator, it settles as released. A Web Menus phone's pass updates it too when its input is a menu cell and no online device on the slot answers the wildcard (#471, `PhoneStandsIn`). A pinned activator whose device has gone offline is settled as released from another device's pass. Other passes skip the update but still read the resolved mask below, which is how a cross-device activator gates this slot's sources on every device's pass.
2. Rebuilds the "Postpone the mapping" suppression set in a per-slot scratch set and publishes it to `_suppressedSourcesBySlot[slot]` only when its contents change. An activator that exerted this frame (its `WasDown[i]` is true) and has `PostponeMapping = false` adds `(deviceGuid, descriptor)` keys for what its input read takes: its `Descriptor`, a Chord's second half, an Axis activator's `GateDescriptor`, and its `Gate2Descriptor` and `Gate3Descriptor`, so its own press does not also fire those sources' normal rows. An activator that pins a device adds a second key for the "(Any device)" rows that read that device (`AddPostponeKey`). A device in the gamepad layout reaches all of them. A mouse or a keyboard reaches the ones that name the input by number and none that names a gamepad control, because the left mouse button and a controller's A are both `Button 0`. An "(Any device)" activator that names a gamepad control reaches the rows pinned to devices in the gamepad layout alone. A `Cycle` activator suppresses Next and its legs by `WasDown`, and its Previous button by its own latch (`CyclePrevWasDown`). A companion with no device of its own (a chord's second half, a Cycle's Previous button) is keyed to the activator's device, the one it is read from, where its empty guid used to suppress the key on every device. A gate kept from an Axis activator changed to another kind is no longer suppressed, and a Cycle's Next no longer leaves its gate, chord partner and third leg out. The row loops weigh a source's `Descriptor` only where its kind reads it on that lane (`KindReadsDescriptor`): an Incremental or Ramp source reads its keys, and a motion kind on a stick reads gravity or the shake envelope, so a `Descriptor` either kept from an earlier kind holds nothing back. An Up or Down key on a held-back input reads released, and an Invert on Hold modifier on it inverts nothing. A steering kind on a stick row is held back by either of the two inputs it reads as one stick (`ReadsStickPair`), and the combined D-pad row is held back one direction at a time, by the direction's own name.
3. Returns `CustomLayer` if non-empty (Latch, Cycle, or Switch Layer macro override), otherwise the `LayerMask` of the activator at the tail of `Stack`, otherwise `"Base"`.

### UpdateActivatorState mode machine

`UpdateActivatorState` reads the activator input through `ReadActivatorInput` (an empty `Descriptor` reads false, and `Gate2Descriptor` and `Gate3Descriptor` are checked before the `Kind` dispatch), applies the `HostLayerMask` gate, then the `DoublePressMs` gate, then the `DelayMs` gate and `ComputeActivatorFire`, then switches on `Mode`. `ReadActivatorInput` takes the true slot index, so an activator descriptor reads the same slot-scoped source families (menu-item fires, per-(device, slot) tuning) a mapping row on the slot would (#9 B-17). The shared engagement helper is `UpdateStack(rt, actIdx, engaged)`, which keeps `Stack`'s tail at the most-recently-engaged activator. Re-engaging an already-held activator does not churn the stack, but a release-then-press moves it to the tail, giving last-engaged-wins.

| `Kind` | Engaged when |
|---|---|
| `Button` | `Descriptor` reads down (button-class read via `SourceEvaluator.EvaluateForButtonTarget`) |
| `Chord` | both `Descriptor` and `ChordSecondDescriptor` are down (second half read against `ChordSecondDeviceGuid` via `LookupDeviceState` when set) |
| `Axis` | `GateDescriptor`, when set, is held, and `\|axis\|` at `Descriptor` `>= AxisThreshold` (one signed half with `AxisHalf`). A trigger-class source (gamepad trigger, slider, VR trigger or grip) reads 0..1 and engages at `pull >= AxisThreshold` (#443). An axis with `AxisRest` reads the same way from the end it names |

| `Mode` (XML) | UI label | Behavior |
|---|---|---|
| `Hold` | Hold | `engaged = inputDown && delayMet`, then `UpdateStack` follows the input |
| `Toggle` | Toggle | rising edge flips `ToggleOn[i]`, then `UpdateStack` follows the flag |
| `Custom` | Latch | rising edge toggles `rt.CustomLayer` between this activator's own `LayerMask` and `""` |
| `Cycle` | Cycle | Next / Previous step the shared `CycleIndex` cursor (below) |
| `Sticky` | Sticky (One-Shot) | press engages, next consumer input fires the layer, release of that input disengages |
| `Passive` | No Button | never self-engages, and an input kept from another mode reads nothing. Reachable through a Cycle queue or a Switch Layer macro action (#377) |

**Latch (`Custom`).** Displayed as "Latch" since #119. A rising edge sets `rt.CustomLayer` to this activator's own `LayerMask`, or back to `""` if it is already that layer. Because `CustomLayer` is single-valued, pressing this Latch again clears the override, so the slot falls back to the stack tail's layer, or to Base when the stack is empty, and pressing a *different* Latch switches the active layer outright. The legacy `Custom` jump-to-a-separate-target behavior is gone. The stored value `"Custom"` is kept only for config round-trip.

**Sticky.** Typewriter-shift. A rising edge engages the layer (`UpdateStack(true)`, `StickyEngaged = true`) and captures a cross-device snapshot via `CaptureStickyEngagementSnapshot(slotIndex)`. That snapshot walks every `UserSetting` whose `MapTo == slotIndex`, gathering device GUIDs under `UserSettings.SyncRoot`, then snapshotting each device's state via `LookupDeviceState` outside that lock (the GUIDs are gathered and the lock released before `LookupDeviceState` takes `UserDevices.SyncRoot`, to avoid inverting the codebase's `UserDevices -> UserSettings` lock order). Each frame, `ComputeStickyConsumerHeldAcrossSlot` OR's `ComputeStickyConsumerHeld` over every snapshotted device. A consumer is "held" when any channel deviates from its baseline: a newly-pressed button, an axis or slider that moved more than `StickyAxisDeltaThreshold` (`8192`, about 12.5% of full range), a POV that left center or changed direction, a touchpad-finger rising edge, or a touchpad-click rising edge (Buttons[16]). Gyro and accel are excluded so idle hand movement never releases the layer. The layer disengages on the consumer's falling edge, the frame where `StickyConsumerActive` was true last frame and is false now, so the shifted mapping fires for the full duration the consumer input is held.

### The Cycle cursor (#119)

One `Cycle` activator holds the entire queue and both buttons. The Next button is the activator's own `Descriptor` / `DeviceGuid` (reuses `WasDown`). The Previous button is `CyclePrevDescriptor` / `CyclePrevDeviceGuid`, read cross-device through `LookupDeviceState` exactly like a chord's second half. Both buttons step a single shared cursor `rt.CycleIndex[actIdx]` on the press edge:

```csharp
bool nextRising = CycleStepEdge(inputDown, rt.WasDown[actIdx], act.FireOnRelease);
bool prevRising = CycleStepEdge(prevDown, rt.CyclePrevWasDown[actIdx], act.FireOnRelease);
```

`CycleStepEdge` (`InputManager.Step3.MappingSetEval.cs`) is `fireOnRelease ? (!down && wasDown) : (down && !wasDown)`. Both legs have to move to the falling edge together when `FireOnRelease` is set, or a release-hosted import steps on the press instead. `DelayMs` does not apply. Cycle is a press-to-step control, not a hold-to-engage one, which is why it does not ride `ComputeActivatorFire`. On a rising edge of either button the code locks `rt.SyncRoot`, calls `ShiftCycleStepper.Step` (Next first, then Previous if both rose the same frame), writes back `CycleIndex`, and maps the cursor to the override: `rt.CustomLayer = pos == 0 ? "" : layers[pos - 1]`. The pipe-split of `CycleLayers` is cached in `CycleLayersSplit[actIdx]` and recomputed only when `CycleLayers` changes, so the tick allocates nothing. The step runs only when the split queue is non-empty. A Latch press that clears or replaces the override leaves `CycleIndex` unchanged, so the next Cycle press steps from the old cursor. A Switch Layer macro set to Base resets it to 0.

### ShiftCycleStepper.Step

**File:** `PadForge.Engine/Common/ShiftCycleStepper.cs`

Pure cursor math, extracted so it unit-tests without a controller. Position `0` = Base, `1..N` index the queued layers (`N = layers.Length`). `Step(pos, n, previous, wrap, includeBase)` returns the new position. It returns 0 when `n < 1`, and it clamps a stale `pos` into `[0..n]` before stepping, which covers a queue edited shorter.

| `includeBase` | `wrap` | `previous` (Previous) | `!previous` (Next) |
|---|---|---|---|
| `true` (Base is a ring stop over `[0..N]`) | `true` | `(pos + n) % (n + 1)` | `(pos + 1) % (n + 1)` |
| `true` | `false` | `max(pos - 1, 0)` | `min(pos + 1, n)` |
| `false` (layers-only `[1..N]`) | `true` | `pos - 1`, wrapping `1 -> n` | `pos + 1`, wrapping `n -> 1` |
| `false` | `false` | `pos - 1`, clamped at `1` | `pos + 1`, clamped at `n` |

When `includeBase = false` and `pos <= 0` (the resting Base state), the first press jumps to layer `1` for Next, or to `n` (wrap) / `1` (clamp) for Previous.

With `includeBase = false` (the default, `CycleIncludeBase = false`), Base is only the pre-first-press resting state. The first press jumps to a layer and the cursor never re-enters Base via cycling. These are weapon-cursor semantics, where a weapon switch stays on a weapon. Whatever this flag says, Hold, Toggle, and Sticky activators cannot take a Cycle-set layer off, because a non-empty `CustomLayer` wins over the stack. A Latch press replaces or clears the override (clearing it falls back to the stack tail, or to Base), and a Switch Layer macro action set to Base returns the slot to Base outright. With `includeBase = true`, Base is a real stop in the ring and cycling can land back on it.

> **Implementation notes.** The two cycle directions share one cursor (`CycleIndex`). Next and Previous are not separate positions. The default behavior is not a Base-inclusive wrap. `CycleIncludeBase` defaults to `false`, so Base drops out of the rotation after the first press. The runtime is hypothesis-under-test. The stepper math is unit-tested (`ShiftCycleStepperTests`), `FireOnReleaseTests` pins `CycleStepEdge`, and `ShiftHostLayerGateTests` drives Next and Previous presses through `ResolveActiveLayerMask` in process, but the live press-edge wiring has not been hardware-verified.

---

## Step 4: CombineOutputStates

**File:** `InputManager.Step4.CombineOutputStates.cs`

Merges mapped `Gamepad` states from all devices assigned to each VC slot into a single combined state. Handles five output types (Gamepad, RawHidState, MidiRawState, KbmRawState, VrRawState) plus per-slot touchpad state (`CombinedTouchpadStates`) for PlayStation slots and for Extended slots on a Valve or SInput profile (`SlotCarriesTouchpad`).

### Method Signature

```csharp
private void CombineOutputStates()
```

**Called by:** `PollingLoop(int generation, int pollRun)` (every active cycle)

**Thread safety:** Uses non-allocating `FindByPadIndex` for zero-allocation lookups. `CombinedOutputStates[]` is written by this step and then modified in place by the menu direct outputs and Step 4b, all on the engine thread. Steps 4b, 5, and 6, the UI timer, and the effects dispatcher's `SlotButtonsProvider` read it. No tearing on aligned word-sized fields. A Nintendo, Extended, Keyboard + Mouse, MIDI or VR slot leaves the buttons here empty, so the provider, which the Input Reactive overlay flashes by, takes theirs from the combined raw states (`HeldRawButtons`).

**Error handling:** Per-slot try/catch. On exception, calls `RaiseSlotError` and clears only the slot's combined Gamepad (`CombinedOutputStates[padIndex].Clear()`). The raw, MIDI, KBM, VR, and touchpad states are not reset.

### Algorithm

For each of the 16 slots (a slot with no created VC is skipped before the lookup, and its combined state is left untouched):

1. Find all UserSettings mapped to this slot via `FindByPadIndex(padIndex, _padIndexBuffer)`. While the slot's motion stage is active, `CombineMotionRows(padIndex, slotCount)` combines the Motion Pitch, Yaw and Roll values (#475), and `CombinedMotionRows[padIndex]` clears otherwise. While the slot's button pressure rows are active, `CombinePressureRows(padIndex, slotCount)` combines the pressures (discussion #476), and `CombinedPressureStates[padIndex]` clears otherwise
2. Determine slot type flags: `isExtended` (an Extended or Nintendo slot on the raw-HID surface), `isMidi`, `isKbm`, `isVr`, `isDs4` (PlayStation), and `isTouch` (`isDs4 || SlotCarriesTouchpad(padIndex)`)
3. **0 devices**: clear all applicable state arrays for this slot (the Extended raw state to its rest values, `ClearToRest`)
4. **1 device**: direct copy, no merge (optimization for the common case). Gamepad, KBM, VR, and touchpad states are struct-assigned. The Extended raw state and the MIDI state go through `CopyRawInto` / `CopyMidiInto`, so the slot owns its arrays and never aliases the device's published state
5. **N devices**: iterate and call `MergeGamepad()` for each. Also merge type-specific raw states:
   - Extended Custom HID: `MergeRawHid()` (first populated device seeds the combine, subsequent are merged). Takes the slot's `CustomControllerLayout` so trigger axes use pressed-wins and stick axes use magnitude-wins.
   - MIDI: `MidiRawState.CombineInto(combinedMidi, us.MidiRawOutputState, _midiCombineScratch[padIndex])` (static method) writes into the per-slot scratch buffer, which is safe to pass as the destination while it is also the left operand because index `i` of both inputs is read before index `i` of the result is written. The result is copied into the slot array through `CopyMidiInto`, never assigned. The loop runs `CombineInto` for every device after the first, so on a multi-device slot the local already holds the per-slot scratch, and the copy keeps that scratch unpublished
   - KBM: `KbmRawState.Combine()` (static method)
   - VR: first contributor seeds `combinedVr`, each later one folds in through the instance method `combinedVr.Merge(us.VrRawOutputState)`
6. **Touchpad (PlayStation slots, and Extended slots on a Valve or SInput profile)**: write `CombinedTouchpadStates[slot]`. The first assigned device with an active finger or click wins (single-source, so if one device drops out the next takes over). When that state carries `Click`, OR `Gamepad.TOUCHPAD` into the combined `Buttons` bitmap so every downstream consumer (Step 5 submit, the dispatcher's click detection) sees the press. The single-device branch sets `Gamepad.TOUCHPAD` on PlayStation slots only. The multi-device branch sets it on any touch slot.

### Merge Rules

```csharp
private static void MergeGamepad(ref Gamepad dest, ref Gamepad src)
```

| Field | Merge Rule | Rationale |
|---|---|---|
| `Buttons` | OR (`dest.Buttons \|= src.Buttons`) | Any device can activate any button |
| `Share`, `MicMute`, `LeftPaddle`, `RightPaddle`, `LeftFunction`, `RightFunction` | OR | These live outside the 16-bit `Buttons` mask and combine the same way |
| `LeftTrigger` | MAX (`if (src > dest) dest = src`) | Highest trigger value wins |
| `RightTrigger` | MAX | Highest trigger value wins |
| `ThumbLX` | Largest absolute magnitude wins | Allows one device to control left stick, another right stick, without interference |
| `ThumbLY` | Largest absolute magnitude wins | |
| `ThumbRX` | Largest absolute magnitude wins | |
| `ThumbRY` | Largest absolute magnitude wins | |

```csharp
private static void MergeRawHid(ref RawHidState dest, ref RawHidState src, CustomControllerLayout layout)
```

| Field | Merge Rule |
|---|---|
| `Axes[]` | Layout-aware, per axis, with `Math.Min` on array lengths. Trigger-slot axes (`layout.IsTriggerSlot(i)`): highest value wins (pressed-wins). Stick axes: largest absolute magnitude wins. Pressed-wins keeps a released trigger at `short.MinValue` from beating a partial press. |
| `Buttons[]` | OR (per uint word) |
| `Povs[]` | First non-centered wins (dest centered + src non-centered -> use src) |

`HardwareAxes[]` is not merged, so the combined copy keeps the seeding device's values. Device states Step 3 never populated are skipped, and when no device contributes, the combined raw state is set to `default`.

---

## Step 4b: EvaluateMacros

**File:** `InputManager.Step4b.EvaluateMacros.cs`

Evaluates macro trigger conditions and injects macro actions into the combined gamepad / Extended-raw state. Runs after Step 4 and before Step 5. Also contains Windows Core Audio COM interfaces for volume control and Win32 `SendInput` helpers for keyboard/mouse output.

### Method Signature

```csharp
private void EvaluateMacros()
```

**Called by:** `PollingLoop(int generation, int pollRun)` (every active cycle)

**Thread safety:** Reads `MacroSnapshots[i]` atomically (reference read). UI writes the reference at 30 Hz. While the engine runs, only the engine thread writes mutable `MacroItem` state (`IsExecuting`, `CurrentActionIndex`, etc.). `InputService.Start()` resets that state and the actions' latch bits before it creates the engine. The UI thread reads it for display only.

**Error handling:** Per-slot try/catch. A macro error does not affect other slots.

### Algorithm

For each slot (0–15):
1. Read `MacroSnapshots[i]`. When it is another array than in the pass before, `EndHoldsOfMacrosGone` ends what the macros that are no longer in it hold with no time of its own: a rumble, a trigger rumble, the pointer fixed in place or kept inside a region, a trigger effect, key colors, the gyro they turned on or off and a light bar color. Then release the trigger effects and key colors that macros which left the list or were switched off held until their trigger's release (`ReleaseEffectsOfMacrosGone`, `ReleaseKeyColorsOfMacrosGone`). If the list is null or empty, skip
2. Set `_currentMacroSlotRestricted = IsSlotRestricted(i) || AnyMacroTriggerRestricted(macros)` (#138). It suppresses keyboard, mouse, cursor, and text output for that slot. A key or button that a step already holds down still goes up (`ReleasePendingPress`)
3. Delegate to type-specific evaluator:
   - `EvaluateSlotMacros(ref Gamepad, MacroItem[], ref ButtonPressureState)` for every slot without the raw-HID surface (Xbox / PlayStation / KBM / MIDI / VR), with the slot's `CombinedPressureStates` entry for the button pressure targets (#530, see [Button pressure](#button-pressure))
   - `EvaluateSlotMacrosExtended(ref RawHidState, MacroItem[])` for raw-surface slots, which are every Extended and Nintendo slot (operates on `uint[]` button words instead of `ushort` Gamepad.Buttons)

Before the per-slot pass, `CollectMenuDirectOutputs()` delivers menu direct bindings. After it, `ReconcileLatchedKeys()` and `ReconcileLatchedMouseButtons()` settle the frame's latched sets once for all slots (all below).

### Menu Direct Outputs and the Latched-Key Reconcile

`EvaluateMacros()` bumps `MacroPassTick`, runs `EvaluateGlobalMacros()`, then clears `_desiredLatchedKeys` and `_desiredLatchedMouseButtons`, the sets of virtual keys and mouse buttons the frame wants held down, with the output causes kept beside them (`BeginLatchWants`, #600). `CollectMenuDirectOutputs()` then runs **before** the per-slot evaluators, so a macro triggering on a virtual button can see and consume a button a menu cell pressed this frame, exactly as it would a physically-mapped button (#9 B-17). It adds fired menu items: a hand-authored menu cell carries one binding, a virtual key that joins the desired set (held while the item is fired, released the frame the fire ends), a VC button, or a macro name (#390). A VC button ORs into `CombinedOutputStates[slot].Buttons` like a macro ButtonPress on slots without the raw surface, and sets its 1-based `ExtendedButton` bit in `CombinedRawHidStates[slot].Buttons` on Extended and Nintendo slots. A lone Xbox mask converts to its numbered equivalent there, and a lone button number converts back on mask slots. A macro cell stamps the named macro's `MenuTriggerTick` with the pass's `MacroPassTick`, and the slot evaluators OR a current stamp into that macro's trigger. A cell fired by a commit made by leaving a layer also writes that layer to `MenuTriggerExitLayer`, which the macro's layer gate reads. Imported Workshop menus carry no direct bindings. Their items deliver through mapping rows and macro descriptor triggers keyed on the item's fired descriptor.

The per-slot evaluators then add every enabled macro's latched `ToggleKey` action (#9 wave 1b). `ReconcileLatchedKeys()` runs once after every slot has contributed, and `ReconcileLatchedMouseButtons()` does the same for the mouse-button set. It diffs the desired set against `_latchedKeysDown` and sends only the boundary transitions: one KeyUp per key that left the set, one KeyDown per key that entered. Steady-state frames send nothing. Rebuild-and-diff is what releases a latched key when its macro is disabled, deleted, or replaced by a profile switch, since the key simply stops appearing in the desired set. Restriction is enforced at collection time (a restricted slot's latches never enter the set), so a KeyUp is always deliverable.

### Trigger Detection

**Combo trigger evaluation**. All active components must match simultaneously (AND logic across categories):

1. **Button flags**: Three sub-types (checked via priority):
   - **Raw device buttons** (`UsesRawTrigger`, both evaluators, checked first): `CheckRawButtonTrigger` reads each entry's `RawButton` from `FindSlotDeviceByInstanceGuid(e.DeviceGuid, macro.PadIndex).InputState.Buttons` (any device on the slot for a device-free entry). A macro with no entry list falls back to `FindSlotDeviceByInstanceGuid(macro.TriggerDeviceGuid, macro.PadIndex)` and `TriggerRawButtons`. Bypasses the mapping pipeline.
   - **Extended Custom HID button words** (`UsesCustomTrigger`, raw-surface evaluator only): Checks `(raw.Buttons[w] & tw[w]) == tw[w]` against the combined RawHidState.
   - **Xbox bitmask** (standard evaluator only): `(gp.Buttons & triggerButtons) == triggerButtons` against the combined Gamepad. On a raw-surface slot a bitmask-only trigger never reads as pressed.

2. **Axis thresholds** (`macro.TriggerAxisTargets[]`): Each axis target is evaluated:
   - `MacroAxisDirection.Positive`: fires when axis is in positive half (>= 0.5 + threshold*0.5)
   - `MacroAxisDirection.Negative`: fires when axis is in negative half (<= 0.5 - threshold*0.5)
   - `MacroAxisDirection.Any` (default): fires when normalized axis value >= threshold
   - ALL specified axes must exceed their threshold (AND logic within axis group)

3. **POV directions** (`TriggerInputEntry.Pov`, falling back to the legacy `macro.TriggerPovs[]` when the macro has no entry list): Stored as `"povIndex:centidegrees"` strings (e.g., `"0:0"` for POV 0 Up). Each POV must be within a 45-degree sector (+/-2250 centidegrees) of the target direction, read in the held frame (`SourceCoercion.GripPov`, #392). Reads the raw POV through `FindSlotDeviceByInstanceGuid`, or from any device on the slot for a device-free entry. An entry whose `DeviceGuid` is `TriggerInputEntry.VirtualController` is a direction of the slot's own D-pad, which the recorder writes on a raw-surface slot that sends its D-pad as a hat. It reads `raw.Povs` through `HatValue`, where a diagonal holds both of its directions.

4. **Descriptor entries** (#9 B-9): Trigger entries carrying a mapping-source descriptor evaluate through the same `SourceCoercion.EvaluateForButtonTarget` reader a mapping row gets, with the row's per-(device, slot) tuning and engage gates and a 50% default threshold (`DescriptorTriggerThresholdPercent`, matching `MappingSource.DeadZone`'s default). Any source family a row can read, including menu-item fires, can arm a macro.

**Device-free entries** (#9 B-9): A trigger entry with an empty `DeviceGuid` means "the device on the macro's slot", the macro-side mirror of the mapping engine's empty `MappingSource.DeviceGuid` contract (the Workshop translator emits it on every binding). Where a concrete entry reads one device, a device-free entry is satisfied when ANY online device on the macro's slot satisfies it. Only device types that answer any-device sources count (`InputDeviceType.AnswersAnyDeviceSources`, #431): head trackers, NFC readers, microphones, handheld button devices, consumer-control strips, tablets, VR controllers, Logitech G-key devices, analog keyboards, and Web Menus phones are left out. The one exception is a menu cell trigger on a slot where no device answers: a Web Menus phone on that slot reads it under its own identity (#471), the rule the mapping side applies. A slot with no online devices satisfies nothing, matching the offline-concrete-device behavior.

Four more inputs shape `triggerActive`. Touchpad (#177) and mouse (#200) gesture entries are a fifth AND category, checked by `CheckGestureTrigger`. A current `MenuTriggerTick` stamp from a fired menu cell (#390) is OR'd into the result, custom-expression mode included. Per-device axis entries compare against `max(DeadZone, 1) / 100` with the entry's `HalfAxis`, `Bidirectional`, and `Invert` handling. Last, `MacroLayerGateOpen` (#254 `LayerMask`: empty means any layer, `"Base"`, or a named layer mask) forces `triggerActive` false while the macro's layer is not engaged. One fire passes a closed gate: a menu commit made by leaving a layer, when the gate opens on that layer (`LayerExitCommitOpensMacro`). It reaches a macro as a cell stamp that carries the departed layer in `MenuTriggerExitLayer`, or as a trigger made only of menu-cell descriptors whose commits that layer's ending made. Any other trigger part keeps the gate closed.

**Always trigger mode**: When `TriggerMode == Always`, trigger check is skipped and `triggerActive = true`. Runs every frame. Useful for continuous axis-to-mouse or axis-to-volume mappings.

**Custom-expression mode**: When `TriggerMode == CustomExpression`, the combo check is skipped and `triggerActive = EvaluateCustomExpressionTrigger(macro, in gp)`. The compiled formula binds `a`/`b`/`c`/... to input-device inputs or virtual-controller channels, evaluates to a float per frame, and reports active when the result is >= 0.5.

### Trigger Modes

```csharp
public enum MacroTriggerMode
{
    OnPress,          // Fire once when trigger transitions inactive -> active
    OnRelease,        // Fire once when trigger transitions active -> inactive
    WhileHeld,        // Fire continuously while trigger is active
    Always,           // Skips trigger check, runs every frame until stopped
    CustomExpression, // Rising edge of a user formula over a/b/c inputs, active when result >= 0.5
    // Appended with pinned ordinals: HoldForMs (#9), DoublePress (translator v17),
    // TriplePress through Turbo (#238), ShortPress (#253)
    HoldForMs = 5,    // On Long Press: fires once the hold crosses TriggerHoldMs
    DoublePress = 6,  // Fires on the second press inside TriggerDoublePressMs
    TriplePress = 7,  // Fires on the third press inside the window
    SinglePress = 8,  // Deferred single: fires only when no second press follows
    Toggle = 9,       // Each press flips the macro between running and stopped
    Turbo = 10,       // Refires on an interval while the trigger is held
    ShortPress = 11   // On Short Press: fires on release BEFORE TriggerHoldMs,
                      // the tap half of tap-vs-hold with HoldForMs (#253)
}
```

State tracking via `macro.WasTriggerActive`: each pass captures the previous value, then stores the new `triggerActive` and stamps `LastEvaluatedUtc` before the trigger-mode switch reads the captured edge. A gap over 250 ms since the last evaluation marks the edge unobserved, and `ShortPress` does not arm from it.

`TakeFireModes` reads each macro's `TriggerMode` once as a pass begins and keeps it in `macro.EngineTriggerMode`, null for a macro that is off, and every decision of that pass goes by it. When the mode has changed or the macro was turned off, `EndRunOfOldFireMode` first ends what the old mode started or armed: the run with its held keys and buttons, its looped sounds and held trigger effects, the press chain and the hold time, the Toggle latch, and the place at a Combo Break. A macro that was turned off loses the toggles of its steps too (`ForgetRun`). The first pass under another mode takes the trigger as it finds it (`FireModeIsNew`, `TakeTriggerAsItIs`), so the change is no press and no release. While Held, Turbo and Always go by the state alone and start at the change.

`macro.TriggerWait` makes a macro's own trigger count as up (`HeldByAPressThatCounts`). It is 2 while the trigger is recorded and 1 after that until the trigger was up once, so what is pressed for a recording is no press or release in any mode. A macro that switches the profile gets the 1 as well when it comes with a profile just loaded, except in `OnRelease` or with a formula that reads no button or axis. What the macro saw before is forgotten once, as the wait begins (`PressIsForgotten`), so a menu cell that runs it meanwhile keeps its own press and release. When Learn ends with nothing recorded, a trigger that was held before counts again at once (`GoOnAfterRecording`), and the next pass takes it as it finds it. `Always` has no trigger to wait for.

### Repeat Modes

```csharp
public enum MacroRepeatMode
{
    Once,         // Execute action sequence once then stop
    FixedCount,   // Execute N times (macro.RepeatCount) then stop
    UntilRelease, // Keep repeating until the trigger releases. Every trigger mode
                  // stops on release except Always, which never does
    UntilNextPress // Keep repeating until the trigger is pressed again (#561). Appended:
                   // the macro clipboard writes this enum numerically
}
```

Toggle and Turbo repeat until release whatever `RepeatMode` says, and outside Always mode a macro whose actions are all continuous stops on release in every `RepeatMode`.

Until Next Press (#561): the press that started the run does not count, and releasing it changes nothing. The next press ends the run (`EndRunOnNextPress`) and counts for nothing else, so it arms no double press or hold, and the run cannot start again until that press is released, the combo break's wait. A closed layer ends the run as it ends an until-release run, and any press leg the end cut short gets the up it owes.

Repeat delay: after the action sequence completes, waits `macro.RepeatDelayMs` before restarting the sequence.

### Action Types

```csharp
// APPEND-ONLY. The macro clipboard leg serializes this enum NUMERICALLY, so
// a new member re-meanings every previously copied clipboard payload if
// inserted mid-list. New members go at the end. The settings XML writes names
// and is insertion-safe.
public enum MacroActionType
{
    // Original sequential / continuous output set (0-11)
    ButtonPress,           // OR button flags into Gamepad for DurationMs
    ButtonRelease,         // AND-NOT button flags (clear immediately)
    KeyPress,              // SendInput VK down, hold for DurationMs, then up
    KeyRelease,            // SendInput VK up immediately
    Delay,                 // Wait for DurationMs (no output modification)
    AxisSet,               // Set a specific axis to a specific value
    SystemVolume,          // Map axis value to Windows system master volume
    AppVolume,             // Map axis value to per-app volume in the Windows mixer
    MouseMove,             // Map source axis deflection to mouse cursor movement
    MouseButtonPress,      // Press a mouse button via SendInput, hold for DurationMs
    MouseButtonRelease,    // Release a mouse button via SendInput immediately
    MouseScroll,           // Map source axis deflection to mouse scroll wheel
    // Appended across v3.x / v4 (12-32)
    ToggleTouchpadOverlay, // Toggle the touchpad overlay window
    LightbarColor,         // Override the slot's PlayStation lightbar (Reactive / Sticky hold)
    LightbarColorClear,    // Release an active lightbar override
    LightbarModeSet,       // Set the slot's LightbarMode to a fixed value
    LightbarModeCycle,     // Advance LightbarMode through a checked subset
    SetGyroEngaged,        // Toggle / On / Off the slot's gyro engage bit
    Rumble,                // Macro main-motor override (Reactive / Sticky, max-combined)
    RumbleStop,            // Release an active main-motor override
    RumbleTrigger,         // Macro trigger override (#102), trigger-channel sibling of Rumble
    RumbleTriggerStop,     // Release an active macro trigger override
    PlaySound,             // Play a sound file to the slot's audio device (#83)
    SoundStop,             // Stop every macro sound on the slot
    MouseRecenter,         // Snap the desktop cursor to primary-monitor center (#108)
    MouseFixPosition,      // Toggle a sticky cursor pin (#109)
    MouseLimitRegion,      // Toggle a cursor region clamp (#110)
    DisconnectController,  // Disconnect a Bluetooth controller so it sleeps (#162)
    RunProgram,            // Launch an external program / file (ShellExecute, fire-and-forget)
    TextBlock,             // Type Unicode text via SendInput KEYEVENTF_UNICODE (#201)
    PointerModeCycle,      // Advance the Wii pointer mode through a checked subset (#203)
    PointerModeSet,        // Set the Wii pointer mode to a fixed mode (#203 follow-up)
    GuideLedBrightness,    // Set the Guide/Home LED brightness on capable pads (#209)
    // Appended in 4.1.0 (#9, members 33–38, ordinals pinned from 34)
    MoveMouseToScreenPosition, // Warp the cursor to a fixed primary-monitor pixel (one SetCursorPos per fire)
    RepeatKeyWhileHeld,    // Keyboard turbo: full key pulse every IntervalMs while the trigger is held
    RepeatVcButtonWhileHeld, // VC-button turbo: 50% duty-cycle square wave on the target buttons
    ToggleVcButton,        // Latch/unlatch VC buttons, OR'd into the combined output every frame
    ToggleKey,             // Latch/unlatch keyboard keys via the per-frame latched-key reconcile
    GyroRecenter,          // Re-reference the slot's gyro-aim state to the current pose (B-18)
    // Appended for the translator v15-v18 waves and #237/#251 (ordinals pinned)
    AxisHold = 39,         // Assert a VC axis value for a duration (hold-until-release via RepeatMode)
    MouseWheelTap = 40,    // One discrete wheel detent per fire, signed tick count, horizontal lane option
    MouseNudge = 41,       // One fixed-pixel cursor nudge per fire, batched through the injector lane
    CycleTapList = 42,     // Each fire executes the NEXT step of a CSV tap list, with optional wrap
    ToggleMouseButton = 43,// Latch/unlatch a mouse button, per-frame reconcile like ToggleKey
    ToggleVcAxis = 44,     // Latch a VC axis at a value (AxisHold shape driven by a latch)
    RepeatVcAxisWhileHeld = 45, // Axis turbo on the 50% duty square wave while the trigger is held
    ToggleWheel = 46,      // Latch/unlatch a continuous wheel scroll
    AxisAdd = 47,          // Add a signed delta to a VC axis each fire (#237 relative deflection)
    ComboBreak = 48,       // Cancel the containing combo's remaining actions (#237)
    AxisSetLatched = 49,   // Latched value ladder: set-and-hold an axis value (#251)
    AxisLatchRelease = 50, // Release an AxisSetLatched hold (#251)
    AxisScale = 51,        // Proportional scale on a VC axis while engaged (#251)
    // Appended in 4.2.0
    HeadphoneVolumeUp = 52,  // Raise DeviceSlotConfig.HeadphoneVolume by 10%, clamped at 100
    HeadphoneVolumeDown = 53, // Lower it by 10%, clamped at 0
    // Appended in 4.3.0
    VoiceListenWhileHeld = 54, // Voice-macro push-to-talk (#315): holds the recognizer's
                               // listen gate open. Continuous, parameterless, and the gate
                               // is a decaying heartbeat, so a macro that dies mid-hold
                               // closes it about 100 ms later instead of latching on
    // Appended in 4.4.0
    SwitchLayer = 55,          // Switch the slot's engaged shift layer (#377). One-shot,
                               // writes the shift runtime's CustomLayer override with the
                               // Latch activator's own lock-and-version discipline
    // Appended in 5.0.0
    SetChromaColor = 56,       // Paint the Razer devices assigned to the macro's slot one
                               // color while the action runs (#468, #494). See below
    ShowDreamcastScreen = 57,  // Play one to eight pictures on the VMU of each Dreamcast pad
                               // in a Bliss-Box port that feeds the slot (#469). One-shot
    // Appended in 5.2.0
    ShowKeyboardScreen = 58,   // Play one to eight pictures on each keyboard screen of the
                               // chosen kind whose row feeds the slot (#519). One-shot
    KeyboardScreenMode = 59,   // Switch those screens to a mode, kept as each screen's
                               // setting (#519). One-shot
    Stopwatch = 60,            // Start or pause, or reset, the keyboard screens' one
                               // stopwatch (#519). One-shot
    PanKeyboardScreen = 61,    // Move the window of each keyboard screen that feeds the slot
                               // over its picture, stopping at the edges (#519). One-shot
    TriggerEffect = 62,        // Play a DSX trigger mode on the slot's DualSense triggers,
                               // for a time, until the trigger releases, or until stopped (#531)
    TriggerEffectStop = 63,    // End what TriggerEffect holds on the chosen trigger (#531)
    // Appended in 5.3.0 (ordinals pinned)
    SetKeyColors = 64,         // Light keys and action names on the slot's lit keyboards, mice
                               // and lighting rows in a color, for a time, until the trigger
                               // releases, or until ClearKeyColors (#557). One-shot
    ClearKeyColors = 65,       // End the SetKeyColors actions that light the named lights, or
                               // all of them when it names none (#557). One-shot
    ToggleScreenOverlay = 66,  // Show or hide the Screen Overlay, as ToggleTouchpadOverlay does
                               // the Touchpad Overlay (#560)
    ProfileShortcut = 67,      // Switch to a named, next or previous profile, show or hide the
                               // window, or turn the virtual controllers off (#561)
    // Appended in 6.0.0 (ordinals pinned)
    ToggleCrosshair = 68,      // Show or hide a crosshair, or every crosshair when it names
                               // none, as ToggleScreenOverlay does a Screen Overlay (#585). One-shot
    ToggleMagnifier = 69,      // Show or hide the magnifier (#585). One-shot
    MagnifierWhileHeld = 70,   // Show the magnifier while the macro's input is held, a beat each
                               // frame that lapses after the last, as VoiceListenWhileHeld does (#585)
    // Appended in 6.1.0 (ordinals pinned)
    CenterMouseSteering = 71,  // Put the wheels of the slot's Mouse Travel inputs back at center (#600). One-shot
    ProblemRecording = 72,     // Start or stop a problem recording, mark it, or save the last minute
                               // kept (#600). The UI thread does the file work. One-shot
    ToggleTouchController = 73, // Turn the Touch Controller on or off in the profile in use (#599). One-shot
    ShowTouchControllerPad = 74, // Show a Touch Controller pad by name, or the next or previous one,
                               // and turn the Touch Controller on (#599). One-shot
    TouchControllerWhileHeld = 75, // Show the Touch Controller's pad while the input is held, a beat
                               // each frame, as MagnifierWhileHeld does (#599). Continuous
    // Appended in 7.0.0 (ordinal pinned)
    OpenMenu = 76              // Open the slot's menu named by OpenMenuId, as a press of its own
                               // Opens With would (#630). One-shot
}
```

The 5.3.0 members run as follows. `SetKeyColors` and `ClearKeyColors` are single-frame fires like Adaptive Trigger Effect: the action holds its colors in the slot's `MacroKeyColors` store (`MacroKeyColorState`) and advances, and `UserEffectsDispatcher` paints them over the key colors set in the Lights & Sound section. Their time, the macro's trigger release (`ReleaseKeyColorsOfMacrosGone` sweeps a macro that left the slot) or a Clear Key Colors ends them, and colors held until the clear also end when their macro leaves the slot (`EndHoldsOfMacrosGone`). `ToggleScreenOverlay` sets a bit of `ToggleScreenOverlayMask` (bit 0 for every overlay, otherwise a bit per overlay's number), which `InputService` takes and clears on the UI thread. `ProfileShortcut` (`RunProfileShortcutAction`, shared by both dispatch switches) does what a global Profile Shortcut does: it queues `PendingProfileSwitchId` (manual), `PendingToggleWindow` or `PendingToggleVCsDisabled` for the UI thread. A shortcut that names a profile switches only when a profile has that name, looked up case-insensitively at the moment of the fire, because the profile can arrive after the macro. A Single Press macro yields to a Hold For macro on the same trigger and layer (#561, `EvaluateSinglePressTrigger` and `FindHoldForBeside`): a press still down is not a single yet, and a press the hold has fired on never was.

The 6.0.0 members (#585, `InputManager.Crosshairs.cs`) leave the windows to the UI thread. `ToggleCrosshair` sets a bit of `ToggleCrosshairMask` (bit 0 for every crosshair, otherwise a bit per crosshair's number, `RequestCrosshairToggle`) and `ToggleMagnifier` sets `ToggleMagnifierRequested` (`RequestMagnifierToggle`). Both advance at once, and `InputService` takes and clears each on the UI thread. `MagnifierWhileHeld` calls `NoteMagnifierHeld` every frame its macro is held, which keeps `MagnifierHeld` true for `MagnifierHoldMs` (100 ms) after the last beat, so a release needs no call.

Most of the 6.1.0 members leave their work to the UI thread too. `ToggleTouchController` sets `ToggleTouchControllerRequested` and `ShowTouchControllerPad` sets `PendingTouchControllerPad` (a later request stands over an earlier one), which InputService takes on the UI thread, and `TouchControllerWhileHeld` writes a beat each frame (`NoteTouchControllerHeld`) that `TouchControllerHeld` reads until 100 ms after the last (`TouchControllerHoldMs`, Magnifier While Held's). `ProblemRecording` sets a bit of `PendingProblemRecording` for a start or stop or for a save of the last 60 seconds, since those make a file and are left to the UI thread. Its Mark marks the running recording on the poll thread, at the time the macro fired (`RunProblemRecordingAction`, `InputManager.Recording.cs`). `CenterMouseSteering` runs on the poll thread: `ApplyCenterMouseSteeringAction` puts every position the slot's Mouse Travel inputs hold back at 0 with its smoothed output, as `GyroRecenter` re-references the gyro.

The cursor actions, the rumble/trigger overrides, the sound actions, and the lightbar / pointer / gyro-engage actions each have their own execution path documented in the sections above and in [Button and Axis Mappings](../features/mappings.md).

### Action Execution Architecture

Actions are classified as either **sequential** or **continuous**:

- **Continuous** (`IsContinuousAction`: SystemVolume, AppVolume, MouseMove, MouseScroll, RepeatKeyWhileHeld, RepeatVcButtonWhileHeld, RepeatVcAxisWhileHeld, VoiceListenWhileHeld, MagnifierWhileHeld, TouchControllerWhileHeld): Run **every frame** while the part of the macro they stand in runs, regardless of sequence position. A part begins behind the Combo Break that the run went on from, else at the top (`PartStart`). Allows MouseMove X + MouseMove Y in the same macro to execute simultaneously.
- **Sequential** (every other `MacroActionType`): Execute one at a time. Timed types (ButtonPress, KeyPress, MouseButtonPress, Delay, AxisHold, AxisAdd, AxisScale) call `AdvanceAction(macro)` once `DurationMs` elapses, and CycleTapList holds its VC-button and VC-axis parts for `DurationMs` before it advances. ButtonRelease, KeyRelease, AxisSet, MouseButtonRelease, and the other one-shot types advance on the frame they run. TextBlock advances once its text is typed, and ComboBreak parks the sequence instead of advancing. A step that writes a stick's Y (AxisSet, AxisHold, AxisAdd, AxisSetLatched, ToggleVcAxis, RepeatVcAxisWhileHeld) pushes it up with a positive value on every controller: the raw stick of an Extended or Nintendo controller counts its Y down, so `RawStickValue` turns the sign there.

```csharp
private void ExecuteMacroActions(ref Gamepad gp, MacroItem macro, MacroTriggerMode mode)
```

1. **Run the part's continuous actions** every frame (from `PartStart` to the next Combo Break or the end, skip the others)
2. **Process current sequential action** (skip over continuous ones in the sequence):
   - `ExecuteSequentialAction(ref gp, macro, action)`. Handles per-type logic
3. **Sequence complete**: If all actions of the part are continuous, stay executing (a SinglePress or ShortPress run that started with the trigger already up ends after one pass). Otherwise, handle repeat logic:
   - When another pass is due (`RemainingRepeats > 1`, `UntilRelease`, or a Toggle or Turbo trigger mode), return until `RepeatDelayMs` has passed since the last action finished
   - Decrement `RemainingRepeats`
   - If repeats remain, or the run repeats until release, restart at the part's first action and run it the same frame
   - Otherwise, set `IsExecuting = false`

### Mouse Action Execution

- **MouseMove**: Uses `MouseAccumulator` (per-action `float` field) for sub-pixel precision. Each frame:
  ```csharp
  action.MouseAccumulator += deflection * action.MouseSensitivity * ReferencePasses();
  int delta = (int)action.MouseAccumulator;
  action.MouseAccumulator -= delta;
  ```
  `ReferencePasses()` is the length of the pass under way (`PassTicks`) in passes of 1 ms, so the speed is the same at every polling rate. A stall counts for 50 ms at most. The idle pass counts as 50 ms (`IdlePassesPerSecond`), so the speed stays the same while the engine idles. The integer part goes to `SendMouseMoveInput(dx, dy)`, which adds it to the pending mouse delta that the mouse-injector thread flushes with one `SendInput`. The fractional remainder stays in the accumulator for the next frame. LeftStickY/RightStickY drive Y with the sign flipped (`SendMouseMoveInput(0, -delta)`), other targets drive X, and a device-axis source always drives X. The stick Y of an Extended or Nintendo controller counts down, so `ReadAxisAsMouseRaw` turns it around: a stick of the virtual controller pushed up moves the pointer up, and the wheel in MouseScroll, on every controller type.

- **MouseScroll**: Same accumulator pattern. Non-zero integer part sent via `SendMouseScrollInput(delta * 120)` (120 = WHEEL_DELTA).

- **Axis source**: When `action.AxisSource == MacroAxisSource.InputDevice`, the action reads the physical device instead of the combined state: `ReadAxisFromDeviceAsMouse(action)` for MouseMove and MouseScroll (-1..+1, 0 to +1 for an axis that rests at zero as a trigger does, `AxisRestsAtZero`, and 0 when the source is offline or unbound), `ReadAxisFromDevice(action)` for the volume actions (0..1). Both read the axis as the device counts it, so on a gamepad's own Y a stick pushed up scrolls down and turns the volume down. `InvertAxis` flips the value.

### Macro Clipboard Codec and Cursor Macro Actions

*Covers the JSON clipboard format and deep-copy roundtrip behind macro Copy/Paste/Duplicate (#112), the three cursor-write macro actions (#108/#109/#110), and the slot fire-guard that keeps a copied macro from firing off a foreign device.*

The macro QOL work (#112) moved copy, paste, and duplicate onto a shared serialize/rebuild pair, and #108/#109/#110 added three macro actions that drive the desktop cursor through the same `CursorControlService` that feeds the Mouse Position sources.

#### Macro clipboard codec (#112)

Copy and paste cross the Windows clipboard as JSON. The envelope is defined in `SettingsService.cs`:

```csharp
public sealed class MacroClipboardEnvelope
{
    public string Type { get; set; }      // "PadForgeMacro"
    public int Version { get; set; }       // 1
    public MacroData[] Macros { get; set; }
    public MacroClipboardMenu[] Menus { get; set; }   // the menus the macros open, or left out
}
```

| Field | Value | Purpose |
|---|---|---|
| `Type` | `"PadForgeMacro"` (const `MacroClipboardType`) | Discriminator. Paste rejects clipboard text whose `Type` is anything else. |
| `Version` | `1` | Schema version stamp for forward compatibility. |
| `Macros` | `MacroData[]` | One or more serialized macro snapshots. Copy writes a single-element array. |
| `Menus` | `MacroClipboardMenu[]` | The menus the macros' Open Menu steps open, each with its `MenuId`, `Kind` and `Name` on the slot the macros were copied from (#630). Left out when no step names a menu. Text without it leaves the steps' numbers as they are. |

`SerializeMacrosToClipboard(MacroData[], IReadOnlyList<MenuDefinitionEntry>)` wraps the snapshots in the envelope, names the menus they open and calls `System.Text.Json.JsonSerializer.Serialize`. `TryParseMacroClipboard(string)` is the matching reader and **never throws**: it returns `null` on null/whitespace input, on any deserialization exception, when `Type` is not `"PadForgeMacro"` (ordinal compare), or when `Macros` is null. Arbitrary clipboard contents (a copied PadSetting JSON, plain text, anything) never fault the paste handler in `MainWindow.xaml.cs`: `OnPasteMacro` adds nothing and shows the status "Clipboard does not contain a copied macro." `TryParseMacroClipboard` never reads `Version`.

**Deep-copy roundtrip.** Copy/Paste, Duplicate, and cross-pad transfer all reuse one serialize-then-rebuild pair so a pasted macro is an independent object rebound to the destination pad:

- `BuildMacroDataForMacro(MacroItem macro, int padIndex, VirtualControllerType? fromType = null)` -> `MacroData`. Produces a fully serializable DTO snapshot of the macro and every action, including the cursor fields `CursorRecenterMode`, `CursorPinMode` / `CursorPinX` / `CursorPinY`, and `CursorClampMode` / `CursorClampInsetX` / `CursorClampInsetY`. Extracted from the save path's `BuildMacroData`, so the in-memory copy and the on-disk save use the same mapping. `fromType` is the type of the controller a copy is from. It sets `MacroData.StickYCountsDown` on a macro with an axis trigger's directions.
- `LoadMacroFromData(MacroData md, VirtualControllerType outputType, int? extendedButtonCount, string extendedProfileId = null)` -> `MacroItem`. Builds a fresh `MacroItem` plus fresh `MacroAction` objects (no shared references with the source). It then rebinds the copy to the target slot's output: `MacroButtonNames.DeriveStyle(outputType, extendedProfileId)` sets `ButtonStyle` (every caller passes the slot's profile id, which picks the DualShock 3 lettering on a PlayStation slot), `CustomButtonCount` is set to `extendedButtonCount` (11 when that is null) for an Extended or Nintendo slot, otherwise `11`, propagated onto the macro and every action, and `RawProfileId` is stamped from `extendedProfileId` for those two slot types (null elsewhere).

Copy uses only the serialize half. Paste and Duplicate run the full roundtrip and stamp the destination `PadIndex`:

| Path | Site | Flow |
|---|---|---|
| Copy | `OnCopyMacro` (`MainWindow.xaml.cs`) | `BuildMacroDataForMacro` -> `SerializeMacrosToClipboard` -> `Clipboard.SetText` |
| Paste | `OnPasteMacro` (`MainWindow.xaml.cs`) | `TryParseMacroClipboard` -> per-`MacroData` `LoadMacroFromData(.., padVm.OutputType, padVm.ExtendedConfig?.ButtonCount, padVm.ProfileId)` -> set `PadIndex` -> clear `LayerMask` unless `DestinationDeclaresLayer` -> `PadViewModel.SettleOpenMenus` -> add |
| Duplicate | `DuplicateMacroCommand` (`PadViewModel.cs` ~6377) | `BuildMacroDataForMacro` -> `LoadMacroFromData` -> set `PadIndex` + copy name |

A menu's number counts from 1 on every slot, so `SettleOpenMenus` gives an Open Menu step the number of the destination's menu of the same kind and name. Where there is none, the step keeps a number that no menu there has, and it opens nothing. **Copy From…** and a slot's Paste run the same step.

`LoadMacroFromData` rebinds only the display side to the destination: button naming (`ButtonStyle`), the custom-button width, and the raw profile id. Trigger and action button values travel verbatim, so an Xbox-slot macro copied into an Extended slot keeps its Xbox bitmask and reads as inert until it is re-bound. A stick's Y is the exception. Where the destination counts it the other way, the Y directions of an axis trigger are turned around, so the same push fires the copy. The steps count a stick's up as up on every controller and need no change ([`StickYCountsDown`](settings-and-serialization.md)).

#### Cursor-write macro actions (#108 / #109 / #110)

Three `MacroActionType` members (#108/#109/#110) drive the desktop cursor through `CursorControlService`, and `MoveMouseToScreenPosition` (#9) is a fourth (`MoveCursorTo`, one `SetCursorPos` per fire). They are handled in `ExecuteSequentialAction` (the standard-slot path, `InputManager.Step4b.EvaluateMacros.cs`) and mirrored in `ExecuteSequentialActionRaw` (the custom-Extended path), so they work on Xbox/PlayStation/KBM slots and on custom Extended HID slots alike. Each is a one-shot sequential action: unless the slot is restricted (`_currentMacroSlotRestricted`, #138), it calls into `CursorControlService.Active` (the running service, null while the engine is stopped), then `AdvanceAction(macro)`, so with an `OnPress` trigger it fires once per press. On a restricted slot, `MouseFixPosition` and `MouseLimitRegion` still let go of a pointer that a macro of that controller holds (`LetPointerGo`).

| `MacroActionType` | Service call | Behavior |
|---|---|---|
| `MouseRecenter` (#108) | `RecenterCursor(centerX, centerY)` | One-shot snap of the cursor to the primary-monitor center. `centerX = mode != CursorRecenterMode.YOnly`, `centerY = mode != CursorRecenterMode.XOnly`, so `XAndY` recenters both axes and a single-axis mode leaves the other coordinate where it is. |
| `MouseFixPosition` (#109) | `TogglePin(CursorPinMode, CursorPinX, CursorPinY)` | Toggles a sticky pin. First press engages the pin at the stored coordinate on the selected axes, the second press releases it. |
| `MouseLimitRegion` (#110) | `ToggleClamp(CursorClampMode, CursorClampInsetX, CursorClampInsetY)`, or `SetClamp(engaged, …)` when `LatchDirection` is On or Off | Toggles a region clamp that keeps the cursor inside an inset rectangle on the selected axes. First press engages, second releases. With `LatchDirection` On or Off the action sets that state outright, so an engage and release pair cannot invert. |

All three `*Mode` enums (`CursorRecenterMode`, `CursorPinMode`, `CursorClampMode`, defined in `MacroItem.cs`) use the same `XOnly = 0` / `YOnly = 1` / `XAndY = 2` shape, which is why the recenter call maps X+Y as "not Y-only" and "not X-only".

**Shared 200 Hz timeline.** `CursorControlService` (`PadForge.App/Services/CursorControlService.cs`) owns one `Timer` ticking every `SampleIntervalMs = 5` (200 Hz) while a Mouse Position source has been read within the last 2000 ms (`ProviderIdleMs`) or a pin/clamp is engaged, and is stopped otherwise (see the demand gate above). The same `Tick` that samples the cursor for the Mouse Position sources also enforces the cursor writes, in this order:

1. `EnforcePin(r)`. If pinned, write the cursor back to the pin target on the pinned axes (`SetCursorPos` only when a coordinate differs).
2. `EnforceClamp(r)`. If clamped, push the cursor inside the inset rectangle on the clamped axes (write-only-when-different).
3. `GetCursorPos` + normalize by `width/10`, publish `_normX` / `_normY` through `SourceCoercion.MouseCursorProvider`.

Because the pin/clamp writes and the source sample run on this one thread in that fixed order, the value `ReadTunedMouseCursor` later reads for a Mouse Position source is always the post-write position. The pin/clamp toggles from the macro evaluator only flip a `volatile` enable flag and publish config (released before the flag is set), so the timer never reads a half-set target. `RecenterCursor` and `MoveCursorTo` are the exceptions: each is a one-shot `SetCursorPos` issued from the engine thread with no ongoing enforcement, and the next tick (<=5 ms later) re-samples so the recentered axes report 0. See [Button and Axis Mappings](../features/mappings.md) for the Mouse Position X/Y sources these actions pair with.

#### Slot device fire-guard (`FindSlotDeviceByInstanceGuid`)

A macro must fire only from a device assigned to its own slot. `FindSlotDeviceByInstanceGuid(Guid instanceGuid, int slotIndex)` (`InputManager.Step4b.EvaluateMacros.cs`) enforces this with two checks before returning a device:

1. `SettingsManager.FindSettingByInstanceGuidAndSlot(instanceGuid, slotIndex)` must be non-null, confirming the device is assigned to this macro's slot.
2. `FindFirstDeviceByInstanceGuid(instanceGuid)` must find the device in `UserDevices`. It matches on GUID alone, so the trigger checks then require `IsOnline` and a live `InputState` with a `Buttons` / `Povs` array.

`Guid.Empty` short-circuits to `null`. Both raw-trigger checks route every device lookup through this guard: `CheckRawButtonTrigger` uses it on each `MacroItem.GetTriggerInputEntries()` entry (the multi-device path) and on the legacy `TriggerDeviceGuid` single-device fallback, and `CheckRawPovTrigger` does the same for POV entries. Without it, a macro copied (via the codec above) into a slot that does not hold its trigger device would still fire from that foreign device on another slot's controller (#112).

### Switch Layer

`MacroActionType.SwitchLayer` (#377, asked in discussion #370) writes the slot's engaged shift layer from a macro. Both evaluators carry it: `ExecuteSequentialAction` (`InputManager.Step4b.EvaluateMacros.cs`, case `SwitchLayer`) for standard slots and `ExecuteSequentialActionRaw` (the same case) for raw-HID surface slots. Slot routing is exclusive, so a raw-HID surface runs only the second one, and without that case the macro editor still offered the action on an Extended slot while it did nothing. Worse than inert, in fact: with no case the default branch never advanced the action, so the run re-dispatched the same no-op every tick with `CurrentActionIndex` frozen. Both cases call `AdvanceAction(macro)`, so the action is one-shot per fire.

The work happens in `ApplyMacroLayerSwitch(slotIndex, mask)` (`InputManager.Step3.MappingSetEval.cs`), which lives with the shift runtime rather than with the macro engine. The slot is always the macro's own `PadIndex`, the #254 per-layer macro scope identity:

- **The mask is validated inside the operation.** A mask no `ShiftActivator` on the slot's `MappingSet` declares is a no-op, so an action left behind by a layer rename or delete goes inert instead of engaging a rowless layer.
- **A declared mask** is written to `rt.CustomLayer` under `rt.SyncRoot` with a version bump, the Latch (`Custom`) activator's own discipline. The layer stays engaged until another switch, a Latch or Cycle transition, or a profile switch.
- **`"Base"` (or empty)** clears `CustomLayer`, the activator stack, and the per-activator engagement state that feeds it: the Cycle cursor (`CycleIndex`), `ToggleOn`, the Sticky trio, the Hold linger, and the auto-cancel epoch. Clearing the stack alone held Base for one tick, because the `Toggle` case runs `UpdateStack` from `ToggleOn` every tick and pushed the engaged activator straight back, and a Sticky left `StickyEngaged` orphaned. `WasDown` deliberately stays, so a `Hold` activator still physically held re-engages on the next tick, which is what Hold means.

The runtime is created on demand, the same as in `ResolveActiveLayerMask`, because a macro can fire before the resolver's first pass over the slot has built it.

Combined with the #254 per-layer macro scope, the same physical button can jump to a different layer per engaged layer, which is the action-set-layer graph shape. The activator-side twin is [`HostLayerMask`](#the-shiftactivator-dto).

### Open Menu

`InputManager.OpenMenu.cs` (#630) lets one menu of a slot open another. A menu cell names the other menu by its number (`MenuItemDefinition.OpenMenuId`), and so does the Open Menu macro step (`MacroAction.OpenMenuId`). Until one of them has named a menu since PadForge started (`MenuLinks.InUse`), a poll makes no other check for it.

A cell asks at the end of its menu's tick, on the poll in which it fires (`OpensAnotherMenu`). A tile on a Web Menus phone asks as it is pressed (`OpenMenusFromPhone`), unless the phone shows the target as a page of its own and turns to it. A macro step asks through `OpenMenuFromMacro(slot, menuId)` on the macro's own slot. Both evaluators carry the case, and the action is one-shot.

`OpenMenu` opens the menu as a press of its own Opens With would, and closes whatever else is open on the slot. There is one menu at a time, with no stack and no way back. It does nothing for a menu that is gone, off, outside its layer or the one that asks, and for one that no controller on the slot can steer (`CanSteer`). A Keyboard needs no controller to steer it, but a slot that a restricted Remote Link peer feeds cannot open one. A ring, a grid or a hotbar is held open by what holds that menu: its layer, its Opens With, a hotbar's shown bar, or the Open Menu itself where it has none of them (`HoldOpen`). The overlay goes over in the same poll, so it never blanks between two menus. Another slot's menu keeps the overlay while it is open.

`CloseMenu` goes through `MenuEvaluator.Close`, so nothing commits. A menu that its layer holds stays closed until the layer ends, one that a push opens until the push ends, and one that Opens With opens until the next press of it.

Two menus can have the same Steer With, and a push belongs to one of them from its start until it is let go (`MenuPush`). A push that steers one menu comes along into the menu that opens, where it counts for nothing until it is let go (`BringPush`, `WaitForRelease`). A push that would open a menu is first asked whether it is another menu's: one whose cells lead here, or one that this menu's cells lead to and that is open (`PushWaits`, `PushIsAnothers`). A press of Opens With, a hotbar's Show or Hide and a layer are asked the same way (`OpensByItsAct`, `ActIsAnothers`). The menu they open takes the place of the open menus that lead to it or to which it leads, but not of a bar that another controller showed for itself (`TakePlace`). A push on a menu's own Steer With closes no other menu.

A cell that commits because its layer ended can still open a menu, if that one is on Any Layer, on Base or on the layer that is on now. One on the layer that ended does not open.

### Set Chroma Color

`MacroActionType.SetChromaColor` (#468) has the `AxisHold` duration shape. Both evaluators run it on every frame it is current (`ExecuteSequentialAction` in `InputManager.Step4b.EvaluateMacros.cs`, and `ExecuteSequentialActionRaw`) and advance once `DurationMs` passes. The case sends nothing itself. `NoteChromaColor` records the color in `_frameChroma`, one packed `0x00RRGGBB` entry per slot, so two macros current in one frame leave the last one evaluated. `FlushChromaColors` runs at the end of `EvaluateSlotMacros` and of `EvaluateSlotMacrosExtended` and hands each recorded color to `MacroChromaSink` once, which is `PeripheralOutputs.AssertChromaMacro` (#494, `PeripheralOutputs.cs`).

The assertion stamps the slot's color with the tick and wakes the Chroma worker only for a new color, or for the first frame after a gap longer than `MacroAssertWindowMs` (120 ms). The worker paints the Chroma categories of the Razer devices assigned to the macro's slot, every category when the Razer Chroma row is, over any claim the Lights & Sound section makes, and whether or not that section controls the devices. Chroma addresses categories, so every other Razer device of those kinds takes the color too. The color lapses 120 ms after the last assertion and the categories go back to their claims or to Synapse. When two slots' macros paint one category, the smaller displayed player number wins. See [Peripheral Outputs Internals](peripheral-outputs-internals.md).

### ConsumeTriggerButtons

When `macro.ConsumeTriggerButtons` is true (the default), each macro adds its trigger bits to a per-pass mask while the consume condition holds: trigger active and the macro executing, the raw button held for `Toggle`, and trigger active or executing for `ShortPress`. After the walk the evaluator strips the mask once and re-asserts every bit a macro wrote this pass:
- For standard slots: `gp.Buttons = (gp.Buttons & ~consumed) | _macroPassOutputButtons`, for Xbox-bitmask triggers
- For custom Extended slots: the same strip on `raw.Buttons[w]` with `_macroPassConsumedWords` / `_macroPassOutputWords`, for custom button-word triggers (`UsesCustomTrigger`). The directions of the slot's own D-pad that a trigger names (`OutputHatDirections`) gather in `_macroPassConsumedHats`, and `ReleaseHatDirections` takes them out of `raw.Povs`. Of a diagonal the other direction stays
- Raw device-button and descriptor triggers are consumed at the Step 3 source read (`RebuildConsumedTriggerSources`): while the macro's full trigger reads active and its layer gate is open, the matching mapping sources on the macro's slot read as released. These are the device's own rows, the rows of the merged row of its kind and back (a keyboard and "All Keyboards (Merged)"), and the "(Any device)" rows that read the device (`AddConsumedInput`). A mouse button used as a trigger leaves a controller's button of the same number alone. Axis-conditioned triggers and the Always and CustomExpression modes never consume. A device's POV entries and gesture entries are not consumed

### Volume Macro Lane

The System Volume and App Volume actions run every frame while their macro is active, and the poll thread does not call the audio service for them. It posts the newest target (`PostSystemVolume`, `PostAppVolume`), and the `PadForge Volume` worker applies the targets posted since its last pass every 5 ms (`VolumeWorkerPeriodMs`) through `SetSystemVolume` and `SetAppVolume`, then ends 2 s after the last post (`VolumeWorkerIdleMs`). The worker is the only caller of both, so their change detection, OSD correction window and retry cooldowns keep one thread. Both the standard and the Extended macro paths post. A stick of the virtual controller pushed up is louder on every controller type: the Extended path reads a stick's Y through `ReadAxisForVolumeStepRaw`, which turns it around as the mouse steps do.

### System Volume Control

```csharp
private void SetSystemVolume(float volume, bool showOsd = true)
```

Uses Windows Core Audio COM (`IAudioEndpointVolume.SetMasterVolumeLevelScalar`).

| Feature | Detail |
|---|---|
| Change detection | Skips redundant COM calls when delta < 0.4% |
| OSD trigger | Net-zero `VK_VOLUME_UP` + `VK_VOLUME_DOWN` pair to show Windows flyout, rate-limited to ~5 Hz |
| Correction window | Corrects for 150 ms after OSD to counteract async VK_VOLUME drift (~2%) |
| Lazy init | COM endpoint created on first call, cached thereafter |
| Failure backoff | A COM failure drops the cached endpoint and sets `_audioEndpointRetryAtMs` to now plus `AudioComRetryCooldownMs` (2000 ms). It is a retry deadline, not a permanent latch: audio-service restarts and default-device switches are transient, and dropping the interface makes the retry re-resolve the current default endpoint |
| Landed-write stamp | `_lastSetVolume` is recorded only after the COM write returns, so a skipped or throwing write does not register the target as applied and get swallowed by the dedup at the top |

### Per-App Volume Control

```csharp
private void SetAppVolume(float volume, string processName)
```

Enumerates audio sessions via `IAudioSessionManager2`, identifies each by its process's image name (`ProcessImage.NameOf`, one limited query of that process, where `Process.GetProcessById(...).ProcessName` walks every process when it cannot open its target), sets volume via `ISimpleAudioVolume`. Uses direct vtable calls to bypass QueryInterface limitations that appear when the caller runs with administrator rights. Per-process change detection via `_lastAppVolumes` (0.4% tolerance).

### On-Screen Keyboard dispatch (#566)

`TickOnScreenKeyboard(step5Runs)` runs once per poll right after `EvaluateMacros()`, because the macro pass may switch the layer that holds the keyboard open, and before Step 5, which sends a slot's Keyboard + Mouse controller the keys the keyboard typed. The idle path calls it with `step5Runs: false`. It returns after a counter bump while nothing is open, masked, queued or waiting. Otherwise:

1. `RefreshKeyboardMenus` lists the enabled keyboard menus of every created slot four times a second, and `ReconcileMenuKeyboards` makes or retires the HIDMaestro keyboards they ask for (see [Step 5](#on-screen-keyboard-output-566)).
2. The window's clicks (`OskCommand`: a key, a wheel position or Close) are dequeued and applied to the engine (`OskEngine`). A click carries the shape of the keys it landed on, and one whose keys have since moved types nothing.
3. If the keyboard is open, the owner menu's controls are read (`ReadControls`). `ReadMenuInputs` then reads every keyboard menu's **Opens With** input, a press, a long press or a double press by the macro trigger rules, and its layer, and `ReadTextFocus` takes the UI Automation focus state that **Open for Text Boxes** asks for. A press of Opens With that a control reading the same input takes on the same poll belongs to the control. An Open Menu adds to the same requests (`RequestKeyboardOpen`, `RequestKeyboardClose`), and the last one of a poll counts. Requests go through `HandleKeyboardRequest`: `OpenKeyboard` (which masks the controllers, see [Step 2](#on-screen-keyboard-mask-566)) or `CloseKeyboard`.
4. An open keyboard closes when a restricted Remote Link peer starts feeding its slot (`IsSlotRestricted`), since the keyboard types on this PC.
5. `e.Tick(_oskState, now)` runs the engine, the word suggestions go to `OskPredictor` on a worker and come back by version, and `OskView.Build` publishes what the window draws whenever the engine's version changes and at least every 100 ms.
6. `ApplyOutput()` sends what the keyboard typed.

The text-focus watcher (`OskTextFocusWatcher`, started with the engine, `InputManager.OnScreenKeyboard.TextFocus.cs`) listens only while a menu asks (`_oskWantsTextFocus`).

### Layer-gated hook inputs

The low-level keyboard and mouse hooks (`InputHookManager`) swallow the keys and buttons a device's mappings read when **Consume Mapped Inputs** is on. The set they eat has two parts, kept apart under `_suppressionLock` so either side replaces its own: the static set, built by the apply on the UI thread (`SetSuppressedKeys`, `SetSuppressedMouseButtons`), and the layer-gated set the poll thread publishes. `InputService.CollectSuppressedInputs` puts a Base row that reads on every layer (`RowReadsOnEveryLayer`) in the static set. A layer macro's trigger input (`HookTriggerKey`) and a layer-gated row's input (`HookRowKey`) go to `SetLayerGatedHookKeys` and `SetLayerGatedHookRows` instead.

The movement and the wheels of a mouse are consumed as well since 7.0.0, each axis and each direction of a wheel by itself (`MouseParts`). `CollectSuppressedInputs` makes one `ConsumedMouse` for each such mouse, with the parts read on every layer (`Always`) and those read on some layers (`OnLayers`), and `PublishConsumedMice` keeps what the engaged layers read now (`OnLayersNow`). The movement is not held while a mapping reads the pointer itself (Mouse Position, `PointerRead`), which holding it would stop, and nothing is held back while a PadForge window is in front. What the hook holds back reaches no window message. A game that reads the mouse through Raw Input still gets it, and **Use Only in PadForge** is the switch for such a game.

`PublishLayerGatedHookKeys(evaluating)` runs after the macro pass and again on the idle, focus-suspended and exit paths. With `evaluating` true, it hands the hooks the trigger inputs of the layer macros whose gate is open now (`MacroLayerGateOpen`) and the inputs of the rows the engine evaluates now (`RowReadsUnder`, which follows the engaged layer, that layer's rows with sources and the Base rows it lets through), through `InputHookManager.SetLayerGatedSuppression`. It publishes only when something changed, so a tick with nothing new allocates nothing. With `evaluating` false no slot's macros or rows run, so `InputHookManager.ConsumePaused` is set and the hooks eat no consume set at all, the static one included. The hooks decide a key's down and up as a pair (`_passedKeyDown` and `_passedMouseDown` for a down let through, `_hookedKeyState` for a swallowed one): the repeats and the up go the way the down went, whatever the set says by then. A set that changes under a held key therefore never leaves a key down in Windows or sends an up with no down.

### The order in the hooks

Both hooks run on the thread `InputHookManager`. It has the highest priority, because every key and every move of the mouse waits for it. An event goes through its list from the top, and the first step that takes it decides. One that nobody takes goes on to Windows.

A key (`HandleKeyboardEvent`):

1. PadForge's own `SendInput` output (`OutputTag`) goes on to Windows.
2. So does a key of its own virtual HID keyboard (`OwnHidOutput.IsOwnKey`).
3. The last key of Ctrl+Alt+Shift+Z ends a capture, and no PC gets it (`InputCapture.Shortcut`). A key that the chord engine sends again was asked about before and skips this step.
4. The chord engine may hold a key for a chord of a handheld PC (`ChordSwallows`). An up that it swallows still goes to whoever got the key's press: a capture, a mapping or Windows.
5. While a capture runs, the key goes to the other PC and not to Windows (`InputCapture.Key`). Num Lock goes to both.
6. `ConsumeKey` swallows a mapped key.

A key that was down before the hooks saw it belongs to Windows until it is up, and so does a mouse button. `NoteHeldKeys` notes them when the hooks go in and after the lock screen or a security prompt. [Engine Library](engine-library.md#hook-callbacks) says when such a note is taken back.

A mouse button (`HandleMouseButton`):

1. PadForge's own `SendInput` output goes on to Windows.
2. So does a click of its own virtual HID mouse (`OwnHidOutput.IsOwnButton`).
3. So does a click that Windows made of a touch by a device that watches this PC (`OwnTouch.Made`).
4. The chord engine.
5. `InputCapture.Button`. A click made by a finger or a pen on this PC's own screen skips this step.
6. A mapped button is swallowed.

A move or a turn of a wheel (`HandleMouseMotion`). The hook reads these only while a capture runs, or while **Consume Mapped Inputs (Hooks)** covers a mouse whose movement or wheel is mapped:

1. While a capture runs, what PadForge's own virtual HID mouse moves and turns goes on to Windows (`MouseMotionConsume.IsOwnMove`, `IsOwnWheel`), and `InputCapture.Move` and `InputCapture.Wheel` take the rest. `SendInput` output, fingers and pens skip this step.
2. `MouseMotionConsume` holds back mapped movement and mapped turns of a wheel.

A capture gives this PC's keyboard and mouse to another PC that is watched in one of PadForge's windows. There is one `InputCapture` in the process, `InputHookManager.Capture`. It stands ahead of the mapped keys, so a key that works on the other PC does nothing in a mapping here. It stands behind the chords, so the buttons of a handheld PC go on working here.

What reads the same hardware without the hooks rests as well while a capture runs. `RawInputListener` hands the mouse's motion to the capture (`Moved`), takes only the ups of buttons for this PC's own states, and no press of a key. An analog keyboard reads as released, and a touchpad that moves Windows' pointer shows no finger. Controllers go on.

The hooks come in for a capture when nothing else needs them (`InputService.HooksForCapture`). They stay until every key that the capture took is up (`InputCapture.NeedsHooks`). How a capture starts and ends is on [Remote Play Internals](remote-play-internals.md#this-pcs-keyboard-and-mouse-there).

### SendInput Helpers

```csharp
private static void SendKeyInput(ushort virtualKeyCode, bool keyUp)
private static void SendMouseMoveInput(int dx, int dy)
private static void SendMouseButtonInput(MacroMouseButton button, bool down)
private static void SendMouseScrollInput(int amount)
```

`SendKeyInput` and `SendMouseButtonInput` build `INPUT_KEYBOARD` and `INPUT_MOUSE` events and put them in the ordered output queue. They do not call `SendInput` on the poll thread: `SendInput` waits on every program's low-level hook for each event it injects, so a key sent on the poll thread would hold the loop as long as the slowest hook ran. Every key and button event PadForge injects (the macros, the Keyboard + Mouse virtual controller, and the On-Screen Keyboard and the devices that watch this PC through `QueueKeyboardOutput`, `QueueKeyboardOutputs` and `QueueMouseButtonOutput`) enters one ring of `INPUT` structs under `_injectQueueLock`, each producer's batch as one entry. The injector thread drains it in order (`FlushPendingInput`), one `SendInput` call per entry, and a queued key or button ends the injector's 2 ms wait at once (`MouseWorkSignal`). `SendMouseMoveInput` and `SendMouseScrollInput` still only add to pending deltas with `Interlocked.Add`, and the same drain sends one `SendInput` per lane (move, wheel, horizontal wheel). Every event carries `InputHookManager.OutputTag` in `dwExtraInfo`, so PadForge's own hooks and Raw Input reader pass it by. All four return without sending while `_currentMacroSlotRestricted` is set (#138). VK mapped to scan code via `MapVirtualKey(MAPVK_VK_TO_VSC)`, with `KEYEVENTF_EXTENDEDKEY` added for the E0 keys (`InputHookManager.IsExtendedKey`). Multi-key sequences press forward, release in reverse.

While a security prompt or the lock screen has the display, Windows takes no input of a program. `SendInput` answers how many events it took, and an up that it refused waits (`NoteRefused`), whoever queued it. `GiveUpsAgain` tries it again before each entry, and ten times a second while the injector is parked (`InjectorParkMs`), until Windows takes it or the key is pressed again. A tap of Ctrl comes before a late up of Alt or the Windows key, which would open a menu alone. Downs, motion, turns of the wheel and text are not tried again. A click that Windows refused whole leaves no up behind either. When PadForge closes before Windows takes an up, that key or button stays down until its next press.

A device that watches this PC over [Remote Play](remote-play-internals.md#on-the-pc) has the same queue, from the thread its connection is heard on. `QueueMouseMoveTo` puts the pointer on a pixel in order with the clicks. While such a place still waits, the next one takes its spot. Each entry carries the device's cause, `OutputCause.Watching`, and when the device is stopped or falls silent, `TakeBack` drops what still waits of it, all but the releases.

### Global Macro Evaluation (Profile Shortcuts)

`EvaluateGlobalMacros()` runs at the start of `EvaluateMacros()`, before per-slot macro evaluation, and on every idle pass (~20 Hz) so the user can switch away from an empty profile. It reads `SettingsManager.GlobalMacros` (a `GlobalMacroData[]` reference) and checks each entry's trigger combo against all online devices. An "Any Device" entry (`DeviceInstanceGuid == Guid.Empty`) matches any online device with the same `DeviceProductGuid` and skips `aggregate://` devices. A recorded entry names its device. With **Any Connected Device** on the row (`TriggerDeviceGuid` empty), another online device answers in its place when it holds every input the shortcut has on the recorded one (`HeldOnAnotherDevice`): any gamepad in SDL's layout for a gamepad (`IsAnyGamepad`), any keyboard for a keyboard, any mouse for a mouse, and a device of the same product otherwise. A device that could stand in for two of the shortcut's devices stands in for none, so a combination across two gamepads fires from those two alone.

**Suppression:** When `SuppressGlobalMacros` is `true` (set during shortcut recording), the method returns immediately. This prevents a shortcut from firing while the user is recording its combo. As the recording ends, every shortcut's `WasTriggerActive` is set, so a combo that is still held runs nothing before it was let go once.

**Trigger detection** uses `CheckGlobalMacroTrigger(GlobalMacroData gm)`, which iterates `gm.TriggerEntries[]`. A `TriggerButtonEntry[]` where each entry tracks which physical device it was recorded from. This enables cross-device combos (e.g., Button 0 on a gamepad + a key on a keyboard). Each entry is a button, an axis deflection (`IsAxis = true`) with direction and threshold, or a hat with its direction (`PovIndex` from 0 up). A hat counts within 22.5 degrees of the recorded direction (`CheckPovActive`).

For axis entries, the check normalizes the raw axis value to 0.0–1.0 and compares against the threshold:
- `AxisTriggerDirection.Positive`. Fires when `normalized >= threshold`
- `AxisTriggerDirection.Negative`. Fires when `normalized <= threshold` (inverted sense)

**State tracking:** `gm.WasTriggerActive` implements edge detection. The action fires only on the rising edge (`triggerActive && !wasTriggerActive`).

#### `HandleGlobalMacroAction(GlobalMacroData gm)`

Dispatches the global macro action based on `gm.SwitchMode`:

```csharp
public enum SwitchProfileMode
{
    Specific,          // Switch to gm.TargetProfileId
    Next,              // Cycle forward through profiles (+1)
    Previous,          // Cycle backward through profiles (-1)
    ToggleWindow,      // Show/hide the main window (no profile change)
    ToggleVCsDisabled  // Toggle the bulk VC disable/enable state (no profile change)
}
```

| Mode | Action |
|------|--------|
| `ToggleWindow` | Sets `PendingToggleWindow = true` and returns immediately. No profile switch. |
| `ToggleVCsDisabled` | Sets `PendingToggleVCsDisabled = true` and returns immediately. No profile switch. |
| `Specific` | Sets `PendingProfileSwitchId = gm.TargetProfileId`. |
| `Next` / `Previous` | Calls `GetNextProfileId(+1)` / `GetNextProfileId(-1)`, which steps from `SettingsManager.ActiveProfileId` around a ring of the default profile followed by `SettingsManager.Profiles`, wrapping around. The default profile comes back as `null`, which `UiTimer_Tick` applies as a switch to the default (`"\0"` means no switch is pending). Sets `PendingProfileSwitchId`. |

`PendingProfileSwitchId`, `PendingToggleWindow`, and `PendingToggleVCsDisabled` are `volatile` fields on `InputManager`, written by the engine thread and consumed by `InputService.UiTimer_Tick` on the UI thread. `PendingProfileSwitchIsManual` is set `true` alongside profile switches so the foreground monitor treats it as a manual override.

---

## Step 5: VirtualDevices

**File:** `InputManager.Step5.VirtualDevices.cs`

Submits combined states to virtual controllers. HIDMaestro slots use `HMController.SubmitState` (the gamepad path, the touchpad / IMU / battery fields on PlayStation profiles without a USB packer, and the Extended / Nintendo raw surface) and `HMController.SubmitRawReport` (packed Sony USB Report 0x01 on DS4 / DualSense USB profiles, Extended layouts past 32 buttons or one hat, and the Valve and SInput (#584) persona frames, which use `SubmitRawExtendedReport` when the frame carries its own report ID). `MidiVirtualController`, `KeyboardMouseVirtualController`, and `HMaestroVRController` (SteamVR hands, through `HMVRController.SubmitState`) cover the other categories. Manages VC lifecycle: creation, destruction, type changes, activity tracking, and the inactivity-destroy + bubble-down cascade documented in [HIDMaestro Deep Dive](hidmaestro-deep-dive.md). Every VC create, and every HM and MIDI teardown outside engine stop, runs on the thread pool so the polling thread does not block on driver IPC.

### Method Signature

```csharp
private void UpdateVirtualDevices()
```

**Called by:** `PollingLoop(int generation, int pollRun)` every active cycle. It also runs once on the idle entry edge (`BeginIdlePoll`) and while focus-suspended (`ApplyFocusSuspension`: the suspend edge and every suspended iteration, about 10 Hz), with the combined outputs neutralized.

**Thread safety:** `UpdateVirtualDevices` holds `_vcLifecycleLock` for the whole cycle. `SlotControllerTypes[]` written by UI at 30 Hz, read at the polling rate. Single-word enum writes are torn-write-safe on x64. Slot reorder never shuffles per-slot data arrays: pad indices are data identity, and `RerouteVirtualControllersForReorder` rotates the `_virtualControllers[]` pointers, moves each surviving VC's motors in `VibrationStates[]` with it and updates its `FeedbackPadIndex`, so its game's rumble still reaches the right slot. See [Slot Reorder](#slot-reorder).

**Error handling:** Pass 3 (report submission) wraps each slot in try/catch. A submission failure for one slot is logged but does not abort the cycle for the remaining slots.

### Fields

| Field | Type | Description |
|---|---|---|
| `_hmaestroContext` | `static HMContext` | Shared HIDMaestro context (one per process), lazy-initialized |
| `_hmaestroContextLock` | `static object` | Lock for double-checked lazy init |
| `_hmaestroSetupFailedTick` | `static long` | When the last HIDMaestro setup failed, as `Environment.TickCount64`, or 0. For `HmSetupRetryHoldMs` (5,000 ms) after a failure `EnsureHMaestroContext` returns at once, so the other creates of the same burst fail fast, and the next create after that runs the setup again. A setup that works and `DisposeHMaestroContextOnShutdown` both clear it |
| `_vcLifecycleLock` | `object` | One lock over VC lifecycle state (`_virtualControllers`, `_pendingDisposeTask`, the applied-state arrays, the inactivity latch). `UpdateVirtualDevices` holds it for a whole cycle |
| `_virtualControllers` | `IVirtualController[MaxPads]` | VC instances per slot. `null` = no VC |
| `SlotControllerTypes` | `VirtualControllerType[MaxPads]` (property) | Type per slot. UI writes at 30 Hz, Step 5 reads at the polling rate. |
| `SlotProfileIds` | `string[MaxPads]` (property) | Per-slot HIDMaestro profile slug. Empty falls back to the category default |
| `SlotCustomLayouts` | `CustomControllerLayout[MaxPads]` (property) | Per-slot raw HID layout: axis, stick, trigger, button, and POV counts plus the trigger-click button mask, the axes that count down, and whether a customized slot keeps its preset's report (`KeepsPresetReport`). Step 3 and Step 5 read it for Extended and Nintendo slots, customized or not. FFB is `SlotExtendedFfbEnabled` |
| `SlotRawHidSurface` | `bool[MaxPads]` (property) | True for Extended and Nintendo slots, which ride the raw-HID surface instead of the `Gamepad` struct |
| `SlotExtendedCustomize` | `bool[MaxPads]` (property) | Per-slot Customize toggle, Extended only. When true, the VC is built with the user's product string and VID/PID, and the OEM-name override can apply. Its report is made from `SlotCustomLayouts[]` and the FFB choice where those are not the preset's (`HMaestroProfileCatalog.SendsPlainReport`). Valve and SInput profiles keep their own descriptor |
| `SlotExtendedFfbEnabled` | `bool[MaxPads]` (property) | Per-slot force feedback switch, read only when Customize is on and `true` otherwise. A value other than the preset's gives the slot a report made from its counts, with the HID PID FFB descriptor block or without it |
| `_midiConfigs` | `MidiSlotConfig[MaxPads]` | Per-slot MIDI config snapshot |
| `_slotInactiveCounter` | `int[MaxPads]` | Consecutive inactive cycles per slot |
| `_slotInactiveSinceMs` | `long[MaxPads]` | Wall-clock start of the slot's current offline window, the base the inactivity timeout measures from |
| `HmInactivityTimeoutSeconds` | `int` (property, on `InputManager`) | Consecutive-inactivity destroy timeout in seconds. Default `60`, `0` = never. Measured in wall-clock milliseconds against `_slotInactiveSinceMs`, not in polling cycles, so changing the polling rate mid-grace cannot rescale a pending timeout. One contract for every VC type. The former non-HM `SlotDestroyGraceCycles` (10 s) is retired. |
| `_slotInitializing` | `bool[MaxPads]` | True while a VC is being created/reconfigured. UI reads for the flashing indicator. |
| `_createFailed` | `bool[MaxPads]` | Latch set when a slot's create fails for its current type and profile (for example, driver missing). Pass 2 skips the slot while it is set. Cleared when the slot's type, profile, or Extended configuration changes, when a MIDI slot's output port or the MIDI API changes, when MIDI starts in a new generation for a MIDI slot (a service restart, a runtime install or uninstall), when the other MIDI slot set to a legacy port the create found in use lets go of it, when a legacy MIDI slot's missing output port comes back, when the slot is disabled or deleted, when a reorder gives the slot a controller, or when its devices come back online after going offline. A create that HIDMaestro's attach gate turned away (`IsAttachGateTimeout`: a root hub restart or another program's attach held the gate past 30 s) is the one failure that clears itself: the latch lets one retry through after the setup's hold (`CreateGateRetryHoldMs`, 5 s), and a second refusal latches with no retry of its own. |
| `SlotsChanging` | `bool` (on `InputManager`) | True while a profile or the settings file changes the slots one by one (`InputService.HoldCreates`). Pass 2 creates nothing meanwhile, Pass 1.5 takes no controller down for its order, and controllers that exist go on. Written and read inside the hold of a pass |
| `_createFailedMidiGen` | `int[MaxPads]` | The MIDI generation (`MidiVirtualController.Generation`) at a MIDI slot's failed create, read after the create's own service restart. A later generation clears the latch, since the service the create failed against is gone |
| `_createFailedListingGen`, `_createFailedPortMissing`, `_createPortMissing` | `long[MaxPads]`, `bool[MaxPads]`, `bool[MaxPads]` | For a failed legacy MIDI slot: the port-listing generation at the failure, whether its port was missing then or in a listing since, and the create's own missing-port result, which `LatchCreateFailed` takes on the same worker |
| `_createFailedPortShared`, `_createPortShared` | `bool[MaxPads]`, `bool[MaxPads]` | For a failed legacy MIDI slot: whether the create found its port in use while another MIDI slot was set to the same port, and the create's own result, which `LatchCreateFailed` takes on the same worker |
| `_legacyPortListing`, `_legacyPortListingRunning`, `LegacyPortListingIntervalMs` | listing, `bool`, `int` | The newest legacy MIDI output-port listing with its generation, whether one is in flight, and the least time between two (1,000 ms, 0 in tests) |
| `_hmInactivityFired` | `bool[MaxPads]` | Latch set when the slot's inactivity timeout fires, so the polling thread raises `HmVcInactivityDestroyed` once per offline window. Cleared when the slot goes active again. The UI-thread teardown (`TryInactivityTeardown`) re-checks it under `_vcLifecycleLock` and does nothing once it is clear. |
| `_pendingDisposeTask` | `Task[MaxPads]` | Off-polling-thread dispose task per slot, for HM and MIDI teardowns. A second dispose chains onto one still running. Pass 2 creates nothing while any is pending. |
| `_pendingConnectTask` | `Task[MaxPads]` | Off-polling-thread Connect task. |

The v2 vJoy-era fields (`_activeVigemCount`, `_activeXbox360Count`, `_activeDs4Count`, `_expectedXbox360Count`, `_expectedDs4Count`, `_vJoySyncCycleCount`, `ExtendedSyncLock`, `ExtendedStartupGraceCycles`, `_createCooldown`, `CreateCooldownCycles`) are gone in v3. HIDMaestro creates and destroys virtual devices dynamically without the vJoy descriptor-count sync that motivated those counters.

### UpdateVirtualDevices Architecture

Four-pass architecture. The cycle returns at once when `VirtualControllersEnabled` is false. Otherwise `ApplyLiveOemOverrideUpdates()` applies any OEM-name edit on a live Extended slot before Pass 1.

**Pass 1: Handle type changes, destruction, and activity tracking**

For each slot (a slot with a connect task in flight is skipped):
- **Type change** (`vc.Type != SlotControllerTypes[padIndex]`): Destroy the old VC (async for HM and MIDI), clear the `_createFailed` latch, drop a profile slug that belongs to the old type, and raise `_slotInitializing` if the slot is active (clear it otherwise)
- **Profile change** on a live HM VC (`SlotProfileIds[padIndex]` differs from the VC's profile): Destroy async and clear the latch, so Pass 2 recreates on the new profile
- **Extended configuration change** (`ExtendedConfigurationChanged`: product string, the four layout counts, `KeepsPresetReport`, FFB, VID/PID, or Customize): Destroy async and rebuild
- **Slot deleted/disabled** (`!SlotCreated || !SlotEnabled`): Destroy immediately (async for HM and MIDI), which gives the slot new motors at rest, clear the counter and latches, and raise `HmVcWentNonActive` for an HM VC so the UI runs the bubble-down cascade
- **Slot active** (`IsSlotActive`): Reset the inactive counter and clear `_hmInactivityFired`. With no VC and no `_createFailed` latch, flag `anyNeedsCreate` and raise `_slotInitializing`.
- **No devices mapped** (`!HasAnyDeviceMapped`): Destroy immediately and raise `HmVcWentNonActive` for an HM VC
- **Device mapped but offline** (transient disconnect): Increment `_slotInactiveCounter` and time the outage from `_slotInactiveSinceMs`. After `HmInactivityTimeoutSeconds` (default 60 s, `0` = never), Pass 1 destroys a non-HM VC (MIDI, KBM, VR) itself. For an HM VC it latches `_hmInactivityFired`, zeroes vibration, and raises `HmVcInactivityDestroyed`, and the UI thread's `TryInactivityTeardown` destroys the VC and runs the bubble-down cascade under `_vcLifecycleLock`. The grace period preserves rumble through brief USB hiccups.
- **MIDI port or API change** on a live `MidiVirtualController`: under the legacy API, a different port on the slot's bar, a port that a legacy port listing started after the controller connected leaves out (`LegacyMidiPortGone`), or a port whose handle a send showed to be dead (`EndpointLost`). Under any API, a controller made on another API than `MidiVirtualController.ActiveApi`, or made before the backend was last torn down (`CreatedGeneration` behind `MidiVirtualController.Generation`), as every MIDI service restart ends, PadForge's own and one made under it. Destroy async and clear the latch, so Pass 2 recreates it.

**Legacy MIDI port listing.** WinMM numbers a port by an index that shifts when a device comes or goes, and a handle opened with `CALLBACK_NULL` hears nothing when its device leaves. So while the legacy MIDI API runs and a MIDI slot needs it, `KickLegacyPortListing` lists the output ports on a worker, at most once per `LegacyPortListingIntervalMs`, with one listing in flight, the way Phase 1e lists input endpoints. Each listing carries a generation, and a slot trusts only listings started after its controller connected or after its create failed. A create that fails with `MidiPortNotConnectedException` records the port as missing, and so does a later listing that leaves it out. `LegacyMidiPortCameBack` then clears the latch once a listing shows the port again, as when a synth is switched on after PadForge starts. A port that never went missing, because another program holds it, keeps the latch until the slot is reconfigured or MIDI starts in a new generation, so it never retries in a loop. A port in use because another MIDI slot is set to it is tried again once no other MIDI slot is set to that port. A port replugged within one listing interval never shows missing. Its old handle answers every send with an error from then on, so the first such send marks the endpoint lost (`MidiVirtualController.EndpointLost`) and Pass 1 rebuilds the slot.

**Pass 1.5: Ascending-index preemption (`ApplyAscendingIndexPreemption`)**

HIDMaestro gives each new controller the lowest free controller index, and xinputhid claims XInput slots in creation order. For each HM group (Xbox, PlayStation, Nintendo, Extended), the pass finds the first position in the group's order list (`SettingsManager.SlotOrders`) whose pad needs a VC and destroys (async) every live VC at a later position, so Pass 2 recreates them in visual order.

**Pass 2: Create virtual controllers in each group's visual order**

The pass runs only when some slot needs a create and no dispose is pending, no connect is pending, no slot is retiring, and no profile or settings file is being applied (`SlotsChanging`). A slot qualifies when it has no VC, its inactive counter is 0, it is created and enabled, it is not latched failed, and (for the HM types) at least one of its devices is online. A slot waits while an earlier position in its group's order list still needs a create, bounded at 45 s against one unchanged blocker, after which it creates out of order.

Every slot type creates on the thread pool. Pass 2 kicks one create per polling cycle, and the connect gate keeps one create in flight across all slots. The worker publishes through `TryPublishCreatedController`, which takes `_vcLifecycleLock` and installs the VC only if the slot is still empty, so a UI-thread reorder that installs a reused VC at the same index while the connect is in flight is never overwritten:

```csharp
_pendingConnectTask[padIndex] = Task.Run(() =>
{
    try
    {
        var vcAsync = CreateVirtualController(capturedIndex, capturedType,
            capturedProfile, capturedBuild, capturedKbm);
        if (vcAsync != null && vcAsync.IsConnected)
        {
            bool closed = !TryPublishCreatedController(capturedIndex, vcAsync,
                out var prior, out var effects, out var personaFeed, capturedPersonaOwner);
            if (closed || prior != null)
                vcAsync.Dispose();   // engine stopped, or a reorder filled the slot
            else
            {
                AudioPassthroughService.RequestPersonaReconcile(personaFeed);
                effects?.StartDeferredEffects();
                if (vcAsync is HMaestroVirtualController) _hmaestroContext?.FinalizeNames();
            }
        }
        // null: latch _createFailed only if the slot is still eligible.
        // Not connected: dispose and latch.
    }
    finally
    {
        ReleasePendingOemOverrideClaim(capturedIndex);
        _slotInitializing[capturedIndex] = false;
    }
});
break;   // one create kicked off per cycle
```

Keyboard+Mouse, MIDI, and VR take the same thread-pool path. MIDI's Connect can block on Windows MIDI Services, VR's first Connect registers the SteamVR driver, and effects startup after publication can block on physical output. See [HIDMaestro Deep Dive](hidmaestro-deep-dive.md) for the full lifecycle invariants.

**Pass 3: Submit reports for active slots**

`_slotInitializing` clears once a slot's VC reports connected. Then, for each slot with a VC whose inactive counter is 0 or 1 (on the first offline poll, counter 1, Pass 3 clears the slot's `Combined*` states and submits that neutral frame once, so an input held at unplug is released):
```csharp
if (vc is MidiVirtualController midiVc)
{
    // The slot's MIDI bar, live: an edit reaches the running controller
    // without closing its port.
    var midiCfg = _midiConfigs[padIndex];
    if (midiCfg != null)
        midiVc.ApplyLayout(midiCfg.Channel - 1, midiCfg.StartCc, midiCfg.CcCount,
            midiCfg.StartNote, midiCfg.NoteCount, midiCfg.Velocity);
    midiVc.SubmitMidiRawState(CombinedMidiRawStates[padIndex]);
}
else if (vc is KeyboardMouseVirtualController kbmVc)
{
    kbmVc.ApplySocdConfig(kbmCfg.SocdMode, kbmCfg.SocdPairs);
    // A gamepad-only-restricted peer must not reach the OS: submit neutral.
    var kbmOut = IsSlotRestricted(padIndex) ? default : CombinedKbmRawStates[padIndex];
    kbmVc.SubmitKbmState(kbmOut, CombinedKbmCauses[padIndex]);   // with what a program fed (#600)
}
else if (vc is HMaestroVRController vrVc)
{
    // Same restricted-peer rule: a restricted slot submits a default
    // VrRawState so it never reaches SteamVR.
    var vrOut = IsSlotRestricted(padIndex) ? default : CombinedVrRawStates[padIndex];
    vrVc.SubmitVrState(in vrOut);
}
else if (SlotControllerTypes[padIndex] is VirtualControllerType.Extended
             or VirtualControllerType.Nintendo
         && SlotRawHidSurface[padIndex]
         && vc is HMaestroVirtualController hmExt)
{
    var layout = SlotCustomLayouts[padIndex];
    // Button SOCD (#240): clean the final combined raw buttons
    // right before submit, flat-index grammar on the word array.
    var socdExt = ResolveSlotSocd(padIndex, extendedIndices: true);
    if (socdExt != null)
        socdExt.ApplyExtended(CombinedRawHidStates[padIndex].Buttons);
    // A game mod's TriggerThreshold (#529) on the raw trigger axes, in
    // a copy, so the pad page still reads the real pull. Every submit
    // below takes rawOut.
    var rawOut = CombinedRawHidStates[padIndex];
    if (GameModEffects.AnyHeld)
    {
        GameModEffects.ThresholdsForSlot(padIndex, out byte modLeftPoint, out byte modRightPoint);
        if (modLeftPoint != 0 || modRightPoint != 0)
            rawOut = GameModEffects.ApplyRawThresholds(in rawOut, in layout,
                modLeftPoint, modRightPoint, ref _modRawAxesScratch);
    }
    var valvePacker = ValveReportPackers.ForProfile(hmExt.ProfileId);
    if (valvePacker != null)
    {
        // Valve personas (#338) submit the pad's native frame. It carries a packet
        // number and a clock, so it goes out on every pass. Above 1000 passes a
        // second it is first packed with both at zero, and RawReportDue on that
        // frame decides whether this pass sends (EveryPassFrameGate).
        bool valveDue = !EveryPassFrameGate.Engaged || /* pack with 0, 0 */ hmExt.RawReportDue(valveFrame);
        if (valveDue)
        {
            valvePacker.Pack(rawOut, CombinedTouchpadStates[padIndex], MotionSnapshots[padIndex],
                _valvePacketNumbers[padIndex]++, ValveReportPackers.MicrosNow(), _deckReportScratch);
            hmExt.SubmitRawReport(valveFrame);
        }
    }
    else if (SInputReportPacker.IsSInputProfile(hmExt.ProfileId))
    {
        // SInput persona (#584): report 0x01 packed whole, with the slot's battery,
        // the report id kept or dropped by RawFramesCarryReportId, under the same gate.
        SInputReportPacker.Pack(rawOut, CombinedTouchpadStates[padIndex], MotionSnapshots[padIndex],
            BatteryPercents[padIndex], BatteryCharging[padIndex], ValveReportPackers.MicrosNow(), _sinputReportScratch);
        hmExt.SubmitRawReport(sinputFrame);
    }
    // A report made from the counts with > 32 buttons or > 1 hat.
    // Never a preset's own report, and never a persona that builds its own.
    else if (hmExt.ReportFromCounts
        && !hmExt.BuildsItsOwnReports && ExtendedReportPacker.NeedsRawReport(layout))
    {
        int packedLen = ExtendedReportPacker.Pack(
            rawOut, layout, _extendedReportScratch);
        if (packedLen > 0)
            hmExt.SubmitPackedExtendedReport(
                new ReadOnlySpan<byte>(_extendedReportScratch, 0, packedLen));
    }
    else
        hmExt.SubmitRawHidState(rawOut, in layout,
            MotionSnapshots[padIndex]);   // IMU channel (HM v1.3.18)
}
else
{
    // Copy the combined Gamepad, OR the touchpad click into Gamepad.TOUCHPAD
    // on PlayStation slots, apply Keep Controller Awake (live frames only),
    // button SOCD and a game mod's trigger thresholds (#529), then submit.
    // A trigger below a held threshold point reports 0, on this local copy
    // only, so the pad page and the impulse translation still read the real
    // pull. A PlayStation USB profile (a Sony packer
    // exists) sends only the packed Report 0x01 through SubmitRawReport, with
    // a DualSense's bytes 40..47 carried from the physical pad. With no
    // DualSense on the slot, HIDMaestro fills the three about the triggers. A
    // PlayStation Bluetooth profile uses the extended SubmitGamepadState
    // overload (touchpad / IMU / battery). Other slots:
    vc.SubmitGamepadState(gpOut);
}
```

### On-Screen Keyboard output (#566)

**File:** `InputManager.OnScreenKeyboard.Output.cs`

What the keyboard types goes where the owner menu's **Types Through** says, and `ApplyOutput` (the end of `TickOnScreenKeyboard`) delivers it. The router (`OskRouter`) takes each key or text from the engine:

| Types Through | Path |
|---|---|
| Empty | Windows Input. `OskWindowsOutput` sends the scan code of the key's place and the virtual key the foreground layout gives it, with the extended flag for an E0 key, through the ordered output queue. Text the layout cannot type goes out as Unicode, as a Text Block does |
| `slot:N` | The Keyboard + Mouse slot N's keyboard. The key joins `CombinedKbmRawStates[N]` for one poll, so Step 5 sends it in that slot's report. It goes this way only when Step 5 runs this poll (`_oskStep5Runs`), the slot is a Keyboard + Mouse slot with its keyboard half on, and the keyboard model's report reaches the key (`CapsSend`, `KbmDeviceCatalog.CapsOf`) |
| A keyboard profile id | The menu's own HIDMaestro keyboard. A report goes out through `SubmitKbmState` |

A key the chosen keyboard cannot send goes through Windows Input, and so does text no key types. A tap on a device is four reports, queued in `_oskOut` and sent one per poll: the modifiers, the key with them, the modifiers alone, then nothing. While reports wait, Windows Input waits behind them, so nothing types out of order. `KbmHidKeyMap` resolves keys outside its tables by scan code, so a HIDMaestro keyboard sends an ABNT2 `/?` key.

A menu's own keyboard (`OskMenuKeyboard`) is a keyboard-only `KeyboardMouseVirtualController` built from the menu's keyboard profile under `MenuKeyboardIdentityKey`. `ReconcileMenuKeyboards` makes it while the menu is enabled and the engine runs, so it is ready when the keyboard opens, and retires it when the menu is off or names another keyboard. A create that failed is not retried until the menu asks for another keyboard or is turned off and on. The create and dispose run on workers and take Step 5's turn: Step 5 counts `MenuKeyboardLifecyclePending` as a pending connect, and the menu keyboards wait while any slot's create or dispose runs, so HIDMaestro still makes one device at a time. `DestroyMenuKeyboardsLocked` removes them with the slots' controllers when the engine stops. See [HIDMaestro Deep Dive](hidmaestro-deep-dive.md#lifecycle-step-5-invariants).

### The HIDMaestro Submit Lane

On a profile with a protocol host, HIDMaestro holds a submitted frame until the driver has delivered the host's last reply, up to 200 ms (HIDMaestro eb2f2ce0, `HMController.AwaitHostReply`). The host's own clock and reply pump wait the same way while they hold the controller's submit lock, so on such a profile every submit can wait, `SubmitState` as much as a raw frame. The wait runs long only while Windows is not reading the device, as when it starts. The poll thread must not wait with it.

So `HMaestroVirtualController` sends a controller's frames through an `IHMaestroSubmitTarget`: the `HMController` itself (`HMControllerSubmitTarget`), or, when `HMaestroSubmitLane.SubmitCanWait(profile)` holds, an `HMaestroSubmitLane` in front of it. `SubmitCanWait` is true when the profile's device model names a protocol source other than `none` (`HMProfile.DeviceModelSource["protocol"]`): the SInput and joypad-steam-input personas, the Nintendo personas, the DualShock 3 and `xbox-one-s-full` that build their own reports, and the 2026 Steam Controller among them. The lane is a thread of its own at the poll thread's priority. It keeps one frame waiting, the newest, in two buffers that trade places, so neither thread allocates once the byte buffer has held the longest frame. Frames go out in the order they were handed over, and a frame never goes out after a newer one. A submit that throws on the lane's thread throws again from the next hand-over, on the poll thread, which reports it as it reports a submit that threw there. Step 5's code is the same either way: it calls the controller's submit methods and goes on.

### Virtual Controller Creation

```csharp
private IVirtualController CreateVirtualController(int padIndex, VirtualControllerType controllerType,
    string capturedProfileId, in ExtendedBuild build, in KbmBuild kbm)
```

Runs on the Pass 2 worker. The type, profile slug, Extended build and Keyboard + Mouse build are captured on the polling thread when the create is kicked.

1. For Xbox, PlayStation, Nintendo, and Extended, `EnsureHMaestroContext()` initializes the shared `HMContext` (stale-device sweep, profile load, driver install). The create returns null if that failed. MIDI, KBM, and VR skip it
2. Create the concrete controller for the captured `controllerType`. The profile slug is the captured one, or the category default when empty (`xbox-series-xs-bt`, `dualsense-composite`, `padforge-custom`, `switch-pro`):
   - `CreateHMaestroController(VirtualControllerType.Xbox, profileId, padIndex, in build)` for Xbox slots
   - `CreateHMaestroController(VirtualControllerType.PlayStation, profileId, padIndex, in build)` for PlayStation slots
   - `CreateHMaestroController(VirtualControllerType.Extended, profileId, padIndex, in build)` for Extended slots. For every HM type it resolves the profile through `_hmaestroContext.GetProfile(profileId)`, falling back to `HMaestroProfileCatalog.GetProfileById` for synthetic entries like `padforge-custom`. On a customized Extended slot it applies the product string and the VID/PID through `HMProfileBuilder`, and makes the report with `HidDescriptorBuilder` where `HMaestroProfileCatalog.SendsPlainReport` says so. It returns `new HMaestroVirtualController(_hmaestroContext, effectiveProfile, type, identityKey)`, where `identityKey` comes from `IdentityKeyForPad` and the pad's position in its group's order list. HIDMaestro refuses a key in use, so when another pad's running controller holds that key, as after a slot was moved or deleted, the pad takes the first position's key that nobody holds
   - `CreateHMaestroController(VirtualControllerType.Nintendo, profileId, padIndex, in build)` for Nintendo slots (`switch-pro` by default, or `switch2-pro-controller` or `switch2-pro-controller-composite`, with no Customize)
   - `CreateMidiController(padIndex)`. Creates virtual MIDI endpoint with computed instance number
   - `CreateKeyboardMouseController(padIndex, in kbm)` for Keyboard + Mouse slots. A slot whose two halves are on Windows input gets `KeyboardMouseVirtualController(padIndex)`. A half on a keyboard or mouse model sets up the HIDMaestro context first, resolves the profile (`_hmaestroContext.GetProfile`, then `HMaestroProfileCatalog.GetProfileById`), and passes context and profiles to the controller, whose `Connect()` makes the virtual devices. A mouse model whose X and Y are absolute (`KbmDeviceCaps.ReportsPlaces`) is refused with an error on the slot, since the slot sends movement. See [Virtual keyboards and mice](../features/virtual-controllers.md#virtual-keyboards-and-mice)
   - `HMaestroVRController()` for VR slots. Takes no pad index at construction. `RegisterFeedbackCallback` supplies it afterward, the same as every other type
3. An Extended slot with the OEM-name override on claims the DirectInput OEM-name entry under the profile's vendor ID and HID product ID (`ProfileHidProductId`), then the create calls `vc.Connect()`. While a controller that brings up a HID device connects (`BringsUpHidDevice`: a HIDMaestro controller, or a Keyboard + Mouse controller on a virtual keyboard or mouse), every row counts as dropped by PadForge's own work (`OwnDrops.Begin` and `End`), since the new device's arrival can drop a physical Xbox pad for a moment (#600). HIDMaestro's `CreateController` runs `SetupController`, which waits in `WaitForHidChild` and `WaitForDeviceStarted` and, on profiles that use xinputhid or the XUSB companion, polls up to 500 ms for the new XInput slot, so there is no consumer-side mask snapshot or spin-wait. A VR slot's `Connect()` throws when `HMVR.IsSteamVRInstalled` is false or `HMVR.EnsureDriverRegistered()` fails, since the OpenVR driver has no host to register with. The create catches it, raises an error, and returns null
4. Register feedback callback: `vc.RegisterFeedbackCallback(padIndex, VibrationStates)`. An HM VC subscribes `HMController.OutputDecoded` (Sony and Switch Pro decoded motors) and `HMController.OutputReceived` (XUSB, Xbox HID rumble and impulse triggers, Steam Deck rumble and haptics, PID FFB) and writes to motors it makes here, its own. A DualSense virtual also starts its pass-through dispatcher. A VR VC writes `HMVRController.HapticReceived` pulses to `VibrationStates[padIndex]`
5. Publication, in the worker: `TryPublishCreatedController` takes `_vcLifecycleLock` and installs the VC only if the slot is still empty. It puts an HM VC's motors at `VibrationStates[padIndex]` and registers effects (`PrepareDeviceEffectsForPublication` on an HM VC, or a new `UserEffectsDispatcher` in `_nonHmDispatchers` for a KBM, MIDI, or VR VC when the slot has a `DeviceSlotConfig`, so a Sony pad mapped to it still receives effect packets) and, when the controller exposes USB audio, the composite-persona feed (`AudioPassthroughService.RegisterPersonaFeed`). After publication the worker runs `RequestPersonaReconcile`, `StartDeferredEffects`, and, for HM, `FinalizeNames`. No counters are incremented

### Virtual Controller Destruction

```csharp
private void DestroyVirtualController(int padIndex)   // => (padIndex, asyncDispose: false)
private void DestroyVirtualController(int padIndex, bool asyncDispose)
```

1. Retire the slot's persona audio feed and silence its rumble-audio lane. On an HM VC, `UnregisterFeedback()` parks `FeedbackPadIndex` at -1 and drops the VC's motors, so late driver callbacks do nothing.
2. Put a new `Vibration` at `VibrationStates[padIndex]`, with all four motors at rest and no PID force, reset the slot's button SOCD, dispose a non-HM effects dispatcher, release OEM-name claims, and clear the applied Extended snapshot.
3. With `asyncDispose` (always used for MIDI), run `vc.Disconnect()` + `vc.Dispose()` on a thread-pool task, record it in `_pendingDisposeTask[padIndex]`, then set `_virtualControllers[padIndex] = null`. Pass 2 creates nothing until every pending dispose finishes.
4. Without it, call `vc.Disconnect()` and `vc.Dispose()` inline, best effort. The caller clears `_virtualControllers[padIndex]`.

`HMaestroVirtualController.Disconnect()` disposes the `HMController`, which removes the HIDMaestro device. A controller that is never disposed stays on the bus until the engine stops and the context disposes its remaining controllers. Destruction leaves `_slotInitializing` alone.

### Slot Activity Check

```csharp
private bool IsSlotActive(int padIndex)
```

Returns true if:
1. `SettingsManager.SlotCreated[padIndex] && SettingsManager.SlotEnabled[padIndex]`
2. At least one online device is mapped to this slot (found via `FindByPadIndex` + `FindFirstDeviceByInstanceGuid`)

```csharp
private bool HasAnyDeviceMapped(int padIndex)
```

Returns true if any UserSetting (online or offline) has `MapTo == padIndex`. Distinguishes "user unassigned all devices" (destroy immediately) from "device temporarily offline" (grace period).

---

## Step 6: PublishSteeringAngles

**File:** `InputManager.Step6.PublishSteeringAngles.cs`

Publishes each slot's steering angle frame for Steering Angle Rumble. The simplest pipeline step.

### Method Signature

```csharp
private void PublishSteeringAngles()
```

**Called by:** `PollingLoop(int generation, int pollRun)` (every active cycle)

**Thread safety:** Writes `_steeringAngleFrames[]` with `Volatile.Write` under `_vcLifecycleLock`. The next pass's Step 2 reads a slot's frame through `ReadSteeringAngleFrame` (`Volatile.Read`).

**Error handling:** Per-slot try/catch. On exception, zeroes the slot's steering-angle frame and raises an error. The slot reads no angle until its next good pass.

### Algorithm

For each of the 16 slots, `PublishSteeringAngleFrame(padIndex)` (`InputManager.SteeringAngleRumble.cs`) takes `_vcLifecycleLock` and writes `_steeringAngleFrames[padIndex]`: `SteeringAngleRumble.Pack(CombinedOutputStates[padIndex])` for a live, active Xbox or PlayStation slot, and 0 for any other. A slot counts while the engine runs with its outputs not quiesced and not idle, `SuspendWhenBackground` is off or PadForge is in the foreground, the slot is created and enabled, and its virtual controller is connected with the slot's inactivity counter at 0.

Through 5.3.1 this step was `RetrieveOutputStates`. It also copied each slot's combined gamepad, keyboard and mouse, and touchpad state into `RetrievedOutputStates[]`, `RetrievedKbmRawStates[]` and `RetrievedTouchpadStates[]` for the interface. The interface reads `CombinedOutputStates[]`, `CombinedKbmRawStates[]` and `CombinedTouchpadStates[]` themselves, so nothing read the copies, and 6.0.0 removed them.

---

## Thread Safety Summary

Main threads that share pipeline state:

| Thread | Role | Writes | Reads |
|---|---|---|---|
| **Engine** (`PadForge.InputManager`, AboveNormal) | 6-step pipeline at the polling rate (60 to 10000 Hz) | All `Combined*States`, `CombinedMotionRows`, `MotionSnapshots`, device InputState, VCs, and new motors in `VibrationStates` on VC teardown plus PID re-evaluation (`TickFfb`) | `MacroSnapshots`, `SlotControllerTypes`, `VibrationStates`, `IsIdle`, `PollingRateHz` |
| **UI** (WPF Dispatcher, 33 ms timer, parked at 1 s while the window cannot render) | Read output for display, write config | `MacroSnapshots`, `SlotControllerTypes`, `SlotCustomLayouts`, `SlotExtended*`, `TestRumbleTargetGuid`, `IsIdle`, and `_virtualControllers` under `_vcLifecycleLock` (reorder, bubble-down cascade, inactivity teardown) | `Combined*States`, `CurrentFrequency`, device InputState |
| **Read-pause scan** (thread pool) | Decide which devices' reads pause | The plan, through one volatile field the poll thread takes only while its key still holds | Copies of the configuration taken on the poll thread |
| **VC lifecycle workers** (thread pool) | Pass 2 creates, async disposes | `_virtualControllers` (publication under `_vcLifecycleLock`), `_slotInitializing`, `_createFailed` | `SettingsManager` slot flags, `SlotControllerTypes` |
| **HIDMaestro callbacks** (SDK threads: `HMOutputReader_{index}` per controller, `HMVRController.HapticLoop` for VR) | Game rumble and FFB feedback | `VibrationStates[padIndex]`: body motors, impulse-trigger motors, PID FFB fields. A Sony virtual's reader also records the game's lightbar (`GameLightbar`, #494) | (none) |
| **HIDMaestro submit lanes** (`PadForge HIDMaestro submit {profile}`, AboveNormal, one per controller whose profile has a protocol host) | Send the frames Step 5 hands over | Nothing in the pipeline. The lane keeps the newest frame waiting and sends it to the `HMController` | The frame Step 5 handed over, under the lane's lock |
| **Peripheral host** (`PeripheralLink`, `PeripheralHidpp`, `PeripheralGameSense` and `SensaHaptics` threads, Chroma and LED SDK tasks, #494) | Link device rows to vendor paths, play levels, paint colors | The link table (swapped whole), backend states, `UserDevice.PeripheralOutputs` | Haptic levels from Step 2, lighting claims from the effects dispatchers, Set Chroma Color assertions from Step 4b |

A `PadForge.MouseInjector` thread (AboveNormal) sends the ordered key and button queue and the accumulated mouse deltas through SendInput (`FlushPendingInput`). The devices that watch this PC fill that queue from the threads they are heard on.

The hooks' thread `InputHookManager` (Highest) runs while a consumed input, a chord or a capture needs it.

**Synchronization mechanisms:**
- `SyncRoot` locks on `UserDevices`/`UserSettings` for collection access
- `_vcLifecycleLock` serializes VC lifecycle changes: `UpdateVirtualDevices` holds it for a whole cycle, and create publication, the UI's reorder, the bubble-down cascade, and the inactivity teardown each take it for their whole change. `SlotControllerTypes[]` writes are single-word enum stores, torn-write-safe on x64
- A `Volatile` handshake on `_hmInactivityFired` between the polling thread's fire and the UI thread's teardown
- `_hmaestroContextLock` for double-checked lazy init of the shared `HMContext`
- `volatile` on `_running`/`_idle` for cross-thread visibility
- The On-Screen Keyboard (#566) runs on the poll thread. The window posts clicks through a `ConcurrentQueue` (`_oskCommands`), hands in its layout through a volatile field, and reads the published `OskView` and the hold-to-move delta (`_oskMoveLock`) back. The menu keyboards' create and dispose workers publish under `_vcLifecycleLock`
- `_suppressionLock` in `InputHookManager` keeps the static and the layer-gated parts of the consume sets apart. The hook thread reads the joined set through a volatile reference
- `InputCapture` has one lock, `_gate`. The hooks' thread, the UI, two timers and the thread that speaks to the other PC take it, so nothing under it may wait. Raw Input's thread does without it, since `Runs` and `Moved` read one volatile field
- Atomic reference swaps for `ud.InputState` and `MacroSnapshots[i]`
- Struct value copies for `Gamepad` and other small value types. A single aligned field read or write is atomic on x64, but a whole `Gamepad` copy (20 bytes) is not, so the UI can read one frame that mixes two polls' fields

---

## Data Flow Summary

<div class="pf-flow" markdown>

1. **Physical device** (SDL3, Raw Input or a web controller)
2. **`CustomInputState`**, from Step 2 (`GetCurrentState`)
    - Unsigned axes 0–65535, `bool[]` buttons, centidegree POVs, gyro and accel
3. **One raw state per UserSetting**, from Step 3 (`MapInputToGamepad`, `MapInputToExtendedRaw`, `MapInputToMidiRaw`, `MapInputToKbmRaw`, `MapInputToVrRaw`), which parses the mapping descriptors, converts the axes and applies deadzones and curves
    - `Gamepad` struct (signed axes, XInput button bitmask, ushort triggers)
    - or `RawHidState` (signed `short[]` axes, `uint[]` button words, `int[]` POVs)
    - or `MidiRawState` (`byte[]` cc values, `bool[]` note states)
    - or `KbmRawState` (VK codes, mouse delta and buttons)
    - or `VrRawState` (SteamVR hand pair)
4. **The combined state of a slot**, from Step 4 (`CombineOutputStates`), which merges multiple devices per slot (OR, MAX and magnitude rules)
    - `CombinedOutputStates[slot]`, `CombinedRawHidStates[slot]` and so on
5. **Step 4b: `EvaluateMacros`**
    - Trigger state machine, injects button, axis, volume and mouse actions (in-place modification)
6. **Motion stage: `ApplyMotionRows`**
    - The Motion Pitch / Yaw / Roll model composed onto `MotionSnapshots` and `DsuMotionSnapshots` (#475)
7. **Step 5: `UpdateVirtualDevices`**, which creates and destroys VCs and submits reports
    - `HMaestroVirtualController`: `SubmitGamepadState` / `SubmitRawHidState` / `SubmitRawReport` → HIDMaestro Xbox / PlayStation / Nintendo / Extended (XInput, DirectInput, raw HID)
    - `MidiVirtualController.SubmitMidiRawState` → Windows MIDI Services endpoint
    - `KeyboardMouseVirtualController.SubmitKbmState` → Win32 `SendInput`, or a HIDMaestro virtual keyboard and mouse per half
    - `HMaestroVRController.SubmitVrState` → HIDMaestro OpenVR driver (SteamVR hands)
8. **Step 6: `PublishSteeringAngles`**
    - `_steeringAngleFrames[slot]` → the next pass's Step 2 (Steering Angle Rumble)

</div>

`CombinedOutputStates[slot]` also goes to the UI on the 30 Hz timer (Home cards, axis bars, button indicators).

**The feedback path**, from the game through the virtual controller and PadForge to the physical device:

<div class="pf-flow" markdown>

1. **The game** writes output (`XInputSetState`, HID output report, PID FFB)
2. `HMController.OutputReceived` / `OutputDecoded`
3. `VibrationStates[slot]`
4. **Step 2: `ApplyForceFeedback()`**, one output per pad family
    - Sony (DS4/DualSense): `UserEffectsDispatcher` (sole writer, SDL skipped)
    - Xbox One+ (One/Elite/Series): `XboxImpulseHidWriter` raw HID (sole writer, SDL skipped)
    - Logitech / Fanatec / Thrustmaster wheels, Fanatec pedals, Padix converters: vendor raw HID writers (SDL skipped)
    - Haptic mice and keyboards, the Razer Sensa row: `PeripheralOutputs.SetMotors`, played by the HID++, GameSense or Interhaptics worker (SDL skipped, #494)
    - Everything else: `SDL_RumbleJoystick` / SDL haptic effects

</div>

**The lighting path** for mice, keyboards and vendor rows (#494):

<div class="pf-flow" markdown>

1. **The game** writes a DS4 or DualSense lightbar
2. `HMController.OutputDecoded` → `GameLightbarCapture[slot]`
3. The slot's `UserEffectsDispatcher`: `LightPeripheral` (Lights & Sound lighting mode under the game's color)
4. `PeripheralOutputs.SetLighting` claim
5. HID++, Chroma, LED SDK or GameSense worker

</div>

---

## Key Types Reference

### Gamepad Struct

```csharp
public struct Gamepad
{
    public ushort Buttons;
    public ushort LeftTrigger;     // 0-65535
    public ushort RightTrigger;    // 0-65535
    public short ThumbLX;          // -32768 to 32767
    public short ThumbLY;
    public short ThumbRX;
    public short ThumbRY;

    // Out-of-mask extras. All 16 XInput-equivalent bits in Buttons are
    // taken, so these ride their own bools.
    public bool Share;         // Xbox Series Share. HM exposes it as HMButton.Share (bit 12)
    public bool MicMute;       // DualSense mic mute. SDL calls it misc1, HM carries HMButton.Misc1
    public bool LeftPaddle;    // DualSense Edge BACK paddles (wire bits 0x40 / 0x80)
    public bool RightPaddle;
    public bool LeftFunction;  // Edge front Fn buttons (0x10 / 0x20), SDL's LEFT/RIGHT_PADDLE2
    public bool RightFunction;

    // Button flag constants
    public const ushort DPAD_UP        = 0x0001;
    public const ushort DPAD_DOWN      = 0x0002;
    public const ushort DPAD_LEFT      = 0x0004;
    public const ushort DPAD_RIGHT     = 0x0008;
    public const ushort START          = 0x0010;
    public const ushort BACK           = 0x0020;
    public const ushort LEFT_THUMB     = 0x0040;
    public const ushort RIGHT_THUMB    = 0x0080;
    public const ushort LEFT_SHOULDER  = 0x0100;
    public const ushort RIGHT_SHOULDER = 0x0200;
    public const ushort GUIDE          = 0x0400;
    public const ushort TOUCHPAD       = 0x0800;  // PlayStation slots only, used by macros
    public const ushort A              = 0x1000;
    public const ushort B              = 0x2000;
    public const ushort X              = 0x4000;
    public const ushort Y              = 0x8000;

    public bool IsButtonPressed(ushort flag);
    public void SetButton(ushort flag, bool pressed);
    public void Clear();
}
```

### RawHidState Struct

```csharp
public struct RawHidState
{
    public short[] Axes;     // Signed short range, up to 8 axes
    public uint[] Buttons;   // 4 x 32-bit words = 128 buttons max
    public int[] Povs;       // Up to 4, -1=centered, 0-35900=direction (centidegrees)

    // Pre-tuning snapshot of Axes, taken before center offset / boundary
    // reshape / deadzone / curve, so the calibration capture and the
    // preview's cold dot read the frame the samples were recorded in.
    // Runtime-only and absent from every wire and persistence mirror:
    // null when the producer did not populate it, in which case
    // consumers fall back to Axes.
    public short[] HardwareAxes;

    public static RawHidState Create(int nAxes, int nButtons, int nPovs);
    public void SetButton(int index, bool pressed);
    public bool IsButtonPressed(int index);
    public void Clear();     // Zeros axes and HardwareAxes, clears buttons, sets POVs to -1 (centered)
    public void ClearToRest(in CustomControllerLayout layout);   // Clear(), then trigger axes to short.MinValue (rest)
}
```

### CustomInputState Class

```csharp
public class CustomInputState
{
    public const int MaxAxis = 24;
    public const int MaxSliders = 8;
    public const int MaxPovs = 4;
    public const int MaxButtons = 256;

    public int[] Axis;      // Unsigned 0-65535
    public int[] Sliders;   // Unsigned 0-65535
    public int[] Povs;      // Centidegrees, -1=centered
    public bool[] Buttons;  // true=pressed
    public float[] Gyro;    // [X,Y,Z] rad/s (SDL standard)
    public float[] Accel;   // [X,Y,Z] m/s^2 (SDL standard, Y=up has gravity)
}
```

That is the gamepad core only. `CustomInputState` also carries the optional sub-states each device family populates: `Touchpads`, `Midi`, `Ir`, `JoyConIrIntensity`, `JoyCon2MouseDX` / `DY`, `AccelAux`, `GyroAux`, `MouseRawDX` / `DY`, `CapSense`, `NfcTag`, and the battery pair. Most are null or zero unless the device exposes the capability, which is what keeps the per-poll allocation cost at zero for a plain gamepad. See [Engine Library](engine-library.md) for the full field list.

### IVirtualController Interface

```csharp
public interface IVirtualController : IDisposable
{
    VirtualControllerType Type { get; }
    bool IsConnected { get; }
    int FeedbackPadIndex { get; set; }
    void Connect();
    void Disconnect();
    void SubmitGamepadState(Gamepad gp);
    void RegisterFeedbackCallback(int padIndex, Vibration[] vibrationStates);
}
```

### VirtualControllerType Enum

```csharp
public enum VirtualControllerType
{
    // XmlEnum preserves the v2 on-disk names ("Microsoft"/"Sony") so old
    // PadForge.xml still deserializes. The in-code identifiers are Xbox /
    // PlayStation to match the Xbox / PlayStation / Extended family naming.
    [XmlEnum("Microsoft")] Xbox = 0,        // Xbox family (360, One, Series, Elite, Adaptive)
    [XmlEnum("Sony")]      PlayStation = 1, // PlayStation family (DS3/DS4, DualSense, PS Move)
    Extended = 2,      // Any other HIDMaestro profile, or a custom HID descriptor
    Midi = 3,          // Windows MIDI Services virtual endpoint
    KeyboardMouse = 4, // Win32 SendInput keyboard + mouse
    Nintendo = 5,      // Virtual Switch Pro or Switch 2 Pro via HM, rides the raw-HID path
    Vr = 6             // SteamVR left+right hand pair via HM's OpenVR driver (#49)
}
```

Numeric values are persisted. Never reorder them, and append new members at the tail.

The concrete device identity (Xbox 360 Wired, DualSense, Logitech G920, ...) is picked within each category by a per-slot preset config or, for Extended, a custom HID descriptor.

---

## See Also

- [Architecture Overview](architecture-overview.md): Solution structure, threading model, design philosophy
- [Engine Library](engine-library.md): `Gamepad`, `CustomInputState`, `ISdlInputDevice`, `Vibration`, `PadSetting`
- [Services Layer](services-layer.md): `InputService` (UI-engine bridge), `SettingsService`, `RecorderService`
- [Virtual Controllers](../features/virtual-controllers.md): `IVirtualController` implementations consumed by Step 5
- [HIDMaestro Deep Dive](hidmaestro-deep-dive.md): Extended HID descriptors, FFB callbacks, device lifecycle (Step 5 details)
- [SDL3 Integration](sdl3-integration.md): SDL3 P/Invoke, `SdlDeviceWrapper`, sensor reading, haptic
- [Settings and Serialization](settings-and-serialization.md): `SettingsManager` slot arrays, `PadSetting` mapping descriptors
- [DSU Protocol Implementation](dsu-protocol.md): `DsuMotionServer` broadcast called after Step 2
- [Peripheral Outputs Internals](peripheral-outputs-internals.md): The workers behind Step 2's haptic peripherals, the dispatcher's peripheral lighting and Set Chroma Color
- [Remote Play Internals](remote-play-internals.md): What a watching device does with the output queue, and the capture in the hooks

---

*Last updated for PadForge 7.1.0.*
