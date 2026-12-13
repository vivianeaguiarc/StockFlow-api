import bcrypt from 'bcryptjs'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { loginSchema } from '../../src/modules/auth/dtos/login.dto.js'
import { registerCompanySchema } from '../../src/modules/auth/dtos/register-company.dto.js'
import { AuthService } from '../../src/modules/auth/services/AuthService.js'
import { RefreshTokenService } from '../../src/modules/auth/services/RefreshTokenService.js'
import { createUserSchema } from '../../src/modules/users/dtos/create-user.dto.js'
import { updateUserSchema } from '../../src/modules/users/dtos/update-user.dto.js'
import { passwordSchema } from '../../src/shared/dtos/password.dto.js'
import { logWarn } from '../../src/shared/logger/logger.js'
import { maskEmail } from '../../src/shared/utils/mask-email.js'
import { buildUser } from '../helpers/factories/user.factory.js'
import { createRefreshTokensRepositoryMock } from '../helpers/mocks/refresh-tokens-repository.mock.js'
import { createUsersRepositoryMock } from '../helpers/mocks/users-repository.mock.js'

vi.mock('../../src/modules/audit/audit-log.service.js', () => ({
  auditLogService: { record: vi.fn().mockResolvedValue(undefined) },
}))

vi.mock('../../src/shared/logger/logger.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../src/shared/logger/logger.js')>()),
  logWarn: vi.fn(),
}))

describe('passwordSchema', () => {
  it('accepts 8 to 72 ASCII characters', () => {
    expect(passwordSchema.safeParse('a'.repeat(8)).success).toBe(true)
    expect(passwordSchema.safeParse('a'.repeat(72)).success).toBe(true)
  })

  it('rejects passwords shorter than 8 or longer than 72 characters', () => {
    expect(passwordSchema.safeParse('a'.repeat(7)).success).toBe(false)

    const tooLong = passwordSchema.safeParse('a'.repeat(73))
    expect(tooLong.success).toBe(false)
    expect(tooLong.error?.issues[0]?.message).toBe('Password must be at most 72 characters')
  })

  it('rejects passwords over 72 bytes even with fewer than 72 characters', () => {
    // 40 caracteres "ç" = 40 caracteres, mas 80 bytes em UTF-8.
    const result = passwordSchema.safeParse('ç'.repeat(40))

    expect(result.success).toBe(false)
    expect(result.error?.issues[0]?.message).toBe('Password must be at most 72 bytes')
  })

  it('is used by every DTO that sets a password', () => {
    const longPassword = 'a'.repeat(73)

    expect(
      registerCompanySchema.safeParse({
        company: { name: 'Acme', email: 'acme@example.com' },
        admin: {
          firstName: 'Ana',
          lastName: 'Silva',
          email: 'ana@example.com',
          password: longPassword,
        },
      }).success,
    ).toBe(false)
    expect(
      createUserSchema.safeParse({
        firstName: 'Ana',
        lastName: 'Silva',
        email: 'ana@example.com',
        password: longPassword,
        role: 'USER',
      }).success,
    ).toBe(false)
    expect(updateUserSchema.safeParse({ password: longPassword }).success).toBe(false)
  })

  it('does not limit login, so accounts created before the limit can still sign in', () => {
    expect(
      loginSchema.safeParse({ email: 'ana@example.com', password: 'a'.repeat(100) }).success,
    ).toBe(true)
  })
})

describe('maskEmail', () => {
  it('keeps only the first letter and the domain', () => {
    expect(maskEmail('maria.silva@acme.com')).toBe('m***@acme.com')
  })

  it('fully masks values that are not an e-mail', () => {
    expect(maskEmail('no-at-sign')).toBe('***')
    expect(maskEmail('@acme.com')).toBe('***')
  })
})

describe('AuthService.login hardening', () => {
  const usersRepository = createUsersRepositoryMock()
  const refreshTokenService = new RefreshTokenService(createRefreshTokensRepositoryMock())
  const auditContext = { ipAddress: '203.0.113.7', userAgent: 'vitest' }

  beforeEach(() => {
    vi.clearAllMocks()
    vi.restoreAllMocks()
  })

  function createService() {
    return new AuthService(usersRepository, refreshTokenService)
  }

  it('runs bcrypt with the real cost even when the e-mail does not exist', async () => {
    vi.mocked(usersRepository.findActiveByEmailWithCompany).mockResolvedValue(null)
    const compare = vi.spyOn(bcrypt, 'compare')

    await expect(
      createService().login({ email: 'missing@example.com', password: 'Test@123456' }),
    ).rejects.toMatchObject({ statusCode: 401, message: 'Invalid email or password' })

    expect(compare).toHaveBeenCalledTimes(1)
    const [, hash] = compare.mock.calls[0] as [string, string]
    // Mesmo custo (12) das senhas reais: é isso que iguala o tempo de resposta.
    expect(hash).toMatch(/^\$2[aby]\$12\$/)
  })

  it.each([
    { reason: 'unknown_email', user: null, password: 'Test@123456' },
    {
      reason: 'invalid_password',
      user: { status: 'ACTIVE' as const, companyActive: true },
      password: 'Wrong@123456',
    },
    {
      reason: 'company_inactive',
      user: { status: 'ACTIVE' as const, companyActive: false },
      password: 'Test@123456',
    },
    {
      reason: 'user_inactive',
      user: { status: 'INACTIVE' as const, companyActive: true },
      password: 'Test@123456',
    },
  ])('logs a failed login with reason $reason and a masked e-mail', async (scenario) => {
    const user = scenario.user
      ? buildUser({
          email: 'maria.silva@acme.com',
          passwordHash: await bcrypt.hash('Test@123456', 4),
          status: scenario.user.status,
          company: { deletedAt: null, active: scenario.user.companyActive },
        })
      : null
    vi.mocked(usersRepository.findActiveByEmailWithCompany).mockResolvedValue(user)

    await expect(
      createService().login(
        { email: 'maria.silva@acme.com', password: scenario.password },
        auditContext,
      ),
    ).rejects.toMatchObject({ statusCode: 401, message: 'Invalid email or password' })

    expect(logWarn).toHaveBeenCalledWith(
      {
        email: 'm***@acme.com',
        reason: scenario.reason,
        ipAddress: '203.0.113.7',
        userAgent: 'vitest',
      },
      'Login failed',
    )
    expect(JSON.stringify(vi.mocked(logWarn).mock.calls)).not.toContain('maria.silva')
    expect(JSON.stringify(vi.mocked(logWarn).mock.calls)).not.toContain(scenario.password)
  })

  it('does not log a failure on a successful login', async () => {
    vi.mocked(usersRepository.findActiveByEmailWithCompany).mockResolvedValue(
      buildUser({
        email: 'maria.silva@acme.com',
        passwordHash: await bcrypt.hash('Test@123456', 4),
      }),
    )

    await createService().login({ email: 'maria.silva@acme.com', password: 'Test@123456' })

    expect(logWarn).not.toHaveBeenCalled()
  })
})
