import { detectCarrier } from '../../src/services/carrierDetection.js';

function assert(condition: boolean, message: string): void {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

export async function run(): Promise<void> {
  // Test Amazon TBA tracking number
  const amazon = detectCarrier('TBA123456789012');
  assert(amazon.carrier === 'Amazon', `Expected carrier "Amazon", got "${amazon.carrier}"`);
  assert(amazon.format.includes('TBA'), `Expected format to include "TBA", got "${amazon.format}"`);
  assert(typeof amazon.confidence === 'number', 'confidence should be a number');
  assert(amazon.confidence > 0, 'confidence should be greater than 0');

  // Test USPS IMpb tracking number
  const usps = detectCarrier('9400111899223100001234');
  assert(usps.carrier === 'USPS', `Expected carrier "USPS", got "${usps.carrier}"`);
  assert(usps.format.includes('IMpb'), `Expected format to include "IMpb", got "${usps.format}"`);
  assert(typeof usps.confidence === 'number', 'confidence should be a number');
  assert(usps.confidence > 0, 'confidence should be greater than 0');

  // Test UPS 1Z tracking number
  const ups = detectCarrier('1Z999AA10123456784');
  assert(ups.carrier === 'UPS', `Expected carrier "UPS", got "${ups.carrier}"`);
  assert(typeof ups.format === 'string', 'format should be a string');
  assert(typeof ups.confidence === 'number', 'confidence should be a number');
  assert(ups.confidence > 0, 'confidence should be greater than 0');

  // Test FedEx numeric tracking number
  const fedex = detectCarrier('123456789012');
  assert(fedex.carrier === 'FedEx', `Expected carrier "FedEx", got "${fedex.carrier}"`);
  assert(typeof fedex.format === 'string', 'format should be a string');
  assert(typeof fedex.confidence === 'number', 'confidence should be a number');
  assert(fedex.confidence > 0, 'confidence should be greater than 0');
}
