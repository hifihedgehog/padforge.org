# padforge.org design guide

The bar is Apple and ASUS ROG. Not "better than the last version": those
two, measured directly. reWASD is the footprint to outmaneuver, never to
copy. Dalit Designs is a reference for craft, ranked below the first two.

This guide exists so future edits extend the system instead of eroding
it. A site dies by additions that are each reasonable: another card,
another paragraph, another grid. Read this before adding anything.

---

## 1. The one rule

**Show the product. Say less. Prove it elsewhere.**

When a change is proposed, ask in order:

1. Does it make the product more visible, or less?
2. Can it be shown instead of described?
3. If it is detail, does it belong in the specifications or the
   documentation rather than here?

---

## 2. The pages

| Page | Job | Voice |
|---|---|---|
| `index.html` | PadForge for Windows, told in large pictures. | Short, plain, concrete. |
| `embedded/index.html` | PadForge Embedded. The same rank, the same shell. | The same. |
| `specs.html` | Everything both products do, with numbers and limits. | Plain, complete. |
| `press/` | Texts, pictures and films to take away. | Neutral. |
| `blog/` | What the developer has to tell, one post at a time. | The developer's own. |
| `docs/` | How to do it. Two sites, one for each product. | Instructional. |
| `404.html` | Every address without a page. | One line. |

When new detail arrives, it goes to the specifications or the
documentation. It earns a place on a product page only when it changes
what the product is.

**One header and one footer.** They are written in `index.html` and
styled in `assets/shell.css`. `tools/build_specs.py` copies them into
`specs.html` and `404.html`, the documentation carries them in its own
templates. Change them in `index.html` first.

`specs.html`, `404.html` and the comparison on the home page are
generated. See section 9.

---

## 3. Type

One family, the system's own: Segoe UI Variable, the face of the app. No
web font loads anywhere on the site or in the docs.

```
--font:         'Segoe UI Variable Text', 'Segoe UI', system-ui, -apple-system, Roboto, sans-serif
--font-display: 'Segoe UI Variable Display', then the --font stack
```

Large type takes the Display cut, the rest the Text cut. Tracking
tightens and leading closes as the size grows:

| Class | Size | Weight | Tracking | Leading | Use |
|---|---|---|---|---|---|
| `.t-hero` | 44 to 120px | 600 | -0.038em | 0.98 | The headline over a full picture. |
| `.t-1` | 36 to 92px | 600 | -0.034em | 1.02 | A section's headline. |
| `h3` | 24 to 34px | 600 | -0.022em | 1.12 | The name of a tile or a card. |
| `.t-lede` | 18 to 24px | 400 | -0.008em | 1.42 | The paragraph under a headline. |
| body | 17px | 400 | none | 1.5 | Everything else. |
| `.fine` | 14px | 400 | none | 1.5 | The small line under two buttons. |

Rules, from the app's type rules of 2026-11-17:

- **No monospace for labels, numbers or eyebrows.** Code in the docs is
  code and stays monospace.
- **No capitals or letter-spacing for emphasis.** `text-transform:
  uppercase` appears in no stylesheet.
- **12px is the smallest text.** In the docs the root is 20px, so 0.6rem.
- **Curly quotes and the one-character ellipsis** in text.
- Every headline of the size of `.t-1` ends with a full stop.
- A headline that stands on two lines is broken by its own sentences, in
  spans, never by a `<br>` in the middle of one.

---

## 4. Color

Every color is one of the app's brushes, defined once in `:root` of
`assets/shell.css` and named beside its value. Do not introduce a color
that is not an app brush. The one exception is the light of the seam and
of the season, which goes from ember to a warm white.

The site is dark. The docs have a light and a dark scheme, each from the
app's theme of the same name.

### Dark (the site, and the docs' dark scheme)

