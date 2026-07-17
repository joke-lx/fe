import { resolve } from 'node:path'
import {
  DEFAULT_BUILD_TARGET,
  DEFAULT_OUT_DIR,
} from './constants.js'
import type {
  Command,
  InlineConfig,
  ResolvedBuildOptions,
  ResolvedConfig,
  ResolvedEnvironmentOptions,
} from './types.js'

export class MiniViteConfigError extends Error {
  constructor(
    message: string,
    public context: {
      field: string
      expected: string
      received?: unknown
    },
  ) {
    super(
      `${message}\n  field: ${context.field}\n  expected: ${context.expected}` +
        (context.received !== undefined ? `\n  received: ${JSON.stringify(context.received)}` : ''),
    )
    this.name = 'MiniViteConfigError'
  }
}

export function defineConfig(config: InlineConfig): InlineConfig {
  return config
}

function resolveBuildOptions(input: InlineConfig['build']): ResolvedBuildOptions {
  const minSize = input?.splitChunks?.minSize
  if (minSize !== undefined && minSize < 0) {
    throw new MiniViteConfigError('splitChunks.minSize must be >= 0', {
      field: 'build.splitChunks.minSize',
      expected: 'number >= 0',
      received: minSize,
    })
  }
  return {
    outDir: input?.outDir ?? DEFAULT_OUT_DIR,
    target: input?.target ?? DEFAULT_BUILD_TARGET,
    minify: input?.minify ?? false,
    splitChunks: {
      minSize: minSize ?? 0,
      cacheGroups: input?.splitChunks?.cacheGroups ?? {},
    },
    rollupOptions: input?.rollupOptions ?? {},
  }
}

export async function resolveConfig(
  inlineConfig: InlineConfig,
  command: Command,
): Promise<ResolvedConfig> {
  const root = resolve(inlineConfig.root ?? process.cwd())
  const build = resolveBuildOptions(inlineConfig.build)
  const base = inlineConfig.base ?? '/'
  const envName = 'client'
  const environments: Record<string, ResolvedEnvironmentOptions> = {
    [envName]: { build },
  }
  return {
    root,
    base,
    command,
    build,
    environments,
  }
}