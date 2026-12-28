# Devices {devices}

## Known by name
PadForge knows {devices} devices by name: pads, wheels, pedals, flight sticks, throttles, arcade sticks, light guns, train controllers, keyboards, mice and more. {gamepads} gamepads come from SDL’s own list and {community-pads} more from the community’s SDL_GameControllerDB. [The whole list](/docs/devices/supported/) names each one.

## Unknown hardware
If Windows sees it, you can map it. Force Raw Joystick Mode shows every raw button and axis of a gamepad nobody knows yet. Submit Device Mapping, under the device’s Details, fills in a GitHub issue for it, and a mapping that is merged ships to everybody with the next release.

## Controllers Windows cannot read
Bluetooth LE pads, the iCade, serial I-Force wheels with force feedback, DJI RC remotes, clone Xbox 360 receivers, the Ring-Con, light guns, train controllers and arcade I/O boards. PadForge reads them itself.

## Wii controllers
Pair a Wii Remote without leaving PadForge: click Pair, press the red SYNC button, and the controller comes back on any button press. Hold 1 and 2 instead for a pairing that ends with the session. The bare remote, the Nunchuk, the Classic Controller and the Wii U Pro Controller map as pads, with their accelerometer and Motion Plus gyro. The IR camera drives a pointer, and a Balance Board reports weight and lean.

## DualShock 3
Plug it in and PadForge binds it by itself, or pair it over Bluetooth on the Devices page, which installs the signed BthPS3 driver only then. You get the sixaxis motion, ten pressure-sensitive buttons, analog L2 and R2, rumble, the player light and the battery. No DsHidMini, no ScpToolkit. Remove the controller and PadForge cleans up its pairing.

## PlayStation Move and Navigation
Both report over Bluetooth, and the wand of the PS4 days over USB as well. The wand brings a gyroscope, an accelerometer, an analog trigger and its lit sphere, the Navigation controller a stick, a D-pad and its buttons. Motion needs the wand’s own calibration, which PadForge reads once from a USB dock. No camera follows it, so there is rotation and never position.

## Analog keyboards
Hall effect and analog keyboards report how far each key is pressed, as a device row of their own: more than 370 models from 101 brands, Wooting, Razer, Keychron and NuPhy among them. Each key is a source at its depth for a trigger, a stick or a button. Windows keeps getting your typing.

## SpaceMouse
The 3Dconnexion puck is a six-axis controller here: three ways to push and three ways to turn, all at once, and its buttons. Games pass over this kind of device, so PadForge reads it directly.

## Flydigi pads
An Apex 4 in DInput mode, an Apex 5 or an Apex 6 Pro gets adaptive trigger effects and impulse triggers, its own lights, and a picture or a GIF on its screen by cable. The Apex 6 Pro also plays a DualSense’s haptic track on its grips. The Direwolf 3 and 4 bring their motion and both back paddles. No Flydigi pad has run against PadForge yet, and the plain Apex 6 is refused.

## SInput pads
Hand Held Legend’s SInput, both ways. An SInput pad arrives with its buttons, sticks, triggers, motion, touchpads, battery and rumble, and its haptics play PadForge’s sounds. An Extended virtual controller can be an SInput Gamepad. No SInput pad has run against PadForge yet.

## Novint Falcon
Its handle is a stick, its grip has four buttons, and a game’s rumble and force feedback push the handle about a thousand times a second. The Joystick feel centers itself and the Aim feel moves like a mouse. Not yet run on a Falcon.

## Bliss-Box adapters
Each port names the console controller in it and maps it the way SDL maps that console’s pad. DualShock 2 pressure, rumble, pictures on a Dreamcast VMU, and backup and restore of an N64 Controller Pak.

## Handheld buttons
The extra buttons of a handheld PC, which Windows hides, are learned by pressing them. No list of models is needed.

## Without PadForge’s own driver package
A DualShock 3 and the controllers read through WinUSB get a driver package PadForge signs on the PC. A PC that refuses it, such as an ARM64 Surface with Memory integrity on, uses Windows’ own WinUSB driver for them. A DualShock 3 has run that way on a Surface Pro.

