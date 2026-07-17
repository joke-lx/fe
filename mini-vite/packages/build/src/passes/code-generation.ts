import type { EnvironmentPluginContainer } from '@mini-vite/plugin'
import type { ChunkGraph } from '../chunks.js'
import type { ModuleGraph } from '../module-graph.js'

export async function runCodeGeneration(
  graph: ModuleGraph,
  chunks: ChunkGraph,
  container: EnvironmentPluginContainer,
): Promise<Map<string, string>> {
  const codeMap = new Map<string, string>()

  for (const chunk of chunks.chunks) {
    const parts: string[] = []
    for (const modId of chunk.modules) {
      const mod = graph.get(modId)
      if (!mod) continue

      // 调 transform hook
      const transformed = await container.transform(mod.code, mod.id)
      let code = transformed?.code ?? mod.code

      // 简化 tree-shake：删除 unused export
      code = removeUnusedExports(code, mod.exportsUsed)
      parts.push(`// --- ${mod.id} ---\n${code}\n`)
    }
    codeMap.set(chunk.id, parts.join('\n'))
  }

  return codeMap
}

function removeUnusedExports(code: string, used: Set<string>): string {
  if (used.size === 0) return code
  // Match single-line declarations: `export const X = ...;`
  const varRe = /export\s+(const|let|var)\s+(\w+)\s*=[^\n;]*;?/g
  // Multi-line declarations: function / class
  const functionRe = /export\s+function\s+(\w+)\s*\([^)]*\)[^{]*\{[\s\S]*?\n\}/g
  const classRe = /export\s+class\s+(\w+)\s*\{[\s\S]*?\n\}/g

  code = code.replace(functionRe, (full, name) => {
    return used.has(name) ? full : `/* removed: ${name} */`
  })
  code = code.replace(classRe, (full, name) => {
    return used.has(name) ? full : `/* removed: ${name} */`
  })
  code = code.replace(varRe, (full, _kw, name) => {
    return used.has(name) ? full : `/* removed: ${name} */`
  })
  return code
}