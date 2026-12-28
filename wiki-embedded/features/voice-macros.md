# Voice Macros

*Say a phrase and it presses a button. Map that button to an output, a macro or a shift layer.*

![The Voice Macros window with the phrase it just heard, two registered phrases and the three settings under More](../images/voice-macros-window.webp)

PadForge listens to a microphone on the Pi and waits for the phrases you have registered. Each one is a button that is pressed for a moment when you say it. The Pi recognizes the speech itself, so this works without the internet. It understands English only.

---

## Where phrases live

The Pi has no microphone of its own. A phrase shows up on the device that hears it:

| Microphone | Where its phrases are |
|---|---|
| A USB microphone, headset or webcam | On a row of its own on the [Devices](devices.md) page, of the type **Microphone** |
| DualSense or DualSense Edge on a cable | On a **Microphone** row, and on the controller's own row as well |
| DualSense or DualSense Edge over Bluetooth | On the controller's row |
| DualShock 4 over Bluetooth, with a headset in its jack | On the controller's row |

A **Microphone** row has the button **Any Phrase** and one for each phrase. A controller has **Any Voice Phrase** and one **Voice Phrase** for each. **Any Phrase** and **Any Voice Phrase** react to each of your phrases when you say it whole.

PadForge does not hear the microphone of your computer or of the phone that shows the page. A device that a PC shares over [Remote Link](../guides/remote-link.md) is heard on that PC. Register the same phrases in the same order on both sides.

---

## Registering phrases

1. On the **Devices** page, pick the microphone. Over Bluetooth, pick the controller.
2. In its **Settings** card, click **Manage Voice Macros**. The window **Voice Macros** opens.
3. Under **More**, turn on **Enable Voice Macros**.
4. Type what you want to say into **Phrase to say** and a name into **Button name**. Without a name, the button takes the phrase as its name.
5. Click **Register** or press Enter, and say the phrase. Its row lights up.

The first time, the Pi unpacks its speech model. This takes a few seconds, and it hears nothing until then.

Type a phrase the way you speak it, without digits and punctuation: `layer two` and not `Layer 2!`. Pick phrases that sound different from each other.

There is one list for all microphones and all [profiles](../guides/profiles.md). It takes 55 phrases, and the window tells you when it is full. To give a button another name, register its phrase again with the new name, and its mappings stay. **Remove** takes a phrase off the list and out of every mapping, macro, shift layer and menu, in every profile. A [profile file](../guides/profiles.md#share-and-back-up-profiles) does not hold your phrases. On another Pi, register the same ones in the same order.

### What it heard

The line at the top of the window tells you what the microphone picks up, as in *Heard open the map on* and the name of the microphone. The number at its end is the confidence, from 0.00 to 1.00.

If the line goes on with *It was below the confidence floor, or the talk key was up.*, the phrase pressed nothing. `[unk]` stands for speech that is not one of your phrases.

### Settings

They stand under **More** and count for all microphones.

| Setting | What it does |
|---|---|
| **Enable Voice Macros** | Turns listening on. Off by default. PadForge listens once at least one phrase is registered. |
| **Listening** | **Always**, the default, listens the whole time. **Push to Talk** listens only while you hold a macro with the step [Voice Listen (While Held)](../guides/macros.md#voice-listen-while-held). In between, PadForge leaves the microphone of a Bluetooth controller off. |
| **Minimum Confidence** | How sure the Pi must be before a phrase counts, from 0.50 to 0.99. The default is 0.80. Raise it if other speech triggers your macros. Lower it if your phrases are missed. |

---

## Binding phrases

Assign the device that hears the phrase to the virtual controller, under **Used By** on the Devices page.

| Where | How |
|---|---|
| [Mappings](mappings.md) | Pick the phrase as the source of an output, or click **Record** and say it. |
| [Macros](../guides/macros.md#triggers) | Click **Record** under **When** and say the phrase, or pick it with **Add from List**. |
| [Shift layers](../guides/shift-layers.md) | Pick the phrase as the layer's input and set **Mode** to **Toggle**. Say it once to turn the layer on and again to turn it off. |

A recording takes the phrase you said and not **Any Phrase**.

---

## Watching it live

Pick the microphone or the controller on the Devices page. Under **Test Inputs**, the part **Voice Macros** lists your phrases, and each one lights up when it presses its button.

![The Test Inputs card of a microphone with the list Voice Macros. Any Phrase and one of two phrases are lit](../images/voice-macros-test-inputs.webp)

---

## Limitations, stated plainly

- The Pi knows about 150,000 English words. It refuses a phrase with any other word, such as an invented name or a number in digits, and names that word. If a phrase in your list has such a word all the same, the line under it says so. Remove it and register another one.
- A phrase is one short press of 175 ms. You cannot hold it by speaking longer.
- A virtual PlayStation controller can pass your controller's microphone on to the [computer](controller-audio.md#the-computers-sound). Whoever listens there hears the phrases too.

---

## What has been tried

A Raspberry Pi 400 has heard recorded sentences through stand-ins for a USB microphone, a DualSense over Bluetooth and a DualShock 4's headset. The phrases pressed their buttons and started macros, with **Push to Talk** as well. Nobody has spoken into a real microphone on a Pi yet.

---

## Related pages

- [Macros](../guides/macros.md): what a phrase can start.
- [Twitch Chat](twitch-chat.md): words typed in a chat as buttons.

---

*Last updated for PadForge Embedded 7.1.0.*
