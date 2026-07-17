import { intern } from './utils/id-intern.js'
import type { ImportSpecifier } from '@mini-vite/plugin'

export interface ImportRef {
  source: string
  resolvedId: string
  specifiers: ImportSpecifier[]
  isDynamic: boolean
}

export interface Module {
  id: string
  path: string
  code: string
  imports: ImportRef[]
  importers: Set<string>
  exportsUsed: Set<string>
  isEntry?: boolean
}

export class ModuleGraph {
  private modules = new Map<string, Module>()
  private entryIds: string[] = []

  add(m: Module): void {
    m.id = intern(m.id)
    m.path = intern(m.path)
    if (!m.importers) m.importers = new Set()
    if (!m.exportsUsed) m.exportsUsed = new Set()
    if (!m.imports) m.imports = []
    this.modules.set(m.id, m)
  }

  get(id: string): Module | undefined {
    return this.modules.get(id)
  }

  has(id: string): boolean {
    return this.modules.has(id)
  }

  addImport(fromId: string, ref: ImportRef): void {
    const from = this.modules.get(fromId)
    if (!from) return
    ref.resolvedId = intern(ref.resolvedId)
    ref.source = intern(ref.source)
    from.imports.push(ref)
    const to = this.modules.get(ref.resolvedId)
    if (to) to.importers.add(from.id)
  }

  addEntry(id: string): void {
    const m = this.modules.get(id)
    if (m && !this.entryIds.includes(id)) {
      this.entryIds.push(id)
      m.isEntry = true
    }
  }

  get entries(): Module[] {
    return this.entryIds.map((id) => this.modules.get(id)!).filter(Boolean)
  }

  get size(): number {
    return this.modules.size
  }
}