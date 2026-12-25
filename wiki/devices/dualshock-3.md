# DualShock 3

*Use a PlayStation 3 controller over USB or Bluetooth, with motion, pressure-sensitive buttons, rumble, and battery.*

<!-- SCREENSHOT: ds3-pair -->
![The Pair a Controller dialog set to Sony DualShock 3](../images/ds3-pair.png)

Windows can't pair a DualShock 3 from its own Bluetooth screen. The controller connects in a way the built-in Bluetooth stack turns away, so a normal "Add a device" pairing never completes. PadForge handles it with a short USB step and a bundled Bluetooth driver, so you pair from inside the app. Over a cable, no pairing is needed at all. PadForge reads the pad itself, so no other DualShock 3 driver is needed. Coming from DsHidMini? See [below](#coming-from-dshidmini).

---

## USB: plug in and play

Connect the controller with a USB cable and it works right away. PadForge binds its own WinUSB driver to the pad and reads it as a standard gamepad. No pairing, no setup.

One exception: if another PlayStation controller driver is already installed, PadForge leaves the controller to it and stays out of the way. Uninstall the other driver to let PadForge read the pad.

PadForge signs its WinUSB driver package on your PC with a certificate it makes there. A PC that enforces Code Integrity, such as an ARM64 Surface with Memory integrity on, can refuse that package even with the certificate trusted. PadForge then binds the pad to Windows' own WinUSB driver instead, where Device Manager lists it as **WinUsb Device**, and offers its own package again only after it restarts. On a Surface Pro with Memory integrity on, PadForge 6.1 pairs a DualShock 3 by USB and connects it over Bluetooth through BthPS3.

---

## Bluetooth: pair once

Bluetooth needs a one-time pairing. The controller has to be on a USB cable for this step, because the pairing writes your PC's address into the pad over the cable.

1. Open the [Devices](../features/devices.md) page.
2. Connect the DualShock 3 to the PC with a USB cable.
3. Click **Pair a Controller**, at the top of the page. The pairing dialog opens.
4. Set **Controller Family** to **Sony DualShock 3**. The dialog's title changes to **Pair a DualShock 3**.
5. Click **Pair** in the dialog. The status line shows each step. The first time, PadForge's bundled PlayStation Bluetooth driver installs on its own. While it runs, Bluetooth devices disconnect for a few seconds, and sound may stop for a moment.
6. When it finishes, unplug the controller and press the **PS** button. It connects over Bluetooth and appears in the device list.
7. Click **Done** to close.

After this, press **PS** any time to reconnect. You pair once.

### A Bluetooth radio that is not on USB

Pairing restarts the PC's Bluetooth radio so its drivers pick up the new pairing record. Your other Bluetooth devices drop for a few seconds and reconnect. How PadForge restarts the radio depends on how it is attached. A radio on USB has its USB port cycled. Any other radio, such as a Surface Pro's, which sits on Windows' BthMini driver, is removed and found again by Windows, the way BthPS3's own installer restarts it. No restart of Windows is needed either way.

Windows can refuse to remove the radio while a program or a driver is using it. PadForge then waits 3 seconds and tries once more. If Windows refuses again, the radio keeps running without the restart, and the controller can't connect over Bluetooth yet. The dialog then says:

> Windows did not restart Bluetooth, so the pairing is not finished. Close other programs that use Bluetooth, then click Pair again.

### When Windows' Bluetooth enumerator is stuck

A radio restart removes every Bluetooth device under the radio. If a program keeps one of those removed devices open, as Windows' audio services can do with a Bluetooth audio device, Windows can't load its Bluetooth enumerator again, and no Bluetooth controller can appear until the program lets go.

