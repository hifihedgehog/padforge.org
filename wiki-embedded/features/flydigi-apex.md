# Flydigi Apex Controllers

*Trigger effects, rumble, lights and a picture of your own on the screen of a Flydigi Apex 4, Apex 5 or Apex 6 Pro.*

PadForge maps a Flydigi Apex like any other controller. It also plays a game's trigger effects in its triggers, colors its lights and sends pictures to the screen that is built into it.

![The Controller Screen window for a Flydigi Apex 6 Pro. A preview on the left shows the picture as the controller's screen will show it. The lists Show and Fit, the number of frames and the sending time stand beside it, and the button Send stands below](../images/flydigi-apex-screen.webp)

## Which pads

| Model | Name on the **Devices** page | Connection to the Pi |
|---|---|---|
| Apex 4 | Flydigi Apex 4 | Cable or its USB receiver, in DInput mode |
| Apex 5 | Flydigi Apex 5 | Cable or its USB receiver |
| Apex 6 Pro | Flydigi Apex 6 | Cable or its USB receiver |

An Apex 4 has to be in DInput mode. Hold its buttons FN and A for about 3 seconds to set it. In Xbox mode it is an ordinary Xbox 360 controller to the Pi, and over Bluetooth nothing on this page works.

An Apex 5 or Apex 6 Pro has to let other programs use it. This is a setting in the controller, and you need a computer for it once. Open Flydigi's Space Station there and turn on *Allow third-party apps to take over mappings*. Until then it is an ordinary Xbox controller to the Pi. An Apex 5 also needs firmware 7.0.3.1 or later, which Space Station can install.

On the Pi, leave [**Flydigi Enhanced Protocol**](settings.md#flydigi-enhanced-protocol) under **Settings > Hardware** on. It is on by default.

PadForge asks a new controller for its model. Without an answer it asks again after 5 seconds, then every 30 seconds. It remembers the model, so the cards for these controllers stay on the page while the controller sleeps.

A plain Apex 6, an older Apex and every Flydigi Vader stay ordinary controllers with rumble. [Impulse Triggers](impulse-triggers.md#when-the-card-shows) names the Vaders with motors in their triggers.

---

## Trigger effects

Open the controller's page, go to **Rumble & Haptics** and pick the Apex under **Driven by**. The cards **Adaptive Triggers** and **Impulse Triggers** are for its triggers.

Several things can want a trigger at the same time. It plays the first of these:

1. The effect that a game sends, which needs a **PlayStation** virtual controller that is a DualSense to your computer
2. The effect of a macro's step [Adaptive Trigger Effect](../guides/macros.md#adaptive-trigger-effect)
3. Trigger rumble, as a vibration at the strength set on the [Impulse Triggers](impulse-triggers.md) card
4. The cue of [Steering Lock Feedback](../guides/steering.md#at-lock-feedback), if the trigger is off on the **Adaptive Triggers** card
5. The effect that you pick on the [Adaptive Triggers](adaptive-triggers.md) card

When a game ends its effect, PadForge waits a tenth of a second before the next one plays. Some games end an effect and start it again many times a second, and the trigger would flutter.

### Apex 4 and Apex 5

These triggers push back. PadForge turns a DualSense effect into the closest of the three that it plays on them: an even resistance, a vibration, or a resistance that gives way.

On an Apex 5, PadForge also changes the effect while you pull the trigger. **Bow** then lets go at the end of the draw, **Galloping** and **Machine** keep their beat, and an effect can be stronger in one part of the pull than in another. An Apex 4 plays just one of the three for these.

Each change of a trigger effect stops the sticks of an Apex 4 for about 50 milliseconds. PadForge therefore sends it at most ten changes a second, and a small change of strength can wait for half a second.

### Apex 6 Pro

These triggers vibrate and cannot push back. Every effect becomes a vibration that follows it: a burst when a weapon fires, a build-up and a release for a bow, a beat for **Galloping** and **Machine**.

Both triggers share one signal. An effect on one trigger plays in that trigger. Two different effects at the same time are added up, and you feel the sum in both.

---

## Rumble

A game's rumble plays in the grips. The [Force Feedback](force-feedback.md) card sets its strength.

On an Apex 6 Pro the rumble changes while a trigger effect is set or a sound plays in the grips. The strong motor is then a tone of 65 Hz in the left grip, and the weak motor a tone of 150 Hz in the right grip. When nothing has played for a few seconds, the controller's own motors take over again.

---

## Apex 6 Pro grip haptics

A game can send haptics to a virtual DualSense as sound. The grips of an Apex 6 Pro can play that sound itself, up to 400 Hz. For this, turn on **Play DualSense Haptics on This Controller** on the **Audio** card under **Lights & Sound**. The switch is off by default, and you then feel the haptics as rumble. [Controller Audio](controller-audio.md#flydigi-apex-6-pro-grips) has the rest of the card.

---

## Lights

The controller keeps its own lights until you turn on **Control This Device's Lighting**, at the foot of the **Lighting** card under **Lights & Sound**. An Apex 4 and an Apex 5 then show a color in each of their zones.

An Apex 6 Pro has one color for all its lights and stores every color it gets. PadForge sends it a color only after that color has stayed the same for 1.5 seconds, so modes that keep changing do not show. [Lighting](lighting.md#flydigi-apex-pads) compares the three models.

---

## Controller Screen

The controller has a color screen of 160 by 80 pixels. PadForge can put a picture, an animated GIF, or the name or number of the active profile on it. The controller keeps what it got until you send something else.

Every Apex 4 and Apex 5 has the screen. An Apex 6 Pro tells PadForge whether it has one.

1. Connect the controller to the Pi with a cable. Its screen takes nothing over the receiver.
2. Open **Devices** and click the controller's row.
3. Click **Controller Screen…** on the **Settings** card. The button shows while the controller is connected and has told PadForge its model.
4. Under **Show**, pick what the screen gets.
5. Look at the preview and the sending time, then click **Send**.

Nothing reaches the controller before you click **Send**. An Apex 4 is away from PadForge for the whole send, and the other two restart at its end, so do not send during a game.

| **Show** | What the screen gets |
|---|---|
| **Chosen Picture** | A PNG, JPEG, BMP or GIF of up to 16 MB. **Choose Picture…** takes it from the computer or phone that shows the page. |
| **Profile Picture** | The picture of the active [profile](../guides/profiles.md), or its name if it has none. The button **Choose Picture for** with the profile's name sets it, and **Remove Profile Picture** takes it away. [Keyboard screens](keyboard-screens.md) show the same picture. Of a GIF, the first frame goes out. |
| **Profile Name** | The name of the active profile |
| **Profile Number** | The place of the active profile in the list of profiles. The **Default** profile is 0. |

The screen does not follow a later switch of profiles. It shows the profile that was active when you opened the window.

| **Fit** | A picture with another shape than the screen |
|---|---|
| **Fill the Screen** | Fills the screen and loses what does not fit. This is the default. |
| **Show the Whole Picture** | Keeps all of the picture and leaves the rest of the screen black |
| **Stretch to the Screen** | Is stretched to the shape of the screen |

The window forgets the chosen picture and the fit when you close it.

Sending takes a while, and every frame of a GIF adds to it. A still picture is one frame.

| Model | Frames at most | Time for one frame | Time for that many frames |
|---|---|---|---|
| Apex 4 | 35 | About 4.5 seconds | About 2.5 minutes |
| Apex 5 | 255 | About 25 seconds | About 1 hour 45 minutes |
| Apex 6 Pro | 150 | About 7.3 seconds | About 18 minutes |

If a GIF has more frames than that, the last ones are left out, and the window says how many. Every frame stays on the screen for as long as the first one.

### Sending to an Apex 5 or Apex 6 Pro

The controller restarts by itself about 15 seconds after the picture is in. Leave it switched on and plugged in until it shows the picture.

### Sending to an Apex 4

An Apex 4 takes a picture only in Xbox mode. PadForge asks you first, then switches the controller to Xbox mode, sends the picture and switches the controller back.

Unplug every other Xbox 360 controller from the Pi before you send. Controllers of other makers can count as one while they are in their own Xbox mode. PadForge sends nothing while it sees another.

If the Pi loses power or PadForge restarts during a send, the controller stays in Xbox mode. Then, and when a message asks for DInput mode, hold FN and A on it for about 3 seconds.

### Stopping a send

While a send runs, the button **Close** is called **Cancel**. PadForge asks whether to stop, and offers **Keep Sending** and **Stop**. After a stopped send, switch the controller off and on with its own switch before you send again.

### When a send fails

The window says what went wrong and what to do. These messages can need more:

| The message begins | What happened |
|---|---|
| *Connect the controller by cable. Its screen takes a picture over USB only.* | The controller still uses its receiver. A cable that only charges does not change that. |
| *The screen's port did not appear.* | The controller did not get its screen ready within 35 seconds. |
| *More than one controller screen is waiting for a picture.* | Two controllers are ready to take a picture, for example one from a stopped send. PadForge does not guess which one you mean. |
| *Unplug every other Xbox 360 controller and send again.* | The Pi sees another Xbox 360 controller, and PadForge cannot tell it from the Apex 4. |
| *The controller did not come back as an Xbox 360 controller* | The Apex 4 did not appear in Xbox mode within 10 seconds. |
| *The controller in Xbox mode did not answer as an Apex 4* | The controller that appeared in Xbox mode does not name Flydigi, or did not say that it is an Apex 4. |

---

## Limits

- PadForge does not change the profiles stored in the controller. Use Space Station on a computer for them.
- An Apex 4 sends motion only while its own active profile maps the gyro to something. Otherwise the gyro stands still in PadForge. You change this in Space Station too, on the profile's *Gyro* tab.

---

## What has been tried

No real Flydigi Apex has been connected to a Raspberry Pi yet. On a Raspberry Pi 400, trigger effects, rumble, lights, haptics in the grips and pictures for the screen have reached stand-ins, programs that answer as the real controllers are documented to. The pictures went to a stand-in for an Apex 4 and to one for an Apex 6 Pro, not to one for an Apex 5. Trigger rumble has not been tried on any of them.

---

## Related pages

- [Adaptive Triggers](adaptive-triggers.md): the effects and their settings
- [Impulse Triggers](impulse-triggers.md): trigger rumble and its strengths
- [Lighting](lighting.md#flydigi-apex-pads): the colors and modes for the lights
- [Profiles](../guides/profiles.md): the pictures, names and numbers for the screen
- [Outputs to Devices](../reference/device-outputs-internals.md#flydigi-apex): how PadForge talks to these controllers

*Last updated for PadForge Embedded 7.0.0.*
