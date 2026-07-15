import type { TransformResult } from '@mini-vite/core'

export interface ResolveIdOptions {
  skip?: Set<Plugin>
  ssr?: boolean
}

export type ResolveIdResult = string | { id: string; external?: boolean } | null | undefined

export interface LoadResult {
  code: string
  map?: any
  meta?: Record<string, any>
}

export interface TransformOptions {
  ssr?: boolean
}

export interface PartialResolvedId {
  id: string
  pluginName?: string
}

export interface PluginContext {
  environment: { name: string; mode: string }
}

export interface ResolveIdContext extends PluginContext {}

export interface LoadContext extends PluginContext {
  id: string
}

export interface TransformContext extends PluginContext {
  id: string
  code: string
}

export interface Plugin {
  name: string
  enforce?: 'pre' | 'post'

  resolveId?(
    this: ResolveIdContext,
    id: string,
    importer?: string,
    options?: ResolveIdOptions,
  ): ResolveIdResult | Promise<ResolveIdResult>

  load?(this: LoadContext, id: string): LoadResult | null | Promise<LoadResult | null>

  transform?(
    this: TransformContext,
    code: string,
    id: string,
    options?: TransformOptions,
  ): TransformResult | null | Promise<TransformResult | null>

  buildEnd?(this: PluginContext, err?: Error): void | Promise<void>
}