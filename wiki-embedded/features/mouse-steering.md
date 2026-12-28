# Mouse Steering

*Steer with a mouse, its scroll wheel, a trackball or a spinner: by how fast it moves, or by how far it has moved, like a steering wheel.*

![The open Source list of the row Left Stick X at the group of a mouse. Each source has a line that says what it does, and a Preview button. At Mouse Travel X a gauge stands in its place and reads Held at 40% right.](../images/mouse-steering-source-list.webp)

A mouse that is connected to the Pi can drive a stick, a trigger or the axis of a wheel. Your computer sees only the controller that the mouse steers, so its own pointer stays where it is. While a PC's picture is on the Pi's display, the mouse can [also control that PC](remote-play.md#a-keyboard-and-a-mouse-on-the-pi).

1. Connect the mouse to the Pi and [assign it to your virtual controller](devices.md#assigning-devices-to-controllers). A mouse gets no mappings by itself.
2. On the controller's page, go to **Mappings**, click **List** and open the row that steers, for example **Left Stick X**. If another controller drives the row already, click **Add Source**.
3. Open the **Source** list, go to the group of your mouse and pick **Mouse Travel X**.
4. Move the mouse. **Value** at the foot of the row shows the steering. On Xbox and PlayStation controllers, the stick's card in **Sticks & Triggers** stays at the center.

**Record** picks **Mouse Speed X** instead, except on the steering axis of an Extended preset that copies a real wheel.

---

## The mouse families

| Source | What it does |
|---|---|
| **Mouse Speed X**, **Mouse Speed Y** | Follows how fast the mouse moves, and lets go when your hand stops |
| **Mouse Travel X**, **Mouse Travel Y** | Follows how far the mouse has moved, and stays where your hand leaves it, like a steering wheel |
| **Wheel Travel** | Holds the notches of the scroll wheel as a position. Up steers to the right. |
| **Wheel Travel Sideways** | Does the same with a sideways wheel. Right steers to the right. |
| **Mouse Scroll** | Gives a push for each notch and is back at rest at once |

To steer the other way around, turn on **Invert** on the source's line.

On a trigger row, a travel source pulls the trigger by its distance from the center. Turn on **Half** to use one side only. **Wheel Travel** then holds the gas where you scroll it.

### Preview

Every source but **Mouse Scroll** has a **Preview** button in the open list. It starts a gauge that follows the mouse, with words such as *Held at 40% right*. Nothing is mapped until you pick a source.

The gauge follows the mice on the Pi, not the mouse of the computer that shows the page. It uses the settings below if this line reads the source already, and the defaults if not. While a **Steer Input** is not held, it says so: *Moves while Right Click is held.*

---

## The settings on the source's line

They stand under the source in the open row.

![The settings of Mouse Travel X in the open row: Travel to Full Lock at 2,000 counts, 3.2 cm, Centering at Spring, Return Time at 0.75 seconds, Steer at While Held and Center, Steer Input at Right Click and Smoothing at 0.](../images/mouse-steering-settings.webp)

### Travel: Mouse Travel, Wheel Travel and a relative axis

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Travel to Full Lock** | 100 to 50,000 counts | 2,000 | How far the mouse or the wheel moves from the center to full lock. More counts steer finer and take more movement. |
| **Centering** | **Off**, **Spring**, **From Telemetry**, **From the Game's Force** | Off | What brings the wheel back to the center |
| **Return Time** | 0 to 5 seconds | 0.75 | After this time the wheel is 95% of the way back. 0 centers it at once. It shows with **Spring** and with **From Telemetry**, where it holds near the center at 100 km/h on a dry road. |
| **Steer** | **Always**, **While Held and Center**, **While Held and Stay**, **Toggle** | Always | Whether the mouse waits for an [input](#steer) |
| **Steer Input** | Any button or key of this virtual controller's devices | None | The input that **Steer** waits for. With none picked, the mouse always steers. |
| **Smoothing** | 0 to 100 ms | 0 | Evens out a mouse that reports unevenly. The stick trails your hand by about this long. |
| **Lock at Speed** | 20 to 100% | 100 | How much of the lock is left at 200 km/h. It shows while [Game Telemetry](game-telemetry.md) is turned on. |

A notch of a scroll wheel is 120 counts. With 2,000 counts full lock is 17 notches from the center, and with 600 it is five.

The wheel stops at full lock. If you move on past it, the way back still starts at once.

The choices of **Centering**:

- **Off** leaves the wheel where your hand left it.
- **Spring** pulls it back over **Return Time**.
- **From Telemetry** pulls it back like the steering of a car: harder with speed, lightly when the tires slide, and not at all at a standstill. The USB cable does not carry the speed, so the game has to [send it over your network](game-telemetry.md). Without it, the wheel pulls as at 100 km/h on a dry road.
- **From the Game's Force** lets the game turn the wheel. It needs an Extended controller with [Force Feedback](virtual-controllers.md#force-feedback-of-an-extended-controller) turned on. Full force takes a second from the center to full lock. Only a steady push counts, and a spring, a damper or a shake does nothing.

With **Steer** at **Always**, the pull acts while you steer too.

### Steer

With **Steer**, one mouse can do two jobs: one row steers while you hold a button, and another turns the camera while you hold a different one.

| Steer | What happens |
|---|---|
| **Always** | The mouse steers all the time. |
| **While Held and Center** | It steers while you hold the input. When you let go, **Centering** brings the wheel back. With **Centering** at **Off** and with Mouse Speed, it is at the center at once. |
| **While Held and Stay** | It steers while you hold the input, and stays where you let go. |
| **Toggle** | The first press of the input turns steering on, and the next one off. While it is off, **Centering** acts, and Mouse Speed is at the center. |

### Center Mouse Steering

The step **Center Mouse Steering** of a [macro](../guides/macros.md#center-mouse-steering) puts every travel source of this virtual controller back at the center. A change of the profile does so too.

### Mouse Speed

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Sensitivity** | 0.1 to 10 | 1.00 | At 1.00 the stick is fully pushed at 16,000 counts a second, which is 25 cm a second with a mouse at 1,600 DPI. At 2.00 half the speed is enough. |
| **Back to Center** | 0 to 2 seconds | 0 | Slows the way back when the mouse slows down or stops. After this time about a third of the push is left. |

Mouse Speed also has **Steer**, **Steer Input** and **Smoothing**.

### Mouse Position

The Pi cannot see your computer's pointer, so its lists have no Mouse Position, which PadForge on Windows has. Use **Mouse Travel** for steering and **Mouse Speed** for looking around.

In a profile from a Windows PC, such a source sends the center, and its **Source** list shows nothing picked. Pick another one there.

---

## A trackball or a spinner

A trackball or a spinner that reports itself as a mouse has all the sources above. If it reports itself as a joystick, pick its numbered axis, such as `Axis 0`, and turn on **Moves Relatively** on its line. The axis then works as Mouse Travel does and has the same settings. Sticks, triggers and pedals have the switch too. Leave it off there. For a joystick that a PC shares over [Remote Link](../guides/remote-link.md), the switch shows if that PC has PadForge 7.1.0 or later.

## Centimeters

On the [Devices](devices.md) page, type the DPI of your mouse into **Mouse DPI** on its **Settings** card. **Travel to Full Lock** of Mouse Travel then shows the distance too: 2,000 counts at 1,600 DPI read *counts, 3.2 cm*.

## What has been tried

All of this has run on a Raspberry Pi with a stand-in, a program that sends what a mouse or a spinner is documented to send. No real mouse has steered a game with it yet, and no game has sent its speed.

## Related pages

- [Button and Axis Mappings](mappings.md): rows, sources and how several of them combine.
- [Stick Deadzones](stick-deadzones.md): **Anti-Deadzone** for a game that ignores small movements.
- [Steering](../guides/steering.md): steer with a stick or by tilting the controller, and feel the lock.
- [Wheels](wheel.md): use a real steering wheel.

*Last updated for PadForge Embedded 7.1.0.*
