import type { DataStore } from './DataStore'

let _store: DataStore | null = null

export function getDataStore(): DataStore {
  if (_store) return _store

  const backend = process.env.DATA_STORE ?? 'local'

  if (backend === 'vercel-kv') {
    const { VercelKVStore } = require('./VercelKVStore')
    _store = new VercelKVStore()
  } else {
    const { LocalJsonStore } = require('./LocalJsonStore')
    const dataDir = process.env.DATA_DIR ?? './data'
    _store = new LocalJsonStore(dataDir)
  }

  return _store!
}

// For testing: reset the singleton
export function resetDataStore(): void {
  _store = null
}
