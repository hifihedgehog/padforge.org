# Force Feedback

*Set how strongly a controller rumbles, make it rumble with sound or with your steering, and feel a game's forces on a wheel or a stick.*

![The Force Feedback card of an Xbox Series controller with More open: Overall Gain, the two Motor Activity bars beside Test Rumble, the gain and Test of each motor, and the lines Audio Rumble and Trigger Routing](../images/force-feedback-card.webp)

Open the controller's page and go to **Rumble & Haptics**. The **Force Feedback** card belongs to the device picked under **Driven by**, and every device keeps its own settings.

A game's rumble plays without any setting. The card makes it weaker, swaps its sides, and can make a controller rumble without a game.

The card shows for every gamepad, joystick, wheel and flight stick, for a [phone used as a controller](../guides/web-controller.md) and for three [haptic mice](#haptic-mice-and-the-razer-sensa-row). It is not there while another mouse or a keyboard is picked. A controller without motors has the card too, and nothing plays on it.

## How rumble works

Most controllers have two motors, and games mix them.

| Motor | How it feels | What games use it for |
| --- | --- | --- |
| Left | Heavy and slow | Explosions, crashes, engines |
| Right | Light and quick | Gunfire, rough roads, menus |

## Rumble signal flow

1. The game sends rumble to the virtual controller, over the USB cable.
2. The Pi hands it to every device that drives this virtual controller.
3. Each device plays it with its own settings.

What a game can send depends on the type of the virtual controller.

| Virtual controller | What comes back from the game |
| --- | --- |
| **Xbox** | Rumble, and [trigger rumble](impulse-triggers.md#where-trigger-rumble-comes-from) with an Xbox One, Elite or Series preset |
| **PlayStation** | Rumble, [trigger effects](adaptive-triggers.md) with a DualSense preset, and [haptics](#dualsense-haptics-played-as-audio) if that preset is a Full one |
| **Nintendo** | Rumble, except with the preset Nintendo Switch 2 Pro Controller |
| **Extended** | [Forces](#extended-force-feedback). A few of its presets take rumble instead. |
| **Keyboard + Mouse**, **MIDI** | Nothing |

Rumble that PadForge makes itself, from a [macro](../guides/macros.md) or from sound, plays with every type.

### Multi-slot rumble

When one device drives several virtual controllers, each motor plays the strongest rumble that any of them gets. A wheel or a stick takes the forces of the first one that sends any.

### DualSense haptics played as audio

A game that supports the DualSense's haptics sends them as sound, and then it sends no rumble. With the preset **DualSense (PS5): Full** or **DualSense Edge (PS5): Full**, PadForge turns the loudness of that sound into rumble. The left channel plays in the left motor and the right channel in the right one. A new PlayStation virtual controller has the first of these presets.

Every device on the virtual controller gets this rumble with its own settings, and [Bass Shakers](bass-shakers.md) play it too. Two kinds of controller do not, because they play the haptics themselves:

- a DualSense or DualSense Edge. If the Pi cannot reach its sound, it gets the rumble.
- a controller with [**Play DualSense Haptics on This Controller**](controller-audio.md#play-dualsense-haptics-on-this-controller) turned on. On a Steam Controller of 2026 it is on from the start.

## Rumble settings

**Overall Gain** is on the card. The rest is under **More**.

| Setting | Range | Default | What it does |
| --- | --- | --- | --- |
| **Overall Gain** | 0 to 100% | 100% | Strength of everything this card plays. At 100% the motors play what the game sends, and at 0% they stay still. |
| **Left Motor**, **Right Motor** | 0 to 100% | 100% | Strength of one motor. It multiplies with **Overall Gain**, so 50% in both leaves a quarter. |
| **Fold Trigger Rumble into Main Motors** | On or off | Off | Plays a game's trigger rumble in the main motor on the same side. It shows only for a device without trigger motors. |
| **Swap Left and Right Motors** | On or off | Off | Each side plays on the other motor. **Left Motor** and its **Test** then belong to the right motor, and **Right Motor** to the left. Haptic mice have one motor and no swap. |
| **Steady Rumble** | On or off | On | It shows only for a Steam Controller of 2026. Its grips play the rumble as steady tones, together with a game's haptics. With this off, the controller's own rumble plays, and it silences the haptics on a grip whose motor stands still. |

The gains also apply to rumble from sound, steering, Constant Force and macros.

### A DualSense on a virtual DualSense

If the virtual controller is a DualSense to your computer and a real DualSense or DualSense Edge drives it, the game's rumble follows **Overall Gain**, the two motors' gains, the swap and the redirect of [Trigger Routing](#trigger-routing), as on any other controller.

PadForge's own rumble waits there while the game sends rumble, and for a second and a half after that.

## Test Rumble

**Test Rumble** runs both motors at full strength for half a second. Under **More**, **Test** beside **Left Motor** or **Right Motor** runs that motor alone. The gains apply, and only the picked device plays.

!!! warning "Test can turn a wheel hard"
    On an **Extended** virtual controller, **Test** beside **Left Motor** pushes a wheel or a stick to the left, and the one beside **Right Motor** to the right. The push has all the force that **Overall Gain** allows. With a strong wheelbase, lower **Overall Gain** first.

## Live motor activity

**Motor Activity** has two bars for each motor, one on top of the other.

- **Raw**, the blue bar, is what the game sends, DualSense haptics included.
- **Output**, the orange bar, is what the picked device gets after your settings. The number at the end of the row is **Output**.

Point at the bars to read both numbers. At the defaults they are equal. If **Raw** stays empty while you play, the game sends no rumble. If only **Output** moves, PadForge makes the rumble itself.

## Steering Angle Rumble

**Enable Steering Angle Rumble**, under **More**, makes a controller rumble harder the farther a stick moves from its center. It suits a wheel without force feedback, and steering by tilting the controller.

It follows the stick that goes out to your computer, so it works with every way to steer. It needs an **Xbox** or a **PlayStation** virtual controller. Its settings show while it is on.

| Setting | Range | Default | What it does |
| --- | --- | --- | --- |
| **Virtual Axis** | **Left Stick X**, **Left Stick Y**, **Right Stick X**, **Right Stick Y** | Left Stick X | The axis that steers. |
| **Motor** | **Split by Direction**, **Left Motor**, **Right Motor** | Split by Direction | With **Split by Direction**, a turn to the left plays in the left motor and a turn to the right in the right one. The two motors feel different, so pick one of them if both turns should feel the same. |
| **Strength** | 0 to 100% | 50% | The rumble at the end of the stick's travel. |
| **Center Deadzone** | 0 to 25% | 2% | How far the stick moves before the rumble starts. From there it grows evenly. |

When the game rumbles as well, each motor plays the stronger of the two. Wheels and sticks that can play a steady force do not get this rumble, and neither do Fanatec's pedals. For a wheel, [Wheel Centering](wheel-centering.md) gives a real pull to the center.

## Constant Force

**Apply Constant Force**, under **More**, pushes a wheel or a stick in one direction until you turn it off. A controller with motors rumbles without a break instead.

![Apply Constant Force turned on, with the round grid under it. The dot stands right of the center, a line joins it to the center, and the sliders X and Y are below](../images/force-feedback-constant-force.webp)

While it is on, you see a grid and the numbers **X** and **Y**, from -1.00 to 1.00. Drag the dot in the grid or set the numbers. Both start at 0.00, so nothing plays until you move the dot.

- The distance from the center is the strength. The edge of the circle is full strength, and **Overall Gain** applies to it.
- The dot marks the side that the force comes from. At the right edge it pushes a wheel or a stick to the left. At the bottom it pushes a stick away from you.
- On a wheel, only **X** counts.
- On a controller with motors, **Y** drives the left motor and **X** the right one. Each motor also gets half of the other number.

The force waits while rumble or a force from a game or a macro plays, and comes back when that ends. It is the same wherever the wheel stands, so it does not center a wheel. [Wheel Centering](wheel-centering.md) does.

## Audio Rumble

**Audio Rumble** makes a controller rumble with the bass of the sound that your computer plays. It works for games without rumble, for films and for music. When the game rumbles as well, each motor plays the stronger of the two.

The Pi hears your computer only through a virtual **PlayStation** controller with a sound card. **DualSense (PS5): Full**, which a new PlayStation virtual controller gets, has one. The controller in your hands can be any that rumbles.

1. Make the virtual controller a **PlayStation** one.
2. On the computer, pick that controller as the sound output.
3. Turn on the switch on the line **Audio Rumble**, below **More**.
4. Open the line, play something loud, and set **Sensitivity** until the **Level** bar is nearly full.

Your computer now plays to the controller, so its own speakers are silent. A DualSense, a DualSense Edge or a DualShock 4 in your hands plays the sound from its speaker or its headphone jack, as [Controller Audio](controller-audio.md#the-computers-sound) describes. Most other controllers cannot. With those you hear it only if your computer can play to two outputs at once.

| Setting | Range | Default | What it does |
| --- | --- | --- | --- |
| The switch on the line | On or off | Off | Turns it on for this device. The rows below rest while it is off. |
| **Sensitivity** | 1.0 to 60.0 | 4.0 | How much the loudness of the bass is multiplied. A high value reaches full strength from quiet sound. |
| **Bass Cutoff (Hz)** | 20 to 2000 | 80 | Where the bass ends. Sound at half this frequency counts about 40%, at this frequency about 6%, and at twice this frequency nothing. |
| **Left Motor**, **Right Motor** | 0 to 100% | 100% | The share that each motor gets. The gains under [Rumble settings](#rumble-settings) apply on top. |

These values are good to start from:

| For | **Sensitivity** | **Bass Cutoff (Hz)** |
| --- | --- | --- |
| Action games | 4.0 | 80 |
| Music | 6 to 8 | 100 to 150 |
| Films, racing games | 4.0 | 40 to 60 |
| Quiet, dark games | 2 to 3 | 30 to 50 |
| The sound of an engine on a wheel | 4.0 and up | 300 to 1000 |

PadForge listens to the sound once for all devices. If several have the switch on, the **Sensitivity** and **Bass Cutoff (Hz)** of one count for all: those of the first virtual controller, and there of the device picked under **Driven by**. The two shares stay with each device.

A DualSense cannot rumble and play a game's haptics at the same time. Leave Audio Rumble off there for a game that has them.

## Trigger Routing

**Trigger Routing**, the last line of the card, sends the rumble of the main motors to the triggers. A game that knows nothing of trigger motors then moves them too. For example, **Right Motor** as the **Source** of the right trigger puts the light rumble of gunfire under your finger.

It works on every controller with the [Impulse Triggers](impulse-triggers.md#when-the-card-shows) card, and on a DualSense or DualSense Edge, which play it as a vibration in the trigger. The type of the virtual controller does not matter. On a DualSense, a trigger effect from the game goes first.

![Trigger Routing opened, with the rows Source, Mode, Scale, Activator and Activator Mode for the left and the right trigger](../images/force-feedback-trigger-routing.webp)

Each trigger has these rows:

| Setting | Choices | Default | What it does |
| --- | --- | --- | --- |
| **Source** | **None (Off)**, **Left Motor**, **Right Motor**, **Max of Both Motors**, **Sum of Both Motors** | None (Off) | The rumble that this trigger plays, after the gains. The fourth takes the stronger motor, and the fifth adds both, up to full strength. |
| **Mode** | **Off**, **Duplicate (Keep Main Motor)**, **Redirect (Silence Main Motor)** | Duplicate (Keep Main Motor) | Whether the main motor plays on. Redirect silences each motor that the source takes from. |
| **Scale** | 0 to 200% | 100% | Strength in the trigger. |
| **Activator** | Any input of the controllers assigned here | Unassigned | A button that turns the routing on and off. Pick it from the list, or click the record button and press it. |
| **Activator Mode** | **Hold**, **Toggle**, **While Not Held**, **Always On** | Hold | How the button works. Hold: the routing is on while you hold it. Toggle: each press turns it on or off. While Not Held: it is on while you do not hold the button. Always On: the button does not matter. |

Without an activator the routing is always on, except in the mode **Toggle**, where it stays off.

The macro step **Rumble Trigger Override** runs the triggers without this line. See [Macros](../guides/macros.md).

## Haptic fallback

A wheel or a stick with force feedback has no rumble motors. PadForge turns the rumble into a force for it.

| What the device can play | What rumble becomes |
| --- | --- |
| Waves | A shake as strong as the stronger motor, 25 times a second if that is the right motor and about 8 times otherwise |
| A steady force only | The same shake, as a push that swings to both sides |
| Neither | Nothing |

A game's own force goes first. Rumble waits while it plays.

### Directional forces

A force from a game has a direction, and PadForge keeps it. A stick with motors for both axes pushes the way the game says. A wheel gets the part of the force that turns it. If the device cannot play the kind of force that the game sends, it gets rumble instead. A device that plays steady forces only gets a wave as a push that swings to both sides. A spring, a damper, friction or inertia that it lacks does nothing on it.

Each effect plays at the strength that the game gave it, and after its start delay. A wave begins where the game set it, and swings around the steady force that the game put under it. On a wheel, a stick with force feedback or a Novint Falcon, steady forces that play at once add up, and a wave along the same line swings around their sum. Of two waves, or of a wave and a steady force from another side, the stronger one plays.

## Condition effects

Some forces depend on how you move the wheel or the stick. Racing and flight games use them.

| Effect | How it feels |
| --- | --- |
| Spring | It pulls to the center, harder the farther you are from it. |
| Damper | It resists more, the faster you move. |
| Friction | It resists every movement the same. |
| Inertia | It resists when you start, stop or turn around. |

A wheel, a stick or a Novint Falcon plays the game's force and the strongest of these effects together. If its driver takes one effect at a time, the force goes first, and the other effect plays while there is no force. A Logitech or Thrustmaster wheel takes a spring, a damper and friction at once ([Wheel](wheel.md#force-feedback-effects-by-vendor)).

**Overall Gain** sets their strength, and that of a force that plays beside them. A controller with motors rumbles in their place. If the game keeps a spring on, that rumble does not stop.

## Extended force feedback

An **Extended** virtual controller takes the forces that games send to wheels and flight sticks. A new one does so from the start. [Virtual Controllers](virtual-controllers.md#force-feedback-of-an-extended-controller) shows the switch that turns this off, and what other presets do. For a wheel, follow [Setup](wheel.md#setup) on the page Wheels.

A controller with motors plays the same forces as rumble. A push that the game aims to the left plays in the left motor, and one to the right in the right motor. A push forward or back, or one without a direction, plays in both at half strength.

The motors' gains and the swap count only where a force plays as rumble. On a wheel or a stick, **Overall Gain** alone sets the strength.

## PlayStation pads through a Padix converter

Controllers of the first two PlayStations can plug into a Padix converter, which Buffalo sells as the BSGC101 with one port and the BSGC201 with two. PadForge runs their motors itself, and you install nothing. The left motor follows the strength of the rumble. The right one is on or off.

## Haptic mice { #haptic-mice-and-the-razer-sensa-row }

Three mice rumble when they are assigned to a virtual controller. Each plays the stronger of the two motors.

| Mouse | How it rumbles |
| --- | --- |
| Logitech MX Master 4 | In pulses of three strengths, which begin at 5, 33 and 66% of full rumble. They come every 250 ms at the weakest rumble and every 80 ms at full rumble. |
| Logitech iFeel Mouse and iFeel MouseMan | With a buzz as strong as the rumble, from 2% up. |

A line above the card says how the rumble plays, or why it does not:

| Line | What to do |
| --- | --- |
| *This device has not answered yet. Its rumble plays once it wakes up.* | Move the mouse, or turn it on. |
| *Haptic feedback is turned off for … in Logi Options+, so it plays nothing until you turn it back on there.* | The mouse keeps this setting itself. Connect it to a PC with Logitech's program, turn its haptic feedback on, and bring it back. |

A SteelSeries Rival and a Razer Sensa device rumble only through their makers' programs on a PC, so they stay still on the Pi.

## Novint Falcon

A Novint Falcon turns rumble and forces into a push on its handle. It has a card of its own above this one, which [Novint Falcon](novint-falcon.md) describes.

## Reset controls

Every setting has a reset button beside it. **Reset All** at the top of the card sets back everything on it except Trigger Routing. The open lines **Audio Rumble** and **Trigger Routing** each have a **Reset All** for themselves.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| The card is missing. | Look at **Driven by**. The card shows only while a controller or a haptic mouse is picked there. |
| Nothing rumbles in a game. | Watch **Raw**. If it stays empty, look for a vibration switch in the game. Some games rumble only an Xbox controller, so try **Xbox** as the type of the virtual controller. |
| **Raw** moves and the controller stays still. | See whether **Overall Gain** or a motor is at 0%, and press **Test Rumble**. If that does nothing, the controller may have no motors. |
| The rumble is too strong. | Lower **Overall Gain**. If only the buzzing bothers you, set **Right Motor** to 60 to 80%. |
| The rumble does not follow the sound. | Watch **Level** while music plays. If it stays empty, pick the PlayStation controller as the computer's sound output. If it hardly moves, raise **Sensitivity**. |
| The controller rumbles all through the music. | Lower **Sensitivity** or **Bass Cutoff (Hz)**. |
| A wheel pulls to one side all the time. | Turn off **Apply Constant Force**. |
| A gamepad on an **Extended** virtual controller never stops rumbling. | The game centers its wheel with a spring. Open **Mappings** and turn off **Force Feedback** on the **Extended Controller** card. |

## What has been tried

On a Raspberry Pi 400, rumble from a laptop with Windows 11 has reached a real Xbox Series controller, and **Test Rumble** and both **Test** buttons have reached a real DualSense. The other features here have run with stand-ins alone, which are programs that take what the real device is documented to take, and Trigger Routing not yet on a DualSense. For sound and haptics, the Pi's own Linux took the computer's place, and a Windows 11 PC has played haptics to the Pi over the cable. No wheel, force feedback stick, haptic mouse or Padix converter has been connected yet.

## Related pages

- [Wheels](wheel.md): which wheels work, and how to set one up for a game.
- [Impulse Triggers](impulse-triggers.md): the motors in the triggers of an Xbox controller.
- [Adaptive Triggers](adaptive-triggers.md): resistance and vibration in the triggers of a DualSense.
- [Bass Shakers](bass-shakers.md): a game's rumble as low tones on a shaker or a subwoofer.
- [Controller Audio](controller-audio.md): your computer's sound on the controller's speaker.

*Last updated for PadForge Embedded 7.1.0.*
