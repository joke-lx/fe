import { runPipeline } from '@mini-vite/build'
import { resolve } from 'node:path'

runPipeline({
  root: resolve(import.meta.dirname, '..'),
  entry: 'src/main.ts',
  outDir: resolve(import.meta.dirname, '../dist'),
  splitChunks: { minSize: 0, cacheGroups: {} },
}).then(() => {
  console.log('[demo] build complete → dist/')
})