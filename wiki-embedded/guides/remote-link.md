# Remote Link

*Use the Pi's controllers on a PC that runs PadForge, or a PC's controllers on the Pi, over your network or over the internet. Two Pis can be linked the same way.*

![The Remote Link page under Extras. Gaming PC is connected in the card Paired Devices, with its buttons beside its name. The card Pair Another Device below has the Pi's own code](../images/remote-link-page.webp)

Remote Link connects two PadForges. Each one then has the other's controllers on its **Devices** page and uses them like its own. With a Pi you can do two things:

- Play a game on a PC with a controller that is plugged into the Pi or paired with it. PadForge has to run on that PC.
- Let a controller, a wheel or a keyboard at the PC drive a virtual controller on the Pi, and with it the computer on the Pi's USB cable.

Both work at the same time, and the Pi can be linked with several PCs and Pis at once.

The computer on the USB cable needs none of this. To see the PC's picture as well, go on with [Remote Play](../features/remote-play.md), which uses the same pairing.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-embedded-remote-link-poster.jpg"
       aria-label="Video: link the Pi with your PC, with PadForge Embedded 7.0.0">
<source src="/assets/video/padforge-tutorial-embedded-remote-link.mp4" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-embedded-remote-link.vtt" default>
</video>
<figcaption>Remote Link turned on, the PC picked, the six digits compared, the pairing, and a controller of the other side given to a virtual controller, shown in PadForge Embedded 7.0.0 in 57 seconds. Filmed from the program's own page. The controllers and the PC in it are simulated. The narration is a generated voice, with English captions. <a href="/assets/video/padforge-tutorial-embedded-remote-link-transcript.txt">Read the transcript</a>.</figcaption>
</figure>

---

## What comes back

What the game sends to the virtual controller goes back over the link and plays on the real one:

- Rumble, and the motors in the triggers of an Xbox One or later controller
- The force of a [wheel](../features/wheel.md#over-remote-link) or of a joystick with force feedback
- The adaptive triggers of a DualSense
- The lightbar, the player lights and the light of the Guide or Home button
- Sound for the controller's speaker, and the tones that Switch and Steam controllers play with their motors

If both sides use the same controller, the feedback that comes over the link goes first.

---

## NFC tag taps

An [NFC tag](../features/nfc-tags.md) that you tap on a shared controller or reader can start a macro on the other side.

- Choose the tag as the trigger there. That turns on the controller's reader here.
- **Any NFC Tag** works with no tag registered on either side.
- A Switch controller sends only the number of a tag, and each side numbers its own list. Register the same tags in the same order on both.
- A stand-alone reader sends the names of its tags along. Register them only where it is plugged in.
- A Switch controller reads tags only over Bluetooth.

---

## Set it up

### 1. Turn on Remote Link on each side

On the Pi's page, open **Extras** and then **Remote Link**, in the group **Send It Elsewhere**. Turn on the switch at the top. The line below it says *Listening on 27500* once Remote Link runs, or why it does not. When another device links, the line says so and counts what that device shares. Remote Link runs only while the engine does.

On the PC, do the same in [PadForge](https://padforge.org/docs/start/installation/). If Windows asks whether PadForge may use the network, allow it for private networks.

### 2. Find the other side

On the same network, the two find each other within a few seconds. The PC shows up in the card **Pair Another Device** with its name and its address. On the PC, the Pi shows up under **Pair Another PC** with the name you gave it in Raspberry Pi Imager. Press **Pair** beside it on one of the two.

If the card says *No unpaired devices nearby.*, check that both are on the same network, and that neither is on a guest network. Or open **More**, type the other side's address into **Connect by Address** and press **Pair / Connect**. If it uses another port than this side, add that with a colon, as in `ADDRESS:27600`.

#### Over the internet

A device on another network does not show up by itself the first time. Two codes bring you together:

1. On both sides, press **Copy** beside **This Device's Code**. On a PC it is called **This PC's Code**.
2. Send your code to the other side, for example in a chat.
3. On both sides, open **More** and paste the other side's code into **Connect by Address**.
4. On both sides, press **Pair / Connect** at about the same time.

PadForge first tries to connect the two directly. After 20 seconds it takes the way over a relay, which can need 45 seconds more. You need no VPN, and you open no port in your router.

A code works for 24 hours. PadForge makes a new one six hours before that, so the code on the page is always good for at least six hours. If you kept one from yesterday, copy it again. For an old one PadForge says *The code ran out.*

### 3. Pair with a six-digit code

Both sides now show six digits.

![The window Pair with Another Device? It shows six digits and the identity of the other side, the check boxes Gamepad Only and Allow Remote Assignment Changes, both clear, and the buttons Reject and Pair](../images/remote-link-pair-window.webp)

1. Compare the digits.
2. If they are the same, press **Pair** on both sides. If they are not, press **Reject**, because then something sits between the two.

The two check boxes set what the other side may do here. They are explained under [Gamepad only](#staying-safe-gamepad-only) and [Assign devices](#assign-devices-from-the-other-pc).

The question waits for two minutes. It closes earlier when the other side presses **Reject** or leaves. If the Pi has a display, it is there as well, and the first answer counts. You can also [start at the display](../features/the-display.md#link-a-pc).

You pair two devices once. After that they [connect by themselves](#automatic-reconnect).

If one side says no or does not answer, the other one keeps its yes and lists the device as **Offline**. Press **Revoke** there before you try again. Otherwise only one of the two shows digits the next time.

### 4. Share and assign

Each side shares every input device that it has: controllers, wheels, joysticks, keyboards, mice, NFC readers and the phones on its [Web Controller](web-controller.md). You turn nothing on for a single device, and you can leave none out. A device that you plug in later follows by itself.

The other side has it on its **Devices** page, with the name of the side it comes from, for example *DualSense Wireless Controller (Living Room Pi)*. Click it there, and click a virtual controller under [Used By](../features/devices.md#used-by). Then map it like any other.

The other side gets the controller as it is. Mappings, dead zones and macros that you set up on the Pi do not count on the PC.

Three kinds of devices are not shared:

- A phone that shows [Web Menus](web-controller.md#web-menus). Its taps belong to the side it is connected to.
- A device that came over Remote Link itself.
- A controller that reached the Pi [over Bluetooth without pairing](bluetooth.md#controllers-that-connect-without-pairing), until you give it to a virtual controller on the Pi. It could be a neighbor's.

!!! warning "Give each controller one way to the PC"
    If the PC is also the computer on the Pi's USB cable, a controller can reach it twice, over the cable and over the link. The game then counts each press twice. Take the controller off the virtual controller on one of the two sides.

---

## Trust and reconnecting

The card **Paired Devices** has a row for each device that you paired. Under the name it says **Connected** or **Offline**. Point at the name to see the device's own name and the fingerprint of its key.

| Button | What it does |
|---|---|
| **Pair / Connect** | Connects now. It is there while the other side is on your network and not connected. |
| **Watch** | Shows the PC's screen in a new tab. This is [Remote Play](../features/remote-play.md). |
| **Assign Shared Devices** | Gives this side's devices to virtual controllers on the other side. It is there while the two are connected. |
| **Rename** | Puts the cursor into the name. Enter saves the new name, and Escape brings the old one back. An empty name becomes the device's own again. |
| **Revoke** | Ends the pairing and the connection at once. |

**Revoke All** at the top of the card ends every pairing.

The other side does not learn of it. It keeps you in its list and can call again, and then six digits come up here. So press **Revoke** there too.

### Assign devices from the other PC

You can choose from the side with the controller what it drives on the other one. The other side has to allow that first.

1. On the side with the virtual controllers, find the other one under **Paired Devices** and turn on **Allow Remote Assignment Changes**. It is off at first. On a PC the card is called **Paired PCs**.
2. On the side with the controller, press **Assign Shared Devices** in the row of the other one.
3. Pick a device under **Shared from This Device**.
4. Check each virtual controller that it should drive. To take it off one, clear that check box.

![The window Devices Shared with Gaming PC. One controller is picked under Shared from This Device, and one of the two virtual controllers on Gaming PC is checked](../images/remote-link-assign.webp)

The window names the profile that is active on the other side, and the change belongs to that profile.

The switch allows no more than this. Nobody can add a virtual controller, change a mapping or load another profile through it. If the other side has set you to **Gamepad Only**, its **Keyboard + Mouse** and **MIDI** controllers cannot be checked. When the switch is turned off later, the assignments stay.

If the window says that the other device did not answer, the change may still have arrived. Press **Refresh** to see.

### Automatic reconnect

Paired devices connect by themselves, on the same network within a few seconds. Over the internet, each side looks for the other about once a minute, and you need no new code.

If this side should not call the others, turn off **Auto-Reconnect** under **More**. They can still call this one.

When a connection breaks, held buttons are let go after three seconds, and the other side's controllers go offline after 15. They stay assigned and work again when the connection is back.

A device is known by its key and not by its name, so you can rename either side at any time.

---

## Staying safe: gamepad-only

A paired device drives what you assign its controllers to. That can be a **Keyboard + Mouse** controller, or a macro that types. On the Pi, those keys go to the computer on the USB cable.

If you do not fully control the other side, check **Gamepad Only** in the window with the six digits. The row of that device then says *gamepad only*, and its controllers are limited here:

- A **Keyboard + Mouse** controller that one of them drives sends nothing.
- A macro that one of them starts leaves out its keys, its mouse and its scrolling. So does every other macro of the same virtual controller, and every macro of one that they drive. Other steps still run.
- A tap of an NFC tag still starts its macro, with the same limits.
- A **MIDI** controller still plays.

You choose this only while you pair. To change it, press **Revoke** on both sides and pair again.

---

## Identity protection

The other side knows this one by a key, its identity. Under **More**, **Pairing Identity** sets how the key is kept. Your pairings stay when you change it.

| Choice | How the key is kept | When it fits |
|---|---|---|
| **Secure: This Device Only** | Locked for this Pi alone | Nearly always. This is the default. |
| **Portable: Password Protected** | Locked with a password that you set | You want to take the settings file to another machine, pairings included |
| **Portable: No Password** | Not locked | The same, when it does not matter who gets the file |

!!! warning "With a password, Remote Link waits for you at every start"
    With **Portable: Password Protected**, PadForge asks for the password each time it starts, on the first page that somebody opens. Until then Remote Link is off. Do not choose it for a Pi that has to work as soon as it gets power.

The identity is in the settings folder on the card, so the pairings go along when you put the card into another Pi. After you write a new card you pair again, unless you [take the old settings along](moving-and-recovery.md#a-new-card-with-the-old-settings).

Never run two devices with the same identity at once. They do not find each other, and a third device keeps a connection to only one of them.

---

## Network

| What | Details |
|---|---|
| Finding each other | A short message to the whole network on UDP port 27501, every two seconds. It has the device's name, its port and the fingerprint of its key. This port is fixed. |
| The connection | TCP and UDP on port 27500. **Remote Link Port** under **More** takes any port from 1024 to 65535, and the arrow beside it brings 27500 back. |
| Firewall | The Pi's system has none. On the PC, allow PadForge. In rules for single ports, open UDP 27501 and both TCP and UDP 27500. |
| Router | Nothing to open. |

A controller's state goes to the other side 125 times a second. The USB cable carries up to 1,000 a second, so it is the better way to a computer that is close to the Pi.

### How the internet path works

As soon as Remote Link is on, the Pi asks public servers of Google, Cloudflare and Nextcloud for its address on the internet. Its code holds that address, the one on its own network and a part of its key's fingerprint. When both sides press **Pair / Connect**, each one sends to the other, and that opens both routers for the answers.

The two find each other in the public directory of the BitTorrent network. After the pairing, each side keeps its current address there, encrypted for the other one. That is how a Pi that you take to another place finds your PC again without a code.

If there is no direct way, the link goes through a free public relay under `relay.n0.iroh.link`. The relay cannot read what it passes on. It adds delay, and the picture of Remote Play on the Pi's display never goes through it.

Remote Link has no switch for the internet alone, and no password for it. While it is on, it uses these servers. The six digits decide who gets in.

One of two warnings can stand under your code:

| Warning | What to do |
|---|---|
| *Couldn't find this device's public address* | The network blocks what PadForge needs, or the Pi has no internet. PadForge goes on asking. Once it has an answer, the warning goes away and a new code stands there. |
| *This network can't make direct connections* | The Pi is on a phone's hotspot, or your provider shares one address among many homes. The link then runs through the relay. A VPN such as ZeroTier avoids it. |

---

## How the security works

When two devices pair, they exchange new keys, and each side signs the exchange with the key it keeps for good. The six digits come out of that exchange, so equal digits mean that nobody sits between the two. From then on, each side proves with its key that it is the device you paired, and everything between them is encrypted.

After three questions without a yes, PadForge refuses new ones by itself for 30 seconds, and for longer each time after that. When you press **Pair** on this side, the question always comes.

---

## Limits

- Both sides run PadForge. A PC with an older one can share controllers, and only Remote Play needs PadForge 7. A phone connects with the [Web Controller](web-controller.md) instead.
- Each side shares at most 250 devices, and only those that PadForge reads. A USB drive is not one of them.

## What has been tried

A Raspberry Pi 400 and a Windows 11 PC found each other on a home network, showed the same six digits and shared devices in both directions. A program that sends what an Xbox Series X controller sends moved a virtual controller on the PC from the Pi, and the rumble came back. The link came back without a new question after a restart of PadForge on either side and after breaks in the network of 5 and of 30 seconds. Tag taps, **Gamepad Only** and the way over the internet have run only between two copies of PadForge on one Pi, with stand-ins for the readers and the servers, and nobody has linked two homes yet.

## Related pages

- [Remote Play](../features/remote-play.md): the picture and the sound of the PC, in a browser or on a display at the Pi.
- [The Display](../features/the-display.md#link-a-pc): pair with a controller in your hands and no browser.
- [Network](../features/network.md): every port the Pi has open, and what it asks for on the internet.

*Last updated for PadForge Embedded 7.1.0.*
