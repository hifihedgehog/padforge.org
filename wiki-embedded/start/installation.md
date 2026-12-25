# Installation

*Write one microSD card, put it in the Pi and run one USB cable to your computer.*

The card holds everything: Debian Linux, PadForge and the page you set it up on. You install nothing on the computer that gets the controllers.

To keep the system that your Pi already runs, go to [Raspberry Pi OS or Debian](#raspberry-pi-os-or-debian).

---

## What you need

| What | Which |
|---|---|
| A Raspberry Pi | A 4 Model B, 400, 5, 500 or 500+ with 2 GB of memory or more. [Raspberry Pi Boards](../devices/raspberry-pi.md) has the differences. |
| A microSD card | 16 GB or more. Everything on it is erased. |
| A USB cable | One that carries data, with USB-C at the Pi's end. |
| A port for the cable | A USB-C port on your computer. The Pi takes its power from it too. |
| A computer with a card reader | Windows, macOS or Linux. It is needed once, to write the card. |
| A phone, a tablet or a laptop | For the setup over Wi-Fi. A display and a controller at the Pi [do it as well](first-start.md#with-a-display-and-a-controller). |

---

## Write the card

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-embedded-write-the-card-poster.jpg"
       aria-label="Video: write the card, with PadForge Embedded 7.0.0">
<source src="/assets/video/padforge-tutorial-embedded-write-the-card.mp4" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-embedded-write-the-card.vtt" default>
</video>
<figcaption>What you need, the file that opens Raspberry Pi Imager with PadForge Embedded on its list, the board, the card, the settings you may skip, and the writing itself, shown in PadForge Embedded 7.0.0 in 1 minute 8 seconds. Recorded in Raspberry Pi Imager on Windows 11. The narration is a generated voice, with English captions. <a href="/assets/video/padforge-tutorial-embedded-write-the-card-transcript.txt">Read the transcript</a>.</figcaption>
</figure>

1. Install [Raspberry Pi Imager](https://www.raspberrypi.com/software/) on the computer with the card reader. It has to be version 2.0.11 or newer.
2. Download `padforge-embedded.rpi-imager-manifest` from the [latest release](https://github.com/hifihedgehog/PadForge-Embedded/releases/latest). This small file tells Imager where to find PadForge Embedded.
3. Put the microSD card in the card reader.
4. Open the file you downloaded. Imager starts and lists two boards, **Raspberry Pi 5** and **Raspberry Pi 4**.
5. Pick your board and press **Next**. **Raspberry Pi 4** is for the 4 Model B and the 400. **Raspberry Pi 5** is for the 5, the 500 and the 500+.
6. Pick **PadForge Embedded** and press **Next**.
7. Pick your card and press **Next**. Check its name and size first, because Imager erases what you pick.
8. Imager now goes through its settings. Fill in [the ones you want](#the-settings-imager-offers) and go from page to page with **Next**. **Skip customisation** leaves out all of them, also those you have filled in.
9. Press **Write**. Imager asks once more, and you press **I understand, erase and write**.
10. Wait. Imager downloads about 0.6 GB, writes the card and checks it.
11. Take the card out when Imager says **Write complete!**

Imager shows the words on its buttons in capital letters.

If your computer does not open the file with Imager, start Imager yourself. Press **App Options**, then **Edit** beside **Content Repository**. Choose **Use custom file**, find the file with **Browse** and press **Apply & Restart**. Then go on with step 5.

### The settings Imager offers

You need none of them. Imager puts them on the card, and the Pi reads them once, at its first start. A card that has already started takes no new ones.

| Page in Imager | What it is for |
|---|---|
| **Customisation: Choose hostname** | The Pi's name. With the name `living-room-pi`, the page is at `http://living-room-pi.local`. |
| **Customisation: Localisation** | The time zone, and the country for the Pi's Wi-Fi. **Next** works once you have picked a capital city. PadForge does not use the keyboard layout you pick here. |
| **Customisation: Choose username** | An account on the Pi's Linux. PadForge does not need one, and SSH does. |
| **Customisation: Choose Wi-Fi** | The Pi joins this network when it starts, so you do not need its setup network. |
| **Customisation: SSH authentication** | Lets you log in to the Pi's Linux from another computer. It is off unless you turn it on here. |

Choose a user name that Linux does not use for itself. With a name such as `daemon`, `users` or `video` the account is not set up properly, and Imager does not warn you.

### With another card writer

The release also has the image itself, `padforge-embedded.img.zst`, for other programs that write cards. If yours does not take a `.zst` file, unpack it first. A card written this way has none of Imager's settings, so the Pi opens its [setup network](first-start.md#the-setup-network) when it starts.

---

## Connect the Pi

1. Put the card in the Pi's microSD slot. On a 4 Model B and a 5 the slot is on the underside. On the others it is at the back: beside the row of pins on a 400, between the USB ports and the power port on a 500 and 500+.
2. Connect the Pi's USB-C port to the USB-C port of your computer. The Pi starts by itself. Your computer shows no controller yet.
3. Go on with the [First Start](first-start.md).

The Pi's other USB ports are for your controllers. You can plug them in now or later.

---

## Raspberry Pi OS or Debian

PadForge also installs on a system that your Pi already runs. It has to be the 64-bit Raspberry Pi OS based on Debian 13 (trixie), or Debian 13 itself. The installer refuses anything else.

There is no uninstaller. Copy your card first if you may want the old system back, and read [what the installer changes](#what-the-installer-changes).

1. Download the file that starts with `padforge-embedded-` and ends with `-arm64.tar.gz` from the [latest release](https://github.com/hifihedgehog/PadForge-Embedded/releases/latest) to the Pi.
2. Open a terminal in the folder with the file. Unpack it and start the installer:

    ```
    tar xzf padforge-embedded-*-arm64.tar.gz
    cd padforge-embedded-*-arm64
    sudo ./install.sh
    ```

    The installer fetches packages from Debian, so the Pi has to be on the internet.

3. Wait for the line that begins with `install.sh: installed`. The installer's last line names the address of the page.
4. Shut the Pi down with `sudo poweroff`.
5. Take the power supply out of the Pi's USB-C port and connect that port to your computer. The Pi starts again, now as a controller adapter.
6. On a phone or a computer in the same network, open `http://NAME.local`, with the Pi's name in place of `NAME`. If that does not open, try `http://NAME.local:8088`. The page shows its [access code](first-start.md#the-access-code), and you go on from there.

### What the installer changes

| On your system | The change |
|---|---|
| Packages | Packages from Debian come in, a C compiler among them. The installer builds a kernel module for the USB-C port with it. |
| USB-C port | With Raspberry Pi's kernel it becomes the port that faces your computer. Your old file stays in `/boot/firmware` as `config.txt.before-padforge-embedded`. With another kernel the port stays as it was, and you have to put it into device mode yourself. |
| Bootloader | The newest one that your system has goes in, and the Pi no longer looks for Raspberry Pi's network installer when it starts. A Raspberry Pi 5, 500 or 500+ needs that newer bootloader, because some computers cannot use its USB-C port with one from before September 23, 2026. To leave the bootloader alone, start the installer as `sudo ./install.sh --keep-bootloader`. |
| Display | The text login on a display goes away. Without a desktop, PadForge's own pages take its place, so turn on SSH first. A desktop stays. |
| Keyboards | Ctrl+Alt+Delete, the SysRq keys and the power key of a USB or Bluetooth keyboard no longer restart the Pi or shut it down. A keyboard on the Pi is there for PadForge. |
| Controllers and NFC readers | Linux's own drivers for the DualShock 4, the DualSense, Switch and Wii controllers and NFC readers such as the ACR122U stay off, because PadForge reads those devices itself. Other programs on the Pi do without these drivers too. |
| Bluetooth | Its settings come from `/etc/bluetooth/padforge-embedded.conf`. What you set in `main.conf` beside it no longer counts. |
| Network | With NetworkManager, the Pi opens its [setup network](first-start.md#the-setup-network) whenever it has no other, and port 80 leads to the page. Wi-Fi no longer saves power. A connection that you share from the Pi no longer passes traffic on to another network. |
| Processor | It keeps its full speed while PadForge runs. |

[Installer Internals](../reference/installer-internals.md) lists every file. New versions come [from the page](../features/updates.md), the same as on the card.

---

## What has been tried

PadForge Embedded has run on the Raspberry Pi 400, and nobody has tried it on the other four boards. A card with this image was started on a 400 and set up from a phone, with none of Imager's settings filled in. A card whose settings come from Imager has not run yet. The same installer builds the card's image, and it has never run on a Raspberry Pi OS that somebody had been using.

---

## Related pages

- [First Start](first-start.md): put the Pi on your Wi-Fi and open the page.
- [Your First Controller](first-controller.md): from a controller in the Pi to a game.
- [Raspberry Pi Boards](../devices/raspberry-pi.md): power, USB ports and what differs from board to board.
- [Updates](../features/updates.md): newer versions, and what is kept.
- [Troubleshooting](../troubleshooting.md): when the Pi or the page does not come up.

---

*Last updated for PadForge Embedded 7.0.0.*
