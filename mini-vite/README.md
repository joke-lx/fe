# mini-Vite

A minimal build tool inspired by Vite 8 and Rspack 2, for learning bundler internals.

## Status

✅ 55 unit tests passing (core / plugin / build / dev)
✅ e2e verify (build + tree-shake + dev + CSS) passing

## Quick Start

```bash
pnpm install
pnpm test         # run all unit tests
pnpm verify       # run e2e demo verification
pnpm --filter @mini-vite/demo build   # build the demo
pnpm --filter @mini-vite/demo dev     # start dev server on :5173
```

## Architecture

- `@mini-vite/core` — Core types, config resolution, Environment base class
- `@mini-vite/plugin` — **Shared** `EnvironmentPluginContainer` (used by both dev and build)
- `@mini-vite/build` — 9-pass build pipeline (Rollup-inspired)
- `@mini-vite/dev` — Dev server with middleware chain + soft/hard HMR invalidation
- `@mini-vite/demo` — 10-module sample app (button, modal, list, nested, CSS)

## Learning Outcomes

Reading this code you will see:

1. **Plugin container sharing** — same `EnvironmentPluginContainer` runs in dev and build via `ContainerAdapter`
2. **9-pass build pipeline** — module graph → chunk graph → tree-shake → ids → codegen → hash → assets
3. **Hand-written import parser** — no swc/rollup dependency; understand `import` syntax deeply
4. **ETag 304 in dev** — `cachedTransformMiddleware` short-circuits unchanged modules
5. **Tree-shaking** — back-propagate `exportsUsed` from entry to mark dead code
6. **Soft/Hard invalidation** — Vite-style HMR graph traversal

## License

MIT