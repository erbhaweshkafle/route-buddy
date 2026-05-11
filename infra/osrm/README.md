# OSRM — Maryland dataset (MVP)

Routing Buddy uses [OSRM](https://project-osrm.org/) as its routing engine.
For the MVP we ship a single regional dataset: **Maryland, USA** (Geofabrik
extract). Expanding to more regions later is just a matter of running the
same pipeline with a different PBF.

## One-time: build the routing graph

The OSRM container expects preprocessed graph files in `./data/`. Build them
once on the host before starting the stack:

```bash
cd infra
./osrm/prepare.sh
```

The script will:

1. Download `maryland-latest.osm.pbf` from Geofabrik.
2. Run the MLD pipeline in disposable OSRM containers:
   - `osrm-extract -p /opt/car.lua ...`
   - `osrm-partition ...`
   - `osrm-customize ...`
3. Leave the resulting `maryland-latest.osrm.*` files in `./osrm/data/`.

Expected disk usage for Maryland: ~500 MB of intermediate + final files.
Expected time: 2–5 minutes on a small VPS.

## Runtime

`docker compose up osrm` (or the whole stack) will mount `./osrm/data` read-only
into the container at `/data` and start `osrm-routed` on port 5000.

The backend reaches it internally via `OSRM_BASE_URL=http://osrm:5000`.

## Expanding coverage later

- Swap the PBF URL in `prepare.sh` for a larger region (e.g.
  `us-northeast-latest.osm.pbf`). Graph size grows superlinearly — monitor
  VPS memory before switching to `us-latest`.
- For multi-region MVPs, run one OSRM container per region and route by
  region code in the backend routing module.
