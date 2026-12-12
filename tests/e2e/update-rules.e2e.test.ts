import request from 'supertest'
import { afterEach, describe, expect, it } from 'vitest'

import {
  app,
  authHeader,
  createUserWithRole,
  login,
  registerCompanyAndAdmin,
  type RegisteredCompany,
} from '../helpers/auth-helper.js'
import { cleanupCompanies } from '../helpers/cleanup.js'
import { DEFAULT_TEST_PASSWORD, uniqueSuffix } from '../helpers/test-data.js'

/**
 * Caminhos de erro e regras de negócio das operações de atualização:
 * conflitos de unicidade (409), isolamento entre empresas no PATCH,
 * proteção do último ADMIN e troca de senha.
 */

const companyIds: string[] = []

afterEach(async () => {
  await cleanupCompanies(companyIds)
  companyIds.length = 0
})

async function newCompany(): Promise<RegisteredCompany> {
  const company = await registerCompanyAndAdmin()
  companyIds.push(company.companyId)
  return company
}

async function createCategory(token: string, name: string): Promise<string> {
  const response = await request(app)
    .post('/api/v1/categories')
    .set(authHeader(token))
    .send({ name })
    .expect(201)
  return response.body.data.id as string
}

async function createSupplier(token: string, suffix: string): Promise<string> {
  const response = await request(app)
    .post('/api/v1/suppliers')
    .set(authHeader(token))
    .send({
      corporateName: `Corp ${suffix}`,
      tradeName: `Trade ${suffix}`,
      document: `sup-doc-${suffix}`,
    })
    .expect(201)
  return response.body.data.id as string
}

async function createProduct(
  token: string,
  data: { sku: string; barcode?: string },
): Promise<string> {
  const response = await request(app)
    .post('/api/v1/products')
    .set(authHeader(token))
    .send({ name: `Product ${data.sku}`, price: 10, quantity: 0, ...data })
    .expect(201)
  return response.body.data.id as string
}

describe('PATCH /products/:id', () => {
  it('rejects a category or supplier that belongs to another company', async () => {
    const owner = await newCompany()
    const other = await newCompany()
    const productId = await createProduct(owner.accessToken, { sku: `sku-${uniqueSuffix()}` })
    const foreignCategory = await createCategory(other.accessToken, `Foreign ${uniqueSuffix()}`)
    const foreignSupplier = await createSupplier(other.accessToken, uniqueSuffix())

    const category = await request(app)
      .patch(`/api/v1/products/${productId}`)
      .set(authHeader(owner.accessToken))
      .send({ categoryId: foreignCategory })
      .expect(404)
    expect(category.body.message).toBe('Category not found')

    const supplier = await request(app)
      .patch(`/api/v1/products/${productId}`)
      .set(authHeader(owner.accessToken))
      .send({ supplierId: foreignSupplier })
      .expect(404)
    expect(supplier.body.message).toBe('Supplier not found')

    const unchanged = await request(app)
      .get(`/api/v1/products/${productId}`)
      .set(authHeader(owner.accessToken))
      .expect(200)
    expect(unchanged.body.data).toMatchObject({ categoryId: null, supplierId: null })
  })

  it('returns 409 with a specific message for duplicated SKU or barcode', async () => {
    const admin = await newCompany()
    const suffix = uniqueSuffix()
    await createProduct(admin.accessToken, { sku: `taken-${suffix}`, barcode: `bar-${suffix}` })
    const productId = await createProduct(admin.accessToken, { sku: `free-${suffix}` })

    const sku = await request(app)
      .patch(`/api/v1/products/${productId}`)
      .set(authHeader(admin.accessToken))
      .send({ sku: `taken-${suffix}` })
      .expect(409)
    expect(sku.body.message).toBe('Product SKU already exists for this company')

    const barcode = await request(app)
      .patch(`/api/v1/products/${productId}`)
      .set(authHeader(admin.accessToken))
      .send({ barcode: `bar-${suffix}` })
      .expect(409)
    expect(barcode.body.message).toBe('Product barcode already exists for this company')
  })

  it('updates every optional field, including category and supplier of the same company', async () => {
    const admin = await newCompany()
    const suffix = uniqueSuffix()
    const productId = await createProduct(admin.accessToken, { sku: `full-${suffix}` })
    const categoryId = await createCategory(admin.accessToken, `Own ${suffix}`)
    const supplierId = await createSupplier(admin.accessToken, suffix)

    const response = await request(app)
      .patch(`/api/v1/products/${productId}`)
      .set(authHeader(admin.accessToken))
      .send({
        categoryId,
        supplierId,
        description: 'Updated description',
        sku: `full-new-${suffix}`,
        barcode: `full-bar-${suffix}`,
        price: 42.5,
        minimumStock: 7,
        active: false,
      })
      .expect(200)

    expect(response.body.data).toMatchObject({
      categoryId,
      supplierId,
      description: 'Updated description',
      sku: `full-new-${suffix}`,
      barcode: `full-bar-${suffix}`,
      minimumStock: 7,
      active: false,
    })
    expect(Number(response.body.data.price)).toBe(42.5)
  })
})

