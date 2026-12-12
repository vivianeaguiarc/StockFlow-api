-- A tabela "inventory_movements" foi renomeada para "stock_movements" em
-- 20260615170000_add_stock_movements, mas as constraints mantiveram o nome
-- antigo. Aqui só alinhamos os nomes ao padrão do Prisma (<tabela>_<coluna>_fkey).
--
-- Muda apenas metadados do catálogo: nenhuma linha é lida ou reescrita, e
-- o comportamento das chaves (ON DELETE / ON UPDATE) continua o mesmo.

ALTER TABLE "stock_movements" RENAME CONSTRAINT "inventory_movements_pkey" TO "stock_movements_pkey";
ALTER TABLE "stock_movements" RENAME CONSTRAINT "inventory_movements_company_id_fkey" TO "stock_movements_company_id_fkey";
ALTER TABLE "stock_movements" RENAME CONSTRAINT "inventory_movements_product_id_fkey" TO "stock_movements_product_id_fkey";
ALTER TABLE "stock_movements" RENAME CONSTRAINT "inventory_movements_user_id_fkey" TO "stock_movements_user_id_fkey";
