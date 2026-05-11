#!/bin/bash
# Runtime validation. Starts the backend, exercises every critical path,
# tears everything down, exits non-zero on any failure.
set -e
cd "$(dirname "$0")/../backend"

pkill -f 'tsx.*server.ts' 2>/dev/null || true
sleep 1

nohup npx tsx src/server.ts > /tmp/backend.log 2>&1 &
BACKEND_PID=$!
echo "backend PID=$BACKEND_PID"

for i in $(seq 1 30); do
  if curl -sf http://127.0.0.1:4000/api/v1/health > /tmp/health.json; then
    echo "backend up after ${i}s"; break
  fi
  sleep 1
done

if ! curl -sf http://127.0.0.1:4000/api/v1/health > /tmp/health.json; then
  echo "!! backend never came up"; tail -60 /tmp/backend.log; kill $BACKEND_PID 2>/dev/null; exit 1
fi

PASSED=0; FAILED=0
pass() { echo "PASS: $1"; PASSED=$((PASSED+1)); }
fail() { echo "FAIL: $1"; FAILED=$((FAILED+1)); }
check() { [ "$2" = "$3" ] && pass "$1 ($3)" || fail "$1 expected=$2 actual=$3"; }

echo "=== [1] /health ==="; cat /tmp/health.json | python3 -m json.tool