# Remote Play {remote-play}

## Your PC in a browser
Remote Play shows your PC’s screen on a phone, a tablet or another computer, plays its sound there and sends back what you press. The game itself runs on the PC. It is an extra that you turn on, and up to four devices can watch at once, each with its own quality, display, sound and pointer size.

## What it needs
PadForge open on the PC with its engine running, and a browser on the device: Safari from 15.4, Chrome or Edge from 87, Firefox from 132. An N edition of Windows also needs Microsoft’s Media Feature Pack. Both devices are on one network, or in one ZeroTier network away from home.

## Who may watch
Scan the QR code and press Allow on the PC. Nobody sees anything before that, and no answer within a minute is a no. The PC remembers a device if you want: Always Allow, Ask Every Time or Never Allow. While somebody watches, a mark in the title bar, a dot on the tray icon and a note over the game say so.

## The controls
A standard pad lies over the picture, or one you built yourself. A controller connected to the phone plays too, and PadForge gives each device that plays an Xbox Series X|S controller on the PC. Where you allow it, a finger works as on a touchscreen or a touchpad, two fingers zoom up to five times, and the phone’s keyboard types on the PC under a row of keys from Esc to F12.

## Picture
Least Delay goes up to 720p at 120 pictures a second, Balanced up to 1080p at 60, and Best Picture up to the display’s own size at 120. The video is HEVC where the PC’s graphics card encodes it and the device decodes it in hardware, and H.264 everywhere else. Without such a card the processor encodes 720p at 60, or 1080p at 30. PadForge sends less when the device or the network cannot keep up.

## Sound
The device plays the PC’s default output. The PC’s own speakers play along unless Mute This PC While Streaming is on.

## Privacy
Picture, sound and input go straight between the two devices, encrypted. At home no server on the internet takes part. Away from home ZeroTier carries them, and where it finds no direct way its servers pass them on without being able to read them. An address that starts with http:// is the exception: what you press is not encrypted there.

## One PC from another
Press Watch beside a PC that is paired in Remote Link, and its screen and sound come up in a window. Click the picture to use your keyboard and mouse over there, Alt+Tab and the Windows key included. Ctrl+Alt+Shift+Z gives them back, and F11 is full screen. The controllers your PC shares play over there too. It takes a direct connection, because a relay does not carry the picture.

## Where it stops
Windows keeps its security prompts and the lock screen private, so the picture stands still and somebody answers at the PC. Films from many streaming services are black. Touches, clicks and keys go to Windows and not into your mappings. A browser on an iPhone or iPad cannot rumble a controller.

## Tried so far
On an iPhone at home and over ZeroTier, from one Windows 11 laptop with an NVIDIA card. Nobody has tried AMD, Intel or Qualcomm graphics, Windows 10, Windows on ARM, an Android device or a second PC yet.

# Mapping {mapping}

## Many sources, one control
One row reads any number of inputs on any number of devices: pedals, a wheel and a throttle on one virtual stick. Six combine modes, Stick Trim, and a formula editor you drag together. Chords reach across devices, so a button on the wheel and one on the shifter trigger one press. Primary Mode sets how a source behaves: Direct, Incremental, Ramp, Toggle, Rapid Trigger or Invert On Hold.

## Shift layers
Caps Lock for your controller. Each virtual controller can carry more mapping tables that turn on with a button, a chord or an axis: Hold, Toggle, Latch, Cycle, Sticky or No Button. Cycle walks through the layers you choose, with a Previous button that can sit on another device. Each layer has its color, its icon and its own time on the screen.

## Starter profiles
Thirteen profiles that work on whatever pad you plug in: Desktop, WASD and Mouse, Point and Click, Strategy, Isometric RPG, Twin-Stick, Media Remote, Hotbar, Fighting Games, Emulation, Racing, Space Sim and Gyro Aim. They never name hardware, so one profile drives a DualSense, an Xbox pad and a Switch Pro Controller alike. Hotbar puts thirty-two abilities behind two triggers, and Fighting Games cleans opposing directions by tournament rules.

