# Shift Layers

*A second set of mappings for the same virtual controller, turned on with a button, a chord or an axis. Shift and Caps Lock do the same on a keyboard.*

![The Mappings section in its List view. A row of three chips reads Base, Pit Stop and Map, two of them with a color dot. Pit Stop is selected, and the list below shows the rows of that layer.](../images/shift-layers-row.webp)

While a shift layer is on, its rows replace your Base mappings or lie on top of them. Hold a bumper, and the face buttons become the D-pad. Press a button on the wheel, and the same four buttons work the pit menu until you press it again.

Each virtual controller has its own layers. Open the controller's page, go to **Mappings** (**Keys & Mouse** on a **Keyboard + Mouse** controller), click **List**, and click **Add Layer**. The layers run on the Pi, so your computer gets only the result.

---

## Concepts

**Base** is always there. It is on whenever no shift layer is on, and it holds the rows that you map first. A row belongs to the layer that was selected when you mapped it. One output can therefore have one source on Base and a different one on each layer.

**Unmapped Controls** in a layer's window decides about the outputs that the layer has no row for. With **Do Nothing**, the default, the layer replaces Base and these outputs stay at rest. With **Fall Through to Base**, the layer lies over Base and they keep their Base mappings.

A layer that falls through to Base can still leave out single outputs. Open a row on that layer and turn on **Do Not Inherit**. That output then gets nothing from Base while the layer is on. The switch shows only on a layer set to **Fall Through to Base**.

---

## Make a shift layer

1. Open the controller's page, go to **Mappings** and click **List**.
2. Click **Add Layer**. The **Shift Layer** window opens. Its name is `Shift 1` or the next free number.
3. In the row **Held With**, click **Record** and press the button that turns the layer on. The recording ends by itself after 10 seconds. You can also pick the input from the list. It can be on any device that is assigned to this controller.
4. Click **Save**. A chip with the layer's name appears beside **Base**. It is selected, so the list shows the rows of the new layer.
5. Map the rows the way you map them on Base.
6. Hold the button and press the controls that you mapped.

Click the **Base** chip to return to the Base rows.

---

## The Shift Layer window

![The Shift Layer window with More open. It shows the name Pit Stop with a wrench icon, the input under Pressed With, Unmapped Controls on Fall Through to Base, the mode Toggle and an orange layer color.](../images/shift-layers-window.webp)

**Add Layer** opens this window for a new layer, and **Configure Activator…** in a chip's menu opens it for a layer that exists. **More** holds the settings that few layers need. It opens by itself for a layer that uses one of them, the color aside. **Delete Layer** stands at the bottom for a layer that exists.

**Save** needs a name that no other layer of this controller has. It also needs an input, except in the modes **Cycle** and **No Button**.

