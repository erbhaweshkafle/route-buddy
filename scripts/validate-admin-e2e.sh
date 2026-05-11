#!/bin/bash
# End-to-end smoke: seeded backend + admin dev build loading and authed.
# Runs:
#   - boots the backend against the seeded DB
#   - boots the admin vite dev server on :5173
#   - verifies the admin /login route returns 200 HTML
#   - verifies the admin bundle can reach /api/v1 via the vite proxy
#     using the seeded admin credentials
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/../backend"
ADMIN_DIR="$SCRIPT_DIR/../admin"

pkill -f 'tsx.*server.ts' 2>/dev/null || true
pkill -f 'vite.*5173' 2>/dev/null || true
sleep 1

cd "$BACKEND_DIR"
nohup npx tsx src/server.ts > /tmp/backend.log 2>&1 &
BP=$!
for i in $(seq 1 30); do curl -sf http://127.0.0.1:4000/api/v1/health >/dev/null && break; sleep 1; done

cd "$ADMIN_DIR"
nohup npx vite --host --port 5173 > /tmp/admin.log 2>&1 &
AP=$!
for i in $(seq 1 30); do curl -sf http://127.0.0.1:5173/ -o /dev/null && break; sleep 1; done

PASSED=0; FAILED=0
pass() { echo "PASS: $1"; PASSED=$((PASSED+1)); }
fail() { echo "FAIL: $1"; FAILED=$((FAILED+1)); }

# 1. Admin dev page serves
HTML_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:5173/login)
[ "$HTML_CODE" = "200" ] && pass "admin /login serves 200" || fail "admin /login expected 200 got $HTML_CODE"

# 2. Vite proxy forwards /api to the backend
PROXY=$(curl -s http://127.0.0.1:5173/api/v1/subscriptions/plans)
echo "$PROXY" | grep -q '"success":true' && pass "vite proxy /api works" || fail "vite proxy failed: $PROXY"

# 3. Admin login via proxy with seeded creds
LOGIN=$(curl -s -X POST http://127.0.0.1:5173/api/v1/auth/login -H 'content-type: application/json' -d '{"email":"admin@routebuddy.app","password":"admin123"}')
ACCESS=$(echo "$LOGIN" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['tokens']['accessToken'])" 2>/dev/null || echo '')
[ -n "$ACCESS" ] && pass "admin login via proxy" || fail "admin login via proxy: $LOGIN"

# 4. Analytics summary via proxy
ANA=$(curl -s -H "Authorization: Bearer $ACCESS" http://127.0.0.1:5173/api/v1/admin/analytics)
TOTAL_USERS=$(echo "$ANA" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['kpis']['totalUsers'])" 2>/dev/null || echo '')
[ -n "$TOTAL_USERS" ] && [ "$TOTAL_USERS" -ge 16 ] && pass "analytics via proxy ($TOTAL_USERS users)" || fail "analytics: $ANA"

echo "============================="
echo "PASSED=$PASSED  FAILED=$FAILED"
echo "============================="

kill $BP 2>/dev/null || true
kill $AP 2>/dev/null || true
wait 2>/dev/null || true
exit $FAILED
