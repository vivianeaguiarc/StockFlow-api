import request from 'supertest'
import { describe, expect, it } from 'vitest'

import { createApp } from '../../src/app.js'
import { getAuthTokens, getResponseData } from '../helpers/api-response.js'
import { cleanupCompany } from '../helpers/cleanup.js'

const app = createApp()

function createUniqueId(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

async function registerAndLogin(uniqueId: string): Promise<{
  email: string
  password: string
  accessToken: string
  refreshToken: string
}> {
  const email = `login-${uniqueId}@test.com`
  const password = 'Test@123456'

  await request(app)
    .post('/api/v1/auth/register')
    .send({
      company: {
        name: `Login Company ${uniqueId}`,
        document: `login-doc-${uniqueId}`,
        email: `login-company-${uniqueId}@test.com`,
      },
      admin: {
        firstName: 'Login',
        lastName: 'User',
        email,
        password,
      },
    })
    .expect(201)

  const response = await request(app)
    .post('/api/v1/auth/login')
    .send({ email, password })
    .expect(200)

  const { accessToken, refreshToken } = getAuthTokens(response.body)

  return {
    email,
    password,
    accessToken,
    refreshToken,
  }
}

describe('POST /api/auth/register', () => {
  it('creates company and admin user', async () => {
    const uniqueId = createUniqueId()

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        company: {
          name: `Test Company ${uniqueId}`,
          document: `doc-${uniqueId}`,
          email: `company-${uniqueId}@test.com`,
        },
        admin: {
          firstName: 'Test',
          lastName: 'Admin',
          email: `admin-${uniqueId}@test.com`,
          password: 'Test@123456',
        },
      })
      .expect(201)

    const data = getResponseData<{
      company: { id: string; name: string; email: string }
      admin: { id: string; firstName: string; lastName: string; email: string; role: string }
    }>(response.body)

    expect(data.company).toMatchObject({
      name: `Test Company ${uniqueId}`,
      email: `company-${uniqueId}@test.com`,
    })
    expect(data.company.id).toEqual(expect.any(String))
    expect(data.admin).toMatchObject({
      firstName: 'Test',
      lastName: 'Admin',
      email: `admin-${uniqueId}@test.com`,
      role: 'ADMIN',
    })
    expect(data.admin.id).toEqual(expect.any(String))
  })
})

describe('POST /api/auth/login', () => {
  it('returns accessToken and refreshToken for valid credentials', async () => {
    const uniqueId = createUniqueId()
    const session = await registerAndLogin(uniqueId)

    expect(typeof session.accessToken).toBe('string')
    expect(session.accessToken.length).toBeGreaterThan(0)
    expect(typeof session.refreshToken).toBe('string')
    expect(session.refreshToken.length).toBeGreaterThan(0)
  })

  it('returns 401 for invalid credentials', async () => {
    const uniqueId = createUniqueId()
    const session = await registerAndLogin(uniqueId)

    await request(app)
      .post('/api/v1/auth/login')
      .send({ email: session.email, password: 'Wrong@123456' })
      .expect(401)

    await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'unknown@example.com', password: 'Test@123456' })
      .expect(401)
  })
})

describe('password length limit', () => {
  it('rejects registration with a password over 72 characters', async () => {
    const uniqueId = createUniqueId()

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        company: {
          name: `Long Password ${uniqueId}`,
          email: `long-pass-company-${uniqueId}@test.com`,
        },
        admin: {
          firstName: 'Long',
          lastName: 'Password',
          email: `long-pass-${uniqueId}@test.com`,
          password: 'a'.repeat(73),
        },
      })
      .expect(422)

    expect(JSON.stringify(response.body)).toContain('Password must be at most 72 characters')
  })

  it('takes about the same time for an unknown e-mail as for a wrong password', async () => {
    const session = await registerAndLogin(createUniqueId())

    async function timeLogin(email: string): Promise<number> {
      const startedAt = performance.now()
      await request(app).post('/api/v1/auth/login').send({ email, password: 'Wrong@123456' })
      return performance.now() - startedAt
    }

    // Aquece o hash fictício, gerado só na primeira vez.
    await timeLogin(`warmup-${createUniqueId()}@test.com`)

    const wrongPassword = await timeLogin(session.email)
    const unknownEmail = await timeLogin(`unknown-${createUniqueId()}@test.com`)

    // Antes da correção, o e-mail inexistente respondia sem rodar o bcrypt
    // (poucos ms contra centenas). Margem larga para não oscilar no CI.
    expect(unknownEmail).toBeGreaterThan(wrongPassword * 0.4)
  })
})

