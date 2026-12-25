# Services and Rights

*Which units systemd runs, as whom, what each may open and why, and the order in which they start and stop.*

PadForge runs as an ordinary user and never as root. Groups and udev rules open the devices to it. What only root may do is done by systemd before the program starts, or by two small helpers that take a few fixed requests.

```mermaid
flowchart LR
    B["Browser on port 80"] --> R["setup-redirect<br/>a user for each connection"]
    R -. "sends it on to port 8088" .-> P
    P["PadForge<br/>_padforge"] -- "one line of JSON" --> H["setup-helper<br/>root"]
    P -- "one line of JSON" --> U["update-helper<br/>root"]
    P --> G["usbip-gadget<br/>_padforge"]
    H --> N["NetworkManager"]
    U --> I["install.sh<br/>root, in a unit of its own"]
    G --> C["USB-C port"]
```

The files named here are in `tools/box-install`. [Installer Internals](installer-internals.md#files-in-the-system) says where each one goes.

---

## The units

| Unit | What it runs | As | When |
|---|---|---|---|
| `padforge-embedded.service` | `CoreCheck --serve`: PadForge, its page and the pages on the display | `_padforge` | From each start of the Pi on |
| `padforge-embedded-setup.service` | `setup-helper`, for Wi-Fi and the setup network | root | From each start on |
| `padforge-embedded-setup-redirect.socket` | No program. systemd itself listens on port 80. | root | From each start on |
| `padforge-embedded-setup-redirect@.service` | `setup-redirect`, once for each connection on port 80 | A user made for that connection | For 15 seconds at most |
| `padforge-embedded-update.service` | `update-helper` | root | From each start on |
| `padforge-embedded-install-ID.service` | The installer of an update | root | While it installs |
| `padforge-embedded-bootloader.service` | `bootloader-settings` | root | At each start, until it has worked once |

The unit of an installation has no file. The update helper has systemd make it and puts the update's id into its name. An installation restarts the helper too, so it has to run outside of the helper's own unit.

The setup helper and the socket are there only on a system with NetworkManager, and the unit for the bootloader only with one of Raspberry Pi's own kernels. A card made from the image has [more units for its first start](card-image-internals.md#the-first-start).

`usbip-gadget`, the program at the USB-C port, has no unit. PadForge [starts and stops it](usb-bridge-internals.md#how-the-bridge-starts-and-stops), because it begins anew each time a virtual controller comes or goes.

Debian's own services do the rest: NetworkManager, bluetoothd, `pcscd` for NFC readers, and avahi for the name with `.local`. Of their units only `bluetooth.service` is changed. A drop-in has bluetoothd read `/etc/bluetooth/padforge-embedded.conf` in place of its own `main.conf`.

---

## The user and its groups

The installer makes the system user `_padforge` and a group of the same name. Nobody can log in as this user. It owns two folders: `/var/lib/padforge-embedded`, where the program and its settings lie, and `/var/cache/padforge-embedded`. The libraries, the page and the pictures under `/usr` belong to root, and so do the settings files under `/etc`.

A device node on Linux belongs to a user and a group. These groups open the nodes that PadForge needs:

| Group | What it opens | What PadForge does with it |
|---|---|---|
| `input` | `/dev/input/event*` and every hidraw node | Reads controllers, keyboards, mice and touch panels, and writes rumble and lights |
| `audio` | `/dev/snd` | Plays and records sound, and reads MIDI devices |
| `dialout` | Serial ports such as `/dev/ttyACM0` | Reads controllers on a serial port, and writes to lights and to the screens of some Flydigi controllers |
| `video` | `/dev/dri/card*`, `/dev/video*` and `/dev/media*` | Draws on the display and decodes a PC's picture |
| `_padforge` | `/dev/raw-gadget`, `/dev/uinput` and the USB devices [listed below](#usb-devices) | Runs the USB-C port, makes copies of keyboards and mice while it holds keys back, and reads controllers that are not HID devices |

Debian gives nodes to the first four groups by itself, except for hidraw. The hidraw nodes and the last line come from the rules of PadForge Embedded.

The account itself is in none of the first four. `SupplementaryGroups=` in the unit gives them to the program. If you start `CoreCheck` by hand as `_padforge`, it can open no hidraw node, no sound card and no display.

Bluetooth needs no group. bluetoothd takes requests from any user, and PadForge pairs and connects controllers through it.

---

## PadForge's unit

### Three steps before the program

systemd runs three commands before the program, one after the other. All of them have a `-` in front, so PadForge starts even when one fails. The first and the last also have a `+`. They run as root and without the limits of the next section.

1. `gadget-run --rest` makes the USB-C port quiet. From the start of the Pi on, the port tells your computer that a device is there. Windows would list an unknown device about 20 seconds later. This step comes before anything that waits. It runs as root because udev may not have opened `/dev/raw-gadget` to the group yet.
2. `udevadm settle --timeout=30` waits until udev has worked through all devices of the start, for 30 seconds at most. SDL could otherwise read a controller through its event node, and find it a second time once its hidraw node opens.
3. A line of shell gives every processor core the policy `performance`. With the usual one, `ondemand`, the clock goes down between the short passes of the input loop. On a Raspberry Pi 400 with two controllers a pass then took 290 microseconds, and with `performance` it takes 187.

Then `CoreCheck` starts. Its first argument is the path of SDL's library, the second a time that only the tests use. `--serve` makes it PadForge with its page, and [the options after that](page-server-internals.md#start-and-stop) name the folders, the file with the access code and the socket of the setup helper.

### Its rights and limits

| Line | What it does |
|---|---|
| `User=_padforge` | The program has the rights of this user and of its groups |
| `WorkingDirectory=/var/lib/padforge-embedded` | The program lies in its user's home, because PadForge keeps its settings beside its program |
| `NoNewPrivileges=yes` | Nothing that PadForge starts can gain more rights, not even through `sudo`. With the option `--no-sudo` the program starts the bridge as its own user. |
| `RestrictNamespaces=yes` | No process of the unit can make a namespace. Inside one, the kernel lets an ordinary user do much that is otherwise root's. |
| `LimitRTPRIO=20` | The highest real-time priority a thread may have. The bridge's sound threads run at 20, the input loop at 10 ([why](architecture-overview.md#priorities)). |
| `CacheDirectory=padforge-embedded` | systemd makes the folder in `/var/cache` for the user. PadForge unpacks the speech model of voice macros there, 68 MB. On Windows it goes to the temporary folder, which is in memory here. |

The unit has no line for the file system. Ordinary file permissions decide what the program can read and write.

### Its environment

| Variable | Why |
|---|---|
| `SDL_VIDEO_DRIVER=dummy` | SDL looks for no screen. The display has [code of its own](display-internals.md). |
| `SDL_GAMECONTROLLERCONFIG_FILE` | Names [the Pi's own list](input-path.md#the-pis-own-list) of button layouts. PadForge ends SDL whenever its engine stops, and SDL then forgets what a program has set. It reads the environment again each time. |
| `SDL_HIDAPI_LIBUSB_WHITELIST=0` | SDL's own drivers may reach Xbox 360 and original Xbox controllers through libusb |
| `MALLOC_ARENA_MAX=2` | The C library gives threads memory areas of their own, up to eight for each core, and keeps much of what was freed in them. On a Raspberry Pi 400 the memory outside of .NET came to 114 MB after 36 minutes of making and deleting controllers. With two areas for all threads it was 34 MB. |
| `DOTNET_GCgen0size=0x2000000` | .NET clears its youngest objects whenever they fill this much, 32 MB, and all threads stand still for 2 to 3 ms. Its own choice on a Raspberry Pi 4 is half a megabyte. On a Raspberry Pi 400 at rest that made five stops in ten seconds. With 32 MB there is one in about twenty seconds. |

---

## The two helpers

An ordinary user cannot join a network for the whole system, restart the Pi or install packages. Two Python programs do that as root, each for a fixed set of requests:

| Helper | Request | What it does |
|---|---|---|
| Setup | `state`, `networks` | Answers, and changes nothing |
| Setup | `scan` | Looks for Wi-Fi networks |
| Setup | `join` | Joins a network of its last scan, or a hidden one by its name, and saves it |
| Setup | `restart` | Restarts the Pi, but only while the Wi-Fi chip has stopped answering |
| Update | `vouch` | Asks the update address whether it lists a file with this name and hash |
| Update | `prepare` | Copies the downloaded file, checks it and unpacks it |
| Update | `install` | Runs the installer of the package that it has prepared |
| Update | `discard` | Deletes that package |

No request carries a command or a path. Two other pages have every field and answer: [the setup helper's requests](setup-network-internals.md#the-helpers-requests) and [the update helper's](updates-internals.md#the-update-helper).

Both helpers work the same way:

- The socket is `helper.sock` in a folder under `/run` that systemd makes for the unit. It belongs to root and the group `_padforge`, with mode 0660.
- At each connection the helper asks the kernel which user is calling. It hangs up on everybody but root and `_padforge`.
- A connection carries one line of JSON and gets one line back. The setup helper waits 5 seconds for the line, the update helper 10. More than 8192 bytes are refused.
- Python runs with `-I`. It then takes no module from the current folder and no setting from the environment.
- What a helper has to remember is in `/var/lib/padforge-embedded-setup` or `/var/lib/padforge-embedded-update`, which belong to root.

PadForge also runs without them. If the setup helper is missing, no setup network opens, and the paths for the setup ask for the access code like every other page. If the update helper is missing, no update can be installed.

---

## Port 80

If you type only the Pi's name into a browser, the browser asks on port 80. Linux lets only root listen below port 1024, so systemd listens there. For each connection it starts one `setup-redirect`, which reads the request, sends the browser on to port 8088 and ends.

| Line | What it does |
|---|---|
| `Accept=yes` | Each connection gets a process of its own |
| `MaxConnections=32`, `MaxConnectionsPerSource=16` | No more than 32 at the same time, and 16 from one address. systemd closes the ones above that. |
| `DynamicUser=yes` | The process runs as a user that exists no longer than the process |
| `ProtectSystem=strict`, `ProtectHome=yes`, `PrivateTmp=yes` | The file system is read-only, home folders are empty, and the temporary folder is its own |
| `NoNewPrivileges=yes` | It cannot gain more rights |
| `RuntimeMaxSec=15` | systemd ends it after 15 seconds |
| `CollectMode=inactive-or-failed` | systemd forgets a process that failed |

If another program holds port 80, the socket does not open. The page then answers at port 8088 alone.

---

## The udev rules

udev reads its rule files in the order of their names. A file in `/etc/udev/rules.d` takes the place of one with the same name that Debian brought.

### USB devices

Some devices are read as whole USB devices, through libusb or the kernel's own USB calls. Debian lets only root write to their nodes. `70-padforge-embedded.rules` gives these to the group `_padforge`:

| Devices | IDs in the rules | What reads them |
|---|---|---|
| GameCube adapter, Switch 2 controllers | `057E` with `0337`, `2066`, `2067`, `2069` and `2073` | SDL |
| Xbox 360 controller and the receivers for wireless ones | `045E` with `028E`, `0291`, `02A9` and `0719` | SDL |
| Receiver of the Xbox 360 Big Button controllers | `045E:02A0` | SDL |
| Microsoft's wired Xbox One, Elite and Series controllers | `045E` with `02D1`, `02DD`, `02E3`, `02EA`, `0B00` and `0B12` | SDL |
| Original Xbox controllers of any maker | The USB class 58 with subclass 42, in hexadecimal | SDL |
| Intel Wireless Series base station | `8086:C013` | SDL |
| Train controllers | `0AE4` with `0004`, `0005`, `0007` and `0101`, and `1C06:77A7` | SDL |
| Arcade boards, light gun, DJI RC and others | In [Device Readers](device-readers.md#usb-devices-one-by-one) | The readers in front of SDL |
| Novint Falcon | `0403:CB48` | Force Dimension's library |
| Logitech G19 | `046D:C229` | PadForge, for the keyboard's color screen |

### The other lines

- Every hidraw node goes to the group `input`. Debian leaves these nodes to root, and SDL would then read a DualSense without its touchpad, light bar and microphone button.
- `/dev/raw-gadget` and `/dev/uinput` go to the group `_padforge`.
- Six lines run `hid-generic-rebind` for PlayStation controllers and Wii Remotes. [Input Path](input-path.md#another-driver-for-the-same-controller) has the reason.
- Two lines take the joystick mark from 3Dconnexion devices. PadForge reads those itself, and SDL would list each of them a second time.
- `/dev/vcio` is root's alone. It leads to the firmware of the Raspberry Pi. The image builder gives it to the group `video`, and PadForge has no use for it.
- One line is for tests on a single Pi, where the kernel's `dummy_hcd` plays the computer's port. The node of the virtual controller stays closed there, or SDL would take it for a real one.

### Microsoft's Xbox controllers

`49-padforge-embedded.rules` does one thing. When one of Microsoft's wired Xbox One, Elite or Series controllers is plugged in, the rule holds its event node back for up to a second, until SDL has taken the controller. The number of the file is below 50 so that it comes before udev's own rules, and one of those opens the node. [Input Path](input-path.md#xbox-controllers) says what goes wrong without it.

---

## Keys and the power switch

A keyboard at the Pi belongs to PadForge. Linux would act on some of its keys as well, and these settings keep it from doing that:

| Keys | What Linux would do | What prevents it |
|---|---|---|
| Ctrl+Alt+Delete | Restart the Pi | `ctrl-alt-del.target` is masked |
| Ctrl+Alt+Delete, more than seven times in 2 seconds | Restart it by force | `CtrlAltDelBurstAction=none` |
| Alt+SysRq+B, Alt+SysRq+O | Restart it or switch it off at once | `kernel.sysrq = 0` |
| Power and Sleep | Switch it off or put it to sleep | `70-power-switch.rules` |
| Ctrl+Alt+F2 and its neighbors | Offer a login on the display | `NAutoVTs=0`, `ReserveVT=0`, and `getty@tty1.service` is masked |

logind, the part of systemd that watches the power switch, listens only to input devices with the mark `power-switch`. systemd's own rule marks every device with keys or switches. The file here has the same name and takes its place. It marks only devices that are not on USB, not on Bluetooth and not made by software, which leaves the buttons on the board. The power button of a Raspberry Pi 5 is one of them, so it still switches the Pi off.

---

## polkit

Some of Debian's services ask polkit whether a user may do something. `/etc/polkit-1/rules.d/70-padforge-embedded.rules` has two answers for `_padforge` and leaves every other question to the rules of the system.

| Question | Answer | Why |
|---|---|---|
| `org.debian.pcsc-lite.access_pcsc`, `org.debian.pcsc-lite.access_card` | Yes | PadForge reads NFC tags through `pcscd`. Debian says yes only to a user who has signed in, and nobody signs in as `_padforge`. |
| `org.freedesktop.login1.set-self-linger` | No | A user may otherwise keep services of its own that run from the start on. They would be outside of the limits above and stay through an update. PadForge needs none. |

---

## The order at the start

PadForge does not wait for a network. The page listens on every address of the Pi, also on one that comes later. A Pi without a network plays all the same.

- The setup helper starts after NetworkManager, because it works through it.
- The bootloader's settings come after `rpi-eeprom-update.service`, Raspberry Pi's own update of the bootloader.
- On a card made from the image, the Pi's name and the check of a Raspberry Pi 5's USB-C port come before PadForge.

The helpers and PadForge start side by side. PadForge opens a helper's socket anew for each request and goes on if nobody answers. Only an update that was kept for this start makes it wait for the update helper, for 20 seconds at most.

[Card Image Internals](card-image-internals.md#from-power-to-the-page) shows the whole way from power to the page, and the [Architecture Overview](architecture-overview.md#start-and-stop) what the program does once it runs.

---

## Restarts

| What ends | What happens |
|---|---|
| PadForge, with an error or because it was killed | systemd starts it again after 3 seconds |
| PadForge, whose services were not up within 2 minutes | It ends with an error, so the line above applies |
| PadForge, which has handed a waiting update to the update helper | It ends without an error. The installer starts it again. |
| A helper, with an error | systemd starts it again after 5 seconds |
| `usbip-gadget` | PadForge starts it again after 1 second, five times in a minute at most |
| The installer of an update, with an error | Its unit starts PadForge again |

systemd would give up on a unit that it has to start more than five times within 10 seconds. With 3 or 5 seconds between two tries that never happens, so systemd goes on trying. A unit that you stop with `systemctl stop` stays stopped until the next start of the Pi.

### The watchdog is off

Nothing notices a program that hangs without ending. No unit has a `WatchdogSec=` line, and PadForge sends systemd no sign of life.

The board has a watchdog of its own, a timer that restarts it when the system no longer answers. systemd leaves it off by default while the system runs, and PadForge Embedded does not turn it on. A Pi that hangs as a whole stays that way until somebody pulls the plug. Raspberry Pi OS sets this watchdog to one minute. On such a system it stays on after the installation.

A Wi-Fi chip that stops answering is the one case that the Pi [notices by itself](setup-network-internals.md#a-wi-fi-chip-that-stops-answering). The setup helper then restarts the Pi while nobody uses it.

---

## The order at shutdown

A Pi shuts down with `sudo poweroff` or `sudo reboot`, with the power button of a Raspberry Pi 5, or when the setup helper restarts it. The page has no button for it. Somebody who pulls the plug skips all of this, and [Card Image Internals](card-image-internals.md#what-a-power-cut-can-do) says what that can cost.

systemd stops all units at the same time, with one exception: a unit that starts after another one stops before it. This is what happens:

1. PadForge's program gets `SIGTERM`. With `KillMode=mixed` the signal goes to it alone and not to the bridge, which the program ends itself.
2. Port 8088 closes, and open pages lose their connection.
3. The display stops. Remote Link still runs at that moment, so a PC whose screen was shown is told.
4. PadForge closes as its window would on Windows. It saves its settings if they have changed. Then the engine stops, and the virtual controllers leave your computer. The bridge has 5 seconds to end before it is killed.
5. The program waits 35 seconds for all of that. After 40 seconds (`TimeoutStopSec=40`) systemd kills what is left of the unit.
6. Meanwhile the setup helper closes its setup network. A join that is under way fails at once, because its `nmcli` gets the signal as well. NetworkManager stops only after the helper has ended.
7. An installation that has reached [step 5](installer-internals.md#5-the-new-version-takes-the-old-ones-place) ignores the signal, so that it can finish. It has 90 seconds, which is systemd's default. If that is not enough, the update helper installs the update again at the next start.

PadForge's unit has no order against NetworkManager. So the network can already be gone when the display tells the PC.

---

## On a running Pi

```bash
systemctl status 'padforge-embedded*'
systemctl cat padforge-embedded
sudo journalctl -b -u padforge-embedded
```

The first command shows which units run and since when, the second shows PadForge's unit together with changes of your own, and the third its log since the start of the Pi.

An update writes the units again, so a change in one of these files is lost. `sudo systemctl edit padforge-embedded` puts your lines into a file beside the unit, which the installer leaves alone. They count from the next `sudo systemctl restart padforge-embedded` on.

---

## When you change a right

- A new driver may find its device and fail to open it. If Debian gives the device's node to a group, add that group to `SupplementaryGroups=`. If the node belongs to root, as with libusb, add a line for the device to `70-padforge-embedded.rules`. After `sudo udevadm control --reload` the line counts for a device that is plugged in anew.
- What only root can do belongs in one of the helpers, as a request of its own with fixed fields.
- A new unit or rule file has to be named in [two scripts](installer-internals.md#when-you-change-the-installer).
- `test_update_helper.py` looks for four lines and fails if one is gone or stands twice: the two limits of PadForge's unit, the polkit answer to `set-self-linger` and the rule for `/dev/vcio`.

---

## What has been tried

These units run on Raspberry Pi 400s and have run on no other board. On one of them a keyboard made by software pressed Ctrl+Alt+Delete twelve times within a second, and the Pi ran on. A copy of the redirect on another port got 300 connections at once from one address, answered 34, and stayed open while systemd closed the others. Nobody has pressed the power button of a Raspberry Pi 5 with these settings.

---

## Related pages

- [Architecture Overview](architecture-overview.md): the programs behind these units and how they fit together.
- [Input Path](input-path.md#who-may-open-which-node): which node each kind of controller comes through.
- [Setup Network Internals](setup-network-internals.md): what the setup helper does.
- [Updates and Recovery Internals](updates-internals.md): what the update helper does.
- [Installer Internals](installer-internals.md): how the files of this page get into the system.

---

*Last updated for PadForge Embedded 7.0.0.*
