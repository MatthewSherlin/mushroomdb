# Defect ledger

Every defect found in mushroomdb, its severity, and the release it was fixed or
deferred to. The ledger started at v0.6.10 with an adversarial review of
committed work that was already green: passing tests are not evidence of an
absent leak.

`scripts/check-defect-ledger.sh` parses the index between the
`DEFECT-INDEX:BEGIN` / `DEFECT-INDEX:END` markers and gates releases: it exits
non-zero while any row is neither **CLOSED** nor explicitly **DEFERRED**.

<!-- DEFECT-INDEX:BEGIN: the release gate parses ONLY between these markers. Mutation tables elsewhere in this file share the row shape and must never be counted as defects. -->
| # | Severity | Where | Status |
|---|---|---|---|
| 1 | High | `Scope::keys_cache` has no store identity | **CLOSED** |
| 2 | Medium | `commit_seq` not monotonic across `refresh()` | **CLOSED** |
| 3 | **High: live leak** | `explain_scoped` returns a hidden via node's weight | **CLOSED** |
| 4 | **High: live leak** | `explanation_evidence_is_visible` ignores the rule namespace | **CLOSED** |
| 5 | Low | HTTP role-branch error path not byte-identical | **CLOSED** |
| 6 | Low | The exactness warning names parameters `search_hybrid` does not accept | **CLOSED** |
| 7 | Medium | `Scope::intersect` is `pub`, load-bearing, and has **zero** tests | **CLOSED** |
| 8 | **High: live leak** | `upsert_node` is an existence + label oracle on a scoped handle | **CLOSED** |
| 9 | High | `on_conflict="replace"` deletes view-owned read-only properties | **CLOSED**: the guard is now at the choke-point, pinned over HTTP |
| 10 | Medium | Spec §5.3's history row was deviated from (correctly) but never amended | **CLOSED** |
| 11 | Low | `StoreStamp`'s doc comment names two mint points; there are three | **CLOSED** |
| 12 | Low | `graph_err` maps `Corrupt` to 400 while `role_mask_err` maps it to 500 | **CLOSED**: both answer 500 as of v0.6.11 |
| 13 | Medium | `replace` is now impossible for any node a view has written to | **CLOSED** |
| 14 | Medium | `push_unapplyable_delta_for_test` ships as public API in release builds | **CLOSED** |
| 15 | Medium | A full-access token gets `200 OK` from a store a role token is told is corrupt | **CLOSED**: documented, not fixed: the store is not corrupt and the 200 is the correct answer |
| 16 | Low | `_WRITES_BY_KEY` probes one key position per method | **CLOSED**: the rows are a `(method, key position)` cross-product |
| 17 | **CRITICAL: deadlock** | `graph_err` takes the GIL while holding the store mutex | **CLOSED**: the guard is dropped before the map, pinned by a subprocess timeout test |
| 18 | Medium | `replace` silently keeps view-owned props while three docs promise "exactly the supplied props" | **CLOSED**: `BatchOutcome::kept_view_owned`, and all three statements amended |
| 19 | Medium | The choke-point thesis covers removal but not creation: `insert_node` never consults the view store | **CLOSED**: creation is guarded; it was a live divergence, not a redundancy |
| 20 | Low: spec defect | Spec §5.9 and plan Task 9 require documenting a configuration that does not exist: "two processes writing with the lock disabled" | **CLOSED**: spec and plan amended with the evidence by `75de6f5` |
| 21 | Low: plan defect | Plan Task 9's file list omits `crates/server/src/mcp.rs`, so Step 6 as scoped cannot state the `min` deviation where the spec requires it | **CLOSED**: `bab8f4e` applied the string |
| 22 | Medium | `archive_wal` can silently opt a store back out: six fallible calls sit between the rename and the baseline that re-declares multiplicity | **CLOSED**: the baseline write moved to zero calls after the rename, and the V10 stamp recovers the declaration on open |
| 23 | Medium | Opting in writes `snapshot.bin`, which permanently disqualifies the store from an archive genesis chain | **CLOSED**: the genesis proxy now defers to a known answer, and the same-session limit is documented |
| 24 | Medium | A same-batch duplicate whose endpoints are created in the same frame is never counted: the primary ingest shape | **CLOSED**: the count is named in the dense rewrite, the one pass that knows the frame's own ids |
| 25 | Low-med: doc defect | `f9d1033` falsified spec §5.13's "no snapshot-format change (V9 unchanged)" and the §7 D8 correction block, and amended neither | **CLOSED**: both amended by `75de6f5` |
| 26 | Low | `GraphDb::format_version()`'s doc claims to name the version this binary writes; since V10 it writes 9 or 10 | **CLOSED**: reworded to name the floor, by `75de6f5` |
| 27 | Low | A fourth hand-maintained mmap-container enumeration survives, in `snapshot::decode`'s match arm | **CLOSED**: a match guard calling `is_mmap_container`, by `75de6f5` |
| 28 | Low | `roles()` refuses a scoped handle with `ValueError` and no doc names the class | **CLOSED**: `ValueError` kept deliberately; both docs now name it and say it is not a `MushroomError` |
| 29 | Low: perf | `degrees_multiplicity` rebuilds both views once per row | **CLOSED**: confirmed and hoisted: 16.68ms to 14.11ms over 20k rows. The rebuild was only 18% of the gap; the rest is inherent, see the section |
| 30 | Low | A rule whose `weight_prop` is `count` names the reserved edge property's slot | **CLOSED**: NOT REPRODUCIBLE: three barriers keep them apart, and a test now pins two of them |
| 31 | Low: ledger defect | Row 21's status cell said the string was "not yet applied"; `bab8f4e` had applied it | **CLOSED**: row 21 corrected |
| 32 | Medium: doc defect | `enable_multiplicity` promises a failure leaves the store opted *out*; the open-time recovery completes an opt-in that returned `Err` | **CLOSED**: behaviour kept (it is the safe direction); all four statements of the false promise corrected |
| 33 | Medium: reasoning defect | The recovery's stated inference: "a V10 snapshot beside an archive proves the store was opted in when the archive was made": is unsound, with a counterexample needing no failure at all | **CLOSED**: archive clause KEPT as a scope restriction, reasoning replaced in code and in row 22; the V10-only invariant pinned by test and mutation |
| 34 | Medium: doc defect | The rollback was already unreliable on `f9d1033`: `log_then_apply` appends before it fsyncs, so a failed barrier leaves the declaration durable with no archive involved | **CLOSED**: no code change; the contract now says the call is not atomic, pinned by a test that needs no archive |
| 35 | Low: CI gate defect | `acceptance-0.6`'s four latency budgets are four thresholds on one quantity: `--version` is 3 ms while `stats` is 371 ms, so ~95% of each reading is store open and 0-30 ms is the command. The touch budget (600 ms) sat inside the runner's own noise band: green runs read 359-588 ms on unchanged code: so it failed on runner load, not on a change | **CLOSED**: budgets set to ~2x the worst reading observed on unchanged code, and the comment now states what the numbers measure |
| 36 | Medium: performance, pre-existing | Store open is ~371 ms for a 522-file graph on a warm local SSD, and it was ~95% of every code-graph command's wall clock. Since 0.7 every new store declares full-text (the memory schema's eight pairs, and up to 32 once `remember` self-declares), so every store that has text pays the rebuild on open, not only an `ingest-git` one; what an `ingest-git` store pays for the memory schema's pairs on top of its own has not been measured. Not introduced by 0.6.10: CI shows the same block at 359 ms on 2026-09-11: and not measured against 0.6.8, so its age is unknown | **CLOSED** in 0.8: a snapshot carries the full-text index, and replaying a snapshot's declarations no longer builds the rule indexes: 252 ms → 30 ms on a code graph of this repository |
| 37 | Medium: engine, pre-existing | On incremental retraction a rule removes an edge that another rule with the same `(src_label, dst_label, edge_type)` still desires, and the edge stays gone until a rebuild or a write to the other rule's watched fields. `crates/core-rules/src/engine.rs`: ownership is single and first-come in `apply_per_src_top_k` and `apply_desired`, retraction is unconditional, and firing is filtered by `watched_fields` | **CLOSED**: every rule over a retracted edge's type is re-evaluated for the source that lost it, in the same write; the ignored test now runs |
| 38 | Low: unmeasured | The `UserPromptSubmit` hook's latency on a large store is unknown. ~0.24 s per prompt was measured once, on a store ingested from this repository; the hook's timeout is 5 s (`scripts/plugin-templates/hooks.json.tmpl:9`) and the CI job that timed store open was deleted with the code-graph door | **CLOSED**: measured, plan 4 Task 10: on 100,000 notes the slowest of 20 runs took 640 ms against the 5,000 ms timeout (`benchmarks/hook-latency/results/20261001T192739Z.md`) |
| 39 | Low | On a `--delivery cli` install an empty store's brief names three MCP tools (`EMPTY_BRIEF`, `crates/core-api/src/memory/brief.rs:736`) that a CLI-only session cannot call; `reach_line` branches on delivery and `EMPTY_BRIEF` does not | **CLOSED**: plan 4 Task 9: a cli-only install's empty brief offers the shell form |
| 40 | Low | `why` and `explain_association` cap their digest in lines only (`crates/core-api/src/explain_digest.rs:397`); one evidence line can run to kilobytes when two nodes share a long list, and `why` prints each direction | **CLOSED**: plan 4 Task 9: the bracketed evidence is cut at 240 characters; the json report is whole |
| 41 | Low | `render_schema` (`crates/core-api/src/memory/schema.rs:129`) caps each section in lines and has no total byte cap, so a store with very long names renders an unbounded reply; the `json: true` report is uncapped by design | **CLOSED**: plan 4 Task 9: the text is capped at 12,000 bytes and says so; the json report is whole by design |
| 42 | Low | `forget`'s refusal for a rule-derived fact names every rule with the same edge type and endpoint labels, not the rule that derived the edge (`rule_owned_refusal`, `crates/server/src/mcp_tasks.rs:2419`); at worst it names a rule too many | **CLOSED**: plan 4 Task 9: the refusal names the rule `explain` attributes the edge to |
| 43 | Low | A key with leading or trailing whitespace gained a second, canonicalised alias on the first unrelated write after it was created | **CLOSED**: fixed by plan 3's second amendment (`0d959b5`): `aliases` is recomputed from the key and the name on each describing write, so nothing accumulates |
| 44 | Low | Five retired hook bodies (`touch`, `intercept`, `impact-hook`, `enrich`, `sync`) still parse (`crates/cli/src/lib.rs:845-849`), exit 0 and print one stderr line, so a hook a 0.6 install wrote does not fail | **CLOSED** |
| 45 | **High: silent wrong answer** | A rule created outside a batch logged a bare `CreateRule`, leaving every lock-free reader one symbol behind the writer for up to 63 commits: zero rows for the new rule's edges, then `mvcc delta intern mismatch` on every read | **CLOSED**: `60b3e57` (plan 3 Task 1), pinned by `crates/core-api/tests/rule_intern_reader.rs` |
| 46 | Medium: gate defect | `scripts/ignored-test-census.sh` cannot fail a build (`:53`): 32 ignored tests, 9 named in a workflow, 23 executed nowhere, including every memory-ceiling and scale-growth assertion. It also matches `#[ignore` inside comments and reads a fixed three-line window | **CLOSED** in 0.8.1 |
| 47 | Medium: unverified | `upsert_entity`'s create path moved from `ingest` to `insert_node` in plan 1 and nothing compares the two for type coercion, list handling or index maintenance (`docs/roadmap/v0.7-plan-1-handoff.md:290-294`) | **CLOSED** in 0.7.2: compared, and they agree |
| 48 | Low | `RememberReport.matched` undercounts when `facts` name an endpoint that already exists (`docs/roadmap/v0.7-plan-1-handoff.md:303-304`) | **CLOSED** in 0.7.2 |
| 49 | Low: gate defect | `scripts/check-defect-ledger.sh` resolved the ledger relative to the working directory while resolving `Cargo.toml` from its own location, so it ran only from the repository root | **CLOSED**: plan 4 Task 1 |
| 50 | Low | `forget` of a node under-reports retracted edges when the forgotten node is the via node of a via-hop rule | **CLOSED** in 0.9.2 |
| 51 | Low | `same_as_pairs` treats every `node_edges` error as "no edges" (in `crates/core-api/src/memory/identity.rs`), so a real read failure reads as "no identity link" | **CLOSED**: v0.10 PS-11: `same_as_pairs` returns a `Result`; a key that does not exist is still skipped, any other read error is returned |
| 52 | Low | `suggest_rules` can emit `approximate: true` in its `create_rule` arguments, a field `create_rule`'s advertised schema does not list | **CLOSED** in 0.7.2: the schema was the wrong side |
| 53 | Low | A provisional stub's aliases are never checked against the 32-alias cap that an entity's are | **CLOSED** in 0.7.2: a stub past the cap is linked by its whole key alone |
| 54 | Low: CI gap | `cargo clippy --all-features -D warnings` fails at `crates/server/src/http.rs:484` (`too_many_arguments`) and CI never runs all-features clippy, so every plan passes `-A clippy::too_many_arguments` by hand | **CLOSED** |
| 55 | Medium: gate defect | The store-creation census (`crates/cli/tests/store_creation_schema.rs`) reads only `crates/cli/src/*.rs`, so it cannot see the Python binding or the HTTP server create a store, and a store the binding creates gets no schema | **CLOSED** in 0.8.1 |
| 56 | Low: gate defect | `scripts/check-claims.sh` does not scan `bindings/`, does not skip `/* */` comment interiors, and has no pattern for a tool count written as a word, which is how `docs/site/api.md` kept "Seventeen tools" | **CLOSED** in 0.8.1 |
| 57 | Low | `benchmarks/agent-tasks/run.py`'s `load_tasks` still defaults to the retired `code` suite behind the guard that refuses it | **CLOSED** in 0.7.2 |
| 58 | Medium: gate defect | `scripts/bump-version.sh --check` passes with `docs/site/index.md:57` naming the previous release and with a stale `bindings/python/Cargo.lock` (`:145` swallows a failed refresh); its header counts twenty-four sites and it sets twenty-eight | **CLOSED**: plan 4 Task 16: `--check` reads both lockfiles, a failed refresh fails the bump, and a release named in prose is a claim-gate failure |
| 59 | Medium: release risk | Nothing packages the eight crates before the real `cargo publish`; a partial crates.io publish cannot be withdrawn | **CLOSED**: plan 4 Task 16: `scripts/publish-rehearsal.sh` packages the eight crates, the wheel and both npm packages in dry runs |
| 60 | Medium: gate defect | `llms-full.txt` drift is unchecked (`scripts/gen-llms-full.sh` has no `--check` and runs in no workflow), a missing page in its list is skipped silently (`:81`), and nothing checks a relative link or anchor: `docs/site/api.md:1081` points at an anchor that does not exist | **CLOSED**: plan 4 Task 14: `scripts/check-links.py` and `gen-llms-full.sh --check` run in CI; a page the generator's list names and cannot find is an error, and so is a page under `docs/site` that it neither lists nor excludes |
| 61 | Medium: release risk | `release.yml`'s `docker` job pushes `:latest` on any `v*` tag without waiting for the binaries or any test (`:149-170`) | **CLOSED**: 0.7.1 plan Task 4: `docker` has `needs: [github-release]`, so the image is pushed only after all three binaries built and the release was published; `release.yml` still runs no test of its own, so the tag still goes only on a commit whose CI is green |
| 62 | Low: unmeasured | Four caps are reasoned first guesses with no telemetry (`MAX_QUERY_TERMS` 24, the half-coverage floor, `MAX_FULLTEXT_PAIRS` 32, `MAX_PROVISIONAL_PER_COMMIT` 20), and `analyze` is unmeasured above 100,000 nodes | **CLOSED**: v0.10 W5 PF-07: the cost of all four caps and the behaviour past each, and `analyze`, measured at 1,000,000 nodes on a loaded machine; no constant changed. Real demand on caps 3 and 4 is unmeasured (no telemetry; synthetic text) (`docs/site/limits.md`, `dogfood/results/caps-1m.md`) |
| 63 | Low | Two items found surveying 0.7 and never scoped: the Cypher subset has no boolean literals (`docs/roadmap/cypher-boolean-literals.md`), and an older user-scope skill can shadow the one `install` writes with nothing detecting it (spec §12) | **CLOSED** |
| 64 | Low | `remember` with an `entities[]` entry whose `label` disagrees with the stored node's silently matches the stored node and declares full-text on the label it did not use: the declare loop reads `entity.label` before any existence check (`crates/core-api/src/memory/remember.rs:461-477`) and an existing key takes the `set_prop` branch, which never reads the label (`:582-589`). `upsert_entity` refuses the same disagreement (`:313-333`). Both surfaces share it: the MCP tool (`crates/server/src/mcp_tasks.rs:1920`) and the Python binding (`bindings/python/src/lib.rs:2115`) call the one `core_api::memory::remember` | **CLOSED** |
| 65 | Low | `set_props_many` holds the GIL for the whole batch: the comparison and the write run inside one `with_mut` with no `allow_threads` around it (`bindings/python/src/lib.rs:395`), so other Python threads wait for the frame and its fsync. It is not alone: `remember`, `upsert_entity`, `forget`, `recall` and `search` have no `allow_threads` either, as `upsert_node`, `set_prop` and the rule and full-text declarations do not; the algorithms, `suggest_rules`, `schema_report`, `identity_clusters`, `find_similar`, `pairwise_similar`, `degree` and `degrees` release it. Releasing it safely needs `upsert_node`'s read-then-write made atomic first: it reads under one lock acquisition (`:219`) and writes under another (`:238`), which is safe only while no write path releases the GIL | **CLOSED** |
| 66 | Low: owner decision | A raw property write: `set_prop`, `upsert_node`, `set_props_many`, Cypher `SET`, `ingest_json`: can write `name`, `aliases`, `alias_keys` and `id` on an entity node without the alias maintenance `upsert_entity` and `remember` do (`describe_entity_with_aliases`, `crates/core-api/src/memory/remember.rs:247`): a raw `name` leaves `aliases` stale, and raw `aliases` can forge a `SAME_AS` link. The next describing write heals it. Whether the raw paths should refuse the store-maintained fields is not decided | **CLOSED** |
| 67 | Low | The engine's delete guard refuses an edge no rule would derive, and one that does not exist. `prepare_delete_edge` (`crates/core-api/src/db.rs:14561`) asks `would_derive` (`:14578`) before `has_edge` (`:14586`), so deleting an absent edge is `RuleOwned` when a rule matches the pair. `would_derive` (`:14596-14631`) checks the rule's edge type and endpoint labels (`:14610-14615`) and evaluates its predicate on the pair (`:14626`); it ignores `via_label`, `namespace` and `max_edges`, so a via-hop rule with no via node, a rule scoped to another namespace, or a rule whose per-source cap excludes the pair each block the delete of a hand-written edge. `forget` answers truthfully around it and carries a mirror of the private function (`guard_matches`, `crates/core-api/src/memory/forget.rs`), which can drift from the original | **CLOSED** in 0.10 |
| 68 | Low: gate defect | The skill's 6,000-byte cap is measured on a render whose store path is `./mushroom-memory` (`every_delivery_variant_names_every_tool_and_fits_the_budget`, `crates/cli/tests/install.rs`), while `install` renders the store's absolute path into it (`install_claude_code`, `crates/cli/src/install.rs`). The template names the path six times, so the `both` variant: 5,963 bytes at that 17-byte path: is over the cap at any path of 24 bytes or more; a real `both` install at a long absolute path rendered 6,496 | **CLOSED** in 0.8.1 |
| 69 | Low | `delivery_for_store` (`crates/cli/src/install.rs`) looks for an install manifest only beside the store's parent (`<parent>/.claude/skills/mushroom/.install-manifest.json`, then `<parent>/install-manifest.json`) and answers `both` when neither is there. A user-scope install keeps its manifest at `~/.mushroomdb/install-manifest.json`, so `install --user --delivery cli --db <path>` with the store anywhere else gets a session brief whose last line names the MCP tools, in a session with no server | **CLOSED** |
| 70 | Low | `mushroomdb query` and `asof --query` take the statement only as a shell argument: there is no stdin and no file form. A fact written from a shell therefore depends on the reader following the skill's quoting rule, an apostrophe inside a Cypher string has to be written `\'`, and a literal backslash cannot be written at all: the lexer has no escape for it, and refuses with `invalid escape` rather than storing something else | **CLOSED** in 0.10 |
| 71 | Medium | `was_linked`'s handler accepts an RFC 3339 date for `at_commit` (`crates/server/src/mcp.rs`, resolved through `resolve_date` as `edges_at` does) and the skill teaches that form (`crates/cli/skills/mushroom/SKILL.md`: "its `at_commit` takes a date too"), but the tool's `inputSchema` types `at_commit` as `integer`. A client that validates arguments against the schema refuses the call the skill teaches | **CLOSED**: 0.7.1 plan Task 2: `at_commit` is typed as `edges_at`'s `at` is, a string or a non-negative integer; the listing is 27,371 bytes by default and 28,172 for all 25; pinned by `was_linked_declares_the_date_it_accepts` in `crates/server/tests/mcp.rs` |
| 72 | Medium: silent wrong answer, pre-existing | `rename_node` leaves a stored `id` property at the old key. `upsert_entity`'s create path (`crates/core-api/src/memory/remember.rs`, `upsert_entity`) and a Cypher `CREATE {id: …}` store the key as an `id` property; `remember`'s `entities` do not. After `rename_node q1 → q2`, `WHERE n.id = 'q2'` returns no rows, `WHERE n.id = 'q1'` returns the renamed node and `RETURN n.id` prints `q1`, while `key(n)` and the inline pattern `{id: 'q2'}` answer for `q2`. `docs/site/query.md` writes `n.id` throughout. Reachable from the unlisted MCP `rename_node` tool, the Python binding and HTTP | **CLOSED**: 0.7.1 plan Task 1: a rename rewrites a stored `id` that equals the old key, in the same frame, from `GraphDb::rename_node` and from the batch arm HTTP reaches; pinned by `crates/core-api/tests/rename_upsert.rs`, `crates/server/tests/http.rs`, `crates/server/tests/mcp.rs` and `bindings/python/tests/test_basic.py` |
| 73 | Medium | After the first `remember` on a store that never took the memory defaults, nothing says they are missing. `remember` declares `Note.text` itself (`crates/core-api/src/memory/remember.rs`, the `enable_fulltext` call), so the store has one text pair; `recall`'s no-index answer and the brief's no-index line show only while a store has none (`recall_rows`, `crates/core-api/src/memory/recall.rs`). From then on `recall` answers from the pairs the store has and an entity already in it is not found by its name, with no notice, until `schema apply --memory-defaults`. A 0.6 store that has remembered a note is already in this state | **CLOSED**: 0.7.1 plan Task 3: the `recall` tool and the brief name each memory-default field the store has not declared and holds a value for, with the command that indexes them; nothing is declared unasked; pinned by `crates/core-api/tests/memory_recall.rs`, `crates/server/tests/mcp.rs`, `crates/cli/tests/prompt_hook.rs` and `crates/cli/tests/store_creation_schema.rs` |
| 74 | Low | Over MCP a `min` for `find_similar` that is not a JSON number is silently replaced by the default: `args.get("min").and_then(Js::as_f64).unwrap_or(core_api::FIND_SIMILAR_DEFAULT_MIN)` (`crates/server/src/mcp.rs`, the vector branch of `tool_find_similar`), and the reply echoes `min: 0.8`. HTTP refuses the same value with `min must be a number` (`crates/server/src/http.rs`, `find_similar`). A caller that sends `"0.5"` as a string gets the 0.8 answer with no error. `k` has the same shape on MCP | **CLOSED** in 0.7.2 |
| 75 | Low | The Python binding's `pagerank` accepts `damping=float("nan")` and returns a score of NaN for every node with `converged: False`: the argument goes into `PageRankConfig` unchecked (`bindings/python/src/lib.rs`, `pagerank`) and `crates/core-api/src/algo.rs` uses it as given. A damping outside 0 to 1 is not refused either | **CLOSED** in 0.7.2 |
| 76 | Medium: silent junk write | `remember` accepts an empty string as a key. `""` in `about`, or as a fact's `subject` or `object`, is resolved like any unknown key: a provisional `Entity` whose key and `name` are the empty string is created and the `ABOUT` or fact edge is written to it. Neither surface refuses it: the MCP tool's `facts_arg` and `str_list_arg` take any string (`crates/server/src/mcp_tasks.rs`), the binding's `facts_from_py` likewise, and `crates/core-api/src/memory/remember.rs` has no empty-key check where it resolves endpoints. `forget`'s `fact` argument, by contrast, requires three non-empty strings over MCP | **CLOSED**: `8764869`: `remember` and `upsert_entity` refuse a key that is empty or only whitespace, in `core-api`, before anything is written; pinned by `crates/core-api/tests/memory_remember.rs`, `crates/core-api/tests/memory_upsert.rs`, `crates/server/tests/mcp.rs` and `bindings/python/tests/test_memory.py` |
| 77 | Medium: silent junk write | `remember` accepts an empty string as a fact's `predicate` and as an entity's `label`, and `upsert_entity` creates a node under an empty `label`. The predicate becomes an edge whose type is the empty string (`crates/core-api/src/memory/remember.rs`, the `insert_edge` over `facts`); the label becomes a node label and, in `remember`, a full-text pair on `("", name)` that spends one of the 32. Over MCP the edge cannot be retracted: `forget`'s `fact` refuses an empty predicate and Cypher has no way to name the type, so it goes only with an endpoint node | **CLOSED**: `d8522d7`: `remember` refuses a predicate or a label that is empty or only whitespace, and `upsert_entity` a create under one, in `core-api`, before anything is written; pinned by `crates/core-api/tests/memory_remember.rs`, `crates/core-api/tests/memory_upsert.rs`, `crates/server/tests/mcp.rs` and `bindings/python/tests/test_memory.py` |
| 78 | Low | A key made only of characters `str::trim` does not count as whitespace (a zero-width space, a control character, a byte-order mark) is not empty to row 76's refusal: `remember` stubs it as a provisional `Entity` like any unknown key. Unlike row 76's node it is removable through the tool that made it: the MCP `forget {key}` takes it | **CLOSED** in 0.7.2 |
| 79 | Medium: a guard a batch can pass, pre-existing | A batch's preview cannot see the stored properties of a node that an earlier op in the same batch renamed. `MutPreview::note_rename_node` (`crates/core-api/src/db.rs`) records the new key as one the batch introduced, and for such a key `prop_value` and `has_prop` answer only from what the batch itself wrote, never from the store. `namespace_in_batch` therefore reads the renamed node as being in the default namespace: the batch `[rename a→b, insert_edge(b, d)]`, with `a` in namespace `tenant-a` and `d` in the default one, commits the edge that a plain `insert_edge(a, d)` refuses with `CrossNamespace`. `[rename a→b, remove_prop(b, "name")]` returns Ok and removes nothing. And a chain `[a→b, b→c]` on a node whose stored `id` is `b` leaves it `b`, where the same two renames as two commits write `c`. Reachable only from an embedded `BatchBuilder` or `SharedDb::submit_batch`: MCP, HTTP, the Python binding and the CLI each send a rename alone, and a role-scoped batch refuses one | **CLOSED** in 0.7.2 |
| 80 | Medium: a commit number that changes meaning | A truncating snapshot: `GraphDb::snapshot()`, Python `snapshot()`, `mushroomdb snapshot --truncate`, `mushroomdb migrate`: replaced the WAL with its baseline and left `wal.floor` where it was (`crates/core-api/src/db.rs`, the `keep_wal=false` branch of `snapshot_with`). The replacement WAL was therefore numbered from the old floor: `stats` reported `history_floor: 0`, which the CLI prints as `history: complete (nothing pruned)`, and `open_at(n)`, `asof --commit n`, `edges_at` and `was_linked` answered a commit index taken before the snapshot with whatever frame now sat at that position. Found 2026-10-12 checking a docs page against a running store: on a `demo` store commit 3 holds 0 nodes; after `snapshot --truncate` commit 3 held 60 | **CLOSED**: the floor moves to where the discarded history ended, before the WAL is replaced; pinned in `crates/core-api/tests/snapshot.rs` and over the CLI |
| 81 | Medium: a wrong answer with no error | The history reads paired the floor a handle held in memory with frames read fresh from disk: `was_linked`, `edges_at`, `node_history`, `edge_history` and `wal_total_commits` call `all_frames()` and number what it returns from `self.wal_horizon_floor` (`crates/core-api/src/db.rs`). A handle that had not refreshed since another process moved the floor: a retention sweep, or after row 80 a truncating snapshot: numbered the new WAL from its old floor. Found by the review of row 80: a read-only handle across a peer's truncating snapshot answered `was_linked(a, b, KNOWS, 2) = false` for a link made at commit 2 | **CLOSED**: the floor is read from disk with the frames; pinned by `a_reader_that_has_not_refreshed_does_not_answer_a_discarded_commit` |
| 82 | Medium: a wrong graph with no error | `open_at_with` restores the snapshot as the base of a live-WAL replay only `if state.wal_truncated` (`crates/core-api/src/db.rs`). A `keep_wal` snapshot records `false`, correctly: it is the state at the head. But when the live WAL does not reach the store's first commit: the floor has moved, or archives sit in front of it: the snapshot it replaced was the WAL's base, and the prefix is then replayed over nothing. Found by the review of row 80: truncate, two writes, a `keep_wal` snapshot, and `open_at(floor)` answered 1 node where the graph held 2. Reachable through `enable_multiplicity`, which forces a `keep_wal` snapshot | **CLOSED**: refused as `CommitOutOfRange` when the base is gone; pinned by `open_at_after_a_keep_wal_snapshot_on_a_truncated_store_is_refused_or_right` |
| 83 | Medium: engine, pre-existing | A top-k rule beside another rule over the same `(src_label, dst_label, edge_type)` loses its fallback edge. When the top-k rule's best match for a source is an edge the other rule owns, it records nothing for that source; affected sources are found through provenance (`crates/core-rules/src/engine.rs`, the `affected_srcs_for_n_dst` set in `on_node_changed_inner`), so when that match later stops the source is not recomputed and the rule's next-best edge is missing until `rebuild_rule`. Nothing is retracted on the shared edge, so row 37's second pass has nothing to see. Found by the review of row 37's fix; a differential fuzz with a top-k sibling still diverges in 20 of 60 seeds (55 of 60 before the fix) | **CLOSED** in 0.8.2: plain top-k rules in 0.8.1, via-hop top-k rules in 0.8.2 |
| 84 | Medium: engine, pre-existing | Row 37's second pass runs after a node change and after a user-edge change, and re-evaluates plain rules only. Still open: a plain rule retracts an edge a via-hop rule desires; `rebuild_rule` drops an edge another rule desires (`apply_streaming_rebuild` retracts without recording), and the same path runs unasked when an approximate rule's index drifts (`take_rebuild_needed`). `delete_rule` is not affected: it rebuilds the survivors | **CLOSED** in 0.9.2 |
| 85 | Low | `what_if_set_prop` reports an edge that changes owner as both lost and gained: its churn filter compares whole `EdgeAt` values, the rule included (`crates/core-api/src/db.rs`), where it should net on `(edge_type, src, dst)`. Visible since row 37's fix made a change of owner possible in one write | **CLOSED** in 0.10 |
| 86 | Medium: a restored store that cannot answer a date | A backup did not carry `commit_times.bin`. `backup_to` (`crates/core-api/src/db.rs`) copied the WAL, the snapshot, the floor and the archives, and `RESTORE_FILES` (`crates/core-api/src/restore.rs`) named the same set; the commit-time map was in neither. A store restored from a backup had its history and not the map a read by date resolves through | **CLOSED** in 0.7.2 |
| 87 | Low: a request answered as if it had been understood | `POST /algo/pagerank`, `/algo/wcc` and `/algo/degree` dropped a field the config does not have without a word: `{"weight": "score"}` on PageRank answered 200 with unweighted scores, and `max_iter` for `max_iters` ran with the default (`PageRankConfig`, `WccConfig`, `DegreeConfig` in `crates/core-api/src/algo.rs`, deserialised with `#[serde(default)]` alone) | **CLOSED** in 0.7.2 |
| 88 | Low | More MCP arguments are replaced by a default, or dropped, when they are not the type asked for: `find_similar` drops the elements of `vector` that are not numbers, so `[1, "x", 0]` searches as `[1, 0]`; other tools' `limit`, `k` and `min` parse as row 74's did (`crates/server/src/mcp.rs`). And `create_rule`'s advertised schema omits `via_label`, `via_edge` and `via_dir`, which the tool accepts | **CLOSED** |
| 89 | Medium: a write that lands on the wrong node, pre-existing | A key a batch frees and then uses again resolved to the node the store still held it on. The rewrite of a batch to dense ids (`rewrite_wal_dense_inner`, `crates/core-api/src/db.rs`) asked the store for a key before it asked what the frame itself had done, and nothing is applied until the whole frame is rewritten. `[delete_node a, insert_node a, set_prop(a, …)]` lost the property; `[rename a→b, insert_node a, insert_edge(a, c)]` put the edge on `b`; `[rename d→b, rename a→d]` sent the rename's own `id` rewrite to the wrong node. The handle and a reopen agreed with each other, so it was a consistent wrong write, not a torn one. Reachable only from a batch built in Rust | **CLOSED** in 0.7.2 |
| 90 | Low | Left by the review of the 0.7.2 branch, each observed: the batch preview's `label_of` answers a reused key with the label of the node the store held it on, so `would_derive` can refuse for the wrong label; a batch refuses `[set_prop(a, g, 2), delete_edge(SAME, a, c)]` as rule-owned where two commits succeed, because a rule's retraction is not visible inside the batch that causes it; `count(true)` is an unbound variable and `n.flag > false` matches nothing without an error; `/algo/*` reads a JSON array as a config by position; the TypeScript client's `algo("wcc")` accepts a PageRank-typed config that the route now refuses; the invisible-character refusal does not cover U+00AD, U+2060, U+FE0F or the C1 controls | **DEFERRED** to 0.11 |
| 91 | High: a store that does not open, pre-existing | An open replayed the whole WAL over a snapshot that had kept it (`snapshot_with(keep_wal: true)`, `mushroomdb snapshot --keep-wal`, the snapshot `enable_multiplicity` and an auto-migration take), and applying a write to the state it produced is not always a no-op. After `rename_node(n, m)` the replayed insert of `n` made a second node, the replayed rename met its own result, and the open failed: `corrupt data: wal replay RenameNode n→m: duplicate node key: m`. After a delete and a reinsert of one key, the later writes were replayed onto the retired node and the store reopened with an older value, with no error. Reproduced on the released 0.7.1 | **CLOSED** in 0.7.2 for a snapshot 0.7.2 writes; one written earlier is recovered by hand |
| 92 | High: the same failure after a crash, pre-existing | A truncating or archiving snapshot writes `snapshot.bin` and then replaces `wal.bin`. A crash between the two leaves the new snapshot beside the old WAL, and the next open replays that WAL over the snapshot exactly as row 91's did: a rename, or a delete and reinsert, before the snapshot makes the store unopenable or wrong. Row 91's mark cannot be used here as it stands: the replacement WAL that normally follows can begin with the same bytes as the one it replaced, and frames skipped then would be writes lost | **CLOSED** in 0.8: an intent file written before the snapshot and emptied after the WAL is replaced |
| 93 | Medium: a read that never returns, pre-existing | A history read on a node renamed away and back again did not return. `build_key_alias_intervals` (`crates/core-api/src/db.rs`) follows a key back through the renames that led to it and kept one rename for each key, the last. After `a → b` and `b → a` each key was the other's predecessor and the walk went round for ever: `was_linked`, `node_history`, `edge_history` and `edges_at` on such a node, from any surface, the MCP `was_linked` tool included | **CLOSED** in 0.7.2 |
| 94 | High: a store that does not open, pre-existing | A node renamed onto a key that a deleted node once held made the next snapshot unreadable: `insert a`, `insert b`, `delete b`, `rename a→b`, any snapshot, and every open after it failed with `corrupt data: v8: labels section has 2 entries but id table has 1 total slots`. The snapshot was right. Its reader (`archived_to_idmap`, `crates/core-storage/src/v8/encode.rs`) rebuilt the key table by inserting each slot's key in order, and a retired slot whose key a lower, live slot now carried found the key present, allocated nothing, and retired the live node instead | **CLOSED** in 0.7.2: and a truncating or archiving snapshot already written this way opens again |
| 95 | High: wrong answers on any store that has snapshotted, pre-existing | Four writes acted on what was written since the last snapshot and not on what the snapshot holds. Deleting a node left the edges the snapshot held for it: `neighbors` of a survivor answered `corrupt data: topology id N has no key`, a pattern match returned a row with a missing end, `stats().edges` and degree views stayed high, and the next snapshot wrote the edges into its own base. Deleting a view left its property readable. A snapshot taken when no rule owned an edge carried the previous snapshot's provenance forward. An aggregate view created after a snapshot summed nothing for neighbours the snapshot held. In 0.7.1 and before | **CLOSED** in 0.7.2: and a store left with a deleted node's edges drops them at open |
| 96 | Medium: lost edge properties, pre-existing | A store's first snapshot moved the edge properties out of the handle to encode them, before the write that could fail (`snapshot_with`, the path with no earlier snapshot, `crates/core-api/src/db.rs`). When that write failed: a full disk: the handle went on with none: a rule's weight read as absent, and the next snapshot that worked wrote the loss down. A store that already had a snapshot was not affected | **CLOSED** in 0.8 |
| 97 | Medium: a reader that answers without a view's value, pre-existing | A view's property read through `reader()`: the lock-free reader, which the HTTP server answers a role token's `/query`, node, edges and neighbourhood reads from: was the value as of the last fold, not as of the commit the reader was taken at. A reader is the fold plus the commits since, replayed from their WAL records, and a view's value is in no record: the writer computes it. So for up to `FOLD_EVERY_K - 1` (63) commits a reader returned a node with no view property at all where the view was newer than the fold, an old count where it was not, and a deleted view's property where the fold still held it. Every other property in the same answer was current | **CLOSED** in 0.8 |
| 98 | Medium: reads by commit lost for good, nothing else, pre-existing | A store's first archiving snapshot wrote `wal.genesis`: the marker that lets a read by commit or date replay the archives: last, after `snapshot.bin`, the WAL's rename to its archive and the replacement WAL, and only when no snapshot had existed beforehand. A snapshot killed anywhere before that left a store on which every later snapshot found a `snapshot.bin`, could not tell it from a truncating one's, and never wrote the marker. From then on `asof`, `open_at` and `query … as_of` answered `out of range` for every commit in an archive, while `stats` printed `history: complete`, `verify` passed and nothing else was wrong. Reproduced by `kill -9` during `mushroomdb snapshot` and during the snapshot `mushroomdb mcp` takes at open: 4 of 45 kills | **CLOSED** in 0.8 |
| 99 | Low: a held connection, pre-existing | `GET /watch` wrote events to its WebSocket and never read from it (`write_events`, `crates/server/src/ws.rs`). A client's close frame was not answered, so the closing handshake did not complete and the client waited out its own timeout; the server held the connection's task and broadcast receiver until the next commit's write to the dead socket failed, which on an idle store is never. A ping went unanswered for the same reason | **CLOSED** in 0.8 |
| 100 | High: history destroyed and a read by commit answering wrongly, pre-existing | An archiving snapshot of a store that had nothing written to it since its last one archived the WAL anyway. An archive is named for the commit it ends at (`last archive + live frames`, `snapshot_with`, `crates/core-api/src/db.rs`), so with no frames the name was the last archive's and the rename put an empty file over it. `wal.genesis` stayed and the floor stayed 0, so the commit numbers were handed out again: after three inserts, two snapshots and one more insert, `asof --commit 0` answered a count of 4 for a commit at which the store held one node, `stats` said `history: complete`, and `verify` passed. Only a store with no full-text pair, property index or multiplicity declared: a declaration is re-emitted into the new WAL, which is then never empty. `mushroomdb snapshot` twice, a `serve --snapshot-every` tick on an idle store, and a graceful shutdown after one all did it | **CLOSED** in 0.8 |
| 101 | Low | Left by the review of rows 98 and 100, each observed and each a refusal, never a wrong answer: after an archiving snapshot is interrupted, `open_at` refuses the commits written since until a snapshot completes, though the interrupted one is a valid base; a snapshot with `keep_wal` and `archive_wal` both set records `wal_truncated=false`, so live-WAL commits are refused until the next archive; the empty-store snapshot failure is fixed by row 119; a refused read by commit reports a range that contains the commit, and `stats` says `history: complete` for a store whose archives cannot be read by commit; a kill between an archive's rename and the replacement WAL leaves a `wal.bin.tmp` | **DEFERRED** to 0.11 |
| 102 | Low: measured, not investigated | A one-hop Cypher read anchored on a key, `MATCH (p:Person)-[:KNOWS]->(q) WHERE key(p) = $k RETURN key(q) AS dst`, took 18.7 ms at 100,000 nodes, 80.3 ms at 300,000 and 281.6 ms at 1,000,000 (`dogfood/results/scale-memory-1m.md`), past the slow-query log's 250 ms. It grows with the label's size, so the key filter looks to be applied after a scan of the label rather than as a lookup. The answer was right | **CLOSED** in 0.10 |
| 103 | High: derived edges a read does not return, pre-existing | After a snapshot and a reopen, a rule's derived edges can be counted and not returned: `stats` says `edges=2` and the rule `e=2`, and `neighbors` returns neither. Two repros from the review of row 83's fix, both needing a snapshot and a reopen in the middle: two top-k rules over one edge type (`topk1` A→A overlap 0.3 `k=1`, `topk2` overlap 0.5 `k=2`; insert three nodes, snapshot and reopen, delete one, snapshot and reopen, change a tag); and a plain, a via-hop and a top-k rule over one edge type. The same on `main`; not with a plain reopen. The first repro does not happen with one top-k rule; the second has one. | **CLOSED** in 0.8.1 |
| 104 | Medium: an edge left behind, pre-existing | Deleting a via-hop rule's via node leaves the edge the rule derived through it: one via-hop rule `P→T` via `O`, insert `o`, `p`, `t`, `WORKS_AT p→o`, `delete_node(o)`, and `p->t` stays where a fresh build has none. Plain and top-k via rules alike. Possibly what row 50 counts | **CLOSED** in 0.8.1 |
| 105 | Medium: an edge never derived, pre-existing | A via-hop rule that links a label to itself misses edges on insert: with only that rule, insert `P n0`, `O n2`, `WORKS_AT n0→n2`, then `P n5`, and `n0->n5` is not derived until `rebuild_rule`. Evaluating the new node as a source retracted the edge into it that another source had just derived, so the result depended on the order nodes were evaluated in. 48 of 80 fuzz runs diverged, on `main` too | **CLOSED** in 0.8.1 |
| 106 | High: an edge counted and not there, pre-existing | Deleting the node a KeyMatch top-k rule's source names re-picked that node: rule `A→A` KeyMatch on a list field, `k = 1`, `s` names `[n7, n0]`; `delete_node(n0)` left `neighbors(s)` empty while `stats` counted the rule's edge, where `n7` should have been promoted. The backfill read its candidates by key, and the node being deleted still answers to its key during the delete; the edge was re-added with provenance and then swept from the graph | **CLOSED** in 0.8.1 |
| 107 | High: stores already damaged by row 103, pre-existing | A store snapshotted while two rules owned one edge (row 103) keeps both owners and a wrong edge count: the snapshot's `edge_count` is carried forward arithmetically and never recounted, a write can still remove an edge one of the rules counts, and neither `rebuild_rule` nor a snapshot repairs it. The review of row 103's fix found the stats count off from the edges present in 66, 139 and 51 of 200 fuzz runs on `main` | **CLOSED** in 0.8.2 |
| 108 | Low | After a snapshot, `insert_edge` of an edge a rule owns answers `Ok(false)` (already there) where a store with no snapshot answers the `RuleOwned` error that tells the caller a rule holds it. Found by the review of row 103's fix; the same before it | **CLOSED** in 0.9.1 |
| 109 | Low | A tombstone over an edge the snapshot does not hold under-counts the live edge count: `corrected_edge_count` (row 107) computes the base's rows minus tombstones plus the overlay, and a rule's retraction of an edge absent from the base still records a tombstone, so `stats().edges` reads one low per such tombstone until the next snapshot recounts. Probe: `stats.edges` = 0 with 1 edge present; 2 of 60 `full-topk` cross-version fuzz runs ended one low. Fix: do not record a tombstone when the base does not hold the edge (`!base_has_out_edge`). Found by the review of row 107's fix | **CLOSED** in 0.9.1 |
| 110 | Low | `delete_node`, as the first write after a clean open of a snapshotted store, reports the wrong counts: two rule-derived edges come back as `DeleteReport { manual_edges: 2, derived_edges: 0 }`, the same on 0.8.1. The commit itself goes through `log_then_apply_with`, which loads the snapshot's sections and provenance first, so row 107's dedup does run; it is the report, computed before that, that reads unloaded provenance. Found by the review of row 107's fix | **CLOSED** in 0.9.1 |
| 111 | Low | A store where 0.8.0 already lost the edge (the losing write ran before 0.8.2) is not repaired by row 107's fix: provenance still names a rule as the triple's owner (the rule counts the edge) but the graph no longer holds it, and the dedup pass, which only removes second owners, has nothing to correct. Deferred fix: at the first write after open, drop provenance triples whose `(etype, src, dst)` is absent from the current topology and re-evaluate their source nodes against all rules. Found by the review of row 107's fix | **CLOSED** in 0.9.1 |
| 112 | Low | `open_at` on a store snapshotted while two rules owned one edge (row 107) does not deduplicate provenance: an as-of handle decodes the snapshot whole, not through the path that runs row 107's repair, so after `delete_rule` of one owner it shows neither rule's edge while the live handle keeps the other's. Found by the review of row 111's fix; the same on 0.9.0 | **CLOSED** in 0.9.2 |
| 113 | Low | A top-k rule's edge that 0.8.0 removed while no rule's provenance named it is not re-derived until its source changes; `rebuild_rule` repairs it. Row 111's repair finds only edges a rule still counts. 6 of 420 stores in the review's cross-version fuzz | **CLOSED** in 0.9.2 |
| 114 | Low | `db.reader().node_edges` reports `derived: false` for every rule-derived edge, on a store with no snapshot too. Found by the review of row 111's fix; the same on 0.9.0 | **CLOSED** |
| 115 | Low | `forget` of a property, as the first write after opening a store where 0.8.0 lost edges (row 111), reports `derived_edges: 0` where a fresh build reports 2: it compares the node's derived edges before and after the write, and the before is read ahead of the commit's repair. Found by the review of row 111's fix | **CLOSED** in 0.9.2 |
| 116 | Medium: performance, unreleased | Row 113's repair ran at every open of a store with a top-k rule whose sources hold fewer edges than its cap: every agent-memory store: building every rule index during WAL replay: open +24 ms (+36 %) at 60k nodes, +75 ms (+44 %) at 150k, on `main` after #72. Found by measuring before the 0.9.2 tag | **CLOSED** in 0.9.2 |
| 117 | Low | The lock-free reader (HTTP read routes) can miss a derived edge that one batch retracts and re-derives, until the next reload. Present in released 0.9.x | **CLOSED** |
| 118 | Medium: performance, present in released 0.9.2 | `ingest` and `write_batch` are quadratic in the batch size: validating each node insert walked every entry the batch had already recorded (`MutPreview::note_insert_node`, `retain` over the whole overlay), and `note_delete_node` and the rename migration did the same. 100,000 nodes in 50,000-row batches took 41 s (2.4k nodes/s); 200,000 nodes at `--batch-size` 500/2,000/10,000 took 7.6/4.6/12.9 s. Found by the first throughput run of `mushroomdb import` | **CLOSED** in 0.10 |
| 119 | Low, present in released 0.9.x | A snapshot of a store that has never committed fails: `snapshot_with` with `archive_wal` (the default of `mushroomdb snapshot` and of every automatic snapshot) renamed a `wal.bin` that does not exist, after writing `snapshot.intent`, so `mushroomdb snapshot <fresh-dir>` exits "No such file or directory" and leaves the intent behind | **CLOSED** in 0.10 |
| 120 | Low | CSV import: relationship property columns are not supported. Edges carry no user properties in the engine, so `mushroomdb import` refuses a relationships file with a property column rather than dropping the values. The engine half is done in 0.10: QL-RP gives edges user properties in the write path and the WAL (`SetEdgePropId` / `RemoveEdgePropId`, V11 records 28 and 29, written by Cypher `CREATE`/`MERGE` maps and `SET`/`REMOVE r.p`). The import still refuses the columns: mapping them onto those records, and carrying them in the JSONL export, is what remains | **CLOSED** in 0.10.5: `mushroomdb import` takes typed property columns on a relationships file, and the JSONL and CSV exports carry them back |
| 121 | Medium, present in released 0.9.x | `load_from_disk` reads `snapshot.bin` first but takes `snapshot_ident` only after the WAL replay (db.rs, after `wal_frames_written` is set). A peer that completes both renames of a WAL-replacing snapshot in between leaves the handle with the old snapshot's state plus the new snapshot's baseline WAL, recorded under the new identities, and no later staleness check or refresh can tell. The 0.10 WAL-file identity check (HO-07) does not close it, since that identity is also taken after the rename. Found by the second re-review of HO-07. Owner: engine follow-up | **CLOSED** in 0.10.2 |
| 122 | Medium, present in released 0.9.x, non-Unix only | On Windows and other non-Unix platforms there is no WAL-file identity: `file_ident` returns `None` (core-storage/src/fs.rs), so `refresh_checking(true)` in `enter_write_scope` compares `None` with `None`. A peer that replaces `wal.bin` with a file of exactly this handle's cursor length, with the snapshot unchanged, is invisible to the length checks; the handle's next write appends frames encoded against the old file, and the store then fails to open (`Corrupt`). Unix is covered by the HO-07 inode check. Found by the fourth re-review of HO-07. Owner: engine follow-up; fix is a platform identity (Windows file index via `GetFileInformationByHandle`) | **CLOSED** in 0.10.3 (Windows); gap remains on other non-Unix platforms (e.g. wasm) |
| 123 | Medium | An equality index (`enable_index`) over a property a view owns answers from stale postings until the next open: a view writes its property inside `apply` without passing `prop_index`, so with a Degree view `deg` on `User`, `MATCH (n:User) WHERE n.deg = 1` returns 0 rows live and 1 after a reopen. A range index over a view property is refused both ways (0.10 TY-8), and so is a unique constraint (TY-5); the equality index was not. Found by TY-8 | **CLOSED** in 0.10 (TY-5b) |
| 124 | Medium, present in released 0.9.x | The lock-free reader answers a weighted rule's edge score as `null` for every score written since its last fold: a rule writes `weight_prop` straight into the edge-property overlay with no WAL record, and `CommitDelta` carried no edge properties. Reached through role-token `POST /query` and the public `SharedDb::reader()` / `ReaderSnapshot::query`. Found by TX-5's e2e run | **CLOSED** in 0.10 |
| 125 | Medium | The equality index keyed values by variant, so `= 2` through the index found the `Int` 2 and missed the `Float` 2.0 (and `0` missed `-0.0`) that a scan's `values_equal` finds: declaring an index changed a query's answer. Pre-0.10; made reachable through range indexes by TY-8. Found by the TY-8 review | **CLOSED** in 0.10 (TY-8) |
| 126 | Low: performance, present in released 0.9.2 | The first write after a fold copies store structures (the index, the column store) under the write lock: a one-off cost per fold that scales with the store, not per commit. TX-1b reduced it by no longer sharing the full-text index. | **CLOSED** in 0.10 (TX-7) |
| 127 | Medium, present in released 0.9.x | `serve` on a data directory the process cannot write reported `store is busy: write lock held by another process`. `SharedDb::write()` turned the I/O error from creating `LOCK` into "lock denied" with `unwrap_or(false)`, so the first write answered `Busy` and an operator went looking for a second process that did not exist. Found while writing the deploy templates (HO-12) | **CLOSED** by HO-12b in 0.10 |
| 128 | Low, present in released 0.9.x | `SET n.id` changes the id property without renaming the node key, so the two diverge: a node keyed `alice` can carry `id = 'mallory'`, and `rename_node` only moves `id` along when it still equals the key. Closed by QL-06: on a node whose `id` equals its key, the engine refuses, on every write path (Cypher, `set_prop`, `set_props`, batches, CAS, upsert, HTTP, Python), setting `id` to another value and removing `id`; writing the key is accepted. A node whose `id` differs from its key, or that has none, is not covered | **CLOSED** |
| 129 | Medium, present in released 0.9.x | Plain `MATCH … SET n.f = expr` evaluates every SET value once, against the state before the statement, so it reads stale values within a row (`SET n.v = 10, n.w = n.v + 0` sets `w` to the old `v`) and across rows (`MATCH (n:C), (m:D) SET n.count = n.count + 1` adds 1, not one per row): updates are lost with no error. Closed by QL-09b: each value that reads a node property is evaluated as its row is written, against the statement's own writes, in `SET n.f = expr` and `SET n += / = {…}`. A value that reads both a node and a relationship variable keeps the old column path | **CLOSED** |
| 130 | Low: performance | A single statement (or batch) that both creates nodes and edges and deletes nodes commits superlinearly: 815 ms at 20k rows, 711 ms of it in `commit_batch`. Pure create or pure delete batches are linear. | **CLOSED** in 0.10 (TX-7) |
| 131 | Medium, present in released 0.9.x | `RETURN DISTINCT`, `count(DISTINCT …)` and grouping built their key with a function that returned the null key for every list and map, so all lists (and all maps) in a column were one value: `RETURN DISTINCT n.tags` over 1000 different lists returned 1 row, and `RETURN n.tags, count(*)` made 1 group. Closed by QL-07: a list or map key is encoded recursively with the scan's equality (`[2]` = `[2.0]`, `[0]` = `[-0.0]`, `Int`s past 2^53 stay apart, two `DateTime`s at one instant are equal, nulls group together), and a number used directly as a key now follows the same rule (`0` and `-0.0` are one value; `Int`s past 2^53 no longer merge) | **CLOSED** |
| 132 | High: wrong rows, present in released 0.9.x | A variable-length hop ignored its destination's label and inline properties: `MATCH (a)-[*1..3]->(b:Person {active: true})` returned every node reachable within three hops, of any label and any `active` value, with no error. The same held for a `shortestPath` destination's pattern label and properties. Writes driven by such a MATCH landed on the same wrong nodes: `MATCH … SET` changed every reachable node, and `…-[*1..3]->(b:Person {active: false}) DETACH DELETE b` deleted every reachable node (data loss). Confirmed on v0.9.2. Found by QL-07. Closed by QL-VL: the end node of every variable-length hop is checked against its label and properties (nodes in between are not), in every hop form, mid-pattern, in `OPTIONAL MATCH` (which also failed with "unsupported op" before) and with a named path | **CLOSED** in 0.10 (QL-VL) |
| 133 | Medium, present in released 0.9.x | WHERE evaluated NOT two-valued: `NOT (null)` kept the row. A comparison with a null side read as false, and `NOT` turned that into true, so `WHERE NOT n.x = 1` returned the nodes with no `x`, and `NOT (a AND null)` kept a row whose `a` was true. Closed by QL-BX: WHERE, `CASE WHEN` and a list comprehension's `WHERE` evaluate every predicate three-valued, as a projection does, and keep a row only when it is true | **CLOSED** |
| 134 | High: wrong rows and wrong writes, present in released 0.9.x | Relationship uniqueness did not span a MATCH clause. A variable-length hop checked its edges only against its own walk, so `MATCH (a)<-[*1..1]-(b)-[:X]->(c)` over the single edge `n3 -X-> n1` returned a row that used that edge twice (the fixed-hop form returned nothing), and a named path over such a pattern listed one relationship twice. A fixed hop checked against every relationship already in the row, earlier clauses included, so `MATCH (a)-[r]->(b) MATCH (c)-[s]->(d)` over one edge returned nothing where openCypher returns one row, and `OPTIONAL MATCH` could not rebind an edge an earlier `MATCH` bound. Writes driven by such a MATCH landed on the wrong nodes: over `a -> b -> c -> d`, `MATCH (s {id: 'b'})<-[*1..2]-(x)-[:R]->(y) DETACH DELETE y` deleted `b`. Confirmed on v0.9.2. Found by the QL-VL review. Closed by QL-RU: every hop (fixed, variable-length, shortest path) skips the edges the earlier hops of its own MATCH clause bound, comma-separated parts included, and nothing from other clauses | **CLOSED** in 0.10 (QL-RU) |
| 135 | Medium, present in released 0.9.x | IN flattened list-valued elements: an element of the right-hand list that was itself a list counted its own elements, so `n.x IN [$l]` with `$l = [1, 2]` matched `x = 1`, and `n.tags IN [$t]` never matched a node whose `tags` equals `$t`. `IN $l` and `IN [$l]` built the same tree. Closed by QL-BX: the right-hand side of IN is one list-valued expression (an additive expression, as in openCypher) and its elements are compared whole | **CLOSED** |
| 136 | Low, present in released 0.9.x | Index declarations can be lost in an archive crash window on non-V11 stores. A history-preserving snapshot renames the WAL to an archive and then writes the baseline WAL that re-declares the store's indexes; a crash between those two filesystem calls leaves a store whose snapshot does not carry its equality index declarations, so the reopened store has lost them. Row 22 removed every fallible call from that window, and the V10 stamp recovers the multiplicity opt-in, but nothing recovers an index declaration. V9 bytes must stay byte-identical to 0.9.2, so the fix applies only to V11 stores: TY-12's section 18 carries the declarations there | **DEFERRED**: closed on V11 stores by TY-12; V9/V10 stores keep the window |
| 137 | Low: performance, present in released 0.9.2 | The first commit after a fold that writes an edge (an edge insert or delete, or a rule deriving one) copies the whole topology overlay under the write lock: about 77 ms on a 1M-node store with 2M edges and no snapshot. Row 126 removed the copy from commits that write no edge. | **DEFERRED** to 0.11 |
| 138 | High: 0.10 release blocker, introduced in 0.10 (HO-07), never released | The backup chain had no store identity. Manifests named no lineage and were keyed by `commit_seq` alone, and resume reused archives on a matching number and length. A different or rewound store on a reused prefix therefore lost its backup: retention deleted its lower-sorting manifest and the objects only that manifest named, and `LATEST` was left dangling while health said OK. It also overwrote the other store's manifests at equal `commit_seq`. Worse, it built a restore point that listed another store's same-sized archive and still verified. HO-08's lease polling made this an automatic path. Found by the HO-08 review | **CLOSED** in 0.10 (HO-10): both restore paths give the restored store a new lineage; tests in `crates/backup/tests/boot.rs` and `restore_on_boot_empty_dir` (see below) |
| 139 | High: silent wrong rows, present in released 0.9.x (since 0.2.0) | A filtered scan with LIMIT and no ORDER BY (`MATCH (n:L) WHERE n.f <op> <literal> RETURN … LIMIT k`, with or without SKIP, `<op>` any of `=`, `<>`, `<`, `<=`, `>`, `>=`; on 0.9.x `=` only when the filtered node is not the first the MATCH scans, as in `MATCH (m:M), (n:L) WHERE n.f = 3 … LIMIT k`) runs the fused scan-and-filter, whose column handle read the overlay and never the snapshot base, so it dropped every node whose value a snapshot held: two nodes, `snapshot()`, a third, and `WHERE n.val <> 3 … LIMIT 5` returned only the third. Confirmed on v0.9.2. Found by TY-10. Closed by QL-FS in 0.10, and in 0.9.3 by the backport (`ColumnsView::view_column`): the column handle reads what a property read reads: the layer (0.10), the overlay, the tombstones, then the base | **CLOSED** in 0.9.3 and 0.10 (QL-FS) |
| 140 | Low, introduced in 0.10 (TX-4), present in released 0.10.x | A transaction begun by a role token or a `read`-tier key cannot write. `Transaction` has no authz-aware commit, so an HTTP `/tx` transaction (and, by the same engine, a Bolt `BEGIN`) for such an identity reads through the role's mask on its begin snapshot and refuses any write with 403. `/query` lets a role with a write scope write; a transaction does not. Fail-closed and documented, never wider than the role | **CLOSED** in 0.10.4: a role token with a write scope writes in a transaction exactly as `/query` lets it; a `read` key and a role with no write scope stay read-only |
| 141 | High: 0.10 regression, introduced in 0.10 (HO-07 × HO-01), never released | `serve --tls-cert/--tls-key` panicked building the TLS config: two rustls crypto providers compiled, none installed. HO-01's image builds the CLI with `--features tls`, whose axum-server brings rustls's aws-lc-rs provider; HO-07's backup client (object_store, reqwest) brings ring. With both compiled in rustls has no default provider, and `RustlsConfig::from_pem_file` (`ServerConfig::builder()`) panicked in the HTTP task, so the image could not serve native TLS. 0.9.2 had only aws-lc-rs in the CLI's graph and shipped no TLS build. Found in TX-16. Closed by TX-16: HTTP and Bolt build their config with `server::load_server_config`, which uses the installed provider, else aws-lc-rs; tests that install no provider pin it, and CI now builds the TLS binary | **CLOSED** in 0.10 (TX-16) |
| 142 | Low, introduced in 0.10 (HO-04 × TX-16), never released | A key revoked by a `keys.json` reload (`SIGHUP`) keeps working on an already-open Bolt connection until it closes. A Bolt connection authenticates once, at `HELLO`, and keeps the identity it resolved then; HTTP resolves the key on every request and refuses it on the next one. Documented in `docs/site/bolt.md` (Scoped access, "Revoking a credential") | **CLOSED** in 0.10 |
| 143 | Low: missing counter, introduced in 0.10 (QL-09b), never released | No write result counted the relationships a statement created. `UNWIND … MATCH (a), (b) CREATE (a)-[:K]->(b)` created the edge and reported `created = 0`, and a `MERGE` that created only a relationship reported nothing. That count is correct under the documented meaning of `created` (nodes inserted, as on 0.9.x), but there was no relationship counter beside it. On v0.9.2 (checked with `git show v0.9.2:crates/core-api/src/db.rs`, `exec_create`) neither `UNWIND` writes nor relationship `MERGE` existed. Its one edge-creating path, `CREATE (a:L {…})-[:K]->(b:L {…})`, reported `created = 2` with nothing for the edge. Found by the QL-12 review. Closed by QL-CX: the write row gains a fourth column, `relationships_created` (after `created`, `properties_set` and `deleted`, which keep their positions and meanings), filled on every create path: `CREATE`, `MERGE`, `UNWIND … CREATE/MERGE`, `MATCH … CREATE/MERGE`, and `CREATE` and `MERGE` inside a transaction (the `UNWIND` and `MATCH … CREATE/MERGE` forms are refused inside a transaction in this build). Tests: `row_143_every_create_path_counts_its_relationships` and `row_143_a_transaction_counts_its_relationships_too` in `crates/core-api/tests/ql_cx.rs`, plus `relationships_created` assertions beside the `created` ones in `cypher_merge_edge.rs`, `cypher_writes.rs` and `ql_09b.rs` | **CLOSED** in 0.10 (QL-CX) |
| 144 | Medium: refused statement, introduced in 0.10 (TX-1, QL-09b, QL-CX), never released | Inside a transaction (Rust `begin_transaction`, HTTP `/tx`, Bolt `BEGIN`, so every driver's managed write transaction) the per-row write forms were refused with `not supported in mushroomdb 0.10 inside a transaction: …`: `MATCH … CREATE` / `MATCH … MERGE` and `UNWIND … <write>` (the transaction refused `WriteStatement::UnwindWrite`, because the per-row executor read `GraphDb`, not the transaction's layered view), and also `MATCH … SET n = {…}` / `SET n += {…}`, `MATCH … SET … RETURN` and `MATCH … REMOVE … RETURN`. So "find two nodes, connect them": `MATCH (a {id: $a}), (b {id: $b}) CREATE (a)-[:K]->(b)`: failed over Bolt `BEGIN`; only auto-commit `RUN` ran it. Transactions are new in 0.10, so no release had it. Found by the QL-CX review. Closed by TX-MW: the per-row executor and the `MATCH … SET` / `REMOVE` executors compute their ops over a `RowSource` (the store, or the transaction's base snapshot with its buffer laid over it), and the transaction buffers those ops instead of committing them, so every form runs with auto-commit's results and counts. Tests: `crates/core-api/tests/tx_mw.rs` (a randomized differential of the same statements auto-commit vs inside one transaction, read-your-write, rollback, conflict on the same pair, constraint at commit), `crates/server/tests/http_tx.rs::match_then_create_connects_two_nodes_inside_a_transaction`, `crates/bolt/tests/tx.rs::begin_match_create_commit_connects_two_nodes` | **CLOSED** in 0.10 (TX-MW) |
| 145 | Medium: wrong values, introduced in 0.10 (TX-1), never released | Inside a transaction, `MATCH … SET` evaluated every value against the state before the statement, not against the statement's own earlier rows and items as auto-commit does. Over four rows matching one node, `MATCH (n {id: 'a'}), (m:Person) SET n.v = n.v + 1` added 1, not 4; `SET n.v = 10, n.w = n.v + 0` set `w` from the old `v`. The transaction's own `stage_match_set` projected each value in the MATCH query. Found by TX-MW's differential. Closed by TX-MW: the transaction computes `MATCH … SET` through the auto-commit executor (`match_set_ops` over the transaction's `RowSource`). Test: `match_set_reads_its_own_earlier_rows_inside_a_transaction` in `crates/core-api/tests/tx_mw.rs` | **CLOSED** in 0.10 (TX-MW) |
| 146 | Low: wrong counter, introduced in 0.10 (TX-1), never released | Inside a transaction, `MATCH … DETACH DELETE` counted an edge between two nodes the statement deleted twice in `deleted` (once from each end); auto-commit deletes the nodes in turn and counts it once. Data correct. Found by TX-MW's differential. Closed by TX-MW: `stage_match_delete_node` counts an incident edge only when neither end was deleted earlier in the statement. Test: `row_146_an_edge_between_two_deleted_nodes_is_counted_once_in_a_transaction` in `crates/core-api/tests/tx_mw.rs` | **CLOSED** in 0.10 (TX-MW) |
| 147 | Low: wrong counter, present in released 0.9.x (checked against v0.9.2) | `DETACH DELETE` of a node with a self-loop counted the loop as two deleted relationships: `delete_node` summed the node's Out and In neighbour lists, and a self-loop is in both, so `DeleteReport.manual_edges`, the `deleted` column of `MATCH … DETACH DELETE`, Python `delete_node` / `forget` (`manual_edges`) and the MCP task report were one too high per self-loop. Present since self-loops existed (v0.9.2 `delete_node` computes the same sum); counter only, data correct. Found by the TX-MW review. Closed by TX-MW: the In list skips the node itself, so a self-loop is counted once on every delete path (auto-commit, `delete_node`, and inside a transaction). Test: `row_147_a_self_loop_is_deleted_once` in `crates/core-api/tests/tx_mw.rs` | **CLOSED** in 0.10 (TX-MW) |
| 148 | Medium: wrong wire type, introduced in 0.10 (TX-3, TX-6), never released | Over Bolt, a bare node variable came back as its key string and a bare relationship variable was refused (`cannot return relationship variable 'r' bare`), so the official drivers got no Node, Relationship or Path structure (W3 §3.3): `record["n"]["name"]` and `record["r"].type` failed, and TX-18's `streaming` scenario failed in both drivers. Found by TX-18. Closed by TX-NS: a result column that is a bare node, relationship or path variable carries its kind (`ResultSet::column_kind`), and a query run inside `with_entity_detail` (as every Bolt statement is) carries the element behind each cell, read from the view the statement ran on, so a role's mask and a transaction's own writes apply; Bolt sends Node `0x4E`, Relationship `0x52` and Path `0x50` in the 5.0 or 4.4 shape, with element ids `n:<key>` and `r:<type>\|<start>\|<end>`. A fixed relationship variable may now be returned bare, carried by `WITH` and listed by `RETURN *`; it renders on HTTP and in Python as the `{type, start, end}` map a path's relationship is, and `RETURN n` is still the key string there. Tests: `crates/core-query/src/cypher/tests/tx_ns.rs`, `crates/core-api/tests/tx_ns.rs`, `crates/bolt/tests/structures.rs`; TX-18's driver scripts pass 12/12 with both drivers | **CLOSED** in 0.10 (TX-NS) |
| 149 | Low: missing summary, introduced in 0.10 (TX-3), never released | A write's closing Bolt `SUCCESS` carried no `stats`, so a driver's `summary.counters` read zero for every write (`contains_updates` false), and the engine counted nothing finer than the write row: `deleted` mixed nodes and relationships, and a `CREATE` or `MERGE` counted no properties. Found by TX-18. Closed by TX-NS: every write path (auto-commit and inside a transaction, `RETURN` or not, DDL included) records `WriteStats` on its result: nodes and relationships created and deleted apart, properties set (including those a new node is written with), labels added, indexes and constraints added and removed; Bolt sends the counters that moved under the names drivers read. The write row keeps its columns and meanings. Tests: `every_write_statement_reports_exact_stats` and `a_transaction_reports_the_same_stats_as_auto_commit` in `crates/core-api/tests/tx_ns.rs`, `a_write_success_carries_its_counters` in `crates/bolt/tests/structures.rs` | **CLOSED** in 0.10 (TX-NS) |
| 150 | Low: wrong counter, present in released 0.9.x (checked against v0.9.2) | A plain `MERGE … ON CREATE SET …` / `ON MATCH SET …`, node or relationship form, reported `properties_set = 0` in its write row though it set properties; `UNWIND … MERGE` counted them. On v0.9.2 (`git show v0.9.2:crates/core-api/src/db.rs`, `exec_merge`) the row is built with a literal 0 in that column. Counter only, data correct. Found by QL-PM. Closed by TX-NS: `exec_merge`, `exec_merge_edge` and the transaction's `stage_merge` / `stage_merge_edge` count the `ON CREATE` or `ON MATCH` items they apply, so every path agrees with `UNWIND … MERGE`. Test: `row_150_merge_set_items_are_counted_in_properties_set` in `crates/core-api/tests/tx_ns.rs` (auto-commit and inside a transaction) | **CLOSED** in 0.10 (TX-NS) |
| 151 | Low: reported inconsistency, not reproduced; introduced in 0.10 (QL-06, QL-PM) if at all, never released | Reported by the QL-PM review: `SET n += $props` / `SET n = $props` (plain, `ON CREATE` / `ON MATCH`, `UNWIND` form) with an `id` key on a name-keyed node writes an `id` that differs from the key, while `SET n.id` is refused (the id≡key rule, row 128). Checked by QL-RP on the 0.10 branch (base `2bc2498`), auto-commit and inside a transaction: every map form gives the answer `SET n.id` gives. On a node whose `id` equals its key, every form: `SET n.id`, `SET n += $m`, `SET n = $m`, `MERGE … ON MATCH SET n += $m`, `MERGE … ON CREATE SET n += $m`, the `UNWIND` form: refuses a diverging `id` (`cannot change the key property `id` …; renaming a node is rename_node`) and writes nothing. On a name-keyed node (`MERGE (:P {name: 'x'})`, no `id` equal to its key) `SET n.id` and the map forms alike store `id` as an ordinary property, which is the documented rule (row 128, `query.md`): a node whose `id` differs from its key, or that has none, treats `id` as an ordinary property. v0.9.2 has neither the map forms nor the id≡key rule (`git show v0.9.2:crates/core-query/src/cypher/ast.rs` has no `MatchSetMapStmt`; `git show v0.9.2:crates/core-api/src/db.rs` has no `id_mirrors_key`), so no release had it. No code change; the parity is pinned. Test: `row_151_map_forms_and_set_id_give_the_same_answer` in `crates/core-api/tests/ql_rp.rs` | **CLOSED** in 0.10 (QL-RP): not a defect, pinned |
| 152 | Low, introduced in 0.10 (TX-NS), present in released 0.10.x | Over Bolt, a node or relationship nested anywhere but a bare column or a one-kind list arrives as its key or `{type, start, end}` map, not as a graph structure: inside a map built in the query (`RETURN {who: n}`), in a list that mixes kinds or values (`[n, r]`, `[n, 1]`), in a list of lists (`collect([a, b])`), or through a computed value (`head(collect(n))`, `coalesce(n, m)`, `CASE … THEN n`). The column kind is worked out from the plan, and these positions have no single element kind to name. Bare columns, `collect(n/r/p)`, `[a, b]` of one kind and `p.nodes` / `p.relationships` are structures (TX-NS). Documented in `docs/site/bolt.md` (Nodes, relationships and paths, "Lists") | **CLOSED** in 0.10.5 |
| 154 | Low: wrong values, present in released 0.9.x (by code identity with v0.9.2) | A retracted rule's saved edge weight came back live, then vanished at the next snapshot. With two weighted rules over one edge type: `ra` (weight `wa`) owning an edge, `rb` (weight `wb`) also matching it: a snapshot archives `wa`; when `ra` retracts and `rb` claims the edge, `ra`'s `remove_edge` tombstones the key and `rb`'s `EdgeProps::set` cleared the tombstone, so the live read showed `wa = 1.0` beside `wb`, for a rule that no longer owned the edge. The next snapshot's merge emitted the overlay entry alone, so the same read then gave `wa = null`: the answer changed across a snapshot. The mechanism is the same in v0.9.2 (`git show v0.9.2:crates/core-storage/src/edge_props.rs`, `set` removes the tombstone; `v8/seam.rs` `EdgePropsView::get` falls through to the base after the tombstone check; `edge_props_merge_to_data` is byte-identical to 2bc2498's; the retract-then-claim path is in `core-rules/src/engine.rs`), reproduced on 0.10 base `2bc2498` by the QL-RP review; not run on a v0.9.2 binary. Found by the QL-RP review. Closed by QL-RP: `EdgeProps::set` keeps a tombstone (the entry is then the edge's whole map), and the snapshot merge lays an untombstoned overlay entry over the archived one field by field, as every read does. Test: `row_154_a_retracted_rules_weight_does_not_reappear_across_a_snapshot` in `crates/core-api/tests/ql_rp.rs` (live, after a snapshot, after a reopen) | **CLOSED** in 0.10 (QL-RP) |
| 155 | Low: missing event, introduced in 0.10 (QL-RP), present in released 0.10.x | A relationship-property write from Cypher (`CREATE`/`MERGE` with a relationship map, `SET r.p`, `SET r += …`, `SET r = …`, `REMOVE r.p`) emits no mutation or subscription event, so `/watch` and `/subscribe` consumers do not see it: the engine applies `SetEdgePropId` / `RemoveEdgePropId` without a `MutationEvent` or `DbEvent` variant to carry them. The write itself is durable and visible to every read. Found by the QL-RP review (M4) | **CLOSED** in 0.10.5: a relationship-property write emits `edge_prop_set` / `edge_prop_removed` on `/watch` and `/subscribe`; adding them to `DbEvent` is a breaking change, noted in the changelog |
| 156 | Low: refused query, introduced in 0.10 (QL-03e), present in released 0.10.x | `elementId()` accepts only a bare node or relationship variable: `elementId(startNode(r))` and `elementId(nodes(p)[0])` are refused, so a node reached through a function or a list index has no element id in Cypher. `elementId(n)` / `elementId(r)` on a variable work and match the Bolt structures' `element_id`. Loud, not wrong results | **CLOSED** in 0.10.5 |
| 157 | High: silent wrong results, present in released 0.9.x (checked against v0.9.2) | `sum`, `avg`, `min` and `max` over a bare variable (`UNWIND [1,2] AS x RETURN max(x)`, or a variable carried through `WITH`) returned null: the accumulator had an arm for a property argument and none for a variable, so every row fell to the catch-all arm and contributed nothing. `count`, `collect`, `stDev` and the percentiles already read a variable. `min` / `max` also skipped every non-number, so they returned null over strings even for a property. Found by QL-10's TCK run (Aggregation2). Closed by QL-AG: the four read a scalar variable as they read a property, `min` / `max` order any non-null value, and a node, relationship or path argument is a named error | **CLOSED** in 0.10 (QL-AG) |
| 158 | Medium: wrong result type, present in released 0.9.x (checked against v0.9.2) | `sum` of integers returned a float (`sum` over `10`, `20` gave `30.0`): the accumulator was one `f64`, so an all-integer sum had the wrong type and lost exactness above 2^53. openCypher returns an integer for all-integer input and a float once any input is a float. Closed by QL-AG: integers add exactly as `i64`, an overflow is the error `sum(): integer overflow`, and a float anywhere makes the result a float; `avg`, `stDev` and the percentiles stay float, as openCypher has them | **CLOSED** in 0.10 (QL-AG) |
| 159 | Low: refused query, present in released 0.9.x (checked against v0.9.2) | An aggregate's argument must be a variable, `var.field` or `*`: `max(x + 1)`, `max(1)` and `max($p)` are parse errors (`expected variable or '*' in aggregate argument`). Loud, not wrong results. Needs expression arguments in `AggArg` and in every site that reads one (`distinct_value`, `stat_input`, variable interning, column naming) | **CLOSED** in 0.10.4: an aggregate takes any expression; a nested aggregate and `rand()` inside one are refused by name |
| 160 | Medium: wrong results, present in released 0.9.x (checked against v0.9.2) | Comparing two booleans with `<`, `<=`, `>` or `>=` gave null: `RETURN false < true` was null, `WHERE n.flag > false` dropped every row, and `min` / `max` over a boolean property gave null. openCypher orders `false` before `true`, and `ORDER BY` already did. `filter::is_orderable_pair` had no `(Bool, Bool)` arm, and the `min` / `max` accumulators took numbers only. On v0.9.2 (`git show v0.9.2:crates/core-query/src/filter.rs`) `is_orderable_pair` is numbers and strings only and `eval_cmp` returns false for any other pair, so a `WHERE` dropped the row; `git show v0.9.2:crates/core-query/src/cypher/exec.rs` keeps `min` / `max` to `numeric_val`. Found by QL-10 (the TCK's Quantifier7 [3]). Closed by QL-VE: `is_orderable_pair` orders two booleans, the range index orders a `Bool` bound the same way (`OrderClass::Bool`), and `min` / `max` order booleans (QL-AG's `fold_extreme`, kept at the bundle-19 merge in place of QL-VE's property-only change, orders any non-null value). Tests: `row_160_booleans_order_false_before_true` in `crates/core-query/src/cypher/tests/ql_ve.rs`; `filter::tests::int_float_eq_and_numeric_str_ordering`; `a_range_matches_its_class_as_the_scan_does` in `crates/core-storage/src/range_index.rs`; `index_matches_scan` (the index and the scan agree on boolean bounds); TCK Quantifier7 [3] (5 scenarios) passes | **CLOSED** in 0.10 (QL-VE) |
| 161 | Low: wrong values, introduced in 0.10 (QL-TF), never released | `date.statement()` / `date.transaction()` (and the `localdatetime.` and `datetime.` forms) read the clock on every call instead of holding one instant per statement or transaction, so two calls in one statement can differ and `statement()` can differ from `transaction()`. Two TCK Temporal10 scenarios fail on it, and flip on clock timing. `realtime()` reading the clock on every call is right | **CLOSED** in 0.10 (QL-CL) |
| 162 | None on 0.10; the symptoms are rows 114, 117 and 124, present in released 0.9.x (run on v0.9.3) | Reported by the v0.9.4 review: `db.reader()` answered rule-derived edges and their weights differently from the live handle (2559 of 5345 checks with null weights, 487 missing derived edges). A seeded differential probe on 0.10 finds no difference; on v0.9.3 it reproduces as rows 114, 117 and 124, which 0.10 closed | **CLOSED**: not a defect on 0.10; present in 0.9.x as rows 114, 117 and 124 |
| 164 | Low: lease lifecycle, introduced in unreleased 0.10 (HO-07), release blocker | Shutdown canceled an initial lease acquisition after its remote PUT but before capability probes returned a handle. The own LEASE remained after clean exit, and no final manifest was published. HO-LC retains the pending attempt, shares its completion and flush under one grace deadline, then performs one bounded ownership-checked release | **CLOSED** in 0.10 (HO-LC) |
| 166 | Low: semantic deviation, present in released 0.9.x and 0.10.0 | `sum` over no values returns null; openCypher returns 0. `MATCH (n) RETURN sum(n.missing)` and a group whose rows all lack the property both give null. Pinned as intended by `sum_numeric_prop_ignores_null_and_non_numeric` in `crates/core-query/src/cypher/exec.rs`. Found by hardening H-2. Changing it changes a result a caller can see, so it waits for an owner ruling. | **CLOSED** in 0.10.4: `sum` over no values is 0 (owner ruling: follow openCypher) |
| 167 | Medium: performance, CI gate red on `main`, present in released 0.10.0 | On Linux a plain commit costs 1.18–1.34× v0.9.2 with no readers (bound 1.15×) and 1.44–1.58× under readers once core sharing is taken out (bound 1.25×); on macOS 1.01× and 1.16–1.21×, where the owner accepted it. Reproduced in a Linux container; the cost is the writer publishing a reader snapshot each commit (TX-5), not the background builder. **CLOSED for the publish allocation part only** (see row 172 for the remaining Linux gap to the 1.15× target). Fix: `EffectiveCell`+`AtomicBool` bundled into one `Arc<CacheCell>`, kept separate from `Arc<IndexCell>` so `Arc::try_unwrap` succeeds on the sole-holder seed path (O(1) move restored); static read-context (`SlowQuerySink` + WAL path) cached as `Arc<ReadContextStatic>` in the handle. Net: 2 allocs/commit (was 5). After fix: macOS 1.04× paused / 0.98× under readers; Linux arm64 container (3 CPUs) 1.20–1.21× paused / 1.17–1.20× under readers. Gate tightened: 1.40× → 1.35× (paused), 1.65× → 1.40× (under readers). | **CLOSED** in 0.10.1 |
| 168 | High: silent wrong results, present in released 0.10.0 (on v0.9.3 the same shape is refused with an error) | A `RETURN` with an aggregate straight after an aggregating `WITH` (no `WHERE` between them) is dropped: the query returns the `WITH`'s columns and rows. `MATCH (a) WITH a.s AS w0, count(*) AS w1 RETURN count(*) AS c0` over `s` = a, a, b returns columns `w0, w1` and rows `[a, 2]`, `[b, 1]`; openCypher returns `c0` = 2. With a `WHERE` after the `WITH` the `RETURN` runs. Found by hardening H-3. Closed in 0.10.1: the plan was right, but the executor sent a plan with nothing but a second `GroupAggregate` after the first down the streaming group path, which keeps only `ORDER BY` / `SKIP` / `LIMIT` after the aggregate; any other op after a `GroupAggregate` now takes the staged path. Tests: `finding_an_aggregating_return_after_an_aggregating_with_runs` in `crates/sim-harness/tests/reference_evaluator.rs`; the `row_168_*` tests in `crates/core-query/src/cypher/tests/h3.rs` | **CLOSED** in 0.10.1 |
| 169 | Medium: wrong row count, present in 0.10.0 (verified on `main`) | `SKIP` and `LIMIT` are ignored on an aggregate with no grouping key: `MATCH (a) RETURN count(*) AS c SKIP 1` and `… LIMIT 0` over one node return the row `[1]`; openCypher returns no rows. Found by hardening H-3. Closed in 0.10.1: the planner's single-aggregate path returned before emitting `Skip` / `Limit`, on the reasoning that the aggregate makes one row; it now emits them and both aggregate executors apply them to that row. Tests: `finding_skip_and_limit_apply_to_an_ungrouped_aggregate` in `crates/sim-harness/tests/reference_evaluator.rs`; the `row_169_*` tests in `crates/core-query/src/cypher/tests/h3.rs`; `aggregate_limit_and_skip_apply_and_order_by_is_a_no_op` in `crates/core-query/src/cypher/exec.rs` | **CLOSED** in 0.10.1 |
| 170 | Low: semantic deviation, present in 0.10.0 (verified on `main`) | Values of different types order numbers, strings, booleans, lists, null in `ORDER BY`, and `min` / `max` follow that order; openCypher orders lists, strings, booleans, numbers, null. Over `m` = 1, `'a'`, `true`, `ORDER BY m` gives `1, 'a', true` (openCypher `'a', true, 1`) and `min` / `max` give `1` / `true` (openCypher `'a'` / `1`). query.md says only that null sorts last. Owner: adopt the openCypher order. Found by hardening H-3. Pinned by `finding_values_of_different_types_order_as_opencypher_orders_them` in `crates/sim-harness/tests/reference_evaluator.rs` | **CLOSED** in 0.10.1 |
| 171 | Low: doc/engine mismatch, present in 0.10.0 (verified on `main`) | query.md (Relationship patterns) says omitting the brackets (`-->`) is accepted, but the parser refuses `(a)-->(b)`, `(a)--(b)` and `(a)<--(b)` with `expected '[' in a relationship pattern (found Dash)`. `-[]->` works. Loud, not wrong results. Found by hardening H-3, whose generator renders `-[]->` instead. Closed in 0.10.1: `rel()` in `crates/core-query/src/cypher/parser.rs` now accepts a second `Dash` in place of `[…]` and synthesises an empty `RelPat` (no variable, no types, no hop range); the bare forms are equivalent to `-[]->`, `<-[]-`, `-[]-` everywhere they were already accepted in bracketed form. No lexer change was needed: `--` is not a comment in this dialect and the existing unary-minus gate (`arith_unary` only folds `-` into a number literal) prevents arithmetic ambiguity. H-3 now randomly renders untyped hops as either `-->` or `-[]->`. TCK rate rose from 0.7268 to 0.7419 (bare-arrow scenarios now pass). Tests: `crates/core-query/src/cypher/tests/ql_ba.rs` (parse and execution) | **CLOSED** in 0.10.1 |
| 172 | Low: performance gap, present in released 0.10.0 and 0.10.1 | On Linux arm64 (3-CPU container), a plain commit paused is 1.20× v0.9.2 after the row 167 allocation fix, vs the 1.15× target. The remaining gap tracks WAL syscall overhead: `strace` shows ~0.3 extra `mprotect` and 0.17 `futex` per commit on glibc vs macOS even with all per-commit heap allocs removed; macOS (M4) reaches 1.04×. `scripts/check-defect-ledger.sh` exit 0 because the gate bound is 1.35×, not the target. Evidence: Linux arm64 container (3 CPUs, `--cpus 3`), paused probe vs v0.9.2 after row 167 fix: 1.20–1.21× (target 1.15×, bound 1.35×) | **DEFERRED** to 0.11 |
| 173 | Low: wrong value shape over Bolt, present in released 0.10.5 | A `UNION` dropped the row 152 structures: `MATCH (n:A) RETURN {node: n} AS v UNION MATCH (m:B) RETURN {node: m} AS v` sent `node` as the key, because the deduplicating combine built a fresh result without the value kind trees and only the flat column kinds were restored. `UNION ALL` kept the first part's trees for every row, so a later part's string equal to a node key was sent as that Node. Found by the review of PR #154. | **CLOSED** in 0.10.6: trees merged across parts like the flat kinds |
| 174 | Low: wrong value shape over Bolt, present in released 0.10.5 | A `MATCH … SET/REMOVE … RETURN` built its result without row 152's value kind trees: `MATCH (n {id: 'ada'}) SET n.seen = true RETURN {who: n}`, `[n, 1]` and `coalesce(n, n)` sent the node as its key; only a bare variable column was a structure. Found by the review of the row 173 fix. | **CLOSED** in 0.10.6: the write `RETURN` sets its trees from the `MATCH`'s variable kinds |
| 175 | Medium: backup unusable on ECS/Fargate without long-lived keys, present in released 0.10.x | `build_store_with` in `crates/backup/src/store.rs` started from `AmazonS3Builder::new()` and passed on only the key, secret, token, region and endpoint variables. With no keys set, the client skipped the container credential endpoint named by `AWS_CONTAINER_CREDENTIALS_RELATIVE_URI` and asked EC2 instance metadata, which a Fargate task does not have: backup uploads and restore-on-boot failed to authenticate. Reported by a downstream deployment on Fargate. | **CLOSED** in 0.10.6: the variable is passed to the builder |
| 176 | Medium: shipped dependencies carried published security advisories, present in released 0.10.x | The release lockfiles pinned rustls 0.23.43, rustls-webpki 0.103.15, webpki-roots 1.0.9, tokio 1.53.1, zstd 0.13.3 / zstd-safe 7.2.4 / zstd-sys 2.0.16, url 2.5.8 and parquet 59.3.0, each with a RustSec advisory that a compatible release fixes, and no workflow checked advisories. Found by the 0.11 beta review running `cargo deny`. | **CLOSED** in 0.10.7: both lockfiles updated; quick-xml (via object_store 0.11), bincode (unmaintained) and pyo3 0.26 carried with reasons in `deny.toml`, upgrades owed to 0.11 |
| 177 | Medium: reads by commit lost for good, nothing else, present in released 0.10.x | Opting in to V11 (any 0.10 value type, a unique constraint, a range index) or to multiplicity forces a `keep_wal` snapshot, so `snapshot.bin` exists from then on. The first archiving snapshot in any later process found it, could not tell it from a truncating snapshot's, and wrote no genesis marker: every commit in that archive was `out of range` for `asof`, `open_at` and reads by date, with `stats` reporting complete history. Every CLI command is a new process, so `CREATE INDEX` then `mushroomdb snapshot` was enough. Found by the 0.11 released-stores gate. | **CLOSED** in 0.10.7: a `keep_wal` snapshot writes the marker while its handle can prove the WAL is whole; stores already archived without it are not repaired |
| 178 | Medium: shipped dependency carried published security advisories, present in released 0.10.x | serde_json 1.0.151 in both lockfiles: RUSTSEC-2026-0649, -0650 and -0659, published after 0.10.7. The HTTP and MCP servers parse untrusted JSON with it. Found by the `policy-gates` job failing on every pull request. | **CLOSED** in 0.10.8: both lockfiles carry 1.0.157 |
<!-- DEFECT-INDEX:END -->

## 20. Spec §5.9 asks for a shape the code cannot be put into: CLOSED

Found writing `docs/site/multiprocess.md` (Task 9, Step 1), which the plan
required be checked against the code rather than written from the spec.

Spec §5.9 and plan Task 9 both list, as a shape to document as unsupported:

> **Not supported: two processes writing without the lock** (a handle opened
> with the lock disabled). Named so nobody infers it is an option.

**There is no such handle.** Nothing in the public surface disables the
cross-process lock:

- `OpenOptions` (`crates/core-api/src/db.rs`) has `read_only` and no lock field.
  A `read_only` handle takes no lock *and* refuses every mutation, so it is not
  an unlocked writer.
- Python `GraphDb.open(path, read_only=False)` passes only `read_only`
  (`bindings/python/src/lib.rs`). No other argument exists.
- `GraphDb::open_unlocked` is `pub(crate)`, and its only two callers are in
  `crates/core-api/src/shared.rs`. `SharedDb` uses it to take the lock **per
  write** instead of per handle: a change of granularity, not an opt-out. Every
  `SharedDb` write still goes through `poll_cross_process_lock`.
- No CLI flag and no environment variable: `grep -rniE 'no.?lock|skip.?lock|
  disable.*lock|MUSHROOM_[A-Z_]*LOCK'` over `crates`, `bindings` and `docs/site`
  returns nothing that configures one.

**Why it matters.** Writing "not supported: X" where X is unreachable teaches a
reader that X is reachable, which is the opposite of the section's purpose:
and it leaves the *actually* reachable failure undocumented. The lock is
**advisory**: what can really happen is (a) a non-mushroomdb process editing the
store directory, and (b) two paths to the same directory, where the lock is held
per inode.

**What shipped.** `docs/site/multiprocess.md` keeps the heading ("Not supported:
two processes writing with the lock bypassed") because the reader's question is
real, and answers it with the truth (that no API, flag or variable turns the
lock off) then documents (a) and (b) as the reachable shapes. No behaviour
change; nothing to fix in code.

**Fix:** amend spec §5.9's fourth bullet and plan Task 9's Step 1 so a later
reader does not "correct" the page back toward the spec. Defect #10 on this
release was exactly that failure mode in the other direction.

**Applied by `75de6f5`**, which was the remaining half: the doc had shipped but
the spec and the plan still asked for the shape that does not exist. Both are
now amended with the evidence above (`OpenOptions`' three fields,
`open_unlocked`'s visibility and its two `SharedDb` callers) rather than having
the bullet deleted, so a later reader sees why the question was asked. No
behaviour to pin; this was always a documentation defect.

## 21. Plan Task 9's file list cannot satisfy the spec's Step 6: CLOSED

Spec §5.11 / plan Task 9 Step 6 require the `find_similar` `min` deviation
(MCP `0.8`, Python `0.0`) stated "in both the MCP tool description and the
Python docstring/stub". The **MCP tool description** is the `inputSchema` JSON
in `crates/server/src/mcp.rs`, whose `min` property reads:

```
"description": "Minimum cosine similarity threshold in vector-search mode (default: 0.8)."
```

It names neither the Python value nor the fact that they differ. That file is
absent from Task 9's file list, which covers only `docs/site/*`, `scripts/*`,
`bindings/python/README.md` and the `.pyi`.

**What shipped.** The deviation is now stated on every surface Task 9 owns:
`docs/site/mcp.md` (both the prose and the tool table), `docs/site/api.md`,
`bindings/python/README.md` and the `.pyi` docstring for `find_similar`, each
naming the other's value. `crates/server/src/mcp.rs` is untouched: it is a
Rust file outside this task's scope, and the agent holding Rust files this
release was not it.

**Fix:** one string in `crates/server/src/mcp.rs`, e.g. `"… (default: 0.8; the
Python binding and HTTP default to 0.0)."` Check `crates/server/tests/` for a
schema-text assertion before editing.

**Applied by `bab8f4e`**, which also confirmed there is no such assertion. This
heading and the index row both said otherwise until defect #31 caught them.

## 17. `graph_err` takes the GIL while holding the store mutex: CLOSED

Introduced by `591650c` (Task 7). Confirmed independently.

> **Line numbers below are stale** (written against an earlier tree) but every
> substantive claim in entries #17–#19 checked out. At `9c21ef5`: `graph_err` is
> `lib.rs:1795` not `:1678`; `with_ref` `:1635`, `with_scope` `:1653`;
> `find_similar` `:547`, `pairwise_similar` `:590`, `degree` `:801`, `degrees`
> `:839`. In `db.rs`: `OnConflict::Replace` `:12818`, `insert_node` `:6058`,
> `check_insert_node` `:13115`.

The new `graph_err` opens with `Python::attach` (`bindings/python/src/lib.rs:1678`).
It is called from `with_scope` (`:1544`, `:1547`) and `with_ref` (`:1525`) while
the store `Mutex` guard is **still alive**: the guard drops at end of function,
after the `map_err`.

Four methods call `with_scope` from inside `py.allow_threads`: `find_similar`
(`:546`), `pairwise_similar` (`:589`), `degree` (`:800`), `degrees` (`:838`).
Those take **Mutex → GIL**. Every other `#[pymethods]` fn holds the GIL and then
blocks on the same `Mutex`: **GIL → Mutex**. That is an ABBA inversion on one
`Arc<Inner>`, which every `scoped()` child shares.

```python
db = mushroomdb.GraphDb.open("/tmp/s"); db.insert_node("Person","a",{})
threading.Thread(target=lambda: [db.node_info("a") for _ in range(10**6)]).start()
for _ in range(10**6):
    try: db.degree("no-such-key")      # KeyNotFound raised under the mutex
    except RuntimeError: pass
```

Thread A releases the GIL, takes the `Mutex`, gets `Err(KeyNotFound)`, and blocks
in `Python::attach`. Thread B holds the GIL and blocks on the `Mutex`. Hang.

The **old** `graph_err` took no `Python` token: `PyRuntimeError::new_err` builds
a lazy `PyErr` that touches no interpreter state, so normalization happened after
`allow_threads` returned. Task 7 moved that work under the lock.

Single-threaded it never bites (re-attaching on the same thread succeeds
immediately) which is why all 283 tests pass. `serve`, or any threaded Python
caller, is where it appears.

**Fix:** drop the guard before mapping. In `with_scope` / `with_ref`, bind the
result, `drop(guard)`, then `map_err(graph_err)`: including the
`scope.resolve` arm. Add a threaded regression test; a single-threaded one
cannot fail.

### What closed it

`with_scope`, `with_ref` and `with_mut_unscoped` each bind the result, drop the
guard, and map afterwards. In `with_scope` the `scope.resolve` arm is no longer
a separate early return at all: resolution and the read share the single
`map_err` after the drop, so the next edit cannot move one and forget the other.

**The test could not be a threaded test in-process.** Once the cycle closes, the
thread holding the GIL is blocked on the `Mutex` forever and nothing else in
that interpreter runs again: the main thread's `Thread.join(timeout=…)`
releases the GIL to wait and can never reacquire it. A `join(timeout=…)` +
`assert not t.is_alive()` therefore hangs the runner rather than failing, which
is worse than no test. The contending workload runs in a **subprocess** under
`subprocess.run(timeout=60)`; a hang is a `TimeoutExpired`, the child is
SIGKILLed and reaped, and the parent raises an ordinary `AssertionError`.
Verified in both directions on this fix: unfixed it fails on the timeout in
60.02s, fixed it passes in 2.25s.

`with_ref` and `with_mut_unscoped` are not reachable from inside
`allow_threads` today, so no runtime test can defend them: mutating either one
back survived the whole suite. They are held to the rule by a source-reading
test instead (`test_every_locking_helper_drops_the_guard_before_mapping_an
_error`), which asserts every `map_err(graph_err)` in all three helpers sits
after the `drop(guard)`. That kills both mutants.

**The `scope.resolve` arm is not reachable from Python.** `scoped()` resolves
once eagerly and throws the mask away, so an unknown role is refused at
construction, and `roles.json` is read at open with no role-mutation API in the
binding: so a handle whose role resolves at `scoped()` time cannot stop
resolving later. The arm is covered structurally, not by a test, and this is
why.

Pinned by `bindings/python/tests/test_concurrency.py`.

## 18. `replace` keeps view-owned props while three documents promise otherwise: CLOSED

`9f2f863` changed `plan_replace`'s stale set from a row error to a silent filter
(`db.rs:13355`), which fixes defect #13. But nothing tells the caller: the row
counts as `replaced`, `row_errors` is empty, and `BatchOutcome` has no slot for
"kept a field you did not supply".

Three statements still promise the opposite, none amended:
`db.rs:12796` (`OnConflict::Replace`: *"make the node's properties **exactly**
the supplied props"*, with the `ns` exception spelled out and the view exception
not), `bindings/python/mushroomdb.pyi:437`, and `ingest_batch`'s docstring.

A mirror rebuild against a store with a view now reports success while the node
retains properties the caller did not supply. The behaviour is defensible; the
silence is not.

**Fix:** amend the three contract statements, and surface the retained fields:
a `kept_view_owned` count on `BatchOutcome`, or a `row_errors`-style note.

### What closed it

`BatchOutcome::kept_view_owned` counts the view-owned fields a `Replace` row
kept rather than removed: **fields, not rows**, so one row that keeps two
contributes two. `MutPreview::plan_replace` now returns a `ReplacePlan`
(the writes, plus that count); the omitted set is partitioned into the stale
half it removes and the view-owned half it keeps, instead of the view-owned half
being dropped by a filter that left no trace. The row still counts in
`replaced` and still raises no row error, because nothing went wrong: the count
is the signal, not an error.

All three statements now spell out the view exception beside the `ns` one:
`OnConflict::Replace`'s doc comment, `bindings/python/mushroomdb.pyi`'s
`ingest_batch` stub, and `ingest_batch`'s Rust docstring. The Python report dict
gained the `kept_view_owned` key.

Pinned by `replace_counts_the_view_owned_props_it_kept` and
`replace_counts_nothing_when_no_view_owned_prop_was_kept`
(`crates/core-api/tests/batch_on_conflict.rs`), and by two tests in
`bindings/python/tests/test_ingest_batch.py`: one for the report key, one that
reads the shipped `__init__.pyi` and the live docstring and fails if either
promises "exactly" without stating the exception in prose.

## 19. The choke-point covers removal but not creation: CLOSED

`GraphDb::insert_node` (`db.rs:6048`) calls only `check_insert_node`
(`db.rs:13088`), which checks the key and nothing else; `BatchOp::InsertNode`
(`db.rs:5765`) is the same. Neither consults `view_store.view_for_prop`.

The #9 fix's enumeration covered every path that *removes* a property and was
correct on its own terms. Creation was never in scope, so a node can be inserted
carrying a property a view owns.

**Fix:** decide whether creation should refuse a view-owned field the way
`SetProp` does, then either guard `check_insert_node` or record in the ledger
why creation is deliberately exempt. Do not leave it unstated: "the guard is
present but not unavoidable" is the failure this release keeps repeating.

### The decision: guard it. Creation was a live divergence, not a redundancy

Measured before deciding. Insert a `Doc` carrying the view's own `deg`, on a
store with a degree view over `LINK`:

| | `deg` |
|---|---|
| after `insert_node("Doc", "c", {"deg": 777})` | `777`: accepted and stored |
| after any later view event for that node | recomputed, the value is replaced |
| node with **no** later view event, same process | `777`, for the life of the handle |
| the same node after a reopen | `0`: backfill overwrites it |

So the two do **not** disagree forever, and the view does **not** always
overwrite. It is worse than either: the store serves the caller's number until
something happens to touch that node, and a restart silently replaces it. A
property every other surface calls read-only answered `777` before a restart and
`0` after. That is not a harmless redundancy, and it is what decided this.

A second, independent reason: `OnConflict::Replace` already made a supplied
view-owned field a **row error** on a taken key, while the same field in the
same op on a *fresh* key was accepted and stored. One op answered one request
two ways depending on what the store already held.

**What the entry above missed.** Guarding `check_insert_node` alone would not
have been enough. There is a third creation path: the no-conflict arm of
`BatchOp::InsertNodeOnConflict` inserts directly and never calls
`check_insert_node` at all. That arm is exactly the one that produced the
two-answers inconsistency, and the entry does not mention it.

### What closed it

`MutPreview::check_insert_node` now takes the props and refuses a view-owned
field before it checks the key: the same order as
`MutPreview::prepare_remove_prop`, so the answer does not depend on whether the
key exists. It is the one choke-point `GraphDb::insert_node`, `BatchOp::
InsertNode` and the `InsertEdgeUpsert` placeholder path all pass through.

The no-conflict arm of `BatchOp::InsertNodeOnConflict` is guarded separately and
deliberately differently: it raises the **identical row error** the taken-key
path raises, via the shared `MutPreview::supplied_view_owned_prop`, rather than
a frame error. `OnConflict` exists so a mirror rebuild learns which rows
disagree without losing the rows that agree; a frame error there would have
replaced one inconsistency with another.

Pinned by `insert_node_refuses_a_view_owned_prop`,
`insert_node_refuses_a_view_owned_prop_before_reporting_a_duplicate_key` and
`batch_insert_node_refuses_a_view_owned_prop` (`crates/core-api/tests/views.rs`),
and `on_conflict_insert_refuses_a_view_owned_prop_on_a_fresh_key`
(`crates/core-api/tests/batch_on_conflict.rs`).

## 15. A corrupt store says so to only one of two callers: CLOSED, DOCUMENTED

Found by the third review, in the tests `dc81587` added. The last assertion of
`a_corrupt_overlay_under_a_warm_role_mask_is_not_a_404`
(`crates/server/tests/http.rs`):

```rust
let (status, _, _) = send(app, authed_get("/node/pub1/edges", "admin")).await;
assert_eq!(status, StatusCode::OK, "the full-token path does not read the delta tail");
```

**Closed as documented, not fixed. The premise is false: the store is not
corrupt, and the `200 OK` is the correct answer.** Sized before touching, as the
row asked; here is the sizing.

**What the fixture actually damages.** `push_unapplyable_delta_for_test` appends
a record to `GraphDb::delta_tail`: the MVCC reader's *tail*, not the store.
Its own doc says so: *"Only the tail is touched. This handle's own state is
untouched and `commit_seq` does not move."* `fold_overlay + delta_tail` is a
second representation of the same state, maintained so `reader()` can hand out
lock-free snapshots; `fold_now` builds the frozen half **from** the handle's own
state. Nothing on disk changed and no committed write was lost.

**Which path each caller takes.** In `node_edges` (`crates/server/src/http.rs`):
the role branch calls `state.db.reader()`, and `ReaderSnapshot::effective`
folds the tail: that is where `mvcc delta intern mismatch` comes from
(`reader.rs`'s `apply_one`). The full-token branch calls `state.db.read()` and
reads the live handle under a read lock, which is the authoritative state. It
answers `200` because the answer is right.

**Whether the condition is reachable at all.** `effective()` fails only when
`materialize()` fails, and `apply_one`'s failure arms are an `Intern` id the
frozen interner will not hand back, an `IdMap` capacity exhaustion, an unknown
label sym, and a nested batch. The write path appends each delta from the same
commit that mutated the handle, under the write lock that `fold_now` also holds,
so the tail cannot disagree with the fold it is applied to. `db.rs` states this
as the reason the hook exists: *"Nothing a caller can do produces that state."*
The hook is behind the `test-hooks` feature, which no normal build enables. A
genuinely corrupt store fails CRC verification at `open()` and is refused to
**both** callers there.

**Why nothing was built.** The two candidate fixes both fail on their merits:

- *Make the unscoped path read the delta tail.* It would have to take a reader
  snapshot and fold it on every read (which is exactly the lock-free property
  the unscoped path exists to have) in order to turn a correct answer into an
  error, for a condition a shipped binary cannot enter.
- *Surface it through a channel both callers share.* A log line at fold failure
  would have to live in `core-api`, which depends on `core-storage`,
  `core-rules`, `core-query`, `bincode`, `serde`, `serde_json` and
  `matrixmultiply` and on no logging crate. Adding one to report an unreachable
  condition is not a trade worth making in a patch release. A `stats` or
  `doctor` probe that deliberately folds the tail is buildable, but it would
  report on the same unreachable condition.

Manufacturing either to empty this row is what the row itself warned against.

**No behaviour to pin, so no test was added.** The existing assertion is
correct and is left unedited. Its message (*"the full-token path does not read
the delta tail"*) is what this row was filed from: it reads as a deficiency and
states a fact. A future reader should read it against this section.

## 16. `_WRITES_BY_KEY` probes one key position per method: CLOSED

`bindings/python/tests/test_scope_leaks.py`. `insert_edge`, `delete_edge`,
`insert_edge_upsert` and `batch_edges` hard-code `src="vis_a"` and probe only
`dst`; `rename_node` probes only `old`.

**No live gap today**: all five refuse at `with_mut` before the lock is taken,
so neither argument is read. But the property the dict exists to enforce is *no
key argument is read before the refusal*, and it currently tests that for one
argument per method. If a future `insert_edge` grew an endpoint pre-check (the
exact shape `upsert_node` had in defect #8) a `src`-side leak would pass this
suite unnoticed.

**Fix: the parametrisation is now a `(method, key position)` cross-product.**
Twelve rows became seventeen: `insert_edge`, `delete_edge`,
`insert_edge_upsert` and `batch_edges` are each probed on `src` and on `dst`,
and `rename_node` on `old` and on `new`. Every row still asserts that a hidden
key and an absent key produce the same class and the same message.

The `rename_node(new)` row moves `vis_a`, not the probed key, so the body gained
one assertion (`db.node_info("vis_a") is not None`) without which that row
would assert nothing about what the refusal prevented.

**What pins it.** The mutation is in the table below as M1: an unscoped
existence read on `insert_edge`'s `src` before the refusal, which is defect #8's
shape on the argument this dict was not probing. It is killed by
`[insert_edge-src]` while `[insert_edge-dst]` stays **green**: so the gap is
demonstrated, not argued.

Also noted by the same review, not worth its own row: the no-write assertion
`db.node_info("__probe__") is None` is vacuous for eleven of the twelve rows,
since only `rename_node`'s probe could create that key. Harmless, but it reads
stronger than it is.

### #9 reopened, and why that matters

I marked #9 CLOSED after checking that `plan_replace`'s stale set meets
`view_for_prop`. It does. But that is **one of two doors**, and the other is the
one exposed over the network:

- `BatchOp::SetProp` (`db.rs:5826`) **has** the guard.
- `BatchOp::RemoveProp` (`db.rs:5836`) delegates to `prepare_remove_prop`
  (`db.rs:13124`), which guards only `NS_PROP`. **No view guard.**
- `DELETE /node/{key}/prop/{field}` (`http.rs:2269`, `:2277`: both the
  role-token and full-token branches) submits `BatchOp::RemoveProp` directly.
- So does `Batch::remove_prop` (`db.rs:13634`, public Rust API) and
  `crates/cli/src/structure.rs:799`.

On the fixture the new test already builds: `DELETE /node/a/prop/deg` returns
`200 {"ok":true}` and `deg` is gone: while the same test's own fixture asserts
`db.remove_prop("a","deg")` is `Err(ViewPropReadOnly)`.

The codebase already knew about this class on this op.
`crates/server/tests/http.rs:4266` says it outright: *"The route reaches
`BatchOp::RemoveProp`, which skips the dense-rewrite seam … so the refusal has
to hold at the batch choke-point: and it has to hold over HTTP."* `ns` got its
choke-point refusal. View props did not.

**Fix:** put `view_for_prop` in `prepare_remove_prop`, which covers
`GraphDb::remove_prop`, `BatchOp::RemoveProp`, HTTP and CLI from one place. #9
does not read CLOSED again until an **HTTP** test pins it.

**The lesson, recorded because it is mine:** I verified the fix touched the path
the defect described, not that it covered every path that reaches the same
write. "The guard is present" is not "the guard is unavoidable."

### #9 closed again: what makes it unavoidable this time

The refusal now lives in `MutPreview::prepare_remove_prop`
(`crates/core-api/src/db.rs:13130`), ahead of `check_live_key` so the answer
does not depend on whether the key exists. `GraphDb::remove_prop`'s own copy of
the guard was **removed**: it is now the single statement of the rule, so a new
caller cannot route around it the way `BatchOp::RemoveProp` did.

Red evidence before the fix, on the fixture the new HTTP tests build (a
`Degree` view owning `deg` on `AgentNote`, `n1 -RECALLS-> n2`):

| call | before | after |
|---|---|---|
| `DELETE /node/n1/prop/deg` (role token) | `200 {"ok":true}`, `deg` gone | `400`, body names `recalls_out`, `deg` intact |
| `DELETE /node/n1/prop/deg` (full token) | `200 {"ok":true}`, `deg` gone | `400`, same |
| `Batch::remove_prop("a","deg").commit()` | `Ok((0, 0))`, `deg` gone | `Err(ViewPropReadOnly{"links_out"})` |

**An HTTP test now covers it**, on both branches of the route:
`crates/server/tests/http.rs::scoped_remove_view_owned_prop_refused` (role
token) and `::full_token_remove_view_owned_prop_refused`. A third,
`::remove_ordinary_prop_still_works_beside_a_view`, keeps the guard from
degenerating into "the route is broken". The engine-level pin is
`crates/core-api/tests/batch_on_conflict.rs::batch_remove_prop_refuses_a_view_owned_prop`.

**Every path that can remove a property, and its coverage**: the enumeration
missing the first time:

| path | reaches | covered by |
|---|---|---|
| `GraphDb::remove_prop` (`db.rs:6119`) | `prepare_remove_prop` | `tests/views.rs:436`, `:458` |
| `BatchOp::RemoveProp` (`db.rs:5845`) | `prepare_remove_prop` | `batch_on_conflict.rs`, `http.rs` ×2 |
| `Batch::remove_prop` (`db.rs:13650`) | `BatchOp::RemoveProp` | `batch_on_conflict.rs` |
| `DELETE /node/{key}/prop/{field}`, both branches (`http.rs:2269`, `:2277`) | `BatchOp::RemoveProp` | `http.rs` ×2 |
| `cli/src/structure.rs:799` | `BatchOp::RemoveProp` | inherits the choke-point |
| `Db.set_prop(value=None)` / `Db.remove_prop` (`bindings/python/src/lib.rs:276`, `:290`) | `GraphDb::remove_prop` | inherits the choke-point |
| `plan_replace` stale set (`db.rs:5807`) | raw `WalRecord::RemoveProp` | view fields are **filtered out**: see #13 |
| Cypher write (`exec_write_stmt`, `db.rs:9739`) | only ever `batch.set_prop`; no clause removes a property | `BatchOp::SetProp`'s guard (`db.rs:5836`) |
| `GraphDb::delete_node` / `BatchOp::DeleteNode` (`db.rs:6171`) | `props.remove_all` | **not guarded, and correctly so**: the node itself goes, taking the view's row with it; a view owns a property *of a node*, not the node's existence |
| `GraphDb::delete_view` (`db.rs:6581`) | drops the view's own values | **not guarded, and correctly so**: the owner tearing down its own property |
| `rewrite_wal_dense`, snapshot/compaction replay | re-apply records already admitted | upstream of every guard by construction |
| `write_scores` (`db.rs:7213`) | writes, does not remove | refuses a view prop with `RuleInvalid` |
| `set_prop` / `set_props` / `what_if_set_prop` | write, do not remove | guarded at `db.rs:6084`, `:6109`, `:12127` |

`WalRecord::RemoveProp` has exactly three emitters in non-test code:
`db.rs:5807` (replace stale set, now view-filtered), `:5848`
(`BatchOp::RemoveProp`, guarded) and `:6138` (`GraphDb::remove_prop`, guarded).
The remaining matches (`db.rs:311`, `:3934`, `:5330`, `:11036`, `:11387`,
`reader.rs:262`) are apply/replay/history readers, not emitters.

## 13. `replace` is impossible for any node a view has written to: CLOSED

`db.rs:13297` refuses a **supplied** view-owned field; `db.rs:13333` (added by
the #9 fix) refuses an **omitted** one. There is no third option, so a node
carrying a view-owned property can never be replaced, by anyone, ever.

`on_conflict="replace"` exists so a mirror can be rebuilt onto a store that
already has content. Any store with a view is now excluded from the feature
this release shipped.

Defect #9's own entry offered the better alternative and the fix took the worse
one: *"route the stale set through the same guard, **or filter view-owned fields
out of it**."* Filtering emits no `RemoveProp`, leaks nothing, and keeps
`replace` usable.

**Fix:** switch the stale-set branch from `return Err` to a `filter`.

**Closed at `db.rs:13349`.** The `return Err` loop is gone; the stale set now
carries `&& self.db.view_store.view_for_prop(field).is_none()`. A view-owned
field is not the caller's to supply, so omitting it is not a request to delete
it and it is simply not part of what "exactly the supplied ones" ranges over.
Supplying one is still a row error: `db.rs:13317` is untouched and
`replace_supplying_a_view_owned_prop_is_still_a_row_error` is green unedited.

**Pinned by** `crates/core-api/tests/batch_on_conflict.rs::replace_leaves_a_view_owned_prop_in_place`.
Before the fix that test read
`[(0, "node a: property \"deg\" is owned by view \"links_out\" and is read-only; on_conflict=\"replace\" cannot remove it by omitting it")]`
i.e. the row refused, exactly as this entry describes. The test's node also
carries an ordinary stale prop (`note`), so the fix cannot degenerate into
"stop removing stale props".

**One existing test was edited, deliberately:**
`replace_will_not_delete_a_view_owned_prop` asserted the behaviour this entry
declares wrong (`out.replaced == 0`, one row error). It is renamed to
`replace_leaves_a_view_owned_prop_in_place` and now asserts the filter. That is
the only pre-existing test changed by this commit; it was added by the #9 fix
three commits ago and is what #13 is about.

## 14. `push_unapplyable_delta_for_test` ships as public API: CLOSED

`crates/core-api/src/db.rs:3307`:

```rust
#[doc(hidden)]
pub fn push_unapplyable_delta_for_test(&mut self) {
```

No `#[cfg(test)]`, no feature gate. `#[doc(hidden)]` hides it from rustdoc and
from nothing else: it is compiled into every release build of `core-api` and
semver-committed by accident. One call permanently corrupts every
`ReaderSnapshot` taken from that handle.

**Not reachable from Python, HTTP or MCP**: verified: not a `#[pyo3]` method,
`Db` is not exposed, no route calls it, and it needs `&mut GraphDb`, which none
of those surfaces hands out. It is reachable by any embedder of the published
crate.

It exists because the test lives in `crates/server/tests/`, a different crate,
so `#[cfg(test)]` genuinely was not an option.

**Fix:** put it behind a `test-hooks` cargo feature that the server's dev-deps
enable, the way `prune_override_for_test` is handled in `core-rules`. A hook
that corrupts a store must not be in the shipped surface.

**Closed.** `db.rs:3315` is now `#[cfg(any(test, feature = "test-hooks"))]`;
`crates/core-api/Cargo.toml` declares `test-hooks = []`; `crates/server`'s
**dev-**dependencies add
`core-api = { …, features = ["test-hooks"] }`: the same three-part shape
`crates/core-api/Cargo.toml` already uses to turn on `core-rules`' `test-hooks`
for `tests/rules.rs`.

`crates/core-rules` and `crates/core-storage` have **zero changed bytes**: the
pattern was copied, not moved.

Verified on the built artifact, not by inspection:

```
$ cargo build --release -p mushroomdb
$ strings target/release/libcore_api.rlib | grep -c push_unapplyable_delta_for_test
0
$ cargo build --release -p mushroomdb --features test-hooks
$ strings target/release/libcore_api.rlib | grep -c push_unapplyable_delta_for_test
1
```

The second command is the sensitivity check: the grep does find the symbol when
it is compiled, so the `0` is an absence and not a bad probe.

**Rows 8-11 were found by a second review**, of the commits the first one never
saw (`7ca7741`, `32c1f73`) plus both fix commits. The first review covered Tasks
1-4 only. Every batch reviewed so far has produced defects; no batch has come
back clean.

---

## 8. `upsert_node` is an existence + label oracle on a scoped handle: CLOSED

`bindings/python/src/lib.rs:206`. The existence read runs through `with_ref` (**no scope, no refusal**)
before `with_mut`'s `refuse_if_scoped` is ever
reached, and the error at `:211` returns the hidden node's label:

```rust
let existing = self.with_ref(|db| Ok(db.node_info(key)))?;   // :206  unscoped
...
"upsert_node: node '{key}' already exists with label '{}', not '{label}'"  // :211
```

On a scoped handle `s = db.scoped(keys=["vis_a"])`, against a store holding
`hidden_x` labelled `Person`:

| call | result | discloses |
|---|---|---|
| `s.upsert_node("__probe__", "hidden_x", {})` | `ValueError: … already exists with label 'Person'` | existence **and** exact label |
| `s.upsert_node("__probe__", "absent", {})` | `RuntimeError: this handle is scoped…` | nothing |

The exception **class** alone is a one-call existence oracle for any key; the
message hands over the label. No write occurs (the chokepoint holds) so this
is a read leak sitting *in front of* the chokepoint.

**Why the suite misses it:** `test_scoped.py:190` probes a key that is both
visible and label-matching, so it falls through to the `with_mut` refusal and
the `ValueError` branch never runs. `test_scope_leaks.py` has no `upsert_node`
row.

**Noted for the record:** this path was examined earlier in the session and
dismissed with "no data returned to caller." That checked the return value and
missed the error. An error is an output.

**Fix:** `self.refuse_if_scoped()?` as the first statement, exactly as
`create_rule` does at `:725`. Add the `upsert_node` row to
`test_scope_leaks.py`: every method that can be reached on a scoped handle
belongs in that file, whether or not it is a read.

## 9. `on_conflict="replace"` deletes view-owned read-only properties: CLOSED

`crates/core-api/src/db.rs:13172`. `plan_replace` refuses a *supplied*
view-owned field (`:13150`), but the **stale** set (everything the node carries
that the supplied props omit) is filtered only on `field != NS_PROP` and
`has_prop`. Each entry becomes a raw `WalRecord::RemoveProp`, bypassing
`GraphDb::remove_prop`'s `ViewPropReadOnly` guard at `db.rs:6023`.

Input: a view owning prop `deg`, backfilled into the `ColumnStore` by
`ViewStore::create_view`, so `props_view().field_names()` includes it; node `a`
labelled `Doc` carrying `deg`. Then
`ingest_batch([{key:"a", label:"Doc", props:{title:"b"}}], on_conflict="replace")`
commits `RemoveProp{a, deg}`: the exact write `remove_prop("a","deg")` refuses.

Spec §5.6: *"Reserved-property rules are unchanged and still refuse."* This one
does not. Neither `batch_on_conflict.rs` nor `test_ingest_batch.py` has a view
fixture, which is why it is invisible.

**Fix:** route the stale set through the same guard, or filter view-owned fields
out of it. Add a view fixture, or the fix is unpinned.

## 10. Spec §5.3's history row was deviated from, correctly, but never amended: CLOSED

§5.3's table says the history surfaces answer `KeyNotFound` for a hidden
subject. The implementation answers empty / `False` / `None`.

**The implementation is right.** `node_history` / `edge_history` / `edges_at` /
`was_linked` WAL-scan and do not raise for an *unknown* key, so raising for a
*hidden* one would distinguish hidden from absent: the oracle §5.3's own first
sentence forbids. `test_scope_leaks.py`'s module docstring argues this.

But the spec was never amended, no commit records the deviation, and **the
release gate reads the spec**. A future reader reconciling the two will
"fix" the code back into a leak.

**Fix:** amend §5.3's table to state the rule (*a surface that does not raise
for an absent key must not raise for a hidden one*) and cite the reasoning.

## 11. `StoreStamp`'s stated invariant is not true of the code: CLOSED

`crates/core-api/src/mask.rs`. The doc says the id is minted "at exactly the two
points a fresh `RoleMaskCache` is installed." There are three. A comment that
miscounts the thing it exists to pin is worse than none: #1 and #2 both existed
because nobody wrote the invariant down, and a wrong one invites the same
mistake with more confidence.

**Fix:** correct the count and name all three sites.

## 12. `Corrupt` maps to 400 on one path and 500 on another: CLOSED

`graph_err` has no `Corrupt` arm, so it falls through to `err_response` (400),
while `role_mask_err` maps the same condition to 500. The same corrupt store
therefore answers 400 or 500 depending on whether the role-mask memo was warm.

Deferred deliberately: fixing it means changing a shared error mapping under
every route, in the release's last hours. Recorded here so 0.6.11 starts with
it rather than rediscovering it.

**CLOSED in v0.6.11 (Task 3).** `graph_err` gains an explicit `Corrupt` arm
answering **500**, so both paths agree. 500 rather than 400 because a corrupt
store is a server-side condition: 400 tells a caller to change an input, and no
input they can send will help.

The body is deliberately unchanged (the arm formats `corrupt.to_string()`,
which is exactly what the 400 catch-all produced) so only the status moved.

`crates/server/tests/http.rs:2260`
(`a_corrupt_overlay_under_a_warm_role_mask_is_not_a_404`) is the pin. Its
assertion was the one place in the suite that encoded the old status, and its
doc comment had already flagged the value as provisional: *"400, not 5xx as the
ledger assumed."* It now asserts 500 and says why. **That one assertion is the
only edit the fix required: the remaining 369 server tests pass unmodified**,
which is what says no other route's response moved.

Noted in passing, not fixed here: the corrupt body reads `corrupt data: corrupt
data: …`, doubling its prefix. That is a `Display` composition in
`GraphError`, not a routing question, and changing it would change response
bodies this task promised to leave alone.

**Not all rows were closed at the time.** #9 was reopened after a third review
found its fix covered one of two doors; #13 and #14 came from the same pass.
Ten rows were CLOSED, three were OPEN, and one was deferred: the three OPEN
rows and the deferred row (#12) have since been closed; the index table above
reflects the current state.

Three review passes have now run and **every one found defects in commits that
were already green.** The gate this file guards is satisfied only for what has
been reviewed, and the review that closes a row must not be the one that wrote
the fix.

---

## 1. `Scope::keys_cache` has no store identity: CLOSED

`crates/core-api/src/mask.rs`, `Scope::resolve_keys`. The cache entry is keyed
on a bare `u64` commit seq:

```rust
let seq = db.commit_seq();
if let Some((at, mask)) = cache.as_ref() { if *at == seq { return mask.clone(); } }
```

but `resolve<F: Fs>(&self, db: &GraphDb<F>)` accepts **any** db. Resolve one
`Scope` against store A at `commit_seq == 7`, then against store B at
`commit_seq == 7`, and B is handed A's dense ids as its allow-list. Dense ids are
store-local, so the mask admits arbitrary unrelated nodes.

**Why `RoleMaskCache` cannot have this bug:** the `GraphDb` owns it
(`db.rs:7343`, `self.role_masks`). `Scope::keys_cache` is owned by the caller.
That ownership difference is the entire defect, and nothing in the doc comment
notices it.

**Fix:** stamp the cache entry with a store identity and compare it alongside the
seq, or move the cache into the `GraphDb` so it cannot outlive its store. Prefer
whichever makes the cross-store case *impossible* rather than merely checked.

**Fixed, with #2, by a store stamp.** `mask.rs` gains `StoreId` (a
process-unique id from a never-reused counter) and `StoreStamp { store,
commit_seq }`. `GraphDb` holds a `store_id`, minted in `new_empty` and again in
`reset_for_reload`, at exactly the two points it installs a fresh
`RoleMaskCache`. The cache entry carries a stamp and is served only when
`entry.stamp == StoreStamp::of(db)`.

Moving the memo into the `GraphDb` was the other candidate and was rejected: a
`Scope`-keyed map on the store either hashes the whole key list per read (which
is the cost the memo exists to avoid) or grows without bound as per-request
scopes come and go. The stamp is not a check bolted onto the old design: the
identity is *owned and re-minted by the store*, which is the same ownership
property that makes `RoleMaskCache` immune, carried into an entry the caller
holds.

Against the next person who adds a field: the validity test is a derived
`PartialEq` on `StoreStamp`, and `StoreStamp::of` is the only constructor. A new
field joins the comparison automatically and does not compile until `of` fills
it in: there is no second place to forget.

**What pins it:** `scope_keys_cache_never_crosses_stores` (`mask.rs`). Two
stores of the same age (`commit_seq == 2` asserted equal), a scope naming a key
only store A has. Before the fix store B's mask admitted `secret`, B's own node
holding the dense id A's `target` held. Mutation M1 (compare `commit_seq` only,
i.e. the old code) and M3 (every store gets the same id) both die on it.

## 2. `commit_seq` is not monotonic across a reload: CLOSED

`refresh()` (`db.rs:2460-2478`) calls `reset_for_reload()`, which zeroes
`commit_seq` (`db.rs:2171`); `load_from_disk` reseeds it from
`max(last_change)` (`db.rs:2283`). `WalRecord::DeleteNode` writes **no**
`last_change` entry (`db.rs:10736`), so a store snapshotted after delete-only
commits reseeds at a seq it already held. A `Scope` held across that `refresh()`
then serves its pre-reload mask: seq unchanged, nodes changed.

`reset_for_reload` installs a **fresh** `RoleMaskCache` `Arc` precisely to close
this hole, and its comment says so. `Scope` has no equivalent hook.

Today this fails **closed**: every subject check re-resolves key→id, and dense
ids are never recycled, so a stale entry reads a later key as absent rather than
admitting it. That safety rests on an invariant stated nowhere near `Scope`.

**Fix:** give `Scope` the same invalidation hook `RoleMaskCache` gets, or fold
the fix for #1 into this by making the cache entry carry a store+epoch stamp that
`reset_for_reload` changes. Write the invariant down beside the cache either way.

**Fixed** by the same stamp as #1: `reset_for_reload` mints a new `StoreId` on
the line below the fresh `RoleMaskCache`, so a reload invalidates every entry a
caller's `Scope` holds regardless of where `commit_seq` lands. The invariant is
written out at `StoreStamp` in `mask.rs`: both axes, and why a
`GraphDb`-owned cache needs neither.

**The reseed is constructible**, and the test constructs it rather than
asserting something weaker: `scope_keys_cache_is_dropped_when_the_store_reloads`
(`mask.rs`) writes three nodes, resolves the scope through a read-only handle at
`commit_seq == 3`, deletes one node and snapshots through the writer, and
asserts the refreshed handle is **back at 3** before touching the mask. Before
the fix the scope then served its pre-reload mask for the deleted key. Mutation
M4 (reload keeps its id) dies on it.

**It does still fail closed**, exactly as this entry said: the stale mask held a
tombstoned dense id, and the test's "admits `filler`/`keep`" assertions did *not*
fire: no live node inherited it. So the pre-fix leak is staleness, not
disclosure. The fix does not rest on that: the stamp stops matching whether or
not dense ids are ever recycled.

## 3. `explain_scoped` returns a weight computed over hidden via nodes: CLOSED

**Confirmed independently.** `db.rs`, `explain`:

```rust
stored = rule_def.weight_prop.and_then(|p| edge_props_view().get(etype, src, dst, p))
```

returned unchanged by `explain_scoped`. For a via-hop rule the engine writes that
property as the **max over every via node**: `core-rules/src/engine.rs:952`,
`best = Some(match best { None => score, Some(prev) => prev.max(score) })`.
`explanation_evidence_is_visible` asks only whether *some* visible via vouches,
so when one does, the explanation ships carrying a score a **hidden** via set.

Reproduction: rule `weight_prop: Some("score")`, `via_label: "Org"`;
`alice -WORKS_AT-> org_visible` scoring 0.4 and `alice -WORKS_AT-> org_hidden`
scoring 0.9; mask hides `org_hidden`; `explain_scoped("alice", "proj", &mask)`
returns `weight: Some(0.9)`.

This is a hidden node influencing a score: the exact channel spec §5.4 closes
for `pairwise_similar` and leaves open here.

**Fix:** recompute the weight over visible via nodes only, or omit the weight
when the stored value cannot be attributed to a visible via. Do not ship a
number the caller is not allowed to have seen.

**Fixed.** `explanation_evidence_is_visible` is gone; `scoped_explanation`
(`db.rs`) replaces it. It folds the visible vias into a max of
`evaluate(predicate, via, dst)` and writes that into `Explanation::weight`. A
rule that stores no weight still reports none (`e.weight.map(|_| best)`): the
recomputed score sanitises a number `explain` already returned and never adds a
new one, so a scoped read never says more than the unscoped read it narrows.

**What pins it:** `scoped_explain_reports_the_weight_of_the_visible_vias_only`
(`crates/core-api/tests/scoped_reads.rs`), on the new `via_weighted` fixture:
`weight_prop: Some("score")` and two vias scoring 0.5 and 0.75, closing test gap
7's first half. Before the fix it saw the leaked `weight: Some(0.75)`. The
fixture's predicate is `All([KeyMatch, NumericWithin])`, deliberately
**direction-sensitive**: a symmetric predicate cannot catch a `(dst, via)`
evaluation, and the mutation pass found that one surviving.

## 4. `explanation_evidence_is_visible` omits the rule's namespace: CLOSED

`db.rs:10155-10175` checks `mask.contains_id(via)`, the label sentinel, and
`evaluate(predicate, via, dst)`: but **not** `rule_def.namespace`. The engine's
via expansion filters with `rule_sees(def, v, g)`
(`core-rules/src/engine.rs` ~855; `rule_sees_node` at `:22`).

So a **visible, out-of-namespace** via with the right label and a satisfying
predicate vouches for an explanation the engine actually derived through a
**hidden, in-namespace** via: and the explanation is kept.

Reproduction: rule `namespace: Some("t1")`; `org_hidden(ns=t1)` and
`org_visible(ns=t2)`, both `Org`, both `industry=tech`, both `WORKS_AT` from
`alice`; mask hides `org_hidden`.

**Fix:** apply `rule_sees` to the candidate via, so the visibility check answers
the same question the engine asked when it derived the edge.

**Fixed.** `scoped_explanation` applies the rule's namespace test to each via
candidate. `core-rules` is untouched: `rule_sees_node` is private there, so the
same two-line test (`namespace_of_value(props.get(id, NS_PROP)) == ns`, and a
global rule sees everything) is written out in `db.rs` with a comment naming the
engine function it mirrors.

**What pins it:** `scoped_explain_rejects_an_out_of_namespace_via_as_evidence`,
on the new `via_namespaced` fixture: `namespace: Some("t1")`, closing test gap
7's second half. Before the fix it saw the full `fit` explanation vouched for by
`org_visible` (ns `t2`), with the real evidence `org_hidden` (ns `t1`) masked.

One thing the ledger's reproduction does not survive contact with the code: the
hop edges **cannot be user-written**. `prepare_insert_edge` refuses a
cross-namespace edge (`GraphError::CrossNamespace`, `db.rs:12901`), so
`alice(t1) -WORKS_AT-> org_visible(t2)` is rejected at insert. The fixture gets
there the only way the store allows: a **global** rule derives the hop edges,
which is the chaining case `Explanation::via_edge` documents. The defect is real
and the leak reproduces; only the setup differs.

## 5. HTTP role-branch error path is not byte-identical: CLOSED

`http.rs:1426` (`node_edges` role branch), `http.rs:1509` (`neighborhood` role
branch), against `ReaderSnapshot::effective` (`reader.rs:509`).

`effective()` returns `Err(GraphError::Corrupt)` when the snapshot has a
non-empty delta tail and `materialize()` fails. The **old** branches reached it
through `resolve_key` / `neighborhood_masked`, which both swallow it with
`.ok()?` → `None` → **404 `key not found`**. The **new** `*_scoped` methods open
with `let state = self.effective()?;`, so the handler's `Err(e) => graph_err(e)`
arm turns it into a **5xx `Corrupt`**.

Same request, same store, different status and body: on `GET /node/{key}/edges`
and `GET /node/{key}/neighborhood` with a role token, against a server whose
reader snapshot has a corrupt WAL tail behind the frozen epoch.

**Decision, taken deliberately: keep the new behaviour.** Reporting a corrupt
store as "key not found" is the worse answer: it hides a real failure behind a
routine one, and a caller retrying a 404 will never learn the store is damaged.
The new response says what is actually wrong. This is the "good of the database"
call rather than the letter of Task 2's byte-identity constraint.

**Fix therefore is:** amend the plan's Task 2 constraint to record this as a
deliberate exception, and add the route test neither behaviour has: no test in
`crates/server/tests/` exercises a corrupt-overlay reader on these two routes,
which is why the change went unnoticed in the first place.

**Closed both ways.** The plan's global byte-identity constraint now carries
the exception, and Task 2 gains *"The one byte-identity exception: a store the
reader cannot fold"*: the trade in full, so the next reader meets a decision
rather than drift.

**The corrupt overlay is constructible, but not by the write path.**
`apply_one`'s failures are disagreements between the delta tail and the fold it
is applied to, and no sequence of public calls creates one: the tail is built
from records the live overlay has just accepted, and `materialize` is
deterministic, so a tail that folds once folds always.
`GraphDb::push_unapplyable_delta_for_test` (`db.rs`, `#[doc(hidden)]`, beside
`reader()`) appends the smallest such disagreement: an `Intern` record claiming
`u32::MAX` for a symbol the frozen interner will not hand back. It touches only
the tail, so `commit_seq` does not move and a memoised role mask stays valid,
which turns out to be the whole reproduction.

**Two corrections to this entry's reproduction, both found by the test:**

1. **A cold role-mask memo never reaches the scoped read.** `mask_for_role`
   opens with `self.effective()?` too, so on the first role request against a
   corrupt store the corruption surfaces there (**500 `roles misconfigured:
   …`**) in the old branches and the new ones alike. The divergence this entry
   describes needs the `(role, commit_seq)` memo already warm, which is the
   steady state of any served role token but is *not* what "same request, same
   store" implies.
2. **The new status is 400, not "5xx Corrupt".** `graph_err` has no `Corrupt`
   arm, so it falls through to `err_response`: `400` with the detail in the
   body. The kept behaviour is still the right one (the body names the damage
   instead of blaming the key), but the status disagrees with `role_mask_err`'s
   500 for the same condition. Left as-is: fixing it means touching the shared
   error mapping under every route in the release's last hours. **Worth a row in
   the next release's ledger, not this one's.**

**What pins it:** two tests in `crates/server/tests/http.rs`, covering both
routes each: `a_corrupt_overlay_is_reported_before_the_role_mask_resolves`
(cold memo → 500, names the corruption, never "key not found") and
`a_corrupt_overlay_under_a_warm_role_mask_is_not_a_404` (warm memo → 400, same
body test, plus a full-token read of the same store still answering 200).
Against the pre-Task-2 branches (`68b1e4d^`'s `http.rs` restored verbatim) the
warm test fails with `404 node key not found: pub1`: so it is a real
discriminator, not a description of whatever the code happens to do. Mutations
M8 (the injection hook made a no-op), M9 and M10 (`node_edges_scoped` /
`neighborhood_scoped` swallowing `effective()` into `KeyNotFound`, i.e. the old
behaviour moved into the engine) all die on it.

## 6. The exactness warning names parameters `search_hybrid` cannot accept: CLOSED

`crates/core-api/src/db.rs`, `note_ambiguous_exactness`, reached from
`search_hybrid_inner`'s vector leg via `find_similar_hnsw_masked`.

The warning says *"pass exact=True or a where= predicate"*, but `search_hybrid`
and `search_hybrid_scoped` take neither: their signatures are
`(text_field, query_text, vector_field, query_vec, label, k[, mask])`. So a
scoped hybrid search prints advice naming two arguments the caller cannot reach.

This is worse than noise given who the warning is for: the integration team it
was written for calls hybrid search, reads "pass exact=True", and finds no such
parameter. A usability feature that misdirects the user it was built for.

**Fix:** suppress the warning on the hybrid path, or give it hybrid-specific
wording that names something the caller can actually do.

**Related, not a defect:** the suppression set is a `Mutex<HashSet<..>>` on the
`GraphDb` while the test counter is a `thread_local!`, so under a concurrent
caller (`serve`, the deployment the warning exists for) the counter cannot be
used to assert once-per-index. The current test only holds because it is
single-threaded. Worth a comment so nobody later trusts the counter concurrently.

**Fixed by re-aiming the advice, not by silencing the warning.** The suppressed
alternative was the other candidate and was rejected: the approximation is just
as real on the hybrid path, and a caller who read `mask=` as a promise of
exhaustiveness is the reader this line was written for whichever door they came
in by. Silencing it would leave them with no signal at all: the original
silent-wrong-answer, restored for one caller shape. What is broken is the
remedy, so only the remedy changes.

`ExactnessCaller` (`db.rs`, private) names the two shapes that reach the leg:
`Vector` (`find_similar*`, which do take `exact` and `where`) and `Hybrid`
(`search_hybrid*`, which take neither): and is threaded from
`find_similar_vector_as` through `find_similar_hnsw_masked` to
`note_ambiguous_exactness`. The public `find_similar_vector_filtered` signature
is unchanged; it delegates with `Vector`. The hybrid line reads:

> the vector leg of a masked hybrid search on field `emb` (label `Item`) is
> answering approximately … For an exact answer over the same visible candidate
> set, run the vector leg on its own with `find_similar(field, vector, mask=…,
> exact=True)` and fuse it with `search()` yourself: `search_hybrid` itself
> takes no exactness argument.

The suppression key gains the caller shape (`(field, label, caller)`), because
once-per-index across both shapes would let whichever call came first silence
the other: leaving one caller reading advice written for a signature it does
not have, which is the defect again in a new place.

The counter's concurrency caveat is written out at
[`ambiguous_exactness_warns`] in `db.rs`: the set is store-wide and the counter
is per-thread, so it answers "once per index" only in a test that owns the
store. A sibling hook, `ambiguous_exactness_last_warning`, records the line
verbatim: the counter cannot witness *wording*, which is the entire defect.

**What pins it:** `the_hybrid_path_advises_a_call_the_hybrid_caller_can_make`
(`crates/core-api/tests/scoped_reads.rs`). It fails on the pre-fix code at the
first assertion: the hybrid caller was reading "pass exact=True or a where=
predicate" verbatim. Six mutations, all killed on the first pass: the hybrid
call site reverted to `Vector` (M1) and the direct one switched to `Hybrid`
(M6); the suppression key with the caller dropped (M2); the `advice` (M3) and
`subject` (M4) hybrid arms replaced by the vector wording; and the rejected fix
itself: an early return for `Hybrid` in `note_ambiguous_exactness` (M5), killed
by the assertion that the warning still fires once on the hybrid path.

## 7. `Scope::intersect` is `pub`, load-bearing, and untested: CLOSED

Zero tests. It is the mechanism behind spec §5.2's *"`scoped()` on a scoped
handle intersects further and never widens"*, Task 5 depends on it directly, and
its `keys` match has four arms including `(None, b) => b.clone()`: none
exercised. The highest-value test gap in the release.

**Fix:** test every arm, including the asymmetric ones, and specifically that no
combination can widen.

**Fixed**: no production change was needed; `intersect` was correct, it was
unwitnessed. Five tests in `mask.rs`:

| Test | Arm / property |
|---|---|
| `intersect_of_two_key_legs_keeps_only_the_keys_in_both` | `(Some, Some)`, both orders |
| `intersect_carries_a_lone_key_leg_from_either_side` | `(Some, None)` **and** `(None, Some)` |
| `intersect_of_two_keyless_scopes_has_no_key_leg` | `(None, None)` stays `None`, never `Some(vec![])` |
| `intersect_accumulates_role_and_namespace_legs` | role and namespace legs concatenate rather than replace |
| `intersect_can_never_widen_either_side` | every pair from five scopes: the result sees nothing either side alone does not |

**What pins it:** six mutations, all killed on the first pass: each key arm
replaced by `None`, `(None, None)` turned into an empty leg, the `(Some, Some)`
intersection turned into a union, and the role/namespace concat reduced to
`self`'s. A seventh (`intersect` starting the new scope with the left side's
**warm** cache instead of a cold one) is also killed, by the never-widen test:
it is how the "costs one rebuild and cannot be wrong" claim in the doc comment
is now witnessed.

---

## Test gaps: not defects, but the reason defects 3 and 4 were invisible

The review traced every Task 1–4 test against a reverted and a stubbed
implementation: **none of them can pass vacuously.** The problem is not dishonest
tests, it is missing ones. Close these alongside the defects above.

1. ~~**`Scope::intersect`: zero tests.**~~ Promoted to defect #7, now **CLOSED**.
2. **No test that the *role* leg re-resolves after a write.** Only the `keys` leg
   is pinned. The role leg's freshness rests entirely on `RoleMaskCache`'s
   pre-existing `commit_seq` keying, which no test here touches.
3. **No test that `Scope::clone` carries its cache safely.** Correct today,
   unpinned.
4. **`derived` is never asserted through `node_edges_scoped`**: the field Task 2
   was most at risk of changing.
5. **No HTTP-level assertion of the rewritten role branches.** The whole
   byte-identity claim rides on the pre-existing server test net. **Partly
   closed with defect #5**: the two corrupt-overlay tests are the first
   route-level assertions written *for* the rewritten branches, and they cover
   the error path on both routes. The success paths still ride the pre-existing
   net: which does hold them, but was not written against them.
6. **`degrees_scoped`'s `limit` and `where_` legs are untested under a scope**,
   though the doc comment makes a specific claim about `limit` counting visible
   rows.
7. ~~**No via-hop rule with `weight_prop`, and none with a `namespace`.**~~
   **CLOSED** with defects #3 and #4: `via_weighted` and `via_namespaced` in
   `crates/core-api/tests/scoped_reads.rs`. Seven mutations were run against the
   fix; six died on the first pass, and the seventh (swapping `evaluate`'s
   `(via, dst)` arguments) **survived**, because every fixture predicate was
   symmetric. `via_weighted`'s predicate was changed to
   `All([KeyMatch, NumericWithin])` to kill it.

## Constraints: verified clean at `9504bba`

| Constraint | Evidence |
|---|---|
| Version still 0.6.9 | `Cargo.toml:17` |
| Snapshot `VERSION_9` untouched | `snapshot.rs:30`, `:32` |
| `HNSW_BLOB_VERSION` still 4 | `hnsw.rs:2001` |
| No recall floor / `HnswParams` change | `git diff --stat b6abb08~1 9504bba -- crates/core-storage crates/core-rules` is **empty** |
| No commit trailers | all four bodies are a bare subject line |

Re-verified after the #5/#6 fix commit: `Cargo.toml:17` still `0.6.9`, and
`git diff -- crates/core-storage crates/core-rules` is empty for the whole
release **and** for the working tree. That commit touches `crates/core-api` and
`crates/server` only.

## Mutation table: the #9 / #13 / #14 fix commit

Seven mutants, all killed on the first pass. Each was applied alone and reverted
before the next.

| # | Mutation | Killed by |
|---|---|---|
| 1 | Delete the `view_for_prop` guard from `prepare_remove_prop` | `batch_remove_prop_refuses_a_view_owned_prop`, `replace_leaves_a_view_owned_prop_in_place`, `scoped_remove_view_owned_prop_refused`, `full_token_remove_view_owned_prop_refused` |
| 2 | That guard returns `Ok(false)` (silent no-op) instead of `Err` | the same four |
| 3 | Drop `view_for_prop(field).is_none()` from the stale-set filter | `replace_leaves_a_view_owned_prop_in_place`: *"the view-owned property is neither removed nor rewritten"* |
| 4 | Invert that filter to `.is_some()` | `replace_leaves_a_view_owned_prop_in_place`, `replace_makes_props_exactly_the_supplied_props`, `replace_still_works_on_a_node_the_view_does_not_cover` |
| 5 | `plan_replace`'s **supplied**-field guard `continue`s instead of erroring | `replace_supplying_a_view_owned_prop_is_still_a_row_error` |
| 6 | Drop `features = ["test-hooks"]` from `crates/server`'s dev-dep | `cargo test -p mushroomdb-server --test http` → `E0599: no method named push_unapplyable_delta_for_test` ×2 |
| 7 | Remove the `#[cfg(any(test, feature = "test-hooks"))]` gate | `strings target/release/libcore_api.rlib \| grep -c push_unapplyable_delta_for_test` → `1` (restored: `0`) |

Mutants 3 and 4 are the pair that matters for #13: 3 proves the filter is doing
work, 4 proves it is not doing *only* that work: the ordinary stale props still
have to go.

## Mutation table: the #17 / #18 / #19 fix commit

Twelve mutants. Each was applied alone and reverted before the next. Ten died on
the first pass; two survived and were killed by a test added for them.

| # | Mutation | Killed by |
|---|---|---|
| 1 | `with_scope` maps the error under the guard again (the defect) | `test_error_raised_under_allow_threads_does_not_deadlock`: the child hangs, `subprocess.run` times it out |
| 2 | `with_ref` maps the error under the guard again | **SURVIVED the whole suite** → `test_every_locking_helper_drops_the_guard_before_mapping_an_error` |
| 3 | `with_mut_unscoped` maps the error under the guard again | **SURVIVED the whole suite** → the same new test |
| 4 | Delete the `view_for_prop` loop from `check_insert_node` | `insert_node_refuses_a_view_owned_prop`, `batch_insert_node_refuses_a_view_owned_prop` |
| 5 | `check_insert_node` checks the key *before* the view-owned field | `insert_node_refuses_a_view_owned_prop_before_reporting_a_duplicate_key` |
| 6 | `BatchOp::InsertNode` passes `&[]` instead of its props | `batch_insert_node_refuses_a_view_owned_prop` |
| 7 | `supplied_view_owned_prop` never finds one | `on_conflict_insert_refuses_a_view_owned_prop_on_a_fresh_key`, `replace_supplying_a_view_owned_prop_is_still_a_row_error` |
| 8 | Invert the kept/stale partition in `plan_replace` | `replace_counts_the_view_owned_props_it_kept`, `replace_leaves_a_view_owned_prop_in_place` |
| 9 | The frame stops accumulating `kept_view_owned` | `replace_counts_the_view_owned_props_it_kept` |
| 10 | The Python report drops the `kept_view_owned` key | `test_the_report_carries_the_kept_view_owned_count` |
| 11 | `GraphDb::insert_node` passes `&[]` instead of its props | `insert_node_refuses_a_view_owned_prop` |
| 12 | The packaged stub drops the whole view-exception paragraph | `test_the_docs_state_the_view_exception_the_way_they_state_the_ns_one` |

**Mutants 2 and 3 are the ones that matter.** Neither helper is reachable from
inside `py.allow_threads` today, so no runtime test can make either deadlock:
reverting the drop in either one passes all 2379 workspace tests and all 300
Python tests. They were killed by reading the source instead, holding all three
locking helpers to the one rule so that the first method to wrap `with_ref` or
`with_mut` in `allow_threads` does not silently reopen this.

Mutant 12 was first written as a half-sentence deletion and **survived**; on
inspection that was a weak mutant rather than a test gap: it garbled the prose
but left the contract stated and `kept_view_owned` named. The assertion was
strengthened anyway (it now requires the exception in prose, not just the
identifier in the report shape) and the mutant re-aimed at the whole paragraph.

## Also outstanding

- **`cargo clippy --workspace --all-targets -- -D warnings` fails at
  `a1713df`**, on `crates/core-api/examples/sanitize_bench.rs:68`
  (`clippy::manual_repeat_n`: `std::iter::repeat(line).take(4_000)` wants
  `repeat_n`). It is the only clippy error in the workspace under
  `--keep-going`; every other target is clean. Pre-existing and unrelated to
  #9/#13/#14, but it blocks the release gate and someone owns it.
- **`7ca7741` (Task 5) has not been reviewed.** It is +1270 lines across the
  whole Python read surface: the commit where a leak matters most. It needs the
  same adversarial pass that produced this list.
- **Tasks 1-3 shipped without mutation testing.** Three of the four defects above
  are in those commits. Task 4 and Task 5 mutated deliberately and are cleaner.
  Mutation testing is now required on every task, including remediation.


---

## Closing note on #8-#11

The agent implementing these was killed mid-task by a network failure, before
it committed or reported. Its edits survived in the working tree and were
verified independently before being committed:

- fmt, clippy `-D warnings`, `mushroomdb` 1002 passed, `mushroomdb-server` 366
  passed, `pytest` 265 passed.
- **#8 was mutation-tested here, not taken on trust.** Removing the
  `refuse_if_scoped()` guard from `upsert_node` fails two tests:
  `test_upsert_node_is_not_an_existence_or_label_oracle` and the parametrised
  `test_a_keyed_write_refuses_identically_for_hidden_and_absent[upsert_node]`.
- #9's stale set now meets `view_for_prop` before becoming a `RemoveProp`, with
  a view fixture in `batch_on_conflict.rs`.
- #10's spec table states the rule: *a surface that does not raise for an absent
  key must not raise for a hidden one.*
- #11's doc now says the id mints at two points while the `RoleMaskCache` is
  installed at three, and says why the third needs no id: `commit_roles` changes
  what a *role* resolves to, and the stamp guards only the `keys` leg.

The systematic half of #8 landed too: `_WRITES_BY_KEY` parametrises every keyed
write so each one asserts that a hidden key and an absent key refuse
identically. That is the check whose absence let #8 survive. Its rows became a
`(method, key position)` cross-product under #16, so a write with two endpoints
is probed on both.


## 21 closed

`crates/server/src/mcp.rs:1443`'s `min` description now names the Python
default alongside its own, so the MCP schema an agent reads states the
deviation rather than only one half of it. Task 9 correctly declined to touch
that file (it was outside the file list the plan gave it) and reported the
gap instead of silently widening its scope. Closed here, from outside that
task, after checking `crates/server/tests/` for a schema-text assertion that
would have pinned the old wording; there is none.

Checked at the same time: `OpenOptions` carries exactly `auto_migrate`,
`repair_wal`, `read_only` (no lock opt-out) and `open_unlocked` is
`pub(crate)` with two callers, both in `SharedDb`, which locks per write. So
#20 is confirmed: the spec asked for a configuration that does not exist.

---

## 22. `archive_wal` can silently opt a store back out: CLOSED

Found by the fifth review pass, on `f9d1033` (Task 10b).

`snapshot_with(archive_wal: true)` renames the live WAL away with
`self.fs.archive_wal(archive_n)?` and wrote its replacement (the baseline that
re-emits `MULTIPLICITY_ENABLED`) **six fallible calls later**:
`write_genesis_marker`, `list_archives`, `read_archive`, `write_horizon_floor`,
`delete_genesis_marker`, `delete_archive`. Any one returning `Err` (a transient
`EIO`, an `ENOSPC` that clears, not only a crash) left the store with **no live
WAL at all** and so no declaration.

Reopen then reported `multiplicity = false`. The store stopped counting, and its
next snapshot wrote **V9**: while the archives still carried discriminant 23.
That is precisely the state V10 exists to prevent: a v0.6.9 binary reads those
archives as a valid prefix followed by a corrupt tail.

**Reproduction.** `crates/core-api/tests/multiplicity_declaration.rs`,
`a_failed_archive_cannot_opt_the_store_back_out`. A `FailOnce` filesystem wraps
`SimFs` and fails one named call exactly once, then behaves normally:
deliberately not `SimFs::with_crash_after_ops`, which latches and so cannot tell
a transient error from a power cut. Before the fix, both targets reopened opted
*out* with the archive holding discriminant 23.

**Fix: two halves, because one alone is not enough.**

1. **The baseline WAL write moved to immediately after the rename**, with zero
   fallible calls between them. This is what covers all three declarations:
   `EnableFulltext` and `EnableIndex` have no stamp to fall back on, and they
   were losable through exactly the same six calls. The genesis marker and the
   retention sweep now run after the replacement is on disk, which changes
   nothing about either (both are computed from values sampled before the
   rename).
2. **The V10 stamp is authoritative on open.** `load_from_disk` sets
   `multiplicity = true` when the WAL declared nothing, the snapshot is
   `VERSION_10`, and at least one archive exists.

Half 2 is what makes the bad state *unreachable* rather than merely unlikely:
ordering cannot close the crash window between two filesystem calls, and this
does not try to.

> **Correction (#33, sixth review).** The justification originally written here
> was unsound, and is struck. It read: "an archive exists only because
> `snapshot_with` took one, and that same call stamps the snapshot from
> `self.multiplicity` **before** it touches the WAL. So a V10 snapshot standing
> next to an archive is proof the store was opted in when that archive was made,
> and therefore that the archived WAL carries the declaration."
>
> The counterexample needs no failure at all: **archive at V9 while opted out,
> then opt in successfully.** A V10 snapshot now stands beside an archive that
> was taken while the store was *not* counting, whose WAL carries no
> declaration. The clause was right in the success case by coincidence, not by
> construction.
>
> What actually carries the conclusion is the **V10 stamp alone**: it is written
> from `self.multiplicity` before the WAL is touched, and it is also what makes
> every older binary refuse the store by name: so opting in on the strength of
> it costs such a reader nothing it was not already being told.
>
> The archive clause is kept, as a **scope restriction** rather than a proof.
> Without it the recovery would also fire on a store that reached the V10
> snapshot write and then failed with no archive present: a store that must
> stay opted out, and can, because no WAL was renamed away, nothing carries
> discriminant 23, and its next snapshot rewrites at V9. An archive is the
> marker for the one state that is not recoverable that way.
> `no_crash_leaves_discriminant_23_unguarded` refuses the clause-free rule
> directly, and was confirmed to do so by mutation (M1, #33).
>
> The fix stands unchanged; only the argument for it is replaced.

**Why it does not generalise to `EnableFulltext` / `EnableIndex`.** Those have no
equivalent of the stamp: nothing in the snapshot records them, so there is no
second copy of the evidence to recover from. Half 1 covers them (the wide
window, where an ordinary `Err` was enough) and half 2 cannot. The asymmetry is
the right one: an index declaration lost to a crash costs an operator one
`enable_fulltext` call and a rebuild, while a lost format declaration is not
recoverable by any call.

**What pins it.**
- `a_failed_archive_cannot_opt_the_store_back_out`: both targets reopen opted
  in and keep writing V10; asserts that exactly one target reaches the
  lost-declaration state, so the test cannot pass on the reorder alone.
- `a_failure_after_the_rename_keeps_the_index_declarations_too`: the ordering
  half, stated for the two declarations the stamp does not cover.
- `the_recovery_does_not_opt_a_store_in_by_itself`: a V9 snapshot next to an
  archive must not opt a store in.
- `crates/sim-harness/tests/multiplicity_crash_window.rs`
  (`no_crash_leaves_discriminant_23_unguarded`, unedited): kills the mutant
  that drops the archive clause from the recovery. It sweeps a workload with no
  archives at all, so a V10-implies-enabled rule that ignored archives would
  make a failed `enable_multiplicity` come back opted in, which that test
  refuses.

## 23. Opting in permanently forfeits the archive genesis chain: CLOSED

`enable_multiplicity` writes `snapshot.bin` (`db.rs`, the forced `keep_wal`
snapshot). The archive path samples `had_prior_snapshot` at the top of
`snapshot_with` and gates `if is_first_archive && !had_prior_snapshot` on it, so
a store that opted in **before** its first archive could never receive a genesis
marker, and `open_at` could never replay archive-resident commits from empty
state on it: permanently. Two docstrings promised the opposite in spirit
(`enable_multiplicity`: "history reachable by `open_at` stays reachable"; the
`.pyi`: "the snapshot keeps the WAL, so history stays reachable"). Both were true
of the live WAL and false of the future archive chain.

**Reproduction.** `opting_in_keeps_the_archive_genesis_chain`: insert, opt in,
insert, `snapshot_with(archive_wal)`. Before the fix `wal.genesis` was absent and
`GraphDb::open_at(&dir, 0)` returned `CommitOutOfRange`.

**Fix.** `had_prior_snapshot` is a *proxy* for "was the live WAL ever
truncated", and the proxy is only needed where the answer is unknown. New field
`snapshot_preserved_history`: true when this handle opened a store with no
`snapshot.bin` and has taken no truncating snapshot since. `had_prior_snapshot`
now defers to it. A `keep_wal` snapshot this handle took, on a store that had
none, provably left the WAL whole: so the chain really does start at genesis.

**The limitation that is real, and is now documented.** Opting in, closing the
store, and archiving in a *later* session still refuses genesis: once the handle
that took the snapshot is gone, this binary cannot tell a history-preserving
snapshot from a truncating one, and there is no persisted flag to ask (adding
one would mean a new `Fs` method, and `core-storage/src/fs.rs` is frozen for this
release). That is the answer **any** store with a prior snapshot gets, not
something `enable_multiplicity` causes. Both docstrings now say so and say what
to do instead: take the first archive in the session that opted in.

**What pins it.**
- `opting_in_keeps_the_archive_genesis_chain`: the marker is written and
  `open_at(0)` reaches the archive-resident commit.
- `a_prior_session_snapshot_still_refuses_genesis` (the documented limit.
- `a_truncating_snapshot_in_this_session_still_refuses_genesis`) the case the
  conservative rule exists for, unrelaxed.
- `crates/core-api/tests/wal_archives.rs` tests 13 and 14 (unedited): both
  cross-session, both still refuse.

## 24. A same-batch duplicate with same-batch endpoints is never counted: CLOSED

`edge_count_record` returned `None` whenever `self.ids.get(src_key)` was `None`,
which is every node created earlier in the same frame: interning happens later,
in `rewrite_wal_dense`. Task 10 documented this as a known limit. It is not a
corner: `ingest_batch` creating nodes and their edges in one frame is how a
mirror rebuild writes, which is the use case that motivated the feature. The
edge *type* had the same problem through `self.syms.get`.

Degrading to "no count" rather than a wrong count was the right instinct, but a
feature that silently does not count on its main path is not finished.

**Reproduction.** `a_duplicate_counts_when_its_endpoints_are_created_in_the_same_frame`
three inserts of `E a→b` in a frame that also creates `a` and `b`; before the
fix `degree_multiplicity` answered 1 instead of 3. And
`a_same_frame_duplicate_counts_under_a_brand_new_edge_type` for the `syms` half.

**Fix: make it count, at the seam that can.** The count is no longer named in
the batch's validate pass. That pass queues a `PlannedRec::DuplicateCount`
carrying the three *keys*, spliced back at the position the duplicate occupied;
`rewrite_wal_dense_inner` resolves it. That pass is the only one that knows the
frame's own ids (it holds the `pending` map of ids the frame's `InsertNodeId`
records will allocate, and it is where `intern_wal` assigns the edge type) so a
count for a pair created by the same frame is nameable there and nowhere
earlier.

Making it *loud* instead was the alternative the review offered. It was rejected:
a `row_error` on the primary ingest shape would fail rebuilds that are doing
nothing wrong, and a count the caller can see is missing is still a count the
store does not have. The record is unchanged (absolute `SetEdgeCount`,
discriminant 23), so nothing about replay idempotency moves.

The opt-in gate moved with it and is now single: the validate pass queues nothing
unless `preview.db.multiplicity`, so a store that never asked still allocates
nothing and writes no discriminant-23 record on this path.
`edge_count_record_pending` is deleted; `edge_count_record` remains for the
single-`insert_edge` path, where `prepare_insert_edge` has already guaranteed
both endpoints and the type resolve.

**What pins it.**
- `a_duplicate_counts_when_its_endpoints_are_created_in_the_same_frame`:
  including the reopen, so the count is durable.
- `a_same_frame_duplicate_counts_under_a_brand_new_edge_type`.
- `a_deferred_count_stays_in_front_of_a_later_delete_in_the_same_frame`: the
  splice position is load-bearing: appended counts would outlive a delete in the
  same frame and leave a `count` on an edge the store does not have.
- `a_same_frame_duplicate_writes_no_record_without_the_opt_in` (the gate.
- `batch_duplicate_insert_increments_count` (unedited)) the carry-forward
  within a frame still reaches `committed + N`.

## Mutation table for #22-#24

Fifteen mutants, each applied to `crates/core-api/src/db.rs` and run against the
full `cargo test --workspace` suite.

| # | Mutation | Result |
|---|---|---|
| M1 | Drop the V10 recovery in `load_from_disk` entirely | KILLED: `a_failed_archive_cannot_opt_the_store_back_out` |
| M2 | Key the recovery on `VERSION_9` instead of `VERSION_10` | KILLED: same, plus `the_recovery_does_not_opt_a_store_in_by_itself` |
| M3 | Drop the `!list_archives()?.is_empty()` clause from the recovery | KILLED: `no_crash_leaves_discriminant_23_unguarded` |
| M4 | Move the baseline WAL write back behind the genesis/prune steps | KILLED: `a_failed_archive_cannot_opt_the_store_back_out`, `a_failure_after_the_rename_keeps_the_index_declarations_too` |
| M5 | `had_prior_snapshot` stops deferring to `snapshot_preserved_history` | KILLED: `opting_in_keeps_the_archive_genesis_chain` |
| M6 | `snapshot_preserved_history = true` regardless of whether a snapshot existed at open | KILLED: `a_prior_session_snapshot_still_refuses_genesis` |
| M7 | A truncating snapshot no longer clears `snapshot_preserved_history` | KILLED: `a_truncating_snapshot_in_this_session_still_refuses_genesis` |
| M8 | Deferred counts stop carrying forward within the frame | KILLED: `batch_duplicate_insert_increments_count` |
| M9 | Remove the `preview.db.multiplicity` gate on the batch path | KILLED: `a_same_frame_duplicate_writes_no_record_without_the_opt_in` |
| M10 | Append deferred counts at the end instead of splicing in place | KILLED: `a_deferred_count_stays_in_front_of_a_later_delete_in_the_same_frame` |
| M11 | The deferred count no longer increments (`+0`) | KILLED: `batch_duplicate_insert_increments_count` |
| M12 | An **archiving** snapshot also clears `snapshot_preserved_history` | **SURVIVED**: see below |
| M15 | The `DuplicateCount` arm stops emitting its `Intern` record | KILLED: `query_at_scoped_deletion_is_not_retroactive`, `query_at_scoped_edges_match_a_hand_built_mask_at_the_same_commit` |
| M18 | Remove the opt-in gate from `edge_count_record` (single-edge path) | KILLED: `multiplicity_off_writes_no_new_record`, `multiplicity_disabled_reports_unique_degree` |
| M21 | The archive baseline stops re-emitting `MULTIPLICITY_ENABLED` | KILLED: `a_failed_archive_cannot_opt_the_store_back_out` |

**M12 is an equivalent mutant, and the argument is short enough to check.**
`snapshot_preserved_history` is read at exactly one place: the
`had_prior_snapshot` expression, which is consulted only under
`is_first_archive`. `archive_wal` always adds an archive, retention pruning with
`keep > 0` always leaves at least one, and nothing else in a session removes the
last: so `existing_archives` is non-empty for every archiving snapshot after the
first, and the flag's value from that point on is never read again. Leaving it
`true` is the honest value (an archiving snapshot moves history, it does not
truncate it); M12 makes it dishonest and unobservable. It is not killed because
there is nothing to observe, and no test was added for it: pinning an
unobservable value would need a seam invented for the purpose.

M21 is worth a second look for the opposite reason. It survives on the *archive*
path's own merits (the V10 recovery would restore the declaration anyway) but
it is killed because the reordered baseline write now lands before the injected
failure, so the reopened store finds the declaration in the live WAL rather than
inferring it. The re-emission is still load-bearing on the `keep_wal=false`
truncating path, where there are no archives and so no recovery.

## 25. `f9d1033` falsified two spec statements and amended neither: CLOSED

Found by the fifth review (F5). Two statements survived the V10 commit and were
false after it:

1. **§5.13's contract bullet**: *"CSR stays a set. No multi-edges, no
   snapshot-format change (V9 unchanged)."* `f9d1033` adds V10 and makes an
   opted-in store write it. This is the sentence a later implementer would read
   to conclude the release takes no format step.
2. **The §7 D8 `CORRECTION, 2026-09-18` block**: which described a 0.6.9 binary
   *silently discarding every commit after the first discriminant-23 record*.
   `f9d1033` closes that hole: the V10 snapshot is read first and refused by
   name, so the truncation is unreachable. The block's guidance to Task 12
   ("the CHANGELOG must say this plainly") pointed at a false statement.

This is defect #10's class exactly (a correct deviation from the spec that the
spec was never told about) which #10 closed as a standing process rule.

**Fix.** `75de6f5` amended both, in `bca0856`'s style: the evidence is added
rather than the old text deleted, so the next reader sees what was asked and
what the answer turned out to be. No behaviour to pin: this is a documentation
closure, and the code it documents is pinned by `snapshot_v10.rs`.

Everything else that stated the old behaviour was already correct at `f9d1033`:
`mushroomdb.pyi`'s `enable_multiplicity`, the Rust binding docstring,
`db.rs`'s `enable_multiplicity` doc, and `docs/format-stability.md`.

## 26. `format_version()`'s doc outran the code: CLOSED

Found by the fifth review (F6). `GraphDb::format_version()` returns
`snapshot::VERSION` (= `VERSION_9`) and its doc read *"On-disk snapshot format
version this binary writes and reads."* As of `f9d1033` this binary writes 9
**or** 10 depending on the store (`version_for`) and reads 5 through 10, so the
sentence was wrong on both halves. It is public API, reachable from the CLI
(`cli/src/lib.rs` reads the re-exported `SNAPSHOT_VERSION` as `current`) and
from any embedder.

**Fix.** `75de6f5` reworded it to say what it is (the floor, the version a
store that has opted in to nothing writes) and to point at
`snapshot::version_for` for the rest. The name was left alone deliberately:
renaming a public function to fix a doc is a breaking change for a defect that
is a sentence.

`crates/core-api/tests/snapshot_v10.rs` asserts `Db::format_version() == 9`,
which is now a correct pin of a correctly-described value rather than a pin of
stale semantics.

## 27. A fourth mmap-container enumeration survived the unification: CLOSED

Found by the fifth review (F8). `f9d1033`'s message said it unified three copies
of the container-version list into `is_mmap_container`; it did, and the review
verified all three. A fourth survived in `snapshot::decode`'s match arm
(`VERSION_8 | VERSION_9 | VERSION_10 =>`), because a match arm cannot call a
function.

No live gap: the arm was updated correctly for V10. The risk is forward: adding
V11 would have required editing three things no test ties together (the arm,
`MMAP_CONTAINER_VERSIONS`, and its `[u16; 3]` length), and
`every_version_the_encoder_writes_is_mmap_able` never exercises `decode`, so a
V11 in `version_for` and the array but not the arm would produce a store this
binary writes and then refuses to open, with the suite green.

**Fix.** `75de6f5` made the arm a match guard (`v if is_mmap_container(v) =>`,
which a guard *may* call) and made `MMAP_CONTAINER_VERSIONS` a slice so its
length is not a fourth thing to keep in step. `MMAP_CONTAINER_VERSIONS` is now
the only place the set is written down.

## 28. `roles()`'s scoped refusal is a `ValueError`, and no doc said so: CLOSED

Found by the fifth review (F7). `bindings/python/src/lib.rs`'s `roles()` refuses
a scoped handle with `PyValueError`. Every other scoped refusal in the binding
goes through `refuse_if_scoped` and raises `ReadOnly`, a `MushroomError` and so
a `RuntimeError`. Neither the docstring nor the `.pyi` named the class.

**The class is kept, deliberately.** Both are defensible; the reasons for
`ValueError`:

- `ReadOnly` means *a scoped handle never writes*. `refuse_if_scoped` is reached
  from exactly three places (`with_mut`, `upsert_node` and `create_rule`) and
  all three are writes. `roles()` is a read, and the only read refused outright,
  so it has no `ReadOnly` precedent to be inconsistent with. Raising one here
  would make that class mean two different things.
- `MushroomError`'s subclasses classify engine conditions. Calling `roles()` on
  a scoped handle is caller misuse with no engine involvement: the same kind of
  thing as `scoped()`'s empty-scope refusal, which is already a `ValueError`.
- `test_roles_is_refused_on_a_scoped_handle` has pinned `ValueError` since
  `9c21ef5`. Changing it is a breaking change to a shipped class for no gain.

**What was wrong is the silence, and that is what was fixed.** The docstring and
the `.pyi` now both name `ValueError`, say it is **not** a `MushroomError`, say
why, and state the cost plainly: a sidecar that wraps its boot-time role check
in `except MushroomError` does not catch this one, and should catch `ValueError`
too or call `roles()` before narrowing the handle.

One correction to the review, which argued partly from a misreading: it says the
note on `scoped()` "describes the `ReadOnly` shape". It does not. That note says
a scoped handle "refuses every write" and names `ValueError` for its own
empty-scope refusal; it names `ReadOnly` nowhere. So the docs were silent on the
class, not wrong about it.

**What pins it.**
- `test_the_roles_refusal_is_a_plain_value_error_and_both_docs_say_so`: asserts
  `type(err.value) is ValueError` and `not isinstance(err.value,
  MushroomError)`, then requires both the live `__doc__` and the **packaged**
  `__init__.pyi` to name `ValueError` and `MushroomError`. That is defect #18's
  shape: behaviour right, sentence absent.
- `test_roles_is_refused_on_a_scoped_handle` (unedited) still pins the class.

## 29. `degrees_multiplicity` rebuilt both views once per row: CLOSED

Found by the fifth review (F9), marked SUSPECTED and perf-only because the
reviewer could not benchmark it. Benchmarked here: the rebuild costs real,
measurable time and has been removed, but it is a minority of the gap the
review pointed at: see "the finding is confirmed and its explanation is not",
below.

`multiplicity_directed_degree` opened with `self.topo_view()` and
`self.edge_props_view()` and was called once per row from `degrees_inner`'s
`filter_map`. The unique arms beside it take `&view.topo` / `view.syms` from the
single `let view = self.view();` hoisted above the loop.
`edge_props_view()` reaches into the mmap'd base's rkyv `edge_props_section()`
on every call, so an N-row `degrees(multiplicity=True)` did N section accesses
where the unique reading does one.

**Measured**, `crates/core-api/tests/f9_bench.rs`, release profile, 20 000 nodes
at fanout 4 with every pair inserted twice, snapshotted and reopened so the
mmap'd-base branch is the one taken, 5 reps, median (min in brackets):

| | before the hoist | after |
|---|---|---|
| `degrees(multiplicity=True)` | **16.68 ms** (16.61) | **14.11 ms** (13.89) |
| `degrees()` (unique), same run | 2.19 ms (2.14) | 2.18 ms (2.01) |
| ratio to the unique reading | 7.61x | 6.48x |

**The finding is confirmed and its explanation is not.** The per-row rebuild is
real and removing it is worth 2.57 ms: 15% of the multiplicity path, about
0.13 us per row. But it accounts for only 18% of the 14.5 ms gap. The rest is
inherent to what the feature does: the count is a property lookup per
*neighbour*, so this fixture does 80 000 `edge_props.get` calls the unique
reading does not do at all. `EdgePropsView::get` at ~0.15 us accounts for the
remaining ~12 ms almost exactly.

So a reader of this row should not expect the hoist to close the gap, and no
later change should be justified by "F9 said the multiplicity path was 7.6x".
The residual is the price of counting, it is paid only by callers who pass
`multiplicity=True` (which defaults to `false` everywhere), and it is not filed
as a defect.

Caveat on the evidence: this is one A/B, two processes, same machine, no other
load. The 2.57 ms difference is far outside the within-run spread (~0.1 ms at
each point) but cross-run system noise is not controlled, so treat 15% as the
shape of the result rather than a figure to three places.

**Fix.** `multiplicity_directed_degree` now takes `&TopologyView`,
`&EdgePropsView` and `&Interner` as parameters, exactly as the unique helpers
do. `degrees_inner` passes `view`'s own halves, so all three arms read the same
state from the same view; the two single-node callers build the views once each,
which is what they did before.

Correctness is untouched: `view()` is built from exactly `self.topo_view()` and
`self.edge_props_view()`, so the two paths were already reading the same state.

**What pins it.** Nothing new: this is a hoist with no behavioural surface, and
a test asserting "the view is built once" would be pinning an implementation
detail through a seam invented for the purpose. The existing multiplicity
degree tests (`degrees_multiplicity_sums_counts_per_row`, `counts_are_per_pair`,
`scoped_multiplicity_counts_visible_pairs_only`,
`test_degree_multiplicity_counts_visible_pairs_only`,
`test_degrees_multiplicity_filters_both_sides`) all pass unedited, which is the
claim that matters: the answer did not move.

`f9_bench.rs` is **kept and marked `#[ignore]`**. `75de6f5` committed it while
its own header still said "TEMPORARY: Not committed", so it was running a
20 000-node, 160 000-insert build (about thirteen minutes) inside every
`cargo test --workspace`, while asserting nothing about timing. A test that
cannot fail should not be in the default run; a measurement that took this long
to produce should not be thrown away. So it stays, with the header rewritten to
say what it is and how to run it:

```text
cargo test -p mushroomdb --release --test f9_bench -- --ignored --nocapture
```

The workspace `passed` count is unchanged by the pair of changes: `f9_measure`
leaves the default run and `a_rule_claiming_the_reserved_count_name_cannot_collide_with_it`
(#30) joins it.

## 30. A rule may name `count`, the reserved edge property: CLOSED, NOT REPRODUCIBLE

Found by the fifth review (F10), marked SUSPECTED. The premise is right and the
consequence is not.

**The premise holds.** `EDGE_COUNT_PROP` is `"count"`, and it is stored in the
same `edge_props` map, keyed the same `(etype, src, dst, name)` way, that a
rule's `weight_prop` writes into. `RuleDef::validate` constrains `weight_prop`
in no way (it is not checked for emptiness, let alone against a reserved list)
and `MutPreview::check_create_rule` adds only a name-collision and a rule-chain
cycle check. `f9273a6` refuses Cypher `SET r.count` by name and nothing else.
`enable_multiplicity` does no pre-flight scan. All of that is as the review says.

**The consequence does not.** The review predicted that *"the first duplicate
`insert_edge` after opting in overwrites the rule's value with `weight + 1`"*.
Constructed and run: three shapes, in a throwaway probe that is deliberately
not in the tree; what it found is now asserted by the committed test named at
the end of this section. It does not happen, because three independent
properties keep the two apart.

1. **A rule-owned edge is not insertable by hand.** `prepare_insert_edge`
   answers `GraphError::RuleOwned` for any pair in a rule's provenance, so a
   duplicate insert never reaches `edge_count_record` for a pair whose weight a
   rule wrote. Probed: both inserts refuse, the weight is still `Float(1.0)`.
2. **A rule never writes a weight onto a user's edge.** Every one of the six
   weight-writing sites in `core-rules`'s engine is guarded by `already ||
   prov.contains(&triple)`, and `topo.add_edge` returns `false` for a pair that
   already exists, so a pre-existing user edge is never entered into provenance
   and never annotated. The comment at `engine.rs:1305` says so in as many
   words. Probed in the reverse order: the count stays `Int(2)` across
   `create_rule`, and `explain` reports no stored weight for the pair.
3. **The types do not overlap.** A weight is always `Value::Float`; the count
   readers (`edge_insert_count`, `multiplicity_directed_degree`'s `count_of`)
   take only `Value::Int(n) if n > 0`. A Float in the slot reads as the
   absent-means-one default, not as a count.

**So no guard was added.** Refusing `weight_prop: "count"` in `create_rule`
would be a new refusal for a name that works correctly today, and it would
break every store that already carries such a rule on its next replay. A
pre-flight scan in `enable_multiplicity` would refuse an opt-in that is safe.
Neither is warranted by a collision that cannot be constructed.

**What pins it.** `a_rule_claiming_the_reserved_count_name_cannot_collide_with_it`
(`crates/core-api/tests/multiplicity.rs`) builds both orders and asserts both
outcomes, so barriers 1 and 2 are now regression-pinned rather than incidental.
Its docstring states plainly that it does **not** reach barrier 3: a `FieldEqual`
rule scores `1.0`, which a Float-accepting reader and the absent-means-one
default would both report as 1, so that barrier is stated and not pinned.

## 31. Row 21's status cell outlived its own fix: CLOSED

Found by the fifth review (F11), cosmetic. Row 21 read `**CLOSED**: one string,
not yet applied`, and `bab8f4e` had applied that string to
`crates/server/src/mcp.rs` two commits before the review ran. The status was
right; the trailing clause was not. It matters only because
`check-defect-ledger.sh` prints the status cell verbatim on failure, so it would
have been read aloud at release time.

**Fix.** The cell now points at `bab8f4e`. Found while fixing it: the `## 21.`
section's own heading still read `— OPEN`, and its body still described the
string as a to-do, which the review had not spotted. Both are corrected. No
behaviour to pin.

The `## 20.` section had the same shape from the other direction (`75de6f5`
closed it and the section still read as outstanding) so it is corrected too,
under its own row rather than here.

## Mutation table for #16, #28, #29, #30

Applied one at a time and reverted; the Python rows were built with `maturin
develop --release` between each.

| # | Mutation | Result |
|---|---|---|
| M1 | An unscoped `node_info(src)` existence read in the binding's `insert_edge`, before the refusal: defect #8's shape on the `src` argument | KILLED: `test_a_keyed_write_refuses_identically_for_hidden_and_absent[insert_edge-src]`. **`[insert_edge-dst]` stayed green**, which is defect #16 demonstrated rather than argued: the old one-position parametrisation would have passed this mutant. |
| M2 | Delete the exception-class paragraph from `mushroomdb.pyi`'s `roles` | KILLED: `test_the_roles_refusal_is_a_plain_value_error_and_both_docs_say_so`, on the packaged `__init__.pyi` half |
| M2b | Restore the pre-fix Rust docstring (`Refused on a scoped handle: see the note on scoped().`) | KILLED: same test, on the `__doc__` half |
| M3 | `roles()` raises `ReadOnly::new_err` instead of `PyValueError` | KILLED: `test_roles_is_refused_on_a_scoped_handle` **and** the new class assertion |
| M4 | Remove the `is_rule_owned` refusal from `prepare_insert_edge` (barrier 1) | KILLED: `a_rule_claiming_the_reserved_count_name_cannot_collide_with_it` |
| M5 | Replace all six `already \|\| prov.contains(&triple)` weight guards in `core-rules`'s engine with `true` (barrier 2) | KILLED (same test, `left: Some(Float(1.0)), right: Some(Int(2))`) which is F10's predicted collision, visible only once the barrier is gone. `core-rules` was restored and verified at zero changed bytes afterwards. |
| M5a | The same mutation applied to `apply_desired`'s guard **only** | **SURVIVED**: that is not the site `create_rule`'s backfill reaches. Recorded because it was run and reported before M5 widened it; it says the test is specific about which path it exercises, not that the guard is unpinned. |
| M6 | `multiplicity_directed_degree` reads `self.topo_view()` per call again (#29 reverted) | **NOT RUN as a mutant**: #29 is a hoist with no behavioural surface, so no test can kill it. Its evidence is the benchmark, above. |

## 32. `enable_multiplicity`'s failure contract was false: CLOSED

Found by the sixth review pass, on `781196f`.

`enable_multiplicity`'s `# Errors` section promised that anything
`snapshot_with` can return leaves "the store … opted *out*", with a stray V10
snapshot "which the next snapshot rewrites at V9". Both halves are false for a
store that already holds an archive.

**The sequence, and no crash is needed.**

1. The store is opted out. `snapshot_with(archive_wal: true)` runs: **V9**
   snapshot, one archive, no declaration anywhere.
2. `enable_multiplicity()` sets `self.multiplicity = true` and writes the
   **V10** snapshot: deliberately first, because that ordering is the guard.
3. The call then fails, in `snapshot_with`'s tail or in `log_then_apply`.
   `forced.is_err()`, so `self.multiplicity = false` and the call returns `Err`.
4. On reopen: the WAL declares nothing, the snapshot is V10, an archive exists.
   The recovery in `load_from_disk` sets `multiplicity = true`.

The one-way format step completes from a call that returned `Err` and reported
the store opted out. The second half of the promise falls with the first: the
next snapshot is written from `multiplicity`, which is now `true`, so it is V10
again, not V9.

**The behaviour is kept, because the failure direction is the safe one.** The
V10 stamp is written *before* the declaration, so every reachable intermediate
state is one a pre-v0.6.10 binary refuses by name rather than truncates at. No
data loss, no silent downgrade. What was wrong is the documentation, and the
documentation is what changed.

**Corrected in four places**, all of which carried some form of the promise or
were silent where they should not have been:

- `crates/core-api/src/db.rs`: `enable_multiplicity`'s doc gains a "This call
  is not atomic, and an `Err` does not undo it" section naming both failure
  shapes, saying why they are safe, and directing the caller to reopen and ask
  `is_multiplicity_enabled()`. The `# Errors` list now points at it instead of
  promising a rollback. The `if forced.is_err()` comment inside the body said
  "Nothing was declared, so nothing is enabled"; it now says what the line
  actually does.
- `docs/format-stability.md`: a new `##### enable_multiplicity() is not atomic`
  subsection under the discriminant-23 heading. The surrounding text calls the
  V9-stays-readable property "the property the whole design rests on", which is
  still true and is left standing: it is about a store that never calls the
  method. What is added is that a store that *did* call it and got an exception
  cannot read the outcome off the return value.
- `bindings/python/src/lib.rs` (the same correction in the binding docstring.
- `bindings/python/mushroomdb.pyi`) and in the stub.

**What pins it.** `a_failed_opt_in_beside_an_archive_comes_back_opted_in`
(`crates/core-api/tests/multiplicity_declaration.rs`). It archives at V9 while
opted out, fails the declaration's `append` via `FailOnce`, and asserts the
whole chain: the call returns `Err`, the handle reports `false`, the survivor
carries a V10 snapshot beside an archive that holds **no** discriminant-23
record, and the reopen comes back **opted in**. It asserts what the code does;
the old docstring predicted the opposite, which is the sense in which it was a
failing test of the documented contract.

## 33. The recovery's stated inference is unsound: CLOSED

Found by the sixth review pass, on `781196f`. The fix from #22 stands; its
argument does not.

Row 22 and the comment at the recovery site both justified the predicate with:
"a V10 snapshot standing next to an archive is proof the store was opted in when
the archive was made, and therefore that the archived WAL carries the
declaration."

**Counterexample, with a fully successful opt-in.** Archive while opted out (V9
snapshot, archive taken by a store that is not counting), then call
`enable_multiplicity()` and let it succeed (V10 snapshot). A V10 snapshot now
stands beside an archive whose WAL carries no declaration. Nothing failed. The
clause was right in the success case by coincidence; #32's sequence is the case
where it is wrong and the recovery fires anyway.

**The V10 stamp alone is what carries the conclusion.** It is written from
`self.multiplicity` before the WAL is touched, and it is also what makes every
older binary refuse the store by name: so opting in on the strength of it costs
such a reader nothing it was not already being told.

**Decision: the archive clause is KEPT**, restated as a *scope restriction*
rather than a proof. Two reasons, one empirical and one substantive.

- Dropping it breaks an existing test, unedited.
  `crates/sim-harness/tests/multiplicity_crash_window.rs`'s
  `no_crash_leaves_discriminant_23_unguarded` asserts
  `recovered.is_multiplicity_enabled() == has_discriminant_23(&wal)` across
  every crash point of an opt-in workload that takes no archive at all. The
  clause-free rule opts those survivors in. Confirmed by mutation M1 below:
  row 22 predicted this, and the prediction held.
- It is the right line anyway. Without the clause, *every* failed
  `enable_multiplicity` would complete itself on the next open, including on a
  store with no archive: a store that must stay opted out, and can: no WAL was
  renamed away, nothing carries discriminant 23, and its next snapshot rewrites
  at V9, putting it back within reach of every older reader. An archive is the
  marker for the one state not recoverable that way.

**The invariant, whichever way the clause goes: the recovery must never opt in a
store whose snapshot is not V10.** A V9 store has made no promise to an older
reader, so opting it in would start writing discriminant 23 behind a stamp that
does not guard it.

**What pins it.**
- `the_recovery_never_opts_in_a_store_whose_snapshot_is_not_v10`: an opted-out
  store archives three times; every reopen must stay opted out, and the fixture
  asserts V9 and the growing archive count each round so the test cannot pass
  vacuously. Kills M2 and M3.
- `the_recovery_does_not_opt_a_store_in_by_itself` (existing, unedited): the
  single-archive case; also kills M2 and M3.
- `no_crash_leaves_discriminant_23_unguarded` (existing, unedited): kills M1,
  the clause-free rule.
- `a_failed_archive_cannot_opt_the_store_back_out` (existing, unedited): kills
  M4, the recovery removed entirely, so the clause is not dead code.

Row 22's justification paragraph is struck and replaced in place, above.

## 34. The rollback was already unreliable on `f9d1033`: CLOSED

Found by the sixth review pass, on `781196f`. No code change; this is #32's
contract defect reached by a second, older route.

`log_then_apply_with` appends the frame, *then* fsyncs it, then applies
(`crates/core-api/src/db.rs`, the `fs.append` / `wal_needs_sync` pair). If the
sync fails, `MULTIPLICITY_ENABLED` is already in `wal.bin`. `enable_multiplicity`
sets `self.multiplicity = false` and returns `Err`; the next open replays the
record and the store is opted in.

No archive is involved and the open-time recovery plays no part, so this route
predates `44c8edb` entirely: the "left opted out" promise was false on `f9d1033`
too, when it was first written. That matters for how #32 is read (the recovery
did not introduce the hole, it widened an existing one) and it is why the
correction is stated as "this call is not atomic" rather than as a caveat about
archives.

Making it atomic would mean an fsync-before-visible protocol for a one-record
declaration, and it would buy nothing: the failure direction is already safe,
because the V10 stamp precedes the record on every path. The contract is what
was wrong, and the contract is what changed.

**What pins it.**
`a_failed_opt_in_whose_record_reached_the_wal_comes_back_opted_in`
(`crates/core-api/tests/multiplicity_declaration.rs`). `FailOnce::DeclarationSync`
lets the append through and fails the barrier that follows it. The test asserts
the survivor has **no archives**, that `wal.bin` already carries the declaration,
that the V10 stamp is still in front of it, and that the reopen is opted in.

## Mutation table for #32, #33, #34

Applied one at a time to `crates/core-api/src/db.rs` and reverted; each run
covered `mushroomdb`'s `multiplicity_declaration`, `snapshot_v10` and
`multiplicity` test targets plus `sim-harness`'s `multiplicity_crash_window`.

| # | Mutation | Result |
|---|---|---|
| M1 | Drop the archive clause: recover on `!multiplicity && snapshot_version == Some(VERSION_10)`: the alternative predicate the brief offered | KILLED: `no_crash_leaves_discriminant_23_unguarded` (sim-harness, unedited). This is why the clause is kept: the sweep reaches survivors with a V10 snapshot, no declaration and no archive, and the clause-free rule opts them in. |
| M2 | Drop the version clause: recover on `!multiplicity && !list_archives()?.is_empty()`, letting the recovery fire on a **V9** snapshot | KILLED: `the_recovery_never_opts_in_a_store_whose_snapshot_is_not_v10` (new) **and** `the_recovery_does_not_opt_a_store_in_by_itself` (existing) |
| M3 | Widen the version clause to `snapshot_version.is_some()`: the same V9 hole, reached by weakening rather than deleting | KILLED: the same two tests |
| M4 | Remove the recovery entirely (`if false && …`) | KILLED: `a_failed_archive_cannot_opt_the_store_back_out` (existing) **and** `a_failed_opt_in_beside_an_archive_comes_back_opted_in` (new). The second is what shows the new test is not merely restating the old one. |
| M5 | Replace the `!db.multiplicity` guard with `true` | **SURVIVED: equivalent mutant.** Setting `multiplicity = true` on a store where it is already `true` is a no-op; the guard is a short-circuit for `list_archives()`, not a behavioural condition. Recorded rather than papered over: no test should exist to kill it. |
| M6 | Move `log_then_apply_with`'s fsync **before** its append, so the barrier can no longer strand a durable record | KILLED, but **discarded as too blunt to be evidence**: all 18 tests in the `multiplicity` target fail, so it says nothing about which test pins #34. Recorded because it was run. M7 is the discriminating version. |
| M7 | Give the `forced.is_err()` arm a **real** rollback: capture `wal.bin` before the call and `write_atomic` it back on failure, the contract the old docstring described | KILLED: `a_failed_opt_in_whose_record_reached_the_wal_comes_back_opted_in`, **and nothing else in the four targets**. That is #34 pinned exactly: the test fails if and only if the rollback the docs promised actually exists. |

## 35. `acceptance-0.6`'s latency budgets threshold one quantity four times: CLOSED

Found when `code-graph` failed on PR #25 at `touch latency (634 ms > 600 ms)`.

The first three data points pointed at 0.6.9: 398 ms on `4896a895` (09-16, green),
then 602 ms on `cab4070` (the v0.6.9 merge) and 616 ms on `c58ef66`. All four
legs moved together by ~215 ms, which is the signature of a fixed cost, and the
merge commit looked like where it landed.

More history falsified that. Touch medians on green runs, unchanged code
underneath:

| date | touch | map | brief | explore |
|---|---|---|---|---|
| 09-11 | 359 | 348 | 362 | 333 |
| 09-13 | 487 |  |  |  |
| 09-14 | 557 |  |  |  |
| 09-15 | 588 | 571 | 597 | 556 |
| 09-16 | 398 | 384 | 405 | 372 |

09-15 reads 588 ms against a 600 ms budget: 98% of it, two days before v0.6.9
merged. The spread is ~1.8x on code that did not change, so the budget was inside
the runner's noise band and the crossing was a matter of when, not of what.

What the legs measure, on a 522-file graph, release binary, warm local SSD:

| command | wall clock |
|---|---|
| `--version` (opens nothing) | 3 ms |
| `stats` (opens the store, then almost nothing) | 371 ms |
| `map` | 376 ms |
| `brief` | 401 ms |

So ~95% of every reading is store open and 0-30 ms is the command. The four
budgets are four thresholds on one shared quantity. That is also why they move
as a block: they are the same measurement taken four times.

This branch measured locally reads 379/373/389/364 against the pre-0.6.9 green
CI of 398/384/405/372: HEAD contains everything 0.6.9 added, so a 215 ms
regression in that code would appear here. It does not.

**Fixed:** budgets to 1400 ms, ~2x the worst reading observed on unchanged code,
so a doubling of store-open cost still fails the gate while runner load does not.
`map` keeps 3000 ms, being the one leg that also grows with graph size. The
comment in `ci.yml` now states what the numbers measure; its previous "3x the
local budgets" rationale had been outgrown by the runner.

A gate that could catch a 200 ms regression is not reachable on a hosted runner
with this variance. `scripts/bench-code-graph.sh` is where the product's real
numbers come from, and this repository already keeps its throughput and p95 gates
out of CI for the same reason.

## 36. Store open is ~371 ms and dominates every code-graph command: CLOSED

Measured while diagnosing #35, and recorded so the number is not lost.

`stats` opens a 522-file store and does almost nothing else, and it takes 371 ms
against 3 ms for a command that opens nothing. Every code-graph command pays it:
`touch`, `map`, `brief` and `explore` all land within ~30 ms of each other
locally because the work each does is small beside the open.

**Not introduced by 0.6.10**, and not by 0.6.9: CI read the same block at
359 ms on 09-11. Where in the stack the time goes was unknown when first recorded.

**Picked up in 0.6.11.** Task 1 measured the open and located the cost in WAL replay
and the post-replay block. Task 11 reproduced with a controlled 30,000-entity fixture
(456 ms vs 3.8 ms with no full-text pair). Task 8 halved it: 456 ms → 227 ms by
skipping the redundant replay backfill on the open path. Nothing about this row is a
regression 0.6.10 introduced, and no caller's correctness depends on it.

---

### MEASURED, 2026-09-23 (v0.6.11 Task 1). The row reproduces, and the population that pays it is narrower than this row assumed.

Machine: Apple M4 Pro, macOS 15.7.3, arm64. Binary: `mushroomdb 0.6.10`, release
profile. Store: `ingest-git` of this repository: **1,000 commits, 524 files, 8,622
symbols**, i.e. the same shape the original reading used.

**Total wall clock, `stats`, untraced, 7 runs:** 420, 370, 370, 360, 490, 380, 400 ms:
**median 380 ms**, against a baseline of 0 ms for a command that opens nothing
(`--version`). The row's 371 ms **reproduces**, one release later.

**Where it is not.** Phase checkpoints (median of 5, `MUSHROOMDB_TRACE_OPEN`):

| Phase | Cumulative |
|---|---|
| `restore_v8_base` | 1.72 ms |
| `base assigned` | 1.75 ms |
| `ensure_v8_base_sections_loaded` | **66–97 µs** |
| `lazy sections loaded (WAL path)` | 1.9 ms |
| `wal replay done` | 384 ms |
| `open_with complete` | 524 ms |

The mmap and every section decode together are **~2 ms, about 0.5 % of the open**. In
particular `ensure_v8_base_sections_loaded` (the `to_vec()` of provenance, HNSW and IVF
that `core-rules/src/engine.rs:2914` warns can reach 115 MiB) costs **under 100 µs
here**. On this store that copy does not materialise, and it should not be attacked on
the strength of the comment alone.

**Where it is, and the honest limit of this measurement.** Everything is in WAL replay
and the post-replay block (full-text `rebuild_all`, `prop_index.rebuild_all`,
`rebuild_node_ns`, roles, `fold_now`). **The split between those two cannot be read off
these numbers.** The instrumentation prints one line per `section_bytes` call and there
are **39,654 of them per open**; a traced run takes ~540 ms against 380 ms untraced, so
roughly 160 ms of the traced figure is the tracing itself: concentrated in exactly the
two phases under question, because those calls come from the replay backfill and from
`rebuild_all`, in unknown proportion. Settling it needs a timer around `rebuild_all`
specifically, which is a code change and therefore not this task.

**The finding that matters most: this is code-graph-shaped, not intrinsic to opening a
store.** A demo **entity** store opens in **~2 ms** and makes **zero** `section_bytes`
calls, because nothing enabled full-text on it and `rebuild_all` early-returns
(`fulltext.rs:705-707`). An `ingest-git` store enables **11–12** full-text pairs
including `File.body` (the entire source text of every file) via
`cli/src/structure.rs:88-97` and `cli/src/ingest_git.rs:839`, `:1278`.

That 2 ms figure carries its own caveat and must not be over-read: the demo store holds
60 nodes, so it bounds nothing about a 30k-entity store. What it does establish is that
the cost tracks full-text-enabled content volume, not the act of opening.

**Consequence for 0.6.11.** The population paying this row is the code-graph door, which
0.7 removes. Task 8 (guarding the duplicate full-text build) is therefore **not justified
by this measurement** and is deferred within the release to Task 11, when a ~30k-entity
fixture exists. Re-measure there:

- If a 30k entity store with full-text enabled opens slowly, Task 8 is justified and the
  row stays open.
- If it opens in milliseconds, **close this row as code-graph-only** and let 0.7's
  removal retire it.

---

### MEASURED AGAIN, 2026-09-25 (v0.6.11 Task 11). The first conclusion above was wrong: this is **not** code-graph-specific.

The 2 ms entity figure came from a 60-node demo store, which bounds nothing. A controlled
pair at the deployment's actual size: 30,000 entities, snapshotted, median of five opens,
via `crates/core-api/examples/entity_open_bench.rs`:

| 30,000-entity store | median open |
|---|---|
| three indexed text fields (`Talent.bio`, `Talent.name`, `Company.name`) | **456 ms** |
| the identical store with no pair enabled | **3.8 ms** |

120x, attributable entirely to full-text, and **worse than the 380 ms code graph**. The cost
tracks indexed text volume, not store type. Any entity store using `hybrid_search` or
`remember` has a pair enabled, so 0.7's removal of the code-graph door retires nothing here.

**FIXED in v0.6.11 (Task 8): 456 ms → 227 ms.** The redundant half was the *replay
backfill*, not `rebuild_all`. `load_from_disk` replays frames and then calls `rebuild_all`
unconditionally, which clears every posting and rewrites it: and every snapshot re-emits one
`EnableFulltext` record per enabled pair, so the open does a full tokenise-and-stem scan per
pair and discards all of it. `refresh()` also replays frames but is followed only by
`fold_now`, so its backfill is load-bearing and is untouched. The guard is scoped to the open
path alone.

**Row 36 stays OPEN.** 227 ms is halved, not solved. What remains is the surviving
`rebuild_all` pass, whose real fix is persisting the index as a snapshot section: a format
change, deliberately out of this release (spec §3). The measurement and the 2x are the
release's contribution.

---

### CORRECTED, 2026-09-30. The index table briefly said CLOSED; that was wrong.

`a7ede6e` (2026-09-29) flipped this row's status cell from `DEFERRED to 0.6.11` straight to
`CLOSED`, on the instruction that a shipped-and-passed deferral target is itself a defect (true, but the fix it applied was the wrong one. The residual this row names)
persisting the
full-text index as a snapshot section, so open does not rebuild it from scratch: was never
done; only the redundant *duplicate* build was removed (Task 8, above). The 227 ms figure this
row measures is still live and still cited as a real constraint in three places on this branch:
`docs/roadmap/v0.7-memory-write-path-spec.md` §3.1 (why an existing store is never silently
schema-upgraded), the `holds_a_store`-gated guards in `run_mcp` and `run_serve`
(`crates/cli/src/main.rs`) that exist *because* declaring full-text on a populated store pays
this cost at open, and `docs/roadmap/v0.7-plan-1-handoff.md`. A row cannot be CLOSED while the
rest of the branch treats its cost as the live reason for a design decision.

The honest status was available the whole time: **DEFERRED to 0.8**, not re-deferred to 0.6.11
again (already shipped) and not CLOSED. Corrected in the index table above.

### CLOSED, 2026-10-13 (0.8). Two costs, both removed for a snapshotted store.

**Measured first.** A timer around each rebuild, which this row had asked for: on the 30,000-entity fixture (`entity_open_bench`, release, M4 Pro) the open is 183 ms, everything before the rebuilds is 3.4 to 4.1 ms, `fulltext.rebuild_all` is 179 ms and `prop_index.rebuild_all` is under 2 µs. The full-text rebuild was 98% of the open.

**The index is in the snapshot.** `FulltextIndex::to_blob` / `from_blob` (`crates/core-storage/src/fulltext.rs`) write the enabled pairs, the postings and the document lengths as LEB128 varints with gap-coded node ids and positions, under the blob's own magic, version and CRC32. A snapshot of a store with a declared pair carries it as section 13 (`SECTION_FULLTEXT`); a store with none writes the bytes it always wrote. The container version does not change: a binary that does not know the id ignores the section (checked by opening a store written by this tree with a binary built from `main` at `9496b7d`, and with the released 0.7.1 wheel, which opened it and searched it) and its next snapshot drops it. On the fixture the blob is 2.24 MB beside a 6.24 MB snapshot, decodes in 17 ms, and the open is 21 ms.

**When the loaded index is kept.** The open reads the blob after mapping the base, if it reads back and was built over the same number of node ids, and applies the WAL to it record by record as a live write would. For a snapshot that kept its WAL (`keep_wal`) the blob is read when the snapshot also carries row 91's mark of how much WAL it holds, since those frames are then not applied again; without the mark the whole WAL replays over the snapshot, the blob is not read, and the index is built after the replay as it always was. A loaded index is kept unless the replay indexed a node that was already indexed under that field, which is what a crash between a snapshot and its WAL replacement produces; then, as for a missing or unreadable blob, the open builds the index from the stored values. `fulltext_rebuild_follows` is false when the index was loaded, so a pair declared after the snapshot is indexed by its own backfill. In a debug build an open that keeps a loaded index also rebuilds a copy and asserts the two are equal, which makes every test that reopens a snapshotted store a check of this. `open_at` and a reader snapshot's materialise still rebuild.

**The second cost, found by tracing the first fix.** With the index loaded, the code-graph store still spent about 46 of 52 ms in `apply_frames`, on a 758-byte WAL holding nothing but the declarations its snapshot had re-emitted. `apply_frames` consumed the engine's retained state (a scan of every node to build the candidate indexes rules match through) before the first frame, whatever that frame was. A declaration writes no node and no edge; the scan now waits for the first record that does (`is_declaration`, `crates/core-api/src/db.rs`), which is what a store with no declaration, and so an empty baseline, always did.

**Result, on this row's own shape.** `ingest-git` of this repository: 11,197 nodes, 13 full-text pairs, 5 equality indexes. `mushroomdb stats`, release, median of 11: **252 ms** with a binary built from `main`, **30 ms** with this tree. `--version`, which opens nothing, is 3 ms.

Tests: ten in `crates/core-api/tests/fulltext.rs` (loaded and equal to never-closed; writes after the snapshot, a pair declared late and one withdrawn; a `keep_wal` snapshot loads its index too, and not when its WAL lost its tail; a damaged blob falls back; no pair, no section; a backup carries it), four on the blob in `crates/core-storage/src/fulltext.rs` (every truncation and every flipped byte is refused), and `replaying_only_declarations_does_not_build_the_rule_indexes` in `crates/core-api/tests/snapshot.rs`, which failed first.

**Reviewed, and three things the review found are fixed with it.** An insert that named a property twice indexed both values where the store kept the last; an open used to rebuild that away, and a snapshot would now have carried it, so both insert arms clear a node's entry before indexing it again (`unindex_before_reindexing`). A field whose values have no words left an empty postings column that a delete elsewhere removed, which made a correct loaded index unequal to a rebuilt one and tripped the debug-build comparison; `add_tokens` no longer creates the column. And reading the blob for a `keep_wal` snapshot doubled that store's open, 216 ms to 450 ms on a 30,000-entity fixture whose pairs were declared after its data, because every replayed insert tokenized before the rebuild did it again; the blob is now skipped for such a snapshot unless it carries row 91's mark and the marked WAL is the one on disk. Each has a test that failed first.

**Reviewed again after 0.7.2 was merged under it.** One finding: a snapshot that kept its WAL had its index read whenever it carried a mark, before the WAL was looked at. When that WAL had lost its tail the mark did not match, the whole of what was left replayed over the snapshot, and the index went through that replay unrebuilt: a replayed insert relabelled a node and its posting under the old label's field stayed searchable (a debug build stopped at the equality check instead). The index is now set aside unless the marked WAL is the one on disk. `a_keep_wal_snapshot_whose_wal_lost_its_tail_does_not_keep_its_index` failed first.

**What is left, and not this row.** Writing a snapshot takes longer by the encode: 65 ms to 82 ms for the first on the fixture, as the reviewer measured. The equality index is still built twice at open, once by each `EnableIndex` backfill and once by `rebuild_all`; nothing measured makes it matter. The index is decoded at open even by a command that never searches, about 10 ms of the 30. A snapshot is larger by the index, about a third on the fixture.

## 37. Incremental retraction removes an edge another rule still desires: CLOSED

Found 2026-10-01, on `feat/v0.7-memory-write-path`, by the engine check plan 3's second
amendment required before adding a seventeenth identity rule. Not introduced by 0.7: the code
is as it was in 0.6.

**The defect.** Two rules may share `(src_label, dst_label, edge_type)`, and nothing refuses
it. When both desire the same directed edge, the engine gives the edge one owner (the rule
that added it) and the other rule records nothing. When the owner's predicate stops holding,
it removes the edge from the topology without asking whether another rule still desires it.
The other rule is not fired by that write unless a field it watches changed, so the edge stays
gone until that rule is rebuilt (`rebuild_rule`) or one of its own watched fields is written.
While both hold, the edge carries the owner's weight and `explain` names the owner only.

**Where, in `crates/core-rules/src/engine.rs`.**

| Lines | What |
|---|---|
| 1066–1082 (`apply_per_src_top_k`), 1292–1314 (`apply_desired`) | provenance is recorded only when `topo.add_edge` reports a new edge; a second rule that desires an existing edge owns nothing and sets no weight |
| 1058–1063, 1284–1289 | retraction removes the edge and its properties unconditionally |
| 3664–3667 (`on_node_changed_inner`) | a rule fires on a field change only if `watched_fields()` contains the field |
| 3583–3597 (`delete_rule`) | the one place the collision is handled: surviving rules with the same edge type are rebuilt, so they claim what the deleted rule owned |

`delete_rule`'s survivor step is pinned by
`coowned_edge_type_survives_first_delete_gone_after_second`. Incremental retraction has no
equivalent.

**Reproduced on the real stack**, with the identity preset plus an `Entity→Entity`
`KeyMatch { field: "alias_keys" }` rule beside the preset's `Entity→Entity` `Overlap`:

1. `remember {about: ["matthew-sherlin"]}` and `remember {about: ["Matthew_Sherlin"]}`: linked
   both ways at 0.6, owner `same_as_entity`.
2. `matthew-sherlin` is described and declares `aliases: ["Matthew_Sherlin"]`: the edges do not
   change. Still 0.6; `explain` names only `same_as_entity`.
3. `matthew-sherlin` is renamed, so the overlap no longer holds while the declared claim does:
   no `SAME_AS` edge is left.
4. `rebuild_rule` on the claim rule: the edge is back, at 1.0.

In the other order (the claim rule owning the edge, then `alias_keys` forgotten while the
overlap still holds) the claim's direction is removed and only the overlap's reverse edge
keeps the pair linked.

**Pinned by** `engine::tests::an_edge_two_rules_desire_survives_the_owners_retraction` in
`crates/core-rules/src/engine.rs`, `#[ignore]`d with this row named in its reason. It asserts
what should be true and fails when run with `--ignored`.

**Why it is deferred, not fixed.** The fix belongs in the engine: on incremental retraction,
let another rule with the same edge type that still desires the pair take the edge, as
`delete_rule` already does: and it changes behaviour for every rule, not only identity. No
rule set this release ships collides: the sixteen identity rules never share a directed triple
(`Entity→X` and `X→Entity` are different directions, and the claim rules run only from the
five entity labels to `Entity`). A caller who creates two such rules by hand can hit it.

**What it holds up.** The owner's decision of 2026-10-01 to let a described ex-stub claim a
stub needs exactly such a pair of rules. It is held until this row is fixed. A single
`Any([Overlap, KeyMatch])` rule is not a way round it: a predicate that holds a `KeyMatch`
without being rooted in one takes every node as its candidate set (`compute_desired`, lines
562–563 and 575–576).

**FIXED, 2026-10-12, for 0.7.2.** The fix is where the row said it belonged, and is the
incremental form of what `delete_rule` does.

`apply_per_src_top_k` and `apply_desired` now record each edge they take out of the topology,
with the rule that did it (`ProvSets::retracted`). When `on_node_changed_inner` (or
`on_edge_changed_inner`, which is how a via-hop rule stops when its hop edge is deleted) has
run every rule for the change, the engine takes that list and calls `reclaim_retracted`: every
*other* non-via rule over a retracted edge's type is re-evaluated for the source nodes that
just lost an edge: the same desired set a fire for that node builds, applied the same way. A
rule that still desires the pair finds the edge absent, adds it, and owns it at its own weight.
A rule that does not, changes nothing.

It runs after the loop, not inside it. Rules fire in name order, and a rule that sorts before
the owner has already seen the edge present and recorded nothing by the time the owner removes
it; the pinned test is exactly that order (`claim` before `overlap`).

Candidate indexes are not touched by the second pass: no watched field changed that the loop
has not already filed, and filing a node twice is not idempotent for every index kind.

**The first version of the fix was a hundred times too slow, and its review caught it.** It
re-evaluated every rule over the edge type, the retracting rule included. On a store with one
rule and nothing to reclaim, a hub destination losing a tag retracts an edge from every source
that matched it, and each of those sources then had its whole desired set recomputed: 13 ms
became 1,386 ms for 1,000 sources (debug build). `reclaim_targets` now leaves out the rule that
retracted, so a store where no two rules share an edge type does no second-pass work at all.
`the_second_pass_never_re_evaluates_the_rule_that_retracted` pins it.

**Tests.** In `crates/core-rules/src/engine.rs`:

| Test | With the reclaim call removed |
|---|---|
| `an_edge_two_rules_desire_survives_the_owners_retraction` (was `#[ignore]`) | fails |
| `the_surviving_rule_takes_the_edge_whichever_of_the_two_sorts_first` | fails |
| `a_top_k_rule_takes_an_edge_its_sibling_retracted` | fails |
| `an_edge_only_its_owner_desired_is_gone_after_the_retraction` | passes: it pins that a retraction nobody contests is still one |

In `crates/core-api/tests/shared_edge_rules.rs`, through `GraphDb`: the takeover with its
owner, weight and stats compared across a WAL-only reopen and a snapshot reopen; a top-k
eviction of an edge that does not involve the changed node; a via-hop rule stopping by hop-edge
delete and by hop-node change. And a differential fuzz, written by the review: after every one
of 40 random writes, over 20 seeds, the live derived edges must equal those of a fresh store
built from the same nodes, and the store reopened from its WAL must equal the live one. Two
plain rules over one label diverged in 38 of 60 seeds before the fix and in none after; two
plain rules between two labels in 14 of 60 and none; a single rule never did.

**What is left.**

- While both rules hold, the edge still has one owner: it carries that rule's weight, and
  `explain` names that rule only. The fix is about the edge surviving, not about two rules
  being credited for it.
- A top-k rule beside a sibling can still lose its fallback edge: **row 83**.
- A via-hop rule is not re-evaluated by the second pass, and `rebuild_rule` (including the
  rebuild an approximate rule's drift triggers by itself) retracts without it: **row 84**.
- `what_if` shows a change of owner as a loss and a gain: **row 85**.
- The owner's decision of 2026-10-01 that this row held up (letting a described ex-stub
  claim a stub) is unblocked for plain rules. It is not taken here.

---

# Found in 0.7 (rows 38 onward)

Entered 2026-10-01 by plan 4, Task 1. Until then these lived in session ledgers that are not in
the repository. Sources: plan 2's final review and fix report, plan 3's ledger and final review,
`docs/roadmap/v0.7-plan-1-handoff.md`, and the research for plan 4.

## 38. Hook latency on a large store is unmeasured: CLOSED

Plan 2's "Known costs" (`docs/roadmap/v0.7-code-graph-removal-plan.md:2154`): about 0.24 s per
prompt on a store ingested from this repository, release build; "only a 10k-node store was
measured". The hook times out at 5 s. Closes with a recorded number on a 100,000-note store.

**Measured, plan 4 Task 10.** The procedure was committed before the run
(`benchmarks/hook-latency/PROCEDURE.md`, `b62c48d`), the builder and the timer after it
(`42dc54b`), and the run was made once. The result is
`benchmarks/hook-latency/results/20261001T192739Z.md`, as it came out: a release build of
0.6.12 at `42dc54b`, a store of 1,000 people and 100,000 notes (101,000 nodes, 100,000 edges,
19.2 MiB on disk, opened from a snapshot), 20 runs per row, one process each, file cache warm,
on an arm64 laptop with 12 cores.

| What | median ms | p95 ms | max ms | digest bytes |
|---|---|---|---|---|
| `stats`: open the store, nothing else | 585 | 603 | 613 |  |
| `recall`: a name the store holds: 'wlomipuka wlomipulo' | 586 | 604 | 640 | 948 |
| `recall`: two common words: 'wkakakaka wlokakaka' | 585 | 608 | 612 | 846 |
| `recall`: no match: 'zzqx vvkw' | 592 | 613 | 616 | 0 |

The slowest of the 80 runs took 640 ms, about an eighth of the 5,000 ms timeout. No run came
near it, which is what closes the row.

What the table also says: the hook's cost on this store is the open. `stats`, which opens the
store and does almost nothing else, takes what `recall` takes, to within the run-to-run spread:
the search itself is not visible in the wall clock. That is row 36's cost, the full-text index
rebuilt on every open, and it scales with the store; row 36 stays deferred and this row does
not close it.

Two conditions on the number. The machine's one-minute load average read 18.94 when the timer
started (the release build had finished seconds before, and the laptop is shared) so these
are not quiet-machine timings; the run was not repeated to get quieter ones. And the file cache
was warm: a first prompt after a reboot is not measured.

The store was byte-identical after the runs, and `stats` said the same of it: the hook wrote
nothing.

## 39. A CLI-only install's empty brief names tools it cannot call: CLOSED

`EMPTY_BRIEF` offers `remember`, `upsert_entity` and `ingest_json`. A `--delivery cli` install
registers no MCP server. `reach_line` already branches on delivery; the empty line does not.

Closed by plan 4 Task 9. `run_brief` (`crates/cli/src/lib.rs`) replaces the line on a cli-only
install with the shell form:
`<bin> query '<db>' "CREATE (n:Note {id: 'note:<fresh-id>', text: '<the fact>'})"`.
The statement is double-quoted for the shell because the engine's Cypher takes single-quoted
strings only. The id is a placeholder, as the skill's `note:…` is, because a literal id would be
the same key on every paste. The test fills both placeholders and runs the command through `sh`
behind the locally built binary, on a store path with a space and a single quote in it.
`EMPTY_BRIEF` is unchanged, so every other install's line is byte-identical.

## 40. Evidence lines have no byte cap: CLOSED

Plan 2 final review, M8: one evidence line printed fifty values, about 2 KB, and `why` prints
each direction. `cap_lines` bounds the count of lines, not their length.

Closed by plan 4 Task 9. `render_explain` cuts the bracketed evidence at `MAX_EVIDENCE_CHARS`
(240 characters) and marks the cut with `…`; the rule, the score and the predicate are outside
the bracket and survive. The `json: true` report is not cut.

## 41. `render_schema` has no total byte cap: CLOSED

Plan 3 ledger, Task 4. Sections are capped at 20 lines, 12 properties per label and 10
provisional keys, so only long names grow it. The `json: true` report is uncapped deliberately:
a program asked for the whole report.

Closed by plan 4 Task 9. `render_schema` returns at most `SCHEMA_MAX_BYTES` (12,000). Past it,
the cut is at the first line that does not fit: it and every line after it drop, a section
heading left with no entry under it drops too, and a last line says `(schema truncated at 12000
bytes; json: true returns the whole report)`. The json report is whole by design.

## 42. `forget` names rules by edge type and labels, not by provenance: CLOSED

Plan 3 ledger, Task 5. Two rules deriving the same edge type between the same labels are both
named when one derived the edge. `GraphDb::explain` knows which.

Closed by plan 4 Task 9. `rule_owned_refusal` (`crates/core-api/src/memory/forget.rs` since
plan 4 Task 3) names the rules `explain` attributes the edge to, and says the edge "is derived
by" them only then. A hand-written edge a rule matches is refused too and is in no provenance.
For that one the refusal is a different sentence: the edge "was written by hand and no rule
derived it". It names only the rules the engine's delete guard refused for (the same test, the
predicate on the pair) and not every rule of that edge type and those labels. It says those
rules "would derive it again" only when each of them would: its namespace sees both nodes, its
via hop holds, and its cap cannot exclude the pair. Otherwise it says they "match these two
nodes' properties and may derive it again". A fact that is not in the store is never a refusal:
it is the "nothing to retract" answer, though the engine's guard refuses it (row 67).

## 43. A whitespace-padded key gained one canonicalised alias: CLOSED

Plan 3 ledger, final "parked" line. While `aliases` accumulated, the alias of a padded key was
the key lowercased and not trimmed, so the next write folded it and added its canonical form
beside it, once. Plan 3's second amendment (`0d959b5`) made `aliases` a function of the current
key and name, recomputed on each describing write. Nothing accumulates, so there is no second
copy to gain.

## 44. Five retired hook subcommands still parse: CLOSED

Plan 2 final review, ruling I3. A machine that upgraded without re-running `install` still
calls them from a hook; each prints how to remove it. Delete in 0.8.

**Closed, 0.10.** The five names stay, as ONE inert shim (`Command::RetiredHook`, no per-name state): a machine upgraded from 0.6 without re-running `install` still calls them from assistant hooks and git hooks, and an `unknown command` exit 1 would show a hook error on every edit and commit. They parse with any arguments, open nothing, print nothing and exit 0 (the stderr advice line is gone: `doctor` carries it). The five separate match arms and the handler's advice text are removed. `mushroomdb doctor` warns for each retired hook still in a settings file or git hook and names `mushroomdb install` as the fix; `install` removes them. Pinned by `the_retired_hook_bodies_parse_as_inert` (`crates/cli/src/lib.rs`), `each_retired_hook_body_is_inert_exits_0_and_prints_nothing` (`crates/cli/tests/retired_hooks.rs`) and `doctor_reports_each_retired_hook_still_on_disk` (`crates/cli/tests/doctor.rs`).

## 45. A rule created alone broke every lock-free reader: CLOSED

Plan 3, correction S8 and Task 1. `60b3e57`.

## 46. The ignored-test census cannot fail: CLOSED

`docs/roadmap/v0.7-plan-1-handoff.md:299-302`. 32 ignored, 9 named in a workflow, 23 never run
(`bash scripts/ignored-test-census.sh` at `ae4d6c6`; run it again and write what it prints).

**Closed, 0.8.1.** `scripts/ignored-test-census.sh` now exits 1 when any `#[ignore]`d test is
neither named in a workflow step nor listed in `scripts/ignored-tests-allowed.txt`. Three
bugs are fixed in the same pass: a Perl inline script strips `//…` line comments before
scanning, so `#[ignore` inside a module doc comment no longer matches; the window that hunts
for the test name after `#[ignore]` scans forward past stacked attributes until it finds `fn
<name>` or a non-attribute non-blank line, replacing the old fixed three-line `-A3` window; and
a 24-entry allow-list (`scripts/ignored-tests-allowed.txt`) names every currently never-run
test with a one-line reason (slow benchmark, open ledger row, wall-clock sensitive). The census
step is wired into the `plugin-validate` CI job, after `check-defect-ledger.sh`. At the time of
the fix: 33 `#[ignore]`d tests, 9 named in a workflow, 24 in the allow-list, 0 never executed
and not allowed.

## 47. `ingest` and `insert_node` were never compared: CLOSED

`docs/roadmap/v0.7-plan-1-handoff.md:290-294`: "Worth one explicit check before release." No
later ledger records that check. Listed in plan 4 under "Owner decisions still open".

**Closed, 0.7.2.** `crates/core-api/tests/upsert_vs_ingest.rs` puts one record (an integer, a float, a boolean, a string, an empty string, a list, an empty list, a mixed list and a nested map) through `ingest` and through `upsert_entity`'s create path on two stores with the memory schema and a rule over a list field, and compares what a reader can observe: every stored value and its type, the label, the full-text hit on the declared field, the derived edge in both directions with its explanation, and four property filters. They agree on all of it. The upsert stores one field more, the `aliases` it derives from the name, which is the design. No engine change.

## 48. `matched` undercounts existing fact endpoints: CLOSED

`docs/roadmap/v0.7-plan-1-handoff.md:303-304`.

**Closed, 0.7.2.** A fact endpoint that already exists is counted in `matched`, each key once and never one `about` or `entities` already counted; the MCP line `entities N created, M matched` follows. `a_fact_endpoint_that_already_exists_is_counted_as_matched` (`crates/core-api/tests/memory_remember.rs`) failed first with `matched: 0` against 2.

## 49. The ledger gate ran only from the repository root: CLOSED

`LEDGER` was a bare relative path. Shown failing from `/tmp`, then fixed, in plan 4 Task 1.

## 50. `forget` under-reports edges through a via node: CLOSED

Plan 3 final review, minor.

**Closed, 0.9.2.** `delete_node` (`crates/core-api/src/db.rs`) now reads `self.last_apply_retraction_count`, a field updated by `log_then_apply_with` to capture exactly the retractions the apply's own deltas produced (not the preceding reconcile's restorations). `provenance_touching`, which found only edges where the node is src or dst, is no longer used for the derived-edge count. `deleting_a_via_node_counts_its_derived_edge_in_the_report` (`crates/core-api/tests/shared_edge_rules.rs`) failed first with `derived_edges: 0`.

## 51. `same_as_pairs` swallows read errors: CLOSED

Plan 3 final review, minor. `let Ok(edges) = db.node_edges(key) else { continue }`.

**Closed, v0.10 PS-11.** `same_as_pairs` now returns `Result<Vec<SameAsPair>, GraphError>`. A key that does not exist (`KeyNotFound`) is still skipped, since it has no claims; any other error from `node_edges` is returned. The callers that run before the write commits propagate it. The two that run after it (`upsert_entity`'s retracted-link read and `remember`'s report) cannot undo the commit, so they log the error to stderr and report no links. `same_as_pairs_returns_a_read_error_instead_of_no_links` and `same_as_pairs_skips_a_key_that_does_not_exist` (`crates/core-api/src/memory/identity.rs`) pin both halves.

## 52. A suggestion can carry `approximate: true`: CLOSED

Plan 3 final review, minor. `create_rule` accepts it; its advertised schema does not list it.

**Closed, 0.7.2.** `create_rule` over MCP does accept `approximate`, so the advertised schema was wrong and now lists it as a boolean. `create_rule_advertises_every_argument_a_suggestion_carries` (`crates/server/src/mcp.rs`) checks every argument `suggest_rules` hands back against the schema, and failed first on `approximate`. The schema still omits `via_label`, `via_edge` and `via_dir`, which no suggestion carries: row 88.

## 53. A stub's aliases are not capped: CLOSED

Plan 3 final review, minor.

**Closed, 0.7.2.** A stub whose key implies more than `MAX_ALIASES` aliases carries its whole key as its one alias (`stub_props`, `crates/core-api/src/memory/remember.rs`). It is still written. The first fix refused such a key outright, and the review of the branch showed what that cost: words are split on every character that is not a letter or a digit, so a news URL with a slug and a query string is 38 aliases and a 35-word sentence is 36, and each took the whole note down with it where 0.7.1 had written both. `a_stub_whose_key_implies_more_aliases_than_the_cap_carries_only_its_key` pins a 32-word key and such a URL. A stub written before this with more than 32 aliases is not migrated.

## 54. All-features clippy is red and CI does not run it: CLOSED

Pre-existing. `crates/server/src/http.rs:484`.

**Closed, 0.10.** Read at head, all-features clippy was already clean: the `too_many_arguments` sites in `crates/server/src/http.rs` carry an explicit `#[allow]`, so only the CI gap was left. The `embed` job (the one job that builds the UI `embed-ui` needs) now runs `cargo clippy --workspace --all-targets --all-features -- -D warnings`. No `-A` flag remains anywhere. The wide `http.rs` serve functions keep their `#[allow]`; changing a published crate's public signatures to remove it was not part of this row.

## 55. The store-creation census sees only the CLI: CLOSED

Plan 2 final review. A store created through the Python binding or by the HTTP server on a
fresh path gets no schema, and the census that guards "every path that creates a store declares
a schema" cannot see either.

**Closed, 0.8.1.** `crates/cli/tests/store_creation_schema.rs` now scans `crates/*/src/` and
`bindings/*/src/` instead of `crates/cli/src/*.rs` only; file paths are reported workspace-relative
so the allow-list and the error message name the owning crate. `"CoreDb::open"` is added to the
OPENS list: the Python binding opens a store as `CoreDb::open_with_options`, through a `use
core_api::GraphDb as CoreDb` alias. Two new allow-list entries cover `SharedDb::open` (the
multi-reader handle whose callers hold the schema) and `open_with_test_sync` (a test-only
constructor). The Python binding's `GraphDb.open` is the caller's responsibility for schema; the
entry names ledger row 55 as the record of that decision. An existing assertion confirms that
`crates/cli/src/install.rs` is still in the set and carries no bare open.

## 56. Three blind spots in `check-claims.sh`: CLOSED

Plan 2 ledger, Task 10, and the research for plan 4.

**Closed, 0.8.1.** Three fixes in one pass. (1) `bindings/python/README.md` is added to
`CLAIM_FILES`, so a stale claim in the Python binding's own README is now caught. (2) The
scanner strips `/* */` block comments with `perl -0777 -pe 's{/\*.*?\*/}{…}ges'` before
pattern-matching (replacing each block with the same number of newlines to preserve line
numbers), so a retired claim quoted inside a block comment does not trip the gate. (3) A new
pattern catches spelled-out tool counts (`(eleven|twelve|…|thirty) (tools?|above)`) because
the skill and concept docs used word-form numbers that are just as stale as numerals when the
tool list changes. Seven files held a matching phrase; five were updated in the same commit
(`docs/site/concepts.md`, `docs/site/mcp.md`, `llms.txt`, `crates/cli/skills/mushroom/SKILL.md`,
`crates/cli/skills/mushroom/cursor-rules.mdc`), `llms-full.txt` was regenerated, and
`packaging/plugin/skills/mushroom/SKILL.md` was re-rendered via `scripts/render-plugin.sh`.

## 57. `load_tasks` defaults to a retired suite: CLOSED

Plan 2 ledger, Task 10. Unreachable behind the guard; wrong if the guard moves.

**Closed, 0.7.2.** `load_tasks` defaults to `association`, the suite the runner itself defaults to. `test_load_tasks_defaults_to_the_suite_the_runner_defaults_to` failed first.

## 58. The bump's own check cannot see two sites: CLOSED

The failure shape spec §7.1 was written to close, one layer out.

**Closed, plan 4 Task 16.** `scripts/bump-version.sh --check` reads `Cargo.lock` and `bindings/python/Cargo.lock` and fails on an entry for one of this workspace's own packages that is not at the workspace version; shown passing with the binding's lockfile at `0.0.1` before the change and failing after. The binding's lockfile refresh no longer ends in `|| true`: a refresh that fails stops the bump. `scripts/check-claims.sh` has a pattern for a release named in prose as the current one, shown failing on a planted line. Neither the header nor the workflow comment above the `--check` step in `ci.yml` names a count. The pin rewrite leaves `scripts/` alone, so a bump no longer rewrites the script's own comment; the stale-pin scan in `check-claims.sh` exempts `scripts/` to match (at any depth, where the bump exempts the root `scripts/` only), because the first real bump tripped it on that comment. What it still cannot see: a third-party lockfile entry, and a release named in prose in any other wording.

## 59. The first packaging of 0.7.0 is the irreversible one: CLOSED

`git grep -- '--dry-run' -- .github scripts` finds nothing that runs one.

**Closed, plan 4 Task 16.** `scripts/publish-rehearsal.sh` stops at a version site that disagrees, then runs `cargo publish --dry-run --workspace` over the eight published crates (on the pinned 1.92.0 toolchain each crate is built from its packaged tarball with its siblings resolved from the other tarballs, not from the index) builds the release wheel and checks it carries the stub and `py.typed`, and runs `npm pack --dry-run` on both npm packages. It has no path that uploads. Run on the 0.7.0 tree on 2026-10-01 in the verified form: eight crates packaged and verified, one abi3 wheel, both npm packages. It is run by hand before a tag and by no workflow; it runs on the machine it is run on, so a Linux-only packaging failure is still found by the real publish.

## 60. Generated and linked docs can drift unseen: CLOSED

`llms-full.txt` is regenerated only by a version bump. One broken anchor today.

**Closed, plan 4 Task 14.** `scripts/check-links.py` checks every relative link and anchor in the hand-written docs against tracked files and real headings, and that every page under `docs/site/` is linked from its index; it fetches nothing. `scripts/gen-llms-full.sh --check` fails when `llms-full.txt` is not what the generator writes. The generator, in both modes, stops on a page its list names that is not on disk, and on a `docs/site/*.md` page that is in neither its list nor its exclusion list, naming the page; the file's header names what is excluded. Twenty-three of the twenty-four pages are in; `panic-policy.md` is excluded as a contributors' policy page. Both run in the `plugin-validate` CI job. The anchor in `docs/site/api.md` is fixed. The link gate reads the files it is told to: `docs/roadmap/`, `CHANGELOG.md` and the release notes are not among them.

## 61. The image is pushed before anything is tested: CLOSED

`release.yml`'s `docker` job has no `needs:`.

Closed in 0.7.1: the job has `needs: [github-release]`. `github-release` needs `binaries`, so the moving `:latest` tag and the version tag are pushed only after the three targets compiled from the tagged commit and the GitHub Release was published with its assets; a tag whose build fails no longer moves `:latest`. What a tag publishes is unchanged: the same two image tags, the same release, the same dispatch of `publish.yml`, which still waits only for `github-release`.

What this does not do: `release.yml` runs no test. The image waits for a build and a release, not for a suite, so the rule the row's deferral stated still holds and the release checklist keeps it: tag only a commit whose CI on `main` is green. A workflow cannot be run from a working tree; the change was checked by parsing the file and printing each job's `needs`, and with `actionlint`. Its first real run is the `v0.7.1` tag, where `docker` should start after `github-release` finishes.

## 62. Caps without telemetry: CLOSED

Plan 2 "Known costs" (`:2151`); plan 3 "Known costs" (`analyze` at 1,000,000 nodes).

**Closed, v0.10 W5 PF-07.** Measured at 1,000,300 nodes with `crates/core-api/examples/caps_bench.rs` (release, rustc 1.92.0, Apple M4 Pro 12 cores 24 GiB, macOS 15.7.3, base `1200cdf`); the counts come from the engine's reports (`RecallRows::terms`, `RememberReport::provisional`, `provisional_capped`, `fulltext_declared`). Latencies were taken on a loaded machine (load average 14–16 on 12 cores during the re-run; not recorded for the main run). Full output `dogfood/results/caps-1m.md`; the table is in `docs/site/limits.md` under "Engine caps".

- `MAX_QUERY_TERMS` 24: a 24-term `recall_rows` on matching text is 280 ms p50 (index search alone 240 ms on Zipf words, 169 ms on the hundred most common); about 5.6 ms per term from 12 to 24 (Zipf); 24.8 % of 2,018 documentation paragraphs reach the cap. Kept.
- Half-coverage floor: a 1-of-2 target is kept and a 1-of-3 is not; unrelated two-word topics still return a hit (300 of 300) and ten-word ones do not (0 of 300). Floor 2/3 would drop every 1-of-2 target. Kept.
- `MAX_FULLTEXT_PAIRS` 32: 24 fresh labels declared in one call, 0 past it; `remember` p50 14.6 ms with 32 pairs against 14.3 ms with 8 at equal text, same snapshot size, open time not published (loaded machine). A guard, not a cost limit. Kept.
- `MAX_PROVISIONAL_PER_COMMIT` 20: p50 17–22 ms from 0 to 100 requested stubs, 20 created at most, the rest listed in `provisional_capped`. A guard, not a cost limit. Kept.
- `analyze` at 1M nodes, unbudgeted: degree 461 ms, components 631 ms, central 844 ms, clusters 5.3 s.

What stays unmeasured is the real-world demand on the caps: no caller telemetry exists, the stand-in prompts were documentation text, and the text is synthetic.

## 63. Two items the survey found and nobody scoped: CLOSED

Spec §12, and `docs/roadmap/v0.7-plan-1-handoff.md:160-163`, `:169-172`.

**Half closed, 0.7.2.** `true` and `false`, in any case, are literals wherever the Cypher subset reads one: `WHERE`, `RETURN`, a `MATCH` property map, `CREATE` and `SET` (`bool_literal`, `crates/core-query/src/cypher/parser.rs`). `crates/core-api/tests/cypher_booleans.rs`: seven of nine failed first, on `unbound variable` in a read and `expression RHS not supported` in a write. `docs/site/query.md` had already said `SET` took a boolean; now it does. Naming a variable or an alias `true` or `false` is a parse error: the review found that such a name read as the literal in `RETURN` and `WHERE` and as the variable in `ORDER BY`, an aggregate's argument and `UNWIND`, so `WITH count(*) AS true RETURN true` answered `true`. A property or a map key may still be called that. The older user-scope skill that can shadow the installed one is still not detected, and the row stays deferred for that.

**Closed, 0.10.** `install` pushes a `warning: another copy of the skill exists at <path> ...; only one will be used` note when the other scope holds a `skills/mushroom/SKILL.md` that differs from the one just written (a project install checks the user scope and the reverse; worded neutrally, because which copy a host reads is its own rule). An identical copy earns nothing. Pinned by `project_install_warns_when_a_user_scope_skill_shadows_it` and `user_install_warns_of_a_differing_project_skill_and_not_an_identical_one` (`crates/cli/tests/install.rs`). The boolean literals were closed in 0.7.2 (above).

## 64. `remember` accepts a label the store disagrees with: CLOSED

Plan 4 Task 7's review; probed on the Task 8 wheel. With `ada` stored as `Person`, `remember(..., entities=[{"key": "ada", "label": "Org", "props": {"role": "founder"}}])` reports `matched: 1, created: 0, fulltext_declared: ["Org"]`; `ada` is still a `Person`, now with `role`, and the store declares full-text on `Org.name` with no `Org` node in it. `upsert_entity("ada", {...}, label="Org")` raises `IngestError` for the same input. The cost is one wasted full-text pair against `MAX_FULLTEXT_PAIRS` per disagreeing label, and a report that does not say the label was ignored.

**Half closed, 0.7.2.** The declare loop skips an `entities[]` entry whose key the store holds under another label, so no full-text pair is spent on a label nothing was written under; a new key under that label in the same call still declares it. `a_label_the_store_disagrees_with_is_not_declared_full_text` (`crates/core-api/tests/memory_remember.rs`) failed first with `fulltext_declared: ["Guild"]`. The entry is still matched and its properties still written, because that is also how a provisional stub (stored as `Entity`) is described under the label the caller knows it by. What remains is the report: it does not say the label went unused.

**Closed, 0.10.** The report says the label went unused: `RememberReport.labels_not_applied`, one `{key, requested, stored}` per distinct disagreement, a new field alongside the existing ones. The MCP json carries it as `labels_not_applied` and the text adds a `label` line; the Python dict carries it too. Pinned by `remember_reports_an_entity_label_that_disagrees_with_the_stored_one` (`crates/core-api/tests/memory_remember.rs`, failed first with `labels_not_applied: []`). The entry is still matched and its properties still written, as in 0.7.2.

## 65. `set_props_many` and the memory calls hold the GIL: CLOSED

Plan 4 Task 8's review. Nothing is wrong today: every write path holds the GIL, which is what keeps `upsert_node`'s two lock acquisitions from interleaving with another writer. A batch of about 10,000 rows is one frame and one fsync with every other Python thread waiting on it.

Widened by plan 4's final review: the row first named `set_props_many` alone. Read at head, `remember`, `upsert_entity`, `forget`, `recall` and `search` hold the GIL for their whole call too. For the three writes the reason above applies; `recall` and `search` are reads and could release it as `find_similar` does.

**Closed, 0.10.** `upsert_node`'s existence read and write are one `with_mut` call, so no other writer can come between them. The GIL is then released inside the store-lock helpers themselves (`with_mut`, `with_mut_unscoped`, `with_ref`, `with_scope` in `bindings/python/src/lib.rs`) rather than at each method, so every write (`insert_node`, `upsert_node`, `set_prop`, `remove_prop`, `set_props_many`, the edge writes, `delete_node`, `remember`, `upsert_entity`, `forget`, the rule and index declarations) and every read through those helpers runs without the GIL, and the guard is dropped before `graph_err` retakes it (GIL, then store, never the reverse). Closures passed to the helpers are `Send`, so a Python object cannot be touched inside one; the compiler enforces it. A Python exception or `KeyboardInterrupt` can only arrive between calls, never inside the lock; the mutex still poisons on a Rust panic, which stays an error rather than serving a possibly half-applied store. Pinned by `bindings/python/tests/test_concurrent_write.py`: two writers lose nothing, four threads upserting the same keys get exactly one `inserted` per key and no `DuplicateKey`, and an interrupt mid-write leaves the handle usable.

## 66. Raw property writes bypass alias maintenance: CLOSED

Plan 4 Task 8's review, probed on the Task 8 wheel. Renaming an entity through `set_props_many` left `aliases` naming the old name and its `SAME_AS` claim standing; raw `aliases` forged a link at weight 1.0, and the next `upsert_entity` moved those strings into `alias_keys`. `set_prop` and `upsert_node` behave the same. Refusing the fields on one raw path and not the others would break parity, so the choice is the owner's and covers all five paths at once.

**Closed, 0.10.0**: owner decision: option 3. Contract documented on `set_props_many` and in `docs/site/` (Agent memory & MCP). Raw writes do not maintain aliases; the memory API does. No refusal. Pinned by `test_it_is_a_raw_write_and_does_not_maintain_an_entitys_aliases`.

## 67. The delete guard refuses for rules that would not derive the edge, and for edges that do not exist: CLOSED

Plan 4 Task 9's re-review, with a probe: two `Person` nodes sharing `team`, one rule with a `Team` hop over `MEMBER_OF`, no `Team` node and no edge in the store. Deleting `LINKED a → b` came back `RuleOwned`.

Two things in `prepare_delete_edge` (`crates/core-api/src/db.rs:14561`). It calls `would_derive` (`:14578`) before `has_edge` (`:14586`), so an absent edge is refused rather than reported absent. And `would_derive` (`:14596-14631`) evaluates the rule's predicate directly on the pair (`:14626`) after matching edge type and labels (`:14610-14615`): it does not look at `via_label` (a via-hop rule evaluates its predicate between a via node and the destination) nor at `namespace`, nor at `max_edges`. So it refuses for a rule that would not put the edge back.

`forget` does not change the guard. It answers "nothing to retract" for an absent edge, and for a hand-written one it says a rule "would derive it again" only when the rule's namespace, via hop and cap all allow it, and "matches these two nodes' properties and may derive it again" otherwise. The delete is still refused in both cases; only the engine can stop refusing. To name the rules the guard refused for, `crates/core-api/src/memory/forget.rs` mirrors the private `would_derive` as `guard_matches`; a comment at the engine function points at the mirror. The two can drift, which is the second reason to fix this in the engine: one public "would this rule derive this pair" would serve both.

**Closed in 0.10.** `prepare_delete_edge` reports an edge the graph does not hold as absent (`Ok(false)`) before either rule check. `would_derive` now asks what `forget`'s copy asks: the node's label as this batch sees it, the rule's namespace, a real via hop when the rule has one, and whether the cap can bind. A cap that can bind does not refuse, which lets the delete through rather than block a pair the rule might not keep. Pinned by `delete_of_an_absent_edge_is_not_rule_owned_and_a_via_rule_with_no_hop_does_not_block` in `crates/core-api/tests/mutations.rs`, and by the three `does_not_keep_the_hand_written_fact` tests in `crates/core-api/tests/memory_forget.rs`. Still open, and still row 90: a retraction caused by an earlier op in the same batch is not yet visible to this guard.

## 68. The skill's byte cap is measured on a short store path: CLOSED

Plan 4 Task 13's review. The budget test renders the skill with the store at `./mushroom-memory` and the plugin's `npx` command; `install` writes the store's absolute path. The template carries the path placeholder six times, so each byte of path past the seventeenth costs six: 5,963 bytes at 17, 5,999 at 23, 6,005 at 24. A project install's store path is longer than that almost everywhere, so the skill a session re-reads every turn is usually over the figure the test holds it to. The reviewer's `both` install at a long absolute path came to 6,496 bytes. Either the test renders a path of realistic length, or the template names the path fewer times.

**Closed, 0.8.1.** The template names the path fewer times: five of the six `'{{DB_PATH}}'`
occurrences in the CLI command table are replaced with `'<db>'`, leaving one in the header line
(`A live graph at {{DB_PATH}}`). This cuts the per-byte cost from 6× to 1×, so a 100-byte path
costs 83 fewer bytes than before. The budget test (`every_delivery_variant_names_every_tool_and_fits_the_budget`,
`crates/cli/tests/install.rs`) now renders a 102-byte path (one that looks like a real absolute
project path) and the assertion holds at that length. The plugin skill was re-rendered. Both
install variants pass the 6,000-byte cap at the new test path.

## 69. A user-scope CLI install with a store elsewhere is briefed as if it had a server: CLOSED

Plan 4 Task 13's review. The brief is handed a store, not an install, and finds the install by looking beside the store's parent. That finds a Claude Code project install whose store is beside its `.claude` directory, and a user install whose store is the default `~/.mushroomdb/memory`. It does not find a user install made with `--db <path>`: the manifest is under `~/.mushroomdb/` and the store is not. No manifest reads as `both`, so the reach line names `explain_association` and `query` as MCP tools to a session that was given none. Nothing is lost (the shell form follows on the same line) but the first thing the session is told to call does not exist there.

**Closed, 0.10.** `delivery_for_store` takes `<home>/.mushroomdb/install-manifest.json` as its last candidate (`HOME`, then `USERPROFILE`); the signature is unchanged and the lookup is `delivery_for_store_with_home`. Pinned by `delivery_for_store_finds_user_scope_manifest_beside_home` and, through `HOME`, `delivery_for_store_reads_the_user_scope_manifest_through_home` (`crates/cli/tests/install.rs`; both fail with `Both` when the home candidate is removed). A user-scope `--delivery cli` install now sets the delivery for every store the lookup cannot place any other way.

## 70. A shell Cypher statement cannot be passed on stdin or from a file: CLOSED in 0.10

Plan 4 Task 13's review, probed on the Task 14 binary. `mushroomdb query <db> "CREATE (n:Note {id: 'note:a1', text: 'it\'s a fact'})"` writes `it's a fact`. The same statement with `C:\dir` in the text is refused with `lex: invalid escape '\d'`, and with a doubled backslash with `lex: invalid escape '\\'`: the lexer accepts no escape that yields a backslash. A statement piped on stdin is refused with `query requires a Cypher string`, and there is no `--file`. The MCP `remember` tool takes the text as a JSON string and has none of this; it is the shell door, which is the only door a `--delivery cli` install has, that cannot carry every string. A stdin or file form would remove the shell's quoting from the path; the backslash needs a lexer escape as well.

**Closed in 0.10; stale status reconciled by bundle 21.** PS-3 added `query` and `asof` statement
sources `--file` and `--stdin` in `bde84abd`, with BOM/trailing-semicolon handling in `f5173ae6`.
QL-01's `c8ab4c04` accepts escaped backslashes and either quote style, retaining apostrophe
escaping. Verified on the integrated release tree: `crates/cli/tests/query_stdin.rs` passes all
seven cases, including asof file/stdin and source refusals; the lexer suite passes all fifteen,
including `backslash_escape_yields_one_backslash` and `double_quoted_strings_match_single_quoted`.
No parser or CLI behavior changes in this reconciliation.

## 71. `was_linked` takes a date its schema does not declare: CLOSED

Plan 4 Task 14 and its review, probed on the binary: `was_linked` with `"at_commit": "2026-10-01"` on a demo store built that day answered `{"at_commit":25,"linked":true}`. The handler has taken a date since `edges_at` did; the schema still reads `"at_commit": { "type": "integer", "minimum": 0 }` and the tool's description says "at commit C". The skill tells a session the date form works. A host that checks arguments against `inputSchema` before sending them will refuse it, and one that does not will succeed, so the same instruction works on some clients and fails on others.

Not fixed with the docs because the fix is not a docs edit: the schema and description are part of the `tools/list` reply, whose size is published (27,067 and 27,868 bytes) and pinned. The change is `at_commit` typed as `edges_at`'s `at` is (a string or a non-negative integer) with the listing figures re-measured in the same commit.

Closed in 0.7.1 by that change, in `crates/server/src/mcp.rs`: `at_commit` carries `anyOf: [{type: string, minLength: 1}, {type: integer, minimum: 0}]`, byte for byte what `edges_at`'s `at` carries, and no bare `type`; the tool's description now opens "Were A and B linked on DATE (or at commit C)". The handler is unchanged. `was_linked_declares_the_date_it_accepts` (`crates/server/tests/mcp.rs`) compares the two tools' schemas to each other and calls the tool with a date, an index, a string that is no date and a fraction. The listing moved from 27,067 to 27,371 bytes by default and from 27,868 to 28,172 for all 25 tools (`scripts/measure-tool-listing.py`, on the debug binary); `docs/site/mcp.md`, the README's tool table and the changelog carry the new figures and no longer describe the gap. The skill's sentence was already true and is unchanged, so its byte count is too.

## 72. `rename_node` leaves the `id` property at the old key: CLOSED

Plan 4 Task 15 saw it while reproducing the alias behaviour after a rename, and its review widened it, both on the binary. `upsert_entity {key: "q1", label: "Person"}`, then `rename_node q1 → q2`: `node_info q2` shows `"id":"q1"`; `MATCH (n:Person) WHERE n.id = 'q2' RETURN key(n), n.id` returns no rows; the same with `'q1'` returns `["q2","q1"]`; `MATCH (n:Person {id: 'q2'})` and `WHERE key(n) = 'q2'` both return the node, printing `n.id` as `q1`. A node created by `remember`'s `entities` stores no `id` property, and there `n.id` answers with the key, so the two lookup forms disagree only on nodes that carry the stored property.

It predates 0.7. The reach is limited by `rename_node` being one of the two unlisted MCP tools, but the Python binding and HTTP have it too, and the query documentation filters on `n.id`. Either the rename rewrites a stored `id` that equals the old key, or `n.id` reads the key whatever is stored.

Closed in 0.7.1 by the first of those. Reproduced first over MCP on the 0.7.0 binary, as above. The rewrite is in the `BatchOp::RenameNode` arm of `commit_logged_batch` (`crates/core-api/src/db.rs`): when the node's stored `id` is a string equal to the old key, a `SetProp` of `id` to the new key is queued behind the `RenameNode` record, in the same frame. `GraphDb::rename_node` (what the MCP tool, the Python binding and `ingest-git` call) sends a node with such an `id` through that arm and keeps its bare `RenameNode` frame for every other node; HTTP `POST /nodes/{key}/rename` and `BatchBuilder::rename_node` reach the arm directly. No WAL discriminant is new and a rename is still one commit.

What it leaves alone, each pinned: an `id` that holds anything but the old key (a raw write's, or a non-string) stays as written; a node that stores no `id` gains none, and there `n.id` still falls back to the key; a read as of a commit before the rename answers with the old key and the old `id`. The rewrite is an ordinary property write, so `node_history` shows a `PropSet` of `id` at the rename's commit and a rule that watches `id` re-evaluates the node. `aliases` and `alias_keys` are untouched: the former key still reaches `alias_keys` on the next describing write, as before. The second option was not taken because it would change what `n.id` returns for every node whose `id` was deliberately written as something else.

Nothing migrates a node an earlier build renamed. `mushroomdb query <db> "MATCH (n) WHERE n.id <> key(n) RETURN key(n), n.id"` lists every node whose stored `id` is not its key, deliberate ones included; `MATCH (n) WHERE key(n) = '<key>' SET n.id = '<key>'` repairs one. Both were run on a store 0.7.0 had renamed a node in.

Tests: `rename_moves_a_stored_id_that_equals_the_key`, `rename_leaves_an_id_that_was_not_the_key`, `rename_writes_no_id_on_a_node_that_stored_none`, `rename_with_its_id_is_one_commit_and_survives_reopen`, `rename_through_a_batch_moves_the_id_too`, `rename_through_the_group_commit_queue_moves_the_id_too` and `the_past_keeps_the_old_key_and_the_old_id` (`crates/core-api/tests/rename_upsert.rs`); `http_rename_node_moves_a_stored_id` (`crates/server/tests/http.rs`); `rename_node_moves_the_id_upsert_entity_stored` (`crates/server/tests/mcp.rs`); `test_rename_node_moves_a_stored_id` (`bindings/python/tests/test_basic.py`).

## 73. After the first `remember`, nothing says the memory defaults are missing: CLOSED

Plan 4 Task 15's review, reproduced by the implementer on the binary. A store created by `mushroomdb query` with one `Person` named Pat Doe: `recall` answers "this store has no text index" and names the `schema apply … --memory-defaults` command. One `remember {text: "Pat Doe likes tea", about: ["p1"]}` later, `schema` lists `Note.text` under full-text, `recall "pat doe"` returns the note and not the person, and `brief` no longer prints its no-index line. After `schema apply --memory-defaults` the same `recall` returns both.

The self-declare is deliberate (a store whose first write is a `remember` must be recallable) and the defaults are deliberately never applied unasked. What is missing is the notice in between: `recall` and the brief test for "no text pair at all", not for "the memory defaults are not all here". A 0.6 store that has remembered anything is already past the first test.

Closed in 0.7.1 by the notice in between. `unindexed_memory_fields` (`crates/core-api/src/memory/recall.rs`) returns each `(label, field)` of `memory_defaults()` that the store has not declared while a live node under the label carries the field, in the defaults' order. The `recall` tool (`tool_recall`, `crates/server/src/mcp_tasks.rs`) ends its reply with `text index incomplete: recall does not search Person.name. Run …` when that list is not empty, after hits and after "nothing matches" alike; the session brief (`run_brief`, `crates/cli/src/lib.rs`) carries the same line above its reach line when the store has some text field, and its old "no text index" line when it has none. Both name `mushroomdb schema apply <db> --memory-defaults`. Nothing is declared: spec §3.1's rule that an existing store is never upgraded unasked stands, and its sentence "this store has no text index on that label" is what the line now says.

How the code tells a store that is missing the defaults from one that has a schema of its own: it does not guess at intent. It reports a default field only when the store holds a value the default would index. A store with no node under `Person`, `Org`, `Project`, `Concept`, `Event`, `Note` or `Entity` is told nothing; so is one whose nodes under those labels carry no `name`, `text` or `summary`. Stores created by `mcp`, `serve`, `demo` and `ingest-git` take the defaults at creation and are told nothing (`crates/cli/tests/store_creation_schema.rs`). A store that holds named people and deliberately indexes none of them is told, in each `recall` reply and once per session, with no switch to silence it: that is the cost of the rule.

The check is bounded, because it runs on every `recall` tool call and every session brief. For each default pair the store has not declared, `GraphDb::first_nodes_carry_prop` (`crates/core-api/src/db.rs`) reads the first 1,000 live nodes of the label in id order (`UNINDEXED_SCAN_LIMIT`, `crates/core-api/src/memory/recall.rs`), through one props view, and stops at the first that carries the field: at most eight pairs of 1,000 property reads a call, whatever the store holds. A field carried only by a node past the first 1,000 of its label is not named; the notice is advice, and it stays silent rather than read a whole label to give it. The label column has no per-label index, so a label with fewer than 1,000 nodes costs one pass of integer compares over that column and no property read beyond its own nodes. The first form of the check read every node of a label that had no carrier, and measured 39 ms to 125 ms a call on a debug build over 100,000 such nodes; the bounded form is what shipped. With it, the `recall` tool's "no text index" answer sanitizes the store path it prints, as the new line beside it does.

Not changed: the prompt hook prints no notice, as it prints none for a store with no index: it fires every turn; `recall` with `json: true` carries the line inside `digest` when there are hits and nowhere when there are none, as it carries nothing for a store with no index; the Python binding's `recall` rows are as they were. Neither line is charged to a byte cap: the brief's is inserted after `render` has applied the 4,000-byte cap, as the line it joins already was, so a brief already at the cap exceeds it by that one line; the tool's follows the digest and is outside its 1,200-byte budget, so no hit is dropped for it.

Tests: `a_store_past_its_first_note_names_the_entity_fields_recall_cannot_search` and `a_store_with_its_own_schema_and_no_memory_labels_is_not_told_to_apply_the_defaults`, `a_field_carried_only_beyond_the_scan_bound_is_not_named` and `a_field_carried_inside_the_scan_bound_is_named_however_many_nodes_lack_it` (`crates/core-api/tests/memory_recall.rs`); `recall_names_the_entity_fields_a_store_without_the_defaults_does_not_search`, `recall_s_no_index_answer_sanitizes_the_store_path` and `recall_s_incomplete_index_notice_sanitizes_the_store_path` (`crates/server/tests/mcp.rs`); `the_brief_of_a_store_past_its_first_note_names_the_fields_recall_cannot_search` and `the_prompt_hook_says_nothing_about_an_incomplete_index` (`crates/cli/tests/prompt_hook.rs`); `ingest_git_never_applies_the_memory_defaults_to_a_store_it_did_not_create` and `can_recall` (`crates/cli/tests/store_creation_schema.rs`).

## 74. Over MCP a `min` that is not a number becomes the default: CLOSED

Parked at plan 4 Task 2's review, entered by the final fix wave. Confirmed by reading both parsers at head. It predates 0.7; what 0.7 changed is that the two surfaces now share the default, so the only difference left between them is that one refuses a string and the other ignores it. The fix is the HTTP parser's shape on the MCP side: absent or null takes the default, anything else that is not a number is an error.

**Closed, 0.7.2.** Over MCP, `find_similar` answers `min must be a number`, `k must be a non-negative integer` or `limit must be a non-negative integer` for a value that is present and is not one; absent or null still takes the default. `test_find_similar_non_numeric_min_k_or_limit_is_error` (`crates/server/src/mcp.rs`) failed first on a string `min` answered with `min: 0.8` and results. The same shape in other tools' argument parsing is row 88.

## 75. `pagerank` accepts a damping that is not a number: CLOSED

Parked at plan 4 Task 6's review, entered by the final fix wave. Reproduced on the 0.7.0 wheel: two `Person` nodes and one edge, `pagerank(damping=float("nan"))` returns `[('a', nan), ('b', nan)]` and `converged: False`, and raises nothing. The binding validates `direction` and nothing else. Whether the check belongs in the binding or in `PageRankConfig`'s consumer is the choice to make: the engine has no other caller that can pass a NaN.

**Closed, 0.7.2.** `PageRankConfig::validate` (`crates/core-api/src/algo.rs`) refuses a `damping` that is not a number from 0 to 1, and the two surfaces that take a caller's config call it: Python raises `ValueError`, HTTP answers 400 `invalid pagerank config: damping must be a number from 0 to 1, got …`. Both ends of the range are accepted. `GraphDb::pagerank` still returns a report and not a `Result`, so an embedded caller validates for itself. `tol` is left alone: a NaN or negative one only means the run never reports convergence. Tests: `a_pagerank_damping_outside_zero_to_one_is_refused` (`crates/server/tests/http.rs`), two in `bindings/python/tests/test_algorithms.py`; each failed first.

## 76. `remember` creates a node whose key is the empty string: CLOSED

Found by the final fix wave while confirming a parked minor from plan 4 Task 7, which had recorded an empty fact endpoint as a late `KeyNotFound` with nothing written. That is not what head does. Reproduced on the 0.7.0 wheel: `remember("…", facts=[{"subject": "", "predicate": "KNOWS", "object": "b"}])` returns `provisional: ['']`; `node_info("")` then returns an `Entity` with `name: ''`, `provisional: True` and `aliases: []`; a second call with the empty string as `object` writes an edge into it; `remember("…", about=[""])` reports `matched: 1`. `forget(key="")` removes the node and its edges. The MCP tool reaches the same code with the same absence of a check. The fix is one refusal where `remember` resolves `about` and fact endpoints, before anything is written.

Closed by `8764869`, before the tag. Reproduced first over MCP on the 0.7.0 binary: `remember {about: [""]}` answered `provisional  — named but not yet described`, a whitespace-only key and an empty fact subject were stubbed the same way, an `entities` entry keyed `""` was counted as matched and cleared the stub's provisional mark, and the MCP `forget {key: ""}` then refused with `key must be a non-empty string`, so the node could not be removed through the tool that made it.

The refusal is `refuse_blank` (named `refuse_empty_key` until row 77's fix) in `crates/core-api/src/memory/remember.rs`, called from the three functions through which a caller's key reaches the memory write path: `remember` (every `about` entry, every `entities[].key`, each fact's `subject` and `object`), `upsert_entity` and `describe_entity_with_aliases`. A key that is empty after trimming whitespace is an `IngestError` naming the argument and its position (`remember: about[1] must not be empty or only whitespace, got ""`) and it is raised before the store is read, before full-text is declared and before the batch is built, so the call writes nothing: no note, no entity, no stub, no fact. The MCP tools and the Python binding call those functions and add no check of their own. A padded key with text in it is stored as given, as before.

Two things it leaves alone. The position in the message counts `about` after the surface has dropped repeats, which both the MCP tool and the binding do before the call, so `about: ["a", "a", ""]` is reported as `about[1]`. And the raw paths (`upsert_node`, Cypher `CREATE`, `ingest_json`, `rename_node`) still take an empty key, and nothing migrates a node already stored under one: the store opens and `recall`, `schema` and `stats` answer with it present (`a_store_that_already_holds_an_empty_key_node_still_opens_and_answers`). `mushroomdb query <db> "MATCH (n) WHERE key(n) = '' DETACH DELETE n"` removes it, and so does the binding's `forget(key="")`; the MCP `forget` refuses an empty key.

Tests: `an_empty_key_is_refused_wherever_remember_takes_one`, `a_whitespace_only_key_is_refused_the_same_way`, `a_padded_key_is_still_taken_as_given`, `describing_an_empty_key_is_refused` and the reopened-store test above (`crates/core-api/tests/memory_remember.rs`); `an_empty_or_whitespace_only_key_is_refused` (`memory_upsert.rs`); `an_empty_key_is_a_tool_error_and_writes_nothing` (`crates/server/tests/mcp.rs`); `test_an_empty_key_is_refused_and_nothing_is_written` and `test_a_store_that_already_holds_an_empty_key_node_still_answers` (`bindings/python/tests/test_memory.py`).

## 77. `remember` writes an edge with no type and a node with no label: CLOSED

Found by the review of row 76's fix, which asked what else the same absence of a check lets through. Reproduced over MCP on the binary at `06536df`. `remember {facts: [{subject: "ada", predicate: "", object: "bob"}]}` succeeds, and `node_edges ada` lists an edge with `"edge_type":""`; a predicate of two spaces writes a second edge typed `"  "`. `forget {fact: {…, predicate: ""}}` answers `fact.predicate must be a non-empty string`, and a Cypher delete has no way to name the type. `remember {entities: [{key: "widget", label: ""}]}` answers `entities  1 created` and `indexed   — full-text search enabled for the first time`: `node_info widget` shows `"label":""` and `schema` lists `.name` among the full-text fields. `upsert_entity {key: "gizmo", label: "", props: {…}}` answers `{"created":true,…,"label":""}`.

Closed by `d8522d7`, before the tag. Row 76's helper, renamed `refuse_blank`, is called on two more arguments in `remember`'s validation loop (each `entities[].label` and each fact's `predicate`) and on the label in `describe_entity_with_aliases`, which is where `upsert_entity`'s create path and `describe_entity` put a label on a node. Those are the only places in `crates/core-api/src/memory/` where a caller's predicate becomes an edge type or a caller's label a node label; each is checked once. The refusal is an `IngestError` naming the argument and its position (`remember: facts[0].predicate must not be empty or only whitespace, got ""`, `remember: entities[1].label …`, `label must not be empty or only whitespace, got ""`) raised before the store is read and before full-text is declared, so a call that mixes a valid entity and a valid fact with one blank label or predicate writes nothing and declares nothing. On an update, `upsert_entity` with a blank `label` is the relabel refusal it already was, as for any label the node does not carry. `upsert_entity`'s own key check stays beside the one in `describe_entity_with_aliases`: it is not a pure duplicate, because without it an empty key with no label would be answered `label required when creating a new entity`.

Left alone, as row 76 left them: `forget`, the raw paths (`insert_node`, `insert_edge`, `upsert_node`, Cypher, `ingest_json`), and every tool schema. Nothing migrates what an earlier build wrote; the store opens and `recall`, `schema` and `stats` answer with an empty-type edge, an empty-label node and the `("", name)` pair present (`a_store_that_already_holds_an_empty_type_edge_and_label_still_opens_and_answers`). Removing them, each way verified:

- A node under an empty label: `forget {key}` over MCP, or the binding's `forget(key=…)`.
- An edge whose type is only whitespace: `forget {fact}` over MCP retracts it.
- An edge whose type is the empty string: the binding's `forget(fact={"subject": …, "predicate": "", "object": …})` or `delete_edge("", subject, object)`; or, on a store being served, HTTP `DELETE /edges//<subject>/<object>`: the route `/edges/{etype}/{src}/{dst}` in `crates/server/src/http.rs` with an empty type segment, which row 77's review ran on a local `serve` and saw remove that edge alone. Over MCP there is no removal short of forgetting one of its endpoint nodes: `forget`'s `fact` refuses the empty predicate, and `MATCH (a)-[r]->(b) … DELETE r` does not parse without a type.
- The full-text pair `remember` declared for an empty label: the binding's `disable_fulltext("", "name")`. No MCP tool or command drops one.

Tests: `an_empty_predicate_or_label_is_refused_and_nothing_is_written`, `a_whitespace_only_predicate_or_label_is_refused_the_same_way`, `describing_under_an_empty_label_is_refused` and the reopened-store test above (`crates/core-api/tests/memory_remember.rs`); `an_empty_or_whitespace_only_label_is_refused` (`memory_upsert.rs`); `an_empty_predicate_or_label_is_a_tool_error_and_writes_nothing` (`crates/server/tests/mcp.rs`); `test_an_empty_predicate_or_label_is_refused_and_nothing_is_written` and `test_a_store_that_already_holds_an_empty_type_edge_and_label_still_answers` (`bindings/python/tests/test_memory.py`).

## 78. A key of only zero-width or control characters is stubbed: CLOSED

Found by the review of row 76's fix, and reproduced over MCP on the binary at `d8522d7`: `remember {about: ["\u200b"]}` answers with a `provisional` line naming a key that prints as a space, and the review saw the same for `"\u0001"` and for a byte-order mark as a fact's subject. `forget {key: "\u200b"}` then removes the node, so nothing is stranded. Rows 76 and 77 refuse what `str::trim` empties, which is Unicode whitespace and nothing else. Whether a key should be refused for carrying no visible character at all, and by which definition, is the choice to make; the digest already replaces such characters with spaces when it prints a key.

**Closed, 0.7.2.** The refusal row 76 added now also takes a value that is only invisible characters: one that `digest::sanitize` prints as nothing but spaces: ASCII controls, U+200B to U+200F, the bidi controls, U+FEFF. It is the shared helper, so a predicate or a label made only of them is refused too. A key with text beside an invisible character is taken as given. Not covered: U+2060, U+00AD and others `sanitize` does not map. Tests in `crates/core-api/tests/memory_remember.rs`, `crates/server/tests/mcp.rs` and `bindings/python/tests/test_memory.py`; each failed first.

## 79. A batch's preview cannot see a renamed node's stored properties: CLOSED

Found by the review of row 72's fix (0.7.1 plan Task 1), which asked what else an in-batch rename hides, and reproduced again on the tree of the 0.7.1 release commit with a test that was not committed. It predates 0.7.1: the preview code is as it was at 0.7.0, and row 72's fix reads through it without changing it.

A batch is checked against a preview of the store before anything is written. When the preview meets a rename, `MutPreview::note_rename_node` (`crates/core-api/src/db.rs`) marks the old key deleted and the new key as one the batch introduced, and carries over only the properties the batch itself has written. For a key the batch introduced, `prop_value` and `has_prop` deliberately do not read the store (that is how a delete followed by a re-insert of the same key is kept from seeing the old node's properties) so every property the renamed node already had is invisible to the ops that follow it in the batch. The commit itself is unaffected: the rename keeps the node and all its properties.

Three consequences, each observed:

- **The cross-namespace edge guard is passed.** `a` in namespace `tenant-a`, `d` in the default namespace. `insert_edge("LINKS", "a", "d")` is refused with `CrossNamespace { src: "a", src_ns: "tenant-a", dst: "d", dst_ns: "default" }`. The batch `[rename_node(a, b), insert_edge("LINKS", b, d)]` commits, and `node_edges("b")` then lists the edge, while `b` still carries `ns: "tenant-a"`. `namespace_in_batch` read `b` as being in the default namespace.
- **A removal does nothing and says nothing.** `a` with `name: "Ann"`. The batch `[rename_node(a, b), remove_prop(b, "name")]` returns Ok, and `b.name` is still `Ann`.
- **A chained rename leaves an `id` row 72 would move.** `a` with a stored `id` of `b`. `[rename_node(a, b), rename_node(b, c)]` in one batch leaves `id` at `b`; the same two renames as two commits leave it at `c`, because the second rename sees an `id` equal to the key it is renaming. A chain whose `id` starts equal to the first key is moved correctly, and is pinned (`rename_through_a_batch_moves_the_id_too`).

Reach. Only a caller that builds a batch in Rust can put a rename beside another op: `BatchBuilder` on an embedded `GraphDb`, or `SharedDb::submit_batch`. The MCP `rename_node` tool, the Python binding's `rename_node` and `ingest-git` call `GraphDb::rename_node`, HTTP `POST /nodes/{key}/rename` submits a batch of that one op, and a role-scoped batch refuses a rename. No served surface reaches it.

The fix is in the preview: a key introduced by a rename has a store-resident node behind it, unlike one introduced by an insert, and the property reads have to tell the two apart: by remembering which store key a renamed key stands for and reading the store through it. Deferred to 0.7.2 rather than taken here because it changes what every batch check sees after a rename, and needs its own tests for each guard that reads a property.

**Closed, 0.7.2.** The overlay remembers, for a key a rename introduced, the store key its node is still under (`Overlay::renamed_from`, `MutPreview::store_key`), and `has_prop`, `prop_value`, `has_edge`, `is_rule_owned` and `label_of` read the store through it. A chain follows to the first key; a node inserted in the batch and then renamed has no stored node and reads only what the batch wrote. Edges the batch added or deleted before the rename, and a label it recorded, follow the node to its new key. All three consequences above are pinned in `crates/core-api/tests/rename_upsert.rs`, and so is a fourth this fix found: `[rename a→b, delete_edge(b, d)]` and `[rename a→b, insert_edge(b, d)]` on an edge a rule owns passed the `RuleOwned` guard, because the preview could not see the renamed node's label or its edges. Five of the eight tests fail without the fix.

**Reviewed, and one regression of this fix closed with it.** `[rename a→b, delete_rule, insert_edge(b, c)]` on a pair that rule derived committed and dropped the edge: `note_delete_rule` recorded the rule's edges as gone under the store's key, and the renamed endpoint now read through to the store, where the edge still was. It records them under the key the batch knows the node by. The review's differential probe (one batch against the same ops as separate commits, and against a reopen) is kept as `crates/core-api/tests/batch_vs_commits.rs`. What it found beside this is row 89.

## 80. A truncating snapshot hands discarded commit numbers to later commits: CLOSED

Found on 2026-10-12, checking the sentence "a read from before the floor is
refused by name, never answered with a guess" on `docs/site/concepts.md`
against a running store. It held for a store pruned with `--retention`. It did
not hold after `mushroomdb snapshot <db> --truncate`:

```text
$ mushroomdb asof ./db --commit 3 --query "MATCH (n) RETURN count(*) AS c"
as-of commit 3 of 26        c=0
$ mushroomdb snapshot ./db --truncate
$ mushroomdb stats ./db
history: complete (nothing pruned)
$ mushroomdb asof ./db --commit 3 --query "MATCH (n) RETURN count(*) AS c"
as-of commit 3 of 13        c=60
```

**Cause.** `snapshot_with`'s `keep_wal=false, archive_wal=false` branch wrote the
baseline WAL and deleted the genesis marker, and never touched the horizon
floor. The retention sweep in the archive branch does the right thing (`wal_horizon_floor += pruned_frames`, persisted before anything is deleted)
and
the truncating branch was simply not given the same line. Its own comment said
the replacement WAL "renumbers from the floor", and two tests pinned that as
intended: `default_snapshot_truncates_wal_history` annotated the first write
after the snapshot as "new commit 0", and
`open_at_after_truncating_snapshot_replays_dense_id_records` read it back at
`open_at(&dir, 0)`.

It is the default snapshot of the Rust API and of the Python binding, so it is
what an embedder's `db.snapshot()` did every time.

**Fix.** Before the WAL is replaced the branch takes `wal_total_commits()` (floor, surviving archives and live WAL)
writes it as the floor, and then
replaces the WAL. Archives at or below the new floor are deleted in the same
call: they are the history a truncating snapshot is asked to discard, and
`cleanup_orphaned_archives` would remove them at the next open in any case. The
floor is persisted first, for the reason the retention sweep gives: a crash
after it leaves the old WAL and any archives under a floor that already disowns
them, and no discarded number is answered.

**What it changes for a caller.** After a truncating snapshot the next commit is
numbered on from the old total, not from 0. `wal_total_commits()` no longer
drops; `history_floor` is the old total; a read at a discarded commit is
`CommitOutOfRange { floor, .. }`. A caller that relied on "commit 0 is the first
write after my snapshot" has to add the floor.

**Tests.** `a_truncating_snapshot_does_not_reuse_commit_numbers` and
`a_truncating_snapshot_takes_earlier_archives_with_it` in
`crates/core-api/tests/snapshot.rs` failed before the fix (`history_floor` 0,
wanted 2). `format_stats_says_how_far_back_history_reaches` in the CLI gained a
truncated store and failed the same way. Five tests that encoded the old
numbering were moved to the new contract, each keeping what it was written to
pin: `open_at_after_truncating_snapshot_replays_dense_id_records` and
`default_snapshot_truncates_wal_history` (`snapshot.rs`),
`open_at_works_after_snapshot_with_declarations` (`fulltext.rs`),
`a_date_reaches_exactly_as_far_as_a_commit_index` (`commit_times.rs`),
`default_path_no_archives_when_archive_wal_false` (`wal_archives.rs`), and
`topk_field_equal_cap_per_source_and_stats_survive_recovery` (`mutations.rs`),
whose stats comparison across a snapshot now excludes `history_floor`.

**What is left.** Two things the fix does not do, both found by its review.

The first write after a truncating snapshot is not always *at* the floor. The
replacement WAL re-records each full-text pair, each equality index and the
multiplicity opt-in, one frame apiece, and those take the first numbers above
the floor. `the_first_write_after_a_truncating_snapshot_is_numbered_above_its_declarations`
pins it. Three snapshots in a row with no write between them move the floor by
one declaration each time. Harmless: no number is reused.

A crash between the floor write and the WAL replacement leaves the new floor
over the old WAL. Every number from before the snapshot is refused, as it
should be. But the old WAL's frames are then counted again above the floor (`node_history(a)` at `[0, 2, 3, 4]` reads `[5, 7, 8, 9]`)
and the total is
inflated by their count until the next truncating snapshot. Never a reused
number; not the original ones either. Closing it needs the floor to be written
with the snapshot in one atomic step, which means recording "covers through
commit N" inside `snapshot.bin`: a format change, and so not this release's.
The simulation sweep `recovery_op_sweep_rules` crashes at the floor write but
asserts the recovered state only, not its numbering.

**Known limit, not repaired.** A store truncated by 0.7.1 or earlier keeps
reporting `history: complete`, and a commit number taken before that truncation
still names a different commit. Nothing on disk records how many frames were
discarded, so an open cannot set the floor retroactively. The next truncating
snapshot stops numbers being reused from then on; a number held from before an
older truncation can still sit above the new floor and be answered.
`docs/site/timetravel.md` says so.

## 81. A handle that has not refreshed reads fresh frames under its old floor: CLOSED

Found 2026-10-12 by the review of row 80, and older than it: the same mismatch
followed a retention sweep by another process.

The history reads do not use the handle's in-memory graph. They decode the
archives and the live WAL from disk on every call (`all_frames`) and number the
frames from `self.wal_horizon_floor`, which is whatever the floor was when this
handle last loaded. Reproduced with a read-only handle held open while a second
handle wrote, took a truncating snapshot and wrote again: `is_stale()` was true,
the reader's floor was still 0, and `was_linked(a, b, KNOWS, 2)` (true before
the snapshot) answered false, from the third frame of the new WAL.

The Python binding's handle is a plain `GraphDb` that refreshes only when
`refresh()` is called, so a long-lived Python reader beside a writer process is
the ordinary way to be in this state.

**Fix.** `was_linked`, `edges_at`, `node_history`, `edge_history` and
`wal_total_commits` read the floor from disk in the same call as the frames, and
`build_key_alias_intervals` takes it as an argument. The handle's own graph is
still as stale as it was; what changed is that a history read is now consistent
with the disk it reads.

**Test.** `a_reader_that_has_not_refreshed_does_not_answer_a_discarded_commit`
in `crates/core-api/tests/snapshot.rs`, written `#[ignore]`d first and seen to
fail ("a stale reader answered that they were not").

**Not covered.** Date resolution on a stale handle still uses the commit-time
map it loaded. `resolve_date` then names a commit from the old map, and the
history read refuses it or answers for the store as it now is.

## 82. `open_at` replays a WAL that does not start at genesis over no base: CLOSED

Found 2026-10-12 by the review of row 80. Not introduced by it.

For a target commit in the live WAL, `open_at_with` loads the snapshot as the
base only when the snapshot says `wal_truncated`. That flag is `!keep_wal` at
the moment the snapshot is taken. So: a truncating snapshot (floor moves, WAL
restarts on that snapshot), two writes, then a `keep_wal` snapshot: which is
the state at the head and says `wal_truncated: false`. `open_at(floor)` then
replays one frame over an empty store and answers with one node where the graph
at that commit held two. `enable_multiplicity` forces exactly such a snapshot,
and the "rolling checkpoints" row of `docs/site/timetravel.md` recommends the
sequence.

The state it would need (the store as it was when the live WAL began) was
the truncating snapshot, and the `keep_wal` snapshot overwrote it.

**Fix.** When the snapshot is not a base (`wal_truncated: false`) and the live
WAL does not reach the store's first commit (the floor is above 0, or archives
sit in front of it) the read is refused with `CommitOutOfRange`. When the WAL
does reach the first commit it is replayed from nothing, as before.

**Test.** `open_at_after_a_keep_wal_snapshot_on_a_truncated_store_is_refused_or_right`
in `crates/core-api/tests/snapshot.rs`, written `#[ignore]`d first and seen to
fail (1 node, wanted 2).

**Not covered.** With an unbroken archive chain from the first commit, such a
read could be answered by replaying the archives and then the WAL prefix. It is
refused instead. And a store truncated by 0.7.1 or earlier has floor 0 and no
archives, so it is indistinguishable from one whose WAL is whole: the wrong
answer survives there.

## 83. A top-k rule beside a sibling loses its fallback edge: CLOSED

Found 2026-10-12 by the review of row 37's fix, with a differential fuzz. Older than the fix,
and a different mechanism from the one it closes.

`atopk` (`Overlap`, `max_edges: 1`) and `claim` (`KeyMatch`), both `A→A`, edge type `SAME`.
`n4→n0` is owned by `claim`. `n0` gains a tag, so `atopk`'s best match for `n4` becomes `n0`:
it drops its own `n4→n7` and, finding `n4→n0` already there, records nothing. `n0` loses the
tag again. The sources a destination change affects are found through the rule's provenance,
and `atopk` has none for `n4`, so `n4` is not recomputed. `n4→n7` stays missing until
`rebuild_rule("atopk")`.

No edge is retracted on the shared pair, so the second pass of row 37 is never asked.

Pinned by `a_top_k_rule_beside_a_sibling_always_matches_a_fresh_build` in
`crates/core-api/tests/shared_edge_rules.rs`, `#[ignore]`d with this row named.

**Half closed, 0.8.1.** The sources a destination change affects are now found through the edges
into the destination as well as through the rule's provenance: every source with that edge,
whatever owns it, is re-evaluated (`on_node_changed_inner`). The same was missing when the
destination is deleted (the fuzz found it there after the first fix) and `on_node_removed_inner`
now gathers the same sources before the edges go. The cost is the destination's in-degree over
the rule's edge type, for top-k rules only. The pinned test is no longer ignored: 7 of 20 seeds
diverged before, 3 after the first half, 0 now; a wider run with a second top-k rule and two
labels, 200 seeds of 60 steps, diverged on none and replayed identically.

**And the review of that.** It ran 1,180 runs of 50 steps a side, thirteen rule mixes, both rule-name
orders, against `main`: plain top-k mixes went from 30–65 of 80 runs diverging to 0. It also
found the change as first written made a write to a hub slow (a hub with 50,000 incoming edges
that the top-k rule never matched went from 8.9 ms to 329 ms p50) because every in-neighbour got
a full re-evaluation. An in-neighbour is now re-evaluated only if the rule's predicate held
between it and the destination as the destination was before the change: one evaluation, no
index probe (`pair_matched_before`). Measured on one release build, one machine, both sides at the same load, 30 writes each to a hub of 50,000 incoming edges owned by a plain rule, with a top-k rule beside it: 0.20 ms p50 on `main`, 21.9 ms here, where the unguarded change took 329 ms, when the top-k rule never matches the hub; 369 ms on `main` and 613 ms here when it matches every other write, which is the re-evaluation the fix is for. With no top-k rule, 0.19 ms on both. Deleting the hub: 133 ms and 159 ms. The review also showed what is left: a **via-hop** top-k rule
takes neither addition, so it still loses its fallback the same way: `p->t1` owned by a plain
rule, a via-hop top-k rule with `k = 1`, and changing or deleting `t1` never adds `p->t2` until a
rebuild. The same on `main`. Deferred.

**Closed, 0.8.2.** The via-hop path takes the same addition: when a via-hop top-k rule's
destination changes, every source with an edge of the rule's type into it is re-evaluated along its
hop, whoever owns the edge (`on_node_changed_via`), and the delete path's lookup no longer skips
via-hop rules. A source is re-evaluated only if the rule's predicate held between one of its via
nodes and the destination as it was before the change (`via_pair_matched_before`, the via-hop
counterpart of the plain path's guard, from the review). Without it the fix re-evaluated every
source with an edge into the destination: on a destination with 50,000 incoming edges, beside a
via-hop top-k rule that never matched it, a write took 388 ms against 34 ms before the fix and a
delete 2,089 ms against 133 ms. With it, 61 ms and 165 ms (release, one machine). `a_via_hop_top_k_rule_beside_another_rule_keeps_its_fallback`,
for a changed and a deleted destination, failed first. The review's fuzz (`rev58_fuzz.rs`, 60
seeds × 2 rule-name orders × 50 steps a mix): all eleven mixes at 0 runs diverging from a fresh
build.

## 84. Retractions the second pass does not cover: CLOSED

Found 2026-10-12 by the review of row 37's fix. Each is row 37's defect on a path the fix does
not reach.

- **A via-hop rule as the claimant.** A plain rule owns the edge, a via-hop rule desires it
  too, the plain rule stops: the edge is gone. `reclaim_targets` skips via-hop rules, whose
  desired set is computed along a different path (`compute_desired_via`). Pinned by the ignored
  `a_via_rule_takes_an_edge_a_plain_rule_retracted`.
- **`rebuild_rule`.** `apply_streaming_rebuild` removes what the rule no longer desires and
  records nothing, so an edge another rule desires is dropped. Read, not reproduced.
- **A rebuild nobody asked for.** The same path runs when an approximate rule's index has
  drifted (`take_rebuild_needed`), so the above can happen with no call to `rebuild_rule`.
  Read, not reproduced.

`delete_rule` is not on this list: it rebuilds the surviving rules of that edge type, and
`coowned_edge_type_survives_first_delete_gone_after_second` pins it.

**Half closed, 0.8.1.** The via-hop claimant: the second pass now re-evaluates a via-hop rule
for a source that lost an edge, along its hop, as when that source itself changes
(`reclaim_retracted`, `crates/core-rules/src/engine.rs`). `a_via_rule_takes_an_edge_a_plain_rule_retracted`
is no longer ignored; it fails on the engine before the change. The two rebuild bullets stay
deferred: both were read, not reproduced, and no public operation leaves a rule's incremental
state stale enough for a rebuild to find an edge to retract, so there is no test to fail first.

The review of the change found its first form lost an edge: a via-hop rule that links a label to
itself, re-evaluated for `s`, computed only `s`'s outgoing set against a retract set of every edge
touching `s`, so `x->s` went: an edge `main` had right. It now adds the set anchored on `s` as a
destination, as the plain branch does. `a_self_label_via_rule_reclaimed_for_a_source_keeps_the_edges_into_it`
failed first, missing exactly `x->s`.

**Closed, 0.9.2.** `apply_streaming_rebuild` and `apply_via_rebuild` (`crates/core-rules/src/engine.rs`) now push each retracted triple to `prov.retracted`, and `rebuild_inner` calls `reclaim_retracted` after the streaming pass, exactly as `on_node_changed` does. The stale-provenance state that triggers a retraction during rebuild cannot be created through the public API (the incremental path keeps provenance current), so the test is a unit test: `rebuild_retract_pushes_to_retracted_so_reclaim_fires` (`crates/core-rules/src/engine.rs`) sets props directly on the fixture without calling `on_node_changed`, creating a stale claim, then calls `rebuild` and verifies the competing rule reclaimed the edge. The integration regression guard is `competing_rule_reclaims_after_incremental_retraction` (`crates/core-api/tests/shared_edge_rules.rs`).

## 85. `what_if` reports a change of owner as a loss and a gain: CLOSED

Found 2026-10-12 by the review of row 37's fix. `what_if_set_prop` runs the change on a clone
and diffs the derived edges before and after, comparing each as an `EdgeAt`: edge type,
endpoints and the rule that derived it. An edge that survives the change under a different
rule is therefore listed once as lost and once as gained. Before row 37's fix an edge could not
change owner inside one write, so the comparison could not see this. The edge was there before
and is there after; the diff should net on `(edge_type, src, dst)` and report the change of
rule, or nothing.

**Closed in 0.10.** The churn filter nets on `(edge_type, src, dst)`. An edge retracted and derived again in the same re-derivation, including one that changes owner, is in neither list. Pinned by `what_if_set_prop_nets_an_edge_that_changes_owner` in `crates/core-api/tests/what_if.rs`.

## 86. A backup did not carry the commit-time map: CLOSED

Found on 2026-10-13 reading `backup_to` beside the files a store directory holds, after row 80's work on what a truncating snapshot keeps.

`commit_times.bin` maps a commit number to the time it was written; a read "as of" a date resolves through it. `backup_to` did not copy it and `RESTORE_FILES` did not name it, so a restored store had the history and not the map: a read by commit number answered, and a read by date had nothing to resolve through.

**Closed, 0.7.2.** `backup_to` copies the file when it is there, and `RESTORE_FILES` names it, so `restore` and `serve --restore-from` put it back. `a_backup_can_still_answer_a_date` (`crates/core-api/tests/backup.rs`) failed first with a backup holding `wal.bin` alone. A backup taken by 0.7.1 or earlier does not hold the map and restores without it, as before. `docs/site/service.md` and `docs/site/http.md` list the file.

## 87. An `/algo` request with a field the config does not have was answered: CLOSED

Found writing `docs/site/http.md` (docs PR 3b), which had to say "a field the config does not have is ignored without a word" because it was true.

**Closed, 0.7.2.** The three configs are `#[serde(default, deny_unknown_fields)]`. A field they do not have is 400, and the message names it and the ones accepted: ``invalid pagerank config: unknown field `max_iter`, expected one of `damping`, `max_iters`, …``. `{}` is still every default. Only HTTP builds these from a caller's JSON; MCP, the CLI and the Python binding fill the struct field by field and are unchanged, and the TypeScript client's types name only fields the routes accept. `an_algo_request_with_an_unknown_field_is_refused` (`crates/server/tests/http.rs`) failed first with a 200. **This refuses requests 0.7.1 answered**: a caller sending a stray field gets 400 where it got a result computed without it.

## 88. More MCP arguments fall back to a default when they are the wrong type: CLOSED

Found fixing rows 74 and 52. `find_similar` builds its query vector with `filter_map(as_f64)`, so an element that is not a number is dropped and the search runs on a shorter vector. Other tools' numeric arguments parse as `find_similar`'s did before row 74. `create_rule`'s schema omits the three via-hop fields. None was probed beyond reading the code.

**Closed, 0.10.** `find_similar` and `hybrid_search` refuse a `vector` with a non-number element (`vector elements must all be numbers`) or that is present and not an array (`vector must be an array of numbers`); `pairwise_similar` and `hybrid_search` refuse a present, wrongly typed `k` (`k must be a non-negative integer`) and `pairwise_similar` a wrongly typed `min` (`min must be a number`), where each took the default; absent or null keeps the default. `find_similar`'s own `k`, `min` and `limit` were closed with row 74. `create_rule`'s schema names `via_label`, `via_edge` and `via_dir` (`Out` or `In`). No shipped client sends these as strings. Pinned by `find_similar_drops_non_numeric_vector_elements_is_error` and `create_rule_schema_advertises_the_via_fields` (`crates/server/src/mcp.rs`, both failed first).

## 89. A key reused inside a batch names the node the store still holds it on: CLOSED

Found by the review of row 79's fix, with a differential probe: one batch against the same ops committed one at a time. The same on `main` before that fix; row 79 made the preview right about these sequences, which is what showed that the apply side was not.

A batch is rewritten from keys to dense ids in one pass before any of it is applied. For a key, the pass asked the store first and the frame's own allocations second. A key the frame had just renamed away from a node, or deleted, was still in the store on that node, so every later op naming the key was written against the old node.

**Closed, 0.7.2.** The pass keeps the keys the frame has freed. A freed key names nothing until the frame inserts under it again, and then names the new node; the frame's own allocations are asked before the store. `a_key_reused_inside_a_batch_names_the_new_node` (`crates/core-api/tests/batch_vs_commits.rs`) runs nine such sequences and failed on all nine. The probe's random run (14,000 sequences containing a rename, each compared with separate commits and with a reopen) reported 86 differences on `main`, 51 after row 79's fix and 1 after this, and that one is the in-batch retraction window in row 90.

## 90. What the 0.7.2 review left: DEFERRED to 0.11

Each was reproduced by the reviewer on the branch; none is new in 0.7.2 except the TypeScript typing, which follows from row 87.

**ALG-CF, on this branch:** the three algorithm HTTP handlers require an object
after the existing role-token refusal, and the TypeScript client rejects a config
that names another algorithm's fields. That closes two of this row's subcases.

**Invisible characters, on this branch:** `digest::sanitize` now also blanks C1
controls (U+0080–U+009F), the soft hyphen U+00AD, U+2060–U+2064 and variation
selectors U+FE00–U+FE0F. `refuse_blank` uses that helper, so a key, predicate or
label made only of those is refused the way U+200B already was.

**Still open:** a batch can refuse `[set_prop, delete_edge]` as rule-owned where
two separate commits succeed, because the retraction the property write would
cause is not visible to the guard inside that batch. `label_of` on a key this
batch freed and reused now goes through `label_in_batch` inside `would_derive`.
Boolean literals are in the language (QL-BX); the two named queries from the
original note were not re-run for this note. The row stays deferred for the
in-batch retraction. 0.10 shipped with that remainder open. It is deferred to 0.11.

## 91. A snapshot that kept its WAL was replayed over, and a rename made the store unopenable: CLOSED

Found on 2026-10-13 by the review of row 36's work, whose random probe compared a reopened store with one that never closed; two of its differences were on stores that had never used the new code path. Reproduced on the released 0.7.1 wheel with the CLI:

```
insert_node("Person", "n")   rename_node("n", "m")
mushroomdb snapshot <db> --keep-wal
mushroomdb stats <db>   →  corrupt data: wal replay RenameNode n→m: duplicate node key: m
```

A `keep_wal` snapshot is the state at the end of the WAL, and the open replayed the WAL from its start on top of it. The doc comment on `snapshot_with` said every arm of `apply` is idempotent over a current snapshot. Two are not. An insert under a key the snapshot no longer has allocates a new node, so a key since renamed or deleted comes back as a ghost; the rename that follows then finds its target taken and the open fails, and writes addressed by dense id after a delete and reinsert land on the retired node, so the reopened store holds an older value and says nothing.

**Closed, 0.7.2.** A snapshot that keeps its WAL records how much of the WAL it holds: `WalMark` (`crates/core-storage/src/v8/mod.rs`), the length and a checksum of every byte of it, as optional section 14. The open counts the frames inside that length, so commit numbers are what they were, and does not apply them (`apply_frames_over`, `crates/core-api/src/db.rs`). A declaration among them is still applied, because the pairs a store has declared are known from the WAL alone. What was written after the snapshot is replayed as before. A mark that does not read back, or does not match the WAL beside it, is ignored and the whole WAL replays. No container version change: a binary that does not know the section ignores it and behaves as 0.7.1 did. Tests in `crates/core-api/tests/snapshot.rs`: `a_rename_before_a_keep_wal_snapshot_does_not_stop_the_store_opening`, `a_reinserted_key_before_a_keep_wal_snapshot_reads_back_as_it_was_left` and `a_keep_wal_snapshot_still_replays_declarations_and_what_came_after`; each failed first.

**Reviewed, and one regression of this fix closed with it.** The mark first checked the WAL's length and its first MiB only. A WAL larger than that which lost its tail (a torn frame repaired at open, an unsynced tail) and then grew past the marked length still matched, and the new writes lying inside the old length were skipped as held: acknowledged, on disk, and absent after the next open. The mark now checksums every byte it covers and has to end on a frame boundary. `a_wal_that_lost_its_tail_and_grew_back_is_not_taken_for_the_one_marked` failed first with three of six writes missing.

**A store already in this state is not repaired by upgrading.** Its snapshot has no mark, so 0.7.2 replays over it as 0.7.1 did. If its WAL reaches the store's first commit (no truncating snapshot was ever taken, and no archiving one either, so the directory holds no `wal.<N>.archive`) moving `snapshot.bin` aside lets the store open from the WAL alone, and the next snapshot is a good one; checked on the reproduction above. A history floor of 0 is not enough to know that: `mushroomdb snapshot` and `serve --snapshot-every` archive by default and leave the floor at 0, and such a store opened without its snapshot comes up holding only what was written since the last archive, with no error. Keep the file that was moved. If its WAL does not reach the first commit there is no such way out, and the snapshot is the only copy of what the WAL no longer holds.

## 92. A crash between a snapshot and its WAL replacement leaves the same state: CLOSED

The reviewer's probe built this state by hand (the new snapshot beside a copy of the WAL from before it) and the open failed the same way whenever a rename preceded the snapshot. The window is two filesystem calls wide. Not fixed with row 91 because a truncating snapshot's replacement WAL can be byte-identical at its start to the WAL it replaced (two snapshots with the same writes repeated between them), and a mark that matched there would skip writes that were never folded in. Closing it needs the snapshot to carry its WAL position atomically with the WAL it describes.

**Closed, 0.8.** A snapshot that replaces its WAL (a truncating one, or an archiving one) writes `snapshot.intent` before it writes `snapshot.bin`: the length and checksum of the snapshot it is about to write, and of the WAL that snapshot holds (`SnapshotIntent`, `crates/core-storage/src/v8/mod.rs`). When the WAL has been replaced it empties the file. An open that finds an intent naming the snapshot on disk, beside a WAL that begins with exactly the bytes it names, counts that WAL's frames and does not apply them, as row 91's mark has it do for a snapshot that kept its WAL; declarations among them are still applied. It is a file of its own because it has to stop being true: after the swap a WAL can begin with the very bytes the old one did, the same declarations and then the same writes made again, and a mark inside the snapshot would go on matching. An intent that does not name the snapshot on disk, or whose WAL is not there, is left over, and it is emptied before the handle that found it appends: at the append, under the write lock, and not at open, because a handle without the lock may be looking at a peer's snapshot half way through. A backup copies the file and `restore` names it, so a copy of a store in this state opens as the store does.

Tests in `crates/core-api/tests/snapshot.rs` stop a snapshot at four points (the intent written, the snapshot written, the floor advanced, the WAL replaced) for a truncating and an archiving snapshot, over a store with a rename, a delete and reinsert and an edge; a second covers a store whose WAL already began with re-emitted declarations, and a third a backup and a restore. `GraphDb::stop_next_snapshot` is the hook they use. With the open's use of the intent taken out they fail with `corrupt data: wal replay RenameNode n→m: duplicate node key: m`.

**Reviewed, and two things closed with it.** The left-over intent was first emptied only by a writer at open. A handle whose own snapshot failed at its last step and that went on writing, a served handle that reloaded after a peer's snapshot died there, and a writer opened without repair all kept it; the review made the same three writes again on such a handle, so the WAL began with the bytes the intent named, and the next open skipped them. `a_left_over_intent_does_not_skip_writes_made_after_it`. And `open_at` did not read the intent: on a store in this state it took the snapshot as the base of a prefix of the WAL and answered the first commits with nodes from the future, then failed. It now treats such a snapshot as a `keep_wal` one is treated, the state at the WAL's end: the prefix is replayed from nothing when the WAL reaches the first commit, and the read is refused otherwise. `a_past_commit_reads_right_on_a_store_with_an_interrupted_snapshot`. Both failed first.

A third, from the review's fuzz: the snapshot after an interrupted one wrote its own intent over the standing one before its own `snapshot.bin` was down, and a failure in between (a full disk fails the large write, not the 32-byte one) left the first snapshot beside its WAL with nothing naming it, and the store did not open. The file now holds both until the new snapshot lands: the one standing and the one being attempted (`SnapshotIntent::decode_all`). `a_second_failed_snapshot_keeps_the_first_ones_intent` failed first.

Not changed: in the state after the floor is advanced and before the WAL is replaced, the old WAL's frames are numbered again above the new floor until the next snapshot (row 80, "what is left"). A release that does not know the file opens a store in this state as 0.7.2 did.

**Recovery, checked on the released 0.7.1.** In that state the snapshot holds everything the old WAL does. Moving `wal.bin` aside lets the store open on the snapshot alone, with every node, edge and rule. What is lost is what only the WAL records: the declared full-text pairs and equality indexes, which have to be declared again, and on a store with no archives the multiplicity opt-in, which has to be enabled again (that last from reading `load_from_disk`, not from a run).

## 93. A history read on a node renamed away and back never returned: CLOSED

Found on 2026-10-13 by the review of row 91's fix, whose probe stopped on it: `insert a`, `insert x`, `rename a→b`, `rename b→a`, then `was_linked("x", "a", "E", 1)` had not returned after five seconds, on that commit and on the one before it.

**Closed, 0.7.2.** The walk keeps every rename into a key and follows the latest one before the point it has reached, so each step goes strictly back in time and the walk ends. `a_history_read_on_a_node_renamed_away_and_back_returns` (`crates/core-api/tests/rename_upsert.rs`) runs the reads on another thread and failed first on its twenty-second timeout. Where a key was renamed into only once, which is every case that returned before, the walk gives the intervals it gave.

**Reviewed, and the answer was then wrong.** With the walk ending, `was_linked` on a node renamed away and back answered, and answered "linked" for an edge deleted while the node carried its other name. That was a second defect behind the first, and not only on a cycle: the read kept the edges it had seen by the key strings in each WAL record, so a delete recorded under one of a node's names never removed an edge recorded under another: `a → b → c` with the delete under `b` did the same on 0.7.1, where it returned. It now keeps them by which of the two nodes they join and in which direction. `was_linked_sees_a_delete_made_under_another_of_the_nodes_names` checks the answer at every commit for five shapes; three failed first (`ffTTTTT` where `ffTTffT` is right). 

**Reviewed again, and bounded to the node that has the key now.** The confirmation pass found the new bookkeeping answering "not linked" for a live derived edge: an earlier node had held the queried key and been deleted, the delete matched the key, and every edge between the pair was dropped. The same shape with a hand-written edge was already wrong on 0.7.1. `was_linked` now counts the queried key from the commit its present holder acquired it, follows a rename back only when that rename is how the occupancy began, and matches records that name their endpoints by dense id on the ids of the two live nodes. `was_linked_is_not_confused_by_an_earlier_node_that_held_the_key` failed first. Against the reviewer's oracle (`was_linked` at every commit beside what `neighbors` said at the time) 300 seeds of hand-written edges and 300 of derived ones have no wrong answer where the commit before had hundreds; with snapshots in the mix 3 seeds of 300 still differ, 12 answers, not traced. `node_history`, `edge_history` and `edges_at` are not bounded this way and still read a reused key back through its earlier holder.

## 94. A rename onto a retired key made the next snapshot unreadable: CLOSED

Found on 2026-10-13 by the review of row 91's fix, with a matrix of twelve snapshot sequences on that commit and the one before it: all twelve failed to open.

A snapshot lists every key slot in dense-id order and which ids are retired. After `delete b` the retired slot still holds the string `b`; after `rename a→b` so does the live slot below it. The reader walked the list calling insert-or-get for each key and then delete for a retired one. Reaching the retired `b` it got the live node's id back, allocated no slot, and retired the live node: one slot where the labels section had two.

**Closed, 0.7.2.** The key table is rebuilt slot for slot (`IdMap::from_slots`, `crates/core-storage/src/idmap.rs`): slot `i` is id `i` whatever its key, and the live keys are indexed from that. Nothing about what is written changed, so a store left unopenable by this after a truncating or an archiving snapshot opens again under 0.7.2 with nothing lost; checked with a store the previous code wrote. **Not after a snapshot that kept its WAL.** That snapshot carries no mark (row 91), so the whole WAL replays over it; the store now opens, where it refused before, and opens wrong: a second retired node, and `neighbors` failing with `topology id N has no key`. It takes writes and a snapshot in that state. Use row 91's recovery on such a store before opening it writable under 0.7.2. `a_node_renamed_onto_a_retired_key_survives_a_snapshot` (`crates/core-api/tests/snapshot.rs`) covers a truncating, a keep-WAL and an archiving snapshot and failed first on each; one unit test on the map.

## 95. Writes after a snapshot that did not act on what the snapshot holds: CLOSED

From the review of row 91's fix, whose probe ran the same random writes through a handle that snapshots and a reference that never does: they differed in 292 of 300 seeds, and a control with no snapshot differed in none. An investigation reduced it to four causes, each with a reproduction of a handful of writes. In every one the reference is right, and the snapshotting handle and its reopen are wrong. All four fail on `main` at `ca68e60` and on the `v0.7.1` tag.

A store opened from a snapshot, or one that has just taken one, holds the snapshot's edges and columns in a mapped base, and what was written since in an overlay beside it. Each of these looked at the overlay alone.

- **Deleting a node left its snapshotted edges.** The sweep in `apply`'s `DeleteNode` arm (`crates/core-api/src/db.rs`) listed the node's edges from `self.topo`, the overlay. After `a → b`, `c → a`, a snapshot and `delete_node(a)`: `neighbors("b", In)` and `neighbors("c", Out)` returned `Corrupt: topology id 0 has no key`; `MATCH (x)-[:E]->(y)` returned the row `(c, NULL)`; `stats().edges` was 2; a degree view on `c` stayed 1; and the next snapshot merged the edges into its own base. The reader's replay of the delta tail (`crates/core-api/src/reader.rs`), which the HTTP server answers from, has a sweep of its own with the same blind spot.
- **Deleting a view left its property.** `delete_view` removes the property from the overlay columns and records nothing against the base, so the snapshot's value read through.
- **A snapshot carried old provenance forward.** The encoder passes the previous snapshot's provenance section through when the live map is empty, taking empty to mean "never loaded". `snapshot_with` loads it first, so empty means no rule owns an edge. A rule deleted, a snapshot, the rule created again: the reopened store had the old ownership and none of the rule's edges.
- **An aggregate view created after a snapshot read no snapshotted value.** Its first values were computed over the overlay columns.

**Closed, 0.7.2.** Both sweeps go through the view of the base and the overlay together. `DeleteView` records a tombstone for each value the base holds. `snapshot_with` never hands the encoder the old provenance bytes. `create_view` gives the backfill the base's columns (`ViewStore::create_view_over`, `crates/core-rules/src/views.rs`). Nine tests in `crates/core-api/tests/after_snapshot.rs`, all nine failing first, and the probe at 300 seeds reports 0 where it reported 292.

**A store already left with a deleted node's edges is repaired at open.** The edges are in its snapshot. `drop_edges_of_retired_nodes` removes every edge to or from a retired id after the base is mapped, with view maintenance, so the degree views come right as well; the next snapshot no longer carries them. An as-of open (`open_at`) does the same. The pass asks for the neighbours of every retired id under every edge type, and the review measured what that costs when run at every open: about 5 ms became 1.1 to 1.3 s on a store with 500,000 deleted nodes and 40 edge types and nothing to repair. So a snapshot written from 0.7.2 on carries a four-byte section, `EDGES_SWEPT`, saying its writer sweeps, and the pass runs only over a snapshot without it. An older binary that rewrites the snapshot drops the section, and the pass runs again, as it should. Tested against a snapshot written by the released 0.7.1 wheel in that state (`crates/core-api/tests/fixtures/dangling_edges_071.bin`): 0.7.1 reopens it reporting three edges and fails `neighbors`; this reports the one real edge and answers. The other three are not repaired: a rule's missing edges and an aggregate's wrong first value stay as they are until the rule or the view is made again, and a view property left behind on a store whose snapshots truncated has to be removed from those nodes with `remove_prop` before a view of that name can be made: the name is taken while a node reads a value under it.

**Reviewed, and four more of the same kind closed with it.** The review ran each write on a snapshotting handle beside a reference that never snapshots, and found one thing this fix had made worse and three it had left.
- *Made worse.* `create_view` checked a new view's property name against the properties written since the snapshot, so on a snapshotted store a view could take the name of a real property: and with `DeleteView` now hiding the snapshot's values, deleting that view deleted the property from every node. The check reads the snapshot's columns too.
- *A refused view was already in the WAL.* That collision was refused inside `apply`, after the record was logged, so the store that had just refused the view failed its next open replaying it. `create_view` now refuses before the WAL write. `a_refused_view_does_not_stop_the_store_opening`.
- *Avg, Min and Max kept the snapshot's value when the answer became "absent".* The three places a view clears its value removed it from the overlay only. They record a tombstone as well (`clear_view_value`, `crates/core-rules/src/views.rs`).
- *A view over a rule-derived edge type was wrong after a reopen that replayed writes.* A live commit turns on the engine's report of the edges its rules add and retract; replay did not, and with a snapshot nothing recomputes the views afterwards. Replay turns it on while a view exists.

Each has a test in `after_snapshot.rs` that failed first.

**And a second round.** The name check was first put in the replay as well as before the WAL write, reading the snapshot in both. The re-check opened two stores a build of the `v0.7.1` tag had written (a view deleted and a snapshot that kept its WAL, with and without a real property since written under the freed name) and neither opened: the replayed `CreateView` met its own name in the snapshot. The replay's check is as narrow as it was in 0.7.1 again, and the two stores are fixtures (`fixtures/legacy_071`). The check before the WAL write looked for the column, and a snapshot keeps a deleted view's column with every value in it hidden, so deleting a view and making it again was refused until the next snapshot; it now looks for a node that reads a value. Deleting a hub became quadratic once its snapshotted edges were swept, because each swept edge recomputed the hub's own view from the snapshot: 47.9 s for 20,000 edges in the review's run, 21 ms now that the node being deleted is left out (`on_edge_changed_except`). Replaying with the engine's edge report on costs what it reports: the review measured a reopen of a store with 396,000 derived edges under a view at 0.79 s with the wrong count and 1.97 s with the right one.

Eighteen tests in the file now. Not changed: the reader's replay of the delta tail does not maintain view properties at all, so for up to 63 commits after a `delete_view`, or any view change, a reader can still show the value the fold had. That is how the reader has always treated views and is row 90's kind of item, not this row's.

## 96. A failed first snapshot emptied the edge properties: CLOSED

Found on 2026-10-13 by the fuzz in the review of row 92's fix (seed 330), then reduced: a rule with a `weight_prop`, two nodes it links, a first snapshot stopped before `snapshot.bin` is written. The weight read `Some(1.0)` before and `None` after, on the live handle; the next snapshot succeeded, and a reopen read `None`. The same for a truncating, a keep-WAL and an archiving snapshot. It predates that fix, which only added one more call that can fail inside the window.

**Closed, 0.8.** The edge properties go back onto the handle as soon as they are encoded, before anything that can fail, and are released once the new snapshot is mapped. `a_failed_first_snapshot_keeps_edge_properties` (`crates/core-api/tests/snapshot.rs`) failed first, on the handle that failed.

## 97. A reader did not see a view's value until the next fold: CLOSED

Noted at the end of row 95 as how the reader had always treated views, and deferred there. Looked at on 2026-10-13 it was worse than the note said. `db.reader()` builds a `ReaderSnapshot` from the last fold and the delta tail, and `apply_one` (`crates/core-api/src/reader.rs`) replays each commit's records over the fold. `CreateView` and `DeleteView` are no-ops there, and nothing in the replay runs view maintenance, so the reader held a view's property exactly as the fold had it. On a store with a degree view, three nodes and two edges, the handle read `deg = 2` and a reader taken at the same commit read no `deg` at all; after a snapshot and the removal of an only neighbour, the handle read no average and the reader read the snapshot's `3.0`; after `delete_view`, the reader went on returning the property. The fold happens every 64 commits, so the window closed by itself, which is why no test had met it: the existing reader tests either have no view or cross a fold.

**Closed, 0.8.** The writer tells the reader what it computed. `ViewStore` records the nodes its incremental maintenance writes to (`touched`), and at the end of a commit `view_values_of_commit` (`crates/core-api/src/db.rs`) reads the view properties of those nodes (through the snapshot as well as what was written since) into the commit's `CommitDelta::view_values`. `ReaderSnapshot::materialize` applies them after the commit's records: a value is set, an absence is removed and tombstoned, as `clear_view_value` does on the writer. The reader computes nothing, so it cannot disagree with the handle about what a view's value is.

Two kinds of commit are folded instead of described, because a delta listing them would be held and replayed by every reader until the next fold: one that creates or deletes a view, which writes a property on every node of a label, and one that moves over a thousand more view values than its records account for, which a write to a hub does.

**The first rule folded too much, and the review measured it.** It folded any commit that touched more than 1,024 nodes, and inserting a node touched it whether or not a view was on its label. A fold is eight `Arc` clones to take, but it shares the store's maps with the reader, so the commit after it copies them in full: on a release build, 100 batches of 1,100 inserts onto a 300,000-node store took 10.0 s where `main` took 0.48 s, with one view declared on a label that had no nodes. A commit is now folded only when its view values are out of proportion to its records (a budget of 1,024 plus one value for each record and view) so a bulk load is described, as the inserts it is made of already are. `a_bulk_load_of_a_label_no_view_is_on_does_not_fold_on_every_batch` and its pair for a label a view is on failed first.

`crates/core-api/tests/reader_view_values.rs`, fourteen tests. Nine failed first: a degree view after an edge is added and after one is removed, an aggregate following a neighbour's property, an average that becomes absent after a snapshot, a view created since the fold, a view deleted after a snapshot, a view over a rule's edges, a reader taken earlier keeping its own commit's value, and forty rounds of mixed writes across a snapshot with the reader compared to the handle after each. Three were added with the fix and passed: one batch that moves two views, a snapshotted neighbour deleted, and a hub of 1,500 spokes written and deleted, which takes the folded path.

## 98. A first archiving snapshot that was interrupted cost the reads by commit: CLOSED

Found on 2026-10-13 by the review of the MCP server's automatic snapshot, which killed the process at random points during a store's first snapshot and reopened it: 45 kills, 4 stores on which `mushroomdb asof <dir> --commit 30` answered `commit 30 is out of range; valid range is 0..66`. Counts, `recall`, `node_history`, `was_linked` and new writes were all right; `touch wal.genesis` in the directory brought the reads back, which is what showed it was the marker and nothing else. The same windows reproduce with `mushroomdb snapshot`, so it predates that change: which would have widened it, since an MCP host is as likely to kill the server as to close its stdin.

`snapshot_with` (`crates/core-api/src/db.rs`) wrote the marker as the last step of the archive path, under `is_first_archive && !had_prior_snapshot`. Three windows: after `snapshot.bin` and before the rename (the next snapshot sees a prior snapshot); after the rename and before the new WAL; after the new WAL and before the marker (an archive exists, so it is no longer the first).

**Closed, 0.8.** The marker is written first, before the snapshot. What it says (that the store's archives and WAL together reach back to its first write) is as true with no archive yet as it is afterwards, under the same two conditions, and what makes it false already removes it: a truncating snapshot, and a retention sweep that prunes. A marker left by a snapshot that then fails is still true. `an_interrupted_first_archiving_snapshot_does_not_cost_the_reads_by_commit` (`crates/core-api/tests/snapshot.rs`) stops a first archiving snapshot at each of its four stops, reopens, takes two more, and reads the first two commits; it failed first.

Not repaired: a store this already happened to. It has a snapshot, archives and no marker, which is also what a store whose history really was cut looks like, and nothing in the directory tells the two apart. Not changed: the refusal's message gives a range that contains the commit it refuses, and `stats` goes on saying `history: complete` for such a store; a `wal.bin.tmp` (empty, or a few hundred bytes of declarations) is left behind by a kill between the rename and the new WAL.

## 99. `/watch` did not answer a client that closed: CLOSED

Found on 2026-10-13 writing the TypeScript client's `watch()`: its test's `close()` did not resolve until the WebSocket library's 30-second timeout. `write_events` looped on the event channel and sent; nothing polled the socket's read half, and it is the read that processes a close frame and queues the reply, and that answers a ping. `/subscribe` reads its socket for the subscription message and was not affected.

**Closed, 0.8.** The loop selects over the event channel and `socket.recv()`. Whatever a client sends is ignored, a close frame included: the read after it sends the reply and reports the stream finished, and that ends the loop. Breaking on the close frame itself dropped the socket before the reply was written, and the client saw a reset. `watch_answers_a_client_that_closes_while_nothing_is_written` (`crates/server/tests/watch.rs`) failed first, then failed differently on that first attempt. The TypeScript client keeps a three-second bound on `close()` for servers older than this.

## 100. An archiving snapshot with nothing new overwrote the last archive: CLOSED

Found on 2026-10-13 by the review of row 98's fix, whose oracle probe compared every read by commit against the state the store had actually been in, and reproduced by it on the commit before that fix. From the command line: three `mushroomdb query D "CREATE (n:P {id:'x'})"`, `mushroomdb snapshot D` (a `wal.3.archive` of 291 bytes; `asof --commit 0` counts 1), `mushroomdb snapshot D` again (`wal.3.archive` is 0 bytes; `asof --commit 0` is `out of range 0..0`), one more `CREATE`, and `asof --commit 0` counts 4.

The archive's name is the name of the last archive plus the number of frames in the live WAL. That is right when there are frames. With none it is the last archive's own name, and `archive_wal` is a rename. A store that has declared a full-text pair, a property index or multiplicity is spared by accident: each snapshot re-emits its declarations into the replacement WAL, so its WAL is never empty: it instead made a new archive holding nothing but those declarations on every idle snapshot.

**Closed, 0.8.** The replacement WAL is built before the rename, and a live WAL whose records are exactly the replacement's has nothing in it to archive: it is left where it is, and rewritten in place only when it ends in bytes that are no record. That covers the empty WAL and the declarations-only one, so an idle store no longer grows an archive per snapshot either. Beyond that, the archive path refuses outright to rename over an archive that exists. `an_archiving_snapshot_with_nothing_new_leaves_the_last_archive_alone` (`crates/core-api/tests/snapshot.rs`) runs a store with and without a declaration through three snapshots with nothing between them, on one handle and across a reopen; it failed first on the size of the archive.

**And one case short.** The first form of the skip compared the live WAL with its replacement and nothing else. The review killed a store with a full-text pair and multiplicity declared between the rename and the write of the replacement, 100 times; 3 landed with the archive in place and an empty `wal.bin`, which on such a store is not the replacement, so the WAL was not skipped, its name was the last archive's, and the new guard refused every snapshot as `corrupt data` until the next write. Nothing was lost and every read by commit was right, but an idle server would have logged that on each tick. An empty WAL is now nothing to archive whatever the replacement holds, and the rewrite in place restores the declarations. `a_snapshot_after_a_kill_before_the_replacement_wal_succeeds_on_a_declared_store` failed first, with that message.

Not repaired: a store this happened to. The archive's content is gone.

## 101. Refusals left by the review of rows 98 and 100: DEFERRED to 0.11

Five behaviours the review of PR #53 observed on the commit before it as well as after. None answers wrongly and none loses anything; each refuses, or reports, more conservatively than the store's state requires. They are listed in the index row. The first is the one a user would meet: 40 of 40 archiving snapshots stopped at any of the four stops left the next write's commit unreadable by `open_at` until a snapshot completed.

**Residuals remain deferred to 0.11 under the existing spec ruling.** The master 0.10 spec
(§4.5 and §8) keeps row 101 deferred; `v0.10/W6-positioning-api-docs.md` explicitly assigns the
remaining snapshot refusals to 0.11. This reconciles the stale 0.10 index target rather than making
a new deferral. Interrupted-snapshot/history refusal, the combined keep/archive flags, conservative
history reporting and possible interrupted replacement-WAL temporary file remain open scope.
The empty-store snapshot subcase is already closed by row 119 (`1faf1afa`, renumbered in
`1a613448`): `snapshot_empty_store` passes all three tests on this integrated tree, including
archive/truncate/keep, cleared intent, reopen/subsequent writes, declarations and retained history.
No snapshot implementation changes here, and no other owed row is retargeted.

## 102. A key-anchored one-hop query scans its label: CLOSED

Found on 2026-10-14 by the memory-shaped scale run (`dogfood/scale_memory.py`, seed 20261014,
the 0.8.0 wheel). One query, timed once per scale on a store of 40 % `Person` nodes: 18.7 ms at
100k, 80.3 ms at 300k, 281.6 ms at 1M, which logged a slow query. The time follows the number of
`Person` nodes, not the one node's edges. Not yet reproduced outside the harness, and the plan
the query takes was not looked at; `explain` on that query is the first step.

**Closed, 0.10.** The plan was a label scan, an `Expand`, then a `Filter` holding `key(p) = $k`.
The earlier fold of a WHERE equality into a point lookup refuses to cross an `Expand`, so the
filter ran after every `Person` had been expanded. A new post-pass,
`fold_key_anchor_after_expand`, lifts the `key(p)` / `id(p)` term (the function form only, which is
the id-map key and nothing else) into `ScanKey` when only `Expand`, `LookupProps` and `JoinBound`
ops lie between the scan and the filter; other AND terms stay as a residual `Filter`, and any other
op in between (a `WITH`, an aggregate, a second scan, an optional match) leaves the plan alone.
`ScanKey` already honours the label and the visibility mask, so scoped reads, namespaces and
`open_at` return the rows they did before. Release build, median of seven, one hop with one
edge per node, after a snapshot and reopen: 100k nodes 40.6 ms to 0.006 ms; 1M nodes 593 ms to
0.006 ms (the 281.6 ms of the first report had a different edge count). Plan-shape tests are in
`mushroomdb-query`; result and differential tests in `crates/core-api/tests/cypher_key_traversal.rs`.

## 103. Derived edges counted but not returned after a snapshot: CLOSED

Found on 2026-10-14 by the review of row 83's fix (`rev58_repro.rs`, `z1_double_snapshot_topk` and
`y1_snapshot_desync_three_rules`), with a fuzz that reopens mid-stream. In `z1`: rules `topk1` and
`topk2` over `A→A SAME`; insert `n0(x,y,w)`, `n5(x,y,z)`, `n6(x,y,z, fk=n5)`; snapshot and reopen;
`delete_node(n6)`; snapshot and reopen; `set_prop(n5, tags, [x])`. A fresh build has `n0->n5` and
`n5->n0`; the live store's `neighbors` returns neither while `stats` reports two edges. With one
top-k rule, or with no snapshot, it does not happen. What disagrees after the restore (provenance
and topology, or the read overlay) was not established. The first engine item for 0.8.1.

**Closed, 0.8.1.** Two rules owned one edge. Every derived-edge insert in the engine asked the
post-snapshot overlay whether the edge was new (`Topology::add_edge`), and on a store opened from
a snapshot an edge a rule derived before it lives in the base. In `z1`, deleting `n6` sent `topk2`
looking for its next match for `n0`; it found `n0->n5`, which `topk1` had derived before the
snapshot, was told the edge was new, and recorded it as its own beside `topk1`: the rules counted
four edges for two. Changing `n5` then made `topk2` let go of the edge, the remove took it out of
the graph, and `topk1` went on counting it. Every derived-edge insert now goes through
`GraphMut::add_edge`, which counts the base's edges, so a second rule that desires an edge another
rule derived before the snapshot records nothing, as it always has without a snapshot.
`top_k_rules_edges_are_readable_after_a_snapshot_round_trip` failed first. The review's fuzz
(`rev58_fuzz.rs`, 60 seeds × 2 rule-name orders × 50 steps a mix, snapshots and reopens included):
ten of eleven mixes at 0 runs diverging from a fresh build at that count; `full-via` at 2 of 120,
the via-hop top-k half of row 83. The review's run at 100 seeds found `viatopk-plain` at 2 of 200 as
well, with no snapshot and the same on the commit before: nine of eleven. The cost is a binary search of the snapshot's row for the source on each
derived-edge insert into a store that has a snapshot. The first form of the fix merged the row
instead, which the review measured as quadratic in a source's degree: one write re-deriving a hub's
200,000 out-edges after a snapshot took 17.7 s, against 1.0 s before the fix and 1.03 s now.

The same fix closes a loss of a user's edge the ledger had not recorded, found by the review: a
user's `insert_edge`, a snapshot and a reopen, then a rule that desires the same edge: the rule
recorded the user's edge as its own, and deleted it when it stopped desiring it.

**Not repaired: a store snapshotted while two rules owned one edge.** A store whose double ownership
is still only in its WAL is repaired when it is opened. One that `main` snapshotted in that state is
not: the review found that neither a write, a snapshot nor `rebuild_rule` repairs it, a write can
still remove an edge a rule counts, and `stats.edges` stays wrong even after the rules are deleted
and created again. That repair is row 107.

## 104. Deleting a via node leaves the edge derived through it: CLOSED

Found on 2026-10-14 by the same review (`x2_via_node_delete_leaves_edge`). Five operations and one
via-hop rule; `p->t` survives `delete_node(o)`. Row 50 is about the count `forget` reports when the
forgotten node is a via node, and may be this.

**Closed, 0.8.1.** The delete retracted only edges touching the deleted node, and the via node is
on neither end of the edge it carried. `on_node_removed_inner` now gathers, for every via-hop rule
the node is a via node of, the sources that hop through it (while the hop edges are still in the
graph) and evaluates them again with the node out of the hop. What that retracts goes through the
second pass, which a delete did not run before, so another rule over the same edge type that wants
the edge takes it; nothing is reclaimed for or onto the node being deleted.
`deleting_a_via_node_retracts_the_edges_derived_through_it`, for a plain and a top-k via rule,
failed first. The re-evaluation goes through the rule's index, as any other does; the first form
passed none, and deleting a via node that 50,000 sources hop through towards 10,000 destinations
took 146 s. Measured on the release build after the change: 42 ms for 10,000 sources and 10,000
destinations (29 ms on `main`, which leaves the edges), 374 ms for 50,000 sources and 100
destinations (133 ms). Row 50 is now visible: the delete removes those edges and its report still
says `derived_edges: 0`.

## 105. A self-label via-hop rule misses edges into a new node: CLOSED

Found on 2026-10-14 by the same review (`p2_self_label_via_alone_insert_dst`). The review of that row's fix
pinned the cause: evaluating the new node as a source applies a desired set of its outgoing edges
against a retract set of every edge of the rule touching it, so an edge into it that another
source had just derived went again; inserted in the other order, the edge stayed.

**Closed, 0.8.1.** When a via-hop rule that links a label to itself re-evaluates a source, it now
retracts only that source's outgoing edges (`apply_desired_from`), on the ordinary change path, the
via-edge change path, the delete path and the second pass. The first form of the fix kept the
incoming edges by adding the set anchored on the source as a destination, which scans every source;
done once per affected source, a `set_prop` on a via node that 10,000 sources hop through took 93 s
where `main` took 60 ms. It now takes 27 ms. `a_self_label_via_rule_derives_the_edge_into_a_new_node`
failed first; the review's self-label fuzz mix went from 46 of 80 runs diverging to 0.

## 106. Deleting a top-k rule's best match re-picked it: CLOSED

Found on 2026-10-14 by the second review of row 83's fix, with a fuzz built to break its guard.
Same on `main`, with no snapshot. `max_edges = None` was not affected.

**Closed, 0.8.1.** The node being deleted is dropped from the backfill's candidates, and from the
second pass when a delete runs it. `deleting_a_top_k_rules_best_match_promotes_the_next_one`, for
`k = 1` and `k = 2`, failed first.

Rows 104 to 106 together, measured with the review's fuzz (`rev58_fuzz.rs`, 40 seeds × 2 rule-name
orders × 50 steps a mix): nine of its eleven mixes went to 0 runs diverging from a fresh build. The
two left, 6 and 2 of 80, are row 103 (a snapshot and a reopen in each) and the via-hop top-k half
of row 83.

## 107. Stores damaged by row 103 are not repaired: CLOSED

Found on 2026-10-15 by the review of row 103's fix, which wrote stores on `main` with `z1`'s prefix
and opened them on the fixed build. A store with the double ownership still in its WAL replays
clean. A store snapshotted in that state does not: the owners and the count survive a write, a
snapshot and `rebuild_rule`, and deleting and creating both rules repairs the owners but leaves
`stats.edges` counting edges that are not there, across reopens. The review's suggestions, cheapest
first: when a rule retracts an edge another rule's provenance still holds, keep the edge; or dedupe
provenance at open, keeping the first owner in name order; and recount `edge_count` from the merged
rows the snapshot encoder already builds, which also corrects the undercount a tombstone over an
absent edge leaves.

**Closed, 0.8.2.** Two changes repair a damaged store at the first write after opening it:

1. `ensure_provenance_loaded_mut` (`crates/core-rules/src/engine.rs`) deduplicates the decoded
   provenance before the live fields are populated: for each `(etype, src, dst)` triple, only the
   first rule in BTree (byte order on rule name) order keeps ownership, a deterministic choice;
   later evaluations settle ownership and the pass is idempotent on a clean store.  The pass is
   O(n log n) in provenance entries.  Until the first write, `stats().rules`, `explain`, and
   `open_at` still report both owners.  The deduped edge keeps the dropped rule's weight property
   until the edge is re-derived; a write to its source alone does not correct it.

2. `topology_merge_to_csr` (`crates/core-storage/src/v8/encode.rs`) recounts `edge_count` by
   summing the out-row lengths of the merged CSR directly, instead of carrying the header's stored
   count forward arithmetically.  This makes every new snapshot's header correct regardless of the
   old header's value.

`GraphDb` (`crates/core-api/src/db.rs`) adds `base_edge_count_from_rows`, computed at open and
refreshed after each snapshot by walking the base CSR's out-rows, and uses it in `edge_count()` and
`stats().edges` in place of the snapshot header's `edge_count` field.  A test hook
`inject_double_ownership_for_test` (gated `test-hooks` feature) reproduces the damaged state; run
with `cargo test -p mushroomdb --features test-hooks --test shared_edge_rules`.

Stores where the edge was already lost before 0.8.2 (the losing write ran while the store was open
on 0.8.0 or 0.8.1) are not repaired: provenance still names an owner for an edge the graph no
longer holds, and the dedup pass, which removes second owners only, has nothing to correct.  Row
111 repairs those stores, in 0.9.1.

## 108. A user edge over a rule's, after a snapshot, is not refused: CLOSED

Found on 2026-10-15 by the review of row 103's fix. The ownership check `insert_edge` makes reads
what is written since the snapshot, so a rule's edge that lives in the snapshot is reported as
present rather than as the rule's. Nothing is lost; the caller is told less than without a snapshot.

**Closed, 0.9.1.** Only the first write after a clean open was affected: the handle that took the
snapshot answered `RuleOwned`. A clean open leaves the snapshot's sections unread, and the check
ran before the commit read them, so it saw no rule owning anything. `insert_edge`, `delete_edge`,
`delete_node` and every batch now read the snapshot's provenance before their checks
(`load_provenance_for_write` in `crates/core-api/src/db.rs`). `delete_edge` was already refused, by
the check that a live rule would derive the edge again. Tests in
`crates/core-api/tests/first_write_after_open.rs`; the single insert and the batch insert failed
first.

## 109. A tombstone over an absent base edge under-counts the live edge count: CLOSED

Found on 2026-10-15 by the review of row 107's fix. A rule that retracts an edge the snapshot's
base does not hold (one that lived only in the overlay, or was never there) still records a
tombstone (`Topology::remove_edge` tombstones whatever it does not find in the overlay). Row 107's
encoder fix counts a new snapshot's edges from its rows, so every snapshot's header is right; but
the live count, `corrected_edge_count`, is base rows minus tombstones plus the overlay, and reads
one low for each such tombstone until the next snapshot. Probe: `stats.edges` = 0 with one edge
present. The review's cross-version fuzz ended one low in 2 of 60 `full-topk` runs.

Fix: record the tombstone only when the base holds the edge (`base_has_out_edge`).

**Closed, 0.9.1.** Every derived-edge removal in the engine goes through `GraphMut::remove_edge`,
which tombstones only an edge the snapshot holds and otherwise removes it from the overlay alone
(`Topology::remove_overlay_edge`). `retracting_an_edge_the_graph_does_not_hold_leaves_the_edge_count_right`,
on a store the real 0.8.0 release wrote (`tests/fixtures/v080_lost_edge`), failed first with
`stats.edges` = 0 and one edge present. Row 111's repair now runs before any such retraction on
that store, so the test passes with either fix alone. The review found no other way to reach a
retraction of an edge neither the snapshot nor the overlay holds, so the routing is defence in
depth, and no test fails without it; the unit test
`remove_overlay_edge_records_no_tombstone_for_an_edge_the_overlay_lacks` covers only the topology
half.

## 110. A first-write `delete_node` on a snapshotted store misreports its counts: CLOSED

Found on 2026-10-15 by the review of row 107's fix. On a store opened from a snapshot, a
`delete_node` that is the first write reports the deleted node's rule-derived edges as manual:
`DeleteReport { manual_edges: 2, derived_edges: 0 }` for two rule edges, on 0.8.1 as well. The
report is computed from provenance before the commit has loaded it; the commit itself goes through
`log_then_apply_with`, which loads the snapshot's sections and provenance first, so the edges are
removed correctly and row 107's dedup runs. Only the report is wrong. Row 50 is about the same
report's derived count for a via node, and may share this.

**Closed, 0.9.1.** The report now reads the snapshot's provenance first, as the commit does (row
108's change). `deleting_a_node_first_after_open_counts_its_derived_edges_as_derived` failed first
with the report above.

## 111. Stores where the edge was already lost before 0.8.2 are not repaired: CLOSED

Found on 2026-10-15 by the review of row 107's fix.  Row 107's repair works by deduplicating
provenance at the first write: if two rules both claim a triple, the second (by byte order on rule
name) loses its claim, so when it retracts the triple the first rule still owns it and the edge
survives.  But if the losing write already ran on 0.8.0 or 0.8.1 (before 0.8.2) the graph no
longer holds the edge while provenance still names a rule as its owner: the rule counts an edge
that is not there (`counted=2 present=0`). The dedup pass removes second owners only, so it has
nothing to correct.

Suggested fix: at the first write after open, find every provenance triple
whose `(etype, src, dst)` is absent from the current topology and re-evaluate those source nodes
against all rules.  Each surviving triple then has exactly one owner and the graph reflects what
the rules want.  This is O(provenance) in the scan and at most O(affected sources × rules) in
re-evaluation.

**Closed, 0.9.1.** `RuleEngine::reconcile_lost_provenance` (`crates/core-rules/src/engine.rs`) runs
once per open of a store with a snapshot, before the first commit that is not a declaration: it
drops each provenance triple the graph does not hold, recording no retraction, and re-evaluates its
source against every rule over that edge type, the owner included. WAL replay runs it at the same
point, so a reopen gives the same graph. Until that first write, reads show the store as it was
opened. `the_first_write_after_open_restores_the_edges_080_had_lost` opens a store the real 0.8.0
release wrote, makes an unrelated write, and compares the result with a store built fresh from the
same nodes and rules, before and after a WAL reopen and through `open_at`; it failed first with no
edges present. An as-of handle replays without `apply_frames_over`, and runs the repair from its own
replay loops; the review of the fix found it missing there (36 `open_at` divergences on three
lost-edge stores), and the `open_at` assertion failed without it. History shows the edges returning
at that first write: `DerivedEdgeAdded` markers and subscriber events, as for any derived edge.

`delete_node`'s report, computed before the commit, now counts only the derived edges the graph
holds, so on such a store a node's hand-written edge is no longer reported as derived
(`deleting_a_node_first_on_a_store_that_lost_edges_counts_its_hand_written_edge` failed first, with
`(0, 2)`). `forget` of a property, as that first write, still reports the edges it compares before
the repair: row 115.

Measured by the review, release build, about 1M derived edges and nothing lost: the first write
after open 1.188 s before and 1.208 s after (+20 ms, 1.7 %); later writes unchanged within noise.
The cross-version fuzz (420 stores the real 0.8.0 release wrote) went from 19 of 26 damaged stores
still differing from a fresh build after the first write to 6; those 6 are row 113.

## 112. `open_at` skips row 107's repair: CLOSED

Found on 2026-10-16 by the review of row 111's fix, with `DeleteRule` on the 0.8.0 stores
`nat080`, `v080/snapshotted` and `w080`: 14 as-of reads differ from the live handle, before and
after that fix.

**Closed, 0.9.2.** `from_persist` (`crates/core-rules/src/engine.rs`) now calls `dedup_provenance` on the provenance map before building `owned`, the same dedup `ensure_provenance_loaded_mut` runs for a regular open. `open_at_deduplicates_double_owned_provenance` (`crates/core-api/tests/shared_edge_rules.rs`) opens the `v080_snapshotted` fixture at a commit above the floor (added by a dummy insert so the WAL is non-empty) and verifies that `explain` shows one owner for the previously double-owned edge.

## 113. A lost top-k edge no rule counts is not re-derived: CLOSED

Found on 2026-10-16 by the review of row 111's fix. Example: `two-topk`, reversed rule names, seed
10, first write `AddLink(n4, n7)`: `SAME n7→n2` stays missing and `b_topk1` owns no edge. The
namespaced corpus has the same case (`full-topk-true-1`, `SAME n6→n0`).

**Closed, 0.9.2.** `reconcile_lost_provenance` (`crates/core-api/src/db.rs`) no longer returns early when no provenance-named edges are missing from the graph: it always calls the new `fill_undertopk_sources` pass, which finds top-k rule sources whose provenance count is below cap and re-evaluates them. `undertopk_pass_restores_edge_absent_from_both_graph_and_provenance` (`crates/core-api/tests/shared_edge_rules.rs`, `test-hooks` feature) injects double ownership to produce the row-113 damage, then verifies the first write restores the edge.

## 114. A reader's `node_edges` never says an edge is derived: CLOSED

Found on 2026-10-16 by the review of row 111's fix. `ReaderSnapshot::node_edges` sets `derived`
to `false` for every edge.

**Closed, 0.10.** The reader holds no rule engine, so the writer hands it the answer, in three
parts that a read lays over one another, newest first.

- *The base.* Every snapshot with a rule-derived edge carries a new optional section 17
  (`DERIVED_BITS`, `docs/format-stability.md`): one bit per `u32` of the TOPOLOGY section, set for
  the neighbour entries of derived edges in both the out-row and the in-row. A reader that has
  found a node's base row (the lookup `node_edges` already makes) reads the bit at the edge's own
  entry: no search, no table, nothing built at open or at the first read. A snapshot without the
  section (written by 0.9.x, or with no derived edge) is answered from a node-indexed table built
  from PROVENANCE by the first read that needs it (about 50 ms on a store with 900k derived
  edges); a store with no snapshot, and an as-of view, take the engine's provenance whole when
  state is loaded. 0.9.x ignores the section and a 0.9.x snapshot leaves it out.
- *The folds.* The engine journals each triple's final state
  (`RuleEngine::take_derived_changes`) and every fold lays that journal over the previous one as
  a layer, so a write-path fold, a refresh and a change of roles cost what changed, not the size of
  provenance. Layers are compacted past eight, keeping only the difference from the base, and a
  snapshot starts over on the section it just wrote.
- *The unfolded tail.* One index (`TailDerived`) holds the derived changes of every commit since
  the last fold, grouped by node and appended to as each commit is recorded, so a read asks the
  tail one question.

`node_edges` and `node_edges_scoped` then report the flag the live handle's `node_edges` does,
for every case in `crates/core-api/tests/reader_derived.rs`: no snapshot, after a fold, after a
snapshot, after a reopen, a snapshot with a WAL tail then reopen, edges derived in the tail over a
base, a retraction, a dropped rule, enough folds to compact the layers, batches that retract and
re-derive, a role mask, a snapshot with section 17 and one with it stripped, each reopened, over
a tail, after another snapshot and under `open_at`. The mapping from provenance to bits is pinned
in `crates/core-storage/src/v8/seam.rs` (`derived_bits_mark_exactly_the_owned_edges`). One path
has no test of its own: a role-definition change refolds from the same journal and tail as any
other fold, but `commit_roles` is crate-private. Its ignored `reader_derived_bench` is the timing
probe.

## 117. The lock-free reader can miss a derived edge a batch retracts and re-derives: CLOSED

Found on 2026-10-20 by the review of row 114's fix. A commit's derived-edge changes reach the
reader (`CommitDelta`) as a list of inserts and a list of retractions, and the order between them
was lost. A batch such as `set c.team = blue; set c.team = red` retracts and then re-derives the
edge `a → c`; the reader replayed the inserts and then the retractions, so in the unfolded tail
(fewer than 64 commits since the fold) `reader().node_edges` and every query through the reader
(the HTTP read routes) dropped that edge although the store has it. 4 edges on the live handle, 2
seen by the reader in the probe that found it. Present in released 0.9.x; the live handle and the
snapshot on disk were never wrong, and a reload (reopen, refresh) restored the reader.

**Closed, 0.10.** `log_then_apply_with` (`crates/core-api/src/db.rs`) nets each triple to its final
state in emission order when it builds the commit's delta, so the two lists never name the same
triple and the order cannot matter. `a_batch_that_retracts_then_re_derives`,
`a_batch_that_re_derives_then_retracts` and `a_batch_that_does_both_several_times`
(`crates/core-api/tests/reader_derived.rs`) compare the reader with the live handle in the tail,
after the next fold, after a snapshot and after a reopen; they fail on the previous netting.
## 115. `forget` of a property misreports on a store row 111 repairs: CLOSED

Found on 2026-10-16 by the review of row 111's fix. Fix: run row 111's repair before the report is
computed, staging its deltas so the next commit carries them.

**Closed, 0.9.2.** `ensure_reconcile_for_report` (`crates/core-api/src/db.rs`) loads provenance, runs `reconcile_lost_provenance`, and drains the engine's pending deltas; it is called from `forget` (`crates/core-api/src/memory/forget.rs`) for `ForgetTarget::Prop` before the before-snapshot is taken. `forgetting_a_prop_on_damaged_store_reports_derived_edges` (`crates/core-api/tests/shared_edge_rules.rs`) opens the `v080_lost_edge` fixture and verifies `report.derived_edges >= 1`.

## 116. Row 113's repair cost every open: CLOSED

Found on 2026-10-19, after #72 merged and before the 0.9.2 tag, by timing open, first write and
second write against v0.9.1 (median of five, release build, macOS). The independent review of
#72 had reasoned that the top-k pass "finds nothing to do" on a healthy store; that holds only
for sources at their cap. A source with fewer candidates than its cap is short of k on any store,
so the pass built every index and re-evaluated those sources at the first commit of every open:
in WAL replay, where an open pays it. All rules in the memory schema are top-k (caps 32 and 512)
and real entities sit far below them.

| Store (top-k, under cap) | open, 0.9.1 | open, `main` @ d953744 |
|---|---|---|
| 6k nodes | 6.0 ms | 8.5 ms |
| 60k nodes | 66.5 ms | 90.3 ms |
| 150k nodes | 172.4 ms | 247.4 ms |

The first and second writes did not move (4–5 ms), and stores at their cap or with no top-k rule
did not either.

**Closed, 0.9.2.** A snapshot now says when the state it holds has had the repair: section 16,
`PROV_RECONCILED`, four bytes `MREC` (`crates/core-storage/src/v8/mod.rs`,
`crates/core-storage/src/v8/encode.rs`). The writer sets it from
`RuleEngine::lost_provenance_reconciled`, true when the handle ran the repair, opened a snapshot
that says so, or opened none (`crates/core-api/src/db.rs`); a test hook that injects damage
withholds it. An open of a marked snapshot skips the repair, which on such a state changes nothing,
so live, replay and as-of reads agree by construction. A store whose snapshot predates the mark
pays the repair at each open until its next snapshot.

Measured after the fix against `main` @ d953744 on one machine (release build, median of seven,
two interleaved runs each; a top-k rule with every source under its cap, plus a plain rule):

| Store | open, d953744 | open, fixed | open, same store with no top-k rule |
|---|---|---|---|
| ~60k nodes | 89.0–89.9 ms | 62.5–62.9 ms | 62.9–64.8 ms |
| ~150k nodes | 237.4–241.3 ms | 162.7–171.7 ms | 164.4–168.9 ms |

First and second writes stayed at 4–6 ms in both builds. Tests in
`crates/core-api/tests/shared_edge_rules.rs`: `a_snapshot_taken_before_the_repair_does_not_say_it_ran`,
`a_snapshot_taken_after_the_repair_says_so_and_reads_the_same`, `a_first_snapshot_says_the_repair_ran`,
`an_open_of_a_marked_snapshot_skips_the_repair` and `injected_damage_withholds_the_mark` (the last
two under `test-hooks`).

## 118. Batch validation is quadratic in the batch size: CLOSED

Found on 2026-10-20 by the first throughput run of `mushroomdb import` (PF-03a), which had been
expected to reach 100k nodes/s and ran at 1.8k. A profile put 6,727 of 6,754 samples in
`MutPreview::note_insert_node` (`crates/core-api/src/db.rs`). A batch is validated against an
overlay of the ops already accepted in it, and inserting a node removed that key's earlier overlay
properties with `BTreeMap::retain`, which visits every entry: N inserts of a few properties each
cost O(N²) key comparisons. The plain `ingest` path (`GraphDb::ingest`, one `write_batch`) had the
same cost and is present in released 0.9.2; nothing but the batch size changed it.

| Rows, 50k batches | before | after |
|---|---|---|
| 100k nodes, `GraphDb::ingest` | 41.0–41.5 s (2.4k n/s) | 0.85–0.96 s (104–118k n/s) |
| 200k nodes, `mushroomdb import`, `--batch-size 10000` | 12.9 s | not re-measured at 10,000; 2.6 s at 50,000 |

**Closed, 0.10.** `Overlay::take_props_of` and `Overlay::take_removed_props_of` find a key's
entries with a range lookup on the ordered `(key, field)` pairs, O(log N) plus the entries that
key has. `note_insert_node`, `note_delete_node` and the rename migration (`note_rename_node`) use
them; what is removed and moved is the same set. One part is not changed: `note_delete_node` and
`note_rename_node` still scan the batch's overlay *edges* (keyed by type, source, destination), so
a batch that both inserts very many edges and deletes or renames very many nodes keeps a cost
proportional to the two. Tests in `crates/core-api/tests/batch_vs_commits.rs`:
`random_batches_with_key_reuse_agree_with_separate_commits` (300 randomized batches over five keys
with insert, set, remove, delete, rename and Replace/Skip upserts of one key beside a plain and a
via-hop rule, compared with the same ops as separate commits: live, after a reopen, and read back
at the last commit through `open_at`; at least 100 must be accepted so the overlay is reached) and
`insert_set_delete_insert_of_one_key_agrees`. The independent review of the change also compared
2,500 randomized batches across 1,773 reopened, snapshotted and `open_at` states against base,
byte-identical.

## 119. A snapshot of a store with no commits fails: CLOSED

Found on 2026-10-20 by the review of PF-03a: a header-only CSV imported nothing and then failed
with "No such file or directory", and `mushroomdb snapshot <fresh-dir>` failed the same way. A
store that has never committed has no `wal.bin`. `snapshot_with` wrote `snapshot.bin` and
`snapshot.intent`, then, with `archive_wal` set, took the "archive the WAL" branch because no
archive existed yet (the branch that skips an empty WAL requires one) and renamed the missing
file. The intent stayed behind.

**Closed, 0.10.** A WAL with no bytes has nothing to archive whether or not an archive exists;
the replacement WAL is written and nothing is renamed. `mushroomdb import` also skips the snapshot
when it committed nothing. Tests in `crates/core-api/tests/snapshot_empty_store.rs`
(`a_snapshot_of_a_store_with_no_commits_succeeds_and_leaves_no_intent` in all three WAL modes,
`a_snapshot_of_a_store_with_only_a_declaration_keeps_the_declaration`,
`the_first_archive_after_an_empty_snapshot_still_holds_the_history`) and
`csv_import_header_only_files_import_nothing_and_leave_no_intent` in `crates/cli/tests/csv_import.rs`.

## 120. CSV import refuses relationship property columns: CLOSED in 0.10.5

`mushroomdb import` (PF-03a) takes `:START_ID`, `:END_ID` and `:TYPE` from a relationships file
and nothing else: the engine's edges carry no user properties, so a property column has nowhere to
go. The import refuses such a header with the column named, at file line 1, instead of loading the
edges and dropping the values. Supporting the columns needs edge properties in the engine's write
path and WAL, which is a format change.

**Was DEFERRED to 0.11.**

**Update (0.10, QL-RP).** The engine half is done: edges carry user properties
in the write path and the WAL. Cypher writes them (`CREATE (a)-[:T {k: v}]->(b)`,
`MERGE` with a relationship map, `SET r.p`, `SET r += …`, `SET r = …`,
`REMOVE r.p`) as `BatchOp::SetEdgeProp` / `BatchOp::RemoveEdgeProp`, logged as the
V11 records `SetEdgePropId` (28) and `RemoveEdgePropId` (29) and stored where a
rule's weights already were (the edge-property overlay, snapshot section 5). What
remains for 0.11 is the import mapping property columns onto those ops, and the
JSONL export carrying them.

**CLOSED in 0.10.5.** `import_rels` reads property columns on a relationships file with the
nodes file's `name:type` conventions and writes them with `BatchBuilder::set_edge_prop` in the same
batch as the edge; an empty cell sets nothing, and a column the engine refuses as an edge property
(`count`) is refused at file line 1, naming it. The JSONL export writes a `"props"` object on an
edge that has user properties and the CSV export writes typed columns; both read back. `ExportEdge`
is unchanged: the exporters read the properties through a new `ExportSource::for_each_edge_with_props`.
Evidence: the relationship-property tests in `crates/cli/tests/csv_import.rs` and
`crates/cli/tests/export_round_trip.rs`.

## 121. A reload can mix two snapshots' state under the newer identities: CLOSED

Found on 2026-10-20 by the second re-review of the 0.10 backup worker (HO-07). Present in
released 0.9.x.

`load_from_disk` reads `snapshot.bin` first and replays `wal.bin` after it, but it records
`snapshot_ident` only after the replay. Suppose another process completes both renames of a
WAL-replacing snapshot (new `snapshot.bin`, then the baseline `wal.bin`) between those two points.
The handle then holds the old snapshot's state plus the new baseline WAL, recorded under the new
snapshot's identity. No later staleness check or refresh sees a difference, so the handle stays
mixed until the next snapshot changes the identity again.

The WAL-file identity that HO-07 added to `refresh` does not close this, because that identity is
also taken after the rename. The fix is to take the snapshot's identity from the file actually
read, before reading it, and to re-check it after the replay, reloading when it moved. That is an
engine follow-up, outside the backup unit that found it. 0.10 shipped without it.

**Closed, 0.10.2.** `load_from_disk` now captures `snapshot_ident` before any read and rechecks
it after the WAL replay (both via `fs.snapshot_ident()`). A mismatch resets in-memory state and
retries (up to three attempts) using the same `reset_for_reload` path that `refresh` uses. The
bound fails closed: all attempts exhausted returns an `Io` error, not mixed state. Known limit: a
store under continuous snapshot pressure (large store, aggressive snapshot schedule) can exhaust
all attempts; a long-lived handle that hits this via `refresh` is then degraded until reopened.
The fix costs two extra metadata calls (no file reads) per `load_from_disk` invocation; the open
performance gate passes. On non-Unix platforms `snapshot_ident` uses `(len, mtime_nanos)` rather
than an inode, so an equal-length replacement within a mtime quantum would go undetected, the same
limitation as the existing staleness check; this does not worsen row 122. Tests in
`crates/core-api/tests/snapshot.rs`:
`a_snapshot_replaced_during_load_is_detected_and_reloaded`: an `InterceptWalIdent` Fs wrapper
fires on the first `wal_ident()` call, replacing both files via atomic rename; asserts both nodes
visible after open and `refresh()` returns 0 new frames.
`a_snapshot_replaced_on_every_load_attempt_returns_an_error`: the hook fires on every
`wal_ident()` call, exhausting all three attempts; asserts the `Io` error on open and that a fresh
open then reads the correct (latest) state.
`a_snapshot_replaced_on_every_reload_attempt_degrades_the_handle`: same exhaustion through
`refresh`; asserts the handle is degraded and a fresh open then reads the correct state.

## 122. On non-Unix platforms an equal-length WAL replacement followed by a write leaves a store that does not open: CLOSED (Windows); gap remains on other non-Unix platforms

Found on 2026-10-20 by the fourth re-review of the 0.10 backup worker (HO-07). Present in
released 0.9.x. Affects Windows and other non-Unix platforms only. Windows x86_64 is a supported
binary.

Before every append on a cross-process write scope, `enter_write_scope` calls
`refresh_checking(true)`. That compares the WAL file's identity with the one this handle's cursor
describes. On Unix the identity is the inode. Elsewhere `file_ident` returns `None`, so the
comparison is `None` against `None` and never fires. Suppose another process, or anything outside
mushroomdb, replaces `wal.bin` with a different file of exactly this handle's cursor length while
the snapshot stays the same. Then neither the length check nor the snapshot identity can see the
change. The handle's next write appends frames encoded against its own interner and id state onto
the new file, and a fresh open then fails with `Corrupt` (for example "wal intern assigned 1 for
"A", record wanted 0").

**Severity: Medium.** The trigger is narrow. It takes an external WAL replacement, or the
row-121 reload race in a peer's snapshot window, followed by peer writes that stop exactly at the
old cursor length. But the consequence is a store that cannot be opened, not a stale read. Frames
in agent-memory stores are often the same size, so an exact length match is plausible.

**Closed, 0.10.3 (Windows).** `crates/core-storage/src/fs.rs` gains `len_and_ident(path)`,
which `RealFs::wal_ident` and `RealFs::wal_len_and_ident` now read. On Unix it is the same single
`stat` as before (length and inode), so a commit's cost there is unchanged. On Windows it opens
the file and reads the file index (`nFileIndexHigh`/`nFileIndexLow`) from
`GetFileInformationByHandle`, declared by hand against kernel32 (no new crate dependency). File
creation time is not used: Windows name tunneling carries it across a delete or rename-over. On
ReFS the 64-bit index is a truncation of a 128-bit id; that does not matter for a check that
compares one file with its replacement. `file_ident(&Metadata)` keeps its signature and still
answers `None` off Unix. `crates/backup/src/disk.rs` carries a mirror of the same look, since the
backup crate does not depend on the storage crate. The `cfg!(unix)` gate in `db.rs` for the
first-append identity is widened to Windows. Other non-Unix platforms (e.g. wasm) still have no
identity.

Tests in `crates/core-api/tests/durable_wal.rs`, previously `#[cfg(unix)]`, now
`#[cfg(any(unix, windows))]`:
`a_write_after_an_equal_length_wal_replacement_leaves_an_openable_store` (the row's case),
`a_write_after_a_longer_wal_replacement_leaves_an_openable_store`,
`the_first_append_learns_which_wal_file_it_created`, and
`a_replaced_wal_file_reloads_even_when_it_is_longer`. Unit test in `crates/core-storage/src/fs.rs`:
`len_and_ident_is_stable_and_distinct` (absent file, two files, a same-length rename over the
name). The suite does not otherwise run on Windows, so `ci.yml`'s `more-targets` Windows entry
runs these five by exact name and fails if any name matches no test.

## 123. An equality index over a view property goes stale: CLOSED

Found on 2026-10-20 while implementing 0.10 TY-8. A view writes its property inside `apply`
(`crates/core-rules/src/views.rs`), which does not pass the property index, so the postings for
`(view label, view_prop)` keep the value the node had when the index last saw it. Probe: a Degree
view `deg` on `User`, `enable_index("User", "deg")`, two users and one `KNOWS` edge; `MATCH (n:User)
WHERE n.deg = 1` returns 0 rows live and 1 after a reopen, when `rebuild_all` reads the columns. A
reopened store and a never-closed one disagree. TY-5 refuses a unique constraint over a view
property and TY-8 refuses a range index over one, both ways; `enable_index` still accepted one, and
a store that already had such an index kept it.

**Closed, 0.10 (TY-5b).** Refused both ways, as TY-5 and TY-8 do: `enable_index` fails with
`property '<f>' on label '<L>' is owned by view '<v>'; an equality index cannot cover it`, and
`create_view` fails with `property '<f>' on label '<L>' is covered by an equality index; a view
cannot own it`, each before the WAL write. Maintaining the index from the view write path was the
larger change: views write inside `apply` on every edge, property and node path, and each of those
would have to carry the index. A store written before the refusal that holds both still opens:
after replay `drop_indexes_over_view_properties` (`crates/core-api/src/db.rs`) forgets the equality
declaration for that pair, so a query on it scans and answers as it does after a reopen, and the
next snapshot no longer re-emits the declaration. Tests: `an_equality_index_cannot_cover_a_view_property`
and `a_store_with_an_index_over_a_view_property_opens_and_answers_correctly`
(`crates/core-api/tests/range_index.rs`, default build).

## 124. The reader reads a weighted rule's recent scores as null: CLOSED

Found on 2026-10-20 by TX-5, when moving full-token `POST /query` onto the lock-free reader made
`crates/server/tests/e2e.rs::end_to_end_demo_http_watch_mcp` read `r.score` as `null`. The defect
is older: in 0.9.x a role-bound token's `/query` already ran on `ReaderSnapshot`, as does any
caller of the public `SharedDb::reader()`.

A rule with a `weight_prop` writes each derived edge's score into `EdgeProps` itself, and refreshes
it in place when an endpoint changes, with no WAL record of its own. `CommitDelta` carried the
commit's records, its derived inserts and retractions and its view values, but no edge
properties, so a snapshot's effective state held the score only once a fold had copied it. Every
score written since the last fold read as `null`.

**Closed, 0.10 (TX-5).** `EdgeProps` journals every key `set` or `remove_edge` writes
(in memory, `#[serde(skip)]`; the format is unchanged). The writer drains the journal once per
commit into `CommitDelta.edge_props` as exact overlay entries (properties and tombstone), the
reader restores them after the commit's records and derived edges, and a fold clears the journal.
Tests: `writes_are_journalled_and_an_entry_restores_exactly` in
`crates/core-storage/src/edge_props.rs`; the `FITS … r.score` cases of `read_parity_tests` in
`crates/server/src/http.rs` (full-token and role-token paths, against `GraphDb::query_masked`);
the weighted-rule steps of `every_snapshot_matches_the_live_handle_and_keeps_its_own_answer` in
`crates/core-api/tests/reader_shared_effective.rs`; and
`each_kind_of_write_is_read_by_the_next_request` in `crates/server/tests/concurrent_reads.rs`.
Disabling the restore fails the parity case in three store states and the chain test.

## 125. The equality index treated `Int` 2 and `Float` 2.0 as different: CLOSED

Found on 2026-10-20 by the review of 0.10 TY-8. `PropertyIndex::lookup` probed the one
`ValueKey` of the operand, and keys are by variant, so `MATCH (n:L {v: 2})` on an indexed pair
found the `Int` 2 only, where the scan's `values_equal` (numeric across `Int` and `Float`) also
finds the `Float` 2.0; `0` likewise missed `-0.0`. Declaring an index changed the answer. The
defect predates 0.10; TY-8 made it reachable through range indexes, which also answer equality.

**Closed, 0.10 (TY-8).** `UnifiedIndex::lookup` (`crates/core-storage/src/range_index.rs`) answers
as `values_equal` does: an `Int` also probes its `Float` value, a `Float` probes the `Int`s whose
conversion equals it (one below 2^53, a run of neighbours above), the two zeros find each other, and
`NaN` finds nothing. An operand without an index key (list, map, duration) is answered by a scan
(`GraphView::nodes_with_prop`, `crates/core-query/src/view.rs`). Tests: `an_equality_index_finds_int_and_float_alike`
(`crates/core-api/tests/range_index.rs`, default build), `equality_is_numeric_as_the_scan_is`
(unit), and the randomized `the_index_answers_every_comparison_exactly_as_the_scan`
(`crates/core-query/tests/index_matches_scan.rs`), which compares the index with `eval_cmp` over a
scan.

## 126. The first write after a fold copies store structures under the write lock: CLOSED

Found on 2026-10-21 by the review of TX-1b (the incremental reader and transaction overlay). After a
fold, the write path's copy-on-write clones structures the new base shares, among them the property
index and the column store, so the first commit after each fold takes time proportional to the store
while it holds the write lock. It happens once per fold, not once per commit, and the same fold and
copy exist in released 0.9.2; TX-1b made it smaller by no longer sharing the full-text index. TX-5's
fix round 3 measures it at 100k and 1M nodes.

**DEFERRED to TX-7 (0.10).** TX-7 owns the read and write latency gates; the fix is structural sharing
or a patch of the structures the commit touches, so the copy no longer scales with the store.

**Closed, 0.10 (TX-7).** The shared structures are now copy-on-write in pieces (new module
`crates/core-storage/src/cow.rs`), so a clone shares them and a write copies only the pieces it lands in:

- `ColumnStore`: each column behind its own `Arc`; every typed column, presence bitmap and adapter a
  `CowVec` (chunks of 128); a mixed column a `CowMap`; the string intern keeps its strings once, in a
  `CowVec`, and finds them through a `HashIndex` of hashes in 1,024 shards; prop tombstones a `CowMap`.
- `UnifiedIndex` (the equality and range index): postings, reverse map and offsets are `CowMap`s, a
  persistent B+tree of `Arc`ed nodes of at most 32 entries; a posting is an `IdSet`, inline for one id.
- `IdMap`: keys in a `CowVec`, found through a `HashIndex`; tombstones a `CowMap`. Its serialized form is
  unchanged.

- The interner, topology overlay and edge properties: the write path handed the rule engine `&mut`
  to them through `Arc::make_mut`, so every commit that ran the engine (every property write) copied all
  three after a fold, though most derive nothing. `GraphMut` now holds them as `CowMut`, which copies
  a shared `Arc` only on the engine's first write (fix round 1). Pinned by
  `db::tests::a_write_that_derives_nothing_copies_no_topology`.

The fold still takes `Arc` clones; the first commit after it copies a path of nodes or a chunk per
structure it writes. TX-5's published snapshots and TX-1b's layer read the fold's clones, which no write
reaches; `crates/core-api/tests/fold_copy_on_write.rs` pins that (reader snapshots held across 900
writes and ~14 folds keep their answers; live, reopened, `open_at`, snapshotting and not all agree).

Measured with `crates/server/examples/fold_costs.rs` (`CLOCK=cpu PASSES=2 BULKS=40`: writer-thread CPU
time, fsync off, `memory_defaults()` store, `name` full-text and equality indexed; the 40 bulk batches
grow the stores to 500k and 1.4M nodes), median of 5 interleaved runs, load 5.3–14.8 (provisional):

| First commit after a fold | v0.9.2 | TX-7 base | TX-7 |
|---|---|---|---|
| `name`, 500k nodes | 164.5 ms | 151.1 ms | 0.46 ms |
| `name`, 1.4M nodes | 426.9 ms | 465.0 ms | 0.42 ms |
| `score` (plain), 500k nodes | 33.3 ms | 41.2 ms | 0.27 ms |
| `score` (plain), 1.4M nodes | 104.2 ms | 140.2 ms | 0.31 ms |
| `score` (plain), 1M nodes and 2M edges, no snapshot (fix round 1, load 6.2–14.7) | 176.9 ms | 236.6 ms | 0.39 ms |

The 10k-row bulk commit's worst case falls from 738 ms to 104 ms at 1M nodes; what remains was not
profiled, and is expected to be the pieces such a batch copies the first time it touches them after a
fold (the dense label vector is still copied whole, and a write that derives or inserts an edge
copies the topology overlay whole: row 137). Its median rises from 51 ms to
77 ms against the TX-7 base (0.42× v0.9.2), and its mean from 71 to 77 ms: the trees cost more per insert
than the flat maps did. See the TX-7 report.


## 127. `serve` on an unwritable data directory reported `store is busy: write lock held`: CLOSED by HO-12b

Found on 2026-10-21 while writing the volume-ownership recipe for the deploy templates (HO-12).
Present in released 0.9.x. The image runs as uid 65532 and Fly and Render mount a new volume
root-owned, so the server could not create `LOCK` in `/data`.

`SharedDb::write()` called `poll_cross_process_lock(..).unwrap_or(false)`. The permission error from
opening `LOCK` became "lock not acquired", the first mutation answered `GraphError::Busy`, and
`serve` printed `store is busy: write lock held by another process`. The group-commit drain thread
treated the same error as a degraded handle. Nothing held a lock.

**Severity: Medium.** No data is at risk, but the message names the wrong cause and the fix is
unguessable from it.

**Fix (HO-12b):** `GraphError::Unwritable { path, detail, read_only_filesystem }` names the path,
the effective uid, the directory's owner and mode, and what to change; `Busy` is kept for a lock
another process holds. Tests: `crates/core-api/tests/unwritable_dir.rs`,
`crates/cli/tests/serve_unwritable.rs`.

## 128. `SET n.id` changes the `id` property without renaming the node key: CLOSED

Found on 2026-10-21 in the QL-06 review. Present in released 0.9.x.

`CREATE (n:L {id: 'alice'})` stores `id` as an ordinary property equal to the node's key. A
Cypher `MATCH … SET n.id = 'mallory'` was a plain `SetProp` with no special case, so the property
changed and the key did not: the node stayed reachable as `alice` while `id` said `mallory`, and
`REMOVE n.id` deleted the property outright. The same held for `set_prop`, a batch, CAS, an
upsert, ingest and the HTTP and Python property calls. `rename_node` moves a stored `id` with the
key only while the two are equal, so after a divergence it stopped doing so.

**Severity: Low.** Reads of `n.id` fall back to the key only when no `id` is stored, so the
divergence is visible to queries that filter or return `n.id`.

**Fix (QL-06):** a write may not break the `id == key` correspondence of a node that has it. The
engine enforces this at its write choke points, so every API gets it. In `rewrite_wal_dense_inner`
a `SetProp` of `id` to anything but the node's key is a `QueryError` ("cannot change the key
property `id` of node K; renaming a node is rename_node") when the node's `id` currently equals its
key, judged against the frame's own earlier writes; in `prepare_remove_prop` a removal of `id` from
such a node is refused ("cannot REMOVE the key property `id`; renaming a node is rename_node").
Writing the node's own key is accepted. A node whose `id` differs from its key, or that has none
(for example a store ingested with `key_field = "sku"` and an unrelated `id` column), is not
covered: `id` is an ordinary property there, and insert and ingest store whatever `id` a row
carries. An upsert with `on_conflict="replace"` keeps a stored `id` that equals the key when the
supplied props omit it. WAL replay is never checked, so a store that already holds a diverged `id`
opens unchanged, and `SET n.id = <its key>` makes the node a protected one. Rename's own `id`
move is a `SetProp` to the new key and passes. Tests: `crates/core-api/tests/key_property.rs`,
`set_and_remove_of_the_key_property_are_refused_like_the_map_form`,
`a_node_keyed_on_another_field_treats_id_as_an_ordinary_property` and
`key_property_refusals_hold_inside_a_transaction_too` in `crates/core-api/tests/cypher_set_map.rs`,
`http_prop_routes_refuse_an_id_that_is_not_the_key` in `crates/server/tests/http.rs`, and
`bindings/python/tests/test_key_property.py`.

## 129. A plain `MATCH … SET` reads pre-statement values, so updates are lost: CLOSED

Found on 2026-10-21 in the QL-09b review. Present in released 0.9.x.

`exec_match_set` projects every SET value as a column of the MATCH read, then writes the columns.
The read runs once, over the state before the statement, so a value that reads a node property
sees the stored value, never what an earlier item or an earlier row of the same statement set.
Two shapes lose an update, silently:

- **Across rows.** A node bound by several rows is incremented once, not once per row.
- **Within a row.** An item that reads a property an earlier item set reads the old value.

Evidence, one probe run on the v0.9.2 tag (`d8637eb`) and on QL-09 (`6d2f2fe`), with a node
`(:C {id: 'c', count: 0, v: 1})` and two `(:D)` nodes:

| Statement | v0.9.2 | 6d2f2fe | openCypher |
|---|---|---|---|
| `MATCH (n:C {id: 'c'}), (m:D) SET n.count = n.count + 1` | `count = 1` | `count = 1` | `count = 2` |
| `MATCH (n:C {id: 'c'}) SET n.v = 10, n.w = n.v + 0` | `w = 1` | `w = 1` | `w = 10` |
| `MATCH (n:C {id: 'c'}), (m:D) SET n += {count: n.count + 10}` | not parseable (`+=` is new in 0.10) | `count = 11` (from 1) | `count = 22` (from 2) |

**Severity: Medium.** The statement succeeds and writes a wrong value. A second `SET` clause in a
plain MATCH statement is a parse error and a bare `SET n.w = n.v` a named error, so only the
forms above are silent.

**Fix (QL-09b, fix round 1):** a SET value that reads the property of a matched node is
evaluated as its row is written, against an overlay of the statement's own writes and then the
store (`row_eval.rs`: `uw_eval`, `Overlay`), through the executor's own evaluator. This covers
`SET n.f = expr` and `SET n += {…}` / `SET n = {…}`. A statement that binds each node once, and
a value that reads no node, keep the column path and are unchanged. A value that reads both a
node and a relationship variable also keeps the column path. Tests:
`a_plain_match_set_reads_the_writes_of_an_earlier_row_for_the_same_node`,
`a_plain_match_set_item_reads_what_an_earlier_item_set` and
`a_plain_match_set_counter_reads_per_row` in `crates/core-api/tests/ql_09b.rs`.

## 130. A batch that creates edges and deletes nodes commits superlinearly: CLOSED

Found on 2026-10-21 while timing QL-09b (clauses after UNWIND). A statement that creates nodes and edges and also
deletes nodes in the same batch spent 711 of 815 ms in `commit_batch` at 20k rows, growing faster than the row count;
batches that only create, or only delete, stay linear. The likely cause is the delete path scanning the batch's
pending edges per deleted node (the same shape PF-03a removed from batch validation, row 118).

**DEFERRED to TX-7 (0.10).** TX-7 owns the write latency gates; the fix is to index pending edges by endpoint in the
commit path as PF-03a did in validation.

**Closed, 0.10 (TX-7).** The cause was as guessed: `MutPreview::note_delete_node` filtered the batch's added and
deleted edges with `retain` for every deleted node, and `note_rename_node` rebuilt both sets for every rename. Both sets
are now `EdgeKeys` (`crates/core-api/src/db.rs`), which also index each edge by its endpoints, so a delete or rename
finds the edges at its node in O(log N + edges at the node). Same edges removed and moved as before.
Tests: `db::tests::a_batch_node_delete_visits_only_the_batch_edges_at_that_node` (200 deletes beside 200 batch edges
visit 1 entry; the old walk visited 20,300) and `random_edge_batches_with_deletes_and_renames_agree_with_separate_commits`
in `crates/core-api/tests/batch_vs_commits.rs` (300 edge-heavy batches against separate commits, live, reopened and
`open_at`). Timed by `bench_create_edges_and_delete_batch_is_linear` (release, `--ignored`; median of 5 per size,
3 interleaved runs, load 8.1–8.4, provisional):

| One batch: N node pairs, N edges, N deletes | before | after |
|---|---|---|
| 5k rows | 64–95 ms | 47–54 ms |
| 20k rows | 586–666 ms | 179–201 ms |
| 20k / 5k | 6.6–9.4× | 3.4–4.3× |

## 131. DISTINCT and grouping keys treated every list and map as one value: CLOSED

Found on 2026-10-21 while building QL-07 (named paths, which render as maps). Present in released 0.9.x.

`group_key_normalize` converts a value to the `ValueKey` that `RETURN DISTINCT`, `count(DISTINCT …)`,
`GROUP BY`-style grouping and `UNION` dedup hash on. It numeric-unified `Int` and `Float` and handed every
other value to `ValueKey::from_value`, which has no key for a list, map or duration and returns `None`: the same
`None` a null gets. So every list in a column shared the null group, and so did every map.

Evidence, one probe on the v0.9.2 tag (`d8637eb`) and on `v0.10/bundle-7` (`5268618`), 100 000 nodes
`(:P {tags: [i % 1000, 'x']})`:

| Statement | v0.9.2 | bundle-7 | openCypher |
|---|---|---|---|
| `MATCH (n:P) RETURN DISTINCT n.tags` | 1 row | 1 row | 1000 rows |
| `MATCH (n:P) RETURN n.tags, count(*) AS c` | 1 row | 1 row | 1000 rows |
| `UNWIND [[1],[2],[1]] AS x RETURN DISTINCT x` | not probed | 1 row | 2 rows |

**Severity: Medium.** The statement succeeds and returns too few rows, with the counts of the merged groups.

**Closed by QL-07 (0.10).** The key of a list or map is a canonical byte string built recursively with the
scan's equality (`values_equal`): `Int` and `Float` meet when the `Float` holds the `Int` exactly, the two zeros
meet, an `Int` past 2^53 keeps an exact key, a `DateTime` is its UTC instant, and a null is equal to a null (grouping
treats nulls as one group). The same number rule now applies to a number used directly as a key, which merged `0`
with `-0.0` never and `Int`s past 2^53 always: `[0, -0.0]` is one row, `[2^53, 2^53 + 1]` two. Tests:
`nested_keys_follow_the_scans_equality`, `top_level_keys_agree_with_nested_ones`,
`distinct_and_grouping_tell_lists_and_maps_apart` (`crates/core-query/src/cypher/tests/ql_07.rs`).

Residual: the scan's `=` is not transitive across `Int` and `Float` past 2^53 (`Int(2^53 + 1) = Float(2^53)` is
true while `Int(2^53 + 1) = Int(2^53)` is false), so no single key can match it in every case; the key follows the
exact-representable rule above.

## 132. A variable-length hop ignored its destination's label and properties: CLOSED

Found on 2026-10-21 by QL-07 (named paths): `MATCH (a)-[:KNOWS*1..2]->(b:Person {id: 'dee'})` returned paths ending
anywhere. The planner built `VarExpand` with no destination filter (its comment said so), and the planner kept
variable-length hops left to right for that reason, so only the start node's filter was safe.

Confirmed on v0.9.2 (`d8637eb`), built in a scratch worktree, over `a -> b (Person, active) -> c (Person, inactive) ->
d (Robot, active)`:

```text
MATCH (a {id: 'a'})-[*1..3]->(b:Person {active: true}) RETURN b ORDER BY b   => b, c, d
MATCH (a {id: 'a'})-[*1..3]->(b:Person) RETURN b ORDER BY b                  => b, c, d
MATCH (a {id: 'a'})-[*1..3]->(b {active: true}) RETURN b ORDER BY b          => b, c, d
MATCH (a {id: 'a'})-[*1..3]->(b) RETURN b ORDER BY b                         => b, c, d
```

The correct answers are `b`; `b, c`; `b, d`; `b, c, d`.

The same v0.9.2 build refused every `OPTIONAL MATCH` with a variable-length hop, whether or not it matched and with or
without a path name, where the answer is the matching rows or one row with the optional variables null:

```text
MATCH (a {id: 'a'}) OPTIONAL MATCH (a)-[*1..3]->(b) RETURN a, b
  => query error: execute: unsupported op inside OPTIONAL MATCH inner plan: VarExpand { .. }
MATCH (a {id: 'd'}) OPTIONAL MATCH (a)-[:R*1..3]->(b:Person) RETURN a, b
  => query error: execute: unsupported op inside OPTIONAL MATCH inner plan: VarExpand { .. }
```

The planner accepted the clause; the executor that runs an `OPTIONAL MATCH` body had no `VarExpand` arm. It is recorded
here rather than in its own row because the fix is in the same op.

Writes were affected too: `MATCH … SET` and `MATCH … DETACH DELETE` run the same plan. Confirmed on v0.9.2 by QL-RU,
over the graph of `crates/core-api/tests/ql_vl.rs` (`a -> b (Person, active) -> c (Person, inactive) -> d (Robot) ->
e`, `a -> f (Person)`, `e -LIVES-> g`):

```text
MATCH (a {id: 'a'})-[*1..3]->(b:Robot) SET b.hit = true
MATCH (n) WHERE n.hit = true RETURN n ORDER BY n                          => b, c, d, f   (correct: d)
MATCH (a {id: 'a'})-[*1..3]->(b:Person {active: false}) DETACH DELETE b
MATCH (n) RETURN n ORDER BY n                                             => a, e, g      (correct: a, b, d, e, f, g)
```

The DETACH DELETE removed every reachable node instead of the one inactive `Person`: data loss.
`a_write_lands_only_on_the_filtered_destination` in `crates/core-api/tests/ql_vl.rs` pins both (added by QL-RU).

**CLOSED by QL-VL (0.10).** `VarExpand` carries the destination's label and inline properties and checks them on the
node each walk ends at, never on the nodes it passes through. A `shortestPath` destination's label and properties are
rechecked on the bound node before the search. `OPTIONAL MATCH` with a variable-length hop runs: it returns the
matching rows, or one row with the optional variables null when nothing matches, with and without a path name. Tests: `crates/core-query/src/cypher/tests/ql_vl.rs`
(every hop form, incoming and undirected, mid-pattern, two variable-length hops in a row, `OPTIONAL MATCH`, named path,
relationship-list variable, parameters, aggregates, a bound destination, `shortestPath`, index against scan, and a
randomized differential over 150 graphs against a brute-force walk) and `crates/core-api/tests/ql_vl.rs` (live, WAL
replay, snapshotted, reopened, indexed, many commits).

## 133. WHERE evaluated NOT two-valued: `NOT (null)` kept the row: CLOSED

Found on 2026-10-21 in QL-BX, which made predicates values and so put a three-valued projection
beside the WHERE evaluator. Present in released 0.9.x.

`eval_expr` read a comparison with a null side as `false` and then applied `NOT`, `AND` and `OR`
to booleans. openCypher evaluates the predicate three-valued and keeps a row only when it is true,
so `NOT (null)` is null and drops the row. `AND` and `OR` gave the same answer both ways; only a
`NOT` over a null (directly, or through an `AND` / `OR` whose result was null) differed, and it
always kept rows openCypher drops.

Evidence, one probe run on the v0.9.2 tag (`d8637eb`, built in a scratch worktree that was then
removed) and on QL-BX, with `(:P {id: 'a', x: 1})`, `(:P {id: 'b', x: 2})` and `(:P {id: 'c'})`,
each as `MATCH (n:P) WHERE … RETURN n.key`:

| WHERE | v0.9.2 | QL-BX | openCypher |
|---|---|---|---|
| `NOT n.x = 1` | `b`, `c` | `b` | `b` |
| `NOT n.missing = 1` | `a`, `b`, `c` | none | none |
| `NOT (n.x = 1 AND n.missing = 2)` | `a`, `b`, `c` | `b` | `b` |
| `NOT (n.missing = 1 OR false)` | `a`, `b`, `c` | none | none |
| `NOT n.x IN [1]` | `b`, `c` | `b` | `b` |

**Severity: Medium.** The query succeeds and returns extra rows. Every `MATCH … WHERE NOT …` over a
property some nodes lack is affected, and so is a write statement's `WHERE` (`MATCH … WHERE NOT …
SET` wrote nodes it should not have).

**Fix (QL-BX, ruling round):** `eval_expr` is now `eval_predicate(..) == Some(true)`
(`crates/core-query/src/cypher/predicate.rs`), the one three-valued evaluator a projection uses.
Every filter path goes through it: the staged filter, the pull path with its fused scan+filter
under a `LIMIT`, aggregate streaming, `OPTIONAL MATCH … WHERE`, `CASE WHEN`, a comprehension's
`WHERE`, and the write-statement `RETURN`'s `CASE WHEN`. Index lookups only take top-level
`AND` equalities, which the change does not affect. `IN` still reads its elements lazily, as the old
path did, so an element it does not need cannot raise an error. Tests:
`where_is_three_valued_under_not_and_and_or` (staged, `LIMIT` and indexed views agree),
`case_when_and_a_comprehension_filter_are_three_valued_too`,
`where_keeps_exactly_the_rows_a_projection_calls_true` and the proptest
`where_keeps_the_rows_where_the_projection_is_true` in
`crates/core-query/src/cypher/tests/ql_bx.rs`, and `a_write_where_drops_a_row_whose_not_is_null` in
`crates/core-api/tests/cypher_bool_exprs.rs`.

## 134. Relationship uniqueness did not span a MATCH clause: CLOSED

Found on 2026-10-21 by the QL-VL review's external differential: 4,673 of 30,000 random mid-pattern cases differed
from openCypher. openCypher binds no relationship twice within one MATCH clause, across all its hops and all its
comma-separated parts, and separate clauses do not share the rule. The engine had two faults. A variable-length hop
stored only a hop count in the row, so its edges were neither checked against the earlier hops nor visible to the later
ones. A fixed hop checked against every relationship already in the row, so an edge bound by an earlier clause (or by
the `MATCH` before an `OPTIONAL MATCH`) was refused.

Confirmed on v0.9.2 (`d8637eb`), built in a scratch worktree, over the single edge `n3 -X-> n1`:

```text
MATCH (a)<-[r1]-(b)-[r2:X]->(c) RETURN a, b, c                 => []               (correct)
MATCH (a)<-[*1..1]-(b)-[:X]->(c) RETURN a, b, c                => [n1, n3, n1]     (correct: [])
MATCH (a)-[*1]->(b)-[*1]-(c) RETURN a, b, c                    => [n3, n1, n3]     (correct: [])
MATCH (a)-[r]->(b)-[*1]-(c) RETURN a, b, c                     => [n3, n1, n3]     (correct: [])
MATCH (a)-[*1]->(b), (c)-[s]->(d) RETURN a, b, c, d            => [n3, n1, n3, n1] (correct: [])
MATCH (a)-[r]->(b) MATCH (c)-[s]->(d) RETURN a, b, c, d        => []               (correct: [n3, n1, n3, n1])
MATCH (a)-[r]->(b) OPTIONAL MATCH (a)-[s]->(x) RETURN a, b, x  => [n3, n1, null]   (correct: [n3, n1, n1])
MATCH (a)<-[*1..1]-(b)-[:X]->(c) SET c.hit = true              => sets n1          (correct: sets nothing)
```

and over `a -R-> b -R-> c -R-> d`:

```text
MATCH (a {id: 'b'})<-[*1..2]-(x)-[:R]->(y) RETURN x, y         => [a, b]           (correct: [])
MATCH (a {id: 'b'})<-[*1..2]-(x)-[:R]->(y) DETACH DELETE y
MATCH (n) RETURN n ORDER BY n                                  => a, c, d          (correct: a, b, c, d)
```

The DETACH DELETE removed `b`, which no correct match reaches: data loss. Named paths (`p = …`) did not parse on
v0.9.2; on 0.10 before this fix, `MATCH p = (a)<-[*1..1]-(b)-[:X]->(c)` gave `p.length = 2` over one relationship.

**CLOSED by QL-RU (0.10).** The planner gives each MATCH clause one uniqueness scope (`Pattern.continues_match` marks
the second and later comma-separated parts; an `OPTIONAL MATCH` is its own scope). Every `Expand`, `VarExpand` and
`ShortestPath` lists in `distinct_from` the relationship bindings of the earlier hops of its clause, and skips any edge
they hold. A variable-length or shortest-path hop that a later hop of its clause must avoid keeps its walk in the hidden
trail variable QL-07 introduced, so the later hop can read it. Relationships from other clauses are no longer refused, and a relationship variable an earlier clause bound is joined on
(`MATCH (x)-[r]->(y) MATCH (a)-[r]->(b)` gives one row per edge, `a = x`, `b = y`); the base skipped `r`'s own edge and
bound `r` again to every other edge. The check is pruned by type at plan time: a hop lists only the earlier bindings
whose relationship types can overlap its own (an untyped hop overlaps every hop; directions are never pruned), and a
walk keeps its edges only when a later hop of its clause can overlap it, so `[:KNOWS*]->()-[:WORKS_AT]->` costs
nothing. Naming one relationship variable for two hops of one clause is a named error.
Tests: `crates/core-query/src/cypher/tests/ql_ru.rs` (both hop orders, two variable-length hops, comma-separated parts
including a reversed part, separate clauses and `WITH`, `OPTIONAL MATCH`, named paths, relationship-list variables,
undirected self-loops, parameters, `shortestPath`, the aggregate, grouped, `LIMIT` and staged executors, and the plan)
and `crates/core-api/tests/ql_ru.rs` (`MATCH … SET` and `DETACH DELETE` through `query_write` and a transaction; live,
WAL replay, snapshotting, reopened, indexed and many commits; and a randomized differential against a reference matcher
over every hop form, self-loops, comma-separated parts, separate clauses, `OPTIONAL MATCH`, named paths, parameters, an
indexed store and the write path). At 2,500 graphs the differential runs 20,000 read cases and 7,543 writes: the base
gives 1,757 wrong reads and 452 wrong writes, the fix gives none.
## 135. IN flattened list-valued elements: CLOSED

Found on 2026-10-21 in the QL-BX review, by an independent openCypher evaluator run over the
610 corpus queries QL-BX changed (6 of them came out wrong because of this). Present in released
0.9.x.

The parser read `x IN [a, b]` as a `Vec` of operands and `x IN $l` as a one-element `Vec`, so the
two had the same tree, and the evaluator could not tell a list operand from a list element. It
expanded every list-valued element: `x IN [[1, 2], 3]` was `x IN [1, 2, 3]`. openCypher compares
each element whole, so `[1, 2] IN [[1, 2]]` is true, `1 IN [[1]]` is false and `null IN [[]]` is
null.

Evidence, one probe run on the v0.9.2 tag (`d8637eb`, built in a scratch worktree that was then
removed) and on QL-BX, with `(:P {id: 'a', x: 1, tags: [1, 2]})`, `(:P {id: 'b', x: 3, tags: [3]})`
and `$l = $t = [1, 2]`, each as `MATCH (n:P) WHERE … RETURN n.key`:

| WHERE | v0.9.2 | QL-BX | openCypher |
|---|---|---|---|
| `n.x IN [$l]` | `a` | none | none |
| `n.x IN [$l, 3]` | `a`, `b` | `b` | `b` |
| `n.tags IN [$t]` | none | `a` | `a` |
| `n.tags IN [$t, 0]` | none | `a` | `a` |
| `n.x IN $l` | `a` | `a` | `a` |

**Severity: Medium.** The query succeeds and returns wrong rows, too many or too few. Only a written
IN list with a list-valued element is affected; `IN $l` and `IN [1, 2]` were right.

**Fix (QL-BX, fix round 1):** `Expr::In { expr, list }` now holds one `list: Operand`, parsed as an
additive expression (`IN [a, b]`, `IN $l`, `IN [1] + [2]`). A written list with a non-constant
element stays `Operand::ListLit` and is read lazily, element by element, each compared whole
(`predicate::in_list`); a constant list is borrowed. Tests: `in_does_not_flatten_list_valued_elements`
and `in_reads_its_elements_lazily_as_where_always_did` in `crates/core-query/src/cypher/tests/ql_bx.rs`.

## 136. Index declarations can be lost in an archive crash window on non-V11 stores: DEFERRED

Found on 2026-10-22 during TY-12. Present in released 0.9.x.

A history-preserving snapshot (`archive_wal`) writes the snapshot, renames the live WAL to
`wal.<n>.archive`, then writes the minimal baseline WAL that re-declares the store's live declarations
(`crates/core-api/src/db.rs`, the `archive_wal` branch of the snapshot path). Row 22 moved the baseline
write to directly after the rename, so no ordinary I/O error can land between them, and the V10 stamp
recovers the multiplicity opt-in on open. A crash between the two filesystem calls still leaves a store
whose live WAL is gone and whose snapshot does not record its equality index declarations: the store
reopens without them.

**Severity: Low.** It needs a crash in the window between one rename and one atomic write, and the lost
declaration can be made again; no data is lost.

**Closed on V11 stores by TY-12.** A V11 snapshot carries the store's constraints, equality and range
indexes and the multiplicity opt-in in section 18 (`docs/format-stability.md`), so the archived WAL is
not needed to recover them. V9 bytes must stay byte-identical to what 0.9.2 writes, so a V9 or V10
snapshot cannot carry them and those stores keep the window.

**DEFERRED.** The fix for a non-V11 store is a format change, which a store takes by moving to V11.

## 137. The first edge write after a fold copies the topology overlay: DEFERRED to 0.11

Found on 2026-10-22 by the review of TX-7 (ledger row 126). The topology overlay (`Topology`: per edge
type, per node, its adjacency, plus tombstones) is shared with the reader's fold through an `Arc` like the
other store structures, and is not yet copy-on-write in pieces. TX-7's fix round 1 stopped commits that
write no edge from copying it (`GraphMut` holds it as `CowMut`), but the first commit after a fold that
does write an edge copies it whole. On a store with no snapshot the overlay is every edge. Measured
before that fix, as the first plain commit after a fold on a 1M-node store with 2M edges: about 77 ms
(`fold_costs` with `EDGES=2`, writer CPU time, load 8.2, one run), against about 0.3 ms without edges.
On a snapshotted store the overlay holds only what was written since the snapshot.

**DEFERRED to 0.11.** The fix is the same structural sharing as row 126: adjacency lists and tombstone
maps in `cow` containers, so an edge write copies its node's list and the path to it.

## 138. A different or rewound store on a reused backup prefix destroyed its own backup or built a mixed restore point: CLOSED (HO-10)

Found on 2026-10-22 by the HO-08 review. Introduced in 0.10 by HO-07 (continuous backup) and never
released. HO-08 made it automatic: a waiting instance takes over a prefix once its lease expires.

The manifest named no store, manifests were keyed and ordered by `commit_seq` alone, and resume
seeded "already uploaded" archives from `LATEST` by archive number and length. When a store with a
lower commit count (a new volume, a PITR restore, a replaced machine) took over a prefix:

- **Retention deleted its backup.** Its manifest sorted oldest and was dropped as surplus. The
  snapshot and archives only that manifest named went with it. `LATEST` then named a missing
  manifest, and health stayed OK.
- **Manifests were overwritten** when the two stores reached the same `commit_seq`.
- **A mixed restore point verified.** An archive with the same number and length as one in the
  prefix was not uploaded. The new manifest listed the other store's archive, with that archive's
  CRC, so it verified and restored the wrong history.

**Severity: High.** Silent loss of backups, and a restore point that restores another store's data.

**Status: CLOSED (HO-10).** Every restore gives the restored store a new lineage. HO-08 closed takeover by a different store, and a rewound store that holds fewer commits than `LATEST`. HO-09 (`mushroomdb restore --from`) gives every restore it makes a new lineage. HO-10 (restore on boot) does the same, and its store continues the prefix it came from without touching the parent chain.

**Fix so far (HO-08):**

- The first backup of a store gives it a random lineage (`backup.lineage`, carried as a side file).
- Manifest version 2 records the lineage in the manifest and in every file and segment entry.
  `Manifest::from_json` refuses a manifest that mixes lineages.
- Resume refuses the prefix when `LATEST` is another lineage's, when the store has no lineage but
  the prefix has restore points, or when the store holds fewer commits than `LATEST`. On refusal
  the worker uploads nothing, deletes nothing, reports unhealthy with the reason, and releases the
  lease.
- Archives are reused only on a matching number, length and CRC.
- Retention reads only the lineage's manifests and deletes only objects of its generations. It
  never deletes the manifest just written, or `LATEST`'s target.
- Immutable objects are written with `If-None-Match`, and manifests and `LATEST` with `If-Match`,
  so the bucket refuses a stale writer.

Tests: `crates/backup/tests/lineage.rs`, `manifest::tests::a_restore_point_mixing_two_lineages_does_not_parse`.

**Fix so far (HO-09):**

- `mushroomdb restore --from` writes a new random `backup.lineage` into every store it restores:
  the newest restore point, an older generation by `--at <commit>`, and a point in time by
  `--at <timestamp>`. The source's lineage file is checked against its manifest and then replaced.
- So a restored store pointed back at its source prefix is refused as another store's, even after
  it has written more commits than the prefix's newest restore point: it uploads nothing and
  deletes nothing there.
- The other existing restore path, `serve --restore-from <dir>` (`restore_if_empty`, also the
  Python binding's), copies the files `GraphDb::backup_to` writes, which do not include
  `backup.lineage`. A store it restores has no lineage, so the source prefix refuses it too, and
  its first backup to a new prefix mints a new one.

Tests: `crates/backup/tests/restore.rs`
(`every_restore_is_a_new_lineage_that_never_resumes_into_the_source`, on an in-memory and an
on-disk bucket), and `s3_restore_latest_and_a_point_in_time` in `crates/backup/tests/minio.rs`.

**Fix (HO-10):**

- Restore on boot (`MUSHROOMDB_RESTORE_FROM_S3`) writes a new random `backup.lineage` into the store it
  restores, and a `backup.parent` record naming the source lineage, the manifest and its commit count.
- The worker continues the prefix for such a store only while `LATEST` still names exactly that
  manifest of exactly that lineage. If the prefix moved on after the restore, it is refused like any
  other lineage.
- It never reuses the parent's archives, writes only its own generations, does not write a manifest
  key the parent holds (the same commit count), and retention never deletes an object another
  lineage's manifest names. Side files are keyed by content, so the two lineages can share one.
- Tests: `crates/backup/tests/boot.rs`
  (`a_boot_restore_continues_the_prefix_as_a_new_lineage_without_touching_the_parent`: boot-restore,
  write, ship across a truncating snapshot with retention keeping one; every parent object is
  unchanged, and the parent's newest restore point restores the source; `a_prefix_that_moved_on_since_the_boot_restore_is_refused`;
  `only_a_boot_restore_record_continues_the_prefix`), and `restore_on_boot_empty_dir` in
  `crates/cli/tests/serve_backup.rs` (MinIO, through `serve`).

**Remaining (documented in `docs/site/deployment.md`):**

- A copy of a store made outside the restore commands (its directory copied by hand) keeps its
  lineage. If it is older than the prefix's newest restore point and then writes more commits than
  that restore point before backup is enabled, it passes the commit check. Its own restore points
  verify, but the prefix's newer history from the other branch is not removed. Documented in
  `docs/site/deployment.md`.

## 139. A filtered scan with LIMIT missed every node in the snapshot base: CLOSED

Found on 2026-10-22 by TY-10 (range planner), whose no-index differential disagreed with the scan on this shape alone.
`MATCH (n:L) WHERE n.f <op> <literal> RETURN … LIMIT k` with no ORDER BY takes the pull path's fused scan-and-filter:
it resolves the property column once and compares inline. The handle it resolved, `ColumnsView::column`, wrapped the
overlay `ColumnStore`'s column (and, from 0.10, the layer above it) and never the archived base a snapshot leaves
mapped; its doc comment said so and told callers that need the base to use `get()`. The fused path did not. After a
snapshot every value lives in the base until it is written again, so every untouched node read as "no value" and was
dropped, with no error. Every other read (`get()`, the unfused filter, a projection) consults the base, so the same
filter written any other way answered correctly.

Which comparisons were affected: all six. The fused arm fires on any label scan whose next operation is a lone
`Prop <op> Lit` filter on that scan's variable, with SKIP or without. On 0.9.x the planner (`fold_where_equalities`,
`crates/core-query/src/cypher/plan.rs`) lifts a property equality into a lookup only on the **first** scan's variable,
so `MATCH (n:L) WHERE n.f = 3 … LIMIT k` was right, and `MATCH (m:M), (n:L) WHERE n.f = 3 … LIMIT k` and
`MATCH (m:M) MATCH (n:L) WHERE n.f = 3 … LIMIT k` were not. This row said at first, on the 0.9.3 branch, that `=` was
never affected; the 0.9.3 review showed it was, on the released 0.9.2 binary:

| Query on 0.9.2 (`a`, `b` `{val: 3}` and `m:M`, `snapshot`, `c` `{val: 3}`) | Got | Correct |
|---|---|---|
| `MATCH (n:L) WHERE n.val = 3 RETURN n.key AS k LIMIT 10` | a b c | a b c |
| `MATCH (n:L) WHERE n.val <> 9 … LIMIT 10` | c | a b c |
| `MATCH (m:M), (n:L) WHERE n.val = 3 … LIMIT 10` | c | a b c |
| `MATCH (m:M) MATCH (n:L) WHERE n.val = 3 … LIMIT 10` | c | a b c |
| `MATCH (n:L) WHERE n.val <> 9 … SKIP 1 LIMIT 10` | (nothing) | b c |
| `MATCH (m:M), (n:L) WHERE n.val = 3 …` (no LIMIT) | a b c | a b c |

Present since 0.2.0, when the V8 mapped base arrived (`f13187b6`), on every handle that reads a base: the live handle
after `snapshot()`, a reopened store, `SharedDb` readers folded and unfolded, `open_at` / `query_at`, role and
namespace masks, and a transaction. Confirmed on v0.9.2 (`d8637eb`), built in a scratch directory, with
`the_reported_shape_sees_the_snapshot_base`:

```text
insert a {val: 1}, b {val: 2}; snapshot(); insert c {val: 4}
MATCH (n:L) WHERE n.val <> 3 RETURN n.key AS k LIMIT 5   => c        (correct: a, b, c)
```

**CLOSED by QL-FS (0.10).** `ColumnsView::column` returns a `ViewColumn` that reads exactly what `get()` reads, in
the same order: the layer, the overlay, the overlay's tombstones, then the base column, with the field looked up once
per handle. A `Mixed` base column is decoded once per handle (from the `MixedCache` when the view has one).
`ViewColumn::get` now returns a `ValueRef`; the fused loop calls `ViewColumn::test`, which hands the layer's or
overlay's value to the comparison unwrapped.

**CLOSED in 0.9.3** by a hand port (0.9.x has no layer). There `ColumnsView::view_column` returns the `ViewColumn`
(overlay, tombstones, base, sharing `get()`'s base decoder `base_value`), and `ColumnsView::column`, the overlay-only
handle, keeps its 0.9.2 signature so a caller of the published `mushroomdb-storage` still compiles, and is deprecated;
the engine no longer calls it. Read side only: no byte a snapshot or the WAL writes changed. When 0.9.3 was merged into
0.10, 0.10 kept its `column` (not deprecated) and gained `view_column` as the same handle under the 0.9.3 name.

Tests: `crates/core-api/tests/fused_scan_base.rs`: every comparison operator against Int, Float, Str, Bool, List,
Map and null literals (and a second Int), each in four forms (`MATCH (n:L) … LIMIT`, the same with `SKIP 1`,
`MATCH (m:M), (n:L)` and `MATCH (m:M) MATCH (n:L)`); typed and mixed base columns; nodes in the base, in the delta,
overwritten, deleted and with the property removed after the snapshot; a second snapshot; live and reopened handles,
namespace and role masks, `open_at` and `query_at`, `SharedDb` readers unfolded and folded, a transaction; the
`=`-on-a-later-scan and SKIP shapes from the table above (`an_equality_on_a_later_scan_sees_the_snapshot_base`); and a
randomized differential, fused against unfused in all four forms, over 16 seeds of 70 random insert / overwrite /
remove / delete / snapshot / reopen steps, one of them a burst of `FOLD_EVERY_K + 1` writes so a reader folds inside
the walk, through the handle and a reader: and `v8::seam::tests::the_column_handle_reads_what_get_reads` (typed
columns, `Vector` among them, `Mixed`, and a layer). On 0.10 the seven QL-FS tests fail on the QL-FS base commit; the
eighth fails with the base read disabled. On 0.9.3 all eight fail on `1200cdfe` (0.9's copy has no transaction and no
list, map or `null` literal, which 0.9's WHERE does not parse). The review of 0.9.3 ran a wider differential,
3,507,840 comparisons over 64 seeds, with no failure.

Timing, 0.10 (QL-FS), release build, 100k `L` nodes, `WHERE … LIMIT 10` that scans the whole label, median of 51
runs, each binary run five times interleaved: with no snapshot (overlay only) unchanged, Int 0.599 → 0.582 ms and Str
0.921 → 0.919 ms (medians of the five runs); after a snapshot, 0.96 ms (Int) and 3.2 ms (Str) for the correct rows,
where the base answered no rows in 0.18 ms, against 7.1 ms and 12.7 ms for the unfused twin of each.

Timing, 0.9.3, provisional (release build, one macOS machine also running other work, 100k `L` nodes with an Int and
a Str property, median of 21 runs):

| Query | no snapshot, before | no snapshot, after | after a snapshot, before | after a snapshot, after |
|---|---|---|---|---|
| `WHERE n.val <> 3 … LIMIT 1000000` (90,000 rows) | 13.6 ms | 13.3–15.1 ms | 0.10 ms, **0 rows** | 12.1–13.4 ms |

The no-snapshot path did not move beyond run-to-run noise; after a snapshot there is no correct "before" to compare
with.

## 140. A role-token or read-key transaction cannot write: CLOSED in 0.10.4

Found on 2026-10-22 by the review of TX-4. `Transaction` (TX-1) buffers writes as `BatchOp`s and commits
them through the compare-and-set path with no role in it; the role-scoped write path
(`query_write_authz`, `submit_batch_authz`) checks scope and visibility under the write guard and has no
precondition form. TX-4 therefore gives a role token or `read`-tier key a read-only transaction on the
snapshot it began on, with every read going through the role's mask, and answers a write with 403 (the
key's own refusal text for a `read` key, `role-bound token: writes are not permitted inside a
transaction` for a role token, including one whose role carries a write scope). Its commit writes nothing
and returns the snapshot's commit number. Nothing is widened. A Bolt `BEGIN` for such an identity has the
same engine and the same gap. `docs/site/http.md` says so in the Transactions section.

**DEFERRED to 0.11.** The fix is an authz-aware commit: `submit_batch_cas` taking the role, checking the
scope and visibility of each buffered op under the same guard as the preconditions.

**Closed, 0.10.4.** A role token whose role has a write scope gets a transaction that writes (`TxBody::RoleOwned` over HTTP, `RoleOwnedTransaction` over Bolt). Every read in it, from MATCH, MERGE's existence lookup, key checks and RETURN, goes through the role's mask, over the snapshot and the transaction's own writes. Each statement's writes are checked against the scope and namespaces as it runs, and again at commit under the write lock with the preconditions (`submit_batch_cas_authz_with_seq`, the same `write_batch_authz_nosync` check `/query` uses). A `read` key and a role with no write scope keep the read-only transaction. An independent review found two read leaks in the first version (`MERGE … RETURN` and `MATCH … SET … RETURN` over a hidden node); both are closed, with regression tests over HTTP and Bolt in `crates/server/tests/tx_authz_parity.rs` that compare each response with `/query`'s. A delete of a derived edge is still refused only at commit.

## 141. `serve --tls-cert/--tls-key` panicked building the TLS config: two rustls crypto providers compiled, none installed: CLOSED

Found on 2026-10-22 by TX-16 (the Bolt listener, which serves the same certificate) and confirmed
by its review. Introduced in the 0.10 cycle when HO-07 and HO-01 met; never released.

- HO-01 builds the published image with `--features embed-ui,tls` (`Dockerfile`). axum-server's
  `tls-rustls` feature turns on rustls's `aws-lc-rs` provider.
- HO-07 added the backup client: `mushroomdb-backup → object_store → reqwest/hyper-rustls`, which
  turns on rustls's `ring` provider in the CLI's normal dependency graph.
- With both features on, `CryptoProvider::from_crate_features()` is `None`, and nothing in the
  binary installs a provider. `RustlsConfig::from_pem_file` calls `ServerConfig::builder()`, which
  panics ("Could not automatically determine the process-level CryptoProvider", rustls 0.23.43
  `crypto/mod.rs:249`) inside the spawned HTTP task. The image could not serve native TLS.
- CI's `cargo test -p mushroomdb-server --features tls --test tls` stayed green because that test
  installs ring itself, and nothing in CI built the TLS CLI.
- Not in any release: at v0.9.2 ring reaches only the server crate's dev-dependencies
  (`cargo tree --locked -p mushroomdb-cli --features tls -e normal,build -i ring` prints nothing),
  and neither `release.yml` nor the `Dockerfile` built `tls`.

**Severity: High** for 0.10: native TLS, a documented deployment path, failed at start.

**Fix (TX-16):** one helper, `server::load_server_config` (`crates/server/src/tls.rs`, contract C4),
builds the config with `builder_with_provider`: the process's installed provider, else aws-lc-rs.
HTTP (with h2/http1.1 ALPN added) and Bolt both use it. It installs nothing, so the S3 client keeps
its own provider choice. Evidence:
- `crates/server/tests/tls_no_provider.rs`, its own test binary with no provider installed: asserts
  that none is installed, builds the config, and serves `GET /health` over HTTPS. Red on `e18fdfc`,
  where the same steps panic in `from_pem_file`.
- `serve_over_tls_answers_https_and_bolt_over_tls` in `crates/cli/tests/serve_bolt.rs` (feature
  `tls`): the real binary, which installs no provider, serves HTTPS and Bolt over TLS.
- CI (`.github/workflows/ci.yml`) builds the CLI with `--features tls` and runs both, plus the Bolt
  listener's TLS test.

## 142. A key revoked by a `keys.json` reload keeps working on an open Bolt connection: CLOSED

Found on 2026-10-22 when TX-17 documented Bolt's scoped access. Introduced in the 0.10 cycle where HO-04
(`keys.json` with a `SIGHUP` reload) met TX-16 (the Bolt listener); never released.

A Bolt connection authenticates once, at `HELLO`, and keeps the `Identity` it resolved for its whole life.
A `SIGHUP` reload replaces the key set both listeners read, so a new `HELLO` with a removed key is refused,
and HTTP, which resolves the key on every request, refuses it on the next one. A connection that
authenticated before the reload kept running statements with the revoked key until the client closed it.
A change to the role a credential names was not affected: a scoped statement resolves the role's mask
when it runs.

**Fix:** `Connection` now stores the `AuthToken` credentials presented at `HELLO` (not the resolved
`Identity`). At the start of every `RUN`, `BEGIN`, and `COMMIT`, `recheck_key` calls
`authenticator.authenticate` against the current key table. If the key is no longer present the request
fails with `Unauthorized` (`Neo.ClientError.Security.Unauthorized`) and the connection moves to the
`Failed` state (which rolls back an open transaction, as any failed request does). If the key's tier
or role has changed, the behaviour depends on whether a transaction is open: **outside a transaction**
the new identity takes effect silently on the next statement; **inside a transaction** any identity
change is refused with `Forbidden` and the transaction is rolled back so the changed identity's view
is not mixed with the original transaction's snapshot. Static `--token` auth and no-auth (open server)
modes are unaffected: no `auth_token` is stored for them, so `recheck_key` returns immediately. The
per-request cost for key-file connections is one blake3 hash of the token plus one `RwLock` read,
proportional to the key-file size and negligible against the cost of a query.

Decisions:
- **Open explicit transaction when the key is revoked:** the next `RUN` inside the transaction fails
  with `Unauthorized`, which moves the connection to `Failed` and rolls back the transaction, matching
  the state-machine semantics of any failed `RUN`.
- **Streaming result (`PULL`) in progress:** `PULL` and `DISCARD` are not re-checked. The result is
  already computed; refusing mid-stream would be confusing and does not gate new database work.
- **`COMMIT`:** re-checked. A key revoked between `RUN` and `COMMIT` is refused with `Unauthorized`
  and the transaction is rolled back. Any other identity change (tier or role) is refused with
  `Forbidden` and the transaction is rolled back. `ROLLBACK` is always safe and is not re-checked.
- **Changed tier / role (not removed) outside a transaction:** identity updates silently; the next
  statement runs with the new identity. A tier narrowed to `read` means the next write fails
  `Forbidden`. Inside a transaction any identity change is refused (see the unified rule above).
- **Role A → role B mid-transaction:** without the in-transaction guard, the scoped transaction's
  snapshot mask was fixed at role A's snapshot, but `run_in_tx` was called with role B's identity.
  The guard (`scoped && !tx.is_scoped()`) did not fire because the transaction is still scoped; the
  result was that A's view was returned. The unified identity-change rule closes this data-leak path.
- **Bolt failure message:** `BoltError::Unauthorized` for revocation, `BoltError::Forbidden` for any
  identity change, each mapping to their corresponding `Neo.ClientError.Security.*` code. Drivers do
  not retry `ClientError`, so no driver loop.
- **Connection closed afterwards:** the connection moves to `Failed` (not `Defunct`); the client
  may `RESET` and start a new transaction under the current identity.

Evidence: `row_142_a_revoked_key_is_refused_on_its_next_run`,
`row_142_a_revoked_key_is_refused_on_its_next_begin`,
`row_142_a_key_whose_tier_changes_to_read_is_refused_on_writes`,
`row_142_a_transaction_open_when_its_key_is_revoked_fails_on_its_next_run`,
`row_142_an_unrelated_key_on_another_connection_is_unaffected`,
`row_142_a_committed_write_after_key_revocation_does_not_persist`,
`row_142_a_committed_write_after_key_downgrade_to_read_does_not_persist`, and
`row_142_a_changed_role_in_an_open_transaction_is_refused`
in `crates/bolt/tests/keys.rs`.
All eight were red on `main` before the fix and green after.

## 143. No write result counted the relationships a statement created: CLOSED

Found on 2026-10-22 by the QL-12 review. Introduced in the 0.10 cycle by QL-09b (`UNWIND … CREATE/MERGE`
and relationship `MERGE`); never released.

- `UNWIND … MATCH (a), (b) CREATE (a)-[:K]->(b)` created the edge and reported `created = 0`, and a
  `MERGE` that created only a relationship reported nothing.
- `created` counting nodes only is correct under its documented meaning (nodes inserted, as on 0.9.x);
  what was missing was a relationship counter beside it.
- On v0.9.2 (`git show v0.9.2:crates/core-api/src/db.rs`, `exec_create`) neither `UNWIND` writes nor
  relationship `MERGE` existed. Its one edge-creating path, `CREATE (a:L {…})-[:K]->(b:L {…})`, reported
  `created = 2` with nothing for the edge.

**Severity: Low**: a missing count, no wrong data.

**Fix (QL-CX):** the write row gains a fourth column, `relationships_created`, after `created`,
`properties_set` and `deleted`, which keep their positions and meanings. It is filled on every create
path: `CREATE`, `MERGE`, `UNWIND … CREATE/MERGE`, `MATCH … CREATE/MERGE`, and `CREATE` and `MERGE` inside a
transaction. Bolt returns it as a field of the write result. Documented in `docs/site/query.md` (write
result columns). Evidence: `row_143_every_create_path_counts_its_relationships` and
`row_143_a_transaction_counts_its_relationships_too` in `crates/core-api/tests/ql_cx.rs`, plus
`relationships_created` assertions beside the `created` ones in `cypher_merge_edge.rs`,
`cypher_writes.rs` and `ql_09b.rs`.

## 144. MATCH-driven writes were refused inside a transaction: CLOSED

Found on 2026-10-22 by the QL-CX review. Introduced in the 0.10 cycle (TX-1, QL-09b, QL-CX); never released.

- Inside a transaction (Rust `begin_transaction`, HTTP `/tx`, Bolt `BEGIN`, so every driver's managed
  write transaction) `MATCH … CREATE` / `MATCH … MERGE`, `UNWIND … <write>`, `MATCH … SET n = {…}` /
  `SET n += {…}`, `MATCH … SET … RETURN` and `MATCH … REMOVE … RETURN` failed with
  `not supported in mushroomdb 0.10 inside a transaction: …`.
- `MATCH (a {id: $a}), (b {id: $b}) CREATE (a)-[:K]->(b)` failed over Bolt `BEGIN`; only auto-commit
  `RUN` ran it.

**Severity: Medium**: a refused statement, no wrong data.

**Fix (TX-MW):** the per-row executor and the `MATCH … SET` / `REMOVE` executors compute their ops over
a `RowSource` (the store, or the transaction's base snapshot with its buffer laid over it), and the
transaction buffers those ops instead of committing them. Evidence: `crates/core-api/tests/tx_mw.rs` (a
randomized differential of the same statements as auto-commit and inside one transaction,
read-your-write, rollback, conflict on the same pair, constraint at commit),
`match_then_create_connects_two_nodes_inside_a_transaction` in `crates/server/tests/http_tx.rs`, and
`begin_match_create_commit_connects_two_nodes` in `crates/bolt/tests/tx.rs`.

## 145. Inside a transaction, MATCH … SET read the state before the statement: CLOSED

Found by TX-MW's differential. Introduced in the 0.10 cycle (TX-1); never released.

- Over four rows matching one node, `MATCH (n {id: 'a'}), (m:Person) SET n.v = n.v + 1` added 1, not 4;
  `SET n.v = 10, n.w = n.v + 0` set `w` from the old `v`. Auto-commit evaluates against the statement's
  own earlier rows and items.

**Severity: Medium**: wrong values.

**Fix (TX-MW):** the transaction computes `MATCH … SET` through the auto-commit executor
(`match_set_ops` over the transaction's `RowSource`). Evidence:
`match_set_reads_its_own_earlier_rows_inside_a_transaction` in `crates/core-api/tests/tx_mw.rs`.

## 146. Inside a transaction, DETACH DELETE counted a shared edge twice: CLOSED

Found by TX-MW's differential. Introduced in the 0.10 cycle (TX-1); never released.

- `MATCH … DETACH DELETE` counted an edge between two nodes the statement deleted once from each end in
  `deleted`; auto-commit counts it once. Data correct.

**Severity: Low**: a wrong counter.

**Fix (TX-MW):** `stage_match_delete_node` counts an incident edge only when neither end was deleted
earlier in the statement. Evidence:
`row_146_an_edge_between_two_deleted_nodes_is_counted_once_in_a_transaction` in
`crates/core-api/tests/tx_mw.rs`.

## 147. DETACH DELETE counted a self-loop as two deleted relationships: CLOSED

Found by the TX-MW review. Present in released 0.9.x (checked against v0.9.2, whose `delete_node`
computes the same sum).

- `delete_node` summed the node's Out and In neighbour lists, and a self-loop is in both, so
  `DeleteReport.manual_edges`, the `deleted` column of `MATCH … DETACH DELETE`, Python `delete_node` /
  `forget` (`manual_edges`) and the MCP task report were one too high per self-loop.

**Severity: Low**: a wrong counter, data correct.

**Fix (TX-MW):** the In list skips the node itself, so a self-loop is counted once on every delete path
(auto-commit, `delete_node`, and inside a transaction). Evidence: `row_147_a_self_loop_is_deleted_once`
in `crates/core-api/tests/tx_mw.rs`.

## 148. Bolt sent a node as its key string and refused a bare relationship: CLOSED

Found by TX-18 (the official-driver gate). Introduced in the 0.10 cycle with the Bolt listener; never
released.

- `RETURN n` sent the node's key string, not a Node structure, and `RETURN r` for a relationship
  failed with `cannot return relationship variable 'r' bare`. `PackStruct::node` existed and was never
  used. The drivers' `record["n"]["name"]`, `record["r"].type` and path idioms failed, and TX-18's
  `streaming` scenario failed with both drivers.

**Severity: Medium**: the common driver idiom read the wrong type.

**Fix (TX-NS):** the engine marks each result column that is a bare node, relationship or path
variable (`ResultSet::column_kind`, worked out from the plan). Inside `with_entity_detail`, which wraps
every Bolt statement, the query entry points attach the element behind each such cell, read from the
view the statement ran on (so a role's mask applies, a relationship to a hidden node never appears,
and a transaction sees its own writes). Bolt sends Node, Relationship and Path in the 5.0 or 4.4 shape;
element ids are `n:<key>` and `r:<type>|<start>|<end>` (escaped). A fixed relationship variable may be
returned bare, carried by `WITH`, grouped on and listed by `RETURN *`; on HTTP and in Python it renders
as the `{type, start, end}` map. A node still renders as its key there. Evidence:
`crates/core-query/src/cypher/tests/tx_ns.rs`, `crates/core-api/tests/tx_ns.rs`,
`crates/bolt/tests/structures.rs`, and TX-18's scripts (`python driver 6.4.1: 12/12`,
`javascript driver 6.2.0: 12/12`).

## 149. A Bolt write carried no counters: CLOSED

Found by TX-18. Introduced in the 0.10 cycle with the Bolt listener; never released.

- A write's closing `SUCCESS` had no `stats`, so `summary.counters` read zero and `contains_updates`
  false for every write. The engine had nothing finer than the write row, whose `deleted` mixes nodes
  and relationships and whose `properties_set` leaves out a new node's properties.

**Severity: Low**: a missing summary, data correct.

**Fix (TX-NS):** every write path records `WriteStats` on its result (auto-commit and in a
transaction, with or without `RETURN`, DDL included); Bolt sends the counters that moved as
`nodes-created`, `nodes-deleted`, `relationships-created`, `relationships-deleted`, `properties-set`,
`labels-added`, `indexes-added`/`-removed` and `constraints-added`/`-removed`. The write row is
unchanged. Evidence: `every_write_statement_reports_exact_stats` and
`a_transaction_reports_the_same_stats_as_auto_commit` in `crates/core-api/tests/tx_ns.rs`,
`a_write_success_carries_its_counters` in `crates/bolt/tests/structures.rs`.

## 150. MERGE did not count its ON CREATE / ON MATCH SET items: CLOSED

Found by QL-PM. Present in released 0.9.x (checked against v0.9.2, whose `exec_merge` builds the write
row with a literal 0 for `properties_set`).

- `MERGE … ON CREATE SET …` and `MERGE … ON MATCH SET …`, node and relationship form, reported
  `properties_set = 0` in the write row, auto-commit and inside a transaction, while `UNWIND … MERGE`
  counted the same items.

**Severity: Low**: a wrong counter, data correct.

**Fix (TX-NS):** the plain `MERGE` paths (`exec_merge`, `exec_merge_edge`, and the transaction's
`stage_merge` / `stage_merge_edge`) count the `ON CREATE` or `ON MATCH` items they apply. Evidence:
`row_150_merge_set_items_are_counted_in_properties_set` in `crates/core-api/tests/tx_ns.rs`.

## 151. Map-form SET with an `id` key and `SET n.id` were reported to disagree: CLOSED (not a defect, pinned)

Reported by the QL-PM review. Introduced in the 0.10 cycle (QL-06, QL-PM) if at all; never released.

- The report: `SET n += $props` / `SET n = $props` (plain, `ON CREATE` / `ON MATCH`, the `UNWIND`
  form) with an `id` key writes an `id` that differs from the node's key, while `SET n.id` is refused
  (the id≡key rule, row 128).
- Checked by QL-RP on the 0.10 branch, auto-commit and inside a transaction: every map form gives the
  answer `SET n.id` gives. On a node whose `id` equals its key all of them refuse a diverging `id` and
  write nothing; on a name-keyed node all of them store `id` as an ordinary property, which is the
  documented rule (row 128, `query.md`).
- v0.9.2 has neither the map forms nor the id≡key rule, so no release had it.

**Severity: Low** (reported inconsistency, not reproduced).

**Closed (QL-RP), no code change:** the parity is pinned by
`row_151_map_forms_and_set_id_give_the_same_answer` in `crates/core-api/tests/ql_rp.rs`.

## 152. Over Bolt, a node inside a map, a mixed list or a computed value is its key: CLOSED in 0.10.5

Found by the TX-NS review. Introduced in the 0.10 cycle with TX-NS's graph structures; never released.

A result column carries an entity kind worked out from the plan: a bare node, relationship or path
variable, or a list of one kind of them (`collect(v)`, `[a, b]`, `p.nodes`, `p.relationships`). Bolt
sent those as Node, Relationship and Path structures. A node or relationship anywhere else kept the
value every other surface renders (a key, a `{type, start, end}` map): in a map built in the query
(`RETURN {who: n}`), in a list that mixes kinds or holds values (`[n, r]`, `[n, 1]`), in a list of lists,
or behind a function or expression (`head(collect(n))`, `coalesce(n, m)`, `CASE … THEN n`). A driver
read a string or a map there, not a Node.

**Closed, 0.10.5.** Two new mechanisms work alongside the existing flat `EntityKind` tier (unchanged):

- `ValueKindTag` (`pub(crate)`) in `crates/core-query/src/result.rs`: a plan-time tree describing how
  graph elements nest inside a computed column: `Map(Vec<(String, ValueKindTag)>)` for map fields,
  `MixedList(Vec<Option<ValueKindTag>>)` for per-element-tagged lists. `output_value_kind_trees`
  (entity.rs) walks the final `Project` op and fills one tag tree per column.
- `ValueEntityTree` (`pub #[non_exhaustive]`) in the same file: the resolved graph element tree beside
  a computed cell value: same variants, plus `Map`, which the existing `Entity` enum cannot carry
  (pub without `#[non_exhaustive]`). `attach_entities` (entity.rs) now also fills value entity trees.
- `pack_cell_with_entity_tree` in `crates/bolt/src/messages/graph.rs`: recursively packs a
  `ValueEntityTree` into Bolt structures, calling `pack_node` / `pack_relationship` / `pack_path` for
  the leaves and `PackValue::Map` / `PackValue::List` for the containers.
- `RowCursor::take` in `crates/bolt/src/messages/run.rs`: checks `value_entity_tree(row, col)` first
  (Tier 2) and falls back to `pack_cell` (Tier 1) when absent. HTTP and CLI never set the entity-detail
  flag, so they receive byte-identical results.

Also extends `operand_kind` and `func_kind` (entity.rs) to cover `Index` subscript, `Case`, `head`/`last`
(list element) and `coalesce` (common kind), so uniform kinds propagate through computed expressions and
the flat mechanism picks them up without entering Tier 2 when they can.

Tests: `nodes_and_relationships_inside_a_map_or_mixed_list_are_structures` and
`computed_node_expressions_are_structures` in `crates/bolt/tests/structures.rs`.

## 154. A retracted rule's saved edge weight came back live, then vanished at the next snapshot: CLOSED

Found by the QL-RP review. Present in released 0.9.x by code identity with v0.9.2 (not run on a
v0.9.2 binary).

- Two weighted rules over one edge type: `ra` (weight `wa`) owns an edge, `rb` (weight `wb`) also
  matches it. A snapshot archives `wa`. When `ra` retracts and `rb` claims the edge, `ra`'s
  `remove_edge` tombstones the key and `rb`'s `EdgeProps::set` cleared the tombstone, so the live read
  showed `wa = 1.0` beside `wb` for a rule that no longer owned the edge.
- The next snapshot's merge (`edge_props_merge_to_data`) emitted the overlay entry alone, so the same
  read then gave `wa = null`: the answer changed across a snapshot.
- v0.9.2 has the same mechanism: `set` removes the tombstone (`core-storage/src/edge_props.rs`),
  `EdgePropsView::get` falls through to the base after the tombstone check (`v8/seam.rs`), the merge
  is byte-identical, and the retract-then-claim path is in `core-rules/src/engine.rs`.

**Severity: Low**: wrong values, needs two weighted rules over one type and an ownership hand-off
after a snapshot.

**Fix (QL-RP):** `EdgeProps::set` keeps a tombstone (the entry is then the edge's whole map), and the
snapshot merge lays an untombstoned overlay entry over the archived one field by field, as every read
does. Evidence: `row_154_a_retracted_rules_weight_does_not_reappear_across_a_snapshot` in
`crates/core-api/tests/ql_rp.rs` (live, after a snapshot, after a reopen).

## 155. Relationship-property writes emit no mutation or subscription event: CLOSED in 0.10.5

Found by the QL-RP review (M4). Introduced in the 0.10 cycle with QL-RP; never released.

- A relationship-property write from Cypher (a `CREATE` or `MERGE` relationship map, `SET r.p`,
  `SET r += …`, `SET r = …`, `REMOVE r.p`) is applied as the V11 records `SetEdgePropId` (28) and
  `RemoveEdgePropId` (29). The engine's apply emits no `MutationEvent` and no `DbEvent` for them, since
  neither enum has a variant that names a relationship and a field.
- So `/watch` and `/subscribe` (with `writes: true`) consumers do not see relationship-property
  changes. A `/subscribe` `cypher` query that reads `r.p` is re-run on each commit and does see the
  new value. Node property writes (`prop_set`, `prop_removed`) are unaffected.

**Severity: Low**: a missing notification; the write is durable and every read sees it.

**Was DEFERRED to 0.11**, with the fix named as a pair of event variants on both streams.

**CLOSED in 0.10.5.** `DbEvent` gains `EdgePropSet` and `EdgePropRemoved` (`edge_type`, `src`,
`dst`, `field`, `commit_seq`), returned by `write_events_from_record` for records 28 and 29, so
`/subscribe` with `writes: true` delivers `edge_prop_set` / `edge_prop_removed`. `DbEvent` was an
exhaustive pub enum, so the new variants, and the `#[non_exhaustive]` added with them, break a
downstream `match` without a catch-all arm; the owner accepted that for a patch release and the
changelog says so. `MutationEvent` is unchanged, so `/watch` gets the two events from a bridge in
`crates/server/src/http.rs`: a `subscribe_edge_props()` subscription (filter `EdgePropsOnly`)
read on a blocking thread and sent into the same broadcast as `{"edge_prop_set": {…}}` /
`{"edge_prop_removed": {…}}`, with the subscription's `Lagged` sent as `{"lagged": N}`. The
bridge's events can arrive after the other events of the same commit; `docs/site/http.md` says so.
Both endpoints refuse role tokens, so no per-event filter is needed. Evidence: the edge-prop tests
in `crates/core-api/tests/events.rs`, `crates/server/tests/watch.rs` (including
`watch_bridge_lag_emits_lagged_frame`) and the `/subscribe` test in `crates/server`.

## 156. `elementId()` refuses anything but a bare node or relationship variable: CLOSED in 0.10.5

Allocated by the controller for bundle-18. Introduced in the 0.10 cycle with QL-03e; never released (0.9.x has no
`elementId()`).

- `elementId(n)` and `elementId(r)` on a bound variable return the same string as the Bolt Node / Relationship
  structure's `element_id`.
- An argument that is any other expression yielding a node or relationship was refused:
  `elementId(startNode(r))`, `elementId(endNode(r))`, `elementId(nodes(p)[0])`.

**Severity: Low**: a refusal (`elementId() argument must be a node or relationship variable`), not a wrong
result. Passing the element through `WITH` did not help: `WITH startNode(r) AS a RETURN elementId(a)` was refused
too (``argument `a` is not a node or a relationship``). Binding the node in the pattern itself was the workaround.

**Closed, 0.10.5.** Three changes in `crates/core-query/src/cypher/exec.rs` and `entity.rs`:

1. `operand_kind` / `func_kind` generalized (entity.rs): `Index` subscript of a list kind returns its element kind;
   `Case` with uniform branch kinds returns that kind; `head`/`last` returns the list argument's element kind;
   `coalesce` with all-same non-null kinds returns that kind.
2. `VarTable` extended with `kinds: Vec<Option<EntityKind>>` (exec.rs). `collect_vars` populates them from
   `all_var_kinds(plan)`, so `WITH startNode(r) AS a` leaves `a` with kind `Node` in the slot table.
3. `entity_func` extended (exec.rs): for a non-variable `elementId` argument, evaluates the expression,
   determines its kind with `operand_kind` over the execution-time scope (`kind_scope`), and delegates to the new
   `element_id_from_kind_and_value` helper. For a `Cell::Scalar` with a tracked kind (aliased entity function
   output), reads the kind from the slot table.

Non-entity arguments still produce the named error. Tests:
`element_id_of_a_function_expression_is_the_bolt_element_id` and
`element_id_of_non_entity_expression_is_still_an_error` in `crates/core-query/src/cypher/tests/ql_03e.rs`.

## 157. Aggregates over a bare variable returned null: CLOSED

Found on 2026-10-23 by QL-10's TCK run (Aggregation2 [1]–[12]). `UNWIND [1,2] AS x RETURN max(x)` returned null, as did
`min`, `sum` and `avg`, and the same over a variable carried through `WITH`. `max(n.prop)` worked.

Cause: `update_acc` matched `(AggFunc::Sum | Avg | Min | Max, AggArg::Prop { .. })` and nothing for `AggArg::Var`, so a
row whose argument was a variable reached the catch-all `_ => {}` arm and fed the accumulator nothing. `count`,
`collect`, `stDev`, `stDevP` and the percentiles have their own `Var` handling and were right. `min` and `max` also
kept only values `numeric_val` accepted, so over strings they returned null even through a property.

Confirmed on v0.9.2 (`d8637eb`) by reading `git show v0.9.2:crates/core-query/src/cypher/exec.rs`: its `update_acc`
has the same four `Prop`-only arms (lines 2898, 2908, 2918, 2938), and `UNWIND` (the source of a scalar variable)
exists there, so the defect shipped in 0.9.x. The tag was not built.

**CLOSED by QL-AG (0.10).** One arm handles `Prop` and `Var` for the four aggregates through `scalar_agg_input`; `min`
and `max` order any non-null value (`fold_extreme`); a node, relationship or path argument is the named error
`<f>(): expected a value, got a graph element`. `count(n)` over a node is unchanged. `DISTINCT` forms, grouping keys,
`WITH` pipelines and the single-aggregate fast path all share `update_acc`, so all are covered.

Not changed: an unaliased column keeps the text-derived upper-case name (`MAX(x)`, `COUNT(x)`, `SUM(x)`), which
the TCK's Aggregation2 expects in lower case, so those scenarios still fail on the column name; an aggregate argument
is still a variable or a property, so `max(x + 1)`, `max(1)` and `max($p)` are parse errors, not wrong results
(row 159). The integer type of `sum` is row 158.

## 158. `sum` of integers returned a float: CLOSED

Found in the QL-AG review (2026-10-23). `UNWIND [1,2,3] AS x RETURN sum(x)` and `MATCH (n:N) RETURN SUM(n.v)` over
integer properties returned `6.0` / `30.0`. openCypher returns an integer for all-integer input, a float if any input is a
float, and null for no input.

Confirmed on v0.9.2 by reading `git show v0.9.2:crates/core-query/src/cypher/exec.rs`: `AggAcc::Sum { val: f64, has_value }`
finishes as `Value::Float(val)`; the tag was not built. The existing unit tests in `exec.rs` pinned `f(30.0)`.

**CLOSED by QL-AG (0.10).** `AggAcc::Sum` keeps an exact `i64` total and a float total; integers add with `checked_add`
(an overflow is the error `sum(): integer overflow`), and the result is an integer unless a float was seen. `avg` stays a
float, as openCypher has it, and so do `stDev`, `stDevP` and the percentiles (`percentileDisc` returns the input value).
This changes the output type of `sum` over integers, so it is a `### Changed` changelog entry.

## 159. Aggregate arguments that are expressions, literals or parameters are refused: CLOSED in 0.10.4

`max(x + 1)`, `max(1)` and `max($p)` are parse errors: `AggArg` is `Star`, `Var`, `Prop` or `Distinct` of those. It is a
refusal, not a wrong result. Not a small grammar change: every site that reads an `AggArg` (`distinct_value`,
`stat_input`, `scalar_agg_input`, `update_acc`, variable interning, the unaliased column name) would need an expression
evaluator over the row, and the unaliased column name for an expression is a released-format question. Deferred to 0.11.

**Closed, 0.10.4.** `AggArg::Expr` carries any expression; a variable and `var.field` keep their own arms. A nested aggregate (`max(count(x))`) is refused at check time as `NestedAggregation`, and `rand()` inside an aggregate as `NonConstantExpression` (TCK Return6 [15]). TCK 0.7419 → 0.7632, no scenario that passed before fails.

## 160. Booleans did not compare: `false < true` was null: CLOSED

Found by QL-10 (the openCypher TCK, Quantifier7 [3]). Present in released 0.9.x (checked against v0.9.2,
whose `filter::is_orderable_pair` admits numbers and strings only, and whose `min` / `max` accumulators
read `numeric_val`).

- `RETURN false < true`, `false <= true`, `true > false` and `true >= true` gave null.
- In a `WHERE` the null dropped the row: `MATCH (n) WHERE n.flag > false RETURN n` returned nothing on
  0.9.2 and on the 0.10 branch before QL-VE, whatever the data.
- `min(n.flag)` and `max(n.flag)` over a boolean property gave null.
- `ORDER BY n.flag` was right (false first): it sorts by `cmp_values`, which orders booleans.

**Severity: Medium**: a silently empty or null answer for a well-formed query.

**Fix (QL-VE):** `is_orderable_pair` orders two booleans (false before true) for both `eval_cmp` and
`eval_cmp3`; the range index's `lookup_range` orders a `Bool` bound in the same way (`OrderClass::Bool`),
so the index and the scan keep one answer (the query layer still hands a boolean bound to the scan); `min`
and `max` order booleans through QL-AG's `fold_extreme`, which the bundle-19 merge kept in place of QL-VE's
property-only change, so a bare variable (`UNWIND [true, false] AS b`) is covered too. A boolean and a value of another type still do
not order (`true < 1` is null). Evidence: `row_160_booleans_order_false_before_true` in
`crates/core-query/src/cypher/tests/ql_ve.rs` (`<`, `<=`, `>`, `>=`, `WHERE`, `ORDER BY`, `min`, `max`),
the `index_matches_scan` differential, and the TCK's Quantifier7 [3], whose five scenarios now pass.

## 161. `statement()` and `transaction()` read the clock on every call: CLOSED in 0.10 (QL-CL)

Allocated by the controller for bundle-19. Introduced in the 0.10 cycle with QL-TF; never released (0.9.x has no
namespaced temporal functions).

- `date.statement()`, `date.transaction()` and the same on `localdatetime` and `datetime` call `temporal::clock`,
  which calls `now()` each time. openCypher holds one instant for every `statement()` call in a statement and one
  for every `transaction()` call in a transaction.
- Two calls in one statement can therefore return different values, and so can `statement()` and
  `transaction()` in the same statement. Two TCK Temporal10 [12] scenarios depend on this and pass or fail with
  clock timing, so the TCK baselines are set at the stable floor.
- `realtime()` reading the clock on every call is what openCypher specifies.

**Severity: Low**: the values differ by the time between two calls, not by a date or offset.

**CLOSED in 0.10 (QL-CL).** The clock is read once per statement and once at transaction BEGIN, and the instants are held for
the length of the statement or transaction: `date()`, `datetime()`, `localdatetime()` and the `.statement()` forms return the
statement's instant (in the function's type and offset), `.transaction()` the transaction's, and `.realtime()` still reads the
clock. The statement's instant is read when a depth-counted guard is first taken, at the very top of every statement entry
point (`GraphDb::query`, `query_masked`, `query_write`, `query_write_authz`, the snapshot's `query` and `query_masked`,
`Transaction::execute`), before the statement is lexed, because a constant property map folds at parse time; `core-query`'s
`execute` and `execute_planned_union` and `exec_write_stmt` join it. A subscription's query is a statement of its own
(`StatementClock::fresh`) on both the direct and the group-commit delivery paths. The transaction's instant is recorded
at BEGIN by `Transaction::new` and by each role-scoped transaction body (HTTP, Bolt, Python) and set around each
statement. The instants live in thread-local state in `crates/core-query/src/cypher/temporal.rs`, not in the evaluator's
context, because the evaluator is called from
many sites that share no context. Outside a guard (a library caller of the evaluator) each call still reads the clock.
Evidence: `crates/core-query/src/cypher/tests/ql_cl.rs` (8 tests, a counter clock, no sleeps),
scoped-transaction tests in `crates/server/src/tx.rs`, `crates/bolt/src/messages/tx.rs` and
`bindings/python/tests/test_transactions.py`, and `crates/core-api/tests/ql_cl.rs` (a literal `CREATE` property map,
`UNWIND … SET` over the per-row overlay, `SET` over 50 rows, `UNWIND … CREATE`, `SET n += {…}`, `MERGE … ON CREATE SET`, a
two-statement transaction and its writes: one value each); the TCK's Temporal10 [12] scenarios are stable.

Commits: `52819fb7..ea5dd8f0` (`7c6dfbed`, `4d35cc30`, `ea5dd8f0`), merged in bundle-20. On the bundle, three
release-build and three debug-build TCK runs each gave 2416 passed (0.7268, strict 0.7208), and the function
table no longer leaves `Temporal10.feature` out of its counts.

## 162. A reader's derived edges and weights against the live handle: CLOSED, not a defect on 0.10

Reported on 2026-10-22 by the v0.9.4 review as a side observation of its row 154 probe: `db.reader()`
disagreed with the live handle on rule-derived edges. 2559 of 5345 reader checks had null weights
(`r.wa`, `r.wb`, `r.wc`) where the handle had values, and 487 were missing derived edges (seed 1, step
14: six `SAME` edges at `p4`). That probe was not kept.

Investigated by RD-1 on `release/0.10` at `af45ce12` with a new seeded probe. It runs 12 seeds of 60
steps over six nodes and three weighted rules (`region`, `team` and `tier`, weights `wa`, `wb` and
`wc`), all deriving the one edge type `SAME`, so the rules share node pairs. Each step is a
source `SET` that asserts or retracts edges, several `SET`s in one commit (a transaction on
`SharedDb`, one statement on `GraphDb`), a rule creation, a rule deletion, a snapshot, a reopen, or
64 unrelated commits to cross a fold. After every step it compares the live handle with a fresh
`GraphDb::reader()`, and `SharedDb::read()` with `SharedDb::reader()` (the published snapshot). It
compares every edge with its properties, `node_edges` for every node with its `derived` flag, and
the counts.

- **0.10 (`af45ce12`):** 0 differences in 720 checks for each reader. Those checks covered 9704
  edge rows, every one carrying a rule weight, and 19408 `derived: true` flags.
- **v0.9.3 (scratch build of the tag, the same probe with `r.wa`, `r.wb` and `r.wc` columns in place
  of `properties(r)`, and no transactions or reader counts, which 0.9.3 does not have):** 388 of 720
  checks differ on edges or weights, for both readers alike. 277 of those have null weights only,
  and 111 are also missing derived edges; no check had an extra edge. 602 of 720 differ on
  `node_edges`, after folds, snapshots and reopens too. The reader never reported `derived: true` (982 of those mismatches differ on the
  flag alone, and 222 on the edge set too). The edge and weight differences clear at the next fold.
  The flag difference does not.

The three 0.9.x symptoms are already ledger rows, closed in 0.10:

- **Null weights** are row 124. `CommitDelta` carried no edge properties, and a rule writes
  `weight_prop` with no WAL record. 0.10 carries the commit's edge-property entries in the delta
  (`c184a547`).
- **Missing derived edges** are row 117. The delta's inserts were replayed before its retractions,
  so a commit that retracts and re-derives an edge dropped it from the tail. The probe's misses
  are only missing edges, gone at the next fold, which fits that mechanism. 0.10 nets each triple to its final state
  (`6005b407`).
- **`derived: false`** is row 114 (`6005b407`, `80f1f0bc`).

No v0.9.x tag contains any of these commits, and the v0.9.4 branch has the same
`crates/core-api/src` and `crates/core-rules/src` as v0.9.3. So the behaviour shipped in every 0.9
release, through every reader path: `SharedDb::reader()`, `ReaderSnapshot::query` and the role-token
HTTP read routes. No engine code changed for this row. The probe is kept as a regression test with 4
fixed seeds of 60 steps: `row_162_a_reader_sees_the_live_handles_derived_edges_and_weights`
(`crates/core-api/tests/reader_live_parity.rs`). It asserts zero differences for both readers.

## 164. Shutdown canceled an acquisition after its own lease was written: CLOSED in 0.10 (HO-LC)

Introduced in unreleased 0.10's backup lease lifecycle; **Low**, allocated as a release blocker.
Found by PR #113's S3 job at base `5c806ab7`: the existing
`shutdown_deletes_lease_and_uploads_final_manifest` test observed LEASE, acknowledged its last
write and stopped the server, but the own lease remained after exit 0. A controlled proxy proves
the window: initial acquisition PUT succeeds, a capability probe waits, then Shutdown cancels the
waiter before `BucketLease::acquire_as` returns. The worker held no handle and skipped release.

**CLOSED in 0.10 (HO-LC).** The worker retains one owned pending acquisition, including its stable
instance ID, suspect-record watch and original four-operation deadline. Shutdown finishes only
that existing attempt and flushes only after capability validation, sharing one absolute grace
deadline. Expiry or failure cancels the attempt before one operation-bounded owner-read/DELETE
phase; an own remote record can be released even if no handle was adopted. Absent, malformed and
observed foreign records are untouched. No fresh acquisition runs during shutdown. Normal and
boot-adopted leases retain renewal/fencing and their original confirmation timestamps.

The ownership read and DELETE remain advisory, not atomic: the existing object-store API lacks
conditional DELETE, and a request already received by the remote service may finish after local
cancellation. An unreachable record still expires by TTL. No dependency, public API, format,
readiness behavior, configured deadline, thread count or CI threshold changed.

Evidence: `crates/backup/src/worker/tests.rs` exercises both probe barriers, healthy final flush,
grace cancellation, original-attempt timeout before and during shutdown, foreign/absent/malformed
records, black-holed cleanup, one shared pending/flush grace, channel closure/simultaneous completion,
failed and unsupported capability checks, suspect-record watch retention, expired fencing and boot
adoption. The existing CLI shutdown/final-manifest test is unchanged. The unit report records the
final commit range from base `5c806ab7` and complete local/CI evidence before release.

## 166. `sum` over no values is null, where openCypher gives 0: CLOSED in 0.10.4

Present in released 0.9.x and 0.10.0; **Low**. Found by the 0.10.x hardening test H-2
(`crates/sim-harness/tests/query_rewrites.rs`) at 1,000 cases: a store whose nodes all lack `i`
answers `RETURN sum(n.i)` with null. openCypher defines the sum of no values as 0, and `count` already
gives 0 there. The null is deliberate in this engine: `sum_numeric_prop_ignores_null_and_non_numeric`
asserts it. The same holds per group: a group whose rows all lack the property sums to null.

Not a silent wrong answer to a query the engine documents, but a result a caller reads, so it
is not changed without the owner. The H-2 test encodes the current behaviour in one function,
`sum_of`, which is the only line to flip. Deferred to 0.11.

**Closed, 0.10.4.** `sum` over no values, or over a group whose rows all lack the value, returns integer 0. `avg`, `min` and `max` over nothing stay null. `sum_numeric_prop_ignores_null_and_non_numeric` now pins 0.

## 167. On Linux a plain commit costs 1.2–1.3× v0.9.2, and up to 1.4–1.6× under readers: CLOSED in 0.10.1 (alloc part; remaining Linux gap is row 172)

Present in released 0.10.0; **Medium** (performance; it turns `main` red). Found 2026-10-28 when
`concurrency-gate` failed on `main` at `c6050eae` (a docs-only merge) and on four test-only pull
requests (#120, #121, #123, #125), none of which touch the engine.

**What the gate saw**, by runner CPU (from each job's `before.json` artifact):

| Runner CPU | Paused, vs v0.9.2 (bound 1.15) | Under readers, vs v0.9.2 (bound 1.25) |
|---|---|---|
| Intel Xeon 8370C / 8573C | 1.30–1.34 (fail) | 0.97–1.01 raw |
| AMD EPYC 7763 | 1.14–1.16 | 1.29–1.42 raw (fail) |
| AMD EPYC 9V45 / 9V74 | 1.07–1.12 | 1.04–1.23 raw |

**Reproduced off CI**, in a Linux container on the M4 (arm64, 4 CPUs): a plain fsync-off commit
with no other thread is 3.9–4.2 µs on v0.9.2 and 4.5–5.0 µs on 0.10 (1.18–1.22×), with
the same file system calls per commit; 0.10 adds about 0.3 `mprotect` and 0.17 `futex` calls per
commit. Under two readers, taking out what sharing the cores costs (see #125), 0.10 is
1.44–1.58× v0.9.2. On macOS the same comparison is 1.01× paused and 1.16–1.21× under readers,
which is what the owner accepted on 2026-10-21. The acceptance was measured on the one platform
where the cost is smallest.

**Ruled out:** the background reader builder. With its tick set to 10 s, so that it never built
during the run, a commit got slower (5.7–6.3 µs), not faster: the unbuilt delta tail grows and
each publish captures more. The cost is in what the writer does to publish a reader snapshot
at every commit (TX-5), under the write lock.

**Not fixed, and the gate is not loosened.** #125 makes the under-readers comparison fair on small
runners (each build against its own busy block), but the paused bound and the corrected
under-readers bound still fail on Linux because the cost is real.

**Owner decision, 2026-10-28:** re-accept the Linux costs 0.10.0 shipped with, so the gate
catches anything worse, and fix in 0.10.1. The gate's bounds moved: paused 1.15× → 1.40× (worst
measured 1.34× plus 0.06), under readers 1.25× → 1.65× (worst 1.58× plus 0.07), this build's own
under-readers ratio 1.5× → 1.65×.

**Root cause:** `try_reader()` allocates three separate `Arc`s per commit (an `EffectiveCell`, an
`IndexCell`, and an `AtomicBool`), plus a new `Arc<ReadContext>` that redundantly copies the
`SlowQuerySink` (which contains an `Arc<Mutex<SlowQueryLog>>` + a `u64`) and the WAL `PathBuf`
on every commit. The WAL path and slow-query ring are constant between commits. On Linux, glibc's
malloc has higher per-call overhead for small concurrent allocations than macOS, amplifying the
cost: each alloc pair triggers ~0.3 extra `mprotect` and 0.17 `futex` calls.

**CLOSED in 0.10.1 for the publish allocation part.** The remaining Linux gap to the 1.15× target (paused 1.20× after this fix) is tracked as row 172. Two structural changes to `crates/core-api/src/reader.rs` and `db.rs`:

1. **`CacheCell`**: bundles `EffectiveCell` and `AtomicBool` (background-build flag) into one
   `Arc<CacheCell>`, saving one heap allocation vs holding them separately. `IndexCell` is kept as
   its own `Arc<IndexCell>` so `Seeds` holds the layer and the index under **separate** reference
   counts. This restores the O(1) seed-move: `Arc::try_unwrap` on the sole remaining holder
   succeeds on either, moving the value out instead of deep-cloning the `DeltaLayer` (a HashMap)
   or `PropertyIndex` (BTreeMaps). Pinned by
   `seed_layer_is_moved_not_cloned_when_snapshot_is_sole_holder` in
   `crates/core-api/tests/reader_shared_effective.rs`; move count exported as
   `seed_layer_moves_this_thread()`.

2. **`ReadContextStatic`**: the slow-query ring and WAL path (constant between commits) are
   cached in `GraphDb` as `Arc<ReadContextStatic>` and Arc-cloned into every snapshot. The
   per-commit `counts` tuple is inlined directly in `ReaderSnapshot`. This saves two allocations
   per commit (the `PathBuf` and the `Arc<ReadContext>`).

Net saving: 3 heap allocations per commit (5 → 2: one `Arc<CacheCell>` + one `Arc<IndexCell>`).

**After-fix measurements** (Linux arm64 container, 3 CPUs, v0.9.2 baseline on the same machine):

| Platform | Paused, vs v0.9.2 | Under readers, vs v0.9.2 | Self-ratio |
|---|---|---|---|
| macOS (M4) | 1.04× | 0.98× | 1.25× |
| Linux arm64 container (3 CPUs) | 1.20–1.21× | 1.17–1.20× | 1.14–1.47× |

Gate bounds tightened: paused 1.40× → **1.35×**, under-readers 1.65× → **1.40×**, own
under-readers ratio 1.65× → **1.40×**. The under-readers ratio on both platforms is clear (macOS
is already below 1.0×). The Linux paused ratio (1.20×) does not reach the 1.15× target; the
remaining gap is attributed to WAL syscall overhead and tracked as row 172.

## 168. An aggregating `RETURN` after an aggregating `WITH` is dropped: CLOSED in 0.10.1

Present in released 0.9.x (seen on v0.9.3) and 0.10.0; **High** (silent wrong results). Found
2026-10-29 by the 0.10.x hardening test H-3 (`crates/sim-harness/tests/reference_evaluator.rs`),
which compares the engine with an independent reference evaluator written from openCypher.

Shrunk repro, three nodes with `s` = `'a'`, `'a'`, `'b'`:

```
MATCH (a) WITH a.s AS w0, count(*) AS w1 RETURN count(*) AS c0   => columns w0, w1; rows [a, 2], [b, 1]
                                                                    (openCypher: column c0; row [2])
MATCH (a) WITH a.s AS w0, count(*) AS w1 RETURN sum(w1) AS c0    => the same two rows (openCypher: [3])
MATCH (a) WITH count(*) AS w1 RETURN count(*) AS c0              => column w1; row [3] (openCypher: [1])
```

A non-aggregating `RETURN` after the same `WITH` runs (`RETURN w0 AS c0` gives `c0`), and so does
an aggregating one when a `WHERE` follows the `WITH`. On v0.9.3 the same shape with an `ORDER BY`
on the `RETURN`'s alias is refused (`ORDER BY target c0 is not a projected column`), the same
drop seen from the other side. Pinned by
`finding_an_aggregating_return_after_an_aggregating_with_runs` (ignored until the fix); the H-3
property skips the shape in `hits_row_168`, which goes with the fix.

**CLOSED in 0.10.1.** The plan was right: `GroupAggregate` for the `WITH`, then `GroupAggregate`
for the `RETURN`. `execute_inner` (`crates/core-query/src/cypher/exec.rs`) chose the streaming
group path for it. That path runs the first `GroupAggregate` and applies only the `ORDER BY`,
`SKIP` and `LIMIT` ops after it, ignoring anything else, and the routing sent a plan to the staged
path only when a `Filter` or `Project` followed the aggregate. A `WHERE` after the `WITH` is a
`Filter` and a non-aggregating `RETURN` is a `Project`, which is why those ran; a second
`GroupAggregate`, or a `MATCH` after the aggregating `WITH`, was dropped. Any op after the first
`GroupAggregate` other than `ORDER BY` / `SKIP` / `LIMIT` now takes the staged path, and the
streaming path refuses any other op it is given instead of ignoring it. Two aggregating `WITH`
stages followed by an aggregating `RETURN`, and `WITH count(*) AS n MATCH (b) RETURN n, count(*)`,
had the same drop and are fixed with it. Tests:
`finding_an_aggregating_return_after_an_aggregating_with_runs` (un-ignored), the H-3 property
without `hits_row_168`, and the `row_168_*` tests in `crates/core-query/src/cypher/tests/h3.rs`.

## 169. `SKIP` and `LIMIT` are ignored on an aggregate with no grouping key: CLOSED in 0.10.1

Present in 0.10.0, verified on `main`; **Medium** (wrong row count). Found 2026-10-29 by H-3.

```
MATCH (a) RETURN count(*) AS c SKIP 1    => [1]   (openCypher: no rows)
MATCH (a) RETURN count(*) AS c LIMIT 0   => [1]   (openCypher: no rows)
```

over one node. An aggregate with no grouping key makes exactly one row, and openCypher applies
`SKIP` and `LIMIT` to it like any other row. A grouped aggregate pages correctly. Pinned by
`finding_skip_and_limit_apply_to_an_ungrouped_aggregate` (ignored until the fix); the H-3
property skips the shape in `hits_row_169`.

**CLOSED in 0.10.1.** A `RETURN` of one aggregate and nothing else, outside a pipeline, plans as a
single `Aggregate` op. `plan` (`crates/core-query/src/cypher/plan.rs`) returned straight after
emitting it, with the comment that `ORDER BY` and `SKIP` / `LIMIT` are ignored because the query
always returns one row; that row is still a row `SKIP` and `LIMIT` apply to. The same early return
is in v0.9.4 (`git show v0.9.4:crates/core-query/src/cypher/plan.rs`), so 0.9.x has it too. The planner now emits
`Skip` / `Limit` after the `Aggregate` (`ORDER BY` still has nothing to reorder and is not
emitted), and `execute_aggregate` and the staged path's `Aggregate` arm (taken with a
variable-length hop) apply them to the one row. Several ungrouped aggregates, a grouped aggregate,
and an aggregate after a `WITH` plan as `GroupAggregate` and already paged; after an aggregating
`WITH` they page with row 168's fix. The unit test that pinned the old behaviour
(`aggregate_limit_skip_order_by_are_no_ops`, which asserted `LIMIT 0` and `SKIP 100` return the
row) is now `aggregate_limit_and_skip_apply_and_order_by_is_a_no_op`. Tests:
`finding_skip_and_limit_apply_to_an_ungrouped_aggregate` (un-ignored), the H-3 property without
`hits_row_169`, and the `row_169_*` tests in `crates/core-query/src/cypher/tests/h3.rs`.

## 170. Values of different types sort numbers first, where openCypher sorts them last: CLOSED in 0.10.1

Present in 0.10.0, verified on `main`; **Low** (semantic deviation, undocumented). Found
2026-10-29 by H-3.

The engine ordered values of different types numbers < strings < booleans < lists < null, in
`ORDER BY` and in `min` / `max`. openCypher's orderability is lists < strings < booleans <
numbers < null; the TCK's `max` over mixed values is the number and `min` the list.

```
nodes m = 1, 'a', true
MATCH (a) RETURN a.m AS m ORDER BY m                => 1, 'a', true   (openCypher: 'a', true, 1)
MATCH (a) RETURN min(a.m) AS lo, max(a.m) AS hi     => 1, true        (openCypher: 'a', 1)
```

query.md says only that null is the largest value. **Owner decision, 2026-10-29:** adopt the
openCypher order. **Fixed in 0.10.1:** `class_rank` in `crates/core-query/src/value_ops.rs`
updated to openCypher order (map < list < temporal < binary < string < boolean < number < null);
`SORT_CLASSES` in `crates/core-storage/src/range_index.rs` updated to match; top-k
`settled_before_unindexed` guard removed (unindexed nodes now sort before all indexed types so
they always participate). Tests: `finding_values_of_different_types_order_as_opencypher_orders_them`
in `crates/sim-harness/tests/reference_evaluator.rs`; the `row_170_*` tests in
`crates/core-query/src/cypher/tests/h3.rs`.

## 171. query.md documents `-->`, but the parser refuses it: CLOSED in 0.10.1

Present in 0.10.0, verified on `main`; **Low** (doc/engine mismatch; loud, not wrong results).
Found 2026-10-29 by H-3's generator. query.md (Relationship patterns) says "Omitting the brackets
entirely (`-->`) is also accepted", but `MATCH (a)-->(b) RETURN key(a)`, `(a)--(b)` and
`(a)<--(b)` all fail with `parse error at token 5: expected '[' in a relationship pattern (found
Dash)`. `(a)-[]->(b)` works.

**Fix:** `rel()` in `crates/core-query/src/cypher/parser.rs` now checks whether the next token
after the opening `-` (or `<-`) is another `-` rather than `[`. If so it returns an empty `RelPat`
(no variable, no types, no hop range) for the bare form without calling `rel_body()`. The bare
forms are exactly equivalent to `-[]->`, `<-[]-`, `-[]-` everywhere relationship patterns are
accepted: MATCH, OPTIONAL MATCH, MERGE (which then refuses them because they carry no type), and
shortestPath (which refuses them because they carry no hop range). CREATE uses a separate
`create_rel()` path that is unchanged.

**Ambiguity audit:** `--` is not a comment character in this dialect (the lexer has no `--`
comment rule; it emits each `-` as `Tok::Dash`). The existing `arith_unary` gate restricts unary
minus to number literals, so `a - -1` cannot produce two consecutive `Dash` tokens from an
expression: the first is consumed as subtraction, the second starts a unary-minus-then-literal
sequence. `<-` in a less-than expression (`n.x < -1`) is not ambiguous because `<` and `-` reach
the parser as separate tokens, and `<-` only starts a left relationship inside `rel()`, which is
never called from an expression parser.

**Tests:** `crates/core-query/src/cypher/tests/ql_ba.rs`: parse acceptance, execution (bare
equals bracketed on a small graph), ambiguity (arithmetic `a - -1`, `n.x < -1` still parse
correctly), pattern-predicate refusal still fires for bare forms in WHERE expressions.

**H-3:** `bare_rels: Vec<bool>` added to `Path`; the generator draws a flag per untyped hop and
`render_path` alternates between `-->` and `-[]->` accordingly. TCK rate rose from 0.7268 to
0.7419 (bare-arrow scenarios now pass).

## 172. Linux plain-commit paused ratio is 1.20× v0.9.2, above the 1.15× target: DEFERRED to 0.11

Present in 0.10.0 and 0.10.1; **Low** (performance gap, gate not red). After the row 167
allocation fix the per-commit overhead on a Linux arm64 container (3 CPUs) is 1.20–1.21× v0.9.2
paused: below the 1.35× gate bound, but above the 1.15× original target.

**Evidence (Linux arm64 container, `--cpus 3`, v0.9.2 baseline on the same machine):**

| Measurement | Before row 167 fix | After row 167 fix | Target | Gate bound |
|---|---|---|---|---|
| Paused, vs v0.9.2 | 1.18–1.34× | 1.20–1.21× | 1.15× | 1.35× |
| Under readers, vs v0.9.2 | 1.44–1.58× | 1.17–1.20× | 1.25× | 1.40× |

The under-readers gap is closed (1.17–1.20× ≤ 1.25× target). The paused gap remains.

**Root cause (attributed):** `strace` on the pre-fix kernel shows ≈0.3 extra `mprotect` and
0.17 extra `futex` calls per commit on Linux vs macOS, even with per-commit heap allocations
removed. This is WAL fsync overhead in glibc's `malloc` arena management, not engine code. The
macOS allocator does not hold a mutex across the arena boundary, so the same allocation count
does not trigger the extra syscalls there (macOS paused ratio is 1.04× after the fix).

**Not fixed.** Reducing this further would require either a custom allocator (jemalloc or
mimalloc) or deferring the WAL sync path, neither of which is scoped for 0.10.1. Deferred to
0.11 for an owner decision on allocator strategy.

## 173. A `UNION` drops the structures inside maps and mixed lists, or reads one part's value with another's shape: CLOSED in 0.10.6

Introduced in 0.10.5 with row 152; **Low** (a driver reads a value of the wrong shape; no data is
changed). Found by the review of PR #154.

`execute_planned_union` in `crates/core-query/src/cypher/exec.rs` merged each part's flat column kinds
(`merge_kinds`) but not the row 152 value kind trees. A deduplicating `UNION` built a fresh
`ResultSet` in `combine_result_sets`, so the trees were lost and `attach_entities` skipped the Tier 2
path: `{node: n}` arrived with `node` as its key. A `UNION ALL` returned the first part's
`ResultSet`, whose trees then applied to every row, so a later part's `{who: m.id}` with `m.id` equal
to a node key was sent as that Node.

**Closed, 0.10.6.** `merge_value_kind_trees` (entity.rs) keeps a column's tree only when both parts
carry the same one, as `merge_kinds` does for the flat kind, and the union sets the merged trees on
the combined result. A part that returns null for the column keeps the column flat, as it already
does for a bare node column. Test: `a_union_keeps_nodes_inside_maps_only_when_every_part_agrees` in
`crates/bolt/tests/structures.rs`.

## 174. A write statement's `RETURN` sends a node inside a value as its key: CLOSED in 0.10.6

Introduced in 0.10.5 with row 152, which covered reads only; **Low**. Found by the review of the
row 173 fix.

`MatchWrite::result` in `crates/core-api/src/db/match_write.rs` projects a `MATCH … SET … RETURN`
with `project_set_return_rows`, which has no read plan, and set only the flat kind of a bare
variable column. `{who: n}`, `[n, 1]`, `coalesce(n, m)` and `{rel: r}` reached Bolt with no value
kind tree, so `attach_entities` skipped them and the node went out as its key.

**Closed, 0.10.6.** `set_write_return_kind_trees` (new, `pub`, in
`crates/core-query/src/cypher/entity.rs`) builds each `RETURN` column's tree with the same
`operand_kind_tree` a read uses, from a scope of the `MATCH`'s variable kinds; a relationship
variable takes the kind of its value column. Test:
`a_set_return_sends_nodes_inside_maps_and_expressions_as_structures` in
`crates/bolt/tests/structures.rs`.

## 175. S3 backup cannot authenticate with an ECS or Fargate task role: CLOSED in 0.10.6

Present in released 0.10.x; **Medium** (backup and restore-on-boot unusable on ECS and Fargate
unless long-lived access keys are stored as a secret, which a compliance review flags). Reported by
a downstream deployment that runs `serve` as a single Fargate task with `MUSHROOMDB_BACKUP_S3_URL`
set.

`build_store_with` built the client with `AmazonS3Builder::new()` and set the access key, secret,
session token, region and endpoint from the environment. object_store 0.11 picks credentials in this
order: explicit keys, then an EKS web identity (which it reads from the environment itself), then a
container task role (only if the builder was given the relative URI), then EC2 instance metadata.
The URI was never passed, so a task with no keys fell through to instance metadata and failed.

**Closed, 0.10.6.** `AWS_CONTAINER_CREDENTIALS_RELATIVE_URI` is passed to the builder as
`ContainerCredentialsRelativeUri`. Explicit keys still take precedence. Not covered: EKS Pod
Identity's `AWS_CONTAINER_CREDENTIALS_FULL_URI`, which object_store 0.11 does not support. Test:
`a_container_task_role_supplies_the_credentials_when_no_keys_are_set` in
`crates/backup/src/store.rs`; `docs/site/self-host.md` documents the credential order.

## 176. Shipped dependencies carried published security advisories: CLOSED in 0.10.7

Present in released 0.10.x; **Medium**. Every binary, wheel and container image is built from the
committed lockfiles, and nothing checked them against the RustSec advisory database. On
2026-12-01, `cargo deny check advisories` (0.22.2) reported against the workspace lockfile:

| Crate | Locked | Advisories | Reached through |
|---|---|---|---|
| rustls | 0.23.43 | RUSTSEC-2026-0285, -0346, -0348, -0349 | `serve --tls-cert`, Bolt TLS, the S3 client |
| rustls-webpki | 0.103.15 | RUSTSEC-2026-0382 | certificate verification in the S3 client |
| webpki-roots | 1.0.9 | RUSTSEC-2026-0381 | the S3 client's bundled roots |
| tokio | 1.53.1 | RUSTSEC-2026-0386 (unsound) | every async path |
| zstd, zstd-safe, zstd-sys | 0.13.3, 7.2.4, 2.0.16 | RUSTSEC-2026-0391, -0398, -0403, -0410 | snapshot compression |
| url | 2.5.8 | RUSTSEC-2026-0592 | the S3 client, the HTTP server |
| parquet | 59.3.0 | RUSTSEC-2026-0595 (unsound) | `export --format parquet` |
| quick-xml | 0.37.5 | RUSTSEC-2026-0194, -0195 | object_store 0.11's S3 response parser |
| bincode | 1.3.3 | RUSTSEC-2025-0141 (unmaintained) | V5 to V7 snapshot payloads, snapshot metadata |

The Python binding's lockfile also carried the zstd advisories, and pyo3 0.26.0 with
RUSTSEC-2026-0176 and -0177.

**Closed, 0.10.7.** Each crate with a fix inside its semver range was updated in both lockfiles;
no manifest changed. Three remain, each listed in `deny.toml` with its reason:

- quick-xml: fixed only in releases object_store 0.11 cannot use. It parses responses from the S3
  endpoint the operator configured, over TLS. Upgrading object_store to 0.14 is owed to 0.11.
- bincode: unmaintained, not vulnerable. It decodes snapshot formats the store already trusts
  (see the trust boundary in `docs/format-stability.md`). Replacing it is a format question for 0.11.
- pyo3 0.26: the two advisories are in `BoundListIterator::nth` / `nth_back`, `BoundTupleIterator`
  and `PyCFunction::new_closure`, none of which the binding calls. Fixed in pyo3 0.29, owed to 0.11.

The 0.11 `policy-gates` CI job runs `cargo deny` on every pull request so this cannot recur unseen.

## 177. Opting in to a 0.10 feature cost a store its reads by commit at its next archive: CLOSED in 0.10.7

Present in released 0.10.0 to 0.10.6; **Medium** (reads by commit and by date into archived
history refused for good; no wrong answer, no other data affected). Found on 2026-12-01 by
`scripts/released-stores.sh`, the 0.11 gate that has released binaries write stores for this
build to open: both the 0.10.0 binary and `main` refused `asof --commit 1` on the snapshotted
store with `commit 1 is out of range; valid range is 0..49`, while `stats` said
`history: complete (nothing pruned)`.

Reproduction with one binary: `mushroomdb demo s`, `mushroomdb query s "CREATE INDEX FOR
(c:Compat) ON (c.rank)"`, `mushroomdb snapshot s`, then `mushroomdb asof s --commit 1 …`.

The archive path writes `wal.genesis` (or `wal.genesis.v11`) only when no `snapshot.bin`
existed before the snapshot, because a truncating snapshot always leaves one and the marker
must never claim a chain a truncation cut. Row 23 added one exception: a snapshot *this handle*
took with the WAL kept (`snapshot_preserved_history`). The flag lives in memory, so the
exception ended with the process. The forced snapshots of opting in to V11 (contract C9) and
to multiplicity are exactly that kind, and V11 opt-in is reached by any 0.10 value type, a
unique constraint or a range index. Each CLI command is its own process, and so is a restarted
server, so the next archive in a new process found the opt-in's `snapshot.bin` and declined.

**Closed, 0.10.7.** A `keep_wal` snapshot now writes the marker under the same conditions an
archiving one does (no snapshot before it that this handle cannot account for, no archive
yet). At that moment the handle can still prove the WAL reaches back to the first write; the
marker carries that proof past the process. What makes the marker false still removes it: a
truncating snapshot and an archive-pruning retention sweep. A store already archived without
the marker is not repaired, as in row 98: nothing in it distinguishes it from a store whose
history a truncation cut.

Tests: `opting_in_to_v11_keeps_reads_by_commit_across_sessions` (`snapshot_v11.rs`, red before
the fix); `opting_in_in_a_prior_session_keeps_the_archive_genesis_chain`,
`a_prior_session_truncating_snapshot_still_refuses_genesis` and
`a_keep_wal_snapshot_after_a_truncation_refuses_genesis` (`multiplicity_declaration.rs`).
`a_prior_session_snapshot_still_refuses_genesis` pinned the old limit and is replaced by the
second; `legacy_store_conservative_no_genesis` (`wal_archives.rs`) now removes the marker a
current `keep_wal` snapshot writes, so it still models a store an older binary left.

## 178. serde_json carried three published security advisories: CLOSED in 0.10.8

Present in released 0.10.x; **Medium**. Three RustSec advisories against serde_json 1.0.151 were
published after 0.10.7 shipped, and the `policy-gates` job (`cargo deny check advisories`) began
failing on every pull request:

| Advisory | What |
|---|---|
| RUSTSEC-2026-0650 | Parsing a `Value` from untrusted input can overflow the stack |
| RUSTSEC-2026-0649 | Deserializing a `RawValue` from a map skips JSON validation |
| RUSTSEC-2026-0659 | A `bool` map key can produce a non-UTF-8 error message |

The HTTP server parses request bodies with serde_json, and the MCP server parses every message
with it, so the first reaches input from the network.

**Closed, 0.10.8.** `cargo update -p serde_json` in both lockfiles (1.0.151 to 1.0.157, which adds
`foldhash` 0.2 to the workspace lockfile). No manifest or source change. This is the case the
`policy-gates` job exists for: an advisory published after a release, found by the next pull request.
