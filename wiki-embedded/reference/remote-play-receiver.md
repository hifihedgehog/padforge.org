# Remote Play Receiver

*How the Pi asks a PC for its screen, receives the picture and the sound and shows them, and sends controllers, keyboard, mouse and touch back.*

A PC encodes its screen and streams it. The Pi decodes the stream and shows it on the display at its HDMI port. When a browser on the Pi's page watches, the browser decodes, and the picture and the sound go from the PC to the browser without passing the Pi.

What a user sees and sets is on [Remote Play](../features/remote-play.md).

| | At the display | In a browser |
|---|---|---|
| Who asks the PC | `LinkWatch` on the Pi | The page `play.html`, through the Pi |
| Picture and sound | From the PC to the Pi, in sealed datagrams of Remote Link | From the PC to the browser, over WebRTC |
| Who decodes | The Pi's video decoder | The browser |
| Touch, mouse and keyboard | To the PC, inside the stream's datagrams | To the Pi, and from there to the PC over Remote Link |
| Controllers | Over Remote Link, as shared devices | The same, and the pad on the page is one more device of the Pi |

---

## Files

Paths without a folder are in `tools/box/model/screen` of PadForge Embedded. Paths that begin with `PadForge.` are in PadForge's own source.

| File | What it does |
|---|---|
| `PadForge.Engine/RemoteLink/` | The link itself: finding, pairing, sealed datagrams. `LinkServer.RemotePlay.cs` carries messages and streams over it |
| `PadForge.Engine/RemotePlay/Link/LinkWatch.cs` | One request to watch: its states, its timers and the stream that comes of it |
| `LinkTalk.cs`, `LinkStream.cs`, `LinkCarrier.cs` in the same folder | Messages that arrive once and in order, the terms of a stream, and its sealed datagrams |
| `StreamReceiver.cs`, `SoundQueue.cs`, `PlayInput.cs` there | Packets to whole pictures, the sound, and touch, mouse and keyboard |
| `LinkPlay.cs` | Ties a request to the display: the queue of pictures, the size and the rate to ask for |
| `StreamClient.cs` | Picks the PC, draws the pages, says `ask` and hears what the PC says |
| `BoxScreen.cs` | Feeds the decoder and shows its pictures |
| `ScreenSound.cs` | Plays the sound |
| `TouchDesk.cs`, `KeyDesk.cs`, `ScreenPads.cs` | Fingers, keyboards and mice, controllers |
| `BoxPlay.cs`, `PlayTalk.cs`, `PageInput.cs` in `tools/box/model` | A browser that watches a PC through the Pi |
| `PageRoot.RemotePlay.cs` there, `tools/box/web/pages/extras-remoteplay.js` | The page **Remote Play** |
| `PadForge.App/WebAssets/play.html` with `js/play_*.js` | The page that a browser watches on |
| `PadForge.App/Services/RemotePlay/` | The PC's side |

`tools/box/model/engine-linux` compiles `PadForge.Engine` for Linux. `LinkWatch`, `StreamReceiver` and `SoundQueue` are therefore the same classes that show a linked PC in a window of PadForge on Windows. One replacement matters here. `SendNow.cs` sends with `MSG_DONTWAIT`, so a datagram that finds the socket's buffer full is dropped, and the sending thread never waits.

---

## Finding and linking a PC

Every PadForge with Remote Link on sends a short broadcast to UDP port 27501 every 2 seconds. It holds the port of the link, the fingerprint of the sender's key and the sender's name. A sender that has been silent for 10 seconds leaves the list of devices nearby.

A link begins with a handshake over TCP and goes on with sealed datagrams over UDP. Both use port 27500 unless **Remote Link Port** says another. At the first contact both sides show the same six digits, and somebody presses **Pair** on each. The steps are on [Remote Link](../guides/remote-link.md).

In the handshake each side also says what it can do. One byte of that is its version of Remote Play, which is 1. Only if both sides have one can they talk about watching. This decides whether the Pi's page puts **Ready** beside a connected PC or says that it needs PadForge 7. Whether Remote Play is turned on there shows only in the answer to a request.

