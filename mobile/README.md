# Routing Buddy — Mobile

Expo + TypeScript driver app. This is the Step 6a foundation:
auth-to-dashboard experience against the real backend, with a full
component system and provider stack ready for scanning / maps in Step 6b.

## What's here

- Providers: `AppShell → Redux → Theme → API → Auth`
- Navigation: conditional Auth/App root + bottom tabs (Home, Profile) + modal Subscription
- Screens: Splash, Login, Register, OTP Verify, Home dashboard, Profile, Subscription
- Components: `ScreenContainer`, `AppButton`, `AppInput`, `AppCard`, `AppHeader`, `AppText`, `SectionTitle`, `Avatar`, `Badge`, `Skeleton`, `LoadingState`, `ErrorState`, `EmptyState`
- Axios client with single-flight refresh queue + deprecation-header listener
- `@route-buddy/contracts` consumed for every request/response type
- SecureStore-backed refresh token persistence
- Theme tokens: colors, spacing, radius, shadows, typography

## Running

From the repo root:

```bash
cd mobile
npm install
# Back-end must be running locally (see ../scripts/validate-runtime.sh for an
# end-to-end dev stack). Default base URL is http://localhost:4000/api/v1.
# Override for a physical device:
API_BASE_URL=http://192.168.1.10:4000/api/v1 npm start
```

Then scan the QR code with Expo Go (iOS / Android) or press `i`/`a` for simulators.

## Environment

`API_BASE_URL` — only variable. Default: `http://localhost:4000/api/v1`.

## Architecture notes

- **Providers are composed in a fixed order** (see `src/app/AppShell.tsx`).
  Don't reorder without understanding the dependency chain.
- **Screens never import from `api/*` directly** — they go through `useApi()`
  (`APIProvider`) or `useAuthMethods()` (`AuthProvider`).
- **No inline styles.** Every style goes through `StyleSheet.create` and
  pulls from the theme tokens. Colors are locked to the brand palette.
- **One-way nav switch.** `RootNavigator` flips between `AuthStack` and
  `AppStack` based on `state.auth.status`. Never imperatively `navigation.reset`
  across those boundaries.

## Step 6b hooks (not yet implemented)

The structure already anticipates:

- `src/api/parcels.api.ts`, `scans.api.ts`, `routes.api.ts`, `ads.api.ts`
- `src/store/slices/parcels.slice.ts` with optimistic mutations + an offline queue
- New tab (`Scan`) and new modal stack screen (`RouteDetail`)
- `AdBanner` component wired to `/ads?placement=banner` for free users only
- Native modules: `expo-camera`, `expo-barcode-scanner`, `react-native-maps`
