# Your First Controller

*Plug a controller into the Pi, click one tile on the page, and your computer has a new controller.*

You need a Pi that is running, with its USB-C port connected to your computer, and PadForge's page open in a browser. [First Start](first-start.md) gets you there. On a phone, the button at the left of the title bar opens the sidebar with **Home**, **Devices** and the rest.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-embedded-one-cable-to-the-pc-poster.jpg"
       aria-label="Video: one cable to your PC, with PadForge Embedded 7.0.0">
<source src="/assets/video/padforge-tutorial-embedded-one-cable-to-the-pc.mp4" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-embedded-one-cable-to-the-pc.vtt" default>
</video>
<figcaption>A controller plugged into the Pi, the question What should games see?, a click on Xbox, the picture that follows the controller, and the card on Home, shown in PadForge Embedded 7.0.0 in 1 minute 2 seconds. Filmed from the program's own page. The controllers and the PC in it are simulated. The narration is a generated voice, with English captions. <a href="/assets/video/padforge-tutorial-embedded-one-cable-to-the-pc-transcript.txt">Read the transcript</a>.</figcaption>
</figure>

---

## 1. Plug in your controller

1. Connect the controller to one of the Pi's USB-A ports.
2. Open **Home** on the page. After a few seconds the card at the top shows the controller's name and **Connected**.

![Home without a virtual controller. A card at the top names a DualSense that is connected over Bluetooth with its battery level. Below it is the question What should games see? with the tiles Xbox, PlayStation and Keyboard + Mouse](../images/home-first-page.webp)

A Bluetooth controller has to be paired first. Click **Pair a Bluetooth controller** at the foot of **Home** and follow [Pair over Bluetooth](../guides/bluetooth.md).

Does the card still say **No controller connected**? Go to [The controller does not show up on the page](../troubleshooting.md#the-controller-does-not-show-up-on-the-page).

---

## 2. Pick what games should see

Under **What should games see?**, click **Xbox**. Most PC games expect an Xbox controller, so start with that one.

PadForge creates a virtual controller, and the one that you plugged in drives it. Its page opens. Your computer finds a new USB controller on the cable and loads the driver it already has.

The other choices:

- **PlayStation** gives your computer a DualSense. It is for games with PlayStation prompts, touchpad and lightbar.
- **Keyboard + Mouse** is for games that take no controller. Nothing is mapped at first, and your computer gets a keyboard and a mouse once you have mapped a key or the pointer. A [starter profile](../guides/starter-profiles.md) brings such mappings along.
- **More types** under the tiles leads to Nintendo, Extended and MIDI. VR stays dimmed there, because it needs SteamVR on the same machine.

[Virtual Controllers](../features/virtual-controllers.md) describes them all.

---

## 3. See it working

The new controller's page opens on **Mappings**, with a picture of the controller that your computer gets.

1. Press a button on your controller. The same button lights up in the picture.
2. Move the sticks and pull the triggers. The picture follows.

![The page of a virtual Xbox controller. Its head has the word Forging and names a connected DualSense beside Driven by. In the picture below it, the A button is lit while the matching button on the real controller is held](../images/first-controller-mappings.webp)

**Forging** at the top is PadForge's word for running.

Does nothing move? A joystick, a wheel or a controller that PadForge has no layout for starts without mappings. [Map All](five-minute-remap.md#when-you-want-to-remap-everything) takes you through its buttons one by one.

---

## 4. Check it in Windows

1. Press the Windows key and R together, type `joy.cpl` and press Enter. The window **Game Controllers** opens.
2. Select the controller in the list and click **Properties**.
3. Press a button on your controller. The window shows the press.

If the list is empty, go to [The computer does not see the controller](../troubleshooting.md#the-computer-does-not-see-the-controller).

---

## 5. Launch a game

Start a game that takes an Xbox controller. If the game was running already, start it again, because some games look for controllers only when they start.

The game sees one controller, the virtual one. The real one is plugged into the Pi, so your computer never sees it, and there is nothing to hide.

You can close the browser now. The Pi goes on without it, and it brings the controller back by itself each time it starts.

---

## Where to go next

| You want to | Do this |
|---|---|
| Give a button another job | [A Five-Minute Remap](five-minute-remap.md) |
| Give your computer another type of controller | In the sidebar, click the small symbol beside the controller's number, then the new type. Your computer loses the old controller and finds the new one. |
| Add a controller for a second player | Give both controllers the **PlayStation** type, or both the **Nintendo** type. An Xbox controller shares the cable with no other. See [Several Controllers on One Cable](../guides/several-controllers.md). |
| Drive one virtual controller with two devices | Click **Add Device** beside **Driven by** on the controller's page. **Devices** opens. Select the second device there and click the controller under **Used By**. |
| Set up sticks, rumble, gyro or macros | They are the other sections of the controller's page. [Features](../features/index.md) has a page for each. |

---

## What has been tried

A Raspberry Pi 400 has given a laptop with Windows 11 a virtual controller of every type but VR. Test programs read them there. No game has been among those programs yet.

---

## Related pages

- [Home](../features/home.md): what the page shows once you have a virtual controller.
- [Controller Slots](../features/controller-slots.md): add, reorder, turn off and delete virtual controllers.
- [Supported Devices](../devices/supported.md): what you can plug into the Pi.
- [Troubleshooting](../troubleshooting.md): when one of these steps does not work.

---

*Last updated for PadForge Embedded 7.0.0.*
