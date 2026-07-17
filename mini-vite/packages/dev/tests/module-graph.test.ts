import { describe, it, expect } from 'vitest'
import { EnvironmentModuleGraph, EnvironmentModuleNode } from '../src/module-graph.js'

describe('EnvironmentModuleGraph', () => {
  it('adds and indexes modules by url/id/etag/file', () => {
    const g = new EnvironmentModuleGraph()
    const m = new EnvironmentModuleNode('/foo.ts', '/abs/foo.ts', 'client')
    g.set(m)
    expect(g.getByUrl('/foo.ts')).toBe(m)
    expect(g.getById('/abs/foo.ts')).toBe(m)
    expect(g.getByFile('/abs/foo.ts')?.has(m)).toBe(true)
  })

  it('soft invalidation preserves transformResult', () => {
    const g = new EnvironmentModuleGraph()
    const m = new EnvironmentModuleNode('/foo.ts', '/abs/foo.ts', 'client')
    m.transformResult = { code: 'x', etag: 'e1' }
    g.set(m)
    g.softInvalidate(m)
    expect(m.invalidationState).toEqual({ code: 'x', etag: 'e1' })
    expect(m.transformResult).not.toBeNull()
  })

  it('hard invalidation clears transformResult', () => {
    const g = new EnvironmentModuleGraph()
    const m = new EnvironmentModuleNode('/foo.ts', '/abs/foo.ts', 'client')
    m.transformResult = { code: 'x', etag: 'e1' }
    g.set(m)
    g.hardInvalidate(m)
    expect(m.invalidationState).toBe('HARD_INVALIDATED')
    expect(m.transformResult).toBeNull()
  })

  it('invalidate traverses importers', () => {
    const g = new EnvironmentModuleGraph()
    const a = new EnvironmentModuleNode('/a.ts', '/abs/a.ts', 'client')
    const b = new EnvironmentModuleNode('/b.ts', '/abs/b.ts', 'client')
    g.set(a); g.set(b)
    a.importers.add(b)
    g.hardInvalidate(a)
    // b 因为 import a 也应该失效
    expect(b.invalidationState).toBe('HARD_INVALIDATED')
  })

  it('getByEtag works', () => {
    const g = new EnvironmentModuleGraph()
    const m = new EnvironmentModuleNode('/foo.ts', '/abs/foo.ts', 'client')
    m.transformResult = { code: 'x', etag: 'abc' }
    g.set(m)
    expect(g.getByEtag('abc')).toBe(m)
  })

  it('fileToModulesMap supports multiple modules per file', () => {
    const g = new EnvironmentModuleGraph()
    const a = new EnvironmentModuleNode('/a.ts?import', '/abs/a.ts', 'client')
    const b = new EnvironmentModuleNode('/a.ts?raw', '/abs/a.ts', 'client')
    g.set(a); g.set(b)
    expect(g.getByFile('/abs/a.ts')?.size).toBe(2)
  })
})