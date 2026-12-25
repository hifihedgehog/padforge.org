# Technical Reference

*What the Pi does between power and a button press on your computer, down to the wire. Nothing here is required for using it.*

<div class="pf-index" markdown>

## Architecture

- **[Architecture Overview](architecture-overview.md)**
  Which programs run on the Pi, and the way of a button press and of a rumble.
- **[The Windows Layer](windows-layer.md)**
  How PadForge’s source, written for Windows, compiles and runs on the Pi.
- **[Settings and Files](settings-and-files.md)**
  What PadForge keeps on the card, and where.
- **[Logs and Diagnostics](logs-and-diagnostics.md)**
  Where the Pi writes its log, and what a problem recording holds.
- **[Build and Publish](build-and-publish.md)**
  From an empty folder to a release, and how a newer PadForge comes in.

</div>

<div class="pf-index" markdown>

## Input and controllers

- **[Input Path](input-path.md)**
  From a device at the Pi to values in PadForge’s loop.
- **[Device Readers](device-readers.md)**
  The devices PadForge reads by itself, and how.
- **[Bluetooth Internals](bluetooth-internals.md)**
  Pairing, coming back, and what each family of controllers needs.
- **[Virtual Controllers Internals](virtual-controllers-internals.md)**
  How a virtual controller becomes a USB device and its reports.
- **[USB Bridge Internals](usb-bridge-internals.md)**
  The kernel module, the bridge, and several controllers on one cable.
- **[Outputs to Devices](device-outputs-internals.md)**
  The way of rumble, trigger effects, lights and wheel forces to a device.

</div>

<div class="pf-index" markdown>

## The page and the display

- **[Page Server Internals](page-server-internals.md)**
  The listener, what each path answers, signing in, and the socket with PadForge’s state.
- **[The Page’s Code](page-internals.md)**
  The scripts that build PadForge’s window in a browser.
- **[Display Internals](display-internals.md)**
  Taking a display, picking a mode, and drawing over a PC’s picture.

</div>

<div class="pf-index" markdown>

## Picture and sound

- **[Remote Play Receiver](remote-play-receiver.md)**
  How the Pi asks a PC for its screen, shows it, and sends input back.
- **[Video Decoder Internals](video-decoder-internals.md)**
  The decoders of the boards, and the way of a picture to the display.
- **[Sound Internals](sound-internals.md)**
  The way of sound through the Pi, to a controller and to a display.

</div>

<div class="pf-index" markdown>

## Network and services

- **[Network Services Internals](network-services-internals.md)**
  What the Pi sends and answers on your network.
- **[Setup Network Internals](setup-network-internals.md)**
  The Wi-Fi network the Pi opens when it has none, and how it joins yours.
- **[Services and Rights](services-and-rights.md)**
  The services on the card, and what each of them may do.

</div>

<div class="pf-index" markdown>

## Card, installer and updates

- **[Card Image Internals](card-image-internals.md)**
  How the image is built, its two partitions, and a start from power to the page.
- **[Installer Internals](installer-internals.md)**
  What the installer changes on a Raspberry Pi OS of your own.
- **[Updates and Recovery Internals](updates-internals.md)**
  Finding a newer build, proving the download, and an update that ends in the middle.

</div>

<div class="pf-index" markdown>

## The same code as on Windows

- **[Input Pipeline](https://padforge.org/docs/reference/input-pipeline/)**
  The six steps of a pass, from the state of a device to a virtual controller.
- **[Engine Library](https://padforge.org/docs/reference/engine-library/)**
  PadForge.Engine, which the Pi compiles as a library too.
- **[Settings and Serialization](https://padforge.org/docs/reference/settings-and-serialization/)**
  PadForge.xml, which the Pi keeps on its card: what is in it, and how it is read and written.
- **[Profile Import Internals](https://padforge.org/docs/reference/profile-import-internals/)**
  The reWASD, DS4Windows and DSX readers, and where each setting lands.
- **[Steam Workshop Import Internals](https://padforge.org/docs/reference/steam-workshop-import-internals/)**
  The Steam clients, the VDF parser and the translator.
- **[Remote Link Internals](https://padforge.org/docs/reference/remote-link-internals/)**
  Discovery, pairing and the sealed transport between two PadForges.
- **[DSU Protocol](https://padforge.org/docs/reference/dsu-protocol/)**
  What the motion server sends, packet by packet.
- **[Twitch Chat Internals](https://padforge.org/docs/reference/twitch-chat-internals/)**
  The chat connection, the command parser, and turns between viewers.
- **[Game Telemetry Internals](https://padforge.org/docs/reference/game-telemetry-internals/)**
  The decoders of the games’ packets, and the way to the trigger effects.
- **[Wheel Centering Internals](https://padforge.org/docs/reference/wheel-centering-internals/)**
  The model of the car, and the force each wheel family takes.
- **[Peripheral Outputs Internals](https://padforge.org/docs/reference/peripheral-outputs-internals/)**
  Links, claims, and the backends for mice, keyboards and light strips.
- **[Keyboard Screens Internals](https://padforge.org/docs/reference/keyboard-screens-internals/)**
  Finding each screen, the drawing engines, and the keys beside it.
- **[Analog Keyboards Internals](https://padforge.org/docs/reference/analog-keyboards-internals/)**
  Every supported family’s protocol.
- **[Bliss-Box Internals](https://padforge.org/docs/reference/bliss-box-internals/)**
  Every report of the adapters, and the Controller Pak.
- **[Flydigi Apex Internals](https://padforge.org/docs/reference/flydigi-apex-internals/)**
  Three protocol dialects, the lighting models, and two ways to the screen.
- **[Novint Falcon Internals](https://padforge.org/docs/reference/novint-falcon-internals/)**
  A haptic thread for each Falcon, and the forces it plays.

</div>

Mappings, macros, profiles and most of what PadForge does with a controller are
the same code as on Windows. The articles under the last heading are in the
[Technical Reference of PadForge for Windows](https://padforge.org/docs/reference/)
and describe that code. [The Windows Layer](windows-layer.md) says what stands in
for Windows on the Pi, and which files go in.

---

*Last updated for PadForge Embedded 7.0.0.*
