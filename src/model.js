// The shape of a work instruction or SOP, plus the rules for saving,
// revising, and checking required fields. No network and no database.

import { annotationsFromImage, normalizeAnnotations, roundAnnotation } from './annotations.js'
import { plainText, rewriteLinkedHtml, sanitizeHtml } from './richText.js'

export const DOCUMENT_TYPES = ['Work Instruction', 'SOP']

export const STATUSES = ['Draft', 'In Review', 'Released', 'Obsolete']

export const CTQ_METHODS = ['visual', 'measure', 'torque', 'gage', 'first-article']

export const RECORD_ON = ['traveler', 'form', 'none']

export const VERIFY_FREQUENCIES = ['each', 'first-last', 'sample']

export const KEY_POINT_KINDS = ['quality', 'safety', 'knack']

export const LESSON_SOURCES = ['operator', 'quality', 'engineering']

export const IMPROVEMENT_STATUSES = ['open', 'adopted', 'rejected']

export const EQUIPMENT_KINDS = ['Tool', 'Fixture', 'Gage', 'Consumable', 'Part']

const LOCKED_STATUSES = ['Released', 'Obsolete']

const METHOD_LABELS = {
  visual: 'Visual',
  measure: 'Measure',
  torque: 'Torque',
  gage: 'Gage',
  'first-article': 'First article',
}

const RECORD_LABELS = {
  traveler: 'Traveler',
  form: 'Form',
  none: 'No record',
}

const FREQUENCY_LABELS = {
  each: 'Each unit',
  'first-last': 'First and last',
  sample: 'Sample',
}

export function isLockedStatus(status) {
  return LOCKED_STATUSES.includes(status)
}

export function statusClass(status) {
  const slug = String(status || 'draft').toLowerCase().replace(/\s+/g, '-')
  return `status status-${slug}`
}

export function methodLabel(method) {
  return METHOD_LABELS[method] || method || 'Visual'
}

export function recordLabel(recordOn) {
  return RECORD_LABELS[recordOn] || recordOn || 'No record'
}

export function frequencyLabel(frequency) {
  return FREQUENCY_LABELS[frequency] || frequency || 'Each unit'
}

function pick(value, allowed, fallback) {
  return allowed.includes(value) ? value : fallback
}

function normalizeImage(raw) {
  if (!raw || typeof raw !== 'object' || !raw.id) return null
  const next = {
    ...raw,
    id: String(raw.id),
    attachmentId: String(raw.attachmentId || crypto.randomUUID()),
    caption: String(raw.caption || ''),
    compositeId: raw.compositeId ? String(raw.compositeId) : '',
    annotations: annotationsFromImage(raw),
  }
  delete next.marks
  return next
}

function savedImage(image) {
  if (!image?.id) return null
  const next = {
    ...image,
    id: String(image.id),
    attachmentId: String(image.attachmentId || crypto.randomUUID()),
    caption: String(image.caption ?? '').trim(),
    compositeId: image.compositeId ? String(image.compositeId) : '',
    annotations: normalizeAnnotations(image.annotations).map(roundAnnotation).filter(Boolean),
  }
  delete next.marks
  return next
}

function copyImage(image) {
  const next = savedImage(image)
  if (!next) return null
  return {
    ...next,
    attachmentId: crypto.randomUUID(),
    annotations: (next.annotations || []).map((item) => ({ ...item, id: crypto.randomUUID() })),
  }
}

function imageList(list, legacy) {
  if (Array.isArray(list)) return list.map(normalizeImage).filter(Boolean)
  const single = normalizeImage(legacy)
  return single ? [single] : []
}

function savedImageList(list) {
  return (Array.isArray(list) ? list : []).map(savedImage).filter(Boolean)
}

export function createKeyPoint(partial = {}) {
  return {
    id: crypto.randomUUID(),
    text: '',
    kind: 'knack',
    ...partial,
  }
}

