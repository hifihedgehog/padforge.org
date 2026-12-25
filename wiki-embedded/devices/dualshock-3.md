# DualShock 3

*Use a PlayStation 3 controller on one of the Pi's USB ports, with motion, pressure-sensitive buttons, rumble and the player light.*

![The Devices page with a DualShock 3 picked in the list. Its Test Inputs card shows the left stick pushed to the right and the Cross button pressed, which the card calls A](../images/dualshock-3-devices.webp)

A DualShock 3 works on the Pi while its cable is in. It does not work over Bluetooth yet.

---

## USB: plug in and play

Plug the controller into a USB-A port of the Pi with a mini-USB cable. It appears on the [Devices](../features/devices.md) page as **DualShock 3** and maps like any other gamepad. There is nothing to install. The cable changes nothing in the controller, so it stays paired with the console or PC that it knows.

The Pi reads one DualShock 3 at a time. A second one shows up once the first is unplugged. All DualShock 3 controllers share one row, so another one that you plug in takes over the first one's virtual controllers and settings.

---

## Bluetooth

The Pi cannot connect a DualShock 3 over Bluetooth yet. The Linux on it refuses the controller's wireless connection. **Pair a Controller** on the Devices page says so when you pick **Sony DualShock 3** under **Controller Family**, and **Pair** stays dimmed.

To play without the cable, pair the controller with a Windows PC that runs PadForge, and let the PC pass it on to the Pi. PadForge's documentation for Windows has [the pairing](https://padforge.org/docs/devices/dualshock-3/), and [Remote Link](../guides/remote-link.md) has the rest.

---

## What works

| Part | What you get |
|---|---|
| Buttons and sticks | All of them, with the analog travel of L2 and R2. You map them in [Mappings](../features/mappings.md) on the page of the virtual controller. PadForge names them as on an Xbox controller, so Cross is **A** and L1 is **Left Shoulder**. |
| Pressure | Ten buttons report how hard you press them. The list is [below](#pressure-sensitive-buttons). |
| Motion | The gyro and the accelerometer. The gyro senses turning left and right only. |
| Rumble | Both motors. The large one follows the strength. The small one is on or off. |
| Player light | Shows the number of the virtual controller, 1 through 4. Number 5 starts again at the first light. |
| Battery | The Devices page shows 100% once the battery is full. While it charges, the controller reports no level. |

---

## Motion

The motion sensors go through the same steps as those of any other controller: gyro to mouse, gyro to stick, and motion rows in the mappings. The [Gyro](../guides/gyro.md) guide explains the calibration, the sensitivity and when the gyro is live. The [motion server](../features/motion-server.md) sends the motion to emulators.

![The Gyro card of a DualShock 3 on the controller's page, with Calibrate Gyro and the fold Pitch and Roll Simulation](../images/dualshock-3-gyro.webp)

Calibrate the gyro once by hand. On many a DualShock 3 it reads a steady turn while the controller lies still, and the automatic calibration does not accept an offset that large. Put the controller down and press **Calibrate Gyro** on the **Gyro** card, in **Motion & Touch** on the controller's page. The calibration belongs to that one controller, so press the button again after you change to another DualShock 3.

The accelerometer can stand in for the two directions that the gyro lacks. Turn on the switch on the line **Pitch and Roll Simulation** of the same card. PadForge then works out tilting and rolling from the accelerometer. The switch is off by default.

If turning left moves the aim to the right, open **More** on the Gyro card and turn on **Invert Yaw (X)**. That turns around everything you mapped the gyro to. The motion that your computer or an emulator reads follows it only while **Motion Passthrough** on the same card is set to **Tuned**.

---

## Pressure-sensitive buttons

Ten buttons sense how hard you press. Each is a source of its own, so it can drive a trigger, a stick axis, or a button that presses past a certain point. In the list of sources they have plain numbers:

| Source | Button |
|---|---|
| Axis 6 | Cross |
| Axis 7 | Circle |
| Axis 8 | Square |
| Axis 9 | Triangle |
| Axis 10 | L1 |
| Axis 11 | R1 |
| Axis 12 | D-pad Up |
| Axis 13 | D-pad Down |
| Axis 14 | D-pad Left |
| Axis 15 | D-pad Right |

**Record** takes the press of a button and not its pressure, because the press arrives first. Pick the axis from the list instead.

A virtual controller with one of the two DualShock 3 presets has ten [pressure rows](../features/mappings.md#button-pressure). PadForge fills them when you assign a DualShock 3, and **Record** on such a row does take the pressure.

---

## Troubleshooting

| What you see | What to do |
|---|---|
| The controller does not show up. | Try another cable, because many mini-USB cables only charge. Then look whether another DualShock 3 is plugged in, since the Pi reads one at a time. |
| It stops when the cable comes out. | Leave the cable in. The Pi does not read a DualShock 3 over Bluetooth yet. |
| The aim turns by itself. | Put the controller down and press **Calibrate Gyro**. |

---

## What has been tried

No real DualShock 3 has been on a Pi yet. A stand-in, which is a program that sends what the real controller is documented to send, was read on the cable.

---

## Related pages

- [Devices](../features/devices.md): the controller's row, its live inputs and its settings.
- [Gyro](../guides/gyro.md): aim with the DualShock 3's motion sensors.
- [Virtual Controllers](../features/virtual-controllers.md): present a DualShock 3 to your computer, whatever controller you hold.
- [Pair over Bluetooth](../guides/bluetooth.md): the controllers that do pair with the Pi.

---

*Last updated for PadForge Embedded 7.0.0.*
