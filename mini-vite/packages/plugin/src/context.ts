import type {
  LoadContext,
  PluginContext,
  ResolveIdContext,
  TransformContext,
} from './types.js'

export function createPluginContext(pluginName: string, env: any): PluginContext {
  return {
    environment: { name: env.name, mode: env.mode },
    // 注：完整的 context 含 meta / debug 等；这里只暴露环境信息
    __pluginName: pluginName,
  } as any
}

export function createResolveIdContext(pluginName: string, env: any): ResolveIdContext {
  return createPluginContext(pluginName, env) as ResolveIdContext
}

export function createLoadContext(pluginName: string, env: any, id: string): LoadContext {
  return { ...createPluginContext(pluginName, env), id } as LoadContext
}

export function createTransformContext(
  pluginName: string,
  env: any,
  id: string,
  code: string,
): TransformContext {
  return { ...createPluginContext(pluginName, env), id, code } as TransformContext
}