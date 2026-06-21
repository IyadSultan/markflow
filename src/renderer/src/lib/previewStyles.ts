import githubLight from 'highlight.js/styles/github.css?inline'
import githubDark from 'highlight.js/styles/github-dark.css?inline'
import { katexCss } from './katexCss'

/**
 * GitHub-flavoured preview typography (PRD §7.7.4). Self-contained so it can be
 * inlined both into the sandboxed preview iframe and into HTML/PDF exports.
 * Theme is selected by the `data-theme` attribute on the root element.
 */
const base = `
:root {
  --mf-bg: #ffffff;
  --mf-fg: #1f2328;
  --mf-muted: #59636e;
  --mf-border: #d1d9e0;
  --mf-code-bg: #f6f8fa;
  --mf-accent: #0969da;
  --mf-quote-border: #d1d9e0;
  color-scheme: light;
}
[data-theme='dark'] {
  --mf-bg: #1e1e1e;
  --mf-fg: #e6edf3;
  --mf-muted: #9198a1;
  --mf-border: #3d444d;
  --mf-code-bg: #2a2a2a;
  --mf-accent: #4493f8;
  --mf-quote-border: #3d444d;
  color-scheme: dark;
}
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; background: var(--mf-bg); }
body.markflow-export {
  color: var(--mf-fg);
  font-family: system-ui, -apple-system, 'Segoe UI', Inter, sans-serif;
  font-size: 15px;
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}
.markflow-content {
  max-width: 760px;
  margin: 0 auto;
  padding: 40px 32px 80px;
  word-wrap: break-word;
}
.markflow-content h1, .markflow-content h2, .markflow-content h3,
.markflow-content h4, .markflow-content h5, .markflow-content h6 {
  line-height: 1.25;
  margin: 1.6em 0 0.6em;
  font-weight: 600;
}
.markflow-content h1 { font-size: 2em; padding-bottom: 0.3em; border-bottom: 1px solid var(--mf-border); }
.markflow-content h2 { font-size: 1.5em; padding-bottom: 0.3em; border-bottom: 1px solid var(--mf-border); }
.markflow-content h3 { font-size: 1.25em; }
.markflow-content h4 { font-size: 1em; }
.markflow-content p, .markflow-content ul, .markflow-content ol, .markflow-content blockquote { margin: 0 0 1em; }
.markflow-content a { color: var(--mf-accent); text-decoration: none; }
.markflow-content a:hover { text-decoration: underline; }
.markflow-content blockquote {
  margin-left: 0;
  padding: 0 1em;
  color: var(--mf-muted);
  border-left: 0.25em solid var(--mf-quote-border);
}
.markflow-content code {
  font-family: 'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.88em;
  background: var(--mf-code-bg);
  padding: 0.2em 0.4em;
  border-radius: 6px;
}
.markflow-content pre {
  background: var(--mf-code-bg);
  padding: 16px;
  border-radius: 8px;
  overflow: auto;
  line-height: 1.45;
}
.markflow-content pre code { background: transparent; padding: 0; font-size: 0.85em; }
.markflow-content table { border-collapse: collapse; display: block; overflow: auto; margin-bottom: 1em; }
.markflow-content th, .markflow-content td { border: 1px solid var(--mf-border); padding: 6px 13px; }
.markflow-content th { background: var(--mf-code-bg); font-weight: 600; }
.markflow-content img { max-width: 100%; }
.markflow-content hr { height: 1px; border: 0; background: var(--mf-border); margin: 2em 0; }
.markflow-content ul.contains-task-list { list-style: none; padding-left: 1.2em; }
.markflow-content .task-list-item-checkbox { margin: 0 0.4em 0 -1.2em; }
.markflow-content .mermaid-rendered { margin: 1em 0; text-align: center; }
.markflow-content .mermaid-rendered svg { max-width: 100%; height: auto; }
.markflow-content .mermaid-error {
  margin: 1em 0;
  padding: 12px 16px;
  border-radius: 8px;
  background: rgba(220, 38, 38, 0.12);
  color: #dc2626;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.85em;
  white-space: pre-wrap;
}
.markflow-content .katex-display { overflow-x: auto; overflow-y: hidden; padding: 2px 0; }
@media print {
  .markflow-content { max-width: none; padding: 0; }
  a { color: var(--mf-fg); }
}
`

/** Full preview stylesheet for the given theme (base + hljs theme + KaTeX). */
export function previewStyles(dark: boolean): string {
  return `${base}\n${dark ? githubDark : githubLight}\n${katexCss}`
}
