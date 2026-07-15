# mini-Vite 设计文档

> **日期**：2026-07-15
> **状态**：待用户审阅
> **目标**：仿照 Vite/Rspack 写一个最小构建工具，作为学习编译流水线 + plugin 容器架构的练习项目

---

## 1. 目标与背景

### 1.1 学习目标

通过从零实现一个 mini-Vite，深入理解：

1. **Plugin 容器共享**——dev 和 build 共用同一份 plugin 契约（受 Vite `EnvironmentPluginContainer` 启发）
2. **编译流水线**——9-pass 的 build 流水线（受 Rspack `run_passes.rs` 启发，但只取核心 pass）
3. **依赖图 + tree-shaking**——手写 ESM import 解析器，从依赖图反向标记 live exports
4. **dev server 中间件链**——connect 中间件 + ETag 304 + 按需 transform
5. **HMR 软/硬失效**——Vite `EnvironmentModuleNode.invalidationState` 的设计

### 1.2 实验对象

- 借鉴 Vite 8.1.4 的设计（已读完整源码并生成 `_read/vite/` 中文技术文档）
- 借鉴 Rspack 2.1.3 的 Rust 编译流水线设计（已读完整源码并生成 `_read/rspack/` 中文技术文档）

### 1.3 非目标（YAGNI）

- ❌ 不追求性能
- ❌ 不追求生产可用性
- ❌ 不追求跨浏览器兼容
- ❌ 不追求完整 webpack API 兼容
- ❌ 不引入 swc/terser/rollup 等第三方打包器（**手写 import 解析器**强化学习价值）

---

## 2. 架构总览

### 2.1 顶层 monorepo 结构

```
mini-vite/
├── packages/
│   ├── core/          # Layer 1：核心类型与配置（~300 行）
│   ├── plugin/        # Layer 2：plugin 容器（dev/build 共享，~600 行）
│   ├── build/         # Layer 3：build 流水线（~1500 行）
│   ├── dev/           # Layer 4：dev server（~1200 行）
│   └── demo/          # e2e demo（10 模块 sample app）
├── tests/             # 单测与集成测试（30-50 个）
├── package.json       # workspace root
├── pnpm-workspace.yaml
├── tsconfig.json      # 基础 TS 配置
├── vitest.config.ts   # 测试配置
└── README.md
```

### 2.2 包依赖方向（严格单向）

```
core ← plugin ← build
core ← plugin ← dev
core ← demo
plugin ← demo
build ← demo
dev ← demo
```

**禁止反向依赖**——build/dev 不能反向 import 对方；plugin 不能 import build/dev。这保证 plugin 容器是真正的"共享"。

---

## 3. 各包设计

### 3.1 `@mini-vite/core`（~300 行）

```
src/
├── index.ts          # 公开 API 聚合
├── config.ts         # defineConfig、resolveConfig
├── environment.ts    # Environment 基类
├── types.ts          # Plugin、Hook、ModuleInfo 等公共类型
└── constants.ts      # 默认值、HOOKS 列表
```

**职责**：纯类型 + 纯函数，无 IO、无状态。

**公开 API**：
```ts
export interface InlineConfig { /* ... */ }
export interface ResolvedConfig { /* ... */ }
export interface Environment { /* ... */ }
export function defineConfig(config: InlineConfig): InlineConfig
export function resolveConfig(inlineConfig: InlineConfig, command: 'dev' | 'build'): Promise<ResolvedConfig>
```

### 3.2 `@mini-vite/plugin`（~600 行）

```
src/
├── index.ts
├── container.ts      # EnvironmentPluginContainer（dev/build 共享）
├── context.ts        # PluginContext、ResolveIdContext、TransformContext
├── hook-utils.ts     # createPluginHookUtils、getSortedPlugins
├── errors.ts         # PluginError
└── types.ts          # Plugin 类型完整定义
```

**核心类型**：
```ts
export interface Plugin {
  name: string
  enforce?: 'pre' | 'post'

  resolveId?(this: ResolveIdContext, id: string, importer?: string, options?: ResolveIdOptions): Promise<ResolveIdResult | null> | ResolveIdResult | null
  load?(this: LoadContext, id: string): Promise<LoadResult | null> | LoadResult | null
  transform?(this: TransformContext, code: string, id: string, options?: TransformOptions): Promise<TransformResult | null> | TransformResult | null
  buildEnd?(this: PluginContext, err?: Error): Promise<void> | void
}
```

