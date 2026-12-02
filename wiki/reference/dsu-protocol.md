# DSU Protocol Implementation

*PadForge streams gyroscope and accelerometer data to emulators over the cemuhook DSU (DualShock UDP) protocol.*

Compatible with Cemu, Dolphin, Yuzu, Ryujinx, and any cemuhook client.

**File:** `PadForge.App/Services/DsuMotionServer.cs`
**Namespace:** `PadForge.Services`
**Protocol Spec:** [https://github.com/v1993/cemuhook-protocol](https://github.com/v1993/cemuhook-protocol)

---

## MotionSnapshot

```csharp
public struct MotionSnapshot
{
    public float AccelX, AccelY, AccelZ;
    public float GyroPitch, GyroYaw, GyroRoll;
    public long TimestampUs;
    public bool HasMotion;
}
```

One slot's motion data in SDL's sensor frame, after the Grip rotation. Units already in DSU conventions:

| Measurement | Unit |
|---|---|
| Accel | g-force (1g = 9.80665 m/s^2) |
| Gyro | degrees/second |

### SDL-to-DSU Axis Mapping

SDL reports sensors in its own right-handed frame. The DSU packet negates five of the six axes relative to that frame. This is what `BuildPadDataPacket` writes today:

| DSU Field | SDL Source | Sign written |
|---|---|---|
| `AccelX` | `ax` | Negated (`-ax`) |
| `AccelY` | `ay` | Negated (`-ay`) |
| `AccelZ` | `az` | Negated (`-az`) |
| `GyroPitch` | `gx` | Kept (`gx`) |
| `GyroYaw` | `gy` | Negated (`-gy`) |
| `GyroRoll` | `gz` | Negated (`-gz`) |

Accel and gyro must be in the same coordinate frame. `AccelX` and `GyroPitch` reference the same physical axis. Only `GyroPitch` keeps its sign.

The sign transform lives in `BuildPadDataPacket`, not in `MotionSnapshot`. The snapshot carries no protocol frame of its own, so the HID report packers read `InputManager.MotionSnapshots` in the same frame and apply their own conventions. Only the DSU packet path applies the negations, and only DSU clients see the flipped signs.

Two things reach the snapshot before either consumer, in both states of the passthrough tuning toggle. The Gyro card's Grip setting rotates gyro, accelerometer, and gravity together: `CaptureMotionSnapshot`, which `UpdateMotionSnapshots` reaches for every source it reads, calls `SourceCoercion.ApplyMotionGrip` on the body accelerometer, and `GetPassthroughGyro` applies the same rotation inside its calibrated read. On a DualShock 3 with Pitch and Roll Simulation on (#474), that calibrated read returns the accelerometer-derived rate for pitch and roll, before the rotation.

---

## DsuMotionServer

```csharp
public sealed class DsuMotionServer : IDisposable
```

### Constants

| Constant | Value | Description |
|---|---|---|
| `MaxSlots` | `4` | DSU protocol slot limit (PadForge slots 4–15 skip DSU broadcast). `internal`, so `InputManager` sizes `DsuMotionSnapshots` from it |
| `DefaultPort` | `26760` | The port every DSU client polls unless told another, and `Start`'s default |
| `ProtocolVersion` | `1001` | cemuhook protocol version |
| `HeaderSize` | `16` | Packet header size in bytes |
| `MsgTypeVersion` | `0x100000` | Server to client: version response |
| `MsgTypeControllerInfo` | `0x100001` | Server to client: controller info |
| `MsgTypePadData` | `0x100002` | Server to client: pad data with motion |
| `ClientTimeoutMs` | `5000` | Client subscription expiry (5 seconds) |
| `SIO_UDP_CONNRESET` | `0x9800000C` | IOControl to suppress ICMP port-unreachable resets |

### Instance State

| Field | Type | Description |
|---|---|---|
| `_socket` | `Socket` | UDP socket bound to `IPAddress.Loopback` |
| `_receiveThread` | `Thread` | Background receive loop thread |
| `_running` | `volatile bool` | Server running flag |
| `_serverId` | `uint` | Unique server ID (from `Environment.TickCount`) |
| `_port` | `int` | Listening port |
| `_packetCounters` | `uint[4]` | Per-slot packet counter (incremented each broadcast) |
| `_subscriptions` | `Dictionary<(EndPoint, int), long>` | Per-slot client subscriptions with `Stopwatch.GetTimestamp()` |
| `_allSlotSubscriptions` | `Dictionary<EndPoint, long>` | All-slot client subscriptions with timestamp |
| `_subCount` | `volatile int` | Lock-free mirror of `_subscriptions.Count + _allSlotSubscriptions.Count`. First `BroadcastMotion` early-out |
| `_slotSubMask` | `int` | Per-slot subscription bitmask (bit N set = slot N has a per-slot subscriber). Read and written via `Volatile` |
| `_anyAllSlotSubs` | `volatile bool` | True while `_allSlotSubscriptions` is non-empty |
| `_padPacketScratch` | `byte[]` | Reused 100-byte pad data packet buffer, allocated on first send |
| `_subScratch` | `List<EndPoint>` | Reused `GetSubscribers` result list (polling thread only) |
| `_subSeenScratch` | `HashSet<EndPoint>` | Reused `GetSubscribers` dedup set (polling thread only) |
| `_slotConnected` | `bool[4]` | Per-slot connection state reported to clients |
| `_slotHasMotion` | `bool[4]` | Per-slot motion capability (device has gyro/accel sensors) |
| `_everyPassGates` | `EveryPassFrameGate[4]` | Per-slot gate that spaces unchanged frames above 1000 passes a second (see [BroadcastMotion()](#broadcastmotion)) |
| `_gatedSnapshots`, `_gatedConnected` | `MotionSnapshot[4]`, `bool[4]` | What the last frame each gate let out said |
| `PortInUse` | `bool` (public, read-only) | True after a start that found its port bound by another program, the one failure `InputService` tries again |
| `_disposed` | `bool` | Dispose guard |

### RecountSubscribers()

Refreshes the three lock-free mirrors (`_subCount`, `_slotSubMask`, `_anyAllSlotSubs`) from the two dictionaries. Must be called inside `lock(_subscriptions)` after any mutation of either dictionary. Two call sites: `HandlePadDataRequest` after a subscribe, and `GetSubscribers` after its expiry prune. A stale-high mask bit self-heals on that slot's next `GetSubscribers` prune. A bit is never stale-low for a live subscriber because the subscribe path recounts before the next poll tick.

### Events

```csharp
public event EventHandler<string> StatusChanged;
```

Raised on server status changes. Localized values from `Strings.Instance`:

| Status | Trigger |
|---|---|
| `"Listening on port {port}"` | Successful bind |
| `"Port {port} in use"` | `SocketError.AddressAlreadyInUse` |
| `"Failed to start"` | Other exceptions |
| `"Stopped"` | After `Stop()` |

---

## Request/Response Flow

```mermaid
sequenceDiagram
    participant Client as Emulator (Client)
    participant Server as PadForge (Server)
    participant Poll as Polling Thread

    Note over Client,Server: All packets use DSUC (client) / DSUS (server) magic + CRC32

    Client->>Server: Version Request (0x100000)
    Server->>Client: Version Response (version=1001)

    Client->>Server: Controller Info Request (0x100001)<br/>slots=[0,1,2,3]
    Server->>Client: Controller Info (slot 0, connected, full gyro)
    Server->>Client: Controller Info (slot 1, not connected)
    Server->>Client: Controller Info (slot 2, not connected)
    Server->>Client: Controller Info (slot 3, not connected)

    Client->>Server: Pad Data Request (0x100002)<br/>flags=0x01, slot=0<br/>(subscribes to slot 0)

    loop Every pass of the poll loop (1000 Hz by default)
        Poll->>Server: BroadcastMotion(slot=0, snapshot, connected=true)
        Server->>Server: GetSubscribers(0) -> [Client]
        Server->>Client: Pad Data (slot 0, motion data)
    end

    Note over Client,Server: Subscriptions expire after 5 seconds.<br/>Client must re-subscribe
```

---

## Lifecycle

### Start()

```csharp
public bool Start(int port = DefaultPort)
```

1. Returns `true` immediately if already running.
2. Clears `PortInUse`. While the test assembly sets `OffLimitsForTest`, a start on `DefaultPort` binds nothing and returns `false`, so a test run never takes the port a running PadForge serves. The app never sets it.
3. Sets `_port` and generates `_serverId` from `Environment.TickCount`.
4. Creates a UDP socket (`AddressFamily.InterNetwork`, `SocketType.Dgram`).
5. Applies `SIO_UDP_CONNRESET` IOControl to suppress ICMP port-unreachable exceptions on subsequent `ReceiveFrom` calls. Catches exceptions on non-Windows or older OS.
6. Binds to `IPAddress.Loopback` on the given port.
7. Sets `_running = true`.
8. Starts background receive thread (`"PadForge.DsuServer"`, `IsBackground = true`).
9. Raises `StatusChanged` with listening message.
10. Returns `true`.

**Error handling:**

| Exception | Action |
|---|---|
| `SocketException` (`AddressAlreadyInUse`) | Disposes socket, sets `PortInUse`, raises port-in-use status, returns `false` |
| Any other | Disposes socket, raises failure status, returns `false` |

### Stop()

```csharp
public void Stop()
```

1. Returns immediately if not running.
2. Sets `_running = false`.
3. Closes socket (exception caught).
4. Joins receive thread with 2 s timeout.
5. Nulls `_receiveThread` and `_socket`.
6. Under `lock(_subscriptions)`: clears both subscription dictionaries.
7. Zeroes all `_packetCounters`.
8. Raises `StatusChanged` with stopped message.

### Dispose()

```csharp
public void Dispose()
```

Calls `Stop()` if not already disposed. Sets `_disposed = true`. Not thread-safe (no lock on `_disposed` flag).

### Server Ownership

`DsuMotionServer` does not create itself. `InputService` owns the instance (`_dsuServer` field) and wires it to the polling loop through `InputManager.DsuServer`.

`InputService.StartDsuServerIfEnabled()`:

1. Returns if `Dashboard.EnableDsuMotionServer` is false or `_inputManager` is null.
2. Returns if `_dsuServer` is already non-null (idempotent).
3. Constructs a `DsuMotionServer` and subscribes to `StatusChanged`. The handler marshals `DsuServerStatus` and `IsDsuServerRunning` onto the dispatcher.
4. Reads `Dashboard.DsuMotionServerPort`. Clamps out-of-range values (below 1024 or above 65535) to the default 26760.
5. On `Start(port)` success, assigns `_inputManager.DsuServer = _dsuServer`. On failure, records whether the port was in use, which port and when, disposes the server and nulls the field.

A port another program held is tried again: `RetryDsuServerOnPortInUse`, on the dashboard tick, calls `StartDsuServerIfEnabled` once `PortInUseRetryMs` (3000 ms) has passed since the failed start, so closing the other server brings this one up while the switch is on and the engine runs. The status handler also sets `IsDsuServerRunning`, which the Motion Server page's status flame shows.

`InputService.StopDsuServer()` nulls `_inputManager.DsuServer` first, then disposes the server and nulls `_dsuServer`. A dispatcher callback settles `IsDsuServerRunning` to false after the `Dispose` path's own "Stopped" status has fired.

The `DsuMotionServerPort` and `EnableDsuMotionServer` values persist per-app profile. A profile restore reapplies the port only when it falls in [1024, 65535]. Changing the port while the server is enabled stops and restarts the server so the new port takes effect.

---

## Public API

### BroadcastMotion()

```csharp
public void BroadcastMotion(int slot, MotionSnapshot snapshot, bool connected)
```

Called from the InputManager polling thread once per pass of the poll loop, 1000 passes a second by default and 60 to 10000 under the Settings page's Polling Rate. Primary data path. While the engine idles (a 20 Hz loop) or stays suspended because PadForge lost focus with background polling off (a 10 Hz loop), the same thread keeps calling it with a zeroed snapshot and a fresh timestamp, so subscribers receive neutral packets.

1. Returns immediately if not running, socket is null, or slot is out of range [0, MaxSlots).
2. When `connected` is false, replaces the snapshot with an empty one that keeps only `TimestampUs`. Then updates `_slotConnected[slot]` and `_slotHasMotion[slot]`. These writes stay unconditional because they feed the controller-info replies a client reads before it subscribes.
3. Returns if `_subCount == 0`. A volatile int read, no lock taken.
4. Returns if `_anyAllSlotSubs` is false and this slot's bit is clear in `_slotSubMask` (`Volatile.Read`). With one client subscribed to one slot, the other slots' calls stop here instead of taking the lock.
5. Calls `GetSubscribers(slot)`. Returns if the result is empty.
6. While the poll loop runs above 1000 passes a second (`EveryPassFrameGate.Engaged`), asks the slot's gate whether the frame is due. A frame whose motion or connected state differs from the last one let out (`FrameContent.Same` compares every field but the timestamp) goes out on the pass that made it. An unchanged frame waits until `EveryPassFrameGate.Spacing` (0.75 ms) after the last one, which keeps a still pad near 1000 frames a second. At 1000 passes a second or fewer every frame goes out.
7. Builds the pad data packet via `BuildPadDataPacket(slot, snapshot, connected)`, which reuses the `_padPacketScratch` buffer.
8. Sends the packet to each subscriber via `_socket.SendTo()`. Exceptions caught silently (client may be gone).

**Performance**: with no subscribers, the method returns after a volatile int read. No lock, no dictionary access, no allocation. When sending, the packet buffer and the `GetSubscribers` collections are reused scratch, so the steady state allocates nothing either.

### Snapshot Source

`InputManager.UpdateMotionSnapshots()` fills two arrays each poll cycle: `MotionSnapshots[padIndex]` for the virtual controller's own motion report, and `DsuMotionSnapshots[padIndex]` for slots 0–3. `BroadcastDsuMotion()` runs after Step 4b and the motion stage (`ApplyMotionRows`) and fans `DsuMotionSnapshots` out to `BroadcastMotion()`, with `connected` taken from `IsSlotActive(padIndex)`: the slot is created, enabled, and holds an online assigned device. The slot's motion rows decide what DSU carries:

- **Motion rows**: `MappingSetMigrator.EnsureMotionRows` creates the `MotionGyro` / `MotionAccel` mapping rows for PlayStation (slot type 1) and Nintendo (slot type 5), and for one more case its `motionCapableProfile` argument admits: an Extended slot running a Valve profile or the SInput profile (#584), whose native frame carries an IMU. `SettingsService.EnsureMotionRowsForAllSlots` sets that argument from `NintendoPreviewMap.UsesValveRoles(ProfileId)` on an Extended slot. When either row exists, DSU gets the same reconciled result as `MotionSnapshots`, even when a row is empty or its sources are offline. Several sources on one row combine through the row's combine mode (`MaxAbs` by default, or `Sum`, `Average`, or `Custom`), after each source's own calibration, grip, and optional tuning.
- **Motion Pitch, Yaw and Roll rows** (#475): while one of them holds an input on a slot that carries motion, `UpdateMotionSnapshots` publishes nothing for the slot and `ApplyMotionRows` publishes the composed frame to both arrays, so DSU gets the same frame as `MotionSnapshots` with no fallback to every assigned sensor. See [Input Pipeline](input-pipeline.md#motion-pitch-yaw-and-roll).
- **No motion rows**: every other slot type (Xbox, Keyboard + Mouse, MIDI, VR, and other Extended slots), and a motion-capable slot whose rows were removed, still broadcasts. `ReconcileAssignedMotion` reads every enabled, online device assigned to the slot and combines their readings axis by axis with the default `MaxAbs` combine. A device without the primary sensor contributes its aux sensor instead. `MotionSnapshots` stays empty for such a slot, so the virtual controller's own report carries no motion.
- **Row source**: the row's source descriptor picks the sensor stream. `Motion Gyro` and `Motion Accel` read the body IMU. The aux variants `Motion Gyro L` (#252) and `Motion Accel L` (#199) read the left half of a combined Joy-Con pair instead, and for accel also a Nunchuk. In the mapping grid the gyro variant displays as "Left Joy-Con Motion Gyro". The accel variant resolves per device: "Nunchuk Accelerometer", "Left Joy-Con Accelerometer", or "Aux Motion Accelerometer".

---

## Packet Format

### Header (16 bytes, all messages)

All packets share this header:

```
Byte offset  Size  Field              Notes
[0..3]       4     Magic              "DSUS" (server to client) or "DSUC" (client to server)
[4..5]       2     Protocol version   Little-endian uint16, value 1001
[6..7]       2     Payload length     Little-endian uint16, excludes header (16 bytes)
[8..11]      4     CRC32              Little-endian uint32, zeroed before computation
[12..15]     4     ID                 Server ID (server to client) or Client ID (client to server)
```

```csharp
private void WriteHeader(byte[] packet, int payloadLength, uint msgType)
```

Writes the 16-byte header with `"DSUS"` magic, protocol version, payload length, and server ID. CRC32 field left zeroed (filled later by `FinalizeCrc`). Also writes the message type at the start of the payload (offset `HeaderSize`).

### Message Types

#### Version Request (Client to Server, type 0x100000)

No additional payload beyond the message type.

```
Byte offset  Size  Field
[0..15]      16    Header (magic="DSUC", CRC, clientId)
[16..19]     4     Message type: 0x100000
```

Total packet: 20 bytes. Payload length: 4 bytes.

#### Version Response (Server to Client, type 0x100000)

```
Byte offset  Size  Field
[0..15]      16    Header (magic="DSUS", CRC, serverId)
[16..19]     4     Message type: 0x100000
[20..21]     2     Protocol version: 1001
[22..23]     2     Padding (zero)
```

Total packet: 24 bytes. Payload length: 8 bytes.

#### Controller Info Request (Client to Server, type 0x100001)

```
Byte offset  Size  Field
[0..15]      16    Header
[16..19]     4     Message type: 0x100001
[20..23]     4     Number of ports requested (int32 LE)
[24..N]      N     Slot indices (one byte each)
```

Validated: the declared frame must hold at least 24 bytes, `numPorts` must be in [0, MaxSlots], and the frame must contain enough bytes for all slot indices. Each valid slot (0–3) triggers a `SendControllerInfo()` response.

#### Controller Info Response (Server to Client, type 0x100001)

One response per requested slot.

```
Byte offset  Size  Field              Value
[0..15]      16    Header             magic="DSUS"
[16..19]     4     Message type       0x100001
[20]         1     Slot number        0–3
[21]         1     Slot state         0=not connected, 2=connected
[22]         1     Device model       0=N/A, 2=full gyro
[23]         1     Connection type    0=N/A
[24..29]     6     MAC address        00:00:00:00:00:{slot}
[30]         1     Battery status     0x05 (charged)
[31]         1     Padding            0x00
```

Total packet: 32 bytes. Payload length: 16 bytes.

**MAC address**: Fake but unique per slot. Last byte is the slot number (0–3). All others are 0x00.

**Device model**: 2 (full gyro) when `_slotHasMotion[slot]` is true, 0 otherwise.

#### Pad Data Request / Subscription (Client to Server, type 0x100002)

```
Byte offset  Size  Field
[0..15]      16    Header
[16..19]     4     Message type: 0x100002
[20]         1     Flags (subscription mode)
[21]         1     Slot number
[22..27]     6     MAC address
```

Validated: the declared frame must be at least `HeaderSize + 12` (28) bytes.

**Subscription flags:**

| Flag Value | Behavior |
|---|---|
| `0x00` | Subscribe to ALL pads (stored in `_allSlotSubscriptions`) |
| `0x01` | Subscribe to specific slot by ID (stored in `_subscriptions[(endpoint, slot)]`). A slot byte of 4 or more registers nothing |
| `0x02` | Subscribe by MAC. The server advertises five zero bytes followed by the slot number, so a MAC in that form with a slot below 4 subscribes to that one slot in `_subscriptions`. Any other MAC registers nothing |
| `0x03` | Both `0x01` and `0x02`: the slot byte and the MAC each add their own per-slot subscription |

#### Pad Data Response (Server to Client, type 0x100002)

The largest message type. Contains controller info, button state, analog inputs, touch data, and motion data. PadForge is a **motion-only server**. Buttons, sticks, D-pad, and touch are zeroed (sticks centered at 128).

```
Byte offset  Size  Field                    Value / Notes
─────────── ───── ──────────────────────── ─────────────────────────────────
[0..15]      16    Header                   magic="DSUS"
[16..19]     4     Message type             0x100002
[20]         1     Slot number              0–3
[21]         1     Slot state               0=disconnected, 2=connected
[22]         1     Device model             0=N/A, 2=full gyro
[23]         1     Connection type          0=N/A
[24..29]     6     MAC address              00:00:00:00:00:{slot}
[30]         1     Battery status           0x05 (charged)
[31]         1     Connected flag           1=connected, 0=disconnected
[32..35]     4     Packet counter           uint32 LE, incremented per packet
[36]         1     Buttons bitmask 1        0x00 (zeroed, motion-only)
[37]         1     Buttons bitmask 2        0x00 (zeroed)
[38]         1     Home button              0x00 (zeroed)
[39]         1     Touch button             0x00 (zeroed)
[40]         1     Left stick X             128 (centered)
[41]         1     Left stick Y             128 (centered)
[42]         1     Right stick X            128 (centered)
[43]         1     Right stick Y            128 (centered)
[44..47]     4     Analog D-Pad             0x00 (L, D, R, U)
[48..55]     8     Analog buttons           0x00 (8 bytes)
[56..61]     6     Touch 1 data             0x00 (active, id, x16, y16)
[62..67]     6     Touch 2 data             0x00
[68..75]     8     Motion timestamp         int64 LE, microseconds
[76..79]     4     Accel X                  float LE (g-force)
[80..83]     4     Accel Y                  float LE
[84..87]     4     Accel Z                  float LE
[88..91]     4     Gyro Pitch               float LE (deg/s)
[92..95]     4     Gyro Yaw                 float LE
[96..99]     4     Gyro Roll                float LE
```

Total packet: 100 bytes (16 header + 84 payload).
Payload: 4 bytes message type + 80 bytes data.

**Code offset mapping**: In `BuildPadDataPacket`, `o = HeaderSize + 4` (= 20) is the base offset after the message type. Code comments use relative offsets (`[+0]` slot, `[+48]` timestamp, `[+56]` accelX). Absolute byte offset = `20 + relative`. Payload offset = `4 + relative`.

| Field | Code relative (`o+N`) | Absolute byte | Payload offset |
|---|---|---|---|
| Slot | `o + 0` | 20 | +4 |
| Packet counter | `o + 12` | 32 | +16 |
| Left stick X | `o + 20` | 40 | +24 |
| Motion timestamp | `o + 48` | 68 | +52 |
| Accel X | `o + 56` | 76 | +60 |
| Accel Y | `o + 60` | 80 | +64 |
| Accel Z | `o + 64` | 84 | +68 |
| Gyro Pitch | `o + 68` | 88 | +72 |
| Gyro Yaw | `o + 72` | 92 | +76 |
| Gyro Roll | `o + 76` | 96 | +80 |

**Motion timestamp**: `Int64` (8 bytes) at `o + 48` (absolute bytes 68–75). Microsecond timestamp per the cemuhook spec.

**Float encoding**: Accelerometer and gyroscope values are IEEE 754 single-precision floats, little-endian, via `BinaryPrimitives.WriteSingleLittleEndian`.

---

## Subscription Management

```csharp
private List<EndPoint> GetSubscribers(int slot)
```

Returns endpoints subscribed to the given slot. Called from `BroadcastMotion()` on the polling thread, its single caller by contract. The lock-free early-outs in `BroadcastMotion` mean it only runs when at least one subscription plausibly covers the slot.

### Data Structures

Two subscription dictionaries, both protected by `lock(_subscriptions)`:

| Dictionary | Key | Value | Populated By |
|---|---|---|---|
| `_subscriptions` | `(EndPoint, slotIndex)` | `Stopwatch.GetTimestamp()` | Pad data request with `flags & 0x01`, or `flags & 0x02` with a MAC that names a slot |
| `_allSlotSubscriptions` | `EndPoint` | `Stopwatch.GetTimestamp()` | Pad data request with `flags == 0` |

### Subscriber Resolution Algorithm

1. Clear and reuse the poll-thread scratch collections: `_subScratch` (result list) and `_subSeenScratch` (dedup set). No per-call allocation.
2. Compute `timeoutTicks` from `Stopwatch.Frequency * ClientTimeoutMs / 1000` (5 s in high-resolution ticks).
3. Acquire `lock(_subscriptions)`.
4. **Per-slot subscribers**: iterate `_subscriptions` for entries matching the requested slot. Expired entries go to a removal list. Active ones go to the result list and the seen set.
5. **All-slot subscribers**: iterate `_allSlotSubscriptions`. Expired entries go to a removal list. Active ones go to the result if not already in the seen set (prevents duplicates).
6. **Prune expired**: remove all expired entries from both dictionaries. If anything was pruned, call `RecountSubscribers()` so `_subCount` and the slot mask stay exact.
7. Release lock and return the scratch list.

**Returned-list contract**: the result is the reused `_subScratch` instance. It is valid only until the next `GetSubscribers` call. `BroadcastMotion` finishes its `SendTo` loop before calling again, so the reuse is safe under the single-caller contract.

### Expiration

Subscriptions expire after `ClientTimeoutMs` (5000 ms). Clients must re-send pad data requests to stay subscribed. Expired entries are pruned lazily during `GetSubscribers()`. No background cleanup thread.

Timestamps use `Stopwatch.GetTimestamp()` (high-resolution performance counter) for sub-millisecond precision.

---

## CRC32

### Implementation

```csharp
private static readonly uint[] Crc32Table = GenerateCrc32Table();

private static uint[] GenerateCrc32Table()
{
    var table = new uint[256];
    for (uint i = 0; i < 256; i++)
    {
        uint entry = i;
        for (int j = 0; j < 8; j++)
            entry = (entry & 1) != 0 ? (entry >> 1) ^ 0xEDB88320 : entry >> 1;
        table[i] = entry;
    }
    return table;
}
```

Standard CRC32 with reflected polynomial `0xEDB88320` (bit-reversed `0x04C11DB7`). The 256-entry lookup table is generated once at static initialization.

### ComputeCrc32()

```csharp
private static uint ComputeCrc32(byte[] data, int length)
{
    uint crc = 0xFFFFFFFF;
    for (int i = 0; i < length; i++)
        crc = (crc >> 8) ^ Crc32Table[(crc ^ data[i]) & 0xFF];
    return crc ^ 0xFFFFFFFF;
}
```

Standard table-driven CRC32: init `0xFFFFFFFF`, final XOR `0xFFFFFFFF`. Processes `length` bytes (not the full array).

### FinalizeCrc()

```csharp
private static void FinalizeCrc(byte[] packet)
```

**Outgoing**: zero `packet[8..11]`, compute CRC over the entire packet, write result back to `packet[8..11]`.

**Incoming** (in `ProcessPacket`): read CRC from `data[8..11]`, zero those bytes, compute CRC over `HeaderSize + payloadLength` bytes, reject on mismatch.

---

## Receive Loop

```csharp
private void ReceiveLoop()
```

Background thread (`IsBackground = true`). Loops `ReceiveFrom()` with a 1024-byte buffer until `_running` is false.

### Packet Validation Pipeline

Each received packet passes five validation checks before dispatch. Stage 1 runs in `ReceiveLoop`, before `ProcessPacket` is called. Stages 2 through 5 run in `ProcessPacket`, which does not repeat the minimum-size check. Its first action reads `data[0..3]` for the magic bytes.

| Stage | Location | Check | Reject Condition |
|---|---|---|---|
| 1 | `ReceiveLoop` | Minimum size | `received < HeaderSize + 4` (20 bytes). Packet dropped via `continue`, `ProcessPacket` not called |
| 2 | `ProcessPacket` | Magic bytes | Not `"DSUC"` (bytes `D`, `S`, `U`, `C`) |
| 3 | `ProcessPacket` | Protocol version | `version > ProtocolVersion` (1001) |
| 4 | `ProcessPacket` | Payload length | `payloadLength < 4` (shorter than the message type), or `HeaderSize + payloadLength > received` |
| 5 | `ProcessPacket` | CRC32 | Computed CRC does not match received CRC |

After validation, dispatches based on message type. The handlers get `frameLength = HeaderSize + payloadLength`, not the datagram length, so bytes past the declared frame sit outside the CRC and never reach a handler:

| Message Type | Handler |
|---|---|
| `0x100000` | `HandleVersionRequest(sender)` |
| `0x100001` | `HandleControllerInfoRequest(data, frameLength, sender)` |
| `0x100002` | `HandlePadDataRequest(data, frameLength, sender)` |

### Exception Handling

| Exception | When | Action |
|---|---|---|
| `SocketException` when `!_running` | Socket closed during shutdown | `break` (exit loop) |
| `ObjectDisposedException` | Socket object disposed | `break` (exit loop) |
| Any other exception | Malformed packet, transient error | Silently caught, continue loop |

---

## Threading Model

```mermaid
graph LR
    subgraph "Receive Thread"
        RT["ReceiveLoop()<br/>(background thread)"]
        RT --> PV["ProcessPacket<br/>Validate + dispatch"]
        PV --> HV["HandleVersionRequest"]
        PV --> HC["HandleControllerInfoRequest"]
        PV --> HP["HandlePadDataRequest<br/>(updates subscriptions)"]
    end

    subgraph "Polling Thread (InputManager)"
        PT["poll loop, 1000 Hz by default"]
        PT --> BM["BroadcastMotion()"]
        BM --> GS["GetSubscribers()"]
        GS --> BP["BuildPadDataPacket()"]
        BP --> ST["socket.SendTo()"]
    end

    HP -.->|"lock(_subscriptions)"| SUB["_subscriptions<br/>_allSlotSubscriptions"]
    GS -.->|"lock(_subscriptions)"| SUB
```

| Aspect | Mechanism |
|---|---|
| `_subscriptions` dictionary | Protected by `lock(_subscriptions)`. Both read (GetSubscribers) and write (HandlePadDataRequest) acquire the same lock |
| `_subCount`, `_slotSubMask`, `_anyAllSlotSubs` | Written only by `RecountSubscribers()` under `lock(_subscriptions)` (from either thread). Read lock-free by BroadcastMotion via `volatile` fields and `Volatile.Read` |
| `_padPacketScratch`, `_subScratch`, `_subSeenScratch` | Polling thread only (BroadcastMotion call chain). No lock needed |
| `_running` flag | `volatile bool`. No lock needed, provides happens-before ordering |
| `_slotConnected`, `_slotHasMotion` | Written by polling thread (BroadcastMotion), read by receive thread (SendControllerInfo). No lock. Benign race (stale value at worst) |
| `_packetCounters` | Incremented only in BroadcastMotion's packet build (single caller per slot) and zeroed by `Stop()`. No lock. |

---

## Slot Limits

The DSU protocol supports 4 slots (0–3). PadForge supports up to 16 virtual controller slots (`InputManager.MaxPads = 16`), but only slots 0–3 participate in DSU broadcasts. `InputManager.BroadcastDsuMotion()` loops over `DsuMotionSnapshots`, which holds `DsuMotionServer.MaxSlots` (4) entries, and calls `BroadcastMotion(padIndex, ...)` once per entry. Slots 4–15 never reach the server. Its `slot >= MaxSlots` guard stays as a backstop.

---

## Polling Optimization

`BroadcastMotion()` runs once per slot on every pass of the poll loop. Overhead shrinks in tiers, cheapest check first:

1. **Guard clause**: returns immediately on `!_running`, null socket, or out-of-range slot (no lock).
2. **Subscriber-count early-out**: `_subCount == 0` returns after a volatile int read, before any lock. `RecountSubscribers()` keeps the mirror exact at every subscription mutation.
3. **Slot-mask early-out**: no all-slot subscribers plus a clear bit for this slot in `_slotSubMask` returns on a volatile mask read. With one client subscribed to one slot, the other slots skip the lock and the dictionary walk entirely.
4. **Scratch reuse**: `GetSubscribers` fills reused collections and `BuildPadDataPacket` reuses the single `_padPacketScratch` buffer (`Array.Clear` per call, every byte rewritten). Even the sending steady state allocates nothing.
5. **Lazy expiration**: expired subscriptions pruned during `GetSubscribers()`, not via a separate timer.
6. **Frame spacing above 1000 Hz**: with a subscriber and the poll loop above 1000 passes a second, an unchanged frame waits for `EveryPassFrameGate.Spacing`, so a 10000 Hz loop does not send ten datagrams a millisecond to each client.

At any polling rate with 4 active slots and no subscribers: zero lock acquisitions, zero dictionary lookups, zero allocation. Each call costs one volatile int read.

---

## DsuDiag Tool

**Location:** `tools/DsuDiag/`

Standalone DSU client that displays received motion data per slot in real time. Used for debugging axis mapping and verifying protocol compliance.

1. Turn on the motion server in PadForge under Extras > Motion Server (default port 26760).
2. Run `DsuDiag.exe`. Connects to `localhost:26760`.
3. Sends a version request, then subscribes with `flags = 0` (all pads) and prints accelerometer/gyroscope values to the console. Pass a slot number as the single argument to filter the display to one slot. `DsuDiag verdict [slot] [seconds]` instead reads the hold from the accelerometer while the controller sits still, then records one rotation (5 s by default) and reports the peak rate and integrated angle per gyro axis. Targets `net8.0`.

---

## See Also

- [Architecture Overview](architecture-overview.md): DSU receive thread, threading model
- [Services Layer](services-layer.md): `InputService` manages `DsuMotionServer` lifecycle (start/stop/port)
- [Input Pipeline](input-pipeline.md): `UpdateMotionSnapshots()` called after Step 2, and `ApplyMotionRows()` and `BroadcastDsuMotion()` after Step 4b
- [Engine Library](engine-library.md): `SdlDeviceWrapper` gyro/accel sensor reading (`MotionSnapshot` itself lives in `PadForge.App/Services`, documented above)
- [SDL3 Integration](sdl3-integration.md): `SDL_GetGamepadSensorData` for gyro and accelerometer
- [Build and Publish](build-and-publish.md): `DsuDiag` diagnostic tool in `tools/`

---

*Last updated for PadForge 6.1.0.*
