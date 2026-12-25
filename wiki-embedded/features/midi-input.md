# MIDI Input

*Play with a MIDI keyboard or a mixer. A piano key presses A, and a fader pulls a trigger.*

Plug the instrument into a USB port of the Pi. Within ten seconds it has a row on the [Devices](devices.md) page, of the type **MIDI Controller**. Your computer does not see the instrument, only what you map.

An instrument that works on a PC without a driver of its own needs none here. An older one with round MIDI plugs needs a USB MIDI interface, and the row has the interface's name.

---

## What you can map

| What you play | Its name in the lists | On a button | On a trigger | On a stick |
|---|---|---|---|---|
| A key or a drum pad | `Note 60 (C4)` | Pressed while you hold it | Fully pulled | A full push to one side |
| A knob, a fader or a pedal | `CC 7 (Volume)` | Pressed above half of the way | From rest to full | From one end to the other, with the center in the middle |
| The pitch wheel | **Pitch Bend** | Pressed past half way, up or down | Pulled as far as you bend it, up or down | Follows the wheel |
| A [knob without ends](#knobs-without-ends) | `CC 16 +`, and the same with a minus sign | A short press for each step | In steps, with **Incremental** | The same |

The lists have all 128 notes and all 128 controls, whatever your instrument has. Note 60 is the middle C, which some makers call C3. CC is short for Control Change, the message that a knob sends. The word in brackets is the usual job of that number.

The MIDI channel does not matter. How hard you press a key is not read, and neither are aftertouch and program changes.

The point half way is the [Axis-to-Button Deadzone](mappings.md#axis-to-button-deadzone), and you can move it. On a stick's Y row, the top of a fader pushes the stick down. **Invert** turns that around.

!!! note "A knob counts as 0 until you turn it"
    An instrument does not say where its knobs and faders stand. After you plug it in, and after every start of the Pi, each control reads 0 until you move it. A fader that is mapped to a stick holds the stick at one end until then. Move it once before you play.

### Knobs without ends

An endless knob sends steps instead of a position. PadForge reads the mode that sends 65 for a step one way and 63 for a step the other way. Manuals call it binary offset or Relative 2. In any other mode the value jumps.

Each step is a press of 24 ms. About 28 steps a second count, and faster ones are lost.

To move a trigger or a stick with it, set the source's **Mode** to [Incremental](mappings.md#incremental), with one direction for **Up** and the other for **Down**. A step then moves the value by about 1% at the default **Rate** of 0.5, and by about 12% at the highest, 5.

---

## Live preview

Pick the instrument on the Devices page. **Test Inputs** draws all 128 keys under **Note Outputs** and a bar for each control under **CC Outputs**, with its number below. Press a key or turn a knob, and you see which one it is.

- A step of an endless knob lights its bar for a moment, green in one direction and orange in the other. If one of the two never comes, the knob is in a mode that PadForge does not read.
- An ordinary knob does the same as it passes the middle. That means nothing.
- The pitch wheel is not drawn. Map it, and watch **Value** in the open row.

---

## Setup

1. Connect the instrument and find the numbers of its keys and knobs in **Test Inputs**.
2. Click the chip of your virtual controller beside **Used By**. Nothing is mapped by itself.
3. Open the virtual controller and map what you need:

| Where | How |
|---|---|
| [Mappings](mappings.md#1-record) | With **Record** or from the **Source** list |
| [Macros](../guides/macros.md#triggers) | With **Add from List** under **When**. **Record** there does not hear MIDI, and the list has no pitch wheel. |
| [Shift layers](../guides/shift-layers.md) | With **Record** or from the list beside **Held With** |

- Turn a knob or a fader to one end before you click **Record**. One that starts near the middle is taken for an endless knob, and the row gets a step such as `CC 7 +`.
- The list has more than 500 entries for an instrument. Open it and type the start of a name, such as `Note 60`.
- On a stick row a key covers one side. **Record** asks for the key of the other side right after the first.
- In macros and shift layers a knob counts as pressed from 64 on.

PadForge knows the instrument again after a restart and in another USB port, and its mappings stay.

---

## What has been tried

A Raspberry Pi 400 has read a stand-in for a USB MIDI keyboard, a program that answers like the real hardware. Keys, a knob, the pitch wheel, a pedal and an endless knob drove a virtual Xbox controller. Macros started from a key, a knob and an endless knob. Nobody has tried a real MIDI instrument on a Pi yet, neither on a cable nor over Bluetooth.

---

## Related pages

- [Button and Axis Mappings](mappings.md): what a key or a knob can drive.
- [Macros](../guides/macros.md): what a key can start.
- [Virtual Controllers](virtual-controllers.md#midi): the other direction, notes from the Pi to music software.

---

*Last updated for PadForge Embedded 7.0.0.*