| Token | Value | App brush | Use |
|---|---|---|---|
| `--ground` | `#0a0e15` | SteelGroundBrush | The page, the tiles, and the border of every render. |
| `--band` | `#0f1520` | SteelBandBrush | A section that holds tiles. |
| `--card` | `#121925` | CardBackgroundFillColorDefaultBrush | A card with words only. |
| `--raised` | `#18202e` | SteelRaisedBrush | The second button, the knob of the seam. |
| `--lift` | `#212c3d` | SteelLiftBrush | A raised button under the pointer. |
| `--segment` | `#263142` | SteelSegmentBrush | The chosen segment of a switch. |
| `--field` | `#0d131d` | SteelFieldBrush | A text field, the ground of a switch. |
| `--edge` / `--edge-top` | `#263142` / `#2c374a` | SteelPillLineBrush / EmberTheme.CardEdgeTop | A card's edge and its lit top. |
| `--line` | `#2a3546` | SteelLineBrush | A control's edge. |
| `--line-soft` | `#1e2734` | SteelLineSoftBrush | Rules between rows. |
| `--text-1` | `#eef2f7` | TextFillColorPrimaryBrush | Headlines, names, values. |
| `--text-sub` | `#cfd7e3` | SubRowTextBrush | Body copy. |
| `--text-2` | `#a9b4c4` | TextFillColorSecondaryBrush | Ledes, descriptions. |
| `--text-3` | `#8693a6` | TextFillColorTertiaryBrush | Quiet notes, and the first half of a headline in two tones. |
| `--ember` | `#ff6b2c` | EmberBrush | What is live or picked, and the seam. |
| `--ember-lift` / `--ember-press` | `#ff8450` / `#e85f25` | EmberLiftBrush / EmberPressBrush | The main button's hover and press. |
| `--ember-ink` | `#160a03` | EmberInkBrush | Text on ember. |
| `--focus` | `#7cc7ea` | ColdBrush | Focus. |

The docs page is a step over the pane, as in the app:
ApplicationBackgroundBrush `#0b1018` for the page, SteelPaneBrush
`#0a0e16` for the header, tabs and footer, and SteelPaneLineBrush
`#161e2b` under them. What only the docs have in dark:

| Token | Value | App brush |
|---|---|---|
| link, link hover | `#ff8a57`, `#ffb08a` | EmberHotBrush, LinkHoverBrush |
| ground of the page you are on | `#1d1611` | EmberPickBrush |
| wait | `#f2b84b` | WaitBrush |
| wait well, wait edge | `#17150f`, `#3d3220` | WaitWellBrush, WaitEdgeBrush |

### Light (the docs' light scheme)

| Token | Value | App brush |
|---|---|---|
| page | `#ffffff` | SteelFieldBrush |
| pane, home cards | `#f3f4f7` | SteelPaneBrush |
| pane line, soft line | `#d6d8de` | SteelPaneLineBrush, SteelLineSoftBrush |
| card edge, line | `#c9cdd6` | SteelPillLineBrush, SteelLineBrush |
| raised | `#e4e7ee` | SteelRaisedBrush |
| raised lift | `#d9dde6` | SteelLiftBrush |
| code well | `#eef0f4` | SteelWellBrush |
| text 1, 2 | `#1a2433`, `#44536b` | TextFillColorPrimaryBrush, TextFillColorSecondaryBrush |
| reading text | `#2d394b` | SubRowTextBrush |
| text 3 | `#6b7a94` | TextFillColorTertiaryBrush. Marks only: 4.34:1 on white, so never text. |
| ember text | `#c24a12` | EmberTextBrush |
| link, name of the page you are on | `#b8430d` | EmberTextBrush, a step down, because both stand on tinted grounds. |
| link hover | `#9a3a10` | LinkHoverBrush |
| ground of the page you are on | `#fff1e9` | EmberPickBrush |
| row line | `#dde1e8` | SteelWellLineBrush |
| cold | `#1e6e9f` | ColdBrush |
| wait | `#8f6200` | WaitBrush |
| wait well, wait edge | `#fff6df`, `#e8ce8a` | WaitWellBrush, WaitEdgeBrush |

Raw ember `#ff6b2c` is a fill on light (the primary button), never text:
it reads 2.6:1 on white.

### Code in the docs

