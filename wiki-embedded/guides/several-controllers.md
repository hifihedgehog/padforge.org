# Several controllers on one cable

*Two to seven players, or a controller with a keyboard and a mouse: what fits on the Pi's USB cable together, and which preset makes room.*

![Home with four virtual controllers. The cards PlayStation #1 to PlayStation #4 all have a lit flame with the word Forging, and each one names another controller under Driven by](../images/several-controllers-home.webp)

One cable carries up to seven virtual controllers to your computer. How many fit depends on their type and their preset:

| You want | Give each controller | At a time |
|---|---|---|
| Two or three players, each with the sound card of a DualSense | **PlayStation** as it comes, with the preset DualSense (PS5): Full | 3 |
| Two to seven players | **PlayStation** with the preset DualSense (PS5), or **Nintendo** as it comes | 7 |
| A controller, a keyboard and a mouse | **PlayStation** with the preset DualSense (PS5), **Nintendo** or **Extended**, and **Keyboard + Mouse** beside it | 5 controllers and one **Keyboard + Mouse** |
| A controller and music software | One of the same three, and **MIDI** beside it | 6 controllers and one **MIDI** |
| An Xbox controller | **Xbox** | 1, with nothing beside it |

The real controllers can be of any make, and you can mix them. Only the virtual ones have to go together. Give every player the same type and the same preset, because [all of them share one pair of USB numbers](#why-every-player-needs-the-same-preset).

**PlayStation** suits games that know PlayStation controllers and games that you start from Steam. A **Nintendo** controller stays silent until a program that knows it speaks to it, such as Steam or an emulator. For a game that takes only Xbox controllers, [there are two ways](#games-that-take-only-xbox-controllers).

---

## Set up two or more players

1. Connect every player's controller to the Pi, on a cable or over [Bluetooth](bluetooth.md).
2. Do you have a virtual **Xbox** controller already? Click the small symbol beside its number in the sidebar and pick **PlayStation**. An Xbox controller leaves no room for a second one. If you want it back later, save a [profile](profiles.md) first.
3. Click **Add Controller** in the sidebar. Under **Driven By**, pick a player's controller that has no virtual one yet, then click **PlayStation**.
4. Repeat step 3 until every player has one.
5. Open **Home**. When each card reads **Forging**, start the game.

For four players or more, open each controller's page and set **Preset** at the top to DualSense (PS5). That is the same controller without its sound card, and it takes half the room. While only some of them have the new preset, others stay off the cable. All of them join once the last one is changed.

**Nintendo** controllers need no other preset. Seven of them fit as they come.

Each virtual controller has its own mappings, deadzones and macros. [**Copy From…**](../features/controller-slots.md#copy-paste-and-copy-from) brings the mappings and the settings of one controller to another. [The order in the sidebar](../features/controller-slots.md#why-order-matters) can decide who is player 1.

---

## Add a keyboard and a mouse

1. Open the page of your gamepad's virtual controller. If it is a **PlayStation** one, set **Preset** to DualSense (PS5). If it is an **Xbox** one, change its type first.
2. Click **Add Controller**. If **Driven By** is there, pick **Choose Later**. Then click **Keyboard + Mouse**.
3. Open **Devices** and select what will work the keys: the same gamepad, or a keyboard or a mouse that is plugged into the Pi. Click the new controller beside **Used By**.
4. Map the keys and the pointer [on the controller's page](../features/mappings.md#keyboard-and-mouse-rows). The keyboard and the mouse join the cable with the first row that you map.

If you need only a few keys, take a [macro](macros.md) or a [menu](menus.md). The Pi then adds [a keyboard and a mouse of its own](../features/virtual-controllers.md#keys-text-and-the-pointer-from-macros). They take two places too, and they also fit beside one or two DualSense controllers with sound.

An imported profile often has an Xbox controller and a **Keyboard + Mouse** one, which do not fit together. [Make room on the cable](profile-import.md#make-room-on-the-cable) goes through that case.

---

## How much room each preset takes

The Pi's USB port has seven places, on each of the five boards. Add up what you want to use:

| Preset | Places |
|---|---|
| DualSense (PS5), DualSense Edge (PS5), DualShock 4 v2 (CUH-ZCT2), DualShock 4 v1 (CUH-ZCT1), both DualShock 3 presets | 1 |
| Nintendo Switch Pro Controller, Nintendo Switch 2 Pro Controller | 1 |
| **Custom** and nearly every other Extended preset | 1 |
| **MIDI** | 1 |
| **Keyboard + Mouse** | 2, or 1 with **Keyboard Only** or **Mouse Only** |
| Nintendo Switch Joy-Con (L) and (R), DualShock 4 v2 (CUH-ZCT2): Full | 2 |
| Steam Controller (Composite) | 3 |
| DualSense (PS5): Full, DualSense Edge (PS5): Full | 2, and only beside each other |
| The **Xbox** presets, Nintendo Switch 2 Pro Controller: Full, Steam Deck Controller (Composite) | The whole cable |
| Xbox 360 Wireless Controller | More than the cable has, so it never joins |

The two DualSense presets with sound run at a higher USB speed than nearly all other presets, and everything on the cable has to run at the same one. That is why nothing else fits beside them, even with places to spare.

Windows runs an Xbox controller with a driver of its own. That driver takes a whole USB device and not a part of one, so an Xbox controller has the cable to itself. The list **Layout** of an Xbox 360 controller changes nothing about this. Xbox One S Controller (Bluetooth): Full is the one Xbox preset that shares the cable, but your computer takes it for a plain game controller.

### Why every player needs the same preset

A USB device has a vendor ID and a product ID. Steam and many games recognize a PlayStation or a Nintendo controller by these two numbers. Your computer sees the cable as one device with several controllers in it, so there is one pair of numbers for all of them. It is the pair of the first controller.

With the same preset for everybody, the numbers are right for each controller. With a DualSense first and a Switch Pro Controller behind it, a game that goes by the numbers takes the second one for a DualSense too.

A keyboard, a mouse and a MIDI port are recognized by what they do and not by the numbers. PadForge puts them behind the controllers, whichever you add first.

---

## When one does not fit

The new controller stays off the cable, and the others go on as before. Its card on **Home** reads **Virtual controller failed**. Click the card. A yellow line at the top of the controller's page says what would make room.

![The top of a Nintendo controller's page with the state Virtual controller failed. The yellow line below Driven by says: This controller cannot share the USB cable with the others. It can once Virtual Controller 1 is set to DualSense (PS5).](../images/several-controllers-no-room.webp)

The number in the line is the one beside the controller in the sidebar.

| The line ends with | What to do |
|---|---|
| *It can once it is set to DualSense (PS5).* | Set **Preset** on this page to DualSense (PS5). |
| *It can once it is set to PlayStation, DualShock 4 v2 (CUH-ZCT2).* | This controller needs the whole cable, as every Xbox one does. Change its type. |
| *It can once it is set to Xbox 360 Controller (Wired).* | Its preset is Xbox 360 Wireless Controller, which never fits. Set the one that the line names. |
| *It can once Virtual Controller 1 is set to DualSense (PS5).* | Set that preset on controller 1. It loses its sound card. |
| *It can once Virtual Controller 1 is set to PlayStation, DualShock 4 v2 (CUH-ZCT2).* | The controller that the line names needs the whole cable, as every Xbox one does. Change its type. For two players, give both the same type and preset, whichever model the line names. |
| *Turn one of them off to use it.* | No single change helps. With four PlayStation controllers, set DualSense (PS5) on all of them. If there are Xbox controllers, change each one to **PlayStation**. With seven on the cable, one has to go. |

PadForge changes no preset and turns no controller off by itself. A controller that was left out joins without a click as soon as there is room.

Who gets a place:

- A controller that is on the cable stays there, and the one that comes last is left out.
- After a start of the Pi, the controllers whose devices are connected join in the order in which you added them. Within one type, the one further up in the sidebar goes first.
- When a player's controller goes off, its virtual one keeps the place for 60 seconds. After that another one can have it.
- To hand a place over, turn the other controller off. Or drag the one without a place onto one of the same type and preset, and the two change places.

---

## Games that take only Xbox controllers

Many games for Windows look for Xbox controllers and for nothing else. Such a game takes four at most, and the cable carries one. For two players there are two ways:

- Let Steam translate. Use **PlayStation** or **Nintendo** controllers and start the game from Steam. While Steam Input is on for a controller, Steam hands the game an Xbox controller in its place. The switch for each kind of controller is in Steam's settings under Controller. You can add a game from elsewhere to your library in Steam.
- Use PadForge on the PC. If it runs on your Windows PC too, link the two with [Remote Link](remote-link.md). The PC then gets the real controllers over your network, and PadForge creates the virtual ones there, where the limits of the cable do not count. Turn the virtual controllers on the Pi off, or the game counts each press twice.

---

## When a controller joins or leaves

Each time a virtual controller joins the cable or leaves it, your computer reads the whole cable anew. All controllers drop out for about a second and come back. So connect everybody's controller before you start the game.

When a controller's battery is empty, its virtual one leaves after 60 seconds. That interrupts everybody, and so does its return. If you play with friends, set **Inactivity Timeout** to 0. It is in **Settings** under **Input**, on the card **Input Engine**. The virtual controllers then stay until you turn them off.

---

## Hubs and power

The Pi and everything plugged into it take their power from your computer, through the one cable. Use a USB-C port of the computer. A DualSense and an Xbox Series controller each ask for up to 0.5 A on a cable, so a board feeds only one or two of them:

| Board | USB-A sockets | Controllers of 0.5 A that it feeds |
|---|---|---|
| Raspberry Pi 4 Model B | 4 | 2 |
| Raspberry Pi 400 | 3 | 2 |
| Raspberry Pi 5 | 4 | 1 |
| Raspberry Pi 500, 500+ | 3 | 1 |

- A controller over [Bluetooth](bluetooth.md) takes nothing from the sockets. That is the easiest way to more players.
- For more controllers on cables, use a USB hub that has its own power supply. A hub without one takes its power from the Pi and does not help.

With too little power the Pi gets slower, loses a controller or starts again. [USB ports and hubs](../devices/raspberry-pi.md#usb-ports-and-hubs) has the figures behind the table.

---

## What has been tried

A Raspberry Pi 400 has given a laptop with Windows 11 three sets, each on one cable: two PlayStation controllers with sound, two Nintendo controllers, and an Extended controller with a keyboard and a mouse. A program stood in for the real controllers, presses of both pairs came through, and rumble reached the right one of the two. Larger sets, the yellow line and the joining by itself have run only in tests without a real computer on the cable, and nobody has played a game with two players yet. Two Xbox Series controllers on one cable stopped Windows 11 with a blue screen, so PadForge never puts a second one there.

---

## Related pages

- [Controller Slots](../features/controller-slots.md): add, reorder, copy and turn off virtual controllers.
- [Virtual Controllers](../features/virtual-controllers.md): every type and preset, and what comes back from a game.
- [Raspberry Pi Boards](../devices/raspberry-pi.md): ports, power and cables of each board.
- [Profiles](profiles.md): keep one set for playing alone and another for playing with friends.

---

*Last updated for PadForge Embedded 7.0.0.*
