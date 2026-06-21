/// <reference types="vite/client" />

// CSS imported with the `?inline` query resolves to its text content (used to
// inline preview styles into the sandboxed iframe and into HTML/PDF exports).
declare module '*.css?inline' {
  const css: string
  export default css
}

// markdown-it-task-lists ships no type declarations.
declare module 'markdown-it-task-lists' {
  import type MarkdownIt from 'markdown-it'
  const plugin: MarkdownIt.PluginWithOptions<{ enabled?: boolean; label?: boolean; labelAfter?: boolean }>
  export default plugin
}