**核心类**：
```ts
export class EnvironmentPluginContainer {
  private _pluginContextMap = new Map<Plugin, PluginContext>()
  private _processesing = new Set<Promise<any>>()
  private _sortedPlugins: Plugin[] | null = null

  constructor(public environment: Environment, public plugins: readonly Plugin[]) {}

  async resolveId(rawId: string, importer?: string): Promise<PartialResolvedId | null>
  async load(id: string): Promise<LoadResult | null>
  async transform(code: string, id: string): Promise<TransformResult | null>
  async waitForCompletion(): Promise<void>
}
```

### 3.3 `@mini-vite/build`（~1500 行）

```
src/
├── index.ts                  # build()、createBuilder()
├── pipeline.ts               # 9-pass 主循环
├── passes/
│   ├── build-module-graph.ts # Pass 1
│   ├── build-chunk-graph.ts  # Pass 2
│   ├── optimize-tree.ts      # Pass 3：tree-shaking
│   ├── module-ids.ts         # Pass 4
│   ├── chunk-ids.ts          # Pass 5
│   ├── code-generation.ts    # Pass 6
│   ├── create-hash.ts        # Pass 7
│   ├── create-assets.ts      # Pass 8
│   └── process-assets.ts     # Pass 9
├── css/
│   ├── css-as-js.ts          # CSS 包装为 JS 模块（Vite 补丁技巧）
│   └── css-plugin.ts         # 内置 css plugin
├── optimizer/
│   ├── scan.ts               # 依赖扫描
│   └── bundle-deps.ts        # 预构建产物生成
├── chunks.ts                 # Chunk、ChunkGraph 数据结构
├── module-graph.ts           # ModuleGraph
├── container-adapter.ts      # BuildContainerAdapter
└── utils/
    ├── import-parser.ts      # 手写 ESM import 解析器
    └── id-intern.ts          # 字符串 intern（Ustr 简化版）
```

**9-pass 流水线**：
1. `BuildModuleGraph` — 从 entry 出发解析依赖图
2. `BuildChunkGraph` — 按 entry + splitChunks 切分 chunk
3. `OptimizeTree` — 反向遍历标记 live exports
4. `ModuleIds` — 分配模块 id
5. `ChunkIds` — 分配 chunk id
6. `CodeGeneration` — 生成最终 JS 代码
7. `CreateHash` — 计算 chunk 内容 hash
8. `CreateAssets` — 写入 dist/
9. `ProcessAssets` — 后处理（manifest 生成）

**CSS-as-JS 补丁技巧**（受 Vite `moduleTypes['.css']='js'` 启发）：
```ts
async load(id) {
  if (!id.endsWith('.css')) return null
  const css = await fs.readFile(id, 'utf-8')
  return {
    code: `const css = ${JSON.stringify(css)};\nexport default css;\n`,
    meta: { 'mini-vite:css': { code: css } },
  }
}
```

### 3.4 `@mini-vite/dev`（~1200 行）

```
src/
├── index.ts                  # createServer()
├── server.ts                 # ViteDevServer 类
├── environment.ts            # DevEnvironment
├── middlewares/
│   ├── index.ts              # 中间件装配（Vite 同款顺序）
│   ├── cached-transform.ts   # ETag 304
│   ├── transform.ts          # transformMiddleware
│   ├── index-html.ts         # indexHtmlMiddleware
│   └── error.ts              # errorMiddleware
│   # 其余中间件（time/cors/static/proxy/indexHtml/error）保留在 index.ts 里内联简化
├── module-graph.ts           # EnvironmentModuleGraph（双向图 + 4 索引表）
├── container-adapter.ts      # DevContainerAdapter
├── hmr/
│   ├── channel.ts            # WebSocket HMR 通道
│   ├── update.ts             # 软/硬失效 + accept 依赖
│   └── runtime.ts            # 注入到产物的 HMR 客户端代码
└── plugins/
    └── import-analysis.ts    # dev 期 import 重写
```

