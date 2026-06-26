# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project state

**MarkFlow** is a cross-platform (Windows + macOS) Electron desktop Markdown editor. **Phases 1 and 2 are built and verified** (TypeScript + electron-vite + electron-builder).

- **Phase 1 (reading):** Electron shell, secure preload bridge, file open (picker / drag-drop / OS association), markdown rendering into a sandboxed preview iframe, light/dark theming that follows the OS, native menus, PDF + HTML export.
- **Phase 2 (editing):** CodeMirror 6 raw editor (syntax highlight, line numbers, find/replace), TipTap WYSIWYG editor, **non-destructive Raw↔WYSIWYG switching**, formatting toolbar, resizable + 300ms-debounced split view, Save / Save As, and an unsaved-changes close guard.

**Enhancements (built, verified):** Mermaid diagrams, KaTeX math, Table-of-Contents sidebar (click-to-navigate), YAML frontmatter stripping, status bar (word count / reading time / last-modified), live reload (watch the open file for external edits), relative `.md` link navigation, parent-folder window subtitle, **window-to-front on file open** (`focusMainWindow` in `main/index.ts`), **zoom** (Cmd +/-/0 + top-bar control, webFrame-based via preload `setZoom`, persisted), and **code-file syntax highlighting** — opening `.sql`/`.py`/`.js`/etc. renders the file as a highlighted code block (`lib/fileType.ts` → `renderCode`) with the matching CodeMirror language in the raw editor; WYSIWYG and the markdown toolbar are suppressed for code files.

Remaining Phase 3 items: scroll sync in split view, focus-mode polish, auto-save, crash recovery, signed/notarized installers.

**`markflow-PRD.md` is the product source of truth** (functional requirements §7, architecture §10, tech stack §11, phasing §12). The implementation plan lives at `/Users/USER/.claude/plans/shiny-scribbling-stearns.md`.

## Commands

- `npm run dev` — launch the app with electron-vite HMR (main/preload/renderer).
- `npm run build` — typecheck then build all three bundles to `out/`.
- `npm test` — run the Vitest unit suite. Single file: `npx vitest run test/markdown.test.ts`; watch: `npm run test:watch`.
- `npm run smoke` — build, then boot a hidden Electron window and assert the app mounts, the preview renders into a sandboxed iframe, and `printToPDF` produces a valid PDF (`test/smoke-electron.mjs`).
- `npm run lint` / `npm run format` — ESLint / Prettier.
- `npm run typecheck` — `tsc --noEmit` for both the node (main+preload) and web (renderer) projects.
- `npm run pack:dir` / `dist:mac` / `dist:win` — electron-builder packaging.
- `node scripts/drive.mjs [file.md]` — launch and screenshot the real app via Playwright `_electron` (screenshots → `/tmp/shots/`). `scripts/drive-phase2.mjs` drives the editing flow.

Tests use **jsdom**, not happy-dom: DOMPurify (used by `lib/markdown.ts`) mangles output under happy-dom — it strips `<pre>` wrappers and drops task lists. Keep `vitest.config.ts` on jsdom.

The driver scripts launch the real app, which takes the **single-instance lock**. Two concurrent launches collide: the second instance quits instantly and the Playwright launch hangs. Pass a unique `--user-data-dir` (drive-phase2.mjs does this) and don't run two drivers at once.

## Electron install gotcha

The package manager's allow-scripts gate blocks Electron's `postinstall`, so a fresh `npm install` can leave `node_modules/electron` with a partial/corrupt `dist/` and no `path.txt` — `require('electron')` then throws "Electron failed to install correctly." The binary zip is usually already in `~/Library/Caches/electron/<hash>/`; finalize the install by extracting it into `node_modules/electron/dist/` and writing `node_modules/electron/path.txt` containing `Electron.app/Contents/MacOS/Electron`. Re-running `node node_modules/electron/install.js` is a silent no-op in this environment.

## Source layout

`src/main/` (Node): `index.ts` (lifecycle, window, single-instance, open-file/argv, CSP, close guard), `menu.ts` (native menus → `menu:command` IPC), `ipc.ts` (open/save/export/prefs handlers), `fileService.ts` (encoding + EOL), `prefs.ts` (electron-store), `pdfExport.ts` (`printToPDF` in a hidden JS-disabled window). `src/preload/` exposes `window.api` via `contextBridge` (typed in `index.d.ts`). `src/renderer/src/`: `store/` (Zustand `documentStore` = the single raw-markdown string, `uiStore`, `editorBridge`), `lib/` (`markdown.ts`, `previewStyles.ts`, `htmlExport.ts`, `toc.ts`, `editorExtensions.ts`, `useDebouncedValue.ts`), `components/` (`Preview` sandboxed iframe, `RawEditor` CodeMirror 6, `WysiwygEditor` TipTap, `Toolbar`, `TopBar`).

## Editor architecture (Phase 2)

Both editors bind to the one `documentStore.content` string. `RawEditor` (CodeMirror) writes on every change; `WysiwygEditor` (TipTap + `tiptap-markdown`) parses that string on mount and serializes back on edit — so toggling modes round-trips through the shared string and is naturally non-destructive. Crucially, loading content into either editor uses a `lastEmitted` ref + `setContent(..., false)` so a mode switch alone never marks the doc dirty. The **toolbar** is editor-agnostic: whichever editor is mounted registers its commands in `editorBridge`, and `Toolbar` calls them.

