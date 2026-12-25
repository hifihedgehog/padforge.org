# Setup Network Internals

*How a Pi without a network opens a Wi-Fi network of its own, joins the one you pick, and gives you the address and the code of its page.*

A Pi that finds no network opens one of its own. A phone that joins it gets a page with the networks nearby, and the Pi goes to the one picked there. This page follows that path through the code, with its times, files and requests. [First Start](../start/first-start.md) has the steps for somebody who wants to get going.

---

## The parts

| Part | What it does | Runs as |
|---|---|---|
| Setup helper, `padforge-embedded-setup.service` | Decides when the setup network opens and closes, scans, joins networks and sets the packet filter | `root` |
| NetworkManager | Holds every connection of the Pi. The helper steers it with `nmcli` and `nm-online`. | `root` |
| dnsmasq | Gives a phone on the setup network its address and answers its questions for names. NetworkManager starts it. | Set by NetworkManager |
| Redirect, `padforge-embedded-setup-redirect.socket` | Answers port 80 and sends the browser on to port 8088 | A user made up for each connection |
| Page server, a part of PadForge | Serves the setup page at `/setup` on port 8088 and passes its questions on to the helper | `_padforge` |
| Wi-Fi pages of the display, a part of PadForge | Do the same for somebody at the Pi with a controller or a keyboard | `_padforge` |

PadForge itself has no right to change the Pi's network. It asks the helper on a Unix socket, `/run/padforge-embedded-setup/helper.sock`. The helper takes questions there from `root` and `_padforge` alone, and it logs no network name and no password.

The card has all of these parts. If you install PadForge Embedded on a system of your own, the installer adds the helper and the redirect only where NetworkManager is installed. On a system whose network another program runs, there is no setup network, and the network stays as it is.

---

## When the setup network opens

The helper is in one of five states:

| State | What it means |
|---|---|
| `starting` | NetworkManager is still starting |
| `connecting` | There is no network now, and one has time to come up |
| `connected` | The Pi is on a network |
| `hotspot` | The setup network is open |
| `joining` | The Pi tries the network somebody picked |

At its start the helper does three things:

1. It takes away what an earlier run may have left: the setup network, its profile and the packet filter.
2. It waits until NetworkManager has finished its own start, for two minutes at most. In that time NetworkManager joins a network it knows, or uses a cable.
3. From then on it takes a look every two seconds. While the Pi is on a network, it asks NetworkManager every 15 seconds.

A Pi that has never been on a network and knows none has nothing to wait for. It opens the setup network at the first look, unless a connection is just coming up. Every other Pi first waits two minutes, counted from the look that found no network. After a power cut a Pi can start faster than the router, and without the wait it would open its setup network each time.

A Wi-Fi network from Raspberry Pi Imager's settings is one that the Pi knows. The first start writes it to `/etc/NetworkManager/system-connections/preconfigured.nmconnection` before NetworkManager runs. If its password is wrong, the setup network opens after the two minutes.

To tell the two apart after a power cut, the helper writes the empty file `/var/lib/padforge-embedded-setup/had-network` at the first connection that is not its own setup network. A Pi that has only been on a cable knows no Wi-Fi network, and the file is what makes it wait.

A connection counts as a network when NetworkManager calls it Ethernet, Wi-Fi, a mobile modem, Bluetooth, PPPoE or a bond. A bridge or a tunnel that some other program made does not count.

---

## The setup network

| | |
|---|---|
| Name | `PadForge-Setup-` and four digits. The digits are drawn once and kept in `/var/lib/padforge-embedded-setup/number`. |
| Radio | Interface `wlan0`, 2.4 GHz, channel 6 |
| Password | None, unless you set one |
| The Pi's address | 10.42.0.1 |
| Addresses for guests | From DHCP, for one hour. The last number is between 10 and 254, and the rest is the same as the Pi's. |
| Names | Every name leads to 10.42.0.1 |
| IPv6 | Off |
| Way on to another network | None |

The profile of the setup network is a file in `/run`, which is memory, so a power cut leaves nothing of it. The networks that the Pi joins are files in `/etc/NetworkManager/system-connections`, and only `root` can read them.

NetworkManager would pass a guest's packets on to the Pi's other networks, since that is what its shared mode is for. `/etc/NetworkManager/conf.d/padforge-embedded.conf` turns that off with `firewall-backend=none`. The same file turns off the power saving of the Wi-Fi chip.

### A name and a password of your own

The helper reads `/etc/padforge-embedded/setup.json` at its start, if the file is there:

```json
{ "name": "Living Room Setup", "password": "pick a long one" }
```

The name can have 1 to 32 bytes, and the password 8 to 63 printable ASCII characters. With anything else the helper keeps its own name, or no password. A change takes effect after `sudo systemctl restart padforge-embedded-setup`.

