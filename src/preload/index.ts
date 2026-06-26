import { contextBridge, ipcRenderer, webFrame, webUtils, type IpcRendererEvent } from 'electron'

export type Eol = 'lf' | 'crlf'

export interface LoadedFile {
  path: string
  content: string
  eol: Eol
  modifiedMs: number
}

export interface SaveResult {
  ok: boolean
  path?: string
  canceled?: boolean
}

export interface ExportResult {
  ok: boolean
  path?: string
  canceled?: boolean
  error?: string
}

export interface MenuCommand {
  command: string
  payload?: unknown
}

/** Subscribe helper that returns an unsubscribe function. */
function subscribe<T>(channel: string, cb: (value: T) => void): () => void {
  const listener = (_e: IpcRendererEvent, value: T): void => cb(value)
  ipcRenderer.on(channel, listener)
  return () => ipcRenderer.removeListener(channel, listener)
}

const api = {
  openFile: (): Promise<LoadedFile | null> => ipcRenderer.invoke('dialog:openFile'),
  readFile: (path: string): Promise<LoadedFile> => ipcRenderer.invoke('file:read', path),
  openRelative: (basePath: string, href: string): Promise<LoadedFile | null> =>
    ipcRenderer.invoke('file:openRelative', basePath, href),
  saveFile: (args: { path: string | null; content: string; eol: Eol }): Promise<SaveResult> =>
    ipcRenderer.invoke('file:save', args),
  exportPdf: (args: { html: string; defaultName: string }): Promise<ExportResult> =>
    ipcRenderer.invoke('export:pdf', args),
  exportHtml: (args: { html: string; defaultName: string }): Promise<ExportResult> =>
    ipcRenderer.invoke('export:html', args),
  getPref: <T = unknown>(key: string): Promise<T> => ipcRenderer.invoke('prefs:get', key),
  setPref: (key: string, value: unknown): Promise<boolean> =>
    ipcRenderer.invoke('prefs:set', key, value),

  // Resolve the absolute path of a drag-and-dropped File (sandbox-safe).
  pathForFile: (file: File): string => webUtils.getPathForFile(file),

  // Close-guard plumbing (PRD §7.1.3).
  setDocState: (state: { isDirty: boolean; fileName: string }): void =>
    ipcRenderer.send('doc:state', state),
  confirmClose: (): Promise<void> => ipcRenderer.invoke('app:confirmClose'),

  setRepresentedFile: (filePath: string): void =>
    ipcRenderer.send('window:setRepresentedFile', filePath),
  openExternal: (url: string): void => ipcRenderer.send('shell:openExternal', url),

  // Zoom the whole renderer (chrome + preview) via webFrame.
  setZoom: (factor: number): void => webFrame.setZoomFactor(factor),

  onFileOpened: (cb: (file: LoadedFile) => void): (() => void) => subscribe('file:opened', cb),
  onFileOpenError: (cb: (err: { path: string; error: string }) => void): (() => void) =>
    subscribe('file:open-error', cb),
  onMenuCommand: (cb: (msg: MenuCommand) => void): (() => void) => subscribe('menu:command', cb),
  onSystemThemeUpdated: (cb: (isDark: boolean) => void): (() => void) =>
    subscribe('theme:system-updated', cb),
  onFileExternalChange: (cb: (file: LoadedFile) => void): (() => void) =>
    subscribe('file:external-change', cb)
}

export type MarkFlowApi = typeof api

if (process.contextIsolated) {
  contextBridge.exposeInMainWorld('api', api)
} else {
  // Fallback only reached if contextIsolation is disabled (it never is here).
  const target = globalThis as unknown as { api: MarkFlowApi }
  target.api = api
}
