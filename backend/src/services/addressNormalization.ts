import type { NormalizedAddress } from '../types/index.js';

const STATE_ABBREVIATIONS: Record<string, string> = {
  alabama: 'AL', alaska: 'AK', arizona: 'AZ', arkansas: 'AR', california: 'CA',
  colorado: 'CO', connecticut: 'CT', delaware: 'DE', florida: 'FL', georgia: 'GA',
  hawaii: 'HI', idaho: 'ID', illinois: 'IL', indiana: 'IN', iowa: 'IA',
  kansas: 'KS', kentucky: 'KY', louisiana: 'LA', maine: 'ME', maryland: 'MD',
  massachusetts: 'MA', michigan: 'MI', minnesota: 'MN', mississippi: 'MS', missouri: 'MO',
  montana: 'MT', nebraska: 'NE', nevada: 'NV', 'new hampshire': 'NH', 'new jersey': 'NJ',
  'new mexico': 'NM', 'new york': 'NY', 'north carolina': 'NC', 'north dakota': 'ND',
  ohio: 'OH', oklahoma: 'OK', oregon: 'OR', pennsylvania: 'PA', 'rhode island': 'RI',
  'south carolina': 'SC', 'south dakota': 'SD', tennessee: 'TN', texas: 'TX', utah: 'UT',
  vermont: 'VT', virginia: 'VA', washington: 'WA', 'west virginia': 'WV',
  wisconsin: 'WI', wyoming: 'WY',
  'district of columbia': 'DC',
};

function titleCase(str: string): string {
  return str
    .toLowerCase()
    .split(' ')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

function standardizeState(state: string): string {
  const trimmed = state.trim();

  // Already an abbreviation (2 uppercase letters)
  if (/^[A-Z]{2}$/.test(trimmed)) {
    return trimmed;
  }

  const lookup = trimmed.toLowerCase();
  if (STATE_ABBREVIATIONS[lookup]) {
    return STATE_ABBREVIATIONS[lookup];
  }

  // Return uppercased if not found
  return trimmed.toUpperCase();
}

export function normalizeAddress(raw: string): NormalizedAddress {
  const trimmed = raw.trim();

  // Try to parse: "street, city, state zip"
  const parts = trimmed.split(',').map((p) => p.trim());

  if (parts.length >= 3) {
    const street = titleCase(parts[0]);
    const city = titleCase(parts[1]);
    const stateZip = parts[2].trim().split(/\s+/);
    const state = standardizeState(stateZip[0] || '');
    const zip = stateZip[1] || '';

    return { street, city, state, zip };
  }

  if (parts.length === 2) {
    const street = titleCase(parts[0]);
    const stateZip = parts[1].trim().split(/\s+/);
    const city = titleCase(stateZip[0] || '');
    const state = standardizeState(stateZip[1] || '');
    const zip = stateZip[2] || '';

    return { street, city, state, zip };
  }

  // Fallback: put everything in street
  return {
    street: titleCase(trimmed),
    city: '',
    state: '',
    zip: '',
  };
}
