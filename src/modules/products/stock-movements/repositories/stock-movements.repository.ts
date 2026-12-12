import type { Prisma, StockMovement } from '@prisma/client'

export type StockMovementWithRelations = StockMovement & {
  product: {
    name: string
  }
  user: {
    firstName: string
    lastName: string
    email: string
  }
}

export type CreateStockMovementRecord = {
  companyId: string
  productId: string
  userId: string
  type: StockMovement['type']
  quantity: number
  previousQuantity: number
  newQuantity: number
  reason?: string | null
}

export interface StockMovementsRepository {
  /**
   * Busca o produto e trava a linha (SELECT ... FOR UPDATE) até o fim da transação.
   * Movimentações concorrentes do mesmo produto esperam a anterior terminar e leem o
   * saldo já atualizado, evitando atualizações perdidas. Exige uma transação.
   */
  lockProductForMovement(
    companyId: string,
    productId: string,
    tx: Prisma.TransactionClient,
  ): Promise<{ id: string; quantity: number } | null>
  createMovement(
    data: CreateStockMovementRecord,
    tx?: Prisma.TransactionClient,
  ): Promise<StockMovement>
  updateProductQuantity(
    productId: string,
    quantity: number,
    tx?: Prisma.TransactionClient,
  ): Promise<void>
  runInTransaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T>
  findMany(
    where: Prisma.StockMovementWhereInput,
    skip: number,
    take: number,
  ): Promise<StockMovementWithRelations[]>
  count(where: Prisma.StockMovementWhereInput): Promise<number>
  findPage(
    where: Prisma.StockMovementWhereInput,
    skip: number,
    take: number,
    orderBy: Prisma.StockMovementOrderByWithRelationInput,
  ): Promise<StockMovement[]>
  findByIdInCompany(companyId: string, movementId: string): Promise<StockMovement | null>
  productExistsInCompany(companyId: string, productId: string): Promise<boolean>
}
