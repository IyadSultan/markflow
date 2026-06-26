import { describe, it, expect } from 'vitest'
import { detectFileType } from '../src/renderer/src/lib/fileType'
import { renderCode, renderDocument } from '../src/renderer/src/lib/markdown'

describe('detectFileType', () => {
  it('treats markdown and text as markdown', () => {
    expect(detectFileType('/x/notes.md')).toEqual({ mode: 'markdown', language: null })
    expect(detectFileType('/x/readme.txt')).toEqual({ mode: 'markdown', language: null })
  })

  it('detects code files by extension', () => {
    expect(detectFileType('/x/query.sql')).toEqual({ mode: 'code', language: 'sql' })
    expect(detectFileType('/x/app.py')).toEqual({ mode: 'code', language: 'python' })
    expect(detectFileType('/x/main.ts')).toEqual({ mode: 'code', language: 'typescript' })
    expect(detectFileType('/x/style.css')).toEqual({ mode: 'code', language: 'css' })
  })

  it('treats unknown extensions and null as markdown', () => {
    expect(detectFileType('/x/file.xyz')).toEqual({ mode: 'markdown', language: null })
    expect(detectFileType(null)).toEqual({ mode: 'markdown', language: null })
  })
})

describe('renderCode', () => {
  it('syntax-highlights a known language', () => {
    const html = renderCode('SELECT * FROM patients;', 'sql')
    expect(html).toContain('code-file')
    expect(html).toContain('hljs-keyword') // SELECT/FROM get highlighted
  })

  it('escapes content for an unknown language (no injection)', () => {
    const html = renderCode('<script>x</script>', null)
    expect(html).not.toContain('<script>')
  })
})

describe('renderDocument', () => {
  it('routes markdown vs code by mode', () => {
    expect(renderDocument('# Heading', { mode: 'markdown', language: null })).toContain('Heading')
    expect(renderDocument('SELECT 1', { mode: 'code', language: 'sql' })).toContain('code-file')
  })
})
