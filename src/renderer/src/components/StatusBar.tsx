import { useMemo } from 'react'
import { useDocumentStore } from '../store/documentStore'
import { useUiStore } from '../store/uiStore'
import { splitFrontmatter } from '../lib/frontmatter'

const WORDS_PER_MINUTE = 200

function countWords(text: string): number {
  const matches = text.trim().match(/\S+/g)
  return matches ? matches.length : 0
}

function formatModified(ms: number): string {
  if (!ms) return 'Unsaved'
  const d = new Date(ms)
  return `Modified ${d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}`
}

/** Status bar: word count, estimated reading time, last-modified date (PRD-adjacent). */
export function StatusBar(): React.JSX.Element {
  const content = useDocumentStore((s) => s.content)
  const modifiedMs = useDocumentStore((s) => s.modifiedMs)
  const editorMode = useUiStore((s) => s.editorMode)

  const { words, minutes } = useMemo(() => {
    const w = countWords(splitFrontmatter(content).body)
    return { words: w, minutes: Math.max(1, Math.round(w / WORDS_PER_MINUTE)) }
  }, [content])

  return (
    <footer className="status-bar">
      <span>{words.toLocaleString()} words</span>
      <span className="status-bar__dot">·</span>
      <span>{minutes} min read</span>
      <span className="status-bar__spacer" />
      <span className="status-bar__mode">{editorMode === 'raw' ? 'Raw' : 'Rich text'}</span>
      <span className="status-bar__dot">·</span>
      <span>{formatModified(modifiedMs)}</span>
    </footer>
  )
}
