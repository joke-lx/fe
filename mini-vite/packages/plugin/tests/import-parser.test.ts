import { describe, it, expect } from 'vitest'
import { parseImports } from '../src/utils/import-parser.js'

describe('parseImports', () => {
  it('parses default import', () => {
    const r = parseImports("import x from 'y'")
    expect(r).toHaveLength(1)
    expect(r[0].source).toBe('y')
    expect(r[0].specifiers).toEqual([{ kind: 'default', local: 'x' }])
    expect(r[0].isDynamic).toBe(false)
  })

  it('parses named imports', () => {
    const r = parseImports("import { a, b as c } from 'y'")
    expect(r[0].specifiers).toEqual([
      { kind: 'named', imported: 'a', local: 'a' },
      { kind: 'named', imported: 'b', local: 'c' },
    ])
  })

  it('parses namespace import', () => {
    const r = parseImports("import * as x from 'y'")
    expect(r[0].specifiers).toEqual([{ kind: 'namespace', local: 'x' }])
  })

  it('parses side-effect import', () => {
    const r = parseImports("import 'y'")
    expect(r[0].specifiers).toEqual([])
  })

  it('parses dynamic import', () => {
    const r = parseImports("const x = import('y')")
    expect(r).toHaveLength(1)
    expect(r[0].source).toBe('y')
    expect(r[0].isDynamic).toBe(true)
  })

  it('handles multi-line import with comments', () => {
    const code = '// top comment\nimport {\n  a, // inline comment\n  b,\n} from \'y\'\n'
    const r = parseImports(code)
    expect(r).toHaveLength(1)
    expect(r[0].source).toBe('y')
    expect(r[0].specifiers).toHaveLength(2)
  })

  it('throws on unclosed string', () => {
    expect(() => parseImports("import x from 'y")).toThrow(/unterminated/i)
  })

  it('throws on unsupported require()', () => {
    expect(() => parseImports("const x = require('y')")).toThrow(/CommonJS.*not supported/i)
  })

  it('ignores require() mentioned in line comments', () => {
    expect(() => parseImports("// require('foo')")).not.toThrow()
  })

  it('ignores apostrophes inside strings when checking quote balance', () => {
    expect(() => parseImports('const x = "it\'s a test";')).not.toThrow()
  })
})