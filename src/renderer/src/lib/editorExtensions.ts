import type { Extensions } from '@tiptap/core'
import StarterKit from '@tiptap/starter-kit'
import Link from '@tiptap/extension-link'
import Image from '@tiptap/extension-image'
import Table from '@tiptap/extension-table'
import TableRow from '@tiptap/extension-table-row'
import TableHeader from '@tiptap/extension-table-header'
import TableCell from '@tiptap/extension-table-cell'
import { Markdown } from 'tiptap-markdown'

/**
 * The TipTap extension set used by the WYSIWYG editor. Shared with the roundtrip
 * test so the tested serialization is exactly what the app uses.
 *
 * `html: false` is deliberate (PRD §7.2.3, open question §13.5): HTML tags the
 * WYSIWYG schema can't model are kept as *literal text* and round-trip intact,
 * rather than being silently flattened to their text content as `html: true`
 * would do. This matches how the preview also treats raw HTML (literal, escaped).
 */
export function markflowExtensions(): Extensions {
  return [
    StarterKit,
    Link.configure({ openOnClick: false, autolink: true }),
    Image,
    Table.configure({ resizable: true }),
    TableRow,
    TableHeader,
    TableCell,
    Markdown.configure({
      html: false,
      linkify: true,
      breaks: false,
      transformPastedText: true,
      transformCopiedText: true
    })
  ]
}
