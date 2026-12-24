# Remote Play Internals

*How the PC's picture and sound reach a browser and a controller's input comes back: the page and its sockets, the sessions that decide who may watch, capture, encoders, sound, pacing, PadForge's own WebRTC code, and the same stream over Remote Link.*

This is the developer-side companion to [Remote Play](../features/remote-play.md) (the user guide).

---

## Layout

`PadForge.Engine/RemotePlay/` holds what touches no display, no sound output and no window: packets, pacing, WebRTC, and the stream and the talk over Remote Link. `PadForge.App/Services/RemotePlay/` holds capture, encoders, sound, the sessions and the page's routes.

| Area | Files |
|---|---|
| Who may watch | `RemotePlaySessions.cs`, `RemotePlayStore.cs`, `RemotePlayData.cs` |
| The page on the PC's side | `RemotePlayWeb.cs`, `RemotePlayTalk.cs`, `PageSocket.cs`, `WebControllerServer.cs` (`ServePlayAsync`, `TalkAsync`) |
| The page in the browser | `WebAssets/play.html`, `WebAssets/js/play_client.js`, `play_picture.js`, `pad_widgets.js`, `pad_fit.js`, `gamepad_map.js`, `fullscreen.js`, `WebAssets/css/pad_widgets.css` |
| Each viewer's stream | `RemotePlayHost.cs`, `RemotePlayStream.cs`, `Picture/StreamViewer.cs`, `Picture/PictureRules.cs` |
| Capture | `Picture/DisplayStream.cs`, `DisplayPictures.cs`, `DisplayDuplication.cs`, `DisplayGraphicsCapture.cs`, `PictureWork.cs`, `CursorShape.cs`, `StreamGpu.cs` |
| Encoders | `Picture/HardwareEncoder.cs`, `PictureFeed.cs`, `SoftwareEncoder.cs`, `MediaFoundation.cs`, `H264Headers.cs` |
| Sound | `Sound/PcSound.cs`, `Sound/SoundCapture.cs` |
| Packets and pace | `PadForge.Engine/RemotePlay/Media/` |
| WebRTC | `PadForge.Engine/RemotePlay/Rtc/` |
| Over Remote Link | `RemotePlayLink.cs`, `PadForge.Engine/RemotePlay/Link/`, `PadForge.Engine/RemoteLink/LinkServer.RemotePlay.cs` |
| Wiring and screens | `InputService.RemotePlay.cs`, `ViewModels/RemotePlayPage.cs`, `ViewModels/RequestItem.cs`, `ViewModels/DashboardViewModel.RemotePlay.cs`, `MainWindow.RemotePlay.cs`, `Views/ExtrasPage.xaml`, `Views/RequestCard.xaml` |

PadForge has no WebRTC library. `Rtc/` is code of its own for one job: it sends one picture and one sound to a browser that came in over the web port. Three packages do the rest. BouncyCastle has the DTLS handshake and the cipher of the link's stream, Concentus has Opus, and NAudio reaches the PC's sound.

---

## From the display to the browser

1. The page at `/play` opens the web socket `/play/socket` and says `ask`.
2. `RemotePlaySessions.Ask` finds out which device it is. A new one gets a card at the PC. One the user set to **Always Allow** starts at once.
3. The page makes a WebRTC offer that only receives. `RemotePlayHost.Answer` opens a UDP port on the address the page came in on, makes an `RtcPeer` from the offer and a `RemotePlayStream` on top of it. The answer goes back over the socket. The display and the encoder open now, while the browser still connects.
4. `RtcPeer` goes through ICE and the DTLS handshake. Then `RemotePlayStream.Start` starts the `MediaSender` and, where the device wants it, the sound.
5. `DisplayStream` captures the display the device picked. For each viewer `PictureWork` makes an NV12 picture of that viewer's size, on the graphics card.
6. `StreamViewer` gives it to the viewer's own encoder.
7. `MediaSender` cuts the H.264 into RTP packets, and `PacketLine` lets them go at the pace `RateControl` sets.
8. `RtcPeer` seals each packet and `RtcSocket` sends it.
9. The browser's reports come back on the same port. They change the rate, and the rate changes the size and the quality of the next pictures.

A controller's input takes another way, the web socket `/play/pad`. It works before the picture starts and after it stops.

---

## Threads and locks

