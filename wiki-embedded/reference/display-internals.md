# Display Internals

*How PadForge Embedded finds a display at the Pi's HDMI port, takes it, picks a mode, draws its own pages and overlays on it, and shows a PC's picture below them.*

For the user-facing side see [The Display](../features/the-display.md). How a PC's picture reaches the Pi is on [Remote Play Receiver](remote-play-receiver.md), and how it is decoded is on [Video Decoder Internals](video-decoder-internals.md).

Two parts do the work. `libboxscreen.so` is a small C library that talks to the kernel: to the display driver through DRM and KMS, and to the decoders. The installer compiles it on the Pi. The rest is C# inside the program that also runs PadForge. No desktop and no window system lies between the program and the display.

---

## Files and threads

Files without a folder are in `tools/box/model/screen`.

| File | Responsibility |
|---|---|
| `tools/libboxscreen/display.c` | The display hardware: sockets, modes, planes, one change for each refresh |
| `tools/libboxscreen/boxscreen.h`, `ScreenLib.cs` | The library's calls, for C and for C# |
| `BoxScreen.cs` | Finds and turns on the display, feeds the decoder, shows pictures and drawings |
| `StreamClient.cs` | Decides which page is up and who has the controllers, draws, talks with the PC |
| `StreamHost.cs` | What the display needs of the rest of the program |
| `ScreenPages.cs` | The pages as data, the flow between them, and when the display goes dark |
| `ScreenPainter.cs`, `ScreenKeysPainter.cs`, `ScreenSymbols.cs` | Draw a page and say which part of it is new |
| `ScreenParts.cs` | The interfaces of page groups and layers, and the stack of layers |
| `ScreenLink.cs`, `ScreenNetwork.cs`, `ScreenCode.cs`, `ScreenSetup.cs` | The page groups for pairing, Wi-Fi, the access code and the display's settings |
| `ScreenKeys.cs` | The on-screen keyboard |
| `ScreenPads.cs`, `PageKeys.cs`, `ScreenTouch.cs` | Controllers, keyboards and fingers on a page |
| `TouchPanels.cs`, `TouchDesk.cs`, `BoxTouch.cs` | Touch panels, and what each finger is for |
| `KeyDesk.cs`, `BoxKeys.cs` | Keyboards and mice while a PC's picture is up |
| `DesktopLayers.cs`, `OverlayLayers.cs`, `OverlayWindows.cs` | Screen overlays, crosshairs, menus and flyouts as layers |
| `ScreenNote.cs` | A note over a picture |
| `TouchSurface.cs`, `TouchWindows.cs` | The Touchpad Overlay and the Touch Controller as layers |
| `Magnifier.cs`, `ScreenZoom.cs` | The magnifier |
| `ScreenWords.cs` | The words, the language and its font |
| `ScreenSettings.cs` | The file `screen.json` |
| `LinkPlay.cs`, `ScreenSound.cs` | The way to the PC and its sound, see [Remote Play Receiver](remote-play-receiver.md) |

Four threads belong to the display.

| Thread | Work |
|---|---|
| `box screen` | Everything that touches the hardware: the sockets, the decoders, the planes |
| `box display` | The pages, the layers, the controllers on the pages, the talk with the PC |
| `touch panels` | Reads touch panels, and sleeps while there is none |
| `keyboards and mice` | Reads keyboards and mice while a display is on |

PadForge's input loop reads the controllers for the pages, and PadForge's interface thread draws the overlay windows.

From the decoder to the display, a PC's picture passes through the `box screen` thread alone. That thread does not wait while another one copies a drawing into the display's memory, so a large drawing holds up no picture.

---

## Finding a display

The program first reads `/sys/class/drm`, which opens no hardware. Each socket has a folder there, and its file `status` begins with `connected` while a display is plugged in. Without a display the hardware stays closed.

With a display there, `boxdisp_open` tries `/dev/dri/card0` to `/dev/dri/card7`. It keeps the first card that has atomic mode setting, a connector, and a plane that takes NV12 pictures. A card that only renders has no connector. The program may open the cards because its service adds the group `video` to its user.

Sockets are named by their kind and the kernel's number, such as `HDMI-1` and `HDMI-2`. One display is on at a time, picked in this order:

1. The socket chosen in the display's settings, while it has a display.
2. The first socket that has one.
3. A display that did not turn on before. It stays last until it is unplugged or another mode or socket is chosen.

