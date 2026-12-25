# Play your PC on your phone

*Put your PC's screen on your phone and play on it, with the controller on the glass or a real one.*

You need PadForge open on the PC and a phone on the same network, such as your home Wi-Fi. There is nothing to install on the phone. A tablet takes the same steps.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-remote-play-phone-poster.jpg"
       aria-label="Video: play your PC on your phone, recorded live in PadForge 7.0.0">
<source src="/assets/video/padforge-tutorial-remote-play-phone.mp4" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-remote-play-phone.vtt" default>
</video>
<figcaption>Remote Play turned on from its Extras page, its address opened in a browser in the shape of a phone, the browser's warning, the card on the PC and its Allow button, and a race played with the pad on the phone's screen, recorded live in PadForge 7.0.0 in 1 minute 16 seconds. The phone's side ran in Microsoft Edge on the same PC, no phone took part, and the view of its camera is drawn. The race is our own. The narration is a generated voice, with English captions. The Sonic the Hedgehog theme's picture: Sonic on Kronos Island, a frame of the Sonic Frontiers trailer from SEGA's own YouTube channel, CC BY 3.0, found on Wikimedia Commons. The Sonic the Hedgehog logo is a trademark of SEGA. <a href="/assets/video/padforge-tutorial-remote-play-phone-transcript.txt">Read the transcript</a>.</figcaption>
</figure>

## Turn on Remote Play

1. On the PC, click **Extras** in the sidebar, then the **Remote Play** tile.
2. Turn on **Enable Remote Play** at the top of the page.

The first card says **Ready. Nobody is watching.** Under it, **Connect a Phone, Tablet or PC** shows a QR code.

<!-- SCREENSHOT: extras-remote-play -->
![The Remote Play page in PadForge with its switch turned on, a QR code, the address under it and a list of three devices](../images/extras-remote-play.png)

## Connect the phone

1. Scan the QR code with the phone's camera and open the link.
2. The browser shows a warning, because the PC made this page's certificate itself. In Safari on an iPhone, tap **Show Details**, then **visit this website** at the end of the text, then **Visit Website**. In Chrome on Android, tap **Advanced**, then **Proceed to 192.168.1.100 (unsafe)**, with your PC's address.
3. Look at the PC. A card has come up at the bottom right of its screen and asks whether the phone may watch.
4. Check **Remember for This Device** on the card, so that the PC does not ask about this phone again.
5. Press **Allow**.

<!-- SCREENSHOT: remote-play-page-waiting -->
![Remote Play's page on a phone while the PC asks. It says Allow It on STUDY-PC and has a Cancel button](../images/remote-play-page-waiting.png)

<!-- SCREENSHOT: remote-play-card -->
![A card on the PC that asks whether a phone may watch, with two boxes and the buttons Don't Allow and Allow](../images/remote-play-card.png)

Your PC's screen is on the phone. Leave **Let It Control This PC Too** checked on the card, and your fingers work on the PC as well. [The card that asks](../features/remote-play.md#the-card-that-asks) explains both boxes.

## Start a game and play

1. Hold the phone sideways and tap the picture once. The sound starts.
2. Press the small button with a controller on it. The pad goes away, and your fingers reach the whole picture.
3. Start the game as on a touch screen. A tap is a click, a double tap opens an icon on the desktop.
4. Press the same button again. The pad is back, and the game sees an Xbox controller.

<!-- SCREENSHOT: remote-play-phone -->
![A phone held sideways that shows a game from the PC with a gamepad drawn over the picture](../images/remote-play-phone.png)

To play with a real controller, connect it to the phone, for example over Bluetooth, and press one of its buttons. The pad on the screen goes away by itself.

## Make it yours

The small button with two sliders on it opens the page's menu.

| You want | Pick this |
|---|---|
| Less delay | **Quality**, then **Least Delay** |
| A sharper picture on a fast network | **Quality**, then **Best Picture** |
| No border around the picture | **Picture**, then **Fill Screen** |
| A pointer that your finger moves, for small buttons | **Touch**, then **Touchpad** |
| Another pad on the screen, or none | **Pad** |

To type on the PC, press the small button with a keyboard on it.

The PC plays its sound too. To keep the room quiet, open **More** on the PC's Remote Play page and turn on **Mute This PC While Streaming**.

## Stop

Close the page, and the PC stops sending. On the PC, **Stop** beside the phone under **Watching Now** ends the picture and the phone's controller. The next time, scan the code again or open the same address. A phone the PC remembers starts without a question.

## Away from home

Remote Play works over the internet once the PC and the phone are in the same ZeroTier network. [Away from home](../features/remote-play.md#away-from-home) has the steps.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-remote-play-zerotier-poster.jpg"
       aria-label="Video: Remote Play over ZeroTier, recorded live in PadForge 7.0.0">
<source src="/assets/video/padforge-tutorial-remote-play-zerotier.mp4" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-remote-play-zerotier.vtt" default>
</video>
<figcaption>Remote Play over ZeroTier: the choice on the Connect card, the PC's address in the ZeroTier network, the browser's warning and the PC's question at that address, a race on the phone with Least Delay, and the phone's two rows under Devices, recorded live in PadForge 7.0.0 in 1 minute 4 seconds. The phone's side ran in Microsoft Edge on the same PC, at the PC's ZeroTier address. No other network took part, and the view of its camera is drawn. The race is our own. The narration is a generated voice, with English captions. The Sonic the Hedgehog theme's picture: Sonic on Kronos Island, a frame of the Sonic Frontiers trailer from SEGA's own YouTube channel, CC BY 3.0, found on Wikimedia Commons. The Sonic the Hedgehog logo is a trademark of SEGA. <a href="/assets/video/padforge-tutorial-remote-play-zerotier-transcript.txt">Read the transcript</a>.</figcaption>
</figure>

## If something does not work

| You see | Go to |
|---|---|
| The page does not open | [The page does not open](../features/remote-play.md#the-page-does-not-open) |
| **Allow It on** with your PC's name, and no card on the PC | [The device waits, and no card comes up](../features/remote-play.md#the-device-waits-and-no-card-comes-up) |
| No picture | [The page opens, and there is no picture](../features/remote-play.md#the-page-opens-and-there-is-no-picture) |
| A picture that stutters | [The picture stutters or looks coarse](../features/remote-play.md#the-picture-stutters-or-looks-coarse) |
| No sound | [There is no sound](../features/remote-play.md#there-is-no-sound) |
| A game that does not react | [The game does not react](../features/remote-play.md#the-game-does-not-react) |

[Remote Play](../features/remote-play.md) has everything else: the PC's side, your devices, another PC in a window of PadForge, privacy and the limits.

---

*Last updated for PadForge 7.0.0.*
