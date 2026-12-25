# Connection Overlays

*A line on the Pi's own display when a controller drops out or connects, and a device's connection as a value for macros and screens.*

![A dark line at the bottom center of a PC's picture on the Pi's display. An amber sign stands before the words Xbox Wireless Controller disconnected. Virtual Controller 1 has no device left.](../images/connection-overlays-lost.webp)

When a battery runs empty or a cable comes loose in the middle of a game, a line says so. It shows on [the display at the Pi's HDMI port](the-display.md), over the picture of a PC that you play with [Remote Play](remote-play.md) and over the Pi's own pages. The computer at the USB cable shows no line, because the Pi sends it no picture.

---

## Turn them on

On [the page](the-page.md), open **Extras** and then **Overlays**. Three rows of the card **What Shows** are for devices, and all three are off at first:

| Row | What it says |
|---|---|
| **Device Disconnected Overlay** | A mapped device dropped out |
| **Device Connected Overlay** | A mapped device connected, and which virtual controllers it drives |
| **Unmapped Device Overlay** | A device connected that no virtual controller uses |

A device is mapped when it is assigned to a [virtual controller](controller-slots.md) that exists and is on. If its only virtual controller is turned off, the device counts as unmapped.

If your controllers only play on the PC you watch, the Pi may have no virtual controller at all. The first two rows then have nothing to say. **Unmapped Device Overlay** still tells you when a controller connects, but no line tells you that it dropped out.

The check boxes under **Device Kinds** pick what **Unmapped Device Overlay** speaks of: **Gamepad**, **Joystick**, **Wheel**, **Keyboard**, **Mouse** and **Other**. They are the groups of the [Devices](devices.md) page. The first three are checked at first. With none checked, it names no device. While the row is off, the boxes cannot be changed.

All of these settings, the time under **Duration** too, are saved in the [profile](../guides/profiles.md). [Overlays](overlays.md) has the other rows of the card.

## Duration and Output

**Duration** is how long a line stays, from 1 to 10 seconds. It starts at 2. The line for a device that dropped out stays twice as long.

There is no output to choose. The lines show on the Pi's display alone.

## The lines

These are the lines for a controller with the name *Xbox Wireless Controller*. A line has the name that the Devices page has.

| What happened | The line |
|---|---|
| A mapped device dropped out | *Xbox Wireless Controller disconnected*, with an amber sign |
| It was the last connected device of a virtual controller | *Xbox Wireless Controller disconnected. Virtual Controller 1 has no device left.* |
| A mapped device connected | *Xbox Wireless Controller connected, battery 80%. It drives Virtual Controller 1.*, with a green check |
| A device connected that no virtual controller uses | *Xbox Wireless Controller connected, battery 80%. No virtual controller uses it.*, with the icon of its kind in amber |
| Several dropped out within half a second | *2 devices disconnected*, and their names |
| Several connected within half a second | *2 devices connected*, and for each its name and what it drives |
| A device came back while its line still shows | *Xbox Wireless Controller is back*, with a green check |
| A device dropped out three times within a minute | *Xbox Wireless Controller dropped 3 times in a minute* |

The battery is in the line when the Pi knows its level.

The overlays speak of every device that a person plugs in or pairs. A MIDI device, a Falcon, an analog keyboard and the **Test Controller** of [Plugins](plugins.md) count too. Other rows of the Devices page raise no line: Twitch Chat, voice phrases, Game Telemetry, a phone with the Web Controller, and the controllers of a linked PC. **Unmapped Device Overlay** also leaves out a device that you hid with **Hide from List**.

### When an overlay shows

- A drop is said at once, a short one too.
- While a line shows, it follows the device. It says that the device is back, or that it is gone again, and does not slide in anew.
- After that, a device gets one new line every ten seconds at most. What changes inside that time is said at its end, if it is still so.
- After the line that counts three drops in a minute, that device gets no line for five minutes. Look for a weak battery or a loose cable.
- Whether a device is mapped is read when its line shows. If you assign a controller right after it connected, the line already names its virtual controller.
- Nothing is said when the engine starts or stops, or during a profile switch. After a start, the overlays wait until PadForge has listed the devices, which takes more than five seconds.
- A drop that PadForge causes itself is not said, for example when you turn off the setting that reads a Falcon or an analog keyboard.
- A line about a profile or about the virtual controllers comes first, and a line about a device waits for it. The name of a [shift layer](../guides/shift-layers.md) makes way for a line about a device.

## Where they show

Every line stands at the bottom center of the Pi's display, above the names of the buttons that the Pi's pages have there. A line that is too long ends in an ellipsis. A display that went black shows the line on the black.

If the Overlays page says **PadForge is not on a display now, so no overlay shows.**, connect a display and turn on **Use a Display** under **Extras**, **Remote Play**.

---

## A device's connection as a value

A macro can ask whether a device is connected. It can press **Esc** on your computer when your controller drops out, and so pause the game.

![A macro with Fire set to Custom Expression. The formula is an exclamation mark and the letter a, and the row of the variable a has Device Connection as its source and an Xbox Series X Controller beside it](../images/connection-overlays-value.webp)

1. Open a virtual controller, go to **Macros & Menus**, and open or add a macro.
2. Set **Fire** to **Custom Expression**.
3. Under **Variables**, press **+ Add Variable**. In the new row, pick **Device Connection** in the first list and the device in the second. That one has devices that are not connected too.
4. Write the formula with the letter of that row. If it is `a`, then `a` fires when the device connects and `!a` when it drops out.

The variable is 1 while the device is connected and 0 while it is not. It does not matter whether a virtual controller uses the device.

When the engine starts, such a formula waits until PadForge has listed the devices once. If the device is connected by then, `!a` does not fire. If it is not, `!a` fires once, for example after you switched on the Pi and before you switched on the controller.

These macros also run while no device is connected at all, so a macro for the last controller that drops out works. [Macros](../guides/macros.md) has the rest of the formula.

## Offline devices on a screen

The [Screen Overlay](screen-overlay.md) and the [keyboard screens](keyboard-screens.md) have **Offline Devices** in their list **Show**. It names the mapped devices that are not connected, and says **All connected** when none is missing. The macro step **Keyboard Screen Mode** can switch a screen to it.

---

## What has been tried

A Raspberry Pi 400 whose HDMI port was told that a display is there has drawn the lines for a controller and a keyboard that dropped out and came back, over the picture of a program that stood in for a PC. Nobody has seen them on a real display. The line for an unmapped device and the count of three drops have not come up on a Pi. A device's connection as a value has fired macros there with made-up devices.

## Related pages

- [Overlays](overlays.md): the other lines and the open menu.
- [Settings](settings.md#battery-alerts): a notice before the battery is empty.
- [Devices](devices.md): the names, the groups and **Hide from List**.
- [Macros](../guides/macros.md): what a formula can start.

---

*Last updated for PadForge Embedded 7.0.0.*
