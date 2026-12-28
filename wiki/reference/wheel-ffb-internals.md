# Wheel Force Feedback Internals

*How a game's force feedback reaches a real wheel: the HID PID decode chain, the three vendor writers, the host-sampled and software paths in `ForceFeedbackState`, and the RPM-LED telemetry system.*

This is the developer-side companion to [Wheel](../features/wheel.md) (the user guide). See [Force Feedback](../features/force-feedback.md) for the rumble and generic-haptic side, and [Wheel Centering Internals](wheel-centering-internals.md) for Vehicle mode and the Release Test, which ride on the writers below.

---

## Two pipelines, one set of writers

Two force pipelines converge on the same vendor writers:

- **Game PID force feedback** (DirectInput games): the game writes HID PID output reports to an Extended virtual controller. `HMaestroFfbDecoder` parses them into a `Vibration` carrying direction and condition data.
- **XInput rumble** (Xbox-target games): the two motor bytes become scalar `Vibration` fields, which wheels translate into an oscillating constant force.

Both land in the virtual controller's own `Vibration` (`HMaestroVirtualController.Motors`), made in `RegisterFeedbackCallback`. `TryPublishCreatedController` puts it in as the slot's `VibrationStates` entry, and a slot reorder moves it with the controller, so a game's force never lands on another slot. A destroyed controller leaves a new entry behind. The entry is what `ApplyForceFeedback` in `InputManager.Step2.UpdateInputStates.cs` merges into the single aggregation buffer, `_combinedVibration`. Everything downstream reads from it.

