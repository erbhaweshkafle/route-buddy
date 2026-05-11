import { pgPool } from '../../../db/postgres.js';

export interface ActivityLogInput {
  userId?: string | null;
  action: string;
  metadata?: Record<string, unknown>;
  ipAddress?: string | null;
}

export interface ActivityLogRow {
  id: string;
  user_id: string | null;
  action: string;
  metadata: Record<string, unknown>;
  ip_address: string | null;
  created_at: Date;
}

export class ActivityLogRepository {
  async insert(entry: ActivityLogInput): Promise<void> {
    await pgPool.query(
      `INSERT INTO activity_logs (user_id, action, metadata, ip_address)
       VALUES ($1, $2, $3::jsonb, $4)`,
      [
        entry.userId ?? null,
        entry.action,
        JSON.stringify(entry.metadata ?? {}),
        entry.ipAddress ?? null,
      ]
    );
  }

  async list(params: {
    page: number;
    limit: number;
    userId?: string;
    action?: string;
  }): Promise<{ items: ActivityLogRow[]; total: number; page: number; limit: number }> {
    const conditions: string[] = [];
    const values: unknown[] = [];
    if (params.userId) {
      values.push(params.userId);
      conditions.push(`user_id = $${values.length}`);
    }
    if (params.action) {
      values.push(params.action);
      conditions.push(`action = $${values.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await pgPool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM activity_logs ${where}`,
      values
    );
    const total = parseInt(countRes.rows[0]?.count ?? '0', 10);

    const offset = (params.page - 1) * params.limit;
    values.push(params.limit, offset);
    const res = await pgPool.query<ActivityLogRow>(
      `SELECT id::text, user_id, action, metadata, ip_address::text, created_at
       FROM activity_logs
       ${where}
       ORDER BY created_at DESC
       LIMIT $${values.length - 1} OFFSET $${values.length}`,
      values
    );

    return { items: res.rows, total, page: params.page, limit: params.limit };
  }
}

export const activityLogRepository = new ActivityLogRepository();
