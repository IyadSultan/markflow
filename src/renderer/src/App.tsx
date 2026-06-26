import { useCallback, useEffect, useRef, useState } from 'react'
import { TopBar } from './components/TopBar'
import { Toolbar } from './components/Toolbar'
import { RawEditor } from './components/RawEditor'
import { WysiwygEditor } from './components/WysiwygEditor'
import { Preview } from './components/Preview'
import { TocSidebar } from './components/TocSidebar'
import { StatusBar } from './components/StatusBar'
import { useEditorBridge } from './store/editorBridge'
import { useDocumentStore } from './store/documentStore'
import { useUiStore, resolveDark, type Theme, type ViewMode } from './store/uiStore'
import { buildExportHtml } from './lib/htmlExport'
import { useDebouncedValue } from './lib/useDebouncedValue'

export default function App(): React.JSX.Element {
  const doc = useDocumentStore()
  const ui = useUiStore()
  const dark = resolveDark(ui.theme, ui.systemDark)
  const workspaceRef = useRef<HTMLElement>(null)
  const [dragging, setDragging] = useState(false)
  // Live preview is throttled so typing stays smooth (PRD §7.3.3).
  const previewSource = useDebouncedValue(doc.content, 300)

  const openViaDialog = useCallback(async () => {
    const file = await window.api.openFile()
    if (file) useDocumentStore.getState().loadFile(file)
  }, [])

  const openPath = useCallback(async (path: string) => {
    try {
      const file = await window.api.readFile(path)
      useDocumentStore.getState().loadFile(file)
    } catch (err) {
      window.alert(`Could not open file:\n${String(err)}`)
    }
  }, [])

  const save = useCallback(async (forceDialog: boolean) => {
    const { content, filePath, eol } = useDocumentStore.getState()
    const res = await window.api.saveFile({ path: forceDialog ? null : filePath, content, eol })
    if (res.ok && res.path) useDocumentStore.getState().markSaved(res.path)
  }, [])

  const exportPdf = useCallback(async () => {
    const { content, fileName, mode, language } = useDocumentStore.getState()
    const isDark = resolveDark(useUiStore.getState().theme, useUiStore.getState().systemDark)
    const html = await buildExportHtml(content, { dark: isDark, title: fileName, mode, language })
    const res = await window.api.exportPdf({ html, defaultName: fileName })
    if (!res.ok && res.error) window.alert(`PDF export failed:\n${res.error}`)
  }, [])

  const exportHtml = useCallback(async () => {
    const { content, fileName, mode, language } = useDocumentStore.getState()
    const isDark = resolveDark(useUiStore.getState().theme, useUiStore.getState().systemDark)
    const html = await buildExportHtml(content, { dark: isDark, title: fileName, mode, language })
    const res = await window.api.exportHtml({ html, defaultName: fileName })
    if (!res.ok && res.error) window.alert(`HTML export failed:\n${res.error}`)
  }, [])

  // Load persisted theme + split ratio; subscribe to OS theme changes and file-open pushes.
  useEffect(() => {
    window.api.getPref<Theme>('theme').then((t) => {
      if (t) useUiStore.getState().setTheme(t)
    })
    window.api.getPref<number>('splitRatio').then((r) => {
      if (typeof r === 'number') useUiStore.getState().setSplitRatio(r)
    })
    window.api.getPref<number>('zoomFactor').then((z) => {
      if (typeof z === 'number') useUiStore.getState().setZoom(z)
    })
    const offTheme = window.api.onSystemThemeUpdated((isDark) =>
      useUiStore.getState().setSystemDark(isDark)
    )
    const offOpened = window.api.onFileOpened((file) =>
      useDocumentStore.getState().loadFile(file)
    )
    const offError = window.api.onFileOpenError((e) =>
      window.alert(`Could not open ${e.path}:\n${e.error}`)
    )
    return () => {
      offTheme()
      offOpened()
      offError()
    }
  }, [])

  // Live reload: if the open file changes on disk and there are no unsaved
  // in-app edits, reload it (PRD-adjacent "Live Reload").
  useEffect(() => {
    return window.api.onFileExternalChange((file) => {
      const { isDirty, filePath } = useDocumentStore.getState()
      if (!isDirty && file.path === filePath) useDocumentStore.getState().loadFile(file)
    })
  }, [])

  // Handle link clicks bubbled up from the sandboxed preview bridge.
  useEffect(() => {
    const onMessage = (e: MessageEvent): void => {
      const frame = document.querySelector('.preview-frame') as HTMLIFrameElement | null
      if (e.source !== frame?.contentWindow) return // only trust our preview iframe
      const data = e.data as { __mf?: boolean; type?: string; href?: string; deltaY?: number }
      if (!data?.__mf) return
      // Trackpad pinch over the preview, forwarded by the bridge.
      if (data.type === 'zoom' && typeof data.deltaY === 'number') {
        const current = useUiStore.getState().zoomFactor
        useUiStore.getState().setZoom(current - data.deltaY * 0.01)
        return
      }
      if (data.type !== 'link' || !data.href) return
      const href = data.href
      if (/^https?:\/\//i.test(href)) {
        window.api.openExternal(href)
        return
      }
      const base = useDocumentStore.getState().filePath
      if (base && /\.(md|markdown|txt)(?:[?#].*)?$/i.test(href)) {
        window.api.openRelative(base, href).then((file) => {
          if (file) useDocumentStore.getState().loadFile(file)
        })
      }
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  // Route native-menu commands through the same handlers as the toolbar.
  useEffect(() => {
    return window.api.onMenuCommand(({ command, payload }) => {
      switch (command) {
        case 'new':
          useDocumentStore.getState().newDocument()
          break
        case 'open':
          void openViaDialog()
          break
        case 'open-recent':
          void openPath(payload as string)
          break
        case 'save':
          void save(false)
          break
        case 'save-as':
          void save(true)
          break
        case 'save-and-close':
          void (async () => {
            const { content, filePath, eol } = useDocumentStore.getState()
            const res = await window.api.saveFile({ path: filePath, content, eol })
            if (res.ok && res.path) {
              useDocumentStore.getState().markSaved(res.path)
              void window.api.confirmClose()
            }
          })()
          break
        case 'export-pdf':
          void exportPdf()
          break
        case 'export-html':
          void exportHtml()
          break
        case 'view':
          useUiStore.getState().setViewMode(payload as ViewMode)
          break
        case 'toggle-editor-mode':
          useUiStore.getState().toggleEditorMode()
          break
        case 'toggle-toc':
          useUiStore.getState().toggleToc()
          break
        case 'focus':
          useUiStore.getState().toggleFocus()
          break
        case 'set-theme':
          useUiStore.getState().setTheme(payload as Theme)
          break
        case 'zoom-in':
          useUiStore.getState().zoomIn()
          break
        case 'zoom-out':
          useUiStore.getState().zoomOut()
          break
        case 'zoom-reset':
          useUiStore.getState().zoomReset()
          break
        default:
          break
      }
    })
  }, [openViaDialog, openPath, save, exportPdf, exportHtml])

  // Cmd/Ctrl+K inserts a link in WYSIWYG mode (raw mode handles it in CodeMirror).
  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (useUiStore.getState().editorMode === 'wysiwyg') {
          e.preventDefault()
          useEditorBridge.getState().commands?.link()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  // Two-finger trackpad pinch (delivered as a ctrl+wheel event) zooms. Pinching
  // over the app chrome/editor is caught here; pinching over the preview iframe
  // is forwarded by the preview bridge (see the message handler above).
  useEffect(() => {
    const onWheel = (e: WheelEvent): void => {
      if (!e.ctrlKey) return // normal two-finger scroll has ctrlKey === false
      e.preventDefault()
      const current = useUiStore.getState().zoomFactor
      useUiStore.getState().setZoom(current - e.deltaY * 0.01)
    }
    window.addEventListener('wheel', onWheel, { passive: false })
    return () => window.removeEventListener('wheel', onWheel)
  }, [])

  // Reflect theme on the app chrome and persist the preference.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light')
    void window.api.setPref('theme', ui.theme)
  }, [dark, ui.theme])

  // Apply and persist the zoom factor. The macOS traffic-light buttons are native
  // and don't scale with the web zoom, so counter-scale the top bar's reserved
  // left inset to keep a constant screen-pixel gap (no overlap when zoomed out).
  useEffect(() => {
    window.api.setZoom(ui.zoomFactor)
    void window.api.setPref('zoomFactor', ui.zoomFactor)
    const isMac = navigator.userAgent.includes('Macintosh')
    const inset = isMac ? 72 / ui.zoomFactor : 12
    document.documentElement.style.setProperty('--mf-titlebar-inset', `${inset}px`)
  }, [ui.zoomFactor])

  // Native window title with unsaved-change indicator and the parent folder as a
  // subtitle (PRD §7.8.3); mirror dirty/filename state to main for the close guard
  // and set the macOS represented file (proxy icon).
  useEffect(() => {
    const folder = doc.filePath ? doc.filePath.split(/[\\/]/).slice(-2, -1)[0] : null
    const subtitle = folder ?? 'MarkFlow'
    document.title = `${doc.fileName}${doc.isDirty ? ' •' : ''} — ${subtitle}`
    window.api.setDocState({ isDirty: doc.isDirty, fileName: doc.fileName })
    window.api.setRepresentedFile(doc.filePath ?? '')
  }, [doc.fileName, doc.isDirty, doc.filePath])

  // Whole-window drag-and-drop to open a file (PRD §7.1.1 / §7.8.2).
  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      const file = e.dataTransfer.files[0]
      if (!file) return
      const path = window.api.pathForFile(file)
      if (path) void openPath(path)
    },
    [openPath]
  )

  // Drag the split divider to resize the editor/preview ratio (persisted).
  const onDividerDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    setDragging(true)
    const onMove = (ev: MouseEvent): void => {
      const rect = workspaceRef.current?.getBoundingClientRect()
      if (!rect) return
      useUiStore.getState().setSplitRatio((ev.clientX - rect.left) / rect.width)
    }
    const onUp = (): void => {
      setDragging(false)
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
      void window.api.setPref('splitRatio', useUiStore.getState().splitRatio)
    }
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
  }, [])

  const showEditor = ui.viewMode === 'editor' || ui.viewMode === 'split'
  const showPreview = ui.viewMode === 'preview' || ui.viewMode === 'split'
  const isSplit = ui.viewMode === 'split'

  return (
    <div
      className={`app ${ui.focusMode ? 'app--focus' : ''} ${dragging ? 'app--dragging' : ''}`}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
    >
      {!ui.focusMode && <TopBar onOpen={openViaDialog} onExportPdf={exportPdf} />}
      <div className="app-body">
        {ui.tocOpen && !ui.focusMode && <TocSidebar />}
        <main ref={workspaceRef} className={`workspace workspace--${ui.viewMode}`}>
          {showEditor && (
            <section
              className="pane pane--editor"
              style={isSplit ? { flex: `0 0 calc(${ui.splitRatio * 100}% - 3px)` } : undefined}
            >
              {!ui.focusMode && doc.mode === 'markdown' && <Toolbar />}
              <div className="editor-body">
                {ui.editorMode === 'wysiwyg' && doc.mode === 'markdown' ? (
                  <WysiwygEditor />
                ) : (
                  <RawEditor dark={dark} mode={doc.mode} fileName={doc.fileName} />
                )}
              </div>
            </section>
          )}
          {isSplit && (
            <div
              className="split-divider"
              role="separator"
              aria-orientation="vertical"
              onMouseDown={onDividerDown}
            />
          )}
          {showPreview && (
            <section className="pane pane--preview" style={isSplit ? { flex: '1 1 0' } : undefined}>
              <Preview source={previewSource} dark={dark} mode={doc.mode} language={doc.language} />
            </section>
          )}
        </main>
      </div>
      {!ui.focusMode && <StatusBar />}
    </div>
  )
}
