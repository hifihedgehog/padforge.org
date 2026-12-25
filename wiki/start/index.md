# Start here

*Three steps stand between a fresh Windows install and playing with a remapped controller, and none of them need prior knowledge.*

<div class="pf-cards pf-cards--large pf-cards--steps" markdown>

1.  ![](../images/dashboard.png){ crop="17 13 46" draw="1000" }

    **[Install PadForge](installation.md)**

    One file. The optional drivers come later, and only if you need them.

2.  ![](../images/home-first-run.png){ crop="35 17 45" draw="1000" }

    **[Set up your first controller](first-controller.md)**

    Plug in a device, make a virtual controller for it, and see it in a game.

3.  ![](../images/pad-mappings.png){ crop="17 24 46" draw="1000" }

    **[Change what a button does](five-minute-remap.md)**

    Your first binding, and the ways to bind anything else.

</div>

## How it fits together

PadForge lists a device on the **Devices** page the moment Windows sees it.
Controllers, keyboards, wheels, Wii Remotes, MIDI gear, and phones over the
local network all count.

A virtual controller is what games see: Xbox, PlayStation, Nintendo, Extended,
Keyboard + Mouse, MIDI, or VR. Before any exists, Home asks **What should games
see?** and offers Xbox, PlayStation and Keyboard + Mouse, with the other four a
link away. One click makes the controller, and the controller PadForge sees
drives it. If that device is a recognized gamepad, its buttons, sticks and
triggers are mapped 1:1 and the controller is already playable.

## What PadForge does

- One controller can feed up to 16 virtual controllers: Xbox, PlayStation,
  Nintendo (Switch Pro and Switch 2 Pro), Extended (wheels, pedals, HOTAS,
  joysticks, arcade sticks and gamepads from HIDMaestro’s profiles, or a custom
  layout), keyboard and mouse, MIDI, or a SteamVR hand pair.
- Any input drives any output. A stick moves the mouse, a touchpad is a D-pad,
  gyro aims, a MIDI key presses a button, a Wii Remote steers a car. The head
  rotation of a Sony headset drives motion like any other gyro.
- [Remote Play](../features/remote-play.md) shows this PC’s screen and plays its
  sound in the browser of a phone, a tablet or another computer.
  [Play your PC on your phone](../guides/remote-play.md) has the steps.
- [Adaptive triggers](../features/adaptive-triggers.md),
  [impulse triggers](../features/impulse-triggers.md),
  [lighting](../features/lighting.md), [lights that follow the screen](../features/screen-color.md),
  controller speakers and microphones, force feedback for wheels,
  [bass shakers](../features/bass-shakers.md) and [NFC tags](../features/nfc-tags.md)
  all work with the hardware that has them.
- Over a game stand an [On-Screen Keyboard](../features/on-screen-keyboard.md) you
  steer from a controller, a [Screen Overlay](../features/screen-overlay.md), a
  [Crosshair](../features/crosshair.md), a [Magnifier](../features/magnifier.md),
  a [Touch Controller](../features/touch-controller.md) you build for a touch
  screen, and [Connection Overlays](../features/connection-overlays.md) that name
  a device as it comes and goes. With [Twitch Chat](../features/twitch-chat.md),
  viewers press a controller’s buttons.
- Launchers, [scripts](../features/scripts.md) and
  [assistants](../features/assistants.md) work PadForge at a level you set on its
  [Automation](../features/automation.md) page, [plugins](../features/plugins.md)
  add devices of their own, and [command-line switches](../reference/command-line.md)
  reach a running copy.
- An existing Steam Input, reWASD, DS4Windows or DSX config comes across. Each
  setting PadForge can carry lands on a control you can edit, and the rest is
  listed with the reason. [Steam Workshop import](../guides/steam-workshop-import.md)
  browses community layouts, and
  [Import from reWASD, DS4Windows and DSX](../guides/profile-import.md) reads a
  profile file after a preview.
- Thirteen [starter profiles](../guides/starter-profiles.md) are ready-made layouts
  for desktop use, WASD shooters, emulation, racing, space sims, and gyro aim.

PadForge is free, and its source is available under CC BY-NC-SA 4.0. The code,
the issues and the releases are at
[github.com/hifihedgehog/PadForge](https://github.com/hifihedgehog/PadForge).

---

*Last updated for PadForge 7.0.0.*
