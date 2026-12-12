import { vi } from 'vitest'

import type { StockMovementsRepository } from '../../src/modules/products/stock-movements/repositories/stock-movements.repository.js'

export function createStockMovementsRepositoryMock(
  overrides: Partial<StockMovementsRepository> = {},
): StockMovementsRepository {
  return {
    lockProductForMovement: vi.fn(),
    createMovement: vi.fn(),
    updateProductQuantity: vi.fn(),
    runInTransaction: vi.fn(),
    findMany: vi.fn(),
    count: vi.fn(),
    productExistsInCompany: vi.fn(),
    findPage: vi.fn(),
    findByIdInCompany: vi.fn(),
    ...overrides,
  }
}
