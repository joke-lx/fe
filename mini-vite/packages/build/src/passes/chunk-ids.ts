import type { ChunkGraph } from '../chunks.js'

export function runChunkIds(cg: ChunkGraph): void {
  cg.chunks.forEach((c, i) => {
    c.id = String(i)
  })
}