# 2D and 3D Visualization

*The picture on a controller's page: what it shows, how to turn it, and how to map a control by clicking it.*

![The page of a PlayStation controller in the view Picture. On the 3D model of a DualSense a button and the left stick are lit, and chips at both sides name the mapped controls](../images/visualization-model.webp)

Open the controller's page and stay in its first section, which is **Mappings** for most types. The picture is there while **Picture** is picked and not **List**.

The picture shows what your computer gets. A control lights up after your mappings, deadzones, curves and macros have done their work. The picture follows about 30 times a second, so a very short press can be missing in it and still reach your computer. To see what the device in your hands sends, open it under [Devices](devices.md).

Your browser draws the picture. The Pi only sends the values.

---

## Which view shows

| Type | Picture | 2D and 3D |
|---|---|---|
| Xbox, PlayStation, Nintendo | A model of the controller | Yes |
| Extended | A [schematic](#extended-schematic) of its sticks, triggers, hats and buttons. With a Steam Deck or Steam Controller preset, a model of that controller. | Only with those presets |
| Keyboard + Mouse | [The keyboard and the mouse](#keyboard-mouse-preview) | No |
| MIDI | [Sliders and a piano keyboard](#midi-preview) | No |

A button at the top left of a model changes the view. It is called **Switch to 2D view** or **Switch to 3D view**, depending on what you see. PadForge starts in 3D. Your choice holds for every controller and every browser, and it is saved.

The 3D view needs a browser with WebGL 2. Any other browser shows the flat picture, and the button is not there. If a model does not load, the page asks for it once more after two seconds and then shows the flat picture in its place. The button then tries the model again.

---

## 3D model

The model follows the **Preset** at the top of the page. There are ten models, and some presets share one:

| Preset | 3D model | 2D picture |
|---|---|---|
| Xbox Series | Xbox Series controller | Xbox Series controller |
| Xbox One, Elite, Adaptive | Xbox Series controller | Xbox One controller |
| Xbox 360, with its guitars, wheels and sticks | Xbox 360 controller | Xbox 360 controller |
| DualSense | DualSense | DualSense |
| DualSense Edge | DualSense Edge | DualSense Edge |
| DualShock 4 | DualShock 4 | DualShock 4 |
| DualShock 3 | DualShock 3 | DualShock 3 |
| Nintendo Switch Pro Controller | Switch 2 Pro Controller | Switch Pro Controller |
| Nintendo Switch 2 Pro Controller | Switch 2 Pro Controller | Switch 2 Pro Controller |
| Steam Deck Controller, plain and (Composite) | Steam Deck | Steam Deck |
| Steam Controller (Wired) and (Composite) | Steam Controller | Steam Controller |
| Steam Controller (2026) | Steam Controller of 2026 | Steam Controller of 2026 |

A shared model can have a control that your preset lacks. The Share button on the model of an Xbox One preset is one, and so are C, GL and GR on the model of a Switch Pro preset. Such a control is drawn, but it never lights and takes no click.

### Colorways

Some controllers come in several colors. The list **Colorway** at the top right of the picture has them, and the arrow beside it goes back to the first one. The list is there only when the view has two or more to offer.

![The picture of an Xbox Series controller in Shock Blue. The list Colorway is open at its top right, and the reset arrow, the tag button and Reset View stand beside it](../images/visualization-colorway.webp)

| Preset | In 3D | In 2D |
|---|---|---|
| Xbox Series | 21 | 6 |
| Xbox One, Elite, Adaptive | 21 | 4 |
| Xbox 360 | 1 | 2 |
| DualSense | 10 | 6 |
| DualSense Edge | 1 | 6 |
| DualShock 4 | 2 | 5 |
| All others | 1 | 1 |

??? info "All colorways by name"
    | Preset | In 3D | In 2D |
    |---|---|---|
    | Xbox Series | Carbon Black, Robot White, Electric Volt, Daystrike Camo, Halo Infinite, Starfield, Stellar Shift, Deep Pink, Porsche 75th Anniversary, Velocity Green, Pulse Red, Shock Blue, Remix Special Edition, Sonic the Hedgehog Limited Edition, Razer Limited Edition, Captain America Limited Edition, Boba Fett Limited Edition, The Mandalorian Beskar Edition, Stormtrooper Limited Edition, Darth Vader Limited Edition, Star Wars: Squadrons | Robot White, Carbon Black, Electric Volt, Shock Blue, Pulse Red, Deep Pink |
    | Xbox One, Elite, Adaptive | The same 21 | White, Black, Blue, Red |
    | Xbox 360 | None | White, Black |
    | DualSense | White, Midnight Black, Cosmic Red, Gray Camouflage, Nova Pink, Deep Earth Cobalt Blue, Deep Earth Sterling Silver, Deep Earth Volcanic Red, Final Fantasy XVI, Spider-Man 2 | White, Midnight Black, Cosmic Red, Galactic Purple, Nova Pink, Starlight Blue |
    | DualSense Edge | None | White, Midnight Black, Cosmic Red, Galactic Purple, Nova Pink, Starlight Blue |
    | DualShock 4 | Jet Black, Magma Red | Jet Black, Glacier White, Gold, Magma Red, Midnight Blue |

The choice belongs to one virtual controller, and PadForge saves it. The card on [Home](home.md) has the same color. Both views go by one choice. A view that does not have the color you picked in the other one shows its first.

### Camera controls

| What you want | With a mouse | With fingers |
|---|---|---|
| Turn the model | Drag with the left button | Drag with one finger |
| Zoom | Turn the wheel | Spread or pinch two fingers |
| Move it | Drag with the right button | Drag with two fingers |
| Put it back | Click **Reset View** | Tap **Reset View** |

The model turns around without an end. Up and down it stops at 60 degrees. To reach the buttons on the back, turn the model around, or take the [2D view](#2d-overlay).

The zoom has no limit, and a model can leave the picture that way. **Reset View** at the top right brings it back. The page keeps the angle only until you open another controller, change the view or leave the page.

A finger on the 3D model turns it and does not scroll the page. Put your finger above or below the picture to scroll.

### Live highlights

| Control | What you see |
|---|---|
| Buttons and D-pad | The pressed part glows in the accent color of your theme. |
| Sticks | The stick leans the way it is pushed. From 5 percent of its travel on it glows, and more the further it goes. |
| Triggers | The trigger turns with your pull and glows from 3 percent on. |
| Stick tops with a touch sensor, on a Steam Deck and a Steam Controller (2026) | The top glows faintly while a finger rests on it. |

A stick that glows while nobody touches it drifts. Give it a larger [deadzone](stick-deadzones.md).

### Click-to-record

1. Click or tap a control on the picture. It flashes, and the line under the picture says which input it waits for.
2. Press the button, or move the stick, on a device that drives this controller.

PadForge puts that input on the control. With a mouse, the control under the pointer lights up first, so you see what a click takes. Zoom in for the small buttons.

On a stick the place decides:

| Where you click | What it records |
|---|---|
| The middle | The stick's click |
| Its right or left side | The stick to the right or to the left |
| Its top or bottom | The stick up or down |

Each direction of a D-pad is a control of its own. A click on the touchpad records the touchpad's click.

Afterward the control stays picked. A ring marks it, and its row stands under the picture with everything you can set. Press Esc, or click beside the controller, to let go of it.

If no device is connected, a click only picks the control, and the line says *No device connected to record from.* [Record](mappings.md#1-record) has the rest: what counts as an input, how a recording ends, and how a button gets on a stick's direction.

### Map All flash

**Map All** asks for one control after the other. The one that it waits for flashes, and a stick shows an arrow and a wedge for the direction. See [Map All](mappings.md#3-map-all).

---

## 2D overlay

The flat picture shows the same live values and takes the same clicks and taps. It cannot be turned or zoomed.

| Control | What you see |
|---|---|
| Buttons and D-pad | The pressed button lights up |
| Sticks | The cap slides the way the stick is pushed. It does not glow. |
| Triggers | The trigger fills from the bottom as you pull |

Point at a stick, and the part that a click takes lights up: the middle for the stick's click, or one of the four directions.

Controls on the back stand beside the drawing as tiles. These are the two back buttons and the two Fn buttons of a DualSense Edge, GL and GR of a Switch 2 Pro Controller, and the four rear buttons of a Steam Deck and of a Steam Controller (2026). The tiles of a Steam Controller (2026) also hold its bumpers and triggers.

The flat picture asks less of your browser than the model. Take it when the model moves in jerks, or when you want to scroll the page with a finger on the picture.

---

## Mapping annotations

Chips around the controller name the controls that have a mapping. The tag button at the top right, **Mapping Annotations**, turns them off and on for this controller, in both views. They are on at first. PadForge does not save this choice, so they are back after a restart.

- A chip has the name of a control, and a thin line leads to it. Several inputs on one control share a chip.
- A chip lights up with its control. For a stick or a trigger it gets brighter the further you go.
- Point at a chip, and a strip at the foot of the picture lists the inputs behind it, each with its device. It also says **Inverted**, **Half**, **Toggle** or **Rapid Trigger** where an input is set so.
- Click a chip to pick its control. Its row opens under the picture, and nothing is recorded.

The chips are hidden while you turn or move the model, and come back when you let go. A control outside the picture has no chip.

---

## Touchpad preview

Controllers with a touchpad show the fingers on it, in both views. The first finger is orange and the second is blue. The pad lights up when it is clicked.

- On a DualSense, a DualSense Edge and a DualShock 4 both fingers are on the one touchpad. They follow the rows **Touchpad 1 Finger 1 X** and those after it. PadForge fills these rows from a device that has a touchpad, so you see your own fingers.
- A Steam Deck and a Steam Controller have two trackpads. The first finger is on the left one and the second on the right one.

[Touchpad](touchpad.md) has the settings.

---

## Nintendo preview

All four Nintendo presets have the same 3D model, the Switch 2 Pro Controller. C, GL and GR work on it only with a Switch 2 preset. The flat picture has a drawing for each generation.

The face buttons are where Nintendo puts them: A at the right, B at the bottom, X at the top and Y at the left.

---

## Valve preview

| Preset | What the picture has |
|---|---|
| Steam Deck Controller | Two sticks, two square trackpads and four rear buttons. The screen is only drawn. |
| Steam Controller (Wired) | One stick, two round trackpads and two grips. The left trackpad is also the D-pad: click one of its four quarters for a direction and its middle for the pad's click. The right trackpad is also the right stick, so a stick is drawn on it. |
| Steam Controller (2026) | Two sticks, a D-pad, two square trackpads and four rear buttons |

Touch sensors have capsules of their own at the top of the picture, since the drawing has no place for them. The Steam Deck and the Steam Controller (2026) have **Left Stick Touch** and **Right Stick Touch**. The Steam Controller (2026) also has **Left Grip Touch** and **Right Grip Touch**. A capsule is lit while its sensor is on, and a click records its row.

---

## Extended schematic

![The schematic of an Extended controller with two sticks, two triggers, a D-pad and sixteen numbered buttons. One stick's dot is off the middle, a trigger is half full and button 1 is lit](../images/visualization-schematic.webp)

An Extended controller can be a wheel, a joystick or a panel of buttons, so PadForge draws its controls and not its shape.

| Part | What you see | At most |
|---|---|---|
| Sticks | A circle with a cross and a dot, labeled Stick 1, Stick 2 and so on | 4 |
| Triggers | A bar that fills from the bottom | 8 |
| Hats | A small circle with an arrow while the hat is pressed. One hat is labeled D-Pad, several are POV 1, POV 2 and so on. | 4 |
| Buttons | Numbered circles, eight in a row | 128 |

The drawing follows the counts on the [Extended Controller card](virtual-controllers.md#the-extended-controller-card). Sticks and triggers share eight axes, so not every number goes with every other.

Click a trigger or a button to record it. On a stick or a hat, the quarter that you click is the direction that you record. An arrow shows it before you click.

---

## Keyboard + Mouse preview

The picture has the keyboard above the mouse. **Input Surfaces** at the top of the page can hide one of them.

| Part | What you see |
|---|---|
| Keys | They light up while they are held. Their letters follow **Keyboard Layout** in **Settings**. |
| Lock lights | Num Lock, Caps Lock and Scroll Lock as your computer last set them. They stay dark until it sets them for the first time. |
| Mouse buttons and wheel | They light up. The arrows at the wheel show the direction in which it scrolls. |
| Circle on the mouse | The dot moves with the pointer's movement |

Everything on it is a control: a click on a key, a lock light, a mouse button or an arrow of the wheel records for its row. Click a quarter of the circle for **Mouse X** or **Mouse Y**. Point at a part to read the name of its row.

The picture is the model that you picked under **Types Through**, with the keys it has. Keys that the model cannot send are faint and take no click. A keyboard that PadForge has no drawing for gets the nearest one, with the note *Drawn as the nearest standard layout*. A mouse without side buttons is drawn without them, one without a wheel has no scroll arrows, and a wheel that tilts has two more.

---

## MIDI preview

**CC Outputs** are sliders, each with its number, that fill from the bottom from 0 to 127. **Note Outputs** are a piano keyboard, with names such as C4 on the white keys. A key lights up while its note is held.

The picture follows the counts and start numbers on the [MIDI Output card](virtual-controllers.md#the-midi-output-card). With few notes the keys get larger and are easier to hit. A click on a slider or a key records for its row.

---

## Motion in the picture

The model does not turn with your controller. PadForge shows motion elsewhere on the same page, in the section **Motion & Touch**. The card **Gyro** has it for the device that is picked under **Driven by**:

- A round horizon leans with the device to the side and moves up or down as the device tips forward or back. At 60 degrees it reaches the edge.
- Three bars show how fast the device turns in **Pitch**, **Yaw** and **Roll**, with the degrees a second beside them. A bar is full at 720.
- **Live Accelerometer** has the pull on X, Y and Z in g. A device that lies flat reads about 1 g on one of them.

Calibration and **Grip** are already in these numbers. [Gyro](../guides/gyro.md) explains both.

The card **Touchpad** shows the fingers on the device's own touchpad, each with a short trail.

---

## What has been tried

Both views, the schematic, the keyboard and mouse picture and the MIDI picture have run in a browser that was connected to a real Raspberry Pi. The chips lit with a program that plays a controller.

## Related pages

- [Button and Axis Mappings](mappings.md): what stands in the row under the picture.
- [Virtual Controllers](virtual-controllers.md): the presets that decide which model shows.
- [Devices](devices.md): what the controller in your hands sends.
- [The controller picture for OBS](twitch-chat.md#the-controller-picture-for-obs): the same picture on a transparent background for a broadcast.

*Last updated for PadForge Embedded 7.0.0.*
