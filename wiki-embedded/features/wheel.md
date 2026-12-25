# Wheels

*Connect a force feedback wheel to the Pi: which wheels it drives, how to set one up for a game, and the card with the rotation range and the shift lights.*

![The Wheel card of a Logitech G29 with Set Rotation Range on, Rotation Range at 900 degrees and RPM Shift LEDs on, and the Centering card under it](../images/wheel-card.webp)

The **Wheel** card is in the **Rumble & Haptics** section of a controller's page. It shows while the device picked in the **Driven by** row is a Logitech, Fanatec or Thrustmaster wheel from the [list below](#supported-wheels). Its settings belong to that wheel, so its chip reads **This device**.

Under it stands the [Centering](wheel-centering.md) card, which brings the wheel back to center. A force feedback wheel of another make gets the Centering card alone.

---

## Setup

1. Connect the wheel's power supply and plug its USB cable into the Pi. The wheel shows up on the [Devices](devices.md) page.
2. Press **Add Controller** in the sidebar. Pick the wheel under **Driven By** and click **Extended**. Leave the new controller's **Preset** at **Custom**.
3. Open **Mappings** on the new controller's page. On the card **Extended Controller**, press [**Clone Device 1:1**](mappings.md#clone-device-11) and then **Clone**. The wheel's axes and buttons now reach your computer as they are.
4. In the game, assign the steering, the pedals and the buttons, and turn on force feedback.
5. Open **Rumble & Haptics** and set **Rotation Range** to the range that the game expects. If the wheel turns farther than that, the steering feels slow.
6. On the **Centering** card, leave **Auto Centering Strength** at 0% when the game centers the wheel. A second spring works against the game's.

