# Technical Reference

The deep tier. These pages document how PadForge works inside: the
architecture, the polling pipeline, the drivers, and the wire protocols.
Nothing here is required reading for using the app.

## Architecture

| Page | Covers |
| --- | --- |
| [Architecture Overview](architecture-overview.md) | The seven projects of the solution and how data flows between them |
| [Input Pipeline](input-pipeline.md) | The six-step loop from raw input to virtual output, 60 to 10000 passes a second and 1000 by default |
| [Engine Library](engine-library.md) | PadForge.Engine: the UI-free core |
| [Services Layer](services-layer.md) | The App-side services |
| [ViewModels](viewmodels.md) | The WPF view-model layer |
| [XAML Views](xaml-views.md) | The view layer |
| [Themes Internals](themes-internals.md) | How a theme's four colors become the whole look, the theme file, the picture, a Steam profile's game look and the web controller's colors |
| [Settings and Serialization](settings-and-serialization.md) | PadForge.xml, round-trips, migration |
| [Build and Publish](build-and-publish.md) | Building from source |

## Integrations and drivers

| Page | Covers |
| --- | --- |
| [SDL3 Integration](sdl3-integration.md) | The input backend and the PadForge SDL3 fork |
| [HIDMaestro Deep Dive](hidmaestro-deep-dive.md) | The user-mode (UMDF2) driver behind the virtual controllers |
| [Driver Installation Internals](driver-installation-internals.md) | How install, repair, and removal work |
| [Updates Internals](updates-internals.md) | The update check, the checksum, the helper that replaces the running exe, and the cleanup |

## Protocols and subsystems

| Page | Covers |
| --- | --- |
| [DSU Motion Server](dsu-motion-server.md) | The Cemuhook motion server |
| [DSU Protocol](dsu-protocol.md) | The wire protocol itself |
| [Game Mods Internals](game-mods-internals.md) | The DSX game mod packets, the trigger encodings, which controller each mod reaches, and when its effects end |
| [Game Telemetry Internals](game-telemetry-internals.md) | The telemetry decoders, Auto-Detect, the Game Telemetry row, the wheel lights' hand-off and the Adaptive Trigger Effect action |
| [Remote Link Internals](remote-link-internals.md) | Cross-PC device sharing on the wire |
| [Remote Play Internals](remote-play-internals.md) | How the PC's picture and sound reach another device, and its touches, keys and clicks the PC: sessions, capture, encoders, pacing, WebRTC, and the window that shows another PC |
| [External Control Internals](external-control-internals.md) | The control pipe, who it admits, its command grammar, and the held-profile state |
| [Command Line](command-line.md) | Every switch, the exit codes, the `PadForge.Control` pipe's commands and a PowerShell function for it |
| [Steam Workshop Import Internals](steam-workshop-import-internals.md) | The VDF parser and config translator |
| [Profile Import Internals](profile-import-internals.md) | The reWASD, DS4Windows and DSX file parsers and how each setting maps to a PadForge one |
| [On-Screen Keyboard Internals](on-screen-keyboard-internals.md) | The keyboard overlay window, its key grid and how a controller drives it |
| [Screen Color Internals](screen-color-internals.md) | Screen capture sampling and how the colors reach the lighting devices |
| [Crosshair and Magnifier Internals](crosshair-magnifier-internals.md) | The crosshair and magnifier windows over a game, how they are drawn, and the macro actions that drive them |
| [Touch Controller Internals](touch-controller-internals.md) | How a pad is stored, placed on a screen of any shape, drawn in its touch windows, read as a device and changed in Arrange |
| [Twitch Chat Internals](twitch-chat-internals.md) | The chat connection, command parsing and how chat input becomes controller input |
| [Controller Audio Internals](controller-audio-internals.md) | Speaker and haptic audio paths |
| [Steam Controller Haptics Internals](steam-controller-haptics-internals.md) | The 2026 pad's PCM actuator stream and the tone lane it falls back to |
| [Sensa Haptics Internals](sensa-haptics-internals.md) | Controller rumble as a Razer Sensa HD effect through Interhaptics |
| [Peripheral Outputs Internals](peripheral-outputs-internals.md) | Lighting and rumble for mice, keyboards and vendor rows: links, claims, and the HID++, LED SDK, Chroma and GameSense backends |
| [Virtual VR Controllers Internals](vr-controllers-internals.md) | One slot, a SteamVR hand pair, and the haptic return path |
| [OpenXR Input Internals](openxr-input-internals.md) | Talking to the OpenXR runtime directly, the headless session, and the three interaction profiles |
| [Headset Head Tracking Internals](headset-motion-internals.md) | The descriptor probe and rotation-to-rate synthesis |
| [Head Tracking Internals](head-tracking-internals.md) | The OpenTrack datagram, the FreeTrack heap, and the scaling into six axes |
| [Wheel Force Feedback Internals](wheel-ffb-internals.md) | DirectInput FFB effects |
| [Wheel Centering Internals](wheel-centering-internals.md) | Centering a wheel from a car's steering: the vehicle model, the force each wheel family takes, and the Release Test |
| [MIDI Input Internals](midi-input-internals.md) | MIDI parsing and routing |
| [Logitech G-Keys Internals](logitech-g-keys-internals.md) | Loading the vendor library, the callback, and the 32-bit key word |
| [Analog Keyboards Internals](analog-keyboards-internals.md) | Routes, sessions and the HID channel behind analog keyboard rows, and every supported family's protocol |
| [Bliss-Box Internals](bliss-box-internals.md) | The API sidecar beside each port's SDL row, every report, the native channel and the Controller Pak |
| [Keyboard Screens Internals](keyboard-screens-internals.md) | Finding each screen, its row, the drawing engines, and the keys beside it |
| [Novint Falcon Internals](novint-falcon-internals.md) | Force Dimension's library, the haptic thread per Falcon, and the driver install |
| [Handheld PC Buttons Internals](handheld-buttons-internals.md) | The three delivery paths a hidden button can arrive on, and the learners |
| [Flydigi Apex Internals](flydigi-apex-internals.md) | The three Apex protocol dialects, the session, the lighting models and the two ways a picture reaches the screen |
| [Wii Controllers Internals](wii-controllers-internals.md) | Extensions, Motion Plus, IR camera |
| [2D Overlay System](2d-overlay-system.md) | The overlay renderer |
| [3D Model System](3d-model-system.md) | The 3D controller models |

---

*Last updated for PadForge 6.0.0.*
