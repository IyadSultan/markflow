export interface SplitDocument {
  /** Raw YAML frontmatter (without the `---` fences), or null if none. */
  frontmatter: string | null
  /** Document body with any leading frontmatter removed. */
  body: string
}

// Leading YAML frontmatter: `---` on the first line, content, then a closing
// `---` (or `...`) line.
const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)\r?\n?/

/**
 * Split a leading YAML frontmatter block from the document body (PRD-adjacent;
 * matches the competitor's "metadata detected and stripped from the preview").
 * The frontmatter is removed from the rendered preview but kept in the raw
 * source the editor shows.
 */
export function splitFrontmatter(source: string): SplitDocument {
  const match = source.match(FRONTMATTER)
  if (!match) return { frontmatter: null, body: source }
  return { frontmatter: match[1], body: source.slice(match[0].length) }
}
