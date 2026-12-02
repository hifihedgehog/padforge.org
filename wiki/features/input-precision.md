# Input Precision

*PadForge picks a polling rate for your PC, at most 1000 reads a second, takes any rate you set from 60 to 10,000, and keeps the full resolution of every stick value on the way to the game.*

![The Sticks & Triggers section: where the precision pipeline is visible to you](../images/pad-sticks.png)

This page covers how fast PadForge reads input, how much stick and trigger detail survives the trip to the virtual controller, and how precise each slot type's output is. For the deadzone and curve controls themselves, see [Stick Deadzones](stick-deadzones.md) and [Trigger Deadzones](trigger-deadzones.md).

Related pages: [Stick Deadzones](stick-deadzones.md), [Trigger Deadzones](trigger-deadzones.md), [Force Feedback](force-feedback.md), [Controller Slots](controller-slots.md), [Settings](settings.md), [Home](dashboard.md).

---

## Polling rate

PadForge reads every connected controller on its own background thread, a set number of passes a second.

On its first start, or with a settings file that holds no rate, PadForge picks the rate for the PC. When the engine starts it holds 1000 Hz, runs 250 passes to warm up, then times 2,000 of its own passes. It picks the fastest level up to **Responsive** (1000 Hz) at which those passes take at most 0.5% of the whole processor, and the slowest level, **Power saver** (125 Hz), when none fits. Until a pick is made the rate is 1000 Hz. A settings file that already holds a rate keeps it. A PadForge folder copied to another PC picks again there, unless the rate was set by hand.

