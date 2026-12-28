# Updates and Recovery Internals

*How the Pi finds a newer build, checks the download, has it installed as root, and what is on the card when something ends in the middle.*

The Pi runs PadForge's own update code: the timer, the **Updates** card, the rules for what is newer, and the messages. `BoxUpdate.cs` takes the place of the parts that swap a program on Windows. PadForge runs as the system user `_padforge`, which cannot install anything. So a second program that runs as root, the update helper, checks the download once more and starts the installer.

What a user sees and presses is on [Updates](../features/updates.md).

## Files

| File | What it does |
|---|---|
| `PadForge.App/Services/UpdateController.cs` | The timer, the buttons, the background download and every line on the card |
| `PadForge.App/Services/UpdateService.cs` | The rules: which build is newer, which of two offers wins, what becomes of an update that waits |
| `tools/box/model/BoxUpdate.cs` | The update address, the questions, the download and the requests to the update helper |
| `tools/box-install/update_helper.py` | The update helper |
| `tools/box-install/install.sh` | The installer. Each new version brings its own, and a first installation runs the same file. |
| `tools/box-install/payload.sh` | Makes the package of a version |
| `tools/box-install/padforge-feed.py` | Turns a package into an update address for a test |

The first two are in PadForge's repository, the others in the one of PadForge Embedded.

## The update address

The file `/etc/padforge-embedded/update.json` says where the Pi looks:

```json
{"feed": "https://api.github.com/repos/hifihedgehog/PadForge-Embedded"}
```

This is the repository in GitHub's API. The program reads three things under it:

| Under the address | The answer |
|---|---|
| `/releases/latest` | The newest release |
| `/releases/tags/latest-v7-dev` | The newest development build of version 7 |
| `/commits?sha=COMMIT&per_page=100&page=1` | The commits a release was built from |

The program reads the file once, when it starts. The update helper reads it again for every request. Both take an `https` address without a query, a fragment or a sign-in. Plain `http` is taken only when it leads to the Pi itself, for tests. Any other address counts as none.

Without an address the Pi asks nobody. The update rows in **Settings** are not there then, and neither is **Check for Updates** under **About**. To turn updates off this way, write `{}` into the file and restart the program. The installer writes the file only where there is none or an empty one, so `{}` stays through a new installation.

A released package brings the address of its own repository. A package that you make without `UPDATEFEED` brings none, and a Pi installed from it never looks for updates.

## What a build is called

A build has a version, a number and a commit. PadForge writes them as `7.0.0 (r3690@c4a1b2d)`.

- The version is in `tools/box/model/SharedVersion.cs`.
- The number counts the commits that the build was made from. `payload.sh` takes it from git, and refuses a clone without its whole history, since the count would be wrong.
- The commit is the newest of them.

The package's file `VERSIONS` holds all three. The installed copy is `/usr/share/doc/padforge-embedded/VERSIONS`.

## What counts as newer

| Include Pre-Releases | What is read | What is offered |
|---|---|---|
| Off | The newest release | The release, if its version is higher than this build's, or if it is a later build of the same version |
| On | The newest development build, then the newest release | The development build, if its number is higher. A release with a higher version instead, if there is no newer development build or if the release's major version is higher. |

The number and the commit of a development build come from the release's title, which has to be `PadForge r3690@c4a1b2d`. Two more cases count as newer: the same number with another commit, and any number when the running build has none.

A lower number is never offered. The page cannot go back to an older build.

A draft, a title in another form, and a tag with an ending such as `-rc1` end the check with an error. With **Include Pre-Releases** on, the card says that PadForge is up to date only when both questions found nothing.

### A release of the version that runs

The development builds of 7.0.0 and the release 7.0.0 have the same version, so the version cannot tell which is newer. The program looks at the commits instead, but only while **Include Pre-Releases** is off:

1. It takes the commit from the name of the release's file. If that is this build's commit, PadForge is up to date.
2. It asks for the history of that commit, 100 commits a page and ten pages at most.
3. The release is newer if this build's commit is in that history. It is also newer once the program has read as many commits as this build's number says, or more, since a release's number is the length of its history.
4. If neither is so after the last page, PadForge is up to date.

The program looks for its own commit in the answers and never sends it. A question that fails ends the check with that error.

## When it asks

