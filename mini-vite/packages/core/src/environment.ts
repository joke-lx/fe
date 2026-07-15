import type { EnvironmentMode, ResolvedEnvironmentOptions } from './types.js'

export abstract class Environment {
  abstract readonly name: string
  abstract readonly mode: EnvironmentMode
  abstract readonly config: ResolvedEnvironmentOptions
}