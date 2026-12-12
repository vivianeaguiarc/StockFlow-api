import request from 'supertest'
import { afterEach, describe, expect, it } from 'vitest'

import { getAuthTokens } from '../helpers/api-response.js'
import { app, authHeader, registerCompanyAndAdmin } from '../helpers/auth-helper.js'
import { cleanupCompanies } from '../helpers/cleanup.js'
import { uniqueSuffix } from '../helpers/test-data.js'

describe('Audit Logs E2E', () => {
  const companyIds: string[] = []

  afterEach(async () => {
    await cleanupCompanies(companyIds)
    companyIds.length = 0
  })

  it('returns 403 when manager tries to list audit logs', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)

    const managerEmail = `manager-${uniqueSuffix()}@test.com`

    await request(app)
      .post('/api/v1/users')
      .set(authHeader(admin.accessToken))
      .send({
        firstName: 'Manager',
        lastName: 'User',
        email: managerEmail,
        password: 'Test@123456',
        role: 'MANAGER',
      })
      .expect(201)

    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: managerEmail, password: 'Test@123456' })
      .expect(200)

    const { accessToken } = getAuthTokens(login.body)

    await request(app).get('/api/v1/audit/logs').set(authHeader(accessToken)).expect(403)
  })

  it('supports pagination, sorting and filters on list', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)

    const suffix = uniqueSuffix()

    await request(app)
      .post('/api/v1/categories')
      .set(authHeader(admin.accessToken))
      .send({ name: `Audit Category ${suffix}` })
      .expect(201)

    const list = await request(app)
      .get('/api/v1/audit/logs?page=1&pageSize=5&sortBy=createdAt&sortOrder=desc')
      .set(authHeader(admin.accessToken))
      .expect(200)

    expect(list.body.pagination).toMatchObject({
      page: 1,
      limit: 5,
      totalItems: expect.any(Number),
      totalPages: expect.any(Number),
    })
    expect(list.body.data.length).toBeGreaterThan(0)

    const createLogs = await request(app)
      .get('/api/v1/audit/logs?action=CREATE')
      .set(authHeader(admin.accessToken))
      .expect(200)

    expect(createLogs.body.data.every((log: { action: string }) => log.action === 'CREATE')).toBe(
      true,
    )

    const entityLogs = await request(app)
      .get('/api/v1/audit/logs?entity=Category')
      .set(authHeader(admin.accessToken))
      .expect(200)

    expect(
      entityLogs.body.data.every((log: { entity: string }) =>
        log.entity.toLowerCase().includes('category'),
      ),
    ).toBe(true)

    const userLogs = await request(app)
      .get(`/api/audit/logs?userId=${admin.userId}`)
      .set(authHeader(admin.accessToken))
      .expect(200)

    expect(userLogs.body.data.every((log: { userId: string }) => log.userId === admin.userId)).toBe(
      true,
    )
  })

  it('gets a log by id and hides it from another company', async () => {
    const companyA = await registerCompanyAndAdmin(`audit-get-a-${uniqueSuffix()}`)
    const companyB = await registerCompanyAndAdmin(`audit-get-b-${uniqueSuffix()}`)
    companyIds.push(companyA.companyId, companyB.companyId)

    const category = await request(app)
      .post('/api/v1/categories')
      .set(authHeader(companyA.accessToken))
      .send({ name: `Audit Get ${uniqueSuffix()}` })
      .expect(201)
    const categoryId = category.body.data.id as string

    const list = await request(app)
      .get(`/api/v1/audit/logs?entity=Category`)
      .set(authHeader(companyA.accessToken))
      .expect(200)
    const log = (list.body.data as Array<{ id: string; entityId: string }>).find(
      (item) => item.entityId === categoryId,
    )
    expect(log).toBeDefined()

    const found = await request(app)
      .get(`/api/v1/audit/logs/${log!.id}`)
      .set(authHeader(companyA.accessToken))
      .expect(200)
    expect(found.body.data).toMatchObject({
      id: log!.id,
      companyId: companyA.companyId,
      entity: 'Category',
      entityId: categoryId,
    })

    await request(app)
      .get(`/api/v1/audit/logs/${log!.id}`)
      .set(authHeader(companyB.accessToken))
      .expect(404)
  })

  it('returns 404 for an unknown audit log id', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)

    await request(app)
      .get('/api/v1/audit/logs/00000000-0000-0000-0000-000000000000')
      .set(authHeader(admin.accessToken))
      .expect(404)
  })
})
