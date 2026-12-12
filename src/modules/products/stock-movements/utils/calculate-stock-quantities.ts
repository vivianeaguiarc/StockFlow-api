import { StockMovementType } from '@prisma/client'

import { AppError } from '../../../../shared/errors/AppError.js'

/**
 * Maior valor que cabe na coluna `products.quantity` (INT4 do PostgreSQL).
 * Acima disso o banco rejeita a escrita e a API respondia 500.
 */
export const MAX_STOCK_QUANTITY = 2_147_483_647

export function calculateStockQuantities(
  type: StockMovementType,
  quantity: number,
  previousQuantity: number,
): { newQuantity: number; movementQuantity: number } {
  switch (type) {
    case StockMovementType.IN:
      if (previousQuantity + quantity > MAX_STOCK_QUANTITY) {
        throw new AppError('Resulting stock exceeds the maximum allowed quantity', 409)
      }

      return {
        newQuantity: previousQuantity + quantity,
        movementQuantity: quantity,
      }

    case StockMovementType.OUT:
      if (previousQuantity < quantity) {
        throw new AppError('Insufficient stock', 409)
      }

      return {
        newQuantity: previousQuantity - quantity,
        movementQuantity: quantity,
      }

    case StockMovementType.ADJUSTMENT:
      return {
        newQuantity: quantity,
        movementQuantity: quantity,
      }

    default: {
      const exhaustiveCheck: never = type
      throw new AppError(`Unsupported movement type: ${String(exhaustiveCheck)}`, 400)
    }
  }
}
