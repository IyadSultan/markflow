import { create } from 'zustand'

export type HeadingLevel = 1 | 2 | 3

/**
 * Formatting commands the toolbar invokes. The currently-mounted editor (raw
 * CodeMirror or WYSIWYG TipTap) registers its own implementation; the toolbar
 * stays agnostic to which editor is active.
 */
export interface EditorCommands {
  bold: () => void
  italic: () => void
  strike: () => void
  inlineCode: () => void
  heading: (level: HeadingLevel) => void
  bulletList: () => void
  orderedList: () => void
  blockquote: () => void
  horizontalRule: () => void
  link: () => void
  codeBlock: () => void
  table: () => void
}

interface EditorBridgeState {
  commands: EditorCommands | null
  setCommands: (commands: EditorCommands | null) => void
  /** Scroll the raw editor to a 0-based source line (null when no raw editor is mounted). */
  scrollToLine: ((line: number) => void) | null
  setScrollToLine: (fn: ((line: number) => void) | null) => void
}

export const useEditorBridge = create<EditorBridgeState>((set) => ({
  commands: null,
  setCommands: (commands) => set({ commands }),
  scrollToLine: null,
  setScrollToLine: (scrollToLine) => set({ scrollToLine })
}))
