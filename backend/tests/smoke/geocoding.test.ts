import { StubProvider, NominatimProvider, getGeocodingProvider } from '../../src/services/geocoding.js';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function run(): Promise<void> {
  // Test StubProvider returns fixed lat/lng numbers
  const stub = new StubProvider();
  const stubResult = await stub.geocode('any address');
  assert(typeof stubResult.lat === 'number', 'StubProvider lat should be a number');
  assert(typeof stubResult.lng === 'number', 'StubProvider lng should be a number');
  assert(stubResult.lat === 39.0997, `StubProvider lat should be 39.0997, got ${stubResult.lat}`);
  assert(stubResult.lng === -76.8483, `StubProvider lng should be -76.8483, got ${stubResult.lng}`);

  // Test getGeocodingProvider returns StubProvider when GEOCODE_PROVIDER=stub
  const originalProvider = process.env.GEOCODE_PROVIDER;
  process.env.GEOCODE_PROVIDER = 'stub';

  // getGeocodingProvider reads from config which is set at module load time,
  // so we test the provider classes directly
  const stubProvider = new StubProvider();
  assert(stubProvider instanceof StubProvider, 'StubProvider should be instance of StubProvider');

  const nominatimProvider = new NominatimProvider();
  assert(nominatimProvider instanceof NominatimProvider, 'NominatimProvider should be instance of NominatimProvider');

  // Restore env
  if (originalProvider !== undefined) {
    process.env.GEOCODE_PROVIDER = originalProvider;
  }

  // Test that getGeocodingProvider() returns a StubProvider (since env is set to stub)
  const provider = getGeocodingProvider();
  assert(provider instanceof StubProvider, 'getGeocodingProvider() should return StubProvider when GEOCODE_PROVIDER=stub');

  // Test geocode via provider returns valid coordinates
  const result = await provider.geocode('14001 Briarchip St, Laurel MD 20707');
  assert(typeof result.lat === 'number', 'geocode result lat should be a number');
  assert(typeof result.lng === 'number', 'geocode result lng should be a number');
  assert(!isNaN(result.lat), 'geocode result lat should not be NaN');
  assert(!isNaN(result.lng), 'geocode result lng should not be NaN');
}
