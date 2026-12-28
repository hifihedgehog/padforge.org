# Start from a starter profile

*Thirteen ready-made profiles for kinds of games, for the desktop and for a media player. Save one, load it, and give it your controller.*

![The window Get Profiles on its Starters tab. Each starter has its name, a line about it and the output it drives, Keyboard + Mouse or Gamepad. Desktop is selected, and the buttons at the bottom are Cancel and Save Profile.](../images/starter-profiles-list.webp)

A starter fits a kind of game or a task, and not one title. Saving it adds an ordinary profile that you can edit, rename and delete. To get an untouched copy, save the starter again.

---

## Save one and load it

1. Open **Profiles**. A click on one of the four tiles under **Starter Profiles** adds that profile. **See All** beside them opens **Get Profiles** with all thirteen. Pick one there and click **Save Profile**, or double-click it.
2. The profile that was active stays active, so click **Load** on the card of the new one.
3. A starter brings its virtual controllers and none of your devices. Open **Devices**, pick your controller, and click the virtual controller under **Used By**. PadForge keeps this with the profile, so you do it once.

**Emulation** has two virtual controllers, and they do not fit on the USB cable together until you [change one of them](#emulation-puts-the-hotkeys-on-back). The other twelve have one.

---

## Why they work on any controller

The rows of a starter name controls that every gamepad has, such as the A button and the left stick, and they are set to **(Any Device)**. A DualSense, an Xbox Wireless Controller and a Switch Pro Controller all drive the same profile.

This page uses the names on an Xbox controller. The four face buttons count by their place, so A is the lower one on every controller. Back is Share, Create or Minus elsewhere, Start is Options or Plus, and Guide is the PS button or Home.

### The stick moves the pointer

In the eight profiles for keyboard and mouse, a stick moves the pointer. It is the left stick in **Point and Click** and **Isometric RPG**, and the right one in the others.

The same rows also read the touchpad, as a place on a Windows PC's screen. The Pi has no way to put your computer's pointer at a place, so that line does nothing. Two changes let the touchpad move the pointer as on a laptop:

1. Open the controller's page. In its first section, **Keys & Mouse**, click **List**.
2. Click the name **Mouse X** to open that row. On the line with **Touchpad 1 Pointer X**, pick **Touchpad 1 Finger 1 X** under **Source**.
3. Open the row **Mouse Y**. On the line with **Touchpad 1 Pointer Y**, pick **Touchpad 1 Finger 1 Y**.

The stick goes on working. On a controller with two touchpads, do the same for **Touchpad 2**.

---

## The profiles

### Keyboard and mouse

These drive a keyboard and a mouse, for desktops and for games that take no gamepad.

| Profile | For |
| --- | --- |
| **Desktop** | Using a computer from the couch |
| **WASD and Mouse** | Shooters and action games |
| **Hotbar** | MMOs and other games with many abilities |
| **Point and Click** | Adventure games and other games played with a pointer |
| **Strategy** | RTS, 4X, and city builders |
| **Isometric RPG** | Party RPGs and turn-based tactics |
| **Twin-Stick** | Top-down shooters and roguelites |
| **Media Remote** | Playing and seeking in a player |

RT is the left click and LT the right one. In **Media Remote**, a click of the right stick is the left click instead. In **Hotbar** RB is the left click and LB the right one, and in **Isometric RPG** A is the left click and X the right one. The triggers have another job in these two.

### Gamepad

These pass your controller on as an Xbox controller and add the tuning that the genre needs.

| Profile | For |
| --- | --- |
| **Emulation** | RetroArch and the frontends built on it |
| **Fighting Games** | 2D fighters, on the D-pad alone |
| **Racing** | Calmer steering and finer control near the center |
| **Space Sim** | Flying with both sticks |
| **Gyro Aim** | Motion for fine aim, with the stick still live |

If your computer should see a PlayStation or Nintendo controller, [change the type](../features/controller-slots.md#changing-a-controllers-type) before you assign your own. The tuning moves into your controller's settings when you assign it, and a later change of type sets the deadzones of its sticks and triggers back.

---

## A few worth knowing about

### Desktop leaves X free

On Windows, X opens a keyboard on the screen. The Pi has no such keyboard, so the button does nothing here, and you can map it. To send text to your computer, use a macro with a [**Text Block**](macros.md#text-block).

The left stick scrolls. It scrolls sideways once you pick a mouse with a **Tilt Wheel** at the foot of **Keys & Mouse**, beside **Types Through**. The Windows key is on the upper right paddle, if your controller has one.

### WASD and Mouse steps through the weapons

LB turns the mouse wheel one notch down and RB one notch up, once for each press. Most shooters go to the previous or the next weapon with it.

### Hotbar puts 32 abilities behind two triggers

Hold a trigger, and the D-pad and the face buttons are eight keys. Press it twice and hold it the second time, and they are eight others. The second press has to come within 442 ms of the first. Final Fantasy XIV arranges its Cross Hotbar this way.

| Hold | D-pad up, down, left, right | A, B, X, Y |
| --- | --- | --- |
| LT | 1, 2, 3, 4 | 5, 6, 7, 8 |
| RT | 9, 0, minus, equals | F1, F2, F3, F4 |
| LT, on the second press | F5, F6, F7, F8 | F9, F10, F11, F12 |
| RT, on the second press | 1, 2, 3, 4 on the number pad | 5, 6, 7, 8 on the number pad |

A trigger that opens a layer does nothing else, so the clicks are on the bumpers: RB is the left click and LB the right one. Both also work while you hold a trigger. R is on D-pad left and C on D-pad right, as long as no trigger is held.

### Strategy and Isometric RPG open rings

Hold the button, push the right stick toward a cell, and let go. The ring shows on [the Pi's display](../features/the-display.md). Without a display it works unseen, so here are its keys, from the top and then clockwise:

| Profile | Hold | Keys on the ring |
| --- | --- | --- |
| **Strategy** | RB | 1, 2, 3, 4, 5, 6, 7, 8, 9, 0 |
| **Isometric RPG** | LT | Tab, C, J, M, R, G |
| **Isometric RPG** | RT | 1, 2, 3, 4, 5, 6, 7, 8 |

These buttons do nothing else either. In **Strategy**, Ctrl is the click of the left stick, and RT and LT are the clicks. In **Isometric RPG**, A is the left click and X the right one, D-pad up pauses and Back opens the inventory.

### Fighting Games drops opposite directions

Left and right pressed together send neither, and the same goes for up and down. The D-pad alone moves the character, and the left stick is left out on purpose. LT and RT count as pulled all the way from 35 percent on. The profile has no macros. Tournaments have their own rules about adapters, so read them before you bring one.

### Emulation puts the hotkeys on Back

Hold Back and press a second button. The profile sends the key that RetroArch has for the job from the start:

| Back and | Key | What RetroArch does |
| --- | --- | --- |
| RB, LB | F2, F4 | Saves the state, loads the state |
| D-pad right, D-pad left | F7, F6 | Goes to the next state slot, to the previous one |
| RT | Space | Turns fast-forward on and off |
| LT | R | Rewinds, once **Rewind Support** is on in RetroArch |
| Y | F1 | Opens the menu |
| Start | Escape | Quits after a second press |

A short tap of Back is the console's Select button: let go of it within a quarter of a second. Held longer, Back only opens the hotkeys. A profile that you saved from this starter before 7.1.0 sends no Select. Save the starter again to get it. The left stick also works as the D-pad, for old consoles that had no stick.

![The page of the Emulation profile's Xbox controller. A line at its head says that this controller cannot share the USB cable with the others, and that it can once it is set to PlayStation, DualShock 4 v2 (CUH-ZCT2). The Preset list stands above it.](../images/starter-profiles-cable-note.webp)

The keys come from a second virtual controller of the type **Keyboard + Mouse**, and an Xbox virtual controller shares the USB cable with nothing. One of the two therefore stays off, and its page says so. After you have loaded the profile, change the Xbox one:

1. Click the symbol of the Xbox controller in the sidebar and pick **PlayStation**.
2. Open its page and set **Preset** to **DualShock 4 v2 (CUH-ZCT2)** or **DualSense (PS5)**. The preset it starts with, **DualSense (PS5): Full**, leaves no room for the keyboard.
3. In **Devices**, pick your controller and click both virtual controllers under **Used By**.

If you can do without the hotkeys, turn off the **Keyboard + Mouse** controller instead, and the Xbox one works alone. [Several controllers on one cable](several-controllers.md) has the whole rule.

### Racing and Space Sim soften the sticks

**Racing** keeps small steering movements small and still reaches full lock at the rim. The steering starts at 5 percent, because most racing games ignore the first part of a stick's travel. The brake ignores the first 2 percent of its trigger. Games differ, so take these values as a start. Once your controller is assigned, they stand on its cards in **Sticks & Triggers**, where you can change them.

**Space Sim** softens all four stick axes. A click of the right stick turns on a finer mode with half the output, and the next click turns it off. That click does not reach the game. The game itself decides which axis is roll, yaw or thrust.

### Media Remote sends the real media keys

They are the media keys of a keyboard, so they work in whatever is playing. A is Play/Pause, and a short press of Guide is Stop. LB and RB change the track, and D-pad up and down change the volume. X mutes, and B goes back as in a browser. The left stick and the D-pad send the left and right arrow keys, which seek in most players.

### Gyro Aim engages on the left trigger

Hold LT, and turning the controller moves the right stick along with your thumb. Let go, and the motion rests, so the aim does not drift while you walk. Tilt the front of the controller up to look up.

Hold Back for 800 ms to recenter the gyro. Back also reaches the game as usual. The profile needs a controller with a gyro, and [Motion aiming](gyro.md) has the rest of the settings.

---

## Silencing the pad

Hold Guide and Start together for 600 ms, and the controller sends nothing at all. Hold them again to bring it back. Every starter has this, for the moment when you put the controller down and do not want it to type. The Pi's display shows **Quiet (Nothing Sends)** meanwhile.

Pressed alone, both buttons keep their own work. A controller without a Guide button cannot silence itself. Turn its virtual controller off on the page instead.

---

## What they do not do

They never load by themselves, because the Pi cannot see which game runs on your computer. Give a profile a [controller shortcut](profiles.md#controller-shortcuts) and switch with a press.

They also know no single game. The keys are common ones for the genre, so compare them with the list in your game and change the rows that differ.

---

## What has been tried

Saving starters and loading profiles has run on a Raspberry Pi 400. Nobody has played a game with a starter on the Pi yet.

---

## Related pages

- [Import a Steam config](steam-workshop-import.md): profiles that somebody has published for one game.
- [Import from reWASD, DS4Windows and DSX](profile-import.md): a config that you already have on a PC.
- [Profiles](profiles.md): what a profile holds, and how to switch.
- [Shift Layers](shift-layers.md): what **Hotbar** and **Emulation** are built on.

---

*Last updated for PadForge Embedded 7.1.0.*