If a display is plugged into the chosen socket while another one is on, the program changes over to it.

| Situation | Next look |
|---|---|
| A display is on | 0.5 seconds |
| No display at any socket | 2 seconds |
| The hardware did not open, another program has it, or the display did not turn on | 5 seconds |
| A fault in the `box screen` thread, which closes everything first | 5 seconds |

### DRM master and a desktop

Linux lets one program at a time change what a card shows: the card's DRM master. The kernel gives the role to the first program that opens the card while nobody has it. Without a desktop, opening the card is therefore enough, and the library asks for nothing more.

A running desktop has opened the card before. The program can still open it and read its sockets and modes, but its first mode change is refused with `EACCES`. That tells the program that somebody else has the display. It tries no further mode, closes the card, sets its state to `Taken` and tries again 5 seconds later. PadForge's page in a browser then says that a desktop or another program is using the display.

To stay out of a desktop's way, the program looks once at its start for `/etc/systemd/system/display-manager.service`, systemd's name for an installed desktop's display manager. If that file is there, the display is left alone until somebody turns on **Use a Display** under **Extras**, **Remote Play**. The switch writes its answer into `screen.json`, and that answer counts from then on.

Turning the switch off ends a picture, closes the pages, gives the controllers back and closes the card.

### The display's description

The kernel reads the display's description, its EDID, each time the program turns the display on. The name on the display's settings page comes from it. At every look the program compares the description with the one it started with. A different one means another display, and the socket is turned off and on again.

If a display gives no description, the program has the kernel ask again: every 5 seconds for the first minute, then once a minute while no picture plays, and once more right before a picture starts.

---

## The mode

`InOrder` in `BoxScreen.cs` sorts the display's modes into the order in which they are tried. The first one that the hardware accepts stays. Interlaced modes are left out, and an interlaced preferred mode counts as none.

1. The size from the settings, at the rate nearest to the one chosen there.
2. 1920x1080 at the rate nearest to 60 Hz, if the display's preferred mode is wider than 1920 or higher than 1200 pixels, or if it names none.
3. The preferred size at the rate nearest to 60 Hz.
4. The preferred mode itself.
5. 1920x1080 at the rate nearest to 60 Hz.
6. All others with no more pixels than 1920x1200, the largest first.

A PC is asked for 1920x1080 at most, so a display with more pixels gets that and enlarges it itself.

| Display | What it gets |
|---|---|
| 3840x2160 television that also takes 1920x1080 | 1920x1080, near 60 Hz |
| 1920x1080 monitor for 144 Hz | 1920x1080, near 60 Hz |
| 1920x1200 monitor | 1920x1200, near 60 Hz |
| 1366x768 monitor | 1366x768, or 1920x1080 if the hardware refuses that and the monitor takes it |
| Display without a preferred mode | 1920x1080 if it has that, otherwise its largest mode up to 1920x1200 |
| Display that names no mode | Nothing, and the log says so |

Turning a display on is one atomic change: the mode and the active flag of a CRTC, and the connector that it feeds. `pick_pipe` takes a CRTC that feeds no other connector, the current one first. Before the change, the library turns off every plane that another program or the kernel's text screen left on that CRTC, so the display starts black. If the driver has the connector property `content type`, it is set to `Game`.

The list under **Resolution** has every mode from 640x480 up that is not interlaced. The program's own choice comes first. Another mode or socket turns the display off and on again. New screen edges take effect while a picture runs.

---

## The canvas

Pages and layers are drawn on a canvas. It has the size of the mode up to 1920x1200. For a larger mode it is scaled down to fit into 1920x1080, and the display hardware enlarges it.

| Mode | Canvas |
|---|---|
| 2560x1440 | 1920x1080 |
| 3440x1440 | 1920x804 |
| 3840x2160 | 1920x1080 |

Without a choice in the settings, the program uses such a mode only if the display has no 1920x1080 that the hardware accepts.

A pixel has 32 bits, blue first, with the color multiplied by the opacity. A canvas of 1920x1080 is 8,294,400 bytes. Up to three of them lie in the display's memory: one is shown, one is on its way to the display, and one is free for the next drawing. The program draws in memory of its own and only copies the result there.

---

## The planes

The display hardware stacks several layers while it sends an image out. The kernel calls them planes. The library uses up to 17 of them on a Raspberry Pi 4 and up to 15 on a Raspberry Pi 5. A Raspberry Pi 400 has the display hardware of the first, a Raspberry Pi 500 or 500+ that of the second.

| From the back | Plane | What lies on it | `zpos` |
|---|---|---|---|
| 1 | The primary plane | The PC's picture | 0, which the driver fixes |
| 2 | Up to 15 overlay planes, 13 on a Raspberry Pi 5 | Enlarged parts of the same picture, for the magnifier's lens | 2 and up |
| 3 | The last overlay plane | The drawing with pages, menus, overlays and crosshairs | Above all others |

`pick_layers` hands them out when a display is turned on. The drawing gets the last overlay plane that takes ARGB pixels, and the lens gets those before it that take NV12. With a single overlay plane there is a drawing and no lens.

The driver has 16 overlay planes, which leaves 15 for the lens. The hardware of a Raspberry Pi 5 needs a handle for each color plane that it reads, and it has 32. The picture takes two, the drawing one and each part of a lens two, so 13 parts bring the count to 29. The library tells that hardware by the pixel format P010, which the driver lists for it alone.

A picture is never copied. The decoder hands its buffer on as a DMABUF, and the plane reads that buffer. The kernel is told how the pixels lie in it: in rows, or in columns of 128 bytes, as HEVC pictures come. Colors are read as BT.709 with limited range.

A picture is shown as large as it fits, in the middle. On a 1920x1080 display a picture of 1440x1080 begins at column 240, and one of 1920x800 at line 140.

The drawing's plane covers only the rectangle that has something in it, down to that of a single crosshair.

For a television that cuts off the edges, the connector has four margins of 0 to 100 pixels. The kernel's driver moves and shrinks every plane into what they leave.

---

## One change for each refresh

All that is asked of the display gathers in one record: the picture, its place, the lens, the drawing and the margins. `boxdisp_commit` sends it as one atomic change without waiting, and all of it takes effect at the same refresh. The kernel then sends a page flip event with the time of that refresh and its number. One change is on its way at a time.

If a newer picture comes while one waits, the older one goes back to the decoder without being shown.

A new drawing takes no refresh from a picture. While pictures come, the drawing waits for the next one and goes out with it. If none comes within a refresh and a half, which is 25 milliseconds at 60 Hz, it goes out alone. If the last picture is more than 100 milliseconds old, the drawing goes out at once.

When one picture comes late, the next one waits behind it, and so does every one after that. The library therefore looks at how long each picture waited. After 600 in a row that waited for more than one refresh and 2 milliseconds, it holds the waiting one back until the next picture replaces it. That costs one picture and takes one refresh off the delay.

### 60, 75 and faster displays

The Pi asks a PC for pictures as large as the display, up to 1920x1080, and for a rate that divides the display's rate evenly and is 76 a second at most.

| Display | Pictures a second |
|---|---|
| 50 Hz | 50 |
| 60 Hz | 60 |
| 75 Hz | 75 |
| 100 Hz | 50 |
| 120 Hz | 60 |
| 144 Hz | 72 |
| 165 Hz | 55 |
| 240 Hz | 60 |

Each picture then stays for the same number of refreshes. The program itself picks the rate nearest to 60 Hz, so the faster rows apply when somebody chose such a rate, or when the display has no slower one.

### When the kernel refuses a change

The log gives the reason, and the next change asks for less. The lens gives up half of its planes, and half again down to none. Then an enlarged picture goes back to its own size. Then the picture goes out without the drawing. After more than 100 refusals in a row, or when the kernel says that the card is no longer the program's, the card is closed and opened again 5 seconds later.

---

## How a page is painted

`ScreenPages.cs` describes a page as data: a title, a line, rows, a note, and hints for the buttons. While the page looks the same, nothing is drawn.

`ScreenPainter` arranges a page into pieces. Each piece knows its place, what it shows and how to draw itself. A new page is compared with the one before, piece by piece. The places of pieces that went or came are cleared and drawn again, each with everything that touches it. A page on another background is drawn as a whole. So is every page after a change of the theme or the language.

All sizes are in units. A unit is a 1200th of the canvas's width or an 810th of its height, whichever is smaller. On a small display it is at least 0.75 pixels, as long as 800 by 600 units fit.

| Canvas | Pixels in a unit |
|---|---|
| 1920x1200 | 1.48 |
| 1920x1080 | 1.33 |
| 1280x720 | 0.89 |
| 1024x768 | 0.85 |
| 640x480 | 0.75 |

A row is 63 units high, and 56 in the menu over a picture. A text without enough room gets smaller in steps of 5 percent, down to 75 percent, and after that it ends in an ellipsis. A list longer than the page has a mark above or below where there is more. The ring on a page that waits turns once in 1.1 seconds, in ten steps. The colors are those of PadForge's web pages in the theme that is on.

### From the page to the display

`ScreenStack` lays the layers over the page. As long as no layer shows, the page's own bitmap goes to the display. The first layer that shows brings a second bitmap for the page and the layers together. From then on a change clears its rectangle there, copies that part of the page, and lets each layer that meets the rectangle draw itself, the lowest first.

`BoxScreen.Draw` takes the changed rectangle to the display. The three canvases take turns, so each of them has missed what went into the other two. The program keeps a rectangle for each canvas around everything it missed, and copies that much. If no canvas is free, it waits for one, so drawing runs at the display's pace.

With a display on, the `box display` thread sleeps for at most 100 milliseconds between two turns while the pages have the controllers, and for 50 otherwise. A turning ring or a sliding overlay shortens that. A press, a finger, a key, news from the PC or a finished overlay wakes it at once.

---

## The pages and their flow

`ScreenFlow.Page` works out at each turn which page is up:

1. While a PC has been asked for its picture, the state of that picture decides.
2. Otherwise it is the page group that is open.
3. Otherwise it is the first page.

A page stands on a background of its own, on the last picture darkened, or as a card at the right edge with the picture still running.

### The first page

It lists the paired PCs, each with **Offline**, **Connected** or **Needs PadForge 7**. The pick begins at the PC that was watched last, or at the first one that is connected. Below stand the rows of the page groups. At the right is the address of PadForge's page, as text and as a QR code for a phone. Until the access code has opened the page once or a PC is paired, the code stands there too and is part of the QR code. While the Pi has no network, both stay away. A PC that has just been paired joins the list once it is connected or the attempt to connect is over. If PadForge's engine is stopped, a line says to start it in a browser. The rows of the page groups stay, and a keyboard or a finger picks them.

### A PC's picture

After a press on a PC, one page shows how far the request is: the call to the PC, the question there with the time that is left, the start of the picture. A state that passes within 120 milliseconds is not shown. After 5 seconds without an answer the page says **No Answer Yet**. Once the first picture is on the display, the page goes away and the controllers play on the PC.

If the line breaks, the last picture stays, darkened, until it comes back. When a picture ends, a page gives the reason and offers another try.

The menu is a card over the running picture. Its rows are **Keep Playing**, **Quality**, **Display**, **Sound**, **Pointer Size** and **Stop**. **Display** is left out for a PC with one display. What is chosen for a PC is kept for the next time.

### Page groups

A page group is an `IScreenPart`. It adds rows to the first page, can come up by itself, hands out its page and hears the presses on it.

| Group | Its row on the first page | Comes up by itself |
|---|---|---|
| Pairing | **Pair a Device**, and **Pair Another Device** once one is paired | For a pairing question, also over another group's page |
| Wi-Fi | **Wi-Fi** | On a Pi without a network |
| Access code | **Show the Access Code** | Never |
| Settings | **Settings** | Never |

None comes up while a PC has been asked for its picture. A page that came up by itself takes no press for half a second, since that press was meant for the page before.

### Linking a PC

The list of devices nearby is read every 250 milliseconds. A new device is added at the end, so no row moves under a press. A device that is called from here has 20 seconds to respond.

The question page shows PadForge's six digits in large type, and its pick begins at **Reject**. PadForge's page in a browser shows the same question, and the first answer counts. The question stays open for 2 minutes. If Remote Link is off, the page says **Remote Link Is Off** and offers to turn it on. Paired PCs can be revoked here too.

### Wi-Fi

The Wi-Fi pages ask the setup helper, the service that also answers the setup page on a phone, with the requests `state`, `networks`, `scan` and `join`. From the first page they ask every 5 seconds, and on their own pages every half second.

The list comes up by itself when the helper has opened its setup network, no network is saved, the engine runs, the display has the controllers, and a controller or a keyboard is connected. **Not now** keeps it away until the Pi has been connected once.

After a wrong password, what was typed is still in the line. A join that comes to no end is given up after 2 minutes. No network name and no password goes into the log.

### The access code and the settings

When the access code is gone from the first page, the row **Show the Access Code** stands there. It shows the code for one minute.

The settings are **Screen Edges**, **Resolution**, **Keyboard and Mouse**, **Numbers over a Picture** and **Turn This Display Off**. With a display at both sockets there is also a row that switches to the other one. **Screen Edges** moves two corners by 2 pixels for each press, up to 100.

Another resolution or another socket may show nothing, so it is tried first. Once the display is on again, the page asks whether it stays and waits 15 seconds for the answer. **Go Back** is picked at first, so a blind press returns to the mode before, and so does no press at all. If the display came on in another mode than the one asked for, the page says **The Display Did Not Take It**. The file changes only after **Keep It**.

---

## What works the pages

### A controller

The lower face button accepts and the right one goes back. The D-pad and the left stick move the pick. A stick counts from 50 percent of its way and is back below 35. A direction that is held repeats after 380 milliseconds and then every 90. These are the numbers of PadForge's On-Screen Keyboard.

Every controller that PadForge reads as a gamepad can do this, with three exceptions: one that a linked PC shares, one that a browser sends, and one that connected by itself over Bluetooth Low Energy and is not assigned to a virtual controller yet.

The same controllers play on a computer or a PC, so one side has them at a time. `PadOwner.Decide` settles which:

- A dark display never has them.
- The menu over a picture has them. Without the menu they play on the PC.
- The pages have them as long as nobody else could want them. Others are a computer on the USB cable, a program that reads the motion server, a browser that has PadForge's page open or watches a PC, and a linked PC that is connected now or was within the last 2 minutes. After a start, a paired PC counts as connected for those 2 minutes.
- View and Menu held for a second give them to the pages all the same. The back button on the first page returns them.
- A computer or a browser that joins later gets them. A PC that connects leaves them to somebody who uses the pages just then.

While the pages have a controller, the mappings, the USB port and the linked PCs see it at rest. The hold is a lease of 500 milliseconds that the `box display` thread renews every 100. If that thread hangs, the input loop lets the controllers go by itself.

### A keyboard and a mouse

The arrow keys move the pick, Enter and Space accept, and Escape goes back. Page Up and Page Down move by one row less than the page shows. Home and End go to the ends. The numeric keypad does the same whatever Num Lock says. A keyboard that is assigned to a virtual controller works the pages only while the display has the controllers.

The pages have no mouse pointer. A mouse lights a dark display and does nothing more.

### A finger

A finger picks the row it lands on and presses it when it lifts there. On a row with a choice, a tap within 24 units of an arrow steps that way, and any other tap counts as the accept button. Hints can be tapped too, up to 10 units beside them. A long list follows the finger once it has moved 14 units, and so does the corner on the page of the screen edges. A tap beside the menu closes it. One finger counts at a time.

---

## The on-screen keyboard

`ScreenKeys.cs` puts the engine of PadForge's On-Screen Keyboard, in its Grid layout, on a page with one line of text. The names and passwords of Wi-Fi networks are typed with it. It has no suggestions and no row of function keys.

The keyboard layout is the one chosen for the Pi. If that lacks one of the letters a to z, the US layout takes its place. The symbols page begins with the printable ASCII characters that the layout has on no key, so all of them can be typed.

| Button | What it does |
|---|---|
| Lower face button | Types the key |
| Left face button | Deletes the character before |
| Upper face button | Space |
| Menu | Done |
| Left and right shoulder button | Move the cursor |
| Left trigger | Shift |
| Right trigger | Symbols |
| Right face button | Cancel |

The input loop does the typing, so no press is too short for it. A finger types as it lands on a key. A keyboard at the Pi types into the same line, dead keys included. A hidden password shows as dots, and a key in the last row reveals it. The line takes 32 bytes for a name and 64 for a password.

---

## The layers

Everything that lies above a page or a picture is an `IScreenLayer`. It says where it lies and what of it changed, and it draws itself. PadForge on Windows gives each of these a window of its own. Here PadForge's code still decides what they show, and small stand-ins for the windows turn that into pictures.

| From the lowest up | Layers | Where it shows |
|---|---|---|
| Magnifier | 1 | Over a picture without a page |
| Screen overlays | 8 | Over a picture without a page, and on the first page |
| Crosshairs | 10 | Over a picture without a page |
| Touchpad Overlay | 1 | Over a picture without a page, while a touch panel is connected |
| Touch Controller | 1 | Over a picture without a page, while a touch panel is connected |
| PadForge's menu | 1 | Everywhere, also on a dark display |
| Flyouts, such as the one for a profile change | 2 | Everywhere, also on a dark display |
| The line with numbers | 1 | Over a picture, also beside its menu |
| A note | 1 | Over a picture without a page, for 8 seconds |

While the setup page of the screen overlays or the crosshairs is open in a browser, they show everywhere, also on a dark display. The browser repeats that it is open, and 12 seconds after its last word the page counts as closed.

A crosshair is centered on the PC's picture, also when black bars stand beside it. The menu and the flyouts are larger than on a desk: 1.8 times at 1920x1080.

---

## The magnifier

The magnifier copies no pixel. The display hardware scales the picture, and the program works out rectangles.

| Mode | What the hardware does | What is drawn |
|---|---|---|
| Lens | Shows a part of the picture again, on planes of its own | The border |
| Full Screen | Shows the whole picture at a larger place | Nothing |
| Spotlight | Nothing | The shade around the circle |

A plane is a rectangle, so a square lens takes one. A round lens is built of rectangles in steps along the circle, always an odd number of them. The program takes the smallest number whose steps the border hides. Without a border, or with one too thin for that, it takes up to 15, or 13 on a Raspberry Pi 5. All of them together use at most 5,500 pixels of the picture's width, and none is smaller than two pixels of it.

The mouse pointer is part of the PC's picture, so the program does not know where it is. The magnifier centers on the middle of the display, or on the first crosshair's place if it is set to follow the crosshair.

If the picture's width changes under a lens, the first change goes out without the lens, and the lens follows. `Under` in `ScreenZoom.cs` turns a place on the display back into a place in the picture, so a finger or a mouse hits what is seen in the enlarged picture.

---

## Touch panels and the place of a finger

`TouchPanels.cs` watches `/dev/input` and looks at each `event` node there. The kernel's lists under `/sys/class/input` say whether it is a touch panel: it has the property `INPUT_PROP_DIRECT` and the multitouch codes for slot, place and tracking number. No other device is opened. A panel can come and go at any time.

The kernel keeps a slot for each finger, and the program takes up to 64. If events were lost, it asks for all slots anew.

A place on the panel is taken as a part of the whole display. The screen edges come off, and the rest is scaled to the canvas:

```
canvas x = (part * display width - left edge) * canvas width
           / (display width - left edge - right edge)
```

There is no calibration and no rotation. The program does not know which display a panel belongs to, so every panel counts as that of the display that is on.

A finger belongs to what it landed on until it lifts. With a page up, that is the page. Over a picture it is the Touch Controller, where one of its pictures is not clear at that place, then the Touchpad Overlay, then the PC, if the PC lets the Pi control it. The PC gets up to 10 fingers, each as two numbers from 0 to 65535 across and down the picture. A finger on a black bar is for nobody. What the panel reports as a palm goes neither to a page nor to the PC.

Three fingers that rest for a second on the picture or a black bar, and not on an overlay, open the menu. A finger rests while it moves less than 6 percent of the canvas's shorter side.

### Keyboard and mouse over a picture

The keyboards and mice at the Pi go to the PC while its picture has the display to itself, **Keyboard and Mouse** is on, and the PC allows control. Keys go by their place on the keyboard, so the PC's layout decides what they type. Ctrl+Alt+Shift+Z stops that and starts it again. When the picture goes away, everything that was held is released on the PC. A key that no PC gets works the pages, and Escape opens the menu.

---

## Languages and fonts

The pages are in the language that is chosen on PadForge's page, one of 112. A text that a translation lacks is in English. In Arabic, Central Kurdish, Persian and Urdu the pages are mirrored, and text begins at the right.

Text is set in Selawik, which the program brings along. A language with a letter that Selawik lacks gets Noto Sans for all of its text, so no word is set in two fonts. Other scripts come from Debian's font packages: Noto fonts for each script, WenQuanYi Micro Hei for Chinese and Korean, Motoya L Cedar for Japanese. A language with a character that no font has falls back to English. With PadForge's Aurebesh, everything that somebody types or compares stays in plain letters, such as addresses, codes and passwords.

---

## The dark display

A page that stands for hours can burn into a display, so `ScreenLight` clears it after a time without a press.

| State | Dark after |
|---|---|
| The pages have the controllers, or a PC was asked for its picture | 10 minutes |
| Others have the controllers | 1 minute |

A picture and a pairing code keep the display lit. A request that a PC has not answered yet ends when the display goes dark. The socket stays on and shows black, and PadForge's menu and flyouts still show there.

