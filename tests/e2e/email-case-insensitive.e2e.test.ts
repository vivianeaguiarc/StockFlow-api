import bcrypt from 'bcryptjs'
import request from 'supertest'
import { afterEach, describe, expect, it } from 'vitest'

import { prisma } from '../../src/shared/database/prisma.js'
import { app, authHeader, registerCompanyAndAdmin } from '../helpers/auth-helper.js'
import { cleanupCompanies } from '../helpers/cleanup.js'
import { DEFAULT_TEST_PASSWORD, uniqueSuffix } from '../helpers/test-data.js'

// E-mail não diferencia maiúsculas: "Ana@Example.com" e "ana@example.com" são
// a mesma caixa de entrada. A API normaliza para minúsculas na entrada e o
// login também encontra contas antigas gravadas com maiúsculas.

describe('Case-insensitive e-mail E2E', () => {
  const companyIds: string[] = []

  afterEach(async () => {
    await cleanupCompanies(companyIds)
    companyIds.length = 0
  })

  it('stores the e-mail in lowercase on register and logs in with any casing', async () => {
    const suffix = uniqueSuffix()
    const mixedCaseEmail = `Admin.${suffix}@Example.COM`

    const register = await request(app)
      .post('/api/v1/auth/register')
      .send({
        company: { name: `Case Co ${suffix}`, email: `Company.${suffix}@Example.COM` },
        admin: {
          firstName: 'Ana',
          lastName: 'Case',
          email: mixedCaseEmail,
          password: DEFAULT_TEST_PASSWORD,
        },
      })
      .expect(201)
    companyIds.push(register.body.data.company.id as string)

    expect(register.body.data.admin.email).toBe(mixedCaseEmail.toLowerCase())
    expect(register.body.data.company.email).toBe(`company.${suffix}@example.com`)

    for (const email of [
      mixedCaseEmail,
      mixedCaseEmail.toLowerCase(),
      mixedCaseEmail.toUpperCase(),
    ]) {
      await request(app)
        .post('/api/v1/auth/login')
        .send({ email, password: DEFAULT_TEST_PASSWORD })
        .expect(200)
    }
  })

  it('rejects a new user whose e-mail differs from an existing one only by case', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)

    const response = await request(app)
      .post('/api/v1/users')
      .set(authHeader(admin.accessToken))
      .send({
        firstName: 'Dup',
        lastName: 'Case',
        email: admin.email.toUpperCase(),
        password: DEFAULT_TEST_PASSWORD,
        role: 'USER',
      })

    expect(response.status).toBe(409)
  })

  it('still logs in a legacy account stored with uppercase letters', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)
    const legacyEmail = `Legacy.${uniqueSuffix()}@Example.com`

    // Simula um registro gravado antes da normalização (direto no banco).
    await prisma.user.create({
      data: {
        companyId: admin.companyId,
        firstName: 'Legacy',
        lastName: 'User',
        email: legacyEmail,
        passwordHash: await bcrypt.hash(DEFAULT_TEST_PASSWORD, 4),
      },
    })

    await request(app)
      .post('/api/v1/auth/login')
      .send({ email: legacyEmail.toLowerCase(), password: DEFAULT_TEST_PASSWORD })
      .expect(200)
  })

  it('does not create a lowercase duplicate of a legacy uppercase account', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)
    const legacyEmail = `Legacy.${uniqueSuffix()}@Example.com`

    await prisma.user.create({
      data: {
        companyId: admin.companyId,
        firstName: 'Legacy',
        lastName: 'User',
        email: legacyEmail,
        passwordHash: await bcrypt.hash(DEFAULT_TEST_PASSWORD, 4),
      },
    })

    await request(app)
      .post('/api/v1/users')
      .set(authHeader(admin.accessToken))
      .send({
        firstName: 'Dup',
        lastName: 'Legacy',
        email: legacyEmail.toLowerCase(),
        password: DEFAULT_TEST_PASSWORD,
        role: 'USER',
      })
      .expect(409)
  })

  it('refuses to guess between legacy accounts that differ only by case', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)
    const suffix = uniqueSuffix()
    const passwordHash = await bcrypt.hash(DEFAULT_TEST_PASSWORD, 4)

    for (const email of [`Twin.${suffix}@Example.com`, `TWIN.${suffix}@example.com`]) {
      await prisma.user.create({
        data: {
          companyId: admin.companyId,
          firstName: 'Twin',
          lastName: 'User',
          email,
          passwordHash,
        },
      })
    }

    await request(app)
      .post('/api/v1/auth/login')
      .send({ email: `twin.${suffix}@example.com`, password: DEFAULT_TEST_PASSWORD })
      .expect(401)
  })
})
