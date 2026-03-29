import { anime1Adapter } from './anime1'
import { moovieAdapter } from './moovie'
import type { SourceAdapter } from './types'

const sourceRegistry = new Map<string, SourceAdapter>([
  [anime1Adapter.id, anime1Adapter],
  [moovieAdapter.id, moovieAdapter],
])

export function getSourceAdapter(sourceId: string) {
  return sourceRegistry.get(sourceId)
}

export function listSources() {
  return Array.from(sourceRegistry.values())
}
