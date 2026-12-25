# Video Decoder Internals

*How PadForge Embedded decodes H.264 and HEVC in the Raspberry Pi's hardware, keeps track of the pictures, and hands them to the display without a copy.*

A PC encodes its screen and streams it. The Pi decodes the stream and shows it on the display at its HDMI port. Linux has one driver for H.264 and one for HEVC. `tools/libboxscreen` talks to both directly, with no media library in between.

| | H.264 | HEVC |
|---|---|---|
| Boards | Raspberry Pi 4 Model B, 400 | Raspberry Pi 4 Model B, 400, 5, 500, 500+ |
| Device | `/dev/video10` | `/dev/video19` and a `/dev/media` node |
| Driver in the kernel | `bcm2835-codec` | `rpi-hevc-dec` |
| Kind of decoder | Stateful. It reads the stream and remembers earlier pictures by itself | Stateless. The program reads the stream and says for each picture what it needs |
| Largest picture | 8,160 blocks of 16x16 pixels, such as 1920x1088 | 4096x4096 |
| Decoded pictures lie in | Rows | Columns of 128 bytes |
| Buffers for the stream | 4 of 2 MiB | 3 of 2 MiB |

The program knows by the device files which of the two a board has. It asks a PC for 1920x1080 at most, in both codecs. How the stream reaches the decoder is on [Remote Play Receiver](remote-play-receiver.md).

---

## Files

Files without a folder are in `tools/libboxscreen`.

| File | What it does |
|---|---|
| `boxscreen.h` | The library's calls, one half for decoding and one for the display |
| `decoder.c`, `decoder.h` | The calls for decoding, the buffers, and all of H.264 |
| `hevc.c` | HEVC: requests to the driver, buffers for pictures, reference pictures |
| `hevcread.c`, `hevcread.h` | Read what an HEVC stream says about its pictures. They never call the kernel |
| `display.c` | The display's planes, on [Display Internals](display-internals.md#the-planes) |
| `test/` | Programs that try the parts by themselves |
| `ScreenLib.cs` in `tools/box/model/screen` | The same calls for C# |
| `BoxScreen.cs` there | Feeds the decoder, shows its pictures, and starts anew after a failure |

The installer compiles the C files on the Pi into `libboxscreen.so`. They need the kernel's headers and no other library. The program runs without root. Its service adds the group `video` to its user, and that group may open the decoders' devices.

---

## The library's calls

The two halves know nothing of each other. A picture goes from one to the other as a small record. One thread makes all calls. An answer below 0 is one of Linux's error numbers.

| Call | What it does | Answer |
|---|---|---|
| `boxdec_open` | Opens a device for a codec. The caller names the largest size it expects and how many pictures it may hold at once | The decoder, or an error |
| `boxdec_feed` | Takes one whole access unit, which is all that belongs to one picture, with start codes. A number goes along, the stamp | 1 if it was taken, 0 if there is no room yet |
| `boxdec_next` | Gives the next decoded picture | 1 with a picture, 0 for none yet, 2 if the buffers for pictures are new. That is so at a change of size, and in HEVC at the first picture too |
| `boxdec_release` | Takes a picture's buffer back | An error for a buffer that the caller does not have |
| `boxdec_pixels` | Gives the tests the pixels of a buffer | Their address, or null |
| `boxdec_fd` | The descriptor to wait on | Below 0 while an HEVC decoder has nothing to do |
| `boxdec_close` | Ends the decoder and frees everything | |
| `boxscreen_wait` | Waits for up to 8 descriptors, with a time limit | One bit for each that is ready |

A picture's record has the number of its buffer, a descriptor for that buffer, the width and the height, how the pixels lie in memory, the stamp, and two flags. One says that the picture is damaged. The other says that it is a key picture, which needs no other one.

`BoxScreen` counts the units and uses the count as the stamp. So the program knows for each picture when it arrived, when it was decoded, when it was sent to the display and at which refresh it was shown.

### One thread for everything

The thread `box screen` owns the decoder and the display. It waits for three things at once: the decoder, the display, and a wake-up from another thread, such as the one that receives a picture. Then it goes through these steps:

1. It feeds the decoder until that has no room. A unit that found no room is offered again within 5 milliseconds.
2. It takes all decoded pictures and asks the display for the newest one.
3. It feeds the decoder again, since a buffer may have come free.
4. It takes the display's news of the last refresh and sends the next change.
5. It gives back the pictures that the display no longer needs.

