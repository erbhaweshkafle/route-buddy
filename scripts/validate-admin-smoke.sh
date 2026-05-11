#!/bin/bash
# Smoke-tests the admin endpoints against seeded data.
# Prereq: mongo + postgres + redis running; `npm run seed` already completed.
set -e
cd "$(dirname "$0")/../backend"

pkill -f 'tsx.*server.ts' 2>/dev/null || true
sleep 1

nohup npx tsx src/server.ts > /tmp/backend.log 2>&1 &
BACKEND_PID=$!

for i in $(seq 1 30); do
  if curl -sf http://127.0.0.1:4000/api/v1/health > /dev/null; then
    echo "backend up after ${i}s"; break
  fi
  sleep 1
done

if ! curl -sf http://127.0.0.1:4000/api/v1/health > /dev/null; then
  echo "!! backend never came up"; tail -40 /tmp/backend.log; kill $BACKEND_PID 2>/dev/null; exit 1
fi

PASSED=0; FAILED=0
pass() { echo "PASS: $1"; PASSED=$((PASSED+1)); }
fail() { echo "FAIL: $1"; FAILED=$((FAILED+1)); }
check() { [ "$2" = "$3" ] && pass "$1 ($3)" || fail "$1 expected=$2 actual=$3"; }

# Admin login
LOGIN=$(curl -s -X POST http://127.0.0.1:4000/api/v1/auth/login -H 'content-type: application/json' -d '{"email":"admin@routebuddy.app","password":"admin123"}')
ROLE=$(echo "$LOGIN" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['user']['role'])" 2>/dev/null || echo '')
check "admin role" "admin" "$ROLE"
ACCESS=$(echo "$LOGIN" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['tokens']['accessToken'])" 2>/dev/null || echo '')

# Non-admin must be forbidden
DLOGIN=$(curl -s -X POST http://127.0.0.1:4000/api/v1/auth/login -H 'content-type: application/json' -d '{"email":"driver1@routebuddy.app","password":"driver123"}')
DACCESS=$(echo "$DLOGIN" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['tokens']['accessToken'])" 2>/dev/null || echo '')
FORBIDDEN=$(curl -s -o /dev/null -w "%{http_code}" -H "Authorization: Bearer $DACCESS" 'http://127.0.0.1:4000/api/v1/admin/users')
check "driver forbidden from /admin" "403" "$FORBIDDEN"

# Users
USERS=$(curl -s -H "Authorization: Bearer $ACCESS" 'http://127.0.0.1:4000/api/v1/admin/users?page=1&limit=5')
U_TOTAL=$(echo "$USERS" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['total'])" 2>/dev/null || echo '')
[ "${U_TOTAL:-0}" -ge 16 ] && pass "users total >= 16 ($U_TOTAL)" || fail "users total" "$U_TOTAL"

# Parcels
PARC=$(curl -s -H "Authorization: Bearer $ACCESS" 'http://127.0.0.1:4000/api/v1/admin/parcels?page=1&limit=5')
P_TOTAL=$(echo "$PARC" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['total'])" 2>/dev/null || echo '')
P_POP=$(echo "$PARC" | python3 -c "import sys,json;d=json.load(sys.stdin);print('yes' if d['data']['items'][0]['user'] and d['data']['items'][0]['user'].get('fullName') else 'no')" 2>/dev/null || echo '')
[ "${P_TOTAL:-0}" -ge 150 ] && pass "parcels total >= 150 ($P_TOTAL)" || fail "parcels total" "$P_TOTAL"
check "parcels populated with user" "yes" "$P_POP"

# Parcels filter by status
P_DELIV=$(curl -s -H "Authorization: Bearer $ACCESS" 'http://127.0.0.1:4000/api/v1/admin/parcels?status=delivered' | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['total'])" 2>/dev/null || echo '')
[ "${P_DELIV:-0}" -gt 0 ] && pass "parcels status=delivered >0 ($P_DELIV)" || fail "parcels delivered filter" "$P_DELIV"

# Subscriptions
SUBS=$(curl -s -H "Authorization: Bearer $ACCESS" 'http://127.0.0.1:4000/api/v1/admin/subscriptions')
S_TOTAL=$(echo "$SUBS" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['total'])" 2>/dev/null || echo '')
[ "${S_TOTAL:-0}" -ge 1 ] && pass "subscriptions total ($S_TOTAL)" || fail "subs total" "$S_TOTAL"

# Ads
ADS=$(curl -s -H "Authorization: Bearer $ACCESS" 'http://127.0.0.1:4000/api/v1/admin/ads')
A_TOTAL=$(echo "$ADS" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['total'])" 2>/dev/null || echo '')
[ "${A_TOTAL:-0}" -ge 2 ] && pass "ads total >= 2 ($A_TOTAL)" || fail "ads total" "$A_TOTAL"

# Logs
LOGS=$(curl -s -H "Authorization: Bearer $ACCESS" 'http://127.0.0.1:4000/api/v1/admin/logs?limit=5')
L_TOTAL=$(echo "$LOGS" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['total'])" 2>/dev/null || echo '')
[ "${L_TOTAL:-0}" -ge 100 ] && pass "logs total >= 100 ($L_TOTAL)" || fail "logs total" "$L_TOTAL"

# Analytics
ANA=$(curl -s -H "Authorization: Bearer $ACCESS" 'http://127.0.0.1:4000/api/v1/admin/analytics')
TOTAL_USERS=$(echo "$ANA" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['kpis']['totalUsers'])" 2>/dev/null || echo '')
TOTAL_PARCELS=$(echo "$ANA" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['kpis']['totalParcels'])" 2>/dev/null || echo '')
MRR=$(echo "$ANA" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['kpis']['mrrUsd'])" 2>/dev/null || echo '')
[ "${TOTAL_USERS:-0}" -ge 16 ] && pass "analytics totalUsers" || fail "analytics totalUsers" "$TOTAL_USERS"
[ "${TOTAL_PARCELS:-0}" -ge 150 ] && pass "analytics totalParcels" || fail "analytics totalParcels" "$TOTAL_PARCELS"
[ "${MRR:-0}" -ge 0 ] && pass "analytics mrrUsd ($MRR)" || fail "analytics mrrUsd" "$MRR"

# Ad CRUD end-to-end
NEW_AD=$(curl -s -X POST -H "Authorization: Bearer $ACCESS" -H 'content-type: application/json' \
  -d '{"title":"Smoke test ad","placement":"banner","active":true,"priority":1}' \
  http://127.0.0.1:4000/api/v1/admin/ads)
AD_ID=$(echo "$NEW_AD" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['ad']['id'])" 2>/dev/null || echo '')
[ -n "$AD_ID" ] && pass "ad created ($AD_ID)" || fail "ad create" "$NEW_AD"

UP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X PUT -H "Authorization: Bearer $ACCESS" -H 'content-type: application/json' \
  -d '{"active":false}' http://127.0.0.1:4000/api/v1/admin/ads/$AD_ID)
check "ad update" "200" "$UP_CODE"

DEL_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE -H "Authorization: Bearer $ACCESS" \
  http://127.0.0.1:4000/api/v1/admin/ads/$AD_ID)
check "ad delete" "200" "$DEL_CODE"

echo "============================="
echo "PASSED=$PASSED  FAILED=$FAILED"
echo "============================="

kill $BACKEND_PID 2>/dev/null
wait 2>/dev/null || true
exit $FAILED
