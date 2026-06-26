import { app, BrowserWindow, dialog, ipcMain, nativeTheme, session, shell } from 'electron'
import { join } from 'node:path'
import { watchFile, unwatchFile, existsSync, statSync } from 'node:fs'
import { registerIpc } from './ipc'
import { buildMenu } from './menu'
import { readMarkdownFile } from './fileService'
import { getPref, setPref, addRecentFile } from './prefs'

let mainWindow: BrowserWindow | null = null
let pendingFile: string | null = null
let boundsTimer: NodeJS.Timeout | null = null
let watchedPath: string | null = null

// Close-guard state mirrored from the renderer (PRD §7.1.3).
let docDirty = false
let docName = 'Untitled'
let forceClose = false

const isDev = !!process.env['ELECTRON_RENDERER_URL']

/** Find an opened-file path among process arguments (Windows/Linux open-with).
 *  Skips argv[0] (the executable) and flags; matches the first existing file. */
function fileFromArgv(argv: string[]): string | null {
  return (
    argv.slice(1).find((a) => {
      if (a.startsWith('-')) return false
      try {
        return existsSync(a) && statSync(a).isFile()
      } catch {
        return false
      }
    }) ?? null
  )
}

/** Restore + raise + focus the window so opening a file always brings the app
 *  to the foreground (not left in the Dock/taskbar). */
function focusMainWindow(): void {
  if (!mainWindow) return
  if (mainWindow.isMinimized()) mainWindow.restore()
  if (!mainWindow.isVisible()) mainWindow.show()
  mainWindow.focus()
  if (process.platform === 'darwin') app.focus({ steal: true })
}

// macOS delivers the "open with" path via this event, often before `ready`.
app.on('open-file', (event, filePath) => {
  event.preventDefault()
  if (mainWindow) {
    focusMainWindow()
    sendFileToRenderer(filePath)
  } else {
    pendingFile = filePath
  }
})

if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  app.on('second-instance', (_e, argv) => {
    if (!mainWindow) return
    focusMainWindow()
    const file = fileFromArgv(argv)
    if (file) sendFileToRenderer(file)
  })

  app.whenReady().then(() => {
    applyContentSecurityPolicy()
    pendingFile = pendingFile ?? fileFromArgv(process.argv)

    createWindow()
    registerIpc(() => mainWindow, () => buildMenu(() => mainWindow), onFileOpened)
    buildMenu(() => mainWindow)
    registerWindowIpc()

    nativeTheme.on('updated', () => {
      mainWindow?.webContents.send('theme:system-updated', nativeTheme.shouldUseDarkColors)
    })

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })

  app.on('window-all-closed', () => {
    if (!isMac()) app.quit()
  })
}

function isMac(): boolean {
  return process.platform === 'darwin'
}

/** Receive dirty/filename state from the renderer, the post-save close confirm,
 *  and the represented-file request (macOS proxy icon). */
function registerWindowIpc(): void {
  ipcMain.on('doc:state', (_e, state: { isDirty: boolean; fileName: string }) => {
    docDirty = state.isDirty
    docName = state.fileName
  })
  ipcMain.handle('app:confirmClose', () => {
    forceClose = true
    mainWindow?.close()
  })
  ipcMain.on('window:setRepresentedFile', (_e, filePath: string) => {
    if (process.platform === 'darwin') mainWindow?.setRepresentedFilename(filePath || '')
  })
  ipcMain.on('shell:openExternal', (_e, url: string) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url)
  })
}

/** Called whenever a file is opened: watch it on disk for external edits (live reload). */
function onFileOpened(filePath: string): void {
  if (watchedPath === filePath) return
  if (watchedPath) unwatchFile(watchedPath)
  watchedPath = filePath
  // Polling (watchFile) survives atomic saves (write-temp + rename) that other
  // editors use, which break inode-based fs.watch.
  watchFile(filePath, { interval: 1000 }, (curr, prev) => {
    if (curr.mtimeMs === prev.mtimeMs || curr.mtimeMs === 0) return
    readMarkdownFile(filePath)
      .then((file) => mainWindow?.webContents.send('file:external-change', file))
      .catch(() => undefined)
  })
}

function createWindow(): void {
  const bounds = getPref('windowBounds')
  mainWindow = new BrowserWindow({
    width: bounds.width,
    height: bounds.height,
    x: bounds.x,
    y: bounds.y,
    minWidth: 600,
    minHeight: 420,
    show: false,
    backgroundColor: nativeTheme.shouldUseDarkColors ? '#1e1e1e' : '#ffffff',
    titleBarStyle: isMac() ? 'hiddenInset' : 'default',
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: true
    }
  })

  mainWindow.on('ready-to-show', () => {
    mainWindow?.show()
    mainWindow?.webContents.send('theme:system-updated', nativeTheme.shouldUseDarkColors)
    if (pendingFile) {
      focusMainWindow()
      sendFileToRenderer(pendingFile)
      pendingFile = null
    }
  })

  mainWindow.on('resize', persistBounds)
  mainWindow.on('move', persistBounds)
  mainWindow.on('closed', () => {
    mainWindow = null
  })

  // Unsaved-changes close guard (PRD §7.1.3).
  mainWindow.on('close', (event) => {
    if (forceClose || !docDirty || !mainWindow) return
    event.preventDefault()
    const choice = dialog.showMessageBoxSync(mainWindow, {
      type: 'warning',
      buttons: ['Save', "Don't Save", 'Cancel'],
      defaultId: 0,
      cancelId: 2,
      message: `Save changes to ${docName} before closing?`,
      detail: "Your changes will be lost if you don't save them."
    })
    if (choice === 2) return // Cancel — stay open
    if (choice === 1) {
      forceClose = true // Don't Save — discard and close
      mainWindow.destroy()
      return
    }
    // Save — let the renderer save, then it calls back to confirm the close.
    mainWindow.webContents.send('menu:command', { command: 'save-and-close' })
  })

  // External links open in the system browser; never navigate the app window.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:/.test(url)) shell.openExternal(url)
    return { action: 'deny' }
  })

  if (process.env['ELECTRON_RENDERER_URL']) {
    mainWindow.loadURL(process.env['ELECTRON_RENDERER_URL'])
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }
}

/** Debounced persistence of window geometry to preferences. */
function persistBounds(): void {
  if (boundsTimer) clearTimeout(boundsTimer)
  boundsTimer = setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed()) setPref('windowBounds', mainWindow.getBounds())
  }, 400)
}

/** Read a file in the main process and push it to the renderer's document store. */
async function sendFileToRenderer(filePath: string): Promise<void> {
  try {
    const file = await readMarkdownFile(filePath)
    addRecentFile(filePath)
    buildMenu(() => mainWindow)
    onFileOpened(filePath)
    mainWindow?.webContents.send('file:opened', file)
  } catch (err) {
    mainWindow?.webContents.send('file:open-error', {
      path: filePath,
      error: err instanceof Error ? err.message : String(err)
    })
  }
}

/** Strict CSP for packaged builds; relaxed in dev so the Vite HMR client works. */
function applyContentSecurityPolicy(): void {
  if (isDev) return
  session.defaultSession.webRequest.onHeadersReceived((details, callback) => {
    callback({
      responseHeaders: {
        ...details.responseHeaders,
        // 'nonce-mfpreview' lets the sandboxed preview iframe's trusted bridge
        // script run (srcdoc inherits this CSP and intersects it with its own).
        'Content-Security-Policy': [
          "default-src 'self'; img-src 'self' data: file:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; script-src 'self' 'nonce-mfpreview'; frame-src 'self'"
        ]
      }
    })
  })
}
