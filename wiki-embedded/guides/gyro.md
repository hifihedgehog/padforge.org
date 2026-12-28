# Gyro

*Aim and steer by moving your controller, or pass its motion on to a game or an emulator.*

![The Gyro card of a DualSense on the controller's page. Motion Passthrough, Calibration and the two sensitivities stand over a horizon and the turning speeds of Pitch, Yaw and Roll. Below are the lines Grip, Engage, Response Shaping, Reference Frame, Motion Steering and Gyro Tilt.](../images/gyro-card.webp)

The motion of your controller can go two ways, and both at once if you like:

- The game or an emulator reads the motion sensor of the virtual controller. PlayStation controllers have one, and so do most Nintendo ones. PadForge connects your controller's sensor to it when you assign the controller, so there is nothing to set up. [Motion Passthrough](#motion-passthrough) says what the game gets.
- PadForge turns the motion into the movement of a mouse or a stick. The game needs to know nothing about motion. Most of this guide is about that way.

## Set up gyro aiming

### With the mouse

Use this way when the game accepts a mouse. The pointer follows how far you turn the controller, even in a fast flick.

1. Add a virtual controller of the type **Keyboard + Mouse** and assign your controller to it too. [Add a keyboard and a mouse](several-controllers.md#add-a-keyboard-and-a-mouse) has the steps and says what fits beside it on the cable.
2. Open the page of this virtual controller, go to **Keys & Mouse** and click **List**. Open the row **Mouse X** and pick **Gyro Yaw** as its source. On **Mouse Y**, pick **Gyro Pitch**.
3. On the same page, go to **Motion & Touch** and open **Engage** on the card **Gyro**. Pick a button at **Aim Engage Button**, for example the left trigger. The gyro now moves the pointer only while you hold it.

Turn the controller to the left, and the pointer goes left. Raise its front, and the pointer goes up.

### With the right stick

Use this way for a game that accepts only a controller.

1. Open the page of your virtual controller, go to **Mappings** and click **List**. Open the row **Right Stick X**, click **Add Source** and pick **Gyro Yaw**. On an Xbox or a PlayStation controller the row is in the group **Right Stick**, which starts folded. On most Extended ones it is called **Stick 2 X**.
2. On **Right Stick Y**, add **Gyro Pitch** and turn on its **Invert**. Raising the front then looks up.
3. Go to **Motion & Touch** and pick an **Aim Engage Button** as above.

The stick keeps working, and the stronger of the two counts at each moment. The starter profile [Gyro Aim](starter-profiles.md#gyro-aim-engages-on-the-left-trigger) has all of this ready on an Xbox controller.

A stick follows your hands less closely than the mouse. At 1.00× it is at its end when you turn the controller at 500° a second, and the game decides how fast the view then turns. Slow turns can get lost in two places:

- The deadzone on the [stick's card](../features/stick-deadzones.md) counts for the gyro as well. At a deadzone of 10%, turns below about 50° a second do nothing at 1.00×.
- Many games ignore the first part of a stick's travel. [Anti-Deadzone X and Y](../features/stick-deadzones.md#anti-deadzone) on the same card start the output above that part.

### To steer

Put **Gyro Tilt X** on **Left Stick X** in the same way. The stick then follows how far you tilt the controller to the side. Set **Full Tilt Range** under [Gyro Tilt](#gyro-tilt) to 45° to begin with. [Steering](steering.md) has the other ways to steer.

---

## When the card shows

Open the page of the virtual controller and go to **Motion & Touch**. The card **Gyro** is there when the device picked under **Driven by** has a gyroscope or an accelerometer. [Devices](../features/devices.md#gyroscope) shows both under **Test Inputs**. A DualSense, a DualShock 4, the Pro Controllers and Joy-Cons of the Switch and the Switch 2, a Steam Controller and [a phone with the Web Controller](web-controller.md#phone-motion) have them. [Some Sony headphones](../features/headset-motion.md) have a gyroscope alone.

The live view shows what arrives now, after the calibration and the grip and before the other settings. The three numbers are degrees a second:

| | The movement | A plus sign means |
|---|---|---|
| **Pitch** | The front of the controller goes up or down | Up |
| **Yaw** | The controller turns flat, like a plate on a table | To the left |
| **Roll** | The controller leans to one side, like a steering wheel | To the left |

The horizon and **Live Accelerometer** come from the accelerometer, in g. A controller that lies still reads about 1 g on the axis that points up.

A device with an accelerometer and no gyroscope, such as a Wii Remote without Motion Plus, cannot measure turning. Its card has only the horizon, **Live Accelerometer**, **Grip**, **Motion Steering** and **Gyro Tilt**.

## Motion Passthrough

This choice decides what a game, an emulator or the [Motion Server](../features/motion-server.md) gets from the gyro:

| Choice | What the game gets |
|---|---|
| **Raw** | The motion with the calibration and the grip. The default. |
| **Tuned** | The motion after your settings on this card: the engage gates, the reference frame, smoothing, deadzone, sensitivities, inverts, curve and acceleration |

Leave it at **Raw** when the game has gyro settings of its own, and for every emulator. An emulator adds up how far the controller has turned. **Tuned** takes the deadzone, 3° a second by default, off every turn, and the emulated controller drifts away from the one in your hand.

The accelerometer is never tuned. With **Player** or **World** as the reference frame, the tuned motion has no roll. Your mappings to a mouse or a stick always use the settings of this card, whatever you pick here.

PlayStation and Nintendo controllers pass the motion on, and so do the Valve and SInput presets of an Extended controller. [Motion sources](../features/mappings.md#motion-sources) has the rows and names the presets that lack it.

## Calibration

A gyro at rest rarely reads zero, and without a correction the aim creeps. PadForge measures the error by itself. When you assign a controller that it has not measured yet, it reads the sensor for 1.5 seconds. If the controller moves meanwhile, it tries again after 15 seconds, three times in all. So put a new controller down for a moment.

If the aim creeps later, put the controller on a table and press **Calibrate Gyro**. The line below says *Calibrating… hold still* and then the time of the last calibration. *Couldn’t calibrate. Set the controller down and try again.* means that the controller moved. **Reset Calibration** deletes the measurement and starts the automatic one again.

- Put both halves of a pair of Joy-Cons down. One press measures them both.
- A DualShock 3 needs the button once, because its error is often too large for the automatic measurement. The calibration belongs to that one controller, and a second DualShock 3 needs its own.
- On every other controller, PadForge refuses an error above about 8.6° a second, also with the button. If the message comes back although the controller lies still, its sensor is further off than that.

## Sensitivity

### Horizontal and Vertical

| Slider | Works on | Range | Default |
|---|---|---|---|
| **Horizontal Sensitivity** | Turning left and right and leaning, which is yaw and roll | 0.10× to 10.00× | 1.00× |
| **Vertical Sensitivity** | Raising and lowering the front, which is pitch | 0.10× to 10.00× | 1.00× |

They count for all gyro mappings of this controller on this virtual controller. The tilt sources do not use them.

On the mouse, 1.00× moves the pointer by about 30 counts for each degree that you turn. A count is the smallest step that a mouse reports, and the game's own mouse sensitivity decides how far the view goes with it. On a stick, 1.00× is a full push at 500° a second, and 2.00× gets there at 250°.

The next three are under **More**.

### Units

**Units** offers **Multiplier**, the default, and **Degrees per Screen Turn**. With **Degrees per Screen Turn** the number box beside each sensitivity slider shows and takes the degrees that you turn the controller for one full turn, 36 to 3600. The sliders always move the multiplier. The last two lines under **More** show the other unit, for example `≈ 360° per turn` at 1.00× and `≈ 144° per turn` at 2.50×. That is how far you turn the controller for one full turn of the view, in a game that turns once for 10,800 mouse counts.

### Invert Pitch (Y), Invert Yaw (X), Invert Roll (X)

Each of these switches turns one direction around for all gyro mappings of this controller at once. The **Invert** of a source in **Mappings** does it for that source alone. With both on, they cancel each other. **Gyro Horizontal (Yaw + Roll)** follows the switch of yaw or of roll, whichever is faster at the moment.

### Real-World Calibration

This is one more factor on both sensitivities, from 0 to 2, to fit the gyro to one game. 0, the default, and 1.00 change nothing. Turn the controller by a quarter turn and watch the view. If the view turned half as far, set 2.00. If it turned twice as far, set 0.50. For a larger difference, use the two sensitivities.

## Grip

PadForge assumes that you hold the controller flat with its front toward the screen. If you hold it another way, open **Grip** and pick it at **Held As**:

| **Held As** | How you hold the controller |
|---|---|
| **Pointing** | Front toward the screen, buttons up. The default, and right for every ordinary gamepad. |
| **Sideways, Face Up** | Front end to the left, buttons up, like a Wii Remote that is used as a small gamepad |
| **Wii Wheel, Face Toward You** | Front end to the left, buttons toward you, as in the Wii Wheel |
| **Upright** | Front end to the ceiling, buttons toward you |

The choice turns the gyro, the accelerometer and the tilt together, for your mappings, for the virtual controller and for the [Motion Server](../features/motion-server.md). Turning left and right is **Yaw** in every hold, and steering with the wheel is **Roll**. In the two sideways holds the D-pad turns as well, so that up is up in your hands.

After a change, hold the controller still for a moment. PadForge takes that position as the new center for [lean and tilt](#rate-versus-tilt). The calibration stays valid. A Nunchuk keeps its own direction, because the other hand holds it.

## Engage gates

![The line Engage, open on the Gyro card. Aim Engage Button is set to the left trigger and Engage Mode to Hold, and the rows for Easy Aim Threshold, Engage Stick, Engage Direction, Gyro On and Re-Center When Gyro Turns On stand around them.](../images/gyro-engage.webp)

Without a gate the gyro is on all the time. The line **Engage** has three: **Easy Aim Threshold**, **Aim Engage Button** and **Gyro On**. The gyro is on while every gate that you set is open. The gates work on the turning sources and on the motion that **Tuned** passes on. **Gyro Tilt**, **Gyro Lean** and **Motion Lean** ignore them.

### Easy Aim Threshold

Turns the gyro on while you push a stick. At 0%, the default, the gate is not used. From 1 to 100%, the gyro is on while the stick is pushed at least that far. The stick counts before its deadzone, so a light push that the game ignores can turn the gyro on.

This works on every type of virtual controller. On one without that stick, PadForge goes by the stick of your own controller.

A gyro on the same stick does not count as a push, so the aim ends when you let go of the stick. A tilt or a lean on that stick does count.

### Engage Stick / Engage Direction

**Engage Stick** is **Right Stick**, the default, **Left Stick** or **Either Stick**. They are the sticks of the virtual controller, as your mappings move them.

**Engage Direction** is **Full** at first, and every direction counts. **Horizontal (X)** and **Vertical (Y)** count one axis. **Left (X-)**, **Right (X+)**, **Down (Y-)** and **Up (Y+)** count one direction.

### Aim Engage Button

Pick the button that turns the gyro on, or click the record button beside the list and press it on your controller. A trigger counts from half its travel. A virtual controller has one such button for the gyros of all its devices, and one **Gyro On**. If you set one for several devices, the first of them under **Driven by** counts.

### Engage Mode

| **Engage Mode** | The gyro is on |
|---|---|
| **Hold** | While you hold the button. The default. |
| **Toggle** | From one press to the next. It is off after a start of the Pi and after a change of the profile. |
| **Release to Aim** | While you do not hold the button. Hold it to bring the controller back to the middle without moving the view, as you lift a mouse. |

Without an **Aim Engage Button** the mode does nothing. The gyro is then on until a macro [turns it off](#macro-control).

### Gyro On

This gate can be different on each [shift layer](shift-layers.md).

| **Gyro On** | The gyro is on |
|---|---|
| **Always On** | All the time. The default. |
| **While Held** | While you hold the buttons |
| **While Not Held** | While you do not hold them |
| **Toggle on Each Press** | From one press to the next, and off at first |
| **Same as Base** | As on Base. Only shift layers offer it, and they start with it. |

The three choices that use buttons show the list **Gyro On Buttons**. Check the buttons there. **Needs** says whether **Any Button** of them is enough or **Every Button** has to be held. A press counts on any controller that drives this virtual controller. With no button checked, the gyro is always on.

If the virtual controller has shift layers, **Layer** picks the one whose **Gyro On**, **Gyro On Buttons** and **Needs** you see. Each layer remembers its own toggle.

**Re-Center When Gyro Turns On** is off by default. It takes the way you hold the controller as the new center of **Gyro Tilt**, **Gyro Lean** and **Motion Lean** each time the gyro turns on.

## Response Shaping

| Setting | What it does | Range | Default |
|---|---|---|---|
| **Deadzone** | Slower turning does nothing. It is subtracted from faster turning, so there is no jump at its edge. | 0 to 30° a second | 3° |
| **Tightening** | Below this speed the gyro is averaged, which takes out the trembling of your hands. | 0 to 30° a second | 3° |
| **Smoothing Threshold** | Above this speed nothing is averaged, so fast turns stay precise. Between the two, PadForge blends. | 0 to 30° a second | 8° |
| **Smoothing Window** | How long the average is. Longer is calmer and slower to follow. | 10 to 200 ms | 50 ms |
| **Acceleration** | Strengthens fast turns more than slow ones | 0 to 5 | 0 |
| **Output Curve** | Bends the response | Five curves | **Linear** |

With **Tightening** and **Smoothing Threshold** at 0, nothing is averaged. The order is smoothing, deadzone, sensitivity, curve, acceleration.

### Acceleration

The gyro is multiplied by `1 + Acceleration × speed / 500`, with the speed in degrees a second at 1.00×. At 2, a turn of 50° a second becomes 1.2 times as strong, and one of 500° a second 3 times.

### Output Curve

All five curves agree at 500° a second at 1.00×. They differ below that:

| **Output Curve** | At 50° a second, compared with **Linear** |
|---|---|
| **Relaxed** | About 3 times |
| **Wide** | About a third |
| **Aggressive** | A tenth |
| **Extra Wide** | About a thirtieth |

## Reference frames

The line **Reference Frame** has one row, **Space**. It decides what counts as left, right, up and down:

| **Space** | What it does |
|---|---|
| **Local** | Goes by the controller itself, so the directions tilt with your hands. The default. |
| **Player** | Takes left and right from the room. Turning to the left is left, also with the front raised. Up and down stays the controller's own. |
| **World** | Takes up and down from the room as well. Up and down fades out when the controller lies on its side. |

Try **Player** if the view runs slanted while you hold the controller at an angle. With **Player** and **World**, PadForge takes a few seconds to follow when you change how you hold it, and the source **Gyro Roll** does nothing.

## Motion Steering

The source **Motion Lean** steers when you tilt the controller like a wheel. This line has its settings, **Lean Inner Deadzone**, **Lean Outer Deadzone** and **Controller Orientation**. [Steering](steering.md#motion-lean) explains them.

## Gyro Tilt

The sources **Gyro Tilt X** and **Gyro Tilt Y** push a stick for as long as you hold the controller tilted.

| Setting | What it does | Range | Default |
|---|---|---|---|
| **Full Tilt Range** | The tilt that pushes the stick all the way | 1 to 90° | 25° |
| **Tilt Deadzone** | A tilt up to here does nothing. It is subtracted, so there is no jump at its edge. | 0 to 89° | 0° |

The center is the way you held the controller when PadForge first read it after it connected. A change of the profile or of the grip takes a new center, and so does the macro step [Gyro Recenter](macros.md#gyro-recenter).

## Pitch and Roll Simulation

Only a DualShock 3 has this line. Its gyro measures turning to the left and right and nothing else. The switch on the line works out the other two from the accelerometer, for your mappings, for the virtual controller and for the Motion Server. It is off by default.

An accelerometer cannot tell a push from a tilt. If you move the controller sideways without turning it, that reads as a short rotation. **Simulation Smoothing** sets how long the sensor is averaged, from 20 to 250 ms, 100 ms by default. Longer is steadier and slower to follow.

In the holds **Upright** and **Wii Wheel, Face Toward You**, a DualShock 3 cannot measure turning left and right at all. [DualShock 3](../devices/dualshock-3.md) has the rest about this controller.

## Compass

Only a Joy-Con 2 has this line. PadForge reads its magnetometer. A gyro drifts slowly to one side, and the compass pulls the aim back.

1. Open the line and press **Calibrate Magnetometer**.
2. Turn the Joy-Con through all directions for about ten seconds, as if you drew figure eights. PadForge does not check that you reached them all.
3. Press the button again. It now reads **Finish Calibration**. The line beside it then gives the time of the calibration, or says **Not done** when too little came in from the magnetometer. The calibration before it stays then.
4. Turn on the switch on the line. It is off by default and does nothing without a calibration.

The compass corrects left and right in your mappings while **Held As** is **Pointing** or **Sideways, Face Up**. It leaves out readings that something magnetic nearby disturbs. The motion that a game reads itself is not corrected.

---

## Macro control

Two steps of a [macro](macros.md) work on the gyro:

- [**Set Gyro Engaged**](macros.md#set-gyro-engaged) turns it on or off with **Toggle**, **On** or **Off**. It works beside the **Aim Engage Button**, and the gyro is on when either of the two says so. With a button, **Off** ends only what a macro has turned on. Without one the gyro is on until the step first runs, and from then on the step decides. Once no macro with this step is turned on, the button alone decides again, and without a button the gyro is on.
- [**Gyro Recenter**](macros.md#gyro-recenter) takes the way you hold the controller now as the new center of **Gyro Tilt**, **Gyro Lean** and **Motion Lean**. It also levels what the rows [Motion Pitch, Yaw and Roll](../features/mappings.md#motion-pitch-yaw-and-roll) have turned.

A change of the profile turns off what a toggle or a macro has turned on. Without an **Aim Engage Button** it turns the gyro on again.

## Output routing

The card has no switch for the mouse or the stick. The rows in **Mappings** decide where the motion goes, and one source can stand on several rows. These are the directions without **Invert**:

| Source | You | **Mouse X**, **Mouse Y** | A stick |
|---|---|---|---|
| **Gyro Yaw** | turn to the left | Left | Left |
| **Gyro Horizontal (Yaw + Roll)** | turn to the left, holding it flat or upright | Left | Left |
| **Gyro Pitch** | raise the front | Up | Down |
| **Gyro Roll** | lean to the right | Left | Left |
| **Gyro Tilt X**, **Gyro Lean X**, **Motion Lean** | hold it leaned to the right | Right | Right |
| **Gyro Tilt Y**, **Gyro Lean Y** | hold the front raised | Down | Down |

If a direction is wrong for you, turn on **Invert** for that source in its row.

When a gate closes, the stick goes back to the center and the pointer stands still. A tilt source moves the pointer at a speed, as a stick does. The gyro can also press a button or a key, at the source's [Axis-to-Button Deadzone](../features/mappings.md#axis-to-button-deadzone). With **Half** on, one direction alone counts there: the front going up, a turn to the left or a lean to the right. **Invert** picks the other one.

## Rate versus tilt

There are two kinds of sources:

- **Gyro Pitch**, **Gyro Yaw**, **Gyro Roll** and **Gyro Horizontal (Yaw + Roll)** follow how fast you turn. When you stop, the stick goes back to the center and the view stays where it is. Use them to aim.
- The tilt sources follow how far the controller is tilted. The stick stays out as long as you hold the tilt. Use them to steer or to fly.

| Tilt source | Full push | Its settings |
|---|---|---|
| **Gyro Tilt X**, **Gyro Tilt Y** | At 25° | [Gyro Tilt](#gyro-tilt) |
| **Gyro Lean X**, **Gyro Lean Y** | At 90° | **Sensitivity** of the source in its row |
| **Motion Lean** | At 45° | [Motion Steering](#motion-steering) |

**Gyro Tilt** follows your hands at once on a controller with a gyroscope. **Gyro Lean** and **Motion Lean** are averaged for a long time and need several seconds to reach a new tilt.

No tilt source follows turning to the left and right. Gravity stays the same when you turn a controller flat.

Steam has the same two kinds. Its *Gyro to Joystick Camera* is a turning source on a stick, and its *Gyro to Joystick Deflection* is **Gyro Tilt**.

## Pairs of Joy-Cons

The plain gyro sources read the average of both halves. **Left Joy-Con Gyro Yaw**, **Right Joy-Con Gyro Yaw** and their kin read one half. The settings of this card count for both halves. The numbers in the live view, and the motion that a game reads itself, come from the right half. [Left Joy-Con motion](../devices/wii-controllers.md#left-joy-con-motion) has every source and says how to pass on the left half.

## Pairing with Flick Stick

[Flick Stick](../features/stick-deadzones.md#flick-stick) turns the view with a stick and leaves up and down to the gyro. On a **Keyboard + Mouse** controller, put **Flick Stick (Right Stick)** on **Mouse X** and **Gyro Pitch** on **Mouse Y**. Add **Gyro Yaw** to **Mouse X** if the gyro is to aim to the sides as well. The two add up.

## Per-mapping tuning

A gyro source has a **Sensitivity** of its own in its row, from 0.1 to 10. It is multiplied with the one on the card. Use it when one mapping should feel different from the others.

Its **Acceleration**, from 0 to 5, comes on top of the card's. On a mouse row a faster turn always moves the pointer farther, also with an **Anti-Deadzone** in the row. An **Outer Range** there is where the pointer reaches its full speed, that of a turn of 500° a second at 1.00×.

## Gyro in an imported profile

Profiles from the [Steam Workshop](steam-workshop-import.md#gyro) and from [other programs](profile-import.md) bring their gyro along. The settings that belong to your controller, such as the deadzone and the button, move onto this card when you assign the controller. What you have changed there yourself stays. If the gyro of an imported profile does nothing, look at **Engage** first.

## What the settings belong to

All settings of the card, the calibration too, belong to one device on one virtual controller, in the current profile. The same controller can feel different on a second virtual controller. If you take the controller off a virtual controller, its settings there are deleted, and a new assignment starts with the defaults.

## Reset buttons

Each setting has a reset button of its own. **Reset All** stands on the card and on some of its lines:

| **Reset All** on | What it puts back |
|---|---|
| The card | **Motion Passthrough**, the two sensitivities and everything under **More**. The calibration and the lines below stay. |
| **Engage** | All its rows, and **Gyro On** on every layer |
| **Response Shaping**, **Motion Steering**, **Gyro Tilt**, **Pitch and Roll Simulation** | All rows of that line |

## Suggested starting points

| Setting | Aiming with the mouse | Aiming with the right stick |
|---|---|---|
| **Space** | **Player** | **Player** |
| **Horizontal Sensitivity** | 1.00× | 2.50× |
| **Vertical Sensitivity** | 1.00× | 1.50× |
| **Deadzone** | 3° | 5° |
| **Tightening** | 3° | 5° |
| **Smoothing Threshold** | 8° | 12° |
| **Acceleration** | 0 | 0.50 |
| **Output Curve** | **Linear** | **Wide** |

Change one value at a time and watch the view. **Wide** makes slow turns weaker. If they get lost in the game, pick **Linear**.

## If something is off

| What you see | What to do |
|---|---|
| The gyro moves nothing | Look at [Engage](#engage-gates). Every gate that is set has to be open. |
| The view creeps while the controller lies still | [Calibrate](#calibration) the gyro |
| A direction is wrong | Turn on **Invert** for that source. See [Output routing](#output-routing). |
| The view runs slanted | Check [Grip](#grip), then try **Player** under [Reference frames](#reference-frames) |
| Slow turns do nothing on a stick | See [With the right stick](#with-the-right-stick) |
| The controller in an emulator drifts away from yours | Set [Motion Passthrough](#motion-passthrough) to **Raw** |
| A tilt source rests off center | Give a button a macro with [Gyro Recenter](macros.md#gyro-recenter) |

## What has been tried

On a Raspberry Pi 400, the settings of this card, the gyro sources and the two macro steps have run with a stand-in, a program that sends what a real controller is documented to send. PadForge measured the gyro of a real DualSense when it was added. Nobody has pressed **Calibrate Gyro** on a Pi yet, or aimed in a game through one with a real controller.

## Related pages

- [Mappings](../features/mappings.md): all sources, and several of them on one row
- [Steering](steering.md): steer by tilting the controller or with a stick
- [Flick Stick](../features/stick-deadzones.md#flick-stick): turn the view with a flick of the stick
- [Motion Server](../features/motion-server.md): send the motion to an emulator over the network
- [Wii Controllers](../devices/wii-controllers.md): holds, the Nunchuk and the Joy-Cons

*Last updated for PadForge Embedded 7.1.0.*
