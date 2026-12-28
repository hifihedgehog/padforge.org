# Button and Axis Mappings

*Decide which button, stick, trigger or key drives each control of a virtual controller, and how.*

![The Mappings section in its List view. Each row names a control under Games see, and the column of each connected controller holds the inputs that drive it, with their live levels](../images/mappings-list.webp)

Open a controller's page. Its first section holds the mappings. The section is called **Mappings** on an Xbox, PlayStation, Nintendo or Extended controller, **Keys & Mouse** on a Keyboard + Mouse controller and **Notes & Controls** on a MIDI controller.

Each virtual controller has one table of mappings. Every device under **Driven by** feeds that table, so one row can read a button of one controller and a key of a keyboard at the same time.

The inputs are those of the devices that are connected to the Pi. The keyboard and mouse of the computer that shows the page are not among them.

## The Mappings section

Two buttons at the top switch between two views of the same table:

- **Picture** shows the controller. Click a control, then press the input that should drive it. The bar under the picture names the control and holds its row. A stick has a row for X and one for Y, and the **Output** buttons in the bar switch between them. [2D and 3D Visualization](visualization.md) describes the picture.
- **List** shows every row at once.

**Map All** stands at the top in both views, and so do your [shift layers](#shift-layers) once you have made one. The list adds these:

| Control | What it does |
|---|---|
| **Add Layer** | Makes a shift layer |
| **Filter outputs and inputs** | Shows only the rows and inputs that match what you type |
| The funnel button | Opens **Shown in the Picker**, where you choose the devices whose inputs the source pickers offer |
| **All**, **Mouse**, **Keyboard** | On a Keyboard + Mouse controller, shows only one half of the rows |
| **More** | **Copy**, **Paste**, **Copy From…** and **Clear All**. The **More** button at the top of the page has the same four for every section. |

The first column, **Games see**, names the control. A column follows for each device that drives the controller. It has a tag for every input of that device that the row reads. The tag shows the input's name and its live level, and the mode if it is not **Direct**.

- Click a cell to record an input of that device for the row. Beside the tags this adds a source. On a tag it records that input again.
- Click anywhere else on a row to open it. One row is open at a time.
- The × at the end of a row is **Clear**.

Devices that are not connected share one narrow column when there is too little room for all. Click its head to open them. When the columns still do not fit, drag the cells sideways with a finger or use the bar under them.

On Xbox and PlayStation controllers the rows stand in groups that fold. The two stick groups start folded.

### An open row

![The row of the right trigger open in the list. Its source line shows the device, the mode Direct, the source Right Trigger and the switches Invert, Half and Bidirectional. Add Source and the live Value stand under it](../images/mappings-open-row.webp)

An open row has a line for each of its sources. All lines are alike, the first one included:

| Part | What it does |
|---|---|
| A letter | The name of the source in a [formula](#custom-formula-editor). The letters show once **Combine** is set to **Custom**. |
| **Device** | The device of the input, with a light that is lit while the device sends. A source without an input reads **Unassigned**. A device that is away is dimmed, and the source keeps its settings. |
| **Mode** | How the source is read. See [Source kinds](#source-kinds). |
| **Source** | The input itself, with **Record** and **Clear** beside the picker. A mode with keys of its own shows **Up** and **Down** or **Modifier** here instead. |
| **Invert**, **Half**, **Bidirectional** | Three switches, each with a reset. The row does not read a dimmed one from this source. See [Modifiers](#modifiers). |
| **Remove** | Takes the source off the row |

Under each line stands what the source can be tuned by: the settings of its mode, its [own options](#per-source-options) and the [shaping rows](#source-shaping).

Below the sources are **Add Source**, **Combine** once there is something to combine, and **Value**. **Value** is what the row sends right now, after the deadzones and curves of the device's cards and with the presses of macros. [SOCD cleaning](#socd-cleaning) and [Keep Controller Awake](#keep-controller-awake) act later and do not show in it.

**Clear** empties the first source of a row: its input, its device, its switches and its mode, and it puts the deadzone back to 50%. The source's other settings stay, such as **Acceleration**, and so do further sources, the combine mode and the formula. **Clear All** resets those too.

### What is shared between browsers

The mappings are the same in every open browser, and so is the choice between **Picture** and **List**. The row you opened, the control you picked and the folded groups belong to the browser in front of you.

## Three ways to bind

### 1. Record

1. Click **Record** on a source's line, a cell in the list or a control in the picture.
2. The page says what it waits for, as in *Listening for A. Press the input on your device.*
3. Press the button, or move the stick or trigger, on a device that drives this controller.

PadForge listens to every connected device of the virtual controller, and the first input wins. A click on a cell listens to that column's device alone.

| Input | When it counts |
|---|---|
| Button, key, D-pad, MIDI note | At the first press |
| Stick, trigger or another axis | When it has moved by more than a quarter of its range and stays there for about a tenth of a second |
| Mouse | At a quick movement, or at one notch of the wheel |
| Key of an [analog keyboard](analog-keyboards.md) | At half of its travel |
| MIDI control | When it has moved by more than 10 of its 127 steps |
| Touch gesture | When the finger lifts, and only for gestures that are turned on in **Motion & Touch** |

Without an input, the recording ends after 10 seconds and changes nothing. The page then says that it timed out. **Stop** ends it earlier, and so does a second click on the same control or cell. If you pick an input from the list or press **Clear** meanwhile, the recording ends and your pick stays. In the picture, a click beside the controller ends it too.

A recording also sets the switches:

- For a stick row, push the stick right on X and up on Y. It then covers both directions. A push the other way turns on **Invert**.
- A button as the first source of a stick row covers one direction: the one you clicked in the picture, or right on X and up on Y in the list. The page then shows the picture and asks for the other one. Let go of the first button before you press the second.
- A stick on a button row stores the half that you pushed, with **Half** turned on.
- A button that you record in the picture on a stick's direction joins the stick that is there already.

Some rows take one kind of input only. **Motion Gyro** waits for a controller that turns, and **Motion Accelerometer** for one that is tilted or shaken. A [pressure row](#button-pressure) takes an analog input. **Up**, **Down** and **Modifier** take inputs that are on or off. The touchpad's finger rows cannot be recorded, so use their picker.

If nothing starts, the page says why: *No device connected to record from.*

### 2. Source dropdown

The **Source** picker lists the inputs of every device that drives the controller. The group **(Any Device)** comes first, then a group for each device.

- A controller that PadForge recognizes shows the names of its buttons, such as **Left Shoulder**, **Left Stick X** and **Right Trigger**.
- A joystick, a wheel or an arcade encoder shows numbers: `Button 0`, `Axis 0`, `POV 0 Up`. So does any controller with **Force Raw Joystick Mode** turned on under its **Details** on the [Devices](devices.md) page.
- All buttons are listed, also the ones past those of a gamepad.
- A device that is away keeps its list, so you can edit its mappings without it.

The picker is the better way when you know the input's number, when recording catches the wrong input, or when the device is not at hand. **Filter outputs and inputs** and the funnel button shorten the list.

In the open picker, the movement inputs of a mouse have a **Preview** button, all but **Mouse Scroll**. Click it, and a small gauge shows how that input follows the mouse at the Pi before you pick it. See [Mouse Steering](mouse-steering.md#preview).

### 3. Map All

**Map All** walks through the rows and records one after the other. It needs the device that is picked under **Driven by** to be connected.

1. Click **Map All**.
2. The line under the picture names the control and your place in the list, as in *Map: A  (1/21)*.
3. Press the matching input. PadForge goes on to the next row after half a second.
4. To skip a row, wait 10 seconds. It keeps what it has.

What you press replaces the row's first source. **Stop** ends the walk, and so does closing the last open page of PadForge.

**Map All** leaves out the rows for a finger on a touchpad, the motion rows, the pressure rows of a DualShock 3, **Share** on an Xbox Series preset, **Mute** on a DualSense, and the back and Fn buttons of a DualSense Edge. On a Keyboard + Mouse controller it also leaves out the half that is turned off.

## Auto-mapping

When you assign a controller that PadForge recognizes, it fills in the usual layout: sticks, triggers, buttons and D-pad. On controllers with motion or a touchpad it fills those rows too. Only inputs that the device has are mapped. A Wii Remote has no sticks, so the virtual sticks stay at rest.

A second device adds its inputs to the rows and replaces nothing. A row that already reads this device or an **(Any Device)** source stays as it is. A device that you take off takes its sources with it.

When you change the controller's type, its devices are mapped again for the new type. On a Nintendo, Valve or SInput preset the buttons go by their place, so the bottom button of an Xbox pad presses B on a Switch pad. On a MIDI controller the sticks and triggers land on the first six CC rows and the buttons on the first eleven notes.

Nothing is mapped by itself on a Keyboard + Mouse controller, and nothing for a joystick, a wheel, a keyboard, a mouse or a controller in **Force Raw Joystick Mode**. Use one of the three ways above for those. A few devices are mapped although they are no gamepads:

- a port of a [Bliss-Box adapter](bliss-box.md#default-mapping)
- a [Novint Falcon](novint-falcon.md) on an Xbox or PlayStation controller
- a touchpad or drawing tablet on a PlayStation controller, where it fills the touchpad rows
- a device that has an entry of yours in the [controller database](controller-database.md)
- the [Twitch chat](twitch-chat.md#the-twitch-chat-row), by the names of its usual words

## Multiple sources per row

### Adding sources

Open a row and click **Add Source**. The new line works like the first one. A row takes as many sources as you like, from any of the controller's devices.

**Remove** deletes a source. On the first line it makes the next source the first. On a row with one source it empties the row.

### Per-source options

| Option | What it does | Range and default |
|---|---|---|
| **Mode** | How the source is read. See [Source kinds](#source-kinds). | **Direct** |
| **Invert**, **Half**, **Bidirectional**, **Flip Output** | See [Modifiers](#modifiers) | Off |
| **Axis-to-Button Deadzone** | How far the input moves before a button presses. See [Axis-to-Button Deadzone](#axis-to-button-deadzone). | 1 to 100%, 50% |
| **Acceleration** | Strengthens fast movement: the value is multiplied by 1 plus this number times the value. 0 changes nothing. It shows on sticks, triggers, other axes and the gyro's turning sources, on a touchpad finger on the scroll rows alone, and on a button or key row in **Rapid Trigger** alone. A fast turn on **Mouse X** or **Mouse Y** has no upper end. | 0 to 5, 0 |
| **Moves Relatively** | For a trackball or a spinner that reports itself as a joystick. Leave it off on sticks, triggers and pedals. See [Mouse Steering](mouse-steering.md#a-trackball-or-a-spinner). | Off |
| **Sensitivity** | Multiplies the source. Only the sources in the next table have it. | 1.0 |

| Source | Range of **Sensitivity** | What 1.0 means |
|---|---|---|
| **Gyro Pitch**, **Gyro Yaw**, **Gyro Roll**, **Gyro Horizontal (Yaw + Roll)** | 0.1 to 10 | Full at 500° a second |
| **Gyro Lean X**, **Gyro Lean Y** | 0.001 to 5 | Full at 90° of tilt |
| **Mouse Speed X**, **Mouse Speed Y** | 0.1 to 10 | Full at 16,000 counts a second |
| **IR Pointer X**, **IR Pointer Y** | 0.1 to 5 | Full where the sensor bar is about to leave the camera's view |
| **Mouse Motion X**, **Mouse Motion Y** | 0.1 to 5 | Full at 16,000 counts a second |

Sticks and triggers have no **Sensitivity** here. Bend them on the cards in **Sticks & Triggers** ([Stick Deadzones](stick-deadzones.md), [Trigger Deadzones](trigger-deadzones.md)) or with the [shaping rows](#source-shaping). **Mouse Speed** and **Mouse Travel** have more settings, which stand in [Mouse Steering](mouse-steering.md#the-settings-on-the-sources-line).

### Direction badges

A stick's axis, **Mouse X**, **Mouse Y**, **Scroll**, **Scroll Horizontal**, a MIDI CC and the [motion rows](#motion-pitch-yaw-and-roll) have two directions. Some inputs push such a row to one side only: a button, a key, a direction of the D-pad, a click or a swipe on a touchpad, a cell of a menu, a MIDI note, one step of a MIDI knob, a key of an analog keyboard, and a reading that only goes up from rest, such as the weight on a Balance Board, the squeeze of a Ring-Con or the ring of a stick. A badge beside the device's name shows which side:

- `→ +` pushes right on X and down on Y.
- `← −` pushes left on X and up on Y.

**Invert** switches between the two.

While such an input is the only source of the row, and you have not changed its **Invert**, **+ Opposite Direction** stands beside **Add Source**. It adds the same input again for the other direction. Then pick the input for the other way in the **Source** list, or record it. On **Scroll** the first source has **Invert** on from the start and scrolls up, and the added one scrolls down.

## Combine modes

**Combine** decides what a row with several sources sends. It also shows for a single source whose mode is **Incremental** or **Ramp**. A closed row shows the mode's name at its end.

| Mode | What the row sends |
|---|---|
| **Strongest** | The source that is pushed furthest. The default for sticks, triggers and other analog rows. |
| **Combined** | The sum of all sources, up to a full push |
| **Average** | The sum divided by the number of sources. Of two sticks, one alone reaches half. |
| **Either** | On while any source is on. The default for buttons. |
| **Both** | On while all sources are on |
| **Only One** | On while exactly one source is on |
| **Custom** | The result of your [formula](#custom-formula-editor) |
| **Stick Trim** | The last source raises and lowers a held trigger. See [Stick Trim](#stick-trim). |

An analog row that is set to **Either**, **Both** or **Only One** works like **Strongest**. A button row that is set to **Combined** or **Average** works like **Either**. **Motion Gyro** and **Motion Accelerometer** offer **Strongest**, **Combined**, **Average** and **Custom** only.

On **Mouse X** and **Mouse Y**, the gyro's turning sources, a touchpad finger and a [flick stick](stick-deadzones.md#flick-stick) are added to the rest with **Strongest** and **Combined**. **Average** and a formula count them like the other sources, and 1 is a gyro's turn of 500° a second there.

### Gyro plus stick on one axis

Turn with the stick and aim with the gyro on the same axis:

1. On **Right Stick X**, keep the stick and click **Add Source**.
2. Pick **Gyro Yaw** or **Gyro Horizontal (Yaw + Roll)** to aim by turning the controller. **Gyro Tilt X** aims by the angle that you hold.
3. Do the same on **Right Stick Y** with **Gyro Pitch** or **Gyro Tilt Y**.

With **Strongest** the stick takes over as soon as you push it further than the gyro. **Combined** adds the two and stops at a full push. **Gyro Pitch** pushes the stick down when you raise the front of the controller. If you want to look up with it, turn on its **Invert**. The [gyro guide](../guides/gyro.md#rate-versus-tilt) compares turning and tilting.

### Stick Trim

**Stick Trim** gives a digital trigger a fine throttle. It is offered on trigger rows and [pressure rows](#button-pressure) and needs two sources. The last source is the trim stick, and it carries a **Trim Stick** badge. The other sources hold the trigger.

While the trigger is held, push the trim stick up to raise its level and down to lower it. The level stays between 0 and 100%.

| Setting | What it does | Range and default |
|---|---|---|
| **Trim Deadzone** | Below this push the trim stick does nothing, so that you can steer with the same stick | 0 to 95%, 25% |
| **Trim Speed** | How fast a full push moves the level, in percent of the trigger's range per second. At 100 the way from empty to full takes a second. | 1 to 1000, 100 |
| **Reset on Release** | The next press starts at 100% again. Turned off, it starts at the level that you left. | On |

Use the stick's Y axis as the last source.

## Custom formula editor

Pick **Custom** under **Combine** on a row with two or more sources. Type into the **Formula** field or build the formula from the chips under it. Every change works at once.

### Variables

| Name | What it stands for |
|---|---|
| `a`, `b`, `c` up to `z` | The row's sources in their order. The page writes each letter before its source. |
| `s[0]`, `s[1]` and so on | The same sources by number. `s[0]` is `a`. |
| `aD`, `bD`, `cD` and so on | On a touchpad's X and Y rows, 1 while that source's finger touches the pad, else 0. A source that is no finger counts as 1. On other rows always 0. |
| `true`, `false`, `pi` | 1, 0 and 3.14159 |

A letter's range depends on the row:

| Row | A stick | A trigger | A button that is pressed |
|---|---|---|---|
| A stick axis, a mouse axis, a touchpad's X or Y or a MIDI CC | -1 to 1, and 0 at rest. -1 is left or up. | -1 at rest, 1 fully pulled | 1, or -1 with **Invert** on |
| A trigger | 0 to 1, and 0.5 at rest. With **Half** on it rests at 0. | 0 to 1 | 1 |
| A button, a key or a MIDI note | 1 past its [deadzone](#axis-to-button-deadzone), else 0 | 1 past its deadzone, else 0 | 1 |

A button that is not pressed reads 0, and so does a source without an input.

A source in the mode **Invert On Hold** has no letter. On a stick row, two buttons of one device that push opposite ways share one letter, which reads -1 to 1.

### Operator palette

The chips under **Insert** write into the field where the cursor stands. Click or tap one. With a mouse you can also drag it there.

| Group | Chips |
|---|---|
| Sources | `a` to `z`, as many as the row has sources. On a touchpad's X and Y rows also `aD` to `dD`. |
| Calculating | `+`, `−`, `×`, `÷`, `−a`, `(`, `)` |
| Numbers | `0`, `½`, `1`, `2` |
| Comparing | `<`, `>`, `≤`, `≥`, `=`, `≠` |
| Logic | `and`, `or`, `not`, `if?`, `else:` |
| Functions | `abs`, `min`, `max`, `clamp`, `sign`, `lerp`, `round`, `sqrt`, `pow`, `hypot`, `deadzone`, `floor`, `ceil`, `sin`, `cos`, `tan`, `atan2` and a comma |

### Syntax

Typed by hand, a formula uses these signs. The strongest binding comes first:

| Signs | Meaning |
|---|---|
| `( )` | Whatever is inside comes first |
| `-a`, `+a`, `!a` | Minus, plus, not |
| `*`, `/`, `%` | Times, divided by, remainder |
| `+`, `-` | Plus, minus |
| `<`, `<=`, `>`, `>=` | Smaller and greater |
| `==`, `!=` | Equal, not equal. A single `=` is an error. |
| `&&` | And |
| `||` | Or |
| `x ? y : z` | If `x` is not 0 then `y`, else `z` |

Numbers have a decimal point, as in `0.5`. Names are written in lower case.

| Function | Result |
|---|---|
| `abs(x)` | `x` without its sign |
| `sign(x)` | -1, 0 or 1 |
| `min(x, y, …)`, `max(x, y, …)` | The smallest and the largest of any number of values |
| `clamp(x, low, high)` | `x`, held between two limits |
| `deadzone(x, inner, outer)` | 0 below `inner`, full from `outer` on, and a straight line between them. The sign stays. |
| `lerp(x, y, t)` | The point between `x` and `y` at `t`, where 0 is `x` and 1 is `y` |
| `hypot(x, y)` | The length of the push of two axes |
| `pow(x, y)`, `sqrt(x)` | `x` to the power of `y`, the square root |
| `round(x)`, `floor(x)`, `ceil(x)` | Rounded to the nearest, the lower and the upper whole number |
| `sin(x)`, `cos(x)`, `tan(x)`, `atan2(y, x)` | Angles in radians |

The result is held between -1 and 1 on a stick row and between 0 and 1 on a trigger row. On a button row the button is pressed above 0.5. A division by zero gives 0.

!!! warning "Count the values inside the brackets"
    A function with too many or too few values, such as `clamp(a, -1)`, shows an error at the place where the number goes wrong. A row that was saved with such a formula before gives 0 there.

### Live preview

A line under the field checks the formula while you type, and **Value** shows the result.

- `✓ valid`, followed by the input behind each letter.
- `✓ empty (evaluates to 0)`, while the field is empty.
- `✗` and the reason, with the place of the mistake.
- `⚠`, when a letter has no source. It counts as 0.

### Starter recipes

A click on a recipe under **Starter Recipes** replaces the whole formula.

| Recipe | Formula | What it does |
|---|---|---|
| **Half Scale** | `a * 0.5` | Half strength |
| **Quarter Scale** | `a * 0.25` | A quarter of the strength |
| **Reverse a** | `-a` | Turns the direction around |
| `Cap to ±1` | `clamp(a + b, -1, 1)` | Adds two sources and stops at a full push |
| **Weighted Blend** | `a * 0.7 + b * 0.3` | 70% of one source and 30% of the other |
| **Difference** | `a - b` | One source minus the other |
| **a Unless Idle** | `a != 0 ? a : b` | The first source, and the second while the first is at rest |
| **Threshold Gate** | `(a > 0.5) ? 1 : 0` | On once the source is past half |
| **Both Pressed** | `(a > 0) && (b > 0) ? 1 : 0` | On while both are pushed |
| **Stronger Wins** | `max(abs(a), abs(b)) * sign(a + b)` | The stronger of the two, with the direction of their sum |
| **a alone** | `a` | The first source as it is |
| **a and b** | `a && b` | On while both are on |
| **a or b** | `a || b` | On while either is on |
| **a but not b** | `a && !b` | On while the first is on and the second is off |
| **Axis past 50%** | `abs(a) > 0.5` | On past half, in either direction |

On a button row each letter is 1 or 0 already, so **Threshold Gate** and **Axis past 50%** change nothing there. The [Axis-to-Button Deadzone](#axis-to-button-deadzone) of the source sets the point at which the button presses.

## Source kinds

**Mode** on a source's line sets how PadForge reads it.

| Mode | What it does |
|---|---|
| **Direct** | Reads the input as it is. The default. |
| **Toggle** | One press holds the output on, the next press lets it go |
| **Rapid Trigger** | Releases and presses again on small movements. See [Rapid Trigger](#rapid-trigger). |
| **Incremental** | Two keys move a value up and down |
| **Invert On Hold** | Reverses the whole row while a key is held |
| **Ramp** | Two keys push an axis gradually, and it runs back to the center |

The picker leaves out a mode that cannot work on the row. The first source offers **Invert On Hold** once the row has a second source to reverse.

### Toggle

A button row stays pressed. A trigger row holds a full pull, and a stick row holds a full push to the side that you pressed. A trigger or stick counts as pressed past the [Axis-to-Button Deadzone](#axis-to-button-deadzone) on a button row and on a touchpad's X and Y rows. On the other rows it counts past half.

The output lets go when its layer closes and when its device disconnects. An input that you still hold when the row comes back does not switch it.

### Rapid Trigger

Rapid Trigger makes repeated presses faster on inputs that have depth: analog keys, triggers, sticks and other axes, MIDI controls, a Ring-Con, and the pressure of a touchpad. The output presses at the **Axis-to-Button Deadzone**. From there on, lifting the input by more than **Distance** releases it, and pushing it back by more than **Distance** presses it again. If you lift the input back past the deadzone, it starts over.

![A Right Trigger row in the mode Rapid Trigger, with its Distance and its Axis-to-Button Deadzone](../images/mappings-rapid-trigger.webp)

**Distance** runs from 1 to 50% of the travel, and 10% is the default. The release is measured from the deepest point of the press, and the next press from the shallowest point since.

It works on rows that press something: buttons, D-pad directions, keys, mouse buttons and notes. On a trigger row of an Xbox or PlayStation controller it sends a full pull or nothing. An input without depth, such as a button, is read as **Direct**.

### Incremental

| Setting | What it does | Range and default |
|---|---|---|
| **Up**, **Down** | The keys that move the value while they are held. Both together hold it still. | None until you record them |
| **Rate** | The speed. At 0.5 the whole range takes two seconds, at 2 half a second. | 0.05 to 5, 0.5 |
| **Sticky** | The value stays when you let go. Turned off, it jumps back to **Min**. | On |
| **Min**, **Max** | The two ends. On a stick row -1 is left or down, 0 the center and 1 right or up. | 0 and 1 |
| **Invert** | Swaps the two keys. It is on from the start on a row that goes up and down, such as a stick's Y, so that **Up** goes up. | On for up and down, else off |

On a button row the button is pressed while the value is above a half.

### Invert On Hold

**Modifier** is the key. While you hold it, a stick row turns around and a trigger row sends the opposite pull: released becomes full. Button rows ignore it.

### Ramp

**Ramp** drives an axis with keys the way a racing game reads a keyboard. **Up** pushes right on X and up on Y, and **Down** pushes left on X and down on Y. To drive a Y axis with W and S, put W on **Up** and S on **Down**. **Invert** swaps the two. It is on from the start on a row that goes up and down, a touchpad's Y rows included.

| Setting | What it does | Range and default |
|---|---|---|
| **Attack** | Seconds to a full push. 0 is at once. | 0 to 5, 0.30 |
| **Release** | Seconds back to the center. 0 is at once. | 0 to 5, 0.30 |
| **Reverse** | How much faster the axis runs back when you press the opposite key. 1 is no faster. It acts only with **Autocenter** on. | 1 to 10, 4 |
| **Autocenter** | Runs back to the center when you let go. Turned off, the axis stays where it is. | On |

On a trigger row **Up** pulls and **Down** does nothing. A button row gets nothing from **Ramp**.

### Keys that a mode reads

**Up**, **Down** and **Modifier** take any input that is on or off: a button, a D-pad direction, a touch or mouse gesture, a menu cell, an NFC tag, a MIDI note. **Record** takes **Up** and **Down** one after the other. Each key can come from a different device.

These inputs count as keys too:

| Input | When it counts as held |
|---|---|
| **Left Stick Ring**, **Right Stick Ring** | The stick is at least halfway out |
| A touchpad finger's ring | The finger is at least halfway from the pad's center to its edge |
| A MIDI CC | From 64 on |
| A key of an analog keyboard, **IR Brightness**, **Ring-Con Squeeze**, **Ring-Con Pull** | From half on |
| A turn of a MIDI encoder | For 24 thousandths of a second per step, so each step moves the value a little |

Pick a ring from the list, because **Record** ignores sticks here.

## Activation modes

A row follows its sources all the time. Except for **Toggle** and **Rapid Trigger**, it knows no long press, double press or repeating press. Those belong to [Macros](../guides/macros.md#fire-modes): let the macro's trigger read the button of your device and let its action press the button of the virtual controller, and leave the button's row empty.

## Modifiers

These switches belong to a source, not to the row.

### Invert

Turns the value around: up becomes down, and a trigger at rest reads as pulled. On a stick with **Half** turned on it picks the other side instead.

### Half (Half-axis)

Reads one side of the center only: right on X and down on Y, or left and up with **Invert** turned on. Use it to put the two sides of a stick on two buttons, and to pull a trigger with a stick. Without **Half**, a stick on a trigger row rests at half a pull.

On the gyro's turning sources (**Pitch**, **Yaw**, **Roll** and **Horizontal**) it acts on button rows alone. It counts one direction there: the front going up, a turn to the left or a lean to the right. **Invert** picks the other one. On a touchpad finger's X, Y and pressure **Half** is dimmed.

### Bidirectional

Can be turned on while **Half** is on. Both sides of the center then count, so a button presses when the stick moves either way. **Invert** has no effect meanwhile.

### Flip Output

Shows on a row that is an axis itself, such as a stick, the mouse or a MIDI CC, while **Half** is on and **Invert** picks the side. It turns the result around, so you can read one half and still reverse it. A button, a key and a trigger have no side to turn to, so their rows do not show it.

### Descriptor prefixes

Where a source is named in text, its switches stand before the name: `Inverted Left Stick X`, `Half Axis 0`, `Inverted Half Axis 2`.

## How each input reads

The same input does different things on different rows:

| Input | On a button | On a trigger | On a stick axis |
|---|---|---|---|
| Button, key, D-pad, touch, gesture, note, tag, spoken phrase | Presses | Pulls fully | A full push to one side |
| Stick axis | Presses past the deadzone. Turn on **Half**, otherwise the deadzone is measured from the far end and a stick at rest sits at 50%. | Pulls half at rest. With **Half** on it rests at 0. | Its whole range |
| Trigger | Presses past the deadzone | Its pull | Released is a full push to the negative side, and half a pull is the center |
| Throttle, pedal, MIDI CC | Presses past the deadzone | From 0 to full | The low end is a full push to the negative side, and the middle is the center |
| Key of an analog keyboard | Presses at the deadzone | Its depth | From the center to one side |
| **Gyro Pitch**, **Yaw**, **Roll**, **Horizontal** | Presses past a turning speed, either way. The deadzone is a share of 90° a second, so 50% is 45° a second. | The turning speed, either way | The turning speed. The stick returns to the center when you stop turning. |
| **Gyro Lean**, **Gyro Tilt**, **Motion Lean** | Presses past the deadzone, either way | The tilt, either way | The tilt, held as long as you hold it |
| **Motion Shake** | Presses past the deadzone. 50% is a shake of 1 g. | The strength of the shake | The strength, to the positive side only |
| **Left Stick Ring**, **Right Stick Ring** | Presses while the stick is as far out as the deadzone. **Invert** presses while it is not. | How far the stick is out | How far the stick is out |

A touchpad finger's X and Y never press a button. Use the pad's zones, gestures and touch inputs for that.

## Source shaping

A source can have a curve and a deadzone of its own. They act on this one source, before the row combines its sources.

| Row | What it does | Range and default |
|---|---|---|
| **Curve** | Raises the value to this power. Above 1 the middle becomes softer. 0 and 1 are a straight line. | 0 to 5, 0 |
| **Outer Range** | The output is full at this much of the travel | 1 to 100%, 100% |
| **Anti-Deadzone** | The output starts at this much as soon as the input moves | 0 to 99%, 0% |
| **Deadzone Shape** | **Off**, **Axial** for this axis alone, or **Radial** for both axes of the stick together | **Off** |
| **Inner Deadzone** | Travel below this reads as 0. It works only while a shape is picked. | 0 to 99%, 0% |
| **Only While** | The source counts only while this input is pressed too. A stick counts past half of its way right or down, a pedal past half of its way from the end where it rests, and any other axis past half of its travel. | Set by an import |
| **And While** | A second input that has to be pressed | Set by an import |

A source shows the shaping rows that its row reads. A button or key row asks only whether the input is past its deadzone, so it has them in **Rapid Trigger** alone. A finger that moves **Mouse X** or **Mouse Y** has none. On the stick and trigger rows of an Xbox or PlayStation controller they show only when one of them holds a value, because the cards in **Sticks & Triggers** do the same there.

**Only While** and **And While** show only where an [import](../guides/profile-import.md) set them. **Change Input** puts another input there, and the reset takes the condition away.

PadForge applies the shape with its inner deadzone and outer range first, then the curve, then the anti-deadzone. **Deadzone Shape** and **Inner Deadzone** show on sticks, triggers, other axes and the travel sources while **Half** is off. A value that a row does not read is kept, and it shows again on a row that reads it.

## Shift layers

A shift layer is a second table for the same controller. A button, a chord or another activator switches it on. Click **Add Layer** in the list to make one.

An empty row on a layer sends nothing while the layer is active, unless the layer's **Unmapped Controls** are set to **Fall Through to Base**. On such a layer an open row has **Do Not Inherit**, which keeps this one control off.

Right-click a layer, or rest a finger on it, to rename it, change its activator, copy its rows to another layer or delete it. The **Menu** key and Shift+F10 open the same menu while the layer has the keyboard focus. Copied rows go to any layer of any virtual controller.

[Shift Layers](../guides/shift-layers.md) has the activators, their modes and each layer's options.

## Axis-to-Button Deadzone

When an analog input drives a button, a key or a note, this setting is the point at which it presses. Each source has its own, from 1 to 100%, and 50% is the default. A higher value needs a longer push.

Some controllers have buttons in place of triggers, such as **ZL** and **ZR** on a Switch controller. For those, 50% counts as [the first touch of a trigger](#nintendo-virtual-controllers).

It shows only where it does something. A stick row and a trigger row follow the input itself, so their deadzones are on the cards in **Sticks & Triggers**. A trigger row shows it in the mode **Rapid Trigger**, and a touchpad's X and Y rows in the mode **Toggle**.

### Mapping a centered axis to two buttons

A stick, a wheel and a joystick rest in the middle. To give each side its own button, use one row per side:

| Button | Source | **Invert** | **Half** | Deadzone |
|---|---|---|---|---|
| Left | `Axis 0` | On | On | 50% |
| Right | `Axis 0` | Off | On | 50% |

**Half** reads only one side, from the center to the end, and **Invert** picks the left one. The deadzone then counts from the center, so 50% is half of the way out. Recording sets both switches when you push the stick.

## SOCD cleaning

![The SOCD card open under the picture, set to Last Wins (Snap Tap), with the pair D-Pad Left and D-Pad Right](../images/mappings-socd.webp)

SOCD stands for simultaneous opposite cardinal directions. The **SOCD** card decides what a game sees when you hold left and right at once. It stands under the picture, folded to one line. Click the line to open it.

| **Mode** | What the game sees while both are held |
|---|---|
| **Off** | Both. The default. |
| **Last Wins (Snap Tap)** | The one that you pressed last. When you let go of it, the other one presses again. |
| **Neutral** | Neither, until you let one go |
| **First Wins** | The one that you pressed first |

**Add Pair** adds a pair of buttons, and each pair works on its own. Without a pair the mode does nothing. On Xbox and PlayStation controllers a new pair starts as **D-Pad Left** and **D-Pad Right**.

- Xbox and PlayStation controllers offer 15 buttons: the face buttons, the shoulder buttons, the three system buttons, the stick clicks and the D-pad.
- Nintendo controllers and the Valve and SInput presets offer the buttons of their rows. The D-pad is among them only on the two Switch 2 Pro presets, Steam Controller (2026) and SInput Gamepad.
- Other Extended controllers take the button's number, from 0 to 127. 0 is **Button 1**. Their D-pad has no number.
- A Keyboard + Mouse controller has **Key Pairs**. It starts with W and S, A and D, and the arrow keys.

The rule works on what the virtual controller sends, so it cleans presses of macros too. **Reset All** turns it off and deletes every pair. On a Keyboard + Mouse controller the first pairs come back. A MIDI controller has no such card.

## Keep Controller Awake

Some games stop the rumble and change their button prompts as soon as a mouse or keyboard moves. The **Keep Controller Awake** card holds a stick slightly to one side, so that the game keeps to the controller. It stands beside the **SOCD** card on Xbox and PlayStation controllers and is off until you turn on **Keep Awake**.

| Setting | What it does | Range and default |
|---|---|---|
| **Held Axis** | The axis that is held. Take one that the game uses for walking, not for the camera. | **Left Stick X** |
| **Deflection** | How far. It has to stay below the game's own deadzone. | 1 to 90%, 25% |
| **Add Motion** | Moves the stick a little back and forth, for games that rumble only while a stick moves | Off |

The stick is held only while you leave it alone. As soon as you push it further than the held level, your push counts.

## Raw descriptor names

Devices that PadForge does not recognize as a gamepad, and all devices in Force Raw Joystick Mode, show numbers:

| Name | What it is |
|---|---|
| `Button 0`, `Button 1` | The device's buttons, counted from 0 |
| `Axis 0`, `Axis 1` | Its axes, counted from 0. On many gamepads they are left stick X and Y, left trigger, right stick X and Y, right trigger, but every device has its own order. |
| `POV 0 Up`, `POV 0 Right` | A direction of its first hat |
| `Slider 0`, `Slider 1` | The 25th axis and those after it. The throttle of a joystick is an `Axis`. |

To see which number a control has, open the device on the [Devices](devices.md) page and press it. **Test Inputs** lights the one that moved.

The other sources have names of their own:

| Source | What it reads |
|---|---|
| **Gyro Pitch**, **Gyro Yaw**, **Gyro Roll** | How fast the controller turns around each axis |
| **Gyro Horizontal (Yaw + Roll)** | Turning left and right, with the controller held flat or upright |
| **Gyro Lean X**, **Gyro Lean Y** | How far the controller is tilted away from the way you hold it |
| **Gyro Tilt X**, **Gyro Tilt Y** | The same with a range of its own, set on the **Gyro Tilt** card in **Motion & Touch**. 25° is full unless you change it. |
| **Left Joy-Con Gyro Pitch**, **Right Joy-Con Gyro Pitch** and their kin | One half of a pair of Joy-Cons. The plain gyro sources read the average of both halves. |
| **Mouse Speed X**, **Mouse Speed Y** | How fast a mouse moves |
| **Mouse Scroll** | A short push for each notch of the wheel |
| **Mouse Travel X**, **Mouse Travel Y**, **Wheel Travel**, **Wheel Travel Sideways** | How far it has moved, held like a steering wheel. See [Mouse Steering](mouse-steering.md). |
| **Touchpad 1 Finger 1 X**, **Touchpad 1 Finger 1 Y**, **Touchpad Click** and other touch inputs | See [Touchpad](touchpad.md) |
| **Touchpad 1 Finger 1 Pressure** | How hard the finger presses. A pad without that sensor reads full while the finger is down. |
| **IR Pointer X**, **IR Pointer Y** | Where a Wii Remote points. It holds the last place while the camera does not see the sensor bar. A GunCon 2 calls them **Gun Aim X** and **Gun Aim Y**. |
| **IR Offscreen** | On while a Wii Remote does not see the sensor bar. On a GunCon 2 it is **Gun Offscreen**. |
| **IR Brightness** | The infrared camera of a right Joy-Con. It rises as something comes near. |
| **Ring-Con Squeeze**, **Ring-Con Pull** | One direction of the ring each. See [Wii Controllers](../devices/wii-controllers.md#ring-con). |
| **Mouse Motion X**, **Mouse Motion Y** | The optical sensor of a Joy-Con 2 |
| **Balance Total Weight**, **Balance Lean X**, **Balance Lean Y** | A Wii Balance Board: the weight, full at 150 kg, and how it shifts |

PadForge on Windows also has Mouse Position. The pickers here leave it out, because the Pi cannot see where the pointer is on your computer's screen.

## Gamepad sources

The group **(Any Device)** at the top of the picker reads the same control on whichever device of the virtual controller has it. Its names begin with *Gamepad*. A layout that you build with these goes on working when you change the controller.

| Group | Sources |
|---|---|
| Buttons | **Gamepad A**, **Gamepad B**, **Gamepad X**, **Gamepad Y**, **Gamepad Left Shoulder**, **Gamepad Right Shoulder** |
| System | **Gamepad Back**, **Gamepad Start**, **Gamepad Guide** |
| Sticks | **Gamepad Left Stick X**, **Gamepad Left Stick Y**, **Gamepad Right Stick X**, **Gamepad Right Stick Y**, **Gamepad Left Stick Button**, **Gamepad Right Stick Button** |
| Triggers | **Gamepad Left Trigger**, **Gamepad Right Trigger** |
| Paddles | **Gamepad Right Paddle 1**, **Gamepad Left Paddle 1**, **Gamepad Right Paddle 2**, **Gamepad Left Paddle 2** |
| D-pad | **Gamepad D-Pad Up**, **Gamepad D-Pad Down**, **Gamepad D-Pad Left**, **Gamepad D-Pad Right** |
| Whole sticks | **Gamepad Left Stick Ring**, **Gamepad Right Stick Ring**, **Flick Stick (Left Stick)**, **Flick Stick (Right Stick)** |
| Touch sensors | **Gamepad Left Stick Touch**, **Gamepad Right Stick Touch**, **Gamepad Left Grip Touch**, **Gamepad Right Grip Touch** |

The group also has the gyro and tilt sources and the touchpad's inputs. A stick ring reads how far a stick is out, whatever its direction. The deadzone is the ring's radius, and **Invert** picks the inside. **Flick Stick** is for the mouse, and [Stick Deadzones](stick-deadzones.md#flick-stick) describes it.

Several devices can answer at once, and the furthest push counts. Only controllers that PadForge recognizes answer the *Gamepad* names. These never answer a source in this group: head trackers, NFC readers, microphones, media keys, drawing tablets, Logitech G-keys, keyboard screens, analog keyboards, a Novint Falcon, game telemetry and the Twitch chat. Pick their inputs in their own group.

Configs from the [Steam Workshop](../guides/steam-workshop-import.md) use these sources, so they work with any controller you assign.

## Named input-device sources

Some devices name their inputs themselves:

| Device | What its group in the picker has |
|---|---|
| Media keys of a keyboard | What the key does, such as **Play/Pause** or **Volume Up**. See [Mice, Keyboards and Vendor Rows](peripherals.md). |
| NFC reader | **Any NFC Tag** and an entry for each tag that you registered. See [NFC Tags](nfc-tags.md). |
| Microphone | **Any Phrase** and an entry for each phrase. See [Voice Macros](voice-macros.md). |
| Twitch chat | **Any Command** and an entry for each word. See [Twitch Chat](twitch-chat.md). |
| Analog keyboard | Its keys, which read how far they are pressed. See [Analog Keyboards](analog-keyboards.md). |
| MIDI device | 128 notes, 128 CCs and **Pitch Bend**. Each CC is there again as a turn up and a turn down, for encoders without an end. See [MIDI Input](midi-input.md). |

If you remove a tag, a phrase or a chat word, PadForge clears every row and macro that used it.

## Sources an import creates

A profile from [reWASD, DS4Windows](../guides/profile-import.md) or Steam can contain sources that the picker does not offer. The **Source** field then says what they read:

| Example | What it reads |
|---|---|
| *Left Trigger, 20 to 80%* | An input between two points |
| *Left Stick Ring: Up* | One direction of a stick |
| *Left Trigger: Hair Trigger, Full Pull* | One stage of a trigger that is pulled in two stages |
| *Left Trigger: Hip Fire, Soft Pull, 70 ms* | The same, with a wait before the first stage counts |

The numbers stay as they were imported. Pick another input to replace such a source.

## Motion sources

A controller with a motion sensor offers these besides the gyro sources:

| Source | What it does |
|---|---|
| **Motion Gyro** | Hands the whole gyro on to the virtual controller |
| **Motion Accelerometer** | Hands the whole accelerometer on |
| **Left Joy-Con Motion Gyro** | The gyro of the left half of a Joy-Con pair |
| **Nunchuk Accelerometer**, **Left Joy-Con Accelerometer** | The accelerometer of the attached part |
| **Motion Lean** | The tilt to the left and right as an axis, for steering. Its deadzones are on the **Motion Steering** card in **Motion & Touch**. |
| **Nunchuk Lean**, **Left Joy-Con Lean** | The same for the attached part |
| **Motion Shake** | How hard the controller is shaken: 0 at rest, full at 2 g. Turning it slowly does nothing. |
| **Nunchuk Shake**, **Left Joy-Con Shake** | The same for the attached part |

**Motion Gyro** and **Motion Accelerometer** work only on the two rows of that name, and those rows take nothing else. PlayStation and Nintendo controllers have the rows, and so do the Valve and SInput presets of an Extended controller. PadForge fills them when you assign a controller with a sensor. If you empty one of the two rows, that sensor stays off, also when another device comes. If you remove one source of several, it stays off until you assign its device to the controller again.

## Motion Pitch, Yaw and Roll

These three rows make motion out of any input. Push a stick, and the game sees the controller turn or lean. They stand under **Motion Gyro** and **Motion Accelerometer** on the same controllers.

They read a source like a stick row does, with one difference: a trigger or an analog key at rest means no motion, and **Invert** makes it turn the other way.

**Motion Mode** sets what a push does. **Motion Yaw** has no such choice and always turns.

| **Motion Mode** | What a push does |
|---|---|
| **Speed**, the default | Sets how fast the controller turns. Let go, and it stays where it is. |
| **Angle** | Sets how far the controller leans. Let go, and it levels again. |

| Setting | What it does | Range and default |
|---|---|---|
| **Top Speed** | The turn at a full push, in **Speed** | 1 to 1600° a second, 360 |
| **Start Speed** | The turn just past the deadzone, in **Speed** | 0 to 1600° a second, 0 |
| **Lean Angle** | The lean at a full push, in **Angle** | 1 to 90°, 85 |
| **Motion Deadzone** | A push below this counts as rest | 0 to 90%, 20% |

| Row | In **Speed** | In **Angle** |
|---|---|---|
| **Motion Pitch** | Up raises the far edge, as when a camera looks up | Up tips the far edge down |
| **Motion Yaw** | Right turns right | Not offered |
| **Motion Roll** | Right lowers the right side | Right leans the right side down |

A gyro on its own row, such as **Gyro Pitch** on **Motion Pitch**, turns the virtual controller the way you turn the real one, in both modes.

The motion of a real controller stays. A turn is added to its gyro, and a lean to its accelerometer. Without a real sensor the virtual controller lies level and still until you push. Once one of the three rows has a source, it sends motion all the time.

The macro action [**Gyro Recenter**](../guides/macros.md#gyro-recenter) levels what **Speed** has turned. A lean that you hold stays.

Not every preset has motion in its report. A note on the row says so for **Nintendo Switch 2 Pro Controller** and **Steam Deck Controller**. The [motion server](motion-server.md) still sends the motion of the first four virtual controllers. The two DualShock 3 presets have the accelerometer and one gyro axis. In **Speed**, **Motion Pitch** and **Motion Roll** reach the game there only as a tilt, and only while no real accelerometer feeds the **Motion Accelerometer** row.

### Turn a stick into motion

1. Open **List** and click **Record** on **Motion Pitch**. Push the stick up.
2. Click **Record** on **Motion Yaw** to turn or on **Motion Roll** to lean, and push the stick to the right.
3. Open the row and pick **Speed** or **Angle** under **Motion Mode**.

A stick on the **Motion Gyro** row does nothing. The row says so, and you can remove it there.

## Button pressure

A DualShock 3 measures how hard its buttons are pressed. Both **DualShock 3** presets of a PlayStation controller send that pressure and have ten rows for it: **✕ Pressure**, **○ Pressure**, **□ Pressure**, **△ Pressure**, **L1 Pressure**, **R1 Pressure** and one for each direction of the D-pad. L2 and R2 need none, because their own rows are their pressure.

A pressure row reads its source like a trigger. The button's own row decides whether the button is pressed, and the pressure goes out only while it is. A pressed button whose pressure row is empty goes out as pressed fully.

PadForge fills the rows for three controllers:

| Controller | Rows |
|---|---|
| A DualShock 3 | All ten |
| A DualShock 2 in a [Bliss-Box port](bliss-box.md#dualshock-2-pressure) | All ten |
| An original Xbox controller | The four face buttons, L1 and R1. Its D-pad has no pressure. |

For an analog keyboard, record the key on the button's row and again on its pressure row. Macros can set a pressure too. See [Button pressure](../guides/macros.md#button-pressure) in the macros guide.

## Copy, Paste, Copy From

These act on the whole virtual controller. They are in **More**, in the list and at the top of the page.

| Entry | What it does |
|---|---|
| **Copy** | Copies the controller: every row on every layer, the menus, the settings of all its devices, its lights and sound, **SOCD**, **Keep Awake** and its macros |
| **Paste** | Replaces all of that with what was copied. If the copy has no macros, the controller has none afterward. |
| **Copy From…** | Opens a list of your other virtual controllers and copies from the one you pick. It leaves the macros alone. |
| **Clear All** | Empties every row of the layer that you see and resets all of its settings, after a question |

**Copy** and **Paste** use a clipboard of the Pi's own, so you can copy in one browser and paste in another. [Copy, paste and files](the-page.md#copy-paste-and-files) has the details.

- A device's settings go to the same device on the target. If it is not there, they go to another one of the same model.
- A source goes to the same device or to another one of the same model. If there is none, it is dropped.
- Layers, menus and SOCD pairs go along between two controllers with the same rows. Xbox and PlayStation count as the same.
- The settings of an Extended, MIDI or Keyboard + Mouse controller go only to the same type.

To copy one layer alone, right-click it and choose **Copy Layer Rows**.

### Cross-type translation

When the types differ, PadForge translates the rows of the Base layer, and the target keeps its own layers, menus and SOCD pairs. Only the first two lines of this table take those along.

| Between | How the rows land |
|---|---|
| Xbox and PlayStation | A on ✕, B on ○, LB on L1 and so on |
| A numbered Extended controller and Nintendo, a Valve preset or SInput | Every number on the same number, so buttons can change places |
| Any other pair with Nintendo, a Valve preset or SInput | By place: Xbox A lands on Switch B. A control that the target lacks is dropped. |
| Any other pair with a numbered Extended controller | By number, in the order of a gamepad's buttons and axes. The D-pad lands on the first hat. |
| Any of them and MIDI | The buttons land on notes and the axes on CCs, in order. MIDI has no D-pad. |
| Any of them and Keyboard + Mouse | The first five buttons land on the mouse buttons, the next six on Space, E, R, G, Q and C, the D-pad on the arrow keys, and the left stick on the mouse |

## Keyboard and mouse rows

A Keyboard + Mouse controller has a row for each mouse button, for **Mouse X** and **Mouse Y**, for **Scroll** and **Scroll Horizontal**, and for each key. Nothing is mapped until you do it.

**Input Surfaces** at the top of the page turns the mouse or the keyboard half off. Its rows disappear and keep their mappings.

**Types Through** under the table picks the keyboard and the mouse that your computer sees. **Default** is a plain one. If you pick a model, the table hides the keys and buttons that the model cannot send.

To type with a real keyboard, plug it into the Pi, assign it and map its keys. It types nothing on your computer until then.

What to put on the mouse rows:

| Source | What the pointer does |
|---|---|
| A stick | Moves at a speed that follows the push. The [mouse card](stick-deadzones.md#mouse-and-scroll-speed) sets the speed. |
| **Mouse Speed X**, **Mouse Speed Y** of a mouse | Follows that mouse |
| **Gyro Yaw**, **Gyro Pitch** | Follows the turning controller. See [Gyro](../guides/gyro.md). |
| **Touchpad 1 Finger 1 X**, **Touchpad 1 Finger 1 Y** | Follows the finger like the touchpad of a laptop. See [Touchpad](touchpad.md#mouse-output). |
| A button | Moves right or down at full speed, and left or up with **Invert** on |

A key row presses at the source's **Axis-to-Button Deadzone**, so a trigger can press a key halfway down.

## MIDI rows

A MIDI controller has a row for each CC and for each of its notes. **MIDI Output** under the picture sets how many there are. All but the channel stand under **More**:

| Setting | What it does | Range and default |
|---|---|---|
| **Channel** | The MIDI channel | 1 to 16, 1 |
| **CC Count**, **Start CC** | How many CCs, and the number of the first one | 6, from 1 on |
| **Note Count**, **Start Note** | How many notes, and the number of the first one. 60 is middle C. | 11, from 60 on |
| **Velocity** | How hard a note is struck | 1 to 127, 127 |

The last CC and the last note cannot go past 127. A number counts when you press Enter or leave its box.

A note sounds while its source is pressed. A CC row reads its source like a stick row:

- A trigger sends 0 at rest and 127 at full.
- A stick sends 63 at rest, 0 pushed up or to the left, and 127 pushed down or to the right.
- A button sends 63 at rest and 127 while it is pressed, or 0 with **Invert** on.

**Invert** turns a trigger or a stick around.

## Nintendo virtual controllers

The rows have the places of the other controllers and Nintendo's names: B, A, Y, X, L, R, **Minus**, **Plus**, **Home**, **Capture**, the stick clicks, the D-pad, **ZL**, **ZR**, the sticks and the motion rows. The two Switch 2 Pro presets add C, **GL** and **GR**.

**ZL** and **ZR** are buttons. While the **Axis-to-Button Deadzone** of the row is at its default of 50%, a trigger presses them as soon as it leaves its rest, as it does with **L2** and **R2** on a PlayStation controller. Any other value is the point at which they press. For a press at half of the pull, set 49% or 51%.

When you change from one Switch preset to another, every row moves to the control of the same name. A control that the new preset lacks loses its row. PadForge then gives each new control its usual input. A row that you emptied stays empty.

## Custom DirectInput mappings

An Extended controller has the rows of its preset, with numbers: **Stick 1 X**, **Trigger 1**, **Button 1**, **D-Pad**. To change how many there are, turn on **Customize** on the **Extended Controller** card under the picture:

| Setting | Range |
|---|---|
| **Sticks** | 0 to 4, two axes each |
| **Triggers** | 0 to 8, one axis each |
| **POVs** | 0 to 4, four directions each |
| **Buttons** | 0 to 128 |

Sticks and triggers share eight axes. Two sticks and two triggers use six of them. The boxes start with the numbers of the preset, and **Reset All** on the card brings those back.

The card also has **Controller Presets…**, the name and the USB numbers of the controller (**Product String**, **VID**, **PID**) and **Force Feedback**. [Virtual Controllers](virtual-controllers.md) describes them.

### Valve profiles carry lettered rows

The presets of the Steam Deck, the Steam Controller and the Steam Controller of 2026 name their rows like the controller does:

| Preset | Its rows besides A, B, X, Y, D-pad, sticks and triggers |
|---|---|
| Steam Deck | **L1**, **R1**, **View**, **Menu**, **Steam**, **Quick Access**, **L3**, **R3**, **L4**, **R4**, **L5**, **R5**, a touch row for each stick, two trackpads. The preset **Steam Deck Controller** has only the clicks of the trackpads. |
| Steam Controller | **L1**, **R1**, **Back**, **Start**, **Steam**, **L3**, **Left Grip**, **Right Grip**, two trackpads. **Right Pad Click** is also the click of the right stick. |
| Steam Controller of 2026 | The rows of the Steam Deck, and **Left Grip Touch** and **Right Grip Touch** |

Each trackpad has a row for X, Y, touch and click. The SInput preset has named rows too.

When you change from one of these presets to another, every row moves to the control with the same role, on every layer. PadForge then gives each new control its usual input. A row that you emptied stays empty.

Between a preset with numbers and one with names, PadForge maps each device again whose rows are all as it made them. If you have changed one row of a device, all its rows keep their numbers, so a shoulder button can land on the D-pad. Then take that device off the controller and assign it again.

### Clone Device 1:1

**Clone Device 1:1** sets an Extended controller up as a copy of a real device. Every axis, button and hat goes to the output with the same number.

1. Pick the device under **Driven by**.
2. Click **Clone Device 1:1** on the **Extended Controller** card.
3. The question names the numbers of axes, buttons and hats. Click **Clone**.

This replaces the rows of that device and keeps the sources of others. If the device has more inputs than an Extended controller can carry, PadForge maps as many as fit and says how many it left out.

## Keys, touch and dragging in the browser

The table works like the one in a program, with these differences:

| What you do | What happens |
|---|---|
| Press Ctrl+F | The cursor goes to **Filter outputs and inputs**, once you have clicked into the section. Before that, your browser opens its own search. |
| Press Esc | Lets go of the control that you picked in the picture. It does not end a recording. **Stop** does. |
| Right-click a layer | PadForge's menu opens, not your browser's. A finger that rests on the layer for a moment opens it too. |
| Tap a control in the picture | Records for it, like a click, in 2D and in 3D. A finger that slides turns the 3D model. |
| Put a finger on the list and move it sideways | Slides the device columns |
| Drag a chip of the formula editor | Works with a mouse only. Tap the chip with a finger. |
| Open a row on a phone | Its parts stand under each other |
| Type a decimal comma into a number box | Counts as a point |

A typed number counts when you leave its box. A slider acts while you move it.

## Troubleshooting

| What you see | What to do |
|---|---|
| An axis goes the wrong way | Turn on **Invert** on its source. If **Half** is on, use **Flip Output**. |
| **Up** in the mode **Ramp** or **Incremental** goes down | Turn on **Invert** in that source. A row from a settings file of an older PadForge can have it off. |
| A stick on a trigger row pulls half at rest | Turn on **Half** |
| A stick at rest presses a button | Turn on **Half**, and set the deadzone to 50% |
| A button presses at the slightest touch of a stick | Raise the **Axis-to-Button Deadzone** |
| Recording takes the wrong input | Pick it from the list, or click the cell of the right device in the list |
| Buttons are missing or have the wrong numbers | Turn on **Force Raw Joystick Mode** for the device on the [Devices](devices.md) page |
| Two sources get in each other's way | Pick another mode under **Combine** |
| A formula shows `✗` | The message names the place. Common causes are a missing bracket and a single `=`. |
| The keyboard in front of you records nothing | Plug it into the Pi. Only devices at the Pi are inputs. |
| Two opposite directions register at once | Add the pair on the [SOCD card](#socd-cleaning) |

## What has been tried

The mapping table, custom formulas and **Keep Controller Awake** have run on a real Raspberry Pi, and a Windows computer read what the virtual controller sent. **Map All**, **Clear All** and both views have run there too. The other inputs, modes and cards on this page have run with a stand-in, a program that sends what the real device is documented to send.

## Related pages

- [2D and 3D Visualization](visualization.md): bind controls by clicking the picture of the controller.
- [Shift Layers](../guides/shift-layers.md): a second table on the same controller.
- [Macros](../guides/macros.md): sequences, turbo, long and double presses.
- [Stick Deadzones](stick-deadzones.md) and [Trigger Deadzones](trigger-deadzones.md): bend the response after mapping.

*Last updated for PadForge Embedded 7.1.0.*
