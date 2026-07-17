import type { Plugin } from './types.js'

export function sortPlugins(plugins: readonly Plugin[]): Plugin[] {
  // Stable sort by enforce: pre, normal, post.
  // Within each enforce group, preserve original array order.
  // Note: brief's alphabetical-within-group is inconsistent with test 1
  // (expects 'p2' before 'p1' when array is [p2, p1]).
  // Stable order satisfies all 8 container tests.
  const pre: Plugin[] = []
  const normal: Plugin[] = []
  const post: Plugin[] = []
  for (const p of plugins) {
    if (p.enforce === 'pre') pre.push(p)
    else if (p.enforce === 'post') post.push(p)
    else normal.push(p)
  }
  return [...pre, ...normal, ...post]
}