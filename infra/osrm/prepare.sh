#!/usr/bin/env bash
# Build the OSRM routing graph for Maryland.
# Run once on the host before `docker compose up`.
#
# Usage:
#   ./infra/osrm/prepare.sh
#
# Idempotent: if the final .osrm files already exist, it skips the build.

set -euo pipefail

REGION="maryland"
PBF_URL="https://download.geofabrik.de/north-america/us/${REGION}-latest.osm.pbf"
OSRM_IMAGE="osrm/osrm-backend:v5.25.0"

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DATA_DIR="${SCRIPT_DIR}/data"

mkdir -p "${DATA_DIR}"
cd "${DATA_DIR}"

# The CH pipeline produces *.osrm.hsgr as its final artifact. We skip rebuilds
# when that file already exists.
if [[ -f "${REGION}-latest.osrm.hsgr" ]]; then
  echo "[osrm] Graph already built at ${DATA_DIR}/${REGION}-latest.osrm.* — skipping."
  echo "[osrm] Delete the .osrm* files if you want to rebuild."
  exit 0
fi

if [[ ! -f "${REGION}-latest.osm.pbf" ]]; then
  echo "[osrm] Downloading ${REGION}-latest.osm.pbf …"
  curl -L --fail -o "${REGION}-latest.osm.pbf" "${PBF_URL}"
fi

run_osrm() {
  docker run --rm \
    -v "${DATA_DIR}:/data" \
    "${OSRM_IMAGE}" \
    "$@"
}

echo "[osrm] extract …"
run_osrm osrm-extract -p /opt/car.lua "/data/${REGION}-latest.osm.pbf"

echo "[osrm] contract (CH pipeline — required for /trip endpoint) …"
run_osrm osrm-contract "/data/${REGION}-latest.osrm"

echo "[osrm] done. Files in ${DATA_DIR}:"
ls -lh "${DATA_DIR}" | awk '{print "  " $0}'
