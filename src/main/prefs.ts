import Store from 'electron-store'

export type ThemePref = 'system' | 'light' | 'dark'
export type PageSize = 'A4' | 'Letter'

export interface WindowBounds {
  width: number
  height: number
  x?: number
  y?: number
}

export interface Preferences {
  theme: ThemePref
  windowBounds: WindowBounds
  recentFiles: string[]
  previewFontSize: number
  pdfPageSize: PageSize
  splitRatio: number
  zoomFactor: number
}

const defaults: Preferences = {
  theme: 'system',
  windowBounds: { width: 1100, height: 760 },
  recentFiles: [],
  previewFontSize: 15,
  pdfPageSize: 'A4',
  splitRatio: 0.5,
  zoomFactor: 1
}

const store = new Store<Preferences>({ defaults })

export function getPref<K extends keyof Preferences>(key: K): Preferences[K] {
  return store.get(key)
}

export function setPref<K extends keyof Preferences>(key: K, value: Preferences[K]): void {
  store.set(key, value)
}

/** Push a path to the front of the recent-files list (de-duplicated, capped at 10). */
export function addRecentFile(filePath: string): string[] {
  const recent = [filePath, ...store.get('recentFiles').filter((p) => p !== filePath)].slice(0, 10)
  store.set('recentFiles', recent)
  return recent
}
