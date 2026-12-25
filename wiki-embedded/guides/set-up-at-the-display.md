# Set Up at the Display

*A new Pi, a TV or a monitor, and a controller. You put the Pi on your Wi-Fi and play your PC's games on it, without a phone.*

![The page Set Up Wi-Fi on the display. Four networks with bars for their signal are in a list, Home Wi-Fi is picked, and the last rows are Other Network and Search Again](../images/set-up-at-the-display-wifi.webp)

The Pi draws pages of its own on a display at its HDMI port, and a controller works them. This guide goes from a new card to your PC's first picture.

One thing needs the Pi's page in a browser: giving controllers to a computer on the Pi's USB cable. [Your First Controller](../start/first-controller.md) shows that, once the Pi is on your Wi-Fi. For your PC's games on the display you need nothing but this guide.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-embedded-everything-at-the-tv-poster.jpg"
       aria-label="Video: set the Pi up at your TV, with PadForge Embedded 7.0.0">
<source src="/assets/video/padforge-tutorial-embedded-everything-at-the-tv.mp4" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-embedded-everything-at-the-tv.vtt" default>
</video>
<figcaption>The Wi-Fi picked and its password typed with a controller, the Pi linked with a PC, the picture fitted to the TV, and how the controllers change sides, shown in PadForge Embedded 7.0.0 in 1 minute 2 seconds. Drawn by the program itself, no display was filmed. The controller and the PC are simulated. The narration is a generated voice, with English captions. <a href="/assets/video/padforge-tutorial-embedded-everything-at-the-tv-transcript.txt">Read the transcript</a>.</figcaption>
</figure>

---

## What you need