echo; echo "=== [2] register ==="
EMAIL="driver$(date +%s)@example.com"
REG=$(curl -s -w "\n%{http_code}" -X POST http://127.0.0.1:4000/api/v1/auth/register -H 'content-type: application/json' -d "{\"email\":\"$EMAIL\",\"password\":\"testpass123\",\"fullName\":\"Driver One\"}")
REG_BODY=$(echo "$REG" | head -n -1); REG_CODE=$(echo "$REG" | tail -n 1)
check "register status" "201" "$REG_CODE"
ACCESS=$(echo "$REG_BODY" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['tokens']['accessToken'])")
REFRESH=$(echo "$REG_BODY" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['tokens']['refreshToken'])")
[ -n "$ACCESS" ] && pass "access token issued" || fail "no access token"

echo; echo "=== [3] conflict on dup register ==="
DUP=$(curl -s -o /dev/null -w "%{http_code}" -X POST http://127.0.0.1:4000/api/v1/auth/register -H 'content-type: application/json' -d "{\"email\":\"$EMAIL\",\"password\":\"testpass123\"}")
check "duplicate" "409" "$DUP"

echo; echo "=== [4] login ==="
LOGIN=$(curl -s -X POST http://127.0.0.1:4000/api/v1/auth/login -H 'content-type: application/json' -d "{\"email\":\"$EMAIL\",\"password\":\"testpass123\"}")
ACCESS=$(echo "$LOGIN" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['tokens']['accessToken'])")
REFRESH=$(echo "$LOGIN" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['tokens']['refreshToken'])")

echo; echo "=== [5] profile ==="
PROF_CODE=$(curl -s -o /tmp/profile.json -w "%{http_code}" -H "authorization: Bearer $ACCESS" http://127.0.0.1:4000/api/v1/users/profile)
check "profile" "200" "$PROF_CODE"

echo; echo "=== [6] refresh rotation ==="
R1=$(curl -s -X POST http://127.0.0.1:4000/api/v1/auth/refresh -H 'content-type: application/json' -d "{\"refreshToken\":\"$REFRESH\"}")
NEW_REFRESH=$(echo "$R1" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['tokens']['refreshToken'])" 2>/dev/null || echo '')
[ -n "$NEW_REFRESH" ] && [ "$NEW_REFRESH" != "$REFRESH" ] && pass "refresh rotated" || fail "refresh not rotated"

echo; echo "=== [7] replay old refresh rejected ==="
REPLAY=$(curl -s -o /dev/null -w "%{http_code}" -X POST http://127.0.0.1:4000/api/v1/auth/refresh -H 'content-type: application/json' -d "{\"refreshToken\":\"$REFRESH\"}")
check "replay rejected" "401" "$REPLAY"

echo; echo "=== [8] OTP stub ==="
PHONE="+141055512$(printf '%02d' $((RANDOM%100)))"
OTP_SEND=$(curl -s -X POST http://127.0.0.1:4000/api/v1/auth/send-otp -H 'content-type: application/json' -d "{\"phone\":\"$PHONE\"}")
echo "$OTP_SEND"
DEV_CODE=$(echo "$OTP_SEND" | python3 -c "import sys,json;print(json.load(sys.stdin)['data'].get('devCode',''))")
[ -n "$DEV_CODE" ] && pass "OTP stub devCode" || fail "no devCode"
OTP_VER=$(curl -s -X POST http://127.0.0.1:4000/api/v1/auth/verify-otp -H 'content-type: application/json' -d "{\"phone\":\"$PHONE\",\"code\":\"$DEV_CODE\"}")
OTP_UID=$(echo "$OTP_VER" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['user']['id'])" 2>/dev/null || echo '')
[ -n "$OTP_UID" ] && pass "OTP verify" || fail "OTP verify: $OTP_VER"

echo; echo "=== [9] Google stub ==="
G=$(curl -s -X POST http://127.0.0.1:4000/api/v1/auth/google -H 'content-type: application/json' -d '{"idToken":"stub:gdriver@example.com"}')
G_ID=$(echo "$G" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['user']['id'])" 2>/dev/null || echo '')
[ -n "$G_ID" ] && pass "Google stub login" || fail "Google stub: $G"

echo; echo "=== [10] parcels ==="
P1=$(curl -s -X POST http://127.0.0.1:4000/api/v1/parcels -H "authorization: Bearer $ACCESS" -H 'content-type: application/json' -d '{"address":"Monaco Casino","latitude":43.73955,"longitude":7.42717}')
PID1=$(echo "$P1" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['parcel']['id'])" 2>/dev/null || echo '')
P2=$(curl -s -X POST http://127.0.0.1:4000/api/v1/parcels -H "authorization: Bearer $ACCESS" -H 'content-type: application/json' -d '{"address":"Port de Monaco","latitude":43.73245,"longitude":7.41337}')
PID2=$(echo "$P2" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['parcel']['id'])" 2>/dev/null || echo '')
[ -n "$PID1" ] && [ -n "$PID2" ] && pass "two parcels created" || fail "parcels: $P1 | $P2"

echo; echo "=== [11] OSRM route generation ==="
RT=$(curl -s -X POST http://127.0.0.1:4000/api/v1/routes/generate -H "authorization: Bearer $ACCESS" -H 'content-type: application/json' -d "{\"parcelIds\":[\"$PID1\",\"$PID2\"],\"returnToStart\":false}")
ROUTE_ID=$(echo "$RT" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['route']['id'])" 2>/dev/null || echo '')
TOTAL_DIST=$(echo "$RT" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['route']['totalDistance'])" 2>/dev/null || echo '')
[ -n "$ROUTE_ID" ] && [ -n "$TOTAL_DIST" ] && pass "route generated (dist=${TOTAL_DIST}m id=$ROUTE_ID)" || fail "route: $RT"

echo; echo "=== [12] route cache hit ==="
RT2=$(curl -s -X POST http://127.0.0.1:4000/api/v1/routes/generate -H "authorization: Bearer $ACCESS" -H 'content-type: application/json' -d "{\"parcelIds\":[\"$PID1\",\"$PID2\"],\"returnToStart\":false}")
ROUTE_ID2=$(echo "$RT2" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['route']['id'])" 2>/dev/null || echo '')
[ "$ROUTE_ID" = "$ROUTE_ID2" ] && pass "cache hit returned same route id" || fail "cache miss: $ROUTE_ID vs $ROUTE_ID2"

echo; echo "=== [13] redis has route cache key ==="
docker exec rb-redis redis-cli --scan --pattern "route:*" | head -5

echo; echo "=== [14] plans ==="
PLANS_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:4000/api/v1/subscriptions/plans)
check "plans public" "200" "$PLANS_CODE"

echo; echo "=== [15] stripe stub upgrade ==="
UP=$(curl -s -X POST http://127.0.0.1:4000/api/v1/subscriptions/upgrade -H "authorization: Bearer $ACCESS" -H 'content-type: application/json' -d '{"plan":"premium"}')
echo "$UP" | python3 -m json.tool
UP_PLAN=$(echo "$UP" | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['user']['subscriptionPlan'])" 2>/dev/null || echo '')
check "stripe stub upgrade plan" "premium" "$UP_PLAN"

echo; echo "=== [16] ads — premium gets 0 ==="
ADS_P=$(curl -s -H "authorization: Bearer $ACCESS" 'http://127.0.0.1:4000/api/v1/ads?placement=banner')
ADS_P_LEN=$(echo "$ADS_P" | python3 -c "import sys,json;print(len(json.load(sys.stdin)['data']['ads']))" 2>/dev/null || echo '')
check "premium 0 ads" "0" "$ADS_P_LEN"

echo; echo "=== [17] logout → refresh rejected ==="
LO=$(curl -s -o /dev/null -w "%{http_code}" -X POST http://127.0.0.1:4000/api/v1/auth/logout -H "authorization: Bearer $ACCESS")
check "logout" "200" "$LO"
LO_REFRESH=$(curl -s -o /dev/null -w "%{http_code}" -X POST http://127.0.0.1:4000/api/v1/auth/refresh -H 'content-type: application/json' -d "{\"refreshToken\":\"$NEW_REFRESH\"}")
check "post-logout refresh" "401" "$LO_REFRESH"

echo; echo "=== [18] X-Request-ID header ==="
RID=$(curl -s -D- -o /dev/null http://127.0.0.1:4000/api/v1/subscriptions/plans | tr -d '\r' | grep -i 'x-request-id:')
[ -n "$RID" ] && pass "X-Request-ID header: $RID" || fail "no X-Request-ID"

echo; echo "=== [19] X-Correlation-ID header alias ==="
CID=$(curl -s -D- -o /dev/null http://127.0.0.1:4000/api/v1/subscriptions/plans | tr -d '\r' | grep -i 'x-correlation-id:')
[ -n "$CID" ] && pass "X-Correlation-ID header: $CID" || fail "no X-Correlation-ID"

echo; echo "=== [20] OpenAPI spec served ==="
OAI=$(curl -s http://127.0.0.1:4000/api/v1/docs/openapi.json | python3 -c "import sys,json;d=json.load(sys.stdin);print(d.get('openapi','?'))" 2>/dev/null || echo '')
check "openapi version" "3.1.0" "$OAI"

echo; echo "=== [21] Swagger UI ==="
UI_CODE=$(curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:4000/api/v1/docs/)
check "swagger ui status" "200" "$UI_CODE"

echo; echo "============================="
echo "PASSED=$PASSED  FAILED=$FAILED"
echo "============================="

kill $BACKEND_PID 2>/dev/null
wait 2>/dev/null || true

exit $FAILED
