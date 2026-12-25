# The Page's Code

*How the scripts in `tools/box/web` make PadForge's window out of a web page: the model they read, the controls they share, the pictures they draw and the tests that press them.*

The page is about 71,000 lines of plain JavaScript in 60 files, with 45 style sheets beside them. It uses no framework and no bundler. The browser gets each file as it stands in the folder, so the code in the browser's developer tools is the code you edit.

The page decides very little. PadForge's own view models run on the Pi and reach the page as a graph of JSON objects, which [Page Server Internals](page-server-internals.md) describes. The page draws those objects, asks for writes to them and runs their commands, all under the names they have in PadForge's source. Whoever knows `PadViewModel` knows what a controller's page binds.

## The folder

| Path | What it holds |
|---|---|
| `index.html` | The frame of the window, and the tags of all style sheets and scripts in load order |
| `data/` | The model (`model.js`), the words (`words.js`) and the scan code of each key on a keyboard (`scan-keys.js`) |
| `controls/` | The shared controls and the outlines of their icons |
| `shell/` | The window around the pages: sidebar, dialogs, Search, socket, colors, text direction |
| `pages/` | The seven pages, the six sections of a controller's page and the dialogs they open |
| `viewer3d.js`, `flat-preview.js`, `schematic.js`, `kbm-preview.js`, `mouse-glyph.js`, `midi-preview.js`, `nintendo-map.js` | The pictures of controllers |
| `first-visit.html`, `setup.html`, `notices.html` | Small pages outside this one: the first visit, the Wi-Fi setup and the licenses |
| `at-box.js` | The six buttons, for the page that asks for the access code and for the Wi-Fi setup |
| `tools/` | Two Python scripts that write `controls/symbols.js` and `data/scan-keys.js`. They stay out of the package |

`tools/box-install/payload.sh` packs the folder and adds a few files of PadForge's own: the style sheets of its web pages, `js/layout_view.js`, the Aurebesh font and the icon.

Each script is one function that runs as it loads. What it shares, it leaves behind as a global, such as `BoxShell`, `BoxUI` or `BoxModel3D`. A script uses the globals of those before it, so the order in `index.html` counts. `pages/pad-kit.js`, for example, stands after `pages/pad.js` and before the sections that are built with it.

A script that follows a part of PadForge names its files in the comment at the head, and says what was left out and why. Comments further down cite single lines. Their numbers belong to the commit that the head names, and PadForge's source has moved on since. Search for the name where a number is a few lines off.

## The model

`data/model.js` is the one way to the state. Its global is `padforge.model`.

| Call | What it does |
|---|---|
| `root()` | Gives the root of the graph, or null before it has come |
| `onGraph(fn)` | Calls `fn(root)` for the graph there is and for each one after it |
| `on(obj, prop, fn)` | Calls `fn(value, prop, obj)` on each change of a member, or of any member with `"*"` |
| `set(obj, prop, value)` | Asks for a write |
| `invoke(obj, command, arg)` | Asks for a command or a call, and says whether it went out |
| `reread(obj, prop)` | Asks for a member again, or for all of them without `prop` |
| `byId(id)` | Gives the object with that number |

`onGraph` and `on` return a function that stops the calls.

```js
var M = window.padforge.model;

M.onGraph(function (root) {
    var settings = root.Main.Settings;
    draw(settings.Use2DControllerView);
    M.on(settings, "Use2DControllerView", draw);
});

// Asks for the write. The page changes when the answer comes.
M.set(M.root().Main.Settings, "Use2DControllerView", true);
```

### An object exists once

The server writes an object in full once per connection and names it by its number after that. `model.js` puts the object itself in place of each such mention. Two parts of the page that show the same device hold the same JavaScript object, and the graph can hold cycles. Walk it by the members you need, never all the way down.

### A write is a request

`set` changes nothing on the page. The member changes when the server's answer arrives, and the answer carries what PadForge kept, which can differ from what was sent.

### A new graph starts over

A graph comes with every connection. It drops all listeners and calls each `onGraph` function with the new root. Objects of an earlier connection are never sent back, because their numbers can belong to other objects after the program has started again.

### Forgotten objects

When a change drops the last mention of an object, the page forgets the object. A value that holds a forgotten object is not sent.

### Lists that PadForge rebuilds

PadForge rebuilds the inputs a picker offers, and the entries of its device filter, while a page may show them. A write that crosses such a change would name an object that is gone. `model.js` finds the one that took its place and sends the write again, at most five times within five seconds.

## The shell