## Profiles that switch by themselves
PadForge watches which program is in front and loads the profile that belongs to it. A note on the screen confirms it. A launcher or a script can switch profiles too.

## Import from reWASD, DS4Windows and DSX
Open a file of theirs and every binding is listed first, Clean, Partial or Skipped with its reason. Shift layers, multi-press macros, turbo, toggles, radial menus, gyro and touchpad modes, lightbar colors and adaptive trigger effects come across. Programs a profile would run are named before you accept it.

## Steam’s community layouts
Browse the layouts of the Steam Workshop and turn the one you pick into a PadForge profile, with its layers and macros. It connects without an account, and a report shows what came across as it was and what is close. Off until you enable it in Settings.

## Rapid Trigger and Toggle
Rapid Trigger presses and releases on movement instead of at one fixed point, on any input with depth: analog keys, triggers, sticks, MIDI controls. Toggle latches a button, so one press holds it and the next lets go.

## Stick-assisted triggers
Some pads have a trigger that is only on or off. With Stick Trim a stick ramps the pull while you hold it, so a bumper and a nudge of the stick read as half a squeeze. Each mapping has its own deadzone, its rate, and whether the pull resets on release.

## Opposing directions
Left and right at once, resolved your way: the newest press wins, the first one stays, or both cancel to center. For every key of a Keyboard + Mouse controller and for the buttons of any other.

## Six deadzone shapes
Scaled Radial, Radial, Axial, Hybrid, Sloped Scaled Axial and Sloped Axial. Anti-deadzone for each axis, and response curves with as many points as you want to drag.

## Mouse gestures
Hold a mouse button and flick: up, down, left, right, or a plain click while it is held. Five bindings on one button, each for a layer, a macro or a virtual button.

## Mouse Travel
Mouse movement as a position, the way a wheel holds one, up to full lock after the distance you set. The mouse steers always or while a button is held, then the wheel returns to center or stays. A macro centers every such wheel.

## Media keys
Play, mute, volume and track keys of a keyboard, a media remote or a headset are a device of their own, mapped like any button.

## A game’s own data
Speed, RPM, throttle, brake, clutch, handbrake, steering and gear from Forza, F1, the Codemasters rally games, EA SPORTS WRC, BeamNG.drive, Live for Speed, Project CARS 2, Automobilista 2, the truck simulators, Assetto Corsa and Assetto Corsa Competizione. Map them, start a macro at a mark, or feel the limiter in the triggers. Custom Formats reads a game PadForge does not know, and every packet can go on to SimHub.

## Consume Mapped Inputs
Keeps what you mapped away from other programs: keys, mouse buttons, the wheel by direction and the mouse’s movement by axis. A game that reads the mouse through Raw Input still gets it.

## A keyboard or mouse for PadForge alone
Use Only in PadForge takes a USB keyboard or mouse away from Windows, so its keys reach only your mappings and macros. A precision touchpad works the same way while PadForge runs. You confirm it within 15 seconds or it goes back, and one click returns it later.

# Macros and menus {macros-and-menus}

## Macros
Key presses, mouse, scroll, volume, lightbar, rumble and axis actions that latch, release and scale. Twelve fire modes, from On Press through Double, Triple, Long and Short Press to Toggle and Turbo. A macro can belong to one layer. Others center the mouse, pin it or fence it in. Copy one, or take all of another controller’s at once.

## Pressure-sensitive turbo
A repeating action follows how hard you press. Light pressure on a trigger or a DualShock 3 button repeats slowly, a full press at the shortest interval.

## Menus on any input
A radial ring, a touch grid or a hotbar opens with any input, a touchpad gesture or two buttons held together, and any stick steers it. The stick that turns the camera keeps turning it while the menu is open.

## Menus that open menus
A cell or a macro opens another menu: a ring, a grid, a hotbar or the keyboard. The one you came from closes. On a phone a tile turns the page to the next.

## Hotbar
One row of cells run by Show or Hide, Previous, Next and Fire, each on any input, with Steam’s fire modes.

