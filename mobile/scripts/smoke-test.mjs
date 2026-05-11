// Mobile API smoke test.
// Runs the same axios client + contracts types the app uses, end-to-end,
// against the live backend. Catches wire-format mismatches without
// needing a phone/simulator.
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

  // Register
  let reg;
  try {
    reg = (await http.post('/auth/register', { email, password: 'testpass123', fullName: 'Demo Driver' })).data;
    if (reg.success && reg.data?.tokens?.accessToken && reg.data?.user?.id) pass('register 201 + envelope shape');
    else fail('register envelope shape', reg);
  } catch (e) { fail('register', e); return; }

  const access = reg.data.tokens.accessToken;
  const refresh = reg.data.tokens.refreshToken;

  // Profile via Bearer
  try {
    const prof = (await http.get('/users/profile', { headers: { Authorization: `Bearer ${access}` } })).data;
    if (prof.success && prof.data?.user?.email === email) pass('profile authenticated');
    else fail('profile auth/shape', prof);
  } catch (e) { fail('profile', e); }

  // Refresh rotation
  let newRefresh;
  try {
    const r = (await http.post('/auth/refresh', { refreshToken: refresh })).data;
    newRefresh = r.data?.tokens?.refreshToken;
    if (r.success && newRefresh && newRefresh !== refresh) pass('refresh rotated');
    else fail('refresh rotation', r);
  } catch (e) { fail('refresh', e); }

  // Plans (public, envelope check)
  try {
    const p = (await http.get('/subscriptions/plans')).data;
    if (p.success && Array.isArray(p.data?.plans) && p.data.plans.length === 2) pass('plans 2 items');
    else fail('plans shape', p);
  } catch (e) { fail('plans', e); }

  // Stripe-stub upgrade (bearer needs fresh access)
  const freshAccess = reg.data.tokens.accessToken;
  try {
    const up = (await http.post(
      '/subscriptions/upgrade',
      { plan: 'premium' },
      { headers: { Authorization: `Bearer ${freshAccess}` } }
    )).data;
    if (up.success && up.data?.user?.subscriptionPlan === 'premium') pass('stripe stub upgrade → premium');
    else fail('upgrade', up);
  } catch (e) { fail('upgrade', e); }

  // Deprecation header absence (smoke: no current endpoint is deprecated)
  try {
    const res = await http.get('/subscriptions/plans');
    const dep = res.headers['deprecation'];
    if (!dep) pass('no deprecation header on /plans (expected)');
    else fail('unexpected deprecation header', dep);
  } catch (e) { fail('deprecation header check', e); }

  // X-Request-ID + X-Correlation-ID roundtrip
  try {
    const res = await http.get('/subscriptions/plans', { headers: { 'X-Request-ID': 'smoke-test-abc-123' } });
    const rid = res.headers['x-request-id'];
    const cid = res.headers['x-correlation-id'];
    if (rid === 'smoke-test-abc-123' && cid === 'smoke-test-abc-123') pass('X-Request-ID + X-Correlation-ID echoed');
    else fail('correlation headers', { rid, cid });
  } catch (e) { fail('correlation headers', e); }

  // Logout revokes refresh
  try {
    await http.post('/auth/logout', {}, { headers: { Authorization: `Bearer ${freshAccess}` } });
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
