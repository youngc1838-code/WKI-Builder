import Field from './Field.jsx'
import KeyPointList from './KeyPointList.jsx'
import PhotoStage from './PhotoStage.jsx'
import RichTextBox from './RichTextBox.jsx'
import SignalCard from './SignalCard.jsx'
import { StepParts, StepTools } from './StepLinks.jsx'
import {
  CTQ_METHODS,
  LESSON_SOURCES,
  RECORD_ON,
  VERIFY_FREQUENCIES,
  createCtq,
  createLesson,
  createMistake,
  createVerification,
  methodLabel,
  recordLabel,
} from './model.js'
import { plainText } from './richText.js'

function MiniPhoto({
  image,
  label,
  locked,
  imageUrls,
  imagesReady,
  onAddFiles,
  onEdit,
  onTrim,
  onRemove,
  onContextMenu,
}) {
  return (
    <div className="mini-photo">
      <p className="signal-kicker">{label}</p>
      {image && imageUrls[image.id] ? (
        <img
          src={imageUrls[image.id]}
          alt={image.caption || label}
          onContextMenu={(event) => {
            if (locked) return
            event.preventDefault()
            onContextMenu?.(event, image.attachmentId)
          }}
        />
      ) : (
        <p className="image-empty">{imagesReady && image ? 'Photo missing from storage.' : 'No photo yet.'}</p>
      )}
      {locked ? null : (
        <div className="photo-actions">
          <label className="btn btn-secondary file-button">
            {image ? 'Replace' : 'Add photo'}
            <input
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(event) => {
                onAddFiles(event.target.files)
                event.currentTarget.value = ''
              }}
            />
          </label>
          {image && imageUrls[image.id] ? (
            <button type="button" className="btn btn-secondary" onClick={() => onEdit(image.attachmentId)}>
              Markup
            </button>
          ) : null}
          {image && imageUrls[image.id] ? (
            <button type="button" className="btn btn-secondary" onClick={() => onTrim(image.attachmentId)}>
              Trim
            </button>
          ) : null}
          {image ? (
            <button type="button" className="btn btn-danger" onClick={() => onRemove(image.attachmentId, image.id)}>
              Remove
            </button>
          ) : null}
        </div>
      )}
    </div>
  )
}

function addUnique(list, id) {
  if (!id || (list || []).includes(id)) return list || []
  return [...(list || []), id]
}

