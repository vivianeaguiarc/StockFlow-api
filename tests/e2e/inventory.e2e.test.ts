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

async function createProductWithStock(
  token: string,
  suffix: string,
  quantity: number,
): Promise<string> {
  const category = await request(app)
    .post('/api/v1/categories')
    .set(authHeader(token))
    .send({ name: `Inv Category ${suffix}` })
    .expect(201)

  const supplier = await request(app)
    .post('/api/v1/suppliers')
    .set(authHeader(token))
    .send({
      corporateName: `Inv Corp ${suffix}`,
      tradeName: `Inv Trade ${suffix}`,
      document: `inv-supplier-${suffix}`,
    })
    .expect(201)

  const product = await request(app)
    .post('/api/v1/products')
    .set(authHeader(token))
    .send({
      categoryId: category.body.data.id as string,
      supplierId: supplier.body.data.id as string,
      name: `Inventory Product ${suffix}`,
      sku: `inv-sku-${suffix}`,
      price: 20,
      quantity,
    })
    .expect(201)

  return product.body.data.id as string
}

describe('Inventory Movements E2E', () => {
  const companyIds: string[] = []

  afterEach(async () => {
    await cleanupCompanies(companyIds)
    companyIds.length = 0
  })

  it('returns 401 when creating movement without token', async () => {
    await request(app)
      .post('/api/v1/inventory/movements')
      .send({
        productId: 'fake',
        type: 'IN',
        quantity: 1,
        reason: 'Test',
      })
      .expect(401)
  })

  it('increases stock with IN movement', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)

    const suffix = uniqueSuffix()
    const productId = await createProductWithStock(admin.accessToken, suffix, 10)

    const movement = await request(app)
      .post('/api/v1/inventory/movements')
      .set(authHeader(admin.accessToken))
      .send({
        productId,
        type: 'IN',
        quantity: 5,
        reason: 'Restock',
      })
      .expect(201)

    expect(movement.body.data).toMatchObject({
      productId,
      type: 'IN',
      previousQuantity: 10,
      newQuantity: 15,
    })

    const product = await request(app)
      .get(`/api/products/${productId}`)
      .set(authHeader(admin.accessToken))
      .expect(200)

    expect(product.body.data.quantity).toBe(15)
  })

  it('decreases stock with OUT movement', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)

    const suffix = uniqueSuffix()
    const productId = await createProductWithStock(admin.accessToken, suffix, 20)

    const movement = await request(app)
      .post('/api/v1/inventory/movements')
      .set(authHeader(admin.accessToken))
      .send({
        productId,
        type: 'OUT',
        quantity: 8,
        reason: 'Sale',
      })
      .expect(201)

    expect(movement.body.data).toMatchObject({
      type: 'OUT',
      previousQuantity: 20,
      newQuantity: 12,
    })

    const product = await request(app)
      .get(`/api/products/${productId}`)
      .set(authHeader(admin.accessToken))
      .expect(200)

    expect(product.body.data.quantity).toBe(12)
  })

  it('returns 409 when OUT exceeds available stock', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)

    const suffix = uniqueSuffix()
    const productId = await createProductWithStock(admin.accessToken, suffix, 3)

    const response = await request(app)
      .post('/api/v1/inventory/movements')
      .set(authHeader(admin.accessToken))
      .send({
        productId,
        type: 'OUT',
        quantity: 10,
        reason: 'Invalid exit',
      })
      .expect(409)

    expect(response.body.message).toBe('Insufficient stock')
  })

  it('returns 403 when employee tries to list movements', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)

    const employee = await createUserWithRole(admin.accessToken, 'USER')

    await request(app)
      .get('/api/v1/inventory/movements')
      .set(authHeader(employee.accessToken))
      .expect(403)
  })

  it('returns 403 when employee tries to create movement', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)

    const employee = await createUserWithRole(admin.accessToken, 'USER')
    const suffix = uniqueSuffix()
    const productId = await createProductWithStock(admin.accessToken, suffix, 5)

    await request(app)
      .post('/api/v1/inventory/movements')
      .set(authHeader(employee.accessToken))
      .send({
        productId,
        type: 'IN',
        quantity: 2,
        reason: 'Employee entry',
      })
      .expect(403)
  })

  it('does not allow movement on product from another company', async () => {
    const companyA = await registerCompanyAndAdmin(`inv-a-${uniqueSuffix()}`)
    const companyB = await registerCompanyAndAdmin(`inv-b-${uniqueSuffix()}`)
    companyIds.push(companyA.companyId, companyB.companyId)

    const suffix = uniqueSuffix()
    const productId = await createProductWithStock(companyA.accessToken, suffix, 10)

    await request(app)
      .post('/api/v1/inventory/movements')
      .set(authHeader(companyB.accessToken))
      .send({
        productId,
        type: 'IN',
        quantity: 1,
        reason: 'Cross tenant',
      })
      .expect(404)
  })

  it('lists movements of the company with pagination, newest first', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)
    const productId = await createProductWithStock(admin.accessToken, uniqueSuffix(), 10)

    for (const quantity of [1, 2, 3]) {
      await request(app)
        .post('/api/v1/inventory/movements')
        .set(authHeader(admin.accessToken))
        .send({ productId, type: 'IN', quantity, reason: `Restock ${quantity}` })
        .expect(201)
    }

    const page1 = await request(app)
      .get('/api/v1/inventory/movements?page=1&pageSize=2&sortOrder=desc')
      .set(authHeader(admin.accessToken))
      .expect(200)

    expect(page1.body.data).toHaveLength(2)
    expect(page1.body.data[0]).toMatchObject({ productId, type: 'IN', quantity: 3 })
    expect(page1.body.pagination).toMatchObject({
      page: 1,
      limit: 2,
      totalItems: 3,
      totalPages: 2,
      hasNextPage: true,
    })

    const page2 = await request(app)
      .get('/api/v1/inventory/movements?page=2&pageSize=2&sortOrder=desc')
      .set(authHeader(admin.accessToken))
      .expect(200)

    expect(page2.body.data).toHaveLength(1)
    expect(page2.body.data[0]).toMatchObject({ quantity: 1 })
  })

  it('returns 400 for an invalid pagination query', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)

    await request(app)
      .get('/api/v1/inventory/movements?page=0')
      .set(authHeader(admin.accessToken))
      .expect(400)
  })

  it('gets a movement by id and hides it from another company', async () => {
    const companyA = await registerCompanyAndAdmin(`inv-get-a-${uniqueSuffix()}`)
    const companyB = await registerCompanyAndAdmin(`inv-get-b-${uniqueSuffix()}`)
    companyIds.push(companyA.companyId, companyB.companyId)
    const productId = await createProductWithStock(companyA.accessToken, uniqueSuffix(), 10)

    const created = await request(app)
      .post('/api/v1/inventory/movements')
      .set(authHeader(companyA.accessToken))
      .send({ productId, type: 'OUT', quantity: 4, reason: 'Sale' })
      .expect(201)
    const movementId = created.body.data.id as string

    const found = await request(app)
      .get(`/api/v1/inventory/movements/${movementId}`)
      .set(authHeader(companyA.accessToken))
      .expect(200)

    expect(found.body.data).toMatchObject({
      id: movementId,
      productId,
      type: 'OUT',
      quantity: 4,
      previousQuantity: 10,
      newQuantity: 6,
    })

    await request(app)
      .get(`/api/v1/inventory/movements/${movementId}`)
      .set(authHeader(companyB.accessToken))
      .expect(404)

    const otherList = await request(app)
      .get('/api/v1/inventory/movements')
      .set(authHeader(companyB.accessToken))
      .expect(200)
    expect(otherList.body.data).toHaveLength(0)
  })

  it('returns 404 for an unknown movement id', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)

    await request(app)
      .get('/api/v1/inventory/movements/does-not-exist')
      .set(authHeader(admin.accessToken))
      .expect(404)
  })

  it('rejects ADJUSTMENT without reason on the inventory endpoint', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)
    const productId = await createProductWithStock(admin.accessToken, uniqueSuffix(), 10)

    const response = await request(app)
      .post('/api/v1/inventory/movements')
      .set(authHeader(admin.accessToken))
      .send({ productId, type: 'ADJUSTMENT', quantity: 3 })
      .expect(422)
    expect(response.body.message).toBe('Reason is required for ADJUSTMENT movements')

    await request(app)
      .post('/api/v1/inventory/movements')
      .set(authHeader(admin.accessToken))
      .send({ productId, type: 'ADJUSTMENT', quantity: 3, reason: 'Physical count' })
      .expect(201)
  })

  it('records the same audit entry as the products endpoint (STOCK_ENTRY, full movement)', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)
    const productId = await createProductWithStock(admin.accessToken, uniqueSuffix(), 10)

    const created = await request(app)
      .post('/api/v1/inventory/movements')
      .set(authHeader(admin.accessToken))
      .send({ productId, type: 'IN', quantity: 5, reason: 'Restock' })
      .expect(201)

    const logs = await request(app)
      .get('/api/v1/audit/logs?action=STOCK_ENTRY&entity=StockMovement')
      .set(authHeader(admin.accessToken))
      .expect(200)

    const log = (logs.body.data as Array<Record<string, unknown>>).find(
      (item) => item.entityId === created.body.data.id,
    )
    expect(log).toMatchObject({
      action: 'STOCK_ENTRY',
      oldValue: { productId, quantity: 10 },
      newValue: {
        id: created.body.data.id,
        productId,
        type: 'IN',
        quantity: 5,
        previousQuantity: 10,
        newQuantity: 15,
        reason: 'Restock',
      },
    })
  })

  it('announces the deprecation only on routes that have a replacement (RFC 9745)', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)
    const productId = await createProductWithStock(admin.accessToken, uniqueSuffix(), 10)

    const created = await request(app)
      .post('/api/v1/inventory/movements')
      .set(authHeader(admin.accessToken))
      .send({ productId, type: 'IN', quantity: 1 })
      .expect(201)
    expect(created.headers['deprecation']).toBe('@1797033600')
    expect(created.headers['link']).toBe('</api/docs>; rel="deprecation"; type="text/html"')

    const list = await request(app)
      .get('/api/v1/inventory/movements')
      .set(authHeader(admin.accessToken))
      .expect(200)
    expect(list.headers['deprecation']).toBe('@1797033600')
    expect(list.headers['link']).toBe('</api/docs>; rel="deprecation"; type="text/html"')

    // GET by id has no replacement route yet, so it is not deprecated.
    const byId = await request(app)
      .get(`/api/v1/inventory/movements/${created.body.data.id as string}`)
      .set(authHeader(admin.accessToken))
      .expect(200)
    expect(byId.headers['deprecation']).toBeUndefined()
    expect(byId.headers['link']).toBeUndefined()

    const products = await request(app)
      .get('/api/v1/products')
      .set(authHeader(admin.accessToken))
      .expect(200)
    expect(products.headers['deprecation']).toBeUndefined()
  })
})
