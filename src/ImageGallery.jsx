import { AnnotationPreview } from './ImageEditor.jsx'
import { longPressHandlers } from './longPress.js'

function ImageGallery({
  label,
  hint,
  images,
  locked,
  imageUrls,
  imagesReady,
  onAddFiles,
  onEdit,
  onTrim,
  onRemove,
  onCaption,
  onReorder,
  onContextMenu,
  compact,
}) {
  const photos = images || []

  function handleFiles(fileList) {
    if (locked || !onAddFiles) return
    onAddFiles(fileList)
  }

  return (
    <div className={compact ? 'image-block is-compact' : 'image-block'}>
      <div className="image-block-heading">
        <strong>{label}</strong>
        {locked ? null : (
          <label className="btn btn-secondary file-button">
            Add images
            <input
              type="file"
              accept="image/*"
              capture="environment"
              multiple
              onChange={(event) => {
                handleFiles(event.target.files)
                event.target.value = ''
              }}
            />
          </label>
        )}
      </div>
      {hint ? <p className="field-hint">{hint}</p> : null}
      <div
        className="image-drop"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault()
          handleFiles(event.dataTransfer.files)
        }}
      >
        {photos.length === 0 ? (
          <p className="image-empty">Drop photos here, take one, or choose files.</p>
        ) : (
          <div className="image-list">
            {photos.map((image, index) => {
              const press = longPressHandlers((event) => {
                if (locked || !imageUrls[image.id]) return
                event.preventDefault?.()
                onContextMenu?.(event, image.attachmentId)
              })
              return (
                <figure
                  key={image.attachmentId || image.id}
                  className="image-card"
                  draggable={!locked && Boolean(onReorder)}
                  onDragStart={(event) => {
                    event.dataTransfer.setData('text/photo-index', String(index))
                    event.dataTransfer.effectAllowed = 'move'
                  }}
                  onDragOver={(event) => event.preventDefault()}
                  onDrop={(event) => {
                    event.preventDefault()
                    const from = Number(event.dataTransfer.getData('text/photo-index'))
                    if (Number.isInteger(from)) onReorder?.(from, index)
                  }}
                  onContextMenu={(event) => {
                    if (locked || !imageUrls[image.id]) return
                    event.preventDefault()
                    onContextMenu(event, image.attachmentId)
                  }}
                  {...press}
                >
                  {imageUrls[image.id] ? (
                    <AnnotationPreview
                      src={imageUrls[image.id]}
                      annotations={image.annotations || []}
                      alt={image.caption || label}
                    />
                  ) : (
                    <div className="image-missing">
                      {imagesReady ? 'This photo is not in browser storage.' : 'Loading photo…'}
                    </div>
                  )}
                  {imageUrls[image.id] && !locked ? (
                    <button type="button" className="btn btn-secondary" onClick={() => onEdit(image.attachmentId)}>
                      Edit annotations
                    </button>
                  ) : null}
                  {imageUrls[image.id] && !locked ? (
                    <button type="button" className="btn btn-secondary" onClick={() => onTrim(image.attachmentId)}>
                      Trim photo
                    </button>
                  ) : null}
                  <label className="field">
                    <span className="field-label">Caption</span>
                    <input
                      value={image.caption || ''}
                      readOnly={locked}
                      placeholder="What should the technician notice?"
                      onChange={(event) => onCaption(image.attachmentId, event.target.value)}
                    />
                  </label>
                  {locked ? null : (
                    <button
                      type="button"
                      className="btn btn-danger"
                      onClick={() => onRemove(image.attachmentId, image.id)}
                    >
                      Remove image
                    </button>
                  )}
                </figure>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default ImageGallery
