import { describe, it, expect } from 'vitest'
import { defineConfig, resolveConfig } from '../src/config.js'

describe('defineConfig', () => {
  it('returns the config unchanged', () => {
    const cfg = { root: '/foo', build: { outDir: 'dist' } }
    expect(defineConfig(cfg)).toBe(cfg)
  })
})

describe('resolveConfig', () => {
  it('merges defaults', async () => {
    const cfg = await resolveConfig({ root: '/foo' }, 'build')
    expect(cfg.command).toBe('build')
    expect(cfg.build.outDir).toBe('dist')
  })

  it('rejects invalid minSize', async () => {
    await expect(
      resolveConfig({ build: { splitChunks: { minSize: -1 } } }, 'build'),
    ).rejects.toThrow(/minSize/)
  })
})