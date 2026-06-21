import mermaid from 'mermaid'

let initializedDark: boolean | null = null
let counter = 0

function ensureInit(dark: boolean): void {
  if (initializedDark === dark) return
  mermaid.initialize({
    startOnLoad: false,
    theme: dark ? 'dark' : 'neutral',
    securityLevel: 'strict',
    fontFamily: 'system-ui, -apple-system, sans-serif'
  })
  initializedDark = dark
}

/**
 * Replace `.mermaid-block` placeholders in rendered HTML with inline SVG.
 * Runs in the renderer (app context) because the preview iframe executes no
 * scripts; the resulting SVG is self-contained and safe to inject. Returns the
 * HTML unchanged (no work) when the document has no diagrams.
 */
export async function renderMermaidBlocks(html: string, dark: boolean): Promise<string> {
  if (!html.includes('mermaid-block')) return html
  ensureInit(dark)

  const doc = new DOMParser().parseFromString(html, 'text/html')
  const blocks = Array.from(doc.querySelectorAll('.mermaid-block'))

  for (const block of blocks) {
    const code = block.textContent ?? ''
    const wrapper = doc.createElement('div')
    try {
      const { svg } = await mermaid.render(`mmd-${counter++}`, code)
      wrapper.className = 'mermaid-rendered'
      wrapper.innerHTML = svg
    } catch (err) {
      wrapper.className = 'mermaid-error'
      wrapper.textContent = `Mermaid error: ${err instanceof Error ? err.message : String(err)}`
    }
    block.replaceWith(wrapper)
  }

  return doc.body.innerHTML
}
