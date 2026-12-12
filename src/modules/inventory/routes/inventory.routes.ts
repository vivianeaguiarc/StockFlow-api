import { type NextFunction, type Request, type Response, Router } from 'express'

import { paginationQuerySchema } from '../../../shared/dtos/pagination-query.dto.js'
import { authenticate } from '../../../shared/http/middlewares/authenticate.js'
import { authorizeRoles } from '../../../shared/http/middlewares/authorize-roles.js'
import { validateRequest } from '../../../shared/http/middlewares/validate-request.js'
import { InventoryController } from '../controllers/InventoryController.js'
import { createMovementSchema } from '../dtos/create-movement.dto.js'
import { InventoryService } from '../services/InventoryService.js'

// RFC 9745: avisa clientes HTTP de que estas rotas estão deprecated desde
// 2026-12-12 e aponta para a documentação. Substitutos (mesma regra de negócio):
//   POST /inventory/movements -> POST /products/{productId}/stock-movements
//   GET  /inventory/movements -> GET  /stock-movements
// GET /inventory/movements/:id NÃO é marcada: ainda não há rota equivalente.
export const INVENTORY_DEPRECATION_DATE = '@1797033600'

function markDeprecated(_req: Request, res: Response, next: NextFunction): void {
  res.setHeader('Deprecation', INVENTORY_DEPRECATION_DATE)
  res.setHeader('Link', '</api/docs>; rel="deprecation"; type="text/html"')
  next()
}

export function createInventoryRoutes(): Router {
  const router = Router()
  const inventoryController = new InventoryController(new InventoryService())

  router.post(
    '/movements',
    markDeprecated,
    authenticate,
    authorizeRoles('ADMIN', 'MANAGER'),
    validateRequest(createMovementSchema),
    (req, res, next) => inventoryController.createMovement(req, res, next),
  )

  router.get(
    '/movements',
    markDeprecated,
    authenticate,
    authorizeRoles('ADMIN', 'MANAGER'),
    validateRequest(paginationQuerySchema, 'query'),
    (req, res, next) => inventoryController.listMovements(req, res, next),
  )

  router.get('/movements/:id', authenticate, authorizeRoles('ADMIN', 'MANAGER'), (req, res, next) =>
    inventoryController.getMovementById(req, res, next),
  )

  return router
}
