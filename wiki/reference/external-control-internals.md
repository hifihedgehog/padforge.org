# External Control Internals

*How a launcher or script drives PadForge from outside: the `PadForge.Control` pipe, who it admits, the command grammar, the held-profile state machine, and the command-line form that maps onto it.*

This is the developer-side companion to the external control section of [Profiles](../guides/profiles.md) and to [Automation](../features/automation.md). Issue #366 added the pipe, asked in discussion #363 by a Playnite plugin author who had been rewriting `PadForge.xml` around each launch. Issue #600 folded it into Automation.

---

## Files

| File | Role |
|---|---|
| `PadForge.App/Services/ExternalControlService.cs` | The pipe server: the accept loop, the access list, the owner, the token check, line framing. The pipe name is a constructor parameter. |
| `PadForge.App/Services/Automation/AutomationHost.cs` | Starts and stops both pipes with Automation, writes each control line into Activity, and reports a pipe name another program holds. |
| `PadForge.App/Services/Automation/AutomationCommands.cs` | The command set: verbs, the level each needs, the limits on snapshots and recordings, the replies. |
| `PadForge.App/Services/Automation/AutomationClientIdentity.cs` | The client token check both pipes share. |
| `PadForge.App/Services/Automation/PipeOwner.cs`, `PipeOwner.Client.cs` | The owner rule every PadForge client applies before it sends. |
| `PadForge.App/Services/InputService.cs` | `ExternalActivate`, `ExternalDeactivate`, `NoteManualProfileSwitch`, `ReleaseExternalPin`. |
| `PadForge.App/Services/ForegroundMonitorService.cs` | `CheckForegroundWindow` returns early while the pin is held. |
| `PadForge.App/Services/ClientRun.cs`, `PadForge.App/Common/CommandLineSwitches.cs` | The command-line client: parsing, the hand-over to a running copy, exit codes. |
| `PadForge.App/Views/ProfilesPage.xaml` | The **External Control** card, which says what Automation allows, with **Open Automation**. |

Tests: `ExternalControlTests`, `AutomationCommandsTests`, `AutomationPipeTests`, `ClientRunTests`, `CommandLineSwitchesTests`, `CommandLineFormsTests`.

---

## Why a pipe

PadForge's manifest is `asInvoker`, and the app asks for administrator rights itself when it starts as the app (`StartWithRights`). The running copy has them, and a launcher does not. A named pipe the elevated process creates carries a Medium default mandatory label, so a Medium-integrity client can connect as long as the access list allows it. The command-line client runs before that rights check (`Program.Main` calls `ClientRun.TryRun` before `StartWithRights.Run`), so a second start that hands its switches to a running copy prompts nothing.

The pattern mirrors Lenovo Legion Toolkit's `LenovoLegionToolkit.WPF/CLI/IpcServer.cs`: an elevated WPF app serving `NamedPipeServerStreamAcl.Create`, opt-in behind a settings flag, one request-response per connection in a loop. A `WM_COPYDATA` command lane would not do: without `ChangeWindowMessageFilter`, an elevated window drops those messages from unelevated senders.

---

## The server

`ExternalControlService.PipeName` is `PadForge.Control`.

| Parameter | Value |
|---|---|
| Direction | `InOut` |
| Mode | `Byte` |
| Options | `Asynchronous`, and the first instance made as the first of its name |
| Access list | the desktop's user (the shell's SID): read and write. Administrators and the system: full control. Network logons: denied |
| Owner | Administrators, or the system when PadForge runs as the system |

The first instance is created as the first of its name, so a program that took `PadForge.Control` before PadForge started is found out (`NameTaken`) and nothing is served beside it. Only administrators and the system may add an instance. The status card on the Automation page names a taken pipe, and PadForge tries again while Automation is on.

Each connection's token is checked before its line runs (`AutomationClientIdentity`): the desktop's user or PadForge's own user, in PadForge's own Windows session, at medium integrity or above, and not an app container. A client that fails is answered `error refused` and runs nothing.

Requests and replies are UTF-8, one line in and one line out, one command per connection. The request ends at `\n`, `\r` is dropped. A line longer than 1,024 bytes runs nothing and is answered `error too-long`. The rest of it is read and dropped, up to 64 KiB (`LongestDrained`), so the client is not left blocked in its write, and past that the connection is given up. The server always answers, an empty line included, since a client that sent a bare newline and got nothing blocked in its own read until the pipe closed. A client has 5 seconds to send and 5 to read. The executor returning null or throwing yields `error internal`.

The pipe name is a constructor parameter because a pipe name is machine-global. A test that served the production name was answered by the running PadForge and failed carrying the real app's replies. Tests serve a name unique to the test and process.

## The owner rule

PadForge's clients, its command line, the `--mcp` helper and the script libraries, send nothing to a pipe named `PadForge.Control` or `PadForge.Automation` unless its owner is Administrators (`S-1-5-32-544`) or the system (`S-1-5-18`). They open the pipe at the Identification impersonation level and read the owner with `GetSecurityInfo`. [Command Line](command-line.md#a-powershell-function) has a PowerShell client that makes the same check.

---

## Lifecycle

The pipe serves while Automation is on, whether or not the engine runs (`ThePipeIsServedWhetherOrNotTheEngineRuns`).

