# Frequently Asked Questions

*What people ask before they buy the parts and after they plug them in, answered in short, with a link to the full story.*

---

## Before you buy the parts

### What is PadForge Embedded?

It turns a Raspberry Pi into a controller adapter. You plug your controllers into the Pi or pair them with it, and one USB cable carries virtual controllers to your computer. PadForge runs on the Pi, and you set it up on a page in your browser. More: [Start](start/index.md).

### What does it cost?

PadForge Embedded is free, with no subscription, no account and no telemetry. You pay for the Raspberry Pi, a card and a cable. Its source is public under CC BY-NC-SA 4.0, a license that does not allow commercial use.

### Which Raspberry Pi do I need?

A Raspberry Pi 4 Model B, 400, 5, 500 or 500+, with 2 GB of memory or more. One card is made for all five. It has run on the 400, and nobody has tried the other four yet. More: [Raspberry Pi Boards](devices/raspberry-pi.md).

### What else do I need?

A microSD card of 16 GB or more, a computer that can write it, and a cable that carries data from the Pi to a USB-C port of your computer. A phone is handy for the first setup. More: [Installation](start/installation.md).

### Does the Pi need its own power supply?

No. The computer powers it over the same cable that carries the controllers. Do not add a second supply while that cable is in, because its current could run back into the computer's port. A Pi that only shows your PC on a TV, with no computer on the cable, needs the supply made for its board. More: [One cable for power and controllers](devices/raspberry-pi.md#one-cable-for-power-and-controllers).

### Do I need a USB hub?

You need one if you plug in more controllers than the Pi can feed. On a computer's port, a 4 Model B or a 400 feeds two on cables, and a 5, 500 or 500+ feeds one. The hub has to have a power supply of its own. Controllers over Bluetooth need no hub. More: [USB ports and hubs](devices/raspberry-pi.md#usb-ports-and-hubs).

### Do I need a display at the Pi?

No. You set the Pi up from a phone. A display at its HDMI port adds two things: your PC's screen with Remote Play, and pages that you work with a controller. More: [The Display](features/the-display.md).

### Does it work with a Mac or a Linux computer?

