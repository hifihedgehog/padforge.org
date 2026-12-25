# The Display

*With a TV or a monitor on its HDMI port, the Pi shows pages of its own. You work them with a controller, a keyboard or a finger on a touch screen.*

![The first page on the display. Gaming PC is connected and picked, Office PC is offline, and below them are Pair Another Device, Wi-Fi, Show the Access Code and Settings. The address of the Pi's page and a code for a phone's camera are at the right](../images/the-display-first-page.webp)

On these pages you put the Pi on your Wi-Fi, link it with a PC, [play that PC's games](remote-play.md) and set up the display itself. Everything else is on [the Pi's page](the-page.md) in a browser.

You need no display to use PadForge Embedded. If you want to set the Pi up without a phone or a computer, follow [Set up at the display](../guides/set-up-at-the-display.md).

---

## What you need

- A display and a cable. The Pi has two micro HDMI ports, so the cable needs that plug at one end. Either port works, and you can connect the display while the Pi runs.
- Something to work the pages: a controller on the Pi, a keyboard or [a touch screen](#with-a-finger).

The display cannot pair a Bluetooth controller. [Do that on the Pi's page](../guides/bluetooth.md) or plug the controller in. One that connects without pairing, such as a Switch 2 Pro Controller, moves these pages only after you have given it to a virtual controller on the Pi's page.

The Pi needs no computer on its USB-C port for any of this. The port is then for power alone.

If the display stays dark, see [Nothing shows on the display at the Pi](../troubleshooting.md#nothing-shows-on-the-display-at-the-pi).

---

## The first page

The page has the title **PadForge**. Your paired PCs are in a list, each with **Connected**, **Offline** or **Needs PadForge 7** beside its name. Pick one to [play on it](remote-play.md#on-a-display). The PC you watched last is picked already.

| Row | What it opens |
|---|---|
| **Pair a Device** | [Linking the Pi with a PC](#link-a-pc), and ending a pairing. Once a PC is paired, the row reads **Pair Another Device**. |
| **Wi-Fi** | [The networks in range](#wi-fi). The row shows the one the Pi is on. |
| **Show the Access Code** | [The code that opens the Pi's page](#the-access-code), for a minute |
| **Settings** | [The edges, the resolution and the rest](#settings) |

At the right are the address of the Pi's page and a code for a phone's camera. A phone on the same network opens the page with it. Both are there once the Pi is on a network. A line on the page says how many controllers are connected.

If the page says that the engine is stopped, no controller works. Open **Home** on the Pi's page and click the flame beside **Input Engine**. A keyboard or a finger still picks the rows here, such as **Wi-Fi** and **Show the Access Code**.

### The buttons

| Press | What it does |
|---|---|
| D-pad or left stick | Moves |
| The lower face button | Picks. It is A on an Xbox controller, Cross on a PlayStation controller and B on a Nintendo controller. |
| The right face button | Goes back |
| **View** and **Menu** together, for a second | Gives the controllers to the display. Over a PC's picture it opens [the menu](remote-play.md#the-menu-over-the-picture). |

On a DualSense, **View** and **Menu** are the Create and Options buttons. On a Nintendo controller they are minus and plus.

The bottom of each page names the buttons that do something there, as they look on your controller.

---

## Who has the controllers

The same controllers move these pages and play your games, so one side has them at a time.

The display has them by itself only while nobody else could be using them. Somebody else is any of these:

- A computer that gets the Pi's controllers over the USB-C cable
- A browser that has the Pi's page open or shows a PC's screen
- An emulator that reads the [Motion Server](motion-server.md)
- A paired PC that is connected. One that dropped out still counts for two minutes, and so does a paired PC in the first two minutes after the Pi starts.

If one of them is there, the bottom of the page says **Hold both for a second to use the controllers here**. Hold **View** and **Menu** for a second, and the display has them. The right face button on the first page gives them back, and so do **View** and **Menu** there.

Whoever joins later takes the controllers. A paired PC is the exception, because it connects by itself. If it comes while you are using the display, the display keeps them until you give them back. You are using it while you wait for a PC's picture, while you compare two codes, and for a minute after your last press on any page but the first.

While a PC's picture shows, that PC has the controllers. While the menu is open over the picture, the display has them.

The two buttons reach the game too while you hold them. A button that is down while the controllers change sides does nothing on the new side until you let it go.

Only controllers on the Pi itself move these pages. Those of a paired PC do not, and neither do a phone on the [Web Controller](../guides/web-controller.md) and the pad that a browser draws over a PC's picture.

---

## Link a PC

To play a PC's games, the PC needs PadForge 7. An older PadForge can still [share controllers](../guides/remote-link.md) with the Pi.

1. In PadForge on the PC, open **Extras** and then **Remote Link**. Turn on **Enable Remote Link Server**.
2. On the display, pick **Pair a Device**. If the page says **Remote Link Is Off**, pick **Turn On**.
3. Pick the PC. The list has every device with PadForge on your network that the Pi is not paired with, each with its name and its address.
4. Both sides now show six digits. Compare them.
5. If they are the same, press **Pair** in PadForge on the PC, and then pick **Pair** on the display.

The display goes back to its first page by itself, with the PC in the list.

You can also start at the PC. The question then comes up on the display by itself. While a PC's picture is on the display, it waits until you are back on the Pi's pages. The Pi's page in a browser shows the same question, and the first answer counts.

**Reject** is picked when the question opens, so one press too many pairs nothing. Two switches stand below it:

- **Gamepad Only** keeps the other side from pressing keys and moving the mouse through the Pi.
- **Allow Remote Assignment Changes** lets the other side give its controllers to virtual controllers on the Pi.

| Message | What to do |
|---|---|
| **No Answer Yet**, then **No Connection** | Check that PadForge runs on the PC with Remote Link on, and that the PC's firewall lets PadForge through. Or press **Pair** on the PC, which goes the other way round. |
| **No Answer** | Nobody answered within two minutes. Start again. |
| **Not Paired** | One of the two sides said no, or the other one is gone. |
| **Remote Link Is Locked** | The Pi's pairings are behind a password. Open the Pi's page in a browser and type it there. |
| **Remote Link Did Not Start** | The line below says why, such as a port that is in use. You change the port on the Pi's page, under **Extras**, **Remote Link**. |

To end a pairing, pick **Pair Another Device**, then **Paired Devices**, the device and **Revoke**.

Some things need the Pi's page in a browser: connecting by address, pairing with a PC on another network, giving a PC another name, and the password for your pairings. [Remote Link](../guides/remote-link.md) has them.

---

## Wi-Fi

On a Pi that knows no network, the list opens by itself with the title **Set Up Wi-Fi**. It comes as soon as a controller or a keyboard is connected and nothing else has the controllers. **Not now**, the right face button, closes it. At any other time you find it under **Wi-Fi** on the first page.

1. Pick your network. The bars show how strong it is, and a lock means that it has a password. If it is not in the list, pick **Search Again**.
2. Type the password.
3. Press **Menu**. The Pi can take a minute to join.

The page then says **Connected** and shows the address of the Pi's page. Pick **Done**.

For a network that hides its name, pick **Other Network** and type the name first.

![The keyboard on the display, with the password field of Home Wi-Fi above it and a row at the bottom that names the controller's buttons](../images/the-display-wifi-password.webp)

| Button | On the keyboard |
|---|---|
| D-pad or left stick | Moves to a key |
| The lower face button | Types it |
| The left face button | Deletes |
| The upper face button | Types a space |
| The shoulder buttons | Move the cursor |
| Left trigger | Shift |
| Right trigger | Symbols |
| **Menu** | Done |
| The right face button | Closes the keyboard |

**Show password** is a key at the bottom. The keys lie as in the keyboard layout that is picked in [Settings](settings.md) on the Pi's page.

A keyboard on the Pi types into the line too, with the same layout. **Enter** is done, and **Esc** goes back.

If the keyboard comes back with the line *A Wi-Fi password has 8 to 63 characters*, the one you typed is shorter or longer than that.

| Message | What it means |
|---|---|
| **Wrong Password** | **Try Again** keeps what you typed, so you can correct it. |
| **Network Not Found** | The Pi does not see the network any more, or not under that name. |
| **No Address** | The Pi reached the network and got no address from it. Restart the router. |
| **Could Not Join** | The line below says why. Networks that ask for a user name, and those with the old WEP security, are not possible. |

If the Pi was on another network before, it goes back to that one.

---

## The access code

A browser asks for the [access code](the-page.md#signing-in-from-another-device) before it opens the Pi's page. Until somebody has used the code or a PC is paired, it stands on the first page, under the address. The code for the camera has it in it, so a phone opens the page without typing. Before the Pi is on a network, the first page shows neither the address nor the code.

After that, the row **Show the Access Code** shows it for one minute.

---

## Settings

![Settings on the display: Screen Edges, Resolution with 1920 x 1080 at 60 Hz, Keyboard and Mouse turned on, Numbers over a Picture turned off, and Turn This Display Off](../images/the-display-settings.webp)

The line under the title names the display and the port it is on.

| Row | At first | What it does |
|---|---|---|
| **Screen Edges** | Not moved | Pulls the picture in, for [a TV that cuts off its edges](#screen-edges) |
| **Resolution** | **Automatic** | Picks [the size and the rate](#resolution). The row shows the ones that are on. |
| **Switch to HDMI-2** or **HDMI-1** | | Changes to the display on the other port. The row is there while both ports have one. |
| **Keyboard and Mouse** | On | Lets the Pi's [keyboard and mouse](remote-play.md#from-the-pis-display) control the PC whose picture is on the display. The PC has to allow it as well. |
| **Numbers over a Picture** | Off | Shows a line over a PC's picture with the pictures a second, [the delay](remote-play.md#delay), the data rate and the losses |
| **Turn This Display Off** | | [Leaves the display](#leave-the-display-to-something-else) to a desktop or another program |

They belong to the Pi and not to a profile, and they are only here. PadForge's page in a browser has none of them but the switch for the whole display.

### Screen Edges

Many TVs show less than the whole picture. The page draws a line along each edge of its picture, and the lines of the corner that moves are brighter:

1. Move the top left corner in until you see both of its lines. Press the lower face button.
2. Do the same with the bottom right corner, and press the lower face button to save.

Each press moves a corner by 2 pixels, up to 100. A TV with a setting such as *Just Scan* or *Screen Fit* does the same without a loss of size.

### Resolution

**Automatic** takes the display's own size. On a display with more than 1920 x 1200 pixels, such as a 4K TV, it takes 1920 x 1080. The rate is the one nearest to 60 Hz.

To pick another size, go to it with up and down, choose the rate with left and right, and press the lower face button. The list has every size of the display from 640 x 480 up.

A PC's picture has 1920 x 1080 pixels at most, so a larger size does not make a game sharper. A faster rate can make it smoother, as [Quality](remote-play.md#quality) explains.

### If you see nothing after a change

After a change of the resolution or the port, the display asks whether to keep it. **Go Back** is picked first, so move to **Keep It**. If you do nothing for 15 seconds, the old one comes back. So a picture you cannot see undoes itself.

If the page says **The Display Did Not Take It**, the display refused the change, and the old size is back already.

---

## With a finger

A touch screen needs two cables to the Pi: HDMI for the picture and USB for the touch. A finger then works these pages at any time, and you need not hold **View** and **Menu** for it.

- Tap a row to pick it. Drag a long list to move it.
- Tap the keys of the keyboard, and the buttons that the bottom of the page names.
- Under **Screen Edges**, drag a finger anywhere on the display to move the corner. Tap **Next** at the bottom, do the same with the other corner, and tap **Save**.
- Tap beside the menu over a PC's picture to close it.

A tap on a black display only lights it.

Over a PC's picture the finger touches the PC, and three resting fingers open the menu. [Remote Play](remote-play.md#from-the-pis-display) has the details.

---

## With a keyboard

A keyboard on the Pi works these pages at any time, and you need not hold **View** and **Menu** for it. While it is in use, the page names its keys in place of the controller's buttons.

| Key | What it does |
|---|---|
| Arrow keys | Move |
| **Enter** or **Space** | Picks |
| **Esc** | Goes back |
| **Page Up**, **Page Down**, **Home**, **End** | Move through a long list |

A keyboard that a virtual controller on the Pi uses counts as a controller here. It works the pages while [the display has the controllers](#who-has-the-controllers).

The pages have no pointer, so a mouse does nothing here but light a black display.

Over a PC's picture, [the keyboard and the mouse control that PC](remote-play.md#from-the-pis-display).

---

## When it goes black

The pages go black after ten minutes without a press, or after one minute while something else has the controllers. A page that stands still for hours can burn into some displays.

Press a button or a key, or move the mouse, to light the display again. That first press does nothing else. While you play elsewhere, hold **View** and **Menu**.

A PC's picture stays on. [Overlays](overlays.md) such as the name of a new profile show on the black display too.

A display that is black or unplugged gives the controllers back.

---

## Language and colors

The pages speak the language you pick on the Pi's page, under **Settings** and then **Language**. In Arabic, Central Kurdish, Persian and Urdu they run from right to left. If the Pi has no font with all the letters of a language, its display shows English.

The colors follow the [theme](themes.md) that is on, but not **Light**. With **Light** the display stays dark.

---

## Leave the display to something else

The switch **Use a Display** turns the pages off and on. It is on the Pi's page under **Extras**, **Remote Play**, on the card **Display**. On the display itself, **Turn This Display Off** in the settings does the same, after a question. To bring the pages back, you need the switch in a browser.

While it is off, a desktop or another program can use the display. A PC's picture ends when you turn it off. No restart is needed.

On the card from PadForge Embedded it is on. If you [installed PadForge Embedded on Raspberry Pi OS or Debian](../start/installation.md#raspberry-pi-os-or-debian) with a desktop, it is off, and the desktop stays. To have PadForge's pages there, turn the switch on and end the desktop. On Raspberry Pi OS, `sudo systemctl stop display-manager` ends it until the next restart. As long as the desktop runs, it keeps the display, and the card says so. PadForge tries again every five seconds.

## What has been tried

Tried between a Windows 11 PC and a Raspberry Pi 400 whose HDMI port was told that a 1080p display is there. A real TV has not been tried yet. The first page has also run with the data that 42 TVs and monitors send about themselves. The touch screen, the keyboard and the mouse were made up by Linux, joining a Wi-Fi from the display ran against a made-up network, and nobody has used these pages beside a running desktop.

## Related pages

- [Remote Play](remote-play.md): your PC's games on this display or in a browser.
- [Set up at the display](../guides/set-up-at-the-display.md): from a new card to the first game without a phone.
- [Overlays](overlays.md): what else the Pi draws on its display.
- [Another network, a lost code](../guides/moving-and-recovery.md): every way back to the Pi's page.
- [Display Internals](../reference/display-internals.md): how the Pi finds a display and draws on it.

*Last updated for PadForge Embedded 7.0.0.*
