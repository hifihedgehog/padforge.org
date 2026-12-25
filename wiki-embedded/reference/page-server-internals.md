# Page Server Internals

*How the program serves PadForge's page: the listener and its address, what each path answers, signing in, the socket that carries PadForge's state, files in both directions, and what an open page does when the program restarts.*

PadForge's window is a page on the Pi, and the program serves that page itself. A browser first loads plain files over HTTP. Then it opens one WebSocket and gets PadForge's whole state over it. From then on every change goes over that socket, in both directions. The browser's half is on [The Page's Code](page-internals.md).

Paths on this page are in the repository's folder `tools/box`, unless they begin with `tools/`.

## Files

| File | What it holds |
|---|---|
| `model/PageServer.cs` | The paths, signing in, `box.json` and the two loops of the socket |
| `httplistener/` | The HTTP listener: .NET's own source with two files of the Pi's |
| `model/CoreHost.cs` | The model thread, the list of open pages and the pass that sends changes |
| `model/Channel.cs`, `model/Graph.cs` | One page's connection, and how an object of PadForge becomes JSON |
| `model/Outbox.cs` | The queue between the model thread and one socket |
| `model/PageRoot.cs`, `model/PageRoot.*.cs` | What a page gets and which calls it may make |
| `model/Transfers.cs` | Files and pasted text |
| `model/PagePictures.cs`, `model/ThemeGallery.cs` | Pictures that the program decoded or drew |
| `model/WebLayouts.cs` | The layouts of the flat controller pictures |
| `model/AtBox.cs` | The six buttons at the Pi |
| `model/PageWords.cs`, `model/PageLanguage.cs`, `model/PlatformWords.cs`, `model/words/` | The words, and the language of the pages that need no sign-in |
| `model/BoxPlay.cs`, `model/PageInput.cs` | A PC's screen in the browser, which is on [Remote Play Receiver](remote-play-receiver.md) |

## Start and stop

`Serve` in `corecheck/Program.cs` starts the program in this order:

1. If a downloaded update waits to be installed, the update helper gets it and the program ends. The installer starts the program again when it is done.
2. The page's port is noted in `PageServer.HeldPort`. PadForge's own listeners start later. One that asks for the same port is refused with Windows' error 32, and PadForge says that the port is in use.
3. PadForge's services start on a thread named `model`. The program waits up to two minutes for them. If they do not start, it ends, and systemd starts it again 3 seconds later.
4. The page server reads `box.json` and opens its port.

So a browser gets its first answer once PadForge runs, and not before.

At a stop (`SIGTERM`) the listener closes first. PadForge then closes as its window would, which saves the settings. The program waits up to 35 seconds for that, 5 less than the service allows.

| Option | Without it | On an installed Pi |
|---|---|---|
| `--port` | 8088 | not given |
| `--bind` | `*`, every IPv4 address | not given |
| `--web` | the folder `web` beside the program | `/usr/share/padforge-embedded/web` |
| `--assets` | the folder `assets` beside the program | `/usr/share/padforge-embedded/assets` |
| `--state` | `box.json` beside the program | `/var/lib/padforge-embedded/box.json` |
| `--setup-socket` | the setup paths are off | the socket of the setup helper |

## Address and port

The server listens on TCP port 8088 on every IPv4 address of the Pi, in plain HTTP. It opens no IPv6 socket. PadForge's Web Controller takes 8080 and 8081 by default, so the page has a port of its own.

Port 80 is answered by a script, `tools/box-install/setup-redirect`. systemd starts one copy of it for each connection. It sends the browser on to port 8088 with the path that was asked for. A browser that asked for the Pi's name stays at the name, because its sign-in belongs to that name. On the setup network's address, 10.42.0.1, every request ends at `/setup`.

## The listener

On Windows, .NET's `HttpListener` leaves its work to a part of Windows. On Linux .NET has a small listener of its own. The program ships a changed copy of that one, and every HTTP listener in the program runs on it, PadForge's Web Controller included.

`httplistener/BoxHttpListener.csproj` compiles .NET's source at the release of the runtime that ships, v10.0.16. One file takes the place of .NET's and one is new:

- `HttpListener.Certificates.cs` gives an HTTPS port its certificate, which PadForge's Web Controller needs. It also turns `NoDelay` on, so that a small message leaves at once. A connection is given up 20 seconds after the other side stopped confirming what was sent.
- `HttpListener.Visits.cs` sets limits, so that one slow visitor keeps nobody else waiting.

