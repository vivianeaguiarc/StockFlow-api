import { describe, expect, it } from 'vitest'

import { redactUrlCredentials } from '../../src/shared/utils/redact-url.js'

describe('redactUrlCredentials', () => {
  it('masks the password and keeps host, port and username', () => {
    expect(redactUrlCredentials('rediss://default:s3cr3t@eu1-cache.upstash.io:6379')).toBe(
      'rediss://default:***@eu1-cache.upstash.io:6379',
    )
  })

  it('masks a password given without username', () => {
    expect(redactUrlCredentials('redis://:s3cr3t@localhost:6379/0')).toBe(
      'redis://:***@localhost:6379/0',
    )
  })

  it('returns URLs without credentials unchanged', () => {
    expect(redactUrlCredentials('redis://localhost:6379')).toBe('redis://localhost:6379')
  })

  it('never echoes a value it cannot parse', () => {
    expect(redactUrlCredentials('not a url with s3cr3t')).toBe('[unparseable url]')
  })

  it('handles a missing value', () => {
    expect(redactUrlCredentials(undefined)).toBeUndefined()
  })
})
