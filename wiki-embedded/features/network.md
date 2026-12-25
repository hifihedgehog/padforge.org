# Network

*How to reach PadForge's page, how to put the Pi on another Wi-Fi, and what the Pi answers to on your network.*

---

## The page's address

Open `http://NAME.local` in a browser on the same network, with the Pi's name in place of `NAME`. The Pi sends the browser on to port 8088, where the page is. The address then reads `http://NAME.local:8088`.

The name is the one you gave the Pi in [Raspberry Pi Imager](../start/installation.md). Without one it is `padforge-embedded-` and the last four characters of the Pi's serial number, such as `padforge-embedded-3f2a`. A display at the Pi shows the whole address on its first page, with a QR code for a phone. PadForge's page has no setting for the name.

Some devices do not find names that end in `.local`. Use the Pi's IPv4 address there, in place of the name. You find it in your router's list of devices. In a browser that is signed in, it is also in **Settings**, on the card **Access Code**. The router can give the Pi another address one day, and the name stays.

A name that your router makes up, such as `NAME.lan`, works if you leave the port out. The Pi then sends the browser on to its IPv4 address. The page does not answer at an IPv6 address.

---

## Changing the Wi-Fi

PadForge's page has no Wi-Fi setting. You pick another network at a display, or with a phone on the Pi's setup network. That is a Wi-Fi of the Pi's own, which it opens while it has no other network.

### At a display

![The Wi-Fi page on a display at the Pi: networks with their signal and a lock, the one that the Pi is on marked as connected, then Other Network and Search Again](../images/network-display-wifi.webp)

