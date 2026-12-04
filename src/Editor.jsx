import { useEffect, useRef, useState } from 'react'
import { getImage, prepareImageBlob, putImage } from './imageStore.js'
import ImageEditor from './ImageEditor.jsx'
import CropDialog from './CropDialog.jsx'
import { renderComposite, loadHtmlImage } from './composite.js'
import { remapAnnotations } from './annotations.js'
import PrintSheet from './PrintSheet.jsx'
import ImageGallery from './ImageGallery.jsx'
import DocDrawer from './DocDrawer.jsx'
import OperatorStep from './OperatorStep.jsx'
import StepCanvas from './StepCanvas.jsx'
import StepRail from './StepRail.jsx'
import {
  collectImages,
  createStep,
  formatWhen,
  isLockedStatus,
  moveItem,
  prepareForSave,
  statusClass,
  validateDocument,
} from './model.js'

const emptyErrors = { fieldErrors: {}, messages: [] }

function imagesFor(doc, target) {
  if (!target) return []
  if (target.list === 'steps') {
    return doc.steps.find((step) => step.id === target.stepId)?.images || []
  }
  if (target.list === 'wrongImage' || target.list === 'rightImage') {
    const image = doc.steps
      .find((step) => step.id === target.stepId)
      ?.mistakes?.find((item) => item.id === target.mistakeId)?.[target.list]
    return image ? [image] : []
  }
  return doc[target.list] || []
}

function withImages(doc, target, images) {
  if (target.list === 'steps') {
    return {
      ...doc,
      steps: doc.steps.map((step) => (step.id === target.stepId ? { ...step, images } : step)),
    }
  }
  if (target.list === 'wrongImage' || target.list === 'rightImage') {
    return {
      ...doc,
      steps: doc.steps.map((step) => {
        if (step.id !== target.stepId) return step
        return {
          ...step,
          mistakes: (step.mistakes || []).map((item) =>
            item.id === target.mistakeId ? { ...item, [target.list]: images[0] || null } : item,
          ),
        }
      }),
    }
  }
  return { ...doc, [target.list]: images }
}

