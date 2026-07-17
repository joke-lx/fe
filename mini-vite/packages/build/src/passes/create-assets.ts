import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ChunkGraph } from '../chunks.js'

export async function runCreateAssets(
  chunks: ChunkGraph,
  code: Map<string, string>,
  outDir: string,
): Promise<void> {
  await mkdir(outDir, { recursive: true })
  for (const chunk of chunks.chunks) {
    const c = code.get(chunk.id) ?? ''
    const filename = chunk.entryModule
      ? `entry-${chunk.hash}.js`
      : `chunk-${chunk.id}-${chunk.hash}.js`
    await writeFile(join(outDir, filename), c, 'utf-8')
    chunk.filename = filename
  }
}