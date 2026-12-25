# Themes

*Ten starter themes, theme files you add or build, and a Steam profile that wears its game's look.*

A theme gives PadForge four colors and, when it has one, a picture behind the top of every page. PadForge comes with ten starter themes, two for each of five franchises, and reads any theme file you add or build. A profile imported from the Steam Workshop can also wear its game's look while it is the active profile.

<!-- SCREENSHOT: settings (the General group: the Appearance card's Theme row over its gallery) -->
![The Appearance card on the Settings page: the Theme row's three buttons over the gallery of themes](../images/settings.png)

---

## Pick a theme

Open **Settings** and its **General** group. In the **Appearance** card, the **Theme** row's gallery lists **System Default**, **Light** and **Dark**, then the ten starters, then the theme files you added. Each tile is a small PadForge in that theme's colors, with a window into its picture. Click a tile, or move to it with the arrow keys, and the theme goes on at once. The pick saves with your settings.

| Theme | Look | Base | Picture |
|---|---|---|---|
| Sonic the Hedgehog | Blue Blur | Dark | Sonic on Kronos Island, a frame of the Sonic Frontiers trailer |
| Sonic the Hedgehog | Night Run | Dark | Sonic running, SEGA's art for Sonic Lost World |
| The Lord of the Rings | The One Ring | Dark | The Hobbiton film set in New Zealand |
| The Lord of the Rings | Map of Middle-earth | Light | A map of Middle-earth |
| Harry Potter | Gryffindor | Dark | Hogwarts castle, a frame of the Hogwarts Legacy trailer |
| Harry Potter | Four Houses | Dark | The four house crests |
| Star Wars | Opening Crawl | Dark | The full-size Millennium Falcon at Galaxy's Edge |
| Star Wars | Dark Side | Dark | Darth Vader's helmet |
| Star Trek | LCARS | Dark | The studio model of the USS Enterprise from the original series |
| Star Trek | Starfleet | Dark | The Enterprise-D, a frame of The Next Generation |

Point at a starter's tile to read where its picture came from. **About** credits every picture by name and source.

**System Default** follows your Windows theme, read at launch and again when you pick it. **Light** and **Dark** are PadForge's own looks. A theme stands on its own base, whatever Windows uses. The row's reset button returns to **System Default**.

---

## Where a theme shows

The colors reach every page, dialog and overlay PadForge draws.

The picture stands behind the top of the page, at its upper right, in a window up to 1176 by 240 pixels at 100 percent display scale, and shrinks with a narrow window. **Home** shows all of it, through the engine card, which turns see-through while a picture is up, as far as its words still read over the picture. Every other page shows the picture's top strip, faded out before the first card.

The pages of the [web controller](../guides/web-controller.md) and of [Remote Play](remote-play.md) take the theme's colors the next time a page loads on the phone. The picture stays in PadForge.

In a language that reads right to left, the picture stays at the right as it was drawn, where the page's words begin, and shows at 60 percent so the words stay in front. Windows' high contrast themes stand over every look, **Light** and **Dark** included. Turning one on or off while PadForge runs takes effect at once.

---

## Theme files

**Add Theme…** lists a `.pftheme` file where it is and picks it. PadForge copies nothing, and the list saves with your settings. A file inside PadForge's folder is stored by its path from there, so PadForge, its settings and its themes move together.

PadForge reads the picked file again a moment after it changes, so an edit in a text editor shows as soon as you save it. That holds while a profile's game look stands over your pick too. A file whose folder or drive was gone is read again when it comes back.

A theme file's tile carries two small buttons, shown under the pointer and on the picked tile. The pencil opens the file in the builder. The x takes it off the list and leaves the file where it is. With the keyboard on a theme file's tile, **Enter** opens the builder and **Delete** takes the file off the list.

A listed file that is missing, cannot be read or holds no theme keeps its tile, marked **File not found**, **Can’t be read** or **Not a theme**. While it is the picked theme, PadForge shows **Dark** until the file is back, and a line under the gallery says why. Under Windows' high contrast the contrast theme shows instead of **Dark**, the tile alone names the fault, and no line appears.

**Save a Copy…** writes the picked theme to a file you can change or share. A starter is written as it is inside PadForge, picture and all. Under **System Default**, **Light** or **Dark**, the copy holds that look's four colors and no picture.

---

## Build a theme

<!-- SCREENSHOT: settings-theme-builder (the theme builder open over Settings) -->
![The theme builder, open over the Settings page that wears the theme being built](../images/settings-theme-builder.png)

**New Theme…** opens the builder. PadForge wears the theme while you build it, so every change shows on the pages behind the dialog, and **Cancel** puts your theme back. A new theme starts from the look in force.

| Row | What it does |
|---|---|
| **Name** | The tile's name, up to 80 characters. |
| **Base** | **Dark** or **Light**: the ground the theme stands on. A dark theme has light text, and a light theme has dark text. |
| **Picture** | **From a Steam Game…**, **From a File…** or **No Picture**. The picture shows under the buttons as the theme will draw it. |
| **Position** | Moves the picture up or down in its window. Shown for a picture the builder made. |
| **Show the Game’s Logo** | Puts the game's logo at the picture's left. Shown when the game has a logo. |
| **Colors** | **Background**, **Accent**, **Secondary** and **Attention**. Each has a swatch that opens the color picker and a box that takes `#RRGGBB`. |
| **Match the Picture** | Takes all four colors from the picture. |

**Save** asks where to write a new theme's `.pftheme` file, starting in PadForge's folder, then lists it and picks it. Editing a listed file writes that same file.

### A picture from a Steam game

**From a Steam Game…** opens a search box that finds games as the **Community** tab of **Get Profiles** does. Pick a game, and PadForge gets its wide library picture and its logo from Steam. A game with no wide picture gives its store header, and one with neither says so. When Steam cannot be reached, or its picture cannot be read, the builder says that instead. In a new theme, until you change a color yourself, each new picture also sets the four colors. A new theme still named **My Theme** takes the game's name.

Steam needs **Enable Community Configs**, the same switch the **Community** tab needs. With it off, the builder says so and offers to turn it on. PadForge asks Steam only when you search or pick a game.

### A picture from a file

**From a File…** takes a PNG, JPEG, BMP, GIF or WebP picture of up to 16 MB. A file PadForge cannot read as a picture gets a notice.

### How the builder makes the picture

The builder fits any picture to the theme's window. The picture fills the right 72 percent of the window, fades in from its left and out at its foot, and takes on a little of the background color, more on a light base so dark text reads over it. The game's logo stands where the picture fades in. **Position** picks which part of a taller picture shows.

**Match the Picture** takes the background from the hue of the picture's quiet tones, the accent from its strongest color, and the secondary and attention colors from the next two colors that stand apart from the accent. A picture of one color gets colors set apart from it.

---

## A Steam profile's game look

A profile imported from the **Community** tab of **Get Profiles** knows its Steam game. Such a profile can wear the game's look: its library picture and logo behind the top of every page, and four colors taken from the picture. The option starts off.

- At the import, turn on **Wear the Game’s Look** in the head of the config's **What Comes Across** pane, beside **Becomes**, then save the profile. See [Steam Workshop Config Import](../guides/steam-workshop-import.md#import).
- For a profile you already imported, pick **Edit…** in its card's **More** menu and turn on **Wear the Game’s Look**.

Turning it on gets the game's picture once, from Steam or from the art PadForge already keeps from browsing. Steam needs **Enable Community Configs**. A game with no picture says so, as do Steam out of reach and a picture PadForge cannot read, and the option goes back off. PadForge keeps the picture in a `GameLooks` folder beside PadForge, named by the game's Steam app ID, and the profile keeps the game and the four colors in your settings. After that, the look asks nothing of Steam.

While the profile is active, PadForge wears the game's look over your theme, on the dark base, and a line under the gallery names the profile. Your theme returns when another profile is active. With **Switch Profiles by Game** on, a profile is active while its game is in front, and any other window coming to the front, PadForge's own included, returns the Default profile and your theme. See [Per-game Profiles](../guides/profiles.md#auto-switch-on-app-focus).

Two profiles of one game share its picture. PadForge deletes the picture when no profile wears that game's look any more, after you turn the option off, delete the profile or click **Reset to Defaults** in Settings.

An exported `.pfprofile` carries the look's game and colors, without its picture. On another PC the look shows its colors, and the profile's dialog says **The game’s picture is not on this PC.** beside a **Get the Picture** button.

---

## The theme file

A theme is one file, `.pftheme`. With colors only it is plain JSON, which any text editor can change:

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

| Field | What it holds |
|---|---|
| `name` | The tile's name, up to 80 characters. Left out, the file's own name. |
| `look` | A second line under the name, up to 60 characters. |
| `author` | Who made the theme, up to 80 characters. |
| `base` | `dark` or `light`. `dark` when left out. |
| `colors` | `background`, `accent`, `secondary` and `attention`, each `#RRGGBB`. A color left out is PadForge's own for the base. |
| `picture` | In a package, the picture's name inside it. Left out, the package's first PNG or JPEG. |
| `tile` | Where the tile's window into the picture starts, as a share of the picture's width, from 0 to 0.575. 0.33 when left out. |
| `credits` | Where the picture came from, up to 400 characters. A theme file's tile shows it as its tip. |

| Color | What it colors |
|---|---|
| `background` | The page. The window, the sidebar, cards, fields and lines are steps from it. |
| `accent` | Everything live: the engine, a forging controller, the main button, the picked item. |
| `secondary` | Measured values and device marks: rates, battery levels, raw inputs. |
| `attention` | Waiting states: awaiting devices, a low battery, unsaved changes. |

PadForge reads a field name in any case, skips comments and allows a trailing comma, so a file written by hand reads. A `base` that is neither `dark` nor `light`, or a color that is not six hex digits, makes the file no theme, and **Add Theme…** says so.

### A theme with a picture

A theme with a picture is a zip that holds `theme.json` and the picture, named `.pftheme`. PadForge tells the two kinds apart by the file's first bytes. **Save a Copy…** of any starter writes one to look inside.

A PNG of 2352 by 480 pixels fills the window and stays sharp on a display at 200 percent. Leave the picture clear where the page should show through. A picture of another shape keeps its shape: PadForge draws it as tall as the window, at the window's right, and cuts a wider one at the window's left.

PadForge does not read a file over 24 MB. **Add Theme…** says it cannot read one, and a listed file that grows past it shows **Can’t be read**. A `theme.json` over 64 KB makes the file no theme. A picture over 16 MB is left out, and the colors still apply.

### Text stays readable

PadForge works out every other color from the four. Each of its colors keeps its place in its family, accent, secondary, attention or ground, and takes the theme's hue. Then PadForge holds the results to these floors, on a card and on the page:

| What | Contrast |
|---|---|
| The accent | 3 to 1 |
| Colored text | 4.5 to 1 |
| Text, in its three steps | 7, 5.5 and 4.5 to 1 |
| White on a dark theme's ground, black on a light theme's | 7 to 1 |
| Words on a button filled with the accent | 4.5 to 1 |

A ground past the last floor is darkened or lightened at its own hue until it meets it. A filled button's words are a dark ink or white, whichever reads on the button at rest, under the pointer and pressed, and a fill they do not read on is moved until they do. An accent on which neither reads is moved until one does. Whatever colors a file sets, the words stay readable.

---

## Sample themes

Download one, open it in a text editor, change it, and add it with **Add Theme…**.

| File | Base | What it is |
|---|---|---|
| [synthwave.pftheme](../samples/themes/synthwave.pftheme) | Dark | Violet night, a pink accent and cyan values |
| [deep-sea.pftheme](../samples/themes/deep-sea.pftheme) | Dark | Blue-green depths and a teal accent |
| [paper.pftheme](../samples/themes/paper.pftheme) | Light | Warm paper and a rust accent |
| [template.pftheme](../samples/themes/template.pftheme) | Dark | Every field, each explained in a comment, set to PadForge's own dark colors |

See the technical page, [Themes Internals](../reference/themes-internals.md).

---

## Related pages

- [Settings](settings.md): the Appearance card and the rest of the General group.
- [Home](dashboard.md): the engine card the picture shows through.
- [Per-game Profiles](../guides/profiles.md): profiles, their dialog and automatic switching.
- [Steam Workshop Config Import](../guides/steam-workshop-import.md): the Community tab, where a profile can take its game's look.
- [Web Controller](../guides/web-controller.md): the phone's pages, which take the theme's colors.

---

*Last updated for PadForge 7.0.0.*
