# Headset Head Tracking

*Some Sony headphones can tell how your head turns. Pair them with the Pi, and your head moves a stick or the mouse.*

![The Devices page with a row of the type Headset Tracker picked. Test Inputs shows the values of its gyroscope](../images/headset-motion-devices.webp)

These headphones have a motion sensor, which a phone uses for sound that stays in place while you turn your head. PadForge reads it over Bluetooth, with no PC and no webcam in between. On the page the headphones are a device with a gyroscope and without buttons, sticks or triggers. What the [gyro guide](../guides/gyro.md) describes works with them too: calibration, sensitivity, the engage button and the [Motion Server](motion-server.md).

For a webcam, an infrared clip or another tracker on a PC, see [Head Tracking](head-tracking.md).

---

## How PadForge finds it

1. Put the headphones in pairing mode.
2. Open **Devices** and press **Pair a Controller**.
3. Pick the headphones under **Found Controllers** and press **Pair**. They stand below the controllers in that list. [Pair over Bluetooth](../guides/bluetooth.md#pair-a-controller) describes the window.
4. The list on **Devices** gets a row of the type **Headset Tracker**.

PadForge looks for the sensor, not for the name of a model. It takes every headset that reports its movement in the format of Android's head tracking. The open-source project sony-head-tracker, whose findings PadForge uses, names the WH-1000XM5, WH-1000XM6, WF-1000XM5, WF-1000XM6 and ULT WEAR as models that do. The WH-1000XM4 does not.

If no such row appears, update the headphones in Sony's app on a phone and turn on head tracking there. Then turn them off and on.

---

## Mapping it

1. Pick the row on **Devices** and press a virtual controller under **Used By**. Use the one that your controller drives, and both work together.
2. Stay on that row and look at **Gyroscope** under **Test Inputs**. Turn your head from side to side and note which of the three values moves most. Then nod and do the same.
3. Open the virtual controller's page and go to **Mappings**.
4. Open the row that your head should move, such as **Right Stick X** for looking around, and click **Add Source**. In the headphones' group, pick the input that belongs to your value:

| Value under **Gyroscope** | Input |
|---|---|
| X | **Gyro Pitch** |
| Y | **Gyro Yaw** |
| Z | **Gyro Roll** |

Go by the values and not by the names. The names describe a controller in your hands, and nobody has checked on real headphones which of them follows which movement of the head.

These inputs say how fast your head turns, not where it points. A stick is pushed while the head moves and goes back to the middle when it stops. If it goes the wrong way, turn on **Invert** for that source.

Give the headphones an engage button, or every glance moves the camera. Go to **Motion & Touch**, pick them under **Driven by**, open **Engage** on the **Gyro** card and set **Aim Engage Button** to a button of your controller. The head then counts only while you hold that button. One engage button serves the whole virtual controller, so it also gates the gyro in your hands. [Engage gates](../guides/gyro.md#engage-gates) has the other ways to switch it.

On a PlayStation or Nintendo virtual controller, PadForge adds the headphones to the row **Motion Gyro** as well. A game that reads the controller's motion then gets your head's too. If you remove them from that row, they are back after the next start of PadForge.

---

## What the device actually reports

- Turning. A WH-1000XM5 sends the direction of your head about 25 times a second. PadForge works out from it how fast you turn.
- No held tilt. None of these models is known to report an accelerometer. So their group has no **Gyro Tilt X** or **Gyro Lean X**, which hold a stick for as long as something stays tilted.
- No position. Leaning closer to the screen changes nothing. For that you need a camera and [Head Tracking](head-tracking.md).

---

## Limitations

- The sensor can drop out while the headphones stay on, as a WH-1000XM5 did on a PC. The row then goes to **Not Connected** and stays there until the headphones connect anew. Turn them off and on.
- The headphones can come back as a new row. PadForge knows them by the number that the Pi gave to their connection, and that number can change when other devices connect first, for example after a restart. Press your virtual controller under **Used By** again on the new row, and pick the inputs again. Inputs from the group **(Any Device)** go on working without that second step, but they read your controller's gyro too.
- The Pi plays no sound on them.

---

## What has been tried

No real headphones have been used with a Pi yet. A program that sends what such a head tracker is documented to send was recognized, and its values arrived.

---

## Related pages

- [Gyro](../guides/gyro.md): calibration, curves, engage buttons and the sources in full
- [Devices](devices.md): assigning the row and watching its values
- [Mappings](mappings.md): adding, combining and turning around an input
- [Head Tracking](head-tracking.md): six axes from OpenTrack, over the network

*Last updated for PadForge Embedded 7.0.0.*