Keywords cold, strings wait, numbers and constants ember hot (on light,
the link hover brown), comments and punctuation the secondary text, names
the primary text. Code sits on the card in the dark scheme and on the
well in the light one, inside the card edge. On the well, cold and wait
go a step down (`#1a628f`, `#7d5600`) to stay over 4.5:1. In the dark
scheme code has the weight 340, because light letters look heavier than
they are.

---

## 5. Shapes and light

- A button is a pill. The main one is ember with ember ink
  (`.btn-ember`), the other raised steel (`.btn-steel`). One main button
  in a view.
- A tile (`.tile`) has corners of 28px, 22px on a phone, and lies on the
  band in the ground's own color, so a render runs to its edge without a
  border.
- A switch (`.picks`) is a pill in the field's color with the chosen part
  in segment steel.
- **Ember means something.** It marks what is live or picked, the seam
  between two controllers and the cable of PadForge Embedded. Nothing
  else on the site glows.
- Depth comes from the renders. No blurred color behind a picture, no
  glass, no gradient on a button.
- Focus is a 2px cold outline, 3px clear of the control, on every
  focusable thing.

---

## 6. The order

**No two consecutive sections share a shape.** The home page is one
story:

1. The seam: half a DualSense and half an Xbox controller, joined by
   molten metal, over the headline. The scroll parts them.
2. Remote Play: the line that stays between the halves is the edge of a
   phone. It turns to the reader, starts the game, lies down to play, and
   a laptop, a TV and a tablet join it.
3. The seam to drag, with the controller the game sees to pick.
4. PadForge Embedded: the light runs along the cable as the page scrolls.
5. Six chapters, as tiles of different sizes.
6. The device search between two rows of controllers.
7. The import, with the comparison closed.
8. The numbers.
9. Softpedia and the voices.
10. The download, both products.
11. The questions, the invitation, the footer.

PadForge Embedded: the Pi and its cable, in and out, four steps, what the
PC finds, the PC you can't install anything on, the page on a phone, the
TV, the boards, the image, the questions.

If you add a section, look at its neighbors and pick a shape neither of
them uses. Whitespace is the luxury signal. Crowding is the tell.

---

## 7. Pictures

**A render lies on the ground.** Its outer four percent are exactly
`#0a0e15`, so it needs no frame and no mask. A render that misses this
shows as a faint box on the page.

**`tools/build_media.py` makes every file the pages load** from the
masters: AVIF in several widths, a JPEG, or a WebP where the master has
transparency. Never put a hand-made size beside them. Loops become an
AV1, an HEVC and an H.264 file. A loop begins on its own still picture,
so the change from one to the other cannot be seen.

**The app is shown whole.** Never crop a window to one panel, never clip
it to make it larger. A screenshot opens to its full size on a click
(`data-zoom`). Screenshots carry the Sonic theme, and the footer of the
page credits its picture.

**Nothing that contains a picture moves on hover or click.** Hover
changes color or brightness. A choice cross-fades.

**Every picture says what it shows** in its `alt` text. The second copy
of a picture that only makes an effect has an empty one.

`tools/stamp_image_sizes.py` writes each picture's shape onto its tag, so
the page does not grow under the reader. `tools/trim_shots.py` takes the
capture's black margin off a new screenshot.

---

## 8. The scenes

A scene is taller than the window and its stage sticks while it passes.
`data-scene` in the markup names its phases, `assets/site.js` turns each
into a number from 0 to 1, and the style sheet does the rest. The page
always scrolls at the reader's own pace.

**Every scene has a whole still layout**, and both take the same height:

| Case | What the page shows |
|---|---|
| Somebody scrolls through | The scene (`.live`) |
| Before the first scroll, away from the window, after a jump past it | The first picture and the last one, laid out (`.move` without `.live`) |
| Reduced motion, scripts off | The same pictures, each in a window's height |
| Print | Dark words on white, every scene in its end state, every question open |

No headline waits for a motion. No text is readable only in the middle of
one.

**The season.** From December 24 through January 6, by the reader's own
clock, the home page and PadForge Embedded have snow, a star and one line
(`assets/season.js`). `?season=christmas` and `?season=none` show either
one at any time. It leaves by itself, and the page is complete without
it.

---

## 9. Content