function StepCanvas({
  step,
  index,
  total,
  locked,
  errors,
  imageUrls,
  imagesReady,
  selectedPhotoId,
  bomLines,
  equipment,
  steps,
  onSelectPhoto,
  onChange,
  onAddFiles,
  onEdit,
  onTrim,
  onRemove,
  onCaption,
  onReorderImages,
  onContextMenu,
  onDuplicate,
  onRemoveStep,
  onMistakeFiles,
  onMistakeEdit,
  onMistakeTrim,
  onMistakeRemove,
  onMistakeMenu,
}) {
  function patch(partial) {
    onChange(partial)
  }

  function insertProps() {
    return {
      allowInsert: true,
      parts: bomLines || [],
      tools: equipment || [],
      onInsertPart: (id) => patch({ bomLineIds: addUnique(step.bomLineIds, id) }),
      onInsertTool: (id) => patch({ toolIds: addUnique(step.toolIds, id) }),
    }
  }

  function updateList(key, id, partial) {
    patch({
      [key]: (step[key] || []).map((item) => (item.id === id ? { ...item, ...partial } : item)),
    })
  }

  function removeList(key, id) {
    patch({ [key]: (step[key] || []).filter((item) => item.id !== id) })
  }

  return (
    <div className="step-canvas">
      <PhotoStage
        images={step.images}
        locked={locked}
        imageUrls={imageUrls}
        imagesReady={imagesReady}
        selectedId={selectedPhotoId}
        onSelect={onSelectPhoto}
        onAddFiles={onAddFiles}
        onEdit={onEdit}
        onTrim={onTrim}
        onRemove={onRemove}
        onCaption={onCaption}
        onReorder={onReorderImages}
        onContextMenu={onContextMenu}
      />

      <div className="step-guide">
        <p className="signal-kicker">
          Step {index + 1} of {total}
        </p>
        <Field label="Step title" wide>
          <input
            value={step.title || ''}
            readOnly={locked}
            placeholder="Seat the seal"
            onChange={(event) => patch({ title: event.target.value })}
          />
        </Field>
        <Field
          label="Do this"
          required
          wide
          hint="One important step. A first-time operator should be able to read this once."
          error={errors.fieldErrors.steps && !plainText(step.instruction) ? errors.fieldErrors.steps : ''}
        >
          <RichTextBox
            value={step.instruction}
            readOnly={locked}
            invalid={Boolean(errors.fieldErrors.steps) && !plainText(step.instruction)}
            placeholder="Wipe the bore. Press with SP-14 until the seal face is flush."
            onChange={(instruction) => patch({ instruction })}
            {...insertProps()}
          />
        </Field>

        <div className="guide-block">
          <p className="signal-kicker">Key points</p>
          <KeyPointList
            points={step.keyPoints}
            locked={locked}
            onChange={(id, partial) => updateList('keyPoints', id, partial)}
            onAdd={() =>
              patch({
                keyPoints: [
                  ...(step.keyPoints || []),
                  { id: crypto.randomUUID(), text: '', kind: 'knack' },
                ],
              })
            }
            onRemove={(id) => removeList('keyPoints', id)}
          />
        </div>

        <StepParts
          lines={bomLines || []}
          selectedIds={step.bomLineIds}
          quantities={step.partQuantities}
          stepId={step.id}
          steps={steps || []}
          locked={locked}
          onChange={(bomLineIds) => patch({ bomLineIds, partQuantities: step.partQuantities })}
          onQuantity={(id, quantity) =>
            patch({
              partQuantities: quantity.trim()
                ? { ...(step.partQuantities || {}), [id]: quantity }
                : Object.fromEntries(
                    Object.entries(step.partQuantities || {}).filter(([key]) => key !== id),
                  ),
            })
          }
        />
        <StepTools
          equipment={equipment || []}
          selectedIds={step.toolIds}
          locked={locked}
          onChange={(toolIds) => patch({ toolIds })}
        />
        {step.toolsOrParts ? (
          <Field label="Required tools or parts" wide hint="Older free-text note. Use Insert tool and Insert part above.">
            <RichTextBox
              value={step.toolsOrParts}
              readOnly={locked}
              placeholder="Fixture, wrench, kit number."
              onChange={(toolsOrParts) => patch({ toolsOrParts })}
              {...insertProps()}
            />
          </Field>
        ) : null}

        <Field label="Safety note" wide hint="Leave blank if this step has no extra hazard.">
          <RichTextBox
            value={step.safetyNote}
            readOnly={locked}
            onChange={(safetyNote) => patch({ safetyNote })}
            {...insertProps()}
          />
        </Field>

        <div className="guide-block">
          <p className="signal-kicker">Critical to quality</p>
          <p className="field-hint">Would a first-time operator miss this characteristic?</p>
          {(step.ctqs || []).map((item) => (
            <SignalCard key={item.id} kind="ctq" kicker="CTQ">
              <div className="card-grid">
                <Field label="Characteristic" wide>
                  <input
                    value={item.name}
                    readOnly={locked}
                    placeholder="Seal face flushness"
                    onChange={(event) => updateList('ctqs', item.id, { name: event.target.value })}
                  />
                </Field>
                <Field label="Spec">
                  <input
                    className="spec-input"
                    value={item.spec}
                    readOnly={locked}
                    placeholder="Flush within 0.2 mm"
                    onChange={(event) => updateList('ctqs', item.id, { spec: event.target.value })}
                  />
                </Field>
                <Field label="Method">
                  <select
                    value={item.method}
                    disabled={locked}
                    onChange={(event) => updateList('ctqs', item.id, { method: event.target.value })}
                  >
                    {CTQ_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {methodLabel(method)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Gage ID">
                  <input
                    value={item.gageId}
                    readOnly={locked}
                    onChange={(event) => updateList('ctqs', item.id, { gageId: event.target.value })}
                  />
                </Field>
                <Field label="Record on">
                  <select
                    value={item.recordOn}
                    disabled={locked}
                    onChange={(event) => updateList('ctqs', item.id, { recordOn: event.target.value })}
                  >
                    {RECORD_ON.map((value) => (
                      <option key={value} value={value}>
                        {recordLabel(value)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Balloon">
                  <input
                    value={item.balloon}
                    readOnly={locked}
                    onChange={(event) => updateList('ctqs', item.id, { balloon: event.target.value })}
                  />
                </Field>
              </div>
              {locked ? null : (
                <button type="button" className="btn btn-quiet" onClick={() => removeList('ctqs', item.id)}>
                  Remove CTQ
                </button>
              )}
            </SignalCard>
          ))}
          {locked ? null : (
            <button type="button" className="btn btn-secondary" onClick={() => patch({ ctqs: [...(step.ctqs || []), createCtq()] })}>
              Add CTQ
            </button>
          )}
        </div>

        <div className="guide-block">
          <p className="signal-kicker">Verification</p>
          {(step.verifications || []).map((item) => (
            <SignalCard key={item.id} kind="verify" kicker="Verify">
              <div className="card-grid">
                <Field label="What to check" wide>
                  <input
                    value={item.what}
                    readOnly={locked}
                    placeholder="Each screw reads 12 N·m ± 1"
                    onChange={(event) => updateList('verifications', item.id, { what: event.target.value })}
                  />
                </Field>
                <Field label="Pass criteria" wide>
                  <input
                    value={item.passCriteria}
                    readOnly={locked}
                    placeholder="All six in spec. Wrench ID on the traveler."
                    onChange={(event) =>
                      updateList('verifications', item.id, { passCriteria: event.target.value })
                    }
                  />
                </Field>
                <Field label="Method">
                  <select
                    value={item.method}
                    disabled={locked}
                    onChange={(event) => updateList('verifications', item.id, { method: event.target.value })}
                  >
                    {CTQ_METHODS.map((method) => (
                      <option key={method} value={method}>
                        {methodLabel(method)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Frequency">
                  <select
                    value={item.frequency}
                    disabled={locked}
                    onChange={(event) =>
                      updateList('verifications', item.id, { frequency: event.target.value })
                    }
                  >
                    {VERIFY_FREQUENCIES.map((value) => (
                      <option key={value} value={value}>
                        {value === 'each' ? 'Each unit' : value === 'first-last' ? 'First and last' : 'Sample'}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Gage ID">
                  <input
                    value={item.gageId}
                    readOnly={locked}
                    onChange={(event) => updateList('verifications', item.id, { gageId: event.target.value })}
                  />
                </Field>
                <Field label="Record on">
                  <select
                    value={item.recordOn}
                    disabled={locked}
                    onChange={(event) => updateList('verifications', item.id, { recordOn: event.target.value })}
                  >
                    {RECORD_ON.map((value) => (
                      <option key={value} value={value}>
                        {recordLabel(value)}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              {locked ? null : (
                <button type="button" className="btn btn-quiet" onClick={() => removeList('verifications', item.id)}>
                  Remove verification
                </button>
              )}
            </SignalCard>
          ))}
          {locked ? null : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => patch({ verifications: [...(step.verifications || []), createVerification()] })}
            >
              Add verification
            </button>
          )}
          {!step.ctqs?.length && !step.verifications?.length && plainText(step.qualityCheck) ? (
            <Field label="Legacy quality check" wide hint="Move this into a CTQ or verification card when you can.">
              <RichTextBox
                value={step.qualityCheck}
                readOnly={locked}
                onChange={(qualityCheck) => patch({ qualityCheck })}
                {...insertProps()}
              />
            </Field>
          ) : null}
        </div>

        <div className="guide-block">
          <p className="signal-kicker">Common mistakes</p>
          {(step.mistakes || []).map((item) => (
            <SignalCard key={item.id} kind="dont" kicker="Don't" title={item.title || 'Wrong vs right'}>
              <Field label="Title" wide>
                <input
                  value={item.title}
                  readOnly={locked}
                  placeholder="Twisted or proud seal"
                  onChange={(event) => updateList('mistakes', item.id, { title: event.target.value })}
                />
              </Field>
              <div className="mistake-pair">
                <div className="mistake-side is-wrong">
                  <Field label="Wrong" wide>
                    <textarea
                      rows={3}
                      value={item.wrongNote}
                      readOnly={locked}
                      onChange={(event) => updateList('mistakes', item.id, { wrongNote: event.target.value })}
                    />
                  </Field>
                  <MiniPhoto
                    image={item.wrongImage}
                    label="Wrong photo"
                    locked={locked}
                    imageUrls={imageUrls}
                    imagesReady={imagesReady}
                    onAddFiles={(files) => onMistakeFiles(item.id, 'wrongImage', files)}
                    onEdit={(attachmentId) => onMistakeEdit(item.id, 'wrongImage', attachmentId)}
                    onTrim={(attachmentId) => onMistakeTrim(item.id, 'wrongImage', attachmentId)}
                    onRemove={(attachmentId, blobId) =>
                      onMistakeRemove(item.id, 'wrongImage', attachmentId, blobId)
                    }
                    onContextMenu={(event, attachmentId) =>
                      onMistakeMenu(event, item.id, 'wrongImage', attachmentId)
                    }
                  />
                </div>
                <div className="mistake-side is-right">
                  <Field label="Right" wide>
                    <textarea
                      rows={3}
                      value={item.rightNote}
                      readOnly={locked}
                      onChange={(event) => updateList('mistakes', item.id, { rightNote: event.target.value })}
                    />
                  </Field>
                  <MiniPhoto
                    image={item.rightImage}
                    label="Right photo"
                    locked={locked}
                    imageUrls={imageUrls}
                    imagesReady={imagesReady}
                    onAddFiles={(files) => onMistakeFiles(item.id, 'rightImage', files)}
                    onEdit={(attachmentId) => onMistakeEdit(item.id, 'rightImage', attachmentId)}
                    onTrim={(attachmentId) => onMistakeTrim(item.id, 'rightImage', attachmentId)}
                    onRemove={(attachmentId, blobId) =>
                      onMistakeRemove(item.id, 'rightImage', attachmentId, blobId)
                    }
                    onContextMenu={(event, attachmentId) =>
                      onMistakeMenu(event, item.id, 'rightImage', attachmentId)
                    }
                  />
                </div>
              </div>
              {locked ? null : (
                <button type="button" className="btn btn-quiet" onClick={() => removeList('mistakes', item.id)}>
                  Remove pair
                </button>
              )}
            </SignalCard>
          ))}
          {locked ? null : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => patch({ mistakes: [...(step.mistakes || []), createMistake()] })}
            >
              Add wrong vs right
            </button>
          )}
        </div>

        <div className="guide-block">
          <p className="signal-kicker">Lessons learned</p>
          {(step.lessons || []).map((item) => (
            <SignalCard key={item.id} kind="learn" kicker="Why this matters">
              <div className="card-grid">
                <Field label="Date">
                  <input
                    type="date"
                    value={item.date}
                    readOnly={locked}
                    disabled={locked}
                    onChange={(event) => updateList('lessons', item.id, { date: event.target.value })}
                  />
                </Field>
                <Field label="Source">
                  <select
                    value={item.source}
                    disabled={locked}
                    onChange={(event) => updateList('lessons', item.id, { source: event.target.value })}
                  >
                    {LESSON_SOURCES.map((source) => (
                      <option key={source} value={source}>
                        {source[0].toUpperCase() + source.slice(1)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="What happened" wide>
                  <textarea
                    rows={3}
                    value={item.whatHappened}
                    readOnly={locked}
                    onChange={(event) => updateList('lessons', item.id, { whatHappened: event.target.value })}
                  />
                </Field>
                <Field label="Change made" wide>
                  <textarea
                    rows={3}
                    value={item.changeMade}
                    readOnly={locked}
                    onChange={(event) => updateList('lessons', item.id, { changeMade: event.target.value })}
                  />
                </Field>
              </div>
              {locked ? null : (
                <button type="button" className="btn btn-quiet" onClick={() => removeList('lessons', item.id)}>
                  Remove lesson
                </button>
              )}
            </SignalCard>
          ))}
          {locked ? null : (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => patch({ lessons: [...(step.lessons || []), createLesson()] })}
            >
              Add lesson
            </button>
          )}
        </div>

        {step.imageNote ? (
          <Field label="Existing image description" wide>
            <RichTextBox
              value={step.imageNote}
              readOnly={locked}
              onChange={(imageNote) => patch({ imageNote })}
            />
          </Field>
        ) : null}

        {locked ? null : (
          <div className="step-actions">
            <button type="button" className="btn btn-secondary" onClick={onDuplicate}>
              Duplicate
            </button>
            <button type="button" className="btn btn-danger" onClick={onRemoveStep}>
              Remove step
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

export default StepCanvas
