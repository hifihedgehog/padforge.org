# Voice Macros

*Say a phrase and it presses a button. Register phrases once, then bind them like any other input: mappings, macros, shift layers.*

PadForge listens for short spoken phrases on any microphone it can reach, including the one inside a DualSense and a headset plugged into a DualShock 4 on Bluetooth. Each registered phrase becomes a button that presses for a moment when you say it. Recognition runs fully offline through the Vosk engine, whose English model ships inside PadForge rather than downloading, and anything that is not a registered phrase decodes as unknown and fires nothing, so a cough or a game sound does not trigger your macros.

---

## Where phrases live

Phrases follow the microphone that hears them.

| Microphone | Where the phrase buttons appear |
| --- | --- |
| System microphone (headset, webcam, USB mic) | Its own **Microphone** device row on the [Devices](devices.md) page |
| Wired DualSense | The DualSense's mic surfaces as a system microphone, so its **Microphone** row carries the buttons, and the pad's own **Voice Phrase** sources fire too |
| Bluetooth DualSense | No system microphone exists, so PadForge opens the controller's mic itself and the phrases ride the pad directly |
| Bluetooth DualShock 4 | A headset plugged into the controller's jack. PadForge reads its microphone from the controller and keeps it switched on, whether or not the pad drives a virtual controller, so the phrases ride the pad directly |

Every microphone row exposes **Any Phrase** plus one button per registered phrase. Any Phrase presses when you say one of the phrases whole. A DualSense, or a Bluetooth DualShock 4, also offers **Any Voice Phrase** and one **Voice Phrase** source per phrase among its mapping sources, beside its sticks and buttons. A Bluetooth DualShock 4 shared over [Remote Link](../guides/remote-link.md) offers the same sources on the other PC when both PCs run 5.2.0 or later.

---

![A microphone row on the Devices page, with Manage Voice Macros](../images/devices-voice.png)

## Registering phrases

On the [Devices](devices.md) page, select a Microphone row, a Bluetooth DualSense row or a Bluetooth DualShock 4 row, and press **Manage Voice Macros** at the foot of its **Settings** card. The dialog holds everything:

- Type the phrase to say in the first box, a button name in the second, and press **Register** (or Enter in either box). The phrase joins the **Phrases** list, where **Remove** takes it out again. The list holds up to 55. Write a number as a word, "two" and not "2". PadForge turns down a phrase with a word that the speech model does not know, and the live readout names the word.
- The live readout shows every recognition with its confidence, whether or not it fired. A registered phrase's row lights only when the recognition actually fires, so a dark row beside a readout line means it fell below **Minimum Confidence** or the talk key was up.
- **More** holds the settings. **Enable Voice Macros** turns listening on. **Listening** picks **Always** or **Push to Talk**. Always keeps the microphone open. Push to Talk listens only while a bound **Voice Listen (While Held)** macro is held, which also keeps a Bluetooth DualSense's mic session closed and a Bluetooth DualShock 4's microphone off while idle, costing no bandwidth or battery. **Minimum Confidence** sets how sure the recognizer must be before a phrase fires. It defaults to 0.80, and the slider runs 0.50 to 0.99. Raise it if stray speech triggers macros, lower it if your phrases are missed. Each setting has its own reset button.

Short, distinct phrases recognize best. Two phrases that rhyme will fight each other.

---

![The Voice Macros dialog](../images/voice-phrases.png)

## Binding phrases

A phrase button binds anywhere a real button does:

- **Mappings**. On a controller page, pick **Voice Phrase: name** as a mapping row's source from an assigned DualSense or Bluetooth DualShock 4, or the named phrase button of an assigned Microphone, and target any output.
- **Macros**. In the controller page's **Macros** section, a phrase works as a macro trigger, picked from the trigger list or recorded by simply saying it while recording.
- **Shift layers**. A phrase works as a layer activator. A recognition is a 175 ms pulse rather than a held key, so use **Toggle** mode: say the phrase to enter the layer, say it again to leave.
- **Recording**. All three recorders (mapping rows, macro triggers, expression variables) hear phrases and capture the specific phrase you said, not the Any button.

The binding stores the phrase's stable button, so renaming a phrase never breaks it. Removing a phrase clears every mapping, macro and saved-profile entry that named it, because the next phrase you register takes the lowest free button and would otherwise inherit them.

Words typed in Twitch chat become buttons the same way. See [Twitch Chat](twitch-chat.md).

---

## Watching it live

Select a DualSense, Bluetooth DualShock 4 or Microphone row on the Devices page, and its **Test Inputs** card carries a **Voice Macros** section. Each registered phrase lights the moment it is recognized, which is the quickest way to check that listening works before binding anything.

---

## Limitations, stated plainly

- The recognition model is English (en-US). A phrase in another language, or one with a word that the model does not know, would never fire, so **Register** turns it down. A phrase from before PadForge 7.0.0 was not checked. Once the speech model is loaded, the row of a phrase that is never heard says so. Remove it and type it again.
- A recognition is a single 175 ms press. Drawing a word out does not hold the button.
- On the full DualSense or DualShock 4 profile, the virtual device's headset microphone carries the phrases, and the pad does not double-listen beside it.
- The first time you type a phrase, or voice macros are on with one registered, PadForge unpacks the model from inside itself, which takes a few seconds. A phrase you register in those seconds is not checked. Until it finishes, recognition falls back to the Windows speech engine, which is markedly worse at single words. Nothing is downloaded, so this works on a machine that has never been online. If the Vosk library itself will not load, recognition stays on the Windows speech engine for that run, and the diagnostics log says why.

---

*Last updated for PadForge 7.1.0.*
