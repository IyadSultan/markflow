import { readFile, writeFile, stat } from 'node:fs/promises'

export type Eol = 'lf' | 'crlf'

export interface LoadedFile {
  path: string
  content: string
  eol: Eol
  /** File mtime in epoch ms (0 for unsaved/new documents). */
  modifiedMs: number
}

// Leading byte-order mark (U+FEFF), written as an escape to keep the source ASCII.
const BOM = new RegExp('^\\uFEFF')

/**
 * Read a Markdown/text file into a normalized in-memory string.
 *
 * Per PRD §8.3: UTF-8 is primary with a BOM-based fallback for UTF-16. Line
 * endings are detected and normalized to LF in memory (the single source of
 * truth is always LF); the original EOL is recorded so {@link writeMarkdownFile}
 * can restore it on save.
 */
export async function readMarkdownFile(filePath: string): Promise<LoadedFile> {
  const buf = await readFile(filePath)

  let content: string
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    content = buf.toString('utf16le')
  } else if (buf.length >= 2 && buf[0] === 0xfe && buf[1] === 0xff) {
    content = Buffer.from(buf).swap16().toString('utf16le')
  } else {
    content = buf.toString('utf8')
  }

  // Strip a leading BOM if present.
  content = content.replace(BOM, '')

  const eol: Eol = content.includes('\r\n') ? 'crlf' : 'lf'
  const modifiedMs = await stat(filePath).then((s) => s.mtimeMs).catch(() => 0)
  return { path: filePath, content: content.replace(/\r\n/g, '\n'), eol, modifiedMs }
}

/** Write content back to disk, restoring the document's original line endings. */
export async function writeMarkdownFile(filePath: string, content: string, eol: Eol): Promise<void> {
  const normalized = content.replace(/\r\n/g, '\n')
  const out = eol === 'crlf' ? normalized.replace(/\n/g, '\r\n') : normalized
  await writeFile(filePath, out, 'utf8')
}
