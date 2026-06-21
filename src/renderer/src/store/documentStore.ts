import { create } from 'zustand'
import type { Eol, LoadedFile } from '../../../preload/index'

const NEW_DOCUMENT = '# Untitled Document\n\nStart writing here.\n'

function baseName(path: string | null): string {
  if (!path) return 'Untitled'
  return path.split(/[\\/]/).pop() ?? 'Untitled'
}

/**
 * The document model. Per the core architecture invariant (PRD §10), the raw
 * Markdown `content` string is the single source of truth: the raw editor, the
 * WYSIWYG editor, and the preview all read from and write to it.
 */
export interface DocumentState {
  content: string
  filePath: string | null
  fileName: string
  eol: Eol
  isDirty: boolean
  modifiedMs: number
  setContent: (content: string) => void
  loadFile: (file: LoadedFile) => void
  markSaved: (path: string) => void
  newDocument: () => void
}

export const useDocumentStore = create<DocumentState>((set) => ({
  content: NEW_DOCUMENT,
  filePath: null,
  fileName: 'Untitled',
  eol: 'lf',
  isDirty: false,
  modifiedMs: 0,
  setContent: (content) => set({ content, isDirty: true }),
  loadFile: (file) =>
    set({
      content: file.content,
      filePath: file.path,
      fileName: baseName(file.path),
      eol: file.eol,
      modifiedMs: file.modifiedMs,
      isDirty: false
    }),
  markSaved: (path) => set({ filePath: path, fileName: baseName(path), isDirty: false }),
  newDocument: () =>
    set({
      content: NEW_DOCUMENT,
      filePath: null,
      fileName: 'Untitled',
      eol: 'lf',
      modifiedMs: 0,
      isDirty: false
    })
}))
