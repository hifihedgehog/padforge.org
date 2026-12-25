# Twitch Chat

*The people watching your stream play by typing commands in its chat. PadForge reads the chat and presses buttons on a virtual controller.*

A viewer types `!a` in your channel's chat, and PadForge presses whatever **!a** is mapped to on the **Twitch Chat** row of the [Devices](devices.md) page. The row is a controller like any other. You give it to a virtual controller, and your computer gets the presses over the USB cable.

The Pi reads the chat itself, over the internet. It does not sign in to Twitch and never posts in the chat, so you need no bot account, token or password. Nothing has to be installed on your computer.

![The Twitch Chat page under Extras, with the card Channel, the four buttons under While You Are Live and the card Picture for Your Broadcast](../images/twitch-chat-extras.webp)

## Turning it on

1. On the page, open **Extras** and click the tile **Twitch Chat** under **More Ways to Play**.
2. Turn on the switch at the top. It is off at first, and you cannot type a channel while it is off.
3. In the card **Channel**, type your channel's name or its twitch.tv address. A name has 1 to 25 letters, digits and `_` characters. PadForge takes it a second after you stop typing.
4. On the [Devices](devices.md) page, pick **Twitch Chat** and give it to a virtual controller under **Used By**.

The row is there while the switch is on and PadForge's engine runs. The switch, the channel, **Who Approves !claim** and the list of words are the same in every [profile](../guides/profiles.md), so changing the profile never opens or closes the connection.

### The status line

The page, its tile and the row on the Devices page show the same line.

| Line | What it means |
|---|---|
| *Enter your channel's name.* | There is no channel yet, or what you typed cannot be one. The row is there all the same, so you can map its buttons. |
| *Connecting to CHANNEL's chat…* | The Pi is reaching Twitch. |
| *Reading CHANNEL's chat.* | The commands play. |
| *Could not reach CHANNEL's chat. Trying again.* | The connection failed or broke. The Pi tries again after 1 second, then after 2 and 4, and then ever more slowly up to 30 seconds. |
| *Twitch has no chat for CHANNEL. Check the channel's name.* | The channel does not exist, or Twitch has suspended it. The Pi asks again every minute. |
| *Paused.* | This follows one of the lines above while you have paused the chat. |
| *Stopped* | The switch is off, or the engine is stopped. |

## The Twitch Chat row

The row's buttons are the command words. **Any Command** is held down for as long as any command plays, whatever it says. Every other button has the name of its word, such as **!a** or **!jump**. The card **Test Inputs** on the Devices page lights them as viewers type.

![The Devices page with the Twitch Chat row picked. Its card Test Inputs shows Any Command and a button for each word](../images/twitch-chat-devices.webp)

These words are there at first. When you give the row to a virtual controller, each lands where its name says:

| Word | What it presses |
|---|---|
| `a`, `b`, `x`, `y` | The four face buttons |
| `lb`, `rb` | The shoulder buttons |
| `lt`, `rt` | The triggers, all the way |
| `select`, `start` | The two small buttons in the middle |
| `ls`, `rs` | The click of each stick |
| `up`, `down`, `left`, `right` | The D-pad |

The face buttons go by their place and not by their letter. `a` is the lower one, which is Cross on a PlayStation controller and B on a Nintendo one.

No word moves a stick at first. Add words of your own for that, such as `walk`, and map each to one direction of a stick in [Mappings](mappings.md). PadForge never maps a word that you add by itself. Every word can start a [macro](../guides/macros.md) too, and so can **Any Command**.

## Manage Chat Commands

**Manage Chat Commands** opens the window **Chat Commands**. The button is in the row **Words Viewers Can Type** of the Twitch Chat page, and on the Devices page while the Twitch Chat row is picked.

![The window Chat Commands, with the field Word, the list of words with a Remove button each, and Restore Usual Words](../images/twitch-chat-words.webp)

Type a word under **Word** and press **Add** or Enter. **Remove** takes a word off the list. **Restore Usual Words** brings back those of the first words that you removed.

The Guide or Home button and the touchpad have no word at first, so a viewer cannot open a system menu. Add words for them if you want that.

A word has these limits:

- It has 1 to 20 letters and digits, and starts with a letter.
- It cannot end in a time such as `2s` or `500ms`, because chat reads that as how long to hold.
- It cannot be `claim`, `accept`, `release`, `skip` or `skipall`. Viewers take turns with those.
- The list holds 128 words.

`!Jump` and `!jump` are the same word.

A word keeps its button for good, so your mappings stay right when the list changes. When you remove a word, PadForge takes its button out of every mapping, macro, shift layer and menu, in every profile.

## What viewers type

A message counts when it starts with `!`. In a reply, it counts when the `!` comes right after the other person's name. PadForge ignores every other message.

| In chat | What happens |
|---|---|
| `!a` | Presses A for 200 ms. |
| `!a500ms` or `!a1.5s` | Holds A for that long. |
| `!a+b` | Presses A and B together. |
| `!a b` | Presses A, then B. |
| `!up up right` | Makes three presses in order. |
| `!_a` | Holds A until it is released or the command ends. |
| `!_a #1s -a` | Holds A, waits one second and releases A. |
| `!#500ms` | Waits for 500 ms. |
| `!a500ms+b500ms` | Holds both for 500 ms. |
| `![a b]*3` | Repeats the group three times. |
| `![a+b]500ms` | Holds every button in the group for 500 ms. |

No single command can hold the game for long:

- It plays for at most 10 seconds, with its waits.
- It has at most 50 steps, with repeats counted.
- Groups in brackets go at most four deep.
- A message has at most 500 characters.

A command that breaks a limit, or that uses a word you do not have, does not play at all. No part of it plays, and nobody is told.

A button stays up for 50 ms before its next press, so that two presses of the same button count as two.

### The line

Commands play one at a time, in the order they arrive. The newest 20 wait. When one more arrives, the oldest of them drops out.

## Taking turns

At first, everybody's commands play. A viewer can ask to play alone for five minutes.

| In chat | What it does |
|---|---|
| `!claim` | Asks for control. The request waits 60 seconds, and up to five requests can wait. |
| `!claim status` | Shows who has control, or who is waiting. |
| `!accept @name` | Gives that viewer the control they asked for. |
| `!claim @name` | Gives control at once, with no request needed, when somebody types it who may approve. |
| `!release` | Gives up your own control. |
| `!release @name` | Ends somebody else's control. Only a moderator can. |
| `!skip` | Stops the command that is playing. It takes two viewers within 30 seconds, or one moderator. |
| `!skipall` | Does the same, and clears the line too. |

**Who Approves !claim** in the card **Channel** says who may approve:

| Choice | Who may approve |
|---|---|
| **Only You** | You alone, typing with the channel's own account. This is the default. |
| **You and Your Moderators** | You or any moderator. |
| **You, Your Moderators or Two Other Viewers** | You, a moderator, or two viewers together. The viewer who asked does not count, and either `!accept @name` or `!claim @name` is a vote. |

Two viewers can be one person with spare accounts, which is why the default is **Only You**.

While a viewer has control, only their commands and those of moderators play. The commands of everybody else leave the line, and one of theirs that is playing stops. Control ends after five minutes, with `!release`, or when you press **End Claim**.

A moderator is anybody whom Twitch marks as one in your channel. The channel's own account always counts as one.

## While You Are Live

This card on the Twitch Chat page has four buttons. They are gray while the chat is off.

| Button | What it does |
|---|---|
| **Pause** | Stops the command that is playing, clears the line and ignores the chat until you press **Resume**. PadForge does not save it. When it starts again, the chat is not paused. |
| **Skip** | Stops the command that is playing. The next one in line starts. |
| **Clear Line** | Drops the commands that wait. The one that is playing goes on to its end. |
| **End Claim** | Ends the control that a viewer has. |

## The controller picture for OBS

The Pi can draw the virtual controller for your broadcast, on a transparent background. The picture shows every press, trigger and stick as your computer gets it. A panel under it says who is playing, what comes next and who has control.

1. Turn on the [Web Controller](../guides/web-controller.md) under **Extras**, and **Also Serve Plain HTTP** under **More** on its page. Leave **This Device Only** off, because OBS does not run on the Pi.
2. On the Twitch Chat page, press **Copy Address** in the card **Picture for Your Broadcast**.
3. In OBS, add a browser source and paste the address into it.

The address looks like this, with the Pi's address on your network and the access code of the [plain HTTP address](../guides/web-controller.md#plain-http-address):

```
http://ADDRESS:8081/display.html?code=CODE
```

Without the plain address, the card says what to turn on. When you press **New Code** on the Web Controller page, copy the new address into OBS.

You can add to the address:

| Add | What it does |
|---|---|
| `&slot=2` | Shows controller 2, numbered as in the page's sidebar. Without it you see the first controller that uses the Twitch Chat row, or controller 1 if none does. |
| `&layout=dualsense` | Draws another controller than the virtual one: `xbox360`, `xboxone`, `xboxseries`, `ds4`, `dualsense`, `dualsenseedge`, `switchpro`, `switch2pro`, `steamdeck`, `steamcontroller` or `steamcontroller2`. |
| `&finish=Midnight` | Draws it in another color. Without it you get the **Colorway** that you picked at the controller's preview. |

`&finish=` takes these names:

| Layout | Finishes |
|---|---|
| `xbox360` | `WLG` |
| `xboxseries` | `Carbon`, `DeepPink`, `ElectricVolt`, `PulseRed`, `ShockBlue`, `WLG` |
| `ds4` | `GlacierWhite`, `Gold`, `MagmaRed`, `MidnightBlue` |
| `dualsense` | `CosmicRed`, `GalacticPurple`, `Midnight`, `NovaPink`, `StarlightBlue`, `WLG` |

Four of these pictures can be open at once. With the chat off, the picture shows the controller alone.

While nobody plays, the panel says *Type a command like !a in chat to play.* It names each command and its viewer as it plays, and lists the next five. PadForge never posts in the chat, so this panel is the only place where a viewer reads an answer to `!claim` or `!skip`. An answer stays for 15 seconds. Keep the picture on the broadcast, or read the answers aloud. The panel is in English in every language.

## What has been tried

On a real Pi, a stand-in for Twitch has sent the commands and taken turns. No live channel has been read. The row and the window for its words have been used on a real Pi. The picture has been open in a browser and not in OBS.

## Related pages

- [Devices](devices.md): give the Twitch Chat row to a virtual controller, and watch its buttons.
- [Mappings](mappings.md): map a word to another button or to a stick.
- [Macros](../guides/macros.md): let a word start a series of actions.
- [Phone as a controller](../guides/web-controller.md): the plain HTTP address that the picture for OBS needs.

*Last updated for PadForge Embedded 7.0.0.*