export function createCtq(partial = {}) {
  return {
    id: crypto.randomUUID(),
    name: '',
    spec: '',
    method: 'visual',
    gageId: '',
    recordOn: 'none',
    balloon: '',
    ...partial,
  }
}

export function createVerification(partial = {}) {
  return {
    id: crypto.randomUUID(),
    what: '',
    method: 'visual',
    frequency: 'each',
    gageId: '',
    recordOn: 'traveler',
    passCriteria: '',
    ...partial,
  }
}

export function createMistake(partial = {}) {
  return {
    id: crypto.randomUUID(),
    title: '',
    wrongNote: '',
    rightNote: '',
    wrongImage: null,
    rightImage: null,
    ...partial,
  }
}

export function createLesson(partial = {}) {
  return {
    id: crypto.randomUUID(),
    date: new Date().toISOString().slice(0, 10),
    source: 'operator',
    whatHappened: '',
    changeMade: '',
    ...partial,
  }
}

export function createImprovement(partial = {}) {
  return {
    id: crypto.randomUUID(),
    date: new Date().toISOString().slice(0, 10),
    proposal: '',
    status: 'open',
    owner: '',
    ...partial,
  }
}

function normalizeKeyPoint(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  return {
    id: String(source.id || crypto.randomUUID()),
    text: String(source.text || ''),
    kind: pick(source.kind, KEY_POINT_KINDS, 'knack'),
  }
}

function normalizeCtq(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  return {
    id: String(source.id || crypto.randomUUID()),
    name: String(source.name || ''),
    spec: String(source.spec || ''),
    method: pick(source.method, CTQ_METHODS, 'visual'),
    gageId: String(source.gageId || ''),
    recordOn: pick(source.recordOn, RECORD_ON, 'none'),
    balloon: String(source.balloon || ''),
  }
}

function normalizeVerification(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  return {
    id: String(source.id || crypto.randomUUID()),
    what: String(source.what || ''),
    method: pick(source.method, CTQ_METHODS, 'visual'),
    frequency: pick(source.frequency, VERIFY_FREQUENCIES, 'each'),
    gageId: String(source.gageId || ''),
    recordOn: pick(source.recordOn, RECORD_ON, 'traveler'),
    passCriteria: String(source.passCriteria || ''),
  }
}

function normalizeMistake(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  return {
    id: String(source.id || crypto.randomUUID()),
    title: String(source.title || ''),
    wrongNote: String(source.wrongNote || ''),
    rightNote: String(source.rightNote || ''),
    wrongImage: normalizeImage(source.wrongImage),
    rightImage: normalizeImage(source.rightImage),
  }
}

function normalizeLesson(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  return {
    id: String(source.id || crypto.randomUUID()),
    date: String(source.date || ''),
    source: pick(source.source, LESSON_SOURCES, 'operator'),
    whatHappened: String(source.whatHappened || ''),
    changeMade: String(source.changeMade || ''),
  }
}

function normalizeImprovement(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  return {
    id: String(source.id || crypto.randomUUID()),
    date: String(source.date || ''),
    proposal: String(source.proposal || ''),
    status: pick(source.status, IMPROVEMENT_STATUSES, 'open'),
    owner: String(source.owner || ''),
  }
}

function listOf(raw, normalizeItem) {
  return Array.isArray(raw) ? raw.map(normalizeItem) : []
}

export function balloonNumber(value) {
  const number = Number(value)
  return Number.isInteger(number) && number > 0 && number < 10000 ? number : 0
}

export function normalizeEquipment(raw) {
  if (!raw || typeof raw !== 'object') return null
  return {
    id: String(raw.id || crypto.randomUUID()),
    kind: EQUIPMENT_KINDS.includes(raw.kind) ? raw.kind : 'Tool',
    identifier: String(raw.identifier || ''),
    description: String(raw.description || ''),
    balloon: balloonNumber(raw.balloon),
  }
}

