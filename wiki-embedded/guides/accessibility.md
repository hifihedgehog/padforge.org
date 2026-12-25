# Screen Readers and the Keyboard

*How PadForge's page speaks to a screen reader, which keys work it, and what to do where the page is made for a mouse.*

Read PadForge's page with the screen reader of the phone or computer in front of you. There is nothing to turn on. A display at the Pi does not speak, but [a keyboard works its pages](../features/the-display.md#with-a-keyboard).

![Search with the word trigger typed. The first result is picked, and the foot of the window names the keys: Up and Down to move, Enter to open and Ctrl K from anywhere](../images/accessibility-search.webp)

---

## What you hear

- A button that shows only a symbol says its tooltip, such as "Full Screen". A field, a slider or a list says its setting and the value.
- A virtual controller in the sidebar says "Slot 1" and its preset. Tab then goes to "Enabled", to the type, and to "Delete virtual controller", which deletes at once and asks nothing. On a phone and in a narrow window, the button "Pages" opens the sidebar.
- "Enabled" is a toggle button, pressed while the controller is on. It also says the state, such as "Awaiting devices". The flame "Input Engine" on Home is a toggle button too.
- The sections of a controller's page, **Picture** and **List**, the filters on Devices and the groups of Settings are radio buttons.
- The titles of pages, cards and sections are headings.
- A dialog says its title, and Tab stays inside it until it closes.
- Status lines are spoken as they change, such as the message at the bottom of the page, a controller's state and the search for controllers to pair.

On **Profiles**, each **Load** says its profile, such as "Load: Racing". On **Home**, the picture of a controller says "Configure this controller: Xbox #1" and opens that controller's page. The profile button in the title bar says "Active profile:" and the name, and its list says which one is current.

## Keys

| Key | What it does |
|---|---|
| Tab, Shift+Tab | Move to the next or previous control |
| Space, Enter | Press the focused button, or open the focused entry of the sidebar. The switch between **Macros** and **Menus** takes Space alone. |
| Arrow keys | In a list, move to the next row and pick it. Among radio buttons they only move, and Space picks. |
| Esc | Close the dialog, the menu or the open list |
| Ctrl+K | Open Search from anywhere on the page |
| Ctrl+F | In Settings and in a controller's **Mappings**, go to the search field. With the focus elsewhere, your browser opens its own search. |
| Alt+Left | On an extra's page, go back to **Extras** |
| Alt+Up, Alt+Down | In a macro, move the focused step up or down one place |

F4 or Alt+Down opens a drop-down list. Enter and Space do not. In the open list, Enter picks and Esc closes it without a change. On a closed list, the arrow keys and letters change the setting at once. The lists **Mode** and **Source** of a mapping ignore them, and open with F4 alone.

A question, such as the one before a profile is deleted, starts on **Cancel**.

## Without a mouse

| With a mouse | With the keyboard |
|---|---|
| Click a control in a controller's picture | Tab to the control's chip beside the picture and press Enter. Its row opens under the picture. A control with no mapping has no chip, so choose **List** for it. |
| Drag a device onto a controller, or click the X of a device beside **Driven by** | On **Devices**, pick the device. Under **Used By**, press the controller's button. It is pressed while the device is assigned. |
| Drag a controller to another place | There is no key for this |

## The mapping list

Choose **List** in a controller's **Mappings**. Tab reaches each row, and Enter or Space opens its settings or closes them. A row says its output and whether it is open. What drives it stands in the row as text.

On a row, the arrow keys, Page Up, Page Down, Home, End, letters and digits do nothing.

## Sensitivity curves

Tab reaches each curve. It says the point that the keys move: "Point 2 of 4, input 50%, output 38%".

| Key | What it does |
|---|---|
| Left, Right | Select the point before or after |
| Home, End | Select the first or last point |
| Up, Down | Raise or lower the point's output by 1% |
| Page Up, Page Down | Raise or lower it by 10% |
| Shift+Left, Shift+Right | Move the point's input by 1%, short of the points beside it. The two end points keep theirs. |
| Insert | Add a point on the curve, halfway to the next one |
| Delete | Remove the point. The two end points stay. |

## The Key Colors picture

The picture of a device's lights, on the **Key Colors** card and in the macro step **Set Key Colors**, is one Tab stop. Each light is a toggle button with a name. The arrow keys move between the lights, and Space or Enter selects a light or lets it go.

While **Select by Pressing Keys** is on, the picture takes every key, Tab too. Ctrl+Enter goes on to the control after the picture, and Ctrl+Shift+Enter back to the one before it.

## Arranging a Touch Controller

[Touch Controller](../features/touch-controller.md#arrange) lists the keys that pick, move, size and remove its controls.

## What has been tried

Nobody has used a screen reader on the page yet. The names above are the ones that its controls carry, and your screen reader may word them its own way. Scripts have pressed many of the keys in Microsoft Edge, against a Raspberry Pi 400.

## Related pages

- [The page](../features/the-page.md): its parts, and signing in.
- [Button and Axis Mappings](../features/mappings.md): what an open row holds.
- [Stick Deadzones](../features/stick-deadzones.md#sensitivity-curves): what a curve does.

*Last updated for PadForge Embedded 7.0.0.*
