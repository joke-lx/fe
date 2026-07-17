import type { TransformResult } from '@mini-vite/core'

export class EnvironmentModuleNode {
  importers = new Set<EnvironmentModuleNode>()
  importedModules = new Set<EnvironmentModuleNode>()
  acceptedHmrDeps = new Set<EnvironmentModuleNode>()
  acceptedHmrExports: Set<string> | null = null
  importedBindings: Map<string, Set<string>> | null = null
  isSelfAccepting = false
  transformResult: TransformResult | null = null
  invalidationState: TransformResult | 'HARD_INVALIDATED' | undefined = undefined
  staticImportedUrls: Set<string> = new Set()

  constructor(public url: string, public id: string, public environment: string) {}
}

export class EnvironmentModuleGraph {
  private urlToModule = new Map<string, EnvironmentModuleNode>()
  private idToModule = new Map<string, EnvironmentModuleNode>()
  private etagToModule = new Map<string, EnvironmentModuleNode>()
  private fileToModules = new Map<string, Set<EnvironmentModuleNode>>()

  set(m: EnvironmentModuleNode): void {
    this.urlToModule.set(m.url, m)
    this.idToModule.set(m.id, m)
    if (m.transformResult?.etag) this.etagToModule.set(m.transformResult.etag, m)
    let set = this.fileToModules.get(m.id)
    if (!set) {
      set = new Set()
      this.fileToModules.set(m.id, set)
    }
    set.add(m)
  }

  getByUrl(url: string): EnvironmentModuleNode | undefined {
    return this.urlToModule.get(url)
  }
  getById(id: string): EnvironmentModuleNode | undefined {
    return this.idToModule.get(id)
  }
  getByEtag(etag: string): EnvironmentModuleNode | undefined {
    return this.etagToModule.get(etag)
  }
  getByFile(file: string): Set<EnvironmentModuleNode> | undefined {
    return this.fileToModules.get(file)
  }

  softInvalidate(m: EnvironmentModuleNode): void {
    if (m.transformResult) {
      m.invalidationState = m.transformResult
    }
  }

  hardInvalidate(m: EnvironmentModuleNode): void {
    m.invalidationState = 'HARD_INVALIDATED'
    m.transformResult = null
    for (const importer of m.importers) {
      this.hardInvalidate(importer)
    }
  }
}