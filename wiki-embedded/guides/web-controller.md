# Phone as a controller

*A phone or a tablet opens a page from the Pi and plays as a controller on your computer. The phone needs no app.*

PadForge calls this the **Web Controller**. Each layout that a phone opens is a device of its own on the [Devices](../features/devices.md) page. It drives a virtual controller on the USB cable the way a controller in the Pi's own USB port does.

![The Web Controller page under Extras. The card Connect a Phone shows a QR code, three steps and the address, and the card Phones names one connected phone](../images/web-controller-extras.webp)

## Setup

### 1. Turn on the server

1. On the page, open **Extras**.
2. Click the tile **Web Controller** under **More Ways to Play**.
3. Turn on the switch at the top. The switch on the tile is the same one.

The card **Connect a Phone** then shows a QR code and an address such as `https://ADDRESS:8080`, where `ADDRESS` is the Pi's address on your network. **Copy Address** copies it. If the server cannot start, the card gives the reason instead, such as *Port 8080 in use*.

The Web Controller runs while PadForge's engine runs. While it is on, [Home](../features/home.md) has a tile for it, and **Show QR** on that tile opens this page.

The switch and the port are saved with the [profile](profiles.md) in use. A profile that has the Web Controller off turns it off when it loads.

### 2. Open the address on the phone

1. Put the phone on the same network as the Pi.
2. Scan the QR code with its camera, or type the address into its browser.
3. The browser warns about the certificate. Choose to go on. The Pi makes its own certificate, so every browser asks the first time. The Pi keeps that certificate when it restarts.

