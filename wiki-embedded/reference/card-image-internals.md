# Card Image Internals

*How the image on the card is built, what lies on its two partitions, and what a Pi does with them between power and the page.*

One image serves all five boards. It is Debian 13 for 64-bit ARM without a desktop, put together by `rpi-image-gen`, Raspberry Pi's own image builder. PadForge Embedded gets into it through `install.sh`, the same installer that you can run on a system of your own. What that script does is on [Installer Internals](installer-internals.md), and the commands for a build are on [Build and Publish](build-and-publish.md).

---

## The files

They are in the folder `tools/box-image` of the repository.

| File | What it does |
|---|---|
| `config/raspberry-pi.yaml` | The recipe: the board, the sizes of the partitions and the list of layers |
| `layer/padforge-embedded-network.yaml` | The packages that NetworkManager needs, and where it comes from |
| `layer/padforge-embedded-firstboot.yaml` and its folder | What a card does at its first start |
| `layer/padforge-embedded.yaml` and its folder | PadForge Embedded, and its lines for `config.txt` |
| `build.sh` | Builds the image |
| `rpi-preseed-deb.sh` | Builds the Debian package that applies Raspberry Pi Imager's settings |
| `manifest.py` | Writes the entry that Raspberry Pi Imager reads |
| `sources.sh` | Finds the source of every package in the image |
| `release.sh` | Runs all of these and puts the files of a release into one folder |

