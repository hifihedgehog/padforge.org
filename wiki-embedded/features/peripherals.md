# Mice, Keyboards and Vendor Rows

*How a mouse, a keyboard, a headset or a light strip at the Pi takes the colors and the rumble of a virtual controller, which devices PadForge can light, and what each of them shows when PadForge lets go of it.*

![The Lighting card for a Logitech mouse. A line above it says that the colors go straight to the mouse. At the foot of the card the line Lighting Control is open, with the switch Control This Device's Lighting turned on and the choice Lighting Hold under it](../images/peripherals-lighting-control.webp)

PadForge talks to these devices by itself. Razer Synapse, Logitech G HUB, OpenRGB and programs like them do not run on the Pi, and your computer does not need them for this.

The device has to be plugged into the Pi or paired with it. PadForge on the Pi cannot light what is plugged into your computer. A keyboard or a mouse at the Pi does not type or move the pointer on your computer until you map it to a [Keyboard + Mouse](virtual-controllers.md#keyboard-mouse) controller. [Mappings](mappings.md) explains that part. This page is about the lights and the rumble.

---

## Setting one up

1. Plug the device into the Pi. On the [Devices](devices.md) page, pick it and click a virtual controller beside **Used By**. Every type of virtual controller will do.
2. Open that controller's page and pick the device under **Driven by**.
3. Go to **Lights & Sound**. For a mouse or a keyboard, turn on **Control This Device's Lighting** on the line **Lighting Control**, at the foot of the **Lighting** card. Then pick a mode.

Rumble needs no switch. A mouse that can vibrate has a **Force Feedback** card under **Rumble & Haptics** and plays the rumble of the virtual controller from the start.

All of this counts for one device on one virtual controller. A keyboard on two virtual controllers has its own settings on each. The [profile](../guides/profiles.md) that is loaded keeps the assignment and the settings.

### Devices without keys or buttons

A headset, a mousepad, a monitor, a dock, a speaker or a light strip gets a row of its own on the **Devices** page about five seconds after PadForge finds it. The type of the row is **Lighting**. Assign it like any other device. Its card has no line **Lighting Control**, because assigning it is enough.

PadForge knows such a device by the USB port it is plugged into. In the same port the row keeps its virtual controller and its colors, also after a restart. In another port the device gets a new row without either. Plug it back into the old port, or assign the new row and set its colors again. A device on Bluetooth is known by its address.

---

## What PadForge lights

PadForge knows the lights of more than a thousand USB IDs. A wireless mouse often has two of them, one for its cable and one for its receiver. [PadForge's list for Windows](https://padforge.org/docs/devices/supported/) has the names of the models.

| Maker | What PadForge lights |
|---|---|
| Logitech | Every device that answers PadForge's question for its lights, through the HID++ features 0x8070, 0x8071, 0x8080 and 0x8081. So there is no list of models. The G600 mouse and the X56 stick and throttle have protocols of their own, which PadForge knows too |
| Razer | 175 USB IDs of mice, keyboards, keypads, mousepads, docks and other gear, and the Kraken headsets, the Hanbo Chroma cooler, the Chroma Addressable RGB Controller and the Charging Pad Chroma |
| SteelSeries | 102 USB IDs: Rival, Aerox, Prime, Sensei 310 and Sensei TEN mice, Apex keyboards, the headsets Arctis 5, Arctis Pro, Arctis Nova 3 and Siberia 350, QcK Prism mousepads, and the speakers Arena 7 and Arena 9 |
| ASUS, Corsair, Cooler Master, HyperX, Wooting, Roccat, Cherry, Lenovo, Redragon, MSI, EVGA, Gigabyte, Glorious, Alienware, Ducky, Das Keyboard and many others | Keyboards, mice, headsets, mousepads, microphones, monitors, light strips and lighting controllers. Look up your model in that list |
| Keychron and other keyboards with QMK firmware | PadForge asks the keyboard which lights it has. The lit keyboard of a Raspberry Pi 500+ is one of these |
| Any maker | Every device with a HID LampArray interface, the one that Windows Dynamic Lighting uses |
| Flydigi | [The Apex 4, Apex 5 and Apex 6 Pro](lighting.md#flydigi-apex-pads) |

A device that none of this covers has no **Lighting** card. That goes for a strip that is wired to the Raspberry Pi's own pins as well. A strip needs a lighting controller with a USB plug.

Two kinds of mice can also play rumble: the [Logitech MX Master 4](#logitech-mx-master-4) and Logitech's old [iFeel mice](#logitech-ifeel-mice). The SteelSeries Rival 500, 700 and 710 and Razer's Sensa HD devices vibrate only through their makers' programs, so they stay still at the Pi.

---

## Lighting

### Taking over a device's lighting

A mouse or a keyboard keeps its own lights until you turn on **Control This Device's Lighting**. You can assign a keyboard for its keys alone, and it looks as before.

PadForge gives the lights back when you turn the switch off, when you take the device off the virtual controller, when you turn the virtual controller off, and when PadForge stops. [Letting go of a device](#letting-go-of-a-device) says what each device shows then.

If two virtual controllers light the same device, the one with the smaller number sets its colors. Two devices never have to share a color. Each shows the one that its own virtual controller sets.

### Modes

The card has every mode and the overlay that [Lighting](lighting.md#lightbar-base-modes) describes. Macros that set the lightbar reach the device too. A mode gives all lights of the device the same color. On the card [Key Colors](lighting.md#key-colors) you give single keys and zones colors of their own, and [LED Strips](lighting.md#led-strips) is for strips on a lighting controller.

Two modes in detail:

| Mode | On these devices |
|---|---|
| **Off** | The device stays dark. If you want its own lights back, turn off **Control This Device's Lighting** instead |
| **Battery: Gradient by Charge Level** | Follows the charge of a Logitech device. Every other device shows the **Full Battery** color, because PadForge does not know its charge |

### A game's lightbar

A game can color these devices through the lightbar of a virtual DualShock 4, DualSense or DualSense Edge. The other virtual controllers have no lightbar, so on them your own settings always show.

The game's color comes before the mode, and before a color that a macro set. The mode returns 1.5 seconds after the game's last color. With **Player Number (Default)** and the overlay off, the game's color stays for as long as [Keep the Game's Color](lighting.md#keep-the-games-color) says. A light that has a color of its own on the **Key Colors** card keeps it.

### Which way a device is lit

You do not have to choose anything here. PadForge uses the device's own protocol if it knows it, and HID LampArray otherwise. Some devices store each picture in their own memory and have a LampArray interface as well. They get steady colors the first way and changing colors the second.

Most Logitech, Razer and SteelSeries devices get their colors again every five seconds. A device that lost them shows them again soon.

### Logitech devices

PadForge lights a mouse zone by zone. It lights a keyboard key by key if the keyboard allows it, media keys and G keys included.

On a G810 and the keyboards of its kind, the lights for Caps Lock and its neighbors go on working, in the color of the virtual controller. When PadForge lets go of such a keyboard, it sets these lights and the media keys to white, whatever color they had before.

### Lighting Hold

With some Logitech devices you can open the line **Lighting Control**. In it is **Lighting Hold**, which says how firmly PadForge holds the device while it lights it.

| Choice | What PadForge does while the device is lit |
|---|---|
| **Colors Only** | Sets the colors and leaves everything else alone. This is the default |
| **Colors and Lighting Power** | Also stops the device from dimming its lights by itself |
| **Colors, Lighting Power, and On-Board Memory Mode Off** | Also turns off the on-board memory mode. The buttons, the DPI and the report rate that are saved on the device do not count in the meantime |

- Choose the second one if the color goes away after a while because the device dims its lights or shows its own idle effect.
- Choose the third one if the device shows the lighting of its saved profile over your color.

The third choice is missing if the device does not offer it. It is missing on a G915 TKL too, because its F keys would stop working.

PadForge puts the on-board memory mode back when it lets go of the device. It cannot do that if the Pi loses power first.

### Razer devices

PadForge lights each key or zone by itself. It never changes the brightness that is set in the device, so a device whose brightness is at 0 stays dark.

- The Orochi (Wired) and the first Tartarus take a color only after it has stayed the same for a second. A mode that keeps changing the color does not show on them, and neither does a [Set Chroma Color](#set-chroma-color) that is shorter than a second. A line above the **Lighting** card says so.
- A mouse that is paired with a Mouse Dock Pro is lit through the dock. The dock's own lights have a row of their own.

### SteelSeries devices

PadForge lights them on their cable or through their receiver. It never changes the brightness that is stored in the device.

- A wireless mouse that was off or asleep gets its whole color again within about a second.
- An Arctis Nova 3 and a Siberia 350 take only a color that stays the same.
- A Rival 650 needs about a second for each color, so a fast mode does not look right on it.
- The Sensei Raw, the Kana v2, the Kinzu v2, the Rival 95, the Rival 100 PC Bang and the Rival 3 Wireless Gen 2 have no color that can be set. PadForge leaves them alone.

### The other families

Many devices of the other makers show every mode. Some store each picture in their own memory. PadForge writes to that memory as little as it can:

- It sends a color only after the color has stayed the same for a moment. A mode that keeps changing the color does not show, and the line above the card says so.
- After 30 new pictures in a row it sends no more than one every ten seconds.
- On some keyboards and mice, among them models from ASUS, Corsair, Lenovo, Redragon and Roccat, PadForge has to write over the lighting that is stored in them. It reads the old one first and puts it back when it lets go. If the Pi lost power in between, it does so after the next start.

!!! warning "Two keyboards lose their stored effects"
    The first color that PadForge sends to a Keychron K3 V2 with optical switches or to a VSG Mintaka writes over the effects that are stored in the keyboard. PadForge cannot bring them back.

If a device does not take its color, PadForge tries again after five seconds, and then less and less often, down to once a minute.

### Windows Dynamic Lighting devices

A device that is made for Windows Dynamic Lighting has a HID LampArray interface. PadForge lights it lamp by lamp, whatever its maker. There is no Windows on the Pi that holds the lights, so you do not have to turn anything off first.

### Letting go of a device

| Device | What it shows after PadForge let go of it |
|---|---|
| Logitech | Its own lighting |
| Every Razer BlackWidow Chroma and BlackWidow X, BlackWidow Ultimate 2016, DeathStalker Chroma, Orbweaver Chroma, the first Tartarus, Mamba Chroma, Mamba Tournament Edition, Diamondback Chroma, Firefly and Chroma Mug Holder | The last color, until it loses power |
| Other Razer devices | The effect that each light reported before, or the spectrum effect if it reported none. A few, such as the Naga Trinity and the Ornata, have no spectrum effect and keep the last color then. Kraken headsets from the V3 on show their wave effect |
| SteelSeries Rival 3 Gen 2, Rival 5, every Aerox, Apex 3 TKL, Apex 5, Apex 7, Apex 9, every Apex Pro, Arctis Pro with a GameDAC | Its own lighting |
| Other SteelSeries devices | The last color, until it loses power |
| A device lit through HID LampArray | Its own effect. A device without one goes dark |
| The other makers | Its own effect or its stored lighting if there is a way back to it, and the last color if there is none |

A wireless device that is asleep at that moment gets its own lighting back when it wakes. Restarting or shutting down the Pi from the page gives the lights back as well. If the Pi loses power, or if you pull the device out while it is lit, PadForge can give nothing back.

---

## Rumble

The mouse plays the rumble that a controller in its place would get, a macro's rumble included. [Force Feedback](force-feedback.md) explains the settings on the card. **Test Rumble** on the **Devices** page plays on the mouse that you picked there.

These mice know only one strength at a time. PadForge takes the stronger of the two motors, so the card has no **Swap Left and Right Motors**. A mouse on several virtual controllers plays the strongest rumble among them.

### Logitech MX Master 4

![The Force Feedback card for an MX Master 4. A line above it says that the rumble plays on the mouse as haptic pulses, and that stronger rumble picks a stronger pulse and repeats it faster](../images/peripherals-rumble.webp)

The mouse has short haptic pulses of its own, and PadForge plays those.

| Strength of the rumble | What the mouse plays |
|---|---|
| Under 5% | Nothing |
| 5% to 32% | A soft pulse |
| 33% to 65% | A medium pulse |
| 66% and more | A sharp pulse |

The pulse repeats every 250 ms at the weakest rumble and every 80 ms at full strength. PadForge goes back to the weaker pulse only when the rumble has fallen two to three points below the border, so rumble that sits on a border does not flicker.

Any other Logitech device with the same haptic feature, 0x19B0, plays the same way.

PadForge leaves the haptic settings of the mouse as they are. If haptic feedback was turned off in Logi Options+, the mouse plays nothing, and the line above the card says so. Connect the mouse to a computer that has Logi Options+ and turn it on again there.

### Logitech iFeel mice

The iFeel Mouse and the iFeel MouseMan have a small motor, and PadForge plays the rumble on it as a buzz. PadForge on a PC needs a special driver for these mice. The Pi does not, and the mouse stays an ordinary mouse.

Rumble under 2% plays nothing. If PadForge stops in the middle of a buzz, the motor stops within a third of a second.

---

## Vendor rows

PadForge on a PC has rows such as Razer Chroma and Logitech LIGHTSYNC, which hand the colors to a maker's program. These programs are made for Windows, so the Pi has no such rows. It lights each device directly.

---

## The route line

A line in the accent color says where the colors or the rumble go, and why they do not arrive. One can stand above the **Lighting** card and one above the **Force Feedback** card. In the tables, "the device" stands for its name.

| The line above **Lighting** | What it means |
|---|---|
| *Colors go straight to the device.* | The device shows the colors of this card |
| *... It does not dim its lights by itself while it is lit.* | The second choice of [Lighting Hold](#lighting-hold) is on |
| *... Its on-board memory mode is off while it is lit.* | The third choice of [Lighting Hold](#lighting-hold) is on |
| *... It stores each picture in its own memory, so changing colors, such as a color cycle or colors that follow sound, do not show. A color that stays the same does.* | Pick a mode with one steady color, such as **Static Color** |
| *... The first picture writes over the effects saved on the keyboard, and the old ones do not come back.* | The same, for [the two keyboards](#the-other-families) that lose their stored effects |
| *... Changing colors, such as a color cycle or colors that follow sound, do not reach it. A color that stays the same does.* | The same, for an Arctis Nova 3, a Siberia 350, an Orochi (Wired) or the first Tartarus |
| *... Changing colors go through its Dynamic Lighting interface.* | The device is lit both ways. If changing colors do not show, that interface is turned off in the device |
| *This device is connected and did not take PadForge's colors. PadForge tries again each minute.* | PadForge reaches the device, and the device refused |
| *This device has not answered yet. Its colors show once it wakes up.* | The device is asleep, turned off or not connected |
| *Virtual Controller 1 also lights this device, and its color shows.* | The device is on two virtual controllers, and the smaller number wins |
| *Virtual Controller 1 lights this device.* | The switch is off here and on at the other virtual controller |
| *Another row of this device on this virtual controller sets its color.* | The device has two rows here, for example one for its keys and one for its mouse. The settings of the other one show |
| *Another row of this device on this virtual controller lights it.* | The same, with the switch off on this row |

| The line above **Force Feedback** | What it means |
|---|---|
| *Rumble plays on the device as haptic pulses, sent straight to the device. Stronger rumble picks a stronger pulse and repeats it faster.* | An MX Master 4 plays |
| *Haptic feedback is turned off for the device in Logi Options+, so it plays nothing until you turn it back on there.* | [Turn it on](#logitech-mx-master-4) with a computer |
| *Rumble plays on the device as a buzz, sent straight to the device.* | An iFeel mouse plays |
| *This device has not answered yet. Its rumble plays once it wakes up.* | The mouse is asleep, turned off or not connected |

With the switch **Control This Device's Lighting** off, the line for the lighting shows only when something else lights the device.

---

## Set Chroma Color

The macro step **Set Chroma Color** gives the Razer devices on its virtual controller one color for as long as it runs. It covers everything else that they show, a game's color and the **Key Colors** card included. When the step ends, the colors of the card come back. It also works on a mouse or a keyboard whose **Control This Device's Lighting** is off. PadForge then [lets go of the device](#letting-go-of-a-device) when the step ends.

On the Pi the step needs no Razer Synapse. It reaches only the Razer devices that are assigned to the virtual controller. Kraken headsets, the Hanbo Chroma cooler, the Chroma Addressable RGB Controller and the Charging Pad Chroma do not take it.

If macros on two virtual controllers paint the same device, the smaller number wins. [Macros](../guides/macros.md#set-chroma-color) has the settings of the step.

---

## Remote Link

Another PadForge can share a mouse with the Pi over [Remote Link](../guides/remote-link.md). If the mouse can vibrate, it has the **Force Feedback** card here and plays at the other end. Its lights stay with the machine that it is plugged into.

---

## What has been tried

No real mouse, keyboard, headset, mousepad or light strip has been lit from a Pi, and no real mouse has played rumble there. What has run on a Pi are stand-ins, programs that answer the way the real device is documented to: a Ducky and a Razer keyboard, a Corsair LS100, a Logitech G502 X PLUS with all three choices of **Lighting Hold**, an MX Master 4 and an iFeel Mouse. Every other device on this page is lit by the same code as in PadForge for Windows, and nobody has tried it on a Pi in any way.

---

## Related pages

- [Lighting](lighting.md): every mode, key colors and light strips
- [Force Feedback](force-feedback.md): the settings of the rumble
- [Analog Keyboards](analog-keyboards.md): keyboards that report how far a key is down
- [Keyboard Screens](keyboard-screens.md): the screens on some Logitech keyboards
- [Macros](../guides/macros.md): steps that set colors, key colors and rumble

*Last updated for PadForge Embedded 7.0.0.*
