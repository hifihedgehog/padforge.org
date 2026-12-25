# Network Services Internals

*Every port that the Pi opens, every address that it calls, and what each service does behind its switch.*

[Network](../features/network.md) has the short list for everyday use. This page is for somebody who changes the code or wants to know what is on the wire. The network that the Pi opens for its first setup has a page of its own, [Setup Network Internals](setup-network-internals.md).

A path begins at the root of the repository. One that begins with `PadForge.App/` or `PadForge.Engine/` is in PadForge's repository, at the commit that `tools/box/padforge.source` names.

---

## What the Pi opens

| Port | Service | Open | Who may use it |
|---|---|---|---|
| TCP 8088 | [PadForge's page](#the-page-and-port-80), and [Remote Play](#remote-play) in a browser | While the program runs | Whoever has the access code |
| TCP 80 | [A redirect](#the-page-and-port-80) to the page | Always | Everybody |
| TCP 8080 | [Web Controller](#web-controller), with HTTPS | While its switch is on | Everybody |
| TCP 8081 | [The plain address](#the-plain-address) of the Web Controller | While **Also Serve Plain HTTP** is on too | Whoever has the code of that address |
| TCP and UDP 27500 | [Remote Link](#remote-link), and [Remote Play](#remote-play) on a display | While Remote Link is on | Paired devices. Everybody may ask to be paired. |
| UDP 27501 | [The search](#on-your-network) for other PadForges | While Remote Link is on | Everybody |
| UDP, a port that Linux picks | Questions to [an address book on the internet](#across-the-internet) | While Remote Link is on | Nobody. Only answers are read there. |
| UDP 26760 | [Motion Server](#motion-server) | While its switch is on | Everybody |
| UDP 4242 | [Head Tracking](#head-tracking) | While its switch is on | Everybody. The Pi never answers. |
| UDP 20777 | [Game Telemetry](#game-telemetry) | While its switch is on | Everybody. The Pi answers only with [Forward to Port](#forward-to-port). |
| UDP 5300, 20777 and 4444 | [Telemetry for a wheel](#telemetry-for-a-wheel) | While a setting needs it | Everybody. The Pi never answers. |
| UDP 5353 | The Pi's [name](#name-address-and-time) | Always | Everybody |
| TCP 22 | [SSH](#ssh) | If you turned it on in Raspberry Pi Imager | Whoever has the password or the key |
| TCP and UDP 53, UDP 67 | Names and addresses on the [setup network](setup-network-internals.md#the-setup-network) | While that network is open | Its guests |

"Everybody" is every device on the networks that the Pi is in, because the card has no firewall. Only the setup network has [a packet filter](setup-network-internals.md#what-a-guest-reaches).

The program's own ports are open on every IPv4 address of the Pi and on no IPv6 address. `sudo netstat -tulpn` lists what is open at the moment. The card has the command, and a Debian of your own gets it with the package `net-tools`. PadForge's program is called `CoreCheck` there. avahi also has ports in that list which Linux picks, for questions of its own.

## What the Pi calls

| Where | What for | When |
|---|---|---|
| GitHub | [Updates](#updates) | 20 seconds after the start and every 12 hours, unless **Check for Updates Automatically** is off, and on **Check Now** |
| The package servers of Debian and Raspberry Pi | [Packages that an update brings along](updates-internals.md#what-comes-along-from-debian) | While an update installs |
| `raw.githubusercontent.com` | [The controller database](#controller-database) | On **Update Now** |
| Steam | [Community Configs and pictures of games](#steam) | When you search, open a config, look for newer ones or fetch a picture |
| Twitch | [The chat of one channel](#twitch-chat) | While **Twitch Chat** is on |
| Public helpers of Remote Link | [The way across the internet](#across-the-internet) | While Remote Link is on |
| Other devices with PadForge | [Remote Link](#on-your-network) | While a paired one is not linked, and when you press **Pair** or **Pair / Connect** |
| The computer that sends telemetry | [Forward to Port](#forward-to-port) | With each packet, if you set a port |
| A DJI RC or RC 2, TCP 40007 | Its sticks | While its address stands under **Added Remotes** |
| Your router and a time server | [Address, names and time](#name-address-and-time) | When Linux needs them |

Links on the page open in your own browser, and the Pi fetches nothing for them.

---

## How a service starts and stops

The page is open as long as the program runs. The services under **Extras** belong to PadForge's input engine, and each one is open while its switch is on and the engine runs. The engine starts with the program unless **Auto-Start Engine on Launch** in **Settings** is off, and the flame on [Home](../features/home.md#engine-card) stops and starts it.

`PadForge.App/Services/InputService.cs` starts the Web Controller, Remote Link and the Motion Server. Head Tracking, Game Telemetry and Twitch Chat are rows on **Devices**, and the input loop opens and closes them as it does with controllers.

| Service | Default port | You can pick | If another program holds the port |
|---|---|---|---|
| Web Controller | 8080 | 1024 to 65535 | Tried again every 3 seconds |
| Its plain address | 8081 | 1024 to 65535 | Tried again every 3 seconds |
| Remote Link | 27500 | 1024 to 65535 | Not tried again. Turn Remote Link off and on. |
| Motion Server | 26760 | 1024 to 65535 | Tried again every 3 seconds |
| Head Tracking | 4242 | 1 to 65535 | Tried again every 3 seconds |
| Game Telemetry | 20777 | 1024 to 65535 | Tried again every 2 seconds |

A new port counts one second after you press Enter in its field, or as soon as you leave the field. The service then closes and opens on the new one. Head Tracking takes numbers below 1024 as well, but Linux gives those to `root` alone, and the program does not run as `root`.

TCP port 8088 belongs to the page. `PageServer.RefuseHeld` refuses it to the Web Controller, whose status then reads *Port 8088 in use*. Do not give it to Remote Link either. At the next start Remote Link would open it first, and the page would stay shut.

A profile carries the switch and the port of the Web Controller and of the Motion Server. It carries the switch of Head Tracking, and for Game Telemetry the switch, the port, the game, **Full Speed (km/h)** and **Forward to Port**. Head Tracking's port, the plain address, Remote Link and Twitch Chat are the same in every profile.

## The page and port 80

[Page Server Internals](page-server-internals.md) has the page's server in full. On the network it is plain HTTP on a fixed port. The access code of eight digits opens it, and a cookie keeps a browser signed in for 400 days. After 20 wrong codes within a minute, the next one gets status 429.

systemd itself holds port 80. For each visitor it starts one copy of `tools/box-install/setup-redirect` under a user made up for that visitor. The script answers with status 302 and names the same path at port 8088. A browser that asked for `living-room-pi.local` stays at that name, and any other goes to the address that it reached. On 10.42.0.1 every request [leads to the setup page](setup-network-internals.md#how-the-page-opens-on-a-phone).

On a system of your own there is no redirect if NetworkManager is missing or another program holds port 80. The page is then at port 8088 alone.

---

## Web Controller

`PadForge.App/Services/WebControllerServer.cs` runs on the Pi as it is in PadForge. It serves the pages for phones, a WebSocket for each open pad, and the [pictures for OBS](../guides/web-controller.md#the-controller-picture-for-obs). Sixteen phones and browsers fit at once, and the next one gets status 503. Four pictures for OBS fit beside them.

The HTTPS address asks for no code. A request that another site's page makes gets status 403. The address on the card follows the Pi to another network, half a second after the change.

### HTTPS and the certificate

A browser gives a phone's motion sensors only to a page with HTTPS. So `PadForge.App/Services/WebControllerTls.cs` makes a certificate when the service starts for the first time. It has an RSA key of 2,048 bits and signs itself with SHA-256. It names `CN=PadForge Web Controller`, `localhost` and 127.0.0.1, and it is valid for ten years. When the service starts with 30 days or fewer left, it makes a new one.

A browser warns about the certificate, because nobody it trusts has signed it and the Pi's address is not in it.

On Windows the certificate is in the store of the PC, and the command `netsh` ties it to the port. On the Pi it is in the store of the user `_padforge`, under `/var/lib/padforge-embedded/.dotnet`. `tools/box/model/shims/BoundaryHttpSys.cs` answers what PadForge would ask `netsh`, and gives the certificate to [the program's HTTP listener](page-server-internals.md#the-listener).

If HTTPS fails, the Web Controller opens the same port without it. The card then says why, and that phone motion is off.

### The plain address

Some browsers give no way past the warning. **Also Serve Plain HTTP** under **More** opens a second port without HTTPS for them. The two ports have to be different.

This address has a code of its own: 10 characters out of 32, the digits and the letters without I, L, O and U. An address with `?code=` in it signs the browser in. The cookie `PadForgeWebCode` keeps it signed in until the browser closes. **New Code** ends every connection over the plain address. With **This Device Only** on, only the Pi itself gets an answer there.

The settings file holds the code encrypted, with [the key that also protects Remote Link's identity](#the-identity-and-its-password).

---

## Remote Link

[Remote Link](../guides/remote-link.md) has the steps for using it. The code is PadForge's own, from `PadForge.Engine/RemoteLink`, and the messages are the same as between two PCs. Five things are different on the Pi: where the key of its identity is kept, where the question about a new device appears, when the password is asked for, which controllers are offered, and that it loses a packet and does not wait when the network is full (`tools/box/model/engine-linux/SendNow.cs`).

### On your network

TCP carries the handshake and the first lists of controllers. After that everything goes over UDP in sealed datagrams, with the same port number.

| What | Numbers |
|---|---|
| The search, a broadcast with the Pi's host name, its port and the fingerprint of its key | Every 2 seconds, to UDP 27501 |
| A nearby device that went silent | Leaves the list after 10 seconds |
| The list of nearby devices | 256 at most, four from one address |
| Handshakes | Eight at once, four from one address |
| Time for a handshake | 10 seconds for the keys, 180 seconds with the question |
| State of the offered controllers | 125 times a second while somebody is linked |
| List of the offered controllers | Every 2 seconds, 250 at most |
| Sign of life | Every 3 seconds. After 15 seconds without a packet the link ends. |

With **Auto-Reconnect** on, the Pi calls a paired device as soon as it hears it, and again when a link to it ends. Of two devices, the one with the lower fingerprint calls, so they never call each other at the same moment. It calls the same address again after 5 seconds at the earliest.

**Pair / Connect** turns Remote Link on if it is off.

### Pairing

A handshake has four messages (`LinkHandshake.cs`):

| Message | From | Content |
|---|---|---|
| `COMMIT` | The caller | A hash over all that it will show |
| `REVEAL_R` | The called side | A new X25519 key for this connection, a random number, what this version can do, and the public key of its identity |
| `REVEAL_I` | The caller | The same four things, which have to match the hash, and its signature |
| `CONFIRM` | The called side | Its signature |

Each side signs the whole exchange with the Ed25519 key of its identity. Both work out six digits from the same exchange, so the digits differ if somebody in between has changed a message. A device that is already paired links without a question, because its key is known.

On a PC the question opens over PadForge's window. On the Pi `tools/box/model/RemoteLinkPair.cs` puts it on every open page that is signed in, and `tools/box/model/screen/ScreenLink.cs` on the display. The first answer counts. The question ends after two minutes, and **Gamepad Only** and **Allow Remote Assignment Changes** are off when it opens.

Three questions can be open at once. After the third No the Pi turns down every new device by itself for 30 seconds. Each further No doubles that time, up to 32 minutes. A Yes ends it, and so does an hour without a No. A call that you start at the Pi always gets its question.

The display links a device that it finds nearby, and it revokes pairings one at a time. Addresses, codes and the identity are on the page alone.

### The identity and its password

Each side knows the other by its identity, an Ed25519 key. **Identity** shows the first 16 hexadecimal digits of its fingerprint. The key is made when Remote Link starts for the first time, and it is kept in `PadForge.xml`. **Pairing Identity** under **More** says how it is protected there:

| **Pairing Identity** | What seals the key | When the program starts |
|---|---|---|
| **Secure: This Device Only** | `machine.key`, the Pi's own key | Remote Link starts by itself |
| **Portable: Password Protected** | Your password, with 600,000 rounds of PBKDF2 and AES-256-GCM | Remote Link waits for the password |
| **Portable: No Password** | Nothing | Remote Link starts by itself |

On a PC, Windows holds the key for the first choice. Linux has nothing like that. So `tools/box/model/engine-linux/DataProtection.cs` makes 32 random bytes when they are first needed, and keeps them in `/var/lib/padforge-embedded/.local/share/PadForge/DataProtection/machine.key`. Only `_padforge` and `root` can read that file.

The key is on the card, so the identity goes along when you put the card into another Pi. A copy of `PadForge.xml` alone does not bring it. Remote Link then stays off with the status *Remote Link identity is secured to another device. Switch to a portable mode on the original device to move it.*

PadForge on a PC asks for the password over its window when it starts. The Pi starts its engine before it serves the page, so nobody could answer. Once the page is served, `RemoteLinkPassword.cs` asks again, and the question waits for the first browser that opens the page. What you type goes to the Pi with **OK**, and no page can read it back. Until then Remote Link is off, after a power cut too.

### Which controllers are offered

A paired device gets everything that is online on **Devices**, keyboards and mice too. Left out are phones that have the **Web Menus** open, rows that only take rumble or light, and controllers that came over Remote Link themselves.

The Pi leaves out one more kind. Its Bluetooth LE reader connects to every controller of a kind it knows that looks for a connection nearby, and it asks nobody. Such a controller, a Switch 2 controller for example, is offered once it is assigned to a virtual controller in any profile. [Bluetooth](../guides/bluetooth.md#controllers-that-connect-without-pairing) has more about it.

### Across the internet

Two devices on one network need nothing of this. It still starts with Remote Link, has no switch of its own, and calls these:

| Host | Port | What it does |
|---|---|---|
| `stun.l.google.com` | UDP 19302 | Tells the Pi its public address |
| `stun.cloudflare.com`, `stun.nextcloud.com` | UDP 3478 | The same |
| `router.bittorrent.com`, `router.utorrent.com`, `dht.transmissionbt.com` | UDP 6881 | Entrances to BitTorrent's distributed address book, the DHT |
| `dht.libtorrent.org` | UDP 25401 | The same |
| `use1-1`, `usw1-1`, `euc1-1` and `aps1-1` in `relay.n0.iroh.link` | TCP 443 | Relays, which pass sealed packets on |

The Pi asks for its public address when Remote Link starts, and again every 15 seconds. That keeps the way back through the router open. It looks up the entrances to the address book at the start, and again every 15 seconds until it finds one. A Pi that starts without a network gets this part as soon as the network is there. The entrances name further computers that hold the book. The Pi asks those too, every 5 seconds whether somebody calls with its code.

**This Device's Code** has 45 characters. They hold the Pi's public and local address, the start of its fingerprint and a time 24 hours later. After that time no PadForge takes the code. A new one is made when Remote Link starts, when the public address changes and when the code has six hours left. The Pi answers for the code before it over the relay until that one's own time is up.

**Pair / Connect** with a code tries the direct way for 20 seconds, then a relay for up to 45. The code itself decides which of the four relays it is, so the two sides need not agree on one. With an address in place of a code there is one TCP connection, to the port behind the colon or else to the Pi's own port number.

Paired devices find each other again in the address book. Every minute the Pi stores a record there for each of them. It holds the Pi's addresses, is sealed for that device alone and is valid for an hour. With **Auto-Reconnect** on, the Pi also calls each of them that is not linked: first over the relay that belongs to its identity, for 25 seconds, then directly at the addresses in its record. The Pi stores and asks, and it answers nobody's questions.

A link over a relay looks for a direct way every 15 seconds and takes it when one opens. If that way goes silent for 6 seconds, the link is back on the relay.

---

## Remote Play

Remote Play has no port of its own. On a display, the PC's picture comes inside Remote Link's UDP datagrams. It never goes over a relay, and the display then says **No Direct Connection**. In a browser, only the messages go through the page at port 8088. The PC sends picture and sound straight to the browser over UDP, from the port number of its own Web Controller.

A PC that asks for the Pi's screen hears that there is none. [Remote Play Receiver](remote-play-receiver.md) has the rest.

## Motion Server

`PadForge.App/Services/DsuMotionServer.cs` speaks the protocol of Cemuhook, version 1001. On Windows it answers only programs on the same PC. The Pi is another machine than the emulator, so here the server answers every device.

| Request | Answer |
|---|---|
| `0x100000`, the version | 1001 |
| `0x100001`, the controllers | One packet for each place asked for, up to four |
| `0x100002`, the motion | The packets of all places, of one place or of one address, for the next 5 seconds |

A request counts if it begins with `DSUC` and if its version, its length and its CRC32 are right. An emulator asks for the motion again and again. Five seconds after it stops, it gets nothing more.

Each place that somebody reads costs the input loop one packet a pass. So the Pi has 16 to give, and an emulator that reads all four places takes four of them. Whoever has some keeps them. When all are taken, the next emulator still learns the version and the controllers, but gets no motion. PadForge on a PC has no such limit.

A packet of motion holds acceleration in g, rotation in degrees per second and the time in microseconds, with the axes turned the way Cemuhook has them. Battery, sticks and buttons never change: full, in the middle and not pressed. The address of a place is five zero bytes and its number.

The packets go out with each pass of the input loop, up to 1,000 a second for each place. `tools/box/model/engine-linux/SendNow.cs` sends them without waiting. If the network is too slow, a packet is lost and the controllers do not wait.

[Motion Server](../features/motion-server.md) has the settings for emulators.

## Head Tracking

OpenTrack sends 48 bytes a pose: six numbers for the position and the angles of the head. `HeadTrackerDevice.cs` in `PadForge.App/Common/Input` reads them on UDP 4242 from any sender. It drops a shorter packet and sends nothing back. After one second without a pose, all six axes go back to the center. The status names the address that sent the last pose.

PadForge on Windows has two more sources, FreeTrack and OpenXR. Both hand a pose over inside the PC, so the Pi has neither.

## Game Telemetry

One port takes the data of the game that you picked. The default, 20777, is the port of F1, the Codemasters games and EA SPORTS WRC. One pick brings a port of its own, because its games know no other: Project CARS 2 and Automobilista 2 use 5606. When you leave it, the port goes back to 20777. A port that you typed yourself stays. The list leaves out Assetto Corsa, Assetto Corsa Competizione and the truck simulators, whose data stays on the PC. A profile from a PC that has one of them keeps it.

### Forward to Port

A second program such as SimHub can get the same packets. On Windows it runs on the PC beside PadForge, so PadForge sends the copy to 127.0.0.1. On the Pi the copy goes back to the address that the packet came from, at the port in **Forward to Port**. `tools/box/model/lines.json` has the change under `GameTelemetryDevice.cs`.

- An address gets copies from its first packet on that the Pi could read as telemetry.
- No copy goes to the port that the packet came from.
- 0 turns it off. So does the number of the listening port.

### Telemetry for a wheel

Three settings read a driving game without the Game Telemetry switch: **RPM Shift LEDs**, the centering [mode **Vehicle**](../features/wheel-centering.md#vehicle-mode), and a mouse that [steers](../features/mouse-steering.md) with **Centering** at **From Telemetry** or **Lock at Speed** below 100%. While one of them asks, `PadForge.App/Common/Telemetry/TelemetryHub.cs` listens on three ports:

| Port | Games |
|---|---|
| UDP 5300 | Forza |
| UDP 20777 | F1 and other games by Codemasters |
| UDP 4444 | BeamNG and Live for Speed |

The first of them that has data counts. The three ports close 3 seconds after the last request. If Game Telemetry is on with one of these numbers, it keeps the port, and the settings above read its data.

## Twitch Chat

`PadForge.App/Common/Input/Twitch/TwitchChatClient.cs` opens a WebSocket to `irc-ws.chat.twitch.tv`, port 443. It signs in as a guest, with the name `justinfan` and five random digits. So the Pi needs no account, and it never writes into the chat.

A connection has 15 seconds to open. One that fails or ends is tried again after 1 second, then after twice as long each time, up to 30 seconds. Every 60 seconds the Pi asks whether Twitch is still there, and after 90 seconds of silence it connects again. If the channel has not answered after 10 seconds, the status says so, and the Pi asks for it again each minute. It remembers the last 256 messages, so that none counts twice.

---

## Name, address and time

These three come from the card's Linux. avahi answers for `NAME.local`. The name is the one you gave Raspberry Pi Imager, or else `padforge-embedded-` and the last four characters of the Pi's serial number. NetworkManager gets the address and the name servers from your router. systemd-timesyncd sets the clock from a time server.

## SSH

OpenSSH is on the card and off. If you turn SSH on in Raspberry Pi Imager, the first start leaves a file named `ssh` on the first partition of the card. A small service looks for it at every start, turns SSH on for good and deletes the file. [Card Image Internals](card-image-internals.md#ssh) has the details.

## Downloads

### Updates

`/etc/padforge-embedded/update.json` names the address, which is GitHub's API. A check is one question or a few, and the program waits 15 seconds for each answer. For the first 30 minutes after the Pi was switched on, an automatic check waits for a network. The update helper asks GitHub for the file's SHA-256 itself. [Updates and Recovery Internals](updates-internals.md) follows an update from the question to the restart.

### Controller database

**Update Now** fetches one file, SDL's community list, from `raw.githubusercontent.com` or from the address in **Download From**. The Pi never fetches it by itself. It waits 30 seconds for an answer and five minutes for the file, follows three redirects on the same host, and takes 100 KB to 4 MB. It also sends the mark of the last file (`ETag`), so a list that has not changed is not sent again. [Controller Database](../features/controller-database.md#the-controller-database-row) has the page's side.

### Steam

Nothing goes to Steam until you search for a game, open a config, look for newer ones or press **Get the Picture**.

| Host | What for |
|---|---|
| `store.steampowered.com` | The search for a game |
| `api.steampowered.com` | What Steam knows about a config |
| `steamcommunity.com` | The name of the person who shared it |
| `cdn.cloudflare.steamstatic.com` | Pictures of games |
| Steam's connection servers, over a WebSocket | The list of a game's configs |

A config itself comes from the address that Steam names for it, up to 10 MB. The Pi waits 15 seconds for an answer and keeps lists for 24 hours.

The connection servers want a sign-in, and PadForge uses the anonymous one. SteamKit, its library for Steam, also sends the version of Linux and an ID made of hashes: of the machine ID, of the addresses of the network adapters and of the ID of the root partition.

---

## What the journal shows

PadForge's own diagnostic lines are in the journal with `DIAG` in front:

```bash
sudo journalctl -u padforge-embedded | grep DIAG
```

| Line | Meaning |
|---|---|
| `WEBTLS the listener opens port 8080 with its certificate` | HTTPS works |
| `Web controller: plain HTTP port 8081 is in use` | Another program holds the port of the plain address |
| `Head tracker: listening on UDP port 4242` | The port is open. `bind failed` is the other case. |
| `Game telemetry: listening on UDP port 20777` | The same for Game Telemetry |
| `RLInternet STUN: public=... hardNat=... private=...` | The Pi's addresses as Remote Link sees them. `NONE` means that no server has answered. `hardNat=True` means a network without direct ways, such as a phone's hotspot. |
| `RLInternet DHT: 4 bootstrap nodes resolved` | The entrances to the address book were found. With 0 the Pi asks again after 15 seconds. |
| `PATH upgraded (provisional): relay -> direct ...` | A link has left the relay. `PATH downgraded` is the way back. |
| `Twitch chat: #CHANNEL: ...` | Why the connection to Twitch failed |

Some of these lines hold the Pi's public address. Read a log before you give it to somebody.

## What has been tried

A Raspberry Pi 400 has found a Windows 11 PC and a second Pi on a network, paired with each and shared devices in both directions. The link came back without a new question after a restart of either side, and with the PC after breaks of 5 and of 30 seconds in the network. The plain address with its code, the Motion Server and the download of the controller database have been tried over a network too. The Web Controller, telemetry, OpenTrack, Twitch, Steam and the way across the internet have only met stand-ins, programs that send what the real thing is documented to send.

## Related pages

- [Network](../features/network.md): the address, the Wi-Fi and the ports in short.
- [Setup Network Internals](setup-network-internals.md): the network that the Pi opens by itself.
- [Page Server Internals](page-server-internals.md): the server of PadForge's page.
- [Remote Play Receiver](remote-play-receiver.md): a PC's picture on its way to the display.

*Last updated for PadForge Embedded 7.0.0.*