| Thread | How many | Priority | File |
|---|---|---|---|
| `Remote Play display` | One for each display somebody looks at | Highest | `DisplayStream.cs` |
| `Remote Play encoder` | One for each encoder | Above normal | `HardwareEncoder.cs`, `SoftwareEncoder.cs` |
| `Remote Play encoder feed` | One for each hardware encoder | Above normal | `PictureFeed.cs` |
| `Remote Play encoder closes` | One while a hardware encoder closes | Normal | `HardwareEncoder.cs` |
| `Remote Play sound` | One for all who listen | Highest | `PcSound.cs` |
| `Remote Play sending` | One for each connection | Above normal | `MediaSender.cs` |
| `Remote Play network` | One for each address of the PC a browser came in on | Above normal | `RtcSocket.cs` |
| `Remote Play handshake` | One for each browser, until the handshake is over | Normal | `RtcPeer.cs` |

Each begins with its first user and ends with its last, so none of them runs while nobody watches. The sessions have no thread. Their waits are one-shot timers of a `TimeProvider`, which the tests replace.

Locks go in one order: the one of `RemotePlaySessions`, then a `RemotePlayStream`'s, then the one of `RemotePlayHost` or `PcSound`. The members of `IRemotePlayStream` are called with the sessions' lock held, so none of them may wait. The host never calls the sessions with its own lock held. `MediaSender` has an order of its own: the sender, the line, the rate.

---

## The way in

### The listener and its pages

`InputService.ApplyWebPages` gives the web listener its pages as two flags: `ServedPages.Controls` for the web controller and `ServedPages.Play` for Remote Play. One listener has both, on `WebControllerPort`. `WebControllerServer.SetPages` changes them while it runs and ends only the connections of a page that is taken away. The plain address of **Also Serve Plain HTTP** belongs to the web controller. When it comes or goes with that, the listener starts again, and every page connects anew.

With `Play` alone the listener has `/play` and its sockets, the files in `RemotePlayWeb.Files`, the style sheet and the mark every page has, and the assistant's answer page. The bare address leads to `/play` with a 302, and every page of the web controller answers 404. A file that `play.html` links has to be in `Files`, or the page works only while the web controller is on too. `RemotePlayWebTests.ARunForRemotePlayAlone_ServesItsPageAndTheFilesItLinks` checks that.

`RemotePlayWeb.Judge` rules on each request under `/play`. `/play/` alone is not refused: it leads to `/play` with a 302.

| Reply | When |
|---|---|
| 404 | The path is not `/play`, `/play/socket` or `/play/pad`. |
| 405 | The method is not GET. |
| 400 | A socket asks for the page, or a plain request for a socket's path. |
| 403 | The `Host` is not this PC's (`NamesThisPc`). Any address is, and so are `localhost` and the PC's names, alone or in a domain. There are two of them, since `Environment.MachineName` ends after 15 characters and the DNS host name does not. |
| 403 | The `Origin` of a socket is not the page's own. |

The `Host` rule keeps out a page on another site whose name was pointed at this PC. On the plain address of **Also Serve Plain HTTP** the last two rules do not apply: a tunnel brings a name of its own, and the request has passed the access code already.

### The browser's key

A browser is known again by the cookie `PadForgePlay`. It holds 32 random bytes as 43 characters, for `/play` alone, for 400 days, `HttpOnly`, `Secure` and `SameSite=Lax`. PadForge keeps nothing of a new key until the user allows the device or blocks it, and then its SHA-256 hash alone. Over plain HTTP the page sets no cookie, so the user is asked each time.

`Lax` is there for links. Under `Strict`, a link to the page from a chat would come without the cookie, and the page would put a new key in place of the one the user allowed.

### The sockets

| Constant | Value | Meaning |
|---|---|---|
| `RemotePlayWeb.MostTalks` | 16 | Pages that talk at once. One more gets a 503. |
| `Patience` | 10 s | How long a page has for its first message. |
| `LongestMessage` | 32 KB | The longest message. The longest in use is an offer. |
| `Farewell` | 2 s | How long a page has to close after it heard the end. |

`PageSocket` wraps every web socket of the listener, the web controller's too. The socket that .NET's `HttpListener` hands out works under locks of its own. A canceled token runs on the thread that cancels and wants those locks, while a send that fails at that moment holds them and waits for the cancel. Both threads then wait forever. So the socket inside never gets a token, and a cancel cuts the connection with `Abort`. New code opens its sockets with `PageSocket.AcceptAsync`.