A linked PC that asks to watch the Pi gets the answer `noScreen`, because the Pi streams nothing.

---

## The messages

Messages about watching are JSON text inside the link's sealed datagrams. A datagram can get lost, so `LinkTalk` sends each message again every 500 milliseconds until the other side has heard it. After 10 times it takes the other side for gone. The last message of a request goes out up to 40 times. A message may have 32 KB, and a long one goes in pieces of 1,176 bytes.

The Pi speaks first:

```json
{"type":"ask", "name":"Living Room Pi", "viewer":"display", "controllers":true,
 "view":{"quality":"balanced", "sound":true, "display":"", "pointer":1},
 "stream":{"width":1920, "height":1080, "rate":60,
           "codecs":[{"codec":"hevc", "width":1920, "height":1080},
                     {"codec":"h264", "width":1920, "height":1080}],
           "slot":7}}
```

Once it is allowed, the PC says (some fields are left out here):

```json
{"type":"allowed", "input":false, "pc":"Gaming PC", "resume":"...",
 "displays":[{"id":"...", "width":2560, "height":1440, "main":true}],
 "stream":{"slot":12, "salt":"...", "video":1804289383, "repair":846930886, "audio":1681692777}}
```

| Message | From | What it says |
|---|---|---|
| `ask` | The Pi | Who watches, what was picked in the menu, how large a picture and how many a second it wants, and which codecs it decodes. `slot` is the number that the Pi wants in front of each datagram of the stream |
| `waiting` | The PC | A card asks somebody there. `seconds` is how long it waits |
| `allowed` | The PC | The terms of the stream, the PC's displays, and in `input` whether the Pi may control the PC |
| `view` | The Pi | Another pick, another size or rate, or a shorter list of codecs |
| `input` | The PC | Somebody there gave or took back the control |
| `held` | The PC | Windows shows its lock screen or a security prompt, and no program may see those |
| `ended` | The PC | It is over. `why` is a word from [the last table](#what-ends-the-picture), and `seconds` a wait or the length of a pause |
| `leave` | The Pi | The Pi stops watching |

`waiting` and `allowed` carry a token in `resume`. The Pi sends it along when it asks again after a break, and the PC goes on without another card.

### From the request to the first picture

1. The Pi takes a free stream number from 0 to 255 and says `ask`.
2. The PC decides by its settings, or shows its card and says `waiting`.
3. After **Allow** the PC says `allowed` with the terms of the stream.
4. The Pi works out the key of the stream, opens its receiver and confirms the message.
5. The PC has heard the confirmation and starts to send. Before that the Pi could not open a packet.
6. The receiver waits for a key picture, which needs no other picture. With the first one the state is `Watching`.

### The card on the PC

`RemotePlaySessions.cs` on the PC goes through these questions in order. The first one that applies decides.

| Question | Answer |
|---|---|
| Is Remote Play off? | `off` |
| Did somebody press **Stop** there while the Pi was away? | `stopped` |
| Does this viewer watch already, or is its place still kept? The PC knows it by the token, or by the Pi's fingerprint and `viewer` | It goes on without a card |
| Is Remote Play paused? | `paused` |
| Is the Pi set to **Never Allow**? | `blocked` |
| Is a card for this viewer up already? | The request takes over that card |
| Do four devices watch? | `full` |
| Is the Pi set to **Always Allow**? | It starts without a card |
| Was the answer no a short time ago? | `tooSoon` |
| Are three cards up? | `busy` |
| None of these | A card, for 60 seconds |

After a no, the Pi has to wait 30 seconds before it may ask again. Each further no doubles the wait, up to 32 minutes. A card that nobody answered counts as a no from the second one on. A yes ends the count, and so does an hour after the last wait.

**Let It Control This PC Too** on the card becomes `input` in the message. Without it the PC takes no touch, no mouse and no keyboard from the Pi. Controllers play either way. That right counts for the whole Pi: for its display and for every browser that comes through it. So does an answer with **Remember for This Device**. Without it, each browser and the display get a card of their own.

---

## Where a request stands

`LinkWatch` has no thread of its own. The thread `box screen` calls its `Tick` every 5 milliseconds while a stream runs and every 100 otherwise.

| State | What it means | At the display |
|---|---|---|
| `Unlinked` | The PC is not connected. The request goes out as soon as it is | **Connecting**, after 5 seconds **No Answer Yet** |
| `Unsupported` | The PC's PadForge does not know Remote Play | **PadForge 7 Is Needed** |
| `Searching` | The two reach each other through a relay alone, and a direct way is looked for | **Connecting**, with a line about a direct connection |
| `NoPath` | That search has gone on for 10 seconds. It goes on | **No Direct Connection** |
| `Asking` | The request is on its way. Without an answer in 10 seconds it starts anew | **Connecting**, after 5 seconds **No Answer Yet** |
| `Waiting` | The card is up on the PC | **Allow It on** and the PC's name |
| `Starting` | Allowed, and no picture yet. Without a packet in 5 seconds it starts anew | **Starting the Picture**, or **Waiting for Windows** |
| `Watching` | Pictures come, or would if the PC's screen changed | The picture, or **Waiting for Windows** over it |
| `Interrupted` | Nothing has come for a second | **Reconnecting** |
| `Ended` | It is over | The reason |

Once a picture has been on the display, every state but `Waiting`, `Watching` and `Ended` shows **Reconnecting** over it.

A PC whose screen stands still sends no picture, but it reports every 250 milliseconds. A second without a packet therefore means that the way is broken. After 2 seconds the Pi asks again, and then every 2 seconds at most. It goes on for 2 minutes, and the PC keeps the place for as long.

A stream never goes through a relay, because a picture there would stand in front of the controllers and the rumble. The PC does not show its card before there is a direct way. If there is none, the Pi sends the PC its own addresses at once, so that both can try for one. The link repeats that every 15 seconds by itself.

---

## Codecs and payload types

The Pi sends the list of what it decodes, the best first, each with 1920x1080 as the largest picture. `StreamHost.Codecs` makes it from HEVC and H.264 and leaves out a codec whose decoder is missing. It looks for the decoders' device files, `/dev/video19` for HEVC and `/dev/video10` for H.264.

| Board | The list |
|---|---|
| Raspberry Pi 4 Model B, 400 | HEVC, H.264 |
| Raspberry Pi 5, 500, 500+ | HEVC |

HEVC comes first because its decoder is the faster one.

What each side does with the list:

- The PC encodes HEVC if it is first in the list and the PC's graphics card has an encoder for it.
- Otherwise the PC encodes H.264, in the graphics card or on the processor.
- A viewer that lists HEVC alone gets HEVC or nothing. The PC then ends the stream with `failed`. The Pi's display then says that the PC could not encode HEVC (`noHevc`).
- A PadForge 7 that knows no list sends H.264 in any case. A board that takes HEVC alone ends the stream at the first such picture and says that the PC needs a newer PadForge (`oldPadForge`).
- If the Pi's HEVC decoder fails, the Pi takes HEVC off the list and says so in a `view` message. The PC goes on in H.264 with a key picture. Pictures in HEVC that were still on their way are left out for 5 seconds.

A stream has fixed payload types, so none has to be agreed on.

| Payload type | What it carries |
|---|---|
| 96 | H.264 |
| 97 | H.264 packets that go out again |
| 98 | Sound, `opus/48000/2` |
| 99 | HEVC |
| 100 | HEVC packets that go out again |

Both codecs share one RTP stream, and its packets are counted through. The payload type of a packet alone says which codec it is. The codec changes only at a key picture, and that needs no new request.

---

## The datagrams of a stream

A stream is RTP and RTCP, as in WebRTC, inside sealed datagrams of Remote Link.

| Bytes | Content |
|---|---|
| 0 | `0xD1`, the mark of a stream's datagram |
| 1 | The stream's number at the receiver |
| 2 to 5 | A counter, the low byte first |
| 6 to 13 | The time of sending in microseconds |
| 14 and on | One packet of up to 1,200 bytes, encrypted with ChaCha20-Poly1305, and its tag of 16 bytes |

The key is made from the link's own key and a salt of 32 bytes. Half of the salt is the number that the Pi chose for the request, and half are random bytes from the PC. So every stream has a key of its own. The receiver remembers the last 1,024 counters and takes none twice.

A key picture of 400 KB arrives in one go. While the Pi watches, the link's socket therefore has a receive buffer of 2 MiB. Linux caps that buffer at `net.core.rmem_max`, which the installer raises to 4,194,304. The link's other datagrams wait in a queue of up to 256 meanwhile, so rumble or a list of devices does not hold up the picture.

---

## From packets to a picture

`StreamReceiver` sorts packets by their sequence number. A picture is spread over many packets, in the form of RFC 6184 for H.264 and RFC 7798 for HEVC. The last packet of a picture has the marker bit.

1. A picture is whole when every packet from the end of the picture before it to its own marker is there.
2. The receiver joins the pieces and puts a start code in front of each unit, which is the form that the decoders take.
3. The picture goes on at once, in order. A newer key picture that is whole ends the wait for everything before it.
4. `LinkPlay` puts it into a queue of up to 64 pictures and wakes the thread `box screen`.
5. That thread feeds the decoder and shows what comes out at the next refresh.

If the queue is full, the new picture is dropped and a key picture is asked for, since all later ones build on it. The receiver remembers 4,096 packets, which is 0.8 seconds at 50 Mbit/s. Up to 512 of them may be missing at once, and a picture may have 4 MiB.

---

## Lost packets

A gap in the sequence numbers shows a lost packet. The receiver acts by itself, and the PC repeats what is asked for.

1. The Pi asks for the missing packets as soon as a later one shows the gap (a NACK of RFC 4585).
2. If the end of a picture is lost, no later packet shows it at first. After about 5 milliseconds without a packet the Pi asks for the next three.
3. The PC keeps its last 2,048 packets. It sends each missing one twice, as payload type 97 or 100, with its old number inside.
4. Without an answer the Pi asks again. It waits for one round trip and four times the round trip's variation, or for 5 milliseconds more than the round trip if that is longer.
5. A packet that has been missing for 250 milliseconds is given up, on a slow network later. The Pi then asks for a key picture (a PLI), every 300 milliseconds at most, and shows no picture before that one.

While packets come, the Pi reports every 50 milliseconds which ones arrived and when. On a quiet stream it reports every 250 milliseconds. Each report also carries the Pi's clock, and the PC sends that back, so the round trip is known before the first loss. The PC ends a stream if it has heard nothing of the Pi for 2 seconds.

---

## Jitter and the display's refresh

There is no buffer that evens out the arrival of pictures. A picture goes to the decoder when it is whole, and the display shows the newest decoded one at its next refresh. If two are ready for the same refresh, the older one is never shown.

The even pace comes from the rate that the Pi asks for:

```
rate = refresh rate / (refresh rate / 76, rounded up)
```

This gives 60 pictures a second at 60 Hz, 75 at 75 Hz, 60 at 120 Hz and 72 at 144 Hz. Each picture then stays for the same number of refreshes.

If pictures come a little too late for a refresh again and again, one of them always waits. [Display Internals](display-internals.md#one-change-for-each-refresh) has the rule that lets one go.

The delay that **Numbers over a Picture** shows is half of the round trip plus the median time from a picture's last packet to the refresh that showed it. The time that the PC takes to encode is not in it.

---

## Quality and rate

The PC sets the size and the rate. The Pi says how much room it has, and the user picks one of three qualities.

| Quality | Lines at most | Pictures a second at most | Data at most | Bits for each pixel |
|---|---|---|---|---|
| **Least Delay** | 720 | 120 | 10 Mbit/s | 0.2 |
| **Balanced** | 1080 | 60 | 20 Mbit/s | 0.2 |
| **Best Picture** | As many as the PC's display has | 120 | 50 Mbit/s | 0.4 |

The most that the encoder may use is bits for each pixel times width times height times pictures a second, held between 1 Mbit/s and the limit in the table. At 1920x1080 and 60 pictures a second that is 20 Mbit/s with **Balanced** and 49.8 with **Best Picture**. If the PC encodes on its processor, the limits are 1080 lines, 30 pictures a second and 20 Mbit/s with **Best Picture**, and 720, 60 and 10 with the other two. The picture is never larger than the PC's display.

What the network carries is worked out from the Pi's reports. `RateControl` on the PC starts at 8 Mbit/s. It compares how long packets were on the way. If that time grows, packets stand in a queue somewhere, and the rate falls below what arrived. If it stays short, the rate rises. If the PC hears nothing for a second, it halves the rate.

At a low rate a large picture falls apart in motion. After a second below 0.045 bits for each pixel in H.264, or 0.028 in HEVC, the PC sends fewer lines, in steps down to 360. It goes back up after 5 good seconds.

When the PC's screen stands still, the PC repeats the last picture for up to 2 seconds, and each repeat makes it sharper. After that it sends no picture until something changes. It encodes a key picture only when the Pi asks for one or the stream changes.

What somebody picks is kept on the Pi for each PC, in `screen.json`, and goes to the PC as `view`.

---

## The sound

The PC encodes its sound as `opus/48000/2`, the codec of RFC 6716: 48,000 samples a second, stereo, 128 kbit/s, 10 milliseconds in each packet. It shares the stream with the picture. On the Pi it takes a way of its own, and neither is held back for the other.

`SoundQueue` decodes it on the processor. The queue has one rule. It knows for each packet how early it came before its first sample was needed, and it keeps the least early one of the last 30 seconds at 3 milliseconds.

- If packets come earlier, it takes 481 samples for every 480 that it plays. If they come later, it takes 479. That evens out the clocks of the two machines and finds the delay that the network needs.
- After a standstill of the network every packet has more than 70 milliseconds to spare. The queue then takes 490 samples for 480 until that is gone.
- At most 15 packets wait. When none is there, the decoder makes up to 20 frames of 10 milliseconds by itself, and after that there is silence.

`ScreenSound` plays the result on the sound card of the display's HDMI socket. The kernel calls it `vc4hdmi0` for the first socket and `vc4hdmi1` for the second. The program tries that card once a second, and from the fourth try on the Pi's default sound output too. The card's buffer holds 30 milliseconds. The sound plays while the picture is on the display and **Sound** is on in the menu.

---

## A browser on the Pi's page

**Watch** on the page opens `/play?pc=ID` in a new tab. `ID` is the first 16 hexadecimal digits of the PC's fingerprint, or the first 8 when you come from the **Remote Link** page. The address works without it while only one PC can be watched. The page is PadForge's own `play.html`, the one that PadForge on a PC serves too.

The page has two sockets at the Pi: `/play/socket` for the messages and `/play/pad` for the pad that lies over the picture. The Pi serves 8 watching pages at once and answers a ninth with status 503.

### What the Pi passes on

`PlayTalk` stands between the page and the PC. It builds each message to the PC anew from the fields that may be in it.

| From the page | What the PC gets |
|---|---|
| `ask` | The browser's name, its picks and its token, its pad as `viewer`, and whether the Pi's controllers play. There is no `stream`, because the Pi receives none |
| `offer` | The browser's WebRTC offer, its size and codecs, and its address in the network, so that the PC answers with an address that the browser can reach |
| `view`, `rest`, `pointer`, `leave` | The same with its known fields |
| Fingers, mouse, keys and text | No message. [They have a way of their own](#from-a-browser) |

What the PC says goes to the page as it came, except for the pad's name and the list of pads, which are the Pi's own.

### What the browser does

The browser and the PC make one WebRTC connection for picture and sound. The PC answers from one UDP port, the one of its web controller, which is 8080 at first.

`play_picture.js` tells the PC what the browser decodes. H.264 is always in the list. HEVC goes in front of it if the browser's Media Capabilities call it smooth and power efficient. The page asks about the screen's own size first, then about 4096x2160 and about 1920x1080 at most. The page asks for 120 pictures a second if the screen draws 100 or more and H.264 at that rate is easy for it. Otherwise it asks for 60.

Once a second the page compares how many pictures came and how many were decoded. After 3 seconds below 95 percent without a loss in the network, it does the first of these that is left:

1. H.264 in place of HEVC.
2. 60 pictures a second.
3. Fewer lines, in the steps 1440, 1080, 720 and 540.

A page that nobody sees says `rest`, and the PC sends it nothing until it is seen again. If a page goes away without a word, the PC keeps its place for 2 minutes. A new access code on the Pi ends the picture at once for browsers that came in with the old one.

---

## Touch, mouse and keyboard

They count only while the PC allows it, with **Let It Control This PC Too** on the card or **Control This PC** in its list of devices. The PC says so in `allowed` and later in `input`.

### From the display

`TouchDesk` and `KeyDesk` decide whether a finger or a key is meant for the PC or for something at the Pi. [Display Internals](display-internals.md#touch-panels-and-the-place-of-a-finger) has those rules. What is meant for the PC goes into the stream's own datagrams.

| Bytes | Content of a message |
|---|---|
| 0 | 1, the mark of such a message |
| 1 | How many places stand at its end |
| 2 to 5 | The message's number |
| 6 to 9 | The number of its first event |
| 10 to 17 | The mouse's whole motion in this stream so far, across and down |
| 18 and on | Up to 64 events of 14 bytes, and then up to 11 places of 5 bytes |

Every message carries all events that the PC has not confirmed. The next one that arrives makes up for all that were lost, so nothing waits for a repeat. The PC answers with the number of the event that it waits for.

- A new event goes out at once, again after 10 and 20 milliseconds, and then every 40 until it is confirmed.
- Motion goes out every 4 milliseconds at most.
- While something is held, a message goes out every 100 milliseconds. After 500 milliseconds without one, the PC lets go of everything.
- When 63 events are unconfirmed, the Pi stops, and everything goes up on the PC.

A key is sent by its place on the keyboard, so the layout on the PC decides which letter it types. A finger's place is two numbers from 0 to 65535, across and down the picture. The PC takes up to 10 fingers.

### From a browser

Between the Pi and the PC there is no stream in this case. The page sends what happens as JSON over its socket, `PageInput` reads it, and `LinkTalkInput` writes the same messages into datagrams of the link, beside the JSON text.

While something is held, the page says so four times a second. After a second of silence `PageInput` lets everything go on the PC and tells the page. The steps of a wheel are gathered for 15 milliseconds.

---

## Controllers

Controllers do not travel with the stream. Remote Link shares them with the linked PC, where each has a row on the **Devices** page, and they work there without a picture too. The PC gets a controller as it is, and the PC's own mappings apply. Rumble comes back the same way.

A game on the PC sees virtual controllers. When the Pi starts to watch, `GiveWatchersControllers` on the PC goes through the Pi's controllers and adds an Xbox Series X|S controller for each one that no virtual controller uses. It adds none in these cases:

- **Automatic Virtual Controller** is off on the PC. It is on at first.
- The `ask` said `"controllers":false`. The Pi says that while a computer has set it up as a USB device, which it reads from `/sys/class/udc`. If that computer is the PC, its games have the controllers over the cable already and would get each press twice.
- The controller connects without pairing, as some do over Bluetooth Low Energy, and nobody has assigned it on the PC yet. It could be a neighbor's.
- Somebody took the controller off its virtual controller while the Pi watched. It stays off until the Pi starts to watch again.
- There is no room for another virtual controller. The controller gets its turn when there is.

The pad on a browser's page is a device of the Pi, so it reaches the PC like the others and gets a virtual controller too.

The Pi's display pages use the same controllers. [Display Internals](display-internals.md#a-controller) says who has them when.

---

## What ends the picture

The PC says `ended` with one of these words. The last four are the Pi's own.

| Word | At the display | When |
|---|---|---|
| `refused` | **Not Allowed** | Somebody pressed **Don't Allow** |
| `noAnswer` | **No Answer** | The card stood for 60 seconds |
| `blocked` | **Not Allowed** | The Pi is set to **Never Allow** on the PC |
| `tooSoon` | **Not Yet** | The wait after a no is not over |
| `busy` | **Other Devices Are Asking** | Three cards are up on the PC |
| `full` | **Four Devices Are Watching** | The PC streams to four devices already |
| `paused` | **Remote Play Is Paused** | Somebody paused it on the PC |
| `off` | **Remote Play Is Off** | It is turned off on the PC, or the engine there is stopped |
| `stopped` | **Stopped on the PC** | Somebody pressed **Stop** there |
| `replaced` | **Playing on Another Page** | Another page took over the place |
| `noScreen` | **No Display** | The PC has had no display for 8 seconds |
| `failed` | **No Picture** | The PC could not encode, or what it said made no sense |
| `lost` | **Connection Lost** | 2 minutes have passed without a new stream |
| `noHevc` | **No Picture** | `failed`, from a PC that was asked for HEVC alone |
| `oldPadForge` | **Needs a Newer PadForge** | H.264 came though the Pi takes HEVC alone |
| `noDecoder` | **No Picture** | The Pi's last decoder failed 10 times in a row |

A word that the Pi does not know shows as `failed`. `unreachable` ends nothing at the display. The PC says it while it sees no direct way, and the Pi goes on searching for one.

On the Pi a picture ends with **Stop**, in the menu over it or beside the PC on the page. It also ends when no display has been there for a minute, and when **Use a Display** is turned off. The Pi then says `leave`, and the PC gives the place away. If the Pi just falls silent, the PC ends the stream after 2 seconds and keeps the place for 2 minutes.

---

## Watching it work

The log has a line for each change: `display: Watching`, `display: Ended, stopped`, `screen: the pictures come in HEVC`, `screen: the sound plays on` and the device's name.

The program's file is `CoreCheck`, and `--serve` is what the service starts. Other options try parts of it.

| Options | What they try |
|---|---|
| `--client` | The thread that asks a PC and shows the display's pages, with a PC that is part of the test |
| `--play` | A browser's messages, its touch, mouse and keys on their way through the Pi, and the files of `play.html` |
| `--show LIBS play FILE` | A saved stream through the decoder to the display. A name that ends in `.hevc` is HEVC |
| `--serve --watch any` | The whole program. It shows a PC by itself and prints a line of numbers every 10 seconds |

Stop the service before the last two. They need the display and the decoders for themselves.

## What has been tried

Tried between a Windows 11 PC and a Raspberry Pi 400 whose HDMI port was told that a display is there. The picture came with HEVC and with H.264 at about 60 pictures a second, none was lost in the minutes that were measured, and the sound had no gap. At the same time a browser on a computer showed the PC in H.264, and its mouse and keys worked the PC, as did a program in place of a controller. Nobody has tried a real TV, a touch screen, a phone, a real controller during Remote Play, the way over the internet, more than one Pi or a Raspberry Pi 5.

## Related pages

- [Remote Play](../features/remote-play.md): the picks, the menu and the messages from the user's side
- [Video Decoder Internals](video-decoder-internals.md): what happens to a picture after `LinkPlay`
- [Display Internals](display-internals.md): the refresh, the pages and who has the controllers
- [Page Server Internals](page-server-internals.md): the paths and sockets of the Pi's page

*Last updated for PadForge Embedded 7.0.0.*
