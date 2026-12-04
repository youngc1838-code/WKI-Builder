import { AnnotationPreview } from './ImageEditor.jsx'
import { longPressHandlers } from './longPress.js'

function PhotoStage({
  images,
  locked,
  imageUrls,
  imagesReady,
  selectedId,
  onSelect,
  onAddFiles,
  onEdit,
  onTrim,
  onRemove,
  onCaption,
  onReorder,
  onContextMenu,
}) {
  const photos = images || []
  const selected =
    photos.find((image) => (image.attachmentId || image.id) === selectedId) || photos[0] || null
  const selectedKey = selected ? selected.attachmentId || selected.id : ''

  function handleFiles(fileList) {
    if (locked || !onAddFiles) return
    onAddFiles(fileList)
  }

  function onDrop(event) {
    event.preventDefault()
    if (locked) return
    handleFiles(event.dataTransfer.files)
  }

  function movePhoto(fromIndex, toIndex) {
    if (locked || !onReorder) return
    onReorder(fromIndex, toIndex)
  }

  const press = selected
    ? longPressHandlers((event) => {
        event.preventDefault?.()
        onContextMenu?.(event, selected.attachmentId)
      })
    : {}

  return (
    <div className="photo-stage">
      <div
        className={photos.length ? 'photo-drop has-photo' : 'photo-drop'}
        onDragOver={(event) => {
          event.preventDefault()
        }}
        onDrop={onDrop}
      >
        {selected && imageUrls[selected.id] ? (
          <div
            className="photo-hero"
            onContextMenu={(event) => {
              if (locked || !imageUrls[selected.id]) return
              event.preventDefault()
              onContextMenu?.(event, selected.attachmentId)
            }}
            {...press}
          >
            <AnnotationPreview
              src={imageUrls[selected.id]}
              annotations={selected.annotations || []}
              alt={selected.caption || 'Step photo'}
            />
          </div>
        ) : (
          <div className="photo-empty">
            <p className="photo-empty-title">
              {photos.length && imagesReady ? 'This photo is not in browser storage.' : 'Drop a photo, take one, or choose a file'}
            </p>
            <p className="photo-empty-hint">The picture is the instruction. Markup and captions come after.</p>
            {locked ? null : (
              <label className="btn btn-primary file-button">
                Add photo
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  multiple
                  onChange={(event) => {
                    handleFiles(event.target.files)
                    event.currentTarget.value = ''
                  }}
                />
              </label>
            )}
          </div>
        )}
      </div>

      {photos.length ? (
        <div className="photo-thumbs" role="list">
          {photos.map((image, index) => {
            const key = image.attachmentId || image.id
            return (
              <button
                key={key}
                type="button"
                role="listitem"
                draggable={!locked}
                className={key === selectedKey ? 'photo-thumb is-active' : 'photo-thumb'}
                onClick={() => onSelect?.(key)}
                onDragStart={(event) => {
                  event.dataTransfer.setData('text/photo-index', String(index))
                  event.dataTransfer.effectAllowed = 'move'
                }}
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault()
                  const from = Number(event.dataTransfer.getData('text/photo-index'))
                  if (Number.isInteger(from)) movePhoto(from, index)
                }}
              >
                {imageUrls[image.id] ? (
                  <img src={imageUrls[image.id]} alt="" />
                ) : (
                  <span>{index + 1}</span>
                )}
              </button>
            )
          })}
        </div>
      ) : null}

      {selected ? (
        <div className="photo-meta">
          <label className="field">
            <span className="field-label">Caption</span>
            <input
              value={selected.caption || ''}
              readOnly={locked}
              placeholder="What should the technician notice?"
              onChange={(event) => onCaption?.(selected.attachmentId, event.target.value)}
            />
          </label>
          {locked ? null : (
            <div className="photo-actions">
              {imageUrls[selected.id] ? (
                <button type="button" className="btn btn-secondary" onClick={() => onEdit?.(selected.attachmentId)}>
                  Markup
                </button>
              ) : null}
              {imageUrls[selected.id] ? (
                <button type="button" className="btn btn-secondary" onClick={() => onTrim?.(selected.attachmentId)}>
                  Trim
                </button>
              ) : null}
              <label className="btn btn-secondary file-button">
                Add photos
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  multiple
                  onChange={(event) => {
                    handleFiles(event.target.files)
                    event.currentTarget.value = ''
                  }}
                />
              </label>
              <button
                type="button"
                className="btn btn-danger"
                onClick={() => onRemove?.(selected.attachmentId, selected.id)}
              >
                Remove
              </button>
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}

export default PhotoStage
