# Motion Server

*Sends the gyro and accelerometer of your controllers over the network to an emulator that reads a Cemuhook motion source, also called DSU. Dolphin and Cemu are two of them.*

![The Motion Server page under Extras. Its switch is on, the card reads Listening on port 26760 and names the address for the emulator, and More is open with the port](../images/motion-server-page.webp)

An Xbox virtual controller carries no motion, so a game behind it gets none. An emulator can read the motion from the Pi instead: buttons and sticks come over the USB cable as before, and the gyro comes over the network.

You do not need this when your computer has a PlayStation or Nintendo virtual controller and the emulator reads that controller's own motion. [Gyro](../guides/gyro.md) covers that way.

## Turn it on

1. On the page, open **Extras** and click **Motion Server** under **Send It Elsewhere**.
2. Turn on the switch at the top. The switch on the tile is the same one.
3. Read the card under it. It has the state, the port and the address for the emulator.

| The card says | What it means |
|---|---|
| **Listening on port 26760** | The server runs. It says so whether an emulator reads it or not. |
| **Port 26760 in use** | Another program on the Pi has the port. PadForge tries it again every 3 seconds. Set [another port](#the-port) if it stays. |
| **Failed to start** | The server could not open the port for another reason. Turn the switch off and on again. |
| **Stopped** | The switch is off, or PadForge's engine does not run. |

The switch is off by default. It is saved with the [profile](../guides/profiles.md) in use, and so is the port. A profile that has the Motion Server off turns it off when it loads.

While it is on, every device on your network can read the motion. There is no code and no list of allowed devices.

While an emulator reads the motion, a [display](the-display.md) at the Pi leaves the controllers to the game. Hold **View** and **Menu** on a controller for a second to use the display with it again.

## The address for the emulator

The card names it: "In an emulator, add a motion source at", then the Pi's address in numbers, then "and this port." Your computer and the Pi have to be on the same network, because the USB cable carries controllers alone.

An emulator often starts out with 127.0.0.1. That is the computer it runs on, so replace it.

Your router can give the Pi another number later. Dolphin also takes the Pi's name, such as `living-room-pi.local`, which stays the same.

## Set up the emulator

| Emulator | Enter the address | Use the motion |
|---|---|---|
| Dolphin | Open *Controllers*, then *Alternate Input Sources* under *Common*. On the tab *DSU Client*, check *Enable*, press *Add...* and fill in *Server IP Address* and *Server Port*. | In the window of the emulated Wii Remote, the Pi stands in the *Device* list as *DSUClient*. Its sensors go on the tab *Motion Input*. |
| Cemu | Open *Options*, then *Input settings*. Press *+* beside *Controller*, pick *DSUController* under *API* and fill in *IP* and *Port*. | Pick *Controller 1* to *Controller 4* and press *Add*. Then press *Settings* and check *Use motion*. |
| Azahar | Open *Emulation*, then *Configure...*, and under *Controls* go to *Input* and *Motion / Touch...*. Pick *CemuhookUDP* as the *Motion Provider*. Fill in *Server*, with the IPv4 address, and *Port*. | Pick *Pad 1* to *Pad 4*. *Test* tells you whether the Pi answers. |

The buttons still come from the virtual controller on the USB cable. In Dolphin, *Create Mappings for Other Devices*, in the menu beside *Refresh*, lets one Wii Remote take its buttons from there and its motion from the Pi. In Cemu, one emulated controller can have both in its list.

PadForge already turns the axes to the directions that Cemuhook uses, so there is nothing to invert in the emulator.

## Which controllers it sends

A Cemuhook source has four places. The first four virtual controllers fill them, in the order in which you added them. The page numbers controllers by type instead, so the two can differ. If you added an Extended controller first and a Nintendo controller second, the Extended one is the emulator's first, although the page shows it as number 2. When you delete a virtual controller, the later ones move up a place.

A place reads as connected while its virtual controller is on and at least one of the controllers assigned to it is there. Every type of virtual controller sends its motion here, Xbox included.

Which sensors feed a place depends on the type:

- PlayStation, Nintendo, and Extended with a Steam Deck, Steam Controller or SInput preset: the rows **Motion Gyro** and **Motion Accelerometer** on the section **Mappings** decide. PadForge fills them when you assign a controller that has the sensors. A row that you empty sends nothing. What the rows [Motion Pitch, Yaw and Roll](mappings.md#motion-pitch-yaw-and-roll) add from a stick or a button is sent too.
- Every other type has no such rows. The Motion Server then reads the sensors of all controllers assigned to the virtual controller. If several move at once, the strongest movement on each axis counts.

### Raw or tuned

**Motion Passthrough** on the **Gyro** card decides what the emulator gets. **Raw**, the default, is the calibrated motion with nothing else done to it, so the emulator's own sensitivity applies. **Tuned** is the gyro with your sensitivity, smoothing, deadzone, curve and [engage gates](../guides/gyro.md#engage-gates). The accelerometer is not tuned either way. [Gyro](../guides/gyro.md#motion-passthrough) has the details.

## What it sends and what it leaves out

| | |
|---|---|
| Gyro | Three axes, in degrees per second |
| Accelerometer | Three axes, in g |
| How often | With each pass of PadForge's input loop, up to 1,000 times a second |
| Who gets it | Every program that asks, until it has not asked for 5 seconds |
| How many at once | Four emulators that read all four places |
| Buttons, sticks, triggers, touchpad | Not sent. They always read as untouched. |
| Battery | Always full |
| Rumble | Not taken. Rumble comes back over the USB cable. |

## The port

**Motion Server Port** is under **More**, from 1024 to 65535. The default is 26760, which emulators use as well unless you change it. A new port applies about a second after you press Enter, or at once when you click elsewhere. Then the emulator needs the new number too.

## If the emulator gets nothing

- Look at the card. It has to say **Listening on port 26760**, or your own port.
- Check the address in the emulator. 127.0.0.1 is wrong here, and outside Dolphin a name that ends in `.local` can fail. Take the numbers.
- Try the other places. The controller you hold may not be in the first one.
- Turn the controller and watch the **Gyro** card on **Motion & Touch**. If nothing moves there, the Pi gets no motion from it.
- Some routers keep Wi-Fi devices apart from each other, above all on a guest network. Put both on the main network.

## What has been tried

A test program on another computer has read a Pi's Motion Server over the network with the requests that Dolphin sends, all four places and without a damaged packet. The motion in it came from stand-ins for controllers. No emulator has been tried yet.

## Related pages

- [Gyro](../guides/gyro.md): calibration, sensitivity, and motion that goes over the USB cable
- [Mappings](mappings.md#motion-sources): the motion rows and what they take
- [Network](network.md): the Pi's name, its address and everything it answers
- [Controller slots](controller-slots.md): the types of virtual controllers

*Last updated for PadForge Embedded 7.0.0.*
