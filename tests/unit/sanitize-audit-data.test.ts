import { describe, expect, it } from 'vitest'

import { sanitizeAuditData } from '../../src/shared/audit/sanitize-audit-data.js'
import { optionalBooleanQuerySchema } from '../../src/shared/dtos/pagination-query.dto.js'

describe('sanitizeAuditData', () => {
  it('removes credentials at any depth, including inside arrays', () => {
    const result = sanitizeAuditData({
      email: 'ana@example.com',
      password: 'Senha@123',
      passwordHash: '$2b$10$hash',
      session: { accessToken: 'a', refreshToken: 'r', token: 't', device: 'web' },
      history: [{ password: 'old', changedBy: 'admin' }],
    })

    expect(result).toEqual({
      email: 'ana@example.com',
      session: { device: 'web' },
      history: [{ changedBy: 'admin' }],
    })
  })

  it('converts values that JSON cannot store', () => {
    const date = new Date('2026-12-12T10:00:00.000Z')

    expect(
      sanitizeAuditData({
        at: date,
        big: 12345678901234567890n,
        missing: undefined,
        empty: null,
        flags: [true, 1, 'x'],
      }),
    ).toEqual({
      at: '2026-12-12T10:00:00.000Z',
      big: '12345678901234567890',
      missing: null,
      empty: null,
      flags: [true, 1, 'x'],
    })
  })
})

describe('optionalBooleanQuerySchema', () => {
  it.each([
    ['true', true],
    [true, true],
    ['false', false],
    [false, false],
    ['', undefined],
    [undefined, undefined],
  ])('parses %j as %j', (input, expected) => {
    expect(optionalBooleanQuerySchema.parse(input)).toBe(expected)
  })

  it('rejects values that are not booleans', () => {
    expect(optionalBooleanQuerySchema.safeParse('yes').success).toBe(false)
  })
})