function Editor({ initialDocument, isSaved, onBack, onSave, onCreateRevision, onDelete, onRegisterFlush }) {
  const [form, setForm] = useState(initialDocument)
  const [locked, setLocked] = useState(isLockedStatus(initialDocument.status))
  const [errors, setErrors] = useState(emptyErrors)
  const [notice, setNotice] = useState('')
  const [saveFailed, setSaveFailed] = useState(false)
  const [imageMessage, setImageMessage] = useState('')
  const [imageUrls, setImageUrls] = useState({})
  const [imagesReady, setImagesReady] = useState(false)
  const [editingImage, setEditingImage] = useState(null)
  const [importCrop, setImportCrop] = useState(null)
  const [cardMenu, setCardMenu] = useState(null)
  const [cardTrim, setCardTrim] = useState(null)
  const [showPrint, setShowPrint] = useState(false)
  const [mode, setMode] = useState('author')
  const [activeView, setActiveView] = useState(() => initialDocument.steps[0]?.id || 'setup')
  const [selectedPhotoId, setSelectedPhotoId] = useState('')
  const previewUrls = useRef([])
  const [savedJson, setSavedJson] = useState(() => JSON.stringify(initialDocument))
  const dirty = JSON.stringify(form) !== savedJson
  const formRef = useRef(form)
  const lockedRef = useRef(locked)
  const savedJsonRef = useRef(savedJson)
  const finishSaveRef = useRef(null)

  const activeStepIndex = form.steps.findIndex((step) => step.id === activeView)
  const activeStep = activeStepIndex >= 0 ? form.steps[activeStepIndex] : null

  useEffect(() => {
    document.body.classList.toggle('print-preview', showPrint)
    if (showPrint) window.scrollTo(0, 0)
    return () => document.body.classList.remove('print-preview')
  }, [showPrint])

  useEffect(() => {
    function handleBeforeUnload(event) {
      if (!dirty) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handleBeforeUnload)
    return () => window.removeEventListener('beforeunload', handleBeforeUnload)
  }, [dirty])

  useEffect(() => {
    const urls = previewUrls.current
    return () => {
      for (const url of urls) URL.revokeObjectURL(url)
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function loadPreviews() {
      const map = {}
      const created = []
      const photos = collectImages(initialDocument)
      for (const image of photos) {
        try {
          const blob = await getImage(image.id)
          if (cancelled || !blob) continue
          const url = URL.createObjectURL(blob)
          created.push(url)
          map[image.id] = url
        } catch {
          // A missing photo is shown on the step. The document text stays available.
        }
      }
      if (cancelled) {
        for (const url of created) URL.revokeObjectURL(url)
        return
      }
      previewUrls.current.push(...created)
      setImageUrls((current) => ({ ...current, ...map }))
      setImagesReady(true)
    }

    loadPreviews()
    return () => {
      cancelled = true
    }
  }, [initialDocument])

  function changeForm(recipe) {
    if (locked) return
    setNotice('')
    setForm((current) => {
      const next = recipe(current)
      setErrors((existing) => (existing.messages.length ? validateDocument(next) : existing))
      return next
    })
  }

  function finishSave(next, message) {
    setForm(next)
    const ok = onSave(next)
    if (!ok) {
      setNotice('')
      setSaveFailed(true)
      return false
    }
    setSaveFailed(false)
    setSavedJson(JSON.stringify(next))
    setLocked(isLockedStatus(next.status))
    setErrors(emptyErrors)
    setNotice(message)
    return true
  }

  useEffect(() => {
    formRef.current = form
    lockedRef.current = locked
    savedJsonRef.current = savedJson
    finishSaveRef.current = finishSave
  })

  useEffect(() => {
    if (!onRegisterFlush) return undefined
    return onRegisterFlush(() => {
      const current = formRef.current
      if (lockedRef.current) return { ok: true, skipped: true }
      if (JSON.stringify(current) === savedJsonRef.current) return { ok: true, skipped: true }
      const result = validateDocument(current)
      if (result.messages.length) {
        setErrors(result)
        return { ok: false, reason: 'required' }
      }
      const saved = finishSaveRef.current(prepareForSave(current), 'Saved in this browser.')
      return saved ? { ok: true } : { ok: false, reason: 'save' }
    })
  }, [onRegisterFlush])

  function advanceImport(queue) {
    const nextIndex = queue.index + 1
    if (nextIndex >= queue.items.length) {
      for (const item of queue.items) URL.revokeObjectURL(item.url)
      setImportCrop(null)
      return
    }
    setImportCrop({ ...queue, index: nextIndex })
  }

  async function storeNewImage(target, source) {
    const blob = await prepareImageBlob(source)
    const id = crypto.randomUUID()
    await putImage(id, blob)
    const url = URL.createObjectURL(blob)
    previewUrls.current.push(url)
    setImageUrls((current) => ({ ...current, [id]: url }))
    setNotice('')
    const image = { id, attachmentId: id, caption: '', annotations: [], compositeId: '' }
    setForm((current) => {
      const existing = imagesFor(current, target)
      const nextImages = target.list === 'wrongImage' || target.list === 'rightImage' ? [image] : [...existing, image]
      return withImages(current, target, nextImages)
    })
    if (target.list === 'steps') setSelectedPhotoId(id)
  }

  function queueImport(target, fileList) {
    if (locked) return
    const files = [...(fileList || [])]
    const images = files.filter((file) => String(file.type || '').startsWith('image/'))
    const rejected = files.filter((file) => !String(file.type || '').startsWith('image/'))
    if (rejected.length) {
      setImageMessage(rejected.map((file) => `${file.name || 'File'}: Choose an image file.`).join(' '))
    } else {
      setImageMessage('')
    }
    if (!images.length) return
    setImportCrop({
      target,
      index: 0,
      items: images.map((file) => ({ file, url: URL.createObjectURL(file) })),
    })
  }

  async function acceptImport(source) {
    const queue = importCrop
    if (!queue) return
    const current = queue.items[queue.index]
    try {
      await storeNewImage(queue.target, source || current.file)
    } catch (error) {
      setImageMessage(`${current.file.name || 'Image'}: ${error.message || 'could not be stored.'}`)
    }
    advanceImport(queue)
  }

  async function replaceAttachmentImage(target, attachmentId, source, annotations) {
    const blob = await prepareImageBlob(source)
    const id = crypto.randomUUID()
    await putImage(id, blob)
    const url = URL.createObjectURL(blob)
    previewUrls.current.push(url)
    setImageUrls((current) => ({ ...current, [id]: url }))
    setNotice('')
    setForm((current) =>
      withImages(
        current,
        target,
        imagesFor(current, target).map((image) =>
          image.attachmentId === attachmentId ? { ...image, id, annotations } : image,
        ),
      ),
    )
  }

  function removeImage(target, attachmentId, blobId) {
    const stillUsed = collectImages(form).some(
      (image) => image.id === blobId && image.attachmentId !== attachmentId,
    )
    changeForm((current) =>
      withImages(
        current,
        target,
        imagesFor(current, target).filter((image) => image.attachmentId !== attachmentId),
      ),
    )
    if (!stillUsed) {
      setImageUrls((current) => {
        if (!current[blobId]) return current
        URL.revokeObjectURL(current[blobId])
        const next = { ...current }
        delete next[blobId]
        return next
      })
    }
  }

  async function saveImageAnnotations(annotations) {
    if (!editingImage) return { ok: false, message: 'That photo is no longer open.' }
    const image = imagesFor(form, editingImage).find((item) => item.attachmentId === editingImage.attachmentId)
    if (!image || !imageUrls[image.id]) {
      return { ok: false, message: 'The original photo is not available.' }
    }
    const html = await loadHtmlImage(imageUrls[image.id])
    const blob = await renderComposite(html, annotations)
    const compositeId = crypto.randomUUID()
    await putImage(compositeId, blob)
    const preview = URL.createObjectURL(blob)
    previewUrls.current.push(preview)
    setImageUrls((current) => ({ ...current, [compositeId]: preview }))
    const nextForm = withImages(
      form,
      editingImage,
      imagesFor(form, editingImage).map((entry) =>
        entry.attachmentId === editingImage.attachmentId ? { ...entry, annotations, compositeId } : entry,
      ),
    )
    const prepared = prepareForSave(nextForm)
    const validation = validateDocument(prepared)
    if (validation.messages.length) {
      setForm(prepared)
      setErrors(validation)
      setNotice('Annotations are on this draft. Fill in the required fields, then click Save draft.')
      setEditingImage(null)
      return { ok: true }
    }
    const saved = finishSave(prepared, 'Saved in this browser.')
    if (saved) setEditingImage(null)
    return {
      ok: saved,
      message: saved ? '' : 'The annotations are on this draft, but the browser could not store the document.',
    }
  }

  function handleSave() {
    if (locked || !dirty) return
    const result = validateDocument(form)
    if (result.messages.length) {
      setErrors(result)
      setNotice('')
      return
    }
    finishSave(prepareForSave(form), 'Saved in this browser.')
  }

  function requestBack() {
    if (dirty) {
      const confirmed = window.confirm(
        'You have unsaved changes. Discard them and return to the document list?',
      )
      if (!confirmed) return
    }
    onBack()
  }

  function handleObsolete() {
    const confirmed = window.confirm(
      'Mark this released revision obsolete? The wording stays locked, and the record is not deleted.',
    )
    if (!confirmed) return
    finishSave(
      prepareForSave({ ...form, status: 'Obsolete' }),
      'Marked obsolete in this browser. This is not an approval.',
    )
  }

  function invalid(name) {
    return errors.fieldErrors[name] ? 'invalid' : undefined
  }

  function patchStep(stepId, partial) {
    changeForm((current) => ({
      ...current,
      steps: current.steps.map((step) => (step.id === stepId ? { ...step, ...partial } : step)),
    }))
  }

  function addStep() {
    const step = createStep()
    changeForm((current) => ({ ...current, steps: [...current.steps, step] }))
    setActiveView(step.id)
    setMode('author')
  }

  const openImage = editingImage
    ? imagesFor(form, editingImage).find((image) => image.attachmentId === editingImage.attachmentId)
    : null
  const importItem = importCrop ? importCrop.items[importCrop.index] : null
  const trimImage = cardTrim
    ? imagesFor(form, cardTrim).find((image) => image.attachmentId === cardTrim.attachmentId)
    : null

  function gallery(list, stepId, images, hint) {
    const target = { list, stepId }
    return (
      <ImageGallery
        label={
          list === 'coverImages'
            ? 'Cover photos'
            : list === 'completedImages'
              ? 'Completed assembly'
              : list === 'bomImages'
                ? 'Bill of materials'
                : 'Images'
        }
        hint={
          hint ||
          (list === 'coverImages'
            ? 'Add one or more photos. The first photo prints behind the assembly name. Right-click or long-press to edit or trim.'
            : list === 'completedImages'
              ? 'This is the visual standard. Right-click or long-press a photo to edit or trim it.'
              : list === 'bomImages'
                ? 'Insert the bill of materials picture from the ERP. Right-click or long-press to edit or trim.'
                : '')
        }
        images={images}
        locked={locked}
        imageUrls={imageUrls}
        imagesReady={imagesReady}
        onAddFiles={(files) => queueImport(target, files)}
        onEdit={(attachmentId) => setEditingImage({ ...target, attachmentId })}
        onTrim={(attachmentId) => setCardTrim({ ...target, attachmentId })}
        onRemove={(attachmentId, blobId) => removeImage(target, attachmentId, blobId)}
        onReorder={(from, to) =>
          changeForm((current) => withImages(current, target, moveItem(imagesFor(current, target), from, to)))
        }
        onCaption={(attachmentId, caption) =>
          changeForm((current) =>
            withImages(
              current,
              target,
              imagesFor(current, target).map((image) =>
                image.attachmentId === attachmentId ? { ...image, caption } : image,
              ),
            ),
          )
        }
        onContextMenu={(event, attachmentId) =>
          setCardMenu({
            x: event.clientX,
            y: event.clientY,
            ...target,
            attachmentId,
          })
        }
      />
    )
  }

  const stepTarget = activeStep ? { list: 'steps', stepId: activeStep.id } : null

  return (
    <form
      className={`editor-shell ${locked ? 'read-only' : ''} mode-${mode}`}
      autoComplete="off"
      onSubmit={(event) => {
        event.preventDefault()
        handleSave()
      }}
    >
      <header className="editor-bar">
        <button type="button" className="btn btn-quiet back-button" onClick={requestBack}>
          Documents
        </button>
        <div className="editor-identity">
          <p className="doc-meta">
            {form.documentNumber || 'No number'} · Rev {form.revision || '—'}
            {form.partNumber ? ` · ${form.partNumber}` : ''}
            {form.isSample ? <span className="sample-tag">Sample</span> : null}
          </p>
          <h2>{form.title.trim() || 'New document'}</h2>
        </div>
        <div className="mode-toggle" role="tablist" aria-label="View mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'author'}
            className={mode === 'author' ? 'btn btn-primary' : 'btn btn-secondary'}
            onClick={() => setMode('author')}
          >
            Author
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'operator'}
            className={mode === 'operator' ? 'btn btn-primary' : 'btn btn-secondary'}
            onClick={() => {
              setMode('operator')
              if (!activeStep && form.steps[0]) setActiveView(form.steps[0].id)
            }}
          >
            Operator
          </button>
        </div>
        <div className="editor-actions">
          <button type="button" className="btn btn-secondary" onClick={() => setShowPrint(true)}>
            Print
          </button>
          <label className="status-control">
            <span>Status</span>
            {locked ? (
              <span className={statusClass(form.status)}>{form.status}</span>
            ) : (
              <select
                value={form.status}
                onChange={(event) => {
                  const status = event.target.value
                  changeForm((current) => ({ ...current, status }))
                }}
              >
                <option value="Draft">Draft</option>
                <option value="In Review">In Review</option>
                <option value="Released">Released</option>
              </select>
            )}
          </label>
          {locked ? null : (
            <button type="submit" className="btn btn-primary" disabled={!dirty}>
              {form.status === 'Draft' ? 'Save draft' : 'Save'}
            </button>
          )}
          {locked ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                const ok = onCreateRevision(form)
                if (!ok) setSaveFailed(true)
              }}
            >
              Create revision
            </button>
          ) : null}
          {locked && form.status === 'Released' ? (
            <button type="button" className="btn btn-secondary" onClick={handleObsolete}>
              Mark obsolete
            </button>
          ) : null}
          {isSaved && form.status === 'Draft' && !locked ? (
            <button type="button" className="btn btn-danger" onClick={() => onDelete(form)}>
              Delete
            </button>
          ) : null}
        </div>
      </header>

      <div className="editor-status-row">
        {locked ? (
          <p className="lock-note">
            This revision is read-only. Create revision adds a new draft and does not change this copy.
          </p>
        ) : (
          <p className={`save-state ${dirty || !isSaved ? 'is-unsaved' : 'is-saved'}`} role="status">
            {dirty ? 'Unsaved changes' : isSaved ? 'All changes saved' : 'Not saved yet'}
            {' · '}
            Updated {formatWhen(form.updatedAt)}
          </p>
        )}
        {form.basedOnRevision ? (
          <p className="revision-note">This is a separate draft. Revision {form.basedOnRevision} was not changed.</p>
        ) : null}
      </div>

      {errors.messages.length > 0 ? (
        <div className="message error" role="alert">
          <strong>Save was blocked. Fix these items:</strong>
          <ul>
            {errors.messages.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {notice ? (
        <p className="message success" role="status">
          {notice}
        </p>
      ) : null}
      {saveFailed ? (
        <p className="message error" role="alert">
          The draft was not saved. The last successful copy is still in this browser.
        </p>
      ) : null}
      {imageMessage ? <p className="field-error editor-image-error">{imageMessage}</p> : null}
      {errors.fieldErrors.steps ? <p className="field-error editor-image-error">{errors.fieldErrors.steps}</p> : null}
      {errors.fieldErrors.ctqs ? <p className="field-error editor-image-error">{errors.fieldErrors.ctqs}</p> : null}

      <div className="editor-body">
        <StepRail
          steps={form.steps}
          activeView={activeView}
          locked={locked}
          onSelect={(view) => {
            setActiveView(view)
            setSelectedPhotoId('')
          }}
          onAdd={addStep}
          onReorder={(from, to) => {
            changeForm((current) => ({ ...current, steps: moveItem(current.steps, from, to) }))
          }}
        />
        <div className="editor-canvas">
          {activeView === 'setup' ? (
            <DocDrawer
              form={form}
              locked={locked}
              errors={errors}
              invalid={invalid}
              gallery={gallery}
              onChange={changeForm}
            />
          ) : activeStep && mode === 'operator' ? (
            <OperatorStep
              step={activeStep}
              index={activeStepIndex}
              total={form.steps.length}
              imageUrls={imageUrls}
              doc={form}
              onPrev={
                activeStepIndex > 0 ? () => setActiveView(form.steps[activeStepIndex - 1].id) : undefined
              }
              onNext={
                activeStepIndex < form.steps.length - 1
                  ? () => setActiveView(form.steps[activeStepIndex + 1].id)
                  : undefined
              }
            />
          ) : activeStep ? (
            <StepCanvas
              step={activeStep}
              index={activeStepIndex}
              total={form.steps.length}
              locked={locked}
              errors={errors}
              imageUrls={imageUrls}
              imagesReady={imagesReady}
              selectedPhotoId={selectedPhotoId}
              bomLines={form.bomLines}
              equipment={form.equipment}
              steps={form.steps}
              onSelectPhoto={setSelectedPhotoId}
              onChange={(partial) => patchStep(activeStep.id, partial)}
              onAddFiles={(files) => queueImport(stepTarget, files)}
              onEdit={(attachmentId) => setEditingImage({ ...stepTarget, attachmentId })}
              onTrim={(attachmentId) => setCardTrim({ ...stepTarget, attachmentId })}
              onRemove={(attachmentId, blobId) => removeImage(stepTarget, attachmentId, blobId)}
              onCaption={(attachmentId, caption) =>
                changeForm((current) =>
                  withImages(
                    current,
                    stepTarget,
                    imagesFor(current, stepTarget).map((image) =>
                      image.attachmentId === attachmentId ? { ...image, caption } : image,
                    ),
                  ),
                )
              }
              onReorderImages={(from, to) =>
                changeForm((current) =>
                  withImages(current, stepTarget, moveItem(imagesFor(current, stepTarget), from, to)),
                )
              }
              onContextMenu={(event, attachmentId) =>
                setCardMenu({ x: event.clientX, y: event.clientY, ...stepTarget, attachmentId })
              }
              onDuplicate={() => {
                const source = activeStep
                const copy = {
                  ...source,
                  id: crypto.randomUUID(),
                  images: (source.images || []).map((image) => ({
                    ...image,
                    attachmentId: crypto.randomUUID(),
                    annotations: (image.annotations || []).map((item) => ({
                      ...item,
                      id: crypto.randomUUID(),
                    })),
                  })),
                  keyPoints: (source.keyPoints || []).map((item) => ({ ...item, id: crypto.randomUUID() })),
                  ctqs: (source.ctqs || []).map((item) => ({ ...item, id: crypto.randomUUID() })),
                  verifications: (source.verifications || []).map((item) => ({
                    ...item,
                    id: crypto.randomUUID(),
                  })),
                  mistakes: (source.mistakes || []).map((item) => ({
                    ...item,
                    id: crypto.randomUUID(),
                    wrongImage: item.wrongImage
                      ? { ...item.wrongImage, attachmentId: crypto.randomUUID() }
                      : null,
                    rightImage: item.rightImage
                      ? { ...item.rightImage, attachmentId: crypto.randomUUID() }
                      : null,
                  })),
                  lessons: (source.lessons || []).map((item) => ({ ...item, id: crypto.randomUUID() })),
                }
                changeForm((current) => {
                  const steps = [...current.steps]
                  steps.splice(activeStepIndex + 1, 0, copy)
                  return { ...current, steps }
                })
                setActiveView(copy.id)
              }}
              onRemoveStep={() => {
                const remaining = form.steps.filter((item) => item.id !== activeStep.id)
                changeForm((current) => ({
                  ...current,
                  steps: current.steps.filter((item) => item.id !== activeStep.id),
                }))
                setActiveView(remaining[Math.max(0, activeStepIndex - 1)]?.id || 'setup')
              }}
              onMistakeFiles={(mistakeId, field, files) =>
                queueImport({ list: field, stepId: activeStep.id, mistakeId }, files)
              }
              onMistakeEdit={(mistakeId, field, attachmentId) =>
                setEditingImage({ list: field, stepId: activeStep.id, mistakeId, attachmentId })
              }
              onMistakeTrim={(mistakeId, field, attachmentId) =>
                setCardTrim({ list: field, stepId: activeStep.id, mistakeId, attachmentId })
              }
              onMistakeRemove={(mistakeId, field, attachmentId, blobId) =>
                removeImage({ list: field, stepId: activeStep.id, mistakeId }, attachmentId, blobId)
              }
              onMistakeMenu={(event, mistakeId, field, attachmentId) =>
                setCardMenu({
                  x: event.clientX,
                  y: event.clientY,
                  list: field,
                  stepId: activeStep.id,
                  mistakeId,
                  attachmentId,
                })
              }
            />
          ) : (
            <p className="empty">Select document setup or add a step.</p>
          )}
        </div>
      </div>
      {openImage && imageUrls[openImage.id] ? (
        <ImageEditor
          src={imageUrls[openImage.id]}
          annotations={openImage.annotations || []}
          parts={form.bomLines}
          tools={form.equipment}
          onCancel={() => setEditingImage(null)}
          onSave={saveImageAnnotations}
          onTrimmed={(blob, annotations) =>
            replaceAttachmentImage(editingImage, editingImage.attachmentId, blob, annotations)
          }
        />
      ) : null}
      {importItem ? (
        <CropDialog
          src={importItem.url}
          title="Trim photo"
          detail={`Photo ${importCrop.index + 1} of ${importCrop.items.length}. Drag the frame edges to cut the photo before it is added. The frame is already active.`}
          onCancel={() => advanceImport(importCrop)}
          onUseWhole={() => acceptImport(importItem.file)}
          onApply={(blob) => acceptImport(blob)}
        />
      ) : null}
      {cardTrim && trimImage && imageUrls[trimImage.id] ? (
        <CropDialog
          src={imageUrls[trimImage.id]}
          title="Trim photo"
          detail="Drag the frame edges to cut the photo. Marks stay with the area you keep."
          onCancel={() => setCardTrim(null)}
          onUseWhole={() => setCardTrim(null)}
          onApply={async (blob, crop) => {
            await replaceAttachmentImage(
              cardTrim,
              cardTrim.attachmentId,
              blob,
              remapAnnotations(trimImage.annotations || [], crop),
            )
            setCardTrim(null)
          }}
        />
      ) : null}
      {cardMenu ? (
        <div
          className="context-backdrop"
          onClick={() => setCardMenu(null)}
          onContextMenu={(event) => {
            event.preventDefault()
            setCardMenu(null)
          }}
        >
          <div className="context-menu" role="menu" style={{ left: cardMenu.x, top: cardMenu.y }}>
            <button
              type="button"
              onClick={() => {
                setEditingImage({
                  list: cardMenu.list,
                  stepId: cardMenu.stepId,
                  mistakeId: cardMenu.mistakeId,
                  attachmentId: cardMenu.attachmentId,
                })
                setCardMenu(null)
              }}
            >
              Edit annotations
            </button>
            <button
              type="button"
              onClick={() => {
                setCardTrim({
                  list: cardMenu.list,
                  stepId: cardMenu.stepId,
                  mistakeId: cardMenu.mistakeId,
                  attachmentId: cardMenu.attachmentId,
                })
                setCardMenu(null)
              }}
            >
              Trim photo
            </button>
          </div>
        </div>
      ) : null}
      <PrintSheet
        doc={form}
        imageUrls={imageUrls}
        onBack={() => setShowPrint(false)}
        onPrint={() => window.print()}
      />
    </form>
  )
}

export default Editor
