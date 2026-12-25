# Magnifier

*A zoom lens like a sniper scope over a PC's game, the whole picture larger, or a spotlight that darkens everything but a circle.*

![A game from a PC on the Pi's display, with a round lens with a white border in the middle that shows a part of the picture twice as large](../images/magnifier-lens.webp)

The magnifier enlarges the picture of a PC that you play with [Remote Play](remote-play.md), for a game with no scope or iron sights, or darkens it around the point that you aim at. The Pi does that on [the display at its HDMI port](the-display.md), and the game on the PC does not know about it.

The computer at the USB cable shows no magnifier, and neither does a browser that shows a PC's screen.

---

## The page

On [the page](the-page.md), open **Extras** and then **Magnifier**, in the group **On Screen**.

1. Show a PC's picture on the display. The magnifier shows over nothing else, so you cannot set it up on the Pi's own pages.
2. Turn on **Show Magnifier**. It is off at first. The tile under **Extras** has the same switch.
3. Pick a **Mode**.

Until a PC's picture is on the display, the card under the head says **Shows once a PC’s picture is on this device’s own display.**

The card **What It Shows** has the rows that the modes share:

| Row | What it does | At first |
|---|---|---|
| **Mode** | **Lens**, **Full Screen** or **Spotlight** | **Lens** |
| **Center On** | **Display Center**, or **Crosshair** for the [crosshair](crosshair.md) with the lowest number that is on, its offset included. **Pointer** is the display's center too, because the Pi does not know where the PC's mouse pointer is. | **Display Center** |
| **Zoom** | 125 to 1600%. The slider moves in steps of 25, and you can type any whole number between them. A spotlight has no zoom. | 200% |

**Reset All** turns the magnifier off and puts every value back. Each row also has a reset of its own.

![The Magnifier page with its switch turned on, the card What It Shows with Mode, Center On and Zoom, and the card Lens under it](../images/magnifier-page.webp)

---

## Lens

A lens shows the part of the picture around its center larger.

| Row | What it does | At first |
|---|---|---|
| **Shape** | **Circle** or **Rectangle** | **Circle** |
| **Size** | A circle's width, 80 to 2000 pixels | 400 |
| **Width** and **Height** | A rectangle's sides, 80 to 2000 pixels each, in place of **Size**. A rectangle that you turn back into a circle keeps its width. | 400 and 400 |
| **Border** | A line around the lens | On |
| **Border Width** | 1 to 20 pixels | 4 |
| **Border Color** | Opens a color picker, and takes six hex digits | #FFFFFF, white |

These are pixels of the display. On a display with more than 1920 × 1200 pixels they are pixels of a drawing of 1920 × 1080, which the display enlarges.

The edge of a round lens has small steps, because the Pi puts it together from rectangles. Where the border is too narrow to hide them, the lens stands in a black rim that does. Without a border you see the steps.

A lens stays on the PC's picture. Near an edge it moves in, and a circle that is higher than the picture becomes an ellipse.

[Crosshairs](crosshair.md) stay above the lens at their own size, so one in the middle marks the middle of the lens.

---

## Full Screen

**Full Screen** enlarges the whole PC's picture. The point that the magnifier centers on moves to the middle of the display, except near an edge, where the picture stops at the display's edge. Black bars beside the picture fill as it grows.

It has no card of its own.

---

## Spotlight

**Spotlight** darkens the PC's picture except for a circle around the center. It does not zoom.

| Row | What it does | At first |
|---|---|---|
| **Circle Size** | The circle's width, 40 to 2000 pixels | 400 |
| **Darkness** | How dark the rest of the picture gets, 10 to 95% | 60% |

---

## Limits

- The magnifier hides while the menu or another of the Pi's pages is over the PC's picture.
- It enlarges the PC's picture alone. What the Pi draws over it keeps its size.
- A high zoom shows no more detail, because the Pi has only the pixels that the PC sent.
- It runs while the engine runs.

---

## Macros

Two macro steps in the group **Layers & Overlays** reach the magnifier:

| Step | What it does |
|---|---|
| **Toggle Magnifier** | Turns **Show Magnifier** on or off, like the switch on the page |
| **Magnifier (While Held)** | Shows the magnifier while the macro is held, for aiming down sights, and hides it a tenth of a second after the release. It leaves the switch alone: with the switch on, the magnifier stays. |

A macro belongs to a virtual controller on the Pi, so [add one](controller-slots.md) if you have none. [Macros](../guides/macros.md) says how a macro is set up.

---

## Profiles

A [profile](../guides/profiles.md) keeps the magnifier's switch and every value on the page, so each game can have its own scope.

---

## What has been tried

A Raspberry Pi 400 has drawn the round lens for ten minutes over the picture of a test program that stood in for a PC, and after it the square lens, **Full Screen** and **Spotlight**. Its HDMI port was told that a display is there. A lens that follows a crosshair has run on a computer only. Nobody has seen the magnifier on a real display yet.

## Related pages

- [Crosshair](crosshair.md): the mark in the middle of the lens.
- [Overlays](overlays.md#where-they-show): all the things that PadForge draws on the Pi's display, compared.
- [Remote Play](remote-play.md): the picture that the magnifier enlarges.

---

*Last updated for PadForge Embedded 7.0.0.*
