import { createServer } from '@mini-vite/dev'
import { resolveConfig } from '@mini-vite/core'
import { resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')
const config = await resolveConfig({ root }, 'dev')
const server = await createServer(config)
await server.listen(5173)
console.log('[demo] dev server → http://localhost:5173')