# Play Your PC on a TV

*From a TV and a Raspberry Pi to your PC's game on the couch. Each step says what you see when it worked.*

![The first page on a TV at the Pi. Gaming PC is in the list with Connected beside it and is picked. The bottom of the page says to hold both buttons for a second to use the controllers here](../images/play-on-a-tv-first-page.webp)

The game runs on your PC, in whatever room the PC is. PadForge on the PC streams its screen and its sound over your home network. The Pi shows them on the TV, and the controllers on the Pi play. PadForge calls this Remote Play.

The first time, somebody has to press a button at the PC twice. It goes best with one person at the TV and one at the PC. After that you only pick the PC on the TV.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-embedded-your-pc-on-your-tv-poster.jpg"
       aria-label="Video: your PC, on your TV, with PadForge Embedded 7.0.0">
<source src="/assets/video/padforge-tutorial-embedded-your-pc-on-your-tv.mp4" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-embedded-your-pc-on-your-tv.vtt" default>
</video>
<figcaption>The list of PCs, the question on the PC, the game's picture, the menu over it with the quality, and Stop, shown in PadForge Embedded 7.0.0 in 56 seconds. Drawn by the program itself, no display was filmed. The controller and the PC are simulated. The narration is a generated voice, with English captions. <a href="/assets/video/padforge-tutorial-embedded-your-pc-on-your-tv-transcript.txt">Read the transcript</a>.</figcaption>
</figure>

---

## What you need

