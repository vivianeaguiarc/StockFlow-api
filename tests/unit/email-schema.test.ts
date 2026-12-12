import { describe, expect, it } from 'vitest'

import { emailSchema } from '../../src/shared/dtos/email.dto.js'

describe('emailSchema', () => {
  const schema = emailSchema('Invalid email')

  it('trims and lowercases the e-mail', () => {
    expect(schema.parse('  Ana.Silva@Example.COM  ')).toBe('ana.silva@example.com')
  })

  it('still rejects an invalid e-mail with the given message', () => {
    const result = schema.safeParse('not-an-email')

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe('Invalid email')
  })
})
