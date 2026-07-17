import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { DevContainerAdapter } from '../container-adapter.js'
import type { EnvironmentModuleGraph } from '../module-graph.js'

export function transformMiddleware(
  root: string,
  graph: EnvironmentModuleGraph,
  adapter: DevContainerAdapter,
) {
  return async function (req: any, res: any, next: any) {
    if (req.method !== 'GET') return next()
    let url = req.url?.split('?')[0] ?? ''
    if (!url.endsWith('.ts') && !url.endsWith('.js') && !url.endsWith('.css')) return next()

    const absPath = resolve(root, '.' + url)

    try {
      let code = await readFile(absPath, 'utf-8')
      const r = await adapter.transform(code, absPath)
      code = r?.code ?? code
      const etag = createHash('sha256').update(code).digest('hex').slice(0, 8)
      res.setHeader('ETag', etag)
      res.setHeader('Content-Type', url.endsWith('.css') ? 'text/css' : 'application/javascript')
      res.end(code)
    } catch (e) {
      next(e)
    }
  }
}