A password changes three things. The network uses WPA2. The packet filter below is not set, because whoever knows the password may use the Pi there as on any other network. And a guest may stay as long as they like, where the open network closes after 15 minutes to look for a network the Pi knows.

---

## How the page opens on a phone

A phone tests a new network by asking for a small web page over plain HTTP. On the setup network that test ends at the Pi:

1. The phone gets an address, and the Pi as its name server.
2. It asks for the name of the test page. dnsmasq answers every name with 10.42.0.1, by a line in `/etc/NetworkManager/dnsmasq-shared.d/padforge-embedded-setup.conf`.
3. Its request reaches port 80 of the Pi.
4. The redirect answers `302 Found` and names `http://10.42.0.1:8088/setup`, whatever the phone asked for.

The phone takes the network for one with a sign-in page and opens it. If yours shows nothing, open `http://10.42.0.1` in its browser. An address that begins with `https://` does not open there.

The redirect is a small Python script. systemd starts a copy for each connection, 32 at most and 16 for one address, and ends it after 15 seconds. It listens on the Pi's other networks too. There it keeps the path of the request and sends the browser to port 8088 at the name or the address it used, so `http://NAME.local` opens the page.

---

## What a guest reaches

The open setup network lets anybody nearby in, so the helper closes everything there that the setup does not need. Before the network opens it loads an nftables table named `inet padforge_embedded_setup`, whose rules begin at `wlan0`:

| Going to | What happens |
|---|---|
| TCP 80 and TCP 8088 at 10.42.0.1 | The redirect and the page answer |
| TCP and UDP 53 at 10.42.0.1, UDP 67 | dnsmasq answers |
| An answer to a ping of the Pi | It gets through. dnsmasq pings an address before it gives it out. |
| Any other TCP port | Refused at once, as a closed port does |
| Everything else, IPv6 included | Refused |
| Another network, through the Pi | Dropped |

The helper takes the table away as soon as the setup network has closed. The networks that the Pi joins use the same radio, and a filter that stayed would cut the Pi off from them. If loading fails, the setup network opens without the filter, since it is the only way into a Pi that has no network.

On port 8088 the four addresses of the setup answer without the access code:

| Request | Answer |
|---|---|
| `GET /setup` | The setup page, in the browser's language |
| `GET /setup/state` | The helper's state, why the last join failed, and the access code while the Pi gives it out |
| `GET /setup/networks` | The networks of the last scan |
| `POST /setup/join` | Takes JSON with a network's `id`, or the `name` of one that hides it, and the `password`. The request needs a header `X-PadForge-Setup`. |

They do so only while the connection has reached 10.42.0.1, the helper says that the setup network is open, and the address in the request is an IPv4 address, the Pi's own name, `localhost` or a name ending in `.local`. On your own network the same addresses ask for the code.

Everything else asks for the code here as it does on any network, but for `/at-box` and `/at-box.js`, which belong to the button **Show the Access Code**. Somebody who has the code can use PadForge's page over the setup network, and a Pi can stay that way without any other network.

---

## The list of networks

The helper scans before it opens the setup network, and the list on the phone is the result of that scan. Loading the page again brings no newer one. The next scan comes when the setup network opens again.

The strongest network stands first. A name that several routers send stands there once, with its best signal. The Pi's own setup network is left out, and so is a network that hides its name. The list ends with **Other Network**, where you type such a name and its password.

| What the scan says | How the Pi joins | Password |
|---|---|---|
| No security | `none` | None |
| Open, with encryption (OWE) | `owe` | None |
| WPA or WPA2, also beside WPA3 | `wpa-psk`, with which NetworkManager can use WPA3 as well | 8 to 63 bytes, or 64 hexadecimal digits |
| WPA3 alone | `sae` | Any that is not empty |
| WEP or 802.1X, the kind with a user name | Not at all. The row says *PadForge cannot join this kind of network.* | |

---

## A join, step by step

1. The setup page sends the network's `id`, or the name typed at **Other Network**, and the password to `/setup/join`. The request can have 4096 bytes and has 10 seconds to arrive.
2. The page server passes them to the helper on its socket. No log and no command line gets the password.
3. The helper checks that the setup network is open, that an `id` belongs to its last scan, and that the password has a length that can be right. If not, the page says why, and nothing else happens.
4. The answer goes back to the phone with the address to open next. On a Pi that still gives its code out, the code is in it.
5. The helper waits two seconds, so that the answer reaches the phone. Then it closes the setup network and takes the filter away.
6. It writes the network to `/etc/NetworkManager/system-connections/setup-UUID.nmconnection`, has NetworkManager load the file, and reads the password back to see that it arrived whole.
7. It joins, for 45 seconds at most.

