# MarkFlow

A clean, offline desktop Markdown reader and editor for macOS and Windows. Open a
`.md` file, read it with proper GitHub-flavored rendering, and export it to PDF —
no setup, no account, no cloud.

Built with Electron + React + TypeScript. See [`markflow-PRD.md`](./markflow-PRD.md)
for the full product spec.

## Status

**Phases 1 (reading) and 2 (editing) — complete and verified.**

Reading:
- Open files via picker (`Cmd/Ctrl+O`), drag-and-drop, or OS double-click association
- GitHub-flavored Markdown preview (tables, task lists, strikethrough, syntax-highlighted code) rendered in a sandboxed iframe
- **Mermaid diagrams** (flowcharts, sequence, ER, etc.) and **KaTeX math** ($inline$ and $$display$$), rendered fully offline
- **Table of Contents** sidebar with click-to-navigate (`Cmd/Ctrl+Shift+T`)
- **Live reload** — edit the file in any external editor and the preview updates
- **YAML frontmatter** is detected and stripped from the preview
- **Status bar** — word count, estimated reading time, last-modified date
- Click relative `.md` links to open sibling documents in-app
- Light / dark themes that follow the system appearance
- Editor / Preview / Split view modes
- Export to PDF (`Cmd/Ctrl+Shift+P`) and HTML
- Native menus; window title with unsaved-change indicator and parent-folder subtitle

Editing:
- **Raw editor** — CodeMirror 6 with Markdown syntax highlighting, line numbers, and find/replace (`Cmd/Ctrl+F`)
- **WYSIWYG editor** — TipTap rich-text editing of the same document
- **Non-destructive Raw↔WYSIWYG switching** (`Cmd/Ctrl+E`) — content round-trips through one Markdown source of truth; unsupported HTML is preserved as literal text
- Formatting toolbar (bold/italic/headings/lists/quote/link/code/table)
- Resizable, 300ms-debounced split view
- Save / Save As, with an unsaved-changes close guard

Phase 3 (TOC sidebar, scroll sync, focus-mode polish, auto-save, crash recovery,
signed installers) is upcoming.

## Develop

```bash
npm install        # see the Electron install note below if the app won't launch
npm run dev        # launch with hot reload
npm test           # unit tests (Vitest + jsdom)
npm run smoke      # build + headless Electron boot/PDF smoke test
npm run build      # typecheck + production bundles to out/
npm run pack:dir   # build an unpacked app with electron-builder
```

> **Electron install note:** if `npm run dev` fails with *"Electron failed to install
> correctly"*, the package manager blocked Electron's postinstall. Extract the cached
> zip from `~/Library/Caches/electron/<hash>/` into `node_modules/electron/dist/` and
> write `node_modules/electron/path.txt` containing
> `Electron.app/Contents/MacOS/Electron`.

## Architecture

The raw Markdown string is the **single source of truth** (Zustand `documentStore`);
the editor and preview both bind to it. OS-facing work (dialogs, menus, `printToPDF`)
lives in the main process; the renderer reaches it only through a `contextBridge`
preload (`window.api`). The preview renders sanitized HTML inside a fully sandboxed
iframe, so document content never executes in the app context. The app makes no
network requests.

## License

MIT