---

## The talk

The page and the PC talk in JSON text, one object a message. `RemotePlayTalk` reads and writes it for a browser's socket and for Remote Link alike.

The device says:

| `type` | Fields | Meaning |
|---|---|---|
| `ask` | `name`, `resume`, `pad`, `view`, `viewer`, `controllers` | The first message. `resume` is the token of a session that dropped. `pad` is the name a page without a key gave its pad. `viewer` and `controllers` come from a linked PC alone. |
| `offer` | `turn`, `sdp`, `width`, `height`, `fps` | A WebRTC offer, the screen in its own pixels, and the most pictures a second it can show. |
| `view` | `view` | What the user of the device picked in its menu. |
| `rest` | `on` | Nobody looks at the page now, or somebody does again. |
| `leave` | | The device stopped. |

The PC says:

| `type` | Fields | Meaning |
|---|---|---|
| `waiting` | `pc`, `seconds`, `resume`, `pad`, `view` | A card is up, for that many more seconds. |
| `allowed` | The same, with `input` and `displays` | The device may watch. `displays` has an `id`, `width`, `height` and `main` for each display. |
| `choices` | `pads` | The pads built on this PC. It comes once, after the first message that names a pad. |
| `answer` | `turn`, `sdp` | The answer to the offer of that number. A page that has made another offer since drops it. |
| `held` | `on` | Windows keeps the desktop to itself, or no longer. |
| `input` | `on` | The user changed whether the device may control this PC. |
| `ended` | `why`, `seconds` | It is over, and how long to wait before the next ask. |

`why` is a `RemotePlayEnd` in camel case. `ENDS` in `play_client.js` has the words for each of them, and `RemotePlayPageTests.EveryEnd_HasItsWords` fails when one is missing.

A page whose socket drops tries again after 0.5, 1, 2, 3 and then every 5 seconds, for two minutes. That is as long as the PC keeps the session (`RemotePlaySessions.Grace`).

---

## Sessions and permissions

`RemotePlaySessions` decides who may watch. Every way in goes through `Ask`, a browser's page and a linked PC alike. `RemotePlaySessions.Shared` is the app's own.

A session is `Waiting` while its card is up, `Allowed` while it watches, and `Interrupted` while its connection is gone and may come back.

### What an ask gets

The first of these that fits is the answer:

1. Remote Play is off: `Off`.
2. The ask brings the token of a session the user stopped: `Stopped`.
3. The device has an allowed session: it goes on, on the new connection. A device with a key or a fingerprint is known by that. Any other has to bring its token, from the address it had and by the same way in.
4. Remote Play is paused: `Paused`, with the time that is left.
5. The device is set to **Never Allow**: `Blocked`.
6. The device has a card: the card goes on with the time it has left.
7. `MostWatching` devices watch: `Full`.
8. The device is set to **Always Allow**: it starts.
9. Its address heard a no a short while ago: `TooSoon`, with the time that is left.
10. `MostQuestions` cards wait: `Busy`.
11. A new card.

A device is its key's hash, a linked PC's fingerprint with the place that asks there, or its address with the name its page gave its pad.

### Limits

| Constant | Value | Meaning |
|---|---|---|
| `MostWatching` | 4 | Devices that watch at once. |
| `MostQuestions` | 3 | Cards that wait at once. |
| `QuestionLife` | 60 s | How long a card waits. |
| `QuestionGrace` | 10 s | How long a card stays after its page went away. |
| `Grace` | 2 min | How long an allowed session waits for its connection. |
| `FirstWait` | 30 s | The wait after a first no. It doubles up to six times, to 32 minutes. |
| `NoLife` | 1 h | How long an address keeps its count of noes. |
| `MostStopped` | 16 | Stopped sessions whose token is remembered. |

A no counts against the address, so a browser that drops its cookie is still the same asker. A linked PC counts by its fingerprint. The first card nobody answers costs no wait, and from the second one on it counts as a no does.

The waits are measured on a clock nobody can set. A pause alone ends at a time of day, because it holds through a restart of PadForge.

### Answers, stops and ends

The three permissions are `RemotePlayPermission.Ask`, `Always` and `Never`, which the interface calls **Ask Every Time**, **Always Allow** and **Never Allow**.

