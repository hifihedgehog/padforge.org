# PlayStation Move

*Use a Navigation controller on one of the Pi's USB ports, and bring a Move wand to the Pi through a PC.*

The Pi reads a Navigation controller while its cable is in. It does not read a Move wand yet, neither on a cable nor over Bluetooth.

---

## Navigation controller

The Navigation controller is the one-handed companion of the wand, with a stick, a D-pad and a few buttons.

### USB

Plug it into a USB-A port of the Pi with a mini-USB cable. It appears on the [Devices](../features/devices.md) page as **PlayStation Move Navigation Controller**, and it maps like any other gamepad. There is nothing to install.

The Pi reads one Navigation controller at a time. A [DualShock 3](dualshock-3.md) can be plugged in beside it.

### What reports

| Part | What you get |
|---|---|
| Stick | The left stick, and its click as L3 |
| Buttons | Cross, Circle, L1, the PS button and the D-pad |
| Trigger | L2, with its analog travel |

It carries no motion sensors, and its one light stays on. The list of sources in [Mappings](../features/mappings.md) also shows **Axis 6** to **Axis 15**. They are the [pressure-sensitive buttons](dualshock-3.md#pressure-sensitive-buttons) of a DualShock 3, and those of buttons that this controller lacks never move.

A virtual controller takes more than one device. Assign the Navigation controller and a mouse to the same one, and you have a stick for one hand and the aim in the other.

---

## Pairing

The Pi cannot connect either controller over Bluetooth yet. The Linux on it refuses their wireless connection. **Pair a Controller** on the Devices page says so when you pick **PlayStation Move / Navigation** under **Controller Family**, and **Pair** stays dimmed. Nothing is written into the controller, so it stays paired with the console or PC that it knows.

---

## A Move wand through a PC

PadForge on a Windows PC reads the wand over Bluetooth, with its motion sensors, its buttons and its trigger. It can pass the wand on to the Pi over your network.

1. Pair the wand with the PC. PadForge's documentation for Windows has the steps under [PlayStation Move](https://padforge.org/docs/devices/ps-move/).
2. Link the PC and the Pi as in [Remote Link](../guides/remote-link.md).
3. Open **Devices** on the Pi's page. The wand has a row there, and you assign it like a controller that is plugged into the Pi.

A Navigation controller that is paired with the PC gets to the Pi the same way, without a cable.

---

## What has been tried

No Move wand and no Navigation controller has been on a Pi yet, and the Navigation controller has not been tried with a stand-in either. A stand-in is a program that sends what the real controller is documented to send.

---

## Related pages

- [Devices](../features/devices.md): the controller's row, its live inputs and its settings.
- [Remote Link](../guides/remote-link.md): use the controllers of a PC on the Pi.
- [DualShock 3](dualshock-3.md): the other PlayStation 3 controller, which works on its cable too.
- [Gyro](../guides/gyro.md): what to do with a wand's motion once it is on the Pi.

---

*Last updated for PadForge Embedded 7.0.0.*
