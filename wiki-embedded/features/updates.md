# Updates

*PadForge finds new versions on GitHub and installs them when you press a button. Your settings stay.*

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-embedded-keep-it-going-poster.jpg"
       aria-label="Video: keep it going, with PadForge Embedded 7.0.0">
<source src="/assets/video/padforge-tutorial-embedded-keep-it-going.mp4" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-embedded-keep-it-going.vtt" default>
</video>
<figcaption>The Updates card, the access code and New Code, a profile exported before the card is written again, and how to switch the Pi off, shown in PadForge Embedded 7.0.0 in 54 seconds. Filmed from the program's own page. The controllers and the PC in it are simulated. The narration is a generated voice, with English captions. <a href="/assets/video/padforge-tutorial-embedded-keep-it-going-transcript.txt">Read the transcript</a>.</figcaption>
</figure>

---

The card **Updates** is in **Settings**, at the end of the group **General**. Its first row says which version runs and what the last check found. **About** says the same under PadForge's name and has the buttons **Check for Updates** and **Release Notes**.

![The card Updates in Settings. Its first row says that PadForge 7.0.1 is available, with the buttons Check Now, Release Notes and Install and Restart, and three switches are under it](../images/updates-card.webp)

---

## Install an update

1. Press **Check Now**. PadForge also checks by itself.
2. If there is a newer version, press **Install and Restart**.
3. Leave the Pi plugged in until the page is back.

The Pi downloads about 0.3 GB and checks the file against the checksum that GitHub publishes for it. The installation after that takes about a minute, and longer when newer parts of Debian come along with it.

Your controllers go on working while the Pi prepares the new version. Then PadForge stops and starts again, and your computer loses its controllers until the new version runs. Update between two games.

The page comes back by itself. For a few seconds it says *PadForge was updated to* and the new version, and the first row of the card names that version from then on. If the installation fails, the old version starts again.

A PadForge that you installed on your own Raspberry Pi OS or Debian updates in the same way.

### If the power goes

If it goes while the Pi downloads or prepares the update, the Pi starts with the old version, and you begin again.

If it goes while the new files take the places of the old ones, the Pi runs the installation again by itself as soon as it has power. Leave it on for a few minutes then. It begins an installation three times at most.

---

## The switches

