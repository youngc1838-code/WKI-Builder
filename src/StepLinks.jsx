import { useState } from 'react'
import { equipmentOnStep, partsOnStep } from './model.js'

function Balloon({ number, tone }) {
  return <span className={tone === 'tool' ? 'balloon balloon-tool' : 'balloon'}>{number}</span>
}

function stepLabel(step, number) {
  const title = String(step.title || '').trim()
  return title ? `Step ${number}. ${title}` : `Step ${number}`
}

function joinNames(names) {
  if (names.length <= 1) return names[0] || ''
  if (names.length === 2) return `${names[0]} and ${names[1]}`
  return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`
}

export function StepParts({ lines, selectedIds, quantities, stepId, steps, locked, onChange, onQuantity }) {
  const [choice, setChoice] = useState('')
  const [warnId, setWarnId] = useState('')
  const selected = new Set(selectedIds || [])
  const onStep = partsOnStep({ bomLineIds: selectedIds }, lines)
  const available = (lines || []).filter((line) => !selected.has(line.id))
  const warned = (lines || []).find((line) => line.id === warnId) || null
  const otherSteps = warned
    ? (steps || []).filter((step) => step.id !== stepId && (step.bomLineIds || []).includes(warned.id))
    : []

  function orderedIds(ids) {
    const keep = new Set(ids)
    return (lines || []).map((line) => line.id).filter((id) => keep.has(id))
  }

  function add(id) {
    if (!id || selected.has(id)) return
    onChange(orderedIds([...(selectedIds || []), id]))
    setChoice('')
    setWarnId('')
  }

  function tryAdd(id) {
    if (!id) return
    const usedElsewhere = (steps || []).some(
      (step) => step.id !== stepId && (step.bomLineIds || []).includes(id),
    )
    if (usedElsewhere) {
      setWarnId(id)
      return
    }
    add(id)
  }

  return (
    <div className="balloon-picker">
      <h4>Parts on this step</h4>
      <p className="tool-list-note">
        Add the parts used on this step. Insert part in the instruction places the same balloon number.
      </p>
      {onStep.length === 0 ? <p className="tool-empty">No parts on this step yet.</p> : null}
      {onStep.length ? (
        <div className="step-parts">
          {onStep.map((line) => (
            <div className="step-part" key={line.id}>
              <Balloon number={line.balloon} />
              <span className="step-part-copy">
                <strong>{line.partNumber || 'No part number'}</strong>
                {line.description ? <small>{line.description}</small> : null}
              </span>
              <label className="step-part-qty">
                Qty on this step
                <input
                  value={quantities?.[line.id] || ''}
                  readOnly={locked}
                  onChange={(event) => onQuantity?.(line.id, event.target.value)}
                />
              </label>
              {locked ? (
                <span />
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    onChange((selectedIds || []).filter((id) => id !== line.id))
                    if (warnId === line.id) setWarnId('')
                  }}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      ) : null}
      {locked || available.length === 0 ? null : (
        <div className="step-part-add">
          <select aria-label="Part from the bill of materials" value={choice} onChange={(event) => setChoice(event.target.value)}>
            <option value="">Choose a part</option>
            {available.map((line) => (
              <option key={line.id} value={line.id}>
                {line.balloon}. {line.partNumber || 'Part'}
                {line.description ? ` — ${line.description}` : ''}
              </option>
            ))}
          </select>
          <button type="button" className="btn btn-secondary" disabled={!choice} onClick={() => tryAdd(choice)}>
            Add part
          </button>
        </div>
      )}
      {warned && otherSteps.length ? (
        <div className="part-warning" role="status">
          <strong>{warned.partNumber || 'This part'} is already in use.</strong>
          <p>
            It is on{' '}
            {joinNames(
              otherSteps.map((step) =>
                stepLabel(step, (steps || []).findIndex((item) => item.id === step.id) + 1),
              ),
            )}
            . You can still add it to this step.
          </p>
          <div className="part-warning-actions">
            <button type="button" className="btn btn-primary" onClick={() => add(warned.id)}>
              Add to this step anyway
            </button>
            <button type="button" className="btn btn-secondary" onClick={() => setWarnId('')}>
              Cancel
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}

export function StepTools({ equipment, selectedIds, locked, onChange }) {
  const [choice, setChoice] = useState('')
  const selected = new Set(selectedIds || [])
  const onStep = equipmentOnStep({ toolIds: selectedIds }, equipment)
  const available = (equipment || []).filter((item) => !selected.has(item.id))

  return (
    <div className="tool-list">
      <h4>Tools for this step</h4>
      <p className="tool-list-note">
        Choose tools from the master list in Doc Setup. Insert tool in the instruction places the same balloon
        number.
      </p>
      {equipment.length === 0 ? (
        <p className="tool-empty">Add tools to the master list in Doc Setup first.</p>
      ) : null}
      {onStep.length === 0 && equipment.length ? <p className="tool-empty">No tools chosen for this step yet.</p> : null}
      {onStep.length ? (
        <div className="step-parts">
          {onStep.map((item) => (
            <div className="step-part" key={item.id}>
              <Balloon number={item.balloon} tone="tool" />
              <span className="step-part-copy">
                <strong>{item.identifier || 'Tool'}</strong>
                {item.description ? <small>{item.description}</small> : null}
              </span>
              {locked ? (
                <span />
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => onChange((selectedIds || []).filter((id) => id !== item.id))}
                >
                  Remove
                </button>
              )}
            </div>
          ))}
        </div>
      ) : null}
      {locked || available.length === 0 ? null : (
        <div className="step-part-add">
          <select aria-label="Tool from the master list" value={choice} onChange={(event) => setChoice(event.target.value)}>
            <option value="">Choose a tool</option>
            {available.map((item) => (
              <option key={item.id} value={item.id}>
                {item.balloon}. {item.identifier || 'Tool'}
                {item.description ? ` — ${item.description}` : ''}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="btn btn-secondary"
            disabled={!choice}
            onClick={() => {
              if (!choice) return
              onChange([...(selectedIds || []), choice])
              setChoice('')
            }}
          >
            Add tool
          </button>
        </div>
      )}
    </div>
  )
}
