# Touch Controller

*A pad you build, drawn over a PC's game on a touch screen at the Pi: buttons, sticks, a D-pad, triggers and touch areas, each where you put it.*

![A PC's game on a touch screen at the Pi, with two sticks, a D-pad, face buttons, shoulder buttons and triggers drawn over it, and a small grip at the top](../images/touch-controller-display.webp)

The Touch Controller draws a pad over the picture of a PC that you play with [Remote Play](remote-play.md). To PadForge the pad is one more controller, with a row of its own on [Devices](devices.md).

It needs a touch screen that is connected to the Pi by HDMI and by USB, and **Use a Display** has to be [on](the-display.md#leave-the-display-to-something-else). The computer at the USB cable shows no pad. A browser that shows a PC's screen has [a pad of its own](remote-play.md#the-pad-on-the-picture).

---

## The page

On [the page](the-page.md), open **Extras** and then **Touch Controller**, in the group **On Screen**.

1. On the card **Pads**, press **New Pad** and pick a starter. [Arrange](#arrange) opens with the new pad. Move what you like and press **Done**.
2. Turn on **Show Touch Controller**. It is off at first. The tile under **Extras** has the same switch.
3. [Show the PC's picture](remote-play.md#on-a-display) on the display. The pad lies over it.

For a game on the PC that is all. PadForge on the PC adds [a virtual controller](remote-play.md#what-the-controllers-become) for the pad, as it does for the Pi's other controllers. It does so even when you play with one of those, and the game may then see two players. Turn the switch off when you do not use the pad.

If the Pi also sends controllers to that PC over the USB-C cable, the PC [adds none](remote-play.md#when-no-controller-is-added). Then open **Devices** on the Pi, pick **Touch Controller** and click a virtual controller beside [**Used By**](devices.md#used-by-chips). All pads share that row, so one mapping serves them all.

The card under the head names the pad that shows, or says why none does. Until a PC's picture is on the display, it says **Shows once a PC’s picture is on this device’s own display.**

You can build your pads before the touch screen is there.

---

## Pads

**Pad Shown** picks the pad for the [profile](../guides/profiles.md) in use: **None** or one by name. A pad that you start with **New Pad** is picked when you press **Done**.

Below it, each pad has a line with its picture, in the order of the names. The picture has the shape of your display and follows **Size** and **Labels** on the card [Look](#look). To rename a pad, type over its name, up to 40 characters.

- **Arrange** opens the pad to change it.
- **Duplicate** adds a copy, such as *Racing Pad Copy*.
- **Remove** deletes the pad. If a profile shows it, PadForge names the profiles and asks first.

![The card Pads with Pad Shown at the top and two lines under it. Each has a picture of the pad, its name and the buttons Arrange, Duplicate and Remove](../images/touch-controller-pads.webp)

**New Pad** has four starters:

| Starter | What is on it |
|---|---|
| **Full Gamepad** | Two sticks, a button for the click of each, a D-pad, A, B, X, Y, both shoulder buttons, both triggers, Back, Start and Guide |
| **Racing Pad** | A stick to steer, two triggers to brake and to accelerate, both shoulder buttons, A, B, Back and Start |
| **Handheld Pad** | Four paddles, Guide, Misc 1 and a touch area |
| **Touch Area** | One large touch area |

A pad has five kinds of control:

| Control | How it plays |
|---|---|
| Button | It is down while a finger is on it. **Round** and **Pill** are its shapes. |
| Stick | **Floating**: its base appears where your thumb lands. **Fixed**: it stays where you put it. |
| D-pad | **Eight-Way** has the diagonals. **Four-Way** sends one direction at a time. |
| Trigger | **Slide**: the farther your thumb moves up from where it landed, the farther the trigger is pulled, all the way at the trigger's own height. **Press**: a touch pulls it all the way. |
| Touch area | A touchpad for up to five fingers. A double tap clicks it. [Touchpad](touchpad.md) says what a touchpad can do. |

A pad holds up to 64 controls. It sends one D-pad and one touchpad, so two D-pads on it press the same directions, and two touch areas are one touchpad.

The same pad fits any display. Its sizes follow the display's shorter side. Controls at the left and at the right keep their distance from their edge, and where the two sides would meet, the whole pad gets smaller. A pad can also have a second arrangement for a display that is taller than it is wide. The starters have both.

---

## Arrange

Arrange opens in the browser and draws the Pi's display as large as it fits. Until you are done, the touch screen shows no pad. Without a display, Arrange takes the size of the last one, or 1920 × 1080.

![Arrange in the browser: a Full Gamepad on a grid, with its left stick picked. Above it are Add, Remove, Grid, Pad Name, Auto-Fit, Done and Cancel, and under them Floating, Fixed and Label](../images/touch-controller-arrange.webp)

- Click a control to pick it, and drag it to move it. The round handle at its lower right corner sizes it. A finger works as well as the mouse.
- The small mark with three dots is [the grip](#the-grip). Drag it to where it should stand. It cannot be removed.
- A control stays whole on the display. A stick and a D-pad stay square, and a button that is nearly round becomes round.
- The arrow keys move the picked control by one step of the grid, and with **Shift** they size it. **Delete** removes it. **Page Down** and **Page Up** pick the next and the previous one. While you type a name or a label, these keys work on the text. **Esc** does not cancel.

| Above the pad | What it does |
|---|---|
| **Add** | Adds a control at the free place nearest the middle, and picks it. The list has **Buttons**, **Sticks**, **Triggers**, **D-Pad** and **Touch Area**. |
| **Remove** | Removes the picked control from both arrangements |
| **Grid** | Moves and sizes go in steps, on a grid that runs through the middle. It is on at first. |
| **Pad Name** | The name of the pad |
| **Auto-Fit** | Drops the arrangement for this display and fits the pad from its other one. The button is there while the pad has both. |
| **Done** | Saves the pad. It needs at least one control. |
| **Cancel** | Leaves the pad as it was |

A picked control has its choices there too, such as **Floating** and **Fixed**, and a **Label** of up to 40 characters.

Arrange draws the pad at its own size. **Size** on the card [Look](#look) counts in play.

You can reload the page, and Arrange goes on where it was. When no browser has shown it for 90 seconds, it ends and keeps your changes.

---

## Playing

- Every finger that the touch screen reports can hold a control of its own.
- A control takes a touch a little beside its drawing, and a button stays down while your thumb drifts a little.
- A finger beside the controls is for the PC, if the PC [lets the Pi control it](remote-play.md#let-it-control-this-pc-too). Three fingers that rest there for a second open [the menu](remote-play.md#the-menu-over-the-picture).
- The side of your hand presses nothing, if the touch screen can tell it from a finger.
- Every control is let go when the pad hides, when another pad or another profile comes, and when the engine stops.

### The grip

The small mark at the top in the middle, or where you put it in Arrange, is the grip.

| On the grip | What happens |
|---|---|
| Tap | A menu opens. **Hide** puts the pad away, and **Switch Pad** shows the next one in the order of the names. The menu closes after five seconds. |
| Hold for longer than half a second | The pad is away until you let go |
| Tap while the pad is hidden | The pad comes back. Until then the grip is dimmed. |

---

## Look

| Row | What it does | At first |
|---|---|---|
| **Opacity** | How solid the controls are while you do not press them, from 10 to 100%. A pressed one lights at full strength. | 70% |
| **Fade When Idle** | The seconds without a touch after which the pad fades, up to 600. At 0 it never does. The first touch brings it back and already counts. | 0 |
| **Fade While Another Device Plays** | The pad fades while another device on the same virtual controller on the Pi sends something, once you have not touched the pad for a second. | Off |
| **Size** | 50 to 200% of the pad's own size | 100% |
| **Labels** | **As Written** shows a control's own label, or else its button's name, such as LB or Start. **None** shows none. **Follow Mapping** shows what a button does on its virtual controller on the Pi, so one that is mapped to Cross reads ✕. Sticks and D-pads show only a label of their own. | **As Written** |

---

## Feel

| Row | What it does | At first |
|---|---|---|
| **New Sticks** | **Floating** or **Fixed** for the sticks of a new pad and for those you add. The others keep what they have. | **Floating** |
| **D-Pad** | **Eight-Way** or **Four-Way**, in the same way | **Eight-Way** |
| **Slide Between Buttons** | A thumb that slides from one button onto another lets go of the first and presses the second. | On |
| **Press Sound** | A short click at each press. It plays on the controllers of the same virtual controller that can play sound, or else on [the Pi's own output](controller-audio.md#macro-sounds). | Off |
| **Press Rumble** | A short pulse at each press, on the controllers of the same virtual controller | Off |

Three settings count only while the Touch Controller is on a virtual controller on the Pi: **Follow Mapping**, **Fade While Another Device Plays** and **Press Rumble**. **Press Sound** plays on the Pi's own output without one. If you only play on a PC and want the three, [add a virtual controller](controller-slots.md) on the Pi and put **Touch Controller** on it.

**Reset All** on **Look** and on **Feel** puts that card back to how it was at first.

---

## Limits

- The pad shows over a PC's picture alone. It goes away while the menu or another of the Pi's pages is over the picture.
- A mouse at the Pi does not press it.
- One pad shows at a time.

---

## Macros

Three steps in the group **Layers & Overlays** are for the pad:

| Step | What it does |
|---|---|
| **Toggle Touch Controller** | Turns the Touch Controller on or off |
| **Show Touch Controller Pad** | Shows a pad and turns the Touch Controller on: **Next Pad**, **Previous Pad** or **Pad by Name**. After the last pad comes the first. |
| **Touch Controller (While Held)** | Shows the pad while the macro is held, even if the switch is off |

A macro belongs to a virtual controller on the Pi, so [add one](controller-slots.md) if you have none. [Macros](../guides/macros.md) says how a macro is set up.

---

## Profiles

A [profile](../guides/profiles.md) keeps whether the Touch Controller is on and which pad it shows. The pads themselves, **Look** and **Feel** are the same in every profile.

---

## What has been tried

A Raspberry Pi 400 has drawn a pad over the picture of a test program that stood in for a PC, with two fingers on its stick and its D-pad. Its HDMI port was told that a display is there, and its touch screen was one that Linux made up. The three macro steps ran there too. Nobody has played on a real touch screen yet.

## Related pages

- [Overlays](overlays.md#touchpad-overlay): the Touchpad Overlay, a touchpad alone, and all that PadForge draws on the Pi's display.
- [Remote Play](remote-play.md): the PC's picture under the pad.
- [The Display](the-display.md#with-a-finger): what else a finger does there.
- [Web Controller](../guides/web-controller.md): a pad on your phone.

---

*Last updated for PadForge Embedded 7.0.0.*
