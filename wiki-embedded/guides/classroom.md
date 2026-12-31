# PadForge Embedded in a classroom

*Which part of PadForge's page each Raspberry Pi lesson uses, how to prepare one Pi or six, and how the next class starts fresh.*

In the [Raspberry Pi lessons](https://padforge.org/embedded/education/), students build game controllers: a button made of foil, a thumbstick on a breadboard, an arcade panel for two players. Their programs run on the Pi and make a controller there. PadForge reads it like any other one, and the PC gets an Xbox or a PlayStation controller over the cable. Nothing gets installed on the PC.

That page has the lessons with their papers, the parts with their prices, a picture of the pins, and the answers for a school's IT team. The papers of all lessons also come in [ZIP files](https://padforge.org/education/lessons/#download), one for each group of grades.

---

## What to open for which lesson

| On the Pi's page | What a class does there | Lesson |
|---|---|---|
| [**Home**](../features/home.md) | Find the controller that a team has made by its name, and pick what games should see. | [A Button Made of Foil](https://padforge.org/education/lessons/foil-button/), [From Volts to Numbers](https://padforge.org/education/lessons/from-volts-to-numbers/), [The Controller They Asked For](https://padforge.org/education/lessons/the-controller-they-asked-for/) |
| [**Mappings**](../features/mappings.md), as **Picture** and as **List** | Change the rule of one button, and test what the PC gets. | [The Card Decides](https://padforge.org/education/lessons/the-card-decides/) |
| The type [**MIDI**](../features/virtual-controllers.md#midi) | Click a key of the piano, then press the button that will play it. | [Eight Buttons, One Tune](https://padforge.org/education/lessons/eight-buttons-one-tune/) |
| The type **Extended**, with the card [**Extended Controller**](../features/virtual-controllers.md#the-extended-controller-card) | Change the name and the numbers with which the controller introduces itself to the PC. | [Who Are You?](https://padforge.org/education/lessons/who-are-you/) |
| **Add Controller** and **Preset** | Put [two players on one cable](several-controllers.md). | [Arcade Night](https://padforge.org/education/lessons/arcade-night/) |
| [**Remote Link**](remote-link.md) | Compare six digits on two devices. | [Six Digits](https://padforge.org/education/lessons/six-digits/) |
| [Its address and its access code](../features/network.md#the-pages-address) | Find out which step broke: the name, the address, the port or the code. | [Name, Address, Port](https://padforge.org/education/lessons/name-address-port/) |

The other five happen in a terminal: [One Press, Many Clicks](https://padforge.org/education/lessons/one-press-many-clicks/), [Not as Root](https://padforge.org/education/lessons/not-as-root/), [A Thousand Times a Second](https://padforge.org/education/lessons/a-thousand-times-a-second/), [Every Byte Yours](https://padforge.org/education/lessons/every-byte-yours/) and [From Power to Page](https://padforge.org/education/lessons/from-power-to-page/). Every Byte Yours stops PadForge for a while, because the students' own controller takes the USB cable.

---

## Prepare one Pi

1. [Write the card](../start/installation.md#write-the-card). In [the settings that Imager offers](../start/installation.md#the-settings-imager-offers), give the Pi a short name such as `foil1`, a user name and your Wi-Fi, and turn on SSH.
2. Connect the Pi to the PC and wait two minutes. Later starts are shorter.
3. Open `http://foil1.local` on the PC. The first browser sees the [access code](../start/first-start.md#the-access-code). Write it on a sticker for the board and click **Open Page**. Every other browser asks for it.
4. Log in with SSH and load the class files. The [page of the lessons](https://padforge.org/embedded/education/) has the lines to copy, also for a room without internet. The last one, `python3 check.py`, says whether the Pi is ready.

The Card Decides and Eight Buttons, One Tune need neither SSH nor the class files.

---

## Prepare several

- Give every Pi a name of its own, such as `foil1` to `foil6`. Write it on the sticker beside the code.
- Write every card with Raspberry Pi Imager. A copy of a card that has already run in a Pi has the same name, the same access code and the same keys.
- Plan 5 to 15 minutes for each card. Two PCs with card readers do it in half the time.
- Put the PCs and the Pis in one network that lets devices reach each other. Many school networks keep them apart. A small router without internet does the job. [What is open on your network](../features/network.md#what-is-open-on-your-network) lists each port.

---

## Start fresh for the next class

| What should go | How |
|---|---|
| One virtual controller and its mappings | Open **Home** and click the X on its card. PadForge doesn't ask first. Once the last one is gone, the page asks again what games should see. |
| All that was set up in PadForge | Press **Reset to Defaults** on the card [**Settings File**](../features/settings.md#settings-file) under **Settings**. It asks nothing and has no undo. The access code and the Wi-Fi stay, so the sticker is still right. |
| The students' programs | Delete the folder with `rm -r ~/class` and unpack the class files again. |
| A program that starts by itself | In the folder `class`: `sudo sh arcade.sh off` after Arcade Night, `sudo sh unbell.sh` after Not as Root, `sudo sh unslow.sh` after From Power to Page. |

To begin each class with a setup of your own, make it once and pick **Export…** in the **More** menu of its [profile](profiles.md). Before class, press **Get Profiles**, then **Import a File**, and then **Load** on the new card. Changes always go into the profile that is loaded, so the file stays as you made it.

Wait half a minute after the last change before you pull the cable.

---

## What students can change

The page has no accounts with fewer rights. Whoever has the code can change everything there, the Wi-Fi and the updates included. The account for SSH may do everything on the Pi. So a team gets the code of its own Pi and no other.

The PC gets a controller from the Pi. It gets keys and a mouse too if somebody sets up **Keyboard + Mouse** or [a macro that types](../features/virtual-controllers.md#keys-text-and-the-pointer-from-macros). In the lessons only the teacher does that, once, in Who Are You?

[**Record a Problem**](../features/problem-recorder.md) writes down every key that is pressed on a keyboard at the Pi. It runs only when somebody starts it, and nothing is sent.

---

## Put the school's own card back

Wait half a minute after the last change, pull the cable, and swap the cards.

One thing stays on the board. At its first start the card updates the board's bootloader, a program in a chip that starts the system, and turns off its network install. The order in which the board looks for a system stays the same, so your other cards start as before. [The bootloader](../reference/card-image-internals.md#the-bootloader) has the details.

Raspberry Pi Imager can write a card that puts the factory settings back. Pick your board, then **Misc utility images**, then **Bootloader** and **SD Card Boot**. Start the Pi with that card once.

---

## Related pages

- [Raspberry Pi lessons](https://padforge.org/embedded/education/): the lessons, the parts, the pins, and the list for the IT team.
- [Lessons in math, science and more](https://padforge.org/education/): for every grade, with a controller and a browser.
- [Course guide](https://padforge.org/education/files/course-guide.pdf) (PDF, 20 pages): every lesson by course and grade, with plans for a week, a quarter and a semester.
- [Several controllers on one cable](several-controllers.md): two to seven players, and which presets make room.
- [Another network, a lost code](moving-and-recovery.md): when a Pi comes to another room.
- [PadForge in a classroom](https://padforge.org/docs/guides/classroom/): PadForge on a Windows PC in class.

---

*Last updated for PadForge Embedded 7.1.1.*