PadForge checks for this before a pairing touches the radio and after every radio restart. When the enumerator is stuck, PadForge restarts Windows' Audio Endpoint Builder and the running services that depend on it, Windows Audio among them, then removes the stuck Bluetooth devices and has Windows scan for them again, up to three times. It ends no program by force. Sound can stop until the audio services run again. If you close PadForge meanwhile, it stays open until they do, for up to 20 seconds. A PlayStation Move or Navigation pairing takes the same steps.

If the enumerator still does not load, pairing stops with one of two messages. When PadForge finds what holds the removed device, it names each one, a service by its display name and any other program by its file name:

> Windows could not reload its Bluetooth driver, because a removed Bluetooth device is still held open by: *names*. Quit or restart each one, then try again.

Quit or restart each program or service it names, then click **Pair** again.

When it finds none:

> Windows could not reload its Bluetooth driver, because a program still holds a removed Bluetooth device open. Quit programs that play sound or use Bluetooth, then try again.

Quit programs that play sound or use Bluetooth, then click **Pair** again. The message line at the lower left of the window shows the same text, also after a driver update at startup, a removal of the driver or **Remove Device**, and clears once the enumerator loads. Plugging a USB Bluetooth adapter out and in makes PadForge check again. If pairing keeps stopping, start a [Q&A discussion](https://github.com/hifihedgehog/PadForge/discussions/new?category=q-a) with the file from **Save a Snapshot…** in [Settings](../features/settings.md).

<!-- SCREENSHOT: devices-ds3 -->
![A paired DualShock 3 on the Devices page, with its Bluetooth link and its Used By chips](../images/devices-ds3.png)

### One identity, either way

The controller carries the same identity over USB and Bluetooth. A mapping you set on the cable still applies after you go wireless, and the other way around. Switching transports keeps the slot assignment.

---

## What works

<!-- SCREENSHOT: pad-playstation-ds3 -->
![A PlayStation slot on the DualShock 3 (SIXAXIS) preset, with the DualShock 3 model on the controller page](../images/pad-playstation-ds3.png)

| Feature | Detail |
|---|---|
| **USB** | Plug in with a cable and play. No pairing. |
| **Bluetooth** | Connects after the one-time pairing above. Press **PS** to wake it. |
| **Buttons and sticks** | The full pad maps like any other gamepad in the **Mappings** section of the controller page ([Mappings](../features/mappings.md)). |
| **Pressure buttons** | Ten buttons report analog pressure, each as its own source. They appear as **Axis 6** through **Axis 15**. The legend is [below](#pressure-sensitive-buttons). |
| **Motion** | The gyro and accelerometer drive gyro aiming and the motion server. The DS3's gyro senses turning left and right only, and PadForge can fill pitch and roll from the accelerometer. |
| **Rumble** | Both motors, over USB and Bluetooth. |
| **Player light** | Lights the controller's number, 1 through 4. |
| **Battery** | The charge level shows in the **Battery** column of the Devices page, wired or wireless. |

---

## Motion

The DualShock 3's built-in motion sensors flow through the same pipeline as any other motion pad. Gyro-to-mouse, gyro-to-stick, and motion mapping all work. The DS3's gyro senses one axis of rotation, turning the pad left and right. The accelerometer reads all three axes. See [Gyro](../guides/gyro.md) for calibration, sensitivity, and the engage controls. The motion also broadcasts to the [DSU Motion Server](../reference/dsu-motion-server.md) for emulators.

Turn on [Pitch and Roll Simulation](../guides/gyro.md#pitch-and-roll-simulation) on the Gyro card, in the controller page's **Motion & Touch** section, to fill tilting and rolling from the accelerometer, the idea behind the DS3 gyro simulation in the DS4Windows forks. The guide lists what an accelerometer can and can't see.

**Calibrate the yaw by hand.** Many pads rest far enough off center to read a steady turn while still. Put the pad down, give it half a minute after it connects, and press **Calibrate Gyro** on the Gyro card. The automatic pass at connect won't take an offset that large on this pad ([why](../guides/gyro.md#calibration)). A calibration from an earlier version no longer counts, so calibrate again after updating. Calibrate again too after swapping to another DualShock 3, after moving between PadForge's own connection and DsHidMini, after updating DsHidMini, and after a Bluetooth pad's first USB connection under DsHidMini, which hands DsHidMini the pad's calibration.

**Yaw direction.** PadForge reads a genuine DualShock 3's yaw the same way over USB, over Bluetooth, and through DsHidMini 3.15.0 or later: turning the pad left reads positive, as on other controllers. Through DsHidMini before 3.15.0 a genuine pad still reads backwards until DsHidMini is updated. If you turned on **Invert Yaw (X)** on 4.5.3 or earlier to correct a genuine pad on PadForge's own USB or Bluetooth connection, turn it off. Through DsHidMini, leave it on until DsHidMini is 3.15.0 or later, then turn it off.

Some third-party pads turn the sensor the other way. If turning left moves the aim right, turn on **Invert Yaw (X)** on the Gyro card. It flips PadForge's own gyro aim in Local space, and it reaches the virtual controller and the DSU server only with **Motion Passthrough** set to **Tuned**. In Player or World space with Pitch and Roll Simulation on, yaw and roll combine before the invert, so on such a pad use Local space.

<!-- SCREENSHOT: pad-ds3-gyro -->
![The Gyro card for a DualShock 3, with its sensitivity and calibration controls](../images/pad-ds3-gyro.png)

---

## Pressure-sensitive buttons

Ten of the controller's buttons sense how hard you press. Each one is its own analog source, so you can map it to a trigger, a stick axis, or a button with a threshold. In the mapping picker they carry generic names, **Axis 6** through **Axis 15**, without the button printed on them. This legend tells them apart:

| Source | Button |
|---|---|
| Axis 6 | Cross |
| Axis 7 | Circle |
| Axis 8 | Square |
| Axis 9 | Triangle |
| Axis 10 | L1 |
| Axis 11 | R1 |
| Axis 12 | D-pad Up |
| Axis 13 | D-pad Down |
| Axis 14 | D-pad Left |
| Axis 15 | D-pad Right |

The **Record** button won't find these for you. Pressing a face button during a recording captures the digital press, which wins over the slower-rising pressure axis. Pick the axis from the picker by the legend above.

---

## Removing the controller

Remove the controller from the [Devices](../features/devices.md) list, with the X at the end of its row, and the Bluetooth pairing of every DualShock 3 on this PC clears too, so none of them reconnects on its own later. Bluetooth restarts for that. If Windows refuses the restart, a controller that is connected at that moment stays connected until you turn it off. To use one again, run the pairing above once more.

---

## Coming from DsHidMini

PadForge reads the DualShock 3 itself, over USB and Bluetooth, with motion, pressure buttons, rumble, the player light and battery, so DsHidMini is not needed. Use PadForge's own connection. In DsHidMini's XInput mode, a DualShock 3 and a Navigation controller both report the ID of an Xbox One controller. PadForge then lists both as **Xbox One Controller** and treats them as two controllers of one model, so their cards follow the order they connect. On PadForge's own connection, each has its own name and its own card.

PadForge never takes a controller from another vendor's driver, so remove DsHidMini first: uninstall **Nefarius DsHidMini Driver** from Windows' installed apps. Leave BthPS3 installed, since PadForge uses it too. Then plug the DualShock 3 in by USB, or pair it for Bluetooth as above. A Navigation controller pairs the same way, with **Controller Family** set to **PlayStation Move / Navigation** ([PlayStation Move](ps-move.md)).

---

## Coexisting with other Bluetooth devices

The PlayStation Bluetooth driver only steps in on a PC that has a DualShock 3 or a PlayStation Move family controller. PadForge arms it when one of them is paired, and also when Windows still has a record of one that was plugged into this PC over USB. That second case matters because a pad paired outside PadForge writes no pairing record of its own, and arming on the pairing alone would silently stop it connecting. On a PC that has never seen one of these controllers it stays dormant and leaves your other Bluetooth devices alone. Removing every controller stands it back down once neither of those two conditions holds.

One exception: with another DualShock 3 driver such as DsHidMini installed, the Bluetooth driver stays armed all the time. That setup's controllers can only connect while it is, so PadForge leaves it on.

While it is armed, the driver turns away a DualShock 4 or a DualSense each time it connects, and switches its rerouting off so the pad's retry reaches Windows. With DsHidMini installed, the driver's own timer switches it back on. Otherwise PadForge switches rerouting off on every Bluetooth radio's filter and back on 15 seconds later, or after the delay set in BthPS3's own settings when that is longer, up to 60 seconds. So a DualShock 3 connects again after a DualShock 4 or a DualSense has, with no restart. The turned-away pad connects on its own retry a few seconds later. A DualShock 3 can't connect during those 15 seconds. A Bluetooth radio plugged in after PadForge starts is watched the same way, though no radio has been plugged in during a run with this build.

When PadForge starts and finds a PlayStation Bluetooth driver older than the one it carries, it updates it, as long as no controller is connected through that driver at that moment. The update restarts Bluetooth once, so your other Bluetooth devices drop for a few seconds and reconnect. With one connected, the update waits for the next start or pairing. With DsHidMini installed, PadForge leaves the driver to DsHidMini's own setup. The driver PadForge carries, BthPS3 3.2.1, fixes a Windows crash (a blue screen) when a DualShock 3 disconnects over Bluetooth, which versions 2.12.0 to 3.2.0 could cause.

**Uninstall** on the **BthPS3 Bluetooth** row in [Settings](../features/settings.md) removes the PlayStation Bluetooth driver and the WinUSB driver PadForge gives a DualShock 3 for pairing. A pad PadForge moved to Windows' own WinUSB driver goes back to its own driver, listed as **Controller on Windows’ WinUSB driver**. The removal won't run while a PlayStation controller is connected over Bluetooth: turn the controller off and try again. Where DsHidMini is installed, the Bluetooth driver stays for DsHidMini. See [Driver Management](../features/driver-management.md#bthps3).

---

## Requirements

- A Bluetooth radio, for wireless use. Over a USB cable, no radio is needed.
  USB, PCIe and UART radios all work. A PCIe or UART adapter, which is what
  most recent Intel laptops carry, needs PadForge 4.5.1 or later.
- PadForge runs elevated. The pairing writes to the Bluetooth stack and installs a driver, both of which need the elevated app.

---

## Troubleshooting

- **The pad doesn't show up over USB.** Another PlayStation controller driver may own it. Uninstall that driver, then reconnect the cable.
- **Bluetooth won't connect after pairing.** Finish the USB pairing first, then unplug and press **PS**. The controller connects on a button press, not on its own. Right after a DualShock 4 or a DualSense connects, wait 15 seconds and press **PS** again.
- **Pairing stops with "Windows could not reload its Bluetooth driver".** A program holds a Bluetooth device the radio restart removed. See [When Windows' Bluetooth enumerator is stuck](#when-windows-bluetooth-enumerator-is-stuck).
- **Pairing stops with "Windows did not restart Bluetooth".** Another program or a driver kept Windows from restarting the radio twice. Close programs that use Bluetooth, then click **Pair** again.
- **The controller keeps reconnecting after you're done with it.** Remove it from the [Devices](../features/devices.md) list to clear the pairing.

---

## Related pages

- [Devices](../features/devices.md): the Pair a Controller button and the paired controller's row.
- [Gyro](../guides/gyro.md): tune the DualShock 3's motion sensors.
- [DSU Motion Server](../reference/dsu-motion-server.md): broadcast the motion to emulators.
- [Driver Management](../features/driver-management.md): HIDMaestro and HidHide driver setup.

---

*Last updated for PadForge 7.0.0.*
