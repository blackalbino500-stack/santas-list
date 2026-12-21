import { analyzeTransactions } from './scoring.mjs'

const HELIUS_API_BASE = 'https://api.helius.xyz/v0/addresses'
const MAX_TRANSACTIONS = 100
const MAX_REQUEST_BYTES = 16 * 1024

export function isValidSolanaAddress(address) {
  if (typeof address !== 'string' || address.length < 32 || address.length > 44) {
    return false
  }

  let decoded = 0n
  for (const character of address) {
    const digit = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'.indexOf(character)
    if (digit === -1) return false
    decoded = decoded * 58n + BigInt(digit)
  }

  const leadingZeroBytes = address.match(/^1*/)?.[0].length ?? 0
  const significantBytes = decoded === 0n ? 0 : Math.ceil(decoded.toString(16).length / 2)
  return leadingZeroBytes + significantBytes === 32
}

function jsonResponse(response, status, body) {
  response.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  })
  response.end(JSON.stringify(body))
}

async function readJsonBody(request) {
  const declaredSize = Number(request.headers?.['content-length'])
  if (Number.isFinite(declaredSize) && declaredSize > MAX_REQUEST_BYTES) {
    const error = new Error('Request body is too large')
    error.status = 413
    throw error
  }

  if (request.body !== undefined) {
    let body = request.body
    if (Buffer.isBuffer(body)) body = body.toString('utf8')
    if (typeof body === 'string') {
      if (Buffer.byteLength(body) > MAX_REQUEST_BYTES) {
        const error = new Error('Request body is too large')
        error.status = 413
        throw error
      }
      try {
        return JSON.parse(body)
      } catch {
        const error = new Error('Request body must be valid JSON')
        error.status = 400
        throw error
      }
    }

    if (body && typeof body === 'object') {
      if (Buffer.byteLength(JSON.stringify(body)) > MAX_REQUEST_BYTES) {
        const error = new Error('Request body is too large')
        error.status = 413
        throw error
      }
      return body
    }
    const error = new Error('Request body must be valid JSON')
    error.status = 400
    throw error
  }

  const chunks = []
  let size = 0
  for await (const chunk of request) {
    size += chunk.length
    if (size > MAX_REQUEST_BYTES) {
      const error = new Error('Request body is too large')
      error.status = 413
      throw error
    }
    chunks.push(chunk)
  }

  try {
    return JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    const error = new Error('Request body must be valid JSON')
    error.status = 400
    throw error
  }
}

export function createApiMiddleware({ apiKey, fetchImpl = fetch } = {}) {
  return async function apiMiddleware(request, response, next) {
    let pathname
    try {
      pathname = new URL(request.url ?? '/', 'http://localhost').pathname
    } catch {
      return next()
    }
    if (pathname !== '/api/analyze') return next()
    if (request.method !== 'POST') {
      response.setHeader('allow', 'POST')
      return jsonResponse(response, 405, { error: { code: 'method_not_allowed', message: 'Use POST to analyze a wallet.' } })
    }

    let payload
    try {
      payload = await readJsonBody(request)
    } catch (error) {
      const status = Number.isInteger(error?.status) ? error.status : 400
      return jsonResponse(response, status, {
        error: {
          code: status === 413 ? 'request_too_large' : 'invalid_request',
          message: status === 413 ? 'The request is too large.' : 'Enter a valid Solana wallet address.',
        },
      })
    }

    const address = payload?.address
    if (!isValidSolanaAddress(address)) {
      return jsonResponse(response, 400, {
        error: { code: 'invalid_address', message: 'That does not look like a valid Solana wallet address.' },
      })
    }

    const configuredKey = typeof apiKey === 'function' ? apiKey() : apiKey ?? process.env.HELIUS_API_KEY
    if (!configuredKey) {
      return jsonResponse(response, 503, {
        error: { code: 'service_not_configured', message: 'Wallet analysis is not configured yet. Please try again later.' },
      })
    }

    const url = new URL(`${HELIUS_API_BASE}/${encodeURIComponent(address)}/transactions`)
    url.searchParams.set('api-key', configuredKey)
    url.searchParams.set('limit', String(MAX_TRANSACTIONS))

    let upstream
    try {
      upstream = await fetchImpl(url, {
        headers: { accept: 'application/json' },
        signal: AbortSignal.timeout(12_000),
      })
    } catch (error) {
      const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError'
      return jsonResponse(response, timedOut ? 504 : 502, {
        error: {
          code: timedOut ? 'upstream_timeout' : 'upstream_unavailable',
          message: timedOut ? 'The ledger is taking too long to respond. Please try again.' : 'Santa could not reach the Solana ledger. Please try again.',
        },
      })
    }

    if (upstream.status === 429) {
      return jsonResponse(response, 429, {
        error: { code: 'rate_limited', message: 'The North Pole ledger is busy. Please wait a moment and try again.' },
      })
    }
    if (upstream.status === 401 || upstream.status === 403) {
      return jsonResponse(response, 502, {
        error: { code: 'upstream_auth', message: 'Wallet analysis is temporarily unavailable. Please try again later.' },
      })
    }
    if (!upstream.ok) {
      return jsonResponse(response, 502, {
        error: { code: 'upstream_error', message: 'The Solana ledger returned an error. Please try again later.' },
      })
    }

    let transactions
    try {
      transactions = await upstream.json()
    } catch {
      return jsonResponse(response, 502, {
        error: { code: 'invalid_upstream_response', message: 'The Solana ledger returned unreadable data.' },
      })
    }
    if (!Array.isArray(transactions) || transactions.some((transaction) => !transaction || typeof transaction !== 'object')) {
      return jsonResponse(response, 502, {
        error: { code: 'invalid_upstream_response', message: 'The Solana ledger returned an unexpected response.' },
      })
    }

    const analysis = analyzeTransactions(transactions)
    return jsonResponse(response, 200, {
      wallet: `${address.slice(0, 5)}...${address.slice(-5)}`,
      sampleLimit: MAX_TRANSACTIONS,
      ...analysis,
    })
  }
}
