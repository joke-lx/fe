import { EnvironmentPluginContainer, parseImports } from '@mini-vite/plugin'
import type { Module, ModuleGraph } from '../module-graph.js'

export type ReadFile = (path: string) => Promise<string>
export type ResolvePath = (id: string, importer?: string) => string

export async function runBuildModuleGraph(
  graph: ModuleGraph,
  container: EnvironmentPluginContainer,
  entry: string,
  readFile: ReadFile,
  resolvePath: ResolvePath,
): Promise<void> {
  const visited = new Set<string>()

  async function walk(path: string) {
    if (visited.has(path)) return
    visited.add(path)

    const code = await readFile(path)

    // Plugin load hook (e.g. css-as-js)
    let loaded = await container.load(path)
    const finalCode = loaded?.code ?? code

    // If a stub was pre-created (to capture importer link), carry its
    // importers set forward into the real module.
    const existing = graph.get(path)
    const importers = existing?.importers ?? new Set<string>()
    const imports = existing?.imports ?? []

    const mod: Module = {
      id: path,
      path,
      code: finalCode,
      imports,
      importers,
      exportsUsed: new Set(),
    }
    graph.add(mod)

    // Parse imports → recurse
    const descriptors = parseImports(finalCode)
    for (const desc of descriptors) {
      const resolved = resolvePath(desc.source, path)
      // Record the import edge (addImport needs the target to already exist;
      // pre-create a stub so the importer link is recorded).
      if (!graph.has(resolved)) {
        graph.add({
          id: resolved,
          path: resolved,
          code: '',
          imports: [],
          importers: new Set(),
          exportsUsed: new Set(),
        })
      }
      graph.addImport(path, {
        source: desc.source,
        resolvedId: resolved,
        specifiers: desc.specifiers,
        isDynamic: desc.isDynamic,
      })
      await walk(resolved)
    }
  }

  await walk(entry)
  graph.addEntry(entry)
}