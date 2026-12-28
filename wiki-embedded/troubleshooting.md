# Troubleshooting

*Find what you see, then do the steps under it in order. The groups follow the way from the card to the game.*

If the page does not open, start with [The page does not open](#the-page-does-not-open). If it opens, one test tells you where to look. Click your virtual controller in the sidebar, open **Mappings** and press a button on your controller.

![Mappings of a virtual PlayStation controller while Cross is held on the real one. The Cross button in the picture and its label are lit in orange](images/troubleshooting-pressed.webp)

- The button lights up in the picture. The Pi does its part, and the fault lies between the Pi and the game. Go to [The computer sees nothing](#the-computer-sees-nothing).
- Nothing lights up. The Pi does not read the controller, or no mapping leads from it to this virtual controller. Go to [Controllers in](#controllers-in).

---

## Writing the card

### Raspberry Pi Imager does not offer PadForge Embedded

Imager lists it only when you open it with the file `padforge-embedded.rpi-imager-manifest` from the [latest release](https://github.com/hifihedgehog/PadForge-Embedded/releases/latest). If a double-click on that file does not open Imager, do this:

1. Start Imager and press **App Options**.
2. Press **Edit** beside **Content Repository**.
3. Choose **Use custom file**, find the file with **Browse** and press **Apply & Restart**.

Imager has to be version 2.0.11 or newer. [Installation](start/installation.md) has every step.

### Imager says "Storage capacity is not large enough"

The card is too small. PadForge Embedded takes a little more than 9 GB, so a card sold as 8 GB does not hold it. Use one of 16 GB or more.

### The Pi does not have the name, the Wi-Fi or the account from Imager

Imager writes these settings only when it was opened with the file above. A card that you wrote from the image `padforge-embedded.img.zst` has none of them. The Pi then opens its setup network, and you [give it your Wi-Fi there](start/first-start.md).

Linux keeps some user names for itself, such as `daemon`, `users` and `video`. An account with one of these is not set up properly. Write the card again with another name.

---

## First start

### The Pi shows no sign of life

1. Look for a light on the Pi. If there is none, the Pi has no power. Try another port on the computer, and then another cable. A computer that is off or asleep may give its ports no power.
2. Pull the cable, take the card out, push it back in until it stops, and connect the cable again.
3. Watch the light. If it repeats the same blinks with a pause of two seconds, the Pi cannot start from this card. [Raspberry Pi's list](https://www.raspberrypi.com/documentation/computers/configuration.html#led-warning-flash-codes) says what each pattern means. Write the card again, or take another one.
4. Wait two minutes. A Raspberry Pi 5, 500 or 500+ with an older bootloader restarts once by itself on the first start.

### There is no Wi-Fi network named PadForge-Setup

The Pi opens this network only while it has no other.

- If you gave Imager your Wi-Fi, or a network cable is in the Pi, the Pi is on your network already. Open `http://NAME.local` with the name you gave it. Without a name from you it is called `padforge-embedded-` and the last four characters of its serial number, and your router's list of devices shows it.
- A Pi that knows a network looks for it for two minutes before it opens its own.
- While no phone is on the setup network, it goes away for a moment every three minutes. Let your phone search again.
- The setup network is on 2.4 GHz. A phone that is set to 5 GHz alone does not see it.
- If you installed PadForge on a system of your own, the setup network needs NetworkManager there.

### The setup page does not open by itself

Open `http://10.42.0.1` in the phone's browser. If that does not open either, turn off the phone's mobile data. The setup network has no internet, and some phones leave such a network without a word.

### The Pi does not join my Wi-Fi

The setup network comes back when the Pi could not join yours. Put the phone back on it, and the page says why. In these lines, Home Wi-Fi stands for the name of your network.

| What you read | What to do |
|---|---|
| *PadForge could not join Home Wi-Fi. Check the password and try again.* | Type the password again. The eye beside it shows what you typed. If it is right, move the Pi closer to the router. |
| *A Wi-Fi password has 8 to 63 characters.* | This one is too short or too long. Look it up on the router. |
| *PadForge reached Home Wi-Fi and got no address from it. Restart the router, or choose another network.* | Do what the line says. |
| *PadForge no longer sees Home Wi-Fi.* | The router is off or too far away. Move the Pi closer, reload the page and try again. If you typed the name yourself, check it too. |
| *PadForge does not see Home Wi-Fi. Check the name and try again.* | You typed the name yourself under **Other Network**. Capital letters count, and so do spaces. |
| *PadForge could not join Home Wi-Fi. Try again.* | Try again. If the network has a password, type it anew. If it fails twice, restart the router and the Pi. |
| *PadForge could not save Home Wi-Fi. Try again.* | The Pi could not store the network on its card. If the line comes back, write another card. |
| *PadForge cannot join this kind of network.* | The Pi takes networks with a WPA password and those without any password. It does not take one that asks for a user name, as schools and offices have them, or an old one with WEP. |
| *PadForge is busy. Try again in a moment.* | It is still joining, or another phone asked first. Wait a minute. |
| *PadForge did not answer. Reload this page.* | Reload the page. If the line comes back, switch the Pi off and on. |

A display at the Pi says the same in its own words. **Wrong Password**, **Network Not Found**, **No Address** and **Could Not Join** each have a line under them that tells you what to do.

### My network is not in the list

The Pi looks for networks when it opens the setup network. The list is as old as that.

1. If your router was off or out of reach at that time, take your phone off the setup network, wait three minutes and join it again. The Pi has a new list by then.
2. If your network hides its name, pick **Other Network** at the end of the list and type the name.
3. If your router has a network on 2.4 GHz and one on 5 GHz, try the one on 2.4 GHz.
4. If the page says *No Wi-Fi networks found. Move the device PadForge runs on closer to your router and restart it.*, do that.

### The setup network shows no access code

This Pi has been in use before. It keeps the code to itself then, because everybody nearby can join the setup network. The page says one of two things:

- *Find the access code in Settings in a browser that is already signed in, or on a display connected to the device PadForge runs on.* If you know the code, pick your network and go on. If you do not, press **Show the Access Code** there and follow [the steps with a controller](#with-a-controller-on-a-cable).
- *After PadForge joins, open http://NAME.local:8088/ on that network. The page there shows the access code.* Pick your network and do that. The line has your Pi's name in place of NAME.

---

## The page

### The page does not open

1. If the card is new, wait two minutes. The first start takes longer than the ones after it.
2. Type the address with `http://` in front, as in `http://NAME.local`. The Pi does not answer at `https://`.
3. Use the Pi's [address in numbers](features/network.md#the-pages-address) in place of the name. Your router's list of devices has it, and a display at the Pi shows it. Some phones and networks do not find names that end in `.local`.
4. Check that your phone or computer is on the same network as the Pi. A guest network keeps devices apart, so do not use one.
5. Look for a Wi-Fi network named `PadForge-Setup-` and four digits. If you see it, the Pi is not on your network. [Give it your Wi-Fi](start/first-start.md) there.
6. Switch the Pi off and on.

The page can also open and not let you in:

| What you read | What to do |
|---|---|
| *This page opens only with its access code. Use the full address, code included.* | Type the eight digits. If you do not have them, go to [I lost the access code](#i-lost-the-access-code). |
| *Open this page at PadForge's address on your network, or at its name ending in .local.* | You opened the Pi under another name, such as one that your router gave it. Open `http://NAME.local` or the address in numbers. |
| *PadForge did not hand over its code. Reload this page.* | Reload the page. If the Pi asks for the code after that, another browser has opened PadForge's page since. Go to [I lost the access code](#i-lost-the-access-code). |
| *Too many tries. Wait a minute.* | Twenty wrong codes came within a minute. Wait a minute and type the right one. A browser that is signed in is not held up. |

### The browser asks for the code again

A sign-in belongs to one browser and one address. The page asks again in these cases:

- You opened another address than before, such as the numbers in place of the name.
- Somebody pressed **New Code**. That signs every other browser out.
- The browser forgot the sign-in, as a private window does when it closes.

Type the code again. It stands in **Settings** under **Access Code** in every browser that is still signed in.

### I lost the access code

Take the first of these that is open to you.

1. A browser that is still signed in. Open **Settings** there. The address under **Access Code** ends in the eight digits.
2. A display at the Pi. Pick **Show the Access Code** on its first page. The code stays for a minute.
3. A controller on a cable, with [the steps below](#with-a-controller-on-a-cable).
4. [SSH](#with-ssh), if you turned it on in Imager.
5. [Writing the card again](start/installation.md#write-the-card). The Pi then makes a new code, and everything you set up is gone.

[Another network, a lost code](guides/moving-and-recovery.md#a-lost-access-code) goes through each of them.

#### With a controller on a cable

1. Plug a controller into one of the Pi's USB-A ports. A controller over Bluetooth does not count here.
2. Open the Pi's address. Press **Show the Access Code** on the page that asks for the code. The page **Set Up Wi-Fi** on the setup network has the same button.
3. The page shows six buttons in a row. They are **View**, four arrows and **Menu**. Press them on the controller from left to right. The arrows are the D-pad or the left stick. **View** and **Menu** are Create and Options on a DualSense, minus and plus on a Nintendo controller, and Select and Start on many others.
4. Each button turns orange once the Pi has heard it. After a wrong one, begin again with **View**.
5. The page has the code now. Write it down and press **Open Page**.

You have two minutes. The page has to stay open that long, so keep your phone's screen on.

| What you see | What to do |
|---|---|
| No button turns orange | Take a controller that worked with PadForge before. One whose buttons have numbers in place of names does not count. Nobody has pressed the six buttons on a real Pi yet, so go on with the next way if no controller helps. |
| *Find the access code in Settings in a browser that is already signed in, or on a display connected to the device PadForge runs on.* | A display at the Pi is on. Pick **Show the Access Code** there, or unplug the display. |
| *The engine is stopped, so no controller works. Open PadForge in a browser and start it there.* | **Show the Access Code** starts a stopped engine. If this line comes all the same, load the page again and press the button once more. If that does not help, switch the Pi off and on. |
| *PadForge is busy. Try again in a moment.* | Too many browsers ask at once. Close the page in the others, wait ten seconds and press the button again. |

#### With SSH

Log in to the Pi and type this:

```
sudo cat /var/lib/padforge-embedded/box.json
```

The code stands after `"Code"`. The same file holds the key that keeps browsers signed in, so give the line to nobody.

### The page says Offline

**Offline** at the foot of the sidebar means that this browser has lost the Pi. Your controllers go on working, since the Pi needs no page for them. The page connects by itself as soon as the Pi answers. If it does not, see whether this phone or computer is still on the same network as the Pi. If it is, go to [The Wi-Fi stops](#the-wi-fi-stops).

### My last change is gone

A change is on the card half a minute later at most. If the Pi loses its power before that, it starts with the older settings. Wait half a minute after your last change before you pull the cable or shut the computer down.

---

## Controllers in

### The controller does not show up on the page

1. Plug it into one of the Pi's USB-A ports. The USB-C port belongs to your computer.
2. Wait a few seconds, and look at the end of the list on **Devices**. A controller that you hid is under **Hidden**, and one that is off or away is under **Not Connected**.
3. Look at the foot of the sidebar. If it says **Stopped**, PadForge reads no controllers. Open **Home** and click the large flame at the top.
4. Try another cable. Some cables only charge.
5. If the controller works alone and goes away when you plug in a second one, the Pi's ports give too little power for both. Use a USB hub with a power supply of its own.
6. See whether [the Pi reads this controller](devices/supported.md).

### A Bluetooth controller does not pair or connect

The page tells you how far it got. In these lines, Wireless Controller stands for the name of yours.

| What you read | What to do |
|---|---|
| *No controllers found yet. Make sure the controller is in pairing mode.* | Each controller has its own buttons for that. [Pair over Bluetooth](guides/bluetooth.md#what-to-press) lists them. |
| *Wireless Controller did not pair. Put it in pairing mode again and press Pair.* | Do that, and hold the controller closer. |
| *Paired Wireless Controller, but it did not connect. Turn it off and on again to connect it.* | Do that. |
| *No Bluetooth radio found. Connect a Bluetooth adapter and try again.* | The Pi's Bluetooth does not answer. Switch the Pi off and on. |
| *This device cannot connect a DualShock 3 over Bluetooth yet. The controller works on its USB cable.* | Leave it on the cable. |
| *This device cannot connect a PlayStation Move or Navigation controller over Bluetooth yet.* | A Navigation controller works on its USB cable. The Pi does not read a Move controller at all. |
| A question for a PIN or a code | Answer it within a minute. Many controllers use the PIN 0000. |

A Wii Remote pairs, and its connection has not held on a Pi so far. Use a [Mayflash DolphinBar](devices/wii-controllers.md#mayflash-dolphinbar) in one of the Pi's USB-A ports and set it to mode 4. It does the Bluetooth part itself, so its remotes need no pairing on the page.

A controller that you pair with something else, such as your phone, no longer calls the Pi. Press **Remove** at its name under **Paired Controllers**, and pair it again.

### The virtual controller does not follow the real one

1. Open **Devices** and click the real controller. Press a button and watch **Test Inputs**. If nothing moves there, unplug the controller and plug it in again.
2. Look at **Used By** on the same page. Your virtual controller has to be lit there. Click it if it is not.
3. Open the virtual controller and go to **Mappings**. A control without a source does nothing. **Map All** takes you through all of them, one after the other.

[Button and Axis Mappings](features/mappings.md) has the rest.

### The buttons have numbers in place of names

PadForge has no layout for this model. Click the controller on **Devices** and look at the card **SDL Mapping**. It says *A joystick. SDL has no mapping for it.*

1. Open **Settings** and find **Controller Database**. Press **Update Now**. The list that comes may know your controller. One that is already assigned to a virtual controller stays as it is.
2. If the numbers are still there, go back to the card and press **Find a Mapping…**. The rows for your controller stand at the top. If there are none, search for the controller that yours is a copy of. Pick a row and press **Apply**.
3. If no list knows it, press **Guess a Layout**. Then press each button and compare it with **Test Inputs**.

[Controller Database](features/controller-database.md) has the steps for each. You can also leave the numbers and map the controller by hand.

---

## The computer sees nothing

### The computer does not see the controller

The computer gets a controller only from a virtual controller on the page. Open **Home** first and read the word at the top right of its card.

| The card says | What to do |
|---|---|
| There is no card | [Make a virtual controller](start/first-controller.md). |
| **Forging** | The Pi presents this controller. Go on with the cable, below. |
| **Awaiting devices** | The real controller behind it is off or unplugged. The virtual one comes back with it. |
| **Cold** | No real controller is assigned to it. Click the card and then **Add Device**. |
| **Disabled** | It is turned off. Click the word to turn it on. |
| **Engine stopped** | Click the large flame at the top of **Home**. |
| **Virtual controller failed** | Click the card and read the line at the top of the controller's page. If it says that the controller cannot share the USB cable, go to [A second controller does not appear](#a-second-controller-does-not-appear). With no such line, turn the controller off and on. |

When the card says **Forging**, see what Windows has. Press the Windows key and R together, type `joy.cpl` and press Enter. If the controller is in that list, the fault is in the game, and [the next part](#the-computer-has-the-controller-and-the-game-does-not-react) goes on from there. If the list is empty:

1. Check that the cable goes from the Pi's USB-C port to the computer itself.
2. Try another cable. One that only charges runs the Pi, so the page works, and carries no controller.
3. Try another port on the computer. The Pi starts again when you do that, because the port is also its power.
4. If you installed PadForge on a system of your own, restart the Pi once. Only then does its USB-C port change sides.

### The computer has the controller, and the game does not react

1. Restart the game. Some games look for controllers only when they start.
2. Press a button on the controller. Windows shows an Xbox controller as untouched until something on it changes. A Nintendo controller stays still in Windows' list all the time, because it waits for a program that knows it, such as Steam.
3. Pick **Xbox** as the type of the virtual controller. Some games read no other.
4. In Steam, look at the game's properties under Controller. Steam Input can take the controller over and hand the game another one.

### A second controller does not appear

What shares the cable has limits, and the page names them at the top of the controller's page. The line begins with *This controller cannot share the USB cable with the others.* and ends in one of three ways:

| The line ends with | What to do |
|---|---|
| *It can once it is set to DualSense (PS5).* | Pick that preset for this controller. If **PlayStation** stands before the preset, change the type first. |
| *It can once Virtual Controller 1 is set to PlayStation, DualShock 4 v2 (CUH-ZCT2).* | Pick that type and that preset for the other controller. |
| *Turn one of them off to use it.* | No single change helps. Change each Xbox controller to **PlayStation**. With four PlayStation controllers or more, pick the preset DualSense (PS5) for all of them. With seven on the cable, one has to go. |

The names in the line are those of your controllers. The preset is the one that the other controllers have when that one fits, and otherwise the nearest that does. The controller comes by itself once there is room. An Xbox controller has the cable to itself, so nothing goes beside it. [Several controllers on one cable](guides/several-controllers.md) has all the rules.

### All controllers drop out for a moment

This happens each time a virtual controller joins the cable or leaves it, because the computer then reads the whole cable anew. Set all of them up before you start a game.

- The keyboard and the mouse that macros type with join a few seconds later than the controllers and cause it too.
- A virtual controller leaves when the real one behind it has been off for a minute, for example with an empty battery. It joins again when the real one is back. To keep it on the cable all the time, set **Inactivity Timeout** to 0. It is in **Settings** under **Input**.

---

## Wrong or slow input

### The buttons come out wrong

The controller's own layout and the one that PadForge has for it do not agree.

1. Open **Devices**, click the controller and press each button once. **Test Inputs** shows what the Pi reads.
2. If a button has the wrong name there, find another layout with **Find a Mapping…** on the card **SDL Mapping**. [Controller Database](features/controller-database.md#find-a-mapping-and-guess-a-layout) shows how.
3. If the names are right there, open the virtual controller, go to **Mappings** and record the wrong controls again.
4. If no layout fits, click the controller on **Devices**, open **Details** and turn on **Force Raw Joystick Mode (Bypass Gamepad Remapping)**. PadForge then takes [the controller's own numbers](features/devices.md#force-raw-joystick-mode), and you map each control yourself.

A controller with a switch for its mode, such as X and D, reports different buttons in each. Leave the switch where it was when you mapped.

### A virtual wheel has wrong pedals after the update

Version 7.1.0 gives the virtual wheels and flight sticks the axes of the real ones. With **Customize** turned off, one that you set up with 7.0.0 can need a step from you:

- The game finds no pedal, or another one. Assign the pedals again in the game. Nine wheels have them in another place now: the Logitech G920, G923 (Xbox) and G PRO (Xbox), and the Thrustmaster T300RS (PS3 Normal Mode), T500 RS, TS-PC Racer, TS-XW, TX and T80. On the G PRO only the clutch moved. On the T80 the steering moved too, so assign it again as well.
- A pedal or a throttle runs backward, or a stick of the Nintendo Switch 2 Pro Controller does. The virtual controller keeps the direction that it had in 7.0.0. Pick another preset and then its own again. Then turn off an **Invert** that you turned on for it.
- A pedal of the Logitech Formula Vibration Feedback Wheel does nothing. Delete this virtual controller and add it again.

A gamepad that you assigned to a virtual wheel in 7.0.0 accelerates with its left trigger. Take it off that virtual controller under **Used By** on the Devices page and assign it again. Then the right trigger is the accelerator.

### A stick drifts

1. Put the controller down and take your hands off its sticks.
2. Open the virtual controller, go to **Sticks & Triggers** and press **Calibrate Center**.
3. If the stick still moves by itself, raise **Deadzone** by 1% at a time until it stops.

[Stick Deadzones](features/stick-deadzones.md#stop-a-stick-that-drifts) explains the numbers beside it.

### Each press counts twice

Two controllers reach the game.

- The real controller is also connected to the computer. Unplug it there, or remove its pairing, and leave it to the Pi alone.
- The controller goes to the same computer over the cable and over Remote Link. Use one of the two.
- One real controller works two virtual ones. On **Devices**, both are lit beside **Used By**. Click the one that it should not work.
- Steam Input makes a controller of its own beside the Pi's. Turn it off for this game.

### Two directions held together cancel out

Open the virtual controller, go to **Mappings** and look at the card **SOCD** under the picture. **Neutral** sends neither direction. **Off** is the default, and then the Pi sends both and the game decides. **Last Wins (Snap Tap)** sends the one that you pressed last. [Button and Axis Mappings](features/mappings.md#socd-cleaning) has every choice.

### A macro does nothing

1. Open the virtual controller, go to **Macros & Menus** and pick the macro. **Enabled** has to be on.
2. Check that its trigger belongs to a real controller that this virtual controller uses.
3. If the macro belongs to a shift layer, it runs only while that layer is on.
4. If it types or moves the pointer, go to [Keys, text or the mouse do nothing](#keys-text-or-the-mouse-do-nothing).

[Macros](guides/macros.md) explains each way of firing.

### A shift layer does not come on, or stays on

A layer that you hold is on while you hold its button. One that toggles stays on until you press the button again. [Shift Layers](guides/shift-layers.md) shows where to change that and how to see which layer is on.

### Keys, text or the mouse do nothing

The keyboard and the mouse that macros type with take room on the USB cable. If there is none, the page says so above the macro:

| What you read | What to do |
|---|---|
| *An Xbox virtual controller keeps keys, text and mouse input from the computer. Pick a PlayStation or Nintendo controller type to send them.* | Do what the line says. An Xbox controller has the cable to itself. |
| *The virtual controllers leave no room for keys, text and mouse input.* and a second sentence | Do what the second sentence says. It names a preset that makes room, or tells you to turn a controller off. |

### The wrong letters arrive

Open **Settings** and find **Keyboard Layout** under **Input**. Pick the layout that your computer uses. A character that the layout has no key for is left out.

### The Pi is slow at times

The computer's port may give the Pi too little power. Below 4.63 volts the Pi gets slower until the voltage is back. On a Raspberry Pi 4 Model B the red light goes off or flickers then. The page has no warning for it. If you turned SSH on in Imager, this shows each time it happened since the Pi started:

```
sudo journalctl -k | grep -i undervoltage
```

1. Use a USB-C port of the computer, the strongest one that it has. Then try another cable.
2. Unplug what you do not need from the Pi. It all draws from the same port.
3. Put a USB hub with a power supply of its own between the Pi and its controllers.

[Raspberry Pi Boards](devices/raspberry-pi.md#one-cable-for-power-and-controllers) says what each port gives and what each board takes.

Do not connect a second power supply to the Pi while the cable goes to a computer. Nobody has tried that, and its current could run back into the computer's port.

### The Pi starts again by itself

- The computer cut the power of its port. Some do that when they shut down, sleep or wake up.
- The Pi's Wi-Fi had stopped, and PadForge restarted the Pi. [The Wi-Fi stops](#the-wi-fi-stops) says when it does that.
- An update was installed. PadForge starts again then, and the controllers leave the computer for a moment.

---

## Rumble and lights

### The controller does not rumble

Open the virtual controller, go to **Rumble & Haptics** and press **Test Rumble**.

- The controller shakes. The Pi does its part, and the game sends nothing. Look for a vibration switch in the game's settings. Some games send rumble to an Xbox controller alone, so try **Xbox** as the type of the virtual controller.
- It does not shake. Look at **Overall Gain** and, under **More**, at **Left Motor** and **Right Motor**. At 0% the controller stays still. Some controllers rumble on one kind of connection alone or not at all, as [Supported Devices](devices/supported.md) says.

### The lights do not do what I set

The lights are under **Lights & Sound** on the controller's page, on the card **Lighting**.

- A game that sends colors wins as long as it sends them. After its last color your own lighting comes back, in most modes within 15 seconds. In the mode **Player Number (Default)** you pick that time with **Keep the Game's Color**, and the card says *Games take over whenever they write lighting.*
- To keep games out of the lights of a real DualSense or DualShock 4, take a preset without DualSense in its name, such as **DualShock 4 v2 (CUH-ZCT2)**.
- A keyboard, a mouse or a Flydigi Apex keeps its own lights until you turn on **Control This Device's Lighting** at the foot of the card.

[Lighting](features/lighting.md#priority-chain) has the whole order.

---

## Sound

### The controller plays nothing from the computer

The Pi hears the computer only through a virtual PlayStation controller that has a sound card.

1. Look at the preset of the virtual controller. **DualSense (PS5): Full**, **DualSense Edge (PS5): Full** and **DualShock 4 v2 (CUH-ZCT2): Full** have the sound card.
2. On the computer, pick the controller as the sound output. It is in the list like a pair of speakers.
3. A real DualSense or DualShock 4 on that virtual controller plays the sound now, with no switch to turn on.
4. For any other controller, open the virtual controller, go to **Lights & Sound** and turn on **Mirror System Audio to the Controller Speaker** on the card **Audio**.

If the card says *PadForge has no path to a speaker on the selected device over this connection.*, the Pi cannot reach a speaker in the controller you hold. [Controller Audio](features/controller-audio.md#when-the-card-shows) lists which controllers play what, on a cable and over Bluetooth.

### Audio Rumble and the lights that follow sound do nothing

They hear what the computer plays to the virtual PlayStation controller, and nothing else. Give it a preset with a sound card and pick it as the computer's sound output, as in the steps above.

### Bass shakers stay silent

1. Open the virtual controller, go to **Rumble & Haptics** and turn on **Route Rumble to an Audio Output** on the card **Bass Shakers**.
2. Open **More** and pick your sound adapter by its name under **Output Device**. `vc4-hdmi-0` and `vc4-hdmi-1` are the Pi's HDMI ports. They play only with a display on them.
3. If the card says *The selected output device is unavailable. Audio stays off until it returns.*, plug the adapter in again. *This device has no sound output. Connect a display with speakers or a USB sound adapter.* means that the Pi finds none at all.
4. Press **Frequency Sweep**. If it plays and a game does not, press **Test Rumble** as in [The controller does not rumble](#the-controller-does-not-rumble).

[Bass Shakers](features/bass-shakers.md) explains the rest of the card.

---

## Remote Play and the display

### Nothing shows on the display at the Pi

1. Press a button on a controller of the Pi. The pages go black after ten minutes without a press. While something else has the controllers they go black after one minute, and then you hold **View** and **Menu** for a second.
2. On the page, open **Extras** and then **Remote Play**. Turn on **Use a Display** if it is off. It starts out off on a system with a desktop.
3. Read the line beside that switch. It names the display that is on, with its size and its rate.
    - *No display is connected.* Try another cable and the Pi's other HDMI port.
    - *A desktop or another program is using the display. PadForge takes it when that program ends.* You run PadForge on a system with a desktop. [The Display](features/the-display.md#leave-the-display-to-something-else) says how to end it.
4. If a new resolution left the display dark, wait 15 seconds. The old one comes back by itself unless you picked **Keep It**.

### The edges of the picture are cut off

Open **Settings** on the display and then **Screen Edges**. Move the two corners in until you see all of the lines.

### The controller does not move the pages on the display

Something else has the controllers: the computer on the USB cable, a browser that has the page open, a PC over Remote Link, or an emulator. Hold **View** and **Menu** for a second to take them.

If that changes nothing, look at the controller on **Devices**. One whose buttons have numbers in place of names does not move the pages. One that connected to the Pi without pairing moves them only after you have given it to a virtual controller. [The Display](features/the-display.md) has the rule for who has the controllers.

### My PC is not in the list, or Watch is dimmed

Open **Extras** and then **Remote Play**. Read the line at the top, and then the one under your PC's name.

| What you read | What to do |
|---|---|
| *No PC is paired yet.* | Pair the PC with the Pi on the **Remote Link** page. |
| *Remote Link is off, so no PC can be reached.* | Turn on Remote Link under **Extras**. |
| *Remote Link is turned on, but it is not running. The Remote Link page says why.* | Open that page. The line under the switch at the top has the reason. If it asks for your Remote Link password, turn the switch off and on again and type the password in the window that opens. |
| *The engine is stopped, so no PC can be reached. Start it on the Home page.* | Click the large flame at the top of **Home**. |
| *No paired PC can be watched right now.* | The line under the PC's name says why. It is one of the next two. |
| **Not connected**, and at the dimmed button *This PC is not connected. Start PadForge there and check that Remote Link is on.* | Do that on the PC. |
| *Connected, but it needs PadForge 7 with Remote Play on.* | Update PadForge on the PC, and turn on Remote Play there under **Extras**. |

### The screen of my PC does not come

The display says why, and so does the picture's page in a browser. Gaming PC stands for the name of yours. These are the common ones, and [Remote Play](features/remote-play.md#what-the-messages-mean) has them all.

| What you read | What it means, and what to do |
|---|---|
| **Allow It on Gaming PC** | A card on the PC asks whether to show its screen. Press **Allow** there. |
| **No Answer Yet** | The PC does not answer. The Pi keeps trying. See whether the PC is on and PadForge runs there. |
| **No Answer** | Nobody pressed a button on the card. Pick **Ask Again**. |
| **Not Allowed** | Somebody pressed **Don't Allow**, or the PC blocks this Pi. Open **Extras** and then **Remote Play** in PadForge on the PC, and change it under **Devices**. |
| **Not Yet** | The PC takes no new request for a while. Pick **Ask Again** when its time is over. |
| **Remote Play Is Off** | Turn it on in PadForge on the PC, under **Extras**. |
| **Remote Play Is Paused** | Somebody paused it on the PC. The line below says when it is back. |
| **PadForge 7 Is Needed** | The PC has an older PadForge. Update it there. |
| **No Direct Connection** | The PC can only be reached through a relay, which is too slow for a picture. Put both on the same network. |
| **Waiting for Windows** | The PC shows a security prompt or its lock screen, and Windows keeps those private. The picture comes back afterward. |
| **Four Devices Are Watching** | The PC shows its screen to four devices at most. Stop one of them. |
| **No Display** | The PC has no display attached. |
| **No Picture** | Read the line under it, and the list below. |

**No Picture** has more than one cause:

- *Its firewall may hold it back, or this device is on another network.* Let PadForge through the PC's firewall, and put both on the same network.
- *If it has an N edition of Windows, install the Media Feature Pack there.* Do that on the PC.
- *This device takes only HEVC video, and Gaming PC could not encode it.* The Pi is a Raspberry Pi 5, 500 or 500+, and the PC's graphics card cannot encode HEVC. [Watch in a browser](guides/play-in-a-browser.md) instead.
- *The video decoder of this device failed again and again.* Switch the Pi off and on.

### The picture is there, and the controller does nothing in the game

Open **Devices** in PadForge on the PC and click the controller. It needs a virtual controller under **Used By**. PadForge 7 makes one by itself when you start to watch, but not in these cases:

- A computer on the Pi's USB cable has the controllers. If the game runs on another PC, pick the virtual controller yourself.
- **Automatic Virtual Controller** is off on the PC. It is under **Extras**, **Remote Play**, **More**.
- You took the controller off its virtual controller while you were watching. Stop the picture and start it again.
- The controller came to the Pi without pairing, as a Switch 2 controller does. It needs [two steps once](features/remote-play.md#when-no-controller-is-added).

### The picture stutters or comes late

1. Hold **View** and **Menu** for a second and set **Quality** to **Least Delay**.
2. Connect the PC, the Pi or both to the router with a network cable. A picture over Wi-Fi has to pass every wall twice when both are on it.
3. Turn on the game mode of the television.

---

## Network

### The Wi-Fi stops

The page says **Offline** in every browser, and your controllers go on working. The Pi's Wi-Fi chip can stop answering under heavy use.

PadForge restarts the Pi by itself then. It waits until the Pi has run for at least half an hour and nobody has used it for 15 minutes. It does not do so while a network cable is plugged in. To get the page back at once, finish your game and switch the Pi off and on. Nothing less brings the chip back.

If your router was off, the Pi has nothing wrong with it. It opens its setup network after two minutes and goes back to your Wi-Fi when that returns.

### I have a new router or a new password

The Pi cannot join with what it knows. Give it three minutes, look for `PadForge-Setup-` and four digits on your phone, and pick your network there. [Another network, a lost code](guides/moving-and-recovery.md) has the steps, also for a Pi that you carry to another place.

### A phone does not reach the Web Controller

1. Open **Extras** and turn on **Web Controller**. It runs only while the engine runs.
2. Type the address as it stands on that page, with `https://` and the port. The browser warns about the certificate the first time. Go on past the warning.
3. Put the phone on the same network as the Pi. On the setup network the Web Controller answers only if you gave that network a password.

[Phone as a controller](guides/web-controller.md#network-requirements) has the rest.

### Remote Link does not find the other PadForge

**Remote Link** has to be on under **Extras** on both sides, and the list shows only what is on the same network. A guest network counts as another one.

1. Both are on the same network, and the page still says *No unpaired devices nearby.* Let PadForge through the firewall of the PC. If that does not help, open **More**, type the PC's address into **Connect by Address** and press **Pair / Connect**.
2. They are on different networks. Each side then needs the code of the other one. [Remote Link](guides/remote-link.md#over-the-internet) has the steps.

---

## Updates

### The page cannot check for an update or install it

| What you read | What to do |
|---|---|
| *GitHub is limiting requests from this network. Try again later.* | Wait an hour. Your settings and your controllers do not need the update. |
| *Could not check for updates:* and a reason | See whether the Pi's network has internet, and press **Check Now** again. |
| *The download did not match the checksum GitHub published for it, so PadForge did not install it.* | The file was damaged on its way. Install it again. |
| *PadForge could not install the update:* and a reason, or *The update to PadForge 7.1.0 did not finish installing.* | The version you have goes on running. *This device’s storage is full.* means that the card has no room for the update. With any other reason, try again. If it fails again, [tell us](#tell-us-about-a-fault) with the message. |
| *The newest version has no build for this device's processor yet.* | Wait for the next version. |

[Updates](features/updates.md#messages) has all of the messages.

### The page does not come back after an update

The card **Updates** says *Installing the update. PadForge restarts when it is done, and then this page comes back by itself.* That takes about a minute, and longer when newer parts of Debian come along. Your computer has no controller for part of that time.

1. Give it ten minutes, and reload the page in your browser.
2. Switch the Pi off and on, and leave it on for a few minutes. An installation that the power cut short begins again by itself.
3. If you can log in over SSH, run [the installer](start/installation.md) of the same release by hand. Your settings stay. What the last install did is in `/var/lib/padforge-embedded-update/last-install.log`, which you read with `sudo`.
4. Without SSH, [write the card again](start/installation.md). Everything you set up is gone then.

---

## Tell us about a fault

Our repository opens for questions and reports on January 18, 2027. Record the fault now if you have one, press **Save…** in the review, and keep the file until then.

1. Open **Settings**, then **Data & Privacy**, and press **Start Recording** beside **Record a Problem**.
2. Make the fault happen, and stop the recording. PadForge shows you what is in it. [Problem Recorder](features/problem-recorder.md) says how private values are taken out.
3. Press **Save and Post**. It downloads the file, copies a summary and opens the page for a [new question](https://github.com/hifihedgehog/PadForge-Embedded/discussions/new?category=q-a). Paste the summary there and drop the file on it.
4. If the answer is that something is broken, open a [bug report](https://github.com/hifihedgehog/PadForge-Embedded/issues/new/choose) with the link to your question and the recording. A report without them is closed.

Tell us which Raspberry Pi you have, which controller, what is at the other end of the USB cable, and which type of virtual controller you picked.

If the page does not open at all, there is no recording. The Pi's own log helps then. If you turned SSH on in Imager, type these two lines, one after the other, in a terminal on your computer, with your account on the Pi for USER and the Pi's name for NAME:

```
ssh -t USER@NAME.local "sudo journalctl -b -u padforge-embedded > padforge.log"
scp USER@NAME.local:padforge.log .
```

The file is now in the folder that the terminal was in. Read it before you send it. It can hold the Pi's name, the public address of your network and the phrases that voice macros heard.

---

## Related pages

- [FAQ](faq.md): short answers before and after you buy the parts.
- [First Start](start/first-start.md): the setup network and the access code.
- [Network](features/network.md): the page's address and the open ports.
- [Logs and Diagnostics](reference/logs-and-diagnostics.md): every log that the Pi keeps.

---

*Last updated for PadForge Embedded 7.1.0.*
