# Sound Internals

*Every way that sound takes through the Pi: from the computer to a controller and back, from macros and rumble to a sound card, from a PC on the network to a display or a browser, and from a microphone to a voice macro.*

PadForge's sound code is written for Windows, on top of NAudio, a library that plays and records there. The Pi runs the same code. It answers NAudio's names with [classes of its own](windows-layer.md#stand-ins-for-code-that-talks-to-windows), which play and record through ALSA, the sound system of the Linux kernel. libsndfile and `libboxsound` read sound files, and `libvosk` recognizes speech.

Paths on this page that begin with `tools/` are in PadForge Embedded's repository. The others are in PadForge's, in the folder `PadForge.App/Common/Input` unless they name another one.

## Files

| File | What it does |
|---|---|
| `tools/box/model/shims/BoundaryAudio.cs`, `BoundaryAudioFiles.cs` | The player and the readers of sound files |
| `tools/box/model/shims/BoundaryAudioCapture.cs` | Recording |
| `tools/box/model/shims/BoundaryAudioEndpoints.cs` | The list of sound cards, the default output, mutes and notices |
| `tools/box/model/shims/BoxHostSound.cs` | What the computer plays, as one stereo stream |
| `tools/box/model/screen/ScreenSound.cs` | Remote Play's sound on a display |
| `tools/libboxsound/` | The decoder for AAC, M4A and WMA files |
| `tools/libvosk/` | The build of the speech recognizer and the packing of its model |
| `AudioPassthroughService.cs` | The sound of a DualSense and a DualShock 4, in both directions |
| `HapticToneService.cs`, `WiiSpeakerService.cs` | Sound as vibration, and the speaker of a Wii Remote |
| `SoundMacroService.cs`, `PadForge.App/Common/SoundPackageManager.cs` | Macro sounds and sound packages |
| `RumbleAudioService.cs`, `RumbleAudioSampleProvider.cs` | Bass shakers |
| `AudioBassDetector.cs` | Rumble and light that follow the computer's sound |
| `PadForge.App/Services/VoiceMacroService.cs`, `VoskVoiceEngine.cs` | Voice macros |

## The paths

| Sound | Comes from | Goes to |
|---|---|---|
| The computer's sound | The sound card of a virtual PlayStation controller | The real PlayStation controllers on that slot |
| The mirror | The sound cards of all virtual controllers, added up | Any controller with a speaker, or with haptics that can play a sound or a tone |
| A game's haptics | Channels 3 and 4 of a virtual DualSense's card | A DualSense's haptics, the actuators or motors of other controllers, bass shakers |
| The microphone | A real PlayStation controller | The virtual one's microphone, and so the computer |
| Macro sounds | A file or a sound package | The controllers on the slot, or the Pi's default output if none can play |
| Bass shakers | A slot's rumble | The output picked on the card |
| Remote Link | The side that uses a controller | The side where the controller is plugged in |
| Remote Play | The PC, over the network | The display's HDMI socket, or a browser |
| Voice macros | The Pi's microphones and those of Bluetooth controllers | The speech recognizer |

PadForge mixes in stereo at 48,000 Hz with 32-bit floats. If a card or a controller takes something else, the conversion comes last.

## How the Pi finds sound cards

The program talks to ALSA's library, `libasound.so.2`, and needs no sound server. Its user `_padforge` is in the group `audio`.

`AlsaEndpoints.List` walks the cards and asks each device of a card in both directions. It passes over the card of an HDMI socket without a display, because the kernel makes that card all the same and refuses to open it. Each direction that a device has becomes one endpoint, so a headset gives two. Its name is the card's, a colon and the device's. The program opens it as `plughw:CARD=ID,DEV=N`. That is ALSA's plug layer, which converts format, rate and channels to what the card takes.

The default output is the first of these:

1. The output that ALSA itself calls `default`, if it opens. The program opens it under that name, so a default in `/etc/asound.conf` counts. A busy one counts as well, because the program may be what holds it.
2. The first output in the list that opens or is busy.
3. None. A sound for the default output then plays nowhere.

The choice stands until the list of cards changes or the output fails. What the second or the third step gave is kept for 10 seconds, since a display that is plugged in later changes no card. The default microphone is picked in the same way.

udev reports cards that come and go. `EndpointNotices` compares the list before and after, and tells PadForge's listeners what Windows would tell them. A display that is plugged in raises no such notice, so PadForge finds its output the next time it reads the list.

The program sets no volume and no mute on a card. It reads a card's mute from ALSA's mixer, from switches such as `Master`, `PCM` and `Capture`, four times a second while the mute light of a DualSense follows that card.

A controller's sound card has to be told from the others. On Windows a container ID ties the card to the controller. On the Pi `BoxHidDevices.cs` makes that ID from the USB device that both belong to.

## Playing

Windows mixes everything that plays on one output. ALSA gives the Pi's HDMI card to one stream at a time. So `AlsaOutput` mixes inside the program, with one ALSA stream for each output:

- The first player opens the stream and the last one closes it.
- It runs at 48,000 Hz with 32-bit integers and asks the card for a buffer of 30 ms. It has the fewest channels that the card takes, and at least two. A DualSense's card has four.
- Its thread, `box sound`, waits for free room in the buffer, reads as much from every player, adds it up, clips it at full scale and writes it.
- A mono sound goes to the first two channels. Any other keeps its channel numbers, so a stereo sound stays off the haptics of a DualSense.
- After a gap the stream starts again. If the card fails, each player ends with the error, and the default output is looked for again.

PadForge asks for a buffer length with each player, 60 ms for macro sounds. The Pi does not use it, because the players of an output share one buffer.

## Recording

ALSA lets one reader have a microphone. `AlsaInput` shares that reader among all recordings of the same device. The first recording opens the microphone and the last one closes it. Its thread, `box microphone`, takes what the card has every 5 ms, and the last second is kept. The card's own buffer holds 200 ms.

Each recording reads from that second on a thread of its own, `box capture`, in the format it asked for. By default it wakes every 50 ms. One that falls more than a second behind loses its oldest sound, and the others notice nothing.

## The computer's sound

Three presets have a sound card, all with 16-bit samples:

| Preset | Speaker | Microphone |
|---|---|---|
| **DualSense (PS5): Full**, **DualSense Edge (PS5): Full** | 4 channels at 48,000 Hz: left, right and the two haptics | 2 channels at 48,000 Hz |
| **DualShock 4 v2 (CUH-ZCT2): Full** | 2 channels at 32,000 Hz | 1 channel at 16,000 Hz |

[USB Bridge Internals](usb-bridge-internals.md#sound) tells how the packets come off the cable. HIDMaestro hands their sound on with `HMUsbAudio.Output.FramesReceived`. Two parts of the program take it. One is `AudioPassthroughService`, described here. The other is [`BoxHostSound.cs`](#what-hears-the-computer).

### To the controllers on the slot

1. The haptics go their own way first. See [Haptics](#haptics).
2. The computer's volume and mute arrive as commands beside the sound. PadForge applies them to the samples.
3. The sound of a virtual DualShock 4 is resampled from 32,000 to 48,000 Hz.
4. The sound goes into a ring for each PlayStation controller on the slot. It holds half a second, and the controller reads 20 ms behind. One that falls more than 250 ms behind jumps forward.

A controller on several slots plays the sound of the first of them.

What a controller plays is a sum. Each time its output needs samples, PadForge adds up its macro sounds, the mirror and the computer's sound. Crossfeed, the equalizer and the limiter follow in that order.

The thread `PadForge.AudioWorker` opens and closes these outputs, at every change and every 5 seconds. A PlayStation controller has one while its mirror is on, while a macro on its slot has a sound, or while the virtual controller has a sound card.

### On a cable

A controller on a cable is a sound card. The first-model DualShock 4 (CUH-ZCT1) is the exception. It has sound over Bluetooth and on Sony's USB wireless adapter. **Output Path** decides which channel of the card carries what:

| **Output Path** | Channel 1 | Channel 2 |
|---|---|---|
| **Default**, **Speaker Only** | Silence | Mono |
| **Headphones (Stereo)** | Left | Right |
| **Headphones (Mono)** | Mono | Silence |
| **Headphones + Speaker** | Mono | Mono |

**Follow Headphone Jack** works as **Headphones (Stereo)** while something is plugged in and as **Speaker Only** while nothing is. The thread `PadForge.JackWatch` reads the jack from the controller's input reports. Where the virtual controller has a sound card, `PadForge.PersonaUsbJack` does this for the first DualSense on a cable, and `PersonaBtMic` for a controller whose microphone it reads. Until the first reading, the path is **Default**.

### Over Bluetooth

Over Bluetooth the sound travels in HID output reports, to the controller's hidraw node. The thread `PadForge.BtAudio` makes a pass every 10.67 ms, which is 512 samples at 48,000 Hz. It runs [ahead of ordinary threads](architecture-overview.md#priorities).

A DualSense takes `Opus`, one frame of 480 samples for each pass. So the 512 samples are resampled to 480, and the encoder, set to 160 kbit/s, turns them into 200 bytes. A DualShock 4 takes SBC. Its sound is resampled to 32,000 Hz and cut into frames of 4 ms. Both get mono on every path but **Headphones (Stereo)**.

| What goes out | Report | Bytes |
|---|---|---|
| DualSense: sound, with or without haptics | `0x35` | 334 |
| DualSense: haptics alone | `0x32` | 142 |
| DualShock 4: four frames | `0x17` | 462 |
| DualShock 4: two frames | `0x14` | 270 |

A pass that comes too late is left out and never made up for. After two seconds of silence a DualSense gets no more sound, and its haptics go out alone. A DualShock 4 gets silence for as long as its output is open.

**Audio Buffer Length** is a byte in the header of both reports to a DualSense. It sets the controller's own buffer.

## Haptics

A game that drives a DualSense's haptics plays them as sound on channels 3 and 4. Who feels them depends on what is on the slot:

- A DualSense plays them itself. On a cable they are channels 3 and 4 of its card. Over Bluetooth 16 samples become one, so it gets 3,000 Hz with 8 bits.
- A controller that takes sound as vibration plays them if **Play DualSense Haptics on This Controller** is on. A Steam Controller 2026 starts with it on.
- Every other controller gets them as rumble, and bass shakers follow them too. `PersonaHapticRumble.cs` measures how loud each channel is, the left one for the low motor and the right one for the high motor. A new level comes every 10 ms at most, and one older than 100 ms counts as none.

### Sound as vibration

`HapticToneService` plays the mirror, macro sounds and a game's haptics on controllers whose actuators can do more than rumble. `WiiSpeakerService` plays the mirror and macro sounds on the speaker of a Wii Remote. Each controller has a thread of its own, `PadForge HD Haptic` or `PadForge Wii Speaker`. While something plays, that thread makes a pass every 10 ms and runs ahead of ordinary threads.

| Controller | What it gets |
|---|---|
| Steam Controller 2026 on a cable | The sound at 8,000 Hz in stereo with 16 bits, in report `0x88` |
| Steam Controller 2026 on its dongle | The sound at 8,000 Hz in stereo with 8 bits (mu-law), in report `0x88` |
| Steam Controller 2026 over Bluetooth | The sound at 4,000 Hz in stereo with 8 bits (mu-law), in report `0x88` |
| Flydigi Apex 6 Pro | The sound up to 400 Hz, 1,000 samples a second for each grip |
| Wii Remote | The sound at 2,000 Hz with 8 bits, 20 samples in a report `0x18` |
| Joy-Con, Switch Pro Controller | A tone every 10 ms, 41 to 626 Hz, in report `0x10` |
| Steam Controller (2015) | A pitch, in feature report `0x8F` |
| SInput controllers | A tone, 41 to 1,252 Hz, in report `0x03` |

For a tone the sound is resampled to 8,000 Hz and reduced to one channel. A hundred times a second `HapticToneReducer` looks at the last 83 ms and finds one loudness and one pitch between 40 and 1,300 Hz. Noise without a pitch keeps the last one.

### The grips of a Steam Controller 2026

This controller plays samples, so everything there is to feel goes into one stream (`HapticToneService.Triton.cs`): the mirror and macro sounds, a game's haptics, its rumble and its trigger effects.

1. PadForge asks the controller with report `0x86` whether it takes the format. The controller answers in input report `0x44` within 250 ms. PadForge asks three times at most.
2. After a yes, the rumble goes into the stream too: the heavy motor as a tone of 40 to 52 Hz in the left grip, the light one as a tone of 56 to 74 Hz in the right one. Without an answer the stream runs beside the controller's own rumble. After a no, the controller gets tones in report `0x83`.
3. A trigger effect becomes clicks, ticks, knocks and tones in `TritonTriggerHaptics`, which follows the position of the trigger.
4. The samples leave in reports of 15 frames on a cable and of 31 on the other two connections. That is 533 a second on a cable, 258 on the dongle and 129 over Bluetooth. If the dongle does not keep up, PadForge goes on with 4,000 samples a second there.

The stream stops ten seconds after the last thing to feel.

On Windows eight reports can wait in the driver at once. A write to a hidraw node waits until the controller has taken the report, so `libwinshim.so` has two threads for each controller that write in turns. While the first waits for the controller, the second already has the next report in line.

## The microphone

The virtual controller's microphone has one source. PadForge takes the first of these that is on the slot:

1. A DualSense on a cable, from its sound card.
2. A DualSense over Bluetooth. Its input reports carry `Opus` frames of 10 ms, 71 bytes each.
3. A DualShock 4 on USB, from its sound card.
4. A DualShock 4 over Bluetooth, from a headset in its jack. Its input reports carry SBC or mSBC.

The sound is converted to the rate of the virtual microphone, and the computer's microphone level and mute are applied. `HMUsbAudio.Microphone.Submit` takes it and holds up to 256 ms. While the computer does not record, only one block waits there, so a recording begins with fresh sound.

A DualSense's microphone stays open over Bluetooth for as long as the controller is the source. The thread `PersonaBtMic` reads it. While nobody listens, the Pi does not decode it. A DualShock 4's is turned on only while a headset is in the jack and somebody listens, and it goes off two seconds after the last listener.

## What hears the computer

On Windows the mirror, **Audio Rumble** and the light bar's audio modes record what the PC's default output plays. The Pi has no games of its own, so `BoxHostSound.cs` takes that place. It adds up what the computer plays to all virtual controllers, as one stereo stream at 48,000 Hz. A part of PadForge that asks for the default multimedia output gets this stream. The Pi's own sounds go to the default console output, and the stream does not have them.

- The haptics are not in the stream, and the computer's volume is not applied to it.
- Two cards that play at once are added. A card that has given nothing for 50 ms is not waited for.
- While the computer plays nothing, the listeners get nothing.

The bass detector gets the stream every 10 ms. Eight low-pass filters in a row leave what is below 80 Hz by default. The mirror reads through a ring of half a second and stays 20 ms behind. Each gap adds 10 ms, up to 100 ms, and each silent second takes 1 ms off again.

ALSA cannot record what a card plays, so none of the Pi's outputs is in the list of **Mirror Source**. It has **System Default**, and the outputs of `snd-aloop` where that is loaded. `snd-aloop` is the kernel's loopback card, which the checks use.

## Macro sounds and packages

1. `SoundMacroService.Play` looks for the decoded sound in memory. It keeps up to 128 MB there and drops the one that was played longest ago.
2. If it is not there, another thread decodes the file to stereo at 48,000 Hz. It stops after 128 MB, which is 5 minutes and 49 seconds. A file with more than two channels is refused.
3. The sound goes to every controller on the slot that can play one: PlayStation controllers, Wii Remotes and those that play it as vibration.
4. If there is none, the sound goes to the Pi's default output. That output then stays open. It closes when a PlayStation controller on the slot gets an output of its own, when a profile is applied or when the engine stops.

A PlayStation controller whose output is still being opened loses the sound.

A sound package is a zip file with the ending `.pfsounds`. A macro names a sound in it as `pfsound://Package/file.wav`. PadForge reads the sound straight from the zip, up to 64 MB for one, and unpacks nothing.

### Reading a sound file

On Windows, Media Foundation reads sound files. On the Pi two libraries share the work. libsndfile, Debian's package `libsndfile1`, reads WAV, FLAC, Ogg and MP3. `libboxsound.so` reads AAC, M4A and WMA.

The content of a file decides, not its ending. A file whose first bytes look like AAC, M4A or WMA goes to `libboxsound` at once. Any other goes to libsndfile, and to `libboxsound` if libsndfile refuses it. A file that neither can read does not play.

`libboxsound.so` is FFmpeg 7.1.6, cut down to these kinds and without network code. `tools/libboxsound/build-libboxsound.sh` builds it. It has three calls: `boxsound_open`, `boxsound_read` and `boxsound_close`. It reads the first audio track, passes over a block that does not decode, and refuses protected files.

## Bass shakers

`RumbleAudioSampleProvider` makes four sine tones, one for each motor of the virtual controller. By default the low motor is 40 Hz, the high motor 80 Hz and each trigger 60 Hz.

- Each output has one player, which all slots on it share.
- A tone rises and falls with a time constant of 5 ms, so it does not click.
- One tone reaches a quarter of full scale, so four together do not clip.
- If the input loop gives no levels for a second, the tones fade out.
- `RumbleAudioService` checks its outputs every 5 seconds. A picked output that is gone plays nothing, and no other takes its place.

## Remote Link

A controller can be plugged in on one side of [Remote Link](../guides/remote-link.md) and used on the other. What it plays crosses the link. Its microphone does not.

- The Pi uses a DualSense or a DualShock 4 of the other side. It mixes the sound as for a controller of its own and sends it on the passes of `PadForge.BtAudio`, silence included: 16-bit stereo at 48,000 Hz, in blocks of 1,024 bytes. A game's haptics go over as rumble.
- The other side uses one that is plugged into the Pi. `FeedRemoteAudio` puts the blocks into a ring of half a second, and the controller plays them in place of the Pi's own sounds. Its output opens with the first block and closes at the first check after two seconds without one.

A controller that plays tones gets no sound this way. The side that uses it sends a pitch and a loudness up to a hundred times a second, and the other side plays that tone.

## Remote Play

The PC encodes its sound as `Opus`, in stereo at 48,000 Hz. [Remote Play Receiver](remote-play-receiver.md#the-sound) describes the queue that evens out the network.

On a display, `ScreenSound` plays it through the same `AlsaOutput` as everything else, so a macro sound on the same socket mixes in. It tries the card of the display's socket, `vc4hdmi0` or `vc4hdmi1`, once a second, and from the fourth try on the default output as well. If the card has asked for no samples for 250 ms, it was opened again. The sound then gets a new queue, because the old one would play late.

In a browser the sound does not pass through the Pi. The PC sends it to the browser over WebRTC, and the browser decodes and plays it. It begins muted, and the page asks with **Tap the picture for sound** or **Click the picture for sound**.

## Voice macros

`VoiceMacroService` listens while voice macros are on and a phrase is registered. Its thread `VoiceMacro` makes one recognizer for each microphone:

- Each **Microphone** row of the Devices page, the microphone of a DualSense on a cable among them.
- Each DualSense and DualShock 4 on Bluetooth, whose microphone comes in input reports. If the computer gets this microphone too, the recognizer takes a copy of the sound. If not, the thread `VoiceBtMic` reads the controller.

A recognizer takes one channel at 16,000 Hz with 16 bits. It knows the registered phrases and `[unk]`, which stands for all other speech. The least certain word gives a phrase its confidence. If that reaches **Minimum Confidence**, the phrase's button is pressed for 175 ms. A microphone that does not open is tried again after 3, 6, 12 and then every 24 seconds.

On a PC, Windows' own recognizer fills in until the speech model is ready. The Pi has no such recognizer, so it hears nothing before that. The model, `vosk-model-small-en-us-0.15`, is packed in the program. Its first use unpacks 68 MB to `/var/cache/padforge-embedded/voice-models`. When every file is on the card, a file named `on-the-card` marks the model as whole. A model without that mark is removed at the next start and unpacked again.

`tools/libvosk/build-libvosk.sh` builds the recognizer from source: Vosk 0.3.38 with Kaldi, OpenBLAS, CLAPACK and OpenFST.

The macro steps **System Volume** and **App Volume** are not on the Pi. They set the volume of Windows.

## Checks

`CoreCheck` tries these parts one by one. `tools/box/corecheck` has its source.

| Call | What it does | What it needs |
|---|---|---|
| `--sound` | Reads sound files, lists the outputs and plays two sounds at once | A sound card for the playing |
| `--host-sound` | Counts every sample of the computer's sound and of the microphone | A computer at the USB port |
| `--peer-sound` | Plays a tone on a controller as sound from Remote Link | A PlayStation controller |
| `--capture` | Records one microphone several times at once | `snd-aloop` |
| `--outputs` | Reads the mute of an output and opens a busy one | `snd-dummy` |

## In the log

PadForge's own lines have `DIAG` in front. `sudo journalctl -u padforge-embedded | grep DIAG` shows them. Slots count from 0.

| Line | Meaning |
|---|---|
| `SINK build USB endpoint OK guid=... ch=4` | A controller's sound card was found, with four channels |
| `SINK build USB endpoint MISS guid=...` | The controller's sound card is not there yet. The program tries again every 5 seconds |
| `SINK build BT open FAILED guid=...` | The controller's hidraw node did not open |
| `PERSONA ctrl fn=speaker ...` | The computer changed the volume or the mute of a virtual DualSense. A DualShock 4 has `headset` here, and the microphone of both has `microphone` |
| `PERSONA mic host capture pin OPEN` | The computer records |
| `JACKWATCH plugged=True ...` | Something is in a controller's headphone jack |
| `VOICE [...] listening (vosk, 3 phrases, ...` | A microphone is being listened to |
| `VOICE [...] heard "..." conf=0.93 gate=1 fires=1` | A phrase was heard and pressed its button |
| `screen: the sound plays on ...` | The output for Remote Play, without `DIAG` in front |

Lines that come all the time stay [out of the journal](logs-and-diagnostics.md#what-stays-out-of-the-log). A [snapshot](logs-and-diagnostics.md#a-snapshot) and a recording have them:

| Line | Meaning |
|---|---|
| `PERSONA rx slot=0 ...` | The computer's sound arrives. One line every 2 seconds |
| `PERSONA haptics slot=0 ONSET ...` | A game has begun to play haptics |
| `BTAUDIO guid=...` | The sound that goes to a DualSense over Bluetooth. One line every second |

## What has been tried

Remote Play's sound from a Windows 11 PC was recorded on a Raspberry Pi 400 whose HDMI port was told that a display is there. It came in stereo without a gap. Most other paths have run on that Pi against stand-ins alone: a Linux system in the computer's place, programs that answer as the controllers do, and the kernel's loopback card. A Windows 11 PC has played haptics to that Pi over the cable, and no other sound from one has been checked. Nobody has heard a Pi on a real controller, display or amplifier, and nobody has spoken into a real microphone. The stream to a Steam Controller 2026 works on a real one over Bluetooth with PadForge 7.1.0 for Windows. With PadForge Embedded it has run against a program that answers as the controller does: on a cable at the Pi, on a cable and on the dongle at a PC with Linux. Over Bluetooth it has not been tried there yet. The sound of a DualShock 4 on USB has not been tried in any form, and neither has sound between two machines over Remote Link.

## Related pages

- [USB Bridge Internals](usb-bridge-internals.md): how sound packets come off the cable
- [Remote Play Receiver](remote-play-receiver.md): the stream that the PC's sound belongs to
- [Outputs to Devices](device-outputs-internals.md): rumble, triggers and lights
- [Controller Audio](../features/controller-audio.md): the settings on the page
- [Voice Macros](../features/voice-macros.md): phrases and their settings

*Last updated for PadForge Embedded 7.1.0.*
