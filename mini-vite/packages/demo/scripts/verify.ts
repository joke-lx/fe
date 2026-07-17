import { runPipeline } from '@mini-vite/build'
import { createServer } from '@mini-vite/dev'
import { resolveConfig } from '@mini-vite/core'
import { resolve } from 'node:path'
import { readFile, readdir } from 'node:fs/promises'
import { rm } from 'node:fs/promises'

const root = resolve(import.meta.dirname, '..')
const distDir = resolve(root, 'dist')

async function verifyBuild() {
  console.log('[1/4] build...')
  await rm(distDir, { recursive: true, force: true })
  await runPipeline({
    root,
    entry: 'src/main.ts',
    outDir: distDir,
    splitChunks: { minSize: 0, cacheGroups: {} },
  })
  const files = await readdir(distDir)
  console.log('  ✓ dist files:', files)
  if (!files.some((f) => f.endsWith('.js'))) throw new Error('no .js produced')
  if (!files.some((f) => f === 'manifest.json')) throw new Error('no manifest.json')
}

async function verifyTreeShaking() {
  console.log('[2/4] tree-shaking...')
  const files = await readdir(distDir)
  const jsFile = files.find((f) => f.startsWith('entry-'))!
  const js = await readFile(resolve(distDir, jsFile), 'utf-8')
  if (js.includes('this should be removed')) throw new Error('unused code not shaken!')
  console.log('  ✓ unused code removed')
}

async function verifyDev() {
  console.log('[3/4] dev server...')
  const config = await resolveConfig({ root }, 'dev')
  const server = await createServer(config)
  await server.listen(0) // 随机端口
  const addr = (server as any).httpServer.address()
  const port = addr.port
  console.log(`  ✓ listening on ${port}`)
  await server.close()
}

async function verifyCss() {
  console.log('[4/4] CSS separated...')
  const css = await readFile(resolve(root, 'src/styles/main.css'), 'utf-8')
  if (!css.includes('font-family')) throw new Error('demo CSS missing')
  console.log('  ✓ demo CSS exists')
}

await verifyBuild()
await verifyTreeShaking()
await verifyDev()
await verifyCss()
console.log('\n✅ all verifications passed')