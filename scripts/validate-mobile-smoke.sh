#!/bin/bash
# Brings up the backend, runs the mobile client's smoke test against it,
# tears down. Complements scripts/validate-runtime.sh (curl-based) by
# exercising the same axios client + @route-buddy/contracts types the
# app itself uses.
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
  echo "!! backend never came up"
  tail -40 /tmp/backend.log
  kill $BACKEND_PID 2>/dev/null
  exit 1
fi

cd ../mobile
set +e
node scripts/smoke-test.mjs
RC=$?
set -e

kill $BACKEND_PID 2>/dev/null
wait 2>/dev/null || true
exit $RC
