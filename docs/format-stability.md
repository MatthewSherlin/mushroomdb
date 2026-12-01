# Format stability promise

**Effective from v0.2.0.** From 0.11.0 this document is one part of the wider
[compatibility and stability](site/compatibility.md) policy.

mushroomdb takes forward compatibility of your on-disk data seriously. This
document is the binding contract for how the snapshot and WAL formats evolve.

---

## Current formats

### Snapshot (`snapshot.bin`)

| Field | Offset | Value |
|-------|--------|-------|
| Magic | 0–3 | `GDB1` |
| Version | 4–5 | little-endian `u16` |
| Payload | 6+ | version-specific |

| Version | Description |
|---------|-------------|
| V5 | Uncompressed bincode payload with CRC32 header |
| V6 | zstd-compressed V5 payload |
| V7 | zstd(CRC32 + packed CSR topology + packed columnar properties + bincode meta) |
| V8 | mmap-able zero-copy rkyv sections; every string column carries a full copy of the string table |
| V9 (default) | V8's container with one shared string table (section 12); every string column's own table is empty |
| V10 | V9's container, byte for byte. Written only by a store that has called `enable_multiplicity()`; it declares that the store's WAL may carry discriminant 23 |
| V11 (0.10+) | V9's container plus section 18, with the five 0.10 value types allowed in section 1. Written only by a store that has stored a `Date`, `LocalDateTime`, `DateTime`, `Duration` or `Binary` value, or declared a unique constraint or a range index; it declares that the store's WAL may carry those values and discriminants 24–27. Sticky: see *V11 is opt-in and sticky* below |

The current encoder writes **V9** for every store, **V10** only for a store
that has opted in to insert-count multiplicity, and **V11** only for a store
that has opted in to a 0.10 feature (a V11 store that also counts multiplicity
stays V11). The decoder supports V5 through V11. V5–V8 stores are
**automatically migrated** to V9 on `GraphDb::open` (see Automatic migration
below); a V10 or V11 store is already current and is never rewritten down.

V8, V9, V10 and V11 are the *same container* (same magic, header page,
directory entries and per-section CRC), and all four decode through
`MappedBase`. The version still moves each time, because each step is not
backward-safe:

- A V8 reader opening a V9 snapshot would find every string column's own table
  empty and silently drop every string property. It refuses with
  `snapshot: unsupported version 9` instead.
- A pre-v0.6.10 reader opening a V10 store would meet WAL discriminant 23 and
  truncate the WAL at it (see *Discriminant 23 is opt-in* below). It refuses
  with `snapshot: unsupported version 10` instead, and never opens the WAL.
- A 0.9.x reader opening a V11 store would meet a WAL frame it cannot decode
  (a 0.10 value (bincode tags 6–10) or a constraint or range-index declaration
  (discriminants 24–27)) and truncate the WAL at it. It refuses with
  `snapshot: unsupported version 11` instead, and never opens the WAL.

V10 adds no section, no field and no byte of data. V11 adds section 18 and
lets section 1 hold the 0.10 value types (see the section table). Which version
a snapshot is written at is decided in one place,
`snapshot::version_for(StoreFeatures)`.

A snapshot version this binary does not know is refused with `snapshot:
unsupported version N`; for a version above 11, 0.10 adds `— this store was
written by a newer mushroomdb than this binary. To read it, upgrade your
binary. Downgrade is not supported: see docs/format-stability.md.`

#### V9 / V10 / V11 wire description

```text
[0..4]         magic "GDB1"
[4..6]         VERSION = 9, 10 on a multiplicity-enabled store, or 11 on a
               store that has opted in to a 0.10 feature (u16 LE); V8 wrote 8
               into the same container
[6..8]         section_count (u16 LE) — 14 since 0.7.2; one more for a snapshot that kept its WAL, one more when the store declares a full-text pair, one more (0.9.2+) when its state has had the lost-provenance repair, one more (0.10+) when the state has a rule-derived edge, and one more (V11 only) for the declarations; 13 before
[8..8+16*N]    section directory: N × { id:u8, _pad:[u8;3], offset:u32, len:u32, crc32:u32 }
[8+16*N..+4]   whole-header CRC32 (covers bytes [0..8+16*N])
[..4096]       zero-pad to complete the 4 KB header page
[4096..]       section payloads at 8-byte-aligned offsets; last section is NOT padded
```

Section ids (fixed):

