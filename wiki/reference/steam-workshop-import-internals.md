# Steam Workshop Config Import Internals

*The `PadForge.SteamWorkshop` assembly (anonymous Steam clients, VDF parser, typed config model, translator, cache), the engine substrate it rides on (the abstract Gamepad descriptor family, generic per-source Sensitivity, the macro-action family), and the app-side panel, materializer, and provenance plumbing.*

This is the developer-side companion to [Steam Workshop Config Import](../guides/steam-workshop-import.md) (the user guide) and issue #9.

---

## Files

| File | Role |
|---|---|
| `PadForge.SteamWorkshop/ISteamWorkshopGate.cs` | The opt-in gate every client enforces at construction. |
| `PadForge.SteamWorkshop/Api/SteamWorkshopClient.cs` | SteamKit2 anonymous CM session + `PublishedFile.QueryFiles`. |
| `PadForge.SteamWorkshop/Api/SteamStoreClient.cs` | Anonymous HTTPS game search (name to app id). |
| `PadForge.SteamWorkshop/Api/SteamCommunityClient.cs` | Creator persona name. |
| `PadForge.SteamWorkshop/Api/SteamRemoteStorageClient.cs` | Batched per-file Workshop metadata. |
| `PadForge.SteamWorkshop/Api/SteamUgcDownloader.cs` | VDF blob download from the config CDN. |
| `PadForge.SteamWorkshop/Api/SteamArtworkClient.cs` | Store artwork with fallback chains and stale-serve. |
| `PadForge.SteamWorkshop/Api/SteamHttp.cs` | The shared `HttpClient` (15 s timeout, `PadForge/{version}` User-Agent). |
| `PadForge.SteamWorkshop/Vdf/VdfParser.cs`, `VdfNode.cs`, `VdfSyntaxException.cs` | Original recursive-descent VDF parser. |
| `PadForge.SteamWorkshop/Model/SteamInputConfig.cs` (+ Group, Preset, Input, Activator, Binding) | Typed Steam Input config model. |
| `PadForge.SteamWorkshop/Translation/ConfigTranslator.cs` | The translator. |
| `PadForge.SteamWorkshop/Translation/TranslationReport.cs`, `TranslationStatus.cs`, `TranslationOptions.cs`, `TranslatedProfile.cs` | Report, status enum, options, neutral output shape. |
| `PadForge.SteamWorkshop/Translation/TranslationNames.cs` | The string-table keys of the names the translator stores, with their English text. |
| `PadForge.SteamWorkshop/Translation/PhysicalSlotResolver.cs`, `SteamInputVkTable.cs`, `XInputTargetTable.cs`, `SteamVocabulary.cs` | Steam slot → PadForge source resolution, key and pad-target tables, and the wire-token display names (`SpellToken`, `CommandLabel`, `MemberLabel`). |
| `PadForge.SteamWorkshop/Cache/SteamWorkshopCache.cs`, `CacheCategory.cs` | File-system cache, TTLs, dual budgets, LRU. |
| `PadForge.SteamWorkshop/Local/LocalWorkshopConfigStore.cs` | Read-only legacy fallback from the local Steam install. |
| `PadForge.App/Views/CommunityConfigsPanel.xaml(.cs)` | The browser: Get Profiles' **Community** tab. |
| `PadForge.App/Views/GetProfilesDialog.xaml(.cs)` | Get Profiles, which hosts the panel, its search box, and the **Save Profile** and **Save and Apply** buttons. |
| `PadForge.App/Views/WorkshopConfigListPager.cs` | Paging state for the config list: next page, ban/legacy filters, cross-page dedupe, exhaustion. |
| `PadForge.App/Views/WorkshopControllerPreview.xaml(.cs)` | The manifest's pad drawing, callouts anchored to the generated `ControllerOverlayLayout` rects. |
| `PadForge.App/Services/WorkshopProfileMaterializer.cs` | `TranslatedProfile` → `ProfileData`. |
| `PadForge.App/Services/WorkshopTuningApplier.cs` | Folds the slot-level `MappingSet.Workshop*` stamps and the per-source response shaping into the assigned device's own settings, then clears them. |
| `PadForge.App/MainWindow.xaml.cs` | Get Profiles entry (`ShowGetProfiles`), import sink, cache clear, update check. |
| `PadForge.App/Services/SettingsService.cs` | `EnableCommunityConfigLookup`, `ShowLegacyWorkshopConfigs`, `SteamWorkshopSource`. |
| `PadForge.Engine/Common/Mapping/SourceCoercion.cs` | Gamepad alias table, generic Sensitivity, pressure read, the flick stick and touchpad pointer families. |
| `PadForge.Engine/Menus/MenuDefinitionEntry.cs` (+ `MenuEvaluator.cs`, `MenuSelectionMath.cs`) | The menu model translated menus land on. See [Menus](../guides/menus.md) and the engine pages. |
| `PadForge.Engine/Menus/MenuHotbar.cs` | The hotbar's runtime: `MenuHotbar.Step`, and the opener-direction defaults for its four controls. |
| `PadForge.Engine/Common/Mapping/BoundedReads.cs` | The descriptor grammar the Steam mode reads lower to (`Wedge`, `Disc`, `Hold`, `Ring`, `Level`, `Pull`, `Press`) and the hold-back machines behind them. |
| `PadForge.SteamWorkshop.Tests/` | Parser, client, cache, and translation tests: `TranslationEdgeTests`, the v2-v7 per-wave suites (`WaveOneA`, `WaveTwoA`, `WaveThree`, `WaveFour`, `WaveFourB`, `WaveFourC`), the v8-v26 topic suites (group-axis inversion, curve channel, deadzone geometry, gap closure, stick direction and swipe-scroll, audit two, sentinel preset cycle, menu cell labels, ratchet/delay/haptic, release activator and wheel, vocabulary census, the three mass-sweep rounds), the 5.3.0 suites (`SteamPadReadTranslationTests`, `SteamTriggerAndSoftPressTests`, `SteamHotbarImportTests`, `OutputJoystickTranslationTests`, `SteamGyroYawRollBlendTests`, with `SteamPadExpect` as their shared expectation builder), and 30 golden fixtures. |

The assembly targets `net10.0-windows`, references `PadForge.Engine`, and carries a single direct NuGet dependency: `SteamKit2` 3.5.0 (LGPL-2.1: its license.txt grants 2.1 or any later version, and its package metadata says LGPL-2.1-only). protobuf-net (3.4.30) and ZstdSharp.Port (0.8.8) arrive transitively through it.

---

## The opt-in gate

`ISteamWorkshopGate` exposes one member, `IsCommunityConfigLookupEnabled`. `DelegateSteamWorkshopGate` adapts a `Func<bool>` (the app passes `() => settings.EnableCommunityConfigLookup`). `SteamWorkshopGuard.EnsureEnabled` throws `InvalidOperationException` ("Community config lookup is disabled in PadForge settings...") when the gate is off.

Every client constructor calls the guard first: `SteamWorkshopClient`, `SteamStoreClient`, `SteamCommunityClient`, `SteamRemoteStorageClient`, `SteamUgcDownloader`, `SteamArtworkClient`. With the Settings toggle off, no client can even be built. That is the defense-in-depth layer under the UI-level gating.

---

## Clients

| Client | Transport | Endpoint | Notes |
|---|---|---|---|
| `SteamWorkshopClient` | SteamKit2 CM session (WebSocket over 443) | CM servers via SteamKit2 directory fetch | The only Steam-protocol surface. |
| `SteamStoreClient` | HTTPS GET | `store.steampowered.com/api/storesearch/?term=...&l=english&cc=US` | Game search only. The one method is `SearchAsync`. |
| `SteamCommunityClient` | HTTPS GET | `steamcommunity.com/profiles/{steamId}?xml=1` | Persona name, plus the avatar URLs `SteamPersona` keeps, which nothing in the app reads. Tolerant XML parse, never throws on missing fields. |
| `SteamRemoteStorageClient` | HTTPS POST | `api.steampowered.com/ISteamRemoteStorage/GetPublishedFileDetails/v1/` | Batched form post (`itemcount`, `publishedfileids[i]`). |
| `SteamUgcDownloader` | HTTPS GET | caller-supplied `file_url` (config CDN) | 10 MB cap, size and HTML-page validation. |
| `SteamArtworkClient` | HTTPS GET | `cdn.cloudflare.steamstatic.com/steam/apps/{appId}/{file}` | Fallback chains, magic-byte image check, 16 MB cap. |

All REST clients share `SteamHttp.Client`: one lazy `HttpClient`, 15-second timeout, `PadForge/{version}` User-Agent, case-insensitive JSON. No API key, no token, and no cookie of PadForge's own. The default handler does keep any cookie a Steam server sets, in memory, for the life of the process. PadForge 6's config list shows no creator avatar, so no avatar image is fetched.

### SteamWorkshopClient: the anonymous CM session

Configuration: `SteamConfiguration.Create(b => b.WithProtocolTypes(ProtocolTypes.WebSocket).WithDirectoryFetch(true))`. WebSocket rides port 443, which passes firewalls that block Steam's classic CM ports. `EnsureLoggedOnAsync` connects, then `SteamUser.LogOnAnonymous()`, with 15-second timeouts on both stages (`ConnectTimeout`, `LogonTimeout`) and a `SemaphoreSlim` making the logon idempotent. SteamKit2's anonymous logon sends the OS type, a language, the cell id, and a machine id built from SHA-1 hashes of the Windows `MachineGuid`, the physical network adapters' MAC addresses, and the boot disk serial. PadForge does not replace SteamKit2's machine-info provider. A background task pumps `CallbackManager.RunWaitCallbacks` every 100 ms and never lets an exception escape.

Search goes through `SteamUnifiedMessages` → `PublishedFile.QueryFiles` with:

- `appid = 241100` (`ControllerConfigsAppId`): the query filters on the *consumer* app, Steam's controller-configs bucket. This is `appid`, not `creator_appid`.
- `filetype = 15` (`MatchingFileTypeControllerBindings`, Steamworks' `k_PFI_MatchingFileType_ControllerBindings`): the QueryFiles matching-file-type enum, a different enum from the per-item `EWorkshopFileType.ControllerBinding = 12`. Without it the query returns nothing.
- a required `app` kv-tag (`required_kv_tags`, key `app`, value = the target game's app id): every config carries it, and it scopes the 241100 bucket down to one game.
- `requiredtags` for the config list's controller filter chips,
- `return_vote_data`, `return_tags`, `return_kv_tags`, `return_short_description`, `return_metadata`, `return_details`, `return_playtime_stats = 30`.

The shape was grounded live against the CM (smoke harness, 2026-07-13): Skyrim SE returns 155,694 items under `appid = 241100` + `filetype = 15` + the `app` kv-tag, and zero under `appid = game`.

The Community tab requests whichever query type its **Sorted By** chip is on: `RankedByVote` (Rating, the default), `RankedByTrend`, `RankedByPublicationDate`, `RankedByVotesUp`, or `RankedByTotalUniqueSubscriptions`. The list pages 30 at a time (`ConfigsPageSize`), and the games column's per-game config counts ride a 1-per-page `RankedByVote` probe. Defaults on `SearchAsync` itself are `RankedByTotalUniqueSubscriptions`, page 1, 30 per page. A free-text filter inside a game's configs rides `search_text` on the same request, so sort and search compose.

Client-side politeness: an in-memory single-flight map keyed by cache key, and a 100 ms minimum spacing between outbound requests (`MinRequestSpacing`). Responses cache 24 h as protobuf bytes.

### SteamUgcDownloader validation

Rejects an empty `file_url` (`ArgumentException`, the legacy marker), a declared or streamed size past `MaxVdfBytes` (10 MB, matching the parser cap), a size that misses the expected `file_size`, and an HTML error page masquerading as a VDF (leading-tag sniff). Strips a UTF-8 BOM before decoding.

### SteamArtworkClient

Two fallback chains, tried in order until a fetch succeeds:

- Portrait: `library_600x900.jpg` → `capsule_616x353.jpg` → `header.jpg`
- Hero: `library_hero.jpg` → `header.jpg`

Reads ride `TryGetBytesStaleOk` with the 7-day art TTL. A fresh hit returns immediately. A stale hit re-fetches, and on `HttpRequestException` / `IOException` / timeout serves the stale copy instead, so offline browsing keeps its art. A definitive CDN 404 returns null and lets the chain degrade. A server error (5xx) is a failed reach, not a miss: with no stale copy `GetFileAsync` throws `HttpRequestException`, the chain goes on to its next file, and when no later file resolves the server error is rethrown, so Steam out of reach is never reported as a game with no picture. Every payload passes a magic-byte check (JPEG, PNG, GIF, WEBP) and a 16 MB cap before caching. Art is hotlinked at runtime and never rehosted or bundled.

---

## VDF parser

`VdfParser.Parse` / `TryParse` is an original recursive-descent implementation. Hard limits: `DefaultMaxDepth = 32` nesting levels, `MaxInputBytes = 10 MB` (measured as UTF-8 bytes). It rejects binary VDF up front: a NUL first byte or the literal `VBKV` magic throws "Binary VDF (VBKV) is not supported."

Handled: quoted and unquoted tokens, duplicate keys (preserved in order, exposed via `Multi(key)` since real configs repeat `"group"` and `"preset"`), `//` line and `/* */` block comments, escape sequences (`\"`, `\\`, `\n`, `\t`, `\r`, with unknown escapes passing through literally), empty objects and values, embedded Unicode, a leading BOM, and Valve's `[$WIN32]`-style conditionals (skipped).

`VdfNode` is null-safe: the indexer returns a `Missing` sentinel instead of null, key lookup is case-insensitive, and typed accessors (`AsInt`, `AsDouble`, `AsBool`) parse with `InvariantCulture`. `VdfSyntaxException` carries offset, line, and column.

---

## Typed model

`SteamInputConfig.FromVdf` accepts the document root or the `controller_mappings` node directly and validates structure into `SteamInputConfig` → `SteamInputGroup` / `SteamInputPreset` → `SteamInputInput` → `SteamInputActivator` → `SteamInputBinding`. A missing `controller_mappings` object throws `SteamInputConfigException`. Groups, presets, inputs, and activators below it parse tolerantly (a missing `id` reads as -1).

The version gate rejects anything below 3 with the exact reason: "Steam Input config version {N} (pre-2017 schema). Translator targets version 3 only." A missing or non-numeric `version` is also rejected. Current Workshop configs are version 3, and the grammar has not moved.

---

## ConfigTranslator

`Translate(config, options)` produces a `TranslatedProfile`: two `MappingSet`s (`XboxMappingSet`, `KbmMappingSet`), a macro list, a menu list (`Menus`, `MenuDefinitionEntry` objects from `PadForge.Engine.Menus`), a name and description, slot-demand flags (`NeedsXboxSlot`, `NeedsKbmSlot`), the device-tuning carriers the materializer parks on the slot (`LeftStickDeadZoneShape`, `RightStickDeadZoneShape`, the `GyroEngageDescriptor` triple with `GyroEngageInvert` and `GyroEngageToggle`, `GyroRatchetDescriptors`, `GyroSpace`, `GyroActivationByLayer`, `GyroRecenterOnEngage`), and a `TranslationReport`. It never touches `ProfileData`. That is the materializer's job. The Xbox demand flag is true for rows (identity bindings and matched-side analog passthroughs included, since they emit rows now), activators, or macros that need the slot: a trigger with no descriptor entries (it reads the Xbox slot's combined output), or an action that writes a virtual-controller button or axis (`RepeatVcButtonWhileHeld`, `ToggleVcButton`, `HoldVcButton`, `VcButtonTap`, `VcAxisTap`, `HoldVcAxis`, `ToggleVcAxis`, `RepeatVcAxisWhileHeld`, and a `CycleList` whose steps include a VC tap). A macro riding a device-free `InputDevice` trigger (paddle, touchpad, gyro) whose action writes no VC target demands no Xbox slot on its own. An `Identities.Count` clause remains as belt-and-braces for the row-cap edge. The KbM flag is true for its own rows or activators, and for macros or menus when no Xbox slot is demanded, so every import with a macro or a menu has a slot to carry it. The materializer creates only the demanded slots, Xbox first when present so macro trigger pad indices hold, so a pure keyboard layout imports as a single KbM pad. It stamps `MappingSet.Authoritative` on both sets it places and clones each menu onto every created slot's `MappingSet.Menus`.

`TranslationOptions` has five fields: `FileId` (feeds deterministic layer names), `PreferredLanguages` (Steam language keys, best first, default `{ "english" }`, for the title, description and set titles of a template-derived config, with English tried after them), `ProfileNameOverride`, `IncludedPresetIds`, the preset filter the **Layers** chips re-run translation with (null means all), and `NameFormat`, the lookup for the names the translator writes. The Community tab passes them through `CommunityConfigsPanel.WorkshopTranslationOptions`: `PreferredConfigLanguages` maps the interface language to Steam's language names and ends with `"english"`, and `NameFormat` is `Strings.Get`.

`TranslationNames` holds the string-table keys of every name the translator stores: an unnamed preset, radial or touch menu, or config, a mode shift's layer, a macro's verb (tap, hold, toggle, turbo, autofire, warp cursor and the rest) and an unlabeled menu cell's command. With `NameFormat` set, an import names them in the interface language. A run with no lookup, or a lookup that returns nothing or the key, takes `TranslationNames.English`, which a test holds equal to `Strings.resx`.

### Translator version history

`TranslationReport.CurrentTranslatorVersion` is **26**. The 5.3.0 cycle changed import output without a bump, so a report stamped v26 can come from either side of it. Each report stamps the version it was produced under, and the summary digest leads with it. Every bump is summarized in the doc comment above the constant in `TranslationReport.cs`, which is the authoritative changelog. The bumps:

| Version | Commit | What it added |
|---|---|---|
| 1 | `a409f3bb` | Initial translator: authoritative sets, identity rows, matched-side analog passthroughs, split routing, presets and layers, MOUSE_POSITION warp macros. |
| 2 | `fa55dee7` (wave 1) | `single_button` and `gyro_to_mouse` modes, Steam Controller digital-trigger switch members, `#token` localized titles, inner deadzone, `set_led` lightbar and Guide-LED macros, `Long_Press` layer carries, the named-drop vocabulary (haptic, response curve, gyro button mask, activator delay, interruptible, player number, lizard mode, scroll gesture). |
| 3 | `333a1a28` (wave 2) | `Long_Press` key and button macros, xinput `hold_repeats` turbo macros, activator `toggle` latches (`ToggleVcButton` / `ToggleKey`), `camera_reset` as gyro recenter, `mouse_region` cursor-clamp macros. |
| 4 | `058c7b70` (wave 3) | Device-free `InputDevice` macro triggers (retired most `NoDeviceFreeTrigger` skips), DS4 and DualSense trackpad halves as region-windowed sources, `four_buttons`-on-trackpad quadrant collapse, per-row touchpad mouse sensitivity (retired `TouchpadTuningNotPerRow`). |
| 5 | `24c39ab2` (wave 4a) | `flickstick` mode as the Flick Stick source on `KbmMouseX`, with the group's `sensitivity` landing on `ParamFlickCountsPer360`. |
| 6 | `0e66b9bb` (wave 4b) | Trackpad `mouse_region` as Clean absolute `Touchpad {p} Pointer X/Y` rows (region geometry on `ParamPointerCenter` / `ParamPointerExtent`). Retired `AbsoluteMouseApproximated`: `absolute_mouse` is relative in Steam too, so the relative rows are faithful and Clean. |
| 7 | `60048803` (wave 4c) | `radial_menu` and `touch_menu` as first-class `MenuDefinitionEntry` menus with the on-screen overlay. Retired the `RadialMenuNeedsOverlay` / `TouchMenuNeedsOverlay` skips and the two-cell touch-spot approximation. |
| 8 | | Group axis inversion: `invert_x` / `invert_y` flip the emitted mouse-axis source's Invert flag on every mode whose engine read honors it. |
| 9 | | `mouse_joystick` emits right-stick axis rows instead of KbM mouse. Unmerged `CHANGE_PRESET` lowers to a Latch of the target layer. |
| 10 | | Gap closure G1-G15: activator `haptic_intensity` as RumblePulse macros, `button_capture` to the raw SDL MISC1 source, `2dscroll` onto one-shot swipe gestures. |
| 11 | | Response-curve channel: Steam's curve cluster (`curve_exponent` preset and friends) lands on emitted stick axis pairs as per-source params. |
| 12 | | Stick-hosted swipe and wheel: `2dscroll` on a stick lowers each `dpad_*` member's one-shot bindings onto tap macros on the member's wedge read. |
| 13 | | Vocabulary census against Steam's own serializer: `LSTICK_`/`RSTICK_` direction params lower to bipolar thumb-axis rows. |
| 14 | | Self-arming gesture reads: `TrackpadFeatureRequired` retires whole, authoritative slots' mapped gesture descriptors self-enable the gesture gate. |
| 15 | | The swipe / flick skip family closes: gyro-hosted `2dscroll` lowers onto one-shot tap macros on signed gyro-rate halves. `MouseWheelTap` action lands. |
| 16 | | `mouse_delta` builds on the new one-shot `MouseNudge` macro through the engine's accumulate-and-flush mouse lane. `CycleTapList` lands. |
| 17 | | `Double_Press` activators on any host lower to macros on the engine's new DoublePress trigger. Stick-hosted `edge` members build on the new deflection-ring read (`Gamepad LeftStickRing` / `RightStickRing`). |
| 18 | | The response-cluster and gate/latch waves: the curve/range shaping seam widens to every analog lane, click gates ride `GateDescriptor`, and the latch/turbo family completes (`ToggleMouseButton` / `ToggleVcAxis` / `RepeatVcAxisWhileHeld` / `ToggleWheel`). |
| 19 | | Audit-2 semantics: the gyro-hosted `mouse_joystick` rotation matrix stays orthogonal against the yaw-frame flip, `mouse_wheel` `hold_repeats` lowers to repeats. |
| 20 | | `CHANGE_PRESET` sentinel ids (32766 next / 32765 previous) lower as one Cycle activator through every action set in authored order. |
| 21 | | Menu cell icons carry: authored icon names ride `MenuItemDefinition.Icon`, resolved against the local Steam client's binding-icon art. |
| 22 | | The Skyrim notes: `gyro_ratchet_button_mask` lowers onto a slot-level clutch lane grounded per bit against Steam's `k_eGamepadButtonBitMask`. |
| 23 | | `gyro_button` engage arm gains the full bitmask enum, indexing the same table as the ratchet grounding. |
| 24 | | The mass-sweep top four: `button_macro0..4` resolve as the device's extra buttons (bits 32-36, capability-gated). |
| 25 | | Wild-corpus round 2: serializer-vocabulary switch members resolve, `always_on_action` lowers onto the constant-true source with `LayerMask` scoping, radial menus host on the physical dpad / face diamond, `deadzone_shape` lands per source. |
| 26 | | Wild-corpus round 3: the gravity-lean channel ("Gyro Lean X/Y"), capsense reads, trackpad edge members on the finger-ring read, stick `mouse_region` engaging on the v17 deflection ring, trackpad-hosted flickstick, hotbar grids, In-Menu Sensitivity, and the precise `MobileTouchSurfaceOnly` / `ChordWithoutPartner` classes. |

Versions 8 through 26 land across the 4.1.0 cycle. The doc comment in `TranslationReport.cs` carries one block per bump. It records no commit hashes, so the commit for each lives in git history (`git log -S"CurrentTranslatorVersion = N"`). The hashes in the table are the current ones: the repository history was rewritten once, and earlier copies of this page named hashes that no longer resolve.

The Nintendo face-button folding (`a78c64da`, labels folded to positions for Switch-authored configs via `PhysicalSlotResolver.UsesNintendoLabels`) did not bump the version: it changed slot resolution, not report shape.

### Split-config routing

Every binding lands by nature, not by a user-chosen slot. `xinput_button` targets go to the Xbox set (`ButtonA`, `DPadUp`, `LeftTrigger`, `LeftThumbAxisX`...). Key, mouse-button, mouse-move, and scroll targets go to the KbM set (`KbmKey##`, `KbmMBtn0-4`, `KbmMouseX/Y`, `KbmScroll`, `KbmScrollH`). One config routinely fills both.

### Identity bindings, matched analogs, and authoritative sets

An `xinput_button` binding whose resolved source already maps to that target through the device automap (no soft-press, no click gate) is an identity. Every identity emits an explicit row. In `Finalize`, an identity whose `(slot, layer, target)` gained a real row from some other binding is re-absorbed onto that row as an extra source. The rest materialize as rows of their own. Both paths report Clean `RowEmitted`.

Matched-side implicit analog outputs get the same treatment. A `trigger` group with no `output_trigger` redirect passes the analog pull through in Steam without any binding object, and a `joystick_move` group with no `output_joystick` redirect passes the stick through the same way. `Finalize` materializes each as an explicit full-axis row ("Gamepad LeftTrigger" → `LeftTrigger`, "Gamepad LeftStickX/Y" → `LeftThumbAxisX/Y`, right side likewise), one Clean `RowEmitted` per row. The analog source lands first, so a trigger's click identity absorbs behind it, and such rows keep the axis default combine (max-abs) rather than Sum, keeping the pull a clean analog read. These rows only materialize when the Xbox side is in play through bindings at all: a pure keyboard/mouse config keeps zero Xbox rows and no Xbox pad, and a macro-only config keeps its zero-row set on the whole-set passthrough.

The rows must be explicit because imported sets are authoritative (`MappingSet.Authoritative`, stamped by the materializer). `MergeMappingSetsFromLegacy` contributes nothing to an authoritative set when a device is assigned: no sources injected into existing rows, no automap rows appended. Departed-device source cleanup and the empty-row drop still run. That merge was the double-mapping bug: the imported rows spelled a binding out, then the assigned device's auto-mapped legacy descriptors landed on top and the input fired twice.

One deliberate exception: a set with zero rows (a macro-only import) still rides the whole-set legacy passthrough at runtime. The assigned pad automaps wholesale and the macros trigger from that combined output.

Older imports carried two report entries this design retires: the per-preset Clean `DefaultAutomapPassthrough` aggregate (identities emitted zero rows then) and the Partial `AutomapAlsoActive` warning (the automap no longer asserts alongside an authoritative set, so there is nothing to warn about). Both reason keys were deleted with their strings in 6.0.0: no report is stored, so none could name them.

### Presets and layers

The first preset by id becomes the literal layer `"Base"`. Every other preset becomes `"Layer_{FileId}_{presetId}"`. An `active modeshift` group becomes `"Layer_{FileId}_{presetId}_MS_{slotToken}_{groupId}"`. Activator emission (`ShiftActivator.Mode` strings are exact):

| Steam Input construct | ShiftActivator |
|---|---|
| `mode_shift` | `Mode = "Hold"` (`"Toggle"` when the activator carries `toggle = 1`), `InheritUnmapped = true` |
| `controller_action HOLD_LAYER` | `Mode = "Hold"` (`"Toggle"` with `toggle = 1`), `InheritUnmapped = true` |
| `controller_action ADD_LAYER` | `Mode = "Toggle"`, `InheritUnmapped = true` |
| `controller_action REMOVE_LAYER` | A remove hosted inside the layer it removes lowers to `Mode = "Cycle"` over that one layer with `CycleIncludeBase`, `InheritUnmapped = true`. A remove targeting a different layer, or hosted in Base, emits no activator. Partial `RemoveLayerApproximated` either way, unless the same input already engages that layer through a Toggle or Hold activator: then the Cycle is dropped and the entry reports Clean `ShiftLayerEmitted`. |
| `controller_action CHANGE_PRESET` | `Mode = "Custom"` latching the target layer (`LayerMask` = target, `JumpToLayer` cleared, `InheritUnmapped = false`). A lone jump to Base lowers to a single-stop `Cycle` through the hosting layer, and a Base-hosted jump to Base drops as Partial `ShiftLayerEmpty`. |
| Same-input CHANGE_PRESET pairs | Merged to `Mode = "Cycle"` (`CycleLayers` ordinal-sorted, `CycleIncludeBase` when a jump targeted Base) |
| `Long_Press` layer switch | The carrying activator gains `DelayMs` from `long_press_time` (v2). |

Activators duplicate onto whichever mapping set(s) actually contain the layer's rows. `FillActivatorInput` picks `Kind`: `"Axis"` for a directional analog host (stick wedge, gyro rate half) with the half stamp and a threshold (the wedge's own deadzone, or the engine's 30 deg/s gyro-button rate on a gyro rate half), `"Chord"` when the source carries a `GateDescriptor`, `"Button"` otherwise. Trigger pulls deliberately keep `"Button"`, gating at the default `AxisThreshold = 0.5`, because the bipolar axis read rests at -1 and would engage permanently. Since wave 4c, activators evaluate with their true slot index, so an activator descriptor can read slot-scoped families such as menu-item fires.

### Group and activator settings honored

> **Currency note (5.3.0).** The 5.3.0 import changes (the Steam mode reads, the gyro rework, the hotbar) are in [Steam mode reads](#steam-mode-reads) below. Rows here that they touch say so.
>
> **Currency note (4.1.0).** This table records the v7-era state. Waves v17 through v26 consumed most of the drops listed below: click gates now land as real gate sources on the row with a Custom combine expression, the latch/turbo family completed, response curves land on every analog lane, and the haptic / double-press / ratchet clusters all build. Every reason key this table names in its Handling column carries its deletion version in the taxonomy below when the key no longer exists. The authoritative per-setting status is the version changelog above plus `ConfigTranslator.cs` at HEAD.

The v1 translator read six setting keys. The waves widened that considerably:

| Setting | Handling |
|---|---|
| `sensitivity` | Mouse-output groups: `ratio = clamp(sens / baseline, 0.05, 20.0)` with `StickMouseBaseline = 80`, `TrackpadMouseBaseline = 50`. Stick family → per-source `Sensitivity`, gyro family → `GyroSensitivity`, touchpad-finger family → per-row `Sensitivity` (since v4). On a `flickstick` group it is Steam's Dots Per 360° and lands on `ParamFlickCountsPer360`. On a menu it is In-Menu Sensitivity, clamped 10 to 400 into `MenuDefinitionEntry.SensitivityPercent` (v26, 100 = identity). `gyro_to_mouse` and `gyro_to_joystick` read `gyro_natural_sensitivity` instead (see [Steam mode reads](#steam-mode-reads)). |
| `hold_repeats` + `repeat_rate` | `key_press` → a `RepeatKeyWhileHeld` macro. `xinput_button` → a `RepeatVcButtonWhileHeld` turbo macro (since v3), except identity and trigger-axis targets where the row keeps and the repeat drops (Partial `RepeatDropped`). `repeat_rate` clamps 10–1000 ms into the macro interval. |
| `toggle` | On an activator: a `ToggleVcButton` / `ToggleKey` latch macro, or `Mode = "Toggle"` on a layer carry (since v3). No latch for the output → Partial `ToggleDropped`. |
| `long_press_time` | Carries into the activator `DelayMs` on long-press layer switches. |
| `deadzone_inner_radius` | Group deadzone. Also feeds a menu's `EngageDeadzonePercent`. |
| `requires_click` | Trackpad d-pad wedges gain an AND-combined `"Touchpad {p} Click"` gate source. Dropped (Partial `ClickGateDropped`) when a second source joins the target. |
| `output_trigger` | Crossed side emits an axis row to the opposite trigger. Matched side emits its own full-axis passthrough row via the `Finalize` matched-analog pass, with any click identity absorbed behind the analog source. |
| `output_joystick` | Crossed stick emits `{dst}ThumbAxisX/Y` rows. Matched stick emits its own axis pair via the matched-analog pass. Trackpad-as-stick emits them as Partial `TrackpadFeatureRequired`. |
| `mouse_region` geometry | `position_x/y`, `scale`, `sensitivity_horiz_scale`, `sensitivity_vert_scale` land on the pointer-source region params (trackpad host). The clamp macro (stick and trigger hosts) carries only `position_x/y` and `scale`. `teleport_start` / `teleport_stop` → Partial `MouseRegionTuningDropped`. `edge_binding_*` left that list: the edge member consumes it through the v17 stick ring and the v26 finger ring. |
| Menu keys | `touchmenu_button_fire_type` (clamped 0–3, default 0, or 2 for a radial menu on a stick host), `touch_menu_position_x/_y` (default 50/50, a hotbar's 10 or 90 and 80), `touch_menu_scale`, `touch_menu_opacity`, `touch_menu_show_labels`, `touch_menu_button_count`. A hotbar also reads `scroll_wrap` (default 0), `test_param_0` (default 1) and `test_param_1` (default 1). |
| Named drops | `haptic_intensity` aggregates into Partial `HapticIntensityDropped`. Response-curve and range keys → `ResponseCurveNotSupported`. `gyro_button` masks lower onto the engage stamps and name only what cannot (`GyroButtonMaskDropped`). `delay_start` / `delay_end` → `ActivatorDelayDropped`. `interruptable` → `InterruptibleDropped`. Flick stick's `edge_binding_radius`, `mouse_smoothing`, `rotation`, `transition_time` → `FlickStickTuningDropped`. |

Of the v1-era silent fall-throughs, `mouse_dampening_trigger` is the one still named (Partial `MouseModeTuningDropped`). On the mouse modes, `trackball`, `friction`, `mouse_smoothing`, and `mouse_move_threshold` built in v18 and are silent drops again: `MouseFeelChannel.StampFeel` stamps only `acceleration`, because none of the others has a card. `double_tap_time` became the `Double_Press` window in v17 (default 442 ms).

### Steam mode reads

The 5.3.0 cycle (`f20ee655`, `995d0136`, `5049bf78`, `b33a3d8e`) lowers Steam's modes the way the installed client reads them. The offsets and settings come from the doc comments in `ConfigTranslator.cs`, which cite `steamclient64.dll`, the configurator's choice lists, Valve's templates and the Workshop corpus. Every device effect is hypothesis-under-test: none of it was run on a controller. Most reads lower to a descriptor string that `BoundedReads` parses at evaluation time, so a row, a gate, a macro trigger and an activator carry them like any other source.

`SteamTriggerEdges(t, pct)` is the shared hold-back: threshold `t` and a hold-back of `pct` percent of 32767, with `t` pulled in so neither edge leaves the range. It returns the press edge and the release edge as percent of travel.

| Member (`ConfigTranslator.cs` unless named) | What it does |
|---|---|
| `Run` controller-type flags | `HandheldGyroDefaults` (`controller_neptune`, `controller_steamos_handheld`, `controller_zotac_zone`), `AngledTrackpads` (`controller_steamcontroller_gordon`, `_headcrab`), `SwitchGyroDoubling` (the Switch Pro, Switch 2 Pro and Joy-Con types), `HandheldGyroButtons`, `HoriSteamController`, `NintendoGyroTriggers`, `SingleJoyCon`, `HandheldWorldTilt`. Each sets a default the client applies when it loads that controller type. |
| `SteamPadRead` | `dpad` and `four_buttons` on a stick, a trackpad (the finger ring) or, for `dpad`, the gyro (`Gyro Tilt {inner} 90`, inner = `deadzone / 32767 * 90`, capped at 89.9). A direction is `BoundedReads.Wedge`, a four-button cell `Disc`, layout 3 `Hold`, the D-pad's edge `Ring`. `deadzone` defaults to 10000 with 1.25 percent hold-back. `layout` clamps 0 to 3 and defaults to 1. `overlap_region` clamps 2000 to 16000 (default 4000), and a span is 90 degrees for layout 0 and `90 + 180000 / overlap` otherwise, with a margin of a fiftieth of its width. A cell presses within `button_size` (default 18000, 2.0 percent hold-back) of its center at `button_dist` (default 20000). The D-pad edge takes `edge_binding_radius` (default 25000) with 10 percent hold-back and a 1/120 s debounce. `requires_click` defaults on for `four_buttons` and for the D-pad on the side trackpads, and gates `BoundedGate.Click`. A gyro group with gyro buttons gates `Engaged`. |
| `SteamEdgeRead` | The Outer Ring Command on `joystick_move`, `joystick_mouse`, `mouse_region` (`edge_binding_radius`, default 25000, 3 percent hold-back, no debounce) and `flickstick` (`flickstick_command_binding_radius`, clamped 20 to 100, default 80, as `1000 + 31000 * (r - 20) / 80`, 10 percent hold-back). `edge_binding_invert` reads inside the radius. A mode with no edge in the client leaves the member unresolved, and `TranslateMemberGroup` reports `UnknownPhysicalInput` (`GapClosureTranslationTests.EdgeOnAModeWithNone_IsNeverFired`). |
| `SteamTriggerRead` | The trigger mode's Soft Pull as `BoundedReads.Pull(style, full, radius, clickBound, axis)`. `adaptive_threshold` clamps 0 to 5 (default 1, Hair Trigger), `edge_binding_radius` defaults to 10000, and the read's hold-back is 7.5 percent of 32767. Under style 5 with a bound edge the click member becomes the `Full` stage of the same read. |
| `SoftPressSource`, `SoftPressCancel` | A Soft Press as `BoundedReads.Press(style, full, threshold, inner, cancel, component, input)`. `soft_press_sytle` (the client's own spelling) clamps 0 to 5, default 0. `activation_threshold` clamps 0 to 32767, default 4096. `edge_binding_invert` sets `inner`. The value table follows steamclient64.dll's: a trigger's pull for its `click` or `edge`, a stick or side trackpad component for a `dpad_*` member (`X+`, `X-`, `Y+`, `Y-`), `len` for an `edge`, and a side trackpad's `click` keeps the click (SDL reports a touch as full pressure on other pads). Anything else returns null and each binding reports `SoftPressNoAnalog`. The hold-back is 5 percent of 32255. The cancel field is `-` when `interruptable` is 0, else space-joined `fp{read}` (a Full Press or Chord sibling's own read, the full pull for a trigger click), `sib{raw}` (the lowest sibling Soft Press threshold above this one's, never for an inverted press) and `ex{thr}:{in or out}:{c or -}:{sib}` (an Exclusive sibling run on the same value). `SteamTriggerAndSoftPressTests` pins the tokens. |
| `SteamGyroTiltRead` | `dpad_east` and `dpad_west` on `gyro_to_mouse`, `gyro_to_joystick`, `gyro_to_joystick_deflection`, `absolute_mouse` and `mouse_joystick`: `BoundedReads.Level` on `Gyro Tilt {inner} 90`, `inner = deadzone_outer_radius / 32767 * 90` (default 2000), trigger at 2000 with 1.25 percent hold-back, gated on the gyro engage state. North and south return null with `handled` true, so they report `UnknownPhysicalInput`. |
| `OutputJoystick` | `output_joystick` as a `StickOutput`: 0 left, 1 right, 2 the mouse for `joystick_move`, `joystick_mouse` and `joystick_camera`, anything else `None`. With no setting the mode picks: `joystick_mouse` the mouse, `joystick_move` and `joystick_camera` the input's own side (right for the right trackpad, face buttons, right trigger and right stick, left otherwise), `gyro_to_joystick_deflection` the left, the rest the right. A `joystick_mouse` sent to a stick lowers through `TranslateJoystickMove`. |
| `GyroTurningSources`, `GyroConversionStyle` | The turning legs of a gyro group. `gyro_to_2d_conversion_style` (0 yaw, 1 roll, 2 yaw plus roll, 3 advanced with `gyro_mouse_sample_angle_offset`, 4 Player Space, 5 World Space, 6 Laser Pointer). Styles 4 and 5 set `TranslatedProfile.GyroSpace`. The older `gyro_axis` reads 0 yaw, 1 roll (inverted), 2 yaw and roll with `gyro_yaw_scale` and `gyro_roll_scale` (integers, 10000 = 1.0). The default is 2 on a handheld type, for `gyro_axis` on the absolute-mouse classes and for the conversion style, else 0. A `gyro_axis` other than the default, with no angle offset, replaces the style. `relative_mouse` always turns with yaw. |
| `YawRollJoin` | `gyro_axis` 2 marks the two turn legs (`Run.BlendPair`), and `Finalize` sets the row's `CombineMode` to `Custom` with the join as `CombineExpression`: the signed length of the legs when their signs agree or the yaw leg is strictly larger, else `sqrt(abs(roll^2 - yaw^2))` signed by the roll leg. `SteamGyroYawRollBlendTests` evaluates the expression. |
| `GyroNaturalSensitivity`, `GyroOutputMixer` | `gyro_natural_sensitivity` (0 to 3000, default 250) divided by 100 on the mouse and by 250 on a stick, clamped 0.05 to 20. An old `sensitivity` other than 100 moves in, doubled and capped at 3000 on the Switch family. `gyro_vertical_horizontal_ratio` (0 to 800, default 400) gives the horizontal and vertical shares, and an old `sensitivity_vert_scale` migrates into it as the client migrates it. |
| `SteamRotationDeg` | Rotation in degrees. `rotation_2` is the setting. The older `rotation` moves in only for `absolute_mouse`, `mouse_joystick` and `flickstick`, times 1.5 truncated toward zero on a handheld's absolute mouse. An original Steam Controller defaults the right trackpad to 15 and the left to -15 in those modes. |
| `ResolveGyroActivation`, `ApplyGyroActivation`, `FinalizeGyroActivation` | The gyro's buttons as a `k_eGamepadButtonBitMask` mask: `gyro_ratchet_button_mask`, else a legacy `gyro_button` through `LegacyGyroButtonMask` with the per-type corrections, else the default (right trackpad touch, right trackpad or stick touch on handheld types, right stick touch on the HORI Steam controller). `gyro_button_invert` is the behavior (1 Hold, the default, 0 Release, 2 Toggle) and `gyro_ratchet_button_requireany_or_all` picks any or all. Each layer's first gyro group records a `TranslatedGyroActivation`. When every layer agrees, one button that turns the gyro on or toggles it sets `GyroEngageDescriptor`, buttons that release set `GyroRatchetDescriptors`, and anything else goes to `GyroActivationByLayer["Base"]`. Differing layers fill the lane per layer. The lane's stamp form is, per layer, the layer name, an equals sign, the mode, a comma, `Any` or `All`, a comma, and the buttons separated by pipe characters, with the layers joined by semicolons (`TranslatedGyroActivation.Encode`, joined by the materializer onto `MappingSet.WorkshopGyroActivation`). `WorkshopTuningApplier.FoldGyroStamps` moves it to the assigned device's `PadSetting.GyroActivation`, the Gyro card's Gyro On rows, which `InputManager` reads into `GyroActivationOn`. |
| `EmitGyroTiltPair`, `EmitGyroDeflection`, `AddGyroTiltRows` | A joystick-class group on the gyro, and the deflection mode, as the `Gyro Tilt X` and `Gyro Tilt Y` pair with `ParamTiltRangeDeg` and `ParamTiltInnerDz`, gated on `Gyro Engaged` while the group has gyro buttons. The joystick classes read inner = `deadzone_inner_radius / 32767 * 90` and range = `2.8125 + deadzone_outer_radius / 32767 * 87.1875` (outer default 16000), with the neutral at `gyro_neutral` (default 16384). The deflection mode reads `gyro_deflection_to_joystick_min` (default 2) and `_max` (default 45, clamped to the read's 1 to 90), `gyro_to_joystick_power_curve` (10 to 400, default 100) as the exponent and `gyro_to_joystick_out_min` as the anti-dead-zone floor. It sets `GyroRecenterOnEngage` when a gyro button and Use Relative are on. |
| `TranslateMenuGroup(hotbar: true)` | `hotbar` lowers to a `MenuKind.Hotbar` menu. The four controls are `SteamPadRead("dpad", ...)` reads with `layout` 0 and `deadzone` 20000 when the group sets neither, written to `HotbarShowDescriptor` (south), `HotbarPreviousDescriptor` (west), `HotbarNextDescriptor` (east) and `HotbarFireDescriptor` (north), only on stick, trackpad and gyro hosts. A D-pad or face-diamond host leaves them empty. `HotbarWrap`, `HotbarDismissOnFire` and `HotbarRecenter` come from `scroll_wrap`, `test_param_0` and `test_param_1`. The cell count is the last bound index plus one, cut by `touch_menu_button_count` when set, at most 16. The bar sits at y 80, x 10 for a left trackpad, left stick or D-pad host and x 90 otherwise. A radial menu on a stick host defaults `touchmenu_button_fire_type` to 2 (`MenuFireType.TouchRelease`), every other menu to 0. |
| `MenuHotbar.Step`, `DefaultControl`, `ControlDescriptor` (`MenuHotbar.cs`) | The runtime. `Step` runs the client's hotbar update once per poll (`HoldMs = 1000/30`): Show toggles the bar and drops the selection when it hides, Next and Previous step to the next bound cell (`TryStep`, a lap at most, `HotbarWrap` goes round), and each `MenuFireType` fires as the client orders it. `DefaultControl` supplies an empty control's read: the D-pad's or diamond's buttons by position, else a `Wedge` on the host's ring at the menu's `EngageDeadzonePercent` (clamped 1 to 95), gated on a click for a touchpad host. `SteamDeadzonePercent = 61` is Steam's 20000 of 32767. `MenuHotbarTests` and `SteamHotbarImportTests` hold it. |
| `WorkshopProfileMaterializer.KeyboardMenuFor` | A `ShowOnScreenKeyboard` macro becomes a keyboard menu (#566) on one slot, the Xbox slot when present, with a menu id one past the set's highest. The macro's first device-free trigger input, and its second when present, become the opener's inputs, a half-axis read keeps its `H` or `IH` prefix and its threshold (clamped 1 to 99) as the press point, `OnRelease`, `HoldForMs` and `DoublePress` become `KeyboardOpenPress.Release`, `.Hold` and `.DoublePress` with the time clamped 50 to `KeyboardMenuDefaults.MaxOpenPressMs`, and the macro's layer mask gates the menu. No input to open it with returns null. `WorkshopKeyboardMenuImportTests` (`PadForge.Tests`) holds it. |
| `PhysicalSlotResolver` trigger reads | `TriggerClick` is `DeadZone = 90` on the half-axis read, which is 50 + 90 / 2 = 95 percent of the pull. `TriggerFullPullDescriptor` is `(BoundedReads.FullPullRaw - 0.5) / 32767 * 100` percent (`FullPullRaw = 31128`). `TriggerSoftPullDescriptor` is 1600 / 32767 percent, used for `left_trigger_threshold` and `right_trigger_threshold` and for ratchet bits 24 and 25. A macro fed by an analog trigger pull fires at `TriggerAxisThresholdPercent = 50 + DeadZone / 2`. |
| Other | `scrollwheel` hands its `click` and `touch` members to the member walk after the scroll lowering. On the gyro, `PhysicalSlotResolver` seats `button_a` on the `dpad_north` wedge and `button_y` on `dpad_south`, the reverse of the stick hosts, as the client's `four_buttons` mode presses them. `KEYPAD_ENTER` is `0x88` in `SteamInputVkTable` (PadForge's own Numpad Enter index, sent out as `VK_RETURN` with the extended flag), and `SteamInputVkTable.IsRowKey` says whether the row engine has a key. `SteamVocabulary.MemberLabel` names the bounded reads in the manifest ("LeftStick Up", "Touchpad 0 Right Down", "LeftTrigger Soft Pull"). |

### MOUSE_POSITION coordinates

The translator keeps Steam's normalized 16-bit space: `NormalizedX/Y = clamp(x, 0, 65535)`. The materializer converts to primary-monitor physical pixels: `round(n / 65535 * (screen - 1))` clamped to the screen, using `GetSystemMetrics(SM_CXSCREEN/SM_CYSCREEN)`. The result feeds a `MoveMouseToScreenPosition` macro action (one cursor warp on fire).

### Determinism and caps

Same config + same options = identical output, asserted by test. Ordering: presets ascending by id, group entries by `(slotToken, groupId)`, inputs by name, final rows by `(Kbm, Base-first, Layer, Target)` ordinal, and activators by `(LayerMask, Descriptor, Mode)` with a dedup key. Constants: `MaxRowsPerSlot = 5000` per slot class (exceeding it emits Error `RowCapExceeded` and stops adding rows for that slot), `MaxReferenceDepth = 4` for `reference`-mode group chains (cycles and overruns emit Error `ReferenceCycle`). All emitted sources carry an empty `DeviceGuid`.

---

## TranslationReport

`TranslationStatus`: `Clean = 0`, `Partial = 1`, `Skipped = 2`, `Error = 3`. Entries carry `Status`, `ReasonKey`, `ReasonArgs`, `SourcePath`, `Binding` (raw binding text), and `Emitted` (the unlocalized `{target} <- {descriptor}` line, like `KbmKey57 <- Touchpad 0 DPadUp`, which the browse dialog splits to fill the manifest's source and target columns). Each status has its count (`CleanCount`, `PartialCount`, `SkippedCount`, `ErrorCount`), and `ChangeStatus(entry, status)` gives an entry another status and moves the counts along. The report also counts rows per set, plus macros, menus (`MenuCount`), and shift activators across both sets, and `ToSummaryString()` renders the provenance digest (`v7 rows:x0+k46 macros:2 menus:1 layers:3 clean:48 partial:6 skipped:23 errors:0`).

Reason keys are resx keys in the `Workshop_Tr_*` namespace, resolved at display time so the manifest localizes. A report lives only as long as the import that made it: the profile keeps the `ToSummaryString()` digest, which names no key, and no entry is stored. So a retired key is deleted with its locale strings (each deletion is named in the changelog comment in `TranslationReport.cs`), and `ReasonVocabularyTests` fails on a key that nothing gives. The live vocabulary is exactly the `Workshop_Tr_*` set in `Strings.resx` at HEAD. The family taxonomy below is the v7-era snapshot and reads as historical structure, not the current key list. Twenty of the keys it lists have since been deleted, each marked in place with the version that deleted it. Nine keys that arrived after the snapshot are listed separately below the taxonomy.

### Emission (Clean)

| Key | Trigger |
|---|---|
| `Workshop_Tr_RowEmitted` | A mapping-row source emitted normally. |
| `Workshop_Tr_ShiftLayerEmitted` | A shift activator emitted (`layer: {name}`). |
| `Workshop_Tr_MenuEmitted` | A radial or touch menu emitted (`{count}` bound cells). v7. |
| `Workshop_Tr_MacroEmitted` | A macro emitted. Always Clean, at seventeen emission sites. v4. |
| `Workshop_Tr_ToggleLatchEmitted` | An activator `toggle` latch emitted (`latches {output}`). Clean normally, Partial only when a kept momentary row rides beside the latch and re-asserts the target during the unlatching press. v3. |

### Approximations and caveats (Partial)

| Key | Trigger |
|---|---|
| `Workshop_Tr_TrackpadFeatureRequired` | Trackpad wedge / trackpad-as-stick / touch-spot rows that need a touchpad feature enabled (`Touchpad joystick output` or `Touchpad touch spots`). **Deleted in v14.** |
| `Workshop_Tr_SoftPressApproximated` | `soft_press` becomes a plain press threshold (a 15% deadzone on an analog trigger pull). Sources that need a touchpad feature report `TrackpadFeatureRequired` instead. **Deleted in v17.** |
| `Workshop_Tr_MacroTriggerViaXboxOutput` | A macro whose trigger reads the Xbox slot's combined output (autofire, key-on-release, or cursor warp on a standard pad button). **Deleted in v15.** |
| `Workshop_Tr_RepeatDropped` | `xinput_button` with `hold_repeats` on an identity or trigger-axis target: row kept, turbo dropped. Other targets get a turbo macro instead (v3). **Deleted in v18.** |
| `Workshop_Tr_RemoveLayerApproximated` | `REMOVE_LAYER`. Since v10 a remove hosted inside its own layer builds a single-stop Cycle, still reported Partial. Other removes still have no construct. |
| `Workshop_Tr_ClickGateDropped` | A `requires_click` gate abandoned when a second source joined the target. **Deleted in v18.** |
| `Workshop_Tr_ToggleDropped` | An activator `toggle` with no latch for that output. v3. **Deleted in v18.** |
| `Workshop_Tr_CameraResetApproximated` | `camera_reset` approximated as a gyro recenter. v3. |
| `Workshop_Tr_MouseRegionApproximated` | A stick- or trigger-hosted `mouse_region` approximated as a centered cursor clamp while the surface is held (`{scale}%`, region center `{x}%, {y}%`). v3. Trackpad hosts go Clean via the pointer family instead (v6). |
| `Workshop_Tr_MouseRegionTuningDropped` | `teleport_start` / `teleport_stop` dropped, on both the pointer-row and clamp-macro branches. v3. |
| `Workshop_Tr_TouchQuadrantApproximated` | `four_buttons` cells share the hosting touch surface (no per-cell zones). v4. **Deleted in v18.** |
| `Workshop_Tr_TrackpadHalfApproximated` | A binding hosted on one half of the touchpad where PadForge reads the whole pad. v4. **Deleted in v18.** |
| `Workshop_Tr_MenuIconsDropped` | Menu cells with icons render text labels (`{count}` cells). v7. **Deleted in v21.** |
| `Workshop_Tr_MenuTuningDropped` | In-menu `sensitivity` and other unsupported menu tuning. v7. **Deleted in v26.** |
| `Workshop_Tr_FlickStickTuningDropped` | Flick stick keys with no PadForge equivalent (`edge_binding_radius`, `mouse_smoothing`, `rotation`, `transition_time`). v5. **Deleted in v26.** |
| `Workshop_Tr_SetLedDefaultApproximated` | A restore-default `set_led` approximated as clearing the override. v2. **Deleted in v17.** |
| `Workshop_Tr_HapticIntensityDropped` | Per-config aggregate of dropped haptic-feedback settings (`{count}` bindings). v2. **Deleted in v22.** |
| `Workshop_Tr_ResponseCurveNotSupported` | v2. Since v18 the curve/range cluster lands on every analog lane, so the args name `deadzone_shape` only where no pair channel consumes it (every productive group except `joystick_move`, `mouse_joystick`, the stick-hosted `joystick_mouse`, `joystick_camera`, and `gyro_to_joystick` groups, and a group whose `output_joystick` routes nowhere) plus the defensively-listed `output_curve`. Since 5.3.0 a `gyro_to_joystick` group on the gyro also names `GyroJoystickUnreadKeys` (the output range, power curve, speed range, dead zones and precision), the gyro tilt pair names an unread `sensitivity` or axis scale, and the deflection mode names `gyro_to_joystick_out_max` and `gyro_to_joystick_enable_angle_catchup`. |
| `Workshop_Tr_GyroButtonMaskDropped` | v2. Since 5.3.0 the note names only `gyro_button_invert` values other than 0, 1, and 2, and the residual mask of ungrounded `gyro_ratchet_button_mask` bits (`ApplyGyroActivation`). A legacy `gyro_button` converts through `LegacyGyroButtonMask`. |
| `Workshop_Tr_ActivatorDelayDropped` | `delay_start` / `delay_end` press delays dropped. v2. **Deleted in v22.** |
| `Workshop_Tr_InterruptibleDropped` | A non-interruptible press behaves as a normal press. v2. **Deleted in v18.** |
| `Workshop_Tr_MissingModeShiftGroup`, `Workshop_Tr_MissingPreset`, `Workshop_Tr_ActivatorInputNotSupported`, `Workshop_Tr_ShiftLayerEmpty`, `Workshop_Tr_PresetHasNoActivator` | Layer and preset-switch diagnostics: dangling references, activator sources that cannot drive a layer (tap or swipe gestures and gyro rate reads outside the latching one-shot arms), layers that produced no rows, presets nothing switches to. |

### Skipped

| Key | Trigger |
|---|---|
| `Workshop_Tr_GameActionsNotSupported` | Per-preset aggregate of `game_action` bindings (`{count}` in-game actions, Steam-only). |
| `Workshop_Tr_SteamSystemAction` | Steam-client system verbs (`system_key_0` and the `SteamClientActions` families). `SCREENSHOT` builds a PrintScreen macro since v10 (silent since v17), `SHOW_KEYBOARD` builds a macro that the materializer turns into a keyboard menu (#566, silent since v17), and `SYSTEM_KEY_1` left this key in v20. |
| `Workshop_Tr_PlayerNumberActionNotSupported`, `Workshop_Tr_LizardModeActionNotSupported` | Steam-client actions with no equivalent. v2. |
| `Workshop_Tr_ScrollWheelModeNotSupported` | The `scrollwheel` group mode (circular scrolling). Its `click` member still translates. **Deleted in v16.** |
| `Workshop_Tr_ScrollGestureModeNotSupported` | The `2dscroll` directional-swipe mode. v2. **Deleted in v14.** |
| `Workshop_Tr_MenuEmpty` | A menu with no bound cells. v7. |
| `Workshop_Tr_MenuSurfaceNotSupported` | A menu hosted on a surface with no direction or position read (`{host}`). v7. Sticks and trackpads carry menus from v7, the physical dpad and face diamond from v25, and the gyro lean pair from v26. |
| `Workshop_Tr_FlickStickSurfaceNotSupported` | A `flickstick` hosted on neither a stick nor a trackpad (`{slot}`). v5. Trackpad hosts build on the touch-surface flick family since v26. |
| `Workshop_Tr_LongPressNotSupported` | Residual only. Since v24 every impossible `Long_Press` binding reroutes into its own binding's class, so this names genuinely unknown vocabulary. |
| `Workshop_Tr_ReleaseActivatorNotSupported` | A `release` on a mouse or pad button skipped. **Deleted in 6.0.0**, with no emission site since v15: release activators build tap macros on mouse and pad buttons (v10) and on trigger pulls, stick directions, and wheel detents (v15), and on a `key_press` an on-release macro. (`Workshop_Tr_DoublePressNotSupported` sat here too, **deleted in v17**: `Double_Press` now lowers to macros on the engine's DoublePress trigger.) |
| `Workshop_Tr_EdgeInputNotSupported` | An `edge` input on a non-trigger slot. **Deleted in v17.** |
| `Workshop_Tr_NoDeviceFreeTrigger` | Residual only: a `mouse_region` on a host with no engage read (the gyro, button surfaces). A memberless full-screen region there drops silently (v26). Paddle-, touchpad-, and gyro-hosted macros translate via device-free triggers since v4. |
| `Workshop_Tr_UnknownBindingType`, `Workshop_Tr_UnknownKey`, `Workshop_Tr_UnknownMouseButton`, `Workshop_Tr_UnknownXInputButton`, `Workshop_Tr_UnknownPhysicalInput`, `Workshop_Tr_UnknownGroupMode`, `Workshop_Tr_UnknownActivatorType`, `Workshop_Tr_UnsupportedControllerAction` | Unknown-token family: forward-compat catch-alls so translator drift degrades to labeled skips, never a crash. |

### Errors

| Key | Trigger |
|---|---|
| `Workshop_Tr_MissingGroup` | A preset references an absent group id. |
| `Workshop_Tr_ReferenceCycle` | `reference` chain cycles, dangles, or exceeds depth 4. |
| `Workshop_Tr_RowCapExceeded` | A slot class would pass 5000 rows. |

### Keys added after the v7 snapshot

Sixteen live keys post-date the taxonomy above. Definitions and arguments ride `TranslationReasons` in `TranslationReport.cs`.

| Key | Status | Trigger |
|---|---|---|
| `Workshop_Tr_ScrollWheelApproximated` | Partial | A trackpad `scrollwheel` group lowered onto the vertical finger drag: circular scratch geometry as a linear drag. v10. |
| `Workshop_Tr_AxisInversionNotApplied` | Partial | A Steam inversion with no source flag to carry it: `invert_z` (no third mouse-delta axis) or flick-stick inversion (the angle read ignores Invert). The row emits un-inverted. |
| `Workshop_Tr_MouseModeTuningDropped` | Partial | `mouse_dampening_trigger`: cross-input analog modulation has no per-source channel. v8, narrowed to this key in v18. Since 5.3.0 it also names `GyroClassUnreadKeys` on a gyro-hosted `gyro_to_mouse` and the `rotation_2` / `rotation` pair on a `mouse_region`. |
| `Workshop_Tr_DeadZoneRadialResidual` | Partial | Pair-host deadzone geometry: the inner radius reaches only the digital per-source `DeadZone` and the outer applies per axis, so diagonals overshoot. v19. |
| `Workshop_Tr_RotationNonlinearWithheld` | Partial | Curve exponent, anti-deadzone, and accel withheld on a rotated group, because per-leg nonlinear shaping does not commute with the rotation's two-source Sum. v19. |
| `Workshop_Tr_LayerReleaseEdgeApproximated` | Partial | A release-hosted carrier with no edge to move: the Hold carrier of a `HOLD_LAYER` or held mode shift, which is level-driven and lowers one edge early, and the press-edge Cycle of a sentinel set cycle or of merged same-input `CHANGE_PRESET` jumps. Every other carrier takes the exact release edge via `ShiftActivator.FireOnRelease`. v19. |
| `Workshop_Tr_MenuIconUnresolved` | Partial | A cell icon reference outside the Steam client's bare-filename art shape. `@`-prefixed names are the configurator's app-provided namespace and degrade silently instead (v24). v21. |
| `Workshop_Tr_MobileTouchSurfaceOnly` | Skipped | Steam Link on-screen touch controls: `button_macro5..7` (bits 37-39) sit past SDL's whole gamepad surface, and the One / Two Finger Taps (bits 48/49) are mobile-overlay gestures. v26. |
| `Workshop_Tr_ChordWithoutPartner` | Skipped | A chord activator whose settings carry no `chord_button`. The partner picker was never set, so not even Steam can fire it. v26. |
| `Workshop_Tr_GyroLaserPointer` | Partial | `gyro_to_2d_conversion_style` 6, Steam's Laser Pointer: no counterpart, read as yaw. 5.3.0. |
| `Workshop_Tr_GyroRollFromHorizon` | Partial | A gyro tilt pair whose roll Steam measures from the horizon: the joystick classes' gyro read, the D-pad and `four_buttons` on the gyro, and the deflection mode with Use Relative Roll off or no gyro button. PadForge measures from the pose at profile start and at Gyro Recenter. 5.3.0. |
| `Workshop_Tr_GyroPitchFromHorizon` | Partial | The pitch twin: Steam centers pitch at a fixed angle from flat (`gyro_neutral`, 45 degrees for `four_buttons`, or the deflection mode's World Tilt Offset, 15 degrees, or 85 on handheld types). `{0}` = that angle. 5.3.0. |
| `Workshop_Tr_GyroTiltRangeCapped` | Partial | A deflection maximum past 90 degrees: the tilt read is the arc sine of one gravity component and stops at 90. `{0}` = the file's angle. 5.3.0. |
| `Workshop_Tr_OutputJoystickUnrouted` | Partial | An `output_joystick` value the client routes to neither stick nor the mouse (`OutputJoystick` returns `StickOutput.None`). The pair maps to nothing. `{0}` = the value. 5.3.0. |
| `Workshop_Tr_DpadPulseHeld` | Partial | A D-pad in layout 2, Steam's analog emulation, which pulses each direction. PadForge holds the direction while pushed. One entry per group that binds a direction (`ReportSteamPadDifferences`). 5.3.0. |
| `Workshop_Tr_SoftPressNoAnalog` | Skipped | A Soft Press activator on an input Steam's Soft Press reads no analog value from (`SoftPressSource` returns null), so Steam never fires it. 5.3.0. |

### Deleted in 6.0.0

These keys had no emission site left. The versions that stopped emitting them kept them for stored reports, but no report is stored, so 6.0.0 deleted them with their locale strings:

| Key | Retired | Why |
|---|---|---|
| `Workshop_Tr_DefaultAutomapPassthrough` | v1 cycle | Identity bindings emit explicit rows now. |
| `Workshop_Tr_AutomapAlsoActive` | v1 cycle | Authoritative sets retired the condition. |
| `Workshop_Tr_TouchpadTuningNotPerRow` | v4 | Touchpad mouse sensitivity applies per row now. |
| `Workshop_Tr_AbsoluteMouseApproximated` | v6 | `absolute_mouse` is relative in Steam too. The relative rows are faithful and report Clean. |
| `Workshop_Tr_TouchMenuNeedsOverlay`, `Workshop_Tr_RadialMenuNeedsOverlay` | v7 | Menus import as on-screen menus. |
| `Workshop_Tr_LongPressKeyTap` | v10 | A `Long_Press` key rides the `HoldKey` pair (down at threshold, up on release), so nothing taps. |
| `Workshop_Tr_UnsupportedKey` | v10 | VKs outside the KbM row engine's closed list ride SendInput `HoldKey` macros, so nothing is unsupported. |
| `Workshop_Tr_MouseRegionNotSupported` | v3/v6 | Mouse regions route to pointer rows, clamp macros, or the `NoDeviceFreeTrigger` residual. |
| `Workshop_Tr_ReleaseActivatorNotSupported` | v15 | Release activators build tap macros on mouse and pad buttons (v10) and on trigger pulls, stick directions, and wheel detents (v15). |
| `Workshop_Tr_TriggerThresholdApproximated` | never emitted | Defined and localized, and no translator version gave it. |

Three keys added and retired inside the 5.3.0 cycle (`GyroRollContribution`, `GyroLocalSpaceAdvanced`, `GyroYawRollBlend`) never shipped, so no released report names them. `mouse_wheel` scroll bindings are not skipped. They emit `KbmScroll`/`KbmScrollH` rows. Empty bindings and `EMPTY_SUB_COMMAND` drop silently.

---

## Cache

`SteamWorkshopCache` roots at `%LOCALAPPDATA%\PadForge\SteamWorkshopCache` with two independent budgets: `DefaultGeneralBudgetBytes = 50 MB` (everything but art) and `DefaultArtBudgetBytes = 60 MB` (art). Categories:

| Category | Directory | TTL | Budget group |
|---|---|---|---|
| `Games` | `games/` | 24 h | General |
| `Search` | `search/` | 24 h | General |
| `Vdf` | `vdf/` | none (immutable per file id + `time_updated`, evicted by LRU only) | General |
| `Personas` | `personas/` | 7 d | General |
| `Art` | `art/` | 7 d, stale-ok | Art |

Writes are atomic (temp file + `File.Move` overwrite under a lock), then the budget is enforced by deleting least-recently-accessed files first. TTL freshness rides last-write time, LRU recency rides last-access time, both stamped from an injectable clock for tests. `TryGetBytes` deletes an expired entry. `TryGetBytesStaleOk` (the art path) reports staleness but keeps the entry so the artwork client can serve it on network failure. A key of up to 96 characters from `[0-9A-Za-z._-]` passes through as the file name. Any other key falls back to a lowercase SHA-256 hex name. `Clear()` backs the Settings button.

---

## Local legacy fallback

`LocalWorkshopConfigStore` is the no-network path for configs whose `file_url` is absent (pre-2017) or dead. Read-only, never writes. Resolution order:

1. Steam install path from `HKCU\Software\Valve\Steam\SteamPath`, falling back to `HKLM\SOFTWARE\WOW6432Node\Valve\Steam\InstallPath`.
2. Library roots from `steamapps/libraryfolders.vdf` (or `config/libraryfolders.vdf`), parsed with the same VDF parser. Both the current object shape and the pre-2021 flat shape are handled, and non-numeric keys are skipped.
3. Per library: `steamapps/workshop/content/241100/{publishedFileId}/`, preferring `controller_configuration.vdf` (SteamPipe-manifest items) and falling back to `*_legacy.bin` (pre-manifest UGC, ordinal-smallest name for determinism). Both payloads are text VDF.

Files past the parser's 10 MB cap are refused. The layout was grounded against Valve's Workshop implementation guide and a live install (86/86 subscribed items readable, 45 valid v3 configs).

---

## Provenance and the update check

`SteamWorkshopSource` (in `SettingsService.cs`, serialized as the `<SteamWorkshopSource>` element on `ProfileData.WorkshopSource`) carries `PublishedFileId`, `AppId`, `GameName`, `Title`, `TimeUpdated` (unix seconds at import), `ImportedAt` (UTC), and `TranslationSummary` (the report digest). Null on every non-imported profile.

Provenance is identity-scoped, like `Name` and `Id`. The runtime snapshot copiers exclude it by design: guard comments pin that at `SettingsService.UpdateActiveProfileSnapshot` (the mirror the 250 ms autosave path runs) and at `InputService.SaveActiveProfileState`. `SnapshotCurrentProfile` never captures it, which is what makes a **Save As** fork user-authored with no Workshop link. Compaction preserves it (`Compaction_PreservesProvenance`).

The update check (`OnCheckWorkshopUpdates` in `MainWindow.xaml.cs`) short-circuits with a status line when the opt-in is off, collects profiles with a nonzero `PublishedFileId`, and issues one batched `GetPublishedFileDetails` POST over the distinct ids. Only per-item `Result == 1` responses count (removed or banned items stay unreported). Stale means `fresh.time_updated > stored TimeUpdated`, strictly. Clean runs end in a status line. Stale runs raise a `ConfirmDialog` whose primary button, **Browse Community Configs**, opens Get Profiles on its Community tab (`ShowGetProfiles(GetProfilesTab.Community)`). It is not surfaced anywhere else in the UI: provenance is persisted-but-invisible metadata whose only consumer is this check.

---

## App-side wiring

### CommunityConfigsPanel

Get Profiles' **Community** tab (`GetProfilesDialog`, opened by `MainWindow.ShowGetProfiles(GetProfilesTab.Community)`). The window takes 1100 by 780 on this tab, 900 by 640 at the least (`SizeFor`), held inside 95 percent of the work area. The panel has a three-state flow (`WsState`): `Cold` (opt-in off, showing the endpoint list and an enable button), `Search` (the games column), `Browse` (a game's configs). The dialog's search box shows on the tab while the panel is not cold and hands its text and keys to the panel (`SearchTextChanged`, `SearchKeyDown`). Search debounces 500 ms, requires 2+ characters, and takes the top 12 store matches. Covers decode off the UI thread (`DecodeBitmap`) at the width they show, through a `ReleasingStream`, so a frozen cover keeps its decoded pixels and lets go of the downloaded file. The **What Comes Across** pane has exactly five mutually exclusive fills: idle, loading, legacy, error, result. Only result shows **Becomes**, and `CanSave` (a translated profile in hand) enables the dialog's **Save Profile** and **Save and Apply** through `CanSaveChanged`. Layer chips re-run the translation with a new `IncludedPresetIds` set, and a **Becomes** pick re-runs it with the gamepad type, Xbox or PlayStation (`BecomesState`), passed to `WorkshopProfileMaterializer.Materialize`. Legacy selection tries `LocalWorkshopConfigStore` before showing the subscribe prompt, and the same fallback fires for dead CDN URLs.

### WorkshopProfileMaterializer

`Materialize(translated, source, gamepadType)` builds the `ProfileData`. It creates only the slots the translation demands (`NeedsXboxSlot` / `NeedsKbmSlot`), packed from slot 0 with the gamepad VC first when present: a split config lands the gamepad at slot 0 and keyboard/mouse at slot 1, while a pure keyboard/mouse config imports as a single KbM VC at slot 0. The gamepad is `gamepadType`, the panel's **Becomes** pick: PlayStation, or Xbox for any other value. Both read the same gamepad targets, so the set is the same either way. Each created slot is enabled with its translated mapping set attached. The gamepad slot takes `InputManager.GetDefaultProfileId(gamepadType)`, and a keyboard-and-mouse slot's id stays null. Every other slot stays empty. Device assignments stay empty on purpose, so the abstract Gamepad descriptors resolve on whatever the user assigns. Macros land on `PadIndex = 0` (the first created slot: Xbox when demanded, otherwise the KbM slot that a macro-only or key-only config creates). Combined-output triggers use `OutputController`, and device-free descriptor triggers use `InputDevice`. Name falls back to `Workshop_DefaultProfileName` ("Workshop Profile" in English). When provenance is supplied it stamps `ImportedAt` and `TranslationSummary`.

`MappingSet.Authoritative` is set on each claimed slot, and only on those. The translator spells every binding out, automap-identical ones included, so the legacy merge must add nothing on top when a device is assigned. An unclaimed slot gets a fresh `MappingSet` that stays non-authoritative, because a slot the user creates later has to automap normally.

Five carriers ride the claimed slots as `MappingSet.Workshop*` stamps, parked there because the import runs before any device exists and the settings they belong in are keyed by device guid:

- `WorkshopLeftStickDeadZoneShape` / `WorkshopRightStickDeadZoneShape` ride the Xbox set alone, since the thumb pairs they shape live there.
- `WorkshopGyroEngageDescriptor` plus its `Invert` and `Toggle` flags ride **every** claimed slot, because a split config hosts gyro mouse rows on the KbM slot and gyro stick rows on the Xbox slot while the engage gate is per slot.
- `WorkshopGyroRatchetDescriptors` (pipe-joined) rides every claimed slot for the same reason.
- `WorkshopGyroSpace` ("Player" or "World") rides every claimed slot, since the gyro rows sit on whichever side the config put them.
- `WorkshopGyroActivation` and `WorkshopGyroRecenterOnEngage` ride every claimed slot like the ratchet.

Menus clone onto every claimed slot's `MappingSet.Menus` on the same logic, except the keyboard menu a Show Keyboard binding becomes, which goes on one slot (see `KeyboardMenuFor` above) because a menu on each slot would answer one press twice: the menu runtime and its fired-set provider are slot-keyed, each slot's rows read their own slot's fires, and the overlay publisher dedupes at display time.

`BuildMacros` returns an empty array, never null. On `ProfileData`, a null `Macros` is the legacy sentinel meaning "saved before macros rode profiles, leave the live set alone", and a Workshop import owns its state outright, so it has to clear the outgoing profile's macros rather than inherit them.

Two translated actions lower to a pair of macros rather than one:

- `HoldKey` and `HoldMouseButton` become a press leg that SETs the `ToggleKey` / `ToggleMouseButton` latch and an `OnRelease` twin that CLEARs it, sharing a nonzero `PairId` unique within the profile. The latch is what makes the held key visible to the per-frame reconcile and to the engine-stop and profile-switch release paths, which a raw key-down cannot reach. Neither leg consumes its trigger buttons, since both read the same trigger and a consumed bit would release the twin early. Clearing an unset latch is a no-op, so a tap below a `Long_Press` threshold stays harmless.
- `MouseLimitRegion` becomes an engage macro on `OnPress` and a release twin on `OnRelease`, because the translator's clamp is semantic while the engine clamp is a toggle primitive (#110). Region geometry folds into centered per-edge insets computed from `GetSystemMetrics`. An off-center region clamps at the same size around the screen center, which the translator already reported Partial. Activator delays ride the pair as Steam's shifted window: `delay_start` before the engage leg, `delay_end` before the release leg.

`MacroData.LayerMask` is stamped on all three build legs, the single-macro path included. The omission on the region-clamp pair was invisible while every translated macro shipped an empty mask, and became the one imported macro whose cursor clamp engaged in every action set once the #254 funnel started stamping them.

The import sink (`AddWorkshopProfile` in `MainWindow.xaml.cs`) mirrors the `.pfprofile` import path: dedup the display name, append to `Profiles`, build the list card, `MarkDirty()`, and optionally `LoadProfile` for Save and Apply.

### WorkshopTuningApplier

The `Workshop*` stamps were a second, invisible settings system: the runtime read the stick deadzone shape stamp unconditionally on an authoritative slot, so the user's own Dead Zone Shape control was overridden and editing it did nothing, with nothing on screen to say why.

`ApplyToAssignedDevice(slotIndex, ps, deviceGuid)` folds the stamps into the device's own `PadSetting` at assignment and clears them. It runs from the one assignment entry point, `DeviceService.AssignDeviceToSlot`, which the Devices page's **Used By** chips (`SetDeviceSlotAssignment`) and a drop reach. It is idempotent and cheap, so calling it too often is free and calling it too seldom is a silent regression. Each value applies only where the user has not already chosen something, and clears unconditionally: a stamp that has been offered once has done its job, and leaving it would let it re-apply after the user deliberately changed the value back.

What folds:

- Stick deadzone shape onto `LeftThumbDeadZoneShape` / `RightThumbDeadZoneShape`.
- Gyro engage onto `GyroAimEngageButton` with an empty `GyroAimEngageDeviceGuid` (the import's descriptor is device-free by construction) and `GyroAimEngageMode` of `Toggle`, `ReleaseToEngage`, or `Hold`.
- Gyro space onto `GyroSpace`, over the default "Local" only (`FoldImportStamps`).
- Per-source response shaping (`FoldSourceShaping`): a `ShapingCard` resolved from the row's TARGET (`LeftThumbAxisX` and its siblings) exposes that axis's `PadSetting` curve, range, anti-deadzone, deadzone, and shape fields. `ParamCurveExponent`, `ParamAntiDeadzone`, and `ParamRangeOuter` fold onto them and clear off the source. A range goes to both halves of its axis. A half the user gave a range of its own keeps it. `ParamStickDeadZoneShape` takes the `FoldStickGeometry` branch instead of the plain range fold.
- Touchpad acceleration (`FoldTouchpadAcceleration`): a source's `ParamAccel` onto that pad's `TouchpadSettings` entry `MouseAcceleration`, with `AccelerationSchema` 1, the scale of 7.0.0. Keyed off the source descriptor, not the row target, because the target of a touchpad mouse row is Mouse X or Mouse Y and names no pad.
- Gyro acceleration (`FoldGyroAcceleration`): `ParamAccel` on a `Gyro ` source onto the `GyroAcceleration` card, written in the card's own `F2` invariant format.

`ApplyToAssignedDevice` also folds the stamps the reWASD, DS4Windows and DSX importers set (response curves, rumble percent, idle disconnect, gyro dead zone and touchpad glide). `ApplyDeviceStamps`, which `DeviceService.FoldDeviceStamps` calls after it, spends the device stamps (battery colors, player LED mode and brightness, mic LED mode, headset volume) where each card still holds its default. `TargetsKeepingTheirRows` leaves a stick or trigger card alone when its rows, across layers, carry different shaping stamps, so each layer plays its own curve. Those are covered in [Profile Import](../guides/profile-import.md).

- The three gyro stamps (`FoldGyroStamps`, gated by `HasGyroStamps`): `WorkshopGyroActivation`, or with none the ratchet written as `Base=Release,Any,` plus `WorkshopGyroRatchetDescriptors`, onto `PadSetting.GyroActivation`, which the device's Gyro card shows as its **Layer**, **Gyro On**, **Gyro On Buttons** and **Needs** rows, only where the card holds none. `WorkshopGyroRecenterOnEngage` sets `GyroRecenterOnEngage` (**Re-Center When Gyro Turns On**). `ClearGyroStamps` clears all three once folded. `FoldCarriedGyroStamps` does the same at settings load for a file saved before the engine stopped reading the stamps, onto the devices already assigned there, copying a `PadSetting` that another slot's entry shares before it writes. `InputManager` reads only `PadSetting.GyroActivation` and `GyroRecenterOnEngage` now (`RefreshGyroEngageCfg`, `GyroActivationOn`).

Every value the import sets on a source has a control on that source's line in the mapping table: **Only While** and **And While** (the gates), **Curve**, **Outer Range**, **Anti-Deadzone**, **Deadzone Shape** and **Inner Deadzone** (`MappingSourceItem.Shaping.cs`, `MappingItem.Shaping.cs`), each with its reset. A flick source's values ride the Flick Stick card, its rotation offset (`ParamFlickRotationOffsetDeg`) included as **Rotation Offset**. While the card has never been stored for a device (`FlickStickDots` absent) it seeds from the source, and a save with an unseeded card keeps the source's own values (`CaptureFlickParams` and `RestoreFlickParams` in `SettingsService`), so a flick import saved before its device was assigned keeps them.

---

## Engine substrate (shipped with the import, usable everywhere)

### The abstract Gamepad descriptor family

`SourceCoercion.GamepadAliasTable` defines exactly 25 members. A descriptor is the literal string `"Gamepad " + member`. Evaluation folds it to the canonical per-device form via `CanonicalDescriptor`, so persisted and displayed descriptors keep the portable name while reads ride the proven `Button`/`Axis`/`POV` path. SDL's gamepad normalization is what makes the canonical indices stable across recognized pads.

| Descriptor | Canonical | Descriptor | Canonical |
|---|---|---|---|
| `Gamepad ButtonA` | `Button 0` | `Gamepad DPadUp` | `POV 0 Up` |
| `Gamepad ButtonB` | `Button 1` | `Gamepad DPadDown` | `POV 0 Down` |
| `Gamepad ButtonX` | `Button 2` | `Gamepad DPadLeft` | `POV 0 Left` |
| `Gamepad ButtonY` | `Button 3` | `Gamepad DPadRight` | `POV 0 Right` |
| `Gamepad LeftShoulder` | `Button 4` | `Gamepad LeftStickX` | `Axis 0` |
| `Gamepad RightShoulder` | `Button 5` | `Gamepad LeftStickY` | `Axis 1` |
| `Gamepad ButtonBack` | `Button 6` | `Gamepad LeftTrigger` | `Axis 2` |
| `Gamepad ButtonStart` | `Button 7` | `Gamepad RightStickX` | `Axis 3` |
| `Gamepad LeftStick` | `Button 8` | `Gamepad RightStickY` | `Axis 4` |
| `Gamepad RightStick` | `Button 9` | `Gamepad RightTrigger` | `Axis 5` |
| `Gamepad ButtonGuide` | `Button 10` | `Gamepad Paddle1` | `Button 12` |
| `Gamepad Paddle2` | `Button 13` | `Gamepad Paddle3` | `Button 14` |
| `Gamepad Paddle4` | `Button 15` | | |

Paddles follow SDL's physical naming (Paddle1 = right paddle 1, Paddle2 = left paddle 1, Paddle3 = right paddle 2, Paddle4 = left paddle 2). Gyro and touchpad members deliberately stay on the existing `Gyro ...` / `Touchpad ...` descriptors, which already resolve per device. The family does not rename them. The picker offers the family only in the leading **(Any Device)** group (empty guid) on every slot, rendered through `Mapping_Gamepad_Format` ("Gamepad {0}") with the shared `DevObj_*` member labels. A concrete device's group lists the same reads under the device's own names, so `MappingDisplayResolver.BuildInputChoices` emits no member of the family. A source stored with a concrete guid and a family descriptor, an older pick under a controller, selects that device's own entry for the same read. The single-input pickers and the shift-activator dialog find it through `MappingDisplayResolver.FindChoiceOnDevice`, and the mapping rows through `MappingDisplayResolver.PinnedAliasCanonical`, the rule `FindChoiceOnDevice` wraps. The match never leaves the stored device, so a picker that writes the entry back keeps an equivalent binding.

**Empty-DeviceGuid contract.** `MappingSource.DeviceGuid` defaults to `""`, documented as "first available device on the VC," resolved per frame in Step 3. The Workshop translator emits every source with an empty guid. Two seams enforce the contract off the happy path:

- The multi-source contribution builders in `PadForge.App/Common/Input/InputManager.Step3.MappingSetEval.cs` (`BuildCustomContribsForBipolarAxis` / `Trigger` / `Button`) resolve an empty guid across every device on the slot (`GetSlotDeviceStates`, per-device read, max-abs across devices) instead of reading only the device being evaluated or a null lookup that contributed 0. `EvaluateStickTrim` resolves an empty guid across the slot the same way: gates take the strongest pull, and the trim source the largest deflection.
- The gesture-provider invocations in `SourceCoercion` (`ReadAsBool` / `ReadAsBipolar` / `ReadAsUnipolar`) pass the caller-resolved guid, because the gesture providers key on a concrete `(slot, device, pad)` triple and a bare empty guid always missed.

### Generic per-source Sensitivity

`MappingSource.Sensitivity` is an `[XmlAttribute]` defaulting to 1.0 (a legacy 0 reads as 1.0 through `PerSourceSensitivity`). `IsGenericSensitivityDescriptor` gates it to sources whose canonical descriptor starts with `Axis` or `Slider`, plus the touchpad finger-position axes that `IsTouchpadFingerAxisDescriptor` matches. That covers the Gamepad stick and trigger aliases and excludes the gyro / mouse-position / IR families, which carry their own multipliers inside their own readers (no double scaling, one slider per source).

Three generic-read application sites in `SourceCoercion`, all clamped after scaling:

1. `ReadAsBipolar`: axis value × sensitivity, clamped to ±1.
2. `ReadAsUnipolar`: trigger value × sensitivity, clamped to 0..1.
3. `ReadAsBool` (the axis-to-button threshold read): the raw value scales before the threshold comparison. Half-axis scales deviation from center, full-axis and slider scale magnitude from zero, and sensitivity 1.0 leaves every comparison bit-identical. Without this site the slider had no effect on axis-to-button rows.

The family readers that own their own scaling call `PerSourceSensitivity` themselves: the three touchpad axis reads (`TryReadTouchpadAxis`, `TryReadTouchpadAxisAbsolute`, `TryReadTouchpadAxisRaw`), the touchpad mouse-counts read `ReadTouchpadMouseCounts`, `ReadGyroLean`, and `ReadShakeEnvelope`.

The field clamps 0.001–5.0 in `MappingItem` (the floor is the import's: a rotated stick's row carries the rotation's sine or cosine). The grid no longer shows a generic slider for plain analog sources (2026-07-27): the field is surfaced only on Gyro Lean rows (label `Mapping_GyroSensitivity`). The pointer-stick speed on a keyboard-and-mouse slot's Sticks tab (label `Macro_Sensitivity`) is a separate stick-level field, `StickConfigItem.Sensitivity`. `Mapping_Sensitivity` remains in the resx unused.

### Touchpad finger pressure

The `Touchpad {p} Finger {f} Pressure` descriptor existed in the engine. Phase A put it in the picker (`Mapping_TouchpadFingerPressure_Format`, one entry per pad × finger, gated on `HasTouchpad || IsTouchpad` and withheld for PTP system touchpads, whose reader synthesizes pressure as a 0/1 contact flag, finger counts from the live SDL snapshot or the persisted capability). It reads `FingerPressure[f]` as a unipolar 0..1 level and bypasses the touchpad delta path. Values arrive from SDL's per-finger pressure on gamepad touchpads (pads without a force sensor report full on contact). The PTP reader and the touchpad overlay report binary 0/1 while a finger is down. The Workshop translator never emits this descriptor (its trackpad `soft_press` rides the click and touch descriptors, reporting Clean since v17). It exists for hand-built mappings.

### The macro-action family

Appended to `MacroActionType` (the enum is append-only because the clipboard serializes ints) in waves v1 through v3: `MoveMouseToScreenPosition = 33`, `RepeatKeyWhileHeld = 34`, `RepeatVcButtonWhileHeld = 35`, `ToggleVcButton = 36`, `ToggleKey = 37`, `GyroRecenter = 38`. Later waves appended `AxisHold = 39` and `MouseWheelTap = 40` (v15), `MouseNudge = 41` and `CycleTapList = 42` (v16), and `ToggleMouseButton = 43`, `ToggleVcAxis = 44`, `RepeatVcAxisWhileHeld = 45`, `ToggleWheel = 46` (v18).

- `MoveMouseToScreenPosition`: `MouseX` / `MouseY` (primary-monitor pixels, clamped to the screen), executed as one `CursorControlService.MoveCursorTo` warp. Editor: two numeric fields plus **Pick on Screen** (3-second countdown, then captures the live cursor).
- `RepeatKeyWhileHeld`: the shared key picker plus `IntervalMs` (clamped 10–1000, default 100). A continuous action: while the trigger holds, it sends a full key-down/key-up pulse per parsed key each time the interval elapses, first pulse immediately.
- `RepeatVcButtonWhileHeld` (v3): the virtual-controller twin, pulsing an Xbox button on the interval (Steam's xinput `hold_repeats` turbo).
- `ToggleVcButton` / `ToggleKey` (v3): press-to-latch, press-again-to-release, for Steam's activator `toggle` setting.
- `GyroRecenter` (v3): Steam's `camera_reset`, approximated as a gyro recenter.

The translator also reuses existing actions: `LightbarColor` / `LightbarColorClear` / `GuideLedBrightness` for `set_led` (v2, with HSV saturation and brightness folded by the materializer) and `MouseLimitRegion` for stick- and trigger-hosted mouse regions (v3). The translator's neutral shape is `TranslatedMacroAction`, a 26-member 0-based enum in `TranslatedProfile.cs` (`MoveMouseToScreenPosition = 0` through `RepeatWheelWhileHeld = 25`) that the materializer lowers onto `MacroActionType`. Not every member has its own `MacroActionType`: `RepeatWheelWhileHeld` lowers onto `MouseWheelTap` with `MacroRepeatMode.UntilRelease`.

All dispatch in the gamepad-state and Extended raw-state switches of `InputManager.Step4b.EvaluateMacros.cs`, carry the DTO triple in `SettingsService`, and follow the `Is*Type` editor-visibility pattern in `MacroItem.cs`.

---

## Tests

`PadForge.SteamWorkshop.Tests` covers the parser (syntax, caps, VBKV), the clients (gate throws, artwork stale-serve), the cache (TTL, budgets, atomicity), the local store (library parsing, both file shapes), and the translator through `TranslationEdgeTests`, the v2-v7 per-wave suites (`WaveOneATranslationTests` through `WaveFourCTranslationTests`), the v8-v26 topic suites (`GroupAxisInversionTests`, `CurveChannelTranslationTests`, `DeadZoneGeometryTranslationTests`, `GapClosureTranslationTests`, `StickDirectionTranslationTests`, `StickSwipeScrollTests`, `AuditTwoTranslationTests`, `SentinelPresetCycleTests`, `MenuCellLabelTests`, `MenuNameDisambiguationTests`, `RatchetDelayHapticTranslationTests`, `ReleaseActivatorWheelTests`, `VocabularyCensusTests`, `MassSweepTopFourTests`, `MassSweepRoundTwoTests`, `MassSweepRoundThreeTests`, `TranslatorAuditFixTests`, `MacroTriggerReachabilityTests`, `WorkshopSourceDeviceGuidTests`), `FallbackNameTests` (the stored names through `NameFormat`, English without it, set titles in the preferred languages), the reason-key lockdowns (`ReportReasonLockdownTests`, `ApprovedReasonLockdown`, `UserFacingVocabularyTests`), and 30 golden fixtures (`Golden/{fileId}.golden.txt`, re-blessed via `PADFORGE_BLESS_GOLDEN=1` so translator changes surface as reviewable diffs). `PadForge.Tests/WorkshopProvenanceTests.cs` pins the provenance XML round-trip, the materializer stamp, and compaction preservation.

---

## Related pages

- [Steam Workshop Config Import](../guides/steam-workshop-import.md): the user guide for this feature.
- [Button and Axis Mappings](../features/mappings.md): the Gamepad sources and the Sensitivity slider as the user sees them.
- [Shift Layers](../guides/shift-layers.md): the activator modes the translator emits.
- [Menus](../guides/menus.md): what a translated `MenuDefinitionEntry` looks like in the UI.
- [Macros](../guides/macros.md): the translated actions in the editor.
- [Settings and Serialization](settings-and-serialization.md): `ProfileData`, the settings file, and where provenance persists.
- [Services Layer](services-layer.md): `InputService` profile loading the import path reuses.
- [Engine Library](engine-library.md): `MappingSource`, `MappingSet`, and the coercion layer.

---

*Last updated for PadForge 7.1.0.*
