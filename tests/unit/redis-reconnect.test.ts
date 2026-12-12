import net from 'node:net'

import { afterEach, describe, expect, it } from 'vitest'

import { env } from '../../src/config/env.js'
import { HealthDependencyChecker } from '../../src/modules/health/services/HealthDependencyChecker.js'
import {
  createReconnectStrategy,
  disconnectRedis,
  getRedisClient,
} from '../../src/shared/cache/redis-client.js'

// Porta livre sem ninguém escutando: simula o Redis desligado (ECONNREFUSED).
async function getUnusedPort(): Promise<number> {
  const server = net.createServer()
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as net.AddressInfo
  await new Promise<void>((resolve) => server.close(() => resolve()))
  return port
}

describe('createReconnectStrategy', () => {
  it('gives up on the first failure while the client has never connected', () => {
    const cause = new Error('connect ECONNREFUSED')
    const strategy = createReconnectStrategy(() => false)

    expect(strategy(0, cause)).toBe(cause)
  })

  it('retries with a capped backoff after a successful connection', () => {
    const strategy = createReconnectStrategy(() => true)
    const cause = new Error('socket closed')

    expect(strategy(0, cause)).toBe(100)
    expect(strategy(4, cause)).toBe(500)
    expect(strategy(1000, cause)).toBe(3000)
  })
})

describe('Redis unavailable', () => {
  const originalUrl = env.REDIS_URL
  const originalCacheEnabled = env.CACHE_ENABLED

  afterEach(async () => {
    await disconnectRedis()
    env.REDIS_URL = originalUrl
    env.CACHE_ENABLED = originalCacheEnabled
  })

  it('getRedisClient resolves to null instead of hanging', async () => {
    env.REDIS_URL = `redis://127.0.0.1:${await getUnusedPort()}`
    env.CACHE_ENABLED = true

    const startedAt = Date.now()
    await expect(getRedisClient()).resolves.toBeNull()
    expect(Date.now() - startedAt).toBeLessThan(2000)

    // Chamadas seguintes não tentam de novo nem travam.
    await expect(getRedisClient()).resolves.toBeNull()
  })

  it('health check reports redis as down instead of hanging', async () => {
    env.REDIS_URL = `redis://127.0.0.1:${await getUnusedPort()}`
    env.CACHE_ENABLED = false

    const startedAt = Date.now()
    await expect(new HealthDependencyChecker().checkRedis()).resolves.toBe('down')
    expect(Date.now() - startedAt).toBeLessThan(2000)
  })
})