1. On [the display's](the-display.md#wi-fi) first page, pick **Wi-Fi** with a controller. The row shows the network that the Pi is on.
2. Pick the new network.
3. Type its password on the keyboard that appears, and end with **Done**.

Joining can take a minute. The display then says **Connected** and shows the page's address. If it did not work, the display says why, and the Pi goes back to the network it was on.

**Other Network** takes a name that you type, for a network that hides its own. **Search Again** looks for networks once more.

If the display says **Hold both for a second to use the controllers here**, a browser or your computer is using the controllers. Hold View and Menu for a second first.

### With a phone

The setup network opens only when the Pi has no network, so the Pi has to lose the old one first.

1. Turn the old Wi-Fi off, or carry the Pi out of its reach. If the Pi is on a network cable, pull that out.
2. Wait two to three minutes. A Wi-Fi appears whose name is `PadForge-Setup-` and four digits. It has no password.
3. Join it with your phone. The page **Set Up Wi-Fi** opens by itself. If it does not, open `http://10.42.0.1`.
4. Pick the new network, type its password and press **Connect**. For a network that hides its name, pick **Other Network** at the end of the list and type the name first.
5. Put the phone on the new network and open PadForge's page at the same name as before.

If the Pi cannot join, the setup network comes back, and its page says why.

[Another network, a lost code](../guides/moving-and-recovery.md) has the whole move, with the access code that the page may ask for at the new place.

### Networks the Pi knows

The Pi keeps every network it has joined. When it has no network and one of them comes back in reach, it joins by itself. While the setup network is open, it looks for them every three minutes, or every 15 minutes with a phone on it. The setup network is gone for a moment each time.

Neither the page nor the display can remove a network. A newly written card knows only the one that you gave Raspberry Pi Imager.

### Networks it cannot join

- A network that asks for a user name as well as a password, as many at work and at school do. The setup page shows it in gray, with the line *PadForge cannot join this kind of network.* The same goes for the old WEP security.
- The Pi cannot sign in on a web page, as the Wi-Fi of many hotels asks its guests to do.

---

## A network cable

Connect the Pi to your router with a network cable, and it is on your network with nothing to set up. The Pi can be on the cable and on Wi-Fi at the same time. While the cable gives it a network, the setup network stays closed.

---

## Without a network

Controllers and the USB cable need no network. With none in reach, the setup network stays open, and PadForge's page answers there too. Open `http://10.42.0.1:8088` and type the access code. The Web Controller and the other services in the table below stay closed to the setup network.

If the Pi knows a network, it closes the setup network for a moment every 15 minutes to look for it, also while you use the page. With [a password of its own](../reference/setup-network-internals.md#a-name-and-a-password-of-your-own) the setup network stays open while a phone is on it, and the other services answer there as well.

---

## What is open on your network

| Port | What answers there | When | Who gets in |
|---|---|---|---|
| TCP 8088 | PadForge's page, and [Remote Play](remote-play.md) in a browser | Always | Whoever has the access code |
| TCP 80 | A short answer that sends the browser on to the page | Always | Everybody |
| UDP 5353 | The Pi's name, so that `NAME.local` is found | Always | Everybody |
| TCP 8080 | The [Web Controller](../guides/web-controller.md) | While it is on | Everybody |
| TCP 8081 | The Web Controller's [address without HTTPS](../guides/web-controller.md#plain-http-address) | While it is on | Whoever has its own access code |
| TCP and UDP 27500 | [Remote Link](../guides/remote-link.md) | While it is on | Devices that you have paired |
| UDP 27501 | The search for other PadForges on your network | While Remote Link is on | Everybody. It announces the Pi's name. |
| UDP 26760 | The [Motion Server](motion-server.md) | While it is on | Everybody |
| UDP 4242 | [Head Tracking](head-tracking.md) | While it is on | Everybody |
| UDP 20777 | [Game Telemetry](game-telemetry.md) | While it is on | Everybody |
| UDP 5300, 20777 and 4444 | A driving game's data for a wheel's [shift lights](wheel.md), for [Vehicle mode](wheel-centering.md) and for a [mouse that steers](mouse-steering.md) with **Centering** at **From Telemetry** or **Lock at Speed** below 100% | While one of the three is in use | Everybody |
| TCP 22 | SSH, a way to log in to the Pi's Linux | If you turned it on in Raspberry Pi Imager | Whoever has the password or the key you gave Imager |

"Everybody" is every device on your network, since the card's system has no firewall. Remote Link, the Web Controller, the Motion Server, Head Tracking and Game Telemetry are off until you turn them on under **Extras**.

Each of these five has a field for its port on its own page there, and so has the address without HTTPS. The other ports are fixed.

The Web Controller asks for no code. Whoever opens its address can pick another profile, and can take the place of your phone while that is away. Turn the Web Controller off when nobody uses it, and keep it off on a network you do not trust.

### The page is not encrypted

PadForge's page uses plain HTTP. Somebody who can read the traffic on your network can read the access code with it. Keep the Pi on a network you trust, and do not open port 8088 to the internet in your router.

After 20 wrong codes within a minute, the page says *Too many tries. Wait a minute.* A browser that is signed in goes on working.

---

## HTTPS for the Web Controller

The Web Controller's address begins with `https://`, because browsers give a phone's motion sensors only to a page with HTTPS.

The Pi makes the certificate for that itself. No browser knows it, so each one warns you the first time. Choose to go on. The Pi keeps the certificate when it restarts and when it is updated, for up to ten years. A new card makes a new one, and the browsers ask again.

Some browsers give you no way past the warning. Open the Web Controller's page, then **More**, and turn on **Also Serve Plain HTTP**. That address has an access code of its own and no phone motion.

Do not give the Web Controller port 8088. PadForge's page is there, and the Web Controller stops with *Port 8088 in use*.

---

## What the Pi asks for on the internet

Your controllers need no internet. PadForge goes out for these:

| What for | Where to | When |
|---|---|---|
| [Updates](updates.md) | GitHub | 20 seconds after the start and every 12 hours, unless you turn **Check for Updates Automatically** off. Also when you press **Check Now**. |
| Debian packages | The servers of Debian and Raspberry Pi | While an update installs |
| [Controller Database](controller-database.md) | GitHub | When you press **Update Now** |
| [Steam configs](../guides/steam-workshop-import.md) and pictures of games | Steam | When you search for one, import one, look for newer ones or have a picture fetched |
| [Twitch Chat](twitch-chat.md) | Twitch | While it is on |
| [Remote Link](../guides/remote-link.md) | Public servers that help two devices find each other | While it is on |

The card's Linux also asks a time server for the time.

PadForge has no account and sends no usage data.

---

## When the Pi drops off the Wi-Fi

The Wi-Fi chip of a Raspberry Pi can stop answering. Controllers and the USB cable go on, but no browser reaches the page. Only a restart of the Pi brings the chip back.

PadForge does that by itself. It waits until the Pi has run for half an hour and nobody has used it for 15 minutes. If the chip stops again soon after, the half hour doubles each time. It does not restart a Pi that is on a network cable. If you do not want to wait, unplug the Pi and plug it in again.

---

## What has been tried

Two Raspberry Pi 400s have joined a network that a phone picked on the setup network, and after a wrong password the setup network came back in about 20 seconds. A Wi-Fi chip stopped answering twice. The second time the Pi restarted itself, and the page was back after 18 minutes. Nobody has tried a network cable with a router, a network that hides its name, one with WPA3, or the Wi-Fi page on a real display.

## Related pages

- [Another network, a lost code](../guides/moving-and-recovery.md): moving the Pi, and every way back to the page.
- [The page](the-page.md): signing in from a phone, a tablet or a second computer.
- [Phone as a controller](../guides/web-controller.md): the Web Controller step by step.
- [Setup Network Internals](../reference/setup-network-internals.md): how the Pi finds, joins and loses a network.

*Last updated for PadForge Embedded 7.0.0.*
