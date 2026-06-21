import { useEffect, useRef } from 'react'
import { useEditor, EditorContent, type Editor } from '@tiptap/react'
import { markflowExtensions } from '../lib/editorExtensions'
import { useDocumentStore } from '../store/documentStore'
import { useEditorBridge, type HeadingLevel } from '../store/editorBridge'

function getMarkdown(editor: Editor): string {
  return editor.storage.markdown.getMarkdown()
}

/**
 * Rich-text editor backed by TipTap (PRD §7.2.2). tiptap-markdown handles
 * Markdown ⇄ ProseMirror so the document round-trips through the single
 * raw-markdown source of truth in the store. `html: true` preserves raw HTML
 * the editor doesn't model rather than dropping it (PRD §7.2.3).
 */
export function WysiwygEditor(): React.JSX.Element {
  const lastEmitted = useRef(useDocumentStore.getState().content)

  const editor = useEditor({
    extensions: markflowExtensions(),
    content: lastEmitted.current,
    editorProps: { attributes: { class: 'markflow-content' } },
    onUpdate: ({ editor }) => {
      const md = getMarkdown(editor)
      lastEmitted.current = md
      useDocumentStore.getState().setContent(md)
    }
  })

  // Reconcile external content changes (file open, switching back in) without
  // emitting an update (so toggling modes alone never marks the doc dirty).
  useEffect(() => {
    if (!editor) return
    const unsub = useDocumentStore.subscribe((state) => {
      if (state.content !== lastEmitted.current) {
        lastEmitted.current = state.content
        editor.commands.setContent(state.content, false)
      }
    })
    return unsub
  }, [editor])

  // Register toolbar commands for WYSIWYG mode.
  useEffect(() => {
    if (!editor) return
    useEditorBridge.getState().setCommands({
      bold: () => editor.chain().focus().toggleBold().run(),
      italic: () => editor.chain().focus().toggleItalic().run(),
      strike: () => editor.chain().focus().toggleStrike().run(),
      inlineCode: () => editor.chain().focus().toggleCode().run(),
      heading: (level: HeadingLevel) => editor.chain().focus().toggleHeading({ level }).run(),
      bulletList: () => editor.chain().focus().toggleBulletList().run(),
      orderedList: () => editor.chain().focus().toggleOrderedList().run(),
      blockquote: () => editor.chain().focus().toggleBlockquote().run(),
      horizontalRule: () => editor.chain().focus().setHorizontalRule().run(),
      link: () => {
        const prev = editor.getAttributes('link').href as string | undefined
        const url = window.prompt('Link URL', prev ?? 'https://')
        if (url === null) return
        if (url === '') editor.chain().focus().unsetLink().run()
        else editor.chain().focus().setLink({ href: url }).run()
      },
      codeBlock: () => editor.chain().focus().toggleCodeBlock().run(),
      table: () =>
        editor.chain().focus().insertTable({ rows: 3, cols: 2, withHeaderRow: true }).run()
    })
    return () => useEditorBridge.getState().setCommands(null)
  }, [editor])

  return <EditorContent editor={editor} className="wysiwyg-host" />
}