- **Figures stand once, in `_facts.json`.** In a page they carry
  `data-fact`. `python tools/stamp_facts.py` writes them into every page,
  `python tools/stamp_facts.py size="280 MB"` changes one.
- **`tools/build_specs.py` writes `specs.html`, `404.html` and the
  comparison on the home page** from `tools/data/specs.md`,
  `tools/data/compare.md` and the shell of `index.html`. It stops at an
  unknown figure and at two entries that say the same thing. Run it after
  any of these change. Hand edits are overwritten.
- **`tools/build_blog.py` writes `blog/`** from the posts in
  `tools/data/blog/`, and `tools/build_media.py --only blog` makes their
  pictures. It stops while a place in a post waits for the writer's words.
  A post keeps the figures of its day.
- **Nothing true gets lost.** When a page tightens, the text moves to the
  specifications or the documentation, and the change says where.
- **Limits are said once, plainly,** in the questions or the
  specifications. A feature line does not carry a test note.
- The comparison names what another tool's own documentation says and the
  day it was read. A dash means that the documentation does not list the
  feature.
- House prose rules apply: plain words, short sentences, no em dash as a
  colon, no semicolon as a period, no list of three for the rhythm, no
  "not just X but Y", American English, sentence case.
- **Claims are the owner's to confirm.**
- The footer of a page credits what the page shows: the Sonic theme's
  picture, the 3D models, the trademarks.

---

## 10. Motion

- Easing is `cubic-bezier(0.16, 1, 0.3, 1)`.
- Only `transform`, `opacity`, `clip-path` and masks move. Nothing that
  moves changes the layout.
- A scene follows the scroll itself. Nothing takes the scroll away from
  the reader.
- A loop runs only in view, never with reduced motion or a data saver,
  and one button beside the first picture's others stops all motion.

---

## 11. Before you ship

1. **Look at it**, at 1440, 1920, 1024, 780 and 390px, and open the
   pictures at full size. A script that ran proves nothing.
2. **Look at the still cases**: reduced motion, scripts off, print, a
   picture of the full page, and the page after the End key.
3. **Measure**: no layout shift, nothing scrolls sideways, the first view
   under 1.5 MB.
4. **Use the keyboard**: every control is reached in order and shows its
   focus, Escape closes what opened.
5. **Compute the contrast** of a new text color on every ground it sits
   on. 4.5:1 for text, 3:1 for large type and the focus ring.
6. **Run the tools once more**: `python tools/build_specs.py`, `python
   tools/stamp_facts.py` (each line says 0 changed) and `python
   tools/stamp_image_sizes.py --check index.html embedded/index.html
   specs.html press/index.html 404.html`.
7. **Check the docs in both schemes.** Code blocks, tables, notes, the
   search box with results open, and the navigation, in light and in
   dark.
8. **Check the link previews.** Each page names a JPEG of 1200x630 with
   its width, height and description.

---

## 12. What not to do

Every item here has already happened once.

- Do not add a grid of text cards.
- Do not let a second paragraph creep in under a `.t-lede`.
- Do not introduce a color, a font or an easing curve that is not in
  `:root`.
- Do not load a web font.
- Do not glow anything that is not live, picked or the seam.
- Do not color a row, a bar or a chip to tell it apart from its
  neighbors.
- Do not hand-edit a generated page.
- Do not hide content behind a script.
- Do not repeat the previous section's shape.
- Do not move an image on hover or click.
- Do not crop the app, and do not clip a window to make it bigger.
- Do not stage a screenshot with another window visible in it.
- Do not put a render on the page whose border is not the ground.
- Do not leave an empty stretch where a scene is not running.

---

## 13. The documentation

**Two sites of equal rank with one look.** PadForge for Windows is
written in `wiki/` and stands at `/docs/`. PadForge Embedded is written in
`wiki-embedded/` and stands at `/docs/embedded/`. Both have the same tabs
in the same order, the same templates (`wiki/overrides`), the same style
sheet (`wiki/stylesheets/extra.css`) and the same start page with other
pictures. Each has a search of its own, which offers to search the other
one. The switch in the header opens the page that answers the same
question for the other product (`COUNTERPARTS` in `tools/docs_hooks.py`).