**Allow** keeps the device as `Ask`, together with the choice in **Let It Control This PC Too**. For a new device that box is ticked at first when its page came over HTTPS, and empty over plain HTTP. For a kept one it is as the user left it. With **Remember for This Device** ticked, **Allow** makes it `Always` and **Don’t Allow** makes it `Never`. A page over plain HTTP brings no key, so nothing of it is kept and its card has no such box.

`RequestCard` comes up over whatever the user is doing, so a press on it counts only once the question has stood for the double-click time. While a dialog of PadForge is open the card stays hidden, and its time runs on.

`Stop` ends one session and remembers its token, so a page that was away at that moment does not come back by itself. `Refused`, `Stopped` and `Blocked` end the device's pad with the picture. A kept browser's pad then stays shut (`_shut`, `PadShut`), however often its page is loaded, until the user's next yes or a change of its dropdown. `StopAll` also shuts the pads of kept devices that only play. `StopPlain` ends every session that came by the plain address. That happens for a new access code, and when the listener starts without that address or with one that only this PC can open. `Pause` ends everything and refuses every device until its time is over.

`Changed` and `PauseChanged` are raised on the thread that made the change. The interface goes over to its own thread before it reads `Entries`.

### The devices that are kept

`RemotePlayStore` holds at most 32 devices. When it is full, the `Ask` device that has not watched for the longest time makes room. When all 32 are `Always` or `Never`, a new device is allowed and not kept. A browser is found by its key's hash and a linked PC by its fingerprint. Each device has an ID of 12 characters, which is also the name of its pad.

What the device picked in its menu is kept with it (`RemotePlayView`: quality, sound, display, pointer size, fit, pad, pad opacity, and whether the picture starts as the page opens). The PC keeps it because Safari deletes what a page stores after seven days without a visit and leaves the cookie. The names of the values are the same in `RemotePlayView` and in `play_client.js`, and a value of the wrong kind is ignored on both sides.

The settings are in [Settings and Serialization](settings-and-serialization.md): `EnableRemotePlay`, `RemotePlayNewController`, `RemotePlayDevices` and `RemotePlayPausedUntil`. They belong to the PC. No profile holds or changes them.

---

## Controllers

A device's pad is a `WebControllerDevice` like any pad of the web controller, with the web controller's messages on `/play/pad`. Its name is `Remote Play: ` and the device's name, and its path is `web://play:` and the pad's name. It takes one of the listener's 16 client places (`WebControllerServer.MaxClients`), and the web controller's own count of clients leaves it out.

`RemotePlaySessions.OpenPad` rules on it. A device with a key needs the key too. A device that is kept and not blocked has its pad also while it neither asks nor watches, unless the user's last word on it was a no or a stop. A new one gets it with the picture. No pad opens while Remote Play is off or paused.

`InputService.GiveWatchersControllers` is **Automatic Virtual Controller**. Each controller of a device that watches gets one turn for each session. When no virtual controller uses it, it gets a new Xbox 360 one. A controller the user takes off its virtual controller stays off until its device starts to watch again. A full list of virtual controllers costs no turn: the controller waits for a free place. Everybody gets a new turn at the end of a profile switch and when the setting is turned on. Nothing takes such a virtual controller away again.

---

## Capture

`DisplayStream` runs one display. It looks for a new picture for up to 16 ms at a time, and for 4 ms while a viewer starts. While somebody looks, it switches the display on and keeps the display and the PC awake (`KeepAwake`). Windows draws nothing for a display that is off, and Windows 10 can put a PC to sleep whose display is only kept on, so `SetThreadExecutionState` asks for both. While its thread runs, PadForge's work on the graphics card has Windows' High scheduling class.

`DisplayPictures` opens the display in one of two ways:

- `DisplayDuplication` is Desktop Duplication, the first choice.
- `DisplayGraphicsCapture` is Windows.Graphics.Capture. It is there for displays that Desktop Duplication does not open, as on some laptops with two graphics cards or while four other programs have it already. Its pictures come about 3 ms later.

The capture has a Direct3D device of its own. The picture it keeps is shared with the encoders' device by a keyed mutex. `AcquireNextFrame` holds its device's lock while it waits, and with one device for both an encoded picture came out 16 to 98 ms late.