`shell/shell.js` is the page's `MainWindow`. It draws the title bar, the sidebar with its controllers, the engine's block and the dialogs, and it holds the socket. Changes that arrive close together are drawn once, in the next animation frame.

Its global has the helpers every page uses. `BoxShell.h(tag, class, text)` makes an element, `root()` gives the root of the graph, `padOf(index)` the `PadViewModel` of the controller in a slot, counted from 0, and `go(hash)` opens a page.

### Pages and addresses

Each of the seven pages registers itself from its own file. A page called `example` would do it like this, and each of the four functions can be left out:

```js
BoxShell.page("example", {
    build: function (root) { },        // once, on the first visit
    show: function (root, route) { },  // each time the page is opened
    hide: function (root) { },         // each time another page takes its place
    focusFirst: function (root) { }    // when the page was opened from the keyboard
});
```

The part after `#` in the address picks the page. This one would be at `#/example`. The real ones are `#/home`, `#/devices`, `#/profiles`, `#/extras`, `#/settings`, `#/about`, and `#/pad/1` to `#/pad/16` for a controller. Any other address leads to Home.

A page's element is made on the first visit and is hidden and shown after that. Devices, Settings, About and the open section of a controller's page are taken down when another page comes up, and drawn again on the way back. Home, Profiles and Extras stay as they are.

After each move the page sends the server PadForge's own tag for it, such as `Devices` or `Pad3`. PadForge has one window, which shows one page at a time. Here each browser picks its own, and does not follow the moves of another. It follows PadForge only after a call that has PadForge open a page, such as that of a new controller (`BoxShell.expectMove`).

### A controller's page

`pages/pad.js` draws the head of a controller's page and the strip of its sections. Each section has one or two files of its own.

| Number | Section | Files |
|---|---|---|
| 0 | Mappings | `pad-mappings.js` |
| 1 | Sticks & Triggers | `pad-sticks.js` |
| 2 | Rumble & Haptics | `pad-rumble.js` |
| 3 | Motion & Touch | `pad-motion.js` |
| 4 | Lights & Sound | `pad-lights.js`, `pad-audio.js` |
| 5 | Macros & Menus | `pad-macros.js`, `pad-macro-actions.js` |

A section registers with `padforge.pad.section(index, { mount(el, pad), unmount() })`. `mount` gets an empty element and the controller's `PadViewModel`. It runs again when that view model becomes another object, as when another controller's page opens or a new graph arrives. The section that shows follows PadForge's `SelectedConfigTab`. One that has nothing for the controller leaves the strip.

On two kinds of controller the first section has another name: **Keys & Mouse** for Keyboard + Mouse, **Notes & Controls** for MIDI.

## From PadForge's window to the page

The page is written by hand from PadForge's XAML, card by card. The card **Keep Controller Awake** shows the whole way. These are the controls of its last row in `Views/PadPage.xaml`, without the label and the tooltip:

```xml
<Slider Style="{StaticResource DzSlider}" Width="160" Minimum="1" Maximum="90"
        Value="{Binding KeepAwakeDeflection, Mode=TwoWay, UpdateSourceTrigger=PropertyChanged}"
        TickFrequency="1"/>
<TextBox Text="{Binding KeepAwakeDeflection, Mode=TwoWay, UpdateSourceTrigger=LostFocus}"
         Style="{StaticResource DzValueEdit}"/>
<TextBlock Text="%" Style="{StaticResource DzPercent}"/>
<ui:Button Command="{Binding ResetKeepAwakeDeflectionCommand}"
           Style="{StaticResource ResetButton}"/>
```

And these are the same controls in `pages/pad-mappings.js`:

```js
Kit.uiSlider(src, pad, "KeepAwakeDeflection",
    { min: 1, max: 90, tick: 1, snap: true, int: true, cls: "pm-awakeslider",
      label: MW.Pad_KeepAwake_Deflection_Label }),
Kit.valueEdit(src, pad, "KeepAwakeDeflection",
    { int: true, box: "dz-value-edit", label: MW.Pad_KeepAwake_Deflection_Label }),
h("span", "dz-percent", "%"),
Kit.resetButton(src, pad, "ResetKeepAwakeDeflectionCommand",
    MW.Pad_KeepAwake_Reset_Deflection)
```

Each thing in the markup has its counterpart.

