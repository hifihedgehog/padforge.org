# Analog Keyboards

*Use how far a key is pressed, on an analog or Hall effect keyboard, for any button, trigger or stick axis.*

An analog keyboard measures how far each key travels, where an ordinary keyboard knows only whether a key is down. Plug one into a USB port of the Pi, and PadForge reads that depth straight from the keyboard. The keyboard gets a row of its own on the [Devices](devices.md) page, beside its ordinary keyboard row. Each key in it can drive a button, a trigger or a stick axis of any [virtual controller](controller-slots.md).

Neither row types on your computer by itself. To type with the same keyboard, map the keys of its ordinary row to a [Keyboard + Mouse controller](virtual-controllers.md).

![The Devices page with an analog keyboard picked. Under Test Inputs, the Key Depth panel shows the key A at half its travel and the key D near the bottom, each with a bar and a percentage](../images/analog-keyboards-key-depth.webp)

## Turning it on

Open **Settings > Hardware** and turn on **Read Analog Keyboards** on the **Hardware Support** card. It is off by default.

![The Hardware Support card in Settings, with Read Analog Keyboards turned on and the line that no supported analog keyboard was found](../images/analog-keyboards-settings.webp)

Each analog keyboard that PadForge knows then gets its row on the Devices page within a few seconds, named for its model. While there is none, the line beside the switch says *No supported analog keyboard found.*

- PadForge leaves a keyboard that it asked and did not recognize alone until you unplug it and plug it in again.
- A keyboard that reports a serial number keeps its row in every USB port of the Pi. One without a serial number is a new device in another port, so leave it in the port you mapped it in.
- Turning the switch off takes the rows offline. PadForge also turns off what it turned on in the keyboard.

The keyboard's own configurator runs on a computer and cannot reach a keyboard that is plugged into the Pi. To change a setting in the keyboard, plug it into that computer and bring it back to the Pi afterward.

### What you need

