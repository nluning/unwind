import type { Pool } from 'pg'

export const ANONYMOUS_RETENTION_DAYS = 30

export type CleanupResult = {
  usersDeleted: number
  sessionsDeleted: number
}

// Tables that count as "the user has data" (ADR-013). Keep in sync with the
// NOT EXISTS clauses below; the schema-guard test fails if a table that
// references users(id) is in neither this list nor IGNORED_USER_TABLES.
export const USER_DATA_TABLES = [
  'activities',
  'usage_events',
  'user_memories',
  'user_hidden_activities',
]

// Carry no user value; removed by ON DELETE CASCADE together with the user.
export const IGNORED_USER_TABLES = ['sessions', 'api_usage']

export async function cleanupAnonymousUsers(
  pg: Pool,
  now: Date = new Date(),
): Promise<CleanupResult> {
  const cutoff = new Date(now.getTime() - ANONYMOUS_RETENTION_DAYS * 24 * 60 * 60 * 1000)

  const sessions = await pg.query('DELETE FROM sessions WHERE expires_at < $1', [now])

  const users = await pg.query(
    `DELETE FROM users u
     WHERE u.email IS NULL
       AND u.device_id IS NOT NULL
       AND u.created_at < $1
       AND NOT EXISTS (SELECT 1 FROM sessions s WHERE s.user_id = u.id AND s.expires_at > $2)
       AND NOT EXISTS (SELECT 1 FROM activities a WHERE a.user_id = u.id)
       AND NOT EXISTS (SELECT 1 FROM usage_events e WHERE e.user_id = u.id)
       AND NOT EXISTS (SELECT 1 FROM user_memories m WHERE m.user_id = u.id)
       AND NOT EXISTS (SELECT 1 FROM user_hidden_activities h WHERE h.user_id = u.id)`,
    [cutoff, now],
  )

  return {
    usersDeleted: users.rowCount ?? 0,
    sessionsDeleted: sessions.rowCount ?? 0,
  }
}
