# Wheel Centering

*What brings a force feedback wheel back to center: a plain spring at one strength, or the torque that a car's steering gives at its speed.*

![The Centering card of a Logitech G29 in Vehicle mode: Mode, Vehicle, Speed and Steering Weight, and the Steering Torque chart with its four measures](../images/wheel-centering-vehicle.webp)

The **Centering** card is in the **Rumble & Haptics** section of a controller's page, under the [Wheel](wheel.md) card. Its settings belong to the wheel picked in the **Driven by** row, so its chip reads **This device**. Two wheels on one controller keep their own centering.

---

## Which wheels get the card

| Wheel | What the card offers |
|---|---|
| A Logitech, Fanatec or Thrustmaster wheel from the [list](wheel.md#supported-wheels) | Both modes. The card stays while the wheel is unplugged. |
| Another wheel whose driver has a constant force | Both modes, while the wheel is connected. |
| Another wheel whose driver has a spring and no constant force | Spring mode alone, while the wheel is connected. The **Mode** row is hidden. |

A few wheels show the card although the Pi cannot drive them. [Wheel](wheel.md#logitech) names them.

---

## Mode

| Choice | What it does |
|---|---|
| **Spring** | Holds the wheel with a spring of one strength. **Auto Centering Strength** sets it, from 0 to 100%. The default is 0%, which leaves centering to the game. |
| **Vehicle** | Gives the wheel the torque that a car's steering has. PadForge works it out from the car, its speed and the grip of the road each time it reads the wheel. |

The default is **Spring** at 0%. **Reset All** puts the whole card back to it. On a wheel without a spring of its own, the first choice reads **Off**.

---

## Vehicle mode

These rows show while **Mode** is **Vehicle**. Each has its own reset button.

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Vehicle** | Sedan, Compact, Van, Race Car, Stanford X1 | Sedan | The car whose steering the wheel takes. See [the cars](#the-cars). |
| **Speed** | From the Game, Fixed | From the Game | **From the Game** takes the car's speed from the game's telemetry. While no game sends one, it takes **Fixed Speed**, under **More**. **Fixed** always takes **Fixed Speed**. |
| **Steering Weight** | 0 to 200% | 100% | How heavy the steering is. 100% is the car's own. |
| **Wheel Range** | 40 to 2520° | 900° | How far this wheel turns from lock to lock. Set it to the wheel's own setting. The row shows only where PadForge does not set the range: on a wheel of another make, and while **Set Rotation Range** on the Wheel card is off. |

The figure after the **Speed** picker is the speed in use, in km/h. It lights up while a game sends it.

A game has to send its telemetry to the Pi over your network. The USB cable does not carry it. [Setting up each game](game-telemetry.md#setting-up-each-game) has the steps, and Vehicle mode listens at the same ports as the [shift lights](wheel.md#rpm-shift-leds). Games that share their data only inside the PC, such as Assetto Corsa and iRacing, send the Pi no speed.

### The cars

| Choice | Model | Mass | Steering ratio |
|---|---|---|---|
| **Sedan** | BMW 320i | 1093 kg | 16 |
| **Compact** | Ford Escort | 1226 kg | 17 |
| **Van** | VW Vanagon | 1479 kg | 19 |
| **Race Car** | The car of a race track planner by the Technical University of Munich, with little power steering | 1200 kg | 12 |
| **Stanford X1** | Stanford University's test car | 1973 kg | 16 |

The first three are published CommonRoad vehicle models. The steering follows Balachandran and Gerdes, "Designing Steering Feel for Steer-by-Wire Vehicles Using Objective Measures" (2014), whose test car is the X1.

### The status line

A line under the rows says what holds the force back:

| Line | When |
|---|---|
| *Wheel Torque is not set for this wheel, so its forces are held low. Enter it under More.* | PadForge knows no torque for this wheel, and you entered none. |
| *The wheel started to swing by itself, so the force is held back. Run the Release Test.* | PadForge saw the wheel swing and lowered its force to a half, a quarter or a tenth. |
| *The force is off because the wheel kept swinging or ran from center. Run the Release Test.* | PadForge stopped its force. To start it afresh, set **Mode** to **Spring** and back to **Vehicle**, or run the [Release Test](#the-release-test). |

### Steering Torque

The chart shows the torque at the rim against the wheel's angle, out to 90° each side, or to the lock on a wheel that turns less.

- The band is the car at the speed in use. Its height at center is the friction that you feel there.
- The second line is the same car at 40 km/h.
- The dashed line, `Wheel limit 2.3 N·m` on a G29, is the most that the wheel gives.
- While Vehicle mode runs, a mark shows where the wheel stands, and **Angle** and **Torque** stand over the chart.

Four measures are under the chart. They follow the steering test of ISO 13674-1.

| Measure | Unit | What it says |
|---|---|---|
| **On-Center Feel** | `N·m/g` | How fast the torque builds with cornering near center. More feels more planted. |
| **Torque Stiffness** | `N·m/deg` | How fast the torque builds as the wheel leaves center. |
| **Linearity** | `%` | The torque's slope between 0.10 and 0.15 g of cornering against its slope at center. Lower means that the steering goes light sooner. |
| **Peak Torque** | `N·m` | The most torque that the car asks of the wheel, beside the most that the wheel gives. It turns gold when the car asks for more, and the top of the curve is then cut off. |

A dash stands in place of a measure that the car does not reach within the wheel's lock.

### More

![The Centering card with More open: On-Center Feel, Power Assist, Damping, Friction, Grip, Fixed Speed and Wheel Torque, and the Release Test row at the foot of the card](../images/wheel-centering-more.webp)

| Setting | Range | Default | What it does |
|---|---|---|---|
| **On-Center Feel** | 0 to 200% | 100% | How strongly the steering holds its center at low speed. 100% is the car's own. |
| **Power Assist** | 0 to 200% | 100% | How much the power steering takes off as cornering builds. More is lighter steering away from center. |
| **Damping** | 0 to 200% | 100% | How strongly the wheel resists quick turns. 100% is meant to bring it back without swinging past center. |
| **Friction** | 0 to 1.50 newton meters | 0.30 | A steady drag that resists turning either way. The row is hidden on a wheel that cannot play friction. |
| **Grip** | From the Game, Dry, Wet, Snow, Ice | From the Game | The road's grip. The steering goes light where the front tires run out of it. **From the Game** takes the surface that the game reports, and Dry when it reports none. |
| **Fixed Speed** | 0 to 320 km/h | 100 km/h | The speed that the car drives at when **Speed** is **Fixed**, and while no game sends one. |
| **Wheel Torque** | 0 to 50.0 newton meters | The maker's figure, or 25.0 | The most torque that this wheel gives. Every force is a share of this figure. |

PadForge fills in **Wheel Torque** for these wheels:

| Wheel | Newton meters |
|---|---|
| Logitech G29 and G923 | 2.3 |
| Fanatec CSL DD, Gran Turismo DD Pro and ClubSport DD | 15.0 |
| Fanatec ClubSport V2.5 | 8.0 |
| Fanatec Podium DD1 | 20.0 |
| Fanatec Podium DD2 | 25.0 |

Any other wheel starts at 25.0, and the status line asks for its figure. Too high a figure makes every force weaker and never stronger, so a wheel starts weak until you enter its own. A CSL DD gives 5, or 8 with the Boost Kit 180. Enter that to get its full force.

---

## How the force comes in

The car's torque waits until the wheel has stayed within 5° of one place for 0.3 seconds. Then it comes in over one second. So it does not catch a wheel that is still moving, such as one that turns itself from lock to lock at power-on. The wait starts again when you turn the mode on, when the wheel connects, when the engine starts, and after a Release Test.

The wheel plays friction and damping itself, from the start. The car's torque is a steady force that PadForge sets anew each time it reads the wheel. After a Release Test, the wheel's own spring takes over the steep part of the curve near center.

**Auto Centering Strength** rests while Vehicle mode runs, so the two never add up. The game's force does add to the centering force:

| Wheel | While a game plays its own force |
|---|---|
| Logitech | The wheel plays both. While the game's effect is a spring, a damper or friction, centering's **Friction** rests. |
| Fanatec | The wheel plays both. A game's spring, damper or friction replaces centering's effect of the same kind. |
| Thrustmaster | The wheel plays both in full. |
| Another make | The wheel plays both if it has room for them. If it holds only one effect, centering keeps it, and the game's force and rumble wait. |

With [Remote Link](../guides/remote-link.md), the card is on the side that has the virtual controller. A Logitech, Fanatec or Thrustmaster wheel on the other side gets both modes. A wheel of another make gets no centering over the link.

---

## The Release Test

![The Release Test window after a run: the two releases on its chart, Friction, Inertia and Damping, and the sentence that says what changed](../images/wheel-centering-release-test.webp)

The **Release Test** row is at the foot of the card while **Mode** is **Vehicle**. It reads **Not run yet** or **Measured**. The test measures how your wheel moves, then sets the damping so that the wheel returns to center without swinging past it.

1. Assign the wheel to a controller. [PadForge's engine](home.md#engine-card) has to be on. Otherwise the window says *This wheel is not in use. Assign it to a controller and start the engine, then run the test.*
2. Click the **Release Test** row. Take your hands off the wheel and click **Start**. The window counts up, as in *Measuring, 40%*.
3. The wheel moves on its own. PadForge pushes it gently, tries its damper and its spring, then turns it to the release angle and lets it go twice: once as it centered before, once with the new measurement.
4. The chart draws both returns, **Before** and **After**, over 2.5 seconds each. **Friction**, **Inertia** and **Damping** stand under it, and a sentence says how far the wheel swung past center before and how far it swings now.
5. Click **Apply** to keep the measurement, or **Run Again**. **Cancel** keeps nothing.

The release angle is 90°, or 60% of the way to the lock on a wheel that turns less than 300°. The window names it before the test starts.

While the window is open, the rest of the page takes no change. **Stop** ends a running test, and so do closing the window and closing the last browser tab with the page.

The measurement belongs to the wheel and follows it to every controller. **Reset All** on the card leaves it alone. If you change **Wheel Torque** later, PadForge converts the measurement to the new figure.

A test that cannot finish says why:

| Line | What happened |
|---|---|
| *The wheel did not come to rest. Take your hands off it and run the test again.* | The wheel kept moving for 3 seconds. |
| *The wheel did not move. If Wheel Torque is set above what the wheel gives, set it to the wheel's own figure and run the test again.* | The strongest push of the test was too weak. |
| *The wheel came close to the end of its range. Center it and run the test again.* | The wheel passed 92% of the way to its lock. |
| *The wheel's motion could not be read. Run the test again.* | The numbers do not fit a wheel. |
| *The wheel stopped answering. Check that it is connected and that the engine is running.* | The wheel left, or the engine stopped. |

---

## Limits

- PadForge has no torque figure for a Thrustmaster wheel. A T300RS starts at 25.0 and stays weak until you enter its own.
- **Grip** on **From the Game** takes the surface from the F1 games and Forza's puddles, and from Project CARS 2 and Automobilista 2 through [Game Telemetry](game-telemetry.md). DiRT, GRID, EA SPORTS WRC, BeamNG.drive and Live for Speed send none, so it stays on Dry.
- One case stops the force by mistake. The wheel rests more than 3° off center when the force comes in, and you turn it farther out by hand at over 200° a second. Set **Mode** to **Spring** and back to **Vehicle** to clear it.
- The model knows the wheel's angle, the speed and the grip. Bumps and curbs come from the game's own force.

---

## What has been tried

No real wheel has run this yet. On a Raspberry Pi 400, both modes ran on stand-ins, programs that take what the real wheel is documented to take. The Release Test ran to a result on three of them that also move like a wheel, and measured them within 4% of their own numbers. No game has given Vehicle mode its speed on a Pi yet.

## Related pages

- [Wheel](wheel.md): the supported wheels, the rotation range and the shift lights.
- [Game Telemetry](game-telemetry.md): the games whose speed and road surface reach Vehicle mode.
- [Force Feedback](force-feedback.md): the strength of the game's force, and rumble.
- [Remote Link](../guides/remote-link.md): a wheel at a PC for a controller at the Pi, and the other way around.

*Last updated for PadForge Embedded 7.0.0.*