A third destination joined in 4.1.0: the Bass Shakers lane (#236) turns the same game force into low-frequency audio. It bypasses `_combinedVibration` and the writers:

- `HMaestroFfbDecoder.Apply` stores the game-authored motor pair in `LastComputedMotors`, computed purely from the uploaded PID effect set, so macro rumble (a downstream per-device merge) never reaches it.
- `TickFfb` packs the pair into the virtual controller's inbound rumble pack via `LfeOutputState.Pack`.
- `UpdateRumbleAudioLane` in `InputManager.Step5.VirtualDevices.cs` publishes each slot's pack once per poll tick through `RumbleAudioService.PublishIfCurrent`. It runs after `UpdateVirtualDevices` so a slot destroyed on this tick publishes zeros on the same tick, and it max-merges the slot's live `VibrationStates` onto the pack, which is what makes the preview's test-rumble buttons audible on the shakers. A voice the config disables is masked out of the pack by its 16-bit lane.

So game force feedback reaches vendor wheels, scalar rumble devices, and bass-shaker audio endpoints. The controller's **Bass Shakers** card configures the endpoint. See [Force Feedback](../features/force-feedback.md#bass-shakers) for the user-facing side.

---

## Files

| File | Role |
|---|---|
| `PadForge.App/Common/Input/HMaestroVirtualController.cs` | Forwards HM HID-output and HID-feature packets into the decoder, and writes XInput motor bytes straight to the controller's own `Vibration`, which is the slot's `VibrationStates` entry. |
| `PadForge.App/Common/Input/HMaestroFfbDecoder.cs` | Parses HID PID reports into a `Vibration`. |
| `PadForge.App/Common/Input/InputManager.Step2.UpdateInputStates.cs` | `ApplyForceFeedback` aggregates per slot and dispatches to a vendor writer. |
| `PadForge.App/Common/Input/LogitechRawHidWriter.cs` | Logitech native HID. Original C#, wire protocol checked against `new-lg4ff`, read as documentation. |
| `PadForge.App/Common/Input/FanatecRawHidWriter.cs` | Fanatec native HID. Original C#, wire protocol checked against `hid-fanatecff`, read as documentation. |
| `PadForge.App/Common/Input/ThrustmasterRawHidWriter.cs` | Thrustmaster native HID. Original C#, wire protocol checked against `hid-tmff2`, read as documentation. |
| `PadForge.App/Common/Input/WheelRangeLimits.cs` | The rotation range each native wheel takes, from its writer's `RangeLimits`. The Wheel card's slider spans it. |
| `PadForge.App/Common/Input/WheelCenteringWriter.cs` | Vehicle mode's spring, damper, friction and centering force on the three vendor wheels. See [Wheel Centering Internals](wheel-centering-internals.md#sending-a-frame). |
| `PadForge.App/Common/Input/WheelCenteringFacts.cs` | What a device's wheel can do, which decides the Wheel and Centering cards. |
| `PadForge.Engine/Common/ForceFeedbackState.cs` | The `Vibration` carrier, the host-sampled and software paths, the SDL writer for generic devices. |
| `PadForge.App/Common/Input/InputManager.Step3.SteeringLockFeedback.cs` | The at-lock feedback channels for a steering source. |
| `PadForge.App/Common/Telemetry/` | The RPM-LED telemetry sources, hub, and LED map. |

---

## Decode chain

`HMaestroVirtualController` holds an `HMaestroFfbDecoder`, constructed when the controller's HID descriptor carries the PID force-feedback block (the gate is descriptor presence, not VID, so catalog profiles keep their identity). The HM output callback routes by packet source: a HID-output report goes to `_ffbDecoder.OnHidOutput` then immediately `Apply`, a HID feature report (the Create-New-Effect path) goes to `OnHidFeature`, and an XInput packet writes the scalar motor bytes directly and zeroes the trigger motors, since the XUSB wire carries none. A per-tick `TickFfb` calls `ApplyIfDue` so that a ramp or a fade moves and duration-bounded effects expire even without new packets.

`HMaestroFfbDecoder.OnHidOutput` dispatches per report ID: Set Effect (0x11), Set Envelope (0x12), Set Condition (0x13, the bit-packed per-axis condition coefficients for spring, damper, inertia, and friction), Set Periodic (0x14), Set Constant (0x15), Set Ramp (0x16), Effect Operation (0x1A, start and stop), Block Free (0x1B), Device Control (0x1C), and Device Gain (0x1D). It also handles the pre-allocation flow where the OS writes parameters before the SetFeature allocates the real effect block. `ParseFfbScales` walks the report descriptor once at construction to normalize hand-authored descriptors (the SideWinder ranges) into canonical units.

`Apply(Vibration vib)` makes one force of the constant forces, ramps and waves that run at once (`ForcesAtOnce`), takes it or the strongest condition effect, whichever is stronger (the magnitude after its own effect gain, a wave's offset added to it), writes its type, signed magnitude, direction, period and the wave's placement (its phase, its start and its offset) along with the device gain, splits the polar direction into left and right motor scalars so rumble-only devices still feel directional force, and copies the coefficients of the strongest spring, damper, inertia or friction effect into the vibration's condition axes. The signed magnitude, the coefficients and their saturations carry the effect's own gain, so a game that fades an effect by its gain fades it on the wheel too. An effect with a start delay is silent until the delay has passed, and its duration counts from there.

The `Vibration` carrier lives in `PadForge.Engine/Common/ForceFeedbackState.cs` with scalar motor fields, directional fields (`EffectType`, `SignedMagnitude`, `Direction`, `Period`, `WavePlacement`, `DeviceGain`), and condition fields. While a condition effect plays, `Beside` holds the game's effects by kind for a wheel or a stick, which runs them side by side: one spring, one damper and one friction (`ConditionSet`, with inertia in the damper's place where no damper plays) and the game's constant forces, ramps and waves as one force (`ForceEffect`). Two condition effects of one kind are added up into one (`ConditionAxisData.And`): each side pushes with both strengths, from the mean of the two edges at which they begin, weighted by strength, and the limits add up.

---

## Aggregation and dispatch

`ApplyForceFeedback(UserDevice ud)` in Step 2 combines every slot the device is mapped to (motors max-combined, the first slot with directional or condition data becomes the directional source) into `_combinedVibration`, then dispatches by device identity:

- Sony pads (DualSense, DualShock 4) return early. They are written by `UserEffectsDispatcher` and `PlayStationEffectWriter`.
- A Remote Link device (a `peer://` path) ships through `RemoteLinkOutputRouter` instead of writing locally. A vendor wheel ships a semantic wheel frame, and every other device ships the combined `Vibration`.
- Xbox One and later take the `XboxImpulseHidWriter` path.
- Padix PSX/USB converters take the `PadixConverterRawHidWriter` path.
- Bliss-Box adapter ports take the `BlissBoxRuntime.SetRumble` path while **Read Bliss-Box Adapters** is on.
- Logitech, Fanatec, and Thrustmaster wheels and Fanatec pedals (gated by `IsLogitechWheel` / `IsFanatecWheel` / `IsThrustmasterWheel` / `IsFanatecPedal`) take the vendor-writer block.
- Everything else falls to `ForceFeedbackState.SetDeviceForces` (the SDL path).

A game's force and its condition effects play at once. `WheelCenteringWriter.WriteGameForce` writes them to a Logitech or a Thrustmaster wheel: the force in the first slot or ID, and the spring, the damper and the friction each in the one its kind has. `WriteFanatecGameForce` writes a Fanatec base's force and one condition effect, in its kind's slot. On a device SDL drives, `ForceFeedbackState.SetForceAndCondition` keeps the force in the main effect and gives one condition effect an effect of its own. A device that holds a single effect has the force, and the condition effect while no force plays. Each effect goes out only when it changed.

Per-frame force is throttled by a change-detection struct cached in `_appliedWheelFfb`, because re-sending an unchanged force every poll is a blocking HID write that halves the poll rate with a wheel attached.

The wheel counts as holding a force only once it took the report. When a Logitech, Fanatec or Thrustmaster wheel on this PC refuses one, `WheelRefused` drops what PadForge noted of it, and the pass sends it nothing for 100 ms (`WheelRefusedPauseMs`). It then sends the whole state again: the force, the range and auto-center, centering's effects and the lights. A wheel that takes no report at all costs one blocking write in each pause. It stays noted as holding a force, so its stop is sent, and sent again after a pause if the wheel refuses that too.

A set of Fanatec pedals goes the same way. Its two rumble levels (`WheelFfbSig.Pedals`) are written when they change and noted in `_appliedWheelFfb`, a refused report pauses it for 100 ms, and it gets its stop when it is taken off its last controller and when the engine stops. PadForge writes the report itself, so the rumble needs no driver from Fanatec.

---

## The three vendor writers

All three are `internal static class`, frame a vendor-shaped command padded to the device's output-report length, and are original C# written against the wire protocols the open Linux drivers document. Those drivers are GPL and were read as documentation only, so none of their code ships.

### Logitech (`LogitechRawHidWriter`, VID 0x046D)

`IsLogitechWheel` gates G29, G923 (PlayStation variant), G27, G25, Driving Force GT, Driving Force Pro, Driving Force, MOMO Racing, MOMO Force, and WingMan Formula Force GP. The G920 and the Xbox G923 speak HID++ 2.0 and are excluded. Effects: `WriteConstantForce` (with a per-slot download then refresh state), `WriteCondition` (spring command 0x0b, friction command 0x0e only on the G27, G25, DFGT, and DFP, else the damper command for damper and inertia), `WriteAutocenter` (a firmware spring), `WriteRange` (`f8 81` for most, a coarse-plus-fine path for the DFP), and `WriteRpmLeds` (`f8 12`, five LEDs). No firmware periodic, so periodic effects arrive host-sampled.

A wheel with several modes that arrives in its Driving Force mode reports 0xC294. Step 1 calls `SwitchToNativeMode` (`LogitechRawHidWriter.cs` line 361) as each SDL device is accepted. `RealProductId` reads the native model from the wheel's `bcdDevice` (new-lg4ff `lg4ff_identify_multimode_wheel`), and `NativeModeReports` (`LogitechRawHidWriter.cs` line 330) answers the model's own switch, as new-lg4ff does on every probe (`lg4ff_handle_multimode_wheel`): EXT_CMD9 after the revert-on-USB-reset command for the G29, the G27 and the DFGT, EXT_CMD16 for the G25 and EXT_CMD1 for the Driving Force Pro. A G923 in its PlayStation mode (0xC267 with `bcdDevice` 0x38xx) takes its switch in report 0x30 (`lg4ff_switch_from_ps_mode`). Only those two cases are switched. A wheel in another mode of its own stays. Until the wheel detaches and comes back, and on a Driving Force itself, 0xC294 is driven as a Driving Force: 270° and no range command. No wheel has run the switch.

### Fanatec (`FanatecRawHidWriter`, VID 0x0EB7)

`IsFanatecWheel` gates the CSL Elite, CSL DD, DD Pro, ClubSport DD, ClubSport V2 and V2.5, Podium DD1 and DD2, CSR Elite, and Porsche 911 bases. `IsFanatecPedal` gates the ClubSport V3 and CSL pedals (rumble only). High-resolution bases write 16-bit force. `WriteAutocenter` is a software centering spring routed through a slot-1 condition and re-asserted with every constant-force write, because Fanatec bases expose no firmware auto-center and the range command disables the stock spring. `WriteRange` sends three reports. `WriteRpmLeds` writes the base strip and the rim strip separately, nine LEDs. No firmware periodic.

Every wheel and pedal command goes out on report 0x01 (`CommandReportId`), the first output report a Fanatec base declares. hid-fanatecff sends all of its commands through that report (`ftec_init`), and Linux writes its ID ahead of the payload. Through 5.1.0 the wheel commands went out as report 0x00, which a base that numbers its reports refuses, so a CSL DD got no force feedback. The pedal rumble already used 0x01. No Fanatec base has run the change yet.

### Thrustmaster (`ThrustmasterRawHidWriter`, VID 0x044F)

`IsThrustmasterWheel` gates the T300RS variants, T-GT II, T248, TX, TS-XW, and TS-PC. The T150 uses a separate driver and is excluded. This writer is stateful and multi-packet (upload, play, update, stop), with an armed-kind cache per effect ID so switching effect kind re-uploads while the same kind updates live. The wheel holds sixteen effects by ID, the header's ID byte being the effect ID plus one (hid-tmt300rs.c `t300rs_fill_header`). The game's force has ID 0 (`GameEffect`), the spring, the damper and the friction have IDs 1 to 3 (`Spring`, `Damper`, `Friction`), and Vehicle mode's centering force has ID 4 (`CenteringForce`). It is the only writer with `WritePeriodic`, a firmware-native periodic generator (`WaveformCode` maps square, triangle, sine, and the two sawtooths). It takes the un-sampled peak, not the host-sampled level. The offset goes in the same report, held to the room the wave leaves below a full force, since the wheel misbehaves past it (hid-tmt300rs.c `t300rs_calculate_periodic_values`). `WriteAutocenter` and `WriteRange` are firmware-native. `WriteRpmLeds` writes fifteen LEDs.

---

## Host-sampled and software paths

`ForceFeedbackState` holds the static math used by the dispatch plus the SDL writer for generic devices:

- `ComputeWheelSteeringPeak` gain-scales the signed magnitude and projects the polar direction onto the steering axis. This is the steady amplitude Thrustmaster uploads as a firmware periodic.
- `ComputeWheelSteeringOffset` does the same with a wave's offset.
- `ComputeWheelSteeringLevel` multiplies that peak by `PeriodicWaveform`, the instantaneous waveform multiplier, adds the offset and holds the sum within a full force. For Logitech and Fanatec, which have no firmware periodic generator, a periodic effect becomes this oscillating constant force. The wheel gets a new level every 2 ms (`WaveLevelMs`), as new-lg4ff and hid-fanatecff send one, and the pass does not wait for it to arrive (`WheelCenteringWriter.StartForce`, `RawHidOutput.Start`). While one is on its way the next is left out, and one that did not arrive is followed by one that is waited for. A level of 0 would stop the effect, so one in the midst of a wave goes out as the neutral 1 (`WheelCenteringWriter.WaveForce`). Where each level is a write that the pass waits for, or a frame to another PC, it is kept for 16 ms (`HeldLevelMs`). The effects' time runs on `EffectClock`, which goes on with the performance counter, since `Environment.TickCount64` moves in steps of about 16 ms.
- `ComputeWheelRumbleLevel` turns rumble-only motor values into an oscillating constant force (heavy motor on a 120 ms period, light on 40 ms). This is what wheels get from XInput games. Its levels go out as a wave's do.
- `AutoCenterCoefficient` and `ApplyAutoCenterSpring` are the software auto-center for generic SDL wheels. The coefficient reads `AutoCenterStrength` (0 to 100% as 0 to 32767), and is 0 while Vehicle mode centers the wheel. The spring is a symmetric `SDL_HAPTIC_SPRING` in an effect of its own beside the main one, so rumble plays on top of it (#572). The game's force or Constant Force takes the wheel from it: the spring is destroyed before the game's effect is made, and comes back when the game stops. `HoldsOnlyTheSpring` handles a device that holds one effect: a spring refused beside the main effect is tried alone, once per device, and on such a device the spring keeps the effect and rumble waits, as before #572. Each finding is a `HAPTICDIAG` line (`NoteRoom`). Vendor wheels never reach here.
- `IsGenericWheelSpringCapable(hasHaptic, hapticFeatures, inputDeviceType)` is the predicate deciding whether a device may hold that spring: haptic present, `SDL_HAPTIC_SPRING` in the feature mask, and `InputDeviceType.Driving` (which `SdlDeviceWrapper` derives from `SDL_JOYSTICK_TYPE_WHEEL`). `IsGenericWheelVehicleCapable` is its twin for Vehicle mode, with `SDL_HAPTIC_CONSTANT` in place of the spring. `WheelCenteringFacts.Of` calls both, so the Centering card and the forces cannot disagree.
- `ApplyCentering` holds Vehicle mode's centering on a generic wheel, ahead of the game's force and rumble. See [Wheel Centering Internals](wheel-centering-internals.md#sending-a-frame).

An older clause was `NumHapticAxes <= 1`. That hid the wheel's settings for a wheelbase-plus-pedals composite reporting two haptic axes despite a working spring, which is the Moza shape (#282). Axis count is a shape detail, not an identity, so device type replaced it.

The spring is built as `SDL_HAPTIC_CARTESIAN` with `dir0 = 1`, not `STEERING_AXIS`. SDL encodes `STEERING_AXIS` as a DirectInput Cartesian effect with a **zero** direction vector, and Moza is the vendor Linux had to special-case for exactly that on condition effects (`HID_PIDFF_QUIRK_FIX_CONDITIONAL_DIRECTION` discards the caller's direction and forces `0x4000`). Constant and periodic effects keep their real direction: `STEERING_AXIS` on a device that reports one haptic axis, `SDL_HAPTIC_POLAR` on one that reports two or more.

---

## Wheel and Centering card settings

`PadSetting.RotationRange` (default 900), `RotationRangeEnabled` (default 1), `AutoCenterStrength` (default 0), and `WheelRpmLeds` (default 0) all participate in the settings checksum. The first two and the last are the Wheel card's. `AutoCenterStrength` is the Centering card's Spring mode, and the card's Vehicle mode settings are the twelve `Centering*` fields ([Wheel Centering Internals](wheel-centering-internals.md#settings)). The `PadViewModel` bridges them through `InputService`. In `ApplyForceFeedback`, range and auto-center are one-shot, re-sent only when the cached `_appliedWheelSettings` changes. While Vehicle mode centers the wheel or a Release Test runs, the auto-center level is 0, since the wheel's own spring would add to the car's.

`RotationRangeEnabled` "0" is the Wheel card's Set Rotation Range cleared (#512): `WheelRangeLimits.SendsRange` is false, and the one-shot sends the auto-center alone, never `WriteRange`. The cached range is 0 then, so turning the setting back on sends the range again. For a Fanatec base this also leaves out the `f5` coarse-limit report that switches off the firmware centering spring, the spring `hid-ftecff` disables by setting the range at probe. Through the Remote Link the frame still carries the range, with flag bit 3 (8) of the wheel frame set (`OutputEffectCodec.EncodeWheel`, `rangeLeftToWheel`). The owner's `InputService.ApplyRemoteWheel` reads `RemoteWheelRange`, 0 for a range left to the wheel, and sends no range then. An owner from before the bit reads bits 0 to 2 only and sets the range it always did.

Each writer's `RangeLimits(pid)` is the range a model takes. `WriteRange` clamps to it, and `WheelRangeLimits.For` gives the Wheel card the same bounds, which the slider spans through `WheelRangeMinimum` and `WheelRangeMaximum`. A wheel with a fixed range (MOMO, Driving Force, WingMan Formula Force GP) has one bound at both ends. The bounds load with the device whose `PadSetting` loads, through `PadViewModel.LoadWheelRotationRange`, called from `InputService.LoadPadSettingIntoViewModel` and from the startup load in `SettingsService.LoadPadSettings`. They never change from the page's device sync. A device switch saves the outgoing device's values before the incoming device loads, and bounds changed between the two would clamp one wheel's saved range by the other wheel's limits (#512).

Thrustmaster's ranges follow Thrustmaster's documentation where `hid-tmff2` differs. The TS-PC and TS-XW take 40–1080°, as their SDK notes state, where `hid-tmff2` stops at 140°. A TS-PC set to 40° was sent 140° before this (#512). The T248 takes 180–900°: its support page gives 180° as its minimum. The TX keeps `hid-tmff2`'s 140–900°, since no Thrustmaster document gives its minimum.

The visibility gate is `PadPage.SyncTabVisibility`, through `WheelCenteringFacts.Of(ud)`. `hasWheel` is the facts' `NativeWheel`: the OR of the three `IsXxxWheel` gates on the selected device's VID and PID, read from the saved row, so the cards show while the wheel is unplugged. `hasGenericWheel` covers a non-vendor SDL wheel: not `hasWheel`, and the facts' `HasCard`, which needs `CapType == InputDeviceType.Driving` and a connected device that is spring capable or Vehicle capable. Moza bases land here, not in a vendor writer. The `TabWheel` group, Wheel tab index 11, shows when either is true. Its Wheel card (`WheelCard`) shows only for `hasWheel`, and its Centering card for both. See [Wheel](../features/wheel.md) for the user-facing behavior.

---

## Steering at-lock feedback

This lane is separate from the force path above and runs in Step 3, not Step 2. `ApplySteeringLockFeedback` fires once per assigned device per tick from `InputManager.Step3.UpdateOutputStates.cs`, walking the slot's rows for a steering target driven by a steering Kind (winding or angle) or by a Motion Lean descriptor, whose lock state lives in the same `SourceKindRuntime` machine. Those count on a row that drives a stick and on the mouse and scroll rows of Keyboard + Mouse. `IsSteeringTarget` decides, and asks the slot's layout which of a Nintendo or Extended controller's numbered axes are triggers. A Mouse Travel source (`SourceEvaluator.IsMouseTravel`, #600) counts on any row, a virtual wheel's steering axis included, and its lock is kept by the row's layer (`row.LayerMask`). A row modifier source steers nothing and is skipped (`IsRowModifierSource`).

Four channels, each with its own `PadSetting` toggle, all off by default:

- **Rumble pulse** (`SteeringLockRumbleEnabled`): a reactive grip-motor pulse on the lock-entry edge through `MacroRumbleOverrides`.
- **Trigger pulse** (`SteeringLockTriggerVibEnabled`): the same edge on `SteeringTrigVibOverrides`, a separate override whose scalar routes to the trigger actuators. Xbox impulse triggers pick it up in `ApplyForceFeedback` through `GetSteeringTrigVib`, DualSense trigger haptics through the dispatcher. Firing the grip override here would duplicate channel 1 and never reach the trigger actuators.
- **Lightbar pulse** (`SteeringLockLightbarEnabled`): every per-device lightbar on the slot pulses to the lock color, with its own hold and fade windows.
- **Adaptive-trigger resistance** (`SteeringLockATResistanceEnabled`): continuous, not an edge. `SteeringAtResistance[slot]` holds the maximum lock approach across the slot's steering rows, read by `UserEffectsDispatcher` through `SteeringAtResistanceProvider`.

Timings parse from the same settings: `SteeringLockPulseMs` (default 80) for the rumble and trigger pulses, `SteeringLockLightbarHoldMs` (80) and `SteeringLockLightbarFadeMs` (250) for the lightbar.

Two ordering rules are load-bearing. `TryGetLockEdgeTransition` clears the pending edge as it reads, so the test-target scoping check has to return before the row loop, or a non-target device consumes the edge the test target was about to act on. And that early return deliberately leaves `SteeringAtResistance` alone rather than zeroing it, except when nothing on the slot is the test target at all, in which case no pass would write the value and the last nonzero reading would stick.

---

## RPM-LED telemetry

When `WheelRpmLeds` is on and the device is a vendor wheel, Step 2 requests telemetry, computes the rev fraction, and writes the matching `WriteRpmLeds` mask only when it changes.

`TelemetryHub` is demand-driven. `RequestActive` (called each frame a wheel wants LEDs) starts a 60 Hz background poll and auto-stops three seconds after the last request. It polls the registered sources in order and publishes the first with a non-zero max RPM. `RpmLedMap` turns the rev fraction into a bit-0-first LED mask, with a redline blink, and holds the LED counts (5 Logitech, 9 Fanatec, 15 Thrustmaster).

Each source implements `ITelemetrySource` (`Start`, `Stop`, `TryGetSnapshot`) and reads RPM and max RPM from a shared-memory map or a UDP feed. Since PadForge 6 each also fills the snapshot's `Speed` (`SetSpeed`, which sets `HasSpeed`) and, where the game reports the road, `Grip` through `SurfaceGrips`, for Vehicle mode's centering ([Wheel Centering Internals](wheel-centering-internals.md#grip)). The Codemasters flat format and OutGauge send no surface. `MadnessTelemetrySource` reads its sequence number at offset 7320. It read 7316, which is `mCloudBrightness`, before PadForge 6. `BuildSources` sets the order:

| Source | Game | Channel |
|---|---|---|
| `GameTelemetryRowSource(learnedMax: false)` (#531) | the game the Game Telemetry row reads, when it sends a max RPM | the row |
| `ForzaUdpTelemetrySource` | Forza Horizon and Motorsport | UDP |
| `AssettoCorsaTelemetrySource` | Assetto Corsa and Competizione | shared memory |
| `IRacingTelemetrySource` | iRacing | shared memory |
| `RFactor2TelemetrySource` | rFactor 2 and Le Mans Ultimate | shared memory |
| `RaceRoomTelemetrySource` | RaceRoom | shared memory |
| `ScsTruckTelemetrySource` | Euro Truck Simulator 2 and American Truck Simulator | shared memory |
| `MadnessTelemetrySource` | Automobilista 2 and Project CARS 2 and 3 | shared memory |
| `RFactor1TelemetrySource` | rFactor 1 and Automobilista 1 | shared memory |
| `CodemastersUdpTelemetrySource` | F1 22 to F1 25 (UDP formats 2022 to 2025), DiRT, GRID | UDP |
| `OutGaugeTelemetrySource` | BeamNG and Live for Speed | UDP |
| `GameTelemetryRowSource(learnedMax: true)` (#531) | the game the Game Telemetry row reads, when it sends no max RPM | the row |

`GameTelemetryRowSource` opens nothing. It hands the hub the engine values the [Game Telemetry](game-telemetry-internals.md) row last decoded, through `GameTelemetryRuntime.TryGetEngine`. That answers only while the row is live, the car is on track (or the format never says), the max RPM is above zero, and the row published within `EngineStaleMs` (1000 ms).

The hub holds two of them. The first answers when the game sent its max RPM. For a game that sends none, the row learns the max from the highest RPM seen, and the second answers, last in the order, so a source with the game's own max answers before it. For Euro Truck Simulator 2, that is scs-sdk-plugin's. A learned max equals the RPM on the first frame at idle and each time the engine passes its old peak. The second source therefore raises it to 1.05 times the RPM (`LearnedHeadroom`), the headroom `OutGaugeTelemetrySource` keeps. At those moments the strip lights in full but does not blink the shift cue, and it reads true once the engine has revved out.

Two sockets cannot share a port, so the row takes its port from the hub. The three UDP sources implement `IUdpTelemetrySource`, which adds their `Port`. Before the row binds, it calls `TelemetryHub.YieldPort`, which stops the source on that port and keeps it closed until `ReclaimPort`, across hub restarts too. The row calls `ReclaimPort` when its bind fails and when it closes, and a running hub starts that source again. The row decodes every format those three sources read, so the LEDs keep working while it holds the port.

The telemetry readers are original. Where a game's memory layout came from a published SDK or community header, only field offsets and wire facts were used, with no source carried across.

---

## Remote Link wheel relay

A shared wheel works over [Remote Link](remote-link-internals.md) through a parallel dispatch in `InputService`. The consumer ships a semantic wheel frame, and `ApplyRemoteWheel` re-encodes it on the owner with the owner's own vendor writer, calling the same condition, constant-force, periodic, range, auto-center, and RPM-LED entry points Step 2 uses (`WriteCondition` / `WriteConstantForce` on Logitech and Thrustmaster, `WriteWheelCondition` / `WriteWheelConstantForce` on Fanatec, `WritePeriodic` on Thrustmaster only, then `WriteRange`, `WriteAutocenter`, and `WriteRpmLeds` on all three). This is why the writers are referenced from both Step 2 and `InputService`. The wheel frame also carries Vehicle mode's centering frame, which `WriteRemoteWheel` joins to the game's force with `WheelCenteringWriter.MergedForce` and writes with `WheelCenteringWriter.Apply`, after the one-shot settings, as Step 2 does. A wheel outside the three vendors' lists gets no report there and takes no centering from the peer. A wave for a Logitech or a Fanatec wheel comes in the frame's last tail, and the owner plays it level by level (`WheelCenteringWriter.PeerWave`, `InputService.NextRemoteWaveLevel`).

The consumer sends a frame when a byte of it changed, three times more after it (`RemoteLinkOutputRouter.HeldFrame`), and then no more, so the owner keeps a frame that its wheel has not taken. `WriteRemoteWheel` returns whether the wheel took every report, and it leaves out the steps after a refused one. `ApplyRemoteWheel` then clears the one-shot record and hands the frame to `InputManager.OweRemoteWheel`, which starts the same 100 ms pause as after a refused report of the local pass. A frame that comes in the pause waits as well, and only the newest one is kept. `SendOwedRemoteWheel`, at the start of `ApplyForceFeedback`, writes it whole once the pause is over: force, range, auto-center, centering and lights. It drops the frame when the peer no longer has the wheel or outputs are quiesced, and `StopNativeWheel` drops it when it stops the wheel.

---

## Related pages

- [Wheel](../features/wheel.md): the user guide for this feature.
- [Wheel Centering Internals](wheel-centering-internals.md): Vehicle mode, the stability rule and the Release Test.
- [Force Feedback](../features/force-feedback.md): rumble passthrough, the generic-haptic path, and the `Vibration` carrier.
- [Input Pipeline](input-pipeline.md): where `ApplyForceFeedback` runs in Step 2.
- [Engine Library](engine-library.md): `ForceFeedbackState` and the `Vibration` struct.
- [Remote Link Internals](remote-link-internals.md): relaying a shared wheel's force feedback.
- [Game Telemetry Internals](game-telemetry-internals.md): the row whose engine values the hub reads first.

---

*Last updated for PadForge 7.1.0.*
