title: PadForge and I share a birthday
date: 2027-01-01
summary: How an arcade cabinet got me to start PadForge, where I almost quit, and why I'd love to see your setup.
picture: sixteen

![Sixteen controllers in three rows, among them Xbox, PlayStation, Nintendo and Steam controllers in white, black, green, red, blue, pink and yellow](sixteen "Some of the controllers PadForge can be (renderings)")

Happy New Year, everyone! I'm hifihedgehog, and I make PadForge, a free controller remapper for Windows. I made the first commit a little after midnight on my birthday last February, so PadForge and I share a birthday. It seemed right to start this blog with how it all came about.

I was playing on my arcade cabinet and had been working on a fork of x360ce, and I found it grossly insufficient. I went on to survey a myriad of other remappers and drivers, including XOutput, JoyToKey, UCR, DS4Windows, vJoy, and more. The result was, is, and continues to be the ongoing journey of PadForge.

The first version could only be an Xbox 360 controller, for up to four players. Now it can be up to 16 controllers at once, and you can mix Xbox, PlayStation, Nintendo, and Steam controllers with racing wheels, flight sticks, keyboards, mice, MIDI devices, and even VR controllers.

![Two windows side by side. February 2026: a small dark window with one gray controller. December 2026: PadForge with a Sonic controller, a list of seven controllers and a name on every button](then-and-now "PadForge in its first week, and PadForge now") {zoom}

The biggest point where I thought I'd quit was honestly [HIDMaestro](https://hidmaestro.org), the engine I started writing in March to replace ViGEmBus. It took on my biggest question against the status quo: why did vJoy need a signed driver, and why couldn't we do that ourselves without jumping through the hoops? My biggest answer that helped me push through was "I don't believe in the no-win scenario," Captain Kirk's famous statement from the Star Trek films.

HIDMaestro now knows 344 real devices from 74 brands and can show up in Windows as 247 of them. On my laptop, a button press gets from HIDMaestro to the game in 82 microseconds. It's free for other developers too, and 61 other projects already use it or draw on it.

![A conductor with a gamepad in front of 344 dots that stand like an orchestra: 101 gamepads, 86 wheels and pedals, 52 mice, 51 keyboards, 28 flight controllers and 26 more](devices "The 344 devices HIDMaestro knows. It can be any of the bright ones.")

The big moment when I was like, wow, this really hit the mark, was when I got into advanced and proprietary effects. PadForge can play a DualSense game's haptics in the grips of my 2026 Steam Controller over Bluetooth. I even put my own audiophile spin on it with crossfeed and AutoEq equalization, which headphone enthusiasts will immediately notice as a seriously deep cut.

![A black 2026 Steam Controller. Its two grips blur with vibration](steam-controller "The 2026 Steam Controller (rendering)")

As far as I can tell, a few things in PadForge and HIDMaestro had never been done on Windows before. HIDMaestro can be a 2026 Steam Controller, and it can be the Wii U's GameCube adapter, which Dolphin and Slippi open without Zadig. PadForge was the first program I know of that could open [profiles from reWASD, DS4Windows, and DSX](/docs/guides/profile-import/) as well as [layouts from the Steam Workshop](/docs/guides/steam-workshop-import/). It also comes in 112 languages, including Klingon, Sindarin, and Aurebesh. If somebody beat me to any of these, let me know, because I'd love to hear about it.

PadForge also knows [2,736 devices](/docs/devices/supported/) by name, including odd ones like the Poké Ball Plus, the Ring-Con, the DJ Hero turntable, the Steel Battalion controller, and the Wii Balance Board.

On Christmas Day I released PadForge 7 with [Remote Play](/docs/features/remote-play/), so you can play your PC's games from a web page on your phone. [PadForge Embedded](/embedded/) for the Raspberry Pi came out the same day. You plug your controllers into the Pi and the Pi into your PC, and the PC needs no extra software. The Pi runs Linux, by the way, so if you use Linux on your PC, keep an eye on PadForge in 2027.

![One racing game on a phone, a tablet, a laptop and a TV, in a dark room with snowy trees outside the window](remote-play "Remote Play on a phone, a tablet, a laptop, and a TV (rendering)")

![Two controllers plugged into a Raspberry Pi 400, and one glowing cable from it to a laptop that shows a racing game](raspberry-pi "PadForge Embedded on a Raspberry Pi 400 (rendering)")

There are also [81 free lessons and projects](/education/) on the site now that teach math, science, and coding with a game controller, from kindergarten through the first college courses.

A lot of PadForge came from people who wrote in. Somebody had [a rubber band on their racing wheel](https://github.com/hifihedgehog/PadForge/issues/29) to get a centering force, and now PadForge can do that for them. Somebody asked if [the Novint Falcon](https://github.com/hifihedgehog/PadForge/discussions/520) could be the right stick of a gamepad, and it was in three days later. Somebody else has [a bass shaker under their keyboard hand](https://github.com/hifihedgehog/PadForge/discussions/263) so they can feel the guns in Helldivers 2.

So thank you to everyone who has written in, to the more than 160 projects PadForge builds on, which [the README](https://github.com/hifihedgehog/PadForge#readme) lists by name, and to everyone behind its more than 46,000 downloads.

Now I'd love to see the cool things you are making happen with PadForge and HIDMaestro, whether that's a sim rig, an arcade cabinet, a couch full of friends, or something you built yourself. Tell me about it on r/controllers, and if you're comfortable with it, share a photo of your setup.

[Share yours on r/controllers](https://www.reddit.com/r/Controllers/comments/1yymbgr/i_started_padforge_my_free_controller_remapper/)

PadForge turns one in February, on my birthday. Happy New Year!
