import { afterEach, describe, expect, it, vi } from 'vitest'

// tests/setup.ts já importou o redis-client real; por isso o mock é aplicado
// com vi.doMock + vi.resetModules e os módulos são importados de novo no teste.
async function loadWithMockedRedis() {
  vi.resetModules()
  vi.doMock('redis', () => ({
    createClient: vi.fn(() => ({
      isOpen: true,
      on: vi.fn(),
      connect: vi.fn(async () => undefined),
      quit: vi.fn(async () => undefined),
    })),
  }))

  const { env } = await import('../../src/config/env.js')
  const redisClient = await import('../../src/shared/cache/redis-client.js')
  const logger = await import('../../src/shared/logger/logger.js')

  return { env, redisClient, logger }
}

describe('redis client logging', () => {
  afterEach(() => {
    vi.doUnmock('redis')
    vi.restoreAllMocks()
  })

  it('does not log the Redis password when the connection succeeds', async () => {
    const { env, redisClient, logger } = await loadWithMockedRedis()
    const fakePassword = ['not', 'a', 'real', 'password'].join('-')
    env.REDIS_URL = `rediss://default:${fakePassword}@cache.example.com:6379`
    env.CACHE_ENABLED = true
    const logInfo = vi.spyOn(logger, 'logInfo')

    await redisClient.getRedisClient()

    expect(logInfo).toHaveBeenCalledWith(
      { url: 'rediss://default:***@cache.example.com:6379' },
      'Redis connected',
    )
    expect(JSON.stringify(logInfo.mock.calls)).not.toContain(fakePassword)

    await redisClient.disconnectRedis()
  })
})