## On-screen keyboard
Types into any Windows program from a controller, in the layout of that window: a grid, two split halves or a daisy wheel. It opens on any input or when a text box is picked, and suggests words.

## Voice macros
Say a phrase and a macro runs. The recognizer ships inside PadForge and works offline, with no account and no cloud. Words you did not register run nothing.

## NFC tags
Tap a tag on a contactless reader such as an ACR122U and a macro runs. Each tag has a name and a trigger of its own, so an amiibo, a sticker or a card can switch a profile.

# Virtual controllers {virtual}

## {profiles} controller profiles
HIDMaestro 2.4.4 is built in and brings {profiles} device profiles. PadForge offers {offered-pads} controllers, {offered-keyboards} keyboards and {offered-mice} mice of them. Up to {slots} virtual controllers run at once. It installs by itself the first time a virtual controller starts.

## PlayStation
A DualSense, a DualSense Edge or a DualShock 4 with motion, touchpad, light, player lights, trigger effects and haptics. A virtual Bluetooth DualSense works for programs that write to one directly.

## Nintendo
A virtual Switch Pro Controller or Switch 2 Pro Controller. Games and emulators that speak Switch see the full set of buttons, and the gyro of the controller you hold.

## Steam
A virtual Steam Deck, 2015 Steam Controller or 2026 Steam Controller under Valve’s own USB identity, with both trackpads. Steam’s rumble and haptics reach the controller in your hands.

## Extended
A joystick, a wheel or any other game controller, from HIDMaestro’s profiles or built by you: sticks, buttons, hats and force feedback as many as you give it.

## VR controllers
A left and a right hand for SteamVR, driven by a pad, a flight stick, a keyboard or a phone. Triggers and grips stay analog, and a pulse for a hand plays on the device you hold. PadForge installs SteamVR’s runtime itself, without a Steam account. The hands stay in front of the headset and follow where you look.

## MIDI
Sixteen channels, Control Change for sticks and Note On and Off for buttons, with a velocity for each controller. A real Windows MIDI Services device that Ableton Live, FL Studio or Reaper open. On a PC without that service, an existing port of the older MIDI API.

## Hide your own controller
HidHide hides the controller you hold from games, so they do not read it twice. PadForge keeps reading it. Each device has its switch, and the cloak can stay between launches.

# Feel {feel}

## Wheels in their own language
Logitech, Fanatec and Thrustmaster wheels driven by their native protocols: constant force, spring, damper, inertia and friction, rotation range and shift lights. Other wheels run on the HID force feedback standard.

## Wheel centering
A spring that holds the wheel at center, or the torque a car’s steering puts on it at the car’s speed and grip, for a Sedan, a Compact, a Van, a Race Car or the Stanford X1. Release Test measures your wheel and finds the least damping that brings it back without a swing. So far a simulated wheel has done those runs.

## Trigger motors
A game’s impulse triggers play on your Xbox One, Elite or Series pad, and on a DualSense as trigger vibration. Trigger Routing sends the main rumble into the triggers, and the bass of the sound can drive them too.

## Adaptive triggers
Seven trigger modes and a GameCube preset, with a preview that draws the resistance as you drag. They work in games that have never heard of a DualSense.

## DualSense haptics as rumble
Some games play a DualSense’s haptics as sound. PadForge turns them into rumble for every controller that does not play them itself, and sends them to your bass shakers.

## DualSense haptics on a Steam Controller
A 2026 Steam Controller plays them in its two grips, left and right, the way the game made them. Rumble joins in as steady tones, and where the game stiffens a trigger, the grip on that side clicks, ticks or vibrates. By cable, through the wireless dongle and over Bluetooth. Not yet run on a real one.

## Bass shakers
The rumble and force feedback of a game as low tones on any sound output: four voices from 20 to 120 Hz, each with its own gain. Minimum Output starts a tone strong enough to move the weight, and Response Curve lifts weak rumble. A frequency sweep finds where your shaker answers best.