| What | Limit |
|---|---|
| Connections from one address | 64. With 512 open in all, an address that has 8 gets no more. The Pi's own are not counted. |
| A connection on which nothing comes | 90 seconds before the first request, 15 between two requests |
| The head of a request | 20 seconds from its first byte to its last |
| An answer that the browser takes slowly | Up to 4 MB wait without holding a thread. Once the handler is done, the browser has 120 seconds to take the rest. |
| The rest of a body that nobody read | Read and dropped for up to 60 seconds, as long as a piece comes every second |

PadForge's Web Controller reads a request's body in one call that waits. So it gets a request with a body only once the whole body or its first 256 KB are there. That may take 15 seconds, and a slower request is answered with 408. The page server turns this off (`HandsOverAtOnce`), since it reads bodies with time limits of its own.

The build changes single lines in four more of .NET's files by looking for their text. When a newer .NET no longer has such a line, the build stops and names it. Read the new source then, and change the project file to match. `tools/box-install/payload.sh` also stops when the runtime it packs is another release than that source.

## How a request is answered

`PageServer.Handle` runs for each request on a task of its own.

1. Every answer gets the headers `X-Frame-Options: SAMEORIGIN`, `Cross-Origin-Resource-Policy: same-origin` and `X-Content-Type-Options: nosniff`. `/play` sets the first to `DENY`.
2. The four setup paths are answered without a code, but only when the request reached 10.42.0.1 and the setup helper says that its network is up.
3. `POST /api/access-code`, `/at-box` and `/at-box.js` go to their own handlers.
4. The code in the address and the cookie are checked.
5. A request that is let in goes to its path. Any other gets the first visitor's page, or status 401 with a page that asks for the code.

An error in a handler ends in status 500 and a line in the log.

## What each path answers

| Path | Answer |
|---|---|
| `/` | `index.html`, with the program's build in the header `X-PadForge-Build` |
| `/ws` | The page's socket. A browser's `Origin` has to name the same host as the request. |
| `/words.js` | The words of the picked language |
| `/api/layout`, `/api/hits` | JSON for the flat pictures: PadForge's own layout of a controller, and where its parts take a click |
| `/api/access-code` | `GET`: the code, and the address with the code in it. `POST`: a new code. |
| `/transfer/` | `POST` takes a file or a pasted text. `GET /transfer/TOKEN` hands a file out once. |
| `/picture/KEY` | A picture that the program decoded or drew, as a PNG |
| `/theme-picture/KEY` | A theme's picture, as the theme file holds it |
| `/play` and what its page loads | A PC's screen, on [Remote Play Receiver](remote-play-receiver.md) |
| `/first-visit` | The code and the address, for the first visitor alone |
| `/at-box`, `/at-box.js` | The six buttons at the Pi |
| `/setup`, `/setup/state`, `/setup/networks`, `/setup/join` | The Wi-Fi setup, on [Setup Network Internals](setup-network-internals.md) |
| `/img/...`, `/models/...` | Flat art and packed 3D models from the assets folder |
| Any other path | A file of the web folder, if it ends in `html`, `js`, `css`, `png`, `jpg`, `svg`, `bin`, `json`, `txt` or `ttf`. Otherwise 404. |

A picture under `/picture/` or `/theme-picture/` may stay in the browser for a year, since its address never shows another one. Art and models may stay for an hour. The page's own files go out with `no-cache` and an `ETag`, a hash of their bytes. So the browser asks for each of them at every load, and one that it has already gets the answer 304 without a body. `/words.js`, transfers and every refusal are `no-store`.

## Signing in

### The code

The access code has eight random digits. The program makes it at its first start and keeps it in `box.json`. It counts only when the request's `Host` is an IPv4 address, the Pi's own name, a name that ends in `.local`, or `localhost`. At any other name the page says where to open it instead.

### The cookie

A browser gives the code once, as `?code=` in the address. The answer sets the cookie `bx` with a random key of 32 bytes, for 400 days. Each visit to `/` sets it again, so a browser in use stays signed in. All browsers hold the same key.

A browser keeps a cookie for one name or address. If you sign in at the Pi's name and open its IPv4 address later, it asks for the code once more.

### Wrong codes

After 20 wrong codes within a minute, no code is tried, not even the right one, until the oldest of them is a minute old. The answer is status 429 with "Too many tries. Wait a minute." The count is one for all browsers together. A browser with the cookie never meets it, since the cookie is checked first. At 20 tries a minute, all eight-digit codes would take more than nine years.