describe('POST /api/auth/refresh', () => {
  it('returns new access and refresh tokens and revokes the old refresh token', async () => {
    const uniqueId = createUniqueId()
    const session = await registerAndLogin(uniqueId)

    const refreshed = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: session.refreshToken })
      .expect(200)

    const tokens = getAuthTokens(refreshed.body)

    expect(typeof tokens.accessToken).toBe('string')
    expect(typeof tokens.refreshToken).toBe('string')
    expect(tokens.refreshToken).not.toBe(session.refreshToken)

    await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: session.refreshToken })
      .expect(401)

    await request(app)
      .get('/api/v1/me')
      .set('Authorization', `Bearer ${tokens.accessToken}`)
      .expect(200)
  })

  it('returns 401 for invalid refresh token', async () => {
    await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: 'invalid-token' })
      .expect(401)
  })

  it('accepts a refresh token only once even when used concurrently', async () => {
    const session = await registerAndLogin(createUniqueId())

    const responses = await Promise.all(
      Array.from({ length: 5 }, () =>
        request(app).post('/api/v1/auth/refresh').send({ refreshToken: session.refreshToken }),
      ),
    )
    const statuses = responses.map((response) => response.status)

    expect(statuses.filter((status) => status === 200)).toHaveLength(1)
    expect(statuses.filter((status) => status === 401)).toHaveLength(4)
  })
})

describe('GET /api/v1/auth/me', () => {
  it('returns 401 without token', async () => {
    await request(app).get('/api/v1/auth/me').expect(401)
  })

  it('returns authenticated user profile', async () => {
    const uniqueId = createUniqueId()
    const session = await registerAndLogin(uniqueId)

    const response = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${session.accessToken}`)
      .expect(200)

    const profile = getResponseData<{
      id: string
      email: string
      role: string
      name: string
      createdAt: string
      updatedAt: string
      password?: string
      passwordHash?: string
    }>(response.body)

    expect(profile).toMatchObject({
      email: session.email,
      role: 'ADMIN',
      name: 'Login User',
    })
    expect(profile.id).toEqual(expect.any(String))
    expect(profile.createdAt).toEqual(expect.any(String))
    expect(profile.updatedAt).toEqual(expect.any(String))
    expect(profile.password).toBeUndefined()
    expect(profile.passwordHash).toBeUndefined()
  })
})

describe('POST /api/auth/logout', () => {
  it('revokes refresh token and blocks subsequent refresh', async () => {
    const uniqueId = createUniqueId()
    const session = await registerAndLogin(uniqueId)

    await request(app)
      .post('/api/v1/auth/logout')
      .send({ refreshToken: session.refreshToken })
      .expect(204)

    await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: session.refreshToken })
      .expect(401)
  })

  it('returns 204 even for invalid refresh token', async () => {
    await request(app)
      .post('/api/v1/auth/logout')
      .send({ refreshToken: 'invalid-token' })
      .expect(204)
  })

  // Comportamento documentado (não é bug): o sanitizeRequestMiddleware global
  // apara as pontas de todas as strings do body, inclusive a senha. Como isso
  // acontece igual no cadastro e no login, ninguém fica trancado para fora.
  // Mudar exigiria migrar quem já cadastrou senha com espaço nas pontas.
  it('trims surrounding spaces of the password consistently on register and login', async () => {
    const suffix = createUniqueId()
    const email = `trim-${suffix}@test.com`

    const register = await request(app)
      .post('/api/v1/auth/register')
      .send({
        company: { name: `Trim Co ${suffix}`, email: `trim-company-${suffix}@test.com` },
        admin: { firstName: 'Trim', lastName: 'Test', email, password: '  Senha12345  ' },
      })
      .expect(201)

    try {
      for (const password of ['Senha12345', '  Senha12345  ']) {
        await request(app).post('/api/v1/auth/login').send({ email, password }).expect(200)
      }
    } finally {
      await cleanupCompany(register.body.data.company.id as string)
    }
  })
})
