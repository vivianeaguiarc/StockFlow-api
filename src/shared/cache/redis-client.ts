import { createClient, type RedisClientType } from 'redis'

import { env } from '../../config/env.js'
import { logInfo, logWarn } from '../logger/logger.js'
import { redactUrlCredentials } from '../utils/redact-url.js'

export type RedisClient = RedisClientType

let client: RedisClient | null = null
let connectionAttempted = false

const MAX_RECONNECT_DELAY_MS = 3000

/**
 * Sem reconnectStrategy, o node-redis tenta reconectar para sempre e o
 * `connect()` inicial nunca termina quando o Redis não existe, travando a
 * primeira requisição (rate limit/cache). Aqui:
 * - antes da primeira conexão bem-sucedida, desiste na primeira falha, para o
 *   `connect()` rejeitar e a API seguir sem Redis (fallback já existente);
 * - depois de conectado, reconecta com backoff para sobreviver a quedas.
 */
export function createReconnectStrategy(hasConnected: () => boolean) {
  return (retries: number, cause: Error): number | Error => {
    if (!hasConnected()) {
      return cause
    }

    return Math.min((retries + 1) * 100, MAX_RECONNECT_DELAY_MS)
  }
}

export function isCacheEnabled(): boolean {
  if (env.CACHE_ENABLED !== undefined) {
    return env.CACHE_ENABLED
  }

  return env.NODE_ENV !== 'test'
}

export async function getRedisClient(): Promise<RedisClient | null> {
  if (!isCacheEnabled()) {
    return null
  }

  if (client?.isOpen) {
    return client
  }

  if (connectionAttempted && !client?.isOpen) {
    return null
  }

  connectionAttempted = true

  try {
    let hasConnected = false

    client = createClient({
      url: env.REDIS_URL,
      socket: { reconnectStrategy: createReconnectStrategy(() => hasConnected) },
    })

    client.on('ready', () => {
      hasConnected = true
    })

    client.on('error', (error) => {
      logWarn({ err: error }, 'Redis client error')
    })

    await client.connect()
    logInfo({ url: redactUrlCredentials(env.REDIS_URL) }, 'Redis connected')

    return client
  } catch (error) {
    logWarn({ err: error }, 'Redis connection failed')
    client = null
    return null
  }
}

export async function disconnectRedis(): Promise<void> {
  if (client?.isOpen) {
    await client.quit()
  }

  client = null
  connectionAttempted = false
}
