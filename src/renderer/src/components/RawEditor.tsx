import { useEffect, useRef } from 'react'
import { EditorView, keymap } from '@codemirror/view'
import { EditorState, EditorSelection, Compartment, type Extension } from '@codemirror/state'
import { basicSetup } from 'codemirror'
import { markdown, markdownLanguage } from '@codemirror/lang-markdown'
import { languages } from '@codemirror/language-data'
import { oneDark } from '@codemirror/theme-one-dark'
import { openSearchPanel } from '@codemirror/search'
import { indentWithTab } from '@codemirror/commands'
import { useDocumentStore } from '../store/documentStore'
import { useEditorBridge, type HeadingLevel } from '../store/editorBridge'
import type { DocMode } from '../lib/fileType'

/** The CodeMirror markdown language with nested fenced-code highlighting. */
function markdownExtension(): Extension {
  return markdown({ base: markdownLanguage, codeLanguages: languages })
}

/** Resolve the editor language for the given document: markdown, or a code
 *  language matched from the filename via @codemirror/language-data (lazy). */
async function languageFor(mode: DocMode, fileName: string): Promise<Extension> {
  if (mode === 'markdown') return markdownExtension()
  const lower = fileName.toLowerCase()
  const ext = lower.includes('.') ? lower.slice(lower.lastIndexOf('.') + 1) : lower
  const desc = languages.find((l) => l.extensions.includes(ext))
  return desc ? await desc.load() : []
}

/** Wrap the selection (or insert a placeholder) with `before`/`after` markers. */
function wrapSelection(view: EditorView, before: string, after = before): void {
  const { state } = view
  const tr = state.changeByRange((range) => {
    const text = state.sliceDoc(range.from, range.to)
    const insert = `${before}${text}${after}`
    return {
      changes: { from: range.from, to: range.to, insert },
      range: EditorSelection.range(range.from + before.length, range.from + before.length + text.length)
    }
  })
  view.dispatch(state.update(tr, { scrollIntoView: true }))
  view.focus()
}

/** Apply a line prefix (e.g. "# ", "- ", "> ") to every line the selection touches. */
function prefixLines(view: EditorView, prefix: string): void {
  const { state } = view
  const changes = []
  const startLine = state.doc.lineAt(state.selection.main.from)
  const endLine = state.doc.lineAt(state.selection.main.to)
  for (let n = startLine.number; n <= endLine.number; n++) {
    const line = state.doc.line(n)
    changes.push({ from: line.from, insert: prefix })
  }
  view.dispatch(state.update({ changes, scrollIntoView: true }))
  view.focus()
}

/** Insert a block at the cursor, padded with blank lines. */
function insertBlock(view: EditorView, block: string): void {
  const { state } = view
  const pos = state.selection.main.to
  const line = state.doc.lineAt(pos)
  const prefix = line.text.length > 0 ? '\n\n' : ''
  view.dispatch(
    state.update({
      changes: { from: pos, insert: `${prefix}${block}\n` },
      selection: { anchor: pos + prefix.length + block.length },
      scrollIntoView: true
    })
  )
  view.focus()
}

const TABLE_SNIPPET = '| Column | Column |\n| ------ | ------ |\n| Cell   | Cell   |'

interface RawEditorProps {
  dark: boolean
  mode: DocMode
  fileName: string
}

/** Raw editor backed by CodeMirror 6 (PRD §7.2.1). Highlights Markdown, or the
 *  matching source language for code files (`.sql`, `.py`, …). */
export function RawEditor({ dark, mode, fileName }: RawEditorProps): React.JSX.Element {
  const host = useRef<HTMLDivElement>(null)
  const viewRef = useRef<EditorView | null>(null)
  const themeComp = useRef(new Compartment())
  const langComp = useRef(new Compartment())
  // Track the text CodeMirror last emitted so external store updates (file
  // open, mode switch) reconcile without clobbering the user's cursor.
  const lastEmitted = useRef('')

  useEffect(() => {
    if (!host.current) return
    const startDoc = useDocumentStore.getState().content
    lastEmitted.current = startDoc

    const view = new EditorView({
      parent: host.current,
      state: EditorState.create({
        doc: startDoc,
        extensions: [
          basicSetup,
          keymap.of([
            indentWithTab,
            { key: 'Mod-b', run: (v) => (wrapSelection(v, '**'), true) },
            { key: 'Mod-i', run: (v) => (wrapSelection(v, '*'), true) },
            { key: 'Mod-k', run: (v) => (wrapSelection(v, '[', '](https://)'), true) }
          ]),
          langComp.current.of(markdownExtension()),
          EditorView.lineWrapping,
          themeComp.current.of(dark ? oneDark : []),
          EditorView.updateListener.of((u) => {
            if (!u.docChanged) return
            const text = u.state.doc.toString()
            lastEmitted.current = text
            useDocumentStore.getState().setContent(text)
          })
        ]
      })
    })
    viewRef.current = view

    // Reconcile external content changes into the editor.
    const unsubDoc = useDocumentStore.subscribe((state) => {
      const next = state.content
      if (next !== lastEmitted.current && next !== view.state.doc.toString()) {
        lastEmitted.current = next
        view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: next } })
      }
    })

    // Let the TOC scroll the editor to a heading's source line.
    useEditorBridge.getState().setScrollToLine((line) => {
      const pos = view.state.doc.line(Math.min(line + 1, view.state.doc.lines)).from
      view.dispatch({ selection: { anchor: pos }, effects: EditorView.scrollIntoView(pos, { y: 'start' }) })
      view.focus()
    })

    // Register toolbar commands for raw mode (insert Markdown syntax).
    useEditorBridge.getState().setCommands({
      bold: () => wrapSelection(view, '**'),
      italic: () => wrapSelection(view, '*'),
      strike: () => wrapSelection(view, '~~'),
      inlineCode: () => wrapSelection(view, '`'),
      heading: (level: HeadingLevel) => prefixLines(view, `${'#'.repeat(level)} `),
      bulletList: () => prefixLines(view, '- '),
      orderedList: () => prefixLines(view, '1. '),
      blockquote: () => prefixLines(view, '> '),
      horizontalRule: () => insertBlock(view, '---'),
      link: () => wrapSelection(view, '[', '](https://)'),
      codeBlock: () => insertBlock(view, '```\n\n```'),
      table: () => insertBlock(view, TABLE_SNIPPET)
    })

    return () => {
      unsubDoc()
      useEditorBridge.getState().setCommands(null)
      useEditorBridge.getState().setScrollToLine(null)
      view.destroy()
      viewRef.current = null
    }
    // Editor is created once; `dark` only seeds the initial theme and is then
    // driven by the reconfigure effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Swap the theme without recreating the editor.
  useEffect(() => {
    viewRef.current?.dispatch({
      effects: themeComp.current.reconfigure(dark ? oneDark : [])
    })
  }, [dark])

  // Swap the editor language when the document changes (markdown ↔ a code file).
  useEffect(() => {
    let cancelled = false
    languageFor(mode, fileName).then((ext) => {
      if (!cancelled) viewRef.current?.dispatch({ effects: langComp.current.reconfigure(ext) })
    })
    return () => {
      cancelled = true
    }
  }, [mode, fileName])

  // Open CodeMirror's search panel for menu-driven Find / Find & Replace.
  useEffect(() => {
    return window.api.onMenuCommand(({ command }) => {
      if ((command === 'find' || command === 'replace') && viewRef.current) {
        openSearchPanel(viewRef.current)
      }
    })
  }, [])

  return <div className="cm-host" ref={host} />
}
