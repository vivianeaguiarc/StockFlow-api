import { z } from 'zod'

import { MAX_STOCK_QUANTITY } from '../stock-movements/utils/calculate-stock-quantities.js'
import { MAX_PRICE } from './create-product.dto.js'

const nonNegativeInt = z.coerce.number().int().nonnegative().max(MAX_STOCK_QUANTITY)

export const updateProductSchema = z
  .object({
    name: z.string().trim().min(1, 'Product name is required').optional(),
    description: z.string().trim().optional(),
    sku: z.string().trim().min(1, 'SKU is required').optional(),
    price: z.coerce
      .number()
      .positive('Price must be greater than 0')
      .max(MAX_PRICE, 'Price must be at most 99999999.99')
      .optional(),
    // O saldo só muda por movimentação, para que o histórico sempre explique o estoque.
    // Rejeitado explicitamente (em vez de ignorado) para o cliente saber que não foi aplicado.
    quantity: z
      .never({
        error: 'Quantity cannot be updated here; use POST /products/:id/stock-movements',
      })
      .optional(),
    minimumStock: nonNegativeInt.optional(),
    active: z.boolean().optional(),
    categoryId: z.string().trim().min(1).nullable().optional(),
    supplierId: z.string().trim().min(1).nullable().optional(),
    barcode: z.string().trim().nullable().optional(),
  })
  .refine(
    (data) =>
      data.name !== undefined ||
      data.description !== undefined ||
      data.sku !== undefined ||
      data.price !== undefined ||
      data.minimumStock !== undefined ||
      data.active !== undefined ||
      data.categoryId !== undefined ||
      data.supplierId !== undefined ||
      data.barcode !== undefined,
    { message: 'At least one field must be provided' },
  )

export type UpdateProductDto = z.infer<typeof updateProductSchema>
