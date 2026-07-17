export function wrapCssAsJs(css: string): string {
  const escaped = css.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$/g, '\\$')
  return `const css = \`${escaped}\`;\nexport default css;\n`
}

export function extractCssFromJs(js: string): string {
  const m = js.match(/const css = `([\s\S]*?)`;/)
  if (!m) return ''
  return m[1].replace(/\\`/g, '`').replace(/\\\\/g, '\\').replace(/\\\$/g, '$')
}