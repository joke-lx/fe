import { describe, it, expect } from 'vitest'
import { ModuleGraph } from '../src/module-graph.js'
import { EnvironmentPluginContainer } from '@mini-vite/plugin'
import { runBuildModuleGraph } from '../src/passes/build-module-graph.js'

const files: Record<string, string> = {
  '/entry.ts': `import { foo } from './a.ts'\nconsole.log(foo)`,
  '/a.ts': `import { bar } from './b.ts'\nexport const foo = bar + 1`,
  '/b.ts': `export const bar = 42`,
}

async function readFile(p: string) {
  if (!(p in files)) throw new Error(`ENOENT: ${p}`)
  return files[p]
}

function resolvePath(id: string, importer?: string) {
  if (id.startsWith('./')) {
    const base = importer ? importer.split('/').slice(0, -1).join('/') : ''
    let resolved = (base ? base + '/' : '') + id.slice(2)
    // tests use absolute roots; normalize by prepending / if relative
    if (!resolved.startsWith('/') && !resolved.startsWith('.')) resolved = '/' + resolved
    return resolved
  }
  return id
}

describe('BuildModuleGraph', () => {
  it('walks entry → all transitive modules', async () => {
    const g = new ModuleGraph()
    const container = new EnvironmentPluginContainer(
      { name: 'client', mode: 'build' } as any,
      [],
    )
    await runBuildModuleGraph(g, container, '/entry.ts', readFile as any, resolvePath as any)
    expect(g.size).toBe(3)
    expect(g.has('/a.ts')).toBe(true)
    expect(g.has('/b.ts')).toBe(true)
  })

  it('records bidirectional importers', async () => {
    const g = new ModuleGraph()
    const container = new EnvironmentPluginContainer(
      { name: 'client', mode: 'build' } as any,
      [],
    )
    await runBuildModuleGraph(g, container, '/entry.ts', readFile as any, resolvePath as any)
    expect(g.get('/a.ts')?.importers.has('/entry.ts')).toBe(true)
    expect(g.get('/b.ts')?.importers.has('/a.ts')).toBe(true)
  })

  it('marks entry correctly', async () => {
    const g = new ModuleGraph()
    const container = new EnvironmentPluginContainer(
      { name: 'client', mode: 'build' } as any,
      [],
    )
    await runBuildModuleGraph(g, container, '/entry.ts', readFile as any, resolvePath as any)
    expect(g.get('/entry.ts')?.isEntry).toBe(true)
  })

  it('cycles do not cause infinite loops', async () => {
    const cycleFiles: Record<string, string> = {
      '/entry.ts': `import './a.ts'`,
      '/a.ts': `import './b.ts'\nexport const x = 1`,
      '/b.ts': `import './a.ts'\nexport const y = 2`,
    }
    const g = new ModuleGraph()
    const container = new EnvironmentPluginContainer(
      { name: 'client', mode: 'build' } as any,
      [],
    )
    await runBuildModuleGraph(
      g,
      container,
      '/entry.ts',
      async (p) => cycleFiles[p],
      resolvePath,
    )
    expect(g.size).toBe(3)
  })
})