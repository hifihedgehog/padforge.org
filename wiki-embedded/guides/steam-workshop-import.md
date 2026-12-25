# Import a Steam config

*Find a controller layout that another player published on Steam, see what comes across, and save it as a profile on the Pi.*

![The window Get Profiles on its Community tab. The configs for the game Star Courier stand in a list at the left, and Couch Layout is selected. At the right, What Comes Across has the choice Becomes, a chip for each layer, a drawing of a controller with some controls lit, the counts Clean, Partial and Skipped, and a row for each binding. The buttons at the bottom are Cancel, Save Profile and Save and Apply.](../images/steam-workshop-import-what-comes-across.webp)

Players publish their Steam Input configs on the Steam Workshop, each for one game. PadForge gets such a config from Steam and turns it into a profile with mappings, shift layers, macros and menus. You see what comes across before you save anything.

The Pi needs the internet for this. You need no Steam account, and nothing of Steam runs on the Pi.

Many configs send keys or move the mouse beside the controller's buttons. They need one more step, because the USB cable has no room for all of that as it comes out of the import. [Make room on the cable](#make-room-on-the-cable) says what to pick.

---

## Turn it on

![The Community tab while the feature is off. Under the badge of an unlit flame stand the title The Forge Is Cold, the names of five Steam servers and the button Enable Community Configs.](../images/steam-workshop-import-cold.webp)

The feature starts off. Until you turn it on, PadForge sends nothing to Steam.

1. Open **Profiles** and press **Get Profiles**.
2. Open the tab **Community**. It says **The Forge Is Cold** and names five Steam servers.
3. Press **Enable Community Configs**.

The same switch is in **Settings** under **Data & Privacy**, on the card **Community Configs**. The card has four more controls:

