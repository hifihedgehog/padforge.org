# Pair over Bluetooth

*Which buttons put your controller in pairing mode, what the page shows while it pairs, and how the controller comes back the next time.*

![The window Pair a Bluetooth Controller. Controller Family reads Bluetooth Controller, a DualSense is picked under Found Controllers, and the Pair button is lit](../images/bluetooth-pair-window.webp)

You pair a controller on the Pi's page, in the browser of a phone, a tablet or a computer. A display at the Pi cannot do it.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-embedded-bluetooth-controller-poster.jpg"
       aria-label="Video: a controller over Bluetooth, with PadForge Embedded 7.0.0">
<source src="/assets/video/padforge-tutorial-embedded-bluetooth-controller.mp4" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-embedded-bluetooth-controller.vtt" default>
</video>
<figcaption>Pair a Controller on the Devices page, a DualSense found and paired, Used By, and how to remove a paired controller, shown in PadForge Embedded 7.0.0 in 51 seconds. Filmed from the program's own page. The controller and its radio are simulated. The narration is a generated voice, with English captions. <a href="/assets/video/padforge-tutorial-embedded-bluetooth-controller-transcript.txt">Read the transcript</a>.</figcaption>
</figure>

---

## Pair a controller

1. Open **Devices** on the page and press **Pair a Controller**.
2. Pull the controller's cable if it has one.
3. Put the controller in pairing mode. [The next section](#what-to-press) has the buttons for each kind.
4. Wait until its name shows under **Found Controllers**. Pick it and press **Pair**.
5. The window says **It will show up in your device list.** once the controller is paired and connected. Pair the next one, or press **Done**.
6. Give the controller something to do. In the list on **Devices**, press **Use It** at its row and pick the kind of controller your computer should get. To put it on a virtual controller you already have, pick its row and press that controller under **Used By**.

The Pi searches as long as the window is open. The list also names phones, speakers and other things around you that have Bluetooth. Controllers, keyboards and mice stand above them.

A controller that gives no sign for 35 seconds is given up on, and the window tells you to put it in pairing mode again.

---

## What to press

Most controllers leave pairing mode by themselves after a short while. If yours is not in the list, start again with the buttons.

### Xbox

Turn the controller on with the Xbox button. Then hold the small Pair button on its top edge for three seconds, until the Xbox button flashes fast. It shows up as Xbox Wireless Controller.

The first Xbox One controllers have no Bluetooth. You know them by the glossy strip around the Xbox button, which is a separate part from the front. An Xbox 360 controller has none either. Use a cable for these. A wireless Xbox 360 controller only charges on its cable, so it needs [Microsoft's receiver](../devices/supported.md#xbox).

### DualSense and DualShock 4

If the controller is on, hold the PS button until its lights go out. Then hold these two buttons until the light bar flashes:

- DualSense and DualSense Edge: Create and PS
- DualShock 4: Share and PS

It shows up as DualSense Wireless Controller or as Wireless Controller.

### Switch Pro Controller and Joy-Con

Hold the small SYNC button until the lights run back and forth. On the Pro Controller it is on the top edge beside the USB-C port. On a Joy-Con it is on the rail, between SL and SR.

The names are Pro Controller, Joy-Con (L) and Joy-Con (R). Pair the two Joy-Con one after the other. Once both are connected, they are one controller in the list.

### Switch 2 Pro Controller and Joy-Con 2

You do not need the pairing window. Hold SYNC, in the same place as on the older ones, and the controller connects to the Pi. The GameCube controller for the Switch 2 does the same. Then assign it as in step 6. [More on these controllers](#controllers-that-connect-without-pairing) is below.

Each half of a pair of Joy-Con 2 has its own row on **Devices**. When both are assigned to one virtual controller, both sticks move its left stick until you map them by hand. [One slot for every Joy-Con grip](../devices/wii-controllers.md#one-slot-for-every-joy-con-grip) has the steps.

### Steam Controller

- The model of 2015: turn it on with Y and the Steam button held together. It needs the Bluetooth firmware, which Steam installs on it.
- The model of 2026: turn it on with B, the right bumper and the Steam button held together.

Either one can also use its wireless adapter. Plug the adapter into one of the Pi's USB-A ports, and there is nothing to pair in this window.

### Wii

A Wii Remote pairs in its own way. Read [what has been tried](#what-has-been-tried) before you count on it.

1. Set **Controller Family** to **Nintendo Wii**. The title changes to **Pair a Wii Remote**.
2. Press **Pair**.
3. Open the remote's battery cover and press the red SYNC button.
4. Keep the remote near the Pi while its lights blink.

The Pi looks until it has found a remote or you press **Cancel**. Several remotes that blink at the same time are paired together. Once a remote is paired, **Cancel** reads **Done**.

Holding 1 and 2 on the remote does not pair it with the Pi. A Mayflash DolphinBar in a USB-A port does the Bluetooth part itself, so its remotes need no pairing here.

### DualShock 3, Move and Navigation

None of the three can connect to the Pi over Bluetooth yet. The Pi's Linux does not let them in. The window says so when you pick **Sony DualShock 3** or **PlayStation Move / Navigation** under **Controller Family**, and **Pair** stays dimmed. Nothing is written into the controller, so it goes on working with your console or your PC.

A [DualShock 3](../devices/dualshock-3.md) and a [Navigation controller](../devices/ps-move.md) work on their USB cable. The Pi does not read a Move at all.

### Other controllers, keyboards and mice

The controller's manual names the buttons. On many it is one small button that you hold for about three seconds. An 8BitDo controller often has more than one mode, and its manual says which button starts each.

A Stadia Controller has Bluetooth only if it got Google's update for it. Hold the Stadia button and Y for two seconds, until the light pulses orange.

Bluetooth keyboards and mice pair in the same window. For a keyboard, the page usually shows a code that you type on it.

---

## When the page asks something

Some devices want a code or a yes. The question comes up over whatever part of the page you have open, with the device's name in it.

| The page shows | What to do |
|---|---|
| **Check that the device shows the same code.** and six digits | Compare the two. Press **Pair** if they are the same. |
| **Its manual gives the PIN. Many use 0000.** | Type the PIN, up to 16 characters, and press **Pair**. |
| **Type the code** and the device's name | Type the six digits that the device shows, and press **Pair**. |
| **Type it on the device, then press Enter there.** | Type the digits on the keyboard you are pairing. |
| A question whether the device may pair or **connect to this device?** | Press **Allow** if it is yours. |

A question goes away after a minute without an answer, and the pairing fails. **Reject** is picked when it opens, so Enter says no. In a question with a field, Enter sends what you typed.

---

## The next time

The Pi keeps a pairing on its card, also through a restart, and lets a paired controller in without asking. Turn the controller on as you always do: the PS button, the Xbox button, any button on a Switch controller. The assignment stays as well.

Many controllers remember one partner. Pair one with your console or your phone, and it no longer calls the Pi. The Pi still has it under **Paired Controllers**, and a controller in that list does not show under **Found Controllers**. Press **Remove** at its name first, and then pair it again.

A Switch 2 Pro Controller or a Joy-Con 2 keeps its pairing with its console. The Pi does not store itself on it, so hold SYNC each time you want to play on the Pi.

A pairing is stored on the card of this Pi. A newly written card has none.

---

## Controllers that connect without pairing

The Pi listens for a few kinds of controller all the time and connects to them without asking:

- Switch 2 Pro Controller, Joy-Con 2 and the GameCube controller for the Switch 2
- Poké Ball Plus
- Zwift Play and Zwift Click
- Myo armband
- the iOS guitar of Guitar Hero Live
- Samsung's Gear VR controller and the Oculus Go controller

It takes every one of these that is on and near, your neighbor's too. So such a controller does nothing until you assign it on **Devices**. Until then no virtual controller reads it, it does not move the pages on a display, and no linked PC gets it. You assign it once. The Pi knows it again the next time.

Google's Daydream controller belongs to this group, but it has to be paired first. Pair it with the family **Bluetooth Controller**. Do the same with a Gear VR or Oculus Go controller that does not appear by itself.

---

## Remove a pairing

1. Open **Devices** and press **Pair a Controller**.
2. Find the controller under **Paired Controllers**. **Connected** stands beside those that are on.
3. Press **Remove**. The page does not ask again, and a controller that is on is disconnected.

![The same window with the list Paired Controllers. A DualSense is marked Connected, an Xbox controller is not, and each has a Remove button](../images/bluetooth-paired-list.webp)

This ends the pairing and leaves the controller's settings alone. They belong to its row on **Devices**, which goes into the fold **Not Connected**. Remove the row there if you want the settings gone too. The other way around, removing the row does not end the pairing.

---

## When it does not work

| What you see | What to do |
|---|---|
| The controller is not in the list | Start its pairing mode again, and hold it closer. Look for it under **Paired Controllers** and remove it there if it is in that list. Turn off a console or PC it was paired with, which it may be calling. |
| **Put it in pairing mode again and press Pair.** | The controller did not answer or refused. Do what the line says. |
| **Turn it off and on again to connect it.** | The pairing is done and the connection failed. Turn the controller off and on. |
| **No Bluetooth radio found. Connect a Bluetooth adapter and try again.** | The Pi's Bluetooth does not answer. Restart the Pi. |
| It is connected and does nothing on your computer | It is not assigned. Press **Use It** at its row on **Devices**. |

More is in [Troubleshooting](../troubleshooting.md).

---

## What has been tried

A real DualSense has been paired from this window with a real Pi, and it drove a virtual controller. Xbox, Steam and Switch controllers and those that connect without pairing were tried with stand-ins, programs that send what the real controller is documented to send. A stand-in for a Wii Remote paired, and its connection fell silent within five seconds, so no Wii controller has worked over Bluetooth yet.

---

## Related pages

- [Devices](../features/devices.md): the list, assigning a controller, idle disconnect.
- [Your First Controller](../start/first-controller.md): from a controller at the Pi to a game.
- [Supported Devices](../devices/supported.md): what each controller can do.
- [Wii Controllers](../devices/wii-controllers.md): extensions, the pointer and the DolphinBar.
- [DualShock 3](../devices/dualshock-3.md): the controller on its cable.

---

*Last updated for PadForge Embedded 7.0.0.*