### A new code

**New Code** in **Settings** posts to `/api/access-code`. The program makes a new code and a new key and writes them to the card. Then it ends every socket except the one of the page that asked. The other pages learn it as they connect again, and show the page that asks for the code.

If the answer is lost on the way, the page asks again and gets the same new cookie. If the file cannot be written, the old code stays and the page shows the error.

### The first visitor

Somebody has to get the code without being signed in. Until the code has opened the page once or a PC is paired, `GET /` without a code answers with `first-visit.html`. That page shows the code, and the address with the code in it. Looking at it uses nothing up. The first browser that opens the page with the code ends it, and so does the first paired PC.

At 10.42.0.1 there is no first visit, because the setup page hands the code over there. One case opens the first visit again: a signed-in browser joins the Pi to its first network ever, through the setup page. The next visitor at the plain address then sees the code, until a signed-in browser opens the page.

### Six buttons at the Pi

The page that asks for the code has a button, **Show the Access Code**, for somebody who stands at the Pi without a signed-in browser. The Wi-Fi setup page has it too.

1. The browser makes up a name of 32 hex digits and keeps it. It sends the name in the header `X-PadForge-AtBox`, first with `POST /at-box`, then with `GET /at-box` twice a second.
2. The answer names six buttons: View, four directions, and Menu. A direction never follows itself, and no two browsers get the same row.
3. `AtBox.cs` looks at the controllers every 10 ms. It takes only those on a USB cable at the Pi that may also move the display's pages. A wrong button starts the row over.
4. Once the six were pressed in order, the next answer sets the cookie and brings the code.

An ask lives for two minutes and ends when its page is silent for 10 seconds. Eight browsers can ask at once, two of them from one address. While a display at the Pi is lit the buttons count for nothing, since the display shows the code itself. The engine reads the controllers, so an ask starts one that is stopped, and it stays on after that. If it does not run within 10 seconds, the page says that it is stopped.

### The state file

`box.json` holds the code, the cookie's key, whether the code has been used, the mark of the last join, the first browser's language and the time zone of the browser that opened the page last. The program writes a second file, waits until it is on the card, and renames it, so a power cut leaves the old file or the new one. [Settings and Files](settings-and-files.md) lists the rest of the folder.

## The socket

The page opens `/ws?page=NAME&zone=ZONE`, with a name it made up as it loaded and the time zone of its browser. Two loops serve the socket. One puts the page's messages together and hands them to the model thread. The other sends what that thread has queued.

### PadForge's state as JSON

`CoreHost.Attach` writes the page's root once. It is a `PageRoot`, and its members lead to PadForge's own view models: `Main`, `Devices`, `Live` for Home, `Pads` for the virtual controllers, and a few more. `Graph.cs` writes them by these rules:

- Every public property goes out under PadForge's own name.
- An object has `$id` and `$type`. It is written out once, and every later mention is `{"$ref": 12}`.
- A list that PadForge builds anew at every read, such as the choices of a picker, has items without `$id`. A page sends such an item back whole.
- Its commands are listed by name in `$commands`, with the calls that `PageRoot` adds for its class.
- An enum goes as its name. A number that JSON cannot hold goes as `null`. A picture goes as its address.
- A property of a WPF type is left out, and so is what `PageRoot.Configure` cuts because the page never reads it.

An object keeps its id as long as it lives, and every page sees the same one. After a restart of the program the same number can mean another object.

### The messages

```json
{"op":"graph","root":{"$id":1,"$type":"PageRoot","Main":{"$id":2,"$type":"MainViewModel","SelectedNavTag":"Home"}}}
{"op":"change","id":2,"prop":"SelectedNavTag","value":"Pad1"}
{"op":"invoke","id":1,"command":"NavigateToTag","arg":"Pad1"}
{"op":"set","id":40,"prop":"EnableProfileOverlay","value":true}
{"op":"reread","id":40,"prop":"EnableProfileOverlay"}
```

| Sent by | Message | Meaning |
|---|---|---|
| Server | `graph` | The whole state. It comes first, and again if a change could not be written. |
| Server | `change` | The new value of one member |
| Server | `transfer`, `clipboard`, `open` | For one page alone: a file to fetch, text for its clipboard, an `https` address to open in a new tab |
| Server | `search`, `lines`, `lineFound` | For one page alone: what Search found, and lines of a recording that is being read |
| Page | `set` | Write one member |
| Page | `invoke` | Run a command or a call |
| Page | `reread` | Send a member again |
| Both | an empty message | Is the other side still there? |

