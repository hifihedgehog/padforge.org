# Remote Play Internals

*How the PC's picture and sound reach a browser or another PC, and how controllers, fingers, a mouse and a keyboard act on the PC from there: the page and its sockets, the sessions that decide who may watch, capture, encoders, sound, pacing, PadForge's own WebRTC code, the same stream over Remote Link, and the window that shows it.*

This is the developer-side companion to [Remote Play](../features/remote-play.md) (the user guide).

---

## Layout

`PadForge.Engine/RemotePlay/` holds what touches no display, no sound output and no window: packets, pacing, WebRTC, the messages for touch, mouse and keyboard, and the stream and the talk over Remote Link. `PadForge.App/Services/RemotePlay/` holds capture, encoders, sound, the sessions and the page's routes. Its folder `Watch` is the other side, a window that shows another PC.

| Area | Files |
|---|---|
| Who may watch | `RemotePlaySessions.cs`, `RemotePlayStore.cs`, `RemotePlayData.cs` |
| The page on the PC's side | `RemotePlayWeb.cs`, `RemotePlayTalk.cs`, `PageSocket.cs`, `WebControllerServer.cs` (`ServePlayAsync`, `TalkAsync`) |
| The page in the browser | `WebAssets/play.html`, `WebAssets/js/play_client.js`, `play_picture.js`, `play_input.js`, `play_touchpad.js`, `play_mouse.js`, `play_keys.js`, `pad_widgets.js`, `pad_fit.js`, `gamepad_map.js`, `fullscreen.js`, `WebAssets/css/pad_widgets.css` |
| Each viewer's stream | `RemotePlayHost.cs`, `RemotePlayStream.cs`, `Picture/StreamViewer.cs`, `Picture/PictureRules.cs` |
| Capture | `Picture/DisplayStream.cs`, `DisplayPictures.cs`, `DisplayDuplication.cs`, `DisplayGraphicsCapture.cs`, `PictureWork.cs`, `CursorShape.cs`, `StreamGpu.cs` |
| Encoders | `Picture/HardwareEncoder.cs`, `PictureFeed.cs`, `SoftwareEncoder.cs`, `MediaFoundation.cs`, `H264Headers.cs`, `HevcHeaders.cs`, `HevcSets.cs`, `SetBits.cs` |
| Sound and the PC's mute | `Sound/PcSound.cs`, `Sound/SoundCapture.cs`, `Sound/PcMute.cs`, `Sound/PcOutputs.cs` |
| Touch, mouse and keyboard of a device | `RemotePlayInput.cs`, `RemotePlayDesktop.cs`, `Common/Input/TouchOutput.cs`, `PadForge.Engine/RemotePlay/PlayPageInput.cs`, `PlayKeyPlaces.cs`, `PlayTouch.cs`, `PadForge.Engine/Common/OwnTouch.cs` |
| Packets and pace | `PadForge.Engine/RemotePlay/Media/` |
| WebRTC | `PadForge.Engine/RemotePlay/Rtc/` |
| Over Remote Link | `RemotePlayLink.cs`, `PadForge.Engine/RemotePlay/Link/`, `PadForge.Engine/RemoteLink/LinkServer.RemotePlay.cs` |
| The window that shows another PC | `Watch/`, `Views/WatchWindow.xaml`, `Views/WatchBar.xaml`, `Views/WatchPictureSettings.xaml`, `PadForge.Engine/Common/InputCapture.cs` |
| The addresses a device opens | `Services/PcAddresses.cs` |
| Wiring and screens | `InputService.RemotePlay.cs`, `ViewModels/RemotePlayPage.cs`, `ViewModels/RequestItem.cs`, `ViewModels/DashboardViewModel.RemotePlay.cs`, `MainWindow.RemotePlay.cs`, `Views/ExtrasPage.xaml`, `Views/RequestCard.xaml` |

PadForge has no WebRTC library. `Rtc/` is code of its own for one job: it sends one picture and one sound to a browser that came in over the web port. Three packages do the rest. BouncyCastle has the DTLS handshake and the cipher of the link's stream, Concentus has Opus, and NAudio reaches the PC's sound.

---

## From the display to the browser

1. The page at `/play` opens the web socket `/play/socket` and says `ask`.
2. `RemotePlaySessions.Ask` finds out which device it is. A new one gets a card at the PC. One the user set to **Always Allow** starts at once.
3. The page makes a WebRTC offer that only receives. `RemotePlayHost.Answer` opens a UDP port on the address the page came in on, makes an `RtcPeer` from the offer and a `RemotePlayStream` on top of it. The answer goes back over the socket. The display and the encoder open now, while the browser still connects.
4. `RtcPeer` goes through ICE and the DTLS handshake. Then `RemotePlayStream.Start` starts the `MediaSender` and, where the device wants it, the sound.
5. `DisplayStream` captures the display the device picked. For each viewer `PictureWork` shrinks the picture to that viewer's size, draws the pointer over it and writes it as NV12, on the graphics card.
6. `StreamViewer` gives it to the viewer's own encoder.
7. `MediaSender` cuts the picture into RTP packets, HEVC with `RtpH265` and H.264 with `RtpH264`, and `PacketLine` lets them go at the pace `RateControl` sets.
8. `RtcPeer` seals each packet and `RtcSocket` sends it.
9. The browser's reports come back on the same port. They change the rate, and the rate changes the size and the quality of the next pictures.

A controller's input takes another way, the web socket `/play/pad`. It works before the picture starts and after it stops. What fingers, a mouse and a keyboard do on the picture comes with the talk, on `/play/socket`.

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
| `PadForge.TouchOutput` | One for all devices, from the first touch on | Above normal | `TouchOutput.cs` |
| `Remote Play watch` | One for each window that shows another PC | Highest, and time critical while a decoder starts | `WatchPlayer.cs` |
| `Remote Play refresh` | One for each of those windows, a new one on another display | Highest | `WatchDisplay.cs` |
| `Remote Play speaker` | One for each of those windows | Normal | `WatchSound.cs` |
| `Remote Play keyboard and mouse` | One for each of those windows, from the first click into its picture on | Above normal | `WatchCapture.cs` |

Each begins with its first user and ends with its last, so none of them runs while nobody watches. `PadForge.TouchOutput` alone stays, and it sleeps while no finger is down. A window's sound is played on a thread of NAudio's, which `Speaker.cs` raises to Highest. The sessions have no thread. Their waits are one-shot timers of a `TimeProvider`, which the tests replace.

Locks go in one order: the one of `RemotePlaySessions`, then a `RemotePlayStream`'s, then the one of `RemotePlayHost` or `PcSound`. The members of `IRemotePlayStream` are called with the sessions' lock held, so none of them may wait. The host never calls the sessions with its own lock held. `MediaSender` has an order of its own: the sender, the line, the rate.

