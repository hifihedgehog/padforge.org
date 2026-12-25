# Profiles

*One full setup for each game. You change from one to the next on the page, with buttons on your controller, with a macro or from a phone.*

![The Profiles page in a browser, with three cards. Default and Two Players have a Load button, and Racing is active, with a flame and one lit controller. Below the cards are four starter profiles and the Shortcuts card.](../images/profiles-cards.webp)

Open **Profiles** in the sidebar. Every profile has a card there.

The Pi does not see which game runs on your computer, so no profile loads with its game. You switch by hand, and [a pair of buttons on your controller](#controller-shortcuts) is the quickest way.

---

## What a profile holds

| Part | What the profile keeps |
|---|---|
| Virtual controllers | Which ones there are, their types, presets and order, and which are turned on |
| Devices | Which of your controllers, keyboards and mice drives which virtual controller |
| [Mappings](../features/mappings.md) | The rows of each virtual controller, with its [shift layers](shift-layers.md) and [menus](menus.md) |
| Sticks, triggers and motion | [Stick](../features/stick-deadzones.md) and [trigger](../features/trigger-deadzones.md) deadzones, [gyro](gyro.md), the [touchpad](../features/touchpad.md) and the gestures you recorded |
| Feedback | [Rumble](../features/force-feedback.md), [bass shakers](../features/bass-shakers.md), [impulse triggers](../features/impulse-triggers.md), [adaptive triggers](../features/adaptive-triggers.md), [lights](../features/lighting.md) and the [controller's sound](../features/controller-audio.md) |
| [Macros](macros.md) | Every macro of every virtual controller |
| Extras | The switches and settings of [Overlays](../features/overlays.md), the **Touchpad Overlay**, the [Screen Overlay](../features/screen-overlay.md), the [Crosshair](../features/crosshair.md), the [Magnifier](../features/magnifier.md), the [Web Controller](web-controller.md), the [Motion Server](../features/motion-server.md) and [Game Telemetry](../features/game-telemetry.md). Of the [Touch Controller](../features/touch-controller.md), its switch and the pad it shows. |
| Polling rate | A rate of its own, if you [give it one](#polling-rate-override) |
| Picture | What a [screen overlay](../features/screen-overlay.md) or a [keyboard screen](../features/keyboard-screens.md) shows as **Profile Picture** |

All the rest belongs to the Pi and stays as it is when you switch: what you set under **Settings**, paired devices, the network, the shortcuts, and extras such as **Remote Play**, **Remote Link** and **Twitch Chat**.

---

## The Default profile

**Default** is there from the start, and its card has the tag **Built-in**. A new Pi works in it, and what you set up goes into it until you load another profile. You cannot rename, edit or delete it.

Make Default your everyday setup. Then make a profile only for a game that needs something else.

The Pi remembers which profile is loaded and starts with the same one the next time.

!!! warning "Your changes go into the profile that is loaded"
    There is no button that saves. A change to any part in the table above goes into the loaded profile right away. The title bar at the top names that profile, so look there before you change something.

---

## Switch profiles

| Where | How |
|---|---|
| On this page | Press **Load** on a card, or double-click the card. |
| In the title bar | Click the profile's name and pick another one. This works from every page. |
| On your controller | Press a [shortcut](#controller-shortcuts) that you recorded. |
| In a macro | Use the step [**Profile Shortcut**](macros.md#profile-shortcut). A cell of a [menu](menus.md) can start such a macro. |
| On a phone | Tap the profile's name at the top of [Web Menus](web-controller.md#profiles-from-the-phone). |

At a switch, all parts in the table above change at once.

- The controllers plugged into the Pi stay connected. Only what the computer gets from them changes.
- A virtual controller that has the same number and the same preset in both profiles stays connected to the computer. When one joins, leaves or gets another preset, the computer loses all of them for about a second. The keyboard and the mouse that macros use do the same, the first time a profile needs them.
- Every shift layer ends, an open menu closes, and macro sounds stop.
- An extra that is off in the new profile turns off. If that is the Web Controller, your phone loses its connection.

To switch in the middle of a game, give both profiles the same virtual controllers with the same presets. The game then keeps its controllers.

---

## Make a profile

For a profile with nothing in it:

1. Press **New Profile** at the top of the page.
2. Type a **Name** and press **Save**.
3. Press **Load** on the new card, and [add your virtual controllers](../features/controller-slots.md#add-a-controller).

The Web Controller, the Motion Server and the other extras of the table are off in it. Only four of the overlays are on, as on a new Pi.

### The Save As path

Most of the time it is quicker to start from the setup that works:

1. Press **More**, the three dots, on the card of the active profile and pick **Save As…**.
2. Type a **Name** and press **Save**.
3. Press **Load** on the new card. Then change what this game needs.

Do not skip the third step. The copy is not loaded by itself, and until you load it your changes still go into the profile you copied. The copy has no **Profile Picture** and no polling rate of its own yet.

### Save Current Setup Here

This item in another profile's **More** menu puts the setup you have now into that profile. PadForge asks first, and **Replace** does it. What the profile held before is gone, and only its name, its polling rate, its picture and its game look stay. The active profile and Default do not offer it.

---

## Profile cards

A card shows a picture of each virtual controller with its type and its number. If there is no room for all, a count such as `+2` stands for the rest. **No controllers** means that the profile is empty.

At its foot, a card has **Load**, or **Active** with a flame if the profile is loaded. On the active card, click the picture of a controller to open that controller's page.

The first card is Default. The others follow in the order in which you made them.

---

## Manage profiles

These are in the **More** menu of a card:

| Item | Which cards have it | What it does |
|---|---|---|
| **Edit…** | All but Default | Changes the name and the polling rate. A profile that came from the Steam Workshop also has **Wear the Game’s Look**, its [game's picture and colors](../features/themes.md#a-steam-profiles-game-look) on the page. |
| **Save As…** | The active one | Makes a copy under a new name |
| **Save Current Setup Here** | All but Default and the active one | Replaces what the profile holds |
| **Export…** | All | Saves the profile as a file |
| **Delete** | All but Default | Removes the profile after a question. If it was loaded, Default takes its place. |

**Get Profiles** at the top of the page is for profiles that somebody else made. Its window has three tabs:

- **Starters** has ready-made profiles, each for a kind of game, the desktop or a media player. The row **Starter Profiles** on the page shows four of them. A click adds one, and **See All** opens this tab. More: [Start from a starter profile](starter-profiles.md).
- **Community** finds what other players made for Steam. More: [Import a Steam config](steam-workshop-import.md).
- **Import a File** takes a file, as [below](#share-and-back-up-profiles).

What you add there gets a card like the others and waits for its **Load**. On the tab **Community**, **Save and Apply** loads it at once.

---

## Polling rate override

The polling rate is how many times a second PadForge reads your controllers and updates the virtual ones. The Pi [picks a rate](../features/settings.md#polling-rate) that all profiles use. A single profile can have another one:

1. Pick **Edit…** in the card's **More** menu. The windows of **New Profile** and **Save As…** have it too.
2. Open **More** and pick a **Polling Rate**.

| Choice | Rate | Time between two passes |
|---|---|---|
| **Use the global rate** | The rate under **Settings** | |
| **Power saver** | 125 Hz | 8 ms |
| **Light** | 250 Hz | 4 ms |
| **Balanced** | 500 Hz | 2 ms |
| **Responsive** | 1,000 Hz | 1 ms |
| **Fast** | 2,000 Hz | 0.5 ms |
| **Faster** | 4,000 Hz | 0.25 ms |
| **Fastest** | 8,000 Hz | 0.125 ms |
| **Maximum** | 10,000 Hz | 0.1 ms |
| **Custom rate** | 60 to 10,000 Hz, typed into the field beside the list | Shown after the field |

A higher rate takes more of the Pi's processor. Responsive is the fastest level that the Pi picks by itself.

The rate holds while the profile is loaded. The row for the polling rate under **Settings** then says so, for example *Overridden while profile “Racing” is active: 500 Hz*.

---

## Share and back up profiles

A file with the ending `.pfprofile` holds one profile with the sound and icon packages that it uses. Keep it as a backup, take it to another Pi or to PadForge on a PC, or give it to a friend.

To save one:

1. Press **More** on the card and pick **Export…**.
2. Your browser puts the file into its downloads. It has the profile's name.

**Default** can be saved too. The file has what Default holds, even while another profile is loaded.

To take one in:

1. Press **Get Profiles** and open the tab **Import a File**, or press **Drop a profile file here** after the last card.
2. Press **Import…** and pick the file from the device in front of you.
3. The profile gets a card. Press **Load** to use it. A controller of a model that the profile knows takes its place by itself, now or when it first connects. Keyboards, mice and touchpads you [assign yourself](../features/devices.md#assigning-devices-to-controllers).

A name that is taken gets a number, such as `Racing (2)`.

These do not come along:

- A single sound or picture that you picked from your own files. Only packages travel.
- The picture of a [game look](../features/themes.md#a-steam-profiles-game-look). Its colors do.
- What belongs to the Pi: your shortcuts, the names of [NFC tags](../features/nfc-tags.md), [voice phrases](../features/voice-macros.md), the words of the [Twitch chat](../features/twitch-chat.md) and your own formats for [Game Telemetry](../features/game-telemetry.md).

Writing a new card erases every profile. Export all of them first, **Default** among them. [Another network, a lost code](moving-and-recovery.md#a-new-card-with-the-old-settings) has the steps. For a profile from a PC, [Coming from PadForge on Windows](from-windows.md#move-your-setup-to-the-pi) says what to look at.

Load a file only from people you trust. The macros in it can type and click on your computer.

### Drag and drop

Drag files onto the cards, and PadForge takes them in one after another. **Drop to Import Profile** shows while they are over the cards.

Besides `.pfprofile` it takes files of three other programs: `.rewasd` from reWASD, `.xml` from DS4Windows and `.dsx` from DSX. For these, a window first shows what comes across. [Import from reWASD, DS4Windows and DSX](profile-import.md) explains it.

---

## Community configs from the Steam Workshop

The tab **Community** turns a Steam Input config into a new profile. [Import a Steam config](steam-workshop-import.md) has every step. Three things matter here:

- The profile has no devices. After you load it, assign your controller to each of its virtual controllers.
- A config with keys or mouse movement brings a **Keyboard + Mouse** controller beside the gamepad. The two fit on the cable once you pick **PlayStation** under **Becomes** and give it the preset DualSense (PS5). [Make room on the cable](steam-workshop-import.md#make-room-on-the-cable) has the steps.
- It remembers where it came from, so **Settings** can tell you when its maker has changed it. A copy that you make with **Save As…** does not.

---

## Controller shortcuts

A shortcut switches the profile when you press certain buttons on your controller. It works without a browser, in every profile. The **Shortcuts** card is at the end of the Profiles page.

![The Shortcuts card with one shortcut. It reads: Specific Profile, Racing, when Right Shoulder and Back, on Xbox Series X Controller. The row also has Record, an X that clears the buttons, and Delete. Add Shortcut is below.](../images/profiles-shortcuts.webp)

### Shortcut modes

| Mode | What it does |
|---|---|
| **Next Profile** | Loads the profile of the next card, and Default after the last one |
| **Previous Profile** | The same in the other direction |
| **Specific Profile** | Loads the one you pick. Default is in the list too. |
| **Turn Virtual Controllers On or Off** | Turns all virtual controllers off if at least one is on, and else all of them on. While they are off, the computer has no controller from the Pi. |

### Add a shortcut

1. Press **Add Shortcut** on the **Shortcuts** card. The new row reads like a sentence, from what it does to the buttons and the device.
2. Pick what it does in the first list. **Specific Profile** adds a second list, for the profile.
3. Press **Record** and hold the buttons on your controller together. Hold them until the five seconds are over, or press **Stop** while you hold them.
4. Try it. The title bar names the new profile.

### Recording details

- PadForge keeps all the buttons that you held together, also when you let go of one a moment before the other.
- If you press nothing, the old buttons stay.
- A stick or a trigger counts too, with its direction. Hold it where you want the shortcut to fire. It fires a little before that point. A trigger that you pull all the way fires from 60 percent on.
- The D-pad counts too.
- The row names the buttons of every gamepad as an Xbox controller has them. Cross on a PlayStation controller reads A there.
- With **Any Connected Device**, a shortcut answers every gamepad on which the same buttons are held, so a second player can use it too. One that you record on a keyboard answers every keyboard, one from a mouse every mouse, and one from any other device every device of the same model.
- With **Any Connected Device** you can also combine two devices, such as a key and a controller's button. Each button in the row then names its device, and the shortcut needs both devices.
- A shortcut of one device in the list answers that device alone.
- When you pick another device in the row, record the buttons again.
- A shortcut to a profile that you deleted does nothing.

It fires once, as the last of its buttons goes down. The buttons keep doing what they are mapped to, so the game gets them too. Pick two that the game does not use together.

The X beside **Record** (**Clear**) empties the buttons of a row, and **Delete** removes the row. **Reset All** puts every row back to **Next Profile** and **Any Connected Device** and leaves the buttons as they are.

A [macro](macros.md#profile-shortcut) can do the same. It can also wait for a long press or a double press. But it is part of its profile, so the next profile needs a macro of its own to lead back.

---

## Switch flyout

When a shortcut, a macro or a phone switches the profile, [a display at the Pi](../features/the-display.md) shows a line at its lower edge. It does so over a PC's picture and on a display that went black as well.

![A PC's picture on the Pi's display, with a dark line at the bottom center that has an icon and the name Racing](../images/profiles-switch.webp)

| What the line says | When |
|---|---|
| The name of the profile | First |
| **Initializing** | While virtual controllers are being set up |
| **Forging** | Once they are ready, with a check mark |
| **One or more controllers offline** | At the end, if a virtual controller has no connected device |

Each stays for the **Duration** that is set under **Extras**, **Overlays**: 1 to 10 seconds, and 2 at first. **Initializing** stays as long as it takes.

**Turn Virtual Controllers On or Off** has a line of its own, **Virtual Controllers Enabled** or **Virtual Controllers Disabled**.

[Overlays](../features/overlays.md) has a switch for each of the two: **Profile Switch Overlay** and **Controllers On or Off**. With a switch off, the profile still changes, without the line. A switch on the page shows no line on the display.

---

## Examples

| You want | Set it up like this |
|---|---|
| A racing game with other pedals | A copy of Default with its own trigger deadzones and a steeper curve |
| A flight simulator | A profile with an **Extended** controller in place of the Xbox one, and your joystick mapped to its axes |
| An evening for two | A profile with two PlayStation controllers, since an Xbox controller has the cable alone |
| Macros for one online game | A profile that has them, so that no other game gets their keys |
| The controllers out of the way for a while | A shortcut with **Turn Virtual Controllers On or Off** on **Left Stick Button** and **Right Stick Button**. Press them again to bring all of them back. |

---

## Limitations

- No profile loads with a game. One that comes from a PC keeps its list of games, and the Pi does nothing with it.
- While the pages on [a display at the Pi](../features/the-display.md#who-has-the-controllers) have your controllers, shortcuts do nothing.
- **Turn Virtual Controllers On or Off** does not make or delete virtual controllers. Without any, it does nothing.

---

## What has been tried

Making, loading, saving and importing profiles has run on a Raspberry Pi 400. Shortcuts, a profile's own polling rate and the macro step have run there with a stand-in, a program that sends what a real controller sends. The line on the display was drawn over a test picture, and nobody has seen it on a real display yet.

## Related pages

- [Controller Slots](../features/controller-slots.md): the virtual controllers that a profile holds.
- [Macros](macros.md): saved in each profile.
- [Start from a starter profile](starter-profiles.md): thirteen that are ready to use.
- [Overlays](../features/overlays.md): the line on the display and the other ones.

*Last updated for PadForge Embedded 7.0.0.*
