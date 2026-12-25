# 3Dconnexion SpaceMouse

*Use a SpaceMouse as a joystick: three directions to push, three to turn, all at once, and its buttons.*

![The Devices page with a SpaceMouse picked in the list. Its Test Inputs card shows six axes, two of them moved, and the row of its buttons](../images/spacemouse-devices.webp)

A SpaceMouse reports itself as a multi-axis controller, a kind of device that games do not look for. PadForge reads the puck and presents it as a joystick with six axes and 32 buttons. Everything that works on a joystick axis works on it: mapping rows, curves, dead zones, macros and profiles.

There is nothing to set up. Plug the puck or its receiver into a USB-A port of the Pi. Within a few seconds it is on the [Devices](../features/devices.md) page, under the name that it gives itself, or as **SpaceMouse** if it gives none.

---

## The axes

| Source | Motion |
|---|---|
| Axis 0 | Slide left and right |
| Axis 1 | Slide away from you and toward you |
| Axis 2 | Pull up and press down |
| Axis 3 | Tilt forward and back (pitch) |
| Axis 4 | Tilt left and right (roll) |
| Axis 5 | Twist (yaw) |

All six move at the same time, so a flight game can take translation and rotation from one hand.

The puck springs back, and every axis returns to exactly zero when you let go. It behaves like an analog stick that centers itself, not like a gyro. You map the axes in [Mappings](../features/mappings.md) and shape them with the usual [dead zones and curves](../features/stick-deadzones.md). PadForge passes each direction on as the puck reports it. If a motion goes the wrong way in your game, invert that axis in its mapping row.

The buttons map like any other buttons. The keys 11, 12, V1, V2, V3, Enter, Delete, Tab and Space of a SpaceMouse Enterprise are **Button 32** to **Button 40**, in this order.

---

## Put it to use

A puck is no gamepad, so nothing is mapped when you assign it to a virtual controller. There are two ways to go on.

To use a few of its motions, open **Mappings** on the controller's page and set the rows you want. A twist can steer, for example, while your other hand stays on the gamepad that is assigned to the same virtual controller.

To give a game the whole puck, let your computer see a joystick of the same shape:

1. Press **Use It** at the puck's row on Devices and pick **Extended** under **More Outputs**.
2. Open **Mappings** on the new controller's page. On the card **Extended Controller**, press **Clone Device 1:1** and then **Clone**.
3. Bind the axes and buttons in the game.

Your computer now has a joystick whose six axes and 32 buttons come from the puck, in the same order.

---

## Supported models

| Generation | Models |
|---|---|
| Current, with 3Dconnexion's own USB ID (256F) | Every model with a puck, among them SpaceMouse Compact, SpaceMouse Wireless, SpaceMouse Pro Wireless, SpaceMouse Enterprise and the Universal Receiver |
| Older, with Logitech's USB ID (046D) | SpaceNavigator, SpaceNavigator for Notebooks, SpaceMouse Pro, SpaceMouse Classic, SpaceMouse Plus XT, SpaceExplorer, SpaceTraveler, SpacePilot, SpacePilot Pro, Spaceball 5000, CadMan, NuLOOQ |

Under 3Dconnexion's own ID, PadForge takes any device that reports itself as a multi-axis controller, so a model that is missing here works too. Under Logitech's ID it takes only the twelve in the table. The CadMouse and 3Dconnexion's keyboards are an ordinary mouse and ordinary keyboards to the Pi.

Older pucks with a serial plug, such as the Magellan and the first Spaceballs, need a USB serial adapter. Add them on Devices with **Pair a Controller** and the family **Serial Controller (COM Port)**.

---

## Alongside 3DxWare

3Dconnexion's own driver on your computer does not see a puck that is plugged into the Pi, because your computer gets the virtual controller and not the puck. A CAD program that works through that driver needs the puck at the computer itself.

---

## What has been tried

No real SpaceMouse has been on a Pi yet. Stand-ins, which are programs that send what the real pucks are documented to send, gave their rows on the page and read right.

---

## Related pages

- [Mappings](../features/mappings.md): choose the axes and invert one.
- [Stick Deadzones](../features/stick-deadzones.md): shape how an axis answers.
- [Virtual Controllers](../features/virtual-controllers.md): the Extended controller and the other kinds.
- [Supported Devices](supported.md): the flight sticks, pedals and serial controllers that the Pi reads.

---

*Last updated for PadForge Embedded 7.0.0.*
