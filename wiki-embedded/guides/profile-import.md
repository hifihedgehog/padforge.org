# Import from reWASD, DS4Windows and DSX

*Turn a config that you already have on a PC into a profile on the Pi, after a preview of what comes across.*

![The window Import Profile for a DS4Windows file. It names the file and the new profile Star Courier. Three tiles count Clean, Partial and Skipped. Under Needs a Look, each skipped or partial line has a box with its reason, and the button Import is at the bottom.](../images/profile-import-preview.webp)

PadForge reads the files that these three programs save. You give the file to the page, a window shows what comes across, and **Import** adds it as a new profile. Nothing changes until then, and the profile that is loaded stays loaded.

Many configs need one more step on the Pi. They bring an Xbox controller and a keyboard with a mouse, and the USB cable has no room for both. [Make room on the cable](#make-room-on-the-cable) says what to pick.

---

## Open a file

The page takes files from the computer or phone that shows it. The easiest way is to open the page on the PC that has the config. [Signing in from another device](../features/the-page.md#signing-in-from-another-device) says how.

| Program | Where its files are |
|---|---|
| reWASD | `%PUBLIC%\Documents\reWASD\Profiles`. Each game has a folder there, with the `.rewasd` files in its folder `Controller`. |
| DS4Windows | `%APPDATA%\DS4Windows\Profiles`, or the folder `Profiles` beside the program. The files end in `.xml`. |
| DSX | `DSX_Savefile\Configuration Files\Controller Profiles` in DSX's own folder, which is `steamapps\common\DSX`. A beta version has a folder of its own in there, with the same folders inside. The files end in `.dsx`. |

Exit DSX from its tray icon before you take a file, so that your last changes are in it. PadForge reads what DSX saves since version 3.1. Profiles of older versions are in another format.

1. On the Pi's page, open **Profiles** and press **Get Profiles**. Open the tab **Import a File**.
2. Press **Import…** and pick the file, or drop the file on the field **Drop a profile file here**.
3. The window **Import Profile** opens and shows [what comes across](#the-preview).

![The window Get Profiles on its tab Import a File. A dashed field says Drop a profile file here and names PadForge, reWASD, DS4Windows and DSX. The buttons at the bottom are Cancel and Import.](../images/profile-import-file-tab.webp)

The field **Drop a profile file here** after the last card of the Profiles page opens the same tab. You can also drop files on the cards. PadForge then takes them one after another.

What kind of file it is, PadForge reads from its contents. If it cannot use a file, the reason stands under the field, or on the message line at the lower left of the page after a drop on the cards:

| Message | When |
|---|---|
| *That file is not a PadForge, reWASD, DS4Windows or DSX profile.* | It is something else, or it is damaged. |
| *That file is not in the reWASD format PadForge reads, schema 3.* | Its `schemaVersion` is not 3. |
| *That file is too large to be a profile.* | It has more than 16 MB. Or it is a reWASD file with more than 64 shifts, more than 5,000 entries in one table or more than four inputs in one combination. |
| *That file declares a document type, which a profile never needs, so PadForge did not read it.* | An `.xml` file with a `DOCTYPE` in it. |

---

## The preview

From the top, the window **Import Profile** has:

- The file, its program and the name of the new profile, such as *Star Courier.rewasd, a reWASD file. It becomes the profile Star Courier.* If a profile has that name already, the new one gets a number.
- Three counts, **Clean**, **Partial** and **Skipped**. The last two are gold when they are above zero.
- **Needs a Look**. Each line that came across with a difference, or not at all, has a box with its source, what it became and the reason. The skipped ones come first.
- **Imported Cleanly**, with all the others.
- A note about what the profile does when it loads and what is left for you to do.

| Count | Meaning |
|---|---|
| **Clean** | PadForge has the same thing, and it came across. |
| **Partial** | It came across with a difference, or it needs one step from you. The reason says which. |
| **Skipped** | It did not come across. The reason says why. |

**Clean** is no promise that it works on the Pi. [What needs the PC](#what-needs-the-pc) lists the parts that need a PC.

The note can say:

| Note | What it means on the Pi |
|---|---|
| *After you load this profile, assign your controller to its slots on the Devices page.* | The profile does not know which controller is yours. Its slots are its virtual controllers. |
| *It assigns All Keyboards (Merged) and All Mice (Merged) to its slots when it loads.* | The config reads a keyboard and a mouse. Plug them [into the Pi](#a-config-for-keyboard-and-mouse). |
| *Its buttons run these when pressed: …* | It names programs and commands such as shutting down. The Pi starts none of them. |
| *It starts this program when it loads: …* | The same. Nothing starts. |
| *This file maps nothing PadForge can use.* | There is nothing to import, and the button **Import** is off. |

---

## Import

Press **Import** to add the profile, or **Cancel** to leave everything as it was. The message line says how it went, such as *Imported “Star Courier”: 10 clean, 0 partial, 1 skipped*.

Then get the profile going, in this order:

1. Press **Load** on its card.
2. The card shows a picture of each virtual controller. If one is an Xbox controller and another is **Keyboard + Mouse**, [make room on the cable](#make-room-on-the-cable) now.
3. Open **Devices**, pick your controller and click each virtual controller of the profile under **Used By**. Your computer gets the buttons and sticks through one and the keys through the other, and both read your controller.

From then on it is a profile like any other. You can [edit it, export it and switch to it](profiles.md).

### What the profile holds

It has one virtual controller for each that the file uses. If it maps anything to a key or to the mouse, a **Keyboard + Mouse** controller comes with it. Keys that only macros press need none beside a gamepad.

| The file sends | You get | Fits beside **Keyboard + Mouse** |
|---|---|---|
| Xbox 360, from any of the three | **Xbox 360 Controller (Wired)** | No |
| Xbox One, from reWASD | **Xbox One S Controller (Bluetooth)** | No |
| DualShock 4, from any of the three | **DualShock 4 v2 (CUH-ZCT2)**, or **DualShock 4 v1 (CUH-ZCT1)** if a DSX profile asks for that one | Yes |
| DualShock 3, from reWASD | **DualShock 3 (SIXAXIS)** | Yes |
| Switch Pro, from reWASD | **Nintendo Switch Pro Controller** | Yes |
| DualSense or DualSense Edge, from DSX | **DualSense (PS5)** or **DualSense Edge (PS5)** | Yes |
| The same with audio, from DSX | **DualSense (PS5): Full** or **DualSense Edge (PS5): Full** | No |

A DS4Windows profile whose virtual controller is turned off brings no gamepad, and neither does a DSX profile in Native Mode.

Three more things come from the file:

- The name of the profile is reWASD's name for the app, or its comment, or the name of the file. DS4Windows profiles have the name of their file, and DSX profiles keep the name they had there.
- The tuning waits in the profile: curves of sticks and triggers, the strength of the motors, the gyro's dead zone, the glide of the touchpad, the colors of the battery light, the player lights, the mute light and the headphone volume. It moves into your controller's settings when you assign it, except where you have changed a setting yourself.
- The games of a reWASD file stay in the profile and do nothing on the Pi, because it does not see which game runs. A [controller shortcut](profiles.md#controller-shortcuts) switches the profile instead.

---

## Make room on the cable

All virtual controllers go to your computer over one USB cable, and an Xbox one shares it with nothing. A profile with an Xbox controller and a **Keyboard + Mouse** one therefore does not work as it comes. For DS4Windows this is the usual case, because its profiles send an Xbox 360 controller and use the touchpad as a mouse.

The one that you assign your controller to first gets the cable, and the other stays off. If that is the Xbox controller, its page says:

> *This controller cannot share the USB cable with the others. It can once it is set to PlayStation, DualShock 4 v2 (CUH-ZCT2).*

If you can do without the keys and the mouse, turn the **Keyboard + Mouse** controller off with a click on its flame on **Home**. The Xbox controller then has the cable to itself.

If you want both, turn the Xbox controller into a PlayStation one. Your game has to know such a controller.

1. In the sidebar, click the symbol of the Xbox controller and pick **PlayStation**.
2. Open its page and set **Preset** to **DualShock 4 v2 (CUH-ZCT2)** or **DualSense (PS5)**. The preset it starts with, **DualSense (PS5): Full**, leaves no room for the keyboard and the mouse.
3. Now assign your controller to both.

Change the type before you assign your controller. The tuning of the file moves into your controller's settings at that moment, and a later change of type sets the deadzones of its sticks and triggers back.

Keys in [macros](macros.md#keys-text-and-mouse-steps) need the cable too. They go out through a keyboard of their own, which finds no room beside an Xbox controller either. If the macros of your config press keys, turn its Xbox controller into a **PlayStation** one. That keyboard fits beside the preset it starts with. You change the preset only if the profile has a **Keyboard + Mouse** controller as well.

[Several controllers on one cable](several-controllers.md) has the whole rule.

---

## What needs the PC

The three programs run on the computer that has the game. The Pi does not, so these parts have nothing to work on. The preview counts reWASD's mouse regions, Absolute Mouse and a shift that gives the keyboard back to Windows as **Skipped** and says why. It counts the others as **Clean** all the same.

| In the file | On the Pi |
|---|---|
| Programs that a button or the profile starts | Nothing starts. In Windows, a shortcut to a program can have a key combination of its own, and a macro on the Pi can press that. |
| reWASD's commands that log off, shut down, restart or put the PC to sleep | Nothing happens. |
| reWASD's command that shows its window | Nothing happens. |
| reWASD's mouse regions | The pointer moves over the whole screen. The preview says *A virtual mouse moves the pointer. It cannot put it in a place or keep it in an area.* |
| The touchpad as Absolute Mouse, from DS4Windows | The pointer stands still. [Three steps](starter-profiles.md#the-stick-moves-the-pointer) let a finger move it as on a laptop. |
| The mute light that follows the PC's microphone, from DSX | It follows a [sound device of the Pi](../features/lighting.md#indicator-leds-dualsense). |

Some settings are not needed. reWASD can hide your controller from games and hold back keys that it maps. Your computer never sees what is plugged into the Pi, so there is nothing to hide.

---

## A config for keyboard and mouse

A reWASD config can turn a keyboard and a mouse into a controller. Plug both into the Pi, not into your computer. The profile takes every keyboard and mouse at the Pi by itself, as **All Keyboards (Merged)** and **All Mice (Merged)**, so there is nothing to click on **Devices**.

On the PC, a key that the config did not map still typed. Here it does nothing, because only what the profile maps goes to your computer. The same is true in a shift that gives the keyboard or the mouse back to Windows: while it is on, they do nothing. The preview says *What is connected to this device reaches the computer only where it is mapped.* If you want to type during a game, leave a second keyboard at the computer. Or give the keys you need [rows of their own](../features/mappings.md#keyboard-and-mouse-rows) on a **Keyboard + Mouse** controller, if the cable has room for it.

A macro whose name starts with *Block* kept a key from Windows. You can delete it.

---

## From reWASD

| In reWASD | In the new profile |
|---|---|
| A key, a button or a direction of a stick | A [row](../features/mappings.md). Media keys, the Windows key, F13 and up, and a stick that goes only part of the way are pressed by a macro. |
| Single, double, triple and long press, start and release | [Macros](macros.md#fire-modes) with **On Press**, **On Double Press**, **On Triple Press**, **On Long Press** and **On Release**, and the times from the file. A single press beside a double one is **On Single Press**, and beside a long one **On Short Press**, so one button keeps all its jobs. |
| Repeat, turbo and toggle | A macro that repeats, **Turbo**, or a key that stays down until the next press |
| Shifts | [Shift layers](shift-layers.md) under the shift's own name, held or toggled as in reWASD. Other jumps are macros with **Switch Layer**. |
| Do Not Inherit | The layer takes nothing from **Base** for these controls. |
| Radial menus | Radial [menus](menus.md) on the layer that opens them. The stick from the file picks a slot, or the right one if it names none, and the slot fires when you let go. A sub-menu is a menu of its own. They show on [the Pi's display](../features/the-display.md). |
| Commands | Virtual controllers on and off, disconnect, gyro on, off and recenter, Win + Print Screen and Alt + F4. The commands for reWASD's crosshairs work the [crosshair on the Pi's display](../features/crosshair.md#imported-profiles). |
| Light bar | A color for each layer, or the patterns rainbow, breath, heartbeat, stroboscope and shimmer |
| Gyro | Gyro mode reads roll and pitch, Tilt mode the lean of the controller. A stick, a mouse or a gyro that drives the gyro of a PlayStation or Nintendo controller drives its motion here too. |
| Use for UDP server | The profile turns the [Motion Server](../features/motion-server.md) on while it is loaded. |
| Zones of a stick | Rows that answer between the edges from the file |

---

## From DS4Windows

| In DS4Windows | In the new profile |
|---|---|
| A control that the file does not name | Sends its own button or axis, as it does in DS4Windows |
| Buttons, keys and macros | Rows, or macros. `HoldMacro` and `RepeatMacro` repeat while the button is held. |
| Extras | Rumble and a light color while the control is held |
| Shift modifiers | One layer for each button that shifts, held. Its name is *Shift* and the button. |
| Special actions | Disconnect Controller comes across by itself. The others need [one more file](#special-actions-of-ds4windows). |
| Gyro | Mouse, Mouse Joystick, Controls, Directional Swipe, and Passthru to a DualShock 4 output |
| Touchpad | Mouse with its click regions, Mouse Joystick, and Passthru to a DualShock 4 output. Trackball mode is the touchpad's **Momentum**. PS and a touch turn the pointer off and on. |
| Light bar | One color, the rainbow, or the battery light |
| Trigger effects | Rigid, Full Click and Pulse as [adaptive trigger](../features/adaptive-triggers.md) effects |
| Two-stage triggers | The soft and the full pull, in the same mode |
| Steering wheel emulation | The lean of the controller on the axis that the file names |
| Rumble boost below 100, idle disconnect | The strength of the motors, and **Idle Disconnect** of your controller |

### Special actions of DS4Windows

DS4Windows keeps its special actions in one file for all profiles, `Actions.xml`, in the folder above `Profiles`. Give the Pi that file first:

1. Import `Actions.xml` like a profile. The page says *PadForge has read the special actions. Now import the profile that uses them.*
2. Import the profile.

You can also pick or drop both files together, and PadForge reads `Actions.xml` first. The Pi keeps the file for the profiles that follow, until it restarts.

Without the file, each special action reads **Skipped**, with *This profile uses a special action from DS4Windows’ Actions.xml* and its name. Disconnect Controller comes across without it.

---

## From DSX

| In DSX | In the new profile |
|---|---|
| Virtual controller | The one that the profile sends, as in the [table above](#what-the-profile-holds) |
| A control without a binding | Sends its own button or axis, unless its stick, motion or touchpad mode is Disabled |
| Inverted sticks, swapped sticks and dead zones | The same. The start and the end of a trigger are its dead zone and its range. |
| Adaptive triggers | Every mode that a DSX profile saves, as an [adaptive trigger](../features/adaptive-triggers.md) effect that a macro holds. Each further preset in the file is a macro without a button. |
| Stick modes | Mouse, scroll, Flick Stick, WASD, arrow keys, keys of your own and the D-pad. In MMO mode a mouse button is down while the stick is pushed. |
| Motion | Motion to the mouse, to a stick, to keys and to buttons. A PlayStation controller keeps the motion that DSX passes through. |
| Touchpad | Passthrough to a PlayStation controller, or the mouse, with Press to Left Click |
| Light bar | Static, breathing, strobe and color cycle at DSX's brightness, and the battery light |
| Player lights and mute light | The same pattern and brightness. The mute light is solid, pulses or is off. |
| Rumble and headset | Rumble off, and the **Headphone Volume** of the controller |
| Passthrough switches | Where DSX leaves the light or the triggers to the game, PadForge does the same. |
| Button Mapping | Keys, mouse buttons, shortcuts, turbo and profile switches on the D-pad. For other buttons the line names what the binding sent, so that you can map it yourself. |

---

## What reads Partial or Skipped

The preview gives each reason in full. The table has those that leave something for you to do. In the reasons, a slot is a virtual controller. On a **Keyboard + Mouse** controller, the section **Mappings** is called **Keys & Mouse**.

| Reason | What to do |
|---|---|
| *No input opens this layer yet. …* | On the controller's page, open **Mappings**. Right-click the layer, or press and hold it with a finger, and pick **Configure Activator…**. |
| *In reWASD, … still reaches Windows because the file maps it without an unmap. …* | If the game needs the key too, give it a row of its own. |
| *reWASD sent this controller to another device through an adapter. …* | Nothing. The Pi is the adapter now. |
| *This file keeps two controllers apart. …* | Each controller that you assign works all the rows. For two players, [add a virtual controller](../features/controller-slots.md#add-a-controller) for the second. |
| *reWASD keeps its crosshairs in its own settings, not in the config. …* | Set up the [crosshair](../features/crosshair.md) under **Extras**. It shows on the Pi's display. |
| *The movement speed or flick did not come across.* | Set the [speed](../features/stick-deadzones.md#mouse-and-scroll-speed) in **Sticks & Triggers**. |
| *PadForge reads Gyro Left and Right from roll and Lean from yaw, reWASD’s default. …* | If left and right answer the wrong movement, swap the two rows. |
| *PadForge reads a touchpad diagonal as two directions at once, …* | Set **D-Pad Mode** to **8-Way** in **Motion & Touch**. |
| *PadForge reads the gyro’s direction past one threshold, …* | Map the gyro in **Mappings**. |
| *An Xbox virtual controller has no motion. …* | [Change its type to PlayStation](#make-room-on-the-cable) and [turn the stick into motion](../features/mappings.md#turn-a-stick-into-motion) there. |
| *A macro cannot press …. A row under Mappings can.* | Add the row in **Mappings**. |
| *These did not come across. Set them under Motion & Touch.* | Set scrolling and tapping of the touchpad there. |
| *Steering wheel emulation did not come across. …* | Map the wheel in **Mappings**. |
| *This profile uses a special action from DS4Windows’ Actions.xml: … Import that file first, then this profile.* | See [Special actions of DS4Windows](#special-actions-of-ds4windows). |
| *DSX gives no unit for this, so PadForge uses its own.* | Try the speed or the strength, and change it on the controller's page. |
| *DSX does not publish which way its motion axes turn. …* | If a direction is the wrong way round, turn on **Invert** for its row. |
| *DSX does not publish how its turbo times each press, …* | Change the **Interval** of the macro if the turbo is too fast or too slow. |
| *No published DSX profile shows a custom key, …* | Check that the right key comes out. |
| *DSX switches to this preset from a shortcut. …* | Give the macro a button in **Macros & Menus**. |
| *DSX stores this as … and does not publish what its numbers stand for.* | The line says what the binding sent. Map it on the right button. |
| *PadForge keeps Master Volume in its app settings, outside any profile.* | Set **Master Volume** on the **Audio** card in **Lights & Sound**. |

*This setting did not come across* and *PadForge has no such setting* stand before the name of a setting that is left behind. Examples are DS4Windows' square stick, mouse acceleration and low-battery flash, and the audio to haptics of DSX.

---

## What has been tried

A reWASD file and a DS4Windows file have been read on a Raspberry Pi 400. No DSX file has been read on a Pi yet, and nobody has played a game with an imported profile there.

---

## Related pages

- [Profiles](profiles.md): the cards, switching with a button, and files of PadForge's own.
- [Several controllers on one cable](several-controllers.md): what fits together.
- [Shift Layers](shift-layers.md), [Macros](macros.md) and [Menus](menus.md): where layers, press types and radial menus land.
- [Import a Steam config](steam-workshop-import.md): the same for configs that other players have published.

---

*Last updated for PadForge Embedded 7.1.0.*
