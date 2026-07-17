import { createHash } from 'node:crypto'
import type { ChunkGraph } from '../chunks.js'

export function runCreateHash(chunks: ChunkGraph, code: Map<string, string>): void {
  for (const chunk of chunks.chunks) {
    const c = code.get(chunk.id) ?? ''
    chunk.hash = createHash('sha256').update(c).digest('hex').slice(0, 8)
  }
}