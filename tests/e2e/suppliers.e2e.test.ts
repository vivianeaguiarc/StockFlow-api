import request from 'supertest'
import { afterEach, describe, expect, it } from 'vitest'

import {
  app,
  authHeader,
  createUserWithRole,
  registerCompanyAndAdmin,
} from '../helpers/auth-helper.js'
import { cleanupCompanies } from '../helpers/cleanup.js'
import { uniqueSuffix } from '../helpers/test-data.js'

describe('Suppliers E2E', () => {
  const companyIds: string[] = []

  afterEach(async () => {
    await cleanupCompanies(companyIds)
    companyIds.length = 0
  })

  it('returns 401 when creating supplier without token', async () => {
    await request(app)
      .post('/api/v1/suppliers')
      .send({
        corporateName: 'Corp',
        tradeName: 'Trade',
        document: `doc-${uniqueSuffix()}`,
      })
      .expect(401)
  })

  it('supports create, list, get, update and soft delete', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)

    const suffix = uniqueSuffix()

    const created = await request(app)
      .post('/api/v1/suppliers')
      .set(authHeader(admin.accessToken))
      .send({
        corporateName: `Corporate ${suffix}`,
        tradeName: `Trade ${suffix}`,
        document: `supplier-doc-${suffix}`,
        email: `supplier-${suffix}@test.com`,
      })
      .expect(201)

    const supplierId = created.body.data.id as string

    const list = await request(app)
      .get('/api/v1/suppliers')
      .set(authHeader(admin.accessToken))
      .expect(200)

    expect(list.body.data.some((item: { id: string }) => item.id === supplierId)).toBe(true)

    const fetched = await request(app)
      .get(`/api/suppliers/${supplierId}`)
      .set(authHeader(admin.accessToken))
      .expect(200)

    expect(fetched.body.data.document).toBe(`supplier-doc-${suffix}`)

    const updated = await request(app)
      .patch(`/api/suppliers/${supplierId}`)
      .set(authHeader(admin.accessToken))
      .send({ tradeName: `Updated Trade ${suffix}` })
      .expect(200)

    expect(updated.body.data.tradeName).toBe(`Updated Trade ${suffix}`)

    await request(app)
      .delete(`/api/suppliers/${supplierId}`)
      .set(authHeader(admin.accessToken))
      .expect(204)

    await request(app)
      .get(`/api/suppliers/${supplierId}`)
      .set(authHeader(admin.accessToken))
      .expect(404)
  })

  it('returns 403 when manager tries to delete supplier', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)

    const manager = await createUserWithRole(admin.accessToken, 'MANAGER')
    const suffix = uniqueSuffix()

    const created = await request(app)
      .post('/api/v1/suppliers')
      .set(authHeader(manager.accessToken))
      .send({
        corporateName: `Corp ${suffix}`,
        tradeName: `Trade ${suffix}`,
        document: `mgr-doc-${suffix}`,
      })
      .expect(201)

    await request(app)
      .delete(`/api/suppliers/${created.body.data.id as string}`)
      .set(authHeader(manager.accessToken))
      .expect(403)
  })

  it('does not expose suppliers from another company', async () => {
    const companyA = await registerCompanyAndAdmin(`sup-a-${uniqueSuffix()}`)
    const companyB = await registerCompanyAndAdmin(`sup-b-${uniqueSuffix()}`)
    companyIds.push(companyA.companyId, companyB.companyId)

    const suffix = uniqueSuffix()

    const created = await request(app)
      .post('/api/v1/suppliers')
      .set(authHeader(companyA.accessToken))
      .send({
        corporateName: `Corp ${suffix}`,
        tradeName: `Trade ${suffix}`,
        document: `private-doc-${suffix}`,
      })
      .expect(201)

    const supplierId = created.body.data.id as string

    await request(app)
      .get(`/api/suppliers/${supplierId}`)
      .set(authHeader(companyB.accessToken))
      .expect(404)
  })

  it('supports pagination, sorting and filters on list', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)

    const suffix = uniqueSuffix()

    await request(app)
      .post('/api/v1/suppliers')
      .set(authHeader(admin.accessToken))
      .send({
        corporateName: `Tech Solutions ${suffix}`,
        tradeName: `Tech ${suffix}`,
        document: `tech-doc-${suffix}`,
      })
      .expect(201)

    const search = await request(app)
      .get('/api/v1/suppliers?search=tech')
      .set(authHeader(admin.accessToken))
      .expect(200)

    expect(search.body.data.length).toBeGreaterThan(0)
    expect(
      search.body.data.some(
        (item: { corporateName: string; tradeName: string }) =>
          item.corporateName.toLowerCase().includes('tech') ||
          item.tradeName.toLowerCase().includes('tech'),
      ),
    ).toBe(true)

    const paginated = await request(app)
      .get('/api/v1/suppliers?page=1&pageSize=1&sortBy=corporateName&sortOrder=asc')
      .set(authHeader(admin.accessToken))
      .expect(200)

    expect(paginated.body.data).toHaveLength(1)
    expect(paginated.body.pagination.limit).toBe(1)
  })

  it('returns 409 for a duplicate document or e-mail in the same company', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)
    const suffix = uniqueSuffix()
    const base = {
      corporateName: `Dup Corp ${suffix}`,
      tradeName: `Dup ${suffix}`,
      document: `dup-doc-${suffix}`,
      email: `dup-${suffix}@test.com`,
    }

    await request(app)
      .post('/api/v1/suppliers')
      .set(authHeader(admin.accessToken))
      .send(base)
      .expect(201)

    const sameDocument = await request(app)
      .post('/api/v1/suppliers')
      .set(authHeader(admin.accessToken))
      .send({ ...base, email: `other-${suffix}@test.com` })
      .expect(409)
    expect(sameDocument.body.message).toBe('Supplier document already exists for this company')

    const sameEmail = await request(app)
      .post('/api/v1/suppliers')
      .set(authHeader(admin.accessToken))
      .send({ ...base, document: `other-doc-${suffix}`, email: base.email.toUpperCase() })
      .expect(409)
    expect(sameEmail.body.message).toBe('Supplier email already exists for this company')

    const second = await request(app)
      .post('/api/v1/suppliers')
      .set(authHeader(admin.accessToken))
      .send({ ...base, document: `second-doc-${suffix}`, email: `second-${suffix}@test.com` })
      .expect(201)

    await request(app)
      .patch(`/api/v1/suppliers/${second.body.data.id as string}`)
      .set(authHeader(admin.accessToken))
      .send({ document: base.document })
      .expect(409)
  })

  it('allows the same supplier document in different companies', async () => {
    const companyA = await registerCompanyAndAdmin(`sup-a-${uniqueSuffix()}`)
    const companyB = await registerCompanyAndAdmin(`sup-b-${uniqueSuffix()}`)
    companyIds.push(companyA.companyId, companyB.companyId)
    const document = `shared-doc-${uniqueSuffix()}`

    for (const company of [companyA, companyB]) {
      await request(app)
        .post('/api/v1/suppliers')
        .set(authHeader(company.accessToken))
        .send({ corporateName: 'Shared Corp', tradeName: 'Shared', document })
        .expect(201)
    }
  })
})
