export class PluginError extends Error {
  constructor(
    public pluginName: string,
    public hook: string,
    public id: string,
    originalError: Error,
  ) {
    super(`[${pluginName}] ${hook} failed for ${id}: ${originalError.message}`)
    this.name = 'PluginError'
    if (originalError.stack) this.stack = originalError.stack
  }
}