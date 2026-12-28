# Macros

*One button, gesture or formula starts a row of steps: buttons, stick moves, keys, text, clicks, rumble, light and sound.*

![The section Macros & Menus of a controller's page, with the list of macros at the left and one macro open: its trigger under When, its steps under Do and its options under More.](../images/macros-editor.webp)

Every virtual controller has macros of its own. Open the controller's page, go to **Macros & Menus** and click **+** (**New Macro**) beside **Macros**. Click a macro in the list to open it. The dot before its name is lit while the macro is turned on.

An open macro has three parts:

- **When** is the trigger: what fires the macro, and how.
- **Do** holds the steps, which PadForge calls actions.
- **More**, a fold under the steps, holds the layer, the source of the trigger, the hiding of its buttons and the repeat.

Macros run on the Pi. Your computer gets only what they send.

## Make a macro

This first macro presses A, waits a tenth of a second and presses B each time you press the left shoulder button.

1. Open the controller's page and go to **Macros & Menus**.
2. Click **+** beside **Macros**. The new macro opens at once. It is called Macro 1, and the pencil beside the name (**Rename**) changes that.
3. Under **When**, click **Record** and press the left shoulder button on your controller. Its name appears as the trigger. Click **Stop**, or wait, because recording ends by itself after five seconds.
4. Leave **Fire** at **On Press**.
5. Under **Do**, click **Add Action**. A new step opens, a **Button Press**. Check **A** and leave **Duration** at 50 ms.
6. Click **Add Action** again. In the new step, change **Type** to **Delay** and set **Duration** to 100 ms.
7. Click **Add Action** a third time and check **B**.
8. Press the left shoulder button and watch the two buttons in a game or in [the test window of Windows](../start/first-controller.md#4-check-it-in-windows).

On a PlayStation virtual controller the two buttons are called Cross and Circle.

Your game no longer gets the left shoulder button itself, because a new macro hides its trigger. [Turn that off](#consume-trigger-buttons) under **More** if the game should see it too.

**Enabled** at the top turns a macro off without deleting it. A macro that you turn off stops at once, and its toggles and held axes let go. The macros of a virtual controller that is turned off rest too, except one with a step that can turn a controller on again.

What a macro holds ends with the macro: a rumble, a trigger effect, the color of a light, key colors, or a gyro that it turned on or off. That is when you turn its controller off or delete it, when you delete the macro, and when another profile brings its own macros. After a change of profile or a deleted macro, one with a set time runs it out.

## Manage macros

The commands are in two menus behind three dots (**More**). One stands beside **Macros**, over the list. The other stands at the top of the open macro.

| Command | Menu | What it does |
|---|---|---|
| **Duplicate** | Open macro | Adds a copy to the same virtual controller, with "(Copy)" after the name. |
| **Copy** | Both | Copies the open macro. |
| **Paste** | List | Adds the macro that was copied last. |
| **Copy From…** | List | Adds a copy of every macro of another virtual controller. Its list names the controllers that have macros. |
| **Clear Trigger** | Open macro | Empties the trigger. |
| **Remove** | Open macro | Deletes the macro at once, without a question. |

New, duplicated and pasted macros join at the end of the list. Macros cannot change places in it.

**Paste** takes what was last copied on PadForge's page, in this browser or another one, and not what you copied in another program. See [Copy, paste and files](../features/the-page.md#copy-paste-and-files). The copy is gone when PadForge restarts on the Pi. To carry macros to another Pi or to a PC, [export the profile](profiles.md#share-and-back-up-profiles) that holds them.

The controller's own **Copy** and **Paste**, under **More** in the header of its page, carry the macros along with all its other settings. That **Paste** replaces the macros that were there.

A macro fires only from devices that are assigned to its own virtual controller. When a copied trigger names a device that the other controller does not have, record it again. A copy keeps its [layer](#layer) where the other controller has that layer, and gets **Any Layer** where it does not.

Macros are saved in the [profile](profiles.md), so each profile can have its own.

## Keys, text and mouse steps

Keys, text, clicks, wheel turns and pointer moves reach your computer through a keyboard and a mouse that PadForge puts on the USB cable behind the virtual controllers. There is nothing to set up.

The two join once a virtual controller in use has a macro step or a menu cell that needs them. A macro or a menu that is turned off counts too. PadForge waits until no controller has come or gone for three seconds. While the two join, your computer loses its controllers for a moment, twice in a row. So set up such macros before you start a game. After that the two stay until PadForge restarts or a controller needs their place.

They do not always fit:

- An Xbox virtual controller takes the cable for itself. Its macros press its buttons and move its sticks, but their keys, text and mouse steps go nowhere. Pick a PlayStation or Nintendo type for macros that type.
- The cable has seven places, and the keyboard and the mouse take two of them. They also fit beside one or two DualSense controllers with sound. See [How much room each preset takes](several-controllers.md#how-much-room-each-preset-takes).

When they do not fit, a line over the open macro says so, and names the change that makes room where there is one. A controller that you add later comes first. The keyboard and the mouse leave the cable for it and come back once they fit again.

A virtual controller of the type **Keyboard + Mouse** or **MIDI** has no buttons and sticks for a macro. Its macros can send keys, text and mouse steps, and their button and axis steps do nothing.

A macro that a controller of another PC starts over [Remote Link](remote-link.md#staying-safe-gamepad-only) sends no keys, text or mouse steps when that pairing is limited to **Gamepad Only**.

A USB keyboard sends the places of its keys and not their letters, and your computer does not say which layout it uses. Open **Settings**, then **Input**, and pick the layout of your computer under **Keyboard Layout**. The list has 76 of them, and the one of the United States is set at first. With the wrong one, text comes out with wrong letters.

A key or mouse button that a [toggle](#toggle-button-toggle-key) holds down goes up when a controller joins the cable or the link to the computer drops. Fire the macro twice to have it down again.

## Triggers

A trigger is one input or a combination. All inputs of a combination have to be active at the same time. They may come from different controllers, keyboards and mice, as long as each one is assigned to this virtual controller. The inputs stand under **When**, joined by "and". The x on an input (**Remove Input**) takes it out.

### Trigger source

**Source** under **More** says where the trigger listens.

| Source | Listens to | Good for |
|---|---|---|
| **Assigned Devices** | The inputs of the assigned devices, before your mappings change them | Buttons that the virtual controller does not have, keys and mouse buttons, tags, spoken phrases, and combinations across two devices |
| **Virtual Controller** | What the virtual controller sends after your mappings | A trigger that keeps working when you swap the controller in your hands |

A new macro starts with **Assigned Devices**. An input that you record there names its device. An input that you pick under **(Any Device)** in **Add from List** fires from whichever assigned controller has it. That group leaves out devices of a special kind, such as an NFC reader, a microphone, an analog keyboard or a head tracker. Pick their inputs under their own name.

### Record a trigger

1. Click **Record** under **When**. The button becomes **Stop**.
2. Hold all buttons of the combination. Push a stick or pull a trigger past half way and keep it there for a moment.
3. Click **Stop** while you hold them, or keep holding until recording ends by itself, five seconds after it began.

PadForge keeps what you held last. If you let go of two buttons one after the other, only the second one stays in the trigger. With a stick or a trigger of an assigned device in the combination, hold the buttons until recording has ended. Otherwise only the stick or trigger stays. Look at the inputs under **When** and record again if one is missing.

**Record** catches buttons, keys, D-pads, sticks, triggers, analog keys and spoken phrases. Everything else comes from [the list](#gesture-triggers).

A new recording replaces the old trigger. Only gestures that you picked from the list stay. If you press nothing, the old trigger stays as it was.

### Trigger input types

| Input | When it counts |
|---|---|
| Button, key or mouse button | While it is down. |
| D-pad direction of an assigned device | While the D-pad points there. A diagonal is a direction of its own, and only **Record** gives you one. |
| D-pad direction of the **Virtual Controller** | Like a button. It counts on a diagonal too. |
| Stick, trigger, pedal or slider of an assigned device | Past its **Deadzone**, as the settings below say. |
| Key of an [analog keyboard](../features/analog-keyboards.md) | Past its **Deadzone**. Two macros on one key can be a light press and a full one. |
| **Left Stick Ring**, **Right Stick Ring**, ring of a touchpad | While the stick or the finger is farther out than the **Deadzone**, to any side. |
| Gyro axis | While the controller turns faster than 30 degrees a second. |
| Control of a [MIDI device](../features/midi-input.md) | From 64 of 127. |

A **Deadzone** goes from 1 to 100% and is 50% unless you change it. An axis has three more settings:

| Setting | Meaning |
|---|---|
| **Invert** | With **Half**, picks the other side of the stick. Without it, turns the axis around, so a trigger counts while it is not pulled. |
| **Half** | Measures one side of a stick from its center. Turned off, the whole travel counts, which suits triggers. |
| **Bidirectional** | Needs **Half**. Counts a push to either side, and **Invert** has no effect then. |

**Record** sets them for you. A stick gets **Half**, and **Invert** for one of its two sides. A trigger gets neither. An axis that you pick from the list gets the same, but without **Invert**. Turn that on if a stick should count toward its other side. Leave **Half** on for a stick. It rests in the middle of its whole travel, so without **Half** it can count before you push it. A pedal from the list counts from the end where it is when you pick it, so keep your foot off it then. A mouse wheel from the list gets **Half** too and counts at one notch away from you, or toward you with **Invert**.

### Axis threshold

For an axis of the **Virtual Controller**, two rows appear under **More**:

- **Threshold**: 1 to 100%, 50% in a new macro.
- **Direction**: **Any**, **Positive** or **Negative**. **Record** sets it to the way you pushed.

A stick is measured from its center, so 10% is a light push and 90% is almost all the way. **Any** takes a push to either side. A trigger is measured from its rest, whatever the direction says. The two rows hold for every axis of the trigger.

### Gesture triggers

**Add from List** adds an input without recording it. The list is grouped by device and has everything that can fire a macro:

- buttons, the four directions of a D-pad, sticks, triggers and stick rings
- every other axis and slider of a device, such as the throttle and the rudder of a flight stick
- touchpad clicks, fingers, their pressure and rings, and gestures
- gyro axes and touch sensors
- mouse gestures
- cells of menus that are turned on, listed as Menu 1 Cell 3, for example
- [NFC tags](../features/nfc-tags.md), [spoken phrases](../features/voice-macros.md) and words from [Twitch Chat](../features/twitch-chat.md)
- analog keys, and the notes and controls of a MIDI device
- the gears, pedals and other values that a racing game sends as [Game Telemetry](../features/game-telemetry.md#the-game-telemetry-row)
- **IR Offscreen**, which is on while a Wii Remote does not see the sensor bar

A gesture is in the list once you have turned it on:

- For a touchpad, open **Motion & Touch** and turn on [the gestures you want](../features/touchpad.md#gesture-detection).
- For a mouse, turn on [mouse gestures](../features/controller-slots.md#mouse-gestures) and check the buttons that you want to flick with. Each button gives five gestures: left, right, up, down, and a click without a flick.

A swipe, a tap, a mouse gesture, a tag and a spoken phrase are short presses of a tenth to a fifth of a second. That is less than the usual **Hold Time** of **On Long Press**, and **While Held** runs for that moment only. Use **On Press** with them, or **Toggle** for steps that last. The **Cooldown** on a gesture's card sets how long the gesture lasts.

### Menu cells as triggers

A cell of a [menu](menus.md#macro-cells) can fire a macro. Open the cell, set its **Action** to **Macro** and pick the macro by name. The macro then fires from the cell as well as from its own trigger, and it needs no trigger of its own. The fire mode counts for the cell as it does for a button: a **While Held** macro runs for as long as the cell is held. When you rename the macro, the cell follows.

### Shake as a trigger

**Motion Shake** is a source for [mappings](../features/mappings.md) and is missing from the trigger list. Map the shake to a button of the virtual controller, set the macro's **Source** to **Virtual Controller** and record that button by shaking the controller.

## Custom Expression trigger mode

Set **Fire** to **Custom Expression** when a combination is not enough: one button but not another, a stick past a point, or a value from a racing game. The macro fires when your formula becomes true.

![The editor of a Custom Expression trigger. Trigger Formula holds a && !b, with the chips to insert and the starter recipes under it. The variable a is the left shoulder button of a DualSense, and b is the right one.](../images/macros-expression.webp)

### Variables

**+ Add Variable** adds a row. The first variable is `a`, the next one `b`, and so on to `z`. A macro takes 32 of them, and the last six are `s[26]` to `s[31]`. When you delete one, the variables after it move up a letter, so check the formula again.

| Source | What the variable is |
|---|---|
| **Assigned Devices** | A button, key or D-pad direction of an assigned device: 1 while it is down, else 0. Or one of its six stick and trigger axes: a trigger goes from 0 to 1, and a stick from 0 to 1 with 0.5 at rest. |
| **Virtual Controller** | The same for what the virtual controller sends. |
| **Game Telemetry** | A value that a racing game sends over the network, in its own unit. See [Game Telemetry](../features/game-telemetry.md). |
| **Device Connection** | 1 while the device you pick is connected, else 0. |

For the first two, click **Record** in the row and use the input. For the other two, pick from the list. **Clear** empties a row and **Delete** removes it. A macro that asks for a device's connection also works while no controller is connected.

### Trigger Formula

Type the formula, or click the chips under **Insert**. It takes:

- numbers, variables, `true`, `false` and `pi`
- `+`, `-`, `*`, `/` and `%` (the remainder)
- `<`, `<=`, `>`, `>=`, `==` and `!=`
- `&&` (and), `||` (or), `!` (not), and `x ? y : z` (y if x is true, else z)
- brackets and the functions below

| Function | Result |
|---|---|
| `abs(x)`, `sign(x)` | The size of x without its sign, and the sign alone as -1, 0 or 1 |
| `min(a, b, ...)`, `max(a, b, ...)` | The smallest and the largest |
| `clamp(x, low, high)` | x, held between two limits |
| `floor(x)`, `ceil(x)`, `round(x)` | x rounded down, up, and to the nearest whole number |
| `sqrt(x)`, `pow(x, y)`, `hypot(x, y)` | The square root, x to the power of y, and the length of the vector x, y |
| `deadzone(x, inner, outer)` | 0 up to inner, 1 from outer on, and an even rise between, with the sign of x |
| `lerp(a, b, t)` | The point between a and b at t |
| `sin(x)`, `cos(x)`, `tan(x)`, `atan2(y, x)` | Angles in radians |

A division by zero gives 0. An empty formula, or one that PadForge cannot read, never fires. A line under the formula says what is wrong with it.

### Starter recipes

A recipe replaces the formula.

| Recipe | Formula | True while |
|---|---|---|
| **a alone** | `a` | a is down |
| **a and b** | `a && b` | both are down |
| **a or b** | `a || b` | one of them is down |
| **a but not b** | `a && !b` | a is down and b is not |
| **Axis past 50%** | `abs(a - 0.5) > 0.25` | a stick is past half way to either side |

The other recipes come from the formula field of [mappings](../features/mappings.md). **Threshold Gate** and **Both Pressed** are the ones that suit a trigger.

### How it fires

The macro fires once when the result rises to 0.5 or more, and again only after the result has been below 0.5. To let the steps go on for as long as the formula is true, set the repeat **Mode** to **Until Release**.

A stick rests at 0.5, so the formula `a` with a stick is true before you touch it. Measure from the center with `abs(a - 0.5)`.

## Fire modes

**Fire** says what has to happen with the trigger. One run through the steps is called a round here.

| Mode | When the steps run |
|---|---|
| **On Press** | Once, when the trigger goes down. A new macro starts with this one. |
| **On Single Press** | Once, when no second press follows within the **Press Window**. The steps start after that time has passed. |
| **On Release** | Once, when the trigger is let go. |
| **While Held** | Over and over while the trigger is held. |
| **On Long Press** | Once, when the trigger has been held for the **Hold Time**. |
| **On Short Press** | Once, at the release, if the trigger was held for less than the **Hold Time**. |
| **On Double Press** | On the second of two presses within the **Press Window**. |
| **On Triple Press** | On the third of three presses, each within the **Press Window** of the one before. |
| **Toggle** | One press starts them, and the next one stops them. They repeat at the **Interval** in between. With a [**Combo Break**](#combo-break), the next press goes on behind the break, and the press after the last part stops them. |
| **Turbo** | Over and over at the **Interval** while the trigger is held. |
| **Always** | Over and over with no trigger, as long as the Pi has a virtual controller in use. |
| **Custom Expression** | Once, when [your formula](#custom-expression-trigger-mode) becomes true. |

| Setting | Modes | Range |
|---|---|---|
| **Hold Time** | **On Long Press**, **On Short Press** | 50 to 10,000 ms, 500 in a new macro |
| **Press Window** | **On Single Press**, **On Double Press**, **On Triple Press** | 50 to 5,000 ms, 442 in a new macro |
| **Interval** | **Toggle**, **Turbo** | 0 ms or more, 100 in a new macro, counted from the end of one round to the start of the next |

Several macros can share one button:

- With **On Short Press** on one and **On Long Press** on another, a tap and a hold do different things.
- With **On Single Press**, **On Double Press** and **On Triple Press**, one button has three jobs. A triple press runs the **On Double Press** macro too, at its second press.
- An **On Long Press** macro with the same trigger and the same layer can join those three. The single press then waits until you let go, and a press that has become a long one no longer counts as a single one.

**While Held** starts the next round about a thousandth of a second after one is done, which a game hardly notices. For rapid fire, end the steps with a **Delay** or use **Turbo**.

## Layer

On a virtual controller with [shift layers](shift-layers.md), **Layer** under **More** ties the macro to one of them. The list of macros then shows **Layer** at the end of its line.

| Choice | When the trigger counts |
|---|---|
| **Any Layer** | Always. A new macro starts with this one. |
| **Base** | While no layer is engaged, and under a layer that lets Base through. |
| A layer's name | While that layer is engaged. |

When the layer closes, the trigger counts as released. An **Always** macro starts only while its layer is engaged, and it ends when the layer closes. A round that has an end is finished first.

## Actions

The steps run from top to bottom. Each one begins when the one before it is done, except for the [continuous ones](#how-actions-run-together). PadForge works on them each time it [reads your controllers](../features/settings.md#polling-rate), 1,000 times a second on a Raspberry Pi 400.

### The action-type picker

**Add Action** adds a **Button Press** and opens it. Choose another kind under **Type**:

![The list of step kinds on an open step. It shows the group Virtual Buttons with its four kinds, and the group Virtual Axes & Wheel begins below.](../images/macros-types.webp)

| Group | Kinds |
|---|---|
| **Virtual Buttons** | Button Press, Button Release, Toggle Button, Repeat Button While Held |
| **Virtual Axes & Wheel** | Set Axis, Hold Axis, Axis Add (Relative), Scale Axis, Set Axis (Latched), Release Axis Latches, Toggle Axis, Repeat Axis While Held, Toggle Wheel Scroll |
| **Keyboard & Text** | Key Press, Key Release, Toggle Key, Repeat Key While Held, Text Block |
| **Mouse** | Mouse Move, Mouse Button Press, Mouse Button Release, Toggle Mouse Button, Mouse Scroll, Mouse Wheel Tick, Nudge Cursor, Center Mouse Steering |
| **Timing & Flow** | Delay, Combo Break, Cycle Tap List |
| **Rumble** | Rumble, Stop Rumble, Rumble Trigger Override, Stop Trigger Vibration, Adaptive Trigger Effect, Stop Adaptive Trigger Effect |
| **Lightbar & LEDs** | Set Lightbar Color, Clear Lightbar Override, Set Lightbar Mode, Cycle Lightbar Modes, Set Guide LED Brightness, Set Chroma Color, Set Key Colors, Clear Key Colors, Show Dreamcast Screen, Show Keyboard Screen, Keyboard Screen Mode, Stopwatch, Pan Keyboard Screen Picture |
| **Sound & Volume** | Play Sound, Stop Sounds, Raise Headphone Volume, Lower Headphone Volume |
| **Motion & Pointer** | Set Gyro Engaged, Gyro Recenter |
| **Layers & Overlays** | Switch Layer, Open Menu, Toggle Touchpad Overlay, Toggle Screen Overlay, Toggle Crosshair, Toggle Magnifier, Magnifier (While Held), Toggle Touch Controller, Show Touch Controller Pad, Touch Controller (While Held) |
| **System & Apps** | Profile Shortcut, Problem Recording, Voice Listen (While Held), Disconnect Controller |

One step is open at a time. Click the head of a step to open it. Drag a step by its head to move it, or press Alt with the up or down arrow key. Every step has **Remove**, and the open one has **Duplicate** too.

### Button Press / Button Release

**Button Press** presses buttons of the virtual controller. Check one or more. They go down together and stay down for the **Duration**, 50 ms unless you change it.

The names follow the type of the virtual controller: A and B on Xbox, Cross and Circle on PlayStation, the pad's own names on Nintendo, and numbers on [Extended](#extended-custom-button-support).

**Button Release** takes the checked buttons away from what the virtual controller sends, even while your finger is on them. It lasts for one reading, about a thousandth of a second.

### Toggle Button / Toggle Key

Each fire turns the buttons or keys on or off. They stay down after you let go, until the next fire or until you turn the macro off. With **Pulse While Latched** they are tapped at the **Interval** instead of held.

### Repeat Button While Held

Taps the checked buttons while the trigger is held. **Interval** is the time from one tap to the next, 10 to 1,000 ms, 100 in a new step. The button is down for half of it. The rate can follow [how hard you press](#pressure-scaled-rate).

### Set Axis

Pushes a stick or trigger of the virtual controller for a single reading, about a thousandth of a second. That is too short for a push in a game. Use **Hold Axis** for one.

All axis steps have the same two settings:

- **Axis**: Left Stick X, Left Stick Y, Right Stick X, Right Stick Y, Left Trigger or Right Trigger. A new step has none, so pick one.
- **Value**: -100 to 100% of the full push for a stick, 0 to 100% for a trigger. A new step has 0.

### Hold Axis

Holds the axis at the value for the **Duration**, 50 ms in a new step. To hold it for as long as the trigger, set the repeat **Mode** to **Until Release** and its **Delay** to 0.

### Axis Add (Relative)

Adds the value to what the stick or trigger sends, for the **Duration**. A negative value takes away.

### Scale Axis

Weakens or strengthens what the axis sends for the **Duration**. A value of -50% halves it, 50% adds half again, and -100% brings it to rest. It never goes past full.

### Set Axis (Latched)

Holds the axis at the value after the macro has ended. The value stays until **Release Axis Latches**, until another latched step of the same macro sets that axis, or until you turn the macro off. With a **Combo Break** between them, three latched steps are a throttle in three presses: walk, jog, run.

The value does not last in a macro that runs after you have let go of the button. That is every macro with **On Short Press**, and one with **On Single Press** after a tap. There it ends with the steps.

### Release Axis Latches

Lets go of the axis you pick, or of **All Axes**, in every macro of this virtual controller. Toggled axes are let go too.

### Toggle Axis

One fire holds the axis at the value, and the next one lets it go. **Pulse While Latched** is here too.

### Repeat Axis While Held

Pushes the axis to the value and lets it back at the **Interval** while the trigger is held.

### Yield to Physical Input

**Hold Axis**, **Set Axis (Latched)**, **Toggle Axis** and **Repeat Axis While Held** have this switch. Turned on, the step lets go of the axis once you push it yourself past an eighth of its way, and stays away until the step starts anew.

### Button pressure

On the two DualShock 3 presets the axis steps offer ten more axes, one for the pressure of each face button, L1, R1 and each D-pad direction. A **Value** above 0 presses the button that hard, and 0 lets it go. Other presets do not list them.

### Pressure-Scaled Rate

Every step with an **Interval** has this switch. Turned on, the taps come faster the harder you press.

- **Slow Interval**: the time between taps at a light press, 10 to 2,000 ms, 500 in a new step. It is never shorter than the **Interval**, which is the time at a full press.
- **Rate Curve**: **Linear**, **Aggressive**, **Relaxed**, **Wide** or **Extra Wide**.
- **Ramp Start** and **Ramp End**: the part of the press over which the rate rises, 0 to 99% and 1 to 100%. A new step uses all of it.
- **Device** and **Axis**: what PadForge measures. **Record** takes the next axis that you move.

#### Which way is "harder"

A digital button has no pressure, so the rate follows an axis. What counts as a full press depends on how the macro's trigger reads that axis:

| The axis | A full press is |
|---|---|
| Trigger input with **Half** | All the way from the center to that side |
| Trigger input with **Half** and **Invert** | All the way from the center to the other side |
| Trigger input with **Half** and **Bidirectional** | All the way to either side |
| Trigger input without **Half** | The far end of the travel, or the near end with **Invert** |
| Stick of the **Virtual Controller** with **Positive** or **Negative** | All the way from the center to that side |
| Stick of the **Virtual Controller** with **Any**, and every trigger of it | The far end of the travel |
| An axis that is not part of the trigger | The far end of the travel |

### Key Press / Key Release

**Key Press** presses keys on your computer. **Key Combo** holds the keys in order, each in braces, such as `{Control}{Alt}{Delete}`. The list under it adds a key, and **Clear** empties the combination. The keys go down in that order, stay down for the **Duration**, 50 ms unless you change it, and come up in reverse. **Key Release** lets go of keys at once.

### Repeat Key While Held

Taps the keys while the trigger is held, the first time at once. **Interval** is 10 to 1,000 ms, 100 in a new step.

### Text Block

Types the text on your computer.

- **Text**: a line break presses Enter and a tab presses Tab.
- **Delay Between Letters**: 0 to 1,000 ms, 0 in a new step. Raise it when a program drops letters.

The text goes out as keys of the [layout you chose](#keys-text-and-mouse-steps). A character without a key there is left out, and so is every emoji. Caps Lock on your computer does not change the text. When the macro is cut short in the middle of the text, the next round begins with the first letter.

### Mouse Move

Moves the pointer while the macro runs.

- **Source Axis**: the stick or trigger that moves it. A new step has none.
- **Sensitivity**: 1 to 100, 10 in a new step.
- **Invert Axis**: turns the direction around.

An X axis moves the pointer sideways and a Y axis up and down, so use two steps for a stick.

A **Sensitivity** of 1 moves the pointer by up to 1,000 mouse steps a second, and the 10 of a new step by up to 10,000. Begin with 1 or 2. The speed is the same at every polling rate.

### Mouse Scroll

The same for the wheel, where each unit is a whole wheel step. Even a **Sensitivity** of 1 turns the wheel by up to 1,000 steps a second. For calm scrolling use a **Mouse Wheel Tick** with the **Turbo** fire mode.

### Mouse Button Press / Mouse Button Release

Pick the button under **Buttons**: **Left**, **Right**, **Middle**, **X1 (Back)** or **X2 (Forward)**. A new step has **Left**. The button stays down for the **Duration**, 50 ms unless you change it. **Mouse Button Release** lets go of it at once.

### Toggle Mouse Button

Holds the mouse button until the next fire. **Pulse While Latched** clicks it at the **Interval** instead.

### Mouse Wheel Tick

Turns the wheel once per fire. **Value** is the number of wheel steps, positive for up and negative for down. The 0 of a new step turns it one step up. **Scroll Horizontal** turns it sideways, and a positive value goes right then.

### Toggle Wheel Scroll

Turns the wheel by the **Value** at each **Interval** until the next fire.

### Nudge Cursor

Moves the pointer once per fire by **Horizontal Offset** and **Vertical Offset**, both 0 in a new step. Positive values go right and down. It is a relative mouse movement, so the pointer speed of your computer decides how many pixels it is.

### Center Mouse Steering

Puts every **Mouse Travel** input of this virtual controller back to its center. See [Mouse Steering](../features/mouse-steering.md).

### Delay

Waits for the **Duration**, 0 ms or more, 50 in a new step.

### Combo Break

The macro stops here and goes on with the next step at the next press. A held trigger has to be let go first. With several breaks you press through a combination one part at a time.

Each part belongs to its own press. A step that lasts, such as **Mouse Move**, ends with its part. A macro that repeats repeats the part that the last press went on with.

### Cycle Tap List

Each fire sends the next entry of **Steps**. With **Wrap**, which a new step has turned on, the list begins again after the last entry. Without it, nothing more is sent.

Entries are separated by commas, and the parts of one entry are joined by `+`:

| Part | Sends |
|---|---|
| `K:65` | The key with that Windows key number. 65 is A. |
| `M:0` | A mouse button: 0 left, 1 right, 2 middle, 3 back, 4 forward |
| `W:1`, `W:-1` | One wheel step up or down. `W:3` is three steps. |
| `H:1`, `H:-1` | One wheel step right or left |
| `B:4096` | A button of the virtual controller. A is 4096, B is 8192, X is 16384 and Y is 32768. |
| `A:1:32767` | An axis of the virtual controller and its value. The axes are 1 Left Stick X, 2 Left Stick Y, 3 Right Stick X, 4 Right Stick Y, 5 Left Trigger and 6 Right Trigger. A stick goes from -32767 to 32767, a trigger from 0 to 32767. |

`K:49,K:50,K:51` sends 1, 2 and 3 in turn. A button or an axis is held for 50 ms. On an Extended or Nintendo virtual controller the parts with `B` and `A` do nothing.

### Rumble

Runs the rumble motors of the controllers assigned to this virtual controller. When a game rumbles at the same time, the stronger of the two drives each motor.

- **Hold**: **Reactive (Fade)** runs at full strength for the **Hold Time**, 0 to 5,000 ms and 100 in a new step, then fades over **Fade**, 0 to 5,000 ms and 200 in a new step. **Sticky (Hold)** runs until **Stop Rumble**.
- **Left Motor** and **Right Motor**: 0 to 100%, 100% in a new step.

### Stop Rumble

Ends the rumble that a macro started.

### Rumble Trigger Override

The same settings for the motors in the triggers: impulse triggers of an Xbox controller and trigger vibration of a DualSense.

### Stop Trigger Vibration

Ends what **Rumble Trigger Override** started.

### Adaptive Trigger Effect

Puts an effect on the triggers of every DualSense, DualSense Edge and Flydigi Apex that is assigned to this virtual controller. A Steam Controller of 2026 plays it in its grips.

- **Trigger**: **Right (R2)**, **Left (L2)** or **Both (L2 and R2)**. A new step has the right one.
- **Effect**: one from the table. A new step has **Feedback**. The settings of the effect stand under it.
- **Holds**: **While the Macro’s Trigger Is Held**, which a new step has, **For a Set Time** with a **Time** of 1 to 60,000 ms (500 in a new step), or **Until Stopped**. A macro that runs at the release needs one of the last two.

| Effect | Settings, their range and what a new effect starts with |
|---|---|
| **Off** | none |
| **Feedback** | **Start Zone** 0 to 9 (3), **Strength** 1 to 8 (6) |
| **Weapon** | **Start Zone** 2 to 7 (3), **End Zone** 3 to 8 (6), **Strength** 1 to 8 (8) |
| **Vibration** | **Start Zone** 0 to 9 (0), **Strength** 1 to 8 (8), **Frequency (Hz)** 1 to 255 (30) |
| **Bow** | **Start Zone** 0 to 7 (1), **End Zone** 1 to 8 (6), **Strength** 1 to 8 (6), **Snap Strength** 1 to 8 (8) |
| **Galloping** | **Start Zone** 0 to 8 (0), **End Zone** 1 to 9 (9), **First Foot** 0 to 6 (2), **Second Foot** 1 to 7 (5), **Frequency (Hz)** 1 to 255 (8) |
| **Machine** | **Start Zone** 0 to 8 (1), **End Zone** 1 to 9 (9), **Strength A** 0 to 7 (2), **Strength B** 0 to 7 (6), **Frequency (Hz)** 1 to 255 (10), **Period (Tenths of a Second)** 0 to 255 (4) |
| **Slope Feedback** | **Start Zone** 0 to 8 (0), **End Zone** 1 to 9 (9), **Start Strength** 1 to 8 (1), **End Strength** 1 to 8 (8) |
| **Multiple-Position Feedback** | A strength for each of ten zones, 0 to 8 |
| **Multiple-Position Vibration** | **Frequency (Hz)** 1 to 255 (20) and a strength for each of ten zones, 0 to 8 |
| **GameCube**, **Very Soft**, **Soft**, **Medium**, **Hard**, **Very Hard**, **Hardest**, **Rigid**, **Choppy**, **Vibrating Pulse** | none |

An effect whose **End Zone** is not past its **Start Zone** plays nothing. The same goes for a **Second Foot** that is not past the **First Foot**. A line under the step says so.

An effect that a game sends comes first. When the step's effect ends, the trigger goes back to your setting on the card [Adaptive Triggers](../features/adaptive-triggers.md). That page also describes how the effects feel.

### Stop Adaptive Trigger Effect

Ends the effects that macros of this virtual controller hold on the **Trigger** you pick, the right one in a new step.

### Set Lightbar Color

Colors the light of every controller assigned to this virtual controller. Keyboards, mice and other devices whose lights PadForge controls show the color too. A color that a game sends [comes first](../features/lighting.md#priority-chain).

- **Hold**: **Reactive (Fade)** shows the color for the **Hold Time**, 0 to 5,000 ms and 0 in a new step, then fades it to black over **Fade**, 0 to 5,000 ms and 600 in a new step. After that your own lighting is back. **Sticky (Hold)** keeps one fixed color until **Clear Lightbar Override**.
- **Color**, for **Reactive (Fade)** alone: **Fixed**, **Random Hue** or **Palette Step**, which takes the next color of the **Palette** at each fire. **Add Color** fills the palette. An empty one uses the palette of the **Lighting** card.

### Clear Lightbar Override

Gives the light back to the mode that you set under **Lighting**.

### Set Lightbar Mode

Changes the **Mode** of the light to one of 17, **Static Color** in a new step. It changes the setting itself, so the mode stays. [Lighting](../features/lighting.md#lightbar-base-modes) describes the modes.

### Cycle Lightbar Modes

Each fire goes to the next of the checked modes and begins again after the last one.

### Set Guide LED Brightness

Sets the brightness of the Guide or HOME light. **Guide LED Brightness** goes from 0 to 100% and is 100% in a new step. Three kinds of controllers take it:

- Microsoft's Xbox One, Elite and Series controllers on a USB cable. All of them share one brightness.
- the Steam Controller of 2015
- Nintendo Switch controllers with a HOME light: the Pro Controller, the right Joy-Con, a pair of Joy-Cons and the charging grip

The brightness is not saved. To keep one, set it on the [Lighting](../features/lighting.md#guide-button-led) card.

### Set Chroma Color

Gives the Razer devices assigned to this virtual controller one color for the **Duration**, 50 ms in a new step. For a color that lasts while you hold the trigger, use the **While Held** fire mode. The Pi needs no Razer Synapse for this. [Set Chroma Color](../features/peripherals.md#set-chroma-color) says which devices take it.

### Set Key Colors

Colors keys and lights of the keyboards and mice assigned to this virtual controller. Each of them needs [**Control This Device’s Lighting**](../features/peripherals.md#taking-over-a-devices-lighting) turned on.

- **Keys**: **Every Light**, or keys that you pick on the picture. **All Keys**, **Number Row**, **F Keys**, **Number Pad**, **Arrow Keys** and **WASD** pick a group. With **Select by Pressing Keys** turned on, press the keys on a keyboard at the Pi or on the one of the computer that shows the page. Click the button again when you are done. With no key picked, nothing lights up.
- **Style**: **Steady**, **Fade Out** or **Countdown**. In a countdown the keys go out one by one, and the one you picked last goes first.
- **Holds**, for **Steady** alone: **For a Set Time**, **While the Macro’s Trigger Is Held** or **Until Cleared**.
- **Time**: 1 to 600,000 ms, 3,000 in a new step. **Fade Out** and **Countdown** always run for this time.
- **Other Lights**: **Keep Their Colors**, **Off** or **One Color**, which you pick below it.

### Clear Key Colors

Ends key colors that macros of this virtual controller hold. With keys picked, it ends only the colors that light one of them. With none picked, it ends all.

### Show Dreamcast Screen

Shows pictures on the memory unit in a Dreamcast controller on a [Bliss-Box](../features/bliss-box.md#dreamcast-screen) adapter. [**Read Bliss-Box Adapters**](../features/bliss-box.md#turning-it-on) has to be turned on, and the controller assigned to this virtual controller.

- **Pictures**: up to eight. PadForge turns each one into 48 by 32 black and white pixels. **Add Picture…** takes BMP, PNG, `.lcd` and `.vms` files from the computer that your browser runs on. Click a picture to take it out.
- **Frame Time**: how long each picture stays, 1,000 to 600,000 ms, 1,000 in a new step.
- **Repeat Count**: 1 to 1,000, 1 in a new step. After the last round the unit shows its own setting again.

The adapter stores every picture in a memory that [wears out](../features/bliss-box.md#macros), so do not let such a macro run without end.

### Show Keyboard Screen

Shows pictures on the [screen of a keyboard](../features/keyboard-screens.md) or on a [screen overlay](../features/screen-overlay.md). For a keyboard, turn on [**Drive Keyboard Screens**](../features/keyboard-screens.md#turning-it-on) and assign the screen's row to this virtual controller. A screen overlay takes the step from any virtual controller.

- **Screen**: **Monochrome Screen** (160 by 43), **Color Screen** (320 by 240) or **Screen Overlay**, whose pictures can be up to 800 pixels on the longer side. Pick it before you add pictures, because each picture is fitted to it as you add it.
- **Overlay**, for a screen overlay: **Every Overlay** or one of the eight.
- **Pictures**: up to eight PNG, JPG, BMP or GIF files.
- **Frame Time**: 100 to 600,000 ms, 1,000 in a new step.
- **Repeat Count**: 0 to 1,000, 1 in a new step. With 0, the pictures stay until another step for that screen.

### Keyboard Screen Mode

Changes for good what the screen shows. Pick it under **Show**: **Off**, **Profile Name**, **Profile Number**, **Profile Picture**, **Clock**, **Play Time**, **Chosen Picture**, **Stopwatch**, **Lightbar Color** or **Offline Devices**. A new step has **Lightbar Color**. **Screen** and **Overlay** are the same as above.

### Stopwatch

**Action** is **Start or Pause Stopwatch**, which a new step has, or **Reset Stopwatch**. All screens share one stopwatch.

### Pan Keyboard Screen Picture

Moves a **Chosen Picture** that is larger than the screen. On a screen overlay, its **Zoom** has to be above 100%. **Direction** is **Left**, **Right**, **Up** or **Down**, **Right** in a new step. **Step** is 1 to 2,048 pixels, 16 in a new step. With **Every Overlay** under **Overlay**, the pictures on keyboards move too. An overlay that you pick by number moves alone.

### Play Sound / Stop Sounds

**Play Sound** plays a sound file:

- **Sound File**: **Browse…** takes a file from the computer that your browser runs on and copies it to the Pi. It takes `.wav`, `.mp3`, `.m4a`, `.aac`, `.wma`, `.flac`, `.ogg` and sound packages (`.pfsounds`). Once a package is installed, **Browse…** opens the list of its sounds first. **Preview** plays the sound.
- **Volume**: 0 to 100%, 100% in a new step. It counts on top of the controller's own volume.
- **Loop Until Stopped**: repeats the sound until **Stop Sounds**.

In a **While Held** or a **Turbo** macro the loop ends when you let go of the button, and in a **Toggle** macro at the second press. With **On Press**, set the repeat **Mode** to **Until Release** to end it that way. A loop also ends when you turn its macro off, delete it or give it another fire mode, with [**Stop All Sounds**](../features/controller-audio.md#test-stop-and-reset), with a change of profile, and once no virtual controller is left.

Play a sound without the loop from **On Press**. A **While Held** macro would start it again in every round, over the sounds that still play.

The sound plays on every assigned controller that can play one. A controller with haptics in place of a speaker, such as a Switch controller, plays it as a tone. When no assigned controller can play sound, it comes from the Pi's own sound output. A sound runs for up to 5 minutes and 49 seconds. See [Macro sounds](../features/controller-audio.md#macro-sounds).

**Stop Sounds** ends every macro sound of this virtual controller.

### Raise Headphone Volume / Lower Headphone Volume

Moves the headphone volume by 10 points per fire, from 0 to 100, on every controller assigned to this virtual controller. It is the same value as **Headphone Volume** on the controller's page.

### Set Gyro Engaged

Turns gyro aiming on or off. **Mode** is **Toggle**, which a new step has, **On** or **Off**.

The step works beside the [**Aim Engage Button**](gyro.md#aim-engage-button), and either of the two can turn the gyro on. Without such a button the gyro is on until this step first runs, and from then on the step decides, so **Toggle** turns it off first. The other [gates of the gyro](gyro.md#engage-gates) still count. A change of profile turns off what the step has turned on. Without an **Aim Engage Button** it turns the gyro on again, and so does a restart. The same happens once no macro with this step is turned on.

### Gyro Recenter

Starts the gyro anew. The way you hold the controller now becomes the center of **Motion Lean**, **Gyro Lean** and **Gyro Tilt**. What **Motion Pitch**, **Motion Yaw** and **Motion Roll** have turned goes back to level.

### Switch Layer

Turns on the **Shift Layer** you pick. The layer stays until another switch, a layer button of the kinds Latch or Cycle, or a change of profile. **Base** ends the layers that a step, a latch, a queue or a toggle has turned on. A layer whose button you still hold comes back. A step whose layer was deleted does nothing. See [Shift Layers](shift-layers.md#multi-activator-resolution).

### Open Menu

Opens the **Menu** you pick on the display, as if its **Opens With** had been pressed. A menu of this virtual controller that was open closes, and the new one closes [by its own settings](menus.md#open-menu). When the menu is open already, it stays open. Nothing happens when the menu is turned off, belongs to a layer that is not on, or has no assigned controller that can steer it.

### Toggle Touchpad Overlay

Shows or hides the [touchpad overlay](../features/overlays.md#touchpad-overlay).

This step and the seven after it act on the [display at the Pi](../features/the-display.md), never on the screen of the computer at the USB cable. [Where they show](../features/overlays.md#where-they-show) says which of them need the picture of a PC.

### Toggle Screen Overlay

Shows or hides the [screen overlay](../features/screen-overlay.md) you pick, one of eight, or **Every Overlay**. When any of them is on, **Every Overlay** turns all of them off. When none is on, it turns all of them on.

### Toggle Crosshair

Shows or hides the [crosshair](../features/crosshair.md) you pick, one of ten, or **Every Crosshair**, by the same rule.

### Toggle Magnifier

Turns the [magnifier](../features/magnifier.md) on or off.

### Magnifier (While Held)

Magnifies for as long as the macro runs, and stops a tenth of a second after you let go. Use the **While Held** fire mode. When the magnifier is turned on, it stays.

### Toggle Touch Controller

Turns the [touch controller](../features/touch-controller.md) on or off.

### Show Touch Controller Pad

Shows another pad of the touch controller: **Pad by Name**, **Next Pad**, which a new step has, or **Previous Pad**. It turns the touch controller on as well. A name that no pad has changes nothing.

### Touch Controller (While Held)

Shows the pad for as long as the macro runs, even while the touch controller is turned off. Use the **While Held** fire mode.

### Profile Shortcut

Does what a [shortcut on the Profiles page](profiles.md#controller-shortcuts) does. A macro belongs to its profile, so the next profile needs a macro of its own to lead back.

- **Specific Profile** loads the profile that you name. Capital letters do not matter. A name that no profile has does nothing, and neither does Default.
- **Next Profile** and **Previous Profile** go round through all profiles, Default included.
- **Turn Virtual Controllers On or Off** turns all of them off, and the next time on again.

### Problem Recording

Drives the [Problem Recorder](../features/problem-recorder.md): **Start or Stop Recording**, which a new step has, **Mark the Recording** or **Save the Last 60 Seconds**. The last one needs **Keep the Last 60 Seconds** turned on.

### Voice Listen (While Held)

Push to talk for [voice macros](../features/voice-macros.md#settings). Set **Listening** there to **Push to Talk**. PadForge then listens while this step runs and stops a tenth of a second after you let go. With **Always**, the step changes nothing.

### Disconnect Controller

Ends the Bluetooth link of a controller, so that it can go to sleep.

| Target | What it disconnects |
|---|---|
| **Triggering Device** | The device that the trigger names. A new step has this one. It needs an input with a device of its own, not one from **(Any Device)**. |
| **Specific Device** | The one that you pick under **Device** |
| **All Devices on This Slot** | Every Bluetooth device assigned to this virtual controller |
| **All Bluetooth Devices** | Every Bluetooth device of the Pi |

A controller on a cable stays. A pair of Joy-Con 2 turns off together.

### Axis source for continuous actions

**Mouse Move** and **Mouse Scroll** have a choice **Axis From**:

- **Virtual Controller**, which a new step has, is what the virtual controller sends, after your dead zones and curves.
- **Assigned Devices** is one axis of one device, before them. The pointer then moves sideways only, whichever axis you pick. A stick axis moves it both ways. A trigger moves it one way, from nothing at rest to full speed all the way down. So does a pedal, from the end where it is when you pick it. With a step from PadForge 7.0.0, the pointer can move while nobody touches the pedal. Pick the axis again then.

## Macros from a PC

A profile from PadForge on Windows brings its macros along. The Pi keeps every step, so the profile still works on the PC. These parts do not work on the Pi:

| Part of the macro | What to do on the Pi |
|---|---|
| Run Program | The Pi starts no programs. |
| System Volume, App Volume | The Pi cannot reach your computer's mixer. A **Key Press** with **Volume Up**, **Volume Down** or **Volume Mute** from the key list presses those keys. |
| Recenter Mouse, Fix Mouse Position, Limit Mouse Region, Move Mouse to Position | Use **Nudge Cursor**. A USB mouse knows no place on the screen. |
| Set Pointer Mode, Cycle Pointer Modes | Set the pointer of a Wii Remote on the controller's page. See [Wii Controllers](../devices/wii-controllers.md). |
| Show or Hide PadForge in **Profile Shortcut** | Leave it out. |
| Script Value in a formula | It reads 0, and **Source** is empty in its row. |
| Screen Color as a light mode | The light stays dark, and the step shows **Off**. Pick another mode. |
| A menu in the Keyboard style, the on-screen keyboard | Use **Text Block**. [Such a menu](menus.md#style) does not open on the Pi. |

The list **Type** leaves these kinds out. A step that came from a PC still shows its own.

## Repeat modes

**Repeat** under **More** says how often the steps run after one fire.

| Mode | What it does |
|---|---|
| **Once** | One round. A new macro starts with this one. |
| **Fixed Count** | The number of rounds that you set at **Count**, 1 in a new macro. |
| **Until Release** | Round after round until the trigger is let go. With a double or triple press, hold the last press. |
| **Until Next Press** | Round after round until you press again. That press ends the macro and does nothing else. |

**Delay** is the time between two rounds, 0 ms or more, 100 in a new macro.

**Toggle** and **Turbo** repeat by themselves and have no **Repeat** rows. **On Short Press** and **On Release** cannot use **Until Release**. **While Held** with **Once** ignores the **Delay**.

## Consume trigger buttons

**Consume Trigger Buttons (Hide from Game)** under **More** is turned on in a new macro. It keeps the game from seeing the trigger.

- With **Assigned Devices**, the mappings that read the trigger's buttons get nothing while the whole combination is held. The game still sees the first button until the last one joins. D-pad directions and gestures are not hidden, and a combination with a stick or a trigger hides nothing.
- With **Virtual Controller**, the trigger's buttons are hidden while you hold them and the macro runs. When the steps end before you let go, the game gets the buttons for the rest of the press. A stick or a trigger is not hidden.

**Always** and **Custom Expression** hide nothing. For them, **Record**, **Add from List**, **Source** and this switch do not show.

## How actions run together

These steps are continuous: **Mouse Move**, **Mouse Scroll**, **Repeat Button While Held**, **Repeat Key While Held**, **Repeat Axis While Held**, **Voice Listen (While Held)**, **Magnifier (While Held)** and **Touch Controller (While Held)**. All continuous steps of a macro run side by side for as long as the macro runs.

Every other step waits for the one before it. Toggles and **Set Axis (Latched)** take their turn and then stay on after the macro has ended.

A macro that holds continuous steps alone runs until you let go, whatever its repeat **Mode**, except for **Until Next Press**.

Macros run from the top of the list to the bottom. With the source **Virtual Controller**, a macro also hears the buttons that the macros above it press, so one macro can fire another. Where two macros set the same axis, the lower one wins. The list keeps the order in which the macros were added. To have a macro run last, duplicate it and remove the original.

## Recipes

### Right Stick as a mouse cursor

1. Add a macro and set **Fire** to **Always**.
2. Add a **Mouse Move** with the **Source Axis** Right Stick X and a **Sensitivity** of 2.
3. Add a second one with Right Stick Y.

The stick still goes to the game as well. To work the pointer with a stick all the time, a [Keyboard + Mouse](../features/virtual-controllers.md#keyboard-mouse) virtual controller is the better choice, because you can set its [speed](../features/stick-deadzones.md#mouse-and-scroll-speed) more finely.

### Bumpers as mouse clicks

1. Add a macro, record the left bumper and leave **Fire** at **On Press**.
2. Add a **Mouse Button Press** with **Left** and a **Duration** of 60000 ms.
3. Under **More**, set the repeat **Mode** to **Until Release**.
4. Do the same in a second macro with the right bumper and **Right**.

The mouse button stays down while you hold the bumper, for up to a minute at a time, so you can drag. For single clicks, leave **Duration** at 50 and **Mode** at **Once**.

### Turbo fire

1. Record the button and set **Fire** to **Turbo** with an **Interval** of 50.
2. Add a **Button Press** with the same button and a **Duration** of 30 ms.

The button goes down every 80 ms, about 12 times a second.

### Quick chat combo

1. Record a button and leave **Fire** at **On Press**.
2. Add a **Key Press** with `{T}`, or the key that opens the chat in your game.
3. Add a **Delay** of 100 ms.
4. Add a **Text Block** with your message.
5. Add a **Key Press** with `{Enter}`.

### A light press on a digital pad

This one needs a virtual controller with a DualShock 3 preset, whose buttons have pressure.

1. Record L1 and set **Fire** to **While Held**.
2. Add a **Scale Axis** with the axis **✕ Pressure**, a **Value** of -60% and a **Duration** of 1000 ms.
3. Under **More**, set the repeat **Mode** to **Until Release** and its **Delay** to 0.

While you hold L1, each press of ✕ goes out at 40 percent.

## Extended Custom button support

An Extended virtual controller can have up to 128 buttons. To change their number, open **Mappings** and set **Buttons** on the [**Extended Controller** card](../features/virtual-controllers.md#the-extended-controller-card). The row shows while **Customize** is turned on. The steps and the recorder of its macros use that number.

The buttons are called Btn 1, Btn 2 and so on. On the presets for the Steam Deck, the Steam Controllers and SInput they have the pad's own names.

## Limitations

- Macros run on the Pi alone. They cannot see which program or window your computer shows.
- On an Extended controller whose buttons have numbers, and on the presets for the Switch Pro Controller, the Steam Deck and the Steam Controller of 2015, macros cannot press the D-pad. As a trigger it works there too.
- **Record** takes six axes of a device for a trigger, those of a gamepad's sticks and triggers. Pick any other axis or slider with **Add from List**.

## What has been tried

The triggers, modes and steps on this page have run on a Raspberry Pi 400, with programs in place of the controllers, keyboards and mice. Keys, text, clicks and pointer moves have gone over USB to the Pi's own Linux alone, which stood in for a computer, and text came out right with the US, United Kingdom, French, German, Spanish and Russian layouts. The steps for the display have run with no display connected, so nobody has seen what they show. **Disconnect Controller** has not ended the link of a real controller yet.

## Related pages

- [Menus](menus.md): rings and grids on the display whose cells fire macros.
- [Shift Layers](shift-layers.md): a second set of mappings, which a macro can be tied to.
- [Button and Axis Mappings](../features/mappings.md): one input to one output, without steps.
- [Several controllers on one cable](several-controllers.md): what fits beside the keyboard and the mouse.
- [Profiles](profiles.md): where macros are saved, and how they travel.

*Last updated for PadForge Embedded 7.1.0.*