## Mods for DSX, without DSX
Fan mods give the Grand Theft Auto games, Red Dead Redemption 2, Skyrim, Fallout 4 and others adaptive triggers by way of a program named DSX. PadForge takes its place. Mods for DualSenseY and DSZ work too.

## Mice and keyboards that rumble
A haptic mouse on a virtual controller takes its rumble: the Logitech MX Master 4, the SteelSeries Rival 500, 700 and 710, and the Logitech iFeel mice.

## Razer Sensa HD
Headsets, seat cushions and controllers with Razer Sensa HD haptics play the rumble of a virtual controller.

# Light and sound {light}

## {rgb} lit devices
Keyboards, mice, headsets, monitors and more from {rgb-brands} brands take the light of your controller, over USB and without the maker’s program. Where a device’s lights are known one by one, each key has its color, for each layer if you like. While Synapse, G HUB or GG runs, that maker’s devices light through it.

## Fifteen light modes
For a lightbar and for everything that lights: fixed colors, breathing, strobe, the battery’s charge, three that follow the beat, three that follow the level, and Screen Color, which takes the color of one display or an area of it.

## Keep the Game’s Color
Sets how long a device keeps the color and player lights a game gave it: 1 second to 60 minutes, or Until the Game Closes.

## Guide button brightness
The Guide button of an Xbox One, Elite or Series pad over USB, the light of the 2015 Steam Controller and the HOME button of a Switch Pro or right Joy-Con glow as bright as you set, or as full as the battery is.

## The speaker in your hands
A DualSense over USB or Bluetooth and a DualShock 4 over Bluetooth play your PC’s sound or a macro’s. A Joy-Con, a Switch Pro, a 2015 Steam Controller and a Steam Deck play sounds as a tone on their haptics, the 2026 Steam Controller plays the low part of a sound in its grips, and a Wii Remote has a speaker of its own.

## Headphones on the controller
Crossfeed for the headset jack, an equalizer you drag into shape or load from an AutoEq profile, and a limiter that keeps a raised band clean.

## Keyboard screens
The screens of Logitech’s G15, G19, G510, G13 and others, of the Mad Catz S.T.R.I.K.E. 7 and of a phone with Logitech Arx Control show the profile, a clock, play time, a stopwatch or a picture. The keys beside each screen map as buttons. Not yet run on a screen.

# Motion {motion}

## Gyro aiming
Local, Player and World frames, calibration in real degrees, and an engage button that can sit on another device. It drives the mouse or a stick, and each pad keeps its own tuning.

## Flick Stick
Flick the stick to its edge and the camera faces that way, sweep the rim and it turns along, and the gyro does the fine aim. On the right stick, the left stick or a touchpad.

## Gyro Tilt
Hold a tilt and the stick holds its place. Full Tilt Range sets the angle, and Gyro Recenter makes your grip the middle.

## Motion for emulators
A Cemuhook server on UDP port 26760 gives Cemu, Dolphin, Yuzu, Ryujinx and others the motion of every device PadForge reads.

## Head tracking
Sony headphones with a head tracker are a motion source, confirmed on the WH-1000XM5 family. They report rotation and never position.

## A headset as a source
The pose of a VR headset and its controllers, down to grip and finger, are ordinary sources for a flat game.

## Wii Remote light gun
Calibrate a Wii Remote to your screen with four shots and the crosshair lands where it points, corrected for twist. A Namco GunCon 2 does the same. Other pointer modes drive the desktop’s mouse or keep a square area for shooters.

## Motion from a stick
Rows for pitch, yaw and roll give a PlayStation, Nintendo or Valve virtual controller motion from any input.

## Joy-Con 2 as a mouse
Set it on a desk and slide it. Its sensor drives a stick, a button or the wheel. The first right Joy-Con’s camera reads brightness, so covering it works like a button.

# Touch and pointer {touch}

## Touchpads
Any touchpad, on a controller, a laptop, a phone or the screen, becomes the mouse, a stick that starts where your finger lands, or a D-pad. Swipes in four or eight directions, taps, pinch, rotate, gestures of up to five fingers and shapes you draw yourself are inputs too. Pads that feel pressure report it for each finger.

