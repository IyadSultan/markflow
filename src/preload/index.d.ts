// Ambient declaration of the preload bridge for the renderer. Kept standalone
// (rather than importing from ./index) so the renderer's typecheck does not pull
// in Electron's main-process types.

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

export interface MarkFlowApi {
  openFile(): Promise<LoadedFile | null>
  readFile(path: string): Promise<LoadedFile>
  openRelative(basePath: string, href: string): Promise<LoadedFile | null>
  saveFile(args: { path: string | null; content: string; eol: Eol }): Promise<SaveResult>
  exportPdf(args: { html: string; defaultName: string }): Promise<ExportResult>
  exportHtml(args: { html: string; defaultName: string }): Promise<ExportResult>
  getPref<T = unknown>(key: string): Promise<T>
  setPref(key: string, value: unknown): Promise<boolean>
  pathForFile(file: File): string
  setDocState(state: { isDirty: boolean; fileName: string }): void
  confirmClose(): Promise<void>
  setRepresentedFile(filePath: string): void
  openExternal(url: string): void
  setZoom(factor: number): void
  onFileOpened(cb: (file: LoadedFile) => void): () => void
  onFileOpenError(cb: (err: { path: string; error: string }) => void): () => void
  onMenuCommand(cb: (msg: MenuCommand) => void): () => void
  onSystemThemeUpdated(cb: (isDark: boolean) => void): () => void
  onFileExternalChange(cb: (file: LoadedFile) => void): () => void
}

declare global {
  interface Window {
    api: MarkFlowApi
  }
}
