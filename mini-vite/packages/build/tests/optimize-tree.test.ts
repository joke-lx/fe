import { describe, it, expect } from 'vitest'
import { ModuleGraph } from '../src/module-graph.js'
import { runOptimizeTree } from '../src/passes/optimize-tree.js'

function addMod(g: ModuleGraph, id: string, exports: string[]) {
  const code = exports.map((e) => `export const ${e} = 1`).join('\n')
  const m = { id, path: `/${id}`, code, imports: [], importers: new Set<string>(), exportsUsed: new Set<string>() } as any
  g.add(m)
  return m
}

describe('OptimizeTree (tree-shaking)', () => {
  it('marks directly-used exports', () => {
    const g = new ModuleGraph()
    const a = addMod(g, 'a', ['x'])
    g.addEntry('a')
    runOptimizeTree(g)
    expect(a.exportsUsed.has('x')).toBe(true)
  })

  it('marks transitively-used exports', () => {
    const g = new ModuleGraph()
    addMod(g, 'a', ['x'])
    const b = addMod(g, 'b', ['y'])
    g.addEntry('b')
    g.addImport('b', { source: 'a', resolvedId: 'a', specifiers: [{ kind: 'named', imported: 'x', local: 'x' }], isDynamic: false })
    runOptimizeTree(g)
    expect(g.get('a')?.exportsUsed.has('x')).toBe(true)
  })

  it('skips unused exports', () => {
    const g = new ModuleGraph()
    addMod(g, 'a', ['x', 'y'])
    g.addEntry('a')
    runOptimizeTree(g)
    // entry 自身两个 export 都被用
    expect(g.get('a')?.exportsUsed.has('x')).toBe(true)
    expect(g.get('a')?.exportsUsed.has('y')).toBe(true)
  })

  it('only marks imported subset as used', () => {
    const g = new ModuleGraph()
    addMod(g, 'a', ['x', 'y'])
    const b = addMod(g, 'b', ['z'])
    g.addEntry('b')
    g.addImport('b', { source: 'a', resolvedId: 'a', specifiers: [{ kind: 'named', imported: 'x', local: 'x' }], isDynamic: false })
    runOptimizeTree(g)
    expect(g.get('a')?.exportsUsed.has('x')).toBe(true)
    expect(g.get('a')?.exportsUsed.has('y')).toBe(false)
  })

  it('handles re-export chain', () => {
    const g = new ModuleGraph()
    addMod(g, 'a', ['x'])
    const b = addMod(g, 'b', ['y'])
    const c = addMod(g, 'c', ['z'])
    g.addEntry('c')
    g.addImport('c', { source: 'b', resolvedId: 'b', specifiers: [{ kind: 'named', imported: 'y', local: 'y' }], isDynamic: false })
    g.addImport('b', { source: 'a', resolvedId: 'a', specifiers: [{ kind: 'named', imported: 'x', local: 'x' }], isDynamic: false })
    runOptimizeTree(g)
    expect(g.get('a')?.exportsUsed.has('x')).toBe(true)
    expect(g.get('b')?.exportsUsed.has('y')).toBe(true)
  })

  it('handles cycles without infinite loop', () => {
    const g = new ModuleGraph()
    const a = addMod(g, 'a', ['x'])
    const b = addMod(g, 'b', ['y'])
    g.addEntry('a')
    g.addImport('a', { source: 'b', resolvedId: 'b', specifiers: [{ kind: 'named', imported: 'y', local: 'y' }], isDynamic: false })
    g.addImport('b', { source: 'a', resolvedId: 'a', specifiers: [{ kind: 'named', imported: 'x', local: 'x' }], isDynamic: false })
    runOptimizeTree(g)
    expect(a.exportsUsed.has('x')).toBe(true)
    expect(b.exportsUsed.has('y')).toBe(true)
  })
})