# First Start

*Put the Pi on your Wi-Fi with a phone, then open PadForge's page with its access code.*

[Connect the Pi's USB-C port to your computer](installation.md#connect-the-pi). The Pi starts by itself. The first start takes a minute or two. A Raspberry Pi 5, 500 or 500+ with an older bootloader restarts once on the way.

| What you have | Where you go on |
|---|---|
| A phone, a tablet or a laptop with Wi-Fi | [The setup network](#the-setup-network) |
| Your Wi-Fi on the card, from Raspberry Pi Imager | [With your own network](#with-your-own-network) |
| A network cable in the Pi | [With your own network](#with-your-own-network) |
| A display and a controller at the Pi | [With a display and a controller](#with-a-display-and-a-controller) |

---

## The setup network

A Pi that knows no network opens a Wi-Fi network of its own. Its name is `PadForge-Setup-` and four digits.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-embedded-first-start-poster.jpg"
       aria-label="Video: first start, from your phone, with PadForge Embedded 7.0.0">
<source src="/assets/video/padforge-tutorial-embedded-first-start.mp4" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-embedded-first-start.vtt" default>
</video>
<figcaption>The Pi's own setup network, the page Set Up Wi-Fi with the access code, your network and its password, and PadForge's page at its new address, shown in PadForge Embedded 7.0.0 in 58 seconds. Filmed from the program's own pages, in the shape of a phone. The networks in it are made up. The narration is a generated voice, with English captions. <a href="/assets/video/padforge-tutorial-embedded-first-start-transcript.txt">Read the transcript</a>.</figcaption>
</figure>

![The page Set Up Wi-Fi on a phone. The access code stands at the top, four Wi-Fi networks are in a list under it, and the picked one has a password field and the button Connect](../images/first-start-networks.webp)

1. Open the Wi-Fi settings of your phone and join the network `PadForge-Setup-` with its four digits. It asks for no password. If the phone says that this network has no internet, stay on it.
2. The page **Set Up Wi-Fi** opens by itself. If it does not, open `http://10.42.0.1` in the phone's browser.
3. Write down the **Access Code** at the top. Your phone may close this page once the setup network goes away.
4. Pick your network in the list, type its password and press **Connect**.
5. The page shows an address with the code in it. Press **Copy Address**. The Pi now closes the setup network and joins yours.
6. Put the phone back on your own Wi-Fi and open the address in its browser. PadForge's page opens at **Home** and asks **What should games see?**
7. Go on with [Your First Controller](first-controller.md).

If the Pi cannot join your network, the setup network comes back, and its page says why. After a wrong password that took about 20 seconds in tests. Join the setup network again and try once more.

Someone nearby can join the setup network too, read what you type there, or set up the Pi before you do. To avoid that, [put your Wi-Fi on the card](installation.md#the-settings-imager-offers) with Imager.

### When the setup network goes away

It stays for as long as the Pi has no other network. While nobody is on it, it goes away for a moment every three minutes, because the Pi then looks for a network it knows. On a Pi that knows one, the same happens every 15 minutes with your phone on it. Join it again.

### When your network is not in the list

Reload the page first. The Pi searches when it opens the setup network, and again each time that network goes away for a moment.

- If your network hides its name, pick **Other Network** at the end of the list. Type the name and the password.
- If your router was off, wait until it runs. Then [switch the Pi off and on](#switching-the-pi-off-and-on).
- If the line *PadForge cannot join this kind of network.* stands under its name, take another network or a network cable. Such a network asks for a user name as well as a password, as many at work and at school do, or it has the old WEP security.

### Without a network of your own

Stay on the setup network. Open `http://10.42.0.1:8088`, type the access code from the setup page and press **Open Page**. PadForge's page works there as it does on your own network. The Pi has no internet, so it finds no updates.

---

## With your own network

The Pi joins the Wi-Fi from the card, or the network that its cable brings, and opens no setup network.

1. Give the Pi a minute or two after you connect it.
2. On a phone or a computer in the same network, open `http://NAME.local`, with the Pi's name in place of `NAME`. That is the name you gave it in Imager. Without one it is `padforge-embedded-` and the last four characters of the Pi's serial number, and your router's list of devices shows it.
3. If the name does not open, type the address that your router's list shows beside it.
4. The page **Access Code** opens. Write the code down and press **Open Page**.
5. Go on with [Your First Controller](first-controller.md).

If the Pi cannot join the Wi-Fi from the card, it opens the [setup network](#the-setup-network) after two to three minutes.

---

## With a display and a controller

1. Connect a display to one of the Pi's micro HDMI ports, and a controller to one of its USB ports.
2. The display says **Set Up Wi-Fi** and lists the networks. Pick yours with the D-pad and press the lower face button. That is A on an Xbox controller, Cross on a PlayStation controller and B on a Nintendo controller.
3. Type the password with the same button. The left face button deletes, the left trigger is Shift, and the right trigger has the symbols. A keyboard on the Pi works too.
4. Press **Menu**. That is **Options** on a DualSense and plus on a Nintendo controller.
5. The display says **Connected** and shows the address of PadForge's page and the access code. Open the address on a phone or a computer in the same network.

[Set Up at the Display](../guides/set-up-at-the-display.md) goes on from here, up to your PC's games on that display. It needs no phone at all.

---

## The access code

PadForge's page opens only with a code of eight digits. The code keeps other people in your network out.

![The page Access Code in a browser: the address with the code in it and the button Copy Address, the code by itself, and the button Open Page](../images/first-start-access-code.webp)

Until somebody has used the code or a PC is paired, everybody who opens the Pi's address sees it, as in the picture. Press **Open Page**, and this browser stays signed in. From then on the Pi shows the code to nobody, and every other browser has to give it.

You find the code again in these places:

- On PadForge's page, open **Settings** and then **General**. The card **Access Code** has the full address. Press **Copy Address** and open it on the phone or computer that you want to let in. **New Code** beside it makes another code and signs every other browser out.
- A display at the Pi has **Show the Access Code** on its first page.
- With neither at hand, a controller on a cable brings the code back. [Troubleshooting](../troubleshooting.md#i-lost-the-access-code) has the steps.

---

## Switching the Pi off and on

Pull the USB-C cable to switch the Pi off. Plug it in again to switch it on. The page has no button for this. Later starts take about half a minute on a Raspberry Pi 400, and your controllers and settings come back by themselves.

Wait half a minute after your last change before you pull the cable. The Pi can take that long to write the change to the card.

When your computer shuts down, some USB-C ports cut the power, and the Pi goes off with them. Others keep it running.

---

## When a step does not go as described

| What you see | What to do |
|---|---|
| No light on the Pi | Try another port on the computer, and then another cable. See [The Pi shows no sign of life](../troubleshooting.md#the-pi-shows-no-sign-of-life). |
| No network named `PadForge-Setup-` | Wait three minutes and let the phone search again. A Pi that is on your network opens none, so try [its own address](#with-your-own-network). See [There is no Wi-Fi network named PadForge-Setup](../troubleshooting.md#there-is-no-wi-fi-network-named-padforge-setup). |
| **Set Up Wi-Fi** does not open, and `http://10.42.0.1` does not either | Turn off the phone's mobile data and try again. |
| A line that says why the Pi did not join | [Troubleshooting](../troubleshooting.md#the-pi-does-not-join-my-wi-fi) lists each line and what helps. |
| PadForge's address does not open | Check that the phone is on your own Wi-Fi again, not on the setup network or on mobile data. See [The page does not open](../troubleshooting.md#the-page-does-not-open). |
| Nothing on your computer | That is right at this point. It gets a controller once you add one on [PadForge's page](first-controller.md). |

---

## What has been tried

Two Raspberry Pi 400 were put on a home network from a phone, one of them on the first start of a new card. Nobody has tried a network cable with a router, a network that hides its name, a network that takes WPA3 alone, or the setup at a real display. The page on the setup network alone has not been tried either.

---

## Related pages

- [Your First Controller](first-controller.md): from a controller in the Pi to a game.
- [Set Up at the Display](../guides/set-up-at-the-display.md): the whole setup with a controller in your hands.
- [Another Network, a Lost Code](../guides/moving-and-recovery.md): a new router, another place, a forgotten code.
- [The Page](../features/the-page.md): more browsers, languages and what is where.
- [Troubleshooting](../troubleshooting.md): what else can stop you on the way.

---

*Last updated for PadForge Embedded 7.0.0.*