The program opens a decoder with the first key picture, for 1920x1080 and with four pictures that it may hold. It closes one decoder before it opens another.

---

## H.264

The driver takes the stream at one side and gives pictures at the other. What later pictures need, the decoder keeps by itself.

`boxdec_open` does this:

1. It asks the driver to report a change of the picture's size.
2. It sets up four buffers for the stream.
3. It asks for pictures as NV12 in rows.
4. It asks how many buffers for pictures the driver needs, which is one, and adds the caller's four.
5. It exports each of these buffers for the display, hands them to the driver and starts both sides.

An access unit is copied whole into a free buffer. The driver marks every such buffer as the end of a picture, so the decoder begins with it at once and does not wait for the next one. The stamp travels as the buffer's time and comes back with the picture.

If the stream says that no picture is shown out of order, the decoder gives each picture back as soon as it is done. PadForge on the PC tells its encoders to use no such pictures.

Three traps of this decoder are handled in `decoder.c`:

- The driver accepts 1920x1920. The hardware stops after 8,160 blocks without an error and leaves the rest of the buffer as it was. The library counts the blocks and refuses a larger picture with `EFBIG`.
- A buffer has a multiple of 16 rows, so 1920x1080 lies in 1,088. The driver's selection rectangle says which part is the picture.
- For columns, the driver rounds the rows of a column up to a multiple of 32, but the decoder leaves no such gap. The library works out the number itself. Only the tests use columns in H.264.

---

## HEVC

This decoder keeps nothing between two pictures. For each one the program says where its slices are, what their heads and the parameter sets say, and which earlier pictures it builds on. The kernel calls such a package a request.

### Opening the decoder

1. The library looks for the media device of the same driver, which gives out the requests. It finds its number under `/sys/dev/char`, in the folder of the video device.
2. It compares the size of five control structures with the running kernel's. Kernels before 6.0 had others, and with those the opening ends in `ENOTSUP`.
3. It sets up three buffers for the stream.
4. It tells the driver that each request has one whole picture and that slices come without start codes.
5. It takes eight requests from the media device.

There are no buffers for pictures yet. The first key picture tells how large they are and how many it takes.

### Reading the stream

`hevcread.c` reads parameter sets and the heads of slices bit by bit, as chapter 7 of ITU-T H.265 describes them. An encoder puts a byte of 3 behind two bytes of 0, so that no start code comes about by chance, and the reader takes it out. Each number is held against its limits before anything uses it.

| Part of the stream | What happens to it |
|---|---|
| Sequence parameter set | Read and kept, up to 16 |
| Picture parameter set | Read and kept, up to 64 |
| Slice | Its head is read, and the whole slice goes to the decoder |
| End of the sequence or of the stream | The next key picture begins anew |
| All else, and every layer above the first | Skipped |

The library takes 8 bits and color at half the width and half the height, which is the Main profile. The driver would take 10 bits as well, but the library ends such a stream with `ENOTSUP`.

Encoders work in blocks. If a picture's size is no multiple of a block, the encoder adds rows or columns, and the stream says how many to cut off. The library cuts at the right and at the bottom, where encoders add them. It ignores a cut at the left or at the top.

### One request for each picture

`hevc_feed` turns an access unit into a request:

1. It takes back the stream buffers that the driver has read. If there is no free stream buffer, no free buffer for a picture or no free request, the answer is 0.
2. It goes through the parts of the unit. Parameter sets are read and kept.
3. With the first slice, it works out the picture's place in the order of showing and which earlier pictures it needs.
4. It copies each slice into the stream buffer, without its start code. The slice's head goes into a list, together with the place of its data and the numbers of its reference pictures.
5. It puts the controls into the request: both parameter sets, the reference pictures, the list of slices, and the scaling lists if the stream uses them.
6. It queues the stream buffer with the request, then a buffer for the picture, then the request itself. From here on the driver works.
7. It notes which buffers have to stay for later pictures.

| Control in the request | What it holds |
|---|---|
| `V4L2_CID_STATELESS_HEVC_SPS` | The sequence parameter set: size, blocks, coding tools |
| `V4L2_CID_STATELESS_HEVC_PPS` | The picture parameter set, with the widths of its tiles worked out |
| `V4L2_CID_STATELESS_HEVC_DECODE_PARAMS` | The picture's place in the order of showing, and up to 16 earlier pictures with their times |
| `V4L2_CID_STATELESS_HEVC_SLICE_PARAMS` | For each slice its head, where its data begins and which of those pictures it uses |
| `V4L2_CID_STATELESS_HEVC_SCALING_MATRIX` | The scaling lists |

