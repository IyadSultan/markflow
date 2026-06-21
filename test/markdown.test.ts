import { describe, it, expect } from 'vitest'
import { renderMarkdown } from '../src/renderer/src/lib/markdown'
import { extractToc, slugify } from '../src/renderer/src/lib/toc'

describe('renderMarkdown', () => {
  it('renders headings and GFM tables', () => {
    const html = renderMarkdown('# Title\n\n| a | b |\n|---|---|\n| 1 | 2 |\n')
    expect(html).toContain('Title')
    expect(html).toContain('<table>')
    expect(html).toContain('<td>1</td>')
  })

  it('renders strikethrough and task lists (GFM)', () => {
    expect(renderMarkdown('~~gone~~')).toContain('<s>gone</s>')
    const tasks = renderMarkdown('- [x] done\n- [ ] todo\n')
    expect(tasks).toContain('type="checkbox"')
  })

  it('highlights fenced code blocks', () => {
    const html = renderMarkdown('```js\nconst x = 1\n```\n')
    expect(html).toContain('class="hljs"')
  })

  it('escapes raw HTML instead of executing it (security invariant)', () => {
    const html = renderMarkdown('<script>alert(1)</script>\n')
    expect(html).not.toContain('<script>')
  })

  it('strips YAML frontmatter from the rendered output', () => {
    const html = renderMarkdown('---\ntitle: Secret\nauthor: X\n---\n\n# Heading\n')
    expect(html).not.toContain('title: Secret')
    expect(html).toContain('Heading')
  })

  it('renders KaTeX math', () => {
    const inline = renderMarkdown('Mass-energy: $E = mc^2$.')
    expect(inline).toContain('katex')
    const display = renderMarkdown('$$\\sum_{i=1}^{n} i$$')
    expect(display).toContain('katex')
  })

  it('emits a placeholder for mermaid blocks (rasterized separately)', () => {
    const html = renderMarkdown('```mermaid\ngraph TD; A-->B;\n```\n')
    expect(html).toContain('mermaid-block')
    expect(html).toContain('A--&gt;B')
  })
})

describe('extractToc', () => {
  it('extracts H1–H4 with levels, text, and slugs', () => {
    const toc = extractToc('# One\n\n## Two point five\n\n##### Too deep\n')
    expect(toc.map((t) => t.level)).toEqual([1, 2])
    expect(toc[0]).toMatchObject({ text: 'One', slug: 'one', line: 0 })
    expect(toc[1].slug).toBe('two-point-five')
  })

  it('slugifies punctuation away', () => {
    expect(slugify('Hello, World! (v2)')).toBe('hello-world-v2')
  })
})