The lock of a `RemotePlayInput` comes after those of the sessions and the stream. Under it only `TouchOutput` and PadForge's output queue are called, and neither waits. On the watching PC the hook's thread takes the lock of `InputCapture` and then the one of `WatchCapture`, which only puts a word into a queue.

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
| `offer` | `turn`, `sdp`, `stream` | A WebRTC offer, and the room for the picture as in `view`. Without `stream` that is 1920 by 1080, 60 a second, in H.264. |
| `view` | `view`, `stream` | `view` is what the user of the device picked in its menu. `stream` has the `width` and `height` the picture has room for now, the most pictures a second, its `rate`, and in `codecs` what the device decodes. A page sends it when the device [cannot keep up](#a-device-that-cannot-keep-up). A linked PC does so as well, and also when its window has another size, another refresh rate or another list of `codecs`. |
| `rest` | `on` | Nobody looks at the page now, or somebody does again. |
| `pointer` | | The page asks whether the PC shows its pointer. |
| `touch`, `mouse`, `button`, `wheel`, `key`, `text`, `hold`, `letGo` | | [Touch, mouse and keyboard](#touch-mouse-and-keyboard) has them. |
| `leave` | | The device stopped. |

Each entry of `codecs` has `hevc` or `h264` as its `codec`, and the `width` and `height` of the largest picture that the device decodes in it. The one it wants comes first, and HEVC goes only to a device that has it there. `asIs` with `true` beside them says that the decoder takes that size as it is and not turned by 90 degrees. Without the list the device gets H.264 alone.

The PC says:

| `type` | Fields | Meaning |
|---|---|---|
| `waiting` | `pc`, `seconds`, `resume`, `pad`, `view`, `kept` | A card is up, for that many more seconds. `kept` says whether the device is on the PC's list, so the page can say where **Control This PC** is. |
| `allowed` | The same, with `input` and `displays` | The device may watch. `displays` has an `id`, `width`, `height` and `main` for each display. |
| `choices` | `pads` | The pads built on this PC. It comes once, after the first message that names a pad. |
| `answer` | `turn`, `sdp` | The answer to the offer of that number. A page that has made another offer since drops it. |
| `held` | `on` | Windows keeps the desktop to itself, or no longer. |
| `input` | `on` | The user changed whether the device may control this PC. |
| `pointer` | `shown`, `x`, `y` | Whether the PC shows its pointer, and where in the picture it is. It comes when the page asks, and once when a program hides the pointer or shows it again. |
| `released` | | The PC heard nothing of the device for a second and let go of everything it held. [Letting go](#letting-go) says what the page does. |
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
| `QuestionGrace` | 10 s | How long a card stays after its page went away, and an allowed session after the PC slept. |
| `Grace` | 2 min | How long an allowed session waits for its connection. |
| `FirstWait` | 30 s | The wait after a first no. It doubles up to six times, to 32 minutes. |
| `NoLife` | 1 h | How long an address keeps its count of noes. |
| `MostStopped` | 16 | Stopped sessions whose token is remembered. |

A no counts against the address, so a browser that drops its cookie is still the same asker. A linked PC counts by its fingerprint. The first card nobody answers costs no wait, and from the second one on it counts as a no does.

The waits are measured on a clock nobody can set. A pause alone ends at a time of day, because it holds through a restart of PadForge.

A PC that sleeps does not hear that a device goes away. So `App.OnPowerModeChanged` calls `RemotePlaySessions.Asleep` and `Awake`, and `Awake` drops every connection from before the sleep. Each of those sessions has `QuestionGrace` to come back, or less if less was left. The page's socket is cut and a linked PC's talk ends, so both ask again by themselves if they are still there. A device can also wake the PC over the network and watch before anybody sits down at it. Windows reports the wake only when somebody does, so a session that connected during the sleep goes on.

### Answers, stops and ends

The three permissions are `RemotePlayPermission.Ask`, `Always` and `Never`, which the interface calls **Ask Every Time**, **Always Allow** and **Never Allow**.

**Allow** keeps the device as `Ask`, together with the choice in **Let It Control This PC Too**. For a new device that box is checked at first when its page came over HTTPS. It is empty over plain HTTP and for a linked PC, since neither brings a key. For a kept one it is as the user left it. **Gamepad Only** of the pairing (`PeerTrust.GamepadOnly`) limits the controllers of Remote Link and says nothing about this box. With **Remember for This Device** ticked, **Allow** makes it `Always` and **Don’t Allow** makes it `Never`. A page over plain HTTP brings no key, so nothing of it is kept and its card has no such box.

`RequestCard` comes up over whatever the user is doing, so a press on it counts only once the question has stood for the double-click time. While a dialog of PadForge is open the card stays hidden, and its time runs on.

`Stop` ends one session and remembers its token, so a page that was away at that moment does not come back by itself. `Refused`, `Stopped` and `Blocked` end the device's pad with the picture. A kept browser's pad then stays shut (`_shut`, `PadShut`), however often its page is loaded, until the user's next yes or a change of its dropdown. `StopAll` also shuts the pads of kept devices that only play. `StopPlain` ends every session that came by the plain address. That happens for a new access code, and when the listener starts without that address or with one that only this PC can open. After a new code a page that watches or waits still hears that it was stopped, and its line has 2 seconds to close (`Farewell`). The old code counts for nothing from the moment it is replaced: a page that has not asked yet is cut at once, and an ask that comes in at that moment is stopped. `StopPeer` ends every session of a linked PC that the user removed, and a request of it that is read afterward is refused. `Pause` ends everything and refuses every device until its time is over.

`Changed` and `PauseChanged` are raised on the thread that made the change. The interface goes over to its own thread before it reads `Entries`.

### The devices that are kept

`RemotePlayStore` holds at most 32 devices. When it is full, the `Ask` device that has not watched for the longest time makes room. When all 32 are `Always` or `Never`, a new device is allowed and not kept. A browser is found by its key's hash and a linked PC by its fingerprint. Each device has an ID of 12 characters, which is also the name of its pad.

The page says a name each time it asks, and a kept browser takes it (`RemotePlaySessions.NameOf`). It keeps the one it has when the page gives none, or gives only the kind of device that already stands behind a person's name, since Safari forgets the name typed on the page. A blocked browser and a linked PC keep theirs. An iPad and an iPhone that asks for desktop websites both say that they are a Mac. `deviceName` in `js/play_client.js` tells them apart by the shape of the screen.

What the device picked in its menu is kept with it (`RemotePlayView`: quality, sound, display, pointer size, fit, what a finger does, pad, pad opacity, and whether the picture starts as the page opens). The PC keeps it because Safari deletes what a page stores after seven days without a visit and leaves the cookie. The names of the values are the same in `RemotePlayView` and in `play_client.js`, and a value of the wrong kind is ignored on both sides.

The settings are in [Settings and Serialization](settings-and-serialization.md): `EnableRemotePlay`, `RemotePlayNewController`, `RemotePlayMute`, `RemotePlayDevices` and `RemotePlayPausedUntil`, and with them two lists PadForge keeps for itself, `RemotePlayMutedOutput` and `RemotePlayPcs`. They belong to the PC. No profile holds or changes them.

---

## Controllers

A device's pad is a `WebControllerDevice` like any pad of the web controller, with the web controller's messages on `/play/pad`. Its name is `Remote Play: ` and the device's name, and its path is `web://play:` and the pad's name. It takes one of the listener's 16 client places (`WebControllerServer.MaxClients`), and the web controller's own count of clients leaves it out.

`RemotePlaySessions.OpenPad` rules on it. A device with a key needs the key too. A device that is kept and not blocked has its pad also while it neither asks nor watches, unless the user's last word on it was a no or a stop. A new one gets it with the picture. No pad opens while Remote Play is off or paused.

`InputService.GiveWatchersControllers` is **Automatic Virtual Controller**. Each controller of a device that watches gets one turn for each session. When no virtual controller uses it, it gets a new one of the type Xbox, whose preset is `xbox-series-xs-bt`. A controller the user takes off its virtual controller stays off until its device starts to watch again. A full list of virtual controllers costs no turn: the controller waits for a free place. Everybody gets a new turn at the end of a profile switch and when the setting is turned on. Nothing takes such a virtual controller away again.

---

## Touch, mouse and keyboard

What somebody does on the picture comes as messages of the talk. Places run from 0 to 65,535 across the picture and down it, so nobody needs the other side's resolution.

| `type` | Fields | Meaning |
|---|---|---|
| `touch` | `at` | What fingers did at one moment, each as `[finger, phase, x, y]`. A finger has a number from 0 to 9. The phase is 0 for down, 1 for a move, 2 for up and 3 for canceled. |
| `mouse` | `x`, `y` or `dx`, `dy` | The pointer goes to a place, or moves by the mouse's own counts. |
| `button` | `button`, `on` | The browser's numbers: 0 left, 1 middle, 2 right, 3 back, 4 forward. |
| `wheel` | `x`, `y` | 120 to a notch, above 0 to the right and away from the user. |
| `key` | `code`, `on` | A key by its place on the keyboard, the browser's `KeyboardEvent.code`. |
| `text` | `text` | Characters without a key, as a phone's keyboard gives them. |
| `hold` | | Something is still down. It comes every 250 ms while that is so. |
| `letGo` | | The page was left, so everything goes up. |

`PlayPageInput.Give` reads them and drops what cannot be. `PlayKeyPlaces` has the scan code of each `code`, without Power, Sleep and WakeUp.

### In the browser

`play_input.js` reads the fingers and zooms the picture, `play_touchpad.js` makes a mouse of them, `play_mouse.js` reads a real one, and `play_keys.js` has the keyboards and the row of keys. `play_client.js` tells them whether the right is given (`given`) and whether a touch was meant for the pad (`missed`).

While the page says **Tap the picture for sound** or **Click the picture for sound**, the next press starts the sound and the PC hears nothing of it (`forSound`). That goes for one tap or one click of the left button, also when the browser gives no sound for it, as an iPhone does after a slide. Keys and the right button always go to the PC.

A phone's keyboard writes into a text field that nobody sees, and `read` in `play_keys.js` sends what changed there: Backspaces from the PC's caret back to the change, then the new text. Backspace on a phone needs something to delete, so the field begins with a filler the PC never got. Only a Backspace that takes the filler alone counts. An emoji with its skin tone and all that is joined to it, a flag and a keycap each cost one Backspace, as in Chrome and Edge. Three cases stay wrong:

- A text box of Windows or WPF takes some emoji apart. One Backspace leaves a rest there, and the next one takes that.
- A program that completes text by itself, such as an address bar or Word, has other letters before its caret than the page knows of. A later correction deletes the wrong ones.
- An Android keyboard's suggestion that only shortens an older word looks like a Backspace, so it takes letters at the PC's caret.

Windows tells a browser of Print Screen only when the key comes up. The page then presses and releases it on the PC, once. With the Windows key held it stays on the watching computer, until the browser's keyboard lock gives the page both in full screen.

`placeBar` counts the room for the small buttons without what a phone's notch and its bottom line take. On an iPhone with a notch that opened the page from its Home Screen and lies sideways without the pad, too little is left beside the picture. The buttons then cover a narrow strip at the picture's right edge.

### On the PC

`RemotePlayInput` does what they say, on the display the device sees. Each connection has one (`RemotePlayStream.Input`). It counts while `On`: the user lets the device control this PC, its connection is there, and somebody looks at the page (`RemotePlaySessions.Reach`).

- Fingers go to `TouchOutput`. Windows takes a touch in frames, and each one holds every finger that is down. All devices share the ten fingers that one program has. A finger that keeps still is said again every 100 ms, or Windows ends its touch. While 32 frames wait, no further finger goes down.
- The mouse, keys and text go into the queue that all of PadForge's keys and clicks wait in, so their order is kept. While 262,144 events wait there, a device adds none but ups.
- A key goes by its scan code, and Windows finds what the layout of the window in front has at that place. A few places are another key to Windows when a program names them, the right Shift and Num Lock for example. Those go by their virtual keys.
- A character goes as itself. While the device holds Ctrl, Alt or the Windows key it goes as its key, because a program takes Ctrl+C from two keys only.
- While a program hides the pointer, a place does nothing, since a game would turn its view by the way to that place. The page hears of it (`pointer`). A click then locks the mouse in the browser, and the page sends `dx` and `dy`.

`RemotePlayDesktop` is what Windows says of the desktop: where a display is, whether the pointer shows, and the layout. A test has one of its own.

### Letting go

Nothing a device holds may stay down when it is gone. A page that holds something sends `hold`. After one second without a word (`Silence`) everything goes up. The same happens when the right is taken, when the page rests, when the picture ends, when the device picks another display, and with `letGo`. Text that is still on its way goes on when the page is only left, since a phone's keyboard hands over the last word in the moment it closes. Where the user stopped the device, its session ended or it fell silent, `InputManager.TakeBack` also drops what it said and Windows has not got yet (`RemotePlayInput.Revoke`). All connections of a session share one mark for that (`RemotePlaySession.Cause`), so it reaches the text of an earlier one too.

After a silence the page hears `released` and lets go as well (`letGo` in `play_client.js`): the row of keys, the attached keyboard, the fingers, and the mouse with its lock. A key that is still down there only repeats, and a repeat of a key that the page does not hold counts for nothing. So it takes a new press, and one click into the picture locks the mouse again.

Fingers end as canceled, so nothing is tapped. While Alt or the Windows key is held, a tap on Ctrl comes first, since either one alone opens a menu as it goes up.

A crash of PadForge lets go too, and so does an end without closing its window. `InputService.PanicQuiesceOutputs` calls `EndWatchersNow`, which ends every session and sends what waits in the output queue, before the PC gets its sound back. That runs on a thread of its own, and the crash waits half a second for it at most, because a lock it needs may be held for good. What a macro or a Keyboard + Mouse virtual controller holds is not part of it.

### PadForge knows its own output

The keys and the clicks carry PadForge's stamp (`InputHookManager.OutputTag`), so its hooks pass them, and they never come back as input of a mapping. Their cause is `OutputCause.Watching`, which counts as the user's own, so they also reach a program that runs as administrator.

A touch has no room for a stamp. `OwnTouch` tells it by the time: a mouse event that Windows made of a touch counts as PadForge's while a finger of PadForge's is down, and for 150 ms after the last one went up. [What a program may do](#what-a-program-may-do) says which controls take none of this.

Security prompts, the lock screen and Ctrl+Alt+Del are out of reach. Windows takes no key or click from a program there. A key or button that goes up meanwhile waits in the output queue and comes up once Windows takes input again. [Input Pipeline](input-pipeline.md#sendinput-helpers) has the rule, which covers all of PadForge's output.

---

## Capture

`DisplayStream` runs one display. It looks for a new picture for up to 16 ms at a time, and for 4 ms while a viewer starts. While somebody looks, it switches the display on and keeps the display and the PC awake (`KeepAwake`). Windows draws nothing for a display that is off, and Windows 10 can put a PC to sleep whose display is only kept on, so `SetThreadExecutionState` asks for both. For that time PadForge's work on the graphics card also has Windows' High scheduling class.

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
| The PC has no display for 8 seconds, counted from the moment somebody looks | The session ends with `NoScreen`. |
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

These are upper bounds. The picture is never larger than the display, the device's screen or the largest one its decoder takes, and no more pictures go out than the device can show. For an upright display the two sides of the screen and of the decoder's size change places. Where `asIs` says that a decoder turns nothing, its size stays as it is, and the picture of an upright display is no higher than that. A picture in HEVC is at least 384 pixels wide, also for an upright display in a small window, because AMD's newest encoders take none that is narrower (`PictureSize.Fit`).

The page finds out what its device can show with `PlayPicture.most`, once it has asked the PC. Chromium may hold a page for up to three seconds before it says what its graphics card decodes, and that time then passes while the PC's user reads the question. The page asks the browser about HEVC in the size of the screen, in 4096 by 2160 and in 1920 by 1080, and names the first size that gets a yes. It asks about each of them upright as well, because the PC sends an upright display upright. When the named size gets a no there, `asIs` goes with it.

Edge 159 offers no H.265 and gets H.264, which was tried on December 24, 2026. HEVC in Safari and in Chrome has not been tried.

The most bits a second follow the picture's size too (`QualityLimits.RateOf`): 0.2 bits for each pixel of each picture, 0.4 for `Best`, at least 1 Mbit/s and never more than in the table above. At 60 pictures a second that is:

| The picture | `Fastest` | `Balanced` | `Best` |
|---|---|---|---|
| 1280x720 | 10 Mbit/s | 11.1 Mbit/s | 22.1 Mbit/s |
| 1920x1080 | Not sent | 20 Mbit/s | 49.8 Mbit/s |

`PicturePace` decides when a picture goes. A change goes at once. A display that stands still gets repeats after 100 ms, until the picture is sharp or 2 seconds have passed. After that nothing is sent until something changes.

`PictureLines` picks the size for the rate: 2160, 1440, 1080, 720, 540 or 360 lines, at 0.045 bit a pixel in H.264 and 0.028 in HEVC, after libwebrtc's two tables. Fewer lines come after one second of too little rate in motion, more after five seconds of enough. The rate is counted for the pictures that come (`PictureRate.Often`), at 60 a second or more and never above the plan's number. So a game at 30 keeps its lines on a viewer that takes 120. `PictureRate` corrects what the encoder is asked for by what came out of it. `PictureQp` picks how coarse each picture is for an encoder that takes a number and follows no rate. Those are the software encoder and, for HEVC, the card's under Intel's older drivers.

### A device that cannot keep up

The network can be fine while the device's decoder is too slow, and then the picture comes later and later. The browser alone sees that. `look` in `play_picture.js` compares once a second how many pictures came with how many were decoded. A second counts when more than 20 came, fewer than 95 % of them were decoded, and nothing was lost on the way.

After three such seconds in a row the page asks for less. While it plays HEVC it leaves that out of its `codecs`, and the PC goes on in H.264 at the same size on the same connection. Chromium on Android says yes to HEVC also where the phone's processor decodes it. In H.264 the page asks for 60 pictures a second where more than 75 came, else for the next smaller picture of 1440, 1080, 720 or 540 lines, on the shorter side. Each change has three seconds before the count begins again. The PC hears it as the `stream` of a `view` message, and `RemotePlayStream.Fit` changes what the viewer gets.

A browser may also say that it decodes HEVC and show nothing of it. When pictures came in three seconds and none was decoded, the page leaves HEVC as well. Losses do not matter there, because `framesReceived` counts a picture only once it is whole and has those it builds on. Seconds without a picture in between do not matter either. HEVC comes back when the page is loaded again.

The page never climbs back by itself. Picking a quality, also the same one again, asks for the full picture (`pick` in `play_client.js`). Nothing of it is saved, so a page that is loaded again starts with the full picture as well.

- A decoder that is less than 5 % too slow is not noticed. `Fastest` helps there.
- A browser whose `getStats` has no `framesReceived` never steps down.
- The window that shows another PC has the same rule (`WatchLoad.cs`), and [one more reason to count a second](#the-picture). It keeps HEVC then, which only its graphics card decodes. When that decoder fails, the window goes on in H.264 and asks for HEVC again later.

---

## Encoders

Each viewer has an encoder of its own, so one slow device costs the others nothing. `StreamViewer` makes it on the pool, where opening one takes 80 to 220 ms, while the present one goes on.

`HardwareEncoder` drives an encoder of the card the display is on, through Media Foundation's asynchronous transform. That is the one for HEVC when the device decodes HEVC in hardware and names it first, else the one for H.264. HEVC goes out in its Main profile with one reference picture. The encoder is asked for constant rate, a buffer that holds the largest picture it is ever asked for (`Buffer`: two pictures' share of the rate, or four under a plan of 120), no B pictures, no key frames but the wanted ones, and speed before quality. One for H.264 that refuses constrained high (257) or constrained baseline (256) is asked for high (100) or baseline (66), which the same browsers decode. Each property that an encoder refuses is named in the diagnostic log with the encoder's own name. Encoders are activated under one lock. When two threads loaded NVIDIA's for the first time at once, one of them got `E_UNEXPECTED` now and then. One that does not close within 6 seconds is left behind.

Intel's HEVC encoder before driver 32.0.101.5762 stops when a constant rate changes. There the encoder is told how coarse each picture becomes (`ModeOf`, `PictureQp`), as in Chromium. An encoder that refuses a new rate keeps the one it has and is asked again with the next picture. The log has the first refusal.

On an RTX 5080 Laptop, at 1920 by 1080 and 60 pictures a second, a picture takes 1.3 ms in HEVC and 1.4 ms in H.264, the median of 600. With a picture that is hard to encode, HEVC has a PSNR that is 0.8 dB higher at 20 Mbit/s, 1.5 dB at 10 and 3.1 dB at 5. Both encoders take a rate that rises from 8 to 99 Mbit/s without being opened again, so no level is named to them. HEVC opens there at 8192 by 4320 and H.264 at 4096 by 2304, and neither one any wider.

`SoftwareEncoder` is Windows' own H.264 encoder on the processor. It is used when the card has no encoder or keeps failing.

The way down and back up:

1. HEVC that does not open is tried three times. A card counts an encoder until it has closed, so after a refusal the viewer waits for the end of its own former one, a second at most. Where none is closing it waits 100 and then 200 ms. A refusal while the former one still closes is no try, and the encoder at work goes on meanwhile.
2. A picture larger than 4096 by 2176 that the card refuses is tried at that size at once, since older cards end there. The whole picture is asked for again after 60 seconds, and each further try waits twice as long.
3. After three refusals the viewer gets H.264. It gets it at once when the card has no encoder for HEVC, and when one fails at its work or hangs the graphics card. A hang counts against the encoder that was being opened at that moment, else against the one at work.
4. HEVC gets another try after 60 seconds, a single one while H.264 goes on, and each further one waits twice as long. A card without an encoder for HEVC is not asked again, and neither is one whose encoder for HEVC failed at its work three times. All of this goes by the card (`StreamGpu.Luid`), because a hang ends with a new device of the same card.
5. An encoder for H.264 that fails is made again.
6. Three failures within a minute, or a card with no encoder for H.264: the processor takes over.
7. Three more there: the session ends with `Failed`.
8. After 60 seconds the card gets another try, and each further one waits twice as long. A card that has no encoder is not tried again.

A linked PC that names HEVC alone gets HEVC or hears `ended` with `failed`. It never gets H.264.

A key frame has to come within three pictures of the request, or the encoder counts as failed. A viewer whose page rests lets go of its encoder. A picture that would only wait in the line is not encoded at all.

`H264Headers` and `HevcHeaders` complete the parameter sets the encoder writes: they say that no picture is reordered, so a player waits for none, and name the colors as BT.709. In HEVC the video parameter set says the first of the two as well, because Safari goes by that one.

Windows N editions have no Media Foundation before the Media Feature Pack is installed. `MediaFoundation.IsHere` is false there, and the session ends with `Failed`.

---

## Sound

`PcSound` captures once and encodes once for everybody who listens. `SoundCapture` is a WASAPI loopback of the default output at 48 kHz in stereo, and a silent stream keeps it going while nothing plays. `RtpOpus` makes packets of 10 ms at 128 kbit/s.

Each packet goes out with the time at which its sound was heard. `PcSound.Turn` counts the sound's length back from the moment right before the capture took it (`ISoundCapture.TakenAt`), but no further than to the moment up to which everybody has sound already (`_until`). The clock after `Read` would not do. When the thread stands still in between, as on a busy PC, the packet would get a time that is too late, and the next one would go back. After a stall before the read some of the sound is from after `TakenAt`, so `_until` becomes the end of the sound, and the moment after the read at the latest. Without that second limit a sound card that runs a little fast would push the time ahead of the clock. The RTP timestamps count samples, and they follow a packet's time when it is more than 20 ms off (`MediaSender.SendAudio`). A browser places the sound by them. PadForge's own window goes by the packets' numbers (`SoundQueue`).

A loopback of an output is taken after that output's volume wherever the output has no volume control of its own. On such an output that is turned down or muted, `SoundCapture` takes the loopback of all programs instead, which Windows has since Windows 10 version 2004. That sound is at its full level, and it holds what plays on the PC's other outputs too.

Two PCs that watch each other would send the same sound round and round. So while a window here plays another PC's sound (`PlayedHere`) and a linked PC's window listens to this one, the capture is the loopback of all programs but PadForge and those PadForge started (`SoundCapture.OpenWithoutPadForge`). It hears past a mute, and a change of the output does not concern it. `PcSound.Swap` brings it on a thread of its own, and the present capture goes on until the new one has heard for 200 ms. When either side ends, the usual one comes back the same way.

- The change repeats or skips a few tens of milliseconds.
- When the window comes second, about a quarter of a second goes round once.
- For as long as both last, everybody who listens hears every output of this PC, without what PadForge's windows and the programs it started play.
- A browser does not count as a linked PC's window, so a circle through one stays.
- Windows 10 before version 2004 cannot leave a program out. The usual capture then goes on with the circle in it (`Refuse`). A newer Windows on one of the two PCs is enough to end the circle.

A gap of more than 30 ms is filled with silence. When the default output changes, the capture moves to the new one after 200 ms. With no output, or while one program keeps it for itself, it tries again each second.

### The PC's own mute

`PcMute` is **Mute This PC While Streaming** (`RemotePlayMute`). The PC is to be muted while the setting is on and any session is not `Waiting`, so also while a dropped connection may come back. Each piece of news brings a turn: a session, the setting, another default output, one that is back, or one whose sound was turned on. A turn looks at the outputs as they are now and makes them as they should be. The turns run one after the other and off the interface's thread. An output that refuses, as one that was just plugged in does for a moment, is asked five times, 200 ms apart. One that goes while its mute is looked at is asked again when it is back.

- It mutes the default output that Windows has for games and programs (`Role.Console`). When that changes, the new one is muted and the former has its sound again.
- An output the user had muted stays theirs. One they turn on meanwhile stays on until nobody watches.
- An output that was unplugged gets its sound back when it returns.
- The loopback of an output without a volume control of its own is silent under its mute. `PcSound.PassMute` moves those who listen to the loopback of all programs first, unless they have the one without PadForge already. Before Windows 10 version 2004 there is no such way, so that output stays on. A move that Windows only made late, or that broke, is tried again like an output that refuses.

`RemotePlayMutedOutput` in PadForge.xml has the Windows ID of each output PadForge muted, and the file is saved before the output is muted. So the next start turns on what a crash or a power cut left muted. `PcMute.End` runs when PadForge closes, when Windows ends the session and when PadForge crashes, there after the devices have [let go](#letting-go). It waits 1.5 seconds at most.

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
- The rate rises only while the picture uses more than 70 % of its part of it. The sound's part is left out, because Firefox does not number the sound. A picture after a pause may have what the network carries in a thirtieth of a second (`PictureRate.MostShares`), so a game at 30 pictures a second uses the whole rate on a faster display too.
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
| SDP | `SdpOffer` reads the browser's lines and `SdpAnswer` picks from them: H.265 in the Main profile where it is offered, H.264 with packetization mode 1 in the best profile offered, Opus, `transport-cc` feedback, and retransmission (`rtx`) where it is offered. Both codecs stand in one answer, H.265 first. The payload type of each packet names its codec, so a change needs no new answer. |

A peer has 8 seconds to connect and ends after 10 seconds of silence. When none of the browser's checks arrived in the 8 seconds, it ends with `RtcEnd.Unreachable`, and the page says that the picture did not get through. When they did and the handshake failed, that is `NotSecured`, and the session ends with `Failed`. Either one ends the session only when somebody looks at the page: a phone that is locked cannot finish a connection, and it makes a new offer when it is back.

---

## Over Remote Link

Two paired PCs carry the same stream without a browser. `LinkWatch` asks on the PC that watches, and `RemotePlayLink` answers on the one that is watched.

Both PCs have to know Remote Play. A PC says so in the third byte of its Remote Link capabilities, and an older one is never sent anything of it.

### The talk between two PCs

It has the same JSON messages as the page's socket. `LinkTalks` carries them in Remote Link's message kind 10, one at a time. Each is sent again every 500 ms until the other PC has heard it, and the talk ends when that takes 5 seconds. A talk also goes over a relay.

A packet of the talk has 1,200 bytes at most. A longer message, as a browser's offer is, goes in pieces of 1,176 bytes. Some routers and VPNs drop a datagram that the network has cut up, and such a message would never arrive there. The other PC keeps the pieces it has, so a repeat only has to bring the lost ones. [Remote Link Internals](remote-link-internals.md#remote-plays-messages-and-datagrams) has the bytes.

### The stream between two PCs

It has datagrams of a kind of its own, 13 (`LinkStream`, `LinkCarrier`). Each is sealed with ChaCha20-Poly1305 under a key that comes from the link's, with a 32-bit counter and a time, and a window of 1,024 numbers keeps out copies. The PC that sends waits 5 seconds for the first sign of the other one. After that, 2 seconds of silence end the stream and its talk. While a stream runs, the link's socket has larger buffers, 2 MB on the watching side and 1 MB on the other.

It takes the direct way alone. A relay never carries a picture, because the picture would stand in front of the controllers and of the offers that end the relayed state.

A linked PC that shows the picture itself gets a stream. One that passes on the page of a browser behind it gets the talk alone, and that browser connects to the watched PC directly. PadForge's own window asks for the stream. The app itself passes no page on.

The watching PC says in `stream.codecs` what it decodes, in the words that a page uses. `HevcDecoder.Most` asks the graphics card for it. Packets of HEVC have payload type 99 and their repairs 100, H.264 has 96 and 97. Both codecs share one count of packets, and a change of codec comes with a key frame.

### The PC that watches

`LinkWatch` is one request, from the first `ask` to its end. It has no thread: whoever shows the picture calls `Tick`, every 5 ms while a stream runs and [less often in the other states](#the-picture). It looks for the other PC every 100 ms while no request runs, and asks again after a connection was lost, with the `resume` token it has. The request says what this PC decodes, so `WatchPlayer` waits with the first `Tick` until the window has its graphics card, half a second at most.

| `LinkWatchState` | Meaning |
|---|---|
| `Unlinked` | There is no connection with that PC now. It goes on when there is one. |
| `Unsupported` | That PC's PadForge does not know Remote Play. |
| `Searching` | Only a relay reaches that PC. A direct way is asked for at once and looked for. |
| `NoPath` | The same after 10 seconds. The search goes on. |
| `Asking` | The request is on its way. An answer has to come within 10 seconds. |
| `Waiting` | A card is up on the other PC. |
| `Starting` | Allowed, and no picture is there yet. |
| `Watching` | Pictures come. |
| `Interrupted` | Nothing came for a second. After another one it asks again, for two minutes. |
| `Ended` | It is over. `Why` has the other PC's word, or `lost` or `failed`. |

`StreamReceiver` does a browser's part for `MediaSender`: it puts the packets in order, asks for those that are missing, and sends the lists that `RateControl` works from. `SoundQueue` stands between the network and the speaker. Each stream numbers its sound from a random start, so the first packet of a stream begins the queue anew (`LinkSound.IsFirst`). It takes one sample more or less of each 480 as the packets come early or late, so the delay stays short and the two PCs' clocks may differ.

### Touch, mouse and keyboard between two PCs

A PC that shows the picture itself sends them in the stream's own datagrams (`PlayInputSender`, `PlayInputReceiver`), where nothing stands in front of them. For a page that is passed on they go beside the talk's messages (`LinkTalkInput`). Both ways end in the `RemotePlayInput` of the device.

A message has up to 64 events, all motion of the mouse so far, and where each finger is. It carries every event that the other PC has not heard yet, so the next one that arrives makes up for all that were lost. What is new goes out again after 10, 20 and 40 ms. Motion goes every 4 ms at most, and while something is held a sign of life goes every 100 ms.

The watched PC lets go of everything after half a second of silence. A key that is still held when the other PC is back goes down again, and a finger does not, since it would touch a second time. When 63 events wait to be heard, the watching PC ends the capture.

---

## The window that shows another PC

`WatchWindows` has one `WatchWindow` for each PC. The **Watch** buttons open it (`MainWindow.RemotePlay.cs`), and they are there while the other PC is connected and `LinkServer.KnowsRemotePlay` says yes. `WatchSession` is the window without a window: where the request stands, the words for that, and what the user picked. All of it runs on the interface's thread, so a test needs no window. PadForge closes its windows before its last save.

### The picture

The thread of `WatchPlayer` calls `LinkWatch.Tick`, decodes and shows. The interface's thread draws none of it. `WatchHost` is a child window of its own, and `WatchCard` presents into it through a swap chain of the flip model without an interval, so no call waits for the display.

1. A picture waits a quarter of a second for the decoder at most (`MostWait`). When one has waited longer as another comes, all that wait are thrown away and a key frame is asked for. The picture then jumps to what the other PC shows now.
2. `HevcDecoder` decodes HEVC and `WindowsDecoder` H.264, on the graphics card of the display the window is on. Each picture is copied out of the decoder at once, because some drivers show wrong colors when a shader reads the decoder's own textures. `WindowsDecoder` is the decoder that comes with Windows. The first one of a process moves the thread that starts it to every processor, one after another. While another program keeps one of them busy at a higher priority, as a remote desktop server does at times, that took up to six seconds. So `WindowsDecoder.Ahead` makes the thread time critical for the call that starts a decoder and gives it its own priority back afterward, also when the start fails. Beside such a server the start took 720 ms on the graphics card and 4,207 ms on the processor without this, and takes 41 and 24 ms with it (medians of twelve starts).
3. `WatchPace` shows a picture at once when none has gone for the coming refresh. Otherwise it waits for that refresh, and a newer one takes its place. After 600 in a row with more than 2 ms to spare one is left out, so the picture is a refresh earlier from then on.

`HevcDecoder` goes straight through Direct3D 11 and needs no extension from the Microsoft Store. `HevcStream` reads the parameter sets and the heads of the slices for it, and the driver does the rest. On an RTX 5080 Laptop a picture of 1920 by 1080 takes 2.2 ms until it can be read, as one in H.264 does. 73 pictures of four test streams, with tiles, a distant reference picture and scaling lists, come out byte for byte as they do from FFmpeg.

The decoders are opened ahead of a window's first picture (`WatchDecoder.Prepare`). The other PC may have no encoder for HEVC, so the one for H.264 is opened also where the card decodes HEVC. It takes up to a tenth of a second, and goes again once a picture in HEVC has been decoded. After a hang of the card it is not opened beside HEVC's, because it may have been the one at fault. The one for HEVC is opened for 1920 by 1080, the usual size, and a stream of another size opens it again in about 2 ms. The first picture on a device still waits for the driver, 31 ms on the RTX 5080 Laptop, and 30 of them go to NVIDIA's first `DecoderBeginFrame`.

`WatchDecoder` leaves HEVC at each failure, and `WatchPlayer` asks the other PC for H.264 before a decoder for that opens here. The card may only have been busy, so the window asks for HEVC again after 60 seconds, and after 120 when it fails again. The third failure is the last on that card. A picture that is larger than the card takes is no failure. It was on its way when the window came to this card from another one, and the next key frame has the right size.

In H.264 the decoder leaves the card for the processor when the card has no decoder for that size, or after two failures within a minute. More than five pictures in a row that bring nothing count as a failure, and so does a device that ends while a decoder opens on it. A picture that fails because the card's driver started again does not (`StreamGpu.Ended`), so the card decodes again once its driver is back. A decoder that hung the card has lost its device too, and `StreamGpu.EndedBy` tells the two apart. At the second hang within a minute HEVC is left for H.264, and H.264 for the processor, until the window comes to another card. A fault anywhere else in the picture's thread makes the card anew after a second.

Two ends have the title **This PC Cannot Show It** and words of their own below it. `NoDecoder` comes when the processor failed twice as well, and names Windows' decoder and the Media Feature Pack. `NoGraphics` comes after ten faults of the card in a row, names its driver, and offers **Try Again**.

`WatchLoad` finds out that this PC is slower than the stream, by the rule of [a device that cannot keep up](#a-device-that-cannot-keep-up). A second in which the waiting pictures were thrown away counts as slow too, since what follows up to the next key frame reaches no decoder and is not among the pictures that came. `WatchSession.Most` has what this PC takes from then on, over another request too, until the user picks a quality. PadForge.xml does not keep it.

`WatchSound` opens the PC's default output while sound comes, follows a change of it, and closes it after 2 seconds without a packet. The volume is the window's own, and Windows' mixer stays as it is.

The thread sleeps until something is due (`WatchPlayer.Beat`):

| While | `Tick` comes every |
|---|---|
| A stream runs, and in a minimized window until the other PC has heard that the last key is up | 5 ms |
| The other PC is looked for or asked | 100 ms |
| Its user is asked, or the window is minimized | 250 ms |
| It is over | Once an hour, or when something wakes the thread |

A word of the other PC wakes it at once, and so does the window when it is made, minimized or brought back (`LookNow`).

While the window is minimized the other PC hears `rest`. A minimized window names no size, so the picture keeps the one it had. `LinkWatch.Resize` takes the size and the refresh rate of the display under the picture, and the other PC hears of a change half a second after the last one. `WatchPlayer.Moves` says that the picture is on another display.

### This PC's keyboard and mouse there

`WatchCapture.Start` runs when the left button comes up anywhere in the picture, or with Enter when the keyboard is on it. A line above the picture shows that, since the picture's own window covers all that WPF draws on it. In full screen Tab goes to the bar instead. `Start` needs the right on the other PC (`WatchSession.CanControl`), a stream that shows pictures, the window in front, and both hooks (`InputService.HooksForCapture`), which are to be had while the engine runs. When it takes nothing, `WatchSession.Clicked` puts **Windows kept your keyboard and mouse on this PC. Click the picture again.** in the bar. In full screen each click brings the bar with its note, also one without the right to control the other PC, and so does a press by a finger or a pen (`WatchWindow.PressPicture`).

From then on `InputCapture` decides about each event of the hooks. [Input Pipeline](input-pipeline.md#the-order-in-the-hooks) has its place among the others that hold keys.

Windows takes away a hook that waits. So the hook only puts a word into a queue of 64, and the thread `Remote Play keyboard and mouse` says it to the other PC. The mouse's motion comes from Raw Input, in the mouse's own counts, while the hook swallows the pointer's move. The pointer stands still for that reason alone, and PadForge's window hides its shape. When PadForge hangs or crashes there is no lock to undo.

A key belongs to the PC that got its press. One that was down when the capture began comes up here. One that the capture took stays away from this PC until it is up, also when the capture ends before that, and the hooks stay in for it (`NeedsHooks`). A key is known by its place on the keyboard, because another layout or Shift can give it another virtual key before it comes up. Print Screen has a second place while Alt is held, and Pause while Ctrl is, and each of them counts as one key.

Two kinds of keys need more than that:

- The release of some keys never comes, or only sometimes and as another key: Hangul and Hanja on a Korean keyboard, and Eisu, Hiragana and Zenkaku with Alt on a Japanese one. Each press of such a key goes over as a press and a release at once (`HasNoUp`).
- A handheld's button that types the Windows key and a letter keeps the letter for itself once PadForge has learned it. The Windows key alone would open the Start menu of the PC that has it, so that PC gets a tap of another key in between. Here that is VK 0xFF (`InjectWinMask`), and on the other PC it is Ctrl (`InputCapture.Mask`). The same goes for Alt and a menu bar.

| `WatchCaptureEnd` | What ended it |
|---|---|
| `Shortcut` | Ctrl+Alt+Shift+Z, in any order. The last of the four goes to neither PC. |
| `OtherWindow` | Another window is in front. |
| `OtherDesktop` | Windows shows the lock screen, a security prompt or the screen of Ctrl+Alt+Del. The hooks see nothing there, so they forget what was held and look again at what the user holds. |
| `StreamOver` | The stream is over or stands still. |
| `NotHeard` | Too much of it did not arrive. |
| `HookGone` | The hooks are out, because Windows took one away, **Hide Devices from Games** was turned off in Settings or the engine stopped. |
| `OtherCapture` | Another of PadForge's windows took them. |
| `Asked` | The window closes, loses the focus or shows words in place of the picture, or the other PC took the right back. |

Its limits:

- Ctrl+Alt+Del and Windows+L act on this PC and end the capture. Ctrl+Shift+Esc opens the Task Manager of the other one.
- A key whose keyboard is unplugged while it is down keeps the hooks in until its next press.
- Windows still counts five taps of Shift here and may offer Sticky Keys.
- Num Lock acts on both PCs, because this PC's Num Lock decides what the keys of its number pad are.
- A Z with Ctrl or Alt held waits 40 ms for the rest of the shortcut.
- What a controller types through its mapping goes on working here, since PadForge's own output passes.
- An N edition of Windows without the Media Feature Pack shows only a PC that sends HEVC.

### What is remembered

`WatchStore` keeps the picks, the volume and the window's place for each PC, by its fingerprint and without its name. PadForge.xml has them as `RemotePlayPcs`. It holds 32 PCs, and a new one past that takes the place of the one that was watched the longest ago. Problem recordings leave the fingerprints out.

---

## The address, the port and the firewall

`PcAddresses.Read` finds the two addresses that PadForge shows.

- `Network` is for devices in the same network: the IPv4 address of an Ethernet or Wi-Fi card that has a router (`PcCard.HasRouter`, by IPv4 or by IPv6) and is not ZeroTier's. Where there are several, the one the way to the internet uses comes first. So a VPN on the PC does not put its own address there. Without such a card, as on a mobile connection, it is the address the way to the internet uses, and `localhost` without any network.
- `ZeroTier` is the address of the first ZeroTier card, or null.

`WebControllerServer` reads them as it starts and again half a second after Windows' last word of a change (`FollowAddresses`). One more read follows half a second after the start, since nobody hears of a network that came up in between. Its listener takes every address all the time. The Connect card shows `Url`, and with a ZeroTier address it has a choice above its steps (`HasZeroTier`, `IsAway`), which nothing saves.

Nothing else differs for a device that comes through ZeroTier. The picture goes to the address its page came in on, inside that network. A browser has a cookie for each address, so the same phone has a key and a row on the **Devices** card for each of the two.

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

The switch asks the user first when a program turns it on. Turning it off asks nothing, and neither does a new **Web Controller Port**: a control whose reason is the network asks only when it is turned on (`AssistantCatalog.AskFor`). The address, **Automatic Virtual Controller**, **Mute This PC While Streaming**, **Pause**, **Stop All** and each **Stop** are free. What gives a right belongs to the user: the answers on a card, **Resume**, **Stop and Block** and everything on the **Devices** card. `PadForge.Tests/ReachSnapshot.json` lists the class of each control.

A program may press **Watch** for a paired PC after the user said yes, and so it may press **Ask Again**, **Try Again** or **Watch Again** in the window, which are one button (`Watch_Again`). The click into the picture, which gives this PC's keyboard and mouse to the other one, is the user's alone (`Watch_Picture`). The sound, the picture's settings, full screen and **Stop** are free.

Two guards back that up. A control that gives a right carries `common:OwnOutputGuard.Refuses="True"`. `ProgramInputGate.RefusesOwnOutputNow` then leaves out each click, key and turn of the wheel that PadForge itself makes. It does so while a program drives PadForge, while a device of Remote Play has a pad here or may control this PC, and for 3 seconds after that. A touch of PadForge's own is left out as long. A typed character carries no stamp, so in that time none counts at such a control, whoever typed it (`RefusesTextNow`). Without this a phone could press **Allow** for the next phone.

A program that undoes its own changes cannot turn Remote Play on again that way: `AssistantUndo.UndoNewestOf` refuses the undo. **Undo** on the **Activity** card is the user's own press and puts everything back. See [Driving PadForge with a Program](../features/automation.md).

---

## Diagnostics

Every part writes to `SdlDiagLog` under `REMOTE PLAY` and a word of its own. [Logs and diagnostics](../troubleshooting.md#logs-and-diagnostics) says how to keep that log.

| Line | From |
|---|---|
| `picture:` | Capture: which way opened a display, what went wrong, and why a display gives no picture |
| `encoder:` | The encoder's name, size, rate, codec and profile, how long its first picture took, the properties it refused, and why one was given up |
| `sound:` | Whether it hears the default output, all programs or all but PadForge, and what failed |
| `mute:` | An output that could not be muted or turned on |
| `touch:` | The error with which Windows refused a touch, once for several in a row |
| `sending:` | The sending thread's errors |
| `network:` | A port that did not open, a socket's errors |
| `handshake:`, `closed:` | A fault in PadForge's own code there. A browser that does not connect or goes away writes nothing. |
| `stream:`, `talk:`, `link:`, `input:` | Faults on Remote Link's side |
| `watching another PC:` | Each state of a window's request, the reason of its end, and what a PC that is too slow takes from then on |
| `decoder:` | Up to which size the window's graphics card takes HEVC, which decoder a window has, and why one was given up |
| `watch:`, `speaker:` | Faults of a window's picture and sound. At the end `watch:` has how many pictures were shown and left out, how often waiting ones were thrown away, and how often the thread woke. |

None of these lines has a device's name, address or key. The web listener's line about a pad that went silent says `WEBGP deadline Remote Play` for one of these. The engine's line about any device that goes, `DEV -`, has the pad's name, and that is the watching device's. The Problem Recorder leaves device names and hashes out of a recording.

---

## Tests

The tests are in `PadForge.Tests`. None of them opens a real browser, plays or records a sound, or touches the desktop. The table names files. Some of them hold a part of a class with another name, which matters for a test filter. `RemotePlayControllerTests.cs`, `RemotePlayMuteWiringTests.cs` and `RemotePlayWatchWiringTests.cs` are `RemotePlayWiringTests`. `LinkServerRemotePlayTests.cs`, `LinkServerLinkedPcTests.cs` and `LinkServerWatchSessionTests.cs` are `LinkServerTests`.

| File | What it runs on |
|---|---|
| `RemotePlaySessionsTests` | A clock the test turns |
| `RemotePlayWebTests` | The real listener on the loopback address |
| `PageSocketTests` | A made-up socket that behaves as `HttpListener`'s does, and real ones on the loopback address |
| `RemotePlayPageTests` | The page's own scripts in the Jint interpreter, with made-up elements, sockets, video, clock and storage |
| `PlayPageTouchTests`, `PlayPageTouchpadTests`, `PlayPageMouseTests`, `PlayPageKeysTests` | One script each in Jint, on the elements and events of `PageScript` |
| `PlayPageInputTests` | The page's messages as text |
| `RemotePlayInputTests`, `TouchOutputTests` | A made-up desktop and a made-up screen, which write down what they get |
| `RemotePlayRtcTests` | The RFCs' test vectors, and a whole connection on loopback |
| `RemotePlayRateTests` | Simulated networks and time |
| `RemotePlayMediaTests` | A made-up path that keeps every packet |
| `RemotePlayHevcTests` | Parameter sets and heads of slices that the test writes bit by bit, and a made-up video device |
| `RemotePlayPictureTests`, `RemotePlayViewerTests` | Windows' software renderer, made-up encoders and a made-up display |
| `RemotePlaySoundTests` | A made-up sound |
| `RemotePlaySoundCircleTests` | Two and three made-up PCs that watch each other in a ring |
| `RemotePlayMuteTests`, `RemotePlayMuteWiringTests` | Made-up outputs. The second one has a real settings file. |
| `PcAddressesTests` | Lists of made-up network cards |
| `RemotePlayHostTests` | Made-up displays, and UDP ports on the loopback address |
| `RemotePlayLink*Tests`, `LinkServerRemotePlayTests`, `LinkServerLinkedPcTests`, `LinkServerWatchSessionTests` | Two ends in one process, over simulated networks or loopback sockets |
| `RemotePlayWatchPictureTests`, `RemotePlayWatchPlayerTests`, `RemotePlayWatchSoundTests` | Windows' software renderer, its encoder and its decoder on the processor, a window that is never shown, and a made-up speaker |
| `RemotePlayWatchLoadTests` | A stream's made-up counts, with the seconds of the page's own test |
| `WatchSessionTests`, `WatchStoreTests` | The window's words and what is remembered, without a window |
| `WatchWindowTests`, `WatchWindowsTests`, `WatchWindowPlayerTests` | The window itself, made and never shown |
| `InputCaptureTests`, `InputCaptureHookTests`, `WatchCaptureTests` | Sequences of the hooks' events, with no hook installed |
| `RemotePlayWiringTests`, `RemotePlayControllerTests` | `InputService` with stand-ins |
| `RemotePlaySettingsPageTests`, `RequestCardTests` | The page's view model and the request card, with real sessions on a clock the test turns |
| `RemotePlaySignsTests` | The title bar's mark, the tray icon and its menu, and the note over a game on a display far off the real ones |

`TestHostFences.cs` closes what a test must not reach: the desktop's input, the screen, Media Foundation, the sound devices, the firewall and the network outside the PC. A part that is new needs its own seam or fence. What exists: the constructor of `RemotePlayHost` takes the displays, the viewer's way to a display, the sound, the touches and the desktop, `EncoderMaker` makes the encoders and `DecoderMaker` the window's decoders, `RemotePlaySessions` takes a `TimeProvider`, `InputService` has `PlaySessions`, `PlayFirewall` and `PlayOutputs`, and `WebControllerServer` has `Addresses`.

No harness in the repository drives a real browser.

---

## What must not break

- While nobody watches there is no capture, no encoder, no open UDP port and no thread of Remote Play but the one for touches, which sleeps. All that may run is a one-shot timer, a card's or a pause's for example.
- The lock order, and no waiting in a member of `IRemotePlayStream`.
- No token goes to the socket inside a `PageSocket`.
- The capture keeps a device of its own.
- One viewer's encoder trouble stays that viewer's.
- The browser's key travels over HTTPS alone and is kept as a hash. Nothing a page sends goes into a log line of Remote Play.
- The checks of `Host` and `Origin` in `Judge`.
- Whatever a device or a watching PC holds goes up when it stops, rests or falls silent, and when PadForge crashes.
- A linked PC's window never gets back what PadForge's own windows play here.
- PadForge's own keys, clicks and touches pass its hooks. A new output needs the stamp or a sign of its own.
- Nothing under the lock of `InputCapture` may wait, since the hook's thread runs through it.
- A key the capture took stays away from this PC until it is up.
- An output is muted only after `RemotePlayMutedOutput` with its ID is on the disk.
- Each control that gives a right refuses PadForge's own output and belongs to the user in the reach catalog.
- `RemotePlayWeb.Files` follows what `play.html` links, `ENDS` and `WatchSession.Ends` follow `RemotePlayEnd`, and `play_client.js` has the names of `RemotePlayView`.
- No packet number goes out with two texts under one SRTP key.
- A stream never takes a relay.
- A profile leaves the port in use alone while Remote Play is on, and is still saved with its own.

---

## Related pages

- [Remote Play](../features/remote-play.md): the user guide for this feature.
- [Services Layer](services-layer.md): `InputService` and the web listener.
- [Input Pipeline](input-pipeline.md): the hooks and the queue that the keys and clicks of a watching device go through.
- [Remote Link Internals](remote-link-internals.md): the link that a stream between two PCs runs beside.
- [Screen Color Internals](screen-color-internals.md): the lighting's screen capture, which shares the display with Remote Play.
- [Settings and Serialization](settings-and-serialization.md): the settings, the kept devices and the PCs that were watched.

---

*Last updated for PadForge 7.0.0.*
