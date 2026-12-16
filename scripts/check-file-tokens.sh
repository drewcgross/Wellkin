#!/bin/sh
# File-size gate. POSIX sh (not Node/TS) so it runs in the Git for Windows hook shell and CI unchanged.
# Fails when a file is too big for an agent to read and edit in one go.
# Tokens are estimated as bytes / 4, which is close enough for code and prose.
# Usage: sh scripts/check-file-tokens.sh <file>...
# The pre-commit hook passes the staged files, so a file over the limit fails
# the commit the first time it is touched.

MAX_TOKENS=5000
BYTES_PER_TOKEN=4

# The IGNORED patterns below are for case, not for the shell to expand.
set -f

# Shell glob patterns for files a tool writes and nobody edits by hand:
# lockfiles, migration snapshots, build output, vendored code (MSW's generated worker), generated sources (*.gen.ts,
# the OpenAPI document `pnpm api:update` writes).
IGNORED='*mockServiceWorker.js */migrations/meta/*_snapshot.json *.gen.ts */openapi.json *pnpm-lock.yaml *package-lock.json *yarn.lock *Cargo.lock *poetry.lock *uv.lock *go.sum'

is_ignored() {
  for pattern in $IGNORED; do
    # shellcheck disable=SC2254
    case $1 in $pattern) return 0 ;; esac
  done
  return 1
}

oversized=""
for file in "$@"; do
  [ -f "$file" ] || continue
  [ -L "$file" ] && continue
  is_ignored "$file" && continue
  # grep -I treats a binary file as a non-match. Empty files are skipped too.
  grep -Iq . "$file" || continue
  bytes=$(wc -c <"$file")
  tokens=$(((bytes + BYTES_PER_TOKEN - 1) / BYTES_PER_TOKEN))
  if [ "$tokens" -gt "$MAX_TOKENS" ]; then
    oversized="$oversized
  $file: ~$tokens tokens"
  fi
done

[ -z "$oversized" ] && exit 0

cat >&2 <<EOF
These files are over $MAX_TOKENS tokens (bytes / $BYTES_PER_TOKEN):$oversized

Split each file before you commit. Do not delete code or squash it onto fewer
lines to get under the limit.

How to split:
- Find the seams. Look for groups of functions, types, or tests that change
  together and share little with the rest of the file. Each group becomes a
  file behind the module's existing interface.
- Entry layers (HTTP handlers, CLI commands, UI routes): keep only the
  translation in the entry file. Move business logic into the module that
  owns it.
- Logic already in a module: split it into more internal files. Keep the
  module's public entry points small.
- Tests: split by the behaviour under test, one file per area. Move shared
  fixtures into a fixtures file beside them.
- Scripts and seed data: move large data literals into their own files.

When you are done, run the check command and commit again.
EOF
exit 1
