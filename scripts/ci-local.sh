#!/usr/bin/env bash
# Runs the steps of the `checks` job in .github/workflows/ci.yml, in the same
# order, against the working tree. Keep the two in sync. The pre-push hook runs
# this. CI's `images` and `e2e` jobs run only on GitHub: they need Docker and
# the full stack.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

step() { printf '\n▶ %s\n' "$1"; }

# CI installs the engine's requirements into its own Python; locally the
# system python3 usually lacks them, so prefer the engine's virtualenv.
find_python() {
  local py
  for py in "$PWD"/services/adaptive-engine/.venv/bin/python "$PWD"/services/adaptive-engine/.venv-*/bin/python python3 python; do
    if command -v "$py" >/dev/null 2>&1 && "$py" -c 'import pytest, fastapi' >/dev/null 2>&1; then
      command -v "$py"
      return
    fi
  done
  echo "ci-local: no Python with the adaptive engine's requirements. Create one with:" >&2
  echo "  python3 -m venv services/adaptive-engine/.venv && services/adaptive-engine/.venv/bin/pip install -r services/adaptive-engine/requirements.txt" >&2
  return 1
}
PY=$(find_python)

step "Build"
npx turbo run build --filter=@cognimesh/shared-types --filter=@cognimesh/api --output-logs=errors-only

step "Build web (static export, as deployed)"
web_log=$(mktemp)
if ! (cd apps/web && STATIC_EXPORT=1 NEXT_PUBLIC_API_URL=https://api.invalid/api/v1 npm run build) >"$web_log" 2>&1; then
  cat "$web_log"
  exit 1
fi

step "Typecheck & lint"
npx turbo run typecheck --output-logs=errors-only
npx turbo run lint --output-logs=errors-only

step "API unit tests"
npx turbo run test:unit --output-logs=errors-only

step "Adaptive engine tests"
(cd services/adaptive-engine && "$PY" -m pytest tests -q)

step "Verify question bank content"
out=$(mktemp)
trap 'rm -f "$out"' EXIT
if ! npm run db:verify --workspace=@cognimesh/api --silent >"$out" 2>&1; then
  cat "$out"
  exit 1
fi
# The thousands of per-item reading-level and near-duplicate warnings are
# informational; show the summary only.
grep -vE '^  \[' "$out"

printf '\n✔ ci-local: every CI check passed\n'
