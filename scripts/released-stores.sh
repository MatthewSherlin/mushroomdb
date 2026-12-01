#!/usr/bin/env bash
# released-stores.sh: a store written by a released binary opens under this
# build and answers every query the way the release that wrote it did.
#
# This is the "Your stores" promise in docs/site/compatibility.md. The golden
# fixtures in crates/core-api/tests pin the decoders; this pins the whole path a
# user takes: a real released binary writes a store through the CLI (demo data,
# rule-derived edges, a unique constraint, a range index, the 0.10 value types
# and a relationship property), then this build opens it.
#
# Usage: released-stores.sh <new-binary> <released-binary>...
#
# For each released binary it builds two stores: one whose last writes sit in
# the WAL past the demo's snapshot ("tail"), and one snapshotted after them
# ("snap"). Each store answers QUERIES under the released binary first, then
# under the new one; the two transcripts must be byte-identical. The new binary
# must then pass `verify`, refuse a write the unique constraint forbids, and
# accept an ordinary write. Exits 1 at the first difference, printing the diff.
set -euo pipefail

if [[ $# -lt 2 ]]; then
  echo "usage: released-stores.sh <new-binary> <released-binary>..." >&2
  exit 2
fi
NEW="$1"
shift
WORK="$(mktemp -d "${TMPDIR:-/tmp}/released-stores.XXXXXX")"
trap 'rm -rf "$WORK"' EXIT

WRITES=(
  "CREATE CONSTRAINT compat_code FOR (c:Compat) REQUIRE c.code IS UNIQUE"
  "CREATE INDEX FOR (c:Compat) ON (c.rank)"
  "CREATE (a:Compat {id: 'c1', code: 'A', rank: 3, born: date('2024-02-29'), at: datetime('2025-06-01T12:30:00Z'), local: localdatetime('2025-06-01T08:00:00'), span: duration('P1DT2H'), tags: ['x', 'y']})-[:LINKS {w: 0.5, since: date('2023-01-01')}]->(b:Compat {id: 'c2', code: 'B', rank: 7})"
  "MATCH (p:Person {id: 'person-01'}) SET p.skills = ['compat-only']"
  "MATCH (p:Person {id: 'person-30'}) DETACH DELETE p"
)

QUERIES=(
  "MATCH (n) RETURN count(n) AS nodes"
  "MATCH ()-[r]->() RETURN count(r) AS edges"
  "MATCH (n) RETURN labels(n) AS l, count(*) AS c ORDER BY c DESC, l"
  "MATCH ()-[r]->() RETURN type(r) AS t, count(*) AS c ORDER BY t"
  "MATCH (a:Compat)-[r:LINKS]->(b) RETURN a.id, a.born, a.at, a.local, a.span, a.tags, r.w, r.since, b.code ORDER BY a.id"
  "MATCH (c:Compat) WHERE c.rank > 2 RETURN c.id ORDER BY c.id"
  "MATCH (c:Compat {code: 'B'}) RETURN c.id"
  "MATCH (p:Person)-[r:FIT]->(o:Project) RETURN p.id, o.id, r.score ORDER BY p.id, o.id"
  "MATCH (p:Person)-[r:SIMILAR]->(q:Person) RETURN p.id, q.id ORDER BY p.id, q.id"
)

# Every query, then reads as of two past commits, so the history files are
# read too.
transcript() {
  local bin="$1" store="$2" q
  for q in "${QUERIES[@]}"; do
    printf '>>> %s\n' "$q"
    "$bin" query "$store" "$q" 2>&1 || printf '(exit %s)\n' "$?"
  done
  for c in 1 5; do
    printf '>>> asof --commit %s\n' "$c"
    "$bin" asof "$store" --commit "$c" --query "MATCH ()-[r]->() RETURN type(r) AS t, count(*) AS c ORDER BY t" 2>&1 \
      || printf '(exit %s)\n' "$?"
  done
}

for OLD in "$@"; do
  version="$("$OLD" --version)"
  echo "== $version"
  base="$WORK/$(tr ' ' '-' <<<"$version")"
  mkdir -p "$base"
  "$OLD" demo "$base/tail" >/dev/null
  for w in "${WRITES[@]}"; do
    "$OLD" query "$base/tail" "$w" >/dev/null
  done
  cp -R "$base/tail" "$base/snap"
  "$OLD" snapshot "$base/snap" >/dev/null

  for kind in tail snap; do
    store="$base/$kind"
    transcript "$OLD" "$store" >"$base/$kind.old.txt"
    transcript "$NEW" "$store" >"$base/$kind.new.txt"
    if ! diff -u "$base/$kind.old.txt" "$base/$kind.new.txt"; then
      echo "FAIL: $version $kind store answers differently under this build" >&2
      exit 1
    fi
    "$NEW" verify "$store" >/dev/null
    if "$NEW" query "$store" "CREATE (:Compat {id: 'dup', code: 'A'})" >/dev/null 2>&1; then
      echo "FAIL: $version $kind store: the unique constraint did not survive the upgrade" >&2
      exit 1
    fi
    "$NEW" query "$store" "CREATE (:Compat {id: 'c3', code: 'C', rank: 9})" >/dev/null
    got="$("$NEW" query "$store" "MATCH (c:Compat) WHERE c.rank > 2 RETURN count(c) AS n")"
    if ! grep -q 'n=3' <<<"$got"; then
      echo "FAIL: $version $kind store: a write after the upgrade reads back wrong:" >&2
      echo "$got" >&2
      exit 1
    fi
    echo "ok: $version $kind ($(grep -c '^>>>' "$base/$kind.new.txt") reads identical)"
  done
done
