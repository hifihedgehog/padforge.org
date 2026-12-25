# Keyboard Screens

*Show the profile, a clock, a stopwatch, a picture or a lightbar's color on the screen of a Logitech G15, G510, G13 or G19, and use the keys beside it as buttons.*

Some Logitech keyboards have a small screen with a row of keys for it. Plug one into a USB port of the Pi and turn on **Drive Keyboard Screens**, and PadForge draws on it. Each screen gets a row of its own on the [Devices](devices.md) page. There you choose what the screen shows, and the keys beside it are the row's buttons. A macro can play pictures on a screen, change what it shows, run a stopwatch and move across a map.

![The window of a Logitech G19's screen, set to Chosen Picture. A preview on the left shows part of a map, and the fields for the pan stand on the right](../images/keyboard-screens-dialog.webp)

Without such a keyboard, a [Screen Overlay](screen-overlay.md) shows the same things on a display at the Pi's HDMI port.

## The screens

| Device | Its screen |
|---|---|
| Logitech G15, G15 v2, G510, G510s, G13, GamePanel and Z-10 speakers | 160 by 43 pixels, black and white |
| Logitech G19 and G19s | 320 by 240 pixels, color |

PadForge draws on them over USB and needs no program from Logitech. The Mad Catz S.T.R.I.K.E. 7 and Logitech Arx Control on a phone work only through their makers' Windows programs, so they need [PadForge on a PC](https://padforge.org/docs/features/keyboard-screens/).

## Turning it on

Open **Settings > Hardware** and turn on **Drive Keyboard Screens** on the **Hardware Support** card. It is off by default.

Each screen then gets its row on the Devices page within a few seconds. While none is plugged in, the line beside the switch says *Keyboard Screens: no screen found*. Turning the switch off takes the rows offline. PadForge does not clear the screen then, so set it to **Off** first if it is to stay empty.

## Each screen's row

The rows are named for the keyboard, such as **Logitech G15 Screen** or **Logitech G19 Screen**. Their type is **Keyboard Screen**, and the list's **Other** filter shows them. The keys you type with are on the keyboard's ordinary row.

![The Devices page with a G15 v2's screen picked. The line under its name says that PadForge draws it directly, the Settings card has the button Monochrome Screen, and Screen Key 1 is lit under Test Inputs](../images/keyboard-screens-row.webp)

Pick the row to see how the screen is doing:

| The row's line | What it means |
|---|---|
| *Monochrome Screen: directly on the G15 v2* | PadForge draws the screen. For a G19 it says *Color Screen: directly on the G19*. |
| *Monochrome Screen: directly on the G15 v2, no lightbar color* | The screen waits for a color. See [Lightbar Color](#lightbar-color). |
| *Monochrome Screen: directly on the G15 v2, no picture chosen* | The screen is set to **Chosen Picture** and has no picture yet. |
| *Color Screen: opening the G19's screen* | The G19 is plugged in, and PadForge could not open its screen yet. It tries again every 5 seconds. |
| *Monochrome Screen: off* | The screen is set to **Off**. |

The button **Monochrome Screen…** or **Color Screen…** on the row's **Settings** card opens the window that sets what this screen shows.

PadForge knows a screen by its USB port. In another port of the Pi the same keyboard is a new row with settings of its own, so leave it where you set it up.

## What a screen shows

| Mode | The screen shows |
|---|---|
| **Off** | Nothing. The keys beside the screen still work. |
| **Profile Name** | The active profile's name |
| **Profile Number** | The active profile's place in the profile list. The Default profile is 0. |
| **Profile Picture** | The active profile's own picture, or its name when it has none |
| **Clock** | The time of day, on a 24-hour clock |
| **Play Time** | Hours and minutes since the active profile was switched to |
| **Chosen Picture** | A picture you choose, at its own size |
| **Stopwatch** | The stopwatch that the [Stopwatch action](#macros) of a macro runs |
| **Lightbar Color** | The color of a DualShock 4's or DualSense's lightbar. This is the default. |
| **Offline Devices** | The names of assigned devices that are not connected, or *All connected* when none is missing |

**Clock** has the time zone of the browser that opened the page last, and until then the one you gave [Raspberry Pi Imager](../start/installation.md#the-settings-imager-offers). The Pi gets the time from the internet, so without a connection the clock can be wrong.

**Play Time** starts over when PadForge's engine starts, and so after every restart of the Pi. The Pi does not see which game runs on your computer, so a game does not start the count.

**Offline Devices** counts the devices assigned to a virtual controller that is turned on.

Text is as large as fits, on as many lines as its words need. Text that is too long for the screen at the smallest size ends in an ellipsis. A black and white screen cuts a picture to pure black and white at half brightness.

### Lightbar Color

The screen takes the color that PadForge sends to a DualShock 4 or DualSense, whatever sets it: the controller's [lighting](lighting.md), a game on your computer or a macro. A black and white screen shows the color as a pattern of dots, with more dots for a darker color.

With two keyboards for two players, assign each screen's row to its player's virtual controller. Each screen then shows its own player's color. A row assigned to several virtual controllers takes the color of the lowest-numbered one that has a lightbar color. A row assigned to none looks through all of them the same way.

Until a color has gone to a lightbar, the screen shows nothing.

### The window

Press **Monochrome Screen…** or **Color Screen…**. The preview at the left shows the whole screen as it will look, and **Show** picks the mode. Nothing changes until you press **Save**.

| Control | Shown with | What it does |
|---|---|---|
| **Choose Picture…** | **Chosen Picture** | Takes a PNG, JPEG, BMP or GIF file of up to 16 MB from the computer or phone that shows the page. PadForge keeps a copy on the Pi. Of an animated GIF it shows the first picture. The reset button takes the picture out again. |
| **Pan** | A chosen picture | **X** and **Y** say which part of a picture larger than the screen you see, in the picture's pixels from its top left corner. They stop at the picture's edges. |
| **Choose Picture for** and the profile's name | **Profile Picture** | Takes a picture for the active profile. Each profile keeps its own, and every screen in this mode shows it. A picture larger than the screen is shrunk to fit. |
| **Remove Profile Picture** | A profile's picture | Takes the picture away from the active profile. |

A chosen picture smaller than the screen sits in the middle. One with a side longer than 2,048 pixels is scaled down to that first. A file that is no picture brings up *That file holds no picture PadForge can read.*, and the picture before it stays.

## The screen keys

| Screen | The row's buttons |
|---|---|
| Black and white | **Screen Key 1** to **Screen Key 4**, the four keys under the screen from left to right, and **Applet Key**, the round key beside it |
| Color | **Screen Left**, **Screen Right**, **Screen Up**, **Screen Down**, **Screen OK**, **Screen Cancel**, **Screen Menu** and **Screen Settings** |

Choose a virtual controller for the row under **Used By**, then [map its buttons](mappings.md) like those of any other device. PadForge holds a button for at least 175 milliseconds, so a quick tap counts.

## Macros

A [macro](../guides/macros.md) has four actions for the screens, in the group **Lightbar & LEDs**. They reach the screens whose rows are assigned to the macro's own virtual controller, so assign a screen's row there first.

| Action | What it does |
|---|---|
| **Show Keyboard Screen** | Plays up to eight pictures on each screen of the chosen kind, shrunk to fit. Then the screen goes back to its mode. **Frame Time** is how long each picture stays, from 100 to 600,000 milliseconds and 1,000 by default. **Repeat Count** is how often the pictures play, from 0 to 1,000 and once by default. With 0 they play until the next **Show Keyboard Screen** or **Keyboard Screen Mode** action. |
| **Keyboard Screen Mode** | Switches each screen of the chosen kind to the mode under **Show**, which stays as the screen's setting |
| **Stopwatch** | **Start or Pause Stopwatch**, or **Reset Stopwatch**, which stops it at zero. There is one stopwatch for all screens. |
| **Pan Keyboard Screen Picture** | Moves each screen that shows a chosen picture larger than itself. **Direction** is right by default. **Step** is 1 to 2,048 pixels of the picture, 16 by default. The screen stops at the picture's edges. Leave **Overlay** at **Every Overlay**, because an action that names one overlay moves only that overlay. |

In the first two, **Screen** picks the kind: **Monochrome Screen**, **Color Screen** or **Screen Overlay**. The last one draws on a [Screen Overlay](screen-overlay.md#macros), whichever virtual controller runs the macro.

## What has been tried

On a Raspberry Pi 400, PadForge has drawn on stand-ins for a G15 v2 and a G19, programs that take pictures and send keys the way the real keyboards are documented to. The pictures arrived whole, the keys pressed their buttons, and the macro actions ran. No real keyboard with a screen has been plugged in yet.

## Related pages

- [Screen Overlay](screen-overlay.md): the same modes on a display at the Pi.
- [Lighting](lighting.md): what sets a lightbar's color.
- [Macros](../guides/macros.md): building and starting a macro.
- [Devices](devices.md): the list, its filters and **Used By**.

*Last updated for PadForge Embedded 7.0.0.*
