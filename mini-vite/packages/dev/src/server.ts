import { createServer as createHttpServer } from 'node:http'
import { cssPlugin } from '@mini-vite/build'
import { EnvironmentPluginContainer } from '@mini-vite/plugin'
import type { ResolvedConfig } from '@mini-vite/core'
import { EnvironmentModuleGraph } from './module-graph.js'
import { DevContainerAdapter } from './container-adapter.js'
import { buildMiddlewares } from './middlewares/index.js'

export async function createServer(config: ResolvedConfig) {
  const root = config.root
  const graph = new EnvironmentModuleGraph()
  const container = new EnvironmentPluginContainer(
    { name: 'client', mode: 'dev' } as any,
    [cssPlugin()],
  )
  const adapter = new DevContainerAdapter(container, graph)
  type Middleware = (req: any, res: any, next: any) => any
  const middlewares: Middleware[] = buildMiddlewares(root, graph, adapter) as any

  const httpServer = createHttpServer((req, res) => {
    let i = 0
    function next(err?: any) {
      if (err) {
        const errMw = middlewares[middlewares.length - 1] as unknown as (e: any, r: any, s: any, n: any) => any
        return errMw(err, req, res, () => {})
      }
      const mw = middlewares[i++]
      if (!mw) {
        res.statusCode = 404
        res.end('Not Found')
        return
      }
      mw(req, res, next)
    }
    next()
  })

  return {
    httpServer,
    listen(port: number) {
      return new Promise<void>((resolveListen) => {
        httpServer.listen(port, () => resolveListen())
      })
    },
    close() {
      return new Promise<void>((resolveClose) => {
        httpServer.close(() => resolveClose())
      })
    },
    graph,
  }
}