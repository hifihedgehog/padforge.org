# Start here

*Four steps stand between a bare Raspberry Pi and playing with a remapped controller. You need to know nothing about Linux.*

<div class="pf-cards pf-cards--large pf-cards--steps" markdown>

1.  <img src="/assets/embedded/step-1.jpg" alt="">

    **[Set up the Pi](installation.md)**

    Write one microSD card, put it in the Pi, and run one USB cable to your computer.

2.  <span class="pf-phone pf-phone--plain pf-phone--upright"><img src="../images/first-start-networks.webp" crop="0 0 100" ratio="10 10.5" draw="600" alt=""></span>

    **[Put the Pi on your Wi-Fi](first-start.md)**

    Your phone joins the Pi’s own network for a moment, and you pick yours there. Then PadForge’s page opens in a browser.

3.  <img src="/assets/embedded/step-3.jpg" alt="">

    **[Plug in your first controller](first-controller.md)**

    Pick what your computer should see on the page, and it has a new controller. Start a game.

4.  ![](../images/the-page-controller.webp){ crop="55 43 42.5" draw="1000" }

    **[Remap a button](five-minute-remap.md)**

    Swap A and B. The same moves cover any rebind you will ever make.

</div>

## What you need

- a [Raspberry Pi 4 Model B, 400, 5, 500 or 500+](../devices/raspberry-pi.md)
- a microSD card of 16 GB or more, and a computer that can write it
- a USB cable that carries data, from the Pi’s USB-C port to a USB-C port of your computer
- a phone or another device with Wi-Fi
- a controller

PadForge Embedded is made for computers. No game console has been tried, and the
Xbox consoles and the PlayStation 4 and 5 check for a licensed controller, which
PadForge Embedded does not answer.

## How it fits together

Your controllers connect to the Pi, by cable or
[over Bluetooth](../guides/bluetooth.md). One USB cable goes from the Pi to your
computer. It carries the controller that you pick on PadForge’s page, and it
powers the Pi.

## What PadForge Embedded does

- The computer finds a USB controller and loads the driver it already has. You put
  no program on it.
- It sees the controller you pick: an Xbox, PlayStation or Nintendo controller, a
  joystick or wheel with the axes you give it, a keyboard and mouse, or a MIDI
  device. [Several of them share the cable](../guides/several-controllers.md).
- Any input drives any output. Map a stick to the mouse, a touchpad to a D-pad,
  gyro to aim, a MIDI key to a button. [Macros](../guides/macros.md) type, click
  and play sounds, and [shift layers](../guides/shift-layers.md) give each button
  a second job.
- Rumble, [force feedback](../features/force-feedback.md) for wheels,
  [trigger effects](../features/adaptive-triggers.md),
  [lights](../features/lighting.md) and [sound](../features/controller-audio.md)
  come back from the game to the controller in your hands.
- With a display at the Pi, [Remote Play](../features/remote-play.md) shows the
  screen of a PC that runs PadForge 7, and the controllers on the Pi play it.
  [A browser](../guides/play-in-a-browser.md) can show it as well.
- Over that picture stand [overlays](../features/overlays.md) for menus and
  layers, a [crosshair](../features/crosshair.md), a
  [magnifier](../features/magnifier.md) and a
  [Touch Controller](../features/touch-controller.md) for a touch screen.
- Read a [Steam config](../guides/steam-workshop-import.md) or a
  [reWASD, DS4Windows or DSX file](../guides/profile-import.md), start from one of
  thirteen [starter profiles](../guides/starter-profiles.md), or
  [bring your profiles](../guides/from-windows.md) from PadForge on a PC.
- You set all of this up in a browser, on a phone or a computer.
  [The page](../features/the-page.md) opens with an access code and speaks
  PadForge’s 112 languages.

PadForge Embedded has run on a Raspberry Pi 400, and
[Raspberry Pi Boards](../devices/raspberry-pi.md) says what is known about the
others. It is free, and its source is available under CC BY-NC-SA 4.0. The code
and the releases are at
[github.com/hifihedgehog/PadForge-Embedded](https://github.com/hifihedgehog/PadForge-Embedded).

---

*Last updated for PadForge Embedded 7.0.0.*
