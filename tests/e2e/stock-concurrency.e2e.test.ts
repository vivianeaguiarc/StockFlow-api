import request from 'supertest'
import { afterEach, describe, expect, it } from 'vitest'

import { app, authHeader, registerCompanyAndAdmin } from '../helpers/auth-helper.js'
import { cleanupCompanies } from '../helpers/cleanup.js'
import { uniqueSuffix } from '../helpers/test-data.js'

const CONCURRENT_REQUESTS = 20

async function createProduct(token: string, quantity: number): Promise<string> {
  const suffix = uniqueSuffix()
  const response = await request(app)
    .post('/api/v1/products')
    .set(authHeader(token))
    .send({ name: `Concurrency Product ${suffix}`, sku: `conc-${suffix}`, price: 10, quantity })
    .expect(201)

  return response.body.data.id as string
}

async function getQuantity(token: string, productId: string): Promise<number> {
  const response = await request(app)
    .get(`/api/v1/products/${productId}`)
    .set(authHeader(token))
    .expect(200)

  return response.body.data.quantity as number
}

function postMovementsInParallel(
  token: string,
  productId: string,
  body: Record<string, unknown>,
  path: 'product' | 'inventory',
) {
  return Promise.all(
    Array.from({ length: CONCURRENT_REQUESTS }, () =>
      path === 'product'
        ? request(app)
            .post(`/api/v1/products/${productId}/stock-movements`)
            .set(authHeader(token))
            .send(body)
        : request(app)
            .post('/api/v1/inventory/movements')
            .set(authHeader(token))
            .send({ ...body, productId }),
    ),
  )
}

describe('Stock movements under concurrency E2E', () => {
  const companyIds: string[] = []

  afterEach(async () => {
    await cleanupCompanies(companyIds)
    companyIds.length = 0
  })

  it.each(['product', 'inventory'] as const)(
    'does not lose updates on concurrent IN movements (%s endpoint)',
    async (path) => {
      const admin = await registerCompanyAndAdmin()
      companyIds.push(admin.companyId)
      const productId = await createProduct(admin.accessToken, 0)

      const responses = await postMovementsInParallel(
        admin.accessToken,
        productId,
        { type: 'IN', quantity: 1 },
        path,
      )

      expect(responses.map((response) => response.status)).toEqual(
        Array(CONCURRENT_REQUESTS).fill(201),
      )
      expect(await getQuantity(admin.accessToken, productId)).toBe(CONCURRENT_REQUESTS)

      // Cada movimentação parte do saldo deixado pela anterior: 0→1, 1→2, ..., 19→20.
      const chain = responses
        .map((response) => response.body.data as { previousQuantity: number; newQuantity: number })
        .sort((a, b) => a.previousQuantity - b.previousQuantity)

      chain.forEach((movement, index) => {
        expect(movement).toMatchObject({ previousQuantity: index, newQuantity: index + 1 })
      })
    },
  )

  it.each(['product', 'inventory'] as const)(
    'never sells more than available on concurrent OUT movements (%s endpoint)',
    async (path) => {
      const available = 5
      const admin = await registerCompanyAndAdmin()
      companyIds.push(admin.companyId)
      const productId = await createProduct(admin.accessToken, available)

      const responses = await postMovementsInParallel(
        admin.accessToken,
        productId,
        { type: 'OUT', quantity: 1 },
        path,
      )
      const statuses = responses.map((response) => response.status)

      expect(statuses.filter((status) => status === 201)).toHaveLength(available)
      expect(statuses.filter((status) => status === 409)).toHaveLength(
        CONCURRENT_REQUESTS - available,
      )
      expect(await getQuantity(admin.accessToken, productId)).toBe(0)
    },
  )
})
