# Themes

*Change the colors of PadForge's page and put a picture at its top. Ten themes are ready, and you can add, build and share your own.*

![The card Appearance in Settings. The row Theme has the buttons New Theme, Add Theme and Save a Copy. In the gallery under it, each tile is a small picture of the page in the colors of its theme, and the tile of a theme file has a pencil and an X](../images/themes-gallery.webp)

A theme has four colors and, if you like, a picture. Besides the ten that come with PadForge, you can [add a theme file](#theme-files), [build a theme](#build-a-theme) from a Steam game or a photo of yours, and let a profile wear [the look of its game](#a-steam-profiles-game-look).

---

## Pick a theme

Open **Settings**. In the group **General**, the card **Appearance** has the row **Theme** with a gallery under it. Click or tap a tile, and the theme is on in every browser that has the page open. PadForge keeps your pick.

| Tile | What it is |
|---|---|
| **System Default** | PadForge starts with it. On the Pi it is the same as **Dark**, whatever your phone or computer uses. |
| **Light**, **Dark** | PadForge's own two looks |
| The next ten | The starter themes, listed below |
| After them | The theme files that you added or built |

??? info "The ten starter themes"

    | Theme | Second line | Base | Picture |
    |---|---|---|---|
    | Sonic the Hedgehog | Blue Blur | Dark | Sonic on Kronos Island, from the trailer of Sonic Frontiers |
    | Sonic the Hedgehog | Night Run | Dark | Sonic running, SEGA's art for Sonic Lost World |
    | The Lord of the Rings | The One Ring | Dark | The Hobbiton film set in New Zealand |
    | The Lord of the Rings | Map of Middle-earth | Light | A map of Middle-earth |
    | Harry Potter | Gryffindor | Dark | Hogwarts castle, from the trailer of Hogwarts Legacy |
    | Harry Potter | Four Houses | Dark | The crests of the four houses |
    | Star Wars | Opening Crawl | Dark | The full-size Millennium Falcon at Galaxy's Edge |
    | Star Wars | Dark Side | Dark | Darth Vader's helmet |
    | Star Trek | LCARS | Dark | The model of the USS Enterprise from the first series |
    | Star Trek | Starfleet | Dark | The Enterprise-D from The Next Generation |

    Point at a tile with the mouse to read where its picture comes from. **About** names the source of each picture too.

With the keyboard, the arrow keys go from tile to tile and put each theme on. The round arrow in the row goes back to **System Default**.

---

## Where a theme shows

| Place | Colors | Picture |
|---|---|---|
| The page | On everything | At the top right. **Home** shows all of it, and the [engine card](home.md#engine-card) lets it shine through. The other pages show only its upper edge, behind their title. |
| [The display](the-display.md) | At once | None |
| The phone's pages of the [Web Controller](../guides/web-controller.md) | When a page loads the next time | None |

The display and the phone's pages take the colors of starter themes, theme files and game looks. With **Light** they stay dark.

On the page the picture is up to 1176 pixels wide and 240 high. In a narrower window, such as a phone's, it is smaller. In a language that runs from right to left, the words begin at the right too, so the picture is fainter there, at 60 percent.

---

## Theme files

A theme file ends in `.pftheme`.

**Add Theme…** takes a theme file from the phone or computer in front of you and puts it on. It can come from a friend, from another Pi or [from PadForge on a PC](../guides/from-windows.md#themes).

The Pi keeps a copy of its own. If you change your file later, add it again. The changed file gets a second tile, and you can take the first one off the list.

**Save a Copy…** gives your browser the picked theme as a file that you can keep, change or share. The copy of a starter theme has its picture. With **System Default**, **Light** or **Dark** picked, the file has the four colors of that look.

The tile of a theme file has two small buttons at its corner. They show while the mouse is over the tile and as long as it is picked:

- The pencil opens the theme in the [builder](#build-a-theme). On the keyboard, that is Enter.
- The X takes the theme off the list and asks nothing. On the keyboard, that is Delete.

!!! warning "A theme that you built is only on the Pi"
    Pick it and press **Save a Copy…** before you press its X. The page cannot bring it back afterward. The file is then still [in PadForge's folder](../reference/settings-and-files.md#packages-and-themes), but you reach it only over SSH.

### If a theme file does not work

| You read | What it means |
|---|---|
| **That file is not a PadForge theme.** | You chose another kind of file, or the file has [a mistake in it](#the-theme-file). |
| **PadForge can't read that file.** | The file did not reach the Pi, or it is larger than 24 MB. |
| **File not found** on a tile | The file is gone from the Pi, for example because you moved the settings to a new card without it. |
| **Can't be read** or **Not a theme** on a tile | The file on the Pi is damaged. |

While a tile with a fault is picked, the page is **Dark**, and a line under the gallery says why. Take the tile off the list and add the theme again.

---

## Build a theme

![The window New Theme over the Home page, which wears the theme that is being built. The window has the name, the base Dark, the three buttons for the picture, the picture with a mountain at sunset, the slider Position and the four colors with their swatches](../images/themes-builder.webp)

**New Theme…** opens the builder with the colors of the look that is on. PadForge wears the new theme while you build it, so you see each change on the page behind the window. **Cancel** brings your old theme back. The window stands in every browser that has the page open, and until you press **Save** or **Cancel**, the page takes no other change.

| Row | What it does |
|---|---|
| **Name** | The name on the tile, up to 80 characters. A new theme starts as **My Theme**. |
| **Base** | **Dark** has light text, and **Light** has dark text. |
| **Picture** | **From a Steam Game…**, **From a File…** or **No Picture**. The window shows the picture the way the page will. |
| **Position** | Moves the picture up or down, from 0 (its top) to 100 (its bottom). It starts at 50. |
| **Show the Game's Logo** | Puts the logo of a Steam game at the left of its picture. It starts on. The row is there only if Steam has a logo. |
| **Match the Picture** | Takes all four colors from the picture. |
| **Background** | The page. The sidebar, the cards and the lines are steps from this color. |
| **Accent** | All that is live: the engine, the main button, the picked item. |
| **Secondary** | Measured values, such as rates, battery levels and raw inputs. |
| **Attention** | All that waits: a device that is not there, a low battery, changes that are not saved. |

Each color has a swatch that opens a color picker, and a field for its code, such as `#FF4FD8`.

**Save** puts the theme into the gallery and picks it. If you opened a theme with its pencil, **Save** changes that theme, and its tile stays where it is.

**Position** and the logo are there only for a picture that you have just chosen. In a saved theme the picture is finished. To move it, choose it again.

### A picture from a Steam game

1. Press **From a Steam Game…**.
2. Type the name of the game. The search starts when you stop typing.
3. Click the game in the list.

PadForge gets the wide picture from the game's library page and its logo from Steam. The Pi needs the internet for this, and **Enable Community Configs** has to be on. If it is off, the builder shows a button that turns it on. PadForge asks Steam only when you search for a game or pick one.

A new theme takes its colors from the picture and, unless you have typed a name, its name from the game. Once you have changed a color or pressed **Match the Picture**, another picture leaves the colors as they are. So does a theme that you opened with its pencil. Press **Match the Picture** to take them from the new picture.

### A picture from a file

**From a File…** takes a PNG, JPEG, BMP, GIF or WebP file of up to 16 MB from the phone or computer in front of you. Of a GIF it takes the first frame. **PadForge can't read that file as a picture.** means that the file is larger, damaged or of another kind.

### How the builder makes the picture

The place at the top of the page is wide and low, so the builder cuts a band out of your picture. **Position** says which one. The band fills the right 72 percent of the place, fades in from the left and fades out at the bottom. The background's color lies thinly over it. On a light base this layer is thicker, so that dark text can be read there. The logo of a game stands where the band fades in.

**Match the Picture** takes the background from the quiet tones of the picture, the accent from its strongest color, and the other two from the next colors that differ clearly from it. If the picture has only one color, PadForge adds others.

---

## A Steam profile's game look

A [profile](../guides/profiles.md) from the tab **Community** of **Get Profiles** knows its Steam game. It can wear the game's look, which is the wide picture with the logo and four colors taken from the picture. At first this is off.

- During the import, turn on **Wear the Game's Look**. The switch is at the top of **What Comes Across**, beside **Becomes**. [The import](../guides/steam-workshop-import.md#import) has all the steps.
- Later, pick **Edit…** in the **More** menu of the profile's card. Turn on **Wear the Game's Look** and press **Save**.

As long as the profile is loaded, PadForge wears the game's look over your theme, and a line under the gallery says so. When you load another profile, your theme is back.

PadForge gets the picture from Steam when you turn the switch on. The Pi needs the internet for this, and **Enable Community Configs** has to be on under **Settings**, **Data & Privacy**. From then on the picture is on the Pi. Two profiles of one game share it. PadForge deletes it once no profile wears it.

If there is no picture, a line at the switch says why:

| You read | What to do |
|---|---|
| **Steam has no wide picture for this game.** | Nothing. This game has no look, and the switch goes off again. |
| **Couldn't reach Steam. Check your connection.** | Check that the Pi has internet, then turn the switch on again. |
| **PadForge can't read Steam's picture for this game.** | Nothing. The switch goes off again. |
| **Turn on Community Configs in Settings to get the game's picture from Steam.** | Turn on **Enable Community Configs**, then turn this switch on again. |
| **The game's picture is not on this device.** | Press **Get the Picture**. A profile that comes from another Pi or from a PC has the colors with it, but not the picture. |

---

## The theme file

You need this section only if you want to write a theme by hand. A theme with colors alone is a text file in JSON:

```json
{
  "name": "Synthwave",
  "author": "PadForge",
  "base": "dark",
  "colors": {
    "background": "#140A26",
    "accent": "#FF4FD8",
    "secondary": "#29E0FF",
    "attention": "#FFD166"
  }
}
```

| Field | What it holds | If it is missing |
|---|---|---|
| `name` | The name on the tile, up to 80 characters | The name of the file |
| `look` | A second line under the name, up to 60 characters | No second line |
| `author` | Who made the theme, up to 80 characters. The page does not show it. | |
| `base` | `dark` or `light` | `dark` |
| `colors` | `background`, `accent`, `secondary` and `attention`, each as `#RRGGBB` | PadForge's own color for the base |
| `credits` | Where the picture comes from, up to 400 characters. The tile shows it when you point at it. | |
| `picture` | The name of the picture in the package | The first PNG or JPEG in it |
| `tile` | Where the tile's piece of the picture begins, from 0 (left) to 0.575 | 0.33 |

Upper and lower case do not matter in the names of the fields. Comments are allowed, and so is a comma after the last entry. If `base` or a color holds anything but what the table says, the whole file counts as no theme.

### A theme with a picture

A theme with a picture is a zip file that ends in `.pftheme`. It holds `theme.json` with the text above, and the picture. **Save a Copy…** of a starter theme gives you one to look into.

- The best size is 2352 by 480 pixels. That is twice what the page needs, so the picture is sharp on a phone too.
- Use a PNG if the page should show through in places, and make those places transparent.
- A picture of another shape is drawn at the full height and at the right. If it is too wide, its left part is cut off.
- `theme.json` may have up to 64 KB. A picture of more than 16 MB is left out, and the colors still count.

### Text stays readable

PadForge works out all its other colors from your four. If one of them would be hard to read, PadForge makes it lighter or darker, so a color on the page can differ from the one you typed. The numbers are contrast: 1 to 1 is no difference, and 21 to 1 is black on white.

| What | At least |
|---|---|
| Main text, quieter text and the quietest | 7, 5.5 and 4.5 to 1 |
| Text in one of the theme's colors | 4.5 to 1 |
| Words on a button in the accent color | 4.5 to 1 |
| The accent on a card or on the page | 3 to 1 |
| The background against white on a dark base, or against black on a light one | 7 to 1 |

---

## What has been tried

The gallery, the builder and a game's look have run on a Raspberry Pi 400. Nobody has added a theme from a PC there yet, and nobody has seen a theme on a real display.

## Related pages

- [Settings](settings.md): the other cards and rows of the page.
- [Profiles](../guides/profiles.md): how to load, edit and export one.
- [Import a Steam config](../guides/steam-workshop-import.md): the tab **Community**.
- [Home](home.md): the engine card that the picture shows through.

*Last updated for PadForge Embedded 7.0.0.*
