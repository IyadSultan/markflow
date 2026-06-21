import { useMemo } from 'react'
import { extractToc } from '../lib/toc'
import { useDocumentStore } from '../store/documentStore'
import { useEditorBridge } from '../store/editorBridge'

/**
 * Auto-generated table of contents (PRD §7.6). Clicking an entry scrolls the
 * preview (via the iframe bridge) and, when a raw editor is mounted, the editor.
 */
export function TocSidebar(): React.JSX.Element {
  const content = useDocumentStore((s) => s.content)
  const toc = useMemo(() => extractToc(content), [content])

  const goto = (slug: string, line: number): void => {
    const frame = document.querySelector('.preview-frame') as HTMLIFrameElement | null
    frame?.contentWindow?.postMessage({ __mf: true, type: 'scrollTo', slug }, '*')
    useEditorBridge.getState().scrollToLine?.(line)
  }

  return (
    <aside className="toc">
      <div className="toc__title">Contents</div>
      {toc.length === 0 ? (
        <p className="toc__empty">
          No headings found — add a <code># Heading</code> to generate a table of contents.
        </p>
      ) : (
        <nav className="toc__list">
          {toc.map((entry, i) => (
            <button
              key={`${entry.slug}-${i}`}
              className={`toc__item toc__item--h${entry.level}`}
              title={entry.text}
              onClick={() => goto(entry.slug, entry.line)}
            >
              {entry.text}
            </button>
          ))}
        </nav>
      )}
    </aside>
  )
}
