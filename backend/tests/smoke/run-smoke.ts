import * as geocoding from './geocoding.test.js';
import * as carrierDetection from './carrierDetection.test.js';
import * as refreshGeocode from './refreshGeocode.test.js';

interface TestModule {
  name: string;
  run: () => Promise<void>;
}

const tests: TestModule[] = [
  { name: 'geocoding', run: geocoding.run },
  { name: 'carrierDetection', run: carrierDetection.run },
  { name: 'refreshGeocode', run: refreshGeocode.run },
];

async function main(): Promise<void> {
  const results: Array<{ name: string; passed: boolean; error?: string }> = [];

  for (const test of tests) {
    try {
      await test.run();
      results.push({ name: test.name, passed: true });
      console.log(`PASS: ${test.name}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      results.push({ name: test.name, passed: false, error: message });
      console.log(`FAIL: ${test.name} - ${message}`);
    }
  }

  console.log('');
  const passed = results.filter((r) => r.passed).length;
  const failed = results.filter((r) => !r.passed).length;
  console.log(`Results: ${passed} passed, ${failed} failed, ${results.length} total`);

  if (failed > 0) {
    process.exit(1);
  }
}

main();
