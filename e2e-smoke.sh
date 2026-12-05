#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────
# CogniMesh — E2E Smoke Test (curl-based, no browser needed)
#
# Verifies the full login + dashboard flow works end-to-end.
# Uses cookie jars since JWTs are now in httpOnly cookies.
# ─────────────────────────────────────────────────────────────
set -euo pipefail

API_URL="${API_URL:-http://localhost:3001}"
WEB_URL="${WEB_URL:-http://localhost:3000}"
API="${API_URL}/api/v1"
COOKIE_JAR=$(mktemp)
trap "rm -f $COOKIE_JAR" EXIT

PASS=0
FAIL=0
TOTAL=0

pass() { echo "  ✓ $1"; PASS=$((PASS+1)); TOTAL=$((TOTAL+1)); }
fail() { echo "  ✗ $1"; FAIL=$((FAIL+1)); TOTAL=$((TOTAL+1)); }

test_eq() {
  TOTAL=$((TOTAL+1))
  if [[ "$2" == "$3" ]]; then echo "  ✓ $1"; PASS=$((PASS+1));
  else echo "  ✗ $1 (expected '$3', got '$2')"; FAIL=$((FAIL+1)); fi
}

test_contains() {
  TOTAL=$((TOTAL+1))
  if echo "$2" | grep -q "$3"; then echo "  ✓ $1"; PASS=$((PASS+1));
  else echo "  ✗ $1 (expected to contain '$3')"; FAIL=$((FAIL+1)); fi
}

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  CogniMesh E2E Smoke Tests"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# ─── 1. API Health ────────────────────────────
echo "API Health:"
HEALTH=$(curl -sf "${API_URL}/health" 2>&1 || echo "FAIL")
test_contains "API /health returns ok" "$HEALTH" '"status":"ok"'

# ─── 2. Web Frontend ─────────────────────────
echo ""
echo "Web Frontend:"
LOGIN_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "${WEB_URL}/login")
test_eq "GET /login returns 200" "$LOGIN_STATUS" "200"

LOGIN_HTML=$(curl -sf "${WEB_URL}/login" 2>/dev/null)
test_contains "/login page has email input" "$LOGIN_HTML" 'for="email"'
test_contains "/login page has password input" "$LOGIN_HTML" 'for="current-password"'
test_contains "/login page has sign-in button" "$LOGIN_HTML" 'Sign in'
test_contains "/login page has Google SSO button" "$LOGIN_HTML" 'Continue with Google'

DASHBOARD_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "${WEB_URL}/dashboard")
test_eq "GET /dashboard returns 200 (SSR)" "$DASHBOARD_STATUS" "200"

# ─── 3. Teacher Registration ─────────────────
echo ""
echo "Teacher Registration:"
TS=$(date +%s)
TEACHER_EMAIL="e2e.teacher.${TS}@test.edu"

REG_RESP=$(curl -sf -c "$COOKIE_JAR" "${API}/auth/register/teacher" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"${TEACHER_EMAIL}\",\"password\":\"Test1234!\",\"displayName\":\"E2E Teacher\"}" 2>&1 || echo "FAIL")
test_contains "POST /auth/register/teacher returns expiresIn" "$REG_RESP" 'expiresIn'

# Check httpOnly cookie was set
test_contains "Register sets access_token cookie" "$(cat "$COOKIE_JAR")" 'access_token'

# ─── 4. Teacher Login ────────────────────────
echo ""
echo "Teacher Login:"
> "$COOKIE_JAR"  # Clear cookies
LOGIN_RESP=$(curl -sf -c "$COOKIE_JAR" "${API}/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"${TEACHER_EMAIL}\",\"password\":\"Test1234!\"}" 2>&1 || echo "FAIL")
test_contains "POST /auth/login returns expiresIn" "$LOGIN_RESP" 'expiresIn'
test_contains "Login sets access_token cookie" "$(cat "$COOKIE_JAR")" 'access_token'

# Test /auth/me using cookie
ME_RESP=$(curl -sf -b "$COOKIE_JAR" "${API}/auth/me" 2>&1 || echo "FAIL")
test_contains "GET /auth/me returns teacher role" "$ME_RESP" '"role":"teacher"'

