export function errorMiddleware() {
  return function (err: any, _req: any, res: any, _next: any) {
    res.statusCode = 500
    res.setHeader('Content-Type', 'text/html')
    res.end(`<pre style="color:red">${err?.message ?? String(err)}</pre>`)
  }
}