- A microSD card with PadForge Embedded. [Installation](../start/installation.md) says how to write it.
- A display and an HDMI cable with a micro HDMI plug at the Pi's end.
- A controller with a cable. The display cannot pair one over Bluetooth, so that waits until later. A keyboard on the Pi works these pages too, and so does the one that is built into a Raspberry Pi 400.
- Power for the Pi's USB-C port, such as Raspberry Pi's own power supply.
- For the games: a Windows PC with [PadForge 7](https://padforge.org/docs/start/installation/), in the same network.

These are the buttons you need. The bottom of each page names them again, as they look on your controller.

| | Xbox | PlayStation | Nintendo |
|---|---|---|---|
| Move | D-pad or left stick | D-pad or left stick | D-pad or left stick |
| Pick | A | Cross | B |
| Go back | B | Circle | A |
| **Menu** | Menu | Options | Plus |
| **View** | View | Create or Share | Minus |

On a keyboard, move with the arrow keys, pick with **Enter** and go back with **Esc**.

---

## Connect everything

1. Put the card in the Pi's slot.
2. Connect the display to either of the two micro HDMI ports, and the controller to a USB port.
3. Connect the USB-C port to power. The Pi starts by itself, and the first start takes a minute or two.

    You see a page with the title **PadForge**.

If the display stays dark for longer than that, see [Nothing shows on the display at the Pi](../troubleshooting.md#nothing-shows-on-the-display-at-the-pi).

---

## Put the Pi on your Wi-Fi

With a network cable in the Pi there is no Wi-Fi to set up. Go on with [the access code](#write-down-the-access-code).

1. Wait until the display says **Set Up Wi-Fi**. It comes by itself, once the Pi has found that it knows no network.

    You see the networks in range, the strongest at the top. A line at the bottom says that a phone can do this too.

2. Pick your network.

    You see a keyboard, and above it the line for the password.

3. Type the password. The lower face button types the letter that is picked, the left face button deletes, and the upper one is a space. The left trigger is Shift, and the right trigger has the symbols. To see what you typed, pick **Show password** at the bottom.

4. Press **Menu**.

    You see that the Pi joins your network. That can take a minute. Then you see **Connected**, with the address of the Pi's page.

5. Pick **Done**.

    You see the first page again. Beside **Wi-Fi** is the name of your network.

If the display says **Wrong Password**, pick **Try Again**. What you typed is still there, so you can correct it. If your network is not in the list, pick **Search Again**. If it hides its name, pick **Other Network** and type the name first. [Wi-Fi](../features/the-display.md#wi-fi) has the other messages.

---

## Write down the access code

At the right of the first page are the address of the Pi's page and, under it, the **Access Code**. A browser asks for that code of eight digits. It keeps other people on your network out of the Pi.

Write both down now. The code goes from the first page as soon as somebody has used it or a PC is paired. From then on **Show the Access Code** brings it back for a minute.

---

## Adjust the picture

Skip this if the page fits your display.

If the edges are cut off, as on many TVs:

1. Pick **Settings** and then **Screen Edges**.

    You see a page that asks for the top left corner.

2. Move the corner in with the D-pad until you see both of its lines, and press the lower face button.

    The page asks for the bottom right corner.

3. Do the same there, and press the lower face button.

    You see the settings again. **Moved In** stands beside **Screen Edges**.

**Resolution** is on **Automatic**, which suits most displays. If you change it, the display asks **Keep This Resolution?** Move to **Keep It** within 15 seconds and pick it. If you do nothing, the old one comes back. The other rows are in [Settings](../features/the-display.md#settings).

---

## Link your PC

1. On the PC, open PadForge. Go to **Extras** and then **Remote Link**, and turn on **Enable Remote Link Server**. Then go to **Extras** and **Remote Play**, and turn on **Enable Remote Play**.

    You see **Ready. Nobody is watching.**

2. On the Pi's display, pick **Pair Another Device**. If the page says **Remote Link Is Off**, pick **Turn On**.

    You see your PC in the list, with its address.

3. Pick the PC.

    You see **Pair with Another Device?** and six digits. A window on the PC shows six digits too.

    ![The question Pair with Another Device? on the display, with six large digits and the rows Pair, Reject, Gamepad Only and Allow Remote Assignment Changes](../images/set-up-at-the-display-pair.webp)

4. Write the digits down. Then go up to **Pair** and pick it.

    You see **Waiting for** and the PC's name.

5. At the PC, compare the digits. If they are the same, press **Pair** in that window. If they differ, press **Reject**. You have two minutes.

    On the display you see the first page again. The PC is in the list, with **Connected** beside it.

---

## Play

1. Pick the PC on the display.

    You see **Allow It on** and the PC's name.

2. At the PC, a card has come up at the bottom right of the screen. Check **Remember for This Device**, so that nobody has to go to the PC the next time, and press **Allow**.

    You see the screen of your PC on the display, and the controller plays there.

3. To get to the menu, hold **View** and **Menu** for a second. **Stop** in it brings the Pi's first page back.

[Play Your PC on a TV](play-on-a-tv.md#start-the-picture) goes on from here: how to start a game from the couch, what the menu has, and what to do the next time.

---

## What a browser is for

Open the address from the display on any phone or computer in the same network, and type the access code. There you do what the display cannot:

- [Pair a Bluetooth controller](bluetooth.md).
- [Give controllers to a computer](../start/first-controller.md) on the Pi's USB cable, and set up their mappings.
- [Reach a PC](remote-link.md) that is not in your network.
- Pick another [language](../features/settings.md) and another [theme](../features/themes.md), which the display takes over.

While a browser has the page open, the display does not have the controllers. Hold **View** and **Menu** for a second to work the display again.

---

## When a step does not go as described

| What you see | What to do |
|---|---|
| **Set Up Wi-Fi** does not come | Pick **Wi-Fi** on the first page. If the Pi has a network cable or got your Wi-Fi from Raspberry Pi Imager, it is on your network already. |
| **Hold both for a second to use the controllers here** | A browser, a computer or a PC has the controllers. Hold **View** and **Menu** for a second. |
| **No controller connected. Connect one with a cable or over Bluetooth.** | Try another USB port and another cable. Some cables only charge. |
| The controller is connected and moves nothing | [The controller does not move the pages on the display](../troubleshooting.md#the-controller-does-not-move-the-pages-on-the-display) |
| **No unpaired devices nearby.** | Check that **Enable Remote Link Server** is on in PadForge on the PC, and that both are in the same network. A guest network counts as another one. |
| **No Connection** | PadForge does not answer on the PC, or a firewall there holds the Pi back. Allow PadForge in the firewall, or press **Pair** beside the Pi on the PC's **Remote Link** page. |

## What has been tried

Nobody has followed these steps from a new card to a game on a real display yet. The link and the picture were tried between a Windows 11 PC and a Raspberry Pi 400 whose HDMI port was told that a 1080p display is there. Joining a Wi-Fi from the display has run against a made-up network, and the Pi's own Wi-Fi chip has only listed the networks around it.

## Related pages

- [The Display](../features/the-display.md): every page and row of the display.
- [Play Your PC on a TV](play-on-a-tv.md): from the first picture on.
- [First Start](../start/first-start.md): the same setup with a phone.
- [Another network, a lost code](moving-and-recovery.md): a new router, another place, a forgotten code.

*Last updated for PadForge Embedded 7.0.0.*
