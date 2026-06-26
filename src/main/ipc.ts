import { ipcMain, dialog, type BrowserWindow } from 'electron'
import { writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { readMarkdownFile, writeMarkdownFile, type Eol, type LoadedFile } from './fileService'
import { getPref, setPref, addRecentFile, type Preferences } from './prefs'
import { exportPdf, type ExportResult } from './pdfExport'

type GetWindow = () => BrowserWindow | null

const MARKDOWN_EXT = /\.(md|markdown|txt)$/i

/** Replace a filename's extension (e.g. notes.sql → notes.pdf). */
function swapExt(name: string, ext: string): string {
  return `${name.replace(/\.[^.]+$/, '')}.${ext}`
}

interface SaveArgs {
  path: string | null
  content: string
  eol: Eol
}

interface ExportArgs {
  html: string
  defaultName: string
}

/**
 * Register all renderer→main IPC handlers. `onRecentChanged` is invoked whenever
 * the recent-files list changes so the caller can rebuild the native menu.
 */
export function registerIpc(
  getWindow: GetWindow,
  onRecentChanged: () => void,
  onOpened: (filePath: string) => void
): void {
  const open = async (filePath: string): Promise<LoadedFile> => {
    const file = await readMarkdownFile(filePath)
    addRecentFile(filePath)
    onRecentChanged()
    onOpened(filePath)
    return file
  }

  ipcMain.handle('dialog:openFile', async (): Promise<LoadedFile | null> => {
    const win = getWindow()
    const result = win
      ? await dialog.showOpenDialog(win, openDialogOpts())
      : await dialog.showOpenDialog(openDialogOpts())
    if (result.canceled || result.filePaths.length === 0) return null
    return open(result.filePaths[0])
  })

  ipcMain.handle('file:read', (_e, filePath: string): Promise<LoadedFile> => open(filePath))

  // Open a Markdown file referenced by a relative link in the current document.
  ipcMain.handle(
    'file:openRelative',
    async (_e, basePath: string, href: string): Promise<LoadedFile | null> => {
      const clean = decodeURI(href.split(/[?#]/)[0])
      const target = resolve(dirname(basePath), clean)
      if (!MARKDOWN_EXT.test(target)) return null
      try {
        return await open(target)
      } catch {
        return null
      }
    }
  )

  ipcMain.handle(
    'file:save',
    async (_e, args: SaveArgs): Promise<{ ok: boolean; path?: string; canceled?: boolean }> => {
      let target = args.path
      if (!target) {
        const win = getWindow()
        const opts = {
          filters: [{ name: 'Markdown', extensions: ['md', 'markdown'] }],
          defaultPath: 'Untitled.md'
        }
        const res = win
          ? await dialog.showSaveDialog(win, opts)
          : await dialog.showSaveDialog(opts)
        if (res.canceled || !res.filePath) return { ok: false, canceled: true }
        target = res.filePath
      }
      await writeMarkdownFile(target, args.content, args.eol)
      addRecentFile(target)
      onRecentChanged()
      return { ok: true, path: target }
    }
  )

  ipcMain.handle('export:pdf', (_e, args: ExportArgs): Promise<ExportResult> => {
    return exportPdf(getWindow(), args.html, swapExt(args.defaultName, 'pdf'), getPref('pdfPageSize'))
  })

  ipcMain.handle('export:html', async (_e, args: ExportArgs): Promise<ExportResult> => {
    const win = getWindow()
    const opts = {
      title: 'Export as HTML',
      defaultPath: swapExt(args.defaultName, 'html'),
      filters: [{ name: 'HTML', extensions: ['html'] }]
    }
    const res = win ? await dialog.showSaveDialog(win, opts) : await dialog.showSaveDialog(opts)
    if (res.canceled || !res.filePath) return { ok: false, canceled: true }
    try {
      await writeFile(res.filePath, args.html, 'utf8')
      return { ok: true, path: res.filePath }
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : String(err) }
    }
  })

  ipcMain.handle('prefs:get', (_e, key: keyof Preferences) => getPref(key))
  ipcMain.handle('prefs:set', (_e, key: keyof Preferences, value: Preferences[keyof Preferences]) => {
    setPref(key, value as never)
    return true
  })
}

function openDialogOpts() {
  return {
    properties: ['openFile' as const],
    filters: [
      { name: 'Markdown & Text', extensions: ['md', 'markdown', 'mdown', 'mkd', 'txt'] },
      {
        name: 'Code',
        extensions: [
          'sql', 'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'json', 'py', 'rb', 'php', 'go',
          'rs', 'java', 'kt', 'swift', 'c', 'h', 'cpp', 'cc', 'hpp', 'cs', 'sh', 'bash',
          'css', 'scss', 'less', 'html', 'xml', 'yaml', 'yml', 'toml', 'ini', 'r', 'lua',
          'pl', 'dart', 'scala', 'diff', 'graphql'
        ]
      },
      { name: 'All Files', extensions: ['*'] }
    ]
  }
}
