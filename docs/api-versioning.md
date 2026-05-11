# API Versioning & Deprecation Strategy

This document defines how the Routing Buddy API evolves over time without
breaking deployed mobile/admin clients.

## Versioning scheme: URL-based major versions

- Production base path is `/api/v1`.
- **Additive changes** (new endpoints, new optional fields, new enum values
  that clients already ignore) ship into `v1` freely. They are not breaking.
- **Breaking changes** (removed/renamed fields, changed enum semantics,
  changed auth behavior, changed error codes) require a new major version:
  `/api/v2` runs alongside `/api/v1`.
- Client apps pin a major version in their base URL. There is no implicit
  upgrade. A new major is only reachable if the client explicitly targets it.

## What counts as "breaking"

Breaking (forces v+1):
- Removing or renaming a response field.
- Narrowing a response field's type (e.g., `string | null` → `string`).
- Adding a required request field.
- Changing the meaning of an existing enum value.
- Changing an HTTP status code a client likely branches on.
- Changing an error code returned in the `error` envelope.

Non-breaking (ships into current major):
- Adding a new endpoint.
- Adding an optional request field.
- Adding a new response field (clients must ignore unknown fields — our
  clients do, via the contracts package).
- Adding a new enum value *in a response* (clients must gracefully handle
  unknowns — this is a client contract, not a server concession).
- Tightening rate limits (not a wire format change).
- Server-side performance, security, or logging improvements.

## Deprecation lifecycle

When we mark an endpoint for removal:

1. **Announce.** Update OpenAPI (`deprecated: true`), update `CHANGELOG.md`,
   wire the `deprecate()` middleware on the route.
2. **Dual-run.** `/api/v1/old` continues to work; `/api/v2/new` is live.
   Both share the same underlying service code where possible.
3. **Minimum dual-run window:** 90 days from announce to sunset.
4. **Monitor.** The middleware logs every hit so we can see which clients
   still need to migrate before sunset.
5. **Sunset.** Remove the route; return 410 Gone from the old path for a
   further 30 days, then stop responding to it entirely.

### Response headers (applied automatically by `deprecate()` middleware)

```
Deprecation: true
Sunset: Tue, 01 Sep 2026 00:00:00 GMT
Link: </api/v2/new-path>; rel="successor-version",
      <https://docs.routingbuddy.app/deprecations/old-thing>; rel="deprecation"
```

These follow RFC 8594 (Sunset) and the IETF Deprecation header draft.
Clients that expose them in their UI (or just log them) will flag migration
work ahead of the sunset.

## Contract package as the enforcement boundary

`packages/contracts` is the single source of truth for every DTO that
crosses the wire. The rule is:

1. Backend request validation and mobile/admin TS types both derive from
   the same zod schemas in that package.
2. **A breaking schema change MUST bump the contract package's major
   version** (0.1.0 → 0.2.0 → ... → 1.0.0 at first stable release).
3. Backend v1 pins `@route-buddy/contracts@0.x`; backend v2 pins a new
   major that contains the new shapes.

During Steps 6a–7 (mobile + admin build-out) the `0.1.0` contract is
**frozen**. See `packages/contracts/CHANGELOG.md`.

## Client expectations (mobile + admin)

The clients built in Steps 6a–7 must:

- Ignore unknown fields on responses.
- Tolerate unknown enum values and render a generic "unknown" state
  rather than crashing.
- Read the `Deprecation` and `Sunset` response headers and log a
  one-time warning per endpoint per app start.
- Pin the major version in their API base URL (`/api/v1`) — never
  assume the latest.

## What we are NOT doing yet

- Header-based versioning (e.g., `X-API-Version`). Adds complexity without
  solving anything URL versioning doesn't already solve for a single
  API surface.
- Semantic per-endpoint versioning. Too fine-grained for an MVP.
- Content negotiation (`Accept: application/vnd.routebuddy.v2+json`).
  Same reasoning.

Revisit once we have more than one major version running in parallel.