A `set` runs PadForge's own property setter. The member then comes back with the value it has, so a page also sees a value that PadForge limited or turned down. The page changes nothing by itself before that.

An `invoke` of a command asks `CanExecute` first, as a button in WPF does. A name that is no command is a call: a step from the code of PadForge's window, under the name of its handler there. The `PageRoot` files register these calls with `Add`:

```csharp
Add(gw, typeof(PageRoot), "NavigateToTag", (_, a, _) => _core.NavigateToTag(a.GetString()));
```

The three arguments are the object, the message's `arg`, and the table that turns `{"$ref": 12}` back into an object. A page that wants a step without a command needs such an entry here, and `padforge.model.invoke` on its side.

While PadForge has a dialog open, `PageRoot.Refuses` turns down every `set` and `invoke` for anything but that dialog. So a dialog holds the page in all browsers at once.

### Which changes go out, and when

The connection listens to every object it has sent. A `PropertyChanged` or `CollectionChanged` only marks the member. `Flush` later sends each marked member once, with the value it has at that moment, so ten changes in between make one message. It runs every 33 ms while a page is shown, and right after a message from any page.

Two filters save traffic. A plain value or a list that is the same as the last one sent is not sent again, except as the answer to a `set` or a `reread`. And once a change drops an object, the connection forgets everything the page can no longer reach from the root. The page forgets the same objects at the same message.

### Live values

Sticks, triggers and meters have no channel of their own. A live value is a `change` like any other. It is quick because little is sent:

- PadForge's own pass copies the controllers' state into its view models every 33 ms. The input loop runs on a thread of its own.
- One number that moved is one short message, and it leaves at once.
- `PageRoot.LeaveOutUnread` cuts raw values of sticks and triggers. The page draws from other members that hold the same.
- The page keeps the newest value and draws once for each frame of the screen.

### Sizes and limits

The first message is the large one. On a Raspberry Pi 400 with new settings, an Xbox virtual controller added 0.6 million characters to the state and a PlayStation one 1.3 million. Six PlayStation controllers came to 4.8 million, which took 7.8 seconds over Wi-Fi.

| Limit | Value | What happens past it |
|---|---|---|
| A message from the page | 64 KB | It is dropped and logged. |
| Messages that wait for one page | 4,194,304 characters beside the largest message so far | The queue is emptied and the socket closed with 1008. |
| A send that still hangs after that | 3 seconds | The socket is cut. |
| Tries to write the whole state | 4 | The socket is closed with 1011. |

The model thread never waits for a network. A page that was cut off connects again and gets the whole state anew.

## Several browsers at once

There is one PadForge in the program, with one set of view models and one model thread. Each open page has a connection of its own, which remembers what that page holds.

PadForge's window shows one page at a time and keeps its tag, such as `Home` or `Pad1`. Its handlers read that tag. So `CoreHost.Apply` takes a message from a page in three steps:

1. If the page that acts shows something else than the window, the window goes there first.
2. The message is applied, and the page gets its answer.
3. All other shown pages get the changes at once, without waiting for the next pass.

Messages that a page sends by itself move nothing, such as a `reread` or the sign that it still shows a light gun's targets.

A page behind another tab, minimized, or on a phone that is off says so and is sent nothing. When it shows again, one flush brings what it missed. While no page is shown the 33 ms pass stops, and PadForge's own pass slows to once a second as behind a minimized window, unless one of its features needs it sooner.

When the last page closes, what only a page can end is ended: a Release Test, **Map All**, the recording of a gesture, **Map Key Lights**, **NFC Tags** and the search for controllers to pair. The controllers go on.

## Files in both directions

PadForge's code opens Windows' file dialogs. `Transfers.cs` answers them, for one call at a time.

To save a file, the page makes a call, such as the export of a profile. PadForge writes to a path in the folder `transfer` beside the program. The page then gets `{"op":"transfer","name":"...","url":"/transfer/TOKEN"}` and fetches the file as a download.

To open a file, the page first posts it to `/transfer/`, with its name in the header `X-PadForge-File`. The answer holds a token. The call that imports the file names that token, and PadForge's dialog is answered with the file. Text from the clipboard takes the same way under the header `X-PadForge-Paste`, since copied settings can be longer than a message on the socket may be.

