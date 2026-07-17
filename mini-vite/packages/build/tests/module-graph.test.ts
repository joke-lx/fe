import { describe, it, expect } from 'vitest'
import { ModuleGraph, type Module } from '../src/module-graph.js'

function mk(id: string, code = ''): Module {
  return { id, path: `/${id}`, code, imports: [], exportsUsed: new Set() }
}

describe('ModuleGraph', () => {
  it('adds and retrieves modules', () => {
    const g = new ModuleGraph()
    g.add(mk('a'))
    expect(g.get('a')?.id).toBe('a')
  })

  it('records import edges bidirectionally', () => {
    const g = new ModuleGraph()
    const a = mk('a')
    const b = mk('b')
    g.add(a); g.add(b)
    g.addImport('a', { source: 'b', resolvedId: 'b', specifiers: [], isDynamic: false })
    expect(g.get('a')?.imports[0].resolvedId).toBe('b')
    expect(g.get('b')?.importers.has('a')).toBe(true)
  })

  it('returns all entry modules', () => {
    const g = new ModuleGraph()
    g.add(mk('a')); g.add(mk('b'))
    g.addEntry('a')
    g.addEntry('b')
    expect(g.entries.map((m) => m.id).sort()).toEqual(['a', 'b'])
  })
})