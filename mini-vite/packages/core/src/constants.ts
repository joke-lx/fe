export const VERSION = '0.0.0'

export const DEFAULT_OUT_DIR = 'dist'

export const DEFAULT_BUILD_TARGET = 'es2022'

export const ROLLUP_HOOKS = [
  'options',
  'buildStart',
  'resolveId',
  'load',
  'transform',
  'moduleParsed',
  'buildEnd',
] as const

export const ROLLUP_HOOKS_SLOW = new Set<string>([
  'load',
  'transform',
  'resolveId',
  'moduleParsed',
])