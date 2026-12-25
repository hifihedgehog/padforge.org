# Menus

*A ring, a grid or a bar of commands on the Pi's display or on a phone, picked with a stick, a touchpad, the D-pad or the face buttons.*

![The Macros & Menus section. The list on the left shows three menus, Combat Wheel, Text Chat and Ability Bar. Combat Wheel is selected, and the editor beside it shows the blocks Opens and Cells with six named cells.](../images/menus-list.webp)

A menu puts a set of commands on one control. Push the stick, and a ring of cells appears on [the Pi's display](../features/the-display.md). Point at a cell and click the stick, and the cell presses a key or a button on your computer, runs a macro or opens another menu.

The Pi has no way to draw on your computer's screen, so a menu shows on the display connected to the Pi. A Touch Grid can also show [on a phone](#on-a-phone). Without a display the menus work the same, and you do not see them.

---

## Make a menu

Each virtual controller has its own menus.

1. Open the controller's page, go to **Macros & Menus** and click the **+** beside **Menus**. The new menu is a ring of four cells on the right stick.
2. Click a cell under **Cells** to open it. Type a **Name**, set **Action** to **Keyboard Key**, and pick the key beside it.
3. Do the same with the other cells. **Add Cell** adds more.
4. Push the right stick. The ring appears, and the cell that you point at lights up.
5. Click the stick in while you point. The cell presses its key.

The pencil beside the menu's name renames it. **Enabled** turns the menu off without deleting it. The **More** button at the top has **Duplicate**, **Remove Last Cell** and **Remove**. The **More** line at the bottom of the editor opens the settings that few menus need, and the sections below say which of them stand there.

Keys come from the Pi's own USB keyboard, which cannot share the cable with an Xbox virtual controller. When there is no room for it, a line over the editor says what to change.

---

## Style

| Style | How you pick a cell |
|---|---|
| **Radial Ring** | By direction. The first cell is at the top, and the others follow clockwise. This suits a stick. **Center Cell** under **More** adds a cell in the middle, which is selected while the stick rests inside the **Engage Deadzone**. Use it in a menu that **Opens With** or a layer holds open, because a ring that the stick itself opened closes when the stick comes to rest. |
| **Touch Grid** | By position. The cells stand in rows: 4 make 2×2, 12 make 4×3. The finger's place on the touchpad picks the cell under it, and a stick picks by where it points. |
| **Hotbar** | By steps. A row of cells that you show, step along and fire with four controls. See [Hotbar](#hotbar). |

A profile from a PC can hold a menu in PadForge's Keyboard style, which types on a keyboard on the screen. The Pi does not draw that keyboard, so such a menu never opens here, and its **Style** box is empty.

---

## Opens With

A **Radial Ring** and a **Touch Grid** open in one of two ways.

With **Opens With** empty, **Steer With** opens the menu: a push of the stick, a press of the D-pad or of a face button, or a touch on the touchpad. The line under the list says which, for example *Pushing the Right Stick opens the menu*. The menu closes when you let go.

With an input under **Opens With**, that input opens the menu, and **Steer With** only moves the highlight. A stick that turns the camera then never opens the menu by accident. The input can be anything on the devices assigned to this controller, a touchpad gesture or a cell of another menu included, or two inputs held together. Pick it from the list, or click **Record** and press it. A trigger or another axis counts as pressed at half its travel, and the **Axis-to-Button Deadzone** under it changes that, from 1 to 99 percent.

**Opens On** appears once **Opens With** is set. It says which press counts:

| Opens On | The menu reacts when |
|---|---|
| **On Press** | the input goes down. This is the default. |
| **On Release** | you let go of the input. |
| **While Held** | the input goes down, and again when you let go. The menu is open as long as you hold it. |
| **On Long Press** | you have held the input for the **Hold Time**. A shorter press does nothing. |
| **On Short Press** | you let go before the **Hold Time** is over. A longer press does nothing. |
| **On Double Press** | you press twice within the **Press Window**. |
| **On Triple Press** | you press for the third time, each press within the **Press Window** of the one before. |
| **On Single Press** | the **Press Window** ends after one press. A second press in that time cancels it. |

With **While Held**, letting go closes the menu. With all the others, one press opens it and the next one closes it. The **Hold Time** is 500 ms and the **Press Window** 442 ms unless you change them, each from 50 to 10,000 ms.

An input picked under **(Any Device)** counts on every device of this controller, so a press on one controller can open the menu and a press on another can close it.

A menu that **Opens With** has opened stays open while you pick. **On Touch Release** then fires when the stick comes back to the middle or the finger lifts, and closing the menu while the stick is still pushed fires the highlighted cell.

### Steer With

**Steer With** sets the control that moves the highlight. It reads the controllers assigned to this virtual controller, never the virtual controller itself. Every new menu starts on the **Right Stick**. Two menus on one control open together and both fire, so give each its own control, its own **Opens With** or its own layer.

| Steer With | When it steers |
|---|---|
| **Left Stick**, **Right Stick** | When the stick is pushed past the **Engage Deadzone**, 25 percent by default and 1 to 95 to choose from, under **More**. |
| **D-Pad**, **Face Buttons** | On a press. The face buttons count by position: Y is up, A is down, X is left and B is right. |
| **Touchpad 1**, **Touchpad 2** | On a touch. **Pad Half** limits the menu to the **Left Half** or the **Right Half**, so one touchpad can carry two menus. **Whole Pad** is the default. |
| **Custom Axes** | When either of two recorded axes, **Steer X** and **Steer Y**, is pushed past the deadzone. This is the choice for joysticks, wheels and other devices that are not gamepads. |

On a **Radial Ring**, a press of the D-pad or of a face button points at the cell in that direction, and two held together point between them. The press itself is the click, unless you set a **Click Input**. On a **Touch Grid**, the presses step through the cells: right or down goes one on, left or up goes one back, and the steps stop at both ends. Each newly selected cell fires once, and **Fire Mode** and **Click Input** do not apply.

The control keeps its own mappings while a menu is open. A stick that turns the camera goes on turning it. [Menus and shift layers](#menus-and-shift-layers) says how to stop that.

### Click Input

**Click Input** under **More** is the button that **On Click** and **On Click Release** wait for. Left empty, it shows **(Host Default)**: the click of the stick, or the click of the touchpad. **Custom Axes** have no click of their own, so record a button before you use those two modes.

---

## Fire Mode

The cells press nothing while their virtual controller is turned off. A cell can still start a macro or open another menu then.

**Fire Mode** is under **More**. The line below it explains the mode that you picked.

| Mode | When a cell fires |
|---|---|
| **On Click** | The highlighted cell is pressed for as long as you hold the click. This is the default. |
| **On Click Release** | The highlighted cell fires once when you let go of the click. |
| **On Touch Release** | The cell that was highlighted last fires once when you let go: the finger lifts, or the stick comes back inside the deadzone. If no cell was highlighted, the menu closes and nothing fires. |
| **While Hovered** | The cell is pressed for as long as it is highlighted. No click is needed. |

To fire once means a press of a tenth of a second.

---

## Hotbar

A **Hotbar** is a row of cells with four controls of its own.

| Control | What it does |
|---|---|
| **Show or Hide** | Shows the bar, and hides it on the next press. This can be any input, or two held together. |
| **Previous** | Selects the cell to the left. Cells with no name, icon or action are skipped. |
| **Next** | Selects the cell to the right, and skips the same cells. |
| **Fire** | Fires the selected cell, as **Fire Mode** says. |

The bar opens on its middle cell: the third of five, the fourth of six. **Previous** and **Next** work only while the bar is shown, and **Previous** wins when both are pressed at once.

A control that you leave empty takes a direction of the control under **Opens With**, which has the place of **Steer With** here: down for **Show or Hide**, left for **Previous**, right for **Next** and up for **Fire**.

| Opens With | The four directions |
|---|---|
| **D-Pad** | Down, left, right and up. |
| **Face Buttons** | A, X, B and Y, by position. |
| **Left Stick**, **Right Stick** | The stick pushed toward each side, past the **Engage Deadzone**. |
| **Touchpad 1**, **Touchpad 2** | The finger on that side of the touchpad, past the **Engage Deadzone**, and only while the touchpad is clicked. |
| **Custom Axes** | None. Empty controls show **(Not Set)** and do nothing, so record all four. |

When you change a menu's **Style** to **Hotbar**, an **Engage Deadzone** of 25 becomes 61, so that a light touch of the stick does not step along the bar. It goes back to 25 when you leave the style.

| Switch | Default | When it is on |
|---|---|---|
| **Wrap Around** | Off | A step past the last cell goes to the first, and a step back from the first goes to the last. Off, the selection stops at both ends. |
| **Hide After Firing** | On | **Fire** hides the bar. Off, the bar stays and you can fire again. |
| **Re-Center Each Time** | On | The bar always opens on its middle cell. Off, a bar that **Fire** has hidden opens on the cell that it fired. |

The fire modes mean something else on a hotbar. A short tap here is 1/30 of a second.

| Mode | When a cell fires |
|---|---|
| **On Click** | The selected cell is pressed for as long as you hold **Fire**. With **Hide After Firing** on, it is a short tap. This is the default. |
| **On Click Release** | The selected cell gets a short tap when you let go of **Fire**. With **Hide After Firing** on, the tap comes at once, because **Fire** hides the bar. |
| **On Touch Release** | A cell gets a short tap when **Fire** hides the bar, so **Hide After Firing** has to be on. With **Re-Center Each Time** on, that is always the middle cell. |
| **While Hovered** | The selected cell is pressed for as long as the bar is shown. A step lets go of one cell and presses the next. |

With **Re-Center Each Time** on, put something on the middle cell before you use **On Touch Release**.

A hotbar has no **Click Input** and no **Layer Holds the Menu Open**. A hotbar from a [Steam Workshop](steam-workshop-import.md) config arrives in this style, with its cells and its three switches.

---

## Cells

A menu has 1 to 20 cells, and a ring can have a **Center Cell** besides. **Add Cell** adds one at the end, and **Remove Last Cell** in the **More** button takes the last one away. What a removed cell held comes back when you add it again. The cells cannot change places, because mappings and macros name them by their number.

Click a cell to open its fields:

- **Name** is the text on the display. Without a name or an icon, the display shows what the cell does: its key, its button or its macro. A cell that only a mapping or a macro reads stays blank.
- **Action** says what the cell does: **None**, **Keyboard Key**, **Controller Button**, **Macro** or **Open Menu**. The list beside it has the keys, the buttons, the macros or the menus.
- **Icon** puts a picture on the cell. See [Cell icons](#cell-icons).

**Reset Cell** on the open cell empties all of it.

**Controller Button** has the buttons of this virtual controller, with their own names: letters on Xbox and Nintendo, the four symbols on PlayStation, numbers on most Extended presets. The types Keyboard + Mouse and MIDI have no such buttons, and the action is missing there. If you change the controller to one of them later, the cell keeps its button, does nothing, and says *Controller Button (not on this slot type)*.

### Macro cells

**Macro** runs one of this controller's [macros](macros.md). The action is there once the controller has a macro.

The cell is one more trigger for the macro, and the macro's own settings decide the rest. A macro set to **While Held** runs as long as the cell is pressed, one that runs once per press runs once, and a macro on another **Layer** does nothing. A macro without a trigger of its own can be run from cells alone.

If you rename the macro, the cells follow. If you delete it, the cell shows its name with **(no such macro)** and does nothing until you pick another one. When two macros have the same name, the cell runs the first in the list.

### Open Menu

**Open Menu** closes this menu and opens another one of the same controller in its place. The action is there once the controller has a second menu.

The new menu opens as if its **Opens With** had been pressed, and it closes by its own settings. If the same stick steers both menus, let it go once: the next push moves the highlight of the new menu. A menu without an **Opens With** closes at the end of that push. Nothing happens when the other menu is turned off, belongs to a layer that is not on, or has been deleted. There is no step back, so give a cell of the second menu an **Open Menu** to the first if you want one.

### Cells as sources

Every cell can also be picked as an input, in the rows of [Mappings](../features/mappings.md) and as the trigger of a macro. The lists name it under **(Any Device)** by the menu's number, not its name: *Menu 1 Cell 3* belongs to the first menu that you added. A cell whose **Action** is **None** counts there too, on a hotbar only if it has a name or an icon. A cell that only a row or a macro uses shows **Used by a mapping or macro** as its action.

The cells of a ring count from 1, and the **Center Cell** is Cell 0. The cells of a grid and of a hotbar count from 0.

The cells of a menu from a Steam Workshop config work this way too. What they do stands in rows and macros, which can hold key combinations and layer switches.

---

## Cell icons

![The icon picker on its Emoji tab, open under a menu cell. A row of categories stands over a grid of emoji, with No Icon and Browse Files below.](../images/menus-icon-picker.webp)

The button in the **Icon** row opens the picker.

- **Emoji** has the emoji by category.
- **Images** has the pictures of your icon packages.

**Browse Files…** takes a file from the device in front of you, and the Pi keeps a copy: a picture (`.png`, `.jpg`, `.jpeg`, `.bmp` or `.gif`) or an icon package (`.pficons`). A package with one picture sets it at once. One with several opens the picker again on its pictures. **No Icon** removes the icon. A pick, Escape or a click beside the picker closes it.

**Icon Size** appears once the cell has an icon. It goes from 25 to 200 percent of the normal size, and removing the icon sets it back to 100. With **Show Labels** on, the icon stands over the name.

On the display an emoji has one color, that of the text. A phone shows it in color. A cell whose picture is gone shows only its name. The same goes for the icons that a Steam Workshop config names, because these pictures belong to the Steam program on a PC.

### Icon packages

An icon package is one file with many pictures. The **Icon Packages** card stands under the editor, folded to one line, while a menu is selected.

| Button | What it does |
|---|---|
| **Add Package…** | Takes a `.pficons` file from the device in front of you and keeps a copy on the Pi. |
| **Create Package…** | Makes a package from the pictures that you pick, adds it, and hands it to your browser as a download. |
| **Remove** | Takes the selected package off the list. Its file leaves the Pi the next time PadForge starts. |

A package is a zip file with another ending. Its name comes from a `manifest.json` in it, such as `{"name": "My Icons"}`, and otherwise from the file. A second package with the same name gets a number, as in `My Icons (2)`.

When you [export a profile](profiles.md), the packages that its menus use go with it.

---

## The overlay

![The Pi's display with a PC's picture. A dark ring of six cells named Map, Inventory, Heal, Reload, Mount and Emote lies over the middle of it, and the cell at the top is highlighted.](../images/menus-overlay.webp)

While a menu is open, the display draws it over PadForge's pages and over a PC's picture, and also when the display has gone black. The highlighted cell stands out. The settings are under **Menu Overlay** in the **More** line:

| Setting | Range | Default |
|---|---|---|
| **Show Labels** | On or off. Off, a cell shows its icon alone. | On |
| **Screen Position X** | 0 to 100 percent, from the left edge to the right one | 50 |
| **Screen Position Y** | 0 to 100 percent, from the top edge to the bottom one | 50 |
| **Size** | 10 to 400 percent. The names and icons do not get smaller than they are at 70. A menu too large for the display is drawn as large as fits. | 100 |
| **Opacity** | 5 to 100 percent, and 100 is solid | 90 |

One menu shows at a time. The first one that opens stays until it closes.

**Menu Overlay** under **Extras** > **Overlays** turns the picture off for all menus. They still work without it.

---

## On a phone

A **Touch Grid** can show as tiles on a phone that has the [Web Controller](web-controller.md#web-menus) open. Turn on **Show on Web Controller** under **More**, open **Web Menus** on the phone, and assign the phone to this virtual controller. A tap on a tile fires its cell. The display shows nothing, unless the cell opens a menu that the phone does not show.

The menu's own limits count on the phone too: one on a shift layer is there only while that layer is on. If you change the menu to another style, the switch stays until you turn it off, and the phone no longer shows the menu.

---

## Menus and shift layers

**Layer** under **More** names the [shift layer](shift-layers.md) on which the menu works. The row is there once the controller has a shift layer. **Any Layer** is the default, and the menu always works. **Base** allows it on every layer as well. With a named layer, the menu works only while that layer is on.

**Layer Holds the Menu Open** makes a named layer open the menu. The menu appears when the layer turns on and stays until it turns off, and **Steer With** only moves the highlight. The switch shows with a named layer and not on a hotbar. **Opens With** has no part in it.

The fire modes differ a little while a layer holds the menu:

- **On Click** can press the **Center Cell** while the stick rests.
- **On Click Release** fires when you let go of the click. If the stick comes back in the same instant, the cell from before counts.
- **On Touch Release** fires when you let go of the stick, and the menu stays open. Leaving the layer while the stick is pushed also fires the cell.

A layer also keeps the camera still while you pick. Limit the menu to a layer whose **Unmapped Controls** is **Do Nothing**, give that layer no row for the stick, and turn on **Layer Holds the Menu Open**. While you hold the layer's button, the stick moves the highlight and nothing else.

Delete a layer, and its menus no longer open. Pick another layer for them.

---

## Reset buttons

Every setting of a menu has a reset button at the end of its row. **Reset Menu Geometry** beside **Menu Overlay** sets the position, the size, the opacity and the labels back together. The reset beside **Add Cell** sets the number of cells back to four.

---

## What has been tried

Every style, every way to open a menu, and cells with keys, buttons, macros and other menus have run on a Raspberry Pi 400 with a stand-in, a program that sends what a real controller sends. Icons and icon packages have run there as well. The ring, the grid and the bar have not been seen on a real display yet.

---

## Related pages

- [Macros](macros.md): what a cell can run, and more triggers for it.
- [Shift Layers](shift-layers.md): the layers that can open or limit a menu.
- [Web Controller](web-controller.md#web-menus): Touch Grids as tiles on a phone.
- [Overlays](../features/overlays.md): everything the display draws over a picture.
- [Steam Workshop Import](steam-workshop-import.md): ready-made menus from Steam configs.

---

*Last updated for PadForge Embedded 7.0.0.*