export function normalizeBomLine(raw) {
  if (!raw || typeof raw !== 'object') return null
  return {
    id: String(raw.id || crypto.randomUUID()),
    partNumber: String(raw.partNumber || ''),
    description: String(raw.description || ''),
    quantity: String(raw.quantity ?? ''),
    lineNo: String(raw.lineNo ?? ''),
    sequence: String(raw.sequence ?? ''),
    balloon: balloonNumber(raw.balloon),
  }
}

export function createEquipment(partial = {}) {
  return normalizeEquipment({ id: crypto.randomUUID(), kind: 'Tool', ...partial })
}

export function createBomLine(partial = {}) {
  return normalizeBomLine({ id: crypto.randomUUID(), ...partial })
}

export function assignUniqueBalloons(list) {
  const used = new Set()
  const numbered = (list || []).map((item) => {
    if (item.balloon && !used.has(item.balloon)) {
      used.add(item.balloon)
      return item
    }
    return { ...item, balloon: 0 }
  })
  let next = used.size ? Math.max(...used) + 1 : 1
  return numbered.map((item) => {
    if (item.balloon) return item
    const balloon = next
    next += 1
    return { ...item, balloon }
  })
}

export function nextBalloon(list) {
  const numbers = (list || []).map((item) => balloonNumber(item.balloon)).filter(Boolean)
  return numbers.length ? Math.max(...numbers) + 1 : 1
}

export function renumberBalloons(list) {
  return (list || []).map((item, index) => ({ ...item, balloon: index + 1 }))
}

function matchKey(value) {
  return String(value || '').trim().toLowerCase()
}

export function mergeBomImport(existing, incoming) {
  const pool = (existing || []).map((item) => ({ ...item, used: false }))

  function take(item) {
    if (!item || item.used) return null
    item.used = true
    return item
  }

  return assignUniqueBalloons(
    (incoming || []).map((row) => {
      const part = matchKey(row.partNumber)
      let found = part
        ? take(pool.find((item) => !item.used && matchKey(item.partNumber) === part))
        : null
      if (!found && row.description) {
        const description = matchKey(row.description)
        const matches = pool.filter((item) => !item.used && matchKey(item.description) === description)
        if (matches.length === 1) found = take(matches[0])
      }
      if (!found && row.lineNo) {
        const line = matchKey(row.lineNo)
        found = take(
          pool.find(
            (item) => !item.used && (matchKey(item.lineNo) === line || matchKey(item.partNumber) === line),
          ),
        )
      }
      if (found) {
        return {
          ...found,
          partNumber: row.partNumber || found.partNumber,
          description: row.description,
          quantity: row.quantity,
          lineNo: row.lineNo,
          sequence: row.sequence,
          balloon: found.balloon,
          id: found.id,
        }
      }
      return createBomLine(row)
    }),
  )
}

export function equipmentOnStep(step, equipment) {
  if (Array.isArray(step?.toolIds)) {
    const map = new Map((equipment || []).map((item) => [item.id, item]))
    return step.toolIds.map((id) => map.get(id)).filter(Boolean)
  }
  return Array.isArray(step?.tools) ? step.tools.map(normalizeEquipment).filter(Boolean) : []
}

export function partsOnStep(step, bomLines) {
  const map = new Map((bomLines || []).map((item) => [item.id, item]))
  return (step?.bomLineIds || []).map((id) => map.get(id)).filter(Boolean)
}

function keptQuantities(source, ids) {
  const raw = source?.partQuantities && typeof source.partQuantities === 'object' ? source.partQuantities : {}
  const next = {}
  for (const id of ids) {
    const value = String(raw[id] ?? '').trim()
    if (value) next[id] = value
  }
  return next
}

export function refMaps(doc) {
  return {
    parts: new Map((doc.bomLines || []).map((item) => [item.id, item])),
    tools: new Map((doc.equipment || []).map((item) => [item.id, item])),
  }
}

function mistakeImages(step) {
  return (step.mistakes || []).flatMap((item) => [item.wrongImage, item.rightImage].filter(Boolean))
}

