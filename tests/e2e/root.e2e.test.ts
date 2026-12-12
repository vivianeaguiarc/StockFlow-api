import request from 'supertest'
import { describe, expect, it } from 'vitest'

import { createApp } from '../../src/app.js'

const app = createApp()

describe('Root endpoint', () => {
  it('GET / returns API metadata and useful links', async () => {
    const response = await request(app).get('/').expect(200)

    expect(response.headers['x-request-id']).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
    )
    expect(response.headers['x-correlation-id']).toBeDefined()

    expect(response.body.data).toMatchObject({
      name: 'StockFlow API',
      status: 'running',
      version: '1.0.0',
      environment: 'test',
      links: {
        docs: '/api/docs',
        health: '/api/v1/health',
        ready: '/api/v1/ready',
      },
    })
  })

  it('HEAD / returns 200', async () => {
    await request(app).head('/').expect(200)
  })

  it('returns 404 with NOT_FOUND for an unknown route', async () => {
    const response = await request(app).get('/api/v1/does-not-exist').expect(404)

    expect(response.body).toMatchObject({
      success: false,
      message: 'Route GET /api/v1/does-not-exist not found',
      error: { code: 'NOT_FOUND' },
    })
    expect(response.body.requestId).toBeDefined()
  })
})
