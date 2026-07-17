import { describe, it, expect } from 'vitest'
import { ModuleGraph } from '../src/module-graph.js'
import { runBuildChunkGraph } from '../src/passes/build-chunk-graph.js'
import { EnvironmentPluginContainer } from '@mini-vite/plugin'
import { runCodeGeneration } from '../src/passes/code-generation.js'

function seed() {
  const g = new ModuleGraph()
  g.add({ id: '/a', path: '/a', code: 'export const x = 1\nexport const y = 2', imports: [], importers: new Set(), exportsUsed: new Set() })
  g.add({ id: '/b', path: '/b', code: 'import { x } from "/a"\nconsole.log(x)', imports: [], importers: new Set(), exportsUsed: new Set() })
  g.addEntry('/b')
  g.addImport('/b', { source: '/a', resolvedId: '/a', specifiers: [{ kind: 'named', imported: 'x', local: 'x' }], isDynamic: false })
  return g
}

describe('CodeGeneration', () => {
  it('produces JS for each chunk', async () => {
    const g = seed()
    const cg = runBuildChunkGraph(g, { minSize: 0, cacheGroups: {} })
    const container = new EnvironmentPluginContainer(
      { name: 'client', mode: 'build' } as any,
      [],
    )
    const codeMap = await runCodeGeneration(g, cg, container)
    expect(codeMap.size).toBe(1)
    expect(codeMap.values().next().value).toContain('console.log')
  })

  it('removes unused exports', async () => {
    const g = seed()
    // 标记 x 为 used、y 为 unused
    g.get('/a')!.exportsUsed.add('x')
    const cg = runBuildChunkGraph(g, { minSize: 0, cacheGroups: {} })
    const container = new EnvironmentPluginContainer(
      { name: 'client', mode: 'build' } as any,
      [],
    )
    const codeMap = await runCodeGeneration(g, cg, container)
    const js = codeMap.values().next().value as string
    expect(js).not.toContain('const y = 2')
  })
})