describe('PATCH /users/:id', () => {
  it('does not let the only ADMIN demote or deactivate themselves', async () => {
    const admin = await newCompany()

    const demote = await request(app)
      .patch(`/api/v1/users/${admin.userId}`)
      .set(authHeader(admin.accessToken))
      .send({ role: 'MANAGER' })
      .expect(409)
    expect(demote.body.message).toBe('Cannot remove the last admin of the company')

    const deactivate = await request(app)
      .patch(`/api/v1/users/${admin.userId}`)
      .set(authHeader(admin.accessToken))
      .send({ status: 'INACTIVE' })
      .expect(409)
    expect(deactivate.body.message).toBe('Cannot remove the last admin of the company')

    // Continua ADMIN e com acesso.
    await request(app).get('/api/v1/audit/logs').set(authHeader(admin.accessToken)).expect(200)
  })

  it('changes the password: the new one logs in and the old one stops working', async () => {
    const admin = await newCompany()
    const user = await createUserWithRole(admin.accessToken, 'USER')
    const newPassword = 'NovaSenha@2026'

    await request(app)
      .patch(`/api/v1/users/${user.userId}`)
      .set(authHeader(admin.accessToken))
      .send({ password: newPassword, lastName: 'Renamed' })
      .expect(200)

    await login(user.email, newPassword)
    await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: DEFAULT_TEST_PASSWORD })
      .expect(401)
  })

  it('returns 409 when changing the email to one already registered', async () => {
    const admin = await newCompany()
    const first = await createUserWithRole(admin.accessToken, 'USER')
    const second = await createUserWithRole(admin.accessToken, 'USER')

    const response = await request(app)
      .patch(`/api/v1/users/${second.userId}`)
      .set(authHeader(admin.accessToken))
      .send({ email: first.email })
      .expect(409)
    expect(response.body.message).toBe('Email already registered')
  })
})

describe('Categories and suppliers', () => {
  it('returns 409 for a duplicated category name on create and on update', async () => {
    const admin = await newCompany()
    const name = `Duplicated ${uniqueSuffix()}`
    await createCategory(admin.accessToken, name)
    const otherId = await createCategory(admin.accessToken, `Other ${uniqueSuffix()}`)

    const created = await request(app)
      .post('/api/v1/categories')
      .set(authHeader(admin.accessToken))
      .send({ name })
      .expect(409)
    expect(created.body.message).toBe('Category name already exists for this company')

    const updated = await request(app)
      .patch(`/api/v1/categories/${otherId}`)
      .set(authHeader(admin.accessToken))
      .send({ name })
      .expect(409)
    expect(updated.body.message).toBe('Category name already exists for this company')
  })

  it('allows the same category name in different companies', async () => {
    const first = await newCompany()
    const second = await newCompany()
    const name = `Shared ${uniqueSuffix()}`

    await createCategory(first.accessToken, name)
    await createCategory(second.accessToken, name)
  })

  it('updates category description and status, and lists by status', async () => {
    const admin = await newCompany()
    const categoryId = await createCategory(admin.accessToken, `Status ${uniqueSuffix()}`)

    const response = await request(app)
      .patch(`/api/v1/categories/${categoryId}`)
      .set(authHeader(admin.accessToken))
      .send({ description: 'Now inactive', status: 'INACTIVE' })
      .expect(200)
    expect(response.body.data).toMatchObject({ description: 'Now inactive', status: 'INACTIVE' })

    const inactive = await request(app)
      .get('/api/v1/categories?status=INACTIVE')
      .set(authHeader(admin.accessToken))
      .expect(200)
    expect(inactive.body.data.map((c: { id: string }) => c.id)).toEqual([categoryId])
  })

  it('updates supplier contact data and status, and lists by status', async () => {
    const admin = await newCompany()
    const suffix = uniqueSuffix()
    const supplierId = await createSupplier(admin.accessToken, suffix)

    const response = await request(app)
      .patch(`/api/v1/suppliers/${supplierId}`)
      .set(authHeader(admin.accessToken))
      .send({
        corporateName: `New Corp ${suffix}`,
        email: `contact-${suffix}@supplier.com`,
        phone: '11999990000',
        status: 'INACTIVE',
      })
      .expect(200)
    expect(response.body.data).toMatchObject({
      corporateName: `New Corp ${suffix}`,
      email: `contact-${suffix}@supplier.com`,
      phone: '11999990000',
      status: 'INACTIVE',
    })

    const inactive = await request(app)
      .get('/api/v1/suppliers?status=INACTIVE')
      .set(authHeader(admin.accessToken))
      .expect(200)
    expect(inactive.body.data.map((s: { id: string }) => s.id)).toEqual([supplierId])
  })
})

describe('Companies', () => {
  it('returns 409 when another company already uses the email or document', async () => {
    const admin = await newCompany()
    const other = await newCompany()
    const otherProfile = await request(app)
      .get('/api/v1/companies/me')
      .set(authHeader(other.accessToken))
      .expect(200)

    const email = await request(app)
      .patch(`/api/v1/companies/${admin.companyId}`)
      .set(authHeader(admin.accessToken))
      .send({ email: otherProfile.body.data.email })
      .expect(409)
    expect(email.body.message).toBe('Email already registered')

    const document = await request(app)
      .patch(`/api/v1/companies/${admin.companyId}`)
      .set(authHeader(admin.accessToken))
      .send({ document: otherProfile.body.data.document })
      .expect(409)
    expect(document.body.message).toBe('Company document already registered')

    const profile = await request(app)
      .patch('/api/v1/companies/me')
      .set(authHeader(admin.accessToken))
      .send({ email: otherProfile.body.data.email })
      .expect(409)
    expect(profile.body.message).toBe('Email already registered')
  })

  it('updates document, email and phone through PATCH /companies/:id', async () => {
    const admin = await newCompany()
    const suffix = uniqueSuffix()

    const response = await request(app)
      .patch(`/api/v1/companies/${admin.companyId}`)
      .set(authHeader(admin.accessToken))
      .send({
        document: `new-doc-${suffix}`,
        email: `new-${suffix}@company.com`,
        phone: '1133334444',
      })
      .expect(200)
    expect(response.body.data).toMatchObject({
      document: `new-doc-${suffix}`,
      email: `new-${suffix}@company.com`,
      phone: '1133334444',
    })
  })
})
