# Trigger Deadzones

*Set where a trigger starts and ends, get past a game's own deadzone, and turn a button into a trigger with levels.*

![The card of the right trigger with a range of 8 to 60%. The curve is flat at the left and at the top, the bars Raw and Output stand under it, and an arc beside them shows the pull as a dial.](../images/trigger-deadzones-card.webp)

Open the controller's page and go to **Sticks & Triggers**. Each trigger has a card of its own, and its settings belong to the device that is picked under **Driven by**.

| Virtual controller | Trigger cards |
|---|---|
| Xbox, PlayStation | **Left Trigger** and **Right Trigger** |
| Extended | **Trigger 1**, **Trigger 2** and so on, as many as the controller has |
| Nintendo | None, because ZL and ZR are buttons |
| Keyboard + Mouse, MIDI | None |

A source can also have shaping of its own on its line in **Mappings**. That runs before the settings here. See [source shaping](mappings.md#source-shaping).

## Floor and ceiling

**Range** is one slider with two handles. They mark the part of the pull that counts.

### Floor (left handle)

A pull below the floor sends 0%. The floor goes from 0 to 100% and starts at 0%.

Raise it when a worn trigger does not come back to zero. If **Raw** shows 3% while your finger is off the trigger, set the floor to 5%.

### Ceiling (right handle)

A pull that reaches the ceiling sends 100%. The ceiling goes from 1 to 100% and starts at 100%.

Lower it when a trigger no longer reaches its end, or when you want a hair trigger. At 40%, less than half a pull is a full pull.

### Rescaling

Between the two handles the output grows from 0 to 100%. With a floor of 8% and a ceiling of 60%:

| Pull | Output |
|---|---|
| Below 8% | 0% |
| 34% | 50% |
| 60% and more | 100% |

A ceiling at or below the floor counts as 1% above it.

## Anti-deadzone

Many games ignore the start of a pull themselves. **Anti-Deadzone** (0 to 100%, default 0%) is the output that the trigger starts with when it passes the floor. At 15%, the output jumps from 0% to 15% there and then grows to 100%.

To find the value:

1. Set the floor first. With a floor of 0%, a trigger that rests a little above zero sends the jump all the time.
2. Pull the trigger slowly and watch the game.
3. If **Output** moves and the game does not, raise **Anti-Deadzone** by 5%. Most games need 5 to 15%.
4. Stop as soon as the game reacts.

## Sensitivity curve

The curve runs after the floor and the ceiling and before the anti-deadzone.

### Presets

**Sensitivity** has the presets of a stick. [Stick Deadzones](stick-deadzones.md#presets) has their numbers.

| Preset | On a trigger |
|---|---|
| **Linear** | The trigger as it is. This is the default. |
| **Smooth** | Fine control of a light pull. Half a pull sends 20%. |
| **Aggressive** | A strong answer to a light pull. Half a pull sends 80%. |
| **Instant** | The trigger works like a button. |
| **S-Curve** | Fine control at both ends and a quick change in between, for throttle and brake |
| **Delay** | A light pull does very little. Half a pull sends 6%. |

### Interactive editor

The chart shows the pull from left to right and the output from bottom to top. The floor is the flat stretch at the left, and the ceiling is the flat stretch at the top. A dot shows where the trigger is now. The anti-deadzone is not in the chart.

- Double-click an empty spot to add a point.
- Drag a point to move it. The line follows when you let go.
- Right-click a point to remove it. On a touch screen, rest a finger on it.

The two end points stay, and they move only up and down. Pull the right one down to cap the output. After a change of your own, **Sensitivity** shows **Custom**. The chart has the same [keys](stick-deadzones.md#interactive-editor) as the one of a stick.

The points count within the range that you set. With a range of 0 to 60% they stand beside the line and not on it.

## Live instrument

**Raw** is the pull before this card, and **Output** is what goes out after it. Each has a bar and a number such as `32768 (50.0%)`, where 65535 is 100%.

The arc beside the bars shows the same as a dial. The needle is the pull, the filled part is the output, and the two small marks are the floor and the ceiling.

Both show only what the device under **Driven by** sends to this trigger. When another device pulls it, they stay at 0.

## Setting values

A slider applies while you drag it. The arrow keys move a handle of **Range** by 1%, and Page Up and Page Down move it by 10%.

**More** takes the two ends of the range as typed numbers, in percent and as raw values, and the anti-deadzone as a raw value. A typed number applies when you leave its box with Tab or a click, and Enter alone does not apply it.

The round arrow at the end of a row puts that row back to its default. **Reset All** in the head of the card puts back the whole card.

## Recommended settings by genre

These are starting points. Fine-tune them in the game.

| | Floor | Ceiling | Anti-deadzone | Sensitivity |
|---|---|---|---|---|
| Racing, throttle and brake | 0 to 5% | 100% | 0 to 5% | S-Curve or Smooth |
| Shooter, aiming | 0 to 5% | 80 to 100% | 10 to 15% | Linear or Smooth |
| Shooter, firing | 0 to 5% | 40 to 60% | 15 to 25% | Aggressive or Instant |
| Platformer, triggers as buttons | 5 to 10% | 70 to 80% | 10 to 20% | Aggressive |
| Flight, throttle | 0% | 100% | 0% | Linear |

## Triggers on Extended controllers

An Extended controller takes its triggers from its preset. To set the number yourself, open **Mappings**, turn on **Customize** on the **Extended Controller** card and change **Triggers**. Every trigger takes one of eight axes and every stick two, so two sticks leave room for four triggers.

## Stick-assisted analog trigger

Some controllers have buttons in place of triggers, such as a Switch Pro Controller. They send a full pull or none. With **Stick Trim**, the button holds the trigger and a stick sets how far it goes, so that you can feather a throttle or a brake.

![The open row Right Trigger in the List view of Mappings. A button is the first source, Left Stick Y is the second, Combine is set to Stick Trim, and Trim Deadzone, Trim Speed and Reset on Release stand under it.](../images/trigger-deadzones-stick-trim.webp)

1. Open the controller's page, go to **Mappings**, click **List** and open the row **Left Trigger** or **Right Trigger**.
2. Pick the button as the source. The list calls ZL and ZR of a Switch Pro Controller **Left Trigger** and **Right Trigger**.
3. Click **Add Source** and pick the up and down axis of a stick, such as **Left Stick Y**. The last source is the trim stick, so the stick has to come after the button.
4. Set **Combine** to **Stick Trim**. The list has it on trigger rows.

Hold the button, and the trigger starts at 100%. Pull the stick down to lower it and push the stick up to raise it. A full push takes a second from empty to full. Let go of the button, and the trigger drops to 0%. If up and down work the wrong way around, turn on **Invert** on the stick's line.

You can steer with the same stick, because a push of less than 25% changes nothing. **Trim Deadzone**, **Trim Speed** and **Reset on Release** on the open row change all of this. [Stick Trim](mappings.md#stick-trim) has their ranges.

The settings of the trigger's card then apply to the result.

## What has been tried

All of this has run on a Raspberry Pi with a stand-in, a program that sends what a controller is documented to send. None of it has been tried with the triggers of a real controller yet.

## Related pages

- [Stick Deadzones](stick-deadzones.md): the same settings for sticks.
- [Button and Axis Mappings](mappings.md): decide what drives a trigger.
- [Adaptive Triggers](adaptive-triggers.md): resistance in the triggers of a DualSense.
- [Impulse Triggers](impulse-triggers.md): rumble in the triggers.

*Last updated for PadForge Embedded 7.0.0.*
