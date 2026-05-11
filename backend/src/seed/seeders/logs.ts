import { activityLogRepository } from '../../modules/activity-logs/repositories/activity-log.repository.js';
import { analyticsRepository } from '../../modules/analytics/repositories/analytics.repository.js';
import { pgPool } from '../../db/postgres.js';
import type { UserDoc } from '../../modules/users/user.model.js';
import { logger } from '../../utils/logger.js';
import type { makeRng } from '../rng.js';

/**
 * Generates ~200 activity_logs rows + matching analytics_events so the
 * admin Logs page and the analytics summary endpoint have real data to
 * surface.
 *
 * Idempotent: if >= 100 rows already exist, skip the whole insert. This
 * keeps `npm run seed` safe to re-run without ballooning the table.
 */
const ACTIONS = [
  { action: 'user.login', eventType: 'user.login', weight: 35 },
  { action: 'parcel.create', eventType: 'parcel.create', weight: 40 },
  { action: 'route.generate', eventType: 'route.generate', weight: 12 },
  { action: 'subscription.upgrade', eventType: 'subscription.upgrade', weight: 3 },
  { action: 'user.logout', eventType: 'user.logout', weight: 10 },
] as const;

export async function seedLogs(
  rng: ReturnType<typeof makeRng>,
  drivers: UserDoc[],
  targetCount = 200
): Promise<{ createdCount: number }> {
  const existing = await pgPool.query<{ count: string }>(
    'SELECT COUNT(*)::text AS count FROM activity_logs'
  );
  const current = parseInt(existing.rows[0]?.count ?? '0', 10);
  if (current >= 100) {
    logger.info(`[seed] logs: ${current} already present — skipping`);
    return { createdCount: 0 };
  }

  const toCreate = targetCount - current;

  for (let i = 0; i < toCreate; i++) {
    const driver = drivers[rng.int(0, drivers.length - 1)]!;
    const pick = rng.weightedPick(
      ACTIONS.map((a) => ({ value: a, weight: a.weight }))
    );
    const ip = `10.0.${rng.int(0, 255)}.${rng.int(1, 254)}`;
    const userId = String(driver._id);

    // Backdate via explicit created_at so they spread across 7 days. The
    // helper does its own timestamp; override it with a direct insert here.
    const when = rng.timestampBetweenDaysAgo(0, 7);

    await pgPool.query(
      `INSERT INTO activity_logs (user_id, action, metadata, ip_address, created_at)
       VALUES ($1, $2, $3::jsonb, $4, $5)`,
      [userId, pick.action, JSON.stringify({ source: 'seed' }), ip, when]
    );

    await pgPool.query(
      `INSERT INTO analytics_events (user_id, event_type, event_data, created_at)
       VALUES ($1, $2, $3::jsonb, $4)`,
      [userId, pick.eventType, JSON.stringify({ source: 'seed' }), when]
    );
  }

  logger.info(`[seed] logs: created ${toCreate}`);
  // Non-seed helpers consume activityLogRepository / analyticsRepository too,
  // so referencing them here keeps the imports hot for devs reading the file.
  void activityLogRepository;
  void analyticsRepository;
  return { createdCount: toCreate };
}
