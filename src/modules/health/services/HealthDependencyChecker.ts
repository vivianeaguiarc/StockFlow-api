import { createClient } from 'redis'

import { env } from '../../../config/env.js'
import { getRedisClient } from '../../../shared/cache/redis-client.js'
import { prisma } from '../../../shared/database/prisma.js'
import type { ServiceStatus } from '../dtos/health-response.dto.js'

export type DependencyStatuses = {
  database: ServiceStatus
  redis: ServiceStatus
}

export class HealthDependencyChecker {
  async checkDatabase(): Promise<ServiceStatus> {
    try {
      await prisma.$queryRaw`SELECT 1`
      return 'up'
    } catch {
      return 'down'
    }
  }

  async checkRedis(): Promise<ServiceStatus> {
    try {
      const existingClient = await getRedisClient()

      if (existingClient?.isReady) {
        const response = await existingClient.ping()
        return response === 'PONG' ? 'up' : 'down'
      }

      return await this.pingWithOneShotClient()
    } catch {
      return 'down'
    }
  }

  // Cliente avulso para a checagem: sem reconexão, para que uma falha
  // rejeite o connect() em vez de deixar um cliente reconectando para sempre.
  private async pingWithOneShotClient(): Promise<ServiceStatus> {
    const client = createClient({
      url: env.REDIS_URL,
      socket: { reconnectStrategy: false },
    })

    client.on('error', () => undefined)

    try {
      await client.connect()
      const response = await client.ping()
      return response === 'PONG' ? 'up' : 'down'
    } finally {
      if (client.isOpen) {
        client.destroy()
      }
    }
  }

  async checkAll(): Promise<DependencyStatuses> {
    const [database, redis] = await Promise.all([this.checkDatabase(), this.checkRedis()])

    return { database, redis }
  }
}
