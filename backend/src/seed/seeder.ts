import mongoose from 'mongoose';
import { Parcel } from '../models/Parcel.js';
import { User } from '../models/User.js';
import { Subscription } from '../models/Subscription.js';
import { config } from '../config/index.js';

const seedUsers = [
  {
    phone: '301-555-0101',
    name: 'Demo Driver One',
    email: 'driver1@demo.routebuddy.app',
    role: 'driver' as const,
    seed: true,
  },
  {
    phone: '301-555-0102',
    name: 'Demo Driver Two',
    email: 'driver2@demo.routebuddy.app',
    role: 'driver' as const,
    seed: true,
  },
  {
    phone: '301-555-0100',
    name: 'Demo Admin',
    email: 'admin@demo.routebuddy.app',
    role: 'admin' as const,
    seed: true,
  },
];

const seedParcels = [
  {
    trackingNumber: 'TBA123456789012',
    carrier: 'Amazon',
    status: 'in_transit',
    address: {
      street: '14001 Briarchip St',
      city: 'Laurel',
      state: 'MD',
      zip: '20707',
      lat: null,
      lng: null,
      geocodeStatus: 'pending' as const,
      geocodedAt: null,
    },
    seed: true,
  },
  {
    trackingNumber: 'TBA987654321098',
    carrier: 'Amazon',
    status: 'pending',
    address: {
      street: '14003 Briarchip St',
      city: 'Laurel',
      state: 'MD',
      zip: '20707',
      lat: null,
      lng: null,
      geocodeStatus: 'pending' as const,
      geocodedAt: null,
    },
    seed: true,
  },
  {
    trackingNumber: '9400111899223100001234',
    carrier: 'USPS',
    status: 'in_transit',
    address: {
      street: '14005 Briarchip St',
      city: 'Laurel',
      state: 'MD',
      zip: '20707',
      lat: null,
      lng: null,
      geocodeStatus: 'pending' as const,
      geocodedAt: null,
    },
    seed: true,
  },
  {
    trackingNumber: 'TBA456789012345',
    carrier: 'Amazon',
    status: 'delivered',
    address: {
      street: '15200 Old Columbia Pike',
      city: 'Burtonsville',
      state: 'MD',
      zip: '20866',
      lat: null,
      lng: null,
      geocodeStatus: 'pending' as const,
      geocodedAt: null,
    },
    seed: true,
  },
  {
    trackingNumber: '9400111899223100005678',
    carrier: 'USPS',
    status: 'pending',
    address: {
      street: '15401 Old Columbia Pike',
      city: 'Burtonsville',
      state: 'MD',
      zip: '20866',
      lat: null,
      lng: null,
      geocodeStatus: 'pending' as const,
      geocodedAt: null,
    },
    seed: true,
  },
];

async function seed(): Promise<void> {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('Connected to MongoDB for seeding');

    // Clear existing seed data
    await Parcel.deleteMany({ seed: true });
    await User.deleteMany({ seed: true });
    await Subscription.deleteMany({ seed: true });
    console.log('Cleared existing seed data');

    // Insert users
    const createdUsers = await User.insertMany(seedUsers);
    console.log(`Inserted ${createdUsers.length} seed users`);

    // Insert parcels
    const createdParcels = await Parcel.insertMany(seedParcels);
    console.log(`Inserted ${createdParcels.length} seed parcels`);

    // Insert subscriptions
    const seedSubscriptions = createdUsers.map((user) => ({
      userId: user._id,
      plan: 'basic',
      status: 'active',
      seed: true,
    }));

    const createdSubscriptions = await Subscription.insertMany(seedSubscriptions);
    console.log(`Inserted ${createdSubscriptions.length} seed subscriptions`);

    console.log('Seeding complete!');
  } catch (error) {
    console.error('Seeding failed:', error);
    process.exit(1);
  } finally {
    await mongoose.disconnect();
  }
}

seed();
