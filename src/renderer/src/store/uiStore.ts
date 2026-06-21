import { create } from 'zustand'

export type ViewMode = 'editor' | 'preview' | 'split'
export type EditorMode = 'raw' | 'wysiwyg'
export type Theme = 'system' | 'light' | 'dark'

export interface UiState {
  viewMode: ViewMode
  editorMode: EditorMode
  theme: Theme
  systemDark: boolean
  tocOpen: boolean
  focusMode: boolean
  splitRatio: number
  setSplitRatio: (ratio: number) => void
  setViewMode: (mode: ViewMode) => void
  setEditorMode: (mode: EditorMode) => void
  toggleEditorMode: () => void
  setTheme: (theme: Theme) => void
  setSystemDark: (dark: boolean) => void
  toggleToc: () => void
  setFocusMode: (on: boolean) => void
  toggleFocus: () => void
}

export const useUiStore = create<UiState>((set) => ({
  // Phase 1 default is a reading experience.
  viewMode: 'preview',
  editorMode: 'raw',
  theme: 'system',
  systemDark: false,
  tocOpen: false,
  focusMode: false,
  splitRatio: 0.5,
  setSplitRatio: (ratio) => set({ splitRatio: Math.min(0.8, Math.max(0.2, ratio)) }),
  setViewMode: (viewMode) => set({ viewMode }),
  setEditorMode: (editorMode) => set({ editorMode }),
  toggleEditorMode: () => set((s) => ({ editorMode: s.editorMode === 'raw' ? 'wysiwyg' : 'raw' })),
  setTheme: (theme) => set({ theme }),
  setSystemDark: (systemDark) => set({ systemDark }),
  toggleToc: () => set((s) => ({ tocOpen: !s.tocOpen })),
  setFocusMode: (focusMode) => set({ focusMode }),
  toggleFocus: () => set((s) => ({ focusMode: !s.focusMode }))
}))

/** Resolve the effective dark/light state from the theme preference. */
export function resolveDark(theme: Theme, systemDark: boolean): boolean {
  return theme === 'dark' || (theme === 'system' && systemDark)
}