| ID | Name | Encoding |
|----|------|----------|
| 0  | TOPOLOGY   | rkyv `CsrData` (zero-copy archived CSR) |
| 1  | COLUMNS    | rkyv `ColumnsData` (zero-copy archived column store). In V11 a column of `Date`, `LocalDateTime`, `DateTime`, `Duration` or `Binary` values (or a mixed column holding one) is written in the existing `Mixed` shape, a bincode `HashMap<u32, Value>` whose values use bincode tags 6–10; the archived layout does not change. Any other version refuses to write one |
| 2  | IDS        | rkyv `IdMapData` (zero-copy archived id map) |
| 3  | SYMS       | rkyv `InternerData` (zero-copy archived symbol interner) |
| 4  | META       | bincode `V8Meta` (labels, edge_props, rule_defs, provenance, …) |
| 5  | EDGE_PROPS | rkyv `EdgePropsData` (per-edge property blobs, sorted by (etype,src,dst)) |
| 6  | HNSW       | rkyv `HnswSectionData` (HNSW graph blobs per rule name) |
| 7  | PROVENANCE | rkyv `ProvenanceSectionData` (rule-derived edge provenance) |
| 8  | RULES_META | rkyv `RulesMetaData` (rule definitions, trip flags, fire counts) |
| 9  | VIEWS      | rkyv `ViewsSectionData` (view definition bincode blobs) |
| 10 | IVF_STATE  | bincode `BTreeMap<String, PerRuleIvfState>` (IVF centroid + cluster state per approximate rule) |
| 11 | LAST_CHANGE | bincode `HashMap<u32, u64>` (per-node-id → last-commit-seq; used for CAS precondition checks) |
| 12 | STRINGS    | rkyv `StringTableData`: the one table every `ColumnData::Str` in section 1 indexes (V9+; absent in V5–V8, where each column carries its own copy) |
| 13 | FULLTEXT   | the full-text index's own blob: magic `MFTS`, a version, LEB128 varints, a trailing CRC32. Optional: written only when a full-text pair is declared (0.8+). A snapshot without it, and a reader that does not know the id, rebuild the index at open. The blob's version changes with the tokenizer or the layout, without a container change |
| 14 | WAL_MARK   | 20 bytes: magic `MWAL`, the length of WAL the snapshot holds (u64 LE), a CRC32 of all of it, a CRC32 of the 16 bytes before. Optional: written only by a snapshot that keeps its WAL (0.7.2+). With it, an open counts the frames the snapshot holds and applies only the declarations among them. A snapshot without it, and a reader that does not know the id, replay the whole WAL over the snapshot. A mark that does not read back is ignored the same way at open, though `verify` reports its section as failed |
| 15 | EDGES_SWEPT | 4 bytes, `MSWP`. Written by every snapshot from 0.7.2 on. It says the writer removes a deleted node's edges from the snapshot it was working over, so the topology holds no edge to or from a retired id. An open of a snapshot without it (one 0.7.1 or earlier wrote) looks for such edges and drops them (ledger row 95) |
| 16 | PROV_RECONCILED | 4 bytes, `MREC`. Optional (0.9.2+). It says the state the snapshot holds has had the lost-provenance repair of ledger rows 111 and 113: no rule counts an edge the graph does not hold, and no top-k source is short of an edge 0.8.0 took from it. Written only by a writer that ran the repair, opened a snapshot that says so, or opened none. An open of a snapshot with it skips the repair, which on such a state changes nothing; an open of one without it (or a reader that does not know the id) runs the repair at the first write (ledger row 116) |
| 17 | DERIVED_BITS | Magic `MDRV`, then one bit per `u32` of the TOPOLOGY section (bit `i` is bit `i % 8` of byte `i / 8` after the magic). Bit `i` is set when the four bytes at offset `4 * i` of the TOPOLOGY section are a neighbour entry (in an out-row or in an in-row) of an edge some rule owns. Optional (0.10+): written by a snapshot whose state has at least one such edge, left out otherwise. With it, a reader answers whether a base edge is rule-derived from the bit at that edge's own entry, with no search and nothing built at open or first read. A snapshot without it (one an earlier version wrote, or one with no derived edge) is read by building the answer from PROVENANCE at the first read that needs it. A reader that does not know the id ignores it; a 0.9.x writer snapshotting such a store leaves it out, so it never goes stale beside the topology it indexes. Unlike the other large sections it is validated eagerly, once per base on first use: the magic, the length (the magic plus one bit per `u32` of the topology section) and the CRC32 against its directory entry. On any mismatch the reader warns once and answers from PROVENANCE instead, so it never returns a wrong answer from damaged bits, and `verify` reports the mismatch |
| 18 | DECLARATIONS | Magic `MDCL`, a `u16` LE section version (2 in 0.10), then the fields of `SnapshotDeclarations` one after another in bincode: `multiplicity: bool`, `constraints: Vec<UniqueConstraint { name, label, field }>` (version 1), then `indexes: Vec<(label, field)>` and `range_indexes: Vec<(name, label, field)>` (version 2). V11 only: every V11 snapshot writes it and no other version does, so a store that never opted in writes what 0.9.x writes. The open applies these declarations at the point of the WAL the snapshot was taken at (after the frames a keep-WAL snapshot holds, before the first one it does not) and takes `multiplicity` as the V10 stamp's fact (a V11 store cannot say it with its version). So a snapshot whose WAL was archived away before its baseline WAL was written still carries the store's constraints, indexes and opt-in. **Adding a field:** append it, with a default that means "not declared", and bump the version; a reader decodes the fields it knows in order, reads a field the payload ends before as its default (an older writer), and ignores bytes after the last field it knows (a newer writer). Any other change needs a new section id. Small: its CRC32 is checked on every read, and a section that fails it, has no magic or version, or whose fields do not decode, refuses the open rather than drop a constraint. A reader that does not know the id is a reader that refuses V11 already |

