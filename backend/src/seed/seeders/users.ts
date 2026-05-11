import bcrypt from 'bcryptjs';
import { UserModel, type UserDoc } from '../../modules/users/user.model.js';
import { AUTH } from '../../shared/constants/domain.js';
import { logger } from '../../utils/logger.js';
import { DRIVER_NAMES } from '../data/maryland-addresses.js';
import type { makeRng } from '../rng.js';

/**
 * Seeds:
 *   - 1 admin     (admin@routebuddy.app / admin123)
 *   - 15 drivers  (driver1…driver15@routebuddy.app / driver123)
 *
 * Distribution of drivers: 70% free, 30% premium (per the brief).
 * Within premium, a few are on 'trialing' status to make the Subscriptions
 * admin view show variety.
 *
 * Idempotent: existing users by email are skipped. Returns everyone the
 * downstream seeders (parcels, subs, logs) need to key off.
 */
export interface SeededUsers {
  admin: UserDoc;
  drivers: UserDoc[];
}

const ADMIN_EMAIL = 'admin@routebuddy.app';
const ADMIN_PASSWORD = 'admin123';
const DRIVER_PASSWORD = 'driver123';

export async function seedUsers(rng: ReturnType<typeof makeRng>): Promise<SeededUsers> {
  const now = new Date();

  // ── Admin ────────────────────────────────────────────────
  let admin = await UserModel.findOne({ email: ADMIN_EMAIL }).exec();
  if (!admin) {
    const hash = await bcrypt.hash(ADMIN_PASSWORD, AUTH.BCRYPT_ROUNDS);
    admin = await UserModel.create({
      fullName: 'Admin User',
      email: ADMIN_EMAIL,
      passwordHash: hash,
      role: 'admin',
      subscriptionPlan: 'premium',
      subscriptionStatus: 'active',
      createdAt: new Date(now.getTime() - 60 * 86_400_000), // 60 days ago
    });
    logger.info(`[seed] created admin ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  } else {
    logger.info('[seed] admin already exists — skipping');
  }

  // ── Drivers ──────────────────────────────────────────────
  const drivers: UserDoc[] = [];
  const hashDriver = await bcrypt.hash(DRIVER_PASSWORD, AUTH.BCRYPT_ROUNDS);

  for (let i = 0; i < DRIVER_NAMES.length; i++) {
    const pair = DRIVER_NAMES[i]!;
    const email = `driver${i + 1}@routebuddy.app`;
    let user = await UserModel.findOne({ email }).exec();
    if (user) {
      drivers.push(user);
      continue;
    }

    // Plan distribution: roughly 70/30 free/premium.
    const isPremium = rng.chance(0.3);
    const plan = isPremium ? 'premium' : 'free';

    // Among premium, 25% trialing, 65% active, 10% past_due / expired.
    const status = isPremium
      ? rng.weightedPick([
          { value: 'active', weight: 65 },
          { value: 'trialing', weight: 25 },
          { value: 'past_due', weight: 5 },
          { value: 'expired', weight: 5 },
        ])
      : 'inactive';

    const createdAt = rng.timestampBetweenDaysAgo(1, 30);

    // US phones: +1 area 410 (Baltimore area) + random 7 digits.
    const phone = `+1410555${String(rng.int(0, 9_999)).padStart(4, '0')}`;

    const trialStartDate = status === 'trialing' ? rng.timestampBetweenDaysAgo(1, 6) : null;
    const trialEndDate = trialStartDate
      ? new Date(trialStartDate.getTime() + 7 * 86_400_000)
      : null;

    user = await UserModel.create({
      fullName: `${pair.first} ${pair.last}`,
      email,
      phone,
      passwordHash: hashDriver,
      role: 'driver',
      subscriptionPlan: plan,
      subscriptionStatus: status,
      trialStartDate,
      trialEndDate,
      parcelsUsedToday: 0,
      createdAt,
      updatedAt: createdAt,
    });
    drivers.push(user);
  }

  logger.info(`[seed] drivers: ${drivers.length} total`);
  return { admin, drivers };
}

export const SEED_CREDENTIALS = {
  admin: { email: ADMIN_EMAIL, password: ADMIN_PASSWORD },
  driver: { emailPattern: 'driver1…driver15@routebuddy.app', password: DRIVER_PASSWORD },
};