Windows 11 has taken every type of virtual controller. Linux has read them in tests, with a Raspberry Pi as the computer. Nobody has tried a Mac, Windows 10 or a Steam Deck. There is nothing of ours to install on any of them. More: [Virtual Controllers](features/virtual-controllers.md#computers-other-than-windows-11).

### Does it work with a PlayStation, an Xbox or a Switch?

Nobody has tried a console. The Xbox consoles and the PlayStation 4 and 5 check that a controller is licensed, and PadForge Embedded has no answer to that check.

### Which one is for me, this or PadForge on my PC?

[PadForge on the PC](https://padforge.org/docs/start/installation/), if you do not mind installing it there. It needs no other hardware, it can draw over a game on the PC's own screen, and it loads a profile together with its game. Take the Pi if you want nothing installed on the computer that runs the game, or if you want to play your PC on a TV. More: [Coming from PadForge on Windows](guides/from-windows.md).

---

## Playing

### Do I install anything on my computer?

No. The computer finds a USB controller and loads the driver it already has. Only Remote Link and Remote Play need PadForge on the PC, and Remote Play needs PadForge 7.

### Does it add delay?

It adds some, and nobody has measured the whole way from a button to the game. On a Raspberry Pi 400, PadForge reads your controllers and updates the virtual ones 1,000 times a second. Your computer hears from an Xbox controller 250 times a second, and from the fastest PlayStation preset up to 1,000 times. More: [How often your computer hears from a controller](features/virtual-controllers.md#how-often-your-computer-hears-from-a-controller).

### Will it get me banned?

Nobody can promise that it will not. No PadForge program runs on the computer unless you put one there, and the computer sees a USB controller. Makers of anti-cheat software set their own rules about adapters and macros and change them without notice. Read the rules of your game first.

### Which controllers can I plug in?

Xbox, PlayStation, Nintendo and Steam controllers, wheels, light guns, keyboards, mice, MIDI keyboards and more, on a cable or over Bluetooth. More: [Supported Devices](devices/supported.md), which also says what the Pi does not read yet.

### How many players can share one Pi?

Up to seven with **Nintendo** controllers, or with **PlayStation** ones set to the preset DualSense (PS5). As they come, PlayStation controllers carry the computer's sound, and three of them fit. An Xbox controller has the cable to itself, so pick another type for two players. More: [Several controllers on one cable](guides/several-controllers.md).

### Can I be a player with my phone?

Yes. Turn on **Web Controller** under **Extras** and open its address on the phone. The phone then is one more controller on the Pi. More: [Phone as a controller](guides/web-controller.md).

### Can macros type and move the mouse?

Yes, beside PlayStation and Nintendo controllers. They type on a keyboard of their own on the cable, and beside an Xbox controller there is no room for it. More: [Macros](guides/macros.md).

### Does the game see my real controller too?

No. The computer sees what the Pi puts on the cable, and nothing that is plugged into the Pi. You do not have to hide anything.

### Can I close the browser while I play?

Yes. PadForge runs on the Pi and needs the page only when you change something. More: [The page](features/the-page.md).

### Does the Pi need Wi-Fi or the internet to play?

No. The controllers go over the cable. The network is for the page, a phone as a controller, Remote Link, Remote Play and updates. More: [Network](features/network.md).

### What happens when I turn the computer off?

If its USB port loses power, the Pi goes off with it, and starts again when the port has power. Your settings are on the card.

---

## Your PC's screen

### Can I play my PC's games on the TV?

Yes, with [PadForge 7](https://padforge.org/docs/start/installation/) on the PC and the Pi at the TV's HDMI port. The PC encodes its screen and sends it with the sound over your home network, and the controllers on the Pi play the game. The picture is 1920x1080 at most. More: [Play your PC on a TV](guides/play-on-a-tv.md).

### Can I watch my PC on a phone or a laptop?

Yes, in a browser. Open **Extras** and then **Remote Play** on the page and press **Watch**. It has buttons for a touch screen as well. More: [Play your PC in a browser](guides/play-in-a-browser.md).

### Does my PC need a certain graphics card?

It does for a display at a Raspberry Pi 5, 500 or 500+. These boards decode HEVC video alone, so the PC's graphics card has to encode that. A 4 Model B and a 400 decode H.264 as well, and so do browsers. More: [Remote Play](features/remote-play.md).

### Can I play from outside my home?

It is made for one home network. Nobody has tried the picture over the internet.

---

## Setting it up

### How do I open the page?

Type `http://NAME.local` in a browser on the same network, with the name you gave the Pi. Without a name from you it is `padforge-embedded-` and the last four characters of the Pi's serial number. More: [First Start](start/first-start.md).

### I lost the access code. What now?

A browser that is signed in shows it in **Settings**, and a display at the Pi shows it too. Without either, a controller on a cable gets it. More: [I lost the access code](troubleshooting.md#i-lost-the-access-code).

### How do I put the Pi on another Wi-Fi?

Start it where the old network is out of reach and wait about three minutes. It then opens its own network, and you pick the new one there on your phone. With a display at the Pi, pick it there under **Wi-Fi**. More: [Another network, a lost code](guides/moving-and-recovery.md).

### Can two people use the page at once?

Yes. A change in one browser shows in the others right away. More: [Several browsers at once](features/the-page.md#several-browsers-at-once).

### Which languages does the page speak?

The 112 languages of PadForge on Windows. All words are translated in 46 of them, and the others show English where a text is missing. More: [Languages](features/the-page.md#languages-and-text-direction).

### Can I keep the Raspberry Pi OS I have?

Yes, if it is the 64-bit version based on Debian 13, or Debian 13 itself. The installer changes the system, and there is no uninstaller. The card is the easier way. More: [Installation](start/installation.md).

---

## Profiles and configs

### Can I bring my profiles from PadForge on my PC?

Yes. Save each one there with **Export…**, and take it in on the Pi's page under **Get Profiles** and **Import a File**. More: [Move your setup to the Pi](guides/from-windows.md#move-your-setup-to-the-pi).

### Can I import from Steam, reWASD, DS4Windows or DSX?

Yes. You see what comes across before you save it. More: [Import a Steam config](guides/steam-workshop-import.md), and [Import from reWASD, DS4Windows and DSX](guides/profile-import.md).

### Can the Pi load a profile when I start a game?

No, because it does not see which game runs. Put your profiles on a shortcut on your controller. More: [Profiles](guides/profiles.md).

### Can I use the Pi together with PadForge on my PC?

Yes. Remote Link sends the controllers on the Pi to PadForge on the PC over your network, and the other way around. Do the mapping on one of the two, or the changes add up. More: [Remote Link](guides/remote-link.md).

---

## Later on

### How do I update it?

The page offers a new version in **Settings** and installs it when you say so. Your settings, profiles and access code stay. More: [Updates](features/updates.md).

### What does it ask for on the internet?

It asks GitHub for new versions, Debian's and Raspberry Pi's servers for packages while it installs one, and a time server for the time. Steam, Twitch and the servers that help Remote Link find a partner are asked only while you use those features. It sends nobody a record of what you do. More: [What the Pi asks for on the internet](features/network.md#what-the-pi-asks-for-on-the-internet).

### How do I switch the Pi off?

Pull the cable. Wait half a minute after your last change, so that it is on the card.

### What do I save before I write the card again?

Export each of your profiles, **Default** among them. Your settings, the paired controllers and the access code are gone afterward, and the Pi makes a new code. Over SSH you can take the settings and the code along too. More: [A new card with the old settings](guides/moving-and-recovery.md#a-new-card-with-the-old-settings).

### Where do I report a fault?

[Troubleshooting](troubleshooting.md#tell-us-about-a-fault) has the steps. Our repository opens for questions and reports on January 18, 2027.

---

## What has been tried

An Xbox Series X controller and a DualSense are the real controllers that have been on a Pi. The other kinds ran with a stand-in, a program that sends what the real controller is documented to send. No more than two virtual controllers at once have run on a real computer's cable. Remote Play and Remote Link ran between a Windows 11 PC and a Raspberry Pi 400 whose HDMI port was told that a 1080p display is there. A real TV, a phone, a game and the way over the internet have not been tried with them yet.

---

## Related pages

- [Installation](start/installation.md): the parts and the card, step by step.
- [Troubleshooting](troubleshooting.md): when something does not work.
- [Coming from PadForge on Windows](guides/from-windows.md): what is different on the Pi.

---

*Last updated for PadForge Embedded 7.0.0.*