The rate is set in **[Settings](settings.md) > Input Engine > Polling Rate (Unless a Profile Overrides It)**. The list holds eight levels, each with its rate and the time between two passes: **Power saver** 125 Hz, **Light** 250 Hz, **Balanced** 500 Hz, **Responsive** 1000 Hz, **Fast** 2000 Hz, **Faster** 4000 Hz, **Fastest** 8000 Hz and **Maximum** 10,000 Hz. The picked level carries the tag **Picked for this PC**. **Custom rate** at the end opens a box for any whole rate from 60 to 10000 Hz. A higher rate means quicker reads and more CPU. A lower rate means slower reads and less CPU. The note under the row names the picked level, with **How it was picked** (the passes timed, the cost of one, the processors and each level's share) and **Pick again**. The row's reset returns to the picked level, or to 1000 Hz with no pick. A setting saved by PadForge 5 as an interval in milliseconds (1 to 16 ms) loads as the matching rate, 1000 Hz down to 63 Hz.

The list's tooltip names how often Windows wakes the engine on this PC. Windows wakes a sleeping thread on its clock's tick, so a rate above that runs several passes back to back at each wake: the rate holds, and the passes come in groups. Above 1000 Hz the engine asks Windows for its finest clock, which ticks every half millisecond (2000 wakes a second), and gives it back at 1000 Hz and below, while the engine idles, and while it pauses behind a game.

By default PadForge keeps reading even when its window sits behind the game. The **Continue Polling When Window Loses Focus** switch, in the same **Input Engine** settings, controls that. Turn it off to pause reads whenever PadForge loses focus.

<!-- SCREENSHOT: dashboard-polling-readout -->
![The Home page showing the live polling rate in Hz](../images/dashboard-polling-readout.png)

The [Home](dashboard.md) page shows the live rate as its **Polling rate** figure, so you can confirm the reads are landing where you set them.

| Property | Value |
|----------|-------|
| Default rate | The level picked for the PC, at most 1000 Hz (1 ms per read). 1000 Hz before a pick |
| Adjustable range | 60 Hz to 10,000 Hz |
| Timing | No spin. The thread sleeps on a high-resolution timer between passes, and a pass starts up to one clock tick late, half a millisecond at the finest |
| Idle rate | About 20 Hz when no slot is active, to save power |

A slot counts as active once it is turned on and at least one of its assigned controllers is connected. When no slot is active, the loop drops to roughly 20 Hz to keep CPU near zero.

Two bounds keep a slow moment from turning into a busy one. A loop that falls more than 2 ms behind, or four passes where that is longer (after a stall or a resume from sleep), drops the passes it missed and starts its schedule again. Passes owed after a wake run back to back for no longer than one clock tick. Once that time is gone, whether in owed passes or in one long pass, the loop sleeps a whole interval before the next. It jumps back to full rate the moment a slot goes live. A slot that is turned off, has no controller assigned, or whose assigned controllers are all disconnected or asleep does not hold the loop awake. One exception: when every controller on a live slot disconnects, the loop stays at full rate until that slot's virtual controller is torn down by the **Inactivity Timeout** (60 seconds by default, in the same **Input Engine** settings). Set the timeout to 0 and the engine idles immediately.

While a [Remote Link](../guides/remote-link.md) peer is connected, the loop stays at full rate even with no local slot active. A connected peer can read this PC's shared controllers, and idling would sample that input choppily.

Cursor and scroll speed on a [Keyboard + Mouse](controller-slots.md) slot does not depend on this setting. Since 4.1.0 both are wall-clock rates rather than per-poll steps: full stick deflection moves the cursor 1,200 pixels per second and scrolls about 33 wheel notches per second, whether the engine reads at 1000 Hz or 60 Hz. Changing the polling rate changes how often the cursor updates, never how fast it travels.

The Wii pointer's **FPS Mouse** mode works the same way since 6.0.0: full aim asks for 8 pixels a second for each unit of its speed, at every rate. Before 6.0.0 it moved in proportion to the length of the pass, twice as fast at 500 Hz as at 1000 and half as fast at 2000, so a speed tuned at a rate other than 1000 Hz needs tuning again.

### Per-profile override

A profile can carry its own rate. The New Profile and Edit Profile windows have a **Polling Rate** list under **More**: **Use the global rate** first, then the same eight levels, then **Custom rate** with its box for 60 to 10000 Hz. Pick anything but **Use the global rate** and that rate applies whenever the profile is active. **More** opens by itself on a profile with a rate of its own. See [Profiles](../guides/profiles.md).

The profile rate wins over the Settings value, which is why the Settings label reads “Unless a Profile Overrides It”. While such a profile is active, the Settings page prints the override beside the Polling Rate list: Overridden while profile “Name” is active: 250 Hz. Deactivate the profile and the global value returns.

---

## Stick resolution

A stick sends a value between two extremes. PadForge treats that value as a 16-bit number, which means 65,536 possible positions from one edge to the other. That resolution is held through the whole read, and the default processing moves a value by at most one step.

Most consumer sticks report far less real detail than that. Typical thumbstick hardware produces 10 to 12 usable bits, so 16-bit output preserves every step the stick can actually make.

At default settings the value that reaches the game is within one step of what the stick sent, a gap well below the noise a physical stick produces on its own. That precision matters most for flight sticks and HOTAS, where a tiny deflection drives a long-throw control surface, and for racing wheels, where smooth sub-degree steering reaches the sim without visible stepping. Only the Axial shape passes the reading through bit-for-bit.

You can set any deadzone or range value by raw digit (0 to 32768) in the **Sticks & Triggers** section for hardware-level precision. See [Stick Deadzones](stick-deadzones.md).

---

## Output precision by slot type

How much of that resolution reaches the game depends on the slot type, and inside Xbox and Nintendo on the profile you pick. Those formats are fixed by the real controller's report descriptor. Extended slots are not, so they carry the most detail.

### Extended slots

An Extended slot is the custom controller you build in PadForge. With the default Custom profile, its sticks and triggers are 16-bit, so nothing is lost between the stick and the game. Pick a catalog profile instead (a Logitech wheel, a HOTAS, and so on) and the slot ships that controller's HID descriptor exactly, at that controller's own bit depth.

| Property | Sticks | Triggers |
|----------|--------|----------|
| Range | 65,536 positions | 65,536 positions |
| Effective bits | 16 | 16 |

POV hats on an Extended slot support full 8-way diagonals. See [POV hats](#pov-hats).

### Xbox slots

An Xbox slot emits the Xbox controller format. Sticks keep the full 16-bit resolution on every Xbox profile. Trigger depth follows the profile you pick.

The default profile is Xbox Series X|S Controller (Bluetooth), which declares 10-bit triggers. So do the Xbox One, Elite, Elite Series 2, and Adaptive profiles. The Xbox 360 gamepad profiles declare 16-bit triggers instead.

| Property | Sticks | Triggers (Xbox One and later) | Triggers (Xbox 360) |
|----------|--------|-------------------------------|---------------------|
| Range | 65,536 positions | 1,024 positions | 65,536 positions |
| Effective bits | 16 | 10 | 16 |

These are the depths the descriptors declare, which Windows.Gaming.Input, DirectInput, and raw HID readers see. XInput carries each trigger as one byte, so an XInput game gets 256 trigger positions on every Xbox profile.

### PlayStation slots

A PlayStation slot emits the DualShock 3, DualShock 4, or DualSense format, depending on the profile you pick. All three formats set sticks and triggers at 8-bit (256 steps). The plain DualShock 3 (SIXAXIS) preset's descriptor declares L2 and R2 only as buttons, as the real pad's does, and from HIDMaestro 2.4.1 its report 0x01 carries them at 8 bits in bytes 18 and 19, where the pad's own readers find them.

| Property | Sticks | Triggers |
|----------|--------|----------|
| Range | 256 positions | 256 positions |
| Effective bits | 8 | 8 |

The 8-bit ceiling is the DualShock and DualSense formats themselves, so no PlayStation profile lifts it. If a game accepts a generic controller and you want 16-bit output, build an [Extended slot](controller-slots.md) with the Custom profile instead. The trade is plain: the game sees a generic HID controller, and the PlayStation button labels go with the format.

### Nintendo slots

A Nintendo slot has four presets: Nintendo Switch Pro Controller, Nintendo Switch Pro Controller (USB), Nintendo Switch 2 Pro Controller, and Nintendo Switch 2 Pro Controller: Full. Switch Pro is the default. Each ships its controller's own report descriptor, so stick depth differs between the Switch Pro and the Switch 2 Pro. The two Switch 2 Pro presets share one descriptor, and the two Switch Pro presets pack their sticks the same way.

On both Switch Pro presets the report DirectInput reads declares 16-bit stick axes, but HIDMaestro first packs each axis into the 12-bit value a physical Pro Controller sends, from 0x200 to 0xE00 around a 0x800 center, and scales it back up. Each stick axis carries about 3,073 positions, whether a game reads that report or the Pro Controller's own full-mode report. Switch 2 Pro packs two axes into three shared bytes at 12 bits each, matching the real pad.

ZL and ZR are digital buttons on every preset, not analog triggers, matching the real hardware. There is no analog trigger channel on the wire, and the **Sticks & Triggers** section shows no trigger cards on the slot. A physical trigger mapped to ZL or ZR fires on press detection (any movement past zero), the way PlayStation pads assert their digital trigger followers, rather than at a 50% midpoint. A threshold you set on the mapping row still wins.

| Preset | Sticks | Triggers |
|----------|--------|----------|
| Switch Pro | about 3,073 positions (12-bit packing) | 2 states (pressed or released) |
| Switch 2 Pro, either preset | 4,096 positions (12-bit) | 2 states (pressed or released) |

Switch Pro reports its D-Pad as a POV hat with full 8-way output. See [POV hats](#pov-hats). Switch 2 Pro reports four separate direction buttons instead, which is what the real pad does, so it has no hat.

---

## Deadzone precision

When you turn on a deadzone, anti-deadzone, curve, or max range, PadForge runs the stick value through high-precision math before handing it back as a 16-bit number. The rounding that happens at the very end stays under one step, below any controller's own noise floor.

At default settings with the Scaled Radial shape (the default), the value arrives within one step of the raw reading. With the Axial shape it passes through untouched, bit-for-bit.

The deadzone shapes follow the geometry described by the [minimuino thumbstick-deadzones reference](https://minimuino.github.io/thumbstick-deadzones/). For what each shape, curve, and slider does, and the order they run in, see [Stick Deadzones](stick-deadzones.md) and [Trigger Deadzones](trigger-deadzones.md).

---

## POV hats

Extended slots and the Switch Pro preset report their POV hat with full 8-way output, not a plain 4-way switch. All four cardinal directions and all four diagonals (Northeast, Southeast, Southwest, Northwest) come through, plus a centered rest position. Games that read a hat switch, like flight sims, see every diagonal.

Neither Switch 2 Pro preset has a hat. The D-Pad is four buttons on the wire.

---

## Output throughput

Each virtual controller sends one full state report on every read where something changed. Every button, axis, and hat travels in that single report, so the report count does not grow with how many axes or buttons the slot has.

Xbox, Nintendo, and Extended slots skip a report identical to the last one and resend it every 16 ms as a keepalive, so an idle controller reports about 62 times a second. PlayStation slots and the Steam Controller and Steam Deck Controller (Composite) presets submit on every read, one report per controller per millisecond at 1000 Hz. The Switch Pro preset's driver streams one report every 15 ms, the real pad's cadence. Adding more slots scales the work in a straight line.

---

*Last updated for PadForge 6.1.0.*
