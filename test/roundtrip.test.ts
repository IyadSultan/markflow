import { describe, it, expect } from 'vitest'
import { Editor } from '@tiptap/core'
import { markflowExtensions } from '../src/renderer/src/lib/editorExtensions'

/**
 * Round-trip Markdown through the WYSIWYG editor's parse + serialize, exactly as
 * a Raw→WYSIWYG→Raw mode switch would. Asserts content survives (PRD §7.2.3).
 * Serialization may normalize markers (e.g. *italic* → _italic_), so assertions
 * are semantic, not byte-exact.
 */
function roundtrip(markdown: string): string {
  const editor = new Editor({
    element: document.createElement('div'),
    extensions: markflowExtensions(),
    content: markdown
  })
  const out: string = editor.storage.markdown.getMarkdown()
  editor.destroy()
  return out
}

describe('Raw↔WYSIWYG roundtrip is non-destructive', () => {
  it('preserves heading levels', () => {
    const out = roundtrip('# Title\n\n## Section\n\n### Sub')
    expect(out).toContain('# Title')
    expect(out).toContain('## Section')
    expect(out).toContain('### Sub')
  })

  it('preserves bold and italic', () => {
    const out = roundtrip('This is **bold** and *italic* text.')
    expect(out).toMatch(/\*\*bold\*\*|__bold__/)
    expect(out).toMatch(/[*_]italic[*_]/)
  })

  it('preserves inline code and code blocks', () => {
    expect(roundtrip('Use `npm run dev` here.')).toContain('`npm run dev`')
    const block = roundtrip('```ts\nconst x = 1\n```')
    expect(block).toContain('```')
    expect(block).toContain('const x = 1')
  })

  it('preserves bullet and ordered lists', () => {
    const bullet = roundtrip('- one\n- two')
    expect(bullet).toMatch(/[-*] one/)
    expect(bullet).toMatch(/[-*] two/)
    const ordered = roundtrip('1. first\n2. second')
    expect(ordered).toContain('1. first')
  })

  it('preserves blockquotes and links', () => {
    expect(roundtrip('> quoted')).toMatch(/^> quoted/m)
    expect(roundtrip('[site](https://example.com)')).toContain('](https://example.com)')
  })

  it('preserves GFM tables', () => {
    const out = roundtrip('| A | B |\n| - | - |\n| 1 | 2 |')
    expect(out).toContain('| A | B |')
    expect(out).toContain('| 1 | 2 |')
  })

  it('does not silently drop raw HTML it cannot model', () => {
    const out = roundtrip('Text with <kbd>Cmd</kbd> inline.')
    expect(out.toLowerCase()).toContain('kbd')
  })
})
