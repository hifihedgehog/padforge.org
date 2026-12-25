# Crosshair

*Your own crosshair in the middle of a PC's game: a cross, a circle, a dot or a picture of yours.*

![A game from a PC on the Pi's display, with a green cross with a black edge in the middle of the picture](../images/crosshair-display.webp)

A crosshair marks the center of the picture of a PC that you play with [Remote Play](remote-play.md), for a game that has none or that hides it. The Pi draws it on [the display at its HDMI port](the-display.md). There can be ten, each with its own look and its own switch.

The PC does not know about it. A recording or a stream that you make on the PC does not have it, and neither does a browser that shows the PC's screen.

---

## The page

On [the page](the-page.md), open **Extras** and then **Crosshair**, in the group **On Screen**. One crosshair is there at first, and it is off.

1. Turn on **Show Crosshair**.
2. Pick a **Style**.
3. Set the size, the color and the outline, and look at the display while you do it.

While the Crosshair page is open in a browser, the display shows the crosshair without a PC's picture too, also over the Pi's own pages and when it went black. At any other time it shows over a PC's picture alone.

![The card Crosshair 1 with the switch Show Crosshair, the preview of a green cross, and the rows from Style down to Thickness](../images/crosshair-page.webp)

Each crosshair has a card. Its head has the number and the status:

| Status | What it means |
|---|---|
| **Running** | The crosshair is on, and so is a display |
| **Stopped** | The crosshair is off, or the engine is stopped |
| **No picture to show** | The **Style** is **Picture**, and no picture is chosen, or the Pi cannot read it |
| **Off its display** | No display is connected, **Use a Display** is [off](the-display.md#leave-the-display-to-something-else), or the offset moves the whole crosshair past the edge |

**Add Crosshair** at the top adds one. **Remove** in a card's head takes one away, and is there while you have more than one. The others keep their numbers, so a macro for crosshair 3 still means the same one. A new crosshair gets the lowest free number.

**Reset All** in a card's head turns the crosshair off and puts every value back. Each row also has a reset of its own.

The switch on the tile under **Extras** turns all crosshairs off. Turned on again, it brings back the ones that were on, or the first one if none was.

---

## Where it goes

| Row | What it does |
|---|---|
| **Show Crosshair** | Shows the crosshair. It is off at first. |
| **Preview** | The crosshair in the display's pixels. One that is too large for the field is drawn smaller. |
| **Style** | **Cross**, **Circle**, **Dot** or **Picture**. The rows under it change with the style. |
| **Display** | Always **This device's own display** |
| **Offset From Center** | **X** and **Y** in pixels, from -4000 to 4000. Right and down are positive. Both start at 0. |

The center is that of the PC's picture, also when the display has black bars beside it. A game that aims at a point above or below the center needs the offset.

---

## How it looks

All sizes are in pixels of the display. On a display with more than 1920 × 1200 pixels they are pixels of a drawing of 1920 × 1080, which the display enlarges.

### Cross

| Row | Range | At first |
|---|---|---|
| **Arm Length** | 0 to 200 | 10 |
| **Thickness** | 1 to 40 | 2 |
| **Gap** | -20 to 200, the space between the center and an arm. Below 0 the arms overlap. | 4 |
| **Center Dot** | A square in the center, as wide as an arm | Off |
| **T Shape** | Leaves out the top arm | Off |

### Circle

| Row | Range | At first |
|---|---|---|
| **Radius** | 2 to 400, from the center to the middle of the line | 12 |
| **Sides** | 3 to 64. At 64 the ring is round. With fewer it is a polygon with a corner at the top. | 64 |
| **Thickness** | 1 to 40 | 2 |
| **Center Dot** | A dot in the center | Off |

### Dot

| Row | Range | At first |
|---|---|---|
| **Size** | 1 to 100, the dot's width | 4 |

### Picture

| Row | What it does |
|---|---|
| **Picture** | **Browse…** takes a picture from the device with the browser, and the Pi keeps a copy. The row has its name, or *No picture chosen*. |
| **Size** | Width and height, 1 to 8000 each. A new picture starts at its own size, and **Picture's Own Size** brings that back. |
| **Keep Proportions** | On at first: width and height change together. Off, the picture stretches to both. |

A picture has to be PNG, JPEG, BMP, GIF, WebP, ICO or TIFF. A transparent part stays transparent. From an icon or a TIFF with several pictures the Pi takes the largest.

If you change the file, choose it again, because the Pi has a copy of the old one.

### Every style

| Row | What it does | At first |
|---|---|---|
| **Color** | Opens a color picker, and takes six hex digits. Not for a picture. | #2EFA2E, a bright green |
| **Opacity** | 0 to 100%, for the crosshair and its outline together | 100% |
| **Outline** | A border around the shape. Not for a picture. | On |
| **Outline Width** | 1 to 10 on every side | 1 |
| **Outline Color** | As **Color** | #000000, black |
| **Rotation** | 0 to 359 degrees, clockwise | 0 |
| **Smooth Edges** | On, the edges are smoothed. Off, each edge lands on whole pixels and stays sharp. | Off |

---

## Limits

- The crosshair hides while the menu or another of the Pi's pages is over the PC's picture.
- What lies past the edge of the PC's picture is cut off.
- The [Magnifier](magnifier.md) enlarges the PC's picture and leaves the crosshair at its size. The crosshair stays above the lens and the spotlight.
- The crosshairs run while the engine runs.

---

## Macros

The macro step **Toggle Crosshair**, in the group **Layers & Overlays**, shows or hides a crosshair. Its row **Crosshair** has **Every Crosshair** and **Crosshair 1** to **Crosshair 10**. With **Every Crosshair**, it turns all off if one is on, and all on if none is.

A macro belongs to a virtual controller on the Pi, so [add one](controller-slots.md) if you have none. [Macros](../guides/macros.md) says how a macro is set up.

---

## Profiles

A [profile](../guides/profiles.md) keeps which crosshairs there are and every value of each. A profile switch shows the ones that profile has on and hides the others.

---

## Imported profiles

reWASD keeps its crosshairs in its own settings and not in a config. The [import](../guides/profile-import.md) turns a button that toggles reWASD's crosshair 1 to 10 into **Toggle Crosshair** for the crosshair of that number, and the command for all of them into **Every Crosshair**. How each crosshair looks does not come along. Set that here.

---

## What has been tried

A Raspberry Pi 400 has drawn one crosshair for ten minutes over the picture of a test program that stood in for a PC, and a macro turned it on and off. Its HDMI port was told that a display is there. Several crosshairs at once and those with a picture have been drawn on a computer only. Nobody has seen a crosshair on a real display yet.

## Related pages

- [Magnifier](magnifier.md): a scope that can follow the crosshair.
- [Overlays](overlays.md#where-they-show): all the things that PadForge draws on the Pi's display, compared.
- [Remote Play](remote-play.md): the picture under the crosshair.

---

*Last updated for PadForge Embedded 7.0.0.*
