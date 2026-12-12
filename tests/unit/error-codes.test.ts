import { describe, expect, it } from 'vitest'

import { ERROR_CODES, resolveErrorCode } from '../../src/shared/errors/error-codes.js'

describe('resolveErrorCode', () => {
  it.each([
    [400, ERROR_CODES.VALIDATION_ERROR],
    [401, ERROR_CODES.UNAUTHORIZED],
    [403, ERROR_CODES.FORBIDDEN],
    [404, ERROR_CODES.NOT_FOUND],
    [409, ERROR_CODES.CONFLICT],
    [413, ERROR_CODES.PAYLOAD_TOO_LARGE],
    [422, ERROR_CODES.VALIDATION_ERROR],
    [429, ERROR_CODES.TOO_MANY_REQUESTS],
    [500, ERROR_CODES.INTERNAL_SERVER_ERROR],
    [503, ERROR_CODES.SERVICE_UNAVAILABLE],
  ])('maps HTTP %i to %s', (statusCode, expected) => {
    expect(resolveErrorCode(statusCode)).toBe(expected)
  })
})
