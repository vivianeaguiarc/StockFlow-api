-- Garante no banco que o estoque nunca fica negativo, mesmo se um bug na aplicação
-- tentar gravar um saldo inválido. O Prisma não modela CHECK constraints no schema,
-- por isso ela existe apenas nesta migration.
ALTER TABLE "products"
  ADD CONSTRAINT "products_quantity_non_negative" CHECK ("quantity" >= 0);