| Event | Effect |
|---|---|
| Automation turned on | The host creates and starts the control pipe and the Automation pipe. |
| Automation turned off | Both stop, unless Plugins run, which keep the Automation pipe. The pin is released (`ReleaseExternalPin`) and the foreground cache invalidated. |
| Engine start or stop | Nothing changes for the pipe or the pin. |
| Reset to Defaults | Automation off, its level back to Commands, the pin cleared. |

---

## The grammar

`AutomationCommands` reads each line and runs it on the UI thread. Verbs ignore case, replies are fixed ASCII and never translate (`TheGrammarIsNeverLocalized`). The first space splits verb from argument, so a profile name may contain spaces. Every verb needs the lowest level, **Commands**. A line that cannot be read is answered before the level check.

The profile verbs keep their #366 contract:

| Request | Reply |
|---|---|
| `activate <profile name or id>` | `ok <name>`, or `error unknown-profile` |
| `activate` with no argument | `error empty` |
| `deactivate` | `ok default` |
| a program's `activate` or `deactivate` that would turn on an extra that listens on the network, off now | `error waiting` at once, and the switch once the user allows it on the question card (`AutomationCommands.SwitchAsked`), or `error too-many-questions` when the card holds too many questions |
| `query` | `ok <name> pinned` or `ok <name> unpinned`, where `<name>` is `default` when no named profile is active |
| empty or whitespace line | `error empty` |
| a line longer than 1,024 bytes | `error too-long` |
| anything else | `error unknown-command` |
| executor threw or returned null | `error internal` |

The rest of the command set (`state`, `version`, `engine`, `controllers`, `slot`, `show`, `hide`, `minimize`, `maximize`, `exit`, `snapshot`, `record`) is listed on [Command Line](command-line.md#the-padforgecontrol-pipe). A program may take one snapshot a minute and start one recording every ten seconds, and at most 20 snapshots and 20 recordings that programs made may wait for the user's review at once (`SnapshotEveryMs`, `RecordStartEveryMs`, `MostWaitingFromPrograms`). Past that the reply is `error too-soon` or `error limit-reached`.

`ExternalActivate` resolves the argument by id first, then by case-insensitive name. It sets the pin before the switch so the foreground monitor cannot race the apply. If the target is already active it returns `ok <name>` without switching. Otherwise it saves the outgoing profile's state, sets `ActiveProfileId`, applies the profile and runs `ResetRuntimeStateForProfileSwitch`. `ExternalDeactivate` clears the pin, invalidates the foreground monitor's cache, and if a named profile was active saves its state and applies Default. The profile verbs work with the engine stopped, as the interface does.

Each line is written into Activity on the Automation page, refused ones included.

---

## The held-profile state machine

`SettingsManager.ExternalProfilePinActive` is a static bool, never persisted (`ThePinIsNeverPersisted`). While it is true, `ForegroundMonitorService.CheckForegroundWindow` returns before reading the foreground window, after the auto-switch enable check.

| Transition | Where |
|---|---|
| Set | `ExternalActivate`, before the switch |
| Cleared by the script | `ExternalDeactivate` |
| Cleared by the user | `NoteManualProfileSwitch`, called ahead of every manual switch: the Profiles page **Load** button (Default included), the title bar's profile switcher, a controller profile shortcut, and a Workshop profile applied from the browse dialog. The user outranks a script. |
| Cleared when Automation turns off | `ReleaseExternalPin`, since no program could release it after that |
| Cleared by lifecycle | Reset to Defaults, app restart |

When `ExternalDeactivate` or `ReleaseExternalPin` drops the pin, the monitor's dedup cache is invalidated (`InvalidateCache`), because it holds pre-pin state and a still-focused matched game must re-fire its rule on the next check. A manual switch drops it through `NoteManualProfileSwitch`, which sets the monitor's manual override instead (`PinReleaseInvalidatesTheForegroundCache`, `AManualSwitchReleasesThePin`).

---

## The command-line form

`--profile "Name"` maps onto `activate Name`, and `--default-profile` onto `deactivate`, with the rest of the switches on [Command Line](command-line.md).

- **No copy running:** PadForge starts with the switches, and the starting copy applies them itself, with no Automation needed. A profile is applied once at the tail of `InputService.Start`, so an engine restart does not apply it again.
- **A copy running:** the client finds it, checks the pipe's owner, sends each switch's line over `PadForge.Control` in order, prints each reply and exits. Automation off gives exit code 5, PadForge not running 4, an error reply 1 (`ASecondInstanceForwardsInsteadOfNagging`, `TheCommandLineMapsOntoTheSameGrammar`). `--show` falls back to a window message when Automation is off.
- While an in-app update holds its lease on the exe, every launch exits quietly before the single-instance check (see [Updates Internals](updates-internals.md)).

---

## Persistence

`AppSettingsData.EnableAutomation` and `AutomationLevel`, defaults off and Commands. A file that holds the old `EnableExternalControl` on, with Automation not on, loads as Automation on at Commands, and the old element is never written again. The pin is not in the file.

---

## Related pages

- [Profiles](../guides/profiles.md): the user-side commands and the Playnite and LaunchBox recipes.
- [Automation](../features/automation.md): the levels, consent and Activity.
- [Command Line](command-line.md): every switch, the exit codes and the PowerShell client.
- [Services Layer](services-layer.md): where `InputService` and `ForegroundMonitorService` sit.

---

*Last updated for PadForge 6.1.0.*
