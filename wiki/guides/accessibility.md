# Screen Readers and the Keyboard

*PadForge read aloud by a screen reader and driven from the keyboard: what you hear, the keys, and the one thing NVDA needs.*

PadForge is tested with NVDA. Every control the Tab key reaches has a name a screen reader speaks, in the language the interface uses. The app looks the same with or without a screen reader, and the keys work without one.

<figure class="pf-video">
<video controls playsinline preload="none" width="1920" height="1080"
       poster="/assets/video/padforge-tutorial-keyboard-and-nvda-poster.jpg?v=3"
       aria-label="Video: a controller set up from the keyboard with NVDA, recorded live in PadForge 7.0.0">
<source src="/assets/video/padforge-tutorial-keyboard-and-nvda.mp4?v=3" type="video/mp4">
<track kind="captions" srclang="en" label="English" src="/assets/video/padforge-tutorial-keyboard-and-nvda.vtt?v=3" default>
</video>
<figcaption>A controller made for a DualSense from Home, the mapping list opened and a row opened and closed with the keyboard alone while NVDA reads each control, then Ctrl+Tab to the next section, recorded live in PadForge 7.0.0 in 2 minutes 21 seconds. The DualSense was simulated. Long runs of Tab presses are shortened. The narration is a generated voice and the other voice is NVDA, with English captions of both. The Sonic the Hedgehog theme's picture: Sonic on Kronos Island, a frame of the Sonic Frontiers trailer from SEGA's own YouTube channel, CC BY 3.0, found on Wikimedia Commons. The Sonic the Hedgehog logo is a trademark of SEGA. <a href="/assets/video/padforge-tutorial-keyboard-and-nvda-transcript.txt?v=3">Read the transcript</a>.</figcaption>
</figure>

---

## NVDA and administrator rights

PadForge runs as administrator, and Windows lets a screen reader read an administrator program only when the screen reader can work with one. An installed copy of NVDA can. A portable or temporary copy of NVDA cannot, unless that copy also runs as administrator. Use the installed copy.

## What you hear

- A button that shows only a symbol speaks what its tooltip says, such as "Record" on the record buttons.
- A field or slider speaks the setting it changes: "Web Controller Port, edit, 8080".
- The controller type buttons, in the bar a controller's type chip opens on Home and in the sidebar, speak as radio buttons, checked on the controller's current type: "Nintendo, radio button, checked". The filter chips on the Devices page and the tag chips in the Workshop speak the same way, checked on the current filter.
- The engine's flame and each controller's state pill speak as toggle buttons, pressed while on, then their state: "Enabled, toggle button, pressed, Awaiting devices".
- The arrows of a scroll bar or a number box, and the buttons at the top right of the window, speak their names: "Scroll Up", "Increase", "Minimize".
- Each controller's card on Home speaks its place among the cards, with the Add Controller tile counted while it shows.
- Each row of the mapping list speaks its output and its source, and an open row's live value speaks as **Value**.
- A sensitivity curve speaks the point its keys move: "Point 2 of 4, input 50%, output 38%".
- Page titles and section titles are headings.
- Each dialog speaks as a dialog when it opens.
- Status changes are spoken as they happen: the message line at the bottom of the window, and the status lines on Home, the Extras pages, Settings and Devices, such as a server starting or a driver's install status. They are spoken only while PadForge is the active window, so nothing interrupts a game.

## Keys

| Key | What it does |
| --- | --- |
| Tab, Shift+Tab | Move to the next or previous control |
| Space, Enter | Press the focused button, chip, swatch or tile. On a sidebar entry, open its page |
| Escape | Close the dialog or the open list. Under a controller's picture, let go of the picked control |
| Ctrl+K | Open Search from anywhere in the window |
| Ctrl+Tab, Ctrl+Shift+Tab | With the focus inside a section of a controller's page, move to the next or previous section |
| Alt+Left | On an extra's page, go back to the Extras catalog. The keyboard's Back key does the same |
| Ctrl+Alt+Shift+Z | In a window that shows another PC through [Remote Play](../features/remote-play.md#another-pc), take your keyboard and mouse back from that PC |
| Alt+Up, Alt+Down | In the macro editor, move the selected step of the action sequence up or down one place |

A ring marks the control that has the focus.

![Search open on the word trigger: results under Settings, Pages, Actions and Documentation, each with its place on a second line, and the keys in its foot](../images/search.png)

A dialog opened from the keyboard starts with the focus on its first control. Add a Controller and the profile list do the same: the arrow keys and Tab move through them, and Escape closes them and puts the focus back on what opened them.

## The mapping list

In the **List** view of a controller's first section, Tab reaches each row, and a row speaks its output and its source.

| Key | What it does |
| --- | --- |
| Tab, Shift+Tab | Move to the next or previous row |
| Enter, Space | Open the row's settings, or close them |

On a row, the arrow keys, Page Up, Page Down, Home, End, letters and digits do nothing. A keyboard can feed the controller you are setting up, and those are the keys it maps, so pressing one to test a mapping never changes the list. The section's closed pickers ignore the same keys.

## Sensitivity curves

Tab reaches each curve. The point the keys move is drawn orange while the curve has the focus.

| Key | What it does |
| --- | --- |
| Left, Right | Select the point before or after |
| Home, End | Select the first or last point |
| Up, Down | Raise or lower the point's output by 1% |
| Page Up, Page Down | Raise or lower the point's output by 10% |
| Shift+Left, Shift+Right | Move the point's input by 1%, short of the points beside it. The two end points keep theirs |
| Insert | Add a point on the curve, halfway to the next point |
| Delete | Remove the point. The two end points stay |

## The Key Colors picture

The picture of lights on the **Key Colors** card, in the controller's **Lights & Sound** section, and the key picker of the **Set Key Colors** macro action, is one Tab stop. Each light is a toggle a screen reader reads by name.

| Key | What it does |
| --- | --- |
| Arrow keys | Move between the lights |
| Space, Enter | Add the focused light to the selection, or take it out |
| Ctrl+Tab, Ctrl+Shift+Tab | With **Select by Pressing Keys** on, leave the picture. Until then every key pressed in it selects that key's lights |

## Arranging a Touch Controller

While a Touch Controller is being arranged, keys move, resize, select and remove its controls. [Touch Controller](../features/touch-controller.md) lists those keys.

---

*Last updated for PadForge 7.1.0.*
