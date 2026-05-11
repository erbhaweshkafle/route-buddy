import process from 'node:process';
import { connectMongo, disconnectMongo } from '../db/mongo.js';
import { connectPostgres, disconnectPostgres, pgPool } from '../db/postgres.js';
import { AdModel } from '../modules/ads/ad.model.js';
import { ParcelModel } from '../modules/parcels/parcel.model.js';
import { RouteModel } from '../modules/routes/route.model.js';
import { ScanModel } from '../modules/scans/scan.model.js';
import { SubscriptionModel } from '../modules/subscriptions/subscription.model.js';
import { UserModel } from '../modules/users/user.model.js';
import { logger } from '../utils/logger.js';
import { makeRng } from './rng.js';
import { seedAds } from './seeders/ads.js';
import { seedLogs } from './seeders/logs.js';
import { seedParcels } from './seeders/parcels.js';
import { seedSubscriptions } from './seeders/subscriptions.js';
import { seedUsers, SEED_CREDENTIALS } from './seeders/users.js';

/**
 * Entry point for `npm run seed` and `npm run seed:reset`.
 *
 *   npm run seed          — idempotent: creates only what's missing.
 *   npm run seed:reset    — wipes app data first, then seeds clean.
 *
 * The admin user is always one of:
 *   admin@routebuddy.app / admin123
 *
 * Drivers are:
 *   driver1..driver15@routebuddy.app / driver123
 */

async function resetAll(): Promise<void> {
  logger.warn('[seed] RESET: wiping collections + tables');
  await Promise.all([
    UserModel.deleteMany({}),
    ParcelModel.deleteMany({}),
    RouteModel.deleteMany({}),
    ScanModel.deleteMany({}),
    SubscriptionModel.deleteMany({}),
    AdModel.deleteMany({}),
  ]);
  await pgPool.query('TRUNCATE TABLE activity_logs RESTART IDENTITY');
  await pgPool.query('TRUNCATE TABLE analytics_events RESTART IDENTITY');
  logger.info('[seed] RESET complete');
}

async function main(): Promise<void> {
  const shouldReset = process.argv.includes('--reset');

  await Promise.all([connectMongo(), connectPostgres()]);

  try {
    if (shouldReset) await resetAll();

    const rng = makeRng();
    const { admin, drivers } = await seedUsers(rng);
    const parcels = await seedParcels(rng, drivers);
    const subs = await seedSubscriptions(rng, drivers);
    const ads = await seedAds();
    const logs = await seedLogs(rng, drivers);

    logger.info('[seed] ────────────────────────────');
    logger.info(`[seed] admin:         ${admin.email}`);
    logger.info(`[seed] drivers:       ${drivers.length}`);
    logger.info(`[seed] parcels +:     ${parcels.createdCount}`);
    logger.info(`[seed] subs +:        ${subs.createdCount}`);
    logger.info(`[seed] ads +:         ${ads.createdCount}`);
    logger.info(`[seed] logs +:        ${logs.createdCount}`);
    logger.info('[seed] ────────────────────────────');
    logger.info(`[seed] LOGIN as admin: ${SEED_CREDENTIALS.admin.email} / ${SEED_CREDENTIALS.admin.password}`);
    logger.info(`[seed] LOGIN as driver: driverN@routebuddy.app / ${SEED_CREDENTIALS.driver.password}`);
  } finally {
    await Promise.allSettled([disconnectMongo(), disconnectPostgres()]);
  }
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('[seed] failed', err);
  process.exit(1);
});