| Limit | Value | Status past it |
|---|---|---|
| One upload | 512 MB | 413 |
| One pasted text | 16 MB | 413 |
| All uploads that wait together | 1 GB | 507 |
| Silence during an upload | 30 seconds | 408 |
| A file that nobody fetches or uses | 10 minutes | Its token finds nothing, and the next transfer deletes the file. |

A package that unpacks to too much is answered with 413 as well. Without the header `X-PadForge-Open: 1` the server takes only the kinds of files that **Profiles** imports, and answers any other with 415. Each token works once, and the folder is emptied at every start.

## When the program restarts under an open page

An open page outlives the program. `web/shell/shell.js` goes through this:

1. The socket closes. After 2 seconds the page asks for `/`, and again 2 seconds after each try that failed. Each try gets 10 seconds.
2. After 4 seconds without a socket the page says **Offline**.
3. Status 401 means that the code has changed. The page loads again and shows the page that asks for the code.
4. Otherwise the page compares the header `X-PadForge-Build` with the build that came with its own words. If they are the same, it opens a new socket, takes the new state and draws itself anew.
5. If they differ, an update has come. The page loads again as soon as nothing would be lost: no dialog, menu or list is open, nothing is being dragged, and nobody is typing in a field. Until then it goes on with its old scripts and looks twice a second.

A note in the browser's `sessionStorage` keeps a page from loading twice for one build. The build is the first 12 digits of the id that the compiler gives the program's library. The commit is compiled into it, so each commit's build has its own.

A connection can also die without a word. So a shown page sends an empty message every 10 seconds, and the server answers with an empty one. A page that has heard nothing for 25 seconds ends the connection itself and starts at step 1. After the close code 1011 a page waits 30 seconds before it asks.

## Languages and words

The page's scripts hold PadForge's English under PadForge's own keys. `/words.js` brings the picked language on top. It lists only keys whose text differs from the English, each with a mark. The mark is a hash of the English text that the translation belongs to. The page puts a translation in place only where its own English has the same mark. So a sentence that the page words in another way is never replaced by the wrong one.

`PlatformWords.cs` holds what PadForge words for Windows and the Pi has to say differently. It also has the words that only the Pi needs, whose keys begin with `Box_`. For each key in this file the Pi's own translation comes first, from `model/words/`, then PadForge's, then the Pi's English.

PadForge has 112 languages. The one picked in **Settings** under **Language** holds for every browser. Without a pick, the page speaks the language of the first browser that opened it, which `box.json` keeps. A new pick makes every open page load again. The dates and times that the program writes follow the language too, in the form of its first country (`model/BoxDates.cs`). Numbers do not.

The pages that need no sign-in cannot ask for `/words.js`. The server writes their words into the file as it sends them. Their language is the picked one, else the one the browser asks for, else English.

## What the log shows

`sudo journalctl -u padforge-embedded` has the server's lines among the program's own.

| Line | Meaning |
|---|---|
| `serving http://NAME.local:8088/ with the access code in FILE` | The port is open. |
| `model: page 3 opened. Its graph took ... ms, ... characters` | A page connected and got the whole state. |
| `model: page 3 closed after ... messages, ... characters. ...` | It is gone. The line also counts the changes that were not sent because the page had them. |
| `model: page 3: invoke NAME of ... characters took ... ms: ...` | A message took 250 ms or more. The rest splits the time: going to the page's place, applying the message, and the other pages. |
| `a page fell behind the model's messages. Its socket is closed` | The queue was full. |
| `request PATH failed: ...` | A handler ended in an error. The path is cut at 200 characters. |

## What has been tried

The server has run on a Raspberry Pi 400 with browsers on a computer. Two browsers at once, a new code, a connection that ended and a page that met another build were all part of that. The listener's limits were tried on a computer with Linux, with a program that sends too slowly, breaks off or opens too many connections. The six buttons have been tried only with controllers that a test program makes up.

## Related pages

- [The Page's Code](page-internals.md): what the browser does with all of this.
- [Setup Network Internals](setup-network-internals.md): the helper behind the four setup paths.
- [Remote Play Receiver](remote-play-receiver.md): the path `/play` and its sockets.
- [Logs and Diagnostics](logs-and-diagnostics.md): where the other lines of the log come from.
- [Another network, a lost code](../guides/moving-and-recovery.md): signing in when no browser is signed in.

*Last updated for PadForge Embedded 7.0.0.*
