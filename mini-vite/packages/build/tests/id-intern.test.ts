import { describe, it, expect } from 'vitest'
import { intern, internStats, _resetIntern } from '../src/utils/id-intern.js'

describe('id-intern', () => {
  it('returns the same string for identical inputs', () => {
    _resetIntern()
    const a = intern('foo')
    const b = intern('foo')
    expect(a).toBe(b)
  })

  it('returns different strings for different inputs', () => {
    _resetIntern()
    const a = intern('foo')
    const b = intern('bar')
    expect(a).not.toBe(b)
  })

  it('tracks unique count', () => {
    _resetIntern()
    intern('a'); intern('b'); intern('a')
    const s = internStats()
    expect(s.unique).toBe(2)
    expect(s.total).toBe(3)
  })
})