## Trackball momentum
Flick a stick or a touchpad and the pointer keeps going until it runs out. Momentum Glide sets how far.

## Touch Controller
A pad you build, drawn over the game on a touch screen: buttons, sticks, a D-pad, triggers and touch areas where you want them. Touches beside it go to the game, and the game keeps the focus. Each profile picks its pad.

## On-screen touchpad
A see-through touchpad in a window on any monitor, for a DualShock 4 or DualSense that you do not have.

## Click haptics
A click under your finger when a touchpad goes in and when it comes back, on the Steam Controllers, the Steam Deck, the DualSense, the DualShock 4 and SInput pads.

## The pointer as a source
Two sources read where the pointer stands on the main monitor and push a stick, a trigger or a button toward it.

## Drawn as it is
Flat pictures for every profile, and 3D models of the Xbox, PlayStation, Switch Pro, Steam Deck and Steam Controller pads. Click a button on the model to map it.

# More ways to play {connect}

## A phone as a controller
Open a page over Wi-Fi and the phone is a controller, up to {phones} at once. Ten layouts, a touchpad, and a builder for your own. It rumbles where the browser can, and needs no app. Web Menus puts a controller’s menus on the phone as tiles, and a second address behind an access code serves browsers that refuse the first.

## Remote Link
Share a controller, a wheel or a HOTAS with the other PadForge PCs on your network, in both directions. Rumble, force feedback, trigger effects, lights and sound come back to the device wherever it is plugged in. Pair once with six digits. Across the internet the two PCs trade a connection code, with no VPN.

## MIDI in
Notes, knobs, pitch bend and dials of a MIDI keyboard bind like any button or axis, so a piano key can press A and the mod wheel pulls a trigger.

## Twitch chat
Viewers type a word and it is a button. Holds, chords and sequences in one message, turns with !claim, approval by viewers or moderators, and the controller drawn on your stream.

## Battery and sleep
The Devices page shows every wireless pad’s charge. A pad can say when it runs low, buzz to tell you which one it is, and disconnect after the quiet minutes you set.

# The program {program}

## Polling rate
Eight levels from 125 Hz to {polling} Hz, or a rate of your own from 60 Hz, for everything or for one profile. The first time it runs PadForge times itself on your PC and picks the fastest level up to 1,000 Hz that costs at most half a percent of the processor.

## Light on your PC
While the window is hidden and nothing moves, an Xbox virtual controller keeps its last result, and Windows sends PadForge no mouse input when nothing reads a mouse. The first change runs the mappings again.

## The pages
One switch on Home starts the engine, and each virtual controller has a card whose picture lights as you press. A controller’s page has six sections: Mappings, Sticks & Triggers, Rumble & Haptics, Motion & Touch, Lights & Sound, and Macros & Menus. Ctrl+K finds pages, controllers, devices, profiles and settings.

## {languages} languages
46 of them are complete, each listed under its own name. Arabic, Persian, Urdu and Central Kurdish run from right to left. PadForge starts in the language of Windows.

## Screen readers
Every control the Tab key reaches has a name that a screen reader speaks, in your language, and status messages are read as they happen. Tested with NVDA.

## Themes
Dark, light, the system’s, the ones that come along, or a theme from your own colors and a picture. Every line of text stays readable by the contrast rules. A profile can wear its game’s look while it is active.

## Crosshair and magnifier
Up to ten crosshairs over your game, drawn or from a picture. A lens like a scope, the whole display zoomed in, or a spotlight that darkens the rest, at 1.25 to 16 times. A game in exclusive full screen hides them.

## Overlays
Layers, profile changes, menus and devices that come and go show over the game, in PadForge’s own window or through RivaTuner. A picture, a timer or a clock can stand there as well. Hide From Recordings keeps them out of a video.

## Several devices at once
Pick several on the Devices page with Ctrl or Shift, drag them onto a controller together, or hide them from the list. A hidden device keeps working.

