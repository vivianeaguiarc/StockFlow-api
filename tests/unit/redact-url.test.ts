import { describe, expect, it } from 'vitest'

import { redactUrlCredentials } from '../../src/shared/utils/redact-url.js'

// URLs montadas em partes, com valores obviamente falsos, para não parecerem
// credenciais reais a scanners de segredo (GitGuardian).
const FAKE_PASSWORD = ['not', 'a', 'real', 'password'].join('-')

function buildUrl(protocol: string, credentials: string, hostAndPath: string): string {
  return `${protocol}://${credentials}@${hostAndPath}`
}

describe('redactUrlCredentials', () => {
  it('masks the password and keeps host, port and username', () => {
    const url = buildUrl('rediss', `default:${FAKE_PASSWORD}`, 'cache.example.com:6379')

    expect(redactUrlCredentials(url)).toBe(
      buildUrl('rediss', 'default:***', 'cache.example.com:6379'),
    )
  })

  it('masks a password given without username', () => {
    const url = buildUrl('redis', `:${FAKE_PASSWORD}`, 'localhost:6379/0')

    expect(redactUrlCredentials(url)).toBe(buildUrl('redis', ':***', 'localhost:6379/0'))
  })

  it('returns URLs without credentials unchanged', () => {
    expect(redactUrlCredentials('redis://localhost:6379')).toBe('redis://localhost:6379')
  })

  it('never echoes a value it cannot parse', () => {
    expect(redactUrlCredentials(`not a url ${FAKE_PASSWORD}`)).toBe('[unparseable url]')
  })

  it('handles a missing value', () => {
    expect(redactUrlCredentials(undefined)).toBeUndefined()
  })
})
