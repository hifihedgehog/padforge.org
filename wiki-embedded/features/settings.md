# Settings

*What each card and row of the Settings page does, the value it starts with, and its limits.*

![The Settings page with the group Input open. The buttons General, Input, Hardware and Data & Privacy stand beside the cards, Search settings is at the top, and the cards Input Engine, Keyboard Layout and Assignment Prompts are on the page](../images/settings-page.webp)

**Settings** stands at the foot of the sidebar. A change there counts at once, and PadForge saves it by itself.

---

## Page layout

Four buttons beside the cards open the four groups. In a narrow window they stand above the cards.

| Group | Cards |
|---|---|
| **General** | [Language](#language), [Access Code](#access-code), [Appearance](#appearance), [Updates](#updates) |
| **Input** | [Input Engine](#input-engine), [Keyboard Layout](#keyboard-layout), [Assignment Prompts](#assignment-prompts), [Battery Alerts](#battery-alerts) |
| **Hardware** | [Hardware Support](#hardware-support) |
| **Data & Privacy** | [Community Configs](#community-configs), [Settings File](#settings-file), [Diagnostics](#diagnostics) |

**Search settings** at the top finds rows in all four groups. Type a word from the name of a row, from its tooltip or from the name of its card. If you type two words, a row needs both. Ctrl+F puts the cursor there, and Escape empties the search.

The round arrow at the end of a row puts that row back to its default. **Reset All** at the top of a card does so for the whole card.

PadForge on Windows also has cards for its window and its drivers. The Pi has neither, and [Coming from PadForge on Windows](../guides/from-windows.md) says what takes their place.

---

## Language

Open the list and pick a language. Each one stands there under its own name, with its English name beside it. To jump to one, type the first letters of its own name. Every open browser changes at once, and the display at the Pi does too.

The first browser that opens the page after the setup decides which language PadForge starts in. The round arrow goes back to that one.

PadForge comes in 112 languages. In 46 of them every text of PadForge is translated, and the others show English in the gaps. No native speaker has checked the translations. Arabic, Central Kurdish, Persian and Urdu run from right to left.

??? info "All 112 languages"

    | Translated | Languages |
    |---|---|
    | All texts | Belarusian, Bengali, Bulgarian, Cantonese (Traditional), Catalan, Chinese (Simplified), Chinese (Traditional), Czech, Danish, Dutch, English (United Kingdom), English (United States), Finnish, French, Galactic Basic (Aurebesh), German, Greek, Hindi, Hungarian, Icelandic, Indonesian, Italian, Japanese, Klingon, Korean, Latvian, Macedonian, Nepali, Norwegian, Persian, Polish, Portuguese (Brazil), Romanian, Russian, Serbian, Sindarin (Elvish), Slovak, Slovenian, Spanish, Swedish, Tamil, Telugu, Thai, Turkish, Urdu, Vietnamese |
    | 96% or more | Afrikaans, Albanian, Amharic, Arabic, Armenian, Basque, Burmese, Cebuano, Central Kurdish, Chinese (Pinyin), Croatian, Estonian, Georgian, Gujarati, Haitian Creole, Kannada, Kazakh, Khmer, Lao, Lithuanian, Luxembourgish, Malay, Malayalam, Maltese, Marathi, Mongolian, Portuguese (Portugal), Sinhala, Swahili, Tagalog, Ukrainian, Welsh, Western Armenian |
    | 26 to 91% | Bikol, Bislama, Cape Verdean Creole, Chichewa, Chuukese, Fiji Hindi, Fijian, Guarani, Hawaiian, Hiligaynon, Hmong, Igbo, Ilocano, Kinyarwanda, Lingala, Luganda, Malagasy, Maori, Northern Sotho, Oromo, Papiamento, Quechua (Bolivia), Samoan, Sesotho, Shona, Tok Pisin, Tongan, Tswana, Twi, Waray, Xhosa, Yoruba, Zulu |

    Galactic Basic is the American English text in the letters of Star Wars.

---

## Access Code

The row shows the page's address with the access code in it. **Copy Address** copies this address, so that you can open the page on another device without typing the code. **New Code** makes another code at once and signs every other browser out.

[Signing in from another device](the-page.md#signing-in-from-another-device) has the steps for the new device. If you no longer have any browser that is signed in, see [A lost access code](../guides/moving-and-recovery.md#a-lost-access-code).

---

## Appearance

### Theme

**Theme** sets the look of the page. [The display](the-display.md) takes the colors of starter themes and theme files, and stays dark with **Light**. The gallery under the row has **System Default**, **Light** and **Dark**, then ten starter themes, then the theme files that you added. A click on a tile puts its theme on.

The default is **System Default**. On the Pi it looks like **Dark**.

**New Theme…** builds a theme, **Add Theme…** takes a theme file from the device in front of you, and **Save a Copy…** saves the picked theme as a file. [Themes](themes.md) covers each of them.

---

## Updates

| Row | Default | What it does |
|---|---|---|
| The first row | | Says which version runs and what the last check found. **Check Now** asks GitHub at once. While a newer version is there, the row also has **Install and Restart** and **Release Notes**. |
| **Check for Updates Automatically** | On | Checks 20 seconds after PadForge starts and then every 12 hours. |
| **Install Updates Automatically** | Off | Downloads a new version in the background and installs it the next time PadForge starts. The row shows only while the one above is on. |
| **Include Pre-Releases** | Off | Offers development builds too. |
| **Controller Database** | | **Update Now** downloads mappings for controllers that PadForge does not know yet. **More** has the address they come from and rows of your own. |

[Updates](updates.md) says how an update runs and what each message means. [Controller Database](controller-database.md) covers the last row.

**Reset All** on this card also removes the mappings that **Update Now** has downloaded.

---

## Input Engine

The engine is the part of PadForge that reads your controllers and feeds the virtual ones.

![The card Input Engine. Under Polling Rate the level Responsive with 1000 Hz is picked, the line under it says that it was picked automatically, and a small table shows what each level would take of the processor](../images/settings-polling-rate.webp)

### Auto-Start Engine on Launch

On by default. The engine starts as soon as PadForge does, so your controllers work when the Pi has power and nobody has to open the page.

!!! warning "Leave this switch on"
    While it is off, your computer gets no controller after a start until somebody opens the page and clicks the large flame on [**Home**](home.md). Until then the display's first page has no entries, and the [six buttons](../guides/moving-and-recovery.md#with-a-controller-on-a-cable) that show the access code do nothing. If you lose the code in that state, only [SSH](../guides/moving-and-recovery.md#over-ssh) or [a new card](../guides/moving-and-recovery.md#with-a-new-card) brings you back.

### Polling Rate

The row is called **Polling Rate (Unless a Profile Overrides It)**. The rate is how many times a second PadForge reads every controller and updates the virtual ones. A higher rate answers sooner and takes more processor time.

| Level | Times a second | Time from one to the next |
|---|---|---|
| **Power saver** | 125 | 8 ms |
| **Light** | 250 | 4 ms |
| **Balanced** | 500 | 2 ms |
| **Responsive** | 1000 | 1 ms |
| **Fast** | 2000 | 0.5 ms |
| **Faster** | 4000 | 0.25 ms |
| **Fastest** | 8000 | 0.125 ms |
| **Maximum** | 10000 | 0.1 ms |
| **Custom rate** | 60 to 10000, typed in | Shown beside the number |

You need not choose. When the engine starts for the first time, PadForge times its own work and picks the fastest level that takes at most half of one processor core, up to **Responsive**. A Raspberry Pi 400 got **Responsive**. The list marks the level with **Picked**, and the round arrow returns to it.

**How it was picked** opens a table with the processor time that each level would take. **Pick again** measures once more. The levels above **Responsive** are never picked for you, but you can set them.

A [profile](../guides/profiles.md) can have a rate of its own. While such a profile is active, a line beside the list names it: *Overridden while profile "Racing" is active: 500 Hz.*

While no virtual controller has a connected device, the engine rests at about 20 times a second, whatever the level is. After the last device has left, the **Inactivity Timeout** passes first, and a PC that is connected through Remote Link [keeps the full rate](input-precision.md#when-padforge-rests) too. [Input Path](../reference/input-path.md#the-polling-rate) explains the measurement.

### Inactivity Timeout

How many seconds a virtual controller stays on your computer after its last device is gone. The default is 60, and you can set 0 to 3600. With 0 it stays until you turn it off or delete it.

If the device comes back in that time, the game notices nothing. After that the virtual controller leaves your computer, keeps its setup, and returns with the device. Each time one leaves or returns, [the others leave too](virtual-controllers.md#when-a-controller-joins-and-leaves) and are back within about a second. Set a longer time if your controller often turns itself off during a game.

---

## Keyboard Layout

A keyboard sends the place of a key, and your computer decides which letter that is. The Pi cannot see which layout your computer uses, so pick it here. Mapped keys and the text of macros then come out right.

The list has 76 layouts, with the English names that Windows has for them. The default is US. The pick counts at once and for every virtual controller. [Keyboard layout](virtual-controllers.md#keyboard-layout) says how to see that the wrong one is set.

---

## Assignment Prompts

PadForge can offer to assign a controller that it finds. It assigns nothing until you accept, and it never offers keyboards, mice, touchpads or media keys. All three switches are on by default.

| Switch | When PadForge offers |
|---|---|
| **Offer New Devices to the Open Virtual Controller** | You have the page of a virtual controller open, and a controller connects that PadForge does not know yet. It counts as new until PadForge starts again. |
| **Offer Any Connecting Device When the Open Virtual Controller Has No Devices** | You have the page of a virtual controller open that has no device yet. PadForge then offers any connected controller, also one that it knows. |
| **Offer New Devices on Home** | A game controller is connected that PadForge met for the first time and that no virtual controller uses. **Home** then shows [the offer](home.md#the-offer). |

On the page of a virtual controller the offer is a line under **Driven by**: *Xbox Wireless Controller just connected. Assign it to this virtual controller?* **Assign** does the same as dragging the device there. **Not Now** ends the offer of this device to this virtual controller until PadForge starts again.

---

## Battery Alerts

PadForge tells you when the battery of a controller runs low. The notice shows on the Pi's display and as a message on the page, as in *Xbox Wireless Controller: 15% battery remaining*. If you play with neither of them in sight, turn on **Also Vibrate the Controller**.

| Row | Default | What it does |
|---|---|---|
| **Notify When Battery Runs Low** | On | Turns the low notice on. While it is off, you cannot change the next four rows. |
| **Notify at or Below** | 15% | The level at which the notice comes, from 5 to 50%. The **Devices** page marks a battery at this level with **Low**. |
| **Check the Notice** | | **Test Notification** shows the notice once, for the first connected device. |
| **Also Vibrate the Controller** | Off | The controller buzzes along with the notice. |
| **Repeat the Notice Every** | 0 | Repeats the notice after this many minutes while the battery is still low and does not charge, from 0 to 60. 0 means never. |
| **Notify When Fully Charged** | Off | Also tells you when a battery has reached 100%. |

The last three rows are under **More**.

The low notice comes once, when the level falls to the one you set, or when a controller connects that is already that low. It never comes while the controller charges. It can come again after the controller has charged, or after its level has risen more than 5 points above the one you set.

The full notice comes when the level rises to 100%. A controller that is full when it connects stays quiet. The next full notice needs the level to fall to 90% or lower first.

A controller that reports no battery level gets no notice.

---

## Hardware Support

Each switch here is for a kind of device that needs more than the standard way of reading a controller. The pages behind the links name the devices.

### Flydigi Enhanced Protocol

On by default. PadForge then reads the extra buttons and the motion sensors of the Flydigi controllers it supports. While it is off, such a controller is an ordinary gamepad without them.

### Read Analog Keyboards

Off by default. Turned on, it gives each supported analog or Hall effect keyboard its own row on the **Devices** page, and PadForge reads how far each key is pressed. While it finds none, the line beside the switch says *No supported analog keyboard found.* See [Analog Keyboards](analog-keyboards.md).

### Read Bliss-Box Adapters

Off by default. Turned on, PadForge asks each port of the adapter which controller is plugged in and uses the names, the pressure and the rumble of that controller. While it finds no adapter, the line beside the switch says *No Bliss-Box port found.* A port reads in another layout while the switch is on, so map it again after you turn the switch on or off. See [Bliss-Box Adapters](bliss-box.md).

### Keyboard Screens

**Drive Keyboard Screens** is off by default. Turned on, PadForge draws on the screens of Logitech's G15, G510, G13 and G19 and of related models, and each screen gets a row on the **Devices** page. See [Keyboard Screens](keyboard-screens.md).

### Novint Falcon

**Drive Novint Falcon** is off by default. PadForge needs a library from Force Dimension for it, so two buttons show under the switch while it is on. **Get Force Dimension's SDK** opens the page with the download, and **Choose the SDK…** hands the downloaded file to the Pi. The line beside the switch says which library is loaded, or why no Falcon opened. See [Novint Falcon](novint-falcon.md).

---

## Community Configs

This card lets PadForge look up the controller configs that players share on the Steam Workshop. [Steam Workshop Config Import](../guides/steam-workshop-import.md) says how you turn one into a profile.

### Enable Community Configs

Off by default. While it is off, PadForge sends nothing to Steam.

While it is on, PadForge connects to Steam's servers only when you search, open a config, check imported configs for updates or get a game's picture for a [theme](themes.md). It needs no Steam account. **What Is Sent** on the card lists what Steam gets: your search text, the IDs of the games, configs and creators, and PadForge's version, and with the anonymous logon the Linux version and a machine ID. That ID is made from hashes of the Linux installation ID, the addresses of the network adapters and the serial number of the boot disk.

### Show Legacy Workshop Configs

Off by default. The row shows only while the switch above it is on. Turned on, the list also has older configs that Steam offers no file for, marked **Legacy**. The Pi cannot import those. It can only open their page on Steam.

### Clear Cached Configs

Deletes the search results, configs and pictures from Steam that PadForge keeps on the Pi. The profiles you imported stay.

### Check Imported Profiles for Updates

Asks Steam whether the configs behind your imported profiles have changed since. The answer is a message, or the window **Workshop Updates** with a list of the changed ones. Import a config again to get its new version. While **Enable Community Configs** is off, the button asks Steam nothing and says so.

---

## Settings File

Everything that you set up in PadForge is in one file on the Pi, and the card shows its path.

| Button | What it does |
|---|---|
| **Save** | Writes the file at once. |
| **Reload** | Reads the file again and drops what was not saved. Use it after you changed the file over SSH. |
| **Reset to Defaults** | Deletes your setup. |

!!! warning "Reset to Defaults asks nothing and has no undo"
    It deletes all virtual controllers with their mappings and macros, all profiles, and the list of known devices. It also deletes the pairings with your PCs, the [presets of your own](virtual-controllers.md#presets-of-your-own), your lists of themes, packages, NFC tags and voice phrases, and all rows that were added to the controller database. Every setting on this page and under **Extras** goes back to its default. To keep a copy of your setup, [save it over SSH](../guides/moving-and-recovery.md#over-ssh_1) first.

These stay after a reset: the access code, your Wi-Fi networks, controllers paired over Bluetooth, the layout under **Keyboard Layout** and the settings of the display.

### When a change is saved

PadForge writes the file two seconds after your last change, and the page says *Settings saved to PadForge.xml.* The card in the Pi can take up to half a minute more to store it. Wait that long before you pull the cable. While a change still waits, **Unsaved Changes** stands on the card.

[Settings and Files](../reference/settings-and-files.md) describes the file and the others that the Pi keeps.

---

## Diagnostics

The first rows show **App Version**, **.NET Runtime** and **SDL Version**. SDL is the library that reads most controllers. [Updates](updates.md#pre-releases) explains the number and the letters after the version.

### Record a Problem

1. Press **Start Recording**.
2. Make the problem happen.
3. Press the button again. While a recording runs, it reads **Stop Recording** with the time and the size.

The recording then opens, so that you can read what is in it before you save the file. A recording also stops by itself after 30 minutes, or when the file reaches 20 MB.

It contains every key that is pressed on every device meanwhile, keyboards and mice included. User names, serial numbers, addresses and typed names are replaced before anything is written. [Problem Recorder](problem-recorder.md) shows how to read a recording and send it.

### Save a Snapshot

**Save a Snapshot…** takes PadForge, Linux, your devices and your settings as they are now, with the latest events of the engine, and opens them for reading in the same way. Press it right after something went wrong.

### Under More

| Row | Default | What it does |
|---|---|---|
| **What to Record** | All on | The eight parts that a recording can hold: **Settings and Devices**, **Input**, **Output**, **Feedback**, **Timing**, **Window and Errors**, **Activity** and **Diagnostics Lines**. You can change them while no recording runs. |
| **Keep the Last 60 Seconds** | Off | Holds the last minute in memory while the engine runs. When a rare problem has just happened, press **Save the Last 60 Seconds** beside the switch. |
| **Write Typed Letters and Numbers as One Key** | Off | A recording then writes all letters and numbers as the same key, so nobody can read what was typed. Keys that a mapping, a macro or another setting uses are still written as pressed. |

The program's log is on the Pi, and you read it over SSH. [Logs and Diagnostics](../reference/logs-and-diagnostics.md) has the commands.

---

## What has been tried

Each row of this page has been used on a Raspberry Pi 400. The battery notice, the inactivity timeout, the assignment prompts and the Flydigi switch were tried with stand-ins, which are programs that send what a real controller is documented to send. How far the other devices under **Hardware Support** have been tried stands on their own pages.

## Related pages

- [The page](the-page.md): signing in, several browsers at once, phones and tablets.
- [Themes](themes.md): the gallery, theme files and the builder.
- [Updates](updates.md): new versions and development builds.
- [Problem Recorder](problem-recorder.md): recordings, step by step.
- [Another network, a lost code](../guides/moving-and-recovery.md): getting back in, and moving a setup to a new card.

*Last updated for PadForge Embedded 7.1.0.*
