import type { Plugin } from '@mini-vite/plugin'
import { wrapCssAsJs } from './css-as-js.js'

export function cssPlugin(): Plugin {
  return {
    name: 'mini-vite:css',
    enforce: 'pre',

    async resolveId(id, importer) {
      if (!id.endsWith('.css')) return null
      const base = importer ? importer.split('/').slice(0, -1).join('/') : ''
      const resolved = base ? `${base}/${id}` : id
      return { id: resolved, external: false }
    },

    async load(id) {
      if (!id.endsWith('.css')) return null
      // dev 时由 adapter 注入真实 fs；build 时由 create-assets pass 调 fs
      return null
    },

    async transform(code, id) {
      if (!id.endsWith('.css')) return null
      return {
        code: wrapCssAsJs(code),
        meta: { 'mini-vite:css': { code } },
      }
    },
  }
}