While **Check for Updates Automatically** is on, a check runs 20 seconds after PadForge starts and then every 12 hours. One also runs as soon as that switch is turned on or **Include Pre-Releases** is changed.

A Pi that was just switched on often has no network after 20 seconds. So for the first 30 minutes after power-on, an automatic check waits until `/proc/net/route` shows an IPv4 default route. It looks once a second. If a question gets no answer even then, it is asked again every 5 seconds for up to 5 minutes.

**Check Now** waits for nothing. It asks once and says what came of it.

A check is one question, or two with **Include Pre-Releases** on. Finding out whether a release of the same version is newer takes up to ten more. The program waits 15 seconds for each answer, and asks nothing more after GitHub has said that there were too many questions.

A check, a download and an installation never run at the same time. The buttons take no press while one of them does.

## The download

1. The release has to have a file for this processor. On a Raspberry Pi that is `padforge-embedded-COMMIT-arm64.tar.gz`, about 0.3 GB.
2. The release's record has to name the file's SHA-256. The file's address has to be a download of the same repository, or lie under the update address if that is not GitHub's.
3. The file arrives in `/var/lib/padforge-embedded/updates` under a name that ends in `.part`. Its hash is taken as the bytes come in. When nothing comes for 60 seconds, the download ends.
4. If the hash is right, the program asks the update helper to look the file up at the update address by itself.
5. If the helper finds it there, the file loses the `.part`.

The helper asks this early because an update that waits for the next start is installed before the Pi is on its network.

When a step fails, the file is deleted, and the next download begins at the first byte. A power cut can leave a `.part` file behind. PadForge clears the folder 20 seconds after each start and keeps only the file of an update that waits.

## The update helper

`padforge-embedded-update.service` runs the helper as root. It listens at `/run/padforge-embedded-update/helper.sock` and answers only root and `_padforge`. A connection carries one request and one answer, and each is a line of JSON:

```json
{"op": "vouch", "asset": "padforge-embedded-c4a1b2d-arm64.tar.gz", "sha256": "...", "pre": true, "major": 7, "commit": "c4a1b2d", "build": 3690, "version": ""}
{"ok": true}
```

| Request | What the helper does |
|---|---|
| `vouch` | Reads the release at the update address. Compares the file's name and hash, and the release's number and commit or its version. Keeps a yes in `vouched.json`. |
| `prepare` | Copies, checks and unpacks the file, and answers with an id of 16 hex digits. |
| `install` | Starts the installation of that id. |
| `discard` | Deletes what `prepare` made. |

`prepare` stops at the first step that fails:

1. What an earlier `prepare` made is deleted.
2. The file is copied out of `updates` into `/var/lib/padforge-embedded-update/ID`, a folder that only root can open. No link is followed, and more than 1 GB is refused. The hash is taken of this copy, which the program cannot change any more.
3. The hash has to be the one in the request.
4. The update address has to list the file. If `vouched.json` already says so for this very file, nothing is asked.
5. The copy is unpacked. Everything in it has to be in the one folder that the file's name gives, with an `install.sh` in it. The file `arch` has to name this processor.
6. The commit in the file's name has to be the one in the request.
7. The package must not be older than the installed build. A lower number is refused, unless the version is higher.

The answer to a failure is `{"mismatch": true}` for a wrong hash, `{"wrong_build": true}` for another build, or `{"error": "..."}` with a sentence.

## The installation

For `install`, the helper writes the attempt to `attempt.json` and has systemd start a unit named `padforge-embedded-install-ID`. The installer restarts both the program and the helper, so it runs in a unit of its own, which outlives them. What it prints goes to `last-install.log` in `/var/lib/padforge-embedded-update`.

On Windows PadForge closes before its files are swapped. On the Pi it runs on until the installer stops it:

| Steps of `install.sh` | What happens | PadForge |
|---|---|---|
| 1 | Debian's packages are installed or brought up to date | Runs |
| 2 | The user `_padforge` and its folder are made if they are missing | Runs |
| 3 | The new program, page, pictures and notices are laid beside the old ones, and `gcc` builds the native parts | Runs |
| 4 | DKMS builds the kernel module Raw Gadget | Runs |
| 5 | PadForge is stopped, and the new files take the old ones' names | Stopped |
| 6 to 8 | The USB port's mode, the setup network, the update helper and the services are set up again | Stopped, and started at the end |

