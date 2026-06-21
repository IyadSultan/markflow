# Product Requirements Document  
## MarkFlow — Desktop Markdown Editor  
**Version:** 1.0  
**Author:** Iyad Sultan  
**Date:** June 2026  
**Status:** Draft  

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement](#2-problem-statement)
3. [Target Users](#3-target-users)
4. [Goals and Success Metrics](#4-goals-and-success-metrics)
5. [Out of Scope — v1](#5-out-of-scope--v1)
6. [Constraints](#6-constraints)
7. [Functional Requirements](#7-functional-requirements)
   - 7.1 File Management
   - 7.2 Editor Modes
   - 7.3 View Modes
   - 7.4 Formatting Toolbar
   - 7.5 Export
   - 7.6 Table of Contents Sidebar
   - 7.7 Theming
   - 7.8 OS Integration
   - 7.9 Keyboard Shortcuts
8. [Non-Functional Requirements](#8-non-functional-requirements)
9. [UX & Design Principles](#9-ux--design-principles)
10. [Architecture Overview](#10-architecture-overview)
11. [Technology Stack](#11-technology-stack)
12. [Milestones and Phasing](#12-milestones-and-phasing)
13. [Open Questions](#13-open-questions)

---

## 1. Executive Summary

**MarkFlow** is a native desktop application for Windows and macOS that serves as the default system application for opening, reading, editing, and exporting Markdown (`.md`) files. It combines the power of a raw markdown editor with a WYSIWYG (rich-text) editing mode, seamless live preview, and clean document export to PDF and HTML — all in a polished, distraction-free interface.

The app is built with Electron so a single codebase ships installable binaries on both target platforms. It integrates with the OS file system natively (file picker, drag-and-drop, double-click to open, register as default `.md` handler).

---

## 2. Problem Statement

Markdown files are widely used for documentation, notes, research, and writing, but the experience of reading and editing them on desktop is fragmented:

- **Raw text editors** (Notepad, VS Code) show the markdown syntax, not the rendered output — making them unsuitable for reading and sharing.
- **Online tools** (HackMD, Notion, StackEdit) require a browser and internet access, and do not integrate with the local file system.
- **Specialized tools** (Typora, Obsidian) are either expensive, complex to configure, or locked into a proprietary vault ecosystem.
- **Preview-only tools** do not allow editing in place.

There is no free, clean, cross-platform desktop app that does all of: open a `.md` file with a double-click, let you read it with proper rendering, edit it in either raw or rich-text mode, and export it to PDF — without setup friction.

MarkFlow fills this gap.

---

## 3. Target Users

| Persona | Description | Primary Use |
|---|---|---|
| **Clinical researcher / academic** | Writes manuscripts, notes, protocols in Markdown | Read, edit, export to PDF for submission |
| **Technical writer / developer** | Maintains README files, documentation | Raw edit with live preview split view |
| **Non-technical knowledge worker** | Receives `.md` files, doesn't know Markdown syntax | Open and read; WYSIWYG edit; export |
| **Student / educator** | Notes, lecture materials, assignments | Write in WYSIWYG; export to PDF |

**Primary persona for v1:** A user who already has `.md` files on their computer, wants to open them quickly, read them cleanly, optionally edit them, and export to PDF — without installing VS Code or paying for Typora.

---

## 4. Goals and Success Metrics

### Goals

1. Be installable in under 2 minutes on Windows and macOS.
2. Open any valid `.md` file (including large files, files with complex tables or code blocks) within 1 second.
3. Provide a reading experience that is visually clean and equivalent to a rendered GitHub README.
4. Allow editing in both raw Markdown and WYSIWYG modes without data loss or syntax corruption when switching.
5. Export pixel-accurate, publication-quality PDF.
6. Register as the default OS application for `.md` files after install.

### Success Metrics

| Metric | Target |
|---|---|
| App install-to-first-file-open time | ≤ 2 minutes |
| File open latency (files up to 1 MB) | ≤ 1 second |
| Switching between editor modes | Zero data loss in 100% of switches |
| PDF export fidelity | Matches preview rendering visually |
| Crash rate | < 1 crash per 100 hours of use |
| Supported Markdown spec | CommonMark + GitHub Flavored Markdown (GFM) |

---

## 5. Out of Scope — v1

The following are explicitly excluded from v1 to keep scope manageable:

- **Cloud sync** (Dropbox, Google Drive, iCloud integration) — local files only
- **Multi-file project / vault management** (Obsidian-style folders) — single-file workflow only
- **Version history / Git integration** — no undo history beyond session
- **Collaboration / real-time co-editing** — single user
- **Mobile app** (iOS / Android)
- **Plugin / extension system**
- **Markdown linting or style enforcement**
- **Image editing** (images can be rendered but not embedded by drag from outside)
- **LaTeX math rendering** — [TBD for v1.1]
- **Presentation mode** (Marp / Reveal.js style) — [TBD for v1.1]
- **Linux support** — [TBD for v1.1]

---

## 6. Constraints

| Constraint | Detail |
|---|---|
| **Platforms** | Windows 10/11 (x64) and macOS 12+ (Intel + Apple Silicon) |
| **Framework** | Electron (cross-platform, single codebase) |
| **Distribution** | Installable binary: `.exe` installer (Windows), `.dmg` (macOS) |
| **File system** | Local files only; no cloud storage in v1 |
| **Offline** | Must work fully offline — no external API calls |
| **File format** | `.md` and `.markdown` extensions; read/write `.txt` as well |
| **License** | [TBD — open source MIT or proprietary] |
| **Installer size** | Target < 150 MB installed (Electron baseline ~80 MB) |

---

## 7. Functional Requirements

### 7.1 File Management

#### 7.1.1 Open File
- Menu: **File → Open** (Cmd/Ctrl + O) opens a native OS file picker filtered to `.md`, `.markdown`, `.txt`.
- **Drag and drop:** User can drag a `.md` file onto the app window to open it.
- **Double-click from OS:** When MarkFlow is registered as the default `.md` handler, double-clicking a file in Finder or Explorer opens it directly in MarkFlow.
- **Recent files:** **File → Open Recent** shows the last 10 opened files with full paths.
- Only one file is open at a time in v1 (no tabs).

#### 7.1.2 New File
- Menu: **File → New** (Cmd/Ctrl + N) opens a blank unsaved document with a starter template:
  ```
  # Untitled Document
  
  Start writing here.
  ```

#### 7.1.3 Save
- **File → Save** (Cmd/Ctrl + S): Saves to the current file path. If the file has never been saved, falls through to Save As.
- **File → Save As** (Cmd/Ctrl + Shift + S): Opens a native save dialog with `.md` as default extension.
- **Unsaved change indicator:** The window title appends `•` (e.g., `notes.md •`) when there are unsaved changes.
- **Close guard:** If the user tries to close with unsaved changes, a system dialog asks: **"Save changes to [filename] before closing?"** with options: Save / Don't Save / Cancel.

#### 7.1.4 Auto-Save (optional, user-configurable)
- A toggle in Settings: **Auto-save every [30 / 60 / 120] seconds**.
- Default: off.

---

### 7.2 Editor Modes

The editing experience has two distinct modes, toggled via a button in the toolbar or via shortcut (Cmd/Ctrl + E).

#### 7.2.1 Raw Markdown Editor Mode
- Displays the raw `.md` source text in a monospaced code editor (CodeMirror 6).
- **Syntax highlighting:** Markdown tokens are color-highlighted (headings in bold, bold/italic in styled fonts, code blocks in a distinct background, links underlined, etc.).
- **Line numbers:** Displayed on the left gutter; toggleable in settings.
- **Word wrap:** On by default; toggleable.
- **Find & Replace:** Cmd/Ctrl + F opens an inline find bar. Cmd/Ctrl + H opens find-and-replace.
- **Font size:** Configurable in Settings (default: 14px monospace).

#### 7.2.2 WYSIWYG (Rich Text) Editor Mode
- Displays the document as rendered Markdown — headings appear big, bold text appears bold, lists appear as visual bullets — while still editing markdown under the hood.
- Implemented using **TipTap** (or ProseMirror) with a Markdown serializer/deserializer.
- The user never sees raw markdown syntax in this mode.
- **Supported rich elements:**
  - Headings H1–H6 (via toolbar or `#` shortcut)
  - Bold, Italic, Strikethrough, Code (inline)
  - Ordered and unordered lists
  - Block quotes
  - Code blocks (with language selector)
  - Horizontal rule
  - Links (click to edit URL)
  - Images (rendered in place; not editable in v1)
  - Tables (insert, add/remove rows and columns)
- **Typing shortcuts (auto-convert in WYSIWYG):**
  - `##` + space → H2
  - `**text**` → bold
  - `- ` → unordered list item
  - `1. ` → ordered list item
  - `> ` → blockquote
  - `` ` `` → inline code
  - ` ``` ` + Enter → code block

#### 7.2.3 Mode Switching — Data Integrity Rules
- Switching from WYSIWYG → Raw: The document is serialized back to clean Markdown text. No content is lost. Formatting is preserved.
- Switching from Raw → WYSIWYG: The raw Markdown is parsed and rendered. If the file contains valid Markdown, it renders correctly. If it contains custom syntax or HTML tags not supported by the WYSIWYG renderer, those are shown as literal text (not silently deleted).
- Switching is **non-destructive in both directions** — the user can toggle freely without losing content.

---

### 7.3 View Modes

Three layout modes, accessible from the **View** menu or toolbar icon group.

#### 7.3.1 Editor Only
- Full window occupied by the editor (raw or WYSIWYG).
- No preview panel.
- Best for writing-focused sessions.

#### 7.3.2 Preview Only
- Full window shows the rendered HTML preview of the document.
- No editing cursor visible.
- Best for reading.
- Content is read-only in this mode (user must switch to an editor mode to edit).

#### 7.3.3 Split View (Editor + Preview)
- Window is divided 50/50 (default, resizable via drag) between editor on the left and live preview on the right.
- Preview updates in real time as the user types (debounced at 300ms to avoid flicker).
- The divider between panels is draggable to resize the split ratio.
- Scroll sync: scrolling the editor scrolls the preview to the corresponding position, and vice versa.

#### 7.3.4 Focus / Distraction-Free Mode
- Shortcut: F11 or Cmd/Ctrl + Shift + F.
- Hides the menu bar, toolbar, sidebar, and status bar.
- Editor or preview centered with max-width of ~720px and generous margins.
- Esc or the same shortcut exits focus mode.

---

### 7.4 Formatting Toolbar

A toolbar appears above the editor (hidden in Preview-only and Focus modes). Toolbar buttons apply formatting at cursor position or around selected text.

| Button | Action | Keyboard Shortcut |
|---|---|---|
| **B** | Bold | Cmd/Ctrl + B |
| *I* | Italic | Cmd/Ctrl + I |
| ~~S~~ | Strikethrough | Cmd/Ctrl + Shift + X |
| `<>` | Inline code | Cmd/Ctrl + ` |
| H1 / H2 / H3 | Heading level | — |
| • List | Unordered list | Cmd/Ctrl + Shift + U |
| 1. List | Ordered list | Cmd/Ctrl + Shift + O |
| " Quote | Blockquote | Cmd/Ctrl + Shift + . |
| --- | Horizontal rule | — |
| 🔗 | Insert/edit link | Cmd/Ctrl + K |
| 🖼 | Insert image (by path) | — |
| ⬜ Table | Insert table | — |
| ```  | Code block | — |

In **Raw mode**, toolbar buttons insert the appropriate Markdown syntax around the selected text.  
In **WYSIWYG mode**, toolbar buttons apply the formatting directly to the rendered element.

---

### 7.5 Export

#### 7.5.1 Export to PDF
- Menu: **File → Export → Export as PDF** (Cmd/Ctrl + Shift + P).
- Uses Electron's built-in `webContents.printToPDF()` method, which renders the preview HTML to a PDF.
- A native Save dialog opens for the user to choose the destination and filename (default: same name as the `.md` file, with `.pdf` extension).
- PDF renders with:
  - All heading styles, bold, italic, code blocks, tables, and images as they appear in the preview.
  - A4 or Letter page size (configurable in Settings, default: A4).
  - 1-inch margins.
  - Page numbers in the footer (optional, toggleable in Settings).
  - Code blocks with syntax-highlighted monospace font.

#### 7.5.2 Export to HTML
- Menu: **File → Export → Export as HTML** (Cmd/Ctrl + Shift + H).
- Produces a **self-contained, single HTML file** with all CSS inlined — no external dependencies.
- Styled to match the app's current theme (light or dark).
- Suitable for sharing, embedding in websites, or archiving.

#### 7.5.3 Copy as HTML
- Menu: **Edit → Copy as HTML**.
- Copies the rendered HTML of the entire document (or selected content) to the clipboard — useful for pasting into email clients, CMS platforms, or documentation tools.

---

### 7.6 Table of Contents Sidebar

- A collapsible left sidebar showing an auto-generated **Table of Contents** extracted from the document's headings (H1–H4).
- Updates live as the user edits.
- Clicking a heading in the TOC scrolls the editor and/or preview to the corresponding section.
- Toggle: View menu → **Show Table of Contents** (Cmd/Ctrl + Shift + T), or a sidebar icon in the toolbar.
- If the document has no headings, the sidebar shows: *"No headings found — add a `# Heading` to generate a table of contents."*

---

### 7.7 Theming

#### 7.7.1 Light Mode
- White background, dark text, subtle gray borders.
- Preview styled to match GitHub Markdown rendering (clean, readable, sans-serif body text).

#### 7.7.2 Dark Mode
- Dark gray / near-black background (`#1e1e1e`), light text.
- Code blocks in a darker shade with appropriate contrast.
- Preview renders on a dark background with light text.

#### 7.7.3 Theme Toggle
- Top menu: **View → Toggle Dark Mode** or a sun/moon icon in the toolbar.
- Default: follows the OS system appearance (auto light/dark).
- User preference is persisted across sessions.

#### 7.7.4 Preview Typography
- Body font: system-ui / Inter (configurable in Settings).
- Code font: JetBrains Mono or Fira Code (configurable in Settings).
- Font size: 15px body default (configurable, range 12–22px).
- Line height: 1.6 for body, 1.4 for code blocks.
- Max content width in preview: 760px centered.

---

### 7.8 OS Integration

#### 7.8.1 Register as Default `.md` Handler
- During installation, MarkFlow registers itself as the **default application for `.md` and `.markdown` files** on both Windows and macOS.
- On Windows: registry keys set in the NSIS/WiX installer.
- On macOS: `Info.plist` declares the UTI `net.daringfireball.markdown`.
- The user can always override this in OS settings.

#### 7.8.2 Drag and Drop
- A `.md` file dragged onto the app window (or its Dock/Taskbar icon) opens it.
- If a file is currently open with unsaved changes, the close guard dialog appears first.

#### 7.8.3 Window Title
- Format: `[filename] — MarkFlow` when a file is open.
- Appends `•` when there are unsaved changes: `[filename] • — MarkFlow`.
- Shows `Untitled — MarkFlow` for a new unsaved file.

#### 7.8.4 Native Menus
- Full native menu bar on both platforms with standard menu structure:
  - **File:** New, Open, Open Recent, Save, Save As, Export (submenu), Close
  - **Edit:** Undo, Redo, Cut, Copy, Paste, Copy as HTML, Find, Find and Replace, Select All
  - **View:** Editor Only, Preview Only, Split View, Focus Mode, Show Table of Contents, Toggle Dark Mode, Zoom In/Out/Reset
  - **Help:** About MarkFlow, Keyboard Shortcuts, Report a Bug

#### 7.8.5 System Tray / Dock
- App icon in macOS Dock and Windows Taskbar.
- No background/tray process — app quits when the window is closed.

---

### 7.9 Keyboard Shortcuts

| Action | Windows | macOS |
|---|---|---|
| New file | Ctrl + N | Cmd + N |
| Open file | Ctrl + O | Cmd + O |
| Save | Ctrl + S | Cmd + S |
| Save As | Ctrl + Shift + S | Cmd + Shift + S |
| Export PDF | Ctrl + Shift + P | Cmd + Shift + P |
| Export HTML | Ctrl + Shift + H | Cmd + Shift + H |
| Toggle editor mode (Raw ↔ WYSIWYG) | Ctrl + E | Cmd + E |
| View: Editor Only | Ctrl + 1 | Cmd + 1 |
| View: Preview Only | Ctrl + 2 | Cmd + 2 |
| View: Split | Ctrl + 3 | Cmd + 3 |
| Focus mode | F11 | Cmd + Shift + F |
| Toggle TOC sidebar | Ctrl + Shift + T | Cmd + Shift + T |
| Toggle dark mode | Ctrl + Shift + D | Cmd + Shift + D |
| Find | Ctrl + F | Cmd + F |
| Find & Replace | Ctrl + H | Cmd + H |
| Bold | Ctrl + B | Cmd + B |
| Italic | Ctrl + I | Cmd + I |
| Insert link | Ctrl + K | Cmd + K |
| Zoom in | Ctrl + = | Cmd + = |
| Zoom out | Ctrl + - | Cmd + - |
| Zoom reset | Ctrl + 0 | Cmd + 0 |
| Close / Quit | Alt + F4 | Cmd + Q |

---

## 8. Non-Functional Requirements

### 8.1 Performance

| Scenario | Requirement |
|---|---|
| File open (≤ 1 MB) | ≤ 1 second from file selection to rendered preview |
| Typing latency (editor → preview refresh) | ≤ 300ms debounced; typing feels instant |
| App cold launch (first launch after install) | ≤ 3 seconds |
| App warm launch (subsequent launches) | ≤ 1.5 seconds |
| PDF export | ≤ 5 seconds for a 10,000-word document |
| Memory usage (idle) | ≤ 200 MB RAM |

### 8.2 Reliability

- Zero data loss on: mode switch, crash recovery, unexpected close.
- On crash recovery: the app attempts to restore the last in-memory state of the document from a local temp file on next launch, prompting the user to recover.

### 8.3 Compatibility

- **Windows:** Windows 10 (build 1903+) and Windows 11, x64 architecture.
- **macOS:** macOS 12 Monterey and later, Intel x64 and Apple Silicon (Universal Binary).
- **File encoding:** UTF-8 (primary), with fallback detection for UTF-16 and Latin-1.
- **Line endings:** CRLF (Windows) and LF (macOS/Linux) both accepted; saved in the OS-native format by default, configurable.

### 8.4 Accessibility

- All interactive elements reachable by keyboard.
- Screen reader compatibility via ARIA labels on toolbar buttons.
- Minimum color contrast ratio 4.5:1 (WCAG AA) in both light and dark themes.
- Font size is configurable (helps users with visual impairment).
- Respects system **Reduce Motion** preference (disables animations).

### 8.5 Security

- No network connections initiated by the app (fully offline).
- No telemetry or analytics in v1.
- File system access limited to user-opened files — no background file scanning.
- No auto-execution of scripts embedded in Markdown files.

### 8.6 Installer

- **Windows:** NSIS or Squirrel installer producing a `.exe` setup file. Signed with a code-signing certificate.
- **macOS:** `.dmg` disk image with drag-to-Applications install. Signed and notarized with Apple Developer certificate.
- Installer size target: ≤ 120 MB.
- Silent install option (for enterprise deployment): `MarkFlow-Setup.exe /S` on Windows.

---

## 9. UX & Design Principles

1. **Zero friction to reading.** A user who double-clicks a `.md` file should see beautiful rendered content immediately — no setup, no configuration required on first launch.

2. **The editor serves the content.** Toolbars and sidebars stay out of the way. The document takes 90% of the screen real estate. UI chrome is minimal and quiet.

3. **No surprises when switching modes.** Switching between Raw and WYSIWYG, or between view modes, must feel safe. The user should never wonder "did that change something?" The content is always the same.

4. **Native feel on both platforms.** On macOS, use the native title bar with traffic light buttons. On Windows, use the standard Windows chrome. Menus follow platform conventions (macOS menu bar at top of screen; Windows menu bar inside window).

5. **Dark mode is first-class, not an afterthought.** Both themes are designed with equal care. Dark mode follows the OS preference automatically.

6. **Export is not an afterthought.** PDF export should produce output the user would be comfortable sharing professionally — proper fonts, proper code block rendering, correct page breaks.

---

## 10. Architecture Overview

```
┌─────────────────────────────────────────────────────────┐
│                    Electron Main Process                 │
│  - Native menus, file dialogs, OS integration           │
│  - IPC handlers (open, save, export, preferences)       │
│  - PDF export via webContents.printToPDF()              │
│  - Register as default .md handler                      │
└──────────────────────┬──────────────────────────────────┘
                       │ IPC (contextBridge)
┌──────────────────────▼──────────────────────────────────┐
│                   Electron Renderer Process              │
│  (Chromium window — the app UI)                         │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │              React Application                   │   │
│  │                                                  │   │
│  │  ┌────────────┐  ┌──────────┐  ┌─────────────┐ │   │
│  │  │ TOC        │  │ Editor   │  │  Preview    │ │   │
│  │  │ Sidebar    │  │ Panel    │  │  Panel      │ │   │
│  │  │            │  │          │  │             │ │   │
│  │  │ (headings  │  │ Raw mode:│  │ markdown-it │ │   │
│  │  │  extracted │  │ CodeMirror│ │ → HTML      │ │   │
│  │  │  from AST) │  │          │  │ rendered in │ │   │
│  │  │            │  │ WYSIWYG: │  │ sandboxed   │ │   │
│  │  │            │  │ TipTap   │  │ iframe      │ │   │
│  │  └────────────┘  └──────────┘  └─────────────┘ │   │
│  │                                                  │   │
│  │  ┌──────────────────────────────────────────┐   │   │
│  │  │  Toolbar  │  Mode Toggle  │  View Toggle │   │   │
│  │  └──────────────────────────────────────────┘   │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

**Key architectural decisions:**

- **Preview rendered in a sandboxed `<webview>` or `<iframe>`** to isolate user content from the app's own JS context (security).
- **Single source of truth:** Document content is stored as raw Markdown string in a React state store (Zustand). Both the raw editor and WYSIWYG editor read from and write to this string. The preview always renders from this string.
- **Markdown parser:** `markdown-it` with GFM extensions (tables, task lists, strikethrough), highlight.js for code block syntax highlighting.
- **Preferences** stored in `electron-store` (JSON file in OS user data directory). Persists: theme, font size, auto-save interval, last opened file, window size/position.

---

## 11. Technology Stack

| Layer | Technology | Rationale |
|---|---|---|
| **Desktop shell** | Electron v30+ | Only mature cross-platform desktop framework; single codebase for Win + Mac |
| **UI framework** | React 18 | Component model fits the panel-based layout well |
| **State management** | Zustand | Lightweight; good for a document-centric single-file app |
| **Raw markdown editor** | CodeMirror 6 | Best-in-class code editor; has first-class Markdown language support and syntax highlighting |
| **WYSIWYG editor** | TipTap 2 (ProseMirror-based) | Mature rich text editor; supports Markdown serialization/deserialization; actively maintained |
| **Markdown parser** | markdown-it + GFM plugins | Fast, spec-compliant CommonMark + GFM; extensible |
| **Syntax highlighting** | highlight.js | Integrated with markdown-it; 180+ language support |
| **PDF export** | Electron `printToPDF` | Native; no external dependency; renders exactly what the preview shows |
| **HTML export** | Inline CSS generation (custom) | Simple; self-contained output |
| **Preferences storage** | electron-store | Simple key-value JSON; well-maintained |
| **Installer (Windows)** | electron-builder (NSIS) | Standard Electron packaging workflow |
| **Installer (macOS)** | electron-builder (DMG) | Standard; supports Universal Binary for Apple Silicon |
| **CSS** | CSS Modules + CSS variables | Scoped styles; easy theme switching via CSS custom properties |

---

## 12. Milestones and Phasing

### Phase 1 — Core Reading App (v0.5, internal alpha)
**Goal:** Open a `.md` file, read it cleanly, export to PDF.

- [ ] Electron shell, React app scaffold
- [ ] File open via picker and drag-and-drop
- [ ] Preview-only view with markdown-it rendering
- [ ] Light + dark theme
- [ ] PDF export
- [ ] Register as `.md` default handler (installer)
- [ ] Basic native menu (File, View, Help)

**Exit criteria:** A user can double-click a `.md` file, read it, and export to PDF.

---

### Phase 2 — Editing (v0.8, beta)
**Goal:** Add full editing capability.

- [ ] Raw Markdown editor (CodeMirror 6) with syntax highlighting
- [ ] WYSIWYG editor (TipTap) with Markdown serialization
- [ ] Mode toggle (Raw ↔ WYSIWYG)
- [ ] View mode toggle (Editor / Preview / Split)
- [ ] Formatting toolbar
- [ ] Save, Save As, unsaved change indicator, close guard
- [ ] Find & Replace
- [ ] New file, Recent files

**Exit criteria:** A user can open, edit in both modes, save, and switch views.

---

### Phase 3 — Polish and Distribution (v1.0, public release)
**Goal:** Production quality, full feature set, installable distribution.

- [ ] Table of Contents sidebar with click-to-navigate
- [ ] Scroll sync in split view
- [ ] Focus / distraction-free mode
- [ ] HTML export
- [ ] Auto-save option
- [ ] Crash recovery from temp file
- [ ] All keyboard shortcuts documented and functional
- [ ] Accessibility audit (WCAG AA)
- [ ] Signed + notarized macOS build
- [ ] Code-signed Windows installer
- [ ] Full QA on Windows 10, Windows 11, macOS Intel, macOS Apple Silicon

**Exit criteria:** Stable, signed, cross-platform installers published; all v1 features working.

---

### Phase 4 — v1.1 Enhancements (post-launch)
Pending user feedback:
- [ ] LaTeX / KaTeX math rendering (`$...$` and `$$...$$`)
- [ ] Mermaid diagram rendering (flowcharts, sequence diagrams)
- [ ] Linux support (AppImage)
- [ ] Tab support (multiple files open)
- [ ] Custom CSS themes (user-defined preview styles)
- [ ] Presentation mode (Marp-compatible)

---

## 13. Open Questions

| # | Question | Owner | Required For |
|---|---|---|---|
| 1 | **License model:** Will MarkFlow be open-source (MIT) or a paid/freemium product? This affects distribution, code-signing certificates, and update infrastructure. | Iyad | Phase 3 |
| 2 | **Auto-update:** Should the app check for and install updates automatically (Squirrel / electron-updater)? If yes, requires a release server or GitHub Releases. | Iyad | Phase 3 |
| 3 | **Code-signing certificates:** A valid Apple Developer account ($99/year) is required for macOS notarization. A Windows EV certificate (~$300–$500/year) is needed for trusted Windows installer. Are these in place? | Iyad | Phase 3 |
| 4 | **Scroll sync algorithm:** Precise scroll sync in split view is non-trivial for long documents with images. Acceptable to ship with approximate/heading-based sync in v1, or is pixel-accurate sync required? | Engineering | Phase 2 |
| 5 | **WYSIWYG ↔ Raw roundtrip fidelity for edge cases:** How should the app handle raw Markdown containing HTML tags (e.g., `<details>`, `<summary>`) or custom directives when switching to WYSIWYG mode? Options: (a) show as literal text, (b) render as-is, (c) warn the user. | Iyad | Phase 2 |
| 6 | **Image handling in export:** Images referenced by relative path (`![](./diagram.png)`) render correctly in preview and PDF only if the file is in the same directory. Should the app bundle referenced images into the PDF/HTML output? | Engineering | Phase 3 |
| 7 | **Default page size for PDF:** A4 (210×297mm) is assumed. Confirm whether Letter (8.5×11in) should be the default for the Windows build targeting US users. | Iyad | Phase 3 |

---

*Document ends. Next step: review open questions, confirm license model, then proceed to Phase 1 scaffolding.*