![The Extended Controller card under Mappings with the button Clone Device 1:1, and the window that asks before it copies the wheel's axes and buttons](../images/wheel-clone.webp)

Only an [Extended controller](virtual-controllers.md#force-feedback-of-an-extended-controller) takes a game's force feedback. An Xbox, PlayStation or Nintendo controller takes rumble alone, which a wheel plays as shaking. A preset that copies a real wheel, such as the Logitech G29's, has no force feedback of its own, so **Preset** stays at **Custom**.

---

## Supported wheels

PadForge drives the Logitech, Fanatec and Thrustmaster wheels below with their makers' own commands. They get the game's force, the rotation range, centering and the shift lights, and you install nothing for them.

### Logitech

These work: G29 with its switch at PS3, G27, G25, Driving Force GT, Driving Force Pro, Driving Force, MOMO Racing, MOMO Force and WingMan Formula Force GP.

A G29, G27, G25, Driving Force GT or Driving Force Pro can start up as a plain Driving Force. The Pi switches it to its own mode when it connects. The wheel drops off for a moment and comes back under its own name.

These get no force, no rotation range and no shift lights from the Pi:

| Wheel | Why |
|---|---|
| G29 with its switch at PS4 | The Pi's Linux has no force feedback for that mode. Move the switch to PS3 and plug the wheel in again. |
| G923 for PlayStation and PC | The Pi's Linux has no force feedback for it. |
| G920, and the G923 for Xbox | They start in a mode for the Xbox, and nothing on the Pi switches them to the one for a PC. |
| RS50 and the G PRO wheels | The Pi's Linux has no force feedback for them. |

For the first two the page still shows the Wheel and Centering cards, and their settings do nothing.

### Fanatec

These bases work: CSL Elite and its version for the PlayStation 4, CSL DD, Gran Turismo DD Pro, ClubSport DD, ClubSport V2 and V2.5, Podium DD1 and DD2, CSR Elite, and Porsche 911 GT3 RS.

ClubSport V3, CSL Elite, CSL Loadcell and CSL LC V2 pedals on a USB cable of their own get rumble. The strong motor's rumble shakes the brake pedal and the light motor's the throttle pedal. This needs no setting. On an Extended controller, the game's steering force counts as rumble for them too. **Overall Gain** on the [Force Feedback](force-feedback.md) card sets how strong it is, with the pedals picked in the **Driven by** row.

### Thrustmaster

The T300RS works, with its switch at PS3 or PS4. It starts in a mode of its own, and the Pi switches it when it connects. That works with the round rim, the Open Wheel, Sparco R383 and Alcantara rims, and with no rim. With the Ferrari F1 rim on, the wheel stays in its start mode and gets no force.

These get no force from the Pi:

| Wheel | Why |
|---|---|
| T248, TX, TS-PC Racer, TS-XW | They start in a mode that nothing on the Pi switches. |
| T150, TMX, T500RS | The Pi's Linux has no force feedback for them. |

If your wheel is in one of these tables, a PC that runs PadForge can drive it and send it on to the Pi. See [Over Remote Link](#over-remote-link).

### Moza and other standard-PID wheels

Wheelbases of Moza, Cammus, VRS and Asetek follow the USB standard for force feedback, and Linux's driver for that standard runs them. They get the game's force and the [Centering](wheel-centering.md) card. PXN's V10 and V12 get the force alone. The standard has no command for a rotation range or for shift lights, so the range stays as the wheelbase has it.

---

## The Wheel card

Each setting has a reset button. **Reset All** resets all three.

| Setting | Range | Default | What it does |
|---|---|---|---|
| **Set Rotation Range** | On or off | On | Sends the wheel the range below. Off leaves the wheel at the range it has. |
| **Rotation Range** | What the wheel can turn, see below | 900° | How far the wheel turns from lock to lock. |
| **RPM Shift LEDs** | On or off | Off | Lights the wheel's shift lights from the game's engine speed. |

### Rotation Range

The slider ends at the wheel's own limits. A saved range past them loads as the nearer limit. A wheel with one fixed range shows that angle.

| Wheel | Range |
|---|---|
| Logitech G29, G923, G27, G25, Driving Force GT, Driving Force Pro | 40 to 900° |
| Logitech MOMO Racing, MOMO Force, Driving Force | 270°, fixed |
| Logitech WingMan Formula Force GP | 180°, fixed |
| Fanatec CSL Elite | 90 to 1080° |
| Fanatec ClubSport V2 and V2.5, CSR Elite, Porsche 911 GT3 RS | 90 to 900° |
| Fanatec CSL DD, Gran Turismo DD Pro, ClubSport DD, Podium DD1 and DD2 | 90 to 2520° |
| Thrustmaster T300RS, TS-PC Racer, TS-XW | 40 to 1080° |
| Thrustmaster T248 | 180 to 900° |
| Thrustmaster TX | 140 to 900° |

To set the range on the wheel itself, such as in a Fanatec base's tuning menu, turn **Set Rotation Range** off first. That does not take back a range that PadForge has sent, so set yours after it. Two more things change while the switch is off:

- A Fanatec base keeps its own centering spring. The command for the range is what turns that spring off.
- [Vehicle mode](wheel-centering.md#vehicle-mode) shows a **Wheel Range** row, because it has to know how far the wheel turns.

### Auto centering

A game that sends rumble alone leaves a wheel loose. **Auto Centering Strength** on the Centering card then holds it with a steady spring. [Wheel Centering](wheel-centering.md) has this mode and Vehicle mode, which steers like a car.

### RPM shift LEDs

The first light comes on at 70% of the engine's highest RPM. All of them are lit at 97%, and above 98.5% the whole strip blinks. It fills in 5 steps on a Logitech G29 or G27, in 9 on a Fanatec rim and in 15 on a Thrustmaster rim.

The game has to send its telemetry to the Pi over your network. The USB cable does not carry it. Turn telemetry on in the game, and enter the Pi's IPv4 address where the game's instructions say 127.0.0.1. You find it under **Settings**, then **General**, in the address on the card **Access Code**.

| Game | Port to enter |
|---|---|
| Forza Motorsport and Forza Horizon | 5300 |
| F1 22 to F1 25, DiRT and GRID | 20777 |
| BeamNG.drive and Live for Speed | 4444 |

[Setting up each game](game-telemetry.md#setting-up-each-game) says where the setting is. Project CARS 2, Automobilista 2 and EA SPORTS WRC light the strip through [Game Telemetry](game-telemetry.md). While that listens, the lights read the game from it, on the port that you set there.

Assetto Corsa, Assetto Corsa Competizione, iRacing, rFactor and rFactor 2, Le Mans Ultimate, RaceRoom, the first Automobilista, Euro Truck Simulator 2 and American Truck Simulator share their data only inside the PC they run on. The strip stays dark with them, unless [PadForge runs on that PC](#over-remote-link).

BeamNG.drive and Live for Speed do not send the highest RPM. The lights then go by the highest one seen, and read right once the engine has revved out.

---

## What "native" means here

A game sends its force feedback to the Extended controller in the form that every such device shares. PadForge reads it there. For the Logitech, Fanatec and Thrustmaster wheels above it writes the maker's own commands. For any other wheel it hands the effects to Linux's driver. [Outputs to Devices](../reference/device-outputs-internals.md#wheels-and-pedals) follows both ways in detail.

The force comes from the game. PadForge adds only what you turn on yourself: [centering](wheel-centering.md) and [Constant Force](force-feedback.md#constant-force).

---

## Force-feedback effects by vendor

| Effect | Logitech | Fanatec | Thrustmaster |
|---|---|---|---|
| Constant force | Native | Native | Native |
| Spring | Native | Native | Native |
| Damper | Native | Native | Native |
| Friction | Native on the G27, G25, Driving Force GT and Pro, a damper on the others | Native | As a damper |
| Inertia | As a damper | Native | As a damper |
| Waves (sine, square, triangle, sawtooth) | PadForge moves the constant force | PadForge moves the constant force | The wheel plays the wave |
| Spring mode of the Centering card | The wheel's own spring | A spring that PadForge keeps sending | The wheel's own spring |

When a game plays several effects at once, the wheel gets one of them: a spring, a damper or friction if there is one, and otherwise the strongest force. A Fanatec base plays both together.

**Overall Gain** on the [Force Feedback](force-feedback.md) card sets how strong the game's force is.

### Rumble plays on top of the centering spring on the generic path

A wheel has no rumble motor, so rumble comes out as shaking, about 8 times a second for the strong motor and 25 times a second for the light one. A wheel of another make that cannot play waves gets a steady push instead.

On a wheel of another make, rumble plays on top of Spring mode's centering spring. The game's own force and Constant Force take the wheel from the spring while they play, and the spring comes back when they stop. A wheel that can hold only one effect keeps the spring, and rumble waits.

---

## Over Remote Link

With [Remote Link](../guides/remote-link.md), a wheel can be plugged into one PadForge and drive a virtual controller on another. That can be a wheel at the Pi and a game on a PC that runs PadForge, or a wheel at the PC and a virtual controller on the Pi's cable.

- The Wheel and Centering cards are on the side that has the virtual controller. Their settings apply to the wheel on the other side.
- That side also reads the game's telemetry. PadForge on the PC can read the games that share their data only inside the PC, so the shift lights of a wheel at the Pi work with them too.
- The game's force, the range, centering and the shift lights cross the link, and so does the rumble of Fanatec pedals.
- A wheel of another make gets the game's force over the link, and no centering.

A wheel that the Pi cannot drive, such as a G923 or a TX, can be plugged into that PC instead. A Thrustmaster wheel needs Thrustmaster's driver there.

---

## What has been tried

No real wheel has been connected to a Pi yet, and no wheel has been tried over Remote Link. On a Raspberry Pi 400, stand-ins for a Logitech G29, a Thrustmaster T300RS and a Fanatec CSL DD took the force, the range and centering that PadForge sent them. A stand-in is a program that takes what the real wheel is documented to take. Windows and Linux both recognized the Extended controller as one with force feedback, and a test program's force came through it to a stand-in wheel.

## Related pages

- [Wheel Centering](wheel-centering.md): Spring mode, Vehicle mode and the Release Test.
- [Force Feedback](force-feedback.md): the strength of the game's force, Constant Force and Test Rumble.
- [Game Telemetry](game-telemetry.md): the games that send speed and RPM, and how to set them up.
- [Trigger Deadzones](trigger-deadzones.md): the pedals' dead zones and curves.
- [Remote Link](../guides/remote-link.md): how to pair the Pi with PadForge on a PC.

*Last updated for PadForge Embedded 7.0.0.*
