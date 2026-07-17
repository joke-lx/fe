import { resolve } from 'node:path'
import { EnvironmentPluginContainer } from '@mini-vite/plugin'
import { ModuleGraph } from './module-graph.js'
import { cssPlugin } from './css/css-plugin.js'
import { runBuildModuleGraph } from './passes/build-module-graph.js'
import { runBuildChunkGraph } from './passes/build-chunk-graph.js'
import { runOptimizeTree } from './passes/optimize-tree.js'
import { runModuleIds } from './passes/module-ids.js'
import { runChunkIds } from './passes/chunk-ids.js'
import { runCodeGeneration } from './passes/code-generation.js'
import { runCreateHash } from './passes/create-hash.js'
import { runCreateAssets } from './passes/create-assets.js'
import { runProcessAssets } from './passes/process-assets.js'
import { readFile } from 'node:fs/promises'

export interface PipelineOptions {
  root: string
  entry: string | string[]
  outDir: string
  splitChunks: { minSize: number; cacheGroups: Record<string, any> }
}

export async function runPipeline(opts: PipelineOptions): Promise<void> {
  const entries = Array.isArray(opts.entry) ? opts.entry : [opts.entry]
  const container = new EnvironmentPluginContainer(
    { name: 'client', mode: 'build' } as any,
    [cssPlugin()],
  )

  const graph = new ModuleGraph()
  for (const entry of entries) {
    await runBuildModuleGraph(
      graph,
      container,
      resolve(opts.root, entry),
      (p: string) => readFile(p, 'utf-8'),
      (id, importer) => {
        const base = importer
          ? importer.replace(/\\/g, '/').split('/').slice(0, -1).join('/')
          : opts.root.replace(/\\/g, '/')
        let abs = resolve(base, id).replace(/\\/g, '/')
        // Strip virtual extension and use .ts on disk
        if (abs.endsWith('.js')) abs = abs.slice(0, -3) + '.ts'
        if (abs.endsWith('.css.js')) abs = abs.slice(0, -8) + '.css'
        return abs
      },
    )
  }

  runOptimizeTree(graph)
  const chunks = runBuildChunkGraph(graph, opts.splitChunks)
  runModuleIds(graph)
  runChunkIds(chunks)
  const code = await runCodeGeneration(graph, chunks, container)
  runCreateHash(chunks, code)
  await runCreateAssets(chunks, code, opts.outDir)
  await runProcessAssets(chunks, opts.outDir)
}