| In PadForge | On the page |
|---|---|
| `FoldCard` with `StateKey="Pad.Output.KeepAwake"` | `Kit.foldCard` with the same key |
| `{Binding KeepAwakeEnabled}` | `src.watch(pad, "KeepAwakeEnabled", fn)`, and `src.set` for the way back |
| `Command="{Binding ResetKeepAwakeDeflectionCommand}"` | A button with the command's name, disabled while the object's `$commands` does not list it |
| `Visibility` bound to `KeepAwakeCardVisible` | The card is drawn only while that member is true |
| `Pad_KeepAwake_Card_Header` in `Strings.resx` | The same name in the script's table of words |
| The style `DzValueEdit` | The class `dz-value-edit` |
| `IconGlyph`, character E706 of a Windows font | `BrightnessHigh24`, from Fluent UI System Icons |

The range from 1 to 90 stands in both places, and so does the width of 160 pixels. The rule for what the number does stands in PadForge alone.

### The kit and its Source

`pages/pad-kit.js` holds the parts the sections are built from: rows, value fields, sliders, switches, pickers, resets, tiles and folds. Everything a drawing starts goes through one `Kit.Source`. It listens, writes, sets timers and runs a function once per animation frame however often it is asked. `close()` stops all of it, so a section that is drawn again leaves nothing behind.

A few habits of the kit match WPF's bindings:

- A slider sends its value at most once per frame while it moves.
- A value field writes when the focus leaves it. Text that is no number gets a red ring and goes nowhere.
- About 400 milliseconds after its last write a control shows the model's value again. A value that PadForge held at a limit or refused does not stay on the screen.

The card above is drawn once its gate is on and each member it binds has come. When a gate changes, its group is drawn again whole.

## Shared controls

`controls/controls.js` has WPF UI's controls as PadForge uses them, and PadForge's own. Each is named after its class. A page writes plain HTML with a `data-ui` attribute and calls `BoxUI.upgrade(root)` once the HTML is in the document:

```js
var select = h("select");
select.setAttribute("data-ui", "ComboBox");
card.appendChild(select);
BoxUI.upgrade(card);
```

The kinds are `CheckBox`, `NumberBox`, `ComboBox`, `EditableComboBox`, `InfoBar`, `FoldCard`, `MoreRow`, `BatteryMeter`, `KindIcon`, `ColorPickerControl`, two scroll viewers, three icons and three reset buttons. A slider is an `input` with the class `ui-slider`. Buttons, cards and setting rows need no script and stand in `controls.css`. After code has changed a control's options or attributes, `BoxUI.refresh(el)` draws it again.

Which folds are open is kept in the browser's own storage, under `padforge.cardFoldState`. Another browser starts with all of them closed.

The icons come from two files. `shell/icons.js` has PadForge's own line drawings. `controls/symbols.js` has outlines of Fluent UI System Icons, the icons of WPF UI. Some of them stand in where PadForge uses a Windows font that cannot ship. `tools/symbols.py` writes that file. An icon that is missing there shows nothing and leaves a warning in the browser's console.

## Colors

The style sheets take PadForge's own resource names as CSS variables, such as `--EmberBrush`. `shell/shell.css` gives them the values of the dark theme. `shell/look.js` puts the colors of the theme in force over them and takes the last theme's away. It then raises the event `padforge-look-applied`, for the parts that are drawn in code, such as the glow on a 3D model.

## Pictures of controllers

`infoOf` in `pages/pad-mappings.js` picks the picture for the Mappings section.

| Controller | Picture | Drawn by |
|---|---|---|
| Xbox, PlayStation, Nintendo, and Extended with art of its own | The 3D model or the flat picture | `viewer3d.js`, or `js/layout_view.js` with `flat-preview.js` |
| Extended without art of its own | Its sticks, triggers, hats and buttons by their counts | `schematic.js` |
| Keyboard + Mouse | A keyboard over a mouse | `kbm-preview.js` with `mouse-glyph.js` |
| MIDI | A slider for each Control Change and a piano | `midi-preview.js` |

One setting, `Use2DControllerView`, chooses between the model and the flat picture for all controllers. The page starts with the model.

### The 3D model

`viewer3d.js` is a port of PadForge's 3D view and needs no 3D library. It draws with WebGL 2 through one pair of shaders, under an ambient light and three directional ones. The numbers that belong to a model come with the model's file: its parts, its materials, the points its sticks and triggers turn about, their travel and its scale. The script holds PadForge's behavior alone.

| Call | Used by | What it gives |
|---|---|---|
| `BoxModel3D.view(host)` | A controller's page | The view that turns, glows and takes clicks |
| `BoxModel3D.create(canvas, key, callbacks)` | Home | A model that moves with its controller and takes no input |
| `BoxModel3D.still(key, done, failed)` | Home, Devices and Profiles | One picture of the model at rest |