After a join that worked, the state is `connected` and the network stays saved. An older file for the same name goes only if it has the same security and password. If your router has a new password, the Pi keeps both files and uses the one that works, because a stranger nearby could otherwise make it forget your network.

After a join that failed, the helper deletes the new file, scans again and opens the setup network again. The setup page asks for the state every three seconds, and says what went wrong once the phone is back on the setup network. If the phone has closed the page in the meantime, the page says it as soon as it is opened again.

| What happened | What the phone says |
|---|---|
| The router refused the password | *PadForge could not join Home Wi-Fi. Check the password and try again.* |
| The network was gone | *PadForge no longer sees Home Wi-Fi.* For a name you typed, a page that is still open says *PadForge does not see Home Wi-Fi. Check the name and try again.* |
| The router gave no address | *PadForge reached Home Wi-Fi and got no address from it. Restart the router, or choose another network.* |
| No reason is known | *PadForge could not join Home Wi-Fi. Try again.* For a network with a password, a page that is still open names the password as in the first row. |
| The card is full or cannot be written | *PadForge could not save Home Wi-Fi. Try again.* |

The helper takes the reason from the words with which `nmcli` ends. If `nmcli` gives up while the Pi still waits for an address, the reason is the missing address.

---

## How you get the address and the code

The setup page names the Pi as `http://NAME.local:8088/`, since the Pi has no address on your network before the join. avahi answers for that name once the Pi is there. A card calls the Pi `padforge-embedded-` and the last four characters of its serial number, unless you gave it a name in Raspberry Pi Imager.

The access code goes to the phone as long as it has never opened the page and no PC is paired. It stands above the list from the start, because a phone can close the setup page the moment the setup network closes. It comes once more with the answer to the join, together with the address that carries it. On your own network the Pi's plain address shows it too, under the same condition.

A Pi in use keeps its code to itself on the setup network. That network also opens when your router needs longer than two minutes, and anybody nearby can join it. The setup page then says where to find the code, and has the button **Show the Access Code**. It brings the code to whoever presses six buttons in a given order on a controller that is plugged into the Pi. [Another network, a lost code](../guides/moving-and-recovery.md) has the steps.

One case is left: a Pi that has been used over its setup network alone and has never had another network. When a browser that is signed in has it join one, the helper writes the new network's UUID to `/var/lib/padforge-embedded-setup/joined`. The page server reads that mark, and the plain address shows the code on the new network until a browser opens the page there.

---

## Looking for a network it knows

While the setup network is open, the Pi has no network, and its one radio is busy. So the helper closes the setup network from time to time and tries the networks it knows:

- after three minutes with nobody on it
- 15 minutes after it opened, even with a phone on it, if the Pi knows a network and the setup network has no password

It scans, and tries each known network that the scan shows, for up to 30 seconds each. A known network that hides its name comes last, and only when the scan has shown one without a name. If none works, the setup network opens again with the new list.

This goes on for as long as the Pi has no network. The setup network has no end of its own, because it is the only way to a Pi without a display. It is off the air during each of these looks. If you do not see it, wait a minute and look again.

A Pi that knows no network closes and opens it every three minutes as well while nobody is on it. That renews the list.

If the setup network itself does not come up, the next try follows two minutes later.

---

## Changing the network later

### With a phone

PadForge's page in the browser has no Wi-Fi setting. The setup page answers on the setup network alone, so the way to another network leads over losing the one the Pi is on. Take the Pi out of its reach or turn the old Wi-Fi off, wait about two minutes, and join the setup network. The Pi keeps the old network and goes back to it when it is in reach again and the newer one is not.

### At the display

The first page of [the display](../features/the-display.md) has the row **Wi-Fi**, which leads to the list at any time. It opens by itself while the setup network is open, the Pi knows no network, and a controller or keyboard is connected. The display asks the helper for its state every five seconds on its first page, and twice a second on the Wi-Fi pages.

A join from the display differs from one on the phone in three ways:

- It may leave the network the Pi is on. If the new one fails, the helper goes back to the old one and gives it 30 seconds. The setup network opens only if the Pi then stays without a network.
- **Search Again** has the helper scan at once. If the setup network is open, it closes and opens for that. With a phone on it no scan runs, because its user is choosing too.
- It replaces every older file for the same name, whatever its password, since only somebody at the Pi can use the display.

The display gives up on a join that has no end after two minutes.

### With a cable

NetworkManager uses a network cable by itself, and a Pi on a cable opens no setup network. If you plug one in while the setup network is open, the helper sees the connection at its next look and closes the setup network. A Pi can be on a cable and on Wi-Fi at the same time.