| Switch | Default | What it does |
|---|---|---|
| **Check for Updates Automatically** | On | Checks 20 seconds after PadForge starts and then every 12 hours. |
| **Install Updates Automatically** | Off | Downloads a new version in the background and installs it the next time PadForge starts. It shows only while the switch above is on. |
| **Include Pre-Releases** | Off | Offers [development builds](#pre-releases) too. |

**Reset All** on the card puts the three switches back, and the row **Controller Database** under them. That row has nothing to do with new versions of PadForge. It downloads [mappings for controllers](controller-database.md#the-controller-database-row).

On a Pi that was just switched on, the first check waits for a network, for half an hour at most.

When one of these checks finds a new version, the message line at the lower left of the page says so too, and that message stays until another one replaces it.

### Installing at the next start

With **Install Updates Automatically** on, the card says *PadForge 7.0.1 is downloaded and installs the next time PadForge starts.* That is the next time the Pi gets power. It then installs the update first and needs no network for it. The controllers work once the new version runs, so they come later than usual that time.

To drop an update that waits, turn one of the two automatic switches off.

If the installation fails, PadForge starts with the old version and says so. It does not try again at that start.

---

## The buttons

- **Check Now** asks at once, also while the automatic check is off.
- **Install and Restart** shows while a newer version is there. It downloads the file, unless the Pi has it already, and installs it.
- **Release Notes** shows beside it and opens the page of that version on GitHub. On **About** the button is always there. While there is nothing newer, it opens the [list of releases](https://github.com/hifihedgehog/PadForge-Embedded/releases).

---

## Pre-releases

A development build is made from the newest state of the program. It gets repairs and new features first and has had less testing than a release. The page names it by a number and a short code, as in *Pre-release r3701 (9be0f12) is available.* The higher number is the newer build. The code names the state of the program's source that it was built from.

When a newer development build and a newer release are there at the same time, PadForge offers the development build, unless the release begins a new major version.

To leave the development builds, turn **Include Pre-Releases** off. The build you have stays on the Pi until a newer release comes out.

**App Version** on the card [**Diagnostics**](settings.md#diagnostics) shows which build you have. *7.0.0 (r3690@c4a1b2d)* is version 7.0.0 with the number 3690 and the code c4a1b2d.

---

## What is kept

| | After an update | After you write the card again |
|---|---|---|
| Controllers, mappings, profiles and macros | Kept | Gone |
| Everything under **Settings** | Kept | Gone |
| Access code | Kept, and your browsers stay signed in | The Pi makes a new one |
| Wi-Fi networks | Kept | Gone, but for the one you give to Raspberry Pi Imager |
| Paired Bluetooth controllers | Kept | Gone |
| Settings on the display | Kept | Gone |

You can take your profiles or all of your settings along to a new card. [A new card with the old settings](../guides/moving-and-recovery.md#a-new-card-with-the-old-settings) has both ways.

---

## Going back to an older version

The page has no button for that. There are two ways:

- Write the older release's image to the card, as in [Write the card](../start/installation.md#write-the-card). This erases everything on it.
- Log in over SSH and run the older release's installer, as in [Raspberry Pi OS or Debian](../start/installation.md#raspberry-pi-os-or-debian). It does not compare versions, and your settings stay.

Then turn **Check for Updates Automatically** off, or PadForge offers the newer version again.

---

## The Pi's Linux

An update brings PadForge, the Debian packages that it needs, and the newest parts for Wi-Fi, Bluetooth and SSH. The rest of Debian stays as it is on the card, the Linux kernel too, and nothing on the card updates it by itself. Over SSH you can do that as on any Debian:

```
sudo apt update
sudo apt full-upgrade
```

The USB-C port needs a kernel module. The card is set up to build it again when a new kernel comes.

---

## What PadForge sends

A check asks `api.github.com`, and the file comes from `github.com` and its download servers. PadForge sends its own version number and nothing else. There is no account and no telemetry. While **Check for Updates Automatically** is off, PadForge asks only when you press **Check Now**.

---

## Messages

| Message | What it means |
|---|---|
| *PadForge 7.0.0 (r3690@c4a1b2d) is up to date.* | There is nothing newer. |
| *PadForge 7.0.1 is available.* | There is a newer release. |
| *Downloading the update: 42%* | The file is on its way. |
| *Installing the update. PadForge restarts when it is done, and then this page comes back by itself.* | The file is there, and the installation runs. Leave the Pi plugged in. |
| *Could not check for updates:* and a reason | GitHub did not answer, or answered with an error. See whether the Pi's network has internet, and press **Check Now** again. |
| *GitHub is limiting requests from this network. Try again later.* | GitHub answers 60 such questions an hour from one internet address, and everybody in your home shares it. |
| *The newest version has no build for this device's processor yet.* | The file for the Raspberry Pi is missing from that version. Check again later. |
| *The download did not match the checksum GitHub published for it, so PadForge did not install it.* | The file was damaged on its way. Press **Install and Restart** to download it again. |
| *PadForge could not install the update: The download stopped responding.* | Nothing arrived for 60 seconds. Press **Install and Restart** again. |
| *PadForge could not install the update: The download is a different build from the one this update names.* | The version was being replaced on GitHub. Press **Check Now** and install it then. |
| *PadForge could not install the update: This device’s storage is full.* | There is no room on the card for the update. Over SSH you can make some, or [write a larger card](../guides/moving-and-recovery.md#a-new-card-with-the-old-settings). |
| *PadForge could not install the update:* and another reason | The version you have goes on running. |
| *The update to PadForge 7.0.1 did not finish installing. Install it from Settings to try again.* | The power went, or the installer ended with an error. The old version runs. |

What the last installation did is in a file on the Pi, which you can read over SSH:

```
sudo cat /var/lib/padforge-embedded-update/last-install.log
```

---

## What has been tried

Two updates have gone through on a Raspberry Pi 400, both from an address made for the test and none from GitHub yet. With the download over Wi-Fi, one took a little more than two minutes. A damaged file was refused. An installation that was cut off and begun again by itself has worked on a PC with Debian. Nobody has pulled the plug of a Pi during an update, gone back to an older version, or brought a new Linux kernel to the card.

---

## Related pages

- [Settings](settings.md): the other cards of the page.
- [Network](network.md#what-the-pi-asks-for-on-the-internet): everything that the Pi asks for on the internet.
- [Another network, a lost code](../guides/moving-and-recovery.md#a-new-card-with-the-old-settings): taking your settings to a new card.
- [Troubleshooting](../troubleshooting.md#the-page-does-not-come-back-after-an-update): when the page does not come back.
- [Updates and Recovery Internals](../reference/updates-internals.md): each step of a check, a download and an installation.

*Last updated for PadForge Embedded 7.0.0.*
