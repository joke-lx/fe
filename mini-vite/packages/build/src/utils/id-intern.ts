const pool = new Map<string, string>()
let totalCalls = 0

export function intern(s: string): string {
  totalCalls++
  let r = pool.get(s)
  if (r === undefined) {
    r = s
    pool.set(s, s)
  }
  return r
}

export function internStats() {
  return { unique: pool.size, total: totalCalls }
}

export function _resetIntern(): void {
  pool.clear()
  totalCalls = 0
}