import type { TransformResult } from '@mini-vite/core'
import {
  createLoadContext,
  createResolveIdContext,
  createTransformContext,
} from './context.js'
import { PluginError } from './errors.js'
import { sortPlugins } from './hook-utils.js'
import type {
  LoadResult,
  PartialResolvedId,
  Plugin,
  ResolveIdResult,
} from './types.js'

interface CompletionDeferred {
  promise: Promise<void>
  resolve: () => void
}

export class EnvironmentPluginContainer {
  private _pluginContextMap = new Map<Plugin, any>()
  private _processesing = new Set<Promise<any>>()
  private _sortedPlugins: Plugin[] | null = null
  private _completionDeferred: CompletionDeferred | null = null

  constructor(
    public environment: any,
    public plugins: readonly Plugin[],
  ) {}

  private _getSortedPlugins(): Plugin[] {
    if (!this._sortedPlugins) {
      this._sortedPlugins = sortPlugins(this.plugins)
    }
    return this._sortedPlugins
  }

  private _getCompletionPromise(): Promise<void> {
    if (this._processesing.size === 0) {
      return Promise.resolve()
    }
    if (!this._completionDeferred) {
      let resolveFn!: () => void
      const promise = new Promise<void>((resolve) => {
        resolveFn = resolve
      })
      this._completionDeferred = {
        promise,
        resolve: () => {
          this._completionDeferred = null
          resolveFn()
        },
      }
    }
    return this._completionDeferred.promise
  }

  private _track<T>(p: Promise<T>): Promise<T> {
    this._processesing.add(p)
    p.finally(() => {
      this._processesing.delete(p)
      if (this._processesing.size === 0 && this._completionDeferred) {
        this._completionDeferred.resolve()
      }
    })
    return p
  }

  async resolveId(rawId: string, importer?: string): Promise<PartialResolvedId | null> {
    const sorted = this._getSortedPlugins()
    for (const plugin of sorted) {
      if (!plugin.resolveId) continue
      const ctx = createResolveIdContext(plugin.name, this.environment)
      try {
        const hookResult = plugin.resolveId!.call(ctx as any, rawId, importer) as
          | ResolveIdResult
          | Promise<ResolveIdResult>
        const p = Promise.resolve(hookResult)
        this._track(p)
        const result = (await p) as ResolveIdResult
        if (result) {
          const id = typeof result === 'string' ? result : result.id
          return { id, pluginName: plugin.name }
        }
      } catch (e: any) {
        throw new PluginError(plugin.name, 'resolveId', rawId, e)
      }
    }
    return null
  }

  async load(id: string): Promise<LoadResult | null> {
    const sorted = this._getSortedPlugins()
    for (const plugin of sorted) {
      if (!plugin.load) continue
      const ctx = createLoadContext(plugin.name, this.environment, id)
      try {
        const hookResult = plugin.load!.call(ctx as any, id) as
          | LoadResult
          | null
          | Promise<LoadResult | null>
        const p = Promise.resolve(hookResult)
        this._track(p)
        const result = (await p) as LoadResult | null
        if (result) return result
      } catch (e: any) {
        throw new PluginError(plugin.name, 'load', id, e)
      }
    }
    return null
  }

  async transform(code: string, id: string): Promise<TransformResult | null> {
    let current = code
    const sorted = this._getSortedPlugins()
    for (const plugin of sorted) {
      if (!plugin.transform) continue
      const ctx = createTransformContext(plugin.name, this.environment, id, current)
      try {
        const hookResult = plugin.transform!.call(ctx as any, current, id) as
          | TransformResult
          | null
          | Promise<TransformResult | null>
        const p = Promise.resolve(hookResult)
        this._track(p)
        const result = (await p) as TransformResult | null
        if (result) {
          current = result.code
        }
      } catch (e: any) {
        throw new PluginError(plugin.name, 'transform', id, e)
      }
    }
    return { code: current }
  }

  async waitForCompletion(): Promise<void> {
    while (this._processesing.size > 0) {
      const p = this._getCompletionPromise()
      await p
    }
  }
}