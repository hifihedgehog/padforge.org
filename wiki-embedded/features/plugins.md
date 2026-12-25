# Test Controller and Replay

*Two ways to try a mapping with no controller in your hand: a controller that moves by itself, and a recording that plays back.*

PadForge on the Pi comes with two plugins. The **Test Controller** moves its sticks and triggers and presses its buttons by itself, or it holds them where you put them. **Replay** plays a [problem recording](problem-recorder.md) back as the devices that made it.

Both give PadForge devices like any other. They have rows on the [Devices](devices.md) page, drive virtual controllers and start macros. Your computer cannot tell them from a real controller, so it acts on every press.

![The page Plugins under Extras. The card at the top says that one plugin runs, and the card Test Controller below it is open, with What Moves, Pattern, the times and the switches for the buttons](../images/plugins-test-controller.webp)

---

## Turn them on

1. Open **Extras** and click the tile **Plugins** under **With Other Programs**.
2. Turn on the switch at the top. It is off at first, and neither plugin runs without it.
3. Under **Built In**, turn on the switch of **Test Controller** or **Replay**. A click on the name opens its settings.

The card at the top counts what runs, as in *Plugins running: 1. Devices they added: 1.*

The Pi keeps the switches and the settings when it restarts. When you turn a plugin off, its rows leave the list. A row that a virtual controller uses stays there with its mappings, as a device that is not connected.

These two are all there is. The Pi takes no plugins from other makers.

---

## Test Controller

While its switch is on, the Devices page has the row **Test Controller**. Your computer gets nothing from it yet. Pick the row. Beside **Used By**, click the chip of a virtual controller, or **New Controller** if you have none yet. Each control then takes its usual place, and [Mappings](mappings.md) is where you change that.

The sticks and the triggers move together, rest, and move again. All the while one button after another is held down.

| Setting | What it does | Range | At first |
|---|---|---|---|
| **What Moves** | Picks the parts that move | **Sticks and Triggers**, **Sticks** or **Triggers** | **Sticks and Triggers** |
| **Pattern** | **Sweep** takes both sticks up and down and from side to side, over their whole range. **Circle** takes them once around the edge. | | **Sweep** |
| **Move Time** | How long one movement takes. The triggers go all the way in and out in that time. | 0.5 to 20 s | 4 s |
| **Rest Time** | How long the sticks then stand in the middle, with the triggers let go | 0 to 20 s | 2 s |
| **Press Buttons** | Holds one button after another | on or off | on |
| **Press Navigation Buttons** | Adds A, B, Back, Start and Guide to those buttons | on or off | off |
| **Turn the D-Pad** | Turns the D-pad once around in each movement | on or off | off |
| **Press Time** | How long each button is held | 50 to 5,000 ms | 250 ms |
| **Controllers** | How many Test Controllers there are | 1 to 4 | 1 |
| **By Hand** | Stops the motion, so that you [set each control yourself](#by-hand) | on or off | off |
| **Reads per Second** | No setting, but a count: how often PadForge read the first Test Controller in the last second | | |

With **Press Navigation Buttons** off, the Test Controller presses X, Y, the shoulder buttons and the clicks of the sticks. The other five and the D-pad are off at first because Windows acts on them. A, B, Back, Start and the D-pad of an Xbox controller go to the window in front, and Guide opens Xbox Game Bar.

With more than one, the rows are **Test Controller**, **Test Controller 2** and so on. All of them move alike. Give each one a virtual controller of its own to see how a game takes several players.

Each setting has a reset at its end. **Reset All** puts all of them back.

The line under the card's name says what the Test Controller is doing: *Off*, *Running.* or *Running, by hand.* If it says *Starts with the engine*, the switch at the top of the page is still off.

### By Hand

![The controls of By Hand: a square for each stick with a dot in it, a slider for each trigger, and eleven buttons from A to Guide, of which one is held down](../images/plugins-by-hand.webp)

Turn on **By Hand** and the motion stops. Under the switch you get a square for each stick, a slider for each trigger and eleven buttons.

- Drag the dot in a square to move that stick. An arrow key moves it by a twentieth of the way to the edge, and Home puts it in the middle.
- Click a button to hold it down, and click it again to let it go.

Everything stays where you leave it, also when the Pi restarts. You can hold a stick a little off the middle and watch what a [dead zone](stick-deadzones.md) does with it. The D-pad has no control here.

---

## Replay

With Replay you do something once on a real controller and repeat it as often as you like. Record it, change a mapping or a curve, and play the same input again to see the difference.

1. Make a recording with the [Problem Recorder](problem-recorder.md) and save it. Leave its part **Input** in the file.
2. Turn on the switch of **Replay**. The button **Open a Recording…** appears beside it.
3. Press the button and choose the zip in your browser. The row **Recording** then shows its name and its length.
4. On the Devices page, each device that was connected during the recording has a row with *(Replay)* behind its name, such as *DualSense Wireless Controller (Replay)*. Give it to a virtual controller.
5. Press **Play** in the row **Playback**.

![The card Replay, open. The row Recording has the name and the length of a file, the row Playback has Play, Stop and the place in the recording, and Repeat is under it](../images/plugins-replay.webp)

**Play** starts at the beginning and keeps the pauses as they were. The place in the recording is beside the buttons, as in *0:12 of 1:30*. **Stop** ends it and lets go of everything. **Repeat**, off at first, starts the recording again at its end until you press **Stop**.

Only the input comes from the recording. Your own mappings apply, even when somebody else recorded it.

PadForge closes the recording when it restarts. Open the same file again, and its rows still have their mappings.

### When a recording does not open

PadForge says why:

| Message | What to do |
|---|---|
| *It holds more than 16 devices, and Replay plays 16 at most.* | Every row of the Devices page counts, connected or not. Remove the rows that you no longer need and record again. |
| *It holds no device's input.* | The part **Input** was left out, or nothing was connected. Record again. |
| *It is not a problem recording PadForge can read.* | Choose the zip that the Problem Recorder saved, or the text file inside it. |

---

## What has been tried

The Test Controller and Replay ran on a Raspberry Pi 400. The recording that Replay played there held the Test Controller. Nobody has played back a recording of a real controller on a Pi yet.

---

## Related pages

- [Problem Recorder](problem-recorder.md): make the recording that Replay plays.
- [Devices](devices.md): give a device to a virtual controller, and remove rows.
- [Mappings](mappings.md): what each control drives.
- [Several controllers on one cable](../guides/several-controllers.md): what your computer can take at once.

---

*Last updated for PadForge Embedded 7.0.0.*