If your browser gives you no way past the warning, use the [plain HTTP address](#plain-http-address).

### 3. Pick a layout

The phone shows a page in PadForge's colors. It is in English in every language.

- **Your Name** is up to 24 characters and stays in that browser. The Devices page then shows it beside the layout, so you can tell several phones apart.
- **Pick a Layout** has **Xbox Series X|S**, **DualSense**, **Switch Pro** and **Touchpad**.
- **More Layouts** opens the other ten, and the pads you have [built yourself](#build-your-own-layout).

Tap a layout, then tap the button that says **Continue with** and its name. The next time, the button offers the layout this phone used last.

![The first page on the phone, with the field Your Name, four layouts, a row of finishes and the button Continue with DualSense](../images/web-controller-phone-layouts.webp)

### 4. Give the phone to a virtual controller

1. On the Pi's page, open **Devices** and pick the phone in the list. It is named after its layout, such as *DualSense Web Controller 1*. With a name typed on the phone it is *DualSense Web Controller: Sam*.
2. Under **Used By**, click the controller that the phone should drive, or **New Controller** if you have none yet.

[Home](../features/home.md) offers a new layout as well. It says *DualSense Web Controller 1 is connected and not in use.* and has two buttons. **Use It** opens **Add a Controller**, where you pick what games should see. **Not Now** closes the offer, and it does not come back for that layout. There is no offer for the Touchpad and Web Menus.

The Web Controller page names every connected phone on its card **Phones**.

A phone that comes back with the same layout takes its old place and keeps its mappings, also from a new browser tab. PadForge gives a new tab the first device of that layout that is not connected. When two phones use the same layout, the order in which they connect decides which of them gets which place. Another layout on the same phone is another device.

## Network requirements

| What | How it is |
|---|---|
| Network | The phone and the Pi are on the same network. On the Pi's setup network the Web Controller does not answer, unless you gave that network a password. |
| Port | TCP 8080. Change it with **Web Controller Port** under **More**, from 1024 to 65535. A new port applies about a second after you press Enter. |
| Port 8088 | Not possible, because PadForge's own page is there. The card then says *Port 8088 in use*. |
| Layouts open at once | 16, over all phones. Each controller that [Browser Gamepad](#browser-gamepad-a-controller-paired-to-the-phone) forwards counts as one. |
| Code | None. Everybody on your network who knows the address can open it. |

Since there is no code, turn the Web Controller off while nobody plays with it. [Network](../features/network.md) lists everything on the Pi that answers your network.

If the phone cannot open the address:

- Check that the phone is not on a guest network. Many routers keep guests apart from everything else.
- Check that the phone uses Wi-Fi and not its mobile connection.
- If the card says that a port is in use, set another one. PadForge also tries the same port again every 3 seconds.

## Controller layouts

The controller layouts are drawings of real controllers, the same ones as the flat [picture](../features/visualization.md) on a controller's page. Hold the phone sideways for them. Upright, they show only a line that asks you to turn it.

| Layout | What it has |
|---|---|
| **Xbox 360** | Two sticks and the classic buttons |
| **Xbox One** | The layout of the Xbox One S controller |
| **Xbox Series X\|S** | Share button |
| **DualShock 4** | Touchpad and lightbar |
| **DualSense** | Touchpad, lightbar and mute button |
| **DualSense Edge** | The DualSense's, with two Fn buttons and two back paddles |
| **Switch Pro** | Capture button |
| **Switch 2 Pro** | Capture button, C button and two back paddles |
| **Steam Deck** | Two trackpads and four grips |
| **Steam Controller** | Two trackpads and two grips |
| **Touchpad** | A touch surface with a **Click** button |
| **Browser Gamepad** | A controller that is connected to the phone |
| **Web Menus** | A controller's Touch Grid menus as tiles |
| **Build Your Own** | Your own controls where you want them |

To change the layout, go back to the first page.

### Touch controls

| Control | What your finger does |
|---|---|
| Button | Tap or hold it. The place that takes the touch is larger than the drawing. |
| Stick | Touch near the stick and drag. It returns to the center when you let go. A tap shorter than 0.2 seconds, without a drag, clicks the stick. |
| D-pad | Touch it and slide. It has all eight directions. |
| Trigger | A touch pulls it fully. Keep the finger down and slide down to ease off, and back up to pull. |
| Touchpad | Drag one or two fingers on it. The pill beside it is the click. |

### Finishes

Xbox 360, Xbox Series X|S, DualShock 4 and DualSense come in several colors. When you pick one of them, the row **Finish** shows a dot for each. The phone remembers the finish with the layout.

### Lights on the phone

The DualShock 4 layout draws the lightbar, and the DualSense and DualSense Edge layouts draw the lightbar, the five player lights and the light of the mute button. The lightbar shows the color, mode or animation that you pick for the phone on the card **Lighting**, under **Lights & Sound** on the controller's page, and never the game's color. The player lights show the number of the virtual controller until you change them. **Player Pattern**, **LED Brightness** and **Mute LED Mode** under [**Indicator LEDs**](../features/lighting.md#indicator-leds-dualsense) work on the phone too. [Lighting](../features/lighting.md) explains the card. The other layouts draw no lights.

![The DualSense layout on a phone held sideways, with a blue lightbar and the Motion button in the lower right corner](../images/web-controller-dualsense.webp)

### Trackpads and grips

Both trackpads of the Steam Deck are touch surfaces, and its four grips are tiles at the outer edges of the drawing.

On the Steam Controller, the left pad is the D-pad and the right pad is the right stick, as on the real one.

### Touchpad

The Touchpad layout is one large surface for up to two fingers. **Click** under it presses the touchpad, and so does a double tap. It has no sticks and no other buttons, so it goes well beside a controller in the same hands or in somebody else's.

Give it to a virtual DualShock 4 or DualSense, and it works as that controller's touchpad. It also drives what the [Touchpad](../features/touchpad.md) page describes: Mouse Output, stick or D-pad output, and gestures.

## Build your own layout

**Build Your Own** opens a pad with a stick, two buttons and a trigger slider on it, and its tools are open.

- **+ Add widget** adds a button, a stick, a trigger slider, a D-pad or a touch area. It lands in the free place nearest the middle. A pad holds up to 64.
- Drag a control to move it, and drag its corner to resize it. **Grid** lines it up with a square grid. It is checked at first.
- **Remove** takes the picked control away.
- Type a name of up to 40 characters, and press **Save**. **Delete pad** deletes the pad.
- **Edit** in the lower left corner opens and closes the tools of a saved pad.

On a trigger slider, the height of your finger is the pull. The top is a full pull.

A pad works sideways and upright, and it can keep an arrangement for each. The first change you make with the phone held the other way starts the second arrangement. **Auto-fit** gives that one up and fits the pad to the screen again.

A control keeps its shape on every screen. Controls that are close together move as a group: those on the left keep their distance from the left edge, and those on the right from the right edge. If two groups would touch, the whole pad is drawn smaller.

Saved pads belong to the Pi and not to a profile. Every phone finds them under **More Layouts**, and the Pi keeps up to 64. On the Devices page a pad has the name you gave it, and only the controls you put on it can be mapped. When you [play your PC in a browser](play-in-a-browser.md), your pads can lie over the PC's picture as well.

## Browser Gamepad: a controller paired to the phone

**Browser Gamepad** forwards a controller that is paired to the phone, or that is built into a handheld whose browser has the page open. The Pi needs no pairing for it.

Press a button on the controller first. Browsers hide a controller from a page until you do. It then appears on the phone with its number of buttons and axes, and on the Devices page as *Browser Gamepad 1*. A second controller on the same phone is a device of its own.

What comes through depends on whether the browser knows the controller. The page says which one it is:

| The page says | What comes through |
|---|---|
| *standard layout* | Sticks, triggers, D-pad and buttons are where PadForge expects them. Up to ten more buttons arrive as paddles and Misc buttons, and you can map them. |
| *raw layout* | Up to 21 buttons and 6 axes, numbered in the browser's order, with no D-pad. Map them yourself. Let go of every control while it connects, because PadForge takes the axes' places at that moment as their rest. |

Keep the phone awake. At the `https` address the page asks the browser to keep the screen on, and the browser may refuse. At the plain address it cannot ask, so set the phone's screen timeout long enough. When the page stops answering for 3 seconds, PadForge lets go of everything the controller held. It goes on when the page answers again.

Rumble goes to the controller's own motors if the browser can drive them, and otherwise to the phone's vibration motor. Safari on an iPhone offers neither. The controller's line on the page says which one it is.

The browser reads the controller about as often as it draws, which is far less often than the Pi reads one on a cable. For anything where timing counts, plug the controller into the Pi.

## Web Menus

**Web Menus** shows a controller's [Touch Grid menus](menus.md) as pages of tiles. Tap a tile, and its cell fires: a button, a key or a macro, and every mapping, macro and shift layer that uses the cell. A phone beside your keyboard becomes a panel of your own commands.

### Set it up

1. Open **Web Menus** on the phone. It is *Web Menus 1* on the Devices page.
2. Give it to the controller whose menus you want, under **Used By**. Until then the phone says **Not on a slot**. It adds nothing to the controller but its tiles.
3. On that controller's page, open **Macros & Menus** and pick a Touch Grid menu. Turn on **Show on Web Controller** under **More**. Until a menu has it, the phone says **No menus to show**.

Each menu is one page, with a tab for each at the top. A phone that is given to several controllers has the pages of them all, and each tab begins with the controller's number, such as *Slot 2*.

### What a tap does

A tile is pressed for as long as your finger is on it, and for a tenth of a second at least. The trigger mode of the cell's macro decides the rest: **While Held** runs while you hold the tile, and **Toggle** turns on and off with each tap. A tile with a **Toggle** macro is lit while the macro is on.

A tap does not open the menu overlay. A tile that opens another menu turns the phone to it. If the phone does not show that menu, it opens on the display.

When you switch profiles while you hold a tile, it stops until you tap it again. When the phone stops answering for 3 seconds, PadForge lets go of its tiles.

### Which menus show

A menu is on the phone when all of this is true:

- It is a Touch Grid menu, it is enabled, and **Show on Web Controller** is on.
- Its device is any device, or this phone.
- Its **Layer** is **Any Layer** or **Base**, or it names the shift layer that is active now.

A tile shows the cell's icon. It shows the label too if **Show Labels** is on in the menu. Banner images and colors of single cells do not come along.

### Profiles from the phone

The top of the page has the name of the active profile. Tap it, and pick another one to switch to it. If the Web Controller is off in that profile, the phone loses its connection.

## Phone motion

On the controller layouts, a **Motion** button in the lower right corner sends the phone's gyroscope and accelerometer. Tap it to start, and tap it again to stop. Some browsers ask for permission first, Safari on an iPhone among them. Then set up aiming or steering as for any controller with [Gyro](gyro.md).

Browsers give a page the motion sensors over HTTPS alone, and the address on the card **Connect a Phone** uses HTTPS. At the plain address the corner says **Motion: open over HTTPS**, and a tap opens the same layout at the other address. If there is no HTTPS address, it says **Motion needs HTTPS**, and the card gives the reason.

The other layouts have no motion.

## Plain HTTP address

Some browsers refuse the Pi's certificate altogether, and the [controller picture for OBS](#the-controller-picture-for-obs) needs an address without HTTPS. The Web Controller can have a second address for them, without HTTPS.

1. On the Web Controller page, open **More**.
2. Turn on **Also Serve Plain HTTP**.
3. **Plain HTTP Address** shows the address with **Copy Address** and a QR code, or the reason why there is none.

| Setting | What it does |
|---|---|
| **Plain HTTP Port** | 8081, or any port from 1024 to 65535. It cannot be the main address's port. |
| **This Device Only** | The plain address answers the Pi alone. This is for a tunnel or a reverse proxy that you run on the Pi yourself. The page then shows the address with `localhost` and no QR code. |
| **Access Code** | Ten letters and digits. The plain address opens only with them, and the address that you copy has them at its end. |
| **New Code** | Makes another code. Everybody on the plain address is disconnected and has to open the new address. The main address goes on. |

This code belongs to the plain address alone. It is not the eight digits that open PadForge's page.

The first page gives the browser a cookie with the code, so a browser that blocks cookies gets no further than that page.

### What plain HTTP gives up

There is no motion, and Browser Gamepad cannot ask the phone to keep its screen on. Nothing is encrypted either, so somebody who can read the traffic on your network sees the input and the code. Do not open this port to the internet in your router.

### The controller picture for OBS

The plain address also has a page that shows a virtual controller on a transparent background, with its buttons and sticks moving as they are pressed. It is for a browser source in OBS on your computer. Its address is on the page of [Twitch Chat](../features/twitch-chat.md#the-controller-picture-for-obs), where the picture is explained. Leave **This Device Only** off for it.

## Fullscreen

If the browser can show a page in full screen, a button for it is in the page's header, in its upper left corner or among the tools of a pad you built. Tap it again to leave. Safari on an iPhone cannot, and shows no button.

## Connection

A controller layout names its device at the top for three seconds when it connects.

When the connection breaks, the layout says **Disconnected. Tap to reconnect.** It also tries again by itself every 3 seconds. The phone keeps its place under **Used By**, so nothing has to be set up again.

A layout that goes to the background lets go of everything. It connects again when you come back to it.

Each time you open a controller layout, the Touchpad or Web Menus, the page loads twice. This gets around a fault in Safari on an iPhone, and other browsers do it too.

## Rumble feedback

When the game rumbles, the phone vibrates, if it has a motor and its browser lets a page use it. Chrome on Android does after your first tap. Safari on an iPhone does not. The phone also gives a short buzz at each tap.

## What has been tried

Only browsers on a computer have opened the Web Controller of a Pi. No phone or tablet has. In them, one of the drawn layouts, a built pad, the Touchpad and Web Menus have run on a real Pi, and stand-ins, programs that send what a phone's page sends, have tried motion, rumble and a forwarded controller. The picture for OBS has been opened in a browser and not in OBS.

## Related pages

- [Devices](../features/devices.md): give the phone to a virtual controller, and see what it sends.
- [Menus](menus.md): make the Touch Grid menus that the phone shows as tiles.
- [Motion aiming (Gyro)](gyro.md): use the phone's motion for aiming.
- [Twitch Chat](../features/twitch-chat.md): let your viewers press the buttons.
- [Remote Link](remote-link.md): send the phone's input on to another PadForge.

*Last updated for PadForge Embedded 7.0.0.*
