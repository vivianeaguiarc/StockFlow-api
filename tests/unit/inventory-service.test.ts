import { AuditAction, StockMovementType } from '@prisma/client'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { InventoryService } from '../../src/modules/inventory/services/InventoryService.js'
import type { StockMovementsService } from '../../src/modules/products/stock-movements/services/StockMovementsService.js'
import { createStockMovementsRepositoryMock } from '../helpers/mocks/stock-movements-repository.mock.js'

const movement = {
  id: 'movement-1',
  companyId: 'company-1',
  productId: 'product-1',
  userId: 'user-1',
  type: StockMovementType.IN,
  quantity: 5,
  previousQuantity: 10,
  newQuantity: 15,
  reason: 'Restock',
  createdAt: new Date('2026-12-12T00:00:00.000Z'),
}

describe('InventoryService', () => {
  const repository = createStockMovementsRepositoryMock()
  const create = vi.fn()
  const stockMovementsService = { create } as unknown as StockMovementsService
  const service = new InventoryService(repository, stockMovementsService)

  beforeEach(() => {
    vi.clearAllMocks()
    create.mockResolvedValue(movement)
  })

  it.each([
    ['IN', AuditAction.STOCK_ENTRY],
    ['OUT', AuditAction.STOCK_EXIT],
    ['ADJUSTMENT', AuditAction.STOCK_ADJUSTMENT],
  ] as const)(
    'delegates %s to the shared StockMovementsService with audit action %s',
    async (type, action) => {
      const result = await service.createMovement('company-1', 'user-1', {
        productId: 'product-1',
        type,
        quantity: 5,
        reason: 'Restock',
      })

      expect(result).toBe(movement)
      expect(create).toHaveBeenCalledWith(
        'company-1',
        'user-1',
        'product-1',
        { type, quantity: 5, reason: 'Restock' },
        undefined,
        expect.objectContaining({ action }),
      )
    },
  )

  it('keeps the summarized audit payload this endpoint always recorded', async () => {
    await service.createMovement('company-1', 'user-1', {
      productId: 'product-1',
      type: 'IN',
      quantity: 5,
      reason: 'Restock',
    })

    const auditOptions = create.mock.calls[0]?.[5] as {
      buildNewValue: (value: typeof movement) => Record<string, unknown>
    }

    expect(auditOptions.buildNewValue(movement)).toEqual({
      productId: 'product-1',
      quantity: 15,
      type: 'IN',
      reason: 'Restock',
    })
  })

  it('reads a movement through the repository, scoped to the company', async () => {
    vi.mocked(repository.findByIdInCompany).mockResolvedValue(movement)

    await expect(service.getMovementById('company-1', 'movement-1')).resolves.toMatchObject({
      id: 'movement-1',
      newQuantity: 15,
    })
    expect(repository.findByIdInCompany).toHaveBeenCalledWith('company-1', 'movement-1')
  })

  it('returns 404 when the movement does not exist in the company', async () => {
    vi.mocked(repository.findByIdInCompany).mockResolvedValue(null)

    await expect(service.getMovementById('company-1', 'missing')).rejects.toMatchObject({
      statusCode: 404,
      message: 'Movement not found',
    })
  })
})