export function collectImages(doc) {
  return [
    ...(doc.coverImages || []),
    ...(doc.completedImages || []),
    ...(doc.bomImages || []),
    ...(doc.steps || []).flatMap((step) => [...(step.images || []), ...mistakeImages(step)]),
  ]
}

function linkedText(value, parts, tools) {
  return rewriteLinkedHtml(String(value || ''), parts, tools)
}

function normalizeStep(raw, index, refs) {
  const source = raw && typeof raw === 'object' ? raw : {}
  const parts = refs?.parts
  const tools = refs?.tools
  const images = Array.isArray(source.images)
    ? source.images.map(normalizeImage).filter(Boolean)
    : []
  const bomLineIds = Array.isArray(source.bomLineIds)
    ? source.bomLineIds.map(String).filter((id) => (parts ? parts.has(id) : true))
    : []
  const toolIds = Array.isArray(source.toolIds)
    ? source.toolIds.map(String).filter((id) => (tools ? tools.has(id) : true))
    : []
  const stepTools = Array.isArray(source.tools)
    ? source.tools.map(normalizeEquipment).filter(Boolean)
    : []
  const instruction = parts && tools ? linkedText(source.instruction, parts, tools) : String(source.instruction || '')
  return {
    ...source,
    id: String(source.id || `step-${index + 1}`),
    title: String(source.title || ''),
    instruction,
    tools: stepTools,
    toolIds,
    bomLineIds,
    partQuantities: keptQuantities(source, bomLineIds),
    toolsOrParts: parts && tools ? linkedText(source.toolsOrParts, parts, tools) : String(source.toolsOrParts || ''),
    qualityCheck: parts && tools ? linkedText(source.qualityCheck, parts, tools) : String(source.qualityCheck || ''),
    safetyNote: parts && tools ? linkedText(source.safetyNote, parts, tools) : String(source.safetyNote || ''),
    imageNote: String(source.imageNote || ''),
    images,
    keyPoints: listOf(source.keyPoints, normalizeKeyPoint),
    ctqs: listOf(source.ctqs, normalizeCtq),
    verifications: listOf(source.verifications, normalizeVerification),
    mistakes: listOf(source.mistakes, normalizeMistake),
    lessons: listOf(source.lessons, normalizeLesson),
  }
}

export function createStep() {
  return normalizeStep({ id: crypto.randomUUID(), tools: [], toolIds: [], bomLineIds: [] }, 0)
}

export function stepCompleteness(step) {
  const hasPhoto = (step.images || []).length > 0
  const hasInstruction = !blankText(step.instruction)
  const incompleteCtqs = (step.ctqs || []).filter(
    (item) => blankText(item.name) || blankText(item.spec) || !item.method,
  )
  const hasSafety =
    !blankText(step.safetyNote) || (step.keyPoints || []).some((item) => item.kind === 'safety')
  return {
    hasPhoto,
    hasInstruction,
    hasCtq: (step.ctqs || []).length > 0,
    ctqIncomplete: incompleteCtqs.length > 0,
    hasSafety,
    hasVerify: (step.verifications || []).length > 0,
  }
}

export function createBlankDocument() {
  return normalizeDocument({
    id: crypto.randomUUID(),
    revision: 'A',
    status: 'Draft',
    steps: [createStep()],
    updatedAt: new Date().toISOString(),
  })
}

function blankText(value) {
  return !plainText(value)
}

