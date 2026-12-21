import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createApiMiddleware } from './api.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
}
const apiMiddleware = createApiMiddleware()

function serveStatic(request, response) {
  let pathname
  try {
    pathname = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname)
  } catch {
    response.writeHead(400).end('Bad request')
    return
  }

  const requestedFile = path.resolve(dist, `.${pathname}`)
  if (!requestedFile.startsWith(`${dist}${path.sep}`) && requestedFile !== dist) {
    response.writeHead(403).end('Forbidden')
    return
  }

  void (async () => {
    let file = requestedFile
    try {
      if ((await stat(file)).isDirectory()) file = path.join(file, 'index.html')
      const contents = await readFile(file)
      response.writeHead(200, {
        'content-type': mimeTypes[path.extname(file)] ?? 'application/octet-stream',
        'x-content-type-options': 'nosniff',
      })
      response.end(contents)
    } catch {
      if (path.extname(pathname)) {
        response.writeHead(404).end('Not found')
        return
      }
      try {
        response.writeHead(200, { 'content-type': mimeTypes['.html'] })
        response.end(await readFile(path.join(dist, 'index.html')))
      } catch {
        response.writeHead(503).end('The app has not been built yet.')
      }
    }
  })()
}

const server = createServer((request, response) => {
  void apiMiddleware(request, response, (error) => {
    if (error) {
      response.writeHead(500).end('Internal server error')
      return
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405, { allow: 'GET, HEAD' }).end('Method not allowed')
      return
    }
    serveStatic(request, response)
  })
})

const port = Number(process.env.PORT ?? 3000)
server.listen(port, '0.0.0.0', () => {
  console.log(`Santa's List listening on port ${port}`)
})
