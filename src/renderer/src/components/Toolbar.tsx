import { useEditorBridge } from '../store/editorBridge'
import { useUiStore } from '../store/uiStore'

/** Formatting toolbar (PRD §7.4). Delegates to whichever editor registered
 *  commands in the bridge — raw mode inserts Markdown syntax, WYSIWYG applies
 *  rich-text commands. Hidden by App in preview-only and focus modes. */
export function Toolbar(): React.JSX.Element {
  const commands = useEditorBridge((s) => s.commands)
  const editorMode = useUiStore((s) => s.editorMode)
  const toggleEditorMode = useUiStore((s) => s.toggleEditorMode)
  const off = !commands

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting">
      <button
        className="tbtn tbtn--mode"
        onClick={toggleEditorMode}
        title="Toggle Raw / Rich Text editing (Cmd/Ctrl+E)"
      >
        {editorMode === 'raw' ? 'Raw ⇄' : 'Rich ⇄'}
      </button>
      <span className="toolbar__sep" />

      <button className="tbtn" disabled={off} title="Bold (Cmd/Ctrl+B)" onClick={() => commands?.bold()}>
        <b>B</b>
      </button>
      <button className="tbtn" disabled={off} title="Italic (Cmd/Ctrl+I)" onClick={() => commands?.italic()}>
        <i>I</i>
      </button>
      <button className="tbtn" disabled={off} title="Strikethrough" onClick={() => commands?.strike()}>
        <s>S</s>
      </button>
      <button className="tbtn tbtn--mono" disabled={off} title="Inline code" onClick={() => commands?.inlineCode()}>
        &lt;/&gt;
      </button>
      <span className="toolbar__sep" />

      <button className="tbtn" disabled={off} title="Heading 1" onClick={() => commands?.heading(1)}>
        H1
      </button>
      <button className="tbtn" disabled={off} title="Heading 2" onClick={() => commands?.heading(2)}>
        H2
      </button>
      <button className="tbtn" disabled={off} title="Heading 3" onClick={() => commands?.heading(3)}>
        H3
      </button>
      <span className="toolbar__sep" />

      <button className="tbtn" disabled={off} title="Bullet list" onClick={() => commands?.bulletList()}>
        •&nbsp;—
      </button>
      <button className="tbtn" disabled={off} title="Numbered list" onClick={() => commands?.orderedList()}>
        1.
      </button>
      <button className="tbtn" disabled={off} title="Block quote" onClick={() => commands?.blockquote()}>
        &ldquo;
      </button>
      <button className="tbtn" disabled={off} title="Horizontal rule" onClick={() => commands?.horizontalRule()}>
        ―
      </button>
      <span className="toolbar__sep" />

      <button className="tbtn" disabled={off} title="Insert link (Cmd/Ctrl+K)" onClick={() => commands?.link()}>
        🔗
      </button>
      <button className="tbtn tbtn--mono" disabled={off} title="Code block" onClick={() => commands?.codeBlock()}>
        {'{}'}
      </button>
      <button className="tbtn" disabled={off} title="Insert table" onClick={() => commands?.table()}>
        ▦
      </button>
    </div>
  )
}
