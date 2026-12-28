# Technical Reference

*How PadForge works inside: the architecture, the polling loop, the drivers and the wire protocols. Nothing here is required for using the app.*

<div class="pf-index" markdown>

## Architecture

- **[Architecture Overview](architecture-overview.md)**
  The projects of the solution, the threads, and how data flows between them.
- **[Input Pipeline](input-pipeline.md)**
  The six-step loop from raw input to virtual output, 60 to 10,000 times a second.
- **[Engine Library](engine-library.md)**
  PadForge.Engine, the core that knows nothing of a window.
- **[Services Layer](services-layer.md)**
  What carries engine state to the app and back.
- **[ViewModels](viewmodels.md)**
  Every view model, what it backs and what it exposes.
- **[XAML Views](xaml-views.md)**
  The window, its pages, the dialogs and the controls.
- **[Themes Internals](themes-internals.md)**
  How the four colors of a theme become the whole look.
- **[Settings and Serialization](settings-and-serialization.md)**
  PadForge.xml: what is in it, how it is read and written, and migration.
- **[Build and Publish](build-and-publish.md)**
  From the source to the exe.

</div>

<div class="pf-index" markdown>

## Drivers and libraries

- **[SDL3 Integration](sdl3-integration.md)**
  The input backend and PadForge’s fork of SDL3.
- **[HIDMaestro Deep Dive](hidmaestro-deep-dive.md)**
  The user-mode (UMDF2) driver behind the virtual controllers.
- **[Driver Installation Internals](driver-installation-internals.md)**
  How installing, repairing and removing each driver works.
- **[Updates Internals](updates-internals.md)**
  The check, the proof of the download, and the helper that replaces the running exe.

</div>

<div class="pf-index" markdown>

## Network and control

- **[Remote Play Internals](remote-play-internals.md)**
  Sessions, capture, encoders, pacing, WebRTC, and the way back for touches and keys.
- **[Remote Link Internals](remote-link-internals.md)**
  Discovery, pairing and the sealed transport between PCs.
- **[DSU Motion Server](dsu-motion-server.md)**
  Gyro and accelerometer data for emulators over UDP.
- **[DSU Protocol](dsu-protocol.md)**
  The Cemuhook protocol itself, packet by packet.
- **[External Control Internals](external-control-internals.md)**
  The control pipe, who it admits, its commands, and the state of a held profile.
- **[Command Line](command-line.md)**
  Every switch, the exit codes, and a PowerShell function for the pipe.
- **[Twitch Chat Internals](twitch-chat-internals.md)**
  The chat connection, the command parser, and turns between viewers.

</div>

<div class="pf-index" markdown>

## Import

- **[Steam Workshop Import Internals](steam-workshop-import-internals.md)**
  The Steam clients, the VDF parser and the translator.
- **[Profile Import Internals](profile-import-internals.md)**
  The reWASD, DS4Windows and DSX readers, and where each setting lands.

</div>

<div class="pf-index" markdown>

## On the screen

- **[On-Screen Keyboard Internals](on-screen-keyboard-internals.md)**
  The overlay window, its key grid, and how a controller drives it.
- **[Crosshair and Magnifier Internals](crosshair-magnifier-internals.md)**
  The windows over a game, how they are drawn, and the macro actions for them.
- **[Touch Controller Internals](touch-controller-internals.md)**
  How a pad is stored, placed on any screen, drawn, and read as a device.
- **[2D Overlay System](2d-overlay-system.md)**
  The flat controller pictures and what lights up on them.
- **[3D Model System](3d-model-system.md)**
  The controller models, their materials and their animation.

</div>

<div class="pf-index" markdown>

## Rumble, sound and light

- **[Controller Audio Internals](controller-audio-internals.md)**
  The speaker and haptic audio paths, over USB and Bluetooth.
- **[Steam Controller Haptics Internals](steam-controller-haptics-internals.md)**
  A game’s haptics, rumble and trigger effects as one stream to the 2026 pad’s grips.
- **[Sensa Haptics Internals](sensa-haptics-internals.md)**
  Rumble as a Razer Sensa HD effect through Interhaptics.
- **[Wheel Force Feedback Internals](wheel-ffb-internals.md)**
  From a game’s DirectInput effects to a real wheel.
- **[Wheel Centering Internals](wheel-centering-internals.md)**
  The model of the car, the force each wheel family takes, and the Release Test.
- **[Peripheral Outputs Internals](peripheral-outputs-internals.md)**
  Links, claims, and the backends for mice, keyboards and vendor rows.
- **[Screen Color Internals](screen-color-internals.md)**
  Reading a display, shrinking it on the GPU, and the way to the lights.
- **[Keyboard Screens Internals](keyboard-screens-internals.md)**
  Finding each screen, the drawing engines, and the keys beside it.

</div>

<div class="pf-index" markdown>

## Devices

- **[Wii Controllers Internals](wii-controllers-internals.md)**
  Pairing, extensions, Motion Plus and the IR camera.
- **[Handheld PC Buttons Internals](handheld-buttons-internals.md)**
  The three paths a hidden button can arrive on, and the learners.
- **[MIDI Input Internals](midi-input-internals.md)**
  The shared input session, the UMP parser, and routing.
- **[Logitech G-Keys Internals](logitech-g-keys-internals.md)**
  The vendor’s library, its callback, and the 32-bit key word.
- **[Analog Keyboards Internals](analog-keyboards-internals.md)**
  Every supported family’s protocol, and the sessions behind the rows.
- **[Bliss-Box Internals](bliss-box-internals.md)**
  The API beside each port’s row, every report, and the Controller Pak.
- **[Flydigi Apex Internals](flydigi-apex-internals.md)**
  Three protocol dialects, the lighting models, and two ways to the screen.
- **[Novint Falcon Internals](novint-falcon-internals.md)**
  Force Dimension’s library, and a haptic thread for each Falcon.

</div>

<div class="pf-index" markdown>

## Games and VR

- **[Game Mods Internals](game-mods-internals.md)**
  The DSX packets, the trigger encodings, and which controller each mod reaches.
- **[Game Telemetry Internals](game-telemetry-internals.md)**
  The decoders, Auto-Detect, and the way to the trigger effects.
- **[Virtual VR Controllers Internals](vr-controllers-internals.md)**
  One slot, a SteamVR hand pair, and the way back for haptics.
- **[OpenXR Input Internals](openxr-input-internals.md)**
  Talking to the OpenXR runtime directly, without the Khronos loader.
- **[Headset Head Tracking Internals](headset-motion-internals.md)**
  The descriptor probe, and how a rotation becomes a rate.
- **[Head Tracking Internals](head-tracking-internals.md)**
  The OpenTrack datagram, the FreeTrack heap, and the scaling into six axes.

</div>

---

*Last updated for PadForge 7.1.0.*