The hardware decodes in two phases. The first reads the bits, and the second builds the picture. The driver holds up to three pictures of a stream for the first phase, so while one picture is built, the next is being read. A stream buffer comes back after the first phase, and the request is over after the second. The library then empties the request and uses it again.

Pictures come out in the order in which they went in. The library does not sort them, since the PC's encoder uses no other order.

### Reference pictures

The library keeps a record, a `Place`, for each buffer.

| Field | What it says |
|---|---|
| `number` | Which picture is in it. Pictures count from 1 |
| `stamp` | The caller's number for it |
| `order` | The picture's place in the order of showing |
| `kept` | Whether later pictures may build on it, for a short or for a long time |
| `needed` | The last picture that may look at it |
| `busy` | Whether the driver has it |
| `shown`, `key`, `damaged` | What the caller has to know |

The stream has only the low bits of a picture's place in the order of showing. The library works out the rest from an earlier picture, as chapter 8.3.1 of the standard says. A slice names the pictures it needs by their distance in that order, and those that are kept for a long time by their place in it. The library finds their buffers and lists them for the driver. The driver knows a picture by the time that its own request had, and the library uses `number` as that time.

A buffer is free for a new picture when all of this is true:

- The driver does not have it.
- No later picture may build on it.
- Every picture that may look at it is done.
- The caller has released it.

Of the free ones, the buffer with the oldest picture is taken.

The stream says how many pictures it keeps. To these the library adds four for the caller, one for the picture in work, and one so that the driver has no gap. A stream that keeps two pictures gets 8 buffers, each of 3,133,440 bytes at 1920x1080. If the kernel gives one buffer less, that is still enough. With fewer than that the decoder ends with `ENOMEM`. It never has more than 32.

If a picture that is needed never came, the driver uses another one in its place, and the library marks the result as damaged.

HEVC has three kinds of key picture. After an IDR picture nothing looks back. After a CRA picture, some that are shown before it may still build on older ones. If the decoder has just begun with a CRA picture, the older ones never came, so the library leaves such pictures out. It does the same after a BLA picture, which marks the place where a stream was cut.

---

## From the decoder to the display

A decoded picture is NV12 in both codecs: one byte of brightness for each pixel, and two bytes of color for each block of 2x2 pixels.

| | Rows, for H.264 | Columns, for HEVC |
|---|---|---|
| `stride` | Bytes in a row | Rows in a column, brightness and color together |
| `rows` | Rows of brightness | The same |
| Color begins | `rows` times `stride` bytes after the picture's start | In each column, `rows` times 128 bytes after the column's start |
| 1920x1080 | 1,088 rows of brightness, and 544 of color behind them | 15 columns of 1,632 rows, 1,088 of them brightness |

The processor never touches these pixels:

1. When the library sets up its buffers, it exports each as a DMABUF (`VIDIOC_EXPBUF`). That is a descriptor which another driver can open.
2. `boxdisp_picture` hands it to the display's driver, which gives back a handle (`DRM_IOCTL_PRIME_FD_TO_HANDLE`).
3. From the handle, the kernel registers a frame (`DRM_IOCTL_MODE_ADDFB2`): the size, the format, and where the color begins. For columns, the modifier `SAND128` says how many rows a column has. This happens once for each buffer.
4. The next change of the display names that frame, and the plane reads the decoder's buffer while the image goes out. The hardware scales it and turns it into red, green and blue.
5. When a refresh has shown a newer picture, `boxdisp_freed` names the old buffer, and `BoxScreen` calls `boxdec_release`.

In H.264 the buffer then goes straight back to the driver. In HEVC a later picture may still build on it, so the release only takes away the caller's claim.

---

## A change of the picture's size

A PC sends fewer lines when the network is slow, and another size when somebody picks another quality or display. A new size always begins with a key picture. The display keeps its last picture until the first new one is there.

In H.264 the decoder finds out by itself. The driver reports the change, and the library frees the buffers for pictures and sets up new ones. The side of the stream runs on. Pictures of the old size that nobody has taken yet are dropped.

In HEVC the library finds out, at the first slice of the key picture. Either the size is another one, or the stream now keeps more pictures than there are buffers for. `boxdec_feed` answers 0, so the unit stays with the caller. `boxdec_next` first gives out what is still in the driver. Then `make_places` goes through these steps:

