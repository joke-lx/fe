# mini-Vite

A minimal build tool inspired by Vite and Rspack, for learning bundler internals.

## Packages

- `@mini-vite/core` - Core types & config
- `@mini-vite/plugin` - Shared plugin container (used by dev + build)
- `@mini-vite/build` - 9-pass build pipeline
- `@mini-vite/dev` - Dev server with middleware chain + HMR
- `@mini-vite/demo` - 10-module sample app

## Quick Start

```bash
pnpm install
pnpm build
pnpm dev
```