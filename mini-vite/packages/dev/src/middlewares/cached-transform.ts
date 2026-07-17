import type { EnvironmentModuleGraph } from '../module-graph.js'

export function cachedTransformMiddleware(graph: EnvironmentModuleGraph) {
  return function (req: any, res: any, next: any) {
    const ifNoneMatch = req.headers['if-none-match']
    if (ifNoneMatch) {
      const m = graph.getByEtag(ifNoneMatch)
      if (m && m.transformResult?.etag === ifNoneMatch) {
        res.statusCode = 304
        return res.end()
      }
    }
    next()
  }
}