1. Stop the side of the stream.
2. Stop the side of the pictures and free its buffers.
3. Give the driver the new sequence parameter set, since the picture formats it offers depend on that.
4. Give it a list of slices at its full length of 200.
5. Set the new picture format and read back how many rows a column has.
6. Set up and export the new buffers.
7. Start the side of the pictures, then the side of the stream.

`boxdec_next` answers 2, and `BoxScreen` offers the unit again.

!!! warning "Both sides have to stop"
    When a stream predicts motion from earlier pictures, the driver gives each picture that others may build on a piece of memory for its motion. The size of a piece follows from the picture format at that moment: 61,440 bytes at 1280x720 and 130,560 at 1920x1080. The driver keeps the pieces in a list, uses them again without a look at their size, and frees them only when the side of the stream stops. If the side of the pictures stops alone, the motion of a larger picture runs over the end of a small piece into other memory. That can stop the whole Pi.

---

## What the HEVC driver leaves to the program

These rules come from the driver's source in kernel 6.18. They matter to everybody who changes `hevc.c`.

| What the driver does | What the library does about it |
|---|---|
| It uses the memory for motion again without a look at its size | `make_places` stops both sides |
| It may still read a list of slices when the kernel replaces it by a longer one and frees it | `make_places` sets the list once at its full length |
| With pictures in columns it counts the bits of a slice from the start of the buffer | `hevc_feed` gives each slice the bits up to its end |
| It does not check that slices go forward from tile to tile | `send_picture` refuses a picture whose slices go back |
| It asks for the next picture before the present one stands in line for the hardware | Three stream buffers, so that no picture waits in the kernel. `hevc_next` ends the decoder if a picture comes back out of turn |
| When it runs out of memory, it may fail at every picture until the stream stops | `hevc_next` ends the decoder after more than 10 failures in a row |
| It never ends a request that it did not get to | `hevc_finish` waits for every picture before the decoder closes, up to 3 seconds for each |
| A wait on it ends at once with an error while it has nothing to do | `boxdec_fd` gives no descriptor then |
| It can stop the kernel if one decoder stops at the moment in which a picture of another one is done | `BoxScreen` closes one decoder before it opens the next |

On closing, the side of the pictures stops first, because that waits for every picture the driver works on.

---

## Errors, and the way back to H.264

| What happened | What the library says | What `BoxScreen` does |
|---|---|---|
| A unit is larger than a stream buffer, or its picture has more than 200 slices | `EMSGSIZE` | Leaves it out, writes a line into the log and asks the PC for a key picture |
| The driver failed at a picture, or a reference was missing | A picture with the flag for damage | Shows it. The first one in a row asks for a key picture |
| More than 10 failures in a row, or a picture out of turn, in HEVC | `EIO` | Gives up the decoder |
| An HEVC unit makes no sense, or its form is not supported | `EBADMSG`, `ENOTSUP` | Gives up the decoder |
| The picture is too large | `EFBIG` | Gives up the decoder |
| The display does not take a picture | An error of the display's half | Gives up the decoder |

When `BoxScreen` gives up a decoder, it writes the reason into the log, for example `screen: HEVC: the decoder failed: Input/output error`. It closes the decoder and takes the picture off the display. What comes next depends on the board:

- On a board that has both decoders, one failure of HEVC is enough. The program gives HEVC up for this stream, and the Pi sends the PC a shorter list of codecs. The PC goes on in H.264.
- Otherwise the program asks for a key picture a second later and opens a new decoder with it. One whole picture sets the count of failures back to 0. At the tenth failure in a row the codec is given up. If no codec is left, the display says that the decoder failed.

A change of the codec needs no failure. If a unit has another codec than the one before, it has to be a key picture. The program then closes the one decoder and opens the other. Pictures that the old one still had are left out, and the display keeps the last one.

---

## Measured numbers

These come from a Raspberry Pi 400 and a saved stream of 1920x1080 at 60 pictures a second. The times are medians, and the display ran at 60 Hz.

| | HEVC | H.264 |
|---|---|---|
| From arrival to the decoded picture | 5.1 ms | 19.6 ms |
| From arrival to the refresh that shows it | 15.8 ms | 36.0 ms |
| Pictures a second at full speed | 324.5 | 101.7 |

The H.264 decoder needs 14.7 ms for a picture and 0.124 ms more for each 1,000 bytes. At 60 a second, 99 of 100 pictures were done within 28 to 29 ms, so a large one can miss its refresh. From arrival to refresh H.264 took between 26 and 47 ms from run to run, because the pictures fell at other moments between two refreshes. At 120 Hz it took about 20 ms.