So your computer keeps its controllers until step 5. [Installer Internals](installer-internals.md) describes each step.

If the installer ends with an error, the unit starts PadForge again. It notes the exit code in `attempt.json`, unless the installation is [repeated](#when-something-ends-in-the-middle).

### What comes along from Debian

Step 1 covers the 23 packages listed in `tools/box-install/packages`, a compiler, `make`, DKMS and the kernel's headers. Missing ones are installed, and the others are brought to the newest version in the package lists. Five more are brought up to date where they are installed: `wpasupplicant`, `network-manager`, `firmware-brcm80211`, `bluez-firmware` and `openssh-server`.

The rest of the system stays as it is, the Linux kernel too. `sudo apt update` and `sudo apt full-upgrade` bring that up to date.

Without a network the installer goes on if every package it needs is there. If one is missing it ends with an error, and the old version starts again.

## After the restart

The new program reads `attempt.json` when it starts. If it is the build that the file names, the page says that PadForge was updated. If not, the page says that the update did not finish. The program then notes the id in `update-acknowledged`, so that it reports each attempt once.

A page that was open during the update asks for the Pi every 2 seconds. The answer has the build in the header `X-PadForge-Build`. If that is another build than the page's own, the page loads itself again as soon as no dialog or menu is open and nobody is typing. [Page Server Internals](page-server-internals.md#when-the-program-restarts-under-an-open-page) has the steps.

## An update that waits for the next start

With **Install Updates Automatically** on, PadForge downloads an update as soon as a check finds one. It then writes `update-pending.json` beside the program, with the file, its hash, the build and the channel it came from. At the next start the program reads this record before PadForge's services start, and does the first of these that fits:

| What it finds | What it does |
|---|---|
| The running build is the same or newer | Deletes the record |
| The update was tried at an earlier start | Deletes the record and says that the update did not finish |
| The settings file cannot be read | Leaves the record for the next start |
| One of the two switches is off, or **Include Pre-Releases** was changed | Deletes the record |
| The downloaded file is gone | Deletes the record |
| None of these | Marks the update as tried, hands it to the helper and ends |

The helper starts at the same time as the program, so the program waits up to 20 seconds for it. If the helper does not come or refuses the file, PadForge starts with the old build and says that the update did not finish. When the hand-over works, the log has this line:

```text
update: the update helper installs the staged update, and the box starts again when it is done
```

## When something ends in the middle

Up to step 4 the installer leaves the old version alone. From step 5 on, the program on the card is part old and part new. For that time a mark lies on the card, the empty file `/usr/lib/padforge-embedded/.installing`. It is deleted once everything is written to the card.

| The power goes during | What is on the card | What the next start does |
|---|---|---|
| The download | The old version | Starts it. The rest of the download is deleted 20 seconds later. |
| The helper's checks | The old version | Starts it. The helper deletes its copy. |
| Steps 1 to 4 | The old version, with pieces of the new one beside it | Starts it and says that the update did not finish. The helper deletes the pieces. |
| Step 5 until the mark is deleted, in step 8 | A mix of both, with the mark | The helper runs the installation again from its own copy. |
| The time after the mark is gone | The new version | Starts it. |

Three things make the repeat possible. The helper's unpacked copy stays until the installation has a result. The installer writes everything it made ready to the card before it sets the mark. And the new update helper goes in before the mark, since an older one may not know it.

The helper runs one update three times at most. An installer that fails after the mark was set counts the same way: PadForge is started again at once, and the helper repeats the installation the next time it starts.

A package that was cut off while Debian installed it is repaired by the next run, which begins with `dpkg --configure -a`.

An installation that you started by hand is not repeated. Run `install.sh` again.

These commands show what happened:

```bash
sudo journalctl -u padforge-embedded-update
sudo journalctl -u 'padforge-embedded-install-*'
sudo cat /var/lib/padforge-embedded-update/last-install.log
cat /var/lib/padforge-embedded-update/attempt.json
```

`attempt.json` holds the build and the time of the start. A finished installation adds `result`, which is `installed` or `failed`, and the installer's exit code.

## What the page says

These lines stand on the **Updates** card. **About** repeats them under PadForge's name, where the second one is *Up to date.*

| What happened | The line |
|---|---|
| A check that you asked for is running | *Checking for updates…* |
| There is nothing newer | *PadForge 7.0.0 (r3690@c4a1b2d) is up to date.* |
| A release is newer | *PadForge 7.1.0 is available.* |
| A development build is newer | *Pre-release r3701 (9be0f12) is available.* |
| The release has no file for this processor | *The newest version has no build for this device’s processor yet.* |
| Too many questions from your network | *GitHub is limiting requests from this network. Try again later.* |
| The check failed in another way | *Could not check for updates:* and the reason |
| The file is arriving | *Downloading the update: 42%* |
| The installer works | *Installing the update. PadForge restarts when it is done, and then this page comes back by itself.* |
| It waits for the next start | *PadForge 7.1.0 is downloaded and installs the next time PadForge starts.* |
| The hash is wrong | *The download did not match the checksum GitHub published for it, so PadForge did not install it.* |
| Something else failed | *PadForge could not install the update:* and the reason |

The reason in the last line is PadForge's own, such as *The download stopped responding.*, in the language of the page. The update helper answers with a mark for each of these cases: a wrong checksum, another build, a download that stalled, too many questions, a full storage. The page then has PadForge's sentence for it, or *This device’s storage is full.* A few refusals that should never come up are in English in every language, for example *the download is older than what is installed*.

After a download the card stays at *Downloading the update: 100%* until the update helper has checked and unpacked the file.

Three more come up at the lower left of the page:

| When | The line | How long |
|---|---|---|
| An automatic check found an update | *PadForge 7.1.0 is available. Install it from Settings.* | Until another message comes |
| The first start after an update | *PadForge was updated to 7.1.0 (r3712@1a2b3c4).* | Up to 10 seconds, so only an open page shows it |
| The first start after a failed one | *The update to PadForge 7.1.0 did not finish installing. Install it from Settings to try again.* | Until another message comes |

## What an update keeps

The installer keeps a list of the files it put into `/var/lib/padforge-embedded`, named `.program-files`. The next installation deletes only files from that list. Your settings, the access code, the display's settings and your packages are on no list, so they stay. A file of yours that has the name of a new program file is overwritten. If you have a folder where the new program has a file, or the other way around, yours stays with `.old` after its name.

The update address, saved networks and Bluetooth pairings are in other folders, and the installer leaves them alone.

## Going back

There are two ways to an older version:

- Write the older release's image to a card. This erases the card. If it is the one with your settings, [copy them](settings-and-files.md#move-your-settings) first.
- Over SSH, unpack the older release's package and run `sudo ./install.sh` in its folder. The installer compares no versions, and your settings stay. Whether an older version reads all that a newer one saved is not known.

Then turn **Check for Updates Automatically** off, or PadForge offers the newer version again.

## An update address of your own

You can try a package before you publish it. This script lays it out as a development build. Run it in the repository that the package was made from:

```bash
python3 -I -B tools/box-install/padforge-feed.py padforge-embedded-c4a1b2d-arm64.tar.gz http://127.0.0.1:8099/feed OUT
```

1. Copy the folder `OUT` to the Pi and serve it there at port 8099. A web server that only hands out files is enough.
2. Write `{"feed": "http://127.0.0.1:8099/feed"}` into `/etc/padforge-embedded/update.json` and restart PadForge.
3. Turn on **Include Pre-Releases**. The package needs a higher number than the build that runs.

Put the old address back afterward. How a version is published is on [Build and Publish](build-and-publish.md).

## What has been tried

Two whole updates ran on a Raspberry Pi 400 from a test address. One was served on the Pi itself, and the page was back 60 seconds after the press. The other came over Wi-Fi and took 138 seconds. A file with a wrong hash was refused, and nothing was installed. The repeat of an installation that was cut off in step 5 has worked in Debian on a PC, and nobody has pulled the plug of a Pi there yet. No update has come from GitHub so far.

## Related pages

- [Updates](../features/updates.md): the card and its switches.
- [Installer Internals](installer-internals.md): the steps of `install.sh` in full.
- [Settings and Files](settings-and-files.md): what lies in the program's folder.
- [Services and Rights](services-and-rights.md): the units and the users they run as.
- [Build and Publish](build-and-publish.md): how a package and a release come about.

*Last updated for PadForge Embedded 7.1.0.*
