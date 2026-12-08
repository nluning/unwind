import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest'
import type { FastifyInstance } from 'fastify'
import { getApp, truncateAll, closeApp } from './setup.js'
import {
  cleanupAnonymousUsers,
  USER_DATA_TABLES,
  IGNORED_USER_TABLES,
} from '../../src/jobs/cleanupAnonymousUsers.js'

let app: FastifyInstance

beforeAll(async () => {
  app = await getApp()
})

beforeEach(async () => {
  await truncateAll(app)
})

afterAll(async () => {
  await closeApp()
})

const DAY_MS = 24 * 60 * 60 * 1000
const now = new Date('2026-12-08T12:00:00Z')
const daysAgo = (days: number) => new Date(now.getTime() - days * DAY_MS)

// ---------- helpers ----------

async function createUser(
  options: { email?: string; ageDays?: number; deviceId?: string | null } = {},
) {
  const email = options.email ?? null
  const deviceId = email ? null : (options.deviceId ?? `device-${Math.random()}`)
  const result = await app.pg.query(
    'INSERT INTO users (email, password_hash, device_id, created_at) VALUES ($1, $2, $3, $4) RETURNING id',
    [email, email ? 'hash' : null, deviceId, daysAgo(options.ageDays ?? 40)],
  )
  return result.rows[0].id as string
}

async function createOldAnonymousUser() {
  return createUser({ ageDays: 40 })
}

async function createSession(userId: string, expiresAt: Date, id = `s-${Math.random()}`) {
  await app.pg.query('INSERT INTO sessions (id, user_id, expires_at) VALUES ($1, $2, $3)', [
    id,
    userId,
    expiresAt,
  ])
}

async function createActivity(userId: string | null, source: 'base' | 'user' | 'ai' = 'user') {
  const result = await app.pg.query(
    `INSERT INTO activities (user_id, title, suggested_duration, min_stress_level, max_stress_level, source)
     VALUES ($1, 'Test', 10, 1, 5, $2) RETURNING id`,
    [userId, source],
  )
  return result.rows[0].id as string
}

async function userExists(userId: string) {
  const result = await app.pg.query('SELECT 1 FROM users WHERE id = $1', [userId])
  return result.rows.length > 0
}

// ---------- cleanupAnonymousUsers ----------

