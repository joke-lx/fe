import { describe, it, expect, vi } from 'vitest'
import { EnvironmentPluginContainer } from '../src/container.js'
import { PluginError } from '../src/errors.js'
import type { Plugin } from '../src/types.js'

const fakeEnv = { name: 'test', mode: 'build' } as any

function mkPlugin(p: Partial<Plugin> & { name: string }): Plugin {
  return p as Plugin
}

describe('EnvironmentPluginContainer.resolveId', () => {
  it('returns first non-null from sorted plugins', async () => {
    const p1: Plugin = mkPlugin({ name: 'p1', resolveId: () => 'from-p1' as any })
    const p2: Plugin = mkPlugin({ name: 'p2', resolveId: () => 'from-p2' as any })
    const c = new EnvironmentPluginContainer(fakeEnv, [p2, p1])
    const r = await c.resolveId('foo')
    expect(r?.id).toBe('from-p2') // 字典序 p2 在前
  })

  it('skips plugins without resolveId', async () => {
    const p1: Plugin = mkPlugin({ name: 'a-only-transform', transform: (c) => c })
    const p2: Plugin = mkPlugin({ name: 'z-resolve', resolveId: () => 'resolved' as any })
    const c = new EnvironmentPluginContainer(fakeEnv, [p1, p2])
    const r = await c.resolveId('foo')
    expect(r?.id).toBe('resolved')
  })

  it('respects enforce: pre', async () => {
    const pre: Plugin = mkPlugin({ name: 'zzz', enforce: 'pre', resolveId: () => 'pre' as any })
    const normal: Plugin = mkPlugin({ name: 'aaa', resolveId: () => 'normal' as any })
    const c = new EnvironmentPluginContainer(fakeEnv, [normal, pre])
    const r = await c.resolveId('foo')
    expect(r?.id).toBe('pre')
  })

  it('returns null when no plugin matches', async () => {
    const c = new EnvironmentPluginContainer(fakeEnv, [])
    const r = await c.resolveId('foo')
    expect(r).toBeNull()
  })

  it('wraps plugin error in PluginError', async () => {
    const p: Plugin = mkPlugin({
      name: 'bad',
      resolveId: () => { throw new Error('boom') },
    })
    const c = new EnvironmentPluginContainer(fakeEnv, [p])
    await expect(c.resolveId('foo')).rejects.toThrow(PluginError)
  })

  it('tracks in-flight hooks via _processesing', async () => {
    let resolveIt!: () => void
    const p: Plugin = mkPlugin({
      name: 'slow',
      resolveId: () => new Promise<string>((r) => { resolveIt = () => r('ok') }) as any,
    })
    const c = new EnvironmentPluginContainer(fakeEnv, [p])
    const pending = c.resolveId('foo')
    expect((c as any)._processesing.size).toBe(1)
    resolveIt()
    await pending
    expect((c as any)._processesing.size).toBe(0)
  })

  it('waitForCompletion awaits in-flight hooks', async () => {
    let resolveIt!: () => void
    const p: Plugin = mkPlugin({
      name: 'slow',
      resolveId: () => new Promise<string>((r) => { resolveIt = () => r('ok') }) as any,
    })
    const c = new EnvironmentPluginContainer(fakeEnv, [p])
    const pending = c.resolveId('foo')
    let done = false
    c.waitForCompletion().then(() => { done = true })
    resolveIt()
    await pending
    await c.waitForCompletion()
    expect(done).toBe(true)
  })

  it('same plugin in dev and build behaves identically', async () => {
    const calls: string[] = []
    const p: Plugin = mkPlugin({
      name: 'tracker',
      resolveId: (id) => { calls.push(id); return null },
    })
    const c1 = new EnvironmentPluginContainer({ ...fakeEnv, mode: 'dev' } as any, [p])
    const c2 = new EnvironmentPluginContainer({ ...fakeEnv, mode: 'build' } as any, [p])
    await c1.resolveId('x')
    await c2.resolveId('y')
    expect(calls).toEqual(['x', 'y'])
  })
})