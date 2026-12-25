# Stick Deadzones

*Stop a stick that drifts, get past a game's own deadzone, and shape how each stick answers.*

![The card of the left stick. The Deadzone, Sensitivity and Center rows stand at the left. At the right, the live view shows the Raw dot inside the deadzone circle and the Output dot at the center.](../images/stick-deadzones-card.webp)

Open the controller's page and go to **Sticks & Triggers**. Each stick has a card of its own. A card's settings belong to the device that is picked under **Driven by**, so two devices on one virtual controller keep separate values.

The first rows are the ones you need most:

- **Deadzone** sets both axes with one slider. When the two axes differ, it shows the larger value.
- **Sensitivity** gives both axes the same response curve.
- **Center** has **Calibrate Center**, which corrects a stick that rests off center.

**More** opens the rest: the center point, the shape of the deadzone and each axis on its own, the range, the [steering modes](../guides/steering.md) and a curve for each axis. A source can also have shaping of its own on its line in **Mappings**. That runs before the settings here. See [source shaping](mappings.md#source-shaping).

## Stop a stick that drifts

A device starts with a deadzone of 0%. For a worn stick:

1. Put the controller down and take your hands off the stick.
2. Click **Calibrate Center**. It takes about half a second.
3. Read the two **Output** numbers in the live view. `0 (50.0%)` is the center.
4. If a number still moves, raise **Deadzone** by 1% at a time until both stay at `0 (50.0%)`.

## Parameter reference

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Center Offset X**, **Center Offset Y** | -100 to 100% | 0% | Is added to the stick's reading before everything else |
| **Deadzone Shape** | Six shapes | Scaled Radial | The form of the area that is ignored |
| **Deadzone X**, **Deadzone Y** | 0 to 100% | 0% | How far the stick moves before anything goes out |
| **Anti-Deadzone X**, **Anti-Deadzone Y** | 0 to 100% | 0% | The output that a push starts with |
| **Linear** | 0 to 100% | 0% | Takes the anti-deadzone back again |
| **Sensitivity X**, **Sensitivity Y** | A preset or your own curve | Linear | How the output grows from the deadzone to a full push |
| **Calibrate Boundary** | | Not calibrated | Measures the edge that the stick reaches |
| The four range rows | 1 to 100% | 100% | The push that counts as full, for each direction |

## Processing order

1. The center offset is added.
2. If the boundary is calibrated, the stick's real reach is stretched to a circle.
3. The deadzone drops what lies inside its shape, and the range rows decide what counts as full.
4. The curve of each axis bends the result.
5. The anti-deadzone lifts it.

## Deadzone shapes

Pick the shape in **Deadzone Shape** under **More**.

| Shape | What it ignores | What comes out at its edge | Good for |
|---|---|---|---|
| **Scaled Radial** | A circle around the center, or an ellipse when X and Y differ | Starts at 0% and grows to full | Most games |
| **Radial** | The same circle | Jumps to where the stick stands | Games that rescale the stick themselves |
| **Axial** | Each axis on its own, which forms a cross | Each axis starts at 0% | Menus, 2D games, straight lines |
| **Hybrid** | The circle, then a wedge along each axis | Starts at 0% | Aiming that has to stay level |
| **Sloped Scaled Axial** | A wedge along each axis | Starts at 0% | Straight lines with a stick that does not drift |
| **Sloped Axial** | The same wedges | Jumps to where the stick stands | The same, in a game that rescales the stick itself |

A wedge ignores one axis while you push the other much further. With **Deadzone Y** at 15%, a push to the right ignores up and down until they pass 15% of the push to the right.

The two sloped shapes filter almost nothing near the center, so they do not stop drift. Use **Hybrid** when you want both.

The shapes with a circle need both **Deadzone X** and **Deadzone Y** above 0%. If one of them is 0%, the circle has no area and drift gets through.

## Anti-deadzone

Many games ignore small stick movements themselves. **Anti-Deadzone X** and **Anti-Deadzone Y** start the output above that, so the game reacts as soon as the stick leaves PadForge's deadzone. With both at 20%:

| Stick | Output |
|---|---|
| Inside the deadzone | 0% |
| Just past it | 20% |
| In between | 20 to 100% |
| Full push | 100% |

The two axes are lifted together, so a push keeps its direction. Only **Axial** lifts each axis on its own.

To find the value:

1. Set the deadzone first. With a deadzone of 0%, the smallest drift at rest goes out at the full anti-deadzone value.
2. Push the stick slowly and watch the game.
3. If **Output** moves and the game does not, raise both rows by 5%. Most games need 5 to 10%, and a game that swallows small aim corrections needs 15 to 25%.
4. Stop as soon as the game reacts. Every percent above that is taken from the fine control you have left.

## Linear response

**Linear** takes the anti-deadzone back. At 50%, an anti-deadzone of 20% works like one of 10%. At 100% it is gone. With an anti-deadzone of 0%, **Linear** does nothing.

## Sensitivity curves

The curve decides how fast the output grows between the edge of the deadzone and a full push. **Sensitivity** in the first rows sets both axes. **Sensitivity X** and **Sensitivity Y** under **More** set one axis each, and the first row then shows **Custom**.

### Presets

| Preset | A quarter of the way gives | Half | Three quarters | Good for |
|---|---|---|---|---|
| **Linear** | 25% | 50% | 75% | The stick as it is |
| **Smooth** | 6% | 20% | 56% | Fine control near the center |
| **Aggressive** | 44% | 80% | 94% | Fast reactions |
| **Instant** | 94% | 98% | 100% | A stick that works like a button |
| **S-Curve** | 6% | 50% | 94% | Fine aim and fast turns on one stick |
| **Delay** | 2% | 6% | 17% | Very fine aim, with full speed only at the rim |

**Custom** stands for a curve that you drew. Picking it from the list changes nothing.

Each axis goes through its own curve, so a soft curve slows diagonals down. At the rim on a diagonal each axis stands at 71%, and **Smooth** turns that into 49%.

### Interactive editor

Each axis has a chart under **Sensitivity Curves**. The input runs from left to right and the output from bottom to top, with the center of the stick in the middle. The points stand in the right half, and the left half mirrors them. A dot shows where the stick is now.

- Double-click an empty spot to add a point.
- Drag a point to move it. The line follows when you let go.
- Right-click a point to remove it. On a touch screen, rest a finger on it.

The two end points stay, and they move only up and down. Pull the right one down to cap the output: at 80%, a full push sends 80%.

The keyboard works too. Left and Right pick a point, Up and Down move it by 1%, Page Up and Page Down by 10%, and Shift with Left or Right moves it sideways. Insert adds a point, and Delete removes one.

## Center offset calibration

A worn stick often rests a little off center. A large deadzone hides that and costs travel. The offset moves the reading back to the middle, so a small deadzone is enough.

**Calibrate Center** reads the stick 15 times in half a second and writes the opposite of the average into **Center Offset X** and **Center Offset Y** under **More**. Leave the stick alone while the button says **Sampling…**.

You can also set the two rows by hand. A positive **Center Offset X** moves the output to the right. A positive **Center Offset Y** moves it up on Xbox, PlayStation and Keyboard + Mouse controllers, and down on Nintendo and Extended controllers.

An offset leaves one side short. With an offset of -5% on X, a full push to the right ends at 95%. **Calibrate Boundary** gets the rest back, and so does **Max Range X (Right)** at 95%.

## Range

**Range** under **More** has two tools for a stick that does not reach full output, or that should reach it earlier.

### Calibrate Boundary

![The Range group under More, with the button Recalibrate Boundary, the text Circularity 97% and the four range rows. The live view above shows the measured edge as an outline inside the outer ring.](../images/stick-deadzones-range.webp)

Few sticks reach a perfect circle, and a worn one reaches less on one side. **Calibrate Boundary** measures the edge and stretches it to a circle, so that every direction reaches full output.

1. Click **Calibrate Boundary**.
2. Turn the stick slowly around its rim. The button counts down the parts of the circle that are missing, from 360.
3. When it asks for one more lap, keep turning until it stops. It needs at least two full turns.

A second click ends the measurement early, and after 30 seconds it ends by itself. A sweep that covers less than half of the rim is thrown away.

The live view then shows the measured edge as an outline, and **Circularity** says how round it is. **Recalibrate Boundary** measures again. The round arrow beside the button clears the calibration.

The button is there for the first two sticks of a controller. The two pointer sticks of a Keyboard + Mouse controller and the third and fourth stick of an Extended controller have only the range rows.

### Directional range caps

Four rows say how far the stick has to go for full output: **Min Range X (Left)**, **Max Range X (Right)**, **Min Range Y (Down)** and **Max Range Y (Up)**. With 85%, a push of 85% already counts as full. A cap at or below the deadzone counts as 1% above it.

## Live preview

| In the view | What it is |
|---|---|
| **Raw** | Where the stick stands, before any setting |
| **Output** | What goes out, after all settings |
| **Deadzone** | The area that is ignored, in the shape you picked |
| **Peak** | The farthest that **Output** went in the last few seconds |

The numbers give each axis in the stick's own units and in percent, with 50% at the center. On the Y axis the two lines count in opposite directions: when you push up, **Raw** goes to 0% and **Output** to 100%.

Inside the deadzone the **Output** dot waits at the center, and then it starts at the deadzone's edge. The numbers beside it are the exact output.

On Xbox and PlayStation controllers, the view and both calibrations read the left and right stick of the picked controller itself, whatever your mappings send there. If you swapped the sticks in **Mappings**, set the offsets by hand. For the other types they read what the mappings send.

### What the preview tells you

| Do this | Look at |
|---|---|
| Let go of the stick | Both **Output** numbers stay at `0 (50.0%)`. If they do not, calibrate the center or raise the deadzone. |
| Push slowly outward | The place where the **Output** dot leaves the center is the edge of the deadzone. |
| Turn the stick along its rim | **Output** reaches the outer ring everywhere. Where it does not, calibrate the boundary or lower the cap of that side. |

## Setting values

A slider applies while you drag it. A typed number applies when you leave its box with Tab or a click, and Enter alone does not apply it. Many rows under **More** have a second box with the raw value, where 32768 is 100%.

The round arrow at the end of a row puts that row back to its default. **Reset All** in the head of the card puts back the whole card, with both calibrations and the steering mode.

## Recommended settings by genre

These are starting points. Fine-tune them in the game.

| | Deadzone | Anti-deadzone | Shape | Sensitivity |
|---|---|---|---|---|
| Shooter, movement | 5 to 8% | 0 to 5% | Scaled Radial | Linear or Smooth |
| Shooter, aiming | 3 to 6% | 10 to 20% | Hybrid or Scaled Radial | S-Curve or Smooth |
| Racing, steering | 3 to 8% | 0% | Scaled Radial | Smooth |
| Flight, pitch and roll | 2 to 5% | 0% | Scaled Radial | Smooth |
| Platformer | 8 to 15% | 5 to 15% | Scaled Radial or Axial | Linear or Aggressive |
| Menus and strategy | 15 to 25% | 10 to 20% | Axial | Linear |

## Mouse and scroll speed

On a Keyboard + Mouse controller the two cards are **Mouse Movement** and **Scroll Wheel**. Their output is a speed: a full push moves the mouse by 1,200 counts a second and turns the wheel by about 33 notches a second. The mouse settings of your computer decide how far the pointer goes for a count.

**Speed** (0.1 to 5.0 ×, default 1.0 ×) multiplies the output, which cannot go past those two limits. At 2.0 × the pointer is at its top speed with the stick about halfway. At 0.5 × its top speed is 600 counts a second.

**Mouse Movement** always has a deadzone, because a drifting stick would keep the pointer moving. While **Deadzone** shows 0%, a deadzone of 10% is at work, and the live view does not show it. Any value above 0% replaces it. **Scroll Wheel** has no hidden deadzone, and the center offset does nothing on it.

Two more rows stand under **More** on **Mouse Movement**:

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Momentum** | On or off | Off | The pointer rolls on after a flick, like a trackball |
| **Momentum Glide** | 0.80 to 1.00 | 0.90 | How long it rolls |

A flick of at least 25% starts the roll, at the speed of the strongest push in the last tenth of a second. If you guide the stick back slowly, the pointer stops where it is. From full speed it rolls for half a second at 0.90 and a quarter of a second at 0.80. At 1.00 it rolls until you move the stick again.

## Flick Stick

![The Both Sticks card of a Keyboard + Mouse controller with the Flick Stick line open, from Dots per 360° down to Allow Flick on Engage.](../images/stick-deadzones-flick-stick.webp)

Flick Stick turns a stick into a compass for games that aim with the mouse. Push the stick in a direction and the camera turns to face it. Keep the stick at the rim and move it around, and the camera turns with it. It turns left and right only, so most players add [gyro aiming](../guides/gyro.md) for up and down.

It needs a Keyboard + Mouse controller:

1. Go to **Keys & Mouse** and open the **Source** list of the **Mouse X** row.
2. Pick **Flick Stick (Right Stick)** or **Flick Stick (Left Stick)**. For a touchpad, the group **(Any Device)** has **Flick Stick (Touchpad 1)**, where the finger's place counts as the stick.
3. Go to **Sticks & Triggers**, find the **Both Sticks** card and open **Flick Stick**.
4. Flick the stick fully to the right in the game. If the camera turns less than a quarter turn, raise **Dots per 360°**. If it turns more, lower it.

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Dots per 360°** | 100 to 100,000 | 14,400 | The mouse counts of one full turn in your game |
| **Flick Time** | 0.01 to 2 seconds | 0.1 | How long a flick takes, whatever its angle |
| **Flick Threshold** | 0.1 to 1 | 0.9 | How far you push before a flick starts. The camera follows the rim until the stick falls below 90% of this. |
| **Snap Angle** | **No Snapping**, **Forward Only**, **180 Degrees**, **90 Degrees**, **60 Degrees**, **45 Degrees** | No Snapping | Rounds each flick to one of these steps. **Forward Only** turns nothing on a flick and leaves the turn along the rim. |
| **Snap Strength** | 0 to 1 | 1 | How far a flick is pulled to the step. 0 turns snapping off. |
| **Front Angle Deadzone** | 0 to 180° | 0° | A flick within this angle of straight ahead turns nothing |
| **Sweep Smoothing** | -1 to 0.5 | -1 | Smooths the turn along the rim. -1 is automatic and 0 is off. |
| **Rotation Offset** | -180 to 180° | 0° | Turns the whole compass, clockwise when positive |
| **Allow Flick on Engage** | On or off | Off | Fires a flick when a [shift layer](../guides/shift-layers.md) with this row opens while the stick is already pushed |

The deadzone, the curve and **Speed** of the cards above do not touch Flick Stick. On a shift layer, a turn stops as soon as the layer closes.

## Sticks on Nintendo and Extended controllers

These types name their cards **Stick 1**, **Stick 2** and so on, and there are as many as the virtual controller has sticks. On an Extended controller you can change the number: open **Mappings**, turn on **Customize** on the **Extended Controller** card and set **Sticks**. Every stick takes two of eight axes and every trigger one. For four sticks, set **Triggers** to 0 first.

## What has been tried

The deadzone has run on a real Raspberry Pi with a real controller, and a computer read the result over the cable. The other settings on this page have run with a stand-in, a program that sends what a controller is documented to send.

## Related pages

- [Trigger Deadzones](trigger-deadzones.md): the same settings for triggers.
- [Button and Axis Mappings](mappings.md): decide which stick drives which output.
- [Steering](../guides/steering.md): use a stick as a steering wheel.
- [Gyro](../guides/gyro.md): aim by moving the controller.

*Last updated for PadForge Embedded 7.0.0.*
