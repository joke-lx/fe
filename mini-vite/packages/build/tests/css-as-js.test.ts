import { describe, it, expect } from 'vitest'
import { wrapCssAsJs, extractCssFromJs } from '../src/css/css-as-js.js'
import { cssPlugin } from '../src/css/css-plugin.js'

describe('wrapCssAsJs', () => {
  it('wraps CSS as default export', () => {
    const js = wrapCssAsJs('body { color: red; }')
    expect(js).toContain('export default')
    expect(js).toContain('body { color: red; }')
  })

  it('escapes backticks', () => {
    const js = wrapCssAsJs('a::before { content: `hello`; }')
    expect(js).toContain('\\`hello\\`')
  })
})

describe('extractCssFromJs', () => {
  it('extracts CSS from wrapped JS', () => {
    const js = wrapCssAsJs('body { margin: 0; }')
    expect(extractCssFromJs(js)).toBe('body { margin: 0; }')
  })
})

describe('cssPlugin', () => {
  it('resolves .css files', async () => {
    const p = cssPlugin()
    const r = await p.resolveId!('foo.css', '/entry/foo.ts', {})
    expect(r).toEqual({ id: '/entry/foo.css', external: false })
  })

  it('returns null for non-css', async () => {
    const p = cssPlugin()
    const r = await p.resolveId!('foo.ts', '/entry/foo.ts', {})
    expect(r).toBeNull()
  })
})