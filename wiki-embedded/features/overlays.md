# Overlays

*Short notes on the Pi's own display while you play: the open menu, the shift layer, the profile, controllers that come and go, and a battery that runs low.*

![A ring menu over a PC's picture on the Pi's display, with one of its cells lit](../images/overlays-ring-menu.webp)

PadForge draws them on [the display at the Pi's HDMI port](the-display.md), over the Pi's own pages and over the picture of a PC that you play with [Remote Play](remote-play.md). The computer at the end of the USB cable shows none of them, because the Pi sends it controllers, keys and mouse movement and no picture. A browser that shows a PC's screen has none either, because that picture comes straight from the PC.

The other things that the Pi draws on its display have pages of their own: the [Screen Overlay](screen-overlay.md), the [Crosshair](crosshair.md), the [Magnifier](magnifier.md) and the [Touch Controller](touch-controller.md). The [Touchpad Overlay](#touchpad-overlay) is at the end of this page. [Where they show](#where-they-show) compares all of them.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-embedded-crosshair-magnifier-menus-poster.jpg"
       aria-label="Video: crosshair, magnifier and menus on the Pi&#x27;s display, with PadForge Embedded 7.0.0">
<source src="/assets/video/padforge-tutorial-embedded-crosshair-magnifier-menus.mp4" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-embedded-crosshair-magnifier-menus.vtt" default>
</video>
<figcaption>The group On Screen under Extras, a crosshair set up on the Pi's page and drawn over the PC's picture, the magnifier, a ring menu, and the name of a layer, shown in PadForge Embedded 7.0.0 in 57 seconds. The program's own page, and the picture it draws for a display. The controllers and the PC are simulated. The narration is a generated voice, with English captions. <a href="/assets/video/padforge-tutorial-embedded-crosshair-magnifier-menus-transcript.txt">Read the transcript</a>.</figcaption>
</figure>

---

## The page

On [the page](the-page.md), open **Extras** and then **Overlays**, in the group **On Screen**.

The switch in the head turns all of them off. Turned on again, it brings back the ones that were on before. The tile under **Extras** has the same switch.

![The What Shows card with a row for each overlay, its switch and its reset, down to the check boxes of Device Kinds](../images/overlays-what-shows.webp)

Under **What Shows**, each overlay has a switch and a reset of its own:

| Row | What shows | At first |
|---|---|---|
| **Menu Overlay** | The ring, the grid or the bar of a [menu](../guides/menus.md) while it is open | On |
| **Shift Layer Flyout** | The name of a [shift layer](../guides/shift-layers.md) that turns on | On |
| **Profile Switch Overlay** | The name of the [profile](../guides/profiles.md) you switched to | On |
| **Controllers On or Off** | That a shortcut or a macro turned the virtual controllers on or off | On |
| **Device Disconnected Overlay** | A controller that dropped out | Off |
| **Device Connected Overlay** | A controller that connected, and the virtual controllers it drives | Off |
| **Unmapped Device Overlay** | A device that connected and that no virtual controller uses | Off |

[Connection Overlays](connection-overlays.md) has the last three: what they say, when they say it, and the check boxes under **Device Kinds**.

An overlay only shows something. With it turned off, the menu, the layer and the rest work as before.

Every setting on this page is saved in the profile, so each game's profile keeps its own.

### Menu Overlay

The menu shows while it is open, and the cell you are on is lit.

Its place, size and opacity belong to the menu. Open the controller's page, go to **Macros & Menus**, pick the menu and open **More**:

| Setting | Range | At first |
|---|---|---|
| **Show Labels** | On or off | On |
| **Screen Position X**, **Screen Position Y** | 0 to 100% of the display. 50 and 50 is the middle. | 50 |
| **Size** | 10 to 400% | 100% |
| **Opacity** | 5 to 100% | 90% |

A menu that would be larger than the display is drawn smaller, so all of it shows.

A cell has its emoji, its picture file or its icon. The pictures of a menu that came from [a Steam configuration](../guides/steam-workshop-import.md) lie in Steam's own folder on a PC. The Pi has no such folder, so those cells show their label alone.

### Shift Layer Flyout

The flyout slides up at the bottom of the display. It has the layer's icon, its name and a dot in its color.

How long it stays is a setting of the layer. In the layer's window, open **More** and pick it under **Flyout**:

| Choice | How long the name shows |
|---|---|
| **While the Layer Is On** | Until the layer changes. A new layer starts with this. |
| **For 2 Seconds** | Two seconds from when the layer turns on |
| **Never** | Not at all, and Base shows none either when this layer ends |

**Base** has the last two choices and starts with **For 2 Seconds**. Its name shows for that long when a layer ends.

### Profile Switch Overlay

It shows the name of a profile that a shortcut, a macro or a phone with [Web Menus](../guides/web-controller.md) switched to. A profile you pick on the page shows none.

The same line then says **Initializing** while the virtual controllers come up and **Forging** once they run. If a virtual controller has no connected device, **One or more controllers offline** follows.

### Controllers On or Off

The line says **Virtual Controllers Enabled** with a green check, or **Virtual Controllers Disabled** with a red mark. It comes when a [shortcut or a macro](../guides/profiles.md) turns all virtual controllers on or off, and not when you do it on the page.

## Duration and Output

**Duration** is how long a line stays, from 1 to 10 seconds. It starts at 2. It counts for profiles, for controllers turned on or off, for devices and for batteries. A device that dropped out and a battery that runs low stay twice as long.

It does not count for a menu, which shows while it is open, and not for the Shift Layer Flyout, which goes by its layer.

There is no output to choose. PadForge on Windows can also send its lines through RivaTuner Statistics Server, a program that draws inside a game on a PC. The Pi draws them on its own display alone.

**Reset All** puts the card back to 2 seconds.

## Battery notices

When a controller's battery runs low or is full, the Pi's display says so in the same place:

- *Xbox Wireless Controller: 15% battery remaining*, with an amber sign, for twice the **Duration**
- *Xbox Wireless Controller: fully charged*, with a green check, for the **Duration**

No row on this page turns these two on or off. **Battery Alerts** under **Settings** does. The low notice is on at first and comes at 15%, and the full one is off. [Battery Alerts](settings.md#battery-alerts) has the threshold, the repeat and a test button.

## Where they show

An overlay needs a display at the Pi's HDMI port, and **Use a Display** has to be on. That switch is under **Extras**, **Remote Play**. While PadForge has no display, the Overlays page says **PadForge is not on a display now, so no overlay shows.**

Every line stands at the bottom center, above the names of the buttons that the Pi's pages have there. A line that is too long for the display ends in an ellipsis. A menu stands where its **Screen Position** says.

A display that [went black](the-display.md) after a time shows them too, on the black.

PadForge on the PC draws its own overlays, and they are part of the picture that the PC streams. If you see something twice, turn it off on one side.

The six extras of the group **On Screen** differ in where they show:

| | Over a PC's picture | On the Pi's own pages | On a display that went black |
|---|---|---|---|
| Overlays | Yes | Yes | Yes |
| [Screen Overlay](screen-overlay.md) | Yes | On the first page, and on all while its page is open in a browser | While its page is open in a browser |
| [Crosshair](crosshair.md) | Yes | While its page is open in a browser | While its page is open in a browser |
| [Magnifier](magnifier.md) | Yes | No | No |
| [Touch Controller](touch-controller.md) | Yes, on a touch screen | No | No |
| [Touchpad Overlay](#touchpad-overlay) | Yes, on a touch screen | No | No |

The menu that you open over a PC's picture is one of the Pi's own pages. While it is open, all but the overlays make way for it.

Where two of them meet, the upper one covers the lower one. From the lowest up, that is the Magnifier, the Screen Overlay, the Crosshair, the Touchpad Overlay, the Touch Controller, a menu and then the lines.

---

## Touchpad Overlay

A touchpad for your fingers, on a touch screen at the Pi. It is for games that use the touchpad of a PlayStation controller.

![The Touchpad Overlay over a PC's picture: a pale surface with a bar at its lower edge and an orange dot under a finger](../images/overlays-touchpad.webp)

It needs a touch screen that is connected to the Pi by HDMI and by USB, and it shows over a PC's picture alone.

1. Open **Extras** and then **Touchpad Overlay**, and turn on **Enable Touchpad Overlay**.
2. Give it to a virtual controller that has a touchpad, such as a PlayStation one. On the Pi, open **Devices**, pick **Touchpad Overlay** and choose the virtual controller under **Used By**. For a game on the PC you watch, do the same in PadForge on that PC, where the overlay is in the list too.

Until a PC's picture is on the display, the card under the head says **Shows once a PC’s picture is on this device’s own display.**

On the touch screen:

| Do this | What happens |
|---|---|
| Slide one or two fingers | They move on the touchpad. An orange and a blue dot show where they are. |
| Tap twice | One click |
| Press the bar at the lower edge | The click stays down until you let go or slide off the bar |
| Drag with three fingers | The overlay moves |
| Drag the lower right corner | The overlay changes its size, from 150 × 80 pixels up |

The card **Look and Place** has two rows:

- **Opacity** is how solid the surface is, from 0 to 100%. It starts at 25%. At 0% its outline and its bar still show.
- **Reset Position** puts the overlay in the middle of the display. It starts there, 500 × 250 pixels large. When it has no place on another display, it goes back to the middle by itself.

A finger beside the overlay is for the PC, if the PC [lets the Pi control it](remote-play.md).

The macro step **Toggle Touchpad Overlay**, in the group **Layers & Overlays**, shows and hides it while you play. A macro belongs to a virtual controller on the Pi, so [add one](controller-slots.md) if you have none.

---

## What has been tried

A Raspberry Pi 400 whose HDMI port was told that a display is there has drawn the ring menu, the shift layer's flyout, the lines for profiles, controllers and devices, the battery notice and the Touchpad Overlay, over the picture of a program that stood in for a PC. Its touch screen was one that Linux makes up. Nobody has seen any of it on a real display or touch screen yet. The grid and the bar of a menu have been drawn on a computer only.

## Related pages

- [Connection Overlays](connection-overlays.md): the lines for devices that come and go.
- [The Display](the-display.md): the Pi's own pages, and when they go black.
- [Remote Play](remote-play.md): the PC's picture under the overlays.
- [Menus](../guides/menus.md) and [Shift Layers](../guides/shift-layers.md): what the first two rows show.

---

*Last updated for PadForge Embedded 7.0.0.*
