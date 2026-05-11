/**
 * 40 real Maryland delivery-style addresses with accurate coordinates.
 * Used by the seeder to generate ~150 parcels distributed around Baltimore,
 * Annapolis, Silver Spring, Frederick, and the DC-MD border.
 *
 * Coordinates are approximate (street-level, ±50m). Good enough for OSRM
 * to produce plausible routes across the Maryland extract the dev stack
 * preloads (infra/osrm/prepare.sh).
 */

export interface SeedAddress {
  address: string;
  city: string;
  lat: number;
  lng: number;
}

export const MARYLAND_ADDRESSES: SeedAddress[] = [
  // Baltimore
  { address: '100 Light St', city: 'Baltimore', lat: 39.2864, lng: -76.6105 },
  { address: '401 E Pratt St', city: 'Baltimore', lat: 39.2866, lng: -76.6070 },
  { address: '700 Aliceanna St', city: 'Baltimore', lat: 39.2827, lng: -76.5985 },
  { address: '1301 N Charles St', city: 'Baltimore', lat: 39.3072, lng: -76.6149 },
  { address: '2401 Liberty Heights Ave', city: 'Baltimore', lat: 39.3363, lng: -76.6712 },
  { address: '3400 N Charles St', city: 'Baltimore', lat: 39.3309, lng: -76.6202 },
  { address: '5800 Falls Rd', city: 'Baltimore', lat: 39.3584, lng: -76.6423 },
  { address: '900 S Charles St', city: 'Baltimore', lat: 39.2776, lng: -76.6134 },

  // Annapolis
  { address: '50 State Cir', city: 'Annapolis', lat: 38.9788, lng: -76.4908 },
  { address: '123 Main St', city: 'Annapolis', lat: 38.9783, lng: -76.4925 },
  { address: '2002 West St', city: 'Annapolis', lat: 38.9792, lng: -76.5259 },
  { address: '600 Quiet Waters Park Rd', city: 'Annapolis', lat: 38.9388, lng: -76.4971 },

  // Silver Spring / Bethesda
  { address: '8730 Georgia Ave', city: 'Silver Spring', lat: 38.9980, lng: -77.0266 },
  { address: '8401 Colesville Rd', city: 'Silver Spring', lat: 38.9943, lng: -77.0284 },
  { address: '4500 East-West Hwy', city: 'Bethesda', lat: 38.9847, lng: -77.0947 },
  { address: '7155 Wisconsin Ave', city: 'Bethesda', lat: 38.9848, lng: -77.0937 },

  // Frederick
  { address: '100 N Market St', city: 'Frederick', lat: 39.4143, lng: -77.4105 },
  { address: '501 W Patrick St', city: 'Frederick', lat: 39.4158, lng: -77.4199 },
  { address: '1000 Baltimore Rd', city: 'Frederick', lat: 39.4216, lng: -77.3760 },

  // Rockville
  { address: '50 Monroe St', city: 'Rockville', lat: 39.0832, lng: -77.1517 },
  { address: '255 N Washington St', city: 'Rockville', lat: 39.0852, lng: -77.1526 },
  { address: '1900 Chapman Ave', city: 'Rockville', lat: 39.0576, lng: -77.1220 },

  // College Park / Greenbelt
  { address: '7400 Baltimore Ave', city: 'College Park', lat: 38.9807, lng: -76.9369 },
  { address: '6200 Greenbelt Rd', city: 'Greenbelt', lat: 38.9957, lng: -76.8871 },

  // Columbia
  { address: '10275 Little Patuxent Pkwy', city: 'Columbia', lat: 39.2150, lng: -76.8610 },
  { address: '6751 Columbia Gateway Dr', city: 'Columbia', lat: 39.1784, lng: -76.8459 },

  // Towson
  { address: '825 Dulaney Valley Rd', city: 'Towson', lat: 39.4073, lng: -76.6034 },
  { address: '1 W Pennsylvania Ave', city: 'Towson', lat: 39.4015, lng: -76.6018 },

  // Hagerstown
  { address: '30 N Potomac St', city: 'Hagerstown', lat: 39.6418, lng: -77.7200 },
  { address: '1580 Edgewood Dr', city: 'Hagerstown', lat: 39.6601, lng: -77.7494 },

  // Ocean City
  { address: '4001 Coastal Hwy', city: 'Ocean City', lat: 38.3620, lng: -75.0838 },
  { address: '12940 Coastal Hwy', city: 'Ocean City', lat: 38.4283, lng: -75.0575 },

  // Salisbury
  { address: '125 N Division St', city: 'Salisbury', lat: 38.3608, lng: -75.5994 },
  { address: '1015 S Salisbury Blvd', city: 'Salisbury', lat: 38.3478, lng: -75.5896 },

  // Laurel
  { address: '14700 Baltimore Ave', city: 'Laurel', lat: 39.0993, lng: -76.8483 },

  // Gaithersburg
  { address: '200 Kentlands Blvd', city: 'Gaithersburg', lat: 39.1382, lng: -77.2480 },
  { address: '9500 Midcounty Hwy', city: 'Gaithersburg', lat: 39.1420, lng: -77.1991 },

  // Ellicott City
  { address: '8100 Main St', city: 'Ellicott City', lat: 39.2673, lng: -76.7983 },

  // Cumberland
  { address: '62 Baltimore St', city: 'Cumberland', lat: 39.6528, lng: -78.7620 },

  // Bowie
  { address: '15200 Major Lansdale Blvd', city: 'Bowie', lat: 38.9426, lng: -76.7305 },
];

/**
 * Common US courier names — used to randomize parcel data realistically.
 */
export const COURIERS = ['FedEx', 'UPS', 'USPS', 'DHL', 'Amazon', 'OnTrac', 'LaserShip'] as const;

/**
 * First + last names for seeded drivers.
 */
export const DRIVER_NAMES: { first: string; last: string }[] = [
  { first: 'John', last: 'Miller' },
  { first: 'David', last: 'Smith' },
  { first: 'Alex', last: 'Johnson' },
  { first: 'Maria', last: 'Garcia' },
  { first: 'James', last: 'Brown' },
  { first: 'Sarah', last: 'Davis' },
  { first: 'Michael', last: 'Wilson' },
  { first: 'Jennifer', last: 'Martinez' },
  { first: 'Chris', last: 'Anderson' },
  { first: 'Jessica', last: 'Taylor' },
  { first: 'Daniel', last: 'Thomas' },
  { first: 'Ashley', last: 'Moore' },
  { first: 'Kevin', last: 'Jackson' },
  { first: 'Emily', last: 'White' },
  { first: 'Robert', last: 'Harris' },
];

/**
 * Recipient names, independent of driver names.
 */
export const RECIPIENT_NAMES: string[] = [
  'Amelia Patel', 'Noah Chen', 'Olivia Nguyen', 'Liam Kim', 'Ava Rodriguez',
  'Ethan O\'Brien', 'Sophia Cohen', 'Mason Williams', 'Isabella Wright',
  'Logan Perez', 'Mia Scott', 'Elijah King', 'Charlotte Baker',
  'Lucas Hill', 'Harper Adams', 'Benjamin Cook', 'Evelyn Bailey',
  'Oliver Rivera', 'Abigail Cooper', 'Henry Howard', 'Emily Green',
  'Jackson Ramirez', 'Madison Ward', 'Aiden Brooks', 'Elizabeth Foster',
  'Sebastian Hughes', 'Sofia Peterson', 'Grayson Reed', 'Avery Morgan',
  'Leo Campbell',
];
