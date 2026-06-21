import { app, BrowserWindow, dialog } from 'electron'
import { writeFile, unlink } from 'node:fs/promises'
import { join } from 'node:path'
import type { PageSize } from './prefs'

export interface ExportResult {
  ok: boolean
  path?: string
  canceled?: boolean
  error?: string
}

/**
 * Render a fully self-contained HTML document to PDF using Electron's native
 * `printToPDF` (PRD §7.5.1). The HTML is loaded into a hidden, JavaScript-free
 * BrowserWindow so the export is sandboxed from the app and from any script in
 * the source document.
 */
export async function exportPdf(
  parent: BrowserWindow | null,
  exportHtml: string,
  defaultName: string,
  pageSize: PageSize
): Promise<ExportResult> {
  const dialogOpts = {
    title: 'Export as PDF',
    defaultPath: defaultName,
    filters: [{ name: 'PDF', extensions: ['pdf'] }]
  }
  const { canceled, filePath } = parent
    ? await dialog.showSaveDialog(parent, dialogOpts)
    : await dialog.showSaveDialog(dialogOpts)
  if (canceled || !filePath) return { ok: false, canceled: true }

  const tmpPath = join(app.getPath('temp'), `markflow-export-${Date.now()}.html`)
  const win = new BrowserWindow({
    show: false,
    webPreferences: { sandbox: true, javascript: false, offscreen: false }
  })

  try {
    await writeFile(tmpPath, exportHtml, 'utf8')
    await win.loadFile(tmpPath)
    const data = await win.webContents.printToPDF({
      pageSize,
      printBackground: true,
      margins: { top: 1, bottom: 1, left: 1, right: 1 } // inches (PRD §7.5.1)
    })
    await writeFile(filePath, data)
    return { ok: true, path: filePath }
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : String(err) }
  } finally {
    win.destroy()
    await unlink(tmpPath).catch(() => undefined)
  }
}
