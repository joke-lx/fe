import { EnvironmentPluginContainer } from '@mini-vite/plugin'
import type { EnvironmentModuleGraph } from './module-graph.js'
import { createHash } from 'node:crypto'

export class DevContainerAdapter {
  constructor(
    public container: EnvironmentPluginContainer,
    public moduleGraph: EnvironmentModuleGraph,
  ) {}

  async resolveId(rawId: string, importer?: string) {
    return this.container.resolveId(rawId, importer)
  }

  async load(id: string) {
    return this.container.load(id)
  }

  async transform(code: string, id: string) {
    const result = await this.container.transform(code, id)
    const m = this.moduleGraph.getById(id)
    if (m && result) {
      const etag = createHash('sha256').update(result.code).digest('hex').slice(0, 8)
      result.etag = etag
      m.transformResult = result
    }
    return result
  }
}