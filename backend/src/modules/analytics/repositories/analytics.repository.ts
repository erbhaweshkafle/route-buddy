import { pgPool } from '../../../db/postgres.js';

/**
 * Repository for the PostgreSQL analytics_events table.
 * Raw pg with parameterized queries — no ORM, keeps writes cheap.
 */

export interface AnalyticsEventInput {
  userId?: string | null;
  eventType: string;
  eventData?: Record<string, unknown>;
}

export interface AnalyticsEventRow {
  id: string;
  user_id: string | null;
  event_type: string;
  event_data: Record<string, unknown>;
  created_at: Date;
}

export interface ListAnalyticsFilter {
  userId?: string;
  eventType?: string;
  from?: Date;
  to?: Date;
  limit: number;
  page: number;
}

export class AnalyticsRepository {
  async insertEvent(input: AnalyticsEventInput): Promise<void> {
    await pgPool.query(
      `INSERT INTO analytics_events (user_id, event_type, event_data)
       VALUES ($1, $2, $3::jsonb)`,
      [input.userId ?? null, input.eventType, JSON.stringify(input.eventData ?? {})]
    );
  }

  async list(
    filter: ListAnalyticsFilter
  ): Promise<{ items: AnalyticsEventRow[]; total: number; page: number; limit: number }> {
    const conditions: string[] = [];
    const params: unknown[] = [];
    if (filter.userId) {
      params.push(filter.userId);
      conditions.push(`user_id = $${params.length}`);
    }
    if (filter.eventType) {
      params.push(filter.eventType);
      conditions.push(`event_type = $${params.length}`);
    }
    if (filter.from) {
      params.push(filter.from);
      conditions.push(`created_at >= $${params.length}`);
    }
    if (filter.to) {
      params.push(filter.to);
      conditions.push(`created_at <= $${params.length}`);
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

    const countRes = await pgPool.query<{ count: string }>(
      `SELECT COUNT(*)::text AS count FROM analytics_events ${where}`,
      params
    );
    const total = parseInt(countRes.rows[0]?.count ?? '0', 10);

    const offset = (filter.page - 1) * filter.limit;
    params.push(filter.limit, offset);
    const res = await pgPool.query<AnalyticsEventRow>(
      `SELECT id::text, user_id, event_type, event_data, created_at
       FROM analytics_events
       ${where}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );

    return { items: res.rows, total, page: filter.page, limit: filter.limit };
  }

  /**
   * Rolled-up counts by day — used by the admin analytics KPI cards.
   */
  async dailyCounts(
    eventType: string,
    days: number
  ): Promise<Array<{ day: string; count: number }>> {
    const res = await pgPool.query<{ day: string; count: string }>(
      `SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day,
              COUNT(*)::text AS count
       FROM analytics_events
       WHERE event_type = $1
         AND created_at >= now() - ($2::int || ' days')::interval
       GROUP BY day
       ORDER BY day ASC`,
      [eventType, days]
    );
    return res.rows.map((r) => ({ day: r.day, count: parseInt(r.count, 10) }));
  }
}

export const analyticsRepository = new AnalyticsRepository();