Resolution rule for string columns, in one sentence: **if the shared table is
present it is the table; otherwise the column's own `strings` is.** That is what
keeps a pre-V9 snapshot, whose directory has no section 12, readable unchanged.

CRC coverage: each section payload `[offset..offset+len]` is covered by its directory `crc32`.
Alignment padding bytes between sections are written as zeros and are NOT covered by any CRC.
The last section has no trailing pad so the file ends at exactly the last payload byte.

#### Section-CRC hot-path deferral and trust model (v0.2.0+)

Small sections (IDS=2, SYMS=3, META=4, RULES_META=8, VIEWS=9) validate their CRC32
on first access.

Large sections (TOPOLOGY=0, COLUMNS=1, EDGE_PROPS=5, HNSW=6, PROVENANCE=7,
IVF_STATE=10, STRINGS=12, FULLTEXT=13, WAL_MARK=14, EDGES_SWEPT=15, PROV_RECONCILED=16) **skip** the per-touch CRC on the normal query path (DERIVED_BITS=17 is also large but is the exception: it is validated eagerly, once per base, as its row in the table above says; DECLARATIONS=18 is small and checks its own CRC on every read). A full-section
hash of hundreds of MiB costs 50–200 ms per section. Section bounds are validated
at open time; rkyv archived data on the hot path uses `access_unchecked` (O(1)
root-pointer lookup, no pointer-walk). This is sound for encoder-produced
uncorrupted data, but a bit-flip on a relative-pointer field causes
`ArchivedVec::as_slice` to resolve an out-of-bounds address before any length
check (genuine UB, not a panic). Within-payload corruption that does not affect
relative pointers yields wrong query results rather than a safety violation.
Mitigated by `mushroomdb verify` (full-section CRC32 audit on demand) and
planned Miri/ASAN CI coverage. The `snapshot::decode` path (used during
migration and offline decode) retains validated `rkyv::access` for full
hostile-byte safety.

To audit large-section integrity explicitly:

```
mushroomdb verify <db-dir>
```

Reads every section, computes CRC32, and reports any mismatch. Exits 2 on the
first corrupt section, 0 if all sections are intact. Measured at 0.26 s on
a 1.8 GiB V8 snapshot of 11 sections; the format has 14 now, one more for a snapshot that kept its WAL and one more with a full-text index. Run this after any external modification of
the snapshot file, or periodically as a sanity check on storage hardware.

### WAL (`wal.bin`)

WAL record discriminants 0–27 are append-only: once assigned, a discriminant
is never reused for a different record shape. New record types receive the next
available discriminant.

#### Discriminant 23 is opt-in, and taking it moves the store to V10

`SetEdgeCount` (23) carries insert-count multiplicity. It is written **only**
on a store that has called `enable_multiplicity()`. A store that never calls it
contains no discriminant-23 record, keeps writing V9 snapshots, and stays
readable by every release from v0.6.0 on (indefinitely, not just until its next
snapshot). That is the property the whole design rests on.

