import { stepCompleteness } from './model.js'

function StepRail({
  steps,
  activeView,
  locked,
  onSelect,
  onAdd,
  onReorder,
}) {
  function move(fromIndex, toIndex) {
    if (locked || !onReorder) return
    onReorder(fromIndex, toIndex)
  }

  return (
    <nav className="step-rail" aria-label="Document sections">
      <button
        type="button"
        className={activeView === 'setup' ? 'rail-item is-active' : 'rail-item'}
        onClick={() => onSelect('setup')}
      >
        <span className="rail-index">Doc</span>
        <span className="rail-label">Setup</span>
      </button>

      {(steps || []).map((step, index) => {
        const complete = stepCompleteness(step)
        return (
          <button
            key={step.id}
            type="button"
            draggable={!locked}
            className={activeView === step.id ? 'rail-item is-active' : 'rail-item'}
            onClick={() => onSelect(step.id)}
            onDragStart={(event) => {
              event.dataTransfer.setData('text/step-index', String(index))
              event.dataTransfer.effectAllowed = 'move'
            }}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault()
              const from = Number(event.dataTransfer.getData('text/step-index'))
              if (Number.isInteger(from)) move(from, index)
            }}
          >
            <span className="rail-index">{index + 1}</span>
            <span className="rail-copy">
              <span className="rail-label">{step.title.trim() || `Step ${index + 1}`}</span>
              <span className="rail-dots">
                {complete.hasCtq ? <span className="dot dot-ctq" title="CTQ">CTQ</span> : null}
                {complete.hasSafety ? <span className="dot dot-caution" title="Safety">!</span> : null}
                {!complete.hasPhoto ? <span className="dot dot-gap" title="No photo">Photo</span> : null}
                {!complete.hasInstruction ? <span className="dot dot-gap" title="No instruction">Do</span> : null}
                {complete.ctqIncomplete ? <span className="dot dot-gap" title="CTQ incomplete">Spec</span> : null}
              </span>
            </span>
          </button>
        )
      })}

      {locked ? null : (
        <button type="button" className="rail-item rail-add" onClick={onAdd}>
          <span className="rail-index">+</span>
          <span className="rail-label">Add step</span>
        </button>
      )}
    </nav>
  )
}

export default StepRail