The other files there are [tests](#the-tests).

---

## How an image comes about

```mermaid
flowchart LR
    P["payload.sh<br/>PadForge Embedded as a package"] --> B["build.sh"]
    R["rpi-preseed-deb.sh<br/>the package for Imager's settings"] --> B
    B --> G["rpi-image-gen<br/>installs Debian's packages,<br/>runs the scripts of each layer,<br/>packs two partitions"]
    G --> I["padforge-embedded.img"]
    I --> Z["padforge-embedded.img.zst"]
    Z --> M["manifest.py<br/>the entry for Raspberry Pi Imager"]
    I --> S["sources.sh<br/>image-sources.txt"]
```

1. `build.sh` takes the package of a version, which `payload.sh` made. It builds the package `rpi-preseed` from its source and starts `rpi-image-gen` with the recipe.
2. `rpi-image-gen` sorts the layers by what they need from each other. It has `mmdebstrap` install the packages into an empty folder and runs the scripts of each layer there. Such a script can use the folder as its root, so `install.sh` runs in it as it does on a Pi.
3. The folder is packed into two partitions in one file, `padforge-embedded.img`.
4. `release.sh` compresses that file with `zstd`, writes the entry for Raspberry Pi Imager, lists the source of the packages and adds `SHA256SUMS`.

No Raspberry Pi is needed for this. It runs on Debian or Ubuntu, on an arm64 or an x64 machine. An x64 machine also needs `qemu-user-binfmt`, which lets it run programs for ARM.

### What is fixed and what moves

| Part | Version |
|---|---|
| `rpi-image-gen` | Commit `bb0ac52a73c5` |
| `rpi-preseed` | Commit `01a35dedbd7e`, packed as version `0.2.2~git20261206.01a35de` |
| Raw Gadget, which comes in the package of PadForge Embedded | Commit `8c6de5448ef2` |
| The packages of Debian 13 and of Raspberry Pi | The newest on the day of the build |

`tools/sources.sh` holds the commits and fetches them. The packages move on from build to build, and `image-sources.txt` records the version of each one.

Raspberry Pi's archive has `rpi-preseed` as well. Its version 0.2.1 gave the first user a new name in `/etc/passwd` alone, and the password and the groups stayed with the old name. The number of the version built here lies between 0.2.1 and 0.2.2, so a released 0.2.2 takes its place at the next upgrade.

### The layers

A layer is a file that names packages and scripts. The recipe names these:

| Layer | What it brings |
|---|---|
| `rpi4` | The kernel, the firmware of all 64-bit boards and Raspberry Pi's bootloader tools |
| `image-rpios` | The two partitions |
| `debian-trixie-arm64-multi`, `rpi-debian-trixie` | Debian 13 and Raspberry Pi's package archive |
| `rpi-misc-utils`, `rpi-essential-base`, `rpi-misc-skel` | `raspi-config`, small tools such as `nano` and `wget`, and `/etc/hosts` |
| `systemd-timesyncd` | The time from the network |
| `network-manager`, `padforge-embedded-network` | NetworkManager, `wpa_supplicant`, and the names `eth0` and `wlan0` |
| `wireless-regulatory` | The radio rules of each country |
| `openssh-server` | The SSH server |
| `rpi-preseed` | The program that applies Raspberry Pi Imager's settings |
| `padforge-embedded-firstboot` | What a card does at its first start |
| `padforge-embedded` | PadForge Embedded through `install.sh`, and the mode of the USB-C port |

Three of them are this project's own. The others come with the builder. Packages that another one only recommends are left out, and so are translations. The license text of each package stays.

NetworkManager comes from Debian and not from Raspberry Pi, whose build of it also brings `netplan`. The Pi keeps each network in a file of NetworkManager's own, so it has no use for that. The rule for this is a file in `/etc/apt/preferences.d`. It stays on the card, so an upgrade keeps Debian's build too.

### One kernel for five boards

The card holds one kernel, `kernel8.img` from the package `linux-image-rpi-v8`. A Raspberry Pi 5 looks for `kernel_2712.img` first and takes `kernel8.img` when that file is missing. So every board runs the same kernel, whose memory pages have 4 KB. The builder's layer for the Raspberry Pi 5 would put `kernel_2712.img` alone on the card, and no Raspberry Pi 4 starts that.

The kernel first starts a small system from a file, the initramfs, which then opens the card. The builder leaves the choice of that file to the bootloader with `auto_initramfs=1`. A Raspberry Pi 5 whose bootloader is older than May 8, 2025 then picks the file by the board and not by the kernel. So `config.txt` names it here: `initramfs initramfs8 followkernel`.

### What stops a build

A build ends with an error in each of these cases:

- `install.sh` fails, or the setup helper is not turned on after it.
- The `rpi-preseed` in the image is not the one that was just built.
- The initramfs would not grow the second partition, or cannot run one of the programs this takes: `sh`, `cat`, `lsblk` and `parted`.
- The kernel's command line is not one line with the word `resize` in it exactly once.
- An update address that is given to the build itself is not `https`.

`release.sh` also refuses a package that was made from another commit than the checkout it runs in, or that has no version or a different update address.

---

## The two partitions

| | First partition | Second partition |
|---|---|---|
| Label | `BOOT` | `ROOT` |
| Folder on the Pi | `/boot/firmware` | `/` |
| File system | FAT | ext4 with a journal |
| Size in the image | 512 MiB | 8 GiB |
| Size after the first start | 512 MiB | The rest of the card, up to 2 TiB |
| What is on it | Firmware, kernel, initramfs, `config.txt`, `cmdline.txt` | Debian, PadForge Embedded and your settings |

The image has 9,135,194,112 bytes, so a card of 8 GB is too small and one of 16 GB is the smallest that fits. Compressed it has about 0.6 GB.

The Pi finds the partitions by their labels, and only on the medium it started from. Another card with the same labels in a USB reader is not mistaken for them.

### `config.txt` and `cmdline.txt`

`config.txt` is for the bootloader. The builder puts it together from pieces, and two of them are this project's own:

```ini
initramfs initramfs8 followkernel

[all]
dtoverlay=dwc2,dr_mode=peripheral
```

The last line turns the USB-C port into a device port. Without it, your computer sees no controller.

`cmdline.txt` holds the words that the kernel is started with. On a freshly written card they are:

```text
console=serial0,115200 console=tty1 fsck.repair=yes rootwait root=/dev/disk/by-slot/system resize
```

`fsck.repair=yes` lets the check of the second partition repair damage without a question. `resize` is there until that partition has grown.

### What each card gets for itself

Some things must not be the same on two cards. The image does not have them, and each card gets its own at the first start:

| Thing | Where it comes from |
|---|---|
| The machine ID, `/etc/machine-id` | systemd |
| The keys of the SSH server | `ssh-hostkeys-generate.service` |
| The Pi's name | Raspberry Pi Imager or [the serial number](#the-name) |
| The access code of the page | PadForge |

The first user is called `pi`. It has neither a password nor a key, so nobody can log in until Raspberry Pi Imager's settings give it one. The SSH server is off. The clock runs on London time, the builder's default, until Imager's settings name another zone. PadForge itself takes the time zone of the browser that opened its page last.

---

## What Raspberry Pi Imager reads

Raspberry Pi Imager offers its settings only for an image whose entry says how the image takes them. A file on your disk has no such entry. So a release has the small file `padforge-embedded.rpi-imager-manifest`, which opens in Imager. Shortened, it looks like this:

```json
{
  "imager": {"devices": [
    {"name": "Raspberry Pi 5", "tags": ["pi5-64bit"]},
    {"name": "Raspberry Pi 4", "tags": ["pi4-64bit"], "default": true}
  ]},
  "os_list": [{
    "name": "PadForge Embedded",
    "url": "https://github.com/hifihedgehog/PadForge-Embedded/releases/download/v7.0.0/padforge-embedded.img.zst",
    "extract_size": 9135194112,
    "init_format": "rpi-preseed",
    "devices": ["pi5-64bit", "pi4-64bit"],
    "capabilities": []
  }]
}
```

- `init_format` has Imager offer its settings and write them to the file `rpi-preseed.toml` on the first partition.
- `devices` names two families of boards. The Compute Modules are not in the list.
- `capabilities` is empty on purpose. One of them would have Imager offer a USB mode of its own for the port that carries your controllers.
- The whole entry also has the size and the SHA-256 of the download and of the unpacked image. `manifest.py` measures both.

The script takes any address, so you can write an entry for an image that you built yourself:

```bash
python3 manifest.py padforge-embedded.img.zst file:///home/you/padforge-embedded.img.zst mine.rpi-imager-manifest
```

---

## The source of the packages

Many of the packages are under licenses such as the GPL, which ask whoever gives a program away for its source. `sources.sh` finds it:

1. It reads the package database out of the image. That names each package, the source it was built from and the sources built into it.
2. It asks the archives that the image itself names, and checks the answers with the keys in the image.
3. It writes `image-sources.txt`: each source with its version, and for each of its files the SHA-256 and the address.

For Debian the address leads to `snapshot.debian.org` at the time the image was made, because Debian's archive drops a version when the next one comes. If an archive no longer has a version, the script ends with an error. So it has to run when the image is made.

With `fetch` it also downloads every file and packs them into `image-sources-debian.tar` and `image-sources-raspberrypi.tar`, more than 2 GB together. `rpi-preseed` is not in the list, since it was built from a clone. The file `NOTICES` names its source.

---

## The first start

A new card does more at its first start than at any later one. Each part has a unit of its own, and most of them turn themselves off when they are done:

| Unit | When it runs | What ends it |
|---|---|---|
| `padforge-embedded-resize.service` | Until the file system has grown | Turns itself off |
| `rpi-preseed.service` | While `rpi-preseed.toml` is there and has not been applied | The file `/var/lib/rpi-preseed/applied` |
| `padforge-embedded-hostname.service` | Until it has run once | Turns itself off |
| `ssh-hostkeys-generate.service` | At each start, for keys that are missing | |
| `padforge-embedded-sshswitch.service` | At each start | |
| `rpi-eeprom-update.service` | At each start, from Raspberry Pi | |
| `padforge-embedded-bootloader.service` | Until it has worked once | The file `/var/lib/padforge-embedded-bootloader/done` |
| `padforge-embedded-usbport.service` | At each start, until it finds a Raspberry Pi 5 with an old bootloader | Turns itself off |

### The second partition grows

1. The initramfs runs a script before it opens the second partition. If the command line has the word `resize`, `parted` moves the end of that partition to the last sector of the card. On a larger card it stops at 2 TiB, the limit of this kind of partition table.
2. The rest of the start goes on, and `systemd-growfs-root.service` grows the file system while it is in use.
3. When that has worked, `padforge-embedded-resize.service` takes the word off `cmdline.txt`. The card's free space is trimmed after that.

Neither the network nor PadForge waits for this, except on a Raspberry Pi 5 that [restarts](#a-raspberry-pi-5-restarts-once). A system that does not lie on partition 2 is left alone.

### Imager's settings

`rpi-preseed.service` applies `rpi-preseed.toml` before the network, avahi and the logins start:

| Setting | What the Pi does with it |
|---|---|
| Hostname | Writes it to `/etc/hostname` and `/etc/hosts` |
| User name and password | Gives them to the user `pi`, whose folder moves along |
| SSH | Adds your public key, and leaves a file named `ssh` for [the step below](#ssh) |
| Wi-Fi | Writes `/etc/NetworkManager/system-connections/preconfigured.nmconnection` |
| Time zone and keyboard | Sets both |

Once everything is applied, the passwords in the file on the first partition are written over. If a setting fails, the others still count, and the next two starts try again. A user name that Debian already uses for something else fails in this way. After the third try the passwords are written over all the same. A file that cannot be read as settings is not tried again until it changes.

This project adds two things to Raspberry Pi's unit. NetworkManager and avahi wait until the unit is done, because NetworkManager could otherwise read its list of networks before the new one is in it. And the new name takes effect at once and not at the next start.

### The name

Without a name from Imager, every card would call itself `padforge-embedded`, and two of them on one network would answer to the same name. So `padforge-embedded-hostname.service` adds the last four characters of the board's serial number, as in `padforge-embedded-1a2b`. It does so only while `/etc/hostname` still has the name from the image and `rpi-preseed` has applied none. NetworkManager, avahi, Bluetooth and PadForge start after it.

### SSH

`padforge-embedded-sshswitch.service` looks for a file named `ssh` or `ssh.txt` on the first partition. If one is there, it turns the SSH server on and deletes the file. Imager's settings leave that file when you turn SSH on. One that you put there yourself has the same effect, at any start.

### The bootloader

The bootloader is not on the card. It lies in a memory chip on the board, together with its settings. Two services can replace it:

- `rpi-eeprom-update.service` replaces a bootloader that Raspberry Pi counts as too old.
- `padforge-embedded-bootloader.service` turns off network install, which loads a system over a network cable. With it on, the bootloader starts the USB ports and looks for a keyboard at each start. On a Raspberry Pi 400 with a controller in a port that took about a minute. The service does this once for a card, so a change you make later stays.

Neither writes the chip itself. They lay the new image on the first partition, and `recovery.bin` beside it writes the chip at the next start. On a Raspberry Pi 5 Raspberry Pi's tools would write it at once, and a cable pulled in that moment could leave a board that does not start any more. `RPI_EEPROM_IMMEDIATE_UPDATE=0` stops them from doing so. `recovery.bin` runs at every start until it is done, so a cut there does no harm.

The boot order stays as it is, and so does a bootloader with `FREEZE_VERSION=1` in its settings.

### A Raspberry Pi 5 restarts once

On a Raspberry Pi 5 the bootloader agrees with your computer on the power at the USB-C port. A bootloader from before September 23, 2026 does not say that the Pi has data for the computer too. Some computers then leave the data off, and nothing that runs on the Pi later can turn it on.

`padforge-embedded-usbport.service` compares the time at which the bootloader was built. If it is too old, the service does this:

1. It waits until the newest bootloader lies on the card.
2. It waits for Imager's settings, the name and the growing file system.
3. It turns itself off, so that a board that keeps its old bootloader restarts once and not each time.
4. It restarts the Pi. If the card has no bootloader that is new enough, there is nothing to restart for, and this step is left out.

The setup network and PadForge start after this service, so the restart interrupts nobody. After five minutes they start all the same. On every other board the service ends at once. It stays on there, since a card can move to another Pi.

---

## From power to the page

```mermaid
flowchart TD
    A["Power"] --> B["Bootloader on the board<br/>finds the card and reads config.txt"]
    B --> C["kernel8.img with initramfs8<br/>and the board's device tree, USB-C in device mode"]
    C --> D["initramfs<br/>checks the second partition and opens it"]
    D --> E["systemd<br/>both partitions, udev, the modules raw_gadget and uinput"]
    E --> F["NetworkManager, avahi, Bluetooth"]
    E --> H["gadget-run --rest<br/>keeps the USB-C port quiet"]
    F --> G["Setup helper<br/>opens a network of its own when there is none"]
    H --> I["PadForge<br/>starts its services and opens port 8088"]
    I --> J["Your computer sees the controllers"]
    I --> K["The page answers"]
    F --> K
    G --> K
```

PadForge does not wait for the network. A Pi without one plays all the same, and the page is there as soon as the network is.

The USB-C port is in device mode before PadForge runs, and it tells your computer from the start on that a device is there. Windows would list an unknown device about 20 seconds later. So the unit of PadForge first quiets the port, until there is a controller to present. [Services and Rights](services-and-rights.md) goes through that unit line by line.

---

## What a power cut can do

Most people switch a Pi off by pulling its plug, and a Pi that gets its power from your computer goes off with it. So a cut can come at any time. These are the places where something could be half written:

| What is being written | What protects it | After a cut |
|---|---|---|
| Any file on the second partition | The journal, and a check at each start | Changes of about the last 30 seconds can be gone, since the partition is mounted with `commit=30` |
| PadForge's settings | The new file is written beside the old one, flushed, and then takes its name | The old file or the new one is there, whole. A change of the last 30 seconds can be gone. |
| The access code and what belongs to it | The same, and the folder is flushed too | What was saved is there |
| The size of the second partition | The word `resize` goes last | The next start does both steps again |
| Imager's settings | Each file is flushed as it is written, and only then do the settings count as applied | The next start applies them again |
| The name | `/etc/hostname` is written last | The next start writes both files again |
| SSH turned on | The file `ssh` is deleted last | The next start turns it on again |
| The bootloader | The new one waits on the card until `recovery.bin` has written it | `recovery.bin` writes it again |
| An update of PadForge Embedded | A mark lies on the card while old and new files are mixed | The update helper [installs it again](updates-internals.md#when-something-ends-in-the-middle) |

The setup network leaves nothing behind, since its profile is only in memory.

The first partition has no journal. After the first start little is written there: a bootloader, and a new kernel when you upgrade Debian. Leave the Pi on its power until such an upgrade has ended.

---

## The tests

| Test | What it does |
|---|---|
| `test_firstboot.py` | Runs the scripts for the name, SSH and the Raspberry Pi 5 against stand-ins for `systemctl` and the bootloader tools. It cuts the name off between its two files, and gives a card to another board. |
| `resize-test.sh` | Unpacks an image to the size of a large card and grows it twice with the image's own initramfs |
| `resize-tryboot.sh`, `resize-order-test.sh` | Do the same on a Pi, and record which unit waited for which |
| `preseed-test/sandbox.sh` | Applies the file that Imager writes to a copy of the image, with a new user, without SSH, or with a name that is taken |
| `preseed-test/update-test.sh` | Runs `install.sh` twice in a copy of the image, with and without a network |
| `power-pull.py` | Resets a Pi at rest and just after a save, and compares what comes back |
| `ap-test` | Tries the setup network between two Pis |

---

## What has been tried

Two Raspberry Pi 400s have started from cards with an image built this way. On cards of 1 TB the second partition filled the card at the first start while the rest went on, and one freshly written card was set up from a phone as far as the open page. Twelve resets that threw away what was not yet written left the settings and the saved network whole. Nobody has started the card in a Raspberry Pi 4, 5, 500 or 500+, given it settings in Raspberry Pi Imager itself, or pulled the plug while its first partition was being written.

---

## Related pages

- [Installer Internals](installer-internals.md): what `install.sh` puts into the image.
- [Services and Rights](services-and-rights.md): the units that run after the start.
- [Setup Network Internals](setup-network-internals.md): what a Pi without a network does next.
- [Build and Publish](build-and-publish.md): the commands for a build and a release.
- [Raspberry Pi Boards](../devices/raspberry-pi.md): the five boards and their ports.

---

*Last updated for PadForge Embedded 7.0.0.*
