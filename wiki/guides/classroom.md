# PadForge in a Classroom

*What PadForge adds to the free lessons on this site, how to set up one PC or thirty, and what a school's IT team wants to know first.*

The [lessons and labs](https://padforge.org/education/) are web pages. They read a controller in the browser, on a Windows PC, a Mac, a Chromebook or an iPad, and nothing gets installed. [Setting up a class](https://padforge.org/education/setup/) covers browsers, controllers and school policies.

PadForge comes in when a class wants to change how a real controller behaves. The browser then sees two controllers, the real one and PadForge's virtual one, and a lab shows the difference as a graph. No lesson requires it. The plan of each lesson below has a part named **With PadForge on a Windows PC** that says what to open.

---

## What to open for which lesson

| In PadForge | What a class can do there | Lessons |
|---|---|---|
| **Devices** > **Test Inputs** | Press a button and see its number. | [Eight Switches, One Number](https://padforge.org/education/lessons/eight-switches/), [Reading the Wire](https://padforge.org/education/lessons/reading-the-wire/), [Write the Manual](https://padforge.org/education/lessons/write-the-manual/) |
| **Sticks & Triggers** | Find the stick's true center and edge with **Calibrate Center** and **Calibrate Boundary**, set a **Deadzone**, and bend the **Sensitivity Curves**. | [How Far Is Full Tilt?](https://padforge.org/education/lessons/full-tilt/), [The Stick That Won't Sit Still](https://padforge.org/education/lessons/wont-sit-still/), [The Controller Test Lab](https://padforge.org/education/lessons/controller-test-lab/), [Bend the Curve](https://padforge.org/education/lessons/bend-the-curve/), [Design a Feel](https://padforge.org/education/lessons/design-a-feel/), [Thumbs and Targets](https://padforge.org/education/lessons/thumbs-and-targets/), [A Study of Your Own](https://padforge.org/education/lessons/a-study-of-your-own/), [None Out of Seventeen](https://padforge.org/education/lessons/none-out-of-seventeen/) |
| **Rumble & Haptics** | Run the low motor and the high motor one at a time. | [Feel the Buzz](https://padforge.org/education/lessons/feel-the-buzz/), [A Sound You Can See](https://padforge.org/education/lessons/a-sound-you-can-see/) |
| **Motion & Touch** | Read gravity in g and a turn in degrees per second while the controller moves. | [Which Way Is Up?](https://padforge.org/education/lessons/which-way-is-up/), [Adding Up a Turn](https://padforge.org/education/lessons/adding-up-a-turn/), [A Pendulum With Buttons](https://padforge.org/education/lessons/pendulum-with-buttons/), [Smooth but Slow](https://padforge.org/education/lessons/smooth-but-slow/) |
| **Lights & Sound** | Mix a color on a real light bar from red, green and blue. | [Mixing Light](https://padforge.org/education/lessons/mixing-light/) |
| **Macros & Menus** | Let one press send a whole letter or walk a whole path. | [Two-Button Messages](https://padforge.org/education/lessons/two-button-messages/), [Treasure on the Grid](https://padforge.org/education/lessons/treasure-on-the-grid/), [Invent a Code](https://padforge.org/education/lessons/invent-a-code/) |
| **Mappings** and **Profiles** | Take a layout made for one player into a real game. | [Controls for Everyone](https://padforge.org/education/lessons/controls-for-everyone/) |
| **Settings** > **Input Engine** | Choose how many times a second PadForge reads the controller. | [Caught in Between](https://padforge.org/education/lessons/caught-in-between/), [How Fast Are You?](https://padforge.org/education/lessons/how-fast-are-you/) |

---

## Set up one PC

1. [Download PadForge](../start/installation.md) and put `PadForge.exe` in a folder of its own.
2. Start it. Windows asks for an administrator's approval.
3. Connect the controller. On **Home**, under **What should games see?**, click **Xbox**. The driver installs by itself in a few seconds, with no restart.
4. Open the lab in the browser and press a button on the controller. The menu at the top of the lab now lists two controllers. Pick the one you want to measure.

Stay with the type **Xbox** for lessons. It needs one driver, which runs in user mode. **PlayStation** as PadForge sets it up adds usbip-win2, a kernel driver that gives the virtual controller its USB side. On Windows on ARM every type uses usbip-win2.

Leave HidHide off for these lessons. It hides the real controller from every other program, the browser included, and then a lab has nothing to compare.

**Reset All** on a card puts the card's settings back after a class.

---

## Set up thirty

1. Prepare one PC with the controller and the settings the lesson needs, then exit PadForge.
2. Copy `PadForge.exe` and `PadForge.xml` to a folder on each of the others. The settings travel in `PadForge.xml`. Drivers do not.
3. Start PadForge once on each PC with a controller connected, so that the driver installs there. A controller of the same model takes over the copied settings.

Keep a copy of the prepared `PadForge.xml`. With PadForge closed, copying it back gives the next class a fresh start.

`PadForge.exe --profile "Lesson 4"` starts with one profile, and `--minimized` keeps the window out of the way. [Command Line](../reference/command-line.md) lists every switch.

---

## For the IT team

| Question | Answer |
|---|---|
| Which Windows? | Windows 10 from version 1809 or Windows 11 on x64, and Windows 11 on ARM64. .NET is inside the program. |
| Which rights? | An administrator approves each start, because PadForge creates controllers in Windows. Without the approval it does not start. On a standard account Windows asks for an administrator's name and password. |
| Which files? | `PadForge.exe`, about 325 MB on x64, with `PadForge.xml` for the settings beside it. A crash adds `crash.log` there. Parts of the program unpack to `%TEMP%\.net\PadForge`. |
| How does an allow list know it? | By its hash. PadForge.exe carries no publisher's signature. GitHub shows the SHA-256 of each file of a [release](https://github.com/hifihedgehog/PadForge/releases/latest), and `Get-FileHash` gives the one of the extracted program. |
| Which driver? | HIDMaestro, a user-mode driver inside `PadForge.exe`. It installs itself when the first virtual controller has a connected device. |
| Signed by whom? | By a certificate made on that PC. PadForge puts it into the computer's Trusted Root and Trusted Publishers stores. Its private key stays on the PC. **Uninstall** on the HIDMaestro row under **Settings** > **Drivers** removes the driver and the certificate. |
| What does it send? | One request to GitHub 20 seconds after the start and every 12 hours, which asks for the newest version and names its own. **Check for Updates Automatically** under **Settings** turns that off. |
| Which ports does it open? | None, until somebody turns on a feature from the table below. |
| What does it store about people? | The names that somebody gives to profiles, controllers and macros, in `PadForge.xml` on the PC. PadForge has no account, no telemetry, no advertising and no crash reports. |
| Does it need the internet? | Controllers, tests, curves and drivers work without it. The labs are web pages and load from padforge.org. |

### Features that open a port

Each one is off until somebody turns it on. No lesson needs one.

| Feature | Port | Who gets in |
|---|---|---|
| [Web Controller](web-controller.md) | TCP 8080 | Any device on the same network, over HTTPS and without a code. A second address over [plain HTTP](web-controller.md#plain-http-address), off by default, asks for an access code |
| [Remote Play](../features/remote-play.md) | The same port, plus UDP | A device that somebody at the PC has allowed |
| [Remote Link](remote-link.md) | 27500 | A PC that was paired |
| [Head Tracking](../features/head-tracking.md) and [Game Telemetry](../features/game-telemetry.md) | UDP 4242 for head tracking, the game's own port for telemetry | Any program on the network that sends the right packets |
| [Assistants](../features/assistants.md) from other PCs | TCP, a port picked once | A program on a private network that has the key |
| Motion server, [game mods](../features/game-mods.md) and the USB side of a PlayStation controller | UDP or TCP on 127.0.0.1 | Programs on the same PC |

PadForge adds a firewall rule only for a feature that was turned on. Each rule's name starts with "PadForge".

### Whose PC it belongs on

PadForge has administrator rights, and it has no password or read-only mode for its settings. A macro can start any program, and that program gets the same rights. So PadForge belongs on a PC that an adult runs: the teacher's own, or a lab PC with a teacher beside it. Students at their own Chromebooks and tablets work in the browser labs, which need no rights at all.

**Record a Problem**, under **Settings** > **Data & Privacy**, writes down everything PadForge sees while it runs, every key on the keyboard included. It runs only when somebody starts it, and nothing is sent.

---

## Languages and access

The interface comes in [112 languages](../features/settings.md#language). Spanish, Vietnamese and Chinese are complete. Arabic and Haitian Creole are translated in part, and the rest of the text shows in English.

PadForge works from the keyboard, and every control the Tab key reaches has a name that a screen reader speaks. [Screen Readers and the Keyboard](accessibility.md) lists the keys and what NVDA needs.

---

## Take it off again

Click **Uninstall** on the HIDMaestro row under **Settings** > **Drivers**, exit PadForge, and delete its folder. [Uninstalling](../start/installation.md#uninstalling) has the order for a PC with other drivers, and the folders in the user's profile that you can delete too.

---

## Related pages

- [Lessons and labs](https://padforge.org/education/): find a lesson by grade and subject, with its plan, slides, sheet, quiz and key.
- [Setting up a class](https://padforge.org/education/setup/): test your controllers, buy a class set, and print the list for the IT team.
- [Your First Controller](../start/first-controller.md): the five minutes from a fresh install to a virtual controller.
- [Driver Management](../features/driver-management.md): what each driver does and how it comes off.
- [PadForge Embedded in class](https://padforge.org/embedded/education/): lessons with a Raspberry Pi, where nothing gets installed on the PC.

---

*Last updated for PadForge 7.1.1.*
