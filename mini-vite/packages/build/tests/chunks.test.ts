import { describe, it, expect } from 'vitest'
import { ModuleGraph } from '../src/module-graph.js'
import { runBuildChunkGraph } from '../src/passes/build-chunk-graph.js'
import { runModuleIds } from '../src/passes/module-ids.js'
import { runChunkIds } from '../src/passes/chunk-ids.js'

function seedGraph() {
  const g = new ModuleGraph()
  g.add({ id: '/a', path: '/a', code: '', imports: [], importers: new Set(), exportsUsed: new Set() })
  g.add({ id: '/b', path: '/b', code: '', imports: [], importers: new Set(), exportsUsed: new Set() })
  g.add({ id: '/c', path: '/c', code: '', imports: [], importers: new Set(), exportsUsed: new Set() })
  g.addEntry('/a')
  g.addEntry('/b')
  g.addImport('/a', { source: './c', resolvedId: '/c', specifiers: [], isDynamic: false })
  return g
}

describe('BuildChunkGraph', () => {
  it('one chunk per entry', () => {
    const g = seedGraph()
    const cg = runBuildChunkGraph(g, { minSize: 0, cacheGroups: {} })
    // /a 和 /b 各一个 entry chunk；/c 被 /a 引用 → 跟 /a 一起
    expect(cg.chunks.length).toBe(2)
  })

  it('module assigned to correct chunk', () => {
    const g = seedGraph()
    const cg = runBuildChunkGraph(g, { minSize: 0, cacheGroups: {} })
    const c = cg.chunks.find((c) => c.entryModule === '/a')!
    expect(c.modules.has('/a')).toBe(true)
    expect(c.modules.has('/c')).toBe(true)
  })

  it('dynamic import creates async chunk', () => {
    const g = new ModuleGraph()
    g.add({ id: '/a', path: '/a', code: '', imports: [], importers: new Set(), exportsUsed: new Set() })
    g.add({ id: '/async', path: '/async', code: '', imports: [], importers: new Set(), exportsUsed: new Set() })
    g.addEntry('/a')
    g.addImport('/a', { source: './async', resolvedId: '/async', specifiers: [], isDynamic: true })
    const cg = runBuildChunkGraph(g, { minSize: 0, cacheGroups: {} })
    const asyncChunk = cg.chunks.find((c) => c.asyncChunks.size > 0 || c.entryModule === '/async')
    expect(asyncChunk).toBeDefined()
  })

  it('ModuleIds assigns numeric ids', () => {
    const g = seedGraph()
    runModuleIds(g)
    for (const id of ['/a', '/b', '/c']) {
      expect(g.get(id)?.id).toMatch(/^\d+$/)
    }
  })

  it('ChunkIds assigns numeric ids', () => {
    const g = seedGraph()
    const cg = runBuildChunkGraph(g, { minSize: 0, cacheGroups: {} })
    runChunkIds(cg)
    for (const c of cg.chunks) {
      expect(c.id).toMatch(/^\d+$/)
    }
  })
})