`view(host)` follows a `PadViewModel` after `bind(pad)`. It works out the pose in each animation frame and draws only when something has changed. While the page is hidden it does neither. A held button glows in the theme's accent color. A stick glows from 5 percent of its travel and a trigger from 3 percent, more the further it goes. A click sends a ray into the model, and the first control it meets asks to record for its mapping.

The left mouse button turns the model after 5 pixels of movement, half a degree for each pixel. The right one moves it, and the wheel zooms. One finger turns it, and two fingers zoom and move it. A finger that slipped no more than 10 pixels has tapped, and a tap picks a control as a click does. PadForge's own view has no such tap.

`assetFolders` picks the art by the start of the preset's id. `dualsense-edge` leads to the DualSense Edge, and `xbox-one-` to the flat Xbox One picture and the Xbox Series model. A preset with no art of its own gets the DualShock 4 if it is a PlayStation controller and the Xbox 360 controller if not.

A colorway is a model file of its own. `PadViewModel.Model3DAppearances` keeps the picked one for each family, such as `XboxSeries=Robot`.

The browser needs WebGL 2, `DecompressionStream` and `createImageBitmap`. Without them the page shows the flat picture. A model that fails to load is asked for once more after two seconds, and then the flat picture stands in for it.

### The flat picture

PadForge's own `js/layout_view.js` draws the flat picture. It asks `/api/layout` for the places of the parts and takes the images from `/img/`. `flat-preview.js` lays the controls over it. Their outlines come from `/api/hits`. A control under the pointer shows its pressed art faintly. A stick is split into its middle, which is its click, and its directions. The control whose mapping is being recorded flashes.

### The legend

Over the model and over the flat picture lies the legend, which the button **Mapping Annotations** shows and hides. It is a chip for each mapped control, with a line to the place where that control is drawn. One function in `viewer3d.js` places the chips for both pictures, in an order in which no two lines cross.

### The other pictures

The schematic, the keyboard, the mouse and the piano are drawn as SVG. The places and legends of the keys come from the server (`model/KbmPicture.cs`). Devices uses the mouse and the piano too, for what a connected mouse or MIDI device sends.

`nintendo-map.js` turns the numbered buttons of some presets into the names the pictures use. They are the presets of the Switch Pro, the Switch 2 Pro, the Steam Deck, both Steam Controllers and SInput.

### Home's cards

A card shows a still of its model. The browser draws it once at 1056 by 696 pixels, cuts it to what was drawn and fits it into 352 by 232. While the controller is active, which PadForge calls **Forging**, the model itself takes the still's place and moves. Each moving model holds a graphics context, so a card gives its own back when the controller rests. A browser that draws 3D in software keeps the stills.

## Packing the 3D models

`tools/box/pack3d.py` makes the model files out of PadForge's source.

```bash
python3 -I -B tools/box/pack3d.py MODELS_DIR OUT_DIR
```

`MODELS_DIR` is `PadForge.App/3DModels`, with `PadForge.App/Models3D` beside it. The script reads the model classes there: the meshes each one loads, the parts that are buttons, the materials, the pivots and the travel. It packs ten models. The DualShock 4, the DualSense and the Xbox Series controller are packed again in each of their other colorways, 30 in all.

The result is one compressed file per model and colorway. `index.json` lists the files, and `appearances.json` lists each family's colorways with their names. A file's name carries the start of its content's SHA-256, so a browser never keeps an outdated one.

The script knows each class file by a fingerprint of its code. When PadForge changes one, the packing stops with a message until somebody has compared the script with the change and written the new fingerprint into `CLASSES`.

`tools/inputs.sh` runs it, and copies the flat art as it is. It skips both while neither the script nor PadForge's three folders have changed.

## Words

Each script keeps the English words it shows in a table, under the names they have in PadForge's `Strings.resx`.

```js
var MW = BoxWords({
    Pad_KeepAwake_Card_Header: "Keep Controller Awake",
    Pad_KeepAwake_Enable: "Keep Awake"
});
```

