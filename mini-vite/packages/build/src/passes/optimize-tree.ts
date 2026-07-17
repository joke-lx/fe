import type { ModuleGraph } from '../module-graph.js'

export function runOptimizeTree(graph: ModuleGraph): void {
  const visited = new Set<string>()

  function visit(modId: string, needed: Set<string>) {
    const key = `${modId}:${[...needed].sort().join(',')}`
    if (visited.has(key)) return
    visited.add(key)

    const mod = graph.get(modId)
    if (!mod) return

    for (const name of needed) {
      mod.exportsUsed.add(name)
    }

    for (const imp of mod.imports) {
      const importedNames = new Set<string>()
      for (const sp of imp.specifiers) {
        if (sp.kind === 'default') importedNames.add('default')
        else if (sp.kind === 'named') importedNames.add(sp.imported!)
        else if (sp.kind === 'namespace') importedNames.add('*')
      }
      visit(imp.resolvedId, importedNames)
    }
  }

  for (const entry of graph.entries) {
    // entry 模块：标记它"对外暴露的所有 export"为 used
    const allExports = collectExports(entry.code)
    visit(entry.id, allExports)
  }
}

function collectExports(code: string): Set<string> {
  const names = new Set<string>()
  // 简化版：只识别 `export const/let/var/function/class NAME`
  const re = /export\s+(?:const|let|var|function|class)\s+(\w+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(code))) {
    names.add(m[1])
  }
  // 也识别 `export default` —— 标记为 'default'
  if (/export\s+default/.test(code)) names.add('default')
  return names
}