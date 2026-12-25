# Play Your PC in a Browser

*From your phone, a tablet or another computer to your PC's game. Each step says what you see when it worked.*

![A PC's game in the browser of a phone held upright. The picture is at the top, and under it are two triggers, two bumpers, a D-pad, two sticks and four face buttons](../images/play-in-a-browser-phone.webp)

The game runs on your Windows PC. PadForge on the PC streams its screen and its sound over your home network, and the browser shows them. You play with a pad that is drawn on the screen, or with the controllers on the Pi. There is no app to install.

Do it next to the PC the first time, because the PC asks you twice. After that you can play wherever your Wi-Fi reaches.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-embedded-your-pc-in-a-browser-poster.jpg"
       aria-label="Video: your PC, in a browser, with PadForge Embedded 7.0.0">
<source src="/assets/video/padforge-tutorial-embedded-your-pc-in-a-browser.mp4" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-embedded-your-pc-in-a-browser.vtt" default>
</video>
<figcaption>Remote Play on the Pi's page, Watch, the PC's picture on a phone, the pad on the screen, and the menu, shown in PadForge Embedded 7.0.0 in 54 seconds. Filmed from the program's own page. The controllers and the PC in it are simulated. The narration is a generated voice, with English captions. <a href="/assets/video/padforge-tutorial-embedded-your-pc-in-a-browser-transcript.txt">Read the transcript</a>.</figcaption>
</figure>

---

## What you need

- A Windows PC with [PadForge 7](https://padforge.org/docs/start/installation/), switched on and in your home network.
- The Pi in the same network. If the Pi is new, begin with [First Start](../start/first-start.md). It needs no computer on its USB-C port for this, and any of [the boards](../devices/raspberry-pi.md) will do, because the browser decodes the picture.
- A phone, a tablet or a computer with a browser that is up to date. A phone has to be on your Wi-Fi and not on mobile data.
- A controller on the Pi, if you want one in your hands.

---

## Get the PC ready

1. On the PC, open PadForge. Go to **Extras** and then **Remote Link**, and turn on **Enable Remote Link Server**. If Windows asks whether PadForge may use the network, allow it for private networks.

    You see **Listening on** and a number.

2. Go to **Extras** and then **Remote Play**, and turn on **Enable Remote Play**.

    You see **Ready. Nobody is watching.**

3. Leave PadForge open, and do not lock Windows.

---

## Link the PC

You do this once. From then on the PC and the Pi know each other.

1. On the phone, the tablet or the computer that you want to play on, open the Pi's page. Its address is `http://NAME.local`, with the Pi's name in place of `NAME`. If it asks for the [access code](../features/the-page.md#signing-in-from-another-device), type the code and press **Open Page**.

    You see PadForge's page. On a phone, the button at the top left opens the list of its parts.

2. Go to **Extras** and then **Remote Link**, and turn on **Enable Remote Link Server**.

    You see **Listening on** and a number, and your PC under **Pair Another Device**.

3. Press **Pair** beside the PC.

    You see **Pair with Another Device?** and six digits. A window on the PC shows six digits too.

4. Compare the digits. If they are the same, press **Pair** on both sides. If they differ, press **Reject**. You have two minutes.

    You see the PC under **Paired Devices**, with the button **Watch** beside it.

---

## Start the picture

1. Press **Watch**. The page **Remote Play** under **Extras** has the same button, and there you find it the next time.

    A new tab opens. You see **Allow It on** and the PC's name, and a clock that counts down from a minute.

    ![The Remote Play page on a phone. Gaming PC is in the card Paired PCs with Ready under its name and the button Watch](../images/play-in-a-browser-watch.webp)

2. At the PC, a card has come up at the bottom right of the screen. It has two check boxes that you may want:

    - **Remember for This Device**: the PC does not ask again. That goes for the whole Pi, so for every browser that has its access code.
    - **Let It Control This PC Too**: you can touch, click and type on the PC from the browser. Whoever watches through this Pi can then do everything on the PC.

    Press **Allow**.

    In the browser you see **Starting the Picture**, and then the screen of your PC.

3. If the page says **Tap to Play** or **Tap the picture for sound**, tap it. On a computer both say **Click**.

    You hear the PC. If you hear nothing, tap the picture once more.

4. Start your game. If you checked **Let It Control This PC Too**, tap or click it in the picture. If not, start it at the PC.

    You see the game, and it reacts to the pad on the screen and to the controllers on the Pi.

The PC gets an Xbox Series X|S controller for the pad and one for each controller on the Pi. A game takes them for different players. To play as one player with either, see [What the controllers become](../features/remote-play.md#what-the-controllers-become).

---

## Play on a phone or a tablet

Hold the phone sideways, and the picture has the whole screen with the pad over it. Hold it upright, and the picture is above the pad.

A small bar lies at the edge of the picture. It has a button for the pad, one for the keyboard and one for the menu. Held upright with the pad, it has the menu's button alone.

| What you want | What you do |
|---|---|
| Put the pad away, or bring it back | Tap the pad's button, or **Hide Pad** and **Show Pad** in the menu |
| Make the pad fainter | Lower **Pad Visibility** in the menu |
| Hit something small | Pull two fingers apart to zoom, up to five times |
| Click, scroll or right-click on the PC | Tap, swipe, or rest a finger |
| Turn the view in a game that takes no touch | In the menu, pick **Touchpad** under **Touch**. The picture then works like a laptop's touchpad. |
| Type on the PC | Tap the keyboard's button, or **Keyboard** in the menu |
| Get less delay, or a clearer picture | Pick **Least Delay** or **Best Picture** under **Quality** in the menu |
| Hide the browser's own bars | Tap **Fullscreen** in the menu, if the browser has it |

Clicks and typing need the PC's permission. Without it, a tap on the picture brings up a line that says where to turn it on.

A controller that is connected to the phone itself can take the pad's place in some browsers. [The pad on the picture](../features/remote-play.md#the-pad-on-the-picture) says when.

---

## Play at a computer

The pad is put away at first. You play with the controllers on the Pi, or with the mouse and the keyboard of the computer. For those two the PC has to allow control.

- Point and click in the picture, and type. No other step is needed.
- In a game that hides the pointer, click in the picture once. The mouse then turns the view, and **Esc** frees it.
- **Ctrl+Alt+Shift+Z** opens the menu. On a Mac it is Ctrl+Option+Shift+Z.
- Keys such as Ctrl+W, Alt+Tab and the Windows key stay with the browser and its computer.

---

## Stop

1. Open the menu and press **Stop**.

    You see a card with the title **Remote Play** and the button **Play**, which starts the picture again.

2. Close the tab.

The game goes on running on the PC, so save and quit it first.

---

## The next time

1. Switch the PC on and sign in to Windows. PadForge has to run there. **Start at Login**, in its **Settings**, starts it for you.
2. Open `http://NAME.local/play`, with the Pi's name in place of `NAME`. Keep it as a bookmark. With more than one PC connected it leads to the page **Remote Play**, where you press **Watch** beside the one you want.

    You see the screen of your PC. If the PC does not remember your answer, the card comes up there again.

The Pi cannot wake a PC that sleeps. While somebody watches, PadForge keeps the PC awake.

---

## When a step does not go as described

| What you see | What to do |
|---|---|
| The Pi's page does not open | [The page does not open](../troubleshooting.md#the-page-does-not-open) goes through the reasons. |
| The PC is not under **Pair Another Device** | Check that **Enable Remote Link Server** is on in PadForge on the PC, and that both are in the same network. A guest network counts as another one. |
| **Watch** is dimmed or missing | The PC is not connected, or it has an older PadForge. The line under its name says which. |
| **No Answer** | Nobody pressed **Allow** within a minute. Press **Ask Again**. |
| **Remote Play Is Not Running** | Turn on **Enable Remote Play** on the PC, and check that PadForge's engine is started there. |
| **No Picture** | Put the phone on your own Wi-Fi, not on a guest network. If the PC has a firewall other than Windows' own, allow PadForge's **Web Controller Port** in it, for UDP. |
| **This Browser Cannot Show It** | Update the browser or take another one. On an iPhone, Lockdown Mode turns the picture off. |
| **Waiting for Windows** | Windows is locked or shows a security prompt. Answer it at the PC. |
| A tap or a click does nothing on the PC | In PadForge on the PC, open **Extras** and then **Remote Play**. Under **Devices**, turn on **Control This PC** for the Pi. |
| The game does not react to the pad | Some games look for a controller only when they start. Quit the game and start it again while the picture shows. If that does not help, see [When no controller is added](../features/remote-play.md#when-no-controller-is-added). |
| The picture stutters | Pick **Least Delay**, go closer to the router, or put the PC on a network cable. |

[What the messages mean](../features/remote-play.md#what-the-messages-mean) has every message of the picture's page.

## What has been tried

Tried between a Windows 11 PC, a Raspberry Pi 400 and a browser on a computer. The picture came at about 60 pictures a second, and the browser's mouse and keys worked on the PC. The way a phone uses the page has run in a computer's browser alone, with a stand-in for the PC. Nobody has used it on a real phone or tablet yet.

## Related pages

- [Remote Play](../features/remote-play.md): every setting of the menu, touch and mouse in full, and the network.
- [Play Your PC on a TV](play-on-a-tv.md): the same on a display at the Pi.
- [Phone as a controller](web-controller.md): the phone as a controller for the computer on the Pi's USB cable, without a picture.
- [The Page](../features/the-page.md): signing in from another device.

*Last updated for PadForge Embedded 7.0.0.*
