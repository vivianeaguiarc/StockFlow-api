# StockFlow API

![CI](https://github.com/vivianeaguiarc/StockFlow-api/actions/workflows/ci.yml/badge.svg)

API REST SaaS multiempresa para gestão de estoque, construída com Node.js, TypeScript e PostgreSQL.

**API em produção:** [https://stockflow-api-l4x4.onrender.com/api/docs](https://stockflow-api-l4x4.onrender.com/api/docs) (Swagger)

---

## Descrição

A **StockFlow API** é uma plataforma backend que permite empresas gerenciarem produtos, categorias, fornecedores e movimentações de estoque de forma isolada e segura. Cada empresa opera em seu próprio tenant, com usuários, permissões e dados completamente segregados.

---

## Objetivo do projeto

Demonstrar na prática a construção de uma API profissional de estoque, aplicando:

- arquitetura modular e escalável;
- autenticação JWT e controle de acesso por papéis (RBAC);
- multi-tenancy em todos os módulos de negócio;
- auditoria de ações críticas;
- testes automatizados e pipeline de CI/CD;
- documentação OpenAPI e containerização com Docker.

Ideal para portfólio técnico e estudo de backends SaaS.

> **Deploy em cloud:** guia Render passo a passo em [`docs/render-deploy.md`](docs/render-deploy.md) · visão geral em [`docs/deploy.md`](docs/deploy.md).

---

## Ambiente de Demonstração

API publicada para testes rápidos por recrutadores, avaliadores e desenvolvedores:

| Recurso     | URL                                                                                                    |
| ----------- | ------------------------------------------------------------------------------------------------------ |
| **Deploy**  | [https://stockflow-api-l4x4.onrender.com](https://stockflow-api-l4x4.onrender.com)                     |
| **Swagger** | [https://stockflow-api-l4x4.onrender.com/api/docs/](https://stockflow-api-l4x4.onrender.com/api/docs/) |

1. Abra o Swagger e execute `POST /api/v1/auth/login` com as credenciais demo (seção abaixo).
2. Copie o `accessToken` e clique em **Authorize**.
3. Explore produtos, movimentações, alertas de estoque baixo e dashboard.

> Dados demo completos (seed local): ver seção [Dados de demonstração](#dados-de-demonstração).

---

## Usuários de Demonstração

Credenciais para login na API de demonstração (local ou Render):

| Email                   | Papel   |
| ----------------------- | ------- |
| `admin@stockflow.dev`   | ADMIN   |
| `manager@stockflow.dev` | MANAGER |
| `user@stockflow.dev`    | USER    |

**Senha:** `Demo@123456`

> Senha exclusiva para ambiente demo — **nunca** use como secret real em produção.

### Proteção da empresa demo

As empresas criadas pelo seed são marcadas com `isDemo = true`. Nelas, ações que quebrariam o demo para o próximo visitante respondem **403** com `code: "DEMO_READ_ONLY"`:

| Bloqueado na empresa demo                             | Continua liberado                                   |
| ----------------------------------------------------- | --------------------------------------------------- |
| Alterar senha, e-mail, papel ou status de usuários    | Login, listagens, dashboard e auditoria             |
| Excluir usuários, produtos, categorias e fornecedores | Criar usuários, produtos, categorias e fornecedores |
| Alterar ou excluir a empresa; criar novas empresas    | Editar nomes, produtos e registrar movimentações    |

Para testar o fluxo completo sem restrições, registre uma empresa nova em `POST /api/v1/auth/register`.

---

## Funcionalidades principais

| Módulo         | Descrição                                                                                                  |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| **Auth**       | Registro de empresa + admin, login com JWT                                                                 |
| **Companies**  | Perfil da empresa autenticada                                                                              |
| **Users**      | CRUD de usuários com RBAC (ADMIN, MANAGER, USER)                                                           |
| **Categories** | CRUD de categorias de produtos                                                                             |
| **Suppliers**  | CRUD de fornecedores                                                                                       |
| **Products**   | CRUD de produtos com SKU, preços e estoque                                                                 |
| **Inventory**  | Movimentações IN, OUT e ADJUSTMENT com transação e trava de linha                                          |
| **Audit**      | Trilha de auditoria imutável (somente ADMIN)                                                               |
| **Health**     | Health check da aplicação (live, ready, details)                                                           |
| **Swagger**    | Documentação interativa — [produção](https://stockflow-api-l4x4.onrender.com/api/docs) · local `/api/docs` |

---

## Funcionalidades Implementadas

Recursos já disponíveis na API, prontos para avaliação técnica:

| Categoria                  | Recursos                                                                                                |
| -------------------------- | ------------------------------------------------------------------------------------------------------- |
| **Autenticação e acesso**  | JWT Authentication · RBAC · Refresh Token · Logout                                                      |
| **Dados e consultas**      | Soft Delete · Paginação · Filtros · Redis Cache                                                         |
| **Observabilidade e docs** | Audit Logs · Swagger/OpenAPI · Observabilidade (health checks, logs estruturados)                       |
| **Infraestrutura**         | Docker · GitHub Actions · Segurança avançada (Helmet, CORS, rate limit, sanitização)                    |
| **Estoque**                | Produtos · Movimentações de estoque · Histórico de movimentações · Alertas de estoque baixo · Dashboard |
| **SaaS**                   | Multiempresa (SaaS) — isolamento por `companyId` em todos os módulos                                    |

---

## Tecnologias utilizadas

| Camada       | Tecnologia                          |
| ------------ | ----------------------------------- |
| Runtime      | Node.js 22                          |
| Linguagem    | TypeScript (strict)                 |
| Framework    | Express 5                           |
| ORM          | Prisma                              |
| Banco        | PostgreSQL 17                       |
| Autenticação | JWT + bcryptjs                      |
| Validação    | Zod                                 |
| Testes       | Vitest + Supertest                  |
| Documentação | Swagger (OpenAPI 3)                 |
| Qualidade    | ESLint, Prettier, Husky, commitlint |
| Infra        | Docker, Docker Compose              |
| CI/CD        | GitHub Actions                      |

---

## Diferenciais Técnicos

| Diferencial            | Descrição                                                                                                      |
| ---------------------- | -------------------------------------------------------------------------------------------------------------- |
| **Clean Architecture** | Organização modular **Controller → Service → Repository → DTOs**, com regras de negócio isoladas e testáveis   |
| **Prisma ORM**         | Tipagem forte, migrations versionadas e queries type-safe sobre PostgreSQL                                     |
| **PostgreSQL**         | Banco relacional com integridade referencial, transações e suporte a multi-tenancy                             |
| **Redis**              | Cache de leitura com TTL, invalidação por tenant e fallback seguro para o banco                                |
| **Docker**             | Containerização multi-stage, Compose para dev/prod e health checks integrados                                  |
| **CI/CD**              | Pipeline automatizado no GitHub Actions (lint, testes, build e coverage)                                       |
| **Observabilidade**    | Logs estruturados (Pino), health/live/ready/details e `requestId` para rastreamento                            |
| **Segurança OWASP**    | Hardening alinhado a boas práticas: JWT, bcrypt, rate limit, sanitização, headers seguros e erros padronizados |
| **Multi-tenancy**      | Segregação de dados por empresa em usuários, produtos, movimentações, dashboard e cache                        |

---

## Decisões técnicas

Problemas reais encontrados no projeto, a decisão tomada e a alternativa descartada.

| Problema                                                                                                                                                                                   | Decisão                                                                                                                                                                                                                                                                                       | Alternativa descartada                                                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Duas movimentações simultâneas** no mesmo produto liam o mesmo saldo e uma sobrescrevia a outra (_lost update_).                                                                         | Transação com `SELECT … FOR UPDATE` na linha do produto: a segunda movimentação espera a primeira terminar e lê o saldo atualizado. Um `CHECK (quantity >= 0)` no banco garante que o estoque nunca fica negativo, mesmo se algum código futuro errar.                                        | Só a transação: no nível de isolamento padrão do PostgreSQL (_read committed_) ela não impede as duas leituras simultâneas. Isolamento _serializable_: resolveria, mas obrigaria a repetir transações que falham, sem ganho para este caso. |
| **Dois caminhos alteravam estoque** (`/inventory` e `/products/:id/stock-movements`) com regras e auditoria diferentes; o `PATCH` de produto também mudava `quantity` sem gerar histórico. | Um único caminho de escrita: `StockMovementsService.create`. As duas rotas delegam a ele, e o `PATCH` recusa `quantity` com 422. Toda alteração de saldo gera movimentação e auditoria.                                                                                                       | Manter duas implementações sincronizadas à mão: já tinham divergido uma vez.                                                                                                                                                                |
| **Isolamento entre empresas** (multi-tenant).                                                                                                                                              | O `companyId` vem sempre do usuário autenticado, nunca do body. A cada requisição o `authenticate` busca o usuário no banco e recusa o token se empresa, perfil ou e-mail mudaram, ou se usuário ou empresa foram desativados. Recurso de outra empresa responde 404, sem revelar que existe. | Confiar só no conteúdo do JWT: um usuário rebaixado ou desativado continuaria com acesso até o token expirar.                                                                                                                               |
| **Vazamento do banco expõe sessões** e dois refreshes simultâneos com o mesmo token geravam duas sessões.                                                                                  | Refresh token salvo só como hash SHA-256 com _pepper_ (`JWT_REFRESH_SECRET`), com rotação a cada uso. A revogação é um `UPDATE … WHERE revokedAt IS NULL`: o banco decide qual requisição usou o token primeiro, e a outra recebe 401.                                                        | Guardar o token em texto puro: quem lesse o banco poderia usar as sessões. Bcrypt: lento demais para um valor aleatório de 48 bytes, que já não pode ser descoberto por força bruta.                                                        |
| **E-mails com maiúsculas** permitiam contas duplicadas (`Ana@x.com` e `ana@x.com`).                                                                                                        | E-mail normalizado para minúsculas na entrada. Os registros antigos foram convertidos por uma migration que **pula** os que colidiriam com outro registro, inclusive excluídos.                                                                                                               | Converter tudo de uma vez: falharia no deploy, por violar a unicidade, se houvesse duplicatas.                                                                                                                                              |
| **Rota duplicada** (`/inventory`) que clientes podiam estar usando.                                                                                                                        | Descontinuação em vez de remoção: `deprecated: true` no Swagger e headers `Deprecation`/`Link` (RFC 9745) apenas nas rotas que têm substituta.                                                                                                                                                | Remover de imediato: quebraria clientes sem aviso, e uma das rotas ainda não tem substituta.                                                                                                                                                |
| **Documentação desatualizada** (exemplos com tipos que a API recusava, perfis invertidos).                                                                                                 | Teste de contrato no CI percorre as rotas reais do Express e compara com o Swagger: existência, autenticação, perfis e campos dos DTOs Zod.                                                                                                                                                   | Revisão manual: foi assim que as divergências passaram despercebidas.                                                                                                                                                                       |
| **"Funciona na minha máquina"**: imagem Docker e migrations só eram testadas no deploy.                                                                                                    | O CI builda a imagem de produção, sobe o container contra um PostgreSQL e espera `/api/v1/ready`. Também falha se `schema.prisma` divergir das migrations.                                                                                                                                    | Descobrir no deploy do Render, com a aplicação fora do ar.                                                                                                                                                                                  |
| **Redis indisponível** derrubaria a API.                                                                                                                                                   | O cache é opcional: falhas de leitura ou escrita no Redis viram aviso no log, e a consulta vai ao PostgreSQL. A prontidão (`/ready`) depende só do banco.                                                                                                                                     | Tratar o Redis como dependência obrigatória: um cache não deve tirar a API do ar.                                                                                                                                                           |

---

## Arquitetura

Visão resumida da organização do código:

```
src/
├── modules/     # Domínios (auth, users, products, dashboard, audit, …)
├── shared/      # Infraestrutura compartilhada (http, cache, database, logger)
├── config/      # Variáveis de ambiente validadas (Zod)
prisma/          # Schema, migrations e seed
```

Padrão **Controller → Service → Repository → DTOs**, organizado por módulos de domínio (refatoração incremental — Task 50):

```
src/
├── app.ts                 # Factory Express (middlewares + rotas)
├── server.ts              # Entry point — apenas app.listen()
├── config/                # Variáveis de ambiente (Zod)
├── docs/                  # Configuração Swagger/OpenAPI
├── modules/
│   ├── auth/
│   │   ├── controllers/   # HTTP — recebe request/response
│   │   ├── services/      # Regras de negócio (JWT, login, refresh)
│   │   ├── repositories/  # RefreshTokensRepository (Prisma isolado)
│   │   ├── dtos/          # Validação Zod de entrada/saída
│   │   └── routes/
│   ├── users/
│   │   ├── controllers/
│   │   ├── services/      # CRUD, RBAC, cache, soft delete
│   │   ├── repositories/  # UsersRepository (Prisma isolado)
│   │   ├── dtos/
│   │   └── routes/
│   ├── audit/
│   │   ├── services/      # AuditLogService, AuditService
│   │   └── repositories/  # AuditLogsRepository (Prisma isolado)
│   ├── companies/ …       # Outros domínios seguem o mesmo padrão gradual
│   └── health/
└── shared/
    ├── audit/             # Sanitização e contexto de auditoria
    ├── database/          # Prisma singleton (usado só pelos repositories)
    ├── errors/            # AppError
    ├── http/middlewares/  # authenticate, authorizeRoles, validateRequest
    ├── security/          # Rate limiting
    ├── cache/             # Redis client e CacheService
    ├── logger/            # Logs estruturados (Pino)
    ├── types/
    └── utils/             # Paginação, helpers
```

**Responsabilidades:**

| Camada         | Papel                                                  |
| -------------- | ------------------------------------------------------ |
| **Controller** | Traduz HTTP → chama service → formata resposta         |
| **Service**    | Regra de negócio, orquestração, cache, auditoria       |
| **Repository** | Acesso ao banco via Prisma (interface + implementação) |
| **DTO**        | Validação e tipagem de entrada/saída (Zod)             |
| **Middleware** | Auth JWT, RBAC, request ID, rate limit, erros          |

**Fluxo de uma requisição:**

```
HTTP Request
  → global rate limit
  → /api/v1/* (versão atual)
  → /api/* (alias legado temporário)
  → authenticate (JWT + UsersRepository)
  → authorizeRoles (RBAC)
  → validateRequest (Zod)
  → Controller
  → Service (regras de negócio)
  → Repository (Prisma)
  → Response / Error Handler
```

**Repositories implementados:** `UsersRepository`, `RefreshTokensRepository`, `AuditLogsRepository`, `CompaniesRepository`, `ProductsRepository` e `StockMovementsRepository`. Categories, suppliers e dashboard ainda usam Prisma nos services (migração incremental).

---

## Regras de negócio principais

### Multi-tenancy

- Todo dado pertence a uma `companyId`.
- A empresa vem sempre do token JWT (`req.user.companyId`), nunca do body.
- Empresas não acessam dados umas das outras.

### RBAC

| Papel       | Permissões resumidas                                                                                                                                         |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **ADMIN**   | Acesso total, incluindo auditoria e gestão de usuários                                                                                                       |
| **MANAGER** | Cria e edita produtos, categorias e fornecedores (exclui só produtos) e movimenta estoque. Em usuários, só consulta por id e edita. Em empresas, só consulta |
| **USER**    | Somente leitura: produtos, categorias, fornecedores e histórico de movimentações (não movimenta estoque)                                                     |

### Estoque (Inventory)

- **IN** — aumenta o estoque.
- **OUT** — reduz o estoque (bloqueia se insuficiente).
- **ADJUSTMENT** — define a quantidade final (`quantity` = valor final); `reason` é obrigatório.
- Movimentação, atualização do produto e auditoria ocorrem na **mesma transação**, com a linha do produto travada (`SELECT … FOR UPDATE`) para que movimentações simultâneas não se sobrescrevam. O banco também impede estoque negativo (`CHECK`).
- Existe um único caminho de escrita (`StockMovementsService`); o `PATCH` de produto recusa `quantity` com 422.

### Segurança

Hardening alinhado a boas práticas OWASP e LGPD:

| Camada                 | Implementação                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Helmet**             | Headers HTTP seguros (`X-Content-Type-Options`, `X-Frame-Options`, CSP compatível com Swagger)                     |
| **CORS**               | Origins permitidas via `CORS_ORIGINS` (lista separada por vírgula); produção bloqueia origins desconhecidas        |
| **Payload**            | Limite de `1mb` em JSON e `urlencoded`                                                                             |
| **Sanitização**        | Middleware remove tags `<script>` e `javascript:` de strings em body/query                                         |
| **Rate limit**         | Global + limiters dedicados para login, refresh e register (Redis store quando disponível)                         |
| **Brute force**        | Login limitado por **IP + email**; mensagem genérica para credenciais inválidas                                    |
| **Enumeração**         | Login roda o bcrypt mesmo sem usuário (hash fictício): o tempo de resposta não revela se o e-mail existe           |
| **Senha**              | 8 a 72 caracteres (até 72 bytes): acima disso o bcrypt ignoraria o restante. Login não limita, por compatibilidade |
| **Login com falha**    | Log `warn` "Login failed" com e-mail mascarado (`m***@acme.com`), motivo, IP e user agent                          |
| **Dependências**       | `pnpm audit --prod --audit-level high` no CI e Dependabot semanal (npm, GitHub Actions, Docker)                    |
| **JWT**                | `HS256` obrigatório, `JWT_SECRET` mínimo de 32 chars em produção, access token curto (`JWT_EXPIRES_IN`)            |
| **Refresh token**      | Armazenado apenas como hash; rotação no refresh; revogação no logout                                               |
| **Erros**              | Resposta padronizada `{ success, message, error: { code, details }, requestId }` — sem stack trace                 |
| **LGPD / Soft delete** | Dados sensíveis nunca em logs/respostas; exclusão lógica via `deletedAt`                                           |

#### Rate limiting

| Escopo   | Padrão           | Janela     | Chave      |
| -------- | ---------------- | ---------- | ---------- |
| Global   | 100 req/IP       | 15 minutos | IP         |
| Login    | 5 tentativas     | 15 minutos | IP + email |
| Refresh  | 10 tentativas/IP | 15 minutos | IP         |
| Register | 10 tentativas/IP | 1 hora     | IP         |

- Resposta `429` no envelope de erro padrão, com `error.code = "TOO_MANY_REQUESTS"`.
- Store Redis (`rate-limit-redis`) quando `CACHE_ENABLED` e Redis estão disponíveis; fallback em memória.
- Swagger e health checks de plataforma (`/health`, `/health/live`, `/health/ready`) isentos do limite global. `/health/details` consulta PostgreSQL e Redis a cada chamada e por isso **fica sob o limite global**.
- Logs nunca exibem a senha de URLs de conexão (`REDIS_URL` aparece como `redis://user:***@host:porta`).
- Desabilitado em `NODE_ENV=test`.

Variáveis: `RATE_LIMIT_*`, `CORS_ORIGINS`, `JWT_SECRET`, `JWT_EXPIRES_IN` — ver `.env.example`.

### Versionamento de API

- **Versão atual:** `/api/v1` (configurável via `API_PREFIX`)
- **Compatibilidade:** rotas legadas em `/api/*` permanecem disponíveis temporariamente com o mesmo comportamento
- **Documentação:** Swagger descreve exclusivamente `/api/v1`
- **Evolução:** novas versões (`/api/v2`) poderão ser adicionadas sem quebrar clientes em `/api/v1`

Exemplos:

```http
GET /api/v1/health
GET /api/v1/health/live
GET /api/v1/health/ready
GET /api/v1/health/details
POST /api/v1/auth/login
GET /api/v1/products
```

### Padrão de respostas da API

Todas as respostas JSON seguem um contrato consistente para facilitar o consumo pelo frontend.

**Sucesso (recurso único ou ação):**

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {}
}
```

**Sucesso paginado:**

```json
{
  "success": true,
  "message": "Users retrieved successfully",
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 10,
    "totalItems": 100,
    "totalPages": 10,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

**Erro padronizado (400, 401, 403, 404, 409, 429, 500):**

```json
{
  "success": false,
  "message": "Validation error",
  "error": {
    "code": "VALIDATION_ERROR",
    "details": []
  },
  "requestId": "550e8400-e29b-41d4-a716-446655440000"
}
```

- Helpers HTTP: `successResponse`, `paginatedResponse`, `errorResponse` em `src/shared/http/api-response.ts`
- `DELETE` e `logout` retornam **204 No Content** sem corpo
- Respostas **nunca** incluem `password`, `passwordHash`, stack trace em produção ou tokens em logs
- `requestId` espelha o header `X-Request-ID` para rastreamento

### Health checks

| Endpoint                     | Propósito                                                        | Autenticação |
| ---------------------------- | ---------------------------------------------------------------- | ------------ |
| `GET /api/v1/health`         | Compatibilidade — status básico                                  | Não          |
| `GET /api/v1/health/live`    | **Liveness** — processo vivo (Kubernetes)                        | Não          |
| `GET /api/v1/health/ready`   | **Readiness** — PostgreSQL disponível (503 se DB down)           | Não          |
| `GET /api/v1/health/details` | **Diagnóstico** — versão, ambiente, uptime, status de DB e Redis | Não          |

- **Liveness (`/live`):** responde 200 se a aplicação está em execução; não consulta dependências externas.
- **Readiness (`/ready`):** valida PostgreSQL (essencial). Redis é reportado, mas indisponibilidade do Redis não bloqueia tráfego (cache com fallback).
- **Details (`/details`):** informações operacionais sem dados sensíveis; Redis aparece como `down` quando indisponível.

### Cache Redis

Consultas pesadas de leitura usam cache Redis com fallback seguro para PostgreSQL:

| Escopo    | Endpoints cacheados                                     | TTL        |
| --------- | ------------------------------------------------------- | ---------- |
| Dashboard | `summary`, `low-stock-products`, `recent-movements`     | 300s       |
| Products  | `GET /api/v1/products` (por combinação de query params) | 300s       |
| Users     | `GET /api/v1/users`, `GET /api/v1/users/:id`            | 60s / 300s |
| Auth      | `GET /api/v1/auth/me`                                   | 300s       |

- **TTL listagens:** 60 segundos (`users:list`).
- **TTL detalhes:** 300 segundos (`users:id`, `auth:me`, dashboard, products).
- **TTL padrão global:** 300 segundos (`CACHE_TTL_SECONDS`).
- **Chaves:** `stockflow:{companyId}:users:list:{hash}`, `stockflow:{companyId}:users:id:{id}`, `stockflow:auth:me:{userId}` — isolamento por tenant nas listagens.
- **Invalidação:** automática após create/update/soft delete de usuário; produtos e movimentações de estoque invalidam cache relacionado.
- **Resiliência:** se Redis estiver indisponível, a API continua respondendo via banco.
- **Testes:** cache desabilitado automaticamente quando `NODE_ENV=test`.

Subir Redis localmente:

```bash
pnpm db:up
# ou: docker compose up -d redis
# stack completa (API + Postgres + Redis): docker compose up -d
```

### Auditoria

- Logs criados internamente pelos services (sem rota pública de escrita).
- Registra ação, entidade, valores anterior/novo, IP e User-Agent.
- Nunca armazena senha, hash ou tokens.

### Soft delete

- Usuários, categorias, fornecedores e produtos usam `deletedAt` (não removem fisicamente).

---

## Como rodar localmente

### Pré-requisitos

- Node.js >= 20
- pnpm >= 11
- Docker e Docker Compose

> **pnpm via Corepack:** o `package.json` define a versão do pnpm em `devEngines` como faixa (`^11.28.9`).
> Corepack anterior à 0.36 rejeita faixas com o erro _"Invalid package manager specification ... expected a semver version"_.
> Atualize com `npm install -g corepack@latest` e rode `corepack enable pnpm`, ou instale o pnpm diretamente com `npm install -g pnpm@11` (fora da pasta do projeto).
> O `npm install` é bloqueado de propósito: o projeto usa o lockfile do pnpm.

### 1. Clonar e instalar

```bash
git clone <url-do-repositorio>
cd stockflow-api
pnpm install
cp .env.example .env
```

Edite o `.env` e defina um `JWT_SECRET` seguro para desenvolvimento.
Mantenha `RATE_LIMIT_ENABLED` e `CACHE_ENABLED` comentados: assim ficam ligados no `pnpm dev` e desligados automaticamente no `pnpm test`.

### 2. Subir apenas PostgreSQL (e Redis, opcional)

```bash
pnpm db:up
# ou: docker compose -f docker-compose.infra.yml up -d
```

Para subir só o Postgres: `docker compose up -d postgres`

### 3. Banco de dados

```bash
pnpm db:generate
pnpm db:migrate
pnpm db:seed        # opcional — dados demo
```

### 4. Iniciar a API

```bash
pnpm dev
```

A API estará disponível em `http://localhost:3333`.

---

## Executando com Docker

Sobe **PostgreSQL + API** com um único comando (migrations aplicadas automaticamente no startup):

```bash
docker compose up -d
```

Ou via script:

```bash
pnpm docker:up
```

A API ficará em `http://localhost:3333` · Swagger em `http://localhost:3333/api/docs`

### Comandos úteis

| Comando            | Descrição                                                         |
| ------------------ | ----------------------------------------------------------------- |
| `pnpm docker:up`   | Build + sobe API e PostgreSQL                                     |
| `pnpm docker:down` | Para e remove containers                                          |
| `pnpm docker:logs` | Logs da API em tempo real                                         |
| `pnpm docker:dev`  | Desenvolvimento com hot reload (overlay `docker-compose.dev.yml`) |

### Desenvolvimento com hot reload (Docker)

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build
```

O código local é montado em volume; alterações em `src/` recarregam a API automaticamente.

### Verificar saúde

```bash
curl http://localhost:3333/api/v1/health/live
curl http://localhost:3333/api/v1/health/ready
```

### Parar

```bash
docker compose down
```

> **Nota:** se a porta `3333` já estiver em uso (ex.: `pnpm dev`), pare o processo local antes de subir o container da API.

> **Windows / macOS / Linux:** use Docker Desktop ou Docker Engine com Compose V2 (`docker compose`). O `docker-entrypoint.sh` é normalizado para LF no build da imagem.

---

## Deploy em produção

**Serviço ativo no Render:** [https://stockflow-api-l4x4.onrender.com](https://stockflow-api-l4x4.onrender.com)

| Recurso        | URL                                                                                                            |
| -------------- | -------------------------------------------------------------------------------------------------------------- |
| **API (v1)**   | [https://stockflow-api-l4x4.onrender.com/api/v1](https://stockflow-api-l4x4.onrender.com/api/v1)               |
| **Swagger UI** | [https://stockflow-api-l4x4.onrender.com/api/docs](https://stockflow-api-l4x4.onrender.com/api/docs)           |
| **Health**     | [https://stockflow-api-l4x4.onrender.com/api/v1/health](https://stockflow-api-l4x4.onrender.com/api/v1/health) |
| **Readiness**  | [https://stockflow-api-l4x4.onrender.com/api/v1/ready](https://stockflow-api-l4x4.onrender.com/api/v1/ready)   |

Guia passo a passo: **[docs/render-deploy.md](docs/render-deploy.md)** · Blueprint: [`render.yaml`](render.yaml) · outras plataformas: **[docs/deploy.md](docs/deploy.md)**

### Comandos no Render

| Etapa          | Comando                                                            |
| -------------- | ------------------------------------------------------------------ |
| **Build**      | `pnpm install --frozen-lockfile && pnpm db:generate && pnpm build` |
| **Migrations** | `pnpm db:migrate:deploy` (Pre-Deploy Command)                      |
| **Start**      | `pnpm start` (`node dist/server.js`)                               |

**Health Check Path (Render):** `/api/v1/health`

> Secrets (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `DATABASE_URL`, etc.) são configurados **apenas no painel Render** — nunca commite `.env` com valores reais.

### Docker (recomendado para VPS / stack local)

```bash
docker compose build
docker compose up -d
```

A imagem de produção:

- Build multi-stage com `pnpm install --frozen-lockfile`, `prisma generate` e `tsc`
- Executa apenas `node dist/server.js` (TypeScript compilado)
- `NODE_ENV=production`, usuário **não-root** (`stockflow`)
- Health check interno: `GET /api/v1/health`
- Migrations via `docker-entrypoint.sh` → `pnpm db:migrate:deploy`

### Render (PaaS)

1. Crie **PostgreSQL** e **Key Value (Redis)** na mesma região.
2. Conecte o repositório ou aplique o blueprint [`render.yaml`](render.yaml).
3. Configure os comandos:

| Campo              | Valor                                                              |
| ------------------ | ------------------------------------------------------------------ |
| Build Command      | `pnpm install --frozen-lockfile && pnpm db:generate && pnpm build` |
| Pre-Deploy Command | `pnpm db:migrate:deploy`                                           |
| Start Command      | `pnpm start`                                                       |
| Health Check Path  | `/api/v1/health`                                                   |

4. Defina variáveis de ambiente no painel (nunca commite secrets reais).
5. Deploy automático a cada push; valide com `GET /api/v1/ready` para readiness completo.

### Variáveis de ambiente obrigatórias (produção)

| Variável             | Descrição                                               |
| -------------------- | ------------------------------------------------------- |
| `NODE_ENV`           | `production`                                            |
| `PORT`               | Injetado pela plataforma (Render) — não sobrescreva     |
| `DATABASE_URL`       | PostgreSQL (Internal URL no Render)                     |
| `JWT_ACCESS_SECRET`  | Secret do access token (min. 32 chars; ou `JWT_SECRET`) |
| `JWT_REFRESH_SECRET` | Pepper para hash de refresh tokens (min. 32 chars)      |
| `REDIS_URL`          | Obrigatório quando `CACHE_ENABLED=true`                 |
| `CORS_ORIGINS`       | Origins permitidas (vírgula) ou `CORS_ORIGIN` única     |
| `RATE_LIMIT_ENABLED` | `true` em produção                                      |

Recomendadas: `PUBLIC_URL` (Swagger), `HOST=0.0.0.0`, `HUSKY=0`, `TRUST_PROXY=true`.

Referência completa: [`.env.example`](.env.example)

### Health check

| Endpoint             | Uso                                                        |
| -------------------- | ---------------------------------------------------------- |
| `GET /api/v1/health` | **Plataforma** — liveness simples (Render, Docker, LB)     |
| `GET /api/v1/ready`  | **Readiness** — valida PostgreSQL (503 se DB indisponível) |

```bash
curl https://stockflow-api-l4x4.onrender.com/api/v1/health
curl https://stockflow-api-l4x4.onrender.com/api/v1/ready
```

### Migrations em produção

```bash
# Render Pre-Deploy / CI / release command
pnpm db:migrate:deploy
# equivalente: npx prisma migrate deploy
```

Nunca use `prisma migrate dev` em produção. O `docker-entrypoint.sh` também aplica migrations no startup do container.

### Swagger em produção

| Recurso          | URL                                                                                                                            |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Swagger UI**   | [https://stockflow-api-l4x4.onrender.com/api/docs](https://stockflow-api-l4x4.onrender.com/api/docs)                           |
| **OpenAPI JSON** | [https://stockflow-api-l4x4.onrender.com/api/docs/openapi.json](https://stockflow-api-l4x4.onrender.com/api/docs/openapi.json) |

O servidor **Production** no Swagger aponta para `https://stockflow-api-l4x4.onrender.com/api/v1`. Defina `PUBLIC_URL` no Render se o domínio mudar.

### Proxy reverso

Com `TRUST_PROXY=true` (padrão em produção/Docker), a API confia no primeiro proxy (`app.set('trust proxy', 1)`) para IP real em rate limit e auditoria — necessário no Render, Railway e load balancers.

---

## Migrations

```bash
# Desenvolvimento — cria e aplica migration
pnpm db:migrate

# Produção / CI / Render — aplica migrations existentes
pnpm db:migrate:deploy
```

Schema: `prisma/schema.prisma`

---

## Backup e restore (PostgreSQL)

Scripts para ambiente **local/desenvolvimento**. Credenciais vêm do `.env` (`POSTGRES_*` ou `DATABASE_URL`) — nunca são commitadas.

### Pré-requisitos

- PostgreSQL acessível (via `pnpm db:up` / Docker Compose ou instalação local)
- Bash disponível (Git Bash, WSL ou Linux/macOS)
- Para modo local (sem Docker): `pg_dump`, `pg_restore` e `psql` no PATH

### Gerar backup

```bash
pnpm db:backup
```

Gera um arquivo em `backups/` com timestamp, por exemplo:

```text
backups/stockflow_db_20260613_120000.dump
```

Formato: PostgreSQL custom (`pg_dump -F c`), compacto e adequado para `pg_restore`.

### Restaurar backup

```bash
pnpm db:restore backups/stockflow_db_20260613_120000.dump
```

Também aceita dumps `.sql` (plain SQL). O script aguarda 5 segundos antes de executar — use `Ctrl+C` para cancelar.

> **Atenção:** restore sobrescreve dados do banco alvo. Use apenas em desenvolvimento.

### Comportamento

| Cenário                                         | Ferramenta                                       |
| ----------------------------------------------- | ------------------------------------------------ |
| Container `postgres` rodando (`docker compose`) | `pg_dump` / `pg_restore` / `psql` via Docker     |
| PostgreSQL local na máquina                     | Clientes PostgreSQL locais + variáveis do `.env` |

Arquivos em `backups/*.sql` e `backups/*.dump` estão no `.gitignore` — dumps reais **não** são versionados.

---

## Dados de demonstração

O seed popula o banco com empresas, usuários, produtos e movimentações prontos para avaliação técnica da API. **Use apenas em desenvolvimento local** — nunca execute em produção sem intenção explícita.

### Como rodar o seed localmente

```bash
pnpm db:migrate:deploy   # se o banco ainda não tiver as migrations
pnpm db:seed
```

O script é **idempotente**: pode ser executado várias vezes sem duplicar empresas, usuários ou produtos.

### Usuários demo

Senha compartilhada (somente ambiente demo — **não** use como secret real):

| Email                   | Role    | Empresa             |
| ----------------------- | ------- | ------------------- |
| `admin@stockflow.dev`   | ADMIN   | StockFlow Demo LTDA |
| `manager@stockflow.dev` | MANAGER | StockFlow Demo LTDA |
| `user@stockflow.dev`    | USER    | StockFlow Demo LTDA |

**Senha:** `Demo@123456`

### Empresas demo

| Empresa             | Documento        | Uso                                                     |
| ------------------- | ---------------- | ------------------------------------------------------- |
| StockFlow Demo LTDA | `12345678000190` | Tenant principal com usuários, produtos e movimentações |
| Tech Supplies Demo  | `98765432000110` | Segundo tenant para validar isolamento multiempresa     |

### Produtos demo (StockFlow Demo LTDA)

| Produto                | SKU              | Estoque | Situação      |
| ---------------------- | ---------------- | ------- | ------------- |
| Notebook Dell Inspiron | `DEMO-NOTE-DELL` | 25      | Normal        |
| Mouse Logitech         | `DEMO-MOUSE-LOG` | 2       | Baixo estoque |
| Teclado Mecânico       | `DEMO-KBD-MECH`  | 18      | Normal        |
| Monitor LG             | `DEMO-MON-LG`    | 1       | Baixo estoque |
| Cabo HDMI              | `DEMO-CAB-HDMI`  | 100     | Inativo       |

Também há produtos na **Tech Supplies Demo** (`DEMO-TECH-SSD`, `DEMO-TECH-RAM`).

Movimentações de exemplo (entradas, saídas e ajustes) são criadas na primeira execução do seed.

### Como testar no Swagger

1. Suba a API: `pnpm dev` (ou `pnpm docker:up`).
2. Abra [http://localhost:3333/api/docs](http://localhost:3333/api/docs).
3. Faça login em `POST /api/v1/auth/login` com `admin@stockflow.dev` / `Demo@123456`.
4. Copie o `accessToken` e clique em **Authorize**.
5. Explore endpoints como `GET /api/v1/products`, `GET /api/v1/products/low-stock`, `GET /api/v1/dashboard/stock` e `GET /api/v1/stock-movements`.

> **Produção:** não execute `pnpm db:seed` no Render ou em ambientes compartilhados. Use registro via API ou dados controlados. Ver [docs/render-deploy.md](docs/render-deploy.md).

---

## Testes

```bash
pnpm test              # executa todos os testes
pnpm test:watch        # modo watch
pnpm test:coverage     # com relatório de cobertura
```

A cobertura mede todo o `src/` (exceto `server.ts` e arquivos `index.ts` que só reexportam). O CI falha se ficar abaixo do piso definido em `vitest.config.ts` (linhas 87%, branches 78%). O relatório HTML fica em `coverage/index.html`.

O teste de contrato (`tests/unit/swagger-contract.test.ts`) percorre as rotas registradas no Express e falha se o Swagger divergir do código: rota não documentada ou inexistente, autenticação, perfis (`Requires … role`) e campos de body/query dos DTOs Zod.

Os testes E2E usam Supertest importando `createApp()` diretamente — **não é necessário** subir o servidor manualmente. PostgreSQL deve estar rodando.

### Primeira execução

```bash
pnpm install
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
pnpm db:up                    # PostgreSQL + Redis via Docker
pnpm db:generate              # gera o Prisma Client (após instalar dependências ou mudar o schema)
pnpm db:migrate:deploy        # aplica as migrations
pnpm test
```

Os testes usam o banco do `DATABASE_URL` do `.env` e removem os dados que criam.

### Problemas comuns

| Sintoma                                                               | Causa                                     | Solução                                                  |
| --------------------------------------------------------------------- | ----------------------------------------- | -------------------------------------------------------- |
| `@prisma/client did not initialize yet`                               | Prisma Client não gerado                  | `pnpm db:generate`                                       |
| Quase todos os e2e falham com `429 Too Many Requests`                 | `RATE_LIMIT_ENABLED=true` ativo no `.env` | Comente `RATE_LIMIT_ENABLED` e `CACHE_ENABLED` no `.env` |
| `Invalid package manager specification ... expected a semver version` | Corepack < 0.36                           | Veja a nota em [Pré-requisitos](#pré-requisitos)         |

Estrutura:

```
tests/
├── e2e/           # Testes HTTP contra PostgreSQL real (auth, companies, users, etc.)
├── unit/          # Services e utilitários com repositories mockados
├── integration/   # Seed contra o banco
├── helpers/       # Factory de empresa, login, cleanup, mocks
└── setup.ts       # dotenv + disconnect Prisma
```

---

## Swagger

Documentação interativa **OpenAPI 3.0**:

| Ambiente              | Swagger UI                                                                                           | OpenAPI JSON                                                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Produção (Render)** | [https://stockflow-api-l4x4.onrender.com/api/docs](https://stockflow-api-l4x4.onrender.com/api/docs) | [https://stockflow-api-l4x4.onrender.com/api/docs/openapi.json](https://stockflow-api-l4x4.onrender.com/api/docs/openapi.json) |
| **Local**             | `http://localhost:3333/api/docs`                                                                     | `http://localhost:3333/api/docs/openapi.json`                                                                                  |
| **Docker**            | `http://localhost:3333/api/docs` (mesma porta do container `api`)                                    | `http://localhost:3333/api/docs/openapi.json`                                                                                  |

Rotas versionadas em `/api/v1`. Tags principais: **Auth**, **Users**, **Companies**, **Products**, **Stock Movements**, **Dashboard**, **Audit** e **Health**.

**Como autenticar no Swagger:**

1. Faça login em `POST /api/v1/auth/login`.
2. Copie o `accessToken` da resposta.
3. Clique em **Authorize** e cole o token (sem o prefixo `Bearer`).

Headers opcionais: `X-Request-ID` (UUID) para rastreamento — a API devolve o mesmo valor no header de resposta.

## Variáveis de ambiente

| Variável             | Descrição                         | Exemplo / notas                           |
| -------------------- | --------------------------------- | ----------------------------------------- |
| `NODE_ENV`           | Ambiente                          | `development` · `production` no Render    |
| `PORT`               | Porta HTTP                        | `3333` local · injetado pelo Render       |
| `API_PREFIX`         | Prefixo versionado da API         | `/api/v1`                                 |
| `DATABASE_URL`       | Connection string PostgreSQL      | ver `.env.example`                        |
| `JWT_ACCESS_SECRET`  | Secret do access token (prod.)    | min. 32 chars (ou `JWT_SECRET` legado)    |
| `JWT_REFRESH_SECRET` | Pepper do refresh token (prod.)   | min. 32 chars                             |
| `JWT_SECRET`         | Legado — fallback do access token | dev local                                 |
| `JWT_EXPIRES_IN`     | Expiração do access token         | `15m`                                     |
| `CORS_ORIGINS`       | Origins permitidas (vírgula)      | produção                                  |
| `CORS_ORIGIN`        | Alias para uma única origin       | produção                                  |
| `RATE_LIMIT_ENABLED` | Rate limiting                     | `true` em produção                        |
| `REDIS_URL`          | Redis / Key Value                 | obrigatório se `CACHE_ENABLED=true`       |
| `CACHE_ENABLED`      | Cache Redis                       | `true` em produção                        |
| `TRUST_PROXY`        | IP real atrás de proxy            | `true` no Render                          |
| `PUBLIC_URL`         | URL pública (Swagger)             | `https://stockflow-api-l4x4.onrender.com` |
| `POSTGRES_USER`      | Usuário Postgres (Docker local)   | `stockflow`                               |
| `POSTGRES_PASSWORD`  | Senha Postgres (Docker local)     | `stockflow`                               |
| `POSTGRES_DB`        | Nome do banco (Docker local)      | `stockflow_db`                            |

Referência completa: [`.env.example`](.env.example)

---

## Scripts disponíveis

| Script                   | Descrição                                          |
| ------------------------ | -------------------------------------------------- |
| `pnpm dev`               | Desenvolvimento com hot reload                     |
| `pnpm build`             | Compila TypeScript → `dist/`                       |
| `pnpm start`             | Produção (`node dist/server.js`)                   |
| `pnpm lint`              | ESLint                                             |
| `pnpm lint:fix`          | ESLint com auto-fix                                |
| `pnpm format`            | Prettier (write)                                   |
| `pnpm format:check`      | Prettier (check)                                   |
| `pnpm typecheck`         | Verificação de tipos                               |
| `pnpm test`              | Testes (Vitest)                                    |
| `pnpm test:watch`        | Testes em watch mode                               |
| `pnpm test:coverage`     | Cobertura de testes                                |
| `pnpm db:up`             | Sobe Postgres + Redis (`docker-compose.infra.yml`) |
| `pnpm db:down`           | Para infra local                                   |
| `pnpm docker:up`         | Build + sobe API + Postgres (produção)             |
| `pnpm docker:down`       | Para stack Docker da API                           |
| `pnpm docker:logs`       | Logs do container da API                           |
| `pnpm docker:dev`        | API em Docker com hot reload                       |
| `pnpm db:logs`           | Logs do PostgreSQL                                 |
| `pnpm db:generate`       | `prisma generate`                                  |
| `pnpm db:migrate`        | `prisma migrate dev`                               |
| `pnpm db:migrate:deploy` | `prisma migrate deploy` (produção)                 |
| `pnpm db:studio`         | Prisma Studio (GUI)                                |
| `pnpm db:seed`           | Seed do banco                                      |
| `pnpm db:backup`         | Backup PostgreSQL → `backups/`                     |
| `pnpm db:restore`        | Restore a partir de arquivo                        |

---

## Principais rotas

> Rotas versionadas em **`/api/v1`**. O prefixo `/api` permanece como alias legado temporário.

### Públicas

| Método | Rota                     | Descrição                    |
| ------ | ------------------------ | ---------------------------- |
| GET    | `/`                      | Metadados da API e links     |
| HEAD   | `/`                      | Disponibilidade da raiz      |
| GET    | `/api/v1`                | Metadados da versão          |
| GET    | `/api/v1/health`         | Health check básico (legado) |
| GET    | `/api/v1/health/live`    | Liveness probe               |
| GET    | `/api/v1/health/ready`   | Readiness probe              |
| GET    | `/api/v1/health/details` | Status detalhado             |
| GET    | `/api/docs`              | Swagger UI                   |
| GET    | `/api/docs/openapi.json` | OpenAPI 3.0 JSON spec        |
| POST   | `/api/v1/auth/register`  | Registrar empresa + admin    |
| POST   | `/api/v1/auth/login`     | Login (retorna JWT)          |
| POST   | `/api/v1/auth/refresh`   | Renovar tokens               |
| POST   | `/api/v1/auth/logout`    | Logout (revoga refresh)      |

### Autenticadas

| Método | Rota                                    | RBAC                                      | Descrição                          |
| ------ | --------------------------------------- | ----------------------------------------- | ---------------------------------- |
| GET    | `/api/v1/me`                            | Todos                                     | Usuário autenticado (legado)       |
| GET    | `/api/v1/auth/me`                       | Todos                                     | Perfil do usuário autenticado      |
| GET    | `/api/v1/companies/me`                  | Todos                                     | Perfil da empresa                  |
| PATCH  | `/api/v1/companies/me`                  | ADMIN                                     | Atualizar empresa                  |
| POST   | `/api/v1/companies`                     | ADMIN                                     | Criar empresa                      |
| GET    | `/api/v1/companies`, `/companies/:id`   | ADMIN / MANAGER                           | Listar / detalhar empresas         |
| PATCH  | `/api/v1/companies/:id`                 | ADMIN                                     | Atualizar empresa                  |
| DELETE | `/api/v1/companies/:id`                 | ADMIN                                     | Excluir empresa (soft delete)      |
| POST   | `/api/v1/users`                         | ADMIN                                     | Criar usuário                      |
| GET    | `/api/v1/users`                         | ADMIN                                     | Listar usuários                    |
| GET    | `/api/v1/users/:id`                     | ADMIN / MANAGER                           | Detalhar usuário                   |
| PATCH  | `/api/v1/users/:id`                     | ADMIN / MANAGER                           | Atualizar usuário                  |
| DELETE | `/api/v1/users/:id`                     | ADMIN                                     | Excluir usuário (soft delete)      |
| CRUD   | `/api/v1/categories`                    | Leitura: todos · escrita: ADMIN / MANAGER | Categorias (DELETE: ADMIN)         |
| CRUD   | `/api/v1/suppliers`                     | Leitura: todos · escrita: ADMIN / MANAGER | Fornecedores (DELETE: ADMIN)       |
| CRUD   | `/api/v1/products`                      | Leitura: todos · escrita: ADMIN / MANAGER | Produtos                           |
| GET    | `/api/v1/products/low-stock`            | ADMIN / MANAGER / USER                    | Produtos com estoque baixo         |
| POST   | `/api/v1/products/:id/stock-movements`  | ADMIN / MANAGER                           | Movimentar estoque                 |
| GET    | `/api/v1/products/:id/stock-movements`  | ADMIN / MANAGER / USER                    | Histórico de um produto            |
| GET    | `/api/v1/stock-movements`               | ADMIN / MANAGER / USER                    | Histórico da empresa (filtros)     |
| POST   | `/api/v1/inventory/movements`           | ADMIN / MANAGER                           | Deprecated: use a rota de produtos |
| GET    | `/api/v1/inventory/movements`           | ADMIN / MANAGER                           | Deprecated: use `/stock-movements` |
| GET    | `/api/v1/inventory/movements/:id`       | ADMIN / MANAGER                           | Detalhe de uma movimentação        |
| GET    | `/api/v1/dashboard/summary`             | ADMIN / MANAGER                           | Métricas do dashboard              |
| GET    | `/api/v1/dashboard/stock`               | ADMIN / MANAGER                           | Métricas de estoque                |
| GET    | `/api/v1/dashboard/low-stock-products`  | ADMIN / MANAGER / USER                    | Produtos com estoque baixo         |
| GET    | `/api/v1/dashboard/recent-movements`    | ADMIN / MANAGER                           | Movimentações recentes             |
| GET    | `/api/v1/audit/logs`, `/audit/logs/:id` | ADMIN                                     | Logs de auditoria                  |
| GET    | `/api/v1/admin-only`                    | ADMIN                                     | Verificação de RBAC                |
| GET    | `/api/v1/management`                    | ADMIN / MANAGER                           | Verificação de RBAC                |

### Exemplo — Login

```http
POST /api/v1/auth/login
Content-Type: application/json

{
  "email": "admin@stockflow.dev",
  "password": "Demo@123456"
}
```

### Exemplo — Movimentação de estoque

```http
POST /api/v1/products/clx.../stock-movements
Authorization: Bearer <token>
Content-Type: application/json

{
  "type": "IN",
  "quantity": 10,
  "reason": "Compra de fornecedor"
}
```

`type`: `IN` (entrada), `OUT` (saída) ou `ADJUSTMENT` (define o estoque final; `reason` obrigatório).

---

## Estrutura de pastas (raiz)

```
stockflow-api/
├── .github/workflows/     # CI (GitHub Actions)
├── docs/
│   ├── deploy.md          # Guia de deploy em cloud (geral)
│   └── render-deploy.md   # Deploy passo a passo no Render
├── prisma/
│   ├── migrations/        # Migrations SQL
│   ├── schema.prisma      # Modelos e enums
│   └── seed.ts            # Dados iniciais
├── src/                   # Código-fonte TypeScript
├── tests/                 # Testes E2E + helpers
├── docker-compose.yml         # API + PostgreSQL (produção)
├── docker-compose.dev.yml     # Overlay: hot reload
├── docker-compose.infra.yml   # Postgres + Redis (dev local sem API)
├── Dockerfile                 # Multi-stage build
├── docker-entrypoint.sh       # Migrations + startup
├── vitest.config.ts
├── .env.example
└── package.json
```

---

## Status do projeto

| Área                                          | Status    |
| --------------------------------------------- | --------- |
| Auth + JWT                                    | Concluído |
| RBAC + Multi-tenancy                          | Concluído |
| CRUD (Users, Categories, Suppliers, Products) | Concluído |
| Inventory Movements                           | Concluído |
| Audit Logs                                    | Concluído |
| Swagger / OpenAPI                             | Concluído |
| Testes E2E (Vitest + Supertest)               | Concluído |
| Docker + Docker Compose                       | Concluído |
| CI/CD (GitHub Actions)                        | Concluído |
| Deploy em produção (Docker + Render)          | Concluído |

---

## Próximos passos

- [x] Refresh token e logout com invalidação
- [x] Rate limiting e proteções adicionais
- [x] Dashboard de inventário (resumo, estoque baixo, movimentações recentes)
- [x] Deploy em cloud (Render + Docker)
- [x] Logs estruturados (Pino) com `requestId`
- [ ] Notificações de estoque mínimo
- [ ] Métricas (Prometheus/OpenTelemetry)
- [ ] Rota substituta para `GET /inventory/movements/:id` e remoção de `/inventory`

---

## Próximas Evoluções

Roadmap sugerido para evolução do produto:

- **Notificações** — alertas proativos de estoque baixo (e-mail, webhook ou push)
- **Relatórios PDF** — exportação de inventário e movimentações para auditoria
- **Exportação Excel** — planilhas de produtos, movimentações e métricas
- **Integrações ERP** — conectores com sistemas externos de compras e vendas
- **Métricas avançadas** — KPIs de giro de estoque, curva ABC e previsão de ruptura

---

## CI/CD

A cada push ou pull request nas branches `main` e `develop`, o GitHub Actions executa dois jobs:

**Lint, test and build** (com PostgreSQL de serviço):

```
pnpm install → audit (dependências de produção) → lint → prisma generate → migrate deploy → schema drift → test → build → test:coverage
```

- **Schema drift:** `prisma migrate diff` falha se `schema.prisma` e as migrations divergirem.
- **Coverage:** falha abaixo do piso definido em `vitest.config.ts`.

**Docker build and smoke test:** builda a imagem de produção, sobe o container contra um PostgreSQL e espera `GET /api/v1/ready` responder com o banco `up` (migrations aplicadas pelo entrypoint).

Além disso, o **GitGuardian** verifica segredos expostos em cada push.

Workflow: [`.github/workflows/ci.yml`](.github/workflows/ci.yml)

---

## Autor

**Viviane Aguiar**

Desenvolvedora backend com foco em Node.js, TypeScript, APIs REST, PostgreSQL e arquitetura de software. Este projeto faz parte do meu portfólio técnico, demonstrando a construção de uma API SaaS multiempresa com autenticação, RBAC, multi-tenancy, auditoria, testes automatizados e CI/CD.

|          |                                                                               |
| -------- | ----------------------------------------------------------------------------- |
| LinkedIn | [linkedin.com/in/vivianeaguiarc](https://www.linkedin.com/in/vivianeaguiarc/) |
| E-mail   | vivianeaguiarc@outlook.com                                                    |

---

## Licença

ISC
