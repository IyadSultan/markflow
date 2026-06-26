import { create } from 'zustand'
import type { Eol, LoadedFile } from '../../../preload/index'
import { detectFileType, type DocMode } from '../lib/fileType'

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
  /** 'markdown' renders Markdown; 'code' shows a syntax-highlighted source file. */
  mode: DocMode
  language: string | null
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
  mode: 'markdown',
  language: null,
  setContent: (content) => set({ content, isDirty: true }),
  loadFile: (file) => {
    const type = detectFileType(file.path)
    set({
      content: file.content,
      filePath: file.path,
      fileName: baseName(file.path),
      eol: file.eol,
      modifiedMs: file.modifiedMs,
      isDirty: false,
      mode: type.mode,
      language: type.language
    })
  },
  markSaved: (path) =>
    set({ filePath: path, fileName: baseName(path), isDirty: false, ...detectFileType(path) }),
  newDocument: () =>
    set({
      content: NEW_DOCUMENT,
      filePath: null,
      fileName: 'Untitled',
      eol: 'lf',
      modifiedMs: 0,
      isDirty: false,
      mode: 'markdown',
      language: null
    })
}))