- A Windows PC with [PadForge 7](https://padforge.org/docs/start/installation/), switched on and in your home network.
- The Pi in the same network. If the Pi is new, begin with [First Start](../start/first-start.md), or do the [whole setup at the TV](set-up-at-the-display.md).
- A TV with a free HDMI input, and an HDMI cable with a micro HDMI plug at the Pi's end.
- Power for the Pi. It needs no computer on its USB-C port for this.
- A controller, plugged into the Pi or [paired with it](bluetooth.md).

A Raspberry Pi 4 Model B and a 400 can show any PC. A Raspberry Pi 5, 500 or 500+ needs a PC whose graphics card encodes HEVC video. [This table](../features/remote-play.md#the-board-and-the-pcs-graphics-card) says which ones do.

Wi-Fi works. A network cable at the PC or at the Pi makes the picture steadier.

---

## Get the PC ready

1. On the PC, open PadForge. Go to **Extras** and then **Remote Link**, and turn on **Enable Remote Link Server**. If Windows asks whether PadForge may use the network, allow it for private networks.

    You see **Listening on** and a number.

2. Go to **Extras** and then **Remote Play**, and turn on **Enable Remote Play**.

    You see **Ready. Nobody is watching.**

3. Leave PadForge open, and do not lock Windows.

---

## Connect the TV

1. Plug the cable into either of the Pi's two micro HDMI ports and into the TV. Switch the TV to that input.

    You see a page with the title **PadForge** and a list. The Pi's address is at the right.

2. Connect the controller to the Pi, if it is not connected yet.

    You see **1 controller connected**.

3. If the bottom of the page says **Hold both for a second to use the controllers here**, hold **View** and **Menu** on the controller for a second. They are Create and Options on a DualSense, and minus and plus on a Nintendo controller. The line shows up while a browser has the Pi's page open, for example.

    You see **Select** at the bottom in its place.

If the TV cuts off the edges of the page, pick **Settings** and then [**Screen Edges**](../features/the-display.md#screen-edges).

---

## Link the PC

You do this once. From then on the PC and the Pi know each other.

1. Go to **Pair Another Device** with the D-pad or the left stick, and pick it with the lower face button. That is A on an Xbox controller, Cross on a PlayStation controller and B on a Nintendo controller. If the page says **Remote Link Is Off**, pick **Turn On**.

    You see your PC in the list, with its address.

2. Pick the PC.

    You see **Pair with Another Device?** and six digits. A window on the PC shows six digits too.

3. Write the digits down. Then go up to **Pair** and pick it.

    You see **Waiting for** and the PC's name.

4. At the PC, compare the digits. If they are the same, press **Pair** in that window. If they differ, press **Reject**. You have two minutes.

    On the TV you see the first page again. The PC is in the list, with **Connected** beside it.

---

## Start the picture

1. On the TV, pick the PC.

    You see **Allow It on** and the PC's name, and a clock that counts down from a minute.

    ![The page Allow It on Gaming PC on the TV. A line says that a card on the PC asks whether to show its screen here, and how long it waits. Below it is Cancel](../images/play-on-a-tv-allow.webp)

2. At the PC, a card has come up at the bottom right of the screen. Check **Remember for This Device**, so that nobody has to go to the PC the next time. Then press **Allow**.

    On the TV you see **Starting the Picture**, and then the screen of your PC. Its sound comes from the TV.

3. Start your game on the PC.

    You see the game on the TV, and the controller plays it.

The PC gets an Xbox Series X|S controller for each controller on the Pi. With two controllers on the Pi, two of you can play.

### Start a game from the couch

An Xbox Series X|S controller plays games, but it does not move the pointer on Windows' desktop. Two ways need no walk to the PC:

- Use a launcher that a controller works, such as Steam's Big Picture. Open it on the PC once and leave it open.
- Use a mouse, a keyboard or a touch screen on the Pi. The keyboard that is built into a Raspberry Pi 400 works too. The PC has to allow it: check **Let It Control This PC Too** on the card, or turn on [**Control This PC**](../features/remote-play.md#let-it-control-this-pc-too) later. Whoever watches through this Pi can then do everything on the PC.

---

## Change something, or stop

![A PC's game on the Pi's display. The menu is open at the right, with Keep Playing, Quality, Sound, Pointer Size and Stop](../images/remote-play-menu.webp)

1. Hold **View** and **Menu** for a second.

    You see a menu at the right, and the picture runs on beside it. The controller now moves in the menu and not in the game.

2. Go to a row and change it with left and right:

    - **Quality** begins at **Balanced**. **Least Delay** answers faster and shows less detail. **Best Picture** sends more data for a clearer picture.
    - **Sound** turns the PC's sound on the TV off and on. The PC itself plays it too, and [Sound](../features/remote-play.md#sound) says how to silence it.
    - **Pointer Size** draws the mouse pointer larger, so that you find it from the couch.

    You see the change in the picture.

3. Pick **Keep Playing** to go on, or **Stop** to end.

    After **Stop** you see the Pi's first page. The game goes on running on the PC, so save and quit it first.

---

## The next time

1. Switch the PC on and sign in to Windows. PadForge has to run there. **Start at Login**, in its **Settings**, starts it for you.
2. Switch the TV to the Pi. The page goes black when nobody uses it. A press on the controller brings it back.

    You see the PC you watched last. It is picked, and **Connected** stands beside it.

3. If the bottom of the page says **Hold both for a second to use the controllers here**, hold **View** and **Menu** for a second. A PC that is connected has the controllers, and this gives them to the TV's page.
4. Press the lower face button.

    You see the screen of your PC. If the PC does not remember your answer, the card comes up there again.

The Pi cannot wake a PC that sleeps. While somebody watches, PadForge keeps the PC awake.

---

## When a step does not go as described

| What you see | What to do |
|---|---|
| The TV stays dark | Check the TV's input and press a button on the controller. Then try the Pi's other HDMI port. More under [Troubleshooting](../troubleshooting.md#nothing-shows-on-the-display-at-the-pi). |
| The PC is not in the list under **Pair Another Device** | Check that **Enable Remote Link Server** is on in PadForge on the PC, and that both are in the same network. A guest network counts as another one. |
| **No Connection** | PadForge does not answer on the PC, or a firewall there holds the Pi back. Allow PadForge in the firewall, or press **Pair** beside the Pi on the PC's **Remote Link** page. |
| **Offline** beside the PC | The PC is off or asleep, or PadForge does not run there. |
| **No Answer** | Nobody pressed **Allow** within a minute. Pick **Ask Again**. |
| **No Picture** | The line below it says why, and [No picture](../features/remote-play.md#no-picture) says what helps. |
| **Waiting for Windows** | Windows is locked or shows a security prompt. Answer it at the PC. |
| The picture is there, but the game does not react to the controller | Some games look for a controller only when they start. Quit the game and start it again while the picture shows. If that does not help, see [When no controller is added](../features/remote-play.md#when-no-controller-is-added). |
| The picture stutters | Put the PC or the Pi on a network cable, or pick **Least Delay** in the menu. |
| The game answers late | Turn on the TV's game mode. [Delay](../features/remote-play.md#delay) says what else counts. |

[What the messages mean](../features/remote-play.md#what-the-messages-mean) has every message that the TV can show.

## What has been tried

Tried between a Windows 11 PC and a Raspberry Pi 400 whose HDMI port was told that a 1080p display is there. The two were linked, and the picture came at about 60 pictures a second with its sound. A program that sends what an Xbox Series X controller sends was the controller. Nobody has followed these steps with a real TV, a real controller and a game yet.

## Related pages

- [Remote Play](../features/remote-play.md): every setting, touch and mouse, HEVC and the network.
- [The Display](../features/the-display.md): the Pi's own pages on the TV.
- [Play Your PC in a Browser](play-in-a-browser.md): the same on a phone, a tablet or another computer.
- [Set Up at the Display](set-up-at-the-display.md): a new Pi without a phone.

*Last updated for PadForge Embedded 7.0.0.*
