# Lighting

*Set the color of a controller's lightbar, the glow of its Guide button, and the lights of keyboards, mice and light strips that are plugged into the Pi.*

![The Lighting card for a DualSense. Mode is set to Breathing, with the Period slider and the color picker with its eight swatches under it, and a drawing of the controller with its lightbar lit stands beside them](../images/lighting-card.webp)

Open the controller's page, go to **Lights & Sound** and pick the device under **Driven by**. The **Lighting** card belongs to that device alone, as its chip **This device** says. Two controllers assigned to the same virtual controller can show different colors.

**Reset All** at the top of the card puts the mode, its colors and the overlay back to their defaults. The lines at the foot of the card have resets of their own.

---

## When the Lighting card shows

The card is there for a device whose lights PadForge can set. It holds only what that device has.

| Device | What you can set |
|---|---|
| DualSense, DualSense Edge | The lightbar, the five player lights and the mute light |
| DualShock 4, on a cable, over Bluetooth or on Sony's USB wireless adapter | The lightbar |
| [Phone](../guides/web-controller.md) with the DualShock 4 layout or a DualSense layout | The lightbar that the phone draws |
| Xbox One, Elite and Series controllers on a cable | [The glow of the Guide button](#guide-button-led) |
| Steam Controller (2015), Switch Pro Controller, right Joy-Con, pair of Joy-Cons, Joy-Con charging grip | [The glow of the Home button](#guide-button-led) |
| Flydigi Apex 4, Apex 5 and Apex 6 Pro | [Its lights](#flydigi-apex-pads), with the modes of a lightbar |
| Mouse, keyboard, headset, light strip or another lit device that PadForge knows | [Its lights](#mice-keyboards-and-vendor-rows), with the modes of a lightbar |

A mouse, a keyboard and a Flydigi Apex keep their own lights until you turn on **Control This Device's Lighting** at the foot of the card.

The Pi does not read a PlayStation Move wand itself. A wand that comes [through a PC](../devices/ps-move.md#a-move-wand-through-a-pc) has the card, but nothing on it reaches the wand. Its sphere shows the number of the virtual controller: 1 blue, 2 red, 3 green, 4 pink, and from 5 on the same again.

---

## Priority chain

Several things can want the same light. The first of these sets it:

1. A game on your computer, while it sends colors.
2. A [macro](../guides/macros.md) that sets a lightbar color.
3. The [Input Reactive overlay](#input-reactive-overlay), while a press flashes.
4. The mode you picked.

A light with a color of its own on the [Key Colors](#key-colors) card shows that color over all four.

A game's color reaches your device only through a virtual controller that has a light:

| Your device | It shows a game's color when it is assigned to |
|---|---|
| DualSense, DualSense Edge, DualShock 4 | A virtual DualSense or DualSense Edge |
| Mouse, keyboard, Flydigi Apex or another lit device | A virtual DualShock 4, DualSense or DualSense Edge |
| Phone | None. Your own lighting always shows |

So a real DualShock 4 on a virtual DualShock 4 keeps your settings. Assign it to a virtual DualSense if games should color it.

### Keep the Game's Color

In the mode **Player Number (Default)** with the overlay off, the foot of the mode settings says *Games take over whenever they write lighting.* The row **Keep the Game's Color** above it says how long the device keeps a game's color after the game last sent anything, rumble included. Then the player color comes back. The choices run from 1 second to 60 minutes, and the default is 15 seconds. Line and row show only for a device that a game's color can reach.

In any other mode, and with the overlay on, your own lighting comes back 1.5 seconds after the game's last color. On a DualSense it takes 15 seconds.

---

## Lightbar base modes

**Mode** picks what the light does when no game and no macro sets it.

| Mode | What the light does |
|---|---|
| **Player Number (Default)** | Shows the number of the virtual controller as a color: 1 blue, 2 red, 3 green, 4 pink, 5 orange, 6 teal, 7 white, and from 8 on the same again. A phone stays pink from 4 on |
| **Off** | Stays dark. A game can still color it, and the overlay can still flash |
| **Static Color** | Shows the color you pick |
| **Breathing (Single Color Fades)** | Fades the color you pick in and out, once in every **Period** |
| **Strobe: Square-Wave Flash** | Shows the color you pick for half of the **Period** and goes dark for the other half |
| **Rainbow Cycle** | Goes once around the color wheel in every **Period** |
| **Color Cycle** | Goes through your [palette](#color-cycle-palette) once in every **Period** |
| **Battery: Gradient by Charge Level** | Blends from one color at an empty battery to another at a full one |
| **Audio Pulse: Static Color** | Shows the color you pick, as bright as the computer's sound is loud |
| **Audio Pulse: Random Color per Beat** | The same, with a new random color at each beat |
| **Audio Pulse: Rainbow Cycle** | The same, with a color that goes once around the color wheel in every **Period** |
| **Audio Bands: Three Colors, Hard Transitions** | Shows one color for quiet, one for medium and one for loud sound, and jumps between them |
| **Audio Bands: Three Colors, Smooth Gradient** | The same three colors, blended all the way |
| **Audio Bands: Three Colors, Crossfade at Boundaries** | The same three colors, blended only around the two boundaries |

The settings under the picker are those of the mode you picked.

PadForge on a PC has one more mode, [Screen Color](https://padforge.org/docs/features/screen-color/). The Pi does not see your computer's screen, so it has no such mode. If settings that you [brought from a PC](../guides/from-windows.md) use it, **Mode** shows **Off** and the light stays dark until you pick another one.

---

## Input Reactive overlay

**Input Reactive** flashes a color over the mode each time you press a button. Every mode can lie under it.

| Choice | The flash |
|---|---|
| **Off** | None. This is the default |
| **Random Color per Press** | A new random color at each press |
| **Cycle Through Palette** | The next color of the overlay's own [palette](#color-cycle-palette) at each press |
| **Base Color per Press** | The color you set under **Per-Press Flash Color**, white by default |

The flash follows the buttons of a virtual Xbox or PlayStation controller, the touchpad click included. It does not matter which assigned device you press them on. On a virtual controller of another type, only the click of a real touchpad flashes. Every device of the virtual controller that has the overlay turned on takes part.

### Pulse Hold and Pulse Decay

Both show while the overlay is on.

| Slider | Range | Default | What it does |
|---|---|---|---|
| **Pulse Hold** | 0 to 5000 ms | 0 ms | How long the flash stays at full strength |
| **Pulse Decay** | 0 to 5000 ms | 600 ms | How long it takes to fade after that. At 0 it ends at once |

With both at 0 nothing flashes.

---

## Single color picker

Shows for **Static Color**, **Breathing (Single Color Fades)**, **Strobe: Square-Wave Flash** and **Audio Pulse: Static Color**. The color starts as blue.

Pick a color in the field, click one of the eight swatches, or move **R**, **G** and **B** from 0 to 255. You can also type six digits such as `FF6B2C` into **Hex**, with or without a `#` in front. The color changes when you press Enter or click elsewhere. Anything but six such digits puts the old color back.

---

## Period

The length of one round, from 250 to 10,000 ms in steps of 250. The default is 3000 ms, three seconds. It shows for **Breathing (Single Color Fades)**, **Strobe: Square-Wave Flash**, **Rainbow Cycle**, **Color Cycle** and **Audio Pulse: Rainbow Cycle**.

---

## Rainbow brightness

**Brightness** shows for **Rainbow Cycle** and dims it, from 0 to 100%. The default is 100%. In the other modes the color itself says how bright the light is.

---

## Battery colors

**Battery: Gradient by Charge Level** has two colors, **Low Battery** for 0% and **Full Battery** for 100%. They start as red and green. At a half charge the light shows the middle between the two.

PlayStation controllers and Logitech mice and keyboards tell PadForge their charge. A device that does not tell it shows the **Full Battery** color.

---

## Color cycle palette

**Color Cycle** and the overlay's **Cycle Through Palette** have a palette each. A change in one leaves the other alone.

- **Add Color** adds a color at the end, a different one than the last.
- The button on a color removes it. The last color of a palette cannot be removed.
- **Reset Palette** puts back red, green, blue and yellow.

A palette can have as many colors as you like. Each of them has the field, the hex digits and the three sliders of the [single color picker](#single-color-picker).

**Blend Smoothly Between Palette Colors** belongs to **Color Cycle** and is on by default. Off, the light jumps from color to color. Four colors and a **Period** of 3000 ms then give each color 750 ms.

---

## Audio-driven settings

The modes whose names start with Audio follow the sound that your computer plays to a virtual controller. For that, the virtual controller needs a preset with a sound card, and the computer needs to have that controller picked as its sound output. [Controller Audio](controller-audio.md#the-computers-sound) names the presets and the steps. What the computer plays to its own speakers never reaches the Pi.

While the computer plays nothing, an **Audio Pulse** light is dark and an **Audio Bands** light shows **Quiet Color**.

### Sensitivity

**Sensitivity** multiplies the loudness before the light reacts to it, from 1 to 20 in steps of 0.1. The default is 4. Raise it if quiet sound hardly moves the light. Lower it if the light stays at its brightest.

### Audio bands

The three **Audio Bands** modes have the colors **Quiet Color**, **Medium Color** and **Loud Color**, which start as green, yellow and red.

| Slider | Range | Default | What it does |
|---|---|---|---|
| **Low-to-Mid Boundary** | 0 to 100% | 33% | The loudness at which medium starts |
| **Mid-to-High Boundary** | 0 to 100% | 66% | The loudness at which loud starts |
| **Crossfade Width** | 0 to 50% | 5% | How far the blend reaches on each side of a boundary. Shows for **Audio Bands: Three Colors, Crossfade at Boundaries** |

With **Audio Bands: Three Colors, Smooth Gradient** the light shows exactly **Medium Color** at the first boundary and exactly **Loud Color** from the second one on.

If you set **Mid-to-High Boundary** below **Low-to-Mid Boundary**, PadForge takes both as equal, and with hard transitions the medium color never shows. **Crossfade Width** stops at half of the narrowest band, which is 16.5% at the default boundaries.

---

## Indicator LEDs (DualSense)

A DualSense and a DualSense Edge have the line **Indicator LEDs** at the foot of the card. Click it to open its rows.

| Row | Choices | What it does |
|---|---|---|
| **LED Brightness** | **High** (default), **Medium**, **Low** | The brightness of the five player lights under the touchpad. The mute light has only one |
| **Player Pattern** | **Player Number (Default)**, **Off**, **Player 1**, **Player 2**, **Player 3**, **Player 4**, **All**, **Battery Level** | What the five player lights show |
| **Mute LED Mode** | **Off** (default), **Solid**, **Pulse**, **Follow Audio Device** | What the light of the mute button does |
| **Audio Device** | The sound devices of the Pi | Shows with **Follow Audio Device**. The mute light is on while that device is muted |

**Player Number (Default)** lights the pattern for the number of the virtual controller. **Battery Level** lights one of the five from the left for each fifth of the charge, and all five if the charge is not known.

**Follow Audio Device** follows a sound device of the Pi, such as a USB headset plugged into it. The Pi does not know whether your computer is muted.

A game that sets these lights on a virtual DualSense wins over the rows. With **Player Number (Default)**, the game's player lights stay for as long as **Keep the Game's Color** says. With another pattern, yours comes back after 1.5 seconds.

The line shows for a phone with a DualSense layout too, but the lights on the phone always show the number of the virtual controller.

---

## DualShock 4

A DualShock 4 has one light. It takes every mode and the overlay, and has no line **Indicator LEDs**. A game colors it only through a virtual DualSense or DualSense Edge, as the [Priority chain](#priority-chain) says.

---

## Guide Button LED

On an Xbox, Steam or Switch controller from [the table above](#when-the-lighting-card-shows), the card holds this one line. Click it to open its rows.

| Row | Choices |
|---|---|
| **Mode** | **Device Default**, **Fixed Brightness**, **Battery Level** |
| **Brightness** | 0 to 100%, default 100%. Shows for **Fixed Brightness** |

- **Device Default** leaves the light to the controller. It is the default. If you go back to it, the light keeps the last brightness that PadForge set.
- **Fixed Brightness** holds the brightness you set. At 0% the light is off.
- **Battery Level** makes the light as bright as the battery is full, but never dimmer than 10%. If the charge is not known, the light stays as it is.

What each family does:

- Xbox controllers take the setting on a cable only. Over Bluetooth the line does not show. All Xbox controllers on the Pi share one brightness, so set them alike.
- All Steam Controllers from 2015 share one brightness too. If they are set differently, the one on the virtual controller with the smallest number counts.
- Each Switch controller keeps its own brightness, on a cable and over Bluetooth. A left Joy-Con has no such light. Alone in the charging grip it still gets the line, and the line does nothing.

---

## Flydigi Apex pads

A Flydigi Apex 4, Apex 5 or Apex 6 Pro has the **Lighting** card once it has told PadForge its model. Its line **Lighting Control** has the switch **Control This Device's Lighting**. The pad's lights change only while that switch is on.

| Pad | Lights | How it takes colors |
|---|---|---|
| Apex 4 | Four zones | A new picture at most once a second. It is gone when you turn the pad off |
| Apex 5 | Twelve zones | A new picture at most every 80 ms. The pad drops it the next time it sleeps |
| Apex 6 Pro | One color | The pad stores each color, so PadForge sends one only after it has stayed the same for 1.5 seconds. Modes that keep changing the color do not show |

The Apex 4 and Apex 5 show their zones on a **Zone Colors** card. For an Apex 6 Pro, PadForge also leaves out a color that hardly differs from the one the pad shows, and it stops after 300 colors until it is started again.

When PadForge lets go of one of these pads, it gives the pad the lighting back that it read from it before. [Flydigi Apex Controllers](flydigi-apex.md) has the rest about these pads.

---

## Mice, keyboards and vendor rows

A keyboard, a mouse, a headset, a light strip or another lit device takes the lighting of the virtual controller it is assigned to. Its card has the same modes and the same overlay, without the drawing. Macros that set the lightbar reach it too.

A mouse or a keyboard has the line **Lighting Control** at the foot of the card with the switch **Control This Device's Lighting**. The switch is off by default, so a keyboard that you assign for its keys keeps its own colors. A lit device without keys or buttons, such as a light strip, has no such switch. Assigning it is enough.

If a device is assigned to several virtual controllers that light it, the one with the smallest number sets its colors. A line above the card says where the colors go, or why they do not show.

[Mice, Keyboards and Vendor Rows](peripherals.md) says which devices PadForge lights, how each family takes the colors, and what [the line above the card](peripherals.md#the-route-line) can say.

### Key Colors

![The Key Colors card for a keyboard. The keys W, A, S and D are selected on the picture of the keyboard and lit orange, and the buttons that select keys and the color box stand under it](../images/lighting-key-colors.webp)

A keyboard whose lights PadForge knows key by key has a **Key Colors** card under the **Lighting** card. A device whose lights are zones has the same card with the title **Zone Colors**. The colors count for this device on this virtual controller.

1. Click the lights in the picture that you want to color, or drag a box around them. Buttons under the picture select whole groups: **All Keys**, **Number Row**, **F Keys**, **Number Pad**, **Arrow Keys** and **WASD** on a keyboard, **Edge** and **Logo** if the device has such lights, and **All Lights**. **Clear Selection** starts over.
2. Pick a color under the buttons. The selected lights take each change at once.

| Button | What it does |
|---|---|
| **Apply Color** | Gives the selected lights the color above. Use it for lights that you select after you picked the color |
| **Remove Color** | Takes the color of the selected lights away |
| **Remove All Colors** | Takes all colors of this layer away and puts **Other Lights** back |
| **Reset All** | Takes the colors of every layer away |

**Select by Pressing Keys** selects lights with a keyboard. Turn it on and press the keys, on a keyboard at the Pi or on the one of the computer that shows the page. A second press clears the light again. The keys count only while the picture has the focus. After a click on anything else, click an empty spot in the picture. Click the button again when you are done.

**Other Lights** says what the lights without a color of their own show:

| Choice | What they show |
|---|---|
| **Same as Lightbar** | What the **Lighting** card shows, a game's or a macro's color included. This is the default |
| **Off** | Nothing |
| **One Color** | One color, which you pick below the choice |
| **Base Layer Colors** | On a shift layer only, and the default there: the colors of the layer Base |

If the virtual controller has [shift layers](../guides/shift-layers.md), the card has a chip for each of them. Each layer keeps its own colors, and they show while the layer is on.

The macro action [Set Key Colors](../guides/macros.md) paints keys over the colors of this card while it runs, and **Clear Key Colors** ends it. A mouse or keyboard takes both only while its **Control This Device's Lighting** is on.

### LED Strips

PadForge cannot tell how long a strip is that is plugged into a lighting controller. A device with such sockets has an **LED Strips** card above **Key Colors**, with a row for each socket: **Header 1**, **Header 2** and so on. Type the number of LEDs on the strip. The most a row takes is the most that the socket can drive.

With a number set, each LED takes its own color and shows on the card below. At 0, the default, the whole strip shows one color. The Razer Chroma ARGB controller, Cooler Master's ARGB Gen 2 A1 controllers and GaiZhongGai hubs go by a length of their own instead. **Reset All** puts every row back to 0.

These devices have the card: Corsair LT100 and LS100, the Razer Chroma ARGB controller and Chroma Light Strip Set, Cooler Master's ARGB controllers, ASUS Aura USB controllers, GaiZhongGai hubs, SRGBmods controllers and Vertagear's LED kits.

An LT100 has one row for its whole chain of towers with 27 LEDs each, so two towers are 54. An LS100 has a row for each of its two strips. PadForge sends these two at most half of a color's strength.

### Map Key Lights

![The Map Key Lights window. One key of the drawn keyboard is lit, the line above counts the keys that have a name, and the buttons Start, Back, Skip, Forget and Stop stand under the picture](../images/lighting-map-key-lights.webp)

Some keyboards list their lights without saying which key sits over which light, and some lists are wrong. **Map Key Lights** lets you name them.

1. Open **Devices** and select the keyboard. It does not have to be assigned to a virtual controller.
2. Click **Map Key Lights** in the **Settings** card. The button is there if PadForge knows the keyboard's lights one by one.
3. Click **Start**. The first key light without a name turns white, and all others go dark.
4. Press the key that is lit. The light takes the name of the key, and the next light without a name turns on. The same key on the keyboard of the computer that shows the page does this too.

When every light has a name, the keyboard goes back to its colors. A key that already had another light gives it up for the new one, so you can correct a name by giving it again.

| Button | What it does |
|---|---|
| **Back** | Lights the key light before this one |
| **Skip** | Leaves this light without a name and goes on |
| **Forget** | Removes the name of this light |
| **Stop** | Ends the naming. Click it, because every key you press names the lit light, Esc and Tab too |
| **Export…** | Saves the names of this model as a file |
| **Import…** | Loads such a file in place of the names there are |
| **Forget All** | Removes every name you gave for this model |

Click a light in the picture to name that one next. A key counts by its place on the keyboard, so the layout set on your computer does not matter.

The names belong to the model. Every keyboard of that model on the Pi takes them, and they come before the names that PadForge knows by itself. A file made for another model loads for that model, and the window says for which.

---

## What has been tried

A real DualSense plugged into a Pi has received what a program on a computer wrote to the virtual DualSense, but nobody has looked at its lights. Everything else on this page has run on a Pi with stand-ins only, programs that send and take what the real device is documented to: a DualSense, a cabled Xbox controller, a Flydigi Apex, a keyboard with a light under each key and a Corsair LS100. The audio modes have not run over a real cable to a computer, and nobody has tried the Home button light of a Steam or Switch controller, or picked and named key lights from a keyboard at the Pi. No real mouse, keyboard or light strip has been lit from a Pi yet.

---

## Related pages

- [Mice, Keyboards and Vendor Rows](peripherals.md): which devices PadForge lights, and how
- [Controller Audio](controller-audio.md): the sound that the audio modes follow
- [Macros](../guides/macros.md): the actions that set colors, modes and key colors
- [Shift Layers](../guides/shift-layers.md): the layers that can have their own key colors
- [Flydigi Apex Controllers](flydigi-apex.md): triggers, rumble and screen of these pads

*Last updated for PadForge Embedded 7.0.0.*
