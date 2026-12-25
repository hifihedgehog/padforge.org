# Installer Internals

*What `install.sh` does step by step, in the card's image, on a system of your own and at each update, and which files it puts where.*

One shell script puts PadForge Embedded on a system. It runs on three occasions:

| Occasion | Who starts it | What is special |
|---|---|---|
| The card's image is built | The image build, inside the new system | No service runs there. The script installs and enables everything, and it starts when the card does. |
| A Raspberry Pi OS or Debian of your own gets PadForge Embedded | You, with `sudo` | The script starts everything at its end. If it had to change the mode of the USB-C port, the Pi has to restart first. |
| An update comes from the page | The [update helper](updates-internals.md#the-installation), as root | PadForge runs on until step 5 and starts again at the end. |

The script tells an image from a running system by the folder `/run/systemd/system`, which is there only while systemd runs the system.

[Installation](../start/installation.md#raspberry-pi-os-or-debian) has the commands for a system of your own and [what changes for you](../start/installation.md#what-the-installer-changes). To update by hand, run the same commands with a newer package.

---

## The package

`install.sh` comes in the package `padforge-embedded-COMMIT-arm64.tar.gz`, beside everything it installs. [Build and Publish](build-and-publish.md#build-the-package) shows how the package is made.

| In the package | Where it goes |
|---|---|
| `app`: the program with .NET's runtime, the speech recognizer, the sound decoders and the fonts | `/var/lib/padforge-embedded` |
| `lib`: SDL | `/usr/lib/padforge-embedded` |
| `src`: C sources | They are compiled into `/usr/lib/padforge-embedded`. Those of the kernel module go to `/usr/src`. |
| `web` and `assets`: the page, and the pictures and 3D models of controllers | `/usr/share/padforge-embedded` |
| `notices`: the licenses, and `VERSIONS` with the version of each part | `/usr/share/doc/padforge-embedded` |
| `update.json`: the update address, if the package has one | `/etc/padforge-embedded` |
| `packages`: the Debian packages that PadForge needs | Nowhere. The script reads it. |
| `arch`: the processor that the package is for | Nowhere. The script reads it. |
| Scripts, units and settings | [Files in the system](#files-in-the-system) lists them. |

---

## Options and refusals

| Option | What it does |
|---|---|
| `--no-start` | Installs everything and leaves PadForge off until the Pi's next start. A version that was running is stopped all the same. |
| `--keep-bootloader` | Leaves the bootloader and its settings alone |

The script looks at four things before it changes anything:

| What it finds | What it says |
|---|---|
| An option that it does not know | `unknown option` and the option |
| It does not run as root | `install.sh must run as root` |
| A system other than Debian 13 | `this script is for Debian 13 (trixie), not` and the system's name |
| A system for another processor | `this payload is for arm64, the system is armhf`, for example on a 32-bit Raspberry Pi OS |

It ends there, with exit code 2 for the option and 1 for the others. Raspberry Pi OS passes if it is the one based on Debian 13. The script goes by `VERSION_CODENAME` in `/etc/os-release`.

A second installation that starts while one is running waits for its end.

---

## The steps

The numbers are those of the comments in the script. Up to step 4 it prepares the new version, and the one that was there stays whole.

### 1. Packages

`tools/box-install/packages` names 23 Debian packages, each with its reason:

| What needs them | Packages |
|---|---|
| .NET | `libicu76`, `libssl3t64`, `tzdata` |
| Downloads over `https` | `ca-certificates` |
| SDL | `libudev1`, `libusb-1.0-0` |
| Commands that the program and the installer run | `procps`, `kmod`, `udev` |
| The Pi's name with `.local` | `avahi-daemon` |
| The setup network | `dnsmasq-base`, `iw`, `nftables`, `python3` |
| Bluetooth controllers | `bluez` |
| Sound | `libasound2t64`, `libsndfile1` |
| Text in many scripts on the screens of devices | `fonts-noto-core`, `fonts-wqy-microhei`, `fonts-motoya-l-cedar` |
| NFC readers | `pcscd`, `libccid`, `libpcsclite1` |

`gcc`, `libc6-dev` and `make` come in too, because a part of PadForge Embedded is compiled where it is installed. If a kernel lacks the module Raw Gadget, `dkms` and that kernel's headers come in as well. Where a package such as `linux-image-rpi-v8` keeps the kernel up to date, the script also installs its counterpart for the headers. So each later kernel brings its headers along.

NetworkManager is not on the list. The script works with the network that your system has, as [step 7](#7-the-setup-network) says.

This is the order:

1. `dpkg --configure -a` finishes what a power cut left half set up.
2. The package lists are read. If another program holds them, the script asks again every 5 seconds, 60 times at most. After any other failure it goes on with the lists that are there.
3. Packages that a power cut left half unpacked are installed again, because `apt` would count them as whole.
4. The packages are installed, without those that Debian only recommends. If that fails, `apt` repairs what is broken and the script tries once more. If it fails again and none of the packages is missing, the script goes on. That is how an update works without a network. If one is missing, the script ends.
5. `wpasupplicant`, `network-manager`, `firmware-brcm80211`, `bluez-firmware` and `openssh-server` are brought up to date where they are installed. They are open to the radio or the network, and on a card made from the image nothing else updates them.

A settings file in `/etc` that you have changed stays yours, and no package asks a question. The script installs no new kernel.

### 2. The account

PadForge runs as the system user `_padforge`. The script makes it with a group of the same name, the home `/var/lib/padforge-embedded` and no way to log in. Other users cannot open the home, which has mode 0750. The `_` in front keeps the name `padforge` free for an account of your own.

If there is a user `_padforge` with another home, the script takes it for somebody else's and ends.

The account is in no other group. The unit gives the program its groups when it starts, as [Services and Rights](services-and-rights.md) shows.

### 3. The new version beside the old one

Everything is made ready beside what is there, while the old version runs. If the card is full or a file does not compile, the script ends here and deletes what it has made.

The program goes into the folder `.program-new` in the home of `_padforge`. It lies in a home and not in `/usr` because PadForge keeps its settings beside its program. The script does everything in this folder as `_padforge` and not as root. It also writes `.program-files`, a list of the program's files, for the next update.

The C sources are compiled into `/usr/lib/padforge-embedded/.new`:

| File | What it is |
|---|---|
| `libwinshim.so` | [The Windows layer](windows-layer.md) |
| `libsdlbox.so` | The layer around SDL, with [the readers](device-readers.md) for devices that SDL does not read on Linux |
| `libsdlble.so` | The reader for Bluetooth LE controllers |
| `libboxscreen.so` | [The display](display-internals.md) and the video decoders |
| `usbip-gadget` | [The USB bridge](usb-bridge-internals.md) |

`gcc` gets `-O2`, `-fstack-protector-strong` and `-D_FORTIFY_SOURCE=3` for each of them. SDL, the page, the pictures and the notices come finished in the package and are copied beside the old ones.

### 4. Raw Gadget

The USB bridge needs the kernel module [Raw Gadget](usb-bridge-internals.md#raw-gadget). The package has its source at commit `8c6de54`, and DKMS builds it:

1. The script takes each folder in `/lib/modules` that belongs to an installed package as a kernel. It does not ask for the running kernel, since an image is built on another machine.
2. A kernel that has the module already gets none.
3. The source goes to `/usr/src/raw-gadget-8c6de54`.
4. DKMS builds the module for each kernel that lacks it. One that DKMS has installed already is left alone, unless `modinfo` cannot read it. A power cut can leave such a file.

A kernel whose headers are not installed gets no module, and the script says:

```text
install.sh: kernel 6.12.47+rpt-rpi-v8 has no headers installed, so Raw Gadget is not built for it
install.sh: update the system (apt full-upgrade), reboot into the new kernel and run this script again
```

This can happen on a system that has not been updated for a while, when the package archive no longer has the headers of its kernel. The installation goes on without the module. PadForge then runs, and your computer gets no controllers.

`dkms.conf` has `AUTOINSTALL="yes"`, so DKMS builds the module for each new kernel as it arrives. The module lies in `/lib/modules/KERNEL/updates/dkms`.

### 5. The new version takes the old one's place

PadForge is stopped here and starts again after step 8.

1. The new update helper goes in, and everything is flushed to the card.
2. The script writes the empty file `/usr/lib/padforge-embedded/.installing`. While this mark is there, the card can hold a mix of two versions. From now on the script ignores Ctrl+C and a closed terminal.
3. PadForge is stopped.
4. In the program's folder, the files that only the old version had are deleted. Then the new ones take their places.
5. The libraries, the page, the pictures and the notices follow.
6. DKMS drops other versions of Raw Gadget and installs the new one for each kernel.
7. The settings files go into `/etc`, and two units of Debian are masked. [Files in the system](#files-in-the-system) has both.

The new files are on the card already and only change their names, so this needs no room.

### 6. The USB-C port and the bootloader

This step runs only where one of Raspberry Pi's own kernels is installed, a package named `linux-image-rpi-` and something.

The script looks for a line that begins with `dtoverlay=dwc2,dr_mode=peripheral` in `/boot/firmware/config.txt`. If there is none, it copies the file to `config.txt.before-padforge-embedded` and adds this:

```text
[all]
# The USB-C port as a USB device port, for PadForge Embedded
dtoverlay=dwc2,dr_mode=peripheral
```

`[all]` makes the line count for every board, whatever section stands above it. The port changes at the next start of the Pi. In the card's image the line comes from [the image build](card-image-internals.md#the-two-partitions), which writes `config.txt` after the script has run.

Then `padforge-embedded-bootloader.service` goes in. It lays out the newest bootloader that the system has and turns network install off, and the board takes both at its next start. Once that has worked, the service does not run again. [Card Image Internals](card-image-internals.md#the-bootloader) has the details. `--keep-bootloader` leaves the service out. Updates from the page keep to that, and by hand you give the option again. If the system's package `rpi-eeprom` has no bootloader that is new enough for the USB-C port of a Raspberry Pi 5, the installer says so and names the command that updates the package.

### 7. The setup network

This step runs only where NetworkManager is installed, since the [setup network](setup-network-internals.md) is one of its connections. The setup helper, the redirect on port 80 and their units go in, with one settings file for NetworkManager and one for its dnsmasq. NetworkManager reads its file at its next start. The script does not restart it, because that would cut the Pi off from its network.

On a system whose network another program runs, all of this is left out. The Pi then opens no setup network, and the page is at port 8088 alone.

### 8. Updates and the services

1. If the package names an update address and the system has none, the script writes `/etc/padforge-embedded/update.json`. An address that is there stays. So does a file with `{}` in it, which turns the checks off. An empty file is what a power cut leaves, and it counts as none.
2. The units of the update helper and of PadForge go in, and both are enabled.
3. Everything is flushed to the card, and the mark `.installing` goes. From here on the new version is whole.

### The end on a running system

In an image the script is done now. On a running system it goes on:

1. systemd reads the new units. Bluetooth restarts if its settings have changed.
2. If another version of Raw Gadget is loaded, it is unloaded. Then `raw_gadget` and `uinput` are loaded.
3. The new udev rules are applied to the devices that are plugged in.
4. The settings for keyboards count from now on, and the text login on the display ends.
5. PlayStation controllers and Wii Remotes that Linux's own drivers hold go to `hid-generic`. Then the four drivers named in the table below are unloaded.
6. The setup helper, the redirect, the update helper and PadForge are started. If the script has changed `config.txt`, none of them starts before the Pi restarts.

One of these lines says how it ended:

```text
install.sh: installed and started
install.sh: installed. Reboot to start PadForge Embedded
install.sh: installed, not started
install.sh: installed into this root. PadForge Embedded starts at its first boot
```

The third comes with `--no-start`, the fourth in an image. The last line of all gives the page's address, which needs `:8088` at its end where [step 7](#7-the-setup-network) was left out. It also names `/var/lib/padforge-embedded/box.json`, the file with the access code. The log of an update from the page is `/var/lib/padforge-embedded-update/last-install.log`.

---

## Files in the system

Apart from its own folders, PadForge Embedded puts these files into the system:

| File | What it changes |
|---|---|
| `/etc/modules-load.d/padforge-embedded.conf` | `raw_gadget` and `uinput` are loaded at each start |
| `/etc/modprobe.d/padforge-embedded.conf` | `hid_playstation`, `hid_wiimote`, `hid_nintendo` and `pn533_usb` no longer load by themselves. PadForge reads those controllers itself, and NFC readers through `pcscd`. |
| `/etc/udev/rules.d/70-padforge-embedded.rules` | Controllers and other devices are open to PadForge |
| `/etc/udev/rules.d/49-padforge-embedded.rules` | Microsoft's wired Xbox One and Series controllers go to SDL before anything else opens them |
| `/etc/udev/rules.d/70-power-switch.rules` | Takes the place of systemd's file of this name. Only the board's own keys can switch the Pi off. |
| `/etc/sysctl.d/70-padforge-embedded.conf` | Turns the SysRq keys off, and lets a program have a receive buffer of up to 4 MiB, for the picture of a PC |
| `/etc/systemd/system.conf.d/padforge-embedded.conf` | Pressing Ctrl+Alt+Delete many times in a row forces no restart |
| `/etc/systemd/logind.conf.d/padforge-embedded.conf` | No console offers a text login |
| `/etc/systemd/system/getty@tty1.service` and `ctrl-alt-del.target` | Both are masked, as links to `/dev/null`. The first is the text login on the display, the second the restart by Ctrl+Alt+Delete. |
| `/etc/systemd/system/bluetooth.service.d/padforge-embedded.conf` | Starts Bluetooth with the file below, so your `main.conf` no longer counts |
| `/etc/bluetooth/padforge-embedded.conf` | Shorter intervals for Bluetooth LE controllers, and a search that leaves the radio time for Wi-Fi |
| `/etc/polkit-1/rules.d/70-padforge-embedded.rules` | PadForge may use NFC readers |
| `/etc/NetworkManager/conf.d/padforge-embedded.conf` | Wi-Fi no longer saves power, and NetworkManager no longer passes traffic from one network to another |
| `/etc/NetworkManager/dnsmasq-shared.d/padforge-embedded-setup.conf` | On the setup network, every name leads to the Pi |
| `/etc/systemd/system/padforge-embedded*` | The units |
| `/etc/padforge-embedded/update.json` | The update address, written once |
| `/boot/firmware/config.txt` | The mode of the USB-C port, written once |

Each run of the installer writes these files again, except for the last two. So a change of yours in one of them is gone after the next update. The installer leaves files with other names alone. [Services and Rights](services-and-rights.md) goes through the units and the rules.

---

## What an update keeps

In the program's folder the script deletes only the files on the old version's list. Everything else in `/var/lib/padforge-embedded` stays: PadForge's settings and profiles, the access code, and what you have added. [Updates and Recovery Internals](updates-internals.md#what-an-update-keeps) names more.

Two cases concern files that you put into this folder yourself:

- A file with the name of a new program file is overwritten.
- If you have a folder where the new program has a file, or the other way around, yours stays with `.old` after its name.

A run that is cut off in steps 5 to 8 leaves the mark `.installing`. After an update from the page the update helper then [repeats the installation](updates-internals.md#when-something-ends-in-the-middle) at the next start. After an installation by hand, run `install.sh` again. It can run as often as you like. Each run compiles the C sources again, and the kernel module only for a kernel that has none of this version.

---

## When you change the installer

- Each package brings its own `install.sh`, and an update runs the new one. The update helper that starts it is still the old one.
- A new Debian package is a line in `packages`.
- A new file for the system has to be named twice. `payload.sh` copies a fixed list of files into the package, and `install.sh` puts each in its place.
- The list `.program-files` covers the program's folder alone. If a new version no longer needs a library, a unit or a settings file, `install.sh` has to delete it by name, or it stays on every Pi that had it. The folders of the page and of the pictures are replaced as a whole.
- `put` is the function to use for a file outside the program's folder. It writes the file beside the old one, under a name that begins with a dot, and then renames it. A cut or a full card leaves the old file in place.

---

## Taking it off

There is no uninstaller. This stops PadForge and keeps it from starting again:

```bash
sudo systemctl disable --now padforge-embedded.service padforge-embedded-update.service \
    padforge-embedded-setup.service padforge-embedded-setup-redirect.socket
```

Without NetworkManager on your system, leave out the last two, which are not there. To have the USB-C port back, delete the added lines from `/boot/firmware/config.txt` and restart the Pi. The packages, the folders and the files in the table above stay until you delete them.

---

## The tests

`tools/box-image/preseed-test/update-test.sh IMAGE PACKAGE CASE` runs the package's `install.sh` twice in a copy of a card image, as an update of that card. It needs an x64 Debian that runs arm64 programs through qemu, and root. After each run it prints the exit code, whether the accounts changed, and every installed file that `_padforge` cannot read. The case says what the card holds before:

| Case | What it tries |
|---|---|
| `plain` | The card as it was built |
| `buyer` | A card whose settings from Raspberry Pi Imager made a user named `padforge` |
| `offline` | The second run has no network, and the package lists name a newer package that nobody can fetch. A third run lacks a package that it needs, and has to fail. |
| `clash` | The user `_padforge` has another home. The script has to refuse. |
| `fresh` | The user is gone, and its group is still there |

The image build is a run of the installer too, and GitHub builds an image for each push to `v7-dev`. The build [stops](card-image-internals.md#what-stops-a-build) when the script fails or leaves out the setup helper. It does not stop when a kernel gets no Raw Gadget for want of its headers. The two lines in [step 4](#4-raw-gadget) are then in the build's log.

Two more are in `tools/box-install`. `test_update_helper.py` cuts the part for the Wi-Fi, Bluetooth and SSH packages out of the script and runs it with a stand-in for `apt`. `keyboard-keys-test.py` runs on a Pi. It adds a keyboard that exists only in software and checks that Ctrl+Alt+Delete and the other special keys do nothing there.

---

## What has been tried

This script has put one build after another onto Raspberry Pi 400s, each over the one before. In a bare Debian 13 with Raspberry Pi's two 64-bit kernels, DKMS built the module for both. A run that was cut off in the middle has been tried in Debian on a PC, not on a Pi. Nobody has installed PadForge Embedded on a Raspberry Pi OS that somebody had been using, or on another board, and no kernel update has yet come to a Pi that has it.

---

## Related pages

- [Installation](../start/installation.md): the card, and the commands for a system of your own.
- [Services and Rights](services-and-rights.md): what the installed units may do, and the udev rules one by one.
- [Updates and Recovery Internals](updates-internals.md): how an update reaches the installer.
- [Card Image Internals](card-image-internals.md): the image that the installer runs in.
- [Build and Publish](build-and-publish.md): how the package is made.

---

*Last updated for PadForge Embedded 7.0.0.*
