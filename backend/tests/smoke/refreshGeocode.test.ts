import parcelsRouter from '../../src/routes/parcels.js';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function run(): Promise<void> {
  // Verify the parcels router is defined and has route layers
  assert(parcelsRouter !== undefined, 'parcelsRouter should be defined');
  assert(parcelsRouter !== null, 'parcelsRouter should not be null');

  // Express Router stores routes in router.stack
  const stack = (parcelsRouter as any).stack as Array<{
    route?: {
      path: string;
      methods: Record<string, boolean>;
    };
  }>;

  assert(Array.isArray(stack), 'router.stack should be an array');
  assert(stack.length > 0, 'router should have registered routes');

  // Find the refreshGeocode route
  const refreshGeocodeLayer = stack.find(
    (layer) => layer.route && layer.route.path === '/:id/refreshGeocode'
  );

  assert(refreshGeocodeLayer !== undefined, 'refreshGeocode route should be registered at /:id/refreshGeocode');
  assert(
    refreshGeocodeLayer!.route!.methods.post === true,
    'refreshGeocode route should accept POST method'
  );

  // Verify other expected routes exist
  const postRoot = stack.find(
    (layer) => layer.route && layer.route.path === '/' && layer.route.methods.post
  );
  assert(postRoot !== undefined, 'POST / route should be registered');

  const getRoot = stack.find(
    (layer) => layer.route && layer.route.path === '/' && layer.route.methods.get
  );
  assert(getRoot !== undefined, 'GET / route should be registered');
}
