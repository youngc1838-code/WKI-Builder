// Saves the document list in the browser. Closing the page does not erase it.
// Clearing this site's stored data, or using another browser, starts fresh.
// Photo files are stored separately in imageStore.js.

import { normalizeDocument } from './model.js'
import { sampleDocuments } from './sampleData.js'

export const STORAGE_KEY = 'wki-builder.documents.v1'

const UNREADABLE =
  'Saved documents were found but could not be read. They were left untouched.'

let storeKind = 'unknown'
let healthInfo = null

function requestJson(method, url, body) {
  try {
    const request = new XMLHttpRequest()
    request.open(method, url, false)
    if (body !== undefined) request.setRequestHeader('Content-Type', 'application/json')
    request.send(body === undefined ? null : body)
    if (request.status < 200 || request.status >= 300) return null
    return JSON.parse(request.responseText)
  } catch {
    return null
  }
}

export function usesFileStore() {
  if (storeKind === 'file') return true
  if (storeKind === 'browser') return false
  const health = requestJson('GET', '/api/health')
  if (health?.ok && health.fileStore) {
    storeKind = 'file'
    healthInfo = health
    return true
  }
  storeKind = 'browser'
  return false
}

export function dataDir() {
  return healthInfo?.dataDir || ''
}

export function fileStoreDataDir() {
  return dataDir()
}

export function storagePlace() {
  return usesFileStore() ? 'the WKI data folder' : 'this browser'
}

export function storagePlaceLabel() {
  return storagePlace()
}

function hasStructuredQuality(doc) {
  return (doc.steps || []).some(
    (step) =>
      (step.keyPoints || []).length ||
      (step.ctqs || []).length ||
      (step.verifications || []).length ||
      (step.mistakes || []).length ||
      (step.lessons || []).length,
  )
}

function mergeSampleQuality(doc) {
  const seed = sampleDocuments().find((item) => item.id === doc.id)
  if (!seed || hasStructuredQuality(doc)) return normalizeDocument(doc)
  const seedSteps = new Map((seed.steps || []).map((step) => [step.id, step]))
  return normalizeDocument({
    ...doc,
    improvements: doc.improvements?.length ? doc.improvements : seed.improvements,
    steps: (doc.steps || []).map((step) => {
      const extra = seedSteps.get(step.id)
      if (!extra) return step
      return {
        ...step,
        title: step.title || extra.title || '',
        keyPoints: extra.keyPoints,
        ctqs: extra.ctqs,
        verifications: extra.verifications,
        mistakes: extra.mistakes,
        lessons: extra.lessons,
      }
    }),
  })
}

export function loadDocumentStore() {
  if (usesFileStore()) {
    const payload = requestJson('GET', '/api/documents')
    if (!payload?.ok) {
      return { ok: false, documents: [], warning: UNREADABLE, fileStore: true, dataDir: dataDir() }
    }
    const documents =
      payload.documents === null
        ? sampleDocuments().map(normalizeDocument)
        : payload.documents.map(mergeSampleQuality)
    return { ok: true, documents, warning: '', fileStore: true, dataDir: dataDir() }
  }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw === null) {
      return {
        ok: true,
        documents: sampleDocuments().map(normalizeDocument),
        warning: '',
        fileStore: false,
        dataDir: '',
      }
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return { ok: false, documents: [], warning: UNREADABLE, fileStore: false, dataDir: '' }
    }
    return {
      ok: true,
      documents: parsed.map(mergeSampleQuality),
      warning: '',
      fileStore: false,
      dataDir: '',
    }
  } catch {
    return { ok: false, documents: [], warning: UNREADABLE, fileStore: false, dataDir: '' }
  }
}

export function loadDocuments() {
  return loadDocumentStore().documents
}

// Returns false when the browser refuses the write. The previous saved copy stays in place.
export function saveDocuments(documents) {
  try {
    if (usesFileStore()) {
      return requestJson('PUT', '/api/documents', JSON.stringify(documents)) !== null
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(documents))
    return true
  } catch {
    return false
  }
}
