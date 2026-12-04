import BomList, { EquipmentList } from './BomList.jsx'
import Field from './Field.jsx'
import RichTextBox from './RichTextBox.jsx'
import SignalCard from './SignalCard.jsx'
import {
  DOCUMENT_TYPES,
  IMPROVEMENT_STATUSES,
  createImprovement,
  normalizeDocument,
} from './model.js'

function DocDrawer({
  form,
  locked,
  errors,
  invalid,
  gallery,
  onChange,
}) {
  function patch(partial) {
    onChange((current) => ({ ...current, ...partial }))
  }

  return (
    <div className="doc-drawer">
      <section className="panel">
        <h3>Document information</h3>
        <p className="section-note">
          These details match the introduction page. Fields marked * are required before a
          document can move to In Review or Released.
        </p>
        <div className="form-grid">
          <Field label="Title" required wide error={errors.fieldErrors.title}>
            <input
              className={invalid('title')}
              value={form.title}
              readOnly={locked}
              aria-invalid={Boolean(errors.fieldErrors.title)}
              onChange={(event) => patch({ title: event.target.value })}
            />
          </Field>
          <Field label="Document type">
            <select
              value={form.documentType}
              disabled={locked}
              onChange={(event) => patch({ documentType: event.target.value })}
            >
              {DOCUMENT_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Document number" required error={errors.fieldErrors.documentNumber}>
            <input
              className={invalid('documentNumber')}
              value={form.documentNumber}
              readOnly={locked}
              aria-invalid={Boolean(errors.fieldErrors.documentNumber)}
              onChange={(event) => patch({ documentNumber: event.target.value })}
            />
          </Field>
          <Field label="Revision" required error={errors.fieldErrors.revision}>
            <input
              className={invalid('revision')}
              value={form.revision}
              readOnly={locked}
              aria-invalid={Boolean(errors.fieldErrors.revision)}
              onChange={(event) => patch({ revision: event.target.value })}
            />
          </Field>
          <Field label="Assembly number" required error={errors.fieldErrors.partNumber}>
            <input
              className={invalid('partNumber')}
              value={form.partNumber}
              readOnly={locked}
              aria-invalid={Boolean(errors.fieldErrors.partNumber)}
              onChange={(event) => patch({ partNumber: event.target.value })}
            />
          </Field>
          <Field label="Department" required error={errors.fieldErrors.department}>
            <input
              className={invalid('department')}
              value={form.department}
              readOnly={locked}
              aria-invalid={Boolean(errors.fieldErrors.department)}
              onChange={(event) => patch({ department: event.target.value })}
            />
          </Field>
          <Field label="Prepared by" required error={errors.fieldErrors.preparedBy}>
            <input
              className={invalid('preparedBy')}
              value={form.preparedBy}
              readOnly={locked}
              aria-invalid={Boolean(errors.fieldErrors.preparedBy)}
              onChange={(event) => patch({ preparedBy: event.target.value })}
            />
          </Field>
          <Field label="Reviewer" hint="Required to release" error={errors.fieldErrors.reviewer}>
            <input
              className={invalid('reviewer')}
              value={form.reviewer}
              readOnly={locked}
              aria-invalid={Boolean(errors.fieldErrors.reviewer)}
              onChange={(event) => patch({ reviewer: event.target.value })}
            />
          </Field>
          <Field
            label="Effective date"
            hint="Required to release"
            error={errors.fieldErrors.effectiveDate}
          >
            <input
              type="date"
              className={invalid('effectiveDate')}
              value={form.effectiveDate}
              readOnly={locked}
              disabled={locked}
              aria-invalid={Boolean(errors.fieldErrors.effectiveDate)}
              onChange={(event) => patch({ effectiveDate: event.target.value })}
            />
          </Field>
        </div>
        {gallery('coverImages', null, form.coverImages)}
      </section>

      <section className="panel">
        <h3>General requirements</h3>
        <div className="form-grid">
          <Field label="Purpose" required wide error={errors.fieldErrors.purpose}>
            <RichTextBox
              value={form.purpose}
              readOnly={locked}
              invalid={Boolean(errors.fieldErrors.purpose)}
              onChange={(purpose) => patch({ purpose })}
            />
          </Field>
          <Field label="Scope" wide>
            <RichTextBox value={form.scope} readOnly={locked} onChange={(scope) => patch({ scope })} />
          </Field>
          <Field label="Safety requirements / PPE" wide>
            <RichTextBox
              value={form.safety}
              readOnly={locked}
              placeholder="PPE, lockout, and hazards. Write None if there are none."
              onChange={(safety) => patch({ safety })}
            />
          </Field>
          <EquipmentList
            tools={form.equipment || []}
            locked={locked}
            onChange={(equipment) => onChange((current) => normalizeDocument({ ...current, equipment }))}
          />
          {form.toolsEquipment ? (
            <Field label="Earlier tools or parts note" wide hint="Older free-text note. Move these items into the list above.">
              <RichTextBox
                value={form.toolsEquipment || ''}
                readOnly={locked}
                onChange={(toolsEquipment) => patch({ toolsEquipment })}
              />
            </Field>
          ) : null}
          <BomList
            lines={form.bomLines || []}
            locked={locked}
            onChange={(bomLines) => onChange((current) => normalizeDocument({ ...current, bomLines }))}
          />
          {form.materialsParts ? (
            <Field label="Bill of materials notes" wide hint="Optional notes. The imported list above is the source of truth.">
              <RichTextBox
                value={form.materialsParts || ''}
                readOnly={locked}
                onChange={(materialsParts) => patch({ materialsParts })}
              />
            </Field>
          ) : null}
          <Field label="References" wide>
            <RichTextBox
              value={form.references}
              readOnly={locked}
              placeholder="Drawings, specifications, and related documents."
              onChange={(references) => patch({ references })}
            />
          </Field>
        </div>
        {gallery('bomImages', null, form.bomImages)}
        {gallery('completedImages', null, form.completedImages, 'Completed assembly is the visual standard.')}
      </section>

      <section className="panel">
        <h3>Process improvements</h3>
        <p className="section-note">Suggestions stay with the document. Adopted items explain why a later revision exists.</p>
        {(form.improvements || []).map((item) => (
          <SignalCard key={item.id} kind="learn" kicker={item.status} title={item.owner || 'Improvement'}>
            <div className="card-grid">
              <Field label="Date">
                <input
                  type="date"
                  value={item.date}
                  readOnly={locked}
                  disabled={locked}
                  onChange={(event) =>
                    patch({
                      improvements: form.improvements.map((entry) =>
                        entry.id === item.id ? { ...entry, date: event.target.value } : entry,
                      ),
                    })
                  }
                />
              </Field>
              <Field label="Owner">
                <input
                  value={item.owner}
                  readOnly={locked}
                  onChange={(event) =>
                    patch({
                      improvements: form.improvements.map((entry) =>
                        entry.id === item.id ? { ...entry, owner: event.target.value } : entry,
                      ),
                    })
                  }
                />
              </Field>
              <Field label="Status">
                <select
                  value={item.status}
                  disabled={locked}
                  onChange={(event) =>
                    patch({
                      improvements: form.improvements.map((entry) =>
                        entry.id === item.id ? { ...entry, status: event.target.value } : entry,
                      ),
                    })
                  }
                >
                  {IMPROVEMENT_STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status[0].toUpperCase() + status.slice(1)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Proposal" wide>
                <textarea
                  rows={3}
                  value={item.proposal}
                  readOnly={locked}
                  onChange={(event) =>
                    patch({
                      improvements: form.improvements.map((entry) =>
                        entry.id === item.id ? { ...entry, proposal: event.target.value } : entry,
                      ),
                    })
                  }
                />
              </Field>
            </div>
            {locked ? null : (
              <button
                type="button"
                className="btn btn-quiet"
                onClick={() =>
                  patch({ improvements: form.improvements.filter((entry) => entry.id !== item.id) })
                }
              >
                Remove
              </button>
            )}
          </SignalCard>
        ))}
        {locked ? null : (
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => patch({ improvements: [...(form.improvements || []), createImprovement()] })}
          >
            Add improvement
          </button>
        )}
      </section>
    </div>
  )
}

export default DocDrawer
