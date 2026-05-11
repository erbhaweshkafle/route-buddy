# @route-buddy/contracts — Changelog

## [0.1.0] — 2026-05-11 — **FROZEN**

Initial contract surface. Backs `/api/v1`.

**Status:** frozen for the duration of Step 6a (mobile foundation), Step 6b
(delivery workflow), and Step 7 (admin panel).

**Why the freeze:**
Mobile and admin are about to start consuming these types. Any schema
drift during that window creates compile errors in multiple repos and
stalls both frontends. Instead, we batch any additive non-breaking
changes into `0.1.x` patch releases and reserve `0.2.0` for genuinely
breaking changes (which will ship alongside an `/api/v2` rollout as
described in `docs/api-versioning.md`).

**Included schemas and types:**
- Envelopes: `SuccessEnvelope<T>`, `ErrorEnvelope`, `ApiEnvelope<T>`,
  `PaginationMeta`, `isSuccess()`.
- Errors: `API_ERROR_CODES` enum, `ApiError` class with
  `.isUnauthorized()`, `.isNetworkError()`, `.isQuota()`.
- Domain: `UserRole`, `SubscriptionPlan`, `SubscriptionStatus`,
  `DeliveryStatus`, `BarcodeType`, `ScanType`, `ScanResult`,
  `AdPlacement`, `ObjectId`, `Email`, `Phone`, `PublicUser`,
  `TokenPair`, `PaginationQuery`.
- Auth: `RegisterRequest`, `LoginRequest`, `SendOtpRequest`,
  `VerifyOtpRequest`, `GoogleLoginRequest`, `RefreshTokenRequest`,
  `AuthResponse`, `SendOtpResponse`, `RefreshTokenResponse`.
- Users: `UpdateProfileRequest`, `UserResponse`.
- Parcels: `Parcel`, `CreateParcelRequest`, `UpdateParcelRequest`,
  `ListParcelsQuery`, `ParcelResponse`, `ParcelListResponse`.
- Routes: `Route`, `RouteStop`, `GenerateRouteRequest`, `RouteResponse`.
- Scans: `Scan`, `CreateScanRequest`, `ListScansQuery`.
- Subscriptions: `SubscriptionPlanInfo`, `UpgradeSubscriptionRequest`,
  `UpgradeSubscriptionResponse`, `ListPlansResponse`.
- Ads: `Ad`, `ListAdsQuery`, `ListAdsResponse`, `CreateAdRequest`,
  `UpdateAdRequest`.
- Analytics: `TrackEventRequest`, `TrackEventResponse`.

**How to propose a change during the freeze:**
1. Open an issue describing the change and whether it is additive or breaking.
2. If additive: bump to `0.1.1` with a patch entry below, update both
   mobile and admin in the same PR if they consume the affected schema.
3. If breaking: do not ship it as a patch. Start an `/api/v2` rollout per
   `docs/api-versioning.md` and target `0.2.0`.

---
<!-- Future entries go here -->