`/words.js` comes from the server with the page. It holds the picked language's text for each name, beside a mark of the English it stands for. `BoxWords` puts a translation in only where the mark fits the page's own English. An entry the page words in its own way stays as it is. [Page Server Internals](page-server-internals.md#languages-and-words) has the server's side.

The page takes its words as it loads. When somebody picks another language, each open page loads again.

Three helpers cut a PadForge text where a part of it is not true on a Pi: `withoutSentence`, `firstSentence` and `withoutAside`. They go by the marks that end a sentence, so they work on the translations too.

## Text direction

The `html` element takes the language and its direction. The style sheets name most sides by the reading direction, as in `margin-inline-start`, so the layout turns around with it. Drawings keep their left-to-right order in every language.

A text without a Hebrew or Arabic letter needs more. In a line that runs from right to left, the browser would put its brackets and its number sign on the wrong side. `shell/text-direction.js` is a port of PadForge's `TextDirection`. It watches the page, sets such a text to `dir="ltr"` and keeps it where the layout put it. It does nothing on a page that reads from left to right.

## Mouse, finger and keyboard

There are two kinds of drag.

- The page's own: a controller in the sidebar, a card on Home, a slider, a point on a curve. It works with pointer events, for a mouse and for a finger.
- The browser's drag and drop: a device from Devices onto a controller, a step of a macro, a piece of a formula, a profile file from the computer you browse on.

A controller in the sidebar starts to move after 4 pixels. Dropped on the middle of another one of its type it swaps with it (`SlotSwapRequested`), and dropped between two of that type it moves there (`SlotMoveRequested`). Dropped on a device's row on Devices, it takes that device. Escape cancels the drag.

`touch-action` in the style sheets says what a finger does. On a card on Home or a controller in the sidebar, a move up or down scrolls and a move sideways drags. On a curve, an equalizer or the 3D model the browser leaves the finger to the page.

The keyboard follows WPF. The arrows in a group of choices move the focus, and Space picks. Tab with nothing in focus goes to the first control. A list takes Page Up, Page Down, Home, End and typed letters. Ctrl+K opens Search on any page.

Below 900 pixels of width the sidebar folds behind a button in the title bar. Below 641 the pages take their phone layout.

For screen readers the controls carry their role, name and state. A line that changes is marked `aria-live`. A line that appears with its text already in it would stay silent, so the shell watches for one and repeats its text in an element that is always there.

## The tests

`tools/box/page-check/clicks` holds about 240 scripts. Each one drives a part of the page as a person would and reads the outcome back from the program.

```bash
python -I -B tools/box/page-check/box-click.py HOST SCRIPT --route "#/pad/1"
```

`HOST` is a Pi you reach over SSH, as a user who may use `sudo` without a password. A run goes like this:

1. It stops if the page has changes that are not committed.
2. It copies the committed page onto the Pi.
3. It compares each file the Pi serves with the one it copied.
4. It opens the page in an Edge of its own, without a window.
5. It loads `clicks/kit.js` and the script, and prints a line for each thing proved.

!!! warning
    The scripts work on the Pi's real settings. Many make a controller and delete it at the end. Keep a copy of the settings before you run them.

The kit clicks a control only where a person could: shown, enabled, and with nothing over its middle. `BoxClick.fresh()` opens a second socket and reads the whole state there, so a script compares what the page shows with what the program holds.

`cdp.py` drives Edge. It gives a script the browser's real mouse, finger, keyboard, drag and window size. `other-browsers.py` runs the same scripts in Firefox and in WebKitGTK on Linux, on a display that nobody sees.

`page-words.py` needs no Pi, only PadForge's source, in `../PadForge` beside the repository or in the folder after `--padforge`. It lists each entry in the page's tables of words that would stay English in every other language.

The build on GitHub runs none of these.

## Adding a card

1. Find the card in PadForge's XAML and note its bindings, commands and names of words.
2. Look at the object in the browser's console, for example `padforge.model.root().Pads[0]`. If a member or command is missing there, the server has to send it first, as [Page Server Internals](page-server-internals.md#the-messages) shows.
3. Add the words to the script's table under their names.
4. Build the card with the kit, on one `Source`, and draw it only while its gate is on.
5. Write a script in `page-check/clicks` that uses the card and reads the value back.
6. Run `page-words.py`.

The server reads the page's files from the disk for each request. On an installed Pi they are in `/usr/share/padforge-embedded/web`, so a changed file shows after the page is loaded again. The next update replaces the folder.

## What has been tried

In Microsoft Edge the click scripts have run against a Raspberry Pi 400. In Firefox and in WebKitGTK, which shares its engine with Safari, about 130 of them have run against the program on a computer with Linux. Fingers were simulated in Edge, and in Firefox for drags alone. Nobody has opened the page in Safari itself, nor in its present form on a phone or a tablet, and no screen reader has read it.

## Related pages

- [Page Server Internals](page-server-internals.md): the server, the socket and its messages
- [The Page](../features/the-page.md): the same page for the person who uses it
- [2D and 3D Visualization](../features/visualization.md): what the pictures show
- [Screen readers and the keyboard](../guides/accessibility.md): what each control tells and which keys it takes
- [Build and Publish](build-and-publish.md): from the source to a package

*Last updated for PadForge Embedded 7.0.0.*
