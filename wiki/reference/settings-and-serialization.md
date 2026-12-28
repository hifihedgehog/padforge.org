# Settings and Serialization

*XML file format, data models, the SettingsManager, and the save/load pipeline that backs every persistent setting.*

> **v3 (2026-04-26):** Rewritten for v3. The HIDMaestro SDK surface, OpenXInput shim, thread-pool lifecycle, and bubble-up cascade live on [HIDMaestro Deep Dive](hidmaestro-deep-dive.md). If anything here drifts from the live source, the live source wins.

> **v3.4 additions.** `AppSettingsData` gains the Remote Link settings: the identity (protected private key, public key, protection mode), the paired-peer trust list (`RemoteLinkPeers`), `EnableRemoteLink`, `RemoteLinkAutoReconnect`, and `RemoteLinkPort`. `PadSetting` gains `RotationRange`, `AutoCenterStrength`, and `WheelRpmLeds` for the wheel settings (all in the checksum). The controller-audio mirror toggle and source persist on the per-device slot config. A MIDI input device persists as an ordinary `UserDevice` record. See [Remote Link Internals](remote-link-internals.md), [Wheel Force Feedback Internals](wheel-ffb-internals.md), and [Controller Audio Internals](controller-audio-internals.md) for how each field is consumed.

> **v4.0.0 additions.** The per-(slot, device) config bag was renamed from `PlayStationSlotConfigData` to `DeviceSlotConfigData`, and its on-disk element names changed to `<DeviceSlotConfigs><Config/>` (AppSettings) and `<ProfileDeviceSlotConfigs><Config/>` (Profiles). The old `PlayStationConfigs` / `ProfilePlayStationConfigs` spellings are read-only legacy aliases migrated forward on load (`ShouldSerialize` false), so one load-save cycle rewrites an old file. `AppSettingsData` and `ProfileData` gain the Keyboard+Mouse SOCD / Snap-Tap config (`KbmConfigs` of `KbmSlotConfigData`, #205), `SoundPackages` (#83), `SlotSoundVolumes`, the default-profile custom touchpad gestures, and `FirstRunTourCompleted` (which retires the `PadForge.firstrun` marker file, and which 6.0.0 removed). `PadSetting` gains the stick boundary-calibration pair (#174), the 12-field trigger rumble routing block (#102), and the Wii pointer-mode fields (#203), all in the checksum and clone list. `ShiftActivator` gains `AutoCancelMs` (Toggle-mode inactivity auto-cancel, #206). `MappingRow` gains the stick-trim trio (#155) and the `StickTrim` combine. `ActionData` grows the sound, rumble-detail, cursor, run-program, text-block, pointer-mode, and Guide-LED action fields.

> **v4.1.0 additions.** The raw-surface key grammar renamed from `Extended*` to `Raw*` (`RawAxis0`, `RawBtn0`, `RawPov0Up`). On-disk element names stay pinned and legacy keys normalize on load (see [Raw-Surface Custom Mappings](#raw-surface-custom-mappings)). `VirtualControllerType` gains `Nintendo` (5, the virtual Switch Pro, #215), with `NintendoSlotOrder`, `MaxNintendoSlots`, and its own positional raw auto-map. `MappingSet` gains the Base-layer appearance trio, `<RumbleAudio>` (bass shakers, #236), button SOCD (`SocdMode` / `SocdPairs`), the `Authoritative` flag, and the Workshop provenance stamps, all gated by `HasAuthoredContent`. `MacroData` gains seven activation modes (`MacroTriggerMode` 5–11, #253) plus `TriggerHoldMs`, `TriggerDoublePressMs`, the shift-layer `LayerMask` gate (#253/#254), `PairId`, and `ReleaseLingerMs`. `MacroActionType` runs through `AxisScale` (51, #251). `MappingSource` and `ShiftActivator` grow the per-source shaping / gating fields and the release / double-press activator fields listed in their tables. `DeviceSlotConfigData` gains the Guide Button LED pair and the synthetic touchpad pressure pair. `TouchpadGestureSettings` gains the Pointer Response block (libinput port) and the mouse-feel fields.

> **v4.2.0 additions.** `VirtualControllerType` gains `Vr` (6, the SteamVR hand pair, #49). It is the one type capped below the global slot count: `SettingsManager.MaxVrSlots` is 1, enforced centrally by `SettingsManager.CanSlotTakeType()`. `AppSettingsData` and `ProfileData` gain `VrSlotOrder` (`<VrSlotOrder>` / `<ProfileVrSlotOrder>`), and `PadSetting` gains a fifth dictionary lane, `<VrMappings>`, keyed on the `VrLayout` vocabulary. `MacroActionType` runs through `HeadphoneVolumeDown` (53). `AppSettingsData` and `ProfileData` gain `EnableShiftLayerFlyout` and `EnableProfileOverlay`. `AppSettingsData` alone gains `HeadsetTrackerAddresses` (#188). `MappingSet` gains the Keep Awake trio and the Workshop stick-shape / gyro-engage / gyro-ratchet stamps. `PadSetting` gains the DualSense mic-mute plus Edge paddle / Fn button descriptors, `TriggerRumbleFold` and `AtVibrationToImpulseEnabled` (#271), the per-stick `LeftThumbSensitivity` / `RightThumbSensitivity`, `Model3DAppearances`, and the aux-gyro bias / magnetometer calibration block. `TouchpadGestureSettings` replaces the pointer stretch pair with the four-field pointer region plus `PointerRegionAuthored` and `RegionSchema`. `PointerStretchX` / `PointerStretchY` survive as deserialize-only aliases.

> **v4.3.0 additions.** `AppSettingsData` gains `WebCustomLayoutsJson` (#296, the browser-built custom pad layouts as one machine-scoped JSON array, deliberately not profile content), the battery-alert trio `BatteryNotifyEnabled` / `BatteryNotifyThreshold` / `BatteryNotifyVibrate` (#293), the voice-macro block `VoicePhrases` / `VoiceMacrosEnabled` / `VoiceMinConfidence` / `VoiceListeningMode` (#317), `MappingPickerHiddenDevices` (#322), and `PsMoveCalibrations` (#277). `MacroActionType` runs through `VoiceListenWhileHeld` (54). `ActionData` gains the pressure-scaled turbo block (#290). `PadSetting` splits the gyro invert toggle into `GyroInvertPitch` / `GyroInvertYaw` / `GyroInvertRoll` (#321), taking the checksum's gyro group to 42. `MappingSource` gains `ParamTiltRangeDeg` / `ParamTiltInnerDz` (#292). `MappingSet` gains `KeepAwakeMotion` (discussion #263). `TouchpadGestureSettings` gains four momentum knobs (#291). `IsPerDeviceTuningKey` gains the `KbmMouseMomentum` and `GyroTilt` raw-bag key families.

> **v4.3.2 additions.** `UserDevice` gains the sparse position arrays `CapButtonIndices` / `CapAxisIndices` (discussion #344), and `LoadFromDevice` gates the effective axis count on `SupportedAxisIndices` when the wrapper produced one. `PadSetting` gains the clipboard-only `SlotSetExtrasJson` / `SlotMacrosJson` payloads (`__SlotSetExtras` / `__SlotMacros`), so a slot Copy / Paste carries the MappingSet's Bass Shakers, SOCD and Keep Awake state plus the slot's macros. `AppSettingsData` gains `DiagnosticsLoggingEnabled` (#303). Autosave is two-tier (#331): a 250 ms engine-visible push every tick, the full save after 2 s of quiet.

> **v4.4.0 additions.** `ProfileData` gains `PollingRateOverrideMs` (#365, `0` = follow the global knob, a rate in Hz as `PollingRateOverrideHz` since 6.0.0) and four nullable legs, `EnableChromaLightbar` (#373), `EnableLightsyncLightbar` (#382), `EnableSensaHaptics` (#374), and `EnableHeadTracking` (#355), where `null` = no opinion. Every one of the five is authored, never snapshotted, and every profile saved before the field reads as no opinion. `AppSettingsData` gains their global legs (`EnableChromaLightbar`, `EnableSensaHaptics`, `EnableLightsyncLightbar`, the `HeadTracking*` quintet), `EnableExternalControl` (#366), the handheld trio `HandheldButtons` / `HandheldMachineKey` / `HandheldButtonsEnabled` (#353), `IconPackages` (#390), and the assignment-prompt pair `AssignOfferNewDevice` / `AssignOfferEmptySlot`. `UserDevice` gains `QuickChargeEnabled` (#372). `PadSetting` gains `MotionGrip` (#392), taking the checksum's gyro group to 43. `MenuItemDefinition` gains `MacroName` (#390). `DeviceSlotConfigData` gains `AudioTritonLowPassHz` (#381, default 250).

> **v4.5.3 additions.** `AppSettingsData` gains the in-app update switches `CheckForUpdatesAutomatically` (default true), `InstallUpdatesAutomatically` and `IncludePreReleaseUpdates` (#457). `UpdateService` reads all three straight from `PadForge.xml` at startup, before the settings service loads. See [Updates Internals](updates-internals.md).

> **Peripheral outputs (#494).** The Razer Chroma (#373) and Logitech LIGHTSYNC (#382) lightbar mirrors and the Razer Sensa switch (#374) left the Dashboard, which Home replaced in 6.0.0. Their global legs on `AppSettingsData` and their nullable legs on `ProfileData` are read once at load by `PeripheralSwitchMigration` and never written again, since each `ShouldSerialize` method returns false. A switch that was on becomes an assignment of the vendor row that replaced it (see [Retired Vendor Switches](#retired-vendor-switches-494)). `UserDevice` gains `PeripheralOutputs`, the haptic and lighting outputs found for a mouse, keyboard or vendor row. `DeviceSlotConfigData` gains `PeripheralLightingEnabled`, the Control This Device’s Lighting switch (in the Lights & Sound section since 6.0.0), off by default. `InputDeviceType` gains `PeripheralLighting` (40) and `PeripheralHaptics` (41), the device types of the vendor rows.

> **6.0.0 additions.** `AppSettingsData.PollingRateMs` becomes `PollingRateHz`, a rate from 60 to 10000 Hz, and `ProfileData.PollingRateOverrideMs` becomes `PollingRateOverrideHz`. The old elements load once into `LegacyPollingIntervalMs` / `LegacyPollingIntervalOverrideMs` and turn into rates (see [Polling Interval to Rate](#polling-interval-to-rate-600)). `AppSettingsData` gains `OpenCards` (the cards opened further, `CardFoldState`), `HomeCards`, `AssignOfferHome` and the Extras switches' memories `HeadTrackingLastSources` / `OverlaysLastShown` / `ScreenOverlaysLastOn` / `CrosshairsLastOn` (#574), `Crosshairs` and `Magnifier` (#585, on `ProfileData` too), and `FlydigiScreenBindings` (#586), and loses `FirstRunTourCompleted`. `PadSetting` gains the twelve wheel centering fields `Centering*` (#588) and the gyro activation pair `GyroActivation` / `GyroRecenterOnEngage`, all in the checksum and the clone list, taking the checksum's force feedback group to 46, its gyro group to 48 and `CopyablePropertyNames` to 225. The Workshop gyro stamps `WorkshopGyroActivation`, `WorkshopGyroRatchetDescriptors` and `WorkshopGyroRecenterOnEngage` become carriers that fold onto those two fields at assignment and at load (`SettingsFileData.FoldCarriedGyroStamps`, see [Carried Gyro Stamps](#carried-gyro-stamps-600)). `ShiftActivator` gains `Flyout` and `MappingSet` gains `BaseFlyout` (#581). `UserDevice` gains `FlydigiApexModel` (#586), `HomeOfferPending` (#574) and `WheelCalibration`, and the runtime `Centering` (#588). `ActionData` gains `CrosshairNumber`, and `MacroActionType` runs through `MagnifierWhileHeld` (70, #585). `SettingsService.MarkViewStateDirty()` saves interface state quietly, and `MirrorOnly()` keeps a page's reload from marking the file changed.

> **6.1.0 additions.** `AppSettingsData` gains the Touch Controller (#599: `EnableTouchController`, `TouchControllerPadId` and `TouchController`, see [TouchControllerData](#touchcontrollerdata-610)), and `ProfileData` gains its own `EnableTouchController` and `TouchControllerPadId`. #600 adds Automation (`EnableAutomation` and `AutomationLevel`, which replace `EnableExternalControl`, now read once as `LegacyEnableExternalControl`), `AllowedPrograms`, `WebAccess`, `AnswerDevices`, the plugins (`EnablePlugins`, `Plugins`, the Test Controller and Replay pairs), the problem recorder's four settings, the root element `ControllerDatabase`, `UserDevice.MouseDpi`, and the mouse-steering fields on `MappingSource` (`ParamTravel*`, `ParamMouse*`, `ParamAxisRelative`). The polling rate gains the pick fields `PollingRatePick*` and `PollingRateChosen`. `UserDevice` gains `HiddenFromList` (#611). The device and controllers overlays, the Unmapped Device Overlay, the overlay Duration and the Output join `AppSettingsData` and `ProfileData` (#600, #623). `TouchpadGestureSettings` gains the click-haptics pair `EnableClickHaptics` / `ClickHapticsIntensity` (#622), taking the `TPS:` checksum block to 59 fields an entry. A Radial Ring, a Touch Grid and a Hotbar save Opens With (#603). `ActionData` gains `ProblemRecordingMode` and the `TouchControllerPadStep` / `TouchControllerPadName` pair, and `MacroActionType` runs through `TouchControllerWhileHeld` (75). The plain DualShock 3 pressure fill adds `DualShock3PressureFilled` on the root and on each profile and `DualShock3PressureOwed` on `UserSetting` and `ProfileEntry`.

> **7.0.0 additions.** `AppSettingsData` gains Remote Play: `EnableRemotePlay`, `RemotePlayNewController`, `RemotePlayMute`, `RemotePlayMutedOutputs`, `RemotePlayPausedUntil`, the kept devices (`RemotePlayDevices`, see [RemotePlayDeviceData](#remoteplaydevicedata)), the PCs watched in a window (`RemotePlayPcs`, see [WatchData](#watchdata)), and `DefaultProfileWebControllerPort`. A device's config per slot gains `GameColorHoldSeconds` (#629), `<RumbleAudio>` gains `MinimumOutputPercent` and `ResponseCurvePercent` (#631), and a menu's `<Item>` and `ActionData` gain `OpenMenuId` (#630). `MacroActionType` runs through `OpenMenu` (76).

---

This page is a developer reference for PadForge's settings persistence.

```mermaid
flowchart TD
    subgraph "Save Flow"
        S1[User Action<br/>slider drag · mapping change · toggle · card opened] --> S2[SettingsService.MarkDirty<br/>or MarkViewStateDirty]
        S2 --> S3[250ms DispatcherTimer<br/>starts once, never restarts]
        S3 --> S3b[Tier 1 every tick<br/>UpdatePadSettingsFromViewModels + PushUiExtraSourcesIntoSlotMappingSets<br/>engine-visible, no disk]
        S3b --> S3c{2 s quiet<br/>since last MarkDirty?}
        S3c -- no --> S3
        S3c -- yes --> S4[Tier 2: Save<br/>UpdatePadSettingsFromViewModels]
        S4 --> S5[Flush Mappings + UpdateChecksum<br/>Raw · MIDI · KBM · VR dicts to arrays · MD5]
        S5 --> S6[UpdateActiveProfileSnapshot<br/>deep clone to active profile if named]
        S6 --> S7[Collect Data under SyncRoot<br/>Devices · Settings · PadSettings deduplicated]
        S7 --> S8[Build DTOs<br/>AppSettings · Macros · Profiles]
        S8 --> S9[XmlSafeText.Serialize<br/>temp file swapped in for PadForge.xml]
        S9 --> S10[IsDirty = false<br/>raise AutoSaved event]
    end

    subgraph "Load Flow"
        L1[LoadFromFile] --> L2[XmlSerializer.Deserialize<br/>stream to SettingsFileData]
        L2 --> L2b[MigrateLegacySchema · FoldCarriedGyroStamps<br/>old spellings · interval to rate · gyro stamps onto devices]
        L2b --> L3[Populate UserDevices<br/>lock · clear · add from XML]
        L3 --> L4[Populate UserSettings<br/>match PadSetting by checksum · CloneDeep]
        L4 --> L5[Purge Orphans<br/>remove parked rows with no PadSetting]
        L5 --> L6[LoadAppSettings<br/>SlotCreated before OutputType]
        L6 --> L7[LoadPadSettings<br/>deadzones · curves · ranges · mappings]
        L7 --> L8[LoadProfiles<br/>Default profile · restore active profile topology]
        L8 --> L9[LoadMacros<br/>reconstruct from serialized data]
        L9 --> L10[PeripheralSwitchMigration #494<br/>retired vendor switches become row assignments]
    end

    style S1 fill:#e1f5fe
    style S2 fill:#e1f5fe
    style S3 fill:#fff3e0
    style S9 fill:#e8f5e9
    style S10 fill:#e8f5e9
    style L1 fill:#f3e5f5
    style L2 fill:#f3e5f5
    style L4 fill:#fff3e0
    style L8 fill:#e8f5e9
```

**Source files:**
- `PadForge.App/Services/SettingsService.cs`. XML load/save, serialization DTOs
- `PadForge.App/Services/PeripheralSwitchMigration.cs`. (#494) The one-time migration of the retired vendor switches into vendor-row assignments
- `PadForge.App/Common/SettingsManager.cs`. Thread-safe collections, slot management
- `PadForge.Engine/Data/PadSetting.cs`. Mapping configuration model
- `PadForge.Engine/Data/UserDevice.cs`. Physical device record
- `PadForge.Engine/Data/UserSetting.cs`. Device-to-slot linkage
- `PadForge.Engine/Data/MappingSet.cs` + `MappingRow.cs` / `MappingSource.cs` / `ShiftActivator.cs`. (v3.2) Per-VC multi-source mapping + shift-layer schema
- `PadForge.Engine/Data/DeviceTuning.cs`. (v3.2) Per-device tuning placeholder for the future migration off `PadSetting`
- `PadForge.Engine/Data/GyroActivation.cs`. (6.0.0) The text form of `PadSetting.GyroActivation`
- `PadForge.Engine/Data/LayerFlyout.cs`. (6.0.0, #581) The values of `ShiftActivator.Flyout` and `MappingSet.BaseFlyout`
- `PadForge.Engine/Menus/MenuDefinitionEntry.cs`. The menus a slot's `MappingSet` stores
- `PadForge.App/Services/WorkshopTuningApplier.cs`. A Workshop import's slot stamps moved onto an assigned device, and the load-time fold of carried gyro stamps
- `PadForge.App/Services/CrosshairData.cs`. (6.0.0, #585) `CrosshairData` and `MagnifierData`
- `PadForge.App/Common/CardFoldState.cs`. (6.0.0, #574) The open cards, saved as `AppSettings.OpenCards`
- `PadForge.App/Common/Input/PollingRates.cs`. (6.0.0) The polling rate's resolution, the old interval's conversion, and the profile dialog's choices
- `PadForge.App/Services/TouchControllerData.cs`. (6.1.0, #599) `TouchControllerData` and the pad records saved inside it
- `PadForge.App/Common/TouchController/TouchControllerPadRules.cs`. (6.1.0, #599) The limits a pad is brought inside on a save and on a load

---

## Table of Contents

- [PadForge.xml File Format](#padforgexml-file-format)
- [UserDevice](#userdevice)
- [UserSetting](#usersetting)
- [PadSetting](#padsetting)
- [MappingSet (v3.2)](#mappingset-v32)
- [AppSettingsData](#appsettingsdata)
- [MacroData and ActionData](#macrodata-and-actiondata)
- [ProfileData](#profiledata)
- [GlobalMacroData](#globalmacrodata)
- [SettingsManager](#settingsmanager)
- [Serialization Pipeline](#serialization-pipeline)
- [Cross-Layout Mapping Translation](#cross-layout-mapping-translation)
- [Backward Compatibility](#backward-compatibility)

---

## PadForge.xml File Format

XML document with `SettingsFileData` as the root element (serialized as `<PadForgeSettings>`). Lives next to the executable.

### File Discovery

`SettingsService.FindSettingsFile()` first takes the path in the `PADFORGE_SETTINGS_FILE` environment variable when it is set (`BenchSettingsFileVariable`, a bench switch). PadForge then reads and saves that file in place of the one beside the exe, so a copy can be run while `PadForge.xml` stays as it was. The window's language at startup still comes from the file beside the exe. Otherwise the search order is:

1. `PadForge.xml`. Preferred
2. `Settings.xml`. Legacy fallback
3. If neither exists, the `PadForge.xml` path in the application directory, which the first save creates

### SettingsFileData (Root DTO)

```csharp
[XmlRoot("PadForgeSettings")]
public class SettingsFileData
{
    [XmlArray("Devices")][XmlArrayItem("Device")]
    public UserDevice[] Devices { get; set; }

    [XmlArray("UserSettings")][XmlArrayItem("Setting")]
    public UserSetting[] Settings { get; set; }

    [XmlArray("PadSettings")][XmlArrayItem("PadSetting")]
    public PadSetting[] PadSettings { get; set; }

    // v3.2: per-slot mapping tables (multi-source rows + shift layers)
    [XmlArray("SlotMappingSets")][XmlArrayItem("MappingSet")]
    public MappingSet[] SlotMappingSets { get; set; }

    // v3.2: per-device tuning placeholder (deadzones, curves, FFB,
    // audio-rumble), migrating off PadSetting in follow-up commits
    [XmlArray("DeviceTunings")][XmlArrayItem("DeviceTuning")]
    public DeviceTuning[] DeviceTunings { get; set; }

    [XmlElement("AppSettings")]
    public AppSettingsData AppSettings { get; set; }

    [XmlArray("Macros")][XmlArrayItem("Macro")]
    public MacroData[] Macros { get; set; }

    [XmlArray("Profiles")][XmlArrayItem("Profile")]
    public ProfileData[] Profiles { get; set; }

    // #600: the controller database rows fetched since this release. Null,
    // and so left out of the file, until Update Now stores a download.
    [XmlElement("ControllerDatabase")]
    public ControllerDatabaseData ControllerDatabase { get; set; }

    // Written true by every save. A file from before HIDMaestro 2.4.1 has
    // none, and its first load fills the empty pressure rows of its plain
    // DualShock 3 (SIXAXIS) slots (DualShock3PressureFill).
    [XmlElement] public bool DualShock3PressureFilled { get; set; } = true;

    // Run by LoadFromFile right after the deserialize, in this order.
    public void MigrateLegacySchema();     // old spellings, the pre-6 polling interval
    public void FoldCarriedGyroStamps();   // 6.0.0: Workshop gyro stamps onto assigned devices
}
```

### Complete XML Structure

```xml
<PadForgeSettings>
  <!-- Physical input devices (persisted across sessions) -->
  <Devices>
    <Device>
      <InstanceGuid>00000000-0000-0000-0000-000000000000</InstanceGuid>
      <InstanceName>Xbox Controller</InstanceName>
      <ProductGuid>...</ProductGuid>
      <ProductName>Xbox One Controller</ProductName>
      <VendorId>1118</VendorId>
      <ProdId>654</ProdId>
      <DevicePath>\\?\hid#vid_045e&amp;pid_028e...</DevicePath>
      <SerialNumber></SerialNumber>
      <CapAxeCount>6</CapAxeCount>
      <CapButtonCount>11</CapButtonCount>
      <RawButtonCount>11</RawButtonCount>
      <CapPovCount>1</CapPovCount>
      <CapType>21</CapType>
      <HasGyro>false</HasGyro>
      <HasAccel>false</HasAccel>
      <DateCreated>2026-01-15T10:30:00</DateCreated>
      <DateUpdated>2026-01-15T10:30:00</DateUpdated>
      <IsEnabled>true</IsEnabled>
      <DisplayName></DisplayName>
      <HidHideEnabled>false</HidHideEnabled>
      <ConsumeInputEnabled>false</ConsumeInputEnabled>
      <ForceRawJoystickMode>false</ForceRawJoystickMode>
      <HidHideInstanceIds />
    </Device>
  </Devices>

  <!-- Device-to-slot assignments (links device to a virtual controller slot) -->
  <UserSettings>
    <Setting>
      <InstanceGuid>00000000-0000-0000-0000-000000000000</InstanceGuid>
      <InstanceName>Xbox Controller</InstanceName>
      <ProductGuid>...</ProductGuid>
      <ProductName>Xbox One Controller</ProductName>
      <MapTo>0</MapTo>
      <PadSettingChecksum>A1B2C3D4</PadSettingChecksum>
      <IsEnabled>true</IsEnabled>
      <DateCreated>2026-01-15T10:30:00</DateCreated>
      <DateUpdated>2026-01-15T10:30:00</DateUpdated>
    </Setting>
  </UserSettings>

  <!-- Mapping configurations (deduplicated by checksum) -->
  <PadSettings>
    <PadSetting>
      <PadSettingChecksum>A1B2C3D4</PadSettingChecksum>
      <!-- Button mappings -->
      <ButtonA>Button 0</ButtonA>
      <ButtonB>Button 1</ButtonB>
      <ButtonX>Button 2</ButtonX>
      <ButtonY>Button 3</ButtonY>
      <LeftShoulder>Button 4</LeftShoulder>
      <RightShoulder>Button 5</RightShoulder>
      <ButtonBack>Button 6</ButtonBack>
      <ButtonStart>Button 7</ButtonStart>
      <ButtonGuide>Button 10</ButtonGuide>
      <LeftThumbButton>Button 8</LeftThumbButton>
      <RightThumbButton>Button 9</RightThumbButton>
      <!-- D-Pad -->
      <DPad></DPad>
      <DPadUp>POV 0 Up</DPadUp>
      <DPadDown>POV 0 Down</DPadDown>
      <DPadLeft>POV 0 Left</DPadLeft>
      <DPadRight>POV 0 Right</DPadRight>
      <!-- Triggers -->
      <LeftTrigger>Axis 2</LeftTrigger>
      <RightTrigger>Axis 5</RightTrigger>
      <LeftTriggerDeadZone>0</LeftTriggerDeadZone>
      <RightTriggerDeadZone>0</RightTriggerDeadZone>
      <LeftTriggerAntiDeadZone>0</LeftTriggerAntiDeadZone>
      <RightTriggerAntiDeadZone>0</RightTriggerAntiDeadZone>
      <LeftTriggerMaxRange>100</LeftTriggerMaxRange>
      <RightTriggerMaxRange>100</RightTriggerMaxRange>
      <!-- Thumbstick axes -->
      <LeftThumbAxisX>Axis 0</LeftThumbAxisX>
      <LeftThumbAxisY>Axis 1</LeftThumbAxisY>
      <RightThumbAxisX>Axis 3</RightThumbAxisX>
      <RightThumbAxisY>Axis 4</RightThumbAxisY>
      <LeftThumbAxisXNeg></LeftThumbAxisXNeg>
      <LeftThumbAxisYNeg></LeftThumbAxisYNeg>
      <RightThumbAxisXNeg></RightThumbAxisXNeg>
      <RightThumbAxisYNeg></RightThumbAxisYNeg>
      <!-- Deadzones -->
      <LeftThumbDeadZoneX>0</LeftThumbDeadZoneX>
      <LeftThumbDeadZoneY>0</LeftThumbDeadZoneY>
      <RightThumbDeadZoneX>0</RightThumbDeadZoneX>
      <RightThumbDeadZoneY>0</RightThumbDeadZoneY>
      <LeftThumbDeadZoneShape>2</LeftThumbDeadZoneShape>
      <RightThumbDeadZoneShape>2</RightThumbDeadZoneShape>
      <LeftThumbAntiDeadZone>0</LeftThumbAntiDeadZone>
      <RightThumbAntiDeadZone>0</RightThumbAntiDeadZone>
      <LeftThumbAntiDeadZoneX>0</LeftThumbAntiDeadZoneX>
      <LeftThumbAntiDeadZoneY>0</LeftThumbAntiDeadZoneY>
      <RightThumbAntiDeadZoneX>0</RightThumbAntiDeadZoneX>
      <RightThumbAntiDeadZoneY>0</RightThumbAntiDeadZoneY>
      <LeftThumbLinear>0</LeftThumbLinear>
      <RightThumbLinear>0</RightThumbLinear>
      <!-- Sensitivity curves -->
      <LeftThumbSensitivityCurveX>0</LeftThumbSensitivityCurveX>
      <LeftThumbSensitivityCurveY>0</LeftThumbSensitivityCurveY>
      <RightThumbSensitivityCurveX>0</RightThumbSensitivityCurveX>
      <RightThumbSensitivityCurveY>0</RightThumbSensitivityCurveY>
      <LeftTriggerSensitivityCurve>0</LeftTriggerSensitivityCurve>
      <RightTriggerSensitivityCurve>0</RightTriggerSensitivityCurve>
      <!-- Max range -->
      <LeftThumbMaxRangeX>100</LeftThumbMaxRangeX>
      <LeftThumbMaxRangeY>100</LeftThumbMaxRangeY>
      <RightThumbMaxRangeX>100</RightThumbMaxRangeX>
      <RightThumbMaxRangeY>100</RightThumbMaxRangeY>
      <!-- Independent per-direction max range (null = symmetric) -->
      <LeftThumbMaxRangeXNeg>100</LeftThumbMaxRangeXNeg>
      <LeftThumbMaxRangeYNeg>100</LeftThumbMaxRangeYNeg>
      <RightThumbMaxRangeXNeg>100</RightThumbMaxRangeXNeg>
      <RightThumbMaxRangeYNeg>100</RightThumbMaxRangeYNeg>
      <!-- Center offset calibration -->
      <LeftThumbCenterOffsetX>0</LeftThumbCenterOffsetX>
      <LeftThumbCenterOffsetY>0</LeftThumbCenterOffsetY>
      <RightThumbCenterOffsetX>0</RightThumbCenterOffsetX>
      <RightThumbCenterOffsetY>0</RightThumbCenterOffsetY>
      <!-- Force feedback -->
      <ForceType>1</ForceType>
      <ForceOverall>100</ForceOverall>
      <ForceSwapMotor>0</ForceSwapMotor>
      <LeftMotorStrength>100</LeftMotorStrength>
      <RightMotorStrength>100</RightMotorStrength>
      <!-- Audio bass rumble -->
      <AudioRumbleEnabled>0</AudioRumbleEnabled>
      <AudioRumbleSensitivity>4</AudioRumbleSensitivity>
      <AudioRumbleCutoffHz>80</AudioRumbleCutoffHz>
      <AudioRumbleLeftMotor>100</AudioRumbleLeftMotor>
      <AudioRumbleRightMotor>100</AudioRumbleRightMotor>
      <!-- Axis inversion -->
      <LeftThumbAxisXInvert>0</LeftThumbAxisXInvert>
      <LeftThumbAxisYInvert>0</LeftThumbAxisYInvert>
      <RightThumbAxisXInvert>0</RightThumbAxisXInvert>
      <RightThumbAxisYInvert>0</RightThumbAxisYInvert>
      <!-- Other -->
      <AxisToButtonThreshold>50</AxisToButtonThreshold>
      <!-- Dictionary-based mappings (only present when non-empty) -->
      <ExtendedMappings>
        <Map Key="RawAxis0" Value="Axis 0" />
        <Map Key="RawBtn0" Value="Button 0" />
      </ExtendedMappings>
      <MidiMappings>
        <Map Key="MidiCC0" Value="Axis 0" />
        <Map Key="MidiNote0" Value="Button 0" />
      </MidiMappings>
      <KbmMappings>
        <Map Key="KbmKey41" Value="Button 0" />
        <Map Key="KbmMouseX" Value="Axis 0" />
      </KbmMappings>
      <VrMappings>
        <Map Key="VrLTrigger" Value="Axis 2" />
        <Map Key="VrLA" Value="Button 0" />
      </VrMappings>
      <MappingDeadZones>
        <Map Key="ButtonA" Value="30" />
        <Map Key="DPadUp" Value="75" />
      </MappingDeadZones>
    </PadSetting>
  </PadSettings>

  <!-- Application-level settings (single element) -->
  <AppSettings>
    <AutoStartEngine>true</AutoStartEngine>
    <MinimizeToTray>false</MinimizeToTray>
    <StartMinimized>false</StartMinimized>
    <StartAtLogin>false</StartAtLogin>
    <EnablePollingOnFocusLoss>true</EnablePollingOnFocusLoss>
    <PollingRateHz>1000</PollingRateHz>
    <ThemeIndex>0</ThemeIndex>
    <Language></Language>
    <EnableAutoProfileSwitching>false</EnableAutoProfileSwitching>
    <EnableRemotePlay>true</EnableRemotePlay>
    <RemotePlayNewController>true</RemotePlayNewController>
    <RemotePlayMute>false</RemotePlayMute>
    <RemotePlayDevices>
      <Device Id="q7Yd0w3KfL2x" Name="Phone" KeyHash="9f2c41d0a7..." Permission="Always" Input="false" Added="2026-10-02T18:20:05Z" LastWatched="2026-10-09T19:41:30Z">
        <View Quality="Balanced" Sound="true" Display="" Pointer="1" Fit="Whole" Touch="Screen" Pad="standard" PadOpacity="0.6" PlayOnOpen="true" />
      </Device>
    </RemotePlayDevices>
    <RemotePlayPcs>
      <Pc Peer="4b81f0c2e6..." Volume="80" Left="240" Top="120" Width="1600" Height="940" Maximized="false">
        <View Quality="Best" Sound="true" Display="" Pointer="1" Fit="Whole" Touch="Screen" Pad="standard" PadOpacity="0.6" PlayOnOpen="true" />
      </Pc>
    </RemotePlayPcs>
    <ActiveProfileId />
    <SlotControllerTypes>
      <Type>0</Type>    <!-- VirtualControllerType enum: 0=Xbox (XmlEnum="Microsoft" on disk), 1=PlayStation (XmlEnum="Sony"), 2=Extended, 3=Midi, 4=KeyboardMouse, 5=Nintendo, 6=Vr -->
      <Type>1</Type>
    </SlotControllerTypes>
    <SlotCreated>
      <Created>true</Created>
      <Created>true</Created>
      <Created>false</Created>
      <!-- ... up to 16 entries -->
    </SlotCreated>
    <SlotEnabled>
      <Enabled>true</Enabled>
      <Enabled>true</Enabled>
      <Enabled>true</Enabled>
    </SlotEnabled>
    <EnableDsuMotionServer>false</EnableDsuMotionServer>
    <DsuMotionServerPort>26760</DsuMotionServerPort>
    <EnableGameModServer>false</EnableGameModServer>
    <GameModServerPort>6969</GameModServerPort>
    <GameModDsxStandIn>false</GameModDsxStandIn>
    <EnableGameTelemetry>false</EnableGameTelemetry>
    <GameTelemetryPort>20777</GameTelemetryPort>
    <GameTelemetryFormat>Auto</GameTelemetryFormat>
    <GameTelemetryCustomFormat />
    <GameTelemetryForwardPort>0</GameTelemetryForwardPort>
    <GameTelemetryFullSpeed>300</GameTelemetryFullSpeed>
    <GameTelemetryFormats>
      <Format Name="Rig" Kind="Binary" Length="16" Key="" BigEndian="false" UseGearValues="false" GearReverse="-1" GearNeutral="0">
        <Field Target="Rpm" Name="" Offset="4" Type="F32" Key="" Scale="1" Min="0" Max="1" />
        <Field Target="Variable" Name="Boost" Offset="8" Axis="0" Type="F32" Key="" Scale="1" Min="0" Max="2" />
      </Format>
    </GameTelemetryFormats>
    <EnableWebController>false</EnableWebController>
    <WebControllerPort>8080</WebControllerPort>
    <EnableWebControllerPlainHttp>false</EnableWebControllerPlainHttp>
    <WebControllerPlainHttpPort>8081</WebControllerPlainHttpPort>
    <WebControllerPlainHttpLocalOnly>false</WebControllerPlainHttpLocalOnly>
    <WebControllerAccessCodeProtected>AQAAANCMnd8BFdERjHoAwE...</WebControllerAccessCodeProtected>
    <Use2DControllerView>false</Use2DControllerView>
    <EnableTouchController>true</EnableTouchController>
    <TouchControllerPadId>3f9a1c07b2e4</TouchControllerPadId>
    <TouchController>
      <Opacity>0.7</Opacity>
      <FadeIdleSeconds>0</FadeIdleSeconds>
      <FadeWhileOtherPlays>false</FadeWhileOtherPlays>
      <Size>1</Size>
      <Labels>AsWritten</Labels>
      <NewSticks>Floating</NewSticks>
      <NewDpadWays>8</NewDpadWays>
      <SlideBetweenButtons>true</SlideBetweenButtons>
      <PressSound>false</PressSound>
      <PressRumble>false</PressRumble>
      <Display />
      <HideFromRecordings>false</HideFromRecordings>
      <Pads>
        <Pad Id="3f9a1c07b2e4" Name="Arcade" Aspect="1.7778">
          <Control Kind="stick" X="0.05" Y="0.55" W="0.2" H="0.35" Code="0" StickMode="floating" />
          <Control Kind="button" X="0.8" Y="0.6" W="0.08" H="0.14" Code="0" Label="A" Shape="round" />
        </Pad>
      </Pads>
    </TouchController>
    <EnableInputHiding>true</EnableInputHiding>
    <HidHideWhitelistPaths>
      <Path>C:\Games\emulator.exe</Path>
    </HidHideWhitelistPaths>
    <ExtendedConfigs>
      <Config SlotIndex="2" ThumbstickCount="2" TriggerCount="2" PovCount="1"
              ButtonCount="11" Customize="true" ForceFeedbackEnabled="true" />
    </ExtendedConfigs>
    <MidiConfigs>
      <Config SlotIndex="3" Channel="1" CcCount="6" StartCc="1" NoteCount="11" StartNote="60" Velocity="127" />
    </MidiConfigs>
    <!-- Snapshot of default profile state when a named profile is active (null when default is active) -->
    <DefaultProfileSnapshot>
      <!-- Same structure as a Profile element -->
    </DefaultProfileSnapshot>
  </AppSettings>

  <!-- Macros (per-slot, PadIndex attribute identifies the slot) -->
  <Macros>
    <Macro PadIndex="0">
      <Name>Turbo A</Name>
      <IsEnabled>true</IsEnabled>
      <TriggerButtons>4096</TriggerButtons>
      <TriggerSource>OutputController</TriggerSource>
      <TriggerMode>WhileHeld</TriggerMode>
      <ConsumeTriggerButtons>true</ConsumeTriggerButtons>
      <RepeatMode>UntilRelease</RepeatMode>
      <RepeatCount>1</RepeatCount>
      <RepeatDelayMs>50</RepeatDelayMs>
      <TriggerAxisThreshold>50</TriggerAxisThreshold>
      <Actions>
        <Action>
          <Type>ButtonPress</Type>
          <ButtonFlags>4096</ButtonFlags>
          <DurationMs>50</DurationMs>
        </Action>
      </Actions>
    </Macro>
  </Macros>

  <!-- Per-application profiles (self-contained snapshots) -->
  <Profiles>
    <Profile Id="abc123def456">
      <Name>Game Profile</Name>
      <ExecutableNames>C:\Games\game.exe|D:\Other\game2.exe</ExecutableNames>
      <Entries>
        <Entry>
          <InstanceGuid>00000000-0000-0000-0000-000000000000</InstanceGuid>
          <ProductGuid>...</ProductGuid>
          <MapTo>0</MapTo>
          <PadSettingChecksum>A1B2C3D4</PadSettingChecksum>
        </Entry>
      </Entries>
      <ProfilePadSettings>
        <PadSetting>
          <!-- Full PadSetting structure as above -->
        </PadSetting>
      </ProfilePadSettings>
      <ProfileMacros>
        <Macro PadIndex="0"><!-- ... --></Macro>
      </ProfileMacros>
      <ProfileSlotCreated>
        <Created>true</Created>
        <Created>false</Created>
      </ProfileSlotCreated>
      <ProfileSlotEnabled>
        <Enabled>true</Enabled>
        <Enabled>true</Enabled>
      </ProfileSlotEnabled>
      <ProfileSlotControllerTypes>
        <Type>0</Type>
        <Type>1</Type>
      </ProfileSlotControllerTypes>
      <ProfileExtendedConfigs>
        <ExtendedConfig SlotIndex="2"><!-- ... --></ExtendedConfig>
      </ProfileExtendedConfigs>
      <ProfileMidiConfigs>
        <MidiConfig SlotIndex="3" Channel="1" CcCount="6" StartCc="1" NoteCount="11" StartNote="60" Velocity="127" />
      </ProfileMidiConfigs>
      <EnableDsuMotionServer>false</EnableDsuMotionServer>
      <DsuMotionServerPort>26760</DsuMotionServerPort>
      <EnableGameModServer>false</EnableGameModServer>
      <GameModServerPort>6969</GameModServerPort>
      <GameModDsxStandIn>false</GameModDsxStandIn>
      <EnableGameTelemetry>false</EnableGameTelemetry>
      <GameTelemetryPort>20777</GameTelemetryPort>
      <GameTelemetryFormat>Auto</GameTelemetryFormat>
      <GameTelemetryCustomFormat />
      <GameTelemetryForwardPort>0</GameTelemetryForwardPort>
      <GameTelemetryFullSpeed>300</GameTelemetryFullSpeed>
      <EnableWebController>false</EnableWebController>
      <WebControllerPort>8080</WebControllerPort>
    </Profile>
  </Profiles>
</PadForgeSettings>
```

### Key Design Decisions

1. **PadSettings deduplicated by checksum.** Multiple UserSettings may reference the same `PadSettingChecksum`. Only one copy is serialized. Keeps the file small when devices share identical mappings.

2. **All PadSetting mapping/numeric properties are string-typed.** Matches the original x360ce XML format. Empty strings represent "unmapped."

3. **Profiles are self-contained snapshots.** Each `ProfileData` stores its own `PadSettings[]`, `Entries[]`, slot topology, Extended/MIDI configs, and server settings independently. Switching profiles replaces runtime state wholesale.

4. **Default profile snapshot preservation.** When a named profile is active, `AppSettings.DefaultProfileSnapshot` stores the default profile's state for lossless restoration on restart. Root-level `SlotCreated`/`SlotEnabled`/`SlotControllerTypes` always represent the default profile. The active named profile's topology overwrites them at load time.

---

## UserDevice

**File:** `PadForge.Engine/Data/UserDevice.cs`
**Namespace:** `PadForge.Engine.Data`
**Implements:** `INotifyPropertyChanged`

Represents a physical input device. Contains serializable (XML-persisted) properties and runtime-only fields for the input pipeline.

### Serializable Identity Properties

| Property | Type | XML Element | Description |
|---|---|---|---|
| `InstanceGuid` | `Guid` | `<InstanceGuid>` | Deterministic GUID from device path. Unique per USB port + device. |
| `InstanceName` | `string` | `<InstanceName>` | Instance name (e.g., "Xbox Controller"). May differ from ProductName. |
| `ProductGuid` | `Guid` | `<ProductGuid>` | Product GUID (PIDVID format). Fallback when instance GUIDs change (e.g., different USB port). |
| `ProductName` | `string` | `<ProductName>` | Product name. |
| `VendorId` | `ushort` | `<VendorId>` | USB Vendor ID (e.g., 1118 = Microsoft). |
| `ProdId` | `ushort` | `<ProdId>` | USB Product ID. |
| `DevicePath` | `string` | `<DevicePath>` | File system device path. Used for `InstanceGuid` generation. |
| `SerialNumber` | `string` | `<SerialNumber>` | Serial number (e.g., Bluetooth MAC). Empty if unavailable. |
| `SdlGuid` | `string` | `<SdlGuid>` | SDL joystick GUID (32 hex chars). Used by `gamecontrollerdb` matching. |

### Serializable Capability Properties

| Property | Type | XML Element | Description |
|---|---|---|---|
| `CapAxeCount` | `int` | `<CapAxeCount>` | Axis count. |
| `CapButtonCount` | `int` | `<CapButtonCount>` | Button count (gamepad-mapped count for gamepads, always 11). |
| `RawButtonCount` | `int` | `<RawButtonCount>` | Raw joystick button count before gamepad remapping. For gamepads may exceed `CapButtonCount` when the HID descriptor reports more buttons than SDL's 22 standardized slots. Extras surface as raw passthrough indices ≥22 for macro triggers. Equals `CapButtonCount` on non-gamepads. |
| `RawAxisCount` | `int` | `<RawAxisCount>` | Raw joystick axis count, the axis twin of `RawButtonCount`. |
| `CapButtonIndices` | `int[]` | `<CapButtonIndices>` | (v4.3.2, discussion #344) Sparse SDL button positions the device populates, captured while online so the offline listing numbers buttons the same way the live one does. Null/empty on older configs and on devices never seen online. Callers fall back to a dense range. |
| `CapAxisIndices` | `int[]` | `<CapAxisIndices>` | (v4.3.2) Axis twin of `CapButtonIndices`: the populated axis positions (a Move Navigation fills three of the first six and seven of the ten extras). Null/empty = dense fallback. |
| `HasExtraGenericAxes` | `bool` | `<HasExtraGenericAxes>` | (#193) Device carries raw axes past the standard six that should surface as generic "Axis N" sources. Not derivable from the counts: it excludes devices whose extras are already sensor sources. |
| `CapPovCount` | `int` | `<CapPovCount>` | POV hat count. |
| `CapType` | `int` | `<CapType>` | `InputDeviceType` static-class constant (18=Mouse, 19=Keyboard, 20=Joystick, 21=Gamepad, 22=Driving, 23=Flight, 24=FirstPerson, 25=Supplemental, 26=Touchpad, 27=Midi, 28=Nfc, 29=ConsumerControl, 30=HeadsetMotion, 31=Microphone, 32=HandheldButtons, 33=SystemMotion, 34=HeadTracker, 35=Tablet, 36=VrController, 37=LogitechGKeys, 38=AnalogKeyboard, 39=WebMenus, 40=PeripheralLighting, 41=PeripheralHaptics, 42=KeyboardScreenKeys, 43=NovintFalcon, 44=GameTelemetry, 45=TwitchChat, 46=Program). 18–25 match DirectInput. 26–46 are PadForge extensions. 46 (6.1.0, #600) is a device a program adds over the Automation pipe: a script, an assistant or a plugin declares its controls by name and drives them. 40 and 41 are the vendor rows (#494): Razer Chroma, Logitech LIGHTSYNC and SteelSeries GG light, Razer Sensa rumbles. |
| `HasGyro` | `bool` | `<HasGyro>` | Has gyroscope (DualSense, Switch Pro, DS4, Switch 2 Pro, Steam Controller, Steam Deck). |
| `HasAccel` | `bool` | `<HasAccel>` | Has accelerometer. |
| `HasAccelAux` | `bool` | `<HasAccelAux>` | (#199) Has an auxiliary (left-side) accelerometer: the Nunchuk's own sensor, or the left half of a combined Joy-Con pair. Mirrors `ISdlInputDevice.HasAccelAux`. |
| `HasGyroAux` | `bool` | `<HasGyroAux>` | (#252) Has an auxiliary (left-side) gyroscope: the left half of a combined Joy-Con pair. Never a Nunchuk, which has no gyro. Mirrors `ISdlInputDevice.HasGyroAux`. |
| `HasTouchpad` | `bool` | `<HasTouchpad>` | Has SDL-visible touchpad (DS4, DualSense, Steam Controller, Steam Deck). |
| `CapTouchpadCount` | `int` | `<CapTouchpadCount>` | Number of touchpad surfaces (Steam Controller 2026 / Steam Deck = 2, DualSense / DS4 = 1). Persisted so the picker offers every pad's descriptors offline. `0` on configs predating this field. Callers fall back to `HasTouchpad`. |
| `CapTouchpadFingerCounts` | `int[]` | `<CapTouchpadFingerCounts>` | Per-touchpad simultaneous-contact count, index-aligned with the touchpad index. Persisted so the picker offers only the fingers each pad supports offline. Null/empty on older configs. Callers fall back to two fingers. |
| `CapTouchpadPressure` / `CapTouchpadClick` | `bool?` | `<CapTouchpadPressure>` / `<CapTouchpadClick>` | Whether the device's touchpads report pressure and click, from the wrapper. Written only when known. Null = inferred: `SupportsTouchpadPressure` / `SupportsTouchpadClick` read it as supported except on a tablet or an offline touchpad-class record. |
| `HasRumbleTriggers` | `bool` | `<HasRumbleTriggers>` | Has impulse-trigger motors (Xbox One / Elite / Series). Driven by `SDL_PROP_JOYSTICK_CAP_TRIGGER_RUMBLE_BOOLEAN`. |
| `CapSenseChannelMask` | `int` | `<CapSenseChannelMask>` | The pad's capacitive sensors as a bitmask over the `SDL_GAMEPAD_CAPSENSE_*` indices (bit 0 left stick top, 1 right stick top, 2 left grip, 3 right grip). Persisted so the picker and the automap list a sensor only when the pad has it, online or not. Written only when nonzero. |
| `FlydigiApexModel` | `int` | `<FlydigiApexModel>` | (6.0.0, #586) The Flydigi Apex model the pad answered with when PadForge asked it: `1` Apex 4, `2` Apex 5, `3` Apex 6 Pro (`PadForge.Engine.Flydigi.FlydigiApexModel`, which only grows at its end). `0` for every other device and for a pad not asked yet. Persisted so the pad's trigger and lighting controls stay up while it sleeps, as `HasRumbleTriggers` keeps an Xbox pad's. Written only when nonzero. |
| `PeripheralOutputs` | `int` | `<PeripheralOutputs>` | (#494) The outputs the peripheral link pass found for a mouse, keyboard, unit row or vendor row: bit 0 haptics, bit 1 lighting, bit 2 a device that offers the first Lighting Hold above colors alone, bit 3 one that offers the second (`UserDevice.cs` line 519). Persisted so the device's Rumble & Haptics and Lights & Sound controls, and the Lighting Hold choice, stay up while the device sleeps or is unplugged, as a gamepad's do. A Logitech row keeps the bits it had until the HID++ worker's first scan, and while a device slot in its container has yet to answer. Any device row keeps them until every direct backend has scanned once, while one of its units is listed asleep, and for 5 s after its last unit left. `0` on configs predating it and on every other row. |
| `DeviceObjects` | `DeviceObjectItem[]` | `<DeviceObjects>` | Axis/button/hat metadata. Populated in Step 1 and persisted so mapping dropdowns remain populated when devices are offline. |

### Serializable Metadata

| Property | Type | XML Element | Description |
|---|---|---|---|
| `DateCreated` | `DateTime` | `<DateCreated>` | Record creation time (set in constructor). |
| `DateUpdated` | `DateTime` | `<DateUpdated>` | Last update time (set by `LoadInstance()`/`LoadCapabilities()`). |
| `IsEnabled` | `bool` | `<IsEnabled>` | Enabled for mapping (default: true). |
| `DisplayName` | `string` | `<DisplayName>` | User-assigned name. Overrides `InstanceName` in UI when set. |
| `HidHideEnabled` | `bool` | `<HidHideEnabled>` | Hide from games via HidHide driver (default: false). |
| `ConsumeInputEnabled` | `bool` | `<ConsumeInputEnabled>` | Suppress mapped inputs via low-level hooks (default: false). Keyboards/mice only. |
| `IdleDisconnectSeconds` | `int` | `<IdleDisconnectSeconds>` | (v3.6, #162) Bluetooth idle-disconnect timeout in seconds. When the device is Bluetooth-connected and its input stays idle this long, the host radio drops the link so the controller sleeps. `0` disables (default). Over USB there is no radio link to drop. Unlike DS4Windows there is no charging gate: an idle pad on a charger still disconnects, because dropping Bluetooth does not interrupt charging. |
| `QuickChargeEnabled` | `bool` | `<QuickChargeEnabled>` | (v4.4, #372) Drop the Bluetooth link when the pad reports charging, so it charges without powering the radio. Default false. Fires on the false-to-true charging edge only. A Sony pad carries the same MAC on both transports, so a cable rebinds this one record to the USB wrapper rather than creating a twin: a Bluetooth-pathed record drops through the idle timeout's lane, a wired-rebound record drops the radio by its own MAC serial. |
| `GunCalibration` | `string` | `<GunCalibration>` | A GunCon 2's aim range (hifihedgehog/SDL#33), `"minX,maxX,minY,maxY"` in beam counts, from the Devices page's calibration screen. Empty means X 175..720 and Y 20..240. A Wii Remote's light-gun window (#485) in the same form, in pointer counts (aim times 512 across and 384 down). Empty means the remote's default aim range. |
| `FalconCalibration` | `string` | `<FalconCalibration>` | (#521) A Novint Falcon's reach as `"x,y,z"` in millimeters, set by Calibrate Reach on the Falcon's Devices panel. Empty means 60 mm on each axis. Kept per device, which the Falcon's serial number identifies. |
| `WheelCalibration` | `string` | `<WheelCalibration>` | (6.0.0, #588) What the Release Test measured on a force feedback wheel, in the form `Steering.WheelCalibration.Format` writes. Empty means the wheel has not been measured. Kept per device because it belongs to the wheel. |
| `TouchpadOnlyInPadForge` | `bool` | `<TouchpadOnlyInPadForge>` | Use Only in PadForge on a precision touchpad's row: while the engine runs, HidHide hides the touchpad's collection from every other program, Windows included, and PadForge opens it itself (`TouchpadCapture`). Kept apart from `HidHideEnabled`, which a touchpad's rows ignore. |
| `TouchpadKeepPending` | `bool` | `<TouchpadKeepPending>` | True from the moment Use Only in PadForge is set until the user keeps it at the Keep prompt. Written at once, so a touchpad still pending when PadForge starts is one nobody kept, and it goes back to Windows. `[DefaultValue(false)]`. |
| `HomeOfferPending` | `bool` | `<HomeOfferPending>` | (6.0.0, #574) Home still owes this device its offer. Set when PadForge meets a device for the first time, and cleared for good by Use It, by Not Now, or by any assignment to a virtual controller. A file from before 6.0.0 holds no such element, so a device known for years is never offered. `[DefaultValue(false)]`, so the element is written only while set. |
| `HiddenFromList` | `bool` | `<HiddenFromList>` | (6.1.0, #611) The Devices page keeps the device in its Hidden fold rather than in its group, and the Unmapped Device Overlay leaves it out. The device works as before for its controllers, macros, scripts and recordings. Written only while set. The 5.x `IsHidden` flag was removed, and a file that still carries it opens with the device in its group. |
| `MouseDpi` | `int` | `<MouseDpi>` | (6.1.0, #600) A mouse's DPI as the user sets it on its device panel: the counts it reports for each inch it moves. With it set, the Mouse Travel X and Mouse Travel Y sources also show their travel in centimeters. `0`, the default, is not set, and `[DefaultValue(0)]` leaves it out of the file. |

### Input Hiding

| XML Element | Type | Default | Description |
|-------------|------|---------|-------------|
| `HidHideEnabled` | `bool` | `false` | Hide device from games via HidHide |
| `ConsumeInputEnabled` | `bool` | `false` | Suppress mapped keyboard/mouse inputs via hooks |
| `ForceRawJoystickMode` | `bool` | `false` | Bypass SDL3 gamepad remapping |
| `HidHideInstanceIds` | `List<string>` | empty | Cached HID instance IDs for offline blacklisting. `[XmlArray]` + `[XmlArrayItem("Id")]`. |

### Runtime-Only Properties (`[XmlIgnore]`)

| Property | Type | Description |
|---|---|---|
| `Device` | `ISdlInputDevice` | Opened SDL device wrapper. Live handle for reads and rumble. Set in Step 1, cleared on disconnect. |
| `IsOnline` | `bool` | Physically connected and opened. |
| `InputState` | `CustomInputState` | Current state snapshot. Written by background thread (Step 2), read by UI. Atomic reference assignment. |
| `OldInputState` | `CustomInputState` | Previous state for change detection. |
| `LastActiveTick` | `long` | (#162) `Environment.TickCount64` of the last non-idle input, for the idle-disconnect countdown. Polling thread only. `0` = not yet tracked this connection. |
| `IdleTrackedConnection` | `object` | (#162) The wrapper instance the idle countdown last stamped against. A mismatch marks a fresh connection and restarts the countdown. Polling thread only. |
| `LastIdleCheckTick` | `long` | (#162) Last tick the idle countdown was checked, so the check runs about once a second instead of at poll rate. Polling thread only. |
| `QuickChargePrevCharging` | `bool` | (#372) The last charging read, so the drop fires on the edge only. Not reset on a fresh connection: a user who re-links Bluetooth while the cable stays in is left alone until an unplug re-arms it. Seeded from live state on the first observation, never compared against the default. |
| `LastQuickChargeCheckTick` | `long` | (#372) Same ~1 Hz discipline as the idle countdown. Zero means the check has not observed this record yet: that observation seeds `QuickChargePrevCharging` and is never an edge. |
| `ActuatorCount` | `int` | FFB actuator axis count. Computed from `DeviceObjects` in `LoadFromDevice`. |
| `ForceFeedbackState` | `ForceFeedbackState` | FFB/haptic state tracker. Created for devices with rumble or haptic. |
| `Centering` | `WheelCenteringRuntime` | (6.0.0, #588) A wheel's centering as it runs: the composer, a Release Test while one runs, and the last frame. Made the first time it is asked for, by the force feedback pass on the polling thread or by the Centering card on the UI thread (`LazyInitializer.EnsureInitialized`). |
| `OutputSync` | `object` | (#416) Serializes the two writers of the device's output that run on different threads: a remote peer's relayed frame being applied, and the feedback pass stopping a device with no local slots. |
| `InstanceGuidString` | `string` | Cached `InstanceGuid.ToString()`, so the poll loop does not allocate it per tick. Invalidated when `InstanceGuid` is assigned. |

### Convenience Properties (`[XmlIgnore]`)

| Property | Type | Description |
|---|---|---|
| `IsMouse` | `bool` | `CapType == InputDeviceType.Mouse` |
| `IsKeyboard` | `bool` | `CapType == InputDeviceType.Keyboard` |
| `IsTouchpad` | `bool` | `CapType == InputDeviceType.Touchpad` |
| `IsConsumerControl` | `bool` | `CapType == InputDeviceType.ConsumerControl` (#168) |
| `HasIrCamera` | `bool` | `VendorId == 0x057E` and `ProductName` is "Nintendo Wii Remote", "Nintendo Wii Remote with Nunchuk" or "Nintendo Wii Remote with Classic Controller" (`WiiRemoteIdentity`). Gates the IR Pointer sources and the IR Pointer card (#146). |
| `HasRingCon` | `bool` | `HasJoyConIr`: a Ring-Con rides a right Joy-Con, standalone or the right half of a gen-1 pair. Gates the "Ring-Con Squeeze" and "Ring-Con Pull" sources (hifihedgehog/SDL#33 Part 13). |
| `IsGunCon2` | `bool` | `VendorId == 0x0B9A && ProdId == 0x016A`, a Namco GunCon 2 (hifihedgehog/SDL#33 Part 9), whose aim feeds the IR pointer sources under the gun's own names. |
| `IsBalanceBoard` | `bool` | `VendorId == 0x057E` and `ProductName` contains "Balance Board". Gates the Balance sources (#146). |
| `HasJoyConIr` | `bool` | `VendorId == 0x057E` and either `ProductName` is exactly "Nintendo Switch Joy-Con (R)" or `ProdId == 0x2008` (the combined gen-1 pair, whose right half's camera posts on the pair, #275). Gates the IR Brightness source (#151). |
| `HasJoyCon2Mouse` | `bool` | `VendorId == 0x057E` and `ProductName` is a Switch 2 Joy-Con (L)/(R). Gates the Mouse Motion sources (#154). |
| `HasSpinDial` | `bool` | `ProductName` is "Logitech WingMan Warrior", the serial driver's name. Gates "Mouse Motion X" (hifihedgehog/SDL#33). |
| `HasNfcReader` | `bool` | `VendorId == 0x057E` and `ProdId` is 0x2007 (Joy-Con R), 0x2008 (combined pair) or 0x2009 (Pro Controller). Gates the NFC tag sources (#241/#248). |
| `HasVoicePhrases` | `bool` | `VendorId == 0x054C` and `ProdId` is 0x0CE6 or 0x0DF2 (DualSense / Edge, embedded microphone). Gates the voice phrase sources on the pad (#317). |
| `IsTablet` | `bool` | `CapType == InputDeviceType.Tablet` |
| `HasForceFeedback` | `bool` | `ActuatorCount > 0 \|\| Device.HasRumble \|\| Device.HasHaptic` |
| `HasPeripheralHaptics` / `HasPeripheralLighting` | `bool` | (#494) Bit 0 / bit 1 of `PeripheralOutputs`. |
| `HasPeripheralLightingLevel1` / `HasPeripheralLightingLevel2` | `bool` | (#494) Bit 2 / bit 3 of `PeripheralOutputs`: the Lighting Holds the device offers above colors alone. |
| `ResolvedName` | `string` | `DisplayName` > `InstanceName` > `ProductName` > "(Unknown Device)" |
| `StatusText` | `string` | "Disabled", "Online", or "Offline" |

### Loading Methods

```csharp
public void LoadFromSdlDevice(SdlDeviceWrapper wrapper)
public void LoadFromKeyboardDevice(SdlKeyboardWrapper wrapper)
public void LoadFromConsumerDevice(ConsumerControlWrapper wrapper)   // #168
public void LoadFromMouseDevice(SdlMouseWrapper wrapper)
public void LoadFromWebDevice(WebControllerDevice wrapper)
public void LoadFromExternalDevice(ISdlInputDevice wrapper)          // MIDI input + other non-SDL sources
public void LoadFromOverlayDevice(TouchpadOverlayDevice wrapper)
```

Entry points for each device family. All call into the shared `LoadFromDevice(ISdlInputDevice)` helper. The web-controller and touchpad-overlay entry points cover the v3.2 in-browser pad and on-screen touchpad surfaces. `LoadFromConsumerDevice` covers HID Consumer Control collections (#168, media remotes / headset strips). `LoadFromExternalDevice` covers any `ISdlInputDevice` the App layer registers directly, such as a MIDI input endpoint.

```csharp
private void LoadFromDevice(ISdlInputDevice wrapper)
```

Shared logic:
1. `LoadInstance()`. Identity (InstanceGuid, Name, ProductGuid)
2. Compute the gated button count (sparse `SupportedButtonIndices`, falling back to `NumButtons`) and clone the positions into `CapButtonIndices`
3. Compute the effective axis count (#193: extra generic axes past the standard six), then prefer the sparse `SupportedAxisIndices` length when the wrapper produced one, cloning the positions into `CapAxisIndices`
4. `LoadCapabilities()`. Axes, buttons, hats, type
5. `RawButtonCount = Math.Max(wrapper.RawButtonCount, wrapper.NumButtons)`, `RawAxisCount` the same way, and `HasExtraGenericAxes`
6. Sensor / touchpad caps: `HasGyro`, `HasAccel`, `HasAccelAux`, `HasGyroAux`, `HasTouchpad`, `CapTouchpadCount`, `CapTouchpadFingerCounts`, `CapTouchpadPressure`, `CapTouchpadClick`, `HasRumbleTriggers`
7. `VendorId`, `ProdId`, `DevicePath`, `SerialNumber`, `SdlGuid`
8. `DeviceObjects = wrapper.GetDeviceObjects()`
9. Compute `ActuatorCount` via `CustomInputState.GetAxisMask()`, keeping only the actuator count and discarding the axis/slider masks it also returns
10. Create `ForceFeedbackState` if rumble/haptic supported
11. Store wrapper as `Device`, disposing any prior wrapper first

```csharp
public void ClearRuntimeState()
```

Called on disconnect. Nulls runtime fields, sets `IsOnline = false`, raises `NotifyStateChanged()`.

---

## UserSetting

**File:** `PadForge.Engine/Data/UserSetting.cs`
**Namespace:** `PadForge.Engine.Data`
**Implements:** `INotifyPropertyChanged`

Links a physical device (`InstanceGuid`) to a virtual controller slot (`MapTo`) and a mapping configuration (`PadSettingChecksum`). One UserSetting per device-to-slot assignment.

### Serializable Properties

| Property | Type | XML Element | Default | Description |
|---|---|---|---|---|
| `InstanceGuid` | `Guid` | `<InstanceGuid>` | `Guid.Empty` | Must match `UserDevice.InstanceGuid`. |
| `InstanceName` | `string` | `<InstanceName>` | `""` | Name at creation time. Shown when device is offline. |
| `ProductGuid` | `Guid` | `<ProductGuid>` | `Guid.Empty` | Fallback matching when instance GUIDs change (e.g., different USB port). |
| `ProductName` | `string` | `<ProductName>` | `""` | Product name. |
| `MapTo` | `int` | `<MapTo>` | `-1` | Slot index (0–15). -1 = unmapped. Fires `PropertyChanged`. |
| `PadSettingChecksum` | `string` | `<PadSettingChecksum>` | `""` | Links to a PadSetting record. Multiple UserSettings can share one checksum. |
| `IsEnabled` | `bool` | `<IsEnabled>` | `true` | Active mapping. Disabled mappings are skipped. |
| `BlissBoxOwed` | `BlissBoxOwedMapping` | `<BlissBoxOwed>` | `None` | (#469) What a Bliss-Box port still owes this slot: a default built while the port had nothing to place its controls through, an assignment's or a live profile change's fill, or the button pressure rows of a change to the DualShock 3 (SIXAXIS): Full. The port completes it once it can be placed (`DeviceService.AutoMapIdentifiedPort`). A Wii Remote assigned with nothing plugged in owes the rows of its first extension the same way. Clear All, a paste, Copy From and Force Raw Joystick Mode drop it. `None` writes nothing. |
| `BlissBoxKeptTargets` | `string[]` | `<BlissBoxKeptTargets><Target>` | `null` | (#469) The slot's targets the user bound, recorded or cleared while `BlissBoxOwed` was pending, which its completion leaves as the user left them. |
| `BlissBoxMappedFor` | `string` | `<BlissBoxMappedFor>` | `null` | (7.1.0) The controller a Bliss-Box port's rows on this slot were last made for (`BlissBoxGamepadMap.Key`), such as `121 4 8`: its type code, its major firmware version and its first pressure axis. A change of preset with nothing in the port goes by it (`BlissBoxRuntime.MapFor`). Null for any other device and for a port no controller was in yet, which writes nothing. `ProfileEntry` carries the same field. |
| `DualShock3PressureOwed` | `bool` | `<DualShock3PressureOwed>` | `false` | (6.1.0) True when the first load after HIDMaestro 2.4.1 could not fill this plain DualShock 3 (SIXAXIS) slot's pressure rows from the pad's saved record: a record with no SDL GUID, or no record of the pad on this PC. The rows are filled once the pad connects, or at a change to a DualShock 3 preset with the pad there. `[DefaultValue(false)]`, so false writes nothing. `ProfileEntry` carries the same flag. |
| `DateCreated` | `DateTime` | `<DateCreated>` | `DateTime.Now` | Creation time. |
| `DateUpdated` | `DateTime` | `<DateUpdated>` | `DateTime.Now` | Last modified time. |

### Runtime-Only Properties (`[XmlIgnore]`)

| Property | Type | Description |
|---|---|---|
| `OutputState` | `Gamepad` | Mapped output from Step 3. Written by background thread, read by Step 4 and UI. |
| `RawMappedState` | `Gamepad` | Axis-selected and Y-negated but before deadzone/anti-deadzone/linear/max range. Used by UI preview to avoid double-processing. |
| `RawHidOutputState` | `RawHidState` | Raw HID output for the raw surface. Populated only for Extended and Nintendo slots whose `SlotRawHidSurface[slot]` flag is set. Published as a fresh instance only when the content changed, so an idle slot allocates nothing. |
| `MidiRawOutputState` | `MidiRawState` | Raw MIDI output. Populated only for MIDI slots. |
| `RawHidScratch` / `MidiRawScratch` | `RawHidState` / `MidiRawState` (fields) | Poll-thread-owned scratch the mapper rebuilds every tick. Never published: readers take the two `*OutputState` properties above, whose instances stay immutable after publish. |
| `KbmRawOutputState` | `KbmRawState` | Raw KB+M output. Populated only for KeyboardMouse slots. |
| `VrRawOutputState` | `VrRawState` | (#49) Raw VR output. Populated only for Vr slots. All-value struct, so assignment publishes atomically enough for the Step 4 reader. |
| `TouchpadOutputState` | `TouchpadState` | Touchpad output state for this device. Written by the background thread (Step 3), read by Step 4. |
| `MotionRowsOutputState` | `MotionRowValues` | (#475) The Motion Pitch, Yaw and Roll rows' values for this device, computed in Step 3 and stamped with the pass that computed them. Step 4 combines only the current pass's values, so a device that drops mid-turn stops turning the slot. |
| `PressureOutputState` | `ButtonPressureState` | (discussion #476) This device's button pressure rows, computed in Step 3 on a slot whose preset carries pressure. Holds its last value while the device is briefly unavailable and goes to rest when the device leaves. |
| `_cachedPadSetting` | `PadSetting` (internal) | Cached PadSetting. Set during load, accessed via `GetPadSetting()`/`SetPadSetting()`. |

### Multi-Slot Assignment Design

Multiple UserSettings can share the same `InstanceGuid` with different `MapTo` values, letting one physical device feed multiple virtual controllers. Each assignment has an independent PadSetting (cloned during load to prevent shared-mutation bugs).

Example: DualSense assigned to slot 0 and slot 2 produces two entries:
- `{ InstanceGuid = "abc...", MapTo = 0, PadSettingChecksum = "X1Y2Z3A4" }`
- `{ InstanceGuid = "abc...", MapTo = 2, PadSettingChecksum = "B5C6D7E8" }`

---

## PadSetting

**File:** `PadForge.Engine/Data/PadSetting.cs`
**Namespace:** `PadForge.Engine.Data`
**Partial class**

Complete mapping configuration for a device-to-slot assignment. All mapping properties are **string-typed descriptors** consumed by InputManager Step 3.

### Checksum System

```csharp
[XmlElement]
public string PadSettingChecksum { get; set; } = string.Empty;
```

8-character uppercase hex string from an MD5 hash of all mapping/setting properties. Serves three purposes:
- **Linking:** UserSettings reference PadSettings by checksum (not index or GUID)
- **Deduplication:** On save, identical checksums serialize only once
- **Change detection:** Any property change produces a new checksum

#### ComputeChecksum(). What Is Included

`ComputeChecksum()` builds a pipe-delimited string from **all** behavior-affecting properties in fixed order:

1. **Button mappings** (17): ButtonA, ButtonB, ButtonX, ButtonY, LeftShoulder, RightShoulder, ButtonBack, ButtonStart, ButtonGuide, LeftThumbButton, RightThumbButton, then the appended extras in order: ButtonShare (Xbox Series Share), ButtonMute (DualSense mic mute), LeftPaddle, RightPaddle, LeftFunction, RightFunction (DualSense Edge rear paddles and front Fn buttons).
2. **D-Pad** (5): DPad, DPadUp, DPadDown, DPadLeft, DPadRight
3. **Triggers** (8): LeftTrigger, RightTrigger, LeftTriggerDeadZone, RightTriggerDeadZone, LeftTriggerAntiDeadZone, RightTriggerAntiDeadZone, LeftTriggerMaxRange, RightTriggerMaxRange
4. **Button pressure** (10, #476): PressureButtonA, PressureButtonB, PressureButtonX, PressureButtonY, PressureLeftShoulder, PressureRightShoulder, PressureDPadUp, PressureDPadDown, PressureDPadLeft, PressureDPadRight
5. **Thumbstick axes** (8): LeftThumbAxisX, LeftThumbAxisY, RightThumbAxisX, RightThumbAxisY, LeftThumbAxisXNeg, LeftThumbAxisYNeg, RightThumbAxisXNeg, RightThumbAxisYNeg
6. **Touchpad** (7): TouchpadX1, TouchpadY1, TouchpadX2, TouchpadY2, TouchpadContact1, TouchpadContact2, TouchpadClick
7. **Deadzones and curves** (36): LeftThumbDeadZoneX/Y, RightThumbDeadZoneX/Y, LeftThumbDeadZoneShape, RightThumbDeadZoneShape, LeftThumbAntiDeadZone, RightThumbAntiDeadZone, LeftThumbAntiDeadZoneX/Y, RightThumbAntiDeadZoneX/Y, LeftThumbLinear, RightThumbLinear, LeftThumbSensitivity, RightThumbSensitivity (the per-stick output multipliers, without which two PadSettings differing only in stick sensitivity hash identically), all 6 sensitivity curves, all 8 max range properties, all 4 center offset properties, LeftThumbBoundaryMap, RightThumbBoundaryMap (the stick boundary-calibration pair, #174)
8. **Force feedback** (46): ForceType, ForceOverall, RotationRange, RotationRangeEnabled (#512), AutoCenterStrength, WheelRpmLeds (wheel, #81), the nine Falcon fields (#521: Feel, Spring, KickButton, Kick, Shake, BraceButton, PreloadButton, Gravity, ForceCap), the twelve wheel centering fields (6.0.0, #588: CenteringMode, CenteringVehicle, CenteringSpeedSource, CenteringFixedSpeed, CenteringWeight, CenteringOnCenter, CenteringAssist, CenteringDamping, CenteringFriction, CenteringGrip, CenteringWheelTorque, CenteringWheelRange), the five SteeringAngleRumble fields (continuous steering rumble: Enabled, Axis, Strength, Deadzone, and Motor from #510), the 10 SteeringLock fields (#94: RumbleEnabled, TriggerVibEnabled, LightbarEnabled, ATResistanceEnabled, PulseMs, LightbarColor, LightbarColorSource, LightbarPaletteCsv, LightbarHoldMs, LightbarFadeMs), ForceSwapMotor, TriggerRumbleFold (#271), LeftMotorStrength, RightMotorStrength
9. **Impulse triggers** (5, v3.2): ImpulseOverallGain, ImpulseLeftStrength, ImpulseRightStrength, ImpulseSwapTriggers, AtVibrationToImpulseEnabled (#271)
10. **Constant trigger force** (3, v3.2): ConstantTriggerForceEnabled, ConstantTriggerForceLeft, ConstantTriggerForceRight
11. **Audio bass trigger rumble** (5, v3.2): AudioRumbleTriggersEnabled, AudioRumbleTriggersSensitivity, AudioRumbleTriggersCutoffHz, AudioRumbleLeftTrigger, AudioRumbleRightTrigger
12. **Audio bass rumble** (5): AudioRumbleEnabled, AudioRumbleSensitivity, AudioRumbleCutoffHz, AudioRumbleLeftMotor, AudioRumbleRightMotor
13. **Constant force** (3): ConstantForceEnabled, ConstantForceX, ConstantForceY
14. **Gyro tuning, IR pointer, and 3D appearance** (48, v3.2 and later): GyroSensitivityH/V, GyroDeadZoneDegPerSec, GyroSmoothingAlpha, GyroAcceleration, GyroOutputCurve, GyroSensitivityUnits, GyroEasyAimStickThreshold, GyroEngageStickSide (v3.6, #120), GyroEngageStickDirection (v3.6, #120), IrSensorBarPos (v3.6, #146/#151), IrSensorBarComp (v3.6, #146/#151), IrSmoothing (v3.6, #146/#151), PointerMode (v4, #203), PointerFpsSpeed (v4, #203), Model3DAppearances (the legacy 3D preview colorway map, kept for old settings files and clipboard copies now that the appearance belongs to the slot through `SlotModel3DAppearances`), GyroBiasPitch/Yaw/Roll, GyroAuxBiasPitch, GyroCompassYaw, GyroSimulation and GyroSimulationSmoothingMs (#474), GyroCalibratedDevice (#474), MagBiasX/Y/Z, MagFieldNorm, GyroAuxBiasYaw, GyroAuxBiasRoll, GyroCalibratedAtUtc, GyroSpace, MotionGrip (v4.4, #392), GyroPlayerSpaceYawRelaxFactor, GyroWorldSpaceSideReductionThreshold, GyroTighteningThresholdDegPerSec, GyroSmoothingThresholdDegPerSec, GyroSmoothingWindowMs, GyroRealWorldCalibration, GyroAimEngageButton, GyroAimEngageDeviceGuid, GyroAimEngageMode, GyroActivation and GyroRecenterOnEngage (6.0.0), GyroInvertPitch, GyroInvertYaw, GyroInvertRoll (#321 split the combined toggle. The XML element name for yaw is unchanged, and an empty GyroInvertRoll is a sentinel meaning "saved before the split", resolved through `GyroInvertRollEffective` to the yaw value), GyroApplyTuningToPassthrough. The eight fields from GyroEngageStickSide through Model3DAppearances append between GyroEasyAimStickThreshold and GyroBiasPitch in checksum order. The aux-bias and magnetometer fields interleave as written above, not in name order.
15. **Trigger rumble routing** (12, v4, #102): LeftTriggerRouteSource, RightTriggerRouteSource, LeftTriggerRouteMode, RightTriggerRouteMode, LeftTriggerRouteScale, RightTriggerRouteScale, LeftTriggerRouteActivator, RightTriggerRouteActivator, LeftTriggerRouteActivatorDeviceGuid, RightTriggerRouteActivatorDeviceGuid, LeftTriggerRouteActivatorMode, RightTriggerRouteActivatorMode. Emitted inside the gyro region, between GyroRecenterOnEngage and GyroInvertPitch.
16. **Axis inversion** (4): LeftThumbAxisXInvert, LeftThumbAxisYInvert, RightThumbAxisXInvert, RightThumbAxisYInvert
17. **Threshold** (1): AxisToButtonThreshold
18. **Motion passthrough markers** (2): MotionGyro, MotionAccel
19. **Extended custom mappings**. Dictionary entries sorted by key (`StringComparer.Ordinal`), formatted as `key=value|`
20. **MIDI custom mappings**. Same sorted key=value format
21. **KBM custom mappings**. Same sorted key=value format
22. **VR custom mappings** (v4.2, #49). Same sorted key=value format, from the `VrMappings` dictionary. A lane missing here would let two devices whose settings differ only in that lane collapse into one stored object on the dedup-by-checksum save.
23. **Mapping deadzones**. Same sorted key=value format (from `MappingDeadZones` dictionary), prefixed with `MDZ:` in the checksum string
24. **Per-mapping bidirectional flags** (v4). Same sorted key=value format (from the `MappingBidirectional` dictionary), prefixed with `MBD:`. Without these, two devices identical except for a per-mapping Bidirectional flag collide on `SaveToFile`'s dedup and the dropped device inherits the survivor's flag.
25. **Touchpad per-(device, pad) settings** (v3.3, 60 fields per entry). Keyed by `DeviceGuid@TouchpadIndex`, prefixed with `TPS:`, sorted by (DeviceGuid, TouchpadIndex) so the checksum is content-defined not array-order-defined. Each entry serializes the master Enable / Mode / CooldownMs, the gesture toggles + thresholds (swipes / radial zones / touch spots (`EnableTouchSpots`) / taps / multi-tap gap / longpress / two-finger / pinch / rotate / three- to five-finger / shape templates / match threshold), the Stick / D-Pad output knobs (EnableJoystickOutput / max radius / inner deadzone / DPadMode / activation threshold), the Mouse output knobs (sensitivity X/Y / invert X/Y), the mouse-feel block (MouseMomentum / MouseMomentumDecay / MouseMomentumMaxSpeed / MouseMomentumMinLift / MouseMomentumFlingGain / MouseMomentumStacking / MouseJitterReduction / MouseAcceleration, and `AccelerationSchema` where it is not 0, so a file from before 7.0.0 keeps its checksums), the Pointer Response block (PointerResponse / TrackpadThresholdMmPerSec / TrackpadPadWidthMm, the libinput port), the swipe-haptics pair (EnableSwipeHaptics / SwipeHapticsIntensity, v4.1, discussion #219), the click-haptics pair (EnableClickHaptics / ClickHapticsIntensity, #622), and the absolute-pointer region (PointerRegionSizeX/Y, PointerRegionCenterX/Y, PointerRegionAuthored, RegionSchema, #9). Skipping this category lets two devices with identical mappings but different Touchpad card settings collide on `SaveToFile`'s dedup-by-checksum, silently dropping one device's per-pad toggles.
26. **Per-device mouse-gesture settings** (v4, #200). Keyed by `DeviceGuid`, prefixed with `MGS:`, sorted by DeviceGuid. Each entry serializes Enabled, GestureButtons, FlickThresholdCounts, CooldownMs, plus CustomEngageButton and CustomEngageDeviceGuid (v4.1, discussion #216). Without the custom pair, two devices differing only in the recorded Custom input collide and one gets dropped. Same dedup-collision guard as the touchpad block.

The string is UTF-8 encoded, hashed with `MD5.HashData()`, and the first 4 bytes returned as 8-char uppercase hex:

```csharp
byte[] hash = MD5.HashData(Encoding.UTF8.GetBytes(sb.ToString()));
return BitConverter.ToString(hash, 0, 4).Replace("-", "").ToUpperInvariant();
```

**Not included** in the checksum: `PadSettingChecksum` itself.

#### Deduplication During Save

During `SaveToFile()`, PadSettings are deduplicated by checksum via `HashSet<string>`:

```csharp
var seen = new HashSet<string>();
var uniquePadSettings = new List<PadSetting>();
foreach (var us in UserSettings.Items)
{
    var ps = us.GetPadSetting();
    if (ps != null && seen.Add(ps.PadSettingChecksum))
        uniquePadSettings.Add(ps);
}
data.PadSettings = uniquePadSettings.ToArray();
```

The XML stores N unique PadSettings where N <= UserSettings count. Multiple `<Setting>` elements can reference the same `<PadSettingChecksum>`.

### Descriptor Format

All mapping properties use string descriptors parsed by Step 3:

| Format | Example | Description |
|---|---|---|
| `"Button N"` | `"Button 0"` | Button at index N |
| `"Axis N"` | `"Axis 1"` | Full-range axis at index N |
| `"IAxis N"` | `"IAxis 1"` | Inverted axis |
| `"HAxis N"` | `"HAxis 2"` | Half-axis, 0–100% range |
| `"IHAxis N"` | `"IHAxis 2"` | Inverted half-axis |
| `"Slider N"` | `"Slider 0"` | Slider at index N |
| `"POV N Dir"` | `"POV 0 Up"` | POV hat at index N, direction: Up, Down, Left, Right, UpRight, UpLeft, DownRight, DownLeft |
| `""` | `""` | Unmapped (empty string) |

Prefixes:
- **I** (Invert): Flips axis direction. Applied by recorder auto-inversion.
- **H** (Half): Maps full-range axis to 0–100% (triggers and unidirectional mappings).

### Complete PadSetting Property Reference

#### Button Mapping Properties

All `[XmlElement]`, all `string`, all default to `""`:

| Property | Description |
|---|---|
| `ButtonA` | A / Cross button |
| `ButtonB` | B / Circle button |
| `ButtonX` | X / Square button |
| `ButtonY` | Y / Triangle button |
| `LeftShoulder` | LB / L1 |
| `RightShoulder` | RB / R1 |
| `ButtonBack` | Back / Share / Select |
| `ButtonStart` | Start / Options |
| `ButtonGuide` | Guide / PS button |
| `LeftThumbButton` | LS / L3 (left stick press) |
| `RightThumbButton` | RS / R3 (right stick press) |
| `ButtonShare` | Xbox Series Share button. Only surfaced on Xbox Series profiles. HM drops the bit on profiles whose descriptor does not declare button 13. |
| `ButtonMute` | DualSense mic mute. Only surfaced on DualSense / Edge profiles. The packers set wire bit 0x04 of the third buttons byte and HM carries it as Misc1. |
| `LeftPaddle` / `RightPaddle` | DualSense Edge rear paddles. Side-named to match HM's HMButton and SDL's paddle roles. Only surfaced on Edge profiles. |
| `LeftFunction` / `RightFunction` | DualSense Edge front Fn buttons (SDL's LEFT_PADDLE2 / RIGHT_PADDLE2). Only surfaced on Edge profiles. |

#### D-Pad Mapping Properties

| Property | Default | Description |
|---|---|---|
| `DPad` | `""` | Combined D-Pad. `"POV 0"` auto-extracts all four directions in Step 3. |
| `DPadUp` | `""` | D-Pad up override |
| `DPadDown` | `""` | D-Pad down override |
| `DPadLeft` | `""` | D-Pad left override |
| `DPadRight` | `""` | D-Pad right override |

Individual `DPadUp/Down/Left/Right` override the combined `DPad` property.

#### Trigger Mapping Properties

| Property | Default | Description |
|---|---|---|
| `LeftTrigger` | `""` | Left trigger source mapping |
| `RightTrigger` | `""` | Right trigger source mapping |
| `LeftTriggerDeadZone` | `"0"` | Deadzone (0–100%). Below threshold treated as zero. |
| `RightTriggerDeadZone` | `"0"` | Deadzone (0–100%). |
| `LeftTriggerAntiDeadZone` | `"0"` | Anti-deadzone (0–100%). Offsets output minimum past game's built-in deadzone. |
| `RightTriggerAntiDeadZone` | `"0"` | Anti-deadzone (0–100%). |
| `LeftTriggerMaxRange` | `"100"` | Max range (1–100%). Full press maps to this ceiling. |
| `RightTriggerMaxRange` | `"100"` | Max range (1–100%). |

#### Thumbstick Axis Mapping Properties

| Property | Default | Description |
|---|---|---|
| `LeftThumbAxisX` | `""` | Left stick X positive direction |
| `LeftThumbAxisY` | `""` | Left stick Y positive direction |
| `RightThumbAxisX` | `""` | Right stick X positive direction |
| `RightThumbAxisY` | `""` | Right stick Y positive direction |
| `LeftThumbAxisXNeg` | `""` | Left stick X negative direction (for button-to-axis mappings) |
| `LeftThumbAxisYNeg` | `""` | Left stick Y negative direction |
| `RightThumbAxisXNeg` | `""` | Right stick X negative direction |
| `RightThumbAxisYNeg` | `""` | Right stick Y negative direction |

"Neg" variants map separate physical inputs to opposite directions of one virtual axis (e.g., two buttons to left/right stick).

#### Deadzone / Response Curve Properties

| Property | Default | Description |
|---|---|---|
| `LeftThumbDeadZoneX` | `"0"` | Left stick DZ X (0–100%) |
| `LeftThumbDeadZoneY` | `"0"` | Left stick DZ Y (0–100%) |
| `RightThumbDeadZoneX` | `"0"` | Right stick DZ X (0–100%) |
| `RightThumbDeadZoneY` | `"0"` | Right stick DZ Y (0–100%) |
| `LeftThumbAntiDeadZone` | `"0"` | Legacy unified ADZ (migrated to per-axis on load) |
| `RightThumbAntiDeadZone` | `"0"` | Legacy unified ADZ |
| `LeftThumbAntiDeadZoneX` | `"0"` | Left stick ADZ X (0–100%) |
| `LeftThumbAntiDeadZoneY` | `"0"` | Left stick ADZ Y (0–100%) |
| `RightThumbAntiDeadZoneX` | `"0"` | Right stick ADZ X (0–100%) |
| `RightThumbAntiDeadZoneY` | `"0"` | Right stick ADZ Y (0–100%) |
| `LeftThumbLinear` | `"0"` | Left stick linearity (0–100). 0 = default curve, 100 = fully linear. |
| `RightThumbLinear` | `"0"` | Right stick linearity (0–100). |
| `LeftThumbSensitivity` | `"1"` | Per-stick output multiplier (1 = unchanged). Applied AFTER the deadzone / range / curve stage, so the Sticks & Triggers section scales what the mapping table already produced. The mapping grid carries no sensitivity for plain analog sources. |
| `RightThumbSensitivity` | `"1"` | Right stick output multiplier. |

#### Deadzone Shape

| Property | Default | Description |
|---|---|---|
| `LeftThumbDeadZoneShape` | `"2"` | Left stick DZ shape (see enum below). Default 2 = ScaledRadial. |
| `RightThumbDeadZoneShape` | `"2"` | Right stick DZ shape. |

**DeadZoneShape enum** (`PadForge.Engine/Data/DeadZoneShape.cs`):

| Value | Name | Description |
|---|---|---|
| 0 | `Axial` | Per-axis (square). Legacy. |
| 1 | `Radial` | Circular magnitude, no rescaling. |
| 2 | `ScaledRadial` | Circular magnitude with rescaling (industry standard). Default. |
| 3 | `SlopedAxial` | DZ grows on one axis as the other increases. |
| 4 | `SlopedScaledAxial` | Sloped thresholds with rescaling. |
| 5 | `Hybrid` | ScaledRadial then SlopedScaledAxial. |

#### Sensitivity Curve Properties

| Property | Default | Description |
|---|---|---|
| `LeftThumbSensitivityCurveX` | `"0"` | Left stick X curve. Format: `"0,0;0.5,0.2;1,1"` (semicolon-separated control points). `"0"` or `"0,0;1,1"` = linear. |
| `LeftThumbSensitivityCurveY` | `"0"` | Left stick Y curve. |
| `RightThumbSensitivityCurveX` | `"0"` | Right stick X curve. |
| `RightThumbSensitivityCurveY` | `"0"` | Right stick Y curve. |
| `LeftTriggerSensitivityCurve` | `"0"` | Left trigger curve. |
| `RightTriggerSensitivityCurve` | `"0"` | Right trigger curve. |

#### Stick Calibration

| Property | Default | Description |
|---|---|---|
| `LeftThumbCenterOffsetX` | `"0"` | Left stick X center offset (-100–100%). Added to the axis before the boundary reshape and the deadzone. |
| `LeftThumbCenterOffsetY` | `"0"` | Left stick Y center offset |
| `RightThumbCenterOffsetX` | `"0"` | Right stick X center offset. On Keyboard + Mouse, scrolling sideways. |
| `RightThumbCenterOffsetY` | `"0"` | Right stick Y center offset. On Keyboard + Mouse, scrolling up and down. |
| `LeftThumbMaxRangeX` | `"100"` | Left stick X max range (1–100%). Full deflection maps to this ceiling. |
| `LeftThumbMaxRangeY` | `"100"` | Left stick Y max range |
| `RightThumbMaxRangeX` | `"100"` | Right stick X max range |
| `RightThumbMaxRangeY` | `"100"` | Right stick Y max range |
| `LeftThumbMaxRangeXNeg` | (null) | Left stick X negative max range (1–100%). Null = symmetric. |
| `LeftThumbMaxRangeYNeg` | (null) | Left stick Y max range where the engine's axis is negative: the push down on Xbox, PlayStation and Keyboard + Mouse, the push up on Nintendo and Extended. Null = symmetric. |
| `RightThumbMaxRangeXNeg` | (null) | Right stick X negative max range. Null = symmetric. |
| `RightThumbMaxRangeYNeg` | (null) | Right stick Y in the same way. Null = symmetric. |

#### Stick Boundary Calibration (#174)

| Property | Default | Description |
|---|---|---|
| `LeftThumbBoundaryMap` | `""` | Left stick measured boundary map: space-separated per-angle radii scaled by 100. Empty = uncalibrated, no reshaping. |
| `RightThumbBoundaryMap` | `""` | Right stick measured boundary map. Empty = uncalibrated. |

#### Force Feedback Properties

| Property | Default | Description |
|---|---|---|
| `ForceType` | `"1"` | 0 = Off, 1 = SDL Rumble. |
| `ForceOverall` | `"100"` | Overall gain (0–100%). Multiplier for both motors. |
| `ForceSwapMotor` | `"0"` | Swap left/right motors. 0 = no, 1 = yes. |
| `TriggerRumbleFold` | `"0"` | (#271) Fold the game's trigger-motor channels into the body motors on devices without trigger motors, the Trigger Routing inverse. `"0"` = off, `"1"` = each trigger channel max-folds into its side's main motor at the scalar write. |
| `LeftMotorStrength` | `"100"` | Left (low-freq) motor (0–100%). |
| `RightMotorStrength` | `"100"` | Right (high-freq) motor (0–100%). |
| `AtVibrationToImpulseEnabled` | `"0"` | (#271) Selective adaptive-trigger translation: render a game's vibration-class DS5 trigger programs on this device's impulse-trigger motors. Resistance-class programs translate to nothing. |

#### Trigger Rumble Routing Properties (#102)

Routes constant-magnitude FFB (what a game writes through `XINPUT_VIBRATION`) into the trigger channel (Xbox impulse triggers and DualSense AT Vibration), gated per-trigger by an activator. Source `None` keeps impulse-only behavior. All `[XmlElement]`, all `string`.

| Property | Default | Description |
|---|---|---|
| `LeftTriggerRouteSource` | `"None"` | `None` / `MainLeft` / `MainRight` / `MaxOfBoth` / `SumOfBoth`. `None` routes nothing. |
| `RightTriggerRouteSource` | `"None"` | Right-trigger source. |
| `LeftTriggerRouteMode` | `"Duplicate"` | `Duplicate` (keep the main motor spinning) or `Redirect` (silence the main motor on the physical device). Ignored when source is `None`. |
| `RightTriggerRouteMode` | `"Duplicate"` | Right-trigger mode. |
| `LeftTriggerRouteScale` | `"100"` | Routed-amplitude scale, 0–200% of the source main-motor amplitude. |
| `RightTriggerRouteScale` | `"100"` | Right-trigger scale. |
| `LeftTriggerRouteActivator` | `""` | Activator descriptor (same cross-device picker as Gyro Aim Engage). Empty = always engaged. |
| `RightTriggerRouteActivator` | `""` | Right-trigger activator. |
| `LeftTriggerRouteActivatorDeviceGuid` | `""` | Device GUID the left activator reads from. |
| `RightTriggerRouteActivatorDeviceGuid` | `""` | Device GUID the right activator reads from. |
| `LeftTriggerRouteActivatorMode` | `"Hold"` | `Hold` / `Toggle` / `AlwaysOn`. `AlwaysOn` and an empty activator ignore the descriptor. |
| `RightTriggerRouteActivatorMode` | `"Hold"` | Right-trigger activator mode. |

#### Audio Rumble Properties

| Property | Default | Description |
|---|---|---|
| `AudioRumbleEnabled` | `"0"` | Audio bass rumble. 0 = off, 1 = on. |
| `AudioRumbleSensitivity` | `"4"` | Bass sensitivity (higher = more reactive). |
| `AudioRumbleCutoffHz` | `"80"` | Low-pass cutoff (Hz) for bass extraction. |
| `AudioRumbleLeftMotor` | `"100"` | Left motor for audio rumble (0–100%). |
| `AudioRumbleRightMotor` | `"100"` | Right motor for audio rumble (0–100%). |

#### Axis Inversion and Threshold

| Property | Default | Description |
|---|---|---|
| `LeftThumbAxisXInvert` | `"0"` | Invert left stick X. 0 or 1. |
| `LeftThumbAxisYInvert` | `"0"` | Invert left stick Y. |
| `RightThumbAxisXInvert` | `"0"` | Invert right stick X. |
| `RightThumbAxisYInvert` | `"0"` | Invert right stick Y. |
| `AxisToButtonThreshold` | `"50"` | Axis-to-button threshold (0–100%). Axis must exceed this to register as pressed. |

#### Gyro Engage and IR Pointer Properties (v3.6)

All `[XmlElement]`, all `string`, all in `ComputeChecksum()` and `CopyablePropertyNames`. The gyro-engage pair composes with `GyroEasyAimStickThreshold` (only consulted when that threshold > 0). The three IR properties moved from `UserDevice` to `PadSetting` in v3.6 so two virtual controllers sharing one Wii Remote keep independent pointer feel.

| Property | Default | Description |
|---|---|---|
| `GyroEngageStickSide` | `"Right"` | (#120) Which stick's deflection drives the Easy-Aim gate. `Right` (default, preserves existing profiles), `Left`, or `Either` (larger of the two deflections). |
| `GyroEngageStickDirection` | `"Full"` | (#120) Which component of the engage stick the gate compares against the threshold. `Full` (radial max(\|x\|,\|y\|), default), `X` / `Y` (full horizontal / vertical), or `XNeg` / `XPos` / `YNeg` / `YPos` (single direction: left / right / down / up). |
| `IrSensorBarPos` | `"0"` | (#146/#151) Wii IR pointer sensor-bar position relative to the screen. `0` = centered, `1` = above, `2` = below. |
| `IrSensorBarComp` | `"0"` | (#146/#151) Wii IR pointer sensor-bar vertical compensation magnitude, `0..0.5` of the pointer range. Applied above / below per `IrSensorBarPos`. |
| `IrSmoothing` | `"0"` | (#146/#151) Wii IR pointer smoothing, `0..1`. `0` = raw (no lag), higher = heavier low-pass on the camera. |
| `PointerMode` | `"Mouse"` | (v4, #203) Wii pointer mode: `Mouse` (absolute aim, default), `FpsMouse` (aim offset from center drives cursor velocity), `Mouse43` / `Mouse169` (cursor confined to an aspect region with border pin). Shapes the cursor drive only. The "IR Pointer X/Y" mapping sources read raw regardless. Per (device, slot). |
| `PointerFpsSpeed` | `"35"` | (v4, #203) FPS-Mouse speed knob, pixels per 10 ms at full deflection. |
| `MotionGrip` | `"Pointing"` | (v4.4, #392) How the controller is held: `Pointing` (the frame the driver delivers), `Sideways` (top edge left, face up), `WiiWheel` (top edge left, face toward the player), or `Upright` (top edge up). One rotation applied to the body gyro, the accelerometer, and gravity together, for mapping sources and for the motion the virtual controller reports. The D-pad follows the same frame. Per (device, slot). Sits between `GyroSpace` and `GyroPlayerSpaceYawRelaxFactor` in checksum order. |

#### Gyro Activation Properties (6.0.0)

Steam's gyro activation, ratchet and re-center on PadForge's own settings. The Motion & Touch section's Gyro card writes them through its Layer, Gyro On, Gyro On Buttons, Needs and Re-Center When Gyro Turns On rows. A Steam Workshop import's carried stamps fold into them at assignment and at load (see [Carried Gyro Stamps](#carried-gyro-stamps-600)). Both are `[XmlElement]`, `string`, in `ComputeChecksum()` and `CopyablePropertyNames`, between `GyroAimEngageMode` and `GyroInvertPitch`.

| Property | Default | Description |
|---|---|---|
| `GyroActivation` | `""` | The buttons that turn the gyro on, by layer, in the `GyroActivation` text form (`PadForge.Engine/Data/GyroActivation.cs`): `layer=Mode,Any\|All,button\|button` entries joined by `;`. `Mode` is `Hold` (on while held), `Release` (on while not held) or `Toggle` (flips on each press). `All` needs every button held, `Any` one of them. The engaged layer's entry applies, else Base's, else none, and the result is ANDed with the engage button. Buttons are device-free descriptors, held on any device of the slot. Empty = no buttons, and the gyro stays on. The first device on the slot with an entry sets it, as the engage button does. |
| `GyroRecenterOnEngage` | `"0"` | `"1"` re-centers the gyro each time it turns on, taking the controller's pose as the resting point (Steam's Use Relative). Any device on the slot with it on turns it on for the slot. |

#### Wheel Centering Properties (6.0.0, #588)

The Centering card in the Rumble & Haptics section, for a force feedback wheel. All `[XmlElement]`, all `string` holding invariant-culture integers except `CenteringVehicle`, all in `ComputeChecksum()` (after the Falcon fields) and `CopyablePropertyNames`. `PadViewModel.Centering.cs` clamps each value to the range given here. `WheelCentering` (`PadForge.Engine/Common/Steering/WheelCentering.cs`) reads them each poll.

| Property | Default | Description |
|---|---|---|
| `CenteringMode` | `"0"` | Mode. `0` Spring, the spring of `AutoCenterStrength`, listed as Off on a wheel with no spring effect. `1` Vehicle, a car's steering (`PadForge.Engine/Common/Steering`). |
| `CenteringVehicle` | `"sedan"` | The car Vehicle mode steers, by `SteeringVehicle.Id`: `sedan` (Sedan), `compact` (Compact), `van` (Van), `race` (Race Car) or `x1` (Stanford X1). |
| `CenteringSpeedSource` | `"0"` | Speed. `0` From the Game, the game's telemetry, with `CenteringFixedSpeed` while no game sends one. `1` Fixed, the fixed speed at all times. |
| `CenteringFixedSpeed` | 97 or 100 | Fixed Speed in km/h, 0 to 320. A new setting starts at 97 km/h (60 mph) where this PC reads speeds in miles and 100 km/h elsewhere (`SpeedUnits.DefaultFixedSpeedKmh`). |
| `CenteringWeight` | `"100"` | Steering Weight, 0 to 200 percent of the car's own: the tire moment gain. |
| `CenteringOnCenter` | `"100"` | On-Center Feel, 0 to 200 percent of the car's own: the jacking stiffness. |
| `CenteringAssist` | `"100"` | Power Assist, 0 to 200 percent of the car's own. |
| `CenteringDamping` | `"100"` | Damping, 0 to 200 percent of the damping that returns the wheel without overshoot. |
| `CenteringFriction` | `"30"` | Friction in hundredths of a newton meter, 0 to 150. The row shows only on a wheel that runs a friction effect. |
| `CenteringGrip` | `"0"` | Grip. `0` from the game's telemetry (dry while no game sends one), `1` Dry, `2` Wet, `3` Snow, `4` Ice. |
| `CenteringWheelTorque` | `"0"` | Wheel Torque, the most torque the wheel gives, in tenths of a newton meter, 0 to 500. `0` takes the figure listed for the model. |
| `CenteringWheelRange` | `"900"` | Wheel Range in degrees, 40 to 2520, for a wheel whose range PadForge does not set. Vehicle mode needs it to read the wheel's angle. |

### Dictionary-Based Mapping Systems

The raw surface, MIDI, KB+M, and VR use dictionary-based storage for arbitrary key counts. All four share `RawMappingEntry` as the serialization type and follow the same pattern: in-memory `Dictionary<string, string>` backed by a serializable `RawMappingEntry[]`. Dictionary is lazily populated on first access and flushed to the array before serialization.

#### Raw-Surface Custom Mappings

Extended (HIDMaestro custom-HID) and Nintendo slots with arbitrary axis/button/POV counts. The raw-surface grammar renamed from `Extended*` to `Raw*` in 4.1.0 (commit 4fed2c2e). Keys:
- `RawAxis0`, `RawAxis0Neg`. Axis mappings (positive and negative directions)
- `RawBtn0`, `RawBtn5`. Button mappings
- `RawPov0Up`, `RawPov0Down`, `RawPov0Left`, `RawPov0Right`. POV directions
- `RawStick{N}DzX`, `RawStick{N}DzY`, `RawStick{N}AdzX`, etc.. Per-stick deadzone/calibration settings

Legacy `Extended*` tokens in older settings files are rewritten at load by `MappingSetMigrator.NormalizeRawToken` (idempotent, applied to row targets and dictionary keys alike), so pre-4.1.0 files keep loading. The XML ELEMENT names stay pinned (`<ExtendedMappings><Map>`), so the on-disk container shape never changed.

The same dictionary carries the Flick Stick card's per-device tuning (#225, v4.1), regardless of slot type. Nine keys per device: `FlickStickDots` (default 14400), `FlickStickTime` (0.1), `FlickStickThreshold` (0.9), `FlickStickSnapMode` (`"None"`), `FlickStickSnapStrength` (1.0), `FlickStickForwardDz` (0), `FlickStickSmoothing` (-1), `FlickStickOnEngage` (`"1"` / `"0"`, default off), `FlickStickRotationOffset` (0). `SaveFlickStickCard` writes them (invariant-culture numbers, snap mode as a plain string) and `LoadFlickStickCard` reads them (both in `PadForge.App/Services/SettingsService.cs`). The save path also re-stamps the stored values onto every `"Flick Stick ..."` source's `ParamFlick*` fields via `ApplyFlickStickParamsToRow`. An absent `FlickStickDots` means the card was never stored for that device. The load path then seeds the card from the slot's flick source, so a Workshop import's translator-carried tuning survives until the user tunes the card. The keys ride the normal sorted Extended fold in the checksum (item 19 above) and survive `ClearMappingDescriptors()` through `IsPerDeviceTuningKey`'s `StartsWith("FlickStick")` clause, the same per-device-tuning carve-out the `MotionSteer*` and steering keys use.

`IsPerDeviceTuningKey` is the full list of raw-bag keys that survive a descriptor rewrite. At HEAD it covers keys starting with `Stick` that also contain `Steer` (the stick-steering mode keys), `MotionSteer`, `FlickStick`, `KbmMouseMomentum` (the Sticks & Triggers section's Momentum rows on a KBM slot's mouse stick, #291), `GyroTilt` (the Motion & Touch section's tilt card, #292), and `RawStick`, plus `RawTrigger*` keys ending in `Dz`, `Adz`, `Mr`, or `Curve`. Any new per-device tuning key that is not on this list gets wiped by the descriptor rewrite within seconds of being set, which is exactly how the momentum toggle failed before #291 landed here.

```csharp
[XmlArray("ExtendedMappings")]
[XmlArrayItem("Map")]
public RawMappingEntry[] RawMappingEntries { get; set; }
```

#### MIDI Mappings

MIDI output. Keys:
- `MidiCC0`, `MidiCC0Neg`. CC (Control Change) mappings for axes
- `MidiNote0`, `MidiNote5`. Note mappings for buttons

```csharp
[XmlArray("MidiMappings")]
[XmlArrayItem("Map")]
public RawMappingEntry[] MidiMappingEntries { get; set; }
```

#### KBM (Keyboard+Mouse) Mappings

Keyboard+Mouse output. Keys:
- `KbmKey{VK:X2}`. Keyboard key by VK hex (e.g., `KbmKey41` = VK_A)
- `KbmMouseX/XNeg/Y/YNeg`. Mouse movement axes
- `KbmMBtn0`–`KbmMBtn4`. Mouse buttons (LMB, RMB, MMB, X1, X2)
- `KbmScroll`, `KbmScrollNeg`. Scroll wheel

```csharp
[XmlArray("KbmMappings")]
[XmlArrayItem("Map")]
public RawMappingEntry[] KbmMappingEntries { get; set; }
```

#### VR Mappings (v4.2, #49)

SteamVR hand-pair output. Keys come from the `VrLayout` vocabulary (`VrLTrigger`, `VrRStickXNeg`, `VrLA`, ...). Values are ordinary mapping descriptors, the same format as the MIDI and KB+M lanes this mirrors, including the lock discipline (the poll thread reads while the UI edits).

```csharp
[XmlArray("VrMappings")]
[XmlArrayItem("Map")]
public RawMappingEntry[] VrMappingEntries { get; set; }
```

#### Mapping Deadzones

Per-mapping deadzone overrides. Each entry sets the deadzone threshold for a specific target mapping, overriding the global `AxisToButtonThreshold`. Keys are target setting names from any VC type:
- `ButtonA`, `DPadUp`, `LeftShoulder`. Standard gamepad mappings
- `RawBtn0`, `RawPov0Up`. Raw-surface mappings
- `KbmKey41`, `KbmMBtn0`. KB+M mappings
- `MidiNote0`. MIDI mappings

Values are deadzone percentages 0–100. Entries at the default value (50), at `"0"`, or empty are **not stored**. Only non-default overrides are serialized.

```xml
<MappingDeadZones>
  <Map Key="ButtonA" Value="30" />
  <Map Key="DPadUp" Value="75" />
</MappingDeadZones>
```

```csharp
[XmlArray("MappingDeadZones")]
[XmlArrayItem("Map")]
public RawMappingEntry[] MappingDeadZoneEntries { get; set; }
```

| Method | Description |
|---|---|
| `string GetMappingDeadZone(string key)` | Get the deadzone for a target mapping. Returns `""` when no override is stored, which callers read as the 50 default. |
| `void SetMappingDeadZone(string key, string value)` | Set the deadzone for a target mapping. `""`, `"0"`, and `"50"` remove the entry. |
| `void FlushMappingDeadZones()` | Flush dictionary to the serializable array. Must be called before serialization. |

Lazily initialized from the array via `EnsureMappingDeadZoneDict()` (double-checked locking). JSON key: `__MappingDeadZones`.

#### Mapping Bidirectional (v4)

Per-mapping "fire on either side of center" flag, parallel to `MappingDeadZones` and keyed the same way (target setting names). The third independent axis-to-button flag, kept in its own dictionary so the descriptor string stays unchanged. Stored as `"1"` / `"0"` / `""` (missing = false). Prefixed with `MBD:` in the checksum.

```csharp
[XmlArray("MappingBidirectional")]
[XmlArrayItem("Map")]
public RawMappingEntry[] MappingBidirectionalEntries { get; set; }
```

| Method | Description |
|---|---|
| `string GetMappingBidirectional(string key)` | Get the flag for a target. Returns `""` if not found. |
| `void SetMappingBidirectional(string key, string value)` | Set the flag. `""` or `"0"` removes the entry. |
| `void FlushMappingBidirectional()` | Flush dictionary to the serializable array. Must be called before serialization. |

Lazily initialized via `EnsureMappingBidirectionalDict()` (double-checked locking). JSON key for clipboard round-trip: `__MappingBidirectional`.

#### Shared Entry Type

```csharp
public class RawMappingEntry
{
    [XmlAttribute] public string Key { get; set; } = "";
    [XmlAttribute] public string Value { get; set; } = "";
}
```

#### Dictionary Methods (same pattern for all four)

| Method | Description |
|---|---|
| `string Get{Type}Mapping(string key)` | Get descriptor by key. Returns empty string if not found. |
| `void Set{Type}Mapping(string key, string value)` | Set descriptor by key. Empty/null values remove the entry. |
| `void Flush{Type}Mappings()` | Flush dictionary to the serializable array. Must be called before serialization. |

Where `{Type}` is `Raw`, `Midi`, `Kbm`, or `Vr`. The raw-surface lane keeps the `Raw*` method names against the pinned `ExtendedMappings` element name and the `RawMappingEntries` property. Lazily initialized from the array via `Ensure{Type}Dict()` (double-checked locking).

### TouchpadSettings (v3.3)

Per-`(device, touchpadIndex)` gesture engine settings, persisted as a typed sub-tree on `PadSetting`. Unlike the dictionary-based mapping systems above this collection carries a structured payload (every toggle and threshold from `TouchpadGestureSettings`), not a flat key/value list.

```csharp
[XmlArray("TouchpadSettings")]
[XmlArrayItem("Settings")]
public PadForge.Engine.Touchpad.TouchpadSettingsEntry[] TouchpadSettings { get; set; }
```

On-disk XML (one outer wrapper per device-touchpad pair, with the actual settings as a nested element):

```xml
<TouchpadSettings>
  <Settings DeviceGuid="00000000-0000-0000-0000-000000000001" TouchpadIndex="0">
    <Settings Enabled="true" Mode="Both" CooldownMs="100"
              SwipeDistanceThreshold="0.15" SwipeTimeWindowMs="500"
              EnableFourWaySwipes="true" EnableEightWaySwipes="false"
              EnableTaps="true" TapMaxMotion="0.04" TapTimeWindowMs="350"
              EnableLongPress="true" LongPressTimeWindowMs="500" LongPressMaxMotion="0.05"
              EnableShapeGestures="true" GestureMatchThreshold="3.0"
              EnableJoystickOutput="false" JoystickMaxRadius="0.30"
              MouseSensitivityX="1.0" MouseSensitivityY="1.0"
              PointerResponse="Simple" TrackpadThresholdMmPerSec="130"
              TrackpadPadWidthMm="69"
              PointerRegionSizeX="1.0" PointerRegionSizeY="1.0"
              PointerRegionCenterX="0.5" PointerRegionCenterY="0.5"
              PointerRegionAuthored="false" RegionSchema="0"
              EnableSwipeHaptics="false" SwipeHapticsIntensity="0.5"
              EnableClickHaptics="false" ClickHapticsIntensity="0.5" />
  </Settings>
  <Settings DeviceGuid="..." TouchpadIndex="0">
    ...
  </Settings>
</TouchpadSettings>
```

The outer `<Settings>` is the `TouchpadSettingsEntry` wrapper that carries the `(DeviceGuid, TouchpadIndex)` key. The inner `<Settings>` is the actual `TouchpadGestureSettings` bundle, which serializes every toggle and threshold as `[XmlAttribute]`s on a single element.

v4.1 adds the swipe-haptics pair `EnableSwipeHaptics` (default `false`) / `SwipeHapticsIntensity` (default `0.5`), the opt-in per-(device, pad) swipe-haptic ticks (discussion #219, a detent fires each time a finger travels a fixed distance across the pad).

The click-haptics pair `EnableClickHaptics` (default `false`) / `ClickHapticsIntensity` (default `0.5`) follows it (#622): a click when the pad goes down and another when it comes up. A profile saved before the pair has neither attribute and loads both at their defaults.

v4.3 extends the mouse-feel block with four momentum knobs (#291): `MouseMomentumMaxSpeed` (default `0`, unset), `MouseMomentumMinLift` (default `0.286`, the lift speed below which no glide starts), `MouseMomentumFlingGain` (default `1.0`), and `MouseMomentumStacking` (default `false`, whether a second fling adds to a live glide). All four ride the `TPS:` checksum block.

v4.2 replaces the v4.1 pointer stretch pair with the absolute-pointer region (#9): `PointerRegionSizeX` / `PointerRegionSizeY` (default `1.0`, the screen rectangle this pad maps onto as a fraction of screen width and height) and `PointerRegionCenterX` / `PointerRegionCenterY` (default `0.5`, with Y measured from the TOP edge because the translator flips Steam's bottom-origin `position_y`). Size supersedes stretch: the two are algebraically identical at the default center, and stretch's floor of `1.0` could not express a region smaller than the screen, which is what most Steam `mouse_region` configs author. `PointerRegionAuthored` marks the pad's region as user-owned so a reset stays honest against an imported mapping source, and `RegionSchema` is the one-time repair counter. `PointerStretchX` / `PointerStretchY` remain as deserialize-only aliases onto the size pair (both `ShouldSerialize` hooks return false), so an old file converges to the region names after one save.

**Lookup at runtime:** the engine reads through `InputManager.TouchpadGestureSettingsProvider`, an instance `Func<int, Guid, int, TouchpadGestureSettings>` (slot, device `InstanceGuid`, touchpad index) the App layer binds at engine start. The Func reads a 250 ms snapshot that walks `UserSettings` for the (slot, device) `PadSetting` and resolves its `TouchpadSettings` through `TouchpadGestureSettings.ResolveForPad`: the exact `(deviceGuid, touchpadIndex)` entry, else the device's lowest-indexed entry, which is how a file written before the per-pad split keeps applying its single entry to every pad. A missing PadSetting returns `TouchpadGestureSettings.Default()` (every feature off). On a Workshop-authoritative slot, the gesture families the imported mappings reference arm themselves. The source lists of a controller's page read the same settings without the snapshot (`InputService.ResolveTouchpadGestureSettingsForSlot`), with the engine stopped too. A list built right after a switch on a Touchpad card shows its new state.

**Excluded from `CopyablePropertyNames`:** `TouchpadSettings` is deep-copied separately in `CopyFrom()` (a fresh array of `TouchpadSettingsEntry` clones) so reflection's reference copy doesn't share entries between profiles. JSON key for clipboard round-trip: `__TouchpadSettings`.

### MouseGestureSettings (v4, #200)

Per-device mouse-gesture settings, the twin of `TouchpadSettings` minus the pad index. Persisted as a typed sub-tree on `PadSetting`. Null or empty means every mouse uses `MouseGestureSettings.Default()` at runtime.

```csharp
[XmlArray("MouseGestureSettings")]
[XmlArrayItem("Settings")]
public PadForge.Engine.Mouse.MouseGestureSettingsEntry[] MouseGestureSettings { get; set; }
```

Each entry carries a `DeviceGuid` key and a `MouseGestureSettings` payload (Enabled, GestureButtons, CustomEngageButton, CustomEngageDeviceGuid, FlickThresholdCounts, CooldownMs), serialized into the `MGS:` checksum block. `GestureButtons` is a bitmask over the raw mouse-button indices (bit 0 Left through bit 4 X2) plus bit 5, the Custom activation (v4.1, discussion #216): `CustomEngageButton` + `CustomEngageDeviceGuid` name a recorded cross-device input (a keyboard key, a gamepad button, or an axis past the button threshold, the same pair shape as `GyroAimEngageButton`) that arms the gesture session while held instead of a mouse button. An empty `CustomEngageButton` keeps the Custom session inert even with bit 5 set. The empty-descriptor pass-through convention of the engage family does not apply here. **Excluded from `CopyablePropertyNames`:** deep-copied separately in `CopyFrom()` via `DeepCopyMouseGestureSettings`, and round-tripped through clipboard JSON under `__MouseGestureSettings`.

### CopyablePropertyNames

Static array defining which properties participate in `CopyFrom()`, `ToJson()`, and `FromJson()`. Includes all user-facing configuration. Excludes identity and metadata.

**Complete list (225 properties):**

| Category | Properties |
|---|---|
| **Buttons** (17) | `ButtonA`, `ButtonB`, `ButtonX`, `ButtonY`, `LeftShoulder`, `RightShoulder`, `ButtonBack`, `ButtonStart`, `ButtonGuide`, `ButtonShare`, `ButtonMute`, `LeftPaddle`, `RightPaddle`, `LeftFunction`, `RightFunction`, `LeftThumbButton`, `RightThumbButton` |
| **D-Pad** (5) | `DPad`, `DPadUp`, `DPadDown`, `DPadLeft`, `DPadRight` |
| **Triggers** (8) | `LeftTrigger`, `RightTrigger`, `LeftTriggerDeadZone`, `RightTriggerDeadZone`, `LeftTriggerAntiDeadZone`, `RightTriggerAntiDeadZone`, `LeftTriggerMaxRange`, `RightTriggerMaxRange` |
| **Button pressure** (10, #476) | `PressureButtonA`, `PressureButtonB`, `PressureButtonX`, `PressureButtonY`, `PressureLeftShoulder`, `PressureRightShoulder`, `PressureDPadUp`, `PressureDPadDown`, `PressureDPadLeft`, `PressureDPadRight` |
| **Stick axes** (8) | `LeftThumbAxisX`, `LeftThumbAxisY`, `RightThumbAxisX`, `RightThumbAxisY`, `LeftThumbAxisXNeg`, `LeftThumbAxisYNeg`, `RightThumbAxisXNeg`, `RightThumbAxisYNeg` |
| **Deadzones** (14) | `LeftThumbDeadZoneX`, `LeftThumbDeadZoneY`, `RightThumbDeadZoneX`, `RightThumbDeadZoneY`, `LeftThumbDeadZoneShape`, `RightThumbDeadZoneShape`, `LeftThumbAntiDeadZone`, `RightThumbAntiDeadZone`, `LeftThumbAntiDeadZoneX`, `LeftThumbAntiDeadZoneY`, `RightThumbAntiDeadZoneX`, `RightThumbAntiDeadZoneY`, `LeftThumbLinear`, `RightThumbLinear` |
| **Sensitivity** (8) | `LeftThumbSensitivity`, `RightThumbSensitivity` (the two bare knobs, the only persisted string properties ever missing from both this list and `ComputeChecksum`, which made the Mouse / Scroll Speed knob revert to `"1"` on every load), `LeftThumbSensitivityCurveX`, `LeftThumbSensitivityCurveY`, `RightThumbSensitivityCurveX`, `RightThumbSensitivityCurveY`, `LeftTriggerSensitivityCurve`, `RightTriggerSensitivityCurve` |
| **Max range** (8) | `LeftThumbMaxRangeX`, `LeftThumbMaxRangeY`, `RightThumbMaxRangeX`, `RightThumbMaxRangeY`, `LeftThumbMaxRangeXNeg`, `LeftThumbMaxRangeYNeg`, `RightThumbMaxRangeXNeg`, `RightThumbMaxRangeYNeg` |
| **Center offset** (4) | `LeftThumbCenterOffsetX`, `LeftThumbCenterOffsetY`, `RightThumbCenterOffsetX`, `RightThumbCenterOffsetY` |
| **Stick boundary** (2, #174) | `LeftThumbBoundaryMap`, `RightThumbBoundaryMap` |
| **Force feedback / wheel** (15) | `ForceType`, `ForceOverall`, `ForceSwapMotor`, `TriggerRumbleFold`, `LeftMotorStrength`, `RightMotorStrength`, `RotationRange`, `RotationRangeEnabled`, `AutoCenterStrength`, `WheelRpmLeds`, `SteeringAngleRumbleEnabled`, `SteeringAngleRumbleAxis`, `SteeringAngleRumbleStrength`, `SteeringAngleRumbleDeadzone`, `SteeringAngleRumbleMotor` |
| **Novint Falcon** (9, #521) | `FalconFeel`, `FalconSpring`, `FalconKickButton`, `FalconKick`, `FalconShake`, `FalconBraceButton`, `FalconPreloadButton`, `FalconGravity`, `FalconForceCap` |
| **Wheel centering** (12, 6.0.0, #588) | `CenteringMode`, `CenteringVehicle`, `CenteringSpeedSource`, `CenteringFixedSpeed`, `CenteringWeight`, `CenteringOnCenter`, `CenteringAssist`, `CenteringDamping`, `CenteringFriction`, `CenteringGrip`, `CenteringWheelTorque`, `CenteringWheelRange` |
| **Steering at-lock feedback** (10, #94) | `SteeringLockRumbleEnabled`, `SteeringLockTriggerVibEnabled`, `SteeringLockLightbarEnabled`, `SteeringLockATResistanceEnabled`, `SteeringLockPulseMs`, `SteeringLockLightbarColor`, `SteeringLockLightbarFadeMs`, `SteeringLockLightbarColorSource`, `SteeringLockLightbarPaletteCsv`, `SteeringLockLightbarHoldMs` |
| **Impulse triggers** (5, v3.2) | `ImpulseOverallGain`, `ImpulseLeftStrength`, `ImpulseRightStrength`, `ImpulseSwapTriggers`, `AtVibrationToImpulseEnabled` |
| **Constant trigger force** (3, v3.2) | `ConstantTriggerForceEnabled`, `ConstantTriggerForceLeft`, `ConstantTriggerForceRight` |
| **Audio bass trigger rumble** (5, v3.2) | `AudioRumbleTriggersEnabled`, `AudioRumbleTriggersSensitivity`, `AudioRumbleTriggersCutoffHz`, `AudioRumbleLeftTrigger`, `AudioRumbleRightTrigger` |
| **Trigger rumble routing** (12, #102) | `LeftTriggerRouteSource`, `RightTriggerRouteSource`, `LeftTriggerRouteMode`, `RightTriggerRouteMode`, `LeftTriggerRouteScale`, `RightTriggerRouteScale`, `LeftTriggerRouteActivator`, `RightTriggerRouteActivator`, `LeftTriggerRouteActivatorDeviceGuid`, `RightTriggerRouteActivatorDeviceGuid`, `LeftTriggerRouteActivatorMode`, `RightTriggerRouteActivatorMode` |
| **Audio bass rumble** (5) | `AudioRumbleEnabled`, `AudioRumbleSensitivity`, `AudioRumbleCutoffHz`, `AudioRumbleLeftMotor`, `AudioRumbleRightMotor` |
| **Constant force** (3) | `ConstantForceEnabled`, `ConstantForceX`, `ConstantForceY` |
| **Gyro tuning, IR pointer, 3D appearance** (48, v3.2 and later) | `GyroSensitivityH`, `GyroSensitivityV`, `GyroDeadZoneDegPerSec`, `GyroSmoothingAlpha`, `GyroAcceleration`, `GyroOutputCurve`, `GyroSensitivityUnits`, `GyroEasyAimStickThreshold`, `GyroEngageStickSide`, `GyroEngageStickDirection`, `IrSensorBarPos`, `IrSensorBarComp`, `IrSmoothing`, `PointerMode`, `PointerFpsSpeed`, `Model3DAppearances`, `GyroBiasPitch`, `GyroBiasYaw`, `GyroBiasRoll`, `GyroAuxBiasPitch`, `GyroAuxBiasYaw`, `GyroAuxBiasRoll`, `GyroCompassYaw`, `GyroSimulation`, `GyroSimulationSmoothingMs`, `GyroCalibratedDevice`, `MagBiasX`, `MagBiasY`, `MagBiasZ`, `MagFieldNorm`, `GyroCalibratedAtUtc`, `GyroSpace`, `MotionGrip`, `GyroPlayerSpaceYawRelaxFactor`, `GyroWorldSpaceSideReductionThreshold`, `GyroTighteningThresholdDegPerSec`, `GyroSmoothingThresholdDegPerSec`, `GyroSmoothingWindowMs`, `GyroRealWorldCalibration`, `GyroAimEngageButton`, `GyroAimEngageDeviceGuid`, `GyroAimEngageMode`, `GyroActivation`, `GyroRecenterOnEngage`, `GyroInvertPitch`, `GyroInvertYaw`, `GyroInvertRoll`, `GyroApplyTuningToPassthrough` |
| **Axis inversion** (4) | `LeftThumbAxisXInvert`, `LeftThumbAxisYInvert`, `RightThumbAxisXInvert`, `RightThumbAxisYInvert` |
| **Threshold** (1) | `AxisToButtonThreshold` |
| **Touchpad descriptors** (7) | `TouchpadX1`, `TouchpadY1`, `TouchpadX2`, `TouchpadY2`, `TouchpadContact1`, `TouchpadContact2`, `TouchpadClick` |
| **Motion passthrough markers** (2) | `MotionGyro`, `MotionAccel` |

The `Gyro tuning` block carries a code comment flagging it as the historical clone-list omission whose absence made every Gyro slider revert to defaults on restart. The cure was adding the names here so `CloneDeep()` → `CopyFrom()` actually carries them.

**Excluded:**
- `PadSettingChecksum`. Recomputed after copy.
- `RawMappingEntries`, `MidiMappingEntries`, `KbmMappingEntries`, `VrMappingEntries`, `MappingDeadZoneEntries`, `MappingBidirectionalEntries`. Deep-copied separately in `CopyFrom()` and serialized separately in `ToJson()` / `FromJson()`.
- `TouchpadSettings`. The v3.3 per-(device, padIdx) typed sub-tree. Deep-copied separately in `CopyFrom()`, serialized as `__TouchpadSettings` in `ToJson()` / `FromJson()`.
- `MouseGestureSettings`. The v4 per-device typed sub-tree (#200). Deep-copied separately in `CopyFrom()`, serialized as `__MouseGestureSettings`.
- `SlotMultiSourceRows`, `DeviceScopedMultiSourceRows`, `SlotPerDeviceSettingsJson`, `SlotDeviceConfigsJson`, `SlotExtendedConfigJson`, `SlotMidiConfigJson`, `SlotKbmConfigJson`, `SlotShiftActivatorsJson`, `SlotMenusJson` (v4.1, #9: the slot's `MappingSet.Menus`, so Copy / Paste carries the slot's menus like the shift authoring), `SlotSetExtrasJson` (v4.3.2: the slot MappingSet's non-row state, the `<RumbleAudio>` Bass Shakers config, `SocdMode` / `SocdPairs`, and the Keep Awake quartet), `SlotMacrosJson` (v4.3.2: the slot's macros, in the same envelope the Macros & Menus section's own macro clipboard uses. Since 7.0.0 the envelope also lists the number, kind and name of the source slot's menus, and `PadViewModel.SettleOpenMenus` points a pasted Open Menu step at the target slot's menu of the same kind and name), `SlotProfileId` (the HIDMaestro profile of the slot the payload was copied from, so a lettered slot's raw rows are read by the source's wire. A payload without it is read as the type's default wire). Clipboard-only payloads populated by the Copy path on the source side. `[XmlIgnore]` + `[JsonIgnore]` so they never reach the on-disk XML.

**Usage:**
- `CopyFrom()`. Copies all properties via reflection, deep-copies mapping arrays (including `MappingBidirectionalEntries`), deep-copies `TouchpadSettings` and `MouseGestureSettings`.
- `ToJson()`. Serializes properties + `__ExtendedMappings` / `__MidiMappings` / `__KbmMappings` / `__VrMappings` / `__MappingDeadZones` / `__MappingBidirectional` / `__TouchpadSettings` / `__MouseGestureSettings` + layout metadata (`__OutputType`, `__IsExtended`) + the clipboard-only payloads (`__SlotPerDeviceSettings`, `__SlotDeviceConfigs`, `__SlotExtendedConfig`, `__SlotMidiConfig`, `__SlotKbmConfig`, `__SlotShiftActivators`, `__SlotMenus`, `__SlotSetExtras`, `__SlotMacros`, `__SlotProfile`, `__MultiSourceRows` from `DeviceScopedMultiSourceRows`, `__SlotRows` from `SlotMultiSourceRows`).
- `FromJson()`. Deserializes JSON, extracts layout metadata for cross-layout paste, reattaches the typed sub-trees and the clipboard-only payloads (including `__SlotSetExtras` and `__SlotMacros`) if present. Reads the pre-v4 `__SlotPlayStationConfigs` key into `SlotDeviceConfigsJson` for back-compat.

### Utility Methods

| Method | Signature | Description |
|---|---|---|
| `CloneDeep` | `PadSetting CloneDeep()` | Deep clone via `CopyFrom(this)`, plus `PadSettingChecksum`. |
| `CopyFrom` | `void CopyFrom(PadSetting source)` | Reflection copy of all `CopyablePropertyNames`. Deep-copies mapping arrays, invalidates cached dicts. |
| `CopyFromTranslated` | `void CopyFromTranslated(PadSetting source, ...)` | Cross-layout copy with positional translation (see [Cross-Layout Mapping Translation](#cross-layout-mapping-translation)). |
| `ToJson` | `string ToJson(VirtualControllerType, bool)` | JSON for clipboard. Includes layout metadata. |
| `FromJson` | `static PadSetting FromJson(string json, out ...)` | Deserialize JSON. Returns null on invalid input. Extracts layout metadata. |
| `ClearMappingDescriptors` | `void ClearMappingDescriptors(seed = null, deadZoneSeed = null, bidirectionalSeed = null)` | Replaces the standard, raw, MIDI, KB+M and VR descriptors and their deadzone / bidirectional companions with the seeds (each an `IReadOnlyDictionary<string, string>` keyed by target), clearing every descriptor a seed omits, so the poll thread never reads a temporary blank. Preserves per-device tuning (`IsPerDeviceTuningKey`), DZ, FFB, and other config. |
| `GetAllMappingDescriptors` | `List<string> GetAllMappingDescriptors()` | All non-empty descriptors: the standard buttons (including the Share / Mute / paddle / Fn extras), D-Pad, triggers, stick axes, and touchpad fields, then every value from the raw-surface, MIDI, KB+M, and VR dictionaries. |
| `HasAnyMapping` | `bool` (property) | True if any mapping property has a non-empty descriptor. |

### Migration Methods

| Method | Description |
|---|---|
| `MigrateAntiDeadZones()` | Migrates unified ADZ to per-axis X/Y. Only runs when per-axis is empty/zero and unified is non-zero. Idempotent. |
| `MigrateMaxRangeDirections()` | Copies symmetric max range to per-direction properties when negative-direction is null/empty. |

---

## MappingSet (v3.2)

**File:** `PadForge.Engine/Data/MappingSet.cs`

Per-virtual-controller mapping store. One `MappingSet` per slot, persisted under `<SlotMappingSets>` in `PadForge.xml`. Replaces the per-device button/axis dictionaries that earlier `PadSetting` builds carried. The migrator (`MappingSetMigrator`) converts pre-3.2 settings on load.

| Element | Type | Description |
|---|---|---|
| `BaseLayerName` / `BaseColor` / `BaseIcon` | attributes | (4.1.0) Base layer display name, color, and icon, the Base half of the shift-layer appearance model. The icon is an emoji, or (#471) a `pficon://Package/entry` icon-pack reference or a loose image path, the same forms a shift activator's `Icon` takes. A `.pfprofile` export bundles the packages these reference. |
| `BaseFlyout` | attribute | (6.0.0, #581) How long the Shift Layer Flyout shows Base when a shift layer ends: `""` for the default (the window's two seconds) or `LayerFlyout.Off`, read through `LayerFlyout.OfBase`. It travels with the appearance trio and counts toward `HasAuthoredContent`. |
| `<RumbleAudio>` | `RumbleAudioConfig` | (4.1.0, #236) Bass Shakers: `Enabled`, `EndpointId`, `MasterGainPercent` (50), `MinimumOutputPercent` (7.0.0, #631: 0, from 0 to 50), `ResponseCurvePercent` (7.0.0, #631: 100, from 20 to 100, the curve's exponent in hundredths), `ChannelMode`, and four `<Voice>` entries (enable, frequency, gain per feedback channel). |
| `SocdMode` / `SocdPairs` | attributes | (4.1.0, #245) Controller-button SOCD cleaning: resolution mode plus the opposing button pairs, applied to the combined output right before submit. |
| `KeepAwakeEnabled` / `KeepAwakeAxis` / `KeepAwakeDeflection` | attributes | (4.2.0) Idle output deflection for this slot, applied by Step 5 right before submit like `SocdMode`, so the mapping pipeline's curves and deadzones stay untouched. `KeepAwakeAxis` is `"LX"` (the empty default), `"LY"`, `"RX"`, or `"RY"`. `KeepAwakeDeflection` is a percent of full axis travel, `0` meaning unset and treated as 25 at apply time. Real input at or above the held level passes through unchanged. |
| `KeepAwakeMotion` | attribute | (4.3.0, discussion #263) Sweeps the held deflection instead of parking it at a constant value, for titles that gate vibration on the stick moving rather than on it being off center (Prey 2017 is the measured example). Off by default, since a constant hold covers every other reported title and is the quieter of the two. Counts toward `HasAuthoredContent`. |
| `Authoritative` | attribute | (4.1.0) Marks a mapping set the grid writer owns. Guards the domain-swap window, and gates every Workshop stamp below. |
| `WorkshopLeftStickDeadZoneShape` / `WorkshopRightStickDeadZoneShape` | attributes | (4.2.0, #9) Steam `deadzone_shape` per thumb pair, carried as a `DeadZoneShape` ordinal string (`"0"` Axial for Steam's Cross / Square, `"2"` ScaledRadial for Circle). Empty = no stamp. |
| `WorkshopCurves` / `WorkshopRumblePercent` / `WorkshopIdleDisconnectSeconds` / `WorkshopBatteryColors` / `WorkshopGyroDeadZone` / `WorkshopTouchpadGlide` / `WorkshopGyroSpace` | attributes | (5.3.0, #561) An import's response curves (`Target=points` joined by `\|`), a rumble strength under 100 percent, the Bluetooth idle time in seconds, the battery light colors (`r,g,b;r,g,b`, empty then full), a gyro dead zone in degrees per second, touchpad 0's glide, and the gyro space (`Player` or `World`). Empty = no stamp. |
| `WorkshopGyroEngageDescriptor` / `WorkshopGyroEngageInvert` / `WorkshopGyroEngageToggle` | attributes | (4.2.0, #9) Steam `gyro_button` as a device-free engage descriptor (empty DeviceGuid contract), plus its invert and Toggle arms from Steam's three-state Gyro Button Behavior. Moved onto the assigned device's engage button and cleared. |
| `WorkshopGyroRatchetDescriptors` | attribute | (4.2.0, #9) Steam `gyro_ratchet_button_mask` as pipe-joined device-free descriptors. Since 6.0.0 a carrier only: it folds onto the device's `GyroActivation` as the Base layer's While Not Held on any of these buttons (`Base=Release,Any,...`), the way the Gyro card writes a ratchet, where the import stamped no `WorkshopGyroActivation`. |
| `WorkshopGyroActivation` | attribute | (5.3.0) Steam gyro activations the engage button cannot carry, by layer, in the `GyroActivation` text form: several buttons, a set that needs all of them, or layers whose gyro groups turn the gyro on differently. Since 6.0.0 a carrier only, folded onto the device's `GyroActivation`. |
| `WorkshopGyroRecenterOnEngage` | attribute | (5.3.0) Steam's Use Relative on a deflection mode with a gyro button. Since 6.0.0 a carrier only, folded onto the device's `GyroRecenterOnEngage`. |
| `WorkshopPlayerLedMode` / `WorkshopPlayerLedBrightness` / `WorkshopMicLedMode` / `WorkshopHeadphoneVolume` | attributes | (#589) An import's player LEDs (a `PlayerLedMode` name), their brightness (a `PlayerLedBrightness` name), the mic LED (a `MicLedMode` name) and the headset volume in percent, as text. Empty = no stamp. |
| `<Row>` | `MappingRow[]` | Every row across every layer, tagged by `MappingRow.LayerMask`. Base rows tag `Base`. Shift-layer rows tag the activator's mask. A single target can have multiple rows when more than one layer is configured. |
| `<ShiftActivator>` | `ShiftActivator[]` | One entry per non-Base shift layer. Names the layer (`LayerMask`), the input that engages it, the mode, color, emoji, and debounce. Empty list = Base-only slot. |
| `<Menu>` | `List<MenuDefinitionEntry>` | (v4.1, #9) Radial, touch, keyboard and hotbar menus authored for or imported onto this slot (`PadForge.Engine/Menus/MenuDefinitionEntry.cs`). Every scalar field serializes as an `[XmlAttribute]`: per-entry `DeviceGuid` (`""` = any device on the slot, the Workshop-import form), `MenuId` (default 1), `Name`, `Kind` (`Radial` / `Grid` / `Keyboard` / `Hotbar`, saved by name, the 5.3.0 two appended), `HostDescriptor` (an abstract stick, default `"Gamepad RightStick"`, `"Gamepad DPad"`, `"Gamepad Diamond"` for the face buttons, `"Touchpad N"`, or `"Custom"`), `HostHalf`, the custom host pair `CustomXDescriptor` / `CustomYDescriptor`, `ClickDescriptor`, `LayerMask`, `FireType` (default `Click`), `CellCount` (default 4), `HasCenter`, `ShowLabels` (default true), the overlay geometry (`PosXPercent` / `PosYPercent` default 50, `ScalePercent` default 100, `OpacityPercent` default 90), `EngageDeadzonePercent` (default 25), `SensitivityPercent` (default 100), `Enabled` (default true), `LayerHoldsOpen` (#413, default false: when `LayerMask` names a real layer, engaging that layer opens the menu and leaving it closes the menu, and the host surface only steers the hover), `ShowOnWebController` (#471, default false: a Touch Grid menu shows as a page on Web Menus phones assigned to the slot). Cells serialize as `<Item>` child elements (`MenuItemDefinition`: `Index`, `Label`, `Icon`, `IconScalePercent` (#413, default 100, the cell icon's size in percent of the menu's icon box, clamped to 25..200 by the editor and the overlay), `MacroName`, and the optional direct bindings `VirtualKey` / `XboxButtons` / `ExtendedButton`, all attributes). `MacroName` (v4.4, #390) names a macro on the same slot the cell triggers while fired. The cell is an additional trigger source, so the macro's own trigger mode keeps its meaning. A name the slot no longer declares is an inert no-op, and renames retag through the macro name-change hook. `OpenMenuId` (7.0.0, #630) is the number of another menu on the same slot that the cell opens in place of its own, written when it is above 0. A number the slot no longer has opens nothing. `Icon` is an emoji (#471, one text element, drawn as text), or resolves in order as a `pficon://Package/entry` icon-pack reference (#390), a loose image path (exe-relative preferred), or a bare Steam binding-icon file name. Both are append-only: absent in older files = empty. Items without a direct binding, a macro or a menu to open deliver through rows / macros keyed on the fired descriptor `"Menu {MenuId} Item {k}"`. (5.3.0, #566) A `Keyboard` menu, the [On-Screen Keyboard](on-screen-keyboard-internals.md), adds `KeyboardLayout` (`Grid` / `Split` / `Wheel`, default `Grid`), `OpenDescriptor` (Opens With, default `""`: no input opens it, though an Open Menu cell or step can), `OpenOnTextFocus` (default false), `FunctionRow` (default false) and `Suggestions` (default true), written on every keyboard menu, and these only when set: `OpenDeviceGuid`, `OpenAndDescriptor` and `OpenAndDeviceGuid` (a second input held with Opens With), `OpenThreshold` (the press point in percent, 0 = 50), `OpenPress` (`Hold`, `DoublePress`, `Release`, `WhileHeld`, `ShortPress`, `TriplePress` or `SinglePress`, absent = `Press`), `OpenPressMs` (0 = the press's default, 500 or 442), `TypesThrough` (absent = Windows Input, `"slot:N"` the Keyboard + Mouse slot at pad index N, else a HIDMaestro keyboard profile id) and `Symbols` (absent = the default set). Controls that differ from their layout's default serialize as `<KeyboardControl>` child elements (`KeyboardControlEntry`): `Layout`, `Action` (a `KeyboardControlAction` name) and `Descriptor` always, an empty `Descriptor` for a cleared control, and `DeviceGuid`, `AndDescriptor`, `AndDeviceGuid` and `Threshold` only when set. An untouched keyboard writes no `<KeyboardControl>`. (5.3.0) A `Hotbar` menu adds seven attributes: `HotbarWrap` (default false), `HotbarDismissOnFire` (default true) and `HotbarRecenter` (default true), written on every hotbar, and `HotbarShowDescriptor`, `HotbarPreviousDescriptor`, `HotbarNextDescriptor` and `HotbarFireDescriptor` only when set (absent = the host's direction). (6.1.0, #603) A Radial Ring, a Touch Grid and a Hotbar take Opens With too. `OpenDescriptor` is written on a menu of any `Kind` while it is set, and on every keyboard menu, empty or not, as before. Its companions `OpenDeviceGuid`, `OpenAndDescriptor`, `OpenAndDeviceGuid`, `OpenThreshold`, `OpenPress` and `OpenPressMs`, written on a keyboard menu alone before 6.1.0, are written on any `Kind` whenever set. A hotbar reads its Show or Hide from Opens With when that is set, else from a `HotbarShowDescriptor` saved before Opens With took it (`MenuHotbar.ShowInput`), and the first edit of the hotbar's Opens With clears `HotbarShowDescriptor`, so the two never disagree. Opens With aside, none of the keyboard or hotbar members is written on a menu of another `Kind`. Empty list = no menus. |

Last-engaged-wins resolves conflicts between simultaneously-active activators (the most recently engaged activator's layer is the active one).

### MappingRow

**File:** `PadForge.Engine/Data/MappingRow.cs`

| Member | XML | Type | Description |
|---|---|---|---|
| `Target` | `[XmlAttribute]` | `string` | Output target name (e.g. `"ButtonA"`, `"LeftThumbAxisX"`, `"LeftTrigger"`, `"DPadUp"`). Must match a `PadSetting` mapping field, or name one of the slot-scoped motion targets: `"MotionGyro"` / `"MotionAccel"` (passthrough) or `"MotionPitch"` / `"MotionYaw"` / `"MotionRoll"` (#475). |
| `LayerMask` | `[XmlAttribute]` | `string` | Layer this row belongs to. `"Base"` (default) is always live. Non-Base values (`"Shift"`, `"Shift1"`, etc.) only fire when their layer is active. |
| `CombineMode` | `[XmlAttribute]` | `string` | How sources merge. `""` = per-target-type default (`MaxAbs` for axes, `OR` for buttons). Named: `"MaxAbs"`, `"Sum"`, `"Average"`, `"OR"`, `"AND"`, `"XOR"`, `"Custom"`, `"StickTrim"` (#155). The UI labels the first seven as Strongest / Combined / Average / Either / Both / Only one / Custom. `"StickTrim"` reads the `Trim*` fields below. |
| `CombineExpression` | `[XmlAttribute]` | `string` | Custom-mode formula. Variables `a..z` bind to the first 26 sources. `s[i]` indexes the source list. Only meaningful when `CombineMode == "Custom"`. |
| `SuppressBipolarPair` | `[XmlAttribute]` | `bool` | Keeps the first two Custom arguments separate when their device ids and inversion would otherwise read as a bipolar pair. Ignored by the other combine modes. |
| `NoInherit` | `[XmlAttribute]` | `bool` | When true on a non-Base row, suppresses Base fallthrough for this target on this layer even if the row has zero sources. |
| `TrimDeadzone` | `[XmlAttribute]` | `int` (25) | (#155) Stick-trim: deflection below this percentage of the trim axis's range is ignored, so wobble never nudges the held level. Only read when `CombineMode == "StickTrim"`. |
| `TrimRate` | `[XmlAttribute]` | `int` (100) | (#155) Stick-trim: full-deflection adjustment speed, percent of the range per second. 100 sweeps the whole range in one second. |
| `TrimResetOnRelease` | `[XmlAttribute]` | `bool` (true) | (#155) Stick-trim: when true, releasing the gate resets the stored level to 100%. When false, the level persists across releases until trimmed again. |
| `MotionResponse` | `[XmlAttribute]` | `string` (`""`) | (#475) Motion Pitch / Yaw / Roll: `""` is Speed, a turn that stops where it is on release. `"Angle"` leans and levels on release, pitch and roll only. Yaw reads any value as Speed. A string so the vocabulary can grow append-only. |
| `MotionSpeed` | `[XmlAttribute]` | `int` (360) | (#475) Speed: degrees per second at full deflection. The editor keeps it 1 to 1600, and the model clamps to 1600. |
| `MotionMinSpeed` | `[XmlAttribute]` | `int` (0) | (#475) Speed: degrees per second just past the deadzone. The model clamps it to `MotionSpeed`. |
| `MotionAngle` | `[XmlAttribute]` | `int` (85) | (#475) Angle: lean at full deflection, degrees, 1 to 90. |
| `MotionDeadzone` | `[XmlAttribute]` | `int` (20) | (#475) Percent of full deflection read as rest, 0 to 90. |
| `MotionFilled` | `[XmlAttribute]` | `string` (null) | Motion Gyro and Motion Accelerometer: the ids of the devices that auto-mapping found on the row or put there, with `;` between them. One of them that the row no longer holds was taken off by the user, and stays off until it is assigned to the slot again. A file from before 7.0.0 has no list, and its rows are filled once more. |
| `CameFrom` | `[XmlAttribute]` | `string` (null) | (7.1.0) A row on a place that two controls share, as the 2015 Steam Controller's right click is the right stick's click and the right pad's: the control it was before a change of preset made the two one, and the inputs it had there, such as `RightThumbButton=Button 9;Button 12`. The change that parts the two again reads it. |
| `Sources` | `[XmlElement("Source")]` | `List<MappingSource>` | Physical inputs feeding this row. Letter-tagged a, b, c, ... in order. |

Every row writes the `Trim*` and `Motion*` attributes, whatever its target, and the engine reads them only on the targets that use them. `MotionFilled` and `CameFrom` are written only where they hold something. A file saved before #475 has no `Motion*` attributes, and its rows read the defaults.

`MappingRow.CopySettingsTo(MappingRow target)` copies every setting but the row's identity: the combine mode and formula, `NoInherit`, the `Trim*` fields, the `Motion*` fields and `CameFrom`. The target, the layer, the sources and `SuppressBipolarPair` stay with the caller, because each lane sets them its own way. Every lane that copies a row to a row goes through it: `InputService.CloneMappingSetDeep`, `ExtractAllRowsForSlot` / `ApplySlotMappingSetFromRows` (Copy and Paste), `ReplaceSlotMappingSet` (Copy From), `ExtractDeviceScopedRowsForSlot` / `ApplyMultiSourceRowsToCurrentDevice` (a device's copy and paste), `PadPage.CloneLayerRow`, and the engine's `LayerExitCommitStandIn` (the row a layer-exit menu commit is evaluated on). The grid's load and save and **Clear All** move the settings between rows and `MappingItem` instead. `MotionRowsCarryTests` holds every lane to every persisted attribute by reflection.

### MappingSource

**File:** `PadForge.Engine/Data/MappingSource.cs`

Every field is an `[XmlAttribute]` (no child elements). Kind-specific fields are read only when the matching `Kind` is set, but persist across kind changes so flipping back-and-forth keeps the user's settings. Every `double` field refuses a value that is not finite (NaN or infinity) and keeps the one it had, on load and from the grid alike, so a hand-edited or damaged file cannot carry one into the engine. The view models' number setters refuse NaN the same way (`FiniteObservableObject`).

Since 6.0.0 each source line on the controller page edits a source's gates and its five shaping values, each row with its own reset (`MappingSourceItem.Shaping.cs`, the `SourceShaping` template in `PadPage.xaml`): Only While (`GateDescriptor`) and And While (`Gate2Descriptor`), shown where the source holds a gate, and Curve (`ParamCurveExponent`), Outer Range (`ParamRangeOuter`), Anti-Deadzone (`ParamAntiDeadzone`), Deadzone Shape (`ParamStickDeadZoneShape`) and Inner Deadzone (`ParamStickDeadZoneInner`), shown where the source holds a value, and on a continuous source of a row whose output has no device card (a mouse axis, a raw axis). A stick or trigger output's shaping lives on the device's own card, which takes an import's values at assignment.

| Member | Type | Default | Description |
|---|---|---|---|
| `Kind` | `string` | `"Direct"` | `"Direct"`, `"Toggle"` (the Direct read latched by each press, #461), `"RapidTrigger"` (the Direct read released and pressed again by travel past the deadzone, #482), `"Incremental"`, `"InvertOnHold"`, `"Ramped"` (keyboard-to-axis time ramp, #111), or the steering kinds `"WindingStick"` / `"AngleToAxisX"` / `"AngleToAxisY"` / `"MotionLeanX"` (#94). Unknown values treated as Direct. Kind-specific fields persist across kind changes so flipping back keeps the settings. `Invert` is the exception: a source drops it when it takes Incremental or Ramp in the editor. |
| `DeviceGuid` | `string` | `""` | Physical device instance GUID. Empty = first available device on the VC. |
| `Descriptor` | `string` | `""` | Input descriptor (`"Button N"`, `"Axis N"`, `"IHAxis N"`, `"POV N Dir"`, `"Slider N"`, `"Gyro Pitch"`, `"Gamepad ButtonA"`, ...). Abstract `"Gamepad ..."` descriptors (#9, v4.1) fold to their canonical per-device form at evaluation via `SourceCoercion.CanonicalDescriptor`. Unread for Incremental, Ramped and InvertOnHold, and for a motion kind on a stick row, which keep it for a switch back to a kind that reads it. |
| `DescriptorDeviceGuid` | `string` | `null` | The controller the kept `Descriptor` was picked on, for an Incremental, Ramp or Invert on Hold source that sits on another device. Written only then, and `""` for an input picked under (Any Device). A switch back to a kind that reads the Descriptor returns the source there. It moves with the keys on a copy (`RetargetKeyDevices`), and the kept Descriptor is cleared where its controller has no counterpart. No initializer, so a null stays out of the file. |
| `Invert` | `bool` | `false` | Flip per-source value sign before combine. Also applied to an Incremental source and to a Ramp source on an axis. |
| `HalfAxis` | `bool` | `false` | Treat bipolar axis as half-range. `Invert` picks which half. |
| `InvertOutput` | `bool` | `false` | Output flip carried separately from `Invert`, for the reads where `Invert` is consumed INSIDE the read as the half selector (a half-axis read of a centered `"Axis N"` or a Mouse Motion source). Without it, "select this half AND flip the result" could only be expressed by overwriting `Invert`, which silently destroyed the half selection. Stays false everywhere `Invert` already is the output flip, so old XML keeps its exact behavior. |
| `Bidirectional` | `bool` | `false` | When `HalfAxis` is also true, fire on absolute deflection past deadzone (either side of center). `Invert` has no effect in this mode. Ignored when `HalfAxis` is off. |
| `DeadZone` | `int` | `50` | Per-source axis-to-button activation threshold, 0–100%. |
| `GyroSensitivity` | `double` | `1.0` | Multiplier on the engine's calibrated gyro rate. Only affects sources whose descriptor starts with `"Gyro "`. |
| `Sensitivity` | `double` | `1.0` | (#9, v4.1) Generic per-source multiplier for plain `Axis` / `Slider` descriptors (including the `"Gamepad ..."` stick and trigger aliases). Applied in `ReadAsBipolar`, `ReadAsUnipolar`, and the `ReadAsBool` axis-to-button threshold read, clamped after scaling. A persisted `0` reads as `1.0`. Mutually exclusive with the family-specific sensitivities above and below (one slider per source). |
| `ParamUp` / `ParamDown` | `string` | `""` | Incremental and Ramped kinds: the on/off inputs that drive the value up / down, a touchpad or mouse gesture, a menu cell, a MIDI note, CC or encoder detent, a stick ring, a touchpad finger ring and `IR Offscreen` included. |
| `ParamRate` | `double` | `0.5` | Incremental kind: units per second (full sweep takes 1 / Rate seconds). |
| `ParamSticky` | `bool` | `true` | Incremental kind: hold last value when both released (vs snap to `ParamMin`). |
| `ParamMin` / `ParamMax` | `double` | `0` / `1` | Incremental kind: clamp range. |
| `ParamUpDeviceGuid` / `ParamDownDeviceGuid` | `string` | `null` | The controller each key reads: the device it was picked or recorded from, or `""` for any controller on the slot. No initializer, so a null stays out of the file, and a key saved before keys carried a controller loads as null and reads on the source's `DeviceGuid`. |
| `ParamModifier` | `string` | `""` | InvertOnHold kind: descriptor of the input that inverts the row's combined output while held. The source itself contributes nothing to the combine. |
| `ParamModifierDeviceGuid` | `string` | `null` | The controller the modifier reads, by the rules of `ParamUpDeviceGuid`. |
| `ParamAttackTime` | `double` | `0.30` | Ramped kind: seconds to travel 0 to ±1 while the matching-direction key is held. 0 = instant. |
| `ParamReleaseTime` | `double` | `0.30` | Ramped kind: seconds to travel ±1 back to 0 after release. 0 = instant. |
| `ParamAutocenter` | `bool` | `true` | Ramped kind: releasing both keys ramps back toward zero (vs holding the last value). Gates the reverse speed-up. |
| `ParamReverseMultiplier` | `double` | `4.0` | Ramped kind: toward-zero step multiplier while the opposite key is held and the axis is still on the original side. `1.0` disables the speed-up. |
| `ParamRapidTriggerDistance` | `int` | `10` | RapidTrigger kind (#482): percent of full travel the input must rise to release, or push back down to press again, while past `DeadZone`. Read through `EffectiveRapidTriggerDistance`: 1 to 50, a stored value below 1 reading as 10. |
| `MouseCursorSensitivity` | `double` | `1.0` | (#107) Per-source multiplier on the normalized cursor offset. Only affects descriptors starting with `"Mouse Position "`. |
| `IrPointerSensitivity` | `double` | `1.0` | (#146) Per-source multiplier on the normalized IR pointer offset. Only affects descriptors starting with `"IR Pointer "`. |
| `ParamYDescriptor` | `string` | `""` | Steering kinds: companion Y-axis descriptor (`Descriptor` reads the stick's X axis). |
| `ParamStickDeadzone` | `double` | `0.15` | Steering kinds: radial inner deadzone (0..1) applied to the 2D stick before the steering math. |
| `ParamWindRangeDeg` | `double` | `900` | WindingStick: total wind range in degrees. |
| `ParamWindPower` | `double` | `1` | WindingStick: response power curve. |
| `ParamWindUnwindRate` | `double` | `1800` | WindingStick: unwind rate, degrees per second. |
| `ParamAngleInnerDz` | `double` | `0` | AngleToAxisX/Y: inner deadzone in degrees from the on-axis direction. |
| `ParamAngleOuterDz` | `double` | `10` | AngleToAxisX/Y: outer deadzone in degrees from max. |
| `ParamTiltRangeDeg` | `double` | `0` | (v4.3, #292) Gravity-tilt envelope for a `"Gyro Tilt X"` / `"Gyro Tilt Y"` source: degrees of tilt for full deflection. `0` means unset, resolved through `GyroTiltDefaultRangeDeg` = 25, the modal Steam-corpus deflection max. Stamped per (slot, device) from the Motion & Touch section's tilt card, the Motion Steering push pattern. |
| `ParamTiltInnerDz` | `double` | `0` | (v4.3, #292) Subtract-style inner deadzone on the same envelope, in degrees. |
| `ParamMotionInnerDz` | `double` | `15` | MotionLeanX: inner tilt deadzone in degrees. |
| `ParamMotionOuterDz` | `double` | `135` | MotionLeanX: outer tilt deadzone in degrees. |
| `ParamControllerOrientation` | `string` | `"Forward"` | MotionLeanX: `Forward` / `Left` / `Right` / `Backward`. |
| `ParamFlickTime` | `double` | `0.1` | (#225, v4.1) Flick stick (descriptor family `"Flick Stick Left"` / `"Flick Stick Right"` on a `KbmMouseX` row): easing duration in seconds for a full 180° flick. Shorter turns complete in the same time. Tuning is per-source so a Workshop import's per-group values survive materialization. The controller page's Flick Stick card re-stamps all nine `ParamFlick*` fields on save (`ApplyFlickStickParamsToRow`). See the `FlickStick*` Extended keys. |
| `ParamFlickCountsPer360` | `double` | `14400` | Flick stick: mouse counts emitted per full 360° camera turn (Steam's Dots Per 360°). |
| `ParamFlickThreshold` | `double` | `0.9` | Flick stick: raw stick deflection (0..1) at which a flick engages. A 0.9× hysteresis applies to the release while flicking. |
| `ParamFlickSnapMode` | `string` | `"None"` | Flick stick: snap mode. `"None"`, `"Forward"`, `"Half"`, `"Four"`, `"Sixths"`, `"Eight"`. Stored as a string, not a serialized enum, so the value set stays append-only. |
| `ParamFlickSnapStrength` | `double` | `1.0` | Flick stick: snap lerp strength 0..1. `1.0` = full snap. |
| `ParamFlickDeadzoneAngle` | `double` | `0` | Flick stick: forward angle deadzone in degrees. A flick angle within this of dead-ahead reads as 0°. |
| `ParamFlickSmooth` | `double` | `-1` | Flick stick: rotation-smoothing threshold in radians per tick. Negative (default) = automatic tiered window, `0` = no smoothing, positive = manual lower threshold (upper = 2×). |
| `ParamFlickOnEngage` | `bool` | `false` | Flick stick: arm behavior when evaluation (re)starts with the stick already past the threshold (the shift-layer engage case). `false` arms at the current angle and tracks rotation without firing. `true` fires the flick immediately (JoyShockMapper's behavior, Steam's "Allow Flick on Awake" ON). |
| `ParamFlickRotationOffsetDeg` | `double` | `0` | Flick stick: constant angular offset applied to the whole input map (Steam's flickstick `rotation`), so the offset lands on the flick angle before snapping. Rim-rotation deltas are invariant under it. |
| `ParamPointerCenter` | `double` | `0.5` | (#9, v4.1) Absolute pointer region: center along this source's screen axis, normalized 0..1 (`0.5` = screen center). Only read by the `"Touchpad N Pointer ..."` family. Each source drives one axis, so one center + one extent per source. Carries Steam's `mouse_region` geometry through the Workshop translator. |
| `ParamPointerExtent` | `double` | `1.0` | Absolute pointer region: extent along the axis as a fraction of the full axis (`1.0` = the whole screen, `0.1` = a minimap-sized band). The tuned pad position scales by this around the region center, then clamps to the screen. |
| `ParamCurveExponent` | `double` | `0` | Sign-preserving output shaping: magnitude maps \|x\| to \|x\|^e, sign carried through unchanged. `0` (default) and `1` mean off. The engine's named presets are e = 0.5 (Relaxed), 1.5 (Wide), 2 (Aggressive), 2.5 (ExtraWide). Applied only in the generic bipolar tail of `SourceCoercion.ReadAsBipolar`, after `Sensitivity`. |
| `ParamRangeOuter` | `double` | `0` | Outer range as a 0..1 fraction of full deflection (Steam's `deadzone_outer_radius` / 32767). Output magnitude rescales so full deflection is reached AT this radius. `0` = off. Applied before `ParamCurveExponent`, or consumed by `ParamStickDeadZoneShape` when that is set. |
| `ParamAntiDeadzone` | `double` | `0` | Output anti-deadzone floor as a 0..1 fraction (Steam's `anti_deadzone` / 32767): a non-zero shaped magnitude remaps to floor + (1 - floor) * mag. Applied after the exponent. `0` = off. |
| `ParamStickDeadZoneShape` | `int` | `0` | Stick-read deadzone geometry (Steam's `deadzone_shape`). `0` = off. `1` = axial, `ParamStickDeadZoneInner` and `ParamRangeOuter` rescale this axis by its own magnitude (Steam Cross / Square). `2` = radial, the rescale factor comes from the stick PAIR magnitude (Steam Circle). **Trap:** this coding is per-source only. The slot-level `DeadZoneShape` enum codes Axial = 0 / Radial = 1 / ScaledRadial = 2, so `1` means opposite things in the two channels. Never copy one into the other. |
| `ParamStickDeadZoneInner` | `double` | `0` | Inner radius for `ParamStickDeadZoneShape` as a 0..1 fraction (Steam's `deadzone_inner_radius` / 32767). Its own field on purpose: `DeadZone` defaults to 50 as the BUTTON coercion's sentinel, so reading it as an analog inner radius would put a silent 50 percent hole in every unauthored source. |
| `ParamAccel` | `double` | `0` | Rate-dependent gain on the mouse modes (Steam's `acceleration`): the touchpad delta scales by 1 + accel * \|v\|. `0` = off. |
| `ParamTravelCounts` | `double` | `2000` | (6.1.0, #600) Mouse Travel family (`"Mouse Travel X"` / `"Mouse Travel Y"`, `"Wheel Travel"`, `"Wheel Travel Sideways"`, and an axis marked `ParamAxisRelative`): Travel to Full Lock, the counts from center to full lock, 100 to 50000. A stored value at or under 0 reads as 2000 (`EffectiveTravelCounts`). |
| `ParamTravelCentering` | `string` | `"Off"` | Mouse Travel: what brings the wheel back. `"Off"` holds it where the hand left it, `"Spring"` returns it over `ParamTravelReturnTime`, `"Telemetry"` returns it as a car's front tires would at the game's speed and grip, `"GameForce"` lets the force a game sends the slot's virtual wheel turn it. A string so the set only grows. An unknown value reads as Off. |
| `ParamTravelReturnTime` | `double` | `0.75` | Mouse Travel: Return Time in seconds, 0 to 5, how long Spring takes to bring a let-go wheel 95% of the way back, and Telemetry at 100 km/h on a dry road. `0` centers at once. |
| `ParamTravelSteer` | `string` | `"Always"` | Mouse Travel, Mouse Speed and Mouse Position: when the mouse steers. `"Always"`, `"HeldCenter"` (only while the gate's input is held, back to center on release), `"HeldStay"` (only while held, the wheel stays where it was let go), `"Toggle"` (each press of the gate's input turns steering on or off), and `"Held"`, the While Held an earlier build wrote, which reads as HeldCenter or HeldStay by the source's Centering (`EffectiveMouseSteer`). The input it waits on is the source's `GateDescriptor`. With no gate picked the mouse always steers. |
| `ParamTravelSteerDeviceGuid` | `string` | `null` | The device the Steer input is read on: a keyboard for a key, another pad for its button, `""` for any device on the slot. `null`, the form earlier builds wrote, reads it on the source's own device. Written only when not null. |
| `ParamTravelSmoothingMs` | `double` | `0` | Mouse Travel, Mouse Speed and Mouse Position: the time constant in milliseconds the output follows with, 0 to 100, for a mouse that reports unevenly. `0` is off. |
| `ParamTravelLockAtSpeed` | `double` | `100` | Mouse Travel: Lock at Speed, the percent of the lock left at 200 km/h, 20 to 100. `100` leaves the lock alone at every speed. |
| `ParamMouseSpeedSensitivity` | `double` | `1.0` | (6.1.0, #600) Mouse Speed (a mouse's Axis 0 and 1): how much of the stick a speed gives, 0.1 to 10. `1` reaches the whole stick at 16,000 counts a second. |
| `ParamMouseBackToCenter` | `double` | `0` | Mouse Speed: Back to Center in seconds, 0 to 2. Once the mouse slows or stops, the stick falls back no faster than this time constant. `0` lets it fall back with the speed. |
| `ParamMousePositionAnchor` | `bool` | `false` | Mouse Position: Start Where Steering Began. With a Steer input, the stick measures from where the pointer was when steering began. Off, it measures from the center of the pointer's monitor. Written only when on. |
| `ParamAxisRelative` | `bool` | `false` | (6.1.0, #600) The axis moves relatively: a trackball's or spinner's axis on a device that is no mouse, reporting how far it turned as a running total. Set, the source holds a position as Mouse Travel does and takes the travel settings. SDL gives no such flag, so the user sets it. Written only when on. |
| `GateDescriptor` | `string` | `""` | Per-source AND companion: the source contributes only while this second descriptor reads true on the same device, evaluated through the chord-second-leg button read. Carries Steam's `requires_click` D-pad gate without spending the row-level combine. Empty = ungated. |
| `Gate2Descriptor` | `string` | `""` | Second AND companion, for a host whose primary gate slot is already spent. Both gates must hold. Empty = no second gate. |
| `NoInherit` | `bool` | `false` | Reserved for per-source fall-through suppression. Current evaluator uses `MappingRow.NoInherit` at row granularity. |

Each `ParamTravel*` and `ParamMouse*` field is left out of the file while it holds its default, so a source that reads another input saves as it did before the mouse families existed, and a file from before them loads with the defaults.

### ShiftActivator

**File:** `PadForge.Engine/Data/ShiftActivator.cs`

Every field is an `[XmlAttribute]` (no child elements).

| Member | Type | Default | Description |
|---|---|---|---|
| `LayerName` | `string` | `""` | Display label on the tab and engaged-layer flyout. |
| `LayerMask` | `string` | `"Shift"` | Stable identifier rows tag against (`MappingRow.LayerMask` matches this). |
| `Kind` | `string` | `"Button"` | Activator kind. `"Button"`, `"Chord"`, or `"Axis"`. |
| `Mode` | `string` | `"Hold"` | Activation mode. `"Hold"`, `"Toggle"`, `"Sticky"`, `"Cycle"`, `"Custom"`. |
| `DeviceGuid` / `Descriptor` | `string` / `string` | `""` / `""` | The input that engages the layer. Same DeviceGuid + descriptor split as `MappingSource`. Cross-device activation works because the device-guid lives on the activator, not on the slot. |
| `ChordSecondDeviceGuid` / `ChordSecondDescriptor` | `string` / `string` | `""` / `""` | Chord kind: second input. Empty for Button / Axis kinds. |
| `AxisThreshold` | `double` | `0.5` | Axis kind: \|deflection\| past this engages the layer (normalized -1..1 absolute value). On a trigger, a slider and an axis with `AxisRest` it is the travel from the rest, 0 to 1. |
| `AxisRest` | `int` | `0` | Axis kind: the end of its range that the axis rests at, `-1` the low one, `1` the high one, `0` neither. Nothing says where a pedal or a throttle rests, so the layer's window stores the end the axis stands at on Save, within a tenth of its range (`InputManager.EndAxisRestsAt`). A file from before 7.0.0 has no value and reads as `0`. Not read with `AxisHalf`. |
| `AxisHalf` | `bool` | `false` | Axis kind half selector. `false` keeps the direction-blind \|axis\| >= threshold test. `true` engages on ONE signed direction, with `AxisInvert` picking which, so a stick wedge or a signed gyro rate drives a layer without its opposite direction also firing. |
| `AxisInvert` | `bool` | `false` | Half selector for `AxisHalf`: `false` = positive direction (axis >= threshold), `true` = negative (axis <= -threshold). |
| `GateDescriptor` | `string` | `""` | Axis-kind AND companion: a button-class descriptor that must also be held for the wedge to engage, read against the activator's own device. The activator-lane twin of `MappingSource.GateDescriptor`. Ignored by the Button and Chord kinds. |
| `Gate2Descriptor` | `string` | `""` | A third input that must also be held, on every kind, read against the activator's own device. It lets a layer or mode shift share a chord built on a gated wedge. Empty = no third leg. |
| `Gate3Descriptor` | `string` | `""` | (7.1.0) A fourth input that must also be held, on every kind, read as `Gate2Descriptor` is. An imported profile can open a layer with four inputs held at once, and one direction of a touchpad's diagonal is two of the four. Empty = no fourth leg. |
| `HostLayerMask` | `string` | `""` | (#370 follow-up) The activator's input counts only while this layer is engaged on the slot, sampled when the input goes down and held for the whole press. Empty = any layer, `"Base"` = only on the base layer. One physical button can carry a different activator per engaged layer. A mask the slot no longer declares leaves the activator inert. |
| `DoublePressMs` | `int` | `0` | (4.1.0) When > 0, the activator's input only counts as engaged during the SECOND press of a press-release-press pair landing within this window (Steam's `double_tap_time`, Valve's shipped default 442). Every mode sees the gated read. `0` = plain read. |
| `FireOnRelease` | `bool` | `false` | (4.1.0) The edge modes (Toggle / Custom / Cycle / Sticky) fire when the input is let GO instead of on the press. `DelayMs` gates the press that ARMS the release, so a delay-gated activator reads "long-press, then let go". Ignored by Hold. |
| `ReleaseDelayMs` | `int` | `0` | (4.1.0) Hold-mode release linger (Steam's activator `delay_end`): the layer stays engaged this many ms past the input's release, and a re-press inside the window cancels the pending disengage. Other modes ignore it, because their disengage is press-driven. |
| `Color` | `string` | `""` | Tab and flyout tint. `#AARRGGBB` hex. Empty = no color. |
| `Icon` | `string` | `""` | Emoji / single-grapheme glyph on the engaged-layer flyout. Empty falls back to ⇧. |
| `DelayMs` | `int` | `0` | Debounce. Milliseconds the activator must stay engaged before the layer change fires. |
| `PostponeMapping` | `bool` | `false` | When true, the activator input also fires its own row alongside the layer change. When false (default), the input is consumed by the layer transition. |
| `InheritUnmapped` | `bool` | `false` | When true, layer overlays Base (targets without a row fall through to Base). When false, layer replaces Base (targets without a row output zero). |
| `CycleLayers` | `string` | `""` | Cycle-mode pipe-separated layer-mask list (e.g. `"Shift1\|Shift2\|Shift3"`). `Descriptor` steps forward, `CyclePrevDescriptor` steps back. |
| `CyclePrevDeviceGuid` | `string` | `""` | (#119) Cycle-mode Previous button device. Cross-device allowed. Empty = no Previous button. |
| `CyclePrevDescriptor` | `string` | `""` | (#119) Cycle-mode Previous button input descriptor. |
| `CycleWrap` | `bool` | `true` | (#119) When true, stepping past an end wraps to the other end. When false, the cursor clamps. |
| `CycleIncludeBase` | `bool` | `false` | (#119) When true, unshifted Base is a stop in the rotation. When false, Base is only the resting state before the first press. |
| `JumpToLayer` | `string` | `""` | Custom-mode jump-target layer mask. |
| `AutoCancelMs` | `int` | `0` | (v4, #206) Toggle mode only. While engaged, if none of the layer's own mapped inputs is active for this many ms, the toggle disengages by itself. `0` = never. The timer starts at engage and re-arms on layer-input activity. Not offered for Sticky/Latch. |
| `Flyout` | `string` | `""` | (6.0.0, #581) How long the Shift Layer Flyout shows this layer: `""` for the default (`LayerFlyout.Stay`, the flyout stays while the layer is on), `"Brief"` (the window's own timer takes it away) or `"Off"` (no flyout, and Base shows none when the layer ends). Read through `LayerFlyout.OfLayer`, where a value this build does not know reads as the default. Display only. When several activators name one layer, the first speaks for it, as with `LayerName`, `Color` and `Icon`. |

### MappingSetMigrator

**File:** `PadForge.Engine/Data/MappingSetMigrator.cs`

Converts pre-3.2 per-device button/axis dictionaries (still on `PadSetting`) into v3.2 `MappingSet` instances on load. Idempotent. Triggers only when `<SlotMappingSets>` is empty for a slot.

---

## AppSettingsData

**File:** `PadForge.App/Services/SettingsService.cs` (top-level class co-located in the service file)

Application-level settings stored as a single `<AppSettings>` element.

### Complete Property Reference

| Property | Type | XML Serialization | Default | Description |
|---|---|---|---|---|
| `AutoStartEngine` | `bool` | `[XmlElement]` | `true` | Auto-start engine on launch |
| `MinimizeToTray` | `bool` | `[XmlElement]` | `false` | Minimize to tray instead of taskbar |
| `CloseToTray` | `bool` | `[XmlElement]` | `false` | The Window card's **Close to System Tray**. The close button hides the window to the tray and leaves the engine running. |
| `AlwaysShowTrayIcon` | `bool` | `[XmlElement]` | `false` | (#439) The Window card's **Always Show in System Tray**. Keeps the tray icon up while the window is open. |
| `CheckForUpdatesAutomatically` | `bool` | `[XmlElement]` | `true` | (v4.5.3, #457) The Updates card's **Check for Updates Automatically**. See [Updates Internals](updates-internals.md). |
| `InstallUpdatesAutomatically` | `bool` | `[XmlElement]` | `false` | (v4.5.3, #457) **Install Updates Automatically**: stage a found update in the background and install it at the next launch. |
| `IncludePreReleaseUpdates` | `bool` | `[XmlElement]` | `false` | (v4.5.3, #457) **Include Pre-Releases**: offer the rolling dev build. `UpdateService.ReadUpdatePreferences` reads these three elements straight from `PadForge.xml` at startup, before the settings service loads, and a missing element takes the default shown here. |
| `BatteryNotifyEnabled` | `bool` | `[XmlElement]` | `true` | (v4.3, #293) Low-battery notification: edge-triggered balloon plus status line. |
| `BatteryNotifyThreshold` | `int` | `[XmlElement]` | `15` | (v4.3, #293) Percent at or below which the notification fires. |
| `BatteryNotifyVibrate` | `bool` | `[XmlElement]` | `false` | (v4.3, #293) Also buzz the device when the notification fires. |
| `AssignOfferNewDevice` | `bool` | `[XmlElement]` | `true` | (v4.4) Offer a never-seen device to the open virtual controller when it connects. |
| `AssignOfferEmptySlot` | `bool` | `[XmlElement]` | `true` | (v4.4) Offer any connecting device when the open virtual controller has nothing assigned. |
| `AssignOfferHome` | `bool` | `[XmlElement]` | `true` | (6.0.0, #574) The Assignment Prompts card's **Offer New Devices on Home**: Home offers a device PadForge has just met a virtual controller of its own. On for a file from before it. |
| `BatteryNotifyRepeatMinutes` | `int` | `[XmlElement]` | `0` | **Repeat the Notice Every**: minutes between repeats of the low-battery notice. `0` = never. |
| `BatteryNotifyFull` | `bool` | `[XmlElement]` | `false` | **Notify When Fully Charged**. |
| `StartMinimized` | `bool` | `[XmlElement]` | `false` | Start minimized |
| `DiagnosticsLoggingEnabled` | `bool` | `[XmlElement]` | `false` | (v4.3, #303) Persistent mirror of the engine event ring to `diagnostics.log` beside the exe, for auto-started sessions where a launch flag cannot help. |
| `StartAtLogin` | `bool` | `[XmlElement]` | `false` | Register as startup app |
| `EnablePollingOnFocusLoss` | `bool` | `[XmlElement]` | `true` | Continue polling on focus loss |
| `PollingRateHz` | `int` | `[XmlElement]` | `0` | (6.0.0) The Settings page's **Polling Rate (Unless a Profile Overrides It)**: how many times a second the engine reads the devices and updates the virtual controllers, 60 to 10000 (`InputManager.MinPollingRateHz` / `MaxPollingRateHz`). `0`, in a file that holds none, loads as `InputManager.DefaultPollingRateHz` (1000) and owes this PC a pick, which the engine measures at its next start. `PollingRates.Resolve` holds the live rate to the range. |
| `PollingRatePickHz` | `int` | `[XmlElement]` | `0` | (6.1.0) The rate picked for this PC (`PollingRateLevels.Pick`). `0` = no pick. Written only with a pick, as are the five fields below it. |
| `PollingRatePickPassMicroseconds` / `PollingRatePickProcessors` / `PollingRatePickDate` / `PollingRatePickAutomatic` / `PollingRatePickProcessor` | `double` / `int` / `string` / `bool` / `string` | `[XmlElement]` | `0` / `0` / `null` / `false` / `null` | (6.1.0) The pick's record: what one pass with its wake cost in microseconds, the PC's logical processors, the day as `yyyy-MM-dd`, whether PadForge made the pick on its own because the PC owed one (where Pick again did not), and the processor's model as Windows names it. A pick made on another PC (a PadForge folder copied here) is not shown, and while the rate is still that pick's and never chosen, the load reads the file as one with no saved rate. |
| `PollingRateChosen` | `bool` | `[XmlElement]` | `false` | (6.1.0) The user chose the rate, in the Settings page's list or its custom box, since PadForge last picked or reset it. A copy of the file moved to another PC keeps a chosen rate. Written only when true. |
| `LegacyPollingIntervalMs` | `int` | `[XmlElement("PollingRateMs")]`, read only | `0` | (6.0.0) The interval of a file saved before PadForge 6, 1 to 16 ms. `MigrateLegacySchema` turns it into `PollingRateHz` with `PollingRates.FromIntervalMs` (1000 / ms to the nearest hertz, a half going up, so 1 ms is 1000 Hz and 16 ms is 63 Hz) when the file holds no rate, then zeroes it. `[DefaultValue(0)]` keeps the zero out of the file, so the old element is never written again. See [Polling Interval to Rate](#polling-interval-to-rate-600). |
| `HmInactivityDestroyTimeoutSeconds` | `int` | `[XmlElement]` | `60` | (v3.0) Seconds an HM VC waits for mapped devices to come back online before tearing itself down. `0` disables. |
| `ThemeIndex` | `int` | `[XmlElement]` | `0` | PadForge's own look: `0` System, `1` Light, `2` Dark. In force while `ThemeId` is absent. |
| `ThemeId` | `string` | `[XmlElement]` | `null` | (#591) The picked theme: a starter's or a listed theme file's id. Absent for PadForge's own look. See [Themes Internals](themes-internals.md). |
| `ThemeFiles` | `ThemeFileData[]` | `[XmlArray("ThemeFiles")][XmlArrayItem("Theme")]` | `null` | (#591) The listed theme files: the name each last gave and its stored path, exe-relative when the file is in the application directory, as a sound package's is. |
| `Language` | `string` | `[XmlElement]` | `""` | Language code (`"en"`, `"fr"`, `"ja"`). Empty = system default. |
| `EnableAutoProfileSwitching` | `bool` | `[XmlElement]` | `false` | Foreground-based auto profile switching |
| `EnableAutomation` | `bool` | `[XmlElement]` | `false` | (6.1.0, #600) Automation's switch: outside programs reach PadForge through its pipes. A file from before it reads false unless it held the old External Control switch on. The held-profile pin is runtime only and never written. See [External Control Internals](external-control-internals.md) and [Automation](../features/automation.md). |
| `AutomationLevel` | `int` | `[XmlElement]` | `0` | (6.1.0, #600) What a program may do while Automation is on, as the number of `Automation.AutomationLevel`: `0` Commands, `1` Read, `2` Send Inputs, `3` Change Settings. A number no level has reads as 0. |
| `LegacyEnableExternalControl` | `bool` | `[XmlElement("EnableExternalControl")]`, read only | `false` | (v4.4, #366) The External Control switch as files before #600 saved it. `MigrateLegacySchema` turns a true value into Automation on at Commands, which allows what the old switch allowed, and clears it. `ShouldSerializeLegacyEnableExternalControl` returns false, so it is never written again. |
| `AllowedPrograms` | `AllowedProgramData[]` | `[XmlArray("AllowedPrograms")][XmlArrayItem("Program")]` | `null` | (6.1.0, #600) The programs the user allowed to work with PadForge at Read or above: each one's key, name, path, script, signer and level. Written only when the list holds one. |
| `WebAccess` | `WebAccessData` | `[XmlElement("WebAccess")]` | `null` | (6.1.0, #600) Reach PadForge From the Web: its switch, the tunnel picked, a pasted address, the loopback port, and the web assistants allowed, with their tokens as SHA-256 hashes only. Written only while it holds something. See [Assistants](../features/assistants.md). |
| `AnswerDevices` | `AnswerDeviceData[]` | `[XmlArray("AnswerDevices")][XmlArrayItem("Device")]` | `null` | (6.1.0, #600) The devices paired to answer PadForge's questions, each with its key as a SHA-256 hash only. Written only when the list holds one. |
| `EnableRemotePlay` | `bool` | `[XmlElement]` | `false` | Remote Play's switch: devices may ask to watch this PC. Machine-scoped, never in `ProfileData`, so no profile opens this PC's screen to others. See [Remote Play](../features/remote-play.md). |
| `RemotePlayNewController` | `bool` | `[XmlElement]` | `true` | **Automatic Virtual Controller**: a controller of a device that watches gets a new virtual controller of the type Xbox (`DefaultXboxProfileId`, `xbox-series-xs-bt`), unless one uses it already. Machine-scoped. |
| `RemotePlayMute` | `bool` | `[XmlElement]` | `false` | **Mute This PC While Streaming**. Machine-scoped. |
| `RemotePlayMutedOutputs` | `string[]` | `[XmlElement("RemotePlayMutedOutput")]` | `null` | The Windows IDs of the outputs PadForge has muted for that, one element each, written only while there is one. The file has an output before it is muted, so the next start turns its sound on again after a crash. Resetting the setting leaves the list alone. |
| `RemotePlayDevices` | `RemotePlayDeviceData[]` | `[XmlArray("RemotePlayDevices")][XmlArrayItem("Device")]` | `null` | The devices Remote Play knows: the ones the user allowed and the ones turned away for good. Written only when the list holds one. See [RemotePlayDeviceData](#remoteplaydevicedata). |
| `RemotePlayPausedUntil` | `DateTime` | `[XmlElement]` | unset | The end of Remote Play's pause in UTC, so a pause holds through a restart. Written only during one. |
| `RemotePlayPcs` | `WatchData[]` | `[XmlArray("RemotePlayPcs")][XmlArrayItem("Pc")]` | `null` | The paired PCs that were watched in a window here. Written only when the list holds one. See [WatchData](#watchdata). |
| `EnablePlugins` | `bool` | `[XmlElement]` | `false` | (6.1.0, #600) The Plugins extra's switch: PadForge runs the plugins the user approved. See [Plugins](../features/plugins.md). |
| `Plugins` | `PluginData[]` | `[XmlArray("Plugins")][XmlArrayItem("Plugin")]` | `null` | (6.1.0, #600) The plugins the user added, in the order added: each one's file, the name its devices' identity is made from, the name it gave, the SHA-256 the user approved, and its switch. Written only when the list holds one. |
| `TestControllerOn` / `TestControllerValues` | `bool` / `PluginValueData[]` | `[XmlElement]` / `[XmlArray("TestControllerValues")][XmlArrayItem("Value")]` | `false` / `null` | (6.1.0, #600) The built-in Test Controller's switch, and its settings that differ from their defaults, kept as a plugin's are. Each written only when it holds something. |
| `ReplayOn` / `ReplayRepeat` | `bool` | `[XmlElement]` | `false` | (6.1.0, #600) The built-in Replay's switch, and whether it starts its recording again at the end. The recording it plays is picked in each session and never saved. Each written only when true. |
| `ProblemRecordingKeepLastMinute` | `bool` | `[XmlElement]` | `false` | (6.1.0, #600) Keep the Last 60 Seconds: the problem recorder holds the last minute in memory for Save the Last 60 Seconds. Written only while on. See [Problem Recorder](../features/problem-recorder.md). |
| `ProblemRecordingHideTypedKeys` | `bool` | `[XmlElement]` | `false` | (6.1.0, #600) Write Typed Letters and Numbers as One Key: a problem recording writes a keyboard's letter and number keys that no mapping, macro or other setting reads as one key (`ProblemRecorder.MaskTypedKeys`). Written only while on. |
| `ProblemRecordingLeaveOut` | `int` | `[XmlElement]` | `0` | (6.1.0, #600) What to Record: the parts of a problem recording the user leaves out, as `RecordingParts` bits. Written only when some part is left out. |
| `ProblemRecordingSaveFolder` | `string` | `[XmlElement]` | `null` | (6.1.0, #600) Where the review's Save… last wrote a recording, offered next time. Written only once a recording was saved. |
| `ActiveProfileId` | `string` | `[XmlElement]` | `null` | Active named profile ID (null = default) |
| `SlotControllerTypes` | `int[]` | `[XmlArray][XmlArrayItem("Type")]` | `null` | Per-slot `VirtualControllerType` (0=Xbox, 1=PlayStation, 2=Extended, 3=Midi, 4=KeyboardMouse, 5=Nintendo, 6=Vr). Numeric values preserved from v2 so existing files load. Only created slots load a type. Uncreated slots keep the Xbox default so stale values cannot leak. |
| `SlotSoundVolumes` | `int[]` | `[XmlArray("SlotSoundVolumes")][XmlArrayItem("Volume")]` | `null` | (#83) Per-slot master volume for macro sounds (0–100). |
| `SlotProfileIds` | `string[]` | `[XmlArray][XmlArrayItem("Id")]` | `null` | (v3.0) Per-slot HIDMaestro profile slug. Empty string falls back to a category default. |
| `SlotModel3DAppearances` | `string[]` | `[XmlArray][XmlArrayItem("Appearance")]` | `null` | Per-slot 3D preview appearance, written for created slots. Null on older files, whose appearance `SlotAppearancePersistence.ResolveApp` rebuilds from the legacy `PadSetting.Model3DAppearances` maps. |
| `SlotCreated` | `bool[]` | `[XmlArray][XmlArrayItem("Created")]` | `null` | Which slots are created |
| `SlotEnabled` | `bool[]` | `[XmlArray][XmlArrayItem("Enabled")]` | `null` | Which slots are enabled |
| `XboxSlotOrder` | `int[]` | `[XmlArray("MicrosoftSlotOrder")][XmlArrayItem("PadIndex")]` | `null` | (v3.1) Visual order for Xbox-family slots. XML name kept as `MicrosoftSlotOrder` for v2 back-compat. |
| `PlayStationSlotOrder` / `NintendoSlotOrder` / `ExtendedSlotOrder` / `KeyboardMouseSlotOrder` / `MidiSlotOrder` / `VrSlotOrder` | `int[]` | `[XmlArray][XmlArrayItem("PadIndex")]` | `null` | (v3.1. Nintendo added in 4.1.0, Vr in 4.2.0.) Per-group visual order. |
| `EnableDsuMotionServer` | `bool` | `[XmlElement]` | `false` | DSU/Cemuhook motion server |
| `DsuMotionServerPort` | `int` | `[XmlElement]` | `26760` | DSU server port |
| `EnableGameModServer` | `bool` | `[XmlElement]` | `false` | (#529) The server for DSX game mods |
| `GameModServerPort` | `int` | `[XmlElement]` | `6969` | (#529) Game mod server port. A stored value outside 1024-65535 loads as 6969 |
| `GameModDsxStandIn` | `bool` | `[XmlElement]` | `false` | (#529) Run the DSX.exe stand-in while the game mod server listens |
| `EnableGameTelemetry` | `bool` | `[XmlElement]` | `false` | (#531) The Game Telemetry row and its listener |
| `GameTelemetryPort` | `int` | `[XmlElement]` | `20777` | (#531) The UDP port games send to. A stored value outside 1024-65535 keeps the current port |
| `GameTelemetryFormat` | `GameTelemetryFormat` | `[XmlElement]` | `Auto` | (#531) The game picked, or `Auto`, by name. Append-only. `Custom` reads `GameTelemetryCustomFormat` |
| `GameTelemetryCustomFormat` | `string` | `[XmlElement]` | `""` | (#531) The custom format read while the game is `Custom`. A name no format carries loads as `Auto` |
| `GameTelemetryForwardPort` | `int` | `[XmlElement]` | `0` | (#531) The port every packet is copied to on 127.0.0.1, `0` for none |
| `GameTelemetryFullSpeed` | `int` | `[XmlElement]` | `300` | (#531) The speed, km/h, that moves the Speed axis all the way. 10-1000 |
| `GameTelemetryFormats` | `List<CustomTelemetryFormat>` | `[XmlArray][XmlArrayItem("Format")]` | empty | (#531) The custom formats, one list for every profile. Each `Format` carries `Name`, `Kind`, `Length`, `Key`, `BigEndian`, `UseGearValues`, `GearReverse` and `GearNeutral` as attributes and one `Field` per field (`Target`, `Name`, `Offset`, `Axis`, `Type`, `Key`, `Scale`, `Min`, `Max`). `Axis` is a variable's slot on the row, counted after the standard axes, and is written only for a variable that has one. A file without it gives the variables their slots in first-use order. A format that repeats an earlier one's name, ignoring case, is dropped on load. A non-finite number leaves the default |
| `EnableWebController` | `bool` | `[XmlElement]` | `false` | Embedded web controller server |
| `WebControllerPort` | `int` | `[XmlElement]` | `8080` | Web controller port. Remote Play has the same one, TCP for its page and UDP for the picture |
| `DefaultProfileWebControllerPort` | `int` | `[XmlElement]` | `0` | The Default profile's own web controller port while Remote Play keeps the web address at another one. Written only while the two differ and the Default profile is in use. A load with Remote Play off makes it the web address's port |
| `EnableWebControllerPlainHttp` | `bool` | `[XmlElement]` | `false` | Also serve the web controller over plain HTTP on its own port, behind the access code. Machine-scoped, never in `ProfileData`, so a profile switch never opens or closes a port |
| `WebControllerPlainHttpPort` | `int` | `[XmlElement]` | `8081` | The plain address's port. A stored value outside 1024-65535 loads as 8081 |
| `WebControllerPlainHttpLocalOnly` | `bool` | `[XmlElement]` | `false` | Admit only loopback peers on the plain address, and remove its firewall rule |
| `WebControllerAccessCodeProtected` | `string` | `[XmlElement]` | `null` | The plain address's access code, DPAPI-encrypted with machine scope by `WebControllerAccess.ProtectForStorage`, the protection Remote Link's Secure mode gives its private key. Missing, damaged, or written on another PC, it reads as null, the view model keeps a freshly generated code, and the load marks the file dirty so that code is saved |
| `EnableChromaLightbar` | `bool` | `[XmlElement]`, read only | `false` | (v4.4, #373) The retired Razer Chroma lightbar mirror switch, the global leg. Read once at load by `PeripheralSwitchMigration` (#494), and `ShouldSerializeEnableChromaLightbar` returns false, so it is never written again (`SettingsService.cs` line 8490). |
| `EnableSensaHaptics` | `bool` | `[XmlElement]`, read only | `false` | (v4.4, #374) The retired Razer Sensa switch, the global leg. Read once the same way (`SettingsService.cs` line 8498). |
| `EnableLightsyncLightbar` | `bool` | `[XmlElement]`, read only | `false` | (v4.4, #382) The retired Logitech LIGHTSYNC lightbar mirror switch, the global leg. Read once the same way (`SettingsService.cs` line 8506). |
| `HeadTrackingEnabled` | `bool` | `[XmlElement]` | `false` | (v4.4, #355) The OpenTrack UDP input, the global leg. A file without `HeadTrackingIndependentInputs` reads it as the old master switch over UDP and FreeTrack. Per-profile leg: `ProfileData.EnableHeadTracking`. The Head Tracker device row exists while any of the three inputs is on. |
| `HeadTrackingIndependentInputs` | `bool` | `[XmlElement]` | `false` | Marks a file saved after the inputs split. Every save writes `true`. On a file without it, load keeps FreeTrack on only when `HeadTrackingEnabled` and `HeadTrackingFreeTrack` were both on. |
| `HeadTrackingUdpPort` | `int` | `[XmlElement]` | `4242` | (v4.4, #355) UDP port OpenTrack's "UDP over network" output sends to. Global only. |
| `HeadTrackingFreeTrack` | `bool` | `[XmlElement]` | `true` | (v4.4, #355) The FreeTrack 2.0 shared-memory input, independent of UDP. Per-profile leg: `ProfileData.EnableHeadTrackingFreeTrack`. |
| `HeadTrackingOpenXr` | `bool` | `[XmlElement]` | `false` | (#403) Read the headset through an OpenXR runtime, independent of the other two inputs. Global only. |
| `HeadTrackingOpenXrRuntime` | `string` | `[XmlElement]` | `""` | Manifest of the OpenXR runtime `HeadTrackingOpenXr` reads. Empty = the machine's default runtime. |
| `HeadTrackingAxisRanges` | `int[]` | `[XmlElement]` (one element per axis) | `null` | (#403) Per-axis ranges in yaw, pitch, roll, X, Y, Z order. `0` = the axis follows its family range below. |
| `HeadTrackingRotationRange` | `int` | `[XmlElement]` | `90` | (v4.4, #355) Degrees of head rotation at full deflection for every rotation axis without its own range, 1–180. Global only. |
| `HeadTrackingTranslationRange` | `int` | `[XmlElement]` | `30` | (v4.4, #355) Centimeters of head travel at full deflection for every translation axis without its own range, 1–500. Global only. |
| `WebCustomLayoutsJson` | `string` | `[XmlElement]` | `"[]"` | (v4.3, #296) Custom web-controller layouts built in the browser, as one JSON array. Machine-scoped by design: a custom pad is this machine's hardware definition, not profile content, so it rides here and never in `ProfileData`. `WebCustomLayoutStore` validates it on load and on every mutation, and takes no new layout while it holds 64 (`Most`). |
| `EnableTouchpadOverlay` | `bool` | `[XmlElement]` | `false` | (v3.2) On-screen touchpad overlay window |
| `EnableTouchController` | `bool` | `[XmlElement]` | `false` | (6.1.0, #599) **Show Touch Controller**, as the profile in force at the save had it. Off in a file from before it. Per-profile leg: `ProfileData.EnableTouchController`. See [Touch Controller](../features/touch-controller.md). |
| `TouchControllerPadId` | `string` | `[XmlElement]` | `""` | (6.1.0, #599) The store id of the **Pad Shown**, as the profile in force at the save had it. Empty for none chosen, the way a file from before it reads. Written only when a pad is chosen. Per-profile leg: `ProfileData.TouchControllerPadId`. |
| `TouchController` | `TouchControllerData` | `[XmlElement]` | `null` | (6.1.0, #599) The Touch Controller's app-wide settings and every pad built for it. Null in a file from before it, which reads as the defaults and no pads. See [TouchControllerData](#touchcontrollerdata-610). |
| `EnableMenuOverlay` | `bool` | `[XmlElement]` | `true` | (v4.1, #9) Radial / touch menu overlay window. Default on. Menus still hover and commit blind when disabled. |
| `EnableShiftLayerFlyout` | `bool` | `[XmlElement]` | `true` | (v4.2) Whether the shift-layer flyout appears while a slot is on a non-Base layer. Display only. The layer still engages when off. |
| `EnableProfileOverlay` | `bool` | `[XmlElement]` | `true` | (v4.2) Whether the profile-switch overlay appears on a profile change. The switch still happens when off. |
| `EnableDeviceDisconnectedOverlay` | `bool` | `[XmlElement("EnableDeviceDisconnectedNote")]` | `false` | (#600) Whether the flyout names a mapped device when it disconnects. Saved under the name files have held since #600. |
| `EnableDeviceConnectedOverlay` | `bool` | `[XmlElement("EnableDeviceConnectedNote")]` | `false` | (#600) Whether the flyout names a mapped device when it connects, and since #623 the virtual controllers it drives. Saved under its #600 name. |
| `EnableControllersOverlay` | `bool` | `[XmlElement("EnableControllersNote")]` | `true` | (#600) Whether the flyout says the virtual controllers just turned on or off. `EnableControllersOverlaySpecified` records whether the file held it. A file without it takes it from the other overlays in `MigrateLegacySchema`: on only when one of them was on. Saved under its #600 name. |
| `EnableUnmappedDeviceOverlay` | `bool` | `[XmlElement]` | `false` | (#623) Whether the flyout names a device no virtual controller uses when it connects. |
| `UnmappedDeviceOverlayKinds` | `int` | `[XmlElement]` | `7` | (#623) The kinds the Unmapped Device Overlay names, a bit per Devices page group: Gamepad 1, Joystick 2, Wheel 4, Keyboard 8, Mouse 16, Other 32. A file without it reads 7. 0 is kept as a choice. |
| `OverlayDurationSeconds` | `int` | `[XmlElement]` | `2` | (#623) How long the profile, controller and device overlays stay, 1 to 10 once the view model clamps it. A file without it reads 2, the time the overlays always took. |
| `OverlayOutput` | `int` | `[XmlElement]` | `0` | (#623) Where the overlays show, as the number of `OverlayOutput`: 0 PadForge's window, 1 RivaTuner Statistics Server, 2 both. Any other number reads as 0. |
| `TouchpadOverlayOpacity` | `double` | `[XmlElement]` | `0.25` | (v3.2) 0.0–1.0 |
| `TouchpadOverlayMonitor` | `int` | `[XmlElement]` | `0` | (v3.2) Monitor index |
| `TouchpadGestures` | `TouchpadCustomGesture[]` | `[XmlArray("DefaultProfileTouchpadGestures")][XmlArrayItem("Gesture")]` | `null` | (v3.3) The default profile's custom touchpad gestures. Named profiles store theirs under `ProfileData.TouchpadGestures`. This holds the active catalog when the default profile is active. |
| `TouchpadOverlayLeft` / `Top` | `double` | `[XmlElement]` | `-1` | (v3.2) Overlay window position. `-1` = centered on the chosen monitor |
| `TouchpadOverlayWidth` / `Height` | `double` | `[XmlElement]` | `500` / `250` | (v3.2) Overlay window size |
| `MainWindowLeft` / `Top` | `double` | `[XmlElement]` | `-1` | Main window position. `-1` = centered |
| `MainWindowWidth` / `Height` | `double` | `[XmlElement]` | `1100` / `720` | Main window size |
| `MainWindowState` | `int` | `[XmlElement]` | `0` | 0=Normal, 2=Maximized |
| `MainWindowFullScreen` | `bool` | `[XmlElement]` | `false` | Borderless full-screen mode |
| `Use2DControllerView` | `bool` | `[XmlElement]` | `false` | 2D controller view (instead of 3D) |
| `HomeCards` | `int` | `[XmlElement]` | `0` | (6.0.0, #574) The size of Home's controller cards: `0` follows the window (Auto), `1` detailed, `2` compact (`HomeCardSize`). |
| `OpenCards` | `List<string>` | `[XmlArray("OpenCards")][XmlArrayItem("Card")]` | empty | (6.0.0, #574) The cards the user has opened further: the keys of the More rows and of the folded cards that are open. `CardFoldState.Snapshot()` writes it on save and `CardFoldState.Load` restores it at load (`PadForge.App/Common/CardFoldState.cs`), so a card opened once is open at the next launch. Interface state, never in a profile. `ShouldSerializeOpenCards` writes the element only while a card is open, so a file with none open reads as a 5.x file does. |
| `HeadTrackingLastSources` | `int` | `[XmlElement]` | `0` | (6.0.0, #574) The inputs the Extras page's Head Tracking switch turned off last, as the bits `DashboardViewModel` names, so turning it back on restores the same inputs. Written only when nonzero. |
| `OverlaysLastShown` | `int` | `[XmlElement]` | `0` | (6.0.0, #574) The same for the Extras switch of Overlays. Written only when nonzero. |
| `ScreenOverlaysLastOn` | `int` | `[XmlElement]` | `0` | (6.0.0, #574) The same for the Extras switch of Screen Overlay, a bit for each overlay's number. Written only when nonzero. |
| `CrosshairsLastOn` | `int` | `[XmlElement]` | `0` | (6.0.0, #585) The same for the Extras switch of Crosshair, a bit for each crosshair's number. Written only when nonzero. |
| `ScreenOverlays` | `ScreenOverlayData[]` | `[XmlArray("ScreenOverlays")][XmlArrayItem("Overlay")]` | `null` | (5.3.0, #560) The Screen Overlays: each one's `Number` (attribute), `Enabled`, `Opacity` (0.8), `Monitor`, `Left` / `Top` (unplaced until moved), `Width` (320) and `Height` (240). Null in a file from before them, which reads as one overlay, off. Profiles carry their own (`ProfileData.ScreenOverlays`). |
| `Crosshairs` | `CrosshairData[]` | `[XmlArray("Crosshairs")][XmlArrayItem("Crosshair")]` | `null` | (6.0.0, #585) The crosshairs, each one's switch, style, display, offset and look. Null in a file from before them, which reads as one crosshair, off. Profiles carry their own (`ProfileData.Crosshairs`). See [CrosshairData](#crosshairdata-600). |
| `Magnifier` | `MagnifierData` | `[XmlElement]` | `null` | (6.0.0, #585) The magnifier. Null in a file from before it, which reads as the defaults, off. Profiles carry their own (`ProfileData.Magnifier`). See [MagnifierData](#magnifierdata-600). |
| `LegacyDriverCleanupOffered` | `bool` | `[XmlElement]` | `false` | True once the v3 legacy-driver cleanup offer has run. A launch that finds neither ViGEmBus nor vJoy sets it without prompting. Otherwise the prompt shows once and sets it whatever the answer. |
| `EnableInputHiding` | `bool` | `[XmlElement]` | `true` | Master switch for HidHide + hooks. When false, no hiding occurs. |
| `KeepHidHideCloaksBetweenLaunches` | `bool` | `[XmlElement]` | `false` | Leave cloaks asserted across shutdowns so Steam / other launchers still see physicals as hidden when PadForge isn't running. |
| `FlydigiScreenBindings` | `string[]` | `[XmlArray("FlydigiScreenBindings")][XmlArrayItem("Id")]` | `null` | (6.0.0, #586) The Flydigi Apex 4 nodes a screen send moved to WinUSB and has not given back. The next start gives them back. Null when there are none. |
| `KeyboardTakeovers` | `KeyboardTakeoverEntry[]` | `[XmlArray("KeyboardTakeovers")][XmlArrayItem("Keyboard")]` | `null` | (#549) The keyboards taken from Windows for PadForge alone on the Devices page: the bound node, the ID its package names and the row the keyboard had. Null when there are none. |
| `AnalogKeyboardsEnabled` | `bool` | `[XmlElement]` | `false` | (#468) Read analog keyboards over their vendor HID interface. Off by default, because the polled families share their configurator's channel. |
| `BlissBoxEnabled` | `bool` | `[XmlElement]` | `false` | (#469) Drive Bliss-Box adapters through their API. Off by default, because it talks to the adapter over the channel the Bliss-Box API Tool and DeviceBuddy use. |
| `BlissBoxPorts` | `BlissBoxPortData[]` | `[XmlArray("BlissBoxPorts")][XmlArrayItem("Port")]` | `null` | (#469) Each Bliss-Box port's own choices, by the port's device. |
| `DefaultProfileDreamcastPicture` | `string` | `[XmlElement]` | `null` | (#469) The Default profile's Dreamcast screen picture, 192 bytes in image order as base64. Named profiles keep theirs on `ProfileData.DreamcastPicture`. |
| `KeyboardScreensEnabled` | `bool` | `[XmlElement]` | `false` | (#519) The keyboard screens. Off by default, because it loads other vendors' libraries, opens sessions with their software, and can bind WinUSB to a G19's screen interface. |
| `KeyboardScreens` | `KeyboardScreenData[]` | `[XmlArray("KeyboardScreens")][XmlArrayItem("Screen")]` | `null` | (#519) Each keyboard screen's choices, by the screen's row. Null when every screen is at its defaults. |
| `DefaultProfileKeyboardScreenPicture` | `string` | `[XmlElement]` | `null` | (#519) The Default profile's keyboard screen picture, a stored path. Named profiles keep theirs on `ProfileData.KeyboardScreenPicture`. |
| `Strike7LibraryPath` | `string` | `[XmlElement]` | `null` | (#519) A `Strike7API.dll` the user picked, a stored path. Null for the copy PadForge downloads. |
| `NovintFalconEnabled` | `bool` | `[XmlElement]` | `false` | (#521) Drive the Novint Falcon. Off by default, because the Falcon moves on its own and an open Falcon is locked against every other program. |
| `FalconLibraryPath` | `string` | `[XmlElement]` | `null` | (#521) A `dhd64.dll` the user picked, a stored path. Null for Force Dimension's installed copies. |
| `LearnedKeyMaps` | `LearnedKeyMapData[]` | `[XmlArray("LearnedKeyMaps")][XmlArrayItem("Model")]` | `null` | (#557) Key names learned with Map Key Lights, per device model. |
| `KeyboardProfileBackups` | `KeyboardProfileBackupData[]` | `[XmlArray("KeyboardProfileBackups")][XmlArrayItem("Backup")]` | `null` | (#557) Keyboard lighting profiles PadForge wrote over and has not yet put back, one per laptop keyboard and one per external device. |
| `EnableTwitchChat` | `bool` | `[XmlElement]` | `false` | (#555) Whether the Twitch Chat row reads the channel. Machine-scoped like the plain web address. |
| `TwitchChatChannel` | `string` | `[XmlElement]` | `null` | (#555) The channel as the streamer typed it. |
| `TwitchChatClaimApproval` | `int` | `[XmlElement]` | `0` | (#555) Who approves a viewer's `!claim`, a `TwitchClaimApproval` by number. `0` = the streamer alone. |
| `ChatCommands` | `ChatCommandData[]` | `[XmlArray("ChatCommands")][XmlArrayItem("Command")]` | `null` | (#555) The Twitch Chat row's words. Null in a file written before the list existed, which registers the usual words. |
| `FlydigiEnhancedProtocol` | `bool` | `[XmlElement]` | `true` | (#395) The Hardware Support card's **Flydigi Enhanced Protocol**: SDL's Flydigi HIDAPI driver. Off leaves Flydigi pads on their XInput view so Flydigi Space Station keeps sight of the pad. The load applies it as an SDL hint, which must be set before `SDL_Init`. |
| `HidHideWhitelistPaths` | `string[]` | `[XmlArray][XmlArrayItem("Path")]` | `null` | HidHide whitelisted app paths. Null = empty. |
| `SerialControllers` | `SerialControllerEntry[]` | `[XmlArray][XmlArrayItem("Controller")]` | `null` | Controllers on COM ports added in the pairing dialog (hifihedgehog/SDL#33), handed to SDL as `SDL_JOYSTICK_SERIAL`. |
| `WinUsbOptIns` | `string[]` | `[XmlArray][XmlArrayItem("Id")]` | `null` | IDs of the devices moved to PadForge's WinUSB driver on request (hifihedgehog/SDL#33 Part 15), so each start can say when Windows put one back. |
| `ICadePads` | `string[]` | `[XmlArray][XmlArrayItem("Pair")]` | `null` | Pads in iCade mode marked on the Devices page (hifihedgehog/SDL#33 Part 16), `0xVVVV/0xPPPP` pairs handed to SDL as `SDL_JOYSTICK_ICADE_DEVICES`. |
| `DjiRemoteHosts` | `string[]` | `[XmlArray][XmlArrayItem("Host")]` | `null` | DJI RC and RC 2 remotes added by address in the pairing dialog (hifihedgehog/SDL#33 Part 6), `a.b.c.d:port` keys handed to SDL as `SDL_JOYSTICK_DJI_REMOTE_TCP_HOSTS`. |
| `UsioLayout` | `string` | `[XmlElement]` | `null` | The Namco USIO's layout (hifihedgehog/SDL#33 Part 14): `"tekken"`, or null for the fork's default, Taiko. |
| `ExtendedConfigs` | `ExtendedSlotConfigData[]` | `[XmlArray][XmlArrayItem("Config")]` | `null` | Per-slot Extended config (Customize toggle, axis/trigger/POV/button counts, HIDMaestro OEM/product overrides, axes that count down, whether the preset's report is kept). A Nintendo slot has an entry only while its preset has axes that count down and it names them |
| `DeviceSlotConfigs` | `DeviceSlotConfigData[]` | `[XmlArray("DeviceSlotConfigs")][XmlArrayItem("Config")]` | `null` | Per-(slot, device) config (adaptive triggers, lighting, audio mirror, tone filter) for any hardware on any slot type, a lit mouse, keyboard, unit row or vendor row included (#494). Its `PeripheralLightingEnabled` attribute is the Lights & Sound section's Control This Device’s Lighting switch, and a config written before #494 reads it as off. Its `PeripheralClaimLevel` attribute is the Lighting Hold under that switch, saved by name (`Colors`, `Power` or `HostMode`), and a config without it reads `Colors`. Its `GameColorHoldSeconds` attribute (7.0.0, #629) is Keep the Game’s Color in seconds, with -1 for Until the Game Closes. It is left out of the file at the default of 15, and any other number loads as the nearest choice. Renamed from `PlayStationConfigs` / `PlayStationSlotConfigData` in v4. |
| `LegacyDeviceSlotConfigs` | `DeviceSlotConfigData[]` | `[XmlArray("PlayStationConfigs")][XmlArrayItem("Config")]` | `null` | Read-only pre-v4 spelling. `MigrateLegacySchema()` moves it into `DeviceSlotConfigs` on load. `ShouldSerializeLegacyDeviceSlotConfigs()` returns false so it never re-serializes. |
| `UserProfiles` | `UserProfileData[]` | `[XmlArray][XmlArrayItem("Profile")]` | `null` | User-imported HIDMaestro profile JSONs (captured via HMDeviceExtractor). Appear in the Extended dropdown alongside the catalog. |
| `MidiConfigs` | `MidiSlotConfigData[]` | `[XmlArray][XmlArrayItem("Config")]` | `null` | Per-slot MIDI config (channel, CC/note ranges, velocity, legacy output port) |
| `KbmConfigs` | `KbmSlotConfigData[]` | `[XmlArray("KbmConfigs")][XmlArrayItem("Config")]` | `null` | (#205) Per-slot Keyboard+Mouse config (live surfaces, SOCD / Snap-Tap mode + key pairs). |
| `DefaultProfileSnapshot` | `ProfileData` | `[XmlElement]` | `null` | Default profile snapshot. Populated only when a named profile is active. See [Default Profile Snapshot](#default-profile-snapshot-mechanism). |
| `GlobalMacros` | `GlobalMacroData[]` | `[XmlArray][XmlArrayItem("GlobalMacro")]` | `null` | Profile-shortcut macros and other app-wide actions (e.g. v3.2's bulk virtual-controller toggle). |
| `NfcTags` | `NfcTagData[]` | `[XmlArray("NfcTags")][XmlArrayItem("Tag")]` | `null` | (v3.6, #150) Registered NFC tag registry. Each entry maps a tag UID to a chosen name and a stable raw-button index, so the NFC reader device exposes each tag as a named, bindable button and saved macro bindings survive. See [NfcTagData](#nfctagdata-v36). |
| `SoundPackages` | `SoundPackageData[]` | `[XmlArray("SoundPackages")][XmlArrayItem("Package")]` | `null` | (#83) Registered sound packages: Name + stored path (exe-relative when the package sits in the application directory, for portable kits). |
| `VoicePhrases` | `VoicePhraseData[]` | `[XmlArray("VoicePhrases")][XmlArrayItem("Phrase")]` | `null` | (v4.3, #317) Registered voice phrases, exposed as buttons on the devices that carry the microphones. |
| `VoiceMacrosEnabled` | `bool` | `[XmlElement]` | `false` | (v4.3, #317) Voice macro master switch. |
| `VoiceMinConfidence` | `float` | `[XmlElement]` | `0.80` | (v4.3, #317) Confidence floor a recognition must clear, 0..1. |
| `VoiceListeningMode` | `int` | `[XmlElement]` | `0` | (v4.3, #317) 0 = always listening, 1 = push-to-talk. |
| `HandheldButtons` | `HandheldButtonData[]` | `[XmlArray("HandheldButtons")][XmlArrayItem("Button")]` | `null` | (v4.4, #353) Learned handheld hidden buttons, each a named stable raw-button index plus its delivery path. See [HandheldButtonData](#handheldbuttondata-v44). |
| `HandheldMachineKey` | `string` | `[XmlElement]` | `""` | (v4.4, #353) The machine the learned buttons belong to. |
| `HandheldButtonsEnabled` | `bool` | `[XmlElement]` | `false` | (v4.4, #353) The Settings page's Hardware Support card's **Enable Handheld PC Buttons**. Off means no device rows, no keyboard hook, no vendor HID handles, no sensor subscription. |
| `GKeysEnabled` | `bool` | `[XmlElement]` | `false` | (#454) The Hardware Support card's **Read Logitech G-Keys**: read G-keys through the Logitech G-key SDK. Off by default because it loads a third-party library and opens a session with the Logitech software. |
| `IconPackages` | `IconPackageData[]` | `[XmlArray("IconPackages")][XmlArrayItem("Package")]` | `null` | (v4.4, #390) Registered `.pficons` menu icon packs: Name + stored path (exe-relative when the pack sits in the application directory). Same shape as `SoundPackages`. |
| `MappingPickerHiddenDevices` | `string[]` | `[XmlArray("MappingPickerHiddenDevices")][XmlArrayItem("Slot")]` | `null` | (v4.3, #322) Per-slot hidden picker device keys. Index is the slot, value is semicolon-joined device GUIDs plus the `any` token for the device-agnostic group. A view preference, so it lives in the settings root and never in a profile. |
| `PsMoveCalibrations` | `string[]` | `[XmlArray("PsMoveCalibrations")][XmlArrayItem("Pad")]` | `null` | (v4.3, #277) PS Move per-pad calibration blobs as `mac=hex` entries, captured over USB at pair time and consumed by the Bluetooth lane for sensor scaling. |
| `HeadsetTrackerAddresses` | `string` | `[XmlElement]` | `""` | (#188) Bluetooth addresses (12-hex, comma-joined) of headsets that ever qualified as Android Head Trackers. Lets the sweep re-request a dropped tracker's HID service after an app restart, when no live node exists to re-qualify from. |
| `RemoteLinkIdentityPrivate` | `string` | `[XmlElement]` | `""` | (v3.4, #138) This instance's static identity private key, DPAPI-protected (base64). Empty until first Remote Link use mints one. |
| `RemoteLinkIdentityPublic` | `string` | `[XmlElement]` | `""` | (v3.4, #138) This instance's static identity public key (base64). Not secret. |
| `RemoteLinkIdentityProtection` | `string` | `[XmlElement]` | `"Secure"` | (v3.4, #138) How the private key is wrapped at rest: `Secure` (machine-bound), `PortablePassword`, or `PortableOpen`. |
| `RemoteLinkPeers` | `PeerTrust[]` | `[XmlArray("RemoteLinkPeers")][XmlArrayItem("Peer")]` | `null` | (v3.4, #138) Trusted paired peers. Old files lack this element and load as null. |
| `EnableRemoteLink` | `bool` | `[XmlElement]` | `false` | (v3.4, #138) Whether the Remote Link server listens. Global, not per-profile. |
| `RemoteLinkAutoReconnect` | `bool` | `[XmlElement]` | `true` | (v3.4, #138) Establish the link without a click when a paired PC is seen on the LAN. |
| `RemoteLinkPort` | `int` | `[XmlElement]` | `27500` | (v3.4, #138) Remote Link listen port. |
| `EnableCommunityConfigLookup` | `bool` | `[XmlElement]` | `false` | (v4.1, #9) Master opt-in for the Steam Workshop clients. Default false: PadForge sends nothing to Steam until the user flips it. Every `PadForge.SteamWorkshop` client constructor throws when it is off. |
| `ShowLegacyWorkshopConfigs` | `bool` | `[XmlElement]` | `false` | (v4.1, #9) Sub-toggle: surface pre-2017 Workshop configs (no CDN `file_url`) with a LEGACY badge and the local-Steam-folder read path. |

### Default Profile Snapshot Mechanism

Root-level `SlotCreated`/`SlotEnabled`/`SlotControllerTypes`/`ExtendedConfigs`/`MidiConfigs` must always represent the **default** profile. Without this, switching back to default would lose its topology.

**Save (`BuildAppSettings()`):**
- Default active (`ActiveProfileId` null): slot arrays from live state, `DefaultProfileSnapshot` = null.
- Named profile active: slot arrays from `SettingsManager.PendingDefaultSnapshot`, `DefaultProfileSnapshot` set to that snapshot.

**Load (`LoadProfiles()`):**
- Named profile was active at shutdown: `PendingDefaultSnapshot` restored from `appSettings.DefaultProfileSnapshot`. Named profile's topology applied over default's loaded values.
- `InputService.Start()` uses `PendingDefaultSnapshot` to initialize `_defaultProfileSnapshot`.

### ExtendedSlotConfigData

```csharp
public class ExtendedSlotConfigData
{
    [XmlAttribute] public int SlotIndex { get; set; }
    [XmlAttribute] public int ThumbstickCount { get; set; } = 2;
    [XmlAttribute] public int TriggerCount { get; set; } = 2;
    [XmlAttribute] public int PovCount { get; set; } = 1;
    [XmlAttribute] public int ButtonCount { get; set; } = 11;
    [XmlAttribute] public bool OemNameOverride { get; set; }
    [XmlAttribute] public string ProductString { get; set; } = string.Empty;
    // 0 = use the active profile's VID/PID (no override).
    [XmlAttribute] public int VendorId { get; set; }
    [XmlAttribute] public int ProductId { get; set; }
    [XmlAttribute] public bool Customize { get; set; }
    // Default true so v3.0.0/v3.0.1/v3.0.2 PadForge.xml files (which never
    // wrote this attribute) deserialize with FFB enabled.
    [XmlAttribute] public bool ForceFeedbackEnabled { get; set; } = true;
    // Not written while empty. Files through 7.0.0 never have it.
    [XmlAttribute, DefaultValue("")] public string AxesThatCountDown { get; set; } = string.Empty;
    // Not written while false. Files through 7.0.0 never have it.
    [XmlAttribute, DefaultValue(false)] public bool KeepsPresetReport { get; set; }
}
```

`AxesThatCountDown` holds the [axes that counted down](../features/virtual-controllers.md#axes-that-count-down) on the preset when it was picked, by HIDMaestro's names (`"Y Z Rz"`). A file through 7.0.0 has no such attribute, and its controllers keep the direction their axes had. `PadViewModel.ExtendedConfigToStore` makes the entry and `TakeStoredExtendedConfig` takes it, for the settings file and for a profile. An Extended slot stores every field. A Nintendo slot has its preset's counts, so it is stored only when it names an axis, and it reads nothing but the names. 7.0.0 ignores a Nintendo slot's entry.

`KeepsPresetReport` is true on a controller whose preset was picked since 7.1.0. With Customize on, it sends the preset's own report until a count or the force feedback switch differs from the preset's. A file through 7.0.0 has no such attribute. A controller it holds with Customize on goes on sending a report made from its counts, as it did. One with Customize off sent its preset's report and is read as keeping it. The force feedback switch stood on there for every preset, so with Customize off a stored `true` is read as what the preset has, and a stored `false` stays.

The v2 `Preset` attribute (an `ExtendedPreset` enum: `Xbox360` / `DualShock4` / `Custom`) was dropped in commit `d57a725`. Older v2 `PadForge.xml` files still containing the attribute deserialize cleanly (the unknown attribute is ignored) and the slot picks up v3 defaults from the field initializers above.

### MidiSlotConfigData

**File:** `PadForge.App/ViewModels/MidiSlotConfig.cs`

Per-slot MIDI configuration DTO. Stored in `<MidiConfigs>`.

```csharp
public class MidiSlotConfigData
{
    [XmlAttribute] public int SlotIndex { get; set; }
    [XmlAttribute] public int Channel { get; set; } = 1;
    [XmlAttribute] public int CcCount { get; set; } = 6;
    [XmlAttribute] public int StartCc { get; set; } = 1;
    [XmlAttribute] public int NoteCount { get; set; } = 11;
    [XmlAttribute] public int StartNote { get; set; } = 60;
    [XmlAttribute] public byte Velocity { get; set; } = 127;
    [XmlAttribute] public string OutputPort { get; set; }

    public bool ShouldSerializeOutputPort() => OutputPort != null;
    public void ApplyOutputPortTo(MidiSlotConfig config);
}
```

| Property | Default | Description |
|---|---|---|
| `SlotIndex` | none | Zero-based pad slot index |
| `Channel` | `1` | MIDI channel (1–16) |
| `CcCount` | `6` | CC count (maps to axes) |
| `StartCc` | `1` | First CC number |
| `NoteCount` | `11` | Note count (maps to buttons) |
| `StartNote` | `60` | First note (Middle C) |
| `Velocity` | `127` | Note-on velocity (1–127). A stored 0 reads as 1 |
| `OutputPort` | none | The output port the slot sends to under the legacy MIDI API, by name, or empty for **None**. Left out of the file when the snapshot records no choice |

The output port is saved in `<MidiConfigs>` and in each profile's `<ProfileMidiConfigs>`. Loading either applies the snapshot's choice, **None** included (`ApplyOutputPortTo`). A snapshot with no choice keeps the slot's current port, so a profile saved before a port was picked keeps it, and a profile saved with **None** picked sets the slot to **None**. Copying settings between slots and the per-slot `SlotMidiConfigJson` snapshot leave it out: on the classic MIDI stack a port serves one program at a time, and two slots sending to one port would collide.

### KbmSlotConfigData (v4, #205)

**File:** `PadForge.App/ViewModels/KbmSlotConfig.cs`

Per-slot Keyboard+Mouse DTO: the live surfaces and the SOCD / Snap-Tap config. Stored in `<KbmConfigs>` (AppSettings) and `<ProfileKbmConfigs>` (Profiles).

```csharp
public class KbmSlotConfigData
{
    [XmlAttribute] public int SlotIndex { get; set; }
    [XmlAttribute] public string Surfaces { get; set; } = KbmSlotConfig.DefaultSurfaces;
    [XmlAttribute] public string SocdMode { get; set; } = "Off";
    [XmlAttribute] public string SocdPairs { get; set; } = KbmSlotConfig.DefaultSocdPairs;
    [XmlAttribute] public string KeyboardDevice { get; set; } = KbmSlotConfig.WindowsInput;
    [XmlAttribute] public string MouseDevice { get; set; } = KbmSlotConfig.WindowsInput;
}
```

| Property | Default | Description |
|---|---|---|
| `SlotIndex` | none | Zero-based pad slot index. |
| `Surfaces` | `"Both"` | (#408) Which halves of the slot are live: `Both`, `KeyboardOnly`, or `MouseOnly`. Any other value reads as `Both`, which is what every file written before the field loads as. A half turned off stops dispatching and hides its rows, and its mappings stay on the PadSetting. |
| `SocdMode` | `"Off"` | SOCD resolution mode. |
| `SocdPairs` | `KbmSlotConfig.DefaultSocdPairs` | The opposing key pairs the SOCD / Snap-Tap logic resolves. |
| `KeyboardDevice` | `""` (`WindowsInput`) | The keyboard half's HIDMaestro profile id, or `""` for Windows input (SendInput). Written only when set, so an absent attribute is Windows input, what every file written before the device pickers existed meant. |
| `MouseDevice` | `""` (`WindowsInput`) | The mouse half's HIDMaestro profile id, the twin of `KeyboardDevice`. A mouse profile that carries a keyboard collection makes one device for both halves. |

### NfcTagData (v3.6)

**File:** `PadForge.App/Services/SettingsService.cs` (top-level class co-located in the service file)

A registered NFC tag (issue #150). Stored in `<NfcTags>` on `AppSettings`, one `<Tag>` per entry. Maps a scanned tag UID to a chosen name and the stable raw-button index it occupies on the NFC reader device, so saved macro bindings survive across sessions.

```csharp
public class NfcTagData
{
    [XmlAttribute] public string Uid { get; set; }
    [XmlAttribute] public string Name { get; set; }
    [XmlAttribute] public int Button { get; set; }
}
```

| Property | Type | Description |
|---|---|---|
| `Uid` | `string` (attribute) | Tag UID, uppercase hex. |
| `Name` | `string` (attribute) | User-chosen display name. |
| `Button` | `int` (attribute) | Stable raw-button index the tag occupies, so existing macro bindings keep working. |

### VoicePhraseData (v4.3)

**File:** `PadForge.App/Services/SettingsService.cs` (top-level class co-located in the service file)

A registered voice phrase (issue #317). Stored in `<VoicePhrases>` on `AppSettings`, one `<Phrase>` per entry. Same shape and same reason as `NfcTagData`: a phrase becomes a stable raw-button index on the microphone-bearing device, so saved bindings survive across sessions.

```csharp
public class VoicePhraseData
{
    [XmlAttribute] public string Phrase { get; set; }
    [XmlAttribute] public string Name { get; set; }
    [XmlAttribute] public int Button { get; set; }
}
```

| Property | Type | Description |
|---|---|---|
| `Phrase` | `string` (attribute) | Normalized recognition text. |
| `Name` | `string` (attribute) | User-chosen display name. |
| `Button` | `int` (attribute) | Stable raw-button index the phrase occupies. |

### HandheldButtonData (v4.4)

**File:** `PadForge.App/Services/SettingsService.cs` (top-level class co-located in the service file)

A learned handheld hidden button (issue #353). Stored in `<HandheldButtons>` on `AppSettings`, one `<Button>` per entry. Every member is an `[XmlAttribute]`. A button carries whichever delivery paths the learner saw: a keyboard chord, a vendor HID report field, or a WMI event.

| Property | Type | Description |
|---|---|---|
| `Name` | `string` | User-chosen display name. |
| `Button` | `int` | Stable raw-button index. Default `-1`. |
| `Keys` | `string` | Keyboard chord, comma-joined key codes. |
| `Collection` | `string` | Vendor report collection as `VID:PID:PAGE:USAGE`. |
| `ReportId` | `byte` | Vendor report id. |
| `ByteIndex` | `int` | Byte within the report. |
| `Mask` | `byte` | Bit mask (kind 0). |
| `Value` | `byte` | Match value (kind 1). |
| `Kind` | `int` | `0` = bit, `1` = value. |
| `WmiClass` / `WmiProperty` / `WmiValue` | `string` | The WMI event class, property, and value for a vendor event key. |

### IconPackageData (v4.4)

**File:** `PadForge.App/Services/SettingsService.cs` (top-level class co-located in the service file)

A registered menu icon pack (issue #390). Stored in `<IconPackages>` on `AppSettings`, one `<Package>` per entry, both members `[XmlAttribute]`: `Name` and `Path` (exe-relative when under the application directory). Menu cells reference an entry as `pficon://Package/entry` in `MenuItemDefinition.Icon`.

### CrosshairData (6.0.0)

**File:** `PadForge.App/Services/CrosshairData.cs`

One crosshair (#585). Stored in `<Crosshairs>` on `AppSettings` and in each profile's own `<Crosshairs>`, one `<Crosshair>` per entry, up to `MaxCrosshairs` (10). `Number` is an `[XmlAttribute]`, every other member an `[XmlElement]`. `Normalize()` brings every value back inside its range on load, a non-finite number taking the default. See [Crosshair and Magnifier Internals](crosshair-magnifier-internals.md).

| Property | Type | Default | Description |
|---|---|---|---|
| `Number` | `int` | `1` | The crosshair's number, 1 to 10, which a Toggle Crosshair macro names (`ActionData.CrosshairNumber`). |
| `Enabled` | `bool` | `false` | Whether it shows. |
| `Style` | `CrosshairStyle` | `Cross` | `Cross` (0), `Circle` (1), `Dot` (2) or `Image` (3). An unknown value reads as `Cross`. |
| `Display` | `string` | `""` | The display it draws on, by its Windows name (`\\.\DISPLAY2`). Empty, or a display that is not connected, is the primary display. |
| `OffsetX` / `OffsetY` | `double` | `0` | Offset from the display's center, -4000 to 4000. |
| `ColorR` / `ColorG` / `ColorB` | `byte` | `0x2E` / `0xFA` / `0x2E` | The color. |
| `Opacity` | `double` | `1.0` | 0 to 1. |
| `Outline` / `OutlineThickness` | `bool` / `double` | `true` / `1` | The outline and its thickness, 1 to 10. |
| `OutlineR` / `OutlineG` / `OutlineB` | `byte` | `0` | The outline's color. |
| `Rotation` | `double` | `0` | Degrees clockwise, 0 to 359. |
| `SmoothEdges` | `bool` | `false` | Smooth edges. Off, each edge lands on whole pixels. |
| `Length` / `Thickness` / `Gap` | `double` | `10` / `2` / `4` | The arm's length past the gap (0 to 200), the arm's or the ring's width (1 to 40), and the gap from the center to where an arm begins (-20 to 200, negative overlapping the arms). |
| `CenterDot` / `TShape` | `bool` | `false` | A dot at the center (Cross and Circle), and no top arm (Cross). |
| `Radius` / `Sides` | `double` / `int` | `12` / `64` | Circle: from the center to the middle of the ring's line (2 to 400), and the polygon's sides (3 to 64). |
| `DotSize` | `double` | `4` | Dot: the size, 1 to 100. |
| `ImagePath` / `ImageWidth` / `ImageHeight` / `KeepProportions` | `string` / `double` / `double` / `bool` | `""` / `64` / `64` / `true` | Image: the picture's file, its size (1 to 8000 each), and whether width and height move together in the picture's proportions. |

### MagnifierData (6.0.0)

**File:** `PadForge.App/Services/CrosshairData.cs`

The magnifier (#585). Stored as `<Magnifier>` on `AppSettings` and on each profile. Every member is an `[XmlElement]`.

| Property | Type | Default | Description |
|---|---|---|---|
| `Enabled` | `bool` | `false` | Whether it shows. |
| `Mode` | `MagnifierMode` | `Lens` | `Lens` (a lens over the area it magnifies), `FullScreen` (Windows' full-screen magnifier) or `Spotlight` (the display dimmed except for a circle). |
| `Follow` | `MagnifierFollow` | `ScreenCenter` | What it centers on: `ScreenCenter`, `Pointer` or `Crosshair` (the first crosshair that is on, its display's center plus its offset, or the display's center with none on). |
| `Display` | `string` | `""` | The display it works on. |
| `Zoom` | `double` | `2` | 1.25 to 16. |
| `LensShape` / `LensWidth` / `LensHeight` | `LensShape` / `double` / `double` | `Circle` / `400` / `400` | Lens: `Circle` or `Rectangle`, and its size (80 to 2000). |
| `Border` / `BorderR` / `BorderG` / `BorderB` / `BorderThickness` | `bool` / `byte` / `double` | `true` / `0xFF` / `4` | Lens: the border, its color and its thickness (1 to 20). |
| `SpotlightSize` / `SpotlightDim` | `double` | `400` / `0.6` | Spotlight: the circle's size (40 to 2000) and the dimming (0.1 to 0.95). |

### TouchControllerData (6.1.0)

**File:** `PadForge.App/Services/TouchControllerData.cs`

The [Touch Controller](../features/touch-controller.md)'s app-wide settings (#599), saved as `AppSettings.TouchController`, and every pad built for it. Whether the Touch Controller is on and which pad shows belong to the profile: `EnableTouchController` and `TouchControllerPadId` on `AppSettingsData` and on each `ProfileData`. `DashboardViewModel.LoadTouchController` runs `Normalize()` at load, which brings every number inside its range, a hand-edited file's included, with a NaN or infinity read as the default.

| Element | Type | Default | Description |
|---|---|---|---|
| `Opacity` | `double` | `0.7` | **Opacity**: the controls at rest, 0.1 to 1. A pressed control lights at full. |
| `FadeIdleSeconds` | `int` | `0` | **Fade When Idle**: the seconds after the last touch at which the pad fades, 0 to 600. `0` is off. |
| `FadeWhileOtherPlays` | `bool` | `false` | **Fade While Another Device Plays**: the pad fades while another device on the same virtual controller sends input. |
| `Size` | `double` | `1` | **Size**: how many times its own size the pad is drawn, 0.5 to 2, before it shrinks to fit the display. |
| `Labels` | `TouchControllerLabels` | `AsWritten` | **Labels**, by name: `AsWritten` (the label in the pad, or the control's slot name), `None`, or `FollowMapping` (what the control does on the virtual controller its device is assigned to, in that controller's glyph or name). |
| `NewSticks` | `TouchControllerNewStick` | `Floating` | **New Sticks**, by name: `Floating` (the base appears where the thumb lands inside its box) or `Fixed` (the base stays at its box's middle). |
| `NewDpadWays` | `int` | `8` | The **D-Pad** row under New Sticks: new D-pads are 8-way or 4-way. Any other number reads as 8. |
| `SlideBetweenButtons` | `bool` | `true` | **Slide Between Buttons**: a thumb that slides from one button onto another lets the first go and presses the second. |
| `PressSound` / `PressRumble` | `bool` | `false` | **Press Sound** and **Press Rumble**. |
| `Display` | `string` | `""` | The display the pad shows on, by its Windows name (`\\.\DISPLAY2`). Empty is the primary display. |
| `HideFromRecordings` | `bool` | `false` | **Hide From Recordings**: the pad stays on the screen and is left out of screenshots, recordings and streams. |
| `<Pads><Pad>` | `TouchControllerPadData[]` | `null` | Every pad, in the order made, for every profile to choose from. Null when there are none, so a file without pads has no element for them. |

Each `<Pad>` (`TouchControllerPadData`) carries the attributes `Id` (the store id a profile's `TouchControllerPadId` names), `Name`, `Aspect` (the first arrangement's screen, width over height) and `Aspect2` (the second arrangement's, written only when above 0), then one `<Control>` per control and the grip's middle in each arrangement as `<Grip X Y>` and `<Grip2 X Y>` (absent: the top's middle). A `<Control>` (`TouchControllerControlData`) holds `Kind` (`button`, `stick`, `slider` for a trigger, `dpad` or `touch`), its box `X` / `Y` / `W` / `H` as shares of the first arrangement's screen, `Code` (a button's slot with A at 0, a stick's first axis with 0 left and 3 right, a trigger's axis with 2 left and 5 right, 0 for a D-pad or touch area), and, each only when set, `Label`, `Shape` (`round` or `pill`), `StickMode` (`floating` or `fixed`), `DpadWays` (8 or 4) and `TriggerStyle` (`slide` or `press`). A `<Second X Y W H>` child gives its box in the second arrangement.

Kinds and choices are words, so a word the store does not know drops one control or one choice, never the file. `TouchControllerPadRules.Clean` brings every pad inside the same limits on a save and on a load (`TouchControllerPads.Save` and `Load`), so a pad written by hand meets the rules of one made in Arrange: a name or label of at most 40 UTF-16 units, cut at a whole character, and at most 64 controls. At load, a pad with no control the rules keep is left out, one with more than 64 keeps its first 64, and one without an id the rules take, or with an id an earlier pad in the file has, gets a new id.

### RemotePlayDeviceData

**File:** `PadForge.App/Services/RemotePlay/RemotePlayData.cs`

One device the user allowed or turned away for good in [Remote Play](../features/remote-play.md): a `<Device>` in `<RemotePlayDevices>`. `RemotePlayStore` keeps at most 32. A load drops an entry without an `Id`, one with the `Id` of an earlier entry, and one that has both a `KeyHash` and a `Peer` or neither.

| Property | Type | Default | Description |
|---|---|---|---|
| `Id` | `string` | | 12 random characters. They name the device's pad too, so a phone keeps its controller. |
| `Name` | `string` | | The device's name as the PC shows it. |
| `KeyHash` | `string` | `null` | A browser's key as a SHA-256 hash in lowercase hex. The key itself is never written. |
| `Peer` | `string` | `null` | A paired PC's Remote Link fingerprint, in place of a key. |
| `Permission` | `RemotePlayPermission` | `Ask` | **Permission to Watch**, by name: `Ask`, `Always` or `Never`. |
| `Input` | `bool` | `false` | **Control This PC**: touch, mouse and keyboard work here. |
| `Added` / `LastWatched` | `DateTime` | | When the device was added and when its picture last started, in UTC. |
| `<View>` | `RemotePlayView` | | What the device picked in its own menu. |

`<View>` has only attributes: `Quality` (`Balanced`, `Best` or `Fastest`), `Sound` (default `true`), `Display` (a Windows name like `\\.\DISPLAY2`, empty for the main display), `Pointer` (how many times its own size the pointer is drawn, 1 to 5), `Fit` (`Whole` or `Fill`), `Touch` (what a finger on the picture does: `Screen`, the default, `Touchpad` or `Off`), `Pad` (`standard`, `none`, or `custom:` and the id of a pad built in the browser), `PadOpacity` (0.1 to 1, default 0.6) and `PlayOnOpen` (default `true`). `Normalize()` brings a hand-edited value inside its range.

### WatchData

**File:** `PadForge.App/Services/RemotePlay/Watch/WatchStore.cs`

One paired PC that was watched in [a window of PadForge](../features/remote-play.md#another-pc): a `<Pc>` in `<RemotePlayPcs>`. `WatchStore` keeps at most 32, the one watched last at the end. When a new one is too many, the first goes. A load drops an entry without a `Peer`, and one with the `Peer` of an earlier entry.

| Property | Type | Default | Description |
|---|---|---|---|
| `Peer` | `string` | | The other PC's Remote Link fingerprint. |
| `Volume` | `int` | `100` | How loud that PC is here, 0 to 100. |
| `Left` / `Top` / `Width` / `Height` | `int` | `0` | Where its window stood. Without a width and a height there is no place yet. |
| `Maximized` | `bool` | `false` | The window was maximized. |
| `<View>` | `RemotePlayView` | | What was picked for its picture and sound, with the attributes above. `Touch`, `Pad`, `PadOpacity` and `PlayOnOpen` are for a browser and do nothing in the window. |

---

## MacroData and ActionData

### MacroData

Macro configuration DTO, 26 serialized properties. Stored per pad slot via the `PadIndex` attribute, which is the class's only `[XmlAttribute]`. Everything else is an `[XmlElement]` or an `[XmlArray]`.

```csharp
public class MacroData
{
    [XmlAttribute] public int PadIndex { get; set; }
    [XmlElement] public string Name { get; set; } = "New Macro";
    [XmlElement] public bool IsEnabled { get; set; } = true;

    // Legacy single-device trigger fields (v3.2 superseded by TriggerInputs
    // when non-empty; runtime migrates legacy fields on first access).
    [XmlElement] public ushort TriggerButtons { get; set; }
    [XmlElement] public string TriggerDeviceGuid { get; set; }
    [XmlElement] public string TriggerRawButtons { get; set; }
    [XmlElement] public string TriggerCustomButtons { get; set; }
    [XmlElement] public string TriggerAxisTargets { get; set; }
    // v3.6 (#120/#154): comma-separated per-axis direction filters
    // (Any/Positive/Negative), parallel to TriggerAxisTargets. Null = Any
    // for every axis (the pre-#154 shape).
    [XmlElement] public string TriggerAxisDirections { get; set; }
    [XmlElement] public bool? StickYCountsDown { get; set; }   // a copy alone
    [XmlElement] public int TriggerAxisThreshold { get; set; } = 50;
    [XmlArray("TriggerPovs")][XmlArrayItem("Pov")]
    public string[] TriggerPovs { get; set; }

    [XmlElement] public MacroTriggerSource TriggerSource { get; set; }
    [XmlElement] public MacroTriggerMode TriggerMode { get; set; }
    // Hold threshold shared by HoldForMs and ShortPress.
    [XmlElement] public int TriggerHoldMs { get; set; } = 500;
    // Multi-press window. 442 matches Valve's controller_base templates.
    [XmlElement] public int TriggerDoublePressMs { get; set; } = 442;
    // Shift-layer gate (#253/#254). Empty or "Base" = ungated.
    [XmlElement] public string LayerMask { get; set; } = "";
    [XmlElement] public bool ConsumeTriggerButtons { get; set; } = true;
    [XmlElement] public MacroRepeatMode RepeatMode { get; set; }
    [XmlElement] public int RepeatCount { get; set; } = 1;
    [XmlElement] public int RepeatDelayMs { get; set; } = 100;
    // Links the two legs of a materialized hold pair. 0 = unpaired.
    [XmlElement] public int PairId { get; set; }
    // Release linger for UntilRelease macros. 0 = stop at release.
    [XmlElement] public int ReleaseLingerMs { get; set; }

    // v3.2: multi-device trigger combo (cross-device button + POV combos).
    // Pipe-separated TriggerInputEntry.Spec entries. When non-empty,
    // authoritative over the legacy fields above.
    [XmlElement] public string TriggerInputs { get; set; }

    // v3.2: Custom Expression trigger formula (used when TriggerMode is
    // CustomExpression). Pipe-separated variable bindings in a/b/c/... order.
    [XmlElement] public string TriggerExpression { get; set; }
    [XmlElement] public string TriggerExpressionVariables { get; set; }

    [XmlArray("Actions")][XmlArrayItem("Action")]
    public ActionData[] Actions { get; set; }
}
```

| Property | Type | Description |
|---|---|---|
| `PadIndex` | `int` (attribute) | Which pad slot this macro belongs to |
| `Name` | `string` | Display name. Default `"New Macro"`. |
| `IsEnabled` | `bool` | Whether the macro is armed. Default `true`. |
| `TriggerButtons` | `ushort` | Xbox button bitmask for trigger combo (legacy single-device path) |
| `TriggerDeviceGuid` | `string` | Device GUID for raw trigger (N format, no hyphens) |
| `TriggerRawButtons` | `string` | Comma-separated raw button indices (e.g., "13,14") |
| `TriggerCustomButtons` | `string` | Hex-encoded Extended button words (e.g., "00000003,...") |
| `TriggerAxisTargets` | `string` | Comma-separated axis names (e.g., "LeftStickX,LeftTrigger") |
| `TriggerAxisDirections` | `string` | (v3.6, #120/#154) Comma-separated per-axis direction filters (`Any` / `Positive` / `Negative`), parallel to `TriggerAxisTargets`. Null = `Any` for every axis (the pre-#154 shape). Round-trips through both macro converters. |
| `StickYCountsDown` | `bool?` | (7.1.0) What `TriggerAxisDirections` counts a stick's Y from: `true` for a Y that goes down, `false` for one that goes up. Only a copy carries it, so that a macro pasted onto a controller of the other kind fires on the same push. It is never in the settings file, where the directions count from the Y of the controller the macro is on |
| `TriggerAxisThreshold` | `int` | Axis threshold (1–100%, default 50). Normalized value must exceed to match. |
| `TriggerPovs` | `string[]` | POV directions as `"povIndex:centidegrees"` (e.g., "0:0" = POV 0 Up). |
| `TriggerSource` | `MacroTriggerSource` | `InputDevice` or `OutputController` |
| `TriggerMode` | `MacroTriggerMode` | `OnPress` (0), `OnRelease` (1), `WhileHeld` (2), `Always` (3), `CustomExpression` (4, v3.2), `HoldForMs` (5, On Long Press), `DoublePress` (6), `TriplePress` (7), `SinglePress` (8, deferred single), `Toggle` (9), `Turbo` (10), `ShortPress` (11, On Short Press, #253). `ShortPress` and `HoldForMs` share `TriggerHoldMs` to compose tap-vs-hold on one button. |
| `TriggerHoldMs` | `int` | (#244) Hold threshold for `HoldForMs` / `ShortPress`, reset default 500. |
| `TriggerDoublePressMs` | `int` | (#244) Multi-press window for `SinglePress` / `DoublePress` / `TriplePress`, reset default 442. |
| `LayerMask` | `string` | (#253/#254) Per-macro shift-layer scope. Empty = any layer. Stamped at the add funnel. The migrator pins legacy macros to Base semantics via Any. |
| `ConsumeTriggerButtons` | `bool` | Remove trigger buttons from output. Default `true`. |
| `RepeatMode` | `MacroRepeatMode` | `Once`, `FixedCount`, or `UntilRelease` |
| `RepeatCount` | `int` | Number of repeats for `FixedCount`. Default `1`. |
| `RepeatDelayMs` | `int` | Delay between repeats. Default `100`. |
| `PairId` | `int` | Nonzero links the two legs of a materialized hold pair. Default `0` = unpaired, so profiles saved before the field existed load unchanged. |
| `ReleaseLingerMs` | `int` | Release linger for `UntilRelease` macros (Steam's activator `delay_end` on autofire). Default `0` = stop at release. |
| `TriggerInputs` | `string` | (v3.2) Pipe-separated `TriggerInputEntry.Spec` entries for the multi-device trigger combo. When non-empty, authoritative over the legacy fields above. A D-pad direction of the slot's own virtual controller, on one that sends its D-pad as a hat, is `in:ffffffff-ffff-ffff-ffff-ffffffffffff:pov:{hat}:{centidegrees}`. An axis past the sixth and a slider have no name in the gamepad layout and are saved as `axn:{number}` in place of `ax:{name}`, which 7.0.0 and older drop. |
| `TriggerExpression` | `string` | (v3.2) Custom-expression formula. Used when `TriggerMode == CustomExpression`. |
| `TriggerExpressionVariables` | `string` | (v3.2) Pipe-separated `MacroExpressionVariable.Spec` entries in `a`/`b`/`c`/... order. A Game Telemetry variable (#531) is `tel:<TelemetryChannel>`, such as `tel:SpeedKmh`, or `tel:var:<name>` for a custom variable. |
| `Actions` | `ActionData[]` | Ordered action sequence run when the macro fires. |

### ActionData

100 serialized properties, every one an `[XmlElement]`.

```csharp
public class ActionData
{
    [XmlElement] public MacroActionType Type { get; set; }
    [XmlElement] public ushort ButtonFlags { get; set; }
    [XmlElement] public string CustomButtons { get; set; }
    [XmlElement] public int KeyCode { get; set; }
    [XmlElement] public string KeyString { get; set; }
    [XmlElement] public int DurationMs { get; set; } = 50;
    [XmlElement] public short AxisValue { get; set; }
    [XmlElement] public MacroAxisTarget AxisTarget { get; set; }
    [XmlElement] public MacroAxisSource AxisSource { get; set; }
    [XmlElement] public string SourceDeviceGuid { get; set; }
    [XmlElement] public int SourceDeviceAxisIndex { get; set; }
    [XmlElement] public string ProcessName { get; set; }
    [XmlElement] public int VolumeLimit { get; set; } = 100;
    [XmlElement] public float MouseSensitivity { get; set; } = 10f;
    [XmlElement] public MacroMouseButton MouseButton { get; set; }
    [XmlElement] public bool InvertAxis { get; set; }
    [XmlElement] public bool? StickYCountsDown { get; set; }

    // MouseWheelTap / MouseNudge / CycleTapList / latch detail
    [XmlElement] public bool WheelHorizontal { get; set; }
    [XmlElement] public int NudgeDx { get; set; }
    [XmlElement] public int NudgeDy { get; set; }
    [XmlElement] public string CycleStepsCsv { get; set; }
    [XmlElement] public bool CycleWrap { get; set; }
    [XmlElement] public bool PulseWhileLatched { get; set; }
    [XmlElement] public bool AxisYieldToPhysical { get; set; }
    [XmlElement] public ViewModels.MacroLatchDirection LatchDirection { get; set; }
        = ViewModels.MacroLatchDirection.Toggle;

    [XmlElement] public bool ShowVolumeOsd { get; set; } = true;

    // v3.1+: Lightbar override action fields
    [XmlElement] public byte LightbarR { get; set; } = 0xFF;
    [XmlElement] public byte LightbarG { get; set; } = 0xFF;
    [XmlElement] public byte LightbarB { get; set; } = 0xFF;
    [XmlElement] public MacroLightbarHoldMode LightbarHoldMode { get; set; } = MacroLightbarHoldMode.Reactive;
    [XmlElement] public MacroLightbarColorSource LightbarColorSource { get; set; } = MacroLightbarColorSource.Fixed;
    [XmlElement] public int LightbarHoldMs { get; set; } = 0;
    [XmlElement] public int LightbarFadeMs { get; set; } = 600;
    [XmlElement] public string LightbarPaletteCsv { get; set; } = "";

    // LightbarModeSet / LightbarModeCycle action fields
    [XmlElement] public LightbarMode LightbarTargetMode { get; set; } = LightbarMode.Static;
    [XmlElement] public string LightbarCycleModesCsv { get; set; } = "1,2,3,4,11,12,13";

    // Wii pointer-mode actions (#203)
    [XmlElement] public string PointerCycleModesCsv { get; set; } = "Mouse,FpsMouse,Mouse43,Mouse169";
    [XmlElement] public string PointerSetMode { get; set; } = "Mouse";
    // SwitchLayer action target (#377)
    [XmlElement] public string SwitchLayerMask { get; set; } = "Base";
    // Guide/Home LED brightness action (#209)
    [XmlElement] public int GuideLedPercent { get; set; } = 100;
    // Show Dreamcast Screen (#469)
    [XmlElement] public string DreamcastFrames { get; set; }
    [XmlElement] public int DreamcastFrameMs { get; set; } = 1000;
    [XmlElement] public int DreamcastRepeat { get; set; } = 1;
    // Keyboard screen actions (#519)
    [XmlElement] public KeyboardScreenKind ScreenKind { get; set; }
    [XmlElement] public string ScreenFrames { get; set; }
    [XmlElement] public int ScreenFrameMs { get; set; } = 1000;
    [XmlElement] public int ScreenRepeat { get; set; } = 1;
    // The screen overlay number of Toggle Screen Overlay and the keyboard screen
    // actions (#560), and Toggle Crosshair's crosshair (#585, 0 for every crosshair)
    [XmlElement] public int ScreenOverlayNumber { get; set; }
    [XmlElement] public int CrosshairNumber { get; set; }
    [XmlElement] public KeyboardScreenMode ScreenMode { get; set; } = KeyboardScreenData.DefaultMode;
    [XmlElement] public KeyboardScreenStopwatchAction StopwatchAction { get; set; }
    [XmlElement] public KeyboardScreenPanDirection PanDirection { get; set; } = KeyboardScreenPanDirection.Right;
    [XmlElement] public int PanStep { get; set; } = MacroAction.DefaultPanStep;
    // Adaptive Trigger Effect and its Stop (#531)
    [XmlElement] public MacroTriggerEffectSide TriggerEffectSide { get; set; } = MacroTriggerEffectSide.Right;
    [XmlElement] public int TriggerEffectMode { get; set; } = TriggerEffectCatalog.ResistanceMode;
    [XmlElement] public string TriggerEffectParameters { get; set; }
    [XmlElement] public MacroTriggerEffectHold TriggerEffectHold { get; set; } = MacroTriggerEffectHold.UntilRelease;
    [XmlElement] public int TriggerEffectMs { get; set; } = 500;
    // Profile Shortcut (#561)
    [XmlElement] public SwitchProfileMode ProfileShortcutMode { get; set; }
    [XmlElement] public string ProfileShortcutName { get; set; }
    // Problem Recording (#600), written only when not Toggle
    [XmlElement] public ProblemRecordingMode ProblemRecordingMode { get; set; }
    // Show Touch Controller Pad (#599), written only for that step
    [XmlElement] public TouchControllerPadStep TouchControllerPadStep { get; set; } = TouchControllerPadStep.Next;
    [XmlElement] public string TouchControllerPadName { get; set; }
    // Open Menu (#630), written only for that step and only when it names a menu
    [XmlElement] public int OpenMenuId { get; set; }
    // Set Key Colors and Clear Key Colors (#557). The lights' color is LightbarR/G/B.
    [XmlElement] public string KeyColorTargets { get; set; }
    [XmlElement] public MacroKeyColorStyle KeyColorStyle { get; set; } = MacroKeyColorStyle.Steady;
    [XmlElement] public MacroKeyColorHold KeyColorHold { get; set; } = MacroKeyColorHold.Duration;
    [XmlElement] public int KeyColorMs { get; set; } = 3000;
    [XmlElement] public MacroKeyColorRest KeyColorRest { get; set; } = MacroKeyColorRest.Keep;
    [XmlElement] public byte KeyRestR { get; set; }
    [XmlElement] public byte KeyRestG { get; set; }
    [XmlElement] public byte KeyRestB { get; set; }

    // Sound actions (#83)
    [XmlElement] public string SoundFilePath { get; set; }
    [XmlElement] public int SoundVolume { get; set; } = 100;
    [XmlElement] public bool SoundLoop { get; set; }

    // SetGyroEngaged action
    [XmlElement] public ViewModels.MacroSetGyroEngagedMode SetGyroEngagedMode { get; set; }
        = ViewModels.MacroSetGyroEngagedMode.Toggle;

    // Rumble / RumbleTrigger action detail (#102)
    [XmlElement] public ViewModels.MacroRumbleHoldMode RumbleHoldMode { get; set; }
        = ViewModels.MacroRumbleHoldMode.Reactive;
    [XmlElement] public int RumbleStrengthLeft { get; set; } = 100;
    [XmlElement] public int RumbleStrengthRight { get; set; } = 100;
    [XmlElement] public int RumbleHoldMs { get; set; } = 100;
    [XmlElement] public int RumbleFadeMs { get; set; } = 200;

    // Cursor actions (#108 / #109 / #110)
    [XmlElement] public ViewModels.CursorRecenterMode CursorRecenterMode { get; set; }
        = ViewModels.CursorRecenterMode.XAndY;
    [XmlElement] public ViewModels.CursorPinMode CursorPinMode { get; set; }
        = ViewModels.CursorPinMode.XAndY;
    [XmlElement] public int CursorPinX { get; set; }
    [XmlElement] public int CursorPinY { get; set; }
    [XmlElement] public ViewModels.CursorClampMode CursorClampMode { get; set; }
        = ViewModels.CursorClampMode.XAndY;
    [XmlElement] public int CursorClampInsetX { get; set; } = 50;
    [XmlElement] public int CursorClampInsetY { get; set; } = 50;
    [XmlElement] public int CursorClampOffsetX { get; set; }
    [XmlElement] public int CursorClampOffsetY { get; set; }

    // MoveMouseToScreenPosition target (#9) and the turbo pulse period
    [XmlElement] public int MouseX { get; set; }
    [XmlElement] public int MouseY { get; set; }
    [XmlElement] public int IntervalMs { get; set; } = 100;

    // Pressure-scaled turbo (#290)
    [XmlElement] public bool PressureScaledRate { get; set; }
    [XmlElement] public int SlowIntervalMs { get; set; } = 500;
    [XmlElement] public string TurboRateCurve { get; set; } = "Linear";
    [XmlElement] public int PressureStartPercent { get; set; }
    [XmlElement] public int PressureEndPercent { get; set; } = 100;

    // v3.6 (#162): DisconnectController action target
    [XmlElement] public ViewModels.MacroDisconnectTarget DisconnectTarget { get; set; }
        = ViewModels.MacroDisconnectTarget.TriggeringDevice;
    [XmlElement] public string DisconnectDeviceGuid { get; set; }

    // RunProgram action
    [XmlElement] public string ProgramPath { get; set; }
    [XmlElement] public string ProgramArgs { get; set; }
    [XmlElement] public string ProgramWorkingDir { get; set; }

    // TextBlock action (#201)
    [XmlElement] public string TextContent { get; set; }
    [XmlElement] public int TextPerCharDelayMs { get; set; }
}
```

**`MacroActionType`** is **APPEND-ONLY** (`PadForge.App/ViewModels/MacroItem.cs`): the macro clipboard leg writes the enum numerically via `System.Text.Json` defaults, so inserting a member re-meanings every previously copied clipboard payload. The settings XML writes names and is insertion-safe, the clipboard is not. New members go at the end. The full ordered set (index in parentheses):

`ButtonPress` (0), `ButtonRelease` (1), `KeyPress` (2), `KeyRelease` (3), `Delay` (4), `AxisSet` (5), `SystemVolume` (6), `AppVolume` (7), `MouseMove` (8), `MouseButtonPress` (9), `MouseButtonRelease` (10), `MouseScroll` (11), `ToggleTouchpadOverlay` (12, v3.2), `LightbarColor` (13), `LightbarColorClear` (14), `LightbarModeSet` (15), `LightbarModeCycle` (16), `SetGyroEngaged` (17), `Rumble` (18), `RumbleStop` (19), `RumbleTrigger` (20, #102), `RumbleTriggerStop` (21, #102), `PlaySound` (22, #83), `SoundStop` (23, #83), `MouseRecenter` (24, #108), `MouseFixPosition` (25, #109), `MouseLimitRegion` (26, #110), `DisconnectController` (27, #162), `RunProgram` (28), `TextBlock` (29, #201), `PointerModeCycle` (30, #203), `PointerModeSet` (31, #203), `GuideLedBrightness` (32, #209), `MoveMouseToScreenPosition` (33, #9), `RepeatKeyWhileHeld` (34), `RepeatVcButtonWhileHeld` (35), `ToggleVcButton` (36), `ToggleKey` (37), `GyroRecenter` (38), `AxisHold` (39), `MouseWheelTap` (40, translator v15), `MouseNudge` (41, translator v16), `CycleTapList` (42, translator v16), `ToggleMouseButton` (43, translator v18), `ToggleVcAxis` (44, translator v18), `RepeatVcAxisWhileHeld` (45, translator v18), `ToggleWheel` (46, translator v18), `AxisAdd` (47, #237 relative deflection), `ComboBreak` (48, #237), `AxisSetLatched` (49, #251), `AxisLatchRelease` (50, #251), `AxisScale` (51, #251), `HeadphoneVolumeUp` (52), `HeadphoneVolumeDown` (53), `VoiceListenWhileHeld` (54, #317 push-to-talk: while the macro is held, the voice recognizer's listen gate is open), `SwitchLayer` (55, #377: engages the shift layer named by `SwitchLayerMask`), `SetChromaColor` (56, #468), `ShowDreamcastScreen` (57, #469), `ShowKeyboardScreen` (58, #519), `KeyboardScreenMode` (59, #519), `Stopwatch` (60, #519), `PanKeyboardScreen` (61, #519), `TriggerEffect` (62, #531: plays a DSX trigger mode on the slot's DualSense triggers), `TriggerEffectStop` (63, #531), `SetKeyColors` (64, #557), `ClearKeyColors` (65, #557), `ToggleScreenOverlay` (66, #560), `ProfileShortcut` (67, #561), `ToggleCrosshair` (68, 6.0.0, #585: `CrosshairNumber` names the crosshair, 0 every one), `ToggleMagnifier` (69, 6.0.0, #585), `MagnifierWhileHeld` (70, 6.0.0, #585), `CenterMouseSteering` (71, 6.1.0, #600), `ProblemRecording` (72, 6.1.0, #600: `ProblemRecordingMode` says what it does), `ToggleTouchController` (73, 6.1.0, #599), `ShowTouchControllerPad` (74, 6.1.0, #599: `TouchControllerPadStep` picks the pad), `TouchControllerWhileHeld` (75, 6.1.0, #599), `OpenMenu` (76, 7.0.0, #630: opens the menu of the slot whose number is in `OpenMenuId`).

`HeadphoneVolumeUp` / `HeadphoneVolumeDown` step the slot's headphone-jack hardware volume (`DeviceSlotConfig.HeadphoneVolume`) by 10%, clamped to 0–100, and persist like any other Audio card edit.

The Rumble / RumbleTrigger action's per-motor strength + hold/fade fields (`RumbleHoldMode`, `RumbleStrengthLeft`, `RumbleStrengthRight`, `RumbleHoldMs`, `RumbleFadeMs`) are `[XmlElement]` on `ActionData` and round-trip through disk. Both macro converters (`BuildActionData` save, `BuildMacroAction` load) carry them, and the runtime applies them via `MacroRumbleOverride.Fire*`.

| Property | Type | Default | Description |
|---|---|---|---|
| `Type` | `MacroActionType` | none | Full set listed above |
| `ButtonFlags` | `ushort` | `0` | Xbox button flags to press/release |
| `CustomButtons` | `string` | `null` | Hex-encoded Extended button words |
| `KeyCode` | `int` | `0` | Virtual key code (single key) |
| `KeyString` | `string` | `null` | Multi-key combo as `{Key1}{Key2}...` (e.g., `{LShiftKey}{A}`). Overrides `KeyCode`. |
| `DurationMs` | `int` | `50` | Hold duration in ms |
| `AxisValue` | `short` | `0` | Axis value for axis actions |
| `AxisTarget` | `MacroAxisTarget` | none | Which axis to target: `None`, `LeftStickX`, `LeftStickY`, `RightStickX`, `RightStickY`, `LeftTrigger`, `RightTrigger`, or a DualShock 3 button pressure (#530): `PressureButtonA`, `PressureButtonB`, `PressureButtonX`, `PressureButtonY`, `PressureLeftShoulder`, `PressureRightShoulder`, `PressureDPadUp`, `PressureDPadDown`, `PressureDPadLeft`, `PressureDPadRight`. Saved by member name |
| `AxisSource` | `MacroAxisSource` | none | `OutputController` (combined) or `InputDevice` (physical) |
| `SourceDeviceGuid` | `string` | `null` | Physical device GUID when `AxisSource == InputDevice` (N format) |
| `SourceDeviceAxisIndex` | `int` | `0` | Axis index on source device |
| `ProcessName` | `string` | `null` | Process name for AppVolume (e.g., "firefox") |
| `VolumeLimit` | `int` | `100` | Max volume % for SystemVolume/AppVolume (1–100) |
| `MouseSensitivity` | `float` | `10` | Mouse Move: pixels per millisecond at full deflection. Mouse Scroll: wheel notches per millisecond. The polling rate does not matter |
| `MouseButton` | `MacroMouseButton` | none | `Left`, `Right`, `Middle`, `X1`, `X2` |
| `InvertAxis` | `bool` | `false` | Invert axis value |
| `StickYCountsDown` | `bool?` | `null` | (7.1.0) What a step with a stick's Y of the virtual controller counts from: `true` for a Y that goes down, `false` for one that goes up. It gives the meaning of `InvertAxis` on a Mouse Move, Mouse Scroll, System Volume or App Volume step, and of `AxisValue` on a step that pushes the stick (`AxisSet`, `AxisHold`, `AxisAdd`, `AxisSetLatched`, `ToggleVcAxis`, `RepeatVcAxisWhileHeld`). Left out on every other step. A step without it is from 7.0.0 or before and counts from its controller's own Y, which goes down on Extended and Nintendo. In memory every step counts from up, so the load turns a step that counts from down around. The file and the profiles hold `true` for a step on an Extended or Nintendo controller, with the inversion or the value that 7.0.0 reads the same way, and `false` for any other. A copied step holds `false`, and so does one that an import or a program makes (`SettingsService.OfThisVersion`) |
| `WheelHorizontal` | `bool` | `false` | `MouseWheelTap`: tick the horizontal (`MOUSEEVENTF_HWHEEL`) lane instead of the vertical wheel. |
| `NudgeDx` / `NudgeDy` | `int` | `0` | `MouseNudge`: signed pixel delta per fire, screen frame (+x right, +y down). |
| `CycleStepsCsv` | `string` | `null` | `CycleTapList`: the ordered step list. |
| `CycleWrap` | `bool` | `false` | `CycleTapList`: wrap past the last step back to the first. |
| `PulseWhileLatched` | `bool` | `false` | Toggle latches: pulse the latched contribution on the turbo square wave (period `IntervalMs`) instead of holding solid, composing Steam's toggle + `hold_repeats`. |
| `AxisYieldToPhysical` | `bool` | `false` | (#237) Absolute axis holds: suppress the macro's write for the rest of the activation once the physical input moves the target past the yield threshold. |
| `LatchDirection` | `MacroLatchDirection` | `Toggle` | Latch write mode for `ToggleKey` / `ToggleMouseButton`. `Toggle` flips, `On` sets, `Off` clears. |
| `MouseX` / `MouseY` | `int` | `0` | (#9) `MoveMouseToScreenPosition` target in primary-monitor pixels. |
| `IntervalMs` | `int` | `100` | (#9) Turbo pulse period: the `RepeatKeyWhileHeld` interval, shared by the `RepeatVcButtonWhileHeld` square wave. The wave-1b actions add no DTO fields of their own, targeting through `ButtonFlags` / `CustomButtons` or `KeyCode` / `KeyString`. |
| `PressureScaledRate` | `bool` | `false` | (v4.3, #290) Master gate for pressure-scaled turbo. While on, the repeat rate follows the action's analog source between `SlowIntervalMs` (light press) and `IntervalMs` (full press). |
| `SlowIntervalMs` | `int` | `500` | (v4.3, #290) Light-press period in milliseconds. |
| `TurboRateCurve` | `string` | `"Linear"` | (v4.3, #290) Response curve shaping the 0..1 pressure before the rate interpolation: `Linear`, `Aggressive`, `Relaxed`, `Wide`, `ExtraWide`. |
| `PressureStartPercent` | `int` | `0` | (v4.3, #290) Pressure percent where the ramp leaves the slow rate. |
| `PressureEndPercent` | `int` | `100` | (v4.3, #290) Pressure percent where the ramp reaches the fast rate. |
| `ShowVolumeOsd` | `bool` | `true` | Show Windows volume flyout on changes |
| `LightbarR` / `LightbarG` / `LightbarB` | `byte` | `0xFF` | (v3.1) RGB override for `LightbarColor` action with `ColorSource = Fixed` |
| `LightbarHoldMode` | `MacroLightbarHoldMode` | `Reactive` | (v3.1) Reactive (decay-fade) or Sticky hold |
| `LightbarColorSource` | `MacroLightbarColorSource` | `Fixed` | (v3.1) `Fixed`, `RandomHue`, or `PaletteStep` |
| `LightbarHoldMs` | `int` | `0` | (v3.1) Hold window for Reactive holds |
| `LightbarFadeMs` | `int` | `600` | (v3.1) Fade window for Reactive holds |
| `LightbarPaletteCsv` | `string` | `""` | (v3.1) CSV of `RRGGBB` hex triplets for `PaletteStep` |
| `LightbarTargetMode` | `LightbarMode` | `Static` | (v3.1) Target mode for `LightbarModeSet` |
| `LightbarCycleModesCsv` | `string` | `"1,2,3,4,11,12,13"` | (v3.1) CSV of `LightbarMode` int values for `LightbarModeCycle` |
| `DisconnectTarget` | `MacroDisconnectTarget` | `TriggeringDevice` | (v3.6, #162) Which device(s) a `DisconnectController` action targets. See enum below. |
| `DisconnectDeviceGuid` | `string` | `null` | (v3.6, #162) Victim device GUID for `SpecificDevice` mode. Serialized as string, parsed to `Guid` on load. |
| `PointerCycleModesCsv` | `string` | `"Mouse,FpsMouse,Mouse43,Mouse169"` | (#203) CSV of pointer-mode names for `PointerModeCycle`. |
| `PointerSetMode` | `string` | `"Mouse"` | (#203) Target mode name for `PointerModeSet`. |
| `SwitchLayerMask` | `string` | `"Base"` | (#377) Layer mask a `SwitchLayer` action engages. `"Base"` returns to the base layer and clears the activator stack. A mask the slot no longer declares makes the action a no-op, and a layer rename retags this field. |
| `GuideLedPercent` | `int` | `100` | (#209) Brightness percent for `GuideLedBrightness`. |
| `DreamcastFrames` | `string` | `null` | (#469) Show Dreamcast Screen: the pictures in the order they show, each 192 bytes in image order as base64, joined by commas. |
| `DreamcastFrameMs` | `int` | `1000` | (#469) How long each picture shows, ms. The action holds it to a second at least, the adapter's EEPROM guard. |
| `DreamcastRepeat` | `int` | `1` | (#469) How many times the pictures play, 1 at least. |
| `ScreenKind` | `KeyboardScreenKind` | `Monochrome` | (#519) The kind of keyboard screen Show Keyboard Screen and Keyboard Screen Mode act on. |
| `ScreenFrames` | `string` | `null` | (#519) Show Keyboard Screen: the pictures in the order they show, each a PNG at the kind's size in base64, joined by commas. |
| `ScreenFrameMs` | `int` | `1000` | (#519) How long each picture shows, ms. |
| `ScreenRepeat` | `int` | `1` | (#519) How many times the pictures play, 0 to 1000. `0` keeps them playing until another Show Keyboard Screen or Keyboard Screen Mode action. |
| `ScreenOverlayNumber` | `int` | `0` | (#560) The Screen Overlay the action acts on, by its number, or `0` for every overlay. A macro on any slot reaches it. The keyboard screen actions read it for an overlay target too. |
| `CrosshairNumber` | `int` | `0` | (6.0.0, #585) The crosshair a Toggle Crosshair action toggles, 1 to 10, or `0` for every crosshair. |
| `ScreenMode` | `KeyboardScreenMode` | `Lightbar` | (#519) The mode Keyboard Screen Mode switches to. |
| `StopwatchAction` | `KeyboardScreenStopwatchAction` | `StartPause` | (#519) Stopwatch: start or pause, or reset. |
| `PanDirection` | `KeyboardScreenPanDirection` | `Right` | (#519) Pan Keyboard Screen Picture's direction. |
| `PanStep` | `int` | `16` | (#519) How far one pan moves, in the picture's pixels. |
| `TriggerEffectSide` | `MacroTriggerEffectSide` | `Right` | (#531) The trigger an Adaptive Trigger Effect plays on, or its Stop ends: `Right`, `Left`, `Both`. Append-only. |
| `TriggerEffectMode` | `int` | `13` | (#531) The DSX trigger mode, as `GameModProtocol.TryEncodeTrigger` takes it. 13 is Feedback. |
| `TriggerEffectParameters` | `string` | `null` | (#531) The effect's values in the encoder's order, comma-separated. Saved for `TriggerEffect` alone. A short list takes the effect's starting values for the rest. |
| `TriggerEffectHold` | `MacroTriggerEffectHold` | `UntilRelease` | (#531) `Duration`, `UntilRelease` or `UntilStopped`. Append-only. |
| `TriggerEffectMs` | `int` | `500` | (#531) The effect's length for `Duration`, 1 to 60,000 ms. |
| `ProfileShortcutMode` / `ProfileShortcutName` | `SwitchProfileMode` / `string` | `0` / `null` | (#561) Profile Shortcut: what it does, and the profile's name when it names one. |
| `ProblemRecordingMode` | `ProblemRecordingMode` | `Toggle` | (6.1.0, #600) Problem Recording, by name: `Toggle` starts a recording or stops the one that runs, `Mark` puts a marker into the recording, `SaveLastMinute` writes what Keep the Last 60 Seconds holds. Written only when not `Toggle`. |
| `TouchControllerPadStep` / `TouchControllerPadName` | `TouchControllerPadStep` / `string` | `Next` / `null` | (6.1.0, #599) Show Touch Controller Pad, by name: `Named` (the pad of `TouchControllerPadName`), `Next` or `Previous` (round from the last or first pad). Written only for that step, the name only when set. |
| `OpenMenuId` | `int` | `0` | (7.0.0, #630) The `MenuId` of the menu an Open Menu step opens on the macro's own slot. Written only for that step and only when it names a menu. A number the slot no longer has makes the step a no-op. |
| `KeyColorTargets` | `string` | `null` | (#557) Set Key Colors and Clear Key Colors: the lights named, in the order picked (`"kUU"`, `"gNAME"`, `"all"`). The lights' color is `LightbarR` / `LightbarG` / `LightbarB`. |
| `KeyColorStyle` | `MacroKeyColorStyle` | `Steady` | (#557) `Steady` (the color until the action ends), `Fade` (dimming to off over the action's time) or `Countdown` (the keys going dark one by one, the last one picked first). Saved by name, append-only. |
| `KeyColorHold` / `KeyColorMs` | `MacroKeyColorHold` / `int` | `Duration` / `3000` | (#557) How long the colors hold: `Duration` (for `KeyColorMs` ms, the only hold Fade and Countdown take), `UntilRelease` (until the trigger is let go) or `UntilCleared` (until a Clear Key Colors action). |
| `KeyColorRest` / `KeyRestR` / `KeyRestG` / `KeyRestB` | `MacroKeyColorRest` / `byte` | `Keep` / `0` | (#557) What the lights the action leaves out show: `Keep` (their own colors), `Off`, or `Color` (the second color in the three bytes). |
| `SoundFilePath` | `string` | `null` | (#83) Sound file path for `PlaySound`. |
| `SoundVolume` | `int` | `100` | (#83) Per-action sound volume percentage (0–100). `0` is muted and survives a load. |
| `SoundLoop` | `bool` | `false` | (#83) Loop the sound until `SoundStop` / trigger release. |
| `SetGyroEngagedMode` | `MacroSetGyroEngagedMode` | `Toggle` | Write mode for `SetGyroEngaged` (`Toggle` / `On` / `Off`). |
| `RumbleHoldMode` | `MacroRumbleHoldMode` | `Reactive` | (#102) Reactive (pulse + decay) or Sticky hold for `Rumble` / `RumbleTrigger`. |
| `RumbleStrengthLeft` | `int` | `100` | (#102) Left (heavy) motor strength 0–100. |
| `RumbleStrengthRight` | `int` | `100` | (#102) Right (light) motor strength 0–100. |
| `RumbleHoldMs` | `int` | `100` | (#102) Full-strength hold window for Reactive rumble, ms. |
| `RumbleFadeMs` | `int` | `200` | (#102) Fade-out window for Reactive rumble, ms. |
| `CursorRecenterMode` | `CursorRecenterMode` | `XAndY` | (#108) Which axes a `MouseRecenter` action snaps to center. |
| `CursorPinMode` | `CursorPinMode` | `XAndY` | (#109) Which axes a `MouseFixPosition` action pins. |
| `CursorPinX` | `int` | `0` | (#109) Pin target X in primary-monitor pixels. |
| `CursorPinY` | `int` | `0` | (#109) Pin target Y in primary-monitor pixels. |
| `CursorClampMode` | `CursorClampMode` | `XAndY` | (#110) Which axes a `MouseLimitRegion` action clamps. |
| `CursorClampInsetX` | `int` | `50` | (#110) Per-edge X inset for the region clamp, pixels. |
| `CursorClampInsetY` | `int` | `50` | (#110) Per-edge Y inset for the region clamp, pixels. |
| `CursorClampOffsetX` / `CursorClampOffsetY` | `int` | `0` | Pixels the region sits right of and below the screen's center. |
| `ProgramPath` | `string` | `null` | Program/file path for a `RunProgram` action. |
| `ProgramArgs` | `string` | `null` | Command-line arguments for `RunProgram`. |
| `ProgramWorkingDir` | `string` | `null` | Working folder for `RunProgram`. |
| `TextContent` | `string` | `null` | (#201) Plain text a `TextBlock` action types out. Line endings normalized to LF, C0 controls stripped. |
| `TextPerCharDelayMs` | `int` | `0` | (#201) Milliseconds between typed characters. `0` = one batched call. |

**MacroDisconnectTarget enum** (`PadForge.App/ViewModels/MacroItem.cs`). The `DisconnectTarget` field serializes this enum and carries all four modes:

| Value | Name | Description |
|---|---|---|
| 0 | `TriggeringDevice` | The device(s) named by the macro's trigger entries. No-ops when the trigger names no device (Always / expression triggers). |
| 1 | `SpecificDevice` | The device picked in `DisconnectDeviceGuid`. |
| 2 | `SlotDevices` | Every Bluetooth-pathed device mapped to this macro's pad slot. |
| 3 | `AllDevices` | Every Bluetooth-pathed device PadForge knows. |

Both converters map `DisconnectTarget` + `DisconnectDeviceGuid`: `BuildActionData` (save, VM to DTO) and `BuildMacroAction` (load, DTO to VM).

---

## ProfileData

**File:** `PadForge.App/Services/SettingsService.cs` (top-level class co-located in the service file)

Per-application profile. Complete snapshot of device assignments, PadSettings, macros, slot topology, Extended/MIDI configs, and server settings.

### Complete Property Reference

```csharp
public class ProfileData
{
    [XmlAttribute] public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [XmlElement] public string Name { get; set; } = "New Profile";
    [XmlElement] public string ExecutableNames { get; set; } = string.Empty;

    // v4.4 (#365), a rate in Hz since 6.0.0: per-profile polling rate.
    // 0 = follow the global setting. Authored like Name and ExecutableNames,
    // skipped by the state-save copy.
    [XmlElement] public int PollingRateOverrideHz { get; set; }
    // 6.0.0: the pre-6 interval in ms, read once and never written.
    [XmlElement("PollingRateOverrideMs")][DefaultValue(0)]
    public int LegacyPollingIntervalOverrideMs { get; set; }

    // #591: the profile's game look, null when it wears none. Authored.
    [XmlElement] public ProfileGameLook GameLook { get; set; }
    // Written true with every profile. A profile from before HIDMaestro
    // 2.4.1 has none, and its plain DualShock 3 slots are filled once.
    [XmlElement] public bool DualShock3PressureFilled { get; set; } = true;

    // Device-to-slot assignments captured with the profile
    [XmlArray("Entries")][XmlArrayItem("Entry")]
    public ProfileEntry[] Entries { get; set; }

    [XmlArray("ProfilePadSettings")][XmlArrayItem("PadSetting")]
    public PadSetting[] PadSettings { get; set; }

    // v3.2: per-VC mapping tables (multi-source rows + shift layers)
    [XmlArray("ProfileSlotMappingSets")][XmlArrayItem("MappingSet")]
    public MappingSet[] SlotMappingSets { get; set; }

    [XmlArray("ProfileMacros")][XmlArrayItem("Macro")]
    public MacroData[] Macros { get; set; }

    // Slot topology
    [XmlArray("ProfileSlotCreated")][XmlArrayItem("Created")]
    public bool[] SlotCreated { get; set; }
    [XmlArray("ProfileSlotEnabled")][XmlArrayItem("Enabled")]
    public bool[] SlotEnabled { get; set; }
    [XmlArray("ProfileSlotControllerTypes")][XmlArrayItem("Type")]
    public int[] SlotControllerTypes { get; set; }

    // v3.0+: per-slot HM profile slug
    [XmlArray("ProfileSlotProfileIds")][XmlArrayItem("Id")]
    public string[] SlotProfileIds { get; set; }

    // Per-slot 3D preview appearance. Null lets a legacy PadSetting map migrate.
    [XmlArray("ProfileSlotModel3DAppearances")][XmlArrayItem("Appearance")]
    public string[] SlotModel3DAppearances { get; set; }

    // Per-slot type-specific config
    [XmlArray("ProfileExtendedConfigs")][XmlArrayItem("ExtendedConfig")]
    public ExtendedSlotConfigData[] ExtendedConfigs { get; set; }
    [XmlArray("ProfileMidiConfigs")][XmlArrayItem("MidiConfig")]
    public MidiSlotConfigData[] MidiConfigs { get; set; }
    // v4 (#205): per-slot KB+M surfaces and SOCD / Snap-Tap
    [XmlArray("ProfileKbmConfigs")][XmlArrayItem("KbmConfig")]
    public KbmSlotConfigData[] KbmConfigs { get; set; }
    // Per-(slot, device) config (adaptive triggers, lighting, audio, tone
    // filter). Renamed from ProfilePlayStationConfigs in v4.
    [XmlArray("ProfileDeviceSlotConfigs")][XmlArrayItem("Config")]
    public DeviceSlotConfigData[] DeviceSlotConfigs { get; set; }
    // Read-only pre-v4 spelling. Migrated forward on load, never serialized.
    [XmlArray("ProfilePlayStationConfigs")][XmlArrayItem("PlayStationConfig")]
    public DeviceSlotConfigData[] LegacyDeviceSlotConfigs { get; set; }
    public bool ShouldSerializeLegacyDeviceSlotConfigs() => false;
    // v3.3: per-profile custom touchpad gestures
    [XmlArray("TouchpadGestures")][XmlArrayItem("Gesture")]
    public TouchpadCustomGesture[] TouchpadGestures { get; set; }

    // Per-group visual slot order (XmlArray name kept as
    // "ProfileMicrosoftSlotOrder" for v2 back-compat)
    [XmlArray("ProfileMicrosoftSlotOrder")][XmlArrayItem("PadIndex")]
    public int[] XboxSlotOrder { get; set; }
    [XmlArray("ProfilePlayStationSlotOrder")][XmlArrayItem("PadIndex")]
    public int[] PlayStationSlotOrder { get; set; }
    [XmlArray("ProfileNintendoSlotOrder")][XmlArrayItem("PadIndex")]
    public int[] NintendoSlotOrder { get; set; }
    [XmlArray("ProfileExtendedSlotOrder")][XmlArrayItem("PadIndex")]
    public int[] ExtendedSlotOrder { get; set; }
    [XmlArray("ProfileKeyboardMouseSlotOrder")][XmlArrayItem("PadIndex")]
    public int[] KeyboardMouseSlotOrder { get; set; }
    [XmlArray("ProfileMidiSlotOrder")][XmlArrayItem("PadIndex")]
    public int[] MidiSlotOrder { get; set; }
    [XmlArray("ProfileVrSlotOrder")][XmlArrayItem("PadIndex")]
    public int[] VrSlotOrder { get; set; }

    // Server toggles
    [XmlElement] public bool EnableDsuMotionServer { get; set; }
    [XmlElement] public int DsuMotionServerPort { get; set; } = 26760;
    [XmlElement] public bool EnableGameModServer { get; set; }                        // #529
    [XmlElement] public int GameModServerPort { get; set; } = GameModServer.DefaultPort; // 6969
    [XmlElement] public bool GameModDsxStandIn { get; set; }
    [XmlElement] public bool EnableGameTelemetry { get; set; }                        // #531
    [XmlElement] public int GameTelemetryPort { get; set; } = 20777;
    [XmlElement] public GameTelemetryFormat GameTelemetryFormat { get; set; }
    [XmlElement] public string GameTelemetryCustomFormat { get; set; } = string.Empty;
    [XmlElement] public int GameTelemetryForwardPort { get; set; }
    [XmlElement] public int GameTelemetryFullSpeed { get; set; } = 300;
    [XmlElement] public bool EnableWebController { get; set; }
    [XmlElement] public int WebControllerPort { get; set; } = 8080;

    // v3.2: on-screen touchpad overlay per-profile state
    [XmlElement] public bool EnableTouchpadOverlay { get; set; }
    // #599: the Touch Controller and the pad it shows in this profile.
    [XmlElement] public bool EnableTouchController { get; set; }
    [XmlElement] public string TouchControllerPadId { get; set; } = string.Empty;
    // v4.1 (#9): radial / touch menu overlay, per-profile copy. Default on.
    [XmlElement] public bool EnableMenuOverlay { get; set; } = true;
    // v4.2: per-profile copies of the two display-only overlays.
    [XmlElement] public bool EnableShiftLayerFlyout { get; set; } = true;
    [XmlElement] public bool EnableProfileOverlay { get; set; } = true;
    // #600: the device overlays and the controllers overlay, under their #600 names.
    [XmlElement("EnableDeviceDisconnectedNote")] public bool EnableDeviceDisconnectedOverlay { get; set; }
    [XmlElement("EnableDeviceConnectedNote")] public bool EnableDeviceConnectedOverlay { get; set; }
    [XmlElement("EnableControllersNote")] public bool EnableControllersOverlay { get; set; } = true;
    // #623: the Unmapped Device Overlay and its kinds, the Duration and the Output.
    [XmlElement] public bool EnableUnmappedDeviceOverlay { get; set; }
    [XmlElement] public int UnmappedDeviceOverlayKinds { get; set; } = 7;
    [XmlElement] public int OverlayDurationSeconds { get; set; } = 2;
    [XmlElement] public int OverlayOutput { get; set; }

    // #494: the retired vendor switches' opinions. Read once by
    // PeripheralSwitchMigration, cleared, and never written again
    // (each ShouldSerialize method returns false).
    [XmlElement] public bool? EnableChromaLightbar { get; set; }
    [XmlElement] public bool? EnableLightsyncLightbar { get; set; }
    [XmlElement] public bool? EnableSensaHaptics { get; set; }
    // Nullable, authored legs of the global service toggles. null = no opinion.
    [XmlElement] public bool? EnableHeadTracking { get; set; }          // UDP input
    [XmlElement] public bool? EnableHeadTrackingFreeTrack { get; set; } // FreeTrack input
    // False on profiles saved before the two inputs split. Load converts them once.
    [XmlElement] public bool HeadTrackingIndependentInputs { get; set; }

    [XmlElement] public double TouchpadOverlayOpacity { get; set; } = 0.25;
    [XmlElement] public int TouchpadOverlayMonitor { get; set; }
    [XmlElement] public double TouchpadOverlayLeft { get; set; } = -1;
    [XmlElement] public double TouchpadOverlayTop { get; set; } = -1;
    [XmlElement] public double TouchpadOverlayWidth { get; set; } = 500;
    [XmlElement] public double TouchpadOverlayHeight { get; set; } = 250;

    // Screen Overlays (#560), crosshairs and magnifier (6.0.0, #585)
    [XmlArray("ScreenOverlays")][XmlArrayItem("Overlay")]
    public ScreenOverlayData[] ScreenOverlays { get; set; }
    [XmlArray("Crosshairs")][XmlArrayItem("Crosshair")]
    public CrosshairData[] Crosshairs { get; set; }
    [XmlElement] public MagnifierData Magnifier { get; set; }

    // v4.1 (#9): Steam Workshop import provenance. Null on non-imported profiles.
    [XmlElement("SteamWorkshopSource")]
    public SteamWorkshopSource WorkshopSource { get; set; }
}
```

| Property | Type | Description |
|---|---|---|
| `Id` | `string` (attribute) | GUID without hyphens |
| `Name` | `string` | Display name |
| `ExecutableNames` | `string` | Pipe-separated exe paths for auto-switching |
| `PollingRateOverrideHz` | `int` | (v4.4, #365, a rate since 6.0.0) Per-profile polling rate in passes a second, 60 to 10000. The profile dialog's Polling Rate list offers the global rate, the eight levels from 125 to 10000 Hz and a custom rate (`PollingRateLevels.Choices` with `withGlobal`). `0` = no opinion, follow the global `PollingRateHz`, which is what every pre-#365 profile deserializes to. Authored, not snapshotted: `SaveActiveProfileState`'s field copy skips it like `Name` and `ExecutableNames`, and the default profile never carries one. `InputService.ApplyEffectivePollingRate`, the one writer of the live rate, resolves it through `PollingRates.Resolve(override, global)` at engine start, on a Settings change, on every profile switch (`ResetRuntimeStateForProfileSwitch`), and on an edit of the active profile. |
| `LegacyPollingIntervalOverrideMs` | `int` | (6.0.0) XML `<PollingRateOverrideMs>`, the interval of a profile saved before PadForge 6, 1 to 16 ms. `MigrateLegacySchema` turns it into `PollingRateOverrideHz` with `PollingRates.FromIntervalMs` when the profile holds no rate, then zeroes it, and `[DefaultValue(0)]` keeps it out of the file. |
| `Entries` | `ProfileEntry[]` | Device-to-slot assignments |
| `PadSettings` | `PadSetting[]` | Deep-cloned, checksum-deduplicated PadSettings |
| `SlotMappingSets` | `MappingSet[]` | (v3.2) Per-VC mapping tables. Null on profiles saved before multi-source landed. `ApplyProfile` falls back to the legacy migrator in that case. |
| `Macros` | `MacroData[]` | Per-slot macros (via PadIndex) |
| `SlotCreated` | `bool[]` | Slot topology. Null on old profiles (topology skipped). |
| `SlotEnabled` | `bool[]` | Slot enabled states. Null on old profiles. |
| `SlotControllerTypes` | `int[]` | Per-slot controller types. Null on old profiles. |
| `SlotProfileIds` | `string[]` | (v3.0) Per-slot HM profile slug. Null on profiles saved by v2.x. |
| `SlotModel3DAppearances` | `string[]` | Per-slot 3D preview appearance, XML `<ProfileSlotModel3DAppearances><Appearance/>`. Null on older profiles, which resolve their appearance from the legacy `PadSetting.Model3DAppearances` map on load (`SlotAppearancePersistence.ResolveProfile`). |
| `ExtendedConfigs` | `ExtendedSlotConfigData[]` | Extended slot configs for this profile, and the axes that count down of its Nintendo slots |
| `MidiConfigs` | `MidiSlotConfigData[]` | MIDI configs for this profile |
| `DeviceSlotConfigs` | `DeviceSlotConfigData[]` | Per-(slot, device) config (adaptive triggers, lighting, audio, tone filter), a lit mouse's or keyboard's Control This Device’s Lighting switch and Lighting Hold (`PeripheralLightingEnabled`, `PeripheralClaimLevel`, #494) and Keep the Game’s Color (`GameColorHoldSeconds`, #629) included. XML `<ProfileDeviceSlotConfigs><Config/>`. Renamed from `ProfilePlayStationConfigs` in v4. The legacy spelling loads read-only via `LegacyDeviceSlotConfigs`. |
| `KbmConfigs` | `KbmSlotConfigData[]` | (#205) Per-slot KB+M surfaces and SOCD / Snap-Tap config. XML `<ProfileKbmConfigs><KbmConfig/>`. |
| `TouchpadGestures` | `TouchpadCustomGesture[]` | (v3.3) Per-profile custom touchpad gestures. XML `<TouchpadGestures><Gesture/>`. Null on profiles predating v3.3. |
| `XboxSlotOrder` / `PlayStationSlotOrder` / `NintendoSlotOrder` / `ExtendedSlotOrder` / `KeyboardMouseSlotOrder` / `MidiSlotOrder` / `VrSlotOrder` | `int[]` | Per-group visual slot order at profile-save time. Null on profiles predating per-group ordering. The Xbox array's XML name is `ProfileMicrosoftSlotOrder` for v2 back-compat. |
| `EnableDsuMotionServer` | `bool` | DSU server state |
| `DsuMotionServerPort` | `int` | DSU port (default: 26760) |
| `EnableGameModServer` | `bool` | (#529) Game mod server state |
| `GameModServerPort` | `int` | (#529) Game mod server port (default: 6969). A profile holding a value outside 1024-65535 leaves the port alone on apply |
| `GameModDsxStandIn` | `bool` | (#529) DSX.exe stand-in state |
| `EnableGameTelemetry` | `bool` | (#531) Game Telemetry state |
| `GameTelemetryPort` / `GameTelemetryFormat` / `GameTelemetryCustomFormat` / `GameTelemetryForwardPort` / `GameTelemetryFullSpeed` | `int` / `GameTelemetryFormat` / `string` / `int` / `int` | (#531) The game, ports and Full Speed, applied before the switch. Out-of-range numbers leave the current values alone, and a custom format the list lacks reads as `Auto`. The custom formats themselves stay global |
| `EnableWebController` | `bool` | Web controller state |
| `WebControllerPort` | `int` | Web controller port (default: 8080). A profile applied while Remote Play is on leaves the port in use alone and is still saved with its own (`ProfileWebPort`) |
| `EnableTouchpadOverlay` | `bool` | (v3.2) Touchpad overlay window enable state |
| `EnableTouchController` / `TouchControllerPadId` | `bool` / `string` | (6.1.0, #599) Whether the Touch Controller shows its pad in this profile, and the store id of that pad, so a game's profile shows that game's pad. Off and empty in a profile from before them. The id is written only when a pad is chosen. |
| `GameLook` | `ProfileGameLook` | (#591) The profile's game look, or null when it wears none: the game's Steam `AppId` and `Game` name, and the colors `Background`, `Accent`, `Secondary` and `Attention` as `#RRGGBB`, all attributes. The picture is kept in the GameLooks folder beside PadForge (`GameLookStore`), so the profile holds a few short values. Authored like the pictures: no state save copies it. |
| `DualShock3PressureFilled` | `bool` | (6.1.0) Written true with every profile. A profile stored or exported before HIDMaestro 2.4.1 has none, and its plain DualShock 3 (SIXAXIS) slots' empty pressure rows are filled once, at the load or the import that reads it (`DualShock3PressureFill`). |
| `EnableMenuOverlay` | `bool` | (v4.1, #9) Menu overlay enable state. Default `true`. |
| `EnableShiftLayerFlyout` | `bool` | (v4.2) Shift-layer flyout enable state. Default `true`. |
| `EnableProfileOverlay` | `bool` | (v4.2) Profile-switch overlay enable state. Default `true`. |
| `EnableDeviceDisconnectedOverlay` / `EnableDeviceConnectedOverlay` / `EnableControllersOverlay` | `bool` | (#600) The device and controllers overlays in this profile, saved as `EnableDeviceDisconnectedNote`, `EnableDeviceConnectedNote` and `EnableControllersNote`. Defaults `false`, `false`, `true`. A profile without the controllers switch takes it from its own other overlays. |
| `EnableUnmappedDeviceOverlay` / `UnmappedDeviceOverlayKinds` | `bool` / `int` | (#623) The Unmapped Device Overlay and its kinds in this profile. Defaults `false` and 7 (Gamepad, Joystick and Wheel). |
| `OverlayDurationSeconds` / `OverlayOutput` | `int` / `int` | (#623) The Duration and the Output in this profile. Defaults 2 and 0 (PadForge's window). |
| `EnableChromaLightbar` / `EnableLightsyncLightbar` / `EnableSensaHaptics` | `bool?` | (v4.4, #373 / #382 / #374) The retired vendor switches' opinions in this profile. `PeripheralSwitchMigration` (#494) reads each once at load. It assigns the matching vendor row in this profile when the opinion was on, or when the profile has none and the global value was on, then clears the opinion. Never written again: each `ShouldSerialize` method returns false (`SettingsService.cs` lines 9916, 9922 and 9929). |
| `EnableHeadTracking` | `bool?` | (v4.4, #355) The OpenTrack UDP input. `null` = no opinion, the global `AppSettings.HeadTrackingEnabled` stands, and every profile saved before the field reads as `null`. A plain `bool` here would read as `false` in every pre-existing profile, and the first profile switch would turn the input off. Authored: the profile records a value when the Head Tracking switch changes while it is active, and no snapshot builder invents one, so the default snapshot and a Save As copy start with no opinion. The port, the OpenXR input, and the ranges stay global. |
| `EnableHeadTrackingFreeTrack` | `bool?` | The FreeTrack input, same contract. |
| `HeadTrackingIndependentInputs` | `bool` | False on profiles saved while `EnableHeadTracking` was one master switch for both inputs. `MigrateHeadTrackingInputs` converts such a profile once at load: a stored master opinion also becomes a FreeTrack opinion, gated by the old global FreeTrack preference. |
| `TouchpadOverlayOpacity` | `double` | (v3.2) 0.0–1.0. Default 0.25. |
| `TouchpadOverlayMonitor` | `int` | (v3.2) Monitor index the overlay is pinned to |
| `TouchpadOverlayLeft` / `Top` / `Width` / `Height` | `double` | (v3.2) Overlay window position and size. `-1` defaults to centered. |
| `DreamcastPicture` | `string` | (#469) The profile's Dreamcast screen picture, 192 bytes in image order as base64. The Default profile keeps its own on `AppSettings.DefaultProfileDreamcastPicture`. |
| `KeyboardScreenPicture` | `string` | (#519) The profile's keyboard screen picture, a stored path. The Default profile keeps its own on `AppSettings.DefaultProfileKeyboardScreenPicture`. |
| `ScreenOverlays` | `ScreenOverlayData[]` | (5.3.0, #560) The profile's Screen Overlays, the shape of `AppSettings.ScreenOverlays`. |
| `Crosshairs` | `CrosshairData[]` | (6.0.0, #585) The profile's crosshairs, the shape of `AppSettings.Crosshairs`. |
| `Magnifier` | `MagnifierData` | (6.0.0, #585) The profile's magnifier, the shape of `AppSettings.Magnifier`. |
| `WorkshopSource` | `SteamWorkshopSource` | (v4.1, #9) Steam Workshop import provenance, serialized as `<SteamWorkshopSource>`. Null on non-imported profiles. |

### SteamWorkshopSource (v4.1, #9)

**File:** `PadForge.App/Services/SettingsService.cs` (top-level class co-located in the service file)

Provenance for a profile imported from the Steam Workshop. All members are `[XmlElement]`: `PublishedFileId` (ulong), `AppId` (int), `GameName`, `Title`, `TimeUpdated` (unix seconds of the Workshop item at import), `ImportedAt` (UTC), `TranslationSummary` (the `TranslationReport` digest).

Identity-scoped like `Id` / `Name` / `ExecutableNames`: the runtime snapshot copiers (`UpdateActiveProfileSnapshot`, the `InputService` copy-back, and the 250 ms autosave twin) exclude it by design, and `SnapshotCurrentProfile` never captures it, so a Save As fork carries no provenance. Compaction preserves it. Consumed only by the Settings "Check Imported Profiles for Updates" flow, which compares the live `time_updated` against the stored value. See [Steam Workshop Config Import Internals](steam-workshop-import-internals.md).

### ProfileEntry

Device-to-slot link within a profile:

```csharp
public class ProfileEntry
{
    [XmlElement] public Guid InstanceGuid { get; set; }
    [XmlElement] public Guid ProductGuid { get; set; }
    [XmlElement] public int MapTo { get; set; }
    [XmlElement] public string PadSettingChecksum { get; set; }
    // What a Bliss-Box port still owes this assignment, and the targets it
    // leaves as the user left them (#469). None writes nothing.
    [XmlElement][DefaultValue(BlissBoxOwedMapping.None)]
    public BlissBoxOwedMapping BlissBoxOwed { get; set; }
    [XmlArray][XmlArrayItem("Target")]
    public string[] BlissBoxKeptTargets { get; set; }
    // The controller a Bliss-Box port's rows were last made for.
    [XmlElement] public string BlissBoxMappedFor { get; set; }
    // The inputs the automatic rows were made over, and what the user cleared of them.
    [XmlElement] public string AutoMappedInputs { get; set; }
    [XmlElement] public string UnmappedInputs { get; set; }
    // 6.1.0: this assignment's plain DualShock 3 pressure fill is owed
    // (UserSetting.DualShock3PressureOwed). False writes nothing.
    [XmlElement][DefaultValue(false)]
    public bool DualShock3PressureOwed { get; set; }
}
```

`ProductGuid` enables fallback matching when `InstanceGuid` changes (e.g., BT reconnect, different USB port) and when the profile comes from another PC ([ApplyProfile](services-layer.md#applyprofileprofiledata-profile-public), step 5).

### GlobalMacroData

**File:** `PadForge.App/Services/SettingsService.cs` (top-level class co-located in the service file)

A global (not per-slot) macro entry. Currently used for profile shortcuts and window toggle. Serialized inside `<GlobalMacros>` in the XML.

```csharp
public class GlobalMacroData
{
    [XmlAttribute] public string Id { get; set; } = Guid.NewGuid().ToString("N");
    [XmlElement]   public SwitchProfileMode SwitchMode { get; set; }
    [XmlElement]   public string TargetProfileId { get; set; }
    [XmlElement]   public Guid TriggerDeviceGuid { get; set; }

    [XmlArray("TriggerEntries")][XmlArrayItem("Entry")]
    public TriggerButtonEntry[] TriggerEntries { get; set; }

    // Legacy migration fields (read-only, cleared after migration)
    [XmlArray("TriggerButtons")][XmlArrayItem("Index")]
    public int[] LegacyTriggerRawButtons { get; set; }
}
```

| Property | Type | Description |
|----------|------|-------------|
| `Id` | `string` (attribute) | GUID without hyphens |
| `SwitchMode` | `SwitchProfileMode` | What the shortcut does. See enum below |
| `TargetProfileId` | `string` | For `Specific` mode: target profile ID. `null` = default profile. |
| `TriggerDeviceGuid` | `Guid` | Legacy device filter. `Guid.Empty` = any device. |
| `TriggerEntries` | `TriggerButtonEntry[]` | Per-button device-tracked combo entries |
| `LegacyTriggerRawButtons` | `int[]` | Old flat button indices. Migrated to `TriggerEntries` on load via `MigrateLegacyTrigger()`. |

**Legacy migration:** `MigrateLegacyTrigger()` converts `LegacyTriggerRawButtons` into `TriggerButtonEntry[]`, copying the top-level `TriggerDeviceGuid` into each entry's `DeviceInstanceGuid`. `LoadAppSettings` calls it once per global macro, and it nulls the legacy array, so the next save writes only `TriggerEntries`.

### SwitchProfileMode

```csharp
public enum SwitchProfileMode
{
    Specific,           // Switch to a specific profile (TargetProfileId)
    Next,               // Cycle forward through profiles
    Previous,           // Cycle backward through profiles
    ToggleWindow,       // Show/hide the main window (no profile change)
    ToggleVCsDisabled,  // (v3.2) Disable / re-enable every created virtual controller
}
```

`ToggleWindow` supports controller-based window toggle without a profile switch. The engine sets `InputManager.PendingToggleWindow` instead of `PendingProfileSwitchId`. `ToggleVCsDisabled` (new in 3.2) bulk-flips every created slot's `SlotEnabled` state with one combo press. If any slot is enabled the combo disables all of them. If every slot is already disabled it enables them all. A bottom-of-screen flyout confirms the new state.

### TriggerButtonEntry

**File:** `PadForge.App/Services/SettingsService.cs` (top-level class co-located in the service file)

A single input in a global macro trigger combo. Each entry tracks which physical device it was recorded from, enabling cross-device combos (e.g., a gamepad button + a keyboard key).

```csharp
public class TriggerButtonEntry
{
    [XmlElement] public int ButtonIndex { get; set; }
    [XmlElement] public Guid DeviceInstanceGuid { get; set; }
    [XmlElement] public Guid DeviceProductGuid { get; set; }
    [XmlElement] public bool IsAxis { get; set; }
    [XmlElement] public int AxisIndex { get; set; }
    [XmlElement] public float AxisThreshold { get; set; } = 0.5f;
    [XmlElement] public AxisTriggerDirection AxisDirection { get; set; }
    [XmlElement, DefaultValue(-1)] public int PovIndex { get; set; } = -1;
    [XmlElement, DefaultValue(-1)] public int PovAngle { get; set; } = -1;
}
```

| Field | Type | Description |
|-------|------|-------------|
| `ButtonIndex` | `int` | Raw button index on the source device (when `IsAxis = false`) |
| `DeviceInstanceGuid` | `Guid` | Instance GUID of the device this entry was recorded from. `Guid.Empty` means any device |
| `DeviceProductGuid` | `Guid` | Product GUID. On an any-device entry, a non-empty value limits the match to devices of that product |
| `IsAxis` | `bool` | `true` = axis trigger, `false` = button trigger |
| `AxisIndex` | `int` | Axis index on the source device (when `IsAxis = true`) |
| `AxisThreshold` | `float` | Normalized threshold (0.0–1.0), default 0.5. The recorder stores the recorded position with a margin, so the value already encodes the direction |
| `AxisDirection` | `AxisTriggerDirection` | Which direction the axis must deflect |
| `PovIndex` | `int` | (7.0.0) The hat this entry reads, 0 for a gamepad's D-pad. `-1` for a button or an axis. An entry with a hat has no button |
| `PovAngle` | `int` | (7.0.0) The hat's recorded direction in centidegrees, 0 up and 9000 right |

### AxisTriggerDirection

```csharp
public enum AxisTriggerDirection
{
    Positive,  // Normalized axis at or above AxisThreshold (e.g., stick right, trigger pulled)
    Negative   // Normalized axis at or below AxisThreshold (e.g., stick left)
}
```

### Profile Snapshot Mechanism

`UpdateActiveProfileSnapshot()` captures current runtime state:

1. **Entries:** Creates `ProfileEntry` for each UserSetting that carries a PadSetting.
2. **PadSettings:** Deep clones (`CloneDeep()`), deduplicated by checksum via `HashSet`.
3. **MappingSets:** Deep clones every slot's `MappingSet` through `InputService.CloneMappingSetDeep`.
4. **Slot topology:** Clones `SlotCreated`/`SlotEnabled`, collects `OutputType`, `ProfileId` and the slot appearance per PadViewModel, and copies the seven per-group slot orders.
5. **Type configs:** Snapshots the Extended configs of created Extended slots, plus the per-(slot, device), MIDI and KB+M configs.
6. **Macros:** `BuildMacroData()`, so macro edits persist into the active profile.
7. **Server and overlay settings:** the DSU, game mod, game telemetry and web controller states, the Touchpad Overlay switch and geometry, (6.1.0, #599) the Touch Controller's switch and `TouchControllerPadId`, the overlay switches, the Unmapped Device Overlay's kinds, the overlay Duration and Output (#600, #623), the Screen Overlays, crosshairs and magnifier, and the custom touchpad gestures.
8. **Service toggles:** Refreshes a nullable leg from the live value only when the profile already holds an opinion. It never creates one.

Identity members (`Id`, `Name`, `ExecutableNames`, `WorkshopSource`) are never rewritten, and authored members (`GameLook`, the pictures, `PollingRateOverrideHz`) are not copied by a state save.

Called during `Save()` after checksum recomputation, so profiles always reflect latest edits.

---

## SettingsManager

**File:** `PadForge.App/Common/SettingsManager.cs`
**Namespace:** `PadForge.Common.Input`
**Static partial class** (canonical partial in `SettingsManager.cs`, with additional declarations in `InputManager.Step1.UpdateDevices.cs` for `UserDevices`/`UserSettings` and collection class definitions)

Central manager for device records and mapping settings. Shared between engine thread and UI thread.

### Lifecycle

1. `SettingsService.Initialize()` creates collections, loads XML.
2. `InputManager.Step1` adds/updates UserDevices on connect/disconnect.
3. `InputService` (UI thread) reads collections to sync ViewModels.
4. `SettingsService.Save()` serializes to XML.

### Thread Safety

All access to `UserDevices` and `UserSettings` must be done inside a `lock` on the respective collection's `SyncRoot`:

```csharp
lock (SettingsManager.UserDevices.SyncRoot)
{
    // Safe to iterate/modify UserDevices.Items
}
```

### Static Properties

| Property | Type | Description |
|---|---|---|
| `UserDevices` | `DeviceCollection` | All known physical devices. |
| `UserSettings` | `SettingsCollection` | All device-to-slot assignments. |
| `Profiles` | `List<ProfileData>` | Saved profiles. Empty = none. |
| `ActiveProfileId` | `string` | Active named profile ID, or null for default. A change raises `ActiveProfileChanged` (#591) on the thread that made it, while the change is still under way. |
| `PendingDefaultSnapshot` | `ProfileData` | Default profile snapshot from load, before named profile applies. Used by `InputService.Start`. |
| `EnableAutoProfileSwitching` | `bool` | Auto-switch on foreground app change. |
| `SlotCreated` | `bool[16]` | Which slots are created. Persisted. |
| `SlotEnabled` | `bool[16]` | Which slots are enabled. Default: all true. Persisted. |
| `SlotMappingSets` | `MappingSet[16]` | Per-slot mapping tables (rows and shift layers). Persisted as `<SlotMappingSets>`. |
| `XboxSlotOrder` … `VrSlotOrder` | `List<int>` | The seven per-group visual orders. Mutated only through the `SlotOrders` helpers. Persisted. |
| `GlobalMacros` | `GlobalMacroData[]` | Profile shortcuts and other app-wide macros. Persisted. |
| `EnableAutomation` | `bool` | (6.1.0, #600) Whether Automation is on: outside programs reach PadForge through its pipes, as the External Control switch of #366 let a launcher or script switch profiles. Off by default. |
| `AutomationLevel` | `AutomationLevel` | (6.1.0, #600) What a program may do while Automation is on. |
| `EnablePlugins` | `bool` | (6.1.0, #600) Whether PadForge runs the plugins the user approved. Off by default. |
| `ExternalProfilePinActive` | `bool` | True while a profile was activated over the external-control pipe. The foreground monitor stands down while it holds. Never persisted. |

### Slot Limits

| Constant | Value | Description |
|---|---|---|
| `MaxXbox360Slots` | `MaxPads` (16) | Maximum Xbox category virtual controllers (constant name kept from v2) |
| `MaxPlayStationSlots` | `MaxPads` (16) | Maximum PlayStation category virtual controllers |
| `MaxExtendedSlots` | 16 | Maximum Extended virtual controllers |
| `MaxMidiSlots` | `MaxPads` (16) | Maximum MIDI virtual controllers |
| `MaxNintendoSlots` | `MaxPads` (16) | (4.1.0, #246) Maximum Nintendo virtual controllers |
| `MaxKeyboardMouseSlots` | `MaxPads` (16) | Maximum Keyboard+Mouse virtual controllers |
| `MaxVrSlots` | 1 | (4.2.0, #49) Maximum VR virtual controllers. One slot already drives both SteamVR hands, and SteamVR tracks one left+right pair, so a second slot would fight the first over the same two devices. |

Every type but VR shares the global 16-slot limit. "Add Controller" disappears when all 16 are in use.

```csharp
public static bool CanSlotTakeType(VirtualControllerType type,
    Func<int, VirtualControllerType> slotType, int excludingSlot = -1)
```

The VR cap is enforced here rather than at each UI entry point. The add-popup checked it while the sidebar segment, the dashboard tile, and the shared type-change handler did not, so a type SWITCH could mint a second VR slot. Two VR slots do not fail loudly: HIDMaestro's shared-memory owner check accepts a second consumer from the same process, so both submit into one channel (latest writer wins), both read the haptic stream, and disposing either clears the shared owner. `excludingSlot` is the slot being converted, so a slot that is already this type never blocks itself.

### DeviceCollection and SettingsCollection

Defined in `InputManager.Step1.UpdateDevices.cs`:

```csharp
public class DeviceCollection
{
    public DeviceList Items { get; } = new DeviceList();
    public object SyncRoot { get; } = new object();
}

// A List<UserDevice> that counts each change to which records it holds.
public sealed class DeviceList : List<UserDevice>
{
    public int Version { get; }
}

// A List<UserSetting> that raises UserSetting.AssignmentNotice on each
// change to which records it holds.
public sealed class SettingList : List<UserSetting> { }

public class SettingsCollection
{
    public SettingList Items { get; } = new SettingList();
    public object SyncRoot { get; } = new object();
    public int Count { get; }   // under the lock

    public List<UserSetting> FindByPadIndex(int padIndex) { ... }
    public int FindByPadIndex(int padIndex, UserSetting[] buffer) { ... }
    public int FindByInstanceGuid(Guid instanceGuid, UserSetting[] buffer) { ... }
}
```

(6.0.0) `DeviceList.Version` counts the changes made through the list's own methods, so a reader that keeps a record it found asks the list again only once the count moved, with no lock taken to learn that. A change made through a `List` or `IList` reference to it is not counted. `SettingsCollection.Count` sizes the reusable buffer the hot path hands the non-allocating `FindByPadIndex` overload. `FindByInstanceGuid` fills a caller's buffer with a device's assigned rows and skips parked ones (`MapTo` of -1).

### Device Management Methods

| Method | Description |
|---|---|
| `EnsureInitialized()` | Creates collections if null. Safe to call multiple times. |
| `FindDeviceByInstanceGuid(Guid)` | Thread-safe lookup. Returns null if not found. |
| `RemoveDevice(Guid)` | Removes device and all associated UserSettings. Thread-safe. Returns true if removed. |
| `DropUnusedNetworkRows(object)` | (7.0.0) Keeps the file from growing with devices that came over the network. Of the web controller's pads, and of each linked PC's devices, it drops the offline rows nothing uses, all but the 64 seen last (`MostUnusedRows`). A row stays while it has an assignment or a setting of its own, or while a mapping, a profile, a shortcut, a macro or a controller database row names the device. `InputService` calls it when the devices change. |

### UserSetting Management Methods

| Method | Description |
|---|---|
| `FindSettingByInstanceGuidAndSlot(Guid, int)` | UserSetting for device+slot pair. Thread-safe. |
| `AssignDeviceToSlot(Guid, int)` | Returns the existing row for that slot, else re-targets the device's parked row (`MapTo < 0`, which keeps its PadSetting), else creates a new row. Multi-slot: new entry per additional slot. Does NOT create a PadSetting. Thread-safe. |
| `UnassignDevice(Guid)` | Remove all UserSettings for device. Thread-safe. |
| `ToggleDeviceSlotAssignment(Guid, int)` | Toggle assignment. Returns `(bool Assigned, UserSetting)`. Thread-safe. |
| `GetAssignedSlots(Guid)` | Sorted slot indices for device. Thread-safe. |
| `IsAssignedInAnyProfile(Guid)` | (7.0.0) Whether a virtual controller uses the device in the profile in use, a saved one or the default snapshot. For the UI thread. |
| `GetSettingsForSlot(int)` | All UserSettings mapped to a slot. Thread-safe. |

### Slot Swap

```csharp
// PadForge.App/Services/InputService.cs
public void SwapSlots(int padIndexA, int padIndexB)
```

Slot swap lives on `InputService`, not on `SettingsManager`, because it is a visual-order operation rather than a data move. Pad indices are data identity: mappings, profile, devices, and settings live at the pad index and never move. Visual position is the kernel-slot anchor, so in an HM-backed group the VC at visual position V holds kernel slot V.

1. Reject the call when the two pads are not the same `OutputType`. The upstream drag affordance already prevents cross-group drags.
2. Mutate `SettingsManager.SlotOrders` via `SwapWithinGroup`, the persisted visual order.
3. Route through `RebuildKernelOrderAfterReorder` and `InputManager.RerouteVirtualControllersForReorder`, which decides per-position whether to reuse the VC at slot V (same profile, a pure pointer swap) or destroy and recreate it (profile mismatch).
4. `RefreshAfterSlotReorder()`.

### Auto-Mapping

```csharp
public static PadSetting CreateDefaultPadSetting(UserDevice ud,
    VirtualControllerType outputType = VirtualControllerType.Xbox,
    string profileId = null,
    ExtendedSlotConfig extended = null,
    bool pedalsByPlace = false)
```

Creates a default PadSetting with auto-mapped inputs. Auto-maps only while `ForceRawJoystickMode` is off, and only for a device that is either `InputDeviceType.Gamepad` (SDL's layout) or has a `GamepadPlacement`: where it puts its inputs in that layout. The placement is a Bliss-Box port's controller read raw (`BlissBoxRuntime.GamepadMapFor`), the Twitch Chat row's usual words (#555), or (6.1.0, #600) the user's own controller database row for a device SDL does not read, such as a plugin's (`ControllerDatabaseMine.PlacementFor`). A Bliss-Box port read raw with no placement, and every other device, gets an empty PadSetting. `profileId` names the HIDMaestro profile the SLOT will use: Nintendo automaps are wire-relative and the two Switch families share almost no indices, so it decides which wire the defaults bind. Null falls back to the original Pro Controller's. `extended` is the slot's Extended layout, so an Extended slot on a raw (non-gamepad) layout gets a raw-surface auto-map instead of standard gamepad fields its surface never reads.

On a preset whose HIDMaestro layout names its pedals (`HMaestroProfileCatalog.PedalsOf`), a pedal's role picks its trigger (7.1.0): the right one for the accelerator or throttle, the left one for the brake, and none for a clutch. Rudder pedals have two brakes, the right one listed first, and each gets the trigger of its side. A trigger row with any other axis keeps the trigger of its place. `pedalsByPlace` gives every row the trigger of its place, as the auto-map did through 7.0.0. `DeviceService.MadeOn` compares a slot's rows with both, so a preset change also recognizes the rows that an older version mapped.

Only inputs the device actually exposes get bound. Binding an output to a source the device lacks is not harmless, because a missing axis reads 0 and the stick mapper turns 0 into a hard upper-left deflection instead of a resting center. Each axis, button, and hat is gated against `DeviceObjects`. When `DeviceObjects` is unavailable (a capability-less ghost record), the full standard layout is used so a real gamepad assigned offline still maps.

**MIDI auto-mapping:** When `outputType == Midi`, maps 6 CCs (`MidiCC0`–`MidiCC5` from `Axis 0`–`Axis 5`) and 11 notes (`MidiNote0`–`MidiNote10` from `Button 0`–`Button 10`).

**VR auto-mapping (#49):** When `outputType == Vr`, one gamepad drives both hands. Sticks and triggers land on the same-side hand (`VrLStickX/Y` from Axis 0/1, `VrRStickX/Y` from Axis 3/4, `VrLTrigger` from Axis 2, `VrRTrigger` from Axis 5). Trigger CLICK rides the same physical axis as the pull through the standard axis-as-button coercion, so `VrLTriggerClick` / `VrRTriggerClick` bind to Axis 2 / Axis 5 as well. The right hand carries the A/B pair from Button 0/1 and the left hand gets its pair from X/Y (Button 2/3), the touch-controller convention. The bumpers press grip click and drive the grip value (`VrLGripClick` + `VrLGrip` from Button 4, right from Button 5). Back and Start press `VrLSystem` / `VrRSystem`, and the stick clicks land on `VrLStickClick` / `VrRStickClick`.

**Standardized SDL3 Gamepad Layout (Xbox / PlayStation / Extended gamepad preset):**

| Target | Source | Descriptor |
|---|---|---|
| LeftThumbAxisX | SDL Gamepad Axis 0 (LX) | `"Axis 0"` |
| LeftThumbAxisY | SDL Gamepad Axis 1 (LY) | `"Axis 1"` |
| LeftTrigger | SDL Gamepad Axis 2 (LT) | `"Axis 2"` |
| RightThumbAxisX | SDL Gamepad Axis 3 (RX) | `"Axis 3"` |
| RightThumbAxisY | SDL Gamepad Axis 4 (RY) | `"Axis 4"` |
| RightTrigger | SDL Gamepad Axis 5 (RT) | `"Axis 5"` |
| DPadUp / DPadDown / DPadLeft / DPadRight | SDL Gamepad Hat | `"POV 0 Up"` / `"POV 0 Down"` / `"POV 0 Left"` / `"POV 0 Right"` |
| ButtonA | SDL Gamepad Button 0 (A/Cross) | `"Button 0"` |
| ButtonB | SDL Gamepad Button 1 (B/Circle) | `"Button 1"` |
| ButtonX | SDL Gamepad Button 2 (X/Square) | `"Button 2"` |
| ButtonY | SDL Gamepad Button 3 (Y/Triangle) | `"Button 3"` |
| LeftShoulder | SDL Gamepad Button 4 (LB/L1) | `"Button 4"` |
| RightShoulder | SDL Gamepad Button 5 (RB/R1) | `"Button 5"` |
| ButtonBack | SDL Gamepad Button 6 (Back/Share) | `"Button 6"` |
| ButtonStart | SDL Gamepad Button 7 (Start/Options) | `"Button 7"` |
| LeftThumbButton | SDL Gamepad Button 8 (LS/L3) | `"Button 8"` |
| RightThumbButton | SDL Gamepad Button 9 (RS/R3) | `"Button 9"` |
| ButtonGuide | SDL Gamepad Button 10 (Guide/PS) | `"Button 10"` |

Default deadzones are set to 0, force feedback to 100%, no motor swap.

```csharp
public static void ReAutoMapSlot(int padIndex, VirtualControllerType outputType,
    string profileId = null, ExtendedSlotConfig extended = null)
```

Re-automaps all devices assigned to a slot for the given output type. Called when switching VC type. Creates a new default PadSetting per device, updates checksums.

---

## Serialization Pipeline

### Save Flow (Detailed)

`SettingsService.MarkDirty()` starts a 250 ms `DispatcherTimer` that it never restarts (#331, two-tier autosave). Every tick pushes the ViewModels into the PadSettings and the slot MappingSets, so the engine sees a change within about 250 ms with no serialization and no disk write. Once 2 s have passed with no further `MarkDirty()` (`PersistQuietMs`), the timer stops and runs the full `Save()` then `SaveToFile(filePath)`:

<div class="pf-flow" markdown>

1. **User action** (slider drag, mapping change and so on)
2. **`SettingsService.MarkDirty()`**, or `MarkViewStateDirty()` for a card opened or folded
    - Ignored while `MirrorOnly()` runs a reload on the calling thread
    - Sets `IsDirty = true`, and `_onlyViewStateIsDirty` while nothing but interface state waits
    - Sets `SettingsViewModel.HasUnsavedChanges = true` unless only interface state waits
    - Records `_lastDirtyTickMs`
    - Starts the 250 ms `DispatcherTimer` if it is not already running (never restarts it)
3. **Every 250 ms tick: tier 1**
    - `UpdatePadSettingsFromViewModels()` + `PushUiExtraSourcesIntoSlotMappingSets()`, engine-visible, no disk
4. **A tick sees 2 s of quiet** since the last `MarkDirty` (`PersistQuietMs`): the timer stops, **tier 2**
    - `Save()` → `SaveToFile(filePath)`
5. **Step 1: `UpdatePadSettingsFromViewModels()`**
    - Returns at once while a profile swap is in flight (`VmMappingsStale`)
    - Runs `PushUiExtraSourcesIntoSlotMappingSets()`, then for each PadViewModel (slot 0-15):
        - `LegacyBaseMappingProjection.Write()`: the slot's Base-layer rows projected into every assigned device's layerless descriptor fields
        - Find the selected device's UserSetting for this slot
        - Write the ViewModel tuning back to that PadSetting: force feedback, impulse and trigger rumble, gyro, audio rumble, steering feedback, trigger routing, deadzones (X/Y), anti-deadzones (X/Y), linear, sensitivity curves, max ranges (pos + neg), center offsets, boundary maps, trigger deadzones, anti-deadzones and max ranges
        - Write raw-surface stick and trigger settings for indices 2+ via `SetRawMapping()`
6. **Step 2: flush dictionaries and recompute checksums**, for each UserSetting's PadSetting
    - `FlushRawMappings()`: dict → `RawMappingEntries[]`
    - `FlushMidiMappings()`: dict → `MidiMappingEntries[]`
    - `FlushKbmMappings()`: dict → `KbmMappingEntries[]`
    - `FlushVrMappings()`: dict → `VrMappingEntries[]`
    - `FlushMappingDeadZones()` / `FlushMappingBidirectional()`
    - `UpdateChecksum()`: recompute MD5 from all properties
    - Sync: `us.PadSettingChecksum = ps.PadSettingChecksum`
7. **Step 3: `UpdateActiveProfileSnapshot()`**
    - If a named profile is active, write current runtime state back to it: entries, PadSettings (deep cloned + deduplicated), MappingSets, slot topology and orders, the config bags, macros, server and overlay settings (see Profile Snapshot Mechanism)
8. **Step 4: collect data under SyncRoot locks**
    - `data.Devices = UserDevices.Items.ToArray()`
    - `data.Settings = UserSettings.Items.ToArray()`
    - `data.PadSettings` = unique PadSettings (deduplicated by checksum via HashSet)
9. **Step 5: build DTOs**
    - `PushUiExtraSourcesIntoSlotMappingSets()`, then `data.SlotMappingSets = SettingsManager.SlotMappingSets`
    - `data.AppSettings = BuildAppSettings()`, from SettingsViewModel
    - `data.Macros = BuildMacroData()`, from all PadViewModels
    - `data.Profiles = SettingsManager.Profiles.ToArray()`, only when any exist
    - `data.ControllerDatabase = ControllerDatabaseSection.Compose(...)` (6.1.0, #600): null, and so left out of the file, when there is no section
10. **Step 6: `XmlSafeText.Serialize`** into a byte buffer, then `WriteWhole()`
    - The bytes go to `PadForge.xml.tmp` beside the file, flushed to disk, and `File.Replace` swaps it in (up to 5 tries 50 ms apart), so a serializer failure, a killed process or a full disk leaves the previous file intact (#53). Any other I/O failure there, such as a folder that takes no new file, falls back to `File.WriteAllBytes`. On a full disk (`DiskIsFull`) the save fails and the file stays as it is, since writing into it empties it first
11. **Step 7: `IsDirty = false`**, `HasUnsavedChanges = false`, status line (no status line for an autosave of interface state alone)

</div>

(6.0.0) Two entry points narrow what counts as a change. `MarkViewStateDirty()` marks interface state, a card opened further or folded back (`CardFoldState`, saved as `AppSettings.OpenCards`). It rides the same timer, but while nothing else waits the Settings page shows no Unsaved Changes line and the autosave raises no saved message. A setting that changes before that save makes it an ordinary one. `MirrorOnly(Action reload)` runs a reload that copies stored state into a view, the rows a controller's page shows when it opens, and for the length of the call ignores every mark made on the calling thread, so opening a page writes nothing. A mark another thread makes meanwhile still counts.

The autosave tick raises `AutoSaved` after `Save()` returns. A direct `Save()` call does not raise it. MainWindow handles it: with no named profile active it calls `InputService.RefreshDefaultSnapshot()`, then `ApplyAutomaticDeviceHiding()`.

### Load Flow (Detailed)

`SettingsService.LoadFromFile(string filePath)`:

<div class="pf-flow" markdown>

1. **Step 1: `XmlSerializer.Deserialize(stream)`** → `SettingsFileData`
    - `MigrateLegacySchema()`: PlayStationConfigs spellings, since 6.0.0 the pre-6 polling interval turned into a rate, and since 6.1.0 a missing Controllers overlay switch inferred from the other overlays, on AppSettings, every profile and the default snapshot, plus on AppSettings alone the old External Control switch turned into Automation
    - `FoldCarriedGyroStamps()` (6.0.0): a slot's carried Workshop gyro stamps onto the devices already assigned there
    - `LoadControllerDatabase(data.ControllerDatabase, data.Profiles)` (6.1.0, #600), and a legacy "Button 11" TouchpadClick becomes "Touchpad 0 Click" on PadSettings paired with a touchpad device
2. **Step 2: populate UserDevices**
    - Lock `UserDevices.SyncRoot`, clear, add the devices from XML deduplicated by InstanceGuid (richest record wins), carrying a live record's runtime state onto its loaded twin
    - `HidHideEnabled` is cleared on a row with no Hide from Games (HidHide) switch (the Test Controller, a replay, a web controller, a program's device)
3. **Step 3: populate UserSettings with PadSetting cloning**. Lock `UserSettings.SyncRoot`, clear, then for each UserSetting:
    - Find the matching PadSetting by PadSettingChecksum
    - **Clone** it via `CloneDeep()` (critical: prevents shared mutation)
    - `SetPadSetting(clone)` on the UserSetting
    - Add to `UserSettings.Items`
4. **Step 4: purge orphaned UserSettings**
    - `RemoveAll(IsEmptyLegacyOrphan)`: MapTo < 0 and no PadSetting. A parked row that still carries a PadSetting is kept: ApplyProfile parks unassigned devices that way (#404)
    - `DropUnassignedProgramDevices()` (6.1.0, #600): a program's device nobody assigned leaves with its program, so none piles up in the file
5. **Step 4b: `LoadOrMigrateSlotMappingSets(data.SlotMappingSets)`**
    - A persisted set with authored content loads after `SanitizeMappingSet`, which drops duplicate sources and every empty row except motion and NoInherit rows. A slot the file left empty is rebuilt from the legacy PadSetting fields
6. **Step 4c: Remote Play's devices**, the end of its pause, the PCs that were watched from here and the outputs that are still muted
    - From the file alone, so an undo never brings a device back, and before the switch, so a blocked device is refused from the first moment
7. **Step 5: `LoadAppSettings(data.AppSettings)`**, where the order matters
    1. Load scalar settings (AutoStartEngine, MinimizeToTray and so on). PollingRateHz 0 loads as `InputManager.DefaultPollingRateHz` (1000), and `CardFoldState.Load(OpenCards)` restores the open cards
    2. `SetLanguageFromCode(appSettings.Language)`
    3. Sync EnableAutoProfileSwitching, then (6.1.0, #600) AutomationLevel before EnableAutomation, so the switch turns the host on at the file's level, EnablePlugins and the plugins, then ActiveProfileId
    4. Load `SlotCreated[]` (must be before OutputType). If null: `AutoCreateSlotsFromExistingAssignments()`
    5. Load `SlotEnabled[]` (defaults to all-true on null)
    6. Load `SlotControllerTypes[]` (only for created slots)
    7. `ApplyExtendedConfigs()`, `ApplyDeviceSlotConfigs()`, `ApplyMidiConfigs()`, `ApplyKbmConfigs()`
    8. Load DSU and web server settings
    9. Load the overlay switches and (6.1.0, #599) the Touch Controller: the switch and pad of the profile in force at the save, the app-wide settings, and `TouchControllerPads.Load(Pads)`, which brings each pad inside `TouchControllerPadRules`
    10. Then (6.1.0, #600) the allowed programs, Reach PadForge From the Web and the answer devices load from the file alone (AutomationConsent, WebAccessStore, WebAnswer), so an undo that puts app settings back never brings back a program the user removed
8. **Step 6: `LoadPadSettings(data.Settings, data.PadSettings)`**, for each UserSetting, first device per slot only
    - Load force feedback settings to PadViewModel
    - Load deadzones (X/Y), call `MigrateAntiDeadZones()`
    - Load sensitivity curves, max ranges, call `MigrateMaxRangeDirections()`
    - Load center offsets, trigger settings
    - `SyncAllConfigItemsFromVm()`
    - Load raw-surface stick and trigger settings for indices 2+ (`RawStick{N}Dz*`, `RawTrigger{N}Dz`, ... from the raw dictionary)
    - `InputService.RefreshMappingsToViewModel(padVm)`: mapping rows read from SlotMappingSets, **not** from the legacy per-device PadSetting descriptor fields (those are stale whenever a row's primary lives on a device other than the selected one)
9. **Step 7: `LoadProfiles(data.Profiles, data.AppSettings)`**
    - Always includes the built-in "Default" profile at the top
    - Add all serialized profiles
    - If a named profile was active at shutdown:
        - Restore PendingDefaultSnapshot from `appSettings.DefaultProfileSnapshot`
        - Apply the named profile's topology (SlotCreated, SlotEnabled, types)
        - Apply the named profile's Extended, per-device, MIDI and KB+M configs, gestures, server and overlay settings, and service-toggle opinions
10. **Step 8: `LoadMacros(data.Macros)`**
    - Clear all pad macros, reconstruct from serialized data. Runs after LoadProfiles: it drops every macro on an uncreated slot, so it must see the active profile's topology, or a named profile's macros on a slot only that profile owns are lost (discussion #467)
11. **Step 9: `MaskMappingSetsForUncreatedSlots()`**, then each pad's `RebuildLayerTabs`, its mapping list when that was shown before, and its cards that hold parts of the set (`ReloadMenus`, `ReloadRumbleAudio`, `ReloadSocd`, `ReloadKeepAwake`), then `EnsureMotionRowsForAllSlots()`
    - Authored sets at uncreated slot indices are replaced with empty ones, judged against the topology LoadProfiles left. The layer tabs follow the sets that are left, and a mapping list open on a layer the file does not have goes back to Base. Then motion rows are backfilled for motion-capable slots, and `RebuildGridsWhereMotionChanged` rebuilds the grid of each slot that gained a source
12. **Step 9b: `FillDualShock3Pressure(data)`** (6.1.0)
    - A file or profile from before HIDMaestro 2.4.1 has its plain DualShock 3 (SIXAXIS) slots' ten pressure fields filled once, in the live slots, every stored profile and the Default snapshot, after LoadProfiles for the reason the ghost guard gives. A slot whose pad has no saved record to fill from is marked DualShock3PressureOwed
13. **Step 10: `PeripheralSwitchMigration.Run`** (#494)
    - The retired Chroma, LIGHTSYNC and Sensa switches become vendor-row assignments, against the topology LoadProfiles left. A change sets `_peripheralSwitchesMigratedOnLoad`, and `Initialize()` / `Reload()` mark the file dirty after their own clear, so the result is saved once

</div>

**Critical load order:** `SlotCreated` must load before `OutputType`. Setting `OutputType` fires `PropertyChanged` which calls `RefreshNavControllerItems()` which reads `SlotCreated[]`. Wrong order causes a double-rebuild crash.

**CloneDeep during load is critical:** Without cloning, devices sharing a checksum would share one `PadSetting` instance. Changing one device's deadzone would silently corrupt the other's.

### Autosave Debounce

Two-tier autosave via `DispatcherTimer` (#331). `MarkDirty()` starts a 250 ms timer and deliberately never restarts it: a restart on every change would starve tier 1 for as long as the user keeps dragging. Each tick pushes the ViewModel values into the PadSettings and the slot MappingSets (`UpdatePadSettingsFromViewModels()` + `PushUiExtraSourcesIntoSlotMappingSets()`), direct property writes the engine reads immediately, with no serialization and no disk. The push never creates a `MotionGyro` or `MotionAccel` row for a grid entry that has no source and no `NoInherit` flag (discussion #446). An empty motion row is how a user switches that channel off, so only a row the user emptied reads as off, and a grid saved before any device reached the slot leaves the motion auto-map free to fill the channel on the next assignment. The full `Save()` and the `AutoSaved` event run only after 2 s with no `MarkDirty()` (`PersistQuietMs = 2000`), so an editing burst costs one disk write instead of one per adjustment. Direct `Save()` callers (`OnClosing`, profile operations) stay synchronous:

| What happens | What the timer does |
|---|---|
| `MarkDirty()` is called | It starts, if it is not running (250 ms) |
| `MarkDirty()` is called again | It keeps ticking, no restart |
| A 250 ms tick | Tier 1: push ViewModels into PadSettings + MappingSets |
| The next 250 ms tick | Tier 1 again: still dirty, not yet 2 s quiet |
| A tick after 2 s with no `MarkDirty()` | It stops. Tier 2: `Save()`, then the `AutoSaved` event |

---

## Cross-Layout Mapping Translation

**Source file:** `PadForge.Engine/Data/MappingTranslation.cs`

When copying mappings between different VC types (e.g., Xbox to PlayStation, Extended to MIDI), PadForge translates property names through a canonical positional system.

### How It Works

Each layout maps its property names (e.g., `ButtonA`, `RawBtn0`, `MidiNote60`) to a canonical `MappingSlot(Category, Position)` where category is `Button`, `Axis`, `AxisNeg`, or `DPad`. Translation:

1. Source property name -> source layout table -> `MappingSlot`
2. `MappingSlot` -> target layout table -> target property name

Example: Xbox to Extended with custom layout: `ButtonA` -> `MappingSlot(Button, 0)` -> `RawBtn0`.

### Layout Groups

`LayoutKind` has five members: `Gamepad`, `Extended`, `Midi`, `Kbm`, `Vr`.

| Layout | Types | Example Properties |
|--------|-------|--------------------|
| Gamepad | Xbox, PlayStation, Extended (gamepad-shape default) | `ButtonA`, `LeftThumbAxisX`, `DPadUp` |
| Extended (raw surface) | Extended or Nintendo with a custom layout (non-gamepad axis/button/POV counts) | `RawBtn0`, `RawAxis0`, `RawAxis0Neg`, `RawPov0Up` |
| MIDI | MIDI | `MidiNote0`, `MidiCC0` |
| KB+M | Keyboard + Mouse | `KbmMBtn0`, `KbmMouseX`, `KbmKey20` |
| VR | Vr | `VrLTrigger`, `VrLA`, `VrRStickXNeg` |

The `bool isExtended` parameter on `MappingTranslation` methods routes Extended and Nintendo slots into the raw-surface layout when their layout no longer matches the gamepad shape. `GetLayoutLabel` returns "Nintendo" rather than "Extended" for a Nintendo slot on that layout. Only POV 0 maps to the canonical D-Pad positions.

Xbox and PlayStation share property names, so `IsSameLayout()` skips translation between them.

Translation runs automatically during the controller page's copy and paste when controller types differ.

---

## Backward Compatibility

### SlotCreated Array (Pre-Multi-Slot)

Old files lack `<SlotCreated>` (null on deserialization). `AutoCreateSlotsFromExistingAssignments()` scans UserSettings and creates slots for assigned `MapTo` indices:

```csharp
private static void AutoCreateSlotsFromExistingAssignments()
{
    foreach (var us in settings.Items)
    {
        int idx = us.MapTo;
        if (idx >= 0 && idx < InputManager.MaxPads) // MaxPads = 16
        {
            SettingsManager.SlotCreated[idx] = true;
            SettingsManager.SlotEnabled[idx] = true;
        }
    }
}
```

### Array Size Migration (4-Slot to 16-Slot)

`SlotCreated`/`SlotEnabled`/`SlotControllerTypes` use `Math.Min(source.Length, target.Length)` copy for files saved with a different `MaxPads`:

```csharp
int count = Math.Min(appSettings.SlotCreated.Length, SettingsManager.SlotCreated.Length);
Array.Copy(appSettings.SlotCreated, SettingsManager.SlotCreated, count);
```

### Null Array Defaults

| Array | Null Default |
|---|---|
| `SlotEnabled` | All `true` |
| `SlotControllerTypes` | Xbox (`Xbox = 0`). Uncreated slots skipped to prevent stale values. |
| `ExtendedConfigs` | Nothing is applied, so every slot keeps its `ExtendedSlotConfig` defaults (`ThumbstickCount=2`, `TriggerCount=2`, `PovCount=1`, `ButtonCount=11`) and `Customize=false`. The v2 `Preset` enum that previously seeded these defaults was dropped in commit `d57a725`. The same numeric defaults now come from the field initializers. A Nintendo slot without an entry names no axis that counts down. |
| `MidiConfigs` | Channel 1, 6 CCs at CC 1, 11 notes at note 60, velocity 127, no output port |

### Anti-Deadzone Migration

`MigrateAntiDeadZones()` migrates unified `LeftThumbAntiDeadZone`/`RightThumbAntiDeadZone` to per-axis X/Y. Only runs when per-axis values are empty/zero and unified is non-zero. Idempotent.

### Max Range Direction Migration

`MigrateMaxRangeDirections()` copies symmetric max range to negative-direction properties when null/empty (e.g., `LeftThumbMaxRangeXNeg` = `LeftThumbMaxRangeX`). Backward-compatible with pre-independent-range files.

### Profile Topology

Old profiles without topology (`SlotCreated == null`) skip topology application during switch. Previous slot layout is preserved.

### Orphaned UserSettings

On load, `RemoveAll(IsEmptyLegacyOrphan)` purges the entries older versions left at `MapTo == -1` with no PadSetting. A parked row that still carries a PadSetting survives, because `ApplyProfile` parks every device the incoming profile does not assign that way and keeps its mappings (#404).

### Polling Interval to Rate (6.0.0)

PadForge 5 stored the polling rate as an interval in whole milliseconds, 1 to 16, as `<PollingRateMs>` on `AppSettings` and `<PollingRateOverrideMs>` on a profile. PadForge 6 stores a rate in passes a second, `<PollingRateHz>` and `<PollingRateOverrideHz>`, 60 to 10000. The old elements deserialize into `AppSettingsData.LegacyPollingIntervalMs` and `ProfileData.LegacyPollingIntervalOverrideMs`. `MigrateLegacySchema()` runs right after the deserialize, on `AppSettings`, every profile and the default profile snapshot. Where the file holds an interval and no rate, it sets the rate to `PollingRates.FromIntervalMs` of the interval, then zeroes the interval:

```csharp
internal static int FromIntervalMs(int intervalMs)
    => (int)Math.Round(1000.0 / Math.Clamp(intervalMs, 1, 16), MidpointRounding.AwayFromZero);
```

So 1 ms becomes 1000 Hz, 2 ms 500 Hz, 3 ms 333 Hz, 8 ms 125 Hz and 16 ms 63 Hz. A profile interval of `0`, no opinion, stays `0`. Both legacy members carry `[DefaultValue(0)]`, so the next save writes the rate alone and the old element never comes back. A PadForge 5 build reading a PadForge 6 file finds no `<PollingRateMs>` and runs at its own default.

### Carried Gyro Stamps (6.0.0)

A Steam Workshop import carries three gyro stamps on the slot's `MappingSet`: `WorkshopGyroActivation`, `WorkshopGyroRatchetDescriptors` and `WorkshopGyroRecenterOnEngage`. PadForge 5 read them in the engine. PadForge 6 reads only `PadSetting.GyroActivation` and `GyroRecenterOnEngage`, the Gyro card's own rows, so the stamps are carriers: `WorkshopTuningApplier.ApplyToAssignedDevice` folds them onto a device's `PadSetting` when the device is assigned to the slot, and clears them.

A file saved by PadForge 5 can hold stamps on a slot whose devices were assigned long ago, and assignment will not run for them again. `SettingsFileData.FoldCarriedGyroStamps()` covers that case at load, right after `MigrateLegacySchema()`. It calls `WorkshopTuningApplier.FoldCarriedGyroStamps` for the root (the `UserSettings` against `SlotMappingSets` and `PadSettings`), for every profile (`ProfileData.FoldCarriedGyroStamps`, its `Entries` against its own sets and PadSettings), and for the default profile snapshot. For each slot that still carries a stamp:

1. Every assignment on the slot whose checksum names a PadSetting takes the fold (`FoldGyroStamps`). The activation lands on `GyroActivation` only where the PadSetting holds none. A ratchet stands in for a missing activation as the Base layer's While Not Held on any of its buttons (`Base=Release,Any,<buttons>`), the way the Gyro card writes a ratchet. The re-center stamp sets `GyroRecenterOnEngage` to `"1"`.
2. A PadSetting that an assignment on another slot shares is cloned first, the clone takes the fold and a new checksum, and the assignment is pointed at it, so the other slot's device keeps its own settings.
3. Once any assignment took the fold, the slot's three stamps are cleared. A slot with no assigned device keeps them for the assignment to fold.

### Retired Vendor Switches (#494)

The Razer Chroma and Logitech LIGHTSYNC lightbar mirrors and the Razer Sensa switch were Dashboard toggles with a global value and a nullable opinion per profile. Their outputs are vendor rows now, assigned to a virtual controller like any device. `PeripheralSwitchMigration.Run` (`PeripheralSwitchMigration.cs` line 193) turns a switch that was on into an assignment of its row:

| Switch | Row | Slot the row goes to |
|---|---|---|
| `EnableChromaLightbar` (#373) | Razer Chroma | The first created PlayStation slot in display order whose controller is a DualSense or a DualShock 4, the two whose output reports carry the lightbar the mirror showed. A slot with no profile id counts as the PlayStation default, a DualSense |
| `EnableLightsyncLightbar` (#382) | Logitech LIGHTSYNC | The same slot |
| `EnableSensaHaptics` (#374) | Razer Sensa | The first created slot in display order, the one that shows the smallest player number |

It runs in three places:

- In the live settings, from the active profile's opinion or else the global value. `AssignLive` (line 223) adds the row's record, offline, when the file has none, and assigns it to the live slot with the setting a drag-and-drop gives.
- In every stored profile, and in the default's stored state while a named profile is active, from the profile's opinion or else the global value. `AddToProfile` (line 261) adds a `ProfileEntry` on the slot that profile's own topology and saved order pick, with a default `PadSetting` for that slot's controller type.
- In an imported profile file, from its own opinion alone, since the file carries no global value. `ProfileTransfer.Import` calls `MigrateImported`, `PeripheralSwitchMigration.cs` line 63.

Each profile's opinion is cleared once read, and the switches are never written again, so the migration runs once per file. A topology without the slot a row needs gets no assignment, as the old lane had nothing to read there either. A build that cannot load the Interhaptics engine (`PlatformSupport.SensaAvailable` is false on ARM64) only clears the Sensa switch. A migrated lighting row starts at Player Number, so it shows the game's lightbar as the mirror did, and the controller's player color while no game writes one.

### External Control to Automation (6.1.0)

A file saved before #600 holds `<EnableExternalControl>`, read into `LegacyEnableExternalControl`. `AppSettingsData.MigrateLegacySchema` turns a true value into `EnableAutomation` on at `AutomationLevel` Commands, which allows what the old switch allowed, unless the file already holds Automation on. It then clears the old value, which `ShouldSerializeLegacyEnableExternalControl` never writes, and drops the retired External Control card's key from `OpenCards`.

### Controllers Overlay Default (6.1.0)

A file or profile from before the controllers overlay (#600) has no `EnableControllersNote`. `MigrateLegacySchema` turns the overlay on only where one of the other overlays (menu, shift layer, profile, device disconnected, device connected) was on, so a new overlay never turns itself on for a user who had them off.

### Removed IsHidden (6.0.1)

The 5.x `IsHidden` flag on a device was removed in 6.0.1. A file that still carries it opens with the device in its group, and the unknown element is dropped at the next save. `HiddenFromList` (#611) is a new element under a new name.

### DualShock 3 Pressure Fill (6.1.0)

A file or profile from before HIDMaestro 2.4.1 has no `DualShock3PressureFilled`. Its first load fills the ten empty pressure rows of each plain DualShock 3 (SIXAXIS) slot once, from the pad's saved record (`DualShock3PressureFill`), in the live slots, every stored profile and the Default snapshot, and an imported profile at its import. A slot whose pad has no record to fill from is marked `DualShock3PressureOwed` on its `UserSetting` or `ProfileEntry` and filled when the pad connects or at a change to a DualShock 3 preset with the pad there. Every save writes the mark `true`.

---

## See Also

- [Architecture Overview](architecture-overview.md): `SettingsManager` vs `SettingsService` roles, slot system
- [Services Layer](services-layer.md): `SettingsService` load/save lifecycle, auto-save, profile CRUD
- [Engine Library](engine-library.md): `PadSetting`, `UserDevice`, `UserSetting` data model definitions
- [Input Pipeline](input-pipeline.md): How `SettingsManager` slot arrays and `PadSetting` drive the mapping engine
- [ViewModels](viewmodels.md): ViewModel properties synced from `SettingsManager` by `SettingsService`
- [Virtual Controllers](../features/virtual-controllers.md): Per-slot `VirtualControllerType` and Extended/MIDI config serialization
- [Peripheral Outputs Internals](peripheral-outputs-internals.md): The vendor rows and the outputs `UserDevice.PeripheralOutputs` records

---

*Last updated for PadForge 7.1.0.*
