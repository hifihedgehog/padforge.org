# Settings and Files

*Every file the Pi keeps, who writes it and when, what happens when one is damaged, and how your settings move to another Pi or come from a PC.*

PadForge keeps its settings beside its program, on the Pi as on a PC. On the Pi that folder is `/var/lib/padforge-embedded`. It belongs to the system user `_padforge`, and only that user and root can open it. Over SSH you see it with this command:

```bash
sudo ls -lA /var/lib/padforge-embedded
```

Most of the files there are the program. An update replaces those and leaves yours alone. [What an update keeps](updates-internals.md#what-an-update-keeps) says how it tells them apart.

## The files at a glance

### In the program's folder

| File or folder | What is in it | When it is written |
|---|---|---|
| `PadForge.xml` | All that you set up in PadForge | 2 seconds after the last change |
| `box.json` | The access code, and what the Pi noted about your browsers | When one of these changes |
| `screen.json` | The settings of the display | When you change one |
| `keyboard-layout.json` | The keyboard layout of your computer | When you pick another |
| `xbox360-layouts.json` | The Xbox 360 controllers with one interface | When you pick a layout |
| `*.pfsounds`, `*.pficons`, `*.pftheme` | Sound packages, icon packages and themes | When you add or create one, or import a profile that has one |
| `kept` | Single pictures, icons and sounds from your own files | When you pick one |
| `GameLooks` | The pictures for looks of Steam games | When a profile takes the look of its game |
| `force-dimension` | The library for a Novint Falcon | When you choose it |
| `.local/share/PadForge/DataProtection` | The key for two secrets in `PadForge.xml` | Once |
| `.local/share/PadForge/SteamWorkshopCache` | What PadForge read from Steam | While you browse for configs and games |
| `.dotnet/corefx/cryptography/x509stores/my` | The Web Controller's certificate | At the Web Controller's first start |
| `transfer` | Files on their way to or from a browser | Emptied at each start |
| `crash.log` | What ended the program | [After an error that nothing caught](logs-and-diagnostics.md#when-an-error-ends-the-program) |
| `updates`, `update-pending.json`, `update-acknowledged` | A downloaded update, and what became of the last one | [By the update](updates-internals.md#an-update-that-waits-for-the-next-start) |

### In other folders

| File or folder | What is in it | Who writes it |
|---|---|---|
| `/etc/padforge-embedded/update.json` | [The update address](updates-internals.md#the-update-address) | The installer, once |
| `/etc/padforge-embedded/setup.json` | [A name and a password of your own](setup-network-internals.md#a-name-and-a-password-of-your-own) for the setup network | You |
| `/var/lib/padforge-embedded-setup` | The number in the setup network's name, and what the helper has to remember about networks | The setup helper |
| `/var/lib/padforge-embedded-update` | The copy of an update, and what the installer printed | The update helper |
| `/var/cache/padforge-embedded/voice-models` | The speech model of voice macros, 68 MB | PadForge |
| `/etc/NetworkManager/system-connections` | Your networks with their passwords | NetworkManager |
| `/var/lib/bluetooth` | The Bluetooth pairings | BlueZ |

## PadForge.xml

This is PadForge's own settings file, and PadForge's own code reads and writes it. The root element is `PadForgeSettings`:

| Element | What is in it |
|---|---|
| `Devices` | Every device that PadForge has seen, with its name, model and serial number |
| `UserSettings` | Which device belongs to which virtual controller |
| `PadSettings` | The tuning of a device on a virtual controller, such as dead zones and rumble. Equal ones are stored once. |
| `SlotMappingSets` | The mapping rows, layers and menus of each virtual controller |
| `AppSettings` | The virtual controllers with their types, your own presets, most of **Settings** and **Extras**, the lists of packages and themes, and the paired PCs |
| `Macros` | The macros of the setup in use |
| `Profiles` | Your profiles, each with its own mappings, tuning and macros |
| `ControllerDatabase` | The rows of the **Controller Database** that you downloaded or added |

While a named profile is loaded, the setup of the profile **Default** waits in `AppSettings`.

### When it is written

A change reaches the engine after 250 ms. It reaches the file once 2 seconds have passed without another change. The page then says *Settings saved to PadForge.xml.* When the program stops, it writes a change that still waits.

The card **Settings File** in **Settings** shows the path and has three buttons:

- **Save** writes the file at once.
- **Reload** reads it again and drops what was not saved.
- **Reset to Defaults** asks nothing. It removes the virtual controllers, devices, mappings, macros and profiles, your own presets, the lists of packages, themes and NFC tags, the phrases of your voice macros, the rows of the **Controller Database**, the pairings with your PCs and the identity that Remote Link shows them. Every other setting goes back to its default. The package files stay, and so do the Pi's own files below, your networks and the Bluetooth pairings.

### How it is written

1. The whole file is made in memory.
2. It goes to `PadForge.xml.tmp` in the same folder and is flushed to the card.
3. The new file takes the name of the old one in one step.

So the card has the old file or the new one, and never half of one. If the folder takes no new file, PadForge writes straight into `PadForge.xml`, without that protection. If this fails too, *Error saving settings:* stays on the page with the reason.

### When it cannot be read

PadForge copies the file to `PadForge.xml.unreadable-` with the date and the time, starts with its defaults and shows *Error loading settings:* with the reason. The next save writes a new `PadForge.xml`. The copy is yours to repair.

Elements that this version does not know are skipped, and the next save drops them. This happens when an older version reads the file of a newer one.

### What the Pi does differently

- The Pi adds nothing to the file. The choices that only the Pi has are in files of their own.
- It keeps these switches of a PC off, and its next save writes them so: **Remote Play**, **Automation**, **Game Mods**, **Keep a Diagnostics Log**, and FreeTrack and OpenXR under **Head Tracking**. The two choices under **Remote Play**, **Automatic Virtual Controller** and **Mute This PC While Streaming**, go back to their defaults. If the file goes back to the PC, set all of these again there.
- It writes no pointer mode for a virtual controller, so the one that you set on a PC stays.
- What belongs to Windows alone, such as **Start at Login** or the hidden devices, stays in the file and does nothing.

### Two secrets

Two values in the file are locked: the access code of the **Web Controller** and the private half of the identity that **Remote Link** shows to your PCs. On a PC, Windows holds the key. The Pi has a key of its own, `machine.key`, with 32 random bytes. It is made when it is needed for the first time, and only `_padforge` can read it.

On a machine with another key these two cannot be opened:

- The Web Controller gets a new code.
- The identity stays in the file, and Remote Link stays off. Its status is *Remote Link identity is secured to another device. Switch to a portable mode on the original device to move it.*

The portable modes are under **Extras**, **Remote Link**, **More**, in the list **Pairing Identity**. If you delete the three elements whose names begin with `RemoteLinkIdentity` from the file, the Pi makes itself a new identity when Remote Link starts. Your PCs do not know that one, so you pair again.

### Another settings file

The environment variable `PADFORGE_SETTINGS_FILE` names another file. The checks of `CoreCheck` use it to work in a folder of their own. `screen.json`, `keyboard-layout.json` and `xbox360-layouts.json` are read beside the file that it names.

## The Pi's own files

All four are JSON. Each is written to a second file, flushed to the card and renamed, as `PadForge.xml` is.

### box.json

The file has the access code and the value of the cookie that a signed-in browser holds. Beside them are four notes: whether the code has been used, the last join of a network after which a browser opened the page, the language of the first browser, and the time zone of the browser that opened the page last. PadForge's clock follows that time zone. Until a browser has opened the page, it has the one that you set in Raspberry Pi Imager. [Page Server Internals](page-server-internals.md#signing-in) says how the others are used. Whoever has this file can open the page.

If it is missing or damaged, the Pi makes a new code and signs every browser out. It then hands out the new code like a new Pi, until somebody has opened the page with it or a PC is paired.

### screen.json

It holds the display's socket, picture mode and screen edges, and what you picked for each PC that you watch. [Display Internals](display-internals.md#the-settings-file) lists the fields. A picture mode that you are only trying is not in it.

If it is damaged, the display starts with its own choices, and the log has a line that begins with `display: screen.json could not be read`.

### keyboard-layout.json

A mapping that presses a key has to know the layout that your computer reads keys by. On a PC, Windows tells PadForge. On the Pi you pick it under **Settings**, on the card **Keyboard Layout**. The file holds Windows' number for it, here German:

```json
{"Layout":"04070407"}
```

Without the file, or with a number that is not in the list, the layout is US.

### xbox360-layouts.json

The Pi can present an Xbox 360 controller with one interface or with the four of a retail pad. That decides [how many controllers fit on the cable](../guides/several-controllers.md). The file names the ones with one interface, counted from 0:

```json
{"0":"gamepad"}
```

This is what **Layout** writes when you pick **Gamepad interface alone**. **Four interfaces, as a retail pad** is the default and leaves no entry. When you remove a virtual controller, the entries of the ones behind it move with them. A damaged file counts as an empty one.

## Files you bring

### Packages and themes

A sound package (`.pfsounds`) and an icon package (`.pficons`) are zip files. PadForge reads them where they lie and never unpacks them. A theme (`.pftheme`) is a zip file when it has a picture, and plain JSON when it has only colors. `PadForge.xml` holds a name and a path for each.

The buttons **Add Package…**, **Create Package…** and **Add Theme…** put the file into the program's folder under its own name. If another file has that name, the new one gets ` (2)` after it. If the very same file is there already, PadForge uses that one. The X on a theme's tile deletes its file. **Remove** takes a package off the list and leaves the file, and the next start of PadForge deletes every package and theme here that no list and no setting names.

PadForge finds a sound by the name of its package. A sound from a missing package is silent. If the picked theme is missing, the page is **Dark** until the file is back.

### Pictures, icons and sounds

A picture, icon or sound that you pick by itself is copied into `kept`. When the program starts, it deletes the files in there that `PadForge.xml` does not name any more. It deletes nothing if there is no `PadForge.xml`, or while an unreadable copy of one lies beside it.

### Looks of Steam games

A profile that wears the look of its Steam game has the picture in `GameLooks`, under the game's number at Steam, such as `620.png`. Two profiles of one game share it. Without the picture the look has its colors alone.

### The library for a Novint Falcon

PadForge ships no library for the Falcon, because its license does not allow it. You choose Force Dimension's SDK for Linux on `aarch64`, or the file `libdhd.so` out of it. The Pi keeps a copy of each library that you chose and overwrites none. It tries the last choice first, then the earlier ones, then `/usr/local/lib` and `/usr/lib`.

## The Web Controller's certificate

The Web Controller speaks HTTPS with a certificate that PadForge signs itself, and browsers warn about it once. It is valid for ten years. PadForge uses it again as long as more than 30 days are left. Without it the next start of the Web Controller makes a new one, and each browser warns once more.

## Caches and temporary files

You can delete all of these while the program is stopped:

| Folder | What is in it | What limits it |
|---|---|---|
| `.local/share/PadForge/SteamWorkshopCache` | Lists of games, searches, configs and names, and pictures of games | 50 MB, and 60 MB for the pictures. What nobody used for the longest time goes first. **Clear Cached Configs** in **Settings** empties it. |
| `/var/cache/padforge-embedded/voice-models` | The speech model, unpacked when a voice macro needs it | It stays at 68 MB. A copy that a power cut left incomplete is removed and unpacked again. |
| `transfer` | Uploads and downloads | A file that waited for [10 minutes](page-server-internals.md#files-in-both-directions) goes with the next upload or download, and the folder is emptied at each start |
| `/tmp/PadForge Recordings` | A problem recording that waits for your review | `/tmp` is in the Pi's memory, so it is empty after a restart |

## When the power goes

The files that decide how the Pi works are flushed before they are renamed: `PadForge.xml`, the four small files, the key, and those of the two helpers. After a power cut each is the old one or the new one.

The new name can still be lost. The file system of the ready-made card may hold a change back for up to 30 seconds. After a cut in that time the old file is there again, and your last change is gone. For `box.json`, the key and the setup helper's files, the program waits until the name is on the card too, so what they saved is safe at once.

The files you bring are not flushed. A package that you added seconds before a power cut can be empty afterward. Remove it from the list and add it again.

The other places where a cut can leave something half done are on [Card Image Internals](card-image-internals.md#what-a-power-cut-can-do).

## Move your settings

All that you set up in PadForge is in its folder. If you leave a part of it behind, this is what you miss:

| Left behind | What happens |
|---|---|
| `PadForge.xml` | Nothing is set up |
| Packages, themes, `kept`, `GameLooks` | The sounds are silent, and the pictures are missing |
| `.local` | The Web Controller gets a new code, and Remote Link stays off until its identity is deleted |
| `box.json` | The Pi has a new access code |
| `screen.json`, `keyboard-layout.json`, `xbox360-layouts.json` | Their choices are at the defaults |
| `force-dimension` | You choose the Falcon's library again |
| `.dotnet` | A new certificate, and browsers warn once more |

Your networks, the Bluetooth pairings, the Pi's name, its users and the SSH keys belong to the system. They are not in this folder.

Two rules hold for each way over SSH. Stop the program first, since it writes a waiting change when it stops. And give the new machine the same version or a newer one.

### To a new card

[Another network, a lost code](../guides/moving-and-recovery.md#a-new-card-with-the-old-settings) has the steps, on the page and over SSH. The archive that you make there holds the access code, so delete it when you are done.

### To a second Pi

Two Pis must not have the same Remote Link identity. A PC keeps one connection for each identity, so the second Pi would end the first one's. Leave out the key, the certificate and the access code when you pack:

```bash
sudo systemctl stop padforge-embedded
sudo tar -czf ~/settings.tar.gz -C /var/lib/padforge-embedded --exclude-from=/var/lib/padforge-embedded/.program-files --exclude=.program-files --exclude=updates --exclude=.local --exclude=.dotnet --exclude=box.json .
sudo systemctl start padforge-embedded
```

On the second Pi, delete the old identity from the settings before PadForge starts with them. Each of its three elements is on a line of its own:

```bash
sudo systemctl stop padforge-embedded
sudo tar -xzf ~/settings.tar.gz -C /var/lib/padforge-embedded
sudo sed -i '/<RemoteLinkIdentity/d' /var/lib/padforge-embedded/PadForge.xml
sudo systemctl start padforge-embedded
```

Then pair the second Pi with your PCs. It keeps its own access code.

### From a PC

The page takes no settings file, so use SSH here too. This replaces all that is set up on the Pi.

1. In PadForge on the PC, open **Settings** and press **Save** on the card **Settings File**. The card shows where the file is.
2. Copy `PadForge.xml` to another folder. Open the copy in a text editor and delete the three lines that begin with `<RemoteLinkIdentity`.
3. Send the copy to your home folder on the Pi with `scp`. Do the same with the sound packages, icon packages and themes that lie beside `PadForge.exe`.
4. On the Pi, put them in place:

    ```bash
    sudo systemctl stop padforge-embedded
    sudo install -o _padforge -g _padforge -m 0644 PadForge.xml /var/lib/padforge-embedded/
    sudo systemctl start padforge-embedded
    ```

    Add the names of your packages and themes after `PadForge.xml` in the second line. The options `-o`, `-g` and `-m` give the files to `_padforge`, which has to read and replace them.

This is what the Pi makes of a PC's file:

| In the file | On the Pi |
|---|---|
| Virtual controllers, mappings, macros and profiles | They are there. The cable may have [room for fewer controllers](../guides/several-controllers.md). |
| The device entries | A controller takes the entry with its own ID, which comes from its serial number, or from the port if it has none. Without such an entry it takes the first one of its model that is not connected, with the virtual controller and the tuning. Of two controllers of one model, the one that you connect first gets the first entry. |
| A profile's controllers | The same ID, or else a controller of the same model that belongs to a virtual controller |
| A package that was in another folder of the PC | It is not found. Remove it from its list, then add the file on the Pi's page. |
| The rows of the **Controller Database** | Rows for Windows are dropped, since the Pi takes only those for Linux |
| The access code of the **Web Controller** | The Pi makes a new one |
| A polling rate that PadForge picked | It is dropped, and the Pi picks its own. One that you chose stays. |
| **Continue Polling When Window Loses Focus**, turned off | It counts as on, since the Pi has no window |
| The update switches | They count on the Pi too |

A polling rate that another Pi picked stays, because PadForge tells two Pis apart only by their number of processor cores. If the new one is another model, press **Pick again** under the polling rate.

### One profile at a time

An exported profile, `.pfprofile`, is a zip file with `profile.xml` and the sound and icon packages that it uses. It moves between a Pi and a PC in both directions without SSH. [Coming from PadForge on Windows](../guides/from-windows.md#move-your-setup-to-the-pi) has the steps.

## Where the code is

| File | What it does |
|---|---|
| `PadForge.App/Services/SettingsService.cs` | Reads, watches and writes `PadForge.xml`. The classes at its end are the file's elements. |
| `tools/box/model/PageServer.cs` | `box.json` |
| `tools/box/model/screen/ScreenSettings.cs` | `screen.json` |
| `tools/box/model/KeyboardLayouts.cs`, `Xbox360Layout.cs` | The two layout files |
| `tools/box/model/PageRoot.Packages.cs` | Packages, themes and `kept` |
| `tools/box/model/engine-linux/DataProtection.cs` | The key and the two locked values |
| `tools/box/model/lines.json` | The lines of PadForge that the Pi leaves out or replaces, here under `SettingsService.cs` |

The first one is in PadForge's repository, the others in the one of PadForge Embedded.

## What has been tried

A Raspberry Pi 400 was reset twelve times in a way that loses all unwritten data, while the card itself kept its power. `PadForge.xml` was whole each time. In the four resets right after a save, the old file was back. A change to `box.json` was there after all four resets that tested it. The settings of a Pi have been moved to a newly written card, and profiles have been exported and imported. Nobody has moved settings to a second Pi or a whole settings file from a PC yet.

## Related pages

- [Updates and Recovery Internals](updates-internals.md): what an update does in the program's folder.
- [Logs and Diagnostics](logs-and-diagnostics.md): where the program writes what it does.
- [Page Server Internals](page-server-internals.md): the access code and the files between page and Pi.
- [Another network, a lost code](../guides/moving-and-recovery.md): the steps for a new card.
- [Coming from PadForge on Windows](../guides/from-windows.md): profiles and themes from a PC, on the page.

*Last updated for PadForge Embedded 7.1.0.*
