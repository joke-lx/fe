export class Chunk {
  id = ''
  hash = ''
  filename = ''
  modules = new Set<string>()
  entryModule: string = ''
  asyncChunks = new Set<string>()
  isAsync = false
}

export class ChunkGraph {
  chunks: Chunk[] = []

  addChunk(): Chunk {
    const c = new Chunk()
    this.chunks.push(c)
    return c
  }
}