describe('cleanupAnonymousUsers', () => {
  it('deletes an old anonymous user with no data and no session', async () => {
    const userId = await createOldAnonymousUser()

    const result = await cleanupAnonymousUsers(app.pg, now)

    expect(result.usersDeleted).toBe(1)
    expect(await userExists(userId)).toBe(false)
  })

  it('keeps an old email user, even when empty', async () => {
    const userId = await createUser({ email: 'old@example.com', ageDays: 400 })

    const result = await cleanupAnonymousUsers(app.pg, now)

    expect(result.usersDeleted).toBe(0)
    expect(await userExists(userId)).toBe(true)
  })

  it('keeps an anonymous user younger than 30 days', async () => {
    const userId = await createUser({ ageDays: 29 })

    await cleanupAnonymousUsers(app.pg, now)

    expect(await userExists(userId)).toBe(true)
  })

  it('keeps an anonymous user with an unexpired session', async () => {
    const userId = await createOldAnonymousUser()
    await createSession(userId, new Date(now.getTime() + DAY_MS))

    await cleanupAnonymousUsers(app.pg, now)

    expect(await userExists(userId)).toBe(true)
  })

  it('keeps an anonymous user with an owned activity', async () => {
    const userId = await createOldAnonymousUser()
    await createActivity(userId)

    await cleanupAnonymousUsers(app.pg, now)

    expect(await userExists(userId)).toBe(true)
  })

  it('keeps an anonymous user with a usage event', async () => {
    const userId = await createOldAnonymousUser()
    const baseActivityId = await createActivity(null, 'base')
    await app.pg.query(
      `INSERT INTO usage_events (user_id, activity_id, action, mode) VALUES ($1, $2, 'suggested', 'mode1')`,
      [userId, baseActivityId],
    )

    await cleanupAnonymousUsers(app.pg, now)

    expect(await userExists(userId)).toBe(true)
  })

  it('keeps an anonymous user with a memory', async () => {
    const userId = await createOldAnonymousUser()
    await app.pg.query(`INSERT INTO user_memories (user_id, fact, source) VALUES ($1, 'x', 'user_added')`, [userId])

    await cleanupAnonymousUsers(app.pg, now)

    expect(await userExists(userId)).toBe(true)
  })

  it('keeps an anonymous user with a hidden activity', async () => {
    const userId = await createOldAnonymousUser()
    const baseActivityId = await createActivity(null, 'base')
    await app.pg.query(
      'INSERT INTO user_hidden_activities (user_id, activity_id) VALUES ($1, $2)',
      [userId, baseActivityId],
    )

    await cleanupAnonymousUsers(app.pg, now)

    expect(await userExists(userId)).toBe(true)
  })

  it('cascades sessions and api_usage when deleting a user', async () => {
    const userId = await createOldAnonymousUser()
    await createSession(userId, daysAgo(1))
    await app.pg.query(`INSERT INTO api_usage (user_id, endpoint) VALUES ($1, 'chat')`, [userId])

    await cleanupAnonymousUsers(app.pg, now)

    const sessions = await app.pg.query('SELECT 1 FROM sessions WHERE user_id = $1', [userId])
    const usage = await app.pg.query('SELECT 1 FROM api_usage WHERE user_id = $1', [userId])
    expect(sessions.rows).toHaveLength(0)
    expect(usage.rows).toHaveLength(0)
  })

  it('deletes expired sessions and keeps valid ones', async () => {
    const emailUser = await createUser({ email: 'a@example.com', ageDays: 5 })
    await createSession(emailUser, daysAgo(1), 'expired')
    await createSession(emailUser, new Date(now.getTime() + DAY_MS), 'valid')

    const result = await cleanupAnonymousUsers(app.pg, now)

    expect(result.sessionsDeleted).toBe(1)
    const remaining = await app.pg.query('SELECT id FROM sessions')
    expect(remaining.rows).toEqual([{ id: 'valid' }])
  })

  it('is a no-op the second time', async () => {
    await createOldAnonymousUser()

    await cleanupAnonymousUsers(app.pg, now)
    const second = await cleanupAnonymousUsers(app.pg, now)

    expect(second).toEqual({ usersDeleted: 0, sessionsDeleted: 0 })
  })

  it('lets a returning device sign in again with a new user id', async () => {
    const deviceId = 'returning-device'
    const oldUserId = await createUser({ ageDays: 40, deviceId })

    await cleanupAnonymousUsers(app.pg, now)
    const response = await app.inject({
      method: 'POST',
      url: '/auth/device',
      payload: { device_id: deviceId },
    })

    expect(response.statusCode).toBe(201)
    expect(response.json().id).not.toBe(oldUserId)
  })
})

// ---------- schema guard ----------

describe('schema guard', () => {
  it('has every table referencing users(id) in the job lists', async () => {
    const result = await app.pg.query(
      `SELECT DISTINCT conrelid::regclass::text AS table_name
       FROM pg_constraint
       WHERE contype = 'f' AND confrelid = 'users'::regclass`,
    )
    const referencingTables = result.rows.map((row) => row.table_name as string)
    const decided = [...USER_DATA_TABLES, ...IGNORED_USER_TABLES]

    const undecided = referencingTables.filter((table) => !decided.includes(table))
    expect(
      undecided,
      `Tables referencing users(id) that cleanupAnonymousUsers does not know about: ${undecided.join(', ')}. ` +
        `Add each to USER_DATA_TABLES (and a NOT EXISTS clause) or IGNORED_USER_TABLES.`,
    ).toEqual([])
  })
})
