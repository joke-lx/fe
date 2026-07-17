export type Command = 'dev' | 'build'

export type EnvironmentMode = 'dev' | 'build'

export interface InlineConfig {
  root?: string
  base?: string
  build?: BuildOptions
  dev?: DevOptions
  plugins?: any[] // 真实 Plugin 类型由 plugin 包定义；这里先 any 避免循环依赖
  environments?: Record<string, EnvironmentOptions>
}

export interface ResolvedConfig {
  root: string
  base: string
  command: Command
  build: ResolvedBuildOptions
  environments: Record<string, ResolvedEnvironmentOptions>
}

export interface BuildOptions {
  outDir?: string
  target?: string
  minify?: boolean
  splitChunks?: SplitChunksOptions
  rollupOptions?: {
    input?: string | string[] | Record<string, string>
    external?: string[]
  }
}

export interface ResolvedBuildOptions extends Required<Omit<BuildOptions, 'splitChunks' | 'rollupOptions'>> {
  splitChunks: ResolvedSplitChunksOptions
  rollupOptions: NonNullable<BuildOptions['rollupOptions']>
}

export interface SplitChunksOptions {
  minSize?: number
  cacheGroups?: Record<string, { test?: RegExp; minSize?: number }>
}

export interface ResolvedSplitChunksOptions {
  minSize: number
  cacheGroups: Record<string, { test?: RegExp; minSize?: number }>
}

export interface DevOptions {
  port?: number
  strictPort?: boolean
}

export interface EnvironmentOptions {
  build?: BuildOptions
}

export interface ResolvedEnvironmentOptions {
  build: ResolvedBuildOptions
}

export interface TransformResult {
  code: string
  map?: any
  meta?: Record<string, any>
  etag?: string
}

export interface ModuleInfo {
  id: string
  meta: Record<string, any>
}