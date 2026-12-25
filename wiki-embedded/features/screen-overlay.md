# Screen Overlay

*A map, a stopwatch, a clock or the controllers that are missing, in a frame of its own on the Pi's display.*

![A game scene from a PC on the Pi's display. A level map stands in the upper right corner and a stopwatch in the lower left one, and both let the game show through](../images/screen-overlay-display.webp)

A Screen Overlay lies over the picture of a PC that you play with [Remote Play](remote-play.md), on [the display at the Pi's HDMI port](the-display.md). It can show everything that a [keyboard screen](keyboard-screens.md) can, and it needs no such keyboard. There can be eight at once, each with its own place, size and content.

The computer at the USB cable shows no overlay, and neither does a browser that shows a PC's screen.

---

## The page

On [the page](the-page.md), open **Extras** and then **Screen Overlay**, in the group **On Screen**. One overlay is there at first, and it is off.

1. Press **Choose What It Shows…**, pick something under **Show** and press **Save**.
2. Turn on **Enable Screen Overlay**.
3. In the drawing of the display, drag the overlay to its place, and its corner to its size.

Choose what it shows first. A new overlay shows the color of a lightbar, which is nothing until a DualShock 4 or a DualSense has one.

![The Screen Overlay page. The card Display has a drawing of the display with two numbered overlays in it. Under it are the cards Overlay 1 and Overlay 2 with a switch, what they show, the opacity, the place and the size](../images/screen-overlay-page.webp)

The card **Display** has the drawing, and its size in pixels in the head. Each overlay is there with its number and what it shows, and one that is off is faint. While no display is connected, or **Use a Display** is [off](the-display.md#leave-the-display-to-something-else), the card says **PadForge is not on a display now, so no overlay shows.** You can place the overlays then too, on a drawing of 1920 × 1080.

Each overlay has a card. Its head has the number and whether the overlay is running. An overlay that runs and has nothing to show says why: **Running, no picture chosen** or **Running, no lightbar color**.

| Control | What it does | At first |
|---|---|---|
| **Enable Screen Overlay** | Shows the overlay | Off |
| **Shows** | Says what the overlay shows. **Choose What It Shows…** opens the window that changes it. | **Lightbar Color** |
| **Opacity** | How solid the overlay is, from 0 to 100%. Less lets the game show through. | 80% |
| **Place on Screen** | The upper left corner in pixels, across and down. **Reset Position** puts the overlay in the middle. | The middle. Each further overlay stands 32 pixels lower and more to the right. |
| **Size** | Width and height in pixels, from 80 × 60 up to the whole display | 320 × 240 |

**Add Overlay** at the top adds one. **Remove** in a card's head takes one away, and is there while you have more than one. The others keep their numbers, so a macro for overlay 3 still means the same one. A new overlay gets the lowest free number.

**Reset All** in a card's head turns the overlay off and puts all of these back, what it shows too.

The switch on the tile under **Extras** turns all overlays off. Turned on again, it brings back the ones that were on, or the first one if none was.

## What an overlay shows

**Choose What It Shows…** opens a window with a preview and the list **Show**. Nothing changes until you press **Save**.

| Show | What is on the display |
|---|---|
| **Off** | Nothing |
| **Profile Name** | The name of the active [profile](../guides/profiles.md) |
| **Profile Number** | The profile's place in the list. The Default profile is 0. |
| **Profile Picture** | The profile's own picture, or its name if it has none. The button that names the profile sets the picture, and **Remove Profile Picture** clears it. |
| **Clock** | The time of day, with 24 hours |
| **Play Time** | Hours and minutes since you switched to the active profile. The Default profile counts from the start of the engine. |
| **Chosen Picture** | A picture of yours, a PNG, JPEG, BMP or GIF. **Choose Picture…** takes it from the device with the browser, and the Pi keeps a copy. |
| **Stopwatch** | The stopwatch that the macro step **Stopwatch** starts, pauses and resets. All overlays and keyboard screens show the same one. |
| **Lightbar Color** | The color that the lightbar of a DualShock 4 or a DualSense has. **Slot** picks the virtual controller, or **Lowest Slot with a Color**. |
| **Offline Devices** | The mapped devices that are not connected, or **All connected**. [Connection Overlays](connection-overlays.md#turn-them-on) says what counts as mapped. |

Text is white on black, as large as the overlay has room for. A picture is scaled until it touches two edges and keeps its shape. Where a PNG is transparent, the game shows. A color fills the overlay.

**Chosen Picture** has a **Zoom**, for a map. It starts at 100%, the whole picture, and goes up to 2000%. Above 100% the overlay shows a part, and **Pan** says which one: the pixels of the picture that lie left of it and above it. A new picture starts at 0 and 0. A picture file can have 16 MB, and one with more than 2048 pixels on a side is reduced to that.

The clock has the time zone of the browser that opened the page last, and until then the one you gave [Raspberry Pi Imager](../start/installation.md#the-settings-imager-offers). After a start it can be wrong until the Pi has asked the internet for the time.

What overlay 3 shows is one setting for all profiles. Only the picture of **Profile Picture** changes with the profile.

---

## Moving and sizing

You place an overlay on the page, in the drawing of the display:

- Drag it to move it. Drag its lower right corner to size it.
- Click it, and the arrow keys move it by 1 pixel, with Shift by 10.

While the Screen Overlay page is open in a browser, each overlay on the display has an orange outline, and an empty one says why it is empty. Both go away when you open another page of PadForge, and within 12 seconds when you close the browser.

PadForge draws at most 1920 × 1200 pixels. On a 4K display it draws 1920 × 1080, the size that the card **Display** says, and the display enlarges that.

On another display an overlay stays where you put it. If nothing of it would be on that display, it goes to the middle, and one that is too large is cut to the display's size.

An overlay shows over a PC's picture and over the first of the Pi's own pages. It makes way for the menu and for every other page. Without a PC's picture [the display goes black after a time](the-display.md), and an overlay goes with it. While the Screen Overlay page is open in a browser, the overlays show over every page and on the black display too.

---

## Macros

A macro on any virtual controller reaches the overlays. In each of these steps the row **Overlay** picks one of them or **Every Overlay**:

| Step | What it does |
|---|---|
| **Toggle Screen Overlay** | Turns the overlay on or off. With **Every Overlay**, it turns all off if one is on, and all on if none is. The step is in the group **Layers & Overlays**. |
| **Show Keyboard Screen** | Plays up to eight pictures in the overlay, one after the other. Then the overlay shows again what it showed before. |
| **Keyboard Screen Mode** | Switches what the overlay shows, and the overlay keeps that |
| **Pan Keyboard Screen Picture** | Moves the part of a zoomed **Chosen Picture**, by 16 pixels at first |

The last three are in the group **Lightbar & LEDs**. In **Show Keyboard Screen** and **Keyboard Screen Mode**, set the row **Screen** to **Screen Overlay** first. In **Show Keyboard Screen**, **Frame Time** is how long each picture stays, from 100 ms to 10 minutes. It starts at 1000 ms. **Repeat Count** says how often they play. At 0 they stay until the next **Show Keyboard Screen** or **Keyboard Screen Mode**.

The step **Stopwatch**, in the same group, has the choices **Start or Pause Stopwatch** and **Reset Stopwatch**.

A macro belongs to a virtual controller on the Pi, so [add one](controller-slots.md) if you have none. [Macros](../guides/macros.md) says how a macro is set up.

---

## Profiles

A [profile](../guides/profiles.md) keeps which overlays there are, and for each one its switch, its opacity, its place and its size. A profile switch puts them on the display and takes the others away.

When the engine stops, the overlays close. The stopwatch keeps its time then, and **Play Time** starts over.

---

## What has been tried

A Raspberry Pi 400 has drawn one overlay with a clock over the picture of a test program that stood in for a PC, and a macro turned it on and off. Its HDMI port was told that a display is there. Everything else that an overlay can show has been drawn on a computer only. Nobody has seen an overlay on a real display yet.

## Related pages

- [Overlays](overlays.md#where-they-show): all the things that PadForge draws on the Pi's display, compared.
- [The Display](the-display.md): the Pi's own pages, and when they go black.
- [Keyboard Screens](keyboard-screens.md): the same contents on the screen of a keyboard.

---

*Last updated for PadForge Embedded 7.0.0.*
