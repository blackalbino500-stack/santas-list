import type { IncomingMessage, ServerResponse } from 'node:http'

type NextFunction = (error?: unknown) => void

export function isValidSolanaAddress(address: unknown): boolean
export function createApiMiddleware(options?: {
  apiKey?: string | (() => string | undefined)
  fetchImpl?: typeof fetch
}): (request: IncomingMessage, response: ServerResponse, next: NextFunction) => Promise<void>
