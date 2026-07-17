import { writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ChunkGraph } from '../chunks.js'

export async function runProcessAssets(chunks: ChunkGraph, outDir: string): Promise<void> {
  const manifest = {
    chunks: chunks.chunks.map((c) => ({
      id: c.id,
      filename: c.filename,
      hash: c.hash,
      modules: [...c.modules],
      entry: c.entryModule,
    })),
  }
  await writeFile(join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf-8')
}