Opting in cannot be undone, and there is no call that undoes it. Unlike an
unreadable index blob (which degrades, because the reader falls back to a
correct exhaustive scan), an unreadable WAL record cannot degrade: the reader
cannot know what the record would have changed.

Left to itself, an older reader would do something worse than refusing.
`decode_all` treats any frame it cannot deserialise as a corrupt tail and
returns the valid prefix, so a pre-v0.6.10 binary replaying such a WAL would
stop at the first discriminant-23 frame, lose every commit after it, and (with
`repair_wal`, which is on by default) **write that truncation back to disk**.
Silent data loss, persisted, at exactly the moment an operator is reaching for a
downgrade.

**The snapshot version is what prevents it.** mushroomdb's two formats fail in
opposite directions: an unknown snapshot version is refused by name, an unknown
WAL discriminant is not. The snapshot is read *before* the WAL, so opting in
puts the loud failure in front of the silent one:

- `enable_multiplicity()` writes a **V10 snapshot first**, in the same call,
  before it appends the discriminant-23 declaration. The store is therefore
  never in a state where the record is on disk without the V10 stamp that
  guards it, not even across a crash.
- Every later snapshot the store takes is V10 too, for as long as multiplicity
  is enabled.
- A pre-v0.6.10 binary opening that store stops at
  `snapshot: unsupported version 10` and **leaves the WAL byte-identical**.

So the downgrade path after opting in is a clean, named refusal rather than lost
commits. It is still one-way: an older binary cannot read the store, and no call
puts it back. Opt in when you want the feature, not by default.

##### `enable_multiplicity()` is not atomic, and `Err` does not undo it

The ordering above is the property the design rests on. Atomicity is not, and
the call does not have it. A failed `enable_multiplicity()` reports `Err` and
leaves that handle reporting `is_multiplicity_enabled() == false`, but the store
can still be opted in (immediately, or from its next open):

- The declaration is appended to `wal.bin` and *then* fsynced. A failed barrier
  leaves the record on disk; the next open replays it and the store is opted in.
- If the declaration never landed but the V10 snapshot did, and the store
  already had a WAL archive, the open-time recovery for a WAL renamed away
  mid-archive treats a V10 stamp beside an archive as an interrupted opt-in and
  opts the store in.

Neither costs a reader anything, and that is the point: the V10 stamp is written
first, so every reachable intermediate state is one an older binary refuses by
name. The failure direction spends a refusal, never a commit. What it does mean
is that **`Err` from this call means "outcome unknown", not "nothing happened"**.
Reopen the store and ask `is_multiplicity_enabled()`.

One case does leave the store opted out: a failure with no archive present and
no record written. A stray V10 snapshot remains, and that store's next snapshot
rewrites it at V9.

#### V11 is opt-in and sticky

The 0.10 value types (`Date`, `LocalDateTime`, `DateTime`, `Duration`,
`Binary`: bincode tags 6–10) and the 0.10 declarations (`CreateConstraint` 24,
`DropConstraint` 25, `EnableRangeIndex` 26, `DisableRangeIndex` 27) are V11-only
records: 0.9.x cannot decode a frame that carries one. There is no call to opt
in. A store opts in by using a feature, at its **first V11-only record of any
kind**, on every write path (`insert_node`, `set_prop`, `set_props`, batches,
ingest, Cypher, HTTP, Python, `create_constraint`, `enable_range_index`):

- That write first takes a **V11 snapshot that keeps the WAL**, then appends its
  record, exactly as `enable_multiplicity()` does for V10. The store is never in
  a state where the record is on disk without the V11 stamp. On a large store the
  first such write costs one full snapshot write. A read that only takes a typed
  parameter changes nothing.
- A write refused before its record is built (an over-size `Binary`, a
  `DateTime` offset beyond ±18:00, a constraint whose data conflicts) does not
  upgrade. A write refused after the upgrade (a unique-constraint violation)
  leaves the store V11 with nothing V11 written: the safe direction.
- If the V11 snapshot fails, the write fails and nothing is appended. The handle
  stays non-V11 unless the V11 snapshot did reach disk, in which case it stays
  V11 (and so does every later snapshot it takes); that costs an older reader a
  refusal and nothing else.
