// Mobile API smoke test.
// Runs the same axios-style calls + envelope expectations the app uses,
// end-to-end, against the live backend. Catches wire-format mismatches
// without needing a phone/simulator.
//
// Prereq: backend + mongo + redis + postgres + osrm running locally.
// Usage: node scripts/smoke-test.mjs

import axios from 'axios';

const BASE = process.env.API_BASE_URL ?? 'http://127.0.0.1:4000/api/v1';
const http = axios.create({ baseURL: BASE, timeout: 10000 });

let passed = 0;
let failed = 0;
function pass(msg) { passed++; console.log('PASS:', msg); }
function fail(msg, err) { failed++; console.log('FAIL:', msg, err?.message ?? err ?? ''); }

async function main() {
  const email = `mobile${Date.now()}@example.com`;

  // ── Step 6a: auth lifecycle ───────────────────────────────────
  let reg;
  try {
    reg = (await http.post('/auth/register', { email, password: 'testpass123', fullName: 'Demo Driver' })).data;
    if (reg.success && reg.data?.tokens?.accessToken && reg.data?.user?.id) pass('register 201 + envelope shape');
    else fail('register envelope shape', reg);
  } catch (e) { fail('register', e); return; }

  const access = reg.data.tokens.accessToken;
  const refresh = reg.data.tokens.refreshToken;
  const authHdrs = { Authorization: `Bearer ${access}` };

  try {
    const prof = (await http.get('/users/profile', { headers: authHdrs })).data;
    if (prof.success && prof.data?.user?.email === email) pass('profile authenticated');
    else fail('profile auth/shape', prof);
  } catch (e) { fail('profile', e); }

  let newRefresh;
  try {
    const r = (await http.post('/auth/refresh', { refreshToken: refresh })).data;
    newRefresh = r.data?.tokens?.refreshToken;
    if (r.success && newRefresh && newRefresh !== refresh) pass('refresh rotated');
    else fail('refresh rotation', r);
  } catch (e) { fail('refresh', e); }

  try {
    const p = (await http.get('/subscriptions/plans')).data;
    if (p.success && Array.isArray(p.data?.plans) && p.data.plans.length === 2) pass('plans 2 items');
    else fail('plans shape', p);
  } catch (e) { fail('plans', e); }

  // ── Step 6b: parcels → route generation ───────────────────────
  let p1Id, p2Id;
  try {
    const p1 = (await http.post(
      '/parcels',
      { address: 'Monaco Casino', latitude: 43.73955, longitude: 7.42717 },
      { headers: authHdrs }
    )).data;
    p1Id = p1.data?.parcel?.id;
    if (p1.success && p1Id) pass('parcel 1 created');
    else fail('parcel 1 shape', p1);
  } catch (e) { fail('parcel 1', e); }

  try {
    const p2 = (await http.post(
      '/parcels',
      { address: 'Port de Monaco', latitude: 43.73245, longitude: 7.41337 },
      { headers: authHdrs }
    )).data;
    p2Id = p2.data?.parcel?.id;
    if (p2.success && p2Id) pass('parcel 2 created');
    else fail('parcel 2 shape', p2);
  } catch (e) { fail('parcel 2', e); }

  // List parcels
  try {
    const list = (await http.get('/parcels', { headers: authHdrs })).data;
    if (list.success && Array.isArray(list.data?.items) && list.data.items.length >= 2 && typeof list.data.hasMore === 'boolean') {
      pass('parcel list + pagination shape');
    } else fail('parcel list shape', list);
  } catch (e) { fail('parcel list', e); }

  // Status update
  try {
    const upd = (await http.put(
      `/parcels/${p1Id}`,
      { deliveryStatus: 'out_for_delivery' },
      { headers: authHdrs }
    )).data;
    if (upd.success && upd.data?.parcel?.deliveryStatus === 'out_for_delivery') pass('parcel status update');
    else fail('parcel status update', upd);
  } catch (e) { fail('parcel status update', e); }

  // Route generate
  let routeId;
  try {
    const route = (await http.post(
      '/routes/generate',
      { parcelIds: [p1Id, p2Id], returnToStart: false },
      { headers: authHdrs }
    )).data;
    routeId = route.data?.route?.id;
    const hasStops = Array.isArray(route.data?.route?.optimizedStops) && route.data.route.optimizedStops.length === 2;
    const hasPolyline = typeof route.data?.route?.routePolyline === 'string' && route.data.route.routePolyline.length > 0;
    if (route.success && routeId && hasStops && hasPolyline) pass('route generated with stops + polyline');
    else fail('route shape', route);
  } catch (e) { fail('route generate', e); }

  // Route cache hit
  try {
    const route2 = (await http.post(
      '/routes/generate',
      { parcelIds: [p1Id, p2Id], returnToStart: false },
      { headers: authHdrs }
    )).data;
    if (route2.data?.route?.id === routeId) pass('route cache hit returns same id');
    else fail('route cache miss', { first: routeId, second: route2.data?.route?.id });
  } catch (e) { fail('route cache', e); }

  // Route GET
  try {
    const res = (await http.get(`/routes/${routeId}`, { headers: authHdrs })).data;
    if (res.success && res.data?.route?.id === routeId) pass('route GET by id');
    else fail('route GET shape', res);
  } catch (e) { fail('route GET', e); }

  // Scan log
  try {
    const scan = (await http.post(
      '/scans',
      { parcelId: p1Id, scanType: 'barcode', scanResult: 'success', rawValue: '1Z999AA10123456784' },
      { headers: authHdrs }
    )).data;
    if (scan.success && scan.data?.scan?.id) pass('scan recorded');
    else fail('scan shape', scan);
  } catch (e) { fail('scan record', e); }

  // Ads: free user by default — may be empty array (no ads seeded) but must
  // return the standard envelope and an array.
  try {
    const ads = (await http.get('/ads?placement=banner', { headers: authHdrs })).data;
    if (ads.success && Array.isArray(ads.data?.ads)) pass('ads list envelope (free user)');
    else fail('ads shape', ads);
  } catch (e) { fail('ads list', e); }

  // Upgrade to premium; then ads should be []
  try {
    const up = (await http.post(
      '/subscriptions/upgrade',
      { plan: 'premium' },
      { headers: authHdrs }
    )).data;
    if (up.success && up.data?.user?.subscriptionPlan === 'premium') pass('stripe stub upgrade -> premium');
    else fail('upgrade shape', up);
  } catch (e) { fail('upgrade', e); }

  try {
    const ads = (await http.get('/ads?placement=banner', { headers: authHdrs })).data;
    if (ads.success && Array.isArray(ads.data?.ads) && ads.data.ads.length === 0) pass('premium sees 0 ads');
    else fail('premium ads should be empty', ads);
  } catch (e) { fail('ads premium', e); }

  // Free-plan quota still works pre-upgrade? We already upgraded above; test
  // plan guard gate by deleting a parcel (must succeed).
  try {
    const del = (await http.delete(`/parcels/${p2Id}`, { headers: authHdrs })).data;
    if (del.success && del.data?.id === p2Id) pass('parcel deleted');
    else fail('parcel delete shape', del);
  } catch (e) { fail('parcel delete', e); }

  // Correlation header roundtrip
  try {
    const res = await http.get('/subscriptions/plans', { headers: { 'X-Request-ID': 'mobile-smoke-abc-123' } });
    if (res.headers['x-request-id'] === 'mobile-smoke-abc-123' && res.headers['x-correlation-id'] === 'mobile-smoke-abc-123') {
      pass('X-Request-ID + X-Correlation-ID echoed');
    } else fail('correlation headers', res.headers);
  } catch (e) { fail('correlation headers', e); }

  // Logout + post-logout refresh rejected
  try {
    await http.post('/auth/logout', {}, { headers: authHdrs });
    pass('logout 200');
  } catch (e) { fail('logout', e); }

  try {
    await http.post('/auth/refresh', { refreshToken: newRefresh });
    fail('post-logout refresh should have been 401');
  } catch (e) {
    if (e.response?.status === 401) pass('post-logout refresh rejected 401');
    else fail('post-logout refresh unexpected', e);
  }

  console.log('\n===');
  console.log(`PASSED=${passed} FAILED=${failed}`);
  process.exit(failed > 0 ? 1 : 0);
}

main().catch((err) => { fail('unhandled', err); process.exit(1); });
