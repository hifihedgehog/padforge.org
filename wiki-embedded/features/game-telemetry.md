# Game Telemetry

*A driving game sends the Pi its speed, RPM, gear, pedals and steering. Map them like a controller's inputs, start macros with them, and light a wheel's shift lights.*

![The Game Telemetry page under Extras. Its switch is on, the card says that the Pi waits for a game on UDP port 20777, Game reads Auto-Detect, and More is open with the two ports and Full Speed](../images/game-telemetry-page.webp)

Most driving games can send their telemetry to another device on the network. The Pi reads Forza, F1, DiRT Rally 2.0, EA SPORTS WRC, BeamNG.drive, Live for Speed, Project CARS 2 and Automobilista 2. You can [describe another game](#custom-formats) yourself.

The telemetry comes over your network and not the USB cable. The computer that runs the game has to be on the same network as the Pi, and most games need the Pi's address.

The values arrive on a row of the [Devices](devices.md) page. While the Pi listens, the [shift lights](wheel.md#rpm-shift-leds) of a wheel and its [Vehicle mode](wheel-centering.md#vehicle-mode) take the game's data from there too. So does a mouse that [steers](mouse-steering.md) with **Centering** at **From Telemetry** or with **Lock at Speed** below 100%.

---

## Turning it on

1. On the page, open **Extras** and click **Game Telemetry** under **More Ways to Play**. Turn on the switch at the top, **Listen for Game Telemetry**. It is off at first. The tile has the same switch.
2. Under **Game**, leave **Auto-Detect**, which tells the game by what it sends. Or pick your game, and PadForge reads that one alone.
3. Open **More** and look at **Game Telemetry Port**. The game has to send to this number. It is 20777 at first, as in F1, the Codemasters games and EA SPORTS WRC.
4. In the game, turn on telemetry and enter the Pi's IPv4 address and the port. [Setting up each game](#setting-up-each-game) says where. You find the Pi's address under **Settings**, then **General**, in the address on the card **Access Code**.
5. Drive. The card at the top names the game.

If you pick **Project CARS 2 and Automobilista 2**, the port changes to 5606, because these two always send there. Pick another game, and 20777 comes back, unless you changed the port in the meantime.

The port can be any number from 1024 to 65535. Press Enter after typing, and the new one counts within a few seconds. **Game**, the ports and **Full Speed (km/h)** rest while the switch is off.

While it is on, every device on your network can send values. There is no code.

### The status line

While the switch is on, the page, its tile and the row on the Devices page show the same line.

| Line | What it means |
|---|---|
| **Waiting for a game on UDP port 20777.** | The Pi listens. In the last second nothing has come that PadForge can read. |
| **Listening on UDP port 20777. F1 25 from** and an address | A game sends. The line names it and the address it sends from. |
| **UDP port 20777 is in use by another program.** | Something else on the Pi has that port. PadForge tries again every few seconds. Pick another port if the line stays, and enter it in the game too. |
| **Waiting for Assetto Corsa or Assetto Corsa Competizione.** | You picked two games that [cannot reach the Pi](#games-that-cannot-reach-the-pi). |
| **Stopped** | The switch is off, or PadForge's engine does not run. |

With a [forward port](#forward-to-port) set, the line ends with *Forwarding to port 20778.*

### Forward to Port

Most games send to one address only. If a program on the PC needs the telemetry too, SimHub for one, the Pi can hand it back. Set **Forward to Port**, under **More**, to the port that the program listens on. Once PadForge has read a packet of the game, the Pi copies each one to that port of the PC that sent it. At 0, the default, it copies nothing.

Give the other program a port of its own, such as 20778. With the number of **Game Telemetry Port**, nothing is forwarded. If Windows asks whether that program may receive from the network, allow it.

SimHub also works the other way. Leave the game as it is, and add the Pi's address and port to the forwarding list in SimHub's game configuration.

### Full Speed

**Full Speed (km/h)**, under **More**, is the speed that moves the row's Speed axis all the way. It goes from 10 to 1000 and is 300 at first. A faster car holds the axis at its end. The speed in a [Custom Expression](#telemetry-in-custom-expression-triggers) does not depend on it.

### Profiles

Each [profile](../guides/profiles.md) keeps its own switch, game, ports and Full Speed, so loading another profile can turn the telemetry off. The [custom formats](#custom-formats) are one list for all profiles. A profile that you export does not carry them.

---

## Setting up each game

Where the game or its file has 127.0.0.1, enter the Pi's IPv4 address, since that number stands for the PC itself. The port is 20777 unless the table names another.

| Game | Where to turn telemetry on |
|---|---|
| Forza Horizon 4, 5 and 6 | In the settings, under HUD and Gameplay: turn Data Out on, then enter Data Out IP Address and Data Out IP Port. |
| Forza Motorsport 7, Forza Motorsport (2023) | In the HUD options: the same three, and Data Out Packet Format at Car Dash |
| F1 22, F1 23, F1 24, F1 25 | In Game Options, Settings, UDP Telemetry Settings: turn UDP telemetry on and enter the address and the port. With broadcast mode on, the game sends to your whole network and needs no address. PadForge reads the UDP formats 2022 to 2025. |
| DiRT Rally 2.0 and other Codemasters games | In `Documents\My Games\DiRT Rally 2.0\hardwaresettings\hardware_settings_config.xml`, change the `udp` line to `<udp enabled="true" extradata="3" ip="ADDRESS" port="20777" delay="1" />`, with the Pi's address in place of `ADDRESS`. PadForge reads only the layout of `extradata="3"`. |
| EA SPORTS WRC | Run the game once, so that it writes `Documents\My Games\WRC\telemetry\config.json`. In that file, under `udp` and `packets`, find the entry with `"structure": "wrc"` and `"packet": "session_update"`. Set its `bEnabled` to `true`, its `ip` to the Pi's address and its `port` to 20777. Start the game again. |
| BeamNG.drive | In Options, Other: turn OutGauge on and enter its IP and port. Newer versions have it under Protocols there. |
| Live for Speed | In `cfg.txt` in the game's folder: `OutGauge Mode 1`, the Pi's address after `OutGauge IP`, and the port after `OutGauge Port`. The game sends only in the cockpit view. |
| Project CARS 2, Automobilista 2 | In Options, System: UDP Frequency at 1 and UDP Protocol Version at Project CARS 2. With the frequency at Off nothing is sent. The game sends to your whole network and needs no address. Its port is always 5606. |

### Games that cannot reach the Pi

Four games stand in the **Game** list and never send to another device:

- Assetto Corsa and Assetto Corsa Competizione keep their telemetry in the memory of the PC they run on.
- For Euro Truck Simulator 2 and American Truck Simulator, PadForge reads MrHokss's plugin [ets2-telemetry-udp](https://github.com/MrHokss/ets2-telemetry-udp). It sends only to the PC it runs on.

PadForge on that PC reads all four. Turn on [Game Telemetry](https://padforge.org/docs/features/game-telemetry/) there and connect the PC with [Remote Link](../guides/remote-link.md#4-share-and-assign). Its Game Telemetry row then stands on the Pi's Devices page, and you map it like a controller. The shift lights, Vehicle mode and the source **Game Telemetry** in a Custom Expression read only what reaches the Pi itself.

---

## The Game Telemetry row

While the switch is on, the [Devices](devices.md) page lists **Game Telemetry**. The row stays with no game running, so you can map it before you start one. If you remove it, it comes back. Pick it, and **Test Inputs** moves with the car.

| Axis | At rest | Full |
|---|---|---|
| Speed | The car stands | The speed in **Full Speed (km/h)** |
| RPM | 0 | The game's max RPM |
| Throttle, Brake, Clutch, Handbrake | Released | Fully pressed |
| Steering | Centered | Full left or right |

| Button | Down while |
|---|---|
| Driving | The game says that you are driving. A game that does not tell counts as driving while it sends. |
| Reverse, Neutral, Gear 1 to Gear 18 | That gear is in. |

Forza, Project CARS 2 and Automobilista 2 tell when you are driving, and so does a custom format with the field **Driving (Not 0)**.

A second without data brings every axis and button back to rest.

PadForge maps nothing of the row by itself. Pick **Game Telemetry** on the Devices page and click the virtual controller under **Used By**. Then open that controller's [Mappings](mappings.md) and put the throttle on a trigger, or a gear on a button. The buttons can start [macros](../guides/macros.md#triggers) too, and so can the axes except Steering and the variables of a custom format. A macro can run in sixth gear or past a point of the brake.

### Games PadForge reads

| Game | Speed | RPM, max RPM | Gear | Pedals | Steering | Road surface |
|---|---|---|---|---|---|---|
| Forza, Car Dash packets | Yes | Yes | Yes | Throttle, brake, clutch, handbrake | Yes | Puddles only |
| Forza, Sled packets | Yes | Yes | No | No | No | Puddles only |
| F1 22 to F1 25 | Yes | Yes | Yes | Throttle, brake, clutch | Yes | Yes |
| DiRT Rally 2.0 and Codemasters | Yes | Yes | Yes | Throttle, brake, clutch | Yes | No |
| EA SPORTS WRC | Yes | Yes | Yes | Throttle, brake, clutch, handbrake | Yes | No |
| BeamNG.drive, Live for Speed | Yes | RPM only | Yes | Throttle, brake, clutch, handbrake | No | No |
| Project CARS 2, Automobilista 2 | Yes | Yes | Yes | Throttle, brake, clutch, handbrake | Yes | Yes |

Where a game sends no max RPM, PadForge takes the highest RPM it has seen from that game. The RPM axis is right once you have revved the engine all the way.

The road surface is no axis of the row. A wheel's [Vehicle mode](wheel-centering.md#vehicle-mode) takes the grip from it.

**Auto-Detect** stays with the game it found. Another takes over after three of its packets in a row, or after a second of silence.

---

## Telemetry in Custom Expression triggers

A [Custom Expression](../guides/macros.md#custom-expression-trigger-mode) runs a macro when a formula becomes true. Add a variable, pick **Game Telemetry** in the first list of its row, and pick what it reads in the second:

| It reads | Its numbers |
|---|---|
| **Speed (km/h)**, **Speed (mph)** | The speed in that unit. A new variable starts with km/h. |
| **RPM**, **Max RPM** | Revolutions per minute |
| **RPM (% of Max)** | 0 to 100 |
| **Gear (-1 Reverse, 0 Neutral)** | -1 for reverse, 0 for neutral, then 1 and up |
| **Throttle (%)**, **Brake (%)**, **Clutch (%)**, **Handbrake (%)** | 0 to 100 |
| **Steering (-100 Left to 100 Right)** | -100 to 100 |
| **Driving (1 or 0)** | 1 while you drive |
| The name of a custom variable | Its number after **Scale** |

With `a` on **Speed (km/h)** and `b` on **Gear (-1 Reverse, 0 Neutral)**, the formula `a > 120 && b == 3` runs the macro above 120 km/h in third gear. Always compare a telemetry variable with a number. The macro runs once the result reaches 0.5, and a bare speed passes that as soon as the car rolls.

The virtual controller needs no Game Telemetry row for this, but like any other it needs a device that is connected. Every value is 0 while no game sends.

---

## Custom formats

For a game that PadForge does not know, press **Custom Formats…** beside **Games PadForge Does Not Know**, under **More**. There you describe the game's packets, field by field. You need its maker's description of them, and the game has to be able to send them over UDP to the Pi's address.

![The window Custom Formats with a binary format named My Rally Game. Its fields read the speed, the RPM, the gear and a variable named Turbo](../images/game-telemetry-custom-formats.webp)

**Add** starts a format with one field, the speed. **Duplicate** and **Delete** act on the one that is picked in the list.

| Setting | What it is |
|---|---|
| **Name** | What the **Game** list calls it, as in *My Rally Game (Custom)*. It cannot hold a colon or a vertical bar. |
| **Packets** | **Binary** or **JSON** |
| **Length (bytes)** | For **Binary**. Only packets of exactly this size are read, up to 65,507. With 0 every packet is. |
| **Byte Order** | For **Binary**. **Little-Endian** puts the least significant byte first, as nearly every PC game does. **Big-Endian** puts the most significant one first. |
| **Required Key** | For **JSON**, under **More**. Only packets with this key are read. Without one every JSON packet is. |
| **Gear Values** | Under **More**. Turn it on if the game has numbers of its own for **Reverse** and **Neutral**, such as 0 and 11. While it is off, a negative gear is reverse and 0 is neutral. |

Under **Fields**, each row reads one number. **Add Field** adds a row, and the X at its end removes it.

| Column | What it holds |
|---|---|
| **Variable Name** | A name for a variable of your own |
| **Reads Into** | What the number is: **Speed (km/h)**, **RPM**, **Max RPM**, **Gear**, **Throttle (0 to 1)**, **Brake (0 to 1)**, **Clutch (0 to 1)**, **Handbrake (0 to 1)**, **Steering (-1 to 1)**, **Driving (Not 0)** or a **Variable** |
| **Offset**, **Type** | For **Binary**. The byte where the number starts, counted from 0, and its type. `u8`, `u16` and `u32` have no sign, `s8`, `s16` and `s32` have one, and `f32` and `f64` have a decimal point. The digits say how many bits it has. |
| **JSON Key** | For **JSON**. The key, with dots for nested objects, as in `car.engine.rpm`. |
| **Scale** | The number is multiplied by this, 1 at first. A pedal that goes from 0 to 255 needs 0.00392. |
| **Min**, **Max** | Where a variable's axis is at rest and where it is full, 0 and 1 at first |

**Auto-Detect** tries your formats before the games it knows, as long as they have a length or a required key. A format with neither is read only while you pick it under **Game**.

Each **Variable** becomes an axis of the row, after Steering, and a value for Custom Expressions. The row has room for 17 of them. Any more work in expressions alone. A variable keeps its axis when you rename it or delete another one, so your mappings stay right. A Custom Expression goes by the name, so pick a renamed variable there again.

**Save** checks all formats and names the first problem at the foot of the window, such as *Two formats are named My Rally Game.* It saves nothing until that is mended. **Cancel** drops your changes. If you rename or delete the format that is picked, **Game** goes back to **Auto-Detect**.

---

## Adaptive Trigger Effect

The macro step [Adaptive Trigger Effect](../guides/macros.md#adaptive-trigger-effect) makes the triggers of a DualSense, a DualSense Edge or a Flydigi Apex stiff, or shakes them. With a telemetry formula in front of it, the triggers follow the car. The game's own trigger effects go first, and the macro's plays on a trigger that the game leaves alone.

An Xbox controller with motors in its triggers can play the vibrating effects, with [Translate Adaptive Trigger Vibrations](impulse-triggers.md#translate-adaptive-trigger-vibrations) turned on.

### Examples

Each is a macro with **Fire** at **Custom Expression** and one variable.

| What you get | The variable `a` | Formula | The macro's step |
|---|---|---|---|
| L2 gets stiff while you brake | **Brake (%)** | `a > 30` | **Adaptive Trigger Effect**: **Feedback** on **Left (L2)**, held **While the Macro’s Trigger Is Held** |
| R2 buzzes when it is time to shift | **RPM (% of Max)** | `a > 95` | **Adaptive Trigger Effect**: **Vibration** on **Right (R2)**, held **For a Set Time** |
| The light shows third gear | **Gear (-1 Reverse, 0 Neutral)** | `a == 3` | [Set Lightbar Color](../guides/macros.md#set-lightbar-color) with **Sticky (Hold)**. Make one macro for each gear. |

---

## What has been tried

Test programs have sent the Pi the packets of a game. The row, a custom format and the forward port worked. No game has sent to a Pi yet, so watch the status line and **Test Inputs** before you rely on a mapping.

## Related pages

- [Force feedback wheels](wheel.md): the shift lights, and which games reach them
- [Wheel Centering](wheel-centering.md): a pull that follows the car's speed and the road
- [Macros](../guides/macros.md): formulas, triggers and steps
- [Devices](devices.md): the row and its inputs
- [Network](network.md): the Pi's address and the ports it answers on

*Last updated for PadForge Embedded 7.0.0.*
