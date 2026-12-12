import { prisma } from '../../../shared/database/prisma.js'
import type { RefreshTokensRepository } from './refresh-tokens.repository.js'

export class PrismaRefreshTokensRepository implements RefreshTokensRepository {
  async create(userId: string, tokenHash: string, expiresAt: Date): Promise<void> {
    await prisma.refreshToken.create({
      data: {
        userId,
        tokenHash,
        expiresAt,
      },
    })
  }

  async findActiveWithUser(tokenHash: string) {
    return prisma.refreshToken.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: {
          gt: new Date(),
        },
      },
      include: {
        user: {
          include: {
            company: {
              select: {
                deletedAt: true,
                active: true,
              },
            },
          },
        },
      },
    })
  }

  async rotate(
    storedTokenId: string,
    userId: string,
    newTokenHash: string,
    expiresAt: Date,
    revokedAt: Date,
  ): Promise<boolean> {
    return prisma.$transaction(async (tx) => {
      // O filtro revokedAt: null faz o banco decidir quem usou o token primeiro:
      // uma requisição concorrente espera o lock da linha e então não encontra mais nada.
      const { count } = await tx.refreshToken.updateMany({
        where: { id: storedTokenId, revokedAt: null },
        data: { revokedAt },
      })

      if (count !== 1) {
        return false
      }

      await tx.refreshToken.create({
        data: {
          userId,
          tokenHash: newTokenHash,
          expiresAt,
        },
      })

      return true
    })
  }

  async revoke(storedTokenId: string, revokedAt: Date): Promise<void> {
    await prisma.refreshToken.update({
      where: { id: storedTokenId },
      data: { revokedAt },
    })
  }
}