# ─── 5. Wrong Credentials ────────────────────
echo ""
echo "Wrong Credentials:"
BAD_RESP=$(curl -s -o /dev/null -w "%{http_code}" "${API}/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"nonexistent@test.edu","password":"wrongpass"}')
test_eq "Wrong credentials returns 401" "$BAD_RESP" "401"

# ─── 6. Student Registration + Login ─────────
echo ""
echo "Student Registration:"
STUDENT_EMAIL="e2e.student.${TS}@test.edu"
> "$COOKIE_JAR"  # Clear cookies

SREG_RESP=$(curl -sf -c "$COOKIE_JAR" "${API}/auth/register/student" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"${STUDENT_EMAIL}\",\"password\":\"Test1234!\",\"displayName\":\"E2E Student\",\"gradeLevel\":\"2\"}" 2>&1 || echo "FAIL")
test_contains "POST /auth/register/student returns expiresIn" "$SREG_RESP" 'expiresIn'

# Login as student
> "$COOKIE_JAR"
SLOGIN_RESP=$(curl -sf -c "$COOKIE_JAR" "${API}/auth/login" \
  -H 'Content-Type: application/json' \
  -d "{\"email\":\"${STUDENT_EMAIL}\",\"password\":\"Test1234!\"}" 2>&1 || echo "FAIL")
test_contains "Student login returns expiresIn" "$SLOGIN_RESP" 'expiresIn'

# Verify student identity
SME_RESP=$(curl -sf -b "$COOKIE_JAR" "${API}/auth/me" 2>&1 || echo "FAIL")
test_contains "Student /auth/me returns student role" "$SME_RESP" '"role":"student"'
test_contains "Student /auth/me returns studentId" "$SME_RESP" '"studentId"'

# ─── 7. Auth Guard (no token = 401) ──────────
echo ""
echo "Auth Guard:"
NOAUTH_STATUS=$(curl -s -o /dev/null -w "%{http_code}" "${API}/auth/me")
test_eq "GET /auth/me without token returns 401" "$NOAUTH_STATUS" "401"

# ─── 8. Gamification ─────────────────────────
echo ""
echo "Gamification:"
BADGES_RESP=$(curl -sf -b "$COOKIE_JAR" "${API}/gamification/badges" 2>&1 || echo "FAIL")
test_contains "GET /gamification/badges returns data" "$BADGES_RESP" '"data"'

# ─── 9. Curriculum ───────────────────────────
echo ""
echo "Curriculum:"
STUDENT_ID=$(echo "$SME_RESP" | python3 -c "import sys,json; print(json.load(sys.stdin)['data']['studentId'])" 2>/dev/null || echo "")
if [[ -n "$STUDENT_ID" ]]; then
  TREE_RESP=$(curl -sf -b "$COOKIE_JAR" "${API}/curriculum/tree/${STUDENT_ID}?subject=math&gradeLevel=2" 2>&1 || echo "FAIL")
  test_contains "GET /curriculum/tree returns nodes" "$TREE_RESP" '"nodes"'
else
  fail "Could not extract studentId for curriculum test"
fi

# ─── 10. Rate Limiting ───────────────────────
echo ""
echo "Rate Limiting:"
RL_RESP=$(curl -si "${API}/auth/login" \
  -H 'Content-Type: application/json' \
  -d '{"email":"x@x.com","password":"x"}' 2>/dev/null | grep -i "RateLimit" | head -1)
test_contains "Rate limit headers present" "$RL_RESP" "RateLimit"

# ─── 11. Security: httpOnly cookies ──────────
echo ""
echo "Security:"
# Verify access_token cookie is httpOnly (HttpOnly flag in cookie jar)
test_contains "access_token cookie is httpOnly" "$(cat "$COOKIE_JAR")" '#HttpOnly_'

# ─── Summary ─────────────────────────────────
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "  Results: ${PASS} passed, ${FAIL} failed (${TOTAL} total)"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

[[ $FAIL -eq 0 ]] && exit 0 || exit 1