**EnvironmentModuleGraph 字段**（受 Vite 启发）：
```ts
class EnvironmentModuleNode {
  url: string
  id: string | null
  importers: Set<EnvironmentModuleNode>
  importedModules: Set<EnvironmentModuleNode>
  acceptedHmrDeps: Set<EnvironmentModuleNode>
  acceptedHmrExports: Set<string> | null
  invalidationState: TransformResult | 'HARD_INVALIDATED' | undefined
  transformResult: TransformResult | null
  staticImportedUrls?: Set<string>
}

class EnvironmentModuleGraph {
  urlToModuleMap: Map<string, EnvironmentModuleNode>
  idToModuleMap: Map<string, EnvironmentModuleNode>
  etagToModuleMap: Map<string, EnvironmentModuleNode>
  fileToModulesMap: Map<string, Set<EnvironmentModuleNode>>
}
```

### 3.5 `@mini-vite/demo`（10 模块）

```
src/
├── main.ts              # 入口：创建 app
├── utils.ts             # 工具函数
├── styles/
│   └── main.css         # CSS 模块（验证 CSS-as-JS）
├── components/
│   ├── button.ts        # UI 组件
│   ├── modal.ts
│   └── list.ts          # 依赖 utils
└── nested/
    ├── deep.ts          # 验证深度依赖
    └── deeper.ts        # 验证 re-export
```

---

## 4. 关键数据流

### 4.1 Build 流

```
config → resolveConfig → Builder
  → for each Environment:
      → 1. BuildModuleGraph: 从 entry 出发，递归解析 import，构建 ModuleGraph
      → 2. BuildChunkGraph: 按 entry + splitChunks 切 Chunk
      → 3. OptimizeTree: 从 entry 出发反向遍历，标记 live exports → 删除 unused
      → 4. ModuleIds: 给 Module 分配 id（数字/named/hashed 三选一）
      → 5. ChunkIds: 给 Chunk 分配 id
      → 6. CodeGeneration: 每个 Module 生成最终 JS 代码
      → 7. CreateHash: 计算 chunk 内容 hash
      → 8. CreateAssets: 把每个 chunk 写入 dist/
      → 9. ProcessAssets: post-process（manifest 生成）
```

### 4.2 Dev 流

```
config → resolveConfig → ViteDevServer
  → scan + 预构建依赖（启动时一次）
  → middlewares.use(...) （按 Vite 顺序装配）
  → httpServer.listen(port)
  → 请求 /src/main.ts:
      → cachedTransformMiddleware (ETag 304 短路)
      → transformMiddleware (调 pluginContainer.resolveId/load/transform)
      → 返回响应 + 写 moduleGraph
  → 文件变更（chokidar）:
      → moduleGraph.invalidateModule
      → 软失效 → broadcast deps-update
      → 硬失效 → broadcast full-reload
```

---

## 5. 错误处理

### 5.1 三层错误模型

| 层级 | 错误类型 | 处理方式 |
|------|---------|---------|
| Layer 1 | 用户配置错误 | `MiniViteConfigError` + 友好提示 + 解决建议 |
| Layer 2 | 用户代码错误 | `PluginError` 包装，dev 期显示错误覆盖层，build 期打印到 stderr |
| Layer 3 | 内部错误 | 完整堆栈 + 退出码 2 + 提示提 issue |

### 5.2 HMR 错误恢复

dev server **不退出**——错误状态持续显示在浏览器覆盖层，等用户修复后自动恢复。

---

## 6. 测试策略

### 6.1 测试金字塔

```
       ╱  ╲
      ╱ e2e╲         1 个 demo app
     ╱──────╲
    ╱  集成  ╲       5-8 个：跨模块的端到端流程
   ╱──────────╲
  ╱   单元测试  ╲    30-40 个：核心算法
 ╱──────────────╲
```

### 6.2 单元测试（30-40 个）

