import type { UserRole } from '@prisma/client'
import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { swaggerComponents } from '../../src/docs/swagger-components.js'
import { swaggerPaths } from '../../src/docs/swagger-paths.js'
import { authenticate } from '../../src/shared/http/middlewares/authenticate.js'
import { getAllowedRoles } from '../../src/shared/http/middlewares/authorize-roles.js'
import { getValidationTarget } from '../../src/shared/http/middlewares/validate-request.js'
import { createVersionedApiRouter } from '../../src/shared/http/create-versioned-api-router.js'

/**
 * Teste de contrato: compara as rotas registradas no Express com o Swagger.
 * Falha se alguém criar, remover ou mudar uma rota (método, autenticação,
 * perfis, campos de body/query) sem atualizar a documentação.
 */

const API_PREFIX = '/api/v1'
const ROLE_ORDER: UserRole[] = ['ADMIN', 'MANAGER', 'USER']

/** Rotas do app fora do roteador versionado (src/shared/http/routes.ts). */
const APP_LEVEL_OPERATIONS = ['get /', 'head /']

/**
 * Diferenças intencionais entre DTO e Swagger. Cada uma precisa de motivo.
 * Formato da chave: "<método> <caminho swagger> <body|query>.<campo>".
 */
const INTENTIONAL_FIELD_DIFFERENCES: Record<string, string> = {
  'patch /api/v1/products/{x} body.quantity':
    'O DTO aceita o campo só para recusá-lo com 422 (estoque muda apenas por stock-movements); a descrição do Swagger explica.',
  'get /api/v1/products/{x}/stock-movements query.productId':
    'Schema compartilhado com GET /stock-movements; nesta rota o productId da URL prevalece.',
}

interface RealRoute {
  key: string
  method: string
  path: string
  authenticated: boolean
  roles: UserRole[] | undefined
  body: z.ZodType | undefined
  query: z.ZodType | undefined
}

interface RouterLayer {
  rawPath?: string
  route?: { path: string; methods: Record<string, boolean>; stack: { handle: unknown }[] }
  handle: { stack?: RouterLayer[] }
}

/** Troca nomes de parâmetro por {x}: o Swagger usa {id} onde o código usa :productId. */
function normalizePath(path: string): string {
  return path.replace(/:\w+/g, '{x}').replace(/\{\w+\}/g, '{x}')
}

function collectRoutes(stack: RouterLayer[], prefix: string): RealRoute[] {
  const routes: RealRoute[] = []

  for (const layer of stack) {
    if (layer.route) {
      const fullPath = `${prefix}${layer.route.path === '/' ? '' : layer.route.path}` || '/'
      const handlers = layer.route.stack.map((entry) => entry.handle)
      const roles = handlers.map(getAllowedRoles).find((value) => value !== undefined)
      const targets = handlers.map(getValidationTarget).filter((value) => value !== undefined)

      for (const method of Object.keys(layer.route.methods)) {
        routes.push({
          key: `${method} ${normalizePath(fullPath)}`,
          method,
          path: fullPath,
          authenticated: handlers.includes(authenticate),
          roles: roles ? [...roles] : undefined,
          body: targets.find((target) => target.source === 'body')?.schema,
          query: targets.find((target) => target.source === 'query')?.schema,
        })
      }
      continue
    }

    if (layer.handle.stack) {
      routes.push(...collectRoutes(layer.handle.stack, `${prefix}${layer.rawPath ?? ''}`))
    }
  }

  return routes
}

type Json = Record<string, unknown>

function resolveRef(value: unknown): Json {
  const node = value as Json | undefined
  if (node && typeof node['$ref'] === 'string') {
    const path = (node['$ref'] as string).replace('#/components/', '').split('/')
    const target = path.reduce<unknown>(
      (current, key) => (current as Json)[key],
      swaggerComponents as unknown,
    )
    return resolveRef(target)
  }
  return node ?? {}
}

function documentedRoles(operation: Json): UserRole[] | undefined {
  const text = `${String(operation['summary'] ?? '')} ${String(operation['description'] ?? '')}`
  const sentence = text.match(
    /Requires ((?:ADMIN|MANAGER|USER)(?:(?:, | or )(?:ADMIN|MANAGER|USER))*) role/,
  )
  if (!sentence?.[1]) return undefined
  return ROLE_ORDER.filter((role) => sentence[1]!.includes(role))
}

function zodFields(schema: z.ZodType): { properties: string[]; required: string[] } {
  const json = z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }) as Json
  return {
    properties: Object.keys((json['properties'] as Json | undefined) ?? {}).sort(),
    required: [...((json['required'] as string[] | undefined) ?? [])].sort(),
  }
}

function bodyFields(operation: Json): { properties: string[]; required: string[] } {
  const content = (operation['requestBody'] as Json | undefined)?.['content'] as Json | undefined
  const schema = resolveRef((content?.['application/json'] as Json | undefined)?.['schema'])
  return {
    properties: Object.keys((schema['properties'] as Json | undefined) ?? {}).sort(),
    required: [...((schema['required'] as string[] | undefined) ?? [])].sort(),
  }
}

function queryFields(operation: Json): string[] {
  const parameters = ((operation['parameters'] as unknown[] | undefined) ?? []).map(resolveRef)
  return parameters
    .filter((parameter) => parameter['in'] === 'query')
    .map((parameter) => String(parameter['name']))
    .sort()
}

function unexpectedDifferences(key: string, source: 'body' | 'query', fields: string[]): string[] {
  return fields.filter((field) => !(`${key} ${source}.${field}` in INTENTIONAL_FIELD_DIFFERENCES))
}

const realRoutes = collectRoutes(
  (createVersionedApiRouter() as unknown as { stack: RouterLayer[] }).stack,
  API_PREFIX,
)

const documented = new Map<string, Json>()
for (const [path, operations] of Object.entries(swaggerPaths as Record<string, Json>)) {
  for (const [method, operation] of Object.entries(operations)) {
    documented.set(`${method} ${normalizePath(path)}`, operation as Json)
  }
}

describe('Swagger contract', () => {
  it('finds the API routes', () => {
    expect(realRoutes.length).toBeGreaterThan(40)
  })

  it('documents every real route', () => {
    const missing = realRoutes.filter((route) => !documented.has(route.key)).map((r) => r.key)
    expect(missing).toEqual([])
  })

  it('documents only routes that exist', () => {
    const real = new Set([...realRoutes.map((route) => route.key), ...APP_LEVEL_OPERATIONS])
    const extra = [...documented.keys()].filter((key) => !real.has(key))
    expect(extra).toEqual([])
  })

  it.each(realRoutes.map((route) => [route.key, route] as const))(
    '%s: security matches authenticate',
    (_key, route) => {
      const operation = documented.get(route.key)
      if (!operation) return // coberto por "documents every real route"
      const secured = Array.isArray(operation['security']) && operation['security'].length > 0
      expect(secured).toBe(route.authenticated)
    },
  )

  it.each(realRoutes.filter((route) => route.roles).map((route) => [route.key, route] as const))(
    '%s: "Requires … role" matches authorizeRoles',
    (_key, route) => {
      const operation = documented.get(route.key)
      if (!operation) return
      const expected = ROLE_ORDER.filter((role) => route.roles!.includes(role))
      expect(documentedRoles(operation)).toEqual(expected)
    },
  )

  it.each(realRoutes.filter((route) => route.body).map((route) => [route.key, route] as const))(
    '%s: request body matches the Zod DTO',
    (key, route) => {
      const operation = documented.get(route.key)
      if (!operation) return
      const code = zodFields(route.body!)
      const docs = bodyFields(operation)
      expect({
        notDocumented: unexpectedDifferences(
          key,
          'body',
          code.properties.filter((field) => !docs.properties.includes(field)),
        ),
        notAccepted: unexpectedDifferences(
          key,
          'body',
          docs.properties.filter((field) => !code.properties.includes(field)),
        ),
        required: docs.required,
      }).toEqual({ notDocumented: [], notAccepted: [], required: code.required })
    },
  )

  it.each(realRoutes.filter((route) => route.query).map((route) => [route.key, route] as const))(
    '%s: query parameters match the Zod DTO',
    (key, route) => {
      const operation = documented.get(route.key)
      if (!operation) return
      const code = zodFields(route.query!).properties
      const docs = queryFields(operation)
      expect({
        notDocumented: unexpectedDifferences(
          key,
          'query',
          code.filter((field) => !docs.includes(field)),
        ),
        notAccepted: unexpectedDifferences(
          key,
          'query',
          docs.filter((field) => !code.includes(field)),
        ),
      }).toEqual({ notDocumented: [], notAccepted: [] })
    },
  )

  it('lists only intentional differences that still exist', () => {
    const stale = Object.keys(INTENTIONAL_FIELD_DIFFERENCES).filter((entry) => {
      const [method, path, field] = entry.split(' ')
      const route = realRoutes.find((r) => r.key === `${method} ${path}`)
      const [source, name] = field!.split('.')
      const schema = source === 'body' ? route?.body : route?.query
      return !schema || !zodFields(schema).properties.includes(name!)
    })
    expect(stale).toEqual([])
  })
})
