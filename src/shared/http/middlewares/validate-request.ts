import type { NextFunction, Request, Response } from 'express'
import type { ZodSchema } from 'zod'
import { ZodError } from 'zod'

import { AppError } from '../../errors/AppError.js'

type RequestSource = 'body' | 'query' | 'params'

export interface ValidationTarget {
  schema: ZodSchema
  source: RequestSource
}

// Guarda o schema de cada middleware, para o teste de contrato comparar
// os DTOs com o Swagger. Não altera o comportamento.
const validationTargets = new WeakMap<object, ValidationTarget>()

export function getValidationTarget(handler: unknown): ValidationTarget | undefined {
  return typeof handler === 'function' ? validationTargets.get(handler) : undefined
}

export function validateRequest(schema: ZodSchema, source: RequestSource = 'body') {
  const middleware = (req: Request, _res: Response, next: NextFunction): void => {
    try {
      const parsed = schema.parse(req[source])

      if (source === 'query') {
        Object.defineProperty(req, 'query', {
          value: parsed,
          writable: true,
          configurable: true,
          enumerable: true,
        })
      } else {
        req[source] = parsed
      }

      next()
    } catch (error) {
      if (error instanceof ZodError) {
        const message = error.issues.map((issue) => issue.message).join(', ')
        next(new AppError(message, source === 'query' ? 400 : 422))
        return
      }

      next(error)
    }
  }

  validationTargets.set(middleware, { schema, source })
  return middleware
}