| Keyboard | Needs |
|---|---|
| Keychron and Lemokey HE boards | Nothing extra. Stock firmware works on every board in the [table](#supported-keyboards), the 8K boards included, and answers one key at a time. The [AnalogSense firmware](https://analogsense.org/firmware/) reports every key at once and reads faster. It exists for the Keychron Q1 HE and K2 HE, the Q3 HE and Q5 HE in ANSI, and the Lemokey P1 HE in ANSI. |
| NuPhy HE boards, the MADLIONS Nano 68 and Fire 68 lines, the MAD 68 R, MAD 68 Pro and MAD 68 Pro R | Nothing extra. PadForge turns on the keyboard's depth reports when it starts reading and turns them off again when it stops. |
| MCHOSE Mix 87 III | Stock firmware 1.22. Its depth reports need a flag in the keyboard's saved settings. PadForge sets the flag when it starts reading and clears it when it stops, and each of the two rewrites the keyboard's settings memory. If reading stops while the keyboard stays plugged in, turn **Read Analog Keyboards** off and on again. |
| MCHOSE Jet 75 and other keyboards that send depth on their own | A key press. PadForge listens without sending anything, and the row appears at the first depth report. |
| ASUS ROG Azoth 96 HE | Its USB cable. PadForge does not read it through its wireless receiver or over Bluetooth. |
| Everything else in the table | Nothing extra. |

!!! warning "Razer analog keyboards report no depth on the Pi"
    Razer's Huntsman analog keyboards and the Tartarus Pro send depth only while Razer Synapse runs, and Synapse does not run on the Pi. Such a keyboard gets its row, the row says *Start Razer Synapse to read* and the model's name, and every key in it stays at 0. Its ordinary keyboard row works like any other keyboard's.

## The device row

Pick the row on the [Devices](devices.md) page. Its type is **Analog Keyboard**, and the list's **Keyboard** filter shows it with the ordinary keyboards. Under **Used By**, choose the virtual controller that reads it.

Under **Test Inputs**, the **Key Depth** panel takes the place of the axes and buttons. Each key you press joins it in keyboard order, with a bar and a percentage for how far down it is. Until a key moves, the panel says *Press a key to see how far down it goes.*

## Mapping keys

The input picker lists the keys under the keyboard's row, named for their US legend: **W**, **Spacebar**, **Left Shift**. Keys with no US legend have names of their own:

| Name | Key |
|---|---|
| **Fn** | The Fn key, on the keyboards that report it |
| **Intl #** and `Intl \` | The two ISO keys, next to Enter and next to Left Shift |
| `Intl ¥`, **Intl Ro**, **Henkan**, **Muhenkan**, **Katakana/Hiragana** | The Japanese keys |
| **Hangul** and **Hanja** | The Korean keys |
| **Numpad =** | The keypad's equals key |
| **Extra Key 1** to **Extra Key 6** | Vendor keys: the Keychron lighting and Cortana keys, a second Fn key and similar |
| **Left Space**, **Right Space**, **Center Fn**, **Right Fn** | The halves of the split space bar and the two Fn keys of a Wooting 60HE v2 or 80HE+, in addition to their Spacebar and Fn |
| **Key 1** to **Key 3** | The three keys of the SayoDevice O3C |
| **Key Position 0** to **Key Position 255** | Keys that a keyboard reports only by where they sit |

The keyboards with keys known only by their position:

| Keyboard | Its keys in the picker |
|---|---|
| Redragon M68 and K712 RGB-M, E-YOOSO HZ-68 | Every key goes by its position, and joins the picker the first time you press it |
| MADLIONS Nano 68, Nano 68 Plus, Nano 68 Ultra, MAD 68 R, MAD 68 Pro and the Fire 68 line | Ctrl, Shift, Alt and Win go by name. Every other key goes by its position, and joins the picker the first time you press it |
| ASUS ROG Azoth 96 HE | Fn goes by its position, and joins the picker the first time you press it |
| Logitech PRO X TKL RAPID | A and D go by name. The other 254 positions are listed from the start |
| Keyboards with the libhmk firmware | Every key is listed from the start. One with no standard key behind it goes by its position |

Keys that join as you press them join anew after the Pi restarts. What you mapped to them stays mapped.

The quick way to map a key by its position is to [record](mappings.md#1-record) it. Recording takes an analog key once it is pressed past half its travel.

A key reads 0 at rest and full at the bottom of its travel. What that does depends on the target:

| Target | What the key does |
|---|---|
| Button | Presses once the key reaches the **Axis-to-Button Deadzone** on its source's line, which is 50% by default. The deadzone is the actuation point: 20% presses on a light touch, 100% only at the bottom. With the source's **Mode** set to [Rapid Trigger](#rapid-trigger), a short lift releases and a short push presses again. |
| Trigger | The depth is the pull, so a half-pressed key is a half-pulled trigger. |
| Stick axis | The depth pushes the stick from the center toward one side. **Invert** pushes it the other way, so two keys drive one axis the way two buttons do. |

A source set to **(Any Device)** never reads an analog key. Pick the key under the keyboard's own row.

### Soft press and full press

Two rows can read the same key at two deadzones, each set on its source's line. A row at 30% fires on a soft press, and a row at 90% fires only on a full press, so one key carries two actions.

For an action that fires on the soft press and lets go at the full press, put both depths on one row as two sources, at 30% and 90%, and set the row's [Combine](mappings.md#combine-modes) to **Only One**. The row fires while exactly one of them is past its deadzone, which is the band between the two depths.

### Rapid Trigger

Set the **Mode** of the key's source to **Rapid Trigger**. The key then releases as soon as it lifts by more than the **Distance** on that source's line. It presses again as soon as it goes back down by more than that, without rising past the actuation point in between. The deadzone stays the actuation point. **Distance** runs from 1 to 50 percent of the key's travel and is 10 by default. A trigger row takes the mode too, and then jumps between released and fully pulled. See [Rapid Trigger](mappings.md#rapid-trigger).

### Two characters from one keyboard

One keyboard can drive two virtual controllers for split-screen games. To switch which character the keys move, give each controller a [shift layer](../guides/shift-layers.md) with a **Toggle** activator on the same key. On one controller the keys are mapped on the base layer, and the shift layer is empty with its **Unmapped Controls** set to **Do Nothing**, so the empty layer silences them. On the other controller it is the reverse. One press moves the keyboard from one character to the other.

## Macros

### Keys as macro triggers

Analog keys stand in a macro's **Add from List** under the keyboard, and **Record** under **When** picks up a key pressed past half its travel. Each key on the trigger has a **Deadzone** of its own, the depth it fires at, 50% by default. Two macros on one key can be a soft press and a full press. See [Macros](../guides/macros.md#trigger-input-types).

### Lights on the same keyboard

The analog row stands for the keyboard's lights as well. When PadForge can light the keyboard, a virtual controller that uses the analog row has the **Lighting** card for it under **Lights & Sound**, the same card the ordinary row gets. **Set Key Colors** and **Clear Key Colors** light single keys from a macro. [Mice, Keyboards and Vendor Rows](peripherals.md) has the keyboards PadForge lights, and [Lighting](lighting.md) has the modes.

## Supported keyboards

PadForge reads every keyboard in this table. [Device Readers](../reference/device-readers.md) has the families and how each one is read.

| Brand | Models |
|---|---|
| AIM1 | MATATAKI (US) |
| AJAZZ | AK680 MAX HE, AK680MC, AK820 MAX RGB, ALUX60, ALUX68 AIR, ALUX68 PRO, NS67, NS67 PRO, NS87 |
| Akko | MOD007B V3 HE, MOD007S V3 HE, MOD 007 V5 HE, Ray68 HE, TAC75 HE |
| ANGRYSHARK | Final 75 |
| ANTGAMER | AGK75 PRO, AGK75 U2, AGK87 |
| ARDOR | GAMING Radiant |
| ASTROMEDA | AMGK80-001 |
| ASUS | ROG Azoth 96 HE |
| ATK | Hex80 (ATK x QK) |
| ATTACK SHARK | Beat75, K85, K85PROHE, R68HE, R82HE, R82PROHE, R85HE, R85Ultra, R86PROHE, R98GT, R98HE, R98PRO, R98ULTRA, X60 HE, X65, X65 Pro HE, X65HE, X68 Pro HE, X68HE, X68MAX, X68Ultra, X82 Pro HE, X82HE, X85Ultra, X87Ultra, X96HE, X98HE, X820pro |
| ATWO | GK7 MX |
| AULA | HERO84 HE, HERO 68 Air, HERO 68 HE, HERO 68 HE PRO, HERO 68 MINI, HERO 99 HE, KP-TE153, MINI 60 HE, MINI 60 HE MAX, MINI 60 HE Pro, WIN 60 HE, WIN 60 HE MAX, WIN 60 HE PRO, WIN 68 HE, WIN 68 HE PRO / MAX, WIN 68 HE Ultra |
| Blackstorm | Renegade HE |
| BOYI | H60 Pro |
| CAROTMAS | Mercury68, Mercury68 Pro |
| CHERRY | XTRFY K5 Pro TMR Compact |
| Chilkey | Slice75 HE |
| COLORFUL | QY98 Ultra |
| DARKFORCE | Fib(68) |
| DrunkDeer | A75, A75 ISO, A75 Pro, G60, G65, G75, G75 JIS |
| DSPIXEL | DS KEY, Magic 80 |
| E-YOOSO | HZ-68 |
| E7 | 68 PRO V2 |
| EDRA | EK368RT |
| EPOMAKER | G84 HE, G84 HE JIS, HE60 Lite, HE60 Wired, HE60 Wireless, HE65 Mag, HE68 Lite, HE68 Mag, HE75 Mag, HE75 V2, HE108 |
| EvoFox | Ronin HS65 |
| EWEADN | DEEP68 HE, DEEP68 Pro HE, DEEP80 HE (magnetic version), DEEP80 Max HE (magnetic version), DEEP80 Pro HE (magnetic version), DK63 HE, DK68 HE, DK68 Pro HE, DK68 Star HE / DK63 Star HE, DK68 V2 HE, DK75 E HE, DK75 HE, DK75 Pro HE, DK80 HE, ES68, ES68 EVO, ES68 Lite, Gamma75 HE (EXX collaboration), SEEK75, SMART 875 HE, V99 (magnetic version), X87HE, ZAP68 HE, ZAP68 SE, ZAP68 Ultra HE, ZAP87 HE |
| Finalmouse | Centerpiece Pro |
| FL ESPORTS | Blend HE, D75 HE, D98 HE, FL750 (magnetic version), Flame65S, GP75 HE, GP87 HE, MK870 HE, NX68 Pro, NX108, X80 HE |
| FREEWOLF | F68, F68 PRO |
| Fuego | GKB904 |
| Funbey | AST V68, Coke V68 |
| Fury | Kanabo K6 |
| G TUNE | GMK82 |
| GamaKay | NS68, NS75, TK75 HE, TK75 TMR |
| Game Arena | GKX68 MAGNUM |
| GAMEBOOSTER | RAPID HE |
| GAMEPOWER | Nexa HE60 1K, Tirus HE80 |
| GamePro | MK160B MAX |
| GravaStar | Mercury V75, Mercury V75 Lite, Mercury V75 Pro |
| HATOR | Skyfall 65 MAG Ultima 8K Wireless, Skyfall 65 MAG Ultra 8K, Skyfall 80 MAG Ultima 8K Wireless, Skyfall 80 MAG Ultra 8K |
| HAVIT | KB900L, KB904L |
| HAWK | Gaming HK550, Gaming HK610S |
| IDEEZ | SWIFT X85 |
| IDJ | H60HE |
| IPI | AURORA65, AURORA65W, Aurora75 PRO, Aurora 75, flash68, QBZ65, QBZ75, RAIN65 |
| IROK | Mars75 / Mars75 Pro, Mercury68 Max, Mercury68 SE (JingTai V2), MG68 Plus, MG75 Max, MG75 Pro, NA87 Mag, NA87 Pro, ND63, ND63 Ultra, ND68 Pro, RA68 |
| IYX | MU68 Pro |
| JEDEL | KL166 |
| JINGSU | KA67, KB98, KCC04A, KE87 |
| Keychron | K2 HE ANSI, K2 HE ISO, K2 HE JIS, K3 HE ANSI, K3 HE ISO, K3 HE JIS, K4 HE ANSI, K4 HE ISO, K4 HE JIS, K6 HE ANSI, K6 HE ISO, K6 HE JIS, K8 HE ANSI, K8 HE ISO, K8 HE JIS, K10 HE ANSI, K10 HE ISO, Q1 HE 8K ANSI, Q1 HE 8K ISO, Q1 HE 8K JIS, Q1 HE ANSI, Q1 HE ISO, Q1 HE JIS, Q2 HE ANSI, Q3 HE 8K ANSI, Q3 HE 8K ISO, Q3 HE 8K JIS, Q3 HE ANSI, Q3 HE ISO, Q3 HE JIS, Q4 HE ANSI, Q5 HE 8K ANSI, Q5 HE ANSI, Q5 HE ISO, Q5 HE JIS, Q6 HE 8K ANSI, Q6 HE ANSI, Q6 HE ISO, Q6 HE JIS, Q12 HE ANSI, Q12 HE ISO |
| Keydous | NJ68 Pro-CP, NJ80-CP V3 HE, NJ81-CP, NJ81-CP V3 HE, NJ98-CP, NJ98-CP V4 HE |
| KiiBOOM | Cybrix29 |
| Koda | A68 |
| KYSONA | KM82 HE |
| Lemokey | P1 HE ANSI, P1 HE ISO |
| libhmk firmware | HE16, HE60, HE60 v2, M256 WHE |
| LinkerFoo | LF67R1 |
| Logitech | PRO X TKL RAPID |
| LOMZ | 75S |
| M4G | MAG 68 HE |
| MADLIONS | Fire 68, Fire 68 LL, Fire 68 Pro, Fire 68 Pro LL, Fire 68 Pro V2, Fire 68 Ultra, Fire 68 Ultra Limit, Fire 68 Ultra V2, Fire 68 V2, MAD60HE, MAD68HE, MAD68R, MAD 68 Pro, MAD 68 Pro R, MAD 68 R, Nano 68, Nano 68 Plus, Nano 68 Pro, Nano 68 Ultra |
| MageGee | AIR68, Captain87 JIS, MK-BOX (magnetic version) |
| MAMBASNAKE | M82 HE, X60 HE |
| MCHOSE | Jet 75, Mix87 III |
| MechLands | M75 |
| MEETION | Magic A68, Magic A75 |
| MICROPACK | K-68M |
| MonsGeek | FUN60 Pro, FUN68 HE, FUN75, M1 V5 HE, M1 V5 TMR, M2 V5 HE, M3 V5 HE |
| MSI | STRIKE 700 HE |
| Neo | Neo65 SONIC HE+ |
| Ninjadog | Varna Atlas |
| NOS | C800 ALU (UK) |
| Nova Gaming | GK505 Eon |
| NuPhy | Air60 HE, Air75 HE, BH65 HE, Field75 HE, Field75 HE V2, Gem80 HE, Halo65 HE, Halo65 HE Pro, WH80, WH80 (dongle) |
| Nyfter | Nyfboard HE 61K, Nyfboard HE 82K |
| Oniverse | Maegnus |
| OUSAID | HG68 HE |
| PIIFOX | DEFENDER 68, ER75 PRO |
| PSYCommu | PSY P1 |
| Rampage | KAISEL, ZENITH PRO |
| Redragon | K617 HE BR, K617 HE US, K673RGB-M BR, K673RGB-M UK, K673WB-RGB-M US, K709 HE, K712 RGB-M, M68 |
| Royal Kludge | A72HE |
| ROYALAXE | X68 |
| SALPIDO | SHOT209 |
| SARU | KX69HE, KX78HE |
| SAVIO | ASTRAL |
| SayoDevice | O3C |
| Skyloong | GK61 HE, GK68 HE, GK75 HE |
| SteelSeries | Apex Pro, Apex Pro Gen 3, Apex Pro TKL |
| Sunsonny | N-J100 |
| Syntech | Chronos 68 |
| Titan Nation | Storm68, TITAN60 PCB, TITAN68HE |
| UluGames | Howl 75 |
| URX | Core68 HE |
| Valkyrie | VK 99 Gaming (Naruto), VK Mag68, VK Mag68 Max, VK Mag75, VK Mag75 Lite, VK Mag75 Max, VK Mag75 Pro, VK NB68, VK NB68 Max |
| Veekos | Shine60 HE |
| Womier | M68 HE Pro, SK61 HE, SK75 TMR |
| Wooting | Every Wooting keyboard with analog reporting, from the Wooting One and Two to the 60HE, 80HE and UwU |
| XINMENG | Beat65, Beat68, Beat75, X87 TMR, X98 V3 (magnetic version), Zero 68 |
| YUNZII | RT75 PRO |

Keyboards that send the 0xA0 depth event without being asked, the MCHOSE Jet 75 among them, are read by listening even when their model is not in the table.

## Limitations

- The Logitech PRO X TKL RAPID reports only the key pressed furthest, so it reads one key at a time.
- The ASUS ROG Azoth 96 HE reports one key at a time too: the first key pressed past 0.10 mm, until it comes back up.
- Keys are named for their US legend, whatever [keyboard layout](settings.md#keyboard-layout) is set. A key that was remapped in the keyboard's own software keeps its factory name on some keyboards and takes its new one on others.

## What has been tried

On a Raspberry Pi 400, PadForge has read a stand-in for a Wooting keyboard: a program that reports keys in the form Wooting's own software reads. The stand-in held one key at half depth while another went down and up, and both showed on the Devices page. No real analog keyboard has been plugged in yet, of any brand. The readers for the others follow the open-source programs that already read these keyboards.

## Related pages

- [Button and Axis Mappings](mappings.md): deadzones, **Invert** and the **Combine** modes.
- [Macros](../guides/macros.md): trigger inputs and the light actions.
- [Mice, Keyboards and Vendor Rows](peripherals.md): the lights of the same keyboards.
- [Device Readers](../reference/device-readers.md): how each family is read.

*Last updated for PadForge Embedded 7.0.0.*
