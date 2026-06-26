import { useEffect, useMemo, useState } from 'react'
import { renderDocument } from '../lib/markdown'
import { renderMermaidBlocks } from '../lib/mermaidRender'
import { previewStyles } from '../lib/previewStyles'
import type { DocMode } from '../lib/fileType'

interface PreviewProps {
  source: string
  dark: boolean
  mode: DocMode
  language: string | null
}

/**
 * Trusted bridge injected into the preview. The document content is sanitized
 * and script-free; this is the *only* script, gated by a CSP nonce. The iframe
 * stays origin-isolated (`allow-scripts` but NOT `allow-same-origin`), so this
 * script cannot reach app data — it only postMessages link clicks to the parent
 * and scrolls to headings on request.
 */
const BRIDGE = `
document.addEventListener('click', function (e) {
  var a = e.target.closest && e.target.closest('a[href]');
  if (!a) return;
  var href = a.getAttribute('href');
  if (href && href.charAt(0) === '#') {
    e.preventDefault();
    var el = document.getElementById(decodeURIComponent(href.slice(1)));
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    return;
  }
  e.preventDefault();
  parent.postMessage({ __mf: true, type: 'link', href: href }, '*');
});
addEventListener('message', function (e) {
  var d = e.data;
  if (!d || !d.__mf || d.type !== 'scrollTo') return;
  var el = document.getElementById(d.slug);
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
});
addEventListener('wheel', function (e) {
  if (!e.ctrlKey) return;
  e.preventDefault();
  parent.postMessage({ __mf: true, type: 'zoom', deltaY: e.deltaY }, '*');
}, { passive: false });
`

// Fixed nonce shared with the app's CSP (see main/index.ts) so the bridge runs
// under both the iframe's own policy and the inherited one. User content is
// sanitized + script-free, and the frame is origin-isolated, so a predictable
// nonce is acceptable here.
const PREVIEW_NONCE = 'mfpreview'

function wrapDocument(body: string, dark: boolean): string {
  const csp =
    "default-src 'none'; img-src 'self' data: file: https:; style-src 'unsafe-inline'; " +
    `font-src data:; script-src 'nonce-${PREVIEW_NONCE}';`
  return `<!doctype html>
<html data-theme="${dark ? 'dark' : 'light'}">
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="${csp}" />
<style>${previewStyles(dark)}</style>
</head>
<body class="markflow-export">
<main class="markflow-content">${body}</main>
<script nonce="${PREVIEW_NONCE}">${BRIDGE}</script>
</body>
</html>`
}

/**
 * Renders the document into a sandboxed iframe (PRD §10). `allow-scripts`
 * without `allow-same-origin` keeps the frame origin-isolated; combined with
 * DOMPurify + `html: false`, user content cannot execute. Mermaid diagrams are
 * rasterized to SVG in the app context first.
 */
export function Preview({ source, dark, mode, language }: PreviewProps): React.JSX.Element {
  const baseHtml = useMemo(
    () => renderDocument(source, { mode, language }),
    [source, mode, language]
  )
  const [srcDoc, setSrcDoc] = useState(() => wrapDocument(baseHtml, dark))

  useEffect(() => {
    let cancelled = false
    renderMermaidBlocks(baseHtml, dark).then((processed) => {
      if (!cancelled) setSrcDoc(wrapDocument(processed, dark))
    })
    return () => {
      cancelled = true
    }
  }, [baseHtml, dark])

  return (
    <iframe
      className="preview-frame"
      title="Markdown preview"
      sandbox="allow-scripts"
      srcDoc={srcDoc}
    />
  )
}
