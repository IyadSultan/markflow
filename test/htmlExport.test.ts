import { describe, it, expect } from 'vitest'
import { buildExportHtml } from '../src/renderer/src/lib/htmlExport'

describe('buildExportHtml', () => {
  it('produces a self-contained document with inlined styles and no external refs', async () => {
    const html = await buildExportHtml('# Title\n\nBody text.\n', { dark: false, title: 'doc' })
    expect(html).toContain('<!doctype html>')
    expect(html).toContain('<style>')
    expect(html).toContain('markflow-content')
    expect(html).toContain('Title')
    expect(html).not.toContain('<link') // no external stylesheet references
    expect(html).not.toContain('src="http')
  })

  it('honors the dark theme flag', async () => {
    expect(await buildExportHtml('x', { dark: true, title: 't' })).toContain('data-theme="dark"')
  })
})