- The WAL is fsynced before the upgrade's snapshot is written, so the snapshot
  holds no frame that is not durable. A group commit (`SharedDb::submit_batch`,
  `GraphDb::commit_group`) whose submissions carry the store's first 0.10 value
  upgrades **before the group's first append**, so the snapshot never holds a
  submission of that group: if the group fsync then fails, every submission of
  the group is gone, as the group-commit contract says.
- **V11 is sticky.** Every later snapshot is V11, whatever the store's data
  holds: dropping the last constraint or range index, or overwriting the last
  typed value, does not move it back, because its WAL and archives still hold
  V11 records. An open treats a store as V11 when its snapshot is V11 or when its
  WAL replay (at open, on refresh, or in `open_at`) meets a V11-only record.
  `GraphDb::is_v11()` reports it.
- A 0.9.x binary opening a V11 store stops at `snapshot: unsupported version 11`
  and **leaves the WAL byte-identical**.
- **0.9.x `open_at` / `mushroomdb asof`.** A 0.9.x `open_at` reaches a commit
  inside a WAL archive by replaying the archives from empty state, on the
  strength of the `wal.genesis` marker alone and without reading `snapshot.bin`;
  its WAL decoder silently drops every frame from the first one it cannot read.
  Beside archives that hold V11 records that would answer with the wrong
  history. So a V11 store keeps its genesis marker as **`wal.genesis.v11`**,
  renamed from `wal.genesis` before any snapshot a V11 store takes (and so before
  any archive can hold a V11 record). 0.9.x does not read that name: it refuses
  every archive-resident commit with `commit N is out of range`, and every other
  commit goes through the snapshot, which it refuses with `snapshot: unsupported
  version 11`. 0.10 reads either name. Backups and restores copy both.

A store that never writes a V11-only record keeps writing V9 (or V10), byte for
byte what 0.9.x writes, and stays readable by 0.9.x indefinitely. There is no
call that moves a V11 store back, and no downgrade path for one.

`Value::Null` is never stored, in V11 as before: a write carrying one is refused.

Which `Intern` records a `Batch` frame carries, and where they sit inside it,
is **not** part of the format contract: only that replaying a frame's records
in order reproduces the write-time symbol assignment. Since v0.5.0 a `Batch`
containing `CreateRule` pre-interns the rule's `edge_type` immediately before
that record, because rule backfill would otherwise intern it lazily on replay
and take an id a later `Intern` record already claimed.

### WAL archive sidecar files

Stores that use `snapshot_with(archive_wal: true)` write additional sidecar
files alongside `snapshot.bin` and `wal.bin`:

| File | Written when | Purpose |
|------|-------------|---------|
| `wal.<N>.archive` | each `archive_wal` snapshot | renamed WAL file; N = cumulative end-frame index |
| `wal.floor` | first retention prune | 8-byte LE u64 horizon floor |
| `wal.genesis` | first archive, also the store's first-ever snapshot | empty marker: archive chain covers genesis |
| `wal.genesis.v11` | the same, on a V11 store (0.10+); `wal.genesis` is renamed to it | the same marker under a name 0.9.x does not read (see *V11 is opt-in and sticky*) |

The genesis marker is written only when the first archive snapshot is also the
store's very first snapshot (no `snapshot.bin` existed before it).  This rule
is conservative and covers both cross-session truncation and legacy stores:
a `keep_wal=false` snapshot always writes `snapshot.bin` before truncating the
WAL, so any later archiving session sees `snapshot.bin` present and refuses the
marker.  Stores that predate archive support and have a prior `snapshot.bin` are
treated identically: `open_at` returns `CommitOutOfRange` for archive-resident
commits (safe refusal, never silent wrong data).

---

## Stability guarantees

### Within a minor series (e.g., v0.2.x)

- WAL discriminants are **append-only**: existing discriminants retain their
  shape; new discriminants may be added at the end.
- Snapshot fields within a version are **append-only** when added to the
  bincode-serialized sections (new fields use `#[serde(default)]` so old
  snapshots deserialise without error).

### Breaking changes

A breaking change bumps the snapshot `VERSION` constant and ships a migrator
in the same release. Migration is automatic on open (see below) and available
via the CLI.

The **minimum supported on-disk format** for v0.2.x is **V5**. Stores written
by any release from V5 onward open without manual intervention.

Snapshot versions V3 and V4 are no longer supported and will be rejected with
a clear error message naming the version. Use a v0.1-era binary to
re-snapshot before upgrading.

---

## Automatic migration

