import { useRef } from 'react'
import { parseBomCsv } from './bomImport.js'
import { EQUIPMENT_KINDS, createBomLine, createEquipment, mergeBomImport, moveItem, nextBalloon, renumberBalloons } from './model.js'

function Balloon({ number, tone }) {
  return <span className={tone === 'tool' ? 'balloon balloon-tool' : 'balloon'}>{number}</span>
}

function BomList({ lines, locked, onChange }) {
  const fileRef = useRef(null)
  const dragIndex = useRef(null)

  function patchLine(id, partial) {
    onChange(lines.map((line) => (line.id === id ? { ...line, ...partial } : line)))
  }

  function importFile(file) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      const text = String(reader.result || '')
      if (!text.trim()) return
      if (file.name.toLowerCase().endsWith('.xlsx') || file.name.toLowerCase().endsWith('.xls')) {
        window.alert('Save the DBA export as a CSV file, then import that file.')
        return
      }
      const rows = parseBomCsv(text)
      if (!rows.length) {
        window.alert('No parts were found in that file. Export BOM components from DBA as CSV.')
        return
      }
      if (lines.length === 0 || window.confirm(`Replace the current bill of materials with ${rows.length} parts from ${file.name}?`)) {
        onChange(mergeBomImport(lines, rows))
      }
    }
    reader.readAsText(file)
  }

  return (
    <div className="bom-list">
      <div className="bom-list-heading">
        <h4>Bill of materials</h4>
        {locked ? null : (
          <div className="bom-list-actions">
            <button type="button" className="btn btn-secondary" onClick={() => fileRef.current?.click()}>
              Import DBA BOM
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onChange([...(lines || []), createBomLine({ balloon: nextBalloon(lines) })])}
            >
              Add part
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              disabled={!lines.length}
              onClick={() => onChange(renumberBalloons(lines))}
            >
              Renumber
            </button>
            <button
              type="button"
              className="btn btn-danger"
              disabled={!lines.length}
              onClick={() => {
                if (
                  !window.confirm(
                    'Delete the whole bill of materials? Balloons on steps and pictures that point at these parts are removed. The photos stay.',
                  )
                ) {
                  return
                }
                onChange([])
              }}
            >
              Delete BOM
            </button>
            <input
              ref={fileRef}
              type="file"
              accept=".csv,.txt,.tsv,text/csv"
              hidden
              onChange={(event) => {
                importFile(event.target.files?.[0])
                event.target.value = ''
              }}
            />
          </div>
        )}
      </div>
      <p className="tool-list-note">
        Export BOM components from DBA as CSV, then import them here. In a step, use Insert part to place a
        number that follows this list.
      </p>
      {lines.length === 0 ? <p className="tool-empty">No parts yet.</p> : null}
      {lines.length ? (
        <div className="bom-columns" aria-hidden="true">
          <span />
          <span />
          <span>Component ID</span>
          <span>Description</span>
          <span>Qty</span>
          <span />
        </div>
      ) : null}
      {lines.map((line, index) => (
        <div
          key={line.id}
          className="bom-row"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            const from = dragIndex.current
            dragIndex.current = null
            if (locked || from == null) return
            onChange(moveItem(lines, from, index))
          }}
        >
          {locked ? (
            <span />
          ) : (
            <button
              type="button"
              className="drag-handle"
              draggable
              aria-label={`Drag part ${index + 1}`}
              onDragStart={() => {
                dragIndex.current = index
              }}
              onDragEnd={() => {
                dragIndex.current = null
              }}
            >
              ↕
            </button>
          )}
          <Balloon number={line.balloon} />
          <input
            value={line.partNumber}
            readOnly={locked}
            aria-label={`Component ID ${index + 1}`}
            placeholder="Component ID"
            spellCheck={false}
            onChange={(event) => patchLine(line.id, { partNumber: event.target.value })}
          />
          <input
            value={line.description}
            readOnly={locked}
            aria-label={`Description ${index + 1}`}
            placeholder="Description"
            onChange={(event) => patchLine(line.id, { description: event.target.value })}
          />
          <input
            value={line.quantity}
            readOnly={locked}
            aria-label={`Quantity ${index + 1}`}
            placeholder="Qty"
            spellCheck={false}
            onChange={(event) => patchLine(line.id, { quantity: event.target.value })}
          />
          {locked ? (
            <span />
          ) : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => onChange(lines.filter((item) => item.id !== line.id))}
            >
              Remove
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

export function EquipmentList({ tools, locked, onChange }) {
  const dragIndex = useRef(null)

  function patchItem(id, partial) {
    onChange(tools.map((item) => (item.id === id ? { ...item, ...partial } : item)))
  }

  return (
    <div className="tool-list">
      <h4>Tools, fixtures, gages, and supplies</h4>
      <p className="tool-list-note">
        This list is the source of truth. In a step, use Insert tool to place a number that follows this list.
      </p>
      {tools.length === 0 ? <p className="tool-empty">No tools yet.</p> : null}
      {tools.length ? (
        <div className="tool-columns" aria-hidden="true">
          <span />
          <span />
          <span>Kind</span>
          <span>Identifier</span>
          <span>Description</span>
          <span />
        </div>
      ) : null}
      {tools.map((item, index) => (
        <div
          key={item.id}
          className="tool-row"
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault()
            const from = dragIndex.current
            dragIndex.current = null
            if (locked || from == null) return
            onChange(moveItem(tools, from, index))
          }}
        >
          {locked ? (
            <span />
          ) : (
            <button
              type="button"
              className="drag-handle"
              draggable
              aria-label={`Drag item ${index + 1}`}
              onDragStart={() => {
                dragIndex.current = index
              }}
              onDragEnd={() => {
                dragIndex.current = null
              }}
            >
              ↕
            </button>
          )}
          {item.balloon ? <Balloon number={item.balloon} tone="tool" /> : <span className="tool-item-no">{index + 1}</span>}
          <label>
            <span className="tool-field-label">Kind</span>
            <select
              value={item.kind}
              disabled={locked}
              aria-label={`Kind for item ${index + 1}`}
              onChange={(event) => patchItem(item.id, { kind: event.target.value })}
            >
              {EQUIPMENT_KINDS.map((kind) => (
                <option key={kind} value={kind}>
                  {kind}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span className="tool-field-label">Identifier</span>
            <input
              value={item.identifier}
              readOnly={locked}
              placeholder="SP-14 or Loctite 243"
              aria-label={`Identifier for item ${index + 1}`}
              onChange={(event) => patchItem(item.id, { identifier: event.target.value })}
            />
          </label>
          <label>
            <span className="tool-field-label">Description</span>
            <input
              value={item.description}
              readOnly={locked}
              placeholder="What this item is"
              aria-label={`Description for item ${index + 1}`}
              onChange={(event) => patchItem(item.id, { description: event.target.value })}
            />
          </label>
          {locked ? (
            <span />
          ) : (
            <button
              type="button"
              className="btn btn-secondary tool-remove"
              onClick={() => onChange(tools.filter((entry) => entry.id !== item.id))}
            >
              Remove
            </button>
          )}
        </div>
      ))}
      {locked ? null : (
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => onChange([...(tools || []), createEquipment({ balloon: nextBalloon(tools) })])}
        >
          Add item
        </button>
      )}
    </div>
  )
}

export default BomList
