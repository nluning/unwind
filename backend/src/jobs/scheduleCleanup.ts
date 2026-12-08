import * as Sentry from '@sentry/node'
import type { FastifyInstance } from 'fastify'
import { cleanupAnonymousUsers } from './cleanupAnonymousUsers.js'

const FIRST_RUN_DELAY_MS = 60 * 1000
const INTERVAL_MS = 24 * 60 * 60 * 1000

async function runOnce(fastify: FastifyInstance) {
  try {
    const result = await cleanupAnonymousUsers(fastify.pg)
    fastify.log.info(result, 'Anonymous user cleanup finished')
  } catch (err) {
    fastify.log.error({ err }, 'Anonymous user cleanup failed')
    Sentry.captureException(err)
  }
}

/**
 * Runs the cleanup once shortly after boot (so it does not compete with
 * startup and the healthcheck), then every 24 h. Timers are unref'd so they
 * never keep the process alive. Set DISABLE_CLEANUP=1 to turn it off.
 */
export function scheduleCleanup(fastify: FastifyInstance) {
  if (process.env.DISABLE_CLEANUP === '1') {
    fastify.log.info('Anonymous user cleanup disabled (DISABLE_CLEANUP=1)')
    return
  }

  setTimeout(() => {
    void runOnce(fastify)
    setInterval(() => void runOnce(fastify), INTERVAL_MS).unref()
  }, FIRST_RUN_DELAY_MS).unref()
}