`GraphDb::open` (and `GraphDb::open_with_options` with the default
`auto_migrate: true`) migrates old-format snapshots transparently:

1. The existing `snapshot.bin` is copied to `snapshot.bin.bak` (atomic write +
   fsync) **before** any modification.
2. A new snapshot at the current VERSION is written via
   `snapshot_with(keep_wal: true)`, preserving all WAL history.
3. If the migration step fails, the original files are intact (the `.bak` was
   committed before the new snapshot was attempted) and the error is returned;
   log-and-continue is never used.
4. The next clean open at the current VERSION deletes the `.bak`.

A V10 (multiplicity-enabled) or V11 snapshot is **not** migrated: it is at or
above the version this binary writes, so it is treated as current and left alone.
Steps 1 and 2 would only rewrite it as another V10 or V11 snapshot.

> **Production note: ANN index re-fit cost.** Stores with approximate
> (`approximate: true`) rules must re-fit k-means ANN indexes during migration
> because the index structures are rebuilt in-process before the new snapshot is
> written. On a 2.2 GiB V5 dogfood store with 9 rules (measured 2026-08-27,
> Apple M-series, macOS), the first migrating open took **~10–11 minutes** with a
> peak memory footprint of **~35 GB** (max RSS **~8.3 GB** as of 2026-08-28, fits a 16 GB machine without heavy swap; the VM-footprint remainder is
> VM/compressed memory pressure). On a 24 GB machine this left little headroom;
> on a more memory-constrained host the OS may kill the process mid-migration.
> The migration is crash-safe: originals and `.bak` remain intact; simply retry
> or rerun. However, for production stores with large ANN indexes, run
> `mushroomdb migrate <dir>` **offline before starting `serve`** so that the
> serving process never blocks on or gets killed during a migration.

To opt out of automatic migration use:
```rust
GraphDb::open_with_options(
    dir,
    OpenOptions {
        auto_migrate: false,
        ..Default::default()
    },
)
```

---

## `mushroomdb migrate` CLI

```
mushroomdb migrate <db-dir>
```

Performs a **truncating** migration (WAL is truncated after the new snapshot,
unlike the automatic open-path which preserves the WAL). Keeps `.bak`.

Output:
- `migrated V<from> -> V<current>`: migration succeeded.
- `already current (V<current>)`: no migration needed.

---

## `.bak` semantics

| Condition | `.bak` action |
|-----------|---------------|
| Old-format snapshot opened with `auto_migrate: true` | `.bak` written before new snapshot |
| Clean open at current VERSION with `.bak` present | `.bak` deleted |
| `auto_migrate: false` | `.bak` never touched |
| `mushroomdb migrate` (old-version snapshot) | `.bak` written; remains after CLI exits |
| `mushroomdb migrate` (WAL-only store, no snapshot) | no `.bak` written (nothing to back up) |

The `.bak` file is safe to delete manually once you have verified the migrated
store is correct.

---

## Rule wire-shape compatibility

`RuleDef` is serialized with bincode inside WAL `CreateRule` records and
snapshot `rule_defs` sections. Two wire shapes are recognized:

| Wire shape | When written | Fields |
|-----------|-------------|--------|
| **Current** | v0.2+ (post-phase-4) | all fields including `via_label`, `via_edge`, `via_dir` |
| **Pre-0.1.2 legacy** | releases ≤ 0.1.2 | all fields **except** `via_label`, `via_edge`, `via_dir` |

When a pre-0.1.2 rule record is decoded, the missing `via_*` fields default to
`None` (no via-hop behaviour). The two shapes are unambiguously distinguished by
exact-consumption checks: a legacy record decoded as current-shape hits EOF on
the missing `via_*` bytes; a current record decoded as legacy-shape has trailing
bytes that the exact-consumption check rejects.

---

## Point-in-time recovery (PITR)

mushroomdb supports point-in-time recovery by combining the `backup` command
with a WAL archive chain.  This section explains how to set up and use the
full recovery workflow.

### How PITR works

