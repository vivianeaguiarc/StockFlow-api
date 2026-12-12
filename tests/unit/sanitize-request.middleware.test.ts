import type { NextFunction, Request, Response } from 'express'
import { describe, expect, it, vi } from 'vitest'

import { sanitizeRequestMiddleware } from '../../src/shared/http/middlewares/sanitize-request.middleware.js'

function run(req: Partial<Request>): { req: Request; next: NextFunction } {
  const next = vi.fn() as unknown as NextFunction
  sanitizeRequestMiddleware(req as Request, {} as Response, next)
  return { req: req as Request, next }
}

describe('sanitizeRequestMiddleware', () => {
  it('sanitizes strings, arrays and nested objects in the query string', () => {
    const { req, next } = run({
      body: undefined,
      query: {
        search: '  <script>alert(1)</script>notebook ',
        tags: ['javascript:evil', ' ok '],
        filter: { name: '<script>x</script>Maria' },
      } as unknown as Request['query'],
    })

    expect(req.query).toEqual({
      search: 'notebook',
      tags: ['evil', 'ok'],
      filter: { name: 'Maria' },
    })
    expect(next).toHaveBeenCalledOnce()
  })

  it('sanitizes the body and keeps non-string values', () => {
    const { req } = run({
      body: { name: ' <script>x</script>Ana ', quantity: 5, active: true, note: null },
      query: {} as Request['query'],
    })

    expect(req.body).toEqual({ name: 'Ana', quantity: 5, active: true, note: null })
  })

  it('leaves a non-object body untouched', () => {
    const { req } = run({ body: 'raw text', query: {} as Request['query'] })

    expect(req.body).toBe('raw text')
  })
})
