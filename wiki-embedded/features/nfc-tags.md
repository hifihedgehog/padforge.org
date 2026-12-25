# NFC Tags

*Tap an NFC tag on a reader or on a Switch controller, and it presses a button or starts a macro.*

![The NFC Tags window with the number of a tag just read and two registered tags](../images/nfc-tags-window.webp)

Stickers, cards and figures such as amiibo are all tags. PadForge reads a tag's number and nothing else. Give the tag a name once, and it is a button that you map like any other.

---

## The reader as a device

Plug a contactless card reader, such as the ACR122U, into a USB port of the Pi. The Pi has the driver for readers that follow the CCID standard. A few seconds later the reader has a row on the [Devices](devices.md) page, of the type **NFC Reader**. Every tag presses its button **Any NFC Tag**. A registered tag also presses a button with its own name.

A tap is one press of 175 ms. A tag that stays on the reader does not press again until you lift it.

---

## Switch controllers as readers

| Controller | Where to hold the tag |
|---|---|
| Right Joy-Con, alone or in a pair | At its stick |
| Pro Controller | At the logo at the top center |

This works over Bluetooth only, although **NFC** stands under **Capabilities** on a cable too. With the Switch 2 controllers PadForge reads no tags.

In the lists the buttons are called **Any NFC Tag** and **NFC Tag:** with the tag's name. Two things are different from a USB reader:

- A tag that rests on the controller holds its button down. The button comes up about two seconds after you take the tag away.
- A right Joy-Con does one thing at a time. While a tag is mapped, its **Ring-Con Squeeze** and **Ring-Con Pull** do nothing. While its **IR Brightness** is mapped, its tags do nothing.

---

## Registering a tag

1. On the **Devices** page, pick the reader or the Switch controller.
2. In its **Settings** card, click **Register / Manage NFC Tags**. The window **NFC Tags** opens. It says *Tap a tag on the reader.* while a USB reader is plugged in, and *Tap a tag on your Switch controller…* without one.
3. Tap the tag. Its number shows in the line at the top.
4. Type a name into **Name**.
5. Click **Register** or press Enter.

There is one list of up to 255 tags, for all readers, controllers and [profiles](../guides/profiles.md).

- To give a tag another name, tap it, type the new name and click **Register**. Its mappings stay.
- **Remove** takes a tag off the list and out of every mapping, macro, shift layer and menu, in every profile.
- Phones and some cards show another number at every tap. Only **Any NFC Tag** works with them.
- A [profile file](../guides/profiles.md#share-and-back-up-profiles) does not hold your tags. On another Pi, register the same tags in the same order. In a profile from a PC, pick the tags of a USB reader again.

---

## Live tag preview

Pick the USB reader on the Devices page. Under **Test Inputs**, the part **NFC Tags** lists **Any NFC Tag** and your own tags. Tap a tag, and its row lights up for about a second.

![The Test Inputs card of an NFC reader with Any NFC Tag and one named tag lit](../images/nfc-tags-test-inputs.webp)

A Switch controller has no such list. The window **NFC Tags** shows whether it reads a tag.

---

## Binding a tag

Assign the reader or the controller to the virtual controller, under **Used By** on the Devices page. Then pick the tag:

| Where | How |
|---|---|
| [Mappings](mappings.md#2-source-dropdown) | In the **Source** picker of a row |
| [Macros](../guides/macros.md#triggers) | With **Add from List** under **When** |
| [Shift layers](../guides/shift-layers.md) | In the list beside **Held With**. With a USB reader, set **Mode** to **Toggle** under **More**. One tap turns the layer on, and the next one turns it off. |

**Record** takes the tag that you tap on a USB reader. It does not hear the tags of a Switch controller, so pick those from the list.

Taps come across [Remote Link](../guides/remote-link.md#nfc-tag-taps).

---

## What has been tried

A Raspberry Pi 400 has read tags from stand-ins for a card reader, a Pro Controller and a right Joy-Con, programs that answer like the real hardware. Tags on the card reader pressed a button and started macros. Nobody has tried a real reader, Switch controller or tag on a Pi yet.

---

## Related pages

- [Button and Axis Mappings](mappings.md): what a tag can press.
- [Macros](../guides/macros.md): what a tag can start.

---

*Last updated for PadForge Embedded 7.0.0.*
