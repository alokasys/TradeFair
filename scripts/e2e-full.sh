#!/usr/bin/env bash
# The full Playwright suite (desktop, phone and tablet) against the stack that
# ./start-local.sh runs. It takes about 45 minutes, so a pass is recorded for
# the exact working tree it ran on, and pre-commit lets commits made from that
# same tree through without running it again.
#
#   scripts/e2e-full.sh           run the suite and record a pass
#   scripts/e2e-full.sh --check   exit 0 if this working tree already passed
#
# Markdown, docs/, .qwen/ and .claude/ don't count toward "the same tree",
# because they don't change what the app does.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

passes="$(git rev-parse --git-common-dir)/e2e-passed"

# The working tree as one git tree hash, built in a throwaway index from the
# files themselves, so neither HEAD nor what's staged affects it.
tree() {
  local index
  index=$(mktemp)
  rm -f "$index"
  GIT_INDEX_FILE="$index" git add -A -- . ':!*.md' ':!docs/' ':!.qwen/' ':!.claude/'
  GIT_INDEX_FILE="$index" git write-tree
  rm -f "$index"
}

if [ "${1:-}" = "--check" ]; then
  [ -f "$passes" ] && grep -qx "$(tree)" "$passes"
  exit
fi

# The stack serves the main checkout, so a run from a linked worktree would
# test the main checkout's code, not this one's.
if [ "$(git rev-parse --git-dir)" != "$(git rev-parse --git-common-dir)" ]; then
  echo "e2e-full: run this in the main checkout, which ./start-local.sh serves, not in a worktree." >&2
  exit 1
fi
if ! curl -sf -o /dev/null http://localhost:3001/health || ! curl -s -o /dev/null http://localhost:3000; then
  echo "e2e-full: the local stack isn't answering. Start it with ./start-local.sh, then try again." >&2
  exit 1
fi

# A Playwright bump can need new browser builds. Without them every test of
# that browser fails in 0 ms, after the whole run. Installing does nothing when
# they're already there.
(cd apps/web && npx playwright install chromium webkit)

before=$(tree)
(cd apps/web && npx playwright test)
# A file edited during the run means the pass belongs to no tree.
if [ "$(tree)" != "$before" ]; then
  echo "e2e-full: files changed during the run, so no pass was recorded. Run it again." >&2
  exit 1
fi
{ [ -f "$passes" ] && tail -n 19 "$passes"; echo "$before"; } > "$passes.tmp" && mv "$passes.tmp" "$passes"
echo "e2e-full: passed; recorded for this working tree."
