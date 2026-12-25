# Raspberry Pi Boards

*Which boards run PadForge Embedded, what your computer's port has to give them, and which cables and cards they take.*

| Board | USB-A ports | Memory | Card slot |
|---|---|---|---|
| Raspberry Pi 4 Model B | 4 | 1 to 8 GB | On the underside |
| Raspberry Pi 400 | 3 | 4 GB | At the back |
| Raspberry Pi 5 | 4 | 1 to 16 GB | On the underside |
| Raspberry Pi 500 | 3 | 8 GB | At the back |
| Raspberry Pi 500+ | 3 | 16 GB | At the back |

One card is made for all five. [What has been tried](#what-has-been-tried) says which of them it has run on.

The 4 Model B has the same chip as the 400. The 5, 500 and 500+ share a newer one, and [a few things differ on them](#raspberry-pi-5-500-and-500).

Every board has Wi-Fi, Bluetooth, a network port, two micro HDMI ports and a USB-C port. The 400, 500 and 500+ are keyboards with a Raspberry Pi inside. The keyboard of a 400 has a row on **Devices**, so you can map its keys.

Take a board with 2 GB of memory or more. With two controllers PadForge used about 0.4 GB. The card is not made for other boards, such as the Raspberry Pi 3 and the Zero boards.

---

## One cable for power and controllers

The Pi's USB-C port does two jobs. It takes power from your computer, and it carries the virtual controllers to it. So the computer's port has to feed the Pi and everything that you plug into it.

| Board | Supply that Raspberry Pi recommends | What the board alone takes |
|---|---|---|
| 4 Model B | 5 V, 3 A | about 0.6 A |
| 400 | 5 V, 3 A | about 0.8 A |
| 5, 500, 500+ | 5 V, 5 A. A 5 starts on 3 A as well. | about 0.8 A |

| Port on your computer | What it gives |
|---|---|
| USB-C | 3 A, 1.5 A, or only as much as a USB-A port. It depends on the computer. Take the strongest one it has. |
| USB-A | 0.5 A, or 0.9 A on a USB 3 port. The board alone needs about as much. |

With too little power the Pi gets slower, loses a controller or starts again. [The Pi is slow at times](../troubleshooting.md#the-pi-is-slow-at-times) says how to find out and what to do.

Some ports keep their power when the computer is off. Others cut it, and the Pi goes off with the computer.

!!! warning "One power supply at a time"
    Do not connect a second power supply to the Pi while its cable goes to a computer. The current could run back into the computer's port.

---

## USB ports and hubs

The USB-A ports are for your controllers. They share one limit, whichever of them you use:

| Board | All USB-A ports together |
|---|---|
| 4 Model B, 400 | 1.2 A |
| 5, 500, 500+ on a computer's port | 0.6 A |
| 5, 500, 500+ on a supply with 5 V and 5 A | 1.6 A |

A DualSense and an Xbox Series controller each ask for up to 0.5 A on a cable. By these numbers a 4 Model B and a 400 feed two of them, and a 5, 500 or 500+ on a computer's port feeds one.

For more controllers on cables, use a USB hub with a power supply of its own. A hub without one takes its power from the Pi and does not help. Do not take the cheapest one. A badly made hub sends power back into the Pi, and Raspberry Pi advises against that.

A controller over [Bluetooth](../guides/bluetooth.md) takes nothing from the ports.

---

## Cables

| Cable | Which one |
|---|---|
| To your computer | One that carries data, with USB-C at the Pi's end. With a cable that only charges, the Pi runs and your computer sees no controller. |
| To a display | One with a micro HDMI plug at the Pi's end, or an adapter |

The cable to your computer always goes into the Pi's USB-C port. The USB-A ports cannot do this.

The first Raspberry Pi 4 Model B, revision 1.1, gets no power through some USB-C cables. Those are cables for 5 A or for fast data, which have a chip in the plug. Use a plain cable with that board. Raspberry Pi fixed this in revision 1.2.

---

## The card

Take a microSD card of 16 GB or more. A Raspberry Pi needs one with less than 2 TB. [Installation](../start/installation.md#write-the-card) shows how to write it.

A 500+ also has an SSD inside, with Raspberry Pi OS on it. A Raspberry Pi starts from the card while one with a system is in its slot.

You can move the card to another of the five boards. The Pi keeps its name in your network, and your mappings and settings go along. Pair your Bluetooth controllers again there, because each board has a Bluetooth address of its own.

---

## HDMI

The Pi needs no display. If you connect one, it shows [PadForge's own pages](../features/the-display.md) and the screen of [your PC over Remote Play](../features/remote-play.md). Either micro HDMI port works, and one display is on at a time.

---

## Raspberry Pi 5, 500 and 500+

| What differs | What it means for you |
|---|---|
| Power for the USB-A ports | 0.6 A in all on a computer's port. For a second controller, use Bluetooth or a hub with its own power supply. |
| Video | The board decodes HEVC and no H.264. To see a PC on the Pi's display, that PC needs [a graphics card that encodes HEVC](../features/remote-play.md#the-board-and-the-pcs-graphics-card). In a browser it does not matter. |
| Bootloader | With one from before September 23, 2026, some computers see no controller. The card brings a newer one, and the Pi restarts once by itself at its first start. |

On [a system of your own](../start/installation.md#raspberry-pi-os-or-debian) the newer bootloader comes with the package `rpi-eeprom`. If your computer sees no controller there, run `sudo apt update` and `sudo apt install rpi-eeprom` on the Pi. Then restart it twice. The first restart puts the bootloader in place, and the second one uses it.

---

## What has been tried

Two Raspberry Pi 400 have run on the USB-C ports of a laptop. One of them never fell below the Pi's voltage limit. The other did, at starts and when it was busy, and kept running. Nobody has tried the other four boards, a board with 1 GB of memory, a computer's USB-A port or a second power supply beside the cable.

---

## Related pages

- [Installation](../start/installation.md): write the card and connect the Pi.
- [Supported Devices](supported.md): what you can plug into the Pi.
- [Several Controllers on One Cable](../guides/several-controllers.md): how many virtual controllers your computer gets at once.
- [Troubleshooting](../troubleshooting.md): when the Pi or a controller drops out.

---

*Last updated for PadForge Embedded 7.0.0.*