// Rebuild a document so older or incomplete saved data still has every field.
export function normalizeDocument(raw) {
  const source = raw && typeof raw === 'object' ? raw : {}
  const documentType = source.documentType === 'SOP' ? 'SOP' : 'Work Instruction'
  const status = STATUSES.includes(source.status) ? source.status : 'Draft'
  // Older documents stored tools and materials in one field. Copy that text
  // into tools only when the new field has never been saved.
  const toolsEquipment =
    source.toolsEquipment !== undefined && source.toolsEquipment !== null
      ? String(source.toolsEquipment)
      : String(source.toolsMaterials || '')
  const equipment = assignUniqueBalloons(
    Array.isArray(source.equipment) ? source.equipment.map(normalizeEquipment).filter(Boolean) : [],
  )
  const bomLines = assignUniqueBalloons(
    Array.isArray(source.bomLines) ? source.bomLines.map(normalizeBomLine).filter(Boolean) : [],
  )
  const parts = new Map(bomLines.map((item) => [item.id, item]))
  const tools = new Map(equipment.map((item) => [item.id, item]))

  return {
    ...source,
    id: String(source.id || crypto.randomUUID()),
    documentType,
    title: String(source.title || ''),
    documentNumber: String(source.documentNumber || ''),
    partNumber: String(source.partNumber || ''),
    revision: String(source.revision || ''),
    department: String(source.department || ''),
    preparedBy: String(source.preparedBy || ''),
    reviewer: String(source.reviewer || ''),
    effectiveDate: String(source.effectiveDate || ''),
    purpose: String(source.purpose || ''),
    scope: String(source.scope || ''),
    safety: String(source.safety || ''),
    toolsMaterials: String(source.toolsMaterials || ''),
    toolsEquipment,
    equipment,
    materialsParts: String(source.materialsParts || ''),
    references: String(source.references || ''),
    status,
    isSample: Boolean(source.isSample),
    revisesId: String(source.revisesId || ''),
    basedOnRevision: String(source.basedOnRevision || ''),
    updatedAt: String(source.updatedAt || new Date().toISOString()),
    coverImages: imageList(source.coverImages, source.coverImage),
    completedImages: imageList(source.completedImages, source.completedImage),
    bomImages: imageList(source.bomImages),
    bomLines,
    coverImage: normalizeImage(source.coverImage),
    completedImage: normalizeImage(source.completedImage),
    improvements: listOf(source.improvements, normalizeImprovement),
    steps: Array.isArray(source.steps)
      ? source.steps.map((step, index) => normalizeStep(step, index, { parts, tools }))
      : [],
  }
}

// Drafts only need a title and document number, so people can save unfinished work.
// In Review and Released need the identifying fields and complete steps.
// Released also needs a reviewer and an effective date.
export function validateDocument(doc) {
  const fieldErrors = {}
  const messages = []

  function add(field, message) {
    fieldErrors[field] = message
    messages.push(message)
  }

  if (blankText(doc.title)) add('title', 'Title is required.')
  if (blankText(doc.documentNumber)) add('documentNumber', 'Document number is required.')

  const reviewing = doc.status === 'In Review' || doc.status === 'Released'
  if (reviewing) {
    if (blankText(doc.revision)) {
      add('revision', 'Revision is required before review or release.')
    }
    if (blankText(doc.partNumber)) {
      add('partNumber', 'Assembly number is required before review or release.')
    }
    if (blankText(doc.department)) {
      add('department', 'Department is required before review or release.')
    }
    if (blankText(doc.preparedBy)) {
      add('preparedBy', 'Prepared by is required before review or release.')
    }
    if (blankText(doc.purpose)) {
      add('purpose', 'Purpose is required before review or release.')
    }
    const steps = Array.isArray(doc.steps) ? doc.steps : []
    const missingInstruction = steps.length === 0 || steps.some((step) => blankText(step.instruction))
    if (missingInstruction) {
      add(
        'steps',
        'Add at least one step, and give every step instruction text, before review or release.',
      )
    }
    const incompleteCtq = steps.some((step) =>
      (step.ctqs || []).some((item) => blankText(item.name) || blankText(item.spec) || !item.method),
    )
    if (incompleteCtq) {
      add('ctqs', 'Every CTQ needs a name, spec, and method before review or release.')
    }
  }

  if (doc.status === 'Released') {
    if (blankText(doc.reviewer)) add('reviewer', 'Reviewer is required to release a document.')
    if (blankText(doc.effectiveDate)) {
      add('effectiveDate', 'Effective date is required to release a document.')
    }
  }

  return { fieldErrors, messages }
}

