import { md } from './markdown'
import { splitFrontmatter } from './frontmatter'
import { slugify } from './slug'

export interface TocEntry {
  level: number
  text: string
  slug: string
  /** 0-based source line of the heading, for click-to-navigate. */
  line: number
}

/** Extract H1–H4 headings from Markdown source for the table-of-contents sidebar. */
export function extractToc(source: string): TocEntry[] {
  const tokens = md.parse(splitFrontmatter(source).body, {})
  const entries: TocEntry[] = []

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]
    if (token.type !== 'heading_open') continue
    const level = Number(token.tag.slice(1))
    if (level > 4) continue
    const text = tokens[i + 1]?.content ?? ''
    entries.push({
      level,
      text,
      slug: slugify(text),
      line: token.map ? token.map[0] : 0
    })
  }
  return entries
}

export { slugify }
