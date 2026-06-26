import MarkdownIt from 'markdown-it'
import taskLists from 'markdown-it-task-lists'
import katex from '@vscode/markdown-it-katex'
import hljs from 'highlight.js'
import DOMPurify from 'dompurify'
import { splitFrontmatter } from './frontmatter'
import { slugify } from './slug'

/**
 * Shared markdown-it instance: CommonMark + GFM (tables, strikethrough, task
 * lists), highlight.js fenced code, KaTeX math (`$…$`, `$$…$$`), and Mermaid
 * fenced blocks emitted as placeholders for the renderer to rasterize to SVG.
 *
 * `html: false` is deliberate (PRD §7.2.3 / §8.5): raw HTML in the source is
 * escaped and shown as literal text rather than executed. DOMPurify in
 * {@link renderMarkdown} is a second, defense-in-depth layer.
 */
export const md: MarkdownIt = new MarkdownIt({
  html: false,
  linkify: true,
  typographer: true,
  breaks: false,
  highlight(code, lang): string {
    if (lang && hljs.getLanguage(lang)) {
      try {
        const out = hljs.highlight(code, { language: lang, ignoreIllegals: true }).value
        return `<pre class="hljs"><code class="language-${lang}">${out}</code></pre>`
      } catch {
        /* fall through to escaped plain text */
      }
    }
    return `<pre class="hljs"><code>${md.utils.escapeHtml(code)}</code></pre>`
  }
})
  .use(taskLists, { enabled: true, label: true })
  .use(katex, { throwOnError: false })

// Give headings slug ids so the TOC and in-document anchor links can target them.
md.core.ruler.push('heading_ids', (state) => {
  const tokens = state.tokens
  for (let i = 0; i < tokens.length; i++) {
    if (tokens[i].type === 'heading_open') {
      tokens[i].attrSet('id', slugify(tokens[i + 1]?.content ?? ''))
    }
  }
})

// Emit ```mermaid blocks as placeholders; the renderer renders them to SVG in
// the app context (the preview iframe runs no scripts). The raw diagram source
// is the element's text content.
const defaultFence = md.renderer.rules.fence
md.renderer.rules.fence = function (tokens, idx, options, env, self) {
  if (tokens[idx].info.trim().toLowerCase() === 'mermaid') {
    return `<div class="mermaid-block">${md.utils.escapeHtml(tokens[idx].content)}</div>\n`
  }
  return defaultFence
    ? defaultFence(tokens, idx, options, env, self)
    : self.renderToken(tokens, idx, options)
}

/**
 * Render Markdown source to sanitized HTML safe to inject into the preview.
 * Mermaid placeholders survive sanitization and are rasterized separately
 * (see {@link ./mermaidRender}).
 */
export function renderMarkdown(source: string): string {
  const { body } = splitFrontmatter(source)
  const rendered = md.render(body)
  return DOMPurify.sanitize(rendered, {
    USE_PROFILES: { html: true, mathMl: true, svg: true },
    ADD_ATTR: ['target']
  })
}

/** Render a whole source-code file as a single syntax-highlighted block. */
export function renderCode(source: string, language: string | null): string {
  let inner: string
  if (language && hljs.getLanguage(language)) {
    try {
      inner = hljs.highlight(source, { language, ignoreIllegals: true }).value
    } catch {
      inner = md.utils.escapeHtml(source)
    }
  } else {
    inner = md.utils.escapeHtml(source)
  }
  const cls = language ? ` class="language-${language}"` : ''
  return DOMPurify.sanitize(`<pre class="hljs code-file"><code${cls}>${inner}</code></pre>`)
}

/** Render either Markdown or a code file, depending on the document mode. */
export function renderDocument(
  source: string,
  opts: { mode: 'markdown' | 'code'; language: string | null }
): string {
  return opts.mode === 'code' ? renderCode(source, opts.language) : renderMarkdown(source)
}