const TEXT_FIELDS = [
  'title',
  'documentNumber',
  'partNumber',
  'revision',
  'department',
  'preparedBy',
  'reviewer',
  'purpose',
  'scope',
  'safety',
  'toolsMaterials',
  'toolsEquipment',
  'materialsParts',
  'references',
]

const RICH_FIELDS = new Set([
  'purpose',
  'scope',
  'safety',
  'toolsEquipment',
  'materialsParts',
  'references',
])

function storedText(value, rich) {
  const text = String(value ?? '').trim()
  return rich ? sanitizeHtml(text) : text
}

function savedMistake(item) {
  return {
    ...item,
    title: String(item.title ?? '').trim(),
    wrongNote: storedText(item.wrongNote, false),
    rightNote: storedText(item.rightNote, false),
    wrongImage: savedImage(item.wrongImage),
    rightImage: savedImage(item.rightImage),
  }
}

export function prepareForSave(doc) {
  const next = { ...doc, updatedAt: new Date().toISOString() }
  for (const field of TEXT_FIELDS) {
    next[field] = storedText(doc[field], RICH_FIELDS.has(field))
  }
  next.effectiveDate = String(doc.effectiveDate ?? '').trim()
  next.improvements = (doc.improvements || []).map((item) => ({
    ...item,
    date: String(item.date ?? '').trim(),
    proposal: storedText(item.proposal, false),
    owner: String(item.owner ?? '').trim(),
    status: pick(item.status, IMPROVEMENT_STATUSES, 'open'),
  }))
  next.equipment = assignUniqueBalloons((doc.equipment || []).map(normalizeEquipment).filter(Boolean))
  next.bomLines = assignUniqueBalloons((doc.bomLines || []).map(normalizeBomLine).filter(Boolean))
  const { parts, tools } = refMaps(next)
  next.steps = (doc.steps || []).map((step) => {
    const bomLineIds = Array.isArray(step.bomLineIds)
      ? step.bomLineIds.map(String).filter((id) => parts.has(id))
      : []
    const toolIds = Array.isArray(step.toolIds) ? step.toolIds.map(String).filter((id) => tools.has(id)) : []
    return {
    ...step,
    title: String(step.title ?? '').trim(),
    instruction: rewriteLinkedHtml(storedText(step.instruction, true), parts, tools),
    tools: (step.tools || []).map(normalizeEquipment).filter(Boolean),
    toolIds,
    bomLineIds,
    partQuantities: keptQuantities(step, bomLineIds),
    toolsOrParts: rewriteLinkedHtml(storedText(step.toolsOrParts, true), parts, tools),
    qualityCheck: rewriteLinkedHtml(storedText(step.qualityCheck, true), parts, tools),
    safetyNote: rewriteLinkedHtml(storedText(step.safetyNote, true), parts, tools),
    imageNote: storedText(step.imageNote, true),
    images: (step.images || []).map(savedImage).filter(Boolean),
    keyPoints: (step.keyPoints || []).map((item) => ({
      ...item,
      text: storedText(item.text, false),
      kind: pick(item.kind, KEY_POINT_KINDS, 'knack'),
    })),
    ctqs: (step.ctqs || []).map((item) => ({
      ...item,
      name: storedText(item.name, false),
      spec: storedText(item.spec, false),
      gageId: storedText(item.gageId, false),
      balloon: storedText(item.balloon, false),
      method: pick(item.method, CTQ_METHODS, 'visual'),
      recordOn: pick(item.recordOn, RECORD_ON, 'none'),
    })),
    verifications: (step.verifications || []).map((item) => ({
      ...item,
      what: storedText(item.what, false),
      passCriteria: storedText(item.passCriteria, false),
      gageId: storedText(item.gageId, false),
      method: pick(item.method, CTQ_METHODS, 'visual'),
      frequency: pick(item.frequency, VERIFY_FREQUENCIES, 'each'),
      recordOn: pick(item.recordOn, RECORD_ON, 'traveler'),
    })),
    mistakes: (step.mistakes || []).map(savedMistake),
    lessons: (step.lessons || []).map((item) => ({
      ...item,
      date: String(item.date ?? '').trim(),
      source: pick(item.source, LESSON_SOURCES, 'operator'),
      whatHappened: storedText(item.whatHappened, false),
      changeMade: storedText(item.changeMade, false),
    })),
    }
  })
  next.coverImages = savedImageList(doc.coverImages)
  next.completedImages = savedImageList(doc.completedImages)
  next.bomImages = savedImageList(doc.bomImages)
  next.coverImage = next.coverImages[0] || null
  next.completedImage = next.completedImages[0] || null
  return next
}

