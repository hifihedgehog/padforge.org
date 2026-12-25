# Coming from PadForge on Windows

*Where the window's parts went, how your profiles and themes move, and what stays with PadForge on the PC.*

The Pi runs PadForge's own code. A setting has the name you know and does what it did on Windows, unless this page says otherwise. Three things are different from the start:

- PadForge's window is a page in your browser, and the program runs without it.
- The game runs on another computer. The Pi sees neither its screen nor its programs.
- One USB cable carries every virtual controller, so fewer fit on it than on a PC.

---

## Where the window's parts went

| On Windows | On the Pi |
|---|---|
| PadForge's window | [The page](../features/the-page.md), in any browser on your network. In a new browser you type the [access code](../features/the-page.md#signing-in-from-another-device) once. |
| The sidebar, Search, the active profile, the message line | In the same places on the page |
| Closing the window | Nothing stops. The controllers go on working with no page open. |
| Windows that open and save files | Those of your browser. Files come from the device in front of you, and saved ones go to its downloads. |
| Copy and Paste | Copy goes to your clipboard. Paste takes what was [last copied on the page](../features/the-page.md#copy-paste-and-files). |
| The tray icon and starting at login | Not needed. PadForge starts when the Pi gets power. |
| Opening the folder with the settings or the logs | **Save a Snapshot…** and **Start Recording** in **Settings** hand you a file. |
| Overlays over a game | [A display at the Pi](../features/the-display.md) shows them over the picture of your PC. |
| Battery notices from the tray | A line on the page and a notice on a display at the Pi. **Also Vibrate the Controller** adds a buzz, as on the PC. |

**Settings** has two cards that you do not know. **Access Code** has the address for the next browser. [**Keyboard Layout**](../features/settings.md#keyboard-layout) tells PadForge which layout your computer uses, because the Pi cannot see it.

---

## Move your setup to the Pi

### Profiles

A profile is one file. It holds the virtual controllers, their mappings and tuning, the macros, and the sound and icon packages that these use. A single sound or picture that you picked from your own files does not come along, and neither do your profile shortcuts.

1. In PadForge on the PC, open **Profiles**. Press **More** on a profile's card and pick **Export…**. What you set up without a profile of its own is in the card **Default**.
2. Plug the controllers you play with into the Pi, or [pair them](bluetooth.md). The profile finds a controller by its model and puts it where it was on the PC, also when it connects later for the first time. Keyboards, mice and touchpads you assign yourself.
3. On the Pi's page, open **Profiles** and press **Get Profiles**. Pick **Import a File** and choose the file. You can also drop it onto the cards.
4. Press **Load** on the new card.
5. Open a virtual controller, pick **Picture** under **Mappings** and press a button. If nothing lights up, open the real controller on **Devices** and click the virtual one under **Used By**.

![The window Get Profiles on the tab Import a File, with the place to drop a profile file and the button Import](../images/from-windows-import.webp)

Some of what a profile from a PC can hold does not work on the Pi. It stays in the file, so it works again when the profile is back on a PC.

- More virtual controllers than the cable has room for. The page then says what makes room. [Several controllers on one cable](several-controllers.md) has the rules.
- Mappings that go by a place on the PC's screen, such as Mouse Position. They do nothing until you pick another source. [Mouse Steering](../features/mouse-steering.md#mouse-position) says which.
- Macro steps that need the PC, such as Run Program. They do nothing. [Macros from a PC](macros.md#macros-from-a-pc) names all of them and what to use in their place.
- A menu in the style Keyboard. The Pi does not draw that keyboard, so such a menu never opens.
- A light in the mode Screen Color. **Mode** shows **Off** for it, and it stays dark until you pick another [mode](../features/lighting.md#lightbar-base-modes).
- The list of games that load the profile. On the Pi you [switch it yourself](profiles.md#switch-profiles).

### Themes

On the PC, open **Settings** and pick your theme under **Appearance**. Press **Save a Copy…**. On the Pi's page, press **Add Theme…** at the same place and choose the file. The Pi keeps a copy of its own.

### Settings, controller layouts and NFC tags

The page takes no settings file from a PC, so set the few that matter to you again under **Settings**. If you know SSH, you can [copy the whole file](../reference/settings-and-files.md#from-a-pc). It replaces all that is set up on the Pi.

The rows you added to the **Controller Database** stay behind as well. Each row is written for one system, and the Pi takes only those for Linux. If the Pi shows a controller with numbered buttons, press **Find a Mapping…** or **Guess a Layout** on its **SDL Mapping** card. [Controller Database](../features/controller-database.md) has the steps.

Your NFC tags stay behind too. [Register them](../features/nfc-tags.md#registering-a-tag) on the Pi in the same order. If you tap them on a USB reader, also pick them again in the mappings and macros that use them.

### Back to the PC

It is the same way in the other direction. **Export…** on the Pi's page puts the profile in your browser's downloads, and PadForge on the PC takes it under **Get Profiles**.

---

## What stays with PadForge on the PC

These need the computer the game runs on: its screen, its programs or its Windows. To use them with a controller on the Pi, run PadForge on that computer too and send the controller there over [Remote Link](remote-link.md).

### The computer's screen

| Only on the PC | What the Pi has |
|---|---|
| Overlays, a crosshair, the magnifier and touch controls on the computer's own screen | The same on [a display at the Pi](../features/the-display.md) |
| [On-Screen Keyboard](https://padforge.org/docs/features/on-screen-keyboard/) | A macro that types, with the step **Text Block** |
| [Screen Color](https://padforge.org/docs/features/screen-color/) lighting | The other [light modes](../features/lighting.md) |
| Mouse Position as a source | Mouse Speed, Mouse Motion and Mouse Travel, in [Mouse Steering](../features/mouse-steering.md) |
| Macro steps that put the pointer in one place or hold it there | The step **Nudge Cursor**, which moves it by a distance |
| A touchpad as an absolute pointer | The touchpad's [mouse output](../features/touchpad.md) |
| The Wii Remote modes that point at a place on the screen | **FPS Mouse**, in [Wii Controllers](../devices/wii-controllers.md) |

### The computer's programs

| Only on the PC | What the Pi has |
|---|---|
| Profiles that load with their game | A [shortcut on the controller](profiles.md), a macro step or the page |
| [Game Mods](https://padforge.org/docs/features/game-mods/) made for DSX | Nothing |
| Telemetry from Assetto Corsa, Assetto Corsa Competizione, Euro Truck Simulator 2 and American Truck Simulator | [Games that send it over the network](../features/game-telemetry.md) |
| Macro steps that start a program | Nothing |
| Macro steps that set the volume | A **Key Press** with **Volume Up**, **Volume Down** or **Volume Mute** |
| [Plugins](https://padforge.org/docs/features/plugins/) from other makers | [Test Controller and Replay](../features/plugins.md), which come with PadForge |
| [Automation](https://padforge.org/docs/features/automation/) | Nothing |
| Head tracking through FreeTrack or an OpenXR headset | [OpenTrack](../features/head-tracking.md), over the network |
| [VR controllers](https://padforge.org/docs/features/vr-controllers/) for SteamVR | Nothing |

### Windows and the makers' programs

| Only on the PC | What the Pi has |
|---|---|
| A DualShock 3, a Navigation controller or a Move wand over Bluetooth | The first two on [their cable](../devices/dualshock-3.md) |
| Lighting through a maker's program, such as Razer Synapse, Logitech G HUB or iCUE | [The mice, keyboards and strips](../features/peripherals.md) that PadForge lights by itself |
| [Force feedback](https://padforge.org/docs/features/force-feedback/) of adapters that use Windows' USB Vibration driver | Nothing |
| [Logitech G-Keys](https://padforge.org/docs/features/logitech-g-keys/) | Nothing |
| [The extra buttons of a handheld PC](https://padforge.org/docs/features/handheld-buttons/) | Nothing |
| The screen of a Mad Catz S.T.R.I.K.E. 7, and Arx Control on a phone | [The keyboard screens](../features/keyboard-screens.md) that PadForge draws by itself |

---

## What the Pi does not need

- Hiding a controller from games. Your computer never sees what you plug into the Pi, so there is no HidHide, no Hide from Games and no Consume Mapped Inputs.
- Drivers. Your computer uses the ones it has, and those of the Pi come with PadForge Embedded. **Settings** has no group for them.
- Everything about a window in the background, such as minimizing to the tray and polling without the focus.

---

## What works in another way

### Controllers on the cable

- You can set up 16 virtual controllers, as on a PC. The cable takes seven of them at most, and an Xbox controller takes it alone.
- You can leave the preset that a new Xbox controller has, although it has Bluetooth in its name. Your computer gets the wired model of that controller. A PlayStation preset with Bluetooth in its name stays as it is over Bluetooth, and a game does not expect that on a cable. [Bluetooth in a preset's name](../features/virtual-controllers.md#bluetooth-in-a-presets-name) has the list.
- A wired Xbox 360 preset has a second list beside it, **Layout**, which PadForge on Windows does not have. [Leave it as it is](../features/virtual-controllers.md#the-layout-of-a-wired-xbox-360-controller) unless your computer does not take the controller.
- Each virtual controller that joins or leaves makes all of them drop out for about a second. Each joins when its own controller is connected, so connect all of yours before you start the game.

[Several controllers on one cable](several-controllers.md) has the details.

### Keys, text and the mouse

What macros and menus type goes to the computer through a keyboard and a mouse on the same cable. They need room there, and beside an Xbox controller there is none. Pick the computer's layout once under **Keyboard Layout**. **Text Block** types the characters that this layout has keys for and leaves the others out.

### Sound

On Windows, PadForge hears everything the PC plays. The Pi hears only what the computer plays to a virtual PlayStation controller with a sound card, such as **DualSense (PS5): Full**. Pick that controller as the computer's sound output if you use Audio Rumble, a light mode that follows sound, or the mirror to the controller's speaker. [Controller Audio](../features/controller-audio.md#the-computers-sound) has the steps. Bass shakers play on a sound card in one of the Pi's USB ports or on [another output of the Pi](../features/bass-shakers.md#connect-a-shaker).

### Wheels and lights

[Shift lights](../features/wheel.md#rpm-shift-leds) and [Vehicle mode](../features/wheel-centering.md#vehicle-mode) get the engine speed and the car's speed only from games that send telemetry over the network.

**Keep the Game's Color** has no choice that lasts until the game closes, because the Pi cannot see that. A profile that asks for it holds the color for 15 seconds.

### Extras

- Where the setup of a game or a tracker says 127.0.0.1, enter the Pi's IPv4 address. It is in **Settings**, under **General**, on the card **Access Code**.
- The [Motion Server](../features/motion-server.md) answers every device on your network. On a PC only programs on that PC reach it.
- [Remote Play](../features/remote-play.md) on the Pi shows the screens of your PCs. Nobody can watch the Pi.
- A [Steam config](steam-workshop-import.md) that Steam lists as legacy cannot be imported.

---

## What has been tried

Nobody has moved a profile or a theme between a PC and a Pi yet. A profile has been saved from a Pi's page and imported there again. Remote Link and Remote Play have run between a Windows 11 PC and a Raspberry Pi 400 whose HDMI port was told that a 1080p display is there. More than 360 of PadForge's features have run on a Pi, most of them with a stand-in, a program that sends what the real device is documented to send.

---

## Related pages

- [The page](../features/the-page.md): signing in, several browsers, a phone or a tablet.
- [Profiles](profiles.md): saving, loading and switching.
- [Several controllers on one cable](several-controllers.md): what fits together.
- [Remote Link](remote-link.md): a controller on the Pi in PadForge on your PC.
- [FAQ](../faq.md#which-one-is-for-me-this-or-padforge-on-my-pc): which of the two is for you.

---

*Last updated for PadForge Embedded 7.0.0.*
