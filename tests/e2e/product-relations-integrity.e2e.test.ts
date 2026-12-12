import { Prisma } from '@prisma/client'
import request from 'supertest'
import { afterEach, describe, expect, it } from 'vitest'

import { prisma } from '../../src/shared/database/prisma.js'
import { app, authHeader, registerCompanyAndAdmin } from '../helpers/auth-helper.js'
import { cleanupCompanies } from '../helpers/cleanup.js'
import { uniqueSuffix } from '../helpers/test-data.js'

// Garante a regra declarada no schema.prisma (onDelete: Restrict em
// Product.category e Product.supplier): o banco recusa apagar de verdade uma
// categoria ou um fornecedor que ainda tem produto ligado. A API só faz soft
// delete, então isso protege contra SQL manual e scripts, não contra a API.

async function createLinkedProduct(companyId: string) {
  const suffix = uniqueSuffix()
  const category = await prisma.category.create({
    data: { companyId, name: `Integrity Category ${suffix}` },
  })
  const supplier = await prisma.supplier.create({
    data: {
      companyId,
      corporateName: `Integrity Corp ${suffix}`,
      tradeName: `Integrity ${suffix}`,
      document: `integrity-${suffix}`,
    },
  })
  const product = await prisma.product.create({
    data: {
      companyId,
      categoryId: category.id,
      supplierId: supplier.id,
      name: `Integrity Product ${suffix}`,
      sku: `integrity-${suffix}`,
      price: 10,
    },
  })

  return { category, supplier, product }
}

async function expectForeignKeyViolation(operation: Promise<unknown>): Promise<void> {
  const error = await operation.then(
    () => null,
    (caught: unknown) => caught,
  )

  expect(error).toBeInstanceOf(Prisma.PrismaClientKnownRequestError)
  expect((error as Prisma.PrismaClientKnownRequestError).code).toBe('P2003')
}

describe('Product relations integrity E2E', () => {
  const companyIds: string[] = []

  afterEach(async () => {
    await cleanupCompanies(companyIds)
    companyIds.length = 0
  })

  it('refuses a hard delete of a category that still has products', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)
    const { category, product } = await createLinkedProduct(admin.companyId)

    await expectForeignKeyViolation(prisma.category.delete({ where: { id: category.id } }))

    const stored = await prisma.product.findUniqueOrThrow({ where: { id: product.id } })
    expect(stored.categoryId).toBe(category.id)
  })

  it('refuses a hard delete of a supplier that still has products', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)
    const { supplier, product } = await createLinkedProduct(admin.companyId)

    await expectForeignKeyViolation(prisma.supplier.delete({ where: { id: supplier.id } }))

    const stored = await prisma.product.findUniqueOrThrow({ where: { id: product.id } })
    expect(stored.supplierId).toBe(supplier.id)
  })

  it('keeps the soft delete through the API working for a category in use', async () => {
    const admin = await registerCompanyAndAdmin()
    companyIds.push(admin.companyId)
    const { category, product } = await createLinkedProduct(admin.companyId)

    await request(app)
      .delete(`/api/v1/categories/${category.id}`)
      .set(authHeader(admin.accessToken))
      .expect(204)

    const storedCategory = await prisma.category.findUniqueOrThrow({ where: { id: category.id } })
    const storedProduct = await prisma.product.findUniqueOrThrow({ where: { id: product.id } })
    expect(storedCategory.deletedAt).not.toBeNull()
    expect(storedProduct.categoryId).toBe(category.id)
  })
})
