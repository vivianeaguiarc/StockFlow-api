import type { StockMovement } from '@prisma/client'

import type { AuditContext } from '../../../shared/audit/audit-context.js'
import type { PaginationQuery } from '../../../shared/dtos/pagination-query.dto.js'
import { AppError } from '../../../shared/errors/AppError.js'
import { buildOrderBy, executePaginatedQuery } from '../../../shared/utils/pagination.js'
import {
  type StockMovementsRepository,
  stockMovementsRepository,
} from '../../products/stock-movements/repositories/index.js'
import { StockMovementsService } from '../../products/stock-movements/services/StockMovementsService.js'
import type {
  CreateMovementDto,
  MovementResponseDto,
  PaginatedMovementsResponseDto,
} from '../dtos/create-movement.dto.js'

/**
 * Endpoints /inventory/movements. POST e GET da lista estão deprecated;
 * GET /:id continua suportado (ainda sem rota equivalente).
 * Não tem lógica de escrita própria: delega ao StockMovementsService, que é o
 * único caminho que altera estoque. Só mantém o formato de resposta.
 */
export class InventoryService {
  constructor(
    private readonly repository: StockMovementsRepository = stockMovementsRepository,
    private readonly stockMovementsService: StockMovementsService = new StockMovementsService(
      repository,
    ),
  ) {}

  async createMovement(
    companyId: string,
    userId: string,
    data: CreateMovementDto,
    auditContext?: AuditContext,
  ): Promise<MovementResponseDto> {
    return this.stockMovementsService.create(
      companyId,
      userId,
      data.productId,
      { type: data.type, quantity: data.quantity, reason: data.reason },
      auditContext,
    )
  }

  async listMovements(
    companyId: string,
    query: PaginationQuery,
  ): Promise<PaginatedMovementsResponseDto> {
    const { page, pageSize, sortOrder } = query
    const orderBy = buildOrderBy('createdAt', sortOrder, ['createdAt'] as const, 'createdAt')
    const where = { companyId }

    const result = await executePaginatedQuery({
      page,
      pageSize,
      findMany: (skip, take) => this.repository.findPage(where, skip, take, orderBy),
      count: () => this.repository.count(where),
    })

    return {
      data: result.data.map((movement) => this.toResponse(movement)),
      pagination: result.pagination,
    }
  }

  async getMovementById(companyId: string, movementId: string): Promise<MovementResponseDto> {
    const movement = await this.repository.findByIdInCompany(companyId, movementId)

    if (!movement) {
      throw new AppError('Movement not found', 404)
    }

    return this.toResponse(movement)
  }

  private toResponse(movement: StockMovement): MovementResponseDto {
    return {
      id: movement.id,
      companyId: movement.companyId,
      productId: movement.productId,
      userId: movement.userId,
      type: movement.type,
      quantity: movement.quantity,
      previousQuantity: movement.previousQuantity,
      newQuantity: movement.newQuantity,
      reason: movement.reason,
      createdAt: movement.createdAt,
    }
  }
}
