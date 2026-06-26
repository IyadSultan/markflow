import { useUiStore, type ViewMode } from '../store/uiStore'
import { useDocumentStore } from '../store/documentStore'

interface TopBarProps {
  onOpen: () => void
  onExportPdf: () => void
}

const VIEW_OPTIONS: { mode: ViewMode; label: string; title: string }[] = [
  { mode: 'editor', label: 'Editor', title: 'Editor only (Cmd/Ctrl+1)' },
  { mode: 'preview', label: 'Preview', title: 'Preview only (Cmd/Ctrl+2)' },
  { mode: 'split', label: 'Split', title: 'Split view (Cmd/Ctrl+3)' }
]

/** Minimal app chrome: open, view-mode switch, theme toggle, export. */
export function TopBar({ onOpen, onExportPdf }: TopBarProps): React.JSX.Element {
  const viewMode = useUiStore((s) => s.viewMode)
  const setViewMode = useUiStore((s) => s.setViewMode)
  const theme = useUiStore((s) => s.theme)
  const systemDark = useUiStore((s) => s.systemDark)
  const setTheme = useUiStore((s) => s.setTheme)
  const zoomFactor = useUiStore((s) => s.zoomFactor)
  const zoomIn = useUiStore((s) => s.zoomIn)
  const zoomOut = useUiStore((s) => s.zoomOut)
  const zoomReset = useUiStore((s) => s.zoomReset)
  const fileName = useDocumentStore((s) => s.fileName)
  const isDirty = useDocumentStore((s) => s.isDirty)

  const effectiveDark = theme === 'dark' || (theme === 'system' && systemDark)

  return (
    <header className="top-bar">
      <div className="top-bar__left">
        <span className="top-bar__brand">MarkFlow</span>
        <button className="btn" onClick={onOpen} title="Open a Markdown file (Cmd/Ctrl+O)">
          Open
        </button>
      </div>

      <div className="top-bar__center" role="group" aria-label="View mode">
        {VIEW_OPTIONS.map((opt) => (
          <button
            key={opt.mode}
            className={`seg ${viewMode === opt.mode ? 'seg--active' : ''}`}
            title={opt.title}
            onClick={() => setViewMode(opt.mode)}
          >
            {opt.label}
          </button>
        ))}
      </div>

      <div className="top-bar__right">
        <span className="top-bar__filename">
          {fileName}
          {isDirty ? ' •' : ''}
        </span>
        <div className="zoom-group" role="group" aria-label="Zoom">
          <button className="btn btn--icon" onClick={zoomOut} title="Zoom out (Cmd/Ctrl+−)">
            −
          </button>
          <button
            className="btn zoom-pct"
            onClick={zoomReset}
            title="Reset zoom (Cmd/Ctrl+0)"
          >
            {Math.round(zoomFactor * 100)}%
          </button>
          <button className="btn btn--icon" onClick={zoomIn} title="Zoom in (Cmd/Ctrl+=)">
            +
          </button>
        </div>
        <button className="btn" onClick={onExportPdf} title="Export as PDF (Cmd/Ctrl+Shift+P)">
          PDF
        </button>
        <button
          className="btn btn--icon"
          onClick={() => setTheme(effectiveDark ? 'light' : 'dark')}
          title="Toggle dark mode (Cmd/Ctrl+Shift+D)"
          aria-label="Toggle dark mode"
        >
          {effectiveDark ? '☀' : '☾'}
        </button>
      </div>
    </header>
  )
}
