# Build and Publish

*How to build PadForge Embedded from an empty folder, how GitHub builds each push, how a release is made, how the program moves to a newer PadForge, and what a version of your own needs.*

The build gives two files:

- The package, `padforge-embedded-COMMIT-arm64.tar.gz`. It holds the program, the page and the installer. An installed Pi updates itself with it, and it installs by hand on Debian 13.
- The image, `padforge-embedded.img.zst`. It is a whole card: Debian 13 with the package installed.

COMMIT is the short hash of the commit that was built. With [the tools](#what-you-need) installed, these commands make both files. Start in a new folder, because the build puts its own folders beside the repository.

```bash
git clone https://github.com/hifihedgehog/PadForge-Embedded
cd PadForge-Embedded
bash tools/sources.sh
bash tools/inputs.sh
bash tools/box/build.sh
UPDATEFEED=https://api.github.com/repos/OWNER/NAME bash tools/box-install/payload.sh ../out
RPI_IMAGE_GEN=$PWD/../sources/rpi-image-gen RPI_PRESEED=$PWD/../sources/rpi-preseed \
    bash tools/box-image/release.sh ../out/padforge-embedded-COMMIT-arm64.tar.gz \
    ../sources ../work-image ../release
```

`UPDATEFEED` ends in the GitHub account and the name of the repository where an installed Pi looks for updates. If that is another one than hifihedgehog/PadForge-Embedded, `release.sh` needs it in `REPO` too.

GitHub runs the same commands [for each push to `v7-dev`](#how-github-builds-a-push), the branch where the work goes on. `main` takes the commits that become a release. A new clone stands on `main`, and `git checkout v7-dev` takes it to the newest state.

## What goes into the program

PadForge's own source is not in the repository. The build clones PadForge and compiles it together with the Pi's own code in `tools`. [Architecture Overview](architecture-overview.md#the-source-folders) says what each folder there holds.

Two lists in `tools/box/model` say what comes from PadForge. `closure.txt` names about 900 files that are compiled whole. `lines.json` has more than 200 pieces of about 160 other files, which do not compile whole for the Pi. A piece copies ranges of lines, and most pieces have lines of the Pi's own between them. [The Windows Layer](windows-layer.md) says what becomes of the calls to Windows that remain.

## What you need

| To build | System | Tools |
|---|---|---|
| The package | Linux, or Windows with Git Bash | git, bash, Python 3 and the .NET SDK 11.0.101 |
| The inputs, which are native libraries, the speech model and the controller art | Debian 13 on an x64 machine | The first list below |
| The image | Debian or Ubuntu, on an arm64 or an x64 machine | The second list below |

So one x64 machine with Debian 13 builds everything. On Windows you can build the package once the folder `inputs` is there, and Debian 13 in WSL can make that folder.

For the inputs:

```bash
sudo apt install git make cmake automake autoconf libtool python3-brotli \
    gcc-aarch64-linux-gnu g++-aarch64-linux-gnu gfortran-aarch64-linux-gnu
```

For the image, after the sources are cloned:

```bash
sudo ../sources/rpi-image-gen/install_deps.sh
sudo apt install debhelper dpkg-dev zstd
```

On an x64 machine the image also needs the package `qemu-user-binfmt`, which runs the Pi's programs there. Build the image as an ordinary user, with the repository on a Linux file system.

`global.json` names the .NET SDK and lets no other one build. The SDK decides which .NET 10 runtime goes into the package, and the program's HTTP listener is compiled from the source of that very runtime. For another SDK see [Take a newer .NET](#take-a-newer-net). The NuGet packages come from nuget.org, at the versions that the project files name.

Run every command from the root of the repository. `dotnet` looks for `global.json` from the folder it is started in.

## The folders beside the repository

| Folder | Variable | What it holds |
|---|---|---|
| `../sources` | `SOURCES` | Clones of the projects that the program is built from |
| `../inputs` | `INPUTS` | What `inputs.sh` makes |
| `../work` | `CORE` | PadForge's source as it is compiled, the compiled libraries and the logs |

Set the variable to use another place. To set it for good, write the file `tools/local.sh`, which git ignores:

```bash
: "${SOURCES:=/data/clones}"
: "${INPUTS:=/data/inputs}"
: "${CORE:=/data/work}"
```

The scripts for the sources, the inputs and the package read this file if it is there. Written like this, it leaves a variable alone that you set in front of a command. `PADFORGE` and `HIDMAESTRO` name two clones for `build.sh` alone. The scripts for the image do not read the file and take their folders as arguments.

## From an empty folder to a card

### Get the sources

```bash
bash tools/sources.sh
```

The script clones 17 projects, each at one commit and without its history:

| Folder in `sources` | At | Read by | What it is for |
|---|---|---|---|
| `PadForge` | the commit in `tools/box/padforge.source` | program, inputs | PadForge's code, the controller art and the speech model |
| `HIDMaestro` | `927e13db0` | program | The profiles, descriptors and reports of the virtual controllers |
| `SDL-hifihedgehog` | `7bd9f1398` | program, inputs | SDL, and the protocol files for the Pi's own controller readers |
| `dotnet-dotnet-v10.0.16` | `v10.0.16` | program | The source of .NET's HTTP listener |
| `raw-gadget` | `8c6de5448` | program | The kernel module behind the USB port |
| `Tmds.DBus` | `rel/0.95.2` | program | The license of the D-Bus library |
| `Selawik` | `89362e847` | program | The license of the display's font |
| `FFmpeg` | `bfc1195a2`, release 7.1.6 | program, inputs, image | The decoders of sound files |
| `vosk-api`, `kaldi-vosk`, `openfst-vosk`, `clapack-vosk`, `OpenBLAS` | Vosk 0.3.38 and what it is built on | inputs | The speech recognizer |
| `SteamKit`, `SteamTracking-Protobufs` | SteamKit2 3.5.0 | image | The source of SteamKit2, which a release offers |
| `rpi-image-gen` | `bb0ac52a7` | image | Raspberry Pi's image builder |
| `rpi-preseed` | `01a35dedb` | image | Applies the settings from Raspberry Pi Imager at the first start |

`tools/sources.sh` holds this list with the full hashes, and .NET's tag stands in `tools/box/httplistener/BoxHttpListener.csproj`. With the word `program`, `inputs` or `image` behind it, the script takes only what that step reads.

A clone of your own can stand in `sources` under the same name, as long as it holds the commit. `Selawik`, `rpi-image-gen` and .NET's source also have to be checked out at it, because the build reads these three as they lie there.

If the last line is `not every source is there`, the lines above it say why. A clone that the network cut off ends in `.part`, and the next run makes it again. A finished clone that lacks the commit is left alone. Fetch the commit into it, or delete the folder.

### Make the inputs

```bash
bash tools/inputs.sh
```

| In `inputs` | What it is | Made by | Time |
|---|---|---|---|
| `sdl/libSDL3.so.0` | SDL from PadForge's fork | `tools/box-install/sdl-build.sh` | |
| `ffmpeg/libboxsound.so` | The decoders of AAC, M4A and WMA files | `tools/libboxsound/build-libboxsound.sh` | Under a minute on 32 cores |
| `vosk/libvosk.so` | The speech recognizer | `tools/libvosk/build-libvosk.sh` | Five minutes on 32 cores, half an hour on GitHub's machine |
| `vosk/PadForge.VoiceModels.vosk-model-small-en-us-0.15.zipbr` | PadForge's English speech model, packed | `tools/libvosk/pack-model.py` | About three minutes on one core |
| `assets/img`, `assets/models` | PadForge's 2D pictures as they are, and its 3D models in 40 bundles for the browser | `tools/box/pack3d.py` | |

All of it takes about 40 minutes on GitHub's machine. Each library and the model have their SHA-256 beside them, and `assets.sha256` lists the art. The package script compares them.

Run again, the script makes only what has changed. For each part it keeps a file in `inputs` that holds what the part was made from, such as `sdl.made`. The script looks at nothing else. If a library is lost or damaged, delete the `.made` file of its part and run the script again.

SDL is built with two changes for the Pi, which `tools/box-install/sdl-box.h` holds. Both are about Wii controllers: SDL's driver turns the Motion Plus on, as it does on Windows, and a Wii Remote that holds a Nunchuk is not hidden.

On an x64 machine with another Linux, Docker can make the inputs in a Debian 13 container. This is the command that GitHub's build uses:

```bash
docker run --rm -v "$(dirname "$PWD"):/build" -w "/build/$(basename "$PWD")" debian:trixie bash -c '
  set -e
  apt-get -qq update
  apt-get -qq install -y git make cmake automake autoconf libtool python3-brotli \
    gcc-aarch64-linux-gnu g++-aarch64-linux-gnu gfortran-aarch64-linux-gnu > /dev/null
  bash tools/inputs.sh
  chown -R "$0" /build/inputs' "$(id -u):$(id -g)"
```

### Build the package

```bash
bash tools/box/build.sh
UPDATEFEED=https://api.github.com/repos/OWNER/NAME bash tools/box-install/payload.sh ../out
```

`build.sh` puts into `../work` what the program is compiled from:

- `pf`: PadForge's source. The script stops if the files are not the ones that `tools/box/padforge.source` names by their tree's hash.
- `dll/PadForge.Engine.dll`: PadForge's Engine, compiled for plain .NET.
- `dll/HIDMaestro.Core.dll`: HIDMaestro's core, compiled the same way.

What is there already stays until something it is made from changes. If a library does not build, the reason is in `../work/logs`.

`payload.sh` compiles the program for arm64 and packs it. .NET's runtime goes in, so the Pi needs none of its own. The program is compiled ahead of time, because .NET would otherwise compile each method on the Pi when it first runs. `../out` then has a folder and the same folder as a `.tar.gz`:

| In the package | What it is |
|---|---|
| `app` | The program with .NET's runtime, the speech recognizer, the sound decoders and the fonts |
| `lib` | SDL |
| `src` | The C sources that the installer compiles: the Windows layer, the controller readers, the display and the video decoders, the USB bridge and Raw Gadget |
| `web`, `assets` | The page and the controller art |
| `notices` | The licenses |
| `VERSIONS` | What went in |
| `update.json` | The update address |
| `install.sh` and the files beside it | The installer, the helpers, the services and their settings |

`VERSIONS` begins like this. Its other lines name the versions or the checksums of SDL, the art, the libraries and the runtime.

```text
box c4a1b2d
page c4a1b2d
version 7.0.0
build r3690
PadForge 7c6027999
raw-gadget 8c6de54
```

`payload.sh` packs what is committed, so it refuses to run while a file under `tools` is changed or new. These are the other reasons why it stops:

| It stops because | What to do |
|---|---|
| The clone lacks its history, so the commits cannot be counted | `git fetch --unshallow` |
| `../work/pf` is not the source that `padforge.source` names | Run `build.sh` |
| A file in `inputs` does not match its SHA-256 | Delete the part's `.made` file and run `inputs.sh` |
| The source of .NET is not that of the runtime | [Take a newer .NET](#take-a-newer-net) |
| The program does not compile | Read `../work/logs/payload-COMMIT.log` |

The update address has to begin with `https://` and holds no query and no sign-in. Without `UPDATEFEED` the package has no address, and a Pi that is installed from it looks for no updates.

### Build the image

```bash
RPI_IMAGE_GEN=$PWD/../sources/rpi-image-gen RPI_PRESEED=$PWD/../sources/rpi-preseed \
    bash tools/box-image/release.sh ../out/padforge-embedded-COMMIT-arm64.tar.gz \
    ../sources ../work-image ../release
```

Four things have to be right before it starts:

- The package is of the commit that is checked out, and the checkout has no changed and no new file.
- `../work-image` and `../release` do not exist yet. So nothing of an earlier build gets into a release.
- The package has the update address of the repository that `REPO` names, hifihedgehog/PadForge-Embedded unless you give another.
- The image builder works under user ids of its own, which have to get through your home folder if the repository lies in it. GitHub's build runs `sudo chmod o+x "$HOME"` for that.

The script builds the image with the package in it, compresses it, and gathers the source that the licenses ask for. `../release` then holds:

| File | What it is |
|---|---|
| `padforge-embedded.img.zst` | The image |
| `padforge-embedded.rpi-imager-manifest` | Its entry for Raspberry Pi Imager |
| `padforge-embedded-COMMIT-arm64.tar.gz` | The package |
| `ffmpeg-7.1.6-source.tar.gz`, `steamkit2-3.5.0-source.tar.gz` | The source of two libraries |
| `image-sources.txt` | The source files of every Debian and Raspberry Pi package in the image, with their SHA-256 and addresses |
| `image-sources-debian.tar`, `image-sources-raspberrypi.tar` | These files, more than 2 GB |
| `SHA256SUMS` | The checksums of all the others |

For an image of your own, `IMAGE_SOURCES=list` in front of the command leaves the two large archives out. `tools/box-image/build.sh` makes the image and nothing else:

```bash
RPI_IMAGE_GEN=$PWD/../sources/rpi-image-gen RPI_PRESEED=$PWD/../sources/rpi-preseed \
    sh tools/box-image/build.sh ../out/padforge-embedded-COMMIT-arm64.tar.gz "$PWD/../work-image"
```

It leaves `padforge-embedded.img` one folder below `../work-image`. [Card Image Internals](card-image-internals.md) says what is in the image and what happens at the first start.

### Try it on a Pi

Raspberry Pi Imager asks for a name, a user, Wi-Fi and SSH only when the image has an entry, and a bare image file has none. The entry holds the image's address, which can be a file on the machine where Imager runs (`file:///C:/...` on Windows). Put it in front of the command that calls `release.sh`:

```bash
IMAGE_URL=file:///home/you/release/padforge-embedded.img.zst
```

Then open the finished `.rpi-imager-manifest` with a double click.

The entry is a JSON file, and Imager reads the image from the address in its line `url`. So a copy with another address in that line does the same for an image that is built already.

The package installs on a Pi that already runs. Unpack it there and run `sudo ./install.sh` in its folder, as [Installation](../start/installation.md#raspberry-pi-os-or-debian) describes. The Pi keeps the update address that it has. If that belongs to another repository than yours, change `/etc/padforge-embedded/update.json`, or the Pi goes on asking there. [Updates and Recovery Internals](updates-internals.md#an-update-address-of-your-own) shows how to try an update before you publish it.

## What comes out the same twice

One commit built in two folders of one machine gave the same files, byte for byte. Between a build on Windows and one on Linux, only the line ends of some files and the packing of the art differed.

- The program, PadForge's Engine and HIDMaestro's core come without symbol files, which would name the folders they were built in.
- The speech recognizer and the sound decoders do not name their folder either.
- The cross compiler makes SDL byte for byte as a Raspberry Pi does with the same options.

To compare SDL with a build of a Pi, run its script by itself. It puts the fork as it is into `../sdl/plain` and the library for the package into `../sdl/box`:

```bash
bash tools/box-install/sdl-build.sh ../sources/SDL-hifihedgehog ../sdl
```

Two things differ each time. The `.tar.gz` keeps the times of its files, so its checksum is another one although the files are the same. And the image takes the newest packages of Debian and Raspberry Pi on that day. That is why a release is not built anew. It takes the files of a build that was tried.

## Checks

GitHub compiles the program and runs [the tests of the helpers](#the-helpers-and-the-installer) that need neither a Pi nor root. Run the others that touch your change before you push.

### Does it compile

```bash
bash tools/box/build.sh check
```

This needs the sources alone and packs nothing, so it finds a mistake sooner than the package does. It goes through these steps and stops at the first that fails:

1. PadForge's files are the ones that `padforge.source` names.
2. The lines that `build.sh` replaces in PadForge's Engine are there.
3. The Engine and HIDMaestro's core compile.
4. Each piece in `lines.json` still fits PadForge's files (`lines.py`).
5. The Pi's list of controller mappings belongs to the same SDL as PadForge's (`baseline.py`).
6. The program compiles for the machine that you are on.

The last line is `exit 0, errors 0, unique 0` when all is well. What the compiler says is in `../work/logs`, for the program in `check.log`. The check does not look at the C code, which the installer compiles, or at the page's JavaScript.

### The program's own checks

The program holds about 40 sets of checks. The first argument picks one, and the set ends with 0 when all of it holds. To run them on a Linux machine with an x64 processor, run `build.sh` and compile the program for that machine:

```bash
RID=linux-x64 bash tools/box/corecheck/build/corebuild.sh tools/box/model \
    "$PWD/../work/work-x64" "$PWD/../work/logs/x64.log"
../work/work-x64/out/CoreCheck --search
```

These sets need no library beside the program:

| Set | What it checks |
|---|---|
| `--search` | Search in the title bar |
| `--updates` | Which build counts as newer, and an update that waits for the next start |
| `--imports` | Files from other mapping programs |
| `--visits` | The page's server against visitors that mean harm |
| `--at-box` | The access code by keys on a controller |
| `--play` | Remote Play in a browser |
| `--screensetup`, `--screenlink`, `--zoom` | The display's settings, pairing at the display, and the Magnifier |
| `--padpage`, `--shims` | Parts of a controller's page, and the stand-ins for Windows' window code |
| `--pictures`, `--art ASSETS`, `--languages WEB` | Pictures and texts, the controller art in `inputs/assets`, and the language of the pages before the access code |

The next sets need the Windows layer, `libwinshim.so`, in a folder that `LD_LIBRARY_PATH` names. One command compiles it:

```bash
gcc -O2 -Wall -fvisibility=hidden -shared -fPIC -o ../work/libwinshim.so tools/box/winshim/winshim.c -lpthread
LD_LIBRARY_PATH=$PWD/../work ../work/work-x64/out/CoreCheck --display
```

| Set | What it checks | What else it needs |
|---|---|---|
| `--display`, `--client`, `--over` | The display's pages, its thread, and the overlays | |
| `--pads`, `--touch`, `--playpage` | Who has the controllers, touch panels, and Remote Play's page | |
| `--nodes`, `--wifi` | The list of HID devices, a restart for the Wi-Fi chip, and the setup at the display | |
| `--cross`, `--room` | Crosshairs, and controllers that the cable has no room for | SDL in the same folder |
| `--pages`, `--kbm`, `--keys` | Open pages, a keyboard and mouse slot, and what a macro types | The path of SDL's library as the next argument, and `libwinshim.so` beside that library |
| `--pair` | Bluetooth pairing, against a stand-in for BlueZ | A private D-Bus |

SDL has to be PadForge's fork, compiled for the same machine. The one in `inputs` is for the Pi, and no script here builds one for a PC. Put `SDL_VIDEO_DRIVER=dummy` in front of `--kbm` and `--keys`. The other three that take SDL set it themselves.

`--display` and `--pictures` draw with Debian's fonts, from the packages `fonts-noto-core`, `fonts-wqy-microhei` and `fonts-motoya-l-cedar`.

`--pair` takes about two and a half minutes. Start it in the folder of `CoreCheck`:

```bash
dbus-run-session -- sh -c 'DBUS_SYSTEM_BUS_ADDRESS=$DBUS_SESSION_BUS_ADDRESS ./CoreCheck --pair'
```

`--midi` needs `libasound.so.2` alone, and most of the remaining sets a sound card, a device or a Pi. The first lines of each file in `tools/box/corecheck` say what the set does and what it takes.

### The page

Two scripts read the page's words and need PadForge's source alone. On Windows, write `python` for `python3`:

```bash
python3 -I -B tools/box/page-check/page-words.py --padforge ../work/pf
python3 tools/box/model/words/check.py ../work/pf
```

The first lists words that would stay English in every other language. The second holds each translation in `words` against the English table in `PlatformWords.cs`, for missing entries, placeholders and numbers.

`tools/box/page-check/clicks` has about 240 scripts that click through the page. They run from a Windows computer against a Pi:

```bash
MSYS_NO_PATHCONV=1 python -I -B tools/box/page-check/box-click.py BOX SCRIPT --route '#/pad/1'
```

BOX is the name of the Pi in SSH, and SCRIPT is one of the files. The Pi has to run the card image, whose first user needs no password for `sudo`. The first lines of each script say which devices and settings it wants. The program puts the page of your last commit on the Pi, opens it in a headless Edge on your computer and runs the script there. On another system, name a Chromium browser with `--browser PATH`. Git Bash needs the word in front of the command, or it turns the route into a Windows path. The run does not start while files of the page are changed and not committed. The page stays on that Pi until the next installation. `other-browsers.py` opens the page in Firefox or in WebKit, the engine of Safari, on Linux.

### The helpers and the installer

These tests need no Pi. The first lines of each give its command:

| Test | What it checks | Where it runs |
|---|---|---|
| `tools/box-install/test_setup_helper.py` | The helper for the setup network | Any machine |
| `tools/box/model/test_lines.py` | `lines.py` | Any machine |
| `tools/box-install/test_update_helper.py` | The update helper, with a feed of its own | Linux, without root |
| `tools/box-install/setup-network-test.py` | What a guest of the setup network can reach, with real packets | Linux as root, with nftables, iproute2 and dnsmasq |
| `tools/box-image/test_firstboot.py` | The scripts of the image's first start | Linux, any user |
| `tools/box-image/preseed-test/test_imager_toml.py` | `imager_toml.py`, which writes the settings file as Raspberry Pi Imager does | Any machine |
| `.github/test_workflows.py` | The workflows, with a stand-in for GitHub's tool `gh` | Linux with bash, jq and python3-yaml |

Three more test a finished image or package on an x64 Debian as root, where qemu runs the Pi's programs: `resize-test.sh` in `tools/box-image`, and `sandbox.sh` and `update-test.sh` in its folder `preseed-test`. [Card Image Internals](card-image-internals.md#the-tests) says what they do.

### The C code

These run on any Linux machine with gcc:

```bash
cd tools/box/winshim
gcc -O2 -Wall -o hid-test hid-test.c -lpthread
./hid-test
gcc -O2 -Wall -o serial-test serial-test.c -lpthread
./serial-test
```

The first checks the Windows layer's HID calls, and `sudo ./hid-test --uhid` adds devices that it makes itself. The second checks the serial ports. `tools/linux-probe` holds the tests that send broken data. `winshim-fuzz.c` does it to the Windows layer, `bridge-fuzz.sh` and `bridge-play.c` to the USB bridge, and `readers-check.sh` to the controller readers. `tools/libboxscreen/test/try-hevc.c` runs damaged HEVC streams through the parser. Each file's first lines have its command.

!!! warning "Delete the test programs"
    gcc leaves a new file under `tools`, and the package script refuses to run while it is there.

### On a Pi

Some tests take a whole Pi, restart it or cut its writes short: `keyboard-keys-test.py` and `state-file-power-test.py` in `tools/box-install`, and `power-pull.py` and `resize-tryboot.sh` in `tools/box-image`. Use a Pi whose card you can write again.

## How GitHub builds a push

The workflow Build (`.github/workflows/build.yml`) runs for each push to `v7-dev`, and when somebody starts it by hand. It has three jobs:

1. Program, on an x64 machine: the tests of the helpers, then `sources.sh`, `inputs.sh`, `build.sh` and `payload.sh`. The package goes into the archive.
2. Image, on an arm64 machine, where the Pi's own programs run as they are: `release.sh` with that package. The image, its entry for Imager and the list of its packages' source go into the archive.
3. Release latest-v7-dev, after a push alone. It puts these files under the tag `latest-v7-dev`.

The inputs come from GitHub's cache. Its key is a hash of the scripts that make them and of `padforge.source`. When one of these changes, the job takes the newest cache there is, and `inputs.sh` makes the parts that changed. A run takes about 15 minutes when nothing has to be made, and 55 when everything has to.

The number of a build is the count of the commits it was made from. The package script counts them, which is why it needs the whole history.

These releases come out of a push:

| Release | What is in it |
|---|---|
| `archive-v7-dev` | Every build, with four files each: the package, `padforge-embedded-rN-COMMIT.img.zst`, the same name with `.rpi-imager-manifest`, and with `-sources.txt`. GitHub takes 1,000 files in a release, so at 960 a new part begins, `archive-v7-dev-2`. |
| `latest-v7-dev` | The newest build. The names have no number or commit but for the package's, and `SHA256SUMS` lists them. |
| `sources-` and 12 hex digits | The source of one set of packages, more than 2 GB. All builds whose image has the same packages share it. |

The first line of a build's `-sources.txt` names the release with the source. The notes of `latest-v7-dev` name it too.

Builds do not always end in the order of their pushes. So the third job looks at the branch as it is at that moment. It leaves out a commit that is no longer in the branch's history, and one that is older than what is published. One run at a time does this, and the others wait. It fills a draft, checks that every file is there and then puts it in the place of the old release. If it breaks off after the old release is gone, start the job again.

A Pi with **Include Pre-Releases** on reads `latest-v7-dev`. It takes the number and the commit from the release's title, which is `PadForge rN@COMMIT`, and finds the package by its name. So the tag, the title and the package's name have to keep their form.

A run by hand publishes nothing. The package and the image stay with the run as its artifacts.

## Make a release

A release takes the files of one build. Nothing is built again after the image was tried.

1. The version stands in `tools/box/model/SharedVersion.cs`, in two numbers. Change both if the release needs another one, and push the commit to `v7-dev`.
2. Bring `main` to this very commit. The package has the name of the commit that it was built from, and a merge commit has a hash of its own.
3. [Build the package](#build-the-package) from this commit, with the update address of your repository, and then [the image](#build-the-image), without `IMAGE_URL`. The entry for Imager then has the address that the image gets in the release.
4. Write the image to a card and try it. [Try it on a Pi](#try-it-on-a-pi) says how Imager finds it on your computer.
5. Make a draft on GitHub, with every file of `../release`. Its tag is `v` and the version:

    ```bash
    gh release create v7.0.0 --draft --target main --title "PadForge Embedded 7.0.0" \
        --notes-file NOTES.md ../release/*
    ```

6. Publish the draft. This sets the tag, and an installed Pi finds the release from then on.

The development builds of GitHub have no part in this. The archive holds one of the same commit, which has the same program in it.

## Take a newer PadForge

The program is built from one commit of PadForge and does not follow PadForge by itself. [The Windows Layer](windows-layer.md#taking-a-new-commit-of-padforge) says more about the lines it takes. These steps move it:

1. Fetch the commit into your clone, by its full hash. If the clone has its whole history, leave `--depth 1` out, which would cut the history off:

    ```bash
    git -C ../sources/PadForge fetch --depth 1 origin COMMIT
    git -C ../sources/PadForge rev-parse "COMMIT^{tree}"
    ```

2. Write that hash behind `PFCOMMIT` in `tools/box/padforge.source`, and the hash that the second command printed behind `PFTREE`. `PFPICK` can name one more commit to pick on top. Leave it empty otherwise.
3. Look for `Current:` in PadForge's `PadForge.App/PadForge.App.csproj`. Behind it stands the release of HIDMaestro that PadForge carries. If it is a newer one, fetch the commit of that release and write it into `tools/sources.sh` and `tools/box/build.sh`. Nothing compares the two for you.
4. Copy PadForge's `LICENSE` over the one in the root of the repository. The two are the same file.
5. Run `bash tools/box/build.sh check` until it ends with `exit 0, errors 0, unique 0`. The table below says what its stops mean.
6. Run `tools/box/model/stocklooks.py`. It takes the colors of PadForge's window from PadForge and from a clone of WPF UI, and writes them into `StockLooks.g.cs`. Its first lines give the command. No check notices when the colors are old.
7. Look for new cards, rows and words in PadForge's window. The page's cards are written by hand after PadForge's, so a new one needs its counterpart in `tools/box/web`. The [two scripts for the page's words](#the-page) find texts that changed.
8. Run `bash tools/inputs.sh`. It packs the model and the art again if PadForge changed them.
9. Run the program's own checks, build a package and try it on a Pi.

| `build.sh check` says | What it means | What to do |
|---|---|---|
| `is tree ... and not ...` | `PFTREE` does not belong to the commit | Correct it |
| `is not the file this was written for` | PadForge changed a line of its Remote Link code that `build.sh` replaces | Read the file and correct the replacement in `build.sh` |
| `does not name SafeWaitHandle five times` | PadForge changed `RongYuanRoutes.cs`, where `build.sh` replaces that name | The same |
| `line ... does not hold ...` or `are not those it was written for` | Lines that a piece of `lines.json` names have moved or changed | If they moved, correct the piece's line numbers. If they changed, read them, correct the piece and stamp it. |
| `Run linuxrows.py.` | PadForge has another SDL or another copy of the community's mappings | [Take a newer SDL](#take-a-newer-sdl) |
| `holds a row this step does not know` | PadForge has a new controller mapping of its own | Say in `OWN` of `baseline.py` what becomes of it on the Pi |
| Errors of the compiler | PadForge has a new file, or changed one that has a stand-in | Add the file to `closure.txt`, take a piece of it into `lines.json`, or write a stand-in in `shims` |

A stamp writes the new checksums of a piece. It takes the names of the pieces and has no way to take all of them, so that each one is read first:

```bash
python3 -I -B tools/box/model/lines.py --stamp ../work/pf tools/box/model/lines.json NAME
```

## Take a newer SDL

PadForge and the Pi have to stand on the same commit of the SDL fork. `baseline.py` compares the two and stops the build when they differ. So PadForge takes a new SDL first, and the program takes it together with that PadForge.

1. Change the commit of SDL in `tools/sources.sh`, `tools/box-install/sdl-build.sh` and `tools/box-install/payload.sh`, and PadForge's in `tools/box/padforge.source`.
2. Delete `../sources/SDL-hifihedgehog`, or check the new commit out there. Run `bash tools/sources.sh`, then `bash tools/inputs.sh`, which builds SDL again. `sdl-box.h` changes two files of SDL, so read them for changes.
3. Run `bash tools/box/build.sh`, so that `../work/pf` is the new PadForge.
4. Write the Pi's two lists of controller mappings, on Linux. The first command sets up a static build of the fork, which needs the headers of libudev and libusb. Build it with CMake, then run the second:

    ```bash
    cmake -S SDL_SOURCE -B SDL_BUILD -DSDL_SHARED=OFF -DSDL_STATIC=ON \
        -DSDL_UNIX_CONSOLE_BUILD=ON -DSDL_HIDAPI_LIBUSB=ON
    python3 -B tools/box/model/linuxrows.py ../work/pf SDL_SOURCE SDL_BUILD
    ```

    SDL_SOURCE is the clone in `../sources`, and SDL_BUILD is a new folder.

5. Build a package. `payload.sh` takes the protocol files of the controller readers from the fork by their names, and stops if one is gone.
6. Compare the declarations in `tools/box/sdlbox/sdlbox.h` with SDL's new headers. They are copies, and no compiler looks at both.
7. Run `readers-check.sh` in `tools/linux-probe`, and install the package on a Pi. The installer compiles the readers there.

## Take a newer .NET

1. Put the new SDK's version into `global.json`.
2. Build a package. If the SDK brings another .NET 10 runtime, `payload.sh` stops and names that runtime's version.
3. Write this version with a `v` before it into `DotnetTag` in `tools/box/httplistener/BoxHttpListener.csproj`.
4. Run `bash tools/sources.sh program`. It clones .NET's source at that tag.
5. Commit the change and build again. The listener's project replaces some lines of .NET's source. If one of them is gone, the build stops and names the file to read.

## Where the other versions stand

| What | Files that name it |
|---|---|
| HIDMaestro | `tools/sources.sh`, `tools/box/build.sh` |
| Raw Gadget | `tools/sources.sh`, `tools/box-install/payload.sh` |
| FFmpeg | `tools/sources.sh`, `tools/libboxsound/build-libboxsound.sh`, `tools/box-install/NOTICES` |
| Vosk and what it is built on | `tools/sources.sh`, `tools/libvosk/build-libvosk.sh`, `tools/box/model/BoxModel.csproj`, `NOTICES` |
| SteamKit2 | `tools/sources.sh`, `tools/box-image/release.sh`, `BoxModel.csproj`, `NOTICES` |
| Tmds.DBus | `tools/sources.sh`, `BoxModel.csproj` |
| rpi-preseed | `tools/sources.sh`, `tools/box-image/rpi-preseed-deb.sh`, `NOTICES` |
| rpi-image-gen | `tools/sources.sh` |
| Other NuGet packages | `BoxModel.csproj`, and `PadForge.Engine.Linux.csproj` in `tools/box/model/engine-linux` |

`tools/sources.sh` needs a commit's full hash. It takes anything shorter for the name of a tag.

Some files are written by a script. Run the script again and do not edit them by hand:

| File | Written by |
|---|---|
| `StockLooks.g.cs` in `tools/box/model` | `stocklooks.py` beside it |
| `gamecontrollerdb_baseline.linux.txt` in `tools/box/model`, and `tools/box-install/gamecontrollerdb-box.txt` below its marker | `tools/box/model/linuxrows.py` |
| `controls/symbols.js` and `data/scan-keys.js` in `tools/box/web` | `symbols.py` and `scan-keys.py` in `tools/box/web/tools` |
| The key table in `tools/box/winshim/winshim.c` | `keymap.py` beside it |
| The keyboard layouts in `winshim.c` and in `tools/box/model/KeyboardLayouts.cs` | `keylayouts.py` in `tools/box/winshim`, on Windows |

## A version of your own

You may change PadForge Embedded and give your version to others. The license and the name set the terms.

### The license

PadForge Embedded is under [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), as PadForge is. The file `LICENSE` has the terms:

- Give credit, link to the license and say that you changed the work. Do not suggest that the project endorses you or your version.
- Do not use it commercially.
- Put your changes under the same license.
- Add no legal terms and no technical means that keep others from what the license permits.

Some parts have licenses of their own, which `LICENSE` and `tools/box-install/NOTICES` list. PadForge's code comes in part from projects under the GPL, the AGPL and the LGPL. FFmpeg and SteamKit2 are under the LGPL, and the packages in the image have theirs. `release.sh` gathers the source of these, so publish its files with your image. Six of the 3D controller models were bought under CGTrader's Royalty Free License. Read it before you give them to others.

`NOTICES` goes into every package. It says where the source is and which files of PadForge are changed, so write your own address and changes there.

### The name

The license does not cover the PadForge name or its logo. A changed version that you give to others has to have another name, and it may say that it is based on PadForge.

The name stands in the page (`tools/box/web`), in the Pi's own words (`tools/box/model/PlatformWords.cs`), in the services (`tools/box-install`) and in Raspberry Pi Imager's list (`NAME` in `tools/box-image/manifest.py`). PadForge's own texts and its icon come in with its source.

### Updates

An installed Pi asks the repository that its package names. Set `UPDATEFEED` and `REPO` to yours, or your Pis are offered the builds of the original. GitHub's builds of a fork do this by themselves, because the workflow takes the repository's name from GitHub. A fork runs no workflow until you turn them on in its Actions tab.

- `Repo` in `tools/box/model/BoxUpdate.cs` is the repository that the program's links open. `tools/box/web/notices.html`, `NOTICES` and the forms in `.github` name it too.
- Eight more workflows look after issues and discussions, and a fork has them too. One of them accepts a stranger's bug report only with a link into the discussions of the original repository, and closes any other. Change them, or delete them.
- A Pi with version 7 asks for `latest-v7-dev`. Version 8 needs a branch `v8-dev`, and `build.yml` names the branch twice under `on`.
- `python3 tools/box-install/traces.py PLACE` looks through a finished package for traces of the machine it was made on, and ends with 1 when it finds one.

## Related pages

- [Architecture Overview](architecture-overview.md): how the parts work together on the Pi.
- [Installer Internals](installer-internals.md): what `install.sh` does with the package.
- [Card Image Internals](card-image-internals.md): what the image holds and its first start.
- [Updates and Recovery Internals](updates-internals.md): how a Pi reads a release and installs it.
- [Logs and Diagnostics](logs-and-diagnostics.md): where to look when a build of your own does not run.

*Last updated for PadForge Embedded 7.0.0.*
