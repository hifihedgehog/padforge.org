# The page

*PadForge's window, in a browser. Any phone, tablet or computer on your network can open it with the access code, and you set up everything there.*

![PadForge's page in a browser. The sidebar at the left lists two virtual controllers, the title bar has Search and the active profile, and the first controller is open on its Mappings section](../images/the-page-controller.webp)

Open `http://NAME.local`, with the Pi's name in place of `NAME`. [Network](network.md#the-pages-address) explains the name and says what to use where `.local` is not found. A browser that is not signed in is asked for the [access code](#signing-in-from-another-device).

What you change is kept on the Pi, so every browser shows the same. Your controllers go on working while no browser has the page open.

---

## The parts of the page

### The sidebar

**Home**, **Devices**, **Profiles** and **Extras** stand at the top, **Settings** and **About** at the bottom. In between, under **Controllers**, each virtual controller has an entry that opens its own page. **Add Controller** makes another one.

An entry shows a flame, the controller's number, a picture of its type, a second number that counts the controllers of this type, and the name of its [preset](virtual-controllers.md), such as DualSense (PS5). It is more than a link:

| On an entry | What it does |
|---|---|
| Click the flame | Turns the virtual controller on or off |
| Click the picture of the type | Opens a row of types. The one you pick is what your computer sees from then on. |
| Click the X | Deletes the virtual controller at once, without a question. The X shows while the mouse is over the entry, and always on a touch screen. |
| Drag the entry | Moves it to another place among the controllers of its type. Dropped on one of them, it changes places with it. |
| Drag a device onto it | Assigns a device from the **Devices** page to this virtual controller. Dragging the entry onto the device does the same. |

The block at the foot of the sidebar shows whether PadForge's input engine runs and how many times a second it polls. It reads **Offline** when the browser cannot reach the Pi. The page keeps trying and comes back by itself.

### Search

**Search** in the title bar looks through settings, cards, buttons, dialogs, extras, controllers, devices, profiles and macros. Ctrl+K opens it from anywhere on the page.

It lists up to five results of each kind. Up and Down move the choice, Enter opens it and Esc closes the window. The page goes to the place, opens the fold it lies in and puts a ring around it for a moment.

### The active profile

The title bar also shows the active [profile](../guides/profiles.md). Click it for the list of all profiles, and click one to load it.

### Full Screen

**Full Screen**, at the end of the title bar, takes the browser to full screen and back. A browser that has no full screen for web pages shows no button for it.

### Messages

PadForge's messages appear as a line at the bottom of the page. A notice goes away after five to ten seconds. A message about a failure stays until the next one comes.

---

## Signing in from another device

1. On the new device, open `http://NAME.local`. The page asks for the access code.
2. On a device that is signed in, open **Settings**. Under **General**, the card **Access Code** shows an address that ends in the code's eight digits.
3. Type the eight digits on the new device and press **Open Page**.

You can also press **Copy Address** in step 2 and send that link to the new device. It opens the page without a question. The link has the Pi's IPv4 address in it in place of the name.

A browser stays signed in for 400 days after it last opened the page. It is signed in at the address you used. If that was the name and you open the IPv4 address later, the page asks once more.

Whoever has the code can change everything on the page. There are no accounts with fewer rights, so give it only to people you trust.

No signed-in device at hand? A display at the Pi shows the code, and so do six buttons on a controller. [Another network, a lost code](../guides/moving-and-recovery.md#a-lost-access-code) has every way to get it back.

### A new code

**New Code**, beside **Copy Address**, makes another access code and signs every other browser out. It does that at once and asks nothing first. The browser where you press it stays signed in. The others ask for the new code, and a PC's picture that one of them shows ends.

To sign out one browser alone, delete the cookies it keeps for the Pi's address.

---

## Several browsers at once

You can have the page open in several browsers and use all of them. A change in one shows in the others. The Pi takes its time zone from the browser that opened the page last. The clock on [a screen overlay](screen-overlay.md) or on [a keyboard's screen](keyboard-screens.md) shows it.

While the page is open in a browser, [a display at the Pi](the-display.md) leaves the controllers alone, so that you can try them on the page.

When you close the last page, the controllers go on working. Only what needs a page ends with it: the search for controllers to pair, **Map All**, **Map Key Lights**, the window **NFC Tags**, the recording of a touch gesture and a test that turns a wheel.

---

## On a phone or a tablet

![The page on a phone, with the sidebar open over it: Home, Devices, Profiles and Extras, two virtual controllers under them, then Settings and About](../images/the-page-phone.webp)

Where the page is narrower than 900 pixels, as on a phone or a tablet held upright, the sidebar folds away. The button at the left of the title bar opens it over the page. It closes when you pick an entry or tap beside it.

On a phone held upright, a controller's sections stand on one line that you slide sideways. So do the devices above them.

To move an entry of the sidebar with a finger, start sideways. A finger that goes up or down scrolls the list. To assign a device without dragging, open the virtual controller and press **Add Device**.

---

## Copy, paste and files

The browser is on one device and PadForge on another, so these work a little differently than in a program on your computer:

| What you do | What happens |
|---|---|
| Press **Copy** | The text goes on PadForge's own clipboard at the Pi, and on the clipboard of the device in front of you. |
| Press **Paste** | PadForge takes what was last copied on the page, in whichever browser that was. It does not see what you copied in another program, because a browser lets no page without HTTPS read your clipboard. |
| Press a button that opens a file | Your browser's own window opens, and you pick a file from the device in front of you. |
| Press a button that saves a file | The file goes to your browser's downloads. |
| Drop a file on the **Profiles** page | PadForge imports it. It takes profiles of PadForge, reWASD, DS4Windows and DSX. |

---

## Languages and text direction

The page comes in 112 languages. The first browser that opens it decides which one it speaks. To pick another, go to **Settings** and then **Language**, and every open browser follows. In 46 of the languages all of PadForge's words are translated. In the others the English word shows where one is missing. [Settings](settings.md#language) has the list.

In Arabic, Central Kurdish, Persian and Urdu the page runs from right to left, with the sidebar at the right.

The page that asks for the access code and the setup network's page speak the language of the browser that opens them, until you pick one in **Settings**.

---

## When PadForge restarts

PadForge restarts when an [update](updates.md) is installed and when the Pi gets power again. An open page reads **Offline** meanwhile and connects by itself once the program answers.

After an update the page also loads itself again, because it belongs to the older program. While a dialog or a list is open, or while you are typing, it waits until you are done.

---

## What has been tried

The page has run on a Pi in Microsoft Edge on a computer, at full width and at the width of a small phone. Its tests have also passed in Firefox and in WebKitGTK, a Linux browser with the engine that Safari uses, against copies of the program on a computer. An earlier version of the page has opened on a phone. Nobody has tried Safari itself or a screen reader, and no native speaker has read the Pi's own texts in the languages other than English.

## Related pages

- [Network](network.md): the page's address, and what is open on your network.
- [Another network, a lost code](../guides/moving-and-recovery.md): every way back to the page.
- [Settings](settings.md): each card and row, with its default.
- [The Display](the-display.md): the pages on a display at the Pi.
- [Home](home.md): your virtual controllers at a glance.

*Last updated for PadForge Embedded 7.0.0.*