Every WAL-archiving snapshot (`snapshot --archive-wal`) renames the current
`wal.bin` to `wal.<commit>.archive` and writes a fresh snapshot.  A continuous
sequence of archives, together with `wal.genesis` (marks an unbroken chain from
the store's first commit) and `wal.floor` (the lowest reachable commit index),
lets `open_at` replay any commit in the archive chain (not just commits in the
current `wal.bin`).

### 1: Take a consistent backup

**If the store is idle** (no concurrent writer process):

```sh
# Archive the WAL before backup so the archive lands in the backup too.
mushroomdb snapshot <db-dir> --archive-wal

# Copy the full directory (snapshot + archives + genesis marker).
mushroomdb backup <db-dir> <backup-dir>
```

**If the store is live-served** (a `mushroomdb serve` process is running), use
the HTTP endpoint: the server holds the read lock during the copy, which is
the correct cross-process synchronisation point:

```sh
curl -X POST http://localhost:8080/backup \
  -H "Authorization: Bearer <full-token>" \
  -H "Content-Type: application/json" \
  -d '{"dest": "/path/to/backup-dir"}'
```

> **WARNING:** Running `mushroomdb backup` against a directory that a separate
> `mushroomdb serve` process is writing to is **unsafe**.  The file copies are
> not atomic across processes and can produce a torn backup that only fails at
> restore time.  The `verified: true` result reduces but does not eliminate
> this risk.

`backup` copies `snapshot.bin`, `wal.bin`, all `wal.<N>.archive` files,
`wal.floor`, `wal.genesis`, and `roles.json` into the destination directory.
It then opens the backup read-only and runs the CRC verifier; the reported
`verified: true` confirms byte-for-byte integrity before the command returns.

### 2: Keep WAL archives (retention policy)

```sh
# Unlimited retention (default) — keep every archive ever taken.
mushroomdb snapshot <db-dir> --archive-wal

# Bounded retention — keep only the newest 7 archives; older ones are pruned.
mushroomdb snapshot <db-dir> --archive-wal --retention 7
```

Pruning updates `wal.floor` so `open_at` can refuse commits that are no longer
reachable.  The `wal.genesis` marker is removed whenever the chain is broken
(e.g. when a WAL-truncating snapshot is taken after archives exist, or when
the floor advances past zero).

### 3: Recover to a specific commit

```sh
# List how many commits exist in the WAL.
mushroomdb asof <backup-dir> --commit 0   # shows total commit count

# Open the backup at commit 42 and run a read query against that state.
mushroomdb asof <backup-dir> --commit 42 --query "MATCH (n) RETURN n LIMIT 5"
```

`open_at` rehydrates the graph up to (and including) commit `N` by replaying:
1. `snapshot.bin` (the base), then
2. the ordered archive chain (`wal.<N>.archive` files, oldest first), then
3. the current `wal.bin` tail.

This is only permitted when `wal.genesis` is present and `wal.floor == 0`
(full unbroken chain from genesis), or when the requested commit lies within
the current `wal.bin` range.

### Recovery contract

| Scenario | PITR capability |
|----------|-----------------|
| No archives, no genesis | Recover only within current `wal.bin` |
| Archives + genesis + floor = 0 | Recover any commit from genesis to HEAD |
| Archives pruned (floor > 0) | Recover commits from `wal.floor` to HEAD |
| WAL-truncating snapshot after archives | Genesis marker removed; chain broken |

---

## Honesty

Performance claims in README and docs cite measured numbers with date and
methodology links. Format-stability claims in this document are backed by the
golden-fixture pin tests in `crates/core-api/tests/snapshot.rs` and
`crates/core-api/tests/migrate.rs`: if a code change silently alters the
on-disk byte layout the pin tests fail rather than silently corrupting existing
databases.

---

## Trust boundary

A store directory is trusted input. Accidental damage is caught: every snapshot
section carries a CRC32 that is checked before the section is first used, and a
mismatch is refused as `GraphError::Corrupt`. A file built deliberately, with
valid checksums over hostile contents, is not defended against: the V8 to V11
sections are read in place with `rkyv::access_unchecked`, which trusts their
internal offsets. Do not open a snapshot from a source you would not let write
to the directory. For one you must inspect, `mushroomdb verify <db-dir>` runs
the CRC check and a full rkyv structural validation of every mapped section
without opening the store. This matches the threat model in
[SECURITY.md](../SECURITY.md), which assumes whoever can write the database
directory is trusted.

---

## Panic policy

Corrupt or truncated on-disk bytes produce a typed `GraphError::Corrupt`, never
a panic. Hostile bytes with valid checksums are outside this promise; see
*Trust boundary* above. The complete policy, including which
`.expect()` calls are retained as post-validation invariants and why, is in
[docs/site/panic-policy.md](site/panic-policy.md).
