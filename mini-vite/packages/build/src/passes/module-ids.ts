import type { ModuleGraph } from '../module-graph.js'

export function runModuleIds(graph: ModuleGraph): void {
  let i = 0
  for (const m of (graph as any).modules.values() as Iterable<any>) {
    m.id = String(i++)
  }
}