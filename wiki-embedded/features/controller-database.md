# Controller Database

*How PadForge knows which button is A on your controller, and what to do when it does not know or gets it wrong.*

![The SDL Mapping card of a controller on the Devices page. Read as says A gamepad with the controller's name, From says The community copy built in with a date, and under the ID are the buttons Copy SDL Mapping, Paste SDL Mapping and Find a Mapping](../images/controller-database-card.webp)

PadForge reads controllers through SDL, a library that many games use for the same job. SDL knows a model by its mapping, one row of text that says which button is A, which axis is the left stick and so on. The Pi comes with SDL's own rows and with rows of SDL_GameControllerDB, a public list on GitHub. You can download the newest list, take a row from somewhere else, or let PadForge guess one.

Most controllers need nothing from this page. Come here for one of these:

| What you see | What to do |
|---|---|
| The controller has numbers in place of button names, and **Read as** says **A joystick. SDL has no mapping for it.** | [Update the list](#the-controller-database-row). If that changes nothing, [find a mapping or guess a layout](#find-a-mapping-and-guess-a-layout). |
| Buttons or sticks of a gamepad are in the wrong places | [Find another mapping](#find-a-mapping-and-guess-a-layout) or [paste one](#paste-a-mapping) |
| You have a row from a forum or from another Linux computer | [Paste it](#paste-a-mapping) |

---

## The SDL Mapping card

Open **Devices** and pick a gamepad, a joystick, a wheel or a flight control. The card **SDL Mapping** is under **Test Inputs**. Keyboards, mice and other devices do not have it. Neither do a phone's controller and the [Touch Controller](touch-controller.md), whose layout PadForge knows, and the controllers of a linked PC, which are read on that PC.

| Line | What it says |
|---|---|
| **Read as** | How PadForge reads the controller now. The table below explains the answers. |
| **From** | Where the mapping came from: **SDL**, **The community copy built in** with the day of that copy, **Downloaded** with the day, **PadForge’s own file**, or **Yours, added** with the day |
| **ID** | The ID under which SDL looks for a row. It holds the kind of connection, the vendor, the product, the version and a checksum of the name. |

**From** also says **SDL** for a gamepad that no row names. SDL then works out a mapping from the button codes that Linux reports for the controller.

| **Read as** says | What it means |
|---|---|
| *A gamepad, “Xbox Wireless Controller”* | It has a mapping. The name is the one in the mapping and can be that of another model. For a mapping that SDL worked out itself, it is the controller's own name. |
| **A joystick. SDL has no mapping for it.** | Its buttons and axes have numbers and no names. Give it a mapping here, or map it by hand on the virtual controller. |
| **A joystick. PadForge reads it raw, so SDL’s mapping is not used.** | Either [Force Raw Joystick Mode](devices.md#force-raw-joystick-mode) is on, or the controller is in a [Bliss-Box](bliss-box.md), or you assigned it as a joystick before there was a mapping for it. In the last case your own mappings stay as they are. To use the new one, apply it with **Find a Mapping…**. |
| **The device is not connected. SDL reads it once it is.** | Connect the controller |
| **SDL reads devices while the engine runs.** | Start the engine on [Home](home.md#engine-card) |

The buttons change with the controller:

| Button | What it does |
|---|---|
| **Copy SDL Mapping** | [Copies the mapping](#copy-a-mapping) as a row of text |
| **Paste SDL Mapping…** | [Takes a row](#paste-a-mapping) and keeps it as yours |
| **Remove Mine** | Stands in place of **Paste SDL Mapping…** while you have a row for this controller. It removes your row and brings back the mappings from before. |
| **Find a Mapping…** | [Searches all rows](#find-a-mapping-and-guess-a-layout) that PadForge has |
| **Guess a Layout** | [Suggests a mapping](#find-a-mapping-and-guess-a-layout). It shows only for a controller without one. |

### More

**More** opens the details of the mapping:

- A table that compares the row with a virtual controller that this device drives. It has one line for each control, **Its input now** and **SDL’s row says**. The word **differs** marks a control that you mapped to something else. If the device drives several virtual controllers, pick one above the table.
- **Not used by PadForge:** with the names of the fields that nothing on your virtual controllers uses.
- **The row** as text.
- **Map Again**, which maps the device anew on every virtual controller it drives, as if you had just assigned it. What you had changed in its mappings there is gone.
- **Community Database Page**, which opens the public list's own instructions in your browser.

---

## Copy a mapping

**Copy SDL Mapping** puts the row on the clipboard of the computer or phone in front of you.

For a gamepad it is the mapping that SDL uses. For a joystick PadForge writes the row from what you mapped by hand, on the virtual controller that is picked under **More**. So you do that work once. Map the joystick by hand, copy the row and paste it back as yours. From then on PadForge reads this controller as a gamepad, on whichever virtual controller you use it.

A row holds the layout and nothing else. If your mappings have more, the card tells you what it had to leave out, for example *Copied. SDL’s form cannot hold macros, curves and dead zones.*

The version and the checksum in the ID are set to zero, so that the row fits every version of the model.

---

## Paste a mapping

1. Copy the row. It is one long line that begins with 32 digits and letters and ends in `platform:Linux,`.
2. On the card, press **Paste SDL Mapping…** and paste the line into the empty field. If the last thing you copied on PadForge's own page was a row, it is there already.
3. Read the answer under the field, such as *A row for this device. Linux, 23 fields, its ID matches this device.* The next line names the virtual controllers on which the device will be mapped anew.
4. Press **Paste**.

You can also paste the whole text of a `gamecontrollerdb.txt`. PadForge picks the row with this controller's ID. If there is none, it takes the first one with the same vendor and product, and if there is none of those either, the first row for Linux in the file.

??? info "What a row looks like"
    This is a shortened row for an 8BitDo Lite 2:

    `03000000c82d00001251000011010000,8BitDo Lite 2,a:b1,b:b0,back:b10,dpdown:h0.4,leftx:a0,lefty:a1,platform:Linux,`

    After the ID and the name come fields. Each names a control and the input it reads:

    | Field | Meaning |
    |---|---|
    | `a:b1` | The A button is button 1 |
    | `leftx:a0` | The left stick's horizontal axis is axis 0 |
    | `lefty:a1~` | Axis 1, turned around |
    | `lefttrigger:+a2` | The upper half of axis 2 |
    | `dpdown:h0.4` | Down on hat 0. Up is 1, right is 2, down is 4 and left is 8. |

    The numbers are those that **Test Inputs** shows while the controller is read as a joystick. You can change the row in the field before you press **Paste**.

If the row is refused, the reason stands under the field:

| What it says | What to do |
|---|---|
| **The rows are for other systems. PadForge reads rows for Linux, or for no system in particular.** | Look for the row of the same model that ends in `platform:Linux,`. Changing the word alone does not help, because Windows and Linux number the buttons differently. |
| **The text is no row of SDL’s controller database: an ID of 32 hex digits, a name, then fields such as a:b0.** | Copy the whole line, from its first digit on |
| **The row has a field SDL does not know.** or **A binding is not in SDL’s form, such as b3, a2, +a2, a2~ or h0.4.** | A field is misspelled. Compare it with the list above. |

A row can have up to 1,024 characters and its name up to 128. PadForge also refuses a row that has the same field twice, that holds an Android field or a hint that is not about button labels, or that names no button or axis at all.

### After you paste it

The row is yours now. **From** says **Yours, added** with the day, and the row wins over every other one for this controller, after a restart and an update too.

- PadForge maps the device anew on the virtual controllers it drives, from the new layout. **Remove Mine** brings the old mappings back. It does so in the active profile at once, and in another profile when you next load it.
- Shortcuts that switch profiles keep the inputs you gave them.
- If the controller is away or the engine is stopped, PadForge keeps the row and uses it as soon as both are back.
- The row counts for the ID, so a second controller of the same model is read through it too. Over Bluetooth the same controller has another ID than on a cable. If you use both, paste the row once for each.

To change your row, copy it, press **Remove Mine**, paste it again and edit it in the field.

---

## Find a Mapping and Guess a Layout

![The window Find a Mapping. The search field holds 8bitdo, a list shows rows with a name and a line of details each, one row is picked and the button Apply is lit](../images/controller-database-find.webp)

**Find a Mapping…** lists all rows that PadForge has, with the ones for this controller at the top. Type part of a name, an ID, or the vendor and product such as `2dc8:5112`. Pick a row and press **Apply**.

This is the way for a copy of a known controller that reports IDs of its own. Pick the row of the original. PadForge keeps it as your row under your controller's ID, with everything that [holds for a pasted row](#after-you-paste-it).

**Guess a Layout** is for a controller that no list knows. PadForge puts A, B, X and Y on the first four buttons, the shoulder buttons after them, the left stick on the first two axes and the D-pad on the first hat. You see the guess as a row and can change it. Press **Apply**, then press every button and watch **Test Inputs**. If two buttons are swapped, [change your row](#after-you-paste-it).

---

## The Controller Database row

![The card Updates in Settings with the row Controller Database. Its line counts the mappings built in and downloaded, Update Now stands at its end, and under it are Download From and Your Rows](../images/controller-database-settings.webp)

Open **Settings**. Under **General**, the card **Updates** has the row **Controller Database**. Its line says how many mappings are built in, the day of the community's copy among them, and what you have downloaded.

**Update Now** downloads the public list from GitHub. The Pi has to be on the internet, and PadForge does this only when you press the button. It keeps the rows for Linux that are new or changed, and they are in use at once:

- A changed row takes the place of the older one in the community's copy.
- A new row is for a controller that no older row names and that no virtual controller uses, in any profile. It stays in use when you assign the controller afterward.
- A controller that you have already assigned as a joystick stays the way you set it up. Open **Find a Mapping…** on its card, and the new row stands at the top of the list.
- Wheels, flight sticks, arcade sticks, guitars and drums get no new row this way. You can still give them one yourself.

| What it says | What it means |
|---|---|
| **In use at once.** | New or changed rows came |
| **The community database has not changed since the last update.** | You have the newest list |
| *Could not reach GitHub:* and a reason | The Pi has no internet, or GitHub does not answer. Try again later. |
| **PadForge refused the download because it is not the controller database it expects. Nothing changed.** | The file was under 100 KB, was no plain text, or lacked more than a fifth of the controllers that PadForge knows. |

The arrow at the end of the row takes back everything that was downloaded. Your own rows stay. When a later version of PadForge has a downloaded row built in, it drops the downloaded one.

### Download From

**More** under the row shows **Download From**, the address that **Update Now** uses. Unless you change it, that is the community's own file on GitHub. **Change…** takes another address, for example a mirror for a network where GitHub is blocked. **Use the Community’s File** goes back, and so do the arrow and **Reset to Defaults**.

The address has to begin with `https://` and use the default port. It can have up to 2,048 characters, and no user name, password or part after `#`. From an address of your own PadForge takes only new rows and no changed ones, because such a file does not say how old its rows are.

### Your Rows

**Your Rows** counts the rows you have added, here and on the cards of your devices. **Add Rows From a File or the Clipboard…** takes many rows at once. Paste them into the field, or press **Open a File…** and pick a text file of up to 4 MB. **Add** keeps each row under its own ID, whether that controller is connected or not.

PadForge keeps up to 2,048 rows of yours and never drops one to make room. If there is no room for all, the window says how many it will add and how many it will not.

**Clear** removes all of them at once and does not ask first. **Reset to Defaults** in Settings removes them too.

---

## Send a layout to others

Press **Copy SDL Mapping** to copy the row, and **Community Database Page** under **More** for the way into the public list. A row that is accepted there reaches everyone who presses **Update Now**, and the other programs that use the list.

### Submit Device Mapping

**Submit Device Mapping** tells PadForge's own project about a controller it does not know. It is in the fold **Details** of a controller that PadForge does not take for a gamepad.

It opens a form on GitHub in your browser. The controller's name, its IDs and the numbers of axes, buttons and hats are filled in. Write down which number belongs to which button, and mention that the controller is on the Pi. Nothing is sent until you press the button on GitHub's own page, and you need a GitHub account for that.

---

## What has been tried

An update of the public list has run on a real Pi. The card, its windows, your own rows and the form were tried with stand-ins, programs that send what a real controller is documented to send. No real controller has got its layout this way on a Pi yet.

## Related pages

- [Devices](devices.md): the rest of a controller's panel, with **Test Inputs** and **Force Raw Joystick Mode**.
- [Button and Axis Mappings](mappings.md): mapping by hand on the virtual controller.
- [Supported Devices](../devices/supported.md): which controllers the Pi reads, and how.
- [Updates](updates.md): the rest of the card in Settings.

*Last updated for PadForge Embedded 7.0.0.*
