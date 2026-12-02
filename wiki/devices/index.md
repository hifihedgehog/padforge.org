# Devices

*Setup walkthroughs for the controller families that need more than plug in and play.*

Most controllers work in PadForge with no special setup: plug in, assign to
a virtual controller, play. The pages in this section exist for the families that have
extra capabilities or extra setup steps worth their own walkthrough.

Looking for one specific controller, wheel or stick? [**Supported Devices**](supported.md)
lists every one PadForge knows by name, all 2,721 of them, grouped by family, the RGB keyboards, mice and other devices PadForge lights included.
A gamepad whose buttons land in the wrong places reads through an SDL
mapping. Its **SDL Mapping** card on the Devices page says where that row came
from and finds, pastes or guesses another
([Controller Database](../features/controller-database.md)).

| Family | Why it has a page |
| --- | --- |
| [DualShock 3](dualshock-3.md) | Needs a one-time pairing step over USB before Bluetooth works |
| [PlayStation Move](ps-move.md) | Same USB pairing step, plus a calibration capture the motion sensors depend on |
| [SpaceMouse](spacemouse.md) | A 6DoF puck games can't see on their own, with an axis legend worth having open while you map it |
| [Wii Controllers](wii-controllers.md) | Pairing, extensions, Motion Plus, the IR pointer, and the Joy-Con extras (IR Brightness, the Ring-Con, the Joy-Con 2 mouse) |

Families without a page here (DualSense, DualShock 4, Xbox, Switch Pro,
Steam Controller, Steam Deck, generic DirectInput) are covered by the
[Features](../features/index.md) pages, because everything about them is
standard: their capabilities light up automatically wherever they apply.
Joy-Con works the same way, except for the extras documented on the
[Wii Controllers](wii-controllers.md) page: the right Joy-Con's
**IR Brightness** source, the Joy-Con 2 optical mouse, and the per-half
motion sources on a combined pair.

A handheld gaming PC's hidden paddles and menu keys have their own feature
page, [Handheld PC Buttons](../features/handheld-buttons.md), because they
are learned on the machine rather than recognized by USB identity.

The Flydigi Apex 4, Apex 5 and Apex 6 Pro have a feature page too,
[Flydigi Apex](../features/flydigi-apex.md), for their trigger effects,
lighting and the screen on the pad.

*Last updated for PadForge 6.1.0.*