---

## The country of the radio

Which channels a Wi-Fi radio may use depends on the country. Neither the setup page nor the display asks for one. The card starts with `00`, which stands for no country in particular, and the driver then leaves the Wi-Fi chip at the setting it came with.

Raspberry Pi Imager sets the country. It adds the one you choose to the kernel's command line on the card, as `cfg80211.ieee80211_regdom`, where it holds from the first start on. With a Wi-Fi network in Imager's settings, the first start also hands the country to `raspi-config`.

---

## A Wi-Fi chip that stops answering

The Wi-Fi chip of a Raspberry Pi can stop answering for good, and only a restart of the Pi brings it back. NetworkManager can go on as if it were connected. Controllers and the USB cable work on, but nobody reaches the page.

1. The helper reads the kernel's log for lines in which the chip's driver, `brcmfmac`, reports a time-out. After the first one it asks the chip a question at each look.
2. After 60 seconds without an answer it counts the chip as hung.
3. It asks for a restart when no network cable is connected and the Pi has been on for at least 30 minutes.
4. PadForge asks the helper once a minute whether that is so. If it is, PadForge waits until nobody has used the Pi for 15 minutes. Used means that a device sent input, or that the computer played sound to a virtual controller.
5. PadForge gives the order and the helper restarts the Pi. An order older than 30 seconds no longer counts.

The number of such restarts in a row is kept in `/var/lib/padforge-embedded-setup/wifi-restarts`. Each one doubles the 30 minutes, up to 32 hours, so a chip that hangs after every start does not keep the Pi restarting. Once the Pi has been on for a day and the chip answers, the count goes back to zero.

---

## For developers

### The helper's requests

Each request is one line of JSON, and so is each answer. The helper closes the connection after one of them. A request can have 8192 bytes.

| Request | Answer |
|---|---|
| `{"op": "state"}` | `state`. While the setup network is open, its `name` and `address`. `error`, `reason` and `tried` of the last join. `network`, the Wi-Fi the Pi is on. `saved`, whether it knows one. `had_network` and `joined`, the marks described above. `scanning` and `needs_restart`. |
| `{"op": "networks"}` | For each network its `id`, `ssid`, `signal` and `security`. The `id` is the name's bytes in hexadecimal. |
| `{"op": "scan"}` | `accepted`. The scan follows at the next look. |
| `{"op": "join", "id": "...", "password": "..."}` | `accepted`, or an `error`: `not ready`, `bad request`, `unknown network`, `unsupported network` or `bad password` |
| `{"op": "restart"}` | `accepted`. It is `true` only while `needs_restart` is. |

A join can carry `mark` for a browser that is signed in, `leave` when it may leave the network the Pi is on, and `name` in place of `id` for a hidden network. A name can have 32 bytes. The page server never passes `leave` on from a phone.

`security` is `none`, `owe`, `wpa-psk`, `sae` or `unsupported`. `reason` is `password`, `gone`, `address` or `null`.

### Options and logs

The helper is `tools/box-install/setup_helper.py`, installed as `/usr/lib/padforge-embedded/setup-helper`. `--retry` and `--lost` change the three and the two minutes, in seconds. `--open-now` opens the setup network at once, even while the Pi is on a Wi-Fi network. With a network cable it closes again at the next look. `--socket`, `--settings` and `--state-dir` move its files.

`sudo journalctl -u padforge-embedded-setup` shows each change of state, each join and each restart it asked for. `test_setup_helper.py` beside it tests the helper with a stand-in for NetworkManager. `setup-network-test.py` runs the real helper with the real `nft` and `dnsmasq` in network namespaces, and knocks on the open and closed ports.

---

## What has been tried

Two Raspberry Pi 400s have joined a network from a phone over their setup network, once with a freshly written card. Between two Pis, a wrong password brought the setup network back after about 20 seconds, a known network was found again by itself, and a name and a password with accented letters arrived whole. A Wi-Fi chip stopped answering twice. The second time the Pi restarted for it as described, and its page was back after 18 minutes. The packet filter has run on a test machine with virtual cables and not on a Pi, and nobody has tried WPA3, a hidden network, a network cable, or a join from the display with a real radio.

---

## Related pages

- [First Start](../start/first-start.md): the same steps for somebody with a new card.
- [Another network, a lost code](../guides/moving-and-recovery.md): taking a Pi to another place.
- [Set up at the display](../guides/set-up-at-the-display.md): Wi-Fi with a controller and a screen.
- [Network Services Internals](network-services-internals.md): what the Pi opens on your own network.
- [Card Image Internals](card-image-internals.md): what the card brings before the first start.

---

*Last updated for PadForge Embedded 7.0.0.*
