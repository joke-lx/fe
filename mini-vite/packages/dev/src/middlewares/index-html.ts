export function indexHtmlMiddleware(_root: string) {
  return async function (_req: any, res: any, next: any) {
    if (_req.url !== '/' && !_req.url?.endsWith('.html')) return next()
    res.setHeader('Content-Type', 'text/html')
    res.end(`<!DOCTYPE html><html><body><script type="module" src="/src/main.ts"></script></body></html>`)
  }
}