| Control | What it does |
|---|---|
| **What Is Sent** | Opens the full account of what Steam gets. |
| **Show Legacy Workshop Configs** | Adds old configs to the lists. The Pi cannot import those, so leave it off. See [Legacy configs](#legacy-configs). |
| **Clear Cached Configs** | Deletes what PadForge keeps from Steam on the Pi. See [The cache](#the-cache). |
| **Check Imported Profiles for Updates** | Asks Steam whether your imported configs have changed. See [Check for updates](#check-for-updates). |

PadForge connects to Steam only when you search, open a game or a config, check for updates or get a game's picture. Steam then gets your search text, the IDs of the games, configs and creators, and PadForge's version. PadForge signs in anonymously, and this sign-in also sends the version of Linux, the language English and an ID. The ID is made of hashes of the Linux installation, the network adapters and the card. [Network Services Internals](../reference/network-services-internals.md#steam) lists all the servers.

---

## Browse configs

Open **Profiles**, press **Get Profiles** and open the tab **Community**.

### Find the game

Type at least two characters of the game's name into **Search Games**. The search starts half a second after you stop typing. **Games** then lists up to 12 matches, each with its cover, the number of its configs and what Steam says about controllers in this game, such as *full controller support*.

Click a game to open its configs, or press Enter for the first match. **Search Games** above the configs leads back.

### Read the config list

The configs that players rate best stand first. PadForge loads 30 at a time and gets more as you near the end of the list.

| Control | What it does |
|---|---|
| **Search These Configs** | Asks Steam for the configs of this game that match your text, also those that are not loaded yet. It starts when you stop typing. Enter searches at once, and Escape clears the text. |
| **Sorted By** | A click on the word beside it goes to the next order: **Rating**, **Trending**, **Newest**, **Subscribers**, **Most Votes**. |
| **Descending**, **Ascending** | Turns the list around, but only the part that is loaded. |
| **All** and the chips after it | Show the configs for one kind of controller, such as Steam Deck or DualSense. A new order or a new search goes back to **All**. |

A config shows its title, up to two chips for the controllers it was made for, and a line such as `by Kaz · updated 3 mo ago · 41 votes · 93% · 12k subscribers`. The percentage is the share of votes in favor. A config without votes or subscribers has a shorter line.

Pick a config that was made for a controller like yours. One for the Steam Deck can use two touchpads and four paddles, and those parts do nothing on a controller that has none.

---

## The translation manifest

Click a config, and PadForge gets it, translates it and fills **What Comes Across**. This pane is beside the list, or under it on a phone. From the top, it has:

- **Becomes** and **Wear the Game’s Look**, two choices for the new profile
- **Layers**, if the config has more than one set of bindings
- a drawing of a controller, with the controls that the config uses lit and what each of them does
- three counts
- a row for each binding, grouped by layer and by the control it sits on

| Count | Dot | Meaning |
|---|---|---|
| **Clean** | Green | PadForge has the same thing, and it came across. |
| **Partial** | Gold | It came across with a difference, or it needs one step from you. The reason says which. |
| **Skipped** | Gray | It did not come across. The reason says why. |

A row names the control and what it becomes, such as *Touchpad 1 Click* and *Left Click*. A gold or gray row ends with the reason, for example *camera reset approximated as a gyro recenter* or *12 in-game actions, Steam-only, no game-side hook*. If a reason is cut off, point at it. [What does not translate](#what-does-not-translate) explains the common ones.

**Clean** is no promise that it works on the Pi. [What needs the PC](#what-needs-the-pc) lists the parts that come across cleanly and then do nothing.

### Becomes

**Becomes** picks the virtual controller that gets the config's buttons and sticks, **Xbox** or **PlayStation**. It starts on **Xbox**, and the bindings are the same with both. Keys, clicks and mouse movement go to a **Keyboard + Mouse** controller.

Look through the rows before you decide:

- If every row becomes a button, a stick or a trigger, stay with **Xbox**. Many games for Windows look for no other controller.
- If some rows become keys, clicks or mouse movement, pick **PlayStation**. An Xbox controller leaves no room on the cable for a keyboard and a mouse.
- If there is nothing but keys and mouse movement, **Keyboard + Mouse** is the only choice. It fits on the cable as it is.

### Layers

A config can have several sets of bindings, such as one for walking and one for driving. Each has a chip under **Layers**, and all of them are on. Click a chip to leave its set out, and PadForge translates the config again without it.

The first set becomes the base of the profile. Each of the others becomes a [shift layer](shift-layers.md).

---

## Import

| Button | What it does |
|---|---|
| **Save Profile** | Adds the profile. The one that is loaded stays loaded. |
| **Save and Apply** | Adds the profile and loads it. |

Both close the window, and the message line says how it went, such as *Imported “Couch Layout”: 31 clean, 4 partial, 2 skipped*. The profile gets the title of the config, with a number behind it if that name is taken. An import never changes a profile that you have.

If you turn on **Wear the Game’s Look** before you save, PadForge's page wears the game's picture and four of its colors while the profile is loaded. [Themes](../features/themes.md#a-steam-profiles-game-look) has the details.

### What an imported profile looks like

The profile has the virtual controllers that the config needs, and no others:

| The config sends | You get |
|---|---|
| Buttons, sticks or triggers | The controller that you picked under **Becomes** |
| Keys, clicks, mouse movement or the wheel | **Keyboard + Mouse** |
| Both | Both |

This is where the parts of a config go:

| In the config | In the profile |
|---|---|
| A button, a stick, a trigger or a key | A row in **Mappings**, or in **Keys & Mouse** on the **Keyboard + Mouse** controller. The rows read [Gamepad sources](../features/mappings.md#gamepad-sources), so any controller can drive them. They are the whole layout, and assigning your controller adds none. |
| Action sets and layers | [Shift layers](shift-layers.md#modes). A mode shift is on while you hold its button. A button that adds a layer turns it on and off. A button that changes the set goes to that layer, or steps through several. |
| Radial menus, touch menus and hotbars | [Menus](menus.md) with the same cells and the same place on the screen. They show on the [Pi's display](../features/the-display.md) and work without one too. |
| Turbo, toggles, long and double presses, rumble pulses, light colors | [Macros](macros.md) |
| Flick stick, on a stick or a touchpad | [Flick Stick](../features/stick-deadzones.md#flick-stick) on the **Keyboard + Mouse** controller, with the config's **Dots per 360°** |
| The left and the right half of a PlayStation touchpad | The same halves |
| Sensitivity, curves and dead zones | [Shaping](../features/mappings.md#source-shaping) on the source of each row |

Some of the tuning belongs to your controller and not to a row, such as the shape of a stick's dead zone and the button that turns the gyro on. It waits in the profile and moves into your controller's settings when you assign it, except where you have changed a setting yourself.

### After the import

1. On **Profiles**, press **Load** on the new card, unless you used **Save and Apply**.
2. If the card shows a gamepad and a **Keyboard + Mouse** controller, [make room on the cable](#make-room-on-the-cable).
3. Open **Devices**, pick your controller and click each virtual controller of the profile under **Used By**. Your computer then gets the buttons through one and the keys through the other.

The profile does not load by itself when the game starts, because the Pi cannot see which game runs. Give it a [controller shortcut](profiles.md#controller-shortcuts) and switch with a press. There is also no real controller to hide from the game, because your computer never sees what is plugged into the Pi.

---

## Make room on the cable

All virtual controllers go to your computer over one USB cable, and a gamepad from an import does not share it with a keyboard and a mouse:

- An Xbox controller has the cable to itself.
- A PlayStation controller starts with the preset **DualSense (PS5): Full**, which has a sound card. The keyboard and the mouse do not fit beside that one.

The one that you assign your controller to first gets the cable, and the other stays off. If that is the gamepad, a line on its page names the way out. For a PlayStation controller it is:

> *This controller cannot share the USB cable with the others. It can once it is set to DualSense (PS5).*

To have both:

1. Pick **PlayStation** under **Becomes** and save. Your game has to know such a controller.
2. Load the profile. Open the page of its PlayStation controller and set **Preset** to **DualSense (PS5)**. This is the same controller without the sound card.
3. In **Devices**, assign your controller to both.

If you saved the profile with **Xbox**, pick the config again and save it once more with **PlayStation**.

If the game takes only an Xbox controller, there are two ways:

- Do without the config's keys and mouse movement. Leave **Becomes** on **Xbox**, and turn the **Keyboard + Mouse** controller off with a click on its flame on **Home**.
- Use the PlayStation controller, and [let Steam translate it](several-controllers.md#games-that-take-only-xbox-controllers) for the game.

Some configs press keys only in macros, for example with a double press. They bring no **Keyboard + Mouse** controller, and **PlayStation** under **Becomes** is all they need. The Pi adds [a keyboard and a mouse for macros](macros.md#keys-text-and-mouse-steps) by itself, and these two fit beside a PlayStation controller with the preset it starts with. Beside an Xbox controller they do not, and then the keys go nowhere.

---

## What needs the PC

A few bindings work on the PC's own screen or with the Steam program. On the Pi they do nothing. **What Comes Across** marks most of them:

| In the config | The pane says | On the Pi |
|---|---|---|
| A button that puts the pointer in a certain place | **Skipped**: *A virtual mouse moves the pointer. It cannot put it in a place or keep it in an area.* | Nothing happens. |
| A mouse region on a touchpad | **Skipped**, with the same reason | The pointer stands still. [Two changes](starter-profiles.md#the-stick-moves-the-pointer) let your finger move it as on a laptop. |
| A mouse region on a stick or a trigger | **Skipped**, with the same reason | Nothing happens. [Map the stick to the pointer](../features/mappings.md#keyboard-and-mouse-rows) yourself. |
| Steam's icons on the cells of a menu | **Clean** | The cells show their names. You can pick [other icons](menus.md#cell-icons). |
| A button that opens Steam's keyboard | **Skipped**: *PadForge has no on-screen keyboard on this device.* | Nothing happens. To type a text, use a macro with a [**Text Block**](macros.md#text-block). |

---

## Legacy configs

Steam offers no file for some old configs, and the Pi cannot import those. PadForge on a PC reads them from the folder of the Steam program, which the Pi does not have.

They are left out of the lists until you turn on **Show Legacy Workshop Configs**. Then they have the badge **Legacy**. A click on one says *Steam lists no file to download for this config.* **Open in Steam Workshop** opens its page on Steam in your browser, and that does not help the Pi.

If you want a legacy config all the same, you need a PC that has Steam and PadForge:

1. Subscribe to the config in Steam, and import it in PadForge on the PC.
2. Press **More** on its new card there and pick **Export…**.
3. Give the `.pfprofile` file to the Pi, as in [Share and back up profiles](profiles.md#share-and-back-up-profiles).

---

## Check for updates

An imported profile remembers its config and the date of it. **Check Imported Profiles for Updates** is in **Settings** under **Data & Privacy**, and it compares all of them with Steam at once:

| What you see | What it means |
|---|---|
| *Imported profiles are up to date (3 checked)* | Nothing has changed. |
| The window **Workshop Updates** | It lists the profiles whose configs have changed. **Browse Community Configs** opens the tab **Community**, where you import them again. |
| *No profiles imported from the Steam Workshop yet* | There is nothing to compare. |
| *Enable Community Configs to check for updates* | The switch is off, and PadForge has asked Steam nothing. |

The new version becomes a profile of its own, so your changes to the old one stay. A copy that you make with **Save As…** counts as your own work and is no longer compared. The same goes for a profile that you overwrite with **Save Current Setup Here**.

---

## The cache

PadForge keeps on the Pi what it gets from Steam, so that it does not ask twice:

| What | How long |
|---|---|
| Games, searches and lists of configs | 24 hours |
| Names of creators | 7 days |
| Pictures | 7 days. If Steam does not answer, the old ones still show. |
| Configs | Until the room runs out |

The cache takes up to 50 MB, and up to 60 MB more for pictures. When it is full, what you have not used for the longest time goes first. **Clear Cached Configs** empties it, and your imported profiles stay as they are.

---

## How Steam's controls read

PadForge reads each of Steam's modes with Steam's own dead zones and defaults, so a control answers where it did in Steam. The numbers here apply when the config sets none of its own.

This is where a press starts and where it ends. On a stick or a touchpad, the numbers run from the middle to the edge. On a trigger, they run from the top to the bottom.

| In Steam | Starts at | Ends at |
|---|---|---|
| D-pad on a stick or a touchpad | 32 percent | 29 percent |
| Hotbar on a stick or a touchpad | 62 percent | 60 percent |
| Outer Ring Command | 79 percent | 73 percent |
| Outer Ring Command of a D-pad | 86 percent | 66 percent |
| Outer Ring Command of a flick stick | 84 percent | 64 percent |
| Full Pull of a trigger | 95 percent | 95 percent |
| Soft Pull of a trigger | 38 percent | 23 percent |
| Soft Press on a trigger or toward one side | 10 percent | 3 percent |

### Menus

- A radial menu on a stick fires when you let the stick go. In the profile, its **Fire Mode** is **On Touch Release**. A radial menu elsewhere and every touch menu have **On Click**.
- A hotbar gets the style **Hotbar**. It ends at the last cell that has a binding. It stands at 80 percent of the screen's height, close to the left edge for the left stick, the left touchpad and the D-pad, and close to the right edge for the rest.
- On a stick or a touchpad, each of the hotbar's [four controls](menus.md#hotbar) takes a quarter of the circle. A touchpad has to be pressed in for them.
- **Wrap Around** is off, and **Hide After Firing** and **Re-Center Each Time** are on.

### D-pad and four-button groups

- As a D-pad, a stick or a touchpad gives each direction 135 degrees, so a diagonal presses two. A config can also ask for 90 degrees, where only one is pressed, or for a cross. In the cross, a direction is pressed once the stick is past the dead zone and leans 20 percent to that side.
- As four buttons, the surface has four round fields. The middle of a field is 61 percent of the way out. Its button goes down within 53 percent of that point and comes up beyond 57 percent.
- A touchpad has to be pressed in for both, and a stick for the four buttons. A config can turn this off.
- On the gyro, the D-pad reads how far the controller is tilted, while the gyro is on. Each of four buttons goes down past 22.5 degrees.

### Outer Ring Command

This is a command for the edge of a stick or a touchpad, often used to sprint. It comes across for the modes D-pad, joystick, mouse region and flick stick. In a config that turns the ring around, it fires on the inside. Steam never fires it in any other mode, so the row reads **Skipped** there.

### Triggers and Soft Press

A trigger in Steam can have two bindings, the Soft Pull and the Full Pull. The trigger style of the config says how they go together:

| Trigger style | What it does |
|---|---|
| Simple | The Soft Pull starts and ends at the points in the table above. |
| Hair Trigger, the default | It comes up as soon as you ease off, and a small pull presses it again. |
| Hip Fire | It waits 40, 70 or 100 ms. If you pull all the way in that time, only the Full Pull fires. |
| Hip Fire Exclusive | The same with 60 ms. Once the Soft Pull is down, the Full Pull stays out. |

A Soft Press fires on a light pull of a trigger or a light push of a stick, in one of the same styles. A full press of the same control cancels it while it still waits. On a button that knows only up and down, such as a bumper, Steam never fires it, and the row reads **Skipped**.

### Gyro

The buttons that turn the gyro on come across with their rule: on while held, off while held, or on and off with each press.

A config that names no button has Steam's default. The gyro then works while a finger rests on the right touchpad, or on the right half of a PlayStation touchpad. In a Steam Deck config, a finger on the right stick turns it on as well. If your controller has none of these, the gyro never comes on, and you have to pick another button:

1. Assign your controller to the virtual ones. The gyro's button moves into its settings at that moment.
2. Open the page of the virtual controller that the gyro works for. If it moves the mouse, that is the **Keyboard + Mouse** one.
3. Go to **Motion & Touch** and open **Engage** on the card **Gyro**.
4. Pick another button at **Aim Engage Button**. If the config had several buttons, they stand under **Gyro On Buttons**.

[Motion aiming](gyro.md) explains the rest of that card.

- Yaw, roll, both together, Player Space and World Space work as in Steam. Laser Pointer reads yaw and is **Partial**.
- Where a config reads the tilt, Steam measures it from the horizon. PadForge measures it from the way you hold the controller when the profile is loaded, so the row reads **Partial**. If the tilt feels off, load the profile again with the controller held as you play, or give a button a macro with [Gyro Recenter](macros.md#gyro-recenter).
- A gyro that drives the mouse or a stick can also press buttons when you tilt it to the left or to the right. Bindings for up and down read **Skipped**, because Steam never fires them.

---

## What does not translate

If most rows of a config are gray, look for another one. These are the usual reasons:

| In Steam | What becomes of it |
|---|---|
| In-game actions | **Skipped**. Steam hands these to the game itself, and no controller can send them. |
| Actions of the Steam program, such as its overlay or the player number | **Skipped** |
| A key that PadForge does not know | **Skipped**, with the name of the key |
| A mouse region on the gyro | **Skipped** |
| Circular scrolling on a stick or a touchpad | **Partial**. Push the stick, or draw your finger, up and down instead. A list of actions on the wheel steps forward only. |
| Camera reset | **Partial**. It centers the gyro anew. |
| A curve, or the feel of the mouse or the gyro | **Partial** where a setting has no counterpart. The reason names it. |
| The dead zones of a touchpad that works as a stick or a mouse | **Partial**. The one in the middle is left out. The one at the edge counts for each direction by itself and not as a circle. |
| A D-pad with analog emulation | **Partial**. Steam presses the direction in pulses, which get longer the farther you push. PadForge holds it. |
| A Steam screenshot, or the Capture button | The Pi presses Print Screen. The pane has no row for it. |
| Mouse smoothing, the movement threshold and the friction of the trackball | They are left out. The pane has no row for them. |

---

## Troubleshooting

| What you see | What to do |
|---|---|
| **Steam Is Unreachable** | Check that the Pi is on a network with internet, then press **Retry**. If this stands in **What Comes Across**, read the line under it. Steam may have sent something that is no config, so try another one. |
| **No Configs for This Game Yet** | Clear the text in **Search These Configs** and click **All**. If the message stays, the game has no config, or only [legacy ones](#legacy-configs). |
| **Virtual controller failed** on **Home** | [Make room on the cable](#make-room-on-the-cable). |
| The keys work and the buttons do not, or the other way around | Look on **Devices** whether your controller has both virtual controllers under **Used By**. Then make room on the cable. |
| Nothing reaches the game | Check that the profile is loaded and your controller is assigned to it. |
| The game gets each press twice | Steam Input on your computer works on the same controller. [Turn it off for this game](../troubleshooting.md#each-press-counts-twice). |
| The gyro does nothing | It may wait for a touch that your controller does not have. See [Gyro](#gyro). |

---

## What has been tried

Searching, the list, the pane, saving, the check for updates and the cache have run on a Raspberry Pi 400, with a made-up game in place of Steam's answers. Nobody has fetched a config from Steam itself with a Pi yet, or played a game with one.

---

## Related pages

- [Profiles](profiles.md): the cards, switching with a button, and copies of your profiles.
- [Several controllers on one cable](several-controllers.md): what fits together, and who gets a place.
- [Shift Layers](shift-layers.md): what action sets become.
- [Menus](menus.md): what radial menus, touch menus and hotbars become.
- [Import from reWASD, DS4Windows and DSX](profile-import.md): the same for a config that you already have on a PC.

---

*Last updated for PadForge Embedded 7.0.0.*
