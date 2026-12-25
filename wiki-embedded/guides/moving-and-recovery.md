# Another network, a lost code

*What to do when the Pi comes to another place, when your Wi-Fi changes, and when nobody has the access code any more.*

---

## Take the Pi to another place

Before you leave, look up the access code and write it down. It is in **Settings** on the page, on the card **Access Code**. The address there ends in the code's eight digits.

At the new place:

1. Connect the Pi to a computer. It starts, and it looks for the networks it knows.
2. Wait about three minutes. The Pi then opens its own setup network, a Wi-Fi whose name is `PadForge-Setup-` and four digits. It has no password.
3. Join it with your phone. The page **Set Up Wi-Fi** opens by itself. If it does not, open `http://10.42.0.1`.
4. Pick the Wi-Fi of the new place, type its password and press **Connect**.
5. The page now shows the address to open there. Put the phone on the new Wi-Fi and open that address. If the phone does not find it, use the Pi's [IPv4 address](../features/network.md#the-pages-address).
6. Type the access code if the page asks for it.

![The page Set Up Wi-Fi on a phone. Five networks are in a list, the picked one has a field for its password and the button Connect, and Show the Access Code is above the list](../images/moving-and-recovery-setup-page.webp)

If the Pi cannot join, the setup network comes back within about a minute, and the page says why.

