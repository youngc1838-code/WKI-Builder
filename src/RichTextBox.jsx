import { useEffect, useRef, useState } from 'react'
import { plainText, sanitizeHtml, toEditorHtml } from './richText.js'

const COMMANDS = [
  { command: 'bold', label: 'B', title: 'Bold' },
  { command: 'italic', label: 'I', title: 'Italic' },
  { command: 'underline', label: 'U', title: 'Underline' },
  { command: 'insertUnorderedList', label: '•', title: 'Bullets' },
  { command: 'insertOrderedList', label: '1.', title: 'Numbering' },
]

function InsertMenu({ label, items, emptyLabel, onPick }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    function close(event) {
      if (!rootRef.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  return (
    <div className="rich-insert-menu" ref={rootRef}>
      <button
        type="button"
        className="rich-command"
        aria-expanded={open}
        aria-haspopup="listbox"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => setOpen((current) => !current)}
      >
        {label}
      </button>
      {open ? (
        <ul role="listbox" aria-label={label}>
          {items.length ? (
            items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  role="option"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onPick(item)
                    setOpen(false)
                  }}
                >
                  {item.balloon}. {item.label}
                </button>
              </li>
            ))
          ) : (
            <li className="rich-insert-empty">{emptyLabel}</li>
          )}
        </ul>
      ) : null}
    </div>
  )
}

function RichTextBox({
  value,
  onChange,
  readOnly,
  placeholder,
  invalid,
  labelledBy,
  parts,
  tools,
  allowInsert = false,
  onInsertPart,
  onInsertTool,
}) {
  const editorRef = useRef(null)
  const partItems = parts || []
  const toolItems = tools || []
  const partMap = new Map(partItems.map((item) => [item.id, item]))
  const toolMap = new Map(toolItems.map((item) => [item.id, item]))

  useEffect(() => {
    const node = editorRef.current
    if (!node || document.activeElement === node) return
    const html = toEditorHtml(value, partMap, toolMap)
    if (node.innerHTML !== html) node.innerHTML = html
  }, [value, parts, tools])

  function emit() {
    const node = editorRef.current
    if (!node || !onChange) return
    const html = sanitizeHtml(node.innerHTML)
    onChange(plainText(html) ? html : '')
  }

  function insertRef(attribute, className, id, balloon) {
    const node = editorRef.current
    if (!node || !id) return
    node.focus()
    const span = document.createElement('span')
    span.setAttribute(attribute, id)
    span.className = className
    span.contentEditable = 'false'
    span.textContent = String(balloon)
    const space = document.createTextNode('\u00a0')
    const selection = document.getSelection()
    const range = selection && selection.rangeCount ? selection.getRangeAt(0) : null
    if (range && node.contains(range.commonAncestorContainer)) {
      range.deleteContents()
      range.insertNode(space)
      range.insertNode(span)
      range.setStartAfter(space)
      range.collapse(true)
      selection.removeAllRanges()
      selection.addRange(range)
    } else {
      node.append(span, space)
    }
    emit()
  }

  function format(command) {
    editorRef.current?.focus()
    document.execCommand('styleWithCSS', false, false)
    document.execCommand(command)
    emit()
  }

  return (
    <div className={invalid ? 'rich-field invalid' : 'rich-field'}>
      {readOnly ? null : (
        <div className="rich-toolbar" role="toolbar" aria-label="Text formatting">
          {allowInsert ? (
            <>
              <InsertMenu
                label="Insert part"
                emptyLabel="Import a bill of materials in Doc Setup first."
                items={partItems.map((item) => ({
                  id: item.id,
                  balloon: item.balloon,
                  label: item.partNumber || 'Part',
                }))}
                onPick={(item) => {
                  insertRef('data-bom-line', 'part-ref', item.id, item.balloon)
                  onInsertPart?.(item.id)
                }}
              />
              <InsertMenu
                label="Insert tool"
                emptyLabel="Add tools to the master list in Doc Setup first."
                items={toolItems.map((item) => ({
                  id: item.id,
                  balloon: item.balloon,
                  label: item.identifier || 'Tool',
                }))}
                onPick={(item) => {
                  insertRef('data-tool', 'tool-ref', item.id, item.balloon)
                  onInsertTool?.(item.id)
                }}
              />
            </>
          ) : null}
          {COMMANDS.map((item) => (
            <button
              key={item.command}
              type="button"
              className={`rich-command rich-command-${item.command}`}
              title={item.title}
              aria-label={item.title}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => format(item.command)}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
      <div
        ref={editorRef}
        className="rich-editor"
        role="textbox"
        aria-multiline="true"
        aria-labelledby={labelledBy}
        data-placeholder={placeholder || ''}
        contentEditable={readOnly ? 'false' : 'true'}
        suppressContentEditableWarning
        onInput={emit}
        onBlur={emit}
      />
    </div>
  )
}

export default RichTextBox
