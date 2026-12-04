import { AnnotationPreview } from './ImageEditor.jsx'
import { KeyPointReadout } from './KeyPointList.jsx'
import SignalCard from './SignalCard.jsx'
import { equipmentOnStep, frequencyLabel, methodLabel, partsOnStep, recordLabel, refMaps } from './model.js'
import { plainText, toEditorHtml } from './richText.js'

function RichContent({ value, parts, tools }) {
  if (!plainText(value)) return null
  return (
    <div
      className="rich-text"
      dangerouslySetInnerHTML={{ __html: toEditorHtml(value, parts, tools) }}
    />
  )
}

function LinkedList({ title, items, tone }) {
  if (!items.length) return null
  return (
    <section className={tone === 'tool' ? 'operator-tools' : 'operator-parts'}>
      <p className="signal-kicker">{title}</p>
      <ul className="step-link-readout">
        {items.map((item) => (
          <li key={item.id}>
            <span className={tone === 'tool' ? 'balloon balloon-tool' : 'balloon'}>{item.balloon}</span>
            <span>
              <strong>{item.partNumber || item.identifier || (tone === 'tool' ? 'Tool' : 'Part')}</strong>
              {item.description ? ` · ${item.description}` : ''}
              {item.qty ? ` · Qty ${item.qty}` : ''}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

function PhotoBlock({ image, imageUrls, emptyLabel }) {
  if (!image) {
    return <div className="print-photo-blank operator-photo-blank">{emptyLabel}</div>
  }
  const src = imageUrls[image.id]
  return (
    <figure className="operator-figure">
      {src ? (
        <AnnotationPreview src={src} annotations={image.annotations || []} alt={image.caption || emptyLabel} />
      ) : (
        <div className="print-photo-blank">{emptyLabel}</div>
      )}
      {plainText(image.caption) ? <figcaption>{image.caption}</figcaption> : null}
    </figure>
  )
}

export function OperatorStepBody({ step, index, total, imageUrls, doc }) {
  const photos = step.images || []
  const ctqs = step.ctqs || []
  const verifications = step.verifications || []
  const mistakes = step.mistakes || []
  const lessons = (step.lessons || []).filter((item) => plainText(item.whatHappened) || plainText(item.changeMade))
  const fallbackQuality = !ctqs.length && !verifications.length && plainText(step.qualityCheck)
  const { parts, tools } = refMaps(doc || {})
  const linkedParts = partsOnStep(step, doc?.bomLines).map((item) => ({
    ...item,
    qty: step.partQuantities?.[item.id],
  }))
  const linkedTools = equipmentOnStep(step, doc?.equipment)

  return (
    <div className="operator-step">
      <header className="operator-heading">
        <p className="signal-kicker">
          Step {index + 1}
          {total ? ` of ${total}` : ''}
        </p>
        <h2>
          {step.title.trim() || `Step ${index + 1}`}
        </h2>
      </header>

      <div className="operator-photos">
        {photos.length ? (
          photos.map((image) => (
            <PhotoBlock
              key={image.attachmentId || image.id}
              image={image}
              imageUrls={imageUrls}
              emptyLabel="This photo is not in browser storage."
            />
          ))
        ) : (
          <div className="operator-empty">This step has no photo. A first-time operator should see the work before reading it.</div>
        )}
      </div>

      <section className="operator-do">
        <p className="signal-kicker">Do this</p>
        {plainText(step.instruction) ? (
          <RichContent value={step.instruction} parts={parts} tools={tools} />
        ) : (
          <p className="operator-empty">No instruction yet.</p>
        )}
      </section>

      <KeyPointReadout points={step.keyPoints} />

      <LinkedList title="Parts on this step" items={linkedParts} />
      <LinkedList title="Tools, consumables, and supplies" items={linkedTools} tone="tool" />

      {plainText(step.toolsOrParts) ? (
        <div className="operator-tools">
          <p className="signal-kicker">Tools or parts</p>
          <RichContent value={step.toolsOrParts} parts={parts} tools={tools} />
        </div>
      ) : null}

      {plainText(step.safetyNote) ? (
        <SignalCard kind="caution" kicker="Safety" title="Hold this hazard in mind">
          <RichContent value={step.safetyNote} parts={parts} tools={tools} />
        </SignalCard>
      ) : null}

      {ctqs.map((item) => (
        <SignalCard key={item.id} kind="ctq" kicker="CTQ" title={item.name || 'Critical characteristic'}>
          {item.spec ? <p className="spec-line">{item.spec}</p> : null}
          <p className="signal-meta">
            {methodLabel(item.method)}
            {item.gageId ? ` · Gage ${item.gageId}` : ''}
            {item.balloon ? ` · Balloon ${item.balloon}` : ''}
            {` · ${recordLabel(item.recordOn)}`}
          </p>
        </SignalCard>
      ))}

      {verifications.map((item) => (
        <SignalCard key={item.id} kind="verify" kicker="Verify" title={item.what || 'Check'}>
          {item.passCriteria ? <p>{item.passCriteria}</p> : null}
          <p className="signal-meta">
            {methodLabel(item.method)} · {frequencyLabel(item.frequency)}
            {item.gageId ? ` · Gage ${item.gageId}` : ''}
            {` · Record on ${recordLabel(item.recordOn)}`}
          </p>
        </SignalCard>
      ))}

      {fallbackQuality ? (
        <SignalCard kind="verify" kicker="Verify" title="Quality check">
          <RichContent value={step.qualityCheck} parts={parts} tools={tools} />
        </SignalCard>
      ) : null}

      {mistakes.map((item) => (
        <SignalCard key={item.id} kind="dont" kicker="Don't" title={item.title || 'Common mistake'}>
          <div className="mistake-pair">
            <div className="mistake-side is-wrong">
              <p className="signal-kicker">Wrong</p>
              <PhotoBlock image={item.wrongImage} imageUrls={imageUrls} emptyLabel="No wrong-way photo" />
              {item.wrongNote ? <p>{item.wrongNote}</p> : null}
            </div>
            <div className="mistake-side is-right">
              <p className="signal-kicker">Right</p>
              <PhotoBlock image={item.rightImage} imageUrls={imageUrls} emptyLabel="No right-way photo" />
              {item.rightNote ? <p>{item.rightNote}</p> : null}
            </div>
          </div>
        </SignalCard>
      ))}

      {lessons.map((item) => (
        <SignalCard key={item.id} kind="learn" kicker="Why this matters" title={item.changeMade || 'Lesson learned'}>
          {item.whatHappened ? <p>{item.whatHappened}</p> : null}
          <p className="signal-meta">
            {item.source}
            {item.date ? ` · ${item.date}` : ''}
          </p>
        </SignalCard>
      ))}
    </div>
  )
}

function OperatorStep({ step, index, total, imageUrls, doc, onPrev, onNext }) {
  return (
    <div className="operator-pane">
      <OperatorStepBody step={step} index={index} total={total} imageUrls={imageUrls} doc={doc} />
      <div className="operator-nav">
        <button type="button" className="btn btn-secondary" disabled={!onPrev} onClick={onPrev}>
          Previous step
        </button>
        <button type="button" className="btn btn-primary" disabled={!onNext} onClick={onNext}>
          Next step
        </button>
      </div>
    </div>
  )
}

export default OperatorStep
