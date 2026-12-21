import { createApiMiddleware } from '../server/api.mjs'

export function createVercelHandler(options) {
  const middleware = createApiMiddleware(options)
  return async function handler(request, response) {
    await middleware(request, response, () => {
      response.writeHead(404, { 'content-type': 'application/json; charset=utf-8' })
      response.end(JSON.stringify({ error: { code: 'not_found', message: 'Route not found.' } }))
    })
  }
}

export default createVercelHandler()
