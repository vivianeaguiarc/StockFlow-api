-- Normaliza para minúsculas os e-mails gravados antes de a API passar a
-- normalizá-los na entrada (PR #9). Migration só de dados: não muda schema.
--
-- Segurança contra colisão: os índices únicos de e-mail diferenciam
-- maiúsculas. Se "Ana@x.com" e "ana@x.com" coexistem, baixar a caixa de um
-- deles violaria o índice e a migration inteira falharia no deploy. Por isso
-- só é atualizado o e-mail que, em minúsculas, não colide com nenhum outro
-- registro (inclusive soft-deleted, que também ocupam o índice). Os casos
-- ambíguos ficam como estão: o login já recusa adivinhar entre eles.
--
-- Idempotente: rodar de novo não altera nada.

UPDATE "users" AS u
SET "email" = lower(u."email")
WHERE u."email" <> lower(u."email")
  AND NOT EXISTS (
    SELECT 1 FROM "users" AS other
    WHERE other."id" <> u."id"
      AND lower(other."email") = lower(u."email")
  );

UPDATE "companies" AS c
SET "email" = lower(c."email")
WHERE c."email" <> lower(c."email")
  AND NOT EXISTS (
    SELECT 1 FROM "companies" AS other
    WHERE other."id" <> c."id"
      AND lower(other."email") = lower(c."email")
  );

UPDATE "suppliers" AS s
SET "email" = lower(s."email")
WHERE s."email" IS NOT NULL
  AND s."email" <> lower(s."email")
  AND NOT EXISTS (
    SELECT 1 FROM "suppliers" AS other
    WHERE other."id" <> s."id"
      AND other."company_id" = s."company_id"
      AND lower(other."email") = lower(s."email")
  );
