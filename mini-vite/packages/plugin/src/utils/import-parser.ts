export interface ImportSpecifier {
  kind: 'default' | 'named' | 'namespace'
  imported?: string
  local: string
}

export interface ImportDescriptor {
  source: string
  specifiers: ImportSpecifier[]
  start: number
  end: number
  isDynamic: boolean
}

export class ImportParseError extends Error {
  constructor(message: string, public pos: number) {
    super(`Import parse error at ${pos}: ${message}`)
    this.name = 'ImportParseError'
  }
}

const STATIC_IMPORT_RE =
  /import\s+(?:([\s\S]+?)\s+from\s+)?(['"])([^'"]+)\2/g

const DYNAMIC_IMPORT_RE = /\bimport\s*\(\s*(['"])([^'"]+)\1\s*\)/g

function stripComments(code: string): string {
  let result = ''
  let quote: "'" | '"' | null = null
  let escaped = false

  for (let i = 0; i < code.length; i++) {
    const ch = code[i]
    const next = code[i + 1]

    if (quote) {
      result += ch
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === quote) quote = null
      continue
    }

    if (ch === "'" || ch === '"') {
      quote = ch
      result += ch
    } else if (ch === '/' && next === '/') {
      result += '  '
      i += 2
      while (i < code.length && code[i] !== '\n') {
        result += ' '
        i++
      }
      i--
    } else if (ch === '/' && next === '*') {
      result += '  '
      i += 2
      while (i < code.length && !(code[i] === '*' && code[i + 1] === '/')) {
        result += code[i] === '\n' || code[i] === '\r' ? code[i] : ' '
        i++
      }
      if (i < code.length) {
        result += '  '
        i++
      }
    } else {
      result += ch
    }
  }

  return result
}

function countQuoteDelimiters(code: string, target: "'" | '"'): number {
  let count = 0
  let quote: "'" | '"' | null = null
  let escaped = false

  for (const ch of code) {
    if (quote) {
      if (escaped) escaped = false
      else if (ch === '\\') escaped = true
      else if (ch === quote) {
        if (quote === target) count++
        quote = null
      }
    } else if (ch === "'" || ch === '"') {
      quote = ch
      if (ch === target) count++
    }
  }

  return count
}

function parseSpecifierList(spec: string, basePos: number): ImportSpecifier[] {
  spec = spec.trim()
  if (spec === '') return []
  if (spec.startsWith('*')) {
    const m = spec.match(/^\*\s*as\s+(\w+)$/)
    if (!m) throw new ImportParseError(`Bad namespace import: ${spec}`, basePos)
    return [{ kind: 'namespace', local: m[1] }]
  }
  if (spec.startsWith('{')) {
    const inner = spec.slice(1, -1).trim()
    if (inner === '') return []
    // Strip // line comments inside the named-import block (the brief's
    // "multi-line import with comments" test relies on this).
    const cleaned = inner.replace(/\/\/[^\n]*/g, '')
    return cleaned.split(',').map((part) => {
      const p = part.trim()
      if (p === '') return null as unknown as ImportSpecifier
      const m = p.match(/^(\w+)(?:\s+as\s+(\w+))?$/)
      if (!m) throw new ImportParseError(`Bad named import: ${p}`, basePos)
      return { kind: 'named' as const, imported: m[1], local: m[2] ?? m[1] }
    }).filter((x): x is ImportSpecifier => x !== null)
  }
  // default + maybe named
  const m = spec.match(/^(\w+)(?:\s*,\s*(\{[\s\S]+\}))?$/)
  if (!m) throw new ImportParseError(`Bad import specifier: ${spec}`, basePos)
  const result: ImportSpecifier[] = [{ kind: 'default' as const, local: m[1] }]
  if (m[2]) result.push(...parseSpecifierList(m[2], basePos))
  return result
}

export function parseImports(code: string): ImportDescriptor[] {
  const result: ImportDescriptor[] = []

  // Pre-check for CommonJS require (ignore comments)
  const codeWithoutComments = stripComments(code)
  const requireRe = /\brequire\s*\(/
  if (requireRe.test(codeWithoutComments)) {
    throw new ImportParseError(`CommonJS require() is not supported`, 0)
  }

  for (const m of code.matchAll(STATIC_IMPORT_RE)) {
    const [full, specPart, , source] = m
    const start = m.index!
    const end = start + full.length
    let specifiers: ImportSpecifier[] = []
    if (specPart) {
      specifiers = parseSpecifierList(specPart, start)
    }
    result.push({ source, specifiers, start, end, isDynamic: false })
  }

  for (const m of code.matchAll(DYNAMIC_IMPORT_RE)) {
    const [full, , source] = m
    const start = m.index!
    const end = start + full.length
    result.push({ source, specifiers: [], start, end, isDynamic: true })
  }

  // String sanity: count quotes to catch unterminated
  const singleCount = countQuoteDelimiters(codeWithoutComments, "'")
  const doubleCount = countQuoteDelimiters(codeWithoutComments, '"')
  if (singleCount % 2 !== 0 || doubleCount % 2 !== 0) {
    throw new ImportParseError('unterminated string literal', 0)
  }

  return result.sort((a, b) => a.start - b.start)
}