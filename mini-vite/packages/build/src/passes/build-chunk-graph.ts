import type { ModuleGraph } from '../module-graph.js'
import type { ResolvedSplitChunksOptions } from '@mini-vite/core'
import { ChunkGraph } from '../chunks.js'

export function runBuildChunkGraph(
  graph: ModuleGraph,
  _options: ResolvedSplitChunksOptions,
): ChunkGraph {
  const cg = new ChunkGraph()

  // 简化策略：每个 entry 一个 chunk；所有同步依赖加入该 chunk；动态依赖单独成 chunk
  for (const entry of graph.entries) {
    const c = cg.addChunk()
    c.entryModule = entry.id
    c.modules.add(entry.id)

    const visited = new Set<string>([entry.id])
    const stack = [...entry.imports]
    while (stack.length) {
      const imp = stack.pop()!
      if (visited.has(imp.resolvedId)) continue
      visited.add(imp.resolvedId)
      if (imp.isDynamic) {
        // 单独 chunk
        const ac = cg.addChunk()
        ac.entryModule = imp.resolvedId
        ac.isAsync = true
        ac.modules.add(imp.resolvedId)
        const m = graph.get(imp.resolvedId)
        if (m) ac.modules.add(m.id)
      } else {
        c.modules.add(imp.resolvedId)
        const m = graph.get(imp.resolvedId)
        if (m) stack.push(...m.imports)
      }
    }
  }

  return cg
}