| Group | 测试数 | 覆盖点 |
|-------|--------|--------|
| import-parser | 8 | ESM 各种 import 语法 + 错误处理 |
| tree-shaking | 6 | unused export 删除 + 边界情况 |
| chunk 分包 | 5 | entry split、minSize、cacheGroups |
| plugin 容器 | 8 | hook 调度、ordering、错误包装 |
| CSS-as-JS | 4 | 补丁技巧、@import 内联、产物分离 |
| module graph（HMR）| 6 | 索引表、软/硬失效、acceptedHmrDeps |

### 6.3 集成测试（5-8 个）

- build 完整流程跑通
- 产物可执行（用 vm 模块验证）
- dev 启动 + HTTP 请求
- dev HMR：改文件 → WS 推送
- tree-shaking 实际删除字节
- CSS 产物分离
- 多 entry 并行
- 错误恢复

### 6.4 e2e demo

`packages/demo/scripts/verify.ts`：
1. build demo → 检查 dist/ 产出
2. dev demo → 启动 server → 验证响应
3. dev demo → 改文件 → mock WS 收到 update
4. 跑产物 → 验证可用

### 6.5 不测试

- ❌ 性能基准
- ❌ 跨浏览器
- ❌ TS 类型本身
- ❌ 网络请求 mock

---

## 7. 不做的事（明确范围）

- ❌ 不引入 swc/terser/rollup（**手写 import 解析器**强化学习价值）
- ❌ 不实现 sourcemap
- ❌ 不实现 TypeScript 编译（demo 用纯 JS，避免引入 ts-loader）
- ❌ 不实现 asset 高级处理（图片 hash、字体等）
- ❌ 不实现 postcss/sass/less
- ❌ 不实现 SSR（Vite 的 server-side rendering）
- ❌ 不实现 worker 插件
- ❌ 不实现 manifest 的 hash 关联（Vite 的 manifest 模式）
- ❌ 不实现 watcher 的 native watcher（用 chokidar 即可）
- ❌ 不实现 MultiCompiler（多配置同时跑）

---

## 8. 成功标准

完成时**必须满足**：

- [ ] `pnpm install` 一键安装所有依赖
- [ ] `pnpm build` 在 demo 上跑通，产出 dist/ 目录
- [ ] `pnpm dev` 在 demo 上启动，能响应 HTTP 请求
- [ ] `pnpm test` 跑通 30+ 单测 + 5+ 集成测试
- [ ] `pnpm verify` 跑通 e2e demo 验证
- [ ] 至少 1 个内置 plugin（css）同时跑在 dev 和 build 上
- [ ] 至少 1 个 demo 模块验证 tree-shaking（unused export 真的被删除）
- [ ] dev server 修改 CSS 文件后，浏览器收到 HMR 更新

---

## 9. 关键设计决策的理由

### 9.1 为什么 monorepo 而不是单包？

学习目标是理解"plugin 容器共享"——这只有 monorepo 才能体现。单包看不到"dev/build 通过 adapter 共享容器"的设计。

### 9.2 为什么 TypeScript？

Vite/Rspack 真实代码用 TypeScript，且 plugin 容器共享需要强类型约束。JSDoc/JS 不足以表达"同一 plugin 同时跑两边"。

### 9.3 为什么手写 import 解析器？

强化"理解 import 语义"的学习价值。如果引入 swc，dev/build 都会变成黑盒。

### 9.4 为什么 9 个 pass 而不是 Rspack 的 22 个？

Rspack 的 22 个 pass 有部分是 webpack 历史包袱。mini 版本只保留核心 9 个，足够学完编译流水线思想。

### 9.5 为什么只做单页 demo？

dev/build 的核心学习点不需要复杂 demo。10 个模块足够覆盖所有关键路径。

---

## 10. 实施顺序建议

1. **Week 1**：core + plugin 容器（Section 3.1 + 3.2）+ import-parser 单测
2. **Week 2**：build 流水线前 5 个 pass（ModuleGraph → ChunkIds）+ tree-shaking 单测
3. **Week 3**：build 后 4 个 pass（CodeGeneration → ProcessAssets）+ CSS-as-JS + demo build 跑通
4. **Week 4**：dev server（中间件链 + moduleGraph + HMR）+ demo dev 跑通
5. **Week 5**：集成测试 + e2e verify + README

---

**下一步**：用户审阅通过后，调用 `superpowers:writing-plans` skill 创建实施计划。