The first press, key or finger on a dark display lights it and does nothing more. While others have the controllers, a player's press lights it only after a minute without one. View and Menu held together light it at any time.

---

## When the display is unplugged

| Time | What happens |
|---|---|
| Within 0.5 seconds | The program sees that the socket is empty and waits, so that a display that drops the line for a moment keeps its page |
| During the wait | If the cable turns up in a socket that was empty before, that display is turned on at once |
| After 10 seconds | The display counts as gone. A display that stood at the other socket all along takes over. Without one the pages close, the controllers go back and the card is closed |
| After about 70 seconds | A PC's picture that still runs is ended, and the PC is told |

A display that is plugged in after that wait is turned on anew. If the PC still sends its picture, the newest one shows at once, since the program keeps it.

When the program itself turns the display off and on for another mode, the pages stay for up to 20 seconds.

---

## The settings file

`screen.json` lies beside PadForge's settings file. It holds only what differs from the default.

| Field | Meaning | Default |
|---|---|---|
| `On` | Whether the display is used | Yes, unless a desktop is installed |
| `Socket` | The chosen socket, such as `HDMI-2` | The first with a display |
| `Width`, `Height`, `MilliHertz` | The chosen mode | The program's own choice |
| `Left`, `Top`, `Right`, `Bottom` | The screen edges in pixels, 0 to 100 | 0 |
| `LastPc` | The PC that was watched last | None |
| `Views` | Quality, sound, display and pointer size for each PC | Balanced, sound on, main display, size 1 |
| `Numbers` | The line with numbers over a picture | Off |
| `Keys` | Whether keyboards and mice go to the PC | On |

The program writes `screen.json.tmp` first, flushes it to the card and renames it, so a power cut leaves the old file or the new one. If the file cannot be read, the program begins with the defaults, and the log says so.

---

## Log lines

| Line | When |
|---|---|
| `screen: HDMI-1 is on, 1920x1080 at 60 Hz` | A display was turned on |
| `screen: the display did not turn on: ...` | No mode worked, or another program has the display. The rest is the reason |
| `screen: the display hardware did not open: ...` | No card could be used |
| `screen: a change was refused: ...` | The kernel refused a change |
| `screen: the pictures come in HEVC` | A decoder was opened for a stream |
| `touch: NAME is a touch panel for 10 fingers` | A touch panel was found |
| `display: Watching` | The state of a PC's picture changed |
| `display: the picture is over` | The Pi stopped watching a PC |

A `screen:` line that repeats the one before it is left out.

---

## The tests

The program file is `CoreCheck`, and `--serve` is what the service starts. Its other options are tests, and most of those for the display need no board.

| Options | What they go through |
|---|---|
| `--display` | The pages, the presses, the layers and the dark display, on canvases of ten sizes |
| `--display --languages` | Every page in every language |
| `--zoom` | The magnifier's rectangles |
| `--over`, `--cross` | The overlays and the crosshairs |
| `--touch` | Fingers |
| `--show LIBS rules` | The order of the modes and the place of a picture |
| `--show LIBS play STREAM memory` | A recorded stream on a Pi without a display |

Stop the service before `play`, because [two decoders at once can stop the Pi](video-decoder-internals.md#trying-the-decoders-by-themselves). The word `memory` picks the writeback connector of the display hardware, which writes into memory what a display would show. `tools/libboxscreen/test/edid.py` gives an HDMI socket a made-up description through the kernel's debug interface. `tools/libboxscreen/test/try-display.c` tries the library alone.

---

## What has been tried

Tried between a Windows 11 PC and a Raspberry Pi 400 whose HDMI port was told that a 1080p display is there. A real TV has not been tried yet. The overlays, all three modes of the magnifier, a made-up touch panel, another resolution and the other socket ran on that Pi with a program in the PC's place. Nobody has tried a real touch panel, a desktop that holds the display or a Raspberry Pi 5, and joining Wi-Fi at the display has run only on a computer with a made-up setup helper.

## Related pages

- [The Display](../features/the-display.md): what a user sees and sets
- [Set up at the display](../guides/set-up-at-the-display.md): the first start with a controller
- [Remote Play Receiver](remote-play-receiver.md): a PC's picture from the network to the decoder
- [Settings and Files](settings-and-files.md): where `screen.json` lies

*Last updated for PadForge Embedded 7.0.0.*
