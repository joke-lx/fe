export { defineConfig, resolveConfig, MiniViteConfigError } from './config.js'
export { Environment } from './environment.js'
export { VERSION, DEFAULT_OUT_DIR, DEFAULT_BUILD_TARGET, ROLLUP_HOOKS } from './constants.js'
export type {
  Command,
  EnvironmentMode,
  InlineConfig,
  ResolvedConfig,
  BuildOptions,
  ResolvedBuildOptions,
  SplitChunksOptions,
  ResolvedSplitChunksOptions,
  DevOptions,
  EnvironmentOptions,
  ResolvedEnvironmentOptions,
  TransformResult,
  ModuleInfo,
} from './types.js'