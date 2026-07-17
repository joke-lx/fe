import { cachedTransformMiddleware } from './cached-transform.js'
import { transformMiddleware } from './transform.js'
import { indexHtmlMiddleware } from './index-html.js'
import { errorMiddleware } from './error.js'
import type { DevContainerAdapter } from '../container-adapter.js'
import type { EnvironmentModuleGraph } from '../module-graph.js'

export function buildMiddlewares(
  root: string,
  graph: EnvironmentModuleGraph,
  adapter: DevContainerAdapter,
) {
  return [
    cachedTransformMiddleware(graph),
    transformMiddleware(root, graph, adapter),
    indexHtmlMiddleware(root),
    errorMiddleware(),
  ]
}