The lighting's screen capture needs the same duplication. While Remote Play reads a display, the lighting gets small pictures of it from here instead, at most 30 a second and after the viewers' ones. See [Screen Color Internals](screen-color-internals.md#while-remote-play-reads-the-display).

`PictureWork` is a set of shaders. They turn the picture of a rotated display, bring HDR down to SDR, shrink, draw the pointer at one to five times its size, and write NV12 in BT.709 with limited range.

What happens when there is no picture:

| Case | What follows |
|---|---|
| Windows keeps the desktop to itself for 1 second (a security prompt, the lock screen) | `Held`. The device hears `held`, and the last picture stands. |
| The PC has no display for 8 seconds | The session ends with `NoScreen`. |
| The display cannot be read for 8 seconds | `Failed`. |
| Three failures in 10 seconds | `Failed`. |

A capture that is lost is opened again at once. When that fails, the next try comes 20 ms later, and each one after it waits twice as long, up to 1 second.

---

## Size, rate and pace

`PictureRules.cs` holds the rules, and none of them needs a graphics card to test.

| `RemotePlayQuality` | On the page | On the graphics card | On the processor |
|---|---|---|---|
| `Best` | **Best Picture** | The display's size, 120 a second, 50 Mbit/s | 1080 lines, 30 a second, 20 Mbit/s |
| `Balanced` | **Balanced** | 1080 lines, 60 a second, 20 Mbit/s | 720 lines, 60 a second, 10 Mbit/s |
| `Fastest` | **Least Delay** | 720 lines, 120 a second, 10 Mbit/s | 720 lines, 60 a second, 10 Mbit/s |

These are upper bounds. The picture is never larger than the display or than the device's screen, and no more pictures go out than the device can show.

`PicturePace` decides when a picture goes. A change goes at once. A display that stands still gets repeats after 100 ms, until the picture is sharp or 2 seconds have passed. After that nothing is sent until something changes.

`PictureLines` picks the size for the rate: 2160, 1440, 1080, 720, 540 or 360 lines, at 0.045 bit a pixel. Fewer lines come after one second of too little rate in motion, more after five seconds of enough. `PictureRate` corrects what the encoder is asked for by what came out of it. `PictureQp` picks how coarse each picture of the software encoder is, since that one takes a number and follows no rate.

---

## Encoders

Each viewer has an encoder of its own, so one slow device costs the others nothing. `StreamViewer` makes it on the pool, where opening one takes 50 to 150 ms, while the present one goes on.

`HardwareEncoder` drives the H.264 encoder of the card the display is on, through Media Foundation's asynchronous transform. It asks for constant rate with a buffer of two pictures, no B pictures, no key frames but the wanted ones, and speed before quality. Each property that an encoder refuses is named in the diagnostic log with the encoder's own name. Encoders are activated under one lock. When two threads loaded NVIDIA's for the first time at once, one of them got `E_UNEXPECTED` now and then. One that does not close within 6 seconds is left behind.

`SoftwareEncoder` is Windows' own encoder on the processor. It is used when the card has none or keeps failing.

The way down and back up:

1. An encoder that fails is made again.
2. Three failures within a minute, or a card with no encoder: the processor takes over.
3. Three more there: the session ends with `Failed`.
4. After 60 seconds the card gets another try, and each further one waits twice as long. A card that has no encoder is not tried again.

A key frame has to come within three pictures of the request, or the encoder counts as failed. A viewer whose page rests lets go of its encoder. A picture that would only wait in the line is not made at all.

`H264Headers` completes the parameter set the encoder writes: it says that no picture is reordered, so a player waits for none, and names the colors as BT.709.

Windows N editions have no Media Foundation before the Media Feature Pack is installed. `MediaFoundation.IsHere` is false there, and the session ends with `Failed`.

---

## Sound

`PcSound` captures once and encodes once for everybody who listens. `SoundCapture` is a WASAPI loopback of the default output at 48 kHz in stereo, and a silent stream keeps it going while nothing plays. `RtpOpus` makes packets of 10 ms at 128 kbit/s.

A loopback of an output is taken after that output's volume wherever the output has no volume control of its own. On such an output that is turned down or muted, `SoundCapture` takes the loopback of all programs instead, which Windows has since Windows 10 version 2004. That sound is at its full level, and it holds what plays on the PC's other outputs too.

A gap of more than 30 ms is filled with silence. When the default output changes, the capture moves to the new one after 200 ms. With no output, or while one program keeps it for itself, it tries again each second.

---

## Sending

`MediaSender` is one connection's sending end. It has a path (`IRtpPath`), which is an `RtcPeer` or a stream of Remote Link, and nothing in it knows which.

- A packet gets its number, its time and its place in the history when it leaves, not when it is made. Under AES-GCM two texts must never go out under one number.
- `SendHistory` keeps the last 2,048 packets of the picture. One the browser asks for goes out again in two copies, since a repair can get lost as well. A second request within one round trip is passed over.
- A key frame goes out at most every 300 ms, however many are asked for.
- Sound does not wait in the line.

`PacketLine` spaces the packets out at 1.25 times the measured speed, repairs first. Without it a large picture leaves as one burst, and a switch with a small buffer drops the end of it.

`RateControl` works from the browser's transport-wide feedback, a list of when each packet arrived. It starts at 8 Mbit/s and never goes under 300 kbit/s.

- The queue on the way is the least wait of the last 35 ms, over the base delay of the last 10 to 20 seconds.
- The rate falls when two lists in a row show a queue over 12 ms, when one shows three times that, or when more than 10 % of the packets are lost beyond the share the network always loses. It goes to 50 to 90 % of what arrived.
- The rate more than doubles in a second, up to what the network carried last. Beyond that it waits 1 second after a fall, and twice as long each time the network turns out to carry no more, up to 8 seconds.
- When somebody else fills the line, sending less does not shorten the queue. The limit then rises, up to 400 ms.
- Loss without a queue is tried out: the rate falls for a moment and comes back when that did not help. A radio that loses packets all the time keeps its rate.
- A second without any feedback halves the rate.

---

## WebRTC

`RtcSocket` is one UDP port on one address of the PC, for every browser that came in there. The first byte of a datagram says what it is (RFC 7983): STUN, DTLS or RTP. The user name in the first STUN message tells which browser it belongs to.

| Part | What PadForge does |
|---|---|
| ICE | It is the lite side with one host candidate, the address the page came in on. No STUN or TURN server is asked. An IPv6 link-local address cannot go into an answer, so `HostAddress` takes the IPv4 address of the same network card. |
| DTLS | The PC is the server, in version 1.2, the newest BouncyCastle has for datagrams. The certificate is an ECDSA P-256 one, made once for each run of PadForge. The browser's certificate has to have the fingerprint its offer named. |
| SRTP | `AEAD_AES_128_GCM` where the browser takes it, `AES128_CM_HMAC_SHA1_80` where it does not. |
| SDP | `SdpOffer` reads the browser's lines and `SdpAnswer` picks from them: H.264 with packetization mode 1 in the best profile offered, Opus, `transport-cc` feedback, and retransmission (`rtx`) where it is offered. |

A peer has 8 seconds to connect and ends after 10 seconds of silence. When none of the browser's checks arrived in the 8 seconds, it ends with `RtcEnd.Unreachable`, and the page says that the picture did not get through. When they did and the handshake failed, that is `NotSecured`, and the session ends with `Failed`. Either one ends the session only when somebody looks at the page: a phone that is locked cannot finish a connection, and it makes a new offer when it is back.

---

## Over Remote Link

Two paired PCs can carry the same stream without a browser. The code answers such a request on the PC that is watched. No part of the app makes one: nothing calls `LinkServer.OpenTalk`.

Both PCs have to know Remote Play. A PC says so in the third byte of its Remote Link capabilities, and an older one is never sent anything of it.

### The talk between two PCs

It has the same JSON messages as the page's socket. `LinkTalks` carries them in Remote Link's message kind 10, one at a time. Each is sent again every 500 ms until the other PC has heard it, and the talk ends when that takes 5 seconds. A talk also goes over a relay.

### The stream between two PCs

It has datagrams of a kind of its own, 13 (`LinkStream`, `LinkCarrier`). Each is sealed with ChaCha20-Poly1305 under a key that comes from the link's, with a 32-bit counter and a time, and a window of 1,024 numbers keeps out copies. The PC that sends waits 5 seconds for the first sign of the other one. After that, 2 seconds of silence end the stream and its talk. While a stream runs, the link's socket has larger buffers, 2 MB on the watching side and 1 MB on the other.

It takes the direct way alone. A relay never carries a picture, because the picture would stand in front of the controllers and of the offers that end the relayed state.

`RemotePlayLink` answers on the PC that is watched. A linked PC that shows the picture itself gets a stream. One that passes on the page of a browser behind it gets the talk alone, and that browser connects to this PC directly.

<!-- GAP: the window that watches another PC. What goes here: who opens the talk (LinkServer.OpenTalk), LinkWatch and its states, StreamReceiver, SoundQueue, the window's threads, its decoder and its fallbacks. -->

---

## The port and the firewall

The picture leaves from the web port's number on UDP, on the address the page came in on. The page itself has the same number on TCP.

`InputService.OpenPlayPort` writes the inbound firewall rule `PadForge Remote Play` for UDP at that port. It is written again for a new port and never taken away. The web controller's own rule covers TCP.

`RemotePlayHost.PortHeld` tells the interface when another program or Windows has the port. For TCP the reason comes with the listener's status (`ShowPlayAddress`). While its port is taken, the listener tries again every 3 seconds, and `ShowWhyNoPlayPage` keeps the reason on the page.

A profile holds a web port too. `DashboardViewModel.TakeProfileWebPort` takes it at a switch. While Remote Play is on, the port in use stays, since a phone keeps the address it knows, and the profile's own waits in `ProfileWebPort`. The profile is saved with that one, and it counts the next time the profile is applied without Remote Play. A port the user sets is both.

---

## Signs at the PC

| Sign | Where |
|---|---|
| The mark in the title bar, with the number of devices | `MainWindow.Automation.cs`. It is hidden on the pages that name the devices themselves. |
| The red dot on the tray icon, its text, and **Stop Remote Play** in its menu | `MainWindow.RemotePlay.cs` |
| The note `Watching this PC: {0}` over a game | `InputService.ShowWatchedOverlay`, drawn by `ProfileSwitchOverlay` for twice the notes' duration. No setting turns it off. |
| **Watching Now** and **Waiting for You** on the Remote Play page, and the request card above all windows, whichever page is open | `RemotePlayPage.cs`, `RequestItem.cs`, `RequestCard.xaml` |

---

## What a program may do

The switch asks the user first when a program turns it on. Turning it off asks nothing, and neither does a new **Web Controller Port**: a control whose reason is the network asks only when it is turned on (`AssistantCatalog.AskFor`). The address, **Automatic Virtual Controller**, **Pause**, **Stop All** and each **Stop** are free. What gives a right belongs to the user: the answers on a card, **Resume**, **Stop and Block** and everything on the **Devices** card. `PadForge.Tests/ReachSnapshot.json` lists the class of each control.

Two guards back that up. A control that gives a right carries `common:OwnOutputGuard.Refuses="True"`. `ProgramInputGate` then leaves out clicks and keys that PadForge itself makes, while a program drives PadForge, while a device of Remote Play has a pad here, while one that watches may control this PC, and for 3 seconds after PadForge's own touch. Without it, a phone's pad with a mouse mapping could press **Allow** for the next phone.

A program that undoes its own changes cannot turn Remote Play on again that way: `AssistantUndo.UndoNewestOf` refuses the undo. **Undo** on the **Activity** card is the user's own press and puts everything back. See [Driving PadForge with a Program](../features/automation.md).

---

## Diagnostics

Every part writes to `SdlDiagLog` under `REMOTE PLAY` and a word of its own. [Logs and diagnostics](../troubleshooting.md#logs-and-diagnostics) says how to keep that log.

| Line | From |
|---|---|
| `picture:` | Capture: which way opened a display, and what went wrong |
| `encoder:` | The encoder's name, size, rate and profile, the properties it refused, and why one was given up |
| `sound:` | Whether it hears the default output or all programs, and what failed |
| `sending:` | The sending thread's errors |
| `network:` | A port that did not open, a socket's errors |
| `handshake:`, `closed:` | A fault in PadForge's own code there. A browser that does not connect or goes away writes nothing. |
| `stream:`, `talk:`, `link:` | Faults on Remote Link's side |

None of these lines has a device's name, address or key. The web listener's line about a pad that went silent says `WEBGP deadline Remote Play` for one of these. The engine's line about any device that goes, `DEV -`, has the pad's name, and that is the watching device's. The Problem Recorder leaves device names and hashes out of a recording.

---

## Tests

The tests are in `PadForge.Tests`. None of them opens a real browser, plays or records a sound, or touches the desktop. The table names files. Two of them hold a part of a class with another name, which matters for a test filter: `RemotePlayControllerTests.cs` is `RemotePlayWiringTests`, and `LinkServerRemotePlayTests.cs` is `LinkServerTests`.

| File | What it runs on |
|---|---|
| `RemotePlaySessionsTests` | A clock the test turns |
| `RemotePlayWebTests` | The real listener on the loopback address |
| `PageSocketTests` | A made-up socket that behaves as `HttpListener`'s does, and real ones on the loopback address |
| `RemotePlayPageTests` | The page's own scripts in the Jint interpreter, with made-up elements, sockets, video, clock and storage |
| `RemotePlayRtcTests` | The RFCs' test vectors, and a whole connection on loopback |
| `RemotePlayRateTests` | Simulated networks and time |
| `RemotePlayMediaTests` | A made-up path that keeps every packet |
| `RemotePlayPictureTests`, `RemotePlayViewerTests` | Windows' software renderer, made-up encoders and a made-up display |
| `RemotePlaySoundTests` | A made-up sound |
| `RemotePlayHostTests` | Made-up displays, and UDP ports on the loopback address |
| `RemotePlayLink*Tests`, `LinkServerRemotePlayTests` | Two ends in one process, over simulated networks or loopback sockets |
| `RemotePlayWiringTests`, `RemotePlayControllerTests` | `InputService` with stand-ins |
| `RemotePlaySettingsPageTests`, `RequestCardTests` | The page's view model and the request card, with real sessions on a clock the test turns |
| `RemotePlaySignsTests` | The title bar's mark, the tray icon and its menu, and the note over a game on a display far off the real ones |

`TestHostFences.cs` closes what a test must not reach: the desktop's input, the screen, Media Foundation, the sound devices, the firewall and the network outside the PC. A part that is new needs its own seam or fence. What exists: the constructor of `RemotePlayHost` takes the displays, the viewer's way to a display and the sound, `StreamViewer.EncoderMaker` makes the encoders, `RemotePlaySessions` takes a `TimeProvider`, and `InputService` has `PlaySessions` and `PlayFirewall`.

No harness in the repository drives a real browser.

---

## What must not break

- While nobody watches there is no thread of Remote Play, no capture, no encoder and no open UDP port. All that may run is a one-shot timer, a card's or a pause's for example.
- The lock order, and no waiting in a member of `IRemotePlayStream`.
- No token goes to the socket inside a `PageSocket`.
- The capture keeps a device of its own.
- One viewer's encoder trouble stays that viewer's.
- The browser's key travels over HTTPS alone and is kept as a hash. Nothing a page sends goes into a log line of Remote Play.
- The checks of `Host` and `Origin` in `Judge`.
- Each control that gives a right refuses PadForge's own output and belongs to the user in the reach catalog.
- `RemotePlayWeb.Files` follows what `play.html` links, `ENDS` follows `RemotePlayEnd`, and `play_client.js` has the names of `RemotePlayView`.
- No packet number goes out with two texts under one SRTP key.
- A stream never takes a relay.
- A profile leaves the port in use alone while Remote Play is on, and is still saved with its own.

<!-- GAP: touch, mouse and keyboard from a watching device. What goes here: the messages behind the input flag (PlayPageInput, play_input.js), RemotePlayInput, TouchOutput and its thread, the release of what is held down when a device goes away, and Consume Mapped Inputs. Their tests go into the table above: PlayPageTouchTests with PageScript.cs, RemotePlayInputTests, RemotePlayLinkInputTests, TouchOutputTests. -->

<!-- GAP: the mute of this PC while somebody watches. What goes here: which outputs are muted, who sets them back, and what follows a crash. -->

<!-- GAP: play from outside the home network. What goes here: how a device finds the PC and which way the picture takes. -->

<!-- GAP: the "Last updated" line of this page. -->

---

## Related pages

- [Remote Play](../features/remote-play.md): the user guide for this feature.
- [Services Layer](services-layer.md): `InputService` and the web listener.
- [Remote Link Internals](remote-link-internals.md): the link that a stream between two PCs runs beside.
- [Screen Color Internals](screen-color-internals.md): the lighting's screen capture, which shares the display with Remote Play.
- [Settings and Serialization](settings-and-serialization.md): the four settings and the kept devices.