// A, B, C ... Z, then AA. Numbers such as 01 become 02.
export function nextRevision(revision) {
  const value = String(revision || '').trim()
  if (/^[A-Z]$/i.test(value)) {
    const upper = value.toUpperCase()
    if (upper === 'Z') return 'AA'
    return String.fromCharCode(upper.charCodeAt(0) + 1)
  }
  if (/^\d+$/.test(value)) {
    return String(Number(value) + 1).padStart(value.length, '0')
  }
  return value ? `${value}-1` : 'A'
}

function copyMistake(item) {
  const saved = savedMistake(item)
  return {
    ...saved,
    id: crypto.randomUUID(),
    wrongImage: saved.wrongImage ? copyImage(saved.wrongImage) : null,
    rightImage: saved.rightImage ? copyImage(saved.rightImage) : null,
  }
}

// Copy a locked revision into a new draft. The original object is not modified.
export function createRevisionFrom(doc) {
  const source = normalizeDocument(doc)
  return normalizeDocument({
    ...source,
    id: crypto.randomUUID(),
    status: 'Draft',
    revision: nextRevision(source.revision),
    revisesId: source.id,
    basedOnRevision: source.revision,
    effectiveDate: '',
    updatedAt: new Date().toISOString(),
    coverImages: (source.coverImages || []).map(copyImage).filter(Boolean),
    completedImages: (source.completedImages || []).map(copyImage).filter(Boolean),
    bomImages: (source.bomImages || []).map(copyImage).filter(Boolean),
    coverImage: null,
    completedImage: null,
    improvements: (source.improvements || []).map((item) => ({ ...item, id: crypto.randomUUID() })),
    equipment: (source.equipment || []).map((item) => ({ ...item })),
    bomLines: (source.bomLines || []).map((item) => ({ ...item })),
    steps: source.steps.map((step) => ({
      ...step,
      id: crypto.randomUUID(),
      toolIds: [...(step.toolIds || [])],
      bomLineIds: [...(step.bomLineIds || [])],
      partQuantities: { ...(step.partQuantities || {}) },
      tools: (step.tools || []).map((item) => ({ ...item, id: crypto.randomUUID() })),
      images: (step.images || []).map(copyImage).filter(Boolean),
      keyPoints: (step.keyPoints || []).map((item) => ({ ...item, id: crypto.randomUUID() })),
      ctqs: (step.ctqs || []).map((item) => ({ ...item, id: crypto.randomUUID() })),
      verifications: (step.verifications || []).map((item) => ({ ...item, id: crypto.randomUUID() })),
      mistakes: (step.mistakes || []).map(copyMistake),
      lessons: (step.lessons || []).map((item) => ({ ...item, id: crypto.randomUUID() })),
    })),
  })
}

export function formatWhen(iso) {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function moveItem(list, fromIndex, toIndex) {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return list
  if (fromIndex >= list.length || toIndex >= list.length) return list
  const next = [...list]
  const [item] = next.splice(fromIndex, 1)
  next.splice(toIndex, 0, item)
  return next
}