| Setting | What it does |
|---|---|
| Icon, the square button before the name | The picture that the display shows when the layer turns on. **Emoji** has the emoji by category. **Images** has the pictures of your [icon packages](menus.md#icon-packages), and **Browse Files…** there takes a picture or a package from the device in front of you. **Reset to Default** brings back `⇧`. |
| **Name** | The text on the chip and on the display. |
| **Held With** | The input that turns the layer on, with **Record** and **Clear**. The row is called **Pressed With** for Toggle, Latch and Sticky, and **Next Layer With** for Cycle. |
| **And With** | The second input of a chord. A Cycle layer has **Previous Layer With** here. |
| **Axis Threshold** | How far an axis has to go, for **Axis Past Threshold**: 0.05 to 1.00 of its full travel, 0.50 by default. |
| **Unmapped Controls** | **Do Nothing**, the default, replaces Base. **Fall Through to Base** lies over it. |
| **Mode** | Under **More**. Whether the layer is held, switched or stepped through. See [Modes](#modes). |
| **Activator Kind** | Under **More**. A button, a chord or an axis. See [Activator kinds](#activator-kinds). A Cycle layer takes buttons only. |
| **Only While in Layer** | Under **More**. The input counts only while the chosen layer is on. **Any Layer** is the default. See [Per-layer activators](#per-layer-activators). |
| **Fire on Release** | Under **More**, for Toggle, Latch, Cycle and Sticky. The layer changes when you let the button go. With a **Delay**, the press must have lasted that long. |
| **Also Fire Activator’s Own Mapping** | Under **More**, cleared by default. While it is cleared, the press changes the layer and nothing else: every row that reads the same input sees it released. Check it, and the button also does what it is mapped to. |
| **Cycle Through Layers** | Under **More**, for Cycle. See [Cycle queue](#cycle-queue). |
| **Delay** | Under **More**, 0 to 2000 ms, 0 by default. In Hold, the layer turns on after the input has been held that long. In Toggle, Latch and Sticky, a shorter press does nothing and a longer one changes the layer once. Cycle has no delay. |
| **Auto-Cancel After Inactivity** | Under **More**, for Toggle, 0 to 30000 ms, 0 by default. The layer turns itself off when none of its own rows has done anything for that long. The time starts when the layer turns on and starts again with each output of the layer: a button, a stick past 10 percent, a trigger past 5 percent or a finger on the touchpad. With 0, the layer stays on until you turn it off. |
| **Flyout** | Under **More**. How long the Pi's display shows the layer. See [The engaged-layer flyout](#the-engaged-layer-flyout). |
| **Layer Color** | Under **More**. Colors the dot on the chip and on the display. **Reset Layer Color** removes it. |

On the chip **Base**, **Configure Activator…** opens the window as **Configure Base**. It has the name, the icon, the flyout and the color, and nothing else.

---

## Activator kinds

| Kind | The layer reacts when |
|---|---|
| **Button** | one button, key or D-pad direction is pressed. This is the default. |
| **Chord (A + B)** | two inputs are held together. They can be on two devices, for example a paddle on the wheel and a button on the shifter. A layer from an imported profile can need up to four inputs, and the page shows two of them. If you pick another input under **Held With**, the further ones are gone. Another one under **And With** leaves them in place. |
| **Axis Past Threshold** | an axis reaches the threshold. The trigger of a gamepad counts from its rest position, a stick from its middle in both directions. The pedal of a wheel and the throttle of a flight stick count from the end where they stand when you click **Save**, so keep your foot off the pedal then. |

Pick the kind before you click **Record**. The row takes only inputs of the kind that is set, so a trigger or a stick needs **Axis Past Threshold** first.

---

## Modes

| Mode | What it does |
|---|---|
| **Hold** | The layer is on while you hold the input. This is the default. |
| **Toggle** | One press turns the layer on, and the next one turns it off. |
| **Latch** | A press turns the layer on, and it stays on. The same button leads back to Base. The button of another Latch layer switches straight to that layer. |
| **Cycle** | One button steps through a list of layers. See [Cycle queue](#cycle-queue). |
| **Sticky (One-Shot)** | One press turns the layer on for the next control that you use, and letting that control go turns the layer off. Buttons, sticks, triggers, the D-pad and the touchpad count, on every device of this controller. Motion does not count. |
| **No Button** | The layer has no input of its own. A Cycle layer or a macro with [Switch Layer](macros.md#switch-layer) turns it on. |

### Cycle queue

A layer in **Cycle** mode has two inputs and a queue of layers.

- **Next Layer With** steps forward and **Previous Layer With** steps back. Both move the same position in the queue. They can be on two devices, and you can leave either one empty.
- **Cycle Through Layers** lists the layers of this controller. The checked ones are in the queue.
- **Wrap Around** is checked by default. A step past the last layer goes to the first one, and a step back from the first goes to the last. Clear it, and the queue stops at both ends.
- **Include Base** is cleared by default. Check it to have Base as a stop in the queue.

With **Include Base** cleared, the queue never comes back to Base. The first press of **Next Layer With** goes to the first checked layer, and all later presses stay among the checked layers. To get out, check **Include Base**, or give another button a macro with [Switch Layer](macros.md#switch-layer) set to Base.

The layer that carries the queue is a layer like the others, with rows of its own. It turns on only when it is checked in its own list, and it is missing there while it is new. Save it, open it again with **Configure Activator…**, and check it.

The queue follows the order of the list, which is sorted by the layers' names. Names such as `1 Menu`, `2 Combat` and `3 Vehicle` set the order. Name the layers before you check them, because a later rename leaves the queue as it was.

---

## Per-layer activators

Set **Only While in Layer** to make an input count only while a certain layer is on. PadForge looks at the layer when the input goes down, and the answer holds for the whole press:

- A press that starts on the chosen layer counts until you let go, even if the layer changes meanwhile.
- A press that starts on another layer does not count, even if the chosen layer turns on during the press.
- In a Cycle layer, **Next Layer With** and **Previous Layer With** are each checked on their own press.
- If you delete the chosen layer, the input no longer counts. The window still shows the old name until you pick another layer.

One button can therefore do something different on each layer. Every layer then needs its own way out. A Latch layer that counts only on Base cannot be left with its own button, because the second press comes while Base is off.

Do not give one button to two Latch layers. One press can run both of them, and the order in which you added them decides which layer stays on.

To step through layers with one button, use the mode **Cycle**. For Base, Combat, Vehicle and back to Base, make the layers `Combat` and `Vehicle` with the mode **No Button**. Add a third layer with the mode **Cycle**, record the button next to **Next Layer With**, check Combat and Vehicle under **Cycle Through Layers**, and check **Include Base**.

---

## The row of layers

The chips stand at the top of **Mappings**, in the **Picture** view and in the **List** view. They appear with the first shift layer. **Base** comes first, and the others follow in the order in which you added them. A dot on the chip shows the layer's color.

The selected chip is the layer that you edit. Selecting it does not turn the layer on. To see which layer is on, look at the **Shift Layers** chip over the list. It lights up while a shift layer is on, and its tooltip names the layer.

Right-click a chip for its menu, or rest a finger on it for a moment. With the keyboard, move to the chip and press Shift+F10 or the menu key.

- **Configure Activator…** opens the window above.
- **Rename Layer…** changes the name and nothing else.
- **Copy Layer Rows** keeps a copy of the layer's rows until PadForge restarts. You can paste it on any layer of any controller.
- **Paste Rows into Layer** replaces the rows of this layer with the copy. It does nothing while nothing has been copied.
- **Clear Layer Rows** removes all rows of the layer at once, without asking. The layer stays.
- **Delete Layer** asks first. It removes the layer with its rows, its key colors and its gyro setting, and takes it out of every Cycle queue of this controller. Macros that were limited to the layer are turned off and set to **Any Layer**, and so are the macros on a layer of the same name on your other controllers. A menu that was limited to it does not open until you pick another layer for it.

---

## The engaged-layer flyout

![The Pi's display with a PC's picture. A small dark panel in the middle of the lower edge shows a wrench, the name Pit Stop and an orange dot.](../images/shift-layers-flyout.webp)

When a layer turns on, a small panel at the bottom of the Pi's display shows its icon, its name and its color. It lies over PadForge's own pages and over a PC's picture, and it shows on a display that has gone black. The Pi has no way to draw on your computer's screen, so without [a display](../features/the-display.md) there is no panel, and the layers work the same.

**Flyout** in the layer's window sets how long it stays:

- **While the Layer Is On**, the default for a shift layer, keeps it up until the layer changes.
- **For 2 Seconds** shows it briefly when the layer turns on. This is the default for Base.
- **Never** shows nothing for the layer, and nothing for Base when that layer ends.

Back on Base, the display shows the name and icon of Base once for 2 seconds. Set **Flyout** to **Never** in **Configure Base** to leave that out.

When several controllers have a layer on, the display shows the one of the controller whose page is open, and otherwise the one with the lowest number. PadForge looks about 30 times a second, so a layer that is on for less than that may show nothing. A picture that is no longer there is shown as `⇧`.

**Shift Layer Flyout** under **Extras** > **Overlays** turns the panel off for all layers. The layers still work, and their windows no longer have the **Flyout** row.

---

## Multi-activator resolution

One controller can have several layers on at the same time, and only one of them applies.

Among layers in Hold, Toggle and Sticky mode, the one that turned on last applies. When it goes off, the one before it applies again if it is still on. When all are off, Base applies.

Latch and Cycle go over all of these. While a Latch layer is on, or a queue stands on a layer, a Hold layer does not show through. That ends when you press the Latch button again, press the button of another Latch layer, step a queue, or run a macro with [Switch Layer](macros.md#switch-layer). Latch and Cycle share one place, so the last one that you press applies.

A **Switch Layer** macro acts like a Latch. When it switches to Base, it also turns off every Toggle and Sticky layer. A layer whose button you still hold comes back.

---

## Beyond mapping rows

Layers work with every type of virtual controller. They have rows for the buttons and axes of Xbox, PlayStation, Nintendo and Extended controllers, for keyboard keys and the mouse, and for MIDI notes. Four other things can follow a layer:

- Each [macro](macros.md#layer) has a **Layer**. With **Any Layer** it always fires. A macro on a shift layer fires only while that layer is on. A macro on Base fires on Base, and on a layer that is set to **Fall Through to Base**.
- A [menu](menus.md#menus-and-shift-layers) can be limited to one layer.
- [**Key Colors**](../features/lighting.md#key-colors) can be different on each layer. **Other Lights** says what the keys without a color show on a shift layer: **Base Layer Colors**, **Same as Lightbar**, **Off** or **One Color**.
- [**Gyro On**](gyro.md#gyro-on) in **Motion & Touch** has a setting for each layer, so the gyro can aim on one layer and rest on the others.

---

## Worked example: a Pit Stop layer for a racing sim

The goal: one press of a button on the wheel turns A, B, X and Y into the D-pad, for a sim whose pit menu takes the D-pad. A second press brings the four buttons back.

1. Open the controller's page, go to **Mappings** and click **List**. On Base, the wheel and the pedals drive steering, throttle and brake, and four buttons are A, B, X and Y.
2. Click **Add Layer** and type `Pit Stop` as the name. Click the icon button before it and pick `🔧`.
3. Set **Unmapped Controls** to **Fall Through to Base**, so that steering and pedals work on.
4. Open **More** and set **Mode** to **Toggle**.
5. Next to **Pressed With**, click **Record** and press the button on the wheel.
6. Choose an orange **Layer Color** and click **Save**. The Pit Stop chip is selected.
7. Map the four D-pad rows: up to the button that is Y on Base, down to A, left to X and right to B.
8. Open the rows of A, B, X and Y and turn on **Do Not Inherit** in each. Without it, each button would also send its letter, because the layer falls through to Base.

Press the wheel button on the way into the pits. The display shows the wrench, and the four buttons move through the pit menu. Press it again on the way out.

---

## Where shift layers live

Layers are part of the [profile](profiles.md). Another profile has other layers, and none of them carries over.

Which layer is on is never saved. After a restart and after a profile switch, every controller is on Base. Saving a change in a layer's window also puts its controller back on Base, unless you changed only the icon, the color or the flyout.

---

## What has been tried

Every mode and every kind of activator has run on a Raspberry Pi 400 with a stand-in, a program that sends what a real controller sends. Copying, pasting, renaming, icons and colors have run there as well. The running program has drawn the panel over a PC's picture, but no real display was connected when it did.

---

## Related pages

- [Button and Axis Mappings](../features/mappings.md): the rows that a layer holds.
- [Macros](macros.md): macros on one layer, and **Switch Layer**.
- [Menus](menus.md): buttons on the display that can belong to one layer.
- [Profiles](profiles.md): a different set of layers for each game.

---

*Last updated for PadForge Embedded 7.1.0.*