**A page address of the Windows site never changes.** The program links
to them.

**One command builds both:**

```
python -I -X utf8 tools/build_docs.py
```

It replaces `docs/` only when neither site has a warning, a dead link, a
missing picture, a picture without words or a stray tag. `--take
<folder>` first brings PadForge Embedded's pages and pictures from the
folder they are written in. `--out <folder>` builds somewhere else,
`--serve` shows the result, `--draft` builds with gaps. A plain `mkdocs
build` into `docs/` is refused: it empties the folder, and the second
site stands in it.

### Type and measure

The root is 20px at every window size.

| Element | Size | Weight | Leading |
|---|---|---|---|
| `h1` | 35 to 44px, on a start page 36 to 58px | 700 | 1.1 |
| `h2` | 28px | 600 | 1.22 |
| `h3` | 21px | 600 | 1.32 |
| The line under the title | 19 to 21px | 400 | 1.5 |
| Reading text | 17px | 400 | 1.62 |
| Callout | 15.6px | 400 | 1.55 |
| Table | 14.8px | 400 | 1.5 |
| Navigation, code, caption | 14px | 400 | 1.35 to 1.55 |
| Contents beside the page, head of a table | 13px | 400 and 600 | 1.35 to 1.5 |
| Fine print | 12.5px | 400 | 1.6 |

Text runs 700px wide. Tables, pictures, code and drawings take the whole
width of the article.

### How a page is written

A page is plain Markdown. `tools/docs_hooks.py` turns it into these
parts:

| Part | In the source |
|---|---|
| Opening line | One sentence in italics under the title. A search engine shows it too. |
| Picture | Alone in its paragraph. Its alt text is its caption. None is higher than 720px or larger than the program shows it. One that is much higher than wide has its caption beside it, two of those in a row stand side by side, and a phone's screen is drawn as a phone. |
| Table | A Markdown table. On a phone, one with three or more columns shows row by row, each value beside the name of its column. |
| Facts | Lines that follow one another, each with a bold name: `**File:** ...`. |
| Callout | A quote that starts with a bold Tip, Note, Important or Warning. The first two have a cold mark, the others stand on the wait well. |
| Flow | A numbered list in `<div class="pf-flow" markdown>`. Its stages stand on one line that runs down. |
| File tree | The tree as text, in a code block without a language. It becomes a list with each note beside its name. |
| Drawing | A drawing as text, the same way. Its type shrinks until the drawing fits, on a phone to 11px, and then it scrolls. That is the one exception to the 12px of section 3. |
| Diagram | A `mermaid` block. `tools/render_diagrams.py` draws it once, into `tools/diagrams`. One with many parts in several groups becomes a map of cards. |
| Large cards | A list in `<div class="pf-cards pf-cards--large" markdown>`: a picture, a bold link, one line. |
| Page list | Headings and lists in `<div class="pf-index" markdown>`: a bold link and one line for each page. |
| Last line | *Last updated for PadForge 7.0.0.* It moves to the foot of the article. |

A card shows a detail of a capture, large enough to read at 440px:
`crop="x y w"` in percent of the picture, 16 by 10 unless `ratio` says
otherwise. That is the one exception to section 7. The page behind the
card has the whole window.

### What stays as it is

- **Everything works from the keyboard.** The rings are cold, 2px wide.
  On a card the ring is around the card. The drawer of a phone opens with
  Enter, keeps the focus inside, and Escape closes it and returns to the
  button. The first Tab of a page offers to skip to the content.
- **The search reads its own copy of a page,** in which every row of a
  table is one entry and captions are left out. Its index loads when
  somebody opens the search, not with every page.
- **Nothing in the text waits for a script.** With scripts off, a page
  stands in the light scheme, and its navigation, its contents and the
  switch still work. The search needs scripts and is not shown without
  them.
- **Windows' high contrast colors take every ground away,** so a line
  marks what is picked and what is a button there, and a sign cut from a
  mask is drawn in the color of the text.
- **Look before you ship:** both start pages, a long feature page, a
  reference page, the search with results and the drawer, at 1440, 1024
  and 390px, in both schemes.
