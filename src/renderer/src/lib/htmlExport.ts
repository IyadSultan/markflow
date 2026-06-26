import { renderDocument } from './markdown'
import { renderMermaidBlocks } from './mermaidRender'
import { previewStyles } from './previewStyles'
import type { DocMode } from './fileType'

function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c] ?? c
  )
}

/**
 * Build a single self-contained HTML document with all CSS (incl. inlined KaTeX
 * fonts) and Mermaid SVG embedded (PRD §7.5.2). Reused for "Export as HTML" and
 * as the source for PDF export.
 */
export async function buildExportHtml(
  source: string,
  opts: { dark: boolean; title: string; mode?: DocMode; language?: string | null }
): Promise<string> {
  const rendered = renderDocument(source, {
    mode: opts.mode ?? 'markdown',
    language: opts.language ?? null
  })
  const body = await renderMermaidBlocks(rendered, opts.dark)
  return `<!doctype html>
<html lang="en" data-theme="${opts.dark ? 'dark' : 'light'}">
<head>
<meta charset="utf-8" />
<title>${escapeHtml(opts.title)}</title>
<style>${previewStyles(opts.dark)}</style>
</head>
<body class="markflow-export">
<main class="markflow-content">
${body}
</main>
</body>
</html>`
}
