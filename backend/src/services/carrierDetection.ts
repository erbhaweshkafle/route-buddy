import type { CarrierInfo } from '../types/index.js';

export function detectCarrier(trackingNumber: string): CarrierInfo {
  const trimmed = trackingNumber.trim();

  // TBA prefix => Amazon
  if (trimmed.toUpperCase().startsWith('TBA')) {
    return {
      carrier: 'Amazon',
      format: 'TBA',
      confidence: 0.95,
    };
  }

  // 9400, 9200, 9300 prefix + 20-34 digits total => USPS IMpb
  if (/^(9400|9200|9300)\d{16,30}$/.test(trimmed)) {
    return {
      carrier: 'USPS',
      format: 'IMpb',
      confidence: 0.95,
    };
  }

  // 420 + 5-digit ZIP + additional digits => USPS (IMpb with routing prefix)
  if (/^420\d{5}\d+$/.test(trimmed)) {
    return {
      carrier: 'USPS',
      format: 'IMpb-routing',
      confidence: 0.9,
    };
  }

  // 1Z prefix => UPS
  if (trimmed.toUpperCase().startsWith('1Z')) {
    return {
      carrier: 'UPS',
      format: '1Z',
      confidence: 0.95,
    };
  }

  // Numeric 12-22 digits => FedEx
  if (/^\d{12,22}$/.test(trimmed)) {
    return {
      carrier: 'FedEx',
      format: 'Numeric',
      confidence: 0.8,
    };
  }

  return {
    carrier: 'Unknown',
    format: 'Unknown',
    confidence: 0,
  };
}
