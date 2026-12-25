# A Five-Minute Remap

*Change what a button does. The steps swap A and B, and every other control works the same way.*

You need a virtual controller with a real one behind it. [Your First Controller](first-controller.md) gets you there.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-embedded-mappings-and-profiles-poster.jpg"
       aria-label="Video: map a button and save a profile, with PadForge Embedded 7.0.0">
<source src="/assets/video/padforge-tutorial-embedded-mappings-and-profiles.mp4" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-embedded-mappings-and-profiles.vtt" default>
</video>
<figcaption>A button remapped on the picture, the new mapping tried, the setup saved as a profile, another profile loaded, and a profile exported as a file, shown in PadForge Embedded 7.0.0 in 53 seconds. Filmed from the program's own page. The controllers and the PC in it are simulated. The narration is a generated voice, with English captions. <a href="/assets/video/padforge-tutorial-embedded-mappings-and-profiles-transcript.txt">Read the transcript</a>.</figcaption>
</figure>

---

## 1. Open the controller

1. In the sidebar, under **Controllers**, click the controller. Its page opens on **Mappings**. On a phone, the button at the left of the title bar opens the sidebar.
2. Click **Picture** at the top, unless it is picked already. You see the controller that your computer gets.

---

## 2. Record the first swap

1. In the picture, click the **A** button. A line under the picture says *Listening for A. Press the input on your device.*
2. Press the right one of the four face buttons on your controller. That is B on an Xbox controller, Circle on a PlayStation controller and A on a Nintendo controller.

The line goes away. The button that you pressed now presses A on your computer.

![The Mappings section of a virtual Xbox controller with Picture picked. The A button is marked in the picture, and the line under it reads Listening for A. Press the input on your device. with the button Stop at its end](../images/five-minute-remap-picture.webp)

**Stop** ends the recording without a change. Without a press it ends by itself after 10 seconds.

---

## 3. Record the other half

1. Click the **B** button in the picture.
2. Press the lower face button on your controller. That is A on an Xbox controller, Cross on a PlayStation controller and B on a Nintendo controller.

The swap is complete.

---

## 4. Verify on the spot

Press the lower face button again. B lights up in the picture, and your computer gets B too.

There is no button for saving. PadForge keeps the change by itself. Wait half a minute before you take the power from the Pi, because it can take that long until the change is on the card.

---

## Other ways to bind something

Click **List** at the top. Each control has a row there, and each device has a column. Click a row's name to open the row. The rows of the two sticks are folded away at first. Click **Left Stick** or **Right Stick** to see them.

![The Mappings section with List picked. The row of A is open. Its source line has the device, the mode, the Source list, Record and Clear, and below it stands Add Source](../images/five-minute-remap-list.webp)

| You want to | Do this |
|---|---|
| Record a control in the list | Click the input's name in the row, then press the new input. PadForge listens to that column's device alone, while a click in the picture listens to all devices of the controller. |
| Pick an input without pressing it | Open the row and pick the input under **Source**. The group **(Any Device)** comes first, then your devices with all their inputs. |
| Drive one control with two inputs | Open the row, click **Add Source** and record or pick the second one. In the list, a click beside the input's name does the same. |
| Map a key or a mouse button | Do the same on a **Keyboard + Mouse** controller. Its picture shows a keyboard and a mouse. |

---

## When recording grabs the wrong input

Hold the sticks and triggers still while you press a button. PadForge takes the first input that comes. A stick counts once it is more than halfway out, and a trigger once it is pulled by more than a quarter. If that does not help, pick the input under **Source** instead.

To take a mapping away:

| What you click | Where | What goes |
|---|---|---|
| **Clear**, the × | At the end of a row in the list | The row's first input and its options. Further inputs stay. |
| **Clear**, the × | Beside **Record** in an open row | That one input. Its line stays, so you can pick another one. |
| **Clear All** | In the **More** menu beside **Map All** in the list | Every mapping on the layer you see. PadForge asks first. |

---

## When you want to remap everything

**Map All** goes through the controls one by one. It is the quickest way to set up a joystick, an arcade encoder or another device that starts without mappings.

1. Connect the device. Its name has to stand beside **Driven by** at the top of the page.
2. Click **Picture** and then **Map All**. The line under the picture names the first control.
3. Press the input that should drive it. PadForge goes on to the next one by itself. For a stick, the line also shows the direction to push.
4. To skip a control, wait 10 seconds. It keeps what it has.

**Stop** ends it early, and what you have recorded stays.

---

## Related pages

- [Button and Axis Mappings](../features/mappings.md): every option of a mapping, from **Invert** to formulas.
- [Shift Layers](../guides/shift-layers.md): a second set of mappings while you hold a button.
- [Macros](../guides/macros.md): several presses in a row from one button.
- [Visualization](../features/visualization.md): what the picture can show, in 2D and in 3D.

---

*Last updated for PadForge Embedded 7.0.0.*
