import express from 'express'
import request from 'supertest'
import { describe, expect, it } from 'vitest'

import { createHelmetMiddleware } from '../../src/shared/security/helmet.js'

async function cspFor(nodeEnv: string): Promise<string> {
  const app = express()
  app.use(createHelmetMiddleware(nodeEnv))
  app.get('/', (_req, res) => {
    res.send('ok')
  })
  const response = await request(app).get('/').expect(200)
  return String(response.headers['content-security-policy'])
}

describe('Helmet CSP', () => {
  it('asks browsers to upgrade insecure requests in production (HTTPS)', async () => {
    expect(await cspFor('production')).toContain('upgrade-insecure-requests')
  })

  it.each(['development', 'test'])(
    'does not upgrade requests in %s, so Swagger UI loads over http on any host',
    async (nodeEnv) => {
      const csp = await cspFor(nodeEnv)
      expect(csp).not.toContain('upgrade-insecure-requests')
      expect(csp).toContain("script-src 'self' 'unsafe-inline'")
    },
  )
})