`tiptap-markdown` is configured `html: false` on purpose (`lib/editorExtensions.ts`): unsupported raw HTML is kept as **literal text** through the roundtrip rather than flattened to its text content (`html: true` silently drops the tags), satisfying PRD §7.2.3. `test/roundtrip.test.ts` guards this with a headless TipTap editor.

## Rendering pipeline (enhancements)

`lib/markdown.ts` (markdown-it) strips YAML frontmatter, renders KaTeX (`@vscode/markdown-it-katex`), highlights code, assigns heading slug ids, and emits ` ```mermaid ` blocks as `.mermaid-block` placeholders. `components/Preview.tsx` then rasterizes those placeholders to SVG via `lib/mermaidRender.ts` (Mermaid needs a DOM + scripts, so it runs in the **app context**, not the script-isolated iframe). Export (`lib/htmlExport.ts`) is async for the same reason.

KaTeX fonts are inlined as `data:` URIs in `lib/katexCss.ts` (generated by `scripts/gen-katex-css.mjs`, ~360 KB) so math renders in the iframe with `font-src data:` and **zero network**. Regenerate after upgrading katex: `node scripts/gen-katex-css.mjs`.

**Live reload:** `main/index.ts` `watchFile`s the open document (polling — survives atomic saves) and pushes `file:external-change`; the renderer reloads only when the doc isn't dirty. Opening a file (any path) moves the watch to it. **Relative links:** the preview bridge postMessages clicked hrefs to `App`, which calls `file:openRelative` (main resolves the sibling path) for `.md`/`.markdown`/`.txt`, or opens http(s) externally.

## Intended tech stack (PRD §11)

- **Shell:** Electron v30+ (main + renderer processes, IPC via `contextBridge`)
- **UI:** React 18, styled with **CSS Modules + CSS custom properties** (theme switching is done by swapping CSS variables, not conditional class trees)
- **State:** Zustand
- **Raw editor:** CodeMirror 6 (Markdown language support)
- **WYSIWYG editor:** TipTap 2 (ProseMirror) with Markdown serialize/deserialize
- **Preview rendering:** `markdown-it` + GFM plugins (tables, task lists, strikethrough) + highlight.js
- **PDF export:** Electron `webContents.printToPDF()` (renders the preview HTML — no headless browser, no external service)
- **HTML export:** custom inline-CSS generation (self-contained single file)
- **Preferences:** `electron-store` (JSON in OS user-data dir)
- **Packaging:** electron-builder — NSIS `.exe` (Windows), DMG Universal Binary (macOS)

## Architecture invariants

These are the rules that, if broken, cause the bugs the PRD is most concerned about. Preserve them in any implementation:

1. **Single source of truth = one raw Markdown string.** The document lives as a raw Markdown string in the Zustand store. The raw editor (CodeMirror), the WYSIWYG editor (TipTap), and the preview all read from and write to that one string. Do not let any editor hold its own divergent copy of the document.

2. **Mode switching is non-destructive in both directions** (PRD §7.2.3). WYSIWYG→Raw serializes back to clean Markdown with no loss; Raw→WYSIWYG parses and renders, and any unsupported syntax / raw HTML is shown as *literal text*, never silently dropped. Roundtrip fidelity is a hard requirement, not best-effort.

3. **Preview is rendered in a sandboxed `<iframe>`**, origin-isolated from the app. It runs `sandbox="allow-scripts"` *without* `allow-same-origin`, so the frame has an opaque origin and cannot reach app data. User content is still script-free (markdown-it `html: false` + DOMPurify); the **only** script is the trusted bridge in `components/Preview.tsx` (link interception + scroll-to-heading), gated by a fixed CSP nonce (`'nonce-mfpreview'`, allowed in both the app CSP in `main/index.ts` and the iframe's own meta CSP — `srcdoc` intersects the two). Don't add `allow-same-origin`, and keep the bridge minimal.

4. **Fully offline, zero network.** The app makes no network calls, has no telemetry, and must work with no internet. Don't add dependencies that phone home or fetch at runtime.

5. **Live preview is debounced at ~300ms** to avoid flicker while typing.

6. **Single file open at a time** in v1 (no tabs, no vault/multi-file project model — those are explicitly out of scope, PRD §5).

## Process boundary

Keep OS-facing work in the **main process**: native menus, file open/save dialogs, registering as the default `.md` handler, and PDF export (`printToPDF`). The **renderer** holds the React UI (TOC sidebar, editor panel, preview panel, toolbar, mode/view toggles). They communicate only over IPC through a `contextBridge` preload — do not enable `nodeIntegration` in the renderer.

## Scope discipline

PRD §5 lists explicit v1 non-goals (cloud sync, multi-file vaults, git/version history, collaboration, plugins, LaTeX math, Mermaid, presentation mode, Linux). Several are slated for v1.1 (§12 Phase 4). Don't pull post-v1 features forward without confirming with the user. Open design questions (license model, auto-update, code-signing certs, scroll-sync fidelity, HTML-in-WYSIWYG handling, image bundling in export, default PDF page size) are tracked in PRD §13 and remain unresolved.
