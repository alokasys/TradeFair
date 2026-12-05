#!/usr/bin/env bash
# Start-of-work check: is main green on GitHub, are the hooks installed, and is
# anything uncommitted, unpushed or new from someone else. Read-only.
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

git fetch --quiet origin 2>/dev/null || echo "preflight: couldn't reach origin, so the comparison below may be stale"

branch=$(git rev-parse --abbrev-ref HEAD)
read -r ahead behind < <(git rev-list --left-right --count HEAD...origin/main)
echo "Branch $branch: $ahead ahead, $behind behind origin/main"
[ "$behind" -gt 0 ] && echo "  → pull before starting: git pull --ff-only"

if [ "$(git config core.hooksPath)" = ".githooks" ]; then
  echo "Git hooks: installed"
else
  echo "Git hooks: NOT installed → run: git config core.hooksPath .githooks (npm install also does it)"
fi

dirty=$(git status --short)
if [ -n "$dirty" ]; then
  echo "Uncommitted changes (someone may be mid-task; don't commit them as yours):"
  head -15 <<<"$dirty" | sed 's/^/  /'
fi

echo "Latest commits on origin/main:"
git log --format='  %h %ad %an — %s' --date=short -5 origin/main | cut -c1-120

if command -v gh >/dev/null 2>&1; then
  echo "CI on main (newest first):"
  gh run list --workflow ci.yml --branch main --limit 3 \
    --json conclusion,status,headSha,displayTitle \
    -q '.[] | "  \(.conclusion // .status) \(.headSha[0:7]) \(.displayTitle[0:80])"' 2>/dev/null ||
    echo "  (couldn't query GitHub)"
  latest=$(gh run list --workflow ci.yml --branch main --limit 1 --json conclusion -q '.[0].conclusion' 2>/dev/null)
  [ "$latest" = "failure" ] && echo "  → main is RED. Fix CI before starting anything else."
fi
exit 0
