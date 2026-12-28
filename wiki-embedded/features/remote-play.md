# Remote Play

*Play your PC's games on a TV at the Pi, or on a phone, a tablet or another computer. The PC streams its screen and its sound, and the controllers on the Pi play.*

![A PC's game on the Pi's display. The menu is open at the right, with Keep Playing, Quality, Sound, Pointer Size and Stop](../images/remote-play-menu.webp)

The game runs on a Windows PC. PadForge 7 on that PC encodes its screen and its sound and streams them over your home network. You watch in one of two places:

| | On the Pi's display | In a browser |
|---|---|---|
| Where | A TV or a monitor on the Pi's HDMI port | A phone, a tablet or a computer that opens [the Pi's page](the-page.md) |
| What you play with | The controllers on the Pi | The controllers on the Pi, and a pad that lies over the picture |
| What else [controls the PC](#touch-mouse-and-keyboard) | A touch screen, a mouse and a keyboard on the Pi | The touch screen, the mouse and the keyboard of the device with the browser |
| What decodes the picture | The Pi | The device with the browser |
| The largest picture | 1920 x 1080 | The size of the PC's display, or of your screen if that is smaller |

If this is your first time, take one of the two walkthroughs: [Play your PC on a TV](../guides/play-on-a-tv.md) or [Play your PC in a browser](../guides/play-in-a-browser.md). This page has each setting, its values and its limits.

---

## What you need

- A Windows PC with [PadForge 7](https://padforge.org/docs/start/installation/). An older PadForge cannot show its screen.
- The PC and the Pi on the same home network, and [paired with each other](#link-the-pi-and-the-pc).
- For a display: an HDMI cable with a micro HDMI plug at the Pi's end, and a controller or a keyboard on the Pi.
- For a browser: a phone, a tablet or a computer on the same network.

The Pi needs no computer on its USB-C port for this. The port is then for power alone.

### The board and the PC's graphics card

The PC sends its picture as HEVC video if its graphics card can encode that, and as H.264 if it cannot. What the display shows depends on the board:

| Raspberry Pi | Decodes for its display | So the PC |
|---|---|---|
| 4 Model B, 400 | HEVC and H.264 | Can have any graphics card |
| 5, 500, 500+ | HEVC alone | Needs a graphics card that encodes HEVC |

NVIDIA's cards encode HEVC from the GeForce GTX 900 series on, in a laptop from the GTX 965M on. AMD's do from the Radeon RX 400 series on, and Intel's built-in graphics from the sixth Core generation on. A few small cards encode no video at all, among them the GT 1030, the RX 6400 and the RX 6500 XT.

In a browser the board does not matter, because the device with the browser decodes the picture.

---

## Turn it on at the PC

Remote Link and Remote Play are off in PadForge until you turn them on. On the PC:

1. Open **Extras** and then **Remote Link**, and turn on **Enable Remote Link Server**. If Windows asks whether PadForge may use the network, allow it for private networks.
2. Open **Extras** and then **Remote Play**, and turn on **Enable Remote Play**. The page then says **Ready. Nobody is watching.**

PadForge has to run on the PC with its engine started, and the PC has to be awake when you want to watch. While somebody watches, PadForge keeps the PC awake and its display on.

---

## Link the Pi and the PC

You pair the two once over [Remote Link](../guides/remote-link.md). From then on they connect by themselves.

1. On the Pi's page, open **Extras** and then **Remote Link**, and turn on **Enable Remote Link Server**.
2. Find the PC under **Pair Another Device** and press **Pair**.
3. The Pi's page and the PC each show six digits. If they are the same, press **Pair** on both.

With a display at the Pi you can do this [on the display](the-display.md#link-a-pc) and need no browser.

---

## The Remote Play page

On the Pi's page, open **Extras** and then **Remote Play**.

![The Remote Play page under Extras. It says Ready to watch: Gaming PC, with the buttons Show on Display and Watch beside the PC and the switch Use a Display below](../images/remote-play-page.webp)

The line at the top says which PC you can watch, or what is missing. If Remote Link is off, the button **Open Remote Link** leads there. Your PCs are listed under **Paired PCs**:

| Beside the PC | What it means |
|---|---|
| **Ready** | The PC is connected and has PadForge 7. If Remote Play is off there, a message says so when you start to watch. |
| **Not connected** | The PC is off or asleep, PadForge is not running there, or Remote Link is off on it. |
| **Connected, but it needs PadForge 7 with Remote Play on.** | The PC has an older PadForge. |

Each PC has up to two buttons:

- **Watch** opens the PC's screen in a new tab of this browser.
- **Show on Display** puts it on the display at the Pi, as if you had picked it there. The button is there while a display is on. As long as the display shows that PC, it reads **Stop**.

If a button is dimmed, hold the mouse pointer over it to read why.

With no PC paired, the card **Connect a PC** has three steps in place of the list.

The card **Display** has the switch **Use a Display** and names the display that is on, with its size and its rate. If another program has the display, the card says so. Turn the switch off to [leave the display to a desktop or another program](the-display.md#leave-the-display-to-something-else).

While a PC can be watched, **Home** has a tile that opens this page, once the Pi has a virtual controller.

---

## On a display

1. Connect the display to one of the Pi's HDMI ports. It shows [PadForge's own pages](the-display.md), with your paired PCs in a list.
2. If the bottom of the page says **Hold both for a second to use the controllers here**, hold **View** and **Menu** for a second. Somebody else has the controllers at that moment, such as a computer on the USB-C cable. [Who has the controllers](the-display.md#who-has-the-controllers) has the whole rule.
3. Pick the PC with the D-pad or the left stick and press the lower face button. With a keyboard, use the arrow keys and **Enter**. On a touch screen, tap the PC.
4. [A card on the PC](#the-card-on-the-pc) asks whether to show its screen. Press **Allow** there within a minute.

The picture comes up, and from then on the controllers play on the PC. The picture stays on without a press. It ends when you stop it, and also when the Pi has found no display for a minute.

On a DualSense, **View** and **Menu** are the Create and Options buttons. On a Nintendo controller they are minus and plus. The lower face button is A on an Xbox controller, Cross on a PlayStation controller and B on a Nintendo controller.

### The menu over the picture

To open the menu, hold **View** and **Menu** for a second. On a touch screen, rest three fingers on the picture for a second. On a keyboard, press **Esc**. If the keyboard [controls the PC](#from-the-pis-display), press **Ctrl+Alt+Shift+Z** first.

The menu opens at the right, and the picture runs on beside it. While the menu is open, the controllers move in it and not in the game.

| In the menu | Values | What it does |
|---|---|---|
| **Keep Playing** | | Closes the menu. The right face button does the same. |
| **Quality** | **Least Delay**, **Balanced**, **Best Picture** | Picks what the PC sends. [Quality](#quality) has the numbers. |
| **Display** | The displays of the PC | Picks the display of the PC that you see. The row is there when the PC has two or more. |
| **Sound** | On or off | Plays the PC's sound at the Pi |
| **Pointer Size** | 1, 1.5, 2, 3, 4 or 5 times | Draws the PC's mouse pointer larger, so that you see it from the couch |
| **Stop** | | Ends the picture and brings back the Pi's first page. The game goes on running on the PC. |

Left and right change a value, and the lower face button takes the next one. At first you have **Balanced**, the PC's main display, sound on and the pointer at its own size. The Pi remembers your picks for each PC.

### Over the picture

The Pi can draw more over the PC's picture: the notes and menus of [Overlays](overlays.md), the [Screen Overlay](screen-overlay.md) with a picture, a timer or a clock, a [Crosshair](crosshair.md), a [Magnifier](magnifier.md) and, on a touch screen, a [Touch Controller](touch-controller.md).

**Numbers over a Picture** shows how well the stream runs. It is a switch in [the display's settings](the-display.md#settings). It puts a line at the top left with the pictures a second, the delay, the data rate and the share of the data that got lost.

---

## In a browser

1. On the Pi's page, open **Extras** and then **Remote Play**.
2. Press **Watch** beside the PC. A new tab opens. The PC's row on the page **Remote Link** has the same button.
3. [A card on the PC](#the-card-on-the-pc) asks whether to show its screen. Press **Allow** there within a minute.
4. The picture starts by itself. If the page says **Tap to Play** or **Tap the picture for sound**, tap it. On a computer both say **Click**. That tap does nothing on the PC.

To go straight to the picture the next time, save the address of that tab as a bookmark. `http://NAME.local/play` works too, with the Pi's name in place of `NAME`. It shows the PC that is connected. If several are, it opens the Remote Play page, and you pick one there. A browser that is not signed in asks for the [access code](the-page.md#signing-in-from-another-device) first.

The picture's page is in English, whatever language PadForge has.

### The pad on the picture

On a phone or a tablet a pad lies over the picture: a D-pad, two sticks that also click, four face buttons, two bumpers, two triggers, View, Menu and Guide. Held sideways, the phone shows the picture on its whole screen, with the pad over it. Held upright, it shows the picture above the pad.

![A PC's game in the browser of a phone held sideways, with a D-pad, two sticks, triggers and buttons drawn over it. The small bar at the edge has a button for the pad, one for the keyboard and one for the menu](../images/remote-play-browser.webp)

To the PC, the pad is one more controller on the Pi, and it [gets a virtual controller there](#what-the-controllers-become) as the others do. On a computer the pad is put away at first, and **Show Pad** in the menu brings it.

A controller that is connected to the phone itself can take the place of the drawn pad. That works in a browser that lets a page without HTTPS read controllers. The first press only makes the controller known.

### The menu in the browser

The small bar at the edge of the picture has up to three buttons. One puts the pad away and brings it back, one opens the keyboard, and one opens the menu. While a phone held upright shows the pad, there is room for the menu's button alone. On a computer that controls the PC, the bar goes away in full screen where it would cover the picture, and **Ctrl+Alt+Shift+Z** opens the menu there.

| In the menu | Values | At first | What it does |
|---|---|---|---|
| **Play** or **Stop** | | | Starts or ends the picture. The pad plays on the PC without the picture too. |
| **Hide Pad** or **Show Pad** | | Shown, on a computer hidden | Puts the pad away or brings it back |
| **Keyboard** | | | Opens the phone's own keyboard for the PC, once [the PC allows it](#let-it-control-this-pc-too) |
| **Touch** | **Touchscreen**, **Touchpad**, **Off** | **Touchscreen** | What [your fingers](#from-a-browser) do on the PC. With **Off**, only the pad plays. On a computer the row is **Mouse and Keyboard** and says how they work. |
| **Quality** | **Least Delay**, **Balanced**, **Best Picture** | **Balanced** | Picks [what the PC sends](#quality) |
| **Display** | The displays of the PC | The main one | Picks the display of the PC that you see. The row is there when the PC has two or more. |
| **Picture** | **Whole**, **Fill Screen** | **Whole** | **Whole** shows all of the PC's screen. **Fill Screen** fills yours and cuts off what does not fit. |
| **Sound** | On or off | On | Plays the PC's sound here |
| **Pointer Size** | 1 to 5 times | 1 | Draws the PC's mouse pointer larger |
| **Pad** | **Standard**, a pad you built in the [Web Controller](../guides/web-controller.md), **None** | **Standard** | Which pad lies over the picture |
| **Pad Visibility** | 10 to 100% | 60% | How strongly the pad covers the picture |
| **Play When This Page Opens** | On or off | On | Asks the PC as soon as you open the page |
| **Fullscreen** | | | Hides the browser's own bars. The button is there where the browser allows it. |

The browser remembers your picks for each PC.

---

## The card on the PC

Whoever wants to watch has to be allowed at the PC, so somebody has to be there the first time. The card comes up at the bottom right of the PC's screen, over other windows. PadForge's **Remote Play** page on the PC shows the same question under **Waiting for You**.

The card names who asks. For the display that is the Pi's own name. For a browser it is a name such as *Android phone*. The line below says that it comes from the Pi, *a paired PC*.

| On the card | What it does |
|---|---|
| **Let It Control This PC Too** | Lets it [touch, click and type](#touch-mouse-and-keyboard) on the PC as well. It is not checked for a Pi that is new to the PC. Later it starts as your last **Allow** left it. |
| **Remember for This Device** | Keeps your answer, so the PC does not ask again. It is never checked at first. |
| **Allow** | Starts the picture |
| **Don't Allow** | Refuses it. The Pi can ask again after 30 seconds. Each further no doubles the wait, up to 32 minutes. |

After a minute without an answer the card closes, and the picture does not start.

A remembered answer counts for the whole Pi: for its display and for every browser that has the Pi's access code. If you check both boxes and press **Allow**, each of them can control the PC from then on without a question.

### Let It Control This PC Too

To change your mind later, open **Extras** and then **Remote Play** in PadForge on the PC. Once the Pi has been allowed to watch, it is in the list under **Devices**:

- **Control This PC** gives it touch, mouse and keyboard, or takes them back. It counts at once, also in the middle of a game.
- The list beside the Pi's name has **Always Allow**, **Ask Every Time** and **Never Allow**.
- **Remove** forgets the Pi. It then asks as a new one does.

### See and end it from the PC

The PC's own display shows what you see, so everybody at the PC can watch along. A note on the PC's screen names each device that starts to watch. As long as one watches, PadForge's icon near the clock has a red dot, and its menu has **Stop Remote Play**, which ends every picture.

On the **Remote Play** page, **Watching Now** lists who is watching. **Stop** ends one picture. **Stop and Block** also sets that device to **Never Allow**. **Stop All** ends them all, and **Pause** keeps everybody out for **1 Hour**, **4 Hours** or **1 Day**. A pause also lasts through a restart of PadForge. **Resume** ends it.

---

## What the controllers become

The Pi hands its controllers to the PC over Remote Link. When you start to watch, PadForge on the PC adds an Xbox Series X|S controller for each one that no virtual controller there uses yet. That is the one the game sees. Rumble comes back to the controller in your hands.

The PC gets each controller as it is. Mappings, dead zones and macros that you set up on the Pi do not count in the PC's game. Set them up in PadForge on the PC.

For another type, or for two controllers that play as one, choose it yourself on the PC:

1. In PadForge on the PC, open **Devices**. The Pi's controllers are in the list while the two are connected.
2. Click one, and click a virtual controller under **Used By**. **New Controller** beside them adds one of the type you pick.

A game counts the pad on a phone and a controller on the Pi as two players. To play with either as one player, put both on the same virtual controller this way. A **Keyboard + Mouse** controller there lets a controller type and move the PC's pointer.

If you take a controller off its virtual controller while you watch, it stays off until you start to watch again. To choose each time yourself, turn off **Automatic Virtual Controller** on the PC, under **More** on its **Remote Play** page. It is on at first.

### When no controller is added

PadForge adds none while a computer gets a controller, a keyboard or a mouse from the Pi over the USB-C cable. A computer that only powers the Pi does not count. If it is the PC you watch, its games have the controllers over the cable already and would get each press twice. If it is another computer, choose the controllers under **Used By** as above.

A controller that connects over Bluetooth without pairing, such as a Switch 2 Pro Controller, could be a neighbor's. It needs two steps once:

1. On the Pi's page, open **Devices** and give it to a virtual controller. Only then does the PC see it.
2. In PadForge on the PC, open **Devices** and give it to a virtual controller there.

---

## Touch, mouse and keyboard

You can also touch, click and type on the PC from where you watch, for example to start a game. The PC has to [allow it first](#let-it-control-this-pc-too), because whoever watches can then do everything on that PC. If it does not allow it, a tap, a click or a key brings up a line that says where to turn it on.

When the connection drops, when the page closes and when the PC takes the permission back, everything you held down goes up on the PC.

### From the Pi's display

#### Fingers on the display

A finger on the picture touches the PC's screen at that place. Windows does with it what it does on a touch screen of its own: a tap clicks, a swipe scrolls and a long press is a right click. The PC takes up to ten fingers at once.

- Black bars beside the picture take no touch.
- When three resting fingers open the menu, the PC drops their touch.
- Under the [Magnifier](magnifier.md) you touch what you see under your finger.
- The [Touch Controller](touch-controller.md) and the [Touchpad Overlay](overlays.md) keep the fingers that land on them.

#### A keyboard and a mouse on the Pi

They work as if they were plugged into the PC. The keyboard that is built into a Raspberry Pi 400 counts too. You need not click anywhere first. A line over the picture says for eight seconds that they control the PC.

- **Ctrl+Alt+Shift+Z** stops both, and the same keys start them again. The PC does not get that Z. While they are stopped, **Esc** opens the menu.
- Every other key goes to the PC, **Esc**, the Windows key and Alt+Tab among them.
- A key goes by its place on the keyboard, so the layout that is set on the PC decides which letter it types.
- A key that you mapped to a controller does both: it plays, and it goes to the PC.
- While the menu is open, the PC gets nothing from them.

To keep them out of it for good, turn off **Keyboard and Mouse** in [the display's settings](the-display.md#settings).

### From a browser

#### Fingers in the browser

On a phone, a tablet or another device with a touch screen, a finger on the picture touches the PC's screen at that place. A tap clicks, a swipe scrolls and a long press is a right click.

Two fingers zoom the picture, up to five times, and move it. That stays on your device, and the PC gets none of it. Zoom in to hit a small button.

A finger that just misses a button of the pad does nothing on the PC, so you can play and touch by turns. To have the whole picture free, put the pad away.

For a game that takes no touch, pick **Touchpad** under **Touch** in the menu. The picture then works like a laptop's touchpad:

| On the picture | On the PC |
|---|---|
| Slide | The pointer moves |
| Tap | A click |
| Tap, then slide at once | A drag |
| Tap with two fingers, or rest one finger for a moment and lift it | A right click |
| Tap with three fingers | A middle click |
| Slide with two fingers | It scrolls |
| Pull two fingers apart | Nothing. The picture is zoomed on your device. |

#### The phone's own keyboard

The keyboard button in the small bar brings it up, and what you type goes to the PC at once. While a phone held upright shows the pad, use **Keyboard** in the menu. A row above the phone's keyboard has the keys a phone lacks, such as Esc, Tab, Ctrl, Alt, the arrows and F1 to F12. It slides sideways. Tap Ctrl, Alt or Shift once to hold it for the next key, and twice to keep it down.

#### A mouse and a keyboard at a computer

Point and click in the picture. When a game hides the pointer, click in the picture once, and the mouse turns the view. **Esc** gives the mouse back, and the game gets that **Esc** too. An iPad's browser cannot hold the mouse, so in a game the view turns only until the pointer is at the edge of the screen.

The keyboard types on the PC by itself while the picture plays. A key goes by its place, as [on the display](#from-the-pis-display). The browser keeps some keys for itself, such as Ctrl+W, Ctrl+T, Alt+Tab and the Windows key. On a Mac, Cmd is the Windows key. **Ctrl+Alt+Shift+Z**, on a Mac Ctrl+Option+Shift+Z, opens the menu, and everything you held down goes up on the PC.

---

## Quality

| | Lines | Pictures a second | Data |
|---|---|---|---|
| **Least Delay** | Up to 720 | As many as your screen shows, 120 at most | Up to 10 Mbit/s |
| **Balanced** | Up to 1080 | Up to 60 | Up to 20 Mbit/s |
| **Best Picture** | As many as the PC's display and your screen both have | As many as your screen shows, 120 at most | Up to 50 Mbit/s |

These are the most the PC sends. It never sends a picture larger than its own display.

On the Pi's display:

- A picture has 1920 x 1080 pixels at most, on a 4K TV too. The TV enlarges it.
- A display with 60 or 75 Hz can get a picture for each refresh. A faster one gets half of its rate or less, so 60 a second at 120 Hz and 72 at 144 Hz.

When the network carries less than the picture needs, the PC sends fewer lines, down to 360, and goes back up when there is room again. If the picture stutters all the same, put the PC or the Pi on a network cable, or pick **Least Delay**.

When a phone or a computer is too slow for the picture in its browser, the PC sends that one fewer pictures a second or a smaller one. A note in the menu then says so. To try the full picture again, pick a quality.

### Delay

**Numbers over a Picture**, in [the display's settings](the-display.md#settings), shows the delay on the Pi's display. It counts the way through the network and the time in the Pi. It leaves out the time that the PC takes to encode a picture and the time that the TV takes to show it.

To keep the whole delay short, use a PC whose graphics card encodes HEVC, put the PC or the Pi on a network cable, and turn on the TV's game mode if it has one.

### HEVC and H.264

The Pi's display gets HEVC if the PC's graphics card can encode it, and H.264 if it cannot. A [Raspberry Pi 5, 500 or 500+](#the-board-and-the-pcs-graphics-card) decodes HEVC alone. From a PC that encodes only H.264 its display gets no picture, so watch that PC in a browser.

A browser gets HEVC if its device decodes that in hardware, and H.264 if it does not.

A PC whose graphics card cannot encode video at all uses its processor. It then sends H.264 with 1080 lines and 30 pictures a second at **Best Picture**, and 720 lines and 60 pictures a second at the other two.

---

## Sound

The Pi plays the PC's sound on the display, over the HDMI cable. If the display has no speakers, it uses the Pi's other sound output, such as a USB sound card. Without either there is no sound. A browser plays the sound on its own device.

The PC goes on playing the sound itself. To have it silent while somebody watches, open **Extras** and then **Remote Play** in PadForge on the PC, and turn on **Mute This PC While Streaming** under **More**. It is off at first. The PC's own sound comes back when nobody watches any more.

---

## The network

The PC, the Pi and the device with the browser have to be on the same home network. A guest network often keeps its devices apart, and then no picture gets through.

The Pi's display gets the picture over Remote Link, straight from the PC and encrypted, on port 27500. That is TCP and UDP. If the only way between the two is a relay on the internet, the display says **No Direct Connection**, because a relay is too slow for a picture.

A browser gets the picture and the sound straight from the PC as well, and encrypted too. The PC sends them over UDP from its **Web Controller Port**, which is 8080 at first. The port is under **More** on the PC's **Remote Play** page. PadForge opens Windows' own firewall for it. If you have another firewall on the PC, allow that port there.

What you press, touch and type in a browser goes to the Pi first, and the Pi hands it to the PC. The way from the browser to the Pi is not encrypted. [Network](network.md) has more on that and lists every port of the Pi.

---

## What the messages mean

| Message | What it means |
|---|---|
| **No Answer Yet** | The PC is off or asleep, PadForge is not running there, or the two are not connected. The Pi keeps trying. |
| **Allow It on** and the PC's name | The card on the PC waits for an answer. |
| **No Answer** | Nobody pressed a button on the card for a minute. |
| **Not Allowed** | Somebody pressed **Don't Allow**, or the PC is set to **Never Allow** for this Pi. Its Remote Play page changes that, under **Devices**. |
| **Not Yet** | The PC takes no new request from this Pi for a while, after a no or after a second card that nobody answered. The button counts down until you can ask again. |
| **Remote Play Is Off**, in a browser **Remote Play Is Not Running** | Open PadForge on the PC. Check that its engine is started and that Remote Play is on under **Extras**. |
| **Remote Play Is Paused** | Somebody paused it on the PC. The line below says when it is back. **Resume** on the PC ends the pause. |
| **PadForge 7 Is Needed**, or **Needs a Newer PadForge** after the PC's name | The PC has an older PadForge. Update it there. |
| **Connecting**, with a line about a direct connection | The Pi looks for a way to the PC that does not go through a relay on the internet. |
| **No Direct Connection** | There is only the relay. Bring the PC and the Pi into the same network. |
| **No Picture** | The picture does not get through, or something cannot encode or decode it. See [No picture](#no-picture). |
| **Waiting for Windows** | The PC shows its lock screen or a security prompt, and Windows lets no program see those. Answer it at the PC. The picture comes back afterward. |
| **Reconnecting** | The connection dropped. It has two minutes to come back. |
| **Connection Lost** | It did not come back. |
| **No Display** | The PC has no display attached. |
| **Four Devices Are Watching** | A PC shows its screen to four at once. |
| **Other Devices Are Asking** | Three cards wait on the PC already. Answer them first. |
| **Stopped on the PC** | Somebody pressed **Stop** there. |
| **Playing on Another Page** | Another tab of the same browser took over. |
| **This Browser Cannot Show It** | The browser has no WebRTC with H.264 video. On an iPhone, Lockdown Mode turns it off. |

### No picture

The line below **No Picture** says which of these it is:

- The picture does not get here. A firewall on the PC holds it back, or the PC and you are on different networks. A guest network counts as another one.
- The PC could not send the picture. An N edition of Windows needs Microsoft's Media Feature Pack for that. On any other edition, restart PadForge on the PC and update the driver of its graphics card.
- The Pi takes only HEVC, and the PC's graphics card cannot encode it. Only the display of a Raspberry Pi 5, 500 or 500+ says this. Watch the PC in a browser.
- The Pi's own video decoder failed again and again. Restarting the Pi can help.

---

## Limits

- Films from many streaming services come out black, because Windows hides protected video from every program that captures the screen.
- A program that keeps the PC's sound output for itself is not heard.
- The lock screen and Windows' own security prompts do not show, and they take no touch, click or key from the Pi.
- The PC needs a display that is attached. Remote Play shows that display and adds none of its own.
- A PC shows its screen to four at once. The Pi's display and each browser count as one.
- The Pi can watch a PC. A PC cannot watch the Pi.
- If you installed PadForge Embedded on a system with a desktop, the desktop keeps the display, and PadForge shows nothing on it until [you change that](the-display.md#leave-the-display-to-something-else).

## What has been tried

Tried between a Windows 11 PC and a Raspberry Pi 400 whose HDMI port was told that a 1080p display is there. The picture came as HEVC and as H.264 at about 60 pictures a second with stereo sound, and a browser on a computer showed it in H.264 at the same time. The controller was a program that sends what an Xbox Series X controller sends, and the mouse and the keys came from that browser. A real TV, a touch screen, a phone, a real controller, a game, a Raspberry Pi 5 and a picture over the internet have not been tried yet.

## Related pages

- [Play your PC on a TV](../guides/play-on-a-tv.md): the first time, step by step.
- [Play your PC in a browser](../guides/play-in-a-browser.md): the same on a phone, a tablet or a computer.
- [The Display](the-display.md): the Pi's own pages on a display, and its settings.
- [Remote Link](../guides/remote-link.md): pairing, and what else the Pi and a PC share.
- [Troubleshooting](../troubleshooting.md): when a controller or a picture does not arrive.

*Last updated for PadForge Embedded 7.1.0.*
