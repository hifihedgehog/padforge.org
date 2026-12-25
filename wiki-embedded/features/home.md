# Home

*The first page in the browser. It shows whether PadForge runs, what each virtual controller is doing, and which extras are on.*

![Home in a browser. The engine card at the top reads Forging and shows the polling rate, two of two controllers live and two devices connected. Below it are the cards of a PlayStation and a Nintendo controller, the tile Add Controller, and the tile Overlays under Extras in Use](../images/home-overview.webp)

**Home** is the top entry of the sidebar. From top to bottom it has:

| Part | What it holds |
|---|---|
| [Engine card](#engine-card) | The switch of PadForge's engine, its state, and three numbers |
| [The offer](#the-offer) | A band about a controller that has just connected and that nothing uses yet |
| A waiting recording | A band about a [problem recording](problem-recorder.md) that nobody has read, with **Review** and **Delete** |
| [**Controllers**](#controllers) | A card for each [virtual controller](controller-slots.md), then the tile **Add Controller** |
| [**Extras in Use**](#extras-in-use) | A tile for each extra that is on |

The two bands show only while there is something to say. While there is no virtual controller, Home shows [its first page](#before-the-first-controller) in place of all this.

The address of the page and the access code are not on Home. Open **Settings**. Under **General**, the card **Access Code** has both.

---

## Engine card

The engine is the part of PadForge that reads your controllers and drives the virtual ones. When you stop it, your computer loses every virtual controller, as if you had unplugged them. The Web Controller, Remote Link and Remote Play stop with it. When you start it, they all come back.

| Part | What it says or does |
|---|---|
| The flame | Starts and stops the engine with one click |
| The word beside it | The state: **Forging**, **Idle**, **Stopping…** or **Stopped** |
| **Polling rate** | How many times a second PadForge reads your controllers, as measured now, for example `998 Hz`. A dash while the engine is idle or stopped. |
| **Controllers live** | How many virtual controllers are running, out of how many there are, for example `2 / 3` |
| **Devices connected** | How many devices are connected now. [Devices](devices.md) lists them and gives the same number. |

PadForge picks its polling rate by itself when the engine starts for the first time. A Raspberry Pi 400 got 1000 Hz, which is also the most that PadForge picks. You can set another rate in [Settings](settings.md), under **Input**.

### Flame states

| State | The flame | What it means |
|---|---|---|
| **Forging** | Orange, in a ring that glows | PadForge's word for running. A virtual controller has a connected device, or a PC is connected over [Remote Link](../guides/remote-link.md). |
| **Idle** | Gold | The engine is on, and no virtual controller that is turned on has a connected device. After the last one has left, the [Inactivity Timeout](settings.md#inactivity-timeout) passes first. PadForge then looks for input about 20 times a second, until one connects. |
| **Stopping…** | Gold, flashing | It takes a moment to end. If you click the flame meanwhile, the engine starts again after that. |
| **Stopped** | An outline | Your computer has no virtual controllers |

The engine starts by itself when the Pi gets power. That is the switch **Auto-Start Engine on Launch** in [Settings](settings.md). If you turn it off, the Pi gives your computer no controller until somebody opens the page and clicks the flame.

**Offline** in place of the state means that the browser cannot reach the Pi. The page keeps trying and comes back by itself. Your controllers can go on working meanwhile, because the page only shows them.

---

## The offer

When PadForge sees a game controller for the first time and no virtual controller uses it, Home says *DualSense Wireless Controller is connected and not in use.*

- **Use It** opens [Add a Controller](controller-slots.md#add-a-controller) with that device chosen. The type you click there becomes a virtual controller that this device drives. If you close the window without choosing, the offer stays.
- **Not Now** ends the offer for this device for good.

The band names one device at a time. It goes when you give the device to a virtual controller in another way, and it waits while the device is disconnected.

Home offers gamepads, joysticks, wheels and flight controls, and the controller layouts of a [phone](../guides/web-controller.md). It does not offer a keyboard or a mouse.

If you want no offers, turn off **Offer New Devices on Home**. The switch is in [Settings](settings.md#assignment-prompts) under **Input**, on the card **Assignment Prompts**.

---

## Controllers

The number behind the heading is how many virtual controllers there are. At the right, **Cards** sets the size of the cards:

- **Detailed** shows everything below.
- **Compact** is a strip for each controller.
- **Auto** shows detailed cards while they fit the window, and compact ones once they would run past it. This is the default. It goes by the window of each browser, so a phone can show compact cards while a large screen shows detailed ones.

The choice counts in every browser.

### Detailed card

![The card of a PlayStation controller. Its head has the type's symbol, the name PlayStation #1 over the preset DualSense (PS5): Full, a lit flame with the word Forging, and an X. The controller's picture is below, and beside it Driven by lists a DualSense with its battery level](../images/home-card.webp)

| Part | What it shows or does |
|---|---|
| Symbol of the type | Click it for a row of the types, and pick another one. See [Changing a controller's type](controller-slots.md#changing-a-controllers-type). |
| Name and number | `PlayStation #2` is the second controller of that type |
| Preset | The controller that your computer sees, for example DualSense (PS5). A long name slides by while the mouse is on the card. |
| Flame and word | The [state](#controller-state). Click it to turn the virtual controller on or off. |
| X | Deletes the virtual controller at once. It does not ask first. |
| Picture | The controller as its own page shows it, in the finish you chose there. While the controller is live, the picture is in color and moves with your input. A type without a picture shows its symbol. |
| **Driven by** | The devices that drive it. A light turns orange while a device sends input. A sign after the name marks Bluetooth, and a device that reports its battery has the level there in percent. A device that is away reads **Not connected**. |
| A line about waiting | What a controller that is not live waits for, such as *It starts when this device connects.* |
| Icons at the foot | Sticks, triggers, gyro, lighting, touchpad and audio, as far as its devices have them. An icon is lit when something there is not at its default. Point at it to read what each device has set. |
| `2 mapped, 1 connected` | How many devices are assigned, and how many of them are connected |

A controller with no device says **No device mapped** and has **Add Device**, which opens [Devices](devices.md).

### Compact card

A compact card has the picture, the symbol of the type, the name and the preset. A round flame turns the controller on and off. Point at it to read the state.

Under them is one device, the first one that is connected, and `+1` when there is one more. If none is connected, it is the first assigned one with **Not connected**. The icons and the X are at the foot.

### Controller state

The first line that applies is the one you see:

| Word | The flame | What it means |
|---|---|---|
| **Disabled** | An outline | It is turned off, so your computer does not see it |
| **Initializing** | Orange, flashing | The virtual controller is being created |
| **Virtual controller failed** | Gold | PadForge could not create it. When the reason is that it [does not fit on the USB cable](../guides/several-controllers.md) beside the others, the controller's page says so. It then comes up by itself as soon as there is room. |
| **Cold** | An outline | It is on, and no device is assigned to it |
| **Engine stopped** | Gold | It comes back when you start the engine |
| **Awaiting devices** | Gold | None of its devices is connected, so your computer does not see it either |
| **Forging** | Orange | It is live, and your computer has it |

When the last device of a controller disconnects, the virtual controller stays for 60 more seconds and still reads **Forging**. If the device comes back in that time, your computer notices nothing. **Inactivity Timeout** sets the time, from 0 to 3600 seconds. At 0 the virtual controller stays for good. It is in [Settings](settings.md) under **Input**, on the card **Input Engine**.

### Opening and reordering

Click a card anywhere but on its buttons to open the controller's page. With the keyboard, move to the picture and press Enter.

Drag a card to give the controller another place among those of its type. Let go over the middle of another card and the two change places. Let go over the left or right quarter and the card goes in beside it. Cards of another type do not take it, and Esc ends the drag. With a finger, start sideways, because a finger that moves up or down scrolls the page.

[Controller Slots](controller-slots.md#why-order-matters) says why the order can matter and [what a move does](controller-slots.md#what-happens-on-reorder).

### Add Controller

The tile after the last card opens [Add a Controller](controller-slots.md#add-a-controller). It goes away once there are 16 virtual controllers, the most that PadForge can hold. The USB cable carries fewer at once, and [Several controllers on one cable](../guides/several-controllers.md) says which ones fit together.

---

## Before the first controller

![Home without a virtual controller. A card at the top names a DualSense that is connected over Bluetooth with its battery level. Below it is the question What should games see? with the tiles Xbox, PlayStation and Keyboard + Mouse](../images/home-first-page.webp)

While there is no virtual controller, Home is one page that leads to the first one:

- The card at the top names the controller that PadForge sees, with its battery and **Connected**. Without one it says **No controller connected**. If the engine is stopped, the card says so and has **Start**.
- Below **What should games see?** there are three tiles: **Xbox**, **PlayStation** and **Keyboard + Mouse**. One click makes that virtual controller, driven by the device that the card names, and opens its page. A gamepad's buttons, sticks and triggers are mapped to the Xbox or PlayStation one already. A **Keyboard + Mouse** controller starts empty, and you choose what presses which key.
- The names after **More types** open [Add a Controller](controller-slots.md#add-a-controller), where all the types are.
- **Pair a Bluetooth controller** opens [Devices](devices.md). Press **Pair a Controller** there. [Pair over Bluetooth](../guides/bluetooth.md) has the steps.
- **Start from a ready-made profile** opens **Get Profiles** with the [starter profiles](../guides/starter-profiles.md).

[Your first controller](../start/first-controller.md) walks through it. Home comes back to this page when you delete the last virtual controller.

---

## Extras in Use

Each [extra](#extras) that is on has a tile here, with what it is doing now. A click opens the extra's page. The tile of the Web Controller also has **Show QR**, which opens the same page.

On a new Pi one tile is there already, **Overlays**. Four of the seven things it can show are on at first. They show only on a display at the Pi.

A line under the tiles counts the others, such as *12 more in Extras. An extra is off until you turn it on.* When none is on, the heading reads **Extras** and **Open Extras** is under it.

---

## Extras

**Extras** is an entry of the sidebar, after **Profiles**. Its page has fourteen tiles in four groups. The switch on a tile turns the extra on or off right there. A click anywhere else on the tile opens the extra's own page, and **Extras** at the top of that page leads back. So do Alt+Left and the back button of a mouse.

The number at the top, such as *1 of 13 on*, counts the thirteen extras that have a switch. Remote Play has none. It is ready while a paired PC is connected.

| Group | Extra | What it is for | More about it |
|---|---|---|---|
| **More Ways to Play** | **Web Controller** | A phone or tablet as a controller | [Phone as a controller](../guides/web-controller.md) |
| | **Remote Play** | Your PC's games on a display at the Pi or in a browser | [Remote Play](remote-play.md) |
| | **Head Tracking** | Looking around with a head tracker | [Head Tracking](head-tracking.md) |
| | **Game Telemetry** | Speed, pedals and gears from driving games as inputs | [Game Telemetry](game-telemetry.md) |
| | **Twitch Chat** | Viewers who press buttons by typing in chat | [Twitch Chat](twitch-chat.md) |
| **Send It Elsewhere** | **Remote Link** | The Pi's controllers for a PC over the network, or a PC's for the Pi | [Remote Link](../guides/remote-link.md) |
| | **Motion Server** | A controller's motion for emulators | [Motion Server](motion-server.md) |
| **On Screen** | **Overlays** | Menus, layers, profiles and devices, shown while you play | [Overlays](overlays.md) |
| | **Touchpad Overlay** | A touchpad for your fingers | [Touchpad Overlay](overlays.md#touchpad-overlay) |
| | **Touch Controller** | A controller you build, for a touch screen | [Touch Controller](touch-controller.md) |
| | **Screen Overlay** | A picture, a timer or a clock | [Screen Overlay](screen-overlay.md) |
| | **Crosshair** | A crosshair over the picture of a PC | [Crosshair](crosshair.md) |
| | **Magnifier** | A lens, a full-screen zoom or a spotlight | [Magnifier](magnifier.md) |
| **With Other Programs** | **Plugins** | A test controller and the replay of recordings | [Test Controller and Replay](plugins.md) |

The six extras under **On Screen** draw on [the display at the Pi](the-display.md). Your computer and its games never see them.

Most extras have their switch at the top of the page, then what they are doing now, then their settings. Each setting has a reset of its own. What you rarely need is under **More**.

### Web Controller

The switch is **Enable Web Controller Server**. **Connect a Phone** shows the QR code and the address for the phone, and **Phones** names the phones that are connected. **More** has the port, 8080 at first, and the plain HTTP address with its own access code.

### Remote Play

It has no switch of its own. The page lists your paired PCs. **Watch** shows a PC's screen in the browser, and **Show on Display** shows it on the display at the Pi. **Use a Display** lets PadForge use that display, or leaves it to other programs.

### Head Tracking

Turn on **Enable UDP Tracking Input** and point your tracking program at the Pi's address and at port 4242. The head's position then arrives as the **Head Tracker** row on [Devices](devices.md), which you assign like a controller.

### Game Telemetry

Turn on **Listen for Game Telemetry**, and in the game send its telemetry to the Pi's address and to the port under **More**, 20777 at first. The values arrive as the **Game Telemetry** row on [Devices](devices.md).

### Twitch Chat

Turn on **Read Twitch Chat** and enter your **Channel**. PadForge reads the chat without signing in and posts nothing in it. The words that viewers type arrive as the **Twitch Chat** row on [Devices](devices.md).

### Remote Link

The switch is **Enable Remote Link Server**. Below it are your paired devices, the ones nearby that you can pair, and the Pi's own code.

### Motion Server

The switch is **Enable DSU Motion Server (CemuHook Motion Provider Protocol)**, and the port is 26760 at first. Only the first four virtual controllers that you added send motion, because the protocol has four places.

### Overlays

**What Shows** has a switch for each of them, and **Duration and Output** sets how long they stay.

### Touchpad Overlay

**Enable Touchpad Overlay** puts a touchpad on a touch screen at the Pi, over the picture of a PC. It drives the touchpad of the virtual controllers it is assigned to. [How it works](overlays.md#touchpad-overlay) is with the other overlays.

### Touch Controller

**Show Touch Controller** puts a whole controller on a touch screen at the Pi. It is the **Touch Controller** row on [Devices](devices.md).

### Screen Overlay

It shows a picture, a timer, the time or a lightbar's color. You can have up to 8 at once.

### Crosshair and Magnifier

Both work over the picture of a PC that the Pi's display shows.

### Plugins

**Built In** has two devices that need no hardware. **Test Controller** is a controller that moves by itself, and **Replay** plays back a recording.

---

## Related pages

- [Your first controller](../start/first-controller.md): from the first page to a controller that works on your computer.
- [Controller Slots](controller-slots.md): everything about the virtual controllers and their order.
- [Devices](devices.md): what is connected to the Pi, and what each device drives.
- [Several controllers on one cable](../guides/several-controllers.md): what fits together.
- [The Page](the-page.md): the sidebar, the search, and signing in from another device.

---

*Last updated for PadForge Embedded 7.0.0.*
