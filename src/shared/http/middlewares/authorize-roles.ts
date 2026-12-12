import type { UserRole } from '@prisma/client'
import type { NextFunction, Request, Response } from 'express'

import { AppError } from '../../errors/AppError.js'

const UNAUTHORIZED_MESSAGE = 'Unauthorized'
const FORBIDDEN_MESSAGE = 'Forbidden'

// Guarda quais perfis cada middleware aceita, para o teste de contrato
// comparar as rotas reais com o Swagger. Não altera o comportamento.
const allowedRolesByMiddleware = new WeakMap<object, readonly UserRole[]>()

export function getAllowedRoles(handler: unknown): readonly UserRole[] | undefined {
  return typeof handler === 'function' ? allowedRolesByMiddleware.get(handler) : undefined
}

export function authorizeRoles(...allowedRoles: UserRole[]) {
  const middleware = (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError(UNAUTHORIZED_MESSAGE, 401))
      return
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new AppError(FORBIDDEN_MESSAGE, 403))
      return
    }

    next()
  }

  allowedRolesByMiddleware.set(middleware, [...allowedRoles])
  return middleware
}

/** Alias for authorizeRoles — restricts access to the given roles. */
export const ensureRole = authorizeRoles