With [a display at the Pi](../features/the-display.md#wi-fi) you need no phone. Pick **Wi-Fi** on its first page.

The page has the same name as before. A browser that was signed in at that name still is, and one that you used with the IPv4 address asks again, because the address is another one now.

The Pi keeps your old Wi-Fi too. When it is back home, it joins that by itself.

If there is no Wi-Fi for you at the new place, play without one. Controllers and the USB cable need no network, and PadForge's page [answers on the setup network](../features/network.md#without-a-network) as well.

### If the setup network does not appear

- Give it time. While nobody is on it, the Pi closes it every three minutes for a moment to look for a network it knows.
- The Pi may be on a network already, such as a neighbor's open Wi-Fi that it joined before, or a network cable. It opens no setup network then. Try the page at its usual name.
- Unplug the Pi, plug it in again and wait three minutes.

### If your Wi-Fi is not in the list

Leave the setup network and come back three minutes later. The Pi looks for networks right before it opens the setup network, and the list is from then.

A Wi-Fi that hides its name is never in the list. Pick **Other Network** at the end of it and type the name.

---

## A new password or a new router

If your Wi-Fi keeps its name and only the password is new, the Pi cannot join it any more. Its setup network opens after about two minutes. Follow the steps above, pick the same Wi-Fi and type the new password.

A new router whose Wi-Fi has another name is the same as another place. If its Wi-Fi has the old name and the old password, there is nothing to do. The Pi joins by itself.

---

## A lost access code

The access code opens the page in a browser that is not signed in. On a new card the Pi shows it to everybody who opens its address, until somebody has opened the page with it or a PC has been paired. From then on you find it in one of these places.

### In a browser that is signed in

Every browser that has opened the page in the last 400 days is still signed in, unless somebody pressed **New Code**. Try the tablet, the old phone and the other computer. Try both addresses too, the one with the Pi's name and its IPv4 address, because a browser is signed in at the one it used.

Once the page is open, go to **Settings**. The address on the card **Access Code** ends in the eight digits.

### On a display

1. Connect a display to the Pi's HDMI port and a controller to the Pi.
2. On [the display's](../features/the-display.md) first page, pick **Show the Access Code**.

The code stands there for one minute, with a QR code that opens the page for a phone. If the display says **Hold both for a second to use the controllers here**, hold View and Menu for a second first.

### With a controller on a cable

This way needs neither a display nor a browser that is signed in. You press six buttons on a controller, and the Pi takes that as proof that you stand beside it.

1. Connect a controller by cable to one of the Pi's USB ports. One that is on Bluetooth does not count.
2. Open the Pi's address in a browser. The page asks for the access code and has the button **Show the Access Code**. On the setup network, the page **Set Up Wi-Fi** has the same button.
3. Press **Show the Access Code**. The page shows six buttons: View, four arrows and Menu.
4. Press them on the controller from left to right. The arrows are the D-pad or the left stick. View and Menu are Create and Options on a DualSense, minus and plus on a Nintendo controller, and Select and Start on many others.
5. The code appears. Write it down and press **Open Page**.

![The page that asks for the access code, with six buttons in a row: View, right, up, left, down and Menu. The first two are orange because they have been pressed](../images/moving-and-recovery-six-buttons.webp)

Each button turns orange once the Pi has heard it. After a wrong one, begin again with View. You have two minutes. The page has to stay open that long, so keep your phone's screen on. After that the six buttons go away, and **Show the Access Code** brings six others.

| What you see | What to do |
|---|---|
| No button turns orange | Take another controller. PadForge has to know it as a gamepad with a View and a Menu button. |
| *Find the access code in Settings in a browser that is already signed in, or on a display connected to the device PadForge runs on.* | If this comes in place of the six buttons, a display at the Pi is on. Pick **Show the Access Code** there, or unplug the display. |
| *The engine is stopped, so no controller works.* | **Show the Access Code** starts a stopped engine. If this line comes all the same, load the page again and press the button once more. If that does not help, unplug the Pi and plug it in again. |
| *PadForge is busy. Try again in a moment.* | Too many browsers ask at once. Close the page in the others and wait ten seconds. |

### Over SSH

If you turned SSH on [when you wrote the card](../start/installation.md#the-settings-imager-offers), log in with the user name you gave Raspberry Pi Imager and print the file with the code:

```
ssh USER@NAME.local
sudo cat /var/lib/padforge-embedded/box.json
```

The code is the eight digits after `"Code"`. The rest of the file is as private as the code.

### With a new card

If none of this works, [write the card again](../start/installation.md#write-the-card). The Pi then starts like a new one and shows its new code. Everything you had set up is gone, unless you can [take the old settings along](#a-new-card-with-the-old-settings).

If you have the code and somebody else has it who should not, press [**New Code**](../features/the-page.md#a-new-code). That signs every other browser out.

---

## A new card with the old settings

### On the page

This takes your profiles along, with the sound and icon packages they use. A single sound or picture that you picked from your own files does not come with them.

1. While the Pi still runs from the old card, open the page and go to **Profiles**. Click the three dots on a profile's card and pick **Export…**. Your browser saves a file. Do this for each profile that you want to keep.
2. Write the new card, start the Pi with it and open its page.
3. Go to **Profiles** there, press **Get Profiles** and then **Import a File**, or drop the files on the page.

Everything else stays behind, such as the access code, the choices on the **Settings** page, your shortcuts, NFC tags and voice phrases, and all pairings.

### Over SSH

This takes along all that you have set up in PadForge. The Wi-Fi, the Bluetooth pairings and the Pi's name are not part of it. Both cards need SSH, and the new card needs the same version of PadForge Embedded or a newer one.

1. Log in to the Pi with the old card and pack your settings:

    ```
    sudo systemctl stop padforge-embedded
    sudo tar -czf ~/settings.tar.gz -C /var/lib/padforge-embedded --exclude-from=/var/lib/padforge-embedded/.program-files --exclude=.program-files --exclude=updates .
    sudo systemctl start padforge-embedded
    ```

    PadForge has to be stopped, because it writes changed settings when it stops.

2. On your computer, fetch the file:

    ```
    scp USER@NAME.local:settings.tar.gz .
    ```

3. Write the new card. In Raspberry Pi Imager, give it the same name and turn SSH on. Start the Pi with it and wait until its page opens.

4. On your computer, copy the file over. The new card has a new SSH key, so the first line makes your computer forget the old one:

    ```
    ssh-keygen -R NAME.local
    scp settings.tar.gz USER@NAME.local:
    ```

5. Log in to the Pi and unpack the file:

    ```
    sudo systemctl stop padforge-embedded
    sudo tar -xzf ~/settings.tar.gz -C /var/lib/padforge-embedded
    sudo systemctl start padforge-embedded
    ```

The old access code opens the page again, and with the same name your browsers are still signed in. Pair your Bluetooth controllers anew. Delete the copies of the file, because whoever has one can open your page.

If the Pi no longer starts from the old card, a Linux computer can still read it. The same folder, `/var/lib/padforge-embedded`, is on the card's second partition. Windows does not read that partition.

[Settings and Files](../reference/settings-and-files.md) says what each file is.

---

## Give the Pi away

Write the card again before you give it away, or keep the card. It is not encrypted. Whoever puts it in a card reader can read your Wi-Fi password, the access code and the Pi's pairings.

Then open PadForge on each PC that the Pi was paired with, go to **Extras** and then **Remote Link**, and press **Revoke** beside the Pi.

If you only lent the Pi to somebody, press **New Code** in **Settings** when it is back. That signs their browsers out.

---

## What has been tried

Two Raspberry Pi 400s have been taken to another network with a phone, and the settings of one have moved to a newly written card by copying its files. Nobody has pressed the six buttons on a real Pi yet, or read the code from a real display.

## Related pages

- [Network](../features/network.md): the Pi's address, and which networks it can join.
- [The page](../features/the-page.md): signing in from another device, and **New Code**.
- [First Start](../start/first-start.md): the same setup with a new card.
- [Troubleshooting](../troubleshooting.md): when the page does not open at all.

*Last updated for PadForge Embedded 7.0.0.*