## Automation
Launchers, scripts and assistant programs work with PadForge up to the level you set: Commands, Read, Send Inputs or Change Settings. A program that wants more than Commands asks once. Off until you turn it on.

## Scripts and plugins
A library for AutoHotkey v2, Python and PowerShell, and a card that adds PadForge to an assistant program that speaks MCP. Plugins add devices of their own. PadForge shows a plugin’s path, signer and SHA-256 and asks before it runs.

## Record a Problem
Records what PadForge sees while a problem happens and opens the recording for you to read before you save it. Keep the Last 60 Seconds holds the last minute for a problem that comes once an evening. Every key pressed while it records is in it.

## Updates
PadForge asks GitHub for a new version 20 seconds after it starts and every 12 hours, checks the download against the SHA-256 GitHub publishes, and replaces itself. You click, or it installs at the next start. Settings turns the checks off.

## Controller database
Update Now fetches the community’s SDL_GameControllerDB and keeps the mappings PadForge lacks. Your own mappings stay.

# PadForge Embedded {embedded}

## Boards
Made for the Raspberry Pi 4 Model B, 400, 5, 500 and 500+. It was built on the 400 and runs on it every day. Nobody has tried the other four yet.

## What your PC finds
An Xbox 360 or Xbox Series controller in XInput with rumble. A DualSense with rumble, haptics, trigger effects, lights, speaker and microphone. A DualShock 4. A Switch Pro Controller with rumble. A keyboard and mouse. A game controller of your own design. A USB MIDI device.

## On one cable
One Xbox controller, with the cable to itself. Or up to three DualSense controllers with their speaker and microphone. Or up to seven of the others together, a DualShock 4 or a DualSense without its speaker among them. A keyboard with a mouse counts as two.

## Set up
The Pi opens a Wi-Fi network of its own for the setup page, then serves PadForge to any browser on your network, behind an access code. It needs no display.

## Remote Play on a TV
Connect a TV to the Pi and PadForge 7 on your gaming PC sends the game there: 1920x1080 at most, a new picture for every refresh at 60 or 75 Hz, as HEVC or H.264. A Raspberry Pi 5, 500 or 500+ needs HEVC. Tried between a Windows 11 PC and a Raspberry Pi 400 whose HDMI port was told that a 1080p display is there. A real TV has not been tried yet.

## How often it reads
1,000 times a second on a Raspberry Pi 400.

## What you need
A board with 2 GB of memory or more, a microSD card of 16 GB or more, a USB-C cable that carries data, and a USB-C port on the PC that can power the Pi. A USB hub with its own power supply for more than two controllers on cables, or for more than one at a 5, 500 or 500+.

# Questions {faq}

## Is there a paid version?
No. There is no paid tier, no trial and no early access behind a paywall. The source of PadForge and of PadForge Embedded is on GitHub under CC BY-NC-SA 4.0, and anyone can build either one from it. If you feel like paying something, give it to a charity.

## Will this get me banned?
PadForge presents a normal HID device through a signed driver, the way a physical controller does. It does not inject into games or read their memory. Makers of anti-cheat software still set their own rules about virtual devices, and competitive titles change those rules without notice. Use your judgment in games with aggressive anti-cheat.

## What gets installed?
PadForge itself is one file, and .NET 10 is inside it. HIDMaestro’s driver installs with the first Xbox, PlayStation, Nintendo or Extended virtual controller you start. HidHide, SteamVR’s runtime and Windows MIDI Services are up to you, in Settings.

## Does it need the internet?
No. There is no account and no license server, and your settings stay in PadForge.xml beside the program. PadForge asks GitHub for a new version and sends nothing but its own version number. Settings turns that off.

## Does it work while PadForge is closed?
No. Its virtual controllers go when you close it and come back when it starts. Start at Login, Start Minimized and Minimize to System Tray keep it running beside the clock.

## My game sees two controllers. What now?
It reads your own controller and the virtual one. Install HidHide in Settings, under Drivers, and turn on Hide from Games (HidHide) for your controller on the Devices page. The documentation’s [troubleshooting pages](/docs/troubleshooting/) go from the symptom to the fix.
