export function format(msg: string): string {
  return `[formatted] ${msg}`
}

export function unused(): string {
  // 验证 tree-shaking：不应出现在产物中
  return 'this should be removed'
}