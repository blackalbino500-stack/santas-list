import test from 'node:test'
import assert from 'node:assert/strict'
import { Readable } from 'node:stream'
import { createApiMiddleware, isValidSolanaAddress } from './api.mjs'
import { createVercelHandler } from '../api/analyze.mjs'

const VALID_ADDRESS = 'So11111111111111111111111111111111111111112'

function makeRequest(body, { method = 'POST', url = '/api/analyze' } = {}) {
  const source = body === undefined ? '' : JSON.stringify(body)
  const request = Readable.from(source ? [Buffer.from(source)] : [])
  request.method = method
  request.url = url
  return request
}

function makeVercelRequest(body, { method = 'POST', url = '/api/analyze' } = {}) {
  const request = new Readable({ read() {} })
  request.method = method
  request.url = url
  request.body = body
  request.headers = { 'content-type': 'application/json' }
  return request
}

function makeResponse() {
  return {
    headers: {},
    status: undefined,
    body: '',
    setHeader(name, value) {
      this.headers[name] = value
    },
    writeHead(status, headers = {}) {
      this.status = status
      Object.assign(this.headers, headers)
    },
    end(body = '') {
      this.body = body
    },
    json() {
      return JSON.parse(this.body)
    },
  }
}

async function callApi(body, options = {}, requestOptions = {}) {
  const response = makeResponse()
  await createApiMiddleware(options)(makeRequest(body, requestOptions), response, () => {
    throw new Error('Unexpected middleware fallthrough')
  })
  return response
}

test('validates base58 addresses by their decoded 32-byte length', () => {
  assert.equal(isValidSolanaAddress(VALID_ADDRESS), true)
  assert.equal(isValidSolanaAddress('11111111111111111111111111111111'), true)
  assert.equal(isValidSolanaAddress('not-a-wallet'), false)
  assert.equal(isValidSolanaAddress('0'.repeat(32)), false)
  assert.equal(isValidSolanaAddress('1'.repeat(33)), false)
})

test('rejects invalid addresses without calling Helius', async () => {
  let fetchCalls = 0
  const response = await callApi(
    { address: 'invalid' },
    { apiKey: 'test-key', fetchImpl: async () => { fetchCalls += 1 } },
  )

  assert.equal(response.status, 400)
  assert.equal(response.json().error.code, 'invalid_address')
  assert.equal(fetchCalls, 0)
})

test('requires a server-side Helius key', async () => {
  const response = await callApi({ address: VALID_ADDRESS }, { apiKey: '' })

  assert.equal(response.status, 503)
  assert.equal(response.json().error.code, 'service_not_configured')
})

test('fetches a real Helius address history and returns derived metrics without the full address', async () => {
  let requestedUrl
  const response = await callApi(
    { address: VALID_ADDRESS },
    {
      apiKey: 'test-key',
      fetchImpl: async (url) => {
        requestedUrl = new URL(url)
        return {
          ok: true,
          status: 200,
          json: async () => [
            { type: 'SWAP', timestamp: 1_700_000_000 },
            { type: 'NFT_SALE', timestamp: 1_700_000_100 },
          ],
        }
      },
    },
  )
  const data = response.json()

  assert.equal(requestedUrl.hostname, 'api.helius.xyz')
  assert.equal(requestedUrl.searchParams.get('api-key'), 'test-key')
  assert.equal(requestedUrl.searchParams.get('limit'), '100')
  assert.equal(response.status, 200)
  assert.equal(data.wallet, 'So111...11112')
  assert.equal(JSON.stringify(data).includes(VALID_ADDRESS), false)
  assert.equal(data.metrics.analyzedTransactions, 2)
  assert.equal(data.score, 64)
  assert.equal(data.personality.name, 'The Digital Collector')
})

test('handles empty Helius history as unknown rather than a zero score', async () => {
  const response = await callApi(
    { address: VALID_ADDRESS },
    { apiKey: 'test-key', fetchImpl: async () => ({ ok: true, status: 200, json: async () => [] }) },
  )

  assert.equal(response.status, 200)
  assert.equal(response.json().score, null)
  assert.equal(response.json().personality.name, 'The Christmas Ghost')
})

test('surfaces provider rate limits without leaking provider details', async () => {
  const response = await callApi(
    { address: VALID_ADDRESS },
    { apiKey: 'test-key', fetchImpl: async () => ({ ok: false, status: 429 }) },
  )

  assert.equal(response.status, 429)
  assert.equal(response.json().error.code, 'rate_limited')
})

test('handles network and malformed-provider failures', async (context) => {
  await context.test('network failure', async () => {
    const response = await callApi(
      { address: VALID_ADDRESS },
      { apiKey: 'test-key', fetchImpl: async () => { throw new Error('network down') } },
    )
    assert.equal(response.status, 502)
    assert.equal(response.json().error.code, 'upstream_unavailable')
  })

  await context.test('malformed provider payload', async () => {
    const response = await callApi(
      { address: VALID_ADDRESS },
      { apiKey: 'test-key', fetchImpl: async () => ({ ok: true, status: 200, json: async () => ({ data: [] }) }) },
    )
    assert.equal(response.status, 502)
    assert.equal(response.json().error.code, 'invalid_upstream_response')
  })
})

test('rejects malformed JSON and unsupported methods', async (context) => {
  await context.test('malformed JSON', async () => {
    const request = Readable.from([Buffer.from('{')])
    request.method = 'POST'
    request.url = '/api/analyze'
    const response = makeResponse()
    await createApiMiddleware({ apiKey: 'test-key' })(request, response, () => {})
    assert.equal(response.status, 400)
    assert.equal(response.json().error.code, 'invalid_request')
  })

  await context.test('unsupported method', async () => {
    const response = makeResponse()
    await createApiMiddleware()(makeRequest({}, { method: 'GET' }), response, () => {})
    assert.equal(response.status, 405)
    assert.equal(response.headers.allow, 'POST')
  })
})

test('Vercel serverless handler supports parsed request bodies and server-side Helius configuration', async (context) => {
  await context.test('parsed JSON request body', async () => {
    const handler = createVercelHandler({
      apiKey: 'server-only-key',
      fetchImpl: async () => ({
        ok: true,
        status: 200,
        json: async () => [{ type: 'SWAP', timestamp: 1_700_000_000 }],
      }),
    })
    const response = makeResponse()
    await handler(makeVercelRequest({ address: VALID_ADDRESS }), response)

    assert.equal(response.status, 200)
    assert.equal(response.json().personality.name, 'The Sleigh Swap Navigator')
  })

  await context.test('missing environment variable', async () => {
    const handler = createVercelHandler({ apiKey: '' })
    const response = makeResponse()
    await handler(makeVercelRequest({ address: VALID_ADDRESS }), response)
    assert.equal(response.status, 503)
    assert.equal(response.json().error.code, 'service_not_configured')
  })

  await context.test('unknown route', async () => {
    const handler = createVercelHandler()
    const response = makeResponse()
    await handler(makeVercelRequest({}, { url: '/api/other' }), response)
    assert.equal(response.status, 404)
    assert.equal(response.json().error.code, 'not_found')
  })
})
