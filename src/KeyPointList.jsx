import { KEY_POINT_KINDS } from './model.js'

const KIND_LABELS = {
  quality: 'Quality',
  safety: 'Safety',
  knack: 'Knack',
}

export function KeyPointReadout({ points }) {
  const items = (points || []).filter((item) => item.text.trim())
  if (!items.length) return null
  return (
    <ul className="key-point-list">
      {items.map((item) => (
        <li key={item.id} className={`key-point kind-${item.kind}`}>
          <span className="key-point-kind">{KIND_LABELS[item.kind] || item.kind}</span>
          <span>{item.text}</span>
        </li>
      ))}
    </ul>
  )
}

function KeyPointList({ points, locked, onChange, onAdd, onRemove }) {
  return (
    <div className="key-point-editor">
      {(points || []).map((item) => (
        <div key={item.id} className={`key-point-row kind-${item.kind}`}>
          <select
            value={item.kind}
            disabled={locked}
            aria-label="Key point type"
            onChange={(event) => onChange(item.id, { kind: event.target.value })}
          >
            {KEY_POINT_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {KIND_LABELS[kind]}
              </option>
            ))}
          </select>
          <input
            value={item.text}
            readOnly={locked}
            placeholder="A short key point a new operator must not miss"
            onChange={(event) => onChange(item.id, { text: event.target.value })}
          />
          {locked ? null : (
            <button type="button" className="btn btn-quiet" onClick={() => onRemove(item.id)}>
              Remove
            </button>
          )}
        </div>
      ))}
      {locked ? null : (
        <button type="button" className="btn btn-secondary" onClick={onAdd}>
          Add key point
        </button>
      )}
    </div>
  )
}

export default KeyPointList