The program itself played these saved streams, at 60 pictures a second too. The processor's share is of one core.

| What it played | Shown | Gaps | From arrival to refresh | Processor |
|---|---|---|---|---|
| HEVC, 10 s | 599 of 600 | 0 | 32.6 ms | 7.0% |
| H.264, 10 s | 597 of 600 | 0 | 49.0 ms | 7.2% |
| HEVC and H.264 in turn, 31 s | 1,856 of 1,860 | 2 | 32.0 ms | 6.7% |
| HEVC in 416x240 and 1920x1080 in turn, 24 s | 1,438 of 1,440 | 0 | 15.3 ms | 6.5% |
| HEVC in three sizes in turn, 40 s | 2,398 of 2,400 | 0 | 15.4 ms | 5.8% |
| HEVC and H.264 in turn under the magnifier's lens, 22 s | 1,317 of 1,320 | 1 | 32.5 ms | 12.6% |

The first 10 seconds can be one refresh later than what follows. The display then has one picture in hand until 600 in a row came without need of it. [Display Internals](display-internals.md#one-change-for-each-refresh) has that rule.

How right the pictures are:

- 151 HEVC streams, 147 of them from the standard's own collection, went through the decoder. 128 gave the same bytes as FFmpeg's software decoder. 15 are refused as intended, 11 of them for 10 bits and 4 for their size. The other 8 differ for known reasons, such as a cut at the left that the library ignores.
- 3,324 pictures were lost, sent twice, exchanged, cut short or changed in some bits. The decoder went on each time, after 150 ms at most, and whole streams looked as before afterward.
- H.264 gave the same bytes as FFmpeg in 18 sizes from 640x480 to 1920x1088, except that the hardware writes values below 16 one lower.

---

## Trying the decoders by themselves

```sh
cd tools/libboxscreen
F="-std=gnu11 -O2 -g -Wall -Wextra -Wshadow -Wno-unused-parameter"
gcc $F -o try-decoder test/try-decoder.c decoder.c hevc.c hevcread.c -lm
gcc $F -o try-damage test/try-damage.c decoder.c hevc.c hevcread.c
gcc $F -o try-display test/try-display.c display.c decoder.c hevc.c hevcread.c -lm
gcc -g -O1 -Wall -Wextra -fsanitize=address,undefined -o try-hevc test/try-hevc.c hevcread.c
```

| Program | Runs on | What it tells |
|---|---|---|
| `try-decoder FILE` | A Pi | How long the pictures of a saved stream took. `against FILE` compares every picture with those of another decoder |
| `try-damage FILE` | A Pi | Whether the HEVC decoder gets over a damaged stream |
| `try-display play FILE` | A Pi | How many pictures reached the display, and how long they took |
| `try-hevc FILE` | Any Linux computer. For a Pi, compile it with `-fsanitize=undefined`, since its kernel leaves the address check too little room | Whether each request keeps the driver's rules. A stand-in takes the kernel's place |
| `CoreCheck --show LIBS play FILE` | A Pi | The same from the program's own thread. Several files with commas between them change the codec or the size, and `memory` needs no display |

A saved stream has start codes (Annex B). A name that ends in `.hevc` marks HEVC, and every other file is read as H.264. On a Pi, stop the service first with `sudo systemctl stop padforge-embedded`, since it has the display and may have a decoder open. A mistake in `hevc.c` can stop the kernel, so set a Pi for such tests to restart by itself with `sudo sysctl -w kernel.panic_on_oops=1 kernel.panic=10`.

## What has been tried

Tried between a Windows 11 PC and a Raspberry Pi 400 whose HDMI port was told that a 1080p display is there. HEVC and H.264 each came at about 60 pictures a second, and none was lost in the minutes that were measured. The numbers and comparisons above are from saved video. A real TV has not been tried yet, nor has a Raspberry Pi 4 Model B, 5, 500 or 500+.

## Related pages

- [Remote Play Receiver](remote-play-receiver.md): how a stream is put together, and what else the Pi sends and hears
- [Display Internals](display-internals.md): the planes, the refresh and the magnifier's lens
- [Raspberry Pi Boards](../devices/raspberry-pi.md): what each board has
- [Logs and Diagnostics](logs-and-diagnostics.md): where the log lines go

*Last updated for PadForge Embedded 7.0.0.*
