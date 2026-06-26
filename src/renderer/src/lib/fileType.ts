export type DocMode = 'markdown' | 'code'

export interface FileType {
  mode: DocMode
  /** highlight.js / CodeMirror language id (null = plain text). */
  language: string | null
}

// Extension (lowercase, no dot) → highlight.js language id.
const CODE_LANGUAGES: Record<string, string> = {
  sql: 'sql',
  js: 'javascript',
  mjs: 'javascript',
  cjs: 'javascript',
  ts: 'typescript',
  tsx: 'tsx',
  jsx: 'jsx',
  json: 'json',
  jsonc: 'json',
  py: 'python',
  rb: 'ruby',
  php: 'php',
  go: 'go',
  rs: 'rust',
  java: 'java',
  kt: 'kotlin',
  swift: 'swift',
  c: 'c',
  h: 'c',
  cpp: 'cpp',
  cc: 'cpp',
  cxx: 'cpp',
  hpp: 'cpp',
  cs: 'csharp',
  sh: 'bash',
  bash: 'bash',
  zsh: 'bash',
  ps1: 'powershell',
  css: 'css',
  scss: 'scss',
  less: 'less',
  html: 'xml',
  htm: 'xml',
  xml: 'xml',
  svg: 'xml',
  yaml: 'yaml',
  yml: 'yaml',
  toml: 'ini',
  ini: 'ini',
  cfg: 'ini',
  r: 'r',
  lua: 'lua',
  pl: 'perl',
  dart: 'dart',
  scala: 'scala',
  diff: 'diff',
  patch: 'diff',
  graphql: 'graphql',
  gql: 'graphql',
  vue: 'xml'
}

const MARKDOWN_EXTENSIONS = new Set(['md', 'markdown', 'mdown', 'mkd', 'mkdn', 'mdwn', 'txt', 'text'])

/** Filename extensions that should open as code (used for the open dialog). */
export const CODE_EXTENSIONS = Object.keys(CODE_LANGUAGES)

/**
 * Classify a file by name: Markdown/plain-text vs. a source-code file that
 * should be shown syntax-highlighted (e.g. `.sql`, `.py`, `.js`).
 */
export function detectFileType(path: string | null): FileType {
  if (!path) return { mode: 'markdown', language: null }
  const name = (path.split(/[\\/]/).pop() ?? '').toLowerCase()
  if (name === 'dockerfile') return { mode: 'code', language: 'dockerfile' }
  if (name === 'makefile') return { mode: 'code', language: 'makefile' }
  const ext = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1) : ''
  if (MARKDOWN_EXTENSIONS.has(ext)) return { mode: 'markdown', language: null }
  if (ext in CODE_LANGUAGES) return { mode: 'code', language: CODE_LANGUAGES[ext] }
  // Unknown extension: treat as Markdown/plain text.
  return { mode